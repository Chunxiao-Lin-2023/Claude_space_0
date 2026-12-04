def act(i):
    pg.evaluate(f"() => document.querySelectorAll('.tab')[{i}].dispatchEvent(new MouseEvent('mousedown', {{button:0, bubbles:true}}))")
    time.sleep(3)
names = pg.eval_on_selector_all('.tab .tab-title', 'els => els.map(e=>e.textContent)')
for i,n in enumerate(names):
    act(i)
    pg.evaluate("() => { window.__moyue.activeTab().view.viewer.currentScaleValue = 'page-width'; }"); time.sleep(2.5)
    pg.screenshot(path=f'{OUT}/40_{n}.png')
    print(n, '|', pg.inner_text('#sbRight').replace('\n',' | '), '| compat=', pg.evaluate("() => !!window.__moyue.activeTab().view.compatFonts"))
act(names.index('std14_and_ttf.pdf'))
pg.evaluate("() => { window.__moyue.activeTab().view.showDocInfo(); }"); time.sleep(2)
pg.screenshot(path=f'{OUT}/41_fontinfo.png')
