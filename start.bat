@echo off
setlocal
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"

if /i "%~1"=="--backend-silent" goto :backend_only

echo =========================================
echo Vistula RFID Attendance System - Startup
echo =========================================
echo.

:backend_only
netstat -ano | findstr :5433 | findstr LISTENING >nul 2>&1
if %errorlevel% neq 0 (
    if /i not "%~1"=="--backend-silent" echo Starting PostgreSQL on port 5433...
    if exist "C:\Program Files\PostgreSQL\16\bin\pg_ctl.exe" (
        if exist "%ROOT%\postgres_data\pg.log" del /f /q "%ROOT%\postgres_data\pg.log" >nul 2>&1
        powershell -NoProfile -Command "Start-Process -FilePath 'C:\Program Files\PostgreSQL\16\bin\pg_ctl.exe' -ArgumentList @('-D', '%ROOT%\postgres_data', '-l', '%ROOT%\postgres_server.log', 'start') -WindowStyle Hidden -Wait"
        timeout /t 3 /nobreak >nul
    ) else (
        if /i not "%~1"=="--backend-silent" echo Warning: pg_ctl.exe not found at standard path. Ensure Docker or Postgres is running.
    )
) else (
    if /i not "%~1"=="--backend-silent" echo PostgreSQL is already running on port 5433.
)

netstat -ano | findstr :3001 | findstr LISTENING >nul 2>&1
if %errorlevel% neq 0 (
    if /i "%~1"=="--backend-silent" (
        if exist "%ROOT%\attendance-api\dist\main.js" (
            powershell -NoProfile -Command "Start-Process -FilePath 'node' -ArgumentList @('dist/main.js') -WorkingDirectory '%ROOT%\attendance-api' -WindowStyle Hidden"
        ) else (
            powershell -NoProfile -Command "Start-Process -FilePath 'cmd.exe' -ArgumentList @('/c', 'npm run start:prod') -WorkingDirectory '%ROOT%\attendance-api' -WindowStyle Hidden"
        )
    ) else (
        echo Starting Backend API (NestJS)...
        start "Attendance API" cmd /k "cd /d "%ROOT%\attendance-api" && npm run start:dev"
    )
) else (
    if /i not "%~1"=="--backend-silent" echo Backend API is already running on port 3001.
)

if /i "%~1"=="--backend-silent" exit /b 0

echo.
echo Starting Admin Dashboard (Next.js + Electron)...
start "Admin Dashboard" cmd /k "cd /d "%ROOT%\admin-dashboard" && npm run electron:dev"

echo.
echo All services are starting up in separate windows!
echo You can close this main window.
