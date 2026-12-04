time.sleep(4)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
def wait(t=90):
    for _ in range(t*4):
        if not ev(f"() => !!{V}.busy"): return
        time.sleep(0.25)
def safe(js):
    r = pg.evaluate(f"async () => {{ try {{ await ({js}); return 'ok'; }} catch (e) {{ return 'ERR ' + e.stack.slice(0,500); }} }}")
    if r != 'ok': print(js, '=>', r, flush=True)
def bg(js): pg.evaluate(f"() => {{ ({js}).catch(e => window.__err = e.stack); }}")
def okModal(fill=None):
    time.sleep(0.8)
    if fill:
        for sel, val in fill.items(): pg.fill(f'.modal {sel}', val)
    pg.click('.modal .btn.primary')
ev(f"""() => {{ const v = {V}; const api = window.api; v.ctx = {{ ...v.ctx, api: {{ ...api,
   openDialog: async (o) => o && o.folder ? ['/tmp/pdft/out'] : (o && /图片/.test(o.title||'') ? ['/tmp/pdft/scan.jpg'] : ['/tmp/pdft/other.pdf']),
   saveDialog: async () => '/tmp/pdft/extract.pdf' }} }}; }}""")
# bookmarks
ev(f"() => {{ {V}.outline = [{{title:'Introduction', page:0, children:[]}}, {{title:'Background', page:1, children:[]}}, {{title:'Architecture', page:4, children:[]}}]; {V}.editOutline(()=>{{}}); }}"); time.sleep(2); wait()
# page numbers with Chinese format
bg(f"{V}.addPageNumbers()"); okModal({'input[type=text] >> nth=0': '第 {n} 页 / 共 {total} 页'}); time.sleep(3); wait()
# watermark
bg(f"{V}.addWatermark()"); okModal(); time.sleep(3); wait()
# image page + OCR on it
bg(f"{V}.insertImagePage(14)"); time.sleep(3); wait()
print('pages', ev(f"() => {V}.pdfDoc.numPages"), flush=True)
ev(f"() => {V}.goPage(15)"); time.sleep(1)
bg(f"{V}.runOcr()"); time.sleep(3)
pg.fill('.modal input[type=text] >> nth=0', '15'); pg.select_option('.modal select', 'eng'); pg.click('.modal .btn.primary')
t0 = time.time()
for _ in range(240):
    time.sleep(1)
    if not pg.query_selector('.pdf-busy-panel') and time.time()-t0 > 5: break
print('ocr secs', round(time.time()-t0), flush=True)
wait()
# compress + PDF/A
bg(f"{V}.compress()"); okModal(); time.sleep(4); wait()
bg(f"{V}.toPdfA()"); okModal(); time.sleep(3); wait()
# extract pages 1-5 (keeps bookmarks) and split by bookmarks
bg(f"{V}.extractPages([0,1,2,3,4])"); time.sleep(4)
if pg.query_selector('.modal'): pg.click('.modal .btn:not(.primary)')
bg(f"{V}.splitByBookmarks()"); time.sleep(4)
# png export of page 1
bg(f"{V}.exportPng()"); okModal(); time.sleep(3)
# print render path only (2 pages)
r = pg.evaluate(f"async () => {{ const c = await {V}.renderPageCanvas(1, 100); return [c.width, c.height]; }}")
print('print canvas', r, flush=True)
pg.screenshot(path=f'{OUT}/65_ops.png')
safe("window.__moyue.commands.save()"); time.sleep(4)
print('err', ev("() => window.__err || ''")[:300], flush=True)
print('dirty', ev("() => document.querySelectorAll('.tab.dirty').length"), flush=True)
