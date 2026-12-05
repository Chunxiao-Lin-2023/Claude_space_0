/* ===================== round 16: romance — stages, flirt, dates, roleplay (duo / group), heart diary, AI packs ===================== */
/* corpus: LOVE_DATA (54_lovedata.js, packed from src/love/*.json). AI packs add more at runtime (store 'lovepack'). */
const STAGE_N = ['初识', '熟络', '暧昧', '心动', '恋人', '誓约'];
const STAGE_C = ['#8a8aa0', '#6fb0e0', '#e0a0d0', '#ff7aa8', '#ff4f86', '#ffd36e'];
const stageOf = b => b >= 10 ? 5 : b >= 8 ? 4 : b >= 6 ? 3 : b >= 4 ? 2 : b >= 2 ? 1 : 0;
const loveStage = id => stageOf((S.heroes[id] && S.heroes[id].bond) || 0);
const lstyle = id => CUTE.has(id) ? 'pure' : (ARCH[id] || 'gentle');
const LCD = { flirt: 3 * 60, date: 90 * 60, rp: 2 * 3600 };
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const LP = Object.assign({ h: {}, rp: [], t: 0, rt: 0 }, store.get('lovepack', {}));
const lpSave = () => store.set('lovepack', LP);
/* round 17: the long corpus (models/love.json, ~2 MB) loads in the background; until it arrives the short corpus is used */
let LOVE2 = null;
function loadLove2() { if (loadLove2.p) return loadLove2.p; const base = typeof MODEL_BASE !== 'undefined' ? MODEL_BASE : 'models/';
  return (loadLove2.p = fetch(base + 'love.json').then(r => r.ok ? r.json() : null).then(j => { if (j && j.h) LOVE2 = j; return LOVE2; }).catch(() => null)); }
setTimeout(loadLove2, 1500);
function LH(id) { const a = LOVE_DATA.h[id], b = LOVE2 && LOVE2.h[id]; if (!a && !b) return null; const o = Object.assign({}, a || {}); if (b) for (const k of ['nick', 'story', 'flirt', 'daily', 'route', 'chats', 'chain']) if (b[k]) o[k] = b[k];
  for (const k of ['story', 'flirt', 'daily', 'route']) if (!Array.isArray(o[k])) o[k] = []; /* round 17: a heroine with a partial corpus never breaks the sheet */
  return o; }
