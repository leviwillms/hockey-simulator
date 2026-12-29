const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const filename=path.resolve(__dirname,'../src/engine.js'),m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));m._compile(fs.readFileSync(filename,'utf8').replace('return {scouting:Scouting,','return {auditGame:recordGame,chooseGoalie,goalieChanceFactor,scouting:Scouting,'),filename);
const E=m.exports,s=E.newGame(43733,'PRO-SJS'),t=s.teams[s.club],cpu=s.leagues.PRO.teams.find(id=>id!==s.club);
const rs=Object.fromEntries(s.leagues.PRO.teams.map(id=>[id,E.roster(s,id)]));
let l=E.lineup(s,s.club),g=l.G.map(id=>s.players[id]);assert(g.every(Boolean));
const p=g[0],rng=s.rng,ovr=p.ovr,attrs=structuredClone(p.goalieAttrs),contract=structuredClone(p.contract),before=structuredClone(t.lineup);
delete p.goalieAttrs;delete p.goalieStyle;E.ensureOnIceAttributes(s,p);
assert.equal(Object.keys(p.goalieAttrs).length,13);assert.deepEqual(p.goalieAttrs,attrs);assert.equal(s.rng,rng);assert.equal(p.ovr,ovr);assert.deepEqual(p.contract,contract);
let c=s.players[l.F[1]],fo=c.attrs.faceoffs;delete c.attrs.faceoffs;E.ensureOnIceAttributes(s,c);assert.equal(c.attrs.faceoffs,fo);assert.equal(s.rng,rng);
assert(E.setGoalieStrategy(s,s.club,'regular','tandem'));assert(E.setGoalieStrategy(s,s.club,'playoffs','workhorse'));assert(E.setGoalieStrategy(s,s.club,'rest',false));assert(!E.setGoalieStrategy(s,cpu,'regular','tandem'));assert(!E.setGoalieStrategy(s,s.club,'regularShare',1.5));assert.deepEqual(t.lineup,before);
assert(E.setFaceoffAssignment(s,s.club,'offensive',c.id));assert(!E.setFaceoffAssignment(s,s.club,'neutral',p.id));assert(!E.setFaceoffAssignment(s,cpu,'neutral',c.id));
assert(E.faceoffWinProbability({pos:'C',attrs:{faceoffs:95}},{pos:'C',attrs:{faceoffs:60}})>.64);
let f=E.nextGame(s);assert(E.setNextGoalie(s,s.club,g[1].id));assert.equal(E.chooseGoalie(s,t,g,rs[s.club],f,false).id,g[1].id);assert(E.setNextGoalie(s,s.club,null));
let drawCount=0,goals=0,shots=0;
function play(i,playoff=false){s.day=i*2;for(let tid of [s.club,cpu])for(let q of rs[tid]){q.injury=0;q.fatigue=0;}
 let res=E.auditGame(s,{id:'fixture-'+i+'-'+playoff,home:s.club,away:cpu,day:s.day},rs,playoff);
 let a=res.faceoffs[s.club],b=res.faceoffs[cpu];assert.equal(a.won,b.lost);assert.equal(a.lost,b.won);
 assert.equal(res.timeline.filter(x=>x.kind==='faceoff').length,a.won+a.lost);
 for(let tid of [s.club,cpu]){let box=res.box[tid].filter(x=>x.pos!=='G');assert.equal(box.reduce((n,x)=>n+x.fow,0),res.faceoffs[tid].won);assert.equal(box.reduce((n,x)=>n+x.fol,0),res.faceoffs[tid].lost);assert.equal(res.timeline.filter(x=>x.team===tid&&['save','goal'].includes(x.kind)).length,tid===s.club?res.shotsH:res.shotsA);}
 drawCount+=a.won+a.lost;goals+=res.hockeyGoalsA+res.hockeyGoalsH;shots+=res.shotsA+res.shotsH;return res;
}
for(let i=0;i<84;i++)play(i);
let starts=t.goalieUsage.regular.filter(x=>x.starter===g[0].id).length;assert.equal(starts,42);assert.equal(t.goalieUsage.regular.length,84);assert.equal(t.record.fow+t.record.fol,drawCount);
for(let i=84;i<104;i++)play(i,true);
let po=t.goalieUsage.playoffs.filter(x=>x.starter===g[0].id).length;assert.equal(po,17);assert.equal(t.playoffRecord.faceoffGames,20);
for(let q of g){q.ovr=86;q.trust=80;q.morale=85;q.age=27;q.personality='Loyal';q.injury=0;}
assert.equal(E.roleReport(s,g[0]).label,'Agreed tandem');g[0].personality='Ambitious';assert.equal(E.roleReport(s,g[0]).label,'Starter');g[0].personality='Loyal';g[0].rolePromise={team:s.club,status:'pending',target:.7};assert.equal(E.roleReport(s,g[0]).target,.7);
const migration=structuredClone(s);let old=migration.players[p.id];delete old.goalieAttrs;delete old.goalieStyle;const beforeMigration={ovr:old.ovr,contract:structuredClone(old.contract),stats:structuredClone(old.stats),rng:migration.rng};E.migrateGame(migration);assert(old.goalieAttrs);assert.equal(old.ovr,beforeMigration.ovr);assert.deepEqual(old.contract,beforeMigration.contract);assert.deepEqual(old.stats,beforeMigration.stats);assert.equal(migration.rng,beforeMigration.rng);
for(let [phase,day,open] of [['regular',E.tradeDeadline(s),true],['regular',E.tradeDeadline(s)+1,false],['playoffs',200,false],['draft-ready',260,true],['draft-choice',260,true],['draft',260,true],['resign',270,true]]){s.phase=phase;s.day=day;assert.equal(E.tradeWindowOpen(s),open);}
// Verify a live draft pick actually changes owner and award goes to the new club.
s.phase='draft';s.day=260;
let incoming=E.assets(s,cpu).filter(x=>x.type==='pick'&&x.p.year===s.year+1&&x.p.round>=4).find(y=>E.assets(s,s.club).some(x=>x.type==='pick'&&x.p.year===s.year+2&&x.p.round===1&&E.evaluateTrade(s,s.club,cpu,[x.id],[y.id]).accepted));
assert(incoming);let outgoing=E.assets(s,s.club).find(x=>x.type==='pick'&&x.p.year===s.year+2&&x.p.round===1&&E.evaluateTrade(s,s.club,cpu,[x.id],[incoming.id]).accepted);
s.draftOrder=[{id:incoming.id,owner:cpu,origin:incoming.p.origin,round:incoming.p.round,overall:160}];s.draftIndex=0;
assert(E.executeTrade(s,s.club,cpu,[outgoing.id],[incoming.id]).accepted);assert.equal(s.draftOrder[0].owner,s.club);assert(t.picks.some(x=>x.id===incoming.id));
console.log('PASS goalie attribute migration and independent policies; 84 controlled regular games 42/42, 20 playoff games 17/3; role agreement and promise; draw/shot accounting and draft trade window. Draws/game:',(drawCount/104).toFixed(1),'goals/game:',(goals/104).toFixed(2),'shots/game:',(shots/104).toFixed(2));
