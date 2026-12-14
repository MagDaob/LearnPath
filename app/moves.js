// Both the workflow and local continuation see only valid actions on this turn.
function teachingMoves(){
 const list=msgs()
 let i=list.length-1
 if(list[i]?.mine)i--
 const v=list[i]
 i=v?.resumeQuiz??v?.replyQuiz??v?.resumeFlow??v?.moveRef??i
 const m=list[i],f=m?.flow,options=[]
 const offer=(code,label)=>options.push({code,label})
 let state='none'
 if(!m||m.advanced||m.skipped||m.ended||m.closed)return {state,i,options}
 if(quizData(m)&&m.pick==null){
  state='unanswered'
  offer('return_question','回到这道题')
  if(!m.hint&&quizData(m).hint)offer('give_hint','先看提示')
 }else if(m.round&&m.shortResult){
  state=!m.shortResult.ok?'incorrect':m.shortResult.independent?'independent':'assisted'
  const k=checkSkill(m)
  if(k&&checkItem(course(),k))offer('check_step',({A1:'数一遍状态',A3:'找出地址位',A4:'对照输出',O4:'判断正负号',O1:'把公式移项'})[k]||'检查这一步')
  const mode=nextMode(m)
  if(mode&&unseenPractice(course(),m.rootSkill||m.adaptive,mode==='apply'||m.applied))
   offer(mode==='apply'?'apply_item':'retry_item',mode==='apply'?'试试实际应用':m.rootSkill?'回到综合题':'换一道题')
  if(!options.length)state='round_done'
 }else if(f){
  state=f.silent?'listening':'reading'
  if(f.j+1<f.total)offer('next_part',segments(course(),f.i)[f.j+1]?.example?'看例题':'接着讲')
  if(!f.silent&&newFor(f))offer('chapter_item','试一道本章题')
 }else if(m.dayTask?.type==='read'){
  state='reading'
  if(m.moreAt)offer('next_page','继续阅读')
  else if(sameUnitCheck(m))offer('read_check','读完了，试一题')
 }
 return {i,state,options}
}
function runMove(i,code){
 const s=teachingMoves()
 if(busy||s.i!==i||!s.options.some(a=>a.code===code))return
 const m=msgs()[i]
 switch(code){
 case 'return_question':
  if(activeQuiz()!==i){add('这题还没答，可以接着做。',{resumeQuiz:i,notice:true});render(false)}
  focusQuestion(i);break
 case 'give_hint':
  if(activeQuiz()!==i)add('看提示后再试一次。',{resumeQuiz:i,notice:true})
  hint(i);focusQuestion(i);break
 case 'check_step':splitStep(i);break
 case 'retry_item':practiceNext(i,'retry');break
 case 'apply_item':practiceNext(i,'apply');break
 case 'next_part':outlineClick(i,'next');break
 case 'chapter_item':outlineClick(i,'test');break
 case 'next_page':readPath(m.readUnit,m.moreAt);break
 case 'read_check':readThenTry(i);break
 }
}
function recommendation(m,i){
 if(!m.moveCode||i!==msgs().length-1)return ''
 const s=teachingMoves(),a=s.options.find(v=>v.code===m.moveCode)
 if(s.i!==m.moveRef||!a)return ''
 return '<div class="chips"><button class="chip" onclick="runMove('+s.i+',\''+a.code+'\')">'+esc(a.label)+'</button></div>'
}
function workflowMove(result,context){
 const s=teachingMoves()
 const a=s.options.find(x=>x.code===result.widget)
 if(!a||context?.missing||context?.listen_only&&s.state!=='listening')return false
 const m=msgs()[s.i]
 if(context?.index!=null&&context.index!==(m.flow?.i??m.u))return false
 const reply=s.state==='unanswered'?(a.code==='give_hint'?'需要一点线索时，再点开提示。':'原题还在，可以接着答。'):result.answer
 add(reply,{moveRef:s.i,moveCode:a.code,source:'AgentArts',trace:result.trace,noDetail:true})
 return true
}
function localMove(t){
 if(!/^(继续吧?|接着|下一步|然后呢|接下来呢)[。！!?？]*$/.test(t))return false
 const s=teachingMoves(),a=s.options[0],m=msgs()[s.i]
 if(!a||m?.reading||m?.flow&&!m.q||m?.dayTask?.type==='read'&&a.code==='read_check')return false
 $('text').value='';$('text').style.height=''
 if(a.code==='return_question'){
  runMove(s.i,a.code)
  toast('这道题还没答，可以直接选，也可以先看提示。')
 }else runMove(s.i,a.code)
 return true
}

