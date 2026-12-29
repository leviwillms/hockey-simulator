/* Rink Office managed-playoff calibration. No changes to the supplied save.
 * Usage: node tools/audit_playoffs.js prepare SAVE SNAPSHOTS.json
 *        node tools/audit_playoffs.js run SNAPSHOTS.json OUT.jsonl START COUNT [mode=baseline]
 * Historical snapshots use archived season-end OVR/age/club appearances and approximate
 * attributes from the retained player; actual historical tactics/contracts are not known.
 */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),Module=require('node:module');
const enginePath=path.resolve(__dirname,'../src/engine.js'),engineSource=fs.readFileSync(enginePath,'utf8'),marker='return {scouting:Scouting,';
assert(engineSource.includes(marker));const mod=new Module(enginePath,module);mod.filename=enginePath;mod.paths=Module._nodeModulePaths(path.dirname(enginePath));mod._compile(engineSource.replace(marker,'return {auditGame:recordGame,auditRsMap:rsMap,scouting:Scouting,'),enginePath);const E=mod.exports;
const clamp=(x,lo=35,hi=99)=>Math.max(lo,Math.min(hi,x)),mean=a=>a.length?a.reduce((n,x)=>n+x,0)/a.length:0;
const fresh=()=>({gp:0,g:0,a:0,pts:0,shots:0,pim:0,plus:0,toi:0,w:0,ga:0,sa:0,so:0});
const group=p=>p.pos==='G'?'G':p.pos==='D'?'D':'F';
const copy=x=>structuredClone(x);
function prep(input,out){
 const save=JSON.parse(fs.readFileSync(input)),snapshots=[];
 const ids=save.leagues.PRO.teams;
 for(const hist of save.history.slice(-8)){
  const year=hist.year,teams=Object.fromEntries(ids.map(id=>{
   const t=copy(save.teams[id]);t.record=copy(hist.standings.find(x=>x.id===id).record);
   delete t.playoffRecord;delete t.lineup;delete t.nextGoalie;delete t.goalieUsage;delete t.faceoffAssignments;t.chemistry={};delete t.coaching;
   // No historical lineup/coach history available. Balanced human tactics and best-fit CPU
   // systems (retained staff as a proxy) are initialized on the reconstructed roster.
   t.goalieStrategy={regular:'auto',playoffs:'auto',rest:true};t.picks=[];
   return [id,t];
  }));
  const s={version:save.version,seed:save.seed,rng:save.seed||1,nextPlayer:0,nextEvent:0,year,day:198,phase:'playoffs',salaryCap:(save.capHistory||[]).find(x=>x.year===year)?.cap||save.salaryCap,club:save.club,gm:'Audit',teams,players:{},leagues:{PRO:copy(save.leagues.PRO)},results:[],events:[],history:[],schedule:[],freeAgents:[],playoffs:null,waivers:[],pickClaims:[],buyoutLedger:[],transactions:[],nextTransaction:0,settings:{},lotteryHistory:{},draftHistory:{},staffPool:[],staffMarketYear:year};
  const pools=Object.fromEntries(ids.map(id=>[id,[]]));
  for(const p of Object.values(save.players)){
   const h=p.history?.find(x=>x.year===year);if(!h)continue;
   // A recorded playoff appearance is closest to the actual playoff roster.
   const po=Object.entries(h.playoffClubStats||{}).filter(([id,st])=>ids.includes(id)&&st.gp).sort((a,b)=>b[1].gp-a[1].gp);
   const reg=Object.entries(h.clubStats||{}).filter(([id,st])=>ids.includes(id)&&st.gp).sort((a,b)=>b[1].gp-a[1].gp);
   let id=po[0]?.[0]||(ids.includes(h.team)?h.team:reg[0]?.[0]);
   if(!id)continue;
   let r=h.clubStats?.[id]||(h.team===id?h.stats:null)||fresh(),pr=h.playoffClubStats?.[id]||(h.team===id?h.playoffStats:null)||fresh();
   let delta=h.ovr-p.ovr,attrs=Object.fromEntries(Object.entries(p.attrs||{}).map(([k,v])=>[k,k==='faceoffs'?clamp(Math.round(v+delta*.38)):clamp(Math.round(v+delta))]));
   const q={id:p.id,name:p.name,pos:p.pos,age:h.age,ovr:h.ovr,pot:Math.max(h.ovr,p.pot||h.ovr),attrs,team:id,rights:id,contract:{hit:1,years:1},morale:70,trust:70,fatigue:0,injury:0,retired:false,stats:copy(r),leagueStats:{},clubStats:{},playoffStats:fresh(),playoffClubStats:{},history:[],events:[],usage:'Depth',role:p.role,personality:p.personality,work:p.work,real:p.real,transcendent:p.transcendent,scoringProfile:p.scoringProfile,offenseProfile:p.offenseProfile,everNhlContract:true,preSimNhlGp:p.preSimNhlGp||0};
   if(p.goalieAttrs) q.goalieAttrs=Object.fromEntries(Object.entries(p.goalieAttrs).map(([k,v])=>[k,clamp(Math.round(v+delta))]));
   E.ensureOnIceAttributes(s,q);
   pools[id].push({q,reg:r.gp||0,po:pr.gp||0});
  }
  let fillers=0;
  for(const id of ids){
   const take=[],pool=pools[id];
   for(const [kind,minimum,desired] of [['F',12,13],['D',6,7],['G',2,2]]){
    const arr=pool.filter(x=>group(x.q)===kind).sort((a,b)=>Number(b.po>0)-Number(a.po>0)||b.po-a.po||b.reg-a.reg||b.q.ovr-a.q.ovr);
    take.push(...arr.slice(0,desired).map(x=>x.q));
    for(let i=arr.length;i<minimum;i++){
     let pos=kind==='F'?['C','LW','RW'][i%3]:kind,ovr=71+(kind==='G'?3:0),q={id:id+'-fill-'+kind+i,name:'Reconstruction replacement',pos,age:25,ovr,pot:ovr,attrs:Object.fromEntries(['skating','shooting','passing','defense','physical','iq','discipline'].map(k=>[k,ovr])),team:id,rights:id,contract:{hit:1,years:1},morale:70,trust:70,fatigue:0,injury:0,retired:false,stats:fresh(),clubStats:{},leagueStats:{},playoffStats:fresh(),playoffClubStats:{},history:[],events:[]};E.ensureOnIceAttributes(s,q);take.push(q);fillers++;
    }
   }
   for(const q of take)s.players[q.id]=q;
  }
  E.initCoaching(s);
  snapshots.push({year,actualChampion:hist.champion,fillers,s});
  console.log(year,'players',Object.keys(s.players).length,'fillers',fillers);
 }
 fs.writeFileSync(out,JSON.stringify(snapshots));
}

