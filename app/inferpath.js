// Only local body text may substantiate a proposed relation.
function bodyLines(ch){
 return ch.parts.filter(p=>! /^(?:[A-D][、.．:：)）\s]|(?:参考|正确)?答案|解析|例题|习题|自测|练习|思考题|\d+[.、．)]|先修|知识点|前置知识)/.test(p.text))
}
function pathInputs(c){
 return chapters(c).filter(ch=>c.materials[ch.source].note!=='云端摘录').slice(0,24).map(ch=>({
  id:ch.id,title:ch.title,excerpt:bodyLines(ch).slice(0,4).map(p=>p.text).join('\n').slice(0,360)
 }))
}
function addInferences(c,rows,keys,warnings){
 const byId=new Map(rows.map(r=>[r.ch.id,r]))
 function cycle(r,pre){
  const seen=new Set(),todo=[pre.i]
  while(todo.length){
   const i=todo.pop()
   if(i===r.i)return true
   if(!seen.has(i)){seen.add(i);todo.push(...rows[i].deps)}
  }
  return false
 }
 function propose(r,pre,p,source){
  if(!pre||c.materials[pre.ch.source].note==='云端摘录'||pre===r||r.deps.includes(pre.i)||r.suggestions.some(v=>v.i===pre.i)||r.explicit)return
  const key=r.ch.id+'_'+pre.ch.id,decision=c.pathChoices?.[key]
  const blocked=cycle(r,pre)
  const active=!blocked&&decision!=='off'&&(source==='正文推断'||decision==='on')
  r.suggestions.push({i:pre.i,p,source,blocked,active,decision})
  if(active)r.deps.push(pre.i)
  if(blocked)warnings.add(r.name+' 与 '+pre.name+' 的推断会形成循环，已跳过')
 }
 for(const r of rows){
  r.suggestions=[];r.autoTopics=[]
  if(c.materials[r.ch.source].note==='云端摘录')continue
  for(const p of bodyLines(r.ch)){
   const sentences=p.text.split(/[。！？；]/)
   for(const sentence of sentences){
    const def=sentence.match(/^(?:所谓|这里的)?[“「]?([\u4e00-\u9fffA-Za-z]{2,12})[”」]?(?:是指|指的是|定义为|表示的是)/)
    if(def&&!r.topics.includes(def[1])&&r.autoTopics.length<4){r.topics.push(def[1]);r.autoTopics.push({name:def[1],p})}
    if(r.explicit||/不必|不需要|无需|不依赖|不要求|不涉及|并非|不用|不使用|不基于|不以|不需/.test(sentence))continue
    const m=sentence.match(/(?:需要先掌握|应先理解|先学会|先掌握|以(?=[^，；。]{2,35}为(?:前提|基础))|根据|利用|依赖于|基于|用到)([^，。；：]{2,65})/)
    if(!m)continue
    const phrase=m[1].replace(/(?:为基础|为前提|进行推导|来计算|即可|可得|可以|求得|得到|计算|推导|求出|可知|的定义).*$/,'')
    for(const raw of (keys.has(phrase.trim())?[phrase]:phrase.split(/、|以及|和|与|及/))){
     const name=raw.trim().replace(/^[《「“]|[》」”]$/g,'')
     if(name.length<2)continue
     const id=keys.get(name)
     if(id===-1)warnings.add('“'+name+'”对应多个章节，未自动关联')
     if(id>=0)propose(r,rows[id],p,'正文推断')
    }
   }
  }
 }
 for(const a of (Array.isArray(c.proposals)?c.proposals:[]).slice(0,48)){
  const r=byId.get(a?.to),pre=byId.get(a?.from)
  if(!r||!pre||r===pre||typeof a.quote!=='string'||a.quote.trim().length<6||a.quote.length>180||[r,pre].some(x=>c.materials[x.ch.source].note==='云端摘录'))continue
  const p=bodyLines(r.ch).find(p=>p.text.includes(a.quote))
  if(p&&!/无需|不必|不依赖|不需|不要求|不涉及/.test(p.text))propose(r,pre,p,'AgentArts 建议')
 }
}
function relationView(r,rows){
 const sections=r.autoTopics.map(t=>'<div class="relNote">概念 · '+esc(t.name)+'　行 '+t.p.line+'<br>'+esc(t.p.text)+'</div>')
 for(const s of r.suggestions){
  const state=s.blocked?'已跳过':s.active?'已采用':s.decision==='off'?'已排除':'待确认'
  sections.push('<div class="relNote"><b>'+esc(rows[s.i].name)+'</b> · '+s.source+' · '+state+'<p>第 '+s.p.line+' 行　'+esc(s.p.text)+'</p>'+(s.blocked?'':'<button class="more" onclick="togglePath(this,'+r.i+','+s.i+')">'+(s.active?'排除此关系':'采用此关系')+'</button>')+'</div>')
 }
 return sections.join('')
}
function togglePath(button,i,j){
 if(busy)return
 const c=course(),{rows}=coursePath(c),r=rows[i],s=r.suggestions.find(v=>v.i===j)
 if(!s||s.blocked)return
 const index=[...$('feed').children].indexOf(button.closest('article'))
 c.pathChoices??={}
 c.pathChoices[r.ch.id+'_'+rows[j].ch.id]=s.active?'off':'on'
 render(false)
 const detail=$('feed').children[index]?.querySelector('[data-proof="'+i+'"]')
 if(detail){detail.open=true;detail.scrollIntoView({block:'nearest'})}
 toast(s.active?'已排除，可在依据中恢复':'已更新学习顺序')
}

