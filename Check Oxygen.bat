@echo off
title Oxygen check
cd /d "%~dp0"
echo Checking Oxygen. This can take a few minutes. The window closes by itself.
if not exist data mkdir data
echo started > data\check.txt
node -v >> data\check.txt 2>&1
call npm install --no-audit --no-fund >> data\check.txt 2>&1
node --test test\core.test.js test\telegram.test.js test\setup.test.js test\app.test.js >> data\check.txt 2>&1
node scripts\eval.js >> data\check.txt 2>&1
echo finished >> data\check.txt
