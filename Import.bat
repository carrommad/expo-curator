@echo off
setlocal
title Expo Curator - External Drive Importer

echo =======================================================
echo          EXPO CURATOR - EXTERNAL DRIVE IMPORTER        
echo =======================================================
echo.

cd /d "%~dp0"

if exist ".venv\Scripts\python.exe" (
    set "PYTHON_EXE=.venv\Scripts\python.exe"
) else (
    set "PYTHON_EXE=python"
)

echo Starting in-place photo importer...
set "PYTHONPATH=src"
"%PYTHON_EXE%" -m expo.importer

echo.
echo Press any key to exit...
pause >nul
