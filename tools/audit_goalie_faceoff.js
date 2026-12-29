// Controlled sensitivity audit. Identical teams, healthy players and seed per
// game across variants; league reference context is held fixed.
const fs=require('fs'),path=require('path'),Module=require('module');
const filename=path.resolve(__dirname,'../src/engine.js'),m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));m._compile(fs.readFileSync(filename,'utf8').replace('return {scouting:Scouting,','return {auditGame:recordGame,auditContext:scoringContext,scouting:Scouting,'),filename);
const E=m.exports,s=E.newGame(43733,'PRO-SJS'),home=s.club,away=s.leagues.PRO.teams.find(id=>id!==home),rs=Object.fromEntries(s.leagues.PRO.teams.map(id=>[id,E.roster(s,id)]));
const reference=structuredClone(E.auditContext(s,rs)),n=120,summary=[];
for(let kind of ['baseline','high-goalie','low-goalie','high-faceoff','low-faceoff']){
 const game=structuredClone(s),rosters=Object.fromEntries(game.leagues.PRO.teams.map(id=>[id,E.roster(game,id)]));game.scoringContext=structuredClone(reference);
 for(let p of rosters[home]){
  if(p.pos==='G'&&kind.endsWith('-goalie'))for(let a of Object.keys(p.goalieAttrs))p.goalieAttrs[a]=kind.startsWith('high')?94:72;
  if(p.pos!=='G'&&kind.endsWith('-faceoff'))p.attrs.faceoffs=kind.startsWith('high')?95:60;
 }
 E.setGoalieStrategy(game,home,'regular','tandem');E.setGoalieStrategy(game,home,'rest',false);
 let goals=0,ga=0,sa=0,fow=0,fol=0,saves=0,gs=0,sf=0,wins=0;
 for(let i=0;i<n;i++){
  game.day=2*i;game.scoringContext.day=game.day;game.rng=(Math.imul(i+1,0x85ebca6b)^43733)>>>0;
  for(let id of [home,away])for(let p of rosters[id]){p.injury=0;p.fatigue=0;p.morale=75;}
  const g=E.auditGame(game,{id:'audit-'+i,home,away,day:game.day},rosters),b=g.box[home].find(x=>x.pos==='G');
  goals+=g.hockeyGoalsH;ga+=g.hockeyGoalsA;sa+=b.sa;saves+=b.saves;gs+=b.ga;sf+=g.shotsH;wins+=g.homeWin?1:0;fow+=g.faceoffs[home].won;fol+=g.faceoffs[home].lost;
 }
 const round=x=>Math.round(1000*x)/1000;summary.push({kind,games:n,gf:round(goals/n),ga:round(ga/n),shotsFor:round(sf/n),goalieSavePct:round(100*saves/sa),goalieGA:round(gs/n),faceoffPct:round(100*fow/(fow+fol)),drawsPerGame:round((fow+fol)/n),winPct:round(100*wins/n)});
}
console.log(JSON.stringify(summary,null,2));
if(!(summary[1].goalieSavePct>summary[2].goalieSavePct&&summary[3].faceoffPct>summary[4].faceoffPct))process.exitCode=1;
