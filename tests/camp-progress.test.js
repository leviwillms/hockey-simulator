// Real delegated UI + cooperatively scheduled engine work, tested with timer
// queue and DOM model. No browser dependency or private user save required.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),E=require('../src/engine'),C=require('../src/career');
const fixture=E.newGame(20350925,'PRO-SJS','Camp test');fixture.phase='free-agency';fixture.day=359;fixture.salaryCap=180;
const initial=JSON.stringify(fixture),storage={'rink-office-save-v1':initial},elems={},listeners={},timers=[];let saves=0;
const elem=k=>elems[k]||(elems[k]={innerHTML:'',textContent:'',className:'',style:{},value:'',inert:false,focus(){},setSelectionRange(){},click(){},setAttribute(k,v){this[k]=v;}});
const doc={querySelector:elem,getElementById:elem,addEventListener:(k,f)=>listeners[k]=f,body:{appendChild(){},classList:{add(){},remove(){}}}};
const ctx={Engine:E,RinkCareer:C,document:doc,window:{scrollTo(){}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>{storage[k]=v;saves++;},removeItem:k=>delete storage[k]},console,Date,JSON,Promise,setInterval:()=>1,clearInterval(){},setTimeout:(fn,ms)=>{if(ms===0||ms===40)timers.push(fn);return 1},clearTimeout(){}};
vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui.js'),'utf8').replace("render();if(!restored)","window.uiTest={getGame:()=>s};render();if(!restored)"),ctx);
const current=ctx.window.uiTest.getGame(),app=elem('#app'),modal=elem('#modal');
function click(action,more={}){let el={dataset:{action,...more},closest:q=>q==='[data-action]'?el:null,matches:()=>false};listeners.click({target:el,preventDefault(){},stopPropagation(){}})}
function pump(){assert(timers.length);timers.shift()();}
click('next-season');assert(modal.innerHTML.includes('Start 84-game season'));click('confirm-next-season');
assert(modal.innerHTML.includes('camp-stage'));assert(app.inert);assert.equal(current.year,fixture.year);assert.equal(saves,0);
pump();assert(timers.length,'more scheduled UI ticks');assert(app.inert);assert.equal(saves,0,'no intermediate saves');
click('nav',{to:'trade'});listeners.keydown({key:'Escape',preventDefault(){}});assert(modal.innerHTML.includes('camp-stage'),'cannot dismiss mid-transition');
let ticks=1,stages=new Set();while(timers.length){stages.add(elem('#camp-stage').textContent);pump();ticks++;assert(ticks<1000,'bounded work');}
assert(current.year===fixture.year+1&&current.phase==='regular',current.advanceBlock);assert(!app.inert);assert.equal(app['aria-busy'],'false');assert.equal(saves,1);assert.equal(JSON.parse(storage['rink-office-save-v1']).year,fixture.year+1);assert(modal.innerHTML==='');assert(stages.size>1);assert.equal(E.cpuViolations(current).length,0);
console.log('PASS real next-season handler yields across '+ticks+' scheduled turns, reports distinct progress stages, blocks concurrent controls, saves once and unlocks when completed.');
// Same game state using the immediate API and generator: deterministic result.
const one=JSON.parse(initial),two=JSON.parse(initial);E.migrateGame(one);E.migrateGame(two);assert(E.nextSeason(one),one.advanceBlock);let iterator=E.nextSeasonSteps(two),x;do{x=iterator.next();}while(!x.done);assert(x.value);assert.equal(JSON.stringify(one),JSON.stringify(two));
console.log('PASS synchronous and cooperative engine transitions are identical.');
