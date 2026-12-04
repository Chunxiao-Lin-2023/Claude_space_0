time.sleep(2)
v = "window.__moyue.activeTab().view"
pg.evaluate(f"async () => {{ window.__moyueSysFonts = false; const v={v}; await v.open(await v.currentBytes(), v.position()); }}"); time.sleep(3)
pg.screenshot(path=f'{OUT}/42_nosys.png')
pg.evaluate(f"async () => {{ window.__moyueSysFonts = true; await {v}.setCompatFonts(true); }}"); time.sleep(3)
pg.screenshot(path=f'{OUT}/43_compat.png')
