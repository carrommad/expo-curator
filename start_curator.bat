@echo off
title Expo Curator Studio
cd /d "%~dp0src"

:: Check if server is already responding on port 8085
curl -s -m 1 http://localhost:8085/api/catalog >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo Expo Curator is already running!
    start http://localhost:8085/
    exit /b 0
)

echo Starting Expo Curator Studio on http://localhost:8085/ ...
start "" /b "%~dp0.venv\Scripts\python.exe" -m expo.viewer --port 8085

:: Wait briefly for server startup
timeout /t 2 /nobreak >nul

:: Open default browser
start http://localhost:8085/
echo Server active at http://localhost:8085/
