'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const file=path.resolve(__dirname,'../src/engine.js'),src=fs.readFileSync(file,'utf8'),m=new Module(file,module);
m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));
m._compile(src.replace('return {scouting:Scouting,','return {matchupContext,matchupMatrix,matchupUnits,matchupPlan,sampleMatchup,auditGame:recordGame,auditRsMap:rsMap,strength,scouting:Scouting,'),file);
const E=m.exports,s=E.newGame(712349,'PRO-SJS'),own=s.teams[s.club],r=E.auditRsMap(s),opp=s.leagues.PRO.teams.find(t=>t!==s.club);
const f={id:'match-test',home:s.club,away:opp,day:25,league:'PRO'};
for(const tid of [s.club,opp])for(const p of r[tid]){p.injury=0;p.fatigue=0;}
const l=E.lineup(s,s.club),orig=JSON.stringify(own.lineup),before=s.rng;
assert.equal(E.matchupSettings(own).policy,'auto');
assert(!E.setMatchupStrategy(s,opp,'policy','shutdown'));assert(!E.setMatchupStrategy(s,s.club,'pair',4));assert(!E.setMatchupStrategy(s,s.club,'offensive','bad'));assert(!E.setMatchupStrategy(s,s.club,'policy','bad'));
assert(E.setMatchupStrategy(s,s.club,'policy','shutdown'));assert(E.setMatchupStrategy(s,s.club,'shutdown',2));assert(E.setMatchupStrategy(s,s.club,'pair',1));assert(E.setMatchupStrategy(s,s.club,'offensive',0));assert(E.setMatchupStrategy(s,s.club,'defensive',2));
assert.equal(s.rng,before);assert.equal(JSON.stringify(own.lineup),orig);
let report=E.matchupReport(s,s.club,opp,false,r[s.club],l);assert.equal(report.plan.line,2);assert.equal(report.plan.pair,1);assert.equal(s.rng,before);
let clone=structuredClone(s);E.migrateGame(clone);assert.deepEqual(E.matchupSettings(clone.teams[s.club]),E.matchupSettings(own));
let ss=[E.strength(s,own,r[s.club],f),E.strength(s,s.teams[opp],r[opp],f)],teams=[own,s.teams[opp]];
s.teams[opp].matchupStrategy={policy:'roll'};
let c=E.matchupContext(s,teams,ss,false),z=c.zones[0],threat=c.plans[0].threat;
let conditional=(table,idx,target)=>table[idx*4+target]/table.reduce((n,x,j)=>n+(j%4===target?x:0),0);
const targeted=conditional(z,2,threat);
s.teams[s.club].matchupStrategy.policy='roll';
let roll=E.matchupContext(s,teams,ss,false);assert(targeted>conditional(roll.zones[0],2,threat)+.08);
let away=E.matchupContext(s,[teams[1],teams[0]],[ss[1],ss[0]],false);
s.teams[s.club].matchupStrategy.policy='shutdown';
away=E.matchupContext(s,[teams[1],teams[0]],[ss[1],ss[0]],false);
const awayTarget=away.zones[0][away.plans[1].threat*4+2]/away.zones[0].slice(away.plans[1].threat*4,away.plans[1].threat*4+4).reduce((n,x)=>n+x,0);
assert(targeted>awayTarget,'home last change has more directional influence');
for(let i=0;i<4;i++){let sum=z.slice(i*4,i*4+4).reduce((n,x)=>n+x,0),base=roll.zones[0].slice(i*4,i*4+4).reduce((n,x)=>n+x,0);assert(Math.abs(sum-base)<.0001);}
assert(c.zones[1].slice(0,4).reduce((n,x)=>n+x,0)>z.slice(0,4).reduce((n,x)=>n+x,0));
assert(c.zones[2].slice(8,12).reduce((n,x)=>n+x,0)>z.slice(8,12).reduce((n,x)=>n+x,0));
for(let j=0;j<100;j++)for(let factor of E.sampleMatchup(s,c,j%3).factor)assert(factor>=Math.exp(-.13)&&factor<=Math.exp(.13));
let tested=0;
for(let j=0;j<50;j++){for(const tid of [s.club,opp])for(const p of r[tid]){p.injury=0;p.fatigue=0;}let playoff=j%2===0,g=E.auditGame(s,{...f,id:'match-'+j,day:j*2},r,playoff);for(let i=0;i<2;i++){let tid=g.matchups.teams[i],ev=g.timeline.filter(x=>x.team===tid&&['save','goal'].includes(x.kind)&&!x.pp&&!x.sh&&!x.en&&(playoff||x.time<3600));assert.equal(g.matchups.shots[i].reduce((n,x)=>n+x,0),ev.length);assert.equal(g.matchups.goals[i].reduce((n,x)=>n+x,0),ev.filter(x=>x.kind==='goal').length);for(let k=0;k<16;k++)assert(g.matchups.goals[i][k]<=g.matchups.shots[i][k]);tested+=ev.length;}}
assert(tested>1000);
console.log('PASS matchup settings/legacy migration, home/away leverage, conserved neutral shares, zone preference, bounded local defense, 50 games with exact EV shot and goal ledgers.');
