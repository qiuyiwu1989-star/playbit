// Serve two static class markets at the same test origin to check local state boundaries.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const context=await browser.newContext();context.setDefaultTimeout(4000);
  const file=path.resolve(process.argv[2],'index.html');
  await context.route('**/*',route=>route.fulfill({path:file,contentType:'text/html'}));
  const open=async name=>{
   const p=await context.newPage();await p.goto('https://example.test/'+name+'/index.html');
   assert.equal(await p.locator('#storeGrid .storeCard').count(),1);
   return p;
  };
  const a=await open('a'),stale=await open('a');
  const install=page=>page.locator('#storeGrid').getByText('安装',{exact:true}).click();
  await a.evaluate(()=>write('classroom',{notes:{a:'private'}}));
  await install(a);await install(stale);
  assert.match(await stale.innerText('#storeStatus'),/刷新/);
  const b=await open('b');await b.click('[data-view=installed]');
  assert.equal(await b.locator('#storeGrid .storeCard').count(),0);
  assert.equal(await b.evaluate(()=>read('classroom',null)),null);
  await a.goto("https://example.test/a/");await a.click('[data-view=installed]');
  assert.equal(await a.locator('#storeGrid .storeCard').count(),1);
  console.log('CLI static classroom build, isolated class paths, stale tab protection passed.');
 }finally{await browser.close()}
})();
