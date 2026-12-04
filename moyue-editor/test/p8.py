time.sleep(4)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
ev(f"() => {V}.viewer.currentScaleValue = 'page-width'"); time.sleep(2)
r = ev("""() => { const s = [...document.querySelectorAll('.page[data-page-number="1"] .textLayer span')].filter(x => /TODO: co-authors/.test(x.textContent)); const all = s.length ? s : []; const b = all[0].getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom, all[0].textContent]; }""")
print('span', r)
r2 = ev("""() => { const s = [...document.querySelectorAll('.page[data-page-number="1"] .textLayer span')].find(x => /TODO: co-authors/.test(x.textContent)); const n = s.firstChild; const t = n.data; const a = t.indexOf('['), b = t.indexOf(']'); const rg = document.createRange(); rg.setStart(n, a); rg.setEnd(n, a+1); const ra = rg.getBoundingClientRect(); rg.setStart(n, b); rg.setEnd(n, b+1); const rb = rg.getBoundingClientRect(); return [ra.left, rb.right]; }""")
r = [r2[0], r[1], r2[1], r[3]]
ev(f"() => {V}.setTool('replace')")
pg.mouse.move(r[0]-2, r[1]-2); pg.mouse.down(); pg.mouse.move(r[2]+2, r[3]+2, steps=6); pg.mouse.up(); time.sleep(1.5)
print(ev(f"() => {V}.objects.map(o=>o.type+':'+o.color+':'+(o.text||'')+':'+(o.size||''))"))
pg.keyboard.press('Control+a'); pg.keyboard.type('Second Author and Third Author'); 
ev(f"() => {V}.commitEditing()"); time.sleep(0.5)
ev("async () => { await window.__moyue.commands.save(); }"); time.sleep(3)
