/* Matched NHL repeated-game experiment. Same starting personnel and RNG seeds in every
 * branch. Fixed depth charts to isolate tactical systems and familiarity; this is NOT an
 * NHL season or a Cup forecast. Run: node tools/audit_coaching.js output.json */
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const filename=path.resolve(__dirname,'../src/engine.js'),m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));m._compile(fs.readFileSync(filename,'utf8').replace('return {scouting:Scouting,','return {auditGame:recordGame,auditRecord:record,scouting:Scouting,'),filename);
const E=m.exports,data={};for(const [key,name] of Object.entries({chlClubs:'official-chl-clubs',leagueDirectory:'other-league-directory',contractEvidence:'official-contract-evidence',rosters:'nhl-rosters',stats:'rating-seeds',legacy:'legacy-roster-facts'}))data[key]=require('../data/'+name+'.json');
const base=E.newGame(20261225,'PRO-SJS','Experiment',data),fixtures=[['PRO-EDM','PRO-CAR'],['PRO-WPG','PRO-SJS'],['PRO-CAR','PRO-EDM']],seeds=[16743,21837,105942,74513],games=84;
const keys=Object.keys(E.COACHING_SYSTEMS),scenarios=[...keys,'familiar','unfamiliar'],rows=[],round=x=>Math.round(x*1000)/1000;
function build(home,away){const s={...base,players:{},teams:{},leagues:{PRO:{...base.leagues.PRO,teams:[home,away]}},results:[],schedule:[],events:[],club:home,scoringContext:undefined};for(const id of [home,away]){s.teams[id]=structuredClone(base.teams[id]);s.teams[id].record=E.auditRecord();s.teams[id].chemistry={};s.teams[id].coaching={system:'balanced'};for(const p of E.roster(base,id))s.players[p.id]=structuredClone(p);s.teams[id].lineup=E.lineup(s,id);}
return s;}
function play(template,focus,opponent,scenario,seed){let s=structuredClone(template);s.teams[focus].coaching.system=keys.includes(scenario)?scenario:'balanced';const rs=Object.fromEntries([focus,opponent].map(id=>[id,E.roster(s,id)])),l=s.teams[focus].lineup;let fit=E.coachingReport(s,focus,rs[focus],l).fit;
 let start=Date.UTC(s.year,9,1)/86400000;if(scenario==='familiar')for(const [key,size] of [['F',3],['D',2]])for(let i=0;i<l[key].length;i+=size){let a=l[key].slice(i,i+size).filter(Boolean);for(let j=0;j<a.length;j++)for(let k=j+1;k<a.length;k++)s.teams[focus].chemistry[[a[j],a[k]].sort().join('|')]={games:24,last:start};}
 // Reset roster health, fatigue, morale, and all RNG draws for each paired fixture.
 const health=Object.fromEntries(Object.values(s.players).map(p=>[p.id,{injury:p.injury,fatigue:p.fatigue,morale:p.morale}]));
 let firstChem=E.lineChemistry(s,focus,l,rs[focus]).average;
 for(let i=0;i<games;i++){
    s.day=i*2;s.rng=(Math.imul(seed+i,2654435761)>>>0)||1;
    for(let p of Object.values(s.players))Object.assign(p,health[p.id]);
    if(scenario==='familiar')for(let x of Object.values(s.teams[focus].chemistry))x.last=start+s.day;
    if(scenario==='unfamiliar')s.teams[focus].chemistry={};
    const r=E.auditGame(s,{id:'g'+i,home:i%2?opponent:focus,away:i%2?focus:opponent,day:s.day},rs);assert(Number.isFinite(r.hg+r.ag));s.results=[];
 }
 const r=s.teams[focus].record;return {seed,focus,opponent,scenario,fit:round(fit),firstChem,games:r.gp,pointsPct:round(r.pts/(2*r.gp)),gf:round(r.gf/r.gp),ga:round(r.ga/r.gp),sf:round(r.sf/r.gp),sa:round(r.sa/r.gp),sv:round(1-r.goalieGA/r.goalieSA)};
}
for(const [a,b] of fixtures){let t=build(a,b);for(let seed of seeds)for(const scenario of scenarios)rows.push(play(t,a,b,scenario,seed));}
const summary=scenarios.map(scenario=>{let a=rows.filter(x=>x.scenario===scenario),r={scenario,games:a.reduce((n,x)=>n+x.games,0)};for(let k of ['pointsPct','gf','ga','sf','sa','sv'])r[k]=round(a.reduce((n,x)=>n+x[k],0)/a.length);return r;});
const baseline=summary[0];for(let r of summary){r.goalDiffDelta=round((r.gf-r.ga)-(baseline.gf-baseline.ga));}
const byTeam=fixtures.map(([focus,opponent])=>({focus,opponent,scenarios:keys.map(scenario=>{let a=rows.filter(x=>x.focus===focus&&x.scenario===scenario);return {scenario,fit:a[0].fit,pointsPct:round(a.reduce((n,x)=>n+x.pointsPct,0)/a.length),goalDiff:round(a.reduce((n,x)=>n+x.gf-x.ga,0)/a.length)};})}));
const out={description:'84 repeated games against a fixed opponent per branch; matched seeds; health and fatigue reset; home/away alternates; not full league or Cup projections',seeds,fixtures,summary,byTeam,rows};fs.writeFileSync(process.argv[2]||'coaching.json',JSON.stringify(out,null,2));console.log(JSON.stringify({summary,byTeam},null,2));
