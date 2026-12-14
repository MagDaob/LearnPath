function mapTabs(m,i){
 return '<div class="mapTabs">'+['学习顺序','知识图谱'].map((s,j)=>'<button aria-pressed="'+(!!m.graph===!!j)+'" onclick="changeMap('+i+','+!!j+')">'+s+'</button>').join('')+'</div>'
}
function changeMap(i,graph,focus){
 if(busy||!msgs()[i]?.pathView)return
 const m=msgs()[i]
 m.graph=graph;course().preferGraph=graph
 if(focus!=null)m.focusNode=focus
 const box=$('feed').children[i]?.querySelector('.mapFrame')
 const y=box?.getBoundingClientRect().top
 render(false)
 const frame=$('feed').children[i].querySelector('.mapFrame')
 if(frame&&y!=null)$('screen').scrollTop+=frame.getBoundingClientRect().top-y
 if(frame&&focus!=null)frame.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
}
function graphLayout(order,focus){
 const levels=[],depth=new Map()
 for(const r of order){
  const d=r.deps.reduce((max,k)=>Math.max(max,(depth.get(k)??-1)+1),0)
  depth.set(r.i,d);(levels[d]??=[]).push(r)
 }
 const before=order.filter(x=>focus.deps.includes(x.i)),after=order.filter(x=>x.deps.includes(focus.i))
 const compact=levels.length>4||levels.some(x=>x.length>2)||order.length>6
 const bands=compact?[before.slice(0,2),[focus],after.slice(0,2)].filter(x=>x.length):levels
 const points=new Map(),edges=[]
 bands.forEach((band,j)=>band.forEach((r,k)=>points.set(r.i,{r,x:band.length===1?150:78+k*144,y:18+100*j})))
 for(const b of points.values())for(const id of b.r.deps){
  const a=points.get(id)
  if(!a||compact&&a.r!==focus&&b.r!==focus)continue
  edges.push({a,b})
 }
 return {points,edges,compact,before,after,height:bands.length*100-2}
}
function graphCard(m,i,plan){
 const {rows,order,next,warnings}=plan
 const r=rows[m.focusNode]||next||order[0]
 if(!r)return '<small>未找到章节</small>'
 const {points,edges,compact,before,after,height}=graphLayout(order,r)
 const wires=edges.map(({a,b})=>{
  const y=a.y+64,end=b.y-3,side=b.y-a.y>100
  const track=a.x>150?293:7
  const sign=track===7?-1:1
  const lane=[...points.values()].some(v=>v.y>a.y&&v.y<b.y&&v.x!==150)?track:150+sign*102
  const x=b.x+(edges.filter(e=>e.b===b).length>1?(side?sign*23:a.x<b.x?-15:a.x>b.x?15:0):0)
  const d=side?'M'+(a.x+sign*23)+' '+y+' Q'+(a.x+sign*23)+' '+(y+14)+' '+(a.x+sign*42)+' '+(y+14)+' H'+(lane-sign*10)+' Q'+lane+' '+(y+14)+' '+lane+' '+(y+24)+' V'+(end-24)+' Q'+lane+' '+(end-14)+' '+(lane-sign*10)+' '+(end-14)+' H'+(x+sign*10)+' Q'+x+' '+(end-14)+' '+x+' '+end:
  'M'+a.x+' '+y+' C'+a.x+' '+(y+20)+' '+x+' '+(end-20)+' '+x+' '+end
  return '<path class="'+(r===a.r||r===b.r?'direct':'')+'" d="'+d+' m-4 -5 l4 5 4 -5"/>'
 }).join('')
 const nodes=[...points.values()].map(({r:v,x,y})=>{
  const type=v.state==='待订正'?'fix':v.priority===0?'due':v.passed?'pass':'idle'
  return '<button class="mapNode '+type+'" title="'+esc(v.ch.title)+'" aria-pressed="'+(v===r)+'" style="top:'+y+'px;left:'+x/3+'%" onclick="changeMap('+i+',true,'+v.i+')"><b>'+esc(v.name)+'</b><small>'+v.state+'</small></button>'
 }).join('')
 const nav=(a,t)=>a.length?'<div class="mapNav"><small>'+t+'</small>'+a.map(v=>'<button onclick="changeMap('+i+',true,'+v.i+')">'+esc(v.name)+'</button>').join('')+'</div>':''
 const stats=r.events.filter(e=>e.independent)
 const menu=compact?'<details class="mapIndex"><summary>全部章节 · '+order.length+'</summary>'+nav(order,'')+'</details>':''
 return '<section class="road graphRoad">'+menu+'<div class="mapFrame"><div class="mapCanvas" style="height:'+height+'px"><svg viewBox="0 0 300 '+height+'" preserveAspectRatio="none" aria-hidden="true">'+wires+'</svg>'+nodes+'</div></div>'+
 '<small>'+(compact?'当前章及相邻章节 · ':'')+(edges.length?'箭头由先修章指向后续章':'未发现可展示的直接关系')+'</small>'+
 '<div class="mapInfo"><b>'+esc(r.ch.title)+'</b>'+(r===next?' <small>建议先看</small>':'')+
 (r.topics.length?'<p>'+r.topics.map(esc).join(' · ')+'</p>':'')+
 (r.questions.length?'<p>'+ (stats.length?'独立首答 '+stats.filter(e=>e.ok).length+' / '+stats.length+'　·　':'')+r.questions.length+' 道自测</p>':'')+
 nav(before,'先修')+nav(after,'后续')+
 '<details data-proof="'+r.i+'"><summary>查看依据'+(r.suggestions.some(s=>!s.active&&!s.decision&&!s.blocked)?' · 待确认':'')+'</summary>'+esc(r.ch.name)+'<br>'+r.refs.map(p=>'第 '+p.line+' 行　'+esc(p.text)).join('<br>')+relationView(r,rows)+'</details>'+
 '<div class="chips"><button class="chip" onclick="readPath('+r.i+')">读讲解</button>'+(r.questions.length?'<button class="chip" onclick="pathQuiz('+r.i+')">本章自测</button>':'')+'</div></div>'+
 (warnings.length?'<small>'+warnings.map(esc).join('<br>')+'</small>':'')+'</section>'
}

