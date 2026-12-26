// Portable data-only app format. A package cannot select its own runtime or URLs.
function playBitApps(sdk){
 const {ensure,templates,encode,parseProject,playable,MAZE,BRIDGE,STAR}=sdk;
 const categories=['动作','解谜','科学','语言','编程'];
 function line(value,size,name){
  ensure(typeof value==='string'&&value.trim()===value&&value.length>0&&value.length<=size&&!/[\p{C}\p{Zl}\p{Zp}<>]/u.test(value),name+'须为 1–'+size+' 个字符的单行文字');
  ensure(!/[@＠]|(?:https?:\/\/|www\.)|(?:\d[ -]?){7}/iu.test(value),name+'请勿包含联系方式、链接或长号码');
  return value;
 }
 function pack(project,manifest){
  const {meta,cfg}=parseProject(JSON.stringify(project));
  const {slug,version,category,summary,changes}=manifest;
  ensure(typeof slug==='string'&&/^[a-z][a-z0-9-]{1,30}[a-z0-9]$/.test(slug),'应用标识须为 3–32 位小写字母、数字或短横线，以字母开头，不能以短横线结尾');
  ensure(Number.isSafeInteger(version)&&version>=1&&version<=9999,'版本号须为 1 到 9999 的整数');
  ensure(categories.includes(category),'请选择分类');
  line(summary,90,'简介');line(changes,90,'改版说明');line(meta.title,20,'作品名');
  playable(templates[meta.template],cfg);
  if(meta.template===MAZE)ensure(sdk.inspectMap(cfg,true).blocked.length===0,'市场版需要一条避开尖刺、到达全部目标的路线');
  if(meta.template===BRIDGE&&cfg.length===sdk.bankSize){
   ensure(cfg[4]===2&&cfg[124]===cfg[141],'请在单词模式中让目标等于题数，或移除未使用的题库');
   for(const row of sdk.unpackBank(cfg))for(const k of ['prompt','answer','foil'])line(row[k],64,'题库');
  }
  // Rebuild with a neutral project id to exclude private project lineage and unknown fields.
  const clean=encode({...meta,id:'0'.repeat(24),revision:1,parent:null},cfg);
  return {format:'playbit-app/1',slug,version,category,summary,changes,project:clean};
 }
 function read(raw){
  ensure(typeof raw==='string'&&new TextEncoder().encode(raw).length<=65536,'应用包不得超过 64 KiB');
  const obj=JSON.parse(raw);
  ensure(obj?.format==='playbit-app/1','需要 playbit-app/1 应用包');
  const pkg=pack(obj.project,obj);
  function exact(a,b){
   if(a===b)return true;
   if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
   const names=Object.keys(a);
   return names.length===Object.keys(b).length&&names.every(k=>Object.hasOwn(b,k)&&exact(a[k],b[k]));
  }
  ensure(exact(pkg,obj),'应用包有额外字段或工程未规范化，请用开发者中心重新打包');
  return pkg;
 }
 function builtins(sources){
  return sources.map(([slug,category,summary,title,project])=>{
   const {meta,cfg}=parseProject(JSON.stringify(project));
   meta.title=title;meta.content=sdk.fingerprint(title,cfg);
   return pack(encode(meta,cfg),{slug,category,summary,version:1,changes:'首版 · PlayBit 示例'});
  });
 }
 return {categories,pack,read,builtins};
}
if(typeof module!=='undefined')module.exports=playBitApps;
