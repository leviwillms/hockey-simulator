const E=require('../src/engine'),assert=require('node:assert/strict');
const g=p=>p.pos==='G'?'G':p.pos==='D'?'D':'F';
const clone=(s,p,tid,i)=>{let q=JSON.parse(JSON.stringify(p));q.id='market-fixture-'+tid+'-'+i;q.name='Fixture depth '+i;q.team=s.teams[tid].affiliate;q.rights=tid;q.ovr=66;q.pot=69;q.contract={hit:E.leagueMinimum(s),years:2,startAge:24};q.events=[];s.players[q.id]=q;return q;};
const pad=(s,tid,n)=>{let p=E.roster(s,s.teams[tid].affiliate).find(p=>E.underContract(s,p));assert(p);for(let i=E.contractCount(s,tid);i<n;i++)clone(s,p,tid,i);};
const marketPlayer=(s,tid,status,ovr=87)=>{let p=E.roster(s,s.teams[tid].affiliate).find(p=>p.pos==='G');assert(p);p.team=null;p.rights=status==='RFA'?tid:null;p.freeStatus=status;p.ovr=ovr;p.pot=ovr+2;p.age=25;p.trust=80;p.request=false;p.contract={years:0,hit:0};p.everNhlContract=true;p.birthDate=null;p.firstNhlContract={season:s.year-4,age:21};p.qualifying=status==='RFA';s.freeAgents.push(p.id);return p;};
const weaken=(s,tid,hit=1)=>{for(let q of E.roster(s,tid).filter(p=>p.pos==='G')){q.ovr=71;q.pot=73;q.age=29;q.firstNhlContract={season:s.year-8,age:21};q.contract={hit,years:2,startAge:27,nhlLoan:false};q.injury=0;delete q.rosterMove;}};
const stronger=(s,tid)=>{for(let q of E.roster(s,tid).filter(p=>p.pos==='G')){q.ovr=94;q.pot=95;}};
const humanAssets=s=>JSON.stringify(E.assets(s,s.club).map(a=>[a.id,a.type==='player'?a.p.contract:null]));
const safe=(s,tid)=>{let x=E.rosterStatus(s,tid);assert(x.cap<=s.salaryCap+.011);assert(x.count<=23);assert(x.goalies>=2);assert(x.defense>=6);assert(x.forwards>=12);};
// Free-agent requests decline gradually with time on the OPEN market;
// the base ask for signed players and RFAs is unchanged.
{
 let s=E.newGame(1201,'PRO-SJS'),tid='PRO-CHI';s.phase='free-agency';s.day=273;s.salaryCap=160;
 let p=marketPlayer(s,tid,'UFA',86),r=marketPlayer(s,'PRO-CGY','RFA',86),q=E.roster(s,tid)[0],guarantee=JSON.stringify(q.contract);
 const a=E.contractAsk(s,p),b=E.contractAsk(s,r),c=E.contractAsk(s,q);
 assert.equal(E.ufaMarketDiscount(s,p),0);
 s.day=359;assert(E.contractAsk(s,p)<a*.87);assert(E.contractAsk(s,p)>a*.8);assert.equal(E.contractAsk(s,r),b);assert.equal(E.contractAsk(s,q),c);assert.equal(JSON.stringify(q.contract),guarantee);
 p.ovr=94;assert(E.ufaMarketDiscount(s,p)<=.08);p.ovr=65;assert(E.contractAsk(s,p)>=E.leagueMinimum(s));
 console.log('PASS bounded late UFA price adjustment; protected RFA, signed terms, and minimum salary unaffected.');
}
// A full roster can replace a modestly paid weak veteran; waiver rules still
// apply, and the original guaranteed contract is never rewritten.
{
 let s=E.newGame(1202,'PRO-SJS'),tid='PRO-CHI';s.salaryCap=220;s.phase='free-agency';s.day=300;s.teams[tid].window='Contender';weaken(s,tid,3);
 let p=marketPlayer(s,'PRO-BOS','UFA',89),q=E.roster(s,tid).find(p=>p.pos==='G'),guarantee=JSON.stringify(q.contract),human=humanAssets(s);
 assert(E.cpuTryUpgrade(s,E.cpuRosterPlan(s,tid),p,E.contractAsk(s,p),2),'upgrade over a modest contract');
 assert(E.pendingWaiver(s,q.id)||s.waivers.some(w=>w.team===tid&&w.freeAgentId===p.id));E.resolveWaivers(s,s.day+1);
 assert.equal(p.team,tid);assert(E.underContract(s,p));assert.equal(JSON.stringify(q.contract),guarantee);assert.equal(humanAssets(s),human);safe(s,tid);
 console.log('PASS paid veteran replacement via ordinary waivers, legal roster and unchanged guaranteed salary.');
}
// An over-50 seller may trade RFA rights, not sign another contract; the
// receiving CPU must have an NHL job, capacity, and compensated draft assets.
{
 let s=E.newGame(1203,'PRO-SJS'),seller='PRO-CGY',buyer='PRO-CHI';s.salaryCap=220;s.phase='free-agency';s.day=310;
 for(let t of s.leagues.PRO.teams){s.teams[t].window='Balanced';if(t!==buyer)stronger(s,t);}
 weaken(s,buyer);let p=marketPlayer(s,seller,'RFA',87);pad(s,seller,52);let old=E.contractCount(s,seller),human=humanAssets(s),before=E.contractCount(s,buyer),kept=new Map(E.assets(s,seller).filter(a=>a.kind==='AHL'||a.kind==='NHL').map(a=>[a.id,JSON.stringify(a.p.contract)]));
 assert(E.cpuRightsMarket(s)>0,'RFA rights market finds a fair pick-funded buyer');
 assert.equal(p.rights,buyer);E.resolveWaivers(s,s.day+1);assert.equal(p.team,buyer);assert(E.underContract(s,p));assert.equal(E.contractCount(s,seller),old);assert(E.contractCount(s,buyer)<=before+1);assert.equal(humanAssets(s),human);
 for(let [id,guarantee] of kept)assert.equal(JSON.stringify(s.players[id].contract),guarantee);
 assert(s.tradeLog.some(t=>t.ai&&t.askIds.includes(p.id)&&t.offerIds.every(id=>!id.startsWith('market-fixture'))));safe(s,buyer);
 console.log('PASS qualified rights moved for picks from grandfathered seller; buyer signs in legal NHL role.');
}
// Two fully stocked clubs can exchange signed minors plus fair picks. This
// specifically exercises a 50-contract buyer AND 23-player NHL roster.
{
 let s=E.newGame(1204,'PRO-SJS'),seller='PRO-CGY',buyer='PRO-CHI';s.salaryCap=220;s.day=42;
 for(let t of s.leagues.PRO.teams){s.teams[t].window='Balanced';if(t!==buyer)stronger(s,t);}
 weaken(s,buyer);let p=E.roster(s,s.teams[seller].affiliate).find(p=>p.pos==='G'&&E.underContract(s,p));assert(p);
 p.ovr=87;p.pot=91;p.age=24;p.ahlBlockedWeeks=8;p.request=true;p.listed=true;p.contract={hit:1,years:2,startAge:22,nhlLoan:false};p.injury=0;delete p.rosterMove;
 for(let q of E.roster(s,s.teams[buyer].affiliate)){if(E.underContract(s,q)){q.ovr=72;q.pot=76;q.injury=0;q.contract={hit:1,years:2,startAge:22,nhlLoan:false};}}
 pad(s,buyer,50);pad(s,seller,52);
 assert.equal(E.roster(s,buyer).length,23);assert.equal(E.contractCount(s,buyer),50);
 let contract=JSON.stringify(p.contract),human=humanAssets(s);
 assert(E.shopBlockedProspect(s),'full-roster buyer exchanges signed depth for a legitimate NHL-ready prospect');
 assert.equal(p.rights,buyer);E.resolveWaivers(s,s.day+1);assert.equal(p.team,buyer);assert.equal(p.ahlBlockedWeeks,0);assert.equal(JSON.stringify(p.contract),contract);assert(E.contractCount(s,buyer)<=50);assert.equal(E.contractCount(s,seller),52);
 assert.equal(humanAssets(s),human);safe(s,buyer);let trade=s.tradeLog.find(t=>t.askIds.includes(p.id));assert(trade&&trade.offerIds.length>=1);
 console.log('PASS fair signed-minor exchange despite full contract/active rosters, NHL promotion, no guarantee or human asset changes.');
}
// A crowded positional market has more bargaining pressure, while a
// rebuilding club retains future flexibility and a strong incumbent goalie
// prevents an overpriced backup from consuming the reserve.
{
 let s=E.newGame(1205,'PRO-SJS'),tid='PRO-CHI';s.salaryCap=160;s.phase='free-agency';s.day=359;s.teams[tid].window='Balanced';
 let p=marketPlayer(s,'PRO-CGY','UFA',86),initial=E.ufaMarketDiscount(s,p);
 for(let i=0;i<12;i++){let q=JSON.parse(JSON.stringify(p));q.id='crowded-ufa-'+i;s.players[q.id]=q;s.freeAgents.push(q.id);}
 assert(E.ufaMarketDiscount(s,p)>initial+.05);assert(E.ufaMarketDiscount(s,p)<=.26+.0001);
 const quote=E.contractAsk(s,p);assert(E.cpuMarketOffer(s,p)<quote&&E.cpuMarketOffer(s,p)>=quote*.93);
 let q={pos:'G',ovr:78,age:30};let plan={tid,active:[...Array.from({length:12},()=>({pos:'C',ovr:81})),...Array.from({length:6},()=>({pos:'D',ovr:81})),{pos:'G',ovr:79}],upgradeFrom:q,payroll:E.cpuPayrollTarget(s,tid).target-1,contracts:40};
 assert(E.cpuImpactFlex(s,plan,p,quote)>.03,'genuine starter upgrade can use balanced reserve');assert(E.cpuStrategicFit(s,plan,p,quote,'NHL',true));
 plan.active[18].ovr=91;assert.equal(E.cpuImpactFlex(s,plan,p,8),0,'expensive backup behind star starter not worth reserve');
 plan.active[18].ovr=79;p.age=32;s.teams[tid].window='Rebuilding';plan.payroll=E.cpuPayrollTarget(s,tid).target-1;
 assert.equal(E.cpuImpactFlex(s,plan,p,quote),0,'rebuild does not chase aging optional starter');assert(!E.cpuStrategicFit(s,plan,p,quote,'NHL',true));
 p.ovr=94;assert(E.ufaMarketDiscount(s,p)<=.08,'superstar retains market leverage');
 console.log('PASS positional market crowding, negotiated offer floor, meaningful role flex, rebuilding reserve, and expensive backup guard.');
}
// Market scheduling and ephemeral supply observations must not depend on
// whether the user clicks Advance 1 day seven times or Advance 7 days once.
{
 let a=E.newGame(1206,'PRO-SJS');a.salaryCap=160;a.phase='resign';a.day=268;assert(E.beginFreeAgency(a));
 const b=JSON.parse(JSON.stringify(a));assert(E.advanceOffseason(a,7));for(let i=0;i<7;i++)assert(E.advanceOffseason(b,1));
 assert.deepEqual(a,b);
 console.log('PASS open-market advancement determinism (seven individual days vs one seven-day advance).');
}
// Absolute-clock cooldown spans the October season rollover, including old saves.
{
 let s=E.newGame(1207,'PRO-SJS'),t=s.teams['PRO-CHI'];s.year=2027;s.phase='regular';s.day=14;
 t.strategyRecruitment={season:2027,day:355};
 assert(E.recruitmentCooldown(s,t));s.day=35;assert(!E.recruitmentCooldown(s,t));
 t.strategyRecruitment={season:2027,day:35,clock:Math.floor(Date.UTC(2027,9,1)/86400000)+35};
 s.day=62;assert(E.recruitmentCooldown(s,t));s.day=63;assert(!E.recruitmentCooldown(s,t));
 console.log('PASS recruiting cooldown remains exactly 28 elapsed days across season rollover and migration.');
}
