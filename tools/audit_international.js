// Two-season real-data franchise audit. National game rows never mutate club stats.
const assert=require('node:assert/strict'),E=require('../src/engine');
const data={wjcRosters:require('../data/iihf-2027-roster-snapshot.json'),federationEvidence:require('../data/federation-evidence.json'),chlClubs:require('../data/official-chl-clubs.json'),leagueDirectory:require('../data/other-league-directory.json'),contractEvidence:require('../data/official-contract-evidence.json'),historical:require('../data/historical-player-index.json'),pickAudit:require('../data/pick-ownership-audit.json'),rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json')};
const mode=process.argv[2]||'sandbox',years=Number(process.argv[3]||2),s=E.newGame(39178,'PRO-SJS','WJC integration audit',data);E.international.setMode(s,mode);
for(let z=0;z<years;z++){
 E.fillRoster(s,s.club);let gaps=0;while(s.phase==='regular'){let n=E.advance(s,E.regularEnd(s)-s.day);if(s.phase==='regular'){assert(++gaps<10,s.advanceBlock);E.fillRoster(s,s.club);assert(n>0||!E.rosterStatus(s,s.club).issues.length,s.advanceBlock);}}
 let e=s.international.editions[s.year+1],players=Object.values(s.players);if(mode==='off')assert(!e);else{assert(e?.status==='complete');assert.equal(e.fixtures.length,mode==='sandbox'?40:29);assert.equal(e.fixtures.filter(f=>f.played).length,e.fixtures.length);}
 for(let tid of s.leagues.PRO.teams){assert.equal(s.teams[tid].record.gp,84,tid);assert(E.cap(s,tid)<=s.salaryCap+.011,tid);assert(E.contractCount(s,tid)<=50,tid);assert(E.rosterStatus(s,tid).issues.length===0,tid);}
 for(let p of players){assert(!p.leagueStats.INT);for(let [l,st] of Object.entries(p.leagueStats||{})){assert.equal(Object.entries(p.clubStats||{}).filter(([id])=>s.teams[id]?.league===l).reduce((n,[,q])=>n+q.gp,0),st.gp);}}
 let report={year:s.year,nHLGames:s.results.filter(g=>g.league==='PRO').length,nationalGames:e?.fixtures.length||0,medals:e?.medals,players:players.length,internationalOnly:players.filter(p=>p.internationalOnly).length,cpuViolations:E.cpuViolations(s)};
 assert.equal(report.nHLGames,1344);console.log(JSON.stringify(report));
 if(z+1===years)break;
 assert(E.simulatePlayoffs(s));assert(E.startDraft(s));let guard=0;while(s.phase==='draft'||s.phase==='draft-choice'){assert(++guard<300,'draft stalled');if(s.phase==='draft-choice'){let claim=(s.pickClaims||[]).find(q=>q.status==='choice');if(!claim)throw Error('draft choice unresolved');E.choosePickCondition(s,claim.id,claim.reserved[0]);}else E.autoDraft(s,false);}
 assert.equal(s.phase,'resign');assert(E.beginFreeAgency(s));E.fillRoster(s,s.club);assert(E.nextSeason(s),s.advanceBlock);
}
console.log('PASS',mode,years,'seasons, NHL games/rosters/cap/contracts, international ledger and club splits.');
