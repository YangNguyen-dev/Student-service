@echo off
title Quan Ly Hoc Tap - Starting...
echo ============================================
echo   QUAN LY HOC TAP - KHOI DONG HE THONG
echo ============================================
echo.

rem Thu muc chua file nay (bo dau \ o cuoi de tranh loi parse dau ngoac kep)
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"

rem Neu chua co JAVA_HOME thi dung JDK 22 (build.gradle yeu cau toolchain 22)
if not defined JAVA_HOME if exist "%USERPROFILE%\.jdks\corretto-22.0.2\bin\java.exe" set "JAVA_HOME=%USERPROFILE%\.jdks\corretto-22.0.2"

rem Mat khau MySQL mac dinh tren may local (co the override bang bien moi truong DB_PASSWORD)
if not defined DB_PASSWORD set "DB_PASSWORD=123456"

echo [1/2] Dang khoi dong Backend (Spring Boot)...
start "Backend - Spring Boot" /d "%ROOT%" cmd /k gradlew.bat bootRun

echo [2/2] Dang khoi dong Frontend (Vite)...
timeout /t 5 /nobreak >nul
start "Frontend - Vite" /d "%ROOT%\frontend" cmd /k npm run dev -- --bypass-lock

echo.
echo ============================================
echo   DA KHOI DONG XONG!
echo   Backend:  http://localhost:8080
echo   Frontend: http://localhost:5173
echo ============================================
echo.
echo Nhan phim bat ky de mo trinh duyet...
pause >nul
start http://localhost:5173
