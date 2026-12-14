"""Convert AgentArts workflow events into the small LearnPath display protocol."""
import json

def read_workflow(f, emit=None, node=''):
    content_type=getattr(f,'headers',{}).get('Content-Type','')
    # Accept JSON for older deployments. Some runtimes label SSE as plain text.
    first=f.readline(1000001)
    if 'event-stream' not in content_type and first.lstrip().startswith(b'{'):
        return json.loads(first+f.read(1000000))
    size=0
    while first:
        size+=len(first)
        if size>8000000 or len(first)>1000000:raise ValueError('工作流响应超出范围')
        line=first.strip()
        if line.startswith(b'data:'):
            body=line[5:].strip()
            if body and body!=b'[DONE]':
                event=json.loads(body)
                kind=event.get('event')
                data=event.get('data') or {}
                if kind in ('error','exception'):
                    raise ValueError('工作流执行失败，请按请求号查看平台记录')
                if kind=='message' and node and data.get('node_id')==node and not data.get('is_finished'):
                    text=data.get('text')
                    if emit and isinstance(text,str) and text:emit({'delta':text})
                if kind=='workflow_finished':
                    if (data.get('status') or {}).get('desc') not in ('succeeded','waiting'):
                        raise ValueError('工作流未成功完成')
                    return {'outputs':data.get('outputs') or {}}
        first=f.readline(1000001)
    raise ValueError('连接已中断，未收到工作流完成事件')

def normalize(result,trace):
    out=result.get('outputs',result)
    fields=out.get('user_fields') or {}
    if isinstance(fields,dict):out={**out,**fields}
    answer=out.get('answer') or out.get('responseContent')
    if not isinstance(answer,str) or not answer.strip():raise ValueError('缺少面向学生的回复')
    def field(k,typ):
        v=out.get(k)
        if isinstance(v,str):
            try:v=json.loads(v)
            except ValueError:return typ()
        return v if isinstance(v,typ) else typ()
    return dict(answer=answer[:18000],prerequisites=field("prerequisites",list)[:48],widget=out.get('widget'),quiz=field('quiz',dict),trace=trace,material=str(out.get('material') or '')[:90000],sources=[s for s in field('sources',list) if isinstance(s,str) and s.startswith('https://')][:10])

