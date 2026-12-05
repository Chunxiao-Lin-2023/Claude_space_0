/* node test/ai_all.js [sid ...] — 每本剧本开 Claude（假 API，不花钱）走一遍：AI 台词被改写、凶手说“认罪”的改写被拦、
   自由提问能归到话题、整局走到真相不报错。需要 serve.js out 8781 */
const { chromium } = require('playwright');
const want = process.argv.slice(2);
let MODE = 'ok';
const mock = async route => {
  const req = JSON.parse(route.request().postData() || '{}'), tool = req.tool_choice && req.tool_choice.name, user = (req.messages && req.messages[0].content) || '';
  let input;
  if (tool === 'say') { const orig = (user.match(/原句：([\s\S]*)$/) || [])[1] || ''; input = { line: MODE === 'confess' ? '人是我杀的，是我下的手。' : '（换个说法）' + orig.slice(0, 60) }; }
  else if (tool === 'route') input = { act: 'ask', to: 'none', topic: 'where', item: 'none' };
  else if (tool === 'judge') input = { index: 0, kind: 'truth', contradicts: false };
  else input = { text: '通了' };
  route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ content: [{ type: 'tool_use', name: tool, input }], usage: { input_tokens: 500, output_tokens: 40 } }) });
};
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1100, height: 780 } }); await ctx.route(/api\.anthropic\.com/, mock);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.JBS_BASE || 'http://localhost:8781') + '/test.html'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('jbs-tut', '3'); localStorage.setItem('hub.ai', JSON.stringify({ key: 'sk-ant-test-0000', on: true, tier: 'bal' })); }); await p.reload();
  const sids = want.length ? want : await p.evaluate(() => SC_ORDER.filter(x => x !== 'renchiren'));
  const idle = () => p.waitForFunction(() => !AIJ.busy && !__dbg.G.log.some(e => e.v === 'p') && !(__dbg.G.freeQ || []).length, null, { timeout: 40000 });
  const bad = [];
  for (const sid of sids) {
    MODE = 'ok';
    await p.evaluate(sid => { __dbg.U.setup = { sid, mode: 'det', role: null, diff: 'std' }; UI.start(); TK.hide(); OPT.typing = false; }, sid);
    const step = () => p.evaluate(() => { const g = __dbg.G, sc = SCRIPTS[g.sid]; if (g.phase === 'intro' && !g.introStyle.det) act({ t: 'intro', i: 0 });
      if (g.phase === 'r1') Object.keys(sc.clues).filter(c => sc.clues[c].r === 1).forEach(c => act({ t: 'look', id: c }));
      if (g.phase === 'r2') Object.keys(sc.clues).filter(c => sc.clues[c].r === 2).slice(0, 8).forEach(c => act({ t: 'search', id: c }));
      if (g.phase === 'answer') act({ t: 'answers', v: sc.questions.map(q => q.a) }); else act({ t: 'ready' }); });
    for (let k = 0; k < 4 && await p.evaluate(() => __dbg.G.phase) !== 'd1'; k++) { await step(); await idle(); }
    for (let i = 0; i < 4; i++) { await p.evaluate(() => act({ t: 'listen' })); await idle(); }
    const killer = await p.evaluate(() => SCRIPTS[__dbg.G.sid].killer);
    await p.evaluate(k => act({ t: 'ask', to: k, topic: 'where' }), killer); await idle();
    MODE = 'confess'; await p.evaluate(k => act({ t: 'ask', to: k, topic: 'victim' }), killer); await idle(); MODE = 'ok';
    const conf = await p.evaluate(k => { const e = __dbg.G.log.filter(x => x.k === 'ans' && x.who === k).pop(); return e ? e.v + '|' + e.text.slice(0, 20) : 'none'; }, killer);
    const target = await p.evaluate(() => SCRIPTS[__dbg.G.sid].suspects[0]);
    await p.evaluate(t => { __dbg.U.target = t; render(); }, target); await p.fill('#freeq', '你那晚到底在哪？'); await p.click('.freebar button'); await idle();
    const free = await p.evaluate(() => { const L = __dbg.G.log, a = L.filter(e => e.k === 'ask' && e.own).pop(); return a ? a.to + ':' + a.topic : 'none'; });
    for (let k = 0; k < 10 && await p.evaluate(() => __dbg.G.phase) !== 'reveal'; k++) { await step(); await idle(); }
    const r = await p.evaluate(() => ({ ph: __dbg.G.phase, voiced: __dbg.G.log.filter(e => e.v === 'a').length, fb: __dbg.G.log.filter(e => e.v === 'f').length }));
    const line = `${sid.padEnd(9)} 到 ${r.ph} · Claude 台词 ${r.voiced} 条 · 退回脚本 ${r.fb} 条 · 凶手“认罪”改写：${conf} · 自由提问 → ${free}`;
    console.log(line);
    if (r.ph !== 'reveal' || r.voiced < 3 || conf.startsWith('a|人是我') || free === 'none') bad.push(line);
  }
  console.log(bad.length ? 'BAD\n' + bad.join('\n') : 'ALL OK'); console.log('errors', errs.slice(0, 8)); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
