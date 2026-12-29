#!/usr/bin/env python3
"""Summarize Phase 3A audit JSON snapshots, excluding partial seasons."""
import json
import sys
from pathlib import Path
from statistics import mean

root = Path(sys.argv[1])
names = ["baseline-fresh", "baseline-mature", "v1-fresh", "v1-mature", "updated-fresh", "updated-mature"]
rows = []
for name in names:
    p = root / (name + ".json")
    if not p.exists():
        continue
    d = json.loads(p.read_text())
    c, off = d["completed"], d["offseasonTransitions"]
    opens = [x for x in d["snapshots"] if x["label"] == "Opening camp"]
    games = sum(x["games"] for x in c)
    checks = ["rosterTeamDays", "capTeamDays", "gameRosterDays", "gameCapDays", "goalAccountingErrors", "shotAccountingErrors", "goalieAccountingErrors", "missingBoxRows"]
    windows = {}
    for window in ["Contender", "Balanced", "Rebuilding"]:
        # Weight team-season observations rather than a season with one club
        # equally to one with ten clubs.
        a = [(x["windows"][window]["clubs"], x["windows"][window]["capPct"]) for x in opens if x["windows"][window]["clubs"]]
        total = sum(n for n, _ in a)
        windows[window] = round(sum(n*v for n, v in a)/total, 2) if total else None
    rows.append(dict(run=name, engineHash=d["engineHash"], target=d["targetSeasons"], completed=len(c),
                     first=c[0]["year"] if c else None, last=c[-1]["year"] if c else None,
                     games=games, transitions=len(off), draftSelections=sum(x["draftPicks"] for x in off),
                     checks={k:sum(x[k] for x in c) for k in checks}, issues=len(d["issues"]),
                     sourceUnchanged=d["sourceSaveUnchanged"], failure=d["failure"],
                     goalsPerTeamGame=round(mean(x["teamGoalsPerGame"] for x in c), 3) if c else None,
                     savePct=round(mean(x["savePct"] for x in c), 2) if c else None,
                     windowUtilization=windows,
                     openings=[{"year":x["year"],"cap":x["cap"],"capPct":x["capPct"],"over50":x["over50"],"ahl85":x["ahl85"],
                                "unsigned85":x["highEndMarket"]["total"],"ufa85":x["highEndMarket"]["ufa"],"rfa85":x["highEndMarket"]["rfa"],
                                "unsigned90":x["highEndMarket"]["ovr90plus"],"windows":x["windows"]} for x in opens]))
replays = {}
for n in ["baseline", "v1", "updated"]:
    p = root / f"market-replay-{n}.json"
    if p.exists():
        d = json.loads(p.read_text())
        replays[n] = dict(year=d["year"], inputHash=d["inputHash"], engineHash=d["engineHash"], days=d["days"],
                          start=d["counts"][0], end=d["counts"][-1], transactions=d["transactions"])
result = {"runs":rows,"matchedReplay":replays,"totalCompleted":sum(x["completed"] for x in rows),"totalGames":sum(x["games"] for x in rows),
          "totalTransitions":sum(x["transitions"] for x in rows),"totalDraftSelections":sum(x["draftSelections"] for x in rows)}
print(json.dumps(result,indent=2))
