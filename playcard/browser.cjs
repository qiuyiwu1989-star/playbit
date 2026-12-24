const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const url=f=>require('node:url').pathToFileURL(require('node:path').resolve(f)).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const p=await b.newPage({viewport:{width:1180,height:850}}),errs=[];
  p.on('pageerror',e=>errs.push(e.message));await p.goto(url('双区写卡演示.html'));
  for(const [action,value] of [['reset',30],['cut',30],['save',40],['damage',30]]){
   await p.click('#'+action);assert.equal(await p.innerText('#score'),value+' 分');
   if(action==='cut'&&process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/card-review.png'});
   const [download]=await Promise.all([p.waitForEvent('download'),p.click('#download')]);
   const raw=fs.readFileSync(await download.path());
   assert(raw.equals(fs.readFileSync(value===40?'三连星.playbit.json':'基线五连.playbit.json')));
   const q=await b.newPage();q.on('pageerror',e=>errs.push(e.message));q.setDefaultTimeout(3000);
   await q.goto(url(process.env.STUDIO||'../studio/GameBox.html'));
   await q.setInputFiles('#fileInput',{name:'test.playbit.json',mimeType:'application/json',buffer:raw});
   await q.waitForFunction(()=>document.getElementById('projectName').value==='三连星');
   assert.deepEqual(await q.evaluate(()=>makeProject()),JSON.parse(raw));
   console.log(action,value,'Studio OK');await q.close()
  }
  await p.setViewportSize({width:390,height:800});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errs,[]);
 }finally{await b.close()}
})()
