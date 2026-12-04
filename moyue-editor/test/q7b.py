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
    ev(f"() => window.__moyue.commands.openPath('{p}')"); time.sleep(4)
def fake(save='/tmp/pdft/out/x.pdf', files='[]', folder='/tmp/pdft/out'):
    ev(f"""() => {{ const v = {V}; v.ctx = {{ ...v.ctx, api: {{ ...window.api, saveDialog: async () => '{save}', openDialog: async (o) => o && o.folder ? ['{folder}'] : {files} }} }}; }}""")
openf('/tmp/pdft/tcad.pdf')
# ---- 44 insert from picker
fake(files="['/tmp/pdft/v27.pdf']")
bg(f"{V}.insertFromPicker()"); time.sleep(3)
cells = pg.query_selector_all('.pick-cell'); print('44 picker cells', len(cells))
cells[0].click(); cells[2].click(); time.sleep(0.3); pg.fill('.modal input[type=number]', '0'); btn(); wait(); time.sleep(1)
print('   pages', ev(f"() => {V}.pdfDoc.numPages"))
# ---- 43 n-up booklet
fake(save='/tmp/pdft/out/booklet.pdf'); bg(f"{V}.nupDialog()"); time.sleep(0.8); pg.select_option('.modal select >> nth=0', 'booklet'); btn(); time.sleep(4)
if pg.query_selector('.modal .modal-actions .btn:last-child'): pg.click('.modal .modal-actions .btn:last-child')
# ---- 45 OCR improved on skewed scan
openf('/tmp/pdft/skew.pdf')
bg(f"{V}.runOcr()"); time.sleep(1.5)
pg.set_checked('.modal .form-grid input[type=checkbox] >> nth=0', False)  # chi_sim off
btn(); t0 = time.time(); time.sleep(3); wait(400)
print('45 OCR secs', round(time.time()-t0), 'err', ev("() => window.__err"), 'tabs', ev("() => window.__moyue.state.tabs.map(t=>t.title)"))
ev("() => { const t = window.__moyue.state.tabs.find(t => /skew.pdf/.test(t.title)); }")

print([l for l in logs if 'rror' in l and 'Parameter' not in l][:6])
