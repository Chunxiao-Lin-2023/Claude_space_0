"""recover painted textures from old renders: python3 recover.py <id> <mat B|F> <tags...>  -> rec/<id>_<mat>.png"""
import sys, os, io, base64, numpy as np
from PIL import Image, ImageFilter
ID, MAT = sys.argv[1], sys.argv[2]; TAGS = sys.argv[3:]
HD = '/home/claude/claude_space_0/yedang/art/hd/'; BP = 'bp/'
os.makedirs('rec', exist_ok=True)
def trimbox(a): 
    m = np.asarray(a.split()[3]) > 8; ys, xs = np.where(m); return (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
tex0 = Image.open(f'{BP}{ID}__{TAGS[0]}__tex{MAT}.png').convert('RGBA'); TW, TH = tex0.size
base = np.asarray(tex0).astype(np.float32)
acc = np.zeros((TH, TW, 3), np.float64); wacc = np.zeros((TH, TW), np.float64)
for tag in TAGS:
    otag = 'full' if tag == 'back' else tag
    img = Image.open(f'{BP}{ID}__{tag}__img.png').convert('RGBA')
    old = Image.open(f'{HD}{ID}_{otag}.webp').convert('RGBA')
    if tag == 'back': old = old.transpose(Image.FLIP_LEFT_RIGHT)
    bb = trimbox(img); x0, y0, x1, y1 = bb
    if otag not in ('full', 'full2'):
        c = 0.86 if ID == 'fule' else 0.9; y1 = y0 + int((y1 - y0) * c)
    cw, ch = x1 - x0, y1 - y0
    sx, sy = old.width / cw, old.height / ch
    if abs(sx - sy) > 0.03 and tag != 'back': print('warn aspect', tag, sx, sy)
    def C(n, rs=Image.NEAREST):
        return np.asarray(Image.open(f'{BP}{ID}__{tag}__{n}.png').convert('RGBA').crop((x0, y0, x1, y1)).resize(old.size, rs))
    uv = C('uv' + MAT); sh = C('sh' + MAT, Image.BILINEAR).astype(np.float32); ia = C('img', Image.BILINEAR)
    o = np.asarray(old).astype(np.float32)
    if tag != 'back':
        iou = ((ia[..., 3] > 128) & (o[..., 3] > 128)).sum() / max(1, (ia[..., 3] > 128).sum())
        print(tag, 'iou %.3f' % iou, 'scale %.2f' % sx)
        if iou < 0.9: print('  skip (misaligned)'); continue
    m = (uv[..., 3] == 255) & ((uv[..., 0].astype(int) + uv[..., 1] + uv[..., 2]) > 0) & (o[..., 3] > 250)
    # erode: drop pixels whose neighbours are not the same material (outline, antialias)
    mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)); m = np.asarray(mi) > 128
    # uv discontinuity filter: neighbours must have close uv
    R = uv[..., 0].astype(np.float64); G = uv[..., 1].astype(np.float64); B = uv[..., 2].astype(np.int64)
    u = (R + ((B // 16) + 0.5) / 16) / 255; v = (G + ((B % 16) + 0.5) / 16) / 255
    du = np.abs(np.roll(u, 1, 1) - u) + np.abs(np.roll(v, 1, 0) - v); m &= du < 0.02
    ys, xs = np.where(m)
    shade = np.clip(sh[ys, xs, :3] / 255.0, 0.08, 1.2)
    col = np.clip(o[ys, xs, :3] / shade, 0, 255)
    tx = np.clip((u[ys, xs] * TW).astype(int), 0, TW - 1); ty = np.clip((v[ys, xs] * TH).astype(int), 0, TH - 1)
    w = (shade.mean(1) ** 2) * (sx ** 2 if tag != 'back' else 0.05 * sx ** 2)
    # splat radius ~ texels per pixel
    rad = max(1, int(round(TW / 2048 * 2.2 / max(sx, 0.3))))
    for dy in range(-rad, rad + 1):
        for dx in range(-rad, rad + 1):
            ww = w * np.exp(-(dx * dx + dy * dy) / (rad * rad + 1e-6))
            X = np.clip(tx + dx, 0, TW - 1); Y = np.clip(ty + dy, 0, TH - 1)
            np.add.at(acc, (Y, X), col * ww[:, None]); np.add.at(wacc, (Y, X), ww)
    print(tag, 'pixels', len(ys))
seen = wacc > 1e-9
rec = np.where(seen[..., None], acc / np.maximum(wacc, 1e-9)[..., None], 0)
# push-pull fill
def pushpull(img, wt):
    if min(img.shape[:2]) <= 4: 
        tot = wt.sum(); return np.broadcast_to((img * wt[..., None]).sum((0, 1)) / max(tot, 1e-9), img.shape).copy()
    h, w = img.shape[:2]; h2, w2 = h // 2, w // 2
    iw = (img * wt[..., None])[:h2 * 2, :w2 * 2].reshape(h2, 2, w2, 2, 3).sum((1, 3)); ww = wt[:h2 * 2, :w2 * 2].reshape(h2, 2, w2, 2).sum((1, 3))
    lo = pushpull(np.where(ww[..., None] > 0, iw / np.maximum(ww, 1e-9)[..., None], 0), np.minimum(ww, 1))
    up = np.repeat(np.repeat(lo, 2, 0), 2, 1); up = np.pad(up, ((0, h - up.shape[0]), (0, w - up.shape[1]), (0, 0)), mode='edge')
    a = np.minimum(wt, 1)[..., None]; return img * a + up * (1 - a)
wn = np.clip(wacc / (np.percentile(wacc[seen], 30) + 1e-9), 0, 1)
filled = pushpull(rec, wn)
# keep sharp original texels where the recovered colour matches the base texture (only where the base is opaque)
bop = base[..., 3] > 128
diff = np.abs(filled - base[..., :3]).mean(-1)
keep = np.asarray(Image.fromarray((((diff < 12) & bop) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32) / 255
# far from anything observed: trust the base where it is opaque
sz = max(3, int(TW / 2048 * 24)) | 1
near = np.asarray(Image.fromarray(((wn > 0.05) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(sz)).filter(ImageFilter.GaussianBlur(sz / 3))).astype(np.float32) / 255
keep = np.maximum(keep, (1 - near) * bop)[..., None]
outc = base[..., :3] * keep + filled * (1 - keep)
al = np.full((TH, TW), 255.0) if MAT == 'B' else base[..., 3]
out = np.concatenate([outc, al[..., None]], -1)
Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(f'rec/{ID}_{MAT}.png')
Image.fromarray((np.minimum(wn, 1) * 255).astype(np.uint8)).save(f'rec/{ID}_{MAT}_seen.png')
print('saved', f'rec/{ID}_{MAT}.png', 'seen %.1f%%' % (seen.mean() * 100))
