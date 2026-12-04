import subprocess, time, os
from playwright.sync_api import sync_playwright
from drive import launch, page_of
p = launch([])
time.sleep(4)
with sync_playwright() as pw:
    b = pw.chromium.connect_over_cdp('http://127.0.0.1:9333')
    for c in b.contexts:
        for pg in c.pages: print('PAGE', pg.url)
    pg = page_of(b)
    print(pg.evaluate("() => ({ready: document.readyState, len: document.documentElement.outerHTML.length, req: typeof window.require, mon: typeof window.monaco, api: typeof window.api, body: document.body.className})"))
    time.sleep(3)
    print(pg.evaluate("() => ({mon: typeof window.monaco, body: document.body.className, err: document.body.innerText.slice(0,500)})"))
    s = b.contexts[0].new_cdp_session(pg)
p.terminate()
