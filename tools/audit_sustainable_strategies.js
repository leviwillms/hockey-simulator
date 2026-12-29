/* Multi-season controlled roster-building experiment using production games, playoffs,
 * contract negotiation, ELC quotes, attributes, career progression and legal cap.
 * No unrestricted talent discount. A shared synthetic market and fixed neutral
 * draft positions are intentionally NOT the full CPU trade/recruitment simulation.
 * node tools/audit_sustainable_strategies.js OUT.json [seeds=4] [years=4]
 */
'use strict';
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const f=path.resolve(__dirname,'../src/engine.js'),source=fs.readFileSync(f,'utf8'),mark='return {scouting:Scouting,international:International,';
assert(source.includes(mark));let m=new Module(f,module);m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f));m._compile(source.replace(mark,'return {auditGame:recordGame,auditRs:rsMap,auditStats:stats,auditRecord:record,auditMake:makePlayer,auditPosition:intakePosition,auditRandom:random,auditExpire:expireContract,auditMarket:refreshMarket,scouting:Scouting,international:International,'),f);const E=m.exports;
const data={};for(const [k,file] of Object.entries({chlClubs:'official-chl-clubs',leagueDirectory:'other-league-directory',contractEvidence:'official-contract-evidence',rosters:'nhl-rosters',stats:'rating-seeds',legacy:'legacy-roster-facts'}))data[k]=require('../data/'+file+'.json');
const [out='/tmp/strategies.json',seedCount='4',years='4']=process.argv.slice(2),groups=['F','D','G'],positions=['C','LW','RW','D','G'],target={C:5,LW:4,RW:4,D:7,G:2},group=p=>p.pos==='G'?'G':p.pos==='D'?'D':'F',posGroup=pos=>group({pos});
const round=(n,d=2)=>Math.round(n*10**d)/10**d,avg=a=>a.reduce((n,x)=>n+x,0)/Math.max(1,a.length);
const hash=(seed,k)=>{let h=seed>>>0;for(let c of String(k))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h||1;};
const styles={
 depth:{share:[.57,.32,.11],weights:{C:[1.5,1.25,1,.8,.65],LW:[1.45,1.15,.9,.7],RW:[1.45,1.15,.9,.7],D:[1.45,1.3,1.2,1,.85,.7,.5],G:[1.6,.8]}},
 centers:{share:[.65,.27,.08],weights:{C:[4.2,2,.8,.55,.4],LW:[1.7,1.1,.7,.45],RW:[1.7,1.1,.7,.45],D:[1.55,1.35,1.1,1,.7,.5,.4],G:[1.6,.65]}},
 defenseGoalie:{share:[.46,.37,.17],weights:{C:[1.6,1.25,1,.7,.5],LW:[1.5,1.1,.8,.5],RW:[1.5,1.1,.8,.5],D:[2.8,2.2,1.3,.95,.7,.5,.4],G:[3.1,.65]}},
 value:{share:[.57,.31,.12],weights:null},
 homegrown:{share:[.57,.31,.12],weights:null},
 window:{share:[.61,.29,.10],weights:{C:[2.5,1.5,1,.65,.4],LW:[2,1.3,.8,.5],RW:[2,1.3,.8,.5],D:[2,1.6,1.2,.9,.65,.5,.4],G:[2,.7]}}
};
styles.value.weights=styles.depth.weights;styles.homegrown.weights=styles.depth.weights;
function statReset(p){p.stats=E.auditStats();p.leagueStats={};p.clubStats={};p.playoffStats=E.auditStats();p.playoffClubStats={};p.injury=0;p.fatigue=0;p.morale=70;delete p.deployment;}
function freeze(players){for(let p of players){p.morale=70;p.injury=0;p.fatigue=0;}}
function trim(s){s.players=Object.fromEntries(Object.values(s.players).filter(p=>s.teams[p.team]?.league==='PRO'&&!p.retired).map(p=>[p.id,p]));s.schedule=s.schedule.filter(g=>g.league==='PRO');s.results=[];s.history=[];s.events=[];s.waivers=[];s.buyoutLedger=[];s.freeAgents=[];s.pickClaims=[];s.offerSheets=[];s.arbitrations=[];s.transactions=[];s.scouting={};s.international={};delete s.scoringContext;return s;}
const teamForDraft={id:'AUD-J',league:'OHL',coach:80,facilities:80};
function genState(base,year,id){return {year,phase:'regular',seed:base.seed,rng:hash(base.seed,id+':'+year),nextPlayer:100000+id*10000,teams:{'AUD-J':teamForDraft},leagues:{OHL:{games:60}},players:{}};}
function draftClass(base,year,i,age){
 let s=genState(base,year,20+i),picks=[12,44,76,108,140,172,204],all=[];
 for(let j=0;j<270;j++){let pos=E.auditPosition(s),ovr=50+Math.floor(E.auditRandom(s)*23),p=E.auditMake(s,teamForDraft,pos,18,ovr,90,true);all.push(p);}
 all.sort((a,b)=>E.scouting.cpuScore(s,b,base.club)-E.scouting.cpuScore(s,a,base.club)||a.id.localeCompare(b.id));
 return picks.map((pick,idx)=>{let p=all[pick-1];p.rights=base.club;p.drafted={year,age:18,round:idx+1,overall:pick,team:base.club};p.contract={hit:0,years:0};p.auditDrafted=true;E.ensureDevelopment(s,p);
  for(let a=18;a<age;a++){s.year=year+a-18;p.stats={gp:p.pos==='G'?36:60,toi:900,pts:36,sa:1100,ga:110};E.advanceDevelopment(s,p,{});}
  statReset(p);return p;});
}
function pool(base,year,idx){
 let s=genState(base,year,5+idx),out=[];
 for(let pos of positions)for(let ovr=68;ovr<=96;ovr++)for(let j=0;j<2;j++){
  let age=25+Math.floor(E.auditRandom(s)*10),p=E.auditMake(s,{id:null,league:'PRO'},pos,age,ovr,ovr,true);
  p.team=null;p.rights=null;p.freeStatus='UFA';p.everNhlContract=true;p.contract={hit:0,years:0};p.auditExternal=true;statReset(p);out.push(p);
 }
 return out;
}
function background(base,year){
 let s=structuredClone(base);s.year=year;s.salaryCap=year===2026?104:year===2027?113.5:round(113.5*1.04**(year-2027),1);s.capHistory=[{year,cap:s.salaryCap}];s.phase='regular';s.day=0;
 for(let t of Object.values(s.teams)){t.record=E.auditRecord();t.playoffRecord=E.auditRecord();delete t.lineChemistry;delete t.lineup;}
 for(let p of Object.values(s.players))statReset(p);
 const rs=E.auditRs(s);
 for(let g of s.schedule){g.played=false;if(g.home===s.club||g.away===s.club)continue;s.day=g.day;s.rng=hash(s.seed,year+':fixture:'+g.id);freeze(rs[g.home]);freeze(rs[g.away]);E.auditGame(s,g,rs);s.results.length=0;}
 s.day=0;delete s.scoringContext;
 return s;
}
function chooseRoster(s,style,last,owned,year){
 let policy=styles[style],fraction=style==='window'?(last?(last.qualified?.99:.88):.90):.97;
 let capTarget=round(s.salaryCap*fraction,3),floor=E.leagueMinimum(s,year);
 let roster=()=>E.roster(s,s.club),remain=()=>22-roster().length;
 const groupSpend=g=>roster().filter(p=>group(p)===g).reduce((n,p)=>n+p.contract.hit,0);
 // Each candidate has a real quoted AAV and a finite contract term. All policies
 // have the identical limited draft rights and other available players.
 let candidates=Object.values(s.players).filter(p=>!p.retired&&!p.team&&!E.underContract(s,p)&&(p.auditExternal||p.auditPreviouslySigned||p.freeStatus==='UFA'||p.rights===s.club)&&!(!p.auditExternal&&p.rights&&p.rights!==s.club));
 candidates.push(...Object.values(s.players).filter(p=>p.auditDrafted&&!p.retired&&!E.underContract(s,p)&&p.rights===s.club&&p.age<=22&&p.ovr>=72&&!candidates.includes(p)));
 const availablePlayer=p=>!p.retired&&(!p.team||p.auditDrafted&&p.team==='AUD-J'&&p.rights===s.club&&p.age<=22)&&!E.underContract(s,p);
 const quotes=new Map(candidates.map(p=>[p.id,{hit:E.contractAsk(s,p),elc:E.elcQuote(s,p)}]));
 let slots=positions.flatMap(pos=>{let count=roster().filter(p=>p.pos===pos).length;return policy.weights[pos].slice(Math.min(count,target[pos])).map((w,i)=>({pos,w,i:i+count}));}).sort((a,b)=>b.w-a.w||positions.indexOf(a.pos)-positions.indexOf(b.pos));
 assert.equal(slots.length,remain());let acquisitions=[];
 for(let i=0;i<slots.length;i++){
  let {pos,w}=slots[i],g=posGroup(pos),other=slots.slice(i+1),maxLegal=s.salaryCap-E.cap(s,s.club)-other.length*floor;
  let available=Math.max(floor,Math.min(maxLegal,capTarget-E.cap(s,s.club)-other.length*floor));
  let thisGroup=slots.slice(i).filter(x=>posGroup(x.pos)===g),groupRoom=Math.max(floor*thisGroup.length,s.salaryCap*fraction*policy.share[groups.indexOf(g)]-groupSpend(g));
  let slotBudget=Math.min(available,Math.max(floor,floor+(groupRoom-thisGroup.length*floor)*w/thisGroup.reduce((n,x)=>n+x.w,0)));
  const score=p=>{let q=quotes.get(p.id),y=p.age<=24,delta=Math.max(0,p.pot-p.ovr),base=p.ovr;if(style==='value')return base+(.25*delta*(y?1:0))+.45*(slotBudget-q.hit)/(s.salaryCap/104)+.20*(30-p.age);
   if(style==='homegrown')return base+.28*delta*(y?1:0)+(p.auditDrafted?3.4:0)+(q.elc?1.5:0)+.18*(28-p.age);
   if(style==='window')return base+(last?.qualified?.07:.18)*delta+(last?.qualified?0:.20*(29-p.age));
   return base+(.10*delta*(y?1:0))+.06*(29-p.age);
  };
  let possible=candidates.filter(p=>availablePlayer(p)&&p.pos===pos&&quotes.get(p.id).hit<=slotBudget+.001);
  if(!possible.length)possible=candidates.filter(p=>availablePlayer(p)&&p.pos===pos&&quotes.get(p.id).hit<=maxLegal+.001).sort((a,b)=>quotes.get(a.id).hit-quotes.get(b.id).hit).slice(0,4);
  possible.sort((a,b)=>score(b)-score(a)||quotes.get(a.id).hit-quotes.get(b.id).hit||a.id.localeCompare(b.id));
  let signed=false;
  for(let p of possible){let q=quotes.get(p.id),term=q.elc?.years??(p.age<=29&&p.ovr>=83?3:p.age<=32&&p.ovr>=78?2:1),r=E.signPlayer(s,p.id,s.club,q.hit,term);if(!r.ok)continue;p.auditPreviouslySigned=true;p.auditExternal=false;acquisitions.push({id:p.id,pos:p.pos,ovr:p.ovr,age:p.age,hit:q.hit,term,elc:!!q.elc,drafted:!!p.auditDrafted});signed=true;break;}
  assert(signed,'No legal candidate for '+style+' '+pos+' budget '+slotBudget);
 }
 assert.equal(roster().length,22);assert.deepEqual(E.rosterStatus(s,s.club).issues,[]);assert(E.cap(s,s.club)<=s.salaryCap+.001);
 return {capTarget,acquisitions};
}
function branch(bg,style,season,idx,owned,last,market,newPicks){
 let s=structuredClone(bg),club=s.club,year=s.year;
 for(let p of Object.values(s.players))if(p.team===club)delete s.players[p.id];
 s.teams['AUD-J']=teamForDraft;for(let t of Object.values(s.teams))delete t.chemistry;s.teams[club].record=E.auditRecord();delete s.teams[club].lineup;delete s.teams[club].chemistry;
 for(let p of [...structuredClone(owned),...structuredClone(newPicks),...structuredClone(market)])s.players[p.id]=p;
 s.year=year-1;s.phase='free-agency';s.day=Math.round((Date.UTC(year,6,1)-Date.UTC(year-1,9,1))/86400000);E.auditMarket(s);
 let decision=chooseRoster(s,style,last,owned,year);
 s.year=year;s.phase='regular';s.day=0;delete s.scoringContext;
 const roster=E.roster(s,club),rs=E.auditRs(s),spent=E.cap(s,club),groupRoster=Object.fromEntries(groups.map(g=>{let a=roster.filter(p=>group(p)===g);return [g,{spend:round(a.reduce((n,p)=>n+p.contract.hit,0),3),meanOvr:round(avg(a.map(p=>p.ovr))),best:Math.max(...a.map(p=>p.ovr)),young:a.filter(p=>p.age<=24).length}];}));
 for(let p of roster)statReset(p);
 for(let g of s.schedule.filter(g=>g.home===club||g.away===club)){s.day=g.day;s.rng=hash(s.seed,year+':fixture:'+g.id);freeze(rs[g.home]);freeze(rs[g.away]);E.auditGame(s,g,rs);s.results.length=0;}
 let record=structuredClone(s.teams[club].record);assert.equal(record.gp,84);assert(s.leagues.PRO.teams.every(id=>s.teams[id].record.gp===84));
 let qualified=E.playoffQualifiers(s,s.teams[club].conf).some(t=>t.id===club),rank=E.standings(s).findIndex(t=>t.id===club)+1;
 s.phase='playoffs';s.day=E.regularEnd(s);s.rng=hash(s.seed,year+':playoffs');freeze(Object.values(s.players));assert(E.simulatePlayoffs(s));let cup=s.playoffs.champion===club,rounds=s.playoffs.rounds.filter(x=>x.some(z=>z.winner===club)).length;
 let report={seed:s.seed,club,year,style,cap:s.salaryCap,capTarget:decision.capTarget,spend:round(spent,3),utilization:round(100*spent/s.salaryCap),groups:groupRoster,points:record.pts,gf:record.hockeyGF,ga:record.hockeyGA,gd:record.gf-record.ga,qualified,rank,rounds,cup,champion:s.playoffs.champion,elc:roster.filter(p=>p.contract.elc).length,homegrown:roster.filter(p=>p.auditDrafted).length,age:round(avg(roster.map(p=>p.age))),acquisitions:decision.acquisitions,ovrMean:round(avg(roster.map(p=>p.ovr)))};
 // Retain unexpired guarantees and draft rights. Actual development uses
 // regular-season game stats for the selected roster; junior pipeline uses
 // a common healthy workload, not hidden bonuses or simulated junior games.
 s.phase='resign';let context=E.developmentContext(s),next=[];
 for(let p of Object.values(s.players).filter(p=>p.auditDrafted||p.auditPreviouslySigned)){
  if(p.retired)continue;let active=p.team===club;
  if(!active&&p.auditPreviouslySigned&&!p.rights&&!p.auditDrafted)continue;
  if(!active&&p.auditDrafted&&!p.auditPreviouslySigned){p.team='AUD-J';p.stats={gp:p.pos==='G'?36:60,toi:900,pts:36,sa:1100,ga:110};}
  p.history.push({year,team:p.team,age:p.age,ovr:p.ovr,stats:{...p.stats},leagueStats:structuredClone(p.leagueStats)});
  E.advanceDevelopment(s,p,active?context:{});
  // Expiration and renewal are governed by actual engine rules. Longer
  // contracts carry their nominal AAV; no waiver/buyout/forced trade.
  if(active){if(p.contract.years<=1&&hash(s.seed,year+':retire:'+p.id)/4294967296<E.retirementRisk(s,p))continue;p.contract.years--;if(p.contract.years<=0)E.auditExpire(s,p,club);else if(Number.isFinite(p.contract.capHitUsdBySeason?.[year+1]))p.contract.hit=p.contract.capHitUsdBySeason[year+1]/1e6;}
  if(!active&&p.age>22&&!p.auditPreviouslySigned)continue;
  if(!active&&p.auditPreviouslySigned&&!p.rights)continue;
  if(!p.team&&p.auditPreviouslySigned&&!p.rights)p.freeStatus='UFA';
  statReset(p);next.push(p);
 }
 return {report,owned:next};
}
const report={method:'Actual production NHL engine, shared background 1,260 non-focal games and 84 focal games each branch per season, actual completed standings/playoffs, same fixed imported opponents each year, common per-fixture seed, health/fatigue/morale normalized for comparability. Six policies begin with no NHL contracts and the same three prior fictional draft classes (fixed picks 12,44,76,108,140,172,204), same annual simulated draft opportunity and synthetic veteran market with actual AAV asks; actual ELC terms, signed contract check, renewal, development, annual retirement decisions and legal 22-player rosters. No trades, no CPU bidding, no international play, no full junior season, no trade cost or extra discount, no draft-order feedback; not an unrestricted franchise outcome.',engineHash:crypto.createHash('sha256').update(source).digest('hex'),seedCount:+seedCount,years:+years,policies:styles,trials:[]};
function save(){fs.writeFileSync(out+'.tmp',JSON.stringify(report,null,2));fs.renameSync(out+'.tmp',out);}
for(let i=0;i<+seedCount;i++){
 let seed=20270113+i*8243,club=['PRO-SJS','PRO-DET','PRO-COL','PRO-TOR','PRO-MTL','PRO-DAL'][i%6],base=trim(E.newGame(seed,club,'Controlled roster lab',data));
 let drafts=[draftClass(base,2023,0,21),draftClass(base,2024,1,20),draftClass(base,2025,2,19)].flat(),owned=Object.fromEntries(Object.keys(styles).map(k=>[k,structuredClone(drafts)])),last={};
 for(let n=0;n<+years;n++){let year=2026+n,bg=background(base,year),market=pool(base,year,n),newPicks=draftClass(base,year,n+3,18);
  for(let style of Object.keys(styles)){let result=branch(bg,style,n,i,owned[style],last[style],market,newPicks);owned[style]=result.owned;last[style]=result.report;report.trials.push(result.report);save();console.log(JSON.stringify({seed,year,style,points:result.report.points,cup:result.report.cup,qualified:result.report.qualified,spend:result.report.spend,elc:result.report.elc,homegrown:result.report.homegrown}));}
 }
}
report.complete=true;report.summary=Object.fromEntries(Object.keys(styles).map(k=>{let a=report.trials.filter(x=>x.style===k);return [k,{n:a.length,points:round(avg(a.map(x=>x.points))),gd:round(avg(a.map(x=>x.gd))),playoffs:a.filter(x=>x.qualified).length,cups:a.filter(x=>x.cup).length,capPct:round(avg(a.map(x=>x.utilization))),homegrown:round(avg(a.map(x=>x.homegrown))),elc:round(avg(a.map(x=>x.elc))),yearPoints:Array.from({length:+years},(_,i)=>round(avg(a.filter(x=>x.year===2026+i).map(x=>x.points))))}];}));save();console.log('SUMMARY',JSON.stringify(report.summary));
