// Round 73: the king's forms as mythic beasts (饕餮 / 天狗 / 相柳 / 金蟾 / 鬼车); aiming near the map edge (the ray from the camera starts off the map)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1200, height: 700 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  await p.evaluate(() => { startSoloVs('zk', 'forest', 0); window.__dbg.skipDraw = false; });
  await p.waitForFunction(() => STATE.mode === 'play' && zkKing(), null, { timeout: 60000 });
  await p.evaluate(() => { W.obj.kfT = 0; W.p[1].invT = 999; W.p[1].x = MW / 2; W.p[1].y = MH / 2; });
  await p.keyboard.press('5'); await p.waitForTimeout(600);
  // the bat right at the west edge: the mouse ray starts off the map; the aim (and the dive ring) must still follow the cursor
  await p.evaluate(() => { const me = W.p[0]; me.x = 9.5; me.y = MH / 2 + 0.5; me.L = skyTop(me.x, me.y); }); await p.waitForTimeout(2500);
  const res = [];
  for (const [mx, my] of [[700, 450], [800, 550], [900, 600], [450, 200], [1000, 250]]) {
    await p.evaluate(() => { const me = W.p[0]; me.x = 9.5; me.y = MH / 2 + 0.5; me.L = skyTop(me.x, me.y); });
    await p.mouse.move(mx, my); await p.waitForTimeout(1500);
    res.push(await p.evaluate(([mx, my]) => { const me = W.p[0], z = zkKing(), pt = me.aimPt, R = OBJ.kAim.userData.ring; const [sx, sy] = w2s(pt.x, pt.y, pt.z);
      const d = Math.hypot(pt.x - z.x, pt.y - z.y), ringD = Math.hypot(R.position.x - z.x, R.position.z - z.y), want = Math.min(VS.zk.dive.R, d);
      return { scr: Math.hypot(sx - mx, sy - my) | 0, pz: +pt.z.toFixed(1), ring: Math.abs(ringD - want) < 0.3, dir: Math.abs(angDiff(Math.atan2(R.position.z - z.y, R.position.x - z.x), Math.atan2(pt.y - z.y, pt.x - z.x))) < 0.1 || d < 0.3 }; }, [mx, my]));
  }
  check('at the map edge the aim point sits under the cursor (no point far below the map)', res.every(r => r.scr < 40 && r.pz > -0.5), JSON.stringify(res));
  check('the dive ring goes toward the cursor (clamped to its reach)', res.every(r => r.ring && r.dir), JSON.stringify(res));
  // the models: each form is built, the right one shows, and the signature parts are there
  const m = []; for (let f = 0; f < 5; f++) { await p.evaluate(() => { W.obj.kfT = 0; }); await p.keyboard.press(String(f + 1)); await p.waitForTimeout(400);
    m.push(await p.evaluate(f => { const J = KF.forms[f].userData.J; let n = 0; KF.forms[f].traverse(o => { if (o.isMesh) n++; });
      return { f, vis: KF.forms.map(g => g.visible ? 1 : 0).join(''), meshes: n, heads: J.heads.length, flames: J.flames.length, coin: !!J.coin, horns: f === 0 ? !!J.mane && !!J.tail : null }; }, f)); }
  check('five forms built, only the current one shown', m.every(r => r.vis === [0, 1, 2, 3, 4].map(i => i === r.f ? 1 : 0).join('')), JSON.stringify(m.map(r => r.vis)));
  check('饕餮 has its mane and tail, 天狗 burns, 相柳 and 鬼车 have three heads, 金蟾 holds a coin', m[0].horns && m[1].flames >= 15 && m[2].heads === 3 && m[4].heads === 3 && m[3].coin, JSON.stringify(m));
  check('meshes stay modest (< 400 a form)', m.every(r => r.meshes < 400), m.map(r => r.meshes).join(','));
  // the snake's cloak fades its glow too
  await p.evaluate(() => { W.obj.kfT = 0; }); await p.keyboard.press('3'); await p.waitForTimeout(400);
  const ck = await p.evaluate(async () => { const z = zkKing(); z.ck = 1; await new Promise(r => setTimeout(r, 250)); const J = KF.forms[2].userData.J; const a = J.mats.glow.opacity, b2 = J.mats.skin.opacity; z.ck = 0; W.obj.ck = 0; return { a, b2 }; });
  check('cloaked: the glow fades with the body', ck.a < 0.5 && ck.b2 < 0.5, JSON.stringify(ck));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
