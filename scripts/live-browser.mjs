import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';
import { apiUrl } from '../src/api.js';
import { validPromo } from '../src/promo.js';

const root=resolve('.');
const server=createServer(async(req,res)=>{
    try{
        const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname.replace(/^\/Assignment(?=\/)/,''));
        let path=resolve(root,'.'+pathname);
        if(path!==root&&!path.startsWith(root+sep))throw Error('outside root');
        if((await stat(path)).isDirectory())path=resolve(path,'index.html');
        const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
        const data=await readFile(path);
        res.writeHead(200,{'Content-Type':types[extname(path)]??'application/octet-stream'});res.end(data);
    }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/Assignment/';
const url=apiUrl('promo');
const current={id:'audit-winter',title:'Winter campaign',text:'Friends & family <3\nKeep <strong>this</strong> literal.',code:'WINTER26'};
const next={id:'audit-next',text:'A new campaign & a new code <3',code:'NEXT26'};
let payload=current, status=200, networkError=false;
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const context=await browser.newContext();
const page=await context.newPage();page.setDefaultTimeout(10000);
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
let pass=0, fail=0;
async function check(name,fn){try{await fn();console.log('PASS '+name);pass++;}catch(e){console.error('FAIL '+name+': '+e.stack);fail++;}}
async function load(){await page.goto(base+'index.html');}
async function show(){await load();await page.locator('#promo').waitFor({state:'visible'});}
async function assertHiddenCode(promo){
    const section=page.locator('#promo');
    assert.equal(await section.getAttribute('data-id'),promo.id);
    assert.equal(await section.getAttribute('data-revealed'),'false');
    assert.equal(await section.locator('.promo-text').textContent(),promo.text);
    assert.equal(await section.locator('button').count(),1);
    assert.ok(!(await section.textContent()).includes(promo.code));
}
async function assertRevealed(promo){
    const section=page.locator('#promo');
    assert.equal(await section.getAttribute('data-revealed'),'true');
    assert.equal(await section.locator('button').count(),0);
    assert.equal(await section.locator('.promo-code').textContent(),promo.code);
}
try{
await page.route(u=>u.origin===url.origin&&u.pathname===url.pathname,async route=>{
    const u=new URL(route.request().url());assert.equal(u.searchParams.get('customer'),'4');assert.deepEqual([...u.searchParams.keys()],['customer']);
    if(networkError)return route.abort('failed');
    return route.fulfill({status,headers:{'access-control-allow-origin':'*'},json:payload});
});
await check('01 #promo, data-id, correct title and exact text; no markup injected',async()=>{
    await show();await assertHiddenCode(current);
    assert.equal(await page.locator('#promo h2').textContent(),current.title);
    assert.equal(await page.locator('#promo .promo-text strong').count(),0);
});
await check('02 keyboard-operated real button reveals code, sets data-revealed and removes button',async()=>{
    await page.locator('#promo button').focus();await page.keyboard.press('Enter');await assertRevealed(current);
});
await check('03 reload remembers the same campaign',async()=>{
    await page.reload();await page.locator('#promo').waitFor({state:'visible'});await assertRevealed(current);
});
await check('04 another ID starts hidden; missing title has no heading',async()=>{
    payload=next;await show();await assertHiddenCode(next);
    assert.equal(await page.locator('#promo h1,#promo h2,#promo h3,#promo h4,#promo h5,#promo h6').count(),0);
    await page.locator('#promo button').click();await assertRevealed(next);
});
await check('05 a whitespace-only title leaves no empty heading; text and code are literal',async()=>{
    payload={id:'blank-title',title:'   ',text:'<img src=x onerror=alert(1)> & <3',code:'<NEW>&'};
    await show();await assertHiddenCode(payload);assert.equal(await page.locator('#promo h2,#promo img').count(),0);
    await page.locator('#promo button').click();await assertRevealed(payload);
});
await check('06 HTTP 500 hides promo, existing homepage and popover work',async()=>{
    status=500;const wait=page.waitForResponse(r=>r.url().includes('/promo?'));await load();await wait;await page.locator('#promo').waitFor({state:'hidden'});
    assert.equal(await page.locator('main h1').textContent(),'Car repair and maintenance in Kauhava');
    await page.locator('#info-button').click();assert.ok(await page.locator('#info-menu').evaluate(e=>e.matches(':popover-open')));
    await page.keyboard.press('Escape');assert.ok(!await page.locator('#info-menu').evaluate(e=>e.matches(':popover-open')));
    assert.equal(await page.getByRole('link',{name:'Services',exact:true}).getAttribute('href'),'listing/');
    await page.getByRole('link',{name:'Go to the service request page'}).click();assert.ok(page.url().endsWith('contact.html'));
    status=200;
});
await check('07 network failure and malformed campaign leave homepage usable',async()=>{
    networkError=true;const failed=page.waitForEvent('requestfailed',{predicate:r=>r.url().includes('/promo?')});await load();await failed;assert.ok(await page.locator('#promo').isHidden());
    networkError=false;payload={id:'bad'};const wait=page.waitForResponse(r=>r.url().includes('/promo?'));await load();await wait;assert.ok(await page.locator('#promo').isHidden());
    assert.ok(await page.getByRole('heading',{name:'Request a service'}).isVisible());
});
await check('08 blocked localStorage still allows reveal',async()=>{
    const c=await browser.newContext();const p=await c.newPage();
    try{
        await p.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}})});
        await p.route(u=>u.origin===url.origin&&u.pathname===url.pathname,r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:current}));
        await p.goto(base+'index.html');await p.locator('#promo button').click();assert.equal(await p.locator('#promo').getAttribute('data-revealed'),'true');assert.equal(await p.locator('#promo .promo-code').textContent(),current.code);
    }finally{await c.close();}
});
await check('09 mobile and desktop widths; no uncaught application exceptions',async()=>{
    payload=current;await show();
    for(const width of [320,375,768,1280]){await page.setViewportSize({width,height:800});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow at '+width);}
    assert.deepEqual(errors,[]);
});
await check('10 real course promo API: normal, new and failure simulation',async()=>{
    const real=await fetch(url,{signal:AbortSignal.timeout(15000)});assert.ok(real.ok,'promo status '+real.status);
    const first=await real.json();assert.ok(validPromo(first),'unexpected real API shape');
    const changed=await fetch(apiUrl('promo',{simulate:'new'}),{signal:AbortSignal.timeout(15000)});assert.ok(changed.ok,'new promo status '+changed.status);const second=await changed.json();assert.ok(validPromo(second));assert.notEqual(first.id,second.id);
    const failed=await fetch(apiUrl('promo',{simulate:500}),{signal:AbortSignal.timeout(15000)});assert.equal(failed.status,500);
    console.log('REAL PROMO IDs: '+first.id+' -> '+second.id+'; simulate=500 returned '+failed.status);
    // Exercise both real payloads through the rendered homepage.
    payload=first;await show();await assertHiddenCode(first);await page.locator('#promo button').click();await assertRevealed(first);
    payload=second;await show();await assertHiddenCode(second);
});
console.log('LIVE BROWSER TOTAL: '+pass+' passed, '+fail+' failed');
if(fail)process.exitCode=1;
}finally{await browser.close();await new Promise(r=>server.close(r));}
