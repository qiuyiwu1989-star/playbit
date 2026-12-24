let blockUndo=[],dragRule=-1;
function rowsOf(data){
 const rows=[];
 for(let i=125;i<Math.min(141,data.length)&&data[i];i+=4)rows.push(data.slice(i,i+4));
 return rows;
}
function commitBlocks(rows,record=true){
 if(rows.length>4)return;
 const scroll=$('#chains').scrollTop;
 const next=cfg.slice(0,125).concat(rows.flat());
 if(cfg.length>141)next.push(...Array(141-next.length).fill(0),...cfg.slice(141));
 validateConfig(current(),next);
 if(record){
  blockUndo.push(rowsOf(cfg));
  if(blockUndo.length>40)blockUndo.shift();
 }
 cfg=next;refresh(true);$('#chains').scrollTop=scroll;
}
function moveRule(index,to){
 const rows=rowsOf(cfg);
 if(index===to||!rows[index]||!rows[to])return;
 rows.splice(to,0,rows.splice(index,1)[0]);commitBlocks(rows);
}
function choose(label,options,selected,onChange){
 const select=document.createElement('select');
 select.setAttribute('aria-label',label);
 options.forEach((text,i)=>select.add(new Option(text,i,false,i===selected)));
 select.onchange=()=>onChange(+select.value);
 return select;
}
function showBlocks(){
 const rows=rowsOf(cfg),list=$('#chains'),bridge=isBridge();
 list.replaceChildren();
 $('#undoBlock').disabled=!blockUndo.length;
 $('#addBlock').disabled=rows.length===4;
 $('#runBlocks').disabled=!rows.length;
 $('#blockSummary').textContent=rows.length+' / 4 条规则';
 if(!rows.length){
  const sample=document.createElement('button');sample.id='sampleBlock';
  sample.innerHTML='<b>试试第一条程序</b><span></span><strong>＋ 使用示例</strong>';
  sample.querySelector('span').textContent=isMaze()?'每次收集水晶时，让探险员闪出金色星光。':bridge?'当桥出现时，让信使加速 2 秒。':'每次接到星星时，让飞船闪出金色星光。';
  sample.onclick=()=>commitBlocks([bridge?[4,0,2,2]:[2,0,3,1]]);
  list.append(sample);
 }
 rows.forEach((row,i)=>{
  const [event,check,action,value]=row;
  const node=document.createElement('div');node.className='chain';
  node.innerHTML='<div class="row chainHead"><b draggable="true" title="拖动排序"></b><small></small><button aria-label="上移">↑</button><button aria-label="下移">↓</button><button aria-label="删除规则">×</button></div><div class="piece when">当</div><div class="piece check">如果</div><div class="piece effect">就</div>';
  const grip=node.querySelector('b');grip.textContent='⠿ 规则 '+(i+1);
  grip.ondragstart=e=>{dragRule=i;e.dataTransfer.setData('text/plain',String(i))};
  grip.ondragend=()=>{dragRule=-1};
  node.ondragover=e=>{if(dragRule>=0)e.preventDefault()};
  node.ondrop=e=>{e.preventDefault();moveRule(dragRule,i);dragRule=-1};
  const [up,down,remove]=node.querySelectorAll('button');
  up.disabled=i===0;down.disabled=i===rows.length-1;
  up.onclick=()=>moveRule(i,i-1);down.onclick=()=>moveRule(i,i+1);
  remove.onclick=()=>{rows.splice(i,1);commitBlocks(rows)};
  const set=(k,n)=>{row[k]=n;commitBlocks(rows)};
  const events=isMaze()?['游戏开始','拾取水晶','踏上尖刺','拾取补给']:bridge?['游戏开始','到达旗帜','答错或掉落','桥出现']:['游戏开始','接到星星','撞上陨石','漏接星星'];
  node.querySelector('.when').append(choose('事件',events,event-1,n=>set(0,n+1)),'时');
  const predicate=node.querySelector('.check'),numbers=['1','2','3','4','5'];
  predicate.append(choose('条件',['总是成立','生命 ≤',isMaze()?'水晶数 ≥':bridge?'过桥次数 ≥':'连击 ≥'],check===0?0:check<=5?1:2,n=>set(1,[0,2,bridge?6:8][n])));
  if(check)predicate.append(choose('条件值',numbers,(check-1)%5,n=>set(1,n+(check>5?6:1))));
  const effect=node.querySelector('.effect');
  effect.append(choose('动作',['恢复 1 颗心','加速 50%','闪出星光'],action-1,n=>{row[3]=n===1?2:1;set(2,n+1)}));
  if(action!==1)effect.append(choose('动作值',action===2?numbers.map(n=>n+' 秒'):['金色','冰蓝','粉色'],value-1,n=>set(3,n+1)));
  list.append(node);
 });
 blockTrace();
}
function blockTrace(){
 let total=0;
 all('.chainHead small').forEach((el,i)=>{
  const n=core.state()===0?0:core.triggered(i);
  total+=n;
  if(el.dataset.count!==String(n)){el.dataset.count=n;el.textContent='触发 '+n+' 次'}
 });
 const msg=!$('#chains .chain')?'示例不会改变作品，点击后才加入。':total?'本局已触发 '+total+' 次 · 满血时不会额外加心。':'点「运行程序」试玩，触发次数会显示在规则旁。';
 if($('#trace').textContent!==msg)$('#trace').textContent=msg;
}
$('#addBlock').onclick=()=>{
 const rows=rowsOf(cfg);
 rows.push(rows.length?[3,1,1,1]:[1,0,3,2]);commitBlocks(rows);
 $('#chains').scrollTop=$('#chains').scrollHeight;
};
$('#undoBlock').onclick=()=>{if(blockUndo.length)commitBlocks(blockUndo.pop(),false)};
$('#runBlocks').onclick=()=>{document.activeElement.blur();reset(true)};
