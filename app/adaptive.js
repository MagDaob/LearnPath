// Derive every decision from this course's visible history. No persistent learner labels.
const methods={steps:'分步推演',contrast:'对照辨析'}
const alternatives={
 A1:'两组都从 3 起步。走 4 步会到 7，但写 4 个数只写到 6。\n\n区别在哪里？写下 3 时已经占了一个位置。数状态用位置数，数跳转才用步数。',
 A2:'让沿前输出都为 7，并行输入都为 2，计数使能，清零无效。只改变装载端。\n\n低电平 → 沿后为 2\n高电平 → 沿后为 8\n\n若两次都算成 8，就忽略了装载的优先级。',
 A3:'同样选择 D₁，试着只改一根地址线。\n\nAB = 01 → 010、011\nAC = 01 → 001、011\n\n前者变末位，后者变中间位。地址数字相同，固定的列不同。',
 A4:'比较两根线。输入从 0 变到 1 时，直连输出 01，经过反相器则输出 10。若输出完全没变，应检查是否接了常量。',
 A5:'只增添一个最小项。观察编号 4 和 5。\n\nΣm(1,4) → 10\nΣm(1,4,5) → 11\n\n只有新加入的 5 变为 1。集合中的顺序不会影响结果。',
 O1:'把 1/f = 1/u + 1/v 暂写成 7 = 2 + □。\n\n7 − 2 能还原空格，2 − 7 却不能。对应回去，1/v 必须是 1/f 减去 1/u。',
 O2:'比较两个看起来很像的答案。若 1/v = 1/10 − 1/6 = −1/15，代回检查。\n\nv = −15 → 1/v = −1/15，成立。\nv = −1/15 → 1/v = −15，不成立。',
 O3:'焦距都取 10 cm。物距取 6 cm 时，光线发散，反向延长线交在物侧。换到 15 cm 时，光线在另一侧相交。穿过焦点，决定位置的交线也变了。',
 O4:'同样离透镜 12 cm，能在屏上接到的实像记为 +12 cm，只能沿反向延长线找到的虚像记为 −12 cm。改变的是像的性质，距离大小没有变化。'
}
const steps={
 A1:'从 3 开始写 4 个状态。\n① 起点记为第 1 个。\n② 再走 3 步，依次得到 4、5、6。\n③ 末态 = 起点 + 状态数 − 1 = 6。',
 A2:'① 先确认清零无效。\n② 在上升沿检查低有效装载端。若为低，直接写入并行输入。\n③ 只有不装载时才检查使能。两路使能有效，才在原值上加一。',
 A3:'① 把 D₂ 的编号写成二进制 10。\n② 若选择端是 AC，就把 1、0 填入 ABC 的首尾两列。\n③ 中间的 B 依次填 0、1，得到 100 和 110，即 4 和 6。',
 A4:'① 先按变量从 0 到 1 排列输出。\n② 看两位是否相同，相同就接常量。\n③ 若不同，看第一位。第一位是 1 则接反相，第一位是 0 则直连。',
 A5:'看 F = Σm(1,4)。\n① 先写待查编号 4、5。\n② 逐项查找。4 在集合中，记 1。5 不在，记 0。\n③ 按题目顺序合并成 10。',
 O1:'① 写下薄透镜公式。\n$$\\frac1f=\\frac1u+\\frac1v$$\n② 两边同时减去物距的倒数。\n$$\\frac1v=\\frac1f-\\frac1u$$\n③ 先代焦距，后代物距，保持相减顺序。',
 O2:'① 取公分母 30。\n② 1/10 − 1/6 = 3/30 − 5/30 = −1/15。\n③ 这是 1/v，取倒数后 v = −15。',
 O3:'① 确认物体在透镜左侧。\n② 比较物距和焦距。若物距 6 cm 小于焦距 10 cm，出射光发散。\n③ 沿出射光反向延长，交点在左侧。',
 O4:'① 单独记下距离大小，例如 12 cm。\n② 确认像的性质。虚像按本题约定取负号。\n③ 合并符号和数值，写成 −12 cm。'
}
function episodes(c,k){
 const visible=coachEvents(c),out=[]
 let pending=null
 for(const e of visible){
  if(e.kind||e.applied)continue
  if(e.skill!==k||e.probe){
   if(pending&&e.q?.startsWith('lens-'+k+'-')){pending.blocked=true;pending=null}
   continue
  }
  if(e.diagnosis){
   if(pending&&!pending.later)pending.blocked=true
   pending=null
   if(e.trial&&!e.dismissed)out.push({cause:e,method:e.method})
   continue
  }
  if(e.trial){
   const row=out.find(x=>x.cause.trial===e.trial)
   if(!row||row.first){if(pending)pending.blocked=true;pending=null;continue}
   row.first=e
   row.excluded=e.intervening||e.switched||e.assisted||!e.independent
   if(pending)pending.blocked=true
   pending=(!row.excluded&&e.ok&&row===out.at(-1))?row:null
  }else if(pending){
   const gap=(e.issued??e.time)-pending.first.time
   if(e.q!==pending.first.q&&e.independent&&!e.assisted&&!e.recall&&gap>=dayMs&&e.time-pending.first.time<=7*dayMs)pending.later=e
   else pending.blocked=true
   pending=null
  }
 }
 return out
}
function compareMethods(c,k){
 const rows=episodes(c,k)
 const stats=Object.keys(methods).map(id=>{
  const group=rows.filter(r=>r.method===id)
  const valid=group.filter(r=>r.first&&!r.excluded)
  const retained=valid.filter(r=>r.later)
  return {id,assigned:group.length,n:valid.length,ok:valid.filter(r=>r.first.ok).length,d:retained.length,pass:retained.filter(r=>r.later.ok).length}
 })
 // Conservative heuristic, not an estimate of causal efficacy. Compare two successive successes per trial.
 for(const s of stats){
  const failures=s.n-s.ok
  s.complete=failures+s.d
  s.index=(s.pass+1)/(s.complete+2)
  s.missing=s.ok-s.d
  s.low=(s.pass+1)/(s.n+2)
  s.high=(s.pass+1+s.missing)/(s.n+2)
 }
 const [a,b]=stats
 const [best,other]=a.index>b.index?[a,b]:[b,a]
 const lead=stats.every(s=>s.d>=3&&s.complete>=4)&&best.index-other.index>=.2-1e-10&&best.low>other.high?best:null
 return {rows,stats,lead}
}
function chooseMethod(c,k){
 const {stats,lead}=compareMethods(c,k)
 const [a,b]=stats
 if(lead)return (a.assigned+b.assigned)%4!==3?lead.id:(lead===a?b:a).id
 return a.assigned===b.assigned?(Math.random()<.5?a.id:b.id):a.assigned<b.assigned?a.id:b.id
}
function teachingText(k,method){
 return '### '+skillName(course(),k)+'\n'+(method==='steps'?steps[k]:alternatives[k])+'\n\n换一组条件试试。'
}
function teachSkill(e,item){
 const k=e.skill
 if(!item){add('本项新题已用完，暂不评价讲解效果。\n'+steps[k]);return}
 e.method=chooseMethod(course(),k);e.trial=uid()
 add(teachingText(k,e.method),{...item,issued:Date.now(),trial:e.trial,method:e.method,adaptive:k,u:e.u,followUp:k.startsWith('A'),source:methods[e.method]+' · 待验证'})
}
function switchMethod(i){
 const m=msgs()[i]
 if(busy||!m?.trial||m.pick!=null)return
 m.method=m.method==='steps'?'contrast':'steps'
 m.switched=true;m.assisted=true;m.text=teachingText(m.adaptive,m.method)
 m.source=methods[m.method]+' · 已换讲法';render(false)
}
function learningSignal(c){
 return Object.keys(steps).map(k=>{
  const {rows,stats,lead}=compareMethods(c,k)
  if(!rows.length)return null
  const row=rows.at(-1)
  const state=!row.first?'等待换题验证':row.excluded?'有辅助、切换或插入练习，需另题验证':!row.first.ok?'换题未通过，建议再拆一步':row.later?row.later.ok?'间隔复测通过':'间隔复测未通过':row.blocked||Date.now()-row.first.time>7*dayMs?'缺少可比较的复测':'当场通过，等待间隔复测'
  return {code:k,skill:skills[k][0],hypothesis:'可能需要练习'+skills[k][0],state,last_method:methods[row.method],preferred:lead?methods[lead.id]:null,stats,time:row.cause.time}
 }).filter(Boolean).sort((a,b)=>b.time-a.time)
}
function evidenceTrail(c,row){
 const d=row.cause,events=coachEvents(c)
 const path=d.chain?events.slice(0,events.indexOf(d)+1).filter(x=>x.chain===d.chain):[d]
 return [...path.map((e,i)=>[i||e.check?'分步检查':'原题',e]),['换题验证',row.first],['间隔复测',row.later]].filter(a=>a[1]).map(([label,e])=>'<div class="ref"><small>'+label+'　·　'+labelTime(e.time)+'</small><br>'+esc(e.item||Q[e.q]?.body||'')+'<br><small>选了 '+esc(e.choice)+' · '+(e.ok?'答对':'未通过')+(e.assisted?' · 有辅助':'')+'</small></div>').join('')
}
function learningPanel(c){
 const signals=learningSignal(c)
 if(!signals.length)return ''
 return '<section class="panel learning"><b>讲解效果</b><p>同一步骤，分别看当场换题和隔天复测。</p>'+signals.map(s=>{
  const {rows}=compareMethods(c,s.code),r=rows.at(-1)
  return '<details><summary>'+esc(s.skill)+'<small>'+esc(s.state)+'</small></summary><p>'+(r.first?.switched?'本轮曾换过讲法。':'最近采用「'+s.last_method+'」。')+''+(s.preferred?'下次优先尝试「'+s.preferred+'」。':'证据还不充分，暂不固定讲法。')+'</p>'+strategyBars(s)+'<small>当场通过但缺少有效复测　'+s.stats.reduce((n,x)=>n+x.missing,0)+' 次</small><p>最近的判断依据</p>'+evidenceTrail(c,r)+'<button class="more" onclick="dismissEvidence('+c.events.indexOf(r.cause)+')">排除此判断</button></details>'
 }).join('')+'<small>仅比较独立新题。通过后 24 小时至 7 天内的首次同项复测计入隔天表现。提示、换讲法和插入练习会影响可比性。</small></section>'
}


function pairedRays(){
 return '<div class="paired">'+[6,15].map(n=>'<div>'+lensDraw(focusState(n,10))+'<small>物距 '+n+' cm · '+(n===6?'同侧':'异侧')+'</small></div>').join('')+'</div>'
}
