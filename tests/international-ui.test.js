const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),E=require('../src/engine'),C=require('../src/career');
const data={wjcRosters:require('../data/iihf-2027-roster-snapshot.json'),federationEvidence:require('../data/federation-evidence.json'),chlClubs:require('../data/official-chl-clubs.json'),leagueDirectory:require('../data/other-league-directory.json'),contractEvidence:require('../data/official-contract-evidence.json'),historical:require('../data/historical-player-index.json'),pickAudit:require('../data/pick-ownership-audit.json'),pickEvidence:require('../data/pick-condition-evidence.json'),rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json'),logos:require('../data/logos.json')};
const s=E.newGame(71282,'PRO-SJS','WJC UI test',data);let dates=E.international.dates(s.year);s.day=dates.announce-1;E.fillRoster(s,s.club);assert(E.advanceDay(s));
let e=s.international.editions[2027];
// An existing save may have no age snapshots. Verify the roster and
// player profile match even when the edition/birth-year difference does not.
const ageNation=Object.keys(e.rosters)[0],ageId=e.rosters[ageNation][0],agePlayer=s.players[ageId];
delete e.rosterInfo[ageId].age;
let storage={'rink-office-save-v1':JSON.stringify(s)};
const els={},listeners={},elem=id=>els[id]||(els[id]={innerHTML:'',textContent:'',className:'',style:{},value:'',focus(){},setSelectionRange(){},click(){}});
const doc={querySelector:elem,getElementById:elem,addEventListener:(k,fn)=>listeners[k]=fn,body:{appendChild(){}}};
const ctx={Engine:E,RinkCareer:C,document:doc,window:{RINK_DATA:data,scrollTo(){}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},console,Date,JSON,Promise,setInterval:()=>1,clearInterval(){},setTimeout:(fn,ms)=>{if(ms===40)fn();return 1},clearTimeout(){}};
vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui.js'),'utf8'),ctx);
function click(action,more={}){let el={dataset:{action,...more},closest:q=>q==='[data-action]'?el:null,matches:()=>false};listeners.click({target:el,preventDefault(){},stopPropagation(){}});}
click('nav',{to:'international'});assert(elem('#app').innerHTML.includes('Schedule & results'));assert(elem('#app').innerHTML.includes('Draft watch'));assert(elem('#app').innerHTML.includes('data-action="wjc-watch"'));
click('wjc-nation',{nation:ageNation});let ageRow=elem('#app').innerHTML.split('<tr>').find(row=>row.includes('data-id="'+ageId+'"')&&row.includes('<td>'+agePlayer.pos+'</td>'));assert(ageRow&&ageRow.includes('<td>'+agePlayer.pos+'</td><td>'+agePlayer.age+'</td>'),'roster age matches player season age');
click('player-profile',{id:ageId});assert(elem('#app').innerHTML.includes('Age '+agePlayer.age+' ·'));click('profile-back');
let f=e.fixtures[0];click('wjc-watch',{id:f.id,year:'2027'});assert(elem('#modal').innerHTML.includes('World Juniors gamecast'));assert(elem('#wjc-replay-body').innerHTML.includes('Game clock'));click('wjc-pause');click('wjc-finish');assert(elem('#wjc-replay-body').innerHTML.includes('FINAL'));let after=JSON.parse(storage['rink-office-save-v1']);let stored=after.international.editions[2027].fixtures.find(g=>g.id===f.id);assert(stored.played);assert(elem('#wjc-replay-body').innerHTML.includes(stored.hg+' – '+stored.ag));
click('wjc-game',{id:f.id,year:'2027'});assert(elem('#modal').innerHTML.includes('Scoring summary'));assert(elem('#modal').innerHTML.includes('SV%'));
const pid=stored.box[stored.home][0].id;click('player-profile',{id:pid});assert(elem('#app').innerHTML.includes('data-league="WJC-20"'));assert(elem('#app').innerHTML.includes('data-total-league="WJC-20"'));assert(elem('#app').innerHTML.includes('At World Juniors'));
click('profile-back');click('wjc-replay',{id:f.id,year:'2027'});click('wjc-finish');assert.equal(JSON.stringify(JSON.parse(storage['rink-office-save-v1']).international.editions[2027].fixtures.find(g=>g.id===f.id)),JSON.stringify(stored));click('close-modal');console.log('PASS scheduled Watch, replay clock/final, boxscore, WJC career row/totals, release badge, view cannot change saved result.');
