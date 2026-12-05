/* node test/talk.js [sid ...] — 对话层（质疑 / 指认 / 问看法 / 回应推理发言 / AI 互相追问）。需要 serve.js out 8781
   A. 每本剧本（引擎层，不开 Claude）：
      · 走到第二轮讨论，把能公开的都公开；然后对每个 AI 嫌疑人：问看法、指认、拿他的每句话和每条证据对质
      · 检查：主线不变——不会因此出现新的推论（d_*），也不会让任何人破防；新公开的只能是“被问到 where/出示”本来就会公开的证词
      · 剧本里的矛盾都能被玩家对质出来（contraUsed 置位，并有回应）。“命中 x/y”的 y 只算当时具备条件的（两半都已公开、谎话已说出口），
        其余另列“未具备条件 N 条”——它们要先问剧本自带话题、先有推论等，这条固定流程走不到，不算失败
      · 拼出来的台词里没有“…………”（前缀“……”和以“……”开头的台词叠在一起）
      · AI 剧本台词说完后会互相追问；所有新台词里没有 undefined / null / NaN
   B. 浏览器里打字（假 API）：“你说…可是…”“凶手就是你”“你觉得谁可疑”和一段推理发言，分别被归到对质 / 指认 / 看法 / 回应 */
const { chromium } = require('playwright');
const want = process.argv.slice(2);
const routeFor = said => /凶手就是你|就是你吧/.test(said) ? { act: 'accuse', to: 'wang', topic: 'none', item: 'none' }
  : /觉得谁/.test(said) ? { act: 'opinion', to: 'li', topic: 'none', item: 'none' }
  : /你说.*可是/.test(said) ? { act: 'confront', to: 'wang', topic: 'none', item: 'none', stmt: 'none' }
  : { act: 'say', to: 'none', topic: 'none', item: 'none', about: 'zhang' };
