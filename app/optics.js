// Distances in cm. A real object is to the left; real image distances are positive.
function focusState(u,f){
 const v=u===f?Infinity:u*f/(u-f),mag=-v/u
 return {u,f,v,mag,label:u===f?'出射光平行':v<0?'正立虚像':u===2*f?'倒立等大实像':u>2*f?'倒立缩小实像':'倒立放大实像'}
}
function snell(a,n1,n2){
 const deg=Math.PI/180,x=n1*Math.sin(a*deg)/n2
 const critical=n1>n2?Math.asin(n2/n1)/deg:null
 const r=x>1+1e-10?null:Math.asin(Math.min(1,x))/deg
 return {a,n1,n2,critical,r,label:r===null?'全反射':Math.abs(x-1)<1e-10?'临界状态':'发生折射'}
}
const decimal=x=>Number.isFinite(x)?String(+x.toFixed(2)):'∞'
function ray(x,y,x1,y1,style='base'){
 return '<path class="'+style+'" d="M'+x+' '+y+'L'+x1+' '+y1+'"/>'
}
function tag(x,y,t,cls=''){
 return '<text class="'+cls+'" x="'+x+'" y="'+y+'" text-anchor="middle">'+t+'</text>'
}
function pointer(x,y,y1,style){
 const s=Math.sign(y-y1),h=Math.min(6,Math.abs(y-y1)*.55)
 return ray(x,y,x,y1,style)+ray(x,y1,x-h*.6,y1+s*h,style)+ray(x,y1,x+h*.6,y1+s*h,style)
}
function drawing(content,label){
 return '<svg class="scene" role="img" aria-label="'+label+'" viewBox="0 0 340 200">'+content+'</svg>'
}
function lensDraw(s){
 const {u,f,v,mag}=s,ox=170,oy=101
 const far=!Number.isFinite(v)||Math.abs(v)>5*f
 const scale=140/Math.max(u,1.3*f,far?0:Math.abs(v)),h= Math.min(34,62/(far?1:Math.max(1,Math.abs(mag))))
 const left=ox-u*scale,right=ox+v*scale,top=oy-h,imageY=oy-h*mag
 let g=ray(7,oy,333,oy)+ray(ox,14,ox,185,'glass')+ray(ox,14,ox-6,23,'glass')+ray(ox,14,ox+6,23,'glass')+ray(ox,185,ox-6,176,'glass')+ray(ox,185,ox+6,176,'glass')
 for(const sign of [-1,1]){let x=ox+sign*f*scale;g+=ray(x,oy-4,x,oy+4)+tag(x,oy+19,sign===1?'F′':'F')}
 g+=ray(left,top,ox,top,'beam')+ray(ox,top,332,top+162*h/(f*scale),'beam')
 g+=ray(left,top,332,oy+162*h/(u*scale),'second')
 if(v<0){
  const end=Math.max(8,right)
  g+=ray(ox,top,end,top+(end-ox)*h/(f*scale),'beam virtual')+ray(ox,oy,end,oy+(end-ox)*h/(u*scale),'second virtual')
 }
 g+=direction((left+ox)/2,top,1,0,'beam')+direction(210,oy+40*h/(u*scale),1,h/(u*scale),'second')
 g+=pointer(left,oy,top,'obj')+tag(left-4,top-10,'物','objText')
 if(!far)g+=pointer(right,oy,imageY,'imgArrow')+tag(right+(v>0?4:-3),imageY+(v<0?-9:17),v<0?'虚像':'实像','imgText')
 if(far)g+=tag(256,26,u===f?'像在无穷远':'像在画面外')
 return drawing(g,'凸透镜光路，'+s.label)
}
function direction(x,y,dx,dy,style){
 const a=Math.atan2(dy,dx)
 return [-.47,.47].map(d=>ray(x,y,x-8*Math.cos(a+d),y-8*Math.sin(a+d),style)).join('')
}
function snellDraw(s){
 const {a,n1,n2,r}=s,deg=Math.PI/180
 const x=170,y=100,dx=91*Math.sin(a*deg),dy=91*Math.cos(a*deg)
 let g='<rect width="340" height="100" class="'+(n1>n2?'dense':'thin')+'"/><rect width="340" y="100" height="100" class="'+(n2>n1?'dense':'thin')+'"/>'
 g+=ray(0,y,340,y)+ray(x,4,x,196,'base virtual')+tag(41,23,n1===1?'空气':'玻璃')+tag(41,187,n2===1?'空气':'玻璃')
 g+=ray(x-dx,y-dy,x,y,'beam')
 if(r===null||a>0)g+=ray(x,y,x+dx,y-dy,r===null?'beam':'reflected')
 if(r!==null)g+=ray(x,y,x+94*Math.sin(r*deg),y+94*Math.cos(r*deg),'second')
 g+=direction(x-dx*.54,y-dy*.54,dx,dy,'beam')
 if(a>0)g+=direction(x+dx*.68,y-dy*.68,dx,-dy,r===null?'beam':'reflected')
 if(r!==null)g+=direction(x+57*Math.sin(r*deg),y+57*Math.cos(r*deg),Math.sin(r*deg),Math.cos(r*deg),'second')
 if(a>=14)g+='<path class="beam" d="M170 72 A28 28 0 0 0 '+(170-28*Math.sin(a*deg))+' '+(100-28*Math.cos(a*deg))+'"/>'+tag(170-43*Math.sin(a*deg/2),104-43*Math.cos(a*deg/2),'i')
 g+='<circle cx="170" cy="100" r="3.5" class="joint"/>'
 return drawing(g,'界面折射，'+s.label)
}
function opticsCard(m,i){
 const lens=m.optic==='lens'
 return '<section class="optic" id="optic'+i+'"><div class="row"><b>'+(lens?'凸透镜成像':'光的折射')+'</b><span class="pill result"></span></div><div class="canvas"></div><div class="measures"></div><label class="row">'+(lens?'物距 u':'入射角 i')+'<output></output></label><input type="range" aria-label="'+(lens?'物距':'入射角')+'" min="'+(lens?3:0)+'" max="'+(lens?40:89)+'" value="'+(m.value??(lens?25:30))+'" oninput="adjustOptic('+i+',this.value)" onchange="save()"><div class="chips">'+(lens?[[6,'焦内'],[10,'焦点'],[20,'两倍焦距'],[30,'焦外']]:[['swap','交换介质'],['critical','临界角'],[50,'50°']]).map(([v,t])=>'<button class="chip" onclick="adjustOptic('+i+',\''+v+'\');save()">'+t+'</button>').join('')+'</div><small class="interpret"></small></section>'
}
function adjustOptic(i,value){
 const m=msgs()[i],el=$('optic'+i)
 const lens=m.optic==='lens'
 if(value==='swap'){m.reverse=!m.reverse;m.value=Number((m.value??30).toFixed(0))}
 else if(value==='critical'){m.reverse=false;m.value=snell(0,1.5,1).critical}
 else if(value!==undefined)m.value=Number(value)
 const n=m.value??(lens?25:30)
 const s=lens?focusState(n,10):snell(n,m.reverse?1:1.5,m.reverse?1.5:1)
 el.querySelector('input').value=n
 el.querySelector('output').textContent=decimal(n)+(lens?' cm':'°')
 el.querySelector('.result').textContent=s.label
 el.querySelector('.canvas').innerHTML=lens?lensDraw(s):snellDraw(s)
 const values=lens?[['焦距','10 cm'],['像距',decimal(s.v)+(n===10?'':' cm')],['放大率',n===10?'—':decimal(s.mag)]]:[['入射介质',s.n1===1?'空气':'玻璃'],['折射角',s.r==null?'无':decimal(s.r)+'°'],['临界角',s.critical==null?'无':decimal(s.critical)+'°']]
 el.querySelector('.measures').innerHTML=values.map(([a,b])=>'<span><small>'+a+'</small><b>'+b+'</b></span>').join('')
 el.querySelector('.interpret').textContent=lens?(n<10?'虚线是出射光的反向延长线。物和像在同一侧。':n===10?'物在焦点上，平行出射光不能在有限远的屏上会聚。':s.v>50?'实像在画面右侧以外，增大物距可看到像。':'两条出射光线的交点给出像顶。示意图自动缩放。'):(s.r===null?'已超过临界角，光线反射回玻璃。':s.critical===null?'从空气进入玻璃，不满足全反射条件。':'角度从法线量起。实线表示光路，不表示能量比例。')
}
function opticPrompt(t){
 if(/不要|不用|无需|凹透镜/.test(t))return false
 const lens=/凸透镜|薄透镜|透镜成像/.test(t)
 if(!lens&&!/全反射|临界角|折射定律|折射角/.test(t))return false
 if(!/演示|模拟|交互|画图|光路图|做实验|展示|观察|动图/.test(t))return false
 add(lens?'拖动物体穿过焦点，观察像的变化。实物距与实像距取正。\n$$\\frac{1}{f}=\\frac{1}{u}+\\frac{1}{v}$$':'改变入射角，观察光线何时不再进入空气。玻璃折射率取 1.50，空气取 1.00。\n$$n_1\\sin i=n_2\\sin r$$',{optic:lens?'lens':'snell',source:'光学实验'})
 return true
}


