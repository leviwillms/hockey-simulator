// Replay the identical mature opening-day checkpoint under one engine for N days.
// Usage: node tools/audit_market_snapshot.js input.rink days report.json
// RINK_AUDIT_ENGINE can point to the archived baseline engine.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const [file,num='42',out]=process.argv.slice(2),engine=process.env.RINK_AUDIT_ENGINE?path.resolve(process.env.RINK_AUDIT_ENGINE):require.resolve('../src/engine'),E=require(engine),bytes=fs.readFileSync(file),s=JSON.parse(bytes);
assert(E.validate(s));assert.equal(s.phase,'regular');assert.equal(s.day,0);const hash=crypto.createHash('sha256').update(bytes).digest('hex');
const starting=Object.values(s.players).filter(p=>!p.retired&&!p.team&&p.freeStatus&&p.ovr>=85).map(p=>({id:p.id,name:p.name,ovr:p.ovr,age:p.age,pos:p.pos,status:p.freeStatus,rights:p.rights,ask:E.contractAsk(s,p)})),before=performance.now(),counts=[],tx=s.transactions.length;
function capture(){return {day:s.day,cpuInvalid:E.cpuViolations(s).length,cpuOver50:s.leagues.PRO.teams.filter(t=>t!==s.club&&E.contractCount(s,t)>50).length,ahl85:Object.values(s.players).filter(p=>!p.retired&&p.ovr>=85&&s.teams[p.team]?.league==='DEV'&&E.underContract(s,p)&&E.organization(s,p)!==s.club).length,total85Unsigned:Object.values(s.players).filter(p=>!p.retired&&!p.team&&p.freeStatus&&p.ovr>=85).length,signedStarting:starting.filter(({id})=>E.underContract(s,s.players[id])).length};}
counts.push(capture());
while(s.day<+num){assert(E.advanceDay(s),s.advanceBlock);if(s.day%7===0)counts.push(capture());}
const result={year:s.year,engineHash:crypto.createHash('sha256').update(fs.readFileSync(engine)).digest('hex'),inputHash:hash,days:s.day,elapsedSeconds:(performance.now()-before)/1000,counts,players:starting.map(p=>({...p,afterTeam:s.players[p.id].team,afterStatus:s.players[p.id].freeStatus,newHit:E.underContract(s,s.players[p.id])?s.players[p.id].contract.hit:null})),transactions:s.transactions.slice(tx).reduce((m,x)=>(m[x.type]=(m[x.type]||0)+1,m),{})};
assert.equal(hash,crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));if(out)fs.writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify({year:s.year,counts,transactions:result.transactions,elapsedSeconds:result.elapsedSeconds}));
