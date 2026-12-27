@echo off
title Oxygen
cd /d "%~dp0"
where node >nul 2>nul || (echo Node is missing. Get it at https://nodejs.org & pause & exit /b 1)
if not exist node_modules\@resvg (echo Installing. This takes a minute... & call npm install --no-audit --no-fund || (pause & exit /b 1))
node scripts\setup.js || (pause & exit /b 1)
node src\bot\main.js
pause