function opticFollow(t,excerpt){
 const m=msgs().slice(0,-1).reverse().find(v=>v.optic&&(!excerpt||v.text.includes(excerpt)))
 if(!m||(!excerpt&&!/为什么|解释|怎么|推导|详细讲解/.test(t)))return false
 let text
 if(m.optic==='lens'){
  if(!excerpt&&!/虚像|实像|像距|焦点|物距|放大率|凸透镜/.test(t))return false
  const s=focusState(m.value??25,10)
  text='物距为 '+s.u+' cm，焦距为 10 cm。由薄透镜公式移项得到\n$$\\frac{1}{v}=\\frac{1}{10}-\\frac{1}{'+s.u+'}$$\n'
  text+=s.u===10?'右边为零，出射光平行，光屏放在任何有限距离都接不到清晰的像。':'像距为 '+decimal(s.v)+' cm。'+(s.v<0?'负号表示像与物同侧。出射光发散，沿它们反向看，延长线相交的位置就是正立虚像。':'出射光在透镜另一侧相交，能用屏接到倒立实像。')+' 横向放大率为 '+decimal(s.mag)+'。'
  text+='\n\n试一试，把物距从 20 cm 减到 15 cm，像会靠近还是远离透镜？'
 }else{
  if(!excerpt&&!/全反射|临界角|折射角|入射角|折射光/.test(t))return false
  const s=snell(m.value??30,m.reverse?1:1.5,m.reverse?1.5:1)
  text='入射角为 '+decimal(s.a)+'°，从法线量起。根据折射定律\n$$\\sin r=\\frac{'+s.n1+'}{'+s.n2+'}\\sin i$$\n'
  text+=s.r===null?'右侧大于 1，没有实数折射角，因此发生全反射。':s.label==='临界状态'?'右侧等于 1，折射光沿界面传播。':'折射角约为 '+decimal(s.r)+'°。'+(s.critical===null?'从空气进入玻璃时，右侧始终小于 1，无法发生全反射。':'继续增大入射角，折射角会先达到 90°。')
  text+='\n\n试一试，同样取 50°，交换介质后光路有什么变化？'
 }
 if(msgs().some(v=>v.text===text)){notice('当前参数下的光路已经解释过了。拖动滑块改变条件后，可以再问我。');return true}
 add(text,{source:'实验解析',noDetail:true});return true
}
