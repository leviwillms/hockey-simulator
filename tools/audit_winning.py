#!/usr/bin/env python3
"""Read-only analysis of completed fresh seasons. Usage: audit_winning.py OUT.md AUDIT.json..."""
import json,sys,statistics as st
from pathlib import Path
out=Path(sys.argv[1]);ds=[json.loads(Path(p).read_text()) for p in sys.argv[2:]]
ranks=[];groups=[];corr=[];rows=[]
for d in ds:
 if d['mode']!='fresh':continue
 for s in d['completed']:
  teams=sorted(s['teamStandings'],key=lambda t:(-t['pts'],-t['w'],-(t['gf']-t['ga']),t['tid']))
  rank=next(i+1 for i,t in enumerate(teams) if t['tid']==s['champion'])
  ranks.append(rank)
  snap=next(x for x in d['snapshots'] if x['year']==s['year'] and x['label']=='Regular season opening')
  by={x['tid']:x for x in snap['teams']}
  # All 32 teams are included, including the scripted human club.
  top=teams[:8]; bottom=teams[-8:]
  groups.append([st.mean(by[t['tid']]['nhl85'] for t in top),st.mean(by[t['tid']]['nhl85'] for t in bottom),st.mean(by[t['tid']]['nhl80'] for t in top),st.mean(by[t['tid']]['nhl80'] for t in bottom)])
  pts=[t['pts'] for t in teams];talent=[by[t['tid']]['nhl85'] for t in teams]
  if st.stdev(talent) and st.stdev(pts):corr.append(st.correlation(pts,talent))
  rows.append(f"| {d['seed']} | {s['year']} | {s['champion']} | {rank} | {teams[rank-1]['pts']} |")
m=list(map(st.mean,zip(*groups)))
text=['# Repeatable roster success — preliminary association audit','',
f'- {len(ranks)} complete fresh seasons across {len(ds)} seeds; 32 teams per season.',
f'- Cup champion was top eight in league points in {sum(r<=8 for r in ranks)}/{len(ranks)} seasons; median regular-season rank {st.median(ranks):g}, range {min(ranks)}–{max(ranks)}.',
f'- Mean per-season correlation between opening NHL-roster count of 85+ players and final standings points: {st.mean(corr):.3f}.',
'', '| Opening NHL roster | Eventual top 8 | Eventual bottom 8 |','|---|---:|---:|',f'| 85+ OVR | {m[0]:.2f} | {m[1]:.2f} |',f'| 80+ OVR | {m[2]:.2f} | {m[3]:.2f} |','',
'This measures associations only, not causal effects or the best cap allocation. Ranks use NHL points, wins and goal differential; the strength of opening rosters can change through injuries, trades and development. It is not an instruction to build a roster entirely around ratings.',
'', '| Seed | Year | Champion | Regular-season rank | Points |','|---|---:|---|---:|---:|',*rows,'',
'## Next validation: controlled team-building experiment','',
'Use multiple identical start states with matched cap budgets, schedules, seeds and decision policies. Compare variants emphasizing elite forwards, defense, goaltending, balanced depth, and young cost-controlled players. Change one planned roster allocation strategy at a time while keeping legal roster minima. Record expected goal differential, shots, save percentage, standings, playoff qualification, championship probability, year-to-year success and cap efficiency; separate injury/development volatility from strategy. Compare repeated runs and different seeds, not one winning season. Repeat at several budget levels. Do not make champions deterministic or add a hidden winning-archetype bonus. Test chemistry once implementation exists. The existing deterministic RNG/checkpoint experiment is a separate reproducibility test for identical engine, state and inputs.','']
out.write_text('\n'.join(text));print(out)
