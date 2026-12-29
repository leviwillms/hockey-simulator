/* Matched incoming development cohorts. Uses actual production generation and annual development;
   standardized simulated assignments and usage (not NHL roster selection, simulation or market outcomes).
   Same IDs, baseline pot and positional draws, same deterministic workload/attributes/random seed.
   Baseline and revised engines loaded separately; no player data modified.
   Usage: node tools/audit_talent_cohorts.js baseline/engine.js OUT.json [cohort count=20] */
'use strict';
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('node:assert/strict'),crypto=require('node:crypto');
function load(f){let src=fs.readFileSync(f,'utf8'),mark='return {scouting:Scouting,international:International,';assert(src.includes(mark));let m=new Module(f,module);m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f));m._compile(src.replace(mark,'return {auditMakePlayer:makePlayer,auditPickPosition:typeof intakePosition==="function"?intakePosition:(s)=>pick(s,POS),auditRandom:random,'+mark.slice(8)),f);return {E:m.exports,hash:crypto.createHash('sha256').update(src).digest('hex')};}
const [baseline,out,cohorts='20']=process.argv.slice(2),engines={baseline:load(path.resolve(baseline)),updated:load(path.resolve(__dirname,'../src/engine.js'))};
const group=p=>p.pos==='G'?'G':p.pos==='D'?'D':'F',bounds=[80,85,90,95,98],mean=a=>a.reduce((n,x)=>n+x,0)/Math.max(1,a.length),round=x=>Math.round(x*100)/100;
function init(seed,year){return {year,seed,rng:seed>>>0||1,nextPlayer:0,phase:'regular',players:{},teams:{junior:{id:'junior',league:'J',coach:80,facilities:80},minor:{id:'minor',league:'DEV',coach:80,facilities:80},pro:{id:'pro',league:'PRO',coach:80,facilities:80}},leagues:{J:{games:60},DEV:{games:72},PRO:{games:84}}};}
function row(P){return {n:P.length,meanOVR:round(mean(P.map(p=>p.ovr))),meanPeak:round(mean(P.map(p=>p.development.peakOvr))),above:Object.fromEntries(bounds.map(v=>[v,P.filter(p=>p.ovr>=v).length])),projected:Object.fromEntries(bounds.map(v=>[v,P.filter(p=>p.pot>=v).length])),peakAbove:Object.fromEntries(bounds.map(v=>[v,P.filter(p=>p.development.peakOvr>=v).length])),active:P.filter(p=>!p.retired).length,breakouts:P.filter(p=>p.development.breakoutUsed).length};}
function run(E,mode){
 let rows=[],classDistributions=[];
 for(let i=0;i<Number(cohorts);i++){
  let s=init(1357911+i*7927,2027+i),players=[];
  for(let j=0;j<900;j++){
   let pos=E.auditPickPosition(s),base=52+Math.floor(E.auditRandom(s)*21),p=E.auditMakePlayer(s,s.teams.junior,pos,18,base,85,true);p.work=80;p.morale=80;p.trust=80;E.ensureDevelopment(s,p);players.push(p);s.players[p.id]=p;
  }
  classDistributions.push({year:s.year,groups:Object.fromEntries(['F','D','G'].map(g=>[g,row(players.filter(p=>group(p)===g))]))});
  for(let age=19;age<=41;age++,s.year++){
   for(let p of players){
    if(p.retired)continue;
    // A shared assignment/usage policy rather than a guarantee of NHL jobs:
    // all players have full junior development, then minor or NHL-like workloads.
    p.team=age<=20?'junior':p.ovr>=78?'pro':'minor';let games=s.leagues[s.teams[p.team].league].games;
    p.stats={gp:p.pos==='G'?Math.round(games*.58):games,toi:games*(p.pos==='D'?20:15),pts:Math.round(games*.6),sa:1200,ga:120};p.development.injuryDays=0;
    E.advanceDevelopment(s,p,{});let risk=mode==='updated'?E.retirementRisk(s,p):p.age>=38?.45+(p.age-38)*.1:0;
    // Independent matched retirement draw for both models.
    let z=crypto.createHash('sha256').update(s.seed+':'+p.id+':'+age).digest().readUInt32LE()/4294967296;
    if(z<risk)p.retired=true;
   }
   if([22,25,27,30,33,36,39,41].includes(age))rows.push({cohort:i,age,groups:Object.fromEntries(['F','D','G'].map(g=>[g,row(players.filter(p=>group(p)===g&&!p.retired))])),retired:players.filter(p=>p.retired).length});
  }
 }
 return {classDistributions,rows};
}
function summarize(r){return [22,25,27,30,33,36,39,41].map(age=>({age,...Object.fromEntries(['F','D','G'].map(g=>{let a=r.rows.filter(x=>x.age===age).map(x=>x.groups[g]);return [g,{n:a.reduce((n,x)=>n+x.n,0),meanOVR:round(mean(a.map(x=>x.meanOVR))),above:Object.fromEntries(bounds.map(v=>[v,a.reduce((n,x)=>n+x.above[v],0)])),peakAbove:Object.fromEntries(bounds.map(v=>[v,a.reduce((n,x)=>n+x.peakAbove[v],0)])),breakouts:a.reduce((n,x)=>n+x.breakouts,0)}]}))}));}
let report={method:'Production makePlayer + advanceDevelopment, 900 synthetic entrants per cohort (positions drawn from each model, same underlying RNG), controlled opportunity and attributes, no NHL simulation or roster capacity. Baseline retirement formula vs updated risk, common deterministic age draw; fictional ceiling rates not factual forecasts.',cohorts:+cohorts,engines:{}};
for(let [key,{E,hash}] of Object.entries(engines)){let raw=run(E,key);report.engines[key]={hash,...raw,summary:summarize(raw)};console.log(key,JSON.stringify(report.engines[key].summary.filter(x=>[27,33,39].includes(x.age))));}
fs.writeFileSync(out,JSON.stringify(report,null,2));
