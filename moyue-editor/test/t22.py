time.sleep(4)
def ev(js): return pg.evaluate(js)
print(ev("""async () => { const a = window.api; const out = [];
  await a.mkdirp('/tmp/pdft/ops'); out.push(await a.createEntry('/tmp/pdft/ops/a.txt', false).then(()=> 'create ok', e=>'create '+e.message));
  out.push(await a.rename('/tmp/pdft/ops/a.txt', '/tmp/pdft/ops/b.txt').then(()=>'rename ok', e=>'rename '+e.message));
  out.push(await a.trash('/tmp/pdft/ops/b.txt').then(()=>'trash ok', e=>'trash '+e.message));
  out.push(JSON.stringify(await a.gitignoreList('/home/claude/moyue-editor')).slice(0,80));
  out.push(await a.writeText('/tmp/pdft/ro.txt', 'x', 'utf8', false).then(()=>'ro write ok?!', e=>'ro refused: '+e.message));
  return out; }"""))
# paste image into markdown
ev("() => window.__moyue.commands.openPath('/home/claude/moyue-editor/test/math.md')"); time.sleep(2)
ev("""async () => { const c=document.createElement('canvas'); c.width=40; c.height=20; c.getContext('2d').fillRect(0,0,20,20); const blob = await new Promise(r=>c.toBlob(r,'image/png'));
  await navigator.clipboard.write([new ClipboardItem({'image/png': blob})]).catch(e=>console.log('clip '+e)); }""")
r = ev("async () => { try { await window.__moyue.commands.pasteImage(); return 'ok'; } catch(e) { return e.message; } }"); time.sleep(1.5)
print('paste', r, ev("() => window.monaco.editor.getEditors()[0].getModel().getValue().match(/!\\[[^\\]]*\\]\\([^)]*\\)/g)"))
print([l for l in logs if 'rror' in l][:5])
