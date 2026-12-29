// Matched offseason checkpoints, actual production signing/waiver/repair paths.
// Usage: node tools/audit_cpu_construction.js [worlds=8] [days=28] > audit-evidence/cpu-construction.json
'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.resolve(__dirname,'../src/engine.js'),marker='return {scouting:Scouting,';
function load(source){let m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(source.replace(marker,'return {auditPrepareOffseason:prepareOffseason,scouting:Scouting,'),file);return m.exports;}
const E=load(fs.readFileSync(file,'utf8')),B=load(zlib.gunzipSync(fs.readFileSync(path.resolve(__dirname,'../audit-evidence/phase3m-engine.js.gz'))).toString());
const data={rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json'),contractEvidence:require('../data/official-contract-evidence.json')};
const count=Number(process.argv[2]||8),days=Number(process.argv[3]||14),rows=[],group=p=>p.pos==='G'?'G':p.pos==='D'?'D':'F',avg=a=>a.reduce((n,v)=>n+v,0)/Math.max(1,a.length);
function metrics(s,X,before,human){
 let ids=s.leagues.PRO.teams.filter(t=>t!==s.club),clubs=[],signings=[],surplus=0;
 for(let tid of ids){
  let roster=X.roster(s,tid),profile=E.rosterConstructionReport(s,tid),old=before[tid],after=Object.fromEntries(['F','D','G'].map(g=>[g,roster.filter(p=>group(p)===g).sort((a,b)=>b.ovr-a.ovr)]));
  const get=(g,n)=>avg(Array.from({length:n},(_,i)=>after[g][i]?.ovr??65));
  let payroll=X.cap(s,tid),violations=X.rosterStatus(s,tid).issues,over50=X.contractCount(s,tid)>50;
  let expensiveBackups=after.G.slice(1).filter(p=>p.contract.hit>s.salaryCap*.055&&p.ovr+3<=after.G[0].ovr).length;
  let active=roster.filter(p=>X.underContract(s,p));
  clubs.push({tid,style:profile.style,window:s.teams[tid].window,top6:get('F',6),top4:get('D',4),starter:get('G',1),bottom6:avg(Array.from({length:6},(_,i)=>after.F[6+i]?.ovr??65)),centers:after.F.slice(0,12).filter(p=>p.pos==='C').length,capShare:payroll/s.salaryCap,over50,violations,expensiveBackups,young:active.filter(p=>p.age<=24).length,quality:avg(active.map(p=>p.ovr)),contractCount:X.contractCount(s,tid),openingContracts:old.contractCount});
  for(let p of active.filter(p=>!old.owned.includes(p.id)&&p.contract.source!=='simulated emergency depth signing')){let fit=E.constructionFit(s,E.constructionProfile(s,tid,old.roster),p,p.contract.hit,p.contract.years);signings.push({tid,id:p.id,ovr:p.ovr,age:p.age,group:group(p),hit:p.contract.hit,years:p.contract.years,gain:fit.gain,role:fit.role,scarcity:fit.scarcity});}
  surplus+=Object.values(s.players).filter(p=>p.team===s.teams[tid].affiliate&&!p.retired&&p.ovr>=85&&X.underContract(s,p)).length;
 }
 assert.equal(JSON.stringify(X.assets(s,s.club).filter(a=>a.type==='pick'||X.underContract(s,a.p)).map(a=>[a.id,a.type==='player'?a.p.contract:null])),human,'CPU must not change human assets');
 let unsigned=Object.values(s.players).filter(p=>!p.team&&!p.retired&&p.freeStatus&&p.ovr>=85).length;
 return {clubs,signings,unsigned,ahl85:surplus,transactions:s.transactions.reduce((m,x)=>(m[x.type]=(m[x.type]||0)+1,m),{})};
}
for(let w=0;w<count;w++){
 let s=E.newGame(882701+w*17321,'PRO-SJS','CPU audit',data);s.phase='resign';s.day=269;E.auditPrepareOffseason(s);
 let cpu=s.leagues.PRO.teams.filter(t=>t!==s.club),before=Object.fromEntries(cpu.map(t=>[t,{roster:structuredClone(E.roster(s,t)),owned:E.assets(s,t).filter(x=>x.type==='player').map(x=>x.id),contractCount:E.contractCount(s,t)}]));
 let human=JSON.stringify(E.assets(s,s.club).filter(a=>a.type==='pick'||E.underContract(s,a.p)).map(a=>[a.id,a.type==='player'?a.p.contract:null]));
 for(let [label,X] of [['baseline',B],['candidate',E]]){
  let state=structuredClone(s);assert(X.beginFreeAgency(state));assert(X.advanceOffseason(state,days));
  // Training-camp legality gate (same production repair mechanism in both).
  let bad=X.repairCpuRosters(state);let report=metrics(state,X,before,human);
  // Grandfathered starting contract overage may survive; do not permit growth.
  assert(report.clubs.every(x=>!x.over50||x.contractCount<=x.openingContracts));
  rows.push({world:w,version:label,days,repairFailures:bad.map(x=>({id:x.id||x.tid,issues:x.issues})),...report});
 }
 process.stderr.write('Completed paired offseason '+(w+1)+'/'+count+'\n');
}
let summary={};
for(let v of ['baseline','candidate']){
 let worlds=rows.filter(x=>x.version===v),clubs=worlds.flatMap(x=>x.clubs),sign=worlds.flatMap(x=>x.signings),mean=k=>avg(clubs.map(x=>x[k]));
 summary[v]={worlds:worlds.length,clubs:clubs.length,illegalClubs:clubs.filter(x=>x.violations.length).length,over50:clubs.filter(x=>x.over50).length,top6:mean('top6'),top4:mean('top4'),starter:mean('starter'),bottom6:mean('bottom6'),centers:mean('centers'),fewerThan3Centers:clubs.filter(x=>x.centers<3).length,capShare:mean('capShare'),expensiveBackups:clubs.reduce((n,x)=>n+x.expensiveBackups,0),young:mean('young'),quality:mean('quality'),unsigned85:avg(worlds.map(x=>x.unsigned)),ahl85:avg(worlds.map(x=>x.ahl85)),externalNhlAcquisitions:sign.length,acquisitionAge:avg(sign.map(x=>x.age)),acquisitionOvr:avg(sign.map(x=>x.ovr)),acquisitionHit:avg(sign.map(x=>x.hit)),acquisitionRoleGain:avg(sign.map(x=>x.gain)),acquisitionCore:sign.filter(x=>x.role==='core').length,acquisitionExtra:sign.filter(x=>x.role==='extra').length};
}
console.log(JSON.stringify({method:'Identical freshly seeded imported-roster post-expiry checkpoints; begin free agency, advance specified days and run production CPU camp repair. No prior played season. Opening roster grades and roles are proxies, not championship outcomes. Human guaranteed contracts and picks remain unchanged; normal expiry of unsigned rights proceeds.',summary,rows},null,2));
