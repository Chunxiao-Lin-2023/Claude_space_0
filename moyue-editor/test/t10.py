time.sleep(3)
pg.evaluate("() => { window.__moyue.activeTab().view.viewer.currentScaleValue = 1.5; }"); time.sleep(2)
pg.screenshot(path=f'{OUT}/44_symbol.png', clip={'x':450,'y':140,'width':700,'height':200})
