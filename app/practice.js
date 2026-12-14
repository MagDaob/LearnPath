// Small deterministic banks. The same parameters reproduce each worked answer.
function variant(u,index){
 const n=index%(u?64:40),key=(3*n+1)%4
 if(!u){
  const start=n%5+1,count=3+Math.floor(n/5),last=start+count-1
  const options=[last-1,last+1,last+2];options.splice(key,0,last)
  return {body:'74LS161A 从 '+start+' 开始连续向上计数，共 '+count+' 个状态。清零无效，计数使能有效。采用同步装载回到 '+start+'，应译码哪个当前状态？',key,options:options.map(String),hint:'起点也计作一个状态。',why:'先列出 '+start+' 到 '+last+'，首尾都计入。末态为 '+start+' + '+count+' − 1 = '+last+'，下一沿装回 '+start+'。'}
 }
 const address=n%4,ac=(n>>2)%2,variable=ac?'B':'C'
 const ix=ac?[0,1,4,5][address]:address*2,j=ix+(ac?2:1)
 const bits=[(n>>4)&1,(n>>3)&1],items=[ix,j].filter((v,k)=>bits[k])
 for(let k=0;k<8;k++)if(k!==ix&&k!==j&&(k+n+2*(n>>5))%3===0)items.push(k)
 const options=['0',variable,'¬'+variable,'1'],correct=bits[0]*2+bits[1]
 return {body:'四选一选择器已使能且不反相。F = Σm('+items.sort((a,b)=>a-b).join(', ')+')，按 ABC 编号。选择端依次为 '+(ac?'A、C':'A、B')+'，D'+address+' 应接什么？',options,key:correct,hint:'固定地址 '+address.toString(2).padStart(2,'0')+'，依次令 '+variable+' 为 0 和 1。',why:'检查编号 '+ix+'、'+j+'，输出对为 '+bits.join('')+'，所以接 '+options[correct]+'。'}
}
function newPractice(u){
 const c=course()
 c.nextIndex??=[0,0]
 const cap=u?64:40,used=new Set(c.threads.flatMap(t=>t.msgs.map(m=>m.q)))
 let ix=c.nextIndex[u]++%cap
 for(let n=0;n<cap-1&&used.has('gen'+u+'-'+ix);n++)ix=c.nextIndex[u]++%cap
 add('换一组条件，自己试试看。',{generated:variant(u,ix),q:'gen'+u+'-'+ix,u})
}
function scoreGenerated(m,j){
 const c=course(),q=m.generated,ok=j===q.key,assisted=!!(m.assisted||m.hint)
 c.events.push({trial:m.trial,method:m.method,issued:m.issued,switched:m.switched,skill:m.adaptive,recall:!!m.recall,q:m.q,choice:q.options[j],item:q.body,why:q.why,ok,u:m.u,time:Date.now(),thread:thread().id,assisted,independent:!assisted&&!c.events.some(e=>e.q===m.q)})
}

