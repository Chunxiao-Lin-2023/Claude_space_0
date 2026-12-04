time.sleep(4)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
def safe(js):
    r = pg.evaluate(f"async () => {{ try {{ await ({js}); return 'ok'; }} catch (e) {{ return 'ERR ' + e.stack.slice(0,600); }} }}")
    if r != 'ok': print(js, '=>', r)
def wait(): 
    for _ in range(60):
        if not ev(f"() => !!{V}.busy"): return
        time.sleep(0.25)
# fake dialogs
ev(f"""() => {{ const v = {V}; const api = window.api; v.ctx = {{ ...v.ctx, api: {{ ...api,
   openDialog: async (o) => o && o.folder ? ['/tmp/pdft/out'] : (o && /图片/.test(o.title||'') ? ['/tmp/pdft/scan.jpg'] : ['/tmp/pdft/other.pdf']),
   saveDialog: async () => '/tmp/pdft/extract.pdf' }} }}; }}""")
n0 = ev(f"() => {V}.pdfDoc.numPages")
# rotate p2, duplicate p1, insert blank after p3, move p5 to front, delete p6
safe(f"{V}.rotatePages([1], 90)"); time.sleep(2); wait()
safe(f"{V}.duplicatePages([0])"); time.sleep(2); wait()
safe(f"{V}.insertBlank(2)"); time.sleep(2); wait()
safe(f"{V}.movePages([4], 0)"); time.sleep(2); wait()
print('pages after ops', ev(f"() => {V}.pdfDoc.numPages"), 'expected', n0 + 2)
ev(f"() => {V}.selectPages([5,6])"); pg.evaluate(f"() => {{ {V}.deletePages([5,6]); }}"); time.sleep(1); pg.click(".modal .btn.primary"); time.sleep(3); wait()
print('after delete 2', ev(f"() => {V}.pdfDoc.numPages"))
# undo / redo of page ops
safe(f"{V}.undo()"); time.sleep(2); wait(); print('undo ->', ev(f"() => {V}.pdfDoc.numPages"))
safe(f"{V}.redo()"); time.sleep(2); wait(); print('redo ->', ev(f"() => {V}.pdfDoc.numPages"))
# bookmarks then merge (bookmarks must survive)
ev(f"() => {{ {V}.outline = [{{title:'Intro', page:0, children:[]}}]; {V}.editOutline(()=>{{}}); }}"); time.sleep(2); wait()
safe(f"{V}.mergePdf({V}.pdfDoc.numPages)"); time.sleep(6); wait()
print('after merge pages', ev(f"() => {V}.pdfDoc.numPages"), 'outline', ev(f"() => {V}.outline.map(o=>o.title+':'+o.page)"))
# page numbers + watermark (CJK)
ev(f"() => {{ const v={V}; v.__form = window.__testForm; }}")
