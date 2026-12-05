/* ===================== polish: keyboard, gestures, text input, recent log, error guard, power saving ===================== */
const vnOn = () => $('#vn').classList.contains('on');
const btOn = () => $('#bt').classList.contains('on');
/* keyboard (desktop / iPad with keyboard) */
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || (e.target && e.target.matches && e.target.matches('input,textarea,select'))) return;
  const k = e.key, kl = k.toLowerCase();
  if (vnOn()) {
    if (sheetOpen()) { if (k === 'Escape') closeSheet(); return; }
    const chs = $$('#vn .ch button');
    if (chs.length) { if (/^[1-9]$/.test(k) && chs[+k - 1]) { chs[+k - 1].click(); e.preventDefault(); } return; }
    if (k === ' ' || k === 'Enter' || k === 'ArrowRight') { $('#vn .box').click(); e.preventDefault(); }
    else if (kl === 'a' && $('#vAuto')) $('#vAuto').click();
    else if (kl === 's' && $('#vSkip')) $('#vSkip').click();
    return;
  }
  if (btOn()) {
    if (sheetOpen()) { if (k === 'Escape') closeSheet(); return; }
    if ((k === 'Enter' || k === ' ') && $('#bOk')) { $('#bOk').click(); e.preventDefault(); return; }
    const a = { a: 'hit', '1': 'hit', s: 'sk', '2': 'sk', c: 'cap', '3': 'cap', p: 'pot', '4': 'pot' }[kl];
    if (a) { const b = $('#bActs [data-a="' + a + '"]'); if (b) b.click(); return; }
    if (k === ' ') { if ($('#bAuto')) $('#bAuto').click(); e.preventDefault(); }
    return;
  }
  if (!GAME_ON) return;
  if (k === 'Escape') { if (sheetOpen()) closeSheet(); else { sfx('tap'); openMenu(); } return; }
  if (sheetOpen()) return;
  if (/^[1-5]$/.test(k)) { sfx('tab'); go(TABS[+k - 1].id); return; }
  if (TAB === 'pawn') {
    const o = { q: 0, w: 1, e: 2 }[kl];
    if (o != null) { const b = $('[data-o="' + o + '"]'); if (b) b.click(); }
    else if (kl === 'l' && $('#pLook')) $('#pLook').click();
    else if (kl === 'n' && $('#pNo')) $('#pNo').click();
    else if (kl === 't' && $('#chTalk')) $('#chTalk').click();
  }
});
setTimeout(() => $$('#nav button').forEach((b, i) => b.title = TABS[i].n + '（快捷键 ' + (i + 1) + '）'), 0);
/* swipe down on a sheet's title bar to close it (phone) */
(() => {
  let y0 = null;
  document.addEventListener('touchstart', e => { const h = e.target.closest && e.target.closest('#veil .sheet h3'); y0 = h ? e.touches[0].clientY : null; }, { passive: true });
  document.addEventListener('touchmove', e => { if (y0 == null) return; const dy = e.touches[0].clientY - y0, s = $('#veil .sheet'); if (s && dy > 0) s.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
  document.addEventListener('touchend', e => { if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0, s = $('#veil .sheet'); y0 = null; if (dy > 90) closeSheet(); else if (s) s.style.transform = ''; });
})();
/* in-game text input (prompt() is blocked inside the tea-house iframe) */
function askText(title, val, max) {
  return new Promise(res => {
    let done = false; const fin = v => { if (done) return; done = true; res(v); };
    sheet(H(title, '✎') + '<input id="askT" maxlength="' + max + '" value="' + esc(val || '') + '" style="width:100%;box-sizing:border-box;font:inherit;font-size:1.1em;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:#120d1c;color:var(--ink)">' +
      '<div class="row" style="margin-top:10px"><button class="btn grow" id="askC">取消</button><button class="btn pri grow" id="askOk">确定</button></div><p class="small dim">最多 ' + max + ' 个字；留空则恢复原名。</p>', () => fin(null));
    const i = $('#askT'); setTimeout(() => { i.focus(); i.select(); }, 60);
    const ok = () => { const v = i.value.trim().slice(0, max); fin(v); closeSheet(); };
    $('#askOk').onclick = ok; $('#askC').onclick = () => closeSheet();
    i.onkeydown = e => { if (e.key === 'Enter') ok(); if (e.key === 'Escape') closeSheet(); };
  });
}
/* recent activity (the desktop side panel shows it; phones get it from the menu) */
function logSheet() {
  sheet(H('最近动态', '🕯') + (LOG.length ? '<div class="small" style="line-height:1.9">' + LOG.map(([t, m]) => '<div><span class="dim">' + new Date(t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) + '</span>　' + m + '</div>').join('') + '</div>' : '<p class="dim small">还没有动静。</p>'));
}
/* hold an upgrade button to keep upgrading */
(() => {
  let hold = null, iv = null, fired = false;
  const stop = () => { clearTimeout(hold); clearInterval(iv); hold = iv = null; };
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('[data-up]'); if (!b) return;
    const id = b.dataset.up; fired = false; stop();
    hold = setTimeout(() => {
      iv = setInterval(() => {
        if (!S || vnOn() || sheetOpen() || S.fl[id].lv >= floorMaxLv() || S.res.soul < upCost(id)) return stop();
        fired = true; upgradeFloor(id);
      }, 160);
    }, 450);
  });
  ['pointerup', 'pointercancel', 'blur'].forEach(t => window.addEventListener(t, stop));
  document.addEventListener('click', e => { if (fired && e.target.closest && e.target.closest('[data-up]')) { e.stopPropagation(); e.preventDefault(); } fired = false; }, true);
})();
/* save guard: never lose progress to a script error */
let errT = 0;
function onErr(m) { if (now() - errT < 10000) return; errT = now(); try { if (S && GAME_ON) save(); } catch (e) { } try { toast('⚠ 出了点小问题，进度已保存。若界面异常请回到标题再进入。'); } catch (e) { } }
window.addEventListener('error', e => onErr(e.message));
window.addEventListener('unhandledrejection', e => onErr(String(e.reason)));
/* power: pause the audio engine while the page is hidden */
document.addEventListener('visibilitychange', () => { if (!AC) return; try { document.hidden ? AC.suspend() : AC.resume(); } catch (e) { } });

