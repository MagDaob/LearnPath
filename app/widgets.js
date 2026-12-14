function lab(u,i){
 const actions=u?['切换 S₁','切换 S₀','翻转数据']:['下一拍','自动演示','归零']
 return '<section class="lab" data-id="'+i+'"><div class="labtitle"><b>'+(u?'四选一数据选择器':'模 8 计数器')+'</b><small></small></div><div class="output"></div><div class="row">'+actions.map((t,k)=>'<button onclick="tick('+i+','+((k+1)%(u?4:3))+')">'+t+'</button>').join('')+'</div></section>'
}
function showLab(i){
 const m=msgs()[i],box=document.querySelector('[data-id="'+i+'"]')
 if(!box)return
 const el=box.querySelector('.output'), n=m.n||0,d=m.bits||[1,0,1,1],u=m.lab
 const txt=(x,y,t,c='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" class="'+c+'">'+t+'</text>'
 const svg=(h,desc,content)=>'<svg class="diagram" viewBox="0 0 292 '+h+'" role="img" aria-label="'+desc+'">'+content+'</svg>'
 const rect=(x,y,w,h,fill,r=7)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
 const wire=(p,on)=>'<path d="'+p+'" class="'+(on?'signal':'wire')+'"/>'
 const address=n.toString(2).padStart(2,'0')
 box.querySelector('small').textContent=u?'地址 '+address:'状态 '+n+' / 7'
 if(u){
  const y=22+n*36
  let content='<path d="M106 6 L191 31 V121 L106 146Z" fill="#e0eee8" stroke="#a9c5ba"/>'
  for(let j=0;j<4;j++){
   let row=22+j*36,on=j===n
   content+=txt(20,row+5,'D'+'₀₁₂₃'[j],on?'selected':'')+rect(39,row-13,32,26,on?'#096b5b':'#fff')+txt(55,row+5,d[j],on?'lit':'')+wire('M71 '+row+'H106',on)
  }
  content+=wire('M106 '+y+'C149 '+y+' 151 76 191 76H242',true)+rect(242,60,38,32,'#096b5b')+txt(261,81,d[n],'lit')+txt(261,49,'输出 Y','caption')
  content+=txt(149,166,'S₁ S₀ = '+address,'selected')
  el.innerHTML=svg(178,'地址 '+address+'，选中 D'+n+'，输出 '+d[n],content)+'<div class="result">当前选中 D'+'₀₁₂₃'[n]+'，输出为 '+d[n]+'</div>'
 }else{
  let high=46+30*n,content=rect(high-3,3,29,120,'#dbeee6')
  const labels=['CLK','Q₂','Q₁','Q₀']
  labels.forEach((label,r)=>{
   const y=22+r*26
   let p='M40 '+y
   for(let j=0;j<8;j++){let x=46+j*30,bit=j>>(3-r)&1
    p+='H'+x+(r?'V'+(y-14*bit):'v-14h14v14')
   }
   content+=txt(19,y-2,label,'caption')+wire(p+'H283',true)
  })
  for(let j=0;j<8;j++)content+=txt(57+30*j,118,j,j===n?'selected':'caption')
  el.innerHTML='<div class="readout">'+n.toString(2).padStart(4,'0').split('').map(b=>'<span class="bit '+(+b?'high':'')+'">'+b+'</span>').join('')+'<em>＝ '+n+'</em></div>'+svg(128,'时钟及低三位输出，当前状态 '+n,content)+'<div class="result">'+(n===7?'下一拍装入 0000，回到起点':'下一个上升沿　'+n+' → '+(n+1))+'</div>'
 }
}
