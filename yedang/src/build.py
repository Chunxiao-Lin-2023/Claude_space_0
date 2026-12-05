"""Build 魔城夜当 into single pages.
   out/test.html     standalone + window.__dbg hooks (serve from repo root: /yedang/src/out/test.html; art via out/art -> ../art)
   out/artifact.html claude.ai artifact (all art inlined as data URIs)
   ../index.html + ../art/*.webp   only with --deploy (GitHub Pages: the page loads art/<name>.webp from its own folder)"""
import os, re, sys, json, base64, shutil, subprocess, collections
D = os.path.dirname(os.path.abspath(__file__))
src = lambda f: open(os.path.join(D, f), encoding='utf-8').read()
ORDER = sorted(f for f in os.listdir(D) if re.match(r'^\d\d_.*\.js$', f))
game = '\n'.join(src(f) for f in ORDER)
S3 = sorted(f for f in os.listdir(os.path.join(D, 'story3')) if f.endswith('.js')) if os.path.isdir(os.path.join(D, 'story3')) else []
story3 = '\n'.join(src('story3/' + f) for f in S3)
game += '\n/* ===== story3: 《百夜赎月》 new main line ===== */\n' + story3 + '\nsplitStory();\n'
man = json.load(open(os.path.join(D, 'art', 'manifest.json')))
names = sorted(man)
errs = []
dup = [n for n, c in collections.Counter(re.findall(r'^(?:async )?function ([A-Za-z_0-9$]+)', game, re.M)).items() if c > 1]
if dup: errs.append('duplicate top-level functions: ' + ', '.join(dup))
scenes = set(re.findall(r"^  (\w+): \[", src('51_scenes.js'), re.M))
for sid in re.findall(r"scene: '(\w+)'", src('32_pawn.js')): 
    if sid not in scenes: errs.append('pawn chain scene missing: ' + sid)
for sid in re.findall(r"end: '(\w+)'", src('50_story.js')):
    if sid not in scenes: errs.append('story end scene missing: ' + sid)
heroes = re.findall(r"^  (\w+): \{ n: '[^']+', t: '", src('10_data.js'), re.M)
for h in heroes:
    if h + '_n' not in man and not os.environ.get('NOART'): errs.append('no portrait art for hero ' + h)  # NOART=1 skips this one check (testing before art is delivered)
for f, n in re.findall(r"\['(c_\w+|px\d+|huxian)', '([^']+)'\]", src('10_data.js')):
    if f + '_n' not in man and f not in man: errs.append('customer art missing: ' + f)
for who in set(re.findall(r"\[\s*'(\w+)', '[nhasu]', ", src('51_scenes.js'))):
    if who not in heroes and who not in ('you', 'yongzhe', 'baiyan', 'huxian', 'c_mask', 'guard', 'zongguan'): errs.append('unknown speaker in scenes: ' + who)
s3scenes = set(re.findall(r"^\s*(\w+): \[", story3, re.M))
for n in range(1, 31):
    for k in ('_open', '_end'):
        if 'n%02d%s' % (n, k) not in s3scenes: errs.append('new main line scene missing: n%02d%s' % (n, k))
roster = [r['id'] for r in json.load(open(os.path.join(D, 'love', 'roster_new.json')))]
for who in set(re.findall(r"\[\s*'(\w+)', '[nhasuywlp]', ", story3)):
    if who not in heroes and who not in roster and who not in ('you', 'yongzhe', 'baiyan', 'huxian', 'c_mask', 'guard', 'zongguan', 'ying', 'wangshu', 'shouyue', 'wumian', 'yelan_mo'): errs.append('unknown speaker in story3: ' + who)
for j in set(re.findall(r"join: '(\w+)'", story3)):
    if j not in heroes: errs.append('story3 joins a heroine not in HEROES yet: ' + j)
