// Execute the real UI in a minimal DOM to verify the shared design's controls.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const E=require('../src/engine'),C=require('../src/career');
const data={rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json'),logos:require('../data/logos.json')};
const game=E.newGame(45671,'PRO-SJS','Design test',data),storage={'rink-office-save-v1':JSON.stringify(game)},els={},listeners={};
const elem=id=>els[id]||(els[id]={innerHTML:'',textContent:'',className:'',style:{},value:'',scrollTop:0,scrollLeft:0,focus(){},setSelectionRange(){},setAttribute(){},click(){}});
let scrolledTo=0;const doc={querySelector:elem,getElementById:elem,addEventListener:(k,f)=>listeners[k]=f,body:{appendChild(){}}};
const ctx={Engine:E,RinkCareer:C,document:doc,window:{RINK_DATA:data,scrollY:320,scrollTo({top}){scrolledTo=top}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},console,Date,JSON,Promise,setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){}};
let js=fs.readFileSync(require.resolve('../src/ui.js'),'utf8').replace("render();if(!restored)","window.designTest={state:()=>s,view:()=>view};render();if(!restored)");
vm.runInNewContext(js,ctx);
const app=()=>elem('#app').innerHTML,modal=()=>elem('#modal').innerHTML;
function click(action,more={}){let el={dataset:{action,...more},closest:q=>q==='[data-action]'?el:null,matches:()=>false};listeners.click({target:el,preventDefault(){},stopPropagation(){}});}
function change(id,value){listeners.change({target:{id,value,classList:{contains:()=>false}}});}
function sideSearch(side,value){listeners.input({target:{id:'trade-side-search-'+side,value,selectionStart:value.length,dataset:{tradeSideSearch:side}}});}
const state=ctx.window.designTest.state(),initial=JSON.stringify(state);
assert(app().includes('hero-progress-track'));assert(app().includes('aria-label="Regular season games played"'));assert.equal((app().match(/class="calendar-preview /g)||[]).length,9);assert.equal((app().match(/aria-current="date"/g)||[]).length,1);
click('nav',{to:'trade'});assert.equal((app().match(/class="trade-club-metrics"/g)||[]).length,2);
const asset=(tid)=>E.assets(state,tid).find(x=>x.type==='player'&&x.p.pos!=='G'&&E.underContract(state,x.p));
const a=asset(state.club),b=asset('PRO-MTL');assert(a&&b);
click('asset',{side:'offer',id:a.id});click('asset',{side:'ask',id:b.id});
const offer=app().match(/data-package-side="offer" data-package-value="([^"]+)"/)[1];assert(Number(offer)>0);
assert(app().indexOf('trade-offer-scroll')<app().indexOf('id="trade-proposal"'));
assert(app().includes('Cap space after trade'));assert(app().includes('trade-proposal-response'));
sideSearch('offer','NO_MATCH_QQQ');assert(app().includes('selected outside filters'));assert(app().includes('data-id="'+b.id+'"'));assert(app().includes('data-selected-id="'+a.id+'"'));
sideSearch('offer','');elem('#trade-offer-scroll').scrollTop=70;elem('#trade-offer-scroll').scrollLeft=23;
click('player-profile',{id:a.id});assert.equal(ctx.window.designTest.view(),'profile');assert(!modal());assert(app().includes('id="profile-page-title"'));assert(app().includes('profile-career-layout'));assert(app().includes('Contract & role'));assert(app().includes('profile-banner'));assert(app().includes('career-ledger')||app().includes('No recorded games'));
click('contract-modal',{id:a.id});assert(modal().includes('Contract negotiation'));click('close-modal');assert.equal(ctx.window.designTest.view(),'profile');assert(app().includes('id="profile-page-title"'));
click('profile-back');assert.equal(ctx.window.designTest.view(),'trade');assert.equal(scrolledTo,320);assert.equal(elem('#trade-offer-scroll').scrollTop,70);assert.equal(elem('#trade-offer-scroll').scrollLeft,23);assert.equal(app().match(/data-package-side="offer" data-package-value="([^"]+)"/)[1],offer);assert(app().includes('data-selected-id="'+a.id+'"')&&app().includes('data-selected-id="'+b.id+'"'));
click('player-profile',{id:b.id});listeners.keydown({key:'Escape',preventDefault(){}});assert.equal(ctx.window.designTest.view(),'trade');
click('trade-side-category',{side:'offer',kind:'pick'});assert(app().includes('Grouped by draft year'));assert(app().includes('data-selected-id="'+a.id+'"'));
click('nav',{to:'settings'});for(const theme of ['modern','retro','vintage']){change('ui-theme',theme);click('nav',{to:'home'});assert(app().includes('hero-progress-track'));click('nav',{to:'roster'});click('player-profile',{id:a.id});assert(app().includes('profile-sidebar'));click('profile-back');assert.equal(ctx.window.designTest.view(),'roster');click('nav',{to:'settings'});}
assert.equal(JSON.stringify(state),initial,'presentation did not mutate franchise state');
console.log('PASS design fidelity: nine calendar dates, header season progress, club summaries, proposal review, independent search, full-page profile, negotiation dialog, scroll and selection restoration, escape, all themes, no simulation mutation.');