const lvName = (id, s) => s >= 4 && LH(id) && LH(id).nick ? LH(id).nick : '总管';
/* plays a beats array: ["ex","line"] her line, ["_","narration"], {ch:[{t,g,r}]} a choice; who(i) maps to a speaker for roleplay */
/* where to break a long chat in two: right after a choice near the middle (only when it has 24+ lines) */
function beatSplit(B) {
  const n = B.length; if (n < 24) return 0; let best = 0, bd = 1e9;
  for (let i = Math.floor(n * 0.35); i <= Math.ceil(n * 0.65); i++) if (B[i - 1] && B[i - 1].ch && Math.abs(i - n / 2) < bd) { bd = Math.abs(i - n / 2); best = i; }
  return best;
}
async function playBeats(id, beats, name) {
  let g = 0, n = 0;
  for (const b of beats) {
    if (Array.isArray(b)) { if (b[0] === '_') await vnShow(null, '', b[1]); else { await vnShow(id, b[0], b[1], name); n++; } }
    else if (b && b.ch) { const O = shuf(b.ch), o = await vnChoice(O.map(x => ({ t: x.t }))), C = O.find(x => x.t === o.t); g += C.g || 0;
      for (const [ex, t] of C.r || []) { if (ex === '_') await vnShow(null, '', t); else { await vnShow(id, ex, t, name); n++; } } }
    else if (b && b.nar) await vnShow(null, '', b.nar);
  }
  return { g, n };
}
/* long chat: an unseen corpus chat at her stage (or one below); every third chat goes to AI when it is on */
async function loveChat(id) {
  await Promise.race([loadLove2(), sleep(2500)]);
  const H0 = LH(id), h = S.heroes[id]; if (!H0 || !H0.chats) return null;
  /* round 17b: a long chat is told over two sittings — the second half comes first next time */
  if (h.cpend && H0.chats[h.cpend.i]) {
    const C = H0.chats[h.cpend.i], from = h.cpend.from; h.cpend = null; const before = h.bond || 0;
    vnOpen(); vnBg(C.bg || pick(['hall', 'night', 'pawn'])); await chapterCard('💬 ' + C.topic + '（续）', HEROES[id].n + ' · 接着上次');
    const r = await playBeats(id, C.beats.slice(from)); vnClose();
    const gain = 26 + r.g * 7; toast('💬 接着聊完了　好感 +' + gain); await loveGain(id, gain); return h.bond - before;
  }
  if (aiReady() && h.chats % 3 === 0) return null;
  const s = loveStage(id), seen = h.cseen || [], all = H0.chats.map((c, i) => [c, i]);
  let pool = all.filter(([c, i]) => (c.s === s || c.s === s - 1) && !seen.includes(i));
  if (!pool.length) pool = all.filter(([c, i]) => c.s <= s && !seen.includes(i));
  if (!pool.length) { if (aiReady()) return null; h.cseen = seen.filter(i => H0.chats[i].s > s); pool = all.filter(([c]) => c.s === s || c.s === s - 1); }
  const [C, i] = pick(pool); h.cseen = (h.cseen || []).concat(i);
  const before = h.bond || 0;
  const cut = beatSplit(C.beats);
  vnOpen(); vnBg(C.bg || pick(['hall', 'night', 'pawn'])); await chapterCard('💬 ' + C.topic, HEROES[id].n + ' · ' + STAGE_N[s]);
  const r = await playBeats(id, cut ? C.beats.slice(0, cut) : C.beats); vnClose();
  if (cut) h.cpend = { i, from: cut };
  const gain = cut ? 26 + r.g * 7 : 45 + r.g * 9; toast(cut ? '💬 她说下次接着讲　好感 +' + gain : '💬 聊了很久　好感 +' + gain);
  await loveGain(id, gain);
  return h.bond - before;
}

/* affection: 100 points = one heart. Crossing a heart runs the old bond scenes, the pic unlock and the new stage scene. */
async function loveGain(id, n) {
  const h = S.heroes[id]; if (!h) return 0;
  const b0 = h.bond || 0; h.aff = (h.aff || 0) + Math.round(n);
  while (h.aff >= 100 && (h.bond || 0) < 10) { h.aff -= 100; h.bond = (h.bond || 0) + 1; }
  if ((h.bond || 0) >= 10) h.aff = Math.min(h.aff, 100);
  if (h.bond > b0) await bondCross(id, b0);
  return h.bond - b0;
}
async function bondCross(id, before) {
  const h = S.heroes[id];
  for (const lv of [3, 6, 9]) if (before < lv && h.bond >= lv && SCENES['bond_' + id + '_' + lv]) { await playScene('bond_' + id + '_' + lv); break; }
  if (before < 6 && h.bond >= 6 && hasFull2(id)) { h.pic = 1; setTimeout(() => toast('🖼 解锁了' + HEROES[id].n + '的羁绊立绘（伙伴详情里可以切换）'), 900); }
  await loveStageUp(id, before);
}
async function loveStageUp(id, before) {
  const s0 = stageOf(before), s1 = loveStage(id); if (s1 <= s0) return;
  const H0 = LH(id);
  for (let s = s0 + 1; s <= s1; s++) {
    const R = H0 && H0.route.find(r => r.s === s);
    if (R) await loveRoute(id, R);
    toast('💗 和' + HEROES[id].n + '的关系进入「' + STAGE_N[s] + '」' + (H0 && H0.story[s - 1] ? ' · 心事录解锁第 ' + s + ' 章' : ''));
  }
  sfx('heart');
}
async function loveRoute(id, R, replay) {
  vnOpen(); vnBg(R.bg || 'night');
  await chapterCard(R.title, HEROES[id].n + ' · ' + STAGE_N[R.s]);
  if (R.beats) { await playBeats(id, R.beats); vnClose(); return; }
  for (const [ex, t] of R.lines) await vnShow(id, ex, t);
  if (R.ch && R.ch.length) { const o = await vnChoice(R.ch.map(c => ({ t: c.t }))); const C = R.ch.find(c => c.t === o.t); for (const [ex, t] of C.r) await vnShow(id, ex, t); if (!replay) (S.heroes[id].rch = S.heroes[id].rch || {})[R.s] = o.t; }
  for (const [ex, t] of R.end || []) await vnShow(id, ex, t);
  vnClose();
}

