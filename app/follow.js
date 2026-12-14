// Keep notices out of the explanation chain, including messages saved by 0.8.0.
const oldNotice=/^(?:本地讲义里没有找到相关内容|在当前资料中没有匹配到原文|这门课还没有可读正文|资料中未找到指定章节|当前讲义里没有识别到|云端请求未完成|已停止接收|当前课程还没有可整理|本课还没有可比较|本地课程目前只有)/
function explainable(m){
 return !!(m?.text&&!m.mine&&!m.error&&!m.notice&&!m.directory&&!m.showLearning&&!m.sheet&&!m.resumeId&&!m.noDetail&&!oldNotice.test(m.text.trim()))
}
function notice(text){add(text,{notice:true})}
function smallTalk(t){
 const s=t.trim().replace(/[\s，,。.!！?？~～]+$/g,'').toLowerCase()
 if(/^(hi+|hey+|hello+|你好呀?|您好|嗨+|哈喽|哈啰|在吗|在不在|早上好|早安|下午好|晚上好|知序|你好[，, ]?知序)$/.test(s))return '你好，我是知序。今天想聊什么？'
 if(/^(谢谢你?|多谢|感谢|thanks?|thank you|辛苦了)$/.test(s))return '不客气！'
 if(/^(好的?|明白了|知道了|懂了|收到|ok|okay)$/.test(s))return '好。'
 if(/^(再见|拜拜|bye|晚安)$/.test(s))return '下次见！'
 if(/^(你是谁|你能做什么|你会什么|怎么用|帮助|你是什么模型)$/.test(s))return '我是知序。当前是本地讲义模式，可以查找课程内容、讲解内置例题和安排复习。开放式对话需要已配置的 AgentArts 工作流。'
 return ''
}
function plainQuote(s){return s.replace(/^#{1,6}\s*/gm,'').replace(/\*\*/g,'').replace(/\s+/g,' ').trim()}
function parentOf(el){return Array.from($('feed').children).indexOf(el.closest('article'))}
let quoteIndex=-1
function askMore(i){
 const m=msgs()[i]
 if(!explainable(m))return
 return explain(m.text,i)
}
function explain(t,i=-1){
 $('menu').hidden=true
 const parent=msgs()[i]
 if(busy||!t.trim()||(parent&&!explainable(parent))||oldNotice.test(t.trim()))return
 const excerpt=t.trim().slice(0,1500),clean=plainQuote(excerpt)
 const label=clean.length>54?clean.slice(0,54)+'…':clean
 return sendText('请详细讲解「'+label+'」',excerpt,i)
}
const followWords=/^(?:请|能不能|可以|麻烦你)?(?:详细讲解|详细讲一下|讲详细点|展开讲讲|再讲一遍|再解释一下|再详细点|再举个例子|换个例子|举个例子|没听懂|没看懂|我没懂|不太懂|为什么)(?:吗|呢)?[。？！!?]*$/
const topics=['A2','A1','A4','A5','A3']
function topicOf(text){
 if(/装载|置数|上升沿|清零|时钟/.test(text))return 'A2'
 if(/选择器|选择端|地址线|数据端/.test(text)&&!/取反|反相/.test(text))return 'A3'
 return topics[cards.findIndex(([re])=>re.test(text))]
}
function builtinDetail(excerpt,origin){
 const parent=msgs()[origin],whole=parent&&plainQuote(parent.text)===plainQuote(excerpt)
 const topic=(whole&&(parent.topic||parent.adaptive||(parent.lab===0?'A1':parent.lab===1?'A3':null)))||topicOf(excerpt)
 if(!steps[topic])return notice('本地讲义里没有这段内容的进一步解释。可以选中具体的概念，或切换到已配置的云端工作流。')
 const idx=topics.indexOf(topic)
 const prior=msgs().filter(m=>!m.mine&&(m.topic===topic||m.adaptive===topic||m.focus))
 const choices=[idx>=0?cards[idx][1]:null,steps[topic],alternatives[topic]].filter(Boolean)
 const available=choices.filter(x=>!prior.some(m=>m.text.includes(x))&&!excerpt.includes(x))
 if(!available.length)return notice('这个知识点的本地例子已经讲完了。可以说说你卡在哪一步，或选中另一段内容。')
 add('### '+skills[topic][0]+'\n'+available[0],{topic,noDetail:available.length===1,source:'本地讲义'})
}

