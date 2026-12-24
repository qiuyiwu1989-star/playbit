const fs=require('node:fs');
process.chdir(__dirname);
const data=n=>fs.readFileSync(n).toString('base64');
fs.writeFileSync('双区写卡演示.html',fs.readFileSync('demo.tpl','utf8')
 .replace('@@CARD@@',()=>fs.readFileSync('card.js','utf8'))
 .replace('@@OLD@@',data('基线五连.playbit.json')).replace('@@NEW@@',data('三连星.playbit.json')));