/* ---------- desktop: rosters fit one screen, extra cards go to pages (round 8) ---------- */
const PG = {};
const isDesk = () => matchMedia('(min-width:1100px)').matches;
/* any tab: if it still overflows on desktop, step down to tighter layouts (no scrolling) */
function fitTight() {
  const m = $('#main'); if (!m) return; m.classList.remove('tight', 'tight2');
  if (!isDesk()) return;
  if (m.scrollHeight > m.clientHeight + 1) m.classList.add('tight');
  if (m.scrollHeight > m.clientHeight + 1) m.classList.add('tight2');
}
function fitGrid() {
  const m = $('#main'), g = m && m.querySelector('.grid[data-pg]'); if (!g) return;
  const key = g.dataset.pg, cards = [...g.children]; cards.forEach(c => c.style.display = '');
  const old = m.querySelector('.pager'); if (old) old.remove();
  m.classList.remove('tight', 'tight2');
  if (!isDesk() || cards.length < 2 || m.scrollHeight <= m.clientHeight + 1) return;
  const top0 = cards[0].offsetTop, cols = cards.filter(c => c.offsetTop === top0).length;
  const rowH = cards[cols] ? cards[cols].offsetTop - top0 : cards[0].offsetHeight + 12, rows = Math.ceil(cards.length / cols);
  let fit = Math.max(1, rows - Math.ceil((m.scrollHeight - m.clientHeight + 2) / rowH));
  const apply = () => {
    const per = fit * cols, pages = Math.ceil(cards.length / per), p = PG[key] = Math.max(0, Math.min(PG[key] || 0, pages - 1));
    cards.forEach((c, i) => c.style.display = i >= p * per && i < (p + 1) * per ? '' : 'none');
    let pg = m.querySelector('.pager'); if (!pg) { pg = document.createElement('span'); pg.className = 'pager'; g.previousElementSibling.appendChild(pg); }
    pg.innerHTML = '<button class="btn sm" data-pv' + (p ? '' : ' disabled') + '>‹</button><b>' + (p + 1) + ' / ' + pages + '</b><button class="btn sm" data-nx' + (p < pages - 1 ? '' : ' disabled') + '>›</button>';
    pg.querySelector('[data-pv]').onclick = () => { PG[key]--; sfx('tap'); apply(); };
    pg.querySelector('[data-nx]').onclick = () => { PG[key]++; sfx('tap'); apply(); };
    return pages;
  };
  apply();
  while (fit > 1 && m.scrollHeight > m.clientHeight + 1) { fit--; apply(); }
}
let wheelT = 0;
document.addEventListener('wheel', e => {
  const pg = document.querySelector('#main .pager'); if (!pg || !isDesk() || Math.abs(e.deltaY) < 20 || e.target.closest('#side,#veil,#vn,#bt')) return;
  const t = performance.now(); if (t - wheelT < 350) return; wheelT = t;
  const b = pg.querySelector(e.deltaY > 0 ? '[data-nx]' : '[data-pv]'); if (b && !b.disabled) b.click();
}, { passive: true });
let fitT = 0;
addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => { if (S && (TAB === 'pets' || TAB === 'heroes')) render(); }, 150); });
