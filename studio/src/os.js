// The launcher owns a separate WebAssembly instance. It never writes the editor's draft.
const handheld=(()=>{
 const dialog=$('#os'),canvas=$('#osGame'),surface=canvas.getContext('2d');
 let library=[],items=[],index=0,page='all',running=null,active=false,last=0,animation=0;
 let pins=read('osPins',[]),skin=read('osSkin',false);
 const pinned=id=>pins.some(x=>x.id===id);
 const down=new Map(),buttons=all('[data-os]');
 const clear=()=>{down.clear();buttons.forEach(b=>b.classList.remove('downKey'))};
 const selected=()=>items[index];
 function collect(){
  const list=[],seen=new Set();
  function add(title,template,data,source){
   const t=templates[template];
   try{validateConfig(t,data)}catch{return}
   const id=template+':'+fingerprint(title,data);
   if(seen.has(id))return;
   seen.add(id);list.push({title,t,template,data:data.slice(),source,id});
  }
  add(meta.title,meta.template,cfg,'当前草稿');
  for(const item of market.installed())add(item.meta.title,item.meta.template,item.cfg,'应用市场');
  for(const item of versions)add(item.meta?.title||item.name,item.meta?.template||STAR,item.cfg,'本机版本');
  for(const pin of pins)add(pin.title,pin.template,pin.data,'收藏副本');
  for(const [key,t] of Object.entries(templates))add(t.title,key,t.defaults,'内置游戏');
  const quiz=templates[BRIDGE].defaults.slice();quiz[4]=2;add('单词桥',BRIDGE,quiz,'内置游戏');
  return list;
 }
 function cover(item){
  if(item.cover)return item.cover;
  const thumb=document.createElement('canvas');thumb.width=240;thumb.height=160;
  const vm=engine(item.t);
  new Uint8Array(vm.memory.buffer,vm.settings(),item.t.size||141).set(item.data);
  vm.begin();
  const addr=vm.frame(0);
  thumb.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(vm.memory.buffer,addr,153600),240,160),0,0);
  item.cover=thumb;return thumb;
 }
 function showShelf(next=page,pos=index){
  clear();active=false;cancelAnimationFrame(animation);$('#osLaunch').disabled=false;
  page=next;items=page==='all'?library:page==='fav'?library.filter(x=>pinned(x.id)):[];
  index=Math.max(0,Math.min(items.length-1,pos));
  canvas.hidden=true;$('#launcher').hidden=false;$('#prefs').hidden=page!=='prefs';
  $('#osShelf').hidden=page==='prefs';
  for(const name of ['all','fav','prefs'])$('#os'+name[0].toUpperCase()+name.slice(1)).classList.toggle('selected',name===page);
  const shelf=$('#osShelf');shelf.replaceChildren();
  const first=Math.max(0,Math.min(index-1,items.length-3));
  for(let i=first;i<Math.min(items.length,first+3);i++){
   const item=items[i],row=document.createElement('button');
   row.classList.toggle('chosen',i===index);
   row.innerHTML='<div><b></b><small></small></div><i></i>';
   row.prepend(cover(item));
   row.querySelector('b').textContent=item.title;
   row.querySelector('small').textContent=item.source+(rowsOf(item.data).length?' · '+rowsOf(item.data).length+' 条积木':'');
   row.querySelector('i').textContent=(pinned(item.id)?'★ ':'')+(running?.item===item?'继续':'▶');
   row.onclick=()=>{index=i;launch()};shelf.append(row);
  }
  if(page==='fav'&&!items.length)shelf.textContent='在作品页选中游戏，点「收藏」加入这里。';
  $('#osCount').textContent=items.length?(index+1)+' / '+items.length:'本机';
  $('#osLegend').textContent=page==='prefs'?'← → 切换页面   ·   B 返回':'↑ ↓ 选择   ·   A 开始   ·   B 返回';
  $('#osMessage').textContent=selected()?.title|| (page==='prefs'?'显示设置':'暂无收藏');
  $('#pin').hidden=!selected();$('#osLaunch').hidden=!selected();
  $('#pin').textContent=pinned(selected()?.id)?'取消收藏':'收藏';
  $('#osLaunch').textContent=running&&running.item===selected()?'继续游戏':'开始游戏';
  $('#osGuide').textContent='方向键选择作品，Z 确认，X 返回。HOME 保留当前这局，切换游戏或关闭原型会结束本局。收藏与显示设置保存在本机。';
  $('#osMake').disabled=true;
 }
 function draw(keys){
  const {vm,image}=running,addr=vm.frame(keys);
  running.image=image||new ImageData(new Uint8ClampedArray(vm.memory.buffer,addr,153600),240,160);
  surface.putImageData(running.image,0,0);
  if(running.mode!==vm.state()){
   running.mode=vm.state();
   $('#osLaunch').disabled=running.mode===4;
   $('#osMessage').textContent=running.item.title+' · '+['准备','游戏中','暂停','结束','MAKE'][running.mode];
   $('#osGuide').textContent=running.mode===4?'↑ ↓ 选项，← → 调整，Z 应用并重开，X 取消。应用后点「另存到版本」保留作品。':
    (running.item.template===MAZE?'方向键移动，收齐水晶后到出口。':running.item.template===STAR?'左右移动，X 加速。':running.item.data[4]===2?'Z 选 A，X 选 B，答对后向右走。':'按 X '+(running.item.data[4]?'照亮':'遮光')+'，向右走到旗帜。')+'空格暂停，M 改玩法，Esc 返回作品库。';
  }
 }
 function frame(now){
  if(!active)return;
  const keys=[...down.values()].reduce((v,k)=>v|k,0);
  last=Math.max(last,now-80);
  while(now-last>=1000/60){draw(keys);last+=1000/60}
  animation=requestAnimationFrame(frame);
 }
 function launch(){
  if(!selected()||active)return;
  try{playable(selected().t,selected().data)}catch(e){$('#osMessage').textContent=e.message;return}
  if(running?.item!==selected()&&selected().data[6]&&!selected().data.slice(7,124).some(Boolean)){
   $('#osMessage').textContent='角色是空的，先回到画板绘制角色';return;
  }
  clear();active=true;$('#launcher').hidden=true;canvas.hidden=false;
  $('#pin').textContent='返回作品库';$('#osLaunch').textContent='另存到版本';$('#osMake').disabled=false;
  if(running?.item!==selected()){
   const item=selected(),vm=engine(item.t);
   running={item,vm,params:new Uint8Array(vm.memory.buffer,vm.settings(),item.t.size||141)};
   running.params.set(item.data);vm.begin();draw(1);
  }
  running.mode=-1;draw(0);last=performance.now();animation=requestAnimationFrame(frame);
 }
 function save(){
  if(!active||running.mode===4)return;
  const {item,params}=running,data=Array.from(params.slice(0,item.data.length));
  const title=Array.from(item.title.slice(0,15)).join('').replace(/[\uD800-\uDBFF]$/,'')+' · OS';
  const saved={...fresh(title,item.template),revision:1,content:fingerprint(title,data)};
  const next=[{name:title+' · v1',meta:saved,cfg:data,time:new Date().toLocaleString('zh-CN')},...versions];
  if(!write('versions',next)){$('#osMessage').textContent='本机存储已满，保存失败';return}
  versions=next;historyList();
  const old=new Map(library.map(x=>[x.id,x]));
  library=collect().map(x=>old.get(x.id)||x);
  items=page==='fav'?library.filter(x=>pinned(x.id)):library;
  $('#osMessage').textContent='已保存到 Studio「版本」，草稿保持不变';
 }
 function home(){
  if(active){showShelf(page,items.indexOf(running.item));return}
  if(page!=='all'){showShelf('all',0);return}
  dialog.close();
 }
 function make(){
  if(!active)return;
  clear();draw(0);
  const pulse=k=>{draw(k);draw(0)};
  if(running.mode===4){pulse(2);return}
  if(running.mode===3)pulse(1);
  if(running.mode===1)pulse(8);
  if(running.mode===2)pulse(1);
 }
 function press(id,bit){
  if(!active){
   if(bit===1||bit===8)launch();
   else if(bit===2)home();
   else if(bit===16||bit===32){
    const pages=['all','fav','prefs'];showShelf(pages[(pages.indexOf(page)+(bit===16?1:2))%3],0);
   }else if(items.length)showShelf(page,(index+(bit===64?-1:1)+items.length)%items.length);
   return;
  }
  down.set(id,bit);
  draw([...down.values()].reduce((v,k)=>v|k,0));
  $('[data-os="'+bit+'"]').classList.add('downKey');
 }
 function release(id){
  const bit=down.get(id);if(!bit)return;
  down.delete(id);
  $('[data-os="'+bit+'"]').classList.remove('downKey');
  if(active)draw([...down.values()].reduce((v,k)=>v|k,0));
 }
 for(const b of buttons){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,+b.dataset.os)};
  b.onlostpointercapture=e=>release(e.pointerId);
  b.onclick=e=>{if(e.detail===0){press('access',+b.dataset.os);release('access')}};
 }
 dialog.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.target.id==='level'&&e.code.startsWith('Arrow'))return;
  const bit={ArrowLeft:32,ArrowRight:16,ArrowUp:64,ArrowDown:128,KeyZ:1,KeyX:2,Space:8}[e.code];
  if(!bit&&!['Escape','KeyM'].includes(e.code))return;
  e.preventDefault();e.stopPropagation();if(e.repeat)return;
  if(bit)press(e.code,bit);else if(e.code==='Escape')home();else make();
 });
 dialog.addEventListener('keyup',e=>release(e.code));
 window.addEventListener('blur',()=>{if(active)showShelf()});
 dialog.addEventListener('close',()=>{clear();active=false;running=null;cancelAnimationFrame(animation)});
 $('#osAll').onclick=()=>showShelf('all',0);$('#osFav').onclick=()=>showShelf('fav',0);
 $('#osPrefs').onclick=()=>showShelf('prefs',0);
 $('#osHome').onclick=home;$('#osMake').onclick=make;
 $('#osLaunch').onclick=()=>active?save():launch();
 $('#pin').onclick=()=>{
  if(active)return home();
  const id=selected().id;
  const {title,template,data}=selected();
  pins=pinned(id)?pins.filter(x=>x.id!==id):[...pins,{id,title,template,data}];
  const ok=write('osPins',pins);
  showShelf();
  if(!ok)$('#osMessage').textContent='存储空间不足，收藏暂时只在此页面有效';
 };
 function settings(){
  const level=$('#level').value;
  $('#osLCD').style.filter='brightness('+level+'%)';$('#levelText').textContent=level+'%';
  $('#launcher').classList.toggle('sea',skin);$('#swapSkin').textContent='主题 · '+(skin?'深海青':'星云紫')+'  ⇄';
 }
 $('#level').value=read('osLevel',100);
 $('#level').oninput=()=>{settings();write('osLevel',+$('#level').value)};
 $('#swapSkin').onclick=()=>{skin=!skin;write('osSkin',skin);settings()};
 $('#osOpen').onclick=()=>{
  library=collect();settings();showShelf('all',0);openSettings(dialog);
 };
 return {get active(){return active}};
})();
