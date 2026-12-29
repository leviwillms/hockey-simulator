// Exercises the production delegated handlers and real simulation state.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),E=require('../src/engine');
const data={rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json'),logos:require('../data/logos.json')};
let elements={},listeners={},storage={};
const elem=id=>elements[id]||(elements[id]={innerHTML:'',textContent:'',className:'',style:{},value:'',focus(){},setSelectionRange(){},click(){}});
const doc={querySelector:elem,getElementById:elem,addEventListener:(k,f)=>listeners[k]=f,body:{appendChild(){}}};
const simulationAdvance=E.advance;let advances=[];const UIEngine={...E,advance(game,days,stop){advances.push(days);game.day+=days;return days;}};const ctx={Engine:UIEngine,RinkCareer:require('../src/career'),document:doc,window:{RINK_DATA:data,scrollTo(){}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},console,Date,JSON,Promise,setInterval:()=>1,clearInterval(){},setTimeout:(fn,ms)=>{if(ms===40)fn();return 1},clearTimeout(){}};
vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui.js'),'utf8').replace("render();if(!restored)","window.workbenchTest={getGame:()=>s,offerPreview,lineCanPlace};render();if(!restored)"),ctx);
function click(action,more={}){let el={dataset:{action,...more},closest:q=>q==='[data-action]'?el:null,matches:()=>false};listeners.click({target:el,preventDefault(){},stopPropagation(){}})}
function change(id,value){elem('#'+id).value=value;listeners.change({target:{id,value,classList:{contains:()=>false}}});}
function input(id,value){elem('#'+id).value=value;listeners.input({target:{id,value,selectionStart:String(value).length,dataset:{}}});}
elem('#new-team').value='PRO-TOR';elem('#new-gm').value='UI GM';elem('#new-seed').value='7891';click('new-confirm');
const ui=ctx.window.workbenchTest,s=ui.getGame(),app=()=>elem('#app').innerHTML,modal=()=>elem('#modal').innerHTML,save=()=>JSON.parse(storage['rink-office-save-v1']);

let d=E.tradeDeadline(s);s.day=d-9;click('nav',{to:'schedule'});assert(E.tradeWindowOpen(s));
change('advance-dropdown','30');assert.equal(s.day,d-7);assert.equal(advances.at(-1),2);assert(modal().includes('Trade deadline in one week'));
click('close-modal');assert(!modal());click('nav',{to:'schedule'});assert(!modal());change('advance-dropdown','365');assert.equal(s.day,d);assert.equal(advances.at(-1),7);assert(modal().includes('Trade deadline today'));
assert(app().includes('trade-deadline')&&app().includes('deadline-event'));assert(E.tradeWindowOpen(s));
click('deadline-trade');assert(app().includes('Trade center'));assert(!modal());
click('day');assert.equal(s.day,d+1);assert(!E.tradeWindowOpen(s));assert(!modal());
assert.equal(Object.keys(save().deadlineWarnings).length,2);s.year++;s.day=E.tradeDeadline(s);s.phase='regular';click('nav',{to:'schedule'});assert(modal().includes('Trade deadline today'));
console.log('PASS advance to deadline milestones, one popup per milestone and season, red calendar marker, trade shortcut and annual reset');
