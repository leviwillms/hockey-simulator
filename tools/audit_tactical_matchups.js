// Reproducible paired fixture audit, not independent franchise timelines.
// node tools/audit_tactical_matchups.js > audit-evidence/tactical-matchups.json
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),Module=require('node:module');
const file=path.resolve(__dirname,'../src/engine.js'),src=fs.readFileSync(file,'utf8'),marker='return {scouting:Scouting,';
function load(text){const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(text.replace(marker,'return {auditGame:recordGame,auditRsMap:rsMap,matchupContext,strength,scouting:Scouting,'),file);return m.exports;}
const E=load(src),B=load(src.replace('const matchups=pro?matchupContext(s,teams,sides,playoff):null,matchupLog=pro&&','const matchups=null,matchupLog=matchups&&'));
const acc=()=>({games:0,goals:0,shots:0,goalieSA:0,goalieGA:0,ppOpp:0,ppGoals:0,homeWins:0,ot:0,topGoals:0,skaterGoals:0});
let data={rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json')};
const results={regular:{baseline:acc(),candidate:acc()},playoffs:{baseline:acc(),candidate:acc()}};
for(let world=0;world<16;world++){
 let base=E.newGame(802637+world*18731,'PRO-SJS','Audit',data),candidate=structuredClone(base),states=[base,candidate],rs=states.map(s=>E.auditRsMap(s));
 let fixtures=base.schedule.filter(g=>g.league==='PRO').sort((a,b)=>a.day-b.day);
 // Sample 128 spread-out fixture pairings from the same schedule and opening rosters.
 for(let j=0;j<256;j++){
  let g=fixtures[Math.floor(Math.floor(j/2)*fixtures.length/128)],playoff=j%2===1,phase=playoff?'playoffs':'regular';
  for(let [i,X] of [B,E].entries()){
   let s=states[i],z=results[phase][i?'candidate':'baseline'];s.day=g.day;s.club=g.home;s.rng=(Math.imul(world+1,0x9e3779b9)^Math.imul(Math.floor(j/2)+1,0x85ebca6b))>>>0||1;
   for(let tid of [g.home,g.away]){let t=s.teams[tid];t.chemistry={};delete t.goalieUsage;delete t.nextGoalie;for(let p of rs[i][tid]){p.injury=0;p.fatigue=0;p.morale=70;}}
   let top=new Set([g.home,g.away].flatMap(tid=>X.lineup(s,tid,rs[i][tid]).F.slice(0,3)));
   let result=X.auditGame(s,{...g,id:'audit-'+world+'-'+j},rs[i],playoff);
   for(let [tid,box] of Object.entries(result.box)){
    let goalie=box.find(p=>p.pos==='G');z.goalieSA+=goalie.sa;z.goalieGA+=goalie.ga;
    for(let p of box.filter(x=>x.pos!=='G')){z.skaterGoals+=p.g;if(top.has(p.id))z.topGoals+=p.g;}
    let sp=result.specialTeams[tid];z.ppOpp+=sp.opps;z.ppGoals+=sp.goals;
   }
   z.games++;z.goals+=result.hockeyGoalsH+result.hockeyGoalsA;z.shots+=result.shotsH+result.shotsA;z.homeWins+=+result.homeWin;z.ot+=+result.ot;
   assert(result.shotsH>=result.hockeyGoalsH&&result.shotsA>=result.hockeyGoalsA);s.results.length=0;s.events.length=0;
  }
 }
}
for(let phase of Object.values(results))for(let r of Object.values(phase)){assert.equal(r.skaterGoals,r.goals);r.goalsPerGame=r.goals/r.games;r.shotsPerGame=r.shots/r.games;r.savePct=100*(1-r.goalieGA/r.goalieSA);r.ppPct=100*r.ppGoals/r.ppOpp;r.topLineGoalShare=100*r.topGoals/r.goals;r.homeWinPct=100*r.homeWins/r.games;}
// Controlled identical roster scenario: a 91-defense checking line and
// shutdown pair versus an opponent's deliberately strengthened top line.
const test=E.newGame(940422,'PRO-SJS','Controlled matchup'),tid=test.club,oid=test.leagues.PRO.teams.find(x=>x!==tid),rr=E.auditRsMap(test);
let own=test.teams[tid],op=test.teams[oid];
for(let team of [tid,oid]){let r=rr[team];for(let p of r){p.injury=0;p.fatigue=0;p.morale=70;}test.teams[team].lineup=E.lineup(test,team,r);}
for(let [team,key,index,skill] of [[tid,'F',2,94],[tid,'D',1,93]])for(let id of test.teams[team].lineup[key].slice(index*(key==='D'?2:3),(index+1)*(key==='D'?2:3))){let p=test.players[id];if(p)for(let attr of ['defense','iq','skating','physical'])p.attrs[attr]=skill;}
for(let id of op.lineup.F.slice(0,3)){let p=test.players[id];if(p)for(let attr of ['shooting','passing','skating'])p.attrs[attr]=96;}
op.matchupStrategy={policy:'roll'};
let control={};
for(let orientation of ['home','away']){
 let order=orientation==='home'?[own,op]:[op,own],i=orientation==='home'?0:1,opp=1-i;
 for(let policy of ['roll','shutdown']){
  own.matchupStrategy={policy,shutdown:2,pair:1};let f={id:'controlled',home:order[0].id,away:order[1].id,day:20},sides=order.map(t=>E.strength(test,t,rr[t.id],f,false)),c=E.matchupContext(test,order,sides,false),matrix=c.zones[0],threat=c.plans[i].threat;
  let freq=0,checking=0,factor=0,pair=0;
  for(let h=0;h<4;h++)for(let a=0;a<4;a++){let line=[h,a];if(line[opp]!==threat)continue;let w=matrix[h*4+a];freq+=w;if(line[i]===2)checking+=w;for(let d=0;d<3;d++){let dw=c.dMatch[i][threat][d];if(d===1)pair+=w*dw;let skill=.56*c.units[i].F[line[i]].defense+.44*c.units[i].D[d].defense,local=Math.exp(Math.max(-.13,Math.min(.13,-.018*(skill-c.mean[i]))));factor+=w*dw*local;}}
  control[orientation+'_'+policy]={topThreatLine:threat+1,checkingLineShare:checking/freq,shutdownPairShare:pair/freq,expectedConversionMultiplier:factor/freq};
 }
}
assert(control.home_shutdown.checkingLineShare>control.home_roll.checkingLineShare);
assert(control.away_shutdown.checkingLineShare>control.away_roll.checkingLineShare);
assert(control.home_shutdown.expectedConversionMultiplier<control.home_roll.expectedConversionMultiplier);
assert(control.away_shutdown.expectedConversionMultiplier<control.away_roll.expectedConversionMultiplier);
console.log(JSON.stringify({definition:'16 worlds, 128 distinct opening-roster fixtures per world, each played in both regular and playoff mode (256 paired fixtures per world); reset injuries, fatigue, morale and chemistry before each fixture. The baseline bypasses only new matchup sampling. Shared deterministic game seeds, not identical random event streams.',results,control},null,2));
