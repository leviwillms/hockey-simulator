const E=require('../src/engine'),assert=require('node:assert/strict');
const s=E.newGame(11002,'PRO-SJS'),p={id:'fixture',age:25,ovr:72,team:null,rights:null,contract:{hit:0,years:0},stats:{gp:0},history:[{year:2024,stats:{gp:47}}]};
const hist=JSON.stringify(p.history);assert(!E.trackInactiveCareer(s,p));assert(!E.trackInactiveCareer(s,p));assert(E.trackInactiveCareer(s,p));assert.equal(JSON.stringify(p.history),hist);
p.rights=s.club;assert(!E.trackInactiveCareer(s,p));assert.equal(p.inactiveSeasons,undefined);p.rights=null;
p.stats.gp=10;assert(!E.trackInactiveCareer(s,p));p.stats.gp=0;p.inactiveSeasons=5;p.age=21;assert(!E.trackInactiveCareer(s,p),'young players remain eligible');
p.age=30;p.ovr=85;assert(!E.trackInactiveCareer(s,p),'elite unsigned players are not retired by inactivity');
p.ovr=80;assert(E.trackInactiveCareer(s,p),'mid-tier older player after four inactive seasons');
p.team=s.club;p.rights=s.club;p.contract={hit:4,years:3};assert(!E.trackInactiveCareer(s,p),'contracts/rights are protected');
console.log('PASS inactivity retirement: three-year grace, career preservation, young/elite and owned player protection.');
