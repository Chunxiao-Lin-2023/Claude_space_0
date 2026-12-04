time.sleep(5)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
print('tabs', pg.eval_on_selector_all('.tab .tab-title', 'e=>e.map(x=>x.textContent)'))
print('subset', ev("async () => { const l = await window.api.fontList(); const f = l.find(x=>x.cjk); const b = await window.api.fontSubset(f.path, '测试abc'); return f.label + ' ' + b.length; }"))
ev("() => window.__moyue.commands.openPath('/tmp/pdft/scanonly.pdf')"); time.sleep(4)
ev(f"() => {{ {V}.runOcr(); }}"); time.sleep(2)
pg.click('.modal .btn.primary'); t0=time.time()
for _ in range(300):
    time.sleep(1)
    if not pg.query_selector('.pdf-busy-panel') and not ev(f"() => !!{V}.busy"): break
print('ocr', round(time.time()-t0), 's', ev(f"async () => {{ {V}.pageTexts = null; return (await {V}.getPageTexts())[0].slice(0,80); }}"))
ev("() => window.__moyue.commands.openPath('/home/claude/moyue-editor/test/math.md')"); time.sleep(5)
print('mermaid svg', ev("() => { const f = document.querySelector('#previewFrame'); const d = f && f.contentDocument; return d ? [d.querySelectorAll('svg').length, d.querySelectorAll('.katex').length] : null; }"))
print([l for l in logs if 'rror' in l and 'Parameter not found' not in l][:6])
