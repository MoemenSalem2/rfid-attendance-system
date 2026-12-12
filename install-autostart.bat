@echo off
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
set "STARTUP_DIR=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "TARGET_VBS=%STARTUP_DIR%\VistulaAttendanceBackend.vbs"

echo Installing silent boot auto-start for PostgreSQL + NestJS API...
(
  echo Set WshShell = CreateObject^("WScript.Shell"^)
  echo WshShell.Run """%ROOT%\start.bat"" --backend-silent", 0, False
) > "%TARGET_VBS%"

echo.
echo Auto-start installed at:
echo %TARGET_VBS%
echo.
echo PostgreSQL (port 5433) and NestJS API (port 3001) will now start silently on Windows login.
pause
