"""Renders the cat icon (the tray icon, drawn in code) to packaging/icon.png, icon.ico and icon.icns.
Run once after changing the icon:  QT_QPA_PLATFORM=offscreen python3 packaging/make_icons.py"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

from PySide6.QtWidgets import QApplication  # noqa: E402

app = QApplication([])
from desktopcats.app import tray_pixmap  # noqa: E402
from PIL import Image  # noqa: E402

pm = tray_pixmap(1024)
png = os.path.join(HERE, "icon.png")
pm.save(png)
im = Image.open(png).convert("RGBA")
bbox = im.getbbox()                       # trim, then centre on a square with a small margin
im = im.crop(bbox)
side = int(max(im.size) * 1.08)
sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
sq.paste(im, ((side - im.size[0]) // 2, (side - im.size[1]) // 2))
sq = sq.resize((1024, 1024), Image.LANCZOS)
sq.save(png)
sq.save(os.path.join(HERE, "icon.ico"), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
sq.save(os.path.join(HERE, "icon.icns"))
print("wrote icon.png / icon.ico / icon.icns")
