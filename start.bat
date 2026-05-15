@echo off
chcp 65001 >nul
title 小班化教学资源平台 - 启动中...

echo ====================================================
echo   营口市老边区柳树镇中心小学 - 小班化教学资源平台
echo   华为云已部署: http://113.44.194.215
echo ====================================================
echo.

set ROOT=%~dp0
set SERVER_DIR=%ROOT%server
set CLIENT_DIR=%ROOT%client

echo [1/2] 启动后端服务...
start "后端服务" /MIN cmd /c "cd /d "%SERVER_DIR%" && npx tsx src/server.ts"
timeout /t 4 /nobreak >nul

echo [2/2] 启动前端服务...
start "前端服务" /MIN cmd /c "cd /d "%CLIENT_DIR%" && npx vite --host 0.0.0.0"
timeout /t 4 /nobreak >nul

echo.
echo ====================================================
echo   本地前端: http://localhost:5173
echo   本地后端: http://localhost:3000
echo   华为云:   http://113.44.194.215
echo ====================================================
echo.
echo 关闭此窗口不会影响服务运行。
pause
