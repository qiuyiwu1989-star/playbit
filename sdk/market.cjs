#!/usr/bin/env node
// Teacher-side static publishing. Separate input and output directories, no network.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const text=file=>{
 const st=fs.statSync(file);
 if(!st.isFile()||st.size>65536)throw Error('需要不超过 64 KiB 的文件');
 return fs.readFileSync(file,'utf8');
};
function asset(rom,wasm,marker){
 const load=file=>fs.readFileSync(path.join(root,'studio/src',file));
 const data=load(rom+'.gba');
 return {rom:data,wasm:load(wasm+'.wasm'),offset:data.indexOf(marker)+8};
}
const sdk=require('./playbit.js')({
 'starcatch@2':asset('template','preview','GBXSC002'),
 'bridge@1':asset('bridge','bridge','PBXBR001'),
 'cavern@1':asset('maze','maze','PBXMA001')
});
const apps=require('./apps.js')(sdk);
const usage='node sdk/market.cjs pack PROJECT MANIFEST OUT.app.playbit.json\nnode sdk/market.cjs check APP ...\nnode sdk/market.cjs site NEW_DIRECTORY APPROVED_APP ...';
function main([cmd,...args]){
 if(cmd==='pack'&&args.length===3){
  const [src,info,out]=args;
  const pkg=apps.pack(JSON.parse(text(src)),JSON.parse(text(info)));
  const data=JSON.stringify(pkg,null,2)+'\n';
  apps.read(data);
  fs.writeFileSync(out,data,{flag:'wx'});console.log('已打包',out);return;
 }
 if(!['site','check'].includes(cmd)||args.length<1+(cmd==='site'))throw Error(usage);
 const out=cmd==='site'?args.shift():null;
 const list=args.map(file=>apps.read(text(file)));
 for(const app of list)console.log('通过',app.slug,'v'+app.version,app.project.title);
 if(!out)return;
 if(list.length>40||new Set(list.map(x=>x.slug)).size!==list.length)throw Error('每批最多 40 个应用，同一标识只能出现一次');
 const bundle=fs.readFileSync(path.join(root,'studio/GameBox.html'),'utf8');
 const start='/* PB_CATALOG_START */',end='/* PB_CATALOG_END */';
 const a=bundle.indexOf(start),b=bundle.indexOf(end);
 if(a<0||b<a)throw Error('请先构建 Studio');
 const encoded=Buffer.from(JSON.stringify(list)).toString('base64');
 const studio=bundle.slice(0,a+start.length)+'{school:"'+encoded+'"}'+bundle.slice(b);
 fs.mkdirSync(out);
 const scoped=studio.replace("/* PB_STORAGE */'sc2'","'class:'+(location.pathname.endsWith('/index.html')?location.pathname.slice(0,-10):location.pathname)+':'");
 fs.writeFileSync(path.join(out,'index.html'),scoped.replace('<title>PlayBit Studio · 开源游戏工作室</title>','<title>PlayBit · 班级应用市场</title>'));
 console.log('已生成独立市场',out+'/index.html');
}
if(require.main===module)try{main(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
module.exports={sdk,apps};
