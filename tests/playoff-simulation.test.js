const assert=require('node:assert/strict'),E=require('../src/engine');
const s=E.newGame(11421,'PRO-SJS'),t=s.teams[s.club];
for(const conf of ['East','West']){
 let clubs=Object.values(s.teams).filter(t=>t.league==='PRO'&&t.conf===conf),divs=[...new Set(clubs.map(t=>t.div))];
 for(const [i,d] of divs.entries()){
  let teams=clubs.filter(t=>t.div===d).sort((a,b)=>a.id===s.club?-1:b.id===s.club?1:a.id.localeCompare(b.id));
  teams.forEach((t,j)=>{t.record.pts=140-i*5-j*8;t.record.w=50-j;});
 }
}
s.phase='playoffs';s.day=E.regularEnd(s);
let ranks=E.standings(s),proj=E.playoffBracket(s);
assert.equal(proj.length,8);assert.equal(new Set(proj.flatMap(x=>[x.a,x.b])).size,16);
for(const [i,conf] of ['East','West'].entries()){
 let rr=ranks.filter(t=>t.conf===conf),divs=[...new Set(rr.map(t=>t.div))].map(d=>rr.filter(t=>t.div===d).slice(0,3)),wc=rr.filter(t=>!divs.flat().includes(t)).slice(0,2);
 assert.equal(proj[4*i].a,divs[0][0].id);assert.equal(proj[4*i].b,wc[1].id);
 assert.deepEqual([proj[4*i+1].a,proj[4*i+1].b],divs[0].slice(1).map(t=>t.id));
 assert.equal(proj[4*i+2].b,wc[0].id);
}
const reg=JSON.stringify(t.record),historyBefore=s.history.length;
assert(E.startPlayoffs(s));assert(E.startPlayoffs(s));assert.equal(s.playoffs.rounds.length,1);
let g=E.nextGame(s);assert(g&&g.playoff&&g.day>s.day);
let backup=E.lineup(s,s.club).G[1];assert(backup);assert(E.setNextGoalie(s,s.club,backup));
let result=E.watchNext(s);assert.equal(result.id,g.id);assert(result.playoff&&!result.shootout);assert.equal(t.goalieUsage.playoffs.at(-1).starter,backup);assert(!t.nextGoalie);
assert.equal(s.results.filter(g=>g.playoff).length,8);let series=s.playoffs.rounds[0].find(x=>[x.a,x.b].includes(s.club)),report=E.playoffSeriesReport(s,series);assert.equal(report.games,1);const rr=report.teams[s.club],other=report.teams[series.a===s.club?series.b:series.a];assert.equal(rr.sf,other.sa);assert.equal(rr.goals,other.against);assert.equal(rr.goalies[backup].gp,1);assert.equal(rr.goalies[backup].sa,rr.goalieSA);assert.equal(E.playoffSeriesReport(s,{...series,games:[]}).games,0);assert.equal(JSON.stringify(t.record),reg);
let injured=E.roster(s,s.club).find(p=>p.pos!=='G');injured.injury=4;injured.fatigue=30;
for(const e of E.pendingLineInjuries(s))E.resolveEvent(s,e.id,'Auto-resolve');
let next=E.nextGame(s),day=s.day;assert.equal(next.day,day+2);
assert.equal(E.advancePlayoffs(s,'day'),1);assert.equal(s.day,day+1);assert.equal(injured.injury,3);assert.equal(injured.fatigue,27);assert.equal(s.results.filter(g=>g.playoff).length,8);
s.events.push({id:'test-po-injury',year:s.year,day:s.day,type:'injury',title:'Medical update',playerId:injured.id,teamId:s.club,lineupDecision:true,choices:['Edit lines manually','Auto-resolve'],resolved:false});
assert.equal(E.advancePlayoffs(s,'game'),0);assert(E.resolveEvent(s,'test-po-injury','Auto-resolve'));
assert.equal(E.advancePlayoffs(s,'round',false)>0,true);assert.equal(s.playoffs.rounds.length,2);
const resume=E.migrateGame(structuredClone(s));assert.equal(resume.playoffs.rounds.length,2);
assert(E.simulatePlayoffs(s));assert(E.simulatePlayoffs(resume));
assert.equal(s.phase,'draft-ready');assert.equal(s.history.length,historyBefore+1);assert.equal(s.playoffs.rounds.length,4);assert.equal(s.playoffs.rounds.flat().length,15);
assert.equal(JSON.stringify(t.record),reg);assert.deepEqual(s.playoffs,resume.playoffs);assert(s.playoffs.connSmythe?.gp>0);assert.equal(s.history.at(-1).connSmythe.playerId,s.playoffs.connSmythe.playerId);
let seen=new Set();for(const [i,r] of s.playoffs.rounds.entries())for(const [j,x] of r.entries()){
 assert(x.games.length>=4&&x.games.length<=7);assert.equal(Math.max(x.wa,x.wb),4);assert.equal(x.games.length,x.wa+x.wb);
 if(i>0)assert.deepEqual(new Set([x.a,x.b]),new Set(s.playoffs.rounds[i-1].slice(j*2,j*2+2).map(y=>y.winner)));
 for(const [k,g] of x.games.entries()){assert.equal(g.home,[0,1,4,6].includes(k)?x.a:x.b);assert.equal(g.day,x.startDay+k*2);assert(!seen.has(g.id));seen.add(g.id);assert(!s.results.find(y=>y.id===g.id).shootout);}
}
assert.equal(s.results.filter(g=>g.playoff).length,seen.size);assert.equal(E.playoffSchedule(s).filter(g=>!g.played).length,0);assert.equal(E.draftOrderReport(s).rows.length,224);assert.equal(E.simulatePlayoffs(s),false);
console.log('PASS fixed division/wildcard bracket, 2-2-1-1-1 home ice, dated games/rest, goalie override, injuries pause/resume, migration/resume, no regular-season contamination, 15 series, Conn Smythe and draft order.');