if errs: sys.exit('build check failed:\n  ' + '\n  '.join(errs))
tpl = src('template.html'); assert tpl.count('</style>') == 1
tpl = tpl.replace('</style>', '</style>\n<style>\n' + src('vendor/titlekit.css') + '</style>')
IOS = '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="魔城夜当"><meta name="theme-color" content="#120d1c">'
MD = os.path.join(D, '..', 'models')
mnames = sorted(f[:-4] for f in os.listdir(MD) if f.endswith('.glb')) if os.path.isdir(MD) else []
def model_ref():
    try: return subprocess.run(['git', 'log', '-1', '--format=%H', '--', 'yedang/models'], cwd=os.path.join(D, '..', '..'), capture_output=True, text=True).stdout.strip() or 'main'
    except Exception: return 'main'
hdp = os.path.join(D, 'art', 'hd', 'manifest.json')
hdnames = json.load(open(hdp)) if os.path.exists(hdp) else []
def inline():
    return 'const ART_INLINE={' + ','.join('"%s":"data:image/webp;base64,%s"' % (n, base64.b64encode(open(os.path.join(D, 'art', n + '.webp'), 'rb').read()).decode()) for n in names) + '};'
def page(kind):
    pre = {'standalone': '', 'test': 'window.__dbg={};', 'artifact': 'window.__ARTIFACT__=1;'}[kind]
    pre += 'const ART_NAMES=' + json.dumps(names) + ';' + (inline() if kind == 'artifact' else '')
    if kind != 'artifact': pre += 'const HD_NAMES=' + json.dumps(hdnames) + ';'
    base = {'standalone': 'models/', 'test': '../../models/', 'artifact': 'https://cdn.jsdelivr.net/gh/Chunxiao-Lin-2023/Claude_space_0@' + model_ref() + '/yedang/models/'}[kind]
    pre += 'const MODEL_BASE=' + json.dumps(base) + ';const MODEL_NAMES=' + json.dumps(mnames) + ';'
    body = tpl.replace('__IOSMETA__', IOS if kind != 'artifact' else '').replace('__SCRIPTS__', '<script>\n' + pre + '\n' + src('vendor/titlekit.js') + '\n' + src('vendor/hubsync.js') + '\n' + game + '\n</script>')
    return '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>' + body.replace('<body', '</head>\n<body', 1) + '\n</body>\n</html>\n'
out = os.path.join(D, 'out'); os.makedirs(out, exist_ok=True)
js = os.path.join(out, '_check.js'); open(js, 'w', encoding='utf-8').write('const ART_NAMES=[];const MODEL_NAMES=[];\n' + game)
r = subprocess.run(['node', '--check', js], capture_output=True, text=True)
if r.returncode: sys.exit('syntax error:\n' + r.stderr)
os.remove(js)
for k, f in [('test', 'test.html'), ('artifact', 'artifact.html')]:
    open(os.path.join(out, f), 'w', encoding='utf-8').write(page(k))
lnk = os.path.join(out, 'art')
if not os.path.exists(lnk): os.symlink('../art', lnk)
if '--deploy' in sys.argv:
    G = os.path.join(D, '..'); open(os.path.join(G, 'index.html'), 'w', encoding='utf-8').write(page('standalone'))
    ad = os.path.join(G, 'art'); os.makedirs(ad, exist_ok=True)
    keep = set(n + '.webp' for n in names)
    for f in os.listdir(ad):
        if f not in keep and os.path.isfile(os.path.join(ad, f)): os.remove(os.path.join(ad, f))
    for n in names: shutil.copyfile(os.path.join(D, 'art', n + '.webp'), os.path.join(ad, n + '.webp'))
    hd = os.path.join(ad, 'hd'); os.makedirs(hd, exist_ok=True)
    for f in os.listdir(hd):
        if f[:-5] not in hdnames: os.remove(os.path.join(hd, f))
    for n in hdnames: shutil.copyfile(os.path.join(D, 'art', 'hd', n + '.webp'), os.path.join(hd, n + '.webp'))
    print('deployed ../index.html + ../art (%d files)' % len(names))
print('built', len(ORDER), 'files ·', len(scenes), 'scenes ·', len(heroes), 'heroes · test', os.path.getsize(os.path.join(out, 'test.html')) // 1024, 'KB · artifact', os.path.getsize(os.path.join(out, 'artifact.html')) // 1024, 'KB')
