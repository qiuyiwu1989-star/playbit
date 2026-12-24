// PlayBit project codec. Browser and Node use the same validators and game tests.
function createPlayBit(assets){
const presets=[[5,105,10,48,75],[3,100,25,36,100],[2,110,40,25,135]];
const defaults=[...presets[1],0,0,...('0000001000000'+'0000011100000'+'0000112110000'+'0001123211000'+'0011133311100'+'0511144411150'+'5511111111155'+'5512222222155'+'0004400044000').split('').map(Number),5];
const fields=[['初始生命',1,5,1,' 颗'],['飞船速度',60,150,5,'%'],['陨石比例',0,50,5,'%'],['掉落间隔',18,60,1,' 帧'],['下落速度',60,160,5,'%'],['连击翻倍',2,5,1,' 颗']];
const STAR='starcatch@2',BRIDGE='bridge@1';
const bridgeSprite=('0000066600000'+'0000666666000'+'0006111111600'+'0001144444100'+'0001142424100'+'0551111111100'+'0055533335500'+'0000333333000'+'0000440044000').split('').map(Number);
const templates={
 [STAR]:{title:'星际接球员',...assets[STAR],fields,defaults,prefix:'M',
  rules:['lives','moveSpeed','meteorPercent','dropInterval','fallSpeed','comboThreshold']},
 [BRIDGE]:{title:'消失的桥',...assets[BRIDGE],prefix:'B',
  fields:[['初始生命',1,5,1,' 颗'],['移动速度',16,40,2,''],['光线阈值',10,90,5,'%'],['延迟收桥',0,90,5,' 帧'],['触发方式',0,2,1,''],['过桥目标',1,5,1,' 次']],
  rules:['lives','speed16','threshold','graceFrames','trigger','goal'],
  defaults:[3,24,40,30,0,1,0,...bridgeSprite,3]}
};
const indices=[0,1,2,3,4,124];
const requires=['buttons.dpad','buttons.AB','buttons.start'];
const fingerprint=(title,values)=>{
 let hash=2166136261;
 for(const byte of [...new TextEncoder().encode(title),...values])hash=Math.imul(hash^byte,16777619);
 return (hash>>>0).toString(16).padStart(8,'0');
};
function scoreTests(threshold){
 return [['star','star','star'],['star','star','miss','star'],['star','star','star','star','star']].map(input=>{
  let streak=0,expectedScore=0;
  for(const event of input){
   if(event==='miss')streak=0;else expectedScore+=templates[STAR].core.points(++streak,threshold);
  }
  return {input,expectedScore};
 });
}
function testsFor(t,data){
 if(t===templates[STAR])return scoreTests(data[124]);
 const limit=data[2],trigger=data[4];
 const cases=trigger===2?[[0,-1],[0,0],[0,1]]:[[limit-5,0],[limit,0],[limit+5,0]];
 return cases.map(([light,answer])=>({input:[light,answer],open:!!t.core.match(trigger,limit,light,answer)}));
}
const ensure=(ok,message='工程数据不完整或数值超出范围')=>{if(!ok)throw Error(message)};
const events=[null,'start','success','damage','special'];
const effects=[null,'heal','boost','spark'];
function decodeBlocks(data){
 const blocks=[];
 for(let i=125;i<data.length;i+=4){
  const [event,condition,action,value]=data.slice(i,i+4);
  ensure(event>=1&&event<=4&&condition>=0&&condition<=10&&action>=1&&action<=3&&
   value>=1&&value<=[0,1,5,3][action],'积木参数不正确');
  blocks.push({when:events[event],if:condition===0?'always':condition<=5?'livesAtMost':'progressAtLeast',
   limit:condition>5?condition-5:condition,do:effects[action],value});
 }
 return blocks;
}
function compileBlocks(blocks){
 ensure(Array.isArray(blocks)&&blocks.length>=1&&blocks.length<=4,'每个作品可添加 1 到 4 条规则');
 return blocks.flatMap(b=>{
  ensure(b&&typeof b==='object'&&Object.keys(b).length===5&&Number.isInteger(b.limit),'无法读取积木');
  const check=b.if==='always'&&b.limit===0?0:
   b.limit>=1&&b.limit<=5?(b.if==='livesAtMost'?b.limit:b.if==='progressAtLeast'?5+b.limit:-1):-1;
  return [events.indexOf(b.when),check,effects.indexOf(b.do),b.value];
 });
}
function validateConfig(t,data){
 ensure(data.length>=125&&data.length<=141&&(data.length-125)%4===0&&data.every(Number.isInteger));
 decodeBlocks(data);
 ensure(data[5]>=0&&data[5]<=2&&[0,1].includes(data[6])&&data.slice(7,124).every(x=>x>=0&&x<=7));
 ensure(indices.every((k,i)=>{
  const [,min,max,step]=t.fields[i];
  return data[k]>=min&&data[k]<=max&&(data[k]-min)%step===0;
 }));
}
function parseProject(text){
 const p=JSON.parse(text);
 const coded=p?.format==='playbit-project/0.2';
 ensure((coded||(p?.format==='playbit-project/0.1'&&p.blocks===undefined))&&[STAR,BRIDGE].includes(p.template),'工程版本或游戏模板不受支持');
 const t=templates[p.template],ship=p.template===STAR?p.ship:p.courier;
 const {title,id,revision,parent,content,rules,theme}=p;
 ensure(typeof title==='string'&&title.trim()===title&&title.length>0&&title.length<=20&&!/[\x00-\x1f]/.test(title));
 ensure(typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)&&Number.isSafeInteger(revision)&&revision>=1&&revision<1e9);
 ensure(revision===1?parent===null:parent?.revision===revision-1&&typeof parent.content==='string'&&/^[a-f0-9]{8}$/.test(parent.content));
 ensure(JSON.stringify(p.requires)===JSON.stringify(requires),'按键要求不兼容');
 ensure(ship?.width===13&&ship.height===9&&typeof ship.custom==='boolean'&&Array.isArray(ship.pixels)&&ship.pixels.length===117);
 ensure(rules&&typeof rules==='object'&&(p.template!==STAR||(rules.normalPoints===10&&rules.bonusPoints===20)));
 const values=t.rules.map(k=>rules[k]);
 const data=[...values.slice(0,5),theme,+ship.custom,...ship.pixels,values[5],...(coded?compileBlocks(p.blocks):[])];
 validateConfig(t,data);
 ensure(fingerprint(title,data)===content,'工程内容校验失败，已保留原草稿');
 const tests=testsFor(t,data);
 ensure(Array.isArray(p.tests)&&p.tests.length===tests.length&&tests.every((test,i)=>{
  const expected=p.tests[i],key=p.template===STAR?'expectedScore':'open';
  return test[key]===expected?.[key]&&JSON.stringify(test.input)===JSON.stringify(expected.input);
 }),'规则测试未通过');
 return {cfg:data,meta:{title,id,template:p.template,revision,parent:parent?{revision:parent.revision,content:parent.content}:null,content}};
}

