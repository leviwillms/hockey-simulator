const E=require('../src/engine'),C=require('../src/career'),assert=require('node:assert/strict');
const data={wjcRosters:require('../data/iihf-2027-roster-snapshot.json'),federationEvidence:require('../data/federation-evidence.json'),chlClubs:require('../data/official-chl-clubs.json'),leagueDirectory:require('../data/other-league-directory.json'),contractEvidence:require('../data/official-contract-evidence.json'),historical:require('../data/historical-player-index.json'),pickAudit:require('../data/pick-ownership-audit.json'),rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json')};
for(const y of [2006,2007,2008,2011,2012])assert.equal(E.international.eligible({nationalBirthYear:y},2027),y>=2007&&y<=2011);
assert(!E.international.eligible({nationalBirthYear:2008,federationStatus:'conflict'},2027));assert(!E.international.eligible({nationalBirthYear:2008,retired:true},2027));
// Reproduce the reported 2036 case: age 18 in the season, calendar
// cohort age 20. Legacy editions must not infer age from the cohort.
const oldEdition={year:2036,rosterInfo:{}},young={id:'p99',age:18,nationalBirthYear:2016,history:[]};
assert(E.international.eligible(young,2036));
assert.equal(E.international.rosterAge({year:2035},oldEdition,young),18);
assert.equal(E.international.rosterAge({year:2036},oldEdition,{...young,age:19,history:[{year:2035,age:18}]}),18);
assert.equal(E.international.rosterAge({year:2035,offseasonPrepared:2035},oldEdition,{...young,age:19,history:[{year:2035,age:18}]}),18);
assert.equal(E.international.rosterAge({year:2038},oldEdition,{...young,age:21,birthDate:'2016-12-01'}),18);
assert.equal(E.international.rosterAge({year:2038},oldEdition,young),null);
assert.equal(E.international.rosterAge({year:2038},{...oldEdition,rosterInfo:{p99:{age:18}}},{...young,age:21}),18);

for(const mode of ['sandbox','reference']){
 const s=E.newGame(91827,'PRO-SJS','International test',data);assert(E.international.setMode(s,mode));let d=E.international.dates(s.year);
 s.day=d.announce-1;E.fillRoster(s,s.club);
 let before=Object.fromEntries(Object.values(s.players).map(p=>[p.id,[p.team,p.rights,JSON.stringify(p.contract)]]));
 assert(E.advanceDay(s),s.advanceBlock);let e=s.international.editions[2027];assert(e);assert.equal(e.status,'active');assert(!E.international.setMode(s,'off'));
 const selected=Object.values(e.rosters).flat();assert.equal(new Set(selected).size,selected.length);assert.equal(selected.length,(mode==='sandbox'?12:10)*23);
 for(let id of selected){let p=s.players[id];assert(E.international.eligible(p,2027));assert.equal(e.rosterInfo[id].age,p.age);assert.equal(E.international.rosterAge(s,e,p),p.age);assert(!['PRO','DEV'].includes(s.teams[p.team]?.league));if(before[id])assert.deepEqual([p.team,p.rights,JSON.stringify(p.contract)],before[id]);}
 let clone=JSON.parse(JSON.stringify(s));E.migrateGame(clone,data);assert.deepEqual(clone.international,s.international);
 for(let i=d.announce+1;i<=d.end;i++){let gp=Object.fromEntries(Object.values(s.players).map(p=>[p.id,p.stats.gp]));assert(E.advanceDay(s),s.advanceBlock);for(let f of e.fixtures.filter(f=>f.played&&f.day===s.day))for(let b of Object.values(f.box||{}).flat())if(b.id)assert.equal(s.players[b.id].stats.gp,gp[b.id]??0,'club games incremented on national game day');}assert.equal(e.status,'complete');assert.equal(e.fixtures.length,mode==='sandbox'?40:29);assert(e.fixtures.every(f=>f.played&&f.hg!==f.ag));assert.equal(new Set(Object.values(e.medals)).size,3);
 for(let g of e.groups){let rows=E.international.standings(e,g);assert.equal(rows.reduce((a,b)=>a+b.pts,0),3*g.length*(g.length-1)/2);assert(rows.every(r=>r.gp===g.length-1));}
 for(let f of e.fixtures){for(let n of [f.home,f.away]){let box=f.box[n],home=n===f.home;assert(box.some(b=>b.pos==='G'&&!b.emergency));assert.equal(box.reduce((sum,b)=>sum+(b.g||0),0),home?f.hockeyGoalsH:f.hockeyGoalsA);assert.equal(box.reduce((sum,b)=>sum+(b.shots||0),0),home?f.shotsH:f.shotsA);let ids=new Set(box.map(b=>b.id));for(let game of s.results.filter(g=>g.day===f.day))for(let b of Object.values(game.box||{}).flat())assert(!ids.has(b.id),'double appearance');}}
 let example=selected.find(id=>E.international.career(s,id).length);assert(example);let rows=C.build(null,s.players[example],s.year,s.teams,[],E.international.career(s,example));assert(rows.some(r=>r.league==='WJC-20'&&r.regular.gp>0));assert(!s.players[example].leagueStats.INT);assert(!E.international.availability(s,example));
 assert.equal(E.advance(clone,d.end-clone.day),d.end-d.announce,clone.advanceBlock);assert.deepEqual(clone.international.editions[2027],e,'save replay deterministic');
 console.log('PASS',mode,e.fixtures.length,'games',JSON.stringify(e.medals),'selected',selected.length,'published',selected.filter(id=>s.players[id].publishedWjc2027).length,'unassigned roster & reserve profiles',Object.values(s.players).filter(p=>p.internationalOnly).length);
}
