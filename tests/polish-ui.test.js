// Execute real delegated UI handlers with a lightweight DOM model; the Chromium
// payload is not available in every development environment.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),E=require('../src/engine');
const data={rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json'),logos:require('../data/logos.json')};
function makeElem(){return {innerHTML:'',textContent:'',className:'',style:{},value:'',focus(){this.focused=true},setSelectionRange(){},setAttribute(k,v){this[k]=v},click(){this.clicked=true;this.events?.click?.({preventDefault(){}})}}}
const els={},elem=id=>els[id]||(els[id]=makeElem()),listeners={};
const doc={querySelector:elem,getElementById:elem,addEventListener:(k,fn)=>listeners[k]=fn,body:{appendChild(){}}},storage={};
const ctx={Engine:E,RinkCareer:require('../src/career'),document:doc,window:{RINK_DATA:data,scrollTo(){}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},console,Date,JSON,Promise,setInterval:()=>1,clearInterval(){},setTimeout:(fn,ms)=>{if(ms===40)fn();return 1},clearTimeout(){}};
let script=fs.readFileSync(require.resolve('../src/ui.js'),'utf8').replace("render();if(!restored)","window.testUI={enhanceTables};render();if(!restored)");
vm.runInNewContext(script,ctx);
function click(action,more={}){let el={dataset:{action,...more},closest:q=>q==='[data-action]'?el:null,matches:()=>false};listeners.click({target:el,preventDefault(){},stopPropagation(){}})}
function input(id,value){listeners.input({target:{id,value,selectionStart:value.length,dataset:{}}})}
let save=()=>JSON.parse(storage['rink-office-save-v1']);
elem('#new-team').value='PRO-TOR';elem('#new-gm').value='Test GM';elem('#new-seed').value='4312';click('new-confirm');
let game=save(),a=Object.values(game.players).find(x=>x.nhlId===8479318);
assert(a);assert(elem('#app').innerHTML.includes('Club calendar'));
let day=E.nextGame(game).day;
click('calendar-game',{day:String(day)});assert(elem('#app').innerHTML.includes('Season calendar'));assert.equal(save().day,game.day,'inspect calendar without advancing');
listeners.keydown({key:'k',ctrlKey:true,preventDefault(){}});assert(elem('#modal').innerHTML.includes('quick-player-search'));
input('quick-player-search','Auston Matthews');assert(elem('#quick-results').innerHTML.includes(a.name));
listeners.keydown({key:'Enter',target:{id:'quick-player-search'},preventDefault(){}});
assert(elem('#app').innerHTML.includes(a.name));assert(elem('#app').innerHTML.includes('profile-back'));click('profile-back');assert(elem('#modal').innerHTML.includes('Auston Matthews'));click('close-modal');
click('quick-find');assert(elem('#modal').innerHTML.includes(a.name),'recent players retained');click('close-modal');
click('nav',{to:'player-finder'});click('search-sort',{key:'age'});
const ids=()=>[...elem('#app').innerHTML.matchAll(/<tr data-player="([^"]+)"/g)].map(m=>m[1]);
let expected=Object.values(save().players).filter(x=>!x.retired).sort((a,b)=>a.age-b.age||a.name.localeCompare(b.name));
assert.deepEqual(ids(),expected.slice(0,200).map(x=>x.id),'global sort first page');
click('search-next');assert.deepEqual(ids(),expected.slice(200,400).map(x=>x.id),'global sort second page');
click('search-reset');assert(elem('#app').innerHTML.includes('Page 1 /'));
click('nav',{to:'home'});click('watch');click('live-final');click('boxscore-live');
assert(elem('#modal').innerHTML.includes('Scoring summary'));
let player=[...elem('#modal').innerHTML.matchAll(/<tr data-player="([^"]+)"/g)].map(m=>m[1]).find(id=>save().players[id]);assert(player);
// Reproduce the real modal event route: its backdrop has data-action, but
// clicking a descendant player row must open the profile rather than dismiss it.
let overlay={dataset:{action:'overlay'}},row={dataset:{player},closest:q=>q==='[data-action]'?overlay:q==='[data-player]'?row:null,matches:()=>false};
listeners.click({target:row,preventDefault(){},stopPropagation(){}});
assert(elem('#app').innerHTML.includes('profile-back'));click('profile-back');assert(elem('#modal').innerHTML.includes('Scoring summary'),'restored box score');click('close-modal');
click('nav',{to:'trade'});assert(elem('#app').innerHTML.includes('Reset filters'));click('trade-reset-filters');assert(elem('#app').innerHTML.includes('Trade value: high to low'));
// Minimal table implementation executes the real table enhance/filter/sort callbacks.
function domNode(){let e=makeElem(),classes=new Set();return Object.assign(e,{events:{},dataset:{},children:[],classList:{add(k){classes.add(k)},contains:k=>classes.has(k)},appendChild(n){this.children.push(n)},querySelector(){return null},addEventListener(k,fn){this.events[k]=fn}})}
doc.createElement=()=>domNode();
function model(){
 let headers=['Player','OVR'].map(text=>Object.assign(domNode(),{textContent:text,colSpan:1,rowSpan:1}));
 let body={rows:[['B','70'],['A','90'],['C','—']].map(values=>({dataset:{},hidden:false,cells:values.map(v=>Object.assign(domNode(),{textContent:v}))})),appendChild(row){this.rows=this.rows.filter(r=>r!==row);this.rows.push(row)}};
 let row={cells:[],insertCell(){let cell=domNode();this.cells.push(cell);return cell}};
 let wrapper=domNode();wrapper.parentNode={insertBefore(n){wrapper.toolbar=n}};
 let table=Object.assign(domNode(),{tHead:{rows:[{cells:headers}],insertRow(){return row}},tBodies:[body],closest:q=>q==='.table-wrap'?wrapper:null});
 return {root:{querySelectorAll:()=>[table]},row,body,headers,wrapper,table};
}
let {testUI}=ctx.window;click('nav',{to:'stats'});let m=model();testUI.enhanceTables(m.root);
let [toggle,reset,count]=m.wrapper.toolbar.children;
assert(m.row.hidden,'filter controls initially collapsed');
toggle.click();assert(!m.row.hidden);m.headers[1].events.click();assert.deepEqual(m.body.rows.map(r=>r.cells[0].textContent),['A','B','C'],'sort descending and blanks last');
let f=m.row.cells[1].children[0];f.value='>=80';f.events.input();assert.equal(m.body.rows.filter(x=>!x.hidden).length,1);assert(count.textContent.includes('1 of 3'));
let m2=model();testUI.enhanceTables(m2.root);assert(!m2.row.hidden);assert.equal(m2.body.rows.filter(x=>!x.hidden).length,1,'filters persist on render');
m2.wrapper.toolbar.children[1].click();assert.deepEqual(m2.body.rows.map(r=>r.cells[0].textContent),['B','A','C']);assert(m2.body.rows.every(r=>!r.hidden));
let skip=model();skip.table.dataset.enhanced='1';testUI.enhanceTables(skip.root);assert(!skip.wrapper.toolbar,'dedicated trade table unchanged');
console.log('PASS UI polish: calendar no advance, quick find/recent/return, global finder sort, box-score return, trade filter reset, persistent numeric column filters and sorting.');
