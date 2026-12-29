const assert=require('node:assert/strict'),E=require('../src/engine');
let s=E.newGame(78053,'PRO-SJS'),p=E.roster(s,s.club).find(p=>p.pos==='C');p.ovr=90;p.age=28;p.trust=80;p.request=false;
const base=E.contractAsk(s,p),guaranteed=JSON.stringify(p.contract),v=E.marketAsk(p,s);
assert.equal(base,v);assert.equal(E.marketIndex(s),1);
// Model a league whose published ceiling is 50% higher. New asks increase,
// existing signed cap hits remain nominal, and trade surplus uses cap-share units.
s.year=2036;s.salaryCap=156;s.capHistory.push({year:2036,cap:156});assert.equal(E.marketIndex(s),1.5);
assert(Math.abs(E.contractAsk(s,p)-base*1.5)<.02);assert.equal(JSON.stringify(p.contract),guaranteed);assert.equal(E.contractMaximum(s,p),E.projectedCeiling(s,2037)*.20);
const max=E.contractMaximum(s,p);p.contract.years=1;assert(!E.signPlayer(s,p.id,s.club,max+.1,2).ok);
let elc=Object.values(s.players).find(q=>!q.real&&!q.rights&&s.teams[q.team]?.league==='OHL');elc.age=18;delete elc.birthDate;delete elc.dob;delete elc.birthdate;elc.firstNhlContract=null;elc.everNhlContract=false;elc.preSimNhlGp=0;elc.lastContractHit=0;elc.history=[];elc.freeStatus='RIGHTS';elc.rights=s.club;
assert(E.elcQuote(s,elc));assert.equal(E.contractAsk(s,elc),E.elcQuote(s,elc).hit,'ELC remains separately governed');
console.log('PASS published-cap market inflation, nominal guaranteed contract, 20% ceiling and separate ELC pricing.');
