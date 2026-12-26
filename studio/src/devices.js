// Device profiles affect display and host input.
const builtins=@@PROFILES@@;
const cabinets={
 portrait:{w:.836,h:.401,y:.27,ratio:.64},
 square:{w:.753,h:.482,y:.296,ratio:.64},
 wide:{w:.566,h:.816,y:.50,ratio:2}
};
const validSize=n=>Number.isInteger(n)&&n>=128&&n<=1024;
let customs=read('devices',[]).filter(p=>/^virtual-\d+$/.test(p.id)&&Object.hasOwn(cabinets,p.shell)&&validSize(p.width)&&validSize(p.height)&&typeof p.name==='string');
let profile=allProfiles().find(p=>p.id===read('activeDevice','pixelone'))||builtins[0];
const lcd=$('#screen'),display=lcd.getContext('2d',{alpha:false});
const source=document.createElement('canvas');source.width=240;source.height=160;
const ctx=source.getContext('2d',{alpha:false});
let targetRect;
function allProfiles(){return builtins.concat(customs)}
function drawDisplay(){display.drawImage(source,...targetRect)}
function syncUI(){
 for(const id of ['marketOpen','hubOpen','osOpen','libraryOpen','share','createProject','openProject','saveProject','save','export','restart'])$('#'+id).disabled=lastState===4;
}
function selectDevice(p){
 profile=p;
 write('activeDevice',p.id);
 const shell=$('.console'),box=cabinets[p.shell];
 $('.stage').dataset.layout=p.shell;shell.dataset.shell=p.shell;shell.classList.toggle('one',p.id==='one');
 const panelRatio=p.width/p.height, w=Math.min(box.w,box.h/box.ratio*panelRatio), h=w*box.ratio/panelRatio;
 for(const [k,n] of Object.entries({pw:w,ph:h,px:(1-w)/2,py:box.y-h/2}))shell.style.setProperty('--'+k,(n*100)+'%');
 $('#pick span').textContent=p.name;
 const full=document.body.classList.contains('focus');
 const width=full?240:p.width,height=full?160:p.height;
 lcd.width=width;lcd.height=height;display.imageSmoothingEnabled=width%240!==0 && height%160!==0;
 display.fillStyle='#121425';display.fillRect(0,0,width,height);
 const scale=Math.min(width/240,height/160),dw=Math.round(240*scale),dh=Math.round(160*scale);
 targetRect=[Math.floor((width-dw)/2),Math.floor((height-dh)/2),dw,dh];
 drawDisplay();
 $('.res').textContent=(full?'游戏 ':'屏幕 ')+width+' × '+height;
 updateKeys();
 syncUI();
}
function listDevices(){
 const list=$('.options');list.replaceChildren();
 for(const p of allProfiles()){
  const b=document.createElement('button');
  b.dataset.profile=p.id;b.classList.toggle('selected',p===profile);
  b.setAttribute('aria-pressed',p===profile);
  b.innerHTML='<span class="thumb"><i></i></span><strong></strong><small></small><span class="tag"></span>';
  b.querySelector('i').className=p.shell+(p.id==='one'?' one':'');
  b.querySelector('strong').textContent=p.name;
  b.querySelector('small').textContent=p.width+' × '+p.height;
  const tag=b.querySelector('.tag');
  tag.textContent='仅模拟';
  b.onclick=()=>{selectDevice(p);$('#profiles').close()};
  list.append(b);
 }
 const add=document.createElement('button');add.id='newProfile';add.innerHTML='<span class="plus">+</span>添加模拟设备';
 add.onclick=()=>{$('#customForm').hidden=false;$('#customName').focus()};list.append(add);
 $('#panelInfo').textContent='当前预览 · '+profile.name+'  '+profile.width+' × '+profile.height;
 $('#removeProfile').hidden=!customs.includes(profile);
}
function openSettings(dialog){
 activeKeys.clear();tap=0;keyStyle();
 dialog.showModal();
}
$('#pick').onclick=()=>{
 $('#customForm').hidden=true;$('#formError').hidden=true;listDevices();openSettings($('#profiles'));
};
all('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.onclose=()=>{anchor=0;document.activeElement?.blur()};
});
$('#discardProfile').onclick=()=>$('#customForm').hidden=true;
$('#customForm').onsubmit=e=>{
 e.preventDefault();
 const name=$('#customName').value.trim(),width=+$('#customW').value,height=+$('#customH').value;
 const fail=msg=>{const el=$('#formError');el.hidden=false;el.textContent=msg};
 if(!name||allProfiles().some(p=>p.name===name))return fail('请填写不重复的名称。');
 if(!validSize(width)||!validSize(height)||width>height*2.5||height>width*2.5)return fail('宽高需为 128 到 1024 的整数，最长边不超过短边的 2.5 倍。');
 const p={name,width,height,shell:$('#customShell').value,id:'virtual-'+Date.now()};
 if(!write('devices',customs.concat(p)))return fail('本地存储不可用。');
 customs.push(p);selectDevice(p);e.target.reset();$('#profiles').close();
};
$('#removeProfile').onclick=()=>{
 if(!customs.includes(profile))return;
 const old=profile;
 const remaining=customs.filter(p=>p!==old);
 if(!write('devices',remaining)){notify('设备信息未能更新');return}
 customs=remaining;delete mappings[old.id];write('bindings',mappings);
 selectDevice(builtins[0]);$('#profiles').close();notify('已移除模拟设备，游戏和版本均保留');
};
const actions=[['向左',32,'ArrowLeft'],['向右',16,'ArrowRight'],['开始 · A',1,'KeyZ'],['加速 · B',2,'KeyX'],['暂停 · START',8,'Space'],['上一个选项',64,'ArrowUp'],['下一个选项',128,'ArrowDown']];
const keyNames={ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Space:'空格',Enter:'回车'};
function keyName(code){return keyNames[code]||code.replace(/^(Key|Digit)/,'')}
const standardKeys=()=>actions.map(x=>x[2]);
let mappings=read('bindings',{}),codes={},keyCapture=-1,pending=[];
function bindings(){
 const keys=(mappings[profile.id]||standardKeys()).slice();
 for(const k of ['ArrowUp','ArrowDown','KeyW','KeyS','KeyI','KeyK','KeyU']){
  if(keys.length>=actions.length)break;
  if(!keys.includes(k))keys.push(k);
 }
 return keys;
}
function updateKeys(){
 codes={Enter:8};
 const word=isBridge()&&cfg[4]===2;
 const captions=isMaze()?['开始',cfg[4]?'冲刺':'冲刺关','移动']:isBridge()?[word?'开始 / 选 A':'开始',word?'选 B':cfg[4]?'照亮':'遮光',word?'选项':'调光']:['开始','加速','选项'];
 actions[2][0]=captions[0]+' · A';actions[3][0]=captions[1]+' · B';
 actions[5][0]=captions[2]+' ↑';actions[6][0]=captions[2]+' ↓';
 all('.keys em').forEach((el,i)=>el.textContent=captions[i]);
 const keys=bindings();
 activeKeys.clear();tap=0;keyStyle();
 actions.forEach(([label,bit],i)=>{
  codes[keys[i]]=bit;
  const caption=keyName(keys[i]);
  all('.keys kbd')[i].textContent=caption;
  $('[data-key="'+bit+'"]').title=label+' · '+caption;
 });
 updateHelp();if(core)describe();
 if(lastState===0)$('#state').textContent='按 '+keyName(keys[2])+' 或 A 开始';
}
function showBindings(){
 $('#bindings').replaceChildren();
 actions.forEach(([label],i)=>{
  const row=document.createElement('div');row.className='row';row.textContent=label;
  const btn=document.createElement('button');btn.className='small';btn.classList.toggle('selected',keyCapture===i);
  btn.textContent=keyCapture===i?'请按键…':keyName(pending[i]);
  btn.onclick=()=>{keyCapture=i;showBindings()};
  row.append(btn);$('#bindings').append(row);
 });
}
$('#keyEdit').onclick=()=>{
 pending=bindings().slice();keyCapture=-1;
 $('#keyInfo').textContent=profile.name+' · 仅影响本机试玩，不会修改掌机按键。';
 showBindings();openSettings($('#keyDialog'));
};
function handleMapping(e){
 if(keyCapture<0||e.code==='Escape'||e.code==='Tab')return;
 e.preventDefault();
 if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||!/^(Key[A-Z]|Digit[0-9]|Space|Arrow(Up|Down|Left|Right))$/.test(e.code))return;
 const old=pending.indexOf(e.code);if(old!==-1)pending[old]=pending[keyCapture];
 pending[keyCapture]=e.code;keyCapture=-1;showBindings();
}
$('#defaultKeys').onclick=()=>{pending=standardKeys();keyCapture=-1;showBindings()};
$('#saveKeys').onclick=()=>{
 mappings[profile.id]=pending.slice();
 const saved=write('bindings',mappings);updateKeys();$('#keyDialog').close();
 notify(saved?'已保存 '+profile.name+' 的按键':'按键仅在本次试玩中有效');
};
