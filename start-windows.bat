@echo off
REM ============================================================
REM  AGRI INTELLIGENCE - one-click local launcher for Windows
REM  Double-click this file. It checks prerequisites, installs
REM  dependencies (first run only) and opens two server windows.
REM ============================================================
setlocal
cd /d "%~dp0"

echo.
echo === Checking prerequisites ===
where node >nul 2>nul
if errorlevel 1 goto :no_node
REM Find Python: prefer "python", fall back to the Windows "py" launcher.
set "PY="
python -c "import sys" >nul 2>nul && set "PY=python"
if not defined PY ( py -3 -c "import sys" >nul 2>nul && set "PY=py -3" )
if not defined PY goto :no_python

for /f "delims=" %%v in ('node -v') do echo Node   %%v
%PY% --version

REM Vite 8 needs Node 20.19+ or 22.12+
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=12)||(a===20&&b>=19)?0:1)"
if errorlevel 1 goto :old_node

%PY% -c "import sys;sys.exit(0 if sys.version_info>=(3,11) else 1)"
if errorlevel 1 goto :old_python

echo.
echo === Backend setup ===
if not exist "backend\.venv\Scripts\python.exe" (
  echo Creating Python virtual environment...
  %PY% -m venv backend\.venv
  if errorlevel 1 goto :fail
)
"backend\.venv\Scripts\python.exe" -m pip install -r backend\requirements.txt
if errorlevel 1 goto :fail
if not exist "backend\.env" copy "backend\.env.example" "backend\.env" >nul

echo.
echo === Frontend setup ===
if not exist "frontend\.env.local" copy "frontend\.env.example" "frontend\.env.local" >nul
pushd frontend
if not exist "node_modules" (
  echo Installing npm packages - this takes a minute the first time...
  call npm install
  if errorlevel 1 ( popd & goto :fail )
)
popd

echo.
echo === Starting servers (two new windows will open - keep them open) ===
start "AGRI INTELLIGENCE - API :8000" cmd /k "cd /d "%~dp0backend" && .venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"
start "AGRI INTELLIGENCE - WEB :5173" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo Waiting for servers to start...
timeout /t 8 /nobreak >nul
start "" http://localhost:5173
echo.
echo App:     http://localhost:5173
echo API:     http://localhost:8000/api/v1/health
echo API docs http://localhost:8000/docs
echo.
echo To stop: close the two server windows.
pause
exit /b 0

:no_node
echo ERROR: Node.js is not installed or not on PATH. Install the LTS version from https://nodejs.org and re-run.
goto :end
:no_python
echo ERROR: Python was not found (tried "python" and "py").
echo        Install Python 3.12 from https://www.python.org/downloads/windows/
echo        IMPORTANT: on the first installer screen tick "Add python.exe to PATH".
echo        Then CLOSE this window and double-click start-windows.bat again.
goto :end
:old_node
echo ERROR: Your Node.js is too old. Vite needs Node 20.19+ or 22.12+. Install the current LTS from https://nodejs.org
goto :end
:old_python
echo ERROR: Python 3.11 or newer is required.
goto :end
:fail
echo.
echo ERROR: a setup step failed - see the messages above. Copy them into the chat with Claude.
:end
echo.
pause
exit /b 1
