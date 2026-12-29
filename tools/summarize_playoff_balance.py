"""Reproduce Phase 3K summary from saved raw JSONL.gz audit evidence."""
from pathlib import Path
import gzip,json,collections
ROOT=Path(__file__).resolve().parents[1]
def rows(path):
    with gzip.open(path,'rt') as f:
        return [json.loads(l) for l in f]
keys=['gp','hockeyGF','hockeyGA','sf','goalieSA','goalieGA','ppOpps','ppGoals']
def records(items):
    s=collections.Counter()
    for r in items:
        if r: s.update({k:r.get(k,0) for k in keys})
    gp=s['gp']
    return dict(s, goalsPerGame=2*s['hockeyGF']/gp, goalsForPerTeamGame=s['hockeyGF']/gp, goalsAgainstPerTeamGame=s['hockeyGA']/gp, shotsPerGame=2*s['sf']/gp, savePct=1-s['goalieGA']/s['goalieSA'], ppPct=s['ppGoals']/s['ppOpps'])
def summary(trials,old=False):
    n=len(trials);gp=sum(t['games'] for t in trials);champ=[t['teams'][t['champion']] for t in trials]
    assert n>0
    po=records(t.get('r' if old else 'po') for r in trials for t in r['teams'].values())
    assert po['gp']==gp*2
    # Each unique regular-season world counts once, not once per replay.
    worlds={}
    for t in trials: worlds.setdefault(t.get('seasonSeed',t.get('cohort')),t)
    out={'tournaments':n,'games':gp,'presidentsCups':sum(t['rank']==1 for t in champ),'top4Cups':sum(t['rank']<=4 for t in champ),'playoffs':po,'worlds':len(worlds)}
    if not old:
        out['regular']=records(t['reg'] for r in worlds.values() for t in r['teams'].values())
        out['qualifierRegular']=records(t['reg'] for r in worlds.values() for t in r['teams'].values() if t['qualified'])
        out['overtimePct']=sum(t['ot'] for t in trials)/gp
        out['goalsPer60']=sum(t['totalGoals'] for t in trials)*3600/sum(t['totalSecs'] for t in trials)
    return out
def archetypes(trials):
    worlds={}
    for t in trials: worlds.setdefault(t['seasonSeed'],t)
    result={}
    for name in ['balanced','top-heavy','defense-goalie','physical']:
        pre=[t for r in worlds.values() for t in r['teams'].values() if t['profile']==name]
        post=[t for r in trials for t in r['teams'].values() if t['profile']==name]
        q=sum(t['qualified'] for t in post)
        result[name]={'worldTeamCount':len(pre),'meanPoints':sum(t['reg']['pts'] for t in pre)/len(pre),'qualifiers':sum(t['qualified'] for t in pre),'presidents':sum(t['rank']==1 for t in pre),
         'meanCap':sum(t['pre']['cap'] for t in pre)/len(pre),'meanMarketProxy':sum(t['pre']['marketProxy'] for t in pre)/len(pre),'meanOVR':sum(t['pre']['ovr'] for t in pre)/len(pre),'top6':sum(t['pre']['top6'] for t in pre)/len(pre),'bottom6':sum(t['pre']['bottom6'] for t in pre)/len(pre),
         'replayQualifiers':q,'cups':sum(t['cup'] for t in post),'cupGivenQualification':sum(t['cup'] for t in post)/max(1,q)}
    return result
old=[r for r in rows(ROOT/'audit-evidence/playoff-calibration-trials.jsonl.gz') if r['cohortType']=='fresh' and r['formMode']=='fixed' and r['mode']=='baseline']
new=rows(ROOT/'audit-evidence/playoff-balance-trials.jsonl.gz')
natural=[r for r in new if r['kind']=='fresh' and r['world']<8]
holdout=[r for r in new if r['kind']=='fresh' and r['world']>=8]
synbase=[r for r in new if r['kind']=='synthetic' and r['mode']=='baseline']
syncand=[r for r in new if r['kind']=='synthetic' and r['mode']=='candidate']
market=[r for r in new if r['kind']=='market']
assert len(old)==len(natural)==256 and len(holdout)==64 and len(synbase)==len(syncand)==len(market)==128
# Confirm regular standings, roster worlds, and PRNG trial indices actually
# match preceding baseline evidence; not just the same aggregate distribution.
prior={(r['cohort'],r['index']):r for r in old}
for r in natural:
    b=prior[r['seasonSeed'],r['index']]
    for tid,t in b['teams'].items():
        a=r['teams'][tid];assert a['qualified'] and a['rank']==t['rank'] and a['reg']['pts']==t['pts'] and a['reg']['gf']==t['gf'] and a['reg']['ga']==t['ga']
out={'historical':{'tenSeasonRegular':6.00,'tenSeasonPlayoffs':5.79,'fiveSeasonRegular':6.17,'fiveSeasonPlayoffs':6.09,'presidentsCupWins':8,'presidentsAwardCount':40},'naturalBaseline':summary(old,True),'naturalCandidate':summary(natural),'naturalHoldout':summary(holdout),'equalOVRBaseline':summary(synbase),'equalOVRCandidate':summary(syncand),'marketCandidate':summary(market),'archetypes':{'equalOVRBaseline':archetypes(synbase),'equalOVRCandidate':archetypes(syncand),'marketCandidate':archetypes(market)}}
out['pairedNaturalWorlds']=[{'seasonSeed':seed,'baselineGoalsPerGame':summary([r for r in old if r['cohort']==seed],True)['playoffs']['goalsPerGame'],'candidateGoalsPerGame':summary([r for r in natural if r['seasonSeed']==seed])['playoffs']['goalsPerGame']} for seed in sorted({r['cohort'] for r in old})]
print(json.dumps(out,indent=2))
