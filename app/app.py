"""Local-only LearnPath client and AgentArts workflow gateway."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import urllib.error
import json, os, uuid, base64, re, tempfile, subprocess, io, sys, webbrowser, urllib.request
ROOT=Path(__file__).resolve().parent
from deepseek_chat import ChatError,unlock
chat_channel=None
def models():
    configured={}
    for i in range(1,5):
        p='LP_WORKFLOW_'+str(i)+'_'
        url=os.getenv(p+'URL','')
        token=os.getenv(p+'KEY','')
        if url.startswith('https://') and token:
            configured[str(i)]=(os.getenv(p+'NAME') or 'AgentArts '+str(i),url,token)
    if chat_channel:configured['ds']=('DeepSeek Flash',None,None)
    return configured

def decode(f):
    ext=Path(f['name']).suffix.lower()
    if ext not in {'.pdf','.png','.jpg','.jpeg','.webp','.docx'}:raise ValueError('文件类型不支持')
    raw=base64.b64decode(f['data'],validate=True)
    if len(raw)>16*1024*1024:raise ValueError('文件超过 16 MB')
    return ext,raw

def ocr(raw):
    if os.name!='nt':return ''
    with tempfile.TemporaryDirectory() as d:
        file=Path(d)/'page.png'
        from PIL import Image
        with Image.open(io.BytesIO(raw)) as im:
            if im.width*im.height>45000000:raise ValueError('图片尺寸过大')
            im.thumbnail((2400,2400))
            im.convert('RGB').save(file)
        win=Path(os.environ['WINDIR'])
        base=win/'Microsoft.NET/Framework64/v4.0.30319'
        exe=Path(d)/'page.exe'
        refs=[base/'System.Runtime.dll',base/'System.Runtime.WindowsRuntime.dll']+[win/'System32/WinMetadata'/('Windows.'+k+'.winmd') for k in ('Media','Foundation','Storage','Graphics')]
        if not (base/'csc.exe').exists():return ''
        compiler=subprocess.run([str(base/'csc.exe'),'/nologo','/out:'+str(exe),*['/r:'+str(f) for f in refs],str(ROOT/'Ocr.cs')],capture_output=True,timeout=15)
        if compiler.returncode:return ''
        p=subprocess.run([str(exe),str(file)],capture_output=True,timeout=18)
        text=p.stdout.decode('utf-8-sig','replace').strip() if not p.returncode else ''
        return re.sub(r'(?<=[\u3400-\u9fff])[ \t]+(?=[\u3400-\u9fff])','',text)

def parse(f):
    ext,raw=decode(f)
    if ext=='.pdf':
        import fitz
        parts=[];failed=[];scanned=0
        with fitz.open(stream=raw,filetype='pdf') as pdf:
            total=len(pdf)
            for idx in range(min(25,total)):
                page=pdf[idx];text=page.get_text().strip()
                if len(text)<32 and scanned<5:
                    scale=min(2,1900/max(1,page.rect.width,page.rect.height))
                    scanned+=1
                    scanned_text=ocr(page.get_pixmap(matrix=fitz.Matrix(scale,scale)).tobytes('png'))
                    if len(scanned_text)>len(text):text=scanned_text
                if len(text)<12:failed.append(str(idx+1))
                parts.append(text)
        text='\n\n'.join(parts)
        note=f'PDF 共 {total} 页，检查 {len(parts)} 页，尝试 OCR {scanned} 页'
        if total>25:note+='，只取前 25 页'
        if failed:note+='，未读全或文字过少的页码 '+','.join(failed)
    elif ext=='.docx':
        import zipfile,docx
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            if sum(x.file_size for x in z.infolist())>64000000:raise ValueError('文档解压后过大')
        doc=docx.Document(io.BytesIO(raw))
        text='\n'.join([p.text for p in doc.paragraphs]+[c.text for t in doc.tables for r in t.rows for c in r.cells])
        note='DOCX 正文与表格，图片未读'
    else:
        text=ocr(raw);note='Windows OCR，需核对公式' if text else '未读出文字，请核对 OCR 语言包'
    if len(text)>90000:note+='，只取前 9 万字符'
    return dict(text=text[:90000],note=note)

from streaming import read_workflow, normalize

def friendly_error(e):
    if isinstance(e,ChatError):return str(e)
    if isinstance(e,urllib.error.HTTPError):
        return {401:'认证失败，请核对工作流密钥。',403:'没有调用权限，请检查授权。',404:'找不到工作流，请核对发布地址。',429:'请求过于频繁，请稍后再试。'}.get(e.code,'工作流服务返回 HTTP '+str(e.code)+'。')
    if isinstance(e,TimeoutError):return '连接超时，请稍后再试。'
    if isinstance(e,urllib.error.URLError):return '无法连接工作流，请检查网络与地址。'
    if isinstance(e,ValueError) and str(e).startswith(('工作流','缺少面向','原始附件','未配置','内容过长','连接已中断')):return str(e)[:100]
    return '请检查网络、模型权限或输出字段。'

def invoke(d,emit=None,trace=None):
    ident=d['model']
    if ident not in models():raise ValueError('未配置此模型的 AgentArts 工作流')
    _,url,token=models()[ident]
    if d['task'] not in ['import','teach'] or not re.fullmatch(r'[\w-]{1,64}',d['session'],re.ASCII):raise ValueError('会话参数不合法')
    inputs={k:d[k] for k in ('task','query','context')}
    if not all(isinstance(v,str) and len(v)<80000 for v in inputs.values()):raise ValueError('内容过长')
    trace=trace or uuid.uuid4().hex
    if ident=='ds':return chat_channel.invoke(d,emit,trace)
    for f in d.get('attachments',[]):
        ext,raw=decode(f)
        if not os.getenv('LP_OBS_BUCKET'):raise ValueError('原始附件需要配置私有 OBS。可先用本机 OCR，再仅发送提取文字。')
        from obs import ObsClient
        bucket=os.environ['LP_OBS_BUCKET']
        client=ObsClient(access_key_id=os.environ['LP_OBS_AK'],secret_access_key=os.environ['LP_OBS_SK'],server=os.environ['LP_OBS_ENDPOINT'])
        key='learnpath/'+uuid.uuid4().hex+ext
        try:
            res=client.putContent(bucket,key,raw)
            if res.status>=300:raise ValueError('OBS 上传失败')
            link=client.createSignedUrl('GET',bucket,key,expires=600).signedUrl
            inputs.setdefault('doc' if ext in ['.pdf','.docx'] else 'image',[]).append(link)
        finally:client.close()
    req=urllib.request.Request(url,json.dumps({'inputs':inputs},ensure_ascii=False).encode(),{'Authorization':'Bearer '+token,'Content-Type':'application/json','x-hw-agentarts-session-id':d['session'],'X-Request-Id':trace,'X-Invoke-Mode':'published'})
    with urllib.request.urlopen(req,timeout=60) as f:
        out=read_workflow(f,emit,os.getenv('LP_WORKFLOW_'+ident+'_NODE',''))
    return normalize(out,trace)

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send(self,o,code=200):
        html=isinstance(o,bytes)
        raw=o if html else json.dumps(o,ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type',('text/html' if html else 'application/json')+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(raw)))
        self.send_header('X-Frame-Options','DENY')
        self.end_headers();self.wfile.write(raw)
    def valid(self):return self.headers.get('Host')=='127.0.0.1:'+str(self.server.server_port)
    def do_GET(self):
        if not self.valid():return self.send({},403)
        if self.path=='/':return self.send((ROOT/'LearnPath_Chat.html').read_bytes())
        if self.path=='/budget' and chat_channel:
            try:return self.send(chat_channel.ledger.status())
            except Exception:return self.send({},503)
        if self.path=='/models':return self.send(dict(rawFiles=bool(os.getenv('LP_OBS_BUCKET')),models=[dict(id=i,label=v[0]) for i,v in models().items()]))
        self.send({},404)
    def do_POST(self):
        if not self.valid() or self.headers.get('Origin')!='http://'+self.headers.get('Host',''):return self.send({},403)
        if self.path not in ('/parse','/workflow','/stream'):return self.send({},404)
        try:
            n=int(self.headers['Content-Length'])
            if not 0<n<=32000000:raise ValueError('单次请求过大，请减少附件')
            data=json.loads(self.rfile.read(n))
            if self.path=='/stream':
                self.send_response(200)
                self.send_header('Content-Type','application/x-ndjson; charset=utf-8')
                self.send_header('Cache-Control','no-store')
                self.send_header('Connection','close')
                self.end_headers()
                self.close_connection=True
                def emit(o):
                    self.wfile.write((json.dumps(o,ensure_ascii=False)+chr(10)).encode())
                    self.wfile.flush()
                trace=uuid.uuid4().hex
                try:emit(dict(done=invoke(data,emit,trace)))
                except (ConnectionResetError,BrokenPipeError):return
                except Exception as ex:emit(dict(error=friendly_error(ex),trace=trace))
                return
            result=(parse if self.path=='/parse' else invoke)(data)
        except ImportError:return self.send(dict(error='缺少解析或 OBS 依赖，请查看使用说明。'),422)
        except ValueError as ex:return self.send(dict(error=str(ex)[:120]),422)
        except Exception:return self.send(dict(error='文件解析或工作流调用失败，请检查格式、网络和配置。'),502)
        self.send(result)
if __name__=='__main__':
    if '--deepseek' in sys.argv:chat_channel=unlock()
    srv=ThreadingHTTPServer(('127.0.0.1',int(os.getenv('LEARNPATH_PORT','8766'))),Handler)
    url='http://127.0.0.1:'+str(srv.server_port)
    print('LearnPath Chat 0.9.6  '+url,flush=True)
    if '--open' in sys.argv:webbrowser.open(url)
    srv.serve_forever()
