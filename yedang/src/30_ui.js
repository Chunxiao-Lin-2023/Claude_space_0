/* ===================== shell: HUD, nav, toasts, sheets ===================== */
let TAB = 'castle', GAME_ON = false;
const TABS = [
  { id: 'castle', n: '城堡', i: '🏰' }, { id: 'pawn', n: '当铺', i: '🏮' }, { id: 'pets', n: '魔物', i: '🐾' },
  { id: 'heroes', n: '伙伴', i: '💃' }, { id: 'expe', n: '出征', i: '⚔️' }
];
function toast(msg) { const t = document.createElement('div'); t.className = 'tst'; t.innerHTML = msg; $('#toast').appendChild(t); setTimeout(() => t.remove(), 2700); while ($('#toast').children.length > 3) $('#toast').firstChild.remove(); }
let sheetOnClose = null;
function sheet(html, onClose) {
  const v = $('#veil'); v.innerHTML = '<div class="sheet">' + html + '</div>'; v.classList.add('on'); sheetOnClose = onClose || null;
  v.onclick = e => { if (e.target === v) closeSheet(); };
  $$('.x', v).forEach(b => b.onclick = closeSheet);
  return v.firstChild;
}
function closeSheet() { const v = $('#veil'); if (!v.classList.contains('on')) return; v.classList.remove('on'); v.innerHTML = ''; const f = sheetOnClose; sheetOnClose = null; f && f(); }
const sheetOpen = () => $('#veil').classList.contains('on');
function H(title, icon = '') { return '<h3>' + icon + ' ' + title + '<button class="x" aria-label="关闭">✕</button></h3>'; }
function elTag(e) { const E = ELEM[e] || ELEM.none; return '<span class="el" style="background:' + E.c + '">' + E.n + '</span>'; }
function costTxt(c) { return Object.entries(c).map(([k, v]) => ({ soul: '🔥', gem: '💎', lantern: '🪔', potion: '🧪' }[k] + fmt(v))).join(' '); }
function canPay(c) { for (const k in c) if ((S.res[k] || 0) < c[k]) return false; return true; }

