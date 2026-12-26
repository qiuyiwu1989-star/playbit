const market=(()=>{
 const ui=$('#market'),apps=playBitApps(sdk);
 const catalog=/* PB_CATALOG_START */@@CATALOG@@/* PB_CATALOG_END */;
 const defaults=catalog.school?JSON.parse(new TextDecoder().decode(bytes(catalog.school))).map(x=>apps.read(JSON.stringify(x))):apps.builtins(catalog);
 const stateKey=catalog.school?'classMarket1':'market1';
 const blank={installed:[],published:[],queue:[],archive:[]};
 let state=read(stateKey,blank),view='discover',category='',editing='',fromTrial;
 let snapshot=JSON.stringify(state);
 const cache=new WeakMap();
 const payload=p=>{
  if(!cache.has(p))cache.set(p,parseProject(JSON.stringify(p.project)));
  return cache.get(p);
 };
 function checkStorage(){
  try{
   for(const field of Object.keys(blank)){
    ensure(Array.isArray(state[field]));
    for(const item of state[field])apps.read(JSON.stringify(item.app||item));
   }
  }catch{state=blank;return false}
  return true;
 }
 const valid=checkStorage();
 function persist(changes){
  ensure(snapshot===JSON.stringify(read(stateKey,blank)),'另一个页面已更改市场，请先保存原稿并刷新页面');
  const next={...state,...changes};
  ensure(valid&&write(stateKey,next),'无法更新本机记录，请检查浏览器存储。');
  state=next;snapshot=JSON.stringify(next);
 }
 const bySlug=(items,slug)=>items.find(p=>p.slug===slug);
 const except=(items,slug)=>items.filter(p=>p.slug!==slug);
 const allApps=()=>state.published.concat(defaults);
 function note(text=''){
  $('#storeStatus').textContent=text;
  if(text)ui.scrollTop=0;
 }
 function guard(fn){
  return event=>{try{fn(event)}catch(e){note(e.message)}};
 }
 function element(tag,txt,cls){
  const el=document.createElement(tag);
  if(txt)el.textContent=txt;
  if(cls)el.className=cls;return el;
 }
 function action(box,label,fn,primary){
  const btn=element('button',label,primary?'primary':'');
  btn.onclick=guard(fn);box.append(btn);return btn;
 }
 function shot(c,app){
  const {cfg:data,meta:m}=payload(app),t=templates[m.template],vm=engine(t);
  c.width=240;c.height=160;
  new Uint8Array(vm.memory.buffer,vm.settings(),t.size||141).set(data);
  vm.begin();let addr=vm.frame(1);
  for(let i=0;i<45;i++)addr=vm.frame(0);
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(vm.memory.buffer,addr,153600),240,160),0,0);
 }
 const instructions=app=>playInstructions(app.project.template,payload(app).cfg);
 function show(page){
  note();$('#marketPlayer').removeAttribute('srcdoc');
  for(const key of ['Catalog','Dev','Review','Trial','Detail'])$('#store'+key).hidden=page!==key;
  for(const btn of all('[data-view]'))btn.setAttribute('aria-pressed',String(btn.dataset.view===view));
  ui.scrollTop=0;
 }
 function play(app,back){
  const html=gamePage(sdk,app.project,app.summary||'',engineLicense);
  fromTrial=back;show('Trial');$('#trialName').textContent=app.project.title;
  $('#marketPlayer').srcdoc=html;$('#marketPlayer').focus();
 }
 function install(app){
  const prior=bySlug(state.installed,app.slug);
  ensure(!prior||prior.version<app.version,'已安装这个版本或更新的版本');
  persist({installed:[app,...except(state.installed,app.slug)]});
  list();note('已'+(prior?'更新':'安装')+'到本机的掌机 OS。原有工程不受影响。');
 }
 function remove(app){
  persist({installed:except(state.installed,app.slug)});list();note('已从模拟掌机移除。独立的工程和收藏副本保留。');
 }
 function os(){
  ui.close();$('#osOpen').click();
 }
 function controls(el,app,detail){
  const installed=bySlug(state.installed,app.slug);
  const latest=bySlug(allApps(),app.slug);
  const back=detail?()=>describe(app):list;
  action(el,'▶ 试玩',()=>play(app,back),true);
  if(!installed)action(el,'安装',()=>install(app));
  else if(latest&&installed.version<latest.version)action(el,'更新 v'+latest.version,()=>install(latest));
  else if(detail)action(el,'打开掌机 OS',os);
  else action(el,'已安装',()=>describe(app));
  if(detail){
   action(el,'改编副本',()=>{
    const {cfg:data,meta:m}=payload(app);
    if(replaceDraft({cfg:data,meta:fresh(m.title.slice(0,17)+'·改',m.template)}))ui.close();
    else note('请先导出原稿，当前无法保留本机版本。');
   });
   action(el,'下载 GBA',()=>{
    const data=payload(app).cfg,t=templates[app.project.template];
    downloadBytes(filenameFor(t,data),buildRom(t,data));
   });
   action(el,'下载应用包',()=>download(app));
   if(installed)action(el,'卸载',()=>remove(app));
  }
 }
 function describe(app){
  show('Detail');shot($('#detailShot'),app);
  $('#detailName').textContent=app.project.title;
  $('#detailTag').textContent=app.category+'　/　'+app.slug;
  $('#detailDescription').textContent=app.summary;
  $('#detailControls').textContent='Z 是 A，X 是 B，空格暂停。'+instructions(app);
  $('#detailVersion').textContent='v'+app.version+' · '+app.changes+'　/　'+templates[app.project.template].title+'模板';
  $('#detailActions').replaceChildren();controls($('#detailActions'),app,true);
 }
 function list(){
  show('Catalog');
  const installed=view==='installed',items=installed?state.installed:allApps();
  const hero=items[0],query=$('#appSearch').value.trim().toLowerCase();
  $('#storeHero').hidden=installed||!!category||!!query||!hero;
  if(!$('#storeHero').hidden){
   $('#heroType').textContent=catalog.school?'班级精选　/　PLAYBIT':'推荐试玩　/　PLAYBIT';
   $('#heroName').textContent=hero.project.title;$('#heroDesc').textContent=hero.summary;
   shot($('#storeHero canvas'),hero);
   $('#heroPlay').onclick=guard(()=>play(hero,list));$('#heroInfo').onclick=()=>describe(hero);
  }
  const filters=$('#storeFilters');filters.replaceChildren();
  for(const k of ['',...apps.categories]){
   action(filters,k||'全部',()=>{category=k;list()}).setAttribute('aria-pressed',String(category===k));
  }
  if(installed)action(filters,'打开掌机 OS →',os,true);
  const grid=$('#storeGrid');grid.replaceChildren();
  const rows=items.filter(p=>(!category||category===p.category)&&[p.project.title,p.category,p.slug,p.summary].join(' ').toLowerCase().includes(query));
  $('#storeHead').textContent=(installed?'已安装':'浏览应用')+' · '+rows.length;
  for(const app of rows){
   const el=element('article','','storeCard'),btn=element('button'),canvas=element('canvas');
   shot(canvas,app);
   const title=element('h3',app.project.title);title.append(element('small',app.category));
   btn.append(canvas,title);btn.onclick=()=>describe(app);btn.title='打开详情';
   const actions=element('div','','storeActions');controls(actions,app,false);
   el.append(btn,element('p',app.summary),actions);grid.append(el);
  }
  if(!rows.length)grid.append(element('p',installed&&!items.length?'还没有安装应用。去「发现」选择游戏。':'没有匹配的应用，请更换关键词或分类。','storeEmpty'));
  $('#storeHint').textContent='安装只将副本加入此浏览器的掌机 OS。实际掌机请下载 GBA，或在配对的 Mac 版打开改编副本后同步。';
 }
 let tested=null,sourceKey;
 function invalidate(){
  tested=null;$('#playCode').disabled=$('#applyCode').disabled=true;
  $('#resultCode').textContent='代码变更后，需要重新检查。';
 }
 function editSource(){
  const t=current(),fields=t.rules;
  $('#sourceRules').value=JSON.stringify({rules:Object.fromEntries(fields.map((name,i)=>[name,cfg[indices[i]]])),blocks:sdk.decodeBlocks(cfg)},null,2);
  $('#codeLimits').textContent=t.fields.map(([name,min,max,step],i)=>fields[i]+' '+name+' '+min+'–'+max+'，步长 '+step).join('。');
  invalidate();$('#resultCode').textContent='修改任意规则后，点击「检查并运行」。';
 }
 $('#resetCode').onclick=editSource;
 $('#sourceRules').oninput=invalidate;
 $('#sampleCode').onclick=guard(()=>{
  const src=JSON.parse($('#sourceRules').value);
  ensure(Array.isArray(src.blocks)&&src.blocks.length<4,'最多四条事件');
  src.blocks.push({when:'success',if:'always',limit:0,do:'spark',value:1});
  $('#sourceRules').value=JSON.stringify(src,null,2);invalidate();
 });
 $('#runCode').onclick=()=>{
  invalidate();
  try{
   const raw=$('#sourceRules').value;
   ensure(raw.length<=8192,'规则文本过长');
   const src=JSON.parse(raw),t=current(),names=t.rules;
   ensure(Object.keys(src).sort().join()==='blocks,rules'&&Array.isArray(src.blocks),'仅使用 rules 和 blocks');
   ensure(Object.keys(src.rules).length===names.length,'请保留模板全部参数，不添加其他字段');
   const values=cfg.slice();
   names.forEach((name,i)=>{
    const x=src.rules[name], [label,lo,hi,step]=t.fields[i];
    ensure(Number.isInteger(x)&&x>=lo&&x<=hi&&(x-lo)%step===0,name+' · '+label+' 应在 '+lo+'–'+hi+' 之间，步长 '+step);
    values[indices[i]]=x;
   });
   const blocks=src.blocks.length?sdk.compileBlocks(src.blocks):[];
   const data=values.slice(0,125).concat(blocks);
   if(cfg.length>141)data.push(...Array(141-data.length).fill(0),...cfg.slice(141));
   playable(t,data);
   const next=fresh(meta.title.slice(0,16)+'·实验',meta.template);
   const project=encode({...next,revision:1,content:fingerprint(next.title,data)},data);
   parseProject(JSON.stringify(project));
   const result=project.tests.map(r=>r.input.join(' / ')+' → '+(r.expectedScore??r.expected??(r.open?'搭桥':'不搭桥')));
   $('#resultCode').textContent='可运行 · '+blocks.length/4+' 条事件\n\n'+result.join('\n');
   tested={project,next,data};$('#playCode').disabled=$('#applyCode').disabled=false;
  }catch(e){$('#resultCode').textContent='检查未通过\n'+e.message}
 };
 $('#playCode').onclick=guard(()=>play({project:tested.project},developer));
 $('#applyCode').onclick=guard(()=>{
  ensure(tested&&replaceDraft({meta:tested.next,cfg:tested.data}),'无法保留上一版，请先保存工程。');
  ui.close();
 });
 function developer(){
  const key=meta.id+fingerprint(meta.title,cfg);
  if(key!==sourceKey){editSource();sourceKey=key;$('#appRights').checked=false}
  show('Dev');
  const app={project:makeProject()};
  $('#devName').textContent=meta.title+' · 草稿 v'+app.project.revision;
  $('#devCapabilities').textContent=current().title+'　/　'+rowsOf(cfg).length+' 条积木　/　240 × 160';
  $('#devCheck').textContent='检查工程、可玩性和发布资料后再交给老师。';
  shot($('#devShot'),app);
  if(editing!==meta.id){
   editing=meta.id;$('#appForm').reset();
   const manifest=read('release-'+meta.id,null);
   $('#appSlug').value=manifest?.slug||'game-'+fresh().id.slice(0,6);
   $('#appSummary').value=manifest?.summary||'';
   $('#appVersion').value=manifest?.version||1;
   $('#appCategory').value=manifest?.category||(isMaze()?'解谜':isBridge()?cfg[4]===2?'语言':'科学':'动作');
   $('#appChanges').value=manifest?.changes||'第一版';
  }
 }
 function formPackage(){
  const result=apps.pack(makeProject(),{
   slug:$('#appSlug').value.trim(),version:Number($('#appVersion').value),
   category:$('#appCategory').value,summary:$('#appSummary').value.trim(),changes:$('#appChanges').value.trim()
  });
  return apps.read(JSON.stringify(result));
 }
 function download(app){
  downloadBytes(app.slug+'-v'+app.version+'.app.playbit.json',JSON.stringify(app,null,2)+'\n');
 }
 const statusText={pending:'待审核',returned:'退回',offline:'已下架',approved:'已通过'};
 function record(app,status,reason){
  return [{app,status,reason},...state.archive].slice(0,40);
 }
 function submit(app){
  ensure(!bySlug(defaults,app.slug),'该标识属于预置应用，请选择其他标识');
  const prior=bySlug(state.published,app.slug);
  const previous=state.archive.find(r=>r.app.slug===app.slug&&r.status==='offline');
  ensure(app.version>Math.max(prior?.version||0,previous?.app.version||0,bySlug(state.installed,app.slug)?.version||0,state.versions?.['v-'+app.slug]||0),'更新请提高已发布的版本号');
  ensure(!bySlug(state.queue,app.slug),'同一标识已有待审核版本');
  persist({queue:[app,...state.queue]});route('review');note('已提交本机审核。不会上传到网络。');
 }
 function review(){
  show('Review');const root=$('#reviewRows');root.replaceChildren();
  function row(app,status,reason){
   const el=element('div'),buttons=element('div','','storeActions');
   el.append(element('h3',app.project.title+'　·　'+(statusText[status]||'已上架')),
    element('p',app.slug+'　/　v'+app.version+'　/　'+app.summary+'　/　'+app.changes));
   if(reason)el.append(element('p','修改建议 · '+reason));
   action(buttons,'试玩',()=>play(app,review));
   if(status==='pending'){
    const label=element('label'),consent=element('input');consent.type='checkbox';
    label.append(consent,' 已逐关试玩，确认有权在课堂展示、分发和改编，且不含个人信息');el.append(label);
    const approve=action(buttons,'本机上架',()=>{
     ensure(consent.checked,'请先确认授权和内容');
     persist({queue:except(state.queue,app.slug),published:[app,...except(state.published,app.slug)],versions:{...state.versions,['v-'+app.slug]:app.version}});
     review();note('已在本机上架，其他浏览器不会同步。');
    },true);
    approve.disabled=true;consent.onchange=()=>approve.disabled=!consent.checked;
    const input=element('input');input.maxLength=100;input.placeholder='退回时填写修改建议';buttons.append(input);
    action(buttons,'退回',()=>{
     ensure(input.value.trim(),'请先填写具体建议');
     persist({queue:except(state.queue,app.slug),archive:record(app,'returned',input.value.trim())});review();
    });
   }else if(status==='live'){
    action(buttons,'下载应用包',()=>download(app));
    action(buttons,'下架',()=>{
     persist({published:except(state.published,app.slug),archive:record(app,'offline','')});review();
    });
   }else{
    action(buttons,'移除记录',()=>{persist({archive:state.archive.filter(r=>r.app!==app)});review()});
   }
   el.append(buttons);root.append(el);
  }
  for(const app of state.queue)row(app,'pending');
  for(const app of state.published)row(app,'live');
  for(const item of state.archive)row(item.app,item.status,item.reason);
  if(!root.children.length)root.append(element('p','还没有投稿。请在开发者中心打包，或在这里导入 .app.playbit.json。'));
 }
 function route(next){
  view=next;category='';$('#appSearch').value='';
  if(view==='developer')developer();else if(view==='review')review();else list();
 }
 function open(next){
  if(!ui.open)openSettings(ui);$('#appRights').checked=false;route(next);
  if(!valid)note('本机市场记录损坏，已暂停写入。');
 }
 for(const value of apps.categories)$('#appCategory').add(new Option(value,value));
 for(const btn of all('[data-view]'))btn.onclick=guard(()=>route(btn.dataset.view));
 $('#marketOpen').onclick=()=>open('discover');
 $('#marketTitle').onclick=()=>route('discover');
 $('#appSearch').oninput=list;
 $('#detailBack').onclick=list;
 $('#stopTrial').onclick=()=>fromTrial();
 $('#devEdit').onclick=()=>ui.close();
 $('#devPreview').onclick=guard(()=>play({project:makeProject()},developer));
 $('#devTest').onclick=()=>{
  try{
   const app=formPackage();
   $('#devCheck').textContent='检查通过 · '+app.project.tests.length+' 组规则测试 · '+new TextEncoder().encode(JSON.stringify(app)).length+' 字节。请再人工试玩。';
  }catch(e){$('#devCheck').textContent=e.message}
 };
 $('#appForm').oninput=e=>{if(e.target.id!=='appRights')$('#appRights').checked=false};
 $('#appForm').onsubmit=guard(e=>{
  e.preventDefault();ensure($('#appRights').checked,'请先确认授权');
  const pkg=formPackage();
  const {slug,summary,version,changes,category}=pkg;
  write('release-'+meta.id,{slug,summary,version,changes,category});
  if(e.submitter?.id==='packApp')download(pkg);else submit(pkg);
 });
 $('#reviewImport').onclick=$('#readApp').onclick=()=>$('#openProject').click();
 ui.addEventListener('close',()=>$('#marketPlayer').removeAttribute('srcdoc'));
 if(location.hash==='#market'||location.hash==='#dev'||(catalog.school&&!location.hash))open(location.hash==='#dev'?'developer':'discover');
 return {installed:()=>state.installed.map(payload),open,receive(raw){
  try{submit(apps.read(raw));if(!ui.open)openSettings(ui)}
  catch(e){if(ui.open)note(e.message);else notify(e.message)}
 },note};
})();
