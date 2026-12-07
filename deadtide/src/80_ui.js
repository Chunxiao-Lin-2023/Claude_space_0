/* ================= DOM UI: screens, HUD, panels ================= */
const $ = id => document.getElementById(id);
const UI = { hudT: 0, toastT: 0, bannerT: 0, resPrev: {} };
function showScreen(s) {
  for (const id of ['title', 'lobby']) $(id).classList.toggle('hidden', id !== s);
  $('hud').classList.toggle('hidden', s !== 'play');
  $('hubBtn').classList.toggle('hidden', !HUB || s !== 'title');
  if (s !== 'play') { for (const id of ['craft', 'kit', 'pause', 'over']) $(id).classList.add('hidden'); }
  if (s === 'title' && typeof renderBest === 'function') renderBest();
  if (s === 'title') { STATE.mode = 'title'; renderBest(); }
  if (s === 'lobby') STATE.mode = 'lobby';
  if (s === 'play' && W && W.p[ME]) W.p[ME].gt = SET.gt || 0;                          // (round 24) last grenade type picked
  if (s === 'play' && INP.touch && !SET.guide22) { SET.guide22 = 1; saveSet(); setTimeout(() => document.body.classList.add('guide'), 600); } // (round 22) the first touch game shows what each control does; the next tap hides it
  if (s !== 'play') document.body.classList.remove('guide');
}
function titleStatus(t) { $('tStatus').textContent = t || ''; }
function renderBest() {
  const b = lsGet('best', 0); $('bestTxt').textContent = b ? '最佳纪录：撑过 ' + b + ' 夜' : '';
  const s = loadSave(), cb = $('contBtn'); cb.classList.toggle('hidden', !s); if (s) cb.innerHTML = '继续上次 <small style="opacity:.75;font-weight:400">' + saveLabel(s) + '</small>';
  $('soloBtn').textContent = s ? '新开一局（单人）' : '单人守夜'; $('soloBtn').classList.toggle('primary', !s);
}
function confirmBtn(el, fn) {
  const label = el.textContent;
  el.addEventListener('click', () => {
    if (el.dataset.arm === '1') { el.dataset.arm = ''; el.textContent = label; fn(); return; }
    el.dataset.arm = '1'; el.textContent = '再点一次确认';
    clearTimeout(el._t); el._t = setTimeout(() => { el.dataset.arm = ''; el.textContent = label; }, 3000);
  });
}
function diffButtons(seg, cb) {
  seg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { SET.diff = b.dataset.d; saveSet(); markDiff(); cb && cb(); sfx('click'); }));
}
function markDiff() { for (const seg of [$('diffSeg'), $('lDiffSeg')]) seg.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.d === (NETROLE === 'guest' ? NET.diff : SET.diff))); }
/* lobby */
function lobbyUI(status) {
  if (status != null) $('lStatus').textContent = status;
  if (STATE.mode !== 'lobby') return;
  const host = NETROLE === 'host';
  $('lCode').textContent = NET.code || '····';
  $('lP0').textContent = host ? (SET.name || '房主') : (NET.hostName || '房主');
  $('lP1').textContent = host ? (NET.guestName || '等待加入…') : (SET.name || '你');
  $('lP1s').textContent = (host ? NET.guestName : true) ? (NET.ready ? '已准备' : '未准备') : '队友 · 青色';
  $('lReady').classList.toggle('hidden', host); $('lReady').textContent = NET.ready ? '取消准备' : '准备';
  $('lStart').classList.toggle('hidden', !host); $('lStart').disabled = !(host && NET.guestName && NET.ready);
  $('lDiffSeg').querySelectorAll('button').forEach(b => b.disabled = !host);
  $('lDiffNote').textContent = host ? '' : '（房主决定）'; uiModeLbl();
  markDiff();
  if (host && !NET.guestName && !$('lStatus').textContent) $('lStatus').textContent = '把房间码发给队友';
  { const vm = verMismatch(); $('lVer').classList.toggle('hidden', !vm); if (vm) $('lVer').textContent = vm; } /* (round 45) */
}
// (round 45) two devices on different versions draw (and play) differently — usually one has an old page cached: say so plainly
function verMismatch() { if (!NET.peerV || NET.peerV === BUILD_TAG) return ''; const host = NETROLE === 'host'; return '⚠ 两台设备的游戏版本不一样（你：' + BUILD_TAG + '，' + (host ? '队友' : '房主') + '：' + NET.peerV + '）。画面和合体会对不上——版本旧的那台请刷新页面（iPad 可能要关掉标签页重新打开）。'; }
function backToLobby() {
  STATE.mode = 'lobby'; W = null; showScreen('lobby'); NET.ready = false; lobbyUI('');
  if (NETROLE === 'host') sendLobby();
}
/* (round 90d) the long explanation of a status: the first 2 times on this device (90 s apart), then the status bar alone says it */
function tipOnce(k, t, col, n) { const T = SET.tipN || (SET.tipN = {}); if ((T[k] || 0) >= (n || 2) || performance.now() - (UI.tipAt || -1e9) < 6000 || !thr('tip_' + k, 90)) return; UI.tipAt = performance.now(); T[k] = (T[k] || 0) + 1; saveSet(); uiMsg(t, col); } /* one long explanation at a time (6 s apart): several statuses landing together don't stack four paragraphs */
/* (round 90d) the status bar under your health: what is holding, slowing or hurting you now, and for how long */
function uiStatus(me) { const el = $('stbar'); if (!el) return; if (!me || me.zk || me.dead || me.gone || !W || W.over) { if (el.innerHTML) el.innerHTML = ''; return; }
  const L = [], sec = t => t > 0 ? '<b>' + Math.ceil(t) + 's</b>' : '', add = (ic, n, col, t, hot) => L.push('<span class="stc' + (hot ? ' hot' : '') + '" style="color:' + col + '">' + ic + ' ' + n + (t != null ? ' ' + sec(t) : '') + '</span>');
  if (me._grabT > W.t) add('✋', '被抓住', '#f0e2c8', me._grabT - W.t, 1);
  if (me.ccStg > 0) add('💫', '硬直', '#ffd76a', me.ccStg, 1);
  if (me._twT > W.t && !(me._grabT > W.t)) add('⚠', '陷阱', '#ff8a5a', me._twT - W.t, 1);
  { const gv = me.ride && VEH[me.veh] && !inMech(me), sp = !me.ride && typeof armOn === 'function' && armOn(me, AS_SP, 2); let m = 1;
    if (inMud(me.x, me.y, me.L) && !(me.ride && VEH[me.veh] && VEH[me.veh].mud) && !sp) m *= MUD_SLOW;
    if (!inMech(me) && !sp && typeof zoneMul === 'function') m *= zoneMul(me);
    if (W.vs === 'zk' && W.cz && W.cz.length && typeof zkSwampAt === 'function' && zkSwampAt(me)) m *= VS.zk.swampSlow;
    if (me._swT > W.t && gv) m *= VS.zk.swarmSlow; if (me._twT > W.t && gv) m *= VS.zk.day.trap.vehSlow; if (me.ccSlw > 0 && inMech(me)) m *= 1 - (me.ccSlm || 0.4);
    if (m < 0.97 && !(me._grabT > W.t)) add('🐌', '减速 −' + Math.round((1 - m) * 100) + '%', '#9ad8ff', me.ccSlw > 0 && inMech(me) ? me.ccSlw : null); }
  { const c = typeof zkClutch === 'function' ? zkClutch(me) : { n: 0 }; if (c.n && !(me._grabT > W.t)) add('🖐', '被扒住 −' + Math.round((1 - c.m) * 100) + '%' + (c.n > 1 ? ' ×' + Math.min(c.n, VS.zk.clutch.cap) : ''), '#ff9a7a', null, 1);
    if (c.n && !UI.clOn) { RND.floats.push({ x: me.x, y: me.y, z: (me.z || 0) + 1.9, text: '被扒住', col: '#ff9a7a', t: 0 }); tipOnce('clutchTip', '强化 Ⅱ / Ⅲ 丧尸身边一圈会扒住你：走得慢、还会持续掉血——从它们中间硬冲很亏，绕开或者先打出缺口', '#ff9a7a'); } UI.clOn = !!c.n; } /* (round 90e) */
  if (me._psT > W.t) add('☠', '尸毒 ×' + (me._psN || 1), '#b6ff4a', me._psT - W.t);
  if (me.dotV) for (let k = 0; k < 3; k++) if (me.dotV[k] > W.t) add(['🧪', '🔥', '🩸'][k], STG.dot.name[k], STG.dot.col[k], me.dotV[k] - W.t);
  { const v = Math.max(me.vulT || 0, me._vulV || 0); if (v > W.t) add('🫧', '腐蚀 受伤+' + Math.round(STG.spitter.vul.k * 100 - 100) + '%', '#d8ff3a', v - W.t); }
  if (me.ccBrk > 0 && inMech(me)) add('🛡', '破甲', '#ff9a7a', me.ccBrk);
  if (me._kMkV > W.t) add('🎯', '猎印', '#d27aff', me._kMkV - W.t, 1);
  const h = L.join(''); if (h !== el.innerHTML) el.innerHTML = h; }
