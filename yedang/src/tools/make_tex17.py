"""Round 17 textures (28 new companions). Needs the raw VRoid textures in /tmp/tex (tools/dumptex.js for bodies, tools/dumpface.js <vrm> <tag> for faces).
Writes /home/claude/vrmrender/tex/*.png (served at /vrmrender/tex/) and a webp copy in tools/tex/.
 - leotards: Vita's leotard lifted onto the bare HairSample_Female body and recoloured with a luminance ramp (as comp.py)
 - skin: dark-elf grey-violet, ghost pale, slime pale aqua (multiplies the skin only)
 - faces: facepaint.py makeup for the mature ones, skin tint for the special races"""
import os, subprocess
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); T = '/tmp/tex/'; OUT = os.environ.get('TEXOUT', '/home/claude/vrmrender/tex')
def L(n): return np.asarray(Image.open(T + n + '.png').convert('RGBA').resize((2048, 2048), Image.LANCZOS)).astype(np.float32)
def save(a, name):
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8)); im.save(f'{OUT}/{name}.png'); im.save(f'{D}/tex/{name}.webp', 'WEBP', quality=92, method=6)
HSF, VITA = L('HairSample_Female'), L('Vita')
LEO = np.abs(VITA[..., :3] - HSF[..., :3]).sum(-1) > 70          # Vita's leotard pixels
def ramp(px, a, b):
    lum = (0.3 * px[..., 0] + 0.59 * px[..., 1] + 0.11 * px[..., 2]) / 255.0
    lum = np.clip((lum - 0.05) / 0.75, 0, 1)
    return np.array(a, np.float32)[None, :] * (1 - lum[..., None]) + np.array(b, np.float32)[None, :] * lum[..., None]
def skin(a, mul, add=(0, 0, 0), mask=None):
    m = ~LEO if mask is None else mask; a = a.copy(); a[m, :3] = a[m, :3] * np.array(mul, np.float32) + np.array(add, np.float32); return a
def leotard(a, lo, hi):
    a = a.copy(); a[LEO, :3] = ramp(VITA[LEO][:, :3], lo, hi); return a
LEOS = {'lt_green': ([12, 38, 14], [110, 185, 90]), 'lt_violet': ([12, 6, 22], [110, 70, 150]), 'lt_teal': ([4, 40, 64], [70, 210, 215]),
        'lt_black': ([8, 8, 12], [80, 76, 92]), 'lt_jade': ([4, 48, 34], [90, 205, 150]), 'lt_red': ([30, 4, 6], [215, 50, 40]), 'lt_navy': ([6, 10, 30], [70, 90, 150])}
for n, (lo, hi) in LEOS.items(): save(leotard(HSF, lo, hi), n)
DARK = (0.56, 0.5, 0.64)                                           # dark elf skin
save(skin(leotard(HSF, *LEOS['lt_violet']), DARK), 'lt_violet_dk')
save(skin(HSF, (0.92, 0.95, 1.0), (14, 14, 20), np.ones(LEO.shape, bool)), 'b_ghost')
save(skin(HSF, (0.82, 0.97, 1.05), (10, 22, 30), np.ones(LEO.shape, bool)), 'b_slime')
# faces
F = lambda n: np.asarray(Image.open(T + n + '_Face_00_SKIN.png').convert('RGBA')).astype(np.float32)
def fsave(a, name): save(a, name)
fsave(skin(F('vita'), DARK, mask=np.ones(F('vita').shape[:2], bool)), 'f_yelan')
fsave(skin(F('hsf'), (0.92, 0.95, 1.0), (14, 14, 20), np.ones(F('hsf').shape[:2], bool)), 'f_youlan')
fsave(skin(F('vivi'), (0.82, 0.97, 1.05), (10, 22, 30), np.ones(F('vivi').shape[:2], bool)), 'f_bobo')
MK = [('shino', 'f_yuzao', '190,40,60', '150,70,40'), ('dark', 'f_mengniang', '150,50,60', '90,60,70'), ('shibu', 'f_liuruyan', '170,20,40', '110,40,50'),
      ('A', 'f_wenwan', '200,90,90', '150,110,100'), ('shino', 'f_canglan', '150,70,90', '80,90,130'), ('dark', 'f_maoyou', '180,30,60', '120,30,70'),
      ('shibu', 'f_biyi', '160,40,70', '40,110,80'), ('B', 'f_kalin', '150,40,40', '90,60,50'), ('shino', 'f_xueqi', '170,120,170', '120,150,200'),
      ('vita', 'f_xingyao', '180,100,140', '90,90,160'), ('dark', 'f_anling', '120,40,70', '70,50,90')]
for src, out, lip, sh in MK:
    subprocess.run(['python3', D + '/facepaint.py', f'{T}{src}_Face_00_SKIN.png', f'{OUT}/{out}.png', lip, sh], check=True)
    Image.open(f'{OUT}/{out}.png').save(f'{D}/tex/{out}.webp', 'WEBP', quality=92, method=6)
# 鸦羽: AvatarSample_A's painted inner top + tights on another body
save(L('AvatarSample_A'), 'b_A')
# 卡琳: wine leotard on AvatarSample_B's tanned skin
save(leotard(L('AvatarSample_B'), [26, 4, 10], [150, 30, 50]), 'lt_wine_tan')
print('ok')
