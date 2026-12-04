time.sleep(3)
print("tabs", pg.eval_on_selector_all(".tab .tab-title", "e=>e.map(x=>x.textContent)"))
# A) encrypted PDF + text tool
pg.evaluate("() => document.querySelectorAll('.tab')[0].dispatchEvent(new MouseEvent('mousedown', {button:0, bubbles:true}))"); time.sleep(2)
pg.click('.tool:has-text("文字")'); time.sleep(0.5)
b = pg.eval_on_selector('.page[data-page-number="1"] .canvasWrapper', 'e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
pg.mouse.click(b[0]+b[2]*0.2, b[1]+b[3]*0.3); time.sleep(0.6); pg.keyboard.type('ENCTEST'); pg.keyboard.press('Control+Enter'); time.sleep(3)
pg.evaluate("async () => { await window.__moyue.commands.save(); }"); time.sleep(2)
# B) markdown export with relative image
pg.evaluate("() => [...document.querySelectorAll('.tab')].find(t=>t.textContent.includes('doc.md')).dispatchEvent(new MouseEvent('mousedown', {button:0, bubbles:true}))"); time.sleep(1.5)
pg.evaluate("""async () => { const v = await import('./js/views.js'); const t = window.__moyue.activeTab();
  const html = `<!DOCTYPE html><html><head><meta charset=utf-8><style>${await v.exportCss()}</style></head><body>${await v.renderMarkdown(t.model.getValue())}</body></html>`;
  await window.api.writeBinary('/tmp/md_export.pdf', await window.api.exportPdf(html)); }""")
# C) localStorage quota with big untitled tab
r = pg.evaluate("""() => { window.__moyue.commands.new(); const t = window.__moyue.activeTab(); t.model.setValue('x'.repeat(1900000) + '中'.repeat(1500000));
  const before = localStorage.getItem('moyue.session'); return before ? before.length : 0; }""")
time.sleep(2)
print('session before/after', r, pg.evaluate("() => (localStorage.getItem('moyue.session')||'').length"))
