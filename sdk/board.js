// PB9 text transport. Only the development board prototype speaks this protocol.
function playBitBoard(sdk){
 const {ensure,MAZE,playable,templates}=sdk;
 function digest(data){
  let hash=2166136261;
  for(const n of data)hash=Math.imul(hash^n,16777619);
  return (hash>>>0).toString(16).padStart(8,'0');
 }
 function read(line){
  const match=/^PB9 DATA ([0-9a-f]{8}) ([0-9a-f]{636})$/.exec(line);
  ensure(match,'未收到 PB9 晶洞工程，请核对测试板版本');
  const cfg=match[2].match(/../g).map(s=>parseInt(s,16));
  ensure(digest(cfg)===match[1],'设备数据校验失败');
  playable(templates[MAZE],cfg);
  return {cfg,token:match[1]};
 }
 function put(token,cfg){
  ensure(typeof token==='string'&&/^[0-9a-f]{8}$/.test(token),'请先取回旧版');
  playable(templates[MAZE],cfg);
  return ':PUT '+token+' '+digest(cfg)+' '+cfg.map(n=>n.toString(16).padStart(2,'0')).join('');
 }
 return {read,put,digest};
}
if(typeof module!=='undefined')module.exports=playBitBoard;
