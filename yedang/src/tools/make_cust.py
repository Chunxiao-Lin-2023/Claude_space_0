"""Round 13: pawn-shop customers as polished 2D portraits rendered from the VRM kit (tools/customers.json -> tools/shoot_cust.js -> CUST/<id>__n.png).
Writes art/<id>_n.webp (300 px wide) + art/hd/<id>_n.webp (<=620 px) and updates both manifests. Run: python3 tools/make_cust.py"""
import os, json, glob
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(D, '..', 'art'); HD = os.path.join(ART, 'hd')
CUST = os.environ.get('CUST', '/tmp/cust')
man = json.load(open(os.path.join(ART, 'manifest.json'))); hdp = os.path.join(HD, 'manifest.json'); hdm = json.load(open(hdp))
def trim(im):
    im = im.convert('RGBA'); return im.crop(im.split()[3].point(lambda v: 255 if v > 8 else 0).getbbox())
for f in sorted(glob.glob(os.path.join(CUST, '*__n.png'))):
    cid = os.path.basename(f).split('__')[0]; im = trim(Image.open(f)); im = im.crop((0, 0, im.width, min(im.height, int(im.width * 1.15))))
    s = im.resize((300, round(im.height * 300 / im.width)), Image.LANCZOS); p = os.path.join(ART, cid + '_n.webp'); s.save(p, 'WEBP', quality=72, method=6); man[cid + '_n'] = os.path.getsize(p)
    w = min(620, im.width); h = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); h.save(os.path.join(HD, cid + '_n.webp'), 'WEBP', quality=70, method=4)
    if isinstance(hdm, list):
        if cid + '_n' not in hdm: hdm.append(cid + '_n')
    else: hdm[cid + '_n'] = 1
    print(cid, s.size)
if isinstance(hdm, list): hdm = sorted(set(hdm))
json.dump(man, open(os.path.join(ART, 'manifest.json'), 'w'), indent=0); json.dump(hdm, open(hdp, 'w'), indent=0)
