"""Aggregate world-level initial roster data and repeated playoff tournaments.
Do not count repeated rosters as independent season samples."""
from pathlib import Path
from collections import defaultdict
import gzip,json,sys,statistics
ROOT=Path(__file__).resolve().parents[1]
METRICS=['points','gf','ga','goalsPerGame','goalShare3','goalShare6','top3Cap','top5Cap','top6Fcap','middle6Cap','bottom6Cap','dCap','gCap','cap','market','ovr','top6','bottom6','d1','d','g1','elite','regularSV']
def mean(rows,k):
    v=[r[k] for r in rows if r.get(k) is not None];return statistics.mean(v) if v else None
def metrics(rows):
    return {'n':len(rows),**{k:mean(rows,k) for k in METRICS}}
def summarize(lines):
    worlds={};trials=defaultdict(list)
    for r in lines:
        key=(r['kind'],r['world'])
        if r['type']=='world':
            assert key not in worlds
            worlds[key]=r
        else:trials[key].append(r)
    assert set(worlds)==set(trials)
    result={}
    for kind in sorted({k[0] for k in worlds}):
        ws=[k for k in worlds if k[0]==kind];rows=[dict(t,key=k,id=tid) for k in ws for tid,t in worlds[k]['teams'].items()]
        tr=[t for k in ws for t in trials[k]]
        assert len({(t['world'],t['i']) for t in tr})==len(tr)
        assert len(rows)==32*len(ws)
        for k in ws:
            q={tid for tid,t in worlds[k]['teams'].items() if t['qualified']}
            for t in trials[k]:assert set(t['wins'])==q and t['wins'][t['champion']]==4
        assert all(len(trials[k])==len(trials[ws[0]]) for k in ws)
        post=[dict(worlds[k]['teams'][tid],rounds=n,world=k[1],trial=t['i']) for k in ws for t in trials[k] for tid,n in t['wins'].items()]
        champ=[r for r in post if r['rounds']==4]
        result[kind]={'worlds':len(ws),'regularGames':len(ws)*32*84//2,'tournaments':len(tr),'playoffGames':sum(t['games'] for t in tr),'goalsPerPlayoffGame':sum(t['goals'] for t in tr)/sum(t['games'] for t in tr),'shotsPerPlayoffGame':sum(t['shots'] for t in tr)/sum(t['games'] for t in tr),
                      'all':metrics(rows),'qualifiers':metrics([r for r in rows if r['qualified']]),'nonQualifiers':metrics([r for r in rows if not r['qualified']]),
                      'rounds':{str(n):metrics([r for r in post if r['rounds']==n]) for n in range(5)},'conferenceFinalists':metrics([r for r in post if r['rounds']>=2]),'finalists':metrics([r for r in post if r['rounds']>=3]),'champions':metrics(champ)}
        # Cup share by standings, not a standings multiplier. Each roster has
        # an independent conditional replay rate; compare across worlds.
        rankgroups={'1':lambda r:r['rank']==1,'2-4':lambda r:2<=r['rank']<=4,'5-8':lambda r:5<=r['rank']<=8,'9+':lambda r:r['rank']>=9}
        result[kind]['rankGroups']={}
        for group,fn in rankgroups.items():
            ps=[r for r in post if fn(r)];cups=sum(r['rounds']==4 for r in ps)
            result[kind]['rankGroups'][group]={'qualifiedReplays':len(ps),'cups':cups,'cupGivenQualification':cups/len(ps) if ps else None}
        # Split qualified teams by same-season concentration (skater goals),
        # equal halves; do not classify by salary/ratings on this axis.
        for metric in ['goalShare3','top3Cap','top5Cap','bottom6','ovr','market','points']:
            buckets=defaultdict(list)
            for k in ws:
                roster=sorted([(tid,t) for tid,t in worlds[k]['teams'].items() if t['qualified']],key=lambda i:i[1][metric])
                for j,(tid,_) in enumerate(roster):
                    for trial in trials[k]:buckets['low' if j<8 else 'high'].append(trial['wins'][tid])
            result[kind].setdefault('halves',{})[metric]={name:{'n':len(v),'cups':v.count(4),'seriesWin':sum(n>=1 for n in v),'conferenceFinal':sum(n>=2 for n in v)} for name,v in buckets.items()}
        # Individual repeat odds are conditional on that roster/seed's completed
        # season. Record best club each world and top-rated roster as separate
        # categories; no extrapolated eight-season independence assumption.
        result[kind]['individualWorlds']=[]
        for k in ws:
            w=worlds[k];tt=trials[k];q={tid:t for tid,t in w['teams'].items() if t['qualified']}
            by={tid:sum(t['champion']==tid for t in tt) for tid in q}
            leader=next(tid for tid,t in q.items() if t['rank']==1)
            best=max(by,key=by.get);top=max(q,key=lambda tid:q[tid]['ovr'])
            result[kind]['individualWorlds'].append({'world':k[1],'presidents':leader,'presidentsCups':by[leader],'topOverall':top,'topOverallCups':by[top],'highestCupClub':best,'maxCups':by[best],'tournaments':len(tt),'uniqueWinners':len({t['champion'] for t in tt})})
        if kind=='constructed':
            result[kind]['profiles']={}
            for profile in sorted({r['profile'] for r in rows}):
                pre=[r for r in rows if r['profile']==profile];qualified=[r for r in pre if r['qualified']];ps=[r for r in post if r['profile']==profile];cups=sum(r['rounds']==4 for r in ps)
                result[kind]['profiles'][profile]={**metrics(pre),'qualifiers':len(qualified),'presidents':sum(r['rank']==1 for r in pre),'qualifiedReplays':len(ps),'cups':cups,'cupGivenQualification':cups/len(ps),'firstRoundWins':sum(r['rounds']>=1 for r in ps),'conferenceFinalists':sum(r['rounds']>=2 for r in ps)}
    return result
if __name__=='__main__':
    with gzip.open(sys.argv[1] if len(sys.argv)>1 else ROOT/'audit-evidence/roster-construction-trials.jsonl.gz','rt') as f:out=summarize([json.loads(l) for l in f])
    print(json.dumps(out,indent=2))