/* ---------- daily line (bubble on her sheet) ---------- */
function loveDaily(id) {
  const s = loveStage(id), H0 = LH(id), P = (LP.h[id] && LP.h[id].daily) || [];
  const L = (H0 ? H0.daily : []).concat(P).filter(d => d.s === s || d.s === s - 1);
  return L.length ? pick(L) : null;
}

/* ---------- 调情 flirt ---------- */
function flirtPool(id) {
  const s = loveStage(id), H0 = LH(id), P = (LP.h[id] && LP.h[id].flirt) || [];
  const all = (H0 ? H0.flirt : []).map((x, i) => [x, 'h' + i]).concat((LOVE_DATA.flirt[lstyle(id)] || []).map((x, i) => [x, 's' + i]), P.map((x, i) => [x, 'p' + i]));
  return all.filter(([x]) => x.s === s || (x.s === s - 1 && s > 0));
}
async function loveFlirt(id) {
  const h = S.heroes[id]; if (now() < (h.fl || 0)) return toast('她还在回味刚才那句，' + fmtDur((h.fl - now()) / 1000) + '后再撩');
  const seen = h.fseen || [], pool = flirtPool(id), fresh = pool.filter(([, k]) => !seen.includes(k));
  const [F, key] = pick(fresh.length ? fresh : pool) || [];
  if (!F) return toast('她今天不太想说话');
  h.fl = now() + LCD.flirt * 1000; h.fseen = seen.concat(key).slice(-30);
  vnOpen(); vnBg(pick(['hall', 'night', 'pawn']));
  await vnShow(id, F.a[0], F.a[1]);
  const O = shuf(F.o), o = await vnChoice(O.map(x => ({ t: x.t }))), C = O.find(x => x.t === o.t);
  for (const [ex, t] of C.r) await vnShow(id, ex, t);
  vnClose();
  const gain = [8, 20, 35][C.g] || 8; sfx(C.g ? 'heart' : 'tap');
  toast((C.g === 2 ? '💗 她心动了' : C.g ? '♡ 她笑了笑' : '…… 她有点无语') + '　好感 +' + gain);
  await loveGain(id, gain); save(); render(); return C.g;
}

