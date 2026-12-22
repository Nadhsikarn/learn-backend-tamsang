@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 22.13 or newer from https://nodejs.org then run this file again.
  pause
  exit /b 1
)
if not exist node_modules call npm install
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:4321"
call npm start
pause
