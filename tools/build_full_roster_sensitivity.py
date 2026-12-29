"""Optional 10-year all-player sensitivity. Input: the original Historical Data ZIP.
MoneyPuck player-season totals assign all goals to ONE listed club, often the last
club after a trade. Replace those rows by official club splits when fully
reconciled to the player-season total. Remaining club allocations are proxies,
not exact roster or salary history. Never put this approximation into saves.
"""
from pathlib import Path
from collections import defaultdict
from zipfile import ZipFile
import json,csv,io,sys,statistics
ROOT=Path(__file__).resolve().parents[1]
from build_historical_roster_benchmarks import TEAMS
ALIAS={'N.J':'NJD','T.B':'TBL','L.A':'LAK','S.J':'SJS'}
def norm(t):return ALIAS.get(t,t)
def read(z,name):
    p=next(p for p in z.namelist() if p.endswith('/'+name))
    with z.open(p) as f:yield from csv.DictReader(io.TextIOWrapper(f))
def main(z):
    brackets=json.loads((ROOT/'data/playoff-bracket-evidence.json').read_text())
    index=json.loads((ROOT/'data/historical-player-index.json').read_text())
    official=defaultdict(lambda:defaultdict(int))
    for p in index['players'].values():
        pid=p.get('nhlId')
        if not pid:continue
        for r in p['rows']:
            y,league,team,kind,status,gp,g,*_=r
            if league=='NHL' and kind=='Regular' and status=='historical' and str(y) in brackets['seasons'] and team in TEAMS:
                official[y,str(pid)][TEAMS[team]]+=int(g or 0)
    goals=defaultdict(lambda:defaultdict(int));sourceGoals=defaultdict(int);corrected=0;players=0
    for r in read(z,'moneypuck_skaters_season_totals.csv'):
        y=int(r['season']);pid=r['playerId'];team=norm(r['team']);g=int(float(r['I_F_goals']))
        if str(y) not in brackets['seasons'] or r['season_status']!='complete' or r['game_type']!='regular' or r['situation']!='all':continue
        players+=1
        splits=official.get((y,pid),{})
        if splits and sum(splits.values())==g:
            for t,v in splits.items():goals[y,t][pid]+=v;sourceGoals[y,t]+=v
            if len(splits)>1:corrected+=1
        else:goals[y,team][pid]+=g
    rows=[]
    for y,b in brackets['seasons'].items():
        year=int(y);rounds={t:i for i,ts in enumerate(b['roundsWon']) for t in ts};assert len(rounds)==16
        for t,seasons in index['teamSeasons'].items():
            row=next((r for r in seasons if r[0]==year and r[2]=='complete'),None)
            if row is None:continue
            _,_,_,gp,gf,ga,*_=row
            values=sorted(goals[year,t].values(),reverse=True);allocated=sum(values)
            assert allocated>0,(year,t)
            rows.append({'year':year,'team':t,'qualifiedRoundOf16':t in rounds,'rounds':rounds.get(t),'gp':gp,'gf':gf,'ga':ga,'allocatedGoals':allocated,'reconciliationError':(allocated-gf)/gf,'officialGoalShare':sourceGoals[year,t]/gf,'goalShare3':sum(values[:3])/allocated,'goalShare6':sum(values[:6])/allocated})
        assert sum(r['qualifiedRoundOf16'] for r in rows if r['year']==year)==16
    def group(rs,limit=None):
        if limit is not None:rs=[r for r in rs if abs(r['reconciliationError'])<=limit]
        ans={}
        for name,fn in [('allRound16',lambda r:r['qualifiedRoundOf16']),('round1Loss',lambda r:r['rounds']==0),('round2Loss',lambda r:r['rounds']==1),('conferenceFinal',lambda r:r['rounds'] is not None and r['rounds']>=2),('finalist',lambda r:r['rounds'] is not None and r['rounds']>=3),('champion',lambda r:r['rounds']==4)]:
            a=[r for r in rs if fn(r)]
            ans[name]={'n':len(a),**{k:statistics.mean(r[k] for r in a) if a else None for k in ['goalShare3','goalShare6','officialGoalShare']},'meanAbsoluteClubError':statistics.mean(abs(r['reconciliationError']) for r in a) if a else None}
        return ans
    return {'method':'Whole-season listed-club proxy; official complete reconciled splits preferred. Shares use total attributed skater goals. Team total error is not a bound on player allocation error. No salary history or true playoff opening roster.', 'sourceArchive':'Rink-Office-Historical-Data.zip','playerSeasons':players,'correctedMultiClubPlayerSeasons':corrected,'rows':rows,'allTenSeasons':group(rows),'fivePercentTeamReconciliation':group(rows,.05),'normalFormatSeasons':group([r for r in rows if r['year'] not in (2019,2020)]),'normalFormatReconciled':group([r for r in rows if r['year'] not in (2019,2020)],.05)}
if __name__=='__main__':
    with ZipFile(sys.argv[1]) as z:print(json.dumps(main(z),indent=2))
