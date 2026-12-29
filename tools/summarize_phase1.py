#!/usr/bin/env python3
"""Summarize full-world audit files. Usage: python tools/summarize_phase1.py REPORT.md fresh10.json fresh5.json legacy.json"""
import json, sys, hashlib, statistics, os
from collections import defaultdict
from pathlib import Path
out=Path(sys.argv[1])
runs=[json.loads(Path(p).read_text()) for p in sys.argv[2:]]
engine=Path(os.environ.get('RINK_AUDIT_ENGINE',Path(__file__).resolve().parents[1]/'src/engine.js'))
digest=hashlib.sha256(engine.read_bytes()).hexdigest()
fresh=[d for d in runs if d['mode']=='fresh']
legacy=[d for d in runs if d['mode']=='save' and d['initialPhase']!='regular']
mature=[d for d in runs if d['mode']=='save' and d['initialPhase']=='regular']
fseasons=[s for d in fresh for s in d['completed']]
seasons=[s for d in runs for s in d['completed']]
def n(x):return f"{x:,}"
def total(k,a=seasons):return sum(x.get(k,0) for x in a)
def spread(k,a=fseasons):return f"{min(x[k] for x in a):.2f}–{max(x[k] for x in a):.2f}" if a else "—"
def mean(k,a=fseasons):return statistics.mean(x[k] for x in a) if a else 0
def opening(d):return d['offseasonTransitions'][-1]['opening'] if d['offseasonTransitions'] else d['snapshots'][0]
def complete(d):
 if d['failure'] or d['issues'] or len(d['completed'])!=d['targetSeasons'] or len(d['offseasonTransitions'])!=d['targetSeasons']+(d['initialPhase']!='regular') or d['engineHash']!=digest or not d['sourceSaveUnchanged']:return False
 accounting=['missingBoxRows','goalAccountingErrors','shotAccountingErrors','goalieAccountingErrors','goalieMissingSides']
 if any(s['games']!=1344 or s['completeTeams']!=32 or not s['goalsSumMatches'] or not s['shotsSumMatches'] or any(s[k] for k in accounting) for s in d['completed']):return False
 if any(t['draftPicks']!=224 or t['uniquePlayers']!=224 or t['uniquePickIds']!=224 for t in d['offseasonTransitions']):return False
 if any(s['rosterTeamDays'] or s['capTeamDays'] or s['gameRosterDays'] or s['gameCapDays'] for s in d['completed']):return False
 if d['initialPhase']=='regular' and any(s['contractTeamDays'] for s in d['completed']):return False
 # Check every opening, not only the final year. A migrated old save
 # may have inherited contract-count overages until the deals expire.
 if any(t['opening']['invalidRoster'] or t['opening']['overCap'] or (d['initialPhase']=='regular' and t['opening']['over50']) for t in d['offseasonTransitions']):return False
 a=opening(d)
 return not (a['invalidRoster'] or a['overCap'] or a['over50'])
rows=[
 '# Rink Office — Phase 1 core franchise extended simulation audit',
 '',
 f'Engine SHA-256: `{digest}`',
 '',
 '## Verification status',
 '',
 'The benchmark runs the full league world (not an NHL-only accelerated fixture), all 84 NHL games per team, playoffs, 224 draft selections, and the full summer market. The scripted human GM uses the same public engine management operations as the game UI; no ratings, payrolls or results are overwritten. This tests representative franchises, not all possible human decisions.',
 '',
 '| Run | Complete seasons / target | Offseason transitions | Issues | Engine hash | Status |',
 '|---|---:|---:|---:|---|---|',
]
for d in runs:
 rows.append(f"| {d['mode']} {d['seed']} ({d['initialYear']} {d['initialPhase']}) | {len(d['completed'])}/{d['targetSeasons']} | {len(d['offseasonTransitions'])} | {len(d['issues'])} | {'matches' if d['engineHash']==digest else 'DIFFERENT'} | {'PASS' if complete(d) else ('FAILED: '+d['failure']['message'] if d['failure'] else 'incomplete or review')} |")
