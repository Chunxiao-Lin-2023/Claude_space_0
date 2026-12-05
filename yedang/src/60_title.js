/* ===================== start screen (shared TitleKit) + boot ===================== */
const tkFree = () => { for (let n = 1; n <= SLOTS; n++) if (!slotInfo(n)) return n; return 0; };
const CHN = ['序', '第一章', '第二章', '第三章', '第四章', '第五章', '第六章', '第一部完'];
const tkLine = s => (CHN[s.ch] || '第' + s.ch + '章') + ' · 伙伴 ' + s.heroes + ' · 魔物 ' + s.pets;
let tkArm = 0;
const TK = TitleKit.create({
  id: 'yedang', title: '魔城夜当', hub: HUB, hubLabel: EMBED ? '茶馆' : undefined, onHub: EMBED ? toHall : undefined, artifact: inArtifact(), z: 80, hidden: true,
  logo: '<div class="tk-t" style="font-family:\'Songti SC\',\'Noto Serif SC\',serif;font-weight:700;letter-spacing:.22em;color:#ffe2a8;text-shadow:0 0 22px rgba(255,138,61,.6);font-size:clamp(38px,10vw,64px)">魔城夜当</div><div class="tk-s" style="color:#c9a4ff;letter-spacing:.4em">魔王不在家 · 夜当铺营业中</div>',
  accent: '#d9603a', accentInk: '#fff4e8', panel: 'rgba(18,12,28,.86)',
  bg: 'radial-gradient(90% 60% at 50% 18%,#5a2a6a 0%,#1a0f28 55%,#07050c 100%)',
  solo: { label: '新游戏', sub: '接手留守的魔王城' },
  online: false, local: false,
  setup: { fields: () => { const L = []; for (let n = 1; n <= SLOTS; n++) L.push([n, slotInfo(n)]);
    return [{ key: 'slot', label: '存到哪个存档位', type: 'cards', modes: ['solo'], def: tkFree() || SLOT, options: L.map(([n, s]) => ({ v: n, label: n + ' 号', sub: s ? '会覆盖：' + tkLine(s) : '空位' })) }]; } },
  saves: {
    label: '存档', slots: SLOTS, newInSlot: n => newGame(n),
    list: () => Array.from({ length: SLOTS }, (_, i) => { const n = i + 1, s = slotInfo(n); return s ? { slot: n, title: tkLine(s), detail: '魂火 ' + fmt(s.soul), time: s.at || 0 } : { slot: n, empty: true, title: '空位' }; }),
    load: n => { if (load(n)) startGame(); },
    remove: n => { store.del(saveKey(n)); if (n === SLOT) S = null; if (cloudOn()) HubSync.del('yedang', slotName(n)).catch(() => {}); },
    note: () => '☁️ ' + cloudStatus(),
    export: n => { const s = store.get(saveKey(n), null); if (!s) return ''; try { return 'YD1' + btoa(unescape(encodeURIComponent(JSON.stringify(s)))); } catch (e) { return ''; } },
    import: code => { const t = tkFree(); if (!t) return '3 个存档位都满了，先删一个再导入'; try { const s = JSON.parse(decodeURIComponent(escape(atob(String(code).trim().replace(/^YD1/, ''))))); if (!s.res || !s.fl) throw 0; store.set(saveKey(t), s); return { ok: true, msg: '已导入到 ' + t + ' 号存档' }; } catch (e) { return '这串存档码读不出来'; } }
  },
  sound: { get: () => !SET.snd, set: v => { SET.snd = v ? 0 : 1; saveSet(); } },
  settings: [
    { group: '声音', key: 'snd', label: '音效', type: 'toggle', get: () => !!SET.snd, set: v => { SET.snd = v ? 1 : 0; saveSet(); } },
    { key: 'mus', label: '背景音乐', sub: '程序生成的夜曲', type: 'toggle', get: () => !!SET.mus, set: v => { SET.mus = v ? 1 : 0; saveSet(); } },
    { key: 'musVol', label: '音乐音量', type: 'range', min: 0, max: 1, step: 0.05, get: () => SET.musVol, set: v => { SET.musVol = +v; saveSet(); } },
    { group: '画面', key: 'motion', label: '动画', sub: '关掉后不做界面动画，战斗数字照常显示', type: 'toggle', get: () => !!SET.motion, set: v => { SET.motion = v ? 1 : 0; saveSet(); applySet(); } },
    { key: 'font', label: '字号', type: 'seg', options: [{ v: 0, label: '标准' }, { v: 1, label: '大' }, { v: 2, label: '特大' }], get: () => SET.font, set: v => { SET.font = v; saveSet(); applySet(); } },
    { group: '云存档', key: 'cloudNote', type: 'note', text: () => cloudStatus() },
    { key: 'cloudBtn', type: 'button', label: '云存档：连接 / 立即同步', run: T => titleCloud(T) },
    { group: '战斗', key: 'fast', label: '战斗加速', type: 'toggle', get: () => !!SET.fast, set: v => { SET.fast = v ? 1 : 0; saveSet(); } }
  ],
  howto: `<p>魔王闭关了，你是她临走前挑的大总管。守住魔王城，经营城下的夜当铺，招揽伙伴、收服魔物，查清魔王到底去了哪里。为 iPhone 竖屏设计，单手就能玩。</p>
    <h4>怎么玩</h4><ul><li><b>城堡</b>：升级各层楼。魂火井产魂火，魔晶矿产魔晶，灯笼坊糊契约灯笼，食堂和演武场让魔物、伙伴自己长经验。离开游戏时也在产出（最多保留 8 小时，寝殿越高越长）。</li>
    <li><b>当铺</b>：客人拿东西来当。花耐心「鉴定」看看真假，再选出价。出价太低客人会生气，太高就亏本。有些客人会反复来，听完她们的故事，她们会留下来。</li>
    <li><b>魔物</b>：出征时把野生魔物打到半血以下，手动回合点「🪔 收服」。魔物能上阵、升级、用魔晶进化。</li>
    <li><b>伙伴</b>：每位伙伴有专属技能，还能驻场让某层楼更有效率。勇者、首领被打败后会关进地牢，多去劝几次就会加入。</li>
    <li><b>出征</b>：回合制 3 对 3。敌人头顶写着下一步要干什么；首领蓄力时要么防御，要么抢在它出手前打出足够伤害打断。火克木、木克水、水克火，光暗互克。</li></ul>
    <h4>存档</h4><p>自动存档（每 10 秒，以及每次操作后），3 个存档位互不影响。换设备前在「存档」里导出存档码。</p>
    <p class="mini">美术来源：VRoid Studio 官方样例模型（CC0 及预设模型使用条件）、OpenGameArt 上的 CC0 素材（wlily、character_5、Lorestrome 等），由本游戏重新渲染、换色和裁切；魔物、仆从为程序绘制。</p>`,
  foot: '魔王不在家的第 ' + Math.max(1, Math.floor((now() - 1764720000000) / 864e5)) + ' 个夜晚',
  start: ({ setup }) => {
    const n = setup.slot || tkFree() || SLOT;
    if (slotInfo(n) && tkArm !== n) { tkArm = n; TK.toast(n + ' 号存档里已经有进度，再点一次「开始」会覆盖它'); setTimeout(() => { if (tkArm === n) tkArm = 0; }, 4000); return; }
    tkArm = 0; newGame(n);
  }
});
function newGame(n) { useSlot(n); S = newState(); setLine(); save(); startGame(); }
let tickT = 0, saveT = 0;
async function startGame() {
  TK.hide(); GAME_ON = true; $('#app').classList.remove('off'); lastTick = now();
  const away = catchUp(); onChapter(); go(TAB || 'castle');
  clearInterval(tickT); clearInterval(saveT); tickT = setInterval(tick, 250); saveT = setInterval(save, 10000);
  if (!S.story.flags.intro) { if (isL2()) { await playScene('n01_open'); S.story.flags.intro = 1; } else await playScene('ch1_intro'); S.pawn.next = now() + 8000; save(); render(); }
  else if (away) welcomeSheet(away);
  storyCheck();
}
function welcomeSheet(a) {
  sheet(H('欢迎回来', '🌙') + '<div class="welcome"><p class="dim">你离开了 ' + fmtDur(a.gap) + (a.capped ? '（魂火井只存得下 ' + fmtDur(a.dt) + ' 的量）' : '') + '</p>' +
    '<div class="big">🔥 +' + fmt(a.soul) + '</div>' + (a.gem >= 1 ? '<p>💎 魔晶 +' + Math.floor(a.gem) + '</p>' : '') + (a.lantern ? '<p>🪔 灯笼 +' + a.lantern + '</p>' : '') + (a.cust > 0 ? '<p>🏮 当铺门口排了 ' + a.cust + ' 位客人</p>' : '') +
    (S.patrol && now() >= S.patrol.end ? '<p class="okc">🧭 巡猎队回来了</p>' : '') + (a.raid ? '<p class="redc">⚔ 勇者小队堵在城门口</p>' : '') +
    '<div class="row" style="gap:6px;flex-wrap:wrap">' + (S.pawn.q.length ? '<button class="btn grow" id="wPawn">🏮 去当铺</button>' : '') + (S.patrol && now() >= S.patrol.end ? '<button class="btn ok grow" id="wPat">🎁 领巡猎</button>' : '') + (a.raid ? '<button class="btn red grow" id="wRaid">⚔ 迎战</button>' : '') + '<button class="btn pri grow x">好</button></div></div>');
  const w = (i, f) => { const b = $('#' + i); if (b) b.onclick = () => { closeSheet(); f(); }; };
  w('wPawn', () => go('pawn')); w('wPat', () => patrolCollect()); w('wRaid', () => raidSheet());
}
function toTitle() { GAME_ON = false; clearInterval(tickT); clearInterval(saveT); save(); $('#app').classList.add('off'); closeSheet(); TK.show(); }
document.addEventListener('visibilitychange', () => {
  if (!S || !GAME_ON) return;
  if (document.hidden) { save(); cloudPush(SLOT, true); }
  else { const a = catchUp(); lastTick = now(); if (a && a.gap > 120) welcomeSheet(a); hudUpdate(true); cloudCheckCurrent(); }
});
window.addEventListener('pagehide', () => { if (S && GAME_ON) { save(); cloudPush(SLOT, true); } });
async function titleCloud(T) {
  if (typeof HubSync === 'undefined' || !HubSync.available()) return T.toast(cloudStatus());
  if (HubSync.on()) { T.toast('☁️ 正在同步……'); const n = await cloudPullAll(); T.refresh(); return T.toast(HubSync.err ? '☁️ ' + HubSync.err : '☁️ 已同步' + (n ? '，取回 ' + n + ' 个更新的存档' : '')); }
  T.custom({ title: '连接云存档', html: cloudConnectHtml() + '<button class="tk-btn tk-primary" id="cGo" style="width:100%;margin-top:6px"><span class="tk-l"><b>连接并同步</b></span></button>' });
  setTimeout(() => bindConnect(document.querySelector('.tk-card'), msg => { T.toast('☁️ ' + msg); T.home(); }), 0);
}
applySet(); buildShell();
if (S === null && window.__dbg) window.__dbg.api = { get S() { return S; }, set S(v) { S = v; }, render, go, simulate, storyCheck, recruit, imprison, addPet, playScene, startBattle, STEPS, SCENES, HEROES, catchUp, save, load, newGame, heroChat, TALK };
TK.show();
if (cloudOn()) cloudPullAll().then(n => { if (n) { TK.refresh(); TK.toast('☁️ 从云端取回了 ' + n + ' 个更新的存档'); } });
