time.sleep(5)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
ev(f"() => {{ window.__err=''; {V}.runOcr().catch(e => window.__err = e.stack); }}"); time.sleep(1.5)
pg.set_checked('.modal .form-grid input[type=checkbox] >> nth=0', False)
pg.click('.modal .btn.primary'); t0 = time.time()
for _ in range(120):
    time.sleep(1)
    p = ev("() => (document.querySelector('.ocr-progress')||{}).textContent"); print(p, flush=True)
    if ev("() => window.__moyue.state.tabs.length") > 1: break
print('secs', round(time.time()-t0), ev("() => window.__err"))
time.sleep(2)
rep = ev("() => window.monaco.editor.getModels().map(m => m.getValue()).find(v => /OCR/.test(v)) || ''")
print(rep[:400])
ev("() => window.__moyue.commands.closeTab()") 