function buildShell() {
  $('#nav').innerHTML = TABS.map(t => '<button data-t="' + t.id + '"><i>' + t.i + '</i>' + t.n + '<span class="bd" hidden></span></button>').join('');
  $$('#nav button').forEach(b => b.onclick = () => { sfx('tap'); go(b.dataset.t); });
  $('#bMenu').onclick = () => { sfx('tap'); openMenu(); };
  $('#goal').onclick = () => { sfx('tap'); goalSheet(); };
  $('#res').innerHTML = '<div class="chip soul"><i>🔥</i><b id="rSoul">0</b><small id="rRate"></small></div><div class="chip"><i>💎</i><b id="rGem">0</b></div><div class="chip"><i>🪔</i><b id="rLan">0</b></div><div class="chip"><i>🧪</i><b id="rPot">0</b></div>';
  $('#res').onclick = () => resSheet();
}
function go(tab) {
  TAB = tab; $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  const m = $('#main'); m.scrollTop = 0; render();
}
function render() {
  if (!S) return;
  ({ castle: renderCastle, pawn: renderPawn, pets: renderPets, heroes: renderHeroes, expe: renderExpe })[TAB]();
  hudUpdate(true);
}
let hudSig = '';
function hudUpdate(force) {
  if (!S) return;
  const r = prodRate();
  $('#rSoul').textContent = fmt(S.res.soul); $('#rRate').textContent = r.soul ? '+' + fmtRate(r.soul) + '/秒' : '';
  $('#rGem').textContent = fmt(S.res.gem); $('#rLan').textContent = fmt(S.res.lantern); $('#rPot').textContent = fmt(S.res.potion);
  /* badges */
  const bd = { pawn: S.pawn.q.length, expe: (S.patrol && now() >= S.patrol.end ? 1 : 0) + (S.raid.pending ? 1 : 0), heroes: S.dungeon.filter(d => now() >= d.next).length, castle: canUpgradeAny() ? '↑' : 0, pets: petsEvolvable() };
  const sig = JSON.stringify(bd) + goalSig() + alertSig();
  if (sig === hudSig && !force) return; hudSig = sig;
  $$('#nav button').forEach(b => { const n = bd[b.dataset.t], e = b.querySelector('.bd'); e.hidden = !n; e.textContent = n; });
  renderGoal(); renderAlerts();
}
function canUpgradeAny() { return FLOORS.some(f => S.ch >= f.ch && S.fl[f.id].lv < floorMaxLv() && S.res.soul >= upCost(f.id) && (f.id !== 'qindian' || S.story.flags.qindian)); }
function alertSig() { return [!!S.raid.pending, S.patrol && now() >= S.patrol.end, S.dungeon.filter(d => now() >= d.next).length].join(); }
function renderAlerts() {
  const a = [];
  if (S.raid.pending) a.push('<button class="al raid" data-a="raid">⚔ 勇者小队在城门外！产出 -25%</button>');
  if (S.patrol && now() >= S.patrol.end) a.push('<button class="al ok" data-a="patrol">🎁 巡猎回来了，点击领取</button>');
  const dn = S.dungeon.filter(d => now() >= d.next).length; if (dn) a.push('<button class="al info" data-a="dungeon">⛓ 可以去地牢劝降了</button>');
  $('#alerts').innerHTML = a.join('');
  $$('#alerts .al').forEach(b => b.onclick = () => { sfx('tap'); const k = b.dataset.a; if (k === 'raid') raidSheet(); else if (k === 'patrol') patrolCollect(); else go('heroes'); });
}
function resSheet() {
  const r = prodRate();
  sheet(H('资源', '🔥') + '<div class="opts">' +
    '<div class="li"><span style="font-size:26px">🔥</span><div class="grow"><b>魂火</b> ' + fmt(S.res.soul) + '<div class="small dim">每秒 +' + fmtRate(r.soul) + '。升级楼层、雇仆从、出价收货都用它。</div></div></div>' +
    '<div class="li"><span style="font-size:26px">💎</span><div class="grow"><b>魔晶</b> ' + fmt(S.res.gem) + '<div class="small dim">' + (r.gem ? '每小时 +' + (r.gem * 3600).toFixed(1) + '。' : '魔晶矿解锁后开始产出。') + '进化魔物、伙伴修习用它。</div></div></div>' +
    '<div class="li"><span style="font-size:26px">🪔</span><div class="grow"><b>契约灯笼</b> ' + S.res.lantern + ' / ' + lanternCap() + '<div class="small dim">' + (isFinite(lanternEvery()) ? '每 ' + fmtDur(lanternEvery()) + ' 糊好一个。' : '灯笼坊解锁后开始制作。') + '战斗中对残血魔物使用，就能收服它。</div></div>' +
    '<button class="btn sm" id="buyL">买 1 个<small>🔥' + BAL.lanternSoul + '</small></button></div>' +
    '<div class="li"><span style="font-size:26px">🧪</span><div class="grow"><b>回魂药</b> ' + S.res.potion + '<div class="small dim">战斗中给一名队友回复 45% 生命，不占回合。</div></div><button class="btn sm" id="buyP">买 1 个<small>🔥' + BAL.potionSoul + '</small></button></div>' +
    '</div><p class="small dim">离线时最多累计 ' + fmtDur(offlineCap()) + ' 的产出（魔王寝殿每升一级多 1 小时）。</p>');
  $('#buyL').onclick = () => { if (!spend({ soul: BAL.lanternSoul })) return toast('魂火不够'); S.res.lantern++; sfx('coin'); save(); resSheet(); };
  $('#buyP').onclick = () => { if (!spend({ soul: BAL.potionSoul })) return toast('魂火不够'); S.res.potion++; sfx('coin'); save(); resSheet(); };
}
function openMenu() {
  sheet(H('菜单', '☰') + '<div class="opts">' +
    '<button class="li" id="mStory"><span style="font-size:24px">📜</span><div class="grow"><b>回忆录</b><div class="small dim">重读看过的剧情</div></div></button>' +
    '<button class="li" id="mServ"><span style="font-size:24px">🧹</span><div class="grow"><b>仆从</b><div class="small dim">雇佣并安排到各层</div></div></button>' +
    '<button class="li" id="mCloud"><span style="font-size:24px">☁️</span><div class="grow"><b>云存档</b><div class="small dim">' + esc(cloudStatus()) + '</div></div></button>' +
    '<button class="li" id="mSet"><span style="font-size:24px">⚙️</span><div class="grow"><b>设置</b><div class="small dim">声音、动画、战斗速度、字号</div></div></button>' +
    '<button class="li" id="mTitle"><span style="font-size:24px">🏠</span><div class="grow"><b>回到标题</b><div class="small dim">进度已自动保存（每 10 秒，以及每次操作后）</div></div></button>' +
    (HUB ? '<button class="li" id="mHub"><span style="font-size:24px">🎮</span><div class="grow"><b>' + (EMBED ? '回到百戏茶馆' : '返回游戏厅') + '</b><div class="small dim">先存档再离开</div></div></button>' : '') +
    '</div><p class="small dim" style="text-align:center">' + (S ? '存档位 ' + SLOT + ' · 第 ' + S.ch + ' 章 · 上次保存 ' + new Date(S.t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '') + '</p>');
  $('#mStory').onclick = () => memoirSheet();
  $('#mServ').onclick = () => servantSheet();
  $('#mSet').onclick = () => settingsSheet();
  $('#mCloud').onclick = () => cloudSheet();
  $('#mTitle').onclick = () => { save(); closeSheet(); toTitle(); };
  if ($('#mHub')) $('#mHub').onclick = () => toHall();
}
function settingsSheet() {
  const row = (k, n, sub) => '<div class="li" data-k="' + k + '"><div class="grow"><b>' + n + '</b><div class="small dim">' + sub + '</div></div><button class="btn sm ' + (SET[k] ? 'ok' : '') + '">' + (SET[k] ? '开' : '关') + '</button></div>';
  sheet(H('设置', '⚙️') + '<div class="opts">' + row('snd', '音效', '合成音效，没有音频文件') + row('motion', '动画', '关掉后界面不做动画，战斗伤害数字照常显示') + row('fast', '战斗加速', '战斗动作间隔减半') +
    '<div class="li" data-f="1"><div class="grow"><b>字号</b></div>' + ['标准', '大', '特大'].map((n, i) => '<button class="btn sm ' + (SET.font === i ? 'ok' : '') + '" data-v="' + i + '">' + n + '</button>').join('') + '</div></div>');
  $$('.li[data-k]').forEach(li => li.querySelector('button').onclick = () => { const k = li.dataset.k; SET[k] = SET[k] ? 0 : 1; saveSet(); applySet(); settingsSheet(); });
  $$('.li[data-f] button').forEach(b => b.onclick = () => { SET.font = +b.dataset.v; saveSet(); applySet(); settingsSheet(); });
}
function applySet() { document.body.classList.toggle('nomo', !SET.motion); document.body.classList.toggle('f1', SET.font === 1); document.body.classList.toggle('f2', SET.font === 2); }
