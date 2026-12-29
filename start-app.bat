@echo off
title Osmanov Lyrics - PWA Server
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo Node.js tapilmadi. Zehmet olmasa Node.js qurasdirin: https://nodejs.org
  pause
  exit /b 1
)
node server.mjs --open
pause
