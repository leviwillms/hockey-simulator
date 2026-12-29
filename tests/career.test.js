const assert=require('node:assert/strict'),C=require('../src/career'),E=require('../src/engine'),data=require('../data/historical-player-index.json');
const h=data.players['connormcdavid|1997-01-13'],teams={EDM:{city:'Edmonton',name:'Oilers',league:'PRO'},TOR:{city:'Toronto',name:'Maple Leafs',league:'PRO'},BAK:{city:'Bakersfield',name:'Condors',league:'DEV'}};
const st=(gp,g,a)=>({gp,g,a,pts:g+a,pim:0,shots:0});
let p={pos:'C',stats:st(0,0,0),team:'EDM',history:[]},rows=C.build(h,p,2026,teams),t=C.totals(rows,false).find(x=>x.league==='NHL');
assert.equal(t.regular.gp,794);assert.equal(t.regular.g,409);assert.equal(t.regular.a,811);assert.equal(t.regular.pts,1220);assert.equal(t.playoffs.pts,156);assert.equal(t.playoffs.gp,102);
assert(rows.some(x=>x.league==='OHL'&&x.playoffs?.gp===20&&x.regular.gp===47));
assert(!rows.some(x=>x.kind==='historical'&&x.year>=2026));
p={...p,team:'TOR',stats:st(30,12,23),leagueStats:{PRO:st(25,10,20),DEV:st(5,2,3)},clubStats:{EDM:st(15,5,12),TOR:st(10,5,8),BAK:st(5,2,3)},playoffStats:st(3,2,2),playoffClubStats:{TOR:st(3,2,2)}};
rows=C.build(h,p,2026,teams);t=C.totals(rows,false).find(x=>x.league==='NHL');assert.equal(t.regular.gp,819);assert.equal(t.regular.pts,1250);assert.equal(t.playoffs.pts,160);assert.equal(rows.find(x=>x.year===2026&&x.team==='Toronto Maple Leafs').playoffs.gp,3);
assert.equal(C.totals(rows,false).find(x=>x.league==='AHL').regular.gp,5);
const unallocated=C.build(h,{...p,leagueStats:null,clubStats:null},2026,teams);assert(unallocated.some(x=>x.league==='Unallocated'));assert.equal(C.totals(unallocated,false).find(x=>x.league==='NHL').regular.gp,794);
const f=data.players['frederikandersen|1989-10-02'];const goalie=C.totals(C.build(f,{pos:'G',history:[]},2026,{}),true).find(x=>x.league==='NHL');assert(Math.abs(goalie.regular.sv-(1-goalie.regular.ga/goalie.regular.sa))<1e-10);assert(Math.abs(goalie.regular.gaa-goalie.regular.ga*60/goalie.regular.toi)<1e-10);
const exceptional={id:'p100',pos:'C',ovr:96,pot:99,age:29,transcendent:true,development:{establishedAt:27,peakOvr:96}};assert.equal(E.displayPotential(exceptional).tier,'One of One');assert.notEqual(E.potentialReport({...exceptional,transcendent:true},3).tier,'One of One');let ordinary={...exceptional,transcendent:false};assert.equal(E.legendImpact({seed:1,year:2026},ordinary),0);assert(E.legendImpact({seed:1,year:2026},exceptional)>0);
let fake={seed:123,year:2045,nextLegendDraftYear:2046,players:{p1:{id:'p1',pos:'D',pot:96,ovr:72,age:17},p2:{id:'p2',pos:'G',pot:93,ovr:70,age:17}},draftClass:['p1','p2']};E.legendaryProspect(fake);assert.equal(fake.players.p1.transcendent,true);assert.equal(fake.players.p1.pot,99);assert(fake.nextLegendDraftYear>=2065&&fake.nextLegendDraftYear<=2077);E.legendaryProspect(fake);assert.equal(Object.values(fake.players).filter(x=>x.transcendent).length,1);
console.log('PASS unified career — pre-start cutoff, McDavid audited totals, trade/league/playoff splits, weighted goalie ratios, rare potential and draft interval.');

// Stanley Cup indicator, left-of-playoffs team row; only actual winning club / season.
const crosby=data.players['sidneycrosby|1987-08-07'];
assert.deepEqual(C.build(crosby,{pos:'C',history:[]},2026,{}).filter(x=>x.stanleyCup).map(x=>x.year),[2008,2015,2016]);
assert.equal(C.build(h,{pos:'C',history:[]},2026,{}).filter(x=>x.stanleyCup).length,0);
let testPlayer={...p,id:'fixture'};
let flagged=C.build(null,testPlayer,2026,teams,[{year:2026,champion:'TOR',championPlayerIds:['fixture']}]);
assert.equal(flagged.filter(x=>x.stanleyCup).length,1);assert.equal(flagged.find(x=>x.stanleyCup).team,'Toronto Maple Leafs');
assert.equal(C.build(null,testPlayer,2026,teams,[{year:2026,champion:'EDM'}]).filter(x=>x.stanleyCup).length,0); // traded before playoffs
assert.equal(C.build(null,testPlayer,2026,teams,[{year:2027,champion:'TOR'}]).filter(x=>x.stanleyCup).length,0); // wrong year
let scratched={...testPlayer,playoffStats:st(0,0,0),playoffClubStats:{}};
assert.equal(C.build(null,scratched,2026,teams,[{year:2026,champion:'TOR',championPlayerIds:['fixture']}]).filter(x=>x.stanleyCup).length,1);
assert.equal(C.build(null,scratched,2026,teams,[{year:2026,champion:'TOR',championPlayerIds:[]}]).filter(x=>x.stanleyCup).length,0);
assert.equal(C.build(null,testPlayer,2026,teams,[{year:2026,champion:'TOR'}]).filter(x=>x.stanleyCup).length,1); // legacy playoffs splits
console.log('PASS Stanley Cup marker — historical champions, simulated winners, traded players, confirmed scratched roster and season matching.');
