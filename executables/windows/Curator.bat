@echo off
setlocal
cd /d "%~dp0..\.."

if exist ".venv\Scripts\pythonw.exe" (
    set "PYTHON_EXE=.venv\Scripts\pythonw.exe"
) else if exist ".venv\Scripts\python.exe" (
    set "PYTHON_EXE=.venv\Scripts\python.exe"
) else (
    set "PYTHON_EXE=pythonw"
)

set "PYTHONPATH=source"

:: Check if server is already running on port 8095
curl -s -m 1 http://localhost:8095/api/catalog >nul 2>&1
if %ERRORLEVEL% equ 0 (
    start http://localhost:8095/
    exit /b 0
)

start "" "%PYTHON_EXE%" -m expo.curator_app --port 8095
timeout /t 1 /nobreak >nul
start http://localhost:8095/
exit /b 0

