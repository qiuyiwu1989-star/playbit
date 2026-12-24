// Host-only PlayCard reference, no hardware access. Little-endian header.
// Callers must validate project semantics before committing, and again on import.
const PlayCard=(()=>{
 const bank=65536,page=256,max=32768,marker=0xa5,magic=0x31434250; // PBC1
 const crc=data=>{
  let x=0xffffffff;
  for(const b of data){x^=b;for(let j=0;j<8;j++)x=(x>>>1)^((x&1)?0xedb88320:0)}
  return (~x)>>>0;
 };
 function inspect(card,k){
  if(!(card instanceof Uint8Array)||card.length!==2*bank||![0,1].includes(k))throw Error('镜像大小或区号错误');
  const base=k*bank,v=new DataView(card.buffer,card.byteOffset+base,bank);
  if(v.getUint8(0)!==marker)return null;
  const word=n=>v.getUint32(n,true),seq=word(8),n=word(12);
  if(word(4)!==magic||!seq||!n||n>max||word(20)!==crc(card.subarray(base+4,base+20)))return null;
  const data=card.slice(base+page,base+page+n);
  return word(16)===crc(data)?{k,seq,data}:null;
 }
 function latest(card){
  const a=inspect(card,0),b=inspect(card,1);
  if(a&&b&&a.seq===b.seq)throw Error('提交序号冲突，停止写入');
  return !a?b:!b||a.seq>b.seq?a:b;
 }
 function save(card,data,options={}){
  const current=latest(card);
  if(!current&&(!options.provision||!card.every(b=>b===255)))throw Error('未初始化或损坏，禁止覆盖');
  if(!(data instanceof Uint8Array)||!data.length||data.length>max)throw Error('长度越界');
  const k=current?1-current.k:0,seq=current?current.seq+1:1,base=k*bank;
  if(seq>0xffffffff)throw Error('序号用尽，停止写入');
  let remaining=options.limit??Infinity,count=0;
  function put(offset,bytes){
   if((offset%page)+bytes.length>page||offset+bytes.length>bank)throw Error('跨页写入');
   const n=Math.min(remaining,bytes.length);
   card.set(bytes.subarray(0,n),base+offset);count+=n;remaining-=n;
   if(n<bytes.length)throw Error('模拟断电');
  }
  const h=new Uint8Array(20),v=new DataView(h.buffer);
  [magic,seq,data.length,crc(data)].forEach((x,i)=>v.setUint32(i*4,x,true));
  v.setUint32(16,crc(h.subarray(0,16)),true);
  put(0,Uint8Array.of(0));
  if(card[base]!==0)throw Error('无法撤销旧标记');
  for(let i=0;i<data.length;i+=page)put(page+i,data.subarray(i,i+page));
  put(4,h);
  if(!data.every((b,i)=>card[base+page+i]===b)||!h.every((b,i)=>card[base+4+i]===b))throw Error('回读不一致');
  put(0,Uint8Array.of(marker));
  if(latest(card)?.seq!==seq)throw Error('提交未确认');
  return count;
 }
 const blank=()=>new Uint8Array(bank*2).fill(255);
 return {blank,inspect,latest,save,crc};
})();
if(typeof module!=='undefined')module.exports=PlayCard;
