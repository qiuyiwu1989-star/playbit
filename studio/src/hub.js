// One local classroom record per browser profile. None of it goes into the player.
(()=>{
 const hub=$('#hub'),pages=['lab','shelf','web','trial'],criteria=['独立修改','解释因果','迁移应用','根据反馈改版'];
 const empty=()=>({checks:{},notes:{},scores:{}});
 let book=read('classroom',empty()),limit=9,trialVersion=null,returnTo='lab';
 const key=m=>[m.id,m.revision,m.content].join('/');
 const differ=(a,b)=>a.length!==b.length||a.some((v,i)=>v!==b[i]);
 function revised(){
  const next=snapshot();
  return versions.some(v=>v.meta?.id===next.id&&v.meta.revision<next.revision&&book.notes[key(v.meta)]&&differ(v.cfg,cfg));
 }
 const lessons=[
  ['改一个数',STAR,'rules','只改一项难度。让同桌比较修改前后，解释哪一局更容易。',()=>{
   const changed=indices.filter(k=>cfg[k]!==defaults[k]);
   return changed.length===1&&changed[0]!==124&&!differ(cfg.slice(5),defaults.slice(5));
  }],
  ['奖励连击',STAR,'art','画一艘新飞船，把连击翻倍改成 3 颗。漏接一次后再试。',()=>cfg[6]&&differ(cfg.slice(7,124),defaults.slice(7,124))&&cfg[124]===3],
  ['让光搭桥',BRIDGE,'rules','切换为见光，阈值设为 40%。依次预测 35%、40%、45% 时的结果。',()=>cfg[4]===1&&cfg[2]===40],
  ['单词也能搭桥',BRIDGE,'rules','选单词，自编三道题或把内置题目标设成 5 次。让同桌试玩。',()=>cfg[4]===2&&(cfg[141]?cfg[141]===cfg[124]:cfg[124]===5)],
  ['设计一条安全路线',MAZE,'map','改地图，加一颗水晶。让探险员能避开所有尖刺，收齐水晶到出口。',()=>inspectMap(cfg).gems>inspectMap(current().defaults).gems&&safeRoute(cfg).length>0],
  ['让同桌来测试',null,'versions','在作品架试玩并记录建议。改一处玩法或画面，再用 30 秒讲清改动。',revised]
 ];
 function message(text){
  $('#hubNotice').textContent=text;
  if(text)hub.scrollTop=0;
 }
 function save(next){
  if(!write('classroom',next)){message('本机存储不可用，记录未保存。请先导出工程。');return false}
  book=next;return true;
 }
 function cover(canvas,template,data){
  const t=templates[template],vm=engine(t);
  new Uint8Array(vm.memory.buffer,vm.settings(),t.size||141).set(data);
  vm.begin();
  let addr=vm.frame(1);
  for(let i=0;i<20;i++)addr=vm.frame(0);
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(vm.memory.buffer,addr,153600),240,160),0,0);
 }
 function tile(parent,title,tag,description){
  const el=document.createElement('div');el.className='hubTile';
  el.innerHTML='<small></small><h3></h3><p></p><div class="hubActions"></div>';
  el.querySelector('small').textContent=tag;
  el.querySelector('h3').textContent=title;
  el.querySelector('p').textContent=description;
  parent.append(el);return el;
 }
 function button(el,text,fn,primary=false){
  const b=document.createElement('button');b.textContent=text;b.onclick=fn;
  if(primary)b.className='primary';
  el.querySelector('.hubActions').append(b);return b;
 }
 function load(item,view='rules'){
  if(!replaceDraft(item)){message('无法保留当前工程，请先保存工程文件。');return}
  hub.close();tab(view);
 }
 function lab(){
  $('#hubName').textContent=meta.title;$('#hubLabel').textContent='当前工程  /  V'+snapshot().revision+'  ·  '+current().title;
  $('#hubHelp').textContent=playInstructions(meta.template,cfg);
  cover($('#hubCover'),meta.template,cfg);
  $('#quests').replaceChildren();
  $('#labTotal').textContent=Object.keys(book.checks).length+' / 6 项已核对';
  lessons.forEach(([title,template,view,goal,test],i)=>{
   const done=book.checks[i],same=!template||meta.template===template;
   const el=tile($('#quests'),title,'0'+(i+1)+'  /  '+(done?'✓ 已核对':template?templates[template].title:'自由创作'),goal);
   el.classList.toggle('done',!!done);
   button(el,i===5?'去作品架':same?'去修改':'从模板开始',()=>{
    if(i===5)return show('shelf');
    if(same){hub.close();tab(view);return}
    load({meta:fresh(templates[template].title,template),cfg:templates[template].defaults},view);
   });
   if(same)button(el,'核对',()=>{
    try{
     playable(current(),cfg);
     ensure(test(),'还差一步。'+goal);
     ensure(checkpoint(),'无法保存版本，请先导出工程。');
     if(save({...book,checks:{...book.checks,[i]:key(meta)}})){
      lab();message('第 '+(i+1)+' 课的作品条件已达成，已保留 v'+meta.revision+'。请向同桌解释或演示。');
     }
    }catch(e){message(e.message)}
   },!done);
  });
  $('#rubric').replaceChildren();
  criteria.forEach((text,i)=>{
   const label=document.createElement('label');label.textContent=text;
   const input=document.createElement('select');
   for(const [n,title] of ['未记录','0 · 未展示','1 · 提示完成','2 · 独立完成'].entries())input.add(new Option(title,String(n-1)));
   input.value=String(book.scores[meta.id]?.[i]??-1);
   label.append(input);$('#rubric').append(label);
  });
  $('#clearClass').textContent='清空课堂记录';
 }
 $('#record').onclick=()=>{
  const scores=all('#rubric select').map(el=>el.value==='-1'?null:+el.value);
  if(save({...book,scores:{...book.scores,[meta.id]:scores}}))message('已保存当前工程的观察记录。');
 };
 $('#report').onclick=()=>{
  const result={format:'playbit-observation/1',tasks:lessons.map(([title],i)=>({title,checked:!!book.checks[i]})),
   criteria,scores:book.scores[meta.id]||criteria.map(()=>null),suggestions:versions.filter(v=>v.meta?.id===meta.id&&book.notes[key(v.meta)]).length};
  downloadBytes('课堂观察.json',JSON.stringify(result,null,2));
 };
 $('#clearClass').onclick=e=>{
  if(e.target.textContent==='清空课堂记录'){e.target.textContent='确认清除本机全部进度、观察和建议';return}
  if(save(empty())){lab();message('本机课堂记录已清空，作品和版本保留。')}
 };
 const selection=new Map();
 function updateSelection(){
  $('#chosen').textContent='已选 '+selection.size+' / 8';
  $('#approveShow').checked=false;$('#exportShow').disabled=true;
 }
 $('#exhibitName').oninput=updateSelection;
 $('#approveShow').onchange=()=>$('#exportShow').disabled=!selection.size||!$('#approveShow').checked;
 $('#emptyShow').onclick=()=>{selection.clear();updateSelection();shelf()};
 function exhibit(publish){
  if(publish&&!$('#approveShow').checked)return;
  try{
   const html=galleryPage($('#exhibitName').value.trim(),Array.from(selection.values()));
   if(publish){
    downloadBytes('index.html',html);
    message('请保存到单独文件夹。展页可离线打开，未上传到社区。');
   }else{
    returnTo='shelf';trialVersion=null;show('trial');$('#feedbackForm').hidden=true;
    $('#webPlayer').srcdoc=html;$('#webPlayer').focus();
   }
  }catch(e){message(e.message)}
 }
 $('#testShow').onclick=()=>exhibit(false);
 $('#exportShow').onclick=()=>exhibit(true);
 function shelf(){
  $('#works').replaceChildren();
  const list=[{meta:snapshot(),cfg,draft:true},...versions.filter(v=>v.meta)];
  for(const item of list.slice(0,limit)){
   const m=item.meta,note=book.notes[key(m)],template=m.template||STAR;
   const el=tile($('#works'),m.title,(item.draft?'草稿':'V'+m.revision)+'  /  '+templates[template].title,
    note?'同桌建议 · '+note:item.draft?'试玩前会自动留存本版。':item.time);
   const canvas=document.createElement('canvas');canvas.width=240;canvas.height=160;
   cover(canvas,template,item.cfg);el.prepend(canvas);
   button(el,'▶ 试玩',()=>{
    if(item.draft&&!checkpoint())return message('无法保留版本。请先保存工程。');
    preview('shelf',encode({...m,template},item.cfg),'',m);
   },true);
   button(el,'接着改',()=>item.draft?hub.close():load(item));
   const label=document.createElement('label'),box=document.createElement('input'),id=key(m);
   label.className='exhibitChoice';box.type='checkbox';box.checked=selection.has(id);
   box.onchange=()=>{
    try{
     if(box.checked){
      ensure(selection.size<8,'每场展览最多 8 个版本');
      const project=encode({...m,template},item.cfg);
      playable(templates[template],item.cfg);
      selection.set(id,{project,thumb:canvas.toDataURL('image/png')});
     }else selection.delete(id);
     $('#curate').open=true;message('');updateSelection();shelf();
    }catch(e){box.checked=false;message(e.message)}
   };
   label.append(box,' 加入作品展');el.append(label);
  }
  $('#moreWorks').hidden=limit>=list.length;
 }
 $('#moreWorks').onclick=()=>{limit+=9;shelf()};
 $('#keep').onclick=()=>{
  if(!checkpoint())return message('无法保留版本。请先保存工程。');
  shelf();message('已收录 v'+meta.revision+'。重复收录同一版本只保留一份。');
 };
 function show(page){
  message('');hub.scrollTop=0;
  if(page!=='trial')$('#webPlayer').removeAttribute('srcdoc');
  for(const id of pages)$('#'+id).hidden=page!==id;
  for(const b of all('[data-hub]'))b.setAttribute('aria-pressed',String(b.dataset.hub===(page==='trial'?returnTo:page)));
  if(page==='lab')lab();
  if(page==='shelf')shelf();
  if(page==='web'){
   $('#webTitle').textContent=meta.title;$('#webHelp').textContent=playInstructions(meta.template,cfg);
   cover($('#webCover'),meta.template,cfg);
  }
 }
 function preview(from,p=makeProject(),intro='',m=null){
  try{
   const html=gamePage(sdk,p,intro,engineLicense);
   returnTo=from;trialVersion=m;show('trial');
   $('#feedbackForm').hidden=!m;
   $('#advice').value=m?book.notes[key(m)]||'':'';
   $('#webPlayer').srcdoc=html;$('#webPlayer').focus();
  }catch(e){message(e.message)}
 }
 $('#saveAdvice').onclick=()=>{
  if(!trialVersion)return;
  const value=$('#advice').value.trim();
  if(!value)return message('请写一句具体建议。');
  if(save({...book,notes:{...book.notes,[key(trialVersion)]:value}})){show('shelf');message('建议已记在 v'+trialVersion.revision+' 下。选择「接着改」开始下一版。')}
 };
 $('#backHub').onclick=()=>show(returnTo);
 $('#resume').onclick=()=>hub.close();
 $('#quickPlay').onclick=()=>preview('lab');
 $('#webTest').onclick=()=>preview('web',makeProject(),$('#intro').value);
 const resetReview=()=>{$('#reviewed').checked=false;$('#webOut').disabled=true};
 $('#reviewed').onchange=()=>$('#webOut').disabled=!$('#reviewed').checked;
 $('#intro').oninput=resetReview;
 $('#webOut').onclick=()=>{
  if(!$('#reviewed').checked)return;
  try{downloadBytes('index.html',gamePage(sdk,makeProject(),$('#intro').value,engineLicense));message('请将网页保存到独立的文件夹，在浏览器里打开检查。未上传。')}
  catch(e){message(e.message)}
 };
 for(const b of all('[data-hub]'))b.onclick=()=>show(b.dataset.hub);
 hub.addEventListener('close',()=>$('#webPlayer').removeAttribute('srcdoc'));
 $('#hubOpen').onclick=()=>{
  selection.clear();updateSelection();$('#curate').open=false;
  $('#intro').value='';resetReview();limit=9;show('lab');openSettings(hub);hub.scrollTop=0;
 };
 if(location.hash==='#lab')$('#hubOpen').click();
})();
