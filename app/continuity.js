// A pointer to existing work, never a new attempt or a grade.
function unfinished(c=course()){
 const visible=stateOf(c).enabled?c.threads:c.threads.slice(0,1)
 const date=localDate()
 for(const t of visible){
  const i=t.msgs.findLastIndex(v=>!v.mine&&(quizData(v)||v.flow||v.dayTask||v.lab!=null||v.readUnit!=null||v.essay))
  if(i<0)continue
  const m=t.msgs[i]
  if(m.ended||m.advanced||m.skipped||m.closed||m.pick!=null||m.essay)return null
  const question=!!quizData(m)
  const reading=m.dayTask?.type==='read'&&m.dayTask.day===date&&!(c.progress?.date===date&&c.progress.items.some(x=>x.id===m.dayTask.id))
  const flow=m.flow&&m.flow.j+1<m.flow.total
  if(!question&&!reading&&!flow)return null
  const title=m.dayTask?.title||syllabus(c)[m.flow?.i??m.u]?.name||'上次的内容'
  return {t,i,m,title,question}
 }
 return null
}
function resumeLearning(){
 if(busy)return
 const c=course(),r=unfinished(c)
 if(!r)return showDaily()
 if(r.t!==thread()){
  if(pending.length||$('text').value.trim()||editing!==-1)return toast('请先处理当前草稿或附件')
  resume(db.idx,c.threads.indexOf(r.t))
 }
 if(r.question){
  if(activeQuiz()!==r.i){
   add('继续刚才未答的题。',{resumeQuiz:r.i,notice:true})
   render(false)
  }
  focusQuestion(r.i)
 }else if(r.m.flow&&r.i!==msgs().length-1){
  add('接着上次的章节学习。',{resumeFlow:r.i,notice:true})
  render('last')
 }else $('feed').children[r.i]?.scrollIntoView({block:'start'})
}
function entryData(c){
 const r=unfinished(c)
 const {state,options}=teachingMoves()
 return {state,options,unfinished:r?{topic:r.title,kind:r.question?'question':'reading'}:null,actions:['daily_plan','resume_learning','chapter_list','short_practice']}
}
function showLearningEntry(result,c){
 const base={source:'AgentArts',trace:result.trace,noDetail:true}
 if(result.widget==='daily_plan'){add('## 今日计划',{...base,daily:true});return true}
 if(result.widget==='resume_learning'){
  const r=unfinished(c)
  if(r)add('上次停在「'+r.title+'」。',{...base,returnToStudy:true})
  else add('## 今日计划',{...base,daily:true})
  return true
 }
 if(result.widget==='chapter_list'){
  if(syllabus(c).length)add('从哪一章开始？',{...base,menuFlow:true})
  else add('这门课还没有可读的章节。',{...base,missingFlow:true})
  return true
 }
 return false
}
function readThenTry(i){
 const m=msgs()[i],task=m?.dayTask
 if(busy||task?.type!=='read')return
 if(task.day!==localDate())return showDaily()
 const q=todayPlan(course()).todo.find(x=>x.type==='quiz'&&x.ref===task.ref)
 if(!q)return readDone(i)
 finishDaily(task,'已读')
 startDaily(q.id)
}
function sameUnitCheck(m){
 const t=m.dayTask
 return !m.moreAt&&t?.day===localDate()&&todayPlan(course()).todo.some(x=>x.type==='quiz'&&x.ref===t.ref)
}

