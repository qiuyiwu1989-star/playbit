const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../GameBox.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const p=await b.newPage({viewport:{width:1280,height:940},hasTouch:true}),errors=[],network=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await p.goto(url+'#lab');
  const click=s=>p.click(s),text=s=>p.innerText(s);
  const download=async s=>{
   const [d]=await Promise.all([p.waitForEvent('download'),click(s)]);
   return {file:await d.path(),name:d.suggestedFilename(),value:fs.readFileSync(await d.path(),'utf8')};
  };
  const quest=n=>'#quests .hubTile:nth-child('+n+') button:';
  const check=n=>click(quest(n)+'last-child'),edit=n=>click(quest(n)+'first-child');
  const open=()=>click('#hubOpen');
  const adjust=async(i,n)=>p.locator('#p'+i).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},n);
  assert.equal(await p.locator('#quests .hubTile').count(),6);
  if(process.env.SHOTS)await p.locator('#hub').screenshot({path:path.join(process.env.SHOTS,'hub.png')});
  await check(1);assert.match(await text('#hubNotice'),/还差/);
  await edit(1);await adjust(0,4);await open();await check(1);
  assert.match(await text('#labTotal'),/^1/);
  await click('#teacher summary');await p.selectOption('#rubric select:first-of-type >> nth=0','2');await click('#record');
  await click('[data-hub=shelf]');await click('#works .hubTile:first-child button:first-child');
  const frame=p.frameLocator('#webPlayer');
  await frame.locator('[data-bit="1"]').tap();
  await frame.getByText('游戏中',{exact:true}).waitFor();
  await p.fill('#advice','建议降低下落速度');await click('#saveAdvice');
  assert.match(await text('#works'),/建议降低/);
  await click('[data-hub=lab]');await check(6);assert.match(await text('#hubNotice'),/还差/);
  await click('#resume');await adjust(4,90);await open();await check(6);
  const report=JSON.parse((await download('#report')).value);
  assert.deepEqual(report.scores,[2,null,null,null]);assert.equal(report.suggestions,1);
  assert(!JSON.stringify(report).includes('建议降低'));
  const original=await p.evaluate(()=>makeProject());
  await click('[data-hub=web]');assert(await p.isDisabled('#webOut'));
  await p.fill('#intro','号码 13900000000');await click('#webTest');assert.match(await text('#hubNotice'),/联系方式/);
  const hostile='</script><img src=x onerror="alert(1)"> & 试玩';
  await p.fill('#intro',hostile);await p.check('#reviewed');await click('#webTest');
  await frame.locator('canvas').waitFor();assert.equal(await frame.locator('img').count(),0);
  await click('#backHub');
  const game=await download('#webOut');assert.equal(game.name,'index.html');
  for(const secret of [original.id,'建议降低','sc2classroom','tongxue.chaoneng.net'])assert(!game.value.includes(secret));
  assert.deepEqual(await p.evaluate(()=>makeProject()),original);
  await click('[data-hub=lab]');await edit(2);await click('#board');await click('[data-tab=rules]');await adjust(5,3);await open();await check(2);
  await edit(3);await p.evaluate(()=>{cfg[4]=1;refresh(true)});await open();await check(3);
  await edit(4);await p.evaluate(()=>{cfg[4]=2;refresh(true)});await adjust(5,5);await open();await check(4);
  await edit(5);await p.evaluate(()=>{cfg[142]=4;refresh(true)});await open();await check(5);
  assert.match(await text('#labTotal'),/^6/);
  await p.reload();assert.match(await text('#labTotal'),/^6/);
  for(const width of [320,390,930]){
   await p.setViewportSize({width,height:760});
   for(const id of ['shelf','web','lab']){
    await click('[data-hub='+id+']');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&$('#hub').scrollWidth<=$('#hub').clientWidth),id+' overflow '+width);
   }
  }
  await click('#teacher summary');await click('#clearClass');await click('#clearClass');
  assert.match(await text('#labTotal'),/^0/);assert(await p.evaluate(()=>versions.length>=6));
  await p.setViewportSize({width:320,height:720});
  await p.goto('data:text/html;base64,'+Buffer.from(game.value).toString('base64'));
  assert.equal(await p.locator('meta[name=description]').getAttribute('content'),hostile);
  assert.equal(await p.locator('img').count(),0);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.tap('[data-bit="1"]');await p.getByText('游戏中',{exact:true}).waitFor();
  await p.keyboard.press('Space');await p.getByText('已暂停',{exact:true}).waitFor();
  await click('#reset');await p.getByText('按 A 开始',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  console.log('Six challenges, local rubric, revision feedback, offline sandbox, mobile play, HTML escaping and privacy passed.');
 }finally{await b.close()}
})();
