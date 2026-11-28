@echo off
setlocal EnableDelayedExpansion
cd /d %~dp0
title Tela P2P - Launcher unico

rem Executaveis Windows por caminho absoluto
set "CURL=%SystemRoot%\System32\curl.exe"
set "PING=%SystemRoot%\System32\ping.exe"
set "PLINK=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
set "LOCAL_DEV=http://localhost:5173"
set "LOCAL_PREVIEW=http://localhost:4173"
set "LOG=%TEMP%\tela-p2p-tunel.log"
set "URLFILE=%TEMP%\tela-p2p-url.txt"
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"

:menu
cls
echo ============================================================
echo   Tela P2P - Launcher unico
echo ============================================================
echo.
echo  [1] Desenvolvimento (Vite dev + abre no navegador)
echo  [2] Producao local (build + preview + abre no navegador)
echo  [3] Tunel HTTPS p/ celular (4G) - abre no navegador
echo  [4] Build de producao (gera pasta dist/)
echo  [5] Apenas abrir navegador no servidor atual
echo  [6] Parar servidores/tuneis rodando
echo  [0] Sair
echo.
set /p OPCAO=Escolha uma opcao: 

if "%OPCAO%"=="1" goto dev
if "%OPCAO%"=="2" goto preview
if "%OPCAO%"=="3" goto tunel
if "%OPCAO%"=="4" goto build
if "%OPCAO%"=="5" goto abrir
if "%OPCAO%"=="6" goto parar
if "%OPCAO%"=="0" exit /b
echo Opcao invalida.
%PING% -n 2 127.0.0.1 >nul
goto menu

:dev
cls
echo ============================================================
echo   Modo Desenvolvimento (Vite dev)
echo ============================================================
echo.
echo [1/2] Verificando servidor...
"%CURL%" -s -o nul --max-time 3 %LOCAL_DEV% >nul 2>&1
if errorlevel 1 (
  echo       Iniciando Vite dev em janela minimizada...
  start "Servidor Tela P2P (dev) - feche para encerrar" /min cmd /c npm run dev
  %PING% -n 7 127.0.0.1 >nul
) else (
  echo       Servidor ja esta rodando.
)
echo [2/2] Abrindo no monitor secundario...
if exist "%CHROME%" (
  start "" "%CHROME%" --new-window --autoplay-policy=no-user-gesture-required --window-position=-1340,20 --window-size=1320,720 %LOCAL_DEV%
) else if exist "%EDGE%" (
  start "" "%EDGE%" --new-window --autoplay-policy=no-user-gesture-required --window-position=-1340,20 --window-size=1320,720 %LOCAL_DEV%
) else (
  start "" %LOCAL_DEV%
)
echo.
echo Pronto! Servidor: %LOCAL_DEV%
echo Para encerrar, feche a janela minimizada "Servidor Tela P2P (dev)".
echo.
pause
goto menu

:preview
cls
echo ============================================================
echo   Modo Producao Local (build + preview)
echo ============================================================
echo.
echo [1/3] Gerando build de producao...
npm run build
if errorlevel 1 (
  echo Falha no build.
  pause
  goto menu
)
echo [2/3] Iniciando preview (porta 4173)...
"%CURL%" -s -o nul --max-time 3 %LOCAL_PREVIEW% >nul 2>&1
if errorlevel 1 (
  start "Servidor Tela P2P (preview) - feche para encerrar" /min cmd /c npm run preview -- --port 4173 --strictPort
  %PING% -n 7 127.0.0.1 >nul
) else (
  echo       Preview ja esta rodando.
)
echo [3/3] Abrindo no monitor secundario...
if exist "%CHROME%" (
  start "" "%CHROME%" --new-window --autoplay-policy=no-user-gesture-required --window-position=-1340,20 --window-size=1320,720 %LOCAL_PREVIEW%
) else if exist "%EDGE%" (
  start "" "%EDGE%" --new-window --autoplay-policy=no-user-gesture-required --window-position=-1340,20 --window-size=1320,720 %LOCAL_PREVIEW%
) else (
  start "" %LOCAL_PREVIEW%
)
echo.
echo Pronto! Preview: %LOCAL_PREVIEW%
echo Para encerrar, feche a janela minimizada "Servidor Tela P2P (preview)".
echo.
pause
goto menu

:tunel
cls
echo ============================================================
echo   Tunel HTTPS para celular (4G)
echo ============================================================
echo.
echo [1/4] Verificando servidor local (dev)...
"%CURL%" -s -o nul --max-time 3 %LOCAL_DEV% >nul 2>&1
if errorlevel 1 (
  echo       Iniciando Vite dev...
  start "Servidor Tela P2P (dev) - feche para encerrar" /min cmd /c npm run dev
  %PING% -n 7 127.0.0.1 >nul
) else (
  echo       Servidor dev ja esta rodando.
)

