time.sleep(4)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
print('tabs', pg.eval_on_selector_all('.tab .tab-title', 'e=>e.map(x=>x.textContent)'))
print('status', pg.inner_text('#sbRight').replace('\n',' | '))
print('banner', ev(f"() => {V}.banner.innerText"), '| thumbs', ev(f"() => {V}.thumbBox.children.length"), '| outline', ev(f"() => {V}.outline.length"), '| fonts', ev(f"() => {V}.fontList.length"), ev(f"() => {V}.fontLabel({V}.font)"))
pg.screenshot(path=f'{OUT}/60_tcad.png')
# fonts in doc
fonts = ev(f"async () => (await {V}.listDocFonts(14)).map(f => f.name + ':' + f.type + ':' + (f.missingFile?'missing':'emb'))")
print('docfonts', len(fonts), fonts[:6])
# search regex
ev(f"() => {V}.setSide('search')"); pg.fill('.pdf-searchpanel .pdf-search', 'MASA'); pg.press('.pdf-searchpanel .pdf-search', 'Enter'); time.sleep(3)
print('search MASA:', ev(f"() => {V}.findCount.textContent"))
ev(f"() => {{ {V}.sRegex.classList.add('on'); {V}.sInput.value = '\\\\d+(\\\\.\\\\d+)?\\\\s*(dB|LUTs)'; }}"); ev(f"() => {V}.runSearch()"); time.sleep(2)
print('regex:', ev(f"() => {V}.findCount.textContent"), ev(f"() => {V}.sResults.slice(0,3).map(r=>r.text)"))
pg.screenshot(path=f'{OUT}/61_search.png')
# bookmark add
ev(f"() => {{ {V}.outline.push({{title:'Introduction', page:0, children:[]}}, {{title:'Background', page:1, children:[{{title:'ESN', page:2, children:[]}}]}}); {V}.editOutline(()=>{{}}); }}"); time.sleep(3)
print('outline after', ev(f"() => {V}.outline.map(o=>o.title+':'+o.page)"), 'dirty', ev("() => document.querySelectorAll('.tab.dirty').length"))
ev(f"() => {V}.setSide('outline')"); time.sleep(0.5)
pg.screenshot(path=f'{OUT}/62_outline.png')
# night mode
ev(f"() => {V}.setColorMode('night')"); time.sleep(3)
pg.screenshot(path=f'{OUT}/63_night.png')
ev(f"() => {V}.setColorMode('normal')"); time.sleep(2)
print('outline kept after mode switch', ev(f"() => {V}.outline.length"))
