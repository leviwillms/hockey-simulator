"""Read the archived calibration trial evidence and summarize fixed-form results.
Usage: python tools/summarize_playoffs.py [audit-evidence/playoff-calibration-trials.jsonl.gz]
"""
import collections, gzip, json, statistics, sys
path=sys.argv[1] if len(sys.argv)>1 else 'audit-evidence/playoff-calibration-trials.jsonl.gz'
with gzip.open(path,'rt') as f: rows=[json.loads(l) for l in f]
print('All tournaments:',len(rows),'games:',sum(r['games'] for r in rows))
for form in ['fixed','resampled']:
 for cohort in ['reconstructed','fresh']:
  trials=[r for r in rows if r['formMode']==form and r['cohortType']==cohort and r['mode']=='baseline']
  print(form,cohort,len(trials),'Championship ranks:',dict(sorted(collections.Counter(r['teams'][r['champion']]['rank'] for r in trials).items())))
  if cohort=='reconstructed':
   for y in sorted(set(r['year'] for r in trials)):
    c=collections.Counter(r['champion'] for r in trials if r['year']==y)
    print(y,'SJS:',c['PRO-SJS'],'DAL:',c['PRO-DAL'])
  for label,selection in [('champions',[r['teams'][r['champion']] for r in trials]),('other qualifiers',[t for r in trials for t in r['teams'].values() if not t['cup']])]:
   a=collections.Counter()
   for t in selection:
    for k,v in t['r'].items():
     if isinstance(v,(int,float)):a[k]+=v
   print(label,'GF/g',round(a['gf']/a['gp'],3),'GA/g',round(a['ga']/a['gp'],3),'SH%',round(100*a['hockeyGF']/a['sf'],3),'SV%',round(100*(1-a['goalieGA']/a['goalieSA']),3),'PP%',round(100*a['ppGoals']/a['ppOpps'],3),'PK%',round(100*(1-a['pkAllowed']/a['pkOpps']),3))
  for k in ['rank','gd','top6','bottom6','defense','goalie','backup','defenseAttr','shooting','passing']:
   groups=[[] for _ in range(4)]
   for r in trials:
    for i,t in enumerate(sorted(r['teams'].values(),key=lambda t:t[k],reverse=k!='rank')):groups[i//4].append(t)
   print(k,'quartile Cup %',[round(100*statistics.mean(t['cup'] for t in g),2) for g in groups])
 base={r['index']:r for r in rows if r['formMode']==form and r['cohortType']=='reconstructed' and r['mode']=='baseline'}
 for mode in ['possession','performance','starter']:
  v=[r for r in rows if r['formMode']==form and r['cohortType']=='reconstructed' and r['mode']==mode]
  d=[int(r['teams']['PRO-SJS']['cup'])-int(base[r['index']]['teams']['PRO-SJS']['cup']) for r in v]
  print(form,mode,'n',len(v),'delta pp',round(100*statistics.mean(d),2),'paired normal approx 95% halfwidth',round(196*statistics.stdev(d)/len(d)**.5,2))
