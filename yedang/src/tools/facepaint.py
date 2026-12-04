"""mature makeup on a VRoid face texture: remove cheek blush, add eyeshadow + lipstick. coords in 512-space of the 1024 texture"""
import sys
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1], sys.argv[2]
lip = tuple(int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '170,30,55').split(','))
shadow = tuple(int(x) for x in (sys.argv[4] if len(sys.argv) > 4 else '90,40,80').split(','))
keep_blush = len(sys.argv) > 5 and sys.argv[5] == 'blush'
third_eye = len(sys.argv) > 5 and sys.argv[5] == 'eye3'
im = Image.open(src).convert('RGBA'); W = im.width; k = W / 512
skin = im.getpixel((int(256 * k), int(210 * k)))
def soft(shapes, col, alpha, blur):
    lay = Image.new('L', im.size, 0); d = ImageDraw.Draw(lay)
    for (x0, y0, x1, y1) in shapes: d.ellipse([v * k for v in (x0, y0, x1, y1)], fill=alpha)
    lay = lay.filter(ImageFilter.GaussianBlur(blur * k))
    col_im = Image.new('RGBA', im.size, col[:3] + (255,)); return Image.composite(col_im, Image.new('RGBA', im.size, (0, 0, 0, 0)), lay), lay
# 1) cheeks back to skin (cute characters keep a little)
cover, m = soft([(100, 290, 205, 352), (307, 290, 412, 352)], skin, 120 if keep_blush else 235, 10)
im = Image.composite(Image.new('RGBA', im.size, skin[:3] + (255,)), im, m)
# 2) eyeshadow above the eye holes
_, m = soft([(140, 250, 222, 282), (290, 250, 372, 282)], shadow, 85, 8)
im = Image.composite(Image.new('RGBA', im.size, shadow + (255,)), im, m)
# 3) lipstick around the mouth line
_, m = soft([(232, 380, 280, 396)], lip, 200, 2.2)
im = Image.composite(Image.new('RGBA', im.size, lip + (255,)), im, m)
if third_eye:  # 玛瑙's third eye, closed, on the forehead
    d = ImageDraw.Draw(im); cx, cy = 256 * k, 196 * k
    d.ellipse([cx - 16 * k, cy - 7 * k, cx + 16 * k, cy + 7 * k], fill=(250, 240, 235, 255), outline=(60, 20, 40, 255), width=int(2 * k))
    d.ellipse([cx - 7 * k, cy - 6 * k, cx + 7 * k, cy + 6 * k], fill=(150, 30, 60, 255)); d.ellipse([cx - 3 * k, cy - 3 * k, cx + 3 * k, cy + 3 * k], fill=(20, 5, 10, 255))
im.save(out)
