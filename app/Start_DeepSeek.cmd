@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
 python app.py --deepseek --open
) else (
 py -3 app.py --deepseek --open
)
pause
