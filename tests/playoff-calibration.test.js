// The postseason chance distribution must not alter regular-season,
// international, shorthanded, power-play or empty-net attempts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const file=path.resolve(__dirname,'../src/engine.js'),src=fs.readFileSync(file,'utf8'),marker='return {scouting:Scouting,';
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src.replace(marker,'return {shotDanger,auditGame:recordGame,auditRsMap:rsMap,scouting:Scouting,'),file);
const E=m.exports;
const rate=(tight)=>Array.from({length:10000},(_,i)=>E.shotDanger((i+.5)/10000,tight)).reduce((a,x)=>(a[x]=(a[x]||0)+1,a),{});
assert.deepEqual(rate(false),{'0.51':4300,'0.99':3500,'1.95':2200});

assert.deepEqual(rate(true),{'0.51':4550,'0.99':3600,'1.95':1850});
assert.equal(E.shotDanger(.43,false),.99);assert.equal(E.shotDanger(.43,true),.51);
assert.equal(E.shotDanger(.79,false),1.95);assert.equal(E.shotDanger(.79,true),.99);
assert(src.includes('const tighter=pro&&playoff&&!pp&&!short&&!empty;'));
const before=src.replace('const tighter=pro&&playoff&&!pp&&!short&&!empty;','const tighter=false;');
const original=new Module(file,module);original.filename=file;original.paths=Module._nodeModulePaths(path.dirname(file));original._compile(before.replace(marker,'return {auditGame:recordGame,auditRsMap:rsMap,scouting:Scouting,'),file);
const B=original.exports,s=E.newGame(8124,'PRO-SJS'),other=structuredClone(s);
const g=s.schedule.find(x=>x.league==='PRO');
const a=E.auditGame(s,structuredClone(g),E.auditRsMap(s)),b=B.auditGame(other,structuredClone(g),B.auditRsMap(other));
assert.deepEqual(a,b);assert.deepEqual(s.teams[a.home].record,other.teams[a.home].record);
const reg=structuredClone(s.teams[a.home].record);
const po=E.auditGame(s,{id:'audit-po',home:a.home,away:a.away,day:198,league:'PRO',playoffManaged:true},E.auditRsMap(s),true);
assert.equal(po.scoringVersion,12);assert.equal(a.scoringVersion,11);assert(!po.shootout);
assert.equal(po.hg,po.hockeyGoalsH);assert.equal(po.ag,po.hockeyGoalsA);assert(po.shotsH>=po.hg&&po.shotsA>=po.ag);
assert.deepEqual(s.teams[a.home].record,reg);
assert.equal(s.teams[a.home].playoffRecord.hockeyGF,po.hg);
console.log('PASS calibrated playoff chance mix, unchanged regular game, version and postseason shot/goal conservation.');
