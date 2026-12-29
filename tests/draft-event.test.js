const assert=require('node:assert/strict'),E=require('../src/engine');
const s=E.newGame(7891,'PRO-SJS'),year=s.year+1,tid=s.club;
const originalRng=s.rng;
assert.equal(E.runDraftLottery(s),false);assert.equal(E.draftOrderReport(s).rows.length,0);
s.phase='playoffs';s.day=E.regularEnd(s);const lottery=E.runDraftLottery(s),winners=structuredClone(lottery.winners);
assert.equal(s.rng,originalRng,'lottery has independent RNG');assert.equal(lottery.finalized,false);assert.equal(s.day,E.draftLotteryDay(s));assert.equal(lottery.year,year);assert.equal(new Set(lottery.first).size,32);
assert.equal(E.runDraftLottery(s),lottery);assert.equal(s.events.filter(e=>e.title==='Draft lottery results').length,1);
const report=E.draftOrderReport(s);assert.equal(report.rows.length,16);assert(report.rows.every(x=>x.round===1&&x.overall<=16));assert.equal(new Set(report.rows.map(x=>x.id)).size,16);
for(const row of report.rows){let pick=E.findPick(s,row.id).p;assert.equal(E.knownDraftPosition(s,pick),row.overall);assert.match(E.pickRoundLabel(s,pick),/Round 1 \(\d+(st|nd|rd|th)\)/);}
const laterId=Object.keys(lottery.positions).find(id=>lottery.positions[id]===25);assert.equal(E.knownDraftPosition(s,E.findPick(s,laterId).p),null);
const loaded=E.migrateGame(structuredClone(s));assert.deepEqual(E.runDraftLottery(loaded).winners,winners);
const oldAge=E.roster(s,tid).find(p=>p.contract.years>=2&&p.age<28),oldContract=oldAge.contract.years,age=oldAge.age,cap=s.salaryCap;
assert(E.simulatePlayoffs(s));assert.equal(s.phase,'draft-ready');assert(s.draftLottery.finalized);assert.deepEqual(s.draftLottery.winners,winners);
const pre=E.draftOrderReport(s);assert.equal(pre.rows.length,224);assert.equal(new Set(pre.rows.map(x=>x.overall)).size,224);assert.equal(pre.rows[223].overall,224);
for(let i=0;i<16;i++)assert.equal(pre.rows[i].origin,report.rows[i].origin);
assert.equal(E.knownDraftPosition(s,E.findPick(s,laterId).p),s.draftLottery.positions[laterId]);assert.equal(oldAge.age,age);assert.equal(oldAge.contract.years,oldContract);assert.equal(s.salaryCap,cap);
assert(E.startDraft(s));while(s.phase==='draft-choice')assert(E.choosePickCondition(s,s.pickDecision.id,s.pickDecision.default));assert.equal(s.draftIndex,0);
let order=E.draftOrderReport(s);assert.equal(order.rows[0].status,'on-clock');const other=s.leagues.PRO.teams.find(x=>x!==tid),incoming=E.assets(s,other).filter(x=>x.type==='pick'&&x.p.year===year&&x.p.round>=4).find(y=>E.assets(s,tid).some(x=>x.type==='pick'&&x.p.year===year+1&&x.p.round===1&&E.evaluateTrade(s,tid,other,[x.id],[y.id]).accepted));
assert(incoming);let outgoing=E.assets(s,tid).find(x=>x.type==='pick'&&x.p.year===year+1&&x.p.round===1&&E.evaluateTrade(s,tid,other,[x.id],[incoming.id]).accepted);assert(E.executeTrade(s,tid,other,[outgoing.id],[incoming.id]).accepted);assert.equal(E.draftOrderReport(s).rows.find(x=>x.id===incoming.id).owner,tid);
assert.equal(E.autoDraft(s,false,1),1);assert.equal(s.draftIndex,1);assert.equal(E.draftOrderReport(s).rows[0].status,'selected');
E.autoDraft(s,true);if(s.phase==='draft'){let choice=E.draftAvailable(s)[0];assert.equal(s.draftOrder[s.draftIndex].owner,tid);assert(E.selectDraft(s,choice.id));assert(E.draftOrderReport(s).rows.some(x=>x.owner===tid&&x.player===choice.id));}
E.autoDraft(s,false);assert.equal(s.phase,'resign');assert.equal(s.draftHistory[year].length,224);assert.equal(E.draftOrderReport(s).rows.filter(x=>x.status==='selected').length,224);assert.equal(oldAge.age,age+1);assert.equal(oldAge.contract.years,oldContract-1);assert(s.salaryCap>cap);
assert.deepEqual(s.lotteryHistory[year],winners);
console.log('PASS separate lottery (no rerolls/phase advance), exact known picks, pre-draft 224 rows, pick trade owner sync, one-pick advance, complete history and once-only offseason rollover.');
