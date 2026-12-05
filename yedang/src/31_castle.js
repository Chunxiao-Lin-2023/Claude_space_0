/* ===================== castle: floors, upgrades, staff, servants ===================== */
function floorProdText(id) {
  const F = FL[id], f = S.fl[id];
  if (!f.lv) return F.desc;
  if (id === 'hunhuo') return '魂火 +' + fmtRate(F.prod.soul * Math.pow(f.lv, 1.18) * floorMul(id)) + '/秒';
  if (id === 'mojing') return '魔晶 +' + (F.prod.gem * Math.pow(f.lv, 1.18) * floorMul(id) * 3600).toFixed(1) + '/小时';
  if (id === 'dangpu') return '每 ' + fmtDur(custEvery()) + ' 来一位客人 · 最多排 ' + custMax() + ' 人';
  if (id === 'denglong') return '每 ' + fmtDur(lanternEvery()) + ' 一个灯笼 · 上限 ' + lanternCap();
  if (id === 'shitang') return '所有魔物 +' + (canteenXp() * 60).toFixed(1) + ' 经验/分钟';
  if (id === 'xunlian') return '所有伙伴 +' + (drillXp() * 60).toFixed(1) + ' 经验/分钟';
  if (id === 'dilao') return '劝降冷却 ' + fmtDur(persuadeCd()) + ' · 关押 ' + S.dungeon.length + ' 人';
  if (id === 'qindian') return '离线收益保留 ' + fmtDur(offlineCap());
  return F.desc;
}
function floorHtml(F) {
  const f = S.fl[F.id], locked = S.ch < F.ch || (F.id === 'qindian' && !S.story.flags.qindian);
  const max = f.lv >= floorMaxLv(), cost = upCost(F.id), can = !locked && !max && S.res.soul >= cost;
  const st = f.staff, sv = servSlots(F.id);
  let x = '';
  if (f.lv && F.sv !== null) {
    x += '<button class="slot" data-staff="' + F.id + '" title="驻场伙伴">' + (st ? '<img src="' + face(st, 'h') + '">' : '＋') + '</button>';
    if (sv > 4) x += '<button class="slot sv svn" data-sv="' + F.id + '" title="仆从">' + '<img src="' + servImg(F.sv) + '"' + (f.serv ? '' : ' style="opacity:.35"') + '><b>' + f.serv + '/' + sv + '</b></button>';
    else for (let i = 0; i < sv; i++) x += '<button class="slot sv" data-sv="' + F.id + '">' + (i < f.serv ? '<img src="' + servImg(F.sv) + '">' : '·') + '</button>';
  }
  return '<div class="floor ' + (locked ? 'lock ' : '') + (F.top ? 'top' : '') + '" style="--h:' + F.hue + ';--o:' + (-FLOORS.indexOf(F)) + '" data-f="' + F.id + '">' +
    '<div class="fi">' + F.icon + '<small>' + (f.lv ? 'Lv' + f.lv : '') + '</small></div>' +
    '<div class="fb"><div class="fn">' + F.n + (st ? ' <small>· ' + HEROES[st].n + ' 驻场 +' + Math.round(staffBonus(F.id) * 100) + '%</small>' : '') + '</div>' +
    '<div class="fp" data-p="' + F.id + '">' + (locked ? (S.ch < F.ch ? '第 ' + F.ch + ' 章解锁' : '封印中') : floorProdText(F.id)) + '</div><div class="fslots">' + x + '</div></div>' +
    '<div class="fu">' + (locked ? '<span class="small dim" style="text-align:center">🔒</span>' :
      '<button class="btn ' + (can ? 'pri' : 'no') + '" data-up="' + F.id + '">' + (max ? '已满级<small>章节推进后提升</small>' : (f.lv ? '升级' : '建造') + '<small data-ut="' + F.id + '">' + upTxt(F.id) + '</small>') + '</button>') +
    '</div></div>';
}
function upTxt(id) {
  const c = upCost(id), need = c - S.res.soul, r = prodRate().soul;
  return '🔥' + fmt(c) + (need > 0 && r > 0 ? ' · ' + fmtDur(need / r) : '');
}
function renderCastle() {
  const cracked = S.story.flags.crack;
  $('#main').innerHTML = '<div class="sky ' + (cracked ? 'cracked' : '') + '"><div class="moon"></div><div class="crack"></div><div class="spire serif">魔 王 城</div></div>' +
    '<div class="tower">' + FLOORS.filter((F, i) => S.ch >= F.ch && (F.id !== 'qindian' || S.story.flags.qindian) || FLOORS.findIndex(G => S.ch < G.ch || (G.id === 'qindian' && !S.story.flags.qindian)) === i).map(floorHtml).join('') + '</div>' +
    '<div class="sec">仆从</div><div class="card row"><div class="grow small">共雇了 ' + S.servHired + ' 名仆从，每名让所在楼层效率 +15%。每层能放的仆从随楼层等级增加。</div><button class="btn" id="bServ">🧹 管理</button></div>';
  $$('[data-up]').forEach(b => { b.onclick = () => upgradeFloor(b.dataset.up); b.title = '长按可以连续升级'; });
  $$('[data-staff]').forEach(b => b.onclick = () => staffSheet(b.dataset.staff));
  $$('[data-sv]').forEach(b => b.onclick = () => servantSheet(b.dataset.sv));
  $('#bServ').onclick = () => servantSheet();
}
let popAcc = 0;
function castleLive() {
  FLOORS.forEach(F => { const e = $('[data-p="' + F.id + '"]'); if (e && S.fl[F.id].lv && !(S.ch < F.ch)) { const t = floorProdText(F.id); if (e.textContent !== t) e.textContent = t; } });
  $$('[data-up]').forEach(b => { const id = b.dataset.up, max = S.fl[id].lv >= floorMaxLv(); const can = !max && S.res.soul >= upCost(id); b.classList.toggle('pri', can); b.classList.toggle('no', !can); const u = b.querySelector('[data-ut]'); if (u) { const t = upTxt(id); if (u.textContent !== t) u.textContent = t; } });
  popAcc += 0.25; if (popAcc >= 2.2 && SET.motion) { popAcc = 0; const fe = $('[data-f="hunhuo"] .fi'); if (fe && S.fl.hunhuo.lv) { const p = document.createElement('div'); p.className = 'pop'; p.textContent = '+' + fmt(prodRate().soul * 2.2); p.style.left = '8px'; p.style.top = '6px'; fe.appendChild(p); setTimeout(() => p.remove(), 1200); } }
}
function upgradeFloor(id) {
  const F = FL[id], f = S.fl[id];
  if (f.lv >= floorMaxLv()) return toast('已经到当前章节的上限（Lv' + floorMaxLv() + '），推进主线后可以继续升级');
  const c = upCost(id); if (S.res.soul < c) return toast('魂火不够：还差 ' + fmt(c - S.res.soul));
  S.res.soul -= c; f.lv++; sfx(f.lv === 1 ? 'unlock' : 'up'); toast(F.icon + ' ' + F.n + (f.lv === 1 ? ' 建好了！' : ' 升到 Lv' + f.lv));
  if (id === 'dilao' || id === 'denglong') S.story.flags['built_' + id] = 1;
  save(); storyCheck(); render();
}
function staffSheet(fid) {
  const F = FL[fid], cur = S.fl[fid].staff;
  const ids = Object.keys(S.heroes);
  sheet(H(F.n + ' · 驻场伙伴', F.icon) + '<p class="small dim">伙伴驻场时依然可以上阵。专长对口的伙伴加成更高（金色）。每个伙伴只能驻一层。</p><div class="opts">' +
    ids.map(id => { const Hh = HEROES[id], fit = Hh.job[0] === fid, where = Object.keys(S.fl).find(k => S.fl[k].staff === id);
      const b = (fit ? Hh.job[1] : 0.1) + 0.02 * (heroLv(id) - 1) + 0.01 * (S.heroes[id].bond || 0);
      return '<button class="li ' + (cur === id ? 'on' : '') + '" data-id="' + id + '"><img src="' + face(id, 'n') + '"><div class="grow"><b>' + Hh.n + '</b> <span class="small dim">Lv' + heroLv(id) + '</span><div class="small ' + (fit ? 'gold' : 'dim') + '">' + (fit ? '专长：' : '') + '效率 +' + Math.round(b * 100) + '%' + (where && where !== fid ? ' · 现在在' + FL[where].n : '') + '</div></div></button>'; }).join('') +
    (cur ? '<button class="li" data-id=""><span style="font-size:22px;width:44px;text-align:center">✕</span><div class="grow">让 ' + HEROES[cur].n + ' 下来休息</div></button>' : '') + '</div>');
  $$('.sheet .li[data-id]').forEach(b => b.onclick = () => {
    const id = b.dataset.id; for (const k in S.fl) if (S.fl[k].staff === id && id) S.fl[k].staff = null;
    S.fl[fid].staff = id || null; sfx('tap'); save(); closeSheet(); render(); if (id) toast(HEROES[id].n + ' 去' + F.n + '帮忙了');
  });
}
function servantSheet(focus) {
  const tot = S.servHired, idle = tot - Object.values(S.fl).reduce((a, f) => a + f.serv, 0);
  const fls = FLOORS.filter(F => S.fl[F.id].lv && F.sv);
  sheet(H('仆从', '🧹') + '<div class="card row"><div class="grow">空闲仆从 <b class="gold">' + idle + '</b> / 共 ' + tot + '<div class="small dim">每名仆从让所在楼层效率 +15%</div></div><button class="btn pri" id="hire">雇一名<small>🔥' + fmt(servCost()) + '</small></button></div>' +
    '<div class="opts">' + fls.map(F => { const f = S.fl[F.id], sl = servSlots(F.id), SV = SERVANTS[F.sv];
      return '<div class="li ' + (focus === F.id ? 'on' : '') + '"><img class="pet" src="' + servImg(F.sv) + '"><div class="grow"><b>' + F.n + '</b> <span class="small dim">' + SV.n + '</span><div class="small">' + f.serv + ' / ' + sl + ' 人 · 效率 +' + (f.serv * 15) + '%</div></div>' +
        '<button class="btn sm" data-m="' + F.id + '">－</button><button class="btn sm ok" data-p="' + F.id + '">＋</button></div>'; }).join('') + '</div>' +
    '<p class="small dim">仆从样子跟着楼层走：哥布林挖矿，纸人记账，提灯小鬼糊灯笼做饭，骷髅站岗。</p>');
  $('#hire').onclick = () => { const c = servCost(); if (!spend({ soul: c })) return toast('魂火不够：还差 ' + fmt(c - S.res.soul)); S.servHired++; sfx('coin'); save(); servantSheet(focus); };
  $$('[data-p]').forEach(b => b.onclick = () => { const id = b.dataset.p, f = S.fl[id]; const idl = S.servHired - Object.values(S.fl).reduce((a, x) => a + x.serv, 0);
    if (!idl) return toast('没有空闲仆从，先雇一名'); if (f.serv >= servSlots(id)) return toast('这层放满了，升级楼层能多放'); f.serv++; sfx('tap'); save(); servantSheet(id); if (TAB === 'castle') renderCastle(); });
  $$('[data-m]').forEach(b => b.onclick = () => { const f = S.fl[b.dataset.m]; if (!f.serv) return; f.serv--; sfx('tap'); save(); servantSheet(b.dataset.m); if (TAB === 'castle') renderCastle(); });
}
