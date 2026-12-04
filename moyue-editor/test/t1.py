time.sleep(2)
pg.screenshot(path=f'{OUT}/01_open.png')
print('tabs:', pg.eval_on_selector_all('.tab .tab-title', 'els => els.map(e=>e.textContent)'))
print('status:', pg.inner_text('#statusbar'))
