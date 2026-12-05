/* ===================== expeditions: regions, stages, patrols, hero raids ===================== */
const regClear = id => (S.reg[id] || 0);
const regOpen = r => S.ch >= r.ch && (r.id !== 'rift2' || S.story.flags.rift2);
function renderExpe() {
  let h = '';
  if (S.raid.pending) h += '<div class="card row" style="border-color:#a8462a;background:#2a1210"><div class="grow"><b class="redc">⚔ 勇者小队在城门外</b><div class="small dim">他们不走，城里各层产出 -25%。</div></div><button class="btn red" id="eRaid">迎战</button></div>';
  else if (S.story.flags.raidsOn) h += '<div class="small dim" style="margin:2px 4px 6px">下一支勇者小队大约 ' + fmtDur((S.raid.next - now()) / 1000) + '后到 · 守城战绩 ' + S.raid.won + ' 胜 ' + S.raid.lost + ' 负</div>';
  h += conqHtml();
  h += '<div class="sec">出征队伍</div>' + partyHtml();
  h += '<div class="sec">巡猎（挂机）</div>' + patrolHtml();
  h += '<div class="sec">野外狩猎 <span class="small dim" style="font-weight:normal">回合制战斗，收服魔物</span></div>';
  h += '<div class="regions" style="margin-top:8px">' + REGIONS.map(r => {
    const op = regOpen(r), c = regClear(r.id);
    return '<div class="region ' + (op ? '' : 'lock') + '" data-r="' + r.id + '" style="background:linear-gradient(120deg,' + r.bg[1] + ',' + r.bg[0] + ')"><div class="rn serif">' + r.n + '</div>' +
      '<div class="small dim">' + (op ? r.desc : (r.id === 'rift2' ? '主线推进后开启' : '第 ' + r.ch + ' 章开启')) + '</div><div class="small" style="margin-top:4px">' + (op ? '推荐等级 ' + r.lv + '+ · 进度 ' + c + ' / ' + r.stages + (c >= r.stages ? ' <span class="gold">已通关</span>' : '') : '') + '</div>' +
      '<div class="pets">' + r.foes.slice(0, 4).map(s => '<img src="' + petImg(s, 0) + '">').join('') + '</div></div>';
  }).join('') + '</div>';
  $('#main').innerHTML = h; bindParty(); bindConq();
  if ($('#eRaid')) $('#eRaid').onclick = () => raidSheet();
  $$('[data-r]').forEach(b => b.onclick = () => { const r = RG[b.dataset.r]; if (!regOpen(r)) return toast(r.id === 'rift2' ? '主线推进后开启' : '第 ' + r.ch + ' 章开启'); sfx('tap'); regionSheet(r.id); });
  bindPatrol();
}
function expeLive() { const e = $('#ptTime'); if (e && S.patrol) e.textContent = now() >= S.patrol.end ? '回来了！' : fmtDur((S.patrol.end - now()) / 1000) + '后回来'; }
function stageFoes(r, s) {
  const lv = r.lv + s - 1, n = s <= 2 ? 2 : 3;
  return Array.from({ length: n }, () => { const u = mkFoe(pick(r.foes), lv + ri(0, 1)); return s >= 3 && Math.random() < 0.15 ? makeElite(u) : u; });
}
function regionSheet(rid) {
  const r = RG[rid], c = regClear(rid);
  sheet(H(r.n, '🗺') + '<p class="small dim">' + r.desc + '</p><div class="stages">' + Array.from({ length: r.stages }, (_, i) => {
    const s = i + 1, boss = s === r.stages, clr = s <= c, open = s <= c + 1;
    const st = (S.star || {})[rid + '_' + s] || 0;
    return '<button class="stg ' + (clr ? 'clr ' : '') + (boss ? 'boss ' : '') + (open ? '' : 'lock') + '" data-s="' + s + '">' + (boss ? '👑' : s) + '<small>' + (clr ? (st ? '<span class="gold">' + '★'.repeat(st) + '</span>' + '☆'.repeat(3 - st) : '✓') : 'Lv' + (r.lv + s - 1)) + '</small></button>';
  }).join('') + '</div><div class="row" style="margin:8px 0"><button class="btn sm grow" id="rgRec">⚡ 按本地区敌人推荐编队</button></div>' + partyHtml() + '<p class="small dim">三星（胜利、无人倒下、5 回合内；首领 7 回合）的关卡可以扫荡。第 3 关起偶尔出现精英魔物：更强，奖励更多，收服后资质更高。每关 2–3 只野生魔物。打到半血以下，用「🪔 收服」把它带回城。通关过的关卡可以反复打，刷经验和魔物。最后一关是首领。</p>');
  bindParty(); $('#rgRec').onclick = () => { recommendParty([...new Set(r.foes.map(f => SPECIES[f].e))]); regionSheet(rid); };
  $$('.stg').forEach(b => b.onclick = () => { const s = +b.dataset.s; if (s > c + 1) return toast('先打通前一关');
    if (((S.star || {})[rid + '_' + s] || 0) >= 3 && s !== r.stages) return sweepSheet(rid, s);
    closeSheet(); fightStage(rid, s); });
}
async function fightStage(rid, s) {
  const r = RG[rid], boss = s === r.stages;
  if (boss) {
    const B0 = r.boss; if (B0.line) await playLines([[B0.foes[1][0].startsWith('hero:') ? B0.foes[1][0].slice(5) : B0.foes[1][0].slice(5), 'a', B0.line]], B0.boss);
    const foes = B0.foes.map(([d, extra]) => mkFoe(d, r.lv + s - 1 + extra, B0.boss));
    const res = await startBattle({ title: r.n + ' · 首领', foes, bg: r.bg, capture: true, gem: 5, soulMul: 2 });
    recStars(rid, s, res);
    if (res.win) { const first = regClear(rid) < s; S.reg[rid] = Math.max(regClear(rid), s); if (first) await bossWon(rid); }
  } else {
    const res = await startBattle({ title: r.n + ' · 第 ' + s + ' 关', foes: stageFoes(r, s), bg: r.bg, capture: true });
    recStars(rid, s, res);
    if (res.win && regClear(rid) < s) { S.reg[rid] = s; S.res.lantern++; toast('首次通关：🪔 +1'); }
  }
  save(); storyCheck(); render();
}
function recStars(rid, s, res) {
  if (!res.win) return; S.star = S.star || {}; const k = rid + '_' + s, old = S.star[k] || 0;
  if (res.stars > old) { S.star[k] = res.stars; if (res.stars >= 3) { addRes('gem', 2); setTimeout(() => toast('⭐ 首次三星：💎 +2' + (s !== RG[rid].stages ? '，这一关可以扫荡了' : '')), 600); } }
}
/* sweep: a 3-star stage pays like a win (×0.6 soul/exp), no captures, no battle */
function sweepSheet(rid, s) {
  const r = RG[rid];
  sheet(H(r.n + ' · 第 ' + s + ' 关', '⭐') + '<p class="small dim">这一关已经三星。可以直接扫荡：拿六成的魂火和经验，不能收服魔物。</p><div class="opts">' +
    '<button class="btn pri w" data-sw="1">扫荡 1 次</button><button class="btn w" data-sw="5">扫荡 5 次</button><button class="btn w" id="swFight">还是亲自打（可以收服）</button></div>');
  $('#swFight').onclick = () => { closeSheet(); fightStage(rid, s); };
  $$('[data-sw]').forEach(b => b.onclick = () => {
    const n = +b.dataset.sw, lv = r.lv + s - 1, cnt = s <= 2 ? 2 : 3, lvSum = (lv + 0.5) * cnt;
    let soul = 0, xp = 0, gem = 0;
    for (let i = 0; i < n; i++) { soul += Math.round(lvSum * 9 * (1 + 0.6 * (S.ch - 1)) * 0.6); xp += Math.round(lvSum * 7 * 0.6); if (Math.random() < 0.25) gem++; }
    addRes('soul', soul); addRes('gem', gem); const ups = [];
    for (const m of S.party) { const o = m.k === 'h' ? S.heroes[m.id] : S.pets.find(p => p.uid === m.id); if (o && giveXp(o, xp)) ups.push(m.k === 'h' ? HEROES[m.id].n : petName(o)); }
    S.stats.battles += n; S.stats.wins += n; sfx('coin'); save();
    toast('⭐ 扫荡 ' + n + ' 次：🔥 +' + fmt(soul) + (gem ? ' · 💎 +' + gem : '') + ' · 经验 +' + xp + (ups.length ? ' · ⬆ ' + ups.join('、') : '')); storyCheck(); render();
  });
}
async function bossWon(rid) {
  const hid = RG[rid].boss.id;
  if (SCENES['boss_' + rid]) await playScene('boss_' + rid);
  if (hid === 'tuling') recruit('tuling');
  else if (HEROES[hid]) { imprison(hid); toast('⛓ ' + HEROES[hid].n + ' 被带回了地牢'); }
  addRes('gem', 5);
}
/* ---- patrols ---- */
const PATROL_DUR = [[30 * 60, '30 分钟'], [2 * 3600, '2 小时'], [8 * 3600, '8 小时']];
function patrolHtml() {
  if (S.patrol) { const r = RG[S.patrol.r]; return '<div class="card row"><div class="grow"><b>巡猎队在「' + r.n + '」</b><div class="small dim" id="ptTime"></div></div><button class="btn ' + (now() >= S.patrol.end ? 'pri' : '') + '" id="ptGo">' + (now() >= S.patrol.end ? '领取' : '召回') + '</button></div>'; }
  const any = REGIONS.filter(r => regOpen(r) && regClear(r.id) >= 1);
  if (!any.length) return '<div class="card small dim">通关任意地区的第 1 关后，可以派队伍去那里挂机巡猎：离线也在算，回来能拿到魂火、经验、魔晶，带够灯笼还会顺手抓魔物。</div>';
  return '<div class="card row"><div class="grow small">派当前队伍去已经打过的地区巡猎。巡猎期间队伍照样能出征、守城。</div><button class="btn pri" id="ptNew">派出</button></div>';
}
function bindPatrol() {
  if ($('#ptGo')) $('#ptGo').onclick = () => patrolCollect();
  if ($('#ptNew')) $('#ptNew').onclick = () => {
    const any = REGIONS.filter(r => regOpen(r) && regClear(r.id) >= 1);
    sheet(H('派出巡猎', '🧭') + '<div class="opts">' + any.map(r => '<div class="li"><div class="grow"><b>' + r.n + '</b><div class="small dim">进度 ' + regClear(r.id) + ' / ' + r.stages + '</div></div>' + PATROL_DUR.map(([d, n], i) => '<button class="btn sm" data-r="' + r.id + '" data-d="' + i + '">' + n + '</button>').join('') + '</div>').join('') + '</div><p class="small dim">时间越长收获越多；离线时间也算（但不超过离线收益上限）。</p>');
    $$('.sheet [data-d]').forEach(b => b.onclick = () => { S.patrol = { r: b.dataset.r, start: now(), end: now() + PATROL_DUR[+b.dataset.d][0] * 1000 }; sfx('tap'); save(); closeSheet(); render(); toast('🧭 巡猎队出发了'); });
  };
  expeLive();
}
function patrolCollect() {
  const P = S.patrol; if (!P) return;
  const r = RG[P.r], dur = Math.min((Math.min(now(), P.end) - P.start) / 1000, offlineCap());
  const early = now() < P.end; const k = dur / 3600, lv = r.lv + regClear(r.id);
  const soul = Math.round(lv * 140 * k * (1 + 0.6 * (S.ch - 1))), xp = Math.round(lv * 60 * k), gem = Math.floor(k * (0.6 + regClear(r.id) * 0.1) + Math.random() * 0.8);
  let caught = []; const tries = Math.min(S.res.lantern, Math.floor(k * 1.2));
  for (let i = 0; i < tries; i++) { S.res.lantern--; if (Math.random() < 0.45) { const sp = pick(r.foes), p = addPet(sp, lv + ri(-1, 1)); if (p) { caught.push(SPECIES[sp].n); S.story.flags['dex_' + sp] = 1; } } }
  addRes('soul', soul); addRes('gem', gem); const ups = [];
  for (const m of S.party) { const o = m.k === 'h' ? S.heroes[m.id] : S.pets.find(p => p.uid === m.id); if (o && giveXp(o, xp)) ups.push(m.k === 'h' ? HEROES[m.id].n : petName(o)); }
  S.patrol = null; sfx('coin'); save();
  sheet(H(early ? '提前召回' : '巡猎归来', '🎁') + '<p>在「' + r.n + '」巡猎了 ' + fmtDur(dur) + '。</p><p>🔥 +' + fmt(soul) + (gem ? ' · 💎 +' + gem : '') + ' · 队伍经验 +' + xp + '</p>' + (ups.length ? '<p class="okc">⬆ ' + ups.join('、') + ' 升级了</p>' : '') + (caught.length ? '<p class="gold">🪔 顺手收服：' + caught.join('、') + '</p>' : tries ? '<p class="dim">用了 ' + tries + ' 个灯笼，没抓到。</p>' : '') + '<button class="btn pri w x">好</button>');
  render();
}
/* ---- hero raids ---- */
function raidLevel() { const lvs = S.party.map(m => m.k === 'h' ? heroLv(m.id) : (S.pets.find(p => p.uid === m.id) || { lv: 1 }).lv); return Math.max(2, Math.round(lvs.reduce((a, b) => a + b, 0) / lvs.length) + (S.raid.won > 2 ? 1 : 0)); }
function makeRaid() {
  const lv = raidLevel();
  let list;
  if (!S.story.flags.raid1) list = ['yongzhe', 'hero:rosalyn', 'adv_sword'];
  else if (S.ch >= 4 && !S.heroes.moqiang && !S.dungeon.some(d => d.id === 'moqiang') && S.raid.won >= 2) list = ['yongzhe', 'hero:moqiang', 'baiyan'];
  else { const pool = ['adv_sword', 'adv_ranger', 'adv_mage', 'baiyan']; list = [Math.random() < 0.5 ? 'yongzhe' : pick(pool), pick(pool), pick(pool)]; }
  return { list, lv, at: now() };
}
function raidFoes(R) { return R.list.map(x => x.startsWith('hero:') ? Object.assign(mkFoe(x, R.lv), { max: Math.round(HEROES[x.slice(5)].st[0] * (1 + 0.11 * (R.lv - 1)) * 1.2) }) : mkFoe(RAIDERS.find(r => r.id === x), R.lv)).map(u => (u.hp = u.max, u)); }
function raidSheet() {
  const R = S.raid.pending; if (!R) return;
  const names = R.list.map(x => x.startsWith('hero:') ? HEROES[x.slice(5)].n : RAIDERS.find(r => r.id === x).n);
  sheet(H('勇者小队来袭', '⚔') + '<p>城门外站着：<b>' + names.join('、') + '</b>（Lv' + R.lv + ' 左右）。</p><p class="small dim">在城门、城墙、内殿三道防线上布置伙伴和战术卡，守住两道就算赢：拿走他们的盘缠，有时还能留下一位俘虏。输了：他们抢走一成魂火，还可能掳走一位守城的伙伴（之后可以去营救）。拖着不打：城里产出 -25%。</p>' +
    '<div class="sec">守城队伍</div>' + partyHtml() + '<div class="opts"><button class="btn red w" id="rGo">⚔ 迎战</button><button class="btn w x">先准备一下</button></div>');
  bindParty(); $('#rGo').onclick = () => { closeSheet(); fightRaid(); };
}
async function fightRaid() {
  const R = S.raid.pending; if (!R) return;
  if (!S.story.flags.raid1 && SCENES.raid1_pre) await playScene('raid1_pre');
  /* round 18: defence uses the three-line board (城门 / 城墙 / 内殿) instead of turn-based combat */
  const res = await assault(null, R); if (!res) { render(); return; }
  if (res.win) { const soul = Math.round(R.lv * 9 * 3 * 2.4 * (1 + 0.6 * (S.ch - 1))), xp = Math.round(R.lv * 7 * 3), ups = [];
    addRes('soul', soul); addRes('gem', 2);
    for (const l of res.used) for (const m of l.m) { const o = m.k === 'h' ? S.heroes[m.id] : S.pets.find(p => p.uid === m.id); if (o && giveXp(o, xp)) ups.push(m.n); }
    toast('🛡 守住了！🔥 +' + fmt(soul) + ' · 💎 +2' + (ups.length ? ' · ⬆ ' + ups.join('、') : '')); sfx('fanfare'); }
  else {
    const cand = []; for (const l of res.used) if (!l.win) for (const m of l.m) if (m.k === 'h') cand.push(m.id);
    const site = SITES.filter(siteOpen).slice(-1)[0];
    if (site && cand.length && Object.keys(S.heroes).length > 2 && Math.random() < 0.5) { cqInit(); const t = pick(cand); S.lost[t] = { h: S.heroes[t], site: site.id, at: now() }; delete S.heroes[t];
      S.party = S.party.filter(m => !(m.k === 'h' && m.id === t)); for (const f in S.fl) if (S.fl[f].staff === t) S.fl[f].staff = null; if (!S.party.length) recommendParty();
      save(); await lostScene(t, site); await notice('⛓', HEROES[t].n + ' 被勇者小队掳走了', '她被押去了「' + site.n + '」· 去出征页营救她', face(t, 's')); }
  }
  S.raid.pending = null; S.raid.next = now() + BAL.raidEvery * 1000;
  if (res.win) {
    S.raid.won++;
    for (const x of R.list) if (x.startsWith('hero:')) { const hid = x.slice(5); imprison(hid); toast('⛓ ' + HEROES[hid].n + ' 被关进了地牢'); }
    if (!S.story.flags.raid1) { S.story.flags.raid1 = 1; if (SCENES.raid1_post) await playScene('raid1_post'); }
    else if (R.list.includes('hero:moqiang') && SCENES.raid_moqiang) await playScene('raid_moqiang');
  } else { S.raid.lost++; const l = Math.round(S.res.soul * 0.1); S.res.soul -= l; toast('勇者小队抢走了 🔥' + fmt(l) + ' 后离开了'); if (!S.story.flags.raid1) S.raid.pending = makeRaid(); }
  save(); storyCheck(); render();
}
