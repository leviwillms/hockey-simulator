// Read-only market diagnostic: gross cap space is NOT a legal NHL signing.
// Usage: node tools/diagnose_market_roles.js INPUT.rink OUT.json [BASELINE_ENGINE.js]
const fs=require('node:fs'),path=require('node:path'),E=require('../src/engine');
const [input,output,baselinePath]=process.argv.slice(2);if(!input||!output)throw Error('Supply input save and output JSON');const baseline=baselinePath?require(path.resolve(baselinePath)):null;
let s=JSON.parse(fs.readFileSync(input));if(!E.validate(s))throw Error('Invalid save');
let group=p=>p.pos==='G'?'G':p.pos==='D'?'D':'F',rank={F:6,D:4,G:1},clubs=s.leagues.PRO.teams.filter(t=>t!==s.club),plans=Object.fromEntries(clubs.map(t=>[t,E.cpuRosterPlan(s,t)])),rows=[];
for(let p of s.freeAgents.map(id=>s.players[id]).filter(p=>E.marketEligible(s,p)&&p.ovr>=85)){
 let g=group(p),teams=p.rights?[p.rights]:clubs,ask=E.cpuMarketOffer(s,p),jobs=teams.filter(t=>plans[t]&&p.ovr>=(plans[t].active.filter(q=>group(q)===g).sort((a,b)=>b.ovr-a.ovr)[rank[g]-1]?.ovr??74)+2),
 affordable=jobs.filter(t=>s.salaryCap-plans[t].payroll>=ask),legal=jobs.filter(t=>E.cpuFit(s,plans[t],p,ask)),direct=legal.filter(t=>E.cpuStrategicFit(s,plans[t],p,ask));
 rows.push({id:p.id,name:p.name,pos:p.pos,age:p.age,ovr:p.ovr,status:p.freeStatus,rights:p.rights,ask,jobs:jobs.length,affordable:affordable.length,legal:legal.length,legalWindows:[...new Set(legal.map(t=>s.teams[t].window))],direct:direct.length,baselineDirect:baseline?legal.filter(t=>baseline.cpuStrategicFit(s,plans[t],p,ask)).length:null})
}
let out={year:s.year,cap:s.salaryCap,market:rows.length,withoutClearUpgrade:rows.filter(p=>p.jobs===0).length,withRoleButNoGrossCapAtAsk:rows.filter(p=>p.jobs>0&&p.affordable===0).length,withRoleAndGrossCap:rows.filter(p=>p.jobs>0&&p.affordable>0).length,legalDirectFits:rows.filter(p=>p.legal>0).length,directFits:rows.filter(p=>p.direct>0).length,baselineDirectFits:baseline?rows.filter(p=>p.baselineDirect>0).length:null,cpuActiveFull:clubs.filter(t=>plans[t].active.length>=23).length,cpuContractFull:clubs.filter(t=>plans[t].contracts>=50).length,legalByWindow:Object.fromEntries(['Contender','Balanced','Rebuilding'].map(w=>[w,rows.filter(p=>p.legalWindows.includes(w)).length])),rows};
console.log(JSON.stringify({...out,rows:undefined}));fs.writeFileSync(output,JSON.stringify(out,null,2));
