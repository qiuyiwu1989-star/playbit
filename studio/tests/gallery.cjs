const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../GameBox.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const p=await b.newPage({viewport:{width:1280,height:980}}),errors=[],net=[];
  p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  const click=s=>p.click(s);
  await p.goto(url);await click('#libraryOpen');await click('#newMaze');
  await click('#libraryOpen');await click('#newQuiz');await click('#bankEdit');await click('[data-bank=nature]');
  await click('#bankApply');
  await p.fill('#projectName','自然探秘桥');await p.locator('#projectName').blur();
  const saved=await p.evaluate(()=>makeProject());
  assert.equal(await p.evaluate(()=>versions[0].meta.title),'单词桥');
  if(process.env.SHOTS){
   fs.writeFileSync(path.join(process.env.SHOTS,'sample.json'),JSON.stringify(saved,null,2)+'\n');
   fs.writeFileSync(path.join(process.env.SHOTS,'config.json'),JSON.stringify(await p.evaluate(()=>cfg)));
  }
  await click('#hubOpen');await click('[data-hub=shelf]');
  const choose=i=>click('#works .hubTile:nth-child('+i+') input');
  await choose(1);await choose(4);await choose(3);
  await p.fill('#exhibitName','PlayBit · 同学游戏实验室');
  assert(await p.isDisabled('#exportShow'));
  await click('#testShow');
  assert.equal(await p.innerText('#hubNotice'),'');
  const gallery=p.frameLocator('#webPlayer');
  await gallery.locator('.work').first().click();
  const inner=gallery.frameLocator('iframe');
  await inner.locator('[data-bit="1"]').click();
  await inner.getByText('游戏中',{exact:true}).waitFor();
  await gallery.locator('dialog button').click();await click('#backHub');
  await click('#approveShow');await choose(3);assert(await p.isDisabled('#exportShow'));await choose(3);
  await click('#approveShow');
  const [d]=await Promise.all([p.waitForEvent('download'),click('#exportShow')]);
  const file=await d.path(),content=fs.readFileSync(file,'utf8');
  assert.equal(d.suggestedFilename(),'index.html');
  assert(content.length<2097152&&!content.includes(saved.id)&&!content.includes('月球'));
  assert.deepEqual(await p.evaluate(()=>makeProject()),saved);
  if(process.env.SHOTS)fs.copyFileSync(file,path.join(process.env.SHOTS,'show.html'));
  const standalone=path.join(path.dirname(file),'show.html');fs.copyFileSync(file,standalone);
  await p.goto(require('node:url').pathToFileURL(standalone).href);
  assert.equal(await p.locator('.work').count(),3);
  assert.deepEqual(await p.locator('.work strong').allTextContents(),['自然探秘桥　▶','星际接球员　▶','晶洞探险　▶']);
  await p.setViewportSize({width:1020,height:610});
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'show.png')});
  await p.setViewportSize({width:320,height:740});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const card of await p.locator('.work').all()){
   await card.click();
   const game=p.frameLocator('iframe');
   await game.locator('[data-bit="1"]').click();await game.getByText('游戏中',{exact:true}).waitFor();
   await click('dialog button');
  }
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
  console.log('Gallery selection, preview, nested game, export, return, three offline games and mobile passed.');
 }finally{await b.close()}
})();
