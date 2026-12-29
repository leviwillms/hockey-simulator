#!/usr/bin/env python3
"""Append an independently calculated baseline vs revised payroll comparison.
Usage: compare_phase1_strategy.py OUT.md BASELINE_LONG.json BASELINE_5.json REVISED_LONG.json REVISED_5.json MATURE.json BASELINE_2033_STRATEGY.json
This report does not change saves or simulation output.
"""
from pathlib import Path
from collections import defaultdict
import json,statistics,sys
out,bl,b5,rl,r5,ma,bw=sys.argv[1:]
bl,b5,rl,r5,ma,bw=(json.loads(Path(x).read_text()) for x in (bl,b5,rl,r5,ma,bw))
lines=['# Baseline vs competitive-window policy','',
'Phase 1I is the pre-policy reference; Phase 1J introduces the discretionary spending preference. Fresh worlds share their seed and starting data but subsequent trades and simulation draws can diverge. The mature-world trial starts from a copy of the Phase 1I 2032 opening.','',
'| Seed | Season | Baseline CPU cap use | Revised CPU cap use | Baseline / revised 85+ AHL |',
'|---|---|---:|---:|---:|']
for old,new in ((bl,rl),(b5,r5)):
 for o,n in zip(old['completed'],new['completed']):
  if o['year']!=n['year']:raise ValueError('Season mismatch')
  lines.append(f"| {old['seed']} | {o['year']}–{str(o['year']+1)[-2:]} | {o['capPctEnd']:.2f}% | {n['capPctEnd']:.2f}% | {o['ahl85End']} / {n['ahl85End']} |")
lines+=['','## Same mature 2032 opening: successive payroll outcomes','',
'| Opening | Baseline average | Revised average | Revised 85+ AHL |','|---|---:|---:|---:|']
base={x['toYear']:x['opening'] for x in bl['offseasonTransitions']}
for tr in ma['offseasonTransitions']:
 y=tr['toYear'];n=tr['opening'];o=base.get(y)
 if o:lines.append(f"| {y} | {o['capPct']:.2f}% | {n['capPct']:.2f}% | {n['ahl85']} |")
snap=[s for s in ma['snapshots'] if s['label']=='Opening camp' and s['year']==bw['year']]
if snap:
 old,new=defaultdict(list),defaultdict(list)
 for t in bw['teams']:old[t['window']].append(100*t['cap']/t['ceiling'])
 for t in snap[0]['teams']:
  if t['tid']!=ma['humanClub']:new[t['window']].append(100*t['cap']/snap[0]['cap'])
 lines+=['',f"### Actual competitive-window labels — {bw['year']} opening",'',
 '| Strategy | Baseline cap use (clubs) | Revised cap use (clubs) |','|---|---:|---:|']
 for k in ('Contender','Balanced','Rebuilding'):
  def value(g):return f"{statistics.mean(g[k]):.2f}% ({len(g[k])})" if g[k] else 'No clubs'
  lines.append(f"| {k} | {value(old)} | {value(new)} |")
 lines+=['','The number of clubs in each window can change, and the cohort is small for rebuilders. The target is a flexible spending preference, not an additional legality limit. Existing contracts, rights commitments and cheap legal roster fillers take precedence.']
terminal_snap=[s for s in ma['snapshots'] if s['label']=='Opening camp']
if terminal_snap:
 s=terminal_snap[-1]; by=defaultdict(list)
 for t in s['teams']:
  if t['tid']!=ma['humanClub']:by[t['window']].append(100*t['cap']/s['cap'])
 lines+=['',f"### Revised mature-world terminal opening — {s['year']}",'','| Window | Clubs | Mean cap use | Mean unused cap |','|---|---:|---:|---:|']
 for k in ('Contender','Balanced','Rebuilding'):
  if by[k]:
   m=statistics.mean(by[k]);lines.append(f"| {k} | {len(by[k])} | {m:.2f}% | {100-m:.2f}% |")
lines+=['','## Interpretation','',
'The revised policy should improve the distinction between competitive strategies without forcing a club to spend an arbitrary amount or cancel contracts. No salary floor is enforced yet; occasional low-payroll clubs and isolated unsigned high-rated RFAs or UFAs should be tracked rather than assumed impossible.','']
Path(out).write_text('\n'.join(lines),encoding='utf-8')
print(out)
