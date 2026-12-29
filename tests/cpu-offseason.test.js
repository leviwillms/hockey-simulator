const E=require('../src/engine'),assert=require('node:assert/strict');
const s=E.newGame(88411,'PRO-SJS','CPU offseason fixture'),tid='PRO-CGY',own=s.club,g=p=>p.pos==='G'?'G':p.pos==='D'?'D':'F';
s.salaryCap=140;s.phase='resign';s.day=268;
// Give the CPU a deliberately unbalanced roster and expensive unsigned depth.
const active=E.roster(s,tid);for(const p of active.filter(p=>p.pos==='G'||p.pos==='D').slice(0,7)){p.team=null;p.freeStatus='UFA';p.rights=tid;p.contract={hit:0,years:0};p.ovr=p.pos==='G'?80:82;s.freeAgents.push(p.id);}
let surplus=E.roster(s,s.teams[tid].affiliate).filter(p=>g(p)==='F').slice(0,5);
for(let p of surplus){p.team=null;p.freeStatus='RFA';p.rights=tid;p.contract={hit:0,years:0};p.ovr=86;p.age=23;p.pot=92;s.freeAgents.push(p.id);}
let human=JSON.stringify(E.roster(s,own).map(p=>[p.id,p.contract]));
let plan=E.cpuRosterPlan(s,tid),missing=E.missingRosterSlots(plan.active);assert(missing>0);
let fake={pos:'C'},tooExpensive=s.salaryCap-plan.payroll-missing*E.leagueMinimum(s)+.25;assert(!E.cpuFit(s,plan,fake,tooExpensive,'NHL'),'reserve money for other positions');
assert(E.beginFreeAgency(s));
assert.equal(JSON.stringify(E.roster(s,own).map(p=>[p.id,p.contract])),human,'automatic CPU management must not sign/demote human players');
assert(surplus.every(p=>!E.underContract(s,p)||p.team===tid||p.contract.hit<=E.buriedLimit(s)),'no newly signed expensive AHL depth');
assert(!E.repairCpuRosters(s).length,'repair all CPU positional minima and cap');
assert.equal(E.rosterStatus(s,tid).issues.length,0);assert(E.contractCount(s,tid)<=50);
assert(E.nextSeason(s));assert.equal(E.cpuViolations(s).length,0);
assert.equal(E.rosterStatus(s,tid).issues.length,0);
for(const id of s.leagues.PRO.teams.filter(x=>x!==own))assert(E.contractCount(s,id)<=50);
console.log('PASS position/cap reserves, expensive AHL signing prevention, legal CPU opening rosters, no human roster changes.');
// A 92 OVR qualified goalie must not be blocked by two cheap low-rated goalies.
const u=E.newGame(88921,'PRO-SJS','FA upgrade fixture'),rival='PRO-CHI';u.salaryCap=220;u.phase='resign';u.day=268;
let low=E.roster(u,rival).filter(p=>p.pos==='G');for(let p of low){p.ovr=70;p.contract.hit=1;p.age=21;p.firstNhlContract={season:u.year,age:19};}
let star=E.roster(u,u.teams[rival].affiliate).find(p=>p.pos==='G');assert(star);star.team=null;star.rights=rival;star.freeStatus='RFA';star.contract={years:0,hit:0};star.ovr=92;star.pot=95;star.age=24;u.freeAgents.push(star.id);
assert(E.beginFreeAgency(u));assert.equal(star.team,rival,'elite RFA upgrades cheaper weak depth rather than sitting out');assert.equal(E.rosterStatus(u,rival).goalies,2);assert(E.underContract(u,star));assert(E.cap(u,rival)<=u.salaryCap);
console.log('PASS elite RFA upgrade with positional roster already full.');
// Non-exempt depth follows waivers before the replacement contract is installed.
const w=E.newGame(88922,'PRO-SJS','FA waiver upgrade fixture'),wt='PRO-CHI';w.salaryCap=220;w.phase='resign';w.day=268;
for(let p of E.roster(w,wt).filter(p=>p.pos==='G')){p.ovr=70;p.contract.hit=1;p.age=29;p.firstNhlContract={season:w.year-8,age:21};}
const mg=E.roster(w,w.teams[wt].affiliate).filter(p=>p.pos==='G');for(let p of mg)p.ovr=65;
let star2=mg[0];star2.team=null;star2.rights=wt;star2.freeStatus='RFA';star2.contract={years:0,hit:0};star2.ovr=92;star2.pot=95;star2.age=24;w.freeAgents.push(star2.id);
assert(E.beginFreeAgency(w));assert.equal(star2.team,wt);assert(E.underContract(w,star2));
const move=w.waivers.find(x=>x.team===wt&&x.freeAgentId===star2.id);
assert(move&&['claimed','cleared'].includes(move.status),'replacement signed after normal waiver outcome');
assert.equal(E.rosterStatus(w,wt).goalies,2);
console.log('PASS non-exempt depth upgrade resolves waivers before signing the replacement.');
