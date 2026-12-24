@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto semnode
if not exist servidor.js goto semarquivos
node servidor.js --abrir
pause
exit /b

:semnode
echo Falta instalar o Node.js.
echo Vou abrir o site oficial: baixe a versao LTS, instale e abra este arquivo de novo.
start "" https://nodejs.org/
pause
exit /b 1

:semarquivos
echo Extraia o ZIP inteiro antes de abrir este arquivo.
pause
exit /b 1
