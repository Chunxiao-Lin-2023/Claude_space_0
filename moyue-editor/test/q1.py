time.sleep(5)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
print('tabs', pg.eval_on_selector_all('.tab .tab-title', 'e=>e.map(x=>x.textContent)'))
print('objs fn', ev(f"() => [typeof {V}.finalBytes, typeof {V}.autoBookmarks, typeof {V}.batchDialog, {V}.panels && Object.keys({V}.panels).join(',')]"))
pg.screenshot(path=f'{OUT}/80_ui.png')
print([l for l in logs if 'rror' in l][:8])