for d in runs:
 for z in d.get('resumeHistory',[]):
  err=z.get('lastFailure') or {}
  if z.get('stage'):
   rows+=['',f"Audit recovery: seed {d['seed']} resumed at {z['year']}, day {z['day']} ({z['stage']}) using a coherent state and audit ledger with the same engine hash. Earlier simulated games and market decisions were preserved."]
  else:
   rows+=['',f"Audit recovery: seed {d['seed']} resumed from the {z['year']} season-opening checkpoint with the same engine hash after the scripted GM encountered: {err.get('message','interrupted execution')}. The incomplete season was discarded and replayed; prior completed seasons and transitions were preserved."]
rows+=['',f"**Totals:** {len(seasons)} completed regular seasons; {n(total('games'))} NHL regular-season games; {n(total('playoffsGames'))} NHL playoff games; {n(sum(sum(s['nativeGamesByLeague'].values()) for s in seasons))} all-league regular-season games; {n(sum(t['draftPicks'] for d in runs for t in d['offseasonTransitions']))} draft selections.",
 '',
 '### Structural checks (fresh franchises)',
 '',
 '| Metric | Count |',
 '|---|---:|',
]
for k,label in [('rosterTeamDays','CPU structural roster violation team-days'),('capTeamDays','CPU cap violation team-days'),('contractTeamDays','CPU over-50-contract team-days'),('gameRosterDays','CPU game sides with roster violation'),('gameCapDays','CPU game sides with cap violation'),('missingBoxRows','Missing box rows'),('goalAccountingErrors','Goal accounting errors'),('shotAccountingErrors','Shot accounting errors'),('goalieAccountingErrors','Goalie shot/goal accounting errors'),('goalieMissingSides','Game sides missing goalie'),('healthyShortTeamDays','CPU team-days with insufficient healthy positional depth'),('skaterShortSides','Game sides dressing fewer than 18 skaters')]:
 rows.append(f'| {label} | {n(total(k,fseasons))} |')
rows+=['', 'Injury-related dressed-player shortages are distinct from illegal active rosters. NHL game goals and shot ledgers are checked per side and for aggregate equality. Cap/snapshot calculations are independently cross-checked at named checkpoints.',
 '', '### Season-level results', '',
 '| Run | Season | NHL G/team/game | Shots/team/game | Goalie SV% | Team GF range | Leading scorer | 100+ pts | 60+ G | NHL skater age | CPU AHL 85+ | CPU cap use | CPU below 70% cap |',
 '|---|---|---:|---:|---:|---|---|---:|---:|---:|---:|---:|---:|']
for d in runs:
 for x in d['completed']:
  p=x['pointLeaders'][0]; rows.append(f"| {d['mode']} {d['seed']} | {x['year']}–{str(x['year']+1)[-2:]} | {x['teamGoalsPerGame']:.3f} | {x['teamShotsPerGame']:.2f} | {x['savePct']:.2f}% | {x['teamGFMin']}–{x['teamGFMax']} | {p['name']} ({p['pts']}) | {x['hundredPoint']} | {x['sixtyGoal']} | {x['nhlSkaterAge']:.2f} | {x['ahl85End']} | {x['capPctEnd']:.2f}% | {x['under70PctEnd']} |")
