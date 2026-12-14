// A wrong option suggests a check. Only a second, independent response can support it.
function checkSkill(m){
 if(!m?.round||m.step!==1||m.applied||!m.shortResult?.independent||m.shortResult.ok)return ''
 const q=m.generated
 if(m.adaptive==='C')return 'A1'
 if(m.adaptive==='M')return (m.pick^q.key)===3?'A4':'A3'
 if(m.adaptive==='H')return +q.options[m.pick]===-Number(q.options[q.key])?'O4':'O1'
 return ''
}
function checkItem(c,k){
 if(k!=='A1')return unseenPractice(c,k)
 const used=new Set([...c.events,...c.threads.flatMap(t=>t.msgs)].map(x=>x.q))
 for(let n=0;n<16;n++){
  const q='interval-'+n
  if(used.has(q))continue
  const a=2+n%4,count=4+Math.floor(n/4),b=a+count-1,key=(n*3+2)%4
  const options=[count-1,count+1,count+2];options.splice(key,0,count)
  return {q,u:0,adaptive:k,generated:{body:'只看状态序列。从 '+a+' 逐个加一到 '+b+'，首尾都写下。纸上一共有几个数？',options:options.map(String),key,hint:'先写下起点，再逐个数。',why:Array.from({length:count},(_,i)=>a+i).join('、')+'。相邻的间隔有 '+(count-1)+' 个，加上起点共 '+count+' 个数。'}}
 }
}
function splitStep(i){
 const m=msgs()[i],k=checkSkill(m)
 if(busy||!k||m.advanced||m.ended)return
 const j=msgs().findLastIndex(x=>x.round&&x.pick==null)
 if(j>=0)return focusQuestion(j)
 const item=checkItem(course(),k)
 if(!item)return toast('这一步暂时没有新题。')
 m.advanced=true
 add('先单独试一下「'+skillName(course(),k)+'」。',{...item,flow:m.flow,round:m.round,step:2,rootSkill:m.adaptive,issued:Date.now(),source:'分步检查'})
 render('last')
}
function markCheck(m,e){
 if(!m.rootSkill)return
 e.check=true
 if(!e.independent){e.skipCoach=true;m.checkNote='这次用了提示，暂时无法判断卡在哪一步。';return}
 if(e.ok){m.checkNote='这一步单独做对了。回到综合题，看看能否把步骤连起来。';return}
 e.diagnosis=true
 m.checkNote='这一步也遇到了困难。先看一个例子，休息后再验证。'
 m.coaching=chooseMethod(course(),m.adaptive)
 m.checkId=e.checkId=uid()
}
function checkFeedback(m,i){
 const k=m.adaptive
 if(!m.coaching)return '<div class="roundNote">'+esc(m.checkNote)+'</div>'
 const note=m.coaching==='steps'?steps[k]:alternatives[k]
 const active=!m.checked&&!m.ended&&coachEvents(course()).some(e=>e.checkId===m.checkId&&!e.dismissed&&!e.trial)
 return '<div class="roundWhy"><b>'+methods[m.coaching]+' · '+esc(skillName(course(),k))+'</b><div class="prose">'+prose(note)+'</div>'+(active?'<button class="more" onclick="flipCheck('+i+')">换种讲法</button>':'')+'</div><div class="roundNote">'+esc(m.checkNote)+'</div>'
}
function flipCheck(i){
 const m=msgs()[i]
 if(busy||!m?.coaching||m.checked||m.ended)return
 m.coaching=m.coaching==='steps'?'contrast':'steps';m.mixed=true
 render(false);focusQuestion(i)
}
function verifyCheck(i){
 const m=msgs()[i]
 if(busy||!m?.checkId||m.checked||m.ended)return
 const c=course(),cause=coachEvents(c).find(e=>e.checkId===m.checkId)
 if(!cause||cause.dismissed||cause.trial)return toast('这条记录已失效。')
 const j=msgs().findLastIndex(x=>x.round&&x.pick==null)
 if(j>=0)return focusQuestion(j)
 const item=unseenPractice(c,m.adaptive)
 if(!item)return toast('这一步暂时没有新题。')
 const intervening=coachEvents(c).slice(coachEvents(c).indexOf(cause)+1).some(e=>e.skill===m.adaptive||e.round&&e.round!==m.round)
 m.checked=true
 cause.method=m.coaching;cause.trial=uid()
 add('先不看提示，独立验证刚才的步骤。',{...item,issued:Date.now(),source:'换题验证',trial:cause.trial,method:cause.method,switched:!!m.mixed,intervening,round:uid(),step:1,verifyOnly:true})
 render('last')
}
function checkBar(m,i){
 const retry=m.shortResult.independent&&m.shortResult.ok&&!m.ended&&unseenPractice(course(),m.rootSkill)
 const verify=m.coaching&&!m.checked&&!m.ended&&coachEvents(course()).some(e=>e.checkId===m.checkId&&!e.dismissed&&!e.trial)&&unseenPractice(course(),m.adaptive)
 return checkFeedback(m,i)+(retry?'<div class="chips"><button class="chip" onclick="practiceNext('+i+',\'retry\')">回到综合题</button><button class="more" onclick="practiceNext('+i+',\'end\')">今天先到这</button></div>':closeRound(m,i)+(verify?'<button class="chip" onclick="verifyCheck('+i+')">另开一轮验证</button>':''))
}



function repairWords(t){
 const i=msgs().length-1,m=msgs()[i]
 if(!m?.round||m.ended||m.advanced||m.checked)return false
 const s=t.trim().replace(/[。！!？?]+$/,'')
 if(checkSkill(m)&&/^(拆一步|分步检查)$/.test(s))splitStep(i)
 else if(m.coaching&&/^(换种讲法|换个讲法)$/.test(s))flipCheck(i)
 else if(m.coaching&&s==='另开一轮验证')verifyCheck(i)
 else if(m.rootSkill&&nextMode(m)&&s==='回到综合题')practiceNext(i,'retry')
 else return false
 $('text').value='';$('text').style.height='';return true
}
function stepContext(c){
 const m=c.threads[0].msgs.at(-2)
 if(!m?.round||m.ended||m.advanced||m.checked)return null
 const k=checkSkill(m)
 if(k)return {skill:skillName(c,k),state:'待检查',action:'split'}
 if(!m.rootSkill)return null
 if(m.checkId&&!coachEvents(c).some(e=>e.checkId===m.checkId&&!e.dismissed))return null
 return {skill:skillName(c,m.adaptive),state:!m.shortResult?'检查中':!m.shortResult.independent?'证据不足':m.shortResult.ok?'单步通过':'单步未通过',method:m.coaching?methods[m.coaching]:null}
}

