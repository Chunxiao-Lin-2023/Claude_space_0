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
    for (const sid of Object.keys(SC)) { const sc = SC[sid]; for (const id in sc.facts) { if (sc.facts[id].title) continue; /* 剧本手写的 title 不归自动截断管 */ const t = itemTitle(sc, id); const body = t.slice(1, -1); if (body.length > 26 || /—…$|“[^”]*$|「[^」]*…$/.test(body.replace(/…$/, '') + (body.endsWith('…') ? '…' : ''))) bad.push(sid + ':' + id + ' ' + t); } }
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
      ok(Object.values(g.aiAp).every(v => !v) && g.ap.det === Math.min(6, Math.max(3, Math.floor((n2 - 1) / 2))), `G13 ${sid} 双人：AI 不搜，每人 ${g.ap.det} 点（${n2} 条）`);
      { const g1 = to(__dbg.newGame(sid, 'det', ['det'], 'std'), 'r2'); ok(g1.ap.det === Math.min(9, Math.max(4, n2 - 2)) && g1.log.some(e => e.k === 'sys' && /你有 \d+ 点行动点/.test(e.text)) && !g1.log.some(e => /你每人/.test(e.text)), `E3-18 ${sid} 单人玩双人本 ${g1.ap.det} 点，提示不写“每人”`); }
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

    /* ===== 第二轮引擎修复（E3）：用一本最小的合成剧本逐条验 ===== */
    { const sc = defineScript({ id: 'e3t', title: 'T', victim: '甲某', victimId: 'vic', killer: 'k', suspects: ['k', 'a', 'b'],
        roles: { k: { name: '孔大', seal: '孔', selfName: '老夫', dodge: ['老夫一直在房里。', '这个嘛……'] }, a: { name: '安二', seal: '安', protects: ['b'], dodge: ['我不清楚。'] }, b: { name: '白三', seal: '白', sex: 'f' } },
        clues: { c1: { r: 1, title: '刀', text: '一把刀', sus: { k: 1 } }, c2: { r: 2, owner: 'b', title: '信', text: '信', sus: { b: 2 } }, c3: { r: 2, owner: 'k', title: '鞋', text: '鞋', sus: { k: 2 } } },
        facts: { f_k_lie: { who: 'k', t: '21:00', text: '孔大：21:00 我在房里' }, f_k_lie2: { who: 'k', text: '孔大：出过门但没杀人' }, f_a_saw: { who: 'a', text: '安二：看见孔大出门' }, f_b_tell: { who: 'b', text: '白三：我在厨房' }, f_b_more: { who: 'b', text: '白三：我看见了刀' },
          d_mid: { who: 'deduce', text: '推论：中间', sus: { k: 1 } }, d_fin: { who: 'deduce', text: '推论：最终', sus: { k: 3 } }, d_bclear: { who: 'deduce', text: '推论：白三清白', sus: { b: -2 } } },
        topicWords: { victim: /欠钱/ },
        ans: { k: { where: [{ kind: 'lie', say: '老夫在房里。', reveal: ['f_k_lie'] }], saw: [{ when: P => P.has('c3'), kind: 'lie', say: '好吧老夫出过门，但没杀人。', reveal: ['f_k_lie', 'f_k_lie2'] }, { kind: 'lie', say: '老夫没出门。', reveal: ['f_k_lie'] }] },
          a: { saw: [{ kind: 'truth', say: '我看见孔大出门。', reveal: ['f_a_saw'] }] },
          b: { where: [{ when: P => P.brk('b', 'where'), kind: 'truth', say: '我在厨房，看见了刀。', reveal: ['f_b_tell', 'f_b_more'] }, { kind: 'evade', say: '不想说。' }] } },
        about: { 'k:a': '安二是个老实人。', 'k:b': { say: '白三？老夫没见过。', kind: 'lie' } },
        show: { b: { c2: [{ when: P => P.has('d_mid'), say: '……好吧。', brk: ['where'] }, { say: '这信不是我的。' }] }, a: { c1: { say: '刀？', brk: ['saw'] } } },
        showTopic: { a: { c2: 'saw' } },
        contra: [{ a: 'f_k_lie', b: 'f_a_saw', who: 'k', add: 2, by: ['a'], say: { a: '我看见你出门了。', _: '安二看见你出门了。' } }],
        links: [{ a: 'c1', b: 'f_a_saw', reveal: ['d_mid'] }, { a: 'd_mid', b: 'c3', reveal: ['d_fin'], say: false }, { a: 'c2', b: 'f_b_tell', reveal: ['d_bclear'] }],
        talk: [{ id: 'p1', r: 2, who: ['a'], when: P => P.has('c3'), say: '是孔大！', reveal: ['d_fin'] }],
        rebut: [{ cut: 'd_mid', say: '胡说。', counter: '你别狡辩了。', when: P => P.round === 2 }],
        frame: { say: '我看见白三拿了刀。', push: { b: 2 }, when: P => P.has('c1') },
        timeline: [], questions: [], secrets: [] });
      const ix = id => sc.talk.findIndex(t => t.id === id), firstS = sc.talk.findIndex(t => /^S_/.test(t.id));
      ok(Object.keys(sc.topicWords)[0] === 'saw' && sc.topicWords.victim.test('你欠钱吗') && sc.topicWords.victim.test('死者'), 'E3-1 topicWords：剧本写的 victim 和通用的合并，saw 排第一 ' + Object.keys(sc.topicWords).join(','));
      ok(!sc.idle.k.some(x => sc.dodge.k.includes(x)), 'E3-2 没写 idle 不拿 dodge 当闲话：' + sc.idle.k[0]);
      ok(sc.ans.k.victim[0].say === '这个嘛……' && !/不清楚/.test(sc.ans.a.where[0].say), 'E3-2 缺省回避只用不含事实的句子：' + sc.ans.k.victim[0].say + ' / ' + sc.ans.a.where[0].say);
      ok(ix('L0') >= 0 && ix('L0') < ix('p1'), `E3-3 手写最终指认 p1 排在中间推论 L0 之后（${ix('L0')} < ${ix('p1')}）`);
      ok(ix('R0') < firstS && ix('F') < firstS && ix('R0c') < firstS, 'E3-3 反驳/回击/嫁祸排在出示 S_* 前面');
      ok(sc.talk[ix('F')].when && sc.deck.k.rebut[0].tip && sc.deck.k.rebut[0].when, 'E3-4 F 带 frame.when；deck 里的反驳带 tip 和 when');
      ok(sc.ans.k.about_a[0].kind === 'truth' && sc.ans.k.about_b[0].kind === 'lie', 'E3-5 凶手的 about 默认 truth，{kind:"lie"} 才是谎话');
      ok(sc.intros.k[0].say.startsWith('老夫孔大') && sc.finals.k[0].say.startsWith('老夫'), 'E3-16 selfName：' + sc.intros.k[0].say);
      ok(sc.confess.test('那一刀是我捅的') && sc.confess.test('是老夫勒死了他') && !sc.confess.test('我推断是他') && !sc.confess.test('人不是我杀的'), 'E3-17 默认认罪正则认“捅/勒”，不误伤“推断”“不是我杀的”');
      const a1 = sc.talk.find(t => t.id === 'a1_where_b'); ok(a1.who[a1.who.length - 1] === 'a' && a1.prot === 'b', 'E3-6 互问里护人者排最后并标 prot');
      { const g = to(__dbg.newGame('e3t', 'det', ['det'], 'std'), 'd1');
        ok(!talkWho(g, { who: ['a'], prot: 'b' }) && talkWho(g, { who: ['a'], prot: 'k' }) === 'a', 'E3-6 还护着时不让他去问被护的人'); g.contraAdd.b = 20;
        ok(aiVote(g, 'a') !== 'b', 'E3-6 aiVote：护着白三的安二不投她'); g.brk.a.where = 1; ok(aiVote(g, 'a') === 'b', 'E3-6 护人者本人 where 破防后 protects 失效'); delete g.brk.a.where; g.contraAdd.b = 0;
        g.brk.b.where = 1; ok(!a1.when(mkP(g)), 'E3-7 已破防的人不再被 a1_ 互问'); delete g.brk.b.where;
        ok(showEnt(g, 'b', 'c2') && showEnt(g, 'b', 'c2').say === '这信不是我的。', 'E3-9 show 数组：条件不满足取下一条'); g.pub.push('d_mid'); ok(showEnt(g, 'b', 'c2').say === '……好吧。', 'E3-9 show 数组：取第一条 when 成立的');
        ok(showTopicOf(sc, 'a', 'c2') === 'saw' && showTopicOf(sc, 'b', 'c2') === 'where', 'E3-12 showTopic 按人');
        g.pub.push('c2'); const S = sc.talk.find(t => t.id === 'S_b_c2'); const w0 = S.when(mkP(g)); g.pub.push('f_b_tell', 'f_b_more'); ok(w0 && !S.when(mkP(g)), 'E3-13 实话已经说完的人不再自动出示');
        const vr0 = voteReasons(g, 'b').includes('c2'); g.pub.push('d_bclear'); ok(vr0 && !voteReasons(g, 'b').includes('c2'), 'E3-19 被推论抵消的证据不当投票理由');
        const dk = __dbg.deckFor(g, 'b', 'where'); ok(dk[0].kind === 'evade' && dk[dk.length - 1].wait, 'E3-14 deck：条件没满足的排后面并标出 ' + dk.map(e => e.kind + (e.wait ? '*' : '')).join(','));
        const n0 = g.log.length; showTo(g, 'det', 'b', 'c1'); const e = g.log.slice(n0).find(x => x.k === 'ans'); ok(e && !/不清楚/.test(e.text) && e.text.includes('刀'), 'E3-15 缺省出示反应不说“不清楚”：' + (e && e.text));
        g.contraUsed[0] = 1;
        ok(mkP(g).busted('f_k_lie') && !mkP(g).busted('f_k_lie2'), 'E3-10 P.busted');
        ok(lieBusted(g, sc, 'k', sc.ans.k.saw[1], sc.ans.k.saw) && !lieBusted(g, sc, 'k', sc.ans.k.saw[0], sc.ans.k.saw), 'E3-11 分层坦白：高一层重新 reveal 低一层不算戳穿'); }
      { const g = to(__dbg.newGame('e3t', 'sus', ['a'], 'std'), 'd1'); g.pub.push('f_k_lie', 'f_a_saw'); contraCheck(g); const c = g.log.find(x => x.k === 'contra');
        ok(c && c.who !== 'a' && c.text === '安二看见你出门了。', 'E3-8 contra 的 by 全是真人时换在场的无辜 AI、按说话人取台词：' + (c && c.who + ' ' + c.text)); }
      delete SC.e3t; }
    { const y = SC.yexi; ok(Object.keys(y.topicWords).join(',') === 'saw,side,where,victim', 'E3-1 yexi 话题优先级 ' + Object.keys(y.topicWords).join(','));
      const bd = SC.bingdu; ok(bd.deck[bd.killer].saw[0].tip !== '嫁祸', 'E3-4 嫁祸句不再总在 saw 第一个'); }
    return out;
  });
  console.log(R.join('\n')); console.log('errors', errs);
  await b.close(); if (errs.length || R.some(x => x.startsWith('✗'))) process.exit(1);
})();
