const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});try{
const page=await browser.newPage({viewport:{width:1750,height:1050}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('file://'+path.resolve('Rink-Office.html'));await page.locator('#new-team').selectOption('PRO-SJS');await page.locator('[data-action=new-confirm]').click();
await page.locator('.nav[data-to=trade]').click();assert((await page.locator('.strategy-summary').textContent()).includes('since'));const own=page.locator('[data-trade-side=offer]'),opp=page.locator('[data-trade-side=ask]');assert.equal(await own.count(),1);assert.equal(await opp.count(),1);
let nums=async(table,field)=>await table.locator('tbody tr[data-'+field+']').evaluateAll((rows,field)=>rows.map(r=>r.dataset[field]).filter(v=>v!=='').map(Number),field);
let sorted=(x,dir)=>x.every((v,i)=>!i||(dir===1?x[i-1]<=v:x[i-1]>=v));
assert(sorted(await nums(own,'value'),-1));
await own.locator('[data-key=age]').click();assert(sorted(await nums(own,'age'),-1));assert(sorted(await nums(opp,'value'),-1));await own.locator('[data-key=age]').click();assert(sorted(await nums(own,'age'),1));
await own.locator('[data-key=ovr]').click();assert(sorted(await nums(own,'ovr'),-1));await own.locator('#trade-filter-offer-ovr').fill('>=80');assert((await nums(own,'ovr')).every(v=>v>=80));
await own.locator('.asset-toggle').first().click();assert.equal(await own.locator('tr.selected').count(),1);assert(await page.locator('.retention-select').count()>0);await opp.locator('.asset-toggle').first().click();assert.equal(await opp.locator('tr.selected').count(),1);
await page.locator('.retention-select').first().selectOption('25');assert.equal(await page.locator('.retention-select').first().inputValue(),'25');
await own.locator('#trade-filter-offer-ovr').fill('');await page.locator('#trade-sort').selectOption('value-desc');assert(sorted(await nums(own,'value'),-1));await page.screenshot({path:'/tmp/rink-trade-screenshot.png',fullPage:false});
await page.locator('#trade-kind').selectOption('pick');assert(await own.locator('[data-key=origin]').count());assert.equal(await own.locator('[data-key=ovr]').count(),0);await own.locator('[data-key=round]').click();
await page.locator('.nav[data-to=roster]').click();await page.locator('#roster-team').selectOption('PRO-CHI');assert((await page.locator('.strategy-summary').textContent()).includes('Planning reserve'));await page.locator('.strategy-summary summary').click();assert(await page.locator('.strategy-summary table').isVisible());
await page.locator('.nav[data-to=contracts]').click();assert((await page.locator('.content').textContent()).includes('Salary cap ledger'));
assert.equal(errors.length,0,errors.join('; '));console.log('PASS Chromium: independent column sorting, numeric filters, selection persistence, retention control, pick columns and cap ledger.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
