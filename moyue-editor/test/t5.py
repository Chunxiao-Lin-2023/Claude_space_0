def act(i):
    pg.evaluate(f"() => document.querySelectorAll('.tab')[{i}].dispatchEvent(new MouseEvent('mousedown', {{button:0, bubbles:true}}))")
    time.sleep(1.5)
time.sleep(2)
names = pg.eval_on_selector_all('.tab .tab-title', 'els => els.map(e=>e.textContent)')
print(names)
for i,n in enumerate(names):
    act(i); pg.screenshot(path=f'{OUT}/30_{n}.png'); print(n, pg.inner_text('#sbRight').replace('\n',' | '))
# markdown export to pdf through main process
pg.evaluate("async () => { const html = '<html><body><h1>导出测试 Export</h1><p>中文段落</p></body></html>'; const b = await window.api.exportPdf(html); await window.api.writeBinary('/tmp/export_test.pdf', b); }")
# light theme + settings dialog
pg.evaluate("() => window.__moyue.commands.theme('light')"); time.sleep(0.5)
act(0)
pg.evaluate("() => { window.__moyue.commands.settings(); }"); time.sleep(0.8)
pg.screenshot(path=f'{OUT}/31_settings_light.png')
pg.keyboard.press('Escape'); time.sleep(0.3)
pg.evaluate("() => window.__moyue.commands.theme('dark')")
