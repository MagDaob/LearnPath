const calTypes={exam:'考试',work:'作业',review:'复习',note:'备注'}
let calDate='',calCourse='',calAll=true,calItems=[]
const dateShift=(key,n)=>new Date(Date.parse(key)+n*dayMs).toISOString().slice(0,10)
const dayGap=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/dayMs)
const shortDay=d=>Number(d.slice(5,7))+'月'+Number(d.slice(8))+'日'
const calCurrent=()=>db.list.find(c=>c.id===calCourse)||course()
function moveMonth(key,n){
 const d=new Date(key.slice(0,7)+'-01T00:00:00Z')
 d.setUTCMonth(d.getUTCMonth()+n)
 const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()
 d.setUTCDate(Math.min(last,Number(key.slice(-2))))
 return d.toISOString().slice(0,10)
}
function projection(c,today=localDate()){
 const anchor=c.planStart>today?c.planStart:today
 const p=todayPlan(c,Date.parse(anchor+'T12:00:00'))
 const minutes=p.remainingStudy,extra=Math.max(0,minutes-p.available)
 const days=minutes?Math.ceil(extra/p.total)+(p.available>0?1:0):0
 const start=dateShift(anchor,p.available?0:1)
 return {minutes,days,start,end:days?dateShift(start,days-1):'',total:p.total,available:p.available}
}
function calEvents(today){
 const out=[]
 for(const c of db.list){
  if(!calAll&&c!==calCurrent())continue
  for(const e of c.calendar||[])out.push({...e,c})
  if(c.exam)out.push({...c.examDetail,c,date:c.exam,kind:'exam',primary:true,title:c.examDetail?.title||'目标考试'})
  for(const s of trails(c))if(s.due)out.push({c,date:localDate(s.due),kind:'review',title:s.name,auto:true,skill:s.k})
 }
 return out.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''))
}
function selectDate(d,focus=false){
 if(!/^\d{4}-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d)))return
 calDate=d;calendarPage()
 if(focus){
  document.querySelector('#calGrid [aria-pressed=true]')?.focus({preventScroll:true})
  const screen=$('screen'),top=document.querySelector('.calAgenda').getBoundingClientRect().top
  screen.scrollTop+=Math.max(0,top+118-screen.getBoundingClientRect().bottom)
 }
}
function calEntry(e){
 const j=calItems.indexOf(e)
 return '<button class="calEntry '+e.kind+'" onclick="'+(e.auto?'openCalPlan('+db.list.indexOf(e.c)+')':'calEditor('+j+')')+'"><span class="calBadge">'+calTypes[e.kind]+'</span><span><b>'+esc(e.title)+'</b><small>'+esc(e.c.name)+(e.primary?' · 备考目标':e.auto?' · 自动复测':'')+(e.note?' · '+esc(e.note):'')+'</small></span><small>'+esc(e.time||'全天')+'</small>'+icon('right')+'</button>'
}
function openCalPlan(i){
 if(busy)return
 if((pending.length||$('text').value.trim())&&i!==db.idx&&!confirm('切换课程将清空当前草稿，继续吗？'))return
 if(i===db.idx){view=0;render(false)}
 showDaily(i)
}
function calendarPage(){
 const today=localDate(),c=calCurrent()
 calCourse=c.id;calDate ||= today
 const first=calDate.slice(0,7)+'-01',month=first.slice(0,7),offset=(new Date(first).getUTCDay()+6)%7
 const size=Math.ceil((offset+dayGap(moveMonth(first,1),first))/7)*7
 const p=projection(c,today),items=calItems=calEvents(today)
 const picked=items.filter(x=>x.date===calDate)
 const upcoming=items.filter(x=>x.date>=today&&x.date!==calDate).slice(0,5)
 const byDay=new Map()
 for(const e of items){if(!byDay.has(e.date))byDay.set(e.date,new Set());byDay.get(e.date).add(e.kind)}
 const grid=Array.from({length:size},(_,i)=>{
  const d=dateShift(first,i-offset),dots=[...(byDay.get(d)||[])],active=d===calDate
  const part=d>=p.start&&d<=p.end
  const style=[d.startsWith(month)?'':'muted',part?'during':'',d===p.start?'begin':'',d===p.end?'end':''].join(' ')
  return '<button class="'+style+'" data-date="'+d+'" aria-pressed="'+active+'" '+(d===today?'aria-current="date"':'')+' aria-label="'+d+(part?' 预计学习日':'')+' '+dots.map(k=>calTypes[k]).join(' ')+'" tabindex="'+(active?0:-1)+'" onclick="selectDate(this.dataset.date,true)"><span>'+Number(d.slice(-2))+'</span><em>'+dots.map(k=>'<i class="'+k+'"></i>').join('')+'</em></button>'
 }).join('')
 const examDiff=c.exam?dayGap(c.exam,today):null
 const examText=!c.exam?'标记考试':examDiff<0?'考试已过':examDiff===0?'今天考试':'距考试 '+examDiff+' 天'
 const rangeDay=d=>(d.slice(0,4)===today.slice(0,4)?'':d.slice(0,4)+'年')+shortDay(d)
 const spell=p.days?(p.days===1?rangeDay(p.start):rangeDay(p.start)+' – '+rangeDay(p.end))+'<span>预计 '+p.days+' 天</span>':'暂无待排内容'
 const planToday=calDate>=p.start&&calDate<=p.end
 $('feed').innerHTML='<section class="calendar"><div class="calBar"><button class="calMonth" onclick="jumpMonth()">'+month.slice(0,4)+'年 '+Number(month.slice(-2))+'月 '+icon('down')+'</button><button onclick="selectDate(localDate())" class="todayBtn">今天</button><button aria-label="上个月" onclick="selectDate(moveMonth(calDate,-1))">'+icon('back')+'</button><button aria-label="下个月" onclick="selectDate(moveMonth(calDate,1))">'+icon('right')+'</button></div>'+
 '<div class="calSummary"><div><button class="calChoose" onclick="pickCalCourse()"><span>'+esc(c.name)+'</span>'+icon('down')+'</button><button class="examJump" onclick="'+(c.exam?'selectDate(calCurrent().exam)':"calEditor(-1,true)")+'">'+examText+'</button></div><button class="calPeriod" onclick="selectDate(projection(calCurrent()).start)">'+spell+'</button><div class="calOptions"><button onclick="editPeriod()">'+icon('edit')+'每天 '+p.total+' 分钟 · 调整</button><button onclick="this.parentNode.nextElementSibling.hidden=!this.parentNode.nextElementSibling.hidden">估算依据</button></div><div hidden class="calHow">从首日可用的 '+p.available+' 分钟开始，按未完成的章节阅读、自测和当前复练估算，共约 '+p.minutes+' 分钟。假设每天学习，不含未来新增错题、休息日或尚未到期的复测。</div>'+(c.exam&&examDiff>=0&&p.end>=c.exam?'<small>预计会占用考试日或更晚，请调整计划。</small>':'')+'</div>'+
 '<div class="calWeek">'+'一二三四五六日'.split('').map(x=>'<span>'+x+'</span>').join('')+'</div><div id="calGrid">'+grid+'</div><div class="calKey">'+Object.entries(calTypes).map(([k,v])=>'<span><i class="'+k+'"></i>'+v+'</span>').join('')+'</div>'+
 '<div class="calAgenda"><div class="calBar"><b>'+shortDay(calDate)+(calDate===today?' · 今天':'')+'</b><button class="scope" onclick="calAll=!calAll;calendarPage()">'+(calAll?'全部学科':'当前学科')+icon('down')+'</button><button class="calAdd" id="calAdd" aria-label="添加日程" onclick="calEditor()">'+icon('plus')+'</button></div>'+
 picked.map(calEntry).join('')+
 (planToday||calDate===today?'<button class="calStudy" onclick="openCalPlan('+db.list.indexOf(c)+')">'+icon('book')+'<span>'+esc(c.name)+'<small>'+(planToday?'预计学习日 · ':'')+'打开今日计划</small></span>'+icon('right')+'</button>':'')+
 (!picked.length&&!planToday&&calDate!==today?'<button class="calEmpty" onclick="calEditor()">暂无安排，点此添加</button>':'')+
 (upcoming.length?'<h3>近期日程</h3>'+upcoming.map(e=>'<button class="calSoon" onclick="selectDate(\''+e.date+'\')"><i class="'+e.kind+'"></i><span>'+esc(e.title)+'</span><small>'+rangeDay(e.date)+'</small></button>').join(''):'')+'</div></section>'
 const gridBox=$('calGrid')
 let touch=null
 gridBox.ontouchstart=e=>{
  touch=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null
 }
 gridBox.ontouchcancel=()=>touch=null
 gridBox.ontouchend=e=>{
  if(!touch||!e.changedTouches.length)return
  const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y
  touch=null
  if(Math.abs(dx)<55||Math.abs(dx)<Math.abs(dy)*1.7)return
  if(e.cancelable)e.preventDefault()
  selectDate(moveMonth(calDate,dx<0?1:-1))
 }
 gridBox.onkeydown=e=>{
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key]
  if(step){e.preventDefault();selectDate(dateShift(calDate,step),true)}
 }
}
function popupCal(content){
 const d=document.createElement('dialog');d.className='calDialog'
 d.innerHTML=content;document.body.append(d);d.onclose=()=>d.remove();d.showModal()
 return d
}
function jumpMonth(){
 const d=popupCal('<form><b>跳转日期</b><input type="date" min="1000-01-01" max="9998-12-31" required value="'+calDate+'"><div><button type="button" onclick="this.closest(\'dialog\').close()">取消</button><button class="primary">前往</button></div></form>')
 d.querySelector('form').onsubmit=e=>{e.preventDefault();selectDate(d.querySelector('input').value);d.close()}
}
function calEditor(j=-1,exam=false){
 const e=calItems[j],c=e?.c||calCurrent(),kind=e?.kind||(exam?'exam':'work')
 const d=popupCal('<form><div><b>'+(e?'编辑日程':'添加日程')+'</b><button type="button" aria-label="关闭" onclick="this.closest(\'dialog\').close()">✕</button></div>'+
 '<div class="calKinds">'+Object.entries(calTypes).map(([k,v])=>'<button type="button" data-kind="'+k+'" aria-pressed="'+(kind===k)+'">'+v+'</button>').join('')+'</div>'+
 '<input autofocus aria-label="标题" name="titleText" maxlength="60" placeholder="填写日程名称" value="'+esc(e?.title||'')+'">'+
 '<label>学科<select name="subject">'+db.list.map((x,i)=>'<option value="'+i+'" '+(x===c?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label>'+
 '<label>日期<input type="date" name="date" min="1000-01-01" max="9998-12-31" required value="'+(e?.date||calDate)+'"></label><label>时间（可选）<input name="time" type="time" value="'+esc(e?.time||'')+'"></label>'+
 '<input name="memo" aria-label="备注" maxlength="160" placeholder="地点或备注（可选）" value="'+esc(e?.note||'')+'">'+
 '<label class="calBind"><input type="checkbox" name="bind" '+(e?.primary||exam||!e&&!c.exam?'checked':'')+'>设为备考目标，同步今日计划</label>'+
 '<div>'+(e?'<button type="button" class="danger">删除</button>':'<span></span>')+'<button class="primary">保存</button></div></form>')
 const f=d.querySelector('form'),v=f.elements
 let type=kind
 function update(){
  d.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===type))
  d.querySelector('.calBind').hidden=type!=='exam'
  v.titleText.placeholder=calTypes[type]+'名称'
 }
 update()
 d.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{type=b.dataset.kind;update()})
 function remove(){
  if(e?.primary){delete c.exam;delete c.examDetail}
  else if(e)c.calendar=(c.calendar||[]).filter(x=>x.id!==e.id)
 }
 if(e)d.querySelector('.danger').onclick=()=>{
  if(!confirm(e.primary?'删除此考试并取消该科的备考目标？':'删除这条日程？'))return
  remove();save();d.close();calendarPage()
 }
 f.onsubmit=ev=>{
  ev.preventDefault()
  const dest=db.list[+v.subject.value],primary=type==='exam'&&v.bind.checked
  const entry={id:e?.id||uid(),title:v.titleText.value.trim()||calTypes[type],kind:type,date:v.date.value,time:v.time.value,note:v.memo.value.trim()}
  if(primary&&dest.exam&&!(dest===c&&e?.primary)){
   if(!confirm('将原目标考试保留为普通日程，改用新日期备考？'))return
   ;(dest.calendar??=[]).push({...dest.examDetail,id:uid(),kind:'exam',date:dest.exam,title:dest.examDetail?.title||'考试'})
  }
  remove()
  if(primary){dest.exam=entry.date;dest.examDetail=entry}
  else (dest.calendar??=[]).push(entry)
  calDate=entry.date;calCourse=dest.id;save();d.close();selectDate(calDate,true);toast('已保存')
 }
}