echo [2/4] Iniciando tunel HTTPS (cloudflared)...
if exist "%LOG%" del "%LOG%" >nul 2>&1
if exist "%URLFILE%" del "%URLFILE%" >nul 2>&1
start "Tunel HTTPS - Tela P2P" /min cmd /c cloudflared.exe tunnel --url %LOCAL_DEV% --no-autoupdate --logfile "%LOG%"

echo [3/4] Aguardando endereco publico (ate 30s)...
set "TENTATIVAS=0"
:busca_tunel
%PING% -n 3 127.0.0.1 >nul
if exist "%URLFILE%" del "%URLFILE%" >nul 2>&1
"%PLINK%" -NoProfile -ExecutionPolicy Bypass -File "extrair-link.ps1" -Log "%LOG%" -Out "%URLFILE%" >nul 2>&1
if exist "%URLFILE%" set /p URL=<"%URLFILE%"
if exist "%URLFILE%" del "%URLFILE%" >nul 2>&1
if defined URL goto tunel_pronto
set /a TENTATIVAS+=1
if !TENTATIVAS! lss 30 goto busca_tunel

echo.
echo NAO FOI POSSIVEL obter o endereco do tunel.
echo Verifique se cloudflared.exe esta na pasta do projeto.
echo.
pause
goto menu

:tunel_pronto
echo.
echo ============================================================
echo   Endereco publico: %URL%
echo ============================================================
echo.
echo Abrindo no monitor secundario...
echo %URL%| clip
echo (endereco copiado para a area de transferencia)
echo.
if exist "%CHROME%" (
  start "" "%CHROME%" --new-window --autoplay-policy=no-user-gesture-required --window-position=-1340,20 --window-size=1320,720 "%URL%"
) else if exist "%EDGE%" (
  start "" "%EDGE%" --new-window --autoplay-policy=no-user-gesture-required --window-position=-1340,20 --window-size=1320,720 "%URL%"
) else (
  start "" "%URL%"
)
echo [4/4] Pronto!
echo.
echo  - Crie a sala e use "Compartilhar" para mandar o link.
echo  - O link ja sai com o endereco publico (funciona no 4G).
echo  - Encerre fechando a janela do tunel e a do servidor.
echo.
pause
goto menu

:build
cls
echo ============================================================
echo   Build de producao
echo ============================================================
echo.
npm run build
echo.
echo Pronto: pasta dist/ gerada.
echo Para publicar: sirva dist/ em qualquer static hosting
echo (GitHub Pages, Netlify, Vercel, Cloudflare Pages, etc).
echo dist/index.html NAO abre com duplo clique - precisa de servidor HTTP.
echo.
pause
goto menu

:abrir
cls
echo ============================================================
echo   Abrir navegador no servidor atual
echo ============================================================
echo.
echo Qual servidor?
echo  [1] Dev (localhost:5173)
echo  [2] Preview (localhost:4173)
set /p S=Opcao: 
if "%S%"=="1" set "URL=%LOCAL_DEV%"
if "%S%"=="2" set "URL=%LOCAL_PREVIEW%"
if not defined URL (
  echo Opcao invalida.
  %PING% -n 2 127.0.0.1 >nul
  goto menu
)
"%CURL%" -s -o nul --max-time 3 %URL% >nul 2>&1
if errorlevel 1 (
  echo Servidor %URL% nao responde. Inicie-o primeiro (opcao 1 ou 2).
  pause
  goto menu
)
echo Abrindo %URL% no monitor secundario...
if exist "%CHROME%" (
  start "" "%CHROME%" --new-window --autoplay-policy=no-user-gesture-required --window-position=-1340,20 --window-size=1320,720 %URL%
) else if exist "%EDGE%" (
  start "" "%EDGE%" --new-window --autoplay-policy=no-user-gesture-required --window-position=-1340,20 --window-size=1320,720 %URL%
) else (
  start "" %URL%
)
echo.
pause
goto menu

:parar
cls
echo ============================================================
echo   Parando processos...
echo ============================================================
taskkill /IM "node.exe" /F >nul 2>&1
taskkill /IM "cloudflared.exe" /F >nul 2>&1
taskkill /IM "cmd.exe" /FI "WINDOWTITLE eq Servidor Tela P2P*" /F >nul 2>&1
taskkill /IM "cmd.exe" /FI "WINDOWTITLE eq Tunel HTTPS*" /F >nul 2>&1
echo Processos encerrados.
echo.
pause
goto menu