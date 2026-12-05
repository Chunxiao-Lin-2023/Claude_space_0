/* ===================== story engine: dialogue scenes, chapters, quest goals ===================== */
const NPC = {
  you: { n: '你', c: '#5a6a8a' }, zongguan: { n: '你', c: '#5a6a8a' }, yongzhe: { n: '勇者青川', c: '#2a6aa8' }, baiyan: { n: '白砚', c: '#6a6a6a' },
  huxian: { n: '狐先生', c: '#6a3a9a' }, c_mask: { n: '面具恶霸', c: '#a83a2a' }, guard: { n: '骷髅卫兵', c: '#6a7a8a' }
};
const HCOL = { water: '#2a7ab8', fire: '#b84a2a', wood: '#3a8a3a', light: '#b8902a', dark: '#6a3a9a', none: '#666' };
function spk(who) { if (!who) return null; if (HEROES[who]) return { n: HEROES[who].n, c: HCOL[HEROES[who].e] }; return NPC[who] || { n: who, c: '#555' }; }
let VN = null;
function vnOpen() {
  const v = $('#vn'); v.classList.add('on');
  v.innerHTML = '<div class="vbg"></div><div class="who"></div><div class="top"><button class="btn sm" id="vLog">记录</button><button class="btn sm' + (SET.vnAuto ? ' ok' : '') + '" id="vAuto">自动</button><button class="btn sm" id="vSkip">跳过 ▶▶</button></div><div class="box"><div class="nm" hidden></div><div class="tx"></div><div class="ch"></div><div class="nx">点击继续 ▾</div></div>';
  VN = { log: [], skip: false, cur: null, ex: null, last: null }; music('story'); blinkLoop();
  { const bx = $('#vn .box'), fit = () => v.style.setProperty('--bh', bx.offsetHeight + 'px'); fit(); if (window.ResizeObserver) new ResizeObserver(fit).observe(bx); }
  $('#vSkip').onclick = e => { e.stopPropagation(); VN.skip = true; VN.done && VN.done(); VN.tap && VN.tap(); };
  $('#vAuto').onclick = e => { e.stopPropagation(); SET.vnAuto = SET.vnAuto ? 0 : 1; saveSet(); e.currentTarget.classList.toggle('ok', !!SET.vnAuto); if (SET.vnAuto && VN.tap && !VN.typing) VN.tap(); };
  $('#vLog').onclick = e => { e.stopPropagation(); sheet(H('对话记录', '📜') + '<div class="small" style="line-height:1.8">' + VN.log.map(l => '<p>' + (l[0] ? '<b class="gold">' + l[0] + '</b>：' : '') + esc(l[1]) + '</p>').join('') + '</div>'); };
  $('#vn .box').onclick = () => { if (VN.typing) { VN.done(); return; } if (VN.tap) { sfx('page'); VN.tap(); } };
}
/* portraits blink: swap the neutral picture for its eyes-closed frame for a moment */
let blinkT = 0;
function blinkLoop() {
  clearTimeout(blinkT);
  blinkT = setTimeout(() => {
    const i = $('#vn .who img'), who = i && i.dataset.who;
    if (i && SET.motion && hasArt(who + '_k') && i.getAttribute('src') === face(who, 'n')) { const n = i.getAttribute('src'); i.src = ART(who + '_k'); setTimeout(() => { if (i.getAttribute('src') === ART(who + '_k')) i.src = n; }, 140); }
    if (VN) blinkLoop();
  }, 2200 + Math.random() * 3200);
}
function vnClose() { $('#vn').classList.remove('on'); $('#vn').innerHTML = ''; VN = null; music(B ? 'battle' : 'castle'); }
const BGS = { hall: ['#3a2458', '#120d1c'], pawn: ['#5a3418', '#1a100c'], dungeon: ['#1e2a3a', '#06080c'], forest: ['#1d4a2a', '#08140c'], alley: ['#4a2418', '#120806'], frost: ['#24485e', '#0a1620'], tomb: ['#33244a', '#0c0812'], rift: ['#8a7020', '#1a1406'], night: ['#20305a', '#05060c'] };
function vnBg(k) { const c = BGS[k] || BGS.hall; $('#vn .vbg').style.background = 'radial-gradient(90% 60% at 50% 30%,' + c[0] + ' 0%,' + c[1] + ' 75%)'; }
const SHY_RE = /喜欢你|心跳|脸红|陪我|晚安|别放开|不讨厌|想你|牵|暖一下/;
async function vnShow(who, ex, text, nameOverride) {
  const S2 = spk(who), w = $('#vn .who'); if (!w || !VN) return;
  if (ex === 'h' && HEROES[who] && hasArt(who + '_y') && SHY_RE.test(text)) ex = 'y';
  if (who && who !== 'you' && Y3.has(who)) {
    let box = w.querySelector('.y3box');
    if (!box || box.dataset.who !== who) { w.innerHTML = '<div class="y3box vn fade" data-who="' + who + '"></div>'; box = w.firstChild; VN.st = Y3.mount(box, who, { face: 'front', still: heroFull(who), fidget: 'slow' }); requestAnimationFrame(() => box.classList.add('in')); }
    box.style.opacity = 1; const st = VN.st, e0 = w.querySelector('.emo'); if (e0) e0.remove();
    if (st) st.ready.then(() => { if (!st.actor) return; st.actor.setEx(ex || 'n'); const g = { h: 'wave', y: 'shy', p: 'kiss', w: pick(['sway', 'legs']), l: pick(['lookback', 'hair']), u: 'hit' }[ex]; if (g && Math.random() < 0.55 && st.actor.anim === 'idle') st.play(g); else st.wake(4); }).catch(() => { });
  } else if (who && who !== 'you' && who !== 'zongguan' && (HEROES[who] || hasArt(who + '_n') || hasArt(who + '_a'))) {
    const src = face(who, ex || 'n'), style = HEROES[who] ? HEROES[who].style : 'flat';
    const old = w.querySelector('img');
    if (!old || old.dataset.who !== who) { if (hasArt(who + '_k')) new Image().src = ART(who + '_k'); w.innerHTML = '<img class="fade" data-who="' + who + '" src="' + src + '">'; requestAnimationFrame(() => { const i = w.querySelector('img'); if (i) i.classList.remove('fade'); }); }
    else if (old.getAttribute('src') !== src) old.src = src;
    const e = w.querySelector('.emo'); if (e) e.remove();
    if (ex && ex !== 'n' && !hasArt(who + '_' + ex) && EMOTE[ex]) w.insertAdjacentHTML('beforeend', '<div class="emo">' + EMOTE[ex] + '</div>');
  } else if (!who) { /* narration keeps the last portrait dimmed */ const i = w.querySelector('img,.y3box'); if (i) i.style.opacity = .35; }
  if (who) { const i = w.querySelector('img,.y3box'); if (i) i.style.opacity = who === 'you' ? .55 : 1; }
  const nm = $('#vn .nm'), tx = $('#vn .tx');
  const name = nameOverride || (S2 && S2.n);
  if (name) { nm.hidden = false; nm.textContent = name; nm.style.background = (S2 && S2.c) || '#555'; } else nm.hidden = true;
  tx.className = 'tx' + (who ? '' : ' nar'); tx.textContent = text; $('#vn .ch').innerHTML = ''; $('#vn .nx').hidden = false;
  VN.log.push([name || '', text]); if (!VN.skip) { if (name && name !== VN.last) sfx('stamp'); else sfx('blip'); } VN.last = name;
  if (VN.skip) return sleep(0);
  const V = VN, sp = [0, 30, 14][SET.tw] || 0;
  if (sp && SET.motion && text.length > 2) {
    tx.textContent = ''; V.typing = true;
    await new Promise(r => { let i = 0; const fin = () => { clearTimeout(V.tt); tx.textContent = text; V.typing = false; V.done = null; r(); };
      V.done = fin; const step = () => { if (VN !== V) return r(); i++; tx.textContent = text.slice(0, i); if (i >= text.length) fin(); else V.tt = setTimeout(step, sp); }; step(); });
    if (VN !== V || V.skip) return;
  }
  return new Promise(r => { V.tap = () => { V.tap = null; clearTimeout(V.at); r(); }; if (SET.vnAuto) V.at = setTimeout(() => V.tap && V.tap(), 1100 + text.length * 65); });
}
async function vnChoice(opts) {
  $('#vn .nx').hidden = true; VN.skip = false;
  return new Promise(r => {
    $('#vn .ch').innerHTML = opts.map((o, i) => '<button data-i="' + i + '">' + esc(o.t) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</button>').join('');
    $$('#vn .ch button').forEach(b => b.onclick = e => { e.stopPropagation(); sfx('tap'); const o = opts[+b.dataset.i]; VN.log.push(['你', o.t]); r(o); });
  });
}
function chapterCard(t, sub) { const v = $('#vn'); v.insertAdjacentHTML('beforeend', '<div class="title"><b>' + t + '</b><span>' + (sub || '') + '</span></div>'); sfx('magic'); return sleep(VN && VN.skip ? 300 : 2300).then(() => { const e = $('#vn .title'); e && e.remove(); }); }
/* run a scene: SCENES[id] is an array of [who, ex, text] | {ch:[...]} | {bg} | {title, sub} | {set} | {res} | {fn} */
async function playScene(id, opts = {}) {
  const sc = SCENES[id]; if (!sc) return null;
  vnOpen(); let result = null;
  for (let i = 0; i < sc.length; i++) {
    const s = sc[i];
    if (Array.isArray(s)) { await vnShow(s[0], s[1], typeof s[2] === 'function' ? s[2]() : s[2]); continue; }
    if (s.bg) vnBg(s.bg);
    if (s.title) await chapterCard(s.title, s.sub);
    if (s.set) S.story.flags[s.set] = 1;
    if (s.res) result = s.res;
    if (s.fn) await s.fn();
    if (s.ch) {
      const o = await vnChoice(s.ch);
      if (o.set) S.story.flags[o.set] = 1; if (o.res) result = o.res; if (o.fn) await o.fn();
      S.story.choices[id] = o.t;
      if (o.lines) for (const l of o.lines) await vnShow(l[0], l[1], l[2]);
      if (o.end) break;
    }
  }
  vnClose(); S.story.done[id] = 1; save();
  return result;
}
async function playLines(lines, name) { vnOpen(); vnBg('night'); for (const l of lines) await vnShow(l[0], l[1], l[2], name); vnClose(); }
function memoirSheet() {
  const tt = k => SCENE_TITLE[k] || (k.startsWith('bond_') ? HEROES[k.split('_')[1]].n + ' · 羁绊 ' + k.split('_')[2] : null);
  const ids = Object.keys(S.story.done).filter(k => SCENES[k] && tt(k));
  sheet(H('回忆录', '📜') + (ids.length ? '<div class="opts">' + ids.map(k => '<button class="li" data-s="' + k + '"><div class="grow"><b>' + tt(k) + '</b>' + (S.story.choices[k] ? '<div class="small dim">你选了：' + esc(S.story.choices[k]) + '</div>' : '') + '</div></button>').join('') + '</div>' : '<p class="dim">还没有看过剧情。</p>'));
  $$('.sheet [data-s]').forEach(b => b.onclick = async () => { closeSheet(); const keep = JSON.stringify(S.story); await playScene(b.dataset.s); S.story = JSON.parse(keep); save(); });
}
/* ---------- main quest ---------- */
const STEPS = [
  { id: 'c1a', ch: 1, t: '把魂火井升到 Lv3', p: () => [S.fl.hunhuo.lv, 3] },
  { id: 'c1b', ch: 1, t: '在夜当铺接待 3 位客人', p: () => [S.stats.customers, 3] },
  { id: 'c1c', ch: 1, t: '雇一名仆从，并安排到楼层上', p: () => [Object.values(S.fl).reduce((a, f) => a + f.serv, 0), 1], end: 'ch2_open' },
  { id: 'c2a', ch: 2, t: '建造灯笼坊', p: () => [S.fl.denglong.lv, 1] },
  { id: 'c2b', ch: 2, t: '出征：通关魔境之森第 3 关', p: () => [regClear('forest'), 3] },
  { id: 'c2c', ch: 2, t: '用契约灯笼收服一只魔物', p: () => [S.stats.caught, 1] },
  { id: 'c2d', ch: 2, t: '城堡各层等级合计达到 16', p: () => [Object.values(S.fl).reduce((a, f) => a + f.lv, 0), 16], end: 'ch3_open' },
  { id: 'c3a', ch: 3, t: '击退来袭的勇者小队', p: () => [S.story.flags.raid1 ? 1 : 0, 1] },
  { id: 'c3b', ch: 3, t: '建造地牢', p: () => [S.fl.dilao.lv, 1] },
  { id: 'c3c', ch: 3, t: '劝降圣女罗萨琳', p: () => [S.heroes.rosalyn ? 1 : 0, 1] },
  { id: 'c3d', ch: 3, t: '把地牢升到 Lv3，看看最深处', p: () => [S.fl.dilao.lv, 3], end: 'ch3_feiye' },
  { id: 'c3e', ch: 3, t: '劝降吸血伯爵绯夜', p: () => [S.heroes.feiye ? 1 : 0, 1], end: 'ch4_open' },
  { id: 'c4a', ch: 4, t: '打败魔境之森的首领', p: () => [regClear('forest'), 8] },
  { id: 'c4b', ch: 4, t: '劝降森之藤妖青藤', p: () => [S.heroes.qingteng ? 1 : 0, 1] },
  { id: 'c4c', ch: 4, t: '通关妖市暗巷，救出被扣下的信使', p: () => [regClear('alley'), 8] },
  { id: 'c4d', ch: 4, t: '伙伴达到 8 位', p: () => [Object.keys(S.heroes).length, 8], end: 'ch5_open' },
  { id: 'c5a', ch: 5, t: '修复魔王寝殿（建造到 Lv1）', p: () => [S.fl.qindian.lv, 1] },
  { id: 'c5b', ch: 5, t: '通关霜原', p: () => [regClear('frost'), 8] },
  { id: 'c5c', ch: 5, t: '通关骨墓园', p: () => [regClear('tomb'), 8] },
  { id: 'c5d', ch: 5, t: '通关天界裂隙', p: () => [regClear('rift'), 10], end: 'ch6_open' },
  { id: 'c6a', ch: 6, t: '打败裂隙深处的曜璃', p: () => [regClear('rift2'), 6] },
  { id: 'c6b', ch: 6, t: '劝降曜璃', p: () => [S.heroes.yanli ? 1 : 0, 1], end: 'ending1' },
  { id: 'free', ch: 7, t: '第一部完 · 收集所有伙伴和魔物', p: () => [Object.keys(S.heroes).length + Object.keys(SPECIES).filter(k => S.story.flags['dex_' + k]).length, HERO_ORDER.length + Object.keys(SPECIES).length] }
];
const stepOf = () => STEPS.find(s => s.id === S.story.step) || STEPS[STEPS.length - 1];
function storyAllows(k) { return !!S.story.flags.intro; }
const goalSig = () => { if (!S) return ''; const s = stepOf(), [a, b] = s.p(); return s.id + a + '/' + b; };
function renderGoal() {
  const s = stepOf(), [a, b] = s.p(), done = a >= b && s.id !== 'free';
  const g = $('#goal'); g.classList.toggle('done', done);
  g.innerHTML = '<span class="tg">' + (s.id === 'free' ? '自由' : '第' + '一二三四五六七'[Math.min(6, s.ch - 1)] + '章') + '</span><span class="gt">' + s.t + '</span><span class="gp">' + (done ? '完成 ✓' : Math.min(a, b) + '/' + b) + '</span>';
}
function goalSheet() {
  const s = stepOf(), [a, b] = s.p(), done = a >= b && s.id !== 'free';
  const list = STEPS.filter(x => x.ch === s.ch);
  sheet(H('主线 · 第 ' + s.ch + ' 章', '📜') + '<div class="opts">' + list.map(x => { const i = STEPS.indexOf(x), cur = STEPS.indexOf(s); const [p, q] = x.p();
    return '<div class="li ' + (x === s ? 'on' : '') + '"><span style="width:24px;text-align:center">' + (i < cur ? '✓' : x === s ? '▶' : '·') + '</span><div class="grow">' + x.t + '</div><span class="small ' + (i < cur ? 'okc' : 'dim') + '">' + (i < cur ? '完成' : Math.min(p, q) + '/' + q) + '</span></div>'; }).join('') + '</div>' + goalHint(s) +
    (done ? '<button class="btn pri w" id="gGo" style="margin-top:8px">继续剧情</button>' : ''));
  if ($('#gGo')) $('#gGo').onclick = () => { closeSheet(); storyCheck(true); };
}
function goalHint(s) {
  const H2 = { c1a: '城堡页面里点魂火井右边的「升级」。', c1b: '去「当铺」页面，鉴定一下再出价。', c1c: '城堡页下方「仆从 · 管理」，雇一名再按 ＋ 安排。', c2a: '灯笼坊在城堡第四层。', c2b: '「出征」→ 魔境之森。', c2c: '把野生魔物打到半血以下，手动回合点「🪔 收服」（自动战斗不会用灯笼）。',
    c2d: '升级各层楼。', c3a: '城门外的勇者小队：出征页或顶部的红色提示点「迎战」。', c3b: '地牢在城堡第六层。', c3c: '「伙伴」页 → 地牢 → 去见她。每次劝降之间要等一会儿，挂机也算时间。', c3d: '继续升级地牢。', c3e: '同样在地牢里劝降。',
    c4a: '魔境之森第 8 关是首领。带上火属性的伙伴或魔物克制她。', c4b: '首领被带回了地牢。', c4c: '妖市暗巷第 8 关。', c4d: '当铺会来新的客人；出征首领也能带回俘虏。', c5a: '魔王寝殿在城堡顶层，现在可以修了。', c5b: '霜原在出征页。', c5c: '骨墓园在出征页。', c5d: '天界裂隙在出征页。', c6a: '裂隙深处在出征页的最下面。', c6b: '地牢里。', free: '第一部的主线结束了。城堡、当铺、出征都会一直运转。' };
  return '<p class="small dim">提示：' + (H2[s.id] || '') + '</p>';
}
let storyBusy = false;
async function storyCheck(force) {
  if (!S || storyBusy || B) return;
  const s = stepOf(); if (s.id === 'free') return;
  const [a, b] = s.p(); if (a < b) return;
  if (s.end && !force && !S.story.flags.autoStory && TAB && document.querySelector('#veil.on')) return;
  storyBusy = true;
  try {
    if (s.end) { await sleep(300); await playScene(s.end); }
    const i = STEPS.indexOf(s); const nx = STEPS[i + 1];
    S.story.step = nx.id; if (nx.ch > S.ch) S.ch = nx.ch;
    onChapter(); save(); render(); toast('📜 新目标：' + nx.t);
  } finally { storyBusy = false; }
  storyCheck();
}
function onChapter() {
  if (S.ch >= 2 && !S.heroes.shudeng) recruit('shudeng', true);
  if (S.ch >= 3 && !S.story.flags.raidsOn) { S.story.flags.raidsOn = 1; if (!S.story.flags.raid1) S.raid.pending = makeRaid(); }
  if (S.ch >= 5) { S.story.flags.qindian = 1; S.story.flags.crack = 1; }
  if (S.ch >= 6) S.story.flags.rift2 = 1;
}
