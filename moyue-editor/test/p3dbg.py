time.sleep(4)
V = "window.__moyue.activeTab().view"
print(pg.evaluate(f"async () => {{ try {{ await {V}.rotatePages([1], 90); return 'ok'; }} catch (e) {{ return e.stack; }} }}"))
time.sleep(2)
print([l for l in logs if 'rror' in l][:5])
