#!/usr/bin/env node
/* Read-only, full-world simulation audit. No engine modifications, no cap/rating overrides.
   Usage: node tools/audit_multiseason.js fresh 5 OUT.json [seed]
          node tools/audit_multiseason.js save 1 OUT.json FILE.rink
          node tools/audit_multiseason.js resume 10 OUT.json PRIOR.json
   All non-NHL games are simulated; a scripted human GM only uses available management operations. */
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),enginePath=process.env.RINK_AUDIT_ENGINE?path.resolve(process.env.RINK_AUDIT_ENGINE):require.resolve('../src/engine'),E=require(enginePath);
const {performance}=require('node:perf_hooks');
const [mode='fresh',count='5',outfile='/tmp/rink-audit/fresh.json',arg='12345',originalSave]=process.argv.slice(2);
const data={};for(const [k,f] of Object.entries({chlClubs:'official-chl-clubs',leagueDirectory:'other-league-directory',contractEvidence:'official-contract-evidence',pickAudit:'pick-ownership-audit',rosters:'nhl-rosters',stats:'rating-seeds',legacy:'legacy-roster-facts',historical:'historical-player-index',scoring:'scoring-calibration',pickEvidence:'pick-condition-evidence',wjcCalibration:'wjc-calibration',wjcRosters:'iihf-2027-roster-snapshot',federationEvidence:'federation-evidence'}))data[k]=require('../data/'+f+'.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
let prior=mode==='resume'?JSON.parse(fs.readFileSync(arg,'utf8')):null;
const sourcePath=mode==='save'?arg:prior?.mode==='save'?originalSave:null,bytes=sourcePath?fs.readFileSync(sourcePath):null;
const engineHash=sha(fs.readFileSync(enginePath));
if(prior&&(!['fresh','save'].includes(prior.mode)||prior.engineHash!==engineHash||prior.targetSeasons!==+count))throw Error('Resume requires matching audit, target and engine hash.');
if(prior?.mode==='save'&&(!bytes||sha(bytes)!==prior.sourceSaveHash))throw Error('Resume of a save audit requires the unchanged original input as final argument.');
let stage=prior&&fs.existsSync(arg+'.stage')?JSON.parse(fs.readFileSync(arg+'.stage','utf8')):null;
if(stage&&(stage.engineHash!==engineHash||stage.audit.targetSeasons!==+count||stage.state.seed!==prior.seed))throw Error('Staged checkpoint is incompatible.');
if(stage&&prior.offseasonTransitions.at(-1)?.toYear>stage.state.year)stage=null;
let s=stage?stage.state:prior?JSON.parse(fs.readFileSync(arg+'.checkpoint','utf8')):bytes?E.migrateGame(JSON.parse(bytes),data):E.newGame(Number(arg),'PRO-DET','Audit GM',data);
if(prior&&(!E.validate(s)||s.seed!==prior.seed||!stage&&(s.phase!=='regular'||s.day!==0)))throw Error('Resume checkpoint is not valid.');
const audit=stage?{...stage.audit,failure:null,resumeHistory:[...(stage.audit.resumeHistory||[]),{from:arg,year:s.year,day:s.day,stage:stage.kind,lastFailure:prior.failure,engineHash}]}:prior?{...prior,completed:prior.completed.filter(x=>x.year<s.year),offseasonTransitions:prior.offseasonTransitions.filter(x=>x.toYear<=s.year),humanInterventions:prior.humanInterventions.filter(x=>x.year<s.year),daily:prior.daily.filter(x=>x.year<s.year),snapshots:prior.snapshots.filter(x=>x.year<s.year||x.year===s.year&&x.day===0),issues:prior.issues.filter(x=>x.year<s.year),failure:null,resumeHistory:[...(prior.resumeHistory||[]),{from:arg,year:s.year,lastFailure:prior.failure,engineHash}]}:{mode,seed:s.seed,initialYear:s.year,initialPhase:s.phase,engineHash,sourceSaveHash:bytes?sha(bytes):null,humanClub:s.club,targetSeasons:+count,completed:[],offseasonTransitions:[],humanInterventions:[],daily:[],snapshots:[],issues:[],failure:null};
const runStart=performance.now(),r=(n,d=3)=>Math.round(n*10**d)/10**d,mean=a=>a.length?a.reduce((a,b)=>a+b,0)/a.length:0,gp=p=>p.leagueStats?.PRO?.gp||0,group=p=>p.pos==='G'?'G':p.pos==='D'?'D':'F',limits={G:2,D:6,F:12};
function persist(){audit.elapsedSeconds=r((performance.now()-runStart)/1000,1);audit.sourceSaveUnchanged=!bytes||sha(fs.readFileSync(sourcePath))===audit.sourceSaveHash;fs.writeFileSync(outfile+'.tmp',JSON.stringify(audit,null,2));fs.renameSync(outfile+'.tmp',outfile);}
// Persist a coherent state and audit ledger, including partial regular seasons
// and FA progress. No simulated results are skipped on recovery.
function saveStage(kind,context={}){
 persist();
 fs.writeFileSync(outfile+'.stage.tmp',JSON.stringify({engineHash,kind,context,state:s,audit}));
 fs.renameSync(outfile+'.stage.tmp',outfile+'.stage');
}
function clearStage(){if(fs.existsSync(outfile+'.stage'))fs.unlinkSync(outfile+'.stage');}
const log=(event,detail={})=>console.log(JSON.stringify({event,year:s.year,day:s.day,phase:s.phase,...detail}));
const minSalary=()=>E.leagueMinimum(s),ask=p=>E.contractAsk(s,p);
function snapshot(){
 let map=Object.fromEntries(s.leagues.PRO.teams.map(id=>[id,{tid:id,roster:0,F:0,D:0,G:0,healthyF:0,healthyD:0,healthyG:0,contracts:0,active:0,buried:0,retained:0,buyouts:0,ahl80:0,ahl85:0,nhl80:0,nhl85:0,depth:{F:[],D:[],G:[]},minors:[]}]));
 const phase=['resign','free-agency','offseason'].includes(s.phase)?s.year+1:s.year;
 for(let p of Object.values(s.players)){
  if(p.retired)continue;let t=s.teams[p.team],tid=E.underContract(s,p)?E.organization(s,p):t?.league==='PRO'?t.id:t?.league==='DEV'?t.parent:null,x=map[tid],g=group(p);
  if(x&&t.league==='PRO'){x.roster++;x[g]++;if(!p.injury)x['healthy'+g]++;x.depth[g].push(p.ovr);x.nhl80+=p.ovr>=80;x.nhl85+=p.ovr>=85;}
  if(!E.underContract(s,p))continue;
  if(x){x.contracts++;if(t.league==='PRO')x.active+=E.ownerHit(p);else if(!p.contract.nhlLoan){let buried=Math.max(0,E.ownerHit(p)-E.buriedLimit(s));x.buried+=buried;x.ahl80+=p.ovr>=80;x.ahl85+=p.ovr>=85;if(p.ovr>=80)x.minors.push(p);}}
  for(let rr of p.contract.retentions||[])if(map[rr.team])map[rr.team].retained+=p.contract.hit*rr.fraction;
 }
 for(let b of s.buyoutLedger||[])if(phase>=b.startSeason&&phase<b.startSeason+b.horizon&&map[b.team])map[b.team].buyouts+=b.annualCharges?.[phase-b.startSeason]??b.annualCharge;
 for(let x of Object.values(map)){x.cap=r(x.active+x.buried+x.retained+x.buyouts);x.rosterViolation=x.roster>23||x.F<12||x.D<6||x.G<2;x.capViolation=x.cap>s.salaryCap+.01;x.contractViolation=x.contracts>50;x.healthyShort=x.healthyF<12||x.healthyD<6||x.healthyG<2;for(let g of Object.keys(limits))x.depth[g].sort((a,b)=>b-a);x.ahlReady85=x.minors.filter(p=>p.ovr>=85&&(p.ovr>=(x.depth[group(p)][limits[group(p)]-1]??0))).length;}
 return map;
}
function dailySummary(map){
 let cpu=Object.values(map).filter(x=>x.tid!==s.club),sum=k=>cpu.reduce((n,x)=>n+(x[k]||0),0);
 return {year:s.year,day:s.day,phase:s.phase,cap:s.salaryCap,invalidRoster:cpu.filter(x=>x.rosterViolation).length,overCap:cpu.filter(x=>x.capViolation).length,over50:cpu.filter(x=>x.contractViolation).length,healthyShort:cpu.filter(x=>x.healthyShort).length,lessThan70Pct:cpu.filter(x=>x.cap<s.salaryCap*.70).length,capPct:r(mean(cpu.map(x=>x.cap/s.salaryCap))*100,2),ahl80:sum('ahl80'),ahl85:sum('ahl85'),ahlReady85:sum('ahlReady85'),nhl85:sum('nhl85'),maxRoster:Math.max(...cpu.map(x=>x.roster)),maxContracts:Math.max(...cpu.map(x=>x.contracts)),minRoster:Math.min(...cpu.map(x=>x.roster))};
}
function capture(label,map=snapshot()){
 let d=dailySummary(map);d.label=label;d.strategyTransactions=(s.transactions||[]).filter(x=>x.type==='strategy-review'||x.type==='strategic-cap-trade').map(x=>({...x}));d.teams=Object.values(map).map(x=>{let {depth,minors,...rest}=x;return {...rest,window:s.teams[x.tid]?.window,strategy:s.teams[x.tid]?.strategy?{since:s.teams[x.tid].strategy.sinceSeason,lastReview:s.teams[x.tid].strategy.lastReviewSeason,score:s.teams[x.tid].strategy.profile.score,recommended:s.teams[x.tid].strategy.recommended}:null,preferredPayroll:E.cpuPayrollTarget?.(s,x.tid)?.target??null};});d.ahl85Details=Object.values(map).filter(x=>x.tid!==s.club).flatMap(x=>x.minors.filter(p=>p.ovr>=85).map(p=>({id:p.id,name:p.name,age:p.age,ovr:p.ovr,pos:p.pos,owner:x.tid,ahlGp:p.leagueStats?.DEV?.gp||0,ahlPts:p.leagueStats?.DEV?.pts||0,nhlGp:gp(p),blockedWeeks:p.ahlBlockedWeeks||0,nhlRoleCutoff:x.depth[group(p)][limits[group(p)]-1]??null,nhlRoster:x.roster,capSpace:r(s.salaryCap-x.cap),cost:r(E.ownerHit(p)-Math.max(0,E.ownerHit(p)-E.buriedLimit(s))),injured:p.injury,contractYears:p.contract.years,request:!!p.request,tradeListed:!!p.listed})));
 // Cross-check fast cap aggregation with engine at every named checkpoint.
 for(let x of Object.values(map)){let truth=E.rosterStatus(s,x.tid);if(Math.abs(truth.cap-x.cap)>.011||truth.count!==x.roster||truth.contracts!==x.contracts)audit.issues.push({type:'snapshot-crosscheck',label,tid:x.tid,computed:x.cap,engine:truth.cap,counts:[x.roster,truth.count,x.contracts,truth.contracts]});}
 let cpuProspects=Object.values(s.players).filter(p=>!p.retired&&p.rights&&p.rights!==s.club);
 let signed=cpuProspects.filter(p=>E.underContract(s,p)),unsigned=cpuProspects.filter(p=>E.prospectRights(s,p));d.prospects={meanContracts:r(mean(Object.values(map).filter(x=>x.tid!==s.club).map(x=>x.contracts)),2),signedAffiliate:signed.filter(p=>s.teams[p.team]?.league==='DEV').length,loaned:signed.filter(p=>p.contract?.nhlLoan).length,elc:signed.filter(p=>p.contract?.elc).length,rights:unsigned.length,unassigned:unsigned.filter(p=>!p.team).length,unassigned80:unsigned.filter(p=>!p.team&&p.ovr>=80).length,unassigned85:unsigned.filter(p=>!p.team&&p.ovr>=85).length,byLevel:unsigned.reduce((n,p)=>{let k=s.leagues[s.teams[p.team]?.league]?.level||'Unassigned';n[k]=(n[k]||0)+1;return n;},{}),transactions:(s.transactions||[]).reduce((n,t)=>{if(['elc-slide','development-assignment','draft-rights-expired','loan-return'].includes(t.type)||t.type==='trade'&&t.kind==='Draft rights')n[t.type]=(n[t.type]||0)+1;return n;},{})};
 let allPicks=s.leagues.PRO.teams.flatMap(id=>s.teams[id].picks),ids=allPicks.map(x=>x.id),claims=(s.pickClaims||[]).filter(c=>c.status==='pending'),reserved=claims.flatMap(c=>c.reserved);d.pickClaims={source:s.pickSource,owned:ids.length,unique:new Set(ids).size,pending:claims.length,reserved:reserved.length,resolved:(s.pickClaims||[]).filter(c=>c.status==='resolved').length,partial:(s.pickClaims||[]).filter(c=>c.status==='resolved-partial'||c.status==='review-required').length,sheets:(s.offerSheets||[]).reduce((n,x)=>(n[x.status]=(n[x.status]||0)+1,n),{}),arbitrations:(s.arbitrations||[]).reduce((n,x)=>(n[x.status]=(n[x.status]||0)+1,n),{})};if(ids.length!==new Set(ids).size||reserved.length!==new Set(reserved).size||reserved.some(id=>!ids.includes(id)))audit.issues.push({type:'draft-asset-integrity',label,year:s.year,owned:ids.length,unique:new Set(ids).size,reserved:reserved.length,uniqueReserved:new Set(reserved).size});
 const market=Object.values(s.players).filter(p=>!p.retired&&!p.team&&p.freeStatus&&p.ovr>=85);
 d.highEndMarket={total:market.length,ufa:market.filter(p=>p.freeStatus==='UFA').length,rfa:market.filter(p=>p.freeStatus==='RFA').length,rights:market.filter(p=>p.freeStatus==='RIGHTS').length,age27plus:market.filter(p=>p.age>=27).length,ovr90plus:market.filter(p=>p.ovr>=90).length,byPosition:market.reduce((a,p)=>(a[p.pos]=(a[p.pos]||0)+1,a),{}),details:market.map(p=>({id:p.id,ovr:p.ovr,age:p.age,pos:p.pos,status:p.freeStatus,rights:p.rights,ask:E.contractAsk(s,p),lastHit:p.lastContractHit??null}))};
 const windows=['Contender','Balanced','Rebuilding'];d.windows=Object.fromEntries(windows.map(w=>{let a=d.teams.filter(t=>t.tid!==s.club&&t.window===w);return [w,{clubs:a.length,capPct:a.length?r(mean(a.map(t=>t.cap/s.salaryCap))*100,2):null,space:a.length?r(mean(a.map(t=>s.salaryCap-t.cap)),2):null}];}));
 d.population={total:Object.keys(s.players).length,retired:Object.values(s.players).filter(p=>p.retired).length,retiredInactivity:Object.values(s.players).filter(p=>p.retirementReason==='Extended inactive career').length,unownedInactive:Object.values(s.players).filter(p=>!p.retired&&!p.team&&!p.rights).length,unownedInactive3Plus:Object.values(s.players).filter(p=>!p.retired&&!p.team&&!p.rights&&(p.inactiveSeasons||0)>=3).length};if(E.staffPayroll){let staff=s.leagues.PRO.teams.map(id=>({id,...E.staffPayroll(s,id),...s.teams[id].staff}));d.staff={count:Object.keys(s.staffPool||{}).length,overBudget:staff.filter(x=>x.total>x.budget+.001).length,meanPayroll:r(mean(staff.map(x=>x.total))),clubs:staff};let roles=Object.values(s.players).filter(p=>!p.retired&&s.teams[p.team]?.league==='PRO').map(p=>({p,r:E.roleReport(s,p)})).filter(x=>x.r);d.roles={evaluated:roles.filter(x=>x.r.satisfaction!==null).length,underused:roles.filter(x=>x.r.underused).length,underused85:roles.filter(x=>x.p.ovr>=85&&x.r.underused).length,requests:roles.filter(x=>x.p.request).length,promises:roles.reduce((a,x)=>{if(x.r.promise)a[x.r.promise.status]=(a[x.r.promise.status]||0)+1;return a;},{})};}audit.snapshots.push(d);return d;
}
function intervention(action,detail={}){audit.humanInterventions.push({year:s.year,day:s.day,phase:s.phase,action,...detail});}
function rosterNeeds(a){return Object.entries(limits).reduce((n,[g,k])=>n+Math.max(0,k-a.filter(p=>group(p)===g).length),0);}
function signOwn(){
 let a=Object.values(s.players).filter(p=>!p.retired&&!E.underContract(s,p)&&p.rights===s.club&&!p.team).sort((a,b)=>b.ovr-a.ovr||b.pot-a.pot);
 for(let p of a)if(p.freeStatus==='RFA'&&(p.ovr>=73||p.pot>=84)&&E.qualify(s,p.id))intervention('qualify',{id:p.id,name:p.name,ovr:p.ovr});
 // Prioritize positional minimums and leave both cap and contract capacity for roster completion.
 for(let p of a){let r=E.roster(s,s.club),g=group(p),needed=r.filter(x=>group(x)===g).length<limits[g];if(!needed&&p.ovr<88)continue;if(!needed&&r.length+rosterNeeds(r)>=23)continue;if(p.ovr<70)continue;
  let hit=ask(p),missing=rosterNeeds([...r,p]),reserve=missing*Math.max(minSalary(),1.5)+.5,slots=E.rosterStatus(s,s.club).contracts;
  if(E.cap(s,s.club)+hit+reserve>s.salaryCap||slots+missing>=50)continue;
  let rr=E.signPlayer(s,p.id,s.club,hit,E.elcQuote(s,p)?.years??(p.age<25?3:2),'NHL');if(rr.ok)intervention('re-sign',{id:p.id,name:p.name,ovr:p.ovr,assignment:'NHL',hit});}
}
// A scripted GM must repair its own over-cap club using normal legal trades,
// rather than waive its best players or edit the save. The source file remains
// untouched. Seek same-position cap relief and near-fair valuation.
function humanCapRelief(need){
 if(!E.tradeWindowOpen(s)||need<=.01)return false;
 let mine=E.roster(s,s.club),movable=p=>E.underContract(s,p)&&!p.injury&&!p.contract.nmc&&!p.contract.noMovement&&!E.pendingWaiver(s,p.id);
 let sellers=mine.filter(p=>movable(p)&&E.ownerHit(p)>need+minSalary()).sort((a,b)=>(a.ovr-b.ovr)||E.ownerHit(b)-E.ownerHit(a));
 let buyers=s.leagues.PRO.teams.filter(tid=>tid!==s.club).map(tid=>({tid,room:s.salaryCap-E.cap(s,tid)})).filter(b=>b.room>=need+.01).sort((a,b)=>b.room-a.room);
 for(let p of sellers.slice(0,10)){
  for(let b of buyers){
   let v=E.playerValue(s,p,b.tid);
   let qlist=E.roster(s,b.tid).filter(q=>movable(q)&&group(p)===group(q)&&q.ovr>=70&&E.ownerHit(p)-E.ownerHit(q)>=need&&E.ownerHit(p)-E.ownerHit(q)<=b.room).map(q=>({q,value:E.playerValue(s,q,b.tid)})).filter(q=>q.value<=v/1.04).sort((x,y)=>y.value-x.value);
   for(let {q,value} of qlist.slice(0,3)){
    let ids=[q.id],limit=v/1.04;
    // Pick compensation if it fits within the buyer's own value assessment.
    let picks=s.teams[b.tid].picks.filter(k=>!E.pickReserved(s,k.id)&&k.year<=s.year+3).map(k=>({k,v:E.pickValue(s,k,b.tid)})).sort((a,b)=>b.v-a.v);
    for(let x of picks){if(ids.length>=3||value>=v/1.13)break;if(value+x.v<=limit){ids.push(x.k.id);value+=x.v;}}
    let check=E.evaluateTrade(s,s.club,b.tid,[p.id],ids);
    if(!check.accepted||check.capA>s.salaryCap+.01||check.capB>s.salaryCap+.01||check.ratio>1.6)continue;
    let res=E.executeTrade(s,s.club,b.tid,[p.id],ids);
    if(res.accepted){intervention('cap-relief-trade',{out:p.name,in:q.name,club:b.tid,picks:ids.slice(1),saving:r(E.ownerHit(p)-E.ownerHit(q)),ratio:check.ratio});return true;}
   }
  }
 }
 return false;
}
// When cap space is scarce, a binding award can require several small
// same-position swaps. Consider the full legal market, including pick
// compensation; never change the cap or waive a binding award.
function humanIncrementalRelief(need){
 if(!E.tradeWindowOpen(s)||need<=.01)return false;
 const movable=p=>E.underContract(s,p)&&!p.injury&&!p.contract.nmc&&!p.contract.noMovement&&!E.pendingWaiver(s,p.id);
 const own=E.roster(s,s.club).filter(movable), candidates=[];
 for(let tid of s.leagues.PRO.teams){
  if(tid===s.club)continue;
  let room=s.salaryCap-E.cap(s,tid)-E.capacityReservation(s,tid).cap;
  if(room<.15)continue;
  let theirs=E.roster(s,tid).filter(q=>movable(q)&&q.ovr>=70),vals=new Map([...own,...theirs].map(p=>[p.id,E.playerValue(s,p,tid)]));
  for(let p of own)for(let q of theirs){
   if(group(p)!==group(q))continue;
   let saving=E.ownerHit(p)-E.ownerHit(q),ratio=vals.get(p.id)/Math.max(.01,vals.get(q.id));
   if(saving<.15||saving>room+.001||ratio<.88||ratio>2.2)continue;
   candidates.push({tid,p,q,saving,ratio,score:Math.min(saving,need)-Math.abs(ratio-1.12)*.3});
  }
 }
 candidates.sort((a,b)=>b.score-a.score||b.saving-a.saving);
 for(let c of candidates.slice(0,70)){
  let {tid,p,q,saving,ratio}=c,offer=[p.id],ask=[q.id],v=E.playerValue(s,p,tid),w=E.playerValue(s,q,tid);
  if(ratio>1.35){
   for(let k of s.teams[tid].picks.filter(k=>!E.pickReserved(s,k.id)&&k.year<=s.year+3).map(k=>({k,v:E.pickValue(s,k,tid)})).sort((a,b)=>b.v-a.v)){
    if(ask.length>=3||v/w<=1.25)break;if(w+k.v<=v/1.06){ask.push(k.k.id);w+=k.v;}
   }
  }else if(ratio<1.12){
   let k=s.teams[s.club].picks.filter(k=>!E.pickReserved(s,k.id)&&k.year<=s.year+3).map(k=>({k,v:E.pickValue(s,k,tid)})).filter(k=>v+k.v>=w*1.13&&v+k.v<=w*1.42).sort((a,b)=>a.v-b.v)[0];
   if(k)offer.push(k.k.id);
  }
  let check=E.evaluateTrade(s,s.club,tid,offer,ask);
  if(!check.accepted||check.capA>s.salaryCap+.01||check.capB>s.salaryCap+.01||check.ratio>1.6)continue;
  if(E.executeTrade(s,s.club,tid,offer,ask).accepted){intervention('incremental-cap-relief-trade',{out:p.name,in:q.name,club:tid,sentPicks:offer.slice(1),receivedPicks:ask.slice(1),saving:r(saving),ratio:check.ratio});return true;}
 }
 return false;
}
function ensureHuman(){
 for(let i=0;i<32;i++){
  let a=E.roster(s,s.club),st=E.rosterStatus(s,s.club);if(!st.issues.length)return true;
  let missing=rosterNeeds(a),room=23-a.length,cap=st.cap>s.salaryCap+.01||s.salaryCap-st.cap<missing*minSalary()+.02;
  if(cap&&humanCapRelief(Math.max(0,st.cap+missing*minSalary()-s.salaryCap)+.02))continue;
  if(a.length>23||cap||room<missing){let c=a.filter(p=>a.filter(q=>group(p)===group(q)).length>limits[group(p)]&&!p.injury&&!E.pendingWaiver(s,p.id)).sort((x,y)=>cap?(E.ownerHit(y)-E.ownerHit(x)||x.ovr-y.ovr):(x.ovr-y.ovr))[0];if(c&&E.sendDown(s,c.id)){intervention('assign/waive',{id:c.id,name:c.name});E.resolveWaivers(s,s.day+1);continue;}}
  let b=E.rosterStatus(s,s.club),logBefore=(s.transactions||[]).length;E.fillRoster(s,s.club);let after=E.rosterStatus(s,s.club);intervention('auto-fill',{before:b.issues,after:after.issues,transactions:(s.transactions||[]).length-logBefore,cap:after.cap,count:after.count,contracts:after.contracts});if(!after.issues.length)return true;if(after.count===b.count&&after.cap===b.cap){
   // Free a surplus position when the roster has space but the necessary call-up is too expensive.
   let c=a.filter(p=>a.filter(q=>group(p)===group(q)).length>limits[group(p)]&&!p.injury&&!E.pendingWaiver(s,p.id)).sort((x,y)=>E.ownerHit(y)-E.ownerHit(x)||x.ovr-y.ovr)[0];
   if(c&&E.sendDown(s,c.id)){intervention('assign/waive',{id:c.id,name:c.name});E.resolveWaivers(s,s.day+1);continue;}break;
  }
 }
 return !E.rosterStatus(s,s.club).issues.length;
}
function expiredBefore(){
 return Object.values(s.players).filter(p=>E.underContract(s,p)&&p.contract.years===1&&!p.contract.signedExtension&&E.organization(s,p)!==s.club&&p.ovr>=80).map(p=>({id:p.id,name:p.name,owner:E.organization(s,p),ovr:p.ovr,age:p.age,assignment:s.teams[p.team].league,nhlGp:gp(p)}));
}
function offseason(expired=[],initial=false,resumed=false){
 if(s.phase==='draft-ready'){if(!E.startDraft(s))throw Error('draft start failed');}
 while(s.phase==='draft-choice'){let d=s.pickDecision;if(!d||!E.choosePickCondition(s,d.id,d.default))throw Error('conditional draft choice failed');intervention('conditional-pick-choice',{id:d.id,choice:d.default});}
 if(s.phase==='draft'){E.autoDraft(s,false);}
 if(s.phase!=='resign'&&s.phase!=='free-agency')throw Error('unexpected offseason phase '+s.phase);
 let draft=s.draftLog.map(x=>({id:x.id,owner:x.owner,player:x.player,overall:x.overall,round:x.round,origin:x.origin,ovr:s.players[x.player]?.ovr,pot:s.players[x.player]?.pot,age:s.players[x.player]?.age}));
 let season=s.year;
 if(s.phase==='resign'){signOwn();if(!E.beginFreeAgency(s))throw Error('free agency failed');}
 if(!resumed){ensureHuman();capture('July 1 market');saveStage('offseason',{expired,initial,started:true});}
 // Full July 1 to Sept 25 market progression, real engine seven-day chunks.
 let end=Math.round((Date.UTC(s.year+1,8,25)-Date.UTC(s.year,9,1))/86400000);
 while(s.day<end){for(let x of s.offerSheets||[])if(x.status==='pending'&&x.owner===s.club){let decision=E.sheetCanMatch(s,x)?'match':'decline',r=E.resolveOfferSheet(s,x.id,decision);if(r.ok)intervention('offer-sheet-'+decision,{id:x.id});}if(!E.advanceOffseason(s,7))throw Error('offseason advance failed');if(s.day%21<7){saveStage('offseason',{expired,initial,started:true});log('market-progress',{cap:s.salaryCap,day:s.day});}}
 // Binding human awards reserve future cap even before an actual contract
 // appears in rosterStatus. Negotiate relief, then register via the public API.
 for(let pass=0;pass<24;pass++){
  let pending=(s.arbitrations||[]).filter(a=>a.team===s.club&&['filed','award-due'].includes(a.status));
  if(!pending.length)break;
  let reserve=E.capacityReservation(s,s.club),need=E.cap(s,s.club)+reserve.cap-s.salaryCap+.02;
  if(need>.01){if(!humanCapRelief(need)&&!humanIncrementalRelief(need)&&!humanCapRelief(Math.max(.1,need*.55))&&!humanCapRelief(Math.max(.1,need*.25)))throw Error('Human binding arbitration needs '+r(need,2)+'M cap relief: '+pending.map(a=>s.players[a.playerId]?.name).join(', '));continue;}
  for(let a of pending){let result=E.resolveArbitration(s,a.id,s.day);if(result.ok)intervention('register-arbitration',{id:a.id,name:s.players[a.playerId]?.name,award:a.award});else throw Error('Human arbitration registration failed: '+result.reason);}
 }
 if(!ensureHuman())throw Error('Human club management gate after FA: '+E.rosterStatus(s,s.club).issues.join('; '));
 let marketCapture=capture('September 25');
 if(!E.nextSeason(s))throw Error('nextSeason gate '+s.advanceBlock+' '+JSON.stringify((s.arbitrations||[]).filter(a=>['filed','award-due'].includes(a.status)).map(a=>({team:a.team,name:s.players[a.playerId]?.name,award:a.award,cap:E.cap(s,a.team),contracts:E.contractCount(s,a.team),roster:E.roster(s,a.team).length}))));
 let opening=capture('Opening camp');
 const outcome=expired.map(x=>{let p=s.players[x.id],owner=E.organization(s,p);return {...x,afterOvr:p.ovr,afterOwner:owner,afterAssignment:s.teams[p.team]?.league||null,afterStatus:p.freeStatus||null,afterQualifying:!!p.qualifying,outcome:p.retired?'retired':E.underContract(s,p)?owner===x.owner?'retained-signed':'signed-elsewhere':owner===x.owner?'rights-held-unsigned':owner?'rights-moved-unsigned':'unrestricted-unsigned'};});
 const high=outcome.filter(x=>x.ovr>=85),byOutcome=a=>a.reduce((n,p)=>(n[p.outcome]=(n[p.outcome]||0)+1,n),{});
 let o={fromYear:season,toYear:s.year,initialContinuation:initial,draftPicks:draft.length,uniquePlayers:new Set(draft.map(x=>x.player)).size,uniquePickIds:new Set(draft.map(x=>x.id)).size,draftTop5:draft.slice(0,5),expired80:outcome.length,expired85:high.length,outcomes80:byOutcome(outcome),outcomes85:byOutcome(high),retentionDetails:outcome,opening:{...opening,teams:undefined,ahl85Details:undefined},market:{...marketCapture,teams:undefined,ahl85Details:undefined}};
 audit.offseasonTransitions.push(o);persist();fs.writeFileSync(outfile+'.checkpoint.tmp',JSON.stringify(s));fs.renameSync(outfile+'.checkpoint.tmp',outfile+'.checkpoint');clearStage();log('offseason-complete',{fromYear:season,draftPicks:draft.length,openingAhl85:opening.ahl85,openingInvalidRoster:opening.invalidRoster,openingOverCap:opening.overCap,openingOver50:opening.over50,expired85:high.length,outcomes85:o.outcomes85});return o;
}
function seasonRun(ctx=null){
 let y=s.year,start=performance.now(),txStart=ctx?.txStart??s.transactions?.length??0,tradeStart=ctx?.tradeStart??s.tradeLog.length,waiverStart=ctx?.waiverStart??s.waivers?.length??0,streaks=new Map(ctx?.streaks||[]),lastMap=snapshot(),startSnap=ctx?.startSnap??capture('Regular season opening',lastMap);
 let ledgers=ctx?.ledgers??{rosterTeamDays:0,capTeamDays:0,contractTeamDays:0,healthyShortTeamDays:0,gameRosterDays:0,gameCapDays:0,missingBoxRows:0,goalAccountingErrors:0,shotAccountingErrors:0,goalieAccountingErrors:0,skaterShortSides:0,goalieMissingSides:0};
 let days=ctx?.days??0,prevResults=ctx?.prevResults??s.results.length;
 function checkpoint(){saveStage('regular',{txStart,tradeStart,waiverStart,streaks:[...streaks],startSnap,ledgers,days,prevResults,timeSeconds:r((ctx?.timeSeconds||0)+(performance.now()-start)/1000,1)});}
 if(!ctx)checkpoint();
 while(s.phase==='regular'){
  if(!E.advanceDay(s)){if(!ensureHuman())throw Error('Manual club blocked during season: '+s.advanceBlock);if(!E.advanceDay(s))throw Error('advance failed after human intervention '+s.advanceBlock);}
  days++;let map=snapshot(),d=dailySummary(map);audit.daily.push({...d,run:'regular'});
  ledgers.rosterTeamDays+=d.invalidRoster;ledgers.capTeamDays+=d.overCap;ledgers.contractTeamDays+=d.over50;ledgers.healthyShortTeamDays+=d.healthyShort;
  for(let x of Object.values(map).filter(x=>x.tid!==s.club))for(let p of x.minors.filter(p=>p.ovr>=85)){let rec=streaks.get(p.id)||{id:p.id,name:p.name,age:p.age,ovr:p.ovr,days:0,maxStreak:0,streak:0,last:-100,owner:x.tid};rec.streak=rec.last===s.day-1?rec.streak+1:1;rec.days++;rec.maxStreak=Math.max(rec.maxStreak,rec.streak);rec.last=s.day;rec.owner=x.tid;streaks.set(p.id,rec);}
  for(let g of s.results.slice(prevResults)){if(g.league!=='PRO'||g.playoff)continue;for(let [i,tid] of [g.home,g.away].entries()){let before=lastMap[tid],now=map[tid];if(tid!==s.club&&now.rosterViolation)ledgers.gameRosterDays++;if(tid!==s.club&&now.capViolation)ledgers.gameCapDays++;let b=g.box?.[tid];if(!b){ledgers.missingBoxRows++;continue;}let sk=b.filter(p=>p.pos!=='G'),go=b.find(p=>p.pos==='G'),goals=i?g.hockeyGoalsA:g.hockeyGoalsH,shots=i?g.shotsA:g.shotsH,oppGoal=i?g.hockeyGoalsH:g.hockeyGoalsA,oppShots=i?g.shotsH:g.shotsA,oppEN=i?g.emptyNetH:g.emptyNetA;
    if(sk.length<18)ledgers.skaterShortSides++;if(!go)ledgers.goalieMissingSides++;if(sk.reduce((a,p)=>a+p.g,0)!==goals)ledgers.goalAccountingErrors++;if(sk.reduce((a,p)=>a+p.shots,0)!==shots)ledgers.shotAccountingErrors++;if(!go||go.ga!==oppGoal-oppEN||go.sa!==oppShots-oppEN)ledgers.goalieAccountingErrors++;
   }}prevResults=s.results.length;lastMap=map;
  if(s.day%56===0&&s.phase==='regular'){checkpoint();log('regular-progress',{playedDay:s.day,ahl85:d.ahl85,invalidRoster:d.invalidRoster,overCap:d.overCap,capPct:d.capPct});}
 }
 let finish=capture('End of regular season'),games=s.results.filter(g=>g.league==='PRO'&&!g.playoff),all=Object.values(s.players),players=all.filter(p=>gp(p)>0&&p.pos!=='G').map(p=>({id:p.id,name:p.name,age:p.age,ovr:p.ovr,team:p.team,...p.leagueStats.PRO})),goalies=all.filter(p=>gp(p)>0&&p.pos==='G').map(p=>({id:p.id,name:p.name,age:p.age,ovr:p.ovr,...p.leagueStats.PRO})),teams=s.leagues.PRO.teams.map(tid=>({tid,...s.teams[tid].record}));
 let totalGoals=games.reduce((n,g)=>n+g.hockeyGoalsH+g.hockeyGoalsA,0),totalShots=games.reduce((n,g)=>n+g.shotsH+g.shotsA,0),ga=goalies.reduce((n,g)=>n+g.ga,0),sa=goalies.reduce((n,g)=>n+g.sa,0);
 let upper=Array.from(streaks.values()).filter(x=>x.maxStreak>=28).sort((a,b)=>b.maxStreak-a.maxStreak||b.ovr-a.ovr);
 let tx=(s.transactions||[]).slice(txStart),cpuTx=tx.filter(t=>t.from!==s.club&&t.to!==s.club),types=cpuTx.reduce((n,x)=>(n[x.type]=(n[x.type]||0)+1,n),{});
 let ageGroups=Object.fromEntries(['under23','23to26','27to31','32plus'].map(k=>[k,0]));for(let p of players)ageGroups[p.age<23?'under23':p.age<27?'23to26':p.age<32?'27to31':'32plus']++;
 let out={year:y,days,elapsedSeconds:r((ctx?.timeSeconds||0)+(performance.now()-start)/1000,1),games:games.length,scheduleGames:s.schedule.filter(g=>g.league==='PRO').length,completeTeams:teams.filter(t=>t.gp===s.leagues.PRO.games).length,nativeGamesByLeague:s.results.filter(g=>!g.playoff).reduce((n,g)=>(n[g.league]=(n[g.league]||0)+1,n),{}),...ledgers,teamGoalsPerGame:r(totalGoals/(games.length*2)),teamShotsPerGame:r(totalShots/(games.length*2)),savePct:r((1-ga/sa)*100,2),shotsSumMatches:players.reduce((n,p)=>n+p.shots,0)===totalShots,goalsSumMatches:players.reduce((n,p)=>n+p.g,0)===totalGoals,teamGFMin:Math.min(...teams.map(t=>t.hockeyGF??t.gf)),teamGFMax:Math.max(...teams.map(t=>t.hockeyGF??t.gf)),teamPtsMin:Math.min(...teams.map(t=>t.pts)),teamPtsMax:Math.max(...teams.map(t=>t.pts)),pointLeaders:players.slice().sort((a,b)=>b.pts-a.pts).slice(0,8),goalLeaders:players.slice().sort((a,b)=>b.g-a.g).slice(0,5),hundredPoint:players.filter(p=>p.pts>=100).length,sixtyGoal:players.filter(p=>p.g>=60).length,nhlSkaterAge:r(mean(players.map(p=>p.age)),2),ageGroups,ahl85Opening:startSnap.ahl85,ahl85End:finish.ahl85,ahlReady85End:finish.ahlReady85,ahl80End:finish.ahl80,ahl85Ever:streaks.size,ahl85Streak28Plus:upper.length,ahl85Streak84Plus:upper.filter(p=>p.maxStreak>=84).length,ahl85LongStreakDetails:upper,capPctOpening:startSnap.capPct,capPctEnd:finish.capPct,under70PctEnd:finish.lessThan70Pct,over50End:finish.over50,invalidRosterEnd:finish.invalidRoster,overCapEnd:finish.overCap,tradeCount:s.tradeLog.length-tradeStart,waiverCount:(s.waivers?.length||0)-waiverStart,transactionTypes:types,teamStandings:teams,unassignedRightsCount:all.filter(p=>!p.retired&&!p.team&&p.rights&&p.freeStatus==='RIGHTS').length,unassignedRights80:all.filter(p=>!p.retired&&!p.team&&p.rights&&p.freeStatus==='RIGHTS'&&p.ovr>=80).length,assignedCollegeRightsCount:all.filter(p=>!p.retired&&p.rights&&s.teams[p.team]?.league==='COL'&&!E.underContract(s,p)).length,eliteUnsigned:all.filter(p=>!p.retired&&!p.team&&p.ovr>=85&&p.freeStatus).map(p=>[p.name,p.ovr,p.freeStatus,p.rights]),generatedPopulation:all.length,currentContracts:all.filter(p=>E.underContract(s,p)).length};
 if(E.staffPayroll){let sum=k=>teams.reduce((n,t)=>n+(t[k]||0),0);out.specialTeams={games:sum('specialGames'),ppOpps:sum('ppOpps'),ppGoals:sum('ppGoals'),ppPct:r(100*sum('ppGoals')/Math.max(1,sum('ppOpps')),2),ppPerTeamGame:r(sum('ppOpps')/Math.max(1,sum('specialGames'))),pkPct:r(100*(1-sum('pkAllowed')/Math.max(1,sum('pkOpps'))),2),ppPkReconcile:sum('ppOpps')===sum('pkOpps')&&sum('ppGoals')===sum('pkAllowed'),ppPlayerReconcile:sum('ppGoals')===players.reduce((n,p)=>n+(p.ppg||0),0),pimReconcile:games.reduce((n,g)=>n+(g.penalties?.length||0)*2,0)===players.reduce((n,p)=>n+(p.pim||0),0)};out.staff=finish.staff;out.roles=finish.roles;}
 if(!E.simulatePlayoffs(s))throw Error('playoffs failed');out.champion=s.playoffs.champion;out.playoffsGames=s.results.filter(g=>g.playoff).length;out.championRosterSize=s.history.at(-1)?.championPlayerIds?.length||null;let exp=expiredBefore();audit.completed.push(out);saveStage('offseason',{expired:exp,initial:false,started:false});log('season-complete',{season:y,games:out.games,champion:out.champion,ahl85End:out.ahl85End,nearNhl85:out.ahlReady85End,ahl85Long:out.ahl85Streak28Plus,invalidRosterDays:out.rosterTeamDays,overCapDays:out.capTeamDays,under70Pct:out.under70PctEnd,leagueGoals:out.teamGoalsPerGame,leader:out.pointLeaders[0]?.name,points:out.pointLeaders[0]?.pts,elapsed:out.elapsedSeconds});
 offseason(exp);
}
try{
 if(stage){
  log('resume-stage',{kind:stage.kind,seed:s.seed});
  if(stage.kind==='regular')seasonRun(stage.context);
  else if(stage.kind==='offseason')offseason(stage.context.expired,stage.context.initial,stage.context.started);
  else throw Error('Unknown audit stage.');
 }else{
  let initial=capture(prior?'Resumed opening checkpoint':'Original starting snapshot');log('start',{seed:s.seed,initialAhl85:initial.ahl85,initialOver50:initial.over50,initialInvalidRoster:initial.invalidRoster,initialCapPct:initial.capPct,contracts:initial.teams.reduce((n,t)=>n+t.contracts,0)});
  if(s.phase==='resign'||s.phase==='draft-ready'||s.phase==='draft-choice'||s.phase==='draft'||s.phase==='free-agency')offseason([],true);
  else if(!ensureHuman())throw Error('Could not make human club legal at start: '+E.rosterStatus(s,s.club).issues.join('; '));
 }
 for(let i=audit.completed.length;i<+count;i++)seasonRun();
}catch(err){audit.failure={message:err.message,stack:err.stack,year:s.year,phase:s.phase,day:s.day};log('failure',audit.failure);process.exitCode=1;}finally{persist();log('finished',{completed:audit.completed.length,elapsedSeconds:audit.elapsedSeconds,sourceSaveUnchanged:audit.sourceSaveUnchanged});}
