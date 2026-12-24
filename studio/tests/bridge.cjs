const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../GameBox.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:1280,height:900}});
  p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);
  const click=s=>p.click(s),read=()=>p.evaluate(()=>makeProject());
  const key=async k=>{await p.keyboard.press(k);await p.waitForTimeout(80)};
  const download=async selector=>{
   const [d]=await Promise.all([p.waitForEvent('download'),click(selector)]);
   return {buffer:fs.readFileSync(await d.path()),name:d.suggestedFilename(),mimeType:'application/octet-stream'};
  };
  const load=async f=>{await p.setInputFiles('#fileInput',f);await p.waitForTimeout(100)};
  const snap=async name=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png'),fullPage:true})};
  await click('[data-tab=lesson]');await click('#answers button:first-child');
  assert.match(await p.innerText('#answerResult'),/猜对了/);
  const original=await download('#export');
  await click('#libraryOpen');await snap('library');await click('#newBridge');
  const first=await read();
  assert.equal(first.template,'bridge@1');
  assert.deepEqual(first.tests.map(t=>t.open),[true,true,false]);
  await click('#pick');await click('[data-profile=one]');
  await click('#dark');await p.waitForFunction(()=>core.phase()===1);
  await p.evaluate(()=>{for(let i=0;i<63;i++)advance(16);document.activeElement.blur();document.querySelector('#toast').hidden=true});
  await snap('bridge');
  await p.keyboard.down('ArrowRight');await p.waitForFunction(()=>core.crossings()===1);await p.keyboard.up('ArrowRight');
  await click('#oneMake');await key('ArrowUp');await key('ArrowLeft');await key('z');
  assert.equal((await read()).rules.goal,2);
  await click('#rules .presets button:nth-child(2)');
  await click('#bright');await p.waitForFunction(()=>core.phase()===1);
  assert.deepEqual((await read()).tests.map(t=>t.open),[false,true,true]);
  await click('[data-tab=lesson]');await click('#answers button:first-child');
  assert.match(await p.innerText('#answerResult'),/猜对了/);
  await click('#goRules');await click('#rules .presets button:last-child');
  assert(await p.isHidden('#lightLab'));
  await click('[data-tab=art]');await click('#board');await click('[data-tab=rules]');
  const quiz=await read();
  assert(quiz.courier.custom);assert.deepEqual(quiz.tests.map(t=>t.open),[false,false,true]);
  const rom=await download('#export'),project=await download('#saveProject');
  assert.equal(rom.buffer.length,32768);
  assert.equal(rom.buffer[rom.buffer.indexOf('PBXBR001')+12],2);
  await click('#share');const card=await download('#cardOut');
  assert.equal(card.buffer.length,131072);
  await p.reload();assert.deepEqual(await read(),quiz);
  await click('#libraryOpen');await click('#newStar');
  assert.equal((await read()).template,'starcatch@2');
  await load(card);assert.deepEqual(await read(),quiz);
  await load(original);assert.equal((await read()).template,'starcatch@2');
  await load(rom);assert.deepEqual(await download('#export'),rom);
  await load(project);assert.deepEqual(await read(),quiz);
  for(const [file,pos] of [[rom,35],[rom,rom.buffer.indexOf('PBXBR001')+8],[card,270]]){
   const broken=Buffer.from(file.buffer);broken[pos]^=255;
   await load({...file,buffer:broken});assert.deepEqual(await read(),quiz);
   assert.doesNotMatch(await p.innerText('#toast'),/已打开/);
  }
  await click('[data-tab=versions]');await click('.item .row button, .item button');
  await click('#libraryOpen');await click('#newQuiz');await click('#restart');
  for(const width of [900,390,320]){
   await p.setViewportSize({width,height:760});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
  }
  assert.deepEqual(errors,[]);
  console.log('Template changes, light, ONE, MAKE, lesson, GBA, JSON, card, rejection and mobile widths passed.');
 }finally{await browser.close()}
})()
