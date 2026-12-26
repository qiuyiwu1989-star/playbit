const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../GameBox.html')).href+'#market';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const p=await b.newPage({viewport:{width:1260,height:945}}),errors=[],net=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  p.setDefaultTimeout(4000);await p.goto(url);
  const click=s=>p.click(s),txt=s=>p.innerText(s),count=()=>p.locator('.storeCard').count();
  const tab=k=>click('[data-view="'+k+'"]');
  const btn=(s,name)=>p.locator(s).getByRole('button',{name,exact:true}).first().click();
  const get=async s=>{const [d]=await Promise.all([p.waitForEvent('download'),click(s)]);return {name:d.suggestedFilename(),mimeType:'application/json',buffer:fs.readFileSync(await d.path())}};
  const proj=()=>p.evaluate(()=>makeProject());
  const ok=async()=>{await p.locator('#reviewRows label input').first().check();await btn('#reviewRows','本机上架')};
  const file=async obj=>{await p.setInputFiles('#fileInput',obj);await p.waitForTimeout(100)};
  assert.equal(await count(),8);const initial=await proj();
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'market.png')});
  await p.fill('#appSearch','自然');assert.equal(await count(),1);
  await btn('#storeGrid','安装');await p.reload();await tab('installed');assert.equal(await count(),1);
  await btn('#storeFilters','打开掌机 OS →');assert.match(await txt('#osShelf'),/自然探秘桥/);
  await click('#os .close');await click('#marketOpen');await click('#heroPlay');
  await p.frameLocator('#marketPlayer').locator('[data-bit="1"]').click();
  await p.frameLocator('#marketPlayer').getByText('游戏中',{exact:true}).waitFor();
  await click('#stopTrial');assert.deepEqual(await proj(),initial);
  await tab('developer');await click('#studioCode summary');await click('#sampleCode');await click('#runCode');
  assert.match(await txt('#resultCode'),/可运行/);
  const src=JSON.parse(await p.inputValue('#sourceRules'));src.rules.lives=99;
  await p.fill('#sourceRules',JSON.stringify(src));await click('#runCode');
  assert(await p.isDisabled('#applyCode'));assert.deepEqual(await proj(),initial);
  src.rules.lives=4;await p.fill('#sourceRules',JSON.stringify(src));await click('#runCode');await click('#applyCode');
  const next=await proj();assert.equal(next.rules.lives,4);assert.equal(next.blocks.length,1);assert.notEqual(next.id,initial.id);
  await click('#marketOpen');await tab('developer');await p.fill('#appSlug','demo-trial');
  await p.fill('#appSummary','多一条生命，看看能跑多远');await click('#devTest');assert.match(await txt('#devCheck'),/检查通过/);
  await p.check('#appRights');const pkg=await get('#packApp');
  assert(!pkg.buffer.includes(next.id));assert(!pkg.buffer.includes('sc2'));assert.equal(JSON.parse(pkg.buffer).slug,'demo-trial');
  await click('#appForm .primary');assert.match(await txt('#reviewRows'),/待审核/);
  assert(await p.getByRole('button',{name:'本机上架'}).isDisabled());
  await p.fill('#reviewRows input[placeholder]','试一下新规则');await btn('#reviewRows','退回');
  await file(pkg);await ok();await tab('discover');assert.equal(await count(),9);
  await btn('#storeGrid','安装');
  const custom=JSON.parse(pkg.buffer);custom.version=2;custom.changes='玩法更新';
  await tab('review');await file({...pkg,buffer:Buffer.from(JSON.stringify({...custom,html:'<script>'}))});
  assert.match(await txt('#storeStatus'),/额外字段/);
  await file({...pkg,buffer:Buffer.from(JSON.stringify(custom))});await ok();await tab('installed');
  await btn('#storeGrid','更新 v2');await tab('review');await btn('#reviewRows','下架');
  await btn('#reviewRows','移除记录');await file(pkg);assert.match(await txt('#storeStatus'),/提高/);
  await tab('discover');assert.equal(await count(),8);await tab('installed');assert.equal(await count(),2);
  await click('.storeCard>button');await btn('#detailActions','卸载');assert.equal(await count(),1);
  await click('.storeCard>button');await btn('#detailActions','改编副本');assert((await proj()).questions.length===3);
  await click('#marketOpen');
  for(const width of [320,390,768,930]){
   await p.setViewportSize({width,height:750});
   for(const v of ['discover','developer','review','installed']){
    await tab(v);assert(await p.evaluate(()=>$('#market').scrollWidth<=$('#market').clientWidth&&document.documentElement.scrollWidth<=innerWidth),v+' overflow '+width);
   }
  }
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
  console.log('Market: offline play, OS, remix, JSON, review, update, withdrawal, malformed app and mobile passed.');
 }finally{await b.close()}
})();
