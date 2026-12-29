// Synthetic stress test only: two independent hypothetical positional legends share a test fixture.
// It does not change the real roster or introduce a second existing One of One player.
const E=require('../src/engine');
const data={};for(const [k,f] of Object.entries({chlClubs:'official-chl-clubs',leagueDirectory:'other-league-directory',contractEvidence:'official-contract-evidence',rosters:'nhl-rosters',stats:'rating-seeds',legacy:'legacy-roster-facts',historical:'historical-player-index'}))data[k]=require('../data/'+f+'.json');
let seed=Number(process.argv[2])||12345,s=E.newGame(seed,'PRO-SJS','Positional legend fixture',data),all=Object.values(s.players);for(let p of all)p.transcendent=false;
const d=all.find(p=>p.name==='Cale Makar'),g=all.find(p=>p.name==='Connor Hellebuyck');for(const p of [d,g]){if(!p)throw Error('Missing fixture player');p.transcendent=true;p.ovr=96;p.pot=99;}
s.schedule=s.schedule.filter(g=>g.league==='PRO');const impacts=[E.legendImpact(s,d),E.legendImpact(s,g)];E.advance(s,E.regularEnd(s));
console.log(JSON.stringify({seed,fictionalStressTest:true,defense:{name:d.name,impact:impacts[0],...d.leagueStats.PRO},goaltender:{name:g.name,impact:impacts[1],...g.leagueStats.PRO,savePct:(1-g.leagueStats.PRO.ga/g.leagueStats.PRO.sa)*100}}));
