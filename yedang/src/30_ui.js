/* ===================== shell: HUD, nav, toasts, sheets ===================== */
let TAB = 'castle', GAME_ON = false;
const TABS = [
  { id: 'castle', n: '城堡', i: '🏰' }, { id: 'pawn', n: '当铺', i: '🏮' }, { id: 'pets', n: '魔物', i: '🐾' },
  { id: 'heroes', n: '伙伴', i: '💃' }, { id: 'expe', n: '出征', i: '⚔️' }
];
const LOG = [];
const TQ = [];
function toast(msg) { LOG.unshift([now(), msg]); if (LOG.length > 40) LOG.pop(); TQ.push(msg); toastPump(); }
/* round 17b: toasts were 2.7 s and the 4th one pushed the 1st out; during a story they flashed behind the tapping. Now: 4.5 s, at most 3
   on screen with the rest waiting, and while the VN is open they wait until it closes. */
function toastPump() {
  const box = $('#toast'); if (!box) return;
  if (document.querySelector('#vn.on')) return;
  while (TQ.length && box.children.length < 3) { const t = document.createElement('div'); t.className = 'tst'; t.innerHTML = TQ.shift(); box.appendChild(t); setTimeout(() => { t.remove(); toastPump(); }, 4500); }
}
/* big tap-to-close card for things the player must not miss (a companion joins …) — works over stories too */
function notice(icon, title, sub, img) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'notice';
    d.innerHTML = '<div class="nc">' + (img ? '<img src="' + img + '">' : '<div class="ni">' + icon + '</div>') + '<b>' + icon + ' ' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '<small>点一下继续</small></div>';
    document.body.appendChild(d); sfx('fanfare');
    const done = e => { if (e) { e.stopPropagation(); e.preventDefault(); } d.remove(); res(); };
    setTimeout(() => { d.onclick = done; d.ontouchend = done; }, 450);
  });
}
let sheetOnClose = null;
function sheet(html, onClose) {
  const v = $('#veil'); if (!v.classList.contains('on')) sfx('open'); v.innerHTML = '<div class="sheet">' + html + '</div>'; v.classList.add('on'); sheetOnClose = onClose || null;
  v.onclick = e => { if (e.target === v) closeSheet(); };
  $$('.x', v).forEach(b => b.onclick = closeSheet);
  return v.firstChild;
}
function closeSheet() { const v = $('#veil'); if (!v.classList.contains('on')) return; sfx('close'); v.classList.remove('on'); v.innerHTML = ''; const f = sheetOnClose; sheetOnClose = null; f && f(); }
const sheetOpen = () => $('#veil').classList.contains('on');
function H(title, icon = '') { return '<h3>' + icon + ' ' + title + '<button class="x" aria-label="关闭">✕</button></h3>'; }
function elTag(e) { const E = ELEM[e] || ELEM.none; return '<span class="el" style="background:' + E.c + '">' + E.n + '</span>'; }
function costTxt(c) { return Object.entries(c).map(([k, v]) => ({ soul: '🔥', gem: '💎', lantern: '🪔', potion: '🧪' }[k] + fmt(v))).join(' '); }
function canPay(c) { for (const k in c) if ((S.res[k] || 0) < c[k]) return false; return true; }