function freshSeason(out,index){
 const data={};for(const [k,f] of Object.entries({chlClubs:'official-chl-clubs',leagueDirectory:'other-league-directory',contractEvidence:'official-contract-evidence',rosters:'nhl-rosters',stats:'rating-seeds',legacy:'legacy-roster-facts'}))data[k]=require('../data/'+f+'.json');
 const seed=process.env.RINK_AUDIT_SEED?Number(process.env.RINK_AUDIT_SEED):8675309+index*11299;assert(Number.isSafeInteger(seed)&&seed>0);const s=E.newGame(seed,'PRO-SJS','Fresh controlled audit',data);
 s.players=Object.fromEntries(Object.entries(s.players).filter(([id,p])=>s.teams[p.team]?.league==='PRO'&&!p.retired));
 s.schedule=s.schedule.filter(g=>g.league==='PRO');s.events=[];s.results=[];s.waivers=[];s.freeAgents=[];s.pickClaims=[];s.buyoutLedger=[];s.transactions=[];s.international=null;
 const rs=E.auditRsMap(s);let lastDay=0;
 for(const g of s.schedule.sort((a,b)=>a.day-b.day)){
  if(g.day!==lastDay){let gap=g.day-lastDay;for(let p of Object.values(s.players)){p.injury=Math.max(0,(p.injury||0)-gap);p.fatigue=Math.max(0,(p.fatigue||0)-3*gap);}lastDay=g.day;}
  s.day=g.day;E.auditGame(s,g,rs);s.results.length=0;
 }
 assert(s.leagues.PRO.teams.every(id=>s.teams[id].record.gp===84));
 s.phase='playoffs';s.day=E.regularEnd(s);s.schedule=[];s.events=[];
 // Preserve actual opening fatigue/chemistry and season usage, but avoid save bloat.
 for(let t of Object.values(s.teams)){delete t.history;}
 for(let p of Object.values(s.players)){p.history=[];p.events=[];}
 fs.writeFileSync(out,JSON.stringify({year:s.year,actualChampion:null,fillers:0,s}));
 console.log('Fresh season',index,'leader',E.standings(s)[0].abbr,E.standings(s)[0].record.pts);
}

