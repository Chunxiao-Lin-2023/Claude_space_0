import time
from playwright.sync_api import sync_playwright
from drive import launch, page_of
p = launch([])
time.sleep(4)
with sync_playwright() as pw:
    b = pw.chromium.connect_over_cdp('http://127.0.0.1:9333')
    pg = page_of(b)
    logs=[]
    pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'))
    pg.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    print(pg.evaluate("""async () => { try { await import('./js/util.js'); await import('./js/languages.js'); await import('./js/views.js'); return 'imports ok'; } catch(e) { return 'ERR '+e.stack } }"""))
    print(pg.evaluate("""() => new Promise(r => { window.require(['vs/editor/editor.main'], m => r('main loaded '+ (m && !!m.editor)), e => r('amd err '+e)); setTimeout(()=>r('timeout'), 8000) })"""))
    print(logs)
p.terminate()
