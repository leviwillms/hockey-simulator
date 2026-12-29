// Phase 2E end-to-end delegated UI and pure-engine/state checks; no browser dependency.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),E=require('../src/engine'),C=require('../src/career');
const s=E.newGame(20261225,'PRO-SJS','QA GM'),S=E.scouting,initial=JSON.stringify(s);
const opts={year:s.year+1,focus:'watch',pos:'All',region:'All',count:4};
const prospects=E.draftAvailable(s);assert(prospects.length>4);let target=prospects.at(-1);S.toggle(s,target.id);
let plan=S.planAuto(s,opts);assert.equal(plan.length,4);assert.equal(plan[0].id,target.id,'watchlist given first priority');
let rng=s.rng,ovr=plan.map(q=>[s.players[q.id].ovr,s.players[q.id].pot]),budget=s.scoutBudget;
const result=S.autoScout(s,opts);assert(result.ok);assert.equal(result.reports.length,4);assert.equal(s.scoutBudget,budget-4);assert.equal(s.rng,rng);assert.deepEqual(plan.map(q=>[s.players[q.id].ovr,s.players[q.id].pot]),ovr);
assert(result.reports.every(q=>S.report(s,s.players[q.id]).lastScout===q.region));assert.equal(s.scouting.autoLog[0].reports.length,4);
let region=plan[0].region;let restricted=S.planAuto(s,{...opts,region,pos:target.pos,count:12});assert(restricted.every(q=>q.region===region&&q.pos===target.pos));assert(restricted.length<=s.scoutBudget);
let before=s.scoutBudget;S.configureAuto(s,{...opts,count:2,enabled:true});s.day=28;S.update(s,E.international);assert.equal(s.scoutBudget,before-2);assert.equal(s.scouting.autoLog[0].mode,'monthly');let lastBudget=s.scoutBudget;S.update(s,E.international,true);assert.equal(s.scoutBudget,lastBudget,'no repeated spending same day');
S.configureAuto(s,{...opts,enabled:false});s.day=56;S.update(s,E.international,true);assert.equal(s.scoutBudget,lastBudget,'off means no spending');
let roundtrip=JSON.parse(JSON.stringify(s));E.migrateGame(roundtrip);assert.equal(roundtrip.scouting.automation.enabled,false);assert.equal(roundtrip.scouting.autoLog.length,2);
s.scoutBudget=0;assert.equal(S.planAuto(s,opts).length,0);assert(!S.autoScout(s,opts).ok);
// Synthetic recorded split fixtures: a player traded from SJS to TOR, including
// prior season and separate postseason. No aggregate attributed to the last club.
const t1='PRO-SJS',t2='PRO-TOR',p=E.roster(s,t2).find(x=>x.pos!=='G'),stat=(gp,pts)=>({gp,g:pts,a:0,pts,shots:pts*5,pim:0,toi:gp*15});
p.clubStats={[t1]:stat(12,15),[t2]:stat(20,18)};p.leagueStats={PRO:stat(32,33)};p.stats=stat(32,33);p.playoffStats=stat(5,6);p.playoffClubStats={[t2]:stat(5,6)};
p.history=[{year:2026,team:t2,leagueStats:{PRO:stat(32,33)},clubStats:{[t1]:stat(12,15),[t2]:stat(20,18)}}];
s.year=2027;let all=C.seasonRecords(s,2026,'regular','PRO','All').records.find(z=>z.player.id===p.id),mine=C.seasonRecords(s,2026,'regular','PRO',t1).records.find(z=>z.player.id===p.id);
assert.equal(all.stat.pts,33);assert.deepEqual(all.clubs,[t1,t2]);assert.equal(mine.stat.pts,15);assert.equal(mine.stat.gp,12);assert.equal(C.seasonRecords(s,2027,'playoffs','PRO',t2).records.find(z=>z.player.id===p.id).stat.pts,6);
let old=E.roster(s,t2).find(x=>x.id!==p.id&&x.pos!=='G');old.history=[{year:2026,team:t2,stats:stat(40,50)}];assert(!C.seasonRecords(s,2026,'regular','PRO',t2).records.some(z=>z.player.id===old.id));assert(C.seasonRecords(s,2026,'regular','PRO',t2).unallocated>=1);
old.history=[{year:2026,team:t2,stats:stat(40,50),leagueStats:{PRO:stat(40,50)}}];assert(C.seasonRecords(s,2026,'regular','PRO','All').records.find(z=>z.player.id===old.id).partial);assert(!C.seasonRecords(s,2026,'regular','PRO',t2).records.some(z=>z.player.id===old.id));
// Execute real UI delegated event handlers in a DOM model against a fresh save.
const game=JSON.parse(initial),storage={'rink-office-save-v1':JSON.stringify(game)},elems={},listeners={};
const elem=k=>elems[k]||(elems[k]={innerHTML:'',textContent:'',className:'',style:{},value:'',focus(){},setSelectionRange(){},click(){}});
const doc={querySelector:elem,getElementById:elem,addEventListener:(k,f)=>listeners[k]=f,body:{appendChild(){}}};
const ctx={Engine:E,RinkCareer:C,document:doc,window:{scrollTo(){}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},console,Date,JSON,Promise,setInterval:()=>1,clearInterval(){},setTimeout:(fn,ms)=>{if(ms===40)fn();return 1},clearTimeout(){}};
vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui.js'),'utf8').replace("render();if(!restored)","window.uiTest={getGame:()=>s};render();if(!restored)"),ctx);
const current=ctx.window.uiTest.getGame(),app=()=>elem('#app').innerHTML,modal=()=>elem('#modal').innerHTML,saved=()=>JSON.parse(storage['rink-office-save-v1']);
function click(action,more={}){let el={dataset:{action,...more},closest:q=>q==='[data-action]'?el:null,matches:()=>false};listeners.click({target:el,preventDefault(){},stopPropagation(){}})}
function change(id,value){elem('#'+id).value=value;listeners.change({target:{id,value,classList:{contains:()=>false}}});}
function input(id,value){elem('#'+id).value=value;listeners.input({target:{id,value,selectionStart:String(value).length,dataset:{}}});}
click('nav',{to:'trade'});change('trade-team',t2);let a=E.assets(current,t1).find(x=>x.type==='player'),b=E.assets(current,t2).find(x=>x.type==='player');assert(a&&b);
click('asset',{side:'offer',id:a.id});click('asset',{side:'ask',id:b.id});let tray=()=>app().split('id="trade-proposal"')[1].split('<div class="trade-summary"')[0];
assert(tray().includes(a.name)&&tray().includes(b.name));assert(tray().includes('Salary retention'));
input('trade-search','NO_MATCH_9999');assert(tray().includes(a.name)&&tray().includes(b.name));assert(app().includes('selected outside filters'));
click('trade-compare-toggle',{id:a.id});click('trade-compare-toggle',{id:b.id});click('trade-compare-open');assert(modal().includes(a.name)&&modal().includes(b.name));assert(modal().includes('Trade comparison'));click('close-modal');assert(tray().includes(a.name)&&tray().includes(b.name));
click('trade-reset-filters');click('trade-view',{view:'ask'});assert(app().includes('data-trade-side="ask"')&&!app().includes('data-trade-side="offer"'));click('trade-selected-only');assert(app().includes('1 matching assets'));click('trade-selected-only');click('trade-view',{view:'both'});
change('trade-team','PRO-DET');assert(tray().includes(a.name)&&!tray().includes(b.name));click('asset',{side:'offer',id:a.id});assert(!tray().includes(a.name));
click('nav',{to:'draft'});click('draft-section',{section:'scouts'});assert(app().includes('Automated scouting'));assert(!app().includes('<h2>Scouting board</h2>'));
click('auto-scout-modal',{year:String(current.year+1)});assert(modal().includes('Run automated reports'));
elem('#auto-year').value=String(current.year+1);elem('#auto-focus').value='rank';elem('#auto-pos').value='All';elem('#auto-region').value='All';change('auto-count','3');assert(elem('#auto-plan').innerHTML.includes('3 of 3'));let budget2=current.scoutBudget;click('auto-scout-run');assert.equal(saved().scoutBudget,budget2-3);
click('auto-scout-modal',{year:String(current.year+1)});elem('#auto-monthly').value='on';elem('#auto-monthly-count').value='2';click('auto-scout-config');assert(saved().scouting.automation.enabled);assert.equal(saved().scouting.automation.count,2);assert(app().includes('Monthly on'));
click('draft-section',{section:'watch'});assert(app().includes('Watchlist'));
click('draft-reset-filters');click('draft-section',{section:'board'});change('draft-pos','G');assert(app().includes('Goalie save %'));change('draft-board-sort','sv');assert(app().includes('aria-sort="descending"'));click('draft-col-sort',{sort:'sv'});assert(app().includes('aria-sort="ascending"'));click('draft-col-sort',{sort:'name'});assert(app().includes('aria-sort="ascending"'));
click('draft-section',{section:'picks'});assert(app().includes('Your upcoming selections'));click('draft-section',{section:'results'});assert(app().includes('Draft results'));
const moved=E.roster(current,t2).find(x=>x.pos!=='G');moved.clubStats={[t1]:stat(12,15),[t2]:stat(20,18)};moved.leagueStats={PRO:stat(32,33)};moved.stats=stat(32,33);
// The name itself opens each recorded club's exact season, not a separate icon.
moved.history=[{year:current.year-1,team:t2,stats:stat(40,50)}];
click('player-profile',{id:moved.id});
const profile=app(),links=[...profile.matchAll(/<button class="career-team-link" data-action="stats-open" ([^>]+)>([^<]+)<\/button>/g)];
assert.equal(links.length,2,'only known club splits are navigable');
const nameLink=links.find(m=>m[1].includes('data-id="'+t1+'"'));
assert(nameLink&&nameLink[2].includes('San Jose Sharks'));assert(!profile.includes('career-drill'));
assert(profile.includes('(last known)'));assert(!links.some(m=>m[2].includes('(last known)')));
const linkData=Object.fromEntries([...nameLink[1].matchAll(/data-([a-z-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
assert.deepEqual(linkData,{id:t1,league:'PRO',year:String(current.year),phase:'regular',type:'skaters'});
click('stats-open',linkData);assert(app().includes('Club totals use actual recorded club splits'));input('stats-search',moved.name);let row=app().match(new RegExp('<tr data-player="'+moved.id+'">.*?</tr>','s'))?.[0];assert(row&&row.includes('>15</td>')&&!row.includes('>33</td>'));
change('stats-club','All');row=app().match(new RegExp('<tr data-player="'+moved.id+'">.*?</tr>','s'))?.[0];assert(row&&row.includes('SJS / TOR')&&row.includes('>33</td>'));change('stats-min-gp','40');assert(!app().includes('data-player="'+moved.id+'"'));
click('stats-reset');click('stats-type',{filter:'teams'});assert(app().includes('Club players'));click('stats-club-open',{id:t2,league:'PRO',year:String(current.year)});assert(app().includes('Toronto Maple Leafs'));
click('nav',{to:'leagues'});change('league-select','DEV');assert(app().includes('Full statistics'));click('stats-open',{league:'DEV',year:String(current.year)});assert(app().includes('American Hockey League'));
console.log('PASS automated scouting budget/region/watchlist/once-per-month/no RNG/round-trip; trade tray selection, compare, filters and partner changes; scouting workspace tabs; precise traded-player club/league splits and combined stats navigation.');
