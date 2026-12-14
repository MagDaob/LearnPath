// Timing is local. Charge only the previously active course, never time spent on the shelf.
let timerOwner=null,lastClock=0,lastInput=0,clockDirty=false
function clockStep(now,active,interaction=false){
 if(timerOwner&&lastInput>0&&lastClock>0&&now>lastClock&&now-lastClock<=15000){
  const amount=Math.max(0,Math.min(now,lastInput+90000)-lastClock)
  if(amount){
   const last=timerOwner.threads?.[0]?.msgs?.at(-1)
   if(last?.round&&last.pick==null&&!last.ended)last.activeMs=(last.activeMs||0)+amount
   timerOwner.studyMs=(timerOwner.studyMs||0)+amount;clockDirty=true}
 }
 if(interaction&&active)lastInput=now
 if(!active||timerOwner!==active&&!interaction)lastInput=0
 timerOwner=active;lastClock=now
}
function watchClock(interaction=false,flush=false){
 const c=course()
 const active=!view&&!document.hidden&&document.hasFocus()&&!busy&&msgs().some(m=>!m.mine&&!m.error)
 clockStep(Date.now(),active?c:null,interaction&&active)
 if(flush&&clockDirty){save();clockDirty=false}
}
function startClock(){
 for(const e of ['pointerdown','keydown','wheel','touchmove','input'])document.addEventListener(e,()=>watchClock(true),{passive:true,capture:true})
 document.addEventListener('visibilitychange',()=>watchClock(false,true))
 window.addEventListener('blur',()=>{clockStep(Date.now(),null);save()})
 window.addEventListener('pagehide',()=>{clockStep(Date.now(),null);save()})
 setInterval(()=>watchClock(),5000)
 setInterval(()=>{if(clockDirty){save();clockDirty=false}},30000)
}
function duration(ms){
 const m=Math.floor((ms||0)/60000)
 return !m?(ms>0?'不足 1 分钟':'0 分钟'):m<60?m+' 分钟':Math.floor(m/60)+' 小时'+(m%60?' '+m%60+' 分钟':'')
}
function firstAttempts(c,events=c.events){
 const seen=new Set(),samples=[]
 for(const e of events){
  if(!e.q||e.kind||e.check||e.applied||e.probe||e.diagnosis||seen.has(e.q))continue
  seen.add(e.q)
  if(!e.independent||e.assisted||typeof e.ok!=='boolean')continue
  samples.push(e)
 }
 return samples
}
function estimate(c){
 const samples=firstAttempts(c),units=new Map()
 for(const e of samples.slice(-30)){
  const k=e.u??0
  if(!units.has(k))units.set(k,[])
  units.get(k).push(Number(e.ok))
 }
 const n=Math.min(30,samples.length),hits=samples.slice(-30).filter(e=>e.ok).length
 const score=n<3?null:Math.round(100*[...units.values()].reduce((s,a)=>s+(1+a.reduce((p,v)=>p+v,0))/(a.length+2),0)/units.size)
 const [tone,label]=score==null?['neutral',n?'评估中':'待评估']:score>=80?['jade','稳定']:score>=60?['blue','进阶']:['gold','巩固中']
 return {score,n,hits,tone,label,topics:units.size}
}
function badge(c){
 const e=estimate(c)
 return '<span class="level '+e.tone+'">'+(e.score==null?e.label:e.label+' '+e.score+'%')+'</span>'
}
function explainEstimate(c){
 const e=estimate(c)
 return '<details class="estimate"><summary>掌握估计依据　'+badge(c)+'</summary><p>'+e.n+' 道有效首答，答对 '+e.hits+' 道。'+(e.n<3?'至少需要 3 道不同题的独立首答。':'覆盖 '+e.topics+' 个已测单元。')+'</p><p>讲义自测以文件给出的答案为准。最近 30 道不同题的独立首答按单元分组。每组用（答对数＋1）÷（题数＋2），再对已测单元取平均。提示、重复、诊断追问、云端未核验题和自评题均不计入。</p><p>仅估计已测内容的答题表现。低于 60% 为巩固中，60% 起为进阶，80% 起为稳定。样本少时仍需复测。</p></details>'
}
function subjectMark(c,i){
 const types=[
 ['电子|电路|电工','M3 7h6v10h6V7h6M6 4v16M18 4v16','green'],
 ['量子','M3 12c3-14 6-14 9 0s6 14 9 0M3 12h18','gold'],
 ['光学|物理','M3 12h18M12 2Q4 12 12 22Q20 12 12 2M3 6h8l10 11M3 18h8L21 7','violet'],
 ['数学|概率|代数|统计','M4 15h2l3 5 4-16h8M14 11l6 7m0-7-6 7','blue'],
 ['编程|语言|计算机','M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16','gold']]
 const k=types.find(t=>new RegExp(t[0]).test(c.name))||['',paths.book,['green','blue','violet','gold'][i%4]]
 return '<span class="subicon '+k[2]+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+k[1]+'"/></svg></span>'
}
function brief(c){
 const sections=c.builtin?names:chapters(c).map(ch=>ch.title.replace(/^第[零一二三四五六七八九十\d]+(?:单元|章|节|讲)\s*/,'').trim()).filter(Boolean)
 const preview=sections.slice(0,3)
 if(preview.join(' · ').length>16&&preview.length===3)preview.splice(2,1,'等')
 return preview.join(' · ').replace(' · 等','等')||c.notes||'等待补充学习资料'
}
function subjectRow(c,i){
 const last=c.bookmark&&located(c,c.bookmark.id),due=trails(c).some(s=>s.rank===0)
 const where=last?.ch.title||((c.builtin&&c.events.length)?names[c.events.at(-1).u]:'')
 const hint=due?'复测已到期':where?'上次 · '+where:(c.events.length?'已练 '+c.events.length+' 次':c.materials.length?c.materials.length+' 份资料':'尚未开始')
 return '<article class="subjectrow" data-course="'+i+'"><button class="subjectopen" onclick="swap('+i+')">'+subjectMark(c,i)+'<span class="subtext"><span class="subname">'+esc(c.name)+'</span><span class="subdesc">'+esc(brief(c))+'</span></span></button>'+
 '<button class="subjectgrade" title="查看掌握度和学习画像" aria-label="'+esc(c.name)+' 掌握度，查看依据" onclick="openGrade('+i+')">'+badge(c)+'</button>'+
 '<div class="submeta"><span>'+icon('clock')+duration(c.studyMs)+'</span><span class="location '+(due?'due':'')+'">'+esc(hint)+'</span><button class="detailsBtn" aria-label="'+esc(c.name)+' 课程详情" aria-expanded="false" onclick="expandCourse(this,'+i+')">•••</button></div>'+
 '<div hidden class="subdetails"></div></article>'
}
function openGrade(i){if(busy)return;clearEdit();fromShelf=true;db.idx=i;view=2;render('top');$('screen').scrollTop=0;const d=document.querySelector('details.estimate');if(d)d.open=true}
function expandCourse(btn,i){
 const el=btn.closest('.subjectrow').querySelector('.subdetails'),c=db.list[i]
 el.hidden=!el.hidden;btn.setAttribute('aria-expanded',String(!el.hidden))
 if(el.hidden)return
 el.innerHTML='<p>'+esc(c.feedback||brief(c))+'</p>'+explainEstimate(c)+'<div class="chips"><button class="chip" onclick="swap('+i+')">进入课堂</button><button class="chip" onclick="openMini('+i+')">练一练</button><button class="chip" onclick="showDaily('+i+')">今日计划</button><button class="chip" onclick="openGrade('+i+')">学习画像</button>'+
 (!c.builtin&&chapters(c).length?'<button class="chip" onclick="showPath('+i+')">学习路径</button>':'')+(c.builtin?'':'<button class="chip" onclick="openEditor('+i+')">补充资料</button>')+(sourceQuiz(c).length?'<button class="chip" onclick="practiceFrom('+i+')">讲义自测</button>':'')+
 c.materials.map((v,j)=>v.id?'<button class="chip" onclick="downloadFile('+i+','+j+')">'+esc(v.name)+'</button>':'').join('')+'</div>'
}
function shelf(){
 let list=db.list.map((c,i)=>({c,i}))
 $('feed').innerHTML='<div class="shelfintro"><b>'+list.length+' 门学科</b><small>累计学习 '+duration(list.reduce((n,v)=>n+(v.c.studyMs||0),0))+'</small></div>'+
 '<div class="shelflist">'+list.map(({c,i})=>subjectRow(c,i)).join('')+'</div><details class="shelfhelp"><summary>学习时长和掌握度如何计算？</summary><p>从本版开始计时。只记录有学习内容的前台对话，切换页面、窗口失焦或 90 秒无操作即暂停，旧版时长不推算。</p><p>至少 3 道独立首答后显示估计值。点击彩色标记可看样本数量和估计依据。没有客观题的学科可补充带答案的选择题。</p></details>'
}
function openEditor(i=-1){
 if(busy)return
 supplementId=null;view=4;render('top')
 if(i>=0)supplement(i)
 $('heading').textContent=i<0?'添加学科':'补充资料'
 $('screen').scrollTop=0
}
function initShelf(){
 const addButton=document.createElement('button')
 addButton.id='addCourse';addButton.className='primary';addButton.title='添加学科';addButton.setAttribute('aria-label','添加学科')
 addButton.innerHTML=icon('plus');addButton.onclick=()=>openEditor()
 const back=document.createElement('button')
 back.id='backShelf';back.title='返回我的学科';back.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
 back.onclick=()=>page(1)
 $('heading').before(back);$('fresh').after(addButton)
 startClock()
}
function headerState(){
 $('addCourse').hidden=view!==1
 $('backShelf').hidden=view!==4&&!(view===2&&fromShelf)
 $('feed').classList.toggle('shelf',view===1)
 $('mode').hidden=!!view
 if(view!==2)fromShelf=false
}
let fromShelf=false
// Require an explicit answer supplied with a four-option item. Do not infer a key from prose.
const quizCache=new WeakMap()
function sourceQuiz(c){
 if(c.builtin)return []
 const sections=chapters(c),cached=quizCache.get(c)
 if(cached?.sections===sections)return cached.list
 const list=[],seen=new Set()
 for(const [u,ch] of chapters(c).entries()){
  let lines=ch.parts.map(p=>p.text)
  for(let j=0;j+5<lines.length;j++){
   const start=lines[j].match(/^(?:第?\d+[.、．)]|(?:自测|例题|练习|单选题|题目)\s*\d*\s*[：:、.．]?)\s*(.+)$/)
   const opts=lines.slice(j+1,j+5).map((s,k)=>s.match(new RegExp('^'+ 'ABCD'[k]+'[.、．:：)）\\s]+(.+)$'))?.[1]?.trim())
   const key=lines[j+5].match(/^(?:参考|正确)?答案\s*[:：]?\s*([A-D])\s*[。.]?$/)
   if(!start||!key||!opts.every(Boolean)||new Set(opts).size!==4||seen.has(start[1]))continue
   seen.add(start[1]);list.push({body:start[1],options:opts,key:'ABCD'.indexOf(key[1]),why:'依据 '+ch.name+' · '+ch.title+'，讲义答案为 '+key[1]+'。'+(/^解析[：:]/.test(lines[j+6]||'')?' '+lines[j+6] :''),u,ref:ch.parts[j].id})
  }
 }
 quizCache.set(c,{sections,list});return list
}
function nextSource(c){
 const list=sourceQuiz(c)
 if(!list.length)return false
 const unseen=list.find(v=>!c.events.some(e=>e.q==='src-'+v.ref))
 const q=unseen||list[(c.sourceCount||0)%list.length];c.sourceCount=(c.sourceCount||0)+1
 add(unseen?'按讲义作答。':'这道题已做过，重练不重复计分。',{generated:q,q:'src-'+q.ref,u:q.u,source:'讲义自测'})
 return true
}
function practiceFrom(i){swap(i);nextSource(course());render('last')}