/* messages */
function uiMsg(t, col) {
  const d = document.createElement('div'); d.textContent = t; if (col) d.style.color = col;
  const L = $('log'); L.appendChild(d); while (L.children.length > 5) L.firstChild.remove();
  setTimeout(() => d.remove(), 6200);
}
// desktop: the keys you can press right now, greyed out when they'd do nothing, lit when they matter
function uiKeys(me) {
  const el = $('keys'); if (!el || INP.touch) return;
  const wi = me.down ? 0 : me.wpn, w = WPN[wi], st = c => c === 1 ? ' class="hot"' : c === 2 ? ' class="warn"' : c === -1 ? ' class="off"' : '';
  let rows;
  if (me.build) rows = [['左键', '放（拖动一排）'], ['右键', '拆'], ['1–9', '选道具（再按换材料）'], ['R', '换材料'], ['X', '拆除模式', me.demo ? 1 : 0], ['Enter', '确认'], ['Esc', '取消'], ['B', '收起道具', 1]];
  else {
    const canRl = me.mag[wi] < magCap(wi) && (w.inf || me.ammo[wi] > 0) && !(me.reloadT > 0), ut = useTarget(me), bench = canCraft(me);
    if (inMech(me)) { const F = fusOf(me), M = mechOf(me), ro = fusRole(me), cd = F ? F.cd : me.mcd || 0; /* (round 40e) in a mech: the mech's own keys, not the gun / grenade / knife ones */
      const MW = [null, '加特林臂', '臂刃', '肩上工蜂', '塔盾（近砸 · 远扔）', '翼下火箭', '肩炮'], atk = F ? (F.v ? MECHS[F.kb].name + ' + ' + MW[F.kp] + ' 一起打' : ro === 'd' ? MECHS[F.kb].name + '普攻（你是驾驶）' : MW[F.kp] + '（你是炮手）') : (M.name || '机甲') + '攻击'; /* (round 43) the partner's half fights with the part it became */
      const sk = F && ro === 'd' && !F.v ? ['G', '合体技归炮手（K 换手）', -1] : ['G', (F ? '合体技「' + fusUltName(F) + '」' : M.sn || '技能') + (cd > 0 ? ' ' + Math.ceil(cd) + 's' : ' · 按住瞄'), cd > 0 ? -1 : 0];
      rows = [['左键', atk], sk, ['H', me.down ? '自救' : '医疗 ×' + me.meds, !me.meds ? -1 : (me.down || me.hp < me.maxHp * 0.4) ? 2 : me.hp >= me.maxHp ? -1 : 0], ['F', ut ? ut.name : '交互', ut ? 1 : 0], ['I', '装备'], ['C', '商店', bench ? 1 : -1]]; }
    else rows = [['左键', '射击'], ['R', '换弹', me.mag[wi] === 0 && canRl ? 2 : canRl ? 0 : -1], ['G', GREN[me.gt || 0].sn + ' ×' + gCount(me, me.gt || 0) + ' 按住瞄', gCount(me, me.gt || 0) ? 0 : -1], ['5–8', '换手雷'],
      ['H', me.down ? '自救' : '医疗 ×' + me.meds, !me.meds ? -1 : (me.down || me.hp < me.maxHp * 0.4) ? 2 : me.hp >= me.maxHp ? -1 : 0],
      ['右键', me.melee === 1 && me.shield ? '盾推 / V' : '刀 / V'], ...(me.shield ? [['X', '换成' + (me.melee === 1 ? '刀' : '盾')]] : []), ['F', ut ? ut.name : '交互', ut ? 1 : 0], ['1–4', '快捷武器'], ['Z', '切回上一把'], ['I', '装备'], ['C', '商店', bench ? 1 : -1], ['B', '道具']];
    if (me.ride && VEH[me.veh] && VEH[me.veh].jet && !inMech(me)) { rows[0] = ['左键', me.jhot ? '机炮过热' : '双联机炮', me.jhot ? -1 : 0]; rows[1] = ['F / T', airborne(me) ? '降落' : '起飞 / 下车', 0]; rows[2] = ['G', '导弹 ×3' + (me.jmcd > 0 ? ' ' + Math.ceil(me.jmcd) + 's' : ''), me.jmcd > 0 ? -1 : 0]; } /* (round 52) the fighter's keys */
    const pil = !me.ride && !(me.pass >= 0) && pillionFor(me);
    if (me.vehs || me.pass >= 0 || pil) rows.push(['T', me.ride || me.pass >= 0 ? '下车' : pil ? '坐后座' : '上' + (VEH[me.veh] ? VEH[me.veh].name : '车'), me.ride || me.pass >= 0 || pil ? 1 : 0]);
    if (me.vehs & (me.vehs - 1)) rows.push(['⇧T', '换一辆车']);
    if (me.ride && MECHS[me.veh] && !(fusOf(me) && inMech(me))) { const E = EVO[me.veh], rdy = E && (me.evo || 0) >= 100 && !me.evoOn; rows.unshift(['X', me.mform !== 1 ? '变成' + MECHS[me.veh].name : me.evoOn ? '变回' + MECHS[me.veh].name + '（长按回载具）' : rdy ? '变回载具 · 长按进化 ' + E.name : '变回载具', rdy ? 2 : 0]); /* (round 38j) */ } /* (round 37) */
    if (inMech(me)) { const F = fusOf(me), many = W.p.filter(q => !q.gone).length > 1, cn = capN(), ask = UI.fusAsk && W.t - UI.fusAsk < FUS.ask; /* (round 40) ; (round 40d) capsules */
      if (F) { if (!F.v) rows.unshift(['K', '换手（现在是' + (fusRole(me) === 'd' ? '驾驶' : '炮手') + '）', 1]); rows.unshift(['X / J', '解除合体']); }
      else if (many || cn) rows.unshift(['J', ask ? '同意合体' : cn && !many ? '合体胶囊：' + MECHS[capNext()].name + (cn > 1 ? '（共 ' + cn + ' 个）' : '') : cn ? '请求合体 · 没人在旁边就用胶囊' : '请求合体', ask || (cn && !many) ? 1 : 0]); }
    if (W.phase === 'day') rows.push(['N', me.ready ? '取消准备' : '准备入夜', me.ready ? 1 : 0]);
  }
  rows.push(['M', '大地图（也可按 Tab）'], ['Q E', '转镜头'], ['Esc', '菜单']);
  const key = (SET.keysOff ? 1 : 0) + rows.map(r => r.join(':')).join('|'); if (UI.keysK === key) return; UI.keysK = key;
  el.classList.toggle('min', !!SET.keysOff);
  el.innerHTML = `<div class="kh"><span>按键</span><span>${SET.keysOff ? '展开 ▾' : '收起 ▴'}</span></div><div class="kg">` + rows.map(([k, t, c]) => `<kbd${st(c)}>${k}</kbd><span${st(c)}>${t}</span>`).join('') + '</div>';
}
function toast(t, col) { const el = $('toast'); el.textContent = t; el.style.color = col || ''; el.classList.add('show'); UI.toastT = 1.6; }
function banner(t, s, col) { $('bnT').textContent = t; $('bnT').style.color = col || ''; $('bnT').classList.toggle('long', t.length > 12); $('bnS').textContent = s || ''; $('banner').classList.add('show'); UI.bannerT = 3.2; }
/* (round 89) a long mode message: the title up to its first ！ (or before a（…）/ ——), the rest as the line under it */
function bannerSplit(t) {
  let k = t.indexOf('！'); if (k > 0 && k < t.length - 1) return [t.slice(0, k + 1), t.slice(k + 1).replace(/^（(.*)）$/, '$1')];
  const m = t.match(/^(.{4,}?)(——|（)(.*)$/); if (m) return [m[1], (m[2] === '（' ? m[3].replace('）', '') : m[3])];
  return [t, ''];
}
function uiMute() { $('muteBtn').textContent = SET.mute ? '🔇' : '🔊'; $('pMute').textContent = '声音：' + (SET.mute ? '关' : '开'); if ($('pQual') && typeof qualLabel === 'function') $('pQual').textContent = qualLabel(); if ($('pFps') && typeof fpsLabel === 'function') $('pFps').textContent = fpsLabel(); }
/* HUD */
function blockIcon(id) {
  const c = document.createElement('canvas'); c.width = 52; c.height = 52; const g = c.getContext('2d'), col = B[id].col || '#888';
  const shade = k => { tmpC.set(col).multiplyScalar(k); return '#' + tmpC.getHexString(); };
  const poly = (pts, f) => { g.fillStyle = f; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const cube = (h) => { poly([[26, 6 + 30 - h], [46, 16 + 30 - h], [26, 26 + 30 - h], [6, 16 + 30 - h]], shade(1.15)); poly([[6, 46 - h], [26, 56 - h], [26, 56], [6, 46]].map(([x, y]) => [x, y - 6]), shade(0.8)); poly([[26, 56 - h], [46, 46 - h], [46, 46], [26, 56]].map(([x, y]) => [x, y - 6]), shade(0.6)); };
  if (B[id].slab) cube(6); else if (B[id].pad) { cube(8); g.fillStyle = '#2a1e0e'; g.font = 'bold 22px sans-serif'; g.fillText('⤒', 16, 36); } else if (B[id].dep) { g.fillStyle = col; g.fillRect(22, 14, 8, 30); if (B[id].lamp) { g.fillStyle = '#ffe9a8'; g.fillRect(16, 8, 20, 9); } else { g.strokeStyle = col; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(14 + k * 12, 36, 7, 0, 7); g.stroke(); } } }
  else if (B[id].stairs) { for (let k = 0; k < 4; k++) { g.fillStyle = shade(1 - k * 0.08); g.fillRect(8 + k * 9, 40 - k * 9, 36 - k * 9, 9 + k * 9); } }
  else cube(28);
  if (id === 8) { g.fillStyle = 'rgba(0,0,0,.45)'; for (let k = 0; k < 3; k++) g.fillRect(14 + k * 9, 20, 3, 22); }
  if (id === 7) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(12, 22, 10, 20); }
  return c;
}
function buildHudStatic() {
  $('resBox').innerHTML = RES.map(r => `<div id="res_${r.k}"><b style="color:${r.col}">0</b><small>${r.name}</small></div>`).join('');
  UI.wbK = '';
  // (round 22) the item bar: one slot per kind of placeable; the same slot again (or the chips above it) switches material
  const bb = $('bbar'); bb.innerHTML = '';
  ITEMS.forEach((g, n) => {
    const b = document.createElement('button'); b.dataset.g = n;
    b.innerHTML = `<span class="k kbd">${n + 1}</span><i class="ic"></i><span class="nm">${g.name}</span><small></small>` + (g.ids.length > 1 ? `<em class="vd">${g.ids.map(() => '·').join('')}</em>` : '');
    b.addEventListener('pointerdown', e => { e.stopPropagation(); selItem(n); });
    bb.appendChild(b);
  });
  const dm = document.createElement('button'); dm.id = 'bDemo'; dm.innerHTML = '<span style="font-size:20px">✕</span><span>拆除</span><small class="kbd">右键 / X</small>';
  dm.addEventListener('pointerdown', e => { e.stopPropagation(); const me = W.p[ME]; me.demo = !me.demo; uiBuildBar(); sfx('click'); }); bb.appendChild(dm);
  const cf = document.createElement('button'); cf.id = 'bConf'; cf.innerHTML = '<span style="font-size:16px">✓✓</span><span>二次确认</span><small></small>';
  cf.addEventListener('pointerdown', e => { e.stopPropagation(); SET.bconf = SET.bconf ? 0 : 1; saveSet(); uiBuildBar(); toast(SET.bconf ? '二次确认：开（先预览，点 ✓ 才建）' : '二次确认：关（点了就建）'); sfx('click'); }); bb.appendChild(cf);
  const ex = document.createElement('button'); ex.id = 'bExit'; ex.innerHTML = '<span style="font-size:18px">↩</span><span>收起</span><small class="kbd">B</small>';
  ex.addEventListener('pointerdown', e => { e.stopPropagation(); toggleBuild(false); }); bb.appendChild(ex);
}
function uiBuildBar() {
  if (W && W.p && W.p[ME] && !PAL.includes(W.p[ME].sel)) W.p[ME].sel = 1; /* (round 39) an old selection of a retired kind */
  if (!W) return; const me = W.p[ME];
  $('bbar').classList.toggle('hidden', !me.build); $('binfo').classList.toggle('hidden', !me.build);
  $('wbar').classList.toggle('hidden', !!me.build);
  const G = UI.gsel = UI.gsel || {};
  $('bbar').querySelectorAll('button[data-g]').forEach(b => { const g = ITEMS[+b.dataset.g], on = !me.demo && itemOf(me.sel) === g, open = g.ids.filter(id => hasBP(id)), id = on ? me.sel : open.includes(G[g.k]) ? G[g.k] : (open[0] || g.ids[0]);
    if (b.dataset.cur !== String(id)) { b.dataset.cur = id; const ic = b.querySelector('.ic'); ic.innerHTML = ''; ic.appendChild(blockIcon(id)); b.querySelector('small').textContent = (g.ids.length > 1 ? B[id].name + ' ' : '') + costText(B[id].cost); const vd = b.querySelector('.vd'); if (vd) vd.innerHTML = g.ids.map(q => q === id ? '●' : '○').join(''); }
    b.classList.toggle('sel', on); b.classList.toggle('na', !affordable(W.res, B[id].cost)); b.classList.toggle('lock', !open.length); });
  uiVariants(me);
  $('bDemo').classList.toggle('sel', !!me.demo);
  $('tBuild').classList.toggle('on', !!me.build); document.body.classList.toggle('building', !!me.build);
  const Bs = B[me.sel];
  const why = BUILD_HOVER && !BUILD_HOVER.ok && BUILD_HOVER.why ? ' · ' + BUILD_HOVER.why : '';
  $('binfo').textContent = (me.demo ? '拆除：点（或拖过）要拆的方块，' + (SET.bconf ? '再点 ✓ 确认，' : '') + '退还一半材料（按血量折算）' : Bs.name + ' · ' + costText(Bs.cost) + ' · ' + Bs.tip + (Bs.hp ? ' · 耐久 ' + Bs.hp : '')) + ' · 建在 ' + (buildL() + 1) + 'F' + why;
  const cf = $('bConf'); if (cf) { cf.classList.toggle('sel', !!SET.bconf); cf.lastElementChild.textContent = SET.bconf ? '开' : '关'; }
}
// the material / variant chips over the item bar (only for slots with more than one)
function uiVariants(me) {
  const el = $('bvar'), g = itemOf(me.sel), show = !!me.build && !me.demo && g.ids.length > 1;
  el.classList.toggle('hidden', !show); if (!show) return;
  const key = me.sel + ':' + g.ids.map(id => (hasBP(id) ? 1 : 0) + (affordable(W.res, B[id].cost) ? 2 : 0)).join(''); if (UI.bvK === key) return; UI.bvK = key;
  el.innerHTML = g.ids.map(id => `<button data-v="${id}" class="${id === me.sel ? 'sel' : ''}${hasBP(id) ? '' : ' lock'}${affordable(W.res, B[id].cost) ? '' : ' na'}"><b>${B[id].name}</b><small>${hasBP(id) ? costText(B[id].cost) : '要蓝图'}</small></button>`).join('');
  el.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); const id = +b.dataset.v; (UI.gsel = UI.gsel || {})[g.k] = id; selBlock(id); }));
}
// the confirm bar floats next to the waiting plan
function uiPlan() {
  const el = $('bconf'); if (!el) return; el.classList.toggle('hidden', !PLAN);
  if (PLAN) { $('bcTxt').textContent = planCost(); el.classList.toggle('demo', !!PLAN.demo); }
}
function uiPlanPos() {
  if (!PLAN) return; const el = $('bconf'), c = PLAN.cells[PLAN.cells.length - 1], [sx, sy] = w2s(c.x + 0.5, c.y + 0.5, (c.L + 1) * FH);
  el.style.left = clamp(sx - el.offsetWidth / 2, 8, VW - el.offsetWidth - 8) + 'px'; el.style.top = clamp(sy - el.offsetHeight - 26, 60, VH - el.offsetHeight - 110) + 'px';
}
/* (round 42b) a partner asked to fuse: a big 同意合体 card (touch has no J), with an 8 s bar */
function fusAskTick() {
  const el = document.getElementById('fusAsk'); if (!el) return;
  const me = W && W.p[ME], w = UI.fusAskW, age = UI.fusAsk ? (W.t - UI.fusAsk) * 1000 : 1e9, on = !!(me && w && age < 8000 && !fusOf(me) && !me.dead && !W.over);
  if (el.classList.contains('hidden') === on) { el.classList.toggle('hidden', !on); if (on) { $('fusAskT').innerHTML = '<b>' + w.n + '</b> 想和你合体'; $('fusAskS').textContent = '「' + w.f + '」 · ' + MECHS[w.kb].name + '（本体）× ' + MECHS[w.kp].name + '（你）'; } }
  if (on) $('fusAskP').style.transform = 'scaleX(' + Math.max(0, 1 - age / 8000).toFixed(3) + ')';
}
// (round 50) while the shop is open: your HP in its header; a hit flashes it (with the damage) and makes the card's edge glow
function shopHurt(d) { const m = $('craft'); if (!m || m.classList.contains('hidden')) return; const now = performance.now();
  UI.shD = (now - (UI.shAt || 0) < 1500 ? UI.shD || 0 : 0) + (d || 0); UI.shAt = now; shopHpTick(); if (now - (UI.shFx || 0) < 250) return; UI.shFx = now; /* every hit counts, the flash at most 4 times a second */
  m.classList.remove('hurt'); void m.offsetWidth; m.classList.add('hurt'); const c = $('shopHp'); if (c) { c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); } shopHpTick(); }
function shopHpTick() { const c = $('shopHp'), me = W && W.p[ME]; if (!c || !me) return; const mech = inMech(me), hp = mech ? Math.round(mhpOf(me) / MECHS[me.veh].hp * 100) : Math.ceil(Math.max(0, me.hp)), mx = mech ? 100 : me.maxHp || 100;
  const recent = performance.now() - (UI.shAt || 0) < 1500 && UI.shD > 0, txt = (me.down ? '倒地！' : (mech ? '装甲 ' + hp + '%' : '血 ' + hp + ' / ' + mx)) + (recent ? '  −' + Math.round(UI.shD) : '');
  if (c.textContent !== txt) c.textContent = txt; c.classList.toggle('lo', me.down || hp < mx * 0.35); }
