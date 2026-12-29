/* Controlled, paired regular-season + playoffs experiment, not a GM market simulation.
 * Instrument the original engine to expose its private game function in THIS
 * process only. No changes to production game mechanics or player files.
 * Usage: node tools/audit_matched_budget.js OUT.json [seedCount=10]
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const enginePath=path.resolve(__dirname,'../src/engine.js'),source=fs.readFileSync(enginePath,'utf8');
const marker='return {scouting:Scouting,international:International,';
assert(source.includes(marker));
const m=new Module(enginePath,module);m.filename=enginePath;m.paths=Module._nodeModulePaths(path.dirname(enginePath));m._compile(source.replace(marker,'return {auditGame:recordGame,auditRsMap:rsMap,auditRecord:record,auditStats:stats,scouting:Scouting,international:International,'),enginePath);
const E=m.exports;
const data={};for(const [k,f] of Object.entries({chlClubs:'official-chl-clubs',leagueDirectory:'other-league-directory',contractEvidence:'official-contract-evidence',rosters:'nhl-rosters',stats:'rating-seeds',legacy:'legacy-roster-facts'}))data[k]=require('../data/'+f+'.json');
const outfile=process.argv[2]||'/tmp/rink-matched-budget.json',seedCount=Number(process.argv[3])||10,seedOffset=Math.max(0,Number(process.argv[4])||0);
const seedList=Array.from({length:seedCount},(_,i)=>20261225+(i+seedOffset)*7927);
const budgets=[.85,.97],pos=['C','LW','RW','C','LW','RW','C','LW','RW','C','LW','RW','C','D','D','D','D','D','D','D','G','G'];
// Shares include depth players and are set before experimentation. Avoid
// extrapolating ratings above the salary curve's flat maximum.
const balancedF=[1.45,1.4,1.35,1.15,1.1,1.05,.8,.75,.7,.5,.45,.4,.3],balancedD=[1.4,1.35,1.1,1.05,.75,.7,.3],balancedG=[1.6,.65];
const patterns={
 balanced:{shares:[.57,.33,.10],F:balancedF,D:balancedD,G:balancedG},
 forwards:{shares:[.66,.26,.08],F:[2.3,2.15,2,1.1,1,.95,.65,.6,.55,.4,.35,.3,.22],D:balancedD,G:balancedG},
 defense:{shares:[.48,.42,.10],F:balancedF,D:[1.9,1.8,1.3,1.2,.7,.6,.3],G:balancedG},
 goaltending:{shares:[.54,.29,.17],F:balancedF,D:balancedD,G:[3.55,.75]},
 youth10:{shares:[.57,.33,.10],F:balancedF,D:balancedD,G:balancedG,discount:.90},
 youth20:{shares:[.57,.33,.10],F:balancedF,D:balancedD,G:balancedG,discount:.80}};
const round=(n,d=3)=>Math.round(n*10**d)/10**d,mean=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function hash(seed,key){let h=seed>>>0;for(let c of key){h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;}return h||1;}
function ratings(s,cost,age,discount){let r=Array.from({length:32},(_,i)=>68+i).map(ovr=>({ovr,ask:Math.max(E.leagueMinimum(s),E.marketAsk({ovr,age,trust:70,request:false},s))*discount}));return r.sort((a,b)=>Math.abs(a.ask-cost)-Math.abs(b.ask-cost)||a.ovr-b.ovr)[0].ovr;}
function rosterFor(s,style,budget){
 const floor=E.leagueMinimum(s),policy=patterns[style],cents=Math.round(budget*1000),min=Math.ceil(floor*1000);
 function allocate(total,weights){const sum=weights.reduce((a,b)=>a+b,0),base=weights.map(w=>min+Math.floor((total-min*weights.length)*w/sum));assert(total>=min*weights.length);for(let i=0,n=total-base.reduce((a,b)=>a+b,0);i<n;i++)base[i%base.length]++;return base;}
 const groupCents=policy.shares.map(x=>Math.floor(cents*x));groupCents[2]+=cents-groupCents.reduce((a,b)=>a+b,0);
 const hits=[...allocate(groupCents[0],policy.F),...allocate(groupCents[1],policy.D),...allocate(groupCents[2],policy.G)];
 const age=policy.discount?23:27,discount=policy.discount||1;
 return pos.map((position,i)=>{
  const hit=hits[i]/1000,ovr=ratings(s,hit,age,discount),id='audit-'+s.club+'-'+i;
  const attr=(offset)=>Math.max(40,Math.min(99,ovr+offset));
  const attrs={skating:attr(1),shooting:attr(position==='D'?-5:position==='G'?-10:1),passing:attr(position==='G'?-8:0),defense:attr(position==='D'?3:position==='G'?0:-2),physical:attr(0),iq:attr(1),discipline:attr(0)};
  return {id,name:'Audit '+position+' '+(i+1),pos:position,age,ovr,pot:ovr,attrs,team:s.club,rights:s.club,contract:{hit,years:3,type:'one-way'},morale:70,trust:70,fatigue:0,injury:0,stats:E.auditStats(),leagueStats:{},clubStats:{},playoffStats:E.auditStats(),playoffClubStats:{},history:[],retired:false,usage:'Depth'};
 });
}
function freeze(players){for(let p of players){p.injury=0;p.fatigue=0;p.morale=70;}}
function trim(s){s.players=Object.fromEntries(Object.values(s.players).filter(p=>!p.retired&&s.teams[p.team]?.league==='PRO').map(p=>[p.id,p]));s.schedule=s.schedule.filter(g=>g.league==='PRO');s.results=[];s.history=[];s.events=[];s.waivers=[];s.buyoutLedger=[];s.freeAgents=[];s.pickClaims=[];s.offerSheets=[];s.arbitrations=[];s.scouting={};s.international={};delete s.scoringContext;return s;}
function branch(base,style,budget){
 const s=structuredClone(base);for(let p of Object.values(s.players))if(p.team===s.club)delete s.players[p.id];
 const roster=rosterFor(s,style,budget);for(let p of roster)s.players[p.id]=p;
 assert.equal(roster.length,22);assert.equal(round(E.cap(s,s.club)),round(budget));assert.deepEqual(E.rosterStatus(s,s.club).issues,[]);assert(roster.every(p=>p.contract.hit>=E.leagueMinimum(s)&&p.contract.hit<=E.contractMaximum(s,p)));
 const rs=E.auditRsMap(s);freeze(Object.values(s.players));
 // Common starting seed for each fixture; variable shot sequences then diverge legitimately.
 for(let g of s.schedule){s.day=g.day;s.rng=hash(s.seed,'fixture:'+g.id);freeze(rs[g.home]);freeze(rs[g.away]);E.auditGame(s,g,rs);s.results.length=0;}
 const team=s.teams[s.club],r=structuredClone(team.record),rank=E.standings(s).findIndex(x=>x.id===s.club)+1;
 assert.equal(r.gp,84);assert.equal(r.gf,r.hockeyGF+r.shootoutWins);assert.equal(r.ga,r.hockeyGA+r.shootoutLosses);assert.equal(r.sa,r.goalieSA+r.enAgainst);
 const qualified=E.playoffQualifiers(s,team.conf).some(t=>t.id===s.club);s.phase='playoffs';s.day=E.regularEnd(s);s.rng=hash(s.seed,'playoffs');freeze(Object.values(s.players));
 assert(E.simulatePlayoffs(s));const rounds=s.playoffs.rounds.filter(x=>x.some(z=>z.winner===s.club)).length;
 const groups=Object.fromEntries(['F','D','G'].map(g=>{let a=roster.filter(p=>(['D','G'].includes(p.pos)?p.pos:'F')===g);return [g,{cap:round(a.reduce((n,p)=>n+p.contract.hit,0)),ovr:round(mean(a.map(p=>p.ovr)),2),top:Math.max(...a.map(p=>p.ovr)),ratings:a.map(p=>p.ovr),hits:a.map(p=>p.contract.hit)}];}));
 return {seed:s.seed,club:s.club,budget:round(budget),style,groups,points:r.pts,wins:r.w,rank,gf:r.hockeyGF,ga:r.hockeyGA,gd:r.gf-r.ga,shots:r.sf,shotsAgainst:r.sa,sv:round(100*(1-r.goalieGA/r.goalieSA)),qualified,rounds,cup:s.playoffs.champion===s.club,champion:s.playoffs.champion,pointsPerMillion:round(r.pts/budget)};
}
const report={method:'Actual engine recordGame and simulatePlayoffs. Controlled NHL-only one-season branches; 22 signed players, exact payroll, identical opponents and schedule within seed, common per-fixture RNG, healthy/no fatigue/neutral morale, no trades, no development, no GM market or injuries. Youth assumes 10% or 20% discount versus age-specific market asks, illustrative not guaranteed. OVRs closest to real modeled asking salary; ties choose the lower OVR (salary plateaus never imply a 99). Group shares set before experiment. Positional attributes deterministic and equal across matching positions. No hidden winning bonus.',engineSha256:sha(source),seeds:seedList,budgetFractions:budgets,styles:Object.keys(patterns),strategies:patterns,trials:[],reproducible:null};
function persist(){fs.writeFileSync(outfile+'.tmp',JSON.stringify(report,null,2));fs.renameSync(outfile+'.tmp',outfile);}
for(let i=0;i<seedList.length;i++){
 const seed=seedList[i],club=['PRO-SJS','PRO-TOR','PRO-DET','PRO-COL','PRO-MTL','PRO-DAL'][(i+seedOffset)%6],base=trim(E.newGame(seed,club,'Controlled experiment',data));
 for(let fraction of budgets){const budget=round(base.salaryCap*fraction);for(let style of Object.keys(patterns)){const start=Date.now(),row=branch(base,style,budget);report.trials.push(row);console.log(JSON.stringify({seed,club,budget,style,points:row.points,gd:row.gd,cup:row.cup,seconds:(Date.now()-start)/1000}));if(i===0&&fraction===budgets[0]&&style==='balanced'){const second=branch(base,style,budget);assert.deepEqual(second,row);report.reproducible=true;}persist();}}
}
report.complete=true;persist();
