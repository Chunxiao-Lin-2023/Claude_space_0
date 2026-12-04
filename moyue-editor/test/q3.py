time.sleep(5)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
def aw(js):
    return pg.evaluate(f"async () => {{ try {{ const r = await ({js}); return 'ok ' + (r === undefined ? '' : JSON.stringify(r)).slice(0, 200); }} catch (e) {{ return 'ERR ' + e.stack.slice(0, 700); }} }}")
ev(f"""() => {{ const v = {V}; v.ctx = {{ ...v.ctx, api: {{ ...window.api, openDialog: async () => ['/home/claude/moyue-editor/test/data.csv'] }} }}; }}""")
print('attach', aw(f"{V}.addAttachment()")); time.sleep(2)
print('attachments', ev(f"() => [...({V}.attachments || new Map()).keys()]"))
print('second', aw(f"{V}.openSecond('same').then(s => s.viewer.pagesCount)")); time.sleep(2); print('pages', ev(f"() => {V}.second && {V}.second.viewer.pagesCount"))
ev(f"() => {V}.closeSecond()")
print('compare', aw(f"{V}.comparePdf('/tmp/pdft/v27.pdf')")); time.sleep(2)
print(ev(f"() => {V}.diffBox.innerText.slice(0,300)"))
print([l for l in logs if 'rror' in l][:6])
