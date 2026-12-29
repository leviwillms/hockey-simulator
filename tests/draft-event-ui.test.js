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
elem('#new-team').value='PRO-TOR';elem('#new-gm').value='UI GM';elem('#new-seed').value='7891';click('new-confirm');
const ui=ctx.window.workbenchTest,s=ui.getGame(),app=()=>elem('#app').innerHTML,modal=()=>elem('#modal').innerHTML,save=()=>JSON.parse(storage['rink-office-save-v1']);

s.phase='playoffs';s.day=E.regularEnd(s);
click('nav',{to:'schedule'});assert(app().includes('lottery-calendar-event'));
click('lottery-run');assert(modal().includes('NHL Draft lottery')&&modal().includes('lottery-winner')&&modal().includes('<img'));assert.equal(E.draftOrderReport(s).rows.length,16);
click('lottery-close');assert(app().includes('Draft lottery results')&&app().includes('Draft order')&&!modal());let winners=JSON.stringify(save().draftLottery.winners);assert.equal(s.phase,'playoffs');
click('lottery-run');click('close-modal');assert.equal(JSON.stringify(save().draftLottery.winners),winners);assert.equal(s.events.filter(e=>e.title==='Draft lottery results').length,1);
click('playoffs');assert.equal(s.phase,'draft-ready');assert.equal(E.draftOrderReport(s).rows.length,224);
click('nav',{to:'draft-event'});assert(app().includes('Draft day preview')&&app().includes('Upcoming season cap outlook'));
change('draft-event-round','All');assert.equal((app().match(/data-draft-pick=/g)||[]).length,224);assert(app().includes('draft-club-mark')&&app().includes('YOUR PICK'));
click('draft-event-mine');assert((app().match(/data-draft-pick=/g)||[]).length<224);click('draft-event-mine');
click('nav',{to:'trade'});click('trade-club-picker');assert.equal((modal().match(/data-action="trade-partner-select"/g)||[]).length,31);assert(modal().includes('<img'));
click('trade-partner-select',{id:'PRO-SJS'});assert(!modal()&&app().includes('San Jose Sharks'));
change('trade-kind','pick');assert(/Round [1-7] \(\d+(?:st|nd|rd|th)\)/.test(app()),'known overall in trade asset');
click('nav',{to:'draft-event'});click('draft-start');assert.equal(s.phase,'draft');assert.equal(s.draftIndex,0);assert(app().includes('Live draft order')&&app().includes('Available prospects'));
if(s.draftOrder[0].owner!==s.club){click('draft-next');assert.equal(s.draftIndex,1);}click('draft-auto');assert(s.draftOrder[s.draftIndex].owner===s.club);
assert(app().includes('You are on the clock'));let q=E.draftAvailable(s)[0];input('draft-event-search',q.name);assert(app().includes(q.name));let index=s.draftIndex;click('draft-player',{id:q.id});assert.equal(s.draftIndex,index+1);assert(s.draftLog.some(x=>x.player===q.id&&x.owner===s.club));change('draft-event-round','All');assert(app().includes(q.name));
click('draft-finish');assert(modal().includes('Auto complete draft?'));click('close-modal');assert.equal(s.phase,'draft');click('draft-finish');click('draft-finish-confirm');assert.equal(s.phase,'resign');assert(app().includes('Draft complete'));assert.equal(s.draftHistory[s.year+1].length,224);
console.log('PASS real UI controls: lottery popup and calendar, 224-pick preview, logo picker, known overall numbers, one-at-a-time draft, own pick filter, draft player, confirmed auto-complete and review.');
