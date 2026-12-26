(()=>{
 const link=playBitBoard(sdk);
 let port,reader,writer,buffer='',backup=null,busy=false,staged=false;
 function controls(){
  $('#boardConnect').disabled=busy||!!port||!navigator.serial;
  $('#boardDisconnect').disabled=busy||!port;
  $('#boardRead').disabled=busy||!port;
  $('#boardCopy').disabled=busy||!backup;
  $('#boardWrite').disabled=busy||!port||!backup||staged||!isMaze()||!$('#boardAgree').checked;
  $('#boardCommit').disabled=busy||!port||!staged||!$('#boardAgree').checked;
 }
 function message(txt){$('#boardMsg').textContent=txt}
 const command=async value=>{
  await writer.write(new TextEncoder().encode(value+'\n'));
  const until=Date.now()+4500;
  while(Date.now()<until){
   let end;
   while((end=buffer.indexOf('\n'))!==-1){
    const line=buffer.slice(0,end).trim();buffer=buffer.slice(end+1);
    if(line.startsWith('PB9 '))return line;
   }
   const chunk=await reader.read();ensure(!chunk.done,'串口已断开');
   buffer=(buffer+new TextDecoder().decode(chunk.value)).slice(-4096);
  }
  throw Error('测试板没有响应');
 };
 async function exchange(value){
  let timer;
  try{
   return await Promise.race([command(value),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('测试板没有响应，请重连')),5000)})]);
  }finally{clearTimeout(timer)}
 }
 async function close(){
  try{await reader?.cancel()}catch{}
  try{reader?.releaseLock()}catch{}
  try{writer?.releaseLock()}catch{}
  try{await port?.close()}catch{}
  port=reader=writer=null;buffer='';staged=false;$('#boardAgree').checked=false;controls();
 }
 function bind(selector,fn){
  $(selector).onclick=async()=>{
   if(busy)return;busy=true;controls();
   try{await fn()}catch(e){await close();message(e.message+'。未确认保存，请重新读取。')}
   finally{busy=false;controls()}
  };
 }
 async function readBoard(){
  const result=link.read(await exchange(':GET'));
  const m=fresh('来自测试板',MAZE);
  const project=encode({...m,revision:1,content:fingerprint(m.title,result.cfg)},result.cfg);
  const next=[{meta:{...m,revision:1,content:project.content},cfg:result.cfg,name:m.title+' · v1',time:new Date().toLocaleString('zh-CN')},...versions];
  ensure(write('versions',next),'本机存储不足，未发送任何工程');
  versions=next;historyList();backup=result;staged=false;$('#boardAgree').checked=false;
  message('已取回设备副本到「版本」，校验值 '+result.token+'。原草稿未改变。');
 }
 bind('#boardConnect',async()=>{
  backup=null;
  port=await navigator.serial.requestPort();
  await port.open({baudRate:115200,bufferSize:4096});
  reader=port.readable.getReader();writer=port.writable.getWriter();
  await readBoard();
 });
 bind('#boardRead',readBoard);
 bind('#boardDisconnect',async()=>{await close();message('已断开，取回的副本仍在版本中。')});
 bind('#boardWrite',async()=>{
  ensure(backup&&isMaze()&&$('#boardAgree').checked,'请核对设备和草稿');
  const ack=await exchange(link.put(backup.token,cfg));
  ensure(ack==='PB9 STAGED',ack==='PB9 CONFLICT'?'板上内容有变化，已拒绝覆盖':'测试板拒绝暂存');
  const verify=link.read(await exchange(':GET'));
  ensure(verify.cfg.every((x,i)=>x===cfg[i]),'回读不一致');
  staged=true;message('暂存并逐字节回读成功。点「保存到板上」后才会写入非易失存储。');
 });
 bind('#boardCommit',async()=>{
  ensure(staged&&$('#boardAgree').checked,'请先暂存并核对设备');
  ensure((await exchange(':SAVE '+link.digest(cfg)))==='PB9 SAVED','写入未确认或暂存已改变');
  staged=false;backup=null;$('#boardAgree').checked=false;message('设备已报告写入并读回成功。请在独立板上断电重启复测。');
 });
 $('#boardCopy').onclick=()=>{
  if(backup&&replaceDraft({meta:fresh('取回的晶洞',MAZE),cfg:backup.cfg}))$('#market').close();
 };
 $('#market').addEventListener('close',close);
 $('#boardAgree').onchange=controls;
 $('#boardTools').ontoggle=controls;
 if(!navigator.serial)message('此环境没有 Web Serial。请在支持串口的桌面浏览器中打开工作室。');
 controls();
})();