function buildShell() {
  $('#nav').innerHTML = TABS.map(t => '<button data-t="' + t.id + '"><i>' + t.i + '</i>' + t.n + '<span class="bd" hidden></span></button>').join('');
  $$('#nav button').forEach(b => b.onclick = () => { sfx('tab'); go(b.dataset.t); });
  $('#bMenu').onclick = () => { sfx('tap'); openMenu(); };
  $('#goal').onclick = () => { sfx('tap'); goalSheet(); };
  $('#res').innerHTML = '<div class="chip soul"><i>🔥</i><b id="rSoul">0</b><small id="rRate"></small></div><div class="chip"><i>💎</i><b id="rGem">0</b></div><div class="chip"><i>🪔</i><b id="rLan">0</b></div><div class="chip"><i>🧪</i><b id="rPot">0</b></div>';
  $('#res').onclick = () => resSheet();
}
function go(tab) {
  TAB = tab; $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  const m = $('#main'); m.dataset.tab = tab; m.scrollTop = 0; render();
}
function render() {
  if (!S) return;
  ({ castle: renderCastle, pawn: renderPawn, pets: renderPets, heroes: renderHeroes, expe: renderExpe })[TAB]();
  if (typeof fitTight === 'function') fitTight();
  if (typeof liveCards === 'function') liveCards();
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
  const todo = S.pawn.q.length + (bd.expe || 0) + bd.heroes; if (!EMBED) document.title = (todo ? '(' + todo + ') ' : '') + BASE_TITLE;
  const sig = JSON.stringify(bd) + goalSig() + alertSig();
  if (sig === hudSig && !force) return; hudSig = sig;
  $$('#nav button').forEach(b => { const n = bd[b.dataset.t], e = b.querySelector('.bd'); e.hidden = !n; e.textContent = n; });
  renderGoal(); renderAlerts(); renderSide();
}
const BASE_TITLE = document.title;
const WIDE = matchMedia('(min-width:1100px)');
let sideSig = '';
let sideT = 0;
function renderSide() {
  if (!WIDE.matches || !S) return;
  const q = S.pawn.q, r = prodRate();
  const talk = HERO_ORDER.filter(id => S.heroes[id] && now() >= (S.heroes[id].chat || 0));
  const pm = S.party.map(m => { if (m.k === 'h') return '<div><img class="full" src="' + heroFull(m.id) + '">' + HEROES[m.id].n + ' ' + heroLv(m.id) + '</div>'; const p = S.pets.find(x => x.uid === m.id); return p ? '<div><img class="pet" src="' + petImg(p.sp, p.evo) + '">' + petName(p) + ' ' + p.lv + '</div>' : ''; }).join('');
  const html =
    '<div class="sd"><h4>今夜</h4><div class="kv"><span>🔥 魂火</span><b>+' + fmtRate(r.soul) + '/秒</b></div><div class="kv"><span>💎 魔晶</span><b>+' + (r.gem * 3600).toFixed(1) + '/小时</b></div>' +
    '<div class="kv"><span>🏮 门口排队</span><b>' + q.length + ' / ' + custMax() + '</b></div>' + (q.length ? '<div class="q" style="margin:4px 0">' + q.map(x => '<img src="' + face(x.face, 'n') + '" title="' + esc(x.name) + '">').join('') + '</div>' : '') +
    '<div class="kv"><span>🧭 巡猎</span><b data-sd="pt"></b></div>' +
    '<div class="kv"><span>⚔ 勇者</span><b data-sd="rd"></b></div>' +
    '<div class="kv"><span>⛓ 地牢</span><b>' + S.dungeon.length + ' 人</b></div></div>' +
    '<div class="sd" data-go="heroes"><h4>出战队伍</h4><div class="pm">' + pm + '</div></div>' +
    (talk.length ? '<div class="sd"><h4>💬 想和你聊聊（' + talk.length + '）</h4><div class="q">' + talk.slice(0, talk.length > 7 ? 6 : 7).map(id => '<img src="' + face(id, 'n') + '" title="' + HEROES[id].n + '" data-sh="' + id + '">').join('') + (talk.length > 7 ? '<span class="more" data-go="heroes">+' + (talk.length - 6) + '</span>' : '') + '</div></div>' : '') +
    '<div class="sd"><h4>最近</h4><div class="lg">' + (LOG.length ? LOG.slice(0, 14).map(([t, m]) => '<div>' + m + '</div>').join('') : '<span class="dim">还没有动静。</span>') + '</div></div>';
  if (html !== sideSig) { sideSig = html; $('#side').innerHTML = html; }
  const pt = $('[data-sd="pt"]'), rd = $('[data-sd="rd"]');
  if (pt) pt.textContent = S.patrol ? (now() >= S.patrol.end ? '回来了' : fmtDur((S.patrol.end - now()) / 1000)) : '空闲';
  if (rd) rd.textContent = S.raid.pending ? '在城门外！' : S.story.flags.raidsOn ? fmtDur((S.raid.next - now()) / 1000) + '后' : '还没来';
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#side [data-sh], #side [data-go], #side .q img');
  if (!t || !S) return; sfx('tap');
  if (t.dataset.sh) heroSheet(t.dataset.sh); else if (t.dataset.go) go(t.dataset.go); else go('pawn');
});
WIDE.addEventListener && WIDE.addEventListener('change', () => { hudSig = ''; hudUpdate(true); });
function canUpgradeAny() { return FLOORS.some(f => S.ch >= f.ch && S.fl[f.id].lv < floorMaxLv() && S.res.soul >= upCost(f.id) && (f.id !== 'qindian' || S.story.flags.qindian)); }
function alertSig() { return [!!S.raid.pending, S.patrol && now() >= S.patrol.end, S.dungeon.filter(d => now() >= d.next).length, nightDue() && S.nightWho].join(); }
function renderAlerts() {
  const a = [];
  if (S.raid.pending) a.push('<button class="al raid" data-a="raid">⚔ 勇者小队在城门外！产出 -25%</button>');
  if (S.patrol && now() >= S.patrol.end) a.push('<button class="al ok" data-a="patrol">🎁 巡猎回来了，点击领取</button>');
  if (nightDue()) { if (!S.nightWho || !S.heroes[S.nightWho]) S.nightWho = nightPick(); if (S.nightWho) nightPrefetch(S.nightWho); if (S.nightWho) a.push('<button class="al night" data-a="night">🌙 ' + HEROES[S.nightWho].n + '想找你说件事</button>'); }
  const dn = S.dungeon.filter(d => now() >= d.next).length; if (dn) a.push('<button class="al info" data-a="dungeon">⛓ 可以去地牢劝降了</button>');
  $('#alerts').innerHTML = a.join('');
  $$('#alerts .al').forEach(b => b.onclick = () => { sfx('tap'); const k = b.dataset.a; if (k === 'raid') raidSheet(); else if (k === 'night') nightTalk(); else if (k === 'patrol') patrolCollect(); else go('heroes'); });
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
    '<button class="li" id="mNight"><span style="font-size:24px">🌙</span><div class="grow"><b>夜谈记录</b><div class="small dim">伙伴深夜来找你说过的事</div></div></button>' +
    '<button class="li" id="mAI"><span style="font-size:24px">✨</span><div class="grow"><b>AI 对话</b><div class="small dim">' + (aiReady() ? '已开启：闲聊、客人来历、夜谈由 AI 现编' : '未开启：用写好的对话') + '</div></div></button>' +
    '<button class="li" id="mLog"><span style="font-size:24px">🕯</span><div class="grow"><b>最近动态</b><div class="small dim">刚才发生的事：客人、战斗、收获</div></div></button>' +
    '<button class="li" id="mServ"><span style="font-size:24px">🧹</span><div class="grow"><b>仆从</b><div class="small dim">雇佣并安排到各层</div></div></button>' +
    '<button class="li" id="mCloud"><span style="font-size:24px">☁️</span><div class="grow"><b>云存档</b><div class="small dim">' + esc(cloudStatus()) + '</div></div></button>' +
    '<button class="li" id="mSet"><span style="font-size:24px">⚙️</span><div class="grow"><b>设置</b><div class="small dim">声音、动画、战斗速度、字号</div></div></button>' +
    '<button class="li" id="mTitle"><span style="font-size:24px">🏠</span><div class="grow"><b>回到标题</b><div class="small dim">进度已自动保存（每 10 秒，以及每次操作后）</div></div></button>' +
    (HUB ? '<button class="li" id="mHub"><span style="font-size:24px">🎮</span><div class="grow"><b>' + (EMBED ? '回到百戏茶馆' : '返回游戏厅') + '</b><div class="small dim">先存档再离开</div></div></button>' : '') +
    '</div><p class="small dim" style="text-align:center">' + (S ? '存档位 ' + SLOT + ' · 第 ' + S.ch + ' 章 · 上次保存 ' + new Date(S.t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '') + '</p>');
  $('#mStory').onclick = () => memoirSheet();
  $('#mNight').onclick = () => nightLogSheet();
  $('#mAI').onclick = () => aiSheet();
  $('#mServ').onclick = () => servantSheet();
  $('#mLog').onclick = () => logSheet();
  $('#mSet').onclick = () => settingsSheet();
  $('#mCloud').onclick = () => cloudSheet();
  $('#mTitle').onclick = () => { save(); closeSheet(); toTitle(); };
  if ($('#mHub')) $('#mHub').onclick = () => toHall();
}
function settingsSheet() {
  const row = (k, n, sub) => '<div class="li" data-k="' + k + '"><div class="grow"><b>' + n + '</b><div class="small dim">' + sub + '</div></div><button class="btn sm ' + (SET[k] ? 'ok' : '') + '">' + (SET[k] ? '开' : '关') + '</button></div>';
  sheet(H('设置', '⚙️') + '<div class="opts">' + row('snd', '音效', '合成音效，没有音频文件') + row('mus', '背景音乐', '程序生成的夜曲：城里安静、战斗激烈、剧情柔和') +
    '<div class="li" data-v="1"><div class="grow"><b>音乐音量</b></div>' + [[0.25, '小'], [0.5, '中'], [0.85, '大']].map(([v, n]) => '<button class="btn sm ' + (Math.abs(SET.musVol - v) < 0.01 ? 'ok' : '') + '" data-mv="' + v + '">' + n + '</button>').join('') + '</div>' + row('motion', '动画', '关掉后界面不做动画，战斗伤害数字照常显示') + row('fast', '战斗加速', '战斗动作间隔减半') +
    '<div class="li" data-an="1"><div class="grow"><b>角色动画</b><div class="small dim">3D 全身角色。手机发热就选省电或点到才动</div></div>' + ['关闭', '点到才动', '省电', '流畅'].map((n, i) => '<button class="btn sm ' + ((SET.anim || 0) === i ? 'ok' : '') + '" data-anv="' + i + '">' + n + '</button>').join('') + '</div>' +
    '<div class="li" data-tw="1"><div class="grow"><b>对话文字</b></div>' + ['瞬间', '逐字', '快速'].map((n, i) => '<button class="btn sm ' + (SET.tw === i ? 'ok' : '') + '" data-twv="' + i + '">' + n + '</button>').join('') + '</div>' +
    '<div class="li" data-f="1"><div class="grow"><b>字号</b></div>' + ['标准', '大', '特大'].map((n, i) => '<button class="btn sm ' + (SET.font === i ? 'ok' : '') + '" data-v="' + i + '">' + n + '</button>').join('') + '</div></div>');
  $$('.li[data-k]').forEach(li => li.querySelector('button').onclick = () => { const k = li.dataset.k; SET[k] = SET[k] ? 0 : 1; saveSet(); applySet(); settingsSheet(); });
  $$('.li[data-f] button').forEach(b => b.onclick = () => { SET.font = +b.dataset.v; saveSet(); applySet(); settingsSheet(); });
  $$('[data-anv]').forEach(b => b.onclick = () => { SET.anim = +b.dataset.anv; saveSet(); settingsSheet(); render(); });
  $$('[data-twv]').forEach(b => b.onclick = () => { SET.tw = +b.dataset.twv; saveSet(); settingsSheet(); });
  $$('[data-mv]').forEach(b => b.onclick = () => { SET.musVol = +b.dataset.mv; saveSet(); settingsSheet(); });
}
function applySet() { document.body.classList.toggle('nomo', !SET.motion); document.body.classList.toggle('f1', SET.font === 1); document.body.classList.toggle('f2', SET.font === 2); }
