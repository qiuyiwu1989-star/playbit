// Render a real frame at build time without a browser or extra dependencies.
const fs=require('node:fs'),path=require('node:path');
const sdk=require('../sdk/playbit.js')(Object.fromEntries(
 [['starcatch@2','preview'],['bridge@1','bridge'],['cavern@1','maze']].map(
  ([key,file])=>[key,{wasm:fs.readFileSync(path.join(__dirname,'src',file+'.wasm'))}])
));
const {meta,cfg}=sdk.parseProject(fs.readFileSync(process.argv[2],'utf8'));
const vm=sdk.templates[meta.template].core;
new Uint8Array(vm.memory.buffer,vm.settings(),cfg.length).set(cfg);
vm.begin();let address=vm.frame(1);
for(let i=0;i<45;i++)address=vm.frame(0);
process.stdout.write(Buffer.from(vm.memory.buffer,address,240*160*4));
