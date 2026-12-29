/*
 * Optional real-browser layout QA for Windows or a development machine.
 * Install Playwright locally: npm install --no-save playwright
 * Install Chromium: npx playwright install chromium
 * Run: npm run test:design-browser
 * Or set RINK_CHROMIUM to a locally installed Chromium-based browser executable.
 * No network access or real franchise save is needed while the test is running.
 */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const sizes=[
 {label:'1080p-100',width:1920,height:1080,scale:1},
 {label:'1440p-100',width:2560,height:1440,scale:1},
 {label:'1080p-125',width:1536,height:864,scale:1.25},
 {label:'1080p-150',width:1280,height:720,scale:1.5}
];
const out=path.resolve('design-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.RINK_CHROMIUM?{executablePath:process.env.RINK_CHROMIUM}:{}),...(process.platform==='linux'?{args:['--no-sandbox']}: {})});
 try{
  for(const size of sizes){
   const context=await browser.newContext({viewport:{width:size.width,height:size.height},deviceScaleFactor:size.scale});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL(path.resolve('Rink-Office.html')).href);
   await page.locator('#new-team').selectOption('PRO-SJS');await page.locator('[data-action="new-confirm"]').click();
   const nav=to=>page.locator('.nav[data-to="'+to+'"]').click();
   async function capture(theme,name,selectors){
    for(const selector of selectors)assert(await page.locator(selector).first().isVisible(),size.label+' '+theme+' '+name+' '+selector);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
    assert(!overflow,size.label+' '+theme+' '+name+': unexpected page-wide horizontal overflow');
    // An intentional horizontal scrollbar inside a dense data table is allowed.
    await page.screenshot({path:path.join(out,size.label+'-'+theme+'-'+name+'.png'),fullPage:false,animations:'disabled'});
   }
   for(const theme of ['modern','retro','vintage']){
    await nav('settings');await page.locator('#ui-theme').selectOption(theme);
    await page.locator('#ui-accent').selectOption('fixed');
    await nav('home');await capture(theme,'overview',['.hero-progress','.overview-calendar-strip','.overview-grid']);
    await nav('trade');await page.locator('[data-trade-side="offer"] .asset-toggle').first().click();
    await page.locator('[data-trade-side="ask"] .asset-toggle').first().click();
    const value=await page.locator('[data-package-side="offer"]').getAttribute('data-package-value');
    assert(Number(value)>0);
    await capture(theme,'trade',['.trade-club-head','.trade-value-dock','.trade-assets-table']);
    await page.locator('[data-action="trade-review"]').click();
    await capture(theme,'proposal',['.trade-proposal-response','[data-action="submit-trade"]']);
    await page.locator('[data-trade-side="offer"] .trade-name-button').first().click();
    assert(await page.locator('.player-profile-page').isVisible());
    assert.equal(await page.locator('#modal [role=dialog]').count(),0);
    await capture(theme,'profile',['.profile-banner','.profile-sidebar','.career-section']);
    await page.locator('.profile-tab[data-tab="relationships"]').click();
    assert(await page.locator('[data-profile-panel="relationships"]').isVisible());
    await page.locator('.profile-tab[data-tab="career"]').click();
    await page.locator('[data-action="profile-back"]').click();
    assert.equal(await page.locator('[data-package-side="offer"]').getAttribute('data-package-value'),value);
    await page.locator('[data-action="clear-trade"]').first().click();
    await nav('settings');await page.locator('#ui-accent').selectOption('franchise');
    await nav('home');assert.equal(await page.locator('html').getAttribute('data-ui-accent'),'franchise');
    await capture(theme,'franchise-accent',['.hero-progress']);
   }
   assert.equal(errors.length,0,errors.join('\n'));await context.close();
   console.log('PASS '+size.label+' all three themes, fixed/franchise accents and profile/trade round trip');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
