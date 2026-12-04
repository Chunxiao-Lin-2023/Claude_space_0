time.sleep(5)
V = "window.__moyue.activeTab().view"
def ev(js): return pg.evaluate(js)
def aw(js, n=300):
    return pg.evaluate(f"async () => {{ try {{ const r = await ({js}); return 'ok ' + (r === undefined ? '' : JSON.stringify(r)).slice(0, {n}); }} catch (e) {{ return 'ERR ' + e.stack.slice(0, 600); }} }}")
ev(f"""() => {{ const v = {V}; v.ctx = {{ ...v.ctx, api: {{ ...window.api, openDialog: async () => ['/tmp/pdft/formdata.json'] }} }}; }}""")
print(aw(f"{V}.importFormData()"))
for i in range(6):
    time.sleep(1); print(i, ev("() => document.querySelector('#toast').textContent"), aw(f"{V}.formValues()"), ev(f"() => {V}.busy"))
print([l for l in logs][-8:])
