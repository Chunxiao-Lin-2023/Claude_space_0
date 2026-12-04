time.sleep(5)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
ev(f"() => {V}.viewer.currentScaleValue = 'page-width'"); time.sleep(1.5)
ev("() => document.querySelector('.page[data-page-number=\"2\"]').scrollIntoView()"); time.sleep(2.5)
b = pg.eval_on_selector('.page[data-page-number="2"] .canvasWrapper', 'e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
def pt(fx, fy): return (b[0]+b[2]*fx, b[1]+b[3]*fy)
print('chars ready', ev(f"() => !!{V}.charsNow(1)"))
# drag inside left column from mid-line down 6 lines, then wander into the gutter
x, y = pt(0.25, 0.20); pg.mouse.move(x, y); pg.mouse.down()
for fx, fy in [(0.3, 0.25), (0.45, 0.30), (0.505, 0.32)]:
    pg.mouse.move(*pt(fx, fy), steps=5)
pg.mouse.up(); time.sleep(0.4)
t1 = ev(f"() => {V}.selText({{clean:false}})")
print('drag-in-gutter selection (%d chars):' % len(t1), repr(t1[:80]), '...', repr(t1[-60:]))
pg.screenshot(path=f'{OUT}/90_sel.png', clip={'x': b[0], 'y': b[1]+b[3]*0.15, 'width': b[2], 'height': b[3]*0.22})
# double click word
pg.mouse.dblclick(*pt(0.62, 0.25)); time.sleep(0.3); print('word:', repr(ev(f"() => {V}.selText()")))
# alt box select on a region of right column
pg.keyboard.down('Alt'); pg.mouse.move(*pt(0.55, 0.40)); pg.mouse.down(); pg.mouse.move(*pt(0.75, 0.44), steps=5); pg.mouse.up(); pg.keyboard.up('Alt'); time.sleep(0.3)
print('box:', repr(ev(f"() => {V}.selText({{clean:false}})")))
pg.screenshot(path=f'{OUT}/91_box.png', clip={'x': b[0], 'y': b[1]+b[3]*0.36, 'width': b[2], 'height': b[3]*0.12})
# highlight tool: drag across part of a line
ev(f"() => {V}.setTool('highlight')"); time.sleep(0.3)
pg.mouse.move(*pt(0.12, 0.50)); pg.mouse.down(); pg.mouse.move(*pt(0.33, 0.50), steps=6); pg.mouse.up(); time.sleep(0.5)
print('highlight obj:', ev(f"() => {V}.objects.map(o => o.type + ':' + o.kind + ':' + JSON.stringify(o.text)).join(' | ')"))
ev(f"() => {V}.setTool('select')")
# search exact
ev(f"() => {V}.setSide('search')"); pg.fill('.pdf-searchpanel .pdf-search', 'Kronecker'); pg.press('.pdf-searchpanel .pdf-search', 'Enter'); time.sleep(3)
print('search', ev(f"() => {V}.findCount.textContent"), ev(f"() => JSON.stringify({V}.searchHits && {V}.searchHits.cur)"))
pg.press('.pdf-searchpanel .pdf-search', 'Enter'); time.sleep(1.5)
pg.screenshot(path=f'{OUT}/92_search.png')
print([l for l in logs if 'rror' in l][:6])
