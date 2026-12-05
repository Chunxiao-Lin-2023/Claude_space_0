/* ===================== companions: roster, details, bond, training, dungeon ===================== */
const SL_GEM = [0, 4, 10, 20, 36];
function heroStats(id) {
  const Hh = HEROES[id], h = S.heroes[id], lv = h ? h.lv : 1, b = h ? h.bond || 0 : 0, m = (1 + 0.11 * (lv - 1)) * (1 + 0.03 * b);
  return { hp: Math.round(Hh.st[0] * m), atk: Math.round(Hh.st[1] * m), def: Math.round(Hh.st[2] * m), spd: Math.round(Hh.st[3] * (1 + 0.015 * (lv - 1))), sl: h ? h.sl || 1 : 1 };
}
function recruit(hid, silent) {
  if (S.heroes[hid]) return;
  const lvs = Object.values(S.heroes).map(h => h.lv); const lv = Math.max(1, Math.round(lvs.reduce((a, b) => a + b, 0) / lvs.length) - 1);
  S.heroes[hid] = { lv, xp: 0, bond: S.dungeon.find(d => d.id === hid)?.good || 0, sl: 1 };
  S.dungeon = S.dungeon.filter(d => d.id !== hid);
  if (S.party.length < BAL.partyMax) S.party.push({ k: 'h', id: hid });
  if (!silent) { LOG.unshift([now(), '💃 ' + HEROES[hid].n + ' 成为了伙伴']); notice('💃', HEROES[hid].n + ' 成为了伙伴！', HEROES[hid].t + ' · 在「伙伴」页可以找她聊天', heroFull(hid)); }
  storyCheck();
}
function imprison(hid) { if (S.heroes[hid] || S.dungeon.some(d => d.id === hid)) return; S.dungeon.push({ id: hid, p: 0, good: 0, next: now() }); }
function persuadeCd() { return 15 * 60 / (1 + 0.12 * Math.max(0, S.fl.dilao.lv - 1)) / (1 + staffBonus('dilao')); }
let heroSort = 'df';
const HERO_SORT = { df: '默认', lv: '等级', bd: '羁绊', ch: '可聊天' };
/* round 15: every companion card / party slot is a live 3D figure (idle + an occasional action) when 角色动画 is 省电 or 流畅 */
function liveCards() {
  if (typeof Y3 === 'undefined' || (SET.anim || 0) < 2) return;
  $$('.hcard[data-h], .pslot.full[data-ph]').forEach(el => { if (el._live) return; const id = el.dataset.h || el.dataset.ph; if (!Y3.has(id)) return; el._live = 1;
    const box = document.createElement('div'); box.className = 'y3box live'; el.prepend(box);
    const st = Y3.mount(box, id, { face: 'front', still: ' ', fidget: 'slow', rate: 2, top: el.classList.contains('pslot') ? 1.05 : 1.08 }); el._st = st;
    if (st) st.ready.then(() => { const bd = (S.heroes[id] || {}).bond || 0; st.actor.setEx(bd >= 6 ? pick(['l', 'y', 'n']) : 'n'); }).catch(() => { }); });
}
function renderHeroes() {
  const hk = { lv: id => -S.heroes[id].lv, bd: id => -(S.heroes[id].bond || 0), ch: id => now() >= (S.heroes[id].chat || 0) ? 0 : 1 }[heroSort];
  const own = HERO_ORDER.filter(id => S.heroes[id]).sort((a, b) => hk ? hk(a) - hk(b) || HERO_ORDER.indexOf(a) - HERO_ORDER.indexOf(b) : 0), not = HERO_ORDER.filter(id => !S.heroes[id] && !S.dungeon.some(d => d.id === id) && !(S.cap || []).some(c => c.id === id) && !(S.lost || {})[id]);
  let h = '<div class="sec">出战队伍</div>' + partyHtml();
  if (S.dungeon.length) {
    h += '<div class="sec">⛓ 地牢</div><div class="opts">' + S.dungeon.map(d => { const rd = now() >= d.next;
      return '<div class="li"><img src="' + face(d.id, rd ? 'n' : 's') + '"><div class="grow"><b>' + HEROES[d.id].n + '</b> <span class="small dim">' + HEROES[d.id].t + '</span><div class="small">劝降 ' + d.p + ' / 3' + (rd ? '' : ' · ' + fmtDur((d.next - now()) / 1000) + '后可再去') + '</div></div><button class="btn ' + (rd ? 'pri' : 'no') + '" data-dg="' + d.id + '">去见她</button></div>'; }).join('') + '</div>';
  }
  h += captivesHtml();
  h += '<div class="sec">伙伴 ' + own.length + ' / ' + HERO_ORDER.length + '<button class="btn sm" id="hSort" style="margin-left:auto">按' + HERO_SORT[heroSort] + ' ⇅</button></div><div class="grid" data-pg="heroes">' +
    own.map(id => '<div class="hcard" data-h="' + id + '"><img src="' + heroFull(id) + '"><span class="lv">Lv' + heroLv(id) + '</span>' + (inParty('h', id) ? '<span class="pt">出战</span>' : '') + (now() >= (S.heroes[id].chat || 0) ? '<span class="cm" title="可以聊天">💬</span>' : '') + (S.heroes[id].bond ? '<span class="hb">♥' + S.heroes[id].bond + '</span>' : '') + '<div class="nm">' + elTag(HEROES[id].e) + HEROES[id].n + '</div></div>').join('') +
    not.map(id => '<div class="hcard lock" data-lk="' + id + '"><img src="' + heroFull(id) + '"><div class="nm">？？？</div></div>').join('') + '</div>';
  $('#main').innerHTML = h; bindParty();
  $$('[data-h]').forEach(b => b.onclick = () => heroSheet(b.dataset.h));
  /* hover (desktop) or touch-mode: the card comes alive in 3D for a moment */
  $$('.hcard[data-h]').forEach(b => { const id = b.dataset.h; if (!Y3.has(id)) return;
    b.onmouseenter = () => { if (b._st) { if (b._live && b._st.actor && b._st.actor.anim === 'idle') { const bd = S.heroes[id].bond || 0; b._st.play(pick(bd >= 6 ? ['sway', 'kiss', 'lookback', 'hair', 'shh', 'pinup'] : bd >= 3 ? ['wave', 'lean', 'shy', 'heart'] : ['wave', 'stretch'])); } return; } const box = document.createElement('div'); box.className = 'y3box hov'; b.prepend(box); const st = Y3.mount(box, id, { face: 'front', still: ' ' }); b._st = st;
      if (st) st.ready.then(() => { const bd = S.heroes[id].bond || 0; st.actor.setEx(bd >= 6 ? pick(['w', 'l', 'p']) : bd >= 3 ? pick(['h', 'y']) : 'h'); st.play(pick(bd >= 6 ? ['sway', 'kiss', 'lookback', 'legs', 'hair', 'shh', 'pinup'] : bd >= 3 ? ['wave', 'lean', 'stretch', 'shy', 'heart'] : ['wave', 'stretch'])); }).catch(() => { }); };
    b.onmouseleave = () => { if (b._live) return; if (b._st) { b._st.destroy(); b._st = null; } const x = b.querySelector('.y3box.hov'); if (x) x.remove(); }; });
  $('#hSort').onclick = () => { const k = Object.keys(HERO_SORT); heroSort = k[(k.indexOf(heroSort) + 1) % k.length]; sfx('tap'); renderHeroes(); };
  $$('[data-lk]').forEach(b => b.onclick = () => { const r = HEROES[b.dataset.lk].route; if (r.k === 'conq') return toast('她是「' + SITE[r.r].n + '」的守将，攻下那里就能抓住她'); toast({ pawn: '也许哪天她会来当铺', boss: '听说她在「' + (RG[r.r] || {}).n + '」', raid: '也许会跟着勇者来', story: '主线推进后会遇见', start: '' }[r.k] || '还没遇见'); });
  $$('[data-dg]').forEach(b => b.onclick = () => visitDungeon(b.dataset.dg)); bindCaptives();
  fitGrid();
}
const CHAT = {
  shuangli: ['魔王大人闭关前说过，城里交给你。我……只是负责盯着你别把城拆了。', '梅子汤冰好了，别误会，是我自己要喝的。', '你今天又在当铺坐了一整晚吧？去睡觉。'],
  shudeng: ['这盏灯点着的时候，我好像能想起一点什么。', '你给我讲讲今天当铺的客人吧，我喜欢听。', '账本上的字，有一页不是我写的，但笔迹和我一样。'],
  rosalyn: ['魔物食堂的厨子说我是第一个说“谢谢”的客人。', '我还在为勇者祈祷。这不矛盾吧？', '孩子们在夜市里唱歌，和我家乡的歌很像。'],
  feiye: ['红茶要用滚水，第二遍才好喝。你记住了吗？', '这座城比你想的要老。墙会记得事情。', '别站在窗边，月光会照见你的影子。'],
  ziyuan: ['今天的八卦免费：灯笼坊的小鬼在偷吃糖。', '欠条？早还清了。托你的福，我现在是正经商人。', '想知道什么尽管问，你的话，打八折。'],
  xuetuan: ['……再摸一下就咬你。', '第九条命还在你柜子里吧？别弄丢了。', '太阳晒到第三格窗户的时候，是最舒服的。'],
  lizi: ['今天试了新口味，栗子加桂花！', '食堂的小鬼们说我做的饭比魔王大人做的好吃。', '吃饱了才有力气打架嘛。'],
  fule: ['哼，你今天的领结歪了。……我帮你系一下。', '茶会只请你一个人，不许告诉别人。', '我讨厌下雨，缎带会湿。'],
  yeqiang: ['本月利润比上月高了 18%，我建议你奖励一下账房。', '别用那种眼神看我，魅魔也是要发工资的。', '算盘打错一颗珠子，夜里会睡不着。'],
  qingteng: ['森林的病好些了。谢谢你。', '苔藓长得慢，所以活得久。', '你身上有雨的味道。'],
  manao: ['我额头上的眼睛告诉我，你今天没说谎。很好。', '亡者也会做梦，他们梦见活着的时候。', '蜡烛快烧完的时候，火光最亮。'],
  tuling: ['信送到啦！……啊，这封是你的。', '跑！跑！跑！……抱歉，习惯了。', '月亮上的兔子都很忙的。'],
  lanjing: ['咕噜。头鱼说今天要下雨。', '陆地上的风是甜的。', '我的齿轮好像有点干，你有油吗？'],
  moqiang: ['给钱就开枪，不给钱就……聊聊天也行。', '这把枪叫“晚饭”，因为有它我才吃得上晚饭。', '你雇我比勇者大方多了。'],
  xi: ['吵……不过，不讨厌。', '冰湖底下有很多发光的东西，下次带你去看。', '我又睡了一觉，梦见你在算账。'],
  jiaoling: ['数到第一百只羊我就睡着了……咩。', '云羊们一定在天上等我。', '帽子借你戴一下？很暖和的。'],
  yingkui: ['围巾我又织长了一点！', '樱饼要配热茶，这是常识！', '神社的鸟居修好了，下次一起去吧。'],
  yanli: ['姐姐还是那么爱操心。', '天界的日出是金色的，这里的是红色的。我更喜欢红色。', '下次比试，我不会让你的。']
};
function bondHint(id) {
  const b = S.heroes[id].bond || 0, nx = [3, 6, 9].find(l => b < l && SCENES['bond_' + id + '_' + l]);
  /* round 17: companions without the old ♥3/6/9 scenes show the next romance stage instead */
  if (![3, 6, 9].some(l => SCENES['bond_' + id + '_' + l])) { const s = loveStage(id); return '<div class="small ' + (s < 5 ? 'gold' : 'dim') + '" style="margin-top:2px">' + (s < 5 ? '♥' + [2, 4, 6, 8, 10][s] + ' 时，你们的关系会走进「' + STAGE_N[s + 1] + '」' : '你们已经许下誓约') + '</div>'; }
  return '<div class="small ' + (nx ? 'gold' : 'dim') + '" style="margin-top:2px">' + (nx ? '♥' + nx + ' 时，她有话想单独对你说' : '她的心事你都听过了') + '</div>';
}
function heroSheet(id) {
  if (S.heroes[id] && now() >= (S.heroes[id].chat || 0)) aiPrefetch(id);
  const Hh = HEROES[id], h = S.heroes[id], st = heroStats(id), K = SKILLS[Hh.sk], ip = inParty('h', id);
  const sl = h.sl || 1, nextGem = SL_GEM[sl] || 0, chatOk = now() >= (h.chat || 0);
  const job = FL[Hh.job[0]];
  sheet(H(Hh.n + ' <span class="small dim">' + Hh.t + '</span>', elTag(Hh.e)) +
    '<div class="row" style="align-items:flex-start"><div class="hfull"><div class="y3box" id="hStage"></div>' + lvBubble(id) + (Y3.has(id) ? '<div class="y3act">' + [['stretch', '伸懒腰'], ['legs', '压腿'], ['sway', '扭腰'], ['hair', CUTE.has(id) ? '捧脸' : '撩发'], ['kiss', '飞吻'], ['lookback', '回眸'], ['lean', '撒娇'], ['shh', CUTE.has(id) ? '戳脸' : '嘘'], ['heart', '比心']].concat(CUTE.has(id) ? [] : [['pinup', '抱头']]).concat([['wave', '挥手'], ['shy', '害羞']]).map(([a, n]) => '<button class="btn sm" data-ya="' + a + '">' + n + '</button>').join('') +
      '<span class="y3f">' + [['front', '正'], ['side', '侧'], ['back', '背']].map(([f, n]) => '<button class="btn sm" data-yf="' + f + '">' + n + '</button>').join('') + '</span></div>' : '') + (hasFull2(id) ? ((h.bond || 0) >= 6 ? '<button class="btn sm" id="hPic">' + (h.pic ? '原本的样子' : '♥ 羁绊立绘') + '</button>' : '<span class="small dim">♥6 解锁羁绊立绘</span>') : '') + '</div>' +
    '<div class="grow small">' + loveBlock(id, chatOk) + '<div>Lv <b>' + h.lv + '</b> / ' + lvCap() + ' · ' + Hh.role + '</div><div class="bar"><i style="width:' + Math.round(h.xp / xpNeed(h.lv) * 100) + '%"></i></div>' +
    '<div style="margin-top:6px">生命 ' + st.hp + ' · 攻击 ' + st.atk + '<br>防御 ' + st.def + ' · 速度 ' + st.spd + '</div>' +
    bondHint(id) + matchupTxt(Hh.e) +
    '<div class="dim" style="margin-top:6px">' + Hh.bio + '</div><div style="margin-top:4px">喜欢：' + Hh.like + '</div>' +
    '<div style="margin-top:4px">专长：<span class="gold">' + job.icon + job.n + ' +' + Math.round(Hh.job[1] * 100) + '%</span></div></div></div>' +
    '<div class="card" style="margin-top:8px"><b>' + K.n + '</b> <span class="small dim">Lv' + sl + ' · 冷却 ' + K.cd + ' 回合 · 威力 +' + (sl - 1) * 12 + '%</span><div class="small">' + K.d + '</div></div>' +
    '<div class="opts"><button class="btn ' + (ip ? 'red' : 'ok') + '" id="hParty">' + (ip ? '下阵' : '上阵') + '</button>' +
    (sl < 5 ? '<button class="btn ' + (S.res.gem >= nextGem ? 'pri' : 'no') + '" id="hSl">📖 修习技能 → Lv' + (sl + 1) + '<small>💎' + nextGem + '</small></button>' : '<span class="small gold" style="text-align:center">技能已修满</span>') +
    '</div>');
  $$('.sheet [data-lv]').forEach(b => b.onclick = async () => { const k = b.dataset.lv; sfx('tap');
    if (k === 'flirt') { closeSheet(); await loveFlirt(id); heroSheet(id); }
    else if (k === 'date') dateSheet(id); else if (k === 'rp') rpSheet(id); else if (k === 'diary') diarySheet(id); });
  const hs = $('#hStage'), stg = Y3.has(id) && !(h.pic && (h.bond || 0) >= 6) ? Y3.mount(hs, id, { face: 'front', fidget: 1 }) : (hs.innerHTML = '<img class="y3s breathe" src="' + heroFull(id) + '">', null);
  if (stg) { stg.ready.then(() => stg.play(pick(['wave', 'stretch', 'sway', 'kiss', 'hair']))).catch(() => { });
    $$('[data-ya]').forEach(b => b.onclick = () => { sfx('tap'); stg.play(b.dataset.ya); if (['shy', 'sway', 'kiss', 'lean', 'lookback', 'hair', 'shh', 'pinup', 'heart'].includes(b.dataset.ya)) sfx('heart'); });
    $$('[data-yf]').forEach(b => b.onclick = () => { sfx('tap'); if (stg.actor) { stg.actor.setFace(b.dataset.yf); stg.wake(4); } });
    hs.onclick = () => { if (stg.actor && stg.actor.anim === 'idle') stg.play(pick(['shy', 'wave', ...Y3.EXTRA])); }; }
  if ($('#hPic')) $('#hPic').onclick = () => { h.pic = h.pic ? 0 : 1; sfx('heart'); save(); heroSheet(id); render(); };
  $('#hParty').onclick = () => { if (partyToggle('h', id)) { sfx('tap'); save(); heroSheet(id); render(); } };
  if ($('#hSl')) $('#hSl').onclick = () => { if (!spend({ gem: nextGem })) return toast('魔晶不够：需要 ' + nextGem); h.sl = sl + 1; sfx('up'); save(); heroSheet(id); };
  $('#hChat').onclick = async () => {
    if (!chatOk) return toast('她现在在忙，' + fmtDur(((h.chat || 0) - now()) / 1000) + '后再来');
    closeSheet(); const g = await heroChat(id);
    if (g > 0) { sfx('heart'); toast('♥ 和' + Hh.n + '的羁绊加深了（' + h.bond + '/10）'); } else toast(Hh.n + ' 好像不太满意你的回答……');
    save(); render();
  };
}
async function visitDungeon(hid) {
  const d = S.dungeon.find(x => x.id === hid); if (!d) return;
  if (now() < d.next) return toast('她不想见你，' + fmtDur((d.next - now()) / 1000) + '后再来');
  const sc = 'dg_' + hid + '_' + d.p;
  const r = await playScene(SCENES[sc] ? sc : 'dg_generic');
  if (r === 'good') d.good++;
  d.p++; d.next = now() + persuadeCd() * 1000;
  if (d.p >= 3) { const ok = SCENES['join_' + hid] ? await playScene('join_' + hid) : null; recruit(hid); }
  else toast('劝降进度 ' + d.p + ' / 3');
  save(); render();
}
