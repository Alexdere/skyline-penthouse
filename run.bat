@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required to run Skyline Penthouse.
  echo Install Node.js 20+ from https://nodejs.org/ and double-click this file again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo Failed to install dependencies.
    pause
    exit /b 1
  )
)

if "%PORT%"=="" set "PORT=8080"
set "URL=http://localhost:%PORT%"

echo Starting Skyline Penthouse at %URL% ...
start "" cmd /c "timeout /t 2 /nobreak >nul && start %URL%"
node server.js
pause
