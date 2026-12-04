def act(i):
    pg.evaluate(f"() => document.querySelectorAll('.tab')[{i}].dispatchEvent(new MouseEvent('mousedown', {{button:0, bubbles:true}}))")
    time.sleep(1.2)
names = pg.eval_on_selector_all('.tab .tab-title', 'els => els.map(e=>e.textContent)')
for i,n in enumerate(names):
    act(i); time.sleep(0.5)
    pg.screenshot(path=f'{OUT}/02_{n}.png'); print(n, pg.inner_text('#sbRight').replace('\n',' | '))
