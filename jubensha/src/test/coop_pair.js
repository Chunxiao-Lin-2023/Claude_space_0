/* node test/coop_pair.js [sid] — 双人探案联机：房主=侦探·甲、朋友=侦探·乙；各拿一半档案，“告诉搭档”后对方才看得到；两人都答题后揭晓。需要 peerserver.js(9000) 和 serve.js out 8781 */
const { chromium } = require('playwright'); const PJ = require('fs').readFileSync(require.resolve('peerjs/dist/peerjs.min.js'), 'utf8');
const SID = process.argv[2] || 'lianti';
(async () => {
  const b = await chromium.launch({ args: ['--disable-gpu', '--disable-features=WebRtcHideLocalIpsWithMdns'] }); const errs = [];
  const mk = async name => { const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } }); await ctx.route(/unpkg\.com|jsdelivr\.net/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: PJ }));
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(name + ': ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(name + ' console: ' + m.text()); });
    await pg.goto((process.env.JBS_BASE || 'http://localhost:8781') + '/test.html?peerhost=127.0.0.1&peerport=9000'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('jbs-tut', '3'); window.adv = () => { const g = __dbg.G, r = myRole(); if (g.phase === 'intro' && !g.introStyle[r]) act({ t: 'intro', i: 0 }); act({ t: 'ready' }); }; }); return pg; };
  const H = await mk('host'), F = await mk('guest');
  await H.click('text=和朋友联机'); await H.click('.tk-box button:has-text("创建房间")'); await H.waitForFunction(() => __dbg.NET.role === 'host' && __dbg.NET.code, null, { timeout: 15000 });
  const code = await H.evaluate(() => __dbg.NET.code);
  await F.click('text=和朋友联机'); await F.fill('.tk-code', code); await F.click('.tk-box button:has-text("加入")');
  await F.waitForFunction(() => __dbg.NET.role === 'guest' && __dbg.NET.lobby, null, { timeout: 20000 });
  await H.waitForFunction(() => !!__dbg.NET.conn); await H.evaluate(sid => NET.setSid(sid), SID); await F.waitForTimeout(400);
  console.log('lobby roles', await H.evaluate(() => JSON.stringify(__dbg.NET.lobby.roles)), 'guest sees', await F.evaluate(() => __dbg.NET.lobby.sid + ' ' + JSON.stringify(__dbg.NET.lobby.roles)));
  await F.evaluate(() => NET.pick(SCRIPTS[__dbg.NET.lobby.sid].suspects[0])); await H.waitForTimeout(300); console.log('guest pick ignored:', await H.evaluate(() => JSON.stringify(__dbg.NET.lobby.roles)));
  await H.screenshot({ path: '/tmp/jbs/50_pair_lobby.png' });
  await H.click('text=开始游戏'); await F.waitForFunction(() => __dbg.G && __dbg.G.phase === 'read', null, { timeout: 5000 });
  console.log('roles host', await H.evaluate(() => myRole()), 'guest', await F.evaluate(() => myRole()));
  const own = await H.evaluate(() => JSON.stringify(__dbg.G.own.det) + ' / ' + JSON.stringify(__dbg.G.own.det2) + ' pub ' + __dbg.G.pub.length); console.log('dossiers', own);
  await F.screenshot({ path: '/tmp/jbs/51_pair_guest_read.png' });
  const both = async () => { await H.evaluate(() => adv()); await H.waitForTimeout(150); await F.evaluate(() => adv()); await H.waitForTimeout(300); };
  const d2 = await F.evaluate(() => __dbg.G.own.det2[0]);
  await F.evaluate(id => act({ t: 'publish', id }), d2); await H.waitForTimeout(300); console.log('guest told partner:', await H.evaluate(id => __dbg.G.pub.includes(id), d2));
  for (let i = 0; i < 3 && (await H.evaluate(() => __dbg.G.phase)) !== 'r1'; i++) await both(); console.log('phase', await H.evaluate(() => __dbg.G.phase));
  await F.evaluate(() => UI.modal('clues')); await F.waitForTimeout(200); console.log('guest clue box publish label:', await F.evaluate(() => [...document.querySelectorAll('.mask button')].map(x => x.textContent).filter(t => /搭档/.test(t)).slice(0, 2).join('|')));
  await F.screenshot({ path: '/tmp/jbs/52_pair_guest_clues.png' }); await F.evaluate(() => UI.close());
  const sus = await H.evaluate(() => SCRIPTS[__dbg.G.sid].suspects);
  await F.evaluate(to => act({ t: 'ask', to, topic: 'where' }), sus[0]); await H.waitForTimeout(400);
  console.log('guest asks NPC, answered:', await H.evaluate(() => __dbg.G.log.slice(-2).map(e => e.k + ':' + (e.who || '')).join(' ')));
  for (let i = 0; i < 8 && !/final|vote|reveal/.test(await H.evaluate(() => __dbg.G.phase)); i++) {
    const ph = await H.evaluate(() => __dbg.G.phase);
    if (ph === 'r2') { await F.evaluate(() => { const sc = SCRIPTS[__dbg.G.sid]; const c = Object.keys(sc.clues).find(c => sc.clues[c].r === 2 && !__dbg.G.taken[c]); if (c) act({ t: 'search', id: c }); }); await H.waitForTimeout(250);
      console.log('guest searched private:', await H.evaluate(() => { const o = __dbg.G.own.det2.filter(c => !__dbg.G.pub.includes(c)); return o.length; })); }
    await both();
  }
  console.log('phase', await H.evaluate(() => __dbg.G.phase), 'guest leftovers private:', await H.evaluate(() => __dbg.G.own.det2.filter(c => !__dbg.G.pub.includes(c)).join(',')));
  for (let i = 0; i < 4 && !/vote|ans/.test(await H.evaluate(() => __dbg.G.phase)); i++) await both();
  const n = await H.evaluate(() => SCRIPTS[__dbg.G.sid].questions.length), kq = await H.evaluate(() => SCRIPTS[__dbg.G.sid].questions[0]);
  await H.screenshot({ path: '/tmp/jbs/53_pair_answer.png' });
  await H.evaluate(n => act({ t: 'answers', v: Array.from({ length: n }, (_, i) => i ? SCRIPTS[__dbg.G.sid].questions[i].a : SCRIPTS[__dbg.G.sid].questions[0].roles.indexOf(SCRIPTS[__dbg.G.sid].killer)) }), n); await H.waitForTimeout(300);
  console.log('after host answered:', await H.evaluate(() => __dbg.G.phase));
  await F.evaluate(n => act({ t: 'answers', v: Array.from({ length: n }, (_, i) => i ? 1 : 0) }), n); await H.waitForTimeout(500);
  console.log('reveal:', await F.evaluate(() => __dbg.G.phase), 'verdict', await F.evaluate(() => __dbg.G.verdict), 'scores', await F.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(__dbg.G.score).map(([k, v]) => [k, v.s])))));
  await F.screenshot({ path: '/tmp/jbs/54_pair_guest_reveal.png', fullPage: false });
  console.log('guest reveal text:', await F.evaluate(() => (document.querySelector('.reveal, #main') || document.body).innerText.slice(0, 160).replace(/\n/g, ' ')));
  console.log('errors', errs.slice(0, 8)); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
