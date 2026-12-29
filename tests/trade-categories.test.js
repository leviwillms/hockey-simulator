const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),E=require('../src/engine');
const data={rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json'),logos:require('../data/logos.json')};
let elements={},listeners={},storage={};
const elem=id=>elements[id]||(elements[id]={innerHTML:'',textContent:'',className:'',style:{},value:'',focus(){},setSelectionRange(){},click(){}});
const doc={querySelector:elem,getElementById:elem,addEventListener:(k,f)=>listeners[k]=f,body:{appendChild(){}}};
const ctx={Engine:E,RinkCareer:require('../src/career'),document:doc,window:{RINK_DATA:data,scrollTo(){}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},console,Date,JSON,Promise,setInterval:()=>1,clearInterval(){},setTimeout:(fn,ms)=>{if(ms===40)fn();return 1},clearTimeout(){}};
vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui.js'),'utf8').replace("render();if(!restored)","window.tradeCategoryTest={getGame:()=>s};render();if(!restored)"),ctx);
function click(action,more={}){let el={dataset:{action,...more},closest:q=>q==='[data-action]'?el:null,matches:()=>false};listeners.click({target:el,preventDefault(){},stopPropagation(){}})}
function change(id,value){elem('#'+id).value=value;listeners.change({target:{id,value,classList:{contains:()=>false}}});}
elem('#new-team').value='PRO-SJS';elem('#new-gm').value='Trade GM';elem('#new-seed').value='7891';click('new-confirm');
const game=ctx.window.tradeCategoryTest.getGame(),app=()=>elem('#app').innerHTML;
function rows(side){const html=app().split('data-trade-side="'+side+'"')[1].split('</table>')[0];return [...html.matchAll(/<tr class="clickable[^"]*" data-action="asset"[^>]+>/g)].map(m=>{let a=Object.fromEntries([...m[0].matchAll(/data-([\w-]+)="([^"]*)"/g)].map(a=>[a[1],a[2]]));return {...a,value:Number(a.value),year:Number(a.year)}})}
function checkPicks(direction=1,valueDir=-1){for(let side of ['offer','ask']){const r=rows(side);assert(r.length>0);assert(r.every(x=>x['asset-type']==='pick'));for(let i=1;i<r.length;i++){assert(direction*(r[i].year-r[i-1].year)>=0,'year grouping');if(r[i].year===r[i-1].year)assert(valueDir*(r[i].value-r[i-1].value)>=-0.001,'value sort within year')}}}
click('nav',{to:'trade'});change('trade-team','PRO-MTL');
for(let side of ['offer','ask']){const r=rows(side);assert(r.length);assert(r.every(x=>x['asset-type']==='player'&&x.position!=='G'));assert(r.every((x,i)=>i===0||r[i-1].value>=x.value));}
const player=rows('offer')[0];click('asset',{side:'offer',id:player.id});change('trade-position','C');change('trade-kind','pick');checkPicks();
let pick=rows('offer')[0];click('asset',{side:'offer',id:pick.id});assert(app().includes('data-selected-id="'+player.id+'"'));assert(app().includes('data-selected-id="'+pick.id+'"'));
change('trade-sort','value-asc');checkPicks(1,1);change('trade-sort','year-desc');checkPicks(-1,-1);
change('trade-kind','Skaters');assert(rows('offer').every(x=>x['asset-type']==='player'&&x.position!=='G'));assert(app().includes('data-selected-id="'+pick.id+'"'));
change('trade-kind','Goalies');assert(rows('offer').length&&rows('offer').every(x=>x.position==='G'));change('trade-kind','Rights');assert(rows('offer').every(x=>!E.underContract(game,game.players[x.id])));click('trade-reset-filters');assert(rows('offer').every(x=>x.position!=='G'&&x['asset-type']==='player'));assert(app().includes('data-selected-id="'+pick.id+'"'));
change('trade-kind','pick');checkPicks();click('trade-col-sort',{side:'offer',key:'year'});assert(rows('offer')[0].year>rows('offer').at(-1).year);assert(rows('ask')[0].year<rows('ask').at(-1).year);
console.log('PASS skaters default; goalies and rights filters; year-first per-year pick value ordering; independent table sort; category/reset clears incompatible filters; cross-category proposal persists.');


