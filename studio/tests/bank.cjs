const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../GameBox.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:940}}),errors=[];
  p.setDefaultTimeout(4000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,300))});await p.goto(url);
  const click=s=>p.click(s),project=()=>p.evaluate(()=>makeProject());
  const download=async selector=>{
   const [d]=await Promise.all([p.waitForEvent('download'),click(selector)]);
   return {name:d.suggestedFilename(),buffer:fs.readFileSync(await d.path()),mimeType:'application/octet-stream'};
  };
  const load=async f=>{await p.setInputFiles('#fileInput',f);await p.waitForTimeout(100)};
  await click('#libraryOpen');await click('#newQuiz');
  const old=await project();
  await click('#bankEdit');await click('[data-bank=nature]');
  if(process.env.SHOTS)await p.locator('#bank').screenshot({path:path.join(process.env.SHOTS,'bank.png')});
  const answer='.bankRow:first-child label:nth-child(2) input';
  await p.fill(answer,'太阳');await click('#bankApply');
  assert.match(await p.innerText('#bankStatus'),/相同/);assert.deepEqual(await project(),old);
  await p.fill(answer,'一二三四五六七八九十');await click('#bankApply');assert.match(await p.innerText('#bankStatus'),/太宽/);
  await click('#bankPaste summary');await p.fill('#bank textarea','A\tB');await click('#bankRead');
  assert.match(await p.innerText('#bankStatus'),/3 列/);
  await p.fill('#bank textarea','地球的天然卫星\t月球\t太阳\n6 × 7 = ?\t42\t36\n春天\tSPRING\tWINTER\n9 + 6 = ?\t15\t14\n');
  await click('#bankRead');await click('#bankAdd');await click('.bankRow:last-child button');
  await click('#bankApply');
  assert(await p.isHidden('#bank'),await p.innerText('#bankStatus'));
  const first=await project();assert.equal(first.format,'playbit-project/0.4');assert.equal(first.rules.goal,4);
  assert.equal(first.questions[0].answer,'月球');
  await click('[data-tab=blocks]');await click('#sampleBlock');await click('#addBlock');
  const quiz=await project();assert.equal(quiz.blocks.length,2);assert.deepEqual(quiz.questions,first.questions);
  await click('#restart');
  const choices=await p.evaluate(()=>{
   const moves=[];
   for(let i=0;i<cfg[141];i++){
    advance(0);advance(1);
    let correct=1;
    if(core.phase()!==1){
     correct=2;
     for(let j=0;j<45;j++)advance(0);
     advance(2);
    }
    if(core.phase()!==1)throw Error('bridge not open');
    moves.push(correct);
    for(let j=0;j<140&&core.crossings()===i;j++)advance(16);
   }
   return [moves,core.crossings(),core.phase()];
  });
  assert.deepEqual(choices.slice(1),[4,3]);
  const json=await download('#saveProject'),rom=await download('#export');await click('#share');const card=await download('#cardOut');
  assert.equal(rom.buffer.length,32768);assert.equal(rom.buffer[rom.buffer.indexOf('PBXBR001')+8+141],4);
  await p.reload();assert.deepEqual(await project(),quiz);
  await click('#bankEdit');await click('#bankClear');assert(!(await project()).questions);
  for(const file of [card,json,rom]){
   await click('#libraryOpen');await click('#newStar');await load(file);
   assert.deepEqual((await project()).questions,quiz.questions);
   assert.deepEqual(await download('#export'),rom);
  }
  await load(json);
  const broken=JSON.parse(json.buffer);broken.questions[0].answer='无效';
  await load({...json,buffer:Buffer.from(JSON.stringify(broken))});assert.deepEqual(await project(),quiz);
  const bytes=Buffer.from(rom.buffer);bytes[bytes.indexOf('PBXBR001')+8+141]=6;
  await load({...rom,buffer:bytes});assert.deepEqual(await project(),quiz);
  await click('#bankEdit');
  for(const width of [320,390,930]){
   await p.setViewportSize({width,height:780});
   assert(await p.evaluate(()=>$('#bank').scrollWidth<=$('#bank').clientWidth),'overflow '+width);
  }
  await click('#bank .close');await click('#hubOpen');await click('[data-hub=web]');await p.check('#reviewed');
  const web=await download('#webOut');assert(web.buffer.length<131072);
  await p.goto('data:text/html;base64,'+web.buffer.toString('base64'));
  await p.keyboard.press('z');await p.getByText('游戏中',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);console.log('Bank editing, TSV, bitmap checks, four crossings, blocks, JSON, card, web, GBA, recovery and mobile passed.');
 }finally{await browser.close()}
})();
