/* Controlled postseason scoring and equal-payroll roster construction audit.
 * Usage: node tools/audit_playoff_balance.js synthetic SNAPSHOT INDEX [market]
 *        node tools/audit_playoff_balance.js run SNAPSHOT OUT COUNT baseline|candidate [WORLD_INDEX]
 * Baseline removes only the playoff chance mix change; production has no toggle.
 * Fresh NHL snapshots: node tools/audit_playoffs.js fresh SNAPSHOT INDEX
 * All games use the real engine and postseason bracket. Synthetic contracts
 * represent a controlled equal-payroll experiment, not free-agent market prices.
 */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),Module=require('node:module');
let enginePath=path.resolve(__dirname,'../src/engine.js'),source=fs.readFileSync(enginePath,'utf8'),marker='return {scouting:Scouting,';
assert(source.includes(marker));
const mode=process.argv[6]||'candidate';
if(mode==='baseline'){
 const token='const tighter=pro&&playoff&&!pp&&!short&&!empty;';
 assert(source.includes(token));
 source=source.replace(token,'const tighter=false;');
}
const mod=new Module(enginePath,module);mod.filename=enginePath;mod.paths=Module._nodeModulePaths(path.dirname(enginePath));mod._compile(source.replace(marker,'return {auditGame:recordGame,auditRsMap:rsMap,scouting:Scouting,'),enginePath);const E=mod.exports;
const sum=a=>a.reduce((n,x)=>n+x,0),mean=a=>sum(a)/Math.max(1,a.length),clamp=(n,l,h)=>Math.min(h,Math.max(l,n)),copy=structuredClone;
const kinds=['balanced','top-heavy','defense-goalie','physical'];
// Equal average deployed talent (1643 rating points, before goalie rounding).
// Scratch ratings are identical. Profile-specific attribute deviations sum to
// zero per skater; top-heavy moves OVR from bottom six to top six.
const shapes={
 balanced:{f:[86,84,81,78],d:[85,82,79],g:[86,78],attrs:{},coach:'balanced'},
 'top-heavy':{f:[92,88,77,72],d:[85,82,79],g:[86,78],attrs:{},coach:'possession'},
 'defense-goalie':{f:[84,82,80,77],d:[87,85,82],g:[89,77],attrs:{skating:-1,shooting:-2,passing:-2,defense:4,iq:1},coach:'structure'},
 physical:{f:[86,84,81,78],d:[85,82,79],g:[86,78],attrs:{skating:-2,shooting:-1,passing:-2,defense:1,physical:7,iq:-1,discipline:-2},coach:'pressure'}
};
const attrs=['skating','shooting','passing','defense','physical','iq','discipline'];
function synthetic(out,index,market=false){
 const seed=9187711+index*13619,s=E.newGame(seed,'PRO-SJS','Controlled roster study');
 s.players={};s.schedule=s.schedule.filter(g=>g.league==='PRO');s.events=[];s.results=[];s.waivers=[];s.freeAgents=[];s.pickClaims=[];s.buyoutLedger=[];s.transactions=[];s.international=null;s.draftClass=[];s.staffPool={};delete s.scoringContext;
 const ids=s.leagues.PRO.teams,divs=[...new Set(ids.map(id=>s.teams[id].div))],profiles={};let counter=100000;
 for(const div of divs){
  const teams=ids.filter(id=>s.teams[id].div===div).sort();
  teams.forEach((id,j)=>{
   const k=kinds[(j+index+Math.floor(index/4)*Math.floor(j/4))%4],shape=market&&k==='top-heavy'?{...shapes[k],f:[90,84,75,72]}:shapes[k],t=s.teams[id],roster=[];
   profiles[id]=k; t.coach=78;t.staff={};t.chemistry={};t.specialTeams={pp:'balanced',pk:'balanced'};t.coaching={system:shape.coach,sinceSeason:s.year,reviewSeason:s.year,source:'audit'};
   delete t.lineup;delete t.goalieUsage;delete t.nextGoalie;
   t.goalieStrategy={regular:'auto',playoffs:'auto',rest:true};
   function add(pos,ovr,num){
    const idp='p'+(++counter),a=Object.fromEntries(attrs.map(x=>[x,clamp(ovr+(shape.attrs[x]||0),35,99)]));
    // Mild complementary line roles without changing rating/attribute budget.
    if(pos!=='G'&&pos!=='D'){const role=pos==='C'?'passing':pos==='LW'?'shooting':'defense';a[role]+=2;a.iq-=2;}
    if(pos==='D'){a[num%2?'defense':'passing']+=2;a.physical-=2;}
    const p={id:idp,name:'Controlled '+id+' '+pos+' '+num,pos,age:26,ovr,pot:ovr,attrs:a,team:id,rights:id,contract:{hit:1,years:3},morale:70,trust:70,fatigue:0,injury:0,retired:false,stats:{gp:0,g:0,a:0,pts:0,shots:0,pim:0,plus:0,toi:0,w:0,ga:0,sa:0,so:0},clubStats:{},leagueStats:{},history:[],events:[],usage:'Depth'};
    if(pos==='G')p.goalieAttrs=Object.fromEntries(Object.keys(E.GOALIE_ATTRIBUTES).map(x=>[x,ovr]));
    E.ensureOnIceAttributes(s,p);s.players[idp]=p;roster.push(p);
   }
   shape.f.forEach((r,i)=>['C','LW','RW'].forEach(pos=>add(pos,r,i)));
   shape.d.forEach((r,i)=>{add('D',r,i*2);add('D',r,i*2+1);});
   shape.g.forEach((r,i)=>add('G',r,i));add('C',72,4);add('D',72,6);
   // Fixed cap budget, normalized by modeled market asks. Exact cents and
   // minimum salary guaranteed; any difference assigned to star contract.
   const target=Math.round(s.salaryCap*.90*100),min=Math.ceil(E.leagueMinimum(s)*100),asks=roster.map(p=>Math.max(0,E.marketAsk(p,s)*100-min)),extra=target-min*roster.length,weights=sum(asks);
   for(let i=0;i<roster.length;i++)roster[i].contract.hit=(min+Math.floor(extra*asks[i]/weights))/100;
   const residual=target-Math.round(sum(roster.map(p=>p.contract.hit))*100);roster[0].contract.hit+=residual/100;
   assert(Math.abs(E.cap(s,id)-target/100)<.011,JSON.stringify(E.capBreakdown(s,id)));
  });
 }
 const rs=E.auditRsMap(s),pre=Object.fromEntries(ids.map(id=>{const r=rs[id],l=E.lineup(s,id,r),on=[...l.F,...l.D,...l.G].map(pid=>s.players[pid]);return [id,{profile:profiles[id],cap:E.cap(s,id),marketProxy:sum(r.map(p=>E.marketAsk(p,s))),ovr:mean(on.map(p=>p.ovr)),top6:mean(l.F.slice(0,6).map(pid=>s.players[pid].ovr)),bottom6:mean(l.F.slice(6).map(pid=>s.players[pid].ovr)),d:mean(l.D.map(pid=>s.players[pid].ovr)),g:E.goalieSkill(s.players[l.G[0]])}]}));
 let lastDay=0;
 for(const g of s.schedule.sort((a,b)=>a.day-b.day)){
  if(g.day!==lastDay){let gap=g.day-lastDay;for(const p of Object.values(s.players)){p.injury=Math.max(0,p.injury-gap);p.fatigue=Math.max(0,p.fatigue-3*gap);}lastDay=g.day;}
  s.day=g.day;E.auditGame(s,g,rs);s.results.length=0;
 }
 assert(ids.every(id=>s.teams[id].record.gp===84));
 s.phase='playoffs';s.day=E.regularEnd(s);s.schedule=[];s.events=[];
 fs.writeFileSync(out,JSON.stringify({s,profiles,pre,index,kind:market?'market':'synthetic'}));
 console.log('Synthetic season',index,'league leader',E.standings(s)[0].abbr,profiles[E.standings(s)[0].id]);
}
function trial(snapshot,index,world){
 const s=copy(snapshot.s);s.rng=(Math.imul(index+1,2654435761)^Math.imul(s.year,5737)^0x673ce119)>>>0||1;
 const ranks=E.standings(s),rank=Object.fromEntries(ranks.map((t,i)=>[t.id,i+1]));
 const qualified=new Set([...E.playoffQualifiers(s,'East'),...E.playoffQualifiers(s,'West')].map(t=>t.id));
 assert(E.simulatePlayoffs(s));assert(s.playoffs.rounds.flat().length===15);
 const teams={};
 for(const id of s.leagues.PRO.teams){
  const t=s.teams[id],r=t.playoffRecord;
  teams[id]={rank:rank[id],profile:snapshot.profiles?.[id]||null,pre:snapshot.pre?.[id]||null,reg:t.record,qualified:qualified.has(id),po:r||null,cup:s.playoffs.champion===id,rounds:s.playoffs.rounds.flat().filter(x=>x.winner===id).length};
 }
 const games=s.results.filter(g=>g.playoff);
 let totalSecs=0,totalGoals=0,totalShots=0,ot=0;
 for(let g of games){
  assert(!g.shootout);assert(g.hg===g.hockeyGoalsH&&g.ag===g.hockeyGoalsA);
  assert(g.shotsH>=g.hg&&g.shotsA>=g.ag);
  totalSecs+=g.duration;totalGoals+=g.hg+g.ag;totalShots+=g.shotsH+g.shotsA;ot+=Number(g.ot);
 }
 assert.equal(totalGoals,sum(Object.values(teams).map(t=>t.po?.hockeyGF||0)));
 assert.equal(totalShots,sum(Object.values(teams).map(t=>t.po?.sf||0)));
 return {kind:snapshot.kind||'fresh',world,seasonSeed:s.seed,index,mode,champion:s.playoffs.champion,games:games.length,totalSecs,totalGoals,totalShots,ot,teams};
}
if(process.argv[2]==='synthetic')synthetic(process.argv[3],+process.argv[4],process.argv[5]==='market');
else if(process.argv[2]==='run'){
 const snapshot=JSON.parse(fs.readFileSync(process.argv[3])),out=process.argv[4],count=+process.argv[5],world=+process.argv[7]||0;
 fs.writeFileSync(out,'');
 for(let j=0;j<count;j++){const index=j*8+world;fs.appendFileSync(out,JSON.stringify(trial(snapshot,index,world))+'\n');if((j+1)%8===0)console.log(mode,world,j+1,'/',count);}
}else throw Error('Invalid command');
