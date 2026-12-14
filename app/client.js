'use strict'
const [Q,L,R]=__DATA__, $=id=>document.getElementById(id),esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const paths={calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 17h2',logo:'M3 6l9 5 9-5M3 12l9 5 9-5M3 18l9 5 9-5M12 2v9',chat:'M5 4h14q2 0 2 3v9q0 3-3 3H9l-6 3V7q0-3 2-3M8 10h8m-8 4h5',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',user:'M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 21q0-7 9-7t9 7',clock:'M3 11a9 9 0 1 1 2 7M3 4v7h6M12 7v6l4 2',edit:'M11 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-6M10 15l1-5 8-8 3 3-8 8z',plus:'M12 4v16M4 12h16',send:'M12 20V4M5 11l7-7 7 7',star:'M11 3Q10 11 2 12q8 1 9 9 1-8 9-9-8-1-9-9M19 2v5m-2.5-2.5h5',play:'M6 4v16l13-8z',model:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const pages=['知序','我的学科','学习画像','历史对话','添加学科','学习日历'], local=!['http:','https:'].includes(location.protocol),key='lp.chat.08'
$('rail').innerHTML='<div class="logo" title="知序 LearnPath">'+icon('logo')+'</div>'+pages.slice(0,4).map((x,i)=>i===2?'<button id="calendarNav" title="学习日历" aria-label="学习日历" onclick="page(5)">'+icon('calendar')+'</button>':(i===3?'<div class="space"></div>':'')+'<button title="'+x+'" aria-label="'+x+'" onclick="page('+i+')">'+icon(['chat','book','user','clock'][i])+'</button>').join('')
const root=document.documentElement
const theme=document.createElement('button')
theme.id='theme'
theme.type='button'
theme.setAttribute('aria-label','夜间模式')
theme.innerHTML='<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 13.1A9 9 0 0 1 10.9 3 9.1 9.1 0 1 0 21 13.1Z"/></svg><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>'
$('rail').append(theme)
let transitionEnd
function applyTheme(dark,animate){
 if(animate){root.classList.add('switching');clearTimeout(transitionEnd);transitionEnd=setTimeout(()=>root.classList.remove('switching'),400)}
 root.classList.toggle('dark',dark)
 theme.title=dark?'切换到日间模式':'切换到夜间模式'
 theme.setAttribute('aria-pressed',String(dark))
 document.querySelector('meta[name=theme-color]').content=dark?'#161c1d':'#ffffff'
}
applyTheme(root.classList.contains('dark'),false)
theme.onpointerdown=e=>{if(e.pointerType==='mouse')e.preventDefault()}
theme.onclick=()=>{
 const dark=!root.classList.contains('dark')
 applyTheme(dark,true)
 try{localStorage.setItem('lp.theme',dark?'dark':'light')}catch{}
}
window.addEventListener('storage',e=>{if(e.key==='lp.theme')applyTheme(e.newValue==='dark',true)})
for(let [id,k] of Object.entries({plus:'plus',send:'send',fresh:'edit',models:'model',courses:'book'}))$(id).insertAdjacentHTML('afterbegin',icon(k))
const uid=()=>crypto.randomUUID(),when=t=>new Date(t).toLocaleString('zh-CN',{hour12:false})
const create=(name,builtin=false)=>({id:uid(),name,builtin,threads:[{id:uid(),msgs:[]}],unit:0,events:[],due:{},materials:[],notes:''})
let db,view=0,pending=[],busy=false,quote='',timers=[],toastTimer,model='local',drag=false
try{db=JSON.parse(localStorage.getItem(key))}catch{}
if(!db)try{db=JSON.parse(localStorage.getItem('lp.chat.07'))}catch{}
if(!db){try{let previous=JSON.parse(localStorage.getItem('lp.chat.06')||localStorage.getItem('lp.chat.05')||localStorage.getItem('lp.chat.04')||localStorage.getItem('lp.chat.03')||localStorage.getItem('lp.chat.02'));if(previous?.list?.length){db=previous;db.list.forEach(c=>c.materials.forEach(f=>f.legacy=true))}}catch{}}
if(!db)db={idx:0,list:[create('数字电子技术',true)]}
const course=()=>db.list[db.idx],thread=()=>course().threads[0],msgs=()=>thread().msgs
function toast(t){$('pop').textContent=t;$('pop').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('pop').hidden=true,4000)}
function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{toast('存储空间不足，当前变更只保留在此页。')}}
const names=['同步计数器','数据选择器']
const lessons=[
'## 第一单元 · 同步计数器\n先从最简单的问题开始。一盏灯每按一次开关就翻转一次，亮、灭、亮、灭。它只记得两种状态。把多位二进制数放在一起，就能记住更多状态。\n### 01　什么叫“模 8”？\n**模数指一个循环中不同状态的个数。** 从 0 开始，数到 7 已经有八个数了。再来一个时钟上升沿，回到 0。试着让下面的计数器走完一圈。',
'## 第二单元 · 数据选择器\n把四路数据想象成四个麦克风，同一时刻只有一个接入扬声器。**选择端决定听哪一路，数据端决定听到什么。**\n### 01　用两位地址选一路\n把 S₁ 当高位、S₀ 当低位。地址 00、01、10、11 分别选中 D₀、D₁、D₂、D₃。先试着改变地址，再切换选中通道的数据。']
const tails=['### 02　让电路在正确的时刻回到起点\n以 74LS161A 为例，假设清零无效、两个计数使能都有效。平时每个上升沿加 1。**同步装载**生效时，上升沿直接写入并行输入的值。\n\n要从 0 数到 7，你需要在 7 还保持在输出端时准备好装载信号。等出现 8 才准备，8 就会多占一个周期。','### 02　怎样决定数据端接什么？\n以 F = Σm(1, 2, 6, 7) 为例，按 ABC 从高位到低位编号。让 AB 负责选路，剩下 C。固定 AB=00，C 从 0 变为 1，对应编号 0、1。只有 1 在集合中，因此输出对为 01，D₀ 应接 C。\n\n**输出对 00、01、10、11 分别对应常量 0、原变量、反变量、常量 1。**']
const cards=[
[/装载|上升沿|时钟|清零|译码|优先/,'把上升沿看成拍照的瞬间。假设当前是 5，装载有效，输入端写着 2。边沿一到就得到 2，不会先走到 6。若装载无效且允许计数，才得到 6。74LS161A 的异步清零则不用等边沿。'],
[/状态|起点|二进制|模数|模\s*\d|计数|循环|为什么.*7|减一/,'用 3 个座位演示。座位从 0 编号，三个编号就是 0、1、2。从 4 开始编号就变成 4、5、6。只要不跨越最大值，末态 = 起点 + 状态数 − 1。假如起点是 3，共 5 个状态，最后就是 7。'],
[/反相|取反|输出对|反变量|¬|同相/,'把剩余变量按 0、1 两行写下来。输出若为 1、0，每行都与变量相反，所以接反变量。若输出为 1、1，变量怎样变都没有影响，直接接常量 1。'],
[/编号|最小项|集合|Σ/,'把 ABC 看成三位二进制，编号就是 4A+2B+C。比如 101 的编号是 5。在 Σm 中列出 5，表示这个输入下函数为 1，否则为 0。'],
[/选择|数据端|地址|变量|通道|麦克风/,'若地址 S₁S₀=10，就只看 D₂。让 D₂=1，其他三路随意变化都不会影响输出。如果把 A、C 当地址并固定为 10，ABC 只能是 100 或 110，剩余变量 B 决定究竟是哪一行。']]
const big=[['从 3 开始设计一个模 5 同步计数器。写出状态序列、译码条件和装载值，并解释原因。','3、4、5、6、7 共五个状态。译码 7，使装载端为低电平，并行输入设为 3。下个上升沿直接装入 3。'],['F = Σm(0, 2, 3, 6)，按 ABC 编号，选 AB 做地址。写出四个数据端并解释分组过程。','编号两两分组，输出对依次为 10、11、00、10，所以 D₀=¬C、D₁=1、D₂=0、D₃=¬C。']]
function rich(t){return esc(t).split('\n').map(x=>x.startsWith('## ')?'<h2>'+x.slice(3)+'</h2>':x.startsWith('### ')?'<h3>'+x.slice(4)+'</h3>':x.replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>')).join('\n').replace(/<\/h([23])>\n/g,'</h$1>')}
/*WIDGETS*/
function stop(){timers.forEach(clearInterval);timers=[]}
function tick(i,k){
 let m=msgs()[i];m.n=m.n||0
 if(m.lab){if(k===3){m.bits??=[1,0,1,1];m.bits[m.n]^=1}else m.n^=k===1?2:1}
 else if(k===2){let b=document.querySelector('[data-id="'+i+'"] button:nth-child(2)'),playing=b.innerText==='暂停';stop();document.querySelectorAll('.lab button:nth-child(2)').forEach(x=>{if(x.innerText==='暂停')x.innerText='自动演示'});if(!playing){b.innerText='暂停';timers.push(setInterval(()=>{m.n=(m.n+1)%8;showLab(i)},620))}return}
 else {m.n=k?(m.n+1)%8:0;if(!k){stop();document.querySelectorAll('.lab button').forEach(x=>{if(x.innerText==='暂停')x.innerText='自动演示'})}}
 showLab(i)
}
function quiz(m,i){
 if(m.skipped)return ""
 let q=m.generated||m.custom||Q[m.q],done=m.pick!=null
 return (m.trial&&!m.verifyOnly&&!done?'<button class="chip changeMethod" onclick="switchMethod('+i+')">换种讲法</button>':'')+'<div class="quiz"><div class="row"><b>'+(m.rootSkill?'分步检查':m.round?(m.applied?'实际应用':'独立练习'):m.lensCheck?(m.probe?'分步检查':'薄透镜自测'):m.adaptive?'针对练习':m.generated?(m.generated.ref?'讲义自测':'变式练习'):m.probe?'换个角度想一想':m.custom?'云端练习':m.q.endsWith('r')?'七日复测':m.q.endsWith('t')?'02　变式练习':'01　随堂练习')+'</b><small>'+(m.hint||m.assisted?'辅助练习':'单选')+'</small></div><p>'+esc(q.body)+'</p>'+q.options.map((v,j)=>'<button class="opt '+(done?(m.deferred?(m.pick===j?'chosen':''):j===q.key?'good':j===m.pick?'bad':''):'')+'" '+(done?'disabled':'')+' onclick="answer('+i+','+j+')"><span>'+String.fromCharCode(65+j)+'</span>'+esc(v)+'</button>').join('')+(done?(m.deferred?'<small>先完成下方追问，再一起对照解析。</small>':'<div class="explain">'+(m.closed?'参考思路　':'' )+(m.closed?'':m.pick===q.key?'✓ 答对了':'再看一下思路')+'　'+esc(q.why)+'</div>'):m.hint?'<small>'+esc(q.hint)+'</small>':q.hint?'<button class="purple" onclick="hint('+i+')">给我提示</button>':'')+(m.probe&&!m.focus&&!done?'<button class="skip" onclick="giveUp('+i+')">直接看解析</button>':'')+'</div>'
}
function essay(m,i){let [title,ref]=big[m.u];return '<div class="quiz"><b>03　综合设计 · 自评</b><p>'+title+'</p><textarea rows="3" '+(m.done?'readonly':'')+' oninput="msgs()['+i+'].draft=this.value;save()" placeholder="写出推导或设计思路…">'+esc(m.draft)+'</textarea>'+(m.done?'<div class="explain">参考思路　'+ref+'</div><small>自评题不计入客观表现。</small>':'<button class="primary" style="margin-top:12px" onclick="finish('+i+')">提交并对照思路</button>')+'</div>'}
function finish(i){let m=msgs()[i];if(!m.draft?.trim())return toast('先写一点自己的思路');m.done=true;render(false)}
function hint(i){msgs()[i].hint=true;render(false)}
function add(text,extra={}){msgs().push({text,...extra})}
function scoreAnswer(i,j){
 if(busy)return
 let m=msgs()[i];if(m.pick!=null)return
 if(msgs().at(-1)?.resumeQuiz===i){
  delete msgs().at(-1).resumeQuiz
  msgs().at(-1).replyQuiz=i
 }
 m.pick=j
 if(m.lensCheck)return lensStep(m,j)
 if(m.generated){
  scoreGenerated(m,j)
  const e=course().events.at(-1)
  if(m.round){
   e.applied=!!m.applied;if(e.applied)e.skipCoach=true;e.round=m.round;e.activeMs=m.activeMs||0
   m.shortResult={ok:e.ok,independent:e.independent}
   if(!e.ok)m.teachBack=explainChoice(m,j)
   if(m.intervening)e.intervening=true
   markCheck(m,e)
  }
  outcome(m,e)
  if(m.round){render(false);focusQuestion(i);return}
  if(m.followUp&&e.ok&&!e.assisted)add('想再挑战一下，可以试试这道综合题。',{essay:true,u:m.u})
  render(false);return
 }
 if(m.custom||m.focus){recordPractice(m,j);render(false);return}
 let c=course(),k=m.q,ok=Q[k].key===j,assisted=!!(m.hint||m.assisted),first=!c.events.some(e=>e.q===k)
 let ev={probe:!!m.probe,q:k,ok,thread:thread().id,choice:Q[k].options[j],time:Date.now(),u:m.u,assisted,independent:!assisted&&!m.probe&&first};c.events.push(ev)
 let u=m.u,a=u?'m':'c'
 if(k.length===2){
  outcome(m,ev)
  if(k.endsWith('t')&&ok&&!assisted)add('再试一道需要自己组织步骤的题。',{essay:true,u})
 }else{
  let r=R[k][j]
  m.chain??=uid();ev.chain=m.chain
  if(L[r]){
   reveal(m.chain)
   if(assisted)r='U'
   ev.route=r
   const l=L[r],line='### '+l[0]+'\n'+l.slice(1).join('\n')+'\n\n'
   if(/^A[1-5]$/.test(r)){
    ev.skill=r;ev.diagnosis=true;ev.probe=false
    const size={A1:40,A2:20,A3:12,A4:12,A5:12}[r]
    const used=new Set(c.threads.flatMap(t=>t.msgs.map(x=>x.q)))
    let index=Array.from({length:size},(_,x)=>x).find(x=>!used.has(r==='A1'?'gen0-'+x:'target-'+r+'-'+x))
    if(index!==undefined){
     const id=r==='A1'?'gen0-'+index:'target-'+r+'-'+index
     teachSkill(ev,{generated:targeted(r,index),q:id})
    }else add(line+'这一项的新题已经练完。')
   }else add(line+'下面换一个条件，再独立做一次。',{q:a+'t',u})
  }else{
   m.deferred=true
   add('先检查一个中间步骤。',{q:r,u,probe:true,assisted,chain:m.chain})
  }
 }
 render('last')
}

function render(to=true){
 watchClock(view===0);headerState()
 $('screen').classList.toggle('blank',!view&&!msgs().length)
 stop();save();$('menu').hidden=true
 $('heading').textContent=pages[view];$('dock').hidden=view!==0;$('fresh').hidden=view!==0
 $('mode').textContent=model==='local'?'':model==='ds'?'DeepSeek':'AgentArts'
 $('course').innerHTML=db.list.map((c,i)=>'<option value="'+i+'">'+esc(c.name)+'</option>').join('');$('course').value=db.idx
 document.querySelectorAll('nav button:not(#theme)').forEach((b,i)=>b.classList.toggle('on',(view===4?1:view)===(i===2?5:i)))
 if(view===1){supplementId=null;$('screen').scrollTop=0;return shelf()}
 if(view===4){$('screen').scrollTop=0;return importPage()}
 if(view===2)return profile()
 if(view===3)return historyPage()
 if(view===5)return calendarPage()
 let pos=$('screen').scrollTop
 $('feed').innerHTML=msgs().map((m,i)=>m.mine?controls(m,i):'<article class="msg"><div class="botname">'+icon('star')+'知序 <small>'+esc(m.source||'')+'</small></div><div class="prose">'+prose(m.text)+'</div>'+(m.trial&&m.adaptive==='O3'&&m.method==='contrast'?pairedRays():'')+(m.daily?dailyCard(i):'')+dailyAction(m,i)+(m.pathView?mapTabs(m,i)+(m.graph?graphCard(m,i,coursePath(course())):pathCard()):'')+(m.optic?opticsCard(m,i):'')+(m.sheet?studyCard(m.sheet,i):'')+(m.lab!=null?lab(m.lab,i)+'<div class="prose">'+(m.flow||m.cloudFlow?'':rich(tails[m.lab]))+'</div>':'')+(m.q||m.custom?quiz(m,i):'')+(m.essay?essay(m,i):'')+(m.round?shortBar(m,i):actionBar(m))+(m.showLearning?'<button class="chip" onclick="fromShelf=false;page(2)">查看学习画像</button>':'')+((m.recoverPlan&&i===msgs().length-1)?startingPoint():'')+(m.returnToStudy&&i===msgs().length-1?'<button class="chip" onclick="resumeLearning()">接着学</button>':'')+recommendation(m,i)+flowBar(m,i)+renderSources(m,i)+(m.resumeId?'<button class="chip" onclick="jumpToPending(msgs()['+i+'].resumeId)">回到原题 →</button>':'')+controls(m,i)+'</article>').join('')+(msgs().length?'':'<div class="empty">'+icon('star')+'<h1>今天想学什么？</h1>'+startingPoint()+'</div>')+(busy?'<div id="live" role="status">正在连接 '+(model==='ds'?'DeepSeek':'AgentArts')+'…</div>':'')
 msgs().forEach((m,i)=>{if(m.lab!=null)showLab(i);if(m.optic)adjustOptic(i)})
 document.querySelectorAll('.prose').forEach(bindText)
 showFiles()
 let box=$('screen')
 if(!to)box.scrollTop=pos
 else if(to==='last'&&$('feed').lastElementChild)box.scrollTop=Math.max(0,$('feed').lastElementChild.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop-28)
 else box.scrollTop=to==='top'?0:box.scrollHeight
}
function page(p){if(busy)return toast('请等待当前请求完成');if(p!==view&&(p===1||view===1||view===4)){if(pending.length&&!confirm('切换页面将移除未提交的附件，是否继续？'))return;pending=[]}if(p===5&&view!==5){calCourse=course().id;calDate=localDate()}view=p;render(p===0?'last':'top');if(p)$('screen').scrollTop=0}
function swap(i){if(busy)return;clearEdit();db.idx=i;pending=[];$('text').value='';view=0;render()}
$('course').onchange=e=>swap(+e.target.value)
$('fresh').onclick=()=>{if(busy)return;if(msgs().length)course().threads.unshift({id:uid(),msgs:[]});swap(db.idx)}
function profile(){
 const c=course()
 $('feed').innerHTML=(fromShelf?'':'<button onclick="page(3)">← 历史对话</button>')+'<div class="row"><h2>'+esc(c.name)+'</h2><button class="chip" onclick="makeStudy()">生成讲义</button></div><section id="activity">'+profileChart()+'</section>'+practiceReport(c)+learningPanel(c)+coachPanel(c)+explainEstimate(c)+memoryPanel(c)+evidencePanel(c)+'<button class="chip" onclick="showDaily()">今日计划 · '+(c.min||20)+' 分钟</button>'
}
function historyPage(){
 $('feed').innerHTML='<div class="row"><h1>历史对话</h1><button class="chip" onclick="page(2)">学习画像</button></div>'+db.list.map((c,i)=>'<div class="panel"><div class="row"><h2>'+esc(c.name)+'</h2><button class="danger" onclick="removeCourse('+i+')">'+(i?'删除课程':'重置记录')+'</button></div>'+c.threads.map((t,j)=>'<p><button class="chip" onclick="resume('+i+','+j+')">'+esc(t.msgs.find(m=>m.mine)?.text.slice(0,32)||'新对话')+' · '+t.msgs.length+' 条</button></p>').join('')+'</div>').join('')
}
function resume(i,j){let t=db.list[i].threads;t.unshift(t.splice(j,1)[0]);swap(i)}
async function removeCourse(i){if(!confirm('清除此课程及所有对话和本机附件？'))return;let c=db.list[i];for(let f of c.materials)if(f.id&&!f.legacy)await blobStore(f.id,null);if(i)db.list.splice(i,1);else db.list[0]=create('数字电子技术',true);db.idx=0;pending=[];render()}
function lesson(u){course().unit=u;add(lessons[u],{lab:u,u,q:u?'m':'c',source:'数字电子技术 · 本地讲义'})}
function search(t,query){
 const words=(query.replace(/\s/g,'').match(/[\u4e00-\u9fa5]|[a-z0-9]+/gi)||[]),pairs=words.map((v,i)=>v+(words[i+1]||''))
 let parts=t.split(/\n+|(?<=。)/).filter(x=>x.trim().length>3)
 return parts.map((p,i)=>({p,i,n:pairs.reduce((n,w)=>n+(p.includes(w)?1:0),0)})).filter(x=>x.n).sort((a,b)=>b.n-a.n).slice(0,4).sort((a,b)=>a.i-b.i).map(x=>x.p).join('\n').slice(0,1400)
}
function localReply(t,quote,files,origin){
 let c=course(),u=c.unit,match=t.match(/第?\s*([一二三四五六七八九十\d]+)\s*(单元|章|讲|节)/),idx=match?Number(match[1])||'零一二三四五六七八九十'.indexOf(match[1]):0
 if(files.length){let context=files.map(f=>f.text||'').join('\n').trim();add(context?'### 附件摘录\n'+(search(context,t)||context.slice(0,1100))+'\n\n这是本机提取的原文。可在学科导入中将资料保存为课程。':'已记录附件名，本页未读取内容。请用服务版解析扫描件，或附上可复制的文字。');return}
 if(infer(t).action==='review'&&!quote)return add(reviewSummary(stateOf(c).enabled?c:{...c,events:c.events.filter(e=>e.thread===thread().id)}))
 if(!c.builtin&&!quote&&infer(t).action==='quiz'){
 if(!nextSource(c))add('当前讲义里没有识别到带标准答案的四选一题。可以在我的学科中补充题目。')
 return
 }
 if(quote&&steps[msgs()[origin]?.adaptive])return builtinDetail(quote,origin)
 if(!c.builtin)return consult(c,t,quote)
 if(/目录|有哪些单元/.test(t)&&!quote)return add(names.map((v,i)=>'第 '+(i+1)+' 单元　'+v).join('\n'))
 if(!quote){
 const intent=infer(t)
 u=/下一单元|继续下一节/.test(t)?c.unit+1:intent.u
 if((match&&idx<1)||![0,1].includes(u))return add('本地课程目前只有同步计数器和数据选择器两个单元。')
 c.unit=u
 if(intent.action==='essay')return add('试试这道综合题。',{essay:true,u})
 if(intent.action==='quiz'){
  let k=u?'m':'c'
  if(/换.{0,4}题|再来|换个|变式/.test(t)||c.events.some(e=>e.q===k+'t')||msgs().some(m=>m.q===k&&m.pick==null))return newPractice(u)
  if(c.events.some(e=>e.q===k)&&!c.events.some(e=>e.q===k+'t'))k+='t'
  return add('先试着独立完成。',{q:k,u})
 }
 const direct=exactReply(t,u)
 if(direct)return add(direct)
 if(intent.action==='lesson')return lesson(u)
 }
 if(quote)return builtinDetail(quote,origin)
 const k=topicOf(t)
 if(!k)return add('本地讲义里没找到对应内容。',{notice:true,recoverPlan:true})
 if(msgs().some(m=>m.topic===k&&m.text.includes(cards[topics.indexOf(k)][1])))return builtinDetail(t,origin)
 add('### '+skills[k][0]+'\\n'+cards[topics.indexOf(k)][1],{topic:k})
}
function lock(flag){busy=flag;for(let id of ['model','course','plus','send','fresh'])$(id).disabled=flag}
async function sendText(t,excerpt='',origin=-1){
 if(busy)return
 if(/sk-[a-zA-Z0-9_-]{16,}/.test(t)){toast('疑似 API 密钥，请勿粘贴到聊天中');$('text').value='';return}
 let files=excerpt?[]:pending.slice();t=t.trim()||(files.length?'请解释附件的内容':'');if(!t)return
 if(editing!==-1&&!excerpt)fork(editing)
 const platform=!['local','ds'].includes(model)
 if(model==='local'&&!files.length&&!excerpt&&localMove(t))return
 if(!files.length&&!excerpt&&model==='local'&&planningIntent(t,course()))return startPlan(t)
 if(!files.length&&!excerpt&&routeStudy(t))return
 if(!files.length&&!excerpt&&/^(?:查看|打开)?(?:学习报告|学习周报|学习趋势|我的进步)[。？?！]?$/.test(t)){
  $('text').value='';$('text').style.height='';fromShelf=false;page(2);return
 }
 if(!files.length&&!excerpt&&/^(?:打开|查看)?(?:日历|学习日历|考试日历)$/.test(t)){$('text').value='';page(5);return}
 if(!platform&&!files.length&&!excerpt&&(repairWords(t)||sessionWords(t)))return
 if(!files.length&&!excerpt&&submitChoice(t))return
 if(!platform&&!files.length&&!excerpt&&/^(?:开始|来一轮|我要|想)?(?:练一练|短练|自适应练习|实际应用|情境挑战|计数器短练|选择器短练|透镜短练)[。！!？?]?$/.test(t)){
  $('text').value='';$('text').style.height=''
  const k=t.includes('透镜')?'H':t.includes('计数器')?'C':t.includes('选择器')?'M':''
  const challenge=/实际应用|情境挑战/.test(t)
  const family=k||(course().builtin?(course().unit?'M':'C'):lensCourse(course())?'H':'')
  add(t,{mine:true})
  if(challenge&&!family){notice('当前课程还没有核验过的情境题，可以试试讲义自测。');render('last');return}
  beginPractice(k||(challenge?family:''),challenge);return
 }
 if(!platform&&!files.length&&!excerpt&&!course().builtin&&/^(?:查看|我的|生成)?(?:学习路径|知识地图|知识图谱|先修关系|学习路线)[。！]?$/.test(t)){
  $('text').value='';$('text').style.height='';add(t,{mine:true});showPath(db.idx,/知识图谱|知识地图/.test(t));return
 }
 const plain=model==='local'&&!excerpt&&!files.length
 if(plain&&quizFollow(t))return
 const greeting=plain&&smallTalk(t)
 const follow=plain&&followWords.test(t)
 if(follow)origin=msgs().findLastIndex(m=>!m.mine)
 const parent=msgs()[origin]
 let helpTarget=null
 function markHelp(reply){
  if(helpTarget&&reply&&!reply.mine&&!reply.notice&&!reply.error&&!reply.directory&&reply.text&&!oldNotice.test(reply.text))helpTarget.assisted=true
 }
 if(!smallTalk(t)&&!greeting&&(!follow||explainable(parent))&&(excerpt||follow||(infer(t).action==='ask'&&!/复习|练习|复测|巩固|薄弱点/.test(t)))){
  const canHelp=!plain||follow||topicOf(t)||!course().builtin||/虚像|实像|透镜|焦距|折射|像距|放大率|物距|D[₀₁₂₃0-3]/.test(t)
  const target=parent?.u??infer(t).u
  const open=m=>(m.q||m.custom)&&!m.focus&&m.pick==null
  const last=parent&&open(parent)?parent:msgs().findLast(m=>open(m)&&(m.u===target||(!parent&&(m.lensCheck||m.trial||lensSkills[m.adaptive]))))
  if(last&&canHelp&&(follow||excerpt||topicOf(t)||/提示|怎么做|讲解|解题|这道?题|怎么解|为什么|思路|答案|选哪|教我|求解|不会|不懂|推导|怎么算|怎么计算|透镜|成像|装载|折射/.test(t)))helpTarget=last
 }
 if(!excerpt){pending=[];$('text').value='';$('text').style.height=''}
 add(t+files.map(f=>'\n📎 '+f.name).join(''),{mine:true,hasFile:files.length>0,excerpt:!!excerpt})
 if(greeting){notice(greeting);render('last');return}
 if(follow){
  if(!explainable(msgs()[origin])){notice('你想具体了解什么？可以直接输入问题，或选中一段讲义。');render('last');return}
  excerpt=msgs()[origin].text.slice(0,1500)
 }
 if(!files.length&&!excerpt&&/^(?:请|帮我|给我|帮我生成|整理一份|生成一份|生成|整理|导出|下载)?(?:复习讲义|错题本|个人讲义|学习讲义|错题集)[。！]?$/.test(t)){makeStudy();return}
 if(!files.length&&!excerpt&&['ds','local'].includes(model)&&/^(?:我的)?(?:学习画像|讲解效果|认知画像)$/.test(t)){add(learningSignal(course()).map(s=>'**'+s.skill+'**　'+s.state+'\n'+(s.preferred?'下次优先尝试'+s.preferred:'暂不固定讲法')).join('\n\n')||'本课还没有可比较的讲解记录。可以在分步检查后完成一道独立新题。',{showLearning:true});render('last');return}
 if(!files.length&&!excerpt&&['ds','local'].includes(model)&&/^(?:请|来个|开始|做个|做一道|给我一道)?(?:薄透镜|凸透镜|成像|光学)(?:成像)?(?:诊断|自测|测试|诊断题|练习|练习题|出题)[。！]?$/.test(t)){startLensCheck();render('last');return}
 if(!files.length&&model==='ds'&&!excerpt&&opticPrompt(t)){render('last');return}
 if(!files.length&&model==='local'&&((!excerpt&&opticPrompt(t))||opticFollow(t,excerpt))){markHelp(msgs().at(-1));render('last');return}
 if(!files.length&&!excerpt&&['ds','local'].includes(model)&&/^(?:显示|渲染|预览)?公式[：:]/.test(t)){add(t.replace(/^[^：:]+[：:]\s*/,'').replace(/^([^$]+)$/,'$$$$$1$$$$'),{source:'公式预览'});render('last');return}
 if(!files.length&&!excerpt&&(memoryCommand(course(),t)||(['ds','local'].includes(model)&&coachRequest(t)))){render('last');return}
 if(model==='local'){
 const anchor=currentFlow()
 localReply(t,excerpt,files,origin)
 const reply=msgs().at(-1)
 if(anchor&&!anchor.q&&!reply.q&&!reply.mine&&!reply.notice&&!reply.essay&&!reply.directory&&!reply.lab&&(/为什么|怎么|不懂|详细|[?？]/.test(t)||excerpt))reply.resumeFlow=msgs().indexOf(anchor)
 markHelp(reply);render('last');return
}
 activeRequest=new AbortController()
 lock(true);$('send').disabled=false;$('send').innerHTML='<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';$('send').setAttribute('aria-label','停止接收');render()
 try{
 let c=course(),result=await workflow('teach',excerpt?'请详细讲解所选内容，从基础概念开始，分步骤推导，举一个例子，再给一道自测题。':t,files,c,excerpt)
 if(platform&&!excerpt&&!files.length&&showLearningEntry(result,c))return
 const session=model!=='ds'?chapterContext(c,t):null
 if(platform&&!excerpt&&!files.length&&workflowMove(result,session))return
 markHelp({text:result.answer})
 let extra={refs:retrieved(c,excerpt||t),cloudContext:true,source:model==='ds'?'DeepSeek Flash'+(Number.isInteger(result.usage)?' · '+result.usage+' tokens':''):'AgentArts · '+$('model').selectedOptions[0].text,trace:result.trace,sources:result.sources,u:c.unit}
 
 if(session){
  if(session.index!=null)extra.cloudFlow={i:session.index,j:session.position,silent:session.listen_only}
  if(session.listen_only||session.missing){
   delete result.quiz
   if(!['counter','mux','lens','snell'].includes(result.widget)||session.missing)delete result.widget
  }
 }
 if(result.quiz&&Array.isArray(result.quiz.options)&&result.quiz.options.length===4&&[0,1,2,3].includes(result.quiz.key)&&typeof result.quiz.body==='string'&&result.quiz.body.trim()&&result.quiz.options.every(v=>typeof v==='string'))extra.custom=result.quiz
 if(['lens','snell'].includes(result.widget))extra.optic=result.widget
 if(c.builtin&&['counter','mux'].includes(result.widget)){extra.lab=result.widget==='mux'?1:0;c.unit=extra.lab}
 const target=typeof result.widget==='string'&&/^review_(A[1-5]|O[1-4]|H)$/.test(result.widget)?trails(c).find(x=>x.k===result.widget.slice(7)):null
 if(result.widget==='short_practice'){delete extra.custom;add(result.answer,extra);beginPractice('',false,true)}
 else if(target){delete extra.custom;add(result.answer,extra);drill(c,target)}
 else if(result.widget==='lens_check'){delete extra.custom;add(result.answer,extra);startLensCheck()}else add(result.answer,extra)
 }catch(e){let partial=$('live')?.textContent||''
 if(partial&&!partial.startsWith('正在连接'))markHelp({text:partial})
 if(e.name==='AbortError')add((partial.startsWith('正在连接')?'':partial+'\n')+'已停止接收。',{error:true})
 else add((partial&&!partial.startsWith('正在连接')?partial+'\n\n':'')+'云端请求未完成。'+(e.message==='Failed to fetch'?'请确认本机服务仍在运行。':e.message),{error:true,trace:e.trace})
 pending=files}
 finally{if(model==='ds')refreshBudget();activeRequest=null;$('send').innerHTML=icon('send');$('send').setAttribute('aria-label','发送');lock(false);render('last')}
}
$('send').onclick=()=>activeRequest?activeRequest.abort():sendText($('text').value)
$('text').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&!busy&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$('send').click()}}
$('text').oninput=e=>{e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,180)+'px'}
function showMenu(el,x,y){
 let s=getSelection();quote=(s.rangeCount&&el.contains(s.anchorNode)&&el.contains(s.focusNode)&&s.toString().trim())||el.innerText
 if(!quote)return
 quoteIndex=parentOf(el);$('detail').hidden=!explainable(msgs()[quoteIndex])
 let menu=$('menu');menu.hidden=false;menu.style.left=Math.max(4,Math.min(innerWidth-menu.offsetWidth-6,x-50))+'px';menu.style.top=Math.max(5,Math.min(innerHeight-60,y-56))+'px'
}
function bindText(el){
 el.oncontextmenu=e=>{e.preventDefault();showMenu(el,e.clientX,e.clientY)}
 let timer,x,y;const cancel=()=>clearTimeout(timer)
 el.onpointerdown=e=>{if(e.pointerType==='mouse')return;x=e.clientX;y=e.clientY;timer=setTimeout(()=>showMenu(el,x,y),540)}
 el.onpointermove=e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)cancel()};el.onpointerup=el.onpointercancel=cancel
}
document.addEventListener('selectionchange',()=>{let s=getSelection(),p=s.anchorNode?.parentElement?.closest('.prose');if(p&&s.toString().trim()&&p.contains(s.focusNode)){let r=s.getRangeAt(0).getBoundingClientRect();showMenu(p,r.left+18,r.top)}})
$('menu').onmousedown=e=>e.preventDefault()
document.addEventListener('pointerdown',e=>{if(!$('menu').contains(e.target))$('menu').hidden=true})
$('detail').onclick=()=>{let t=quote,i=quoteIndex;getSelection().removeAllRanges();explain(t,i)}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(quote);toast('已复制')}catch{prompt('复制这段文字',quote)}$('menu').hidden=true}
$('screen').onscroll=()=>$('menu').hidden=true

