time.sleep(5)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
def aw(js, n=300):
    return pg.evaluate(f"async () => {{ try {{ const r = await ({js}); return 'ok ' + (r === undefined ? '' : JSON.stringify(r)).slice(0, {n}); }} catch (e) {{ return 'ERR ' + e.stack.slice(0, 600); }} }}")
def bg(js): pg.evaluate(f"() => {{ window.__err=''; ({js}).catch(e => window.__err = e.stack); }}")
def modal(fill=None, checks=None, sel=None, t=20, btn='.modal .btn.primary'):
    for _ in range(t*4):
        if pg.query_selector(btn): break
        time.sleep(0.25)
    if fill:
        for k, v in fill.items(): pg.fill(f'.modal input[type=text] >> nth={k}' if isinstance(k, int) else k, v)
    if checks:
        for k, v in checks.items(): pg.set_checked(k, v)
    if sel:
        for k, v in sel.items(): pg.select_option(k, v)
    pg.click(btn); time.sleep(0.6)
def wait(t=240):
    for _ in range(t*4):
        if not ev(f"() => !!{V}.busy") and not pg.query_selector('.pdf-busy-panel:not(.batch)'): return
        time.sleep(0.25)
def fake(save='/tmp/pdft/out/x.pdf', open_=None, folder='/tmp/pdft/out'):
    for _ in range(40):
        if ev(f"() => !!{V}"): break
        time.sleep(0.25)
    print('   view ready', ev(f"() => !!{V}"), ev("() => document.querySelector('#toast').textContent"))
    ev(f"""() => {{ const v = {V}; v.ctx = {{ ...v.ctx, api: {{ ...window.api, saveDialog: async () => '{save}', openDialog: async (o) => o && o.folder ? ['{folder}'] : {open_ or '[]'}, printHtml: async (html, o) => {{ window.__print = {{ len: html.length, svg: (html.match(/svg\\+xml/g)||[]).length, imgs: (html.match(/<img/g)||[]).length, o }}; return {{ ok: true }}; }} }} }}; }}""")
def closeInfo():
    time.sleep(0.5)
    b = pg.query_selector('.modal .modal-actions .btn:last-child')
    if b: b.click(); time.sleep(0.3)
print('41 detect pages numbers:', aw(f"{V}.detectPageNumbers()"))
# 41 header/footer
bg(f"{V}.headerFooterDialog()"); time.sleep(1)
print('   dialog fields:', ev("() => [...document.querySelectorAll('.modal .form-label')].slice(0,3).map(x=>x.textContent).join('|')"), ev("() => (document.querySelector('.modal .form-hint')||{}).textContent"))
modal(); wait()
# 42 watermark text under
bg(f"{V}.watermarkDialog()"); modal(fill={1: 'DRAFT v28'}); wait()
# 43 crop margins pages 2, resize page 3 to A4, split page 4
bg(f"{V}.cropDialog()"); time.sleep(0.8); pg.select_option('.modal select', 'margins'); pg.fill('.modal input[type=text] >> nth=0', '2'); modal(); wait()
bg(f"{V}.resizeDialog()"); time.sleep(0.8); pg.fill('.modal input[type=text] >> nth=0', '3'); modal(); wait()
bg(f"{V}.splitPagesDialog()"); time.sleep(0.8); pg.fill('.modal input[type=text] >> nth=0', '4'); modal(); wait()
print('43 pages after split', ev(f"() => {V}.pdfDoc.numPages"), 'err', ev("() => window.__err"))
# 47 metadata
bg(f"{V}.editProperties()"); time.sleep(1); pg.fill('.modal input[type=text] >> nth=0', 'WESN TCAD draft v28'); pg.fill('.modal textarea', 'Project=WESN\nRevision=28'); modal(); wait()
# 36 compress
bg(f"{V}.compress()"); modal(); wait(); time.sleep(1)
print('36 toast', ev("() => document.querySelector('#toast').textContent"))
# 37 PDF/A
bg(f"{V}.toPdfA()"); time.sleep(3)
print('37 report', ev("() => document.querySelector('.modal-body') && document.querySelector('.modal-body').innerText.slice(0,260)"))
pg.click('.modal .btn.primary'); wait(); time.sleep(1.5)
print('   after', ev("() => document.querySelector('.modal-body') && document.querySelector('.modal-body').innerText.slice(0,200)"))
closeInfo()
# 30 form export/import
fake(save='/tmp/pdft/out/form.json')
print('30 export', aw(f"{V}.exportFormData('json')"))
# 49 vector print
fake()
bg(f"{V}.print()"); time.sleep(0.8); pg.fill('.modal input[type=text] >> nth=0', '1-3'); pg.select_option('.modal select >> nth=0', 'longEdge'); modal(); wait(); time.sleep(3)
print('49 print', ev("() => JSON.stringify(window.__print)"))
# save (with linearize)
ev(f"() => {{ {V}.linearizeOnSave = true; }}")
print('38 save', aw("window.__moyue.commands.save()")); time.sleep(3)
# 46 exports
print('tabs now', ev("() => window.__moyue.state.tabs.map(t => t.title + ':' + t.kind)"), ev("() => window.__moyue.activeTab() && window.__moyue.activeTab().title"))
fake(save='/tmp/pdft/out/tcad.md'); bg(f"{V}.exportMarkdown()"); time.sleep(15); closeInfo()
fake(save='/tmp/pdft/out/tcad.docx'); bg(f"{V}.exportWord()"); modal(); time.sleep(25); closeInfo()
fake(save='/tmp/pdft/out/tables.xlsx'); bg(f"{V}.exportTables()"); time.sleep(8); modal(); time.sleep(3)
print('46 err', ev("() => window.__err"), ev("() => document.querySelector('#toast').textContent"))
# 35 security
bg(f"{V}.securityDialog()"); time.sleep(0.8); pg.fill('.modal input[type=password] >> nth=0', 'u123'); pg.fill('.modal input[type=password] >> nth=1', 'o456'); modal(); time.sleep(1)
if pg.query_selector('.modal .btn.primary'): pg.click('.modal .btn.primary')
wait(); time.sleep(2)
print('35 encrypted', ev(f"() => {V}.encrypted"), ev("() => window.__err"))
print([l for l in logs if 'rror' in l and 'Parameter' not in l][:6])
