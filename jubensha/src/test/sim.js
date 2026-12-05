/* 通用模拟（任何剧本）：node test/sim.js [sid ...]   （需要 test/serve.js out 8781）
   每本跑：① 只听 AI 讨论的侦探 ② 会做事的侦探（能指出的关联都指出、把关键证据出示给本人、也深入调查现场）
           ③ 真人消极凶手（一直回避）④ 真人聪明凶手（选谎话、藏指向自己的线索、困难难度嫁祸、反驳推论）⑤ 每个真人无辜者（如实回答）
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
      const hsh = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
      /* 聪明凶手挑说法：谎话（困难难度优先嫁祸/带 push 的）→ 回避；不选认罪、不选实话 */
      const smartPick = (g, d) => { const hard = g.diff === 'hard', okE = e => !e.confess && !(e.tip === '嫁祸' && !hard);
        let i = d.findIndex(e => e.kind === 'lie' && okE(e) && e.push && hard && !e.wait); if (i < 0) i = d.findIndex(e => e.kind === 'lie' && okE(e) && !e.wait && !e.push);
        if (i < 0) i = d.findIndex(e => e.kind === 'evade'); return i >= 0 ? i : 0; };
      const ans = (g, role, honest, sk) => { for (let k = 0; k < 10 && g.prompts.length; k++) { const pr = g.prompts[0]; const d = __dbg.deckFor(g, pr.to, pr.topic); let i = 0; if (sk) i = smartPick(g, d); else if (honest) { const t = d.findIndex(e => e.kind === 'truth'); i = t >= 0 ? t : 0; } else { const e = d.findIndex(e => e.kind === 'evade'); i = e >= 0 ? e : 0; } A(g, { t: 'say', pid: pr.id, i }, 0); } };
      const run = (diff, mode, role, smart, two) => {
        const sk = role === K && smart; /* 聪明凶手 */
        const g = __dbg.newGame(sid, mode, two ? [role, 'det2'] : [role], diff); g.seed = 4321;
        /* 双人探案的联机局：乙也读完、介绍、把自己那一半档案告诉搭档、搜证、就绪 */
        const A0 = __dbg.apply; const AA = (g, a, s) => { A0(g, a, s); if (two && (a.t === 'ready' || a.t === 'intro')) A0(g, a, 1); };
        if (two) { if (smart) { [...g.own.det2].forEach(id => A0(g, { t: 'publish', id }, 1)); [...g.own.det].forEach(id => A0(g, { t: 'publish', id }, 0)); } }
        const A = AA;
        A(g, { t: 'ready' }, 0); A(g, { t: 'intro', i: 0 }, 0); A(g, { t: 'ready' }, 0);
        Object.keys(SC.clues).filter(c => SC.clues[c].r === 1).forEach(c => A(g, { t: 'look', id: c }, 0)); A(g, { t: 'ready' }, 0);
        const act = () => {
          if (sk) { /* 聪明凶手主动说：反驳推论（标准/困难）、嫁祸（只在困难） */
            for (const t of ['rebut', 'saw'].concat(Object.keys(SC.deck[K]))) { const d = __dbg.deckFor(g, K, t); d.forEach((e, i) => { if (!e.vol || e.wait || e.confess) return; if (t === 'rebut' ? g.diff !== 'easy' && e.cut && !g.cut[e.cut] : e.tip === '嫁祸' && g.diff === 'hard') A(g, { t: 'say', topic: t, i }, 0); }); }
            return; }
          if (!smart) return;
          for (const l of SC.links) if (g.pub.includes(l.a) && g.pub.includes(l.b) && !((l.reveal || []).every(x => g.pub.includes(x)) && !l.brk)) { const before = g.pub.length; A(g, { t: 'link', a: l.a, b: l.b }, 0); }
          for (const r of SC.suspects) for (const id in SC.show[r]) { const e = SC.show[r][id]; if (id !== '_' && e.brk && g.pub.includes(id) && !e.brk.every(t => g.brk[r][t])) A(g, { t: 'show', to: r, id }, 0); }
          for (const r of SC.suspects) for (const t of SC.topics.map(x => x.id)) if (!g.asked[r + ':' + t] && (!SC.topics.find(x => x.id === t).when)) A(g, { t: 'ask', to: r, topic: t }, 0);
        };
        for (let i = 0; i < 12; i++) { A(g, { t: 'listen' }, 0); ans(g, role, mode === 'sus' && role !== K, sk); act(); }
        A(g, { t: 'ready' }, 0);
        /* 会做事的玩家：先搜最可疑的人，轮流搜（每人一条一条来）；消极玩家按顺序搜 */
        for (let n = 0; n < 40 && g.ap[role] > 0; n++) {
          const pool = Object.keys(SC.clues).filter(c => SC.clues[c].r === 2 && SC.clues[c].owner !== role && !g.taken[c]); if (!pool.length) break;
          let id = pool[0];
          /* 会做事的玩家：最可疑的三个人 + 现场深入调查轮流来；聪明凶手不搜（也不公开）指向自己的 */
          if (smart) { const s = __dbg.suspicion(g, role), rank = SC.suspects.filter(r => r !== role).sort((x, y) => s[y] - s[x]).slice(0, 3).concat(pool.some(c => SC.clues[c].scene) ? ['scene'] : []);
            const of = o => c => o === 'scene' ? SC.clues[c].scene : SC.clues[c].owner === o;
            const o = rank[n % rank.length]; id = pool.find(of(o)) || pool.find(c => rank.some(x => of(x)(c))) || pool[0]; }
          A(g, { t: 'search', id }, 0);
        }
        /* 乙：先搜现场深入线索，再搜被搜得最少的人；同样少的按线索 id 的散列挑（不受线索书写顺序影响） */
        if (two) { for (let n = 0; n < 40 && g.ap.det2 > 0; n++) { const pool = Object.keys(SC.clues).filter(c => SC.clues[c].r === 2 && !g.taken[c]); if (!pool.length) break;
            const cnt = o => Object.keys(g.taken).filter(c => SC.clues[c].owner && SC.clues[c].owner === o).length, key = c => SC.clues[c].scene ? -1 : cnt(SC.clues[c].owner);
            pool.sort((a, b) => key(a) - key(b) || hsh(a) - hsh(b)); A(g, { t: 'search', id: pool[0] }, 1); } [...g.own.det2].forEach(id => A(g, { t: 'publish', id }, 1)); }
        /* 聪明凶手只公开不指向自己、指向别人的线索 */
        [...g.own[role]].forEach(id => { const w = SC.sus[id] || {}; if (role !== K || (sk && !(w[K] > 0) && Object.keys(w).some(r => r !== K && w[r] > 0))) A(g, { t: 'publish', id }, 0); });
        A(g, { t: 'ready' }, 0);
        for (let i = 0; i < 20; i++) { A(g, { t: 'listen' }, 0); ans(g, role, mode === 'sus' && role !== K, sk); act(); }
        const ded = Object.keys(SC.facts).filter(f => f[0] === 'd'), got = ded.filter(f => g.pub.includes(f));
        A(g, { t: 'ready' }, 0); if (role !== 'det') { const fd = __dbg.deckFor(g, role, 'final'), fi = sk ? Math.max(0, fd.findIndex(e => e.push)) : 0; A(g, { t: 'say', topic: 'final', i: fi }, 0); } A(g, { t: 'ready' }, 0);
        const q0 = SC.questions[0]; let v0 = q0.roles.indexOf(K); if (role === K) v0 = (v0 + 1) % q0.roles.length;
        A(g, { t: 'answers', v: SC.questions.map((q, i) => i === 0 ? v0 : q.a) }, 0); if (two) A(g, { t: 'answers', v: SC.questions.map((q, i) => i === 0 ? v0 : q.a) }, 1);
        const s = __dbg.suspicion(g), top = Object.keys(s).sort((a, b) => s[b] - s[a]);
        const votes = Object.entries(g.votes).filter(([r]) => r !== role && r !== 'det2').map(([r, v]) => v);
        const aiRight = votes.filter(v => v === K).length;
        return `${diff.padEnd(4)} ${two ? (smart ? '双人·主动' : '双人·各藏一半') : mode === 'det' ? (smart ? '侦探·主动' : '侦探·旁听') : (role === K ? (sk ? '凶手·聪明' : '凶手·消极') : '无辜·' + nm(role))}`.padEnd(22) +
          (SC.pair ? (votes.length ? ` ✗双人本 AI 不该投票(${votes.length})` : ' （双人本 AI 不投票）') : ` AI 投中 ${aiRight}/${votes.length}`) + `  判决 ${g.verdict ? nm(g.verdict) : '平票'}  嫌疑 ${top.map(r => nm(r)[0] + s[r].toFixed(1)).join(' ')}  推论 ${got.length}/${ded.length}` + (smart && !sk && got.length < ded.length ? '  缺：' + ded.filter(f => !g.pub.includes(f)).join(',') : '') + (V && smart ? '\n      搜到：' + (g.own[role] || []).join(',') + '\n      没人搜：' + Object.keys(SC.clues).filter(c => SC.clues[c].r === 2 && !g.taken[c]).join(',') : '');
      };
      out.push('==== ' + SC.title + '（凶手 ' + nm(K) + '）');
      for (const d of ['easy', 'std', 'hard']) {
        if (SC.pair) { out.push(run(d, 'det', 'det', false), run(d, 'det', 'det', true), run(d, 'net', 'det', true, 1)); if (d === 'std') out.push(run(d, 'net', 'det', false, 1)); continue; }
        out.push(run(d, 'det', 'det', false), run(d, 'det', 'det', true), run(d, 'sus', K, false), run(d, 'sus', K, true));
        if (d === 'std') for (const r of SC.suspects) if (r !== K) out.push(run(d, 'sus', r, false));
      }
    }
    return out;
  }, [want, V]);
  console.log(res.join('\n')); if (errs.length) console.log('errors', errs); await b.close();
})();
