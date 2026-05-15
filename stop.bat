@echo off
chcp 65001 >nul
echo 正在停止本地服务...
taskkill /F /FI "WINDOWTITLE eq 后端服务*" 2>nul
taskkill /F /FI "WINDOWTITLE eq 前端服务*" 2>nul
taskkill /F /IM node.exe 2>nul
echo 本地服务已停止。
echo 华为云服务器不受影响: http://113.44.194.215
pause
