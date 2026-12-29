// Reproduce the September 2035 blocker with seven CPU teams $8–18M over
// the ceiling, and a legal human club. This fixture is not the user's save.
const E=require('../src/engine'),assert=require('node:assert/strict');
const s=E.newGame(20350925,'PRO-SJS','Camp recovery');s.year=2034;s.phase='free-agency';s.day=389;s.salaryCap=161.5;s.capHistory.push({year:2035,cap:161.5});
const amounts={'PRO-DET':12.28,'PRO-PHI':8.22,'PRO-STL':17.91,'PRO-UTA':16.25,'PRO-SEA':17.26,'PRO-CGY':15.47,'PRO-ANA':15.48};
for(const tid of s.leagues.PRO.teams){
 const active=E.roster(s,tid),extra=amounts[tid]||0;
 // Make competing clubs near the ceiling so the seven can't all simply
 // dump contracts on clubs artificially given abundant space.
 for(const p of [...active,...E.roster(s,s.teams[tid].affiliate)])if(E.underContract(s,p)){p.age=30;p.injury=0;p.contract={hit:1,years:3,startAge:27,type:'one-way'};}
 let target=s.salaryCap+(extra||-(tid===s.club?3:1.5)),left=target-E.cap(s,tid);
 for(let i=0;i<active.length;i++){let increment=i===active.length-1?left:Math.round(left/(active.length-i)*1000)/1000;active[i].contract.hit+=increment;left-=increment;}
 assert(Math.abs(E.cap(s,tid)-target)<.02,tid);
}
assert.equal(E.cpuViolations(s).filter(x=>x.cap>s.salaryCap+.01).length,7);
const own=JSON.stringify(E.roster(s,s.club).map(p=>[p.id,p.contract,p.history]));const history=JSON.stringify(s.history);const originalCap=s.salaryCap;
assert(!E.rosterStatus(s,s.club).issues.length);
assert(!E.buyoutQuote(s,E.roster(s,s.club)[0].id).ok,'human June window not extended');
assert(E.nextSeason(s),s.advanceBlock);assert.equal(s.year,2035);assert.equal(s.salaryCap,originalCap);
assert.deepEqual(E.cpuViolations(s),[]);assert.equal(JSON.stringify(E.roster(s,s.club).map(p=>[p.id,p.contract,p.history])),own);
assert.equal(JSON.stringify(s.history),history);assert(s.transactions.some(x=>x.type==='cpu-cap-compliance'));assert(s.buyoutLedger.some(x=>x.compliance));
assert(s.buyoutLedger.filter(x=>x.compliance).every(x=>x.annualCharges.length===x.term*2&&x.annualCharges.some(y=>y>0)&&x.team!==s.club));
assert(s.seasonArchives[2034].leagueRecords.PRO.length===32,'all league standings archived');
console.log('PASS September 2035 seven-club $8–18M overage fixture, legal cap and roster after camp, audited buyout/dead-cap charges, untouched human contracts/history, all-team standings archived.');
// CPU signings must not exploit the human offseason cushion.
const u=E.newGame(20350926,'PRO-SJS','Cushion guard');u.phase='free-agency';u.day=350;
let rival='PRO-TOR',p=Object.values(u.players).find(p=>!p.team&&!p.rights&&p.freeStatus==='UFA'&&!p.retired&&p.age>=27);
if(!p){p=E.roster(u,rival)[0];p.team=null;p.rights=null;p.contract={hit:0,years:0};p.freeStatus='UFA';p.age=28;u.freeAgents.push(p.id);}
const ask=E.contractAsk(u,p),over=Math.max(.05,ask*.5);u.salaryCap=E.cap(u,rival)+ask-over;
assert(E.cap(u,rival)+ask>u.salaryCap);assert(E.cap(u,rival)+ask<u.salaryCap*1.1);let signed=E.signPlayer(u,p.id,rival,ask,1);assert(!signed.ok&&signed.reason.includes('cap space'),JSON.stringify(signed));
console.log('PASS CPU cannot use human-only offseason signing cushion.');
