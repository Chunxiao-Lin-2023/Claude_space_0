@echo off
REM PawPals (猫猫咕咕) launcher (Windows).
REM   run.bat        - find Python, install PySide6 once if missing, start without a console
REM   run.bat debug  - same, but run in this console window so errors stay visible
REM   run.bat --cats / --todo / --both / --ask   - open only the cats, only the to-do list, both, or ask
setlocal EnableExtensions
set "HERE=%~dp0"
cd /d "%HERE%"
title PawPals

if not exist "%HERE%desktop_cats.pyw" goto :notunzipped
if not exist "%HERE%desktopcats\app.py" goto :notunzipped

echo Looking for Python 3.9+ ...
set "PYEXE="
call :probe py -3
call :probe python
call :probe python3
for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python3*") do if exist "%%D\python.exe" call :probe "%%D\python.exe"
for %%D in ("%USERPROFILE%\anaconda3" "%USERPROFILE%\miniconda3" "%ProgramData%\anaconda3" "%ProgramData%\miniconda3" "%LOCALAPPDATA%\anaconda3") do if exist "%%~D\python.exe" call :probe "%%~D\python.exe"
if not defined PYEXE goto :nopython
echo Using %PYEXE%

for %%I in ("%PYEXE%") do set "PYDIR=%%~dpI"
REM Anaconda/Miniconda: add the DLL folders that "conda activate" would add (SSL for pip, Qt DLLs)
if exist "%PYDIR%Library\bin" set "PATH=%PYDIR%;%PYDIR%Library\mingw-w64\bin;%PYDIR%Library\usr\bin;%PYDIR%Library\bin;%PYDIR%Scripts;%PATH%"
set "PYW=%PYDIR%pythonw.exe"
if not exist "%PYW%" set "PYW=%PYEXE%"

"%PYEXE%" -c "import PySide6.QtWidgets" >NUL 2>NUL
if not errorlevel 1 goto :check
echo Installing PySide6-Essentials (first run only, ~1 minute) ...
"%PYEXE%" -m pip install --upgrade PySide6-Essentials
if errorlevel 1 "%PYEXE%" -m pip install --user --upgrade PySide6-Essentials

:check
"%PYEXE%" "%HERE%desktop_cats.pyw" --check
if errorlevel 1 goto :failed

if /i "%~1"=="debug" goto :debug
start "" "%PYW%" "%HERE%desktop_cats.pyw" %*
echo Started. This window closes by itself.
timeout /t 2 >NUL
exit /b 0

:debug
echo Running in debug mode - close this window to quit.
"%PYEXE%" "%HERE%desktop_cats.pyw" %2 %3
echo Exit code %errorlevel%
pause
exit /b 0

:probe
if defined PYEXE goto :eof
for /f "usebackq tokens=1,* delims==" %%A in (`call %* "%HERE%desktop_cats.pyw" --where 2^>NUL`) do if "%%A"=="PYEXE" set "PYEXE=%%B"
goto :eof

:notunzipped
echo.
echo  This folder is incomplete: desktop_cats.pyw and the desktopcats folder must sit next to run.bat.
echo  If you opened run.bat from inside the zip, first right-click the zip - "Extract All...",
echo  then double-click run.bat in the extracted folder.
echo.
pause
exit /b 1

:nopython
echo.
echo  No Python 3.9 or newer was found.
echo  Install it from https://www.python.org/downloads/  (tick "Add python.exe to PATH"),
echo  then double-click run.bat again.
echo.
pause
exit /b 1

:failed
echo.
echo  Startup check failed - see the message above (also saved to %USERPROFILE%\.desktop_cats\error.log).
echo  Screenshot this window if you want help.
echo.
pause
exit /b 1
