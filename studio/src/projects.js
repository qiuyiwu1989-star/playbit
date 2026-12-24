// The last byte is new in starcatch@2. Never shift a legacy sprite's 117 pixels.
function upgrade(values){
 return values.length===124?[...values,5]:values.slice();
}
const keysOfRules=['lives','moveSpeed','meteorPercent','dropInterval','fallSpeed','comboThreshold'];
const indices=[0,1,2,3,4,124];
const requires=['buttons.dpad','buttons.AB','buttons.start'];
const fingerprint=(title,values)=>{
 let hash=2166136261;
 for(const byte of [...new TextEncoder().encode(title),...values])hash=Math.imul(hash^byte,16777619);
 return (hash>>>0).toString(16).padStart(8,'0');
};
function fresh(title='星际接球员'){
 const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
 return {id,title,revision:0,parent:null,content:''};
}
let meta=read('meta',null)||fresh();
cfg=upgrade(cfg);
versions=versions.map(v=>({...v,cfg:upgrade(v.cfg)}));
function snapshot(){
 const content=fingerprint(meta.title,cfg);
 if(meta.content===content)return {...meta};
 return {id:meta.id,title:meta.title,revision:meta.revision+1,
  parent:meta.revision?{revision:meta.revision,content:meta.content}:null,content};
}
function scoreTests(threshold){
 return [['star','star','star'],['star','star','miss','star'],['star','star','star','star','star']].map(input=>{
  let streak=0,expectedScore=0;
  for(const event of input){
   if(event==='miss')streak=0;else expectedScore+=core.points(++streak,threshold);
  }
  return {input,expectedScore};
 });
}
function makeProject(){
 const rules=Object.fromEntries(keysOfRules.map((k,i)=>[k,cfg[indices[i]]]));
 return {format:'playbit-project/0.1',template:'starcatch@2',...snapshot(),requires,
  rules:{...rules,normalPoints:10,bonusPoints:20},theme:cfg[5],
  ship:{width:13,height:9,custom:!!cfg[6],pixels:cfg.slice(7,124)},tests:scoreTests(cfg[124])};
}
function parseProject(text){
 const p=JSON.parse(text);
 const ensure=(ok,message='工程数据不完整或数值超出范围')=>{if(!ok)throw Error(message)};
 ensure(p?.format==='playbit-project/0.1'&&p.template==='starcatch@2','请选择星际接球员 0.3 工程文件');
 const {title,id,revision,parent,content,ship,rules,theme}=p;
 ensure(typeof title==='string'&&title.trim()===title&&title.length>0&&title.length<=20&&!/[\x00-\x1f]/.test(title));
 ensure(typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)&&Number.isSafeInteger(revision)&&revision>=1&&revision<1e9);
 ensure(revision===1?parent===null:parent?.revision===revision-1&&typeof parent.content==='string'&&/^[a-f0-9]{8}$/.test(parent.content));
 ensure(JSON.stringify(p.requires)===JSON.stringify(requires),'按键要求不兼容');
 ensure(ship?.width===13&&ship.height===9&&typeof ship.custom==='boolean'&&Array.isArray(ship.pixels)&&ship.pixels.length===117);
 ensure(ship.pixels.every(x=>Number.isInteger(x)&&x>=0&&x<=7));
 ensure(Number.isInteger(theme)&&theme>=0&&theme<=2&&rules?.normalPoints===10&&rules.bonusPoints===20);
 const values=keysOfRules.map(k=>rules[k]);
 ensure(values.every((v,i)=>Number.isInteger(v)&&v>=fields[i][1]&&v<=fields[i][2]&&(v-fields[i][1])%fields[i][3]===0));
 const data=[...values.slice(0,5),theme,+ship.custom,...ship.pixels,values[5]];
 ensure(fingerprint(title,data)===content,'工程内容校验失败，已保留原草稿');
 const tests=scoreTests(values[5]);
 ensure(Array.isArray(p.tests)&&p.tests.length===tests.length&&tests.every((t,i)=>t.expectedScore===p.tests[i]?.expectedScore&&JSON.stringify(t.input)===JSON.stringify(p.tests[i].input)),'计分测试未通过');
 return {cfg:data,meta:{title,id,revision,parent:parent?{revision:parent.revision,content:parent.content}:null,content}};
}
function checkpoint(){
 const next=snapshot();
 const arr=versions.filter(v=>v.meta?.id!==next.id||v.meta.content!==next.content||v.meta.revision!==next.revision);
 arr.unshift({name:next.title+' · v'+next.revision,meta:next,cfg:cfg.slice(),time:new Date().toLocaleString('zh-CN',{hour12:false})});
 if(!write('versions',arr)){notify('无法保留本机版本，请先保存工程文件');return false}
 versions=arr;meta=next;write('meta',meta);historyList();return true;
}
function replaceDraft(next){
 if(!checkpoint())return;
 cfg=next.cfg.slice();meta=next.meta?{...next.meta}:fresh();
 undo=[];reset();refresh();historyList();tab('rules');
 notify('已打开「'+meta.title+'」，原草稿已留在版本中');
}
function importText(raw){
 try{replaceDraft(parseProject(raw))}
 catch(e){notify(e instanceof SyntaxError?'文件不是有效的 JSON，草稿未改变':e.message)}
}
function compare(other){
 const diff=[];
 indices.forEach((k,i)=>{if(other[k]!==cfg[k])diff.push(fields[i][0]+' '+other[k]+' → '+cfg[k])});
 if(other[5]!==cfg[5])diff.push('配色');
 if(other.slice(6,124).some((n,i)=>n!==cfg[i+6]))diff.push('飞船');
 return diff.length?'与当前相比 · '+diff.join('、'):'玩法与画面相同';
}
function historyList(){
 const el=$('.history');el.replaceChildren();$('#count').textContent=versions.length+' 个版本';
 for(const item of [...versions,{cfg:defaults,name:'初始模板',time:'标准玩法 · 原版飞船'}]){
  const row=document.createElement('div');row.className='item row';
  row.innerHTML='<div><b></b><small></small><div class="diff"></div></div><button class="small">载入</button>';
  row.querySelector('b').textContent=item.name;row.querySelector('small').textContent=item.time;
  row.querySelector('.diff').textContent=compare(item.cfg);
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
$('#createProject').onclick=()=>replaceDraft({cfg:defaults,meta:fresh('我的星际接球员')});
$('#openProject').onclick=()=>{
 $('#fileInput').click();
};
$('#fileInput').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';
 if(!file)return;
 if(file.size>65536){notify('工程文件超过 64 KB');return}
 try{importText(await file.text())}catch{notify('无法读取工程文件')}
};
$('#saveProject').onclick=()=>{
 const project=makeProject(),text=JSON.stringify(project,null,2)+'\n';
 const name=meta.title.replace(/[^a-zA-Z0-9一-鿿_-]/gu,'_')+'-v'+project.revision+'.playbit.json';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  rememberExport(project);
};
function rememberExport(p){
 if(p.id===meta.id&&p.content===fingerprint(meta.title,cfg)){
  meta={title:p.title,id:p.id,revision:p.revision,parent:p.parent,content:p.content};write('meta',meta);
 }
}
