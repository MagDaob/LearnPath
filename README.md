# LearnPath · 知序

一个面向大学课程复习的对话式学习智能体。学生可以按章节学习、提出问题、完成随堂练习，中断后继续上次未答的题目。

## 本地运行

建议使用 Windows 和 Python 3.10 或更高版本。克隆后在 PowerShell 中执行以下命令。

```powershell
git clone https://github.com/MagDaob/LearnPath.git
cd LearnPath/app
py -3 build.py
Start-Process .\LearnPath_Chat.html
```

离线体验不需要密钥。可以从数字电子技术的同步计数器开始，或在学科页导入 [概率论示例](app/examples/概率论_路径示例.md)。学习记录保存在当前浏览器中。

## 服务模式

如需解析文件或连接已发布的华为云 AgentArts 工作流，在 app 目录执行以下命令。

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py --open
```

本地服务默认使用 127.0.0.1 端口 8766。连接 AgentArts 时先停止本地服务，再用同一虚拟环境运行 connect.py。仅向自己确认的 HTTPS 工作流地址提供密钥。在线模式可能发送课程片段与对话上下文。

## 源码导航

| 模块 | 入口 |
|---|---|
| 对话、界面和构建 | [client.js](app/client.js)、[build.py](app/build.py) |
| 章节和学习计划 | [outline.js](app/outline.js)、[daily.js](app/daily.js) |
| 随堂练习与教学动作 | [session.js](app/session.js)、[moves.js](app/moves.js) |
| 本地服务与工作流适配 | [app.py](app/app.py)、[streaming.py](app/streaming.py) |

公开源码基于 Beta 0.9.11，使用独立的简短示例。离线模式主要依靠规则和本地题库。真实 AgentArts 租户部署及教学效果仍待验证。
