const pathExample=__ROUTE__
function tryPath(openOnly=false){
 if(busy||pending.length)return toast('请先处理已选附件')
 let i=db.list.findIndex(c=>c.pathDemo&&c.materials[0]?.text===pathExample)
 if(i<0){
  const c=create(db.list.some(x=>x.pathDemo)?'概率论 · 正文试读':'概率论 · 试读')
  c.pathDemo=true;c.materials.push({name:'概率论_路径示例.md',text:pathExample});c.feedback=materialState(c)
  i=db.list.push(c)-1
 }
 if(openOnly===true){swap(i);return i}
 showPath(i)
}
function chapterName(title){
 return title.replace(/^第\s*[零一二三四五六七八九十\d]+\s*(章|单元|讲|节)\s*[.、：:·-]?\s*/,'').trim()||title
}
function coursePath(c){
 const rows=chapters(c).map((ch,i)=>({ch,i,name:chapterName(ch.title),deps:[],topics:[],refs:[],questions:[],events:[]}))
 const keys=new Map(),warnings=new Set()
 function index(key,i){if(key)keys.set(key,keys.has(key)&&keys.get(key)!==i?-1:i)}
 for(const r of rows){
  index(r.name,r.i);index(r.ch.title,r.i);index(r.ch.title.match(chapterPattern)?.[0],r.i)
 }
 for(const r of rows){
  for(const p of r.ch.parts){
   const a=p.text.match(/^(?:#+\s*)?(先修(?:知识|章节|课程)?|前置知识|知识点|核心概念|重点)[：:]\s*(.+)$/)
   if(!a||c.materials[r.ch.source].note==='云端摘录')continue
   r.refs.push(p);if(/先修|前置/.test(a[1]))r.explicit=true
   for(const term of a[2].split(/[,，、;；]/).map(t=>t.replace(/[。 ]+$/,'').trim()).filter(Boolean)){
    if(!/先修|前置/.test(a[1])){if(!r.topics.includes(term))r.topics.push(term);continue}
    if(/^(无|无需|无要求)$/.test(term))continue
    const i=keys.get(term)
    if(i==null||i===-1)warnings.add(r.name+' 的先修项“'+term+'”'+(i===-1?'重名':'未找到'))
    else if(!r.deps.includes(i))r.deps.push(i)
   }
  }
 }
 addInferences(c,rows,keys,warnings)
 const count=rows.map(r=>r.deps.length),out=rows.map(()=>[])
 for(const r of rows)for(const i of r.deps)out[i].push(r.i)
 const order=rows.filter(r=>!count[r.i])
 for(const r of order)for(const i of out[r.i])if(--count[i]===0)order.push(rows[i])
 if(order.length!==rows.length){
  warnings.add('先修关系存在循环，相关章节按原目录排列')
  for(const r of rows)if(count[r.i]){r.deps=[];order.push(r)}
 }
 const owners=new Map()
 for(const q of sourceQuiz(c)){rows[q.u].questions.push(q);owners.set('src-'+q.ref,rows[q.u])}
 for(const e of coachEvents(c))if(!e.kind&&!e.dismissed)owners.get(e.q)?.events.push(e)
 const due=new Set(trails(c).filter(s=>s.rank===0).map(s=>s.k))
 for(const r of order){
  const last=r.events.at(-1)
  r.passed=!!(last?.ok&&!last.assisted&&last.independent)
  r.read=(c.pathRead||[]).includes(r.ch.id)
  r.block=r.deps.find(i=>!rows[i].passed&&!rows[i].read)
  r.state=due.has('S'+r.i)?'到期复测':last&&!last.ok?'待订正':r.passed?'首答通过':last?'待验证':r.questions.length?'未测':r.read?'已读':'仅阅读'
  r.priority=r.state==='到期复测'?0:r.state==='待订正'?1:r.passed?6:r.block!=null?5:last?2:r.questions.length?3:4
 }
 const next=order.filter(r=>!r.read&&(!r.passed||r.priority===0)).sort((a,b)=>a.priority-b.priority)[0]
 return {rows,order,next,warnings:[...warnings]}
}
function pathSummary(c){
 if(c.builtin)return []
 const {order,next}=coursePath(c)
 return (next?[next,...order.filter(r=>r!==next)]:order).slice(0,12).map(r=>({title:r.ch.title.slice(0,80),focus:r===next,topics:r.topics.slice(0,5).map(t=>t.slice(0,36)),requires:r.deps.slice(0,5).map(i=>chapters(c)[i].title.slice(0,60)),status:r.state}))
}
function showPath(i=db.idx,graph=!!db.list[i]?.preferGraph){
 if(busy)return
 if(i!==db.idx||view!==0)swap(i)
 course().preferGraph=graph
 if(!chapters(course()).length)notice('本课还没有可解析的章节。请先添加讲义。')
 else if(!msgs().at(-1)?.pathView)add('## 学习路径',{pathView:true,graph,noDetail:true,source:'依据本课资料'})
 render('last')
}
function pathCard(){
 const {rows,order,next,warnings}=coursePath(course())
 const links=rows.reduce((n,r)=>n+r.deps.length,0)
 const note=next?(next.state==='待订正'?'上次答错，建议先核对原文。':next.priority===0?'已到复测时间。':next.state==='待验证'?'换一道题独立验证。':next.deps.length?'按当前先修关系排列，可自由跳读。':'按当前资料与作答记录推荐。'):'当前没有待安排的章节。已读不代表掌握。'
 return '<section class="road"><small>'+rows.length+' 章　·　'+links+' 条先修关系　·　'+sourceQuiz(course()).length+' 道自测</small><div class="roadNext">'+(next?'<small>建议先看</small><b>'+esc(next.name)+'</b>':'')+note+'</div>'+
 (warnings.length?'<details><summary>有 '+warnings.length+' 项需要核对</summary>'+warnings.map(esc).join('<br>')+'</details>':'')+
 order.map((r,j)=>'<div class="roadStep '+(r===next?'now':'')+'"><div class="row"><b>'+esc(r.name)+'</b><small>'+r.state+'</small></div>'+
 (r.topics.length?'<p>'+esc(r.topics.join(' · '))+'</p>':'')+
 '<details data-proof="'+r.i+'"><summary>'+(r.suggestions.some(s=>!s.active&&!s.blocked&&!s.decision)?'待确认 · ':'')+(r.deps.length?'先修 · '+r.deps.map(i=>esc(rows[i].name)).join('、'):'查看依据')+'</summary>'+esc(r.ch.name)+' · '+esc(r.ch.title)+'<br>'+r.refs.map(p=>'第 '+p.line+' 行　'+esc(p.text)).join('<br>')+relationView(r,rows)+'<br>独立首答 '+r.events.filter(e=>e.independent&&e.ok).length+' / '+r.events.filter(e=>e.independent).length+'</details>'+
 '<div class="chips"><button class="chip" onclick="readPath('+r.i+')">读讲解</button>'+(r.questions.length?'<button class="chip" onclick="pathQuiz('+r.i+')">'+(r.state==='待订正'?'再练一题':'自测')+'</button>':'')+'</div></div>').join('')+'<small>正文推断可展开核对或排除。结果仅反映已测题目。</small></section>'
}
function readPath(i,offset=0){
 if(busy)return
 const c=course(),r=coursePath(c).rows[i]
 if(!r)return
 const omit=new Set()
 for(const q of r.questions){
  const j=r.ch.parts.findIndex(p=>p.id===q.ref)
  for(let n=j;n<j+6;n++)omit.add(n)
  if(/^解析[：:]/.test(r.ch.parts[j+6]?.text||''))omit.add(j+6)
 }
 const all=r.ch.parts.filter((p,j)=>!omit.has(j)&&!/^((先修|前置|知识点|重点|核心概念).*?[：:]|(?:参考|正确)?答案[：:])/.test(p.text))
 const refs=all.slice(offset,offset+5).map(p=>refOf(r.ch,p))
 const more=offset+refs.length<all.length
 add('## '+r.name+'\\n'+(refs.length?refs.map(p=>p.text).join('\\n\\n'):'本章没有独立讲解段落。可补充正文。'),{dayTask:offset?msgs().findLast(v=>v.readUnit===i&&v.moreAt===offset)?.dayTask:undefined,refs,source:'讲义摘录',readUnit:i,moreAt:more?offset+refs.length:0,hasQuiz:!!r.questions.length})
 render('last')
}
function markPath(i){
 if(busy)return
 const c=course(),ch=chapters(c)[i]
 if(!ch||!ch.size)return
 c.pathRead??=[]
 if(!c.pathRead.includes(ch.id))c.pathRead.push(ch.id)
 showPath()
}
function pathQuiz(i){
 if(busy)return
 const r=coursePath(course()).rows[i]
 if(!r?.questions.length)return
 const ids=new Set(r.questions.map(q=>'src-'+q.ref))
 const pending=msgs().findIndex(m=>ids.has(m.q)&&m.pick==null)
 if(pending>=0){focusQuestion(pending);return}
 const used=new Set(course().events.map(e=>e.q))
 const fresh=r.questions.find(q=>!used.has('src-'+q.ref))
 const q=fresh||r.questions[0]
 add(r.name+(fresh?'':' · 原题重练，不重复计分'),{generated:q,q:'src-'+q.ref,u:i,source:'讲义自测',pathTask:true})
 render('last')
}

