// Isolated international competition subsystem. No national-team contract or ownership moves.
(function(root,factory){const I=factory();if(typeof module==='object'&&module.exports)module.exports=I;else root.RinkInternational=I;})(globalThis,function(){
'use strict';
const DATA=typeof module==='object'&&module.exports?require('../data/wjc-calibration.json'):globalThis.RINK_DATA?.wjcCalibration;
const NAMES={CAN:'Canada',USA:'United States',SWE:'Sweden',FIN:'Finland',CZE:'Czechia',SVK:'Slovakia',GER:'Germany',SUI:'Switzerland',LAT:'Latvia',NOR:'Norway',RUS:'Russia',BLR:'Belarus'};
const FLAGS={CAN:'🇨🇦',USA:'🇺🇸',SWE:'🇸🇪',FIN:'🇫🇮',CZE:'🇨🇿',SVK:'🇸🇰',GER:'🇩🇪',SUI:'🇨🇭',LAT:'🇱🇻',NOR:'🇳🇴',RUS:'🇷🇺',BLR:'🇧🇾'};
const GROUPS=[['SWE','FIN','USA','SVK','GER'],['CZE','CAN','SUI','LAT','NOR']];
const key=(n,d)=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')+'|'+d;
function hash(str){let h=2166136261;for(let c of String(str)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
const group=p=>p.pos==='G'?'G':p.pos==='D'?'D':'F';
const day=(year,m,d,y=year)=>Math.round((Date.UTC(y,m-1,d)-Date.UTC(year,9,1))/86400000);
const dates=y=>({start:day(y,12,26),end:day(y,1,5,y+1),announce:day(y,12,23)});
const eligible=(p,y)=>!!p&&!p.retired&&Number.isInteger(p.nationalBirthYear)&&p.nationalBirthYear>=y-20&&p.nationalBirthYear<=y-16&&p.federationStatus!=='conflict';
// Profiles use a season age, not the calendar-year eligibility cohort.
// Capture it when selected so an archived roster does not age with the player.
function rosterAge(s,e,p){
 if(!p||!e)return null;
 const recorded=e.rosterInfo?.[p.id]?.age;
 if(Number.isInteger(recorded))return recorded;
 const season=e.year-1,history=(p.history||[]).find(h=>h.year===season);
 if(Number.isInteger(history?.age))return history.age;
 if(season===s.year&&s.offseasonPrepared!==s.year&&Number.isInteger(p.age))return p.age;
 // Legacy editions without an age snapshot: use actual birth date at the
 // relevant season opening, never the tournament label minus birth year.
 const dob=p.birthDate;
 if(typeof dob==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(dob))return season-Number(dob.slice(0,4))-(dob.slice(5)>'10-01'?1:0);
 return null;
}
const snapshot=(s,p)=>({age:p.age,club:p.team&&s.teams[p.team]?[s.teams[p.team].city,s.teams[p.team].name].filter(Boolean).join(' '):p.sourceClub||'Unassigned',rights:p.rights||null,draftYear:p.draftYear||null,federationStatus:p.federationStatus||'unknown',ovr:p.ovr});
const isPro=(s,p)=>['PRO','DEV'].includes(s.teams[p.team]?.league);
function modeledFederation(s,p){
 let l=s.teams[p.team]?.league,c=s.teams[p.team]?.city||'',choices;
 if(['OHL','WHL','QMJ'].includes(l))choices=['CAN','CAN','CAN','CAN','CAN','USA','CZE','SVK','SWE','FIN','RUS','LAT','BLR'];
 else if(['COL','USJ','NTD'].includes(l))choices=['USA','USA','USA','USA','USA','CAN','SWE','FIN','SVK','CZE','GER'];
 else if(['SWE','FIN','GER'].includes(l))choices=[l,l,l,l,'CZE','SVK','LAT','NOR','SUI','RUS','BLR'];
 else if(l==='EUR')choices=[c.includes('Praha')||c.includes('Brno')?'CZE':c.includes('Våler')?'NOR':c.includes('ZSC')?'SUI':'SWE','CZE','SVK','LAT','NOR','SUI','RUS','BLR','FIN','GER'];
 else choices=Object.keys(NAMES);
 return choices[hash(s.seed+':federation:'+p.id)%choices.length];
}
function assign(s,p,evidence){
 if(p.nationalBirthYear==null){let y=p.birthDate?Number(p.birthDate.slice(0,4)):s.year+(s.offseasonPrepared===s.year&&!p.retired?1:0)-p.age;if(Number.isInteger(y)&&y>1900)p.nationalBirthYear=y;}
 if(p.nationalFederation||p.federationStatus==='conflict')return;
 let e=evidence?.[key(p.name,p.birthDate)];
 if(e?.federations?.length===1){p.nationalFederation=e.federations[0];p.federationStatus='prior-representation';}
 else if(e?.federations?.length>1)p.federationStatus='conflict';
 else if(!p.real&&!p.source){p.nationalFederation=modeledFederation(s,p);p.federationStatus='simulated';}
}
function init(s,data,make){
 if(!data?.wjcRosters)return;
 const fresh=!s.international;s.international??={mode:'sandbox',editions:{},version:1};
 const evidence=data.federationEvidence?.identities||{};
 for(let p of Object.values(s.players))assign(s,p,evidence);
 if(!fresh||s.year!==2026||s.day>=dates(s.year).announce)return;
 const index=new Map();for(let p of Object.values(s.players)){let k=key(p.name,p.birthDate);if(!index.has(k))index.set(k,[]);index.get(k).push(p);}
 for(let t of data.wjcRosters.teams)for(let r of t.players){
  if(!r.dob||!NAMES[t.federation])continue;
  const k=key(r.name,r.dob),matches=index.get(k)||[];if(matches.length>1)continue;
  let p=matches[0];
  if(!p){p=make(s,t.federation,r.position,r.dob,r.name,r.club);p.source='iihf-roster';p.internationalOnly=true;index.set(k,[p]);}
  p.publishedWjc2027=t.federation;p.nationalFederation=t.federation;p.federationStatus='published-2027';p.nationalBirthYear=Number(r.dob.slice(0,4));p.wjcSource=t.source;
 }
}
function configGroups(mode){return GROUPS.map((g,i)=>mode==='sandbox'?[...g,i===0?'RUS':'BLR']:[...g]);}
function fixture(e,stage,d,home,away){return {id:'wjc-'+e.year+'-'+stage+'-'+e.fixtures.length,stage,day:d,home,away,played:false};}
// Historical priors influence, rather than determine, outcomes. Their weight fades as simulated cohorts replace the original population.
function calibration(year){
 if(!DATA)return null;
 return {version:DATA.version,weight:Math.max(.45,1-(year-2027)*.045),shotBase:DATA.benchmark.shotsPerTeamGame-1.0,conversion:DATA.benchmark.goalsPerShot*.86,priors:DATA.nationalPriors};
}
function matchup(e,n,opponent){
 if(!e.calibration)return null;
 const c=e.calibration,a=c.priors[n]||{attack:1,defense:1},b=c.priors[opponent]||{attack:1,defense:1};
 let w=c.weight, factor=Math.pow(a.attack*b.defense,w);
 return {shotMultiplier:Math.pow(factor,.48),chanceMultiplier:Math.pow(factor,.55)};
}
function create(s,make){
 const year=s.year+1,mode=s.international.mode,groups=configGroups(mode),e={year,mode,groups,rosters:{},originalRosters:{},rosterInfo:{},fixtures:[],status:'active',medals:null,announcementDay:s.day,calibration:calibration(year)};
 const selected=new Set(),counts={};
 for(let p of Object.values(s.players)){assign(s,p);if(p.team&&!p.retired&&!p.injury){let a=counts[p.team]??={F:0,D:0,G:0};a[group(p)]++;}}
 const canRelease=p=>!p.retired&&!p.injury&&!isPro(s,p)&&(!p.team||(counts[p.team]?.[group(p)]||0)>{F:8,D:4,G:1}[group(p)]);
 for(let n of groups.flat()){
  let pool=Object.values(s.players).filter(p=>p.nationalFederation===n&&eligible(p,year)&&!selected.has(p.id)&&canRelease(p)).sort((a,b)=>((year===2027&&b.publishedWjc2027===n?100:0)+b.ovr)-((year===2027&&a.publishedWjc2027===n?100:0)+a.ovr)||a.id.localeCompare(b.id));
  let roster=[];
  for(let [g,limit] of Object.entries({F:13,D:7,G:3})){
   for(let p of pool.filter(p=>group(p)===g)){if(roster.filter(id=>group(s.players[id])===g).length>=limit)break;if(!canRelease(p))continue;roster.push(p.id);selected.add(p.id);if(p.team)counts[p.team][g]--;}
   while(roster.filter(id=>group(s.players[id])===g).length<limit){let pos=g==='F'?['C','LW','RW'][roster.length%3]:g,p=make(s,n,pos,null,null,null);roster.push(p.id);selected.add(p.id);}
  }
  e.rosters[n]=roster;e.originalRosters[n]=roster.slice();for(let id of roster)e.rosterInfo[id]=snapshot(s,s.players[id]);
 }
 for(let g of groups){let a=[...g];if(a.length%2)a.push(null);let rounds=a.length-1;for(let r=0;r<rounds;r++){for(let i=0;i<a.length/2;i++){let h=a[i],v=a[a.length-1-i];if(h&&v)e.fixtures.push(fixture(e,'group',dates(s.year).start+r,h,v));}a=[a[0],a[a.length-1],...a.slice(1,-1)];}}
 s.international.editions[year]=e;return e;
}
function standings(e,g){
 let rows=g.map((n,seed)=>({n,seed,gp:0,w:0,otw:0,otl:0,l:0,gf:0,ga:0,pts:0}));
 for(let f of e.fixtures.filter(f=>f.stage==='group'&&f.played&&g.includes(f.home))){for(let n of [f.home,f.away]){let r=rows.find(r=>r.n===n),h=n===f.home,gf=h?f.hg:f.ag,ga=h?f.ag:f.hg,win=gf>ga;r.gp++;r.gf+=gf;r.ga+=ga;if(win){if(f.ot){r.otw++;r.pts+=2;}else{r.w++;r.pts+=3;}}else if(f.ot){r.otl++;r.pts++;}else r.l++;}}
 const mini=r=>{let tied=rows.filter(x=>x.pts===r.pts).map(x=>x.n),p=0,gd=0;for(let f of e.fixtures.filter(f=>f.stage==='group'&&f.played&&tied.includes(f.home)&&tied.includes(f.away)&&[f.home,f.away].includes(r.n))){let d=f.home===r.n?f.hg-f.ag:f.ag-f.hg;gd+=d;p+=d>0?(f.ot?2:3):f.ot?1:0;}return [p,gd];};
 return rows.sort((a,b)=>b.pts-a.pts||mini(b)[0]-mini(a)[0]||mini(b)[1]-mini(a)[1]||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.seed-b.seed);
}
const winner=f=>f.hg>f.ag?f.home:f.away,loser=f=>f.hg>f.ag?f.away:f.home;
function bracket(s,e){
 let stages=k=>e.fixtures.filter(f=>f.stage===k),done=k=>stages(k).length&&stages(k).every(f=>f.played);
 const add=(k,d,h,a)=>e.fixtures.push(fixture(e,k,day(s.year,1,d,s.year+1),h,a));
 if(done('group')&&!stages('quarterfinal').length){
  let [a,b]=e.groups.map(g=>standings(e,g));e.seeds=Object.fromEntries([...a.map((r,i)=>({...r,rank:i})),...b.map((r,i)=>({...r,rank:i}))].sort((x,y)=>x.rank-y.rank||y.pts-x.pts||(y.gf-y.ga)-(x.gf-x.ga)||y.gf-x.gf||x.n.localeCompare(y.n)).map((r,i)=>[r.n,i]));
  for(let i=0;i<4;i++)add('quarterfinal',2,a[i].n,b[3-i].n);
  for(let i=4;i<a.length;i++)add(i===4?'placement':'placement-11',2,a[i].n,b[i].n);
 }
 if(done('quarterfinal')&&!stages('semifinal').length){let w=stages('quarterfinal').map(winner).sort((a,b)=>e.seeds[a]-e.seeds[b]);add('semifinal',4,w[0],w[3]);add('semifinal',4,w[1],w[2]);}
 if(done('semifinal')&&!stages('gold').length){let f=stages('semifinal');add('bronze',5,loser(f[0]),loser(f[1]));add('gold',5,winner(f[0]),winner(f[1]));}
 if(done('gold')&&done('bronze')&&e.status!=='complete'){e.medals={gold:winner(stages('gold')[0]),silver:loser(stages('gold')[0]),bronze:winner(stages('bronze')[0])};e.status='complete';e.completedDay=s.day;return true;}
 return false;
}
function tick(s,make,match,announce){
 let I=s.international;if(!I||I.mode==='off'&&!I.editions[s.year+1])return new Set();
 let year=s.year+1,d=dates(s.year),e=I.editions[year];if(!e&&s.day===d.announce&&I.mode!=='off'){e=create(s,make);announce('World Juniors rosters announced',Object.keys(e.rosters).length+' national teams are ready. Released players will miss concurrent club games.');}
 if(!e||e.status==='complete')return new Set();
 const locked=new Set(),groupDone=e.fixtures.filter(f=>f.stage==='group').every(f=>f.played),roundKnown=e.fixtures.some(f=>f.stage==='quarterfinal');
 for(let [n,list] of Object.entries(e.rosters)){if(groupDone&&roundKnown&&!e.fixtures.some(f=>!f.played&&(f.home===n||f.away===n)))continue;for(let i=0;i<list.length;i++){let p=s.players[list[i]];
  if(!p||p.retired||p.injury||isPro(s,p)){let q=make(s,n,p?.pos||'C',null,null,null);(e.replacements??=[]).push({day:s.day,n,out:list[i],in:q.id});list[i]=q.id;(e.rosterInfo??={})[q.id]=snapshot(s,q);}locked.add(list[i]);}}
 for(let f of e.fixtures.filter(f=>f.day===s.day&&!f.played)){let result=match(s,e,f);Object.assign(f,result,{played:true});}
 if(bracket(s,e))announce('World Juniors medal results',NAMES[e.medals.gold]+' wins gold; '+NAMES[e.medals.silver]+' takes silver; '+NAMES[e.medals.bronze]+' takes bronze.');
 return locked;
}
function stats(e,pid=null){
 const out={};for(let f of e.fixtures.filter(f=>f.played))for(let [n,lines] of Object.entries(f.box||{}))for(let b of lines){if(!b.id||(pid&&b.id!==pid))continue;let st=out[b.id]??={id:b.id,n,pos:b.pos,gp:0,g:0,a:0,pts:0,shots:0,pim:0,toi:0,w:0,ga:0,sa:0,so:0,decisionGP:0,losses:0,otLosses:0};st.gp++;for(let k of ['g','a','shots','pim','toi','ga','sa','w'])st[k]+=b[k]||0;st.pts=st.g+st.a;if(b.pos==='G'){st.decisionGP++;if(!b.w)st[f.ot?'otLosses':'losses']++;if(!b.ga)st.so++;}}
 return Object.values(out);
}
function career(s,pid){let out=[];for(let e of Object.values(s.international?.editions||{})){let st=stats(e,pid)[0];if(st)out.push({year:e.year-1,team:NAMES[st.n]+' U20',league:'WJC-20',stats:st,medal:e.medals&&Object.keys(e.medals).find(k=>e.medals[k]===st.n)});}return out;}
function setMode(s,mode){if(!s.international||!['sandbox','reference','off'].includes(mode)||s.international.editions[s.year+1]?.status==='active')return false;s.international.mode=mode;return true;}
function availability(s,pid){let e=s.international?.editions[s.year+1];if(e?.status!=='active')return null;for(let [n,ids] of Object.entries(e.rosters))if(ids.includes(pid)){let g=e.fixtures.filter(f=>f.home===n||f.away===n);if(e.fixtures.some(f=>f.stage==='quarterfinal')&&g.every(f=>f.played))return null;return {n,year:e.year,returnDay:dates(s.year).end+1};}return null;}
return {NAMES,FLAGS,dates,init,tick,career,stats,standings,setMode,configGroups,eligible,rosterAge,availability,calibration,matchup};
});