function hudTick(dt) {
  fusAskTick(); if (!$('craft').classList.contains('hidden')) shopHpTick();
  { const me = W && W.p[ME], lw = !!me && !me.dead && !me.gone && !W.over && (me.down || me.hp < (me.maxHp || 100) * 0.3) && !inMech(me), el = document.getElementById('lowhp'); if (el && el.classList.contains('on') !== lw) el.classList.toggle('on', lw); // (round 34d) low health: red pulsing edges and a heartbeat
    if (lw) { UI.hbT = (UI.hbT || 0) - dt; if (UI.hbT <= 0) { UI.hbT = me.down ? 0.7 : 0.85; sfx('heart'); } } else UI.hbT = 0; }
  uiPlanPos();
  if (UI.toastT > 0 && (UI.toastT -= dt) <= 0) $('toast').classList.remove('show');
  if (UI.bannerT > 0 && (UI.bannerT -= dt) <= 0) $('banner').classList.remove('show');
  UI.hudT -= dt; if (UI.hudT > 0) return; UI.hudT = 0.1;
  if (bigMapOpen() && (UI.bmT = (UI.bmT || 0) + 1) % 3 === 0) drawBigMap();
  uiObjective();
  const me = W.p[ME]; vsHud(me); /* (round 59) */ uiStatus(me); /* (round 90d) */
  // players
  $('pcards').innerHTML = W.p.map(p => {
    const kz = p.zk ? zkKing() : null; if (p.zk) return `<div class="pbar zk${p.i === ME ? '' : ' small'}"><div class="nm"><span>👑 ${p.name}${p.i === ME ? '（你）' : ''}</span><i>${kz ? '尸王 ' + Math.ceil(kz.hp / kz.max * 100) + '%' : '复活中'}</i></div><div class="bar"><i style="width:${kz ? 100 * kz.hp / kz.max : 0}%;background:#a85ad8"></i></div></div>`; /* (round 59) */
    const st = p.gone ? '已离开' : p.dead ? (W.vs === 'duel' ? '复活中 ' + Math.max(0, Math.ceil(p.downT)) + 's' : '阵亡') : p.down ? '倒地 ' + Math.ceil(p.downT) + 's' : !vsSeeP(p) ? '看不见' : Math.ceil(p.hp); if (!vsSeeP(p) && !p.dead) return `<div class="pbar p${p.i % 2} small"><div class="nm"><span>${p.name}</span><i>${st}</i></div><div class="bar"><i style="width:0%"></i></div></div>`; /* (round 64) a hidden opponent: no health shown */
    return `<div class="pbar p${p.i % 2}${p.i === ME ? '' : ' small'}"><div class="nm"><span>${p.name}${p.i === ME && W.p.length > 1 ? '（你）' : ''}</span><i>${st}</i></div><div class="bar"><i style="width:${p.dead || p.gone ? 0 : p.down ? 100 * p.downT / BAL.downTime : 100 * p.hp / p.maxHp}%;${p.down ? 'background:#7a2a24' : ''}"></i></div></div>`;
  }).join('');
  const wi = me.down ? 0 : me.wpn, w = WPN[wi];
  $('wName').textContent = me.build ? '拿着道具' : w.name;
  $('wMag').textContent = me.build ? '' : me.mag[wi];
  $('wRes').textContent = me.build ? '' : '/ ' + (w.inf ? '∞' : me.ammo[wi]);
  const rl = me.reloadT > 0 ? 1 - me.reloadT / WPN[me.reloadW != null ? me.reloadW : wi].reload : me.reloadVis > 0 ? 1 - me.reloadVis / w.reload : me.medT > 0 ? 1 - me.medT / (me.selfRev ? 3 : BAL.healTime) : 0;
  $('wRl').style.width = (rl * 100) + '%';
  if (inMech(me)) { $('iNadeL').textContent = mechOf(me).sn; $('iNade').textContent = (me.mcd || 0) > 0 ? Math.ceil(me.mcd) + 's' : '✓'; } else { $('iNadeL').textContent = GREN[me.gt || 0].sn; $('iNade').textContent = gCount(me, me.gt || 0); } // (round 34) in a mech the grenade key is its skill $('iMed').textContent = me.meds; $('iKill').textContent = me.kills; $('iLife').textContent = me.lives != null ? me.lives : '-';
  { const mw = $('iMechW'), sh = me.ride && MECHS[me.veh]; mw.classList.toggle('hidden', !sh); if (sh) { const M = MECHS[me.veh], im = inMech(me), h = mhpOf(me); const E = EVO[me.veh], ev = Math.floor(me.evo || 0), evs = !E ? '' : me.evoOn ? ' · ' + E.name + ' ' + Math.ceil(ev / 100 * BAL.evoT) + 's' : ' · 进化 ' + (ev >= 100 ? '满（X）' + (ev > 100 ? ' 可变 ' + Math.floor(ev / 100 * BAL.evoT) + 's' : '') : ev + '%'); /* (round 38i) banked time */ /* (round 37) */ $('iMech').textContent = (INP.touch ? '装甲 ' + Math.round(h) + ' · 电 ' + Math.floor(me.bat != null ? me.bat : BAL.mechBat) + (me.mtr > 0 ? ' · 变形中' : '') : M.name + (me.mtr > 0 ? ' · 变形中' : im ? '' : '（X / 变形）') + ' · 装甲 ' + Math.round(h) + '/' + M.hp + ' · 电 ' + Math.floor(me.bat != null ? me.bat : BAL.mechBat) + 's' + (im ? ' · ' + M.sn + ((me.mcd || 0) > 0 ? ' ' + Math.ceil(me.mcd) + 's' : ' 好了') : '')) + evs; /* (round 36b) on touch the skill cooldown lives on the skill key; the line is just hull and energy */ mw.classList.toggle('low', (me.bat || 0) < BAL.mechLow || h < M.hp * 0.25);
    { const F = fusOf(me); if (F) { const ro = fusRole(me); $('iMech').textContent = '「' + fusName(F) + '」' + (F.v ? '胶囊合体 · 剩 ' + Math.max(0, Math.ceil(F.left)) + ' 秒' : ro === 'd' ? '驾驶' : '炮手') + ' · 合体装甲 ' + Math.round(F.hp) + '/' + F.max + ' · 电 ' + Math.floor(me.bat || 0) + (fusFlyKind(F) === 1 ? (F.fly || F.flyL > 0 ? ' · 飞行中 ' + Math.ceil(F.fly ? F.fly.T - F.fly.t : F.flyL) + 's' : ' · 翼能 ' + '▮'.repeat(Math.round((F.wg || 0) * 5)) + '▯'.repeat(5 - Math.round((F.wg || 0) * 5))) : fusFlyKind(F) === 2 ? ' · 滑行 / 每 4 下一道旋风' : '') /* (round 43) */ + (INP.touch ? '' : ' · 合体技 ' + (F.cd > 0 ? Math.ceil(F.cd) + 's' : '好了') + (ro === 'd' && !F.v ? '（炮手放）' : '（G）')); mw.classList.toggle('low', F.hp < F.max * 0.25 || (me.bat || 0) < BAL.mechLow || (F.v && F.left < 8)); } } /* (round 40) fused */ } } // (round 34b) mech line whenever you drive
  { const dv = String(me.ride ? me.veh : 0); if (document.body.dataset.veh !== dv) document.body.dataset.veh = dv; const im = inMech(me) || me.mtr > 0; if (document.body.classList.contains('inmech') !== im) document.body.classList.toggle('inmech', im); } // (round 36b) phones show only the info for what you're riding
  { const sw = $('iShlW'), ht = ownsVeh(me, 6); sw.classList.toggle('hidden', !ht); if (ht) $('iShl').textContent = me.shl || 0; } // (round 31) tank shells
  { const fw = $('iFuelW'), jet = me.veh === 7 && ownsVeh(me, 7), has = ownsVeh(me, 5) || jet; fw.classList.toggle('hidden', !has); if (has) { const f = Math.ceil((jet ? me.jfuel : me.fuel) || 0); $('iFuel').textContent = jet ? f + ' 秒 · 导弹 ' + (me.jmcd > 0 ? Math.ceil(me.jmcd) + 's' : '就绪') + (me.jhot ? ' · 过热' : '') : f + ' 秒 · 弹 ' + (me.gam || 0); fw.style.color = f < BAL.fuelLow || me.jhot ? '#ff7a6a' : airborne(me) ? '#9fe0ff' : ''; } } // (round 29) gyrocopter fuel; (round 52) the fighter's // (round 29) gyrocopter fuel
  uiKeys(me);
  const q = quickList(me), qk = q.join(','); if (UI.wbK !== qk) { UI.wbK = qk;
    $('wbar').innerHTML = q.map((k, j) => `<button data-w="${k}"><span><kbd>${j + 1}</kbd>${WPN[k].name}</span><small id="wb${k}"></small></button>`).join('') + `<i class="wsep"></i><button id="wbMel" class="mel"><span><kbd>X</kbd><b>刀</b></span><small>右键 / V</small></button>` + GREN.map((g, t) => `<button data-g="${t}" class="gr"><span><kbd>${t + 5}</kbd>${g.sn}</span><small id="wg${t}"></small></button>`).join('') + `<button id="wbKit" class="kit"><span><kbd>I</kbd>装备</span><small>换快捷枪</small></button><button id="wbItem" class="kit item"><span><kbd>B</kbd>道具</span><small>墙 · 陷阱 · 跳板</small></button>`;
    $('wbar').querySelectorAll('button[data-w]').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); if (inGame()) act('wpn', +b.dataset.w); }));
    $('wbKit').addEventListener('pointerdown', e => { e.stopPropagation(); openKit(); });
    $('wbItem').addEventListener('pointerdown', e => { e.stopPropagation(); if (inGame()) toggleBuild(true); });
    $('wbMel').addEventListener('pointerdown', e => { e.stopPropagation(); if (inGame()) switchMelee(); });
    $('wbar').querySelectorAll('button[data-g]').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); if (inGame()) setGren(+b.dataset.g); })); }
  { const mb = $('wbMel'), sh = me.melee === 1 && me.shield; mb.querySelector('b').textContent = sh ? '盾' : '刀'; mb.classList.remove('dim'); mb.lastElementChild.textContent = me.shield ? '右键 · X 换' + (sh ? '刀' : '盾') : '右键 / V';
    GREN.forEach((g, t) => { const b = $('wbar').querySelector('[data-g="' + t + '"]'), c = gCount(me, t); b.classList.toggle('sel', t === (me.gt || 0)); b.classList.toggle('dim', !c); $('wg' + t).textContent = '×' + c; }); }
  q.forEach(i => { const b = $('wbar').querySelector('[data-w="' + i + '"]'), w2 = WPN[i]; b.classList.toggle('sel', i === me.wpn); $('wb' + i).textContent = (me.rlBg && me.rlBg[i] > 0 ? '⟳ ' : '') + (w2.inf ? '∞' : me.mag[i] + '/' + me.ammo[i]); });
  if (!q.includes(me.wpn) && !me.build) { const b = $('wbKit'); if (b) b.lastElementChild.textContent = '在用：' + w.name; }
  // phase
  const ph = $('phase');
  if (W.phase === 'day') {
    const m = Math.max(0, Math.ceil(W.clock)); ph.className = '';
    const nl = BAL.nightLv(W.night + 1), up = W.night > 0 && nl > BAL.nightLv(W.night); /* (round 31) the next night's level */
    ph.innerHTML = (UI.phoneTop ? (W.night ? '第' + (W.night + 1) + '夜前' : '白天') : W.night ? '第 ' + (W.night + 1) + ' 夜前' : '第一个白天') + (UI.phoneTop ? `<span class="sub">${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} 后入夜</span>` : `<span class="sub">${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} 后入夜 · 今夜 Lv ${nl}${up ? '（升级）' : ''}</span>`);
  } else if (W.phase === 'night') {
    const left = W.zs.length + (NETROLE === 'guest' ? (W.spawnLeft || 0) : W.spawnQ.length);
    ph.className = isBlood(W.night) ? 'blood' : 'night';
    const rest = Math.max(0, Math.ceil(BAL.nightMin(W.night) - W.nightT));
    ph.innerHTML = (UI.phoneTop ? '第' + W.night + '夜' + (isBlood(W.night) ? '·血月' : '') : '第 ' + W.night + ' 夜 · Lv ' + BAL.nightLv(W.night) + (isBlood(W.night) ? ' · 血月' : '')) + (UI.phoneTop ? `<span class="sub">${rest > 0 ? '天亮 ' + Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0') + ' · ' : ''}剩 ${left}</span>` : `<span class="sub">剩余 ${left} 只${rest > 0 ? ' · 天亮还要 ' + Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0') : ''} · ${W.night}/${BAL.nights}</span>`); /* (round 36d) phones: the time to dawn first, short */
  } else ph.textContent = W.vs ? (vsWonMe() ? '胜利' : '落败') : W.phase === 'win' ? '获救' : '失守'; /* (round 89) versus: from this screen's side */
  // tasks: a one-line summary that opens on tap, and pops open for a few seconds when something changes
  if (UI.tkv !== W.tkv) {
    const changed = UI.tkv != null && UI.tkv >= 0 && W.tasks.some(t => t.done) !== UI.tkDone;
    if (changed && UI.tkv !== -1) UI.tkPing = 1; /* (round 33) never pops open by itself: the pill just flashes */
    UI.tkv = W.tkv; UI.tkDone = W.tasks.some(t => t.done);
    const nd = W.tasks.filter(t => t.done).length;
    const pk = W.perk || {}, have = Object.keys(PERK).filter(k => k !== 'upg' && pk[k] > 0).map(k => PERK[k][0].split(/[：（]/)[0].replace(/上限|次数/, '') + ' Lv' + pk[k]); /* (round 36f) the pill just says 任务; what the tasks already earned is spelled out at the top of the list */
    $('tasks').innerHTML = `<div class="tksum${UI.tkPing ? ' ping' : ''}">任务 ${W.tasks.length} <span>▾</span></div><div class="tklist"><div class="tkhd">做满一档 = 全队永久强化<br>弹头 Lv${W.upg}/${BAL.upgMax}${have.length ? ' · ' + have.join(' · ') : ''}</div>` + W.tasks.map(t => `<div class="tk${t.done ? ' done' : ''}"><i>${t.done ? '✔' : ''}</i><span class="tt">${t.txt}</span><b>${t.done ? '完成' : t.got + '/' + t.need}</b><span class="tr">${t.rt}</span></div>`).join('') + '<span class="tkhide">点这里收起 ▴</span></div>'; UI.tkPing = 0;
  }
  UI.tkOpenT = Math.max(0, (UI.tkOpenT || 0) - dt);
  $('tasks').classList.toggle('open', !!UI.tkPin);
  const rb = $('readyBtn'); rb.classList.toggle('hidden', W.phase !== 'day');
  if (W.phase === 'day') { const n = activeP().filter(p => !p.dead && p.ready).length, tot = activeP().filter(p => !p.dead).length; rb.classList.toggle('on', me.ready); rb.innerHTML = (me.ready ? '已准备' : '准备入夜') + (tot > 1 ? ` ${n}/${tot}` : '') + ' <span class="kbd">(N)</span>'; }
  // resources
  for (const r of RES) { const el = $('res_' + r.k), v = W.res[r.k]; el.firstElementChild.textContent = v; if (UI.resPrev[r.k] != null && v > UI.resPrev[r.k]) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } UI.resPrev[r.k] = v; }
  // prompt
  let ptxt = '', prog = 0;
  if (!me.dead && !me.build && !me.ride && !(me.pass >= 0) && pillionFor(me)) ptxt = (INP.touch ? '点「坐后座」' : '按 T ') + '坐上 ' + pillionFor(me).name + ' 的' + VEH[pillionFor(me).veh].name + '后座（后座能开枪）';
  if (me.dead && W.vs) ptxt = W.vs === 'zk' ? '你被击倒了（' + ((W.obj && W.obj.downs) | 0) + '/' + VS.zk.downs + '）· ' + Math.max(0, Math.ceil(me.downT)) + ' 秒后满血回来，回到离尸王远的地方，6 秒内碰不到你' : '你被击倒了 · ' + Math.max(0, Math.ceil(me.downT)) + ' 秒后复活，枪和弹药补满'; /* (round 89) no teammates or lives in versus */
  else if (me.dead) ptxt = me.lives > 0 ? '你阵亡了 · ' + Math.ceil(me.downT) + ' 秒后在据点复活（还剩 ' + me.lives + ' 次）· 队友带医疗包到你身边按住交互 6 秒能马上救你' : '你阵亡了 · 复活次数用完了 · 只能等队友带医疗包来救你';
  if (!me.dead && !me.build && !me.zk) { /* (round 79) not the king (its soul passes over rocks and boxes) */
    const tgt = useTarget(me), inB = canCraft(me); if (inB && !UI.inB) UI.craftHintT = W.t; UI.inB = inB;
    const key = INP.touch ? '点「交互」' : '按 F ';
    if (tgt) { ptxt = key + tgt.name; prog = me.useT / tgt.t; }
    else if (nearBench(me)) ptxt = (INP.touch ? '点「交互」' : '按 F ') + '打开工作台';
    else if (canCraft(me) && !INP.touch && W.t - (UI.craftHintT || -99) < 4) ptxt = '在建筑里：按 C 逛商店（枪、弹药、道具、载具）';
    else if (!me.meds && W.p.some(q => q !== me && q.dead && !q.gone && q.L === me.L && Math.hypot(q.x - me.x, q.y - me.y) < 1.6)) ptxt = '要有医疗包才能把队友救回来（搜背包、柜子，或在「商店」里买）';
    if (me.down) ptxt = me.meds > 0 ? (INP.touch ? '点「医疗」' : '按 H ') + '用医疗包自救' : (W.p.length > 1 ? '等待队友来扶你…' : '');
    if (me.medT > 0 && me.selfRev) { ptxt = '正在自救…'; prog = 1 - me.medT / 3; }
  }
  if (INP.touch) {
    const sh = $('stickHint'), on = INP.move.id == null && !me.dead && !panelOpen();
    sh.classList.toggle('on', on);
    if (on) { const R = STICK_R(), x = Math.max(R + 22, Math.min(VW * 0.16, 170)), y = VH - Math.max(R + 40, Math.min(VH * 0.24, 190)); sh.style.left = x + 'px'; sh.style.top = y + 'px'; sh.style.width = sh.style.height = R * 2 + 'px'; }
    const tgt = !me.dead && !me.build && !me.down ? useTarget(me) : null, bench = !tgt && !me.build && canCraft(me);
    $('tCraft').classList.toggle('hidden', !canCraft(me) || !!me.build); $('tKit').classList.toggle('hidden', !!me.build || !!me.dead); const pil = !me.ride && !(me.pass >= 0) && pillionFor(me), tr = $('tRide');
    tr.classList.toggle('hidden', !(me.vehs || me.pass >= 0 || pil) || !!me.build); tr.classList.toggle('on', !!me.ride || me.pass >= 0);
    tr.textContent = me.ride && airborne(me) ? '降落' : me.ride || me.pass >= 0 ? '下车' : pil ? '坐后座' : (VEH[me.veh] ? VEH[me.veh].name : '载具');
    // (round 22) the context key on the ring: what F would do, else get off / jump
    const u = $('tUse'), useOK = tgt && !(me.ride && !(VEH[me.veh] && VEH[me.veh].search)); u.classList.toggle('hidden', !!me.dead);
    u.classList.toggle('hot', !!useOK); u.style.setProperty('--p', useOK ? clamp(me.useT / tgt.t, 0, 1) : 0);
    u.classList.toggle('dim', !useOK && !(me.ride || me.pass >= 0)); u.classList.remove('heal');               // (round 23c) the medkit has its own key again
    u.firstElementChild.textContent = useOK ? (INP.useLatch ? '再点停' : '交互') : ''; u.lastElementChild.textContent = useOK ? shortUse(tgt.name) : me.ride && airborne(me) ? '降落' : me.ride || me.pass >= 0 ? '下车' : '交互';
    if (useOK) ptxt = tgt.name + (INP.useLatch ? ' · 进行中' : ''); else if (me.down && me.meds > 0) ptxt = '点「自救」用医疗包站起来';
    const md = $('tMed'), canMed = me.meds > 0 && !me.dead && me.medT <= 0 && (me.down || me.hp < me.maxHp); // (round 23c) its own key left of the context key
    md.classList.toggle('hidden', !!me.dead); /* (round 36b) usable on a vehicle / in a mech too (it was hidden there, so mid-fight on a bike you couldn't heal) */ md.classList.toggle('dim', !canMed); md.classList.toggle('hot', canMed && (me.down || me.hp < me.maxHp * 0.7));
    md.firstElementChild.textContent = me.down ? '自救' : '医疗'; $('tMedN').textContent = '×' + me.meds;
    $('tWpn').firstElementChild.textContent = w.sn || w.name; $('tWpn').lastElementChild.textContent = w.inf ? '∞' : me.mag[wi] + '/' + me.ammo[wi];
    $('tWpn').classList.toggle('dim', me.down || me.owned.filter(Boolean).length < 2);
    if (inMech(me) && (W.p.filter(q => !q.gone).length > 1 || capN() || (fusOf(me) && fusOf(me).v))) { const F = fusOf(me), ask = UI.fusAsk && W.t - UI.fusAsk < FUS.ask, solo = W.p.filter(q => !q.gone).length < 2; $('tWpn').firstElementChild.textContent = F ? (F.v ? '解除' : '换手') : ask ? '同意' : '合体'; $('tWpn').lastElementChild.textContent = F ? (F.v ? '剩 ' + Math.max(0, Math.ceil(F.left)) + 's' : fusRole(me) === 'd' ? '驾驶' : '炮手') : ask ? '合体' : solo ? '胶囊×' + capN() : ''; /* (round 40d) */ $('tWpn').classList.toggle('dim', false); $('tWpn').classList.toggle('hot', !!ask); $('tWpn').dataset.g = F ? (F.v ? '点=解除合体' : '点=换手') : ask ? '点=同意合体' : '点=合体'; } else if ($('tWpn').dataset.g !== '点=换枪 · 拖=选枪') $('tWpn').dataset.g = '点=换枪 · 拖=选枪'; /* (round 42b) the guide label follows what the key does */ /* (round 40) in a mech the weapon key asks / agrees to fuse, then swaps roles */
    const gt = me.gt || 0, im = inMech(me), FN = im && fusOf(me), fnOff = FN && fusRole(me) === 'd' && !FN.v, mc = FN ? FN.cd : me.mcd || 0, jt = !im && jetRide(me), gc = im ? (fnOff ? '炮手' : mc > 0 ? Math.ceil(mc) : '✓') : jt ? (me.jmcd > 0 ? Math.ceil(me.jmcd) : '×3') : gCount(me, gt), tn = $('tNade'), lb = FN ? '合体技' : im ? mechOf(me).sn : jt ? '导弹' : GREN[gt].sn; $('tNadeN').textContent = gc; tn.classList.toggle('empty', im ? mc > 0 || !!fnOff : jt ? me.jmcd > 0 : !gc); /* (round 54) on the fighter this key fires the missiles */ { const g0 = jt ? '点=导弹锁最近 3 个目标 · 拖=选区域' : '点=扔向尸堆 · 拖=瞄准'; if (tn.dataset.g !== g0) tn.dataset.g = g0; if (jt) { $('tWpn').firstElementChild.textContent = '机炮'; $('tWpn').lastElementChild.textContent = me.jhot ? '过热' : Math.round(clamp((me.jheat || 0) / BAL.jetHeat, 0, 1) * 100) + '%'; } } /* (round 40e) fused: the combined skill (the co-op driver can't fire it) */ if (tn.firstChild.nodeValue !== lb) tn.firstChild.nodeValue = lb; // (round 24) shows the picked grenade type
    const sv = $('tShove'), svm = fusOf(me) && inMech(me) ? 'f' /* (round 40e) fused: this key splits */ : me.ride && MECHS[me.veh] ? (me.mform === 1 ? (me.evoOn ? 'r' : (me.evo || 0) >= 100 && EVO[me.veh] ? 'e' : 'b') : 'x') : String(me.melee === 1 && me.shield ? 1 : 0); if (sv.dataset.m !== svm) { sv.dataset.m = svm; sv.textContent = svm === 'f' ? '解除合体' : svm === 'x' ? '变形' : svm === 'b' ? '变回' : svm === 'e' ? '变回 · 长按进化' : svm === 'r' ? '复原' : svm === '1' ? '盾' : '刀'; } sv.classList.toggle('evo', svm === 'e'); sv.style.setProperty('--ev', me.ride && me.mform === 1 && !me.evoOn ? Math.min(100, me.evo || 0) + '%' : '0%'); /* (round 37) tap = 进化 / 复原, hold = back to the vehicle; the button fills up with the meter */ sv.classList.toggle('sw', !!me.shield && !me.ride); sv.classList.toggle('xf', !!me.ride); // (round 34b) driving: the melee key transforms
    $('tFire').style.setProperty('--rl', rl);
    $('tLLbl').textContent = ((me.build && BUILD_HOVER ? BUILD_HOVER.L : buildL()) + 1) + 'F';
  }
  if (!ptxt && me.edgeK && !me.dead) ptxt = me.edgeK === 1 ? '继续往前走 · 下楼梯' : '继续推 · 从这里跳下去';
  $('prompt').classList.toggle('hidden', !ptxt); $('pTxt').textContent = ptxt; $('pPr').style.width = clamp(prog, 0, 1) * 100 + '%';
  $('prompt').querySelector('.pr').style.display = prog > 0 ? '' : 'none';
  if (me.build) uiBuildBar();
  uiView();
}
// a short label for the round context key ('搜索汽车残骸' -> '搜索')
function shortUse(n) { const m = n.match(/^(搜索|扶起|用医疗包救回|砍树|采石|拆废铁|搬原木|砍灌木|启动|打开|装填|拆)/); return m ? (m[1] === '用医疗包救回' ? '救人' : m[1]) : n.slice(0, 4); }
function uiView() {
  if (!W) return; const vl = viewL();
  $('vLbl').textContent = (VIEW.auto && vl >= ML - 1 ? '全部' : (vl + 1) + 'F') + ' ' + (VIEW.auto ? '自动' : '手动');
  $('vAuto').classList.toggle('on', VIEW.auto);
}
/* craft */
function openCraft() {
  if (W && (W.vs === 'duel' || zkMe())) { toast(zkMe() ? '尸王没有商店：技能只看冷却' : '对战模式没有商店：倒下复活时枪和弹药会补满'); return; } /* (round 59) */
  if (!W || W.over) return; const me = W.p[ME];
  if (!canCraft(me)) { toast('进到任何建筑里（或回营地）才能逛商店'); return; }
  renderCraft(); $('craft').classList.remove('hidden'); sfx('click');
}
function closeCraft() { $('craft').classList.add('hidden'); $('stip').classList.add('hidden'); }
document.addEventListener('pointerdown', e => { const b = document.getElementById('stip'); if (b && !b.classList.contains('hidden') && !b.contains(e.target)) b.classList.add('hidden'); }, true); // (round 36f) the detail card closes on any tap outside it
// (round 22) the shop: tabs by kind; a gun and its ammo share one card; vehicles have their own tab
const SHOP_TABS = [['shop', '商店'], ['bp', '蓝图图鉴']]; /* (round 47) */ const SHOP_TABS_OLD = [['gun', '武器 · 道具'], ['veh', '载具'], ['bp', '蓝图']]; /* (round 40e) 蓝图: what you have found and what is still out there */ // (round 36f) weapons and grenades share one tab (medkit first); the 强化 tab is gone
function shopBuy(c) {
  const me = W.p[ME], why = craftBlocked(me, c);
  if (why) { toast(why, '#ff8a7a'); sfx('deny'); return; }
  act('craft', c.id); sfx('click');
  if (NETROLE === 'guest') { for (const k in c.cost) W.res[k] -= c.cost[k]; if (c.wpn) me.owned[c.wpn] = 1; if (c.shield) { me.shield = 1; me.melee = 1; UI.meleeT = performance.now() + 600; } if (c.veh) { me.vehs = (me.vehs || 0) | 1 << c.veh; me.veh = c.veh; } if (c.shield) me.shield = BAL.shieldHp; }
  setTimeout(() => { if (!$('craft').classList.contains('hidden')) renderCraft(); }, NETROLE === 'guest' ? 250 : 0);
}
// (round 36f) long-press (or right-click) a shop card for what it does; a vehicle's card also sets it as the default
function shopTip(k, el) {
  const t = UI.stips && UI.stips[k], box = $('stip'); if (!t) return;
  box.innerHTML = `<b>${t.t}</b><div class="stx">${t.d}</div>${t.v != null ? `<button class="sbtn vdef2" data-v="${t.v}"><b>设为默认载具</b><span>T 就上这辆</span></button>` : ''}<i>点别处关闭</i>`;
  box.classList.remove('hidden'); const r = el.getBoundingClientRect(), pr = box.parentElement.getBoundingClientRect(); box.style.top = Math.max(4, Math.min(pr.height - box.offsetHeight - 4, r.bottom - pr.top + 4)) + 'px';
  const vb = box.querySelector('.vdef2'); if (vb) vb.onclick = () => { const me = W.p[ME], v = +vb.dataset.v; act('vdef', v); if (NETROLE === 'guest') me.veh = v; sfx('click'); box.classList.add('hidden'); setTimeout(renderCraft, NETROLE === 'guest' ? 250 : 0); };
  sfx('click');
}
function shopTipWire() {
  for (const el of $('clist').querySelectorAll('[data-k]')) {
    let tm = 0, x0 = 0, y0 = 0; const k = el.dataset.k, stop = () => { clearTimeout(tm); tm = 0; };
    el.addEventListener('pointerdown', e => { if (e.button > 0) return; x0 = e.clientX; y0 = e.clientY; stop(); tm = setTimeout(() => { tm = 0; UI.stipEat = performance.now(); shopTip(k, el); }, 420); });
    el.addEventListener('pointermove', e => { if (tm && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); });
    el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop); el.addEventListener('pointerleave', stop);
    el.addEventListener('contextmenu', e => { e.preventDefault(); shopTip(k, el); });
    el.addEventListener('click', e => { if (performance.now() - (UI.stipEat || 0) < 600) { e.stopPropagation(); e.preventDefault(); } }, true); // the long press must not also buy
  }
}
/* (round 50) shop icons: small hand-drawn SVGs (32×32) so every row reads at a glance */
const SICO = (() => {
  const S = b => `<svg viewBox="0 0 32 32" aria-hidden="true">${b}</svg>`;
  const gren = (body, mark) => `<ellipse cx="16" cy="19.5" rx="9" ry="9.5" fill="${body}" stroke="rgba(0,0,0,.45)" stroke-width="1"/>${mark}<rect x="12.5" y="6.5" width="7" height="5" rx="1.2" fill="#9aa1a8" stroke="#5c636a" stroke-width=".8"/><path d="M19 8 Q25 9 24.5 17" fill="none" stroke="#c9ced3" stroke-width="2.2" stroke-linecap="round"/><circle cx="10.5" cy="7.5" r="2.8" fill="none" stroke="#e2e5e8" stroke-width="1.6"/>`;
  const shell = (x, y) => `<rect x="${x}" y="${y}" width="7" height="15" rx="1.6" fill="#d23b33" stroke="#7d1b16" stroke-width=".8"/><rect x="${x}" y="${y + 3}" width="7" height="1.4" fill="rgba(0,0,0,.18)"/><rect x="${x - .6}" y="${y + 13}" width="8.2" height="5" rx="1" fill="#e2b04a" stroke="#8a6418" stroke-width=".8"/>`;
  const round = (x, y, h) => `<path d="M${x} ${y + 6} Q${x} ${y} ${x + 2.5} ${y - 1} Q${x + 5} ${y} ${x + 5} ${y + 6} Z" fill="#c8733c" stroke="#6d3a15" stroke-width=".7"/><rect x="${x}" y="${y + 6}" width="5" height="${h}" rx=".8" fill="#e6b54a" stroke="#8a6418" stroke-width=".7"/>`;
  const capsule = c => `<g transform="rotate(-35 16 16)"><rect x="5" y="10" width="22" height="12" rx="6" fill="#f1f3f5" stroke="rgba(0,0,0,.5)" stroke-width="1"/><path d="M11 10 H16 V22 H11 A6 6 0 0 1 11 10 Z" fill="${c}"/><rect x="7.5" y="12" width="9" height="2.4" rx="1.2" fill="rgba(255,255,255,.55)"/></g><circle cx="25" cy="7" r="2" fill="${c}" opacity=".85"/><circle cx="6.5" cy="26" r="1.4" fill="${c}" opacity=".7"/>`;
  const I = {
    med: S(`<rect x="4" y="9" width="24" height="18" rx="3" fill="#f3f3ef" stroke="#a9a99f" stroke-width="1"/><rect x="12" y="5" width="8" height="5" rx="1.5" fill="none" stroke="#c9c9c0" stroke-width="2"/><rect x="14" y="11.5" width="4" height="13" rx=".6" fill="#e0333a"/><rect x="9.5" y="16" width="13" height="4" rx=".6" fill="#e0333a"/>`),
    nade: S(gren('#5f7d3b', `<path d="M8 17 H24 M7.5 21.5 H24.5 M9 26 H23" stroke="rgba(0,0,0,.35)" stroke-width="1.3"/><path d="M16 10.5 V28.5" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/>`)),
    gslow: S(gren('#2f86d6', `<g stroke="#e9f6ff" stroke-width="1.6" stroke-linecap="round"><path d="M16 14 V25"/><path d="M11.3 16.8 L20.7 22.2"/><path d="M20.7 16.8 L11.3 22.2"/></g>`)),
    gsmoke: S(`<rect x="9.5" y="11" width="13" height="17" rx="2.5" fill="#8b949c" stroke="#4d555c" stroke-width="1"/><rect x="9.5" y="15" width="13" height="2" fill="#d9dde0"/><rect x="13" y="7.5" width="6" height="4" rx="1" fill="#6b737a"/><circle cx="9" cy="7" r="3.4" fill="#dfe3e6" opacity=".9"/><circle cx="14" cy="4.6" r="3" fill="#eef0f2" opacity=".9"/><circle cx="21" cy="6" r="3.6" fill="#d3d8dc" opacity=".9"/>`),
    gblast: S(gren('#d4502a', `<path d="M16 13.5 L17.6 17.6 L21.8 17.8 L18.5 20.4 L19.7 24.6 L16 22.2 L12.3 24.6 L13.5 20.4 L10.2 17.8 L14.4 17.6 Z" fill="#ffd34a" stroke="#8a3a10" stroke-width=".6"/>`)),
    w1: S(shell(7, 5) + shell(17.5, 9)),
    w2: S(round(5, 8, 15) + round(13.5, 6, 17) + round(22, 8, 15)),
    w3: S(`<path d="M13.5 13 L14.2 6 Q16 1.5 17.8 6 L18.5 13 Z" fill="#c8733c" stroke="#6d3a15" stroke-width=".8"/><path d="M13 13 H19 L20 16 H12 Z" fill="#d9a640"/><rect x="12" y="16" width="8" height="13" rx="1" fill="#e6b54a" stroke="#8a6418" stroke-width=".8"/><rect x="12" y="25.5" width="8" height="1.3" fill="rgba(0,0,0,.25)"/>`),
    w4: S(`<path d="M7 25 L23.5 8.5" stroke="#8a5a2b" stroke-width="2.6" stroke-linecap="round"/><path d="M27.5 4.5 L20.2 7.6 L24.4 11.8 Z" fill="#cfd6dc" stroke="#5c646b" stroke-width=".8"/><path d="M8.5 23.5 L3.5 22.2 L6 19 Z M8.5 23.5 L9.8 28.5 L13 26 Z" fill="#5fbf6a" stroke="#2c6a33" stroke-width=".7"/>`),
    w5: S(`<rect x="6" y="9" width="20" height="19" rx="2.5" fill="#c9352d" stroke="#6e1612" stroke-width="1"/><path d="M10 9 V6 H19 V9" fill="none" stroke="#6e1612" stroke-width="2"/><rect x="21" y="5" width="4" height="5" rx="1" fill="#8b949c"/><path d="M16 13 C20 17 20.5 20.5 18.5 23.5 C17.8 21.5 16.6 20.8 16 20.2 C15.4 21.6 14.2 22.4 13.5 23.6 C11.5 20.5 12.6 16.5 16 13 Z" fill="#ffcf3a" stroke="#ff8a1e" stroke-width="1"/>`),
    w6: S(`<path d="M9 17 Q9 6 16 5 Q23 6 23 17 Z" fill="#6f7f3a" stroke="#38401b" stroke-width=".9"/><rect x="9" y="13.5" width="14" height="2.4" fill="#f0d23a"/><rect x="8.5" y="17" width="15" height="11" rx="1.5" fill="#e0b04a" stroke="#8a6418" stroke-width=".9"/><rect x="8.5" y="25" width="15" height="1.4" fill="rgba(0,0,0,.25)"/>`),
    rgyro: S(`<path d="M3 8 H29" stroke="#c9d0d6" stroke-width="2" stroke-linecap="round"/><rect x="15" y="8" width="2" height="4" fill="#7a838b"/><path d="M8 17 Q8 11.5 15 11.5 H18 Q23 11.5 23 17 Q23 21 18 21 H12 Q8 21 8 17 Z" fill="#4f8a4a" stroke="#22421f" stroke-width="1"/><path d="M17.5 13 Q21.5 13 21.5 17 H17.5 Z" fill="#a9e3ff" opacity=".85"/><path d="M8.5 16 L2.5 14.5 V18.5 Z" fill="#4f8a4a" stroke="#22421f" stroke-width=".8"/><path d="M10 24.5 H23 M12 21 V24.5 M20 21 V24.5" stroke="#555d63" stroke-width="1.6" fill="none" stroke-linecap="round"/>`),
    rjet: S(`<path d="M16 3 L18.2 11 L28 18.5 V21 L18 18.5 L17.4 25 L21 27.5 V29 L16 28 L11 29 V27.5 L14.6 25 L14 18.5 L4 21 V18.5 L13.8 11 Z" fill="#c3cad3" stroke="#3a424c" stroke-width="1" stroke-linejoin="round"/><path d="M16 6 L17.2 11 H14.8 Z" fill="#7fd0ff"/><path d="M4 18.5 L7 18 M28 18.5 L25 18" stroke="#d03a2a" stroke-width="1.6"/><path d="M14.3 29 L16 31.5 L17.7 29 Z" fill="#7fd8ff"/>`), /* (round 52) */
    rtank: S(`<rect x="3.5" y="19" width="25" height="8" rx="4" fill="#3a4030" stroke="#1d2018" stroke-width="1"/><g fill="#7a8466"><circle cx="8" cy="23" r="2"/><circle cx="13.3" cy="23" r="2"/><circle cx="18.7" cy="23" r="2"/><circle cx="24" cy="23" r="2"/></g><rect x="5" y="15" width="22" height="5" rx="1.5" fill="#6d7a45" stroke="#333a20" stroke-width=".9"/><path d="M10 15 Q10 10 16 10 Q21 10 21 15 Z" fill="#7f8d52" stroke="#333a20" stroke-width=".9"/><rect x="20" y="11.3" width="10" height="2.4" rx="1" fill="#59633a" stroke="#333a20" stroke-width=".7"/>`),
    rmech: S(`<rect x="15" y="2.5" width="2" height="5" fill="#8b949c"/><circle cx="16" cy="2.6" r="1.6" fill="#ff5a4a"/><rect x="6" y="7" width="20" height="17" rx="4" fill="#9aa5b1" stroke="#4a525a" stroke-width="1"/><rect x="9" y="11.5" width="14" height="5.5" rx="2.5" fill="#1d2630"/><rect x="10.5" y="13" width="11" height="2.5" rx="1.2" fill="#5ee0ff"/><rect x="11" y="19.5" width="10" height="2" rx="1" fill="#5c656e"/><rect x="3" y="12" width="3" height="7" rx="1" fill="#6f7a85"/><rect x="26" y="12" width="3" height="7" rx="1" fill="#6f7a85"/><path d="M10 24 L8 29 H24 L22 24 Z" fill="#7a8591" stroke="#4a525a" stroke-width=".8"/>`),
    bp: S(`<rect x="7" y="5" width="21" height="22" rx="1.5" fill="#2f6fb5" stroke="#173e6a" stroke-width="1"/><g stroke="rgba(255,255,255,.35)" stroke-width=".7"><path d="M7 10.5 H28 M7 16 H28 M7 21.5 H28 M12.5 5 V27 M18 5 V27 M23.5 5 V27"/></g><path d="M11 22 L15 12 L19 18 L22 14 L25 22 Z" fill="none" stroke="#e8f3ff" stroke-width="1.4" stroke-linejoin="round"/><rect x="3.5" y="4" width="5" height="24" rx="2.5" fill="#5d93d1" stroke="#173e6a" stroke-width="1"/>`),
    arm: S(`<path d="M6 7 L12 4.5 Q16 7 20 4.5 L26 7 L25 17 Q24 24.5 16 28.5 Q8 24.5 7 17 Z" fill="#9aa5b1" stroke="#454d55" stroke-width="1.1"/><path d="M16 7.5 V26" stroke="#5c656e" stroke-width="1.2"/><path d="M10 12 H22 M10.5 17 H21.5" stroke="#d7dde2" stroke-width="1.2"/>`),
  };
  [null, '#4fc3f7', '#ef4b4b', '#f5c542', '#a7b3bf', '#6fdc8c', '#e08a3a', '#7fd8ff'].forEach((c, k) => { if (c) I['cap' + k] = S(capsule(c)); });
  return k => I[k] ? `<i class="sico">${I[k]}</i>` : '';
})();
// (round 50) a row's 买满: the cost of filling just this one (hidden once it's full)
function maxBtn(id, cnt) { const me = W.p[ME]; if (!me) return ''; /* cnt: show how many it makes, not the cost (capsules: all the same price, shown in the heading) */
  if (id.startsWith('cap')) { if (capCount(+id.slice(3)) >= BAL.capMax) return ''; } else { const c = CRAFT.find(x => x.id === id), why = c && craftBlocked(me, c); if (!c || (why && why !== '材料不足')) return ''; }
  const plan = buyAll(me, true, [id]), n = Object.keys(plan.got).length;
  return `<button class="sbtn smax${n ? '' : ' no'}" data-max="${id}"><b>买满</b><span>${!n ? '不够' : cnt ? '做 ' + Object.values(plan.got).reduce((a, b) => a + b, 0) + ' 个' : costText(plan.spent)}</span></button>`; }
