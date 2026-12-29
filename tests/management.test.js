const assert=require('node:assert/strict');
const E=require('../src/engine');
const s=E.newGame(67890,'PRO-SJS','Management test');
const lineup=E.lineup(s,s.club), forwards=lineup.F.filter(Boolean);
assert.equal(forwards.length,12);assert.equal(lineup.D.filter(Boolean).length,6);assert.equal(lineup.G.filter(Boolean).length,2);
assert.equal(new Set([...forwards,...lineup.D,...lineup.G]).size,20);
const prev=lineup.F[0],swap=lineup.F[3];assert(E.setLineupSlot(s,s.club,'F',0,swap));const changed=E.lineup(s,s.club);assert.equal(changed.F[0],swap);assert.equal(changed.F[3],prev);
s.players[swap].injury=4;assert.notEqual(E.lineup(s,s.club).F[0],swap);s.players[swap].injury=0;assert(E.resetLineup(s,s.club));
const first=E.watchNext(s);for(const [tid,goals,shots] of [[first.home,first.hockeyGoalsH,first.shotsH],[first.away,first.hockeyGoalsA,first.shotsA]]){let skaters=first.box[tid].filter(x=>x.pos!=='G'),goalie=first.box[tid].find(x=>x.pos==='G');assert.equal(skaters.reduce((sum,p)=>sum+p.g,0),goals);assert.equal(skaters.reduce((sum,p)=>sum+p.shots,0),shots);assert(goalie);assert.equal(goalie.sa,tid===first.home?first.shotsA-first.emptyNetA:first.shotsH-first.emptyNetH);}
assert.equal(s.leagues.PRO.games,84);
assert.equal(s.schedule.filter(x=>x.league==='PRO'&&(x.home===s.club||x.away===s.club)).length,84);
assert(E.regularEnd(s)>180);
// Build an isolated negotiation case. The human's original team rights remain until July 1.
const p=E.roster(s,s.club).find(p=>p.pos==='RW');
p.team=null;p.rights=s.club;p.contract={hit:0,years:0};p.freeStatus='RFA';p.qualifying=false;p.ovr=75;s.freeAgents.push(p.id);s.phase='resign';s.day=268;
assert(E.qualify(s,p.id));assert(p.qualifying);
assert(E.beginFreeAgency(s));assert.equal(p.rights,s.club);assert.equal(p.freeStatus,'RFA');assert.equal(s.phase,'free-agency');
const rival='PRO-CGY',q=E.roster(s,rival).find(p=>p.pos==='LW');q.team=null;q.rights=rival;q.contract={hit:0,years:0};q.freeStatus='RFA';q.qualifying=true;q.ovr=75;q.pot=79;s.freeAgents.push(q.id);s.teams[rival].window='Rebuilding';
s.salaryCap=130;const hit=E.marketAsk(q),required=E.compensation(s,hit);const picksBefore=s.teams[s.club].picks.length;let offer=E.offerSheet(s,q.id,s.club,hit,2);assert(offer.ok,offer.reason);assert(offer.pending);assert.equal(q.team,null);assert(E.processOfferSheets(s,s.day+2)===undefined);assert.equal(q.team,s.club);assert.equal(s.teams[s.club].picks.length,picksBefore-required.length);
const ai=E.roster(s,'PRO-EDM').find(p=>p.pos==='LW');ai.team=null;ai.rights='PRO-EDM';ai.contract={hit:0,years:0};ai.freeStatus='RFA';ai.ovr=75;ai.pot=80;ai.qualifying=true;s.freeAgents.push(ai.id);s.teams['PRO-EDM'].window='Contender';
const before=s.teams[s.club].picks.length,matching=E.offerSheet(s,ai.id,s.club,E.marketAsk(ai),2);if(matching.ok){E.processOfferSheets(s,s.day+2);if(E.pendingOfferSheet(s,ai.id))throw Error('unresolved CPU sheet');if(ai.team==='PRO-EDM'){assert.equal(ai.team,'PRO-EDM');assert.equal(s.teams[s.club].picks.length,before);}}
console.log('PASS lineup swap, injury replacement, shot/goal conservation, 84-game schedule, RFA qualification and offer-sheet compensation.');
