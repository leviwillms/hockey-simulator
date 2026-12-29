/* Rink Office — deterministic, offline hockey world simulation. */
(function(root,factory){const E=factory();if(typeof module==='object'&&module.exports)module.exports=E;else root.Engine=E;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const International=typeof module==='object'&&module.exports?require('./international'):globalThis.RinkInternational;
const Scouting=typeof module==='object'&&module.exports?require('./scouting'):globalThis.RinkScouting;
const VERSION=1, CAP=104, DAY_MS=86400000;
const PRO=[['Toronto','Maple Leafs','TOR'],['Montreal','Canadiens','MTL'],['Ottawa','Senators','OTT'],['Boston','Bruins','BOS'],['Buffalo','Sabres','BUF'],['Detroit','Red Wings','DET'],['Tampa Bay','Lightning','TBL'],['Florida','Panthers','FLA'],['New York','Rangers','NYR'],['New York','Islanders','NYI'],['New Jersey','Devils','NJD'],['Philadelphia','Flyers','PHI'],['Pittsburgh','Penguins','PIT'],['Washington','Capitals','WSH'],['Carolina','Hurricanes','CAR'],['Columbus','Blue Jackets','CBJ'],['Winnipeg','Jets','WPG'],['Minnesota','Wild','MIN'],['Chicago','Blackhawks','CHI'],['St. Louis','Blues','STL'],['Nashville','Predators','NSH'],['Dallas','Stars','DAL'],['Colorado','Avalanche','COL'],['Utah','Mammoth','UTA'],['Vancouver','Canucks','VAN'],['Seattle','Kraken','SEA'],['Calgary','Flames','CGY'],['Edmonton','Oilers','EDM'],['Los Angeles','Kings','LAK'],['Anaheim','Ducks','ANA'],['San Jose','Sharks','SJS'],['Vegas','Golden Knights','VGK']];
const AHL=[['Toronto','Marlies'],['Laval','Rocket'],['Belleville','Senators'],['Providence','Bruins'],['Rochester','Americans'],['Grand Rapids','Griffins'],['Syracuse','Crunch'],['Charlotte','Checkers'],['Hartford','Wolf Pack'],['Hamilton','Hammers'],['Utica','Comets'],['Lehigh Valley','Phantoms'],['Wilkes-Barre/Scranton','Penguins'],['Hershey','Bears'],['Chicago','Wolves'],['Cleveland','Monsters'],['Manitoba','Moose'],['Iowa','Wild'],['Rockford','IceHogs'],['Springfield','Thunderbirds'],['Milwaukee','Admirals'],['Texas','Stars'],['Colorado','Eagles'],['Tucson','Roadrunners'],['Abbotsford','Canucks'],['Coachella Valley','Firebirds'],['Calgary','Wranglers'],['Bakersfield','Condors'],['Ontario','Reign'],['San Diego','Gulls'],['San Jose','Barracuda'],['Henderson','Silver Knights']];
const FEEDERS=[['OHL','Ontario Hockey League','Junior', [['Kingston','Frontenacs'],['Oshawa','Generals'],['Sudbury','Wolves'],['London','Knights'],['Barrie','Colts'],['Kitchener','Rangers']]],['WHL','Western Hockey League','Junior',[['Regina','Pats'],['Brandon','Wheat Kings'],['Kelowna','Rockets'],['Saskatoon','Blades'],['Red Deer','Rebels'],['Spokane','Chiefs']]],['QMJ','Quebec Maritimes Junior Hockey League','Junior',[['Québec','Remparts'],['Halifax','Mooseheads'],['Moncton','Wildcats'],['Rimouski','Océanic'],['Sherbrooke','Phoenix'],['Drummondville','Voltigeurs']]],['USJ','USHL','Junior',[['Madison','Capitols'],['Muskegon','Lumberjacks'],['Des Moines','Buccaneers'],['Fargo','Force'],['Sioux Falls','Stampede'],['Sioux City','Musketeers']]],['NTD','USA Hockey NTDP','Junior',[['USA Hockey','U17'],['USA Hockey','U18']]],['COL','NCAA Division I','College',[['Michigan','Wolverines'],['Boston University','Terriers'],['Minnesota','Golden Gophers'],['Denver','Pioneers'],['Wisconsin','Badgers'],['North Dakota','Fighting Hawks'],['Maine','Black Bears'],['Providence','Friars']]],['SWE','SHL','Overseas',[['Djurgårdens','IF'],['Frölunda','HC'],['Malmö','Redhawks'],['Örebro','HK'],['Luleå','HF'],['Färjestad','BK']]],['FIN','Liiga','Overseas',[['HIFK','Helsinki'],['Tappara','Tampere'],['TPS','Turku'],['Kärpät','Oulu'],['Pelicans','Lahti'],['Kiekko-Espoo','']]],['GER','DEL','Overseas',[['Eisbären','Berlin'],['EHC Red Bull','München'],['Adler','Mannheim'],['Kölner','Haie'],['Grizzlys','Wolfsburg'],['ERC','Ingolstadt']]],['EUR','European U20','Junior',[['Djurgårdens','U20'],['HIFK','U20'],['Sparta Praha','U20'],['ZSC Lions','U20'],['Kometa Brno','U20'],['Vålerenga','U20']]]];
const FIRST=['Alexander','Liam','Nolan','Ethan','Noah','Connor','Lucas','Mason','Owen','Jacob','Jack','Carter','Caleb','Dylan','Riley','Cole','Logan','James','Luke','Matthew','Nathan','Brady','Tyler','William','Nicholas','Evan','Gavin','Ryan','Sam','Oliver','Max','Isaac','Adam','Mikael','Viktor','Anton','Emil','Linus','Leo','Felix','Hugo','Oscar','Erik','Johan','Matti','Jussi','Elias','Sami','Jan','Lukas','Tomas','Pavel','Nikita','Alexei','Zachary','Gabriel','Julien','Etienne','Mathieu','Marc','Victor','Theo','Dominic','Bennett','Landon','Reid'];
const LAST=['Mercer','Bennett','Hayes','Callahan','Reeves','Crawford','Vaughn','Morrison','Clarke','Walsh','Dawson','McKenzie','Warren','Beckett','Sullivan','Knight','Walker','Fletcher','Hale','Foster','Murray','Fraser','Ritchie','Pearson','Bishop','Grant','Hughes','Brooks','McLeod','Atkinson','Ellis','Cameron','Keller','Bouchard','Gagnon','Lefebvre','Roy','Lavoie','Dubois','Deschamps','Lindstrom','Berglund','Sundberg','Nordstrom','Karlsson','Ekholm','Larsson','Holm','Salo','Lehtinen','Koskinen','Virtanen','Makinen','Heikkinen','Novak','Dvorak','Svoboda','Kral','Pavlov','Sokolov','Morozov','Volkov','Schmidt','Hoffmann','Weber','Braun'];
const POS=['C','LW','RW','D','G'], PERSONALITIES=['Team-first','Ambitious','Reserved','Competitive','Loyal','Independent'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));const round=(x,d=0)=>Math.round(x*10**d)/10**d;
function random(s){let x=s.rng|0; x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0||123456789;return s.rng/4294967296;}
const rand=(s,a,b)=>a+random(s)*(b-a),ri=(s,a,b)=>Math.floor(rand(s,a,b+1)),pick=(s,a)=>a[Math.floor(random(s)*a.length)],noise=(s)=>random(s)+random(s)+random(s)-1.5;
function shuffle(s,a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=ri(s,0,i);[a[i],a[j]]=[a[j],a[i]];}return a;}
const stats=()=>({gp:0,g:0,a:0,pts:0,shots:0,pim:0,plus:0,toi:0,w:0,ga:0,sa:0,so:0});
const record=()=>({gp:0,w:0,l:0,otl:0,pts:0,gf:0,ga:0,streak:0,last:[]});
function name(s){return pick(s,FIRST)+' '+pick(s,LAST);}
// One original career-ceiling model drives stars, role labels, scouting, development and asset value.
const POTENTIAL_BANDS=[
 {min:98,max:99,stars:5,f:'Generational',d:'Generational',g:'Generational'},
 {min:94,max:97,stars:5,f:'Franchise',d:'Franchise',g:'Franchise'},
 {min:89,max:93,stars:4.5,f:'Elite',d:'Elite',g:'Elite'},
 {min:83,max:88,stars:4,f:'Top 6 F',d:'Top 4 D',g:'Starter'},
 {min:78,max:82,stars:3.5,f:'Top 9 F',d:'Top 6 D',g:'Fringe Starter'},
 {min:74,max:77,stars:3,f:'Bottom 6 F',d:'7th D',g:'Backup'},
 {min:69,max:73,stars:2.5,f:'AHL Top 6 F',d:'AHL Top 4 D',g:'AHL Starter'},
 {min:64,max:68,stars:2,f:'AHL Depth F',d:'AHL Depth D',g:'AHL Backup'},
 {min:59,max:63,stars:1.5,f:'Minor League',d:'Minor League',g:'Minor League'},
 {min:53,max:58,stars:1,f:'Depth Prospect',d:'Depth Prospect',g:'Depth Prospect'},
 {min:0,max:52,stars:.5,f:'Long Shot',d:'Long Shot',g:'Long Shot'}
];
function mix(seed,id){let h=(Number(String(id).replace(/^p/,''))^seed)>>>0;h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296;}
function potentialBand(value,pos){let v=clamp(Math.round(Number(value)||0),0,99),b=POTENTIAL_BANDS.find(b=>v>=b.min);let color=b.min===98?'platinum':v>=b.min+Math.ceil((b.max-b.min+1)*.5)?'green':'gold';return {stars:b.stars,tier:b[pos==='G'?'g':pos==='D'?'d':'f'],color,value:v};}
function potentialReport(p,uncertainty=0){if(p.transcendent&&uncertainty<=1)return {stars:5,tier:'One of One',color:'aurora',value:99};let error=uncertainty?Math.round((mix(0x185adb,p.id)*2-1)*uncertainty*3):0;return potentialBand(clamp(p.pot+error,35,99),p.pos);}
// Development profiles are stable per franchise seed and player ID. The true
// ceiling, rate, and maturity age are internal simulation values, not scouting facts.
const DEVELOPMENT_ATTRS=['skating','shooting','passing','defense','physical','iq','discipline'];
const DEVELOPMENT_VERSION=2;
const GOALIE_ATTRIBUTES={reflexes:'Reflexes',positioning:'Positioning',tracking:'Tracking',glove:'Glove',blocker:'Blocker',fiveHole:'Five-hole',lateral:'Lateral movement',rebound:'Rebound control',puckHandling:'Puck handling',composure:'Composure',consistency:'Consistency',endurance:'Endurance',recovery:'Recovery'};
const GOALIE_KEYS=Object.keys(GOALIE_ATTRIBUTES),GOALIE_WEIGHTS=[.15,.15,.12,.075,.075,.065,.11,.08,.025,.055,.035,.025,.035];
const GOALIE_STYLES=['Butterfly','Hybrid','Stand-up'];
function goalieSkill(p){if(!p)return 65;return GOALIE_KEYS.reduce((n,k,i)=>n+(p.goalieAttrs?.[k]??p.ovr)*GOALIE_WEIGHTS[i],0);}
function ensureOnIceAttributes(s,p){
 if(p.pos==='G'){
  if(p.goalieAttrs&&GOALIE_KEYS.every(k=>Number.isFinite(p.goalieAttrs[k])))return;
  const u=n=>mix((s.seed^n)>>>0,p.id),roll=u(0x83531e),style=p.goalieStyle=GOALIE_STYLES[roll<.51?0:roll<.95?1:2];
  const old=p.attrs||{},a=p.ovr,anchors=[old.skating,old.defense,old.iq,old.defense,old.defense,old.physical,old.skating,old.defense,old.passing,old.iq,old.discipline,old.physical,old.skating];
  let raw=GOALIE_KEYS.map((k,i)=>a+((anchors[i]??a)-a)*.45+(u(0x671c31+i*13907)-.5)*16+(style==='Butterfly'&&[5,6].includes(i)?3:style==='Stand-up'&&[1,3,4].includes(i)?3:0));
  // Center new grades on the existing OVR without changing it or consuming RNG.
  let mean=raw.reduce((n,v,i)=>n+v*GOALIE_WEIGHTS[i],0);
  p.goalieAttrs=Object.fromEntries(GOALIE_KEYS.map((k,i)=>[k,clamp(Math.round(raw[i]+a-mean),35,99)]));
 }else if(!Number.isFinite(p.attrs?.faceoffs)){
  p.attrs??={};const iq=p.attrs.iq??p.ovr,physical=p.attrs.physical??p.ovr;
  p.attrs.faceoffs=clamp(Math.round((p.pos==='C'?78:p.pos==='D'?43:61)+(p.ovr-78)*.38+(iq-p.ovr)*.22+(physical-p.ovr)*.10+(mix(s.seed^0x9415a1,p.id)-.5)*31),35,99);
 }
}
const faceoffRating=p=>p?.pos==='G'?0:p?.attrs?.faceoffs??(p?.pos==='C'?78:p?.pos==='D'?43:61);

// No league-wide rating quotas or retroactive edits: new intake and individual
// annual transitions determine population. Each player has stable latent traits.
function careerTraits(s,p,d){
 if(d.modelVersion===DEVELOPMENT_VERSION)return d;
 const u=n=>mix((s.seed^n)>>>0,p.id);
 d.modelVersion=DEVELOPMENT_VERSION;d.adaptability=.85+u(0x6f229d)*.3;
 d.breakoutProne=u(0x47e6d8)<(d.archetype==='Late'?.16:.045);
 d.breakoutUsed=!!d.breakoutUsed;d.momentum=0;
 d.ageSensitivity=.88+u(0xa317d0)*.24;d.inactiveYears=0;
 return d;
}
function ensureDevelopment(s,p){
 if(p.development)return careerTraits(s,p,p.development);
 const u=n=>mix((s.seed^n)>>>0,p.id),q=u(0x6917ab1);
 let archetype=p.transcendent?'Steady':q<.15?'Early':q<.74?'Steady':q<.90?'Late':'Underachiever';
 let shift=archetype==='Early'?-2:archetype==='Late'?2:0;
 let peak=(p.pos==='G'?29:p.pos==='D'?28:26)+shift+Math.floor(u(0x51704a)*5)-2;
 let maturity=clamp(peak+1+Math.floor(u(0x22dac5)*3)-1,21,34);
 let decline=Math.max(maturity-1,(p.pos==='G'?33:p.pos==='D'?32:30)+Math.floor(u(0x195f9c)*5)-2+Math.sign(shift));
 let ceiling=clamp(p.pot+Math.round((u(0x66bb17)-.5)*6)-(archetype==='Underachiever'?6+Math.floor(u(0x167adb)*7):0),p.ovr,99);
 // New fictional cohorts: top observed tiers are possible, not automatic.
 // Preserve imported projections and any prior generated profile exactly.
 if(p.populationIntake===DEVELOPMENT_VERSION&&!p.transcendent){
  let limit=p.pot>=98?99:97;
  ceiling=clamp(p.pot+Math.round((u(0x66bb17)-.57)*6)-(archetype==='Underachiever'?6+Math.floor(u(0x167adb)*7):0),p.ovr,Math.max(p.ovr,limit));
 }
 if(p.transcendent)ceiling=99;
 p.development={archetype,peakAge:peak,maturityAge:maturity,declineAge:decline,ceiling,rate:.85+u(0x452abd)*.3,longevity:.8+u(0x327990)*.5,
  initialProjection:p.pot,peakOvr:p.ovr,establishedAt:p.age>=maturity?p.age:null,atCeiling:0,injuryDays:0,attrResidual:{},ovrResidual:0,lastChange:null};
 return careerTraits(s,p,p.development);
}
function migrateDevelopment(s){for(const p of Object.values(s.players)){ensureDevelopment(s,p);ensureOnIceAttributes(s,p);}return s;}
function developmentStage(p){
 const d=p.development,peak=d?.peakAge??(p.pos==='G'?29:p.pos==='D'?28:26),decline=d?.declineAge??(p.pos==='G'?33:p.pos==='D'?32:30);
 if(p.age>=decline+4)return 'Late-career decline';if(p.age>=decline)return 'Declining';
 if(p.age>=peak-1||d?.establishedAt!=null)return 'Prime';if(p.age>=peak-4)return 'Refining';return 'Developing';
}
function displayPotential(p,uncertainty=0){
 if(p.transcendent&&uncertainty<=1)return {...potentialReport(p,uncertainty),established:p.development?.establishedAt!=null};
 if(p.development?.establishedAt!=null){return {...potentialBand(p.development.peakOvr,p.pos),color:'white',established:true};}
 return {...potentialReport(p,uncertainty),established:false};
}
function developmentContext(s){
 let groups={};
 for(let p of Object.values(s.players)){let t=s.teams[p.team];if(!t||p.retired)continue;let key=t.league+'|'+(p.pos==='G'?'G':p.pos==='D'?'D':'F'),g=groups[key]??={ratings:0,n:0,pts:0,toi:0,sa:0,ga:0};g.ratings+=p.ovr;g.n++;g.pts+=p.stats.pts||0;g.toi+=p.stats.toi||0;g.sa+=p.stats.sa||0;g.ga+=p.stats.ga||0;}
 return groups;
}
function advanceDevelopment(s,p,context=developmentContext(s)){
 ensureOnIceAttributes(s,p);const d=ensureDevelopment(s,p),prev=p.ovr,age=++p.age,t=s.teams[p.team],st=p.stats||{},key=t&&t.league+'|'+(p.pos==='G'?'G':p.pos==='D'?'D':'F'),g=context[key],games=t?s.leagues[t.league].games:0;
 const variation=n=>(mix((s.seed^Math.imul(s.year||0,0x45d9f3b)^n)>>>0,p.id)*2-1);
 let opportunity=games?clamp(p.pos==='G'?(st.gp||0)/(games*.45):(st.toi||0)/(games*(p.pos==='D'?19:14)),0,1):0;
 let training=t?(.82+(t.coach+t.facilities)/200*.22):.85;
 // Prospect identities with incomplete starting affiliations are not treated as
 // unemployed adults. Real ice time matters increasingly once junior age ends.
 let access=t?.league?(.52+.48*opportunity):age<=21?.60:.28;
 let environment=training*(.78+(p.work||65)/100*.36)*(.87+(p.morale+p.trust)/200*.18)*access;
 let challenge=g?clamp(1-Math.max(0,Math.abs(prev-g.ratings/g.n)-8)*.018,.68,1):.83;
 let performance=1;
 if(g&&p.pos==='G'&&st.sa>=150&&g.sa){performance=clamp(1+((1-st.ga/st.sa)-(1-g.ga/g.sa))*.9,.92,1.08);}
 else if(g&&st.toi>=150&&g.toi){let expected=g.pts/g.toi*clamp(1+(prev-g.ratings/g.n)*.035,.45,1.65);if(expected>0)performance=clamp(1+((st.pts/st.toi)/expected-1)*.09,.88,1.12);}
 let injury=clamp(1-d.injuryDays/240,.60,1);
 // Persistent evidence, not an individual high-scoring game, can trigger a
 // rare delayed breakthrough. This advances the hidden practical ceiling only;
 // the original public scouting projection stays intact.
 d.momentum=clamp(d.momentum*.60+(performance-1)*4.0+(opportunity-.55)*.35,-1,1);
 if(d.breakoutProne&&!d.breakoutUsed&&!p.transcendent&&age>=22&&age<=d.maturityAge+1&&d.establishedAt==null&&opportunity>=.65&&injury>=.82&&d.momentum>.14&&variation(0x3e7f19)>.30){
  d.ceiling=clamp(d.ceiling+2+Math.floor((variation(0x4187e2)+1)*1.5),prev,Math.max(prev,d.ceiling,p.pot>=98?99:97));d.breakoutUsed=true;
 }
 let gap=Math.max(0,d.ceiling-prev);
 d.inactiveYears=!t&&age>=24?(d.inactiveYears||0)+1:0;
 let rate=age<d.peakAge-4?.25:age<d.peakAge-1?.16:age<=d.maturityAge?.095:.035;
 if(d.archetype==='Early')rate*=age<=22?1.23:.75;
 if(d.archetype==='Late')rate*=age<=22?.65:1.27;
 if(d.archetype==='Underachiever')rate*=.76;
 if(d.establishedAt!=null)rate*=.35;
 let growth=gap*rate*d.rate*environment*challenge*performance*injury*d.adaptability*(1+.12*variation(0x723dab));
 // Exceptional careers are not held to the ordinary projection distribution.
 if(p.populationIntake===DEVELOPMENT_VERSION&&p.pot>=98&&age<=d.maturityAge)growth*=1.42;
 if(p.transcendent&&age<=d.maturityAge)growth*=1.12;
 const isG=p.pos==='G',keys=isG?GOALIE_KEYS:DEVELOPMENT_ATTRS,attrs=isG?p.goalieAttrs:p.attrs;
 const weights=isG?GOALIE_WEIGHTS:p.pos==='D'?[.17,.09,.14,.25,.12,.18,.05]:[.21,.23,.17,.12,.09,.14,.04];
 const declineOffsets=isG?[-2,3,2,-1,-1,0,-2,1,2,3,3,-2,-2]:[-2,0,1,2,-1,3,2];
 let factors=[age<=22?1.32:.75,age<=25?1.14:.89,age<=25?1.13:.94,age<21?.73:1.19,age<=19?.75:age<=26?1.3:.82,age<21?.68:1.25,age<21?.78:1.12];
 if(isG)factors=GOALIE_KEYS.map((k,i)=>[0,3,4,5,6,11,12].includes(i)?(age<=24?1.22:.83):(age<=23?.70:1.18));
 let change=0;
 for(let i=0;i<keys.length;i++){
  const k=keys[i],years=age-(d.declineAge+declineOffsets[i]);
  let loss=years>=0?(.32+.30*years+.14*Math.max(0,years-3))*d.ageSensitivity/d.longevity:0;
  // Long careers are possible for excellent players; skating/physical decline
  // is earlier than anticipation and passing, including for a star.
  if(p.transcendent)loss*=.85;
  if(d.inactiveYears>=2&&age>=26)loss+=Math.min(.50,.18*(d.inactiveYears-1));
  if(age>=d.declineAge&&d.injuryDays>80)loss+=Math.min(.45,(d.injuryDays-80)/240);
  let old=attrs[k],delta=growth*factors[i]-loss+variation(0x379610+i*11239)*.48;
  let exact=old+delta+(d.attrResidual[k]||0),next=clamp(Math.round(exact),35,99);
  d.attrResidual[k]=next===35||next===99?0:exact-next;attrs[k]=next;
  change+=(next-old)*weights[i];
 }
 if(!isG){
  // Draw technique can improve independently of skating/scoring. Center
  // practice, age, and actual NHL draw volume influence the curve.
  let draws=(st.fow||0)+(st.fol||0),practice=clamp(draws/600,0,1),skill=p.attrs.faceoffs;
  let delta=(age<d.maturityAge?growth*.52:0)+(age<32?practice*.20:0)-Math.max(0,age-(d.declineAge+2))*.23+variation(0x8aa97d)*.29;
  let next=clamp(Math.round(skill+delta+(d.attrResidual.faceoffs||0)),35,99);
  d.attrResidual.faceoffs=next===35||next===99?0:skill+delta+(d.attrResidual.faceoffs||0)-next;p.attrs.faceoffs=next;
 }
 let exact=prev+change+d.ovrResidual,upper=Math.max(prev,d.ceiling);
 p.ovr=clamp(Math.round(exact),40,upper);d.ovrResidual=p.ovr===40||p.ovr===upper?0:exact-p.ovr;
 d.peakOvr=Math.max(d.peakOvr,p.ovr);d.lastChange=p.ovr-prev;d.injuryDays=0;
 d.atCeiling=age>=20&&d.ceiling-p.ovr<=1?d.atCeiling+1:0;
 if(d.establishedAt==null&&(age>=d.maturityAge||d.atCeiling>=2))d.establishedAt=age;
 return d.lastChange;
}

// Synthetic classes fluctuate in quality, with position-specific upside.
 // Opening data and all existing player identities remain untouched.
function generatedPotential(s,id,t,age,ovr,prior,pos,intake=false){
 if(age>22||t.league==='PRO'||intake&&t.league==='DEV'){
  // Generic new minor/overseas depth is not a second lottery of future stars.
  return clamp(Math.max(ovr,Math.min(intake?ovr+3:97,prior)),ovr,99);
 }
 let q=mix(s.seed^0x5f3313,id),b;
 if(!intake)b=q<.0008?[98,99]:q<.008?[94,97]:q<.05?[89,93]:q<.19?[83,88]:q<.35?[78,82]:q<.55?[74,77]:q<.76?[69,73]:q<.91?[64,68]:[53,63];
 else{
  let birth=s.year+(phaseOffseason(s)?1:0)-age,quality=.84+mix(s.seed^0x326db9,birth)*.32,upside=quality*(pos==='G'?.79:pos==='D'?.96:1);
  b=q<.00065*upside?[98,99]:q<.0055*upside?[94,97]:q<.041*upside?[89,93]:q<.162*upside?[83,88]:q<.33?[78,82]:q<.55?[74,77]:q<.77?[69,73]:q<.92?[64,68]:[53,63];
 }
 return Math.max(ovr,Math.floor(b[0]+mix(s.seed^0x472ba9,id)*(b[1]-b[0]+1)));
}
function intakePosition(s,counts=null){
 // Roughly twelve forwards, six/seven defensemen and two goalies per
 // development roster. Weight by genuine vacancies rather than 1/5 per position.
 let r=random(s),f=counts?Math.max(0,12-counts.F):.60,d=counts?Math.max(0,7-counts.D):.30,g=counts?Math.max(0,2-counts.G):.10;
 if(!f&&!d&&!g){f=.60;d=.30;g=.10;}r*=f+d+g;
 return r<f?['C','LW','RW'][Math.min(2,Math.floor(r/Math.max(f,.0001)*3))]:r<f+d?'D':'G';
}
function applyPotential(s,p,grade){if(!Number.isInteger(grade)||grade<1||grade>10)return;let b=POTENTIAL_BANDS[grade],value=b.min+Math.floor(mix(s.seed^0x3ffae1,p.id)*(b.max-b.min+1));if((grade===1&&(p.ovr>=95||(p.age<=21&&p.ovr>=88)))||(grade<=2&&p.age<=21&&p.ovr>=91))value=98+(p.ovr>=95?1:0);p.pot=clamp(Math.max(p.ovr,value),40,99);p.sourcePotentialGrade=grade;}
function makePlayer(s,t,pos,age,ovr,pot,intake=false){let id='p'+(++s.nextPlayer);pot=generatedPotential(s,id,t,age,ovr,pot,pos,intake);
 // Rare top-end entrants can be unusually NHL-ready, but early readiness
 // varies within a potential band and even these players can disappoint.
 if(intake&&t.league!=='PRO'&&t.league!=='DEV'&&age<=20&&pot>=94){
  let floor=(pot>=98?76:68)+(age-18)*3+Math.floor(mix(s.seed^0xb766dc,id)*7);
  ovr=clamp(Math.max(ovr,floor),ovr,pot);
 }
 let junior=t.league!=='PRO'&&t.league!=='DEV';let attrs={skating:clamp(ovr+ri(s,-8,9),35,99),shooting:clamp(ovr+ri(s,-11,10),35,99),passing:clamp(ovr+ri(s,-8,9),35,99),defense:clamp(ovr+ri(s,-10,10),35,99),physical:clamp(ovr+ri(s,-10,10),35,99),iq:clamp(ovr+ri(s,-7,10),35,99),discipline:clamp(ovr+ri(s,-10,10),35,99)};let hit=junior?0:round(clamp(.775+Math.pow(Math.max(0,ovr-68)/22,2.3)*10.8+rand(s,-.35,.6),.775,14.5),2);if(t.league==='DEV')hit=round(rand(s,.78,1.2),2);return {id,name:name(s),pos,age,ovr,pot,...(intake?{populationIntake:DEVELOPMENT_VERSION}:{}),attrs,team:t.id,rights:junior?null:(t.parent||t.id),contract:{hit,years:junior?0:ri(s,1,5)},personality:pick(s,PERSONALITIES),work:ri(s,45,95),morale:ri(s,61,88),trust:ri(s,60,91),role:ovr>=86?'Star':ovr>=80?'Core':ovr>=75?'Regular':'Depth',usage:'Auto',request:false,listed:false,injury:0,fatigue:0,stats:stats(),leagueStats:{},history:[],scouted:0,events:[],retired:false};}
function makeTeam(s,city,nick,abbr,league,conf,div){let id=league+'-'+abbr;let t={id,city,name:nick,abbr,league,conf,div,window:pick(s,['Contender','Balanced','Rebuilding']),coach:ri(s,65,91),facilities:ri(s,65,94),gm:ri(s,65,91),record:record(),history:[],picks:[],parent:null,affiliate:null,logoHue:ri(s,0,359)};s.teams[id]=t;return t;}
// Public scouting grades are draft-round signals, not observed overall or career potential.
function sourceIdentity(name,dob){return String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')+'|'+String(dob||'');}
function sourceProspects(s,data){
 let records=data?.historical?.scouting2027||[],byIdentity=new Map(),report={total:records.length,linked:0,added:0,conflicts:[]};
 for(let p of Object.values(s.players)){if(!p.birthDate||(!p.real&&!p.source))continue;let k=sourceIdentity(p.name,p.birthDate);if(!byIdentity.has(k))byIdentity.set(k,[]);byIdentity.get(k).push(p);}
 let leagueMap={OHL:'OHL',WHL:'WHL',QMJHL:'QMJ',USHL:'USJ','NTDP - USHL':'NTD'};
 for(let q of records){
  let k=sourceIdentity(q.name,q.dob),matches=byIdentity.get(k)||[],p=matches.length===1?matches[0]:null;
  if(matches.length>1||(p&&(p.real||p.rights||p.drafted))){report.conflicts.push({id:q.id,name:q.name,reason:'Duplicate identity or existing NHL rights/draft record'});continue;}
  if(p){report.linked++;p.draftYear=2027;}
  else{
   let age=s.year-Number(q.dob.slice(0,4))-(q.dob.slice(5)>'10-01'?1:0);
   let league=leagueMap[q.league],token=sourceIdentity(q.team,'').split('|')[0];
   let exact=Object.values(s.teams).filter(t=>t.league===league&&[t.city,t.name,t.city+' '+t.name].some(n=>sourceIdentity(n,'').split('|')[0]===token));
   let club=exact.length===1?exact[0]:null;
   // Overlapping modeled starting ratings; independent stochastic potential.
   let band={A:[64,76],B:[59,71],C:[54,67],W:[48,65],LV:[50,69]}[q.grade]||[48,65];
   let ov=ri(s,band[0],band[1]);
   p=makePlayer(s,club||{id:null,league:'EUR',parent:null},q.pos,age,ov,ov);p.name=q.name;p.birthDate=q.dob;p.source='central-scouting';p.draftYear=2027;p.rights=null;p.contract={hit:0,years:0};
   // A and B grades modestly shift the ceiling distribution without guaranteeing a career tier.
   let adjustment={A:9,B:5,C:2,W:0,LV:0}[q.grade]||0;
   p.pot=clamp(Math.max(p.ovr,p.pot+adjustment),p.ovr,97);
   if(club){let replacement=roster(s,club.id).find(x=>!x.real&&!x.source&&x.pos===q.pos);if(replacement)delete s.players[replacement.id];}
   s.players[p.id]=p;byIdentity.set(k,[p]);report.added++;
  }
  p.csProspectId=q.id;p.csGrade=q.grade;p.csGradeDate=q.gradeDate;p.csTeam=q.team;p.csLeague=q.league;
 }
 // Verified named future prospects: update source position only when precise, and
 // preserve a source club independently of simulation placement.
 for(let q of data?.historical?.namedProspects||[]){
  let matches=byIdentity.get(sourceIdentity(q.name,q.dob))||[];
  if(matches.length!==1||matches[0].rights||matches[0].real)continue;
  let p=matches[0];p.draftYear=q.draftYear;
  if(POS.includes(q.pos))p.pos=q.pos;
  p.verifiedClub=q.team;p.verifiedClubSource=q.source;
  let target=Object.values(s.teams).filter(t=>t.league!=='PRO'&&sourceIdentity(t.city+' '+t.name,'')===sourceIdentity(q.team,''));
  if(target.length===1&&p.team!==target[0].id){
   let replace=roster(s,target[0].id).find(x=>!x.real&&!x.source&&x.pos===p.pos);
   if(replace)delete s.players[replace.id];
   p.team=target[0].id;
  }
 }
 s.scoutingImport=report;
}

function internationalPlayer(s,n,pos,dob,realName,sourceClub){
 let temp={...s,rng:((s.seed^Math.imul(s.nextPlayer+1,2654435761))>>>0)||1};
 let age=dob?Math.floor((Date.UTC(s.year,9,1)-Date.parse(dob))/(365.25*DAY_MS)):ri(temp,17,19);
 let position=pos==='F'?pick(temp,['C','LW','RW']):pos,ovr=clamp(54+(age-16)*4+ri(temp,0,11),50,78);
 let p=makePlayer(temp,{id:null,league:'INT'},position,age,ovr,clamp(ovr+ri(temp,9,20),ovr,93));
 s.nextPlayer=temp.nextPlayer;p.team=null;p.rights=null;p.contract={hit:0,years:0};p.nationalFederation=n;p.nationalBirthYear=dob?Number(dob.slice(0,4)):s.year-age;p.federationStatus=dob?'published-2027':'simulated';p.internationalOnly=true;
 if(realName){p.name=realName.split(' ').map((v,i)=>i===0?v:v===v.toUpperCase()?v[0]+v.slice(1).toLowerCase():v).join(' ');p.birthDate=dob;p.sourceClub=sourceClub;}
 s.players[p.id]=p;return p;
}
function internationalMatch(s,e,f){
 let temp={...s,rng:((s.seed^Math.imul(e.year,2246822519)^Math.imul(e.fixtures.indexOf(f)+1,3266489917))>>>0)||1,club:f.home,day:f.day,teams:{},results:[],events:[],players:{},nextEvent:0};
 let rs={};for(let n of [f.home,f.away]){temp.teams[n]={id:n,league:'INT',city:International.NAMES[n],name:'U20',record:record(),playoffRecord:record()};rs[n]=e.rosters[n].map(id=>{let p=JSON.parse(JSON.stringify(s.players[id]));p.team=n;p.stats=stats();p.leagueStats={};p.clubStats={};p.playoffClubStats={};p.playoffStats=stats();p.injury=0;p.fatigue=0;temp.players[id]=p;return p;});}
 return recordGame(temp,{...f,league:'INT'},rs,false,{ot:f.stage==='group'?300:f.stage==='gold'?1200:600,continuous:f.stage==='gold',calibration:e.calibration,matchups:[International.matchup(e,f.home,f.away),International.matchup(e,f.away,f.home)]});
}

function newGame(seed=20261225,club='PRO-TOR',gm='General Manager',data=null){let s={version:VERSION,seed,rng:seed>>>0||1,nextPlayer:0,nextEvent:0,year:2026,salaryCap:CAP,capHistory:[{year:2026,cap:CAP}],day:0,phase:'regular',club,gm,teams:{},players:{},leagues:{},schedule:[],results:[],events:[],draftOrder:[],draftIndex:0,draftClass:[],draftLog:[],history:[],freeAgents:[],scoutBudget:12,tradeLog:[],settings:{},playoffs:null};
 s.leagues.PRO={id:'PRO',name:'National Hockey League (NHL)',level:'Major professional',games:84,teams:[]};s.leagues.DEV={id:'DEV',name:'American Hockey League (AHL)',level:'Affiliate',games:72,teams:[]};
 for(let i=0;i<PRO.length;i++){let [city,nick,abbr]=PRO[i];let t=makeTeam(s,city,nick,abbr,'PRO',i<16?'East':'West',['Atlantic','Metro','Central','Pacific'][Math.floor(i/8)]);s.leagues.PRO.teams.push(t.id);t.logoKey=abbr;let a=makeTeam(s,AHL[i][0],AHL[i][1],abbr+'2','DEV',t.conf,t.div);a.logoKey=AHL[i].join(' ');a.parent=t.id;t.affiliate=a.id;s.leagues.DEV.teams.push(a.id);for(let k=0;k<23;k++){let pos=['C','C','C','C','LW','LW','LW','LW','RW','RW','RW','RW','D','D','D','D','D','D','D','G','G','C','D'][k],age=ri(s,20,36),base=pos==='G'?rand(s,74,87):rand(s,72,88),ovr=Math.round(clamp(base+noise(s)*4,68,94)),p=makePlayer(s,t,pos,age,ovr,clamp(ovr+ri(s,0,age<24?12:4),ovr,98));s.players[p.id]=p;} for(let k=0;k<22;k++){let age=ri(s,19,32),ovr=ri(s,61,76),p=makePlayer(s,a,POS[k%5],age,ovr,clamp(ovr+ri(s,2,age<24?20:7),ovr,95));s.players[p.id]=p;}for(let yr=s.year+1;yr<=s.year+4;yr++)for(let r=1;r<=7;r++)t.picks.push({id:`${yr}-${abbr}-${r}`,year:yr,round:r,origin:t.id});}
 let feederConfig=FEEDERS.map(([id,nm,level,cities])=>{
  if(data?.legacy&&['OHL','WHL','QMJ'].includes(id)){
   const official=(data?.chlClubs?.clubs||[]).filter(t=>t.league===id);
   let mapped=data.legacy.teams.filter(t=>t.group===id).map(t=>{const x=official.find(x=>x.legacy_team_code===t.code);return x?[x.city,x.nickname,x]:[t.city,t.name.startsWith(t.city)?t.name.slice(t.city.length).trim():t.name];});
   mapped.push(...official.filter(t=>t.legacy_team_code==null).map(t=>[t.city,t.nickname,t]));
   return [id,nm,level,mapped];
  }
  if(id==='USJ'&&data?.leagueDirectory?.clubs){
   const directory=data.leagueDirectory.clubs.filter(t=>t.league==='USHL'&&t.status==='active');
   const existing=cities.map(([city,nick])=>[city,nick,directory.find(t=>t.team_name===city+' '+nick)]);
   existing.push(...directory.filter(t=>!cities.some(([city,nick])=>t.team_name===city+' '+nick)).map(t=>[t.city,t.nickname,t]));
   return [id,nm,level,existing];
  }
  return [id,nm,level,cities];});
 for(let [id,nm,level,cities] of feederConfig){let l=s.leagues[id]={id,name:nm,level,games:level==='College'?30:level==='Overseas'?48:44,teams:[]};cities.forEach(([city,nick,evidence],i)=>{let t=makeTeam(s,city,nick,id+(i+1),id,'',evidence?.division||'');t.logoKey=evidence?.game_logo_key||(city+' '+nick).trim();if(evidence){t.officialClubId=evidence.source_id||null;t.officialClubSource=evidence.source;t.legacyClubCode=evidence.legacy_team_code??null;t.clubRosterStatus=evidence.legacy_team_code==null?'modeled_roster_no_legacy_match':'legacy_roster_partial';}l.teams.push(t.id);for(let k=0;k<21;k++){let age=level==='Junior'?ri(s,16,20):level==='College'?ri(s,18,24):ri(s,17,34),ovr=level==='Junior'?ri(s,48,71):level==='College'?ri(s,58,76):ri(s,65,83),potential=clamp(ovr+ri(s,age<=21?6:0,age<=21?28:8),ovr,98);let p=makePlayer(s,t,POS[k%5],age,ovr,potential);if(age<=19)p.draftYear=s.year+(age<=16?3:age===17?2:1);else if(age===20&&random(s)<.25)p.draftYear=s.year+1;s.players[p.id]=p;}});}
 const normIdentity=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const identityKey=(name,dob)=>normIdentity(name)+'|'+dob, legacyIdentity=new Map();
 for(const q of data?.legacy?.players||[]){let key=identityKey(q.name,q.birthDate);if(!legacyIdentity.has(key))legacyIdentity.set(key,[]);legacyIdentity.get(key).push(q);}
 const applyFacts=(p,rows,contractEligible=true)=>{let grades=rows.filter(q=>Number.isInteger(q.potentialGrade));if(grades.length===1)applyPotential(s,p,grades[0].potentialGrade);let contracts=rows.filter(q=>q.contract&&q.contract.hit>0&&q.contract.years>0),drafts=rows.filter(q=>q.draft);
 if(contractEligible&&contracts.length===1){p.contract={hit:contracts[0].contract.hit,years:contracts[0].contract.years,source:'legacy'};p.legacyId=contracts[0].sourceId;}
 if(drafts.length===1){let d=drafts[0].draft,teamName=data.legacy.teams.find(t=>t.code===d.teamCode)?.name,team=Object.values(s.teams).find(t=>t.league==='PRO'&&normIdentity(t.city+' '+t.name)===normIdentity(teamName));p.drafted={year:d.year,overall:d.overall,team:team?.id||null,sourceTeam:teamName||null,source:'legacy'};if(p.rights)p.draftYear=null;}};

 if(data&&data.rosters){for(let tid of s.leagues.PRO.teams){let t=s.teams[tid],r=data.rosters[t.abbr];if(!r)continue;let players=[...(r.forwards||[]),...(r.defensemen||[]),...(r.goalies||[])];if(players.length<18)continue;let old=roster(s,tid);old.forEach(x=>delete s.players[x.id]);for(let q of players){let age=Math.floor((Date.UTC(s.year,9,1)-new Date(q.birthDate+'T00:00:00Z').getTime())/(365.25*DAY_MS));if(!Number.isFinite(age))age=26;let pos=({L:'LW',R:'RW',C:'C',D:'D',G:'G'})[q.positionCode]||'C';let metric=data.stats?.[q.id];let exactRows=legacyIdentity.get(identityKey((q.firstName?.default||'')+' '+(q.lastName?.default||''),q.birthDate))||[],rated=exactRows.filter(r=>Number.isFinite(r.ratingSeed));let sourceRating=rated.length===1?rated[0].ratingSeed:null;let ovr=sourceRating?Math.round(clamp(sourceRating*.78+(metric?.ovr||sourceRating)*.22,60,98)):metric?Math.round(clamp(metric.ovr,66,96)):Math.round(clamp(75+noise(s)*9+(age>=24&&age<=32?3:0),68,88));let p=makePlayer(s,t,pos,age,ovr,clamp(ovr+ri(s,0,age<24?13:4),ovr,98));p.name=(q.firstName?.default||'')+' '+(q.lastName?.default||'');p.nhlId=q.id;p.headshot=q.headshot||null;p.number=q.sweaterNumber;p.country=q.birthCountry;p.real=true;p.birthDate=q.birthDate;applyFacts(p,exactRows);if(sourceRating)p.sourceRating=sourceRating;s.players[p.id]=p;}let active=roster(s,tid).sort((a,b)=>b.ovr-a.ovr),keep=[];for(let [pos,limit] of [['G',2],['D',7]])keep.push(...active.filter(p=>p.pos===pos).slice(0,limit));keep.push(...active.filter(p=>p.pos!=='G'&&p.pos!=='D').slice(0,23-keep.length));for(let q of active.filter(p=>!keep.includes(p))){q.team=t.affiliate;if(q.contract.source!=='legacy')q.contract.hit=.9;} }s.realRoster=true;}
 if(data?.legacy){let norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');let known=new Set(Object.values(s.players).filter(p=>p.real).map(p=>norm(p.name)));let clubMap={};let lt=data.legacy.teams;for(let q of lt){let target=Object.values(s.teams).find(t=>t.legacyClubCode===q.code||norm((t.city+' '+t.name).trim())===norm(q.name));if(q.group==='NHL'&&!target){if(q.name==='Golden Knights')target=s.teams['PRO-VGK'];if(q.name==='Kraken')target=s.teams['PRO-SEA'];}if(q.name==='Firebirds')target=s.teams['DEV-SEA2'];if(q.name==='Silver Knights')target=s.teams['DEV-VGK2'];if(target)clubMap[q.code]=target.id;}s.legacyCount=0;let sorted=data.legacy.players.slice().sort((a,b)=>(b.teamCode>0?1:0)-(a.teamCode>0?1:0));let legacyPerTeam={};for(let q of sorted){let nk=norm(q.name),age=Math.floor((Date.UTC(s.year,9,1)-new Date(q.birthDate+'T00:00:00Z'))/(365.25*DAY_MS));if(known.has(nk)||nk.length<5||age<15||age>40||!POS.includes(q.position))continue;let src=lt[q.teamCode-1],tid=clubMap[q.teamCode],rights=clubMap[q.rightsCode];if(rights&&!rights.startsWith('PRO-'))rights=null;let explicit=src?.name.match(/^(20\d\d) Prospects/),destination=tid&&s.teams[tid],sourceGroup=src?.group;let draftYear=explicit?Number(explicit[1]):null;
 if(destination?.league==='PRO'){if(data.rosters?.[destination.abbr])continue;}if(src?.name==='USNTDP Juniors'){tid=s.leagues.NTD.teams[age<18?0:1];destination=s.teams[tid];}if(!destination&&!explicit&&!rights&&!(q.teamCode===0&&age<=20))continue;if(!destination&&rights&&age>29)continue;if(!destination&&!rights&&!draftYear){if(age===20)continue;draftYear=s.year+Math.max(1,18-age+1);}if(destination&&['OHL','QMJ','WHL','USJ','NTD'].includes(destination.league)&&!rights&&!draftYear)draftYear=s.year+Math.max(1,18-age+1);
 let fakeTeam=destination||{id:null,league:'EUR',parent:null};let base=Number.isFinite(q.ratingSeed)?Math.round(q.ratingSeed):destination?.league==='DEV'?ri(s,60,77):destination?.league==='PRO'?ri(s,70,86):age<=20?ri(s,48,70):ri(s,62,78);let x=makePlayer(s,fakeTeam,q.position,age,base,clamp(base+ri(s,age<=22?7:0,age<=22?25:8),base,98));x.name=q.name;x.source='legacy';if(Number.isFinite(q.ratingSeed))x.sourceRating=q.ratingSeed;x.legacyId=q.sourceId;x.birthDate=q.birthDate;x.team=destination?.id||null;x.rights=rights||(destination?.league==='PRO'?destination.id:destination?.league==='DEV'?destination.parent:null);if(x.rights)x.draftYear=null;else if(draftYear)x.draftYear=draftYear;if(destination?.league==='DEV')x.contract={hit:.85,years:ri(s,1,3)};if(!destination)x.contract={hit:0,years:0};applyFacts(x,[q],destination?.league==='PRO'||destination?.league==='DEV');
 if(destination&&destination.league!=='PRO'){let replace=roster(s,destination.id).find(p=>!p.source&&!p.real&&p.pos===q.position)||roster(s,destination.id).find(p=>!p.source&&!p.real);if(replace)delete s.players[replace.id];legacyPerTeam[destination.id]=(legacyPerTeam[destination.id]||0)+1;}s.players[x.id]=x;known.add(nk);s.legacyCount++;}s.legacySource=data.legacy.source;s.legacyTeamCounts=legacyPerTeam;}
 for(let p of Object.values(s.players)){
  let c=data?.contractEvidence?.contracts?.[p.nhlId];if(!c||!p.real||c.dob!==p.birthDate||s.year<c.startSeason||s.year>c.lastSeason)continue;
  p.contract={hit:(c.capHitUsdBySeason?.[s.year]??c.aavUsd)/1000000,years:c.lastSeason-s.year+1,source:c.sourceType||'official-announcement'};
  if(c.capHitUsdBySeason)p.contract.capHitUsdBySeason={...c.capHitUsdBySeason};
  if(c.signedExtension&&c.signedExtension.startSeason===c.lastSeason+1)p.contract.signedExtension={...c.signedExtension};
 }
 for(let t of Object.values(s.teams).filter(t=>t.league==='PRO')){let r=roster(s,t.id),total=r.reduce((n,p)=>n+p.contract.hit,0);let target=clamp(total,78+rand(s,0,14),CAP-4),fixed=r.filter(p=>['legacy','official-announcement','public-contract-reference'].includes(p.contract.source)).reduce((n,p)=>n+p.contract.hit,0),modeled=r.filter(p=>!['legacy','official-announcement','public-contract-reference'].includes(p.contract.source)),modeledTotal=total-fixed;if(!fixed&&total>0&&Math.abs(target-total)>.1){for(let p of modeled)p.contract.hit=round(Math.max(.775,p.contract.hit*target/total),2);}else if(total>CAP&&modeledTotal>0){for(let p of modeled)p.contract.hit=round(Math.max(.775,p.contract.hit*Math.max(0,CAP-fixed)/modeledTotal),2);}}
 // Reconcile completed draft slots from two independent NHL endpoint records.
 // Never infer current rights from a drafting club, and leave conflicts unresolved.
 let historical=data?.historical,officialDraftUpdates=0;
 if(historical)for(let p of Object.values(s.players)){
  if(!p.birthDate||(!p.real&&!p.source))continue;
  let key=sourceIdentity(p.name,p.birthDate),identity=historical.players[key]||historical.players[historical.aliases[key]];
  if(!identity?.nhlId||identity.dob!==p.birthDate||(p.nhlId&&String(p.nhlId)!==identity.nhlId))continue;
  let f=historical.draftAudit?.[identity.nhlId];
  if(!f||f.status!=='official_profile_and_draft_slot_agree'||f.year>s.year)continue;
  let clubId=s.teams['PRO-'+f.team]?'PRO-'+f.team:null;
  p.drafted={year:f.year,overall:f.overall,team:clubId,sourceTeam:f.team,source:'official-reconciled'};
  p.draftYear=null;officialDraftUpdates++;
 }
 s.officialDraftUpdates=officialDraftUpdates;
 initializePickClaims(s,data?.pickAudit);sourceProspects(s,data);normalizeInitialContractCapacity(s);seedScoringProfiles(s);migrateContracts(s);seedWaiverHistory(s,data);
 if(!s.teams[club]||s.teams[club].league!=='PRO')s.club='PRO-TOR';initializeSeason(s);cpuReviewStrategies(s,{fresh:true});let r=roster(s,s.club).filter(p=>p.pos!=='G').sort((a,b)=>b.ovr-a.ovr);let star=r[0];star.morale=65;star.trust=62;event(s,'welcome','Welcome to the front office',`You have been appointed general manager of the ${s.teams[s.club].city} ${s.teams[s.club].name}. Ownership expects a competitive roster, responsible cap management and a long-term development plan.`,null,s.club,'info');event(s,'meeting','Leadership group wants clarity',`${star.name} has asked to discuss the direction of the franchise. He wants to know whether management intends to compete now or build for the future.`,star.id,s.club,'decision',['Reassure player','Set rebuild expectations','Decline meeting']);lifecycleMigration(s);International?.init(s,data,internationalPlayer);Scouting?.init(s,International);return s;}
function roster(s,tid){return Object.values(s.players).filter(p=>!p.retired&&p.team===tid);}
function date(s,day=s.day){return new Date(Date.UTC(s.year,9,1)+day*DAY_MS).toISOString().slice(0,10);}
function scheduleLeague(s,l){let a=shuffle(s,l.teams);if(a.length%2)a.push(null);let rounds=a.length-1,matches=[];for(let r=0;r<l.games;r++){let fixtures=[];for(let j=0;j<a.length/2;j++){let x=a[j],y=a[a.length-1-j];if(x&&y)fixtures.push((r+j)%2?[y,x]:[x,y]);}let day=1+Math.floor(r*(l.id==='PRO'&&l.games===84?196:178)/Math.max(1,l.games-1));fixtures.forEach(([home,away])=>matches.push({id:`${s.year}-${l.id}-${r}-${home}`,day,league:l.id,home,away,played:false}));a=[a[0],a[a.length-1],...a.slice(1,a.length-1)];}return matches;}
function initializeSeason(s){if(s.draftLottery?.year){s.draftLotteryArchive??={};s.draftLotteryArchive[s.draftLottery.year]=s.draftLottery;}delete s.draftLottery;s.phase='regular';s.day=0;s.schedule=[];s.results=[];s.playoffs=null;s.draftOrder=[];s.draftIndex=0;s.draftLog=[];s.scoutBudget=12;for(let t of Object.values(s.teams)){t.record=record();t.playoffRecord=record();}for(let p of Object.values(s.players)){p.stats=stats();p.leagueStats={};p.playoffStats=stats();p.clubStats={};p.playoffClubStats={};}delete s.scoringContext;for(let l of Object.values(s.leagues))s.schedule.push(...scheduleLeague(s,l));s.schedule.sort((a,b)=>a.day-b.day||a.id.localeCompare(b.id));s.draftClass=Object.values(s.players).filter(p=>Scouting.eligible(s,p)&&p.draftYear===s.year+1).map(p=>p.id);ensureDraftClass(s);migrateDevelopment(s);Scouting?.update(s,International,true);initCoaching(s,true);initStaff(s,true);}
function ensureDraftClass(s){let teams=Object.values(s.teams).filter(t=>s.leagues[t.league].level==='Junior'||s.leagues[t.league].level==='College');while(s.draftClass.length<270){let t=pick(s,teams),age=ri(s,17,18),p=makePlayer(s,t,intakePosition(s),age,ri(s,50,72),ri(s,77,98),true);p.pot=Math.max(p.ovr,p.pot);p.draftYear=s.year+1;s.players[p.id]=p;s.draftClass.push(p.id);}legendaryProspect(s);}
function event(s,type,title,body,playerId,teamId,priority='info',choices=[]){let e={id:'e'+(++s.nextEvent),day:s.day,year:s.year,type,title,body,playerId,teamId,priority,choices,read:false,resolved:false,result:null};s.events.unshift(e);if(s.events.length>350)s.events.length=350;return e;}
function inbox(s){return s.events.filter(e=>e.teamId===s.club||e.teamId==='WORLD');}
function proAssignment(s,p){return ['PRO','DEV'].includes(s.teams[p?.team]?.league);}
function underContract(s,p){return !!(p&&!p.retired&&(proAssignment(s,p)||p.contract?.nhlLoan&&p.rights)&&p.contract?.years>0&&p.contract?.hit>0&&p.contract?.scope!=='AHL-only');}
function organization(s,p){return underContract(s,p)?(p.contract?.nhlLoan?p.rights:s.teams[p.team].parent||p.team):p?.rights||null;}
function phaseOffseason(s){return ['draft-ready','draft-choice','draft','resign','free-agency','offseason'].includes(s.phase);}
function contractSeason(s){return ['resign','free-agency','offseason'].includes(s.phase)?s.year+1:s.year;}
function dayOf(s,month,day,year=s.year+1){return Math.round((Date.UTC(year,month-1,day)-Date.UTC(s.year,9,1))/DAY_MS);}
function signingDeadline(s){return dayOf(s,12,1,s.year);}
function tradeDeadline(s){return dayOf(s,3,5);}
function tradeWindowOpen(s){return phaseOffseason(s)||s.phase==='regular'&&s.day<=tradeDeadline(s);}
function leagueMinimum(s,year=contractSeason(s)){return year<=2025?.775:year===2026?.85:year===2027?.90:year===2028?.95:1;}
function buriedLimit(s,year=contractSeason(s)){return leagueMinimum(s,year)+.375;}
function retentionRows(p){return p.contract?.retentions||[];}
function retainedFraction(p){return retentionRows(p).reduce((sum,r)=>sum+r.fraction,0);}
function ownerHit(p){return Math.max(0,p.contract.hit*(1-retainedFraction(p)));}
function contractCount(s,tid){let affiliate=s.teams[tid]?.affiliate;return Object.values(s.players).filter(p=>underContract(s,p)&&organization(s,p)===tid).length;}
function chargeAt(s,p,assignment,extra=0){let a=Math.max(0,p.contract.hit*(1-retainedFraction(p)-extra));return assignment==='NHL'?a:assignment==='Loaned ELC'||assignment==='LOAN'?0:Math.max(0,a-buriedLimit(s));}
function capBreakdown(s,tid){
 let team=s.teams[tid],active=0,buried=0,retained=0,buyouts=0,retainedRows=[],buyoutRows=[],buriedRows=[];
 if(!team)return {active:0,buried:0,retained:0,buyouts:0,total:0,retainedRows,buyoutRows,buriedRows};
 if(team.league!=='PRO'){active=roster(s,tid).reduce((n,p)=>n+(p.contract?.hit||0),0);return {active:round(active,2),buried:0,retained:0,buyouts:0,total:round(active,2),retainedRows,buyoutRows,buriedRows};}
 for(let p of Object.values(s.players))if(underContract(s,p)){
  if(p.team===tid)active+=ownerHit(p);
  else if(p.team===team.affiliate){let charge=chargeAt(s,p,'AHL');buried+=charge;if(charge>0)buriedRows.push({playerId:p.id,name:p.name,charge:round(charge,3),years:p.contract.years});}
  for(let r of retentionRows(p))if(r.team===tid){let charge=p.contract.hit*r.fraction;retained+=charge;retainedRows.push({playerId:p.id,name:p.name,charge:round(charge,3),years:p.contract.years,fraction:r.fraction});}
 }
 let season=contractSeason(s);for(let b of s.buyoutLedger||[])if(season>=b.startSeason&&season<b.startSeason+b.horizon&&b.team===tid){let charge=b.annualCharges?.[season-b.startSeason]??b.annualCharge;buyouts+=charge;buyoutRows.push({...b,charge,years:b.startSeason+b.horizon-season});}
 return {active:round(active,3),buried:round(buried,3),retained:round(retained,3),buyouts:round(buyouts,3),total:round(active+buried+retained+buyouts,3),retainedRows,buyoutRows,buriedRows};
}
function cap(s,tid){return capBreakdown(s,tid).total;}
// Forward cap ledger: current commitments, extensions, buried and retained
// amounts, dead cap, and minimum-salary estimates for empty NHL positions.
function projectedCeiling(s,year){let start=contractSeason(s);if(year===start)return s.salaryCap;let known=s.capHistory?.find(x=>x.year===year)?.cap;if(known!=null)return known;if(year<=start)return s.salaryCap;if(start===2026&&year>=2027)return round(113.5*Math.pow(1.04,year-2027),1);return round(s.salaryCap*Math.pow(1.04,year-start),1);}
function capForecast(s,tid,horizon=5,extra=null){
 let start=contractSeason(s),team=s.teams[tid],all=Object.values(s.players).filter(p=>underContract(s,p)&&(organization(s,p)===tid||retentionRows(p).some(r=>r.team===tid)));
 return Array.from({length:horizon},(_,i)=>{
  let year=start+i,active=0,buried=0,retained=0,buyouts=0,extensions=0,contracts=0,groups={F:0,D:0,G:0};
  for(let p of all){let c=p.contract,ext=c.signedExtension,owner=organization(s,p),current=i<c.years,extended=!current&&ext&&year>=ext.startSeason&&year<=ext.lastSeason;
   if(!current&&!extended)continue;
   let hit=current?(c.capHitUsdBySeason?.[year]!=null?c.capHitUsdBySeason[year]/1e6:c.hit):(ext.capHitUsdBySeason?.[year]??ext.aavUsd)/1e6;
   if(current)for(let r of retentionRows(p))if(r.team===tid)retained+=hit*r.fraction;
   if(owner!==tid)continue;contracts++;let share=current?hit*(1-retainedFraction(p)):hit;
   if(p.team===tid){if(extended)extensions+=share;else active+=share;groups[groupOf(p)]++;}
   else if(p.team===team.affiliate){buried+=Math.max(0,share-buriedLimit(s,year));}
  }
  for(let b of s.buyoutLedger||[])if(b.team===tid&&year>=b.startSeason&&year<b.startSeason+b.horizon)buyouts+=b.annualCharges?.[year-b.startSeason]??b.annualCharge;
  if(extra&&year>=extra.first&&year<extra.first+extra.years){extensions+=extra.hit;groups[extra.group]++;contracts++;}
  let total=active+buried+retained+buyouts+extensions,missing=Object.entries(ROSTER_GROUPS).reduce((n,[g,v])=>n+Math.max(0,v-groups[g]),0),reserve=missing*leagueMinimum(s,year),ceiling=projectedCeiling(s,year),floor=round(ceiling*.78,2);
  return {year,ceiling,active:round(active,3),buried:round(buried,3),retained:round(retained,3),buyouts:round(buyouts,3),extensions:round(extensions,3),total:round(total,3),contracts,missing,reserve:round(reserve,3),space:round(ceiling-total,3),roomAfterMinimum:round(ceiling-total-reserve,3),planningFloor:floor,estimated:year>start&&!s.capHistory?.some(x=>x.year===year)};
 });
}
// Organization strategy is a saved, annual GM decision. Standings inform it,
// but the club never changes direction on a 21-day hot/cold streak.
function strategyProfiles(s,preExpiry=false){
 let clubs=s.leagues.PRO.teams,rs=rsMap(s),owners={};
 for(let p of Object.values(s.players)){if(p.retired)continue;let tid=organization(s,p);if(s.teams[tid]?.league==='PRO')(owners[tid]??=[]).push(p);}
 const avg=a=>a.length?a.reduce((n,x)=>n+x,0)/a.length:0;
 const rate=r=>r&&r.gp>=35?r.pts/(2*r.gp):null;
 let profiles=clubs.map(tid=>{
  let t=s.teams[tid],active=rs[tid]||[],org=owners[tid]||[];
  let lineup=Object.entries(ROSTER_GROUPS).reduce((n,[g,k])=>{let a=active.filter(p=>groupOf(p)===g).sort((a,b)=>b.ovr-a.ovr).slice(0,k);let scores=Array.from({length:k},(_,i)=>a[i]?.ovr??70);return n+avg(scores)*({F:.57,D:.30,G:.13}[g]);},0);
  let young=active.filter(p=>p.age<=27&&p.ovr>=83&&p.pot>=85).length,aging=active.filter(p=>p.age>=31&&p.ovr>=82).length;
  let pipeline=org.filter(p=>p.team!==tid&&p.age<=23&&p.pot>=85).reduce((n,p)=>n+(p.ovr>=77?1:p.ovr>=70?.65:.35),0);
  let picks=t.picks.filter(p=>p.year>=s.year+1&&p.year<=s.year+3&&p.round<=2&&!pickReserved(s,p.id)).reduce((n,p)=>n+(p.round===1?1:.45),0);
  let past=[rate(t.record),...Array.from({length:2},(_,i)=>rate(s.seasonArchives?.[s.year-i-1]?.leagueRecords?.PRO?.find(r=>r.id===tid)?.record))].filter(x=>x!==null);
  let performance=past.length?avg(past):.5;
  let future=capForecast(preExpiry?{...s,phase:'draft'}:s,tid,2)[1],flex=clamp(future.roomAfterMinimum/future.ceiling,0,.45);
  let outlook=clamp(50+young*3-aging*4+Math.min(10,pipeline*1.2)+(picks-4)*2+(flex-.15)*26,15,90);
  return {tid,lineup:round(lineup,2),young,aging,pipeline:round(pipeline,1),picks:round(picks,1),performance:round(performance,3),seasons:past.length,latest:past[0]??null,prior:past[1]??null,outlook:round(outlook,1),futureRoom:round(future.roomAfterMinimum,2)};
 });
 for(let p of profiles){
  let lower=profiles.filter(x=>x.lineup<p.lineup).length,ties=profiles.filter(x=>x.lineup===p.lineup).length;
  p.rosterRank=round(100*(lower+(ties-1)/2)/Math.max(1,profiles.length-1),1);
  let perfScore=clamp(50+(p.performance-.5)*150,0,100);
  p.score=round(.58*p.rosterRank+.27*perfScore+.15*p.outlook,1);
 }
 return profiles;
}
function strategyRecommendation(p){
 if(p.rosterRank>=67&&p.score>=62&&(p.performance>=.50||p.rosterRank>=85))return 'Contender';
 if(p.rosterRank<=36&&p.score<=42&&(p.performance<=.52||p.rosterRank<=15))return 'Rebuilding';
 return 'Balanced';
}
function strategyReason(p,window,previous){
 let shape=p.rosterRank>=67?'strong NHL roster':p.rosterRank<=36?'below-average NHL roster':'middle-tier NHL roster';
 let trend=p.seasons?(p.performance>=.57?'strong sustained results':p.performance<=.44?'weak sustained results':'mixed recent results'):'no completed simulated season yet';
 let core=p.young>=p.aging+3?'young core':p.aging>=p.young+3?'aging core':'mixed-age core';
 return (previous&&previous!==window?previous+' → '+window+': ':'')+shape+', '+trend+', '+core+'.';
}
function cpuReviewStrategies(s,{fresh=false,annual=false}={}){
 let next=s.year+(annual?1:0),teams=s.leagues.PRO.teams.filter(tid=>tid!==s.club);
 if(!fresh&&!annual&&teams.every(tid=>s.teams[tid].strategy?.version===1))return 0;
 if(annual&&teams.every(tid=>s.teams[tid].strategy?.lastReviewSeason>=next))return 0;
 let changed=0;
 for(let profile of strategyProfiles(s,annual)){
  let t=s.teams[profile.tid];if(t.id===s.club)continue;
  let st=t.strategy,rec=strategyRecommendation(profile),old=t.window||'Balanced';
  if(!st||st.version!==1){
   let window=fresh?rec:old,reason=strategyReason(profile,window,null),start=annual?s.year:contractSeason(s);
   t.window=window;t.strategy={version:1,window,sinceSeason:start,lastReviewSeason:start,profile,recommended:rec,reason,history:[{season:start,window,reason,score:profile.score,source:fresh?'initial assessment':'imported direction'}]};
   st=t.strategy;if(!annual){changed+=window!==old;continue;}
  }
  if(!annual||st.lastReviewSeason>=next)continue;
  let window=old,tenure=next-st.sinceSeason,weak=profile.performance<.46&&profile.rosterRank<45,veryWeak=profile.rosterRank<=18&&profile.score<=36,strong=profile.rosterRank>=65&&profile.score>=60&&profile.performance>=.53;
  // Hysteresis: a struggling contender first retools; a rebuild first
  // graduates to balanced. Two seasons of runway unless structural evidence
  // (not a streak) is exceptionally clear.
  if(old==='Contender'&&((tenure>=2&&profile.score<49)||(veryWeak&&weak)||profile.rosterRank<30&&profile.performance<.48))window='Balanced';
  if(old==='Balanced'){
   if(rec==='Contender'&&(tenure>=2||profile.rosterRank>=85&&profile.performance>=.55))window='Contender';
   else if(rec==='Rebuilding'&&(tenure>=2||veryWeak&&profile.performance<=.47))window='Rebuilding';
  }
  if(old==='Rebuilding'&&((tenure>=2&&profile.rosterRank>=45&&profile.score>=48&&profile.performance>=.48)||(profile.rosterRank>=85&&strong)))window='Balanced';
  let reason=strategyReason(profile,window,old);
  if(window===old&&rec!==old)reason+=' Maintaining direction while the roster develops.';
  if(window!==old){changed++;st.sinceSeason=next;recordTransaction(s,'strategy-review',null,t.id,t.id,{fromWindow:old,toWindow:window,season:next,score:profile.score,reason});}
  t.window=window;Object.assign(st,{window,lastReviewSeason:next,profile,recommended:rec,reason});
  st.history.push({season:next,window,score:profile.score,reason,source:'annual review'});st.history=st.history.slice(-15);
 }
 return changed;
}

// Competitive-window spending is a soft GM preference, never a second salary cap.
// Budget targets use the last saved organizational review, not live standings.
function cpuPayrollTarget(s,tid,ceiling=s.salaryCap){
 let team=s.teams[tid],window=team?.window||'Balanced',score=team?.strategy?.profile?.score??50;
 let identity=String(tid).split('').reduce((n,c)=>n+c.charCodeAt(0),0),variation=((identity%11)-5)*.002;
 let share=window==='Contender'?clamp(.978+variation,.95,.995):window==='Rebuilding'?clamp(.858+variation,.78,.90):clamp(.904+(score-50)*.0006+variation,.87,.935);
 return {window,share:round(share,4),target:round(ceiling*share,3),reserve:round(ceiling*(1-share),3)};
}
function cpuCoreFlex(s,tid,p){
 let window=s.teams[tid]?.window,owned=p.rights===tid||organization(s,p)===tid;
 if(p.ovr>=91&&p.age<=29)return .075;
 if(owned&&p.age<=26&&p.pot>=86&&p.ovr>=78)return .055;
 if(p.ovr>=88&&(window==='Contender'||p.age<=27))return .035;
 return 0;
}
function cpuTerm(s,p,tid){
 let window=s.teams[tid].window;
 if(elcQuote(s,p))return elcQuote(s,p).years;
 // Established unrestricted players still available late in the market
 // prefer short prove-it deals rather than automatic five-year offers.
 // Never shorten a guaranteed or restricted contract.
 if(p.freeStatus==='UFA'&&!p.team&&!p.rights&&p.age>=27&&p.ovr<90&&ufaMarketDays(s)>45)return p.age>=30||ufaMarketDays(s)>120?1:2;
 if(p.age<=25&&p.pot>=85&&p.ovr>=79)return window==='Rebuilding'?5:4;
 if(window==='Rebuilding'&&p.age>=28&&p.ovr<90)return p.age>=31?1:2;
 if(p.age<=29&&p.ovr>=84)return window==='Rebuilding'?3:5;
 if(p.age<=31&&p.ovr>=78)return window==='Contender'?3:2;
 return p.age>=33?1:2;
}
function cpuExtensionReview(s){
 if(s.phase!=='regular'||s.day<dayOf(s,11,1,s.year)||s.day>tradeDeadline(s))return 0;let n=0;
 for(let tid of s.leagues.PRO.teams){
  if(tid===s.club)continue;let team=s.teams[tid],active=roster(s,tid),candidates=sortConstructionCandidates(s,active.filter(p=>p.contract.years===1&&!p.contract.signedExtension&&!p.request&&p.trust>=45&&p.age<=33&&(p.ovr>=84||p.age<=25&&p.ovr>=79&&p.pot>=85)&&!pendingWaiver(s,p.id)),tid,constructionProfile(s,tid,active));
  for(let p of candidates.slice(0,4)){
   let years=cpuTerm(s,p,tid),hit=contractTermQuote(s,p,years).target;
   if(team.window==='Rebuilding'&&p.age>=29&&p.ovr<90)continue;
   // Plan for other core renewals that are not yet guaranteed. Only a
   // conservative fraction is earmarked: a preference, not a cap charge.
   let keepReserve=Math.min(s.salaryCap*.065,active.filter(q=>q!==p&&q.contract.years===1&&!q.contract.signedExtension&&!q.request&&q.age<=27&&q.ovr>=83&&q.pot>=86).reduce((sum,q)=>sum+Math.max(0,contractAsk(s,q)-leagueMinimum(s,s.year+1))*.45,0));
   let f=capForecast(s,tid,years+1,{first:s.year+1,years,hit,group:groupOf(p)});
   if(f.slice(1).some((row,i)=>{
    let policy=cpuPayrollTarget(s,tid,row.ceiling),margin=Math.max(team.window==='Contender'?.015:.025,1-policy.share-cpuCoreFlex(s,tid,p));
    let conservative=s.year===2026?113.5*Math.pow(1.03,Math.max(0,row.year-2027)):s.salaryCap*Math.pow(1.03,row.year-s.year);
    return row.roomAfterMinimum-Math.max(0,row.ceiling-conservative)-(i===0?keepReserve:0)<row.ceiling*margin;
   }))continue;
   if(signPlayer(s,p.id,tid,hit,years).ok){n++;break;}
  }
  if(n>=8)break;
 }return n;
}

function regularClock(s){return s.year*198+Math.min(s.day,regularEnd(s));}
function retentionPlan(s,p,tid,pct){
 let percent=Number(pct||0);if(percent===0)return {ok:true,fraction:0,charge:0};
 if(p.contract?.nhlLoan)return {ok:false,reason:'Retaining salary on loaned ELCs is not supported.'};
 if(!Number.isFinite(percent)||percent<0||percent>50||!underContract(s,p)||organization(s,p)!==tid)return {ok:false,reason:'Retention must be 0–50% of an owned signed contract.'};
 let rows=retentionRows(p);if(rows.length>=2||rows.some(r=>r.team===tid))return {ok:false,reason:'Contract already has its permitted retaining teams.'};
 if(rows.length&&regularClock(s)-Math.max(...rows.map(r=>r.clock??0))<75)return {ok:false,reason:'Wait 75 regular-season days between retentions.'};
 let fraction=(1-retainedFraction(p))*percent/100;return {ok:true,fraction,charge:p.contract.hit*fraction};
}
function rosterStatus(s,tid,players=roster(s,tid),payroll=cap(s,tid),contracts=contractCount(s,tid)){
 let goalies=players.filter(p=>p.pos==='G').length,defense=players.filter(p=>p.pos==='D').length,forwards=players.length-goalies-defense,issues=[];
 if(players.length>23)issues.push('Active roster has '+players.length+' players (limit 23); free '+(players.length-23)+' active roster spot'+(players.length===24?'':'s')+'.');
 if(goalies<2)issues.push('At least two goalies needed.');
 if(defense<6)issues.push('At least six defensemen needed.');
 if(forwards<12)issues.push('At least twelve forwards needed.');
 if(payroll>s.salaryCap+.01)issues.push('Payroll exceeds the salary ceiling by $'+round(payroll-s.salaryCap,2)+'M.');
 return {count:players.length,goalies,defense,forwards,contracts,cap:round(payroll,2),issues};
}
function recordTransaction(s,type,p,from,to,detail={}){
 s.transactions??=[];let e={id:'tx'+((s.nextTransaction??0)+1),type,year:s.year,day:s.day,playerId:p?.id||null,from:from||null,to:to||null,...detail};s.nextTransaction=(s.nextTransaction??0)+1;s.transactions.push(e);return e;
}
function putOnMarket(s,p,status,owner){
 p.team=null;p.rights=owner||null;p.contract={hit:0,years:0};p.freeStatus=status;p.qualifying=false;delete p.qualifyingOffer;p.unsignedSince=contractSeason(s);delete p.signingLockedSeason;
 if(!s.freeAgents.includes(p.id))s.freeAgents.push(p.id);
}
function clearUnsigned(p){delete p.freeStatus;delete p.qualifying;delete p.qualifyingOffer;delete p.unsignedSince;delete p.signingLockedSeason;}
function nhlService(s,p){return (p.history||[]).filter(h=>{let tracked=h.leagueStats?.PRO?.gp??(h.clubStats?Object.entries(h.clubStats).filter(([id])=>s.teams[id]?.league==='PRO').reduce((n,[,st])=>n+(st.gp||0),0):s.teams[h.team]?.league==='PRO'?h.stats?.gp||0:0);return tracked>=(h.age<20?10:40);}).length;}
function restrictedEligible(s,p){return p.age<27&&nhlService(s,p)<7;}
function rfaLocked(s,p){return !!p&&s.phase==='regular'&&(p.signingLockedSeason===s.year||p.freeStatus==='RFA'&&s.day>signingDeadline(s));}
function releaseRights(s,pid,tid=s.club){
 let p=s.players[pid];if(!p||p.retired||underContract(s,p)||pendingOfferSheet(s,pid)||pendingArbitration(s,pid)||p.rights!==tid||!['resign','free-agency','regular'].includes(s.phase))return false;
 // During the exclusive window, a renunciation does not open the external market early.
 if(rfaLocked(s,p))p.signingLockedSeason=s.year;p.rights=null;delete p.qualifying;delete p.qualifyingOffer;
 p.freeStatus='UFA';delete p.draftYear;if(!s.freeAgents.includes(p.id))s.freeAgents.push(p.id);
 recordTransaction(s,'rights-released',p,tid,null);p.events.push({year:s.year,day:s.day,text:'Rights relinquished by '+s.teams[tid].abbr});return true;
}
function syncDraftOwners(s){if(s.phase!=='draft')return;let own=new Map();for(let tid of s.leagues.PRO.teams)for(let p of s.teams[tid].picks)own.set(p.id,tid);for(let i=s.draftIndex;i<s.draftOrder.length;i++){let x=s.draftOrder[i];if(own.has(x.id))x.owner=own.get(x.id);}}
function migrateContracts(s){
 s.buyoutLedger??=[];s.waivers??=[];if(s.contractSchema===1)return s;let fixed=0,retiredFlags=0,removed=0,unknown=[];
 s.transactions??=[];s.nextTransaction??=0;s.freeAgents??=[];
 for(let p of Object.values(s.players)){
  if(p.retired){if(p.freeStatus||p.qualifying){clearUnsigned(p);retiredFlags++;}continue;}
  if(underContract(s,p)){
   if(p.freeStatus||p.qualifying||p.qualifyingOffer){clearUnsigned(p);fixed++;}
   let owner=p.contract.nhlLoan?p.rights:s.teams[p.team].parent||p.team;if(p.rights!==owner){unknown.push({playerId:p.id,name:p.name,issue:'Contract assignment and rights disagreed; retained assignment as owner',priorRights:p.rights});p.rights=owner;}
  }else if(!p.team&&p.freeStatus){if(p.contract?.years>0){unknown.push({playerId:p.id,name:p.name,issue:'Unsigned player has positive term with no assignment; left for review'});}else{p.contract={hit:0,years:0};p.unsignedSince??=contractSeason(s);if(p.freeStatus==='RFA'&&p.qualifying){p.qualifyingOffer??={season:p.unsignedSince,amount:null,source:'legacy qualification; exact salary unknown'};}}}
 }
 let before=s.freeAgents.length;let ids=new Set(s.freeAgents.filter(id=>{let p=s.players[id];return p&&!p.retired&&!p.team&&p.freeStatus&&!underContract(s,p);}));for(let p of Object.values(s.players))if(!p.retired&&!p.team&&p.freeStatus)ids.add(p.id);s.freeAgents=[...ids];removed=Math.max(0,before-s.freeAgents.length);
 s.contractSchema=1;s.contractMigration={correctedActiveStatusFlags:fixed,correctedRetiredStatusFlags:retiredFlags,removedMarketEntries:removed,ambiguous:unknown,year:s.year,day:s.day};syncDraftOwners(s);return s;
}
function standings(s,l='PRO'){return s.leagues[l].teams.map(id=>s.teams[id]).sort((a,b)=>b.record.pts-a.record.pts||b.record.w-a.record.w||(b.record.gf-b.record.ga)-(a.record.gf-a.record.ga)||a.id.localeCompare(b.id));}
// Deployment is persistent for human edits; automatic depth charts adapt to injuries and trades.
const LINE_GROUPS={F:['LW','C','RW','LW','C','RW','LW','C','RW','LW','C','RW'],D:['D','D','D','D','D','D'],G:['G','G'],PP:['F','F','F','D','D','F','F','F','D','D'],PK:['F','F','D','D','F','F','D','D']};
function eligibleSlot(p,pos){return !!p&&(pos==='F'?p.pos!=='D'&&p.pos!=='G':pos==='C'||pos==='LW'||pos==='RW'?p.pos!=='D'&&p.pos!=='G':p.pos===pos);}
// NHL coaching is independent of the existing staff development rating and CPU asset strategy.
// Effects are deliberately small, symmetric against the opposition and driven by dressed personnel.
const COACHING_SYSTEMS={
 balanced:{name:'Balanced',description:'Flexible deployment without a strong tactical bias.',pace:0,quality:0,suppress:0,deny:0},
 rush:{name:'Rush attack',description:'Use skating and passing to generate quick chances; risk counterattacks.',pace:.055,quality:.020,suppress:-.035,deny:-.025,weights:{skating:.5,passing:.30,shooting:.20}},
 possession:{name:'Possession & cycle',description:'Trade shot volume for better chances through passing, puck control and finishing.',pace:-.035,quality:.045,suppress:.005,deny:.005,weights:{passing:.45,shooting:.25,iq:.30}},
 structure:{name:'Defensive structure',description:'Reduce opposing chances through positioning and defensive discipline; sacrifice offense.',pace:-.055,quality:-.015,suppress:.055,deny:.015,weights:{defense:.55,iq:.35,physical:.10}},
 pressure:{name:'Forecheck & pressure',description:'Force turnovers and create volume with physicality, skating and anticipation; risk dangerous chances.',pace:.035,quality:-.020,suppress:.025,deny:-.020,weights:{physical:.40,skating:.35,iq:.25}}
};
// Fictional, persistent NHL staff. Compensation uses a separate operating budget,
// not the NHL player salary cap. Contracts store inclusive end seasons.
const STAFF_ROLES={head:'Head coach',pp:'Power-play coach',pk:'Penalty-kill coach'};
const SPECIAL_SYSTEMS={
 pp:{balanced:{name:'Balanced',description:'Use a mix of slot chances and point shots.',volume:1,quality:1},umbrella:{name:'Umbrella / one-timer',description:'Favor shooting talent and passing lanes.',volume:.96,quality:1.045,weights:{shooting:.56,passing:.44}},netfront:{name:'Net-front pressure',description:'More volume and screens, fewer clean chances.',volume:1.10,quality:.94,weights:{physical:.42,shooting:.35,iq:.23}},movement:{name:'Puck movement',description:'Trade volume for high-quality passes and slot chances.',volume:.93,quality:1.055,weights:{passing:.65,iq:.35}}},
 pk:{balanced:{name:'Balanced',description:'Conventional coverage.',volume:1,quality:1},box:{name:'Compact box',description:'Allow some perimeter shots; deny dangerous chances.',volume:1.07,quality:.91,weights:{defense:.6,iq:.4}},pressure:{name:'Aggressive pressure',description:'Reduce shot volume but risk openings.',volume:.91,quality:1.065,weights:{skating:.4,defense:.35,physical:.25}},diamond:{name:'Diamond',description:'Challenge point lanes and passing options.',volume:.96,quality:.99,weights:{iq:.5,defense:.35,skating:.15}}}
};
const staffSeason=s=>contractSeason(s);
function staffGen(s,id,role,base=null){let v=k=>teamHash('staff:'+s.seed+':'+id+':'+k),r=(k,lo,hi)=>lo+v(k)%(hi-lo+1);
 let first=['Adrian','Colin','Derek','Elias','Felix','Graham','Hugo','Jonas','Kieran','Luca','Martin','Nolan','Owen','Patrick','Rafael','Soren','Vincent','Warren','Joel','Marc','Yann','Tobias'];
 let last=['Aldridge','Bergman','Carver','Dahl','Duval','Everett','Falk','Girard','Hendrick','Irving','Jensen','Kavanagh','Lacroix','Muller','Nash','Olsen','Perron','Quinn','Reed','Sutter','Tremblay','Voss','White','Young'];
 let system=Object.keys(COACHING_SYSTEMS)[v('style')%5],special=role==='head'?null:Object.keys(SPECIAL_SYSTEMS[role])[v('special')%4];
 let development=base??r('development',62,93),tactics=r('tactics',64,94),communication=r('communication',63,95);
 let given=first[v('first')%first.length],family=last[v('last')%last.length],name=given+' '+family,used=new Set(Object.values(s.staffPool||{}).filter(x=>x.id!==id).map(x=>x.name));for(let i=0;used.has(name);i++)name=given+' '+String.fromCharCode(65+(v('middle')+i)%26)+'. '+family+(i>=26?' '+Math.floor(i/26+1):'');
 return {id,name,role,age:r('age',38,61),development,tactics,communication,system,special,team:null,salary:0,start:null,end:null,created:s.year};
}
function staffAsk(c){return round(c.role==='head'?1.15+Math.max(0,(c.development+c.tactics+c.communication)/3-66)*.085:.40+Math.max(0,c.tactics-65)*.038,2);}
function staffContract(s,t,c,years=2){let year=staffSeason(s);c.team=t.id;c.salary=staffAsk(c);c.start=year;c.end=year+years-1;t.staff[c.role]=c.id;if(c.role==='head')t.coach=c.development;}
function staffPayroll(s,tid,year=staffSeason(s)){let t=s.teams[tid],active=Object.values(t?.staff||{}).map(id=>s.staffPool?.[id]).filter(c=>c&&c.team===tid&&c.end>=year).reduce((n,c)=>n+c.salary,0),dead=(t?.staffDead||[]).filter(x=>x.end>=year&&x.start<=year).reduce((n,x)=>n+x.salary,0);return {active:round(active,2),dead:round(dead,2),total:round(active+dead,2),budget:t?.staffBudget||7.5,room:round((t?.staffBudget||7.5)-active-dead,2)};}
function addStaffCandidates(s){let pool=s.staffPool??={};let year=staffSeason(s);if(s.staffMarketYear===year)return;for(let role of Object.keys(STAFF_ROLES))for(let i=0;i<12;i++){let id='staff-'+year+'-'+role+'-'+i;pool[id]??=staffGen(s,id,role);}s.staffMarketYear=year;}
function initStaff(s,annual=false){
 let pool=s.staffPool??={};for(let tid of s.leagues.PRO.teams){let t=s.teams[tid];t.staff??={};t.staffDead??=[];t.staffBudget??=7.5;t.specialTeams??={pp:'balanced',pk:'balanced'};t.staffHistory??=[];
  for(let role of Object.keys(STAFF_ROLES)){let id=t.staff[role];if(!id||!pool[id]||pool[id].team!==tid){let c=staffGen(s,'staff-initial-'+tid+'-'+role,role,role==='head'?t.coach:null);pool[c.id]=c;staffContract(s,t,c,2+teamHash(tid+role)%2);if(tid!==s.club&&role!=='head')t.specialTeams[role]=c.special;}}
 }
 addStaffCandidates(s);if(!annual)return;
 let year=staffSeason(s);for(let tid of s.leagues.PRO.teams){let t=s.teams[tid];if(t.staffReview===year)continue;t.staffReview=year;t.staffDead=t.staffDead.filter(x=>x.end>=year);
  for(let role of Object.keys(STAFF_ROLES)){let c=pool[t.staff[role]];if(c.end>=year)continue;
   // Keep user staff in place at expiry on an explicitly recorded one-year interim renewal.
   // CPU clubs compare available candidates rather than automatically swapping every year.
   let choices=Object.values(pool).filter(x=>x.role===role&&!x.team&&staffAsk(x)<=staffPayroll(s,tid).room+.001).sort((a,b)=>staffValue(s,t,b)-staffValue(s,t,a));
   let next=tid!==s.club&&choices.length&&staffValue(s,t,choices[0])>staffValue(s,t,c)+5?choices[0]:c;
   if(next!==c){c.team=null;t.staffHistory.unshift({year,role,name:c.name,action:'Contract expired'});}
   if(next===c&&staffAsk(c)>staffPayroll(s,tid).room+.001){
    // Expired staff can be kept on an inexpensive interim deal rather than exceeding the budget.
    c.start=year;c.end=year;c.salary=round(Math.max(0,staffPayroll(s,tid).room),2);
   }else staffContract(s,t,next,tid===s.club?1:2);
   t.staffHistory.unshift({year,role,name:next.name,action:next===c?'Renewed (interim)':'Hired'});if(tid===s.club)event(s,'staff','Staff contract renewed',next.name+' is retained for one season as '+STAFF_ROLES[role].toLowerCase()+'. You can review the staff market.',null,tid);
   if(tid!==s.club&&next!==c&&role==='head')t.coaching={system:next.system,sinceSeason:s.year,reviewSeason:s.year,source:'cpu'};
   if(tid!==s.club)t.specialTeams[role==='head'?'pp':role]=role==='head'?t.specialTeams.pp:next.special;
  }t.staffHistory=t.staffHistory.slice(0,24);
 }
 for(let [id,c] of Object.entries(pool))if(!c.team&&c.created<year-4&&(!c.end||c.end<year-1))delete pool[id];
}
function staffValue(s,t,c){return c.role==='head'?c.development*.4+c.tactics*.35+c.communication*.25+(t.coaching?.system===c.system?3:0):c.tactics*.75+c.communication*.15+c.development*.1+(t.specialTeams?.[c.role]===c.special?2:0);}
function staffCheck(s,tid,id,years=2){let t=s.teams[tid],c=s.staffPool?.[id],year=staffSeason(s);if(!t||t.league!=='PRO'||!c||c.team||!Number.isInteger(years)||years<1||years>3)return {ok:false,reason:'Choose an available coach and a one- to three-year term.'};
 let old=s.staffPool[t.staff[c.role]],salary=staffAsk(c);for(let y=year;y<=year+years-1;y++){let budget=staffPayroll(s,tid,y);if(budget.total+salary>budget.budget+.001)return {ok:false,reason:'Staff budget exceeded in '+y+' (including existing guarantees).'};}
 return {ok:true,salary,old:old?.name,oldSalary:old&&old.end>=year?old.salary:0,oldEnd:old?.end,year,years};}
function hireStaff(s,tid,id,years=2){if(tid!==s.club)return false;let x=staffCheck(s,tid,id,years);if(!x.ok)return false;let t=s.teams[tid],c=s.staffPool[id],old=s.staffPool[t.staff[c.role]];if(old){if(old.end>=x.year)t.staffDead.push({name:old.name,role:old.role,salary:old.salary,start:x.year,end:old.end});old.team=null;old.end=x.year-1;t.staffHistory.unshift({year:x.year,role:old.role,name:old.name,action:'Dismissed'});}
 staffContract(s,t,c,years);t.staffHistory.unshift({year:x.year,role:c.role,name:c.name,action:'Hired'});t.staffHistory=t.staffHistory.slice(0,24);event(s,'staff','Coaching staff change',c.name+' hired as '+STAFF_ROLES[c.role].toLowerCase()+'. Existing staff guarantees remain outside the player salary cap.',null,tid);return true;}
function staffMember(s,t,role){return s.staffPool?.[t?.staff?.[role]];}
function setSpecialSystem(s,tid,role,system){let t=s.teams[tid];if(tid!==s.club||!SPECIAL_SYSTEMS[role]?.[system]||!t?.specialTeams)return false;t.specialTeams[role]=system;return true;}
function specialReport(s,t,players,l,role){let id=t.specialTeams?.[role]||'balanced',sys=SPECIAL_SYSTEMS[role][id]||SPECIAL_SYSTEMS[role].balanced,lookup=new Map(players.map(p=>[p.id,p])),unit=l[role.toUpperCase()].map(id=>lookup.get(id)).filter(Boolean),coach=staffMember(s,t,role);
 let fit=sys.weights&&unit.length?unit.reduce((n,p)=>n+clamp(.5+(Object.entries(sys.weights).reduce((a,[k,v])=>a+(p.attrs[k]??p.ovr)*v,0)-p.ovr)/18,0,1),0)/unit.length:.5;
 let execution=clamp((fit-.5)*.10+((coach?.tactics??78)-78)*.002+(coach?.special===id&&id!=='balanced'?.018:0),-.065,.065);
 return {id,name:sys.name,fit,volume:sys.volume,quality:sys.quality*(role==='pp'?1+execution:1-execution),coach:coach?.name||'Interim assistant'};
}

function coachingFit(p,system){const w=COACHING_SYSTEMS[system]?.weights;if(!p||!w||p.pos==='G')return .5;return clamp(.5+(Object.entries(w).reduce((a,[k,v])=>a+(p.attrs[k]??p.ovr)*v,0)-p.ovr)/18,0,1);}
function playerRole(p){if(!p||p.pos==='G')return 'Goaltender';const a=p.attrs;
 let roles=p.pos==='D'?{'Puck mover':(.55*a.passing+.45*a.skating),'Shutdown':(.60*a.defense+.25*a.physical+.15*a.iq),'Two-way':(.4*a.defense+.35*a.passing+.25*a.iq)}:{Finisher:a.shooting,Playmaker:a.passing,'Two-way':.65*a.defense+.35*a.iq,Speed:a.skating,Power:a.physical};
 return Object.keys(roles).sort((x,y)=>(roles[y]||0)-(roles[x]||0))[0];
}
function initCoaching(s,annual=false){
 let groups={};for(let p of Object.values(s.players))if(!p.retired&&p.team&&s.teams[p.team]?.league==='PRO'&&p.pos!=='G')(groups[p.team]??=[]).push(p);
 for(let tid of s.leagues.PRO.teams){let t=s.teams[tid];t.chemistry??={};if(t.coaching&&COACHING_SYSTEMS[t.coaching.system]&&(!annual||t.coaching.reviewSeason===s.year||tid===s.club))continue;
  let sk=(groups[tid]||[]).sort((a,b)=>b.ovr-a.ovr).slice(0,18),choices=Object.keys(COACHING_SYSTEMS).map(id=>[id,sk.length?sk.reduce((a,p)=>a+coachingFit(p,id),0)/sk.length:.5]);
  // A small stable club preference prevents uniform choices among similarly rated systems.
  choices=choices.map(([id,fit])=>[id,fit+(id==='balanced'?.012:0)+(staffMember(s,t,'head')?.system===id?.025:0)+((teamHash(tid+id)%101)/100-.5)*.04]).sort((a,b)=>b[1]-a[1]);
  let system=tid===s.club?'balanced':choices[0][0];t.coaching={system,sinceSeason:t.coaching?.system===system?t.coaching.sinceSeason:s.year,reviewSeason:s.year,source:tid===s.club?'manual':'cpu'};
 }
}
function setCoachingSystem(s,tid,system){let t=s.teams[tid];if(tid!==s.club||t?.league!=='PRO'||!COACHING_SYSTEMS[system])return false;t.coaching={system,sinceSeason:t.coaching?.system===system?t.coaching.sinceSeason:s.year,reviewSeason:s.year,source:'manual'};return true;}
const pairKey=(a,b)=>[a,b].sort().join('|');
function pairGames(s,t,a,b){let p=t?.chemistry?.[pairKey(a,b)];return p?clamp(p.games-Math.max(0,Math.floor((calendarDay(s)-p.last-30)/14)),0,24):0;}
function unitChemistry(s,tid,players){let t=s.teams[tid],a=players.filter(Boolean);if(a.length<2)return {score:50,fit:.5,familiarity:0,shared:0,modifier:1};
 let roles=a.map(playerRole),diversity=new Set(roles).size/a.length,fit=clamp(.27+.43*diversity+(roles.includes('Playmaker')&&roles.includes('Finisher')?.15:0)+(roles.includes('Puck mover')&&roles.includes('Shutdown')?.15:0),0,1);
 let games=[];for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)games.push(pairGames(s,t,a[i].id,a[j].id));
 let shared=games.reduce((x,y)=>x+y,0)/games.length,familiarity=shared/24;
 return {score:Math.round(100*(.7*fit+.3*familiarity)),fit,familiarity,shared:Math.round(shared),modifier:1+.036*(fit-.5)+.026*(familiarity-.45)};
}
function lineChemistry(s,tid,l,players=roster(s,tid)){let lookup=new Map(players.map(p=>[p.id,p])),result={F:[],D:[],byPlayer:{}};
 for(let [key,size] of [['F',3],['D',2]])for(let i=0;i<l[key].length;i+=size){let unit=l[key].slice(i,i+size).map(id=>lookup.get(id)).filter(Boolean),r=unitChemistry(s,tid,unit);result[key].push(r);for(let p of unit)result.byPlayer[p.id]=r;}
 const all=[...result.F,...result.D];result.average=Math.round(all.reduce((a,x)=>a+x.score,0)/all.length);return result;
}
function trackChemistry(s,t,l){let c=t.chemistry??={},now=calendarDay(s);
 for(let [key,size] of [['F',3],['D',2]])for(let i=0;i<l[key].length;i+=size){let a=l[key].slice(i,i+size).filter(Boolean);for(let j=0;j<a.length;j++)for(let k=j+1;k<a.length;k++){let key=pairKey(a[j],a[k]);c[key]={games:Math.min(24,pairGames(s,t,a[j],a[k])+1),last:now};}}
 // Bound storage; long-inactive combinations have already lost effective familiarity.
 let keys=Object.keys(c);if(keys.length>150)for(let key of keys.sort((a,b)=>c[b].last-c[a].last).slice(150))delete c[key];
}
function coachingReport(s,tid,players=roster(s,tid),l=lineup(s,tid,players)){let t=s.teams[tid],system=t?.coaching?.system||'balanced',profile=COACHING_SYSTEMS[system]||COACHING_SYSTEMS.balanced,ids=new Set([...l.F,...l.D]),sk=players.filter(p=>ids.has(p.id)),fit=sk.length?sk.reduce((a,p)=>a+coachingFit(p,system),0)/sk.length:.5;
 let head=staffMember(s,t,'head'),execution=clamp((fit-.5)*.10+((head?.tactics??t.coach)-78)*.001+(head?.system===system&&system!=='balanced'?.012:0),-.035,.035);
 return {system,name:profile.name,description:profile.description,fit,execution,pace:profile.pace,quality:profile.quality+execution,suppress:profile.suppress,deny:profile.deny+execution*.35};
}

function lineup(s,tid,players=roster(s,tid)){let team=s.teams[tid],saved=team?.lineup||{},pool=players.filter(p=>!p.injury&&!p.retired).sort((a,b)=>b.ovr-a.ovr||b.attrs.shooting-a.attrs.shooting),out={},esUsed=new Set();
 for(let [key,slots] of Object.entries(LINE_GROUPS)){let used=key==='F'||key==='D'||key==='G'?esUsed:new Set(),arr=Array(slots.length).fill(null);let candidates=key==='PP'||key==='PK'?pool.filter(p=>esUsed.has(p.id)):pool;
  // Apply valid manual selections before filling holes with the best available player.
  for(let i=0;i<slots.length;i++){let p=candidates.find(p=>p.id===saved[key]?.[i]);if(eligibleSlot(p,slots[i])&&!used.has(p.id)){arr[i]=p.id;used.add(p.id);}}
  const tactical=team?.league==='PRO'&&['F','D'].includes(key),unitSize=key==='F'?3:2;
  const roles=tactical?Object.fromEntries(pool.map(p=>[p.id,playerRole(p)])):{},fits=tactical?Object.fromEntries(pool.map(p=>[p.id,coachingFit(p,team.coaching?.system)])):{};
  const roleScore=(p,pos,usedRoles)=>key==='PP'?p.ovr*.55+p.attrs.shooting*.24+p.attrs.passing*.21:key==='PK'?p.ovr*.5+p.attrs.defense*.5:p.ovr+(p.pos===pos?3:0)+(p.usage==='Top line'?1:0)+(tactical?1.8*(fits[p.id]-.5)-(usedRoles.has(roles[p.id])?.6:0):0);
  for(let i=0;i<slots.length;i++)if(!arr[i]){let start=Math.floor(i/unitSize)*unitSize,usedRoles=new Set(arr.slice(start,start+unitSize).map(id=>roles[id]).filter(Boolean));let p=candidates.filter(p=>eligibleSlot(p,slots[i])&&!used.has(p.id)).sort((a,b)=>roleScore(b,slots[i],usedRoles)-roleScore(a,slots[i],usedRoles))[0];if(p){arr[i]=p.id;used.add(p.id);}}
  out[key]=arr;
 }return out;}
function setLineupSlot(s,tid,key,index,pid){let team=s.teams[tid],slots=LINE_GROUPS[key],p=s.players[pid];if(tid!==s.club||!team||!slots||!Number.isInteger(index)||index<0||index>=slots.length||p?.team!==tid||!eligibleSlot(p,slots[index])||p.injury)return false;let current=lineup(s,tid);let arr=current[key],prev=arr[index],other=arr.indexOf(pid);if(other>=0)arr[other]=prev;arr[index]=pid;team.lineup=current;return true;}
function resetLineup(s,tid){if(tid!==s.club)return false;delete s.teams[tid].lineup;return true;}
// Historical calibration was built from the ten fully completed NHL seasons and the separate current partial snapshot.
const SCORING=typeof module==='object'&&module.exports?require('../data/scoring-calibration.json'):globalThis.RINK_DATA?.scoring;
const ERA=SCORING?.baseline||{shots_per_team_game:28.4646,goalie_shots_per_team_game:28.2678,goalie_sv_pct:89.8412};
const SCORING_VERSION=11, PLAYOFF_SCORING_VERSION=12, NON_NHL_SCORING_VERSION=7;
// Special ceiling is distinct from the ordinary 99-point rating scale, not an automatic scoring bonus.
function seedLegend(s){
 for(const p of Object.values(s.players))if(Number(p.nhlId)===8478402){p.transcendent=true;p.pot=99;if(p.development){p.development.initialProjection=99;p.development.ceiling=99;}}
 if(!s.nextLegendDraftYear)s.nextLegendDraftYear=2041+Math.floor(mix(s.seed,0xb1a1)*12);
}
function legendaryProspect(s){
 seedLegend(s);let year=s.year+1;if(year<s.nextLegendDraftYear)return;
 let p=s.draftClass.map(id=>s.players[id]).filter(p=>p&&!p.real&&!p.source&&!p.rights&&!p.transcendent).sort((a,b)=>b.pot-a.pot||b.ovr-a.ovr)[0];
 if(!p)return;p.transcendent=true;p.pot=99;p.development=null;
 s.nextLegendDraftYear=year+19+Math.floor(mix(s.seed^year,0x1e6e)*13);
}
function legendImpact(s,p){if(!p?.transcendent)return 0;let prime=clamp((p.ovr-88)/8,0,1),careerAge=clamp((42-p.age)/8,0,1),peak=mix(s.seed^Math.imul(s.year,0x6d2b79f5),p.id)<.16;return prime*careerAge*(peak?1.30:.40);}
function seedScoringProfiles(s){
 seedLegend(s);
 for(const p of Object.values(s.players)){
  if(!p.nhlId||p.scoringProfile)continue;const raw=p.pos==='G'?SCORING?.goalies?.[p.nhlId]:SCORING?.profiles?.[p.nhlId];
  if(raw)p.scoringProfile={...raw,age:p.age-Math.max(0,s.year-2026),source:'MoneyPuck historical tendency, regressed to position mean'};
 }
}
// Deterministic, player-season form. A persistent good/bad year can produce an outlier without hard scoring caps.
function formNoise(s,id,salt){let seed=(s.seed^Math.imul(s.year,2654435761)^salt)>>>0;return (mix(seed,id)+mix(seed^0xabc131,id)+mix(seed^0x35ed87,id)-1.5)*2;}
function teamHash(id){let h=0;for(let c of id)h=(Math.imul(31,h)+c.charCodeAt(0))|0;return Math.abs(h);}
function scoringRates(s,p){
 const d=p.pos==='D',profile=p.scoringProfile,fade=profile?clamp(1-Math.max(0,p.age-profile.age)*.11,0,1):0;
 const volume=Math.exp((p.attrs.shooting-82)*.032+(p.ovr-82)*.021);
 const fin=Math.exp((p.attrs.shooting-82)*.028+(p.ovr-82)*.011);
 const play=Math.exp((p.attrs.passing-82)*.06+(p.ovr-82)*.032+(p.attrs.iq-82)*.014);
 const blend=(v,k,w)=>Math.exp(Math.log(v)*(1-w*fade)+Math.log(clamp(profile?.[k]||1,.16,4.5))*(w*fade));
 const legend=legendImpact(s,p);
 const vol=blend(volume,'shotRate',.77)*(d?.61:1)*Math.exp(formNoise(s,p.id,0x14abd1)*.07);
 const finish=Math.pow(blend(fin,'finishRate',.75),.73)*(d?.54:1.17)*Math.exp(formNoise(s,p.id,0x8bc140)*.095);
 const form=formNoise(s,p.id,0xc1205);const assist=Math.pow(blend(play,'assistRate',.80),1.26)*(d?.69:1)*Math.exp(form*.15+Math.max(0,p.ovr-90)*.085+Math.max(0,form)**2*.040);
 return {volume:vol*(1+.025*legend),finish:finish,assist:assist*(1+1.05*legend)};
}
function attackSkill(p){return p.ovr*.4+p.attrs.passing*.23+p.attrs.skating*.17+p.attrs.shooting*.20;}
function defenseSkill(p){return p.ovr*.28+p.attrs.defense*.55+p.attrs.iq*.17;}
function scoringContext(s,rs){
 if(s.scoringContext?.year===s.year&&s.scoringContext?.version===SCORING_VERSION&&s.day-s.scoringContext.day<21)return s.scoringContext;
 let offense=0,defense=0,minutes=0,goalie=0,gcount=0,finish=0,shotWeight=0;
 for(let tid of s.leagues.PRO.teams){let r=(rs[tid]||[]).filter(p=>!p.retired).slice().sort((a,b)=>b.ovr-a.ovr);
  let f=r.filter(p=>p.pos!=='D'&&p.pos!=='G').slice(0,12),d=r.filter(p=>p.pos==='D').slice(0,6),g=r.filter(p=>p.pos==='G').slice(0,2);
  for(let [sk,mins,group] of [[f,[21.5,17,12.5,9],3],[d,[24,20,16],2]])for(let i=0;i<sk.length;i++){let p=sk[i],m=mins[Math.floor(i/group)],rate=scoringRates(s,p);minutes+=m;offense+=attackSkill(p)*m;defense+=defenseSkill(p)*m;shotWeight+=rate.volume*m;finish+=rate.volume*m*rate.finish;}
  for(let i=0;i<g.length;i++){let w=i===0?.74:.26;goalie+=goalieSkill(g[i])*w;gcount+=w;}
 }
 return s.scoringContext={year:s.year,day:s.day,version:SCORING_VERSION,offense:offense/Math.max(1,minutes)||82,defense:defense/Math.max(1,minutes)||82,goalie:goalie/Math.max(1,gcount)||82,finish:finish/Math.max(.01,shotWeight)||1};
}
const GOALIE_POLICIES={auto:'Coach decides',workhorse:'Workhorse (85/15)',starter:'Clear starter (75/25)',shared:'Shared workload (60/40)',tandem:'Tandem (50/50)',performance:'Performance-based',custom:'Custom share'};
const GOALIE_SHARES={workhorse:.85,starter:.75,shared:.60,tandem:.50};
const FACEOFF_ZONES={offensive:'Offensive zone',neutral:'Neutral zone',defensive:'Defensive zone',pp:'Power play',pk:'Penalty kill'};
function goalieSettings(t){return {regular:'auto',playoffs:'auto',regularShare:.65,playoffShare:.75,rest:true,...t.goalieStrategy};}
function setGoalieStrategy(s,tid,key,value){
 const t=s.teams[tid];if(tid!==s.club||t?.league!=='PRO')return false;
 if(['regular','playoffs'].includes(key)){if(!Object.hasOwn(GOALIE_POLICIES,value))return false;}
 else if(['regularShare','playoffShare'].includes(key)){value=Number(value);if(!Number.isFinite(value)||value<.5||value>.95)return false;value=round(value,2);}
 else if(key==='rest'){if(typeof value!=='boolean')return false;}
 else return false;
 t.goalieStrategy={...goalieSettings(t),[key]:value};return true;
}
function setNextGoalie(s,tid,id){
 const t=s.teams[tid];if(tid!==s.club||t?.league!=='PRO')return false;
 if(!id){delete t.nextGoalie;return true;}
 const g=['regular','playoffs'].includes(s.phase)?nextGame(s):null;if(!g||!lineup(s,tid).G.includes(id)||s.players[id]?.injury)return false;
 t.nextGoalie={game:g.id,id};return true;
}
function goalieShare(s,t,g,playoff=false){
 const cfg=goalieSettings(t),policy=cfg[playoff?'playoffs':'regular'];
 if(GOALIE_SHARES[policy]!=null)return GOALIE_SHARES[policy];
 if(policy==='custom')return cfg[playoff?'playoffShare':'regularShare'];
 if(!g[0]||!g[1])return 1;
 const gap=goalieSkill(g[0])-goalieSkill(g[1]);
 // Close-rated CPU goalies split more often; human manual goalie order
 // remains authoritative as the primary designation.
 return clamp((playoff?.77:.65)+gap*.023+(t.id===s.club&&t.lineup?.G?.[0]&&!playoff?.07:0),playoff?.54:.50,playoff?.95:.85);
}
function goalieEntries(s,t,playoff=false){let u=t.goalieUsage;return u?.year===s.year?(u[playoff?'playoffs':'regular']||[]):[];}
function goalieForm(s,t,p){let x=[...goalieEntries(s,t),...goalieEntries(s,t,true)].filter(r=>r.starter===p.id).slice(-8),sa=x.reduce((n,r)=>n+r.sa,0),ga=x.reduce((n,r)=>n+r.ga,0);return sa?((1-ga/sa)-.90)*Math.min(1,sa/150)*65:0;}
function goalieRotationReport(s,tid,players=roster(s,tid),l=lineup(s,tid,players)){
 const t=s.teams[tid],lookup=new Map(players.map(p=>[p.id,p])),g=l.G.map(id=>lookup.get(id)),cfg=goalieSettings(t);
 return {settings:cfg,primary:g[0]||null,backup:g[1]||null,regularShare:goalieShare(s,t,g),playoffShare:goalieShare(s,t,g,true),override:t.nextGoalie&&t.nextGoalie.game===nextGame(s)?.id?t.nextGoalie.id:null};
}
function chooseGoalie(s,t,g,players,fixture,playoff){
 let viable=g.filter(Boolean);if(!viable.length)return players.filter(p=>p.pos==='G'&&!p.retired).sort((a,b)=>b.ovr-a.ovr)[0];if(viable.length===1)return viable[0];
 let [a,b]=viable;
 if(t.league!=='PRO')return random(s)<clamp(.70+(a.ovr-b.ovr)*.012,.58,.87)?a:b;
 let cfg=goalieSettings(t),policy=cfg[playoff?'playoffs':'regular'],target=goalieShare(s,t,g,playoff);
 let override=t.nextGoalie?.game===fixture.id?t.nextGoalie.id:null;
 if(override&&viable.some(p=>p.id===override))return viable.find(p=>p.id===override);
 const entries=goalieEntries(s,t,playoff),last=entries.at(-1);
 const fatigue=p=>p.fatigue||0;
 if(cfg.rest&&last&&fixture.day-last.day<=1&&last.day<fixture.day&&(!playoff||Math.abs(a.ovr-b.ovr)<=5)){
  let other=last.starter===a.id?b:last.starter===b.id?a:null;
  if(other&&(!playoff||policy==='tandem'||policy==='shared'||policy==='custom'||fatigue(last.starter===a.id?a:b)>=28))return other;
 }
 if(fatigue(a)>55&&fatigue(b)+12<fatigue(a))return b;
 if(fatigue(b)>55&&fatigue(a)+12<fatigue(b))return a;
 if(policy==='auto'||policy==='performance'){
  let chance=target+(fatigue(b)-fatigue(a))*.003+(policy==='performance'?(goalieForm(s,t,a)-goalieForm(s,t,b))*.045:0);
  return random(s)<clamp(chance,.16,.96)?a:b;
 }
 // Deficit scheduling achieves the promised share over healthy shared
 // opportunities, rather than a biased coin. Overrides count as starts.
 let pair=entries.filter(r=>r.primary===a.id&&r.backup===b.id&&r.policy===policy&&r.target===target).slice(-39),n=pair.filter(r=>r.starter===a.id).length;
 return target*(pair.length+1)-n>=.5?a:b;
}
function trackGoalieUsage(s,t,side,fixture,playoff,sa,ga){
 if(t.league!=='PRO')return;let u=t.goalieUsage;if(u?.year!==s.year)u=t.goalieUsage={year:s.year,regular:[],playoffs:[]};
 let g=side.units.G.map(id=>side.lookup.get(id)),list=u[playoff?'playoffs':'regular'],cfg=goalieSettings(t);
 list.push({day:fixture.day,primary:g[0]?.id||null,backup:g[1]?.id||null,starter:side.g?.id||null,policy:cfg[playoff?'playoffs':'regular'],target:goalieShare(s,t,g,playoff),sa,ga});
 if(list.length>100)list.shift();if(t.nextGoalie?.game===fixture.id)delete t.nextGoalie;
}
function setFaceoffAssignment(s,tid,zone,id){
 let t=s.teams[tid];if(tid!==s.club||t?.league!=='PRO'||!Object.hasOwn(FACEOFF_ZONES,zone))return false;
 let l=lineup(s,tid);if(id&&(!l.F.includes(id)||s.players[id]?.injury))return false;
 if(id&&zone==='pp'&&!l.PP.includes(id)||id&&zone==='pk'&&!l.PK.includes(id))return false;
 t.faceoffAssignments??={};if(id)t.faceoffAssignments[zone]=id;else delete t.faceoffAssignments[zone];return true;
}
function faceoffWinProbability(a,b){return clamp(.5+(faceoffRating(a)-faceoffRating(b))*.0045,.24,.76);}
function faceoffTaker(s,t,side,zone,penalized,line){
 const key=zone==='pp'?'PP':zone==='pk'?'PK':null;
 const pool=(key?deployment(s,side,key==='PP',false,key==='PK',penalized):side.units.F.map(id=>side.lookup.get(id))).filter(p=>p&&p.pos!=='G'&&p.id!==penalized&&side.rates[p.id]);
 if(!pool.length)return null;
 // A designated specialist cannot take every draw on a full roster.
 const manual=pool.find(p=>p.id===t.faceoffAssignments?.[zone]);if(manual&&((line[manual.id]?.fow||0)+(line[manual.id]?.fol||0))<Math.ceil(5+1.05*(side.toi[manual.id]||12)))return manual;
 // On even strength choose among dressed centers, with specialist value and
 // ordinary usage. On special teams only selected on-ice personnel qualify.
 const centers=pool.filter(p=>p.pos==='C'),candidates=centers.length?centers:pool.filter(p=>p.pos!=='D');
 return weighted(s,candidates.length?candidates:pool,p=>Math.exp((faceoffRating(p)-75)*.045)*(side.toi[p.id]||12));
}
function strength(s,t,players,fixture,playoff=false){
 let l=lineup(s,t.id,players),lookup=new Map(players.map(p=>[p.id,p])),f=l.F.map(id=>lookup.get(id)),d=l.D.map(id=>lookup.get(id)),g=l.G.map(id=>lookup.get(id)),sk=[...f,...d].filter(Boolean),toi={};
 const fmins=[21.5,17,12.5,9],dmins=[24,20,16];for(let [arr,mins,n] of [[f,fmins,3],[d,dmins,2]]){let base=arr.reduce((sum,p,i)=>sum+(p?mins[Math.floor(i/n)]:0),0),boost=arr.reduce((sum,p,i)=>sum+(p?mins[Math.floor(i/n)]+Math.min(6,4.2*legendImpact(s,p)):0),0);for(let i=0;i<arr.length;i++)if(arr[i])toi[arr[i].id]=(mins[Math.floor(i/n)]+Math.min(6,4.2*legendImpact(s,arr[i])))*base/Math.max(1,boost);}
 // A team with no healthy goalie may use an injured roster goalie in an emergency.
 if(t.league==='PRO'&&playoff&&!fixture.playoffManaged){
  let last=goalieEntries(s,t,true).at(-1)||goalieEntries(s,t).at(-1),gap=Math.max(0,fixture.day-(last?.day??regularEnd(s)));
  for(let p of g.filter(Boolean))p.fatigue=Math.max(0,(p.fatigue||0)-gap*3);
 }
 let starter=chooseGoalie(s,t,g,players,fixture,playoff);if(starter)ensureOnIceAttributes(s,starter);
 if(!sk.length){sk=players.filter(p=>p.pos!=='G'&&!p.retired).slice(0,18);for(let p of sk)toi[p.id]=15;}
 let min=sk.reduce((a,p)=>a+(toi[p.id]||15),0),weighted=fn=>sk.reduce((a,p)=>a+fn(p)*(toi[p.id]||15),0)/Math.max(1,min);
 let adj=p=>(p.morale-70)*.018-(p.fatigue||0)*.025;
 if(t.league==='PRO')for(let p of sk)ensureOnIceAttributes(s,p);
 const rates=Object.fromEntries(sk.map(p=>[p.id,scoringRates(s,p)])),id=teamHash(t.id);
 return {nhlDeployment:t.league==='PRO',special:t.league==='PRO'?{pp:specialReport(s,t,players,l,'pp'),pk:specialReport(s,t,players,l,'pk')}:null,coaching:t.league==='PRO'?coachingReport(s,t.id,players,l):null,chemistry:t.league==='PRO'?lineChemistry(s,t.id,l,players):null,attack:weighted(p=>p.ovr+adj(p))||60,offense:weighted(p=>attackSkill(p)+adj(p)+legendImpact(s,p)*3)||60,defense:weighted(p=>defenseSkill(p)+adj(p)+(p.pos==='D'?legendImpact(s,p)*7:0))||60,goalie:starter?goalieSkill(starter):65,sk,g:starter,toi,units:l,lookup,rates,teamForm:formNoise(s,id,0x715700),paceForm:formNoise(s,id,0x314212),defForm:formNoise(s,id,0x7312)};
}
// Sample NHL even-strength attack opportunities by forward unit, closer to
// modeled deployment minutes. First-line PP usage and extraordinary-player
// modifiers remain separate; no standings- or roster-construction bonus.
const NHL_EV_FORWARD_SHARES=[.35,.28,.22,.15];
function evenStrengthForwardShares(side){return side.juniorCalibrated?[.32,.27,.23,.18]:side.nhlDeployment?NHL_EV_FORWARD_SHARES:[.385,.285,.205,.125];}
// Phase 3M: correlated even-strength opposing units. Keep the calibrated
// marginal opportunity shares; matchups change whom a line faces, not its
// entire ice-time allocation. Zone preferences apply only on recent draws.
const MATCHUP_POLICIES={auto:'Coach selects',roll:'Roll four lines',shutdown:'Shadow top scoring line',power:'Power versus power'};
function matchupSettings(t){
 let v=t?.matchupStrategy||{},line=(key,n)=>Number.isInteger(v[key])&&v[key]>=0&&v[key]<n?v[key]:-1;
 return {policy:Object.hasOwn(MATCHUP_POLICIES,v.policy)?v.policy:'auto',shutdown:line('shutdown',4),pair:line('pair',3),offensive:line('offensive',4),defensive:line('defensive',4)};
}
function setMatchupStrategy(s,tid,key,value){
 let t=s.teams[tid];if(tid!==s.club||t?.league!=='PRO')return false;
 let n={shutdown:4,pair:3,offensive:4,defensive:4}[key];
 if(key==='policy'){if(!Object.hasOwn(MATCHUP_POLICIES,value))return false;}
 else{if(!n||value===''||value==null)return false;value=Number(value);if(!Number.isInteger(value)||value< -1||value>=n)return false;}
 t.matchupStrategy={...matchupSettings(t),[key]:value};return true;
}
function matchupUnits(l,lookup){
 const groups=(key,n)=>Array.from({length:l[key].length/n},(_,i)=>{
  let players=l[key].slice(i*n,i*n+n).map(id=>lookup.get(id)).filter(Boolean),mean=fn=>players.length?players.reduce((a,p)=>a+fn(p),0)/players.length:60;
  return {index:i,ids:players.map(p=>p.id),filled:players.length===n,attack:mean(attackSkill),defense:mean(p=>.60*p.attrs.defense+.20*p.attrs.iq+.12*p.attrs.skating+.08*p.attrs.physical)};
 });return {F:groups('F',3),D:groups('D',2)};
}
function matchupPlan(t,own,opp,playoff=false){
 let cfg=matchupSettings(t),best=(rows,fn)=>rows.reduce((a,b)=>fn(b)>fn(a)?b:a),available=(rows,i)=>rows[i]?.filled;
 let threat=best(opp.F,x=>x.attack).index,top=best(own.F,x=>x.attack).index;
 // Prefer a defensively sound checking line without needlessly sacrificing
 // a particularly potent scoring line. This responds to the actual opponent
 // and is recalculated from healthy personnel before every game.
 let checking=best(own.F,x=>x.defense-.20*x.attack+(x.filled?0:-80)).index;
 let pair=available(own.D,cfg.pair)?cfg.pair:best(own.D,x=>x.defense+(x.filled?0:-80)).index;
 let policy=cfg.policy;
 if(policy==='auto'){
  let spread=opp.F[threat].attack-opp.F.reduce((n,x)=>n+x.attack,0)/4;
  policy=spread>=(playoff?2:3.5)?'shutdown':t.coaching?.system==='structure'?'shutdown':'roll';
 }
 let line=policy==='power'?top:available(own.F,cfg.shutdown)?cfg.shutdown:checking;
 return {policy,line,pair,threat,offensive:available(own.F,cfg.offensive)?cfg.offensive:top,defensive:available(own.F,cfg.defensive)?cfg.defensive:checking};
}
function matchupReport(s,tid,oppTid,playoff=s.phase==='playoffs',players=roster(s,tid),l=lineup(s,tid,players)){
 let t=s.teams[tid],op=s.teams[oppTid],own=matchupUnits(l,new Map(players.map(p=>[p.id,p]))),other=op?.league==='PRO'?roster(s,oppTid):players;
 let opp=op?.league==='PRO'?matchupUnits(lineup(s,oppTid,other),new Map(other.map(p=>[p.id,p]))):own;
 return {settings:matchupSettings(t),own,opp,plan:matchupPlan(t,own,opp,playoff),opponent:op?.id||null};
}
function normalizeShares(a){let total=a.reduce((n,x)=>n+x,0);return a.map(x=>x/total);}
function matchupMatrix(rows,cols,weight){
 let a=rows.map((r,i)=>cols.map((c,j)=>r*c*weight(i,j)));
 // Iterative proportional fitting keeps both teams' opportunity shares, even
 // when their desired matchups conflict. Home coach has more matching control.
 for(let k=0;k<10;k++){
  for(let i=0;i<rows.length;i++){let z=rows[i]/a[i].reduce((n,x)=>n+x,0);for(let j=0;j<cols.length;j++)a[i][j]*=z;}
  for(let j=0;j<cols.length;j++){let z=cols[j]/a.reduce((n,r)=>n+r[j],0);for(let i=0;i<rows.length;i++)a[i][j]*=z;}
 }
 return a;
}
function matchupContext(s,teams,sides,playoff){
 let units=sides.map(x=>matchupUnits(x.units,x.lookup)),plans=teams.map((t,i)=>matchupPlan(t,units[i],units[1-i],playoff));
 const boost=(side,ids)=>1+.82*Math.max(0,...ids.map(id=>legendImpact(s,side.lookup.get(id))));
 let fShares=sides.map(side=>normalizeShares(evenStrengthForwardShares(side).map((x,i)=>x*boost(side,side.units.F.slice(i*3,i*3+3))))),
 dShares=sides.map(side=>normalizeShares([.40,.34,.26].map((x,i)=>x*boost(side,side.units.D.slice(i*2,i*2+2)))));
 let zones=[0,1,2].map(zone=>{
  let f=fShares.map((a,i)=>zone===0?a:normalizeShares(a.map((x,j)=>x*(j===(zone===i+1?plans[i].offensive:plans[i].defensive)?1.45:1))));
  let m=matchupMatrix(f[0],f[1],(h,a)=>Math.exp((plans[0].policy!=='roll'&&h===plans[0].line&&a===plans[0].threat?(playoff?1.20:1.00):0)+(plans[1].policy!=='roll'&&a===plans[1].line&&h===plans[1].threat?(playoff?.65:.52):0)));
  return m.flat();
 });
 // Each team's defense pairs are matched to the opposing forward unit.
 let dMatch=plans.map((p,i)=>matchupMatrix(fShares[1-i],dShares[i],(f,d)=>Math.exp(p.policy!=='roll'&&f===p.threat&&d===p.pair?(i===0?.8:.45):0)).map((r)=>normalizeShares(r)));
 let mean=units.map((u,i)=>.56*u.F.reduce((n,x,j)=>n+x.defense*fShares[i][j],0)+.44*u.D.reduce((n,x,j)=>n+x.defense*dShares[i][j],0));
 return {units,plans,zones,dMatch,mean};
}
function sampleMatchup(s,c,zone){
 const draw=weights=>{let u=random(s)*weights.reduce((n,x)=>n+x,0);for(let i=0;i<weights.length;i++){u-=weights[i];if(u<=0)return i;}return weights.length-1;};
 let k=draw(c.zones[zone]||c.zones[0]),f=[Math.floor(k/4),k%4],d=c.dMatch.map((a,i)=>draw(a[f[1-i]]));
 // Defense already enters team strength. Use only the local deviation from
 // the team's deployment-weighted defense, bounded to avoid double counting.
 let factor=c.units.map((u,i)=>Math.exp(clamp(-.018*(.56*u.F[f[i]].defense+.44*u.D[d[i]].defense-c.mean[i]),-.13,.13)));
 return {f,d,factor};
}
function deployment(s,side,pp=false,three=false,short=false,penalized=null){
 let {units:l,lookup,sk}=side;let ids;const boost=(a)=>1+.82*Math.max(0,...a.map(id=>legendImpact(s,lookup.get(id))));
 if(short){let n=random(s)<.62?0:4;ids=l.PK.slice(n,n+4).filter(id=>id&&id!==penalized);for(let id of l.PK)if(ids.length<4&&id&&id!==penalized&&!ids.includes(id))ids.push(id);}
 else if(three){let f=weighted(s,[0,1,2],i=>[.52,.32,.16][i]),d=weighted(s,[0,1,2],i=>[.55,.30,.15][i]);ids=[...l.F.slice(f*3,f*3+2),l.D[d*2]];}
 else if(pp){let a=boost(l.PP.slice(0,5)),b=boost(l.PP.slice(5,10)),n=random(s)<((side.juniorCalibrated?.61:.72)*a)/((side.juniorCalibrated?.61:.72)*a+(side.juniorCalibrated?.39:.28)*b)?0:5;ids=l.PP.slice(n,n+5);}
 else{let f=weighted(s,[0,1,2,3],i=>evenStrengthForwardShares(side)[i]*boost(l.F.slice(i*3,i*3+3))),d=weighted(s,[0,1,2],i=>(side.juniorCalibrated?[.37,.34,.29]:[.40,.34,.26])[i]*boost(l.D.slice(i*2,i*2+2)));ids=[...l.F.slice(f*3,f*3+3),...l.D.slice(d*2,d*2+2)];}
 let on=ids.map(id=>lookup.get(id)).filter(p=>p&&side.rates[p.id]);return on.length?on:sk.filter(p=>p.id!==penalized);
}
function weighted(s,a,f){let weights=a.map(x=>Math.max(.001,f(x))),total=weights.reduce((x,y)=>x+y,0),u=random(s)*total;for(let i=0;i<a.length;i++){u-=weights[i];if(u<=0)return a[i];}return a[a.length-1];}
function poissonCount(s,lambda){let lim=Math.exp(-lambda),p=1,k=0;do{k++;p*=random(s);}while(p>lim&&k<150);return k-1;}
function specialQuality(side,key){let a=side.units[key].map(id=>side.lookup.get(id)).filter(Boolean);return a.length?a.reduce((sum,p)=>sum+(key==='PK'?p.attrs.defense*.6+p.ovr*.4:p.attrs.passing*.35+p.attrs.shooting*.25+p.ovr*.4),0)/a.length:70;}
function goalieMultiplier(s,side,context,pro=false,gameDay=0){
 let p=side.g,profile=p?.scoringProfile,fade=profile?clamp(1-Math.max(0,p.age-profile.age)*.11,0,1):0;
 // Better rating or positive expected-goals saved reduces conversion on the same shot.
 let fatigue=pro&&p?Math.max(0,(p.fatigue||0)-12)*.0035-(p.morale-70)*.0006:0;
 let volatility=pro&&p?clamp(1+(80-(p.goalieAttrs?.consistency??p.ovr))*.025,.55,1.65):1;
 let daily=pro&&p?(mix(s.seed^Math.imul(s.year*397+gameDay,0x5c293d),p.id)-.5)*.09*volatility:0;
 return Math.exp(daily-.016*(side.goalie-context.goalie)-(profile?.gsaPerShot||0)*4.4*fade-.19*legendImpact(s,p)+(p?formNoise(s,p.id,0xb411)*.057*volatility:0)+fatigue);
}
function goalieChanceFactor(p,danger,roll,pp,three){
 if(!p?.goalieAttrs)return 1;let a=p.goalieAttrs,mean=goalieSkill(p),skill;
 // Shot-specific deviations from the goalie's composite: routine angles,
 // traffic, glove/blocker, five-hole, cross-crease and second-chance saves.
 if(danger<.75)skill=.45*a.positioning+.30*a.tracking+.25*(roll<.215?a.glove:a.blocker);
 else if(danger<1.4)skill=.35*a.reflexes+.25*a.tracking+.20*a.positioning+.20*(roll<.60?a.glove:a.blocker);
 else skill=.28*a.lateral+.24*a.reflexes+.18*a.recovery+.15*a.rebound+.15*a.fiveHole;
 if(pp||three)skill=.80*skill+.20*(.55*a.lateral+.45*a.composure);
 return Math.exp(clamp((mean-skill)*.013,-.18,.18));
}
// 43/35/22 routine/medium/slot shots in ordinary hockey; 45.5/36/18.5
// in NHL playoff even strength. This is a calibrated model abstraction,
// not a claim about measured historical shot-location frequencies.
function shotDanger(roll,tighter){return roll<(tighter?.455:.43)?.51:roll<(tighter?.815:.78)?.99:1.95;}
function recordGame(s,g,rs,playoff=false,rules=null){
 const h=s.teams[g.home],a=s.teams[g.away],hs=strength(s,h,rs[h.id]||[],g,playoff),as=strength(s,a,rs[a.id]||[],g,playoff),pro=h.league==='PRO';
 const calibrated=h.league==='INT'&&rules?.calibration;
 const context=calibrated?{offense:67,defense:67,goalie:68,finish:.73}:pro?scoringContext(s,rs):{offense:h.league==='DEV'?74:67,defense:h.league==='DEV'?74:67,goalie:h.league==='DEV'?75:68,finish:.96};
 const tempo=Math.exp(noise(s)*.12),sides=[hs,as],teams=[h,a],scorers=[],timeline=[],box={},score=[0,0],shots=[0,0],en=[0,0];
 if(calibrated)for(let side of sides){
  side.juniorCalibrated=true;
  for(let p of side.sk){let r=side.rates[p.id],elite=p.pot>=95&&p.ovr>=78;
   if(!elite){r.volume=Math.pow(r.volume,.85);r.assist=Math.pow(r.assist,.74);}
  }
 }
 const matchups=pro?matchupContext(s,teams,sides,playoff):null,matchupLog=pro&&(h.id===s.club||a.id===s.club)?{plans:matchups.plans,teams:teams.map(t=>t.id),shots:[Array(16).fill(0),Array(16).fill(0)],goals:[Array(16).fill(0),Array(16).fill(0)]}:null;
 const lines=sides.map(side=>Object.fromEntries(side.sk.map(p=>[p.id,{id:p.id,pos:p.pos,g:0,a:0,shots:0,pim:0,toi:side.toi[p.id]||15,ppg:0,ppa:0,eng:0,...(pro?{fow:0,fol:0}: {})}])));
 const gm=sides.map(side=>goalieMultiplier(s,side,context,pro,g.day??s.day)),shotMeans=[],quality=[],ppChance=[],specialStats=[{opps:0,goals:0,shots:0,against:0,allowed:0,shGoals:0},{opps:0,goals:0,shots:0,against:0,allowed:0,shGoals:0}],penalties=[];
 for(let i=0;i<2;i++){let side=sides[i],opp=sides[1-i],off=side.offense-context.offense,def=opp.defense-context.defense;
  // Contemporary NHL pace: all-strength empirical mean minus expected OT shot volume.
  // Uncalibrated lower leagues keep a distinct baseline until their own data is fitted.
  let base=calibrated?calibrated.shotBase:pro?ERA.goalie_shots_per_team_game-1.15:h.league==='DEV'?29.0:29.5;
  shotMeans[i]=clamp(base*tempo*Math.exp((pro&&opp.g?clamp((80-(opp.g.goalieAttrs?.puckHandling??opp.g.ovr))*.0009,-.025,.025):0)+.027*off-.020*def+.070*side.paceForm+(pro?side.coaching.pace-opp.coaching.suppress:0)+(calibrated?0:i===0?.022:-.022))*(calibrated?rules.matchups[i].shotMultiplier:1),calibrated?10:15,calibrated?58:44);
  quality[i]=Math.exp(.015*off-.014*def+.026*side.teamForm-.021*opp.defForm+(pro?side.coaching.quality-opp.coaching.deny:0)+(calibrated?0:i===0?.016:-.016)+noise(s)*.045)*(calibrated?rules.matchups[i].chanceMultiplier:1);
  ppChance[i]=clamp(.17+(specialQuality(side,'PP')-specialQuality(opp,'PK'))*.0035,.11,.24);
 }
 function shot(i,time,opts={}){
  const side=sides[i],opp=sides[1-i];if(!side.sk.length)return false;
  let empty=!!opts.empty,three=!!opts.three,pp=pro?!!opts.pp:!empty&&!three&&!opts.push&&random(s)<ppChance[i],short=pro&&!!opts.short,match=matchups&&!pp&&!three&&!short&&!empty?sampleMatchup(s,matchups,opts.zone||0):null,
  on=match?[...side.units.F.slice(match.f[i]*3,match.f[i]*3+3),...side.units.D.slice(match.d[i]*2,match.d[i]*2+2)].map(id=>side.lookup.get(id)).filter(p=>p&&side.rates[p.id]):deployment(s,side,pp,three,short,opts.penalized);
  if(match&&!on.length)on=side.sk;
  if(!on.length)return false;
  // Draw a skater and shot quality FIRST. A goal is the result of this attempt, not separately assigned.
  let shooter=weighted(s,on,p=>side.rates[p.id].volume*(pro&&pp&&side.special.pp.id==='umbrella'?Math.exp((p.attrs.shooting-p.ovr)*.035):pro&&pp&&side.special.pp.id==='netfront'?Math.exp((p.attrs.physical-p.ovr)*.025):1)),rate=side.rates[shooter.id],b=lines[i][shooter.id];
  // Playoff checking reduces clean even-strength slot looks, not the number
  // of goals by decree. Opponent defense, finishing, goaltending and special
  // teams continue to operate on the sampled chance. Never use standings rank.
  const tighter=pro&&playoff&&!pp&&!short&&!empty;
  let dangerRoll=random(s),danger=shotDanger(dangerRoll,tighter);
  let base=calibrated?calibrated.conversion:pro?(1-ERA.goalie_sv_pct/100)*.987:h.league==='DEV'?.102:.112;
  let creatorBoost=1+.04*Math.max(0,...on.map(p=>legendImpact(s,p)));let chemistryBoost=pro&&!pp&&!three&&!empty?(side.chemistry.byPlayer[shooter.id]?.modifier||1):1;let specialBoost=pro&&pp?side.special.pp.quality*opp.special.pk.quality*Math.exp(clamp((specialQuality(side,'PP')-specialQuality(opp,'PK'))*.009,-.20,.20)):short?.78:1;let probability=clamp(base*specialBoost*chemistryBoost*(rate.finish/context.finish)*quality[i]*creatorBoost*(match?match.factor[1-i]:1)*gm[1-i]*danger*(pro&&!empty?goalieChanceFactor(opp.g,danger,dangerRoll,pp,three)*(opts.possession||1):1)*(pp?(pro?1.18:1.30):.94)*(three?1.52:1)*(opts.push?1.18:1),.007,.48);
  // An empty-net attempt that misses is not a shot on goal. All counted EN shots score.
  let goal=empty?random(s)<.91:random(s)<probability;
  if(empty&&!goal)return false;
  shots[i]++;b.shots++;if(match&&matchupLog){let k=match.f[i]*4+match.f[1-i];matchupLog.shots[i][k]++;if(goal)matchupLog.goals[i][k]++;}if(pro&&pp)specialStats[i].shots++;
  if(goal){
   score[i]++;b.g++;if(empty){en[i]++;b.eng++;}if(pp)b.ppg++;if(pro&&pp){specialStats[i].goals++;specialStats[1-i].allowed++;}if(short)specialStats[i].shGoals++;
   let help=[],roll=random(s),count=empty?(roll<.38?2:roll<.80?1:0):three?(roll<.63?2:roll<.91?1:0):(roll<.79?2:roll<.91?1:0);
   let candidates=on.filter(p=>p.id!==shooter.id);
   for(let j=0;j<count&&candidates.length;j++){
    let helper=weighted(s,candidates,p=>Math.pow(side.rates[p.id].assist,j===0?1.22:1.02)*(pro&&pp&&side.special.pp.id==='movement'?Math.exp((p.attrs.passing-p.ovr)*.035):1));help.push(helper.id);candidates=candidates.filter(p=>p!==helper);lines[i][helper.id].a++;if(pp)lines[i][helper.id].ppa++;
   }
   const ev={time,kind:'goal',team:teams[i].id,player:shooter.id,assists:help,pp,sh:short,en:empty,zone:ri(s,1,3)};timeline.push(ev);scorers.push({time,team:ev.team,player:ev.player,assists:help,pp,sh:short,en:empty});return true;
  }
  timeline.push({time,kind:'save',team:teams[i].id,player:shooter.id,pp,sh:short,zone:ri(s,1,3)});return false;
 }
 let draws=[{won:0,lost:0},{won:0,lost:0}],possession=null;
 function draw(time,zone,active){
  let zones=zone===0?['neutral','neutral']:zone===1?['offensive','defensive']:['defensive','offensive'];
  if(active)zones=active.offender===0?['pk','pp']:['pp','pk'];
  let takers=sides.map((side,i)=>faceoffTaker(s,teams[i],side,zones[i],active?.offender===i?active.player:null,lines[i]));if(takers.some(p=>!p))return;
  let winner=random(s)<faceoffWinProbability(takers[0],takers[1])?0:1,loser=1-winner;
  lines[winner][takers[winner].id].fow++;lines[loser][takers[loser].id].fol++;draws[winner].won++;draws[loser].lost++;
  possession={winner,until:time+18,zone};timeline.push({time,kind:'faceoff',team:teams[winner].id,player:takers[winner].id,opponent:takers[loser].id,zone:zone===0?2:zone===1?1:3});
 }
 let queue=[];
 if(pro){for(let time of [0,1200,2400])queue.push([time,0,'faceoff',0]);for(let n=poissonCount(s,44);n>0;n--)queue.push([ri(s,2,3598),0,'faceoff',pick(s,[0,0,1,1,2,2])]);}
 for(let i=0;i<2;i++)for(let n=poissonCount(s,shotMeans[i]);n>0;n--)queue.push([ri(s,3,3598),i]);
 // NHL minor penalties are explicit timed events. A power-play goal ends the
 // active minor; overlapping minors are omitted (no invented five-on-three).
 if(pro)for(let i=0;i<2;i++){
  let side=sides[i],opp=sides[1-i],discipline=side.sk.length?side.sk.reduce((n,p)=>n+(p.attrs.discipline??p.ovr),0)/side.sk.length:80;
  for(let j=0,n=poissonCount(s,clamp(3.60+(80-discipline)*.055,2.4,4.6));j<n;j++){
   let time=ri(s,15,3480),id=i+'-'+j;queue.push([time,i,'penalty',id]);
   let extra=poissonCount(s,1.00*opp.special.pp.volume*side.special.pk.volume);
   for(let k=0;k<extra;k++)queue.push([time+ri(s,2,119),1-i,'extra',id]);
  }
 }
 // Pulling the goalie is score-state dependent; these opportunities can only occur late in a close game.
 queue.push([3260,-2],[3380,-2],[3530,-2],[3475,-1],[3560,-1]);queue.sort((x,y)=>x[0]-y[0]);let active=null;
 for(let [time,i,kind,id] of queue){
  if(active&&time>=active.end){active.record.end=active.end;active=null;}
  if(kind==='faceoff'){draw(time,id,active);continue;}
  if(kind==='penalty'){if(active||!sides[i].sk.length)continue;let offender=weighted(s,sides[i].sk,p=>Math.exp((80-(p.attrs.discipline??p.ovr))*.055)),p={id,time,end:time+120,team:teams[i].id,player:offender.id,minutes:2,endedByGoal:false};penalties.push(p);lines[i][offender.id].pim+=2;specialStats[1-i].opps++;specialStats[i].against++;active={id,offender:i,player:offender.id,end:p.end,record:p};timeline.push({time,kind:'penalty',team:p.team,player:p.player,minutes:2,zone:2});if(pro)draw(time,i===0?2:1,active);continue;}
  if(kind==='extra'&&(!active||active.id!==id))continue;
  if(i>=0){if(pro&&!active&&possession&&time<=possession.until&&i!==possession.winner&&random(s)<.18)i=possession.winner;let pp=pro&&active&&active.offender!==i,short=pro&&active&&active.offender===i;if(short&&random(s)>.35)continue;if(pp&&kind!=='extra'&&random(s)>Math.min(1,sides[i].special.pp.volume*sides[1-i].special.pk.volume))continue;
   let advantage=pro&&possession&&time<=possession.until?(i===possession.winner?1.07:.96):1;let goal=shot(i,time,{pp,short,penalized:short?active.player:null,possession:advantage,zone:!active&&possession&&time<=possession.until?possession.zone:0});if(goal&&pp){active.record.end=time;active.record.endedByGoal=true;active=null;}if(pro&&goal)draw(time,0,active);
  }else if(!active){let diff=score[0]-score[1];if(diff!==0&&Math.abs(diff)<=2){if(i===-1&&random(s)<.45)shot(diff>0?0:1,time,{empty:true});else if(i===-2&&random(s)<(Math.abs(diff)===1?.70:.48))shot(diff>0?1:0,time,{push:true});}}
 }
 let ot=score[0]===score[1],shootout=false,duration=3600;
 if(ot){
  if(rules){for(let period=0;score[0]===score[1];period++){let q=[],start=3600+period*rules.ot;for(let i=0;i<2;i++)for(let n=poissonCount(s,3.45*rules.ot/300);n>0;n--)q.push([start+ri(s,2,rules.ot-1),i]);q.sort((x,y)=>x[0]-y[0]);duration=start+rules.ot;for(let [time,i] of q)if(shot(i,time,{three:true})){duration=time;break;}if(!rules.continuous){if(score[0]===score[1])shootout=true;break;}}}
  else if(playoff){for(let period=0;score[0]===score[1];period++){let q=[],start=3600+period*1200;if(pro){draw(start,0,null);for(let n=poissonCount(s,15);n>0;n--)q.push([start+ri(s,1,1199),-3]);}for(let i=0;i<2;i++)for(let n=poissonCount(s,shotMeans[i]/3);n>0;n--)q.push([start+ri(s,2,1199),i]);q.sort((x,y)=>x[0]-y[0]);for(let [time,i] of q){if(i===-3){draw(time,pick(s,[0,1,2]),null);continue;}if(shot(i,time,{possession:possession&&time<=possession.until?(i===possession.winner?1.07:.96):1,zone:possession&&time<=possession.until?possession.zone:0})){duration=time;break;}}}}
  else{let q=[];if(pro){draw(3600,0,null);for(let n=poissonCount(s,3);n>0;n--)q.push([3600+ri(s,1,299),-3]);}for(let i=0;i<2;i++)for(let n=poissonCount(s,3.45);n>0;n--)q.push([3600+ri(s,2,299),i]);q.sort((x,y)=>x[0]-y[0]);duration=3900;for(let [time,i] of q){if(i===-3){draw(time,pick(s,[0,1,2]),null);continue;}if(shot(i,time,{three:true,possession:possession&&time<=possession.until?(i===possession.winner?1.07:.96):1})){duration=time;break;}}if(score[0]===score[1])shootout=true;}
 }
 // Rebalance modeled deployment minutes around actual penalty durations.
 // Each power-play unit has a 72/28 share and kill unit a 62/38 share.
 if(pro){let penaltyMinutes=penalties.reduce((n,p)=>n+(p.end-p.time)/60,0);for(let i=0;i<2;i++){
  let side=sides[i],tid=teams[i].id,esFraction=Math.max(0,(60-penaltyMinutes)/60);
  for(let p of side.sk)side.toi[p.id]=(side.toi[p.id]||0)*esFraction;
  for(let p of penalties){let short=p.team===tid,key=short?'PK':'PP',size=short?4:5,portion=short?[.62,.38]:[.72,.28],mins=(p.end-p.time)/60;
   for(let j=0;j<2;j++){let ids=side.units[key].slice(j*size,j*size+size).filter(id=>id&&side.rates[id]&&(!short||id!==p.player));for(let q of side.sk)if(ids.length<size&&!ids.includes(q.id)&&(!short||q.id!==p.player))ids.push(q.id);for(let id of ids)side.toi[id]=(side.toi[id]||0)+mins*portion[j];}
  }for(let p of side.sk)lines[i][p.id].toi=round(side.toi[p.id],2);
 }}
 let homeWin=shootout?random(s)<clamp((calibrated?.5:.52)+(hs.attack-as.attack)*.011+(hs.goalie-as.goalie)*.006,.30,.70):score[0]>score[1];
 let hg=score[0]+(shootout&&homeWin?1:0),ag=score[1]+(shootout&&!homeWin?1:0),wins=[homeWin,!homeWin];
 for(let i=0;i<2;i++){
  let t=teams[i],side=sides[i],won=wins[i],opp=1-i;
  if(pro&&!playoff)trackDeployment(s,t,side);
  for(let p of side.sk){let b=lines[i][p.id];if(!pro&&random(s)<.11)b.pim=2;let list;
   if(playoff){p.playoffStats??=stats();list=[p.playoffStats];}
   else{list=[p.stats];if(p.leagueStats)list.push(p.leagueStats[t.league]??=stats());}
   let clubStats=playoff?(p.playoffClubStats??={}):(p.clubStats??={});list.push(clubStats[t.id]??=stats());
   for(let st of list){st.gp++;st.g+=b.g;st.a+=b.a;st.pts+=b.g+b.a;st.shots+=b.shots;st.pim+=b.pim;st.toi+=b.toi;st.ppg=(st.ppg||0)+b.ppg;st.ppa=(st.ppa||0)+b.ppa;st.eng=(st.eng||0)+b.eng;if(pro){st.fow=(st.fow||0)+b.fow;st.fol=(st.fol||0)+b.fol;st.faceoffGames=(st.faceoffGames||0)+1;}}
   if(!playoff||g.playoffManaged){p.fatigue=clamp((p.fatigue||0)+ri(s,playoff?5:3,playoff?10:8)+(playoff?Math.min(15,(duration-3600)/120):0),0,100);p.morale=clamp(p.morale+(won?.45:-.35),0,100);if(random(s)<(playoff?.0035:.0025)){p.injury=ri(s,4,25);if(t.id===s.club)notifyLineupInjury(s,p,side.units);}}
  }
  let ga=score[opp]-en[opp],sa=shots[opp]-en[opp],goalie=side.g;
  if(pro)trackGoalieUsage(s,t,side,g,playoff,sa,ga);
  if(goalie){if(pro){let a=goalie.goalieAttrs||{},load=7+sa*.075-((a.endurance??goalie.ovr)-80)*.10;goalie.fatigue=clamp((goalie.fatigue||0)+clamp(load,5,13)+(g.playoffManaged?Math.min(18,(duration-3600)/100):0),0,100);if(!playoff||g.playoffManaged)goalie.morale=clamp(goalie.morale+(won?.45:-.35),0,100);}
   if(pro&&g.playoffManaged&&!goalie.injury&&random(s)<.0015){goalie.injury=ri(s,4,18);if(t.id===s.club)notifyLineupInjury(s,goalie,side.units);}
   let list;if(playoff){goalie.playoffStats??=stats();list=[goalie.playoffStats];}else{list=[goalie.stats];if(goalie.leagueStats)list.push(goalie.leagueStats[t.league]??=stats());}
   let clubStats=playoff?(goalie.playoffClubStats??={}):(goalie.clubStats??={});list.push(clubStats[t.id]??=stats());
   for(let st of list){st.gp++;st.decisionGP=(st.decisionGP||0)+1;st.losses=(st.losses||0)+(!won&&(playoff||!ot)?1:0);st.otLosses=(st.otLosses||0)+(!won&&!playoff&&ot?1:0);st.ga+=ga;st.sa+=sa;st.w+=won?1:0;st.so+=ga===0?1:0;st.toi+=duration/60;}
  }
  lines[i][goalie?.id||'emergency']={id:goalie?.id||null,pos:'G',ga,sa,saves:sa-ga,w:won?1:0,toi:round(duration/60,2),emergency:!goalie};
  box[t.id]=Object.values(lines[i]);
  let r=playoff?(t.playoffRecord??=record()):t.record;
  r.gp++;r.gf+=i===0?hg:ag;r.ga+=i===0?ag:hg;
  if(won){r.w++;r.pts+=2;}else if(ot&&!playoff){r.otl++;r.pts++;}else r.l++;
  r.streak=won?(r.streak>0?r.streak+1:1):(r.streak<0?r.streak-1:-1);r.last.push(won?'W':ot&&!playoff?'OTL':'L');r.last=r.last.slice(-10);
  if(pro){r.faceoffGames=(r.faceoffGames||0)+1;r.fow=(r.fow||0)+draws[i].won;r.fol=(r.fol||0)+draws[i].lost;let special=specialStats[i];for(let [key,val] of Object.entries({specialGames:1,ppOpps:special.opps,ppGoals:special.goals,ppShots:special.shots,pkOpps:special.against,pkAllowed:special.allowed,shGoals:special.shGoals}))r[key]=(r[key]||0)+val;}
  for(let [key,val] of Object.entries({trackedGames:1,hockeyGF:score[i],hockeyGA:score[opp],sf:shots[i],sa:shots[opp],enFor:en[i],enAgainst:en[opp],goalieSA:sa,goalieGA:ga,shootoutWins:shootout&&won?1:0,shootoutLosses:shootout&&!won?1:0}))r[key]=(r[key]||0)+val;
 }
 if(pro)for(let i=0;i<2;i++)trackChemistry(s,teams[i],sides[i].units);
 timeline.sort((a,b)=>a.time-b.time);
 let res={...g,hg,ag,ot,shootout,shootoutWinner:shootout?(homeWin?h.id:a.id):null,homeWin,shotsH:shots[0],shotsA:shots[1],hockeyGoalsH:score[0],hockeyGoalsA:score[1],emptyNetH:en[0],emptyNetA:en[1],duration,scoringVersion:pro?(playoff?PLAYOFF_SCORING_VERSION:SCORING_VERSION):NON_NHL_SCORING_VERSION,scorers,playoff,timeline,box,...(matchupLog?{matchups:matchupLog}:{}),...(pro?{specialTeams:{[h.id]:specialStats[0],[a.id]:specialStats[1]},penalties,faceoffs:{[h.id]:draws[0],[a.id]:draws[1]}}: {})};
 Object.assign(g,{played:true,hg,ag,ot,shootout});
 let user=h.id===s.club||a.id===s.club;
 s.results.push(user?res:{...res,timeline:undefined,scorers:pro?scorers:undefined,box:pro?box:undefined});return res;
}

function teamNeeds(s,tid,active){let r=active||roster(s,tid),scores={};for(let p of POS){let a=r.filter(x=>x.pos===p).sort((a,b)=>b.ovr-a.ovr).slice(0,p==='D'?4:p==='G'?1:2);scores[p]=a.length?a.reduce((n,x)=>n+x.ovr,0)/a.length:55;}return Object.entries(scores).sort((a,b)=>a[1]-b[1])[0][0];}
function playerValue(s,p,tid,need){let t=s.teams[tid],growth=Math.max(0,p.pot-p.ovr)*(p.development?.establishedAt!=null?.06:p.age<(p.pos==='G'?25:p.pos==='D'?24:23)?.85:.42),quality=Math.pow(Math.max(1,p.ovr-58)/10,2)*8,young=clamp(28-p.age,-9,10),hit=underContract(s,p)?ownerHit(p):marketAsk(p,s),surplus=clamp((p.ovr-72)*.32-hit/marketIndex(s),-6,5);let val=quality+growth*1.7+young*1.25+surplus*2+(p.contract.years>=3?3:0);if(t.window==='Rebuilding')val+=young*1.6+growth;else if(t.window==='Contender')val+=Math.max(0,p.ovr-76)*1.4-growth*.3;if((need??teamNeeds(s,tid))===p.pos)val*=1.12;if(p.request&&p.team===tid)val*=.87;if(p.transcendent)val*=1.18+Math.max(0,p.ovr-88)*.015;return Math.max(2,val);}
function pickValue(s,p,tid,ranks){let origin=s.teams[p.origin],rank=origin?(ranks?ranks.get(origin.id)??-1:standings(s).findIndex(t=>t.id===origin.id)):15;let known=knownDraftPosition(s,p);if(p.round===1&&known!=null)rank=32-known;let base=[0,77,38,21,13,8,5,3][p.round];return base*(p.round===1?.72+rank/32*.65:1)*Math.pow(.87,Math.max(0,p.year-s.year-1))*(s.teams[tid].window==='Rebuilding'?1.15:1);}
function knownDraftPosition(s,p){if(!p||p.year!==s.year+1)return null;let lottery=s.draftLottery;if(lottery?.year===p.year){let value=lottery.positions?.[p.id];if(Number.isInteger(value)&&(lottery.finalized!==false||s.phase!=='playoffs'||value<=16&&p.round===1))return value;}if(['draft','draft-choice'].includes(s.phase)){let row=s.draftOrder?.find(x=>x.id===p.id);if(row)return row.overall;}return null;}
function ordinal(n){let mod=n%100;return n+([11,12,13].includes(mod)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'));}
function pickRoundLabel(s,p){let n=knownDraftPosition(s,p);return 'Round '+p.round+(n!=null?' ('+ordinal(n)+')':'');}
function assets(s,tid){
 const players=Object.values(s.players).filter(p=>!p.retired&&organization(s,p)===tid&&(underContract(s,p)||p.rights===tid));
 return [...players.map(p=>{let kind=underContract(s,p)?(p.team===tid?'NHL':p.contract.nhlLoan?'Loaned ELC':'AHL'):p.freeStatus==='RFA'?'RFA rights':p.freeStatus==='UFA'?'Exclusive rights':'Draft rights';return {id:p.id,type:'player',kind,name:p.name,detail:kind+' • '+p.pos+' • '+p.age+'y • '+p.ovr+' OVR',p};}),...s.teams[tid].picks.map(p=>({id:p.id,type:'pick',kind:pickReserved(s,p.id)?'Reserved pick':'Pick',name:p.year+' '+pickRoundLabel(s,p),detail:(s.teams[p.origin]?.abbr||'')+(pickReserved(s,p.id)?' · Reserved':''),p}))];
}
// Private read-only context, scoped to one uninterrupted offer search.
// Never persist it or reuse it after executeTrade, player movement, cap or
// rights mutation. Lazy club snapshots preserve the exact original formulas.
function tradeEvaluationContext(s){
 let teams=new Map(),ranks=null;
 return {
  team(tid){if(!teams.has(tid)){let active=roster(s,tid),ledger=capBreakdown(s,tid),contracts=contractCount(s,tid);
   teams.set(tid,{active,ledger,contracts,assets:assets(s,tid),need:teamNeeds(s,tid,active),before:rosterStatus(s,tid,active,ledger.total,contracts),reserve:capacityReservation(s,tid)});
  }return teams.get(tid);},
  ranks(){return ranks??=new Map(standings(s).map((t,i)=>[t.id,i]));}
 };
}
function value(s,as,tid,context=null){return as.reduce((sum,a)=>sum+(a.type==='player'?playerValue(s,a.p,tid,context?.team(tid).need):pickValue(s,a.p,tid,context?.ranks())),0);}
function evaluateTrade(s,from,to,offer,ask,retention={},protection={}){
 return evaluateTradeWithContext(s,from,to,offer,ask,retention,protection,tradeEvaluationContext(s));
}
function evaluateTradeWithContext(s,from,to,offer,ask,retention,protection,context){
 if(!s.teams[from]||!s.teams[to]||from===to)return {accepted:false,reason:'Select two distinct clubs.'};
 let a=context.team(from).assets.filter(x=>offer.includes(x.id)),b=context.team(to).assets.filter(x=>ask.includes(x.id)),warnings=[],blockers=[],plans={},protectionPlans={};
 const label=tid=>s.teams[tid].city+' '+s.teams[tid].name;
 const isSigned=x=>x.type==='player'&&underContract(s,x.p),active=x=>isSigned(x)&&x.kind==='NHL';
 const pct=x=>retention[x.id]||0;
 let reservedFallbacks=new Set();
 for(let [list,seller,buyer] of [[a,from,to],[b,to,from]])for(let x of list){let v=protection[x.id];if(!v)continue;let plan=newProtectionPlan(s,x.id,v.fallback,v.topN,seller,buyer,[...offer,...ask,...reservedFallbacks]);if(x.type!=='pick'||!plan.ok){blockers.push(plan.reason||'Only first-round picks can be protected.');continue;}reservedFallbacks.add(plan.fallback);protectionPlans[x.id]=plan;}

 for(let [tid,list] of [[from,a],[to,b]]){
  let ledger=context.team(tid).ledger,added=0,slots=0;
  for(let x of list){if(!pct(x))continue;let plan=retentionPlan(s,x.p,tid,pct(x));if(x.type!=='player'||!plan.ok){blockers.push(label(tid)+': '+x.name+' — '+(plan.reason||'Only signed contracts can retain salary.'));continue;}plans[x.id]=plan;added+=plan.charge;slots++;}
  if(ledger.retainedRows.length+slots>3)blockers.push(label(tid)+': retained-salary slots would exceed 3.');
  if(ledger.retained+added>s.salaryCap*.15+.001)blockers.push(label(tid)+': retained salary would exceed 15% of the cap.');
 }
 function projected(tid,out,inc){
  let base=context.team(tid),payroll=base.ledger.total;for(let x of out.filter(isSigned))payroll-=chargeAt(s,x.p,x.kind),payroll+=plans[x.id]?.charge||0;
  for(let x of inc.filter(isSigned))payroll+=chargeAt(s,x.p,x.kind,plans[x.id]?.fraction||0);
  return rosterStatus(s,tid,[...base.active.filter(p=>!out.some(x=>x.id===p.id)),...inc.filter(active).map(x=>x.p)],payroll,base.contracts-out.filter(isSigned).length+inc.filter(isSigned).length);
 }
 let A=projected(from,a,b),B=projected(to,b,a),reason='';
 const valuation=(list,tid)=>list.reduce((n,x)=>n+(x.type==='pick'?(protectionPlans[x.id]?round(pickValue(s,x.p,tid,context.ranks())*(1-protectionPlans[x.id].prob)+pickValue(s,findPick(s,protectionPlans[x.id].fallback).p,tid,context.ranks())*protectionPlans[x.id].prob*.9,1):pickValue(s,x.p,tid,context.ranks())):playerValue(s,plans[x.id]?{...x.p,contract:{...x.p.contract,hit:x.p.contract.hit*(1-plans[x.id].fraction/Math.max(.00001,1-retainedFraction(x.p)))}}:x.p,tid,context.team(tid).need)),0);
 let received=valuation(a,to),sent=valuation(b,to),ratio=sent?received/sent:0;
 function legal(tid,after){
  let base=context.team(tid),before=base.before,reserve=base.reserve,ceiling=s.salaryCap*(tid===s.club&&phaseOffseason(s)&&!reserve.count?1.10:1),name=label(tid);
  if(after.cap+reserve.cap>ceiling+.01&&after.cap>before.cap+.01)blockers.push(name+' needs $'+round(after.cap+reserve.cap-ceiling,2).toFixed(2)+'M more cap space ('+
   round(after.cap,2).toFixed(2)+'M projected / '+round(ceiling,2).toFixed(2)+'M allowed).');
  if(after.contracts+reserve.count>50&&after.contracts>before.contracts)blockers.push(name+' would have '+after.contracts+'/50 signed contracts; free '+(after.contracts-50)+' contract slot'+(after.contracts===51?'':'s')+'.');
  if(!phaseOffseason(s)&&tid!==s.club){
   if(after.count+reserve.count>23&&after.count>before.count)blockers.push(name+' would have '+after.count+'/23 NHL roster players; free '+(after.count-23)+' active roster spot'+(after.count===24?'':'s')+'.');
   for(let [key,min,position] of [['goalies',2,'goalie'],['defense',6,'defenseman'],['forwards',12,'forward']])if(after[key]<min&&after[key]<before[key])blockers.push(name+' needs '+(min-after[key])+' more '+(min-after[key]>1?(key==='defense'?'defensemen':position+'s'):position)+' ('+after[key]+'/'+min+').');
  }
  if(after.contracts>50)warnings.push(name+': '+after.contracts+'/50 signed contracts (legacy overage must not increase).');
 }
 if(!tradeWindowOpen(s))reason='The trade deadline has passed. Trading reopens after the playoffs.';
 else if(!a.length||!b.length||a.length!==offer.length||b.length!==ask.length)reason='Both clubs must include valid, distinct assets.';
 else if([...a,...b].some(x=>x.type==='pick'?pickReserved(s,x.id):pendingOfferSheet(s,x.id)||pendingArbitration(s,x.id)))reason='An asset is reserved by a conditional pick obligation, offer sheet or arbitration.';
 else if([...a,...b].some(x=>x.type==='player'&&s.waivers?.some(w=>w.playerId===x.id&&w.status==='pending')))reason='A player in this offer is on waivers; wait for the claim period to resolve.';
 else if(a.some(x=>x.type==='player'&&x.kind==='Exclusive rights')||b.some(x=>x.type==='player'&&x.kind==='Exclusive rights'))reason='Expiring unrestricted players must be signed or released before trading.';
 else{
  for(let [list,dest] of [[a,to],[b,from]])for(let x of list.filter(isSigned))if(retentionRows(x.p).some(r=>r.team===dest&&regularClock(s)-r.clock<198))blockers.push(label(dest)+' cannot reacquire '+x.name+' within a year of retaining salary.');
  legal(from,A);legal(to,B);reason=blockers.join(' ');
 }
 let threshold=1.04+(b.some(x=>x.type==='player'&&x.p.ovr>=88&&!x.p.request&&!x.p.listed)?.12:0);
 if(to!==s.club){
  let before=context.team(to).ledger.total,pref=cpuPayrollTarget(s,to),over=Math.max(0,B.cap-pref.target)-Math.max(0,before-pref.target);
  // Net incoming salary above the preference needs additional value, not an
  // artificial veto. A properly compensated cap dump can still be accepted.
  if(over>0)threshold+=Math.min(.18,over/s.salaryCap*(pref.window==='Rebuilding'?1.8:1.2));
 }
 if(!reason&&ratio<threshold)reason=ratio>.85?'Close, but we need a little more value.':'This offer does not match our asset valuation.';
 for(let [tid,z] of [[from,A],[to,B]])if(z.issues.length)warnings.push(...z.issues.map(x=>label(tid)+': '+x));
 return {accepted:!reason,reason:reason||'This deal meets our organizational goals.',blockers,warnings,retentionPlans:plans,protectionPlans,received:round(received,1),sent:round(sent,1),ratio:round(ratio,2),capA:A.cap,capB:B.cap,rosterA:A,rosterB:B};
}
function executeTrade(s,from,to,offer,ask,ai=false,retention={},protection={}){
 let check=evaluateTrade(s,from,to,offer,ask,retention,protection);if(!check.accepted)return check;let a=assets(s,from).filter(x=>offer.includes(x.id)),b=assets(s,to).filter(x=>ask.includes(x.id));
 for(let [list,oldTid,newTid] of [[a,from,to],[b,to,from]])for(let x of list){
  if(x.type==='player'){let p=x.p,oldTeam=p.team,plan=check.retentionPlans[x.id];if(plan?.fraction){p.contract.retentions??=[];p.contract.retentions.push({team:oldTid,fraction:plan.fraction,clock:regularClock(s),year:s.year,day:s.day});recordTransaction(s,'salary-retained',p,oldTid,newTid,{fraction:plan.fraction});}if(x.kind==='NHL')p.team=newTid;else if(x.kind==='AHL')p.team=s.teams[newTid].affiliate; // Rights-only players keep their existing amateur team or remain unsigned.
   p.rights=newTid;p.request=false;p.listed=false;p.morale=clamp(p.morale+10,0,100);p.trust=75;p.events.push({year:s.year,day:s.day,text:(x.kind.includes('rights')?'Rights traded to ':'Traded to ')+s.teams[newTid].abbr});recordTransaction(s,'trade',p,oldTid,newTid,{kind:x.kind,oldTeam,newTeam:p.team});
  }else if(check.protectionPlans?.[x.id]){registerProtectedPick(s,check.protectionPlans[x.id]);}else{s.teams[oldTid].picks=s.teams[oldTid].picks.filter(p=>p.id!==x.id);s.teams[newTid].picks.push(x.p);recordTransaction(s,'pick-trade',null,oldTid,newTid,{pickId:x.id});}
 }
 syncDraftOwners(s);let desc=`${s.teams[from].abbr} acquired ${b.map(x=>x.name).join(', ')}; ${s.teams[to].abbr} acquired ${a.map(x=>x.name).join(', ')}.`;s.tradeLog.unshift({year:s.year,day:s.day,from,to,offer:a.map(x=>x.name),ask:b.map(x=>x.name),offerIds:a.map(x=>x.id),askIds:b.map(x=>x.id),ai});
 event(s,'trade','Trade completed',desc,null,from===s.club||to===s.club?s.club:'WORLD','info');return check;
}
function aiTrades(s){if(!tradeWindowOpen(s))return;let clubs=s.leagues.PRO.teams.filter(x=>x!==s.club);let sellers=clubs.filter(x=>s.teams[x].window==='Rebuilding'||roster(s,x).some(p=>p.request));if(!sellers.length)return;let from=pick(s,sellers),r=roster(s,from).filter(p=>p.pos!=='G'&&!p.injury&&!p.contract.nmc&&!p.contract.noMovement&&(p.request||p.age>=28&&p.ovr>=75)).sort((a,b)=>(b.request?30:0)+b.ovr-((a.request?30:0)+a.ovr));let player=r[0];if(!player)return;let context=tradeEvaluationContext(s),buyers=shuffle(s,clubs.filter(x=>x!==from&&s.teams[x].window!=='Rebuilding')).map(t=>({t,profile:constructionProfile(s,t)})).map(x=>({...x,fit:constructionFit(s,x.profile,player,ownerHit(player),player.contract.years)})).sort((a,b)=>b.fit.adjustment-a.fit.adjustment).slice(0,8);for(let {t:to,profile,fit} of buyers){if(fit.role==='extra'&&!player.request)continue;let sellerValue=playerValue(s,player,from),need=teamNeeds(s,from);let candidates=profile.groups.F.concat(profile.groups.D).filter(p=>p.ovr<=player.ovr&&p.age<=28&&(!p.contract.nmc&&!p.contract.noMovement)).map(p=>({p,score:Math.abs(playerValue(s,p,from,need)-sellerValue)+Math.max(0,constructionFit(s,profile,p,ownerHit(p),p.contract.years).adjustment)*1.6})).sort((a,b)=>a.score-b.score).map(x=>x.p);for(let c of candidates.slice(0,5)){let give=[c.id];let options=[give,...s.teams[to].picks.filter(p=>p.year===s.year+1).map(p=>[c.id,p.id])];for(let ids of options){let e=evaluateTradeWithContext(s,to,from,ids,[player.id],{},{},context);let av=context.team(to).assets.filter(a=>ids.includes(a.id));if(e.accepted&&value(s,av,to,context)<=playerValue(s,player,to,context.team(to).need)*1.21&&
 (e.capA<=cpuPayrollTarget(s,to).target+s.salaryCap*cpuCoreFlex(s,to,player)+.01||e.capA<=context.team(to).ledger.total+.01)){executeTrade(s,to,from,ids,[player.id],true);return;}}}}}
// A medical decision is persisted with the injury event, so a save/reload
// cannot silently skip the decision. The coach's injury replacement is the
// existing temporary, healthy-only lineup, not a permanent shakeup.
function notifyLineupInjury(s,p,units){
 let slots=Object.entries(units||{}).flatMap(([group,ids])=>ids.flatMap((id,index)=>id===p.id?[{group,index}]:[]));
 let e=event(s,'injury','Medical update',p.name+' will miss approximately '+p.injury+' days.',p.id,p.team,'alert',['Edit lines manually','Auto-resolve']);
 e.lineupDecision=true;e.affectedSlots=slots;return e;
}
function pendingLineInjuries(s){
 return s.events.filter(e=>e.type==='injury'&&e.lineupDecision&&!e.resolved&&e.teamId===s.club&&e.year===s.year&&s.players[e.playerId]?.team===s.club&&s.players[e.playerId]?.injury>0&&!s.players[e.playerId].retired);
}
function resolveEvent(s,id,choice){let e=s.events.find(e=>e.id===id);if(!e||e.resolved||!e.choices.includes(choice))return false;let p=s.players[e.playerId];e.read=true;e.resolved=true;let result='Management decision recorded.';if(p){if(e.type==='injury'&&e.lineupDecision){result=choice==='Edit lines manually'?'Management elected to review the lineup.':'Coach assigned available healthy replacements while preserving healthy manual selections. Original assignments resume on recovery unless edited.';e.result=result;return true;}else if(e.type==='meeting'){if(choice==='Reassure player'){p.trust+=12;p.morale+=5;result=`${p.name} appreciated the conversation. Trust and morale improved.`;}else if(choice==='Set rebuild expectations'){p.trust+=5;p.morale-=p.personality==='Ambitious'?10:4;result='The player respects your honesty, but may be unhappy with the competitive timeline.';}else{p.trust-=18;p.morale-=10;result='The player was disappointed by management’s refusal to meet.';}}else if(e.type==='role'){let current=roleReport(s,p);if(p.team===s.club&&e.teamId===s.club&&current?.games>=6&&!current.underused&&!p.injury&&!current.unavailable&&current.promise?.status!=='pending'){result='The player’s current deployment meets his contextual role expectations; no new promise is needed.';}else if(choice==='Increase ice time'){if(p.team===s.club&&e.teamId===s.club&&promiseRole(s,p)){p.usage='Top line';p.trust+=3;p.morale+=4;result='Promised greater deployment over the next 10 healthy team games. Adjust your manual lineup if needed; the promise is checked against actual usage.';}else result='No new promise was made (player moved or already has a pending promise).';}else if(choice==='Explain current role'){let reasonable=current?.contextual&&!['Ambitious','Competitive'].includes(p.personality);p.trust+=reasonable?6:4;p.morale+=reasonable?1:-2;result=reasonable?'The player understands the club’s depth chart, but will continue to evaluate actual opportunities.':'The player heard your reasoning.';}else{p.trust-=12;p.morale-=9;result='Frustration is growing.';}}else if(e.type==='request'){if(choice==='Meet and repair relationship'){p.trust+=18;p.morale+=12;p.request=p.trust<56;result=p.request?'The player remains open to a trade, but talks were constructive.':'The player has withdrawn his trade request.';}else if(choice==='Explore trade options'){p.listed=true;p.trust+=5;result='The player is now on the trade block.';}else{p.trust-=12;p.morale-=8;result='The player remains frustrated and wants out.';}}p.morale=clamp(p.morale,0,100);p.trust=clamp(p.trust,0,100);p.events.push({year:s.year,day:s.day,text:result});}e.result=result;return true;}
function hasPending(s,p,type){return s.events.some(e=>e.playerId===p.id&&e.type===type&&!e.resolved&&e.year===s.year&&e.day>s.day-45);}
// Deployment satisfaction: last 12 healthy NHL team games, including healthy
// scratches. Injured or international-absent players are not penalized.
function roleExpectation(p){let x=p.ovr;if(p.pos==='G')return {label:x>=85?'Starter':x>=80?'Tandem':'Backup',target:x>=85?.65:x>=80?.36:.19,unit:'starts'};
 if(p.pos==='D')return {label:x>=89?'Top pair':x>=83?'Top four':'Depth pair',target:x>=89?22:x>=83?18:x>=77?14:11,unit:'minutes'};
 return {label:x>=89?'First line':x>=84?'Top six':x>=79?'Top nine':'Depth',target:x>=89?19:x>=84?16:x>=79?12:8,unit:'minutes'};
}
// Evaluate depth by relative talent, not a GM's editable line assignment.
function contextualSkaterRole(s,p,base,players,entry){
 const defense=p.pos==='D',peers=players.filter(q=>!q.retired&&q.team===p.team&&(defense?q.pos==='D':q.pos!=='D'&&q.pos!=='G'));
 const rank=1+peers.filter(q=>q.ovr>p.ovr).length,depth=defense?(rank<=2?['Top pair',22]:rank<=4?['Top four',18]:rank<=6?['Depth pair',14]:['Extra defenseman',10]):(rank<=3?['First line',19]:rank<=6?['Top six',16]:rank<=9?['Top nine',12]:rank<=12?['Fourth line',8.5]:['Extra forward',7]);
 const ambitious=['Ambitious','Competitive'].includes(p.personality),flexible=['Team-first','Loyal'].includes(p.personality);
 const reasons=[];let flexibility=base.target>=(defense?18:16)?(flexible?.75:ambitious?0:.5):base.target>=(defense?14:12)?(ambitious?2.1:flexible?3.5:3):1;
 let reduction=Math.max(0,Math.min(flexibility,base.target-depth[1]));
 if(reduction){reasons.push('Competition from '+(rank-1)+' higher-rated '+(defense?'defensemen':'forwards'));
  if(ambitious)reasons.push('Competitive personality limits role flexibility');else if(flexible)reasons.push('Team-oriented personality allows more role flexibility');
 }
 let target=base.target-reduction;
 // Prior earned minutes matter, but never force a declining player to demand
 // his old star role. Only real tracked NHL seasons/deployment are used.
 let now=calendarDay(s),earlier=(entry?.previous||[]).filter(x=>now-x.clock>=0&&now-x.clock<=120);
 let prior=earlier.length>=8?earlier.reduce((n,x)=>n+x.value,0)/earlier.length:null;
 let history=(p.history||[]).filter(h=>h.year<s.year&&h.year>=s.year-2&&h.leagueStats?.PRO?.gp>=25&&h.leagueStats.PRO.toi>0).sort((a,b)=>b.year-a.year)[0];
 if(history){let st=history.leagueStats.PRO,avg=st.toi/st.gp;if(avg<=35)prior=Math.max(prior??0,avg);}
 if(reduction&&prior!=null&&prior>=target+2){let add=Math.min(base.target-target,p.age>=32?.5:1.5,(prior-target)*.35);if(add>0){target+=add;reasons.push('Previously earned NHL ice time');}}
 if(reduction&&p.age<=23&&p.pot>=84&&ambitious){let add=Math.min(base.target-target,.5);if(add>0){target+=add;reasons.push('Young high-upside player seeking opportunity');}}
 if(reduction&&p.age>=31&&flexible){target=Math.max(depth[1],target-.5);reasons.push('Veteran willing to accept a smaller role');}
 if(reduction&&p.ovr>=82&&(p.contract?.hit||0)/Math.max(s.salaryCap,1)>=.05){let add=Math.min(base.target-target,.5);if(add>0){target+=add;reasons.push('Established contract value');}}
 target=round(Math.min(base.target,target),1);
 let label=defense?(target>=21?'Top pair':target>=16?'Top four':'Depth pair'):(target>=18?'First line':target>=14.5?'Top six':target>=10.5?'Top nine':'Fourth line');
 return {...base,label,target,leagueLabel:base.label,leagueTarget:base.target,depthRank:rank,depthSize:peers.length,depthLabel:depth[0],contextual:target<base.target,priorUsage:prior==null?null:round(prior,1),reasons};
}
function roleReport(s,p,players=null){if(!p||s.teams[p.team]?.league!=='PRO')return null;
 let expectation=roleExpectation(p),entry=p.deployment?.team===p.team?p.deployment:null;
 if(p.pos!=='G')expectation=contextualSkaterRole(s,p,expectation,players||roster(s,p.team),entry);
 if(p.pos==='G'&&expectation.label==='Starter'){
  let t=s.teams[p.team],cfg=goalieSettings(t);
  if(['tandem','shared','custom','auto'].includes(cfg.regular)&&p.trust>=60&&p.morale>=55&&!['Ambitious','Competitive'].includes(p.personality)){
   let pool=(players||roster(s,t.id)).filter(q=>q.pos==='G'&&!q.injury).sort((a,b)=>b.ovr-a.ovr||(b.attrs?.shooting||0)-(a.attrs?.shooting||0)),g=[null,null];
    for(let i=0;i<2;i++){let q=pool.find(v=>v.id===t.lineup?.G?.[i]&&!g.includes(v));if(q)g[i]=q;}
    for(let i=0;i<2;i++)if(!g[i])g[i]=pool.find(v=>!g.includes(v));
    if(g.every(Boolean)&&g.some(q=>q.id===p.id)&&g.every(q=>q.ovr>=80)){
    let share=goalieShare(s,t,g),planned=g[0].id===p.id?share:1-share;
    if(planned>=.45&&planned<=.60&&(p.age>=25||p.personality==='Team-first'||p.personality==='Loyal'))expectation={label:'Agreed tandem',target:planned,unit:'starts'};
   }
  }
 }
 let now=calendarDay(s),rows=(entry?.games||[]).filter(x=>now-x.clock>=0&&now-x.clock<=50).slice(-12),recent=rows.length?rows.reduce((a,x)=>a+x.value,0)/rows.length:null;
 let promise=p.rolePromise?.team===p.team?p.rolePromise:null,target=promise?.status==='pending'?Math.max(expectation.target,promise.target):expectation.target;
 let shortfall=recent===null?0:Math.max(0,target-recent),gap=recent===null?0:(recent-target)/(p.pos==='G'?.40:10),satisfaction=rows.length<6?null:Math.round(clamp(74+gap*32+(p.personality==='Ambitious'?-3:0),0,100));
 let unavailable=!!(p.injury||International?.availability(s,p.id)),threshold=p.pos==='G'?.17:expectation.leagueTarget>=(p.pos==='D'?18:16)&&['Ambitious','Competitive'].includes(p.personality)?2.5:3;
 return {...expectation,target,recent,games:rows.length,shortfall,satisfaction,promise,unavailable,underused:!unavailable&&rows.length>=6&&shortfall+1e-8>=threshold};
}
function trackDeployment(s,t,side){let now=calendarDay(s),dressed=new Set(side.sk.map(p=>p.id));for(let p of side.lookup.values()){if(p.injury||p.retired)continue;let entry=p.deployment;if(!entry||entry.team!==t.id)entry=p.deployment={team:t.id,games:[]};
 let value=p.pos==='G'?(side.g?.id===p.id?1:0):dressed.has(p.id)?side.toi[p.id]||0:0;entry.games.push({clock:now,value:round(value,2)});if(entry.games.length>12){entry.previous=[...(entry.previous||[]),...entry.games.slice(0,-12)].filter(x=>now-x.clock<=120).slice(-36);entry.games=entry.games.slice(-12);}
 let promise=p.rolePromise;if(promise?.team!==t.id||promise.status!=='pending')continue;promise.played=(promise.played||0)+1;promise.sum=(promise.sum||0)+value;
 if(promise.played>=10){let fulfilled=promise.sum/promise.played>=promise.target-(p.pos==='G'?.08:1.25);promise.status=fulfilled?'fulfilled':'broken';promise.finished=now;p.trust=clamp(p.trust+(fulfilled?8:-14),0,100);p.morale=clamp(p.morale+(fulfilled?5:-10),0,100);p.events.push({year:s.year,day:s.day,text:fulfilled?'Management kept the ice-time promise':'Management broke the ice-time promise'});if(t.id===s.club)event(s,'role-promise',fulfilled?'Ice-time promise fulfilled':'Ice-time promise broken',p.name+(fulfilled?' appreciates that management followed through on deployment.':' is disappointed that the promised role did not materialize.'),p.id,t.id,fulfilled?'info':'alert');}
 }}
function reconcileRolePromise(s,p){let x=p.rolePromise;if(!x||x.status!=='pending'||(p.team===x.team&&!p.retired))return;
 if(p.retired||organization(s,p)!==x.team){x.status='cancelled';x.finished=calendarDay(s);return;}
 if(p.injury)return; // rehabilitation does not break an NHL promise
 x.status='broken';x.finished=calendarDay(s);p.trust=clamp(p.trust-14,0,100);p.morale=clamp(p.morale-10,0,100);p.events.push({year:s.year,day:s.day,text:'Management broke the ice-time promise by removing the player from the NHL roster'});
 if(x.team===s.club)event(s,'role-promise','Ice-time promise broken',p.name+' was removed from the NHL roster during the promised deployment period.',p.id,x.team,'alert');
}
function promiseRole(s,p){let r=roleReport(s,p);if(!r||r.promise?.status==='pending')return false;p.rolePromise={team:p.team,target:r.target,created:calendarDay(s),status:'pending',played:0,sum:0};return true;}

function relationships(s,rs){for(let tid of s.leagues.PRO.teams){let t=s.teams[tid],r=rs[tid]||[];let lost=t.record.last.slice(-6).filter(x=>x!=='W').length;let winRate=t.record.gp?t.record.w/t.record.gp:.5;for(let p of r){let ambitious=p.personality==='Ambitious'||p.personality==='Competitive';let role=roleReport(s,p,r),roleMismatch=!p.injury&&role?.underused,head=staffMember(s,t,'head'),communication=clamp(1-((head?.communication??78)-78)*.011,.78,1.22);if(tid===s.club&&role?.games>=6&&!role.underused&&!role.unavailable&&role.promise?.status!=='pending'){for(let e of s.events)if(e.type==='role'&&e.playerId===p.id&&e.teamId===tid&&!e.resolved){e.resolved=true;e.result='The player’s current deployment meets his contextual role expectations.';}}
 let rebuild=t.window==='Rebuilding'&&p.age>=27&&p.ovr>=80;let pressure=(lost>=4?1:0)+(roleMismatch?Math.min(2.25,role.shortfall/(p.pos==='G'?.15:3))*communication:0)+(rebuild&&ambitious?1:0);p.morale=clamp(p.morale+(winRate>.55?1:winRate<.42?-1:0)-pressure*.65+noise(s)*1.5,0,100);p.trust=clamp(p.trust-pressure*.6+(t.gm-75)*.045+((head?.communication??78)-78)*.022,0,100);if(p.request){p.morale=clamp(p.morale-1,0,100);if(tid!==s.club)p.listed=true;continue;}if(p.trust<50&&p.morale<62&&(random(s)<.35||p.trust<35)){p.request=true;p.events.push({year:s.year,day:s.day,text:'Requested a trade after relationship breakdown'});event(s,'request','Player requests a trade',`${p.name} has told ${t.city} management that the relationship has deteriorated. ${p.personality==='Ambitious'?'He is concerned about his role and the club’s competitive direction.':'He does not feel heard by the organization.'} His agent is requesting a change of scenery.`,p.id,tid===s.club?tid:'WORLD','decision',tid===s.club?['Meet and repair relationship','Explore trade options','Refuse request']:[]);if(tid!==s.club)p.listed=true;}else if(tid===s.club&&roleMismatch&&p.morale<76&&role.promise?.status!=='pending'&&calendarDay(s)-(p.lastRoleMeeting??-100000)>28&&!hasPending(s,p,'role')){p.lastRoleMeeting=calendarDay(s);event(s,'role','Player wants a bigger role',`${p.name} expects ${role.label.toLowerCase()} deployment (${role.unit==='starts'?Math.round(role.target*100)+'% of starts':role.target.toFixed(1)+' min/game'}) and has received ${role.unit==='starts'?Math.round(role.recent*100)+'%':role.recent.toFixed(1)+' min/game'} over the last ${role.games} healthy team games. He wants to discuss his place in the lineup.`,p.id,tid,'decision',['Increase ice time','Explain current role','Keep current role']);}else if(tid===s.club&&pressure>=1&&p.morale<63&&random(s)<.08&&!hasPending(s,p,'meeting'))event(s,'meeting','Player calls for a meeting',`${p.name} is frustrated by the club’s recent direction and wants clarity from management.`,p.id,tid,'decision',['Reassure player','Set rebuild expectations','Decline meeting']);else if(tid!==s.club&&p.trust<60&&random(s)<.13){p.trust+=5;p.morale+=3;}}}}
function weekly(s,rs){relationships(s,rs);if(s.day%21===0){cpuExtensionReview(s);aiTrades(s);}if(s.day%28===0){s.scoutBudget=Math.min(20,s.scoutBudget+5);let candidates=s.draftClass.map(i=>s.players[i]).filter(Boolean).sort((a,b)=>b.stats.pts-a.stats.pts);if(candidates[0])event(s,'scouting','Draft watch update',`${candidates[0].name} has been producing at the top of this year’s eligible class. Review the scouting board for more details.`,candidates[0].id,s.club);}}
function rsMap(s){let rs={};for(let p of Object.values(s.players))if(p.team&&!p.retired)(rs[p.team]||=[]).push(p);return rs;}
function regularEnd(s){return s.leagues.PRO.games===84?198:180;}
function advanceDay(s){if(s.phase!=='regular')return false;
 let tomorrow=s.day+1;processOfferSheets(s,tomorrow);resolveWaivers(s,tomorrow);if((s.day===0||s.day%7===0)&&s.lastCpuReview!==s.year+':'+s.day){s.lastCpuReview=s.year+':'+s.day;reviewCpuRosters(s,{trackBlocked:s.day>0,shop:s.day>0});if(s.day>0&&s.day%14===0){aiSignings(s,true);cpuStrategicRecruitment(s);if(s.day<signingDeadline(s))cpuRightsMarket(s);}}if(s.schedule.some(g=>g.league==='PRO'&&g.day===tomorrow&&!g.played)){if(s.schedule.some(g=>g.league==='PRO'&&g.day===tomorrow&&!g.played&&(g.home===s.club||g.away===s.club))&&rosterStatus(s,s.club).issues.length){s.advanceBlock=rosterStatus(s,s.club).issues.join(' ');return false;}let bad=repairCpuRosters(s,tomorrow);if(bad.length){s.advanceBlock=cpuRosterBlock(s,bad);return false;}}delete s.advanceBlock;
 s.day++;if(s.day===signingDeadline(s)+1){let locked=[];for(let p of Object.values(s.players))if(!p.retired&&!p.team&&p.freeStatus==='RFA'&&p.qualifying){p.signingLockedSeason=s.year;p.morale=clamp(p.morale-8,0,100);recordTransaction(s,'rfa-signing-deadline',p,p.rights,p.rights);if(p.rights===s.club)locked.push(p.name);}if(locked.length)event(s,'rfa','RFA signing deadline passed',locked.join(', ')+' remain unsigned and cannot sign for this NHL season.',null,s.club,'alert');}if(s.day===tradeDeadline(s)-7)event(s,'deadline','Trade deadline in 7 days','One week remains to complete trades. The trade window closes after March 5.',null,'WORLD','alert');if(s.day===tradeDeadline(s))event(s,'deadline','Trade deadline today','Finalize trades today. The window reopens after the Stanley Cup Playoffs.',null,'WORLD','alert');let rs=rsMap(s);for(let p of Object.values(s.players)){if(p.rolePromise?.status==='pending')reconcileRolePromise(s,p);if(p.retired)continue;if(s.teams[p.team]?.league==='PRO')p.nhlRosterDays=(p.nhlRosterDays||0)+1;if(p.injury>0){p.injury--;ensureDevelopment(s,p).injuryDays++;}p.fatigue=Math.max(0,p.fatigue-3);}
 let absent=International?.tick(s,internationalPlayer,internationalMatch,(title,body)=>event(s,'international',title,body,null,'WORLD','info'))||new Set();let gameRs=absent.size?Object.fromEntries(Object.entries(rs).map(([tid,list])=>[tid,list.filter(p=>!absent.has(p.id))])):rs;let games=s.schedule.filter(g=>g.day===s.day&&!g.played);for(let g of games)recordGame(s,g,gameRs);Scouting?.update(s,International);prospectWarnings(s);if(s.day%7===0)weekly(s,rs);if(s.day>=regularEnd(s)){s.phase='playoffs';event(s,'season','Regular season complete',`The regular season is over. ${s.teams[s.club].city} finished with ${s.teams[s.club].record.pts} points. The Stanley Cup Playoffs are next.`,null,s.club,'alert');}return true;}
function advance(s,days,stopDecision=false){let count=0;for(let i=0;i<days&&s.phase==='regular';i++){let old=s.nextEvent;if(!advanceDay(s))break;count++;if(stopDecision&&inbox(s).some(e=>Number(e.id.slice(1))>old&&((e.choices.length&&!e.resolved)||(e.type==='waiver'&&pendingWaiver(s,e.playerId)&&pendingWaiver(s,e.playerId).team!==s.club&&waiverClaimCheck(s,pendingWaiver(s,e.playerId),s.club).ok))))break;}return count;}
function nextGame(s){if(s.phase==='playoffs')return playoffNextGame(s);return s.schedule.find(g=>!g.played&&(g.home===s.club||g.away===s.club));}
function watchNext(s){if(!['regular','playoffs'].includes(s.phase))return null;let next=nextGame(s);if(!next)return null;if(s.phase==='playoffs')advancePlayoffs(s,'game',true);else advance(s,next.day-s.day);return s.results.find(g=>g.id===next.id)||null;}
function playoffQualifiers(s,conf){let ranked=standings(s).filter(t=>t.conf===conf),divs=[...new Set(ranked.map(t=>t.div))],auto=divs.flatMap(d=>ranked.filter(t=>t.div===d).slice(0,3)),wild=ranked.filter(t=>!auto.includes(t)).slice(0,2);return ranked.filter(t=>auto.includes(t)||wild.includes(t));}
// Division-based bracket. No reseeding after the opening round; standings decide home ice.
function playoffBracket(s){
 const order=standings(s),ranks=new Map(order.map((t,i)=>[t.id,i]));
 const series=(x,y)=>({a:x.id,b:y.id,wa:0,wb:0,winner:null,games:[]});
 return ['East','West'].flatMap(conf=>{
  let ranked=order.filter(t=>t.conf===conf),divs=[...new Set(ranked.map(t=>t.div))].map(d=>ranked.filter(t=>t.div===d).slice(0,3)).sort((a,b)=>ranks.get(a[0].id)-ranks.get(b[0].id));
  let auto=new Set(divs.flat().map(t=>t.id)),wild=ranked.filter(t=>!auto.has(t.id)).slice(0,2);
  return divs.flatMap((d,i)=>[series(d[0],wild[1-i]),series(d[1],d[2])]);
 });
}
function startPlayoffs(s){
 if(s.phase!=='playoffs')return false;
 if(s.playoffs?.version===2)return true;
 runDraftLottery(s);
 s.playoffs={version:2,year:s.year,rounds:[playoffBracket(s).map(x=>({...x,startDay:s.day+1}))],champion:null,connSmythe:null};
 return true;
}
function playoffFixture(x,round){
 let n=x.games.length,home=[0,1,4,6].includes(n)?x.a:x.b;
 return {id:'po-'+(round+1)+'-'+x.a+'-'+n,day:x.startDay+n*2,league:'PRO',home,away:home===x.a?x.b:x.a,round:round+1,playoff:true,playoffManaged:true,played:false};
}
function playoffSchedule(s){
 if(!s.playoffs)return [];
 const results=new Map(s.results.filter(g=>g.playoff).map(g=>[g.id,g]));
 return s.playoffs.rounds.flatMap((r,i)=>r.flatMap(x=>[
  ...x.games.map(g=>({...g,...results.get(g.id),played:true,playoff:true,round:i+1})),
  ...(s.playoffs.version===2&&!x.winner?[playoffFixture(x,i)]:[])
 ])).sort((a,b)=>a.day-b.day||a.id.localeCompare(b.id));
}
// Read-only series diagnostics. Unknown archive data is not treated as zero.
function playoffSeriesReport(s,series,year=s.year){
 if(!series||!series.a||!series.b)return null;
 const results=year===s.year?s.results:s.seasonArchives?.[year]?.results||[],ids=new Set((series.games||[]).map(g=>g.id)),games=results.filter(g=>g.playoff&&ids.has(g.id)&&[g.home,g.away].includes(series.a)&&[g.home,g.away].includes(series.b));
 const out={games:games.length,teams:{}};
 for(const tid of [series.a,series.b]){
  const r={goals:0,against:0,sf:0,sa:0,shotGames:0,goalieSA:0,goalieGA:0,goalieGames:0,ppGoals:0,ppOpps:0,pkAllowed:0,pkOpps:0,specialGames:0,goalies:{}};
  for(const g of games){
   const home=g.home===tid,goals=home?g.hg:g.ag,against=home?g.ag:g.hg,sf=home?g.shotsH:g.shotsA,sa=home?g.shotsA:g.shotsH;
   r.goals+=goals;r.against+=against;
   if(Number.isFinite(sf)&&Number.isFinite(sa)){r.sf+=sf;r.sa+=sa;r.shotGames++;}
   const lines=(g.box?.[tid]||[]).filter(p=>p.pos==='G'&&Number.isFinite(p.sa)&&Number.isFinite(p.ga));
   if(lines.length){
    r.goalieGames++;for(const x of lines){r.goalieSA+=x.sa;r.goalieGA+=x.ga;const q=r.goalies[x.id||'emergency']??={id:x.id||null,gp:0,sa:0,ga:0};q.gp++;q.sa+=x.sa;q.ga+=x.ga;}
   }
   let sp=g.specialTeams?.[tid];if(sp&&[sp.goals,sp.opps,sp.allowed,sp.against].every(Number.isFinite)){r.specialGames++;r.ppGoals+=sp.goals;r.ppOpps+=sp.opps;r.pkAllowed+=sp.allowed;r.pkOpps+=sp.against;}
  }
  r.shotShare=r.shotGames===games.length&&r.sf+r.sa?r.sf/(r.sf+r.sa):null;
  r.shooting=r.shotGames===games.length&&r.sf?r.goals/r.sf:null;
  r.savePct=r.goalieGames===games.length&&r.goalieSA?1-r.goalieGA/r.goalieSA:null;
  r.pp=r.specialGames===games.length&&r.ppOpps?r.ppGoals/r.ppOpps:null;
  r.pk=r.specialGames===games.length&&r.pkOpps?1-r.pkAllowed/r.pkOpps:null;
  out.teams[tid]=r;
 }
 return out;
}
function playoffNextGame(s,tid=s.club){return playoffSchedule(s).find(g=>!g.played&&(!tid||g.home===tid||g.away===tid))||null;}
function playoffMvp(s,tid){
 let list=Object.values(s.players).filter(p=>p.playoffClubStats?.[tid]?.gp).map(p=>{
  let st=p.playoffClubStats[tid],sv=st.sa?1-st.ga/st.sa:0,score=p.pos==='G'?st.w*1.25+Math.max(0,st.sa*.10-st.ga)*.78+st.so*.65:st.pts+st.g*.22+st.gp*.10;
  return {playerId:p.id,name:p.name,team:tid,pos:p.pos,gp:st.gp,g:st.g,a:st.a,pts:st.pts,w:st.w,sv:p.pos==='G'?sv:null,score};
 }).sort((a,b)=>b.score-a.score||a.playerId.localeCompare(b.playerId));
 return list[0]||null;
}
function finishPlayoffs(s){
 const br=s.playoffs,final=br.rounds[3][0];br.champion=final.winner;br.connSmythe=playoffMvp(s,br.champion);
 const rs=rsMap(s),participants=Object.values(s.players).filter(p=>p.playoffClubStats?.[br.champion]?.gp).map(p=>p.id);
 s.history.push({year:s.year,playoffStandings:s.leagues.PRO.teams.map(id=>({id,record:s.teams[id].playoffRecord||null})),champion:br.champion,playoffRounds:br.rounds.map(r=>r.map(x=>({a:x.a,b:x.b,winner:x.winner,wa:x.wa,wb:x.wb}))),championPlayerIds:[...new Set([...(rs[br.champion]||[]).map(p=>p.id),...participants])],connSmythe:br.connSmythe,standings:standings(s).map(t=>({id:t.id,record:{...t.record}}))});
 s.day=Math.max(s.day,260);s.phase='draft-ready';finalizeDraftLottery(s);expireDraftRights(s,s.year+1);
 let t=s.teams[br.champion];event(s,'champion','Stanley Cup awarded',t.city+' '+t.name+' have won the Stanley Cup.'+(br.connSmythe?' '+br.connSmythe.name+' wins the modeled Conn Smythe Trophy.':'')+' The next major event is the entry draft.',null,'WORLD','alert');
}
function advancePlayoffDay(s,checkRoster=true){
 if(!startPlayoffs(s))return false;
 const br=s.playoffs,round=br.rounds.length-1,current=br.rounds[round],tomorrow=s.day+1,fixtures=current.filter(x=>!x.winner).map(x=>[x,playoffFixture(x,round)]).filter(([,g])=>g.day===tomorrow);
 resolveWaivers(s,tomorrow);
 if(checkRoster&&fixtures.some(([,g])=>g.home===s.club||g.away===s.club)&&rosterStatus(s,s.club).issues.length){s.advanceBlock=rosterStatus(s,s.club).issues.join(' ');return false;}
 delete s.advanceBlock;s.day=tomorrow;
 for(let p of Object.values(s.players)){if(p.retired)continue;if(p.injury>0){p.injury--;ensureDevelopment(s,p).injuryDays++;}p.fatigue=Math.max(0,(p.fatigue||0)-3);}
 const rs=rsMap(s);
 for(let [x,fixture] of fixtures){
  const g=recordGame(s,fixture,rs,true),winner=g.homeWin?g.home:g.away;
  if(winner===x.a)x.wa++;else x.wb++;
  x.games.push({id:g.id,day:g.day,home:g.home,away:g.away,hg:g.hg,ag:g.ag,ot:g.ot});
  if(x.wa===4||x.wb===4)x.winner=winner;
 }
 if(current.every(x=>x.winner)){
  if(round===3)finishPlayoffs(s);
  else{
   const ranks=new Map(standings(s).map((t,i)=>[t.id,i]));
   br.rounds.push(Array.from({length:current.length/2},(_,i)=>{
    let ids=[current[i*2].winner,current[i*2+1].winner].sort((a,b)=>ranks.get(a)-ranks.get(b));
    return {a:ids[0],b:ids[1],wa:0,wb:0,winner:null,games:[],startDay:s.day+2};
   }));
  }
 }
 return true;
}
function advancePlayoffs(s,mode='day',stopDecision=true,days=1){
 if(!startPlayoffs(s))return 0;
 if(stopDecision&&pendingLineInjuries(s).length)return 0;
 const round=s.playoffs.rounds.length,target=mode==='game'?(playoffNextGame(s)||playoffNextGame(s,null))?.day:mode==='day'?s.day+Math.max(1,days):Infinity;
 let count=0;
 while(s.phase==='playoffs'&&count<100){
  if(!advancePlayoffDay(s,stopDecision))break;
  count++;
  if(stopDecision&&pendingLineInjuries(s).length)break;
  if(!stopDecision)for(const e of pendingLineInjuries(s))resolveEvent(s,e.id,'Auto-resolve');
  if(s.day>=target||mode==='round'&&s.playoffs.rounds.length!==round)break;
 }
 return count;
}
function simulatePlayoffs(s){if(s.phase!=='playoffs')return false;advancePlayoffs(s,'all',false);return s.phase==='draft-ready';}
function draftRank(s,p){return Scouting.publicScore(s,p);}
function scout(s,pid,region='auto'){return Scouting.scout(s,pid,region);}
// Pick identities never change. A claim reserves the exact existing assets;
// the physical pick is moved only after the condition is resolved.
function pickIdFromEvidence(id){return typeof id==='string'?id.replace(/-R(\d+)$/,'-$1'):id;}
function findPick(s,id){for(let tid of s.leagues.PRO.teams){let p=s.teams[tid].picks.find(x=>x.id===id);if(p)return {p,tid};}return null;}
function conditionalPickReserved(s,id){return (s.pickClaims||[]).some(c=>c.status==='pending'&&c.reserved.includes(id));}
function transferPick(s,id,tid,reason,claimId=null){
 let x=findPick(s,id);if(!x||s.teams[tid]?.league!=='PRO')return false;
 if(x.tid!==tid){s.teams[x.tid].picks=s.teams[x.tid].picks.filter(q=>q.id!==id);s.teams[tid].picks.push(x.p);recordTransaction(s,'conditional-pick-transfer',null,x.tid,tid,{pickId:id,claimId,reason});}return true;
}
function initializePickClaims(s,audit=null){
 if(s.pickSchema===1)return;
 s.pickClaims??=[];s.pickSource={mode:'legacy simulated inventory',asOf:null,imported:0,conditions:0,unresolved:[]};
 if(audit){
  s.pickSource={mode:'corroborated evidence + modeled originals where unknown',asOf:audit.asOf,imported:0,conditions:0,unresolved:[]};
  // Some evidence covers 2027–29; do not invent ownership for unverified rows.
  for(let row of audit.rows||[]){if(row.status!=='corroborated_reported_owner')continue;let id=pickIdFromEvidence(row.pick_id),dest='PRO-'+row.corroborated_reported_owner;if(findPick(s,id)&&s.teams[dest]?.league==='PRO'){if(transferPick(s,id,dest,'Corroborated starting inventory'))s.pickSource.imported++;}}
  for(let g of audit.conditionalGroups||[]){
   let reserved=g.affectedPicks.map(pickIdFromEvidence),available=reserved.every(id=>findPick(s,id)),overlap=reserved.some(id=>conditionalPickReserved(s,id));
   if(!available||overlap){s.pickSource.unresolved.push({id:g.id,reason:!available?'Missing starting asset':'Overlapping conditional group',summary:g.summary});continue;}
   s.pickClaims.push({id:g.id,kind:'imported',status:'pending',reserved:[...reserved],allPicks:[...reserved],creditors:g.creditors.map(x=>'PRO-'+x),rule:JSON.parse(JSON.stringify(g.rule)),summary:g.summary,sources:g.sources,sourceStatus:g.status,stage:0,decisions:[],createdSeason:s.year});s.pickSource.conditions++;
  }
 }
 s.pickSchema=1;
}
function newProtectionPlan(s,primaryId,fallbackId,topN,seller,buyer,excluded=[]){
 let a=findPick(s,primaryId),b=findPick(s,fallbackId),n=Number(topN);
 if(!a||!b||a.tid!==seller||b.tid!==seller||seller===buyer||a.p.round!==1||b.p.round!==1||a.p.origin!==b.p.origin||b.p.year!==a.p.year+1||!Number.isInteger(n)||n<1||n>16||a.p.year<=s.year||(['draft-choice','draft'].includes(s.phase)||s.phase==='draft-ready'&&s.draftLottery?.year===s.year+1)&&a.p.year===s.year+1||pickReserved(s,primaryId)||pickReserved(s,fallbackId)||excluded.includes(fallbackId))return {ok:false,reason:'Protection requires two unreserved consecutive firsts from the same original club; the rollover pick cannot also be selected.'};
 let rank=standings(s).findIndex(t=>t.id===a.p.origin),prob=clamp(.07+(rank/31)*.65+(n-5)*.037,.03,.94);
 let expected=round(pickValue(s,a.p,buyer)*(1-prob)+pickValue(s,b.p,buyer)*prob*.9,1);
 return {ok:true,seller,buyer,primary:primaryId,fallback:fallbackId,topN:n,prob,expected};
}
function registerProtectedPick(s,plan){
 let c={id:'protection-'+s.year+'-'+(s.nextTransaction||0)+'-'+plan.primary,kind:'trade',status:'pending',reserved:[plan.primary,plan.fallback],allPicks:[plan.primary,plan.fallback],creditors:[plan.buyer],rule:{trigger:'draft_position',pick:plan.primary,protectedThrough:plan.topN,recipient:plan.buyer,deferTo:plan.fallback,unprotectedFallback:true,retainer:plan.seller},summary:plan.primary+' top '+plan.topN+' protected; if protected '+plan.fallback+' goes to '+s.teams[plan.buyer].abbr+' unprotected.',stage:0,decisions:[],createdSeason:s.year};
 s.pickClaims??=[];s.pickClaims.push(c);recordTransaction(s,'conditional-pick-pledged',null,plan.seller,plan.buyer,{claimId:c.id,primary:plan.primary,fallback:plan.fallback,topN:plan.topN});return c;
}
function clubId(s,x){return s.teams[x]?.league==='PRO'?x:'PRO-'+x;}
function draftPosition(s,id){return s.draftLottery?.positions?.[pickIdFromEvidence(id)]??null;}
function nameMatch(s,name){let a=Object.values(s.players).filter(p=>p.name.toLowerCase()===String(name).toLowerCase());return a.length===1?a[0]:null;}
function claimParticipation(s,c,kind){
 let r=c.rule,p=nameMatch(s,r.player),tid=clubId(s,r.team);
 if(!p||!s.teams[tid])return {met:false,estimated:true,reason:'Player/team identity not uniquely available; lower compensation modeled'};
 if(kind==='playoffs'){
  for(let y of r.seasons||[]){let h=s.history.find(z=>z.year===y),gp=h?.playoffStandings?.find(x=>x.id===tid)?.record?.gp||0;
   let reached=!!h&&(s.year===y?s.playoffs?.rounds?.[2]?.some(x=>x.a===tid||x.b===tid):h.playoffRounds?.[2]?.some(x=>x.a===tid||x.b===tid));
   let st=s.year===y?p.playoffClubStats?.[tid]:p.history?.find(x=>x.year===y)?.playoffClubStats?.[tid];
   if(reached&&gp>0&&(st?.gp||0)/gp>=r.minimumPlayoffShare)return {met:true,reason:'Conference final participation met'};
  }return {met:false,reason:'Conference final/participation condition not met in modeled seasons'};
 }
 let start=Math.round((Date.parse(r.startDate+'T00:00:00Z')-Date.UTC(s.year,9,1))/DAY_MS),games=s.results.filter(x=>x.league==='PRO'&&!x.playoff&&x.day>=start&&(x.home===tid||x.away===tid)),played=games.filter(g=>(g.box?.[tid]||[]).some(row=>row.id===p.id||row.playerId===p.id)).length;
 let qualified=!!s.playoffs?.rounds?.[0]?.some(x=>x.a===tid||x.b===tid);
 return {met:qualified&&games.length>0&&played/games.length>=r.minimumRemainingSeasonShare,reason:'Modeled regular-season participation: '+played+'/'+games.length+'; playoff qualification '+qualified};
}
function resolvePickClaims(s,year,choices={}){
 s.pickDecision=null;
 for(let c of s.pickClaims||[]){
  if(c.status!=='pending')continue;let r=c.rule,first=pickIdFromEvidence(r.pick),fallback=pickIdFromEvidence(r.deferTo),position=draftPosition(s,first),protectedPick=position!=null&&position<=r.protectedThrough,owner=first?findPick(s,first)?.tid:null;
  let map={},reason='',next=[],uncertain=null;
  let convert=obj=>Object.fromEntries(Object.entries(obj||{}).filter(([id,to])=>/^[0-9]{4}-/.test(id)&&typeof to==='string').map(([id,to])=>[pickIdFromEvidence(id),clubId(s,to)]));
  const decide=(by,options,label,automatic)=>{let choice=choices[c.id]??c.decisions.find(x=>x.year===year)?.choice;if(choice&&options.includes(choice))return choice;if(by===s.club){s.pickDecision={id:c.id,label,options,default:automatic,year};return null;}return automatic;};
  if(r.trigger==='compare_final_draft_positions'){
   if(!c.reserved.every(id=>draftPosition(s,id)!=null))continue;let sorted=c.reserved.slice().sort((a,b)=>draftPosition(s,a)-draftPosition(s,b));map[sorted[0]]=clubId(s,r.earlierRecipient);map[sorted[1]]=clubId(s,r.laterRecipient);reason='Earlier/later final draft position';
  }else if(r.trigger==='team_playoff_round_and_player_participation'||r.trigger==='team_playoff_qualification_and_player_participation_since_trade'){
   if(!c.reserved.some(id=>Number(id.slice(0,4))===year))continue;let q=claimParticipation(s,c,r.trigger.startsWith('team_playoff_round')?'playoffs':'regular');map[pickIdFromEvidence(q.met?r.ifMet:r.otherwise)]=clubId(s,r.recipient);reason=q.reason;if(q.estimated)uncertain=q.reason;
  }else if(r.trigger==='multiple_draft_positions'){
   if(c.stage===0){if(position==null)continue;if(protectedPick){map=convert(r.inside);reason='Initial pick protected; subsequent allocations fixed';}
    else{map=convert(r.outside);next=c.reserved.filter(id=>!Object.keys(map).includes(id));reason='Initial pick conveyed; second protection remains';c.stage=1;}}
   else{let id=pickIdFromEvidence(r.outside.secondTrigger),pos=draftPosition(s,id);if(pos==null)continue;map=convert(pos<=r.protectedThrough?r.outside.secondInside:r.outside.secondOutside);reason='Second pick protection resolved';}
  }else if(r.trigger==='draft_position'){
   if(position==null)continue;
   if(r.inside?.choices&&protectedPick){let options=r.inside.choices.map(x=>clubId(s,x)),by=clubId(s,r.inside.choiceBy),choice=decide(by,options,'Choose which club receives '+first,options.find(id=>s.teams[id]?.div!==s.teams[by]?.div)||options[0]);if(!choice)return false;map[first]=choice;map[pickIdFromEvidence(r.inside.remainder)]=options.find(id=>id!==choice);c.decisions.push({year,choice});reason='Top-ten allocation choice';}
   else if(r.outside&&!protectedPick){map=convert(r.outside);reason='Outside protection threshold';}
   else if(r.optionalSubstitutionBy&&protectedPick){let by=clubId(s,r.optionalSubstitutionBy),sub=pickIdFromEvidence(r.substitute),options=[first,sub],choice=decide(by,options,'Choose pick conveyed to '+r.recipient,options.slice().sort((a,b)=>pickValue(s,findPick(s,a).p,by)-pickValue(s,findPick(s,b).p,by))[0]);if(!choice)return false;map[choice]=clubId(s,r.recipient);if(choice===sub)map[first]=by;c.decisions.push({year,choice});reason='Optional substitute selection';}
   else if(r.optionalDeferralBy&&protectedPick){let options=[first,fallback],by=clubId(s,r.optionalDeferralBy),choice=decide(by,options,'Choose pick conveyed to '+r.recipient,options.slice().sort((a,b)=>pickValue(s,findPick(s,a).p,by)-pickValue(s,findPick(s,b).p,by))[0]);if(!choice)return false;map[choice]=clubId(s,r.recipient);if(choice===fallback)map[first]=by;c.decisions.push({year,choice});reason='Optional deferral decision';}
   else if(protectedPick){let retain=r.retainer||owner;map[first]=retain;if(fallback){map[fallback]=clubId(s,r.recipient);reason='Protected: fallback conveyed unprotected';if(r.additionalCompensation)uncertain='Additional compensation original club unspecified; not invented.';}else{reason='Protected; fallback unknown';uncertain='Future fallback terms not verified; original protected selection retained, obligation noted for review.';}}
   else {map[first]=clubId(s,r.recipient);reason='Unprotected pick conveyed';}
  }else continue;
  // Never invent an asset or transfer an unrelated club's pick. Fail closed
  // at the draft and record unresolved partial evidence instead of double pledging.
  if(Object.keys(map).some(id=>!c.reserved.includes(id)||!findPick(s,id)||s.teams[map[id]]?.league!=='PRO')){c.status='review-required';c.reserved=[];recordTransaction(s,'conditional-pick-unresolved',null,null,null,{claimId:c.id,reason:'Missing or inconsistent evidence at resolution'});continue;}
  for(let [id,to] of Object.entries(map))transferPick(s,id,to,reason,c.id);
  c.reserved=next;c.status=next.length?'pending':uncertain?'resolved-partial':'resolved';c.resolvedYear=year;c.lastResult={map,reason,uncertain};
  recordTransaction(s,'conditional-pick-resolution',null,null,null,{claimId:c.id,map,reason,uncertain,remaining:next});
  let involved=c.creditors.includes(s.club)||c.allPicks.some(id=>id.includes('-'+s.teams[s.club].abbr+'-'));if(involved)event(s,'draft','Draft pick condition resolved',c.summary+' — '+reason+(uncertain?' ('+uncertain+')':''),null,s.club,'alert');
 }
 return true;
}
// Lottery draws are a separate, persistent event. The 16 non-playoff
// original clubs are locked at the regular-season boundary; the rest of the
// draft order is finalized once the Cup is awarded.
function draftLotteryDay(s){return regularEnd(s)+1;}
function draftLottery(s,prior=null){
 let reverse=standings(s).slice().reverse(),playoffSet=new Set(s.playoffs?.rounds?.[0]?.flatMap(x=>[x.a,x.b])||[]);
 if(playoffSet.size!==16)playoffSet=new Set([...playoffQualifiers(s,'East'),...playoffQualifiers(s,'West')].map(t=>t.id));
 if(playoffSet.size!==16)playoffSet=new Set(reverse.slice(16).map(t=>t.id));
 let bottom=reverse.filter(x=>!playoffSet.has(x.id)),upper=reverse.filter(x=>playoffSet.has(x.id)),roundReached=id=>{let n=0;for(let r of s.playoffs?.rounds||[])if(r.some(x=>x.a===id||x.b===id))n++;return n;};
 upper.sort((a,b)=>roundReached(a.id)-roundReached(b.id)||((a.id===s.playoffs?.champion?1:0)-(b.id===s.playoffs?.champion?1:0))||reverse.indexOf(a)-reverse.indexOf(b));
 let odds=[18.5,13.5,11.5,9.5,8.5,7.5,6.5,6,5,3.5,3,2.5,2,1.5,.5,.5],fixed={},winners=[],remaining=bottom.slice(),locked=prior?.year===s.year+1&&prior.first?.length===32;
 // A separate lottery RNG means opening a reveal earlier cannot alter the
 // subsequent game engine's random stream or make a reload reroll the event.
 let lotteryRng={rng:((s.seed^Math.imul(s.year+1,0x9e3779b1)^0x2483aeef)>>>0)||1};
 if(locked){winners=prior.winners;const bm=new Map(bottom.map(t=>[t.id,t]));let lockedBottom=prior.base.slice(0,16).map(id=>bm.get(id));if(lockedBottom.every(Boolean))bottom=lockedBottom;}
 else for(let draw=0;draw<2;draw++){let eligible=remaining.filter(t=>bottom.indexOf(t)<=draw||Object.entries(s.lotteryHistory||{}).filter(([y,rows])=>Number(y)>=s.year-3&&Number(y)<s.year+1&&rows.some(x=>x.team===t.id&&x.to<x.from)).length<2);let winner=weighted(lotteryRng,eligible.length?eligible:remaining,t=>odds[bottom.indexOf(t)]??.5),idx=bottom.indexOf(winner);remaining=remaining.filter(t=>t!==winner);let slot=Math.max(draw,idx-10);while(fixed[slot])slot++;fixed[slot]=winner;winners.push({team:winner.id,from:idx+1,to:slot+1});}
 let first=(locked?prior.first.slice(0,16).map(id=>s.teams[id]):Array.from({length:bottom.length},(_,i)=>fixed[i]||remaining.shift())).concat(upper),base=bottom.concat(upper),positions={};
 for(let r=1;r<=7;r++)(r===1?first:base).forEach((t,i)=>positions[(s.year+1)+'-'+t.abbr+'-'+r]=(r-1)*32+i+1);
 return {year:s.year+1,first:first.map(t=>t.id),base:base.map(t=>t.id),winners,positions,drawDay:prior?.drawDay??s.day,finalized:s.phase!=='playoffs',odds:bottom.map((t,i)=>({id:t.id,odds:odds[i]}))};
}
function storeDraftLottery(s,value){s.draftLottery=value;s.lotteryHistory??={};s.lotteryHistory[value.year]=value.winners;s.draftLotteryArchive??={};s.draftLotteryArchive[value.year]=value;return value;}
function runDraftLottery(s){
 if(!['playoffs','draft-ready'].includes(s.phase))return false;
 if(s.draftLottery?.year===s.year+1&&s.draftLottery.first?.length===32)return s.draftLottery;
 if(s.phase==='playoffs')s.day=Math.max(s.day,draftLotteryDay(s));let value=storeDraftLottery(s,draftLottery(s));event(s,'draft','Draft lottery results',value.winners.map(x=>s.teams[x.team].city+' ('+x.from+' → '+x.to+')').join('; ')+' won the lottery draws. '+(value.finalized?'The full order is available.':'Playoff clubs’ final positions will be set after the Stanley Cup Playoffs.'),null,'WORLD','alert');return value;
}
function finalizeDraftLottery(s){
 let prior=s.draftLottery?.year===s.year+1?s.draftLottery:null;
 if(!prior?.first?.length)return runDraftLottery(s);
 if(prior.finalized===true)return prior;
 return storeDraftLottery(s,draftLottery(s,prior));
}
// A single read-only ledger for the lottery, pre-draft preview, live event,
// and archived drafts. No protected ownership is invented or resolved by viewing.
function draftOrderReport(s,year=s.year+1){
 year=Number(year);let live=year===s.year+1,lottery=(live&&s.draftLottery?.year===year?s.draftLottery:s.draftLotteryArchive?.[year])||null,
 winners=lottery?.winners||s.lotteryHistory?.[year]||[],selected=(live&&s.draftLog?.length?s.draftLog:s.draftHistory?.[year])||[],byId=new Map(selected.map(x=>[x.id,x])),
 finalized=!!lottery&&(lottery.finalized!==false||!live||s.phase!=='playoffs'),actual=live&&s.draftOrder?.length?s.draftOrder:null,rows=[];
 let owners=new Map();for(let tid of s.leagues.PRO.teams)for(let pick of s.teams[tid].picks)owners.set(pick.id,{owner:tid,pick});
 const make=(x,idx)=>{let done=byId.get(x.id),owner=done?.owner||owners.get(x.id)?.owner||x.owner||null,movement=x.round===1&&lottery?.base?.includes(x.origin)?lottery.base.indexOf(x.origin)+1-x.overall:null;
 return {...x,owner,player:done?.player||x.player||null,movement,status:done||x.player?'selected':actual&&s.phase==='draft'&&live&&idx===s.draftIndex?'on-clock':owners.has(x.id)&&pickReserved(s,x.id)?'conditional':owner?'upcoming':'unavailable'};};
 if(actual)rows=actual.map(make);
 else if(!live||selected.length){rows=selected.map(make);}
 else if(lottery?.positions){for(const [id,overall] of Object.entries(lottery.positions)){let round=Math.floor((overall-1)/32)+1;if(!finalized&&(round!==1||overall>16))continue;let origin=round===1?lottery.first?.[overall-1]:lottery.base?.[(overall-1)%32];if(!origin)continue;rows.push(make({id,overall,round,origin,owner:owners.get(id)?.owner},-1));}}
 rows.sort((a,b)=>a.overall-b.overall);return {year,lottery,winners,finalized:finalized||!!actual||(!live&&selected.length>0),rows,selected:selected.length,live:live&&s.phase==='draft'};
}
function finishDraftOpening(s){
 let lottery=s.draftLottery,order=[];for(let r=1;r<=7;r++)for(let tid of r===1?lottery.first:lottery.base){let origin=s.teams[tid],id=(s.year+1)+'-'+origin.abbr+'-'+r,x=findPick(s,id);if(x)order.push({id,owner:x.tid,origin:origin.id,round:r,overall:lottery.positions[id]});}
 s.draftOrder=order;s.draftIndex=0;s.phase='draft';s.day=dayOf(s,6,25);s.lotteryHistory??={};s.lotteryHistory[s.year+1]=lottery.winners;event(s,'draft','Entry draft opens',lottery.winners.map(x=>s.teams[x.team].city+' ('+x.from+' → '+x.to+')').join('; ')+' won lottery draws. Conditional pick claims resolved.',null,'WORLD','alert');return true;
}
function choosePickCondition(s,id,choice){
 let d=s.pickDecision;if(s.phase!=='draft-choice'||!d||id!==d.id||!d.options.includes(choice))return false;
 if(resolvePickClaims(s,s.year+1,{[id]:choice}))return finishDraftOpening(s);return true;
}

function startDraft(s){if(s.phase!=='draft-ready')return false;initializePickClaims(s);finalizeDraftLottery(s);if(!resolvePickClaims(s,s.year+1)){s.phase='draft-choice';return true;}return finishDraftOpening(s);}

function draftAvailable(s){return s.draftClass.map(id=>s.players[id]).filter(p=>Scouting.eligible(s,p)&&p.draftYear===s.year+1).sort((a,b)=>draftRank(s,b)-draftRank(s,a)||a.id.localeCompare(b.id));}
function selectDraft(s,pid){if(s.phase!=='draft')return false;syncDraftOwners(s);let pickItem=s.draftOrder[s.draftIndex],p=s.players[pid];if(!pickItem||!Scouting.eligible(s,p)||p.draftYear!==s.year+1||!s.draftClass.includes(pid)||!s.teams[pickItem.owner]?.picks.some(x=>x.id===pickItem.id))return false;p.rights=pickItem.owner;p.drafted={year:s.year+1,age:ageAt(s,p,s.year+1),round:pickItem.round,overall:pickItem.overall,team:pickItem.owner};rightsInfo(s,p);p.events.push({year:s.year,day:s.day,text:`Drafted ${pickItem.overall} overall by ${s.teams[pickItem.owner].abbr}`});let t=s.teams[pickItem.owner];t.picks=t.picks.filter(x=>x.id!==pickItem.id);s.draftLog.push({...pickItem,player:p.id});s.draftIndex++;if(s.draftIndex>=s.draftOrder.length){finishDraft(s);}return true;}
function autoDraft(s,stopAtUser=true,limit=Infinity){let n=0;while(s.phase==='draft'&&n<limit){syncDraftOwners(s);let item=s.draftOrder[s.draftIndex];if(!item){finishDraft(s);break;}if(stopAtUser&&item.owner===s.club)break;let available=draftAvailable(s);if(!available.length){finishDraft(s);break;}let need=teamNeeds(s,item.owner),pipeline={F:0,D:0,G:0};if(item.owner!==s.club)for(let p of Object.values(s.players))if(!p.retired&&p.rights===item.owner&&p.age<=23&&p.team!==item.owner)pipeline[groupOf(p)]++;let score=p=>Scouting.cpuScore(s,p,item.owner)+(item.owner===s.club?(p.pos===need?2:0):cpuDraftFit(s,item.owner,p,pipeline)+(p.pos===need?.35:0));let choice=available.slice(0,12).sort((a,b)=>score(b)-score(a))[0];if(!selectDraft(s,choice.id))break;n++;}return n;}
function finishDraft(s){s.draftHistory??={};s.draftHistory[s.year+1]=s.draftLog.map(x=>({...x}));s.phase='resign';s.day=Math.round((Date.UTC(s.year+1,5,26)-Date.UTC(s.year,9,1))/DAY_MS);prepareOffseason(s);}
// Prospect lifecycle: new-draft rights follow the 2026 CBA window; imported
// rights lacking verified deadlines receive a transparent migration grace.
function prospectRights(s,p){return !!(p&&!p.retired&&p.rights&&s.teams[p.rights]?.league==='PRO'&&!underContract(s,p)&&!['RFA','UFA'].includes(p.freeStatus));}
function ageAt(s,p,year){let birth=p.birthDate||p.birthdate||p.dob;if(typeof birth==='string'&&/^\d{4}-\d{2}-\d{2}/.test(birth)){let n=Number(birth.slice(0,4));return year-n-(birth.slice(5,10)>'09-15'?1:0);}return p.age+year-contractSeason(s);}
function signingAge(s,p){return ageAt(s,p,contractSeason(s));}
function elcQuote(s,p){
 if(!p||p.retired||underContract(s,p)||p.firstNhlContract||p.everNhlContract||p.lastContractHit>=.775||p.preSimNhlGp>0||p.freeStatus==='RFA'||(p.history||[]).some(h=>historyLeagueStats(s,h,'PRO').gp>0))return null;
 let age=signingAge(s,p);if(age<18||age>24)return null;
 return {age,years:age<=21?3:age<=23?2:1,min:leagueMinimum(s),max:round(leagueMinimum(s)+.175,3),hit:round(leagueMinimum(s)+.175,3),minorSalary:.085};
}
function contractAsk(s,p){return elcQuote(s,p)?.hit??Math.max(leagueMinimum(s),marketAsk(p,s));}
function loanEligible(s,p){let l=s.leagues[s.teams[p?.team]?.league];return !!(elcQuote(s,p)&&p.rights&&l&&(l.level==='Junior'&&p.age<=20||l.level==='Overseas'));}
function ahlEligible(s,p){let t=s.teams[p?.team];return !(['OHL','WHL','QMJHL','QMJ'].includes(t?.league)&&signingAge(s,p)<20);}
function marketEligible(s,p){return !!(p&&!p.retired&&!underContract(s,p)&&p.freeStatus&&(!p.team||p.freeStatus==='UFA'&&!p.rights));}
function refreshMarket(s){s.freeAgents=Object.values(s.players).filter(p=>marketEligible(s,p)).map(p=>p.id);}
function rightsInfo(s,p){
 if(!prospectRights(s,p))return null;
 if(p.rightsWindow)return p.rightsWindow;
 let year=Number(p.drafted?.year),age=Number(p.drafted?.age),current=contractSeason(s);
 if(!Number.isFinite(age)&&Number.isFinite(year))age=ageAt(s,p,year);
 let verified=Number.isInteger(year)&&year>=2026&&Number.isInteger(age)&&age>=18&&age<=21;
 let deadline=verified?year+(age===18?4:3):Math.max(current+1,Number.isFinite(year)?year+4:current+1);
 // Never immediately forfeit an asset solely because an old save lacked a deadline.
 let estimated=!verified||deadline<current; if(estimated)deadline=Math.max(deadline,current+1);
 return p.rightsWindow={year:deadline,month:6,day:1,draftAge:Number.isFinite(age)?age:null,estimated,source:estimated?'Imported/legacy estimate with grace':'2026+ draft window'};
}
function collegeInfo(s,p){
 if(s.leagues[s.teams[p.team]?.league]?.level!=='College')return null;
 if(!p.collegeEligibility){let prior=(p.history||[]).filter(h=>s.leagues[s.teams[h.team]?.league]?.level==='College'&&(h.stats?.gp||0)>0).length;let used=Math.min(3,Math.max(prior,Math.max(0,p.age-19)));p.collegeEligibility={used,entry:contractSeason(s)-used,estimated:prior!==used||!!p.real};}
 return p.collegeEligibility;
}
function developmentEligibility(s,p){let l=s.leagues[s.teams[p?.team]?.league];if(l?.level==='College'){let c=collegeInfo(s,p);return 'College · '+Math.max(0,4-c.used)+' seasons left'+(c.estimated?' (est.)':'');}if(l?.level==='Junior')return 'Junior · through age 20';if(l?.level==='Overseas')return 'Overseas · open age';return p.team?'Professional':'No assignment';}
function lifecycleMigration(s){
 if(s.prospectSchema===1)return s;
 for(let p of Object.values(s.players)){if(underContract(s,p))p.everNhlContract=true;if(prospectRights(s,p)){rightsInfo(s,p);if(!p.team&&!p.freeStatus)p.freeStatus='RIGHTS';}collegeInfo(s,p);}
 s.prospectSchema=1;refreshMarket(s);return s;
}
function rightsDeadlineLabel(s,p){let r=rightsInfo(s,p);if(!r)return '—';let enrolled=s.leagues[s.teams[p.team]?.league]?.level==='College';return (r.month===7?'Jul ':'Jun ')+r.day+', '+r.year+(r.estimated?' (est.)':'')+(enrolled?' · college hold':'');}
function expireDraftRights(s,year,month=6,day=26){
 for(let p of Object.values(s.players)){let r=rightsInfo(s,p);if(!r||Date.UTC(r.year,r.month-1,r.day)>Date.UTC(year,month-1,day))continue;
 if(s.leagues[s.teams[p.team]?.league]?.level==='College'){r.collegeHold=true;continue;}
 if(r.collegeHold&&r.month===6){r.year=year;r.month=7;r.day=26;continue;}
 let owner=p.rights;p.rights=null;p.freeStatus='UFA';p.qualifying=false;delete p.draftYear;p.rightsWindow={...r,expired:true};recordTransaction(s,'draft-rights-expired',p,owner,null,{deadline:r.year+'-'+r.month+'-'+r.day,estimated:r.estimated});if(owner===s.club)event(s,'rights','Draft rights expired',p.name+' is now eligible for free agency.',p.id,owner,'alert');
 }refreshMarket(s);
}
function prospectWarnings(s){if(s.day!==dayOf(s,3,1))return;for(let p of Object.values(s.players)){let r=rightsInfo(s,p);if(p.rights===s.club&&r?.year===s.year+1)event(s,'rights','Prospect signing deadline',p.name+' — '+rightsDeadlineLabel(s,p)+'. Check his development assignment before deciding whether to sign.',p.id,s.club,'alert');}}
function moveDevelopment(s,p,tid,reason){let former=p.team;p.team=tid;p.contract={hit:0,years:0};if(tid){if(p.freeStatus!=='UFA')delete p.freeStatus;}else if(p.rights)p.freeStatus='RIGHTS';else p.freeStatus='UFA';if(tid&&s.leagues[s.teams[tid].league].level==='College')p.collegeEligibility={used:0,entry:contractSeason(s),estimated:false};recordTransaction(s,'development-assignment',p,former,tid,{owner:p.rights,reason});}
function developmentPathways(s){
 let year=contractSeason(s),rs=rsMap(s),teams=Object.values(s.teams).filter(t=>['College','Junior','Overseas'].includes(s.leagues[t.league].level));
 const host=(p,level)=>teams.filter(t=>s.leagues[t.league].level===level&&(rs[t.id]||[]).length<25&&groupCount(rs[t.id]||[],groupOf(p))<(groupOf(p)==='G'?3:groupOf(p)==='D'?8:15)).sort((a,b)=>(rs[a.id]||[]).length-(rs[b.id]||[]).length||a.id.localeCompare(b.id))[0];
 const assign=(p,level,why)=>{let t=host(p,level);if(!t)return false;moveDevelopment(s,p,t.id,why);(rs[t.id]??=[]).push(p);return true;};
 // College seasons and junior age eligibility are assessed independently of rights ownership.
 for(let p of Object.values(s.players)){if(p.retired||underContract(s,p)||!p.team)continue;let t=s.teams[p.team],l=s.leagues[t?.league];if(!l)continue;
 let graduate=false;if(l.level==='College'){let c=collegeInfo(s,p);c.used++;graduate=c.used>=4||year>=c.entry+5;}else if(l.level==='Junior')graduate=p.age>20;
 if(!graduate)continue;rs[t.id]=(rs[t.id]||[]).filter(q=>q!==p);let wasCollege=l.level==='College';moveDevelopment(s,p,null,wasCollege?'College eligibility exhausted':'Junior graduation');
 if(wasCollege&&p.rightsWindow?.collegeHold){p.rightsWindow.year=year;p.rightsWindow.month=7;p.rightsWindow.day=26;}
 if(!wasCollege&&p.age<=21&&!p.collegeEligibility&&p.pot>=77&&Number(p.id.slice(1))%3!==0&&assign(p,'College','Junior to college pathway'))continue;
 if(p.ovr<76&&p.age<=25)assign(p,'Overseas','Continued professional development');
 }
 // Limited places in active leagues: give high-upside, unsigned youth priority.
 let candidates=Object.values(s.players).filter(p=>prospectRights(s,p)&&!p.team&&p.age<=24).sort((a,b)=>b.pot-a.pot||b.ovr-a.ovr);
 for(let p of candidates){if(p.ovr>=79)continue;if(p.age<=19&&assign(p,'Junior','Unsigned prospect placed in junior'))continue;if(p.age<=22&&!p.collegeEligibility&&assign(p,'College','Unsigned prospect placed in college'))continue;assign(p,'Overseas','Unsigned prospect placed overseas');}
 refreshMarket(s);
}
function slideElc(s,p,oldAge){
 let c=p.contract;if(!c?.elc||oldAge>19||c.startAge>19||c.slides>=20-c.startAge)return false;
 let birth=p.birthDate||p.birthdate||p.dob;if(c.startAge===19&&typeof birth==='string'&&birth.slice(5,10)>'09-15'&&Number(birth.slice(0,4))+20===c.firstSeason)return false;
 let gp=statsForLeague(s,p,'PRO').gp+(p.playoffStats?.gp||0);if(gp>=10)return false;
 c.slides=(c.slides||0)+1;recordTransaction(s,'elc-slide',p,p.rights,p.rights,{years:c.years,slides:c.slides,nhlGames:gp});return true;
}

// New salary demands follow the published cap environment; guaranteed AAVs are
// never indexed retroactively. Use the latest published cap if a scenario has
// not yet announced its next-year figure. Values are in 2026 cap-share dollars.
function marketIndex(s){if(!s)return 1;let year=contractSeason(s),known=(s.capHistory||[]).filter(x=>x.year<=year&&Number.isFinite(x.cap)&&x.cap>0).sort((a,b)=>b.year-a.year)[0];return Math.max(.5,(known?.cap??s.salaryCap??CAP)/CAP);}
// An unsigned UFA's asking price is not a guaranteed contract. Limited
// market concessions accumulate only after the first two weeks of July.
// Stars have stronger leverage; aging veterans accept shorter/lower deals.
// Never discount signed extensions, protected RFAs, or entry-level contracts.
const ufaSupplyCache=new WeakMap();
function ufaMarketDays(s){return s.phase==='free-agency'?s.day-dayOf(s,7,1):s.phase==='regular'&&s.year>2026?92+s.day:0;}
function ufaMarketSupply(s,group){
 // Count high-end unrestricted supply relative to modeled NHL lineup jobs.
 // Cache only for the current market list/day; no persisted or random state.
 let list=s.freeAgents||[],key=s.year+':'+s.day+':'+s.phase,cached=ufaSupplyCache.get(s);
 if(!cached||cached.list!==list||cached.key!==key||cached.length!==list.length){
  let counts={F:0,D:0,G:0};for(let id of list){let q=s.players[id];if(q&&!q.retired&&!q.team&&!q.rights&&q.freeStatus==='UFA'&&q.ovr>=85)counts[groupOf(q)]++;}
  cached={list,key,length:list.length,counts};ufaSupplyCache.set(s,cached);
 }
 return cached.counts[group]/Math.max(1,(s.leagues.PRO.teams.length||32)*ROSTER_GROUPS[group]);
}
function ufaMarketDiscount(s,p){
 if(!s||p.freeStatus!=='UFA'||p.team||p.rights||underContract(s,p))return 0;
 let days=ufaMarketDays(s);if(days<=14)return 0;
 let max=p.ovr>=90?.08:p.age>=32?.18:p.pos==='G'&&p.ovr<88?.16:.13;
 // Narrow positions are not priced as if every club needed another starter.
 // Extra concession applies only when the unrestricted positional market is
 // genuinely crowded; superstar demand remains much less elastic.
 let pressure=p.ovr>=85&&p.ovr<90?clamp((ufaMarketSupply(s,groupOf(p))-.035)/.10,0,1)*.10:0;
 let late=0;
 // Additional concession is a post-opening, elapsed-market response.
 // A surplus of near-starters competes for one primary job per club.
 // Long-unsigned players have more willingness to take a prove-it deal.
 if(p.ovr<90&&days>90){
  let months=clamp((days-90)/90,0,1),age=p.age>=30?1:p.age>=27?.7:.4;
  let crowd=p.pos==='G'?clamp((ufaMarketSupply(s,'G')-.065)/.18,0,1):clamp((ufaMarketSupply(s,groupOf(p))-.045)/.18,0,1);
  let elapsed=Math.max(0,contractSeason(s)-(p.unsignedSince??contractSeason(s)));
  late=age*(.10*crowd*months+.05*Math.min(2,elapsed));
 }
 return Math.min(p.ovr>=90?.08:.42,(max+pressure)*clamp((days-14)/72,0,1)+late);
}
// Opening valuation is a cap-share estimate, not a guarantee. OVR remains
// the primary signal; veteran runway, demonstrated NHL role and RFA leverage
// are bounded modifiers, never a second overall-rating or development system.
function salaryRoleFactor(s,p){
 if(!s||p.ovr<76)return 1;
 // Use one recent NHL sample, not junior/AHL points or a partial injury season.
 // Current offseason stats may duplicate the archived season; use either, not both.
 let st=statsForLeague(s,p,'PRO');
 if(st.gp<25){let h=(p.history||[]).slice(-2).reverse().find(h=>h.year>=s.year-1&&h.year<=s.year&&historyLeagueStats(s,h,'PRO').gp>=25);if(h)st=historyLeagueStats(s,h,'PRO');}
 if(st.gp<25)return 1;
 if(p.pos==='G'){
  if(!(st.sa>=500)||!Number.isFinite(st.ga)||!Number.isFinite(st.toi))return 1;
  let sv=1-st.ga/st.sa,minutes=st.toi/st.gp;
  return 1+clamp((sv-.905)*2,-.045,.045)+clamp((minutes-50)/200,-.035,.025);
 }
 let toi=st.toi/st.gp,ppg=st.pts/st.gp;
 if(!Number.isFinite(toi)||toi<5||toi>35||!Number.isFinite(ppg))return 1;
 let expected=p.pos==='D'?clamp(18+(p.ovr-80)*.35,14,24):clamp(15+(p.ovr-80)*.45,10,22);
 let points=p.pos==='D'?clamp(.24+(p.ovr-80)*.035,.12,.85):clamp(.36+(p.ovr-80)*.052,.15,1.25);
 // Defensive defensemen aren't paid solely for points; ice time provides
 // evidence of trusted role even without high offensive production.
 return 1+clamp((toi-expected)*.012,-.065,.065)+clamp((ppg-points)*(p.pos==='D'?.07:.12),-.04,.045);
}
function marketAsk(p,s=null){
 let base=clamp(.8+Math.pow(Math.max(0,p.ovr-68)/22,2.3)*10.8+(p.age<26?.4:0),.8,15),index=marketIndex(s);
 let slope=p.ovr>=90?.022:p.pos==='G'?.033:.048,age=clamp(1-Math.max(0,p.age-30)*slope,.65,1);
 let rfa=p.freeStatus==='RFA',leverage=rfa?(p.ovr>=90?.97:.91):1;
 // A bad relationship is relevant to the incumbent, not a universal premium
 // every other NHL club must pay. Keep a modest own-club friction premium.
 let incumbent=!s||!!(p.rights||p.team),relationship=incumbent?(p.request?1.04:1)*(p.trust<50?1.025:1):1;
 let crowd=s&&p.freeStatus==='UFA'&&!p.team&&!p.rights&&p.ovr>=85&&p.ovr<90?clamp((ufaMarketSupply(s,groupOf(p))-.055)/.15,0,1)*.07:0;
 return round(Math.min(20.8*index,base*index*age*leverage*relationship*salaryRoleFactor(s,p))*(1-crowd)*(1-ufaMarketDiscount(s,p)),2);
}
// Default list quote is an opening-market AAV. Term affects the agent's
// target and acceptable range; all signing paths use the same floor.
function contractTermQuote(s,p,years=3){
 let ask=contractAsk(s,p),elc=elcQuote(s,p),min=leagueMinimum(s,underContract(s,p)?s.year+1:undefined);
 if(elc)return {target:elc.hit,floor:elc.min};
 let term=clamp(Number.isFinite(years)?years:3,1,8),rfa=p.freeStatus==='RFA',star=p.ovr>=90;
 let modifier=p.age>=32?1-clamp((term-2)*.018,0,.075):rfa&&p.age<=26?(term<=2?.97:1+clamp((term-4)*.01,0,.04)):1;
 let target=Math.max(min,round(ask*modifier,3)),ratio=star?.93:rfa?.90:p.age>=32?.88:.91;
 return {target,floor:Math.max(min,Math.ceil(target*ratio*1000-1e-7)/1000)};
}
function contractMaximum(s,p){return round((underContract(s,p)?projectedCeiling(s,s.year+1):s.salaryCap)*.20,3);}
function signingTeam(s,p){return organization(s,p);}
function qualifyingQuote(s,p){
 let known=Number.isFinite(p.lastBaseSalary)&&p.lastBaseSalary>0,base=known?p.lastBaseSalary:p.lastContractHit||leagueMinimum(s,contractSeason(s)-1),aav=p.lastContractHit||base;
 let amount=base<=1.25?base*1.1:base<1.75?Math.min(1.75,base*1.05):base;
 amount=round(Math.max(leagueMinimum(s),Math.min(amount,aav*1.2)),3);
 let games=(p.history||[]).slice(-3).map(h=>historyLeagueStats(s,h,'PRO').gp||0),oneWay=games.reduce((n,x)=>n+x,0)>=180&&games.at(-1)>=60&&!p.lastWaiverClearance;
 return {amount,years:1,type:oneWay?'one-way':'two-way',minorSalary:oneWay?amount:Math.max(.085,p.lastMinorSalary||.085),estimated:!known||!oneWay,source:known?'prior-season base salary':'modeled from prior AAV'};
}
function pendingOfferSheet(s,pid){return (s.offerSheets||[]).find(x=>x.playerId===pid&&x.status==='pending');}
function pendingArbitration(s,pid){return (s.arbitrations||[]).find(x=>x.playerId===pid&&['filed','award-due'].includes(x.status));}
function pickReserved(s,id){return conditionalPickReserved(s,id)||(s.offerSheets||[]).some(x=>x.status==='pending'&&x.picks.includes(id));}
function offerReservation(s,tid,exclude=null){let list=(s.offerSheets||[]).filter(x=>x.status==='pending'&&x.bidder===tid&&x.id!==exclude);return {cap:list.reduce((n,x)=>n+x.hit,0),count:list.length};}
function capacityReservation(s,tid,exclude=null){let r=offerReservation(s,tid,exclude);for(let a of s.arbitrations||[])if(a.team===tid&&a.id!==exclude&&['filed','award-due'].includes(a.status)){r.cap+=a.award;r.count++;}return r;}
function acceptQualifying(s,pid,tid=s.players[pid]?.rights,force=false){
 let p=s.players[pid],q=p?.qualifyingOffer;if(!p||p.rights!==tid||p.freeStatus!=='RFA'||!p.qualifying||!q||q.season!==contractSeason(s)||q.status!=='open'||pendingOfferSheet(s,pid)||pendingArbitration(s,pid)||s.phase!=='free-agency'||s.day<dayOf(s,7,1)||s.day>dayOf(s,7,15))return {ok:false,reason:'No open qualifying offer.'};
 if(!force&&q.amount<contractTermQuote(s,p,1).floor)return {ok:false,reason:'The player is seeking a better contract.'};
 let reserve=capacityReservation(s,tid),assignment=p.ovr>=75?'NHL':'AHL';
 if(contractCount(s,tid)+reserve.count>=50||cap(s,tid)+reserve.cap+(assignment==='NHL'?q.amount:Math.max(0,q.amount-buriedLimit(s)))>s.salaryCap*(tid===s.club&&!reserve.count?1.1:1)+.001)return {ok:false,reason:'Club lacks room for accepted qualifying offer.'};
 if(tid!==s.club&&!cpuFit(s,cpuRosterPlan(s,tid),p,q.amount,assignment))return {ok:false,reason:'CPU position or cap reserve is insufficient.'};
 installContract(s,p,tid,q.amount,1,assignment,{type:q.type,minorSalary:q.minorSalary});recordTransaction(s,'qualifying-offer-accepted',p,tid,tid,{hit:q.amount});if(tid===s.club)event(s,'rfa','Qualifying offer accepted',p.name+' accepted a one-year deal at $'+q.amount.toFixed(3)+'M.',p.id,tid,'alert');return {ok:true,reason:'Qualifying offer accepted.'};
}
function arbitrationEligibility(s,p){let age=p.firstNhlContract?.age??Math.max(18,Math.min(24,p.age-3)),required=age<=20?4:age===21?3:age<=23?2:1;
 let seasons=(p.history||[]).filter(h=>{let n=historyLeagueStats(s,h,'PRO').gp||0,a=historyLeagueStats(s,h,'DEV').gp||0;return h.age<20?n>=10:n+a>=10;}).length;
 // Pre-simulation NHL career service is estimated by GP and signing history.
 if(p.preSimNhlGp>0)seasons+=Math.min(Math.max(0,s.year-(p.firstNhlContract?.season??s.year)),Math.floor(p.preSimNhlGp/40));
 return {eligible:p.freeStatus==='RFA'&&!!p.qualifying&&seasons>=required&&!pendingOfferSheet(s,p.id)&&!pendingArbitration(s,p.id),seasons,required,estimated:!p.firstNhlContract||p.preSimNhlGp>0};
}
function fileArbitration(s,pid,tid=s.club,side='club'){
 let p=s.players[pid],elig=p&&arbitrationEligibility(s,p);
 if(!elig?.eligible||p.rights!==tid||s.phase!=='free-agency'||s.day>dayOf(s,7,side==='player'?5:6))return {ok:false,reason:'Player or filing date is not eligible.'};
 let ask=contractAsk(s,p),clubOffer=Math.max(leagueMinimum(s),p.qualifyingOffer?.amount||p.lastContractHit||leagueMinimum(s)),award=round(Math.max(leagueMinimum(s),clubOffer*.35+ask*.65),3);
 let row={id:'arb-'+s.year+'-'+pid,playerId:pid,team:tid,side,season:contractSeason(s),day:s.day,dueDay:dayOf(s,7,20),clubOffer,ask,award,status:'filed'};
 s.arbitrations??=[];s.arbitrations.push(row);recordTransaction(s,'arbitration-filed',p,tid,tid,{side,award,dueDay:row.dueDay});if(tid===s.club)event(s,'rfa','Salary arbitration filed',p.name+' has a modeled July 20 hearing. The sides may negotiate before the award.',pid,tid,'alert');return {ok:true,reason:'Arbitration filed. Hearing July 20.',case:row};
}
function resolveArbitration(s,id,through=s.day){
 let a=(s.arbitrations||[]).find(x=>x.id===id&&['filed','award-due'].includes(x.status));if(!a||through<a.dueDay)return {ok:false,reason:'Hearing has not occurred.'};let p=s.players[a.playerId];if(!p||p.retired||p.rights!==a.team||underContract(s,p)){a.status='settled';return {ok:true,reason:'Case settled.'};}
 let reserve=capacityReservation(s,a.team,a.id),assignment=p.ovr>=76?'NHL':'AHL',charge=assignment==='NHL'?a.award:Math.max(0,a.award-buriedLimit(s));
 if(contractCount(s,a.team)+reserve.count>=50||cap(s,a.team)+reserve.cap+charge>s.salaryCap*(a.team===s.club&&!reserve.count?1.1:1)+.001||a.team!==s.club&&assignment==='NHL'&&roster(s,a.team).length>=23){
  if(a.status!=='award-due'&&a.team===s.club)event(s,'rfa','Arbitration award requires roster space',p.name+' has a binding $'+a.award.toFixed(3)+'M one-year award. Free sufficient cap and contract capacity in Contracts.',p.id,a.team,'alert');a.status='award-due';return {ok:false,reason:'Binding award requires cap/roster room.'};
 }
 installContract(s,p,a.team,a.award,1,assignment);a.status='awarded';a.resolvedDay=through;recordTransaction(s,'arbitration-award',p,a.team,a.team,{hit:a.award});if(a.team===s.club)event(s,'rfa','Arbitration award',p.name+' signed a one-year $'+a.award.toFixed(3)+'M contract.',p.id,a.team,'alert');return {ok:true,reason:'Award registered.'};
}
function processRfaMarket(s,through=s.day){
 if(s.phase!=='free-agency')return;
 if(through===dayOf(s,7,1)||through===dayOf(s,7,3)||through===dayOf(s,7,5))for(let p of s.freeAgents.map(id=>s.players[id])){
  if(p?.freeStatus!=='RFA'||!p.qualifying||!p.rights||p.team||pendingOfferSheet(s,p.id)||pendingArbitration(s,p.id))continue;
  let q=p.qualifyingOffer;if(q?.status==='open'&&q.season===contractSeason(s)&&q.amount>=contractTermQuote(s,p,1).floor)acceptQualifying(s,p.id,p.rights);
  if(through===dayOf(s,7,5)&&!p.team&&p.rights===s.club&&p.ovr>=78&&arbitrationEligibility(s,p).eligible&&q?.amount<contractAsk(s,p)*.83)fileArbitration(s,p.id,p.rights,'player');
 }
 if(through===dayOf(s,7,6))for(let tid of s.leagues.PRO.teams){if(tid===s.club)continue;let plan=cpuRosterPlan(s,tid),p=s.freeAgents.map(id=>s.players[id]).filter(p=>p?.rights===tid&&p.ovr>=77&&arbitrationEligibility(s,p).eligible).sort((a,b)=>b.ovr-a.ovr)[0];if(p){let award=round(Math.max(leagueMinimum(s),(p.qualifyingOffer?.amount||p.lastContractHit||leagueMinimum(s))*.35+contractAsk(s,p)*.65),3);if(cpuFit(s,plan,p,award)&&cpuStrategicFit(s,plan,p,award))fileArbitration(s,p.id,tid);}}
 if(through>=dayOf(s,7,16))for(let p of s.freeAgents.map(id=>s.players[id]))if(p?.qualifyingOffer?.status==='open'){p.qualifyingOffer.status='expired';recordTransaction(s,'qualifying-offer-expired',p,p.rights,p.rights);}
 for(let a of s.arbitrations||[])if(['filed','award-due'].includes(a.status)&&a.dueDay<=through)resolveArbitration(s,a.id,through);
}

function expireContract(s,p,owner){
 if(owner)p.everNhlContract=true;let previous=p.contract?.hit||0,base=p.contract?.baseSalaryUsdBySeason?.[s.year],minor=p.contract?.minorSalary,simulated=p.contract?.source==='simulated contract negotiation',restricted=!!owner&&restrictedEligible(s,p);putOnMarket(s,p,restricted?'RFA':'UFA',owner);p.lastContractHit=previous;p.lastBaseSalary=Number.isFinite(base)?base/1e6:simulated?previous:null;p.lastMinorSalary=minor;recordTransaction(s,'contract-expired',p,owner,null,{status:p.freeStatus,previousHit:previous});
}
function qualify(s,pid,tid=s.club){
 let p=s.players[pid];if(s.phase!=='resign'||p?.freeStatus!=='RFA'||p.rights!==tid||p.team||p.retired||p.qualifying)return false;
 p.qualifying=true;p.qualifyingOffer={...qualifyingQuote(s,p),season:contractSeason(s),status:'open'};
 recordTransaction(s,'rfa-qualified',p,tid,tid,{hit:p.qualifyingOffer.amount,estimated:p.qualifyingOffer.estimated});return true;
}
function contractCheck(s,p,tid,hit,years,allowOther=false,assignment='NHL'){
 let t=s.teams[tid];if(!p||t?.league!=='PRO'||p.retired||!Number.isFinite(hit)||!Number.isInteger(years)||years<1||years>8||hit<leagueMinimum(s)-.0001)return {ok:false,reason:'Invalid contract terms.'};
 if(!['regular','resign','free-agency','offseason'].includes(s.phase))return {ok:false,reason:'Contracts cannot be negotiated in this phase.'};
 if(hit>contractMaximum(s,p)+.0001)return {ok:false,reason:'Annual cap hit exceeds the modeled 20% individual salary maximum.'};
 if(pendingOfferSheet(s,p.id))return {ok:false,reason:'Player has an unresolved offer sheet.'};if(pendingArbitration(s,p.id)?.status==='award-due')return {ok:false,reason:'Binding arbitration award must be registered.'};if(pendingWaiver(s,p.id))return {ok:false,reason:'Player is on waivers.'};if(p.contract?.signedExtension)return {ok:false,reason:'Player already has a signed extension.'};
 let owner=signingTeam(s,p),signed=underContract(s,p);
 if(signed&&owner!==tid)return {ok:false,reason:'Player is under contract with another club.'};
 if(!allowOther&&owner&&owner!==tid)return {ok:false,reason:'Another organization holds the player’s rights.'};
 if(!signed&&prospectRights(s,p)&&signingAge(s,p)<18)return {ok:false,reason:'Prospect is not yet eligible to sign an NHL contract.'};
 if(!signed&&p.team&&!owner&&!marketEligible(s,p))return {ok:false,reason:'Unowned prospect must be drafted or become a free agent first.'};
 if(!signed&&!p.team&&!p.freeStatus&&!prospectRights(s,p))return {ok:false,reason:'Player is not available to sign.'};
 if(!signed&&s.phase==='resign'&&owner!==tid)return {ok:false,reason:'Open free agency has not begun.'};
 if(!signed&&rfaLocked(s,p))return {ok:false,reason:'December 1 RFA signing deadline passed; player cannot sign for this season.'};
 let reserved=capacityReservation(s,tid,pendingArbitration(s,p.id)?.id);if(!signed&&assignment==='NHL'&&!phaseOffseason(s)&&(tid!==s.club||reserved.count>0)&&roster(s,tid).length+reserved.count>=23)return {ok:false,reason:'CPU active roster is full.'};
 if(!signed&&contractCount(s,tid)+reserved.count>=50)return {ok:false,reason:t.city+' '+t.name+' has '+contractCount(s,tid)+'/50 signed contracts; free a contract slot first.'};
 if(!signed&&assignment==='AHL'&&!ahlEligible(s,p))return {ok:false,reason:'Under-20 CHL prospect: choose NHL or junior loan.'};if(!signed&&assignment==='LOAN'&&!loanEligible(s,p))return {ok:false,reason:'Only eligible junior or overseas ELC loans are supported; college players lose amateur eligibility when signed.'};
 if(!signed&&cap(s,tid)+reserved.cap+(assignment==='NHL'?hit:assignment==='LOAN'?0:Math.max(0,hit-buriedLimit(s)))>s.salaryCap*(tid===s.club&&phaseOffseason(s)&&!reserved.count?1.10:1)+.001)return {ok:false,reason:'Not enough salary cap space (including buried and retained salary and buyouts).'};
 if(signed&&hit<leagueMinimum(s,s.year+1)-.0001)return {ok:false,reason:'Extension is below next season’s minimum salary.'};
 if(signed&&(p.contract.years!==1||s.phase!=='regular'))return {ok:false,reason:'Only final-year contracts may be extended during the season.'};
 // Extension is charged next season; current cap unchanged. Projection shown separately in future cap ledger.
 let quote=elcQuote(s,p);if(quote){if(years!==quote.years||hit>quote.max+.0001)return {ok:false,reason:'Entry-level contract: '+quote.years+' years, maximum $'+quote.max.toFixed(3)+'M.'};return {ok:true};}let offer=contractTermQuote(s,p,years);if(hit+1e-7<offer.floor)return {ok:false,reason:'Agent rejected the offer. Target AAV for '+years+' year'+(years===1?'':'s')+' is $'+offer.target.toFixed(2)+'M.'};return {ok:true};
}
function installContract(s,p,tid,hit,years,assignment='NHL',terms={}){
 let quote=elcQuote(s,p),oldTeam=p.team;p.team=assignment==='LOAN'?oldTeam:assignment==='AHL'?s.teams[tid].affiliate:tid;p.rights=tid;if(quote)terms={type:'two-way',minorSalary:quote.minorSalary};p.contract={hit:round(hit,3),years,type:terms.type==='two-way'?'two-way':'one-way',minorSalary:terms.type==='two-way'?terms.minorSalary:round(hit,3),startAge:p.age,firstSeason:contractSeason(s),source:'simulated contract negotiation'};if(quote){p.contract.elc=true;p.contract.startAge=quote.age;p.contract.slides=0;p.contract.nhlLoan=assignment==='LOAN';if(['OHL','WHL','QMJ'].includes(s.teams[oldTeam]?.league))p.contract.juniorLoanClub=oldTeam;p.contract.capHitUsdBySeason=Object.fromEntries(Array.from({length:years+2},(_,i)=>[contractSeason(s)+i,Math.round(Math.max(hit,leagueMinimum(s,contractSeason(s)+i))*1e6)]));}p.everNhlContract=true;delete p.rightsWindow;delete p.draftYear;if(!p.firstNhlContract&&!(p.history||[]).some(h=>['PRO','DEV'].includes(s.teams[h.team]?.league))&&!(p.preSimNhlGp>0))p.firstNhlContract={season:contractSeason(s),age:p.age};clearUnsigned(p);p.morale=clamp(p.morale+6,0,100);p.trust=clamp(p.trust+4,0,100);s.freeAgents=s.freeAgents.filter(x=>x!==p.id);
 recordTransaction(s,'contract-signed',p,oldTeam,p.team,{owner:tid,hit:p.contract.hit,years});
}
function signPlayer(s,pid,tid,hit,years,assignment='NHL',terms={}){
 let p=s.players[pid];hit=Number(hit);years=Number(years);if(!['NHL','AHL','LOAN'].includes(assignment))return {ok:false,reason:'Invalid assignment.'};if(terms.type==='two-way'&&(!Number.isFinite(terms.minorSalary)||terms.minorSalary<.06||terms.minorSalary>hit))return {ok:false,reason:'Modeled minor salary must be at least $60k and no higher than NHL salary.'};let check=contractCheck(s,p,tid,hit,years,false,assignment);if(!check.ok)return check;
 if(underContract(s,p)){p.contract.signedExtension={aavUsd:Math.round(hit*1e6),startSeason:s.year+1,lastSeason:s.year+years,source:'simulated contract negotiation',type:terms.type==='two-way'?'two-way':'one-way',minorSalary:terms.type==='two-way'?terms.minorSalary:hit,startAge:p.age};recordTransaction(s,'extension-signed',p,tid,tid,{hit,years});return {ok:true,reason:'Extension signed for next season.'};}
 let arb=pendingArbitration(s,p.id);installContract(s,p,tid,hit,years,assignment,terms);if(arb){arb.status='settled';arb.resolvedDay=s.day;recordTransaction(s,'arbitration-settled',p,tid,tid,{hit,years});}return {ok:true,reason:'Contract accepted; assigned to '+assignment+'.'};
}
// Simplified cap-indexed offer-sheet compensation; original picks only.
function compensation(s,hit){let v=hit*(104/s.salaryCap);return v<1.5?[]:v<3.2?[3]:v<4.8?[2]:v<6.5?[1,3]:v<8.8?[1,2,3]:v<11.5?[1,1,2,3]:[1,1,1,1];}
function compensationPicks(s,tid,hit){let t=s.teams[tid],picks=[],start=s.year+(s.phase==='regular'?1:2);for(let r of compensation(s,hit)){let p=t.picks.filter(p=>p.origin===tid&&p.round===r&&p.year>=start&&!picks.includes(p)&&!pickReserved(s,p.id)).sort((a,b)=>a.year-b.year)[0];if(!p)return null;picks.push(p);}return picks;}
// Offer sheets bind the bidder and encumber the exact original picks until
// the prior club decides or the seven-day window closes.
function offerSheet(s,pid,tid,hit,years){
 let p=s.players[pid],owner=p?.rights;hit=Number(hit);years=Number(years);
 if(!['free-agency','regular'].includes(s.phase)||!p||p.team||p.freeStatus!=='RFA'||!p.qualifying||rfaLocked(s,p)||!owner||owner===tid||pendingArbitration(s,pid)||pendingOfferSheet(s,pid))return {ok:false,reason:'Offer sheets require an available qualified RFA owned by another club.'};
 if(s.phase==='regular'&&s.day+7>signingDeadline(s))return {ok:false,reason:'Not enough time before the RFA signing deadline.'};
 let check=contractCheck(s,p,tid,hit,years,true);if(!check.ok)return check;
 let reserve=capacityReservation(s,tid);if(contractCount(s,tid)+reserve.count>=50||cap(s,tid)+reserve.cap+hit>s.salaryCap+.001)return {ok:false,reason:'Reserve a contract slot and regular-season cap room for this binding offer.'};
 if(!phaseOffseason(s)&&roster(s,tid).length+reserve.count>=23)return {ok:false,reason:'No active roster slot for a binding offer.'};
 let picks=compensationPicks(s,tid,hit);if(!picks)return {ok:false,reason:'Required original compensation picks are unavailable.'};
 s.offerSheets??=[];let x={id:'sheet-'+s.year+'-'+pid+'-'+s.nextTransaction,playerId:pid,owner,bidder:tid,year:s.year,day:s.day,dueDay:s.day+7,hit,years,picks:picks.map(q=>q.id),status:'pending'};s.offerSheets.push(x);
 recordTransaction(s,'offer-sheet-submitted',p,tid,owner,{hit,years,picks:x.picks,dueDay:x.dueDay});
 if(owner===s.club)event(s,'offer-sheet','Offer sheet received',s.teams[tid].city+' offered '+p.name+' $'+hit.toFixed(2)+'M for '+years+' years. Respond in Contracts within seven days.',p.id,owner,'alert');
 return {ok:true,pending:true,id:x.id,reason:'Offer submitted. Rights and compensation picks are locked for up to seven days.'};
}
function sheetCanMatch(s,x){
 let p=s.players[x.playerId],r=capacityReservation(s,x.owner),t=s.teams[x.owner];
 return !!(p&&t&&contractCount(s,x.owner)+r.count<50&&cap(s,x.owner)+r.cap+x.hit<=s.salaryCap+.001&&(x.owner===s.club?(phaseOffseason(s)||roster(s,x.owner).length+r.count<23):cpuFit(s,cpuRosterPlan(s,x.owner),p,x.hit)));
}
function resolveOfferSheet(s,id,decision,through=s.day){
 let x=(s.offerSheets||[]).find(y=>y.id===id&&y.status==='pending');if(!x)return {ok:false,reason:'Offer sheet is not pending.'};
 if(decision==='match'&&(through>x.dueDay||!sheetCanMatch(s,x)))return {ok:false,reason:'Matching deadline passed or matching club lacks cap, roster or contract room.'};
 if(!['match','decline'].includes(decision))return {ok:false,reason:'Choose match or decline.'};
 let p=s.players[x.playerId],dest=decision==='match'?x.owner:x.bidder,picks=x.picks.map(id=>s.teams[x.bidder].picks.find(q=>q.id===id));
 if(!p||p.retired||p.rights!==x.owner||p.team||picks.some(q=>!q))return {ok:false,reason:'Reserved player/picks failed integrity check.'};
 let r=capacityReservation(s,dest,x.id);if(contractCount(s,dest)+r.count>=50||cap(s,dest)+r.cap+x.hit>s.salaryCap+.001||!phaseOffseason(s)&&roster(s,dest).length+r.count>=23)return {ok:false,reason:'Reserved contract no longer fits. Free capacity before resolving.'};
 if(decision==='decline')for(let q of picks){s.teams[x.bidder].picks=s.teams[x.bidder].picks.filter(v=>v.id!==q.id);s.teams[x.owner].picks.push(q);recordTransaction(s,'offer-sheet-compensation',null,x.bidder,x.owner,{pickId:q.id});}
 installContract(s,p,dest,x.hit,x.years);x.status=decision==='match'?'matched':'declined';x.resolvedDay=through;recordTransaction(s,'offer-sheet-'+x.status,p,x.owner,dest,{hit:x.hit,years:x.years});
 event(s,'offer-sheet',decision==='match'?'Offer sheet matched':'Offer sheet accepted',p.name+' signed with '+s.teams[dest].city+(decision==='match'?'; no picks transferred.':'; '+picks.length+' compensation picks transferred.'),p.id,x.owner===s.club?x.owner:x.bidder===s.club?x.bidder:'WORLD','alert');
 return {ok:true,matched:decision==='match',reason:decision==='match'?'Matched. Compensation picks released.':'Declined. Player and compensation transferred.'};
}
function processOfferSheets(s,through=s.day){
 for(let x of s.offerSheets||[])if(x.status==='pending'){
  if(x.owner===s.club&&through<x.dueDay)continue;
  if(x.owner!==s.club&&through<x.day+2)continue;
  let p=s.players[x.playerId],t=s.teams[x.owner],match=x.owner!==s.club&&through<=x.dueDay&&sheetCanMatch(s,x)&&(p.ovr>=84||t.window==='Contender'||p.age<24&&p.pot>=89);
  resolveOfferSheet(s,x.id,match?'match':'decline',through);
 }
}
function cpuOfferSheetReview(s){
 if(s.phase!=='free-agency'||![dayOf(s,7,8),dayOf(s,7,22)].includes(s.day))return 0;
 let list=s.freeAgents.map(id=>s.players[id]).filter(p=>p?.freeStatus==='RFA'&&p.qualifying&&p.rights&&p.ovr>=82&&!pendingOfferSheet(s,p.id)&&!pendingArbitration(s,p.id)).sort((a,b)=>b.ovr-a.ovr);
 for(let p of list.slice(0,10)){
  for(let tid of s.leagues.PRO.teams){if(tid===s.club||tid===p.rights||s.teams[tid].window==='Rebuilding')continue;let years=cpuTerm(s,p,tid),hit=round(contractTermQuote(s,p,years).target*1.02,3),plan=cpuRosterPlan(s,tid);
   if(groupCount(plan.active,groupOf(p))>=ROSTER_GROUPS[groupOf(p)]||!cpuFit(s,plan,p,hit)||!cpuStrategicFit(s,plan,p,hit)||!compensationPicks(s,tid,hit))continue;
   if(offerSheet(s,p.id,tid,hit,years).ok)return 1;
  }
 }return 0;
}

// Preserve player histories while pruning inactive market clutter. Only
// count complete simulated seasons with no team, NHL rights or game appearances;
// never infer prior inactivity from a missing imported statistic.
function trackInactiveCareer(s,p){
 let played=(p.stats?.gp||0)>0||Object.values(p.leagueStats||{}).some(st=>(st.gp||0)>0);
 if(p.team||p.rights||underContract(s,p)||played){delete p.inactiveSeasons;return false;}
 p.inactiveSeasons=(p.inactiveSeasons||0)+1;
 return p.age>=24&&p.inactiveSeasons>=3&&p.ovr<78||p.age>=28&&p.inactiveSeasons>=4&&p.ovr<82;
}
// Retirement is an individualized annual decision. Never erase an unexpired
 // guarantee or agreed extension to improve the talent histogram.
function retirementRisk(s,p){
 if(p.retired||p.age<30||p.contract?.years>1||p.contract?.signedExtension||p.contract?.nhlLoan&&p.contract?.years>1)return 0;
 const d=ensureDevelopment(s,p),g=p.pos==='G',dpos=p.pos==='D',base=g?37:dpos?36:35;
 let age=p.age-base,assigned=!!p.team,nhl=!!s.teams[p.team]&&s.teams[p.team].league==='PRO';
 let games=p.stats?.gp||0,quality=clamp((p.ovr-78)/15,-.65,1.4);
 let risk=.075+age*.085-quality*.105+(games<15?.085:0)+(!assigned?.14:0)+(!nhl?.04:0);
 risk+=(1-d.longevity)*.15;
 if(age<0)risk*=Math.max(0,1+age*.27);
 if(p.transcendent&&p.ovr>=87)risk*=.44;
 if(p.age>=43)risk=Math.max(risk,.60+(p.age-43)*.10);
 return clamp(risk,0,1);
}
function prepareOffseason(s){if(s.offseasonPrepared===s.year)return;s.offseasonPrepared=s.year;lifecycleMigration(s);refreshMarket(s);cpuReviewStrategies(s,{annual:true});let context=developmentContext(s);for(let p of Object.values(s.players)){if(p.retired)continue;ensureDevelopment(s,p);p.history.push({year:s.year,team:p.team,ovr:p.ovr,age:p.age,stats:{...p.stats},...(p.playoffStats?{playoffStats:{...p.playoffStats}}:{}),...(p.clubStats?{clubStats:JSON.parse(JSON.stringify(p.clubStats))}:{}),...(p.playoffClubStats?{playoffClubStats:JSON.parse(JSON.stringify(p.playoffClubStats))}:{}),...(p.leagueStats?{leagueStats:JSON.parse(JSON.stringify(p.leagueStats))}:{})});let oldAge=p.age;advanceDevelopment(s,p,context);p.fatigue=0;p.injury=0;if(!p.rights&&p.draftYear===s.year+1&&p.age<=20)p.draftYear++;if(!p.team&&p.freeStatus==='RFA'&&!restrictedEligible(s,p)){let owner=p.rights;putOnMarket(s,p,'UFA',owner);recordTransaction(s,'rfa-eligibility-ended',p,owner,null);}
 if(!p.team&&p.freeStatus==='RFA'){delete p.signingLockedSeason;if(p.qualifyingOffer?.status==='open')p.qualifyingOffer.status='expired';}
 if(!p.team&&p.rights&&!p.freeStatus){putOnMarket(s,p,'RIGHTS',p.rights);}let t=s.teams[p.team],inactive=trackInactiveCareer(s,p);if(inactive||mix(s.seed^Math.imul(s.year+1,0x7ebc19),p.id)<retirementRisk(s,p)){recordTransaction(s,'retired',p,organization(s,p),null,{reason:inactive?'Extended inactive career':'Age-related retirement'});p.retirementReason=inactive?'Extended inactive career':'Age-related retirement';p.retirementSeason=s.year;p.retired=true;p.team=null;p.rights=null;clearUnsigned(p);p.contract={hit:0,years:0};continue;}if(t&&(t.league==='PRO'||t.league==='DEV'||p.contract?.nhlLoan)){let loan=p.contract.nhlLoan,owner=loan?p.rights:t.parent||t.id;if(!slideElc(s,p,oldAge))p.contract.years--;let ext=p.contract.signedExtension;if(p.contract.years<=0&&ext&&ext.startSeason===s.year+1){p.contract={hit:(ext.capHitUsdBySeason?.[ext.startSeason]??ext.aavUsd)/1e6,years:ext.lastSeason-ext.startSeason+1,source:ext.source==='simulated contract negotiation'?'simulated-extension':'official-announcement',type:ext.type||'unknown',minorSalary:ext.minorSalary,firstSeason:s.year+1,startAge:ext.startAge??p.age};if(ext.capHitUsdBySeason)p.contract.capHitUsdBySeason={...ext.capHitUsdBySeason};}else if(p.contract.years<=0){expireContract(s,p,p.contract.scope==='AHL-only'?null:owner);}else if(Number.isFinite(p.contract.capHitUsdBySeason?.[s.year+1])){p.contract.hit=p.contract.capHitUsdBySeason[s.year+1]/1e6;}}}
 for(let p of Object.values(s.players))if(p.contract?.nhlLoan&&underContract(s,p)){let l=s.leagues[s.teams[p.team]?.league];if(l?.level==='Junior'&&p.age>=20||l?.level==='Overseas'&&p.rights!==s.club&&p.ovr>=77){let former=p.team;p.team=s.teams[p.rights].affiliate;p.contract.nhlLoan=false;recordTransaction(s,'loan-return',p,former,p.team,{owner:p.rights});}}
 developmentPathways(s);expireDraftRights(s,s.year+1);refreshMarket(s);
 let lastYear=Math.max(s.year,...s.leagues.PRO.teams.flatMap(id=>s.teams[id].picks.map(p=>p.year)));for(let year=lastYear+1;year<=s.year+5;year++)for(let tid of s.leagues.PRO.teams){let t=s.teams[tid];for(let r=1;r<=7;r++)t.picks.push({id:year+'-'+t.abbr+'-'+r,year,round:r,origin:t.id});}let old=s.salaryCap;s.salaryCap=s.year===2026?113.5:round(old*(1+rand(s,.03,.055)),1);s.capHistory.push({year:s.year+1,cap:s.salaryCap});event(s,'cap','Salary cap set for next season',`The league announced an increase from $${old.toFixed(1)}M to $${s.salaryCap.toFixed(1)}M. Exclusive re-signing is now open; unrestricted free agency begins July 1.`,null,'WORLD','alert');}
// The CPU plans positional minimums before spending on depth. Its own offers use the
// regular-season ceiling, not the 10% offseason cushion available to the human.
function missingRosterSlots(players){return Object.entries(ROSTER_GROUPS).reduce((n,[g,k])=>n+Math.max(0,k-groupCount(players,g)),0);}
function cpuRosterPlan(s,tid){let reserve=capacityReservation(s,tid);return {tid,active:roster(s,tid),payroll:cap(s,tid)+reserve.cap,contracts:contractCount(s,tid)+reserve.count,reservedActive:reserve.count};}
function cpuFit(s,plan,p,hit,assignment='NHL',recalling=false){
 let active=assignment==='NHL'?[...plan.active,p]:plan.active,missing=missingRosterSlots(active),charge=assignment==='NHL'?(recalling?Math.min(ownerHit(p),buriedLimit(s)):hit):assignment==='LOAN'?0:Math.max(0,hit-buriedLimit(s));
 if(active.length+missing+(plan.reservedActive||0)>23)return false;
 // Existing affiliate contracts can fill holes without a new contract slot. New
 // depth signings must nevertheless leave room for any as-yet-unfilled slot.
 if(!recalling&&(plan.contracts>=50||plan.contracts+1+missing>50))return false;
 return plan.payroll+charge+missing*leagueMinimum(s)<=s.salaryCap+.001;
}
// Evaluate a discretionary purchase against the team's planning target. The
// legal fit is still checked separately. Protected commitments (QO, awarded
// arbitration, offer-sheet escrow), recalls and the human GM do not use this
// preference. Cheap required depth, and a strongly projected young core, get
// a controlled exception rather than creating illegal/empty NHL lineups.
function cpuRoleUpgrade(plan,p){
 let g=groupOf(p),depth=plan.active.filter(q=>q.id!==p.id&&groupOf(q)===g&&Number.isFinite(q.ovr)).map(q=>q.ovr).sort((a,b)=>b-a);
 let role={F:6,D:4,G:1}[g],cut=Math.max(plan.upgradeFrom?.ovr??0,depth[role-1]??74);
 return {group:g,cut,gain:p.ovr-cut,starter:depth[0]??70};
}
function cpuImpactFlex(s,plan,p,hit){
 // Ordinary soft reserve exception, expanded only for a genuine late,
 // affordable top-line/pair or starting goalie opportunity.
 if(p.freeStatus!=='UFA'||p.team||p.rights||p.ovr<85||ufaMarketDays(s)<=14)return 0;
 let {group:g,gain,starter}=cpuRoleUpgrade(plan,p);
 if(gain<2)return 0;
 if(g==='G'&&p.ovr<starter+2&&hit>s.salaryCap*.0375)return 0;
 let window=s.teams[plan.tid].window;
 if(window==='Rebuilding')return p.age<=26?Math.min(.04,gain*.006):p.age<=29?Math.min(.022,gain*.004):0;
 let age=p.age>=33?.54:p.age>=30?.78:1;
 let normal=Math.min(window==='Contender'?.04:.055,(.012+gain*.009)*age);
 if(ufaMarketDays(s)<=45||p.age<27||cpuTerm(s,p,plan.tid)>2)return normal;
 // Each additional point of actual role improvement justifies more reserve;
 // a small gain and an expensive offer cannot consume the whole balance.
 let term=cpuTerm(s,p,plan.tid),relative=hit/s.salaryCap;
 let value=gain/(Math.max(.025,relative)*100);
 if(gain<3&&relative>.05||value<.35)return normal;
 let ceiling=window==='Contender'?.997:clamp(.956+gain*.006+Math.max(0,.065-relative)*.24-(term===2?.008:0),.956,.993);
 return Math.max(normal,ceiling-cpuPayrollTarget(s,plan.tid).share);
}
function cpuStrategicFit(s,plan,p,hit,assignment='NHL',upgrade=false){
 if(plan.tid===s.club)return true;
 let active=assignment==='NHL'?[...plan.active,p]:plan.active,
  missing=missingRosterSlots(active),before=plan.payroll+missingRosterSlots(plan.active)*leagueMinimum(s),
  charge=assignment==='NHL'?hit:assignment==='LOAN'?0:Math.max(0,hit-buriedLimit(s)),
  after=plan.payroll+charge+missing*leagueMinimum(s);
 if(after<=before+.001)return true;
 let required=assignment==='NHL'&&!upgrade&&groupCount(plan.active,groupOf(p))<ROSTER_GROUPS[groupOf(p)];
 if(required&&(hit<=leagueMinimum(s)*1.35+.001||elcQuote(s,p)))return true;
 let pref=cpuPayrollTarget(s,plan.tid),flex=Math.max(cpuCoreFlex(s,plan.tid,p),assignment==='NHL'?cpuImpactFlex(s,plan,p,hit):0),allow=Math.min(s.salaryCap,pref.target+s.salaryCap*flex);
 if(after>allow+.001)return false;
 // If the extra late-market reserve supports a two-season commitment,
 // the already guaranteed next-season ledger must leave room as well.
 if(assignment==='NHL'&&p.freeStatus==='UFA'&&!p.team&&!p.rights&&p.age>=27&&ufaMarketDays(s)>45&&cpuTerm(s,p,plan.tid)===2&&after>pref.target+s.salaryCap*.04){
  let future=capForecast(s,plan.tid,2)[1];
  if(future.roomAfterMinimum-hit<future.ceiling*.015)return false;
 }
 return true;
}
function cpuSign(s,plan,p,hit,years,assignment='NHL',upgrade=false){
 let q=elcQuote(s,p);if(q){hit=q.hit;years=q.years;}
 if(!cpuFit(s,plan,p,hit,assignment)||!cpuStrategicFit(s,plan,p,hit,assignment,upgrade))return false;
 let terms=assignment==='AHL'?{type:'two-way',minorSalary:.15}:{};
 let old=assignment==='NHL'?hit:assignment==='LOAN'?0:Math.max(0,hit-buriedLimit(s));
 if(!signPlayer(s,p.id,plan.tid,hit,years,assignment,terms).ok)return false;
 plan.contracts++;plan.payroll+=old;if(assignment==='NHL'){plan.active.push(p);if(plan.tid!==s.club)p.rosterMove={season:contractSeason(s),day:s.day,type:'signing'};}return true;
}
// The same agent acceptance floor is used for the human GM. Late-market
// CPU negotiations seek a small additional discount without privileged terms.
function cpuMarketOffer(s,p,years=null){let ask=years==null?contractAsk(s,p):contractTermQuote(s,p,years).target;return p.freeStatus==='UFA'&&!p.team&&!p.rights&&!elcQuote(s,p)&&ufaMarketDays(s)>14?Math.max(leagueMinimum(s),Math.ceil(ask*.945*1000)/1000):ask;}
// CPU roster-building preferences: acquisition priorities, not player or
// team performance modifiers. Identity uses the franchise save seed, so
// importing a save or viewing a report does not consume simulation RNG.
const CONSTRUCTION_STYLES={
 balanced:{name:'Balanced roster',description:'Distributes resources across scoring, defense, depth and goaltending.'},
 stars:{name:'Star-led',description:'Prioritizes genuine top-line, top-pair and starting goaltender upgrades.'},
 structure:{name:'Two-way structure',description:'Values defensive specialists, faceoff skill and complementary scoring.'},
 development:{name:'Homegrown development',description:'Favors young NHL-ready assets and a sustainable succession pipeline.'},
 value:{name:'Contract efficiency',description:'Favors useful roles at affordable cap hits and avoids redundant spending.'}
};
function constructionStyle(s,tid){
 let keys=Object.keys(CONSTRUCTION_STYLES),index=teamHash(String(s.seed)+':roster:'+tid)%keys.length;
 return keys[index];
}
function constructionSkill(p,key){let x=p.attrs?.[key];return Number.isFinite(x)?x:p.ovr;}
function constructionRole(p){
 if(p.pos==='G')return 'G';
 let a=k=>constructionSkill(p,k);
 if(p.pos==='D')return .6*a('defense')+.25*a('iq')+.15*a('physical')>=.58*a('passing')+.42*a('skating')?'Shutdown':'Puck mover';
 let roles=[['Finisher',a('shooting')],['Playmaker',a('passing')],['Two-way',.65*a('defense')+.35*a('iq')],['Speed',a('skating')],['Power',a('physical')]];
 return roles.sort((a,b)=>b[1]-a[1])[0][0];
}
function constructionProfile(s,tid,active=roster(s,tid)){
 let groups={F:[],D:[],G:[]},roles={},centers=0;
 for(let p of active)if(!p.retired)groups[groupOf(p)].push(p);
 for(let [g,rows] of Object.entries(groups)){
  rows.sort((a,b)=>b.ovr-a.ovr||String(a.id).localeCompare(String(b.id)));
  for(let p of rows.slice(0,ROSTER_GROUPS[g])){let r=constructionRole(p);roles[r]=(roles[r]||0)+1;if(p.pos==='C')centers++;}
 }
 let gaps={F:(groups.F[5]?.ovr??72),D:(groups.D[3]?.ovr??72),G:(groups.G[0]?.ovr??70)};
 let priorities=[{id:'F',label:'Top-six offense',rating:gaps.F,priority:84-gaps.F},{id:'D',label:'Top-four defense',rating:gaps.D,priority:83-gaps.D},{id:'G',label:'Starting goaltender',rating:gaps.G,priority:85-gaps.G},{id:'C',label:'Center depth',rating:centers,priority:Math.max(0,4-centers)*2.6},{id:'TW',label:'Defensive forwards',rating:roles['Two-way']||0,priority:Math.max(0,2-(roles['Two-way']||0))*2}].sort((a,b)=>b.priority-a.priority);
 return {tid,style:constructionStyle(s,tid),window:s.teams[tid]?.window||'Balanced',groups,roles,centers,gaps,priorities};
}
function rosterConstructionReport(s,tid){
 let p=constructionProfile(s,tid),style=CONSTRUCTION_STYLES[p.style];
 return {style:p.style,name:style.name,description:style.description,priorities:p.priorities,centerCount:p.centers,roles:p.roles};
}
function constructionFit(s,profile,p,hit,term=1){
 let g=groupOf(p),depth=profile.groups[g],other=depth.filter(q=>q!==p&&(!p.id||q.id!==p.id)),
 top={F:6,D:4,G:1}[g],min=ROSTER_GROUPS[g],rank=other.filter(q=>q.ovr>=p.ovr).length,
 cut=other[top-1]?.ovr??72,last=other[min-1]?.ovr??70,
 role=rank<top?'core':rank<min?'depth':'extra',gain=clamp(p.ovr-cut,-7,14),depthGain=clamp(p.ovr-last,-6,10);
 let vacancy=other.length<min?2.6:0,impact=.48*gain+.30*depthGain+vacancy,
 kind=constructionRole(p),scarcity=0;
 if(g==='F'){
  if(p.pos==='C'&&profile.centers<4&&rank<min)scarcity+=Math.min(2.2,(4-profile.centers)*.8)+clamp((constructionSkill(p,'faceoffs')-78)*.035,-.15,.55);
  if(['Finisher','Playmaker','Two-way'].includes(kind)&&rank<min)scarcity+=Math.min(1.45,Math.max(0,2-(profile.roles[kind]||0))*.75);
 }else if(g==='D'&&rank<min)scarcity+=Math.min(1.4,Math.max(0,2-(profile.roles[kind]||0))*.7);
 let share=100*Math.max(0,hit||0)/Math.max(1,s.salaryCap),fair=marketAsk(p,null)*marketIndex(s),discount=clamp((fair-hit)/Math.max(.5,marketIndex(s))*.32,-2,2);
 let cost=share*(role==='core'?.23:role==='depth'?.53:.85),termRisk=term>2&&p.age>=30?Math.min(2.4,(term-2)*(p.age-29)*.14):0;
 // No expensive third goalie or redundant backup gets starter treatment.
 if(g==='G'&&rank>0)cost+=Math.max(0,share-3.0)*(rank===1?.75:1.1);
 let preference=0,age=p.age??27,ceiling=Math.max(0,(p.pot??p.ovr)-p.ovr);
 switch(profile.style){
  case 'stars':preference=role==='core'?clamp((p.ovr-83)*.45,-1,3):-.6;break;
  case 'structure':preference=kind==='Shutdown'||kind==='Two-way'?1.5+clamp((constructionSkill(p,'defense')-p.ovr)*.08,-.5,1):.25;break;
  case 'development':preference=age<=25?Math.min(3,(26-age)*.35+ceiling*.12):age>=31?-1.2:0;break;
  case 'value':preference=discount*.7-cost*.35;break;
 }
 if(profile.window==='Rebuilding')preference+=(age<=25?1.6+Math.min(1.2,ceiling*.10):age>=30?-2.0:0);
 else if(profile.window==='Contender'&&role==='core')preference+=.7;
 let adjustment=clamp(impact+scarcity+discount-cost-termRisk+preference,-9,12);
 return {adjustment,role,rank:rank+1,gain:p.ovr-cut,depthGain:p.ovr-last,impact,scarcity,cost,discount,preference,termRisk};
}
function cpuSigningScore(s,p,tid,profile=null,hit=null,term=null){
 let base=p.ovr+Math.max(0,p.pot-p.ovr)*(p.age<=24?.27:.04)+(s.teams[tid].window==='Rebuilding'&&p.age<=24?1.5:0);
 if(!profile||tid===s.club)return base;
 return base+constructionFit(s,profile,p,hit??contractAsk(s,p),term??cpuTerm(s,p,tid)).adjustment;
}
function sortConstructionCandidates(s,list,tid,profile,quote=p=>contractAsk(s,p),extra=()=>0){
 let scores=new Map(list.map(p=>[p.id,cpuSigningScore(s,p,tid,profile,quote(p),cpuTerm(s,p,tid))+extra(p)]));
 return list.sort((a,b)=>scores.get(b.id)-scores.get(a.id)||b.ovr-a.ovr||String(a.id).localeCompare(String(b.id)));
}
// A small pipeline-aware tie-break on the existing noisy CPU scouting board;
// no reaching past the existing twelve-prospect shortlist for position.
function cpuDraftFit(s,tid,p,pipeline){
 let g=groupOf(p),target={F:7,D:4,G:2}[g],count=pipeline[g]||0,style=constructionStyle(s,tid);
 return clamp((target-count)*.30,-1.1,1.5)+(style==='development'?.18:style==='structure'&&g==='D'?.25:style==='stars'&&g==='F'?.22:0);
}
// Upgrade weak depth when a genuine NHL-caliber free agent is available.
 // An existing filled position is not a reason to leave an elite player unsigned.
function cpuUpgradeCandidate(s,p,q){
 if(groupOf(q)!==groupOf(p)||q.injury||!underContract(s,q)||pendingWaiver(s,q.id)||q.contract.nmc||q.contract.noMovement||recentMove(s,q)||p.ovr<q.ovr+(q.age<=23&&q.pot>p.pot?6:3))return false;
 // Cheap depth remains the first choice. A genuine step up can also replace
 // a modestly paid veteran; never bury a large contract merely to chase OVR.
 let hit=ownerHit(q),buried=Math.max(0,hit-buriedLimit(s));
 return hit<=buriedLimit(s)+.35||p.ovr>=q.ovr+5&&buried<=2.25*marketIndex(s);
}
function cpuUpgradeOptions(s,plan,p,hit){
 let profile=constructionProfile(s,plan.tid,plan.active);const outgoing=q=>q.ovr+.35*constructionFit(s,profile,q,ownerHit(q),q.contract.years).adjustment;return plan.active.filter(q=>cpuUpgradeCandidate(s,p,q)).sort((a,b)=>outgoing(a)-outgoing(b)||b.age-a.age).map(q=>({q,after:{...plan,active:plan.active.filter(x=>x!==q),payroll:plan.payroll-Math.min(ownerHit(q),buriedLimit(s)),upgradeFrom:q}})).filter(({after})=>cpuFit(s,after,p,hit)&&cpuStrategicFit(s,after,p,hit,'NHL',true));
}
function cpuTryUpgrade(s,plan,p,hit,years){
 let quote=elcQuote(s,p);if(quote){hit=quote.hit;years=quote.years;}
 if(pendingOfferSheet(s,p.id)||pendingArbitration(s,p.id)||plan.tid===s.club||p.team&&!marketEligible(s,p)&&!prospectRights(s,p)||p.retired||p.ovr<82||plan.pendingUpgrade||plan.contracts>=50||rfaLocked(s,p))return false;
 if((s.waivers||[]).some(w=>w.status==='pending'&&(w.team===plan.tid&&w.freeAgentId||w.freeAgentId===p.id)))return false;
 for(let {q,after} of cpuUpgradeOptions(s,plan,p,hit)){
  if(waiverStatus(s,q).exempt){
   if(!assignMinor(s,q,plan.tid,'Upgrade available through free agency'))continue;
   plan.active=after.active;plan.payroll=after.payroll;plan.upgradeFrom=q;
   let result=cpuSign(s,plan,p,hit,years,'NHL',true);delete plan.upgradeFrom;return result;
  }
  if(placeWaivers(s,q,plan.tid,'assign')){
   let w=pendingWaiver(s,q.id);w.freeAgentId=p.id;w.signingOffer={hit,years};plan.pendingUpgrade=true;return true;
  }
 }
 return false;
}
function cpuOwnedSignings(s){
 let owned={};for(let id of s.freeAgents){let p=s.players[id];if(p&&!p.team&&!p.retired&&p.rights&&p.rights!==s.club&&s.teams[p.rights]?.league==='PRO')(owned[p.rights]??=[]).push(p);}
 for(let tid of s.leagues.PRO.teams){
  if(tid===s.club||!owned[tid])continue;let plan=cpuRosterPlan(s,tid),list=sortConstructionCandidates(s,owned[tid],tid,constructionProfile(s,tid,plan.active));
  // Qualify worthwhile RFAs even if the club cannot offer a contract today.
  for(let p of list)if(p.freeStatus==='RFA'&&!p.qualifying&&(p.ovr>=73||p.pot>=84))qualify(s,p.id,tid);
  for(let p of list){
   let group=groupOf(p),depth=groupCount(plan.active,group),needed=depth<ROSTER_GROUPS[group],target=group==='F'?14:group==='D'?7:2,years=cpuTerm(s,p,tid),hit=cpuMarketOffer(s,p,years);
   if((needed&&p.ovr>=71||depth<target&&p.ovr>=77)&&cpuSign(s,plan,p,hit,years))continue;
   if(cpuTryUpgrade(s,plan,p,hit,years)){if(plan.pendingUpgrade)break;continue;}
   // Expensive NHL-ready players are not stockpiled as multi-million dollar
   // AHL contracts. A small number of genuine cheap development contracts is OK.
   if(p.age<=24&&p.pot>=84&&p.ovr<78&&hit<=buriedLimit(s)+.001&&plan.contracts<44)cpuSign(s,plan,p,hit,2,'AHL');
  }
 }
}
// Maintain organizational prospect depth without indiscriminately signing
// teenagers or spending veteran-level money on first contracts.
function cpuProspectSignings(s){
 let groups={};for(let p of Object.values(s.players))if(prospectRights(s,p)&&p.rights!==s.club)(groups[p.rights]??=[]).push(p);
 for(let tid of s.leagues.PRO.teams){
  if(tid===s.club)continue;let plan=cpuRosterPlan(s,tid),t=s.teams[tid],affiliate=roster(s,t.affiliate),signed=affiliate.filter(p=>underContract(s,p)),depth={F:9,D:5,G:2},list=sortConstructionCandidates(s,(groups[tid]||[]).filter(p=>elcQuote(s,p)),tid,constructionProfile(s,tid,plan.active));
  for(let p of list){let q=elcQuote(s,p);if(!q||plan.contracts>=44)break;let g=groupOf(p),active=groupCount(plan.active,g),deadline=rightsInfo(s,p),due=deadline&&deadline.year<=contractSeason(s)+1;
   if(p.ovr>=77&&(active<ROSTER_GROUPS[g]||p.ovr>=82&&plan.active.length<23)&&cpuSign(s,plan,p,q.hit,q.years))continue;
   if(p.ovr>=82&&cpuTryUpgrade(s,plan,p,q.hit,q.years))continue;
   let league=s.leagues[s.teams[p.team]?.league],count=groupCount(signed,g);
   if(league?.level==='College'&&p.age<21&&p.ovr<78)continue;
   if(!ahlEligible(s,p)){if((due&&p.pot>=83&&p.ovr>=64||p.pot>=91&&p.ovr>=68&&plan.contracts<40)&&loanEligible(s,p))cpuSign(s,plan,p,q.hit,q.years,'LOAN');continue;}
   if(count>=depth[g]||p.age<20&&p.ovr<73||p.ovr<65||p.pot<77||league?.level==='Overseas'&&p.ovr<70&&!due)continue;
   if(cpuSign(s,plan,p,q.hit,q.years,'AHL'))signed.push(p);
  }
  // Minor-only depth is replaceable at camp. Keep room for contracted prospects
  // to actually play, and never discard an NHL-guaranteed contract.
  let final=roster(s,t.affiliate);
  for(let g of ['F','D','G']){let excess=groupCount(final,g)-(g==='F'?15:g==='D'?8:3);if(excess<=0)continue;for(let p of final.filter(p=>groupOf(p)===g&&p.contract?.scope==='AHL-only').sort((a,b)=>a.ovr-b.ovr).slice(0,excess)){putOnMarket(s,p,'UFA',null);recordTransaction(s,'minor-depth-released',p,t.affiliate,null,{reason:'Make room for signed prospect'});}}
 }
}
function cpuShopUnsigned(s){
 let eligible=Object.values(s.players).filter(p=>prospectRights(s,p)&&p.rights!==s.club&&p.age>=20&&p.age<=24&&p.ovr>=73&&p.pot>=83&&elcQuote(s,p)).sort((a,b)=>b.ovr-a.ovr||b.pot-a.pot);
 let n=0;
 for(let p of eligible.slice(0,40)){
  if(n>=3)break;let owner=p.rights,g=groupOf(p),t=s.teams[owner],depth=roster(s,t.affiliate).filter(q=>underContract(s,q)&&groupOf(q)===g);
  if(depth.length<(g==='F'?7:g==='D'?4:2)&&contractCount(s,owner)<44)continue;
  for(let buyer of s.leagues.PRO.teams){if(buyer===s.club||buyer===owner||contractCount(s,buyer)>=42)continue;let count=roster(s,s.teams[buyer].affiliate).filter(q=>underContract(s,q)&&groupOf(q)===g).length;if(count>=(g==='F'?7:g==='D'?4:2))continue;
   let target=playerValue(s,p,owner)*1.04,ask=playerValue(s,p,buyer),options=s.teams[buyer].picks.filter(x=>x.year<=s.year+4&&x.round<=5).map(x=>({pick:x,v:pickValue(s,x,owner)})).filter(x=>x.v>=target&&x.v<=target*1.25&&pickValue(s,x.pick,buyer)<=ask*1.24).sort((a,b)=>a.v-b.v);
   if(!options.length)continue;let check=executeTrade(s,buyer,owner,[options[0].pick.id],[p.id],true);if(check.accepted){n++;break;}
  }
 }return n;
}

// Find compensated, mutually sensible trades rather than donating assets.
// Bound the search to near-term picks and at most three picks per transaction.
function cpuAssetOffer(s,buyer,seller,p,other=null){
 let sellerValue=playerValue(s,p,seller),buyerValue=playerValue(s,p,buyer),target=sellerValue*(p.ovr>=88&&!p.request&&!p.listed?1.161:1.041);
 let haveS=other?playerValue(s,other,seller):0,haveB=other?playerValue(s,other,buyer):0,limit=buyerValue*1.12;
 if(haveB>limit||haveS>target*1.19)return null;
 let rank=new Map(standings(s).map((t,i)=>[t.id,i]));
 let choices=s.teams[buyer].picks.filter(k=>k.year<=s.year+4&&k.round<=5&&!pickReserved(s,k.id)).map(k=>({id:k.id,a:pickValue(s,k,seller,rank),b:pickValue(s,k,buyer,rank)})).filter(k=>haveS+k.a<=target*1.19&&haveB+k.b<=limit).sort((a,b)=>b.a-a.a).slice(0,24);
 let best=null;
 function walk(start,ids,a,b){
  if(a>=target&&a<=target*1.19&&b<=limit){let score=(a/target-1)+b/buyerValue*.25+ids.length*.012;if(!best||score<best.score)best={ids,score};return;}
  if(ids.length>=3||a>target*1.19||b>limit)return;
  for(let i=start;i<choices.length;i++){let k=choices[i];walk(i+1,[...ids,k.id],a+k.a,b+k.b);}
 }
 walk(0,[],haveS,haveB);return best&&(other||best.ids.length)?[...(other?[other.id]:[]),...best.ids]:null;
}
function cpuCanOfferNhl(s,plan,p,hit){
 let group=groupOf(p),depth=plan.active.filter(q=>groupOf(q)===group).sort((a,b)=>b.ovr-a.ovr),cut=depth[ROSTER_GROUPS[group]-1]?.ovr??69;
 if(p.ovr<cut+2)return false;
 if(plan.contracts>=50||plan.pendingUpgrade)return false;
 if(cpuFit(s,plan,p,hit)&&cpuStrategicFit(s,plan,p,hit))return true;
 if(missingRosterSlots(plan.active))return false;
 return cpuUpgradeOptions(s,plan,p,hit).length>0;
}
// A club that can't afford/fit its qualified RFA may recoup fair draft
// compensation instead of holding a prime-aged player out indefinitely.
// Buyers must have a credible NHL job and a legal contract path.
function cpuRightsMarket(s){
 if(s.phase!=='free-agency'&&s.phase!=='regular'||s.phase==='regular'&&s.day>=signingDeadline(s)||!tradeWindowOpen(s))return 0;
 let clubs=s.leagues.PRO.teams.filter(t=>t!==s.club),pending=s.waivers||[],pool=s.freeAgents.map(id=>s.players[id]).filter(p=>p&&!p.team&&!p.retired&&p.freeStatus==='RFA'&&p.qualifying&&p.rights&&p.rights!==s.club&&p.ovr>=84&&!rfaLocked(s,p)&&!pendingOfferSheet(s,p.id)&&!pendingArbitration(s,p.id)&&!pending.some(w=>w.status==='pending'&&w.freeAgentId===p.id)).sort((a,b)=>b.ovr-a.ovr||a.age-b.age).slice(0,8);
 if(!pool.length)return 0;
 let plans=new Map(clubs.map(t=>[t,cpuRosterPlan(s,t)])),done=0;
 for(let p of pool){
  let seller=p.rights,hit=contractAsk(s,p),own=plans.get(seller);
  if(!own||cpuCanOfferNhl(s,own,p,hit))continue;
  let buyers=clubs.filter(t=>t!==seller&&!pending.some(w=>w.status==='pending'&&w.team===t&&w.freeAgentId)).map(t=>({t,plan:plans.get(t)})).filter(x=>cpuCanOfferNhl(s,x.plan,p,hit)).map(x=>({...x,priority:cpuSigningScore(s,p,x.t,constructionProfile(s,x.t,x.plan.active),hit,cpuTerm(s,p,x.t))})).sort((a,b)=>b.priority-a.priority||a.plan.payroll-b.plan.payroll);
  for(let {t,plan} of buyers){
   let offer=cpuAssetOffer(s,t,seller,p);if(!offer)continue;
   let check=executeTrade(s,t,seller,offer,[p.id],true);if(!check.accepted)continue;
   // The trade changes player trust and ownership; re-quote the contract.
   let years=cpuTerm(s,p,t);hit=cpuMarketOffer(s,p,years);
   if(!cpuFit(s,plan,p,hit)||!cpuStrategicFit(s,plan,p,hit)||!cpuSign(s,plan,p,hit,years))cpuTryUpgrade(s,plan,p,hit,years);
   recordTransaction(s,'rfa-rights-market',p,seller,t,{reason:'NHL opportunity and fair draft compensation'});
   plans.set(t,cpuRosterPlan(s,t));done++;break;
  }
  if(done>=2)break;
 }
 return done;
}

function beginFreeAgency(s){
 if(s.phase!=='resign')return false;cpuBuyouts(s);resolveWaivers(s,dayOf(s,7,1));
 // Use signed young talent before buying additional veterans from the market.
 reviewCpuRosters(s,{trim:true});resolveWaivers(s,dayOf(s,7,1));
 cpuOwnedSignings(s);cpuProspectSignings(s);cpuShopUnsigned(s);resolveWaivers(s,dayOf(s,7,1));
 for(let id of s.freeAgents.slice()){let p=s.players[id];if(!p||p.team||p.retired)continue;let owner=p.rights;
  if(p.freeStatus==='UFA'||p.freeStatus==='RFA'&&!p.qualifying){p.freeStatus='UFA';p.rights=null;delete p.qualifying;delete p.qualifyingOffer;if(owner)recordTransaction(s,'rights-expired',p,owner,null);}
 }
 refreshMarket(s);s.phase='free-agency';s.day=dayOf(s,7,1);reviewCpuRosters(s,{trim:false});cpuStrategicRecruitment(s);event(s,'free-agency','Free agency opens','July 1: unsigned UFAs are available. Qualified RFAs remain under club control; unsigned draft rights remain with their owners.',null,'WORLD','alert');return true;
}
// Voluntary cap planning, distinct from emergency compliance. A club can
// exchange an expensive, replaceable veteran for fair assets and then sign
// an actual NHL upgrade. Both clubs must benefit; never involve the human GM.
function calendarDay(s){return Math.floor(Date.UTC(s.year,9,1)/DAY_MS)+s.day;}
function recruitmentCooldown(s,team){
 let r=team.strategyRecruitment;if(!r)return false;
 let last=r.clock??(Math.floor(Date.UTC(r.season-(r.day>=dayOf({year:r.season-1},7,1)?1:0),9,1)/DAY_MS)+r.day);
 return calendarDay(s)-last<28;
}
function cpuRecruitViaTrade(s,tid,p,plans=null){
 if(tid===s.club||!tradeWindowOpen(s)||!['regular','free-agency'].includes(s.phase)||!marketEligible(s,p)||p.ovr<85||p.rights&&p.rights!==tid||rfaLocked(s,p)||pendingOfferSheet(s,p.id)||pendingArbitration(s,p.id)||pendingWaiver(s,p.id)||p.lastBuyout?.team===tid)return false;
 let team=s.teams[tid],window=team.window,year=contractSeason(s),g=groupOf(p);
 if(recruitmentCooldown(s,team))return false;
 if(window==='Rebuilding'&&!(p.age<=26&&p.pot>=86))return false;
 let get=tid=>plans?.get(tid)||cpuRosterPlan(s,tid),plan=get(tid),years=cpuTerm(s,p,tid),hit=cpuMarketOffer(s,p,years),quote=elcQuote(s,p);
 if(quote){hit=quote.hit;years=quote.years;}
 if(!Number.isFinite(hit)||hit>contractMaximum(s,p)||hit+1e-7<contractTermQuote(s,p,years).floor||plan.reservedActive||s.waivers?.some(w=>w.team===tid&&w.status==='pending'&&w.freeAgentId))return false;
 // Spend for a top-six forward, top-four defenseman or starter, not just a
 // larger OVR number on the bench. Do not manufacture an extra trade if a
 // direct signing or the normal modest-contract upgrade is already possible.
 let role=(a,g)=>a.filter(q=>groupOf(q)===g).sort((a,b)=>b.ovr-a.ovr),top={F:6,D:4,G:1}[g];
 let depth=role(plan.active,g),cut=depth[top-1]?.ovr??74;
 if(p.ovr<cut+2||cpuFit(s,plan,p,hit)&&cpuStrategicFit(s,plan,p,hit)||cpuUpgradeOptions(s,plan,p,hit).length)return false;
 let movable=q=>underContract(s,q)&&!q.injury&&!pendingWaiver(s,q.id)&&!q.contract.nmc&&!q.contract.noMovement&&!q.contract.signedExtension&&!q.contract.nhlLoan&&!recentMove(s,q)&&!retentionRows(q).length;
 let outgoing=depth.filter(q=>movable(q)&&p.ovr>=q.ovr+4&&ownerHit(q)>=Math.max(2*leagueMinimum(s),hit*.4)&&(q.age>=27||q.request||q.listed)&&!(q.age<=26&&q.pot>=88)).sort((a,b)=>ownerHit(b)-ownerHit(a)||a.ovr-b.ovr).slice(0,4);
 for(let q of outgoing){
  let afterBase={...plan,active:plan.active.filter(x=>x.id!==q.id),payroll:plan.payroll-ownerHit(q),contracts:plan.contracts-1,upgradeFrom:q};
  if(!cpuFit(s,afterBase,p,hit)||!cpuStrategicFit(s,afterBase,p,hit,'NHL',true))continue;
  let future=capForecast(s,tid,Math.min(3,years));
  // The new deal must leave room at next year's conservative planning
  // ceiling, including existing signed extensions, retention and dead cap.
  const futureFits=other=>future.slice(1).every((row,i)=>{
   let saved=q.contract.years>i+1?ownerHit(q):0,added=other&&other.contract.years>i+1?Math.max(0,ownerHit(other)-buriedLimit(s,row.year)):0;
   let conservative=s.salaryCap*Math.pow(1.03,i+1);
   return row.roomAfterMinimum-Math.max(0,row.ceiling-conservative)+saved-added-hit>=row.ceiling*(window==='Contender'?.01:window==='Rebuilding'?.065:.025);
  });
  if(!futureFits(null))continue;
  let buyers=s.leagues.PRO.teams.filter(b=>b!==tid&&b!==s.club).map(b=>({tid:b,plan:get(b)})).filter(b=>!b.plan.reservedActive&&!s.waivers?.some(w=>w.team===b.tid&&w.status==='pending'&&w.freeAgentId)&&!(s.teams[b.tid].window==='Rebuilding'&&q.age>=30&&q.contract.years>1)).sort((a,b)=>(a.plan.payroll-b.plan.payroll)||a.tid.localeCompare(b.tid));
  for(let b of buyers){
   let bd=role(b.plan.active,g),target=bd[ROSTER_GROUPS[g]-1]?.ovr??72;
   if(q.ovr<target+2)continue;
   if(g==='G'&&q.ovr<(bd[0]?.ovr??70)+1&&ownerHit(q)>s.salaryCap*.035)continue;
   // Room for a picks-only trade, or a cheap waiver-exempt same-position
   // exchange. The latter works with two full NHL rosters and keeps the
   // incoming depth player's guarantee. It cannot create a 51st contract.
   let swaps=bd.filter(x=>movable(x)&&waiverStatus(s,x).exempt&&q.ovr>=x.ovr+3&&x.ovr<=80&&x.pot<85&&ownerHit(x)<=buriedLimit(s)+.001).sort((a,b)=>a.ovr-b.ovr).slice(0,3);
   for(let other of [null,...swaps]){
    let buyerPlan=other?{...b.plan,active:b.plan.active.filter(x=>x!==other),payroll:b.plan.payroll-ownerHit(other),contracts:b.plan.contracts-1,upgradeFrom:other}:b.plan;
    if(!cpuFit(s,buyerPlan,q,ownerHit(q))||!cpuStrategicFit(s,buyerPlan,q,ownerHit(q),'NHL',!!other))continue;
    let after=other?{...afterBase,payroll:afterBase.payroll+Math.max(0,ownerHit(other)-buriedLimit(s)),contracts:afterBase.contracts+1}:afterBase;
    if(!cpuFit(s,after,p,hit)||!cpuStrategicFit(s,after,p,hit,'NHL',true)||!futureFits(other))continue;
    // In regular season a picks-only deal must leave the seller legal even
    // before the subsequent signing. A signed swap is legal at that point.
    if(!other&&!phaseOffseason(s)&&missingRosterSlots(after.active))continue;
    let offer=cpuAssetOffer(s,b.tid,tid,q,other);if(!offer)continue;
    let check=evaluateTrade(s,b.tid,tid,offer,[q.id]);if(!check.accepted)continue;
    let guarantee=ownerHit(q),prior=cap(s,tid);
    if(!executeTrade(s,b.tid,tid,offer,[q.id],true).accepted)continue;
    if(other)assignMinor(s,other,tid,'Strategic acquisition of inexpensive depth');
    let finalPlan={...cpuRosterPlan(s,tid),upgradeFrom:q},signed=cpuSign(s,finalPlan,p,hit,years,'NHL',true);
    team.strategyRecruitment={season:year,day:s.day,clock:calendarDay(s),playerId:p.id};
    recordTransaction(s,'strategic-cap-trade',q,tid,b.tid,{recruit:p.id,signed,guarantee,freed:round(prior-cap(s,tid)+(signed?hit:0),3),recruitHit:hit,years,compensation:offer,window});
    if(signed)event(s,'trade','Cap planning pays off',`${team.city} moved ${q.name} and signed ${p.name} to improve its NHL lineup.`,p.id,'WORLD');
    // The ordinary trade itself remains valid if any unexpected signing
    // check fails. Do not conceal that outcome in the transaction ledger.
    return signed;
   }
  }
 }
 return false;
}
function cpuStrategicRecruitment(s){
 if(!tradeWindowOpen(s)||!['free-agency','regular'].includes(s.phase))return 0;
 let candidates=s.freeAgents.map(id=>s.players[id]).filter(p=>marketEligible(s,p)&&p.ovr>=85&&(!p.rights||p.rights!==s.club)&&!rfaLocked(s,p)&&!pendingOfferSheet(s,p.id)&&!pendingArbitration(s,p.id)&&!pendingWaiver(s,p.id)).sort((a,b)=>(b.rights?4:0)+b.ovr-(a.rights?4:0)-a.ovr).slice(0,10);
 if(!candidates.length)return 0;
 let n=0,plans=new Map(s.leagues.PRO.teams.filter(t=>t!==s.club).map(t=>[t,cpuRosterPlan(s,t)]));
 for(let p of candidates){
  let clubs=p.rights?[p.rights]:[...plans.keys()].filter(t=>s.teams[t].window!=='Rebuilding'||p.age<=26&&p.pot>=86).map(t=>({t,score:cpuSigningScore(s,p,t,constructionProfile(s,t,plans.get(t).active),cpuMarketOffer(s,p,cpuTerm(s,p,t)),cpuTerm(s,p,t))})).sort((a,b)=>b.score-a.score||a.t.localeCompare(b.t)).slice(0,9).map(x=>x.t);
  for(let tid of clubs)if(plans.has(tid)&&cpuRecruitViaTrade(s,tid,p,plans)){n++;if(n>=2)return n;for(let t of plans.keys())plans.set(t,cpuRosterPlan(s,t));break;}
 }
 return n;
}

function cpuLatePriority(s,plan,p){
 let r=cpuRoleUpgrade(plan,p),hit=cpuMarketOffer(s,p,cpuTerm(s,p,plan.tid));return cpuSigningScore(s,p,plan.tid)+Math.min(14,Math.max(0,r.gain))*1.15-Math.max(0,hit/s.salaryCap-.035)*40-(p.age>=30?(p.age-29)*.2:0);
}
function aiSignings(s,inSeason=false){
 let reserved=new Set((s.waivers||[]).filter(w=>w.status==='pending'&&w.freeAgentId).map(w=>w.freeAgentId));
 let market=s.freeAgents.map(id=>s.players[id]).filter(p=>marketEligible(s,p)&&!reserved.has(p.id)&&!pendingOfferSheet(s,p.id)&&!pendingArbitration(s,p.id)).sort((a,b)=>b.ovr-a.ovr);
 let quality=market.filter(p=>p.ovr>=82);if(inSeason&&!quality.length)return;let clubs=shuffle(s,s.leagues.PRO.teams.filter(id=>id!==s.club)),rs=rsMap(s),quotes=new Map();let termQuote=(p,years)=>{let key=p.id+':'+years;if(!quotes.has(key))quotes.set(key,cpuMarketOffer(s,p,years));return quotes.get(key);};
 for(let tid of clubs){
  let active=rs[tid]||[],missing=missingRosterSlots(active),target={F:14,D:7,G:2};
  if(active.length>=23&&!quality.some(p=>marketEligible(s,p)&&(!p.rights||p.rights===tid)&&active.some(q=>cpuUpgradeCandidate(s,p,q))))continue;
  if((s.waivers||[]).some(w=>w.status==='pending'&&w.team===tid&&w.freeAgentId))continue;
  let plan={...cpuRosterPlan(s,tid),active};
  if(plan.contracts>=50||plan.payroll+leagueMinimum(s)>s.salaryCap+buriedLimit(s)+.001)continue;
  let available=p=>marketEligible(s,p)&&!reserved.has(p.id)&&(!p.rights||p.rights===tid)&&!rfaLocked(s,p)&&!(p.lastBuyout?.team===tid&&p.lastBuyout.season===contractSeason(s)),signed=false;
  if(active.length<23){
   let candidates=(inSeason&&!missing?quality:market).filter(p=>available(p)&&(!missing?groupCount(active,groupOf(p))<target[groupOf(p)]&&p.ovr>=77:groupCount(active,groupOf(p))<ROSTER_GROUPS[groupOf(p)]));
   let quote=p=>termQuote(p,cpuTerm(s,p,tid)),profile=constructionProfile(s,tid,active);sortConstructionCandidates(s,candidates,tid,profile,quote,p=>ufaMarketDays(s)>45?Math.max(0,cpuRoleUpgrade(plan,p).gain)*.40:0);
   for(let p of candidates){let years=cpuTerm(s,p,tid),hit=cpuMarketOffer(s,p,years);if(cpuSign(s,plan,p,hit,years)){signed=true;break;}}
  }
  if(signed||missing)continue;
  let upgrades=quality.filter(available),profile=constructionProfile(s,tid,active),quote=p=>termQuote(p,cpuTerm(s,p,tid));sortConstructionCandidates(s,upgrades,tid,profile,quote,p=>ufaMarketDays(s)>45?Math.max(0,cpuRoleUpgrade(plan,p).gain)*.40:0);
  for(let p of upgrades){if(!available(p))continue;let years=cpuTerm(s,p,tid),hit=cpuMarketOffer(s,p,years);if(cpuTryUpgrade(s,plan,p,hit,years)){if(plan.pendingUpgrade)reserved.add(p.id);break;}}
 }
}
function advanceOffseason(s,days=1){if(s.phase==='resign'){let july=Math.round((Date.UTC(s.year+1,6,1)-Date.UTC(s.year,9,1))/DAY_MS);cpuBuyouts(s);s.day=Math.min(july,s.day+Math.max(1,days));resolveWaivers(s,s.day);if(s.day===july)beginFreeAgency(s);return true;}if(s.phase==='free-agency'){let end=Math.round((Date.UTC(s.year+1,8,25)-Date.UTC(s.year,9,1))/DAY_MS),n=Math.min(Math.max(1,days),end-s.day);for(let i=0;i<n;i++){s.day++;if(s.day===dayOf(s,7,26))expireDraftRights(s,s.year+1,7,26);resolveWaivers(s,s.day);processOfferSheets(s,s.day);processRfaMarket(s,s.day);cpuOfferSheetReview(s);if(s.day%7===0)reviewCpuRosters(s,{trim:false});if(s.day%7===0)cpuStrategicRecruitment(s);aiSignings(s);if(s.day>=dayOf(s,7,15)&&s.day%7===0)cpuRightsMarket(s);}return true;}return false;}
function fillRoster(s,tid){
 let t=s.teams[tid];if(!t||t.league!=='PRO')return false;
 // Explicit human auto-fill and CPU camp repair both reserve money for all
 // remaining positions. This avoids spending the last dollars on one signing.
 let plan=cpuRosterPlan(s,tid),affiliate=roster(s,t.affiliate).filter(p=>underContract(s,p)&&!p.injury&&!pendingWaiver(s,p.id)),market=s.freeAgents.map(id=>s.players[id]).filter(p=>marketEligible(s,p)&&!pendingOfferSheet(s,p.id)&&!pendingArbitration(s,p.id)&&(!p.rights||p.rights===tid)&&p.lastBuyout?.team!==tid&&!rfaLocked(s,p));
 for(let [group,target] of Object.entries(ROSTER_GROUPS)){let pos=group==='F'?'C':group;while(groupCount(plan.active,group)<target&&plan.active.length<23){
  let candidate=affiliate.filter(p=>p.team===t.affiliate&&groupOf(p)===group&&cpuFit(s,plan,p,ownerHit(p),'NHL',true)).sort((a,b)=>ahlReadiness(s,b)-ahlReadiness(s,a))[0];
  if(candidate&&recall(s,candidate,tid,false,'Roster vacancy')){plan.active.push(candidate);plan.payroll+=Math.min(ownerHit(candidate),buriedLimit(s));continue;}
  let signed=false;
  for(let p of market.filter(p=>marketEligible(s,p)&&groupOf(p)===group).sort((a,b)=>b.ovr-a.ovr)){let hit=cpuMarketOffer(s,p,1);if(cpuSign(s,plan,p,hit,1)){signed=true;break;}}if(signed)continue;
  // Last-resort minimum-salary depth, using the existing generated-player pool
  // model, is a real signed contract and has an auditable transaction.
  let hit=leagueMinimum(s),missing=missingRosterSlots(plan.active);
  if(plan.payroll+missing*hit>s.salaryCap+.001||plan.contracts+missing>50)break;
  let p=makePlayer(s,t,pos,ri(s,22,29),ri(s,65,72),ri(s,73,82),true);p.contract={hit,years:1,type:'one-way',minorSalary:hit,startAge:p.age,firstSeason:contractSeason(s),source:'simulated emergency depth signing'};p.firstNhlContract={season:contractSeason(s),age:p.age};s.players[p.id]=p;
  recordTransaction(s,'contract-signed',p,null,tid,{owner:tid,hit,years:1,reason:'Minimum-salary roster vacancy'});
  plan.active.push(p);plan.payroll+=hit;plan.contracts++;
 }}
 return !rosterStatus(s,tid).issues.length;
}
// In a brand new imported league, unsourced affiliate filler above the
// 50-contract limit is seeded as AHL-only, not retroactively changed on load.
function normalizeInitialContractCapacity(s){
 for(let tid of s.leagues.PRO.teams){let excess=contractCount(s,tid)-50;if(excess<=0)continue;
  let extras=roster(s,s.teams[tid].affiliate).filter(p=>underContract(s,p)&&!p.real&&!p.source&&!p.contract.source).sort((a,b)=>a.pot-b.pot||a.ovr-b.ovr);
  for(let p of extras.slice(0,excess)){p.contract={hit:.12,years:1,scope:'AHL-only',type:'minor-only'};p.rights=null;}
 }
}
// One linear scan for all CPU clubs, used for the pre-game legal roster gate.
function cpuRosterRows(s){
 let rows=Object.fromEntries(s.leagues.PRO.teams.filter(id=>id!==s.club).map(id=>[id,{tid:id,active:[],cap:0,contracts:0}]));
 for(let p of Object.values(s.players)){if(p.retired)continue;let t=s.teams[p.team],x=rows[t?.league==='PRO'?t.id:t?.parent];if(x&&t.league==='PRO')x.active.push(p);
  if(!underContract(s,p))continue;let own=rows[organization(s,p)];if(own){own.contracts++;own.cap+=chargeAt(s,p,t.league==='PRO'?'NHL':p.contract.nhlLoan?'LOAN':'AHL');}for(let r of retentionRows(p))if(rows[r.team])rows[r.team].cap+=p.contract.hit*r.fraction;
 }
 let season=contractSeason(s);for(let b of s.buyoutLedger||[])if(rows[b.team]&&season>=b.startSeason&&season<b.startSeason+b.horizon)rows[b.team].cap+=b.annualCharges?.[season-b.startSeason]??b.annualCharge;
 return Object.values(rows);
}
function cpuViolations(s){return cpuRosterRows(s).filter(x=>x.active.length>23||missingRosterSlots(x.active)||x.cap>s.salaryCap+.01);}
// A cap-constrained existing roster cannot always be repaired by burying salary
// (only the buried exemption is freed). Try an ordinary, value-checked hockey
// trade for a cheaper same-position player before halting the simulation.
function cpuCapReliefTrade(s,tid){
 if(!tradeWindowOpen(s)||tid===s.club)return false;
 // Snapshot the NHL once, not once per club/player/pick hypothesis.
 // There are no mutations while candidates are evaluated; ordinary trade
 // execution rechecks every constraint against the actual current world.
 let plans=cpuRosterRows(s).map(x=>{let r=capacityReservation(s,x.tid);return {...x,payroll:round(x.cap,3)+r.cap,contracts:x.contracts+r.count,reservedActive:r.count,need:teamNeeds(s,x.tid,x.active)};});
 let plan=plans.find(x=>x.tid===tid);if(!plan)return false;
 let need=plan.payroll+missingRosterSlots(plan.active)*leagueMinimum(s)-s.salaryCap;if(need<=.01)return false;
 const movable=p=>underContract(s,p)&&!p.injury&&!p.contract.nmc&&!p.contract.noMovement&&!pendingWaiver(s,p.id)&&!pendingOfferSheet(s,p.id)&&!pendingArbitration(s,p.id);
 let minimumSaving=Math.min(need,Math.max(.5,leagueMinimum(s))),outgoing=plan.active.filter(p=>movable(p)&&ownerHit(p)>leagueMinimum(s)+minimumSaving);
 let buyers=plans.filter(x=>x.tid!==tid&&x.payroll<s.salaryCap-minimumSaving).sort((a,b)=>a.payroll-b.payroll||a.tid.localeCompare(b.tid));
 let ranks=new Map(standings(s).map((t,i)=>[t.id,i])),sellerValues=new Map(),candidates=[];
 const sellerValue=p=>{if(!sellerValues.has(p.id))sellerValues.set(p.id,playerValue(s,p,tid,plan.need));return sellerValues.get(p.id);};
 for(let b of buyers){
  const picks=s.teams[b.tid].picks.filter(k=>k.year<=s.year+3&&!pickReserved(s,k.id)).map(k=>({k,sv:pickValue(s,k,tid,ranks),bv:pickValue(s,k,b.tid,ranks)})).sort((a,b)=>b.sv-a.sv);
  const partners=b.active.filter(movable).map(q=>({q,qv:sellerValue(q),bq:playerValue(s,q,b.tid,b.need)})),pref=cpuPayrollTarget(s,b.tid),missing=missingRosterSlots(b.active)*leagueMinimum(s);
  for(let p of outgoing){
   let pv=sellerValue(p),bv=playerValue(s,p,b.tid,b.need);
   if(retentionRows(p).some(r=>r.team===b.tid&&regularClock(s)-r.clock<198))continue;
   for(let {q,qv,bq} of partners){
    if(groupOf(q)!==groupOf(p)||retentionRows(q).some(r=>r.team===tid&&regularClock(s)-r.clock<198))continue;
    let saving=ownerHit(p)-ownerHit(q);if(saving<minimumSaving-.001||b.payroll+saving+missing>s.salaryCap+.001)continue;
    let over=Math.max(0,b.payroll+saving-pref.target)-Math.max(0,b.payroll-pref.target);
    let threshold=1.04+(q.ovr>=88&&!q.request&&!q.listed?.12:0)+(over>0?Math.min(.18,over/s.salaryCap*(pref.window==='Rebuilding'?1.8:1.2)):0);
    let received=[q.id],sv=qv,cost=bq,limit=bv/threshold;
    for(let k of picks){if(sv>=pv*.85||received.length>=3)break;if(cost+k.bv<=limit+.001){received.push(k.k.id);sv+=k.sv;cost+=k.bv;}}
    if(sv<pv*.83||cost>limit+.001)continue;
    // Prefer materially reducing the shortfall with limited on-ice loss;
    // the receiving club must still accept the actual value and legal checks.
    let score=Math.min(saving,need)/(1+.07*Math.max(0,p.ovr-q.ovr)+.035*Math.max(0,p.age<25?p.pot-p.ovr:0));
    candidates.push({p,q,b,received,saving,score});
   }
  }
 }
 candidates.sort((a,b)=>b.score-a.score||b.saving-a.saving||a.p.id.localeCompare(b.p.id)||a.q.id.localeCompare(b.q.id));
 // Bound expensive full validation; smaller candidate evaluation above has
 // already ruled out incompatible, unaffordable and insufficient-value deals.
 for(let x of candidates.slice(0,24)){
  let result=executeTrade(s,tid,x.b.tid,[x.p.id],x.received,true);
  if(result.accepted){recordTransaction(s,'cap-relief-trade',x.p,tid,x.b.tid,{saving:round(x.saving,3),replacementId:x.q.id});return true;}
 }
 return false;
}
// A saved franchise can inherit a CPU club many millions over the ceiling.
// In camp only, allow a modeled compliance buyout (outside the normal window
// for CPU saves, not a claim about NHL rules). It uses the same unconditional
// waivers, guaranteed cash/dead-cap schedule, and eligibility restrictions.
// Never affect the human team or waive compliance by inventing cap relief.
function cpuComplianceBuyout(s,tid,throughDay=s.day+1){
 if(tid===s.club||!phaseOffseason(s))return false;
 let plan=cpuRosterPlan(s,tid),need=plan.payroll+missingRosterSlots(plan.active)*leagueMinimum(s)-s.salaryCap;
 if(need<=.01)return false;
 let choices=Object.values(s.players).filter(p=>underContract(s,p)&&organization(s,p)===tid&&!pendingOfferSheet(s,p.id)&&!pendingArbitration(s,p.id)).map(p=>{
  let q=buyoutQuote(s,p.id,tid,true);
  if(!q.ok)return null;
  let active=p.team===tid,missing=active?missingRosterSlots(plan.active.filter(x=>x!==p))-missingRosterSlots(plan.active):0;
  let saving=q.capSavings-missing*leagueMinimum(s);
  if(saving<=.05)return null;
  // Prefer surplus/buried contracts and inefficient veteran cap hits;
  // protect valuable core players where alternatives exist.
  let cost=active?Math.max(1,p.ovr-68):1+Math.max(0,p.ovr-75)*.25;
  let score=Math.min(saving,need+.5)/(1+cost*.15+(p.age<=24&&p.pot>=85?5:0));
  return {p,q,saving,score};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||b.saving-a.saving||a.p.id.localeCompare(b.p.id));
 let x=choices[0];if(!x)return false;
 x.q.compliance=true;
 if(!placeWaivers(s,x.p,tid,'buyout',null,x.q))return false;
 resolveWaivers(s,throughDay);
 recordTransaction(s,'cpu-cap-compliance',x.p,tid,null,{reason:'Offseason cap compliance; normal buyout/waiver accounting',estimatedSaving:round(x.saving,3)});
 event(s,'cap','CPU cap compliance',clubLabel(s,tid)+' placed '+x.p.name+' on unconditional waivers to meet the salary ceiling. If unclaimed, the contract is bought out with normal dead-cap charges.',x.p.id,'WORLD','info');
 return true;
}
function* repairCpuRosterSteps(s,throughDay=s.day+1){
 // Progress yields only at safe boundaries. The synchronous simulation API
 // drains this generator; browser camp preparation schedules each step.
 let bad=cpuViolations(s);
 const camp=phaseOffseason(s);
 for(let pass=0;bad.length&&pass<(camp?26:4);pass++){
  let label='Cap and roster compliance · round '+(pass+1)+' · '+bad.length+' clubs remaining';
  for(let x of bad){reviewClub(s,x.tid,{trim:true,repair:true});yield {stage:label,detail:clubLabel(s,x.tid)+' · roster review'};}
  resolveWaivers(s,throughDay);yield {stage:label,detail:'Resolve waivers'};
  for(let x of bad){fillRoster(s,x.tid);yield {stage:label,detail:clubLabel(s,x.tid)+' · fill roster vacancies'};}
  for(let x of cpuViolations(s))if(x.cap+missingRosterSlots(x.active)*leagueMinimum(s)>s.salaryCap+.01){
   let traded=cpuCapReliefTrade(s,x.tid);
   if(!traded&&camp)cpuComplianceBuyout(s,x.tid,throughDay);
   yield {stage:label,detail:clubLabel(s,x.tid)+' · salary commitments'};
  }
  let next=cpuViolations(s);if(!next.length)return [];
  if(next.length===bad.length&&next.every((x,i)=>x.tid===bad[i].tid&&x.active.length===bad[i].active.length&&Math.abs(x.cap-bad[i].cap)<.001&&missingRosterSlots(x.active)===missingRosterSlots(bad[i].active)))break;
  bad=next;
 }
 return cpuViolations(s);
}
function drainSteps(iterator){let item;do{item=iterator.next();}while(!item.done);return item.value;}
function repairCpuRosters(s,throughDay=s.day+1){return drainSteps(repairCpuRosterSteps(s,throughDay));}
function cpuRosterBlock(s,bad){
 return 'CPU roster repair could not complete: '+bad.map(x=>clubLabel(s,x.tid)+' ('+rosterStatus(s,x.tid).issues.join('; ')+')').join(' · ')+'. Existing guaranteed contracts are preserved; resolve cap/roster issues before simulation.';
}
function* nextSeasonSteps(s){if(s.phase!=='free-agency'&&s.phase!=='offseason')return false;
 yield {stage:"Preparing next season",detail:"Resolve unsigned player rights and contract obligations"};expireDraftRights(s,s.year+1,9,25);processOfferSheets(s,dayOf(s,9,25));if((s.offerSheets||[]).some(x=>x.status==='pending')){s.advanceBlock='Resolve pending offer sheets before opening camp.';return false;}processRfaMarket(s,dayOf(s,9,25));if((s.arbitrations||[]).some(a=>['filed','award-due'].includes(a.status))){s.advanceBlock='Register outstanding arbitration awards before opening camp.';return false;}
 // Human signings are never silently made by the CPU; the UI exposes explicit auto-fill.
 resolveWaivers(s,s.day+1);let issues=rosterStatus(s,s.club).issues;if(issues.length){s.advanceBlock=issues.join(' ');return false;}delete s.advanceBlock;for(let pass=0;pass<2;pass++){for(let tid of s.leagues.PRO.teams){reviewClub(s,tid);yield {stage:"Review NHL depth charts",detail:clubLabel(s,tid)+" · pass "+(pass+1)+"/2"};}resolveWaivers(s,s.day+1);yield {stage:"Review NHL depth charts",detail:"Resolve pending waivers"};}let bad=yield* repairCpuRosterSteps(s);if(bad.length){s.advanceBlock=cpuRosterBlock(s,bad);return false;}
 yield {stage:"Archiving completed season",detail:"Draft results, team records, and schedule"};s.draftHistory??={};if(s.draftLog.length)s.draftHistory[s.year+1]=s.draftLog.map(x=>({...x}));
 s.seasonArchives??={};s.seasonArchives[s.year]={results:s.results.filter(g=>g.playoff||g.home===s.club||g.away===s.club),schedule:s.schedule.filter(g=>g.home===s.club||g.away===s.club),leagueRecords:Object.fromEntries(Object.values(s.leagues).map(l=>[l.id,l.teams.map(id=>({id,record:{...s.teams[id].record,last:[...(s.teams[id].record.last||[])]}}))]))};

 for(let t of Object.values(s.teams).filter(t=>t.league!=='PRO')){let l=s.leagues[t.league],target=21,existing=roster(s,t.id),count=existing.length,counts={F:0,D:0,G:0};for(let p of existing)counts[groupOf(p)]++;
 while(count<target){let youth=l.level==='Junior',age=youth?ri(s,16,18):l.level==='College'?ri(s,18,20):ri(s,20,28),ovr=youth?ri(s,48,70):ri(s,59,76),pos=intakePosition(s,counts),p=makePlayer(s,t,pos,age,ovr,clamp(ovr+ri(s,5,25),ovr,96),true);counts[groupOf(p)]++;if(youth)p.draftYear=s.year+1+(age<=16?3:age===17?2:1);if(t.league==='DEV'){p.contract={hit:.12,years:1,scope:'AHL-only',type:'minor-only'};p.rights=null;}s.players[p.id]=p;count++;}yield {stage:"Prepare development leagues",detail:clubLabel(s,t.id)};}
 yield {stage:"Open season",detail:"Generate schedule and initialize new season statistics"};resolveWaivers(s,s.day+1);s.year++;s.leagues.PRO.games=84;refreshMarket(s);initializeSeason(s);event(s,'season','New season begins',`Welcome to the ${s.year}–${String(s.year+1).slice(2)} season. The salary ceiling is $${s.salaryCap.toFixed(1)}M.`,null,s.club,'alert');return true;}
function nextSeason(s){return drainSteps(nextSeasonSteps(s));}
function setUsage(s,pid,usage){let p=s.players[pid];if(!p||p.team!==s.club||!['Auto','Top line','Depth'].includes(usage))return false;p.usage=usage;return true;}
const ROSTER_GROUPS={F:12,D:6,G:2};
const groupOf=p=>p.pos==='G'?'G':p.pos==='D'?'D':'F';
const clubLabel=(s,tid)=>s.teams[tid].city+' '+s.teams[tid].name;
const groupCount=(list,g)=>list.filter(p=>groupOf(p)===g).length;
function statsForLeague(s,p,league){
 const current=p.leagueStats?.[league]; if(current)return current;
 if(p.clubStats&&Object.keys(p.clubStats).length){let out=stats();for(let [id,st] of Object.entries(p.clubStats))if(s.teams[id]?.league===league)for(let k of Object.keys(out))out[k]+=(st[k]||0);return out;}
 return s.teams[p.team]?.league===league?p.stats||stats():stats();
}
function historyLeagueStats(s,h,league){
 if(h.leagueStats?.[league])return h.leagueStats[league];
 if(h.clubStats&&Object.keys(h.clubStats).length){let out=stats();for(let [id,st] of Object.entries(h.clubStats))if(s.teams[id]?.league===league)for(let k of Object.keys(out))out[k]+=(st[k]||0);return out;}
 return s.teams[h.team]?.league===league?h.stats||stats():stats();
}
function seedWaiverHistory(s,data){
 if(!data?.historical)return;
 for(let p of Object.values(s.players)){if(!p.birthDate||p.preSimNhlGp!=null)continue;let h=data.historical,identity=h.players[sourceIdentity(p.name,p.birthDate)]||h.players[h.aliases[sourceIdentity(p.name,p.birthDate)]];
 if(!identity||identity.dob!==p.birthDate||p.nhlId&&String(p.nhlId)!==String(identity.nhlId))continue;
 let rows=identity.rows.filter(r=>r[0]<=2025&&r[1]==='NHL'&&(r[3]==='Regular'||r[3]==='Playoffs'));p.preSimNhlGp=rows.reduce((n,r)=>n+(Number(r[5])||0),0);
 let regular=rows.filter(r=>r[3]==='Regular'&&r[5]>0);if(regular.length)p.preSimNhlSeason=Math.min(...regular.map(r=>r[0]));
 }
}
function nhlCareerGp(s,p){
 let archived=(p.history||[]).reduce((n,h)=>n+(historyLeagueStats(s,h,'PRO').gp||0)+(h.playoffStats?.gp&&s.teams[h.team]?.league==='PRO'?h.playoffStats.gp:0),0);
 let currentArchived=(p.history||[]).some(h=>h.year===s.year);return (p.preSimNhlGp||0)+archived+(currentArchived?0:(statsForLeague(s,p,'PRO').gp||0)+(s.teams[p.team]?.league==='PRO'?p.playoffStats?.gp||0:0));
}
function pendingWaiver(s,pid){return (s.waivers||[]).find(w=>w.playerId===pid&&w.status==='pending')||null;}
function waiverStatus(s,p){
 if(!underContract(s,p))return {exempt:true,label:'Not an NHL contract',estimated:false};
 if(pendingWaiver(s,p.id))return {exempt:false,label:'On waivers',pending:true,estimated:false};
 let gp=nhlCareerGp(s,p),clear=p.waiverClearance;
 if(clear&&gp-clear.gp<10&&(p.nhlRosterDays||0)-clear.days<30)return {exempt:true,label:'Previously cleared waivers',estimated:false,gp};
 let season=contractSeason(s),known=p.firstNhlContract,first=known;
 // Imported starting contracts do not establish the first signing date.
 if(!first){let h=(p.history||[]).find(h=>['PRO','DEV'].includes(s.teams[h.team]?.league));if(h)first={season:h.year,age:h.age};
 else if(Number.isFinite(p.preSimNhlSeason))first={season:p.preSimNhlSeason,age:Math.max(18,p.age-(season-p.preSimNhlSeason))};
 else if(p.age<=23)first={season:season-Math.max(0,p.age-19),age:Math.min(p.age,19)};
 else first={season:season-1,age:Math.max(25,p.age-1)};}
 let a=clamp(first.age||p.age,18,25),table=p.pos==='G'?{18:[6,80],19:[5,80],20:[4,80],21:[4,60],22:[4,60],23:[3,60],24:[2,60],25:[1,Infinity]}:{18:[5,160],19:[4,160],20:[3,160],21:[3,80],22:[3,70],23:[3,60],24:[2,60],25:[1,Infinity]},[years,games]=table[a]||table[25],elapsed=Math.max(0,season-first.season);
 // First signing at 18/19 shortens exemption after an 11+ NHL game season.
 if(a<=19&&((p.history||[]).some(h=>historyLeagueStats(s,h,'PRO').gp>=11)||statsForLeague(s,p,'PRO').gp>=11))years=Math.min(years,p.pos==='G'?4:3);
 let exempt=elapsed<years&&gp<games;return {exempt,label:exempt?'Waiver exempt':'Waivers required',estimated:!known||!!p.real,gp,yearsRemaining:Math.max(0,years-elapsed)};
}
function canRecall(s,p,tid,allowTemporary=false){
 const t=s.teams[tid];if(!p||!t||(p.team!==t.affiliate&&!(p.contract?.nhlLoan&&phaseOffseason(s)))||!underContract(s,p)||p.rights!==tid||pendingWaiver(s,p.id))return false;
 if((!allowTemporary||(!phaseOffseason(s)&&capacityReservation(s,tid).count>0))&&roster(s,tid).length+capacityReservation(s,tid).count>=23)return false;
 return cap(s,tid)+capacityReservation(s,tid).cap+ownerHit(p)-chargeAt(s,p,p.contract.nhlLoan?'LOAN':'AHL')<=s.salaryCap*((allowTemporary&&phaseOffseason(s)&&!capacityReservation(s,tid).count)?1.10:1)+.011;
}
function recall(s,p,tid,allowTemporary=false,reason='Roster recall'){
 if(!canRecall(s,p,tid,allowTemporary))return false;let from=p.team;p.team=tid;if(p.contract.nhlLoan)p.contract.nhlLoan=false;p.rosterMove={season:contractSeason(s),day:s.day,type:'recall'};
 if(p.ahlBlockedWeeks){p.ahlBlockedWeeks=0;p.morale=clamp(p.morale+8,0,100);if(p.ahlOpportunityRequest){p.request=false;p.listed=false;delete p.ahlOpportunityRequest;}}
 recordTransaction(s,'call-up',p,from,tid,{reason});p.events.push({year:s.year,day:s.day,text:'Called up to '+s.teams[tid].abbr+' · '+reason});
 if(tid!==s.club&&p.ovr>=85)event(s,'roster','NHL promotion',p.name+' ('+p.ovr+' OVR) recalled by '+clubLabel(s,tid)+'. '+reason,p.id,'WORLD','info');return true;
}
function assignMinor(s,p,tid,reason='Roster assignment'){
 let t=s.teams[tid];if(!p||p.team!==tid||!underContract(s,p)||!t.affiliate)return false;let from=p.team,returnJunior=p.contract?.juniorLoanClub&&p.age<20;p.team=returnJunior?p.contract.juniorLoanClub:t.affiliate;p.contract.nhlLoan=!!returnJunior;p.morale=clamp(p.morale-4,0,100);p.rosterMove={season:contractSeason(s),day:s.day,type:'assignment'};
 recordTransaction(s,'assigned-to-affiliate',p,from,p.team,{reason});p.events.push({year:s.year,day:s.day,text:'Assigned to '+clubLabel(s,p.team)+' · '+reason});return true;
}
function buyoutQuote(s,pid,tid=s.club,compliance=false){
 let p=s.players[pid];if(!p||!underContract(s,p)||organization(s,p)!==tid)return {ok:false,reason:'A signed contract owned by this club is required.'};
 if((s.phase!=='resign'||s.day>dayOf(s,6,30))&&!(compliance&&tid!==s.club&&phaseOffseason(s)))return {ok:false,reason:'Buyouts are available during the June 26–30 re-signing window.'};
 if(pendingWaiver(s,pid))return {ok:false,reason:'Player already on waivers.'};if(retentionRows(p).length||p.contract.signedExtension)return {ok:false,reason:'Retained contracts and signed extensions are not supported by this buyout model.'};
 if(p.contract.nhlLoan)return {ok:false,reason:'Loaned ELC buyouts are not supported.'};
 if(p.contract.startAge>=35||p.age>=35&&!Number.isFinite(p.contract.startAge))return {ok:false,reason:'35+ contract relief cannot be verified; buyout unavailable.'};
 if(p.injury)return {ok:false,reason:'Injured player buyout is not supported.'};if(p.contract.noMovement||p.contract.nmc)return {ok:false,reason:'Known no-movement restriction requires a waiver consent workflow.'};
 let startSeason=contractSeason(s),term=p.contract.years,base=[],hits=[],estimated=false;
 for(let i=0;i<term;i++){let y=startSeason+i,h=p.contract.capHitUsdBySeason?.[y],b=p.contract.baseSalaryUsdBySeason?.[y];hits.push(Number.isFinite(h)?h/1e6:p.contract.hit);if(Number.isFinite(b))base.push(b/1e6);else{base.push(hits[i]);estimated=true;}}
 let fraction=p.age>=26?2/3:1/3,horizon=term*2,cost=base.reduce((a,b)=>a+b,0)*fraction,annualCharge=cost/horizon,annualCharges=Array.from({length:horizon},(_,i)=>round(i<term?hits[i]-base[i]+annualCharge:annualCharge,3));
 return {ok:true,team:tid,playerId:pid,name:p.name,startSeason,horizon,annualCharge:round(annualCharge,3),annualCharges,term,cost:round(cost,3),estimated,capSavings:round((p.team===tid?ownerHit(p):chargeAt(s,p,'AHL'))-annualCharges[0],3),oldHit:p.contract.hit};
}
function placeWaivers(s,p,tid,mode='assign',promotionId=null,quote=null){
 if(!p||!underContract(s,p)||organization(s,p)!==tid||pendingWaiver(s,p.id))return false;
 s.waivers??=[];let w={id:'w'+((s.nextWaiver||0)+1),playerId:p.id,team:tid,mode,year:s.year,day:s.day,dueDay:s.day+1,status:'pending',claims:[],promotionId,quote};s.nextWaiver=(s.nextWaiver||0)+1;s.waivers.push(w);
 recordTransaction(s,mode==='buyout'?'buyout-waivers':'waived',p,tid,tid,{waiverId:w.id,promotionId});
 let subject=mode==='buyout'?'Unconditional buyout waivers':'Placed on waivers';if(tid===s.club||p.ovr>=80)event(s,'waiver',subject,p.name+' ('+p.ovr+' OVR) is available for claims until '+date(s,w.dueDay)+'.',p.id,tid===s.club?tid:'WORLD','alert');return true;
}
function waiverClaimCheck(s,w,tid=s.club,cache=null){
 let p=s.players[w?.playerId];if(!w||w.status!=='pending'||!p||!underContract(s,p)||organization(s,p)!==w.team||tid===w.team||s.teams[tid]?.league!=='PRO')return {ok:false,reason:'Player is not available to this club.'};
 if(retentionRows(p).some(r=>r.team===tid&&regularClock(s)-r.clock<198))return {ok:false,reason:'Cannot reacquire retained contract within modeled waiting period.'};
 let data=cache?.[tid],reserve=capacityReservation(s,tid);if((data?.active.length??roster(s,tid).length)+reserve.count>=23)return {ok:false,reason:clubLabel(s,tid)+' has no active roster spot.'};if((data?.contracts??contractCount(s,tid))+reserve.count>=50)return {ok:false,reason:clubLabel(s,tid)+' has no signed contract slot.'};if((data?.payroll??cap(s,tid))+reserve.cap+ownerHit(p)>s.salaryCap+.011)return {ok:false,reason:clubLabel(s,tid)+' has insufficient cap room.'};if(tid!==s.club&&!cpuFit(s,{tid,active:data?.active??roster(s,tid),contracts:(data?.contracts??contractCount(s,tid))+reserve.count,payroll:(data?.payroll??cap(s,tid))+reserve.cap,reservedActive:reserve.count},p,ownerHit(p)))return {ok:false,reason:clubLabel(s,tid)+' must reserve space for its positional vacancies.'};return {ok:true,reason:'Eligible to submit claim.'};
}
function claimWaiver(s,wid,tid=s.club){
 let w=(s.waivers||[]).find(x=>x.id===wid),check=waiverClaimCheck(s,w,tid);if(!check.ok)return check;
 if(!w.claims.includes(tid))w.claims.push(tid);return {ok:true,reason:'Claim submitted; priority determines the acquiring club.'};
}
function withdrawWaiverClaim(s,wid,tid=s.club){let w=(s.waivers||[]).find(x=>x.id===wid&&x.status==='pending');if(!w)return false;w.claims=w.claims.filter(x=>x!==tid);return true;}
function waiverPriority(s,tid){
 let old=(s.history||[]).findLast(h=>h.year<=s.year-(s.phase==='regular'?1:0))?.standings?.find(x=>x.id===tid),record=s.phase==='regular'&&s.day>=dayOf(s,11,1,s.year)?s.teams[tid].record:(old?.record||old||s.teams[tid].record);return record.gp?record.pts/(record.gp*2):.5;
}
function resolveWaivers(s,throughDay=s.day){
 let due=(s.waivers||[]).filter(w=>w.status==='pending'&&w.year===s.year&&w.dueDay<=throughDay);if(!due.length)return 0;let done=0,cache={};const refresh=tid=>cache[tid]={active:roster(s,tid),contracts:contractCount(s,tid),payroll:cap(s,tid)};for(let tid of s.leagues.PRO.teams)refresh(tid);for(let w of due){
 let p=s.players[w.playerId];if(!p||!underContract(s,p)||organization(s,p)!==w.team){w.status='cancelled';continue;}
 // CPU clubs place claims only when the contract improves their NHL roster.
 let bids=new Set(w.claims||[]);for(let tid of s.leagues.PRO.teams){if(tid===s.club||tid===w.team||!waiverClaimCheck(s,w,tid,cache).ok)continue;let list=cache[tid].active.filter(x=>groupOf(x)===groupOf(p)).sort((a,b)=>b.ovr-a.ovr),min=ROSTER_GROUPS[groupOf(p)],cut=list[min-1]?.ovr??70;
 if((list.length<min&&p.ovr>=72||p.ovr>=Math.max(78,cut+2))&&(!p.injury)&&ownerHit(p)<=Math.max(leagueMinimum(s),marketAsk(p,s))*1.15){
  let reserve=capacityReservation(s,tid),plan={tid,active:cache[tid].active,payroll:cache[tid].payroll+reserve.cap};
  if(cpuStrategicFit(s,plan,p,ownerHit(p)))bids.add(tid);
 }}
 let eligible=[...bids].filter(tid=>waiverClaimCheck(s,w,tid,cache).ok).sort((a,b)=>waiverPriority(s,a)-waiverPriority(s,b)||a.localeCompare(b));let winner=eligible[0];
 if(winner){w.status='claimed';w.winner=winner;p.team=winner;p.rights=winner;p.waiverClearance=null;p.rosterMove={season:contractSeason(s),day:s.day,type:'claim'};p.morale=clamp(p.morale+6,0,100);p.request=false;p.listed=false;p.ahlBlockedWeeks=0;delete p.ahlOpportunityRequest;
 recordTransaction(s,'waiver-claim',p,w.team,winner,{waiverId:w.id});p.events.push({year:s.year,day:s.day,text:'Claimed on waivers by '+s.teams[winner].abbr});if(w.team===s.club||winner===s.club||p.ovr>=80)event(s,'waiver','Waiver claim completed',p.name+' claimed by '+clubLabel(s,winner)+' from '+clubLabel(s,w.team)+'.',p.id,w.team===s.club||winner===s.club?s.club:'WORLD','alert');
 }else if(w.mode==='buyout'){w.status='bought-out';let q=w.quote;let former=p.team;s.buyoutLedger??=[];s.buyoutLedger.push({...q,waiverId:w.id});putOnMarket(s,p,'UFA',null);p.lastContractHit=q.oldHit;p.lastBuyout={team:w.team,season:q.startSeason};p.request=false;p.listed=false;recordTransaction(s,'buyout',p,w.team,null,{waiverId:w.id,oldTeam:former,annualCharges:q.annualCharges,horizon:q.horizon});p.events.push({year:s.year,day:s.day,text:'Contract bought out by '+s.teams[w.team].abbr});if(w.team===s.club)event(s,'contract','Contract bought out',p.name+' cleared waivers. Buyout charges are now in the cap ledger.',p.id,s.club,'alert');
 }else{w.status='cleared';p.waiverClearance={gp:nhlCareerGp(s,p),days:p.nhlRosterDays||0};assignMinor(s,p,w.team,'Cleared waivers');recordTransaction(s,'waivers-cleared',p,w.team,w.team,{waiverId:w.id});if(w.team===s.club)event(s,'waiver','Waivers cleared',p.name+' cleared waivers and was assigned to the affiliate.',p.id,s.club,'info');}
 w.resolvedDay=throughDay;done++;
 if(w.promotionId&&w.team!==s.club){let prospect=s.players[w.promotionId];if(prospect)recall(s,prospect,w.team,false,'Earned promotion after roster move');}if(w.freeAgentId&&w.team!==s.club){let fa=s.players[w.freeAgentId],offer=w.signingOffer;if(fa&&!fa.retired&&offer&&(marketEligible(s,fa)||prospectRights(s,fa))&&(!fa.rights||fa.rights===w.team))cpuSign(s,{...cpuRosterPlan(s,w.team),upgradeFrom:p},fa,offer.hit,offer.years,'NHL',true);}refresh(w.team);if(winner)refresh(winner);
 }
 return done;
}
function requestBuyout(s,pid,tid=s.club){let q=buyoutQuote(s,pid,tid);if(!q.ok)return q;return placeWaivers(s,s.players[pid],tid,'buyout',null,q)?{ok:true,reason:'Placed on unconditional waivers. Buyout executes only if unclaimed.',quote:q}:{ok:false,reason:'Could not place player on waivers.'};}
function callUp(s,pid){return recall(s,s.players[pid],s.club,true,'GM recall');}
function sendDown(s,pid){let p=s.players[pid];if(!p||p.team!==s.club||!underContract(s,p)||pendingWaiver(s,pid)||p.injury||p.contract.nmc||p.contract.noMovement)return false;return waiverStatus(s,p).exempt?assignMinor(s,p,s.club,'GM assignment'):placeWaivers(s,p,s.club);}
function ahlReadiness(s,p){
 let st=statsForLeague(s,p,'DEV');if(st.gp<12){let h=(p.history||[]).filter(h=>h.year<s.year||phaseOffseason(s)).findLast(h=>historyLeagueStats(s,h,'DEV').gp>=20);if(h)st=historyLeagueStats(s,h,'DEV');}
 let form=0;if(p.pos==='G'&&st.sa>=200)form=clamp(((1-st.ga/st.sa)-.905)*35,-1.25,2);else if(st.gp>=15)form=clamp((st.pts/st.gp-(p.pos==='D'?.42:.68))*1.6,-.8,2);
 return p.ovr+form+(p.age<=24&&p.pot>=p.ovr+4?.65:0)+Math.min(1,(p.ahlBlockedWeeks||0)*.15);
}
function recentMove(s,p){return p.rosterMove?.season===contractSeason(s)&&s.day>=p.rosterMove.day&&s.day-p.rosterMove.day<14;}
function reviewClub(s,tid,{trackBlocked=false,trim=true,repair=false}={}){
 if(tid===s.club||s.teams[tid]?.league!=='PRO')return {promoted:0,waived:0};
 let active=roster(s,tid),affiliate=roster(s,s.teams[tid].affiliate),pending=(s.waivers||[]).filter(w=>w.status==='pending'&&w.team===tid),reserved=new Set(pending.map(w=>w.promotionId)),handled=new Set(pending.map(w=>w.playerId)),promoted=0,waived=0,payroll=cap(s,tid);
 let planned=()=>active.filter(x=>!handled.has(x.id)).concat([...reserved].map(id=>s.players[id]).filter(p=>p&&p.team===s.teams[tid].affiliate));
 let fit=p=>cpuFit(s,{tid,active,payroll,contracts:0},p,ownerHit(p),'NHL',true);
 function promote(p,reason){if(recall(s,p,tid,false,reason)){active.push(p);affiliate=affiliate.filter(x=>x!==p);payroll+=ownerHit(p)-chargeAt(s,p,p.contract.nhlLoan?'LOAN':'AHL');promoted++;return true;}return false;}
 function demote(p,replacement=null,reason='Depth chart reassessment'){
  if(p.injury||p.contract.nmc||p.contract.noMovement||handled.has(p.id))return false;
  // Never remove a minimum-position player without a planned replacement of that group.
  if(groupCount(planned(),groupOf(p))<=ROSTER_GROUPS[groupOf(p)]&&(!replacement||groupOf(replacement)!==groupOf(p)))return false;
  handled.add(p.id);
  if(waiverStatus(s,p).exempt){if(!assignMinor(s,p,tid,reason))return false;active=active.filter(x=>x!==p);if(!p.contract.nhlLoan)affiliate.push(p);payroll-=ownerHit(p)-chargeAt(s,p,p.contract.nhlLoan?'LOAN':'AHL');if(replacement)promote(replacement,reason);return true;}
  if(placeWaivers(s,p,tid,'assign',replacement?.id||null)){waived++;if(replacement)reserved.add(replacement.id);return true;}return false;
 }
 let candidates=affiliate.filter(p=>underContract(s,p)&&!p.injury&&!reserved.has(p.id)).sort((a,b)=>ahlReadiness(s,b)-ahlReadiness(s,a)||b.ovr-a.ovr||a.id.localeCompare(b.id));
 // Fix structural cap/roster overages without giving away core assets.
 if(trim){for(let p of [...active].sort((a,b)=>(a.ovr-b.ovr)||(ownerHit(b)-ownerHit(a)))){let plan=planned(),missing=missingRosterSlots(plan),excess=plan.length+missing>23,anticipated=payroll-active.filter(x=>handled.has(x.id)).reduce((n,x)=>n+Math.min(ownerHit(x),buriedLimit(s)),0)+[...reserved].map(id=>s.players[id]).filter(p=>p&&p.team===s.teams[tid].affiliate).reduce((n,p)=>n+Math.min(ownerHit(p),buriedLimit(s)),0),over=anticipated+missing*leagueMinimum(s)>s.salaryCap+.01;if(!excess&&!over)break;if(groupCount(plan,groupOf(p))<=ROSTER_GROUPS[groupOf(p)]||over&&ownerHit(p)-chargeAt(s,p,p.contract.nhlLoan?'LOAN':'AHL')<.05)continue;demote(p,null,over?'Cap compliance and positional reserve':'Active roster limit');}}
 // Fill positional vacancies first. The 12 forwards are interchangeable for roster legality.
 for(let [group,min] of Object.entries(ROSTER_GROUPS)){
  while(groupCount(planned(),group)<min){let p=candidates.find(x=>x.team===s.teams[tid].affiliate&&groupOf(x)===group&&!reserved.has(x.id)&&(repair||!recentMove(s,x))&&(active.length>=23?payroll+Math.min(ownerHit(x),buriedLimit(s))<=s.salaryCap+buriedLimit(s)+.011:fit(x)));if(!p)break;
   if(active.length<23){if(!promote(p,'NHL lineup vacancy'))break;}
   else{let out=active.filter(x=>groupCount(active,groupOf(x))>ROSTER_GROUPS[groupOf(x)]&&!handled.has(x.id)&&!x.injury&&!recentMove(s,x)).sort((a,b)=>a.ovr-b.ovr)[0];if(!out||!demote(out,p,'NHL positional need'))break;if(reserved.has(p.id))break;}
  }
 }
 for(let p of candidates){
  if(p.team!==s.teams[tid].affiliate||reserved.has(p.id)||recentMove(s,p))continue;let group=groupOf(p),min=ROSTER_GROUPS[group],depth=active.filter(x=>groupOf(x)===group&&!x.injury).sort((a,b)=>b.ovr-a.ovr),cut=depth[min-1]?.ovr??70,score=ahlReadiness(s,p);
  // Do not promote merely to sit in the press box; young goalies benefit from AHL starts.
  let ready=p.ovr>=75&&(p.ovr>=85&&p.ovr>=cut||p.ovr>=cut+1&&score>=cut+1.5||p.age<=24&&p.ovr>=cut&&score>=cut+2.0||depth.length<min);
  if(!ready&&!(p.ovr>=82&&trackBlocked))continue;
  let move=false;if(ready&&active.length<23&&fit(p))move=promote(p,'Earned NHL role through ratings and AHL performance');
  else if(ready){let out=active.filter(x=>groupOf(x)===group&&!handled.has(x.id)&&!x.injury&&!recentMove(s,x)&&(x.ovr+2<=p.ovr||p.age<=24&&p.ovr>=x.ovr&&score>=x.ovr+2.25)&&cpuFit(s,{tid,active:active.filter(q=>q!==x),payroll:payroll-Math.min(ownerHit(x),buriedLimit(s)),contracts:0},p,ownerHit(p),'NHL',true)).sort((a,b)=>a.ovr-b.ovr||ownerHit(b)-ownerHit(a))[0];if(out)move=demote(out,p,'NHL-ready prospect replaces lower-rated depth');}
  if(!move&&trackBlocked&&p.ovr>=82){p.ahlBlockedWeeks=(p.ahlBlockedWeeks||0)+1;if(p.ahlBlockedWeeks>=5&&!p.request){p.morale=clamp(p.morale-12,0,100);p.trust=clamp(p.trust-15,0,100);p.request=true;p.listed=true;p.ahlOpportunityRequest=true;p.events.push({year:s.year,day:s.day,text:'Requested NHL opportunity after extended minor-league assignment'});event(s,'roster','Prospect wants NHL opportunity',p.name+' is seeking an NHL role after repeated AHL assignment despite strong readiness.',p.id,'WORLD','info');}}
 }
 return {promoted,waived};
}
function shopBlockedProspect(s){
 if(!tradeWindowOpen(s)||s.phase!=='regular')return false;
 let stuck=Object.values(s.players).filter(p=>p.ahlBlockedWeeks>=5&&p.ovr>=82&&!p.injury&&!recentMove(s,p)&&s.teams[p.team]?.league==='DEV'&&underContract(s,p)&&organization(s,p)!==s.club&&!pendingWaiver(s,p.id)&&!s.waivers?.some(w=>w.status==='pending'&&w.promotionId===p.id)).sort((a,b)=>b.ovr-a.ovr||b.ahlBlockedWeeks-a.ahlBlockedWeeks).slice(0,5);
 if(!stuck.length)return false;
 let clubs=s.leagues.PRO.teams.filter(t=>t!==s.club),plans=new Map(clubs.map(t=>[t,cpuRosterPlan(s,t)]));
 function job(plan,p,other){
  let g=groupOf(p),depth=plan.active.filter(q=>groupOf(q)===g).sort((a,b)=>b.ovr-a.ovr),cut=depth[ROSTER_GROUPS[g]-1]?.ovr??69;
  if(p.ovr<cut+2)return null;
  let base={...plan,payroll:plan.payroll-(other?chargeAt(s,other,'AHL'):0)};
  // The final projection charges the full NHL hit; no double-counting the
  // incoming player's buried AHL charge. Swapping minors doesn't add a contract.
  if(!other&&(plan.contracts>=50||plan.contracts+1+missingRosterSlots(plan.active)>50))return null;
  let hit=ownerHit(p);
  let fits=q=>{let after=q?{...base,active:base.active.filter(x=>x!==q),payroll:base.payroll-Math.min(ownerHit(q),buriedLimit(s))}:base;return cpuFit(s,other?{...after,contracts:0}:after,p,hit)&&cpuStrategicFit(s,after,p,hit,'NHL',!!q);};
  if(fits(null))return {out:null};
  let out=plan.active.filter(q=>cpuUpgradeCandidate(s,p,q)).sort((a,b)=>a.ovr-b.ovr||ownerHit(b)-ownerHit(a)).find(q=>fits(q));return out?{out}:null;
 }
 for(let p of stuck){
  let seller=organization(s,p);
  for(let buyer of clubs.filter(t=>t!==seller).sort((a,b)=>plans.get(a).payroll-plans.get(b).payroll)){
   let plan=plans.get(buyer);
   if(s.waivers?.some(w=>w.status==='pending'&&w.team===buyer&&(w.promotionId||w.freeAgentId)))continue;
   let minors=roster(s,s.teams[buyer].affiliate).filter(q=>underContract(s,q)&&!q.injury&&!pendingWaiver(s,q.id)&&!q.contract.nmc&&!q.contract.noMovement&&q.ovr<p.ovr-2&&q.pot<=p.pot+2).sort((a,b)=>b.ovr-a.ovr).slice(0,4);
   for(let other of [null,...minors]){
    let option=job(plan,p,other);if(!option)continue;
    let offer=cpuAssetOffer(s,buyer,seller,p,other);if(!offer)continue;
    let result=executeTrade(s,buyer,seller,offer,[p.id],true);if(!result.accepted)continue;
    // Guaranteed contracts move unchanged. A full NHL lineup opens a role
    // through the ordinary waiver process, not through an illegal 24th spot.
    let q=option.out;if(!q)recall(s,p,buyer,false,'Trade for NHL opportunity');
    else if(waiverStatus(s,q).exempt){if(assignMinor(s,q,buyer,'Acquired NHL-ready prospect'))recall(s,p,buyer,false,'Trade for NHL opportunity');}
    else placeWaivers(s,q,buyer,'assign',p.id);
    recordTransaction(s,'prospect-opportunity-trade',p,seller,buyer,{reason:'NHL role with fair asset compensation',replacement:q?.id??null});
    return true;
   }
  }
 }
 return false;
}
function reviewCpuRosters(s,{trackBlocked=false,shop=false,trim=true}={}){let totals={promoted:0,waived:0};for(let tid of s.leagues.PRO.teams){let r=reviewClub(s,tid,{trackBlocked,trim});totals.promoted+=r.promoted;totals.waived+=r.waived;}if(shop)shopBlockedProspect(s);return totals;}
function cpuBuyouts(s){
 if(s.phase!=='resign')return;for(let tid of s.leagues.PRO.teams){if(tid!==s.club&&cap(s,tid)>s.salaryCap+.01)cpuComplianceBuyout(s,tid,s.day+1);if(tid===s.club||cap(s,tid)<s.salaryCap*.91||s.buyoutLedger?.some(b=>b.team===tid&&b.startSeason===contractSeason(s))||s.waivers?.some(w=>w.team===tid&&w.mode==='buyout'&&w.status==='pending'))continue;let list=roster(s,tid).filter(p=>p.age>=28&&p.contract.years>=2&&p.ovr<=81&&p.contract.hit>Math.max(2*marketIndex(s),marketAsk(p,s)*1.7)&&!p.injury);
 let candidates=list.map(p=>({p,q:buyoutQuote(s,p.id,tid)})).filter(x=>x.q.ok&&x.q.capSavings>=1.5&&roster(s,s.teams[tid].affiliate).some(a=>underContract(s,a)&&groupOf(a)===groupOf(x.p)&&a.ovr>=x.p.ovr-2)).sort((a,b)=>b.q.capSavings-a.q.capSavings);if(candidates[0])requestBuyout(s,candidates[0].p.id,tid);}
}
function migrateGame(s,data){initializePickClaims(s);migrateDevelopment(s);seedScoringProfiles(s);let lastYear=Math.max(s.year,...s.leagues.PRO.teams.flatMap(id=>s.teams[id].picks.map(p=>p.year)));for(let year=lastYear+1;year<=s.year+4;year++)for(let tid of s.leagues.PRO.teams){let t=s.teams[tid];for(let r=1;r<=7;r++)t.picks.push({id:year+'-'+t.abbr+'-'+r,year,round:r,origin:t.id});}s.draftHistory??={};s.seasonArchives??={};let faSet=new Set(s.freeAgents);for(let p of Object.values(s.players)){let d=p.drafted;if(d&&!d.source&&d.year>=2027&&d.year<=s.year+1&&Number.isInteger(d.round)&&d.team&&p.id){let a=s.draftHistory[d.year]??=[];if(!a.some(x=>x.player===p.id)&&d.year<=s.year)a.push({overall:d.overall,round:d.round,owner:d.team,origin:null,player:p.id});}if(!p.team&&!p.retired&&faSet.has(p.id)&&!p.freeStatus)p.freeStatus=p.rights?'RFA':'UFA';}if(s.phase==='offseason'){s.phase='free-agency';s.day=Math.round((Date.UTC(s.year+1,6,1)-Date.UTC(s.year,9,1))/DAY_MS);}migrateContracts(s);seedWaiverHistory(s,data);lifecycleMigration(s);International?.init(s,data,internationalPlayer);Scouting?.init(s,International);cpuReviewStrategies(s);initCoaching(s);initStaff(s);return s;}
function validate(s){return s&&s.version===VERSION&&s.players&&s.teams&&s.leagues?.PRO&&s.teams[s.club]&&Array.isArray(s.schedule)&&Array.isArray(s.events)&&Number.isFinite(s.rng)&&Number.isFinite(s.salaryCap);}
return {scouting:Scouting,CONSTRUCTION_STYLES,constructionProfile,constructionFit,constructionStyle,rosterConstructionReport,cpuSigningScore,cpuDraftFit,MATCHUP_POLICIES,matchupReport,setMatchupStrategy,matchupSettings,playoffBracket,startPlayoffs,playoffSchedule,playoffSeriesReport,playoffNextGame,advancePlayoffDay,advancePlayoffs,pendingLineInjuries,draftLotteryDay,runDraftLottery,draftOrderReport,knownDraftPosition,pickRoundLabel,GOALIE_ATTRIBUTES,GOALIE_STYLES,GOALIE_POLICIES,FACEOFF_ZONES,goalieSkill,ensureOnIceAttributes,goalieRotationReport,setGoalieStrategy,setNextGoalie,setFaceoffAssignment,faceoffRating,faceoffWinProbability,international:International,DEVELOPMENT_VERSION,retirementRisk,roleExpectation,roleReport,STAFF_ROLES,SPECIAL_SYSTEMS,staffSeason,staffPayroll,staffAsk,staffCheck,hireStaff,initStaff,setSpecialSystem,specialReport,COACHING_SYSTEMS,coachingFit,playerRole,initCoaching,setCoachingSystem,coachingReport,unitChemistry,lineChemistry,internationalPlayer,internationalMatch,VERSION,CAP,PRO,POS,initializePickClaims,conditionalPickReserved,findPick,newProtectionPlan,resolvePickClaims,choosePickCondition,draftLottery,capForecast,projectedCeiling,marketIndex,contractMaximum,trackInactiveCareer,cpuReviewStrategies,strategyProfiles,cpuPayrollTarget,cpuStrategicFit,cpuExtensionReview,cpuTerm,elcQuote,contractAsk,contractTermQuote,loanEligible,ahlEligible,rightsInfo,rightsDeadlineLabel,developmentEligibility,marketEligible,lifecycleMigration,expireDraftRights,developmentPathways,prospectRights,cpuProspectSignings,cpuShopUnsigned,cpuRightsMarket,cpuStrategicRecruitment,cpuRecruitViaTrade,shopBlockedProspect,cpuTryUpgrade,aiSignings,ufaMarketDiscount,cpuImpactFlex,cpuRoleUpgrade,recruitmentCooldown,cpuMarketOffer,SCORING_VERSION,cpuRosterPlan,cpuFit,cpuViolations,repairCpuRosters,missingRosterSlots,waiverStatus,pendingWaiver,claimWaiver,withdrawWaiverClaim,waiverClaimCheck,resolveWaivers,buyoutQuote,requestBuyout,reviewCpuRosters,reviewClub,ahlReadiness,nhlCareerGp,leagueMinimum,buriedLimit,contractCount,capBreakdown,ownerHit,rosterStatus,tradeWindowOpen,tradeDeadline,signingDeadline,rfaLocked,underContract,organization,releaseRights,migrateContracts,LINE_GROUPS,regularEnd,playoffQualifiers,lineup,setLineupSlot,resetLineup,qualify,offerSheet,compensation,qualifyingQuote,acceptQualifying,arbitrationEligibility,fileArbitration,resolveArbitration,pendingArbitration,pendingOfferSheet,pickReserved,offerReservation,capacityReservation,resolveOfferSheet,processOfferSheets,sheetCanMatch,cpuOfferSheetReview,processRfaMarket,beginFreeAgency,advanceOffseason,fillRoster,migrateGame,POTENTIAL_BANDS,potentialBand,potentialReport,displayPotential,legendImpact,legendaryProspect,developmentStage,ensureDevelopment,migrateDevelopment,developmentContext,advanceDevelopment,newGame,roster,standings,cap,date,inbox,advance,advanceDay,nextGame,watchNext,simulatePlayoffs,startDraft,autoDraft,selectDraft,draftAvailable,draftRank,scout,assets,evaluateTrade,executeTrade,playerValue,pickValue,resolveEvent,setUsage,callUp,sendDown,marketAsk,signPlayer,nextSeason,nextSeasonSteps,validate,teamNeeds};
});
