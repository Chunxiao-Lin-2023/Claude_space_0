time.sleep(5)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
def aw(js):
    return pg.evaluate(f"async () => {{ try {{ const r = await ({js}); return 'ok ' + (r === undefined ? '' : JSON.stringify(r)).slice(0, 200); }} catch (e) {{ return 'ERR ' + e.stack.slice(0, 600); }} }}")
def okModal(t=20):
    for _ in range(t*4):
        if pg.query_selector('.modal .btn.primary'): break
        time.sleep(0.25)
    pg.click('.modal .btn.primary'); time.sleep(0.6)
ev(f"() => {V}.viewer.currentScaleValue = 'page-width'"); time.sleep(1.5)
def box(n):
    ev(f"() => document.querySelector('.page[data-page-number=\"{n}\"]').scrollIntoView()"); time.sleep(1)
    return pg.eval_on_selector(f'.page[data-page-number="{n}"] .canvasWrapper', 'e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
b = box(1)
# 20 rich text: type, select part, bold+red via execCommand
ev(f"() => {V}.setTool('text')"); time.sleep(0.3)
pg.mouse.click(b[0]+b[2]*0.08, b[1]+b[3]*0.03); time.sleep(0.8)
pg.keyboard.type('Rich 粗体 normal x2 ✓→Ω'); time.sleep(0.2)
ev("""() => { const body = document.querySelector('.obj-text[contenteditable="true"]'); const n = body.firstChild; const r = document.createRange(); r.setStart(n, 5); r.setEnd(n, 7); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }""")
ev(f"() => {V}.toggleRunStyle('b', 'bold')"); ev(f"() => {V}.setColor('#e5534b')")
ev("""() => { const body = document.querySelector('.obj-text[contenteditable="true"]'); const t = body.lastChild.nodeType === 3 ? body.lastChild : body.lastChild.firstChild; const i = t.data.indexOf('2'); const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i+1); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }""")
ev(f"() => {V}.toggleRunStyle('sup', 'superscript')")
pg.mouse.click(b[0]+b[2]*0.5, b[1]+b[3]*0.6); time.sleep(0.5)
print('20 runs:', ev(f"() => JSON.stringify({V}.objects[0].runs)"))
# 21 rotate & line spacing via props
ev(f"() => {{ {V}.selectObj({V}.objects[0].id); {V}.setObjProp('angle', 8, '旋转'); {V}.setObjProp('lh', 1.5, '行距'); }}")
# 24 shapes
ev(f"() => {V}.setTool('select')")
b = box(1); print('tool/page box', b)
for i, kind in enumerate(['rect', 'ellipse', 'cloud', 'arrow']):
    ev(f"() => {{ {V}.shapeKind = '{kind}'; {V}.setTool('shape'); }}"); time.sleep(0.2)
    x0 = b[0]+b[2]*(0.08+i*0.22); y0 = b[1]+b[3]*0.60
    pg.mouse.move(x0, y0); pg.mouse.down(); pg.mouse.move(x0+b[2]*0.15, y0+b[3]*0.04, steps=4); pg.mouse.up(); time.sleep(0.3)
print('24 shapes:', ev(f"() => {V}.objects.filter(o=>o.type==='shape').map(o=>o.kind).join(',')"))
# 22 multi-select + align top
ids = ev(f"() => {V}.objects.filter(o=>o.type==='shape').map(o=>o.id)")
ev(f"() => {{ const v={V}; v.selIds = new Set({ids}); v.selected = {ids[0]}; v.alignObjs('t'); }}")
print('22 aligned tops:', ev(f"() => {V}.objects.filter(o=>o.type==='shape' && o.kind!=='arrow').map(o=>(o.y+o.h).toFixed(1)).join(',')"))
# 25 markup via selection
ev(f"() => {V}.setTool('select')")
ev("""() => { const s = [...document.querySelectorAll('.page[data-page-number="1"] .textLayer span')].find(x => /meantime/.test(x.textContent)); const r = document.createRange(); r.selectNodeContents(s); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }""")
print('25 underline:', ev(f"() => {V}.addMarkupFromSelection('underline')"))
ev("""() => { const s = [...document.querySelectorAll('.page[data-page-number="1"] .textLayer span')].find(x => /channel aging reduces/.test(x.textContent)); const r = document.createRange(); r.selectNodeContents(s); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }""")
ev(f"() => {V}.addMarkupFromSelection('strike')")
# sticky with reply
ev(f"() => {V}.setTool('sticky')"); time.sleep(0.2)
pg.mouse.click(b[0]+b[2]*0.95, b[1]+b[3]*0.2); time.sleep(0.8)
pg.keyboard.type('请补充 Fig.1 的说明'); time.sleep(0.2)
pg.fill('.sticky-reply-input', '同意，下一版修改'); pg.press('.sticky-reply-input', 'Enter'); time.sleep(0.3)
ev(f"() => {V}.closeSticky()")
# 29 field
b = box(1)
ev(f"() => {{ {V}.fieldKind = 'text'; {V}.setTool('field'); }}")
pg.screenshot(path=f'{OUT}/88_dbg.png')
pg.mouse.move(b[0]+b[2]*0.6, b[1]+b[3]*0.52); pg.mouse.down(); pg.mouse.move(b[0]+b[2]*0.85, b[1]+b[3]*0.54, steps=3); pg.mouse.up(); time.sleep(0.8)
pg.fill('.modal input[type=text] >> nth=0', 'Reviewer'); okModal()
# 17 redact the funding TODO line (page 1 bottom-left)
ev("""() => [...document.querySelectorAll('.page[data-page-number="1"] .textLayer span')].find(x => /funding statement/.test(x.textContent)).scrollIntoView({block:'center'})"""); time.sleep(1)
r = ev("""() => { const s = [...document.querySelectorAll('.page[data-page-number="1"] .textLayer span')].find(x => /funding statement/.test(x.textContent)); const b = s.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }""")
ev(f"() => {V}.setTool('redact')")
pg.mouse.move(r[0]-2, r[1]-2); pg.mouse.down(); pg.mouse.move(r[2]+2, r[3]+2, steps=3); pg.mouse.up(); time.sleep(0.3)
# 34 in-place edit: click on the TODO author line? use "Senior Member," line instead -> click on 'IEEE' line
ev("() => document.querySelector('.page[data-page-number=\"1\"]').scrollIntoView()"); time.sleep(1)
r = ev("""() => { const s = [...document.querySelectorAll('.page[data-page-number="1"] .textLayer span')].find(x => x.textContent.trim() === 'IEEE'); const b = s.getBoundingClientRect(); return [b.left + b.width/2, b.top + b.height/2]; }""")
ev(f"() => {V}.setTool('edittext')"); time.sleep(0.2)
pg.mouse.click(r[0], r[1]); time.sleep(1.5)
pg.keyboard.press('Control+a'); pg.keyboard.type('IEEE Fellow'); time.sleep(0.2)
ev(f"() => {V}.commitEditing()")
print('34/19 edittext obj:', ev(f"() => {{ const t = {V}.objects.filter(o=>o.type==='text').pop(); return [t.text, t.size, t.cs, {V}.fontLabel(t.font), t.srcFont]; }}"))
# 26 paste text
ev(f"() => {V}.setTool('select')")
ev(f"""() => {{ const dt = new DataTransfer(); dt.setData('text/plain', 'Pasted note 粘贴的文字'); {V}.el.dispatchEvent(new ClipboardEvent('paste', {{ clipboardData: dt, bubbles: true, cancelable: true }})); }}"""); time.sleep(1)
b = box(1)
# 27 stamp
ev(f"""() => {{ const v = {V}; v.startPlacing(v.constructor ? null : null); }}""")
ev(f"""() => {{ const v = {V}; const items = []; v.signMenu(); }}"""); time.sleep(0.5)
pg.click('.ctx-menu .ctx-item:has-text("已批准")'); time.sleep(0.3)
pg.mouse.click(b[0]+b[2]*0.8, b[1]+b[3]*0.06); time.sleep(0.8)
print('objects:', ev(f"() => {V}.objects.map(o => o.type + (o.kind ? ':' + o.kind : '') + (o.redact ? ':' + o.redact : '')).join(', ')"))
# 23 pdf.js highlight joins the history
ev(f"() => {V}.setTool('ink')"); time.sleep(0.8)
pg.mouse.move(b[0]+b[2]*0.3, b[1]+b[3]*0.5); pg.mouse.down(); pg.mouse.move(b[0]+b[2]*0.4, b[1]+b[3]*0.52, steps=6); pg.mouse.up(); time.sleep(0.5)
ev(f"() => {V}.setTool('select')"); time.sleep(0.5)
print('23 history:', ev(f"() => {V}.history.map(h => h.label).join(' / ')"))
ev(f"() => {V}.setSide('history')"); time.sleep(0.5)
pg.screenshot(path=f'{OUT}/87_edit.png')
print('save', aw("window.__moyue.commands.save()")); time.sleep(4)
print([l for l in logs if 'rror' in l][:6])
