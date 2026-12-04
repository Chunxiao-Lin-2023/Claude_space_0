time.sleep(4)
print('tabs', pg.eval_on_selector_all('.tab .tab-title', 'e=>e.map(x=>x.textContent)'))
print(logs[:5])
# activate verilog
def act(name):
    pg.evaluate(f"() => [...document.querySelectorAll('.tab')].find(t=>t.textContent.includes('{name}')).dispatchEvent(new MouseEvent('mousedown', {{button:0, bubbles:true}}))"); time.sleep(1.5)
act('sample.v')
pg.evaluate("() => window.monaco.editor.getEditors()[0].setPosition({lineNumber:16, column:10})"); time.sleep(0.6)
print('breadcrumbs:', pg.inner_text('#breadcrumbs').replace('\n',' '))
pg.evaluate("() => window.__moyue.commands.sidePanel('outline')"); time.sleep(0.8)
print('outline rows:', pg.eval_on_selector_all('.ol-row', 'e=>e.map(x=>x.innerText.replace(/\\n/g," ")).slice(0,6)'))
pg.screenshot(path=f'{OUT}/50_outline.png')
# folder + search
pg.evaluate("() => window.__moyue.commands.openPath('/home/claude/moyue-editor/test')"); time.sleep(1.5)
pg.evaluate("() => window.__moyue.commands.sidePanel('search')"); time.sleep(0.3)
pg.fill('#searchQuery', 'always'); pg.press('#searchQuery', 'Enter'); time.sleep(2)
print('search:', pg.inner_text('#searchSummary'))
pg.screenshot(path=f'{OUT}/51_search.png')
# split
pg.evaluate("() => window.__moyue.commands.splitRight()"); time.sleep(1)
pg.screenshot(path=f'{OUT}/52_split.png')
pg.evaluate("() => window.__moyue.commands.closeSplit()")
# csv
act('data.csv'); pg.evaluate("() => window.__moyue.commands.mdCycle()"); time.sleep(1)
pg.screenshot(path=f'{OUT}/53_csv.png')
# markdown with math & mermaid
act('math.md'); time.sleep(3)
pg.screenshot(path=f'{OUT}/54_md.png')
# hex
pg.evaluate("() => window.__moyue.commands.openPath('/home/claude/moyue-editor/test/sample.png', {asHex:true})"); time.sleep(1.5)
pg.screenshot(path=f'{OUT}/55_hex.png')
# diff with saved
act('sample.c')
pg.evaluate("() => { const m = window.monaco.editor.getEditors()[0].getModel(); m.applyEdits([{range:{startLineNumber:5,startColumn:1,endLineNumber:5,endColumn:1}, text:'// changed line\\n'}]); }")
pg.evaluate("() => window.__moyue.commands.diffSaved()"); time.sleep(2)
pg.screenshot(path=f'{OUT}/56_diff.png')
print('lint', pg.evaluate("async () => { const r = await window.api.lint('/tmp/x.c','c','int main(){int x=;}'); return JSON.stringify(r).slice(0,200); }"))
print('\n'.join([l for l in logs if 'error' in l.lower()][:10]))
