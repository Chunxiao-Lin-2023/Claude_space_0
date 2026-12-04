"""Launch the Electron app under Xvfb and drive it over CDP for smoke tests + screenshots."""
import subprocess, time, sys, os, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = os.path.join(ROOT, 'test')
OUT = os.path.join(T, 'shots'); os.makedirs(OUT, exist_ok=True)
ELECTRON = os.path.join(ROOT, 'node_modules/electron/dist/electron')

def launch(files):
    env = dict(os.environ, ELECTRON_ENABLE_LOGGING='1')
    p = subprocess.Popen([ELECTRON, '--no-sandbox', '--remote-debugging-port=9333', os.environ.get('APPDIR', ROOT), *files],
                         cwd=ROOT, env=env, stdout=open(os.path.join(T, 'electron.log'), 'w'), stderr=subprocess.STDOUT)
    return p

def page_of(browser):
    for _ in range(60):
        for ctx in browser.contexts:
            for pg in ctx.pages:
                if 'index.html' in pg.url:
                    return pg
        time.sleep(0.5)
    raise RuntimeError('no page')

if __name__ == '__main__':
    script = sys.argv[1]
    files = sys.argv[2:]
    proc = launch(files)
    try:
        time.sleep(3)
        with sync_playwright() as pw:
            b = pw.chromium.connect_over_cdp('http://127.0.0.1:9333')
            pg = page_of(b)
            logs = []
            pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'))
            pg.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
            pg.reload()
            try:
                pg.wait_for_selector('body.ready', timeout=30000, state='attached')
            except Exception as e:
                print('NOT READY', e); pg.screenshot(path=f'{OUT}/notready.png'); print('\n'.join(logs)); raise
            ns = {'pg': pg, 'OUT': OUT, 'T': T, 'time': time, 'logs': logs, 'json': json}
            exec(open(script).read(), ns)
            print('\n'.join(logs[-60:]))
    finally:
        proc.terminate()
        try: proc.wait(5)
        except Exception: proc.kill()
