// Career ledger: real history ends before game start; simulated phases and league splits are independent.
(function(root,factory){const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;else root.RinkCareer=value;})(globalThis,function(){
 // NHL records: season-start keys, official champions for the imported career-history span.
 // https://records.nhl.com/awards/stanley-cup/winners (verified 2026-12-26).
 const CUP_WINNERS=Object.freeze({2003:'Tampa Bay Lightning',2005:'Carolina Hurricanes',2006:'Anaheim Ducks',2007:'Detroit Red Wings',2008:'Pittsburgh Penguins',2009:'Chicago Blackhawks',2010:'Boston Bruins',2011:'Los Angeles Kings',2012:'Chicago Blackhawks',2013:'Los Angeles Kings',2014:'Chicago Blackhawks',2015:'Pittsburgh Penguins',2016:'Pittsburgh Penguins',2017:'Washington Capitals',2018:'St. Louis Blues',2019:'Tampa Bay Lightning',2020:'Tampa Bay Lightning',2021:'Colorado Avalanche',2022:'Vegas Golden Knights',2023:'Florida Panthers',2024:'Florida Panthers',2025:'Carolina Hurricanes'});
 const START=2026,ids={PRO:'NHL',DEV:'AHL',QMJ:'QMJHL',USJ:'USHL',NTD:'NTDP',COL:'NCAA',SWE:'SHL',FIN:'Liiga',GER:'DEL',EUR:'European U20'};
 const normal=l=>ids[l]||l||'Unallocated';
 const num=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
 const sum=a=>a.length&&a.every(x=>num(x)!==null)?a.reduce((z,x)=>z+Number(x),0):null;
 const sv=v=>v==null?null:v>1?v/100:v;
 const hist=r=>({gp:num(r[5]),g:num(r[6]),a:num(r[7]),pts:num(r[8]),pim:num(r[9]),w:num(r[10]),l:num(r[11]),otl:num(r[12]),sv:sv(num(r[13])),gaa:num(r[14]),so:num(r[15]),plus:num(r[19]),shots:num(r[20]),ga:num(r[21]),sa:num(r[22]),toi:num(r[23])});
 function sim(st,goalie){if(!st)return null;const a={...st,plus:null};if(goalie){a.l=st.decisionGP===st.gp?st.losses:null;a.otl=st.decisionGP===st.gp?st.otLosses:null;a.sv=st.sa>0&&st.ga!=null?1-st.ga/st.sa:null;a.gaa=st.toi>0&&st.ga!=null?st.ga*60/st.toi:null;}return a;}
 function tone(l){if(l==='NHL')return 'nhl';if(['AHL','ECHL','USHL','NTDP'].includes(l))return 'development';if(['OHL','WHL','QMJHL','CHL','MHL','J20 SuperElit','J20 Nationell','U20','European U20'].includes(l))return 'junior';if(/NCAA|College|USHS|Prep/.test(l))return 'college';if(/^(WC|WJC|WJ18|WHC|OG|EHT|Hlinka|4 Nations|International|World Cup|Olympic|Canada Cup|Spengler)/i.test(l))return 'international';if(/SHL|KHL|Liiga|DEL|NL|Allsvenskan|Extraliga|VHL|Champions HL|Swiss/i.test(l))return 'overseas';return 'other';}
 function build(identity,p,year,teams,champions=[],international=[]){
  const out=[],g=p.pos==='G',map=new Map(),seen=new Set();
  function add(y,l,team,phase,st,kind,source='',note='',uncertain=false,teamId=null){
   if(!st)return;const k=[y,l,team,kind].join('|');let bucket=map.get(k)||[];
   // Pair phases only if the corresponding cell is empty; do not collapse ambiguous repeated entries.
   let row=bucket.find(x=>!x[phase]);if(!row){row={year:y,league:l,team,teamId,kind,regular:null,playoffs:null,sources:[],notes:[],uncertain:false,stanleyCup:false};bucket.push(row);map.set(k,bucket);out.push(row);}
   row.teamId??=teamId;row[phase]=st;row.uncertain||=uncertain;if(source&&!row.sources.includes(source))row.sources.push(source);if(note&&!row.notes.includes(note))row.notes.push(note);return row;
  }
  for(const r of identity?.rows||[]){
   if(r[0]>=START)continue;
   const phase=r[3]==='Playoffs'?'playoffs':'regular',key=JSON.stringify(r.slice(0,16))+JSON.stringify(r.slice(19));
   if(seen.has(key))continue;seen.add(key);
   const ambiguous=/multiple_distinct_records/.test(r[16]||'')||r[1]==='Other';
   add(r[0],normal(r[1]),r[2],phase,hist(r),'historical',r[17],r[16],ambiguous);
  }
  const teamName=id=>teams[id]?[teams[id].city,teams[id].name].filter(Boolean).join(' '):'Club unavailable';
  function splits(z,y,phase,league,lst,aggregate){
   if(!aggregate||(!aggregate.gp&&y!==year))return;
   const byClub=Object.entries(lst||{}).filter(([id,st])=>normal(teams[id]?.league)===league&&st.gp);
   if(byClub.length&&byClub.reduce((n,[,st])=>n+st.gp,0)===aggregate.gp){for(let [id,st] of byClub)add(y,league,teamName(id),phase,sim(st,g),'simulated','','',false,id);}
   else add(y,league,'Club split unavailable',phase,sim(aggregate,g),'simulated','','Older save: season league totals are preserved, but individual club splits are incomplete.');
  }
  for(const z of [...(p.history||[]).filter(h=>h.year!==year),{...p,year}]){
   const y=z.year,ls=Object.entries(z.leagueStats||{}).filter(([,st])=>st.gp);
   if(ls.length){for(let [id,st] of ls)splits(z,y,'regular',normal(id),z.clubStats,st);let tracked=ls.reduce((n,[,st])=>n+st.gp,0);if(z.stats?.gp>tracked){const rest={gp:z.stats.gp-tracked};for(let k of ['g','a','pts','pim','shots','w','ga','sa','so','toi']){let other=sum(ls.map(([,v])=>v[k]));rest[k]=num(z.stats[k])!==null&&other!==null?Math.max(0,z.stats[k]-other):null;}add(y,'Unallocated',teamName(z.team)+' (last known)','regular',sim(rest,g),'simulated','','Legacy save: some games have no league split; excluded from named league totals.',true);}}
   else if(z.stats?.gp){
    const l=normal(teams[z.team]?.league);
    // Old saves did not track leagues; never silently include possibly mixed competitions in an NHL total.
    add(y,'Unallocated',teamName(z.team)+' (last known)', 'regular',sim(z.stats,g),'simulated','','Legacy save: competition split unknown; excluded from named league totals.',true);
   }else if(y===year&&teams[z.team])add(y,normal(teams[z.team].league),teamName(z.team),'regular',sim(z.stats,g),'simulated');
   if(z.playoffStats?.gp)splits(z,y,'playoffs','NHL',z.playoffClubStats,z.playoffStats);
  }
  for(const r of international)if(r.stats?.gp){let row=add(r.year,r.league,r.team,'regular',sim(r.stats,g),'simulated','','International tournament; all rounds combined.');if(row)row.medal=r.medal||null;}
  const byYear=new Map(champions.filter(h=>h&&Number.isInteger(h.year)&&h.champion).map(h=>[h.year,h]));
  for(const row of out){
   if(row.uncertain||row.league!=='NHL')continue;
   if(row.kind==='historical')row.stanleyCup=!!(row.playoffs?.gp>0&&CUP_WINNERS[row.year]===row.team);
   else{const champion=byYear.get(row.year);row.stanleyCup=!!(champion&&row.teamId===champion.champion&&(row.playoffs?.gp>0||row.regular?.gp>0&&champion.championPlayerIds?.includes(p.id)));}
  }
  return out.sort((a,b)=>a.year-b.year||(a.kind==='historical'?-1:1)-(b.kind==='historical'?-1:1)||(a.league==='NHL'?-1:0)-(b.league==='NHL'?-1:0));
 }
 function totalStats(rows,phase,goalie){
  const a=rows.filter(x=>!x.uncertain&&x[phase]&&x[phase].gp!==0).map(x=>x[phase]);
  if(!a.length)return null;
  const o={};for(let k of ['gp','g','a','pts','pim','plus','shots','w','l','otl','so','ga','sa','toi'])o[k]=sum(a.map(x=>x[k]));
  if(goalie){o.sv=o.sa>0&&o.ga!==null?1-o.ga/o.sa:null;o.gaa=o.toi>0&&o.ga!==null?o.ga*60/o.toi:null;}
  return o;
 }
 function totals(rows,g){const groups=new Map();for(const r of rows)if(!groups.has(r.league))groups.set(r.league,rows.filter(x=>x.league===r.league));return [...groups].filter(([l,a])=>a.some(x=>!x.uncertain&&(x.regular?.gp>0||x.playoffs?.gp>0))).map(([league,a])=>({league,regular:totalStats(a,'regular',g),playoffs:totalStats(a,'playoffs',g),partial:a.some(x=>x.uncertain)})).sort((a,b)=>a.league==='NHL'?-1:b.league==='NHL'?1:(b.regular?.gp||0)-(a.regular?.gp||0)||a.league.localeCompare(b.league));}
 // Franchise season league/club records, not real-world historical aggregate.
 // A league aggregate can be displayed without exact clubs; never attribute it
 // to the player's current or final team. Club selection requires recorded splits.
 function seasonRecords(s,year,phase,league,club='All'){
  const records=[],keys=['gp','g','a','pts','shots','pim','toi','w','ga','sa','so','losses','otLosses','decisionGP','ppg','ppa','eng','fow','fol','faceoffGames'];
  let incomplete=0,unallocated=0;
  const tally=xs=>Object.fromEntries(keys.map(k=>[k,sum(xs.map(x=>x[k]))]));
  for(const p of Object.values(s.players)){
   const z=year===s.year?p:p.history?.find(h=>h.year===year);
   if(!z)continue;
   const playoff=phase==='playoffs';
   if(playoff&&league!=='PRO')continue;
   const entries=Object.entries((playoff?z.playoffClubStats:z.clubStats)||{}).filter(([id,st])=>s.teams[id]?.league===league&&st?.gp>0);
   let aggregate=playoff?z.playoffStats:z.leagueStats?.[league],derived=!aggregate?.gp&&entries.length;
   if(derived)aggregate=tally(entries.map(([,st])=>st));
   if(!aggregate?.gp){if(!playoff&&z.stats?.gp&&(!z.leagueStats||!Object.keys(z.leagueStats).length)&&!Object.keys(z.clubStats||{}).length&&s.teams[z.team]?.league===league)unallocated++;continue;}
   const gp=entries.reduce((n,[,st])=>n+st.gp,0),partial=gp!==aggregate.gp||!!(derived&&!playoff&&z.stats?.gp>Object.values(z.clubStats||{}).reduce((n,st)=>n+(st.gp||0),0));
   if(partial)incomplete++;
   const stat=club==='All'?aggregate:entries.find(([id])=>id===club)?.[1];
   if(!stat?.gp)continue;
   const clubs=club==='All'?entries.map(([id])=>id):[club];
   records.push({player:p,stat,clubs,partial:club==='All'&&partial,year});
  }
  return {records,incomplete,unallocated};
 }
 return {START,CUP_WINNERS,normal,tone,build,totals,seasonRecords};

});
