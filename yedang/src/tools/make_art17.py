"""Round 17: add the new companions' portraits to src/art without touching anything else (make_art.py rebuilds everything from
sources that are no longer all on disk). Same crops/sizes as make_art.py. Run: RENDERS=/home/claude/vrmrender/out_h python3 tools/make_art17.py id1,id2,...
_full can be replaced by the live-GLB card (src/test/cards.js -> /tmp/cards/<id>_full.png) with CARDS=/tmp/cards."""
import os, sys, json, glob
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(D, '..', 'art'); HD = os.path.join(OUT, 'hd')
RENDERS = os.environ.get('RENDERS', '/home/claude/vrmrender/out_h'); CARDS = os.environ.get('CARDS')
ids = sys.argv[1].split(',')
man = json.load(open(os.path.join(OUT, 'manifest.json'))); hdn = set(json.load(open(os.path.join(HD, 'manifest.json'))))
def trim(im):
    im = im.convert('RGBA'); bb = im.split()[3].point(lambda v: 255 if v > 8 else 0).getbbox(); return im.crop(bb)
def fit_w(im, w): return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def fit_h(im, h): return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
def save(im, name, q=72):
    p = os.path.join(OUT, name + '.webp'); im.save(p, 'WEBP', quality=q, method=6); man[name] = os.path.getsize(p)
n = 0
for cid in ids:
    for f in sorted(glob.glob(os.path.join(RENDERS, cid + '__*.png'))):
        tag = os.path.basename(f)[:-4].split('__')[1]
        if tag == 'full' and CARDS and os.path.exists(os.path.join(CARDS, cid + '_full.png')): f = os.path.join(CARDS, cid + '_full.png')
        im = trim(Image.open(f))
        if tag in ('full', 'full2'): save(fit_h(im, 480), f'{cid}_{tag}'); hd = fit_h(im, min(960, im.height))
        else:
            save(fit_w(im.crop((0, 0, im.width, int(im.height * 0.9))), 300), f'{cid}_{tag}', 62 if tag == 'k' else 72)
            hd = im.crop((0, 0, im.width, int(im.height * 0.9))); hd = fit_w(hd, min(620, hd.width))
        hd.save(os.path.join(HD, f'{cid}_{tag}.webp'), 'WEBP', quality=62 if tag == 'k' else 70, method=4); hdn.add(f'{cid}_{tag}'); n += 1
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=0, sort_keys=True)
json.dump(sorted(hdn), open(os.path.join(HD, 'manifest.json'), 'w'), indent=0)
print(n, 'images for', len(ids), 'ids;', len(man), 'in manifest')
