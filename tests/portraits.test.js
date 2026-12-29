const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../src/ui.js'),'utf8');
const fragment=source.slice(source.indexOf('const portraitSilhouette='),source.indexOf('function strategySummary('));
const ctx={window:{RINK_DATA:{headshots:{100:'data:image/png;base64,real'}}},s:{seed:7891},appearance:{portraits:'generated'},esc:x=>String(x??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))};
vm.createContext(ctx);vm.runInContext(fragment+';this.test={portraitArtwork,portraitInfo,fictionalPortraitEligible,avatar,portraitSilhouette,portraitCache};',ctx);
const {portraitArtwork,portraitInfo,fictionalPortraitEligible,avatar,portraitSilhouette,portraitCache}=ctx.test;
const fictional={id:'p9000',name:'Fictional Player',age:18,team:'OHL-1',federationStatus:'simulated'};
assert(fictionalPortraitEligible(fictional));const original=portraitInfo(fictional);
assert.equal(original.type,'generated');assert.equal(portraitInfo({...fictional,team:'PRO-TOR',age:35,ovr:94}).src,original.src);
assert.equal(portraitInfo({...fictional,name:'Different Name'}).src,original.src,'stable ID is identity');
assert.equal(portraitArtwork('p9000',7891),original.src);
assert.notEqual(portraitArtwork('p9000',7892),original.src);
const assets=new Set(Array.from({length:220},(_,i)=>portraitArtwork('p'+i,7891)));
assert.equal(assets.size,220);for(const a of assets){const svg=decodeURIComponent(a.split(',')[1]);assert(svg.startsWith('<svg')&&svg.endsWith('</svg>'));assert(!svg.includes('<script')&&!svg.includes('NaN'))}
for(let i=0;i<550;i++)portraitArtwork('p'+i,7891);assert(portraitCache.size<=512);
assert.equal(portraitArtwork('p9000',7891),original.src,'identical after cache eviction');
for(const identity of [{real:true},{source:'legacy'},{source:'central-scouting'},{source:'iihf-roster'},{legacyId:12},{nhlId:101},{birthDate:'2009-01-01'},{sourceClub:'Some club'},{wjcSource:'evidence'},{federationStatus:'published-2027'}]){
 const real={...fictional,...identity};assert(!fictionalPortraitEligible(real));assert.equal(portraitInfo(real).type,'silhouette');assert.equal(portraitInfo(real).src,portraitSilhouette);
}
assert.equal(portraitInfo({...fictional,real:true,nhlId:100}).src,'data:image/png;base64,real');
assert.equal(portraitInfo({...fictional,real:true,headshot:'https://assets.nhle.com/example.png'}).type,'official');
ctx.appearance.portraits='silhouettes';assert.equal(portraitInfo(fictional).type,'silhouette');assert.equal(portraitInfo({...fictional,nhlId:100}).type,'official');ctx.appearance.portraits='generated';
assert(avatar(fictional).includes('data-portrait-kind="generated"')&&avatar(fictional).includes('Generated portrait of Fictional Player'));
assert(avatar({...fictional,real:true}).includes('data-portrait-kind="silhouette"'));
assert(avatar({...fictional,real:true,nhlId:100}).includes('onerror="this.remove()"'));
assert(!source.includes('initials('));
console.log('PASS portraits: real headshot precedence, unavailable silhouette, generated diversity, stable ID/seed across seasons and teams, cache eviction, real-player classification, no initials.');
