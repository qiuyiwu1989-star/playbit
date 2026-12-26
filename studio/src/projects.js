// The last byte is new in starcatch@2. Never shift a legacy sprite's 117 pixels.
function upgrade(values){
 return values.length===124?[...values,5]:values.slice();
}
function fresh(title='星际接球员',template=STAR){
 const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
 return {id,title,template,revision:0,parent:null,content:''};
}
let meta=read('meta',null)||fresh();
meta.template??=STAR;
cfg=upgrade(cfg);
versions=versions.map(v=>{
 const data=upgrade(v.cfg);
 // Before 0.8 a draft rename could also change the last checkpoint's metadata.
 // Only recover titles that match both the saved version label and its fingerprint.
 const suffix=' · v'+v.meta?.revision;
 if(v.meta&&v.name?.endsWith(suffix)){
  const title=v.name.slice(0,-suffix.length);
  if(title!==v.meta.title&&fingerprint(title,data)===v.meta.content)return {...v,cfg:data,meta:{...v.meta,title}};
 }
 return {...v,cfg:data};
});
function snapshot(){
 const content=fingerprint(meta.title,cfg);
 if(meta.content===content)return {...meta};
 return {id:meta.id,title:meta.title,template:meta.template,revision:meta.revision+1,
  parent:meta.revision?{revision:meta.revision,content:meta.content}:null,content};
}
function makeProject(){return encode(snapshot(),cfg)}
function checkpoint(){
 const next=snapshot();
 const arr=versions.filter(v=>v.meta?.id!==next.id||v.meta.content!==next.content||v.meta.revision!==next.revision);
 arr.unshift({name:next.title+' · v'+next.revision,meta:next,cfg:cfg.slice(),time:new Date().toLocaleString('zh-CN',{hour12:false})});
 if(!write('versions',arr)){notify('无法保留本机版本，请先保存工程文件');return false}
 versions=arr;meta={...next};write('meta',meta);historyList();return true;
}
function replaceDraft(next){
 if(!checkpoint())return;
 cfg=next.cfg.slice();meta=next.meta?{...next.meta}:fresh();
 meta.template??=STAR;undo=[];blockUndo=[];activate();refresh();historyList();tab('rules');
 notify('已打开「'+meta.title+'」，原草稿已留在版本中');return true;
}
function importText(raw){
 try{
  if(JSON.parse(raw)?.format==='playbit-app/1')return market.receive(raw);
  if($('#market').open){market.note('这里仅接受 .app.playbit.json 应用包。请回 Studio 打开普通工程。');return}
  replaceDraft(parseProject(raw))
 }
 catch(e){if($('#market').open)return market.note('请检查应用包格式');notify(e instanceof SyntaxError?'文件不是有效的 JSON，草稿未改变':e.message)}
}
function compare(other){
 const diff=[];
 indices.forEach((k,i)=>{if(other[k]!==cfg[k])diff.push(current().fields[i][0]+' '+other[k]+' → '+cfg[k])});
 if(isMaze()&&other.slice(141,201).join()!==cfg.slice(141,201).join())diff.push('地图');
 if(isMaze()&&other.slice(201).join()!==cfg.slice(201).join())diff.push('第二帧');
 if(isBridge()&&other.slice(141).join()!==cfg.slice(141).join())diff.push('题库');
 if(JSON.stringify(rowsOf(other))!==JSON.stringify(rowsOf(cfg)))diff.push('积木程序');
 if(other[5]!==cfg[5])diff.push('配色');
 if(other.slice(6,124).some((n,i)=>n!==cfg[i+6]))diff.push('角色');
 return diff.length?'与当前相比 · '+diff.join('、'):'玩法与画面相同';
}
function historyList(){
 const el=$('.history');el.replaceChildren();$('#count').textContent=versions.length+' 个版本';
 for(const item of [...versions,{cfg:current().defaults,meta:fresh(current().title,meta.template),name:'初始模板',time:current().title}]){
  const row=document.createElement('div');row.className='item row';
  row.innerHTML='<div><b></b><small></small><div class="diff"></div></div><button class="small">载入</button>';
  row.querySelector('b').textContent=item.name;row.querySelector('small').textContent=item.time;
  row.querySelector('.diff').textContent=(item.meta?.template||STAR)===meta.template?compare(item.cfg):templates[item.meta?.template||STAR].title+' · 其他模板';
  row.querySelector('button').onclick=()=>replaceDraft(item);el.append(row);
 }
}
$('#save').onclick=()=>{
 if(checkpoint()){tab('versions');notify('版本已保存到本机')}
};
$('#projectName').onchange=e=>{
 meta.title=e.target.value.trim()||meta.title;
 e.target.value=meta.title;refresh();
};
$('#projectName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()};
$('#createProject').onclick=()=>createGame(meta.template,isBridge()&&cfg[4]===2);
$('#openProject').onclick=()=>{
 $('#fileInput').click();
};
$('#fileInput').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';
 if(!file)return;
 try{
  const card=/\.pbc$/i.test(file.name),gba=/\.gba$/i.test(file.name);
  ensure(!$('#market').open||(!card&&!gba),'请导入应用包');
  ensure(card?file.size===131072:gba?file.size===32768:file.size<=65536,'文件长度不正确');
  if(card||gba){
   const data=new Uint8Array(await file.arrayBuffer());
   replaceDraft(card?openCard(data):recoverRom(data));
  }else importText(await file.text());
 }catch(e){if($('#market').open)market.note(e.message);else notify(e.message||'无法读取工程文件')}
};
$('#saveProject').onclick=()=>{
 const project=makeProject(),text=JSON.stringify(project,null,2)+'\n';
 const name=meta.title.replace(/[^a-zA-Z0-9一-鿿_-]/gu,'_')+'-v'+project.revision+'.playbit.json';
  downloadBytes(name,text);
  rememberExport(project);
};
function rememberExport(p){
 if(p.id===meta.id&&p.content===fingerprint(meta.title,cfg)){
  meta={title:p.title,id:p.id,template:p.template,revision:p.revision,parent:p.parent,content:p.content};write('meta',meta);
 }
}
