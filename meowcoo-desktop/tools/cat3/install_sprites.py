"""install_sprites.py OUT DEST -- copy the rendered sheets into the app (desktopcats/sprites3d), brightened a little
(the renders come out a touch grey under the AgX view) and re-encoded."""
import json, os, shutil, sys
from PIL import Image, ImageEnhance
src, dst = sys.argv[1], sys.argv[2]
for kind in ("maomao", "gugu"):
    s, d = os.path.join(src, kind), os.path.join(dst, kind)
    os.makedirs(d, exist_ok=True)
    meta = json.load(open(os.path.join(s, "meta.json")))
    for n in meta["actions"]:
        im = Image.open(os.path.join(s, n + ".webp")).convert("RGBA")
        a = im.getchannel("A")
        rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(im.convert("RGB")).enhance(1.15)).enhance(1.05)
        out = rgb.convert("RGBA")
        out.putalpha(a)
        out.save(os.path.join(d, n + ".webp"), "WEBP", quality=90, method=6)
    with open(os.path.join(d, "meta.json"), "w") as f:
        json.dump(meta, f, separators=(",", ":"))
    print(kind, len(meta["actions"]), sum(os.path.getsize(os.path.join(d, x)) for x in os.listdir(d)) // 1024, "KB")