rows+=['', '### Scoring benchmark comparison', '',
 '| Metric | Current-era reference target | Fresh-run mean | Fresh-run range |',
 '|---|---:|---:|---:|',
 f"| Hockey goals/team/game | 3.0718 | {mean('teamGoalsPerGame'):.3f} | {spread('teamGoalsPerGame')} |",
 f"| On-target shots/team/game | 28.3134 | {mean('teamShotsPerGame'):.2f} | {spread('teamShotsPerGame')} |",
 f"| Goalie save percentage | 89.7392% | {mean('savePct'):.2f}% | {spread('savePct')}% |",
 '', 'Reference methodology and sources: `docs/SCORING-CALIBRATION.md` and `data/scoring-calibration.json`. Ten completed seasons plus a 15% weighting for the observed partial 2026–27 league environment inform the rates, but the 2026–27 real results are not inserted into career histories. League-level alignment is not a guarantee that each individual scoring tail or draft class is perfect.',
 '', '### Competitive position and cap-space outliers', '',
 'End-of-regular-season cap snapshots split the 31 CPU clubs into top eight, middle fifteen and bottom eight by NHL points (wins as a secondary sort). These are standings-based proxies, not the actual AI competitive-window flags; the comparison does not establish causation.', '',
 '| Standings group | Club-seasons | Mean cap room (USD M) | Mean cap utilization | Cap use range |',
 '|---|---:|---:|---:|---:|']
groups=defaultdict(list)
bottom_more=0
comparisons=0
for d in fresh:
 for s in d['completed']:
  matches=[a for a in d['snapshots'] if a['label']=='End of regular season' and a['year']==s['year']]
  if not matches:continue
  snap=matches[-1]; ceiling=snap['cap']; cap={x['tid']:x['cap'] for x in snap['teams']}
  rank=sorted((t for t in s['teamStandings'] if t['tid']!=d['humanClub']),key=lambda t:(-t['pts'],-t['w'],t['tid']))
  season_groups={}
  for name,group in [('Top 8',rank[:8]),('Middle 15',rank[8:-8]),('Bottom 8',rank[-8:])]:
   entries=[{'seed':d['seed'],'year':s['year'],'team':t['tid'].removeprefix('PRO-'),'pts':t['pts'],'room':ceiling-cap[t['tid']],'use':100*cap[t['tid']]/ceiling} for t in group]
   groups[name].extend(entries)
   season_groups[name]=statistics.mean(x['room'] for x in entries)
  comparisons+=1
  bottom_more+=season_groups['Bottom 8']>season_groups['Top 8']
for name,group in groups.items():
 rows.append(f"| {name} | {len(group)} | ${statistics.mean(x['room'] for x in group):.2f}M | {statistics.mean(x['use'] for x in group):.2f}% | {min(x['use'] for x in group):.2f}–{max(x['use'] for x in group):.2f}% |")
if comparisons:
 rows+=['', f'Bottom-eight groups had more mean unused cap than top-eight groups in {bottom_more}/{comparisons} simulated seasons. Cap space should not be uniform: entry-level bargains, existing expensive contracts and poor performance can produce exceptions.', '']
 for description,example in [('Most cap room among bottom-eight clubs',max(groups['Bottom 8'],key=lambda x:x['room'])),('Most cap room among top-eight clubs',max(groups['Top 8'],key=lambda x:x['room'])),('Least cap room among bottom-eight clubs',min(groups['Bottom 8'],key=lambda x:x['room']))]:
  rows.append(f"- {description}: {example['team']}, {example['year']}–{str(example['year']+1)[-2:]} (seed {example['seed']}), {example['pts']} standings points, ${example['room']:.2f}M room, {example['use']:.1f}% cap use.")
 rows+=['', 'Sub-floor payroll outliers remain a documented gap. A future salary-floor mechanic should preserve strategic rebuilding flexibility while requiring compliance with the modeled payroll range.']
# Actual strategy labels are recorded by revised audits (not inferred from standings).
actual=defaultdict(list)
for d in runs:
 for snap in d['snapshots']:
  if snap['label']!='End of regular season':continue
  for t in snap['teams']:
   if t['tid']==d['humanClub'] or t.get('preferredPayroll') is None:continue
   actual[(d['mode']+' mature' if d in mature else d['mode'],t['window'])].append((100*t['cap']/snap['cap'],snap['cap']-t['cap'],100*t['preferredPayroll']/snap['cap']))
