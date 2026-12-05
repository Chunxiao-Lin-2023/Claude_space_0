"""Round 18 textures (8 captured commanders). Needs the raw VRoid textures in /tmp/tex (tools/dumptex.js, tools/dumpface.js) as make_tex17.py.
Writes /home/claude/vrmrender/tex/*.png (served at /vrmrender/tex/) and a webp copy in tools/tex/.
 - lt_silver: Vita's leotard recoloured silver-white (under 凌霜's armour); lt_sand_tan: sand bodysuit on AvatarSample_B's tanned skin (沙月)
 - faces: facepaint.py makeup; f_vclean = Vita's face without the cheek circuit markings (明弦, base of 凌霜's); 狼牙 also gets a scar over her left eyebrow"""
import os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); T = '/tmp/tex/'; OUT = os.environ.get('TEXOUT', '/home/claude/vrmrender/tex')
def L(n): return np.asarray(Image.open(T + n + '.png').convert('RGBA').resize((2048, 2048), Image.LANCZOS)).astype(np.float32)
def save(a, name):
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8)); im.save(f'{OUT}/{name}.png'); im.save(f'{D}/tex/{name}.webp', 'WEBP', quality=92, method=6)
HSF, VITA = L('HairSample_Female'), L('Vita')
LEO = np.abs(VITA[..., :3] - HSF[..., :3]).sum(-1) > 70
def ramp(px, a, b):
    lum = (0.3 * px[..., 0] + 0.59 * px[..., 1] + 0.11 * px[..., 2]) / 255.0
    lum = np.clip((lum - 0.05) / 0.75, 0, 1)
    return np.array(a, np.float32)[None, :] * (1 - lum[..., None]) + np.array(b, np.float32)[None, :] * lum[..., None]
a = HSF.copy(); a[LEO, :3] = ramp(VITA[LEO][:, :3], [70, 76, 92], [236, 238, 246]); save(a, 'lt_silver')
a = L('AvatarSample_B'); a[LEO, :3] = ramp(VITA[LEO][:, :3], [40, 14, 8], [196, 150, 98]); save(a, 'lt_sand_tan')   # 沙月: sand bodysuit on B's tanned skin (hides B's painted crop top)
# Vita's face has cyan circuit markings on the cheeks: mask them (not skin-coloured: g or b above r), then fill by repeated blur (cheap inpaint)
def clean_vita():
    im = Image.open(T + 'vita_Face_00_SKIN.png').convert('RGBA'); a = np.asarray(im).astype(np.float32)
    m = (a[..., 2] > a[..., 0] - 8) | (a[..., 1] > a[..., 0] - 4); m &= a[..., 3] > 0
    mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)); m = np.asarray(mi) > 0
    f = a.copy(); f[m, :3] = a[~m, :3].mean(0)
    for r in (24, 12, 6, 3):
        for _ in range(6):
            b = np.asarray(Image.fromarray(f.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32); f[m] = b[m]
    f[..., 3] = a[..., 3]; p = '/tmp/r18/vita_clean_Face_00_SKIN.png'; os.makedirs('/tmp/r18', exist_ok=True); Image.fromarray(f.clip(0, 255).astype(np.uint8)).save(p); return p
VC = clean_vita(); Image.open(VC).save(f'{OUT}/f_vclean.png'); Image.open(VC).save(f'{D}/tex/f_vclean.webp', 'WEBP', quality=92, method=6)
MK = [('shibu', 'f_langya', '150,70,70', '70,70,60'), ('shino', 'f_qiongyu', '190,90,70', '150,110,60'), ('dark', 'f_yinzhu', '130,50,120', '90,60,130'),
      (VC, 'f_lingshuang', '190,100,100', '150,140,110'), ('shino', 'f_zhuyan', '185,20,40', '130,50,50')]
for src, out, lip, sh in MK:
    subprocess.run(['python3', D + '/facepaint.py', src if src.startswith('/') else f'{T}{src}_Face_00_SKIN.png', f'{OUT}/{out}.png', lip, sh], check=True)
    if out == 'f_langya':  # scar: a pale slanted line across the left brow (512-space coords)
        im = Image.open(f'{OUT}/{out}.png').convert('RGBA'); k = im.width / 512
        lay = Image.new('L', im.size, 0); d = ImageDraw.Draw(lay); d.line([(318 * k, 212 * k), (338 * k, 262 * k)], fill=230, width=int(4 * k))
        lay = lay.filter(ImageFilter.GaussianBlur(0.8 * k)); im = Image.composite(Image.new('RGBA', im.size, (196, 128, 122, 255)), im, lay); im.save(f'{OUT}/{out}.png')
    Image.open(f'{OUT}/{out}.png').save(f'{D}/tex/{out}.webp', 'WEBP', quality=92, method=6)
print('ok')
