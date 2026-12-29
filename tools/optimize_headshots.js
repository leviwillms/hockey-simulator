// Optional game-asset optimization: convert downloaded originals to small WebP
// thumbnails without changing their content or removing the original PNG files.
// Requires ImageMagick (magick.exe or magick) on PATH.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const dir=path.join(__dirname,'../data/headshots');
let count=0,failed=[];
for(const file of fs.readdirSync(dir).filter(f=>/^\d+\.png$/.test(f))){
 const input=path.join(dir,file),output=input.replace(/\.png$/,'.webp');
 if(fs.existsSync(output)&&fs.statSync(output).size>100) {count++;continue;}
 const result=spawnSync('magick',[input,'-resize','168x168>','-quality','86',output],{encoding:'utf8'});
 if(result.status===0&&fs.existsSync(output)&&fs.statSync(output).size>100)count++;
 else failed.push(file);
}
console.log({optimized:count,failed});if(failed.length)process.exitCode=1;
