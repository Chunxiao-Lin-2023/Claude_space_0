/* node test/common.js — 通用引擎修复（2026-12 审查 G1–G26）的回归检查，不开界面，直接调引擎。需要 test/serve.js out 8781
   G1 默认 about_ / G2 双人本 AI 不替侦探推理 / G5 推论台词说话人 / G7 重复回答取有信息的句子 / G8 谎话被戳穿后慌乱回避 /
   G9 第二轮追问 / G10 闲话一轮一次 / G12 默认出示反应 / G13 双人本搜证、介绍、不投票 / G15 复盘 unbroken / G16 AI 只出示已公开的 /
   G17 itemTitle / G18 echo / G19 误导对象 / G20 都不满足时回 dodge / G22 deck 保留 when / G26 非命案默认文案 */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.JBS_BASE || 'http://localhost:8781') + '/test.html');
  const R = await p.evaluate(() => {
    const A = __dbg.apply, SC = __dbg.SCRIPTS, out = [], ok = (c, m) => out.push((c ? '✓ ' : '✗ ') + m);
    const lite = Object.keys(SC).filter(s => s !== 'renchiren');
    /* 走到某阶段（侦探局，看完现场） */
    const to = (g, ph) => { const seats = g.seats; for (let n = 0; n < 12 && g.phase !== ph; n++) { if (g.phase === 'intro') seats.forEach((r, s) => A(g, { t: 'intro', i: 0 }, s)); if (g.phase === 'r1') Object.keys(SC[g.sid].clues).filter(c => SC[g.sid].clues[c].r === 1).forEach(c => A(g, { t: 'look', id: c }, 0)); seats.forEach((r, s) => A(g, { t: 'ready' }, s)); } return g; };
    /* G1 */
    let bad = [];
    for (const sid of lite) { const sc = SC[sid]; for (const r of sc.suspects) for (const t in sc.ans[r]) if (t.startsWith('about_')) sc.ans[r][t].forEach(e => { if (/不算熟/.test(e.say)) bad.push(sid + ':' + r + '.' + t); }); }
    ok(!bad.length, 'G1 没有“我和他不算熟”的默认 about_ ' + bad.slice(0, 3).join(' '));
    /* G7 */
    ok(firstSentence('行行行，我说。那晚我在仓库待到十点。') === '那晚我在仓库待到十点。', 'G7 跳过“行行行，我说。” → ' + firstSentence('行行行，我说。那晚我在仓库待到十点。'));
    ok(firstSentence('……好吧。你问这个干什么？九点我在厨房。') === '九点我在厨房。', 'G7 跳过“好吧”和反问 → ' + firstSentence('……好吧。你问这个干什么？九点我在厨房。'));
    ok(firstSentence('在家。一直在看电视，没出门。') === '在家。一直在看电视，没出门。', 'G7 太短时带上下一句');
    /* G17 */
    bad = [];
    for (const sid of Object.keys(SC)) { const sc = SC[sid]; for (const id in sc.facts) { const t = itemTitle(sc, id); const body = t.slice(1, -1); if (body.length > 26 || /—…$|“[^”]*$|「[^」]*…$/.test(body.replace(/…$/, '') + (body.endsWith('…') ? '…' : ''))) bad.push(sid + ':' + id + ' ' + t); } }
    ok(!bad.length, 'G17 证词标题 ≤24 字、不断在引号/破折号中间 ' + bad.slice(0, 3).join(' '));
    /* G20 */
    { const sc = SC.bingdu, r = sc.suspects.find(x => x !== sc.killer); const save = sc.ans[r].where; sc.ans[r].where = [{ when: () => false, kind: 'truth', say: 'X' }];
      const g = __dbg.newGame('bingdu', 'det', ['det'], 'std'); const a = pickAns(g, r, 'where'); sc.ans[r].where = save;
      ok(a && a.kind === 'evade' && sc.dodge[r].includes(a.say), 'G20 每条都不满足时回 dodge：' + (a && a.say)); }
    /* G12 + G16 + G18 */
    { const sid = 'bingdu', sc = SC[sid], g = to(__dbg.newGame(sid, 'det', ['det'], 'std'), 'd1');
      const r = sc.suspects[0], c1 = Object.keys(sc.clues).find(c => sc.clues[c].r === 1 && !(sc.show[r] || {})[c]);
      if (c1) { A(g, { t: 'show', to: r, id: c1 }, 0); const e = g.log.filter(x => x.k === 'ans' && x.who === r).pop(); ok(e && e.text.includes(sc.clues[c1].title), 'G12 没写反应的出示提到线索标题：' + (e && e.text)); }
      const own = Object.keys(sc.clues).find(c => sc.clues[c].owner === r && !(sc.show[r] || {})[c]);
      if (own) { g.pub.push(own); A(g, { t: 'show', to: r, id: own }, 0); const e = g.log.filter(x => x.k === 'ans' && x.who === r).pop(); ok(e && /我的/.test(e.text), 'G12 出示他自己的东西：' + (e && e.text)); }
      const priv = Object.keys(sc.clues).find(c => sc.clues[c].r === 2 && !g.pub.includes(c)); const n0 = g.log.length;
      showTo(g, sc.suspects[1], r, priv); ok(!g.pub.includes(priv) && g.log.length === n0, 'G16 AI 出示未公开线索：什么也不发生');
      const f = g.log.find(x => x.k === 'fact'); ok(!f || f.echo === true || g.log.some(x => x.k === 'fact' && x.echo), 'G18 台词带出的证词标 echo'); }
    /* G10 */
    { const g = to(__dbg.newGame('bingdu', 'det', ['det'], 'std'), 'd1'); for (let i = 0; i < 60; i++) { aiStep(g); g.log.push({ k: 'say', who: 'det', text: 'x', i: g.nid++ }); }
      ok(g.log.filter(e => e.k === 'idle' && e.ph === 'd1').length <= 1, 'G10 闲话一轮最多一次（' + g.log.filter(e => e.k === 'idle').length + '）'); }
    /* G5 */
    bad = [];
    for (const sid of lite) { const sc = SC[sid]; for (const it of sc.talk) if (/^L\d/.test(it.id)) { const txt = it.say + (it.reveal || []).map(x => sc.facts[x].text).join(''); [].concat(it.who).forEach(w => { if (w === sc.killer || txt.includes(sc.roles[w].name)) bad.push(sid + ':' + it.id + ':' + w); }); } }
    ok(!bad.length, 'G5 推论台词的说话人不是凶手、不是被点名的人 ' + bad.slice(0, 4).join(' '));
    /* G8 */
    { let hit = 0, tot = 0;
      for (const sid of lite) { const sc = SC[sid], K = sc.killer; sc.contra.forEach((c, i) => { if (c.who !== K) return;
        for (const t in sc.ans[K]) { const e = sc.ans[K][t].find(x => x.kind === 'lie' && (x.reveal || []).some(y => y === c.a || y === c.b)); if (!e) continue;
          const g = __dbg.newGame(sid, 'det', ['det'], 'std'); const a0 = pickAns(g, K, t); if (a0 !== e) continue; tot++; g.contraUsed[i] = 1; const a = pickAns(g, K, t); if (a.kind === 'evade' && a.busted) hit++; } }); }
      ok(tot && hit === tot, `G8 谎话被戳穿后再问换成慌乱回避 ${hit}/${tot}`); }
    /* G9：从头如实回答的人第二轮不再被追问 */
    { const sid = 'bingdu', sc = SC[sid], g = to(__dbg.newGame(sid, 'det', ['det'], 'std'), 'd1'); for (let i = 0; i < 30; i++) aiStep(g); to(g, 'd2'); for (let i = 0; i < 40; i++) aiStep(g);
      const dup = g.log.filter(e => e.k === 'ans' && e.ph === 'd2' && /^我刚才说过了|^我说了/.test(e.text)).length; ok(dup <= 1, 'G9 第二轮“我刚才说过了”条数 ' + dup); }
    /* G13 + G2 */
    for (const sid of lite.filter(s => SC[s].pair).slice(0, 3)) { const sc = SC[sid];
      const g = to(__dbg.newGame(sid, 'net', ['det', 'det2'], 'std'), 'r2'); const n2 = Object.keys(sc.clues).filter(c => sc.clues[c].r === 2).length;
      ok(Object.values(g.aiAp).every(v => !v) && g.ap.det === Math.min(6, Math.max(3, Math.ceil(n2 / 2) + 1)), `G13 ${sid} 双人：AI 不搜，每人 ${g.ap.det} 点（${n2} 条）`);
      ok(JSON.stringify(sc.intros.det) !== JSON.stringify(sc.intros.det2), `G13 ${sid} 甲乙自我介绍分开`);
      /* G2：两条矛盾都公开也不自动喊破；AI 的出示不逼破防 */
      for (const id of Object.keys(sc.clues)) if (!g.pub.includes(id)) g.pub.push(id);
      for (const id of Object.keys(sc.facts)) if (id[0] !== 'd' && !g.pub.includes(id)) g.pub.push(id);
      contraCheck(g); ok(!Object.keys(g.contraUsed).length, `G2 ${sid} 标准难度矛盾不自动喊破`);
      to(g, 'd2'); for (let i = 0; i < 40; i++) aiStep(g);
      ok(!g.log.some(e => e.ph === 'd2' && e.broke) && !g.log.some(e => e.k === 'contra'), `G2 ${sid} AI 不替侦探逼破防/喊矛盾`);
      to(g, 'reveal'); ok(!Object.keys(g.votes).some(r => sc.suspects.includes(r)), `G13 ${sid} 最终没有 AI 投票`);
      ok(sc.rules.some(x => /搭档/.test(x)), `G13 ${sid} 默认玩法说明是双人版`); }
    /* G15 */
    { const sid = 'bingdu', sc = SC[sid], g = to(__dbg.newGame(sid, 'det', ['det'], 'std'), 'answer'); A(g, { t: 'answers', v: sc.questions.map(q => q.a) }, 0);
      const wrong = g.missed.unbroken.filter(r => !(sc.ans[r].where || []).some(e => e.when && e.kind !== 'evade' && e.kind !== 'lie'));
      ok(!wrong.length, 'G15 一开始就说实话的人不列进 unbroken ' + wrong.join(',')); }
    /* G19：默认误导对象来自剧本（frame/push/sus），不是座位轮转 */
    { bad = []; for (const sid of lite) { const sc = SC[sid]; const K = sc.killer, F = sc.talk.find(t => t.diff === 'frame' && t.push), m = sc.intros[K].find(x => x.style === 'mislead');
        if (F && m && m.push && !(Object.keys(F.push)[0] in m.push)) bad.push(sid); } ok(!bad.length, 'G19 凶手的误导对象 = 嫁祸对象 ' + bad.join(',')); }
    /* G19 finals：标准难度没有嫁祸，凶手最终陈述不出现“我还是那句话” */
    { const sid = lite.find(s => SC[s].talk.some(t => t.diff === 'frame')); const sc = SC[sid], K = sc.killer, g = to(__dbg.newGame(sid, 'sus', [K], 'std'), 'final');
      ok(!__dbg.deckFor(g, K, 'final').some(e => /还是那句话/.test(e.say)), 'G19 ' + sid + ' 标准难度凶手没有“我还是那句话”'); }
    /* G22 */
    { let n = 0, w = 0; for (const sid of lite) { const sc = SC[sid]; for (const t in sc.deck[sc.killer]) sc.deck[sc.killer][t].forEach(e => { if (e.fromAns) { n++; if (e.when) w++; } }); }
      ok(w > 0, `G22 deck 保留 when（凶手从 ans 复制的 ${n} 条里 ${w} 条带条件）`);
      let c2 = 0; for (const sid of lite) { const sc = SC[sid]; for (const r in sc.deck) for (const t in sc.deck[r]) sc.deck[r][t].forEach(e => { if (e.confess === 2) c2++; }); } ok(c2 > 0, `G22 自动 deck 标了 ${c2} 条支线失败`); }
    return out;
  });
  console.log(R.join('\n')); console.log('errors', errs);
  await b.close(); if (errs.length || R.some(x => x.startsWith('✗'))) process.exit(1);
})();
