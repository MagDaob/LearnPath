// Reuse the subject shelf's first-attempt rules before applying time filters.
function historyBuckets(c,span,now=Date.now()){
 const width=span===28?4:1,today=Date.parse(localDate(now))
 const dates=Array.from({length:7},(_,i)=>{
  const day=n=>new Date(today-dayMs*n).toISOString().slice(0,10)
  return {start:day((7-i)*width-1),end:day((6-i)*width),events:[],hits:0}
 })
 const previous=[]
 for(const e of firstAttempts(c,coachEvents(c))){
  if(!Number.isFinite(e.time)||e.time>now)continue
  const age=(today-Date.parse(localDate(e.time)))/dayMs
  if(age>=span&&age<2*span)previous.push(e)
  if(age<0||age>=span)continue
  const d=dates[6-Math.floor(age/width)]
  d.events.push(e);if(e.ok)d.hits++
 }
 const current=dates.flatMap(d=>d.events)
 const groups=new Map()
 for(const [list,period] of [[current,'recent'],[previous,'previous']]){
  for(const e of list){
   const k=codeOf(e)
   if(!groups.has(k))groups.set(k,{k,name:skillName(c,k),recent:[],previous:[]})
   groups.get(k)[period].push(e)
  }
 }
 const skillsNow=[...groups.values()].filter(g=>g.recent.length)
 const wrong=g=>g.recent.filter(e=>!e.ok).length
 skillsNow.sort((a,b)=>wrong(b)-wrong(a)||b.recent.length-a.recent.length)
 return {dates,current,previous,skillsNow}
}
function groupMeter(a,b){
 const pct=b?Math.round(a*100/b):0
 return '<span class="rateTrack"><i style="width:'+pct+'%"></i></span>'
}
function strategyBars(s){
 return '<div class="strategyBars">'+s.stats.map(x=>'<b>'+methods[x.id]+'</b>'+[['当场',x.ok,x.n],['隔天',x.pass,x.d]].map(([title,a,b])=>'<div><small>'+title+'</small>'+groupMeter(a,b)+'<small>'+(b?a+' / '+b:'未测')+'</small></div>').join('')).join('')+'</div>'
}
function profileChart(span=7,selected=-1){
 const c=course(),{dates,current,skillsNow}=historyBuckets(c,span)
 const max=Math.max(1,...dates.map(x=>x.events.length))
 const count=current.length,correct=current.filter(e=>e.ok).length
 const spanLabel=x=>x.slice(5).replace('-','/')
 const range=d=>spanLabel(d.start)+(span===28?' – '+spanLabel(d.end):'')
 const d=dates[selected]
 const identity=stateOf(c).enabled?'本课全部对话':'仅当前对话'
 let output='<div class="activityTop"><b>独立首答</b><div>'+[7,28].map(n=>'<button aria-pressed="'+(n===span)+'" onclick="refreshProfile('+n+')">'+n+' 天</button>').join('')+'</div></div>'
 if(!count)return output+'<p>近 '+span+' 天没有独立首答记录。</p><small>'+identity+' · 用提示或重复作答不计入。</small><br><button class="chip" onclick="showDaily()">查看今日计划</button>'
 output+='<div class="activityTotals"><strong>'+correct+' / '+count+'</strong><span>答对题数</span><small>'+identity+'</small></div>'
 output+='<div class="activityColumns">'+dates.map((v,i)=>{
  const n=v.events.length
  const part=(value,cls)=>'<i class="'+cls+'" style="height:'+value/max*100+'%"></i>'
  return '<button aria-label="'+range(v)+'，答对 '+v.hits+' 题，共 '+n+' 题" aria-pressed="'+(i===selected)+'" onclick="refreshProfile('+span+','+(i===selected?-1:i)+')"><small>'+(n||'–')+'</small><span>'+part(n-v.hits,'miss')+part(v.hits,'hit')+'</span><small>'+(span===7&&i===6?'今天':+v.start.slice(-2)+'日')+'</small></button>'
 }).join('')+'</div><div class="activityKey"><span>答对</span><span>答错</span><small>'+(span===7?'点日期看题目':'每列 4 天 · 点列查看')+'</small></div>'
 if(d)output+='<div class="periodDetail"><b>'+range(d)+' · '+(d.events.length?'答对 '+d.hits+' / '+d.events.length:'无独立首答')+'</b>'+d.events.slice().reverse().map(e=>'<p>'+esc(e.item||Q[e.q]?.body||skillName(c,codeOf(e)))+'<br><small>'+esc(e.choice||'未记录')+' · '+(e.ok?'答对':'答错')+'</small></p>').join('')+'</div>'
 const available=trails(c).map(s=>s.k)
 output+='<div class="activityTop"><b>分项表现</b><small>按错题数排序</small></div>'+skillsNow.map(g=>{
  const a=g.recent.filter(e=>e.ok).length,b=g.recent.length
  const prior=g.previous.filter(e=>e.ok).length
  const compare=b>=3&&g.previous.length>=3?'前 '+span+' 天答对 '+prior+' / '+g.previous.length+'。本期与上期的题目难度可能不同。':'两期各有 3 道独立首答后显示对比。'
  return '<details class="skillBreak"><summary><span>'+esc(g.name)+'</span><small>'+a+' / '+b+'</small></summary>'+groupMeter(a,b)+'<p>'+compare+'</p>'+g.recent.filter(e=>!e.ok).slice(-3).reverse().map(e=>'<p>'+esc(e.item||Q[e.q]?.body||'')+'<br><small>上次选择　'+esc(e.choice)+'</small></p>').join('')+(available.includes(g.k)?'<button class="chip" onclick="goCoach(\''+g.k+'\')">练习这一项</button>':'')+'</details>'
 }).join('')
 return output+'<small>仅统计所选时段内的新题表现。掌握估计另按最近 30 题计算。</small>'
}
function refreshProfile(span,i=-1){
 const box=$('activity')
 box.innerHTML=profileChart(span,i)
 const target=i>=0?box.querySelectorAll('.activityColumns button')[i]:box.querySelector('[aria-pressed=true]')
 target?.focus({preventScroll:true})
}