function encode(meta,cfg){
 const t=templates[meta.template];
 ensure(t&&Object.hasOwn(templates,meta.template),'未知模板');
 validateConfig(t,cfg);
 const rules=Object.fromEntries(t.rules.map((k,i)=>[k,cfg[indices[i]]]));
 if(t===templates[STAR])Object.assign(rules,{normalPoints:10,bonusPoints:20});
 const sprite={width:13,height:9,custom:!!cfg[6],pixels:cfg.slice(7,124)};
 const program=cfg.length>125?{format:'playbit-project/0.2',blocks:decodeBlocks(cfg)}:{format:'playbit-project/0.1'};
 return {...program,...meta,requires,rules,theme:cfg[5],
  [t===templates[BRIDGE]?'courier':'ship']:sprite,tests:testsFor(t,cfg)};
}
function filenameFor(t,cfg){
 let h=2166136261;
 for(const x of cfg)h=Math.imul(h^x,16777619);
 return t.prefix+(h&0xffffff).toString(16).padStart(6,'0').toUpperCase()+'.gba';
}
function buildRom(t,data){
 validateConfig(t,data);
 ensure(!data[6]||data.slice(7,124).some(Boolean),'角色是空的，请绘制角色或恢复原版');
 const bytes=new Uint8Array(t.rom);
 bytes.set(data,t.offset);return bytes;
}
for(const t of Object.values(templates))t.core=new WebAssembly.Instance(new WebAssembly.Module(t.wasm)).exports;
return {decodeBlocks,templates,STAR,BRIDGE,indices,presets,fields,defaults,fingerprint,scoreTests,encode,ensure,validateConfig,parseProject,filenameFor,buildRom};
}
if(typeof module!=='undefined')module.exports=createPlayBit;