if actual:
 rows+=['','### Actual AI competitive windows (end of regular season)','',
 'Measured from the clubs’ actual AI strategy labels, not standings rank. The labels can change with performance; the targets are discretionary planning preferences rather than mandatory spending limits. Existing commitments may exceed target and no salary floor is enforced.',
 '', '| Run category | Window | Club-seasons | Actual cap use | Actual cap room | Mean preferred use |', '|---|---|---:|---:|---:|---:|']
 for (mode,window),entries in sorted(actual.items()):
  rows.append(f"| {mode} | {window} | {len(entries)} | {statistics.mean(x[0] for x in entries):.2f}% | ${statistics.mean(x[1] for x in entries):.2f}M | {statistics.mean(x[2] for x in entries):.2f}% |")
if mature:
 rows+=['','### Mature-world strategy transition','']
 for d in mature:
  a=d['snapshots'][0];b=opening(d)
  rows.append(f"- Starting from a copied {d['initialYear']} regular-season opening (same baseline state, not a fresh world): mean CPU cap use {a['capPct']:.2f}% → {b['capPct']:.2f}% at the {b['year']} opening. Input unchanged: {d['sourceSaveUnchanged']}.")
rows+=['', '### Player development, retention and cap use', '',
 '| Run | Final year | Players incl. historical/retired | Active NHL contracts | 85+ unsigned (regular-season end) | CPU 85+ AHL ≥84-day streak | CPU 85+ AHL at final opening | CPU mean contracts at final opening |',
 '|---|---:|---:|---:|---:|---:|---:|---:|']
for d in runs:
 if not d['completed']:continue
 x=d['completed'][-1]; o=opening(d)
 rows.append(f"| {d['mode']} {d['seed']} | {x['year']} | {x['generatedPopulation']} | {x['currentContracts']} | {len(x['eliteUnsigned'])} | {sum(s['ahl85Streak84Plus'] for s in d['completed'])} | {o['ahl85']} | {o['prospects']['meanContracts']:.2f} |")
rows+=['','| Run | CPU extensions signed in regular season | Expiring CPU 85+ players | Retained/signed | Signed elsewhere | Retired | Other/unsigned |',
 '|---|---:|---:|---:|---:|---:|---:|']
for d in runs:
 t=d['offseasonTransitions']; outcomes={}
 for v in t:
  for k,nv in v['outcomes85'].items():outcomes[k]=outcomes.get(k,0)+nv
 x=sum(v['expired85'] for v in t)
 a,b,c=(outcomes.get(k,0) for k in ['retained-signed','signed-elsewhere','retired'])
 rows.append(f"| {d['mode']} {d['seed']} | {sum(s['transactionTypes'].get('extension-signed',0) for s in d['completed'])} | {x} | {a} | {b} | {c} | {x-a-b-c} |")
if any(d['snapshots'][-1].get('population') for d in runs):
 rows+=['','### Inactive career lifecycle','',
 '| Run | Initial active unowned/unassigned | Final active unowned/unassigned | Retired in inactivity | Total retired | Unowned 3+ inactive seasons |',
 '|---|---:|---:|---:|---:|---:|']
 for d in runs:
  a=d['snapshots'][0].get('population',{});b=d['snapshots'][-1].get('population',{})
  if b:rows.append(f"| {d['mode']} {d['seed']} | {a.get('unownedInactive','—')} | {b['unownedInactive']} | {b['retiredInactivity']} | {b['retired']} | {b['unownedInactive3Plus']} |")
 rows+=['','Retired career records are retained and searchable. The inactivity rule only counts full simulated seasons without team, rights or games; below 78 overall at age 24+ after at least three years, or below 82 overall at age 28+ after four. Higher-rated unsigned players are not retired by this rule.']
rows+=['','### Pick ownership and restricted market', '',
 '| Run | Imported corroborated owners | Claims resolved | Partial/review | Pending | Reserved at terminal checkpoint | Pick IDs unique | Arbitration status counts | Offer sheet status counts |',
 '|---|---:|---:|---:|---:|---:|---|---|---|']
