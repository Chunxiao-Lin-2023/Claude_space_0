#!/bin/bash
# Builds dist/MeowCoo.app (runs on Macs without Python). Run once on a Mac.
cd "$(dirname "$0")"
VENV="$HOME/.desktop_cats_venv"
[ -x "$VENV/bin/python" ] || python3 -m venv "$VENV"
"$VENV/bin/python" -m pip install --upgrade PySide6-Essentials pyinstaller
"$VENV/bin/python" -m PyInstaller --windowed --noconfirm --name MeowCoo --paths . --hidden-import desktodo.app --hidden-import PySide6.QtNetwork desktop_cats.pyw
echo ""
echo "Done: dist/MeowCoo.app  (drag it into Applications)"
read -n 1 -s -r -p "Press any key to close…"
