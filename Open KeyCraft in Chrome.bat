@echo off
setlocal EnableExtensions
title KeyCraft - Interactive Touch Typing Tutor

cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js was not found in PATH.
    echo Please install Node.js LTS from https://nodejs.org/ and try again.
    pause
    exit /b 1
)

if not exist "node_modules\" (
    echo Installing project dependencies...
    call npm.cmd install --legacy-peer-deps --no-audit --no-fund
    if errorlevel 1 (
        echo [ERROR] Failed to install dependencies.
        pause
        exit /b 1
    )
)

rem Locate Google Chrome executable across standard install paths and registry
set "CHROME_EXE="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE (
    for /f "delims=" %%I in ('where chrome.exe 2^>nul') do if not defined CHROME_EXE set "CHROME_EXE=%%~I"
)
if not defined CHROME_EXE (
    for /f "tokens=2*" %%A in ('reg query "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" /ve 2^>nul') do if not defined CHROME_EXE set "CHROME_EXE=%%~B"
)
if not defined CHROME_EXE (
    for /f "tokens=2*" %%A in ('reg query "HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" /ve 2^>nul') do if not defined CHROME_EXE set "CHROME_EXE=%%~B"
)

rem Check if KeyCraft is already serving on port 3000; otherwise pick first free port >= 3000
set "PORT_STATUS="
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "$already = $false; try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3000' -UseBasicParsing -TimeoutSec 1; if ($r.StatusCode -eq 200 -and $r.Content -match 'KeyCraft') { $already = $true } } catch {}; if ($already) { 'RUNNING:3000' } else { $used = @([System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | ForEach-Object { $_.Port }); $port = 3000; for ($p = 3000; $p -le 3020; $p++) { if ($used -notcontains $p) { $port = $p; break } }; 'START:' + $port }"`) do set "PORT_STATUS=%%P"

if not defined PORT_STATUS set "PORT_STATUS=START:3000"

set "ACTION=START"
set "PORT=3000"
for /f "tokens=1,2 delims=:" %%A in ("%PORT_STATUS%") do (
    set "ACTION=%%A"
    set "PORT=%%B"
)

set "TARGET_URL=http://localhost:%PORT%"
set "PROBE_URL=http://127.0.0.1:%PORT%"

if /i "%ACTION%"=="RUNNING" (
    echo KeyCraft is already running at %TARGET_URL%
    echo Opening Google Chrome...
    if defined CHROME_EXE (
        start "" "%CHROME_EXE%" --new-window "%TARGET_URL%"
    ) else (
        start "" "%TARGET_URL%"
    )
    timeout /t 2 >nul
    exit /b 0
)

echo ==================================================
echo   Starting KeyCraft Typing Tutor on %TARGET_URL%
echo   Google Chrome will open automatically once ready.
echo   Keep this window open while using the app.
echo ==================================================
echo.

rem Poll in the background until Vite responds HTTP 200, then launch Google Chrome
start "" /b powershell -NoProfile -Command "$deadline = (Get-Date).AddSeconds(30); while ((Get-Date) -lt $deadline) { try { $r = Invoke-WebRequest -Uri $env:PROBE_URL -UseBasicParsing -TimeoutSec 1; if ($r.StatusCode -eq 200) { if ($env:CHROME_EXE -and (Test-Path $env:CHROME_EXE)) { Start-Process -FilePath $env:CHROME_EXE -ArgumentList '--new-window', $env:TARGET_URL } else { Start-Process $env:TARGET_URL }; break } } catch {}; Start-Sleep -Milliseconds 300 }"

call npm.cmd run dev -- --port %PORT% --strictPort
if errorlevel 1 (
    echo.
    echo [ERROR] Server stopped or failed to start.
    pause
    exit /b 1
)
