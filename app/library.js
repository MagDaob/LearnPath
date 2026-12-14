// Source-local addresses remain stable when another file is appended.
const indexCache=new WeakMap()
function numberCN(v){
 if(/^\d+$/.test(v))return Number(v)
 let nums='零一二三四五六七八九'
 if(v.includes('十')){let [a,b]=v.split('十');return (a?nums.indexOf(a):1)*10+(b?nums.indexOf(b):0)}
 return nums.indexOf(v)
}
const chapterPattern=/第\s*([零一二三四五六七八九十\d]+)\s*(章|单元|讲|节)/
function chapters(c){
 let cached=indexCache.get(c)
 if(cached?.count===c.materials.length)return cached.list
 const list=[]
 c.materials.forEach((f,source)=>{
  const text=(f.text||'').replace(/\r\n?/g,'\n')
  if(!text.trim())return
  let ch=null,part=0
  function section(title,line){
   const m=title.match(chapterPattern)
   ch={id:source+'-'+line,title,source,name:f.name,num:m?numberCN(m[1]):null,kind:m?.[2],parts:[],size:0,examples:0,practice:0}
   list.push(ch)
  }
  let lines=text.split('\n')
  const major=lines.some(v=>/^(?:#{1,5}\s*)?第\s*[零一二三四五六七八九十\d]+\s*(?:章|单元|讲)/.test(v.trim()))
  const top=Math.min(7,...lines.slice(0,10000).filter(v=>/^#+\s/.test(v)).map(v=>v.indexOf(' ')))
  for(let [i,v] of lines.entries()){
   const s=v.trim(),t=s.replace(/^#{1,6}\s*/,'')
   if(!s)continue
   let head=t.match(chapterPattern)
   if(t.length<90&&!(t.endsWith('。')||/[.·…]{3,}\s*\d+$/.test(t))&&
     ((head?.index===0&&(!major||head[2]!=='节'))||(!major&&/^#+\s/.test(s)&&s.indexOf(' ')===top))){
    section(t,i+1);continue
   }
   if(!ch&&major&&s.startsWith('#')&&i===0)continue
   if(!ch)section(f.name,0)
   ch.size+=s.length
   if(/例题|例\s*\d|示例/.test(t))ch.examples++
   if(/自测|练习|思考题|习题/.test(t))ch.practice++
   for(let start=0;start<s.length;start+=460){
    const body=s.slice(start,start+460)
    ch.parts.push({id:ch.id+'-'+(++part),line:i+1,text:body})
   }
  }
 })
 indexCache.set(c,{list,count:c.materials.length});return list
}
function lookup(c,query,only=null){
 const cleaned=query.replace(chapterPattern,'').replace(/请问|解释一下|详细讲解|讲义中|在哪里|为什么|是什么|怎么|如何|什么|查找|搜索|相关|原文|关于|一下|帮我/g,' ').toLowerCase().slice(0,160)
 const tokens=new Set()
 for(const w of cleaned.match(/[a-z0-9]+|[\u3400-\u9fff]+/g)||[]){
  if(w.length===1&&'的了请问和在哪是有讲想学我'.includes(w))continue
  if(/^[a-z0-9]+$/.test(w)||w.length<=2)tokens.add(w)
  else for(let i=1;i<w.length;i++)tokens.add(w.slice(i-1,i+1))
 }
 let results=[]
 for(const ch of only||chapters(c)){
  for(let p of ch.parts){
   let score=0
   for(let w of tokens){
    if(ch.title.toLowerCase().includes(w))score+=1
    if(p.text.toLowerCase().includes(w))score+=3
   }
   if(score)results.push({score,ch,p})
  }
 }
 return results.sort((a,b)=>b.score-a.score).slice(0,5)
}
function refOf(ch,p){return {chapter:ch.id,id:p.id,label:ch.name+' · '+ch.title+' · 文本第 '+p.line+' 行',text:p.text}}
function located(c,id){
 for(const ch of chapters(c)){const p=ch.parts.find(p=>p.id===id);if(p)return {ch,p}}
}
function reading(c){
 const current=located(c,c.bookmark?.id)
 return current?refOf(current.ch,current.p):null
}
function materialState(c){
 const all=chapters(c),empty=all.filter(ch=>!ch.size).length
 let missing=c.materials.filter(f=>!f.text?.trim()||/只取|未读|未解析/.test(f.note)).map(f=>f.name)
 return [all.length+' 个章节或片段组，'+(all.length-empty)+' 个有正文。',empty?'其中 '+empty+' 个只有标题。':'',all.some(ch=>ch.practice)?'有练习线索。':'未找到练习线索。',missing.length?'需要核对原件：'+missing.join('、')+'。':''].filter(Boolean).join(' ')
}
function chapterInfo(ch){
 return !ch.size?'仅标题':[ch.size+' 字',ch.examples?'有例题':'',ch.practice?'有练习':''].filter(Boolean).join(' · ')
}
function directory(c){
 return chapters(c).map((ch,i)=>'<button class="sectionlink" onclick="openSection('+i+')"><span><b>'+esc(ch.title)+'</b><small>'+esc(ch.name)+' · '+chapterInfo(ch)+'</small></span><span aria-hidden="true">›</span></button>').join('')
}
function displayPart(ch,start=0){
 const c=course()
 if(!ch?.parts.length)return add('这节只有标题，暂时没有可读正文。可以补充原文件。')
 let refs=[],length=0
 for(let p of ch.parts.slice(start)){
  if(refs.length&&(length+p.text.length>520||refs.length>=4))break
  refs.push(refOf(ch,p));length+=p.text.length
 }
 c.bookmark={id:refs.at(-1).id,time:Date.now(),tid:thread().id};c.unit=chapters(c).indexOf(ch)
 add('## '+ch.title+'\n'+refs.map(v=>v.text).join('\n\n'),{refs,source:'讲义原文',reading:true})
}
function openSection(i){
 if(busy)return
 const ch=chapters(course())[i]
 if(!ch)return
 if(model!=='local'){view=0;render(false);sendText('请讲解《'+ch.name+'》中的「'+ch.title+'」');return}
 displayPart(ch);view=0;render('last')
}
function continueReading(c){
 let all=chapters(c),last=located(c,c.bookmark?.id)
 if(!last)return displayPart(all.find(ch=>ch.parts.length))
 const {ch,p}=last,i=ch.parts.indexOf(p)+1
 if(i<ch.parts.length)return displayPart(ch,i)
 const next=all.slice(all.indexOf(ch)+1).find(v=>v.parts.length)
 if(next)return displayPart(next)
 add('已经读到现有资料末尾。',{directory:true})
}
function consult(c,t,quote){
 const all=chapters(c)
 if(!quote&&/目录|有什么章节|资料够吗|哪些章节/.test(t))return add(materialState(c),{directory:true,source:'资料检查'})
 if(!all.length)return add('这门课还没有可读正文，请补充资料或使用已配置的云端检索。')
 if(!quote&&/^(继续|接着|下一段|上次学到哪|读到哪|从上次)/.test(t.trim())){
  if(/到哪/.test(t)){let r=reading(c);return add(r?'上次读到 '+r.label:'还没有阅读记录。',r?{refs:[r]}:{})}
  return continueReading(c)
 }
 const m=!quote&&t.match(chapterPattern)
 let subset=all
 if(m){
  const n=numberCN(m[1])
  subset=all.filter(ch=>ch.num===n&&ch.kind===m[2])
  if(!subset.length&&!all.some(ch=>ch.kind===m[2])&&all[n-1])subset=[all[n-1]]
  if(!subset.length)return add('资料中未找到指定章节。',{directory:true})
 }
 const title=!quote&&subset.find(ch=>ch.title.length>1&&t.includes(ch.title))
 if(!quote&&!/为什么|如何|怎么|定义|什么是|[？?]|找|搜索|查/.test(t)&&(m||title||/开始|从头/.test(t))){
  if(subset.length>1&&m&&!title)return add('有多份资料包含这个章节，请选择要读的版本。',{directory:true})
  return displayPart(title||subset[0])
 }
 const results=lookup(c,quote||t,subset).slice(0,3)
 if(!results.length)return add('在当前资料中没有匹配到原文。',{directory:true})
 const grouped=new Map()
 for(const {ch,p} of results){
  if(!grouped.has(ch))grouped.set(ch,[])
  grouped.get(ch).push(p)
 }
 let refs=[],blocks=[]
 for(let [ch,items] of grouped){
  items.sort((a,b)=>a.line-b.line)
  refs.push(...items.map(p=>refOf(ch,p)))
  blocks.push('## '+ch.title+'\n'+items.map(p=>p.text).join('\n\n'))
 }
 const snippet=blocks.join('\n\n')
 if(quote&&(plainQuote(quote)===plainQuote(snippet)||msgs().some(m=>!m.mine&&m.text===snippet)))return notice('当前资料里只有这段原文，没有更多相关解释。可以补充资料，或切换到已配置的云端工作流。')
 add(snippet,{refs,source:'原文检索'})

}
function renderSources(m,i){
 const c=course()
 let out=m.directory?'<div class="chapterlist">'+directory(c)+'</div>':''
 if(m.directory&&!c.builtin&&chapters(c).length)out+='<button class="chip" onclick="showPath()">学习路径</button>'
 if(m.readUnit!=null&&(!m.dayTask||m.moreAt)){
  const button=(label,fn)=>'<button class="chip" onclick="'+fn+'">'+label+'</button>'
  out+='<div class="chips">'+(m.moreAt?button('继续阅读','readPath('+m.readUnit+','+m.moreAt+')'):m.hasQuiz?button('本章自测','pathQuiz('+m.readUnit+')'):m.refs.length?button('标记已读','markPath('+m.readUnit+')'):'')+button('返回路径','showPath()')+'</div>'
 }
 if(m.pathTask&&m.pick!=null)out+='<button class="chip" onclick="showPath()">查看更新后的路径</button>'
 if(m.directory&&c.example)out+='<div class="chips"><button class="chip" onclick="sendText(this.innerText)">演示凸透镜</button><button class="chip" onclick="sendText(this.innerText)">演示全反射</button><button class="chip" onclick="sendText(this.innerText)">薄透镜自测</button></div>'
 if(m.refs?.length)out+='<details class="references"><summary>'+esc(m.cloudContext?'本次提供给模型的片段':'查看原文位置')+' · '+m.refs.length+'</summary>'+m.refs.map((r,j)=>'<div class="ref"><small>'+esc(r.label)+'</small><p>'+esc(r.text)+'</p><button class="chip" onclick="savePoint('+i+','+j+')">从这里续读</button></div>').join('')+'</details>'
 return out
}
function savePoint(i,j){
 if(busy)return
 const ref=msgs()[i].refs[j],r=located(course(),ref.id)
 if(!r)return toast('原资料已变动，请重新检索。')
 displayPart(r.ch,r.ch.parts.indexOf(r.p));render('last')
}
function stateOf(c){
 c.memory??={items:[],enabled:true}
 return c.memory
}
function pin(i){
 const c=course(),list=stateOf(c).items,m=msgs()[i]
 m.marker??=uid()
 const pos=list.findIndex(x=>x.id===m.marker)
 if(pos>=0)list.splice(pos,1)
 else list.unshift({id:m.marker,text:m.text.slice(0,600),time:Date.now(),tid:thread().id})
 save();render(false)
}
function pinned(m){return m.marker&&stateOf(course()).items.some(v=>v.id===m.marker)}
function pinButton(m,i){
 return m.text&&!m.error?'<button class="more markpoint" onclick="pin('+i+')" aria-pressed="'+!!pinned(m)+'">'+(pinned(m)?'已收藏':'收藏')+'</button>':''
}
function memoryPanel(c){
 const mem=stateOf(c),point=reading(c)
 return '<section class="panel"><div class="row"><b>课程记忆</b><button class="chip" onclick="toggleMemory()">'+(mem.enabled?'跨对话记忆已开':'跨对话记忆已关')+'</button></div><small>仅当前课程。关闭后不自动续读，不向云端附加跨对话摘要。</small>'+(point?'<p>上次读到 · '+esc(point.label)+'</p><button class="chip" onclick="clearPoint()">清除阅读位置</button>':'')+(!c.builtin?'<details class="references"><summary>课程目录</summary>'+directory(c)+'</details>':'')+'<h3>收藏 · '+mem.items.length+'</h3>'+mem.items.map((v,i)=>'<div class="ref"><p>'+esc(v.text)+'</p><button class="chip" onclick="dropPin('+i+')">移除</button></div>').join('')+'</section>'
}
function toggleMemory(){let m=stateOf(course());m.enabled=!m.enabled;render(false)}
function dropPin(i){stateOf(course()).items.splice(i,1);render(false)}
function clearPoint(){delete course().bookmark;render(false)}
function memoryCommand(c,t){
 if(/^(我的收藏|查看收藏|收藏夹)[。？?]?$/.test(t.trim())){
  const a=stateOf(c).items
  add(a.length?a.slice(0,8).map((x,i)=>'### '+(i+1)+'　'+when(x.time)+'\n'+x.text).join('\n\n'):'本课还没有收藏。',{source:'课程收藏'});return true
 }
 if(!stateOf(c).enabled&&/^(继续|接着|下一段|上次学到哪|读到哪|从上次)/.test(t.trim())&&c.bookmark?.tid!==thread().id&&!msgs().some(v=>v.q||v.essay)){
  add('跨对话记忆已关闭。可直接指定章节，或到学习画像中开启。');return true
 }
 if(c.builtin&&/^(继续|接着学|上次学到哪|读到哪)[。？?]?$/.test(t.trim())){
  let match=null
  for(const th of c.threads){
   if(th!==thread()&&!stateOf(c).enabled)break
   const pending=th.msgs.findLast(m=>((m.q||m.custom)&&m.pick==null&&!m.focus)||(m.essay&&!m.done))
   if(pending){match=th;break}
  }
  if(match){add('有一道尚未完成的题，可以回到原对话接着做。',{resumeId:match.id});return true}
  let recent=c.events.filter(e=>stateOf(c).enabled||e.thread===thread().id).at(-1);if(recent){add('最近练习的是'+names[recent.u]+'。'+(recent.ok?'上一题已答对。':'上一题需要复查。'));return true}
 }
 return false
}
function jumpToPending(tid){
 if(busy)return
 let idx=course().threads.findIndex(x=>x.id===tid)
 if(idx<0)return
 if(idx)resume(db.idx,idx)
 let i=msgs().findLastIndex(m=>((m.q||m.custom)&&m.pick==null&&!m.focus)||(m.essay&&!m.done))
 if(i<0)return toast('这道题已经完成。')
 $('feed').children[i]?.querySelector('.quiz')?.scrollIntoView({block:'center'})
}
function cloudMemory(c){
 if(!stateOf(c).enabled)return {}
 return {last_read:reading(c)?.label,bookmarks:stateOf(c).items.slice(0,4).map(v=>v.text),last_errors:c.events.filter(v=>!v.ok&&!v.dismissed).slice(-3).map(e=>({question:e.item||Q[e.q]?.body,verified:!e.kind,independent:e.independent}))}
}

function retrieved(c,t){
 const match=t.match(chapterPattern),all=chapters(c)
 let pool=match?all.filter(ch=>ch.num===numberCN(match[1])&&ch.kind===match[2]):all
 if(match&&!pool.length&&all[numberCN(match[1])-1])pool=[all[numberCN(match[1])-1]]
 const found=lookup(c,t,pool).map(x=>refOf(x.ch,x.p))
 if(found.length)return found
 if(match||/开始学习|学这门课/.test(t))return pool.flatMap(ch=>ch.parts.slice(0,5).map(p=>refOf(ch,p))).slice(0,5)
 if(stateOf(c).enabled&&/继续|上次|下一段/.test(t)){
  const i=all.flatMap(ch=>ch.parts.map(p=>refOf(ch,p))),idx=i.findIndex(v=>v.id===c.bookmark?.id)
  return i.slice(idx+1,idx+6)
 }
 return []
}

function tryCourse(){
 if(busy||pending.length)return toast('请先处理已选附件')
 const name='工程光学 · 试读'
 let i=db.list.findIndex(c=>c.example)
 if(i<0){
  const c=create(name)
  c.example=true
  c.materials.push({name:'光学试读.md',note:'内置示例',text:__EXAMPLE__})
  c.feedback=materialState(c)
  i=db.list.push(c)-1
 }
 swap(i)
 if(!msgs().length){add('## '+name+'\n'+course().feedback,{source:'资料检查',directory:true});render('top')}
}
