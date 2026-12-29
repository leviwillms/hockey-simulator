'use strict';
// Run on an actual mature July 1 checkpoint. Both engines start from identical
// state and run the same number of days. No changes to the original checkpoint.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const zlib=require('node:zlib'),Module=require('node:module');
const E=require('../src/engine');
const baselinePath=path.resolve(process.argv[2]),enginePath=path.resolve(__dirname,'../src/engine.js');
let B;if(baselinePath.endsWith('.gz')){let m=new Module(enginePath,module);m.filename=enginePath;m.paths=Module._nodeModulePaths(path.dirname(enginePath));m._compile(zlib.gunzipSync(fs.readFileSync(baselinePath)).toString(),enginePath);B=m.exports;}else B=require(baselinePath);
const input=process.argv[3].endsWith('.gz')?zlib.gunzipSync(fs.readFileSync(process.argv[3])):fs.readFileSync(process.argv[3]);const raw=JSON.parse(input),s=raw.state||raw,days=Number(process.argv[4]||14);
assert.equal(s.phase,'free-agency');const opening=structuredClone(s);
const avg=a=>a.reduce((n,v)=>n+v,0)/Math.max(1,a.length),round=(n,d=2)=>Number(n.toFixed(d));
const tiers=[['UFA 80–84 age 32+',p=>p.freeStatus==='UFA'&&p.ovr>=80&&p.ovr<=84&&p.age>=32],['UFA 85–89 age 32+',p=>p.freeStatus==='UFA'&&p.ovr>=85&&p.ovr<=89&&p.age>=32],['UFA 85–89 age 27–30',p=>p.freeStatus==='UFA'&&p.ovr>=85&&p.ovr<=89&&p.age>=27&&p.age<=30],['UFA 90+',p=>p.freeStatus==='UFA'&&p.ovr>=90],['RFA 78–89',p=>p.freeStatus==='RFA'&&p.ovr>=78&&p.ovr<=89]];
const players=Object.values(s.players).filter(p=>!p.retired&&!p.team&&p.freeStatus);
let quotes=tiers.map(([label,pred])=>{let a=players.filter(pred);return {label,n:a.length,before:round(avg(a.map(p=>B.contractAsk(s,p)))),after:round(avg(a.map(p=>E.contractAsk(s,p)))),beforeCapPct:round(avg(a.map(p=>B.contractAsk(s,p)))/s.salaryCap*100),afterCapPct:round(avg(a.map(p=>E.contractAsk(s,p)))/s.salaryCap*100)};});
const hero=Object.fromEntries(Object.values(opening.players).filter(p=>B.underContract(opening,p)&&B.organization(opening,p)===opening.club).map(p=>[p.id,JSON.stringify(p.contract)]));
let rows=[];
for(let [label,X] of [['phase3N',B],['phase3O',E]]){
 let a=structuredClone(opening),n=a.transactions.length;assert(X.advanceOffseason(a,days));
 let clubs=a.leagues.PRO.teams.filter(t=>t!==a.club),high=Object.values(a.players).filter(p=>!p.retired&&!p.team&&p.freeStatus&&p.ovr>=85);
 let signed=a.transactions.slice(n).filter(t=>t.type==='contract-signed').map(t=>({ovr:a.players[t.playerId].ovr,age:a.players[t.playerId].age,hit:t.hit,years:t.years}));
 let sign85=signed.filter(p=>p.ovr>=85),changedHuman=Object.entries(hero).filter(([id,v])=>JSON.stringify(a.players[id].contract)!==v).length;
 assert.equal(changedHuman,0);
 rows.push({label,day:a.day,unsigned85:high.length,unsignedRfa85:high.filter(p=>p.freeStatus==='RFA').length,unsignedUfa85:high.filter(p=>p.freeStatus==='UFA').length,newSignings:signed.length,new85:sign85.length,mean85Aav:round(avg(sign85.map(p=>p.hit))),mean85Age:round(avg(sign85.map(p=>p.age))),meanCpuCapPct:round(avg(clubs.map(t=>X.cap(a,t)/a.salaryCap))*100),overCap:clubs.filter(t=>X.cap(a,t)>a.salaryCap+.001).length,over50:clubs.filter(t=>X.contractCount(a,t)>50).length,changedHumanGuarantees:changedHuman});
 process.stderr.write(label+' finished '+days+' days\n');
}
console.log(JSON.stringify({checkpoint:{seed:s.seed,year:s.year,day:s.day,cap:s.salaryCap,engineHash:raw.engineHash,inputHash:crypto.createHash('sha256').update(input).digest('hex')},days,quotes,rows},null,2));
