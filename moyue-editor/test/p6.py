time.sleep(5)
def ev(js): return pg.evaluate(js)
V = "window.__moyue.activeTab().view"
tabs = pg.eval_on_selector_all('.tab .tab-title', 'e=>e.map(x=>x.textContent)'); print('tabs', tabs)
for name in ['enc.pdf', 'sig.pdf', 'big.pdf']:
    ev(f"() => window.__moyue.commands.openPath('/tmp/pdft/{name}')"); time.sleep(4)
    print(name, '| banner:', ev(f"() => {V}.banner.innerText")[:120].replace('\n',' / '), '| enc', ev(f"() => {V}.encrypted"), '| sig', ev(f"() => ({V}.sigFields||[]).length"), '| range', ev(f"() => !!{V}.url && !{V}.bytes"), '| pages', ev(f"() => {V}.pdfDoc.numPages"))
    if name == 'enc.pdf':
        ev(f"() => {V}.setTool('text')"); time.sleep(0.5); print('  text tool ->', ev(f"() => {V}.tool"))
        ev(f"() => {V}.rotatePages([0], 90)"); time.sleep(1)
        # highlight via note then save, must remain encrypted
        b = pg.eval_on_selector('.page[data-page-number="1"] .canvasWrapper', 'e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
        pg.mouse.click(b[0]+b[2]*0.3, b[1]+b[3]*0.05); time.sleep(0.8); pg.keyboard.type('加密文件批注'); ev(f"() => {V}.setTool('select')"); time.sleep(0.8)
        ev("async () => { await window.__moyue.commands.save(); }"); time.sleep(3)
    if name == 'big.pdf':
        ev(f"() => {V}.viewer.currentPageNumber = 200"); time.sleep(3)
        pg.screenshot(path=f'{OUT}/66_big.png')
        # page memory: close and reopen
        ev("() => window.__moyue.commands.closeTab && window.__moyue.commands.closeTab()"); time.sleep(1.5)
        ev("() => window.__moyue.commands.openPath('/tmp/pdft/big.pdf')"); time.sleep(4)
        print('  reopened at page', ev(f"() => {V}.viewer.currentPageNumber"))
        # thumbnails multi-select via clicks
        ev(f"() => {V}.setSide('thumbs')"); time.sleep(1)
        ths = pg.query_selector_all('.thumb')
        print('  thumbs', len(ths))
print([l for l in logs if 'rror' in l and 'Helv' not in l][:6])
