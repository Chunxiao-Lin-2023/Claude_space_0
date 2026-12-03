"""Build the game's art (src/art/*.webp + src/art/manifest.json) from the rendered/collected sources.
Sources (not in the repo): VRM renders in RENDERS (tools/shoot2.js + render.html, see RULES.md) and the CC0 packs in RAW.
Run: python3 tools/make_art.py  (needs Pillow)"""
import os, json, glob
from PIL import Image, ImageDraw, ImageFilter, ImageChops
Image.MAX_IMAGE_PIXELS = None
D = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(D, '..', 'art')
RENDERS = os.environ.get('RENDERS', '/home/claude/vrmrender/out_h')
RAW = os.environ.get('RAW', '/home/claude/assets_raw/oga')
os.makedirs(OUT, exist_ok=True)
for _f in glob.glob(os.path.join(OUT, '*.webp')): os.remove(_f)
man = {}
def save(im, name, q=72):
    p = os.path.join(OUT, name + '.webp'); im.save(p, 'WEBP', quality=q, method=6); man[name] = os.path.getsize(p)
def trim(im):
    im = im.convert('RGBA'); bb = im.split()[3].point(lambda v: 255 if v > 8 else 0).getbbox(); return im.crop(bb)
def fit_w(im, w): return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def fit_h(im, h): return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
def half_from_render(path, cut=0.9):
    im = trim(Image.open(path)); return fit_w(im.crop((0, 0, im.width, int(im.height * cut))), 300)
# --- 3D renders (VRoid + wlily + Shikigami) ---
for f in sorted(glob.glob(os.path.join(RENDERS, '*__*.png'))):
    cid, tag = os.path.basename(f)[:-4].split('__')
    if tag in ('full', 'full2'): save(fit_h(trim(Image.open(f)), 480), f'{cid}_{tag}')
    else: save(half_from_render(f, 0.86 if cid == 'fule' else 0.9), f'{cid}_{tag}', 62 if tag == 'k' else 72)
# --- VN sprites (character_5, CC0) ---
# k = blink frame of n (same crop), y = shy, full2 = bond portrait (full body); qingteng's is her awakened (vine) form
def blush(im, pts, r):
    """anime blush on a 2D sprite: soft pink ovals + hatch strokes at pts (cheek centres), clipped to the sprite"""
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for x, y in pts: d.ellipse((x - r, y - r * 0.5, x + r, y + r * 0.5), fill=(255, 80, 110, 120))
    lay = lay.filter(ImageFilter.GaussianBlur(r * 0.35)); d = ImageDraw.Draw(lay)
    for x, y in pts:
        for i in (-1, 0, 1): d.line((x + i * r * 0.32 - r * 0.1, y + r * 0.15, x + i * r * 0.32 + r * 0.1, y - r * 0.15), fill=(225, 60, 90, 170), width=max(1, round(r * 0.08)))
    lay.putalpha(ImageChops.multiply(lay.split()[3], im.split()[3]))
    return Image.alpha_composite(im, lay)
VN = {'qingteng': ('1', dict(n='concept', h='happy', a='angry', s='sad', u='surprise', k='blink', full2='whappy')),
      'xi': ('2', dict(n='concept', h='happy', a='angry', s='sad', u='surprise', k='blink', y='shy', full2='happy')),
      'jiaoling': ('3', dict(n='concept', h='happy', a='plot', s='sad', u='surprise', k='blink', y='shy', full2='happy')),
      'yingkui': ('4', dict(n='normal', h='happy', a='angry', s='sad', u='surprise', k='blink', y='shy', full2='happy')),
      'baiyan': ('5', dict(n='doubt', h='shy', a='hate', s='sad', u='surprise'))}
for cid, (p, mp) in VN.items():
    base = os.path.join(RAW, 'x_character_5', f'cha {p}', 'image')
    for tag, nm in mp.items():
        im = trim(Image.open(os.path.join(base, f'pl{p} {nm}.png')))
        if tag == 'full2': save(fit_h(im, 480), f'{cid}_full2'); continue
        if tag == 'n': save(fit_h(im, 480), f'{cid}_full')
        half = fit_w(im.crop((0, 0, im.width, int(im.width * 1.25))), 300)
        if tag == 'k':  # only keep a blink frame that lines up with the neutral one
            nim = trim(Image.open(os.path.join(base, f'pl{p} {mp["n"]}.png')))
            if nim.size != im.size: print('skip blink', cid, nim.size, im.size); continue
        save(half, f'{cid}_{tag}', 62 if tag == 'k' else 72)
        if cid == 'qingteng' and tag == 'h': save(blush(half, [(108, 168), (196, 166)], 22), 'qingteng_y')
# --- single 2D characters ---
def single(src, cid, cut=None, full=False):
    im = trim(Image.open(os.path.join(RAW, src)))
    if full: save(fit_h(im, 480), f'{cid}_full')
    save(fit_w(im.crop((0, 0, im.width, min(im.height, int(im.width * (cut or 1.25))))), 300), f'{cid}_n')
single('succubus.png', 'yeqiang', full=True)
save(blush(Image.open(os.path.join(OUT, 'yeqiang_n.webp')).convert('RGBA'), [(78, 252), (152, 250)], 20), 'yeqiang_y')
for s, cid in [('x_dastashiart/ks.png', 'c_bone'), ('x_dastashiart/p.png', 'c_pumpkin'), ('x_dastashiart/dn.png', 'c_catgirl'),
               ('x_dastashiart/vk.png', 'c_devil'), ('x_dastashiart/dm.png', 'c_marigold'), ('chica_pmorado_3.png', 'c_violet')]:
    single(s, cid)
for i in range(1, 9):
    im = trim(Image.open(os.path.join(RAW, 'x_allanime-11-28-2020', 'AllAnime', f'Sample{i}.png'))); save(fit_w(im, 260), f'c_anime{i}_n')
# --- painted portraits (Lorestrome, CC0): 300px grid, 6 per row; take 24 ---
P = Image.open(os.path.join(RAW, 'portraits.jpg')).convert('RGB')
for k in range(24):
    r, c = divmod(k * 3 + (k % 3), 6)
    save(P.crop((c * 300, r * 300, c * 300 + 300, r * 300 + 300)).resize((168, 168), Image.LANCZOS), f'adv{k}', 74)
# --- pixel faces (cyber, CC0): 48px tiles ---
n = 0
for f in sorted(glob.glob(os.path.join(RAW, 'x_cyber_copperhill', '*.png'))):
    im = Image.open(f).convert('RGBA')
    for y in range(0, im.height, 48):
        for x in range(0, im.width, 48):
            t = im.crop((x, y, x + 48, y + 48))
            if t.getbbox() and n < 18: save(t.resize((96, 96), Image.NEAREST), f'px{n}', 90); n += 1
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=0, sort_keys=True)
print(len(man), 'images,', sum(man.values()) // 1024, 'KB')