// a vehicle row's button: left out when it can't do anything (full tank, armour whole, battery full)
function shopBtnV(c, label) { const why = craftBlocked(W.p[ME], c); return why && why !== '材料不足' ? '' : shopBtn(c, label); }
function shopBtn(c, label) {
  const me = W.p[ME], why = craftBlocked(me, c), hard = why && why !== '材料不足';
  return `<button class="sbtn${why ? ' no' : ''}" data-c="${c.id}" ${hard ? 'disabled' : ''}><b>${label || c.name}</b><span>${hard ? why : (Object.keys(c.cost).length ? costText(c.cost) : '免费') + (why ? ' · 不够' : '')}</span></button>`;
}
// (round 40e) the blueprint book: every blueprint in this mode, grouped, each found (✓) / found but not installed (待装) / not found yet
function bpProgress() {
  const me = W.p[ME], sg = isSiege(), up = upgOn(), pend = b => (W.bps || []).filter(x => x === b).length, sec = [];
  const chip = (name, st, sub) => `<span class="bpc ${st}">${st === 'ok' ? '✓ ' : st === 'pd' ? '◆ ' : ''}${name}${sub ? '<i>' + sub + '</i>' : ''}</span>`;
  const add = (title, from, chips, n, tot, note) => sec.push({ title, from, chips, n, tot, note });
  // buildings + vehicles: 尸城求生 has its own list; elsewhere only vehicles need one
  if (sg) { const got = W.obj && W.obj.bp || [];
    add('建造', '开局自带 ' + BP_BASE.length + ' 种；其余在图纸箱必掉，其它箱子偶尔掉', BP_BASE.map(k => chip(bpName(k), 'ok', '自带')).join('') + BP_LIST.filter(k => typeof k === 'number').map(k => chip(bpName(k), got.includes(k) ? 'ok' : 'no')).join(''), BP_LIST.filter(k => typeof k === 'number' && got.includes(k)).length, BP_LIST.filter(k => typeof k === 'number').length);
    add('载具（能变机甲）', '同上；找到就自动造好，人人都有', VSTART.map(k => chip(bpName(k), 'ok', '自带')).join('') + BP_LIST.filter(k => typeof k === 'string').map(k => chip(bpName(k), got.includes(k) ? 'ok' : 'no')).join(''), VSTART.length + BP_LIST.filter(k => typeof k === 'string' && got.includes(k)).length, VSTART.length + BP_LIST.filter(k => typeof k === 'string').length); }
  else { const ks = VEH.filter(v => v).map(v => v.k), has = k => !W.vbp || W.vbp.includes(k);
    add('载具（能变机甲）', '开局有 3 种（默认三轮 + 摩托 + 旋翼机，可在模式里换）；其余搜东西时偶尔掉。找到就自动造好，人人都有（这个模式造建筑不要蓝图）', ks.map(k => chip(bpName(k), has(k) ? 'ok' : 'no')).join(''), ks.filter(has).length, ks.length); }
  { const gl = GUN_BP(), hasG = k => (W.gbp || []).includes(k) || me.owned[k]; /* (round 47) guns come from blueprints now */
    add('枪械', '手枪、霰弹枪、弩开局就有；其余搜东西时找蓝图（约 15%，最多 7 次必出，便宜的先出），找到就自动造好，人人一把', gl.map(k => chip(WPN[k].name, hasG(k) ? 'ok' : 'no')).join(''), gl.filter(hasG).length, gl.length); }
  if (up) {
    const lvChips = (n, cur, pk, nm) => [1, 2, 3].map(lv => chip('Lv' + lv + ' ' + nm(lv), lv <= cur ? 'ok' : lv <= cur + pend(pk) ? 'pd' : 'no')).join('');
    const mk = MIDS, mg = mk.map(v => `<div class="bprow"><b>${MECHS[v].name}</b>${lvChips(v, mlvOf(v), 'm' + v, lv => mupName(v, lv))}</div>`).join('');
    add('机甲强化', '搜东西时约 10% 出一张图纸（最多 10 次必出；先出载具和等身装甲，都齐了再多出强化 / 改装），找到后在 商店 → 改装图纸 用材料装上', mg, mk.reduce((a, v) => a + Math.min(3, mlvOf(v) + pend('m' + v)), 0), mk.length * 3);
    const gk = WPN.map((w, k) => k), gg = gk.map(k => `<div class="bprow"><b>${WPN[k].name}</b>${lvChips(k, wlvOf(k), 'g' + k, lv => gunUpName(k, lv))}</div>`).join('');
    add('枪械改装', '同上，在 商店 → 改装图纸 里装上', gg, gk.reduce((a, k) => a + Math.min(3, wlvOf(k) + pend('g' + k)), 0), gk.length * 3);
    add('等身装甲（你自己，3 套 × 3 件）', '搜东西时和载具蓝图一起优先出，谁找到就归谁（不用来商店），在「装备」（I）里换；同一套 3 件凑齐合成一整套，有套装能力', ASETS.map((S, s) => `<div class="bprow"><b>${S.n}</b>` + S.parts.map((q, sl) => chip(ASLOT[sl] + ' · ' + q.n, armHas(me, s * 3 + sl) ? 'ok' : pend('a' + (s * 3 + sl)) ? 'pd' : 'no')).join('') + '</div>').join(''), ARM.filter((a, k) => armHas(me, k) || pend('a' + k)).length, ARM.length); /* (round 53) */
  } else add('强化图纸', '', '', 0, 0, '这个模式关掉了强化图纸（模式选择里能打开）');
  const cn = capN(), cc = CAPIDS.map(v => pend('c' + v)).map((n, i) => n ? chip(MECHS[i + 1].name + ' ×' + n, 'ok') : '').join('');
  add('合体胶囊（用掉就没了）', '在 商店 → 合体胶囊 里用材料合成（' + costText(BAL.capCost) + '，只能合成你已有的机甲），每种最多带 ' + BAL.capMax + ' 个；在机甲里按 J 用：单人合体 ' + BAL.capT + ' 秒，双人 ' + BAL.capT2 + ' 秒（同一时间只能有一台合体机甲）', cc || '<span class="bpc no">身上没有</span>', cn, BAL.capMax * 6, '');
  const N = sec.reduce((a, q) => a + (q.title.startsWith('合体胶囊') ? 0 : q.n), 0), T = sec.reduce((a, q) => a + (q.title.startsWith('合体胶囊') ? 0 : q.tot), 0);
  return `<div class="bpbook"><div class="bptot"><b>蓝图收集 ${N} / ${T}</b><span><span class="bpc ok">✓ 有了</span><span class="bpc pd">◆ 找到了还没装</span><span class="bpc no">没找到</span></span></div>`
    + sec.map(q => `<div class="bpsec"><div class="bph"><b>${q.title}</b>${q.tot ? `<em>${q.n} / ${q.tot}</em>` : ''}</div>${q.from ? `<div class="bpf">${q.from}</div>` : ''}${q.note ? `<div class="bpf">${q.note}</div>` : ''}<div class="bpg">${q.chips}</div></div>`).join('') + '</div>';
}
function capList() { // (round 40d) the fusion capsules you carry; J uses the first, a button moves another to the front
  if (!capSolo()) return ''; /* (round 43) */
  return capMake() + (W.bps || []).map((b, k) => [b, k]).filter(([b]) => b[0] === 'c').map(([b, k], i) => { const n = +b.slice(1);
    return `<div class="sres bpr"><b>胶囊</b><span>${MECHS[n].name}合体胶囊（在机甲里按 J：它从天而降变成${FUS_MOD[n]}，和你合体 ${BAL.capT} 秒）${i ? '' : ' · 下一个用它'}</span>${i ? `<button class="sbtn" data-bi="${k}"><b>先用这个</b><span>免费</span></button>` : ''}</div>`; }).join(''); }
