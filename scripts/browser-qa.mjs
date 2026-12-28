// Native browser smoke against the exact candidate preview. No provider calls.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,extname,sep} from 'node:path';
import {createServer} from 'node:http';
import {build} from '../website/build.mjs';
import {guidanceQuality} from '../knowledge/quality.mjs';
const tmp=await mkdtemp(join(tmpdir(),'modelaka-browser-'));
const root=join(tmp,'site');
let server,browser;
try{
 await build(root);
 const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
 server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost');
   const file=resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
   if(!file.startsWith(root+sep))throw Error('outside root');
   const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'});res.end(bytes);
  }catch{res.writeHead(404);res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
 const catalog=JSON.parse(await readFile(join(root,'api.json'),'utf8'));
 const {totals}=guidanceQuality({taskTypes:catalog.taskTypes,models:catalog.modelGuidance},{asOf:new Date().toISOString().slice(0,10)});
 for(const locale of ['en','it'])for(const width of [390,1440])for(const colorScheme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:900},colorScheme});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base)&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());});
  await page.goto(base+(locale==='it'?'/it':'')+'/explorer/index.html?task=feature-implementation&complexity=complex&priority=quality');
  await page.locator('#content').waitFor({state:'visible'});
  assert.equal(await page.locator('html').getAttribute('lang'),locale);
  assert.equal(await page.locator('#error').isVisible(),false);
  assert.match(await page.locator('#knowledge-quality').innerText(),new RegExp(totals.claimLinked+'/'+totals.recommendations));
  assert.match(await page.locator('#knowledge-quality').innerText(),new RegExp(totals.coveredCells+'/'+totals.cells));
  const gapList=page.locator('#knowledge-quality details');
  await gapList.locator('summary').click();
  assert.match(await gapList.innerText(),/gemini-2\.5-pro/);
  assert.match(await gapList.innerText(),/aider/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'guidance gap overflow');
  assert.match(await page.locator('#task-results').innerText(),/anthropic\/claude-opus-5-6/);
  assert.match(await page.locator('#task-results').innerText(),locale==='it'?/Limiti delle evidenze/:/Evidence limitations/);
  assert.match(await page.locator('#candidate-comparison').innerText(),/anthropic\/claude-opus-5-6/);
  assert.match(await page.locator('#candidate-comparison').innerText(),/openai\/gpt-6.3-astra/);
  await page.locator('details').filter({has:page.locator('#provider-lifecycle')}).locator('summary').click();
  await page.locator('#provider-lifecycle article').first().waitFor({state:'visible'});
  assert.match(await page.locator('#provider-lifecycle').innerText(),/2027-09-22/);
  await page.locator('#provider-lifecycle').getByText(locale==='it'?'Fuori da questo snapshot':'Outside this snapshot').first().waitFor({state:'visible'});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'comparison or lifecycle overflow');
  await page.selectOption('#task','classification');
  assert.match(await page.locator('#task').inputValue(),/classification/);
  await page.locator('#agent-tab').click();
  assert.equal(await page.locator('#agent-panel').isVisible(),true);
  await page.selectOption('#agent','claude-code');
  assert.match(await page.locator('#inventory-results').innerText(),/claude/i);
  await page.locator('#task-tab').click();
  assert.equal(await page.locator('#task-panel').isVisible(),true);
  const legacy=structuredClone(catalog);
  for(const p of Object.values(legacy.modelGuidance))for(const r of p.recommendations)delete r.evidence;
  await page.locator('#catalog-file').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))});
  await page.waitForFunction(n=>document.querySelector('#knowledge-quality strong')?.textContent==='0/'+n,totals.recommendations);
  assert.equal(await page.locator('#knowledge-quality details').count(),0,'imported catalog must not show site reasons');
  assert.equal(await page.locator('#error').isVisible(),false);
  const bad=structuredClone(catalog);bad.modelGuidance['anthropic/claude-opus-5-6'].recommendations[0].evidence.source='javascript:alert(1)';
  await page.locator('#catalog-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bad))});
  await page.locator('#error').waitFor({state:'visible'});
  assert.match(await page.locator('#knowledge-quality').innerText(),new RegExp('\\b0/'+totals.recommendations));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');
  assert.deepEqual(errors,[]);
  console.log('BROWSER PASS',locale,width,colorScheme);
  await page.close();
 }
 console.log('Browser smoke: 8/8 scenarios passed');
}finally{
 await browser?.close();
 if(server)await new Promise(resolve=>server.close(resolve));
 await rm(tmp,{recursive:true,force:true});
}
