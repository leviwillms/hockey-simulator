// Optional offline real-browser QA: RINK_CHROMIUM=/usr/bin/chromium node tests/strategy-browser.test.js
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 let browser=await chromium.launch({headless:true,...(process.env.RINK_CHROMIUM?{executablePath:process.env.RINK_CHROMIUM}:{}),args:['--no-sandbox']});
 const out=path.resolve('../strategy-qa');fs.mkdirSync(out,{recursive:true});
 try{
  for(const [width,height] of [[1920,1080],[1280,720]]){
   let page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL(path.resolve('Rink-Office.html')).href);
   await page.locator('#new-team').selectOption('PRO-SJS');await page.locator('[data-action=new-confirm]').click();
   const nav=to=>page.locator('.nav[data-to="'+to+'"]').click();
   for(const theme of ['modern','retro','vintage']){
    await nav('settings');await page.locator('#ui-theme').selectOption(theme);
    await page.locator('#ui-accent').selectOption('franchise');
    await nav('lines');await page.locator('[data-action=line-mode][data-mode=Strategy]').click();
    assert(await page.locator('.strategy-hero').isVisible());assert(await page.locator('.strategy-units').isVisible());
    await page.locator('#matchup-policy').selectOption('shutdown');await page.locator('#matchup-shutdown').selectOption('2');await page.locator('#matchup-pair').selectOption('1');await page.locator('#matchup-offensive').selectOption('0');await page.locator('#matchup-defensive').selectOption('2');
    assert.equal(await page.locator('#matchup-shutdown').inputValue(),'2');assert.equal(await page.locator('.strategy-unit-chosen').count(),1);
    let overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);assert(!overflow,width+' '+theme+' strategy overflow');
    await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(out,width+'-'+theme+'-strategy.png'),fullPage:true,animations:'disabled'});
    await nav('contracts');await page.locator('[data-action=contract-section][data-section=rights]').click();
    assert(await page.locator('.contract-status').first().isVisible());assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
    await page.screenshot({path:path.join(out,width+'-'+theme+'-contracts.png'),fullPage:false,animations:'disabled'});
   }
   assert.equal(errors.length,0,errors.join('\n'));await page.close();
   console.log('PASS '+width+' strategy and contract badges, three themes, saved fields and no page-level overflow');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
