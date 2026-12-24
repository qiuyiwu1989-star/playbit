// Run with the same environment variables as studio.cjs. No USB devices are used.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../GameBox.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true});
 const errors=[];
 async function fresh(){
  const p=await browser.newPage({viewport:{width:1260,height:816}});
  p.setDefaultTimeout(3500);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);await p.waitForFunction(()=>window.document.querySelector('#scoreHint').textContent.includes('分'));
  return p;
 }
 const out=process.env.SHOTS;
 async function download(p,selector){
  const [d]=await Promise.all([p.waitForEvent('download'),p.click(selector)]);
  return {bytes:fs.readFileSync(await d.path()),name:d.suggestedFilename()};
 }
 const read=p=>p.evaluate(()=>makeProject());
 const key=async(p,k)=>{await p.keyboard.press(k);await p.waitForTimeout(75)};
 const file=buffer=>({name:'test.playbit.json',mimeType:'application/json',buffer});
 try{
  const p=await fresh();
  assert.equal((await read(p)).tests[0].expectedScore,30);
  assert.equal(await p.evaluate(()=>builtins.length),3);
  await p.evaluate(()=>{
   localStorage.setItem('sc2activeDevice','"old-removed-profile"');
   const old=cfg.slice(0,124);old[0]=4;old[6]=1;old[123]=6;
   write('draft',old);write('versions',[{cfg:old,name:'v0.2',time:'legacy'}]);
  });
  await p.reload();
  assert.deepEqual(await p.evaluate(()=>[profile.id,cfg.length,cfg[0],cfg[123],cfg[124],versions[0].cfg.length]),['pixelone',125,4,6,5,125]);
  await p.click('#createProject');await p.fill('#projectName','三连星');await key(p,'Enter');
  await p.click('#save');await p.click('[data-tab=rules]');
  await p.click('#make');await p.waitForFunction(()=>lastState===4);
  await key(p,'ArrowRight');await key(p,'x');assert.equal((await read(p)).rules.lives,3);
  await key(p,'z');assert.equal(await p.evaluate(()=>lastState),4);
  await key(p,'ArrowUp');await key(p,'ArrowLeft');await key(p,'ArrowLeft');
  if(out)await p.screenshot({path:path.join(out,'make.png')});
  await key(p,'z');assert.equal(await p.evaluate(()=>lastState),1);
  const project=await read(p);assert.equal(project.rules.comboThreshold,3);
  assert.deepEqual(project.tests.map(t=>t.expectedScore),[40,30,80]);
  assert.equal(project.revision,2);assert.equal(project.parent.revision,1);
  const lesson=await download(p,'#saveProject'),rom=await download(p,'#export');
  assert.deepEqual(JSON.parse(lesson.bytes),project);assert.equal(rom.bytes.length,32768);
  assert.equal(rom.bytes[rom.bytes.indexOf('GBXSC002')+8+124],3);
  if(out){
   fs.writeFileSync(path.join(out,'lesson.playbit.json'),lesson.bytes);
   fs.writeFileSync(path.join(out,rom.name),rom.bytes);
  }
  await p.click('[data-tab=art]');await p.click('#board');await p.click('.swatches button:last-child');
  assert.equal((await read(p)).ship.custom,true);
  const custom=await download(p,'#saveProject'),customRom=await download(p,'#export');
  const q=await fresh();
  await q.setInputFiles('#fileInput',file(custom.bytes));
  await q.waitForFunction(()=>cfg[6]===1);
  assert.deepEqual(await read(q),JSON.parse(custom.bytes));
  assert.deepEqual(await download(q,'#export'),customRom);
  await q.reload();assert.deepEqual(await read(q),JSON.parse(custom.bytes));
  const good=await read(q);
  for(const corrupt of ['invalid',JSON.stringify({...good,tests:[]}),JSON.stringify({...good,theme:45}),JSON.stringify({...good,content:'00000000'}),JSON.stringify({...good,template:'starcatch@100'})]){
   await q.setInputFiles('#fileInput',file(Buffer.from(corrupt)));await q.waitForTimeout(60);
   assert.deepEqual(await read(q),good);
  }
  await q.click('#make');await key(q,'Space');await key(q,'z');assert.equal((await read(q)).rules.comboThreshold,5);
  await q.click('[data-tab=versions]');await q.click('.item:first-child button');
  assert.equal((await read(q)).rules.comboThreshold,5);
  for(const width of [930,390]){
   await q.setViewportSize({width,height:750});await q.click('[data-tab=rules]');
   assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(out)await q.screenshot({path:path.join(out,'w'+width+'.png')});
  }
  assert.deepEqual(errors,[]);console.log('Project migration, MAKE, scoring, save / import, sprite, version, malformed file and ROM equality passed.',rom.name);
 }finally{await browser.close()}
})()
