@echo off
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"
title Shijian

set "NODE_EXE=node"
where node >nul 2>nul
if not errorlevel 1 goto run

rem Optional local runtime fallback; normal users only need Node.js on PATH.
set "NODE_EXE=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
if exist "%NODE_EXE%" goto run

echo.
echo Node.js 20.19 or newer is required.
echo Install it from https://nodejs.org/ and double-click this file again.
echo.
pause
exit /b 1

:run
"%NODE_EXE%" "%~dp0scripts\launch.mjs" %*
if errorlevel 1 (
  echo.
  echo Shijian stopped with an error.
  pause
)
endlocal
