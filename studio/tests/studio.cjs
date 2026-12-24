// Run after bundle.py with Playwright installed. No hardware required.
const { chromium }=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../GameBox.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true});
 const p=await b.newPage({viewport:{width:1230,height:800}});p.setDefaultTimeout(3000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const snap=async n=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png')})};
 try{
 await p.goto(url);await p.waitForFunction(()=>typeof core!=='undefined' && !!core);
 const click=s=>p.click(s),press=s=>p.keyboard.press(s),choose=async k=>{await click('#pick');await click('[data-profile="'+k+'"]')};
 const mode=async n=>p.waitForFunction(n=>lastState===n,n);
 const data=()=>p.evaluate(()=>[profile.id,lcd.width,lcd.height,filename(),bindings()[2]]);
 const baseline=await data();
 await press('z');await mode(1);await click('#pick');await snap('profiles');
 await click('[data-profile=wide]');await mode(1);await snap('wide');
 assert.deepEqual(await data(),['wide',480,320,baseline[3],'KeyZ']);
 assert.equal(await p.locator('#install').count(),0);
 await click('#keyEdit');await click('#bindings .row:nth-child(3) button');await press('k');await click('#saveKeys');
 await p.reload();await p.waitForSelector('#state');assert.deepEqual(await data(),['wide',480,320,baseline[3],'KeyK']);
 await press('k');await mode(1);await press('Space');await mode(2);
 await choose('square');await mode(2);await snap('square');
 assert.deepEqual(await data(),['square',240,240,baseline[3],'KeyZ']);
 assert.deepEqual(await p.evaluate(()=>targetRect),[0,40,240,160]);
 await click('#pick');await click('#newProfile');await p.fill('#customName','Test 01');await p.fill('#customW','240');await p.fill('#customH','320');
 await click('#customForm .primary');await mode(2);assert.equal((await data())[2],320);
 assert.deepEqual(await p.evaluate(()=>targetRect),[0,80,240,160]);
 await click('#focus');assert.equal((await data())[2],160);await press('Escape');assert.equal((await data())[2],320);
 await p.reload();assert.equal((await data())[2],320);
 await click('#pick');await click('#removeProfile');assert.deepEqual(await data(),baseline);
 for(const [width,height] of [[1260,816],[930,665],[390,780]]){
  await p.setViewportSize({width,height});
  for(const id of ['wide','square','pixelone']){
   await choose(id);
   const [screen,stage,button]=await Promise.all(['#screen','.stage','.round.a'].map(s=>p.locator(s).boundingBox()));
   assert(screen.width>90 && screen.height>60 && screen.y>=stage.y && screen.y+screen.height<stage.y+stage.height);
   assert(button.x>screen.x+screen.width||button.y>screen.y+screen.height);
   await click('#focus');await press('Escape');
   if(width===390&&id==='wide')await snap('narrow-wide');
  }
 }
 assert.deepEqual(errors,[]);console.log('Profile switching, remapping, virtual device creation, resizing passed.');
 }finally{await b.close()}
})()