function features(s){
 const ranks=E.standings(s);
 return Object.fromEntries(ranks.map((t,i)=>{
  const roster=E.roster(s,t.id),l=E.lineup(s,t.id,roster),f=l.F.map(id=>s.players[id]).filter(Boolean),d=l.D.map(id=>s.players[id]).filter(Boolean),g=l.G.map(id=>s.players[id]).filter(Boolean);
  return [t.id,{rank:i+1,pts:t.record.pts,gd:t.record.gf-t.record.ga,gf:t.record.gf,ga:t.record.ga,regSV:t.record.goalieSA?1-t.record.goalieGA/t.record.goalieSA:null,pp:t.record.ppOpps?t.record.ppGoals/t.record.ppOpps:null,pk:t.record.pkOpps?1-t.record.pkAllowed/t.record.pkOpps:null,top6:mean(f.slice(0,6).map(p=>p.ovr)),bottom6:mean(f.slice(6,12).map(p=>p.ovr)),defense:mean(d.map(p=>p.ovr)),goalie:E.goalieSkill(g[0]),backup:E.goalieSkill(g[1]),defenseAttr:mean([...f,...d].map(p=>p.attrs.defense)),shooting:mean(f.map(p=>p.attrs.shooting)),passing:mean([...f,...d].map(p=>p.attrs.passing)),system:t.coaching?.system}];
 }));
}
function trial(snap,i,mode){
 const s=copy(snap.s),seed=(Math.imul(i+1,2654435761)^Math.imul(s.year,5737)^0x673ce119)>>>0||1;if(process.env.RINK_AUDIT_RESAMPLE_FORM==='1')s.seed=seed; // sensitivity only; normally keep franchise/season form fixed
 s.rng=seed;
 const t=s.teams[s.club];
 if(mode==='managed'){
  // Test a real management choice, not a change to underlying scoring.
  t.goalieStrategy={regular:'auto',playoffs:'performance',rest:true};
  E.setCoachingSystem(s,s.club,'possession');
 }
 if(mode==='possession')assert(E.setCoachingSystem(s,s.club,'possession'));
 if(mode==='performance')t.goalieStrategy={regular:'auto',playoffs:'performance',rest:true};
 if(mode==='starter')t.goalieStrategy={regular:'auto',playoffs:'custom',playoffShare:.90,rest:true};
 const pre=features(s),qualified=new Set([...E.playoffQualifiers(s,'East'),...E.playoffQualifiers(s,'West')].map(t=>t.id));
 assert(E.simulatePlayoffs(s));assert(s.playoffs.rounds.flat().length===15);
 const teams=Object.fromEntries([...qualified].map(id=>{
  const r=s.teams[id].playoffRecord;
  const series=s.playoffs.rounds.flat().filter(x=>x.a===id||x.b===id);
  const goalie=(s.teams[id].goalieUsage?.playoffs||[]);
  return [id,{...pre[id],r,rounds:series.filter(x=>x.winner===id).length,cup:s.playoffs.champion===id,starts:goalie.length,primaryStarts:goalie.filter(g=>g.starter===g.primary).length}];
 }));
 return {year:s.year,cohort:snap.s.seed,index:i,seed,mode,resampledForm:process.env.RINK_AUDIT_RESAMPLE_FORM==='1',champion:s.playoffs.champion,actualChampion:snap.actualChampion,games:s.playoffs.rounds.flat().reduce((n,x)=>n+x.games.length,0),teams};
}
if(process.argv[2]==='prepare')prep(process.argv[3],process.argv[4]);
else if(process.argv[2]==='fresh')freshSeason(process.argv[3],+process.argv[4]);
else if(process.argv[2]==='run'){
 const snaps=JSON.parse(fs.readFileSync(process.argv[3])),out=process.argv[4],start=+process.argv[5],count=+process.argv[6],mode=process.argv[7]||'baseline';
 fs.writeFileSync(out,'');
 for(let i=start;i<start+count;i++){
  const r=trial(snaps[i%snaps.length],i,mode);fs.appendFileSync(out,JSON.stringify(r)+'\n');
  if((i-start+1)%8===0)console.log(mode,i-start+1,'/',count);
 }
}
