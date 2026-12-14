// Local, auditable short practice. One concept per turn; no response-time grading.
const coreSkill=k=>({A1:'C',A2:'C',A3:'M',A4:'M',A5:'M',O1:'H',O2:'H',O3:'H',O4:'H'})[k]||k
const practiceTitles={C:'展厅灯光',M:'气象站采样',H:'投影实验'}
function appliedItem(k,n){
 let key=(n*3+Math.floor(n/4)+{C:2,M:0,H:1}[k])%4
 function set(body,truth,rest,hint,why){
  const options=rest.map(String);options.splice(key,0,String(truth))
  return {body,options,key,hint,why}
 }
 if(k==='C'){
  const a=1+n%4,len=4+Math.floor(n/4),b=a+len-1
  return set('展厅灯带由同步计数器控制。从编号 '+a+' 开始，每拍前进一格，亮到 '+b+' 后下一拍回到 '+a+'。一轮共亮过多少个编号？',len,[len-1,len+1,len+2],'把第一个亮起的灯也算进去。','从 '+a+' 到 '+b+' 走了 '+(b-a)+' 步。起点本身也会亮，所以总数为 '+b+' − '+a+' + 1 = '+len+'。')
 }
 if(k==='M'){
  const pins=['AB','AC','BC'][Math.floor(n/8)],value=(5*n+3)%8,bits=value.toString(2).padStart(3,'0')
  const ix=parseInt([...pins].map(x=>bits['ABC'.indexOf(x)]).join(''),2)
  return set('气象站用四选一选择器切换传感器。高位、低位选择端依次接 '+pins[0]+'、'+pins[1]+'。当 ABC = '+bits+' 时，读到的是哪一路？','D'+ix,[0,1,2,3].filter(v=>v!==ix).map(v=>'D'+v),'只读连接到选择端的两位，注意高低位顺序。','按 '+pins+' 顺序得到 '+ix.toString(2).padStart(2,'0')+'，所以选 D'+ix+'。剩余的位不改变通道。')
 }
 const f=6*(1+Math.floor(n/3)),b=2*f,u=f*[3,4,1.5][n%3],v=f*u/(u-f)
 const range=u>b?'物距大于两倍焦距，实像在焦距与两倍焦距之间。':'物距在一倍与两倍焦距之间，实像在两倍焦距以外。'
 return set('用焦距 '+f+' cm 的薄凸透镜把图案投到屏上。图案离镜 '+u+' cm，光屏放在透镜另一侧多远才能接到清晰的像？',v+' cm',[f+' cm',b+' cm',u+' cm'],range,'由 1/v = 1/'+f+' − 1/'+u+'，得到 v = '+v+' cm。'+range)
}
function unseenPractice(c,k,apply=false){
 const used=new Set(c.threads.flatMap(t=>t.msgs.map(m=>m.q)))
 for(const e of c.events)used.add(e.q)
 if(apply){
  const core=coreSkill(k)
  if(!practiceTitles[core])return null
  for(let j=0;j<24;j++){
   const id='case-'+core+'-'+j
   if(!used.has(id))return {q:id,generated:appliedItem(core,j),adaptive:core,u:{C:0,M:1,H:2}[core],applied:true}
  }
  return null
 }
 if(k.startsWith('S')){
  const q=sourceQuiz(c).find(q=>q.u===Number(k.slice(1))&&!used.has('src-'+q.ref))
  return q?{q:'src-'+q.ref,generated:q,adaptive:k,u:q.u}:null
 }
 if(lensSkills[k]){
  const item=freshLens(k,c)
  return item?{...item,adaptive:k}:null
 }
 const caps={C:40,A1:40,M:64,A2:20,A3:12,A4:12,A5:12}
 for(let j=0;j<caps[k];j++){
  // Interleave the two load conditions, not ten consecutive low inputs.
  const n=k==='A2'?Math.floor(j/2)+10*(j%2):k==='M'?((j%4)*8+Math.floor(j/4)%8+32*Math.floor(j/32)):j
  const id=['C','A1'].includes(k)?'gen0-'+n:k==='M'?'gen1-'+n:'target-'+k+'-'+n
  if(!used.has(id))return {q:id,generated:targeted(k,n),adaptive:k,u:['A1','A2','C'].includes(k)?0:1}
 }
 return null
}
function openMini(i){
 if(busy)return
 swap(i);add('练一练',{mine:true});beginPractice()
}
function lensCourse(c){return /薄透镜|凸透镜/.test(c.name)||chapters(c).some(x=>/薄透镜|凸透镜/.test(x.title))}
function practicePlan(c,requested='',now=Date.now()){
 const rows=trails(c,now)
 const pool=[]
 function push(k,reason,apply=false){if(k)pool.push({k,reason,apply})}
 if(requested)push(requested,'按你选的内容练习')
 else{
  for(const s of rows.filter(x=>x.rank===0))push(s.k,'到了复测时间，先不看提示试试')
  for(const s of rows.filter(x=>x.rank===1).sort((a,b)=>Number(!steps[a.k])-Number(!steps[b.k])))push(s.k,'先检查上次卡住的步骤')
  const path=c.builtin?[]:coursePath(c).order.filter(r=>r.questions.length&&r.block==null)
  const order=c.builtin?(c.unit===1?['M','C']:['C','M']):path.map(x=>'S'+x.i)
  if(!c.builtin&&lensCourse(c)&&!order.length&&!sourceQuiz(c).length)order.push('H')
  for(const k of order)if(!rows.some(x=>x.k===k))push(k,'先试一题，看看哪些步骤可以跳过')
  for(const s of rows)if(s.stage===4&&!s.delayNew)push(s.k,'上次复习过原题，这次换道新题验证')
  for(const s of rows)if(s.stage>0&&s.rank!==0&&!coachEvents(c).some(e=>e.skill===coreSkill(s.k)&&e.applied&&e.independent&&e.ok))push(s.k,'基础题已通过，换个场景试试',true)
 }
 const seen=new Set()
 for(const p of pool){
  const tag=p.k+':'+p.apply
  if(seen.has(tag))continue
  seen.add(tag)
  const item=unseenPractice(c,p.k,p.apply)
  if(item)return {...p,item}
 }
 return null
}
function beginPractice(k='',challenge=false,fromFlow=false){
 if(busy&&!fromFlow)return
 const pendingIndex=msgs().findLastIndex(m=>m.round&&!m.ended&&m.pick==null)
 if(pendingIndex>=0){if(msgs().at(-1)?.mine)msgs().pop();render(false);focusQuestion(pendingIndex);return}
 const c=course()
 let p=challenge?{item:unseenPractice(c,k,true),reason:'试着把课堂知识用在实际问题里'}:practicePlan(c,k)
 if(!p?.item){
  const blocked=!c.builtin&&coursePath(c).order.some(r=>r.questions.length&&r.block!=null)
  notice(blocked?'后面的练习需要先修内容。可以打开学习路径，先读对应章节。':chapters(c).length&&!sourceQuiz(c).length?'本课还没有可判分的新题。可以读讲义，或导入带答案的练习。':'暂时没有合适的新题。可以先休息，等复测到期再来。')
  render('last');return
 }
 const m=p.item
 add(p.reason+'。',{...m,round:uid(),step:1,issued:Date.now(),source:m.applied?practiceTitles[m.adaptive]:'短练 · '+skillName(c,m.adaptive)})
 render('last')
}
function practiceNext(i,mode){
 const m=msgs()[i]
 if(busy||!m?.round||m.ended||m.advanced)return
 if(mode==='end'){
  m.ended=true
  if(m.pick==null){m.skipped=true;m.closed=true;m.pick=-1}
  render(false);return
 }
 if(m.pick==null||!nextMode(m)||mode!==nextMode(m))return
 const waiting=msgs().findLastIndex(x=>x.round&&x.pick==null&&!x.ended)
 if(waiting>=0)return focusQuestion(waiting)
 const item=unseenPractice(course(),m.rootSkill||m.adaptive,mode==='apply'||m.applied)
 if(!item){toast('这一项已经没有新题了。');return}
 m.advanced=true
 const retry=mode==='retry'
 add(retry?'换一组条件，自己试一次。':'这次换一个问题，试着把方法用出来。',{...item,flow:m.flow,round:m.round,step:m.step+1,issued:Date.now(),source:item.applied?practiceTitles[item.adaptive]:'独立验证'})
 render('last')
}
function closeRound(m,i){
 const rows=msgs().filter(v=>v.round===m.round&&v.shortResult)
 const independent=rows.filter(x=>x.shortResult?.independent)
 const passed=independent.filter(x=>x.shortResult.ok).length
 const observed=rows.reduce((s,x)=>s+(x.activeMs||0),0)
 const timing=observed>=1000?' · 活跃约 '+Math.round(observed/1000)+' 秒':''
 return '<div class="roundDone"><b>'+(rows.length?'本轮结束':'已暂停')+'</b><p>'+(rows.length?'完成 '+rows.length+' 题 · 独立答对 '+passed+' 题'+timing:'这道题没有计入成绩。')+'</p>'+(rows.length?'<details><summary>这轮有意思吗？（选填）</summary><div class="chips">'+['没兴趣','一般','有意思'].map((label,j)=>'<button class="chip" aria-pressed="'+(m.interest===j)+'" onclick="rateRound('+i+','+j+')">'+label+'</button>').join('')+'</div></details>':'')+'</div>'
}
function rateRound(i,j){
 const m=msgs()[i];if(!m?.round)return
 m.interest=m.interest===j?null:j
 render(false)
 const disclosure=$('feed').children[i]?.querySelector('.roundDone details')
 if(disclosure){disclosure.open=true;disclosure.querySelectorAll('button')[j]?.focus({preventScroll:true});disclosure.scrollIntoView({block:'nearest'})}
 toast(m.interest==null?'已撤回':'已记录本轮感受，不影响成绩')
}
function nextMode(m){
 if(m.verifyOnly)return ''
 if(m.rootSkill)return m.shortResult?.ok&&m.shortResult.independent?'retry':''
 const good=m.shortResult?.ok&&m.shortResult.independent
 if(m.step>=3||(good&&m.applied)||msgs().filter(x=>x.round===m.round&&x.shortResult&&!x.shortResult.ok).length>=2)return ''
 return good&&practiceTitles[coreSkill(m.adaptive)]?'apply':'retry'
}
function exampleFor(m){
 if(m.shortResult?.ok||!m.shortResult)return ''
 const q=m.generated
 const sign=m.adaptive==='H'&&Number(q.options[m.pick])===-Number(q.options[q.key])
 const k={C:'A1',M:m.applied?'A3':'A4',H:sign?'O4':m.applied?'O3':'O2'}[m.adaptive]||m.adaptive
 const note=(m.step===1?steps:alternatives)[k]
 return note?'<details class="roundWhy"><summary>'+(m.step===1?'看一个分步示例':'换个角度理解')+'</summary><div class="prose">'+prose(note)+'</div></details>':''
}
function shortBar(m,i){
 if(m.advanced)return ''
 if(m.rootSkill&&m.shortResult)return checkBar(m,i)
 if(m.ended)return (m.shortResult?exampleFor(m):'')+closeRound(m,i)
 const e=m.shortResult
 if(!e)return '<button class="more" onclick="practiceNext('+i+',\'end\')">先停在这里</button>'
 const good=e.ok&&e.independent
 const mode=nextMode(m)
 const k=checkSkill(m)
 const split=k&&checkItem(course(),k)?'<button class="chip" onclick="splitStep('+i+')">拆一步</button>':''
 const can=mode&&unseenPractice(course(),m.adaptive,mode==='apply'||m.applied)
 if(m.flow&&split){
  const label={A1:'数一遍状态',A3:'找出地址位',A4:'对照输出',O4:'判断正负号',O1:'把公式移项'}[k]
  return '<div class="roundNote">'+esc(m.teachBack||'单独看一下这一步。')+'</div><div class="chips"><button class="chip" onclick="splitStep('+i+')">'+label+'</button><button class="more" onclick="practiceNext('+i+',\'end\')">先到这里</button></div>'
 }
 if(m.flow&&m.adaptive.startsWith('S')&&can){
  return '<div class="roundNote">'+(good?'这道题做对了。':e.ok?'换一道不用提示的题，看看能否独立完成。':'试着把刚才的思路用到另一道题。')+'</div><div class="chips"><button class="chip" onclick="practiceNext('+i+',\'retry\')">'+(good?'再来一道':'换题再试')+'</button><button class="more" onclick="practiceNext('+i+',\'end\')">先到这里</button></div>'
 }
 const title=good?(m.applied?'情境题已独立通过。':'这一步已独立通过。'):e.ok?'借助提示完成，下次换题验证。':split?'可以单独检查「'+skillName(course(),k)+'」。':'先核对这一步，不必连刷。'
 return (m.teachBack?'<div class="roundWhy">'+esc(m.teachBack)+'</div>':'')+exampleFor(m)+'<div class="roundNote">'+title+(good&&m.coachResult?.text?' '+esc(m.coachResult.text):'')+'</div>'+(can?'<div class="chips">'+split+'<button class="chip" onclick="practiceNext('+i+',\''+mode+'\')">'+(mode==='apply'?'试试实际应用':good?'再来一道':'换题再试')+'</button><button class="more" onclick="practiceNext('+i+',\'end\')">今天先到这</button></div>':closeRound(m,i))
}

