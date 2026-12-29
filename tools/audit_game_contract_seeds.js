// Audit the same exact identity and contract source decisions used by the runnable game.
const fs=require('node:fs'), path=require('node:path'), E=require('../src/engine');
const data={chlClubs:require('../data/official-chl-clubs.json'),leagueDirectory:require('../data/other-league-directory.json'),historical:require('../data/historical-player-index.json'),contractEvidence:require('../data/official-contract-evidence.json'),rosters:require('../data/nhl-rosters.json'),legacy:require('../data/legacy-roster-facts.json'),stats:require('../data/rating-seeds.json')};
const s=E.newGame(20261225,'PRO-TOR','Audit',data);
const original=new Map(Object.entries(data.rosters).flatMap(([club,r])=>[...r.forwards,...r.defensemen,...r.goalies].map(p=>[String(p.id),club])));
const records=Object.values(s.players).filter(p=>p.real).map(p=>{
 const source=p.contract.source||'modeled',c=data.contractEvidence.contracts[p.nhlId],isOfficial=['official-announcement','public-contract-reference'].includes(source);
 return {nhl_id:p.nhlId,name:p.name,birth_date:p.birthDate,roster_club:original.get(String(p.nhlId)),source,
   legacy_source_id:p.legacyId||'',seed_cap_hit_usd:source==='modeled'?'':Math.round(p.contract.hit*1e6),seed_years_remaining:source==='modeled'?'':p.contract.years,
   source_url:isOfficial?c.source:'',additional_source_url:isOfficial?c.additionalSource||'':'',notes:source==='modeled'?'No source-backed term in build; simulation placeholder excluded from audit values.':source==='legacy'?'Inferred encoded roster term, not independently confirmed.':source==='public-contract-reference'?'Public indexed contract source, confirmation outstanding.':'Official announcement; exact cap where separately reported. Retention and all clauses not validated.'};
});
const cols=Object.keys(records[0]),csv=v=>'"'+String(v??'').replaceAll('"','""')+'"';
fs.writeFileSync(path.join(__dirname,'../data/game-contract-seed-audit.csv'),[cols.join(','),...records.map(r=>cols.map(c=>csv(r[c])).join(','))].join('\n')+'\n');
const counts=records.reduce((a,r)=>(a[r.source]=(a[r.source]||0)+1,a),{});
console.log(counts, '\nUnverified placeholders:',records.filter(r=>r.source==='modeled').map(r=>r.name).join(', '));