// The shared package meters must be correct even when an asset is hidden by a
// category, a side is empty, retention is applied, or an offer is cleared.
function meter(side){
 const m=app().match(new RegExp('data-package-side="'+side+'" data-package-value="([0-9.]+)" data-package-scale="([0-9.]+)".*?<i style="width:([0-9.]+)%"','s'));
 assert(m,'package meter should exist');return {value:Number(m[1]),scale:Number(m[2]),width:Number(m[3])};
}
function compareMeters(offer,ask,retention={}){
 const evaluation=E.evaluateTrade(game,'PRO-SJS','PRO-MTL',offer,ask,retention);
 const a=meter('offer'),b=meter('ask');assert.equal(a.value,evaluation.received);assert.equal(b.value,evaluation.sent);assert.equal(a.scale,b.scale);
 assert(a.scale>=200&&a.scale>=a.value&&a.scale>=b.value);assert(Math.abs(a.width-a.value/a.scale*100)<.001);assert(Math.abs(b.width-b.value/b.scale*100)<.001);
}
click('clear-trade');compareMeters([],[]);
change('trade-kind','Skaters');
const send=rows('offer').find(r=>E.underContract(game,game.players[r.id])),receive=rows('ask').find(r=>E.underContract(game,game.players[r.id]));assert(send&&receive);
click('asset',{side:'offer',id:send.id});compareMeters([send.id],[]);
click('asset',{side:'ask',id:receive.id});compareMeters([send.id],[receive.id]);
listeners.change({target:{id:'',value:'25',dataset:{id:send.id},matches:q=>q==='.retention-select'}});
compareMeters([send.id],[receive.id],{[send.id]:25});
change('trade-kind','pick');compareMeters([send.id],[receive.id],{[send.id]:25});
const draft=rows('offer')[0];click('asset',{side:'offer',id:draft.id});compareMeters([send.id,draft.id],[receive.id],{[send.id]:25});
click('asset',{side:'offer',id:send.id});compareMeters([draft.id],[receive.id]);
click('clear-trade');compareMeters([],[]);
console.log('PASS package totals share an accurate scale, update for one-sided offers, multiple categories, salary retention, removal and reset; evaluator totals are authoritative.');

// One club's category and sort is independent of the other; chosen assets
// remain selected and the valuation dock uses the same exact engine totals.
change('trade-kind','Skaters');
const lhs=rows('offer')[0],rhs=rows('ask')[0];click('asset',{side:'offer',id:lhs.id});click('asset',{side:'ask',id:rhs.id});
click('trade-side-category',{side:'offer',kind:'pick'});
assert(rows('offer').every(x=>x['asset-type']==='pick'));assert(rows('ask').every(x=>x['asset-type']==='player'&&x.position!=='G'));
assert(rows('offer').every((x,i,a)=>!i||x.year>a[i-1].year||x.year===a[i-1].year&&x.value<=a[i-1].value));
assert(app().includes('data-selected-id="'+lhs.id+'"')&&app().includes('data-selected-id="'+rhs.id+'"'));compareMeters([lhs.id],[rhs.id]);
click('trade-side-category',{side:'ask',kind:'Goalies'});assert(rows('ask').every(x=>x.position==='G'));assert(rows('offer').every(x=>x['asset-type']==='pick'));
click('trade-col-sort',{side:'offer',key:'year'});assert(rows('offer')[0].year>rows('offer').at(-1).year);
change('trade-side-kind-ask','Rights');assert(rows('ask').every(x=>!E.underContract(game,game.players[x.id])));assert(rows('offer').every(x=>x['asset-type']==='pick'));
assert(app().includes('trade-value-dock'));compareMeters([lhs.id],[rhs.id]);click('clear-trade');compareMeters([],[]);
console.log('PASS independent category tabs, side sorting, mixed picks/players, persistent packages and sticky valuation comparison.');
// Playstyle column uses the same classifier as lineups, supports sorting and
// filtering on each club, and uses goalie-specific styles rather than skater types.
change('trade-kind','Skaters');
for(let side of ['offer','ask']){
 let r=rows(side);assert(r.length&&r.every(x=>x.playstyle===E.playerRole(game.players[x.id])));assert(app().includes('trade-filter-'+side+'-playstyle'));
 click('trade-col-sort',{side,key:'playstyle'});let order=rows(side);assert(order.every((x,i)=>!i||order[i-1].playstyle.localeCompare(x.playstyle)>=0)||order.every((x,i)=>!i||order[i-1].playstyle.localeCompare(x.playstyle)<=0));
 let style=order[0].playstyle;listeners.input({target:{id:'trade-filter-'+side+'-playstyle',value:style,selectionStart:style.length,dataset:{tradeFilter:'playstyle',side}}});
 assert(rows(side).length&&rows(side).every(x=>x.playstyle===style));
 listeners.input({target:{id:'trade-filter-'+side+'-playstyle',value:'',selectionStart:0,dataset:{tradeFilter:'playstyle',side}}});
}
change('trade-kind','Goalies');assert(rows('offer').every(x=>x.playstyle===game.players[x.id].goalieStyle));
change('trade-kind','pick');assert(!app().includes('trade-filter-offer-playstyle'));
console.log('PASS playstyle on both trade sides, sortable and independently filterable, goalie-specific classification, no pick column.');
change('trade-kind','Skaters');
listeners.input({target:{id:'trade-filter-offer-position',value:'center',selectionStart:6,dataset:{tradeFilter:'position',side:'offer'}}});
assert(rows('offer').length&&rows('offer').every(x=>x.position==='C'));
const center=rows('offer')[0];click('player-profile',{id:center.id});assert(app().includes('profile-playing-role')&&app().includes('Center (C)')&&app().includes(E.playerRole(game.players[center.id])));click('profile-back');
console.log('PASS full-name position filter and player profile primary position/playstyle.');
