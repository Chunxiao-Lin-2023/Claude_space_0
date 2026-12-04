time.sleep(3)
def page_box(n=1):
    pg.evaluate(f"() => document.querySelector('.page[data-page-number=\"{n}\"]').scrollIntoView()"); time.sleep(0.6)
    return pg.eval_on_selector(f'.page[data-page-number="{n}"] .canvasWrapper', 'e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
pg.select_option('.pdf-scale', 'page-fit'); time.sleep(1)
# 1) text tool
pg.click('.tool:has-text("文字")'); time.sleep(0.5)
b = page_box(1)
pg.mouse.click(b[0]+b[2]*0.55, b[1]+b[3]*0.06); time.sleep(0.8)
pg.keyboard.type('墨阅：中文写入测试 ①②③ ✓')
pg.keyboard.press('Enter'); pg.keyboard.type('第二行 Second line')
pg.keyboard.press('Control+Enter'); time.sleep(3)
# 2) cover
pg.click('.tool:has-text("遮盖")'); time.sleep(0.3)
b = page_box(1)
pg.mouse.move(b[0]+b[2]*0.12, b[1]+b[3]*0.55); pg.mouse.down(); pg.mouse.move(b[0]+b[2]*0.5, b[1]+b[3]*0.6, steps=5); pg.mouse.up(); time.sleep(3)
# 3) ink
pg.click('.tool:has-text("画笔")'); time.sleep(1)
b = page_box(1)
pg.mouse.move(b[0]+b[2]*0.6, b[1]+b[3]*0.7); pg.mouse.down()
for i in range(20): pg.mouse.move(b[0]+b[2]*(0.6+i*0.01), b[1]+b[3]*(0.7+((-1)**i)*0.02), steps=2)
pg.mouse.up(); time.sleep(0.5)
# 4) note (FreeText) with Chinese
pg.click('.tool:has-text("批注")'); time.sleep(1)
b = page_box(1)
pg.mouse.click(b[0]+b[2]*0.6, b[1]+b[3]*0.85); time.sleep(0.8)
pg.keyboard.type('批注：这里需要修改'); time.sleep(0.3)
pg.click('.tool:has-text("选择")'); time.sleep(1)
pg.screenshot(path=f'{OUT}/20_edits.png')
print('undo enabled', pg.eval_on_selector('.pdf-toolbar .tbtn[title^="撤销"]', 'e=>!e.disabled'))
# 5) page ops via view API
pg.evaluate("async () => { const v = window.__moyue.activeTab().view; await v.rotatePages([1], 90); await v.deletePages([3]); await v.insertBlank(0); }"); time.sleep(3)
print('pages now', pg.eval_on_selector_all('.pdfViewer .page', 'e=>e.length'))
# 6) save
pg.evaluate("async () => { await window.__moyue.commands.save(); }"); time.sleep(3)
print('dirty after save', pg.eval_on_selector_all('.tab.dirty', 'e=>e.length'))
pg.screenshot(path=f'{OUT}/21_after_ops.png')
