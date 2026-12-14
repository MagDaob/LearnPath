"""Interactive setup for one published workflow. No key is written to disk."""
import os, uuid, getpass, sys, runpy
from urllib.parse import urlsplit
from app import invoke, friendly_error

def setup():
    print('知序 · 连接 AgentArts 已发布工作流\n仅在本次启动中使用配置。请核对地址，密钥将发送到该地址。')
    while True:
        url=input('工作流 HTTPS 调用地址（回车退出） > ').strip()
        if not url:return
        try:
            parts=urlsplit(url)
            if parts.scheme!='https' or not parts.hostname or parts.username or parts.password or parts.fragment or any(ch.isspace() for ch in url):raise ValueError()
            print('目标主机',parts.hostname)
        except ValueError:
            print('请粘贴已发布的 HTTPS 调用地址。');continue
        token=getpass.getpass('API Key（隐藏输入） > ').strip().removeprefix('Bearer ').strip()
        if not token:continue
        node=input('最终展示节点 ID（可留空） > ').strip()
        os.environ.update(LP_WORKFLOW_1_URL=url,LP_WORKFLOW_1_KEY=token,LP_WORKFLOW_1_NODE=node,LP_WORKFLOW_1_NAME='AgentArts')
        if input('发送一条连接测试消息？可能产生调用费用。输入 y 测试，回车跳过 > ').strip().lower()=='y':
            try:
                result=invoke(dict(task='teach',model='1',session=uuid.uuid4().hex,query='连接测试，请仅回复“连接成功”。',context='{"course":"连接测试","history":[]}'))
                print('已收到有效回复。请求号',result['trace'])
            except Exception as e:
                print(friendly_error(e),'请重新配置。');continue
        print('进入聊天后，在输入栏下方选择 AgentArts。关闭窗口即可停止服务。')
        sys.argv=['app.py','--open']
        runpy.run_module('app',run_name='__main__')
        return
if __name__=='__main__':setup()

