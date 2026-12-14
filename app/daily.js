function localDate(now=Date.now()){
 const d=new Date(now)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function todayPlan(c,now=Date.now()){
 const date=localDate(now),days=c.exam?Math.round((Date.parse(c.exam)-Date.parse(date))/dayMs):null
 const total=c.min||20,done=c.progress?.date===date?c.progress.items:[],tasks=[]
 const spent=done.reduce((a,x)=>a+x.minutes,0),available=Math.max(0,total-spent)
 const urgent=days!=null&&days>=0&&days<=3
 const stretch=c.target>=90
 const trial=stretch?9:c.target>=75?7:6,study=urgent?4:8
 const addTask=(id,title,type,ref,reason,cost,rank)=>{
  if(!done.some(v=>v.id===id)&&!tasks.some(v=>v.id===id))tasks.push({id,title,type,ref,reason,cost,rank})
 }
 const records=trails(c,now)
 for(const s of records){
  if(s.rank>1)continue
  addTask('r'+s.k,s.name,'review',s.k,s.rank===0?'间隔复测到期':'上次有困难，需再练',trial,s.rank)
 }
 const plan=c.builtin?null:coursePath(c)
 const units=c.builtin?names.map((name,i)=>({i,name,passed:records.some(s=>s.k===(i?'M':'C')&&s.stage>0),questions:[1]})):plan.order
 let demand=0,blocked=0
 for(const r of units){
  if(r.read||r.passed||r.ch&&!r.ch.parts.length)continue
  const i=r.i,hasTest=r.questions.length>0
  const reviewed=records.some(s=>s.k===(c.builtin?(i?'M':'C'):'S'+i)&&s.rank<=1)
  demand+=study+(hasTest?trial:0)
  if(r.block!=null&&!urgent){blocked++;continue}
  if(reviewed)continue
  addTask('l'+i,r.name,'read',i,urgent?'考前速览重点':r.deps?.length?'衔接先修内容':'理解概念',study,urgent?4:2)
  if(hasTest)addTask('q'+i,r.name,'quiz',i,stretch?'解题并验算':'独立作答',trial,urgent?2:2)
 }
 if(stretch){
  for(const r of units){
   if(r.passed&&r.questions.length&&(!r.ch||r.questions.some(q=>!c.events.some(e=>e.q==='src-'+q.ref))))
    addTask('x'+r.i,r.name,'quiz',r.i,'高分巩固',trial,3)
  }
 }
 let left=available
 const todo=[]
 for(const task of tasks.sort((a,b)=>a.rank-b.rank)){
  if(left<2||todo.length>=5)break
  const minutes=Math.min(left,task.cost)
  todo.push({...task,minutes});left-=minutes
 }
 const mode=days==null?'日常学习':days<0?'考试日期已过':days===0?'考试当天':days<=3?'考前冲刺':'距考试 '+days+' 天'
 const remainingStudy=tasks.reduce((sum,t)=>sum+t.cost,0)+(!urgent&&plan?units.filter(r=>r.block!=null&&!r.read&&!r.passed&&!records.some(s=>s.k==='S'+r.i&&s.rank<=1)).reduce((sum,r)=>sum+study+(r.questions.length?trial:0),0):0)
 return {remainingStudy,date,days,mode,done,todo:c.planStart>date?[]:todo,spent,total,available,blocked,tight:days!=null&&days>=0&&demand>available+Math.max(0,days-1)*total}
}
const taskVerb={read:'读讲解',quiz:'自测',review:'复练'}
function dailyCard(i,c=course()){
 const p=todayPlan(c),goal=c.target?'目标 '+c.target+' 分':'未设目标'
 const entry=(task,done)=>'<div class="dayItem"><span class="dayIcon">'+icon(done?'check':task.type==='read'?'book':task.type==='review'?'clock':'edit')+'</span><div><b>'+esc(task.title)+'</b><small>'+esc(done?task.label:task.reason)+' · <span style="white-space:nowrap">'+task.minutes+' 分钟</span></small></div>'+(done?'<small>已完成</small>':'<button class="chip" onclick="startDaily(\''+task.id+'\')">'+taskVerb[task.type]+'</button>')+'</div>'
 return '<section class="daily"><div class="dayHead"><small>'+esc(c.name)+' · '+p.date.slice(5)+'</small><button onclick="editDaily(this)">调整计划</button></div>'+
 '<div class="dayHero"><b>'+p.mode+'</b><span>'+goal+'　·　每天 '+p.total+' 分钟</span><progress value="'+Math.min(p.spent,p.total)+'" max="'+p.total+'"></progress><small>已完成 '+p.done.length+' 项　·　按计划折算 '+p.spent+' 分钟</small></div>'+
 '<form hidden class="dayForm" onsubmit="saveDaily(this);return false"><label>考试日期（可选）<input name="exam" type="date" value="'+esc(c.exam||'')+'"></label><label>目标分数（百分制，可选）<input name="score" type="number" min="1" max="100" placeholder="例如 90" value="'+(c.target||'')+'"></label><label>每天可用时间（分钟）<input name="mins" type="number" min="5" max="240" value="'+p.total+'" required></label><button class="primary">保存并重排</button></form>'+
 (p.tight?'<p>按当前节奏，考前可能无法覆盖全部章节。优先完成复测和错题。</p>':'')+
 p.todo.map(t=>entry(t,false)).join('')+
 (!p.todo.length?'<p>'+(c.planStart>p.date?'计划从 '+esc(c.planStart)+' 开始，可在学习日历调整。':p.available<2?'今天的时间已用完，明天再继续。':p.blocked?'先完成前置章节，再解锁后续任务。':!c.builtin&&!chapters(c).length?'请先添加可读讲义。':'今天暂无其他任务。')+'</p>':'')+
 (p.done.length?'<details><summary>已完成 · '+p.done.length+'</summary>'+p.done.map(t=>entry(t,true)).join('')+'</details>':'')+
 '<small>阅读需自行确认，答题自动记录。完成任务不代表掌握。</small></section>'
}
function showDaily(i=db.idx){
 if(busy)return
 if(view!==0||db.idx!==i)swap(i)
 if(!msgs().at(-1)?.daily)add('## 今日计划',{daily:true,noDetail:true,source:'本地规划'})
 render('last')
}
function editDaily(b){
 const f=b.closest('.daily').querySelector('form')
 f.hidden=!f.hidden
 if(!f.hidden)f.scrollIntoView({block:'nearest'})
}
function saveDaily(f){
 if(busy||!f.reportValidity())return
 const c=course()
 if(!f.elements.exam.value)delete c.examDetail;c.exam=f.elements.exam.value;c.min=+f.elements.mins.value;c.target=+f.elements.score.value||null
 render(false);toast('已更新本课的学习计划')
}
function finishDaily(task,label){
 const c=course(),date=localDate()
 if(!task||task.day!==date)return
 if(c.progress?.date!==date)c.progress={date,items:[]}
 const remaining=Math.max(0,(c.min||20)-c.progress.items.reduce((sum,t)=>sum+t.minutes,0))
 if(remaining&&!c.progress.items.some(x=>x.id===task.id))c.progress.items.push({...task,minutes:Math.min(remaining,task.minutes),label})
}
function readDone(i){
 const t=msgs()[i]?.dayTask
 if(!t||busy)return
 if(t.day!==localDate())return toast('日期已变化，请重新打开今日计划')
 finishDaily(t,'已读')
 if(!course().builtin&&!coursePath(course()).rows[t.ref]?.questions.length){
  const c=course(),id=chapters(c)[t.ref]?.id
  c.pathRead??=[];if(id&&!c.pathRead.includes(id))c.pathRead.push(id)
 }
 showDaily()
}
function dailyAction(m,i){
 if(!m.dayTask)return ''
 if(m.dayTask.type==='read'&&!course().progress?.items.some(v=>v.id===m.dayTask.id&&v.day===m.dayTask.day))return m.moreAt?'':sameUnitCheck(m)?'<div class="chips"><button class="chip" onclick="readThenTry('+i+')">读完了，试一题</button><button class="more" onclick="readDone('+i+')">已读，回计划</button></div>':'<button class="chip" onclick="readDone('+i+')">已读，返回计划</button>'
 return m.pick!=null||m.dayTask.type==='read'?'<button class="chip" onclick="showDaily()">返回今日计划</button>':''
}
function startDaily(id){
 if(busy)return
 const c=course(),p=todayPlan(c),task=p.todo.find(t=>t.id===id)
 if(!task){render(false);return toast('计划已更新')}
 task.day=p.date
 const existing=msgs().findLastIndex(v=>v.dayTask?.id===id&&v.pick==null&&(v.q||v.dayTask.type==='read'))
 if(existing>=0){
  msgs()[existing].dayTask=task;render(false)
  $('feed').children[existing]?.scrollIntoView({block:'start'});return
 }
 const before=msgs().length
 if(task.type==='read'){
  if(c.builtin)add(lessons[task.ref],{lab:task.ref,u:task.ref,source:'今日阅读'})
  else readPath(task.ref)
 }else if(task.type==='review'){
  const s=trails(c).find(s=>s.k===task.ref)
  if(!s)return
  const found=c.threads.find(t=>(stateOf(c).enabled||t===thread())&&t.msgs.some(v=>v.adaptive===task.ref&&v.pick==null))
  if(found){
   const pos=found.msgs.findIndex(v=>v.adaptive===task.ref&&v.pick==null)
   found.msgs[pos].dayTask=task
   if(found!==thread())resume(db.idx,c.threads.indexOf(found))
   render(false);focusQuestion(pos);return
  }
  drill(c,s)
 }else if(c.builtin){
  const k=task.ref?'m':'c'
  const index=msgs().findIndex(m=>m.q===k&&m.pick==null)
  if(index>=0){msgs()[index].dayTask=task;render(false);focusQuestion(index);return}
  if(c.events.some(e=>e.q===k))newPractice(task.ref)
  else add('先独立试试。',{q:k,u:task.ref})
 }else pathQuiz(task.ref)
 let m=msgs().at(-1)
 if(msgs().length===before||m.resumeId){
  const j=msgs().findLastIndex(v=>v.pick==null&&v.q&&(task.type==='review'?v.adaptive===task.ref:v.u===task.ref))
  if(j>=0){msgs()[j].dayTask=task;render(false);focusQuestion(j)}
  return
 }
 if(task.type==='read'||m.q)m.dayTask=task
 render('last')
}
function answer(i,j){
 const m=msgs()[i]
 if(!m||busy||m.pick!=null||!Number.isInteger(j)||j<0||j>3)return
 if(m.dayTask)finishDaily(m.dayTask,'已作答')
 scoreAnswer(i,j)
}
function dailySummary(c){
 const p=todayPlan(c)
 return {date:p.date,start:c.planStart||null,days_left:p.days,target:c.target||null,minutes_left:p.available,tasks:p.todo.map(t=>({topic:t.title,action:taskVerb[t.type],minutes:t.minutes}))}
}

