// Round 46: climb a one-floor terrace edge (on foot / mech; not a car; not under a ceiling), more ramps, out of a wall when stuck,
// solo fusion capsules made in the shop (not found), 30 s fusions
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } }); await ctx.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(300000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => (SET.mode = 'classic', SET.map = 'town', $('soloBtn').click())); await p.waitForFunction(() => W && W.t > 0.5);
  const r = await p.evaluate(() => { window.requestAnimationFrame = () => 0; window.__dbg.skipDraw = true; W.zs.length = 0; W.spawnQ = []; W.phase = 'day'; W.strayT = 1e9; const me = W.p[ME];
    // a terrace edge: ground g at (x,y), dirt at (x+dx,y+dy,g), room on top, nothing over the player, open ground behind
    let E = null; for (let y = 3; y < MH - 3 && !E; y++) for (let x = 3; x < MW - 3 && !E; x++) { const g = gAt(x, y); if (g + 1 >= ML) continue; for (const [dx, dy] of DIRS) { if (W.blk[ci(x + dx, y + dy, g)] !== 20 || !standable(x + dx, y + dy, g + 1, 'p') || !standable(x, y, g, 'p') || W.blk[ci(x, y, g)] || W.slab[ci(x, y, g + 1)] || !standable(x - dx, y - dy, g, 'p') || W.blk[ci(x - dx, y - dy, g)] || skyTop(x, y) > g) continue; E = { x, y, g, dx, dy }; break; } }
    const out = { E };
    const place = (q, v, form) => { Object.assign(q, { x: E.x + 0.5 - E.dx * 0.6, y: E.y + 0.5 - E.dy * 0.6, L: E.g, jmp: null, dash: null, vx: 0, vy: 0, kbx: 0, kby: 0, down: false, dead: false, mfly: false, vehs: 126 | 8, veh: v, ride: !!v, mform: form, mtr: 0, mh: [], bat: 120, evoOn: false, medT: 0 }); q.z = pZ(q); };
    const push = (q, s) => { q.inp = { mx: E.dx, my: E.dy }; let t = 0; for (let i = 0; i < s * 60; i++) { stepMove(q, 1 / 60); t += 1 / 60; if (q.L === E.g + 1 && !q.jmp) return +t.toFixed(2); } return -1; };
    place(me, 0, 0); out.foot = push(me, 2); out.footAt = [Math.floor(me.x) - E.x, Math.floor(me.y) - E.y, me.L - E.g];
    place(me, 4, 1); out.mech = push(me, 2);
    place(me, 1, 0); out.car = push(me, 1.5); /* vehicle form (not a mech) */
    // under a ceiling: a slab over the player's cell
    place(me, 0, 0); const si = ci(E.x, E.y, E.g + 1), s0 = W.slab[si]; W.slab[si] = 1; out.ceil = push(me, 1.2); W.slab[si] = s0;
    // stuck inside the hillside: feet in the dirt cell
    place(me, 0, 0); me.x = E.x + E.dx + 0.5; me.y = E.y + E.dy + 0.5; me.L = E.g; me.z = pZ(me); me.inp = { mx: 0, my: 0 }; const toasts = []; const t0 = window.toast; window.toast = (m) => toasts.push(m);
    for (let i = 0; i < 40; i++) stepMove(me, 1 / 60); window.toast = t0; out.unstuck = { ok: enterable(Math.floor(me.x), Math.floor(me.y), me.L, 'p') && standable(Math.floor(me.x), Math.floor(me.y), me.L, 'p'), d: +Math.hypot(me.x - (E.x + E.dx + 0.5), me.y - (E.y + E.dy + 0.5)).toFixed(2), L: me.L - E.g, toast: toasts[0] || '' };
    // ramps
    let ramps = 0; for (let i = 0; i < NC; i++) if (W.blk[i] === 28) ramps++; out.ramps = ramps;
    // capsules: made in the shop, solo only, only for mechs you own, up to the max; not from searches; 30 s fusions
    place(me, 4, 1); me.vehs = (1 << 1) | (1 << 4); W.bps = (W.bps || []).filter(b => b[0] !== 'c'); Object.assign(W.res, { steel: 100, parts: 100 }); const deny = []; const e0 = window.fxEvent; window.fxEvent = e => { if (e.k === 'deny') deny.push(e.why); return e0(e); };
    doAct(me, 'capmake', 4); const c1 = W.bps.filter(b => b[0] === 'c').join(), r1 = [W.res.steel, W.res.parts]; doAct(me, 'capmake', 5); Object.assign(W.res, { steel: 999, parts: 999 }); doAct(me, 'capmake', 1); for (let i = 0; i < 10; i++) doAct(me, 'capmake', 4); /* (round 47) 10 of a kind */
    out.cap = { first: c1, res: r1, n: W.bps.filter(b => b[0] === 'c').length, deny: [...new Set(deny)] }; window.fxEvent = e0;
    out.noSearch = !/'c' \+ v/.test(completeUse.toString()) && !/capOdds/.test(completeUse.toString());
    const F = fuseCapsule(me); out.capT = W.fus ? W.fus.left : null; if (W.fus) fuseSplit(W.fus, 'test');
    return out; });
  check('found a terrace edge to test on', !!r.E, JSON.stringify(r.E));
  check('on foot: walking into a one-floor dirt edge climbs it (lands on top, one floor up)', r.foot > 0 && r.foot < 1 && r.footAt.join() === [r.E.dx, r.E.dy, 1].join(), 'took ' + r.foot + ' s, at ' + r.footAt);
  check('in a mech: climbs it too', r.mech > 0 && r.mech < 1.2, 'took ' + r.mech + ' s');
  check('a car does not climb (ramps are for wheels)', r.car === -1, String(r.car));
  check('no climbing with a ceiling right above you', r.ceil === -1, String(r.ceil));
  check('stuck inside the hillside → moved to the nearest place to stand within a moment, with a toast', r.unstuck.ok && r.unstuck.d < 2 && /挪出来/.test(r.unstuck.toast), JSON.stringify(r.unstuck));
  check('more ramps on the town map (was 6)', r.ramps >= 20, String(r.ramps));
  check('capsule made in the shop: 铁卫 capsule, costs 15 steel + 12 parts', r.cap.first === 'c4' && r.cap.res.join() === '85,88', JSON.stringify(r.cap));
  check('capsules: not for a mech you do not own, at most 10 of a kind (round 47)', r.cap.n === 11 && r.cap.deny.some(d => /先造出/.test(d)) && r.cap.deny.some(d => /最多带 10/.test(d)), JSON.stringify(r.cap));
  check('searching no longer drops capsules', r.noSearch);
  check('a capsule fusion lasts 30 s (was 45)', r.capT === 30, String(r.capT));
  // the shop: vehicle tab shows the 合成胶囊 row with a button per owned mech; clicking makes one
  const u = await p.evaluate(() => { const me = W.p[ME]; W.bps = W.bps.filter(b => b[0] !== 'c'); Object.assign(W.res, { steel: 100, parts: 100 }); me.ride = false; me.mform = 0; SET.shopTab = 'shop'; renderCraft(); $('craft').classList.remove('hidden'); const row = document.querySelector('#sx-cap'), btns = [...document.querySelectorAll('button[data-cap]')].map(b => b.dataset.cap + ':' + b.textContent);
    document.querySelector('button[data-cap="1"]').click(); return { row: row && row.textContent, btns, n: W.bps.filter(b => b[0] === 'c').join(), book: (renderCraft(), true) }; });
  check('shop → 合体胶囊: a row with a 合成 button for each mech you own (疾风, 铁卫); clicking 疾风 makes one', !!u.row && u.btns.length === 2 && u.btns[0].startsWith('1:') && u.n === 'c1', JSON.stringify(u));
  check('no errors', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
