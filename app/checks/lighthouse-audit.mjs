import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';
import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';
const root = resolve(process.argv[2]);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
  try {
    const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname.replace(/^\/Assignment(?=\/)/,''));
    let path=resolve(root,'.'+rel);
    if(path!==root&&!path.startsWith(root+sep))throw Error('outside root');
    if((await stat(path)).isDirectory())path=resolve(path,'index.html');
    res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream'});res.end(await readFile(path));
  }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/Assignment/';
const results=[];
await mkdir('audit-results',{recursive:true});
try {
  const b=await chromium.launch({headless:true,args:['--no-sandbox']});
  try {
    for(const [label,path] of [['vanilla','listing.html'],['react','listing/']]){
      const page=await b.newPage();
      const failures=[];
      page.on('pageerror',e=>failures.push(String(e)));
      await page.goto(base+path);
      await page.locator('.service-card').first().waitFor({state:'visible',timeout:30000});
      assert.ok(await page.locator('.service-card').count()>0);
      assert.deepEqual(failures,[]);
      console.log('LIVE API BROWSER PRECHECK '+label+': '+await page.locator('.service-card').count()+' cards');
      await page.close();
    }
  }finally{await b.close();}
  for(const [label,path] of [['vanilla','listing.html'],['react','listing/']]){
    const chrome=await launch({chromePath:chromium.executablePath(),chromeFlags:['--headless=new','--no-sandbox','--disable-dev-shm-usage']});
    try{
      const result=await lighthouse(base+path,{port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance','accessibility','best-practices','seo']});
      const lhr=result.lhr;
      if(lhr.runtimeError)throw Error(JSON.stringify(lhr.runtimeError));
      const scores=Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,Math.round(v.score*100)]));
      const summary={label,lighthouseVersion:lhr.lighthouseVersion,fetchTime:lhr.fetchTime,formFactor:lhr.configSettings.formFactor,throttlingMethod:lhr.configSettings.throttlingMethod,scores,consoleErrors:lhr.audits['errors-in-console']?.details?.items?.length??0,failedAudits:Object.values(lhr.audits).filter(a=>a.score===0&&a.scoreDisplayMode==='binary').map(a=>a.id)};
      results.push(summary);
      await writeFile('audit-results/'+label+'.json',result.report);
      console.log('LIGHTHOUSE RESULT '+JSON.stringify(summary));
    }finally{await chrome.kill();}
  }
  await writeFile('audit-results/summary.json',JSON.stringify(results,null,2));
}finally{await new Promise(r=>server.close(r));}
