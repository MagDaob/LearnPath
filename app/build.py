from pathlib import Path
import json,sys
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from engine import Q, LESSONS,next_step
data=[Q,LESSONS,{k:[next_step(k,i) for i in range(4)] for k in 'cnzegmp'}]
read=lambda n:(root/n).read_text('utf8')
js=(read('moves.js')+'\n'+read('continuity.js')+'\n'+read('start.js')+'\n'+read('outline.js')+'\n'+read('repair.js')+'\n'+read('session.js')+'\n'+read('calendar.js')+'\n'+read('insights.js')+'\n'+read('daily.js')+'\n'+read('graph.js')+'\n'+read('inferpath.js')+'\n'+read('pathway.js').replace('__ROUTE__',json.dumps(read('examples/概率论_路径示例.md'),ensure_ascii=False))+'\n'+read('optics.js')+'\n'+read('study.js')+'\n'+read('coach.js')+'\n'+read('diagnostic.js')+'\n'+read('adaptive.js')+'\n'+read('subjects.js')+'\n'+read('library.js').replace('__EXAMPLE__',json.dumps(read('examples/工程光学_试读.md'),ensure_ascii=False))+'\n'+read('practice.js')+'\n'+read('dialog.js')+'\n'+read('conversation.js')+'\n'+read('follow.js')+'\n'+read('picker.js')+'\n'+read('client.js')).replace('__DATA__',json.dumps(data,ensure_ascii=False)).replace('/*WIDGETS*/',read('widgets.js'))
html=read('layout.html').replace('/*APP*/',js).replace('</style>',read('visual.css')+read('dialog.css')+read('library.css')+read('subjects.css')+read('coach.css')+read('adaptive.css')+read('optics.css')+read('picker.css')+read('pathway.css')+read('graph.css')+read('daily.css')+read('insights.css')+read('calendar.css')+read('session.css')+'</style>',1)
(root/'LearnPath_Chat.html').write_text(html,'utf8')


