/* ===================== pawnshop: customers, appraisal, offers, recruit chains ===================== */
const OFFERS = [{ n: '压价', m: 0.3 }, { n: '公道', m: 0.65 }, { n: '厚价', m: 1.0 }, { n: '豪气', m: 1.6 }];
const CLUE_KINDS = [
  { k: '成色', good: ['包浆温润，是真正用过很多年的东西', '光泽从里面透出来，不是抛光抛的', '磨损的位置都对得上'], bad: ['表面太新了，像是故意做旧', '有一道新补的胶痕', '颜色浮在表面，一擦就掉'] },
  { k: '来历', good: ['客人说出的来历和老账本对得上', '底部有一个你认得的老字号印记', '他提到的那位前主人确实存在'], bad: ['客人说的来历前后矛盾', '印记的笔画写错了一笔', '他连东西叫什么都说不清楚'] },
  { k: '灵气', good: ['凑近能闻到很淡的魂火味', '灯笼靠近时火苗晃了一下', '摸上去有一点点暖'], bad: ['完全没有灵气，就是个物件', '灯笼靠近时毫无反应', '冷冰冰的，像刚从模子里出来'] }
];
const PGOOD = [0.12, 0.42, 0.75, 0.95];
function pawnScale() { return (1 + 0.85 * (S.ch - 1)) * (1 + 0.05 * S.fl.dangpu.lv); }
function makeCustomer() {
  const ch = nextChainStep(); if (ch) return ch;
  const [faceId, name] = pick(CUSTOMERS.filter(c => hasArt(c[0] + '_n') || hasArt(c[0])));
  const cats = ['antique', 'antique', 'relic', 'memory', 'life', 'egg'].filter(c => c !== 'egg' || S.ch >= 2);
  const cat = pick(cats), I = ITEMS[cat], k = ri(0, I.n.length - 1);
  const r = Math.random(), g = r < 0.2 ? 0 : r < 0.62 ? 1 : r < 0.9 ? 2 : 3;
  /* round 9: goods are worth at least ~90 s of the castle's soul output, so dealing beats idling */
  const V = Math.round(Math.max(I.base * pawnScale(), prodRate().soul * BAL.pawnSoulSec) * rnd(0.8, 1.3));
  const T = Math.round(V * GRADES[g].m);
  const min = g === 0 ? Math.round(V * rnd(0.22, 0.5)) : Math.round(T * rnd(0.4, 0.7));
  return { id: 'c' + now() + ri(0, 999), face: faceId, name, line: pick(CUST_LINES), item: { cat, n: I.n[k], icon: I.icon[k], g, V, T }, min, pat: 3 + (S.fl.dangpu.serv >= 2 ? 1 : 0), clues: [], tries: 0 };
}
function appraiserHint(c) {
  const st = S.fl.dangpu.staff; if (!st) return '';
  const good = c.clues.filter(x => x.good).length, n = c.clues.length;
  const est = n ? (good / n > 0.6 ? '应该是好东西' : good / n < 0.34 ? '恐怕不值钱' : '说不准') : (c.item.g >= 2 ? '看着不错' : c.item.g === 0 ? '有点可疑' : '看着普通');
  return '<div class="clue" style="border-color:#b98cff">💭 ' + HEROES[st].n + '小声说：「' + est + '。」</div>';
}
function renderPawn() {
  const q = S.pawn.q, c = q[0];
  let h = '<div class="row small dim" style="margin:2px 2px 6px"><span class="grow">今夜接待 ' + S.stats.customers + ' 位 · 转手共赚 🔥' + fmt(S.pawn.profit) + '</span><span id="pNext"></span></div>';
  h += '<div class="queue">' + (q.length ? q.map((x, i) => '<div class="qface" style="' + (i ? 'opacity:.65' : 'border-color:#f2c45a') + '"><img src="' + face(x.face, 'n') + '"></div>').join('') : '<span class="small dim">门口没人。客人会自己来，挂机也会排队。</span>') + '</div>';
  if (!c) {
    h += '<div class="counter"><div class="cbg"></div><div class="lamps"><span>🏮</span><span>🏮</span><span>🏮</span></div><div class="cust" style="align-items:center"><div class="serif" style="color:#c8a878;letter-spacing:.3em;font-size:1.2em">当 铺 营 业 中</div></div><div class="desk"></div></div>';
    if (S.fl.dangpu.staff) h += '<p class="small dim" style="text-align:center">' + HEROES[S.fl.dangpu.staff].n + ' 在柜台后面打着算盘。</p>';
    $('#main').innerHTML = h; pawnLive(); return;
  }
  if (c.chain) {
    const CH = CHAINS[c.chain.hid], stp = CH.steps[c.chain.step];
    h += '<div class="counter"><div class="cbg"></div><div class="lamps"><span>🏮</span><span>🏮</span><span>🏮</span></div><div class="bubble">' + esc(stp.hello) + '</div><div class="cust"><img src="' + face(c.face, 'n') + '"></div><div class="desk"></div></div>' +
      '<div class="card" style="margin-top:8px"><div class="item"><div class="ic">' + stp.icon + '</div><div class="grow"><b>' + stp.item + '</b><div class="small dim">' + stp.desc + '</div></div></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn pri grow" id="chTalk">💬 听她说</button><button class="btn" id="chLater">请她晚点再来</button></div></div>';
    $('#main').innerHTML = h;
    $('#chTalk').onclick = () => { sfx('tap'); playChain(c); };
    $('#chLater').onclick = () => { q.push(q.shift()); sfx('tap'); save(); renderPawn(); };
    pawnLive(); return;
  }
  const I = c.item;
  h += '<div class="counter"><div class="cbg"></div><div class="lamps"><span>🏮</span><span>🏮</span><span>🏮</span></div><div class="bubble"><b>' + esc(c.name) + '</b>：' + esc(c.msg || c.line) + '</div>' +
    '<div class="cust"><img' + (/^px/.test(c.face) ? ' class="px"' : '') + ' src="' + face(c.face, 'n') + '"></div><div class="desk"></div></div>';
  h += '<div class="card" style="margin-top:8px"><div class="item"><div class="ic">' + I.icon + '</div><div class="grow"><b>' + I.n + '</b><div class="small dim">市面上的寻常货大约值 🔥' + fmt(I.V) + '</div><div class="small">客人耐心 ' + '❤'.repeat(c.pat) + '<span class="dim">' + '♡'.repeat(Math.max(0, 4 - c.pat)) + '</span></div></div></div>' +
    (c.story ? '<div class="clue" style="border-color:#d9b86a">📖 来历：' + esc(c.story.t) + '</div>' : '') +
    c.clues.map(x => '<div class="clue" style="border-color:' + (x.good ? '#6fdc8c' : '#e0503a') + '">' + x.k + '：' + x.t + '</div>').join('') + appraiserHint(c) +
    '<div class="offers">' + OFFERS.map((o, i) => '<button class="btn ' + (i === 1 ? 'pri' : '') + '" data-o="' + i + '">' + o.n + '<small>🔥' + fmt(I.V * o.m) + '</small></button>').join('') + '</div>' +
    '<div class="row" style="margin-top:6px"><button class="btn grow" id="pLook" ' + (c.clues.length >= 3 || c.pat <= 1 ? 'disabled' : '') + '>🔍 鉴定（' + (3 - c.clues.length) + '）<small>耗耐心</small></button><button class="btn" id="pAsk" ' + (c.story || now() - (c.storyBusy || 0) < 30e3 ? 'disabled' : '') + '>' + (now() - (c.storyBusy || 0) < 30e3 && !c.story ? '💬 在讲……' : '💬 问来历') + '<small>不耗耐心</small></button><button class="btn red" id="pNo">🚪 不收</button></div></div>';
  $('#main').innerHTML = h;
  $('#pLook').onclick = () => {
    if (c.clues.length >= 3) return; if (c.pat <= 1) return toast('客人已经不耐烦了，再看就要走了');
    const K = CLUE_KINDS[c.clues.length], good = Math.random() < PGOOD[I.g]; c.clues.push({ k: K.k, good, t: pick(good ? K.good : K.bad) }); c.pat--; sfx('page'); save(); renderPawn();
  };
  if ($('#pAsk')) $('#pAsk').onclick = () => { sfx('tap'); pawnStory(c); };
  $('#pNo').onclick = () => { sfx('door'); q.shift(); S.stats.customers++; save(); renderPawn(); };
  $$('[data-o]').forEach(b => b.onclick = () => offer(c, OFFERS[+b.dataset.o].m));
  pawnLive();
}
function offer(c, m) {
  const I = c.item, price = Math.round(I.V * m);
  if (S.res.soul < price) return toast('魂火不够付这个价');
  if (price < c.min) {
    c.pat--; c.tries++; sfx('grumble');
    if (c.pat <= 0) { S.pawn.q.shift(); S.stats.customers++; toast(c.name + ' 生气地走了'); save(); return renderPawn(); }
    c.msg = pick(['这也太低了吧！', '你在开玩笑吗？', '再加点，再加点。', '我可是诚心来的……']); save(); return renderPawn();
  }
  S.res.soul -= price; S.pawn.q.shift(); S.stats.customers++;
  const sell = Math.round(I.T * (1 + staffBonus('dangpu')));
  let msg;
  if (I.cat === 'egg') {
    const sp = randomSpecies(); const p = addPet(sp, Math.max(1, S.ch * 3 - 2));
    msg = '🥚 蛋孵出来了：<b>' + SPECIES[sp].n + '</b>！' + (p ? '' : '（魔物栏满了，送去了夜市）');
    if (!p) addRes('soul', sell);
  } else { addRes('soul', sell); S.pawn.profit += sell - price; msg = I.icon + ' ' + I.n + ' 是<b style="color:' + GRADES[I.g].c + '">' + GRADES[I.g].n + '</b>，转手卖了 🔥' + fmt(sell) + '（' + (sell - price >= 0 ? '赚 ' : '亏 ') + fmt(Math.abs(sell - price)) + '）'; }
  sfx(sell >= price ? 'deal' : 'fail'); toast(msg);
  S.pawn.since = (S.pawn.since || 0) + 1;
  save(); storyCheck(); renderPawn();
}
function pawnLive() {
  const e = $('#pNext'); if (!e) return;
  const full = S.pawn.q.length >= custMax();
  e.textContent = full ? '门口排满了' : '下一位 ' + fmtDur((S.pawn.next - now()) / 1000);
  if (TAB === 'pawn' && !sheetOpen() && S.pawn.q.length && !$('.counter .cust img') && !$('#chTalk')) renderPawn();
}
/* ----- recruit chains (pawnshop heroines) ----- */
const CHAINS = {
  xuetuan: { ch: 2, steps: [
    { hello: '喵……老板，这里收“命”吗？', item: '第九条命', icon: '🐾', desc: '一团暖乎乎的白光，像猫在打呼噜。', scene: 'xt1' },
    { hello: '老板，上次那条命……你没卖掉吧？', item: '一根逗猫棒', icon: '🪶', desc: '她说是来“顺便还个东西”的。', scene: 'xt2' },
    { hello: '我想好了。', item: '雪团自己', icon: '🤍', desc: '她把爪子搭在柜台上。', scene: 'xt3' }] },
  lizi: { ch: 2, steps: [
    { hello: '您好……请问，方子能当吗？', item: '栗子糕方子', icon: '📜', desc: '一张发黄的油纸，字是用毛笔写的。', scene: 'lz1' },
    { hello: '老板！我又来啦，这次带了点心！', item: '一盒栗子糕', icon: '🍡', desc: '还是热的。', scene: 'lz2' },
    { hello: '那群地痞又来了……', item: '被砸坏的招牌', icon: '🪧', desc: '“栗子铺”三个字裂成两半。', scene: 'lz3' }] },
  ziyuan: { ch: 3, steps: [
    { hello: '嘘——老板，想不想买个秘密？', item: '一个秘密', icon: '🤫', desc: '装在小瓶子里，晃一晃能听见窃窃私语。', scene: 'zy1' },
    { hello: '债主追到夜市来了，借我躲一下！', item: '欠条一沓', icon: '🧾', desc: '厚得像一本书。', scene: 'zy2' },
    { hello: '老板，我查到一件事，关于魔王。', item: '一张旧地图', icon: '🗺️', desc: '标着城堡下面的暗道。', scene: 'zy3' }] },
  fule: { ch: 3, steps: [
    { hello: 'Bonsoir～这里能当掉一个名字吗？', item: '主人起的名字', icon: '🎀', desc: '写在缎带上，墨迹有点晕开了。', scene: 'fl1' },
    { hello: '哼，我才不是想你了才来的。', item: '缺了一只眼的玩偶', icon: '🧸', desc: '她说这是她的“前任”。', scene: 'fl2' },
    { hello: '……我想把名字赎回来。', item: '当票一张', icon: '🎫', desc: '她攥得皱巴巴的。', scene: 'fl3' }] },
  yeqiang: { ch: 4, steps: [
    { hello: '晚上好。我不是来当东西的——我是来应聘的。', item: '一本账册', icon: '📒', desc: '把你这个月的流水算得一清二楚，连你自己都不知道的漏账都标出来了。', scene: 'yq1' },
    { hello: '试用期的第一份报告，请过目。', item: '利润报告', icon: '📈', desc: '数字很好看。', scene: 'yq2' },
    { hello: '所以，我可以留下了吗？', item: '入职申请', icon: '✒️', desc: '签名栏空着。', scene: 'yq3' }] },
  yingkui: { ch: 4, steps: [
    { hello: '这条围巾……我不想要了，能当吗？', item: '很长很长的围巾', icon: '🧣', desc: '粉红色的，有十几米长。', scene: 'yk1' },
    { hello: '那个……围巾还在吗？', item: '一个樱饼', icon: '🌸', desc: '说是来“看看”围巾的。', scene: 'yk2' },
    { hello: '神社那边，出事了。', item: '烧焦的御守', icon: '🔥', desc: '还冒着一点烟。', scene: 'yk3' }] },
  lanjing: { ch: 4, steps: [
    { hello: '咕噜……这里，是陆地上的当铺吗？', item: '沉船里的罗盘', icon: '🧭', desc: '指针一直指着海的方向。', scene: 'lj1' },
    { hello: '我的头鱼说，你是好人。', item: '一串珍珠', icon: '🦪', desc: '每一颗都在轻轻唱歌。', scene: 'lj2' },
    { hello: '我想留在陆地上。', item: '生锈的发条', icon: '⚙️', desc: '她背后的那一根。', scene: 'lj3' }] },
  dainiang: { ch: 2, steps: [
    { hello: '老板，收酒吗？三十年的女儿红。', item: '一坛女儿红', icon: '🍶', desc: '封泥上写着一个名字，被人用指甲划掉了。', scene: 'dn1' },
    { hello: '上回那坛酒……你没卖吧？', item: '醉月楼的旧算盘', icon: '🧮', desc: '珠子磨得发亮。她说这本账算不清了。', scene: 'dn2' },
    { hello: '我把醉月楼关了。', item: '一把钥匙', icon: '🗝️', desc: '醉月楼后门的钥匙，系着一根红绳。', scene: 'dn3' }] },
  yisha: { ch: 3, steps: [
    { hello: '……主人？不，你不是。', item: '一盏擦不亮的油灯', icon: '🪔', desc: '灯里有香料和沙子的味道。', scene: 'ys1' },
    { hello: '我又从灯里出来了。你好像一点也不惊讶。', item: '一串金脚铃', icon: '🔔', desc: '走一步，响三声。', scene: 'ys2' },
    { hello: '这次我想当掉的，是“契约”。', item: '灯灵契约', icon: '📜', desc: '上面写着：灯在谁手里，她就属于谁。', scene: 'ys3' }] },
  suwan: { ch: 4, steps: [
    { hello: '这位就是新来的总管？果然……很年轻。', item: '一支紫玉簪', icon: '🪮', desc: '簪头雕着一朵紫苑花，价值连城。', scene: 'sw1' },
    { hello: '我来赎簪子。顺便，和你谈一笔生意。', item: '紫苑阁的账本', icon: '📕', desc: '妖市一半的生意都记在上面。', scene: 'sw2' },
    { hello: '阁主令，我押给你。', item: '紫苑阁阁主令', icon: '🀄', desc: '拿着它，妖市一半的人都要听你的。', scene: 'sw3' }] },
  feiluo: { ch: 5, steps: [
    { hello: '听说，我的账房跑到你这里来了？', item: '一顶褪色的王冠', icon: '👑', desc: '魅魔之国的王冠，宝石掉了两颗。', scene: 'fr1' },
    { hello: '别紧张，我今天不抢人。', item: '魅魔的契约书', icon: '💋', desc: '签了名的人，会做一个很长很长的梦。', scene: 'fr2' },
    { hello: '我的国，没了。', item: '王座的钥匙', icon: '🗝️', desc: '王座已经被天界的人占了。', scene: 'fr3' }] }
};
function nextChainStep() {
  const since = S.pawn.since || 0;
  for (const hid in CHAINS) {
    const C = CHAINS[hid]; if (S.heroes[hid] || S.ch < C.ch) continue;
    const st = S.pawn.chain[hid] || 0; if (st >= C.steps.length) continue;
    if (S.pawn.q.some(x => x.chain && x.chain.hid === hid)) continue;
    const last = S.pawn.seen[hid] || 0; if (st > 0 && since - last < 3) continue;
    if (st === 0 && since < 2) continue;
    return { id: 'ch' + hid + st, face: hid, name: HEROES[hid].n, chain: { hid, step: st } };
  }
  return null;
}
async function playChain(c) {
  const { hid, step } = c.chain, stp = CHAINS[hid].steps[step];
  const r = await playScene(stp.scene);
  if (r === 'later') return renderPawn();
  S.pawn.q.shift(); S.pawn.chain[hid] = step + 1; S.pawn.seen[hid] = S.pawn.since || 0; S.stats.customers++;
  if (step + 1 >= CHAINS[hid].steps.length) recruit(hid);
  save(); storyCheck(); render();
}
