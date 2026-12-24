<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PlayBit ONE · 写卡实验</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f1f1e9;color:#153a32;font:15px/1.65 -apple-system,"PingFang SC",sans-serif}main{width:min(1080px,94%);margin:auto}header,nav,.row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}nav{border-bottom:1px solid #cbd6ce;padding:20px 0}nav b{font:800 18px ui-monospace,monospace;letter-spacing:.8px}nav b span{color:#b84b11}a{color:#1c6254}small,.hint{color:#536c62;font-size:13px}header{padding:30px 0 22px}h1,h2,p{margin:0}h1{font-size:clamp(27px,4vw,42px);letter-spacing:-.04em;line-height:1.3}h2{font-size:18px;margin-bottom:7px}header p{margin-top:6px}button{font:inherit;font-weight:600;cursor:pointer;border:1px solid #b4c7be;border-radius:10px;color:#174c3f;background:white;padding:10px 15px}button:hover{border-color:#236853}button:focus-visible{outline:3px solid #ed8739}button.primary{background:#edff8d;color:#243d2f;border-color:#edff8d}button.dark{background:#115345;color:white;border-color:#115345}button:disabled{opacity:.5;cursor:default}
.grid{display:grid;grid-template-columns:1.45fr 1fr;gap:18px}.pcb,article{border-radius:20px;padding:24px}.pcb{color:white;background:radial-gradient(#ffffff0e 1.2px,transparent 1.4px) 0 0/11px 11px,#113e35}.pcb small{color:#c0dbce}.pcb b{font:700 13px ui-monospace,monospace;letter-spacing:1px}.slot{border:1px solid #588075;background:#12342e;border-radius:12px;padding:15px;margin:14px 0}.slot.selected{border-color:#e6ff98;box-shadow:inset 3px 0 #e6ff98}.slot strong{font-size:18px}.signal{font-size:12px;color:#e6ff98}.pages{display:grid;grid-template-columns:repeat(16,1fr);gap:4px;margin:12px 0 6px}.pages i{height:13px;background:#375951;border-radius:2px}.pages .ok{background:#d4f789}.pages .bad{background:#ff9c63}.pages .head{border:1px dashed #a5bdb3}.read{background:#25564a;display:flex;gap:18px;align-items:center;padding:14px;border-radius:12px}.read output{color:#edff8d;font-size:32px;font-weight:700;white-space:nowrap}article{background:#fff;border:1px solid #e0e5db}article p{margin-bottom:15px}article button{display:block;margin:9px 0;width:100%;text-align:left}article .warn{background:#fff1e6;color:#964014;border-color:#f1c9ac}.result{margin-top:16px;background:#eff4ef;padding:12px;border-radius:10px;font-size:14px;min-height:80px}.download{margin-top:18px;padding-top:10px;border-top:1px solid #dbe4dc}.download button{text-align:center}footer{margin:16px 0 40px}footer p{margin-bottom:7px}.chip{color:#356052;background:#e1eadb;border-radius:24px;padding:6px 14px;font-size:12px}
@media(max-width:780px){.grid{grid-template-columns:1fr}article,.pcb{padding:16px}header{padding:18px 0}.row{gap:6px}nav a{font-size:12px}.read{gap:10px}.read output{font-size:25px}}
</style>
<main><nav><b>PLAYBIT <span>ONE</span>　/　LAB 01</b><a href="../studio/GameBox.html">打开 PlayBit Studio ↗</a></nav>
<header><div><h1>写卡一半断电，旧作还在吗？</h1><p>把翻倍门槛从第 5 颗改为第 3 颗，观察第二台机器能读回哪个版本。</p></div><span class="chip">离线模拟 · 不访问 USB</span></header>
<div class="grid"><div class="pcb"><div class="row"><b>STORY　/　128 KiB</b><small>两区轮换 · 每区 64 KiB</small></div>
<div id="slots"></div><div class="read"><output id="score"></output><div><strong id="title"></strong><br><small id="readout"></small></div></div>
<div class="row" style="margin-top:14px"><small>每格 256 B，仅展示各区前 16 页</small><small>浅绿有效　橙色未提交</small></div></div>
<article><div class="row"><h2>模拟主机 A 写入</h2><button id="reset" style="width:auto;padding:4px 10px;font-size:12px">重置</button></div>
<p class="hint">初始卡存着五连规则。依次试下面三步。每次操作后，模拟主机 B 都会重新读卡。</p>
<button id="cut" class="warn">01　写到一半断电</button>
<button id="save" class="dark">02　重新写入并提交</button>
<button id="damage">03　模拟最新区损坏</button>
<div id="result" class="result" role="status"></div>
<div class="download"><button id="download">下载当前读回的工程 ↓</button><small>在 Studio 0.3 点「打开工程」继续编辑。刷新页面会重置本实验。</small></div>
</article></div>
<footer class="hint"><p>实验用真实工程字节模拟存储。分数根据读回的规则计算。写入时先保留有效区，完成回读校验后再提交新区。读卡时忽略未提交或校验失败的数据。</p>
<p>五连版按三连工程记录的父版本重建，三连版取自原始文件。模拟仅覆盖按顺序写入的字节中断与指定损坏，不能代替电气实验。</p></footer></main>
<script>
@@CARD@@
const $=id=>document.getElementById(id),before=Uint8Array.from(atob('@@OLD@@'),c=>c.charCodeAt(0)),after=Uint8Array.from(atob('@@NEW@@'),c=>c.charCodeAt(0));
let card,stage;
function render(msg){
 const best=PlayCard.latest(card),p=JSON.parse(new TextDecoder().decode(best.data));
 $('slots').replaceChildren();
 for(let k=0;k<2;k++){
  const entry=PlayCard.inspect(card,k),active=best.k===k;
  const node=document.createElement('section');node.className='slot'+(active?' selected':'');
  let used=0,html='';
  for(let i=0;i<16;i++){
   const start=k*65536+i*256,filled=card.subarray(start,start+256).some(b=>b!==255);
   if(filled)used++;
   html+='<i class="'+(i?'':'head ')+(filled?(entry?'ok':'bad'):'')+'"></i>';
  }
  const tag=active?'当前读取':entry?'备用版本':used?'跳过此区':'空闲';
  node.innerHTML='<div class="row"><strong>'+['A','B'][k]+' 区</strong><span class="signal">'+tag+'</span></div><div class="pages">'+html+'</div><small>'+
   (entry?'提交 #'+entry.seq+'　·　'+entry.data.length.toLocaleString('en-US')+' B　·　校验通过':used?'未提交或校验失败':'尚未写入')+'</small>';
  $('slots').append(node)
 }
 const r=p.rules;
 $('score').textContent=[1,2,3].reduce((s,i)=>s+(i>=r.comboThreshold?r.bonusPoints:r.normalPoints),0)+' 分';
 $('title').textContent='主机 B 读回《'+p.title+'》v'+p.revision;
 $('readout').textContent='从第 '+r.comboThreshold+' 颗起翻倍，左侧为连拿三颗的分数';
 $('result').textContent=msg;
 $('cut').disabled=stage!==0;$('save').disabled=stage>1;$('damage').disabled=stage!==2;
}
function reset(){card=PlayCard.blank();PlayCard.save(card,before,{provision:true});stage=0;render('准备好了。第一颗和第二颗各得 10 分。猜一猜断电后第三颗会得几分？')}
$('reset').onclick=reset;
$('cut').onclick=()=>{try{PlayCard.save(card,after,{limit:1037})}catch(e){if(e.message!=='模拟断电')throw e}stage=1;render('新区只写入了部分内容，没有提交。主机 B 仍读到完整的五连规则。')};
$('save').onclick=()=>{PlayCard.save(card,after);stage=2;render('三连版已写完并通过校验。主机 B 采用新区，之前的五连版仍在。')};
$('damage').onclick=()=>{card[PlayCard.latest(card).k*65536+256]^=1;stage=3;render('最新区数据损坏，校验失败。主机 B 退回五连版。重置后可以再试。')};
$('download').onclick=()=>{
 const data=PlayCard.latest(card).data,a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download='三连星-v'+JSON.parse(new TextDecoder().decode(data)).revision+'.playbit.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};reset();
</script></html>
