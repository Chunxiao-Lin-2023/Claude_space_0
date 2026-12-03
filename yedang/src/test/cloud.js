/* cloud-save test with a mocked GitHub contents API (no network): node test/cloud.js [base-url]
   A: uses the 墨阅 token (moyue.gh) → plays → save pushed to games/yedang/save1.json
   B: fresh device, same token → title pulls the cloud copy → 继续 shows A's progress
   A again: B saved later → coming back to A asks to switch → switch
   C: no token → 设置 → 云存档 → connect form (hub.gh written) */
const { chromium } = require(process.env.PW || 'playwright');
const base = process.argv[2] || 'http://localhost:8765/claude_space_0';
const files = {}; let shaN = 0; const log = [];
async function mock(ctx) {
  await ctx.route('https://api.github.com/**', async route => {
    const req = route.request(), url = new URL(req.url()), m = req.method();
    const auth = req.headers()['authorization'] || '';
    if (!auth.includes('github_pat_test')) return route.fulfill({ status: 401, body: '{"message":"Bad credentials"}' });
    let p = decodeURIComponent(url.pathname);
    if (/^\/repos\/[^/]+\/[^/]+$/.test(p)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ private: true, permissions: { push: true } }) });
    const k = p.replace(/^\/repos\/[^/]+\/[^/]+\/contents\//, '');
    log.push(m + ' ' + k);
    if (m === 'GET') { const f = files[k]; return f ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sha: f.sha, encoding: 'base64', content: f.content }) }) : route.fulfill({ status: 404, body: '{"message":"Not Found"}' }); }
    if (m === 'PUT') { const b = JSON.parse(req.postData()); if (files[k] && files[k].sha !== b.sha) return route.fulfill({ status: 409, body: '{"message":"conflict"}' }); files[k] = { sha: 's' + (++shaN), content: b.content }; return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: { sha: files[k].sha } }) }); }
    if (m === 'DELETE') { delete files[k]; return route.fulfill({ status: 200, body: '{}' }); }
    route.fulfill({ status: 400, body: '{}' });
  });
}
const dec = k => JSON.parse(Buffer.from(files[k].content, 'base64').toString('utf8'));
const errs = []; const fail = m => { errs.push(m); console.log('FAIL', m); };
(async () => {
  const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--disable-gpu'] });
  const dev = async (token) => { const ctx = await br.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true }); await mock(ctx);
    if (token) await ctx.addInitScript(() => { if (!localStorage.getItem('moyue.gh')) localStorage.setItem('moyue.gh', JSON.stringify({ repo: 'me/moyue-library', token: 'github_pat_test_123456' })); });
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); await pg.goto(base + '/yedang/src/out/test.html'); await pg.waitForTimeout(700); return pg; };
  const through = async pg => { for (let i = 0; i < 80 && await pg.$('#vn.on'); i++) { const c = await pg.$('#vn .ch button'); if (c) await c.click().catch(() => {}); else await pg.click('#vSkip').catch(() => {}); await pg.waitForTimeout(80); } };
  /* A */
  const A = await dev(true);
  await A.click('text=新游戏'); await A.waitForTimeout(200); const st = await A.$('text=开始'); if (st) await st.click(); await A.waitForTimeout(300); await through(A);
  await A.evaluate(() => { const X = window.__dbg.api; X.S.res.soul = 77777; X.S.fl.hunhuo.lv = 5; X.save(); });
  await A.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await A.waitForTimeout(800);
  await A.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); });
  if (!files['games/yedang/save1.json']) fail('A did not push save1'); else if (dec('games/yedang/save1.json').res.soul < 77777) fail('pushed save has wrong soul');
  else console.log('A pushed save1, soul', Math.round(dec('games/yedang/save1.json').res.soul));
  /* B */
  const B = await dev(true); await B.waitForTimeout(1500);
  const lb = await B.evaluate(() => JSON.parse(localStorage.getItem('yedang.save1') || 'null'));
  if (!lb || lb.res.soul < 77777) fail('B did not pull save1'); else console.log('B pulled save1, soul', Math.round(lb.res.soul));
  const cont = await B.$('text=继续'); if (!cont) fail('B has no 继续'); else { await cont.click(); await B.waitForTimeout(600); }
  const bs = await B.evaluate(() => window.__dbg.api.S && window.__dbg.api.S.fl.hunhuo.lv); if (bs !== 5) fail('B continue shows wrong state: ' + bs); else console.log('B continued with 魂火井 Lv5');
  await B.evaluate(() => { const X = window.__dbg.api; X.S.res.soul = 123456; X.S.fl.hunhuo.lv = 7; X.save(); });
  await B.evaluate(() => window.__dbg.cloudPush ? 0 : 0); await B.evaluate(async () => { await cloudPush(1); });
  /* back to A: should offer the newer cloud copy */
  await A.evaluate(() => { CLOUD.lastPull = 0; document.dispatchEvent(new Event('visibilitychange')); }); await A.waitForTimeout(1000);
  const ask = await A.$('#cUse'); if (!ask) fail('A did not offer the newer cloud progress'); else { await ask.click(); await A.waitForTimeout(800); }
  const as = await A.evaluate(() => window.__dbg.api.S.fl.hunhuo.lv); if (as !== 7) fail('A did not switch: ' + as); else console.log('A switched to B\'s newer progress (魂火井 Lv7)');
  /* C: connect form, no token */
  const C = await dev(false);
  await C.click('[data-a="go"][data-arg="settings"], button[aria-label="设置"]').catch(async () => { await C.click('.tk-pill >> nth=-1'); }); await C.waitForTimeout(300);
  const cb = await C.$('text=云存档：连接 / 立即同步'); if (!cb) fail('C: no cloud button in settings'); else { await cb.click(); await C.waitForTimeout(300); }
  await C.fill('#cRepo', 'me/moyue-library').catch(() => fail('C: no repo input')); await C.fill('#cTok', 'github_pat_test_123456').catch(() => {});
  await C.click('#cGo').catch(() => fail('C: no connect button')); await C.waitForTimeout(1500);
  const hub = await C.evaluate(() => localStorage.getItem('hub.gh')); if (!hub) fail('C: hub.gh not stored'); else console.log('C connected via form, hub.gh stored');
  const lc = await C.evaluate(() => JSON.parse(localStorage.getItem('yedang.save1') || 'null')); if (!lc || lc.fl.hunhuo.lv !== 7) fail('C did not pull after connect'); else console.log('C pulled the latest save after connecting');
  /* artifact build: sync off */
  const D = await br.newPage(); await D.goto(base + '/yedang/src/out/artifact.html'); await D.waitForTimeout(500);
  const av = await D.evaluate(() => HubSync.available()); if (av) fail('artifact build should not sync'); else console.log('artifact build: cloud disabled');
  console.log('requests:', log.length); console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'all cloud checks passed');
  await br.close(); process.exit(errs.length ? 1 : 0);
})();
