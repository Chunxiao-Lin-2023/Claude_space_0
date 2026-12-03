"""Rebuild the composed textures used by tools/designs.json (the four kitbashed heroines).
1) node tools/dumptex.js <vrm...>  -> /tmp/tex/<Model>.png body textures (fem_vroid, Vita, VULPEK_V2, AvatarSample_A, HairSample_Female)
   node tools/dumpface.js <vrm> <tag> -> /tmp/tex/<tag>_Face_00_SKIN.png etc. (vic = Victoria_Rubin, shibu = Sendagaya_Shibu, shino = Sendagaya_Shino)
2) python3 tools/make_tex.py  (writes vrmrender/tex/*.png, served at /vrmrender/tex/)"""
import json, subprocess, os
import numpy as np
from PIL import Image, ImageDraw
D = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('TEXOUT', '/home/claude/vrmrender/tex'); os.makedirs(OUT, exist_ok=True)
spec = [{"base": "HairSample_Female", "out": OUT + "/firo.png", "layers": [{"from": "Vita", "ref": "HairSample_Female", "ramp": [[10, 3, 8], [175, 20, 50]]}]},
        {"base": "HairSample_Female", "out": OUT + "/lace.png", "layers": [{"from": "AvatarSample_A", "ref": "HairSample_Female"}]},
        {"base": "HairSample_Female", "out": OUT + "/zi2.png", "layers": [{"from": "VULPEK_V2", "ref": "fem_vroid", "thr": 90, "region": [0.22, 0, 0.78, 0.5]}, {"from": "VULPEK_V2", "ref": "fem_vroid", "thr": 40, "region": [0.22, 0.44, 0.78, 0.64]}, {"from": "VULPEK_V2", "ref": "fem_vroid", "thr": 90, "region": [0, 0.5, 1, 1], "only": "gold"}]}]
json.dump(spec, open('/tmp/_spec.json', 'w')); subprocess.run(['python3', D + '/comp.py', '/tmp/_spec.json'], check=True)
# 苏绾: no collar, plunging V to the navel, open back (torso column: front 0.36-0.64, back halves at the 0.22 / 0.78 edges)
base = np.asarray(Image.open('/tmp/tex/HairSample_Female.png').convert('RGBA').resize((2048, 2048)))
zi = np.asarray(Image.open(OUT + '/zi2.png').convert('RGBA')).copy(); W = 2048
m = Image.new('L', (W, W), 0); d = ImageDraw.Draw(m)
d.rectangle([int(W * .22), 0, int(W * .78), int(W * .112)], fill=255)
d.rectangle([int(W * .22), int(W * .112), int(W * .30), int(W * .40)], fill=255); d.rectangle([int(W * .70), int(W * .112), int(W * .78), int(W * .40)], fill=255)
d.polygon([(W * .425, W * .112), (W * .575, W * .112), (W * .515, W * .33), (W * .485, W * .33)], fill=255)
M = np.asarray(m) > 0; zi[M] = base[M]; Image.fromarray(zi).save(OUT + '/zi4a.png')
# makeup: no blush, eyeshadow, lipstick
for src, out, lip, sh in [('vic', 'dai_face', '170,30,55', '90,40,80'), ('shibu', 'firo_face', '120,10,30', '70,20,40'), ('shino', 'zi_face', '140,40,90', '80,40,100')]:
    subprocess.run(['python3', D + '/facepaint.py', f'/tmp/tex/{src}_Face_00_SKIN.png', f'{OUT}/{out}.png', lip, sh], check=True)
print('textures in', OUT)
