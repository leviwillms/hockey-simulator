"""Compare real playoff outcomes with PRE-playoff season goal concentration.
The current-player career archive is survivor-biased, so never infer missing
goals or contract/skill values. Use known goals / team goals as lower bounds;
rank bounds assume all unobserved goals belong to otherwise absent players.
"""
from pathlib import Path
from collections import defaultdict,Counter
import json
ROOT=Path(__file__).resolve().parents[1]
NAMES=dict(zip(['ANA','ARI','BOS','BUF','CAR','CBJ','CGY','CHI','COL','DAL','DET','EDM','FLA','LAK','MIN','MTL','NJD','NSH','NYI','NYR','OTT','PHI','PIT','SEA','SJS','STL','TBL','TOR','UTA','VAN','VGK','WPG','WSH'],['Anaheim Ducks','Arizona Coyotes','Boston Bruins','Buffalo Sabres','Carolina Hurricanes','Columbus Blue Jackets','Calgary Flames','Chicago Blackhawks','Colorado Avalanche','Dallas Stars','Detroit Red Wings','Edmonton Oilers','Florida Panthers','Los Angeles Kings','Minnesota Wild','Montréal Canadiens','New Jersey Devils','Nashville Predators','New York Islanders','New York Rangers','Ottawa Senators','Philadelphia Flyers','Pittsburgh Penguins','Seattle Kraken','San Jose Sharks','St. Louis Blues','Tampa Bay Lightning','Toronto Maple Leafs','Utah Mammoth','Vancouver Canucks','Vegas Golden Knights','Winnipeg Jets','Washington Capitals']))
TEAMS={v:k for k,v in NAMES.items()}|{'Utah Hockey Club':'UTA','Montreal Canadiens':'MTL'}
def build(index,brackets):
    # Rows are club-specific, player ID keyed; duplicate history would otherwise
    # inflate coverage. Conflicting duplicate seasons require manual resolution.
    cells=defaultdict(dict)
    for pid,p in index['players'].items():
        for row in p['rows']:
            season,league,club,kind,status,gp,g,*_=row
            if str(season) not in brackets['seasons'] or league!='NHL' or kind!='Regular' or status!='historical' or club not in TEAMS:continue
            key=(season,TEAMS[club]); v=(gp or 0,g or 0)
            if pid in cells[key] and cells[key][pid]!=v:raise ValueError(('conflicting duplicate',pid,key))
            cells[key][pid]=v
    out=[]
    for y,b in brackets['seasons'].items():
        year=int(y);rounds={t:i for i,ts in enumerate(b['roundsWon']) for t in ts}
        assert len(rounds)==16 and list(map(len,b['roundsWon']))==[8,4,2,1,1]
        for team,seasons in index['teamSeasons'].items():
            row=next((r for r in seasons if r[0]==year and r[2]=='complete'),None)
            if row is None:continue
            _,_,_,gp,gf,ga,*_=row
            st=next(r for r in index['teamStandings'][team] if r[0]==year and r[1]=='complete')
            # Club totals use MoneyPuck hockey goals, season ranking is NHL.
            known=sorted((v[1] for v in cells[year,team].values()),reverse=True)
            k=sum(known);delta=gf-k
            valid=0<=delta and len(known)>=6
            d=dict(year=year,team=team,gp=gp,gf=gf,ga=ga,rank=st[9],points=st[6],qualified=team in rounds,rounds=rounds.get(team),knownGoals=k,coverage=k/gf,missingGoals=delta,usable=valid)
            for n in [3,6]:
                # Lower: captured top n. Upper: concentrate all unknown goals
                # in one missing skater, displacing the last known leader.
                d[f'goalShare{n}Low']=sum(known[:n])/gf if valid else None
                d[f'goalShare{n}High']=sum(sorted(known+[delta],reverse=True)[:n])/gf if valid else None
            out.append(d)
        assert sum(r['qualified'] for r in out if r['year']==year)==16
    assert len(out)==128, len(out)
    return out
def mean(rows,k):
    return sum(r[k] for r in rows)/len(rows) if rows else None
def aggregate(rows):
    d={'n':len(rows)}
    if rows:
        for key in ['coverage','goalShare3Low','goalShare3High','goalShare6Low','goalShare6High','rank','points']:
            d[key]=mean(rows,key)
        d['goalsPerGame']=sum(r['gf'] for r in rows)/sum(r['gp'] for r in rows)
        d['goalsAgainstPerGame']=sum(r['ga'] for r in rows)/sum(r['gp'] for r in rows)
    return d
def summary(rows,years,mincoverage):
    sample=[r for r in rows if r['year'] in years and r['usable'] and r['coverage']>=mincoverage]
    qualified=[r for r in sample if r['qualified']]
    # Within-season concentration half; compare only seasons with enough
    # qualified teams, exclude tied boundary rather than forcing a direction.
    groups={'lower':[],'higher':[]}
    for y in years:
        q=sorted((r for r in qualified if r['year']==y),key=lambda r:r['goalShare3Low'])
        if len(q)<8:continue
        middle=len(q)//2
        if q[middle-1]['goalShare3Low']==q[-middle]['goalShare3Low']:continue
        for key,rs in [('lower',q[:middle]),('higher',q[-middle:])]:groups[key].extend(rs)
    return {'years':years,'minCoverage':mincoverage,'eligibleAll':len(sample),'eligibleQualified':len(qualified),'coverageByYear':{str(y):aggregate([r for r in rows if r['year']==y and r['usable']]) for y in years},
      'outcomes':{name:aggregate([r for r in sample if fn(r)]) for name,fn in [('missed',lambda r:not r['qualified']),('allQualifiers',lambda r:r['qualified']),('firstRoundLoss',lambda r:r['rounds']==0),('secondRoundLoss',lambda r:r['rounds']==1),('conferenceFinalist',lambda r:r['qualified'] and r['rounds']>=2),('finalist',lambda r:r['qualified'] and r['rounds']>=3),('champion',lambda r:r['rounds']==4)]},
      'concentrationHalves':{k:{**aggregate(v),'seriesWinner':sum(r['rounds']>=1 for r in v),'conferenceFinalist':sum(r['rounds']>=2 for r in v),'champion':sum(r['rounds']==4 for r in v)} for k,v in groups.items()}}
if __name__=='__main__':
    index=json.loads((ROOT/'data/historical-player-index.json').read_text())
    brackets=json.loads((ROOT/'data/playoff-bracket-evidence.json').read_text())
    recent_brackets={**brackets,'seasons':{y:b for y,b in brackets['seasons'].items() if int(y)>=2022}}
    rows=build(index,recent_brackets)
    result={'rows':rows,'primary':summary(rows,[2023,2024,2025],.90),'recent':summary(rows,[2024,2025],.95),'sensitivity':summary(rows,[2022,2023,2024,2025],.90),'salaryReference':brackets['salaryReference']}
    print(json.dumps(result,indent=2))