// (round 46) make a capsule of a mech you own: one button each, greyed when you can't afford it or carry the maximum
function capMake() { const me = W.p[ME]; if (!me || !(me.vehs & VMASK)) return ''; const n = capN(), full = n >= BAL.capMax, ok = affordable(W.res, BAL.capCost);
  const bt = CAPIDS.filter(v => ownsVeh(me, v)).map(v => `<button class="sbtn${ok && !full ? '' : ' no'}" data-cap="${v}"><b>${MECHS[v].name}</b><span>${costText(BAL.capCost)}</span></button>`).join('');
  UI.stips = UI.stips || {}; UI.stips.rcap = { t: '合成合体胶囊', d: `选一台你已经造出来的机甲做成胶囊。在机甲里按 J（触屏点武器键），它从天而降变成模块和你合体 ${BAL.capT} 秒；整台归你控制，G 放合体技。最多带 ${BAL.capMax} 个，只在单人时用（双人直接和队友合体）。` };
  return `<div class="sres bpr" data-k="rcap"><b>合成胶囊</b><span>${n} / ${BAL.capMax}${full ? ' · 满了' : ''}</span>${bt}</div>`; }
function bpList(t) { // (round 38j) found upgrade blueprints of one kind ('m' mech / 'g' gun), each with an install button
  if (t === 'a') { const me = W.p[ME]; return (W.bps || []).map((b, k) => [b, k]).filter(([b]) => b[0] === 'a').map(([b, k]) => { const n = +b.slice(1), c = armCost(), has = armHas(me, n), ok = !has && affordable(W.res, c); /* (round 38k) armour: worn by whoever installs it */
    return `<div class="sres bpr">${SICO('arm')}<span>${ASETS[ARM[n].set].n} · ${ARM[n].n}（${ARM[n].d}）${has ? ' · 你已经有了，留给队友' : ''}</span><button class="sbtn${ok ? '' : ' no'}" data-bi="${k}" ${has ? 'disabled' : ''}><b>${has ? '已有' : '穿上'}</b><span>${has ? '' : costText(c)}</span></button></div>`; }).join(''); }
  return (W.bps || []).map((b, k) => [b, k]).filter(([b]) => b[0] === t).map(([b, k]) => { const n = +b.slice(1), lv = t === 'm' ? mlvOf(n) : wlvOf(n), c = t === 'm' ? mlvCost(lv) : gunCost(lv), ok = affordable(W.res, c), U = t === 'm' ? MUP[lv + 1] : GUP[lv + 1];
    const eff = t === 'm' ? (U.t > MUP[lv].t ? '更耐打 ×' + U.t : '') + (U.d > MUP[lv].d ? (U.t > MUP[lv].t ? '、' : '') + '伤害 ×' + U.d : '') : lv + 1 >= 3 ? GEVO_D[n] + (U.m > GUP[lv].m ? '，弹匣 ×' + U.m : '') : [U.m > GUP[lv].m ? '弹匣 ×' + U.m : '', U.d > GUP[lv].d ? '左手再拿一把（一次 2 发，每发 ×' + U.f + '）' : ''].filter(Boolean).join('、'); /* (round 39c) */
    return `<div class="sres bpr">${SICO('bp')}<span>${t === 'm' ? MECHS[n].name : WPN[n].name} · ${t === 'm' ? U.n : gunUpName(n, lv + 1)}（Lv${lv + 1}，${eff}）</span><button class="sbtn${ok ? '' : ' no'}" data-bi="${k}"><b>安装</b><span>${costText(c)}</span></button></div>`; }).join(''); }
