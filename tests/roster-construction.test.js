// NHL deployment is a distribution of opportunities, not a championship boost.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const file=path.resolve(__dirname,'../src/engine.js'),src=fs.readFileSync(file,'utf8'),marker='return {scouting:Scouting,';
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src.replace(marker,'return {evenStrengthForwardShares,deployment,auditGame:recordGame,auditRsMap:rsMap,scouting:Scouting,'),file);
const E=m.exports,nhl={nhlDeployment:true},ordinary={nhlDeployment:false},junior={juniorCalibrated:true,nhlDeployment:true};
assert.deepEqual(E.evenStrengthForwardShares(nhl),[.35,.28,.22,.15]);
assert.deepEqual(E.evenStrengthForwardShares(ordinary),[.385,.285,.205,.125]);
assert.deepEqual(E.evenStrengthForwardShares(junior),[.32,.27,.23,.18]);
for(const t of [nhl,ordinary,junior])assert(Math.abs(E.evenStrengthForwardShares(t).reduce((a,b)=>a+b,0)-1)<1e-9);
const F=Array.from({length:12},(_,i)=>'f'+i),D=Array.from({length:6},(_,i)=>'d'+i),units={F,D,PP:[...F.slice(0,3),...D.slice(0,2),...F.slice(3,6),...D.slice(2,4)],PK:[...F.slice(6,8),...D.slice(0,2),...F.slice(9,11),...D.slice(2,4)]};
const ids=[...F,...D],lookup=new Map(ids.map(id=>[id,{id,ovr:80}])),rates=Object.fromEntries(ids.map(id=>[id,true])),side={units,lookup,rates,sk:[...lookup.values()]};
const count=Array(4).fill(0),s={rng:7219,seed:32,year:2026};
for(let i=0;i<30000;i++){const chosen=E.deployment(s,{...side,nhlDeployment:true});count[Math.floor(+chosen[0].id.slice(1)/3)]++;}
for(let i=0;i<4;i++)assert(Math.abs(count[i]/30000-E.evenStrengthForwardShares(nhl)[i])<.012);
for(const args of [[true,false,false],[false,false,true],[false,true,false]]){
 for(let i=1;i<=100;i++){
  const a=E.deployment({rng:i,seed:32,year:2026},{...side,nhlDeployment:true},...args);
  const b=E.deployment({rng:i,seed:32,year:2026},{...side,nhlDeployment:false},...args);
  assert.deepEqual(a,b,'special team / 3-on-3 selection is unchanged');
 }
}
// The helper only affects NHL even-strength selection; identical non-NHL
// game with the old shares must be byte equivalent (including RNG/box score).
const old=new Module(file,module);old.filename=file;old.paths=m.paths;old._compile(src.replace('const NHL_EV_FORWARD_SHARES=[.35,.28,.22,.15];','const NHL_EV_FORWARD_SHARES=[.385,.285,.205,.125];').replace(marker,'return {auditGame:recordGame,auditRsMap:rsMap,scouting:Scouting,'),file);const B=old.exports;
const game=E.newGame(347193,'PRO-SJS'),copy=structuredClone(game),fixture=game.schedule.find(g=>g.league==='DEV');
assert(fixture);
const a=E.auditGame(game,structuredClone(fixture),E.auditRsMap(game)),b=B.auditGame(copy,structuredClone(fixture),B.auditRsMap(copy));
assert.deepEqual(a,b);assert.equal(a.scoringVersion,7);assert.equal(game.rng,copy.rng);
console.log('PASS NHL forward deployment shares, unchanged special teams/3v3/non-NHL game, version and reproducible sampling.');
