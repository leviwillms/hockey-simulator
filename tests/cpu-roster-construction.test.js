'use strict';
const assert=require('node:assert/strict'),E=require('../src/engine');
const s=E.newGame(713920,'PRO-SJS'),tid='PRO-CHI',cpu=s.leagues.PRO.teams.filter(t=>t!==s.club);
const rng=s.rng,contracts=JSON.stringify(Object.values(s.players).map(p=>[p.id,p.contract])),styles=Object.fromEntries(cpu.map(t=>[t,E.constructionStyle(s,t)]));
assert.equal(new Set(Object.values(styles)).size,5);
for(let t of cpu){let x=E.rosterConstructionReport(s,t);assert(x.name&&x.priorities.length===5&&Number.isFinite(x.priorities[0].priority));}
assert.equal(s.rng,rng);assert.equal(JSON.stringify(Object.values(s.players).map(p=>[p.id,p.contract])),contracts);
let migrated=structuredClone(s);E.migrateGame(migrated);assert.deepEqual(Object.fromEntries(cpu.map(t=>[t,E.constructionStyle(migrated,t)])),styles);
const player=(id,pos,ovr,age=26,role='generic')=>({id,name:id,pos,age,ovr,pot:ovr+1,attrs:{shooting:ovr,passing:ovr,skating:ovr,defense:ovr,iq:ovr,physical:ovr,faceoffs:pos==='C'?89:65,...(role==='defense'?{defense:ovr+6,iq:ovr+3}:{})},contract:{years:2,hit:2}});
let active=[...Array.from({length:12},(_,i)=>player('f'+i,i<6?'LW':'RW',79)),...Array.from({length:6},(_,i)=>player('d'+i,'D',87)),player('g0','G',94),player('g1','G',80)];
let profile=E.constructionProfile(s,tid,active),center=player('newc','C',83),wing=player('neww','LW',83),goalie=player('newg','G',87),defense=player('newd','D',83);
assert(E.constructionFit(s,profile,center,4,3).adjustment>E.constructionFit(s,profile,wing,4,3).adjustment,'credit natural center scarcity');
assert(E.cpuSigningScore(s,center,tid,profile,4,3)>E.cpuSigningScore(s,defense,tid,profile,4,3),'prioritize weak forward group over stacked defense');
assert(E.constructionFit(s,profile,goalie,4,2).adjustment>E.constructionFit(s,profile,goalie,9,2).adjustment,'same player at lower cap hit is more valuable');
let weak=E.constructionProfile(s,tid,active.map(p=>p.pos==='G'?{...p,ovr:74}:p));
assert(E.constructionFit(s,weak,goalie,7,3).adjustment>E.constructionFit(s,profile,goalie,7,3).adjustment,'starter need > redundant backup');
let vet=player('old','C',85,33);assert(E.constructionFit(s,profile,vet,5,1).adjustment>E.constructionFit(s,profile,vet,5,6).adjustment);
assert(E.cpuDraftFit(s,tid,goalie,{F:6,D:4,G:0})>E.cpuDraftFit(s,tid,goalie,{F:6,D:4,G:6}));
assert(E.constructionFit(s,profile,center,4,3).adjustment<=12);
const rebuilding=cpu.find(t=>styles[t]==='development');s.teams[rebuilding].window='Rebuilding';let youth=player('young','C',83,21);youth.pot=92;let old=player('old2','C',83,32);let pp=E.constructionProfile(s,rebuilding,active);assert(E.cpuSigningScore(s,youth,rebuilding,pp,4,3)>E.cpuSigningScore(s,old,rebuilding,pp,4,3));
assert.equal(JSON.stringify(Object.values(s.players).map(p=>[p.id,p.contract])),contracts);
console.log('PASS five persistent seed-derived philosophies, report purity and migration, positional scarcity, role fit, contract/term efficiency, goalie redundancy, prospect pipeline and rebuilding priorities.');
// Exercise the actual market rather than just a score: two nearly equal RFAs
// of the same owner; a center-starved CPU has one forward vacancy.
{
 let a=E.newGame(713921,'PRO-SJS'),club='PRO-CHI';a.salaryCap=220;a.phase='free-agency';a.day=275;a.teams[club].window='Balanced';
 let roster=E.roster(a,club),forwards=roster.filter(p=>!['D','G'].includes(p.pos));while(forwards.length>11){let q=forwards.pop();q.team=a.teams[club].affiliate;}
 for(let q of forwards){q.pos='LW';q.ovr=79;q.pot=80;q.injury=0;}
 let templates=E.roster(a,a.teams[club].affiliate).filter(p=>!['D','G'].includes(p.pos)).slice(0,2);assert.equal(templates.length,2);
 for(let [i,q] of templates.entries()){q.team=null;q.rights=club;q.pos=i?'RW':'C';q.ovr=i?83:82;q.pot=q.ovr+1;q.age=25;q.freeStatus='RFA';q.qualifying=true;q.contract={years:0,hit:0};q.everNhlContract=true;q.trust=95;q.request=false;q.retired=false;q.attrs={shooting:q.ovr,passing:q.ovr,skating:q.ovr,defense:q.ovr,iq:q.ovr,physical:q.ovr,discipline:82,faceoffs:i?65:92};}
 a.freeAgents=templates.map(q=>q.id);const human=JSON.stringify(E.assets(a,a.club).map(x=>[x.id,x.type==='player'?x.p.contract:null]));
 E.aiSignings(a);
 assert.equal(templates[0].team,club,'center vacancy makes comparable center the first actual signing');assert.equal(templates[1].team,null);
 assert(E.rosterStatus(a,club).count<=23);assert(E.cap(a,club)<=a.salaryCap);assert.equal(JSON.stringify(E.assets(a,a.club).map(x=>[x.id,x.type==='player'?x.p.contract:null])),human);
}
console.log('PASS actual CPU market commits to a natural center over a slightly higher-rated redundant winger; cap/roster and human assets preserved.');
// With identical rosters/settings and game seed, these management changes
// must not modify the game result or introduce a philosophy performance bonus.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path'),Module=require('node:module'),file=path.resolve(__dirname,'../src/engine.js');
 function compile(source){let m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(source.replace('return {scouting:Scouting,','return {auditGame:recordGame,auditRs:rsMap,scouting:Scouting,'),file);return m.exports;}
 const prior=compile(zlib.gunzipSync(fs.readFileSync(path.resolve(__dirname,'../audit-evidence/phase3m-engine.js.gz'))).toString()),candidate=compile(fs.readFileSync(file,'utf8'));
 let a=prior.newGame(232323,'PRO-SJS'),b=structuredClone(a),fixture=a.schedule.find(g=>g.league==='PRO');assert(fixture);
 let x=prior.auditGame(a,structuredClone(fixture),prior.auditRs(a)),y=candidate.auditGame(b,structuredClone(fixture),candidate.auditRs(b));
 assert.deepEqual(x,y);assert.equal(a.rng,b.rng);
}
console.log('PASS identical roster/fixture produces byte-equivalent game result and RNG under Phase 3M and 3N.');
