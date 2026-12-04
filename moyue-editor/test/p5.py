time.sleep(4)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
def wait(t=120):
    for _ in range(t*4):
        if not ev(f"() => !!{V}.busy") and not pg.query_selector('.pdf-busy-panel'): return
        time.sleep(0.25)
def bg(js): pg.evaluate(f"() => {{ ({js}).then(()=>window.__done=1).catch(e => window.__err = (window.__err||'') + e.stack); }}")
def okModal():
    for _ in range(20):
        if pg.query_selector('.modal .btn.primary'): break
        time.sleep(0.25)
    pg.click('.modal .btn.primary')
ev(f"""() => {{ const v = {V}; v.ctx = {{ ...v.ctx, api: {{ ...window.api, openDialog: async () => ['/tmp/pdft/scan.jpg'], saveDialog: async () => '/tmp/pdft/x.pdf' }} }}; }}""")
bg(f"{V}.insertImagePage(14)"); time.sleep(3); wait()
bg(f"{V}.addWatermark()"); okModal(); time.sleep(3); wait()
t0=time.time(); bg(f"{V}.runOcr()"); time.sleep(2)
pg.fill('.modal input[type=text] >> nth=0', '15'); okModal(); time.sleep(3); wait(300)
print('ocr secs', round(time.time()-t0), 'p15 text:', ev(f"async () => {{ {V}.pageTexts=null; const t = await {V}.getPageTexts(); return t[14].slice(0,160); }}"), flush=True)
bg(f"{V}.compress()"); okModal(); time.sleep(3); wait()
bg(f"{V}.toPdfA()"); okModal(); time.sleep(3); wait()
ev("async () => { await window.__moyue.commands.save(); }"); time.sleep(3)
print('err', ev("() => window.__err || ''")[:800], flush=True)
print([l for l in logs if 'rror' in l and 'Helv' not in l][:6])
