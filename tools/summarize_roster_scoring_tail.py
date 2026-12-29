"""Read paired natural-roster snapshots and targeted legend stress seeds.
All snapshots are scratch outputs from audit_playoffs.js fresh. No inputs
are saved into a user franchise; individual totals here are simulated."""
from pathlib import Path
import json,statistics,sys
def row(path):
    s=json.loads(path.read_text())['s'];p=list(s['players'].values());t=[s['teams'][tid]['record'] for tid in s['leagues']['PRO']['teams']]
    point=max(p,key=lambda x:x['stats']['pts']);goal=max(p,key=lambda x:x['stats']['g']);mc=next(x for x in p if int(x.get('nhlId') or 0)==8478402)
    n=lambda col,k:sum(x['stats'].get(col,0)>=k for x in p)
    return {'seed':s['seed'],'world':int(path.stem.split('-')[-1]),'games':sum(x['gp'] for x in t)//2,'goalsPerGame':2*sum(x['hockeyGF'] for x in t)/sum(x['gp'] for x in t),'shotsPerGame':2*sum(x['sf'] for x in t)/sum(x['gp'] for x in t),'savePct':1-sum(x['goalieGA'] for x in t)/sum(x['goalieSA'] for x in t),'pointsLeader':point['name'],'maxPoints':point['stats']['pts'],'goalsLeader':goal['name'],'maxGoals':goal['stats']['g'],'50Goals':n('g',50),'60Goals':n('g',60),'70Goals':n('g',70),'100Points':n('pts',100),'140Points':n('pts',140),'160Points':n('pts',160),'mcdavid':{'gp':mc['stats']['gp'],'g':mc['stats']['g'],'pts':mc['stats']['pts']}}
def group(paths):
    a=[row(p) for p in sorted(paths)]
    assert a
    return {'seasons':len(a),'rows':a,'means':{k:statistics.mean(r[k] for r in a) for k in ['goalsPerGame','shotsPerGame','savePct','maxPoints','maxGoals','50Goals','60Goals','70Goals','100Points','140Points','160Points']},'highestPoints':max(r['maxPoints'] for r in a),'highestGoals':max(r['maxGoals'] for r in a)}
if __name__=='__main__':
    base=Path(sys.argv[1])
    b=group(base.glob('natural-*.json'));c=group(base.glob('candidate-natural-*.json'))
    assert [r['seed'] for r in b['rows']]==[r['seed'] for r in c['rows']]
    print(json.dumps({'pairedBaseline':b,'pairedCandidate':c,'targetedLegendSeeds':group(base.glob('legend-*.json'))},indent=2))
