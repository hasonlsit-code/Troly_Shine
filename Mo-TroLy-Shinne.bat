@echo off
title Tro Ly Shinne - Dang khoi dong...
cd /d "%~dp0"
echo ============================================
echo   Dang khoi dong Tro Ly Shinne cho anh Shin
echo   Mo trinh duyet tai: http://localhost:3000
echo ============================================
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000"
npm.cmd run dev
pause
