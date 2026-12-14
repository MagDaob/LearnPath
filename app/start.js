// The starting point is computed from course state, even with no message.
function startingPoint(){
 const c=course(),p=todayPlan(c),task=p.todo[0]
 const plan='<button class="more" onclick="showDaily()">今日计划</button>'
 const r=unfinished(c)
 if(r)return '<div class="starter"><small>'+esc(c.name)+' · '+(r.question?'有一道题还没答':'上次读到这里')+'</small><button class="chip" onclick="resumeLearning()">继续 · '+esc(r.title)+' →</button>'+plan+'</div>'
 if(!task){
  if(!c.builtin&&!chapters(c).length)return '<button class="chip" onclick="openEditor(db.idx)">添加课程资料</button>'
  return plan
 }
 return '<div class="starter"><small>'+esc(c.name)+' · '+esc(task.reason)+' · '+task.minutes+' 分钟</small><button class="chip" onclick="beginSuggested()">'+esc(taskVerb[task.type]+' · '+task.title)+' →</button>'+plan+'</div>'
}
function beginSuggested(){
 if(busy)return
 const task=todayPlan(course()).todo[0]
 if(!task)return showDaily()
 startDaily(task.id)
}
// Local fallback: separate open planning questions from named topics and content questions.
function planningIntent(t,c){
 const s=t.normalize('NFKC').replace(/\s/g,'')
 if(/不要|不用|取消|关闭|不想|不需要|昨天|明天|下周|为什么|是什么|什么是|什么意思|怎么做|学过|学了|学完|做过|错题|考试日期|学习报告|学习日历|出题|讲解/.test(s)||chapterPattern.test(s))return false
 if(syllabus(c).some(r=>r.name.length>1&&s.includes(r.name))||topicOf(s))return false
 if(/今日计划|今天的?计划|每日计划|学习计划|备考计划|今日任务|今天的?任务/.test(s))return true
 const learning=/学|复习|预习|温习|练|读/.test(s)
 const choice=/什么|啥|哪些|哪[门章节一块个部分]|从哪|如何安排|怎么安排|不知道|没头绪|推荐|规划|安排/.test(s)
 const now=/今天|今日|现在|接下来|接着|先|本次|这会|接下去/.test(s)
 return choice&&(learning&&(now||/安排|从哪|推荐|规划/.test(s))||now&&/任务|安排|计划/.test(s))
}
function startPlan(t){
 $('text').value='';$('text').style.height=''
 add(t,{mine:true});showDaily()
}

