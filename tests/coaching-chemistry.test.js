const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const filename=path.resolve(__dirname,'../src/engine.js'),m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));m._compile(fs.readFileSync(filename,'utf8').replace('return {scouting:Scouting,','return {auditGame:recordGame,scouting:Scouting,'),filename);
const E=m.exports,s=E.newGame(43733,'PRO-SJS'),t=s.teams[s.club],cpu=s.leagues.PRO.teams.find(id=>id!==s.club);
assert.equal(t.coaching.system,'balanced');assert(new Set(s.leagues.PRO.teams.map(id=>s.teams[id].coaching.system)).size>1);
const rng=s.rng,prior=JSON.stringify(s.teams[cpu].coaching);
assert(E.setCoachingSystem(s,s.club,'rush'));assert(!E.setCoachingSystem(s,cpu,'rush'));assert(!E.setCoachingSystem(s,s.club,'fake'));
E.initCoaching(s);assert.equal(s.rng,rng);assert.equal(JSON.stringify(s.teams[cpu].coaching),prior);assert.equal(t.coaching.system,'rush');
const l=E.lineup(s,s.club);t.lineup=structuredClone(l);assert(E.setCoachingSystem(s,s.club,'structure'));assert.deepEqual(E.lineup(s,s.club),l);
const before=E.lineChemistry(s,s.club,l),rs={[s.club]:E.roster(s,s.club),[cpu]:E.roster(s,cpu)};
const fake=(id,role)=>({id,pos:'C',ovr:80,attrs:{skating:70,shooting:70,passing:70,defense:70,iq:70,physical:70,[role]:98}});
const pair=[fake('a','shooting'),fake('b','passing')];
assert(E.unitChemistry(s,s.club,pair).fit>E.unitChemistry(s,s.club,[pair[0],fake('c','shooting')]).fit);
let snapshot=structuredClone(s),r=E.auditGame(s,{id:'test',home:s.club,away:cpu,day:s.day},rs);
const after=E.lineChemistry(s,s.club,l);assert(after.F[0].shared>before.F[0].shared);
for(const [id,shot,goal] of [[s.club,r.shotsH,r.hockeyGoalsH],[cpu,r.shotsA,r.hockeyGoalsA]]){
 const sk=r.box[id].filter(p=>p.pos!=='G');assert.equal(sk.reduce((a,p)=>a+p.shots,0),shot);assert.equal(sk.reduce((a,p)=>a+p.g,0),goal);
}
let replay=E.auditGame(snapshot,{id:'test',home:s.club,away:cpu,day:snapshot.day},{[s.club]:E.roster(snapshot,s.club),[cpu]:E.roster(snapshot,cpu)});assert.deepEqual(r,replay);
s.day+=400;assert.equal(E.lineChemistry(s,s.club,l).F[0].shared,0);
let d=structuredClone(s);delete d.teams[cpu].coaching;delete d.teams[cpu].chemistry;E.migrateGame(d);assert(d.teams[cpu].coaching);assert(d.teams[cpu].chemistry);assert.equal(d.teams[s.club].coaching.system,'structure');
console.log('PASS tactical controls, CPU variation, manual lines, chemistry complement and decay, deterministic NHL score/shot accounting and migration');
