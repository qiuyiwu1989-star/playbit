const triggerNames=['遮光','见光','单词'];
const isBridge=()=>meta.template===BRIDGE;
const current=()=>templates[meta.template||STAR];
function engine(t){
 return new WebAssembly.Instance(new WebAssembly.Module(t.wasm)).exports;
}
function activate(){
 const t=current();
 core=t.core;params=new Uint8Array(core.memory.buffer,core.settings(),t.size||141);
 video=null;lastState=-1;reset();
 const bridge=isBridge();
 frameIndex=0;mapUndo=[];tileBrush=1;routeOn=false;
 $('[data-tab=map]').hidden=$('#poses').hidden=!isMaze();
 updateFrames();
 $('#presetTitle').textContent=bridge?'哪种条件能搭桥？':'难度预设';
 $('#artName').textContent=bridge?'信使像素画板':'飞船像素画板';
 $('#stock').textContent=bridge?'原版信使':'原版飞船';
 $('#artTip').textContent=bridge?'画一个送信的小伙伴。选橡皮擦清除像素，脚下的碰撞点保持不变。':'拖动画笔改造飞船。选橡皮擦清除像素，尾焰由游戏自动绘制。';
 $('.cover').classList.toggle('courier',bridge);
 $('.cover').classList.toggle('miner',isMaze());
 $('.cover canvas')?.remove();
 if(isMaze()){
  $('#artName').textContent='探险员';$('#stock').textContent='还原此帧';
  $('#artTip').textContent='帧 1 是站姿。移动时在两帧间切换，可在玩法里调整换帧间隔。';
  const pic=document.createElement('canvas');pic.width=24;pic.height=23;
  mapImage(t.defaults);pic.getContext('2d').drawImage(tileBuffer,0,22,24,23,0,0,24,23);$('.cover').append(pic);
 }
 all('#rules .presets button').forEach((b,i)=>b.textContent=(bridge?triggerNames:['轻松','标准','挑战'])[i]);
 t.fields.forEach(([label,min,max,step],i)=>{
  const input=$('#p'+i);
  input.previousElementSibling.firstChild.textContent=label;
  Object.assign(input,{min,max,step});
 });
 updateKeys();
}
function initializeGames(){
 for(const [key,t] of Object.entries(templates)){
  const cover=engine(t);
  new Uint8Array(cover.memory.buffer,cover.settings(),t.size||141).set(t.defaults);
  cover.begin();
  const addr=cover.frame(0),pixels=new Uint8ClampedArray(cover.memory.buffer,addr,240*160*4);
  $(key===MAZE?'#newMaze canvas':key===STAR?'#newStar canvas':'#newBridge canvas').getContext('2d').putImageData(new ImageData(pixels,240,160),0,0);
 }
 activate();requestAnimationFrame(loop);
}
function createGame(key,quiz=false){
 const t=templates[key],data=t.defaults.slice();
 if(quiz)data[4]=2;
 $('#library').close();
 replaceDraft({cfg:data,meta:fresh(quiz?'单词桥':t.title,key)});
}
$('#newStar').onclick=()=>createGame(STAR);
$('#newBridge').onclick=()=>createGame(BRIDGE);
$('#newQuiz').onclick=()=>createGame(BRIDGE,true);
$('#libraryOpen').onclick=()=>openSettings($('#library'));
$('#oneMake').onclick=()=>$('#make').click();
function liveLight(){
 if(!isBridge()||cfg[4]===2)return;
 const intro=core.state()===0,light=intro?(cfg[4]?0:100):core.ambient();
 const state=intro?'拖动滑杆开始':core.state()===2?'暂停中':core.phase()===1?'桥已出现':core.phase()===2?'掉落中':core.phase()===3?'已通关':core.phase()===4?'本局结束':'等待搭桥';
 const caption=state+' · '+(intro?0:core.crossings())+'/'+cfg[124];
 if($('#lightState').textContent!==caption)$('#lightState').textContent=caption;
 if(+$('#light').value!==light)$('#light').value=light;
 if($('#reading').textContent!==light+'%'){
  $('#reading').textContent=light+'%';$('#light').style.setProperty('--fill',light+'%');
 }
}
function illuminate(value){
 if(lastState===0||lastState===3)reset(true);
 if(lastState===2){advance(8);advance(0)}
 core.illuminate(value);advance(0);
}
$('#light').oninput=e=>illuminate(+e.target.value);
$('#light').onpointerup=e=>e.target.blur();
$('#dark').onclick=()=>illuminate(0);
$('#bright').onclick=()=>illuminate(100);
function describe(){
 const bridge=isBridge(),quiz=bridge&&cfg[4]===2;
 $('#lightLab').hidden=!bridge||quiz;
 $('#bankBar').hidden=!quiz;
 $('#bankLabel').textContent=cfg[141]?cfg[141]+' 道自编题':'内置单词';
 $('#bankEdit').textContent=cfg[141]?'编辑题库':'自己出题';
 $('#p4').parentElement.hidden=bridge;
 $('#p2').parentElement.hidden=$('#p3').parentElement.hidden=quiz;
 if(isMaze()){
  const {gems,blocked}=inspectMap(cfg);
  $('#scoreHint').textContent=blocked.length?'地图有被隔开的目标。到「地图」修通路线。':
   '方向键移动，收集 '+gems+' 颗水晶后去出口。'+(cfg[4]?'按住 '+keyName(bindings()[3])+' 冲刺。':'')+'点「地图」编辑关卡。';
  return;
 }
 if(!bridge){
  $('#scoreHint').textContent='从第 '+cfg[124]+' 颗起翻倍 · 连拿三颗得 '+scoreTests(cfg[124])[0].expectedScore+' 分';
  return;
 }
 const [,r,a,b]=bindings().map(keyName);
 $('#scoreHint').textContent=quiz?'按 '+a+' 开始，按 '+a+' 或 '+b+' 选择答案。答对后按 '+r+' 走到旗帜，选错扣一颗心。':
  '亮度 '+(cfg[4]?'≥':'≤')+' '+cfg[2]+'% 时搭桥。按 '+a+' 开始，按 '+b+(cfg[4]?' 照亮':' 遮光')+'，按 '+r+' 过桥。第二关起光线会变化，可再按 '+b+'。';
 liveLight();
}
function downloadBytes(name,bytes){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes]));
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
$('#share').onclick=()=>{
 $('#exchangeSummary').textContent=meta.title+' · '+current().title+' · '+filename();
 openSettings($('#exchange'));
};
$('#romOut').onclick=()=>{$('#exchange').close();$('#export').click()};
$('#readBack').onclick=()=>{$('#exchange').close();$('#openProject').click()};
$('#cardOut').onclick=()=>{
 const project=makeProject(),card=PlayCard.blank();
 const bytes=new TextEncoder().encode(JSON.stringify(project));
 PlayCard.save(card,bytes,{provision:true});
 parseProject(new TextDecoder().decode(PlayCard.latest(card).data));
 downloadBytes(filename().slice(0,-4)+'-v'+project.revision+'.pbc',card);
 rememberExport(project);$('#exchange').close();
};
function openCard(data){
 const slot=PlayCard.latest(data);
 if(!slot)throw Error('没有可恢复的有效作品区');
 return parseProject(new TextDecoder('utf-8',{fatal:true}).decode(slot.data));
}
function recoverRom(data){
 for(const [key,t] of Object.entries(templates)){
  if(data.length!==t.rom.length||!t.rom.every((v,i)=>(i>=t.offset&&i<t.offset+(t.size||141))||v===data[i]))continue;
  const values=Array.from(data.slice(t.offset,t.offset+(t.size||141)));
  if(key===BRIDGE&&!values.slice(141).some(Boolean))values.length=141;
  while(key!==MAZE&&values.length<=141&&values.length>125&&values.slice(-4).every(x=>x===0))values.length-=4;
  validateConfig(t,values);
  return {cfg:values,meta:fresh(t.title+'副本',key)};
 }
 throw Error('只能取回由这版 Studio 导出的原始 GBA，未更改草稿');
}
