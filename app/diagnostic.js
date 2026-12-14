// A signed thin-lens model. Distances in cm. Isolate one operation per probe.
const lensSkills={
 H:['薄透镜综合成像','先算像距的倒数，再根据符号判断像的位置。'],
 O1:['成像公式移项','从等式两边同时减去 1/u。'],
 O2:['通分与取倒数','先通分，最后对整个差取倒数。'],
 O3:['像与物的位置','检查物距与焦距的大小关系，再看光线能否在另一侧会聚。'],
 O4:['像距的符号','本题约定实像距为正，虚像距为负。']
}
Object.assign(skills,lensSkills)
function lensItem(k,id){
 const a=3+Math.floor(id/2),inside=[true,false,false,true][id%4]
 // Disjoint f / |f-u| ranges prevent reusing a numerical case across steps.
 const factor=({H:2,O1:6,O2:4,O3:8,O4:2}[k])+(id%8<4?0:1)
 const f=factor*a,u=f+(inside?-a:a),v=inside?-factor*u:factor*u
 const pack=(body,values,why)=>{
  const key=(id*3+Math.floor(id/4)+({H:1,O1:2,O2:0,O3:3,O4:1}[k]))%4
  const options=values.map(String),correct=options.shift()
  options.splice(key,0,correct)
  return {body,options,key,why,hint:lensSkills[k][1]}
 }
 const prefix='薄凸透镜，焦距 '+f+' cm，实物距 '+u+' cm。'
 if(k==='H')return pack(prefix+'按实正虚负约定，像距是多少（cm）？',[v,-v,f+u,-(f+u)],'1/v = 1/'+f+' − 1/'+u+' = '+(v<0?'−':'')+'1/'+Math.abs(v)+'，所以像距为 '+v+' cm。'+(inside?'正立虚像与物同侧。':'倒立实像在另一侧。'))
 if(k==='O1')return pack(prefix+'求 1/v 时，应怎样列式？',['1/'+f+' − 1/'+u,'1/'+u+' − 1/'+f,'1/'+f+' + 1/'+u,'1/(' +f+' + '+u+')'],'由 1/f = 1/u + 1/v，两边同时减去 1/u。')
 if(k==='O2')return pack('只算这一步。若 1/v = 1/'+f+' − 1/'+u+'，则 v 是多少？',[v,-v,(v<0?'−':'')+'1/'+Math.abs(v),f-u],'通分得 '+(u-f)+'/'+(f*u)+'，这是 1/v。取倒数得到 '+v+'。')
 if(k==='O3')return pack(prefix+'物体在左侧，光从左向右。像在哪里？',[inside?'透镜左侧':'透镜右侧',inside?'透镜右侧':'透镜左侧','无穷远处','透镜中心'],inside?'物在焦内，出射光发散，反向延长线交在物侧。':'物在焦外，出射光交于透镜右侧。')
 const distance=8+id
 return pack('按实正虚负约定，已知一个'+(inside?'虚':'实')+'像距透镜 '+distance+' cm。带符号的像距（cm）是多少？',[inside?-distance:distance,inside?distance:-distance,'0','仍无法确定'],'先确定像的性质，再给距离加符号。此处 v = '+(inside?-distance:distance)+'。')
}
function freshLens(k,c=course()){
 const used=new Set(c.threads.flatMap(t=>t.msgs.map(m=>m.q)))
 for(const e of c.events)used.add(e.q)
 for(let id=0;id<32;id++){
  const q='lens-'+k+'-'+id
  if(!used.has(q))return {q,generated:lensItem(k,id),u:2,issued:Date.now()}
 }
}
function startLensCheck(){
 const item=freshLens('H')
 if(!item){add('本轮薄透镜新题已用完。可以回看错题。');return}
 add('先自己算一次。需要时可以直接查看解析。',{...item,adaptive:'H',lensCheck:true,chain:uid(),source:'薄透镜自测'})
}
function lensStep(m,j){
 const c=course(),probe=!!m.probe,ok=j===m.generated.key
 const rootMsg=msgs().find(x=>x.chain===m.chain)
 const helped=!!(m.hint||m.assisted||rootMsg?.assisted||rootMsg?.hint)
 if(!probe){scoreGenerated(m,j);outcome(m,c.events.at(-1))}
 else c.events.push({q:m.q,item:m.generated.body,choice:m.generated.options[j],thread:thread().id,time:Date.now(),u:2,probe:true,independent:false,ok,assisted:helped})
 const e=c.events.at(-1);e.chain=m.chain
 if(!probe&&ok){render(false);return}
 const next=probe?Number(m.step.slice(1))+1:1
 if(!helped&&(!probe||ok)&&next<=4){
  const step='O'+next,item=freshLens(step)
  if(item){
   m.deferred=true
   if(!probe)delete m.coachResult
   add('先单独检查一个步骤。',{...item,lensCheck:true,probe:true,step,chain:m.chain,source:'分步检查 · '+next+' / 4'})
   render('last');return
  }
 }
 reveal(m.chain)
 if(probe&&!ok&&!helped){
  e.probe=false;e.diagnosis=true;e.skill=m.step;e.route=m.step
  teachSkill(e,freshLens(m.step))
 }else add((helped?'本次有辅助，暂不推断错因。':'目前的证据不足以判断具体错因。')+'\n'+rootMsg.generated.why,{source:'回看原题'})
 render('last')
}

