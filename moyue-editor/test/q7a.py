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
# ---- 31 TTC preview face + 32 spellcheck
openf('/tmp/pdft/tcad.pdf')
print('31 TTC face', aw(f"{V}.loadFace('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc').then(f => !!(f && f.fk) + ' ' + f.family)"))
# ---- 30 form import / export / flatten
openf('/tmp/pdft/form.pdf')
fake(files="['/tmp/pdft/formdata.json']")
print('30 import', aw(f"{V}.importFormData()")); time.sleep(1); wait(); print('   toast', ev("() => document.querySelector('#toast').textContent"))
print('   values', aw(f"{V}.formValues()"))
fake(save='/tmp/pdft/out/form.xfdf'); print('   export xfdf', aw(f"{V}.exportFormData('xfdf')"))
bg(f"{V}.flatten(false, true)"); btn(); wait(); time.sleep(1)
print('   fields after flatten', aw(f"{V}.pdfDoc.getFieldObjects().then(f => f ? Object.keys(f).length : 0)"))
# ---- 33 encrypted CJK note
openf('/tmp/pdft/enc.pdf')
ev(f"() => {V}.setTool('note')"); time.sleep(1)
b = pg.eval_on_selector('.view:not([style*="none"]) .page[data-page-number="1"] .canvasWrapper', 'e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
pg.mouse.click(b[0]+b[2]*0.3, b[1]+b[3]*0.06); time.sleep(0.8); pg.keyboard.type('加密文件中文批注'); ev(f"() => {V}.setTool('select')"); time.sleep(0.8)
print('33 save enc', aw("window.__moyue.commands.save()")); time.sleep(2)
# ---- 28 cert sign + verify
openf('/tmp/pdft/tcad.pdf')
fake(save='/tmp/pdft/out/signed.pdf', files="['/tmp/pdft/test.p12']")
bg(f"{V}.certSign()"); time.sleep(1); pg.fill('.modal input[type=text] >> nth=0', '/tmp/pdft/test.p12'); pg.fill('.modal input[type=password]', 'pw123'); btn(); time.sleep(5)
if pg.query_selector('.modal .modal-actions .btn:last-child'): pg.click('.modal .modal-actions .btn:last-child')
print('28 signed file', ev("() => window.__err || 'no error'"))

print([l for l in logs if 'rror' in l and 'Parameter' not in l][:6])