/* ---------- 约会 dates ---------- */
const dayKey = () => Math.floor(now() / 864e5);
function dateWish(id) { const ks = Object.keys(LOVE_DATA.dates); let x = 0; for (const c of id + dayKey()) x = (x * 31 + c.charCodeAt(0)) >>> 0; return ks[x % ks.length]; }
function dateSheet(id) {
  const h = S.heroes[id], s = loveStage(id), wish = dateWish(id), wait = (h.dt || 0) - now();
  sheet(H('和' + HEROES[id].n + '约会', '🌙') + '<p class="small dim">' + (wait > 0 ? '刚约会过，' + fmtDur(wait / 1000) + '后才能再约。' : '今晚想去哪里？标 ♥ 的是她今天最想去的地方（好感加成）。') + '</p>' +
    '<div class="lvgrid">' + Object.entries(LOVE_DATA.dates).map(([k, D]) => '<button class="lvplace' + (k === wish ? ' wish' : '') + '" data-d="' + k + '"' + (wait > 0 ? ' disabled' : '') + '><i>' + D.icon + '</i><b>' + D.n + (k === wish ? ' ♥' : '') + '</b><small>' + esc(D.desc) + '</small></button>').join('') + '</div>' +
    (s < 2 ? '<p class="small dim">关系到「暧昧」以后，约会结尾会有心动瞬间。</p>' : ''));
  $$('.sheet [data-d]').forEach(b => b.onclick = () => { closeSheet(); loveDate(id, b.dataset.d); });
}
async function loveDate(id, k) {
  const h = S.heroes[id], D = LOVE_DATA.dates[k], st = lstyle(id), s = loveStage(id);
  if (now() < (h.dt || 0)) return toast('刚约会过，' + fmtDur((h.dt - now()) / 1000) + '后再约');
  h.dt = now() + LCD.date * 1000; h.dates = (h.dates || 0) + 1;
  vnOpen(); vnBg(D.bg); await chapterCard(D.icon + ' ' + D.n, '和' + HEROES[id].n + '的约会');
  const D2 = LOVE2 && LOVE2.dates && LOVE2.dates[k]; let gg;
  if (D2 && D2.by && D2.by[st]) { gg = Math.min(2, Math.round((await playBeats(id, D2.by[st])).g / 4)); }
  else {
    for (const [ex, t] of D.intro[st]) await vnShow(id, ex, t);
    await vnShow(id, D.ask[st][0], D.ask[st][1]);
    const O = shuf(D.opts), o = await vnChoice(O.map(x => ({ t: x.t }))), C = O.find(x => x.t === o.t);
    for (const [ex, t] of C.r[st]) await vnShow(id, ex, t); gg = C.g;
  }
  if (s >= 2) { const M = ((D2 && D2.moment) || D.moment)[String(Math.min(4, s))]; if (M && M[st]) { sfx('heart'); for (const [ex, t] of M[st]) await vnShow(id, ex, t); } }
  vnClose();
  const gain = 50 + gg * 20 + (k === dateWish(id) ? 20 : 0);
  toast('🌙 约会结束　好感 +' + gain); await loveGain(id, gain); save(); render();
}

