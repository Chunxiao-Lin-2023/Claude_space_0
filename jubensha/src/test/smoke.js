/* 每本剧本都在真页面里从头走到真相：每个阶段渲染一遍、打开主要弹窗、找 undefined/NaN/{name}、记录页面报错
   node test/smoke.js [sid ...] [--phone]   （需要 test/serve.js out 8781） */
const { chromium } = require('playwright');
const args = process.argv.slice(2), phone = args.includes('--phone'), want = args.filter(a => !a.startsWith('--'));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.JBS_BASE || 'http://localhost:8781') + '/test.html'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('jbs-tut', '3'); }); await p.reload();
  const sids = want.length ? want : await p.evaluate(() => SC_ORDER.slice());
  const bad = [], lines = [];
  const scan = async tag => { const t = await p.evaluate(() => document.body.innerText); const m = t.match(/.{0,16}(undefined|NaN|\{name\}|\[object|(?<![a-zA-Z])null(?![a-zA-Z])).{0,16}/g); if (m) bad.push(tag + ': ' + m.slice(0, 2).join(' ‖ ')); };
  for (const sid of sids) {
    const pair = await p.evaluate(sid => !!SCRIPTS[sid].pair, sid);
    for (const [mode, roleOf] of (pair ? [['det', () => null]] : [['det', () => null], ['sus', sc => sc.killer], ['sus', sc => sc.suspects.find(r => r !== sc.killer)]])) {
      const role = await p.evaluate(([sid, f]) => (new Function('sc', 'return (' + f + ')(sc)'))(SCRIPTS[sid]), [sid, roleOf.toString()]);
      await p.evaluate(([sid, m, r]) => { __dbg.U.setup = { sid, mode: m, role: r, diff: 'std' }; UI.start(); TK.hide(); OPT.typing = false; }, [sid, mode, role]);
      const tag = sid + '/' + (role || 'det');
      for (let k = 0; k < 16; k++) {
        const ph = await p.evaluate(() => __dbg.G.phase); await p.evaluate(() => UI.close()); await scan(tag + '@' + ph);
        if (ph === 'd1' || ph === 'd2') for (const m of ['clues', 'tl', 'link', 'book', 'notes']) { await p.evaluate(m => { UI.close(); UI.modal(m); }, m); await scan(tag + '@' + ph + ':' + m); await p.evaluate(() => UI.close()); }
        /* 非命案本（noMurder）：界面自己的文案（结局卡、时间线板、玩法说明）不许出现“凶手/真凶” */
        if (await p.evaluate(sid => !!SCRIPTS[sid].noMurder, sid)) {
          const t = await p.evaluate(ph => { const parts = []; if (ph === 'reveal') parts.push((document.querySelector('.main .card') || {}).innerText || '');
            if (ph === 'd1' || ph === 'd2') for (const m of ['tl', 'rules']) { UI.close(); UI.modal(m); parts.push((document.querySelector('.db') || document.body).innerText); UI.close(); }
            return parts.join('\n'); }, ph);
          const m = t.match(/.{0,12}(凶手|真凶|真　凶).{0,12}/); if (m) bad.push(tag + '@' + ph + ': 非命案本出现“' + m[1] + '”：' + m[0]);
        }
        if (ph === 'reveal') break;
        await p.evaluate(() => { const g = __dbg.G, r = g.seats[0], sc = SCRIPTS[g.sid];
          if (g.phase === 'intro' && !g.introStyle[r]) __dbg.act({ t: 'intro', i: 1 });
          if (g.phase === 'r1') Object.keys(sc.clues).filter(c => sc.clues[c].r === 1).forEach(c => __dbg.act({ t: 'look', id: c }));
          if (g.phase === 'd1' || g.phase === 'd2') { for (let i = 0; i < 8; i++) { __dbg.act({ t: 'listen' }); g.prompts.filter(x => x.to === r).forEach(x => __dbg.act({ t: 'say', pid: x.id, i: 0 })); } }
          if (g.phase === 'r2') Object.keys(sc.clues).filter(c => sc.clues[c].r === 2 && sc.clues[c].owner !== r).slice(0, 7).forEach(c => __dbg.act({ t: 'search', id: c }));
          if (g.phase === 'final' && r !== 'det' && !g.finalSaid[r]) __dbg.act({ t: 'say', topic: 'final', i: 0 });
          g.prompts = g.prompts.filter(x => x.to !== r);
          if (g.phase === 'answer') { const q0 = sc.questions[0]; let v = q0.a; if (q0.roles[v] === r) v = (v + 1) % q0.roles.length; __dbg.act({ t: 'answers', v: sc.questions.map((q, i) => i === 0 ? v : q.a) }); } else __dbg.act({ t: 'ready' }); });
        await p.waitForTimeout(60);
      }
      const end = await p.evaluate(() => ({ ph: __dbg.G.phase, v: __dbg.G.verdict, out: (document.querySelector('.outcome') || {}).textContent, n: __dbg.G.log.length }));
      lines.push(`${tag.padEnd(18)} ${end.ph} 判决 ${end.v} · ${end.out} · 记录 ${end.n} 条`);
      if (end.ph !== 'reveal') bad.push(tag + ': 没走到真相');
    }
  }
  console.log(lines.join('\n')); console.log(bad.length ? 'BAD\n' + bad.join('\n') : 'TEXT OK'); console.log('errors', errs.slice(0, 10)); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
