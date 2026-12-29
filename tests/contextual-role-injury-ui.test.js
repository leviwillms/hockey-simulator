// Exercises the production delegated handlers and real simulation state.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),E=require('../src/engine');
const data={rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json'),logos:require('../data/logos.json')};
let elements={},listeners={},storage={};
const elem=id=>elements[id]||(elements[id]={innerHTML:'',textContent:'',className:'',style:{},value:'',focus(){},setSelectionRange(){},click(){}});
const doc={querySelector:elem,getElementById:elem,addEventListener:(k,f)=>listeners[k]=f,body:{appendChild(){}}};
let advances=[],injureNext=false;
function addInjury(game,id,l,days=10){let player=game.players[id];player.injury=days;let e={id:'e'+(++game.nextEvent),type:'injury',title:'Medical update',body:player.name+' injured',teamId:game.club,playerId:id,year:game.year,day:game.day,choices:['Edit lines manually','Auto-resolve'],lineupDecision:true,affectedSlots:Object.entries(l).flatMap(([group,ids])=>ids.flatMap((x,index)=>x===id?[{group,index}]:[])),resolved:false,read:false};game.events.unshift(e);return e;}
const UIEngine={...E,advance(game,days,stop){advances.push(days);let l=E.lineup(game,game.club);if(injureNext){injureNext=false;game.day++;addInjury(game,l.F[0],l);return 1;}game.day+=days;return days;},watchNext(game){let next=E.nextGame(game),l=E.lineup(game,game.club);game.day=next.day;addInjury(game,l.F[2],l);return {...next,timeline:[],hg:2,ag:1,shotsH:30,shotsA:25,ot:false,duration:3600};}};const ctx={Engine:UIEngine,RinkCareer:require('../src/career'),document:doc,window:{RINK_DATA:data,scrollTo(){}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},console,Date,JSON,Promise,setInterval:()=>1,clearInterval(){},setTimeout:(fn,ms)=>{if(ms===40)fn();return 1},clearTimeout(){}};
vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui.js'),'utf8').replace("render();if(!restored)","window.workbenchTest={getGame:()=>s,offerPreview,lineCanPlace};render();if(!restored)"),ctx);
function click(action,more={}){let el={dataset:{action,...more},closest:q=>q==='[data-action]'?el:null,matches:()=>false};listeners.click({target:el,preventDefault(){},stopPropagation(){}})}
function change(id,value){elem('#'+id).value=value;listeners.change({target:{id,value,classList:{contains:()=>false}}});}
function input(id,value){elem('#'+id).value=value;listeners.input({target:{id,value,selectionStart:String(value).length,dataset:{}}});}
elem('#new-team').value='PRO-TOR';elem('#new-gm').value='UI GM';elem('#new-seed').value='7891';click('new-confirm');
const ui=ctx.window.workbenchTest,s=ui.getGame(),app=()=>elem('#app').innerHTML,modal=()=>elem('#modal').innerHTML,save=()=>JSON.parse(storage['rink-office-save-v1']);


let l=E.lineup(s,s.club);s.teams[s.club].lineup=JSON.parse(JSON.stringify(l));let hurt=s.players[l.F[0]];
injureNext=true;change('advance-dropdown','30');assert.equal(s.day,1);assert(modal().includes('Injury · lineup decision')&&modal().includes(hurt.name)&&modal().includes('Edit lines manually')&&modal().includes('Auto-resolve'));
assert.equal(E.pendingLineInjuries(save()).length,1);
click('close-modal');let previous=advances.length;click('day');assert.equal(advances.length,previous);assert(modal().includes('Injury · lineup decision'));
click('injury-auto');assert(!modal());assert.equal(E.pendingLineInjuries(save()).length,0);assert.equal(save().teams[s.club].lineup.F[0],hurt.id);assert(!E.lineup(s,s.club).F.includes(hurt.id));
hurt.injury=0;assert.equal(E.lineup(s,s.club).F[0],hurt.id);
l=E.lineup(s,s.club);addInjury(s,l.F[1],l);addInjury(s,l.D[0],l);click('nav',{to:'home'});assert(modal().includes('Injuries · lineup decision'));click('injury-manual');assert(!modal());assert(app().includes('Forward lines')&&app().includes('Defensive pairings')&&app().includes('Penalty kill')&&app().includes('Affiliate roster'));assert.equal(E.pendingLineInjuries(save()).length,0);
assert(app().includes('Expected · ')||app().includes('Underused · '));
// Watching a replay defers the injury decision until its conclusion.
for(let x of E.roster(s,s.club))x.injury=0;click('nav',{to:'home'});click('watch');assert(app().includes('Live gamecast'));assert(!modal());assert.equal(E.pendingLineInjuries(save()).length,1);click('live-final');assert(modal().includes('Injury · lineup decision'));click('injury-auto');assert(!modal());assert.equal(E.pendingLineInjuries(save()).length,0);
console.log('PASS injury popup, persisted decision, pause on advance, dismiss/re-prompt, auto preserve healthy manual slots, multiple injuries, manual opens all units, contextual lineup labels.');
