// Round 50: a wider shop that fits without scrolling on computers and iPads (1–3 balanced columns), bigger type, an icon per row,
// 买满 per row (incl. capsules), and a hit while shopping flashes the HP chip / the card's edge without covering anything
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const setup = () => { window.requestAnimationFrame = () => 0; const me = W.p[ME]; W.vbp.push('moto', 'armor', 'gyro', 'tank'); W.gbp = [2, 3, 5, 6]; syncBP(); me.vehs = 126;
    Object.assign(W.res, { wood: 90, stone: 30, steel: 60, parts: 40 }); W.bps = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'g2', 'm4', 'a1', 'm2']; me.meds = 1; me.nades = 0; me.ammo[1] = 2; me.gam = 40;
    SET.shopTab = 'shop'; renderCraft(); $('craft').classList.remove('hidden'); };
  const page = async (w, h, touch) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, userAgent: touch ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15' : undefined }); await ctx.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
    const p = await ctx.newPage(); p.setDefaultTimeout(300000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready);
    await p.evaluate(() => (SET.mode = 'classic', SET.map = 'town', $('soloBtn').click())); await p.waitForFunction(() => W && W.t > 0.5); await p.evaluate(setup); return p; };
  const fit = [];
  for (const [w, h, t, n] of [[1280, 720, 0, 3], [1366, 768, 0, 3], [1180, 820, 1, 3], [1024, 768, 1, 3], [1133, 744, 1, 3], [820, 1180, 1, 2], [768, 1024, 1, 2]]) {
    const p = await page(w, h, t);
    const r = await p.evaluate(() => { const c = $('craft').querySelector('.card'), box = $('clist').querySelector('.scols'), rows = [...$('clist').querySelectorAll('.si,.sres')];
      const over = rows.filter(r => { const a = r.getBoundingClientRect(), col = r.closest('.scol') || box; const q = col.getBoundingClientRect(); return a.right > q.right + 1 || [...r.querySelectorAll('button')].some(bt => bt.getBoundingClientRect().right > a.right + 1); }).length;
      return { fits: c.scrollHeight <= c.clientHeight + 2, cols: +(box.className.match(/c(\d)/) || [])[1], over, x: getComputedStyle($('craftX')).display !== 'none', close: getComputedStyle($('craftClose')).display !== 'none' }; });
    fit.push([w + 'x' + h, r, n]); await p.context().close(); }
  check('the shop fits without scrolling on computers (1280×720 up) and iPads (landscape and portrait)', fit.every(([, r]) => r.fits), JSON.stringify(fit.filter(([, r]) => !r.fits)));
  check('3 columns when wide, 2 on a portrait iPad; nothing spills out of its column', fit.every(([, r, n]) => r.cols === n && r.over === 0), JSON.stringify(fit.map(([k, r]) => k + ':' + r.cols + '/' + r.over)));
  check('wide: the ✕ in the header closes it (no bottom button); portrait keeps the bottom 关闭', fit.every(([k, r]) => +k.split('x')[0] >= 1000 ? r.x && !r.close : !r.x && r.close));
  const p = await page(1366, 768, 0);
  const r = await p.evaluate(() => { const me = W.p[ME], out = {}; const rows = [...$('clist').querySelectorAll('.si')];
    out.icons = rows.filter(r => !r.querySelector('.sico svg')).map(r => r.dataset.k); out.bpIcons = [...$('clist').querySelectorAll('.sres.bpr')].every(r => r.querySelector('.sico svg'));
    out.font = parseFloat(getComputedStyle($('clist').querySelector('.si .sn b')).fontSize); out.btnFont = parseFloat(getComputedStyle($('clist').querySelector('.si .sbtn b')).fontSize);
    // 买满 on one row: medkits (cost shown == cost spent), capsules (as many as fit)
    Object.assign(W.res, { wood: 500, stone: 500, steel: 500, parts: 500 }); me.meds = 0; renderCraft();
    const mb = $('clist').querySelector('button[data-max="med"]'); out.medBtn = mb && mb.textContent; const res0 = Object.assign({}, W.res); const ev = []; const e0 = window.fxEvent; window.fxEvent = e => { ev.push(e.k); return e0(e); };
    mb.click(); out.meds = me.meds; out.medSpent = RES.map(x => x.k).filter(k => res0[k] !== W.res[k]).map(k => ({ wood: '木材', stone: '砖石', steel: '钢材', parts: '零件' })[k] + (res0[k] - W.res[k])).join(' ');
    renderCraft(); out.medGone = !$('clist').querySelector('button[data-max="med"]');
    const before = capCount(3); $('clist').querySelector('button[data-max="cap3"]').click(); out.cap3 = [before, capCount(3)]; window.fxEvent = e0; out.ev = ev.filter(k => k === 'buyall' || k === 'craft' || k === 'bpget').join(',');
    W.res.parts = 0; W.res.steel = 0; me.meds = 0; renderCraft(); const nb = $('clist').querySelector('button[data-max="med"]'); out.noMat = nb && nb.classList.contains('no') && /不够/.test(nb.textContent);
    // grenades: 买满 fills just that one, not the others
    Object.assign(W.res, { wood: 500, stone: 500, steel: 500, parts: 500 }); me.gn = [0, 0, 0]; me.nades = 0; out.gsIdx = CRAFT.find(c => c.id === 'gsmoke').gt - 1; doAct(me, 'buymax', 'gsmoke'); out.only = [me.gn.join(), me.nades];
    // a hit while shopping
    me.hp = me.maxHp; renderCraft(); const hp0 = me.hp; hurtPlayer(me, 12, null); hurtPlayer(me, 9, null); hudTick(0.016);
    out.hit = { chip: $('shopHp').textContent, hurt: $('craft').classList.contains('hurt'), anim: document.getAnimations().map(a => a.animationName).filter(n => /Hit/.test(n)).sort().join(','), lost: hp0 - me.hp };
    out.chipPlace = $('shopHp').closest('.shead') != null;
    $('craftX').click(); out.closed = $('craft').classList.contains('hidden');
    return out; });
  check('every shop row has an icon (incl. capsules); blueprint rows too', r.icons.length === 0 && r.bpIcons, JSON.stringify(r.icons));
  check('bigger type: names 15.5 px, buttons 14 px', r.font >= 15 && r.btnFont >= 13.5, r.font + ' / ' + r.btnFont);
  check('medkit 买满: fills to ' + 'the cap and costs what its button said', r.meds === 8 && r.medBtn.includes(r.medSpent.split(' ')[0]) && r.medGone, JSON.stringify([r.meds, r.medBtn, r.medSpent]));
  check('capsule 买满: up to 10 of that kind; one summary event, no per-item spam', r.cap3[1] === 10 && r.ev === 'buyall,buyall', JSON.stringify([r.cap3, r.ev]));
  check('买满 with no materials: greyed "不够"; a row\'s 买满 (smoke) only fills that row', r.noMat && r.only[0].split(',').filter(x => x !== '0').length === 1 && r.only[0].split(',')[r.gsIdx] === '8' && r.only[1] === 0, JSON.stringify(r.only));
  check('hit while shopping: HP chip in the header shows the damage, the card edge / rim flash (animations), nothing over the rows', r.hit.hurt && /−21/.test(r.hit.chip) && r.hit.anim === 'cardHit,rimHit,shpHit' && r.chipPlace, JSON.stringify(r.hit));
  check('the ✕ closes the shop', r.closed);
  check('no errors', p.errs.length === 0, JSON.stringify(p.errs.slice(0, 3)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
