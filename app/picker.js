function mountPickers(){
 Object.assign(paths,{down:'M6 9l6 6 6-6',check:'M4 12l5 5L20 6',link:'M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l2-2',right:'M9 6l6 6-6 6',back:'M15 6l-6 6 6 6'})
 const panel=document.createElement('section')
 panel.id='choices';panel.hidden=true;panel.setAttribute('role','dialog')
 document.body.append(panel)
 let anchor=null
 function close(restore=false){
  if(!anchor)return
  const b=anchor;anchor=null;panel.hidden=true;b.setAttribute('aria-expanded','false')
  if(restore)b.focus({preventScroll:true})
 }
 function position(){
  if(!anchor)return
  const rect=anchor.getBoundingClientRect()
  const top=$('dock').querySelector('.composer').getBoundingClientRect().top
  const edge=top>235?top:rect.top
  panel.style.maxHeight=Math.max(80,edge-22)+'px'
  panel.style.bottom=innerHeight-edge+8+'px'
  panel.style.left=Math.max(8,Math.min(rect.left-6,innerWidth-panel.offsetWidth-10))+'px'
 }
 function show(el,name){
  close();anchor=el;el.setAttribute('aria-expanded','true')
  const select=$(name),isModel=name==='model',title=isModel?'选择模型':'切换课程'
  panel.setAttribute('aria-label',title)
  panel.innerHTML='<div class="pickTitle">'+title+'</div>'
  function row(symbol,label,value,action){
   const b=document.createElement('button'),active=value===select.value
   b.type='button';b.innerHTML=icon(symbol)+'<span>'+esc(label)+'</span>'+(active?icon('check'):action?icon('right'):'')
   if(action)b.className='pickAction'
   else b.setAttribute('aria-pressed',String(active))
   b.onclick=()=>{
    if(action)return action()
    close(true)
    if(active)return
    select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}))
    sync(name,el)
   }
   panel.append(b)
  }
  for(const o of select.options)if(!o.disabled&&o.value!=='setup')row(!isModel||o.value==='local'?'book':o.value==='ds'?'star':'model',o.text,o.value)
  if(isModel&&[...select.options].some(o=>o.value==='setup'))row('link','连接 AgentArts',null,()=>{
   panel.innerHTML='<button class="pickBack">'+icon('back')+'模型</button><div class="pickHelp"><b>连接 AgentArts</b><p>解压完整工程，在 Windows 运行 <strong>Connect_AgentArts.cmd</strong>，按提示输入工作流地址和密钥。</p>在新打开的页面选择 AgentArts。请勿把密钥发到聊天中。</div>'
   panel.firstChild.onclick=()=>show(el,name);if(panel.classList.contains('keyboard'))panel.firstChild.focus({preventScroll:true});position()
  })
  if(!isModel)row('plus','添加学科',null,()=>{close();page(4)})
  panel.hidden=false;position()
  const current=panel.querySelector('[aria-pressed=true]')||panel.querySelector('button')
  if(panel.classList.contains('keyboard'))current?.focus({preventScroll:true});panel.scrollTop=Math.max(0,(current?.offsetTop||0)-60)
 }
 function sync(name,b){
  const s=$(name),text=s.selectedOptions[0]?.text||'选择课程'
  b.title=text;b.disabled=s.disabled;b.setAttribute('aria-label',(name==='model'?'模型，':'课程，')+text)
  b.innerHTML=icon(name==='course'?'book':s.value==='ds'?'star':'model')+'<span>'+esc(text)+'</span>'+icon('down')
  if(b.disabled&&anchor===b)close()
 }
 for(const name of ['model','course']){
  const s=$(name),b=document.createElement('button')
  s.parentElement.hidden=true;s.parentElement.after(b)
  b.className='picker';b.id=name+'Picker';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls','choices');b.setAttribute('aria-expanded','false')
  b.onclick=()=>anchor===b?close(true):show(b,name)
  b.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();show(b,name)}}
  sync(name,b)
  new MutationObserver(()=>sync(name,b)).observe(s,{attributes:true,childList:true})
  s.addEventListener('change',()=>sync(name,b))
 }
 document.addEventListener('keydown',e=>{panel.classList.add('keyboard');if(anchor&&e.key==='Escape')close(true)},true)
 document.addEventListener('pointerdown',e=>{panel.classList.remove('keyboard');if(!panel.contains(e.target)&&!anchor?.contains(e.target))close()},true)
 document.addEventListener('focusin',e=>{if(anchor&&e.target!==anchor&&!panel.contains(e.target))close()})
 panel.onkeydown=e=>{
  const items=[...panel.querySelectorAll('button')],i=items.indexOf(document.activeElement)
  if(e.key==='Escape'||e.key==='Tab'){close(true);return}
  const n={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:items.length-1}[e.key]
  if(typeof n==='number'){e.preventDefault();items[(n+items.length)%items.length].focus()}
 }
 window.addEventListener('resize',position)
}

