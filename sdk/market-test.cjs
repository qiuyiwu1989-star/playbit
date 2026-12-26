const assert=require('node:assert/strict'),fs=require('node:fs');
const {apps}=require('./market.cjs');
const catalog=apps.builtins(require('../market/catalog.json').map(row=>row.slice(0,4).concat(JSON.parse(fs.readFileSync(row[4],'utf8')))));
const app=catalog[0],read=obj=>apps.read(JSON.stringify(obj));
for(const p of catalog)assert.deepEqual(read(p),p);
for(const patch of [{format:'app/2'},{version:1.1},{category:'其他'},{script:'run'},{slug:'../x'},{summary:'x@y.com'},{project:{...app.project,author:'Private'}}]){
 assert.throws(()=>read({...app,...patch}));
}
console.log('App manifests, review boundary and data-only packages passed.');
