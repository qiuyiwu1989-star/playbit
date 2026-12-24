// Curated exhibitions are static HTML. No editor, project files or external requests.
function galleryPage(title,entries){
 ensure(title&&title.length<=32&&!/[\p{C}@＠]|(?:https?:\/\/|www\.)|(?:\d[ -]?){7}/iu.test(title),'请填写展名，不要包含联系方式或网址');
 ensure(entries.length&&entries.length<=8,'每次请选择 1 至 8 个版本');
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const cards=entries.map(({project,thumb},i)=>{
  const html=gamePage(sdk,project,'',engineLicense);
  const name=escape(project.title);
  return '<button class="work"><img alt="" src="'+thumb+'"><small>0'+(i+1)+'　/　'+templates[project.template].title+'</small><strong>'+name+'　▶</strong></button>'+
   '<template>'+escape(html)+'</template>';
 });
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
  '<title>'+escape(title)+'</title><meta name="description" content="PlayBit 游戏作品展，共 '+cards.length+' 件作品。支持键盘和触摸操作。">'+
  '<style>*{box-sizing:border-box}body{background:#111024;color:#fff;font:16px system-ui;margin:0}main{margin:auto;width:min(1040px,90%);padding:6vh 0}'+
  'h1{font-size:clamp(28px,5vw,44px);margin:12px 0;overflow-wrap:anywhere}p{color:#d6d0ff}small{color:#baaaff;font:bold 14px monospace}'+
  'section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:18px;margin-top:34px}'+
  'button{cursor:pointer;display:grid;gap:12px;padding:14px;border:1px solid #403862;background:#231e41;color:#fff;border-radius:16px;font:inherit;text-align:left;overflow-wrap:anywhere}button:hover,button:focus-visible{border-color:#b29bff;background:#362d64}'+
  'img{width:100%;display:block;image-rendering:pixelated;border-radius:8px}strong{font-size:18px}dialog{background:#100f21;border:0;padding:0;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh}dialog button{margin:6px auto;padding:6px 16px;font-size:14px}iframe{display:block;width:100%;border:0;height:calc(100% - 52px)}</style></head>'+
  '<body><main><small>PLAYBIT　/　游戏作品展</small><h1>'+escape(title)+'</h1><p>共 '+cards.length+' 件作品 · 选一件开始试玩。键盘和触摸都可以操作。</p><section>'+cards.join('')+'</section></main>'+
  '<dialog><button>← 返回作品展</button><iframe title="试玩" sandbox="allow-scripts"></iframe></dialog>'+
  '<script>const dialog=document.querySelector("dialog"),frame=document.querySelector("iframe");'+
  'for(const button of document.querySelectorAll(".work"))button.onclick=()=>{frame.srcdoc=button.nextElementSibling.content.textContent;dialog.showModal();frame.focus()};'+
  'dialog.querySelector("button").onclick=()=>dialog.close();dialog.onclose=()=>frame.removeAttribute("srcdoc");<\/script></body></html>';
}
