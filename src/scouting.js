// Independent public boards and club observations. Scouting never changes talent or consumes the simulation RNG.
(function(root,factory){const S=factory();if(typeof module==='object'&&module.exports)module.exports=S;else root.RinkScouting=S;})(globalThis,function(){
'use strict';
const REGIONS={'CAN':'Canadian junior','USA':'United States','EUR':'Europe','INT':'International / other'};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),round=(x,d=0)=>Math.round(x*10**d)/10**d;
function unit(str){let h=2166136261;for(let c of String(str)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;}
function error(s,p,salt){return 2*unit(s.seed+':scouting:'+p.id+':'+salt)-1;}
function eligible(s,p){return !!p&&!p.retired&&!p.rights&&!p.drafted&&!p.internationalOnly&&Number.isInteger(p.draftYear)&&p.draftYear>=s.year+1;}
function region(s,p){let l=s.teams[p.team]?.league;if(['OHL','WHL','QMJ'].includes(l))return 'CAN';if(['COL','USJ','NTD'].includes(l))return 'USA';if(['SWE','FIN','GER','EUR'].includes(l))return 'EUR';return 'INT';}
function state(s){return s.scouting??={version:1,board:{},reports:{},watchlist:[],last:null};}
function staff(s){return Object.entries(REGIONS).map(([id,label])=>({id,label,accuracy:round(.86+unit(s.seed+':scout:'+id)*.12,2)}));}
function observation(s,p,international){
 let l=s.teams[p.team]?.league||null,cl=p.leagueStats?.[l]||p.stats||{},g=p.pos==='G',d=p.pos==='D',gp=cl.gp||0;
 // Junior statistics are noisy and league- and position-dependent. Shrink small samples.
 let rate=g?(cl.sa?(1-cl.ga/cl.sa)*100:0):(cl.pts||0)/Math.max(1,gp);
 let typical=g?89.5:d?.32:.65;
 if(['SWE','FIN','GER','COL'].includes(l)&&!g)typical*=.72;
 let signal=gp?(g?cl.sa?clamp((rate-typical)*.42,-3,3):0:clamp((rate/typical-1)*1.6,-3,3))*gp/(gp+15):0;
 let wjc=international?.[p.id]||null,boost=0;
 if(wjc){let w=wjc.stats,n=w.gp||0;let r=g?(w.sa?(1-w.ga/w.sa)*100:0):(w.pts||0)/Math.max(1,n);
  boost=(g?w.sa?clamp((r-88)*.30,-2.6,2.6):0:clamp((r/(d?.36:.70)-1)*1.5,-2.6,2.6))*n/(n+3);
 }
 return {club:{league:l,gp,pts:cl.pts||0,sa:cl.sa||0,ga:cl.ga||0},wjc,signal:round(signal+boost,2)};
}
function evaluate(s,p,obs){
 let o=round(clamp(p.ovr+error(s,p,'public-rating')*6,35,99)),pot=round(clamp(p.pot+error(s,p,'public-ceiling')*8,35,99));
 return {ovr:o,pot:Math.max(o,pot),score:round(p.ovr+(p.pot-p.ovr)*.65+error(s,p,'public-rank')*6+(obs?.signal||0)+(p.transcendent?3.5:0),2),observation:obs||null};
}
function update(s,I,force=false){
 let a=state(s),edition=s.international?.editions[s.year+1],completed=edition?.status==='complete'?edition.year:null,stamp=s.year+':'+s.day+':'+(completed||'');
 if(a.last===stamp||(!force&&s.day%28!==0&&(!completed||a.completed===completed)))return false;
 let ints={};if(I&&completed)for(let v of I.stats(edition))ints[v.id]={year:completed,n:v.n,stats:{gp:v.gp,pts:v.pts,g:v.g,a:v.a,sa:v.sa,ga:v.ga}};
 let groups={};for(let p of Object.values(s.players)){if(!eligible(s,p))continue;let old=a.board[p.id],obs=observation(s,p,ints);if(!obs.wjc&&old?.observation?.wjc)obs.wjc=old.observation.wjc;let q=evaluate(s,p,obs);(groups[p.draftYear]??=[]).push({id:p.id,year:p.draftYear,...q});}
 for(let list of Object.values(groups)){list.sort((x,y)=>y.score-x.score||x.id.localeCompare(y.id));list.forEach((q,i)=>{let old=a.board[q.id],rank=i+1,history=(old?.history||[]).slice(-11);if(!old||old.rank!==rank||old.lastYear!==s.year||old.lastDay!==s.day)history.push({year:s.year,day:s.day,rank});a.board[q.id]={...q,rank,previous:old?.rank??rank,movement:(old?.rank??rank)-rank,history,lastYear:s.year,lastDay:s.day};});}
 a.last=stamp;a.completed=completed;
 if(s.phase==='regular'&&s.day>0&&s.day%28===0&&a.automation?.enabled&&a.automation.lastMonth!==s.year+':'+s.day){
  const cfg=a.automation;cfg.lastMonth=s.year+':'+s.day;
  autoScout(s,{year:s.year+1+cfg.yearOffset,focus:cfg.focus,pos:cfg.pos,region:cfg.region,count:cfg.count},'monthly');
 }
 return true;
}
function init(s,I){if(!s.scouting||!s.scouting.last)update(s,I,true);return state(s);}
function report(s,p){
 if(!eligible(s,p))return null;
 let a=state(s),b=a.board[p.id]||evaluate(s,p,null),r=a.reports[p.id],visits=r?.visits||p.scouted||0,certainty=r?.certainty??visits*.75;
 let spread=Math.max(1,Math.round(7-certainty*2)),ceilingSpread=Math.max(2,Math.round(9-certainty*2.3));
 let weight=clamp(certainty*.29,0,.89);
 let o=r?.ovr??round(clamp(b.ovr*(1-weight)+(p.ovr+error(s,p,'private-rating')*2)*weight,35,99));
 let pot=r?.pot??round(clamp(b.pot*(1-weight)+(p.pot+error(s,p,'private-ceiling')*3)*weight,o,99));
 return {visits,confidence:certainty>=2.4?'High':certainty>=1.5?'Good':certainty>=.65?'Fair':'Low',ovr:o,pot,low:clamp(o-spread,35,99),high:clamp(o+spread,35,99),potLow:clamp(pot-ceilingSpread,35,99),potHigh:clamp(pot+ceilingSpread,35,99),rank:b.rank||null,movement:b.movement||0,history:b.history||[],observation:b.observation||null,region:region(s,p),lastScout:r?.lastScout||null,watching:a.watchlist.includes(p.id),gem:certainty>=1.5&&pot>=83&&pot>=b.pot+3&&b.rank>25};
}
function scout(s,pid,assigned='auto'){
 let p=s.players[pid];if(!eligible(s,p)||s.scoutBudget<1||(p.scouted||0)>=3)return false;
 let home=region(s,p),id=assigned==='auto'?home:assigned,st=staff(s).find(x=>x.id===id);if(!st)return false;
 let a=state(s),r=a.reports[pid]??={visits:p.scouted||0,certainty:(p.scouted||0)*.75,history:[]};
 let gain=st.accuracy*(id===home?1:.5);r.visits++;r.certainty=round(r.certainty+gain,3);r.lastScout=id;delete r.ovr;delete r.pot;let snap=report(s,p);r.ovr=snap.ovr;r.pot=snap.pot;r.history.push({season:s.year,day:s.day,region:id,matched:id===home});p.scouted=r.visits;s.scoutBudget--;return true;
}
function toggle(s,pid){let p=s.players[pid],a=state(s),i=a.watchlist.indexOf(pid);if(i>=0){a.watchlist.splice(i,1);return true;}if(!eligible(s,p))return false;a.watchlist.push(pid);return true;}
function publicScore(s,p){return s.scouting?.board?.[p.id]?.score??evaluate(s,p,null).score;}
function cpuScore(s,p,team){return p.ovr+(p.pot-p.ovr)*.7+error(s,p,'cpu:'+team)*3+(p.transcendent?3.5:0)+(s.scouting?.board?.[p.id]?.observation?.signal||0)*.5;}
function board(s,year){return Object.values(s.players).filter(p=>eligible(s,p)&&p.draftYear===year).sort((a,b)=>publicScore(s,b)-publicScore(s,a)||a.id.localeCompare(b.id));}
// Automation is optional, uses exactly the same private reports and finite
// season budget as a manual scout. Candidates are chosen from public/observed
// estimates, never from their hidden overall or career ceiling.
const AUTO_FOCUS={watch:'Watchlist first',coverage:'Broad coverage',potential:'Estimated upside',rank:'Highest public rank'};
function autoOptions(s,opts={}){
 const focus=Object.hasOwn(AUTO_FOCUS,opts.focus)?opts.focus:'watch',pos=['C','LW','RW','D','G'].includes(opts.pos)?opts.pos:'All',reg=Object.hasOwn(REGIONS,opts.region)?opts.region:'All';
 const year=Number.isInteger(Number(opts.year))?Math.max(s.year+1,Math.min(s.year+6,Number(opts.year))):s.year+1;
 const count=clamp(Math.floor(Number(opts.count)||1),1,12);
 return {year,focus,pos,region:reg,count};
}
function planAuto(s,opts={}){
 const cfg=autoOptions(s,opts),limit=Math.min(cfg.count,Math.max(0,s.scoutBudget||0));
 const list=board(s,cfg.year).map(p=>({p,q:report(s,p)})).filter(({p,q})=>q&&q.visits<3&&(cfg.pos==='All'||p.pos===cfg.pos)&&(cfg.region==='All'||q.region===cfg.region));
 const sort=({q:a},{q:b})=>{
  let rankA=a.rank||9999,rankB=b.rank||9999;
  if(cfg.focus==='watch')return Number(b.watching)-Number(a.watching)||a.visits-b.visits||rankA-rankB;
  if(cfg.focus==='coverage')return a.visits-b.visits||rankA-rankB;
  if(cfg.focus==='potential')return b.pot-a.pot||a.visits-b.visits||rankA-rankB;
  return rankA-rankB||a.visits-b.visits;
 };
 return list.sort((a,b)=>sort(a,b)||a.p.id.localeCompare(b.p.id)).slice(0,limit).map(({p,q})=>({id:p.id,name:p.name,rank:q.rank,region:q.region,pos:p.pos,visits:q.visits,pot:q.pot}));
}
function autoScout(s,opts={},mode='manual'){
 const cfg=autoOptions(s,opts),plan=planAuto(s,cfg),reports=[];
 for(let x of plan)if(scout(s,x.id,'auto'))reports.push({...x,confidence:report(s,s.players[x.id]).confidence});
 const result={mode,year:s.year,day:s.day,classYear:cfg.year,focus:cfg.focus,region:cfg.region,pos:cfg.pos,reports,remaining:s.scoutBudget};
 if(reports.length){let a=state(s);a.autoLog=[result,...(a.autoLog||[])].slice(0,24);}
 return {...result,ok:reports.length>0,reason:reports.length?reports.length+' scouting report'+(reports.length===1?'':'s')+' completed. '+s.scoutBudget+' remaining.':s.scoutBudget?'No eligible prospects match this plan.':'No scouting budget remaining.'};
}
function configureAuto(s,options){
 const a=state(s),cfg=autoOptions(s,options);
 a.automation={enabled:!!options.enabled,yearOffset:cfg.year-(s.year+1),focus:cfg.focus,pos:cfg.pos,region:cfg.region,count:Math.min(4,cfg.count),lastMonth:a.automation?.lastMonth??null};return {...a.automation};
}
return {AUTO_FOCUS,autoOptions,planAuto,autoScout,configureAuto,REGIONS,eligible,region,init,update,staff,report,scout,toggle,publicScore,cpuScore,board};
});
