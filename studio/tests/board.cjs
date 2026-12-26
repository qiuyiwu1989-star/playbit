// Fake Web Serial endpoint, wired to the same C implementation as the board firmware.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const {spawn}=require('node:child_process'),rl=require('node:readline');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../GameBox.html')).href+'#dev';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 const sim=spawn(process.argv[2],['--simulate']);
 try{
  const stream=rl.createInterface({input:sim.stdout}),p=await b.newPage(),errors=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.exposeFunction('exchangeFake',line=>new Promise(resolve=>{
   stream.once('line',response=>resolve(response+'\n'));sim.stdin.write(line);
  }));
  await p.addInitScript(()=>{
   Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>{
    let controller;
    return {open:async()=>{},close:async()=>{},
     readable:new ReadableStream({start(c){controller=c}}),
     writable:new WritableStream({async write(bytes){
      const resp=await window.exchangeFake(new TextDecoder().decode(bytes));
      controller.enqueue(new TextEncoder().encode(resp.slice(0,16)));
      controller.enqueue(new TextEncoder().encode(resp.slice(16)));
     }})};
   }}});
  });
  await p.goto(url);const click=s=>p.click(s);
  await click('#boardTools summary');await click('#boardConnect');
  await p.waitForFunction(()=>!$('#boardCopy').disabled);
  assert(await p.isDisabled('#boardWrite'));await click('#boardCopy');
  await p.evaluate(()=>{cfg[0]=5;refresh(true)});
  await click('#marketOpen');await click('[data-view=developer]');
  await click('#boardConnect');await p.waitForFunction(()=>!$('#boardRead').disabled);
  assert(await p.isDisabled('#boardWrite'));await click('#boardAgree');await click('#boardWrite');
  await p.waitForFunction(()=>!$('#boardCommit').disabled);await click('#boardCommit');
  await p.waitForFunction(()=>$('#boardMsg').innerText.includes('读回成功'));
  sim.stdin.write('BOOT\n');await click('#boardRead');await p.waitForFunction(()=>!$('#boardCopy').disabled);
  await click('#boardCopy');assert.equal(await p.evaluate(()=>cfg[0]),5);assert.deepEqual(errors,[]);
  console.log('Web Serial to native C simulator, fragmented reads, confirmed stage/commit and reboot passed.');
 }finally{sim.kill();await b.close()}
})();