function renderCraft() { /* (round 47) one compact page in sections (补给 · 载具 · 合体胶囊 · 改装图纸) + the blueprint book; guns and vehicles
   are no longer sold: their blueprints build them for everyone the moment they are found */
  const me = W.p[ME], tab = SET.shopTab === 'bp' ? 'bp' : 'shop';
  $('ctabs').innerHTML = SHOP_TABS.map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'sel' : ''}">${n}</button>`).join('');
  $('ctabs').querySelectorAll('button').forEach(b => b.onclick = () => { $('stip').classList.add('hidden'); SET.shopTab = b.dataset.t; saveSet(); renderCraft(); sfx('click'); });
  $('cres').textContent = '材料：' + RES.map(r => r.name + ' ' + W.res[r.k]).join(' · ') + ' · 弹头 Lv' + W.upg;
  { const ba = $('buyAll'), plan = buyAll(me, true), n = Object.keys(plan.got).length; ba.classList.toggle('hidden', tab !== 'shop'); ba.classList.toggle('no', !n); /* (round 48) 一键买满, with what it would cost */
    $('buyAllC').textContent = n ? costText(plan.spent) + (plan.short ? ' · 材料只够一部分' : '') : plan.short ? '材料不够' : '都是满的';
    ba.onclick = () => { if (!n) { toast(plan.short ? '材料不够，买不了' : '都是满的，不用买', '#ffd27a'); sfx('deny'); return; } act('buyall'); sfx('click'); setTimeout(() => { if (!$('craft').classList.contains('hidden')) renderCraft(); }, NETROLE === 'guest' ? 300 : 0); }; }
  const T = UI.stips = {}, row = (k, name, em, btns, tip, cls) => { if (tip) T[k] = tip; return `<div class="si${cls ? ' ' + cls : ''}" data-k="${k}">${SICO(k)}<span class="sn"><b>${name}</b><em>${em}</em></span>${btns}</div>`; };
  let h = '';
  if (tab === 'bp') h = bpProgress();
  else { const sec = [];
    // 补给: what you use up — medkits, the four grenades, ammo for the guns you have
    { let a = ''; const c = CRAFT.find(x => x.med); a += row('med', c.name, me.meds + ' / ' + BAL.medCap, shopBtn(c, '买') + maxBtn(c.id), { t: c.name, d: c.desc }, me.meds ? 'own' : 'lo');
      for (const c2 of CRAFT.filter(x => x.nade)) { const n = c2.gt ? gCount(me, c2.gt) : me.nades, cap = c2.gt ? BAL.gnCap : BAL.nadeCap; a += row(c2.id, c2.name.replace(' ×2', ''), n + ' / ' + cap, shopBtn(c2, '×2') + maxBtn(c2.id), { t: c2.name, d: c2.desc }, n ? 'own' : ''); }
      sec.push(['sup', '医疗 · 手雷', '用掉了就补', `<div class="sgrid">${a}</div>`]); a = ''; /* (round 50) split so the columns balance */
      WPN.forEach((w, k) => { if (!me.owned[k] || w.inf) return; const am = CRAFT.find(x => x.ammo && x.ammo[0] === k); if (!am) return; const lo = me.ammo[k] + me.mag[k] < magCap(k);
        a += row('w' + k, w.name + (wlvOf(k) ? ' <small class="mlv">' + gunUpName(k, wlvOf(k)) + '</small>' : ''), me.mag[k] + ' / ' + me.ammo[k], shopBtn(am, am.name.replace(/^.*?(×\s*\d+)$/, '$1')) + maxBtn(am.id), { t: w.name + ' · ' + am.name, d: (w.tag || '') }, lo ? 'lo' : 'own'); });
      sec.push(['ammo', '弹药', '你有的枪', `<div class="sgrid">${a}</div>`]); }
    // 载具: what your vehicles burn — gyro fuel + gun rounds, tank shells, mech armour + battery
    { let v = '';
      if (ownsVeh(me, 5)) { const f = CRAFT.find(c => c.fuel), g = CRAFT.find(c => c.gam), fu = Math.floor(me.fuel || 0), fm = VEH[5].fuel; v += row('rgyro', '旋翼机', `油 ${fu}/${fm} · 弹 ${me.gam || 0}/${BAL.gyroCap}`, shopBtnV(f, '加满油') + shopBtnV(g, '弹 ×150') + maxBtn(g.id), { t: '旋翼机：油和机枪弹', d: `油：飞的时候一直烧，最多 ${fm} 秒；这里加满免费，也能在有屋顶的房间里按 F 加。<br>机枪：飞的时候按开火，一发 ${BAL.gyroDmg}，打你瞄的地方；最多 ${BAL.gyroCap} 发。` }, fu < fm * 0.3 || (me.gam || 0) < 60 ? 'lo' : 'own'); }
      if (ownsVeh(me, 7)) { const f = CRAFT.find(c => c.fuel), fu = Math.floor(me.jfuel != null ? me.jfuel : VEH[7].fuel), fm = VEH[7].fuel; v += row('rjet', '战斗机', `油 ${fu}/${fm} · 导弹 ${me.jmcd > 0 ? '装填中' : '就绪'} · 机炮不用弹药`, shopBtnV(f, '加满油') || '<span class="sok">油是满的</span>', { t: '战斗机：油', d: `一箱油飞 ${fm} 秒，飞着一直烧；这里加满免费（旋翼机和战斗机一起加），也能在有屋顶的房间里按 F 加。机炮不用弹药但连射会过热，导弹自己装填。` }, fu < 10 ? 'lo' : 'own'); } /* (round 52) */
      if (ownsVeh(me, 6)) { const g = CRAFT.find(c => c.shl); v += row('rtank', '坦克', `炮弹 ${me.shl || 0}/${BAL.tankCap}`, shopBtn(g, '炮弹 ×25') + maxBtn(g.id), { t: '坦克炮弹', d: `开坦克时按开火：打到哪炸到哪（${BAL.tankDmg}，半径 ${BAL.tankR}），${BAL.tankRate} 秒一发。车里最多 ${BAL.tankCap} 发。` }, (me.shl || 0) < 15 ? 'lo' : 'own'); }
      if (me.vehs & VMASK) { const fx = CRAFT.find(c => c.mfix), bt = CRAFT.find(c => c.mbat), hs = MIDS.filter(v2 => ownsVeh(me, v2)), arm = Math.round(Math.min(...hs.map(v2 => mhpOf(me, v2) / MECHS[v2].hp)) * 100), bat = Math.floor(me.bat != null ? me.bat : BAL.mechBat);
        v += row('rmech', '机甲', `装甲 ${arm}% · 电 ${bat}/${BAL.mechBat}`, (shopBtnV(fx, '修装甲') + shopBtnV(bt, '充电') || '<span class="sok">都好着</span>'), { t: '机甲维护', d: '装甲：' + hs.map(v2 => MECHS[v2].name + ' ' + Math.round(mhpOf(me, v2)) + '/' + MECHS[v2].hp).join('，') + '。<br>不是机甲形态时装甲和电会慢慢恢复；这里马上修好 / 充满（要先变回载具）。' }, arm < 50 || bat < BAL.mechBat * 0.3 ? 'lo' : 'own'); }
      if (v) sec.push(['veh', '载具', '油 · 弹 · 装甲 · 电', `<div class="sgrid one">${v}</div>`]); }
    // 合体胶囊: one row per mech you own — how many you carry, make one, use this kind next
    if (me.vehs & VMASK) sec.push(['cap', '合体胶囊', `每个 ${costText(BAL.capCost)} · 单人 ${BAL.capT} 秒 · 双人 ${BAL.capT2} 秒 · 每种最多 ${BAL.capMax} 个 · 机甲里按 J`, `<div class="sgrid">${capRows()}</div>`]);
    // 改装图纸: blueprints you found, waiting for materials
    if (upgOn()) { const na = ARM.filter((a, k) => armHas(me, k)).length; let u = bpList('g') + bpList('m');
      if (na) { const W3 = me.armW || [-1, -1, -1], full = ASETS.findIndex((S, s) => armFullS(me, s)); u += `<div class="sres" data-k="arm">${SICO('arm')}<b>装甲 ${na}/${ARM.length}</b><span>穿着：${[0, 1, 2].map(sl => ASLOT[sl] + ' ' + (W3[sl] >= 0 ? ASETS[W3[sl]].parts[sl].n : '—')).join(' · ')}${full >= 0 ? ' · ' + ASETS[full].n + '套装' : ''}（在「装备」里换）</span></div>`; T.arm = { t: '等身装甲', d: ASETS.map((S, s) => '<b>' + S.n + '</b>：' + S.parts.map((q, sl) => (armHas(me, s * 3 + sl) ? '✓ ' : '· ') + q.n + '（' + q.d + '）').join('；') + '<br>套装：' + S.set).join('<br>') }; /* (round 53) */ }
      sec.push(['upg', '改装图纸', u ? '找到的图纸在这里用材料装上' : '还没有待装的图纸 · 搜东西时会找到', u ? `<div class="sgrid one">${u}</div>` : '']); }
    h = `<div class="sjump">${sec.map(([k, n]) => `<button data-j="${k}">${n}</button>`).join('')}<span>枪和载具：找到蓝图就自动造好</span></div>` + (() => { const S = ([k, n, sub, body]) => `<section class="ssec" id="sx-${k}"><h4>${n}<em>${sub}</em></h4>${body}</section>`; /* (round 50) two columns on a wide screen: supplies left, the rest right */
      return `<div class="scols">${sec.map(S).join('')}</div>`; })();
  }
  $('clist').innerHTML = h;
  shopCols();
  $('clist').querySelectorAll('button[data-max]').forEach(b => b.addEventListener('click', () => { if (b.classList.contains('no')) { toast('材料不够', '#ffd27a'); sfx('deny'); return; } act('buymax', b.dataset.max); sfx('click'); setTimeout(() => { if (!$('craft').classList.contains('hidden')) renderCraft(); }, NETROLE === 'guest' ? 300 : 0); }));
  $('clist').querySelectorAll('button[data-j]').forEach(b => b.addEventListener('click', () => { const t = $('sx-' + b.dataset.j); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); sfx('click'); }));
  $('clist').querySelectorAll('button[data-c]').forEach(b => b.addEventListener('click', () => shopBuy(CRAFT.find(c => c.id === b.dataset.c))));
  $('clist').querySelectorAll('button[data-cap]').forEach(b => b.addEventListener('click', () => { act('capmake', +b.dataset.cap); sfx('click'); setTimeout(() => { if (!$('craft').classList.contains('hidden')) renderCraft(); }, NETROLE === 'guest' ? 250 : 0); })); /* (round 46) */
  $('clist').querySelectorAll('button[data-cn]').forEach(b => b.addEventListener('click', () => { const i = (W.bps || []).indexOf('c' + b.dataset.cn); if (i >= 0) act('bpinst', i); sfx('click'); setTimeout(() => { if (!$('craft').classList.contains('hidden')) renderCraft(); }, NETROLE === 'guest' ? 250 : 0); })); /* (round 47) use this kind next */
  $('clist').querySelectorAll('button[data-bi]').forEach(b => b.addEventListener('click', () => { const k = +b.dataset.bi, bp = W.bps[k]; if (!bp) return; const t = bp[0], n = +bp.slice(1), c = t === 'c' ? {} : t === 'a' ? armCost() : t === 'm' ? mlvCost(mlvOf(n)) : gunCost(wlvOf(n)); if (!affordable(W.res, c)) { toast('材料不足', '#ff8a7a'); sfx('deny'); return; } act('bpinst', k); sfx('click'); setTimeout(() => { if (!$('craft').classList.contains('hidden')) renderCraft(); }, NETROLE === 'guest' ? 250 : 0); }));
  shopTipWire();
}
// (round 47) the capsule rows: per mech you own — carried / max, make one, put this kind first
// (round 50) lay the shop sections out in 1–3 columns by width (≥1080 px: 3, ≥800: 2), each section going to the shortest column
function shopCols() { const m = $('craft'), hid = m.classList.contains('hidden'); if (hid) { m.style.visibility = 'hidden'; m.classList.remove('hidden'); } /* measured while invisible */
  try { shopCols0(); } finally { if (hid) { m.classList.add('hidden'); m.style.visibility = ''; } } }
function shopCols0() { const box = $('clist').querySelector('.scols'); if (!box) return; const secs = [...box.querySelectorAll(':scope > .ssec')], w = box.clientWidth, n = w >= 940 ? 3 : w >= 660 ? 2 : 1;
  box.className = 'scols c' + n + (n > 1 && (w - 14 * (n - 1)) / n < 380 ? ' tight' : ''); $('clist').classList.toggle('wide', n > 1); if (n === 1) return;
  const cols = []; for (let i = 0; i < n; i++) { const c = document.createElement('div'); c.className = 'scol'; box.appendChild(c); cols.push(c); }
  secs.forEach(s => cols[0].appendChild(s)); const hs = secs.map(s => s.offsetHeight + 8), tot = Array(n).fill(0);
  secs.forEach((s, i) => { let j = 0; for (let k = 1; k < n; k++) if (tot[k] < tot[j] - 1) j = k; cols[j].appendChild(s); tot[j] += hs[i]; }); }
addEventListener('resize', () => { if ($('craft') && !$('craft').classList.contains('hidden') && W && !W.over) renderCraft(); });
function capRows() { const me = W.p[ME]; if (!me) return ''; const ok = affordable(W.res, BAL.capCost), first = capNext();
  return CAPIDS.filter(v => ownsVeh(me, v)).map(v => { const n = capCount(v), full = n >= BAL.capMax;
    UI.stips['cap' + v] = { t: MECHS[v].name + '合体胶囊', d: `在机甲里按 J（触屏点武器键）：${MECHS[v].name}从天而降变成${FUS_MOD[v]}，和你合体（单人 ${BAL.capT} 秒，双人 ${BAL.capT2} 秒）。整台归你控制，G 放合体技。每种最多带 ${BAL.capMax} 个。` };
    return `<div class="si${n ? ' own' : ''}${first === v ? ' nx' : ''}" data-k="cap${v}">${SICO('cap' + v)}<span class="sn"><b>${MECHS[v].name}</b><em>×${n}${first === v ? ' · 下一个' : ''}</em></span>${n && first !== v ? `<button class="sbtn go" data-cn="${v}"><b>先用</b></button>` : ''}<button class="sbtn${ok && !full ? '' : ' no'}" data-cap="${v}"><b>${full ? '满了' : '合成'}</b></button>${maxBtn('cap' + v, 1)}</div>`; }).join(''); }
