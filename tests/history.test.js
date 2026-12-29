const assert=require('node:assert/strict'), E=require('../src/engine');
const d=require('../data/historical-player-index.json');
const data={chlClubs:require('../data/official-chl-clubs.json'),leagueDirectory:require('../data/other-league-directory.json'),historical:d,contractEvidence:require('../data/official-contract-evidence.json'),rosters:require('../data/nhl-rosters.json'),legacy:require('../data/legacy-roster-facts.json'),stats:require('../data/rating-seeds.json')};
assert.equal(d.asOf,'2026-12-25');
assert.equal(Object.values(d.players).reduce((n,p)=>n+p.rows.length,0),36053);
assert.equal(Object.values(d.teamSeasons).reduce((n,rows)=>n+rows.length,0),554);assert.equal(Object.values(d.teamStandings).reduce((n,rows)=>n+rows.length,0),554);assert.equal(Object.values(d.draftAudit).filter(x=>x.status==='official_profile_and_draft_slot_agree').length,950);
const bedard=d.players['connorbedard|2005-07-17'];
assert.equal(bedard.nhlId,'8484144');
assert(bedard.rows.some(r=>r[0]===2014&&r[1]==='Brick Invitational'));
assert(bedard.rows.some(r=>r[1]==='NHL'&&r[0]===2025));assert(Object.values(d.players).every(h=>h.rows.every(r=>r[0]<2026)));assert(Object.values(d.teamSeasons).every(rows=>rows.every(r=>r[0]<2026)));assert(Object.values(d.teamStandings).every(rows=>rows.every(r=>r[0]<2026)));
assert.equal(d.pickCandidates.length,672);
assert.equal(new Set(d.pickCandidates.map(r=>r[0])).size,672);
assert(d.pickCandidates.filter(r=>['2027-TOR-R1','2028-TOR-R1'].includes(r[0])).every(r=>r[5]==='requires_condition_review'&&!r[7]));
const s=E.newGame(20261225,'PRO-TOR','Test',data);
assert.equal(s.scoutingImport.total,433);assert(s.officialDraftUpdates>=866);
for(const [id,c] of Object.entries(data.contractEvidence.contracts)){
 const p=Object.values(s.players).find(p=>String(p.nhlId)===id);
 assert(p,c.name);assert.equal(p.contract.hit,(c.capHitUsdBySeason?.[2026]??c.aavUsd)/1000000,c.name);assert.equal(p.contract.years,c.lastSeason-2026+1,c.name);
 assert.equal(p.contract.source,c.sourceType||'official-announcement');
}
assert.equal(s.scoutingImport.linked+s.scoutingImport.added,433);
assert.equal(s.scoutingImport.conflicts.length,0);
const linked=Object.values(s.players).filter(p=>p.csProspectId);
assert.equal(new Set(linked.map(p=>p.csProspectId)).size,433);
assert(linked.every(p=>!p.rights&&s.draftClass.includes(p.id)));
assert(linked.filter(p=>p.source==='central-scouting').every(p=>p.contract.hit===0&&p.pot>=p.ovr));
for(const name of ['Maddox Schultz','Liam Pue','Parker McMillan','Madden Daneault','Lionel Dedial']){
 const ps=Object.values(s.players).filter(p=>p.name===name);
 assert.equal(ps.length,1,name);
 assert(ps[0].draftYear>=2028,name);
}
assert(!JSON.stringify(s).includes('Brick Invitational')); // Reference data never pollutes simulation saves.
console.log('PASS historical identity index, team splits, 433 unique 2027 prospects, named future prospects and unresolved pick ledger.');

const pickAudit=require('../data/pick-ownership-audit.json');
assert.equal(pickAudit.rows.length,672);
assert.equal(new Set(pickAudit.rows.map(r=>r.pick_id)).size,672);
assert.equal(pickAudit.counts.corroborated_reported_owner,92);
assert.equal(pickAudit.counts.conditional_commitment_review,31);
assert.equal(pickAudit.conditionalGroups.length,16);
for(const row of pickAudit.rows){
 assert.equal(!!row.corroborated_reported_owner,row.status==='corroborated_reported_owner');
 if(row.condition_groups) assert.equal(row.trade_review,'encumbered_review_required');
}
for(const year of [2027,2028]){
 const row=pickAudit.rows.find(r=>r.pick_id===year+'-TOR-R1');
 assert.equal(row.status,'conditional_commitment_review');assert(!row.corroborated_reported_owner);
}
assert.equal(pickAudit.conditionalGroups.find(g=>g.id==='tor-bos-phi-firsts').rule.outside['2027-TOR-R1'],'PHI');
assert.equal(pickAudit.rows.find(r=>r.pick_id==='2027-FLA-R1').corroborated_reported_owner,'CHI');
assert.equal(data.contractEvidence.contracts['8480012'].dob,'1998-11-12');
assert.equal(data.contractEvidence.contracts['8480012'].aavUsd,11600000);
assert(!data.contractEvidence.contracts['8483678']);
console.log('PASS conditional asset evidence, independent owner agreement, and same-name contract disambiguation.');
assert.equal(pickAudit.counts.no_trade_reported_not_verified,549);
assert.equal(pickAudit.rows.find(r=>r.pick_id==='2027-DET-R2').corroborated_reported_owner,'MTL');
assert.equal(pickAudit.rows.find(r=>r.pick_id==='2028-DET-R2').corroborated_reported_owner,'ANA');
const chl=require('../data/official-chl-clubs.json').clubs, logos=require('../data/logos.json');
assert.equal(chl.length,61);
assert.equal(chl.filter(r=>r.league==='WHL').length,23);
assert.equal(chl.filter(r=>r.league==='OHL').length,20);
assert.equal(chl.filter(r=>r.league==='QMJ').length,18);
assert.equal(new Set(chl.map(r=>r.game_logo_key)).size,61);
assert(chl.every(r=>r.logo_status==='cached'&&logos[r.game_logo_key]));
assert(chl.some(r=>r.game_logo_key==='Penticton Vees'&&r.legacy_team_code===null));
const directory=require('../data/other-league-directory.json').clubs;
assert.equal(directory.filter(r=>r.league==='AHL').length,32);
assert.equal(directory.filter(r=>r.league==='USHL').length,16);
assert.equal(directory.filter(r=>r.league==='NCAA').length,63);
console.log('PASS complete flagged pick review, Detroit corrections, and official league membership/logo coverage.');
