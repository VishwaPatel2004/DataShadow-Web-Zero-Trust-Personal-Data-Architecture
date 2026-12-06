@echo off
set "PATH=%~dp0.tools\node-v22.14.0-win-x64;%PATH%"
echo Starting DataShadow Web on http://localhost:3000 ...
npm.cmd run dev
