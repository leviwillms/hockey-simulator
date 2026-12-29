const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),E=require('../src/engine');
const data={rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json'),logos:require('../data/logos.json')};
const source=fs.readFileSync(require.resolve('../src/ui.js'),'utf8').replace("render();if(!restored)","window.appearanceTest={getGame:()=>s,getAppearance:()=>({...appearance}),palette:()=>({...franchiseAccents})};render();if(!restored)");
const key='rink-office-appearance-v1',storage={};
function openApp(store=storage,blocked=false){
 let elements={},listeners={},attrs={},vars={};
 const elem=id=>elements[id]||(elements[id]={innerHTML:'',textContent:'',className:'',style:{},value:'',focus(){},setSelectionRange(){},click(){}});
 const root={setAttribute(k,v){attrs[k]=v},style:{setProperty(k,v){vars[k]=v}}};
 const doc={documentElement:root,querySelector:elem,getElementById:elem,addEventListener:(k,f)=>listeners[k]=f,body:{appendChild(){}}};
 const ctx={Engine:E,RinkCareer:require('../src/career'),document:doc,window:{RINK_DATA:data,scrollTo(){}},localStorage:{getItem:k=>{if(blocked)throw Error('Unavailable');return store[k]},setItem:(k,v)=>{if(blocked)throw Error('Unavailable');store[k]=v},removeItem:k=>delete store[k]},console,Date,JSON,Promise,setInterval:()=>1,clearInterval(){},setTimeout:(fn,ms)=>{if(ms===40)fn();return 1},clearTimeout(){}};
 vm.runInNewContext(source,ctx);
 function click(action,more={}){let el={dataset:{action,...more},closest:q=>q==='[data-action]'?el:null,matches:()=>false};listeners.click({target:el,preventDefault(){},stopPropagation(){}})}
 function change(id,value){elem('#'+id).value=value;listeners.change({target:{id,value,classList:{contains:()=>false}}});}
 function create(team){click('new');elem('#new-team').value=team;elem('#new-gm').value='Theme GM';elem('#new-seed').value='7891';click('new-confirm');}
 return {attrs,vars,create,click,change,app:()=>elem('#app').innerHTML,game:ctx.window.appearanceTest.getGame,appearance:ctx.window.appearanceTest.getAppearance,palette:ctx.window.appearanceTest.palette};
}
let app=openApp();
assert.equal(app.attrs['data-ui-theme'],'modern');assert.equal(app.attrs['data-ui-accent'],'fixed');assert.equal(app.vars['--ui-accent'],'#40D5C5');
app.create('PRO-SJS');app.click('nav',{to:'settings'});
assert(app.app().includes('id="ui-theme"')&&app.app().includes('id="ui-accent"'));
assert(app.app().includes('Vintage Arena')&&app.app().includes('value="vintage"'));
let baseline=JSON.stringify(app.game());
assert(app.app().includes('id="ui-portraits"'));app.change('ui-portraits','silhouettes');assert.equal(JSON.parse(storage[key]).portraits,'silhouettes');assert.equal(app.appearance().portraits,'silhouettes');
app.change('ui-theme','vintage');assert.equal(app.attrs['data-ui-theme'],'vintage');assert.equal(app.attrs['data-ui-accent'],'fixed');assert.equal(app.vars['--ui-accent'],'#E9BC68');assert(app.app().includes('Fixed · brass gold'));
app.change('ui-accent','franchise');assert.equal(app.vars['--ui-accent'],'#59D9C4');assert.equal(app.attrs['data-ui-theme'],'vintage');
assert.equal(JSON.parse(storage[key]).theme,'vintage');
app.change('ui-accent','fixed');assert.equal(app.vars['--ui-accent'],'#E9BC68');

app.change('ui-theme','retro');assert.equal(app.attrs['data-ui-theme'],'retro');assert.equal(app.attrs['data-ui-accent'],'fixed');assert.equal(app.vars['--ui-accent'],'#59D9C4');
app.change('ui-accent','franchise');assert.equal(app.attrs['data-ui-accent'],'franchise');assert.equal(app.vars['--ui-accent'],'#59D9C4');
app.change('ui-theme','modern');assert.equal(app.attrs['data-ui-theme'],'modern');assert.equal(app.attrs['data-ui-accent'],'franchise');assert.equal(app.vars['--ui-accent'],'#59D9C4');
assert.equal(JSON.stringify(app.game()),baseline,'visual preference must not mutate simulation state');
assert.equal(JSON.parse(storage[key]).accent,'franchise');assert.equal(JSON.parse(storage[key]).theme,'modern');
app.click('nav',{to:'trade'});app.change('trade-team','PRO-MTL');assert.equal(app.vars['--ui-accent'],'#59D9C4','browsed partner does not change managed team accent');
app.create('PRO-TOR');assert.equal(app.game().club,'PRO-TOR');assert.equal(app.attrs['data-ui-accent'],'franchise');assert.equal(app.vars['--ui-accent'],'#84ADFF');
app.click('nav',{to:'settings'});app.change('ui-theme','retro');assert.equal(app.vars['--ui-accent'],'#84ADFF');assert.equal(app.attrs['data-ui-theme'],'retro');
let reload=openApp();assert.equal(reload.appearance().portraits,'silhouettes');assert.equal(reload.game().club,'PRO-TOR');assert.equal(reload.attrs['data-ui-theme'],'retro');assert.equal(reload.attrs['data-ui-accent'],'franchise');assert.equal(reload.vars['--ui-accent'],'#84ADFF');
reload.click('nav',{to:'settings'});reload.change('ui-accent','fixed');assert.equal(reload.vars['--ui-accent'],'#59D9C4');assert.equal(reload.attrs['data-ui-theme'],'retro');
reload.change('ui-theme','vintage');reload.change('ui-accent','franchise');
let vintageReload=openApp();assert.equal(vintageReload.attrs['data-ui-theme'],'vintage');assert.equal(vintageReload.attrs['data-ui-accent'],'franchise');assert.equal(vintageReload.vars['--ui-accent'],'#84ADFF');
vintageReload.click('nav',{to:'settings'});vintageReload.change('ui-accent','fixed');assert.equal(vintageReload.vars['--ui-accent'],'#E9BC68');
const invalid=openApp({[key]:'{"theme":"hacked","accent":false}'});assert.equal(invalid.attrs['data-ui-theme'],'modern');assert.equal(invalid.attrs['data-ui-accent'],'fixed');
let denied=openApp({},true);denied.click('nav',{to:'settings'});denied.change('ui-theme','retro');assert.equal(denied.attrs['data-ui-theme'],'retro','storage denial does not disable live switching');
denied.change('ui-theme','vintage');assert.equal(denied.attrs['data-ui-theme'],'vintage');assert.equal(denied.vars['--ui-accent'],'#E9BC68');
const badTheme=openApp({[key]:'{"theme":["vintage"],"accent":"fixed"}'});assert.equal(badTheme.attrs['data-ui-theme'],'modern');
const colors=reload.palette();const teams=Object.keys(data.rosters);assert.equal(teams.length,32);for(const abbr of teams)assert(/^#[0-9A-F]{6}$/.test(colors[abbr]),'missing color '+abbr);
function lum(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0)}
for(const [abbr,color] of Object.entries(colors)){assert((lum(color)+.05)/(lum('#092323')+.05)>=4.5,'primary action foreground contrast '+abbr);assert((lum(color)+.05)/(lum('#24364b')+.05)>=4.5,'accent on retro raised background '+abbr);assert((lum(color)+.05)/(lum('#37342d')+.05)>=4.5,'accent on vintage raised background '+abbr);assert((lum(color)+.05)/(lum('#241c0e')+.05)>=4.5,'vintage primary action contrast '+abbr);}
const html=fs.readFileSync(require.resolve('../Rink-Office.html'),'utf8');for(const font of ['Rink Inter','Rink Condensed','Rink Mono','Rink Pixel'])assert(html.includes('@font-face{font-family:"'+font+'";src:url(data:font/ttf;base64,'),'embedded offline font '+font);assert(html.includes('data-ui-theme="retro"'));assert(html.includes('data-ui-theme="vintage"'));assert(html.includes('--bg:#201e1a;--side:#171714;--panel:#2b2924'));
console.log('PASS appearance: independent settings, defaults, persistence, live switching, saved franchise reload, dynamic managed-team colours, corrupt/blocked storage, no simulation mutation, all 32 club colours, contrast, embedded offline fonts.');