for d in runs:
 p=d['snapshots'][-1]['pickClaims']
 rows.append(f"| {d['mode']} {d['seed']} | {p['source']['imported']} | {p['resolved']} | {p['partial']} | {p['pending']} | {p['reserved']} | {p['unique']}/{p['owned']} | {', '.join(f'{k}: {v}' for k,v in p['arbitrations'].items()) or 'none'} | {', '.join(f'{k}: {v}' for k,v in p['sheets'].items()) or 'none'} |")
rows+=['', 'Draft uniqueness checked at each opening: '+('PASS' if all(t['draftPicks']==t['uniquePlayers']==t['uniquePickIds']==224 for d in runs for t in d['offseasonTransitions']) else 'REVIEW')+'. Offer sheets and arbitration are also exercised by targeted scenarios; natural occurrence is not guaranteed in a particular seeded world.',
 '', '### Original save compatibility', '']
for d in legacy:
 a=d['snapshots'][0]; b=opening(d)
 rows.append(f"- Original save SHA-256: `{d['sourceSaveHash']}`; unchanged: **{d['sourceSaveUnchanged']}**. Loaded {d['initialYear']} ({d['initialPhase']}); final opening year {b['year']}.")
 rows.append(f"- CPU over-50-contract clubs: {a['over50']} → {b['over50']}; max contracts {a['maxContracts']} → {b['maxContracts']}; CPU AHL 85+ players: {a['ahl85']} → {b['ahl85']}; invalid active rosters {a['invalidRoster']} → {b['invalidRoster']}; over-cap clubs {a['overCap']} → {b['overCap']}. Average CPU payroll grew from {a['capPct']:.2f}% to {b['capPct']:.2f}% of the cap. No forced contract cancellation or retroactive pick changes.")
 rows.append(f"- Legacy regular-season over-50-contract team-days: {n(total('contractTeamDays',d['completed']))} (inherited signed contracts allowed to expire); active-roster and cap violation team-days: {n(total('rosterTeamDays',d['completed']))} / {n(total('capTeamDays',d['completed']))}.")
rows+=['','## Scope and caveats','',
 '- Source evidence: 92 corroborated ownership records and 16 structured condition groups; 549 no-trade reports are not ownership verification. Untested/unknown real-world obligations remain provisional and may resolve partially rather than invent a missing asset. The import is for new saves only.',
 '- Contract forecasts assume 4% future cap growth; actual simulated increases are variable. The cap-indexed market version scales new non-ELC salary demands with the latest published cap, while existing contracts retain their nominal AAV. Qualifying amounts use AAV when annual base salary is unavailable. Service, qualifying one-way criteria, arbitration awards, compensation thresholds, regular-season cap exceptions, lottery rules and exact CBA deadlines are modeled approximations, not an official compliance engine. Cap floor spending is not enforced.',
 '- Injuries can result in short game benches. No full LTIR/daily cap accrual, emergency recall rules or all real-world clause and compensation permutations. CPU strategy and league-wide game/contract distribution remain tunable.',
 '- Existing legacy-save overages may persist until actual contracts expire; no contractual assets are silently removed. Old missing history is not reconstructed.',
 '- Independent data validation, full non-NHL roster/history coverage, all the requested international tournaments, richer chemistry and later interface redesign remain separate work. This report concerns the core franchise simulation foundation.',
 '- Engine/VM tests do not establish real Chromium/Windows visual QA; the installed Chromium launcher was missing its binary. Offline browser compatibility still requires a local playtest.',
 '', '## Reproduction', '',
 '```sh', 'npm test', 'node tools/audit_multiseason.js fresh 10 seed12345.json 12345', 'node tools/audit_multiseason.js fresh 5 seed88411.json 88411', 'node tools/audit_multiseason.js save 1 legacy.json YOUR_COPY.rink', 'python tools/summarize_phase1.py report.md seed12345.json seed88411.json legacy.json', '```', '']
out.write_text('\n'.join(rows),encoding='utf-8')
print(f'{out}: {len(seasons)} seasons, all complete={all(complete(d) for d in runs)}')
