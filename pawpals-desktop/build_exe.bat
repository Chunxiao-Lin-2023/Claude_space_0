@echo off
REM Builds a standalone dist\PawPals.exe (no Python needed on the target PC).
cd /d "%~dp0"
python -m pip install --upgrade PySide6-Essentials pyinstaller
python -m PyInstaller --onefile --noconsole --name PawPals --paths . --hidden-import desktodo.app --hidden-import PySide6.QtNetwork desktop_cats.pyw
echo.
echo Done: dist\PawPals.exe
pause
