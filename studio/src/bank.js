(()=>{
 const form=$('#bank'),screen=$('#bankScreen'),ctx=screen.getContext('2d');
 const samples={
  math:[['6 × 7 = ?','42','48'],['81 ÷ 9 = ?','9','8'],['24 + 18 = ?','42','32']],
  nature:[['地球的天然卫星','月球','太阳'],['植物用什么吸水','根','花'],['蝴蝶有几条腿','六条','八条']],
  words:[['春天','SPRING','WINTER'],['星星','STAR','SUN'],['桥','BRIDGE','RIVER']]
 };
 const fields=['prompt','answer','foil'],labels=['题干','正确答案','干扰项'];
 const example=name=>samples[name].map(([prompt,answer,foil])=>({prompt,answer,foil}));
 let original=[],active=0,vm;
 function pixels(text,width,i){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=16;
  const c=canvas.getContext('2d');
  c.font='600 14px "PingFang SC","Microsoft YaHei",sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  const metrics=c.measureText(text);
  ensure(metrics.width<=width-2,'第 '+(i+1)+' 题 · “'+text+'” 太宽，请缩短');
  c.fillText(text,width/2,8);
  const data=c.getImageData(0,0,width,16).data,bytes=new Uint8Array(width*2);
  for(let k=0;k<width*16;k++)if(data[k*4+3]>=110)bytes[k>>3]|=128>>(k&7);
  return bytes;
 }
 const rows=()=>all('.bankRow').map(el=>Object.fromEntries(fields.map((name,k)=>[name,el.querySelectorAll('input')[k].value.trim()])));
 function renderRow(row,i){
  // Keep the original pixels on round trips, even when this computer has different fonts.
  const saved=original.find(old=>fields.every(k=>old[k]===row[k]));
  if(saved?.bitmap)return saved;
  const bits=fields.flatMap((k,j)=>Array.from(pixels(row[k],j?80:160,i)));
  return {...row,bitmap:btoa(String.fromCharCode(...bits))};
 }
 function compile(){
  const list=rows().map(renderRow),data=sdk.withBank(cfg,list);
  data[124]=list.length;validateConfig(current(),data);return data;
 }
 function preview(){
  const items=rows();
  $('#bankPos').textContent='第 '+(active+1)+' / '+items.length+' 题';
  $('#bankStatus').textContent='';$('#bankKey').textContent='';ctx.clearRect(0,0,240,160);
  try{
   const item=renderRow(items[active],active);
   ensure(fields.every(k=>item[k]),'补齐本题三栏后可以预览');
   const data=cfg.slice(0,125).concat(Array(16).fill(0),items.length,...Array(5*768).fill(0));
   data[124]=items.length;
   data.splice(270+active*768,640,...Array.from(atob(item.bitmap),c=>c.charCodeAt(0)));
   new Uint8Array(vm.memory.buffer,vm.settings(),sdk.bankSize).set(data);
   vm.begin();vm.preview_question(active);
   const addr=vm.frame(0);
   ctx.putImageData(new ImageData(new Uint8ClampedArray(vm.memory.buffer,addr,153600),240,160),0,0);
   $('#bankKey').textContent='正确答案 · '+item.answer;
  }catch(e){$('#bankStatus').textContent=e.message}
 }
 function draw(list,pos=0){
  active=pos;
  $('#bankRows').replaceChildren();
  list.forEach((item,i)=>{
   const row=document.createElement('div');row.className='bankRow';
   fields.forEach((field,k)=>{
    const label=document.createElement('label'),input=document.createElement('input');
    label.textContent=(k?'':(i+1)+' · ')+labels[k];
    input.value=item[field];input.autocomplete='off';input.spellcheck=false;
    input.onfocus=input.oninput=()=>{active=i;preview()};
    label.append(input);row.append(label);
   });
   const remove=document.createElement('button');
   remove.textContent='−';remove.setAttribute('aria-label','移除第 '+(i+1)+' 题');remove.disabled=list.length<=3;
   remove.onclick=()=>draw(rows().filter((_,n)=>n!==i));
   row.append(remove);$('#bankRows').append(row);
  });
  $('#bankAdd').disabled=list.length>=5;preview();
 }
 $('#bankEdit').onclick=()=>{
  original=sdk.unpackBank(cfg);vm=engine(current());
  $('#bankClear').hidden=!original.length;
  $('#bankPaste').open=false;$('#bank textarea').value='';
  openSettings(form);draw(original.length?original:example('math'));
 };
 $('#bankAdd').onclick=()=>{
  const list=rows();list.push({prompt:'',answer:'',foil:''});draw(list,list.length-1);
  $('.bankRow:last-child input').focus();
 };
 for(const b of all('[data-bank]'))b.onclick=()=>draw(example(b.dataset.bank));
 $('#bankRevert').onclick=()=>draw(original.length?original:example('math'));
 $('#bankRead').onclick=()=>{
  const table=$('#bank textarea').value.replace(/\r/g,'').replace(/\n+$/,'').split('\n').map(s=>s.split('\t'));
  if(table.length<3||table.length>5||table.some(row=>row.length!==3)){
   $('#bankStatus').textContent='请粘贴 3 至 5 行、每行 3 列的表格，不含表头。';return;
  }
  draw(table.map(([prompt,answer,foil])=>({prompt,answer,foil})));$('#bankPaste').open=false;
 };
 function apply(clear){
  try{
   const data=clear?sdk.withBank(cfg,[]):compile();
   ensure(checkpoint(),'当前版本未能保存，请先导出工程');
   cfg=data;form.close();refresh();reset(true);
   notify(clear?'已恢复内置题库，旧版在「版本」中':'已应用 '+cfg[141]+' 道题。按 Z 或 X 选择，再向右过桥。');
  }catch(e){$('#bankStatus').textContent=e.message}
 }
 $('#bankApply').onclick=()=>apply(false);
 $('#bankClear').onclick=()=>apply(true);
})();
