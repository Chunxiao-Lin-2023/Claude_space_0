/* 通用模拟（任何剧本）：node test/sim.js [sid ...]   （需要 test/serve.js out 8781）
   每本跑：① 只听 AI 讨论的侦探 ② 会做事的侦探（能指出的关联都指出、把关键证据出示给本人）
           ③ 真人消极凶手（一直回避）④ 每个真人无辜者（如实回答）
   看：AI 投票 / 判决、AI 嫌疑分、侦探能不能把推论全部推出来（可解性）、有没有一句话都没说出来的推论 */
const { chromium } = require('playwright');
const V = process.argv.includes('--v'), want = process.argv.slice(2).filter(a => a !== '--v');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.JBS_BASE || 'http://localhost:8781') + '/test.html');
  const res = await p.evaluate(([want, V]) => {
    const A = __dbg.apply, out = [];
    const sids = want.length ? want : Object.keys(__dbg.SCRIPTS);
    for (const sid of sids) {
      const SC = __dbg.SCRIPTS[sid], K = SC.killer, nm = r => SC.roles[r].name;
      const ans = (g, role, honest) => { for (let k = 0; k < 10 && g.prompts.length; k++) { const pr = g.prompts[0]; const d = __dbg.deckFor(g, pr.to, pr.topic); let i = 0; if (honest) { const t = d.findIndex(e => e.kind === 'truth'); i = t >= 0 ? t : 0; } else { const e = d.findIndex(e => e.kind === 'evade'); i = e >= 0 ? e : 0; } A(g, { t: 'say', pid: pr.id, i }, 0); } };
      const run = (diff, mode, role, smart, two) => {
        const g = __dbg.newGame(sid, mode, two ? [role, 'det2'] : [role], diff); g.seed = 4321;
        /* 双人探案的联机局：乙也读完、介绍、把自己那一半档案告诉搭档、搜证、就绪 */
        const A0 = __dbg.apply; const AA = (g, a, s) => { A0(g, a, s); if (two && (a.t === 'ready' || a.t === 'intro')) A0(g, a, 1); };
        if (two) { if (smart) { [...g.own.det2].forEach(id => A0(g, { t: 'publish', id }, 1)); [...g.own.det].forEach(id => A0(g, { t: 'publish', id }, 0)); } }
        const A = AA;
        A(g, { t: 'ready' }, 0); A(g, { t: 'intro', i: 0 }, 0); A(g, { t: 'ready' }, 0);
        Object.keys(SC.clues).filter(c => SC.clues[c].r === 1).forEach(c => A(g, { t: 'look', id: c }, 0)); A(g, { t: 'ready' }, 0);
        const act = () => {
          if (!smart) return;
          for (const l of SC.links) if (g.pub.includes(l.a) && g.pub.includes(l.b) && !((l.reveal || []).every(x => g.pub.includes(x)) && !l.brk)) { const before = g.pub.length; A(g, { t: 'link', a: l.a, b: l.b }, 0); }
          for (const r of SC.suspects) for (const id in SC.show[r]) { const e = SC.show[r][id]; if (id !== '_' && e.brk && g.pub.includes(id) && !e.brk.every(t => g.brk[r][t])) A(g, { t: 'show', to: r, id }, 0); }
          for (const r of SC.suspects) for (const t of SC.topics.map(x => x.id)) if (!g.asked[r + ':' + t] && (!SC.topics.find(x => x.id === t).when)) A(g, { t: 'ask', to: r, topic: t }, 0);
        };
        for (let i = 0; i < 12; i++) { A(g, { t: 'listen' }, 0); ans(g, role, mode === 'sus' && role !== K); act(); }
        A(g, { t: 'ready' }, 0);
        /* 会做事的玩家：先搜最可疑的人，轮流搜（每人一条一条来）；消极玩家按顺序搜 */
        for (let n = 0; n < 40 && g.ap[role] > 0; n++) {
          const pool = Object.keys(SC.clues).filter(c => SC.clues[c].r === 2 && SC.clues[c].owner !== role && !g.taken[c]); if (!pool.length) break;
          let id = pool[0];
          if (smart) { const s = __dbg.suspicion(g, role), rank = SC.suspects.filter(r => r !== role).sort((x, y) => s[y] - s[x]).slice(0, 3);
            const o = rank[n % rank.length]; id = pool.find(c => SC.clues[c].owner === o) || pool.find(c => rank.includes(SC.clues[c].owner)) || pool[0]; }
          A(g, { t: 'search', id }, 0);
        }
        if (two) { for (let n = 0; n < 40 && g.ap.det2 > 0; n++) { const pool = Object.keys(SC.clues).filter(c => SC.clues[c].r === 2 && !g.taken[c]); if (!pool.length) break; A(g, { t: 'search', id: pool[pool.length - 1] }, 1); } [...g.own.det2].forEach(id => A(g, { t: 'publish', id }, 1)); }
        [...g.own[role]].forEach(id => { if (role !== K) A(g, { t: 'publish', id }, 0); });
        A(g, { t: 'ready' }, 0);
        for (let i = 0; i < 20; i++) { A(g, { t: 'listen' }, 0); ans(g, role, mode === 'sus' && role !== K); act(); }
        const ded = Object.keys(SC.facts).filter(f => f[0] === 'd'), got = ded.filter(f => g.pub.includes(f));
        A(g, { t: 'ready' }, 0); if (role !== 'det') A(g, { t: 'say', topic: 'final', i: 0 }, 0); A(g, { t: 'ready' }, 0);
        const q0 = SC.questions[0]; let v0 = q0.roles.indexOf(K); if (role === K) v0 = (v0 + 1) % q0.roles.length;
        A(g, { t: 'answers', v: SC.questions.map((q, i) => i === 0 ? v0 : q.a) }, 0); if (two) A(g, { t: 'answers', v: SC.questions.map((q, i) => i === 0 ? v0 : q.a) }, 1);
        const s = __dbg.suspicion(g), top = Object.keys(s).sort((a, b) => s[b] - s[a]);
        const votes = Object.entries(g.votes).filter(([r]) => r !== role && r !== 'det2').map(([r, v]) => v);
        const aiRight = votes.filter(v => v === K).length;
        return `${diff.padEnd(4)} ${two ? (smart ? '双人·主动' : '双人·各藏一半') : mode === 'det' ? (smart ? '侦探·主动' : '侦探·旁听') : (role === K ? '凶手·消极' : '无辜·' + nm(role))}`.padEnd(22) +
          (SC.pair ? (votes.length ? ` ✗双人本 AI 不该投票(${votes.length})` : ' （双人本 AI 不投票）') : ` AI 投中 ${aiRight}/${votes.length}`) + `  判决 ${g.verdict ? nm(g.verdict) : '平票'}  嫌疑 ${top.map(r => nm(r)[0] + s[r].toFixed(1)).join(' ')}  推论 ${got.length}/${ded.length}` + (smart && got.length < ded.length ? '  缺：' + ded.filter(f => !g.pub.includes(f)).join(',') : '') + (V && smart ? '\n      搜到：' + (g.own[role] || []).join(',') + '\n      没人搜：' + Object.keys(SC.clues).filter(c => SC.clues[c].r === 2 && !g.taken[c]).join(',') : '');
      };
      out.push('==== ' + SC.title + '（凶手 ' + nm(K) + '）');
      for (const d of ['easy', 'std', 'hard']) {
        if (SC.pair) { out.push(run(d, 'det', 'det', false), run(d, 'det', 'det', true), run(d, 'net', 'det', true, 1)); if (d === 'std') out.push(run(d, 'net', 'det', false, 1)); continue; }
        out.push(run(d, 'det', 'det', false), run(d, 'det', 'det', true), run(d, 'sus', K, false));
        if (d === 'std') for (const r of SC.suspects) if (r !== K) out.push(run(d, 'sus', r, false));
      }
    }
    return out;
  }, [want, V]);
  console.log(res.join('\n')); if (errs.length) console.log('errors', errs); await b.close();
})();
