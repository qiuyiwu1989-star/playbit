const isMaze=()=>meta.template===MAZE;
let mapUndo=[],frameIndex=0,tileBrush=1,routeOn=false;
const brushNames=['地面','墙壁','起点','出口','水晶','尖刺','补给'];
const mapCanvas=$('#mapBoard'),mapCtx=mapCanvas.getContext('2d');
const mapVM=engine(templates[MAZE]),tileBuffer=document.createElement('canvas');
tileBuffer.width=240;tileBuffer.height=160;
const tileCtx=tileBuffer.getContext('2d');
function mapImage(data){
 new Uint8Array(mapVM.memory.buffer,mapVM.settings(),318).set(data);
 mapVM.begin();
 const addr=mapVM.frame(1);
 tileCtx.putImageData(new ImageData(new Uint8ClampedArray(mapVM.memory.buffer,addr,153600),240,160),0,0);
}
function initBrushes(){
 const data=templates[MAZE].defaults.slice();
 data.splice(141,60,...Array(60).fill(0));
 brushNames.forEach((_,i)=>data[141+i]=i);
 mapImage(data);
 brushNames.forEach((name,i)=>{
  const b=document.createElement('button'),pic=document.createElement('canvas');
  pic.width=24;pic.height=23;pic.getContext('2d').drawImage(tileBuffer,i*24,22,24,23,0,0,24,23);
  b.append(pic,name);b.dataset.brush=i;b.onclick=()=>{tileBrush=i;drawMap()};
  $('#brushes').append(b);
 });
}
// Join nearest outstanding crystals via safe paths, then visit the exit.
// This gives a playable example, without claiming the shortest possible tour.
function safeRoute(data){
 const cells=data.slice(141,201),path=[cells.indexOf(2)];
 const gems=new Set(cells.flatMap((t,i)=>t===4?[i]:[]));
 const exit=cells.indexOf(3);
 while(path.at(-1)!==exit||gems.size){
  const start=path.at(-1),prev=new Map([[start,-1]]),queue=[start];
  let goal=-1;
  for(const k of queue){
   if(gems.size?gems.has(k):k===exit){goal=k;break}
   for(const n of [k-10,k+10,k+1,k-1]){
    if(n<0||n>=60||Math.abs(n%10-k%10)>1||[1,5].includes(cells[n])||prev.has(n))continue;
    prev.set(n,k);queue.push(n);
   }
  }
  if(goal<0)return [];
  gems.delete(goal);
  const segment=[];
  for(let i=goal;i!==start;i=prev.get(i))segment.push(i);
  path.push(...segment.reverse());
 }
 return path;
}
function drawMap(){
 if(!isMaze())return;
 mapImage(cfg);
 const m=mapCtx;
 m.imageSmoothingEnabled=false;m.drawImage(tileBuffer,0,22,240,138,0,0,480,276);
 const {blocked,gems}=inspectMap(cfg),path=safeRoute(cfg);
 for(let i=0;i<60;i++){
  const bad=blocked.includes(i);
  m.strokeStyle=bad?'#ff5778':'#b4c3ff38';m.lineWidth=bad?4:1;
  m.strokeRect(i%10*48+1,Math.floor(i/10)*46+1,46,44);
 }
 if(routeOn&&path.length){
  m.strokeStyle='#ffdf79';m.lineWidth=4;m.setLineDash([6,5]);m.beginPath();
  path.forEach(i=>m.lineTo(i%10*48+24,Math.floor(i/10)*46+23));m.stroke();m.setLineDash([]);
 }
 $('#mapHealth').textContent=blocked.length?'红框里有 '+blocked.length+' 个目标被墙隔断。先修通道路。':
  !path.length?'通路经过尖刺。请检查生命和补给，或另开一条安全路。':
  gems+' 颗水晶 · 有安全路线，示例走法共 '+(path.length-1)+' 步。';
 $('#mapHealth').classList.toggle('warning',!path.length);
 $('#testMap').disabled=!!blocked.length;
 $('#autoMap').disabled=$('#route').disabled=!path.length;$('#route').classList.toggle('selected',routeOn&&!!path.length);
 $('#mapUndo').disabled=!mapUndo.length;
 all('#brushes button').forEach((b,i)=>{b.classList.toggle('selected',i===tileBrush);b.setAttribute('aria-pressed',i===tileBrush)});
}
function changeMap(cells,record){
 const original=cfg.slice(141,201);
 if(cells.every((x,i)=>x===original[i]))return;
 if(record){mapUndo.push(original);if(mapUndo.length>40)mapUndo.shift()}
 cfg.splice(141,60,...cells);refresh();reset(true);
}
let mapPointer=null,stroke=false;
function paintTile(e){
 const r=mapCanvas.getBoundingClientRect(),x=Math.floor(10*(e.clientX-r.left)/r.width),y=Math.floor(6*(e.clientY-r.top)/r.height);
 if(x<0||x>=10||y<0||y>=6)return;
 const cells=cfg.slice(141,201),k=x+y*10;
 if([2,3].includes(cells[k])||cells[k]===tileBrush)return;
 if([2,3].includes(tileBrush)){
  if(stroke)return;
  cells[cells.indexOf(tileBrush)]=0;
 }
 cells[k]=tileBrush;changeMap(cells,!stroke);stroke=true;
}
mapCanvas.onpointerdown=e=>{
 if(mapPointer!==null)return;
 mapPointer=e.pointerId;stroke=false;mapCanvas.setPointerCapture(mapPointer);paintTile(e);
};
mapCanvas.onpointermove=e=>{if(mapPointer===e.pointerId)paintTile(e)};
mapCanvas.onlostpointercapture=()=>mapPointer=null;
$('#mapUndo').onclick=()=>{if(mapUndo.length)changeMap(mapUndo.pop(),false)};
$('#emptyMap').onclick=()=>changeMap([2,...Array(58).fill(0),3],true);
$('#restoreMap').onclick=()=>changeMap(current().defaults.slice(141,201),true);
$('#route').onclick=()=>{routeOn=!routeOn;drawMap()};
$('#testMap').onclick=()=>{
 try{playable(current(),cfg);reset(true);$('#testMap').blur()}
 catch(e){notify(e.message)}
};
$('#newMaze').onclick=()=>{createGame(MAZE);if(isMaze()){tab('map');reset(true)}};
function artOffset(){return isMaze()&&frameIndex?201:7}
function updateFrames(){
 all('[data-pose]').forEach((b,i)=>b.classList.toggle('selected',frameIndex===i));
 $('#copyPose').textContent=frameIndex?'复制到 1':'复制到 2';
}
all('[data-pose]').forEach((b,i)=>b.onclick=()=>{frameIndex=i;updateFrames();paint()});
$('#copyPose').onclick=()=>{
 remember();const src=artOffset();
 cfg.splice(src===7?201:7,117,...cfg.slice(src,src+117));refresh();
};
const anim=$('#actorPreview'),animCtx=anim.getContext('2d');
function actorPreview(t){
 if(!isMaze()||$('#art').hidden)return;
 const offset=Math.floor(t*0.06/cfg[124])%2?201:7;
 animCtx.clearRect(0,0,52,36);
 const colors=all('.palette button').map(b=>b.style.backgroundColor);
 for(let i=0;i<117;i++){
  const c=cfg[offset+i];if(!c)continue;
  animCtx.fillStyle=colors[c];
  animCtx.fillRect((i%13)*4,Math.floor(i/13)*4,4,4);
 }
}
function mazeLesson(){
 const n=inspectMap(cfg).distance;
 $('#lessonTopic').textContent='要走多少格？';
 $('#lessonRule').textContent='先忽略水晶、尖刺和补给。只沿上下左右走，不能穿墙。';
 $('#question').textContent='从起点到出口，最少走几步？';
 const choices=$('#answers'),result=$('#answerResult');
 choices.replaceChildren();result.replaceChildren();
 for(const v of n<0?[9,14,-1]:[n+2,n,-1]){
  const b=document.createElement('button');b.textContent=v===-1?'不通':v+' 步';
  b.onclick=()=>{result.textContent=v===n?'猜对了！移动一堵墙再试一次。':'试试从起点向外数格子，横向和纵向各算一步。'};
  choices.append(b);
 }
}
initBrushes();
// Feed the proposed route into the actual game a step at a time.
let demo=null;
function stopDemo(){
 if(!demo)return;
 demo=null;$('#autoMap').textContent='演示通关';$('#autoMap').classList.remove('selected');
}
function demoKeys(keys){
 if(!demo)return keys;
 if(keys||lastState!==1){stopDemo();return keys}
 const position=core.location();
 if(demo.path[demo.i]===position)demo.i++;
 if(demo.i>=demo.path.length||++demo.ticks>demo.path.length*26){
  stopDemo();return 0;
 }
 return ({1:16,'-1':32,10:128,'-10':64})[demo.path[demo.i]-position]||0;
}
$('#autoMap').onclick=()=>{
 if(demo){stopDemo();return}
 try{playable(current(),cfg)}catch(e){notify(e.message);return}
 const path=safeRoute(cfg);if(!path.length)return;
 routeOn=true;drawMap();reset(true);demo={path,i:1,ticks:0};
 $('#autoMap').textContent='接手操作';$('#autoMap').classList.add('selected');$('#autoMap').blur();
};