function pickCalCourse(){
 const d=popupCal('<b>查看学习周期</b><div class="calList">'+db.list.map((c,i)=>'<button aria-pressed="'+(c===calCurrent())+'" data-id="'+i+'">'+icon('book')+'<span>'+esc(c.name)+'</span>'+(c===calCurrent()?icon('check'):'')+'</button>').join('')+'</div><button onclick="this.closest(\'dialog\').close()">取消</button>')
 for(const b of d.querySelectorAll('[data-id]'))b.onclick=()=>{
  calCourse=db.list[+b.dataset.id].id;d.close();calDate=projection(calCurrent()).start;calendarPage()
 }
}
function editPeriod(){
 const c=calCurrent(),today=localDate()
 const d=popupCal('<form><b>调整学习周期</b><label>开始日期<input type="date" name="start" min="'+today+'" max="9998-12-31" required value="'+(c.planStart>today?c.planStart:today)+'"></label><label>每天分钟数<input type="number" name="minutes" required min="5" max="240" value="'+(c.min||20)+'"></label><small>每天的时长与今日计划同步。开始日期前仍可自由学习。</small><output></output><div><button type="button">取消</button><button class="primary">保存</button></div></form>')
 const f=d.querySelector('form'),v=f.elements
 function preview(){
  if(!f.checkValidity())return
  const p=projection({...c,min:+v.minutes.value,planStart:v.start.value})
  f.querySelector('output').textContent=p.days?'预计 '+p.days+' 天 · '+p.end+' 完成'+(c.exam&&c.exam<=p.end?'，可能赶不上考试':''):'暂无待排内容'
 }
 f.querySelector('button').onclick=()=>d.close()
 f.oninput=preview;preview()
 f.onsubmit=e=>{
  e.preventDefault();c.planStart=v.start.value;c.min=+v.minutes.value
  calDate=c.planStart;save();d.close();calendarPage()
 }
}
