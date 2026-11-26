@echo off
setlocal
cd /d "%~dp0"
title LVLLVL V2 - RICO'S FORK - CSDb Desktop Edition
if not exist "%~dp0index.html" (
  echo Extract the entire ZIP before starting the editor.
  pause
  exit /b 1
)
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0SERVE_LVLLVL.ps1"
if errorlevel 1 pause