/* ---------- 角色扮演 roleplay: duo (her + you) or group (2–3 heroines + you) ---------- */
function rpAll() { const L2 = (LOVE2 && LOVE2.rp) || {}; return LOVE_DATA.rp.map(r => L2[r.id] || r).concat(LP.rp.map(r => Object.assign({ ai: 1 }, r))); }
function rpSheet(id, pickId) {
  const s = loveStage(id), wait = (S.rpT || 0) - now(), others = Object.keys(S.heroes).filter(x => x !== id && HEROES[x]);
  const R = rpAll(), sel = pickId && R.find(r => r.id === pickId);
  if (sel && sel.n > 1) {
    const chosen = (rpSheet.sel = (rpSheet.sel || []).filter(x => others.includes(x)).slice(0, sel.n - 1));
    sheet(H('🎭 ' + esc(sel.title), '') + '<p class="small">' + esc(sel.intro.replace(/^旁白：/, '')) + '</p><p class="small dim">你演「' + esc(sel.you) + '」，' + HEROES[id].n + '演「' + esc(sel.roles[0]) + '」。再选 ' + (sel.n - 1) + ' 位伙伴：' + sel.roles.slice(1).map(esc).join('、') + '</p>' +
      '<div class="lvpick">' + others.map(x => '<button class="btn sm' + (chosen.includes(x) ? ' pri' : '') + '" data-p="' + x + '">' + HEROES[x].n + ' <small>' + STAGE_N[loveStage(x)] + '</small></button>').join('') + '</div>' +
      '<div class="opts"><button class="btn ' + (chosen.length === sel.n - 1 ? 'ok' : 'no') + '" id="rpGo">开演</button><button class="btn" id="rpBack">换个剧本</button></div>');
    $$('.sheet [data-p]').forEach(b => b.onclick = () => { const x = b.dataset.p, c = rpSheet.sel; if (c.includes(x)) c.splice(c.indexOf(x), 1); else { c.push(x); if (c.length > sel.n - 1) c.shift(); } sfx('tap'); rpSheet(id, pickId); });
    $('#rpBack').onclick = () => rpSheet(id);
    $('#rpGo').onclick = () => { if (chosen.length !== sel.n - 1) return toast('还差 ' + (sel.n - 1 - chosen.length) + ' 位伙伴'); closeSheet(); loveRP(sel, [id].concat(chosen)); };
    return;
  }
  const row = r => { const lock = s < (r.min || 2) ? '「' + STAGE_N[r.min || 2] + '」解锁' : r.n > 1 && others.length < r.n - 1 ? '需要 ' + r.n + ' 位伙伴' : '';
    return '<button class="li lvrp" data-r="' + r.id + '"' + (lock || wait > 0 ? ' disabled' : '') + '><div class="grow"><b>' + (r.ai ? '✨ ' : '') + esc(r.title) + '</b><div class="small dim">' + (r.n > 1 ? r.n + ' 位伙伴 · ' : '双人 · ') + '你演' + esc(r.you) + '，她演' + esc(r.roles[0]) + '</div></div><span class="small ' + (lock ? 'dim' : 'gold') + '">' + (lock || (r.n > 1 ? '多人' : '双人')) + '</span></button>'; };
  sheet(H('和' + HEROES[id].n + '玩角色扮演', '🎭') + '<p class="small dim">' + (wait > 0 ? '大家还在回味上一场戏，' + fmtDur(wait / 1000) + '后再开演。' : '换个身份玩一晚。戏里的选择也会让她们心动。') + '</p>' +
    '<div class="small gold" style="margin:6px 0 2px">双人戏</div><div class="opts">' + R.filter(r => r.n === 1).map(row).join('') + '</div>' +
    '<div class="small gold" style="margin:10px 0 2px">多人戏（可以叫上其他伙伴）</div><div class="opts">' + R.filter(r => r.n > 1).map(row).join('') + '</div>');
  $$('.sheet [data-r]').forEach(b => b.onclick = () => { const r = R.find(x => x.id === b.dataset.r); sfx('tap'); if (r.n > 1) rpSheet(id, r.id); else { closeSheet(); loveRP(r, [id]); } });
}
async function loveRP(r, ids) {
  if (now() < (S.rpT || 0)) return toast('上一场戏刚散，' + fmtDur((S.rpT - now()) / 1000) + '后再演');
  S.rpT = now() + LCD.rp * 1000;
  const g = ids.map(() => 0), nm = i => HEROES[ids[i]].n + '·' + r.roles[i];
  const lines = (b, i) => b.lines || (b.by && b.by[lstyle(ids[i])]) || [];
  vnOpen(); vnBg(r.bg || 'hall'); await chapterCard('🎭 ' + r.title, '你演' + r.you);
  await vnShow(null, '', r.intro.replace(/^旁白：/, ''));
  for (const b of r.beats) {
    if (b.nar) { await vnShow(null, '', b.nar); continue; }
    if (b.ch) {
      const O = shuf(b.ch), o = await vnChoice(O.map(x => ({ t: x.t }))), C = O.find(x => x.t === o.t), w = Math.min(ids.length - 1, C.who || 0);
      g[w] += C.g; for (const [ex, t] of (C.r || (C.by && C.by[lstyle(ids[w])]) || [])) await vnShow(ids[w], ex, t, nm(w));
    } else { const w = Math.min(ids.length - 1, b.who || 0); for (const [ex, t] of lines(b, w)) await vnShow(ids[w], ex, t, nm(w)); }
  }
  vnClose(); S.rpN = (S.rpN || 0) + 1;
  const gains = ids.map((x, i) => (i === 0 ? 40 : 30) + g[i] * 10);
  toast('🎭 落幕！' + ids.map((x, i) => HEROES[x].n + ' +' + gains[i]).join('　'));
  for (let i = 0; i < ids.length; i++) await loveGain(ids[i], gains[i]);
  save(); render();
}

