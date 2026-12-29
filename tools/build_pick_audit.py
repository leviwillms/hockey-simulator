"""Cross-reference reported future picks using an explicit evidence manifest.
No owner inferred from absence of a reported trade. Condition groups reserve
alternative picks for review, rather than assigning multiple owners."""
import csv, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
data=ROOT/'data'; export=data/'history/export'
ev=json.loads((data/'pick-audit-evidence.json').read_text())
candidates=list(csv.DictReader((export/'future_pick_ownership_candidates.csv').open()))
owner={x['pickId']:x for x in ev['owners']}
assert len(owner)==len(ev['owners'])
groups=ev['conditionalGroups']
rows=[]
for c in candidates:
    key=c['pick_id']; e=owner.get(key)
    g=[x for x in groups if key in x['affectedPicks']]
    assert not (e and g),(key,e,g)
    if e:
        assert e['owner']==c['source_last_reported_recipient'] or (e.get('supersedesCandidate') and len(e['sources'])>=2),(key,e,c)
        status='corroborated_reported_owner'; current=e['owner']; note=e['note']; sources=e['sources']; trade='ownership_corroborated_trade_eligibility_unverified'
    elif g:
        status='conditional_commitment_review'; current=''; note=' | '.join(x['summary'] for x in g); sources=list(dict.fromkeys(s for x in g for s in x['sources'])); trade='encumbered_review_required'
    else:
        status={'no_trade_reported':'no_trade_reported_not_verified','reported_trade_chain':'single_source_reported_chain','requires_condition_review':'unresolved_reported_condition'}[c['record_status']]
        current=''; note='No independent corroboration recorded.'; sources=[]; trade='unknown'
    rows.append({'pick_id':key,'draft_year':int(c['draft_year']),'round':int(c['round']),'original_club':c['original_club'],'reported_recipient':c['source_last_reported_recipient'],'corroborated_reported_owner':current,'status':status,'trade_review':trade,'condition_groups':'|'.join(x['id'] for x in g),'notes':note,'candidate_source':c['source_url'],'corroborating_sources':'|'.join(sources)})
assert len(rows)==len({x['pick_id'] for x in rows})==672
assert set(owner)<=set(x['pick_id'] for x in rows)
counts={s:sum(x['status']==s for x in rows) for s in sorted({x['status'] for x in rows})}
out={'asOf':ev['asOf'],'scope':'Evidence review only, not simulated trade inventory. Reported ownership corroborated where source agreement exists; no-trade reports, encumbrances and current availability are not presumed.','counts':counts,'conditionalGroups':groups,'rows':rows}
(data/'pick-ownership-audit.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
with (data/'pick-ownership-audit.csv').open('w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
print(counts)
