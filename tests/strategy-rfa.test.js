const E=require('../src/engine'),assert=require('node:assert/strict');
let s=E.newGame(100912,'PRO-SJS'),tid=s.club,other='PRO-EDM',buyer='PRO-CGY';s.salaryCap=220;
let cap=E.capForecast(s,tid,5);assert.equal(cap[0].ceiling,s.salaryCap);assert(Math.abs(cap[0].total-E.cap(s,tid))<.005);assert.equal(cap[0].contracts,E.contractCount(s,tid));assert(cap[1].estimated||cap[1].ceiling===113.5);
let ext=E.roster(s,tid).find(p=>p.pos==='C');ext.contract.years=1;let ask=Math.max(E.contractAsk(s,ext),E.leagueMinimum(s,s.year+1)),before=E.cap(s,tid);
assert(E.signPlayer(s,ext.id,tid,ask,3).ok);assert.equal(E.cap(s,tid),before);assert(E.capForecast(s,tid,5)[1].extensions>=ask-.005);
function rfa(owner,ovr,base=1){let p=E.roster(s,owner).find(p=>p.pos==='LW'&&p!==ext);p.team=null;p.rights=owner;p.contract={hit:0,years:0};p.lastContractHit=base;p.lastBaseSalary=base;p.freeStatus='RFA';p.qualifying=false;p.ovr=ovr;p.age=24;p.pot=85;s.freeAgents.push(p.id);return p;}
let p=rfa(tid,74,2);s.phase='resign';s.day=268;assert.equal(E.qualifyingQuote(s,p).amount,2);p.lastContractHit=1;p.lastBaseSalary=1;assert.equal(E.qualifyingQuote(s,p).amount,1.1);p.lastContractHit=1.6;p.lastBaseSalary=1.6;assert.equal(E.qualifyingQuote(s,p).amount,1.68);
p.lastContractHit=.9;p.lastBaseSalary=.9;assert(E.qualify(s,p.id));assert.equal(p.qualifyingOffer.amount,.99);assert(!E.acceptQualifying(s,p.id,tid,true).ok);
let q=rfa(other,84,3);assert(E.qualify(s,q.id,other));let a=rfa(buyer,84,3);assert(E.qualify(s,a.id,buyer));
s.phase='free-agency';s.day=273; // July 1, 2027
assert(!E.acceptQualifying(s,p.id,tid).ok,'player seeks higher market contract');
let offer=E.offerSheet(s,q.id,tid,E.contractAsk(s,q),3);assert(offer.ok,offer.reason);let sheet=s.offerSheets.at(-1);assert.equal(sheet.status,'pending');assert.equal(q.team,null);assert.equal(E.offerReservation(s,tid).count,1);
assert(!E.signPlayer(s,q.id,other,E.contractAsk(s,q),3).ok);assert(!E.releaseRights(s,q.id,other));
if(sheet.picks.length){let pick=sheet.picks[0],against=s.teams[buyer].picks[0].id;assert(E.pickReserved(s,pick));assert(!E.evaluateTrade(s,tid,buyer,[pick],[against]).accepted);}
let oid=sheet.id;assert(E.sheetCanMatch(s,sheet));let result=E.resolveOfferSheet(s,oid,'match',s.day+2);assert(result.ok,result.reason);assert.equal(q.team,other);assert.equal(E.offerReservation(s,tid).count,0);assert(sheet.picks.every(id=>!E.pickReserved(s,id)));
let incoming=E.offerSheet(s,p.id,buyer,E.contractAsk(s,p),2);assert(incoming.ok,incoming.reason);let inbound=s.offerSheets.at(-1);E.processOfferSheets(s,s.day+6);assert(E.pendingOfferSheet(s,p.id),'human receives full seven days');E.processOfferSheets(s,s.day+7);assert.equal(p.team,buyer);assert.equal(inbound.status,'declined');assert(inbound.picks.every(id=>s.teams[tid].picks.some(q=>q.id===id)));
let arb=rfa(tid,83,2);arb.qualifying=true;arb.qualifyingOffer={...E.qualifyingQuote(s,arb),season:s.year+1,status:'open'};arb.firstNhlContract={age:19,season:s.year-5};arb.history=Array.from({length:4},(_,i)=>({year:s.year-3+i,age:20+i,team:tid,stats:{gp:55},leagueStats:{PRO:{gp:55}}}));
assert(E.arbitrationEligibility(s,arb).eligible);let filed=E.fileArbitration(s,arb.id);assert(filed.ok,filed.reason);assert(!E.offerSheet(s,arb.id,buyer,E.contractAsk(s,arb),2).ok);assert(E.capacityReservation(s,tid).count>=1);assert(!E.resolveArbitration(s,filed.case.id,s.day+1).ok);assert(E.resolveArbitration(s,filed.case.id,filed.case.dueDay).ok);assert.equal(arb.team,tid);assert.equal(arb.contract.years,1);assert.equal(E.capacityReservation(s,tid).count,0);
let cpu=E.newGame(6491,'PRO-SJS');cpu.salaryCap=200;cpu.day=45;let target=E.roster(cpu,other).find(p=>p.pos==='C');target.contract.years=1;target.ovr=91;target.pot=93;target.age=24;target.trust=80;target.request=false;
assert(E.cpuExtensionReview(cpu)>0);assert(Object.values(cpu.players).some(p=>E.organization(cpu,p)!==cpu.club&&p.contract?.signedExtension));assert(E.roster(cpu,cpu.club).every(p=>!p.contract.signedExtension||p.contract.signedExtension.source!=='simulated contract negotiation'));
console.log('PASS future cap forecast, extensions, QO calculation/acceptance, reserved picks, seven-day match/decline, arbitration award and CPU strategy.');
// Existing binding offers take precedence over the temporary offseason cushion.
let escrow=E.newGame(31981,'PRO-SJS'),club=escrow.club;escrow.phase='resign';escrow.day=268;
let qualified=E.roster(escrow,club).find(p=>p.pos==='C');qualified.team=null;qualified.rights=club;qualified.freeStatus='RFA';qualified.lastContractHit=2;qualified.lastBaseSalary=2;qualified.contract={hit:0,years:0};escrow.freeAgents.push(qualified.id);
assert(E.qualify(escrow,qualified.id));escrow.phase='free-agency';escrow.day=273;
escrow.offerSheets=[{id:'escrow-fixture',bidder:club,owner:'PRO-CGY',status:'pending',hit:4,picks:[],playerId:'other'}];
escrow.salaryCap=E.cap(escrow,club)+qualified.qualifyingOffer.amount+4-.05;
assert(!E.acceptQualifying(escrow,qualified.id,club,true).ok,'qualifying acceptance must not spend reserved offer-sheet cap');
assert.equal(qualified.team,null);
console.log('PASS qualifying offers cannot consume binding offer-sheet escrow via offseason cushion.');
