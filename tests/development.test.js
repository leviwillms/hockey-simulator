const assert=require('node:assert/strict'),E=require('../src/engine');
const attrs=()=>Object.fromEntries(['skating','shooting','passing','defense','physical','iq','discipline'].map(k=>[k,65]));
const make=(id,pos='C',age=18,ovr=65,pot=91)=>({id:'p'+id,pos,age,ovr,pot,attrs:Object.fromEntries(Object.keys(attrs()).map(k=>[k,ovr])),team:'t',work:85,morale:85,trust:85,stats:{gp:60,pts:55,toi:1000,sa:1000,ga:90}});
const s={seed:42,year:2026,players:{},teams:{t:{league:'L',coach:90,facilities:90}},leagues:{L:{games:60}}};
const distribution={},maturity={C:[],D:[],G:[]};
for(let i=1;i<=600;i++){
 let pos=['C','D','G'][i%3],p=make(i,pos),d=E.ensureDevelopment(s,p);
 distribution[d.archetype]=(distribution[d.archetype]||0)+1;maturity[pos].push(d.maturityAge);
 assert.equal(d.initialProjection,p.pot);assert(d.ceiling>=p.ovr);
 let copy=make(i,pos);assert.deepEqual(E.ensureDevelopment(s,copy),d);
}
assert.equal(Object.keys(distribution).length,4);
assert(new Set(maturity.C).size>3);
let mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
assert(mean(maturity.G)>mean(maturity.D)&&mean(maturity.D)>mean(maturity.C));
let p=make(1001),q=structuredClone(p);E.ensureDevelopment(s,p);E.ensureDevelopment(s,q);
let initial=E.displayPotential(p);assert.equal(initial.established,false);
for(let year=2026;year<2050;year++){
 s.year=year;const age=p.age;
 E.advanceDevelopment(s,p,{});E.advanceDevelopment(s,q,{});
 assert.equal(p.age,age+1);assert.deepEqual(p,q);assert(p.ovr<=p.development.ceiling&&p.ovr>=40);
 assert.equal(p.pot,91);
}
assert.equal(E.displayPotential(p).color,'white');assert.equal(E.displayPotential(p).value,p.development.peakOvr);
assert(p.development.peakOvr>65);assert(p.ovr<p.development.peakOvr);
assert(p.attrs.skating<p.attrs.iq);assert.equal(E.developmentStage(p),'Late-career decline');
let older=make(1111,'G',34,86,90);E.migrateDevelopment({...s,players:{p:older}});assert.equal(E.displayPotential(older).color,'white');assert.equal(older.development.initialProjection,90);
let a=make(2277),b=structuredClone(a);E.ensureDevelopment(s,a);E.ensureDevelopment(s,b);a.development.injuryDays=180;
for(let yr=2026;yr<2030;yr++){s.year=yr;E.advanceDevelopment(s,a,{});E.advanceDevelopment(s,b,{});}
assert(b.ovr>=a.ovr);
console.log('PASS development: stable archetypes, position-adjusted maturation, individual trajectories, injuries, white established stars, original projection, attribute-specific decline, save migration.',distribution);
