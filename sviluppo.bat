@echo off
rem Fork cellogt1-web: scarica le modifiche da GitHub e avvia il client in modalita' sviluppo.
rem Doppio clic da Esplora file. Lascia aperta questa finestra mentre usi il client.
cd /d "%~dp0"
title Nebbie Client - sviluppo
echo Scarico le modifiche da GitHub...
for /f %%h in ('git rev-parse HEAD:package-lock.json 2^>nul') do set PRIMA=%%h
git pull --ff-only
if errorlevel 1 (
  echo.
  echo ATTENZIONE: aggiornamento non riuscito. Avvio la versione che hai gia'.
  echo.
)
for /f %%h in ('git rev-parse HEAD:package-lock.json 2^>nul') do set DOPO=%%h
if not "%PRIMA%"=="%DOPO%" (
  echo Le librerie sono cambiate: le riscarico...
  call npm ci
)
if not exist node_modules call npm ci
echo Avvio il client...
call npm run tauri dev
pause
