@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo No se encontro Node.js en el PATH. Instale Node.js LTS e intente de nuevo.
  pause
  exit /b 1
)

if not exist "dist\index.html" (
  echo No existe dist\index.html. Ejecute "npm run build" antes de usar iniciar.bat.
  pause
  exit /b 1
)

if exist ".muscoland-servidor.txt" del ".muscoland-servidor.txt"

start /min "" node scripts\servidor.mjs

set ESPERA=0
:esperar
if exist ".muscoland-servidor.txt" goto listo
set /a ESPERA+=1
if %ESPERA% GEQ 20 (
  echo El servidor no respondio a tiempo.
  pause
  exit /b 1
)
ping -n 1 -w 500 127.0.0.1 >nul
goto esperar

:listo
set URL=
set PID=
set LINEA=0
for /f "usebackq delims=" %%L in (".muscoland-servidor.txt") do (
  set /a LINEA+=1
  if !LINEA! EQU 1 set URL=%%L
  if !LINEA! EQU 2 set PID=%%L
)

set CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe
if not exist "%CHROME%" set CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe
if not exist "%CHROME%" set CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe
if not exist "%CHROME%" set CHROME=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe

if not exist "%CHROME%" (
  echo No se encontro Chrome ni Edge instalado.
  pause
  exit /b 1
)

"%CHROME%" --kiosk --start-fullscreen --window-position=0,0 ^
  --user-data-dir="%TEMP%\muscoland-perfil" ^
  --autoplay-policy=no-user-gesture-required ^
  --no-first-run --no-default-browser-check ^
  --disable-component-update --disable-background-networking --disable-sync ^
  --disable-features=Translate,MediaRouter ^
  "%URL%"

if defined PID taskkill /PID %PID% /F >nul 2>nul
if exist ".muscoland-servidor.txt" del ".muscoland-servidor.txt"
endlocal
