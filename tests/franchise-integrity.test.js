const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),E=require('../src/engine');
const s=E.newGame(48125,'PRO-SJS','Phase 1 fixture'),own=s.club,rival='PRO-CGY';
s.salaryCap=180;
const pool=E.roster(s,own),rfa=pool.find(p=>p.pos==='C'),unqualified=pool.find(p=>p.pos==='D');
const setup=(p,owner)=>{p.team=null;p.rights=owner;p.contract={hit:0,years:0};p.freeStatus='RFA';p.qualifying=false;p.age=23;p.unsignedSince=s.year+1;s.freeAgents.push(p.id);};
setup(rfa,own);setup(unqualified,own);s.phase='resign';s.day=268;
assert(E.qualify(s,rfa.id));assert.equal(rfa.qualifying,true);assert.equal(rfa.team,null);assert.equal(rfa.contract.years,0);
assert(E.assets(s,own).some(x=>x.id===rfa.id&&x.kind==='RFA rights'));
const a=E.roster(s,s.teams[own].affiliate)[0],oldContract=JSON.stringify(a.contract),amateur=Object.values(s.players).find(p=>s.teams[p.team]?.league==='OHL'&&!p.rights);amateur.rights=own;
assert(E.assets(s,own).some(x=>x.id===a.id&&x.kind==='AHL'));assert(E.assets(s,own).some(x=>x.id===amateur.id&&x.kind==='Draft rights'));
let ask=s.teams[rival].picks.find(x=>x.round===7).id,offer=[rfa.id,a.id,amateur.id];
let trade=E.executeTrade(s,own,rival,offer,[ask]);assert(trade.accepted,trade.reason);assert.equal(rfa.team,null);assert.equal(rfa.rights,rival);assert.equal(rfa.qualifying,true);assert.equal(a.team,s.teams[rival].affiliate);assert.equal(a.rights,rival);assert.equal(JSON.stringify(a.contract),oldContract);assert.equal(amateur.rights,rival);assert.equal(s.teams[amateur.team].league,'OHL');assert.equal(trade.rosterA.count,pool.length-2);assert(E.assets(s,rival).some(x=>x.id===rfa.id));
const hold=E.roster(s,own).find(p=>p.pos==='D');setup(hold,own);assert(E.qualify(s,hold.id));assert(E.beginFreeAgency(s));assert.equal(hold.team,null);assert.equal(hold.rights,own);assert.equal(hold.contract.years,0);assert.equal(unqualified.freeStatus,'UFA');assert.equal(unqualified.rights,null);
let quote=E.marketAsk(hold);hold.request=true;hold.trust=30;assert(E.marketAsk(hold)>quote);
assert(E.signPlayer(s,hold.id,own,E.marketAsk(hold)-2,2).ok===false);
s.phase='regular';s.day=E.signingDeadline(s)+1;assert(E.rfaLocked(s,hold));assert(!E.signPlayer(s,hold.id,own,E.marketAsk(hold),2).ok);assert.equal(hold.rights,own);
assert(E.releaseRights(s,hold.id));assert.equal(hold.rights,null);assert.equal(hold.freeStatus,'UFA');
assert(hold.team===null);assert(!E.signPlayer(s,hold.id,own,E.marketAsk(hold),2).ok,'Release cannot bypass signing deadline');
s.day=E.tradeDeadline(s)+1;assert(!E.evaluateTrade(s,own,rival,[s.teams[own].picks[0].id],[s.teams[rival].picks[0].id]).accepted);
s.phase='draft-ready';E.startDraft(s);let d=s.draftOrder.find(x=>x.owner===own),other=s.teams[rival].picks.find(x=>x.round===7),extra=s.teams[own].picks.filter(x=>x.id!==d.id&&x.round===1).slice(0,2).map(x=>x.id);
let deal=E.executeTrade(s,own,rival,[d.id,...extra],[other.id]);assert(deal.accepted,deal.reason);assert.equal(s.draftOrder.find(x=>x.id===d.id).owner,rival);
const fresh=E.newGame(5720,'PRO-SJS');const down=E.roster(fresh,fresh.club).find(p=>p.pos==='G');down.firstNhlContract={season:fresh.year,age:19};assert(E.sendDown(fresh,down.id));assert.equal(E.rosterStatus(fresh,fresh.club).goalies,1);assert.equal(E.watchNext(fresh),null);assert(fresh.advanceBlock.includes('two goalies'));assert(E.callUp(fresh,down.id));assert(E.watchNext(fresh));
// A qualified unsigned RFA who sits through an entire season stays unsigned after the draft.
const holdover=E.newGame(404,'PRO-SJS'),held=E.roster(holdover,holdover.club).find(p=>p.pos==='C');held.age=22;held.team=null;held.rights=holdover.club;held.contract={hit:0,years:0};held.freeStatus='RFA';held.qualifying=true;held.unsignedSince=holdover.year;holdover.freeAgents.push(held.id);holdover.phase='draft-ready';E.startDraft(holdover);E.autoDraft(holdover,false);assert.equal(holdover.phase,'resign');assert.equal(held.team,null);assert.equal(held.contract.years,0);assert.equal(held.rights,holdover.club);assert(held.qualifying);assert(E.beginFreeAgency(holdover));assert.equal(held.team,null);assert.equal(held.freeStatus,'RFA');
const damaged=E.roster(fresh,fresh.club)[0];damaged.freeStatus='RFA';damaged.qualifying=true;fresh.freeAgents.push(damaged.id);delete fresh.contractSchema;E.migrateGame(fresh);assert(!damaged.freeStatus&&!damaged.qualifying);assert(!fresh.freeAgents.includes(damaged.id));assert.equal(fresh.contractMigration.correctedActiveStatusFlags,1);
const before=JSON.stringify(fresh.contractMigration);E.migrateGame(fresh);assert.equal(JSON.stringify(fresh.contractMigration),before);
if(process.argv[2]){
 const buffer=fs.readFileSync(process.argv[2]),hash=crypto.createHash('sha256').update(buffer).digest('hex'),old=JSON.parse(buffer),hist=JSON.stringify(old.history),playoffs=JSON.stringify(old.playoffs),players=Object.values(old.players);
 const stale=players.filter(p=>E.underContract(old,p)&&(p.freeStatus||p.qualifying||p.qualifyingOffer)).length;
 E.migrateGame(old);assert.equal(old.contractMigration.correctedActiveStatusFlags,stale);assert.equal(JSON.stringify(old.history),hist);assert.equal(JSON.stringify(old.playoffs),playoffs);assert.equal(Object.values(old.players).filter(p=>E.underContract(old,p)&&p.freeStatus).length,0);
 let roob=players.find(p=>p.name==='Ryan Roobroeck');assert(E.assets(old,'PRO-CHI').some(x=>x.id===roob.id&&x.kind==='AHL'));assert.equal(roob.team,'DEV-CHI2');assert(!roob.freeStatus);assert.equal(roob.contract.years,1);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(process.argv[2])).digest('hex'),hash);
 const ownRFA=players.find(p=>p.name==='Dima Zhilkin'&&p.rights===old.club);assert(E.assets(old,old.club).some(x=>x.id===ownRFA.id&&x.kind==='RFA rights'));
 console.log('SAVE: Corrected',stale,'stale active flags. Ryan Roobroeck remains an AHL asset, not an RFA; Dima Zhilkin is a tradable RFA rights asset. History and original bytes unchanged.');
}
console.log('PASS franchise integrity: RFA rights, minor and drafted assets, offseason trades, signing deadline, release, consistent ask, draft ownership and game roster gate.');
