const assert=require('node:assert/strict'),E=require('../src/engine');
const cpu=s=>s.leagues.PRO.teams.filter(t=>t!==s.club);
const clone=s=>JSON.parse(JSON.stringify(s));
const direction=s=>Object.fromEntries(cpu(s).map(t=>[t,s.teams[t].window]));
{
 let s=E.newGame(5274,'PRO-SJS'),initial=direction(s),human=s.teams[s.club].window;
 assert(new Set(Object.values(initial)).size===3,'fresh league uses a mixed set of structural directions');
 assert(cpu(s).every(t=>s.teams[t].strategy.lastReviewSeason===s.year));
 let club=cpu(s).find(t=>initial[t]==='Rebuilding'),target=E.cpuPayrollTarget(s,club).target;
 for(let t of cpu(s)){s.teams[t].record.gp=21;s.teams[t].record.pts=initial[t]==='Rebuilding'?42:0;}
 assert.equal(E.cpuPayrollTarget(s,club).target,target);
 assert.equal(E.cpuReviewStrategies(s),0);assert.deepEqual(direction(s),initial);
 const a=clone(s);E.migrateGame(a);assert.deepEqual(direction(a),initial);assert.deepEqual(a.teams[club].strategy,s.teams[club].strategy);
 // Annual review, not the partial standings sample. Only one-step changes.
 for(let t of cpu(s)){let z=s.teams[t];z.record.gp=84;z.record.pts=initial[t]==='Rebuilding'?32:100;}
 E.cpuReviewStrategies(s,{annual:true});let after=direction(s);
 for(let t of cpu(s)){let z=s.teams[t];assert.equal(z.strategy.lastReviewSeason,s.year+1);assert.equal(z.strategy.history.length,2);assert(!(initial[t]==='Rebuilding'&&after[t]==='Contender'||initial[t]==='Contender'&&after[t]==='Rebuilding'));}
 assert.equal(E.cpuReviewStrategies(s,{annual:true}),0);
 assert.equal(s.teams[s.club].window,human);
 console.log('PASS fresh mixed strategy, stable payroll and direction during sample swings, deterministic migration, guarded annual review, human independence.');
 const b=clone(s);for(let t of cpu(b))delete b.teams[t].strategy;const prior=direction(b),guarantees=JSON.stringify(Object.values(b.players).map(p=>[p.id,p.contract]));
 E.migrateGame(b);assert.deepEqual(direction(b),prior);assert.equal(JSON.stringify(Object.values(b.players).map(p=>[p.id,p.contract])),guarantees);
 console.log('PASS pre-strategy save migrates existing directions and preserves all guarantees.');
}
{
 let s=E.newGame(5276,'PRO-SJS'),tid=cpu(s).find(t=>s.teams[t].window==='Rebuilding'),team=s.teams[tid];
 // Simulate the finished product of a rebuild, with elite roster depth and
 // completed-season results; no single-month standings switch is allowed.
 for(let p of E.roster(s,tid)){p.ovr=94;p.pot=95;p.age=24;}
 team.record.gp=84;team.record.pts=120;
 E.cpuReviewStrategies(s);assert.equal(team.window,'Rebuilding');
 E.cpuReviewStrategies(s,{annual:true});assert.equal(team.window,'Balanced','exceptional turnaround first graduates to balanced, not directly to contender');
 assert(team.strategy.history.some(x=>x.reason.includes('Rebuilding → Balanced')));
 assert.equal(team.strategy.sinceSeason,s.year+1);
 s.year++;team.record.gp=84;team.record.pts=120;
 E.cpuReviewStrategies(s,{annual:true});assert.equal(team.window,'Contender','sustained exceptional progress graduates to contention');
 assert.equal(team.strategy.history.length,3);
 console.log('PASS completed structural turnaround transitions rebuild → balanced → contender, never instant midseason flip.');
}
for(let full of [false,true]){
 let s=E.newGame(5275,'PRO-SJS'),tid='PRO-CGY',buyer='PRO-CHI';s.phase='free-agency';s.day=300;s.salaryCap=150;
 const group=p=>p.pos==='D'?'D':p.pos==='G'?'G':'F';
 for(let t of s.leagues.PRO.teams)s.teams[t].window=t===tid?'Balanced':t===buyer?'Contender':'Rebuilding';
 for(let t of cpu(s)){
  for(let q of E.roster(s,t)){q.injury=0;delete q.rosterMove;}
  if(t!==tid&&t!==buyer)for(let q of E.roster(s,t).filter(p=>group(p)==='F')){q.ovr=94;q.pot=96;}
 }
 const forwards=E.roster(s,tid).filter(p=>group(p)==='F');
 for(let q of forwards){q.age=24;q.ovr=86;q.pot=91;q.contract={hit:6.5,years:2,startAge:22};}
 const out=forwards[0];out.age=30;out.ovr=83;out.pot=83;out.contract={hit:10,years:2,startAge:28};out.request=true;
 for(let q of E.roster(s,tid).filter(p=>group(p)!=='F'))q.contract={hit:1.2,years:2,startAge:26};
 const depth=E.roster(s,buyer).filter(p=>group(p)==='F');
 for(let q of depth){q.ovr=75;q.pot=78;q.age=27;q.contract={hit:1,years:1,startAge:26,nhlLoan:false};}
 let vacancy=depth.at(-1);if(!full)vacancy.team=s.teams[buyer].affiliate;else{vacancy.age=21;vacancy.firstNhlContract={age:21,season:s.year};vacancy.ovr=72;vacancy.pot=77;vacancy.history=[];vacancy.preSimNhlSeason=null;vacancy.nhlRosterDays=0;assert(E.waiverStatus(s,vacancy).exempt);}
 let p=E.roster(s,s.teams[tid].affiliate).find(p=>group(p)==='F');p.team=null;p.rights=tid;p.freeStatus='RFA';p.qualifying=true;p.contract={hit:0,years:0};p.age=25;p.ovr=92;p.pot=94;p.everNhlContract=true;p.firstNhlContract={age:21,season:s.year-4};p.birthDate=null;p.injury=0;s.freeAgents.push(p.id);
 const guarantee=JSON.stringify(out.contract),human=JSON.stringify(E.assets(s,s.club));
 // Adjust unrelated affiliate contracts only INSIDE the fixture.
 for(let t of [tid,buyer])for(let q of E.roster(s,s.teams[t].affiliate))if(E.underContract(s,q))q.contract.hit=E.leagueMinimum(s);
 out.contract.nmc=true;let before=JSON.stringify(E.assets(s,tid));assert(!E.cpuRecruitViaTrade(s,tid,p),'movement clause prevents proactive move');assert.equal(JSON.stringify(E.assets(s,tid)),before);delete out.contract.nmc;
 let rights=p.rights;p.rights=s.club;assert(!E.cpuRecruitViaTrade(s,tid,p),'cannot recruit the human club’s RFA by bypassing rights');p.rights=rights;
 let remaining=JSON.stringify(vacancy.contract);assert(E.cpuRecruitViaTrade(s,tid,p),'club trades a redundant veteran and retains an elite RFA: '+(full?'full swap':'vacancy'));
 assert.equal(p.team,tid);assert.equal(out.team,buyer);assert.equal(JSON.stringify(out.contract),guarantee);
 assert.equal(JSON.stringify(E.assets(s,s.club)),human);
 for(let t of [tid,buyer]){assert.deepEqual(E.rosterStatus(s,t).issues,[]);assert(E.contractCount(s,t)<=50);}
 const tx=s.transactions.find(x=>x.type==='strategic-cap-trade');assert(tx.signed&&tx.freed>=9.99&&tx.recruit===p.id);assert(tx.compensation.length>0);if(full){assert.equal(vacancy.team,s.teams[tid].affiliate);assert.equal(JSON.stringify(vacancy.contract),remaining);assert(tx.compensation.includes(vacancy.id));}
 console.log('PASS fair CPU cap-relief trade ('+(full?'full-roster signed swap':'buyer vacancy')+') funds a signed elite RFA; ordinary guarantees, picks, human assets, legal rosters and limits intact.');
}
