time.sleep(5)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
def bg(js): pg.evaluate(f"() => {{ window.__err=''; ({js}).catch(e => window.__err = e.stack); }}")
def okModal(t=20):
    for _ in range(t*4):
        if pg.query_selector('.modal .btn.primary'): break
        time.sleep(0.25)
    pg.click('.modal .btn.primary'); time.sleep(0.5)
def wait():
    for _ in range(240):
        if not ev(f"() => !!{V}.busy"): return
        time.sleep(0.25)
# 4 auto bookmarks
bg(f"{V}.autoBookmarks()"); okModal(); time.sleep(3); wait()
print('4 outline:', ev(f"() => {V}.outline.map(o => o.title + '(' + o.children.length + ')').join(' | ')"))
# 1 peek on citation [3] on page 1
ev(f"() => {V}.viewer.currentScaleValue = 'page-width'"); time.sleep(1.5)
r = ev("""() => { const s = [...document.querySelectorAll('.page[data-page-number="1"] .textLayer span')].find(x => /gain \\[3\\]/.test(x.textContent)); if (!s) return null; const n = s.firstChild; const i = n.data.indexOf('[3]'); const rg = document.createRange(); rg.setStart(n, i+1); rg.setEnd(n, i+2); const b = rg.getBoundingClientRect(); return [b.left + b.width/2, b.top + b.height/2]; }""")
print('cite pos', r)
if r:
    pg.mouse.move(r[0]-30, r[1]); pg.mouse.move(r[0], r[1], steps=3); time.sleep(2.5)
    print('1 peek visible:', ev(f"() => {V}.preview.style.display !== 'none'"), ev(f"() => {V}.preview.innerText"))
    pg.screenshot(path=f'{OUT}/81_peek.png')
    # click to jump, then back
    pg.mouse.click(r[0], r[1]); time.sleep(2)
    print('2 jumped to page', ev(f"() => {V}.viewer.currentPageNumber"), 'back stack', ev(f"() => {V}.navBack.length"))
    ev(f"() => {V}.navGo(-1)"); time.sleep(1); print('2 back to page', ev(f"() => {V}.viewer.currentPageNumber"))
# figure peek
r2 = ev("""() => { const s = [...document.querySelectorAll('.textLayer span')].find(x => /Fig\\. ?\\d/.test(x.textContent)); if (!s) return null; s.scrollIntoView({block:'center'}); return true; }""")
time.sleep(1.5)
r2 = ev("""() => { const s = [...document.querySelectorAll('.textLayer span')].find(x => /Fig\\. ?\\d/.test(x.textContent) && x.getBoundingClientRect().top > 100); if (!s) return null; const n = s.firstChild; const i = n.data.search(/Fig\\. ?\\d/); const rg = document.createRange(); rg.setStart(n, i+1); rg.setEnd(n, i+2); const b = rg.getBoundingClientRect(); return [b.left, b.top + b.height/2, n.data.slice(i, i+8)]; }""")
if r2:
    pg.mouse.move(r2[0]-20, r2[1]); pg.mouse.move(r2[0]+2, r2[1], steps=3); time.sleep(2.5)
    print('1 fig peek', r2[2], ev(f"() => {V}.preview.style.display !== 'none' && {V}.preview.innerText"))
    pg.screenshot(path=f'{OUT}/82_figpeek.png')
pg.mouse.move(5, 500); time.sleep(0.5)
# 5/6/7 copy cleanup (simulate selection over first paragraph of page 2 right column)
txt = ev(f"""() => {{ const v = {V}; const spans = [...document.querySelectorAll('.page[data-page-number="2"] .textLayer span')].slice(0, 40); if (!spans.length) return 'no spans'; const rg = document.createRange(); rg.setStart(spans[0].firstChild, 0); const last = spans[spans.length-1].firstChild; rg.setEnd(last, last.length); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg); let out = null; const dt = new DataTransfer(); const ev2 = new ClipboardEvent('copy', {{ clipboardData: dt, bubbles: true, cancelable: true }}); spans[0].dispatchEvent(ev2); return dt.getData('text/plain').slice(0, 300); }}""")
print('5-7 copy:', repr(txt))
ev("() => getSelection().removeAllRanges()")
# 15 search with history & marks
ev(f"() => {V}.setSide('search')"); pg.fill('.pdf-searchpanel .pdf-search', 'reservoir'); pg.press('.pdf-searchpanel .pdf-search', 'Enter'); time.sleep(3)
print('15 marks', ev(f"() => {V}.marks.children.length"), 'hist', ev(f"() => {V}.sHist.children.length"))
# 9 TODO finder
bg(f"{V}.findTodo()"); time.sleep(12)
print('9 todo:', ev(f"() => {V}.findCount.textContent"), ev(f"() => ({V}.sResults||[]).slice(0,6).map(r => r.tag + ':' + r.text.slice(0,40))"))
pg.screenshot(path=f'{OUT}/83_todo.png')
# 11 page labels
bg(f"{V}.editPageLabels()"); time.sleep(1); pg.fill('.modal textarea', '1,i,,1\n3,1,,1'); okModal(); time.sleep(3); wait()
print('11 labels', ev(f"() => ({V}.pageLabels||[]).slice(0,5).join(',')"))
# 10 attachment add + list
ev(f"""() => {{ const v = {V}; v.ctx = {{ ...v.ctx, api: {{ ...window.api, openDialog: async () => ['/home/claude/moyue-editor/test/data.csv'] }} }}; }}""")
bg(f"{V}.addAttachment()"); time.sleep(4); wait()
ev(f"() => {V}.setSide('attach')"); time.sleep(1)
print('10 attachments', ev(f"() => Object.keys({V}.attachments || {{}}).length"), ev(f"() => {V}.attachBox.innerText.slice(0,60)"))
# 8 annot list (after adding a note via objects)
ev(f"() => {V}.setSide('annots')"); time.sleep(1.5)
print('8 annots panel:', ev(f"() => {V}.annotBox.innerText.slice(0,80)"))
# 16 night mode
ev(f"() => {V}.setColorMode('night')"); time.sleep(4)
ev("() => document.querySelector('.page[data-page-number=\"5\"]').scrollIntoView()"); time.sleep(3)
print('16 restore layers', ev("() => document.querySelectorAll('.img-restore > div').length"))
pg.screenshot(path=f'{OUT}/84_night.png')
ev(f"() => {V}.setColorMode('normal')"); time.sleep(2)
# 14 grid view
ev(f"() => {V}.toggleGrid(true)"); time.sleep(2); pg.screenshot(path=f'{OUT}/85_grid.png'); ev(f"() => {V}.toggleGrid(false)")
# 3 compare
bg(f"{V}.comparePdf('/tmp/pdft/v27.pdf')"); time.sleep(8)
print('3 compare:', ev(f"() => {V}.diffBox.innerText.slice(0,200)"))
pg.screenshot(path=f'{OUT}/86_compare.png')
ev(f"() => {V}.closeSecond()"); time.sleep(1)
# 50 second view of same doc
bg(f"{V}.openSecond('same')"); time.sleep(3); print('50 second view pages', ev(f"() => {V}.second && {V}.second.viewer.pagesCount")); ev(f"() => {V}.closeSecond()")
# 12 presentation
bg(f"{V}.startPresentation()"); time.sleep(2); print('12 presenting', ev(f"() => !!{V}.presenting")); ev(f"() => {V}.exitPresentation()")
# 13 snapshot export (vector pdf + svg) directly
print('err', ev("() => window.__err"))
print([l for l in logs if 'rror' in l and 'Parameter' not in l][:8])
