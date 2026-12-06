"""grid.py DIR kind cols -- one cell per action (frames side by side within the cell), labelled."""
import glob, os, sys
from PIL import Image, ImageDraw
d, kind, cols = sys.argv[1], sys.argv[2], int(sys.argv[3])
fs = sorted(glob.glob(os.path.join(d, kind + "_*.png")))
acts = {}
for f in fs:
    b = os.path.basename(f)[len(kind) + 1:-4]
    a, i = b.rsplit("_", 1)
    acts.setdefault(a, []).append(f)
import bpy; order = [a for a in __import__("actions3d").ACTIONS if a in acts]
cw, ch = 0, 0
cells = []
for a in order:
    ims = [Image.open(f).convert("RGBA") for f in acts[a]]
    ims = [im.resize((im.width // 2, im.height // 2)) for im in ims]
    w = sum(i.width for i in ims); h = max(i.height for i in ims)
    c = Image.new("RGBA", (w, h), (218, 218, 224, 255))
    x = 0
    for im in ims:
        c.alpha_composite(im, (x, 0)); x += im.width
    ImageDraw.Draw(c).text((4, 2), a, fill=(0, 0, 0, 255))
    cells.append(c)
cw = max(c.width for c in cells); ch = max(c.height for c in cells)
rows = (len(cells) + cols - 1) // cols
S = Image.new("RGBA", (cw * cols, ch * rows), (200, 200, 206, 255))
for k, c in enumerate(cells):
    S.alpha_composite(c, ((k % cols) * cw, (k // cols) * ch))
S.save(os.path.join(d, "_grid_%s.png" % kind))
print(S.size)
