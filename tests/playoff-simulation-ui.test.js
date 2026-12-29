// Exercises the production delegated handlers and real simulation state.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),E=require('../src/engine');
const data={rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json'),logos:require('../data/logos.json')};
let elements={},listeners={},storage={};
const elem=id=>elements[id]||(elements[id]={innerHTML:'',textContent:'',className:'',style:{},value:'',focus(){},setSelectionRange(){},click(){}});
const doc={querySelector:elem,getElementById:elem,addEventListener:(k,f)=>listeners[k]=f,body:{appendChild(){}}};
const ctx={Engine:E,RinkCareer:require('../src/career'),document:doc,window:{RINK_DATA:data,scrollTo(){}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},console,Date,JSON,Promise,setInterval:()=>1,clearInterval(){},setTimeout:(fn,ms)=>{if(ms===40)fn();return 1},clearTimeout(){}};
vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui.js'),'utf8').replace("render();if(!restored)","window.workbenchTest={getGame:()=>s,offerPreview,lineCanPlace};render();if(!restored)"),ctx);
function click(action,more={}){let el={dataset:{action,...more},closest:q=>q==='[data-action]'?el:null,matches:()=>false};listeners.click({target:el,preventDefault(){},stopPropagation(){}})}
function change(id,value){elem('#'+id).value=value;listeners.change({target:{id,value,classList:{contains:()=>false}}});}
function input(id,value){elem('#'+id).value=value;listeners.input({target:{id,value,selectionStart:String(value).length,dataset:{}}});}
elem('#new-team').value='PRO-SJS';elem('#new-gm').value='UI GM';elem('#new-seed').value='7891';click('new-confirm');
const ui=ctx.window.workbenchTest,s=ui.getGame(),app=()=>elem('#app').innerHTML,modal=()=>elem('#modal').innerHTML,save=()=>JSON.parse(storage['rink-office-save-v1']);


for(let id of s.leagues.PRO.teams)s.teams[id].record.pts=id===s.club?150:90;
s.phase='playoffs';s.day=E.regularEnd(s);click('nav',{to:'playoffs'});
assert(app().includes('Run draft lottery')&&app().includes('Projected matchup'));
click('lottery-run');click('lottery-close');click('playoff-start');assert(app().includes('Playoff headquarters')&&app().includes('Series scouting')&&app().includes('Watch game'));
assert.equal(save().playoffs.version,2);const next=E.nextGame(s);
click('playoff-strategy');assert(app().includes('Next game starter'));let backup=E.lineup(s,s.club).G[1];change('goalie-next',backup);assert.equal(save().teams[s.club].nextGoalie.game,next.id);
click('nav',{to:'playoffs'});click('watch');assert(app().includes('Live gamecast'));assert.equal(s.teams[s.club].goalieUsage.playoffs.at(-1).starter,backup);
click('live-final');if(E.pendingLineInjuries(s).length)click('injury-auto');
click('nav',{to:'playoffs'});assert(app().includes('G1 ·')&&app().includes('Game 2')&&app().includes('Series performance')&&app().includes('Shot share')&&app().includes('Shooting %'));
click('nav',{to:'schedule'});assert(app().includes('1 playoff games')&&app().includes('PLAYOFF ·'));
click('nav',{to:'playoffs'});click('playoff-day');assert.equal(s.day,next.day+1);
click('playoff-next');assert.equal(s.result?.id??s.results.find(g=>g.id===next.id)?.id,next.id);assert(s.results.filter(g=>g.playoff&&(g.home===s.club||g.away===s.club)).length>=2);
while(s.phase==='playoffs'){if(E.pendingLineInjuries(s).length){click('injury-auto');if(E.pendingLineInjuries(s).length)throw Error('injury prompt did not clear');}else click('playoffs');}
assert(app().includes('Stanley Cup Champions')&&app().includes('Conn Smythe Trophy'));
console.log('PASS active playoff UI, lottery/open, series scouting, strategy and goalie override, real gamecast, playoff calendar/rest, results and championship.');
