const assert=require('node:assert/strict'),E=require('../src/engine');
const s=E.newGame(12004,'PRO-SJS'),own=s.club,rival='PRO-CGY',club=id=>s.teams[id].city+' '+s.teams[id].name; s.salaryCap=300;
const player=E.roster(s,own).find(p=>p.pos==='C');player.contract.hit=8;player.contract.years=3;
const pick=s.teams[rival].picks.find(p=>p.round===7);
let roster=E.roster(s,rival);while(roster.length<23){let p=E.roster(s,s.teams[rival].affiliate).find(p=>p.pos!=='G');p.team=rival;roster=E.roster(s,rival);}
let denied=E.evaluateTrade(s,own,rival,[player.id],[pick.id]);assert(!denied.accepted);assert(denied.reason.includes(club(rival)),denied.reason);assert(/24\/23|free 1 active roster spot/.test(denied.reason),denied.reason);
s.phase='resign';s.day=268;
let counts=E.contractCount(s,rival);while(counts<50){let p=Object.values(s.players).find(p=>E.underContract(s,p)&&p.team!==own&&E.organization(s,p)!==rival);p.team=s.teams[rival].affiliate;p.rights=rival;counts=E.contractCount(s,rival);}
denied=E.evaluateTrade(s,own,rival,[player.id],[pick.id]);assert(!denied.accepted);assert(denied.reason.includes(club(rival))&&denied.reason.includes('51/50 signed contracts'),denied.reason);
const moved=E.roster(s,s.teams[rival].affiliate).find(p=>E.underContract(s,p));moved.team=null;moved.rights=null;moved.contract={years:0,hit:0};moved.freeStatus='UFA';s.freeAgents.push(moved.id);
const preOwn=E.cap(s,own),preRival=E.cap(s,rival),countOwn=E.contractCount(s,own),countRival=E.contractCount(s,rival);
denied=E.evaluateTrade(s,own,rival,[player.id],[pick.id],{[player.id]:60});assert(!denied.accepted);assert(denied.reason.includes('0–50%'),denied.reason);
let offer=E.evaluateTrade(s,own,rival,[player.id],[pick.id],{[player.id]:50});assert(offer.accepted,offer.reason);assert(Math.abs(offer.capA-(preOwn-4))<.011);assert(Math.abs(offer.capB-(preRival+4))<.011);
let result=E.executeTrade(s,own,rival,[player.id],[pick.id],false,{[player.id]:50});assert(result.accepted,result.reason);assert.equal(player.contract.hit,8);assert.equal(E.ownerHit(player),4);assert.equal(E.capBreakdown(s,own).retained,4);assert.equal(E.contractCount(s,own),countOwn-1);assert.equal(E.contractCount(s,rival),countRival+1);assert(Math.abs(E.cap(s,own)-(preOwn-4))<.002);assert(Math.abs(E.cap(s,rival)-(preRival+4))<.002);
let a=E.roster(s,own).find(p=>p.pos==='D');a.contract.hit=3;a.firstNhlContract={season:s.year+1,age:19};let before=E.cap(s,own),threshold=E.buriedLimit(s);assert(E.sendDown(s,a.id));assert(Math.abs(E.cap(s,own)-(before-threshold))<.002);assert(E.capBreakdown(s,own).buriedRows.some(x=>x.playerId===a.id&&Math.abs(x.charge-(3-threshold))<.002));assert(E.callUp(s,a.id));
const fa=E.roster(s,own).find(p=>p.pos==='LW');fa.team=null;fa.rights=own;fa.contract={hit:0,years:0};fa.freeStatus='RFA';fa.qualifying=true;fa.ovr=72;s.freeAgents.push(fa.id);
assert(!E.signPlayer(s,fa.id,own,.1,2).ok);let sign=E.signPlayer(s,fa.id,own,Math.max(E.leagueMinimum(s),E.marketAsk(fa)),2,'AHL',{type:'two-way',minorSalary:.15});assert(sign.ok,sign.reason);assert.equal(fa.contract.type,'two-way');assert.equal(fa.contract.minorSalary,.15);assert.equal(fa.team,s.teams[own].affiliate);
console.log('PASS finance: named NHL roster and contract-limit blockers, retained salary reconciliation, 50% maximum, buried cap, minimum salary, two-way AHL contract.');
