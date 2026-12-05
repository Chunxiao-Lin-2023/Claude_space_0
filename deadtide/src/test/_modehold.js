// (round 89) the computer holds each mode's objective (escape truck, towers, airdrop evac) on its own: does it make it, how hurt
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const modes = (process.env.MODES || 'escape,towers,airdrop').split(','), seeds = (process.env.SEEDS || '11,22,33').split(',').map(Number), D = process.env.DIFF || 'normal', NIGHT = +(process.env.NIGHT || 0);
  for (const m of modes) for (const sd of seeds) {
    const o = await p.evaluate(([m, sd, D, NIGHT]) => { window.__dbg.skipDraw = true; SET.diff = D; startGame(sd, ['测试'], D, 0, m, MODES[m].map); W.ai = 0; const S = W.p[0]; S.ai = 1; STATE.paused = true;
      const O = W.obj, step = s => { let dmg = 0, dn = 0, wasD = 0; for (let k = 0; k < s * 60 && !W.over; k++) { const h = S.hp; simStep(1 / 60); if (S.hp < h) dmg += h - S.hp; if ((S.down || S.dead) && !wasD) dn++; wasD = S.down || S.dead ? 1 : 0; } return { dmg, dn }; };
      const tp = (x, y, L) => { S.x = x + 0.5; S.y = y + 0.5; S.L = L == null ? gAt(x, y) : L; S.z = surfZ(S.x, S.y, S.L); };
      const use = i => { const t = modeUse(S, i, W.blk[i]); if (t) modeDone(S, t); return t && t.name; };
      /* give it what a player would have by then: a rifle and a shotgun with ammo, a few meds and grenades */
      S.owned[1] = S.owned[2] = 1; S.ammo[1] += 60; S.ammo[2] += 120; S.meds = 3; S.nades = 3;
      if (NIGHT) { W.night = NIGHT - 1; }
      const out = { tot: 0, dn: 0, t: 0 }, t0 = W.t, add = r => { out.tot += r.dmg; out.dn += r.dn; };
      if (m === 'escape') { for (const q of O.parts) { q.got = 1; setCell(q.ci, 0, W.slab[q.ci], null, 'loot'); } O.inst = 6; tp(O.truck.x - 2, O.truck.y); S.aiHold = { x: O.truck.x + 0.5, y: O.truck.y + 0.5, r: 6 }; use(O.truck.ci); add(step(150)); out.left = Math.round(O.t); }
      if (m === 'towers') { for (const q of O.towers) { tp(q.x + 2, q.y); S.aiHold = { x: q.x + 0.5, y: q.y + 0.5, r: 5 }; use(q.ci); const r = step(110); add(r); out['tw' + O.towers.indexOf(q)] = Math.round(q.prog * 100) + '% -' + Math.round(r.dmg); if (W.over) break; } S.aiHold = { x: W.radio.x + 0.5, y: W.radio.y + 0.5, r: 4 }; tp(W.radio.x, W.radio.y); add(step(170)); }
      if (m === 'airdrop') { O.got = 5; O.next = 0; step(11); const q = O.drops.find(q => q.st === 1); if (q) { tp(q.x + 2, q.y); S.aiHold = { x: q.x + 0.5, y: q.y + 0.5, r: 3 }; const r = step(4); add(r); use(q.ci); } if (O.ev) { tp(O.ev.x, O.ev.y); S.aiHold = { x: O.ev.x + 0.5, y: O.ev.y + 0.5, r: 3 }; add(step(130)); out.ev = Math.round(O.ev.t); } }
      out.t = Math.round(W.t - t0); out.tot = Math.round(out.tot); out.over = W.over || ''; out.hp = Math.round(S.hp); out.ph = W.phase + W.night; out.zs = W.zs.length; out.k = S.kills;
      return out; }, [m, sd, D, NIGHT]);
    console.log(m + ' seed ' + sd + ' ' + JSON.stringify(o));
  }
  console.log('errs', JSON.stringify(errs.slice(0, 8))); await b.close();
})();