function practiceHint(c){
 const p=practicePlan(c)
 return p?{action:'short_practice',skill:skillName(c,p.item.adaptive),reason:p.reason,application:!!p.item.applied}:null
}
function explainChoice(m,j){
 const q=m.generated,a=q.options[j],b=q.options[q.key]
 if(m.adaptive==='C'||m.adaptive==='A1'){
  const gap=Number(a)-Number(b)
  if(!Number.isFinite(gap))return ''
  return '你选的数比正确值'+(gap>0?'多':'少')+Math.abs(gap)+'。'+(m.applied?'画出首尾两盏灯，灯的数量比中间的间隔多 1。':'把你选的数代回去，数一数从起点到它一共经过几个状态。')
 }
 if(m.adaptive==='M'&&!m.applied){
  const pair=['00','01','10','11']
  return '你选的接法会输出 '+pair[j]+'，目标是 '+pair[q.key]+'。逐位比较，看看哪一行需要改。'
 }
 if(m.adaptive==='M'&&m.applied)return '你选的通道对应二进制 '+Number(a.slice(1)).toString(2).padStart(2,'0')+'。对比地址位，检查有没有换错顺序。'
 if(m.adaptive==='A2')return '先遮住数字，只看装载端。确定这一拍是写入还是计数，再代数值。'
 if(m.adaptive==='H'&&m.applied)return q.hint+'可以先用这个范围排除选项。'
 if(m.adaptive==='H'&&Number(a)===-Number(b))return '距离大小相同，符号相反。再对照焦内与焦外的像分别在哪一侧。'
 return ''
}
function sessionWords(t){
 const i=activeQuiz()>=0?activeQuiz():msgs().length-1,m=msgs()[i]
 if(m?.ended||m?.advanced||m?.shortResult&&!nextMode(m))return false
 if(!m?.round||! /^(?:暂停|先停|先停在这里|今天先到这|不练了|结束练习)[。！!]*$/.test(t))return false
 $('text').value='';$('text').style.height='';practiceNext(i,'end');return true
}
function practiceReport(c){
 const rounds=c.threads.filter(t=>stateOf(c).enabled||t===c.threads[0]).flatMap(t=>t.msgs.filter(m=>m.round))
 if(!rounds.length)return ''
 const events=coachEvents(c).filter(e=>e.round),cases=events.filter(e=>e.applied&&e.independent)
 const checks=events.filter(e=>e.check&&e.independent)
 const checkLine=checks.length?'<p>分步检查独立答对 '+checks.filter(e=>e.ok).length+' / '+checks.length+'，单独记录。</p>':''
 const ratings=rounds.filter(m=>Number.isInteger(m.interest))
 const sec=Math.round(events.reduce((t,e)=>t+(e.activeMs||0),0)/1000)
 return '<details class="panel"><summary>短练记录 · '+events.length+' 题</summary>'+checkLine+'<p>独立首答 '+events.filter(e=>!e.check&&e.independent&&e.ok).length+' / '+events.filter(e=>!e.check&&e.independent).length+'　·　情境题独立答对 '+cases.filter(e=>e.ok).length+' / '+cases.length+'</p><p>有意思 '+ratings.filter(m=>m.interest===2).length+' 次， 一般 '+ratings.filter(m=>m.interest===1).length+' 次，没兴趣 '+ratings.filter(m=>m.interest===0).length+' 次。</p><small>仅统计主动反馈。'+(sec?'前台答题活跃时间约 '+sec+' 秒。':'')+'未反馈不代表没兴趣。情境题表现不代表长期掌握。</small></details>'
}


