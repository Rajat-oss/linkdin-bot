@echo off
title Cikka Club LinkedIn Bot (React + Backend)
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing backend dependencies...
  call npm install
)

if not exist "client\node_modules" (
  echo Installing React client dependencies...
  call npm --prefix client install
)

if not exist "client\dist\index.html" (
  echo Building React frontend...
  call npm run build
)

echo Starting Cikka Club LinkedIn Bot on http://localhost:3847 ...
start "" http://localhost:3847
node server/index.js
pause
