// Each skill has its own trail. Recognition and independent transfer are kept separate.
const dayMs=86400000
const skills={
 A1:['状态数与末态','先列出起点，前进 N−1 步。'],
 A2:['同步装载时机','先判断装载端，再判断计数使能。'],
 A3:['选择变量分组','固定两位地址，只改变剩余变量。'],
 A4:['输出对与取反','按剩余变量从 0 到 1 的顺序比较输出。'],
 A5:['最小项判断','先核对编号是否属于最小项集合。'],
 C:['计数器综合应用','先核对起点、末态与装载值。'],
 M:['选择器综合应用','分开检查地址映射与变量关系。']
}
function targeted(code,id){
 const key=(id*3+Math.floor(id/4)+1)%4
 function pack(body,correct,others,why){
  const options=others.map(String);options.splice(key,0,String(correct))
  return {body,options,key,hint:skills[code][1],why}
 }
 if(code==='A1'||code==='C')return variant(0,id)
 if(code==='M')return variant(1,id)
 if(code==='A2'){
  const state=4+id%10,input=(id*3+1)%4,active=Math.floor(id/10)%2===0
  const correct=active?input:state+1
  return pack('74LS161A 当前输出为 '+state+'，清零无效，计数使能有效。低有效装载端的电平为 '+(active?'0':'1')+'，并行输入为 '+input+'。下一上升沿后输出是多少？',correct,[state,active?state+1:input,state+2],active?'装载端为低，沿后直接写入 '+input+'，不会先计数。':'装载端为高，不装载。正常计数得到 '+correct+'。')
 }
 const addr=id%4,mode=Math.floor(id/4)%3,sel=['AB','AC','BC'][mode],v=['C','B','A'][mode]
 const first=[addr*2,[0,1,4,5][addr],addr][mode],second=first+[1,2,4][mode]
 if(code==='A3'){
  const pair=(a,b)=>a+'、'+b
  const list=[0,1,2,3].map(i=>{let k=[2*i,[0,1,4,5][i],i][mode];return pair(k,k+[1,2,4][mode])})
  const correct=list.splice(addr,1)[0]
  return pack('最小项按 ABC 从高位到低位编号。选择端依次接 '+sel+'，选中 D'+addr+' 时，按 '+v+' 从 0 到 1 的顺序，对应哪两个编号？',correct,list,'固定 '+sel+'='+addr.toString(2).padStart(2,'0')+'，只让 '+v+' 变化，得到 '+correct+'。')
 }
 const pair=['10','01','00','11'][(id+Math.floor(id/4))%4]
 if(code==='A4'){
  const i=parseInt(pair,2),values=['0',v,'¬'+v,'1'],correct=values.splice(i,1)[0]
  return pack('四选一选择器输出不反相，地址为 '+sel+'。固定 D'+addr+' 的地址，'+v+' 从 0 到 1 时目标输出依次为 '+pair[0]+'、'+pair[1]+'。D'+addr+' 接什么？',correct,values,'按 00、01、10、11 的顺序，四种接法分别是 0、'+v+'、¬'+v+'、1。此处接 '+correct+'。')
 }
 const items=[0,1,2,3,4,5,6,7].filter(k=>k===first?pair[0]==='1':k===second?pair[1]==='1':(k+id)%2===0)
 return pack('F = Σm('+items.join(', ')+')。编号 '+first+' 和 '+second+' 对应的两个输出依次是什么？',pair,['00','01','10','11'].filter(x=>x!==pair),'编号 '+first+(pair[0]==='1'?' 在':' 不在')+'集合内，编号 '+second+(pair[1]==='1'?' 在':' 不在')+'集合内。输出对是 '+pair+'。')
}
function codeOf(e){return e.skill||(e.q.startsWith('src-')?'S'+e.u:e.u?'M':'C')}
function skillName(c,k){
 if(skills[k])return skills[k][0]
 return chapters(c)[Number(k.slice(1))]?.title||'讲义练习'
}
function coachEvents(c){
 return stateOf(c).enabled?c.events:c.events.filter(e=>e.thread===c.threads[0].id)
}
function trails(c,now=Date.now()){
 const dict=new Map()
 for(const e of coachEvents(c)){
  if(e.kind||e.skipCoach||!e.q||e.probe||e.diagnosis&&e.dismissed)continue
  if(!e.independent&&!e.assisted&&!e.diagnosis&&!e.recall)continue
  const k=codeOf(e)
  let s=dict.get(k)||{k,u:e.u,n:0,correct:0,stage:0,due:0,success:0,reason:'',name:skillName(c,k),trail:[]}
  if(e.independent){s.n++;if(e.ok)s.correct++}
  s.trail.push(e)
  if(e.assisted||!e.ok||e.diagnosis){
   s.stage=0;s.due=0;s.success=0;s.delayNew=0;s.repeats=0;s.reason=e.assisted?'上次使用了提示，需要独立验证。':e.diagnosis?'追问提示这一步可能有困难，换个条件再验证。':'上次独立作答未通过，建议先复查这一步。'
  }else if(e.independent||e.recall){
   const late=s.due>0&&e.time>=s.due
   if(e.recall)s.repeats=(s.repeats||0)+1
   if(late)s.verifyAfter=s.due
   if((late||s.stage===4&&!s.delayNew)&&e.independent&&!e.recall&&(e.issued??e.time)>=s.verifyAfter)s.delayNew=(s.delayNew||0)+1
   if(!s.due&&!s.success){s.stage=1;s.due=e.time+dayMs}
   else if(late){s.stage++;s.due=s.stage===2?e.time+3*dayMs:s.stage===3?e.time+7*dayMs:0}
   s.success++
   s.reason=s.stage===4?(s.delayNew?'已通过间隔新题。':'已完成原题复习，尚未验证间隔新题。'):e.recall?'原题已复做，仍需新题验证。':late?'本次间隔练习通过。':'已独立答对，等待延迟验证。'
  }
  s.time=e.time;dict.set(k,s)
 }
 return [...dict.values()].map(s=>{
  const due=s.due&&s.due<=now
  s.rank=due?0:s.stage===0?1:s.due?2:3
  s.status=due?'到期复测':s.stage===0?'待巩固':s.stage===4?(s.delayNew?'完成本轮':'待新题验证'):'待复测'
  if(due)s.reason='已到复习时间，先尝试不看提示独立作答。'
  return s
 }).sort((a,b)=>a.rank-b.rank||(a.rank===1?Number(!a.k.startsWith('A'))-Number(!b.k.startsWith('A')):0)||(a.due||a.time)-(b.due||b.time))
}
function coachSummary(c){
 return trails(c).slice(0,6).map(s=>({skill:s.name,stage:s.status,independent:s.n,correct:s.correct,next_due:s.due,delayed_new:s.delayNew||0,repeats:s.repeats||0,reason:s.reason}))
}
function labelTime(t){return new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}
function coachPanel(c){
 const rows=trails(c)
 if(!rows.length)return ''
 return '<section class="panel focusPanel"><div class="row"><b>复习安排</b><small>按需练习，不自动打断对话</small></div>'+rows.map(s=>{
  const recent=s.trail.at(-1)
  return '<div class="focusRow"><div class="row"><b>'+esc(s.name)+'</b><span class="level '+['blue','gold','neutral','jade'][s.rank]+'">'+s.status+'</span></div><p>'+s.reason+'</p><small>独立首答 '+s.correct+' / '+s.n+(s.due?'　·　'+labelTime(s.due):'')+'</small><div class="row"><details><summary>查看依据</summary>'+s.trail.slice(-4).reverse().map(e=>'<div class="ref"><small>'+labelTime(e.time)+' · '+(e.assisted?'有辅助':e.diagnosis?'诊断线索':e.recall?'原题复做':'独立首答')+'</small><div>'+esc(e.item||Q[e.q]?.body||e.q)+'</div><small>'+esc(e.choice||'')+' · '+(e.ok?'答对':'待复查')+'</small>'+(e.diagnosis?'<button class="more" onclick="dismissEvidence('+c.events.indexOf(e)+')">这条判断不准确</button>':'')+'</div>').join('')+'</details><button class="chip" onclick="goCoach(\''+s.k+'\')">'+(s.rank===0?'开始复测':'换题练习')+'</button></div></div>'
 }).join('')+'<small>间隔按 1、3、7 天依次安排。提前做对不推迟复测，使用提示或答错需重新验证。</small></section>'
}
function drill(c,s){
 const k=s.k
 const pending=c.threads.filter(t=>stateOf(c).enabled||t===thread()).flatMap(t=>t.msgs.filter(m=>m.adaptive===k&&m.pick==null).map(m=>({t,m})))[0]
 if(pending){add('这项练习还有一道题没完成。',{resumeId:pending.t.id});return}
 const used=new Set(c.threads.flatMap(t=>t.msgs.map(m=>m.q)))
 for(const e of c.events)used.add(e.q)
 let item
 if(lensSkills[k])item=freshLens(k)
 else if(k.startsWith('S')){
  const pool=sourceQuiz(c).filter(q=>q.u===s.u)
  const q=pool.find(q=>!used.has('src-'+q.ref))||pool.find(q=>'src-'+q.ref===s.trail.at(-1).q)||pool[0]
  if(q)item={q:'src-'+q.ref,generated:q}
 }else{
  const count={C:40,M:64,A1:40,A2:20,A3:12,A4:12,A5:12}[k]
  for(let i=0;i<count;i++){
   const id=k==='A1'||k==='C'?'gen0-'+i:k==='M'?'gen1-'+i:'target-'+k+'-'+i
   if(!used.has(id)){item={q:id,generated:targeted(k,i)};break}
  }
 }
 if(!item){add('本项暂时没有未见过的题。可以查看先前解析或补充题库。');return}
 const repeat=used.has(item.q)
 const recent=s.trail.at(-1)
 if(recent?.trial&&!recent.ok&&!recent.diagnosis&&steps[k]){
  const change=recent.method==='steps'?'contrast':'steps'
  add(teachingText(k,change),{...item,adaptive:k,issued:Date.now(),u:s.u,source:'换个角度 · '+methods[change]});return
 }
 add('### '+s.name+'\n'+s.reason+(repeat?' 本节暂时没有新题，原题复做不计入独立成绩。':''),{...item,adaptive:k,issued:Date.now(),recall:repeat,u:s.u,source:s.rank===0?'延迟复测':'针对练习'})
}
function focusQuestion(i){
 const card=$('feed').children[i],m=msgs()[i]
 if(!card)return
 if(m?.round&&m.shortResult){
  const end=card.querySelector('.roundDone + .chip')||card.querySelector('.roundDone,.roundNote + .chips')||card.querySelector('.roundNote')
  if(end)end.scrollIntoView({block:'nearest'})
  return
 }
 card.querySelector('.quiz')?.scrollIntoView({block:'center'})
}
function dismissEvidence(i){
 const e=course().events[i]
 if(!e?.diagnosis||!confirm('不再依据这条诊断安排练习？原始作答会保留。'))return
 e.dismissed=true;render(false);toast('已排除这条诊断，保留原始答题记录')
}
function goCoach(k){
 if(busy)return
 const s=trails(course()).find(x=>x.k===k)
 if(!s)return
 const existing=course().threads.find(t=>(stateOf(course()).enabled||t===thread())&&t.msgs.some(m=>m.adaptive===k&&m.pick==null))
 view=0
 if(existing){resume(course().threads.indexOf(existing));focusQuestion(msgs().findIndex(m=>m.adaptive===k&&m.pick==null));return}
 drill(course(),s);render('last')
}
function coachRequest(t){
 if(!/^(?:今天|帮我|给我|来个|开始|我要|我想|请|来一轮|做)?(?:自适应练习|针对练习|专项巩固|复习计划|复习安排|复习什么|该复习什么|练薄弱点|推荐练习|复测|错题重练|巩固一下)[。？！?！]?$/.test(t.trim()))return false
 const c=course(),rows=trails(c)
 if(!rows.length){
  if(c.builtin)add('先做一道独立题，看看哪一步需要练习。',{q:c.unit?'m':'c',u:c.unit})
  else if(!nextSource(c))add('本课还没有可判分的题目。可以补充含答案的讲义。')
 }else if(/计划|安排|什么/.test(t)||rows[0].rank>1&&/复测/.test(t)){
  add(rows.slice(0,4).map(s=>'**'+s.name+'**　'+s.status+(s.due?' · '+labelTime(s.due):'')+'\n'+s.reason).join('\n\n'),{source:'本课复习',recommended:rows[0].k})
 }else drill(c,rows[0])
 return true
}
function giveUp(i){
 const m=msgs()[i];if(!m?.probe||m.pick!=null||busy)return
 m.closed=true;m.pick=-1
 reveal(m.chain)
 add('这次不推断错因。\n'+(m.lensCheck?msgs().find(x=>x.chain===m.chain).generated.why:Q[m.u?'m':'c'].why),{source:'直接解析'})
 render('last')
}
function reveal(chain){if(chain)for(const m of msgs())if(m.chain===chain)m.deferred=false}
function actionBar(m){
 if(m.recommended)return '<button class="chip" onclick="goCoach(\''+m.recommended+'\')">练习这一项</button>'
 if(!m.coachResult)return ''
 const x=m.coachResult
 return '<div class="coachResult"><span>'+esc(x.text)+'</span>'+(x.retry?'<button class="chip" onclick="goCoach(\''+x.k+'\')">再练一题</button>':'')+'</div>'
}
function outcome(m,e){
 if(!e||e.kind||e.skipCoach||e.probe||(!e.independent&&!e.assisted&&!e.recall))return
 const s=trails(course()).find(x=>x.k===codeOf(e));if(!s)return
 m.coachResult={text:s.stage===0?(e.assisted?'使用了辅助，待独立验证':'已加入巩固练习'):s.due?(e.recall?'原题复做 · ':'')+'下次复测　'+labelTime(s.due):s.reason,retry:s.stage===0,k:s.k}
}


