import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';
const root = resolve('..');
const server = createServer(async (req, res) => {
  try {
    let path = resolve(root, '.' + decodeURIComponent(new URL(req.url,'http://localhost').pathname.replace(/^\/Assignment(?=\/)/,'')));
    if (path !== root && !path.startsWith(root+sep)) throw Error('outside root');
    if ((await stat(path)).isDirectory()) path=resolve(path,'index.html');
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
    res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream'});res.end(await readFile(path));
  } catch {res.writeHead(404);res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/Assignment/';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1280,height:800}});
const page=await context.newPage();page.setDefaultTimeout(6000);
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const state={mode:'ok',calls:[]};
const names=[['Oil change','maintenance'],['Brake repair','repairs'],['Tyre fitting','tyres'],['Vehicle inspection','vehicles'],['Diagnostics','other'],['Air conditioning service','maintenance'],['Wheel alignment','tyres'],['Engine repair','repairs'],['Battery check','maintenance']];
const items=names.map(([name,category],i)=>({id:String(i+1),name,category,price_from:25+i,duration_h:1,includes:['safety check']}));
await page.route('https://vectorsigma.org/briefer/api/v1/**',async route=>{
  const u=new URL(route.request().url()); const kind=u.pathname.split('/').pop(); const cursor=u.searchParams.get('cursor');
  assert.equal(u.searchParams.get('customer'),'4');state.calls.push({kind,cursor,time:Date.now()});
  const headers={'access-control-allow-origin':'*','access-control-expose-headers':'Retry-After'};
  if(kind==='customer')return route.fulfill({json:{company:'Autokorjaamo Hakola',town:'Kauhava',hours:[{days:'Mon–Fri',open:'07:30',close:'16:30'},{days:'Sat',open:null,close:null,note:'by appointment'}]},headers});
  if(state.mode==='429')return route.fulfill({status:429,headers:{...headers,'Retry-After':'3'},body:'Busy'});
  if(state.mode==='404')return route.fulfill({status:404,headers,body:'Not found'});
  if(state.mode==='empty')return route.fulfill({json:{items:[],total:0,next:null},headers});
  if(state.mode==='slow')await new Promise(r=>setTimeout(r,700));
  return route.fulfill({json:{items:cursor?items.slice(6):items.slice(0,6),total:9,next:cursor?null:'page2'},headers});
});
let pass=0,fail=0;
async function check(name,fn){try{await fn();console.log('PASS '+name);pass++;}catch(e){console.error('FAIL '+name+': '+e.stack);fail++;}}
async function count(loc,n){await page.waitForFunction(({sel,n})=>document.querySelectorAll(sel).length===n,{sel:loc,n});}
async function visible(loc){await loc.waitFor({state:'visible'});}
async function load(){state.mode='ok';await page.goto(base+'listing/');await count('.service-card',6);}
const calls=()=>state.calls.filter(c=>c.kind==='items');
try{
await check('initial load, data, all nine services and Show more',async()=>{
 state.mode='slow';await page.goto(base+'listing/');await visible(page.getByText('Loading services…',{exact:true}));await count('.service-card',6);await visible(page.getByText('Showing 6 of 9 matching services (9 total).',{exact:true}));await visible(page.getByRole('heading',{name:'Workshop information'}));await visible(page.getByText('Mon–Fri: 07:30–16:30',{exact:true}));await visible(page.getByText('Sat: by appointment',{exact:true}));await page.getByRole('button',{name:'Show more services'}).click();await count('.service-card',9);assert.equal(await page.getByRole('button',{name:'Show more services'}).count(),0);
});
await check('fresh list → later item → list shares cached data and makes no additional items request',async()=>{
 await load();await page.getByRole('button',{name:'Show more services'}).click();await count('.service-card',9);const n=calls().length;await page.getByRole('link',{name:'Battery check'}).click();await visible(page.getByRole('heading',{name:'Battery check'}));await visible(page.getByText('Price from',{exact:true}));await visible(page.getByText('Estimated time',{exact:true}));await page.getByRole('link',{name:'Back to services'}).click();await count('.service-card',6);assert.equal(calls().length,n);
});
await check('search reaches later page and no-match result; all category buttons',async()=>{
 await load();const s=page.getByRole('searchbox');await s.fill('battery');await count('.service-card',1);await visible(page.getByRole('link',{name:'Battery check'}));await s.fill('zzzz');await visible(page.getByText('No services match your search',{exact:false}));await s.fill('');const buttons=page.locator('.filter-group button');for(let i=0;i<await buttons.count();i++){const btn=buttons.nth(i);await btn.click();assert.equal(await btn.getAttribute('aria-pressed'),'true');if(i>0)assert.ok(await page.locator('.service-card').count()>0||await page.getByText('No services match your search',{exact:false}).isVisible());}await buttons.first().click();await count('.service-card',6);
});
await check('direct deep link, reload, invalid item and unknown route',async()=>{
 await page.goto(base+'listing/#/item/9');await visible(page.getByRole('heading',{name:'Battery check'}));await page.reload();await visible(page.getByRole('heading',{name:'Battery check'}));await page.goto(base+'listing/#/item/unknown');await visible(page.getByRole('heading',{name:'Service not found'}));await page.goto(base+'listing/#/unknown');await visible(page.getByRole('heading',{name:'Page not found'}));
});
await check('responsive layout at 320, 375, 768 and 1280 px',async()=>{
 await load();for(const width of [320,375,768,1280]){await page.setViewportSize({width,height:800});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow at '+width);}
});
await check('empty API result visible',async()=>{
 state.mode='empty';await page.goto(base+'listing/');await page.reload();await visible(page.getByText('No services are available right now.',{exact:true}));await count('.service-card',0);
});
await check('404 never retried, error visible, Try again recovers',async()=>{
 state.mode='404';state.calls=[];await page.reload();await visible(page.getByRole('alert'));assert.equal(calls().length,1);state.mode='ok';await page.locator('.listing-section').getByRole('button',{name:'Try again'}).click();await count('.service-card',6);
});
await check('429 real three-second Retry-After, three retry messages, final error, manual recovery',async()=>{
 state.mode='429';state.calls=[];await page.reload();for(const i of [1,2,3])await visible(page.getByText('Server busy. Trying again ('+i+'/3)…',{exact:true}));await visible(page.getByRole('alert'));const a=calls();assert.equal(a.length,4);const intervals=a.slice(1).map((v,i)=>v.time-a[i].time);console.log('Measured 429 intervals (ms): '+intervals.join(', '));assert.ok(intervals.every(v=>v>=2950));state.mode='ok';await page.locator('.listing-section').getByRole('button',{name:'Try again'}).click();await count('.service-card',6);
});
await check('navigation to Home, About, Contact and back to Services',async()=>{
 for(const [name,path] of [['Home','index.html'],['About','about.html'],['Contact and service request','contact.html']]){await load();await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name,exact:true}).click();assert.equal(page.url(),base+path);assert.equal(await page.locator('h1').count(),1);}
 await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Services',exact:true}).click();await count('.service-card',6);
});
await check('legacy contact form validation, saved draft and clear',async()=>{
 await page.goto(base+'contact.html');await page.locator('button[type=submit]').click();assert.ok(await page.locator('[aria-invalid=true]').count()>0);await page.locator('#customer-name').fill('Test Customer');await page.locator('#registration').fill('ABC-123');await page.locator('#problem').fill('Vehicle needs a brake inspection.');await page.locator('#phone').fill('0401234567');const d=new Date();d.setDate(d.getDate()+2);await page.locator('#preferred-day').fill(d.toISOString().slice(0,10));await page.waitForTimeout(800);await page.reload();assert.equal(await page.locator('#customer-name').inputValue(),'Test Customer');await page.locator('button[type=submit]').click();assert.equal(await page.locator('[aria-invalid=true]').count(),0);await page.locator('#clear-draft').click();assert.equal(await page.locator('#customer-name').inputValue(),'');
});
await check('legacy home popover and Escape',async()=>{
 await page.goto(base+'index.html');await page.locator('#info-button').click();assert.ok(await page.locator('#info-menu').evaluate(e=>e.matches(':popover-open')));await page.keyboard.press('Escape');assert.ok(!await page.locator('#info-menu').evaluate(e=>e.matches(':popover-open')));
});
await check('no uncaught JavaScript exceptions across interactions',async()=>assert.deepEqual(errors,[]));
console.log('BROWSER TOTAL: '+pass+' passed, '+fail+' failed');
if(fail)process.exitCode=1;
}finally{await browser.close();await new Promise(r=>server.close(r));}
