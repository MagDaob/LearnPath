function quizData(m){if(m?.skipped)return null;return m?.generated||m?.custom||Q[m?.q]}
function quizContext(m){
 const item=quizData(m)
 if(!item)return null
 const shown=m.pick!=null&&!m.deferred
 return {body:item.body.slice(0,1200),options:item.options.map(x=>String(x).slice(0,240)),picked:m.pick>=0?'ABCD'[m.pick]:null,feedback:shown?String(item.why||'').slice(0,650):undefined,waiting_for_probe:!!m.deferred}
}
function recentTurns(c){
 return c.threads[0].msgs.slice(0,-1).filter(m=>!m.error&&!m.notice).slice(-8).map(m=>({
  role:m.mine?'student':'tutor',text:m.text.slice(0,1000),...(quizData(m)?{quiz:quizContext(m)}:{})
 }))
}
function activeQuiz(){
 const list=msgs(),last=list.at(-1)
 const i=last?.resumeQuiz??list.length-1
 return quizData(list[i])&&list[i].pick==null?i:-1
}
function submitChoice(t){
 const match=t.normalize('NFKC').replace(/\s/g,'').match(/^(?:我选(?:择)?|答案(?:是|为)?|选项|选)?:?([a-d])(?:项)?[。.!！]?$/i)
 const i=activeQuiz()
 if(!match||i<0)return false
 $('text').value='';$('text').style.height=''
 const count=msgs().length
 answer(i,'ABCD'.indexOf(match[1].toUpperCase()))
 if(msgs().length===count){
  focusQuestion(i)
 }
 return true
}
function quizFollow(t){
 const s=t.normalize('NFKC').replace(/\s/g,'').replace(/^(?:请|那)/,'').replace(/[?。!.]+$/,'')
 const hintOnly=/^(?:给我|给个|来个|给)?(?:一点|点|一个)?提示(?:一下)?$/.test(s)
 const previous=/^(?:上一题|上道题|刚才那题)/.test(s)
 const asksWhy=/^(?:上一题|上道题|刚才那题|这道题|这题|我)?(?:为什么(?:选[A-D]|不选[A-D]|是[A-D]|错了|错|对了)?|哪里错了|错在哪|怎么做|怎么解|怎么选|怎么错了|怎么计算|选错了吗|讲讲这题|解释一下这道题|解析这道题)$/i.test(s)
 if(!hintOnly&&!asksWhy)return false
 const list=msgs(),last=list.at(-1),open=activeQuiz()
 let i=open>=0?open:last?.replyQuiz??list.length-1
 if(previous||(!hintOnly&&list[open]?.probe&&/错/.test(s))){
  i=list.findLastIndex(m=>quizData(m)&&m.pick>=0)
 }else if(!hintOnly&&last?.essay&&list.at(-2)?.pick>=0)i=list.length-2
 const m=list[i],q=quizData(m)
 if(!q||m.closed||hintOnly&&m.pick!=null)return false
 if(s==='为什么'&&m.pick==null&&m.lab!=null)return false
 $('text').value='';$('text').style.height=''
 add(t,{mine:true})
 const link={replyQuiz:i,noDetail:true,...(open>=0?{resumeQuiz:open}:{})}
 if(m.deferred){
  add('原题的解析会在分步检查完成后显示。可以继续输入当前题的选项，也可以在题卡点“直接看解析”。',{...link,notice:true})
 }else if(m.pick==null){
  if(q.hint)m.hint=true
  add(q.hint||'这道题还没有提示。可以先选一个答案，再核对解析。',{...link,source:'本题提示'})
 }else{
  const letter=s.match(/(?:选|是)([A-D])/i)?.[1].toUpperCase()
  const choice=letter&&letter!=='ABCD'[q.key]?letter+' 项是「'+q.options['ABCD'.indexOf(letter)]+'」。':''
  const selected=m.pick>=0?'你选了 '+ 'ABCD'[m.pick]+'。':''
  add(selected+choice+'参考答案是 **'+'ABCD'[q.key]+' · '+q.options[q.key]+'**。\n\n'+(q.why||'这道题暂时没有更多解析。'),{...link,source:m.custom?'云端题目 · 参考解析':'本题解析'})
 }
 render('last');return true
}