/* ---------- 心事录 heart diary: her backstory chapters + replay of route scenes ---------- */
function diarySheet(id) {
  const H0 = LH(id), s = loveStage(id), h = S.heroes[id];
  if (!H0) return toast('她还没准备好说心事');
  sheet(H(HEROES[id].n + '的心事录', '📖') + '<div class="lvstages">' + STAGE_N.map((n, i) => '<span class="' + (i <= s ? 'on' : '') + '" style="--c:' + STAGE_C[i] + '">' + n + '</span>').join('<i>›</i>') + '</div>' +
    H0.story.map((t, i) => '<div class="card lvch' + (i < s ? '' : ' lock') + '"><b>第 ' + (i + 1) + ' 章</b> <span class="small dim">' + STAGE_N[i + 1] + '解锁</span>' + (i < s ? '<p class="small">' + esc(t) + '</p>' + (H0.route[i] ? '<button class="btn sm" data-rr="' + i + '">▶ 重温「' + esc(H0.route[i].title) + '」' + (h.rch && h.rch[i + 1] ? '<small>你说：' + esc(h.rch[i + 1]) + '</small>' : '') + '</button>' : '') : '<p class="small dim">……关系再近一点，她才会告诉你。</p>') + '</div>').join(''));
  $$('.sheet [data-rr]').forEach(b => b.onclick = async () => { closeSheet(); await loveRoute(id, H0.route[+b.dataset.rr], true); diarySheet(id); });
}

