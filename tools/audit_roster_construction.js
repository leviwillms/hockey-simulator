/* Phase 3L: observe same-budget roster quality, goal concentration, cap shares,
 * qualification and tournament variance. No archetype or standings modifiers.
 * node tools/audit_roster_construction.js run SNAPSHOT OUT WORLD COUNT
 * node tools/audit_roster_construction.js construct SNAPSHOT WORLD
 * Natural snapshots: tools/audit_playoffs.js fresh SNAPSHOT WORLD
 */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),Module=require('node:module');
const enginePath=path.resolve(__dirname,'../src/engine.js'),source=fs.readFileSync(enginePath,'utf8'),marker='return {scouting:Scouting,';
assert(source.includes(marker));const mod=new Module(enginePath,module);mod.filename=enginePath;mod.paths=Module._nodeModulePaths(path.dirname(enginePath));
mod._compile(source.replace(marker,'return {auditGame:recordGame,auditRsMap:rsMap,scouting:Scouting,'),enginePath);
const E=mod.exports, sum=a=>a.reduce((x,y)=>x+y,0), avg=a=>a.length?sum(a)/a.length:null;
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),attrs=['skating','shooting','passing','defense','physical','iq','discipline'];
const shapes={
 'star-depth':{f:[87,93,89,83,87,84,81,83,81,78,79,78],d:[92,86,84,83,79,80],g:[87,80]},
 'top-heavy':{f:[92,95,91,81,88,83,75,76,75,71,72,71],d:[86,84,81,80,76,75],g:[86,78]},
 'balanced':{f:[85,86,85,84,85,84,82,83,82,80,81,80],d:[85,85,83,83,81,81],g:[85,81]},
 'defense-goalie':{f:[85,86,84,82,83,82,80,81,80,77,78,77],d:[91,88,86,84,83,81],g:[91,80]}
};
const keys=Object.keys(shapes);
function sorted(a,fn){return [...a].sort((x,y)=>fn(y)-fn(x));}
function construct(out,world){
 const s=E.newGame(4219317+world*13291,'PRO-SJS','Roster construction study');
 s.players={};s.schedule=s.schedule.filter(g=>g.league==='PRO');s.events=[];s.results=[];s.waivers=[];s.freeAgents=[];s.pickClaims=[];s.buyoutLedger=[];s.transactions=[];s.international=null;s.draftClass=[];s.staffPool={};delete s.scoringContext;
 const ids=s.leagues.PRO.teams,profiles={},divs=[...new Set(ids.map(id=>s.teams[id].div))];let counter=100000;
 // A common market quote and payroll for all 22-man teams. Prices are modeled,
 // not actual historical free-agent prices. Match rating profiles to $108m ±$0.25m
 // by smallest relative departures from a uniform translation of original OVR.
 const targetMarket=s.salaryCap*108/104,targetPayroll=Math.round(s.salaryCap*.93*100),min=Math.ceil(E.leagueMinimum(s)*100);
 for(const div of divs){ids.filter(id=>s.teams[id].div===div).sort().forEach((id,j)=>{
  const k=keys[(j+world+Math.floor(world/4)*Math.floor(j/4))%4],t=s.teams[id],shape=shapes[k],target=[...shape.f,...shape.d,...shape.g,73,73];
  const pos=[...Array.from({length:12},(_,i)=>['LW','C','RW'][i%3]),...Array(6).fill('D'),'G','G','C','D'];
  const prices=v=>v.map((ovr,i)=>E.marketAsk({ovr,age:26,pos:pos[i]},s));
  let ratings=target.slice();
  // Adjust all positions together first; then integer OVR small changes on the
  // closest-to-shape player. Keep the top/bottom identity, no prices fabricated.
  let offsets=Array.from({length:17},(_,i)=>i-8).map(d=>target.map(v=>clamp(v+d,68,98)));
  ratings=offsets.sort((a,b)=>Math.abs(sum(prices(a))-targetMarket)-Math.abs(sum(prices(b))-targetMarket))[0];
  let idealDelta=avg(ratings.map((v,i)=>v-target[i]));
  for(let n=0;n<100&&Math.abs(sum(prices(ratings))-targetMarket)>.25;n++){
   let current=sum(prices(ratings)),step=current<targetMarket?1:-1;
   const candidates=ratings.map((v,i)=>{let next=ratings.slice();next[i]=clamp(v+step,68,98);return {next,i,error:Math.abs(sum(prices(next))-targetMarket),deviation:Math.abs(next[i]-target[i]-idealDelta)};}).filter(c=>c.error<Math.abs(current-targetMarket)-1e-6).sort((a,b)=>a.deviation-b.deviation||a.error-b.error||a.i-b.i);
   if(!candidates.length)break;ratings=candidates[0].next;
  }
  assert(Math.abs(sum(prices(ratings))-targetMarket)<=.25,JSON.stringify({k,quote:sum(prices(ratings)),targetMarket}));
  profiles[id]=k;t.coach=78;t.staff={};t.chemistry={};t.specialTeams={pp:'balanced',pk:'balanced'};t.coaching={system:'balanced',sinceSeason:s.year,reviewSeason:s.year,source:'audit'};delete t.lineup;delete t.goalieUsage;delete t.nextGoalie;t.goalieStrategy={regular:'auto',playoffs:'auto',rest:true};
  const roster=ratings.map((ovr,i)=>{
   const position=pos[i],pid='p'+(++counter),a=Object.fromEntries(attrs.map(x=>[x,ovr]));
   // Modest standardized positional specialization, identical across profiles.
   if(position==='C'){a.passing+=2;a.physical-=2;}else if(position==='LW'){a.shooting+=2;a.iq-=2;}else if(position==='RW'){a.defense+=2;a.physical-=2;}else if(position==='D'){a[i%2?'defense':'passing']+=2;a.physical-=2;}
   const p={id:pid,name:'Study '+id+' '+position+' '+i,pos:position,age:26,ovr,pot:ovr,attrs:a,team:id,rights:id,contract:{hit:1,years:3},morale:70,trust:70,fatigue:0,injury:0,retired:false,stats:{gp:0,g:0,a:0,pts:0,shots:0,pim:0,plus:0,toi:0,w:0,ga:0,sa:0,so:0},clubStats:{},leagueStats:{},history:[],events:[],usage:'Depth'};
   if(position==='G')p.goalieAttrs=Object.fromEntries(Object.keys(E.GOALIE_ATTRIBUTES).map(x=>[x,ovr]));E.ensureOnIceAttributes(s,p);s.players[pid]=p;return p;
  });
  let asks=roster.map(p=>Math.max(0,E.marketAsk(p,s)*100-min)),extra=targetPayroll-min*roster.length,den=sum(asks);
  roster.forEach((p,i)=>p.contract.hit=(min+Math.floor(extra*asks[i]/den))/100);
  roster[0].contract.hit+=(targetPayroll-Math.round(sum(roster.map(p=>p.contract.hit))*100))/100;
  assert(Math.abs(E.cap(s,id)-targetPayroll/100)<.011);
  assert(roster.every(p=>p.contract.hit<=E.contractMaximum(s)+.01&&p.contract.hit>=min/100-1e-7));
 });}
 const rs=E.auditRsMap(s);let lastDay=0;
 for(const g of s.schedule.sort((a,b)=>a.day-b.day)){
  if(g.day!==lastDay){let gap=g.day-lastDay;for(const p of Object.values(s.players)){p.injury=Math.max(0,(p.injury||0)-gap);p.fatigue=Math.max(0,(p.fatigue||0)-gap*3);}lastDay=g.day;}
  s.day=g.day;E.auditGame(s,g,rs);s.results.length=0;
 }
 assert(ids.every(id=>s.teams[id].record.gp===84));s.phase='playoffs';s.day=E.regularEnd(s);s.schedule=[];s.events=[];
 fs.writeFileSync(out,JSON.stringify({s,profiles,kind:'constructed',world}));console.log('Built controlled world',world);
}
function features(s,id){
 const roster=E.roster(s,id),l=E.lineup(s,id,roster.map(p=>({...p,injury:0}))),f=l.F.map(pid=>s.players[pid]).filter(Boolean),d=l.D.map(pid=>s.players[pid]).filter(Boolean),g=l.G.map(pid=>s.players[pid]).filter(Boolean);
 const rated=[...f,...d,...g],pay=p=>p.contract?.hit?E.ownerHit(p):0,market=sum(roster.map(p=>E.marketAsk(p,s)));
 const n=(a,k)=>sum(sorted(a,pay).slice(0,k).map(pay))/s.salaryCap;
 const goals=sorted(roster,p=>p.clubStats?.[id]?.g||0).map(p=>p.clubStats?.[id]?.g||0);
 const r=s.teams[id].record,total=r.hockeyGF;
 assert.equal(sum(goals),total,'regular club goals must reconcile '+id);
 return {rank:E.standings(s).findIndex(t=>t.id===id)+1,points:r.pts,gf:total,ga:r.hockeyGA,goalsPerGame:total/r.gp,goalShare3:sum(goals.slice(0,3))/total,goalShare6:sum(goals.slice(0,6))/total,top3Cap:n(roster,3),top5Cap:n(roster,5),top6Fcap:sum(f.slice(0,6).map(pay))/s.salaryCap,middle6Cap:sum(f.slice(3,9).map(pay))/s.salaryCap,bottom6Cap:sum(f.slice(6,12).map(pay))/s.salaryCap,dCap:sum(d.map(pay))/s.salaryCap,gCap:sum(g.map(pay))/s.salaryCap,cap:E.cap(s,id)/s.salaryCap,activePay:sum(roster.map(pay))/s.salaryCap,market:market/s.salaryCap,ovr:avg(rated.map(p=>p.ovr)),firstLine:avg(f.slice(0,3).map(p=>p.ovr)),top6:avg(f.slice(0,6).map(p=>p.ovr)),bottom6:avg(f.slice(6).map(p=>p.ovr)),d1:d.length?Math.max(...d.map(p=>p.ovr)):null,d:avg(d.map(p=>p.ovr)),g1:g[0]?E.goalieSkill(g[0]):null,elite:rated.filter(p=>p.ovr>=88).length,eligibleSkaters:f.length+d.length,healthyLineupCount:[...E.lineup(s,id,roster).F,...E.lineup(s,id,roster).D].filter(Boolean).length,regularSV:r.goalieSA?1-r.goalieGA/r.goalieSA:null};
}
function run(input,out,world,count){
 const snap=JSON.parse(fs.readFileSync(input)),base=snap.s,qual=new Set([...E.playoffQualifiers(base,'East'),...E.playoffQualifiers(base,'West')].map(t=>t.id));
 const teams=Object.fromEntries(base.leagues.PRO.teams.map(id=>[id,{...features(base,id),qualified:qual.has(id),profile:snap.profiles?.[id]||null}]));
 assert.equal(qual.size,16);const kind=snap.kind||'natural';
 fs.writeFileSync(out,JSON.stringify({type:'world',kind,world,seed:base.seed,teams})+'\n');
 for(let i=0;i<count;i++){
  const s=structuredClone(base);s.rng=(Math.imul(i+1,2654435761)^Math.imul(world+1,0x6d2b79f5)^0xa6f1e9c3)>>>0||1;
  assert(E.simulatePlayoffs(s));const series=s.playoffs.rounds.flat();assert.equal(series.length,15);
  const games=s.results.filter(g=>g.playoff);assert(games.every(g=>!g.shootout&&g.hg===g.hockeyGoalsH&&g.ag===g.hockeyGoalsA&&g.shotsH>=g.hg&&g.shotsA>=g.ag));
  const wins=Object.fromEntries([...qual].map(id=>[id,series.filter(a=>a.winner===id).length]));
  const goals=sum(games.map(g=>g.hg+g.ag)),shots=sum(games.map(g=>g.shotsH+g.shotsA));
  assert.equal(goals,sum([...qual].map(id=>s.teams[id].playoffRecord.hockeyGF)));
  assert.equal(shots,sum([...qual].map(id=>s.teams[id].playoffRecord.sf)));
  assert.equal(wins[s.playoffs.champion],4);assert.equal(sum(Object.values(wins)),15);
  fs.appendFileSync(out,JSON.stringify({type:'trial',kind,world,i,champion:s.playoffs.champion,wins,games:games.length,goals,shots})+'\n');
 }
 console.log(kind,world,count,'playoff replays finished');
}
if(require.main===module){
 const [op,input,outOrWorld,world,count]=process.argv.slice(2);
 if(op==='construct')construct(input,+outOrWorld);
 else if(op==='run')run(input,outOrWorld,+world,+count);
 else throw Error('usage: construct SNAPSHOT WORLD | run SNAPSHOT OUT WORLD COUNT');
}
module.exports={features,construct,run};
