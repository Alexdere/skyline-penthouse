@echo off
cd /d "%~dp0"
if not exist "node_modules" if not exist "..\node_modules" call npm install
start "" http://localhost:8083
set PORT=8083
node server.js