/* ---------- AI packs: every few hours, write more flirt lines / daily lines for one heroine, and now and then a new roleplay script ---------- */
const LOVE_BAN = /胸|乳|腰肢|大腿|臀|嘴唇|红唇|床上|上床|裸|脱下|脱掉|身材|酥|喘息|舔|性感|肌肤|一起睡|过夜/;
const CUTE_BAN = /吻|亲一下|亲你|调情|暧昧/;
const lvOk = (id, t) => t && !LOVE_BAN.test(t) && !(CUTE.has(id) && CUTE_BAN.test(t));
Object.assign(AI_SCHEMA, {
  lovepack: { type: 'object', properties: {
    flirt: { type: 'array', items: { type: 'object', properties: { a: LINE, o: { type: 'array', items: { type: 'object', properties: { t: { type: 'string' }, g: { type: 'integer', enum: [0, 1, 2] }, r: { type: 'array', items: LINE } }, required: ['t', 'g', 'r'] } } }, required: ['a', 'o'] } },
    daily: { type: 'array', items: LINE } }, required: ['flirt', 'daily'] },
  rp: { type: 'object', properties: { title: { type: 'string' }, you: { type: 'string' }, roles: { type: 'array', items: { type: 'string' } }, intro: { type: 'string' },
    beats: { type: 'array', items: { type: 'object', properties: { who: { type: 'integer' }, lines: { type: 'array', items: LINE }, ch: { type: 'array', items: { type: 'object', properties: { t: { type: 'string' }, g: { type: 'integer', enum: [0, 1, 2] }, who: { type: 'integer' }, r: { type: 'array', items: LINE } }, required: ['t', 'g', 'who', 'r'] } } } } } },
    required: ['title', 'you', 'roles', 'intro', 'beats'] }
});
const STAGE_D = ['刚认识，客气又好奇', '熟络的朋友，会开玩笑', '暧昧期，心照不宣、会试探着撩对方', '明显心动，会吃醋、想独占他的时间', '已经是恋人，撒娇亲昵', '许下誓约，谈论一起的未来'];
async function lovePackReq(id) {
  const s = loveStage(id), J = await aiCall('为' + HEROES[id].n + '写新的恋爱互动语料。\n人物：' + heroCard(id) + '\n现在她和总管的关系：「' + STAGE_N[s] + '」——' + STAGE_D[s] + '。' +
    '\n格式：{"flirt":[{"a":{"ex":"w","t":"她先开口撩总管的一句"},"o":[{"t":"总管的回应","g":2,"r":[{"ex":"y","t":"她的反应"}]}]}],"daily":[{"ex":"h","t":"见面时她随口说的一句"}]}' +
    '\nflirt 正好 4 条，每条 o 正好 3 个选项，g 分别是 2（最打动她）、1、0（不解风情但不难听），顺序打乱；daily 4 句。话题要新鲜，别重复她以前说过的。', 2200, 'lovepack');
  if (!J || !Array.isArray(J.flirt)) return 0;
  const P = LP.h[id] = LP.h[id] || { flirt: [], daily: [] }; let n = 0;
  for (const f of J.flirt.slice(0, 4)) {
    const a = aiLines([f.a])[0], o = (f.o || []).slice(0, 3).map(x => ({ t: aiTx(x.t).slice(0, 24), g: [0, 1, 2].includes(x.g) ? x.g : 1, r: aiLines(x.r).slice(0, 3) })).filter(x => x.t && x.r.length);
    if (!a || o.length < 2 || ![a[1]].concat(...o.map(x => [x.t].concat(x.r.map(y => y[1])))).every(t => lvOk(id, t))) continue;
    P.flirt.push({ s, a, o, ai: 1 }); n++;
  }
  for (const [ex, t] of aiLines(J.daily).slice(0, 4)) if (lvOk(id, t)) { P.daily.push({ s, ex, t }); n++; }
  P.flirt = P.flirt.slice(-40); P.daily = P.daily.slice(-40); lpSave(); return n;
}
async function loveRpReq() {
  const ids = Object.keys(S.heroes).filter(x => HEROES[x]); if (!ids.length) return 0;
  const n = ids.length >= 3 && Math.random() < 0.5 ? (ids.length >= 4 && Math.random() < 0.5 ? 3 : 2) : 1;
  const topic = pick(['宫廷', '海岛度假（服装最多到泳装）', '侦探推理', '武侠客栈', '魔法师塔', '星空下的旅行', '妖市庙会', '雪山小屋', '幽灵古堡', '海盗船', '花店与常客', '王国舞会', '沙漠商队', '天界使节来访']);
  const J = await aiCall('设计一个「换个身份玩一晚」的角色扮演小剧本，题材：' + topic + '。总管和 ' + n + ' 位伙伴参演（伙伴下标 0..' + (n - 1) + '，剧本对所有伙伴通用，不写具体人名）。' +
    (n > 1 ? '多人戏要有争风吃醋、互相拆台的乐趣。' : '双人戏要甜、要有来有回的调情。') + '所有人都是成年人，不写校园。' +
    '\n格式：{"title":"8字内","you":"总管演的角色","roles":["伙伴0的角色"],"intro":"一句旁白","beats":[{"who":0,"lines":[{"ex":"w","t":"戏词"}]},{"ch":[{"t":"总管的戏词","g":2,"who":0,"r":[{"ex":"y","t":"反应"}]}]}]}' +
    '\nbeats 6 到 8 拍，其中 2 拍是 ch（每个正好 3 个选项，g 为 2/1/0，顺序打乱），最后一拍是大家笑场出戏回到现实。每拍 lines 1 到 2 句。', 3000, 'rp');
  if (!J || !Array.isArray(J.beats) || !Array.isArray(J.roles) || J.roles.length < n) return 0;
  const beats = J.beats.slice(0, 10).map(b => Array.isArray(b.ch) && b.ch.length ? { ch: b.ch.slice(0, 3).map(c => ({ t: aiTx(c.t).slice(0, 24), g: [0, 1, 2].includes(c.g) ? c.g : 1, who: Math.max(0, Math.min(n - 1, c.who | 0)), r: aiLines(c.r).slice(0, 3) })).filter(c => c.t && c.r.length) } : { who: Math.max(0, Math.min(n - 1, b.who | 0)), lines: aiLines(b.lines).slice(0, 3) })
    .filter(b => b.ch ? b.ch.length >= 2 : b.lines.length);
  const txt = [J.title, J.you, J.intro].concat(J.roles, ...beats.map(b => b.ch ? b.ch.map(c => [c.t].concat(c.r.map(x => x[1]))).flat() : b.lines.map(x => x[1])));
  if (beats.filter(b => b.ch).length < 2 || !txt.every(t => lvOk('', aiTx(t))) || /学生|校园|学姐|学弟|老师/.test(txt.join(''))) return 0;
  LP.rp.push({ id: 'ai' + now().toString(36), title: aiTx(J.title).slice(0, 12), you: aiTx(J.you).slice(0, 12), roles: J.roles.slice(0, n).map(x => aiTx(x).slice(0, 12)), intro: aiTx(J.intro), n, min: 2, bg: pick(['hall', 'night', 'alley', 'pawn']), beats });
  LP.rp = LP.rp.slice(-12); lpSave(); return 1;
}
let loveBusy = 0;
async function loveRefresh(force) {
  if (loveBusy || !S || !aiReady() || now() < aiFailT) return;
  const ids = Object.keys(S.heroes).filter(x => HEROES[x]); if (!ids.length) return;
  if (!force && now() - (LP.t || 0) < 4 * 3600e3) return;
  loveBusy = 1;
  try {
    const id = ids.sort((a, b) => ((LP.h[a] && LP.h[a].t) || 0) - ((LP.h[b] && LP.h[b].t) || 0))[0];
    const n = await lovePackReq(id); if (LP.h[id]) LP.h[id].t = now();
    let r = 0; if (force || now() - (LP.rt || 0) > 12 * 3600e3) { r = await loveRpReq(); if (r) LP.rt = now(); }
    LP.t = now(); lpSave();
    if (n || r) toast('✨ 新的恋爱语料到了' + (n ? '：' + HEROES[id].n + ' +' + n + ' 句' : '') + (r ? '，新剧本 1 个' : ''));
    return n + r;
  } finally { loveBusy = 0; }
}
setInterval(() => { if (S && !VN && document.visibilityState === 'visible') loveRefresh(); }, 60e3);

