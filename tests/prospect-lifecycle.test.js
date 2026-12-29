const E=require('../src/engine'),assert=require('node:assert/strict');
const s=E.newGame(8083,'PRO-SJS'),tid=s.club;
s.phase='resign';s.day=268;s.salaryCap=250;
const junior=Object.values(s.players).find(p=>s.teams[p.team]?.league==='OHL'&&!p.rights);
function prospect(p,age,owner,year=2027){Object.assign(p,{age,rights:owner,drafted:{year,age,team:owner,round:1,overall:1},contract:{hit:0,years:0},history:[],ovr:70,pot:91});for(const key of ['birthDate','birthdate','dob','firstNhlContract','everNhlContract','preSimNhlGp','lastContractHit','rightsWindow','freeStatus','collegeEligibility'])delete p[key];return p;}
prospect(junior,18,tid);const place=junior.team,q=E.elcQuote(s,junior);assert.equal(q.years,3);assert.equal(q.max,1.075);assert.equal(E.rightsInfo(s,junior).year,2031);
assert(!E.signPlayer(s,junior.id,tid,q.hit,2,'LOAN').ok);assert(!E.signPlayer(s,junior.id,tid,q.max+.1,3,'LOAN').ok);assert(!E.signPlayer(s,junior.id,tid,q.hit,3,'AHL').ok);
const before=E.contractCount(s,tid),cap=E.cap(s,tid);
assert(E.signPlayer(s,junior.id,tid,q.hit,3,'LOAN').ok);assert(junior.contract.elc&&junior.contract.nhlLoan);assert.equal(junior.contract.type,'two-way');assert.equal(E.contractCount(s,tid),before+1);assert.equal(E.cap(s,tid),cap);assert.equal(junior.team,place);assert.equal(E.assets(s,tid).find(a=>a.id===junior.id).kind,'Loaned ELC');
// Signed loan is still an owned, transferable contract with no active cap hit.
const rival='PRO-CGY',pick=s.teams[rival].picks.find(p=>p.round===7);
const trade=E.executeTrade(s,tid,rival,[junior.id],[pick.id]);assert(trade.accepted,trade.reason);assert.equal(junior.rights,rival);assert.equal(junior.team,place);assert.equal(E.organization(s,junior),rival);
// An eligible college prospect remains unsigned until commitment; signing leaves the NCAA.
const college=Object.values(s.players).find(p=>s.leagues[s.teams[p.team]?.league]?.level==='College'&&!p.rights);
prospect(college,20,tid,2026);let r=E.rightsInfo(s,college);assert.equal(r.year,2029);assert(!E.loanEligible(s,college));assert(E.developmentEligibility(s,college).includes('seasons left'));
E.expireDraftRights(s,2029);assert.equal(college.rights,tid);assert(college.rightsWindow.collegeHold);assert(!E.signPlayer(s,college.id,tid,E.elcQuote(s,college).hit,3,'LOAN').ok);
const cq=E.elcQuote(s,college);assert(E.signPlayer(s,college.id,tid,cq.hit,cq.years,'AHL').ok);assert.equal(college.team,s.teams[tid].affiliate);
// Draft rights can expire while a player remains in junior; signing as a UFA does not require erasing his history.
const exp=Object.values(s.players).find(p=>s.teams[p.team]?.league==='WHL'&&!p.rights);prospect(exp,19,tid,2027);const expClub=exp.team;assert.equal(E.rightsInfo(s,exp).year,2030);E.expireDraftRights(s,2030);assert.equal(exp.rights,null);assert.equal(exp.team,expClub);assert.equal(exp.freeStatus,'UFA');assert(E.marketEligible(s,exp));assert(!E.prospectRights(s,exp));
const legacy=Object.values(s.players).find(p=>s.teams[p.team]?.league==='WHL'&&!p.rights&&p!==exp);prospect(legacy,22,tid,2020);assert(E.rightsInfo(s,legacy).estimated);assert(E.rightsInfo(s,legacy).year>=2028);
const age22=Object.values(s.players).find(p=>s.teams[p.team]?.league==='OHL'&&!p.rights);prospect(age22,22,tid,2026);assert.equal(E.elcQuote(s,age22).years,2);age22.age=24;assert.equal(E.elcQuote(s,age22).years,1);age22.age=25;assert.equal(E.elcQuote(s,age22),null);
console.log('PASS ELC terms, salary limits, two-way requirement, junior loans, loan ownership/cap/trade, NCAA signing, college rights hold, rights expiry, legacy grace and active UFA.');
// Offseason integration: trigger a real draft finish/age transition, not a fake contract decrement.
const u=E.newGame(9143,'PRO-SJS');u.salaryCap=250;let j=Object.values(u.players).find(p=>u.teams[p.team]?.league==='OHL'&&!p.rights);prospect(j,18,u.club,2026);const jq=E.elcQuote(u,j);assert(E.signPlayer(u,j.id,u.club,jq.hit,3,'LOAN').ok);
const cpu='PRO-CGY',y=Object.values(u.players).find(p=>u.teams[p.team]?.league==='WHL'&&!p.rights);prospect(y,20,cpu,2026);y.ovr=73;const prior=E.contractCount(u,cpu);
u.phase='draft-ready';assert(E.startDraft(u));E.autoDraft(u,false);assert.equal(j.age,19);assert.equal(j.contract.years,3);assert.equal(j.contract.slides,1);assert(u.transactions.some(x=>x.type==='elc-slide'&&x.playerId===j.id));
assert(E.beginFreeAgency(u));assert(E.contractCount(u,cpu)<=50);assert(u.transactions.some(x=>x.type==='contract-signed'&&x.owner===cpu)||E.contractCount(u,cpu)<=prior);
assert.equal(j.rights,u.club);assert(j.contract.nhlLoan);assert(E.underContract(u,j));
console.log('PASS full draft/offseason: genuine ELC slide, CPU signing audit and preserved human loan.');
