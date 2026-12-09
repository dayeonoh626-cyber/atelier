@echo off
REM Atelier local render server: http://127.0.0.1:7861
cd /d "%~dp0"
if not exist .venv (python -m venv --system-site-packages .venv && .venv\Scripts\pip install -r requirements.txt)
.venv\Scripts\python server.py