/* ---------- sheet pieces ---------- */
function loveBlock(id, chatOk) {
  const h = S.heroes[id], s = loveStage(id), b = h.bond || 0, fw = (h.fl || 0) - now(), dw = (h.dt || 0) - now(), rw = (S.rpT || 0) - now();
  const cd = w => w > 0 ? '<small>' + fmtDur(w / 1000) + '</small>' : '';
  return '<div class="lvbox"><div class="lvhd"><span class="lvtag" style="--c:' + STAGE_C[s] + '">' + STAGE_N[s] + '</span><span class="gold">' + '♥'.repeat(b) + '</span><span class="dim">' + '♡'.repeat(Math.max(0, 10 - b)) + '</span>' +
    '<span class="small dim" style="margin-left:auto">' + (b >= 10 ? '誓约已成' : '好感 ' + (h.aff || 0) + '/100') + '</span></div><div class="bar lvbar"><i style="width:' + (b >= 10 ? 100 : (h.aff || 0)) + '%"></i></div>' +
    '<div class="lvacts"><button class="btn' + (chatOk ? '' : ' no') + '" id="hChat">💬<b>聊天</b>' + cd((h.chat || 0) - now()) + '</button>' +
    '<button class="btn' + (fw > 0 ? ' no' : '') + '" data-lv="flirt">💕<b>' + (CUTE.has(id) ? '逗她' : '调情') + '</b>' + cd(fw) + '</button>' +
    '<button class="btn' + (dw > 0 ? ' no' : '') + '" data-lv="date">🌙<b>约会</b>' + cd(dw) + '</button>' +
    '<button class="btn' + (s < 2 || rw > 0 ? ' no' : '') + '" data-lv="rp">🎭<b>扮演</b>' + (s < 2 ? '<small>暧昧解锁</small>' : cd(rw)) + '</button>' +
    '<button class="btn" data-lv="diary">📖<b>心事</b><small>' + Math.min(5, s) + '/5</small></button></div></div>';
}
function lvBubble(id) { const d = loveDaily(id); return d ? '<div class="lvbub">' + esc(d.t) + '</div>' : ''; }
