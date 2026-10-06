@echo off
title Expo Curator Studio
cd /d "C:\Users\cromero\Desktop\expo\src"

:: Check if server is already running on port 8085
curl -s -m 1 http://localhost:8085/api/catalog >nul 2>&1
if %ERRORLEVEL% equ 0 (
    start http://localhost:8085/
    exit /b 0
)

start "" /b "C:\Users\cromero\Desktop\expo\.venv\Scripts\python.exe" -m expo.curator.viewer --port 8085
timeout /t 2 /nobreak >nul
start http://localhost:8085/
