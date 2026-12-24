const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../GameBox.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const p=await b.newPage({viewport:{width:1240,height:900}}),errors=[];
  p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);
  const read=()=>p.evaluate(()=>makeProject()),click=s=>p.click(s),press=k=>p.keyboard.press(k);
  const snap=async(name,fullPage=false)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png'),fullPage})};
  const get=async s=>{
   const [d]=await Promise.all([p.waitForEvent('download'),click(s)]);
   return {name:d.suggestedFilename(),mimeType:'application/octet-stream',buffer:fs.readFileSync(await d.path())};
  };
  const load=async file=>{await p.setInputFiles('#fileInput',file);await p.waitForTimeout(100)};
  await click('[data-tab=blocks]');await click('#sampleBlock');
  await click('#addBlock');await click('.chain:first-child [aria-label="下移"]');
  assert.equal((await read()).blocks[0].do,'heal');await click('#undoBlock');
  await p.selectOption('.chain:last-child [aria-label="条件"]','2');
  await p.selectOption('.chain:last-child [aria-label="事件"]','1');
  await p.selectOption('.chain:last-child [aria-label="动作"]','1');
  await p.fill('#projectName','星光冲刺');await press('Enter');
  await click('#runBlocks');await p.waitForFunction(()=>core.triggered(0)===1);
  await snap('blocks',true);
  const original=await read();
  assert.deepEqual(original.blocks[1],{when:'success',if:'progressAtLeast',limit:3,do:'boost',value:2});
  const json=await get('#saveProject'),rom=await get('#export');
  assert.equal(original.format,'playbit-project/0.2');
  await click('#share');const card=await get('#cardOut');
  for(const bad of [[...original.blocks,...original.blocks,original.blocks[0]],[{...original.blocks[0],value:4}],[{...original.blocks[0],when:'unsupported'}]]){
   await load({...json,buffer:Buffer.from(JSON.stringify({...original,blocks:bad}))});
   assert.deepEqual(await read(),original);
  }
  await click('#osOpen');await click('#pin');await snap('os');
  await click('#osFav');await press('z');
  await press('m');await press('ArrowRight');await press('z');
  await click('#osHome');assert.equal(await p.innerText('#osLaunch'),'继续游戏');
  await click('#osLaunch');await click('#osLaunch');
  assert.match(await p.innerText('#osMessage'),/已保存/);
  await click('#osHome');await click('#osPrefs');
  await click('#swapSkin');await click('#osAll');await click('#os .close');
  assert.deepEqual(await read(),original);
  await p.reload();await click('[data-tab=versions]');await click('.item:first-child button');
  const copy=await read();assert.equal(copy.rules.lives,4);assert.deepEqual(copy.blocks,original.blocks);
  assert.notEqual(copy.id,original.id);
  await click('#osOpen');await click('#osFav');assert.match(await p.innerText('#osShelf'),/星光冲刺/);
  assert(await p.locator('#launcher').evaluate(el=>el.classList.contains('sea')));
  await click('#os .close');
  await load(rom);assert.deepEqual(await get('#export'),rom);
  await load(card);assert.deepEqual(await read(),original);
  await click('#libraryOpen');await click('#newBridge');await click('[data-tab=blocks]');
  await click('#sampleBlock');await click('#runBlocks');await press('x');
  await p.waitForFunction(()=>core.triggered(0)===1);
  await click('#addBlock');await click('#addBlock');await click('#addBlock');
  assert(await p.isDisabled('#addBlock'));
  const full=await get('#export');await load(full);
  assert.equal((await read()).blocks.length,4);
  await load(json);assert.deepEqual(await read(),original);
  for(const width of [930,390,320]){
   await p.setViewportSize({width,height:750});await click('[data-tab=blocks]');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'studio overflow '+width);
   await click('#osOpen');
   assert(await p.evaluate(()=>$('#os').scrollWidth<=$('#os').clientWidth),'os overflow '+width);
   await click('#os .close');
  }
  assert.deepEqual(errors,[]);
  console.log('Blocks, ROM, card, launcher, HOME resume, OS copy, favorites and narrow views passed.');
 }finally{await b.close()}
})()
