@echo off
setlocal
REM Heady Glass photo editor - Windows launcher.
REM Drag your photo folder onto this file, or double-click it and paste the folder path.
REM Anything after the folder is passed to the script, e.g.:  run.bat "D:\Photos\Heady" --sample 10

cd /d "%~dp0"

where py >nul 2>nul
if %errorlevel%==0 (set "PY=py -3") else (set "PY=python")
%PY% --version >nul 2>nul
if errorlevel 1 (
  echo Python is not installed. Get it from https://www.python.org/downloads/
  echo During install, tick "Add python.exe to PATH". Then run this again.
  pause
  exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
  echo First run: setting up, this takes a few minutes...
  %PY% -m venv .venv || goto :fail
  ".venv\Scripts\python.exe" -m pip install --upgrade pip || goto :fail
  ".venv\Scripts\python.exe" -m pip install -r requirements.txt || goto :fail
)

set "FOLDER=%~1"
if "%FOLDER%"=="" set /p "FOLDER=Paste the folder with your photos and press Enter: "
set "FOLDER=%FOLDER:"=%"
if "%FOLDER%"=="" goto :fail

REM Collect any extra options typed after the folder (for example --sample 10)
set "EXTRA="
if "%~1"=="" goto :run
shift
:collect
if "%~1"=="" goto :run
set "EXTRA=%EXTRA% %1"
shift
goto :collect

:run
".venv\Scripts\python.exe" heady_photos.py "%FOLDER%"%EXTRA%
echo.
pause
exit /b 0

:fail
echo Something went wrong. See the message above.
pause
exit /b 1
