/* ===================== story engine: dialogue scenes, chapters, quest goals ===================== */
const NPC = {
  you: { n: '你', c: '#5a6a8a' }, zongguan: { n: '你', c: '#5a6a8a' }, yongzhe: { n: '勇者青川', c: '#2a6aa8' }, baiyan: { n: '白砚', c: '#6a6a6a' },
  huxian: { n: '狐先生', c: '#6a3a9a' }, c_mask: { n: '面具恶霸', c: '#a83a2a' }, guard: { n: '骷髅卫兵', c: '#6a7a8a' },
  ying: { n: '影', c: '#2a2438' }, wangshu: { n: '望舒', c: '#8a9ab8' }, shouyue: { n: '收月使', c: '#9aa4b4' }, wumian: { n: '无面大祭司', c: '#4a4a4a' }, yelan_mo: { n: '夜阑', c: '#6a3aa8' }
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
function vnClose() { $('#vn').classList.remove('on'); $('#vn').innerHTML = ''; VN = null; music(B ? 'battle' : 'castle'); setTimeout(toastPump, 200); }
const BGS = { hall: ['#3a2458', '#120d1c'], pawn: ['#5a3418', '#1a100c'], dungeon: ['#1e2a3a', '#06080c'], forest: ['#1d4a2a', '#08140c'], alley: ['#4a2418', '#120806'], frost: ['#24485e', '#0a1620'], tomb: ['#33244a', '#0c0812'], rift: ['#8a7020', '#1a1406'], night: ['#20305a', '#05060c'],
  moon: ['#3a4a7a', '#0a0c1a'], sea: ['#1a4a6a', '#04121c'], shrine: ['#6a2a3a', '#1a0a10'], mountain: ['#2a4a3a', '#0a120e'], tea: ['#5a4a2a', '#18120a'], circus: ['#6a2a5a', '#1a0a16'], manor: ['#2a2a3a', '#08080e'], market: ['#6a3a1a', '#1a0e06'], heaven: ['#8a8aa8', '#2a2a40'] };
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
  if (S && S.story && S.story.line === 2 && SCENES['x_' + id]) id = 'x_' + id;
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
    if (s.join && HEROES[s.join] && !S.heroes[s.join]) { recruit(s.join, true); LOG.unshift([now(), '💃 ' + HEROES[s.join].n + ' 成为了伙伴']); await notice('💃', HEROES[s.join].n + ' 成为了伙伴！', HEROES[s.join].t + ' · 在「伙伴」页可以找她聊天', heroFull(s.join)); }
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
const STEPS1 = [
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
/* ---------- line 2: 《百夜赎月》 (round 17 restart). ch = progression tier (unlocks), nc = story chapter ---------- */
const flSum = () => Object.values(S.fl).reduce((a, f) => a + f.lv, 0);
const heroN = () => Object.keys(S.heroes).length;
const bondSum = () => Object.values(S.heroes).reduce((a, h) => a + (h.bond || 0), 0);
const evoN = () => S.pets.filter(p => p.evo >= 1).length;
const hasH = id => () => [S.heroes[id] ? 1 : 0, 1];
const flv = (id, n) => () => [S.fl[id].lv, n];
const NC_TITLE = ['', '暴雨夜的当票', '柜台下的黑团子', '月亮缺了一角', '提灯的姑娘', '森林在哭', '藤妖的误会', '没寄出的信', '城门外的脚步声', '刺客与夜宵', '地牢最深处',
  '百夜祭开市', '双子魔术', '猫咖与青蛇', '被扣下的月兔', '祭典最后一夜', '霜原的狼', '冰湖下的水灵', '名单上的名字', '唱歌的人鱼', '教团的船',
  '酒与角', '独眼修女', '九尾的空尾巴', '裂隙', '见习天使', '裂隙那头', '无面', '九十九样', '第一百夜', '夜当'];
const NC_AFTER = { 10: 'x_ch3_feiye' };
const pNC = n => 'n' + String(n).padStart(2, '0');
/* round 17b: chapter openings were long; split each at a choice near the middle. The second half (…_open_b) plays when the
   chapter's first goal is done (or just before the chapter's ending if it has only one goal). Ch10 stays whole (x_ch3_feiye follows it). */
function splitStory() {
  for (let n = 1; n <= 30; n++) {
    const id = pNC(n) + '_open', sc = SCENES[id]; if (!sc || n === 10) continue;
    const L = sc.map((e, i) => Array.isArray(e) ? i : -1).filter(i => i >= 0); if (L.length < 36) continue;
    const mid = L[Math.floor(L.length / 2)]; let best = -1, bd = 1e9;
    sc.forEach((e, i) => { if (e && e.ch && i > L[Math.floor(L.length * 0.35)] && i < L[Math.floor(L.length * 0.7)] && Math.abs(i - mid) < bd) { bd = Math.abs(i - mid); best = i; } });
    if (best < 0) continue;
    let bg = null; for (let i = 0; i <= best; i++) if (sc[i] && sc[i].bg) bg = sc[i].bg;
    SCENES[id + '_b'] = (bg ? [{ bg }] : []).concat(sc.slice(best + 1)); SCENES[id] = sc.slice(0, best + 1);
  }
}
async function playOpenB(nc) { const k = pNC(nc) + '_open_b'; if (SCENES[k] && !S.story.done[k]) { await sleep(300); await playScene(k); } }
const FIGHTS = {
  wumian: { title: '无面大祭司', lv: 50, foes: () => [mkFoe({ n: '收月使', art: 'adv', e: 'light', st: [190, 22, 13, 12], sk: 'holy_heal' }, 48), mkFoe('cust:c_mask', 52, '无面大祭司'), mkFoe({ n: '收月使', art: 'adv', e: 'light', st: [190, 22, 13, 12], sk: 'hero_slash' }, 48)], bg: ['#0a0a0e', '#2a2a34'] },
  shouyue: { title: '第一百夜 · 收月使', lv: 56, foes: () => [mkFoe({ n: '收月使', art: 'adv', e: 'light', st: [190, 22, 13, 12], sk: 'hero_slash' }, 55), mkFoe({ n: '收月使长', art: 'adv', e: 'light', st: [260, 26, 16, 13], sk: 'holy_heal', lead: 1 }, 57), mkFoe({ n: '收月使', art: 'adv', e: 'light', st: [190, 22, 13, 12], sk: 'hero_slash' }, 55)], bg: ['#1a2040', '#3a4a7a'] }
};
const fightP = k => () => [S.story.flags['fight_' + k] ? 1 : 0, 1];
async function storyFight(k) {
  const F = FIGHTS[k]; if (!F || B) return;
  const res = await startBattle({ title: F.title, foes: F.foes(), bg: F.bg, capture: false, flee: true, soulMul: 3, gem: 10 });
  if (res && res.win) { S.story.flags['fight_' + k] = 1; save(); storyCheck(); }
}
const STEPS2 = [
  { id: 'n01a', nc: 1, ch: 1, t: '把魂火井升到 Lv3', p: flv('hunhuo', 3) },
  { id: 'n01b', nc: 1, ch: 1, t: '在夜当铺接待 3 位客人', p: () => [S.stats.customers, 3] },
  { id: 'n02a', nc: 2, ch: 1, t: '雇一名仆从，并安排到楼层上', p: () => [Object.values(S.fl).reduce((a, f) => a + f.serv, 0), 1] },
  { id: 'n02b', nc: 2, ch: 1, t: '城堡各层等级合计达到 8', p: () => [flSum(), 8] },
  { id: 'n03a', nc: 3, ch: 1, t: '把夜当铺升到 Lv3', p: flv('dangpu', 3) },
  { id: 'n03b', nc: 3, ch: 1, t: '在夜当铺接待 10 位客人', p: () => [S.stats.customers, 10] },
  { id: 'n04a', nc: 4, ch: 2, t: '建造灯笼坊', p: flv('denglong', 1) },
  { id: 'n04b', nc: 4, ch: 2, t: '出征：通关魔境之森第 3 关', p: () => [regClear('forest'), 3] },
  { id: 'n04c', nc: 4, ch: 2, t: '用契约灯笼收服一只魔物', p: () => [S.stats.caught, 1] },
  { id: 'n05a', nc: 5, ch: 2, t: '建造魔晶矿', p: flv('mojing', 1) },
  { id: 'n05b', nc: 5, ch: 2, t: '城堡各层等级合计达到 16', p: () => [flSum(), 16] },
  { id: 'n05c', nc: 5, ch: 2, t: '出征：通关魔境之森第 5 关', p: () => [regClear('forest'), 5] },
  { id: 'n06a', nc: 6, ch: 2, t: '打败魔境之森的首领（第 8 关）', p: () => [regClear('forest'), 8] },
  { id: 'n06b', nc: 6, ch: 2, t: '劝降森之藤妖青藤', p: hasH('qingteng') },
  { id: 'n07a', nc: 7, ch: 3, t: '建造魔物食堂', p: flv('shitang', 1) },
  { id: 'n07b', nc: 7, ch: 3, t: '拥有 5 只魔物', p: () => [S.pets.length, 5] },
  { id: 'n07c', nc: 7, ch: 3, t: '在夜当铺接待 25 位客人', p: () => [S.stats.customers, 25] },
  { id: 'n08a', nc: 8, ch: 3, t: '建造地牢', p: flv('dilao', 1) },
  { id: 'n08b', nc: 8, ch: 3, t: '击退来袭的勇者小队', p: () => [S.story.flags.raid1 ? 1 : 0, 1] },
  { id: 'n08c', nc: 8, ch: 3, t: '劝降圣女罗萨琳', p: hasH('rosalyn') },
  { id: 'n09a', nc: 9, ch: 3, t: '把地牢升到 Lv3', p: flv('dilao', 3) },
  { id: 'n09b', nc: 9, ch: 3, t: '伙伴达到 10 位', p: () => [heroN(), 10] },
  { id: 'n10a', nc: 10, ch: 3, t: '劝降吸血伯爵绯夜', p: hasH('feiye') },
  { id: 'n10b', nc: 10, ch: 3, t: '城堡各层等级合计达到 30', p: () => [flSum(), 30] },
  { id: 'n11a', nc: 11, ch: 3, t: '把夜当铺升到 Lv6', p: flv('dangpu', 6) },
  { id: 'n11b', nc: 11, ch: 3, t: '在夜当铺接待 50 位客人', p: () => [S.stats.customers, 50] },
  { id: 'n12a', nc: 12, ch: 4, t: '出征：通关妖市暗巷第 4 关', p: () => [regClear('alley'), 4] },
  { id: 'n12b', nc: 12, ch: 4, t: '累计收服 8 只魔物', p: () => [S.stats.caught, 8] },
  { id: 'n13a', nc: 13, ch: 4, t: '建造演武场', p: flv('xunlian', 1) },
  { id: 'n13b', nc: 13, ch: 4, t: '伙伴达到 16 位', p: () => [heroN(), 16] },
  { id: 'n14a', nc: 14, ch: 4, t: '打败妖市暗巷的首领（第 8 关）', p: () => [regClear('alley'), 8] },
  { id: 'n15a', nc: 15, ch: 4, t: '城堡各层等级合计达到 50', p: () => [flSum(), 50] },
  { id: 'n15b', nc: 15, ch: 4, t: '伙伴羁绊合计 20 颗心', p: () => [bondSum(), 20] },
  { id: 'n16a', nc: 16, ch: 4, t: '出征：通关霜原第 4 关', p: () => [regClear('frost'), 4] },
  { id: 'n16b', nc: 16, ch: 4, t: '让一只魔物进化', p: () => [evoN(), 1] },
  { id: 'n17a', nc: 17, ch: 5, t: '打败霜原的首领（第 8 关）', p: () => [regClear('frost'), 8] },
  { id: 'n17b', nc: 17, ch: 5, t: '让霜原水灵汐成为伙伴', p: hasH('xi') },
  { id: 'n18a', nc: 18, ch: 5, t: '修复魔王寝殿（建造到 Lv1）', p: flv('qindian', 1) },
  { id: 'n18b', nc: 18, ch: 5, t: '伙伴达到 22 位', p: () => [heroN(), 22] },
  { id: 'n19a', nc: 19, ch: 5, t: '累计收服 15 只魔物', p: () => [S.stats.caught, 15] },
  { id: 'n19b', nc: 19, ch: 5, t: '演武场升到 Lv3', p: flv('xunlian', 3) },
  { id: 'n20a', nc: 20, ch: 5, t: '城堡各层等级合计达到 70', p: () => [flSum(), 70] },
  { id: 'n20b', nc: 20, ch: 5, t: '在夜当铺接待 120 位客人', p: () => [S.stats.customers, 120] },
  { id: 'n21a', nc: 21, ch: 5, t: '出征：通关骨墓园第 4 关', p: () => [regClear('tomb'), 4] },
  { id: 'n21b', nc: 21, ch: 5, t: '演武场升到 Lv5', p: flv('xunlian', 5) },
  { id: 'n22a', nc: 22, ch: 6, t: '打败骨墓园的首领（第 8 关）', p: () => [regClear('tomb'), 8] },
  { id: 'n22b', nc: 22, ch: 6, t: '劝降独眼修女玛瑙', p: hasH('manao') },
  { id: 'n23a', nc: 23, ch: 6, t: '伙伴达到 30 位', p: () => [heroN(), 30] },
  { id: 'n23b', nc: 23, ch: 6, t: '伙伴羁绊合计 45 颗心', p: () => [bondSum(), 45] },
  { id: 'n24a', nc: 24, ch: 6, t: '出征：通关天界裂隙第 5 关', p: () => [regClear('rift'), 5] },
  { id: 'n24b', nc: 24, ch: 6, t: '打败天界裂隙的首领（第 10 关）', p: () => [regClear('rift'), 10] },
  { id: 'n25a', nc: 25, ch: 6, t: '城堡各层等级合计达到 100', p: () => [flSum(), 100] },
  { id: 'n25b', nc: 25, ch: 6, t: '魔王寝殿升到 Lv3', p: flv('qindian', 3) },
  { id: 'n26a', nc: 26, ch: 6, t: '出征：通关裂隙深处第 3 关', p: () => [regClear('rift2'), 3] },
  { id: 'n26b', nc: 26, ch: 6, t: '打败裂隙深处的曜璃（第 6 关）', p: () => [regClear('rift2'), 6] },
  { id: 'n26c', nc: 26, ch: 6, t: '劝降曜璃', p: hasH('yanli') },
  { id: 'n27a', nc: 27, ch: 7, t: '迎战无面大祭司', p: fightP('wumian'), fight: 'wumian' },
  { id: 'n27b', nc: 27, ch: 7, t: '伙伴达到 40 位', p: () => [heroN(), 40] },
  { id: 'n28a', nc: 28, ch: 7, t: '伙伴羁绊合计 80 颗心', p: () => [bondSum(), 80] },
  { id: 'n28b', nc: 28, ch: 7, t: '城堡各层等级合计达到 140', p: () => [flSum(), 140] },
  { id: 'n29a', nc: 29, ch: 7, t: '第一百夜：迎战收月使', p: fightP('shouyue'), fight: 'shouyue' },
  { id: 'n29b', nc: 29, ch: 7, t: '魔王寝殿升到 Lv5', p: flv('qindian', 5) },
  { id: 'n30a', nc: 30, ch: 7, t: '城堡各层等级合计达到 160', p: () => [flSum(), 160] },
  { id: 'free', nc: 31, ch: 7, t: '《百夜赎月》完 · 集齐全部伙伴和魔物', p: () => [heroN() + Object.keys(SPECIES).filter(k => S.story.flags['dex_' + k]).length, HERO_ORDER.length + Object.keys(SPECIES).length] }
];
let STEPS = STEPS1;
function setLine() { STEPS = S && S.story && S.story.line === 2 ? STEPS2 : STEPS1; }
const isL2 = () => !!(S && S.story && S.story.line === 2);
const CN_NUM = n => n <= 10 ? '零一二三四五六七八九十'[n] : n < 20 ? '十' + (n % 10 ? '零一二三四五六七八九'[n % 10] : '') : '零一二三四五六七八九'[Math.floor(n / 10)] + '十' + (n % 10 ? '零一二三四五六七八九'[n % 10] : '');
const chLabel = s => s.nc ? '第' + CN_NUM(Math.min(30, s.nc)) + '章' : '第' + '一二三四五六七'[Math.min(6, s.ch - 1)] + '章';
const stepOf = () => STEPS.find(s => s.id === S.story.step) || STEPS[STEPS.length - 1];
function storyAllows(k) { return !!S.story.flags.intro; }
const goalSig = () => { if (!S) return ''; const s = stepOf(), [a, b] = s.p(); return s.id + a + '/' + b; };
function renderGoal() {
  const s = stepOf(), [a, b] = s.p(), done = a >= b && s.id !== 'free';
  const g = $('#goal'); g.classList.toggle('done', done);
  g.innerHTML = '<span class="tg">' + (s.id === 'free' ? '自由' : chLabel(s)) + '</span><span class="gt">' + s.t + '</span><span class="gp">' + (done ? '完成 ✓' : Math.min(a, b) + '/' + b) + '</span>';
}
function goalSheet() {
  const s = stepOf(), [a, b] = s.p(), done = a >= b && s.id !== 'free';
  const list = STEPS.filter(x => s.nc ? x.nc === s.nc : x.ch === s.ch);
  sheet(H('主线 · ' + (s.nc ? chLabel(s) + (NC_TITLE[s.nc] ? ' · ' + NC_TITLE[s.nc] : '') : '第 ' + s.ch + ' 章'), '📜') + '<div class="opts">' + list.map(x => { const i = STEPS.indexOf(x), cur = STEPS.indexOf(s); const [p, q] = x.p();
    return '<div class="li ' + (x === s ? 'on' : '') + '"><span style="width:24px;text-align:center">' + (i < cur ? '✓' : x === s ? '▶' : '·') + '</span><div class="grow">' + x.t + '</div><span class="small ' + (i < cur ? 'okc' : 'dim') + '">' + (i < cur ? '完成' : Math.min(p, q) + '/' + q) + '</span></div>'; }).join('') + '</div>' + goalHint(s) +
    (done ? '<button class="btn pri w" id="gGo" style="margin-top:8px">继续剧情</button>' : '') +
    (!done && s.fight ? '<button class="btn red w" id="gFight" style="margin-top:8px">⚔ ' + FIGHTS[s.fight].title + '<small>推荐 Lv' + FIGHTS[s.fight].lv + '</small></button>' : '') +
    (s.nc && S.story.done['n' + String(s.nc).padStart(2, '0') + '_open'] ? '<button class="btn sm w" id="gRe" style="margin-top:6px">重看本章开场</button>' : ''));
  if ($('#gGo')) $('#gGo').onclick = () => { closeSheet(); storyCheck(true); };
  if ($('#gFight')) $('#gFight').onclick = () => { closeSheet(); storyFight(s.fight); };
  if ($('#gRe')) $('#gRe').onclick = async () => { closeSheet(); await playScene(pNC(s.nc) + '_open'); const b = pNC(s.nc) + '_open_b'; if (SCENES[b] && S.story.done[b]) await playScene(b); };
}
function goalHint(s) {
  const H2 = { c1a: '城堡页面里点魂火井右边的「升级」。', c1b: '去「当铺」页面，鉴定一下再出价。', c1c: '城堡页下方「仆从 · 管理」，雇一名再按 ＋ 安排。', c2a: '灯笼坊在城堡第四层。', c2b: '「出征」→ 魔境之森。', c2c: '把野生魔物打到半血以下，手动回合点「🪔 收服」（自动战斗不会用灯笼）。',
    c2d: '升级各层楼。', c3a: '城门外的勇者小队：出征页或顶部的红色提示点「迎战」。', c3b: '地牢在城堡第六层。', c3c: '「伙伴」页 → 地牢 → 去见她。每次劝降之间要等一会儿，挂机也算时间。', c3d: '继续升级地牢。', c3e: '同样在地牢里劝降。',
    c4a: '魔境之森第 8 关是首领。带上火属性的伙伴或魔物克制她。', c4b: '首领被带回了地牢。', c4c: '妖市暗巷第 8 关。', c4d: '当铺会来新的客人；出征首领也能带回俘虏。', c5a: '魔王寝殿在城堡顶层，现在可以修了。', c5b: '霜原在出征页。', c5c: '骨墓园在出征页。', c5d: '天界裂隙在出征页。', c6a: '裂隙深处在出征页的最下面。', c6b: '地牢里。', free: '第一部的主线结束了。城堡、当铺、出征都会一直运转。' };
  const L2 = t => /魂火井|夜当铺升|灯笼坊|魔晶矿|食堂|地牢升|建造地牢|演武场|寝殿/.test(t) ? '在「城堡」页面升级或建造对应楼层。' : /接待/.test(t) ? '去「当铺」页面接待客人。' : /出征|首领/.test(t) ? '「出征」页面选择地区。首领在最后一关。' : /收服|魔物/.test(t) ? '把野生魔物打到半血以下，再用契约灯笼收服。' : /进化/.test(t) ? '魔物升到等级后，在魔物详情里进化。' : /劝降|成为伙伴/.test(t) ? '「伙伴」页 → 地牢 → 去见她。' : /伙伴达到/.test(t) ? '剧情、当铺的熟客委托、首领和地牢都会带来新伙伴。' : /羁绊/.test(t) ? '多和伙伴聊天、约会、送礼。' : /迎战/.test(t) ? '点开主线目标，按「迎战」开打。' : /合计/.test(t) ? '升级各层楼。' : '';
  return '<p class="small dim">提示：' + (H2[s.id] || L2(s.t)) + '</p>';
}
let storyBusy = false;
async function storyCheck(force) {
  if (!S || storyBusy || B) return;
  const s = stepOf(); if (s.id === 'free') return;
  const [a, b] = s.p(); if (a < b) return;
  if ((s.end || (s.nc && STEPS[STEPS.indexOf(s) + 1].nc !== s.nc)) && !force && !S.story.flags.autoStory && TAB && document.querySelector('#veil.on')) return;
  storyBusy = true;
  try {
    if (s.end) { await sleep(300); await playScene(s.end); }
    const i = STEPS.indexOf(s); const nx = STEPS[i + 1];
    if (s.nc && nx.nc === s.nc) await playOpenB(s.nc);
    if (s.nc && nx.nc !== s.nc) { const p = pNC; await playOpenB(s.nc);
      await sleep(300); await playScene(p(s.nc) + '_end');
      if (nx.nc <= 30) { await playScene(p(nx.nc) + '_open'); if (NC_AFTER[nx.nc]) await playScene(NC_AFTER[nx.nc]); } }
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
