/* smoke test: node test/smoke.js [base-url] — serve the repo root (python3 -m http.server) and pass http://localhost:PORT
   iPhone portrait: new game → intro → every tab → pawn offer → battle (auto) → screenshots in test/shots/ */
const { chromium } = require(process.env.PW || 'playwright');
const base = process.argv[2] || 'http://localhost:8765/claude_space_0';
const fs = require('fs'); const dir = __dirname + '/shots'; fs.mkdirSync(dir, { recursive: true });
(async () => {
  const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--disable-gpu'] });
  const errs = [];
  const ctx = await br.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); }); pg.on('response', r => { if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
  await pg.goto(base + '/yedang/src/out/test.html'); await pg.waitForTimeout(600);
  await pg.screenshot({ path: dir + '/00_title.png' });
  await pg.click('text=新游戏'); await pg.waitForTimeout(300);
  const st = await pg.$('text=开始'); if (st) { await st.click(); await pg.waitForTimeout(300); }
  /* intro: tap through */
  for (let i = 0; i < 6; i++) { await pg.click('#vn .box').catch(() => {}); await pg.waitForTimeout(300); } await pg.screenshot({ path: dir + '/00b_vn.png' });
  for (let i = 0; i < 40 && await pg.$('#vn.on'); i++) { const c = await pg.$('#vn .ch button'); if (c) await c.click(); else await pg.click('#vn .box'); await pg.waitForTimeout(60); }
  await pg.waitForTimeout(400); await pg.screenshot({ path: dir + '/01_castle.png' });
  const api = 'window.__dbg.api';
  /* give a customer now */
  await pg.evaluate(() => { const S = window.__dbg.api.S; S.pawn.next = Date.now() - 1; S.res.soul = 5000; });
  await pg.waitForTimeout(600);
  await pg.click('#nav button[data-t="pawn"]'); await pg.waitForTimeout(400); await pg.screenshot({ path: dir + '/02_pawn.png' });
  const look = await pg.$('#pLook'); if (look) { await look.click(); await pg.waitForTimeout(200); await look.click().catch(() => {}); }
  await pg.waitForTimeout(200); await pg.screenshot({ path: dir + '/03_pawn_clues.png' });
  const of = await pg.$('[data-o="2"]'); if (of) { await of.click(); await pg.waitForTimeout(300); }
  /* jump ahead: chapter 2 with forest */
  await pg.evaluate(() => { const A = window.__dbg.api, S = A.S; S.ch = 2; S.story.step = 'c2a'; S.fl.denglong.lv = 2; S.fl.mojing.lv = 2; S.res.lantern = 5; S.res.gem = 30; A.recruit('shudeng', true); A.addPet('slime', 3); A.addPet('wisp', 12); A.render(); });
  for (const t of ['pets', 'heroes', 'expe']) { await pg.click('#nav button[data-t="' + t + '"]'); await pg.waitForTimeout(300); await pg.screenshot({ path: dir + '/04_' + t + '.png' }); }
  /* battle: forest stage 1 (auto) */
  await pg.click('.region[data-r="forest"]'); await pg.waitForTimeout(300); await pg.screenshot({ path: dir + '/05_region.png' });
  await pg.click('.stg[data-s="1"]'); await pg.waitForTimeout(1200); await pg.screenshot({ path: dir + '/06_battle.png' });
  for (let i = 0; i < 90 && !(await pg.$('#bOk')); i++) await pg.waitForTimeout(300);
  await pg.screenshot({ path: dir + '/07_battle_end.png' });
  const ok = await pg.$('#bOk'); if (ok) await ok.click();
  await pg.waitForTimeout(300);
  /* manual battle + capture attempt */
  await pg.evaluate(() => { window.__dbg.api.S.res.lantern = 5; });
  await pg.click('.region[data-r="forest"]'); await pg.waitForTimeout(300); await pg.click('.stg[data-s="1"]'); await pg.waitForTimeout(400); if (await pg.$('#swFight')) { await pg.click('#swFight'); } await pg.waitForTimeout(600);
  const auto = await pg.$('#bAuto'); if (auto && (await auto.textContent()).includes('手动')) await auto.click();
  for (let i = 0; i < 160 && !(await pg.$('#bOk')); i++) {
    const cap = await pg.$('#bActs [data-a="cap"].ok'); const hit = await pg.$('#bActs [data-a="hit"]');
    if (cap && Math.random() < 0.7) await cap.click().catch(() => {});
    else if (hit) { const f = await pg.$$('#sF .u:not(.dead)'); if (f.length) { await f[0].click().catch(() => {}); await pg.waitForTimeout(60); } const h2 = await pg.$('#bActs [data-a="hit"]'); if (h2) await h2.click().catch(() => {}); }
    await pg.waitForTimeout(250);
  }
  await pg.screenshot({ path: dir + '/08_manual_end.png' });
  const ok2 = await pg.$('#bOk'); if (ok2) await ok2.click();
  /* every scene plays to the end without errors */
  const ids = await pg.evaluate(() => Object.keys(window.__dbg.api.SCENES));
  for (const id of ids) {
    await pg.evaluate(id => { window.__sceneDone = 0; window.__dbg.api.playScene(id).then(() => window.__sceneDone = 1); }, id);
    for (let i = 0; i < 80 && !(await pg.evaluate(() => window.__sceneDone)); i++) { const c = await pg.$('#vn .ch button'); if (c) await c.click().catch(() => {}); else await pg.click('#vn .box').catch(() => {}); await pg.waitForTimeout(15); }
    if (!(await pg.evaluate(() => window.__sceneDone))) errs.push('scene stuck: ' + id);
  }
  console.log('scenes played:', ids.length);
  /* castle upgrade + menu */
  await pg.click('#nav button[data-t="castle"]'); await pg.waitForTimeout(200);
  await pg.click('[data-up="hunhuo"]'); await pg.waitForTimeout(200); await pg.click('#bMenu'); await pg.waitForTimeout(200); await pg.screenshot({ path: dir + '/09_menu.png' });
  /* offline catch-up */
  await pg.evaluate(() => { const A = window.__dbg.api; A.S.t = Date.now() - 3 * 3600 * 1000; const a = A.catchUp(); window.__away = a; });
  const away = await pg.evaluate(() => window.__away);
  console.log('offline 3h:', JSON.stringify(away));
  const S = await pg.evaluate(() => { const S = window.__dbg.api.S; return { ch: S.ch, step: S.story.step, soul: Math.round(S.res.soul), pets: S.pets.length, heroes: Object.keys(S.heroes), battles: S.stats.battles, wins: S.stats.wins, caught: S.stats.caught, cust: S.stats.customers }; });
  console.log('state:', JSON.stringify(S));
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors');
  await br.close(); process.exit(errs.length ? 1 : 0);
})();
