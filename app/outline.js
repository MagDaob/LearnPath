// The current chapter is attached to its lesson, so a new thread starts clean.
function syllabus(c){
 return c.builtin?names.map((name,i)=>({title:'第'+(i?'二':'一')+'单元 '+name,num:i+1,name,i})):chapters(c).map((ch,i)=>({title:ch.title,name:chapterName(ch.title),num:ch.num,i}))
}
function learnRequest(t){
 const x=t.normalize('NFKC').replace(/\s/g,'')
 if(!/复习|过一遍|温习|预习|带我学|想学|讲讲|讲解|学一下|开始学|从头学|帮我学|学习|重温/.test(x)||/计划|讲义|报告|错题|日历|学习画像|学习路径|学习记录|出几道|为什么|怎么做|详细讲解|学习趋势|学习周报|不要复习/.test(x))return
 const namesFor=c=>[c.name.split('·')[0].trim(),...(c.builtin?['数电','数字电路']:[])].map(s=>s.replace(/\s/g,'')).filter(s=>s.length>=2)
 const list=db.list.map((c,i)=>({c,i,match:namesFor(c).filter(n=>x.includes(n)).sort((a,b)=>b.length-a.length)[0]})).filter(z=>z.match).sort((a,b)=>b.match.length-a.match.length)
 const num=x.match(chapterPattern),n=num?numberCN(num[1]):null
 const ask=/复习|过一遍|温习|预习|重温/.test(x)
 if(!ask&&!list.length&&course().builtin&&!/别出题|不要.*题|只讲|第.+章|带我学|预习/.test(x))return
 const silent=/别.{0,4}题|不.{0,4}题|只讲|先听|光讲|不练/.test(x)
 const subject=num?x.slice(0,num.index).replace(/^.*(?:复习|过一遍|温习|预习|重温|带我学|想学|讲讲|讲解|开始学|学习|帮我学)(一下|一下子)?/,'').replace(/^(下|一下|一下子)|[的，,《》]/g,''):''
 if(!list.length&&subject.length>=2&&!/^(这门课|当前课程|本课|本书|课本|教材|这本书)$/.test(subject)&&!syllabus(course()).some(r=>subject.includes(r.name)))return {missing:subject,num:n,silent}
 const at=list[0]?.i??db.idx,c=db.list[at],rows=syllabus(c)
 if(list.length>1&&list[0].match.length===list[1].match.length)return {choices:list.filter(a=>a.match===list[0].match).map(a=>a.i)}
 const possible=rows.filter(r=>r.name.length>=2&&x.includes(r.name)||c.builtin&&x.includes(r.i?'选择器':'计数器'))
 let targets=num?rows.filter(r=>r.num===n):possible
 if(!num&&!targets.length&&!list.length){
  const hits=db.list.flatMap((z,i)=>syllabus(z).filter(r=>r.name.length>=2&&x.includes(r.name)).map(r=>({at:i,i:r.i,silent})))
  if(hits.length===1)return hits[0]
  if(!ask&&hits.length===0)return
  if(!/^.{0,5}(复习|温习|预习)(一下|一下本章|一下这章|本章|这章|一下这门课)?[。！!？?]?$/.test(x))return /复习计划|复习安排|复习一下错/.test(x)?undefined:{missing:x.split(/复习|温习|预习/).at(-1)}
 }
 if(!num&&!possible.length&&rows.length>1)return {at,menu:true,silent}
 if(!num&&!targets.length&&rows.length===1)targets=rows
 if(targets.length!==1||possible.length&&num&&!possible.some(p=>p.i===targets[0]?.i))return {at,menu:true,missingChapter:true,silent}
 return {at,i:targets[0].i,silent}
}
function segments(c,i){
 if(c.builtin)return [{text:lessons[i],tag:i?'选通一路':'认识模数'},{text:tails[i],tag:i?'确定接法':'同步装载'}]
 const r=coursePath(c).rows[i]
 if(!r)return []
 const out=[],skip=new Set()
 for(const q of r.questions){
  const j=r.ch.parts.findIndex(p=>p.id===q.ref)
  for(let n=j;n<j+6;n++)skip.add(n)
  if(/^解析[：:]/.test(r.ch.parts[j+6]?.text||''))skip.add(j+6)
 }
 for(const [j,p] of r.ch.parts.entries()){
  if(skip.has(j)||/^(先修|前置|知识点|重点|核心概念|参考答案|答案|解析|正确答案)\s*[：:]|^[ABCD][.、．)）]\s*/.test(p.text))continue
  const ex=/^(例题|例\s*\d|示例|例如)/.test(p.text)
  let g=out.at(-1)
  if(!g||ex||g.example||g.refs.length>=3||g.text.length+p.text.length>430){
   g={text:'',refs:[],example:ex,tag:ex?'例题':out.length?'深入':'要点'};out.push(g)
  }
  g.text+=(g.text?'\n\n':'')+p.text;g.refs.push(refOf(r.ch,p))
 }
 return out
}
function newFor(f){
 return unseenPractice(course(),course().builtin?(f.i?'M':'C'):'S'+f.i)
}
function stageLesson(i,j=0,silent=false){
 if(busy)return
 const c=course(),row=syllabus(c)[i],parts=segments(c,i),p=parts[j]
 if(!row)return
 c.unit=i
 const f={i,j,silent,total:parts.length}
 const title=c.builtin?'':'## '+row.title+'\n'
 const source=c.name+' · '+(c.builtin?'讲解':'讲义摘录')+' '+(p?j+1+'/'+parts.length:'')
 const body=title+(p?.text||'这章还缺少可读的讲解正文。')
 const extra={flow:f,source,u:i,refs:p?.refs}
 if(c.builtin&&!j)extra.lab=i
 if(p&&j===parts.length-1&&!silent){
  const q=newFor(f)
  if(q)Object.assign(extra,q,{round:uid(),issued:Date.now(),step:1})
 }
 add(body,extra);render('last')
}
function currentFlow(){
 const m=msgs().findLast(v=>!v.mine&&!v.notice)
 return m?.flow?m:m?.resumeFlow!=null?msgs()[m.resumeFlow]:null
}
function outlineClick(index,action,i){
 const m=msgs()[index],f=m?.flow
 if(busy||!m)return
 if(action==='chapter'){
  if(model!=='local')return sendText('复习'+syllabus(course())[i].title+(m.quiet?'，先不出题':''))
  return stageLesson(i,0,!!m.quiet)
 }
 if(action==='course'){swap(i);add('想从哪一章开始？',{menuFlow:true,quiet:m.quiet});render('last');return}
 if(action==='sample'){
  if(pending.length)return toast('请先处理已选附件')
  tryPath(true)
  const row=syllabus(course()).find(r=>r.num===m.wanted)
  if(row)return stageLesson(row.i,0,m.quiet)
  add('这份示例讲义有三章。想从哪里开始？',{menuFlow:true,quiet:m.quiet})
  render('last');return
 }
 if(!f)return
 if(action==='next')return stageLesson(f.i,f.j+1,f.silent)
 if(action==='another')return stageLesson(i,0,f.silent)
 if(action==='test'){
  if(m.q&&m.pick==null)return focusQuestion(index)
  const q=newFor(f)
  if(!q)return toast('本章暂无未做的新题。')
  add('用刚才的思路试一题。',{...q,flow:{...f,j:f.total-1,silent:false},round:uid(),issued:Date.now(),step:1,source:syllabus(course())[f.i].title});render('last')
 }
}
function flowBar(m,index){
 if(index!==msgs().length-1)return ''
 const b=(label,a,i=0)=>'<button class="chip" onclick="outlineClick('+index+',\''+a+'\','+i+')">'+esc(label)+'</button>'
 if(m.resumeFlow!=null){
  const original=msgs()[m.resumeFlow]
  if(original?.flow&&original.flow.j+1<original.flow.total)return '<div class="chips"><button class="chip" onclick="outlineClick('+m.resumeFlow+',\'next\')">接着讲</button></div>'
 }
 if(m.chooseFlow)return '<div class="chips">'+m.chooseFlow.map(i=>db.list[i]?b(db.list[i].name,'course',i):'').join('')+'</div>'
 if(m.missingFlow)return '<div class="chips">'+(m.sample?b('看概率论示例','sample'):'')+'<button class="chip" onclick="openEditor()">添加学科</button></div>'
 if(m.menuFlow)return '<div class="chips">'+syllabus(course()).map(r=>b(r.title,'chapter',r.i)).join('')+'</div>'
 const f=m.flow
 if(!f||m.q&&m.pick==null||m.q&&!m.ended&&nextMode(m)&&newFor(f))return ''
 const items=[]
 if(f.j+1<f.total){
  const p=segments(course(),f.i)[f.j+1]
  if(p)items.push(b(p.example?'看例题':course().builtin?'继续 · '+p.tag:'接着讲','next'))
 }
 if(!m.q&&!f.silent&&newFor(f))items.push(b('试一题','test'))
 const next=syllabus(course())[f.i+1]
 if(f.j+1>=f.total&&next&&(!m.q||m.ended||m.shortResult?.ok&&!m.rootSkill))items.push(b('下一章 · '+next.name,'another',next.i))
 const missing=!items.length&&!m.q&&!f.silent&&!newFor(f)
 return (items.length?'<div class="chips">'+items.join('')+'</div>':'')+(missing?'<small>已到本章末尾，暂无可判分的新题。</small>':'')
}
function routeStudy(t){
 const req=learnRequest(t),m=currentFlow(),f=m?.flow
 const x=t.replace(/[。，！?？!\s]/g,'')
 const clear=()=>{$('text').value='';$('text').style.height=''}
 if(!req&&f&&model==='local'){
  if(m.rootSkill&&nextMode(m)&&/^(继续|继续吧|接着讲|往下讲)$/.test(x)){
   clear();practiceNext(msgs().indexOf(m),'retry');return true
  }
  const test=/^(?:来|给我|出|做|考|我想做|试)(?:道|一|我|个|一道|一下|一小)?(?:题|题吧|练习|练习题|试|我)?$/.test(x)||/^(考考我|我来试试)$/.test(x)
  const example=/举.*例|例题|例子/.test(x)&&x.length<15
  const next=/^(继续|继续吧|接着|接着讲|继续讲|往下讲|然后呢|下一段|下一步|下一章|接着说|接下来呢|先不做题|跳过这题)$/.test(x)
  if(!test&&!example&&!next){
   if(/^(先别出题|暂时不做题|先不出题|只讲解|先不练了|只想听讲)$/.test(x)){
    clear();if(m.q&&m.pick==null){m.pick=-1;m.skipped=true;m.ended=true}
    add(t,{mine:true});add('好，接下来只讲内容。',{flow:{...f,silent:true}});render('last');return true
   }
   if(!course().builtin&&!m.q&&/为什么|怎么理解|什么意思|没懂|不理解|没听懂|[?？]/.test(t)){
    const parts=segments(course(),f.i)
    const p=parts.find(s=>s.example&&s!==parts[f.j])||parts[f.j]
    if(p){
     clear();add(t,{mine:true})
     const cited=p.refs.filter(v=>v.text.length>3)
     const terms=t.match(/[\u3400-\u9fff]{2,}/g)||[]
     const hit=parts.flatMap(g=>g.refs).find(v=>terms.some(w=>[...w].some((_,i)=>w.slice(i,i+3).length===3&&v.text.includes(w.slice(i,i+3)))))
     const refs=hit?[hit]:cited
     add((hit?'这章提到的原句是':p.example?'可以对照这道例题':'本地讲义能提供的线索有限，先对照原文')+'。\n\n'+refs.map(r=>r.text).join('\n\n'),{refs,resumeFlow:msgs().indexOf(m),source:'本章原文'})
     render('last');return true
    }
   }
   return false
  }
  clear()
  if(test){
   if(m.q&&m.pick==null)return focusQuestion(msgs().indexOf(m)),true
   if(!newFor(f)){add(t,{mine:true});add('本章没有更多可判分的新题。',{resumeFlow:msgs().indexOf(m)});render('last');return true}
   outlineClick(msgs().indexOf(m),'test');return true
  }
  if(m.q&&m.pick==null){
   if(!/^(跳过这题|先不做题|下一章)$/.test(x)){
    if(example&&quizData(m)?.hint){
     m.hint=true;const i=msgs().indexOf(m)
     add(t,{mine:true});add(quizData(m).hint,{resumeQuiz:i,source:'提示'});render('last')
    }else{focusQuestion(msgs().indexOf(m));toast('这道题还在，想跳过可以点“先停在这里”。')}
    return true
   }
   m.pick=-1;m.skipped=true;m.ended=true
  }
  add(t,{mine:true})
  const parts=segments(course(),f.i)
  const j=example?parts.findIndex((g,k)=>k>f.j&&(g.example||course().builtin)):f.j+1
  if(j>=0&&parts[j]&&x!=='下一章')stageLesson(f.i,j,f.silent)
  else if(example){add('本章没有更多例题了。',{flow:f});render('last')}
  else if(syllabus(course())[f.i+1])stageLesson(f.i+1,0,f.silent)
  else{add('本章已经讲完了。',{menuFlow:true,quiet:f.silent});render('last')}
  return true
 }
 if(!req)return false
 if(req.at!=null&&req.at!==db.idx)swap(req.at)
 if(model!=='local'&&!req.choices&&(!req.menu||model!=='ds')){if(req.i!=null)course().unit=req.i;return false}
 clear();add(t,{mine:true})
 if(req.choices)add('有多门课程符合，想学哪一门？',{chooseFlow:req.choices})
 else if(req.missing)add('当前还没找到这门课的资料。',{missingFlow:true,sample:req.missing.includes('概率'),wanted:req.num,quiet:req.silent})
 else if(!syllabus(course()).length)add('这门课还没有可读的章节。',{missingFlow:true})
 else if(req.menu)add(req.missingChapter?'没找到对应章节。你想复习哪一章？':'想从哪一章开始？',{menuFlow:true,quiet:req.silent})
 else{stageLesson(req.i,0,req.silent);return true}
 render('last');return true
}
function chapterContext(c,t){
 const req=learnRequest(t)
 if(req?.missing||req?.missingChapter)return {missing:true,listen_only:/别.*题|不.*题|只讲/.test(t)}
 const prev=c.threads[0].msgs.slice(0,-1).findLast(m=>!m.mine&&!m.notice)
 const f=prev?.flow||prev?.cloudFlow
 const i=req?.i??f?.i
 if(i==null)return null
 const row=syllabus(c)[i]
 if(!row)return null
 const go=/^(?:继续|接着讲|下一段|然后呢|往下讲)[。？！!?]?$/.test(t)
 const pos=req?0:Math.min((f?.j||0)+Number(go),Math.max(0,segments(c,i).length-1))
 const quiet=/别.{0,4}题|不.{0,4}题|只讲|先听/.test(t)?true:/出题|考考我|试一题|来道题/.test(t)?false:req?.silent??f?.silent??false
 return {index:i,chapter:row.title,outline:segments(c,i).slice(0,8).map(g=>g.text.slice(0,280)),listen_only:quiet,position:pos,current:segments(c,i)[pos]?.text.slice(0,480)}
}