/* (round 22) 装备: pick the 4 quick weapons and the default vehicle; works anywhere */
function openKit() { if (!W || W.over || zkMe()) return; UI.kitSlot = UI.kitSlot || 0; renderKit(); $('kit').classList.remove('hidden'); toggleWpick(false); sfx('click'); }
function closeKit() { $('kit').classList.add('hidden'); }
function renderKit() {
  const me = W.p[ME], q = quickList(me), sl = clamp(UI.kitSlot || 0, 0, 3);
  $('kslots').innerHTML = [0, 1, 2, 3].map(j => `<button data-s="${j}" class="${j === sl ? 'sel' : ''}"><kbd>${j + 1}</kbd><b>${q[j] != null ? (WPN[q[j]].name.length > 4 ? WPN[q[j]].sn || WPN[q[j]].name : WPN[q[j]].name) : '空'}</b></button>`).join('');
  $('kwpn').innerHTML = WPN.map((w, k) => { const own = me.owned[k], j = q.indexOf(k);
    return `<button data-w="${k}" class="kw${own ? '' : ' no'}${k === me.wpn ? ' cur' : ''}" ${own ? '' : 'disabled'}><b>${w.name}${j >= 0 ? ' <i>' + (j + 1) + '</i>' : ''}</b><small>${own ? (w.inf ? '∞' : me.mag[k] + ' / ' + me.ammo[k]) : '找蓝图'}</small><span>${w.tag || ''}</span></button>`; }).join('');
  $('kveh').innerHTML = MIDS.map(v => { const own = (me.vehs || 0) >> v & 1;
    return `<button data-v="${v}" class="${own ? '' : 'no'}${own && me.veh === v ? ' sel' : ''}" ${own ? '' : 'disabled'}><b>${VEH[v].name}</b><small>${own ? (me.veh === v ? '默认 ✓' : '设为默认') : '找蓝图'}</small></button>`; }).join('');
  $('kslots').querySelectorAll('button').forEach(b => b.onclick = () => { UI.kitSlot = +b.dataset.s; renderKit(); sfx('click'); });
  $('kwpn').querySelectorAll('button[data-w]').forEach(b => b.onclick = () => {
    const k = +b.dataset.w, cur = quickList(me), j = cur.indexOf(k), s0 = clamp(UI.kitSlot || 0, 0, 3);
    if (j >= 0 && j !== s0) { cur[j] = cur[s0]; cur[s0] = k; } else if (j < 0) cur[s0] = k;
    SET.quick = cur.filter(x => x != null); saveSet(); UI.kitSlot = (s0 + 1) % 4; UI.wbK = ''; renderKit(); sfx('click');
  });
  { const W3 = me.armW || [-1, -1, -1], own = s => [0, 1, 2].every(sl => armHas(me, s * 3 + sl)), fulls = ASETS.map((S, s) => s).filter(own), part = ASETS.map((S, s) => s).filter(s => !own(s));
    /* (round 54) a complete set is one button (worn as a whole); only pieces of unfinished sets are picked per slot. Grids, so nothing wraps onto a second line */
    let h = fulls.length ? '<div class="kfull">' + fulls.map(s => { const S = ASETS[s]; return `<button data-aset="${s}" class="ghost${armFullS(me, s) ? ' sel' : ''}" style="border-left:4px solid ${S.col}"><b>${S.n} · 整套</b><small>${S.set}</small></button>`; }).join('') + (W3.some(x => x >= 0) ? '<button data-aset="-1" class="ghost off"><b>全部卸下</b></button>' : '') + '</div>' : '';
    h += [0, 1, 2].map(sl => { const bt = part.filter(s => armHas(me, s * 3 + sl)); if (!bt.length) return ''; const S0 = ASETS[W3[sl]];
      return `<div class="ar"><b>${ASLOT[sl]}</b>` + bt.map(s => { const S = ASETS[s]; return `<button data-as="${sl}" data-set="${s}" class="ghost${W3[sl] === s ? ' sel' : ''}" style="border-left:3px solid ${S.col}">${S.parts[sl].n}<small>${S.parts[sl].d}</small></button>`; }).join('') + (W3[sl] >= 0 && part.includes(W3[sl]) ? `<button data-as="${sl}" data-set="-1" class="ghost off">不穿</button>` : '') + '</div>'; }).join('');
    $('karm').innerHTML = h || '<small class="lbl">还没有：搜东西时找装甲蓝图（找到就归你，自动穿上）</small>';
    const full = ASETS.findIndex((S, s) => armFullS(me, s)); $('karmSet').textContent = full >= 0 ? '· 穿着' + ASETS[full].n + '整套' : '';
    const after = () => { sfx('click'); setTimeout(renderKit, NETROLE === 'guest' ? 250 : 0); };
    $('karm').querySelectorAll('button[data-aset]').forEach(b => b.onclick = () => { const st = +b.dataset.aset; act('armset', st); if (NETROLE === 'guest') me.armW = [st, st, st]; after(); });
    $('karm').querySelectorAll('button[data-as]').forEach(b => b.onclick = () => { const v = { s: +b.dataset.as, set: +b.dataset.set }; act('armw', v); if (NETROLE === 'guest') { me.armW = me.armW || [-1, -1, -1]; me.armW[v.s] = v.set; } after(); }); }
  $('kveh').querySelectorAll('button[data-v]').forEach(b => b.onclick = () => { const v = +b.dataset.v; act('vdef', v); if (NETROLE === 'guest') me.veh = v; sfx('click'); setTimeout(renderKit, NETROLE === 'guest' ? 250 : 0); });
}
/* pause / help / over */
function togglePause(force) {
  if (STATE.mode !== 'play') return;
  const el = $('pause'), open = force != null ? force : el.classList.contains('hidden');
  if (open) { const S = NETROLE === 'solo' && SLOT && loadSlot(SLOT), b = $('pLoad'); b.classList.toggle('hidden', !S); if (S && b.dataset.arm !== '1') b.textContent = '读取存档（' + saveLabel(S) + '）'; } /* (round 51) back to the last save, any time in solo */
  if (!$('help').classList.contains('hidden')) { closeHelp(); return; }
  if (!$('craft').classList.contains('hidden')) { closeCraft(); return; }
  if (!$('kit').classList.contains('hidden')) { closeKit(); return; }
  el.classList.toggle('hidden', !open);
  $('pauseT').innerHTML = (NETROLE === 'solo' ? '暂停' : '菜单（游戏继续中）') + ' <small style="font-size:11px;opacity:.6;font-weight:400">版本：' + BUILD_TAG + '</small>'; $('pQual').textContent = qualLabel(); $('pFps').textContent = fpsLabel(); $('pAssist').textContent = '辅助瞄准：' + assistLv().name;
  $('pHub').classList.toggle('hidden', !HUB);
  STATE.paused = open && NETROLE === 'solo';
}
/* ---------- big map: tap the minimap (or Tab) ---------- */
const BTYPE = { apt: ['公寓', '#c9a46a'], villa: ['别墅', '#b46a4a'], ware: ['仓库', '#7f8a96'], shop: ['超市', '#5a9a6a'], clinic: ['诊所', '#e8e2d6'], police: ['警局', '#4a6aa8'], garage: ['修车厂', '#a8783a'], barn: ['谷仓', '#8a5a3a'] };
const BTIP = { apt: '房间多，柜子和补给箱', villa: '柜子、背包', ware: '补给箱、油桶、军用箱', shop: '货架上的柜子，仓库里有补给', clinic: '背包和柜子（医疗包多）', police: '军用物资箱（弹药、手雷）', garage: '工具箱、废铁、汽车（零件和钢材）', barn: '杂物' };
function bigMapOpen() { return !$('bigmap').classList.contains('hidden'); }
function toggleBigMap(force) {
  if (STATE.mode !== 'play' || !W) return;
  const open = force != null ? force : !bigMapOpen();
  $('bigmap').classList.toggle('hidden', !open); STATE.paused = open && NETROLE === 'solo';
  if (open) { drawBigMap(); $('bmLeg').innerHTML = Object.entries(BTYPE).map(([k, [n, c]]) => `<span title="${BTIP[k]}"><i style="background:${c}"></i>${n}：${BTIP[k]}</span>`).join('') + '<span><i style="background:#7fd36b"></i>营地</span><span><i style="background:#ff3b2f;border-radius:50%"></i>丧尸</span><span><i style="background:#9aa0a6"></i>汽车</span>'; }
  sfx('click');
}
function drawBigMap() {
  const cv = $('bigmapC'); if (!cv || !MM.base) return; const me0 = W.p[ME], fc = me0 ? (me0.zk && zkKing() ? zkKing() : me0) : { x: CAM.tx, y: CAM.ty };
  const V = mapWin(UI.bmAll ? MW : 280, fc.x, fc.y), g = cv.getContext('2d'), S = cv.width / V.n, R = CAM.yaw, X = x => (x - V.ox) * S, Y = y => (y - V.oy) * S, inV = (x, y, m = 0) => x >= V.ox - m && y >= V.oy - m && x <= V.ox + V.n + m && y <= V.oy + V.n + m; /* (round 64) 280 cells round you on the 480 maps; 全图 shows all of it */
  const rot = (x, y) => { const cx = cv.width / 2, cy = cv.height / 2, dx = X(x) - cx, dy = Y(y) - cy; return [cx + dx * Math.cos(R) - dy * Math.sin(R), cy + dx * Math.sin(R) + dy * Math.cos(R)]; };
  g.save(); g.clearRect(0, 0, cv.width, cv.height);
  g.translate(cv.width / 2, cv.height / 2); g.rotate(R); g.translate(-cv.width / 2, -cv.height / 2);
  g.imageSmoothingEnabled = false; g.globalAlpha = 0.85; g.drawImage(MM.base, V.ox, V.oy, V.n, V.n, 0, 0, cv.width, cv.height); g.globalAlpha = 1;
  TOWN_HOUSES.forEach(([x0, y0, x1, y1, st, t]) => { if (!inV(x0, y0, 30)) return; const c = (BTYPE[t] || ['', '#888'])[1]; g.fillStyle = c; g.globalAlpha = 0.8; g.fillRect(X(x0), Y(y0), (x1 - x0 + 1) * S, (y1 - y0 + 1) * S); g.globalAlpha = 1; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.5; g.strokeRect(X(x0), Y(y0), (x1 - x0 + 1) * S, (y1 - y0 + 1) * S); });
  if (!modeDef().anyBuild) g.strokeStyle = 'rgba(255,207,107,.8)', g.lineWidth = 2, g.strokeRect(X(W.radio.x - BUILD_R), Y(W.radio.y - BUILD_R), (BUILD_R * 2 + 1) * S, (BUILD_R * 2 + 1) * S);
  g.fillStyle = 'rgba(127,211,107,.85)'; g.fillRect(X(W.radio.x - 6), Y(W.radio.y - 5), 13 * S, 11 * S);
  if (W.vs !== 'duel') for (let L = 0; L < 3; L++) for (let y = V.oy; y < V.oy + V.n; y++) for (let x = V.ox; x < V.ox + V.n; x++) { const i = ci(x, y, L), b = W.blk[i]; if (b !== 25 && b !== 38) continue; g.fillStyle = W.srch.has(i) ? '#4a4a4a' : b === 38 ? '#e05a5a' : '#c8ccd0'; g.fillRect(X(x) - 2, Y(y) - 2, 4, 4); } /* (round 64) duel: no loot hints on the map */
  g.fillStyle = '#ff3b2f'; for (const z of W.zs) if (zSeen(z)) g.fillRect(X(z.x) - 2, Y(z.y) - 2, 4, 4); /* (round 34d) only what someone can see */
  g.restore();
  // labels and players upright on top
  g.font = '600 13px ' + getComputedStyle(document.body).fontFamily; g.textAlign = 'center'; g.textBaseline = 'middle';
  TOWN_HOUSES.forEach(([x0, y0, x1, y1, st, t]) => { if (!inV((x0 + x1) / 2, (y0 + y1) / 2) || (V.n > 300 && (x1 - x0) * (y1 - y0) < 200)) return; const [px, py] = rot((x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2), lab = (BTYPE[t] || [t])[0] + (st > 1 ? ' ' + st + '层' : ''); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(lab, px, py); g.fillStyle = '#fff'; g.fillText(lab, px, py); });
  for (const m of modeMarks()) { const [px, py] = rot(m.x, m.y); g.fillStyle = m.c; g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 2;
    if (m.r) { g.globalAlpha = 0.25; g.beginPath(); g.arc(px, py, m.r * S, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(px, py, m.r * S, 0, 7); g.strokeStyle = m.c; g.stroke(); }
    else { g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill(); g.stroke(); if (m.ring) { g.beginPath(); g.arc(px, py, m.ring * S, 0, 7); g.strokeStyle = m.c; g.stroke(); } }
    g.font = '700 12px ' + getComputedStyle(document.body).fontFamily; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(m.n, px, py - 14); g.fillStyle = m.c; g.fillText(m.n, px, py - 14); }
  { const [px, py] = rot(W.radio.x + 0.5, W.radio.y + 0.5); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText('营地', px, py); g.fillStyle = '#d8ffcc'; g.fillText('营地', px, py); }
  // (round 31) players: big arrows (you: white with a halo), name tags in a dark pill; a fallen teammate shows as a grey cross
  const ff = getComputedStyle(document.body).fontFamily, order = W.p.filter(p => (!p.gone || (p.zk && p.i === ME)) && vsShowP(p)).sort((a, b) => (a.i === ME) - (b.i === ME));
  for (const p of order) { const [px, py] = rot(p.x, p.y), mine = p.i === ME; playerMark(g, px, py, p.aim + R, p, mine, 1.6);
    const lab = mine ? '你' : p.name + (p.dead ? ' ✝' : ''); g.font = '700 13px ' + ff; const w = g.measureText(lab).width + 12; g.fillStyle = 'rgba(0,0,0,.72)'; g.beginPath(); g.roundRect ? g.roundRect(px - w / 2, py - 34, w, 19, 9) : g.rect(px - w / 2, py - 34, w, 19); g.fill();
    g.fillStyle = mine ? '#fff' : PCOL[p.i % 2].j; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, px, py - 24.5); }
}
/* ---------- modes and maps: picker (title / lobby), objective panel ---------- */
const curMode = () => MODES[SET.mode] ? SET.mode : 'siege';
const curMap = () => MAPS[SET.map] ? SET.map : MODES[curMode()].map;
function uiModeLbl() {
  const m = MODES[curMode()], mp = MAPS[curMap()];
  $('modeLbl').textContent = m.icon + ' ' + m.name + ' ›'; $('mapLbl').textContent = '地图：' + mp.name + (curMode() === 'siege' ? '' : ' · 开局：' + vStart().map(bpName).join('+')) + ' · 点这里换'; /* (round 38i) */
  const gm = NETROLE === 'guest' ? (MODES[NET.mode] || MODES.classic) : m, gp = NETROLE === 'guest' ? (MAPS[NET.map] || MAPS[gm.map]) : mp;
  if ($('lModeLbl')) { $('lModeLbl').textContent = gm.icon + ' ' + gm.name; $('lMapLbl').textContent = '地图：' + gp.name + (NETROLE === 'host' ? ' · 点这里更换' : ''); $('lModeBtn').disabled = NETROLE === 'guest'; $('lModeNote').textContent = NETROLE === 'guest' ? '（房主决定）' : ''; }
}
const MAPTHUMB = {};
function mapThumb(id, cv) { // a little rendered overview of the map (generated once, cached)
  const paint = () => { const img = MAPTHUMB[id]; if (img) { const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, cv.width, cv.height); } };
  if (MAPTHUMB[id]) return paint();
  setTimeout(() => {
    const keep = MAP_ID; setMap(id); const m = genMap(31337);
    const MC = MM_COL(), P = {}; for (const k in MC) P[k] = hexRGBA(MC[k]); const hl = P[TT.hill], def = hexRGBA('#555555');
    const c = pixCanvas(MW, MH, (x, y) => m.G[y * MW + x] >= 1 ? hl : P[m.tt[y * MW + x]] != null ? P[m.tt[y * MW + x]] : def), g = c.getContext('2d'); /* (round 64) */
    for (const [x0, y0, x1, y1, st, t] of TOWN_HOUSES) { g.fillStyle = (BTYPE[t] || ['', '#888'])[1]; g.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1); }
    g.fillStyle = '#7fd36b'; g.fillRect(RADIO_XY[0] - 6, RADIO_XY[1] - 5, 13, 11);
    setMap(keep); MAPTHUMB[id] = c; paint();
  }, 30);
}
const vStart = () => Array.isArray(SET.vstart) && SET.vstart.length === VSTART_N && SET.vstart.every(k => VKEY(k) > 0) ? SET.vstart : VSTART;
function openModeSel() {
  if (NETROLE === 'guest') return;
  const draw = () => {
    $('mGrid').innerHTML = MODE_IDS.map(k => { const m = MODES[k]; return `<button class="mcard ghost${k === curMode() ? ' sel' : ''}" data-m="${k}"><b>${m.icon} ${m.name}</b><p>${m.desc}</p><i>推荐地图：${MAPS[m.map].name}</i></button>`; }).join('');
    $('mapGrid').innerHTML = MAP_IDS.map(k => `<button class="mapcard ghost${k === curMap() ? ' sel' : ''}" data-p="${k}"><canvas width="160" height="160"></canvas><b>${MAPS[k].name}${MODES[curMode()].map === k ? ' <em>推荐</em>' : ''}</b><p>${MAPS[k].desc}</p></button>`).join('');
    $('mapHint').textContent = '每种模式在哪张图上都能玩';
    { const vs = vStart(), siege = curMode() === 'siege'; $('vsHead').classList.toggle('hidden', siege); $('vsGrid').classList.toggle('hidden', siege); /* (round 38i) pick the two vehicles a run starts with */
      $('vsGrid').innerHTML = VEH.map((q, i) => q ? `<button class="ghost${vs.includes(q.k) ? ' sel' : ''}" data-vk="${q.k}">${q.name}<small>${MECHS[i] ? MECHS[i].name : ''}${EVO[i] ? ' · ' + EVO[i].name : ''}</small></button>` : '').join('');
      $('vsGrid').querySelectorAll('button').forEach(b => b.onclick = () => { let s = vStart().slice(); const k = b.dataset.vk; if (s.includes(k)) return; s = [...s.slice(1), k]; /* (round 51) pick 3: the oldest pick drops out */ SET.vstart = s; saveSet(); sfx('click'); draw(); }); }
    $('mGrid').querySelectorAll('.mcard').forEach(b => b.onclick = () => { SET.mode = b.dataset.m; SET.map = MODES[SET.mode].map; saveSet(); sfx('click'); draw(); });
    $('mapGrid').querySelectorAll('.mapcard').forEach(b => { mapThumb(b.dataset.p, b.querySelector('canvas')); b.onclick = () => { SET.map = b.dataset.p; saveSet(); sfx('click'); draw(); }; });
  };
  draw(); $('modesel').classList.remove('hidden');
}
function closeModeSel() { $('modesel').classList.add('hidden'); uiModeLbl(); if (NETROLE === 'host') sendLobby(); if (STATE.mode === 'title' && (!W || W.demo) && MAP_ID !== curMap()) startDemo(); }
function uiObjective() {
  const el = $('objp'), h = W && modeHud(); if (!h) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden'); el.classList.toggle('boss', !!h.boss); el.classList.toggle('warn', !!h.warn); /* (round 89) red when something needs you now */
  { const st = Math.floor(clamp(h.p || 0, 0, 1) * 20); if (UI.objM === W.mode && UI.objSt != null && st > UI.objSt) { el.classList.remove('ping'); void el.offsetWidth; el.classList.add('ping'); sfx('click'); } UI.objSt = st; UI.objM = W.mode; } /* progress: a pulse and a click */
  let s = h.s || ''; const me = W.p[ME]; /* (round 89) how far the closest marked objective is, unless the text already says */
  if (me && !/米/.test(s) && !W.vs) { let best = 1e9; for (const m of modeMarks()) if (m.a) best = Math.min(best, Math.hypot(m.x - me.x, m.y - me.y)); if (best < 1e9 && best > 12) s += (s ? ' · ' : '') + '目标 ' + Math.round(best) + ' 米'; }
  $('objI').textContent = MODES[W.mode].icon + ' ' + MODES[W.mode].name; $('objT').textContent = h.t; $('objS').textContent = s; $('objB').style.width = Math.round(clamp(h.p || 0, 0, 1) * 100) + '%';
  if (!el.onclick) { el.onclick = e => { e.stopPropagation(); toggleBigMap(true); }; el.title = '点一下打开大地图'; } /* (round 89) tap the objective: the big map */
}
function openHelp() { $('help').classList.remove('hidden'); }
function closeHelp() { $('help').classList.add('hidden'); }
function showOver(e) {
  const el = $('over'); el.className = 'modal ' + e.v; el.classList.remove('hidden');
  const WT = { escape: ['冲出尸城！', '没能冲出去'], nests: ['尸巢清空！', '被尸潮吞没'], towers: ['撤离成功！', '没等到直升机'], airdrop: ['撤离成功！', '没能撤离'], boss: ['猎杀完成！', '倒在尸王手下'] }[e.mode] || ['获救！', '失守']; /* (round 89) each mode's own words */
  $('oT').textContent = e.v === 'win' ? WT[0] : WT[1];
  $('oWhy').textContent = e.why + (e.v === 'win' ? (e.n ? '，你们撑过了 ' + e.n + ' 夜' : '') : e.n ? '，倒在第 ' + e.n + ' 夜' : '，倒在第 1 天'); /* (round 89) no "撑过了 0 夜" */
  const pk = (e.pk || []).map((k, i) => `<div>${W.p[i] ? W.p[i].name : ''} 击杀<b>${k}</b></div>`).join('');
  const md = MODES[e.mode] || null, bt = e.mode ? lsGet('bestT_' + e.mode, 0) : 0; /* (round 89) the mode, the time it took, what the objective came to, the fastest win */
  const nm = !e.mode || e.mode === 'classic' || e.mode === 'siege', nn = e.v === 'win' ? e.n : Math.max(0, e.n - 1); /* (round 89) night counts only where nights are the goal; one player's kills only when there are two */
  $('oStats').innerHTML = (md ? `<div>模式<b>${md.icon} ${md.name}</b></div>` : '') + (e.mt != null ? `<div>用时<b>${fmtT(e.mt)}${e.pb ? ' · 新纪录！' : ''}</b></div>` : '') + (e.ms || []).map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('') + (e.v !== 'win' && e.mp != null && !nm ? `<div>目标进度<b>${e.mp}%</b></div>` : '') + (nm || nn ? `<div>撑过<b>${nn} 夜</b></div>` : '') + `<div>总击杀<b>${e.kills}</b></div>` + ((e.pk || []).length > 1 ? pk : '') + `<div>建造方块<b>${W.stats ? W.stats.built : '—'}</b></div>` + (bt && !e.pb ? `<div>本模式最快<b>${fmtT(bt)}</b></div>` : '') + (nm ? `<div>最佳纪录<b>${lsGet('best', 0)} 夜</b></div>` : '');
  if (e.vs) { /* (round 59) versus: who won, from this screen's side */ const won = e.vs === 'zk' ? (ME === e.kp ? e.v === 'lose' : e.v === 'win') : e.w === ME, O = W.obj || {}; el.className = 'modal ' + (won ? 'win' : 'lose'); $('oT').textContent = won ? '胜利！' : '落败'; $('oWhy').textContent = e.why;
    $('oStats').innerHTML = e.vs === 'duel' ? W.p.map(p => `<div>${p.name}<b>${(e.sc || O.sc || [])[p.i] || 0} 杀 · 伤害 ${(e.dm || O.dm || [])[p.i] || 0}</b></div>`).join('') : `<div>撑过<b>${e.v === 'win' ? e.n : Math.max(0, e.n - 1)} 夜</b></div><div>幸存者被击倒<b>${e.dn != null ? e.dn : O.downs || 0} 次</b></div><div>尸王倒下<b>${e.kk != null ? e.kk : O.kills || 0} 次</b></div><div>尸王召唤<b>${(e.st || O.st || {}).sum || 0} 只</b></div><div>爪击命中<b>${(e.st || O.st || {}).hits || 0} 次</b></div><div>总击杀<b>${e.kills}</b></div>`; }
  const solo = NETROLE === 'solo', host = NETROLE === 'host';
  $('oAgain').classList.toggle('hidden', !(solo || host) || (!!e.vs && !(W && W.ai != null) && !(NET.gctl && NET.gctl.open))); /* (round 89) against the computer: 再来一局 is there again */ $('oLobby').classList.toggle('hidden', !host);
  $('oEndless').classList.toggle('hidden', !(e.v === 'win' && (solo || host) && !e.vs && (!e.mode || e.mode === 'classic' || e.mode === 'siege'))); /* (round 89) endless only where the nights are the game */
  $('oHub').classList.toggle('hidden', !HUB);
  { const S = e.v === 'lose' && !e.vs && SLOT && loadSlot(SLOT), ld = $('oLoad'); ld.classList.toggle('hidden', !(S && solo)); if (S) ld.innerHTML = '读取存档<small>' + saveLabel(S) + '</small>'; /* (round 51) back to the last save */
    if (S && host) $('oWhy').textContent += '。存档还在：回到房间，在「从哪开始」选它就能接着打'; }
  closeCraft(); closeKit(); $('pause').classList.add('hidden'); $('banner').classList.remove('show'); UI.bannerT = 0; /* (round 89) a knock-down banner no longer sits behind the result */
  if (W.p[ME] && W.p[ME].build) toggleBuild(false);
}
function initUI() {
  $('nameIn').value = SET.name || '';
  $('nameIn').addEventListener('input', () => { SET.name = $('nameIn').value.trim().slice(0, 10); saveSet(); });
  diffButtons($('diffSeg')); diffButtons($('lDiffSeg'), () => { if (NETROLE === 'host') sendLobby(); });
  markDiff();
  $('soloBtn').onclick = () => {
    const b = $('soloBtn'); if (MODES[SET.mode] && MODES[SET.mode].vs) { startSoloVs(SET.mode, SET.map, SET.skp == null ? 1 : +SET.skp, SET.goal || 5); return; } /* (round 69) */
    const n = newRunSlot(t => titleStatus(t)); if (!n) return; SLOT = n; // (round 27) an empty slot; never overwrites without asking
    audioInit(); netLeave(); NETROLE = 'solo'; startGame((Math.random() * 1e9) | 0, [SET.name || '幸存者'], SET.diff, 0, SET.mode, SET.map);
  };
  $('hostBtn').onclick = () => { audioInit(); netHost(); };
  $('joinBtn').onclick = () => { audioInit(); netJoin($('codeIn').value); };
  $('codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinBtn').click(); });
  $('helpBtn').onclick = openHelp; $('pHelp').onclick = openHelp; $('helpClose').onclick = closeHelp;
  $('hubBtn').onclick = () => { location.href = '../'; };
  $('lReady').onclick = () => { NET.ready = !NET.ready; netSendCtl({ t: 'ready', v: NET.ready }); lobbyUI(); sfx('ready'); };
  $('lStart').onclick = () => hostStart();
  $('lLeave').onclick = () => { netLeave(); showScreen('title'); };
  $('craftClose').onclick = closeCraft; $('craftX').onclick = closeCraft; $('kitClose').onclick = closeKit;
  $('resumeBtn').onclick = () => togglePause(false);
  confirmBtn($('pTitle'), () => { saveGame(true, true); netLeave(); W = null; STATE.paused = false; showScreen('title'); renderBest(); });
  $('pSave').onclick = () => { if (NETROLE === 'guest') { toast('联机时由房主存档，每天早上会给你也存一份'); return; } saveGame(false, true); sfx('click'); };
  $('contBtn').onclick = () => continueGame();
  confirmBtn($('pHub'), () => { netLeave(); location.href = '../'; });
  $('pauseBtn').onclick = () => togglePause();
  $('muteBtn').onclick = () => { setMute(!SET.mute); uiMute(); };
  $('pMute').onclick = () => { setMute(!SET.mute); uiMute(); };
  $('modeBtn').onclick = () => { sfx('click'); openModeSel(); }; $('lModeBtn').onclick = () => { sfx('click'); openModeSel(); }; $('msOk').onclick = () => { sfx('click'); closeModeSel(); }; uiModeLbl();
  $('mini').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); toggleBigMap(true); });
  $('bigmap').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); toggleBigMap(false); });
  $('bmAll').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); UI.bmAll = !UI.bmAll; $('bmAll').textContent = UI.bmAll ? '看附近' : '看全图'; drawBigMap(); }); /* (round 64) */
  // (round 36d) phones: the task pill moves to the left column under the health card; the top centre keeps one line (the night + the ready button)
  { const mq = window.matchMedia('(pointer:coarse) and (max-height:500px)'), place = () => { const t = $('tasks'); UI.phoneTop = mq.matches; if (!t) return; if (mq.matches) { if (t.parentNode !== $('hTL')) $('hTL').insertBefore(t, $('pcards').nextSibling); } else if (t.parentNode !== $('hTC')) $('hTC').insertBefore(t, $('readyBtn')); };
    place(); if (mq.addEventListener) mq.addEventListener('change', place); }
  // (round 36b) the shop and the gear panel close like the map: tap / click anywhere outside the card
  for (const [id, close] of [['craft', () => closeCraft()], ['kit', () => closeKit()]]) $(id).addEventListener('pointerdown', e => { if (e.target !== e.currentTarget) return; e.stopPropagation(); e.preventDefault(); close(); });
  $('keys').addEventListener('pointerdown', e => { e.stopPropagation(); if (!e.target.closest('.kh')) return; SET.keysOff = !SET.keysOff; saveSet(); UI.keysK = ''; if (W && W.p[ME]) uiKeys(W.p[ME]); sfx('click'); });
  $('pAssist').onclick = () => { SET.assist = ((SET.assist == null ? 1 : SET.assist) + 1) % 3; saveSet(); $('pAssist').textContent = '辅助瞄准：' + assistLv().name; sfx('click'); };
  $('pFps').onclick = () => { const o = [60, 30, 0], i = o.indexOf(fpsCap()); SET.fps = o[(i + 1) % 3]; saveSet(); $('pFps').textContent = fpsLabel(); sfx('click'); }; /* (round 37b) */
  $('pQual').onclick = () => { const o = ['auto', 0, 1, 2], i = o.indexOf(SET.q == null ? 'auto' : SET.q); SET.q = o[(i + 1) % 4]; if (SET.q === 'auto') SET.qa = 0; saveSet(); applyQual(); $('pQual').textContent = qualLabel(); sfx('click'); };
  $('readyBtn').onclick = () => inGame() && toggleReady();
  $('tasks').addEventListener('pointerdown', e => { e.stopPropagation(); if (UI.tkPin && !e.target.closest('.tksum,.tkhide')) return; /* (round 36f) touching the open list (to scroll it) keeps it open */ UI.tkPin = !UI.tkPin; UI.tkOpenT = 0; sfx('click'); });
  $('oAgain').onclick = () => { $('over').classList.add('hidden'); if (W && W.ai != null) { startSoloVs(W.mode, W.map || SET.map, W.kp, W.obj && W.obj.goal || SET.goal || 5); return; } /* (round 69) the same match against the computer again */ SLOT = freeSlot() || SLOT; /* (round 27) the run that just ended keeps its slot unless there's a free one */ if (NETROLE === 'host') { if (!NET.gctl || !NET.gctl.open) { NETROLE = 'solo'; startGame((Math.random() * 1e9) | 0, [SET.name || '幸存者'], SET.diff, 0, W ? W.mode : SET.mode, W ? W.map : SET.map); } else hostStart(); } else startGame((Math.random() * 1e9) | 0, [SET.name || '幸存者'], SET.diff, 0, W ? W.mode : SET.mode, W ? W.map : SET.map); };
  $('oLobby').onclick = () => { netSendCtl({ t: 'toLobby' }); backToLobby(); };
  $('oLoad').onclick = () => { const n = SLOT; if (!loadSlot(n)) { toast('存档没了', '#ff8a7a'); return; } $('over').classList.add('hidden'); continueGame(n); }; /* (round 51) */
  confirmBtn($('pLoad'), () => { const n = SLOT; if (!n || !loadSlot(n)) return; $('pause').classList.add('hidden'); STATE.paused = false; continueGame(n); });
  $('oEndless').onclick = () => { $('over').classList.add('hidden'); W.endless = true; W.over = null; W.phase = 'night'; dawn(); };
  $('oTitle').onclick = () => { netLeave(); W = null; showScreen('title'); };
  $('oHub').onclick = () => { netLeave(); location.href = '../'; };
  if (inArtifact()) { $('coopBox').classList.add('hidden'); $('artNote').classList.remove('hidden'); }
  uiMute(); renderBest();
}
