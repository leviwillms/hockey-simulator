const E=require('../src/engine'),I=E.international,S=E.scouting,assert=require('node:assert/strict');
let s=E.newGame(54678,'PRO-SJS','Scout audit'),p=E.draftAvailable(s)[20],r=S.report(s,p),state=JSON.stringify([p.ovr,p.pot,p.attrs,p.development]),rng=s.rng,score=E.draftRank(s,p),cpu=S.cpuScore(s,p,'PRO-TOR');
let copy=JSON.parse(JSON.stringify(s)),bad=Object.keys(S.REGIONS).find(k=>k!==r.region);
for(let i=0;i<3;i++){assert(E.scout(s,p.id));assert(E.scout(copy,p.id,bad));}
let a=S.report(s,p),b=S.report(copy,copy.players[p.id]);
assert(a.high-a.low<b.high-b.low);assert(a.potHigh-a.potLow<b.potHigh-b.potLow);assert.equal(a.confidence,'High');
assert.equal(s.scoutBudget,9);assert(!E.scout(s,p.id));assert.equal(s.rng,rng);
assert.equal(JSON.stringify([p.ovr,p.pot,p.attrs,p.development]),state);
assert.equal(E.draftRank(s,p),score);assert.equal(S.cpuScore(s,p,'PRO-TOR'),cpu);
assert.equal(S.cpuScore(copy,copy.players[p.id],'PRO-TOR'),cpu);
assert(S.toggle(s,p.id));assert(S.report(s,p).watching);let migrated=JSON.parse(JSON.stringify(s));E.migrateGame(migrated);assert.deepEqual(migrated.scouting,s.scouting);assert(S.toggle(migrated,p.id));assert(!S.report(migrated,migrated.players[p.id]).watching);
let q=E.draftAvailable(s).find(x=>x.pos!=='G'&&x.id!==p.id);let before=S.report(s,q),t=s.teams[q.team];q.leagueStats[t.league]={gp:32,pts:120};q.stats={gp:32,pts:120};s.day=28;assert(S.update(s,I));let after=S.report(s,q);assert(after.observation.signal>1);assert(after.history.length>=2);assert(after.rank<=before.rank);assert.equal(after.movement,before.rank-after.rank);
s.international={mode:'sandbox',editions:{[s.year+1]:{year:s.year+1, status:'complete',fixtures:[{played:true,box:{CAN:[{id:q.id,pos:q.pos,g:2,a:3,shots:4,toi:22}]}}]}}};s.day=96;assert(S.update(s,I));let obs=S.report(s,q).observation.wjc;assert.equal(obs.stats.pts,5);assert.equal(obs.n,'CAN');assert(!S.update(s,I));
let prior=JSON.parse(JSON.stringify(s));delete prior.scouting;E.migrateGame(prior);assert(S.report(prior,prior.players[p.id]));assert.equal(S.report(prior,prior.players[p.id]).visits,3);
let dupe=E.draftAvailable(s)[0];dupe.drafted={year:s.year-1,overall:15};assert(!E.draftAvailable(s).some(x=>x.id===dupe.id));assert(!S.eligible(s,dupe));
let years=[...new Set(Object.values(s.players).filter(x=>S.eligible(s,x)).map(x=>x.draftYear))];assert(years.some(y=>y>s.year+1));
console.log('PASS public board independence, regional reports, watchlist/save migration, club and WJC observations, draft movement, historical duplicate exclusion and future classes.');
