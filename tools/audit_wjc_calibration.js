const E=require('../src/engine'),I=E.international,assert=require('node:assert/strict');
const data={wjcRosters:require('../data/iihf-2027-roster-snapshot.json'),federationEvidence:require('../data/federation-evidence.json'),chlClubs:require('../data/official-chl-clubs.json'),leagueDirectory:require('../data/other-league-directory.json'),contractEvidence:require('../data/official-contract-evidence.json'),historical:require('../data/historical-player-index.json'),pickAudit:require('../data/pick-ownership-audit.json'),pickEvidence:require('../data/pick-condition-evidence.json'),rosters:require('../data/nhl-rosters.json'),stats:require('../data/rating-seeds.json'),legacy:require('../data/legacy-roster-facts.json')};
const iterations=Number(process.argv[2]||24), mode=process.argv[3]||'reference', report={};
const strong=new Set(['CAN','USA','SWE','FIN','CZE','RUS']);
let initial=E.newGame(81282,'PRO-SJS','Audit',data);
for(let model of ['original','calibrated']){
 let out={games:0,shots:0,goals:0,gold:{},strongMedals:0,medals:0,team:{},leaderPts:[],shutouts:0};
 for(let i=0;i<iterations;i++){
  let s={...initial,seed:81282+i*1091,players:JSON.parse(JSON.stringify(initial.players)),international:{mode,editions:{}}},d=I.dates(s.year),rng=s.rng;
  for(s.day=d.announce;s.day<=d.end;s.day++){
   I.tick(s,E.internationalPlayer,E.internationalMatch,()=>{});
   if(s.day===d.announce&&model==='original')delete s.international.editions[s.year+1].calibration;
  }
  let e=s.international.editions[s.year+1];assert.equal(s.rng,rng);assert.equal(e.status,'complete');
  for(let f of e.fixtures){out.games++;out.shots+=f.shotsH+f.shotsA;out.goals+=f.hockeyGoalsH+f.hockeyGoalsA;for(let [n,g,a,sh] of [[f.home,f.hockeyGoalsH,f.hockeyGoalsA,f.shotsH],[f.away,f.hockeyGoalsA,f.hockeyGoalsH,f.shotsA]]){let t=out.team[n]??={gp:0,gf:0,ga:0,shots:0};t.gp++;t.gf+=g;t.ga+=a;t.shots+=sh;if(a===0)out.shutouts++;}}
  let pts=Math.max(...I.stats(e).filter(p=>p.pos!=='G').map(p=>p.pts));out.leaderPts.push(pts);out.gold[e.medals.gold]=(out.gold[e.medals.gold]||0)+1;for(let n of Object.values(e.medals)){out.medals++;if(strong.has(n))out.strongMedals++;}
 }
 out.shotsPerTeamGame=out.shots/(2*out.games);out.goalsPerTeamGame=out.goals/(2*out.games);out.goalsPerShot=out.goals/out.shots;out.avgLeaderPts=out.leaderPts.reduce((a,b)=>a+b,0)/iterations;out.maxLeaderPts=Math.max(...out.leaderPts);report[model]=out;
}
console.log(JSON.stringify({mode,iterations,benchmark:require('../data/wjc-calibration.json').benchmark,...report},null,2));
