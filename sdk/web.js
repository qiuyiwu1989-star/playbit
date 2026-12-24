// A public page contains a single trusted runtime and a plain byte array.
// Never interpolate a project object, editor state or user text into executable JS.
function playInstructions(template,data){
 if(template==='cavern@1')return '方向键移动，收齐水晶后走到出口。'+(data[4]?'按住 B 冲刺。':'');
 if(template==='starcatch@2')return '左右移动接住星星，避开陨石。按住 B 加速。';
 if(data[4]===2)return '用 A 或 B 选出正确答案，答对后向右走到旗帜。';
 return '按 B '+(data[4]?'照亮':'遮光')+'搭桥，按住右键过桥。下一关再按 B。';
}
function playStandalone(wasm,settings){
 const bytes=s=>Uint8Array.from(atob(s),ch=>ch.charCodeAt(0));
 const vm=new WebAssembly.Instance(new WebAssembly.Module(bytes(wasm))).exports;
 const screen=document.querySelector('canvas'),ctx=screen.getContext('2d');
 const keys={ArrowLeft:32,ArrowRight:16,ArrowUp:64,ArrowDown:128,KeyZ:1,KeyX:2,Space:8,Enter:1};
 const held=new Map(),buttons=[...document.querySelectorAll('[data-bit]')];
 let pulse=0,last=0,state=-1,image;
 function draw(input){
  const address=vm.frame(input);
  image??=new ImageData(new Uint8ClampedArray(vm.memory.buffer,address,240*160*4),240,160);
  ctx.putImageData(image,0,0);
  if(state!==vm.state()){
   state=vm.state();
   document.querySelector('#status').textContent=['按 A 开始','游戏中','已暂停','按 A 再来','修改中'][state];
   document.querySelector('#pause').textContent=state===2?'继续':'暂停';
   document.querySelector('#pause').disabled=state!==1&&state!==2;
  }
 }
 function mask(){let bits=0;for(const value of held.values())bits|=value;return bits}
 function set(id,bit){
  if(bit){held.set(id,bit);pulse|=bit}else held.delete(id);
  const bits=mask();
  for(const b of buttons)b.classList.toggle('pressed',!!(bits&+b.dataset.bit));
 }
 function clear(){
  held.clear();pulse=0;last=0;set('',0);
 }
 function start(){
  clear();new Uint8Array(vm.memory.buffer,vm.settings(),settings.length).set(settings);
  vm.begin();draw(0);
 }
 for(const b of buttons){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(e.pointerId,+b.dataset.bit)};
  b.onlostpointercapture=e=>set(e.pointerId,0);
  b.onclick=e=>{if(!e.detail)pulse|=+b.dataset.bit};
 }
 window.onkeydown=e=>{
  if(!keys[e.code]||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Enter'&&e.target.tagName==='BUTTON')return;
  e.preventDefault();if(!e.repeat)set(e.code,keys[e.code]);
 };
 window.onkeyup=e=>set(e.code,0);
 window.onblur=()=>{clear();if(state===1){draw(0);draw(8);draw(0)}};
 document.querySelector('#reset').onclick=start;
 document.querySelector('#pause').onclick=()=>pulse|=8;
 function frame(now){
  last=Math.max(last,now-80);
  while(now-last>=1000/60){draw(mask()|pulse);pulse=0;last+=1000/60}
  requestAnimationFrame(frame);
 }
 start();requestAnimationFrame(frame);
}
function gamePage(sdk,project,description,license){
 const {meta,cfg}=sdk.parseProject(JSON.stringify(project)),t=sdk.templates[meta.template];
 sdk.playable(t,cfg);
 // The public game only needs the visible pixels, never editable text or dormant rows.
 if(cfg.length===sdk.bankSize){
  if(cfg[4]!==2)cfg.length=141;
  else{
   const visible=Math.min(cfg[141],cfg[124]);
   for(let i=0;i<visible;i++)cfg.fill(0,142+i*768,270+i*768);
   cfg.fill(0,142+visible*768);
  }
 }
 const help=playInstructions(meta.template,cfg);
 const text=description.trim()||help;
 for(const value of [meta.title,text]){
  sdk.ensure(value.length<=120&&!/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(value),'请用一行文字介绍作品');
  sdk.ensure(!/[@＠]|(?:https?:\/\/|www\.)|(?:\d[ -]?){7}/iu.test(value),'请移除标题或简介中的联系方式、长号码和网址');
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const title=escape(meta.title),intro=escape(text);
 let binary='';
 for(const byte of t.wasm)binary+=String.fromCharCode(byte);
 const controls=[[32,'←'],[64,'↑'],[16,'→'],[128,'↓'],[2,'B'],[1,'A']]
  .map(([bit,key])=>'<button data-bit="'+bit+'">'+key+'</button>').join('');
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'+
 '<meta name="viewport" content="width=device-width, initial-scale=1">'+
 '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\' \'wasm-unsafe-eval\'; base-uri \'none\'; form-action \'none\'">'+
 '<title>'+title+'</title><meta name="description" content="'+intro+'">'+
 '<meta property="og:title" content="'+title+'"><meta property="og:description" content="'+intro+'">'+
 '<style>*{box-sizing:border-box}body{background:#100f21;color:white;margin:0;font:15px/1.55 system-ui,sans-serif}'+
 'main{width:min(94%,650px,85vh);margin:3vh auto}header,section{display:flex;align-items:center;justify-content:space-between;gap:8px}'+
 'header{color:#b5a6ff;font:bold 13px monospace;letter-spacing:1px}#status{color:#76eed3}h1{margin:10px 0 0;font-size:clamp(22px,4vw,32px)}'+
 'p,h1{overflow-wrap:anywhere}p{margin:6px 0 14px;color:#cecce1}canvas{display:block;width:100%;image-rendering:pixelated;border-radius:12px;outline:3px solid #48426b}'+
 'button{color:white;background:#34304f;padding:9px 12px;border:none;border-radius:12px;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;font:bold 14px system-ui}'+
 'section{margin:18px 0 10px}section span{flex:1;color:#bab7dc;font-size:13px}article{display:grid;grid-template-columns:repeat(3,1fr) .5fr 1.3fr 1.3fr;gap:6px}'+
 'article button{min-height:44px;font-size:22px;box-shadow:0 4px #070611}button[data-bit="128"]{grid-area:2/2}button[data-bit="2"]{grid-area:1/5/3;background:#6140c2}button[data-bit="1"]{grid-area:1/6/3;background:#ff985e;color:#2c1b26}'+
 'button.pressed,button:active{transform:translateY(3px);filter:brightness(1.4)}details{color:#aaa5c5;font-size:12px}pre{white-space:pre-wrap;overflow-wrap:anywhere}'+
 '@media(orientation:landscape) and (max-height:560px){main{width:96%;margin:2vh auto}canvas{float:left;width:min(56%,105vh);margin-right:3%}section,article{overflow:hidden}article{gap:3px}article button{padding:2px}details{clear:both}}</style></head>'+
 '<body><main><header>PLAYBIT / ARCADE <span id="status" role="status"></span></header><h1>'+title+'</h1>'+
 (text===help?'':'<p>'+intro+'</p>')+'<p>'+help+'</p><canvas width="240" height="160" aria-label="游戏画面"></canvas>'+
 '<section><span>Z / X 对应 A / B<br>空格暂停</span><button id="pause">暂停</button><button id="reset">重置</button></section>'+
 '<article>'+controls+'</article><p>用方向键或触摸按钮试玩。</p>'+
 '<details><summary>PlayBit 引擎 · Apache-2.0</summary><pre>'+escape(license)+'</pre></details></main>'+
 '<script>('+playStandalone.toString()+')("'+btoa(binary)+'",'+JSON.stringify(cfg)+')<\/script></body></html>';
}
if(typeof module!=='undefined')module.exports=gamePage;
