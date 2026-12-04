time.sleep(5)
A = "window.__moyue.activeTab()"
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
def aw(js, n=400):
    return pg.evaluate(f"async () => {{ try {{ const r = await ({js}); return 'ok ' + (r === undefined ? '' : JSON.stringify(r)).slice(0, {n}); }} catch (e) {{ return 'ERR ' + e.stack.slice(0, 500); }} }}")
def bg(js): pg.evaluate(f"() => {{ window.__err=''; ({js}).catch(e => window.__err = e.stack); }}")
def btn(t=20, sel='.modal .btn.primary'):
    for _ in range(t*4):
        if pg.query_selector(sel): break
        time.sleep(0.25)
    pg.click(sel); time.sleep(0.5)
def wait(t=300):
    for _ in range(t*4):
        if ev(f"() => !{V} || (!{V}.busy && !document.querySelector('.pdf-busy-panel:not(.batch)'))"): return
        time.sleep(0.25)
def openf(p):
    ev(f"() => {{ window.__moyue.commands.openPath('{p}'); }}"); time.sleep(4)
def fake(save='/tmp/pdft/out/x.pdf', files='[]', folder='/tmp/pdft/out'):
    ev(f"""() => {{ const v = {V}; v.ctx = {{ ...v.ctx, api: {{ ...window.api, saveDialog: async () => '{save}', openDialog: async (o) => o && o.folder ? ['{folder}'] : {files} }} }}; }}""")
# ---- 48 repair on open
openf('/tmp/pdft/broken.pdf'); time.sleep(1)
print('48 modal', ev("() => document.querySelector('.modal-title') && document.querySelector('.modal-title').textContent"))
if pg.query_selector('.modal .btn.primary'): pg.click('.modal .btn.primary'); time.sleep(4)
print('   opened', ev(f"() => {A}.title + ' ' + ({V} && {V}.pdfDoc ? {V}.pdfDoc.numPages : 'none')"))
# ---- 39 huge file incremental append
openf('/tmp/pdft/huge.pdf'); time.sleep(3)
print('39 range mode', ev(f"() => !!{V}.url && !{V}.bytes"), ev(f"() => {V}.fileSize"))
ev(f"() => {V}.setTool('note')"); time.sleep(1)
b = pg.eval_on_selector('.view:not([style*="none"]) .page[data-page-number="1"] .canvasWrapper', 'e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
pg.mouse.click(b[0]+b[2]*0.3, b[1]+b[3]*0.06); time.sleep(0.8); pg.keyboard.type('big file note'); ev(f"() => {V}.setTool('select')"); time.sleep(0.8)
t0 = time.time(); print('   save', aw("window.__moyue.commands.save()"), round(time.time() - t0, 1), 's', ev("() => document.querySelector('#toast').textContent"))
# ---- 40 batch
fake(files="['/tmp/pdft/v27.pdf', '/tmp/pdft/other.pdf']", folder='/tmp/pdft/out')
bg(f"{V}.batchDialog()"); time.sleep(1); pg.set_checked('.modal .form-grid input[type=checkbox] >> nth=0', True); pg.set_checked('.modal .form-grid input[type=checkbox] >> nth=3', True); btn(); time.sleep(20)
print('40 batch log', ev("() => (document.querySelector('.batch-log')||{}).innerText"))
print([l for l in logs if 'rror' in l and 'Parameter' not in l][:6])
