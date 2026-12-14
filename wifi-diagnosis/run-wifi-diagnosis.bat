@echo off
echo Wi-Fi diagnosis is running (read-only). It takes about 2-3 minutes...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0wifi-diagnose.ps1"
echo.
echo Done. The report opened in Notepad and is saved on your Desktop.
pause