const mock = async route => {
  const req = JSON.parse(route.request().postData() || '{}'), tool = req.tool_choice && req.tool_choice.name, user = (req.messages && req.messages[0].content) || '';
  let input;
  if (tool === 'route') { const said = (user.match(/【玩家打的话】([^\n]*)/) || [])[1] || ''; input = routeFor(said); }
  else if (tool === 'judge') input = { index: 0, kind: 'truth', contradicts: false };
  else { const orig = (user.match(/原句：([\s\S]*)$/) || [])[1]; input = { line: orig ? orig.trim() : '这事你去问别人吧。' }; }
  route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ content: [{ type: 'tool_use', name: tool, input }], usage: { input_tokens: 500, output_tokens: 40 } }) });
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.JBS_BASE || 'http://localhost:8781') + '/test.html');
  const out = await p.evaluate(want => {
    const A = __dbg.apply, res = []; OPT.autoAI = false; /* 只看对话层自己的效果，不让 AI 顺带说剧本台词 */
    for (const sid of want.length ? want : Object.keys(__dbg.SCRIPTS)) {
      const SC = __dbg.SCRIPTS[sid], bad = [];
      const g = __dbg.newGame(sid, 'det', ['det'], 'std'); g.seed = 99;
      A(g, { t: 'ready' }, 0); A(g, { t: 'intro', i: 0 }, 0); A(g, { t: 'ready' }, 0);
      Object.keys(SC.clues).filter(c => SC.clues[c].r === 1).forEach(c => A(g, { t: 'look', id: c }, 0)); A(g, { t: 'ready' }, 0);
      for (let i = 0; i < 6; i++) A(g, { t: 'listen' }, 0);
      A(g, { t: 'ready' }, 0);
      Object.keys(SC.clues).filter(c => SC.clues[c].r === 2).forEach(c => { g.ap.det = 9; A(g, { t: 'search', id: c }, 0); });
      [...g.own.det].forEach(id => A(g, { t: 'publish', id }, 0));
      A(g, { t: 'ready' }, 0);
      if (g.phase !== 'd2') { res.push(sid + ' 没走到第二轮讨论：' + g.phase); continue; }
      /* 先让所有人把 where/saw/victim 说一遍（玩家本来就能问到的），之后再比较 */
      for (const r of SC.suspects) for (const t of ['where', 'saw', 'victim']) A(g, { t: 'ask', to: r, topic: t }, 0);
      const pub0 = new Set(g.pub), brk0 = JSON.stringify(g.brk), logN = g.log.length;
      /* 允许新公开的：某人某话题的回答本来就会公开的证词、出示本来就会公开的东西 */
      const okNew = new Set(); for (const r of SC.suspects) { for (const t in SC.ans[r] || {}) SC.ans[r][t].forEach(x => (x.reveal || []).forEach(id => okNew.add(id))); for (const id in SC.show[r] || {}) ((SC.show[r][id] || {}).reveal || []).forEach(x => okNew.add(x)); }
      let nCf = 0, nHit = 0;
      /* 每个动作单独检查；对质用的证据本来就能戳到这个人（剧本里有出示反应）时，效果等于出示，不算 */
      const strict = (act, isShow) => { const p0 = new Set(g.pub), b0 = JSON.stringify(g.brk); A(g, act, 0); if (isShow) return;
        const nw = g.pub.filter(x => !p0.has(x)); if (nw.some(x => /^d_/.test(x))) bad.push(act.t + ' 公开了推论 ' + nw.join(',')); if (nw.some(x => !okNew.has(x))) bad.push(act.t + ' 公开了不该公开的 ' + nw.join(','));
        if (JSON.stringify(g.brk) !== b0) bad.push(act.t + ' 让人破防了'); };
      for (const r of SC.suspects) {
        strict({ t: 'opinion', to: r }); strict({ t: 'accuse', to: r });
        const st = stmtsOf(g, r), items = g.pub.filter(x => !st.includes(x)).slice(0, 12);
        for (const a of st) for (const it of items) { const ent = (SC.show[r] || {})[it]; strict({ t: 'confront', to: r, a, b: it }, !!ent); nCf++; }
      }
      /* 剧本里的矛盾能对质出来。口径：只算“具备条件”的——两半都已公开、谎话已经说出口（是他已公开的话）。
         这条固定流程里没走到的（谎话要先问剧本自带话题、要先有推论、证据早公开让他直接走了改口档……）记作“未具备条件”，不算失败 */
      let nReady = 0, nNot = 0;
      SC.contra.forEach((c, i) => { const st = stmtsOf(g, c.who); const a = st.includes(c.a) ? c.a : st.includes(c.b) ? c.b : null; if (a && g.pub.includes(a === c.a ? c.b : c.a)) { nReady++; g.contraUsed[i] = 0; const n0 = g.log.length; A(g, { t: 'confront', to: c.who, a, b: a === c.a ? c.b : c.a }, 0); if (g.contraUsed[i]) nHit++; else bad.push('矛盾 ' + i + ' 没命中'); if (g.log.length - n0 < 2) bad.push('矛盾 ' + i + ' 没人回应'); if (/…{3}/.test(g.log.slice(n0).map(e => e.text).join(''))) bad.push('矛盾 ' + i + ' 回应里叠了“…………”'); } else nNot++; });
      /* 未具备条件的：直接把两半放进公开列表再对质一次，只验证“对质机制”本身（不验证能不能自然走到），之后还原 */
      let nForce = 0, nForceHit = 0;
      SC.contra.forEach((c, i) => { const st = stmtsOf(g, c.who); if ((st.includes(c.a) || st.includes(c.b)) && g.pub.includes(c.a) && g.pub.includes(c.b)) return;
        const mine = id => SC.facts[id] && id[0] !== 'd' && SC.facts[id].text.startsWith(SC.roles[c.who].name + '：'); const a = mine(c.a) ? c.a : mine(c.b) ? c.b : null; if (!a) return;
        const pub0 = g.pub.slice(), cu = g.contraUsed[i], ca = Object.assign({}, g.contraAdd); [c.a, c.b].forEach(x => { if (!g.pub.includes(x)) g.pub.push(x); });
        nForce++; g.contraUsed[i] = 0; const n0 = g.log.length; A(g, { t: 'confront', to: c.who, a, b: a === c.a ? c.b : c.a }, 0);
        if (g.contraUsed[i]) nForceHit++; else bad.push('矛盾 ' + i + '（强制）没命中');
        const resp = g.log.slice(n0).filter(e => e.who === c.who); if (!resp.length) bad.push('矛盾 ' + i + '（强制）没人回应'); else if (/…{3}/.test(resp.map(e => e.text).join(''))) bad.push('矛盾 ' + i + '（强制）叠了“…………”');
        g.pub = pub0; g.contraUsed[i] = cu; g.contraAdd = ca; });
      strict({ t: 'free', q: '我觉得这件事没那么简单，大家再想想。', kind: 'truth', react: 1, about: SC.suspects[0] });
      const lines = g.log.slice(logN); const junk = lines.filter(e => /undefined|null|NaN|\[object/.test(e.text || ''));
      if (junk.length) bad.push('台词里有 undefined：' + junk[0].text);
      const dots = lines.filter(e => e.dyn && /…{3}/.test(e.text || '')); if (dots.length) bad.push('台词里叠了“…………”：' + dots[0].text);
      /* AI 互相追问：清掉追问记录后听几次 */
      g.press = {}; let pressN = 0; for (let i = 0; i < 30; i++) { const n0 = g.log.length; A(g, { t: 'listen' }, 0); pressN += g.log.slice(n0).filter(e => e.k === 'ask' && e.dyn).length; }
      /* 入局：被指认、被问看法的真人收到问题 */
      const h = __dbg.newGame(sid, 'sus', [SC.suspects.find(r => r !== SC.killer)], 'std'); h.phase = 'd2';
      A(h, { t: 'listen' }, 0); const hr = h.seats[0]; let gotPrompt = false; for (const r of SC.suspects) if (r !== hr) { tkAccuse(h, r, hr); gotPrompt = h.prompts.some(x => x.to === hr); break; }
      if (!gotPrompt) bad.push('真人被指认没收到问题');
      const sample = lines.filter(e => e.dyn).slice(0, 3).map(e => SC.roles[e.who].name + '：' + e.text.slice(0, 40));
      res.push(`${SC.title.padEnd(8)} 对质 ${nCf} 次 · 剧本矛盾命中 ${nHit}/${nReady}${nNot ? '（未具备条件 ' + nNot + ' 条，强制具备后命中 ' + nForceHit + '/' + nForce + (nNot > nForce ? '，另 ' + (nNot - nForce) + ' 条两半都不是他亲口的话，只能自动发现' : '') + '）' : ''} · 新台词 ${lines.length} · AI 互相追问 ${pressN} 次 ${bad.length ? '✗ ' + bad.join('；') : '✓'}` + '\n    ' + sample.join('\n    '));
    }
    return res;
  }, want);
  console.log(out.join('\n'));
  /* B. 打字归类（假 API） */
  const ctx = await b.newContext({ viewport: { width: 1100, height: 780 } }); await ctx.route(/api\.anthropic\.com/, mock);
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push('B: ' + e.message));
  await q.goto((process.env.JBS_BASE || 'http://localhost:8781') + '/test.html');
  await q.evaluate(() => { localStorage.clear(); localStorage.setItem('jbs-tut', '3'); localStorage.setItem('hub.ai', JSON.stringify({ key: 'sk-ant-test-0000', on: true, tier: 'bal' })); });
  await q.reload();
  const r = await q.evaluate(async () => {
    __dbg.U.setup = { sid: 'renchiren', mode: 'det', role: null, diff: 'std' }; UI.start(); TK.hide();
    const g = __dbg.G, A = x => act(x), sc = SCRIPTS.renchiren;
    A({ t: 'ready' }); A({ t: 'intro', i: 0 }); A({ t: 'ready' }); Object.keys(sc.clues).filter(c => sc.clues[c].r === 1).forEach(c => A({ t: 'look', id: c })); A({ t: 'ready' });
    for (const t of ['where', 'saw']) A({ t: 'ask', to: 'wang', topic: t });
    const wait = async () => { for (let i = 0; i < 60 && (__dbg.G.freeQ && __dbg.G.freeQ.length || __dbg.G.freeCur || AIJ.busy); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 200)); };
    const out = {};
    const said = async (text, to) => { const n0 = __dbg.G.log.length; __dbg.U.target = to || null; act({ t: 'freeText', text, to: to || null }); aiAfter(); await wait(); return __dbg.G.log.slice(n0).map(e => e.k + (e.cf ? '[对质]' : '') + (e.acc ? '[指认]' : '') + (e.dyn ? '[动态]' : '') + ':' + (e.who || '') + (e.to ? '→' + e.to : '')).join(' '); };
    out.confront = await said('王村长，你说你一晚上都在家，可是手电筒上的泥怎么解释？', 'wang');
    out.accuse = await said('王村长，凶手就是你吧！', 'wang');
    out.opinion = await said('李警察，你觉得谁最可疑？', 'li');
    out.say = await said('我觉得张村民那晚的说法有很多地方说不通。');
    return out;
  });
  for (const k in r) console.log('B ' + k.padEnd(9) + r[k]);
  const okB = /\[对质\]|ask:det→wang/.test(r.confront) && /\[指认\]/.test(r.accuse) && /ans\[动态\]:li/.test(r.opinion) && /\[动态\]/.test(r.say);
  console.log(okB ? 'B OK' : 'B FAIL'); console.log('errors', errs);
  await b.close(); process.exit(errs.length || !okB || out.some(x => x.includes('✗')) ? 1 : 0);
})();
