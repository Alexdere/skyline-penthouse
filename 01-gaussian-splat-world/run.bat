@echo off
cd /d "%~dp0"
if not exist "node_modules" if not exist "..\node_modules" call npm install
start "" http://localhost:8081
set PORT=8081
node server.js
