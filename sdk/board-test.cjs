const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {sdk}=require('./market.cjs'),board=require('./board.js')(sdk);
const sim=lines=>{
 const r=spawnSync(process.argv[2],['--simulate'],{input:lines.join('\n')+'\n',encoding:'utf8'});
 assert.equal(r.status,0);
 return r.stdout.trim().split('\n');
};
const snapshot=board.read(sim([':GET'])[0]),changed=snapshot.cfg.slice();
changed[0]=5;changed[1]=3;
const send=board.put(snapshot.token,changed);
const results=sim([send,':GET','BOOT',':GET',send,send,':SAVE '+snapshot.token,':SAVE '+board.digest(changed),'BOOT',':GET']);
assert.equal(results[0],'PB9 STAGED');
assert.deepEqual(board.read(results[1]).cfg,changed);
assert.deepEqual(board.read(results[2]),snapshot);
assert.deepEqual(results.slice(3,7),['PB9 STAGED','PB9 CONFLICT','PB9 CONFLICT','PB9 SAVED']);
assert.deepEqual(board.read(results[7]).cfg,changed);
assert.throws(()=>board.read(results[7].slice(0,-2)+'ff'));
assert.equal(sim([send.slice(0,-2)+'ff'])[0],'PB9 INVALID');
console.log('PB9 USB protocol simulation: recovery, staging, conflict, save and reload passed.');