function blobStore(id,file){
 return new Promise((resolve,reject)=>{
 let r=indexedDB.open('lpMaterial02',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('files')
 r.onerror=()=>reject(Error('无法访问本机文件存储'))
 r.onsuccess=()=>{let db=r.result,tx=db.transaction('files','readwrite'),s=tx.objectStore('files'),q=file===null?s.delete(id):file?s.put(file,id):s.get(id)
 tx.oncomplete=()=>{resolve(q.result);db.close()};tx.onabort=()=>reject(Error('附件未保存，请检查本机存储空间'))}
 })
}
async function post(path,data){
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 let v=await r.json();if(!r.ok)throw Error(v.error||'服务不可用');return v
}
const fileData=f=>new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(f)})
async function readFile(f){
 if(!/\.(md|txt|png|jpe?g|webp|docx|pdf)$/i.test(f.name)||f.size>16*1024*1024)throw Error('仅支持 16 MB 以内的文档、文本或图片')
 let item={file:f,name:f.name,text:'',note:''}
 if(/\.(txt|md)$/i.test(f.name)){let t=await f.text();item.text=t.slice(0,90000);item.note=t.length>90000?'只取前 9 万字符':'本机文本'}
 else if(!local){try{Object.assign(item,await post('/parse',{name:f.name,data:await fileData(f)}))}catch(e){item.note='未解析　'+e.message}}
 else item.note='原件已选，需服务版提取正文'
 return item
}
async function collect(list,target){
 if(!list.length||busy)return
 lock(true);$('mode').textContent='读取中…'
 try{for(let f of list){if(target.length>=5)throw Error('一次最多添加 5 个文件');target.push(await readFile(f))}}
 catch(e){toast(e.message)}finally{lock(false);$('mode').textContent=model==='local'?'':model==='ds'?'DeepSeek':'AgentArts';showFiles()}
}
function showFiles(){
 let el=view===4?$('sources'):$('files');if(!el)return
 el.innerHTML=pending.map((v,i)=>'<div class="file">'+esc(v.name)+' · '+esc(v.note)+'<button aria-label="移除" onclick="pending.splice('+i+',1);showFiles()">×</button></div>').join('')
}
$('plus').onclick=()=>$('attach').click()
$('attach').onchange=async e=>{await collect(Array.from(e.target.files),pending);e.target.value=''}
$('text').onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();collect(Array.from(e.clipboardData.files),pending)}}
function importPage(){
 $('feed').innerHTML='<p class="dim">添加讲义、链接或学习目标，或试读 <button id="demo" class="purple" onclick="tryCourse()">工程光学</button> · <button class="purple" onclick="tryPath()">概率论</button></p><div class="panel"><label>课程名称</label><input id="subject" maxlength="60" placeholder="例如：工程光学"><label>讲义、教材或扫描件</label><button class="chip" id="upload">＋ 添加文件</button><small style="display:block;margin-top:6px">PDF、DOCX、TXT、MD、图片</small><div id="sources"></div><label>资料链接</label><input type="url" id="url" placeholder="https://…"><label>学科范围与学习目标</label><textarea id="outline" rows="4" maxlength="3000" placeholder="例如：从球面折射学起，能独立计算像距。也可以只填写这里，由云端检索。"></textarea><label>资料处理方式</label><select id="importModel">'+Array.from($('model').options).filter(o=>o.value!=='setup'&&o.value!=='ds').map(o=>o.outerHTML).join('')+'</select><p class="dim">'+(local?'离线版可直接读取 TXT、MD。扫描件和其他文件可保存原件，解析请用服务版。链接与学科检索需要 AgentArts。':'本机解析文字与扫描件。云端模式会将课程内容和已选资料交给所选工作流。')+'</p><details class="shelfhelp"><summary>怎样识别先修关系？</summary><p>可从“本节需要先掌握条件概率”等正文识别关系，也可在每章标题后各写一行“先修：条件概率、全概率公式”和“知识点：后验概率、逆向推断”。先修项需与已有章节标题对应。导入后发送“学习路径”。</p></details><details class="shelfhelp"><summary>如何用自己的题目评估掌握度？</summary><p>讲义中每题按下方格式分六行书写。系统按原答案判分，首次独立答题计入估计。</p><pre>1. 题干\nA. 选项一\nB. 选项二\nC. 选项三\nD. 选项四\n答案：B</pre></details><button id="check" class="primary">添加并检查资料</button><div id="status" role="status"></div></div>'
 $('importModel').value=model==='ds'?'local':model;$('upload').onclick=()=>$('attach').click();$('check').onclick=()=>createCourse();showFiles()
}
let supplementId=null
function supplement(i){let c=db.list[i];supplementId=c.id;$('subject').value=c.name;$('outline').value=c.notes;$('url').value=c.url||'';$('check').textContent='更新此课程';$('screen').scrollTop=0}
async function downloadFile(i,j){let f=db.list[i].materials[j],b=await blobStore(f.id);if(!b)return toast('未找到本机原件');let a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
async function createCourse(){
 if(busy)return
 let url=$('url').value.trim(),notes=$('outline').value.trim(),name=$('subject').value.trim()||notes.slice(0,20)||pending[0]?.name||url.slice(0,36)
 if(!name)return toast('请填写学科信息或添加资料')
 if(url&&!/^https:\/\/[^\s]+$/.test(url))return toast('请提供 HTTPS 链接')
 let old=db.list.find(c=>c.id===supplementId),c=old?structuredClone(old):create(name)
 c.notes=notes;c.url=url;c.name=name;model=$('importModel').value;$('model').value=model;$('model').onchange()
 lock(true);$('check').disabled=true;$('status').textContent='正在检查资料…'
 try{
 for(let f of pending){
 if(f.text&&c.materials.some(x=>x.text===f.text))continue
 let id=uid();if(/\.(md|txt)$/i.test(f.name)&&f.file.size<90000)id=null;else await blobStore(id,f.file);c.materials.push({id,name:f.name,note:f.note,text:f.text})}
 c.feedback=materialState(c)
 if(model!=='local'){
 try{
 let upload=pending.slice()
 if(old)for(let v of old.materials){if(!v.text&&v.id){let f=await blobStore(v.id);if(f)upload.push({...v,file:f})}}
 let result=await workflow('import',notes||name,upload,c,'')
 c.sources=result.sources||[]
 c.feedback='AgentArts · '+result.answer+(c.sources.length?'\n来源：'+c.sources.join('\n'):'\n未返回可核验来源，检索覆盖待确认。')
 if(Array.isArray(result.prerequisites))c.proposals=result.prerequisites.filter(a=>a&&typeof a.from==='string'&&typeof a.to==='string'&&typeof a.quote==='string'&&a.quote.length<=180).map(({from,to,quote})=>({from:from.slice(0,32),to:to.slice(0,32),quote}))
 if(result.material)c.materials.push({name:'检索讲义',text:result.material,note:'云端摘录'})
 }catch(e){c.feedback+=' 云端未完成：'+e.message}
 }else if(url||!chapters(c).length)c.feedback+=' 尚未联网检索，补充资料时可改用云端。'
 if(old)db.list[db.list.indexOf(old)]=c;else db.list.push(c)
 db.idx=db.list.indexOf(c);supplementId=null;pending=[]
 add('## '+name+'\n'+c.feedback,{source:'资料检查',directory:true})
 view=1;render('top');toast(old?'资料已更新':'已添加到我的学科')
 }catch(e){$('status').textContent=e.message}finally{lock(false);if($('check'))$('check').disabled=false}
}
async function workflow(task,query,files,c,selection){
 if(model==='ds'&&files.some(f=>!f.text||f.text.length>1600))throw Error('此通道仅接收 1600 字以内的附件摘录。')
 const attachments=[]
 for(let f of files)if(!f.text||((f.note||'').includes('未读全')&&window.rawFiles)||(/\.(png|jpg|jpeg|webp)$/i.test(f.name)&&window.rawFiles))attachments.push({name:f.name,data:await fileData(f.file)})
 const hits=retrieved(c,selection||query)
 let corpus=task==='import'?c.materials.map(f=>f.text).join('\n'):hits.map(r=>r.label+'\n'+r.text).join('\n')
 const lab=task==='teach'?c.threads[0].msgs.slice(-9,-1).reverse().find(m=>m.optic):null
 const experiment=lab?.optic==='lens'?{widget:'lens',f_cm:10,u_cm:lab.value??25}:lab?.optic==='snell'?{widget:'snell',i_deg:lab.value??30,n1:lab.reverse?1:1.5,n2:lab.reverse?1.5:1}:null
 let context=JSON.stringify({course:c.name,learning_entry:task==='teach'&&model!=='ds'?entryData(c):null,chapter_session:task==='teach'&&model!=='ds'?chapterContext(c,query):null,step_check:task==='teach'&&model!=='ds'?stepContext(c):null,practice_hint:task==='teach'&&model!=='ds'?practiceHint(c):null,daily_plan:task==='teach'&&model!=='ds'?dailySummary(c):null,chapter_evidence:task==='import'?pathInputs(c):[],learning_path:model==='ds'?[]:pathSummary(c),experiment,teaching_evidence:task==='teach'?learningSignal(c).slice(0,5):[],review_plan:task==='teach'?coachSummary(c):[],intent_hint:selection?'explain':infer(query).action,goal:c.notes,minutes:c.min||20,url:c.url,unit:c.unit+1,selection,materials:corpus.slice(0,12000),relevant:hits,course_memory:task==='teach'?cloudMemory(c):{},catalog:chapters(c).slice(0,60).map(v=>v.title.slice(0,100)),attached:files.map(f=>f.text).join('\n').slice(0,14000),history:task==='teach'?recentTurns(c):[],evidence:c.events.filter(e=>!e.dismissed&&(stateOf(c).enabled||e.thread===thread().id)).slice(-10).map(e=>({...e,verified:!e.kind}))})
 const payload={model,task,query,context,attachments,session:c.threads[0].id}
 return task==='teach'?streamAnswer(payload):post('/workflow',payload)
}
async function refreshBudget(){
 if(model!=='ds'||local)return
 try{
  const r=await fetch('/budget'),b=await r.json()
  if(model!=='ds'||!Number.isFinite(b.left))return
  $('tip').textContent='发送近期对话和资料摘录 · 估算余 ¥'+(b.left/1e6).toFixed(4)+(b.pending?' · 含预留':'')
  $('model').title='本机调试预算，非账户余额。未确认用量 '+b.pending+' 次。'
 }catch{}
}
$('model').onchange=e=>{if($('model').value==='setup'){$('model').value=model;alert('请解压完整工程，在 Windows 上运行 Connect_AgentArts.cmd。按提示输入已发布工作流的 HTTPS 地址与 API Key。新页面打开后，在输入栏选择 AgentArts。请勿把密钥发到聊天中。');return}model=$('model').value;$('mode').textContent=model==='local'?'':model==='ds'?'DeepSeek':'AgentArts';$('tip').textContent=model==='local'?'':model==='ds'?'发送近期对话和资料摘录 · 每次启动限 40 次':'会发送资料与近期对话到所选 AgentArts 工作流';$('model').title='选择模型';refreshBudget()}
if(!local)fetch('/models').then(r=>r.json()).then(v=>{for(let x of v.models)$('model').add(new Option(x.label,x.id));window.rawFiles=v.rawFiles;if(v.models.length)$('model').title='选择已配置的对话模型';else $('model').add(new Option('配置 AgentArts…','setup'))}).catch(()=>toast('模型列表读取失败，使用本地讲义'))
else {let o=new Option('连接 AgentArts…','setup');$('model').add(o)}
initShelf();render('top');mountPickers()



