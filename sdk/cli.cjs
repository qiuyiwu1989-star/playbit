#!/usr/bin/env node
// Use only templates from this build. A project cannot supply executable code.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const PlayCard=require('../playcard/card.js'),createPlayBit=require('./playbit.js');
const usage=`node sdk/cli.cjs new star|bridge|quiz|maze OUT.json
node sdk/cli.cjs set IN.json OUT.json rule=value ...
node sdk/cli.cjs check IN.json [MORE.json ...]
node sdk/cli.cjs card IN.json OUT.pbc
node sdk/cli.cjs extract IN.pbc OUT.json
node sdk/cli.cjs build IN.json OUT.gba
node sdk/cli.cjs web IN.json OUT.html
node sdk/cli.cjs native IN.json OUT.h
node sdk/cli.cjs sd IN.json CARD_ROOT`;
function load(romName,wasmName,marker){
 const read=name=>fs.readFileSync(path.join(__dirname,'../studio/src',name));
 const rom=read(romName),offset=rom.indexOf(marker)+8;
 if(rom.length!==32768||offset<8||offset+125>32768)throw Error('模板有误，请重新构建');
 return {rom,offset,wasm:read(wasmName)};
}
function output(file,data){
 const bytes=Buffer.from(data);
 fs.writeFileSync(file,bytes,{flag:'wx'});
 if(!bytes.equals(fs.readFileSync(file)))throw Error('回读失败，请检查 '+file);
 console.log('已写入并校验',file);
}
function regularFile(file,limit){
 const stat=fs.statSync(file);
 if(!stat.isFile()||stat.size>limit)throw Error('文件类型或长度有误');
 return fs.readFileSync(file);
}
function run([cmd,input,out,...args]){
 if(cmd==='--help'||!cmd){console.log(usage);return}
 if(!input||(!out&&cmd!=='check')||(args.length&&!['set','check'].includes(cmd)))throw Error(usage);
 const sdk=createPlayBit({
  'starcatch@2':load('template.gba','preview.wasm','GBXSC002'),
  'cavern@1':load('maze.gba','maze.wasm','PBXMA001'),
  'bridge@1':load('bridge.gba','bridge.wasm','PBXBR001')
 });
 const {templates,BRIDGE,STAR,ensure,parseProject,fingerprint,encode}=sdk;
 const read=file=>parseProject(regularFile(file,65536).toString('utf8'));
 function writeProject(meta,cfg){
  const text=JSON.stringify(encode(meta,cfg),null,2)+'\n';
  parseProject(text);output(out,text);
 }
 if(cmd==='new'){
  ensure(['star','bridge','quiz','maze'].includes(input),usage);
  const template=input==='maze'?sdk.MAZE:input==='star'?STAR:BRIDGE,t=templates[template],cfg=t.defaults.slice();
  const title=input==='quiz'?'单词桥':t.title;
  if(input==='quiz')cfg[4]=2;
  return writeProject({template,title,id:crypto.randomBytes(12).toString('hex'),revision:1,parent:null,content:fingerprint(title,cfg)},cfg);
 }
 if(cmd==='check'){
  for(const f of [input,out,...args].filter(Boolean)){
   const {meta}=read(f);
   console.log('通过',f,meta.template,'v'+meta.revision,meta.content);
  }
  return;
 }
 if(cmd==='extract'){
  const slot=PlayCard.latest(regularFile(input,131072));
  ensure(slot,'没有有效作品区');
  const {meta,cfg}=parseProject(new TextDecoder('utf8',{fatal:true}).decode(slot.data));
  return writeProject(meta,cfg);
 }
 const {meta,cfg}=read(input),t=templates[meta.template];
 if(cmd==='set'){
  ensure(args.length,usage);
  for(const arg of args){
   const pair=/^([A-Za-z0-9]+)=(\d+)$/.exec(arg);
   ensure(pair&&t.rules.includes(pair[1]),'可调整 '+t.rules.join(', '));
   cfg[sdk.indices[t.rules.indexOf(pair[1])]]=Number(pair[2]);
  }
  const content=fingerprint(meta.title,cfg);
  ensure(content!==meta.content,'没有改变规则');
  return writeProject({...meta,content,revision:meta.revision+1,parent:{revision:meta.revision,content:meta.content}},cfg);
 }
 if(cmd==='card'){
  const card=PlayCard.blank();
  PlayCard.save(card,Buffer.from(JSON.stringify(encode(meta,cfg))),{provision:true});
  return output(out,card);
 }
 if(cmd==='web'){
  const license=['NOTICE','LICENSE'].map(name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')).join('\n');
  return output(out,require('./web.js')(sdk,encode(meta,cfg),'',license));
 }
 if(cmd==='native'){
  ensure(meta.template===sdk.MAZE,'原生目标目前支持晶洞探险');
  sdk.playable(t,cfg);
  return output(out,'static const unsigned char cavern_asset[318]={'+cfg.join(',')+'};\n');
 }
 if(cmd==='build')return output(out,sdk.buildRom(t,cfg));
 if(cmd==='sd'){
  let dir=path.resolve(out);
  for(const name of ['','roms','gba']){
   dir=path.join(dir,name);
   ensure(fs.lstatSync(dir).isDirectory(),'请选择已有 roms/gba 的卡根目录，不能使用符号链接');
  }
  return output(path.join(dir,sdk.filenameFor(t,cfg)),sdk.buildRom(t,cfg));
 }
 throw Error(usage);
}
try{run(process.argv.slice(2))}
catch(e){console.error(e.code==='EEXIST'?'文件已存在，未覆盖':e.message);process.exitCode=1}
