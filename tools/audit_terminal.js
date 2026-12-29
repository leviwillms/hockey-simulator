#!/usr/bin/env node
/* Read-only terminal audit check. Usage: node tools/audit_terminal.js AUDIT.json...
   Produces counts only, with no save contents or player-level personal data. */
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const enginePath=process.env.RINK_AUDIT_ENGINE?path.resolve(process.env.RINK_AUDIT_ENGINE):require.resolve('../src/engine');
const E=require(enginePath),hash=crypto.createHash('sha256').update(fs.readFileSync(enginePath)).digest('hex');
const results=process.argv.slice(2).map(p=>{
 const d=JSON.parse(fs.readFileSync(p,'utf8')),s=JSON.parse(fs.readFileSync(p+'.checkpoint','utf8'));
 if(d.engineHash!==hash||d.seed!==s.seed||!E.validate(s)||s.day!==0||s.phase!=='regular'||d.offseasonTransitions.at(-1)?.toYear!==s.year)throw Error('Mismatched terminal checkpoint '+p);
 const unsigned=Object.values(s.players).filter(p=>!p.retired&&!p.team&&!E.underContract(s,p)&&p.ovr>=85);
 return {file:path.basename(p),engineHash:hash,throughYear:s.year,seed:d.seed,complete:!d.failure&&!d.issues.length&&d.completed.length===d.targetSeasons&&d.offseasonTransitions.length===d.targetSeasons+(d.initialPhase!=='regular'),unsigned85:unsigned.length,byStatus:unsigned.reduce((a,p)=>(a[p.freeStatus||'unknown']=(a[p.freeStatus||'unknown']||0)+1,a),{}),highestOvr:Math.max(0,...unsigned.map(p=>p.ovr)),inactiveTwoPlus:unsigned.filter(p=>p.inactiveSeasons>=2).length};
});
console.log(JSON.stringify(results,null,2));
