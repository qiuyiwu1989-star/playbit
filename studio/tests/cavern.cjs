const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../GameBox.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const p=await b.newPage({viewport:{width:1280,height:900}}),errors=[];
  p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
  const read=()=>p.evaluate(()=>makeProject()),click=s=>p.click(s),paint=async(x,y)=>{
   const r=await p.locator('#mapBoard').boundingBox();
   await p.mouse.click(r.x+r.width*(x+.5)/10,r.y+r.height*(y+.5)/6);
  };
  const get=async s=>{
   const [d]=await Promise.all([p.waitForEvent('download'),click(s)]);
   return {name:d.suggestedFilename(),mimeType:'application/octet-stream',buffer:fs.readFileSync(await d.path())};
  };
  const load=async file=>{await p.setInputFiles('#fileInput',file);await p.waitForTimeout(120)};
  await click('#libraryOpen');await click('#newMaze');
  const start=await read();
  assert.equal(start.template,'cavern@1');assert.equal(start.map.tiles.length,60);
  const directions=await p.evaluate(()=>safeRoute(cfg));
  assert.equal(directions.length,29);
  await click('#autoMap');
  await p.waitForFunction(()=>lastState===3&&core.victory(),null,{timeout:12000});
  assert.equal(await p.evaluate(()=>core.crystals()),4);
  await click('#emptyMap');await paint(1,0);await paint(0,1);
  assert(await p.isDisabled('#testMap'));assert(await p.isDisabled('#autoMap'));
  await click('#mapUndo');assert(await p.isEnabled('#testMap'));
  await click('[data-brush="2"]');await paint(3,0);
  await click('[data-brush="3"]');await paint(9,1);
  await click('[data-brush="4"]');await paint(4,0);
  await click('[data-brush="5"]');await paint(8,1);
  await click('[data-brush="6"]');await paint(2,0);
  await click('[data-tab=art]');await click('[data-pose="1"]');await click('#board');
  assert.notDeepEqual((await read()).explorer.stride,start.explorer.stride);
  assert.deepEqual((await read()).explorer.pixels,start.explorer.pixels);
  await click('#undo');assert.deepEqual((await read()).explorer.stride,start.explorer.stride);
  await click('#board');await click('[data-tab=blocks]');await click('#sampleBlock');await click('#runBlocks');
  await p.keyboard.press('ArrowRight');await p.waitForFunction(()=>core.triggered(0)===1);
  await click('#make');await p.keyboard.press('ArrowRight');await p.waitForTimeout(100);await p.keyboard.press('z');
  await p.waitForFunction(()=>lastState===1);
  const project=await read();assert.equal(project.rules.lives,4);
  assert.equal(project.map.tiles[3],2);assert.equal(project.blocks.length,1);
  const json=await get('#saveProject'),rom=await get('#export');
  assert.equal(rom.buffer.length,32768);assert.equal(rom.buffer[rom.buffer.indexOf('PBXMA001')+8+141+3],2);
  await click('#share');const card=await get('#cardOut');
  await click('#libraryOpen');await click('#newStar');assert(await p.isHidden('[data-tab=map]'));
  await load(rom);assert.deepEqual(await get('#export'),rom);
  await load(card);assert.deepEqual(await read(),project);
  await load(json);assert.deepEqual(await read(),project);
  await p.reload();assert.deepEqual(await read(),project);
  const broken=JSON.parse(json.buffer);broken.map.tiles[0]=2;
  await load({...json,buffer:Buffer.from(JSON.stringify(broken))});assert.deepEqual(await read(),project);
  await click('#osOpen');await click('#osLaunch');await click('#osMake');
  await p.keyboard.press('z');await click('#osLaunch');await click('#os .close');
  await click('[data-tab=versions]');await click('.item:first-child button');
  assert.deepEqual((await read()).explorer,project.explorer);assert.deepEqual((await read()).map,project.map);
  for(const width of [320,390,930]){
   await p.setViewportSize({width,height:760});await click('[data-tab=map]');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'map overflow '+width);
   await click('[data-tab=art]');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'art overflow '+width);
  }
  assert.deepEqual(errors,[]);console.log('Cavern route',directions.join(','),'passed. Map, animation, blocks, MAKE, OS, JSON, card and GBA round trip passed.');
 }finally{await b.close()}
})()
