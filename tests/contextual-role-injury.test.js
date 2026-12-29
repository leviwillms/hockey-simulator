const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const filename=path.resolve(__dirname,'../src/engine.js'),m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));m._compile(fs.readFileSync(filename,'utf8').replace('return {scouting:Scouting,','return {auditGame:recordGame,auditRelationships:relationships,auditInjury:notifyLineupInjury,scouting:Scouting,'),filename);
const E=m.exports,s=E.newGame(8403,'PRO-SJS'),t=s.teams[s.club],r=E.roster(s,s.club),f=r.filter(p=>!['D','G'].includes(p.pos)).slice(0,12);
assert.equal(f.length,12);
for(let [i,p] of f.entries()){p.ovr=[89,95,86,88,86,85,87,87,86,82,82,79][i];p.age=24;p.pot=Math.max(p.ovr,84);p.personality='Reserved';p.injury=0;p.history=[];p.contract.hit=1;}
for(let p of r.filter(p=>!f.includes(p)&&!['D','G'].includes(p.pos)))p.ovr=74;
s.day=60;
const clock=Math.floor(Date.UTC(s.year,9,1)/86400000)+s.day;
function deploy(p,minutes,n=12){p.deployment={team:p.team,games:Array.from({length:n},(_,i)=>({clock:clock-(n-1-i)*2,value:minutes}))};}
const noah=f[11],star=f[6],mature=f[9];
deploy(noah,8.8);deploy(star,12);deploy(mature,8.8);
const initialRng=s.rng,initial=JSON.stringify(s),report=E.roleReport(s,noah);
assert.equal(report.depthRank,12);assert.equal(report.leagueTarget,12);assert.equal(report.target,9);assert.equal(report.label,'Fourth line');assert(!report.underused);assert(!E.roleReport(s,mature).underused);assert(E.roleReport(s,star).underused);assert.equal(s.rng,initialRng);assert.equal(JSON.stringify(s),initial);
noah.personality='Ambitious';noah.age=21;noah.pot=90;assert(!E.roleReport(s,noah).underused);assert(E.roleReport(s,noah).target>report.target);
noah.personality='Team-first';noah.age=24;assert(E.roleReport(s,noah).target<=report.target);
noah.history=[{year:s.year-1,leagueStats:{PRO:{gp:70,toi:70*15}}}];assert(E.roleReport(s,noah).target>8.5);
noah.history=[];noah.deployment.previous=Array.from({length:12},(_,i)=>({clock:clock-30-i*2,value:15}));assert(E.roleReport(s,noah).target>8.5);delete noah.deployment.previous;
noah.personality='Reserved';deploy(noah,0);assert(E.roleReport(s,noah).underused);noah.injury=5;assert(!E.roleReport(s,noah).underused);noah.injury=0;deploy(noah,8.8,5);assert(!E.roleReport(s,noah).underused);deploy(noah,8.8);
noah.rolePromise={team:s.club,status:'pending',target:13,played:2,sum:17.6};assert.equal(E.roleReport(s,noah).target,13);assert(E.roleReport(s,noah).underused);assert.equal(noah.rolePromise.status,'pending');delete noah.rolePromise;
// The same 79 OVR forward on a thin roster has a different expectation.
for(let p of f.slice(0,7))p.ovr=75;assert.equal(E.roleReport(s,noah).target,12);assert(E.roleReport(s,noah).underused);
for(let [i,p] of f.entries())p.ovr=[89,95,86,88,86,85,87,87,86,82,82,79][i];
let oldRole={id:'e'+(++s.nextEvent),type:'role',teamId:s.club,playerId:noah.id,year:s.year,day:s.day,choices:['Increase ice time'],resolved:false};s.events.unshift(oldRole);E.auditRelationships(s,{[s.club]:r});assert(oldRole.resolved);assert(!noah.rolePromise);
const l=E.lineup(s,s.club);t.lineup=structuredClone(l);
const hurt=s.players[l.F[0]];hurt.injury=10;
const e=E.auditInjury(s,hurt,l);assert(e.affectedSlots.some(z=>z.group==='F'&&z.index===0));assert.equal(E.pendingLineInjuries(s)[0].id,e.id);assert(!E.lineup(s,s.club).F.includes(hurt.id));assert.equal(t.lineup.F[0],hurt.id);
let saved=structuredClone(s);E.migrateGame(saved);assert.equal(E.pendingLineInjuries(saved)[0].id,e.id);
assert(E.resolveEvent(s,e.id,'Auto-resolve'));assert.equal(E.pendingLineInjuries(s).length,0);assert.equal(t.lineup.F[0],hurt.id);
for(let i=1;i<l.F.length;i++)assert.equal(E.lineup(s,s.club).F[i],l.F[i]);hurt.injury=0;assert.equal(E.lineup(s,s.club).F[0],hurt.id);
// Old non-actionable alerts are not resurrected.
let legacy=E.auditInjury(s,hurt,l);delete legacy.lineupDecision;hurt.injury=4;assert.equal(E.pendingLineInjuries(s).length,0);hurt.injury=0;
// Confirm a real simulated game produces a decision event on injury.
let cpu=s.leagues.PRO.teams.find(id=>id!==s.club),rs={[s.club]:r,[cpu]:E.roster(s,cpu)};let found=false;
for(let i=0;i<100&&!found;i++){s.day++;for(let p of [...r,...rs[cpu]])p.injury=0;E.auditGame(s,{id:'injury-test-'+i,home:s.club,away:cpu,day:s.day},rs);found=E.pendingLineInjuries(s).length>0;}
assert(found,'simulated injury creates actionable event');console.log('PASS contextual role: reconstructed 79 OVR fourth line, star underuse, thin roster, personalities, history, healthy scratches, injury exclusion, promise, legacy event and real game injury.');
console.log('Stacked roster fixture:',JSON.stringify({rating:noah.ovr,rank:report.depthRank,oldTarget:report.leagueTarget,newTarget:report.target,recent:report.recent,satisfaction:report.satisfaction,underused:report.underused}));
