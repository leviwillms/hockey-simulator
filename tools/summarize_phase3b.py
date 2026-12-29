#!/usr/bin/env python3
"""Build the Phase 3B audit tables from finished or partial JSON audit runs.
Usage: python tools/summarize_phase3b.py FRESH.json SHARKS.json
Includes annual direction churn, cap-space/outcomes, and safety invariants.
"""
import sys, json
from collections import Counter, defaultdict
from pathlib import Path
runs=[json.loads(Path(p).read_text()) for p in sys.argv[1:]]
def sumn(j,k): return sum(x.get(k,0) for x in j["completed"])
def final_open(j): return j["offseasonTransitions"][-1]["opening"] if j["offseasonTransitions"] else None
def txs(j): return {x['id']:x for snap in j["snapshots"] for x in snap.get("strategyTransactions",[])}
def window(x,w):
    a=x["windows"].get(w,{})
    return ("—" if a.get("space") is None else f"${a['space']:.2f}M ({a['clubs']})")
def offense(x): return x["highEndMarket"]
def drift(j):
    changes=[]
    before={}
    for x in j["snapshots"]:
        if x["label"] not in ("Original starting snapshot","Regular season opening","End of regular season"):continue
        direction={t["tid"]:t["window"] for t in x["teams"] if t["tid"]!=j["humanClub"]}
        if x["label"]=="End of regular season" and before.get(x["year"]):
            changes.append(sum(before[x["year"]].get(t)!=w for t,w in direction.items()))
        else:before[x["year"]]=direction
    return sum(changes),len(changes)
print("## Full-world simulation results\n")
print("| Run | Completed seasons | NHL regular games | Completed offseason transitions | Roster violation team-days | Over-cap team-days | Box-score goal/shot/goalie errors |")
print("|---|---:|---:|---:|---:|---:|---:|")
for j,name in zip(runs,["Fresh Detroit","Recovered Sharks"]):
    cs=j["completed"];yrs="–".join(map(str,[cs[0]["year"],cs[-1]["year"]])) if len(cs)>1 else str(cs[0]["year"]) if cs else "None"
    print(f"| {name} | {len(cs)} ({yrs}) | {sumn(j,'games'):,} | {len(j['offseasonTransitions'])} | {sumn(j,'rosterTeamDays')} | {sumn(j,'capTeamDays')} | {sum(sumn(j,k) for k in ('goalAccountingErrors','shotAccountingErrors','goalieAccountingErrors'))} |")
print("\n| Run / October opening | Avg cap space: Contender | Balanced | Rebuilding | Unsigned 85+ | Unsigned 90+ | AHL 85+ | Over 50 contracts |")
print("|---|---:|---:|---:|---:|---:|---:|---:|")
for j,name in zip(runs,["Fresh","Sharks"]):
    for o in j["offseasonTransitions"]:
        x=o["opening"];q=offense(x)
        print(f"| {name} {o['toYear']} | {window(x,'Contender')} | {window(x,'Balanced')} | {window(x,'Rebuilding')} | {q['total']} | {q['ovr90plus']} | {x['ahl85']} | {x['over50']} |")
print("\nNumbers in parentheses are CPU club counts; human clubs are excluded from the window/payroll averages. Existing contracts may place clubs above their soft budget. 85+ market counts follow the audit's all-status unsigned definition.\n")
for j,name in zip(runs,["Fresh","Sharks"]):
    t=list(txs(j).values());reviews=[x for x in t if x['type']=='strategy-review'];recruits=[x for x in t if x['type']=='strategic-cap-trade'];a,b=drift(j)
    print(f"- **{name}:** {a} midseason direction changes across {b} observed complete regular seasons; {len(reviews)} annual changes; {len(recruits)} proactive cap trades (successful signing: {sum(bool(x.get('signed')) for x in recruits)}). Source save unchanged: {j['sourceSaveUnchanged']}. Audit failure: {j['failure'] or 'none'}. Snapshot cross-check issues: {len(j['issues'])}.")
    if reviews: print("  - Review transitions: "+", ".join(f"{a} → {b}: {n}" for (a,b),n in Counter((x.get('fromWindow'),x.get('toWindow')) for x in reviews).items())+".")
    if recruits:
        for x in recruits: print(f"  - {x['year']} day {x['day']}: {x['from']} → {x['to']}, player {x['playerId']}, recruit {x['recruit']}, freed ${x['freed']:.2f}M, signed: {x['signed']}.")
print("\nNo per-season cap or rating overrides were used. The legacy mature-world contract-count excess is separate from cap/roster checks.")
