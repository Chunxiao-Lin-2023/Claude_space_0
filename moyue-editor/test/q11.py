time.sleep(6)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
def aw(js, n=300):
    return pg.evaluate(f"async () => {{ try {{ const r = await ({js}); return 'ok ' + (r === undefined ? '' : JSON.stringify(r)).slice(0, {n}); }} catch (e) {{ return 'ERR ' + e.stack.slice(0, 500); }} }}")
print('chars', aw(f"{V}.pageChars(1).then(c => c && c.str.slice(0, 80))"))
print('svg', aw(f"window.api.pdfEngine('svg', {{ bytes: {V}.bytes, pages: [0] }}).then(r => r.svgs[0].length)"))
print('sign', aw(f"window.api.readBinary('/tmp/pdft/test.p12').then(({{data}}) => window.api.pdfEngine('sign', {{ bytes: {V}.bytes, p12: data, passphrase: 'pw123', name: 'x' }})).then(r => window.api.pdfEngine('verify', {{ bytes: r.bytes }})).then(v => v.signatures[0].ok)"))
print('linearize', aw(f"window.api.pdfEngine('optimize', {{ bytes: {V}.bytes, linearize: true }}).then(r => r.after)"))
print('docx lib', aw("import('./js/util.js').then(u => u.loadUMD('app://moyue/node_modules/docx/dist/index.iife.js', 'docx')).then(d => typeof d.Document)"))
print([l for l in logs if 'rror' in l][:5])
