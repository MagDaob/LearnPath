function formulaMarkup(src){
 if(src.length>800)return esc(src)
 const symbols={times:'×',cdot:'·',pi:'π',alpha:'α',beta:'β',gamma:'γ',theta:'θ',lambda:'λ',Delta:'Δ',delta:'δ',sigma:'σ',mu:'μ',phi:'φ',omega:'ω',eta:'η',partial:'∂',sum:'∑',int:'∫',infty:'∞',le:'≤',ge:'≥',leq:'≤',geq:'≥',neq:'≠',to:'→',pm:'±',sin:'sin ',cos:'cos ',tan:'tan ',arcsin:'arcsin ',log:'log ',ln:'ln ',approx:'≈',circ:'°',left:'',right:'',quad:'　',div:'÷'}
 let cursor=0
 function atom(depth){
  if(depth>20||cursor>=src.length)throw Error('invalid')
  let c=src[cursor++]
  if(c==='{'){
   let out=''
   while(cursor<src.length&&src[cursor]!=='}')out+=atom(depth+1)
   if(src[cursor++]!=='}')throw Error('missing brace')
   return out
  }
  if(c==='}')throw Error('brace')
  if(c==='^'||c==='_'){
   let tag=c==='^'?'sup':'sub'
   return '<'+tag+'>'+atom(depth+1)+'</'+tag+'>'
  }
  if(c!=='\\')return esc(c)
  if(src[cursor]===','){cursor++;return ' '}
  let cmd=src.slice(cursor).match(/^[a-zA-Z]+/)?.[0]
  if(!cmd)throw Error('unknown')
  cursor+=cmd.length
  if(Object.hasOwn(symbols,cmd))return symbols[cmd]
  while(src[cursor]===' ')cursor++
  if(['frac','dfrac','tfrac'].includes(cmd))return '<span class="frac"><span>'+atom(depth+1)+'</span><span>'+atom(depth+1)+'</span></span>'
  if(cmd==='sqrt')return '√<span class="rad">'+atom(depth+1)+'</span>'
  if(cmd==='overline'||cmd==='bar')return '<span class="over">'+atom(depth+1)+'</span>'
  if(['mathrm','text'].includes(cmd))return atom(depth+1)
  throw Error('unsupported')
 }
 try{
  let result=''
  while(cursor<src.length)result+=atom(0)
  return '<span class="formula">'+result+'</span>'
 }catch{return esc(src)}
}
function collectStudy(c){
 const entries=coachEvents(c),ids=new Set(),wrong=[]
 for(const e of entries.slice().reverse()){
  if(e.ok||e.kind||e.probe||e.diagnosis||e.dismissed||ids.has(e.q))continue
  if(!e.item&&!Q[e.q])continue
  const message=c.threads.find(t=>t.id===e.thread)?.msgs.find(m=>m.q===e.q&&m.pick!=null)
  if(message?.deferred)continue
  const item=message?.generated||Q[e.q]
  wrong.push({answer:item?.options?.[item.key]!=null?String.fromCharCode(65+item.key)+' · '+item.options[item.key]:'',body:e.item||item.body,options:item?.options||[],choice:e.choice||'未记录',why:e.why||item?.why||'请核对讲义',assisted:!!e.assisted})
  ids.add(e.q)
  if(wrong.length===10)break
 }
 const notes=stateOf(c).items.filter(v=>stateOf(c).enabled||v.tid===thread().id).slice(0,8).map(v=>v.text)
 const next=trails(c).slice(0,6).map(s=>({name:s.name,reason:s.reason,status:s.status,when:s.due?when(s.due):''}))
 const exps= c.threads.filter(v=>stateOf(c).enabled||v===thread()).flatMap(t=>t.msgs.filter(m=>m.optic).map(m=>m.optic)).filter((v,i,a)=>a.indexOf(v)===i)
 return {name:c.name,date:new Date().toLocaleDateString('zh-CN'),wrong,notes,next,exps}
}
function studyBody(s){
 const blocks=[]
 if(s.next.length)blocks.push('<h2>复习顺序</h2>'+s.next.map(v=>'<section><b>'+esc(v.name)+' · '+esc(v.status)+'</b><p>'+esc(v.reason)+' '+esc(v.when)+'</p></section>').join(''))
 if(s.notes.length)blocks.push('<h2>收藏摘录</h2>'+s.notes.map(v=>'<section>'+prose(v)+'</section>').join(''))
 if(s.exps.length)blocks.push('<h2>实验回顾</h2>'+s.exps.map(k=>'<section>'+(k==='lens'?'凸透镜　'+formulaMarkup('\\frac{1}{f}=\\frac{1}{u}+\\frac{1}{v}')+'<p>焦距 10 cm，物距分别取 6、10 和 30 cm。比较像的位置与正倒。</p>':'界面折射　'+formulaMarkup('n_1\\sin i=n_2\\sin r')+'<p>玻璃射向空气时，比较入射角为 30°、临界角与 50° 时的光路。</p>')+'</section>').join(''))
 if(s.wrong.length){
  blocks.push('<h2>独立重做</h2>'+s.wrong.map((q,i)=>'<section class="question"><b>'+(i+1)+'. '+esc(q.body)+'</b><p>'+q.options.map((x,j)=>String.fromCharCode(65+j)+'. '+esc(x)).join('　　 ')+'</p><div class="blankline"></div></section>').join(''))
  blocks.push('<div class="answers"><h2>订正与参考思路</h2>'+s.wrong.map((q,i)=>'<section><b>'+(i+1)+'. '+(q.answer?'参考答案　'+esc(q.answer)+'　':'')+'上次选择　'+esc(q.choice)+(q.assisted?'（使用辅助）':'')+'</b><p>'+esc(q.why)+'</p></section>').join('')+'</div>')
 }
 return blocks.join('')
}
function studyPage(s){
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(s.name)+' · 复习讲义</title><style>body{font:16px/1.85 system-ui,sans-serif;color:#1e3330;max-width:760px;margin:6vh auto;padding:0 6%;overflow-wrap:anywhere}h1{font-size:26px}h2{color:#166858;font-size:19px;margin:1.6em 0 .4em;break-after:avoid}section{border-top:1px solid #d9e5e1;padding:14px 0;white-space:pre-wrap;break-inside:avoid}p{margin:4px 0}.blankline{height:3em;border-bottom:1px dashed #b1c2bc}.frac{display:inline-grid;vertical-align:middle;text-align:center;line-height:1.3}.frac>span:first-child{border-bottom:1px solid}.rad,.over{border-top:1px solid}.formula{font-family:Cambria Math,serif}table{border-collapse:collapse}td,th{padding:5px;border:1px solid #ccc}@media print{body{margin:0;font-size:11pt}.answers{break-before:page}@page{size:A4;margin:18mm}}</style><body><small>知序　/　个人复习讲义　 ·　'+esc(s.date)+'</small><h1>'+esc(s.name)+'</h1>'+studyBody(s)+'</body><\/html>'
}
function makeStudy(){
 if(busy)return
 const s=collectStudy(course())
 if(!studyBody(s))add('当前课程还没有可整理的内容。可以先收藏一段讲解，或完成一次练习。')
 else add('## '+s.name+' · 复习讲义\n'+s.wrong.length+' 道错题　·　'+s.notes.length+' 条收藏　·　'+s.exps.length+' 个实验',{sheet:s,source:'本机整理'})
 view=0;render('last')
}
function studyCard(s,i){
 return '<div class="studycard"><div class="row"><small>'+esc(s.date)+'</small><button class="chip" onclick="downloadStudy('+i+')">下载讲义</button></div><details><summary>展开预览</summary>'+studyBody(s)+'</details></div>'
}
function downloadStudy(i){
 const snap=msgs()[i].sheet
 const url=URL.createObjectURL(new Blob([studyPage(snap)],{type:'text/html;charset=utf-8'}))
 const link=document.createElement('a')
 link.href=url;link.download=snap.name.replace(/[\\/:*?"<>|]/g,'_').slice(0,60)+'_复习讲义.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}


