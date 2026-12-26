// PlayBit project codec. Browser and Node use the same validators and game tests.
function createPlayBit(assets){
const presets=[[5,105,10,48,75],[3,100,25,36,100],[2,110,40,25,135]];
const defaults=[...presets[1],0,0,...('0000001000000'+'0000011100000'+'0000112110000'+'0001123211000'+'0011133311100'+'0511144411150'+'5511111111155'+'5512222222155'+'0004400044000').split('').map(Number),5];
const fields=[['初始生命',1,5,1,' 颗'],['飞船速度',60,150,5,'%'],['陨石比例',0,50,5,'%'],['掉落间隔',18,60,1,' 帧'],['下落速度',60,160,5,'%'],['连击翻倍',2,5,1,' 颗']];
const STAR='starcatch@2',BRIDGE='bridge@1',MAZE='cavern@1';
const mazeTiles='2004100004'+'0110101110'+'0000000050'+'0101101010'+'0400601000'+'0110000043';
const head='0006000006000'+'0066666666600'+'0061111111600'+'0011444441100'+'0011424241100'+'0051111115500'+'0555333335000';
const runner=(head+'0000333330000'+'0004400044000').split('').map(Number);
const stride=(head+'0003333333000'+'0044000004400').split('').map(Number);
const mazePresets=[[5,2,1,2,1],[3,2,1,1,1],[2,3,2,1,0]];
// A reachability check, intentionally independent of damage and healing.
function inspectMap(data,avoidSpikes=false){
 const cells=data.slice(141,201),start=cells.indexOf(2),dist=Array(60).fill(-1),queue=[start];
 dist[start]=0;
 for(let j=0;j<queue.length;j++){
  const k=queue[j];
  for(const n of [k-10,k+10,k-1,k+1]){
   if(n<0||n>=60||Math.abs(n%10-k%10)>1||dist[n]!==-1||cells[n]===1||(avoidSpikes&&cells[n]===5))continue;
   dist[n]=dist[k]+1;queue.push(n);
  }
 }
 const blocked=[];
 cells.forEach((tile,i)=>{if((tile===3||tile===4)&&dist[i]===-1)blocked.push(i)});
 return {blocked,gems:cells.filter(t=>t===4).length,distance:dist[cells.indexOf(3)]};
}
const bridgeSprite=('0000066600000'+'0000666666000'+'0006111111600'+'0001144444100'+'0001142424100'+'0551111111100'+'0055533335500'+'0000333333000'+'0000440044000').split('').map(Number);
// A bank is portable, including the exact monochrome pixels used by the ARM game.
const bankSize=142+5*768;
const bankKeys=['prompt','answer','foil'];
function packBank(rows){
 ensure(Array.isArray(rows)&&rows.length>=3&&rows.length<=5,'请编写 3 到 5 道题');
 const bytes=[rows.length],seen=new Set();
 rows.forEach((row,i)=>{
  const check=(ok,msg)=>ensure(ok,'第 '+(i+1)+' 题 · '+msg);
  for(const key of bankKeys){
   const text=row?.[key],length=key==='prompt'?64:32;
   check(typeof text==='string'&&text&&text.trim()===text&&!/[\p{C}\p{Zl}\p{Zp}]/u.test(text),'请填写完整，移除控制字符');
   const field=new TextEncoder().encode(text);
   check(field.length<=length,'文字过长，请缩短');
   bytes.push(...field,...Array(length-field.length).fill(0));
  }
  const normalized=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'');
  check(normalized(row.answer)!==normalized(row.foil),'正确答案和干扰项不能相同');
  check(!seen.has(normalized(row.prompt)),'题干不能重复');seen.add(normalized(row.prompt));
  check(typeof row.bitmap==='string'&&row.bitmap.length===856&&/^[A-Za-z0-9+/]{854}==$/.test(row.bitmap),'字形长度不正确');
  const raw=atob(row.bitmap),bits=Array.from(raw,c=>c.charCodeAt(0));
  check(btoa(raw)===row.bitmap&&bits.slice(0,320).some(Boolean)&&bits.slice(320,480).some(Boolean)&&bits.slice(480).some(Boolean),'字形不能为空');
  check(raw.slice(320,480)!==raw.slice(480),'两项显示相同，请检查字形');
  bytes.push(...bits);
 });
 return bytes.concat(Array(bankSize-141-bytes.length).fill(0));
}
function unpackBank(data){
 if(data.length!==bankSize)return [];
 const rows=[],decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
 ensure(data[141]>=3&&data[141]<=5,'题目数量不正确');
 for(let i=0;i<data[141];i++){
  const row={};let pos=142+768*i;
  for(const key of bankKeys){
   const n=key==='prompt'?64:32,field=data.slice(pos,pos+n);
   row[key]=decoder.decode(Uint8Array.from(field)).replace(/\0+$/,'');pos+=n;
  }
  row.bitmap=btoa(String.fromCharCode(...data.slice(pos,pos+640)));rows.push(row);
 }
 return rows;
}
function withBank(data,rows){
 const base=data.slice(0,125).concat(data.slice(125,125+4*decodeBlocks(data).length));
 if(!rows.length)return base;
 return base.concat(Array(141-base.length).fill(0),packBank(rows));
}
const templates={
 [MAZE]:{title:'晶洞探险',...assets[MAZE],prefix:'C',size:318,
  rules:['lives','speed','damage','heal','dash','frameInterval'],
  fields:[['初始生命',1,5,1,' 颗'],['步行速度',1,4,1,''],['尖刺伤害',1,3,1,' 颗'],['补给回血',1,3,1,' 颗'],['允许冲刺',0,1,1,''],['换帧间隔',2,12,1,' 帧']],
  defaults:[...mazePresets[1],0,1,...runner,5,...Array(16).fill(0),...mazeTiles.split('').map(Number),...stride]},
 [STAR]:{title:'星际接球员',...assets[STAR],fields,defaults,prefix:'M',
  rules:['lives','moveSpeed','meteorPercent','dropInterval','fallSpeed','comboThreshold']},
 [BRIDGE]:{title:'消失的桥',...assets[BRIDGE],prefix:'B',size:bankSize,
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
 if(t===templates[MAZE]){
  const {distance,blocked,gems}=inspectMap(data);
  return [{input:['crystals'],expected:gems},{input:['blocked'],expected:blocked.length},{input:['distance'],expected:distance}];
 }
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
 for(let i=125;i<Math.min(data.length,141);i+=4){
  if(data.length>141&&!data[i]){
   ensure(data.slice(i,141).every(x=>x===0),'积木顺序有误');break;
  }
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
 ensure(data.every(Number.isInteger));
 if(t===templates[MAZE]){
  ensure(data.length===318&&data[6]===1&&data.slice(201).every(x=>x>=0&&x<=7));
  const cells=data.slice(141,201);
  ensure(cells.every(x=>x>=0&&x<=6)&&[2,3].every(n=>cells.filter(x=>x===n).length===1),'需要一个起点和一个出口');
 }else if(t===templates[BRIDGE]&&data.length===bankSize){
  const canonical=packBank(unpackBank(data));
  ensure(canonical.every((b,i)=>data[i+141]===b),'题库存在无效数据');
 }else ensure(data.length>=125&&data.length<=141&&(data.length-125)%4===0);
 decodeBlocks(data);
 ensure(data[5]>=0&&data[5]<=2&&[0,1].includes(data[6])&&data.slice(7,124).every(x=>x>=0&&x<=7));
 ensure(indices.every((k,i)=>{
  const [,min,max,step]=t.fields[i];
  return data[k]>=min&&data[k]<=max&&(data[k]-min)%step===0;
 }));
}
function parseProject(text){
 const p=JSON.parse(text);
 const maze=p?.template===MAZE;
 const bank=p?.format==='playbit-project/0.4'&&p.template===BRIDGE;
 ensure(bank||p?.questions===undefined,'题库格式不受支持');
 const coded=p?.format==='playbit-project/0.2';
 ensure(maze?p.format==='playbit-project/0.3':(bank||coded||(p?.format==='playbit-project/0.1'&&p.blocks===undefined))&&[STAR,BRIDGE].includes(p.template),'工程版本或游戏模板不受支持');
 const t=templates[p.template],ship=maze?p.explorer:p.template===STAR?p.ship:p.courier;
 const {title,id,revision,parent,content,rules,theme}=p;
 ensure(typeof title==='string'&&title.trim()===title&&title.length>0&&title.length<=20&&!/[\x00-\x1f]/.test(title));
 ensure(typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)&&Number.isSafeInteger(revision)&&revision>=1&&revision<1e9);
 ensure(revision===1?parent===null:parent?.revision===revision-1&&typeof parent.content==='string'&&/^[a-f0-9]{8}$/.test(parent.content));
 ensure(JSON.stringify(p.requires)===JSON.stringify(requires),'按键要求不兼容');
 ensure(ship?.width===13&&ship.height===9&&typeof ship.custom==='boolean'&&Array.isArray(ship.pixels)&&ship.pixels.length===117);
 ensure(rules&&typeof rules==='object'&&(p.template!==STAR||(rules.normalPoints===10&&rules.bonusPoints===20)));
 const values=t.rules.map(k=>rules[k]);
 const data=[...values.slice(0,5),theme,+ship.custom,...ship.pixels,values[5],...(coded?compileBlocks(p.blocks):[])];
 if(bank){
  ensure(Array.isArray(p.blocks));
  const program=p.blocks.length?compileBlocks(p.blocks):[];
  data.push(...program,...Array(16-program.length).fill(0),...packBank(p.questions));
 }
 if(maze){
  ensure(Array.isArray(p.blocks)&&Array.isArray(ship.stride)&&ship.stride.length===117&&
   p.map?.width===10&&p.map.height===6&&Array.isArray(p.map.tiles)&&p.map.tiles.length===60);
  const program=p.blocks.length?compileBlocks(p.blocks):[];
  data.push(...program,...Array(16-program.length).fill(0),...p.map.tiles,...ship.stride);
 }
 validateConfig(t,data);
 ensure(fingerprint(title,data)===content,'工程内容校验失败，已保留原草稿');
 const tests=testsFor(t,data);
 ensure(Array.isArray(p.tests)&&p.tests.length===tests.length&&tests.every((test,i)=>{
  const expected=p.tests[i],key=maze?'expected':p.template===STAR?'expectedScore':'open';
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
 if(t===templates[MAZE])return {format:'playbit-project/0.3',...meta,requires,rules,theme:cfg[5],
  explorer:{...sprite,stride:cfg.slice(201)},map:{width:10,height:6,tiles:cfg.slice(141,201)},blocks:decodeBlocks(cfg),tests:testsFor(t,cfg)};
 const program=cfg.length===bankSize?{format:'playbit-project/0.4',blocks:decodeBlocks(cfg),questions:unpackBank(cfg)}:cfg.length>125?{format:'playbit-project/0.2',blocks:decodeBlocks(cfg)}:{format:'playbit-project/0.1'};
 return {...program,...meta,requires,rules,theme:cfg[5],
  [t===templates[BRIDGE]?'courier':'ship']:sprite,tests:testsFor(t,cfg)};
}
function filenameFor(t,cfg){
 let h=2166136261;
 for(const x of cfg)h=Math.imul(h^x,16777619);
 return t.prefix+(h&0xffffff).toString(16).padStart(6,'0').toUpperCase()+'.gba';
}
function playable(t,data){
 validateConfig(t,data);
 if(t===templates[MAZE]){
  ensure(!inspectMap(data).blocked.length,'有水晶或出口被墙隔开，请先检查地图');
  ensure(data.slice(201).some(Boolean),'第二帧是空的，请绘制角色');
 }
 ensure(!data[6]||data.slice(7,124).some(Boolean),'角色是空的，请绘制角色或恢复原版');
}
function buildRom(t,data){
 playable(t,data);
 const bytes=new Uint8Array(t.rom);
 bytes.set(data,t.offset);return bytes;
}
for(const t of Object.values(templates))t.core=new WebAssembly.Instance(new WebAssembly.Module(t.wasm)).exports;
return {compileBlocks,bankSize,withBank,unpackBank,MAZE,mazePresets,inspectMap,playable,decodeBlocks,templates,STAR,BRIDGE,indices,presets,fields,defaults,fingerprint,scoreTests,encode,ensure,validateConfig,parseProject,filenameFor,buildRom};
}
if(typeof module!=='undefined')module.exports=createPlayBit;
