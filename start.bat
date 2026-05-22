@echo off
cd /d "%~dp0"
echo Integral Visualizer - http://localhost:3001
start "" http://localhost:3001
call npx next dev -p 3001
pause
