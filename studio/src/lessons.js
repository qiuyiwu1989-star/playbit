// Answers come from the active WebAssembly module, not a second scoring model.
function lesson(){
 if(isMaze())return mazeLesson();
 const bridge=isBridge(),quiz=bridge&&cfg[4]===2;
 const choices=$('#answers'),result=$('#answerResult');
 choices.replaceChildren();result.replaceChildren();
 const examples=bridge?
  (quiz?[['答错',0,-1],['还没选',0,0],['答对',0,1]]:
   [-5,0,5].map(n=>['亮度 '+(cfg[2]+n)+'%',cfg[2]+n,0])):
  [['连拿三颗'],['接两颗、漏一颗、再接一颗'],['连拿五颗']];
 const rows=examples.map(([text,light,answer],i)=>({
  label:text,value:bridge?(core.match(cfg[4],cfg[2],light,answer)?'搭桥':'不搭桥'):scoreTests(cfg[124])[i].expectedScore+' 分'
 }));
 $('#lessonTopic').textContent=bridge?(quiz?'换一个输入':'刚好等于阈值时'):'第三颗星的分数';
 $('#lessonRule').textContent=bridge?(quiz?'新一关开始时，只有选中正确单词才能搭桥。':'新一关开始时，亮度 '+(cfg[4]?'≥':'≤')+' '+cfg[2]+'% 就能搭桥。这里先观察触发的一刻。'):'每颗星 10 分。从连续接到的第 '+cfg[124]+' 颗起，每颗 20 分。漏接会清空连击。';
 const target=bridge?1:0;
 $('#question').textContent=bridge?(quiz?'还没选择单词，桥会出现吗？':'亮度正好是 '+cfg[2]+'%，会怎样？'):'连续接到三颗星，一共多少分？';
 const options=bridge?['搭桥','不搭桥']:['30 分','40 分','50 分'];
 for(const value of options){
  const b=document.createElement('button');b.textContent=value;
  b.onclick=()=>{
   for(const item of choices.children)item.classList.toggle('selected',item===b);
   const heading=document.createElement('b');
   heading.textContent=value===rows[target].value?'猜对了！看看另外两组输入。':'再看一次条件，试试其他答案。';
   result.replaceChildren(heading);
   for(const row of rows){
    const line=document.createElement('div');line.className='row';
    for(const text of [row.label,row.value]){
     const span=document.createElement('span');span.textContent=text;line.append(span);
    }
    result.append(line);
   }
   const next=document.createElement('p');
   next.textContent=bridge?(quiz?'试着用「见光」替换「单词」。两种玩法都让桥出现，它们分别检查了什么？':
     '换成「'+(cfg[4]?'遮光':'见光')+'」，再做一次实验。哪两行会变化？为什么中间一行不变？'):
     '把连击翻倍改为 '+(cfg[124]===3?5:3)+' 颗，再做一次实验。哪一组得分没有变化？';
   result.append(next);
  };
  choices.append(b);
 }
}
$('#goRules').onclick=()=>tab('rules');
