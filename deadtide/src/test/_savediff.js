// save → load round trip in every mode: a digest of W (players, zombies, objective, world) before and after, the differences listed
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const MODESL = (process.env.MODES || 'classic,escape,nests,towers,airdrop,boss,siege,zk0,zk1,duel').split(',');
  const NP = +(process.env.NP || 1), DAY = +(process.env.DAY || 60), NIGHT = +(process.env.NIGHT || 30), PH = process.env.PH || 'night';
  for (const md of MODESL) {
    const r = await p.evaluate(([md, NP, DAY, NIGHT, PH]) => { window.__dbg.skipDraw = true;
      const R = v => typeof v === 'number' ? Math.round(v * 100) / 100 : v;
      const hash = a => { let h = 0; for (let i = 0; i < a.length; i++) h = (h * 31 + Math.round(a[i] * 10)) | 0; return a.length + ':' + h; };
      const ser = (v, d) => { if (v == null || typeof v !== 'object') return typeof v === 'function' ? 'fn' : R(v); if (ArrayBuffer.isView(v)) return 'TA' + hash(v); if (v instanceof Set) return 'Set' + JSON.stringify([...v].sort()); if (v instanceof Map) return 'Map' + v.size; if (d > 4) return '…'; if (Array.isArray(v)) return v.slice(0, 60).map(x => ser(x, d + 1)); const o = {}; for (const k of Object.keys(v).sort()) { if (k === 'mesh' || k === 'obj3' || k[0] === '_' && k !== '_kMk') continue; o[k] = ser(v[k], d + 1); } return o; };
      const SKIPW = new Set(['p', 'zs', 'ff', 'dirty', 'rng', 'navDirty', 'ver', 'tkv', 'obv', 'proj', 'seq', 'edges', 'stab', 'G', 'tt', 'D', 'nav', 'demo', 'tokT', 'sbT', 'wardens', 'evoTk', 'mgT', 'scanV', 'tur', 'traps', 'trapAt', 'trapCells', 'tcd', 'shareT', 'noise', 'wakeT', 'aiS', 'tkN', 'p2keep', 'saveName', 'rid', 'mine', 'gbp', 'gbN', 'lsN', 'offN', '_zlT', '_zl', 'svT']);
      const dig = () => { const o = { W: {}, p: [], zs: {} };
        for (const k of Object.keys(W)) { if (SKIPW.has(k)) continue; const v = W[k]; o.W[k] = JSON.stringify(ser(v, 0)); }
        for (const q of W.p) { const P = {}; for (const k of Object.keys(q)) { if (/^(inp|aimPt|anim|zv|_kMkE|_sx|_sy|_zkWarn|vx|vy|kbx|kby|ws|wsT|stepT|sel|net.*|aim|fireCD|shoveCD|gcd|emptyT|spool|stuckT|dropped|edgeWant|bump|blT|edgeK|edgeT|vaultT|runT|padCD|ccLat|cdW|rlBg|recoilT|hurtT|bumpT|engT|hitAt|reloadT|reloadW|jmp|kChg|evo|lsN)$/.test(k)) continue; P[k] = JSON.stringify(ser(q[k], 1)); } o.p.push(P); }
        const zs = W.zs.filter(z => z.hp > 0).map(z => z.k + '#' + z.id + '@' + z.x.toFixed(0) + ',' + z.y.toFixed(0) + ',' + z.L + ' hp' + Math.round(z.hp) + '/' + Math.round(z.max) + ' ev' + (z.ev || 0) + (z.evB ? 'b' + z.evB : '') + (z.mz ? ' mz' : '') + (z.sleep ? ' sl' : '') + (z.sq ? ' sq' + z.sq : '') + (z.kmin ? ' km' : '') + (z.g ? ' g' + z.g : '') + (z.hidden ? ' hid' : '') + (z.occ != null && z.occ >= 0 ? ' occ' : '') + (z.ctl != null ? ' ctl' + z.ctl : '') + (z.spd ? ' s' + z.spd.toFixed(1) : '')).sort();
        o.zs = zs; return o; };
      localStorage.clear(); SLOT = 0;
      const mode = md.replace(/\d$/, ''), kp = +(md.match(/\d$/) || [0])[0];
      if (mode === 'zk' || mode === 'duel') startSoloVs(mode, MODES[mode].map || 'town', kp, 3); else startGame(12345, NP > 1 ? ['甲', '乙'] : ['甲'], 'normal', 0, mode, MODES[mode].map);
      STATE.mode = 'play'; W.demo = false; STATE.paused = true; for (const q of W.p) q.ai = 1; W.p[0].uid = SET.uid; if (W.p[1]) W.p[1].uid = W.p[1].uid || 'u2';
      for (let k = 0; k < DAY * 60 && !W.over; k++) simStep(1 / 60);
      if (PH === 'night' && W.phase !== 'night' && mode !== 'duel') startNight();
      if (PH === 'night') for (let k = 0; k < NIGHT * 60 && !W.over; k++) simStep(1 / 60);
      for (const q of W.p) if (q.down || q.dead) { q.down = false; q.dead = false; q.hp = q.maxHp; }
      const A = dig(); const ok = saveGame(true); const S = loadSlot(SLOT); const size = JSON.stringify(S).length;
      const keepT = W.t;
      if (NP > 1 && mode !== 'zk' && mode !== 'duel') { window.netSendCtl = window.netSendCtl || (() => {}); const ns = netSendCtl; window.netSendCtl = () => {}; startGame(S.seed, ['甲', '乙'], S.diff, 0, S.mode, S.map); W.p[0].uid = SET.uid; W.p[1].uid = 'u2'; applySave(S, seatMap(S, [{ uid: SET.uid, name: '甲' }, { uid: 'u2', name: '乙' }])); window.netSendCtl = ns; }
      else continueGame(SLOT);
      STATE.paused = true; for (const q of W.p) q.ai = 1;
      const B = dig();
      const diffs = []; const cmp = (pa, a, b) => { if (a !== b) diffs.push(pa + ': ' + String(a).slice(0, 160) + '  →  ' + String(b).slice(0, 160)); };
      for (const k of new Set([...Object.keys(A.W), ...Object.keys(B.W)])) { if ((k === 'obj' || k === 'tasks' || k === 'res' || k === 'stats') && A.W[k] && B.W[k] && A.W[k] !== B.W[k]) { const a = JSON.parse(A.W[k]), bb = JSON.parse(B.W[k]); for (const j of new Set([...Object.keys(a), ...Object.keys(bb)])) cmp('W.' + k + '.' + j, JSON.stringify(a[j]), JSON.stringify(bb[j])); } else cmp('W.' + k, A.W[k], B.W[k]); }
      for (let i = 0; i < Math.max(A.p.length, B.p.length); i++) { const a = A.p[i] || {}, bb = B.p[i] || {}; for (const k of new Set([...Object.keys(a), ...Object.keys(bb)])) cmp('p' + i + '.' + k, a[k], bb[k]); }
      const za = A.zs.join('\n'), zb = B.zs.join('\n'); if (za !== zb) { const sa = new Set(A.zs), sb = new Set(B.zs); diffs.push('zs: ' + A.zs.length + ' → ' + B.zs.length + ' | lost: ' + A.zs.filter(x => !sb.has(x)).slice(0, 6).join(' ; ') + ' | new: ' + B.zs.filter(x => !sa.has(x)).slice(0, 6).join(' ; ')); }
      // and does it keep running? 20 s
      let err = ''; try { for (let k = 0; k < 20 * 60 && !W.over; k++) simStep(1 / 60); } catch (e) { err = e.message; }
      return { md, ok, size, t: keepT, ph: W.phase, diffs, err };
    }, [md, NP, DAY, NIGHT, PH]);
    console.log('=== ' + r.md + ' saved:' + r.ok + ' size ' + r.size + ' t ' + Math.round(r.t) + ' ' + r.ph + (r.err ? ' RUN ERR ' + r.err : '') + ' diffs ' + r.diffs.length);
    for (const d of r.diffs) console.log('  ' + d);
  }
  console.log('page errors', errs.slice(0, 5));
  await b.close();
})();
