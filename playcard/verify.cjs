const C=require('./card.js'),fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const source=fs.readFileSync('三连星.playbit.json');
const three=JSON.parse(source);
assert.equal(three.template,'starcatch@2');assert.equal(three.rules.comboThreshold,3);
const prev=JSON.parse(source);prev.revision=1;prev.content=three.parent.content;prev.parent=null;
prev.rules.comboThreshold=5;prev.tests.forEach(t=>{
 let n=0;t.expectedScore=t.input.reduce((score,event)=>{if(event==='miss'){n=0;return score}return score+(++n>=5?20:10)},0);
});
const prevData=Buffer.from(JSON.stringify(prev,null,2)+'\n');
const old=C.blank();C.save(old,source,{provision:true});C.save(old,prevData);
assert.equal(C.latest(old).k,1);
assert.equal(C.crc(Buffer.from('123456789')),0xcbf43926);
for(let i=0;i<source.length+22;i++){
 const card=old.slice();
 assert.throws(()=>C.save(card,source,{limit:i}),/模拟断电/);
 assert.deepEqual(Buffer.from(C.latest(card).data),prevData);
}
const image=old.slice();assert.equal(C.save(image,source),source.length+22);
assert.deepEqual(Buffer.from(C.latest(image).data),source);
const cycle=image.slice();
for(let i=0;i<500;i++){
 const data=i%2?source:prevData;
 C.save(cycle,data);assert.deepEqual(Buffer.from(C.latest(cycle).data),data);
}
for(const offset of [0,4,8,12,16,20,256,255+source.length]){
 const card=image.slice();card[offset]^=1;
 assert.deepEqual(Buffer.from(C.latest(card).data),prevData);
}
const damaged=C.blank();damaged[0]=1;
assert.throws(()=>C.save(damaged,source,{provision:true}),/禁止覆盖/);
assert.throws(()=>C.save(C.blank(),source),/禁止覆盖/);
for(const n of [0,32769])assert.throws(()=>C.save(image,new Uint8Array(n)),/越界/);
for(const n of [1,255,256,257,32768]){
 const trial=old.slice(),bytes=Uint8Array.from({length:n},(_,i)=>i%251);
 C.save(trial,bytes);assert.deepEqual(C.latest(trial).data,bytes);
}
const pins=require('../hardware/one-evt.json');
const assigned=Object.values(pins.gpio);
assert.equal(assigned.length,new Set(assigned).size);
for(const pin of assigned)assert(!pins.excluded.includes(pin));
assert.deepEqual([...assigned,...pins.excluded,...pins.spare].sort((a,b)=>a-b),[...Array.from({length:22},(_,i)=>i),...Array.from({length:14},(_,i)=>i+35)]);
console.log({bytes:source.length,interruptedPrefixes:source.length+22,rewrites:500,corruptionCases:8,gpioAssignments:assigned.length});
if(process.argv.includes('--samples')){
 fs.writeFileSync('基线五连.playbit.json',prevData);
 fs.writeFileSync('双区测试卡.pbc',image);
}
