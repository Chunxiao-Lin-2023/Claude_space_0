time.sleep(2)
print(pg.evaluate("""async () => { const u = await window.api.mediaUrl('/home/claude/moyue-editor/test/sample.png'); 
  const r = await Promise.race([fetch(u).then(r => r.status + ' ' + r.headers.get('content-type')), new Promise(r=>setTimeout(()=>r('timeout'),5000))]); return u + ' -> ' + r; }"""))
print(pg.eval_on_selector_all('.tab .tab-title', 'e=>e.map(x=>x.textContent)'))
