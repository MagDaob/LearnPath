// Message-level actions, integrated without replacing the course or the original exchange.
let activeRequest=null,editing=-1
function controls(m,i){
 const last=!m.excerpt&&msgs().findLastIndex(x=>x.mine)===i
 if(m.mine)return '<div class="from"><div class="mine">'+esc(m.text)+'</div>'+(last&&!busy&&!m.hasFile?'<button class="revise" aria-label="编辑提问" title="编辑为新分支" onclick="editPrompt('+i+')">'+icon('edit')+'</button>':'')+'</div>'
 const prev=msgs()[i-1], canRetry=!m.notice&&!prev?.excerpt&&prev?.mine&&!prev.hasFile&&i===msgs().length-1&&!busy
 const refs=(m.sources||[]).filter(s=>typeof s==='string'&&/^https:\/\//.test(s)).map((s,j)=>'<a href="'+esc(s)+'" referrerpolicy="no-referrer" target="_blank" rel="noopener noreferrer">来源 '+(j+1)+'</a>').join(' ')
 if(m.daily||m.pathView||m.flow||m.menuFlow||m.chooseFlow||m.missingFlow)return ''
 if(!m.error&&(m.notice||oldNotice.test(m.text||''))&&!m.trace&&!refs)return ''
 return '<div class="msgbar">'+(explainable(m)?'<button class="more" onclick="askMore('+i+')">'+icon('star')+'详细讲解</button>':'')+
 (canRetry?'<button class="more" onclick="again('+(i-1)+')" title="保留原回答，在新分支再次回答">↻ 重新回答</button>':'')+pinButton(m,i)+refs+(m.trace?'<button class="more" onclick="promptTrace('+i+')">请求号</button>':'')+'</div>'
}
function promptTrace(i){prompt('AgentArts 请求号',msgs()[i].trace)}
function clearEdit(){editing=-1;$('editing').hidden=true}
function editPrompt(i){
 if(busy)return
 const input=$('text')
 if(input.value.trim()&&!confirm('用原问题替换当前草稿？'))return
 editing=i;input.value=msgs()[i].text;input.dispatchEvent(new Event('input'));input.focus();$('editing').hidden=false
}
function fork(i){
 if(i<0||!msgs()[i]?.mine)return
 const old=thread()
 course().threads.unshift({id:uid(),parent:old.id,msgs:structuredClone(old.msgs.slice(0,i)),offset:old.offset})
 clearEdit()
}
function again(i){
 if(busy)return
 if(pending.length||$('text').value.trim())return toast('请先处理输入栏中的草稿或附件')
 let prompt=msgs()[i].text;fork(i);sendText(prompt)
}
async function streamAnswer(payload){
 const signal=activeRequest.signal
 const r=await fetch('/stream',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal})
 if(!r.ok||!r.body)throw Error('请检查服务连接。')
 const reader=r.body.getReader(),decoder=new TextDecoder()
 let buffer='',part=''
 while(true){
  const {value,done}=await reader.read()
  buffer+=decoder.decode(value,{stream:!done})
  const lines=buffer.split('\n');buffer=done?'':lines.pop()
  for(let line of lines){
   if(!line.trim())continue
   const obj=JSON.parse(line)
   if(obj.error)throw Object.assign(Error(obj.error),{trace:obj.trace})
   if(obj.done)return obj.done
   if(typeof obj.delta==='string'){
    part+=obj.delta
    let box=$('screen'),follow=box.scrollHeight-box.scrollTop-box.clientHeight<80
    $('live').textContent=part
    if(follow)box.scrollTop=box.scrollHeight
   }
  }
  if(done)throw Error('连接已中断。')
 }
}
function recordPractice(m,j){
 const q=m.custom||Q[m.q]
 const event={q:m.custom?'cloud':m.q,u:m.u??course().unit,time:Date.now(),ok:j===q.key,choice:q.options[j],item:q.body.slice(0,160),assisted:!!(m.hint||m.assisted),independent:false,kind:m.custom?'云端练习':'追问练习',trace:m.trace||'',thread:thread().id}
 course().events.push(event)
}
function evidencePanel(c){
 const a=c.events.filter(e=>e.kind)
 if(!a.length)return ''
 return '<section class="panel"><h3>补充练习 · '+a.length+' 次</h3><small>追问与未独立校验的云端题单独记录，不改变独立首答成绩。</small>'+a.slice(-5).reverse().map(e=>'<div class="evidence"><small>'+esc(e.kind)+' · '+when(e.time)+'</small><div>'+esc(e.item)+'</div><small>你的答案　'+esc(e.choice)+' · '+(e.ok?'与参考一致':'待复查')+(e.assisted?' · 使用辅助':'')+'</small></div>').join('')+'</section>'
}
function infer(t){
 const ref=t.match(/第?\s*([一二三四五六七八九十\d]+)\s*(单元|章|讲|节)/)
 const n=ref?Number(ref[1])||'零一二三四五六七八九十'.indexOf(ref[1]):0
 const u=n?n-1:/选择器|数据端|最小项|D[0-3₀₁₂₃]/i.test(t)?1:/计数器|清零|装载|时钟/.test(t)?0:course().unit
 let action='ask'
 if(/目录|有哪些单元/.test(t))action='list'
 else if(/错题|做错|错在哪|薄弱|复盘/.test(t))action='review'
 else if(/大题|综合题/.test(t)&&!/不要.*大题/.test(t))action='essay'
 else if(/出.{0,6}题|测验|练习|考考|测试|来一道|刷题|换.{0,4}题|再来.{0,4}题|变式题/.test(t)&&!/不要.*题|不出题/.test(t))action='quiz'
 else if(/为什么|为啥|如何|怎么|什么是|区别|取反|不懂|[？?]/.test(t))action='ask'
 else if(ref||/开始学习|从头|下一单元|继续下一节|学.*计数器|学.*选择器|讲.*计数器|讲.*选择器/.test(t))action='lesson'
 return {action,u,ref}
}
function reviewSummary(c){
 const ev=c.events.filter(e=>!e.ok)
 if(!ev.length)return '目前没有记录到答错的客观题。'
 const last=ev.at(-1), prior=c.events.filter(e=>!e.dismissed&&e.u===last.u&&e.route&&e.time>=last.time)[0]
 return '### 最近一次需要复查的题\n'+(last.item||Q[last.q]?.body||'练习题')+'\n\n你的选择　**'+(last.choice||'未记录')+'**\n\n'+(last.kind?'这道题只记作练习，不据此判定掌握情况。':last.why||Q[last.q]?.why||'')+(prior?'\n\n当时的教学建议　'+(L[prior.route]?.[1]||skills[prior.route]?.[1]||'先核对原题'):'')
}
function exactReply(t,u){
 const pin=t.match(/D([0-3₀₁₂₃])/i)
 if(u===1&&pin&&!/Σ|[（(][0-7]/.test(t)){
  let i=Number(pin[1]);if(isNaN(i))i='₀₁₂₃'.indexOf(pin[1])
  const ac=/选.*A.?C|AC.*选/.test(t),variable=ac?'B':'C',pair=ac?[0,1,4,5][i]:2*i
  const j=pair+(ac?2:1),bits=[pair,j].map(k=>[1,2,6,7].includes(k)?1:0)
  const out=['0',variable,'¬'+variable,'1'][2*bits[0]+bits[1]]
  return '## D'+i+' 应接 '+out+'\n按课内例题 F = Σm(1, 2, 6, 7)，选择端为 '+(ac?'AC':'AB')+'。固定地址 **'+i.toString(2).padStart(2,'0')+'**，只改变 '+variable+'。\n\n| '+variable+' | 最小项编号 | 输出 F |\n|---|---|---|\n| 0 | '+pair+' | '+bits[0]+' |\n| 1 | '+j+' | '+bits[1]+' |\n\n'+(out.startsWith('¬')?'两行的输出都和 '+variable+' 相反，所以要取反。':out===variable?'两行的输出都和变量相同，直接连接即可。':'两行输出相同，连接常量即可。')
 }
 if(u===0&&/为什么.*7|为什么.*8|怎么.*模|为什么.*减/.test(t))return '从 0 起算，0 本身占一个状态。对于连续计数，$Q_{末}=Q_{起}+N-1$。模 8 从 0 开始，末态是 **7**。同步装载要提前准备，下一上升沿直接回到 0。'
 return ''
}
function prose(t){
 const inline=s=>s.split(/(\$\$[^$]+\$\$|\$[^$]+\$|\\\(.+?\\\)|\\\[.+?\\\])/g).map((v,i)=>i%2?formulaMarkup(v.replace(/^\${1,2}|\${1,2}$|^\\[(\[]|\\[)\]]$/g,'')):rich(v)).join('')
 const lines=String(t).replace(/\$\$([\s\S]*?)\$\$/g,(_,x)=>'$$'+x.replace(/\n/g,' ')+'$$').split('\n'),out=[]
 const cells=x=>x.trim().replace(/^\||\|$/g,'').split('|').map(v=>v.trim())
 for(let i=0;i<lines.length;i++){
  let x=lines[i]
  if(x.includes('|')&&lines[i+1]?.includes('|')&&cells(lines[i+1]).every(a=>/^:?-{3,}:?$/.test(a))){
   const row=(s,k)=>'<tr>'+cells(s).map(a=>'<'+k+'>'+inline(a)+'</'+k+'>').join('')+'</tr>'
   let html='<div class="tablebox"><table>'+row(x,'th');i++
   while(lines[i+1]?.includes('|'))html+=row(lines[++i],'td')
   out.push(html+'</table></div>')
  }else out.push(inline(x))
 }
 return out.join('\n').replace(/<\/h([23])>\n/g,'</h$1>').replace(/<\/div>\n\n/g,'</div>')
}


