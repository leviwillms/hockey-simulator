const fs=require('fs'),path=require('path'),inspector=require('inspector'),crypto=require('crypto'),{performance}=require('perf_hooks');
const zlib=require('zlib'),Module=require('module');
const root=path.resolve(process.env.RINK_PERF_ROOT||path.join(__dirname,'..')),enginePath=path.resolve(process.env.RINK_PERF_ENGINE||path.join(root,'src/engine.js')),engineBytes=enginePath.endsWith('.gz')?zlib.gunzipSync(fs.readFileSync(enginePath)):fs.readFileSync(enginePath);
let E;if(enginePath.endsWith('.gz')){let file=path.join(root,'src/engine.js'),mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));mod._compile(engineBytes.toString(),file);E=mod.exports;}else E=require(enginePath);
const output=path.resolve(process.env.RINK_PERF_OUTPUT||path.join(root,'audit-evidence','phase3p-performance')),input=path.resolve(process.env.RINK_PERF_INPUT||path.join(output,'mature.stage.gz'));fs.mkdirSync(output,{recursive:true});
const data={};for(const [k,f] of Object.entries({chlClubs:'official-chl-clubs',leagueDirectory:'other-league-directory',contractEvidence:'official-contract-evidence',pickAudit:'pick-ownership-audit',rosters:'nhl-rosters',stats:'rating-seeds',legacy:'legacy-roster-facts',historical:'historical-player-index',scoring:'scoring-calibration',pickEvidence:'pick-condition-evidence',wjcCalibration:'wjc-calibration',wjcRosters:'iihf-2027-roster-snapshot',federationEvidence:'federation-evidence'}))data[k]=require(path.join(root,'data',f+'.json'));
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),mode=process.argv[2],days=+process.argv[3]||14,label=process.argv[4]||mode;
const s=mode==='fresh'?E.newGame(882701,'PRO-DET','Audit GM',data):JSON.parse(input.endsWith('.gz')?zlib.gunzipSync(fs.readFileSync(input)):fs.readFileSync(input)).state;
async function prof(){
const start=performance.now(),initial=JSON.stringify(s),serializeMs=performance.now()-start,parseStart=performance.now();JSON.parse(initial);const parseMs=performance.now()-parseStart,session=new inspector.Session();session.connect();
const post=(method,params={})=>new Promise((res,rej)=>session.post(method,params,(e,r)=>e?rej(e):res(r)));
await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:1000});await post('Profiler.start');
const perDay=[];let count=0;
for(let i=0;i<days;i++){let before=s.results.length,clock=performance.now(),ok=E.advanceDay(s);perDay.push({day:s.day,ms:performance.now()-clock,games:s.results.length-before,ok});if(!ok)break;count++;}
const {profile}=await post('Profiler.stop');session.disconnect();
fs.writeFileSync(path.join(output,label+'.cpuprofile'),JSON.stringify(profile));
const nodes=new Map(profile.nodes.map(x=>[x.id,x])),parents=new Map();for(let n of profile.nodes)for(let c of n.children||[])parents.set(c,n.id);
const self=new Map(),inclusive=new Map();for(let i=0;i<profile.samples.length;i++){let id=profile.samples[i],delta=profile.timeDeltas[i],n=nodes.get(id),key=n.callFrame.functionName||'(anonymous)';self.set(key,(self.get(key)||0)+delta);let seen=new Set();while(id&&nodes.has(id)){n=nodes.get(id);let k=n.callFrame.functionName||'(anonymous)';if(!seen.has(k)){inclusive.set(k,(inclusive.get(k)||0)+delta);seen.add(k)}id=parents.get(id);}}
let top=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,25).map(([fn,us])=>({fn,ms:Math.round(us/1000)}));
const t=performance.now(),final=JSON.stringify(s),finalSerializeMs=performance.now()-t;
let report={mode,engineHash:sha(engineBytes),year:s.year,initialDay:perDay[0].day-1,finalDay:s.day,players:Object.keys(s.players).length,activePlayers:Object.values(s.players).filter(p=>!p.retired).length,initialHash:sha(initial),finalHash:sha(final),initialBytes:Buffer.byteLength(initial),initialSerializeMs:serializeMs,initialParseMs:parseMs,finalBytes:Buffer.byteLength(final),finalSerializeMs,daysAdvanced:count,block:s.advanceBlock||null,totalGames:perDay.reduce((n,x)=>n+x.games,0),totalMs:perDay.reduce((n,x)=>n+x.ms,0),perDay,self:top(self),inclusive:top(inclusive)};
fs.writeFileSync(path.join(output,label+'.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}
prof().catch(e=>{console.error(e);process.exitCode=1});
