import sys, glob, os
from PIL import Image, ImageDraw
d = sys.argv[1]; cols = int(sys.argv[2]) if len(sys.argv) > 2 else 4
fs = sorted(f for f in glob.glob(d + "/*.png") if not f.endswith("_all.png"))
ims = [Image.open(f).convert("RGBA") for f in fs]
w = max(i.width for i in ims); h = max(i.height for i in ims)
rows = (len(ims) + cols - 1) // cols
s = Image.new("RGBA", (w * cols, h * rows), (215, 215, 222, 255))
dr = ImageDraw.Draw(s)
for k, (f, i) in enumerate(zip(fs, ims)):
    x, y = (k % cols) * w, (k // cols) * h
    s.alpha_composite(i, (x, y)); dr.text((x + 4, y + 4), os.path.basename(f)[:-4], fill=(0, 0, 0, 255))
s.save(d + "/_all.png")
