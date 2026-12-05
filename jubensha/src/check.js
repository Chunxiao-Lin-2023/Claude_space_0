/* 剧本数据检查：引用的线索/证词/角色/话题都要存在，原文都要在 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const D = __dirname;
const TEXT = {}; for (const f of fs.readdirSync(path.join(D, 'text'))) if (f.endsWith('.txt')) TEXT[f.slice(0, -4)] = fs.readFileSync(path.join(D, 'text', f), 'utf8');
const ctx = { SCRIPTS: {}, TEXT, SC_ORDER: [] }; vm.createContext(ctx);
for (const f of fs.readdirSync(D).filter(f => /^0[5-9]_.*\.js$/.test(f)).sort()) vm.runInContext(fs.readFileSync(path.join(D, f), 'utf8'), ctx, { filename: f });
for (const f of fs.readdirSync(D).filter(f => /^1\d[a-z]?_.*\.js$/.test(f)).sort()) vm.runInContext(fs.readFileSync(path.join(D, f), 'utf8'), ctx, { filename: f });
const errs = []; let n = 0;
/* 警告（不让构建失败）：容易做错、但不一定是错的地方。按剧本分组打印 */
const warns = {};
const warn = (sid, m) => (warns[sid] = warns[sid] || []).push(m);
/* 假的条件参数：has(ids) 由 pubF 决定、brk 由 brkF 决定 */
const fakeP = (o) => Object.assign({ has: () => true, any: () => true, round: 2, brk: () => false, human: () => false, cut: () => false, who: null, asked: () => 1, last: () => undefined, D: { frame: true, rebut: true }, said: () => false, busted: () => false, confessed: () => false, told: () => false }, o);
/* show[r][id] 编译后可能带 list（数组写法），逐条看 */
const showList = e => !e || Array.isArray(e) ? [] : (e.list || [e]);
const contraSay = (c, who) => (c.sayBy && (c.sayBy[who] || c.sayBy._)) || c.say;
/* facts.t 的时刻有没有在证词原文里说出来（21:10 / 21：10 / 9 点 10 / 九点十分 / 九点半 / 九点一刻……） */
const CN = '零一二三四五六七八九十';
const cnNum = n => n <= 10 ? CN[n] : n < 20 ? '十' + (n % 10 ? CN[n % 10] : '') : CN[Math.floor(n / 10)] + '十' + (n % 10 ? CN[n % 10] : '');
function timeSaid(t, text) {
  const m = String(t).match(/(\d\d):(\d\d)$/); if (!m) return true;
  const h = +m[1], mm = +m[2], T = String(text).replace(/\s+/g, '');
  for (const H of new Set([h, h % 12 || 12, h === 0 ? 24 : h])) {
    for (const x of [String(H), String(H).padStart(2, '0'), cnNum(H)].concat(H === 2 ? ['两'] : [])) {
      if (T.includes(x + ':' + m[2]) || T.includes(x + '：' + m[2])) return true;
      if (mm === 0 && new RegExp(x + '点(?![零一二三四五六七八九十\\d])').test(T)) return true;
      if (mm === 30 && T.includes(x + '点半')) return true;
      if ((mm === 15 && T.includes(x + '点一刻')) || (mm === 45 && T.includes(x + '点三刻'))) return true;
      for (const y of [String(mm), m[2], cnNum(mm)].concat(mm < 10 ? ['零' + cnNum(mm)] : [])) if (T.includes(x + '点' + y)) return true;
    }
  }
  return false;
}
/* 无辜者回避句里的行踪/否认说法（“一直在”“没去过”“没看见”“不认识”……）：回避句会在各种场合反复出现，夹带的事实一旦不实就是无辜者说谎 */
const DENY_RE = /一直在|一直待|一直呆|没去过|没去|没出门|没出去|没离开|没回过|没进过|没碰过|没看见|没看到|没见过|没听见|没听到|什么都没|不认识|在家|(?<![想要])回家|(?<![想要])回房|在房里|睡了|睡着/;
const tryW = (f, P) => { try { return !f || !!f(P); } catch (e) { return false; } };
function warnScript(sid, sc) {
  const sus = sc.suspects, K = sc.killer;
  /* ① 闲话/回避/自我介绍/最终陈述里出现 secrets 词（这些句子不经过 secrets 的公开条件，会提前说漏） */
  const words = [].concat(...(sc.secrets || []).map(S => S.words || [])).filter(w => w && String(w).length >= 2);
  const scan = (txt, where) => { const t = String(txt || ''); const w = words.find(x => t.includes(x)); if (w) warn(sid, `${where} 里出现秘密词「${w}」：${t.slice(0, 40)}`); };
  for (const r of sus) {
    ((sc.idle || {})[r] || []).forEach(x => scan(x, `idle.${r}`)); ((sc.dodge || {})[r] || []).forEach(x => scan(x, `dodge.${r}`));
    scan(sc.roles[r].intro, `roles.${r}.intro`); ((sc.intros || {})[r] || []).forEach(e => scan(e.say, `intros.${r}`));
    ((sc.finals || {})[r] || []).forEach(e => { if (r !== K) scan(e.say, `finals.${r}`); });
  }
  /* ② facts.t 格式：HH:MM（两位小时），或“前缀 + HH:MM”（如“次日 01:20”“25日 23:10”） */
  for (const f in sc.facts) { const t = sc.facts[f].t; if (t == null) continue;
    if (/^\d:\d\d$/.test(t)) warn(sid, `facts.${f}.t = '${t}'：小时建议补零（'0${t}'），统一写 HH:MM`);
    else if (!/^(\S{1,4}\s?)?\d\d:\d\d$/.test(t)) warn(sid, `facts.${f}.t = '${t}'：不是 HH:MM 格式`); }
  /* ③ 只能靠某话题破防才拿得到、但没有任何出示/关联打开那个话题的证词 */
  const opened = new Set();
  for (const r in sc.show) for (const id in sc.show[r]) showList(sc.show[r][id]).forEach(e => (e.brk || []).forEach(t => opened.add(r + ':' + t)));
  for (const L of sc.links || []) for (const r in L.brk || {}) L.brk[r].forEach(t => opened.add(r + ':' + t));
  const otherSrc = new Set();
  for (const r in sc.show) for (const id in sc.show[r]) showList(sc.show[r][id]).forEach(e => (e.reveal || []).forEach(x => otherSrc.add(x)));
  for (const L of sc.links || []) (L.reveal || []).forEach(x => otherSrc.add(x));
  for (const it of sc.talk) (it.reveal || []).forEach(x => otherSrc.add(x));
  for (const r of sus) for (const t in sc.ans[r] || {}) for (const e of sc.ans[r][t]) {
    if (!(e.reveal || []).length || !e.when) continue;
    if (tryW(e.when, fakeP({ who: r }))) { (e.reveal || []).forEach(x => otherSrc.add(x)); continue; } /* 不破防也拿得到 */
    const tops = Object.keys(sc.ans[r]).filter(t2 => tryW(e.when, fakeP({ who: r, brk: (a, b) => a === r && b === t2 })));
    if (!tops.length) continue;
    for (const x of e.reveal) if (!otherSrc.has(x) && !tops.some(t2 => opened.has(r + ':' + t2)) && !sus.some(o => (sc.ans[o] && Object.values(sc.ans[o]).some(l => l.some(y => y !== e && (y.reveal || []).includes(x)))))) warn(sid, `证词 ${x} 只能靠 ${r} 在「${tops.join('/')}」破防才拿到，但没有任何 show/links 打开这个话题`);
  }
  /* ④ 凶手的谎话说不出口：排在它前面的条目在第一轮（只公开了现场线索和档案）就成立 */
  const pub1 = new Set(Object.keys(sc.clues).filter(c => sc.clues[c].r === 1 || sc.clues[c].r === 0));
  const P1 = fakeP({ who: K, round: 1, has: (...ids) => ids.every(i => pub1.has(i)), any: (...ids) => ids.some(i => pub1.has(i)), asked: () => 0, D: { frame: false, rebut: false } });
  for (const t in sc.ans[K] || {}) { const L = sc.ans[K][t];
    L.forEach((e, li) => { if (e.kind !== 'lie' || li === 0) return;
      const pre = L.slice(0, li).find(x => tryW(x.when, P1)); if (!pre) return;
      const dead = (e.reveal || []).filter(x => sc.contra.some(c => c.who === K && (c.a === x || c.b === x)));
      warn(sid, `凶手 ans.${K}.${t} 的谎话「${String(e.say).slice(0, 16)}…」第一次被问就说不出口：前面的「${String(pre.say).slice(0, 16)}…」${pre.when ? '的条件第一轮就成立' : '没有条件'}` + (dead.length ? `（${dead.join('、')} 相关的 contra 变成死的）` : '')); }); }
  /* ⑤ talk 引用了在它的 when 下可能还没公开的线索（出示的线索、台词里提到的线索标题） */
  const titles = Object.keys(sc.clues).filter(c => String(sc.clues[c].title || '').length >= 4);
  for (const it of sc.talk) {
    const without = id => fakeP({ who: [].concat(it.who)[0], has: (...ids) => !ids.includes(id), any: (...ids) => ids.some(i => i !== id) });
    if (it.show && typeof it.show.id === 'string' && !it.self && tryW(it.when, without(it.show.id))) warn(sid, `talk ${it.id} 出示 ${it.show.id}，但 when 不要求它已公开（AI 不会出示未公开的线索，这句会一直跳过）`);
    if (typeof it.say === 'string') for (const c of titles) if (it.say.includes(sc.clues[c].title) && sc.clues[c].r !== 1 && tryW(it.when, without(c))) warn(sid, `talk ${it.id} 的台词提到「${sc.clues[c].title}」，但 when 不要求 ${c} 已公开`);
  }
  /* ⑥ facts.t 的时刻没在证词原文里说过（时间线板上会出现一个谁也没说过的时间） */
  for (const f in sc.facts) { const x = sc.facts[f]; if (x.t != null && /\d\d:\d\d$/.test(x.t) && !timeSaid(x.t, x.text)) warn(sid, `facts.${f}.t = '${x.t}'，但证词原文里没说这个时刻：${String(x.text).slice(0, 30)}`); }
  /* ⑦ 无辜者的 dodge / 手写 idle / 不带 reveal 的 evade 里有行踪或否认的说法（给出可疑句，作者自查是否属实）。核实属实、又确实是回避的 evade 写 checked: 1（“想回家”“要回房”这种愿望句不算） */
  const seenD = new Set();
  const deny = (r, where, txt) => { const t = String(txt || ''), m = t.match(DENY_RE); if (!m || seenD.has(r + t)) return; seenD.add(r + t); warn(sid, `${where} 有“${m[0]}”，回避句不该带事实，自查是否属实：${t.slice(0, 36)}`); };
  for (const r of sus) { if (r === K) continue;
    ((sc.dodge || {})[r] || []).forEach(x => deny(r, `dodge.${r}`, x));
    if (!sc.idleSet || sc.idleSet[r]) ((sc.idle || {})[r] || []).forEach(x => deny(r, `idle.${r}`, x));
    for (const t in sc.ans[r] || {}) for (const e of sc.ans[r][t]) if (e.kind === 'evade' && !e.soft && !e.checked && !(e.reveal || []).length) deny(r, `ans.${r}.${t}（evade）`, e.say); }
  /* ⑧ 完全没有途径公开的证词/推论（不在任何 ans/show/talk/links/deck/contra 的 reveal 里）、拿不到的线索 */
  const src = new Set();
  for (const r in sc.ans) for (const t in sc.ans[r]) sc.ans[r][t].forEach(e => (e.reveal || []).forEach(x => src.add(x)));
  for (const r in sc.show) for (const id in sc.show[r]) showList(sc.show[r][id]).forEach(e => (e.reveal || []).forEach(x => src.add(x)));
  for (const it of sc.talk) (it.reveal || []).forEach(x => src.add(x));
  for (const L of sc.links || []) (L.reveal || []).forEach(x => src.add(x));
  for (const r in sc.deck || {}) for (const t in sc.deck[r]) (sc.deck[r][t] || []).forEach(e => (e.reveal || []).forEach(x => src.add(x)));
  for (const r in sc.finals || {}) (sc.finals[r] || []).forEach(e => (e.reveal || []).forEach(x => src.add(x)));
  for (const f in sc.facts) if (!src.has(f)) warn(sid, `证词/推论 ${f} 没有任何途径公开（不在任何 ans/show/talk/links/deck 的 reveal 里）`);
  for (const c in sc.clues) { const x = sc.clues[c];
    if (![0, 1, 2].includes(x.r) || (x.r === 2 && !x.owner && !x.scene) || (x.r === 0 && !x.holder && sc.pair)) warn(sid, `线索 ${c} 拿不到：r=${x.r}${x.r === 2 ? '，既没有 owner 也不是 scene' : x.r === 0 ? '，没有 holder' : ''}`); }
  /* ⑨ show 的 when 要求某话题已破防，自己又 brk 同一个话题（破防前这条永远不成立，破防后 brk 也没用） */
  for (const r in sc.show) for (const id in sc.show[r]) if (id !== '_') for (const e of showList(sc.show[r][id])) for (const t of e.brk || []) {
    if (e.when && tryW(e.when, fakeP({ who: r, brk: () => true })) && !tryW(e.when, fakeP({ who: r, brk: (a, b) => !(a === r && b === t) }))) warn(sid, `show.${r}.${id} 的 when 要求 ${r} 的「${t}」已破防，自己又 brk 同一个话题（破防前永远不成立）`); }
  /* ⑩ contra.say 里出现说话人自己的名字（by 里的人会用第三人称说自己）。可以写成按人的 { <r>: '…', _: '…' } */
  const nmz = r => [sc.roles[r].name].concat(sc.roles[r].alias || []).filter(x => x && String(x).length >= 2);
  /* 引号里的原话（复述被抓的人说过的话，如“往里一看，刺客不见了”）不算他自称 */
  sc.contra.forEach((c, i) => (c.by || []).forEach(r => { const t = String(contraSay(c, r) || '').replace(/“[^”]*”|「[^」]*」/g, ''), n = sc.roles[r] && nmz(r).find(x => t.includes(x)); if (n) warn(sid, `contra[${i}]（${c.a}+${c.b}）由 ${r} 说，台词里却有他自己的名字「${n}」：${t.slice(0, 30)}`); }));
}
for (const sid in ctx.SCRIPTS) {
  const sc = ctx.SCRIPTS[sid], ids = new Set([...Object.keys(sc.clues), ...Object.keys(sc.facts)]), roles = new Set(Object.keys(sc.roles));
  const tops = new Set(sc.topics.map(t => t.id).concat(sc.suspects.map(r => 'about_' + r)));
  const need = (id, where) => { n++; if (!ids.has(id)) errs.push(`${sid}: ${where} 引用了不存在的 ${id}`); };
  for (const k of ['bg', 'truth']) if (!TEXT[sc[k]]) errs.push(`${sid}: 缺原文 ${sc[k]}`);
  for (const r of sc.suspects) { if (!roles.has(r)) errs.push(`${sid}: 嫌疑人 ${r} 没有角色`); if (!TEXT[sc.roles[r].book]) errs.push(`${sid}: ${r} 缺人物剧本原文`); if (!sc.ans[r]) errs.push(`${sid}: ${r} 没有回答`); if (!sc.show[r] || !sc.show[r]._) errs.push(`${sid}: ${r} 缺默认反应`); if (!sc.deck[r]) errs.push(`${sid}: ${r} 没有真人发言表`); }
  for (const c in sc.clues) { const x = sc.clues[c]; if (x.owner && !roles.has(x.owner)) errs.push(`${sid}: 线索 ${c} 的主人不存在`); if (x.r === 1 && Object.keys(sc.spots || {}).length && !sc.spots[c]) errs.push(`${sid}: 第一轮线索 ${c} 没有位置`); }
  for (const f in sc.facts) { const w = sc.facts[f].who; if (!roles.has(w) && w !== (sc.victimId || 'zhao') && w !== 'deduce') errs.push(`${sid}: 证词 ${f} 的 who 不对`); }
  for (const id in sc.sus) { need(id, 'sus'); for (const r in sc.sus[id]) if (!sc.suspects.includes(r)) errs.push(`${sid}: sus.${id} 的 ${r} 不是嫌疑人`); }
  for (const c of sc.contra) { need(c.a, 'contra'); need(c.b, 'contra'); }
  for (const r in sc.ans) for (const t in sc.ans[r]) { if (!tops.has(t)) errs.push(`${sid}: ans.${r}.${t} 话题不存在`); for (const a of sc.ans[r][t]) (a.reveal || []).forEach(i => need(i, `ans.${r}.${t}`)); }
  for (const r of sc.suspects) for (const t of tops) if (t !== 'about_' + r && !(sc.ans[r] || {})[t]) errs.push(`${sid}: ${r} 没有话题 ${t} 的回答`);
  for (const r in sc.show) for (const id in sc.show[r]) { if (id === '_') continue; need(id, `show.${r}`); for (const e of showList(sc.show[r][id])) { (e.reveal || []).forEach(i => need(i, `show.${r}.${id}`)); (e.brk || []).forEach(t => { if (!sc.ans[r][t]) errs.push(`${sid}: show.${r}.${id} 打开的话题 ${t} 没有回答`); }); } }
  const tids = new Set();
  for (const it of sc.talk) {
    if (tids.has(it.id)) errs.push(`${sid}: 发言 id 重名 ${it.id}`); tids.add(it.id);
    [].concat(it.who).forEach(w => { if (!roles.has(w)) errs.push(`${sid}: 发言 ${it.id} 的说话人 ${w} 不存在`); });
    (it.reveal || []).forEach(i => need(i, 'talk.' + it.id));
    if (it.ask && (!roles.has(it.ask.to) || !tops.has(it.ask.topic))) errs.push(`${sid}: 发言 ${it.id} 的 ask 不对`);
    if (it.show && typeof it.show.id === 'string') need(it.show.id, 'talk.' + it.id);
    if (!it.say && !it.ask && !it.show) errs.push(`${sid}: 发言 ${it.id} 什么也不做`);
    if (it.cut) need(it.cut, 'talk.cut'); if (it.uncut) need(it.uncut, 'talk.uncut');
    if (it.diff && !['rebut', 'frame'].includes(it.diff)) errs.push(`${sid}: 发言 ${it.id} 的 diff 不对`);
  }
  for (const r in sc.deck) for (const t in sc.deck[r]) { if (t !== '_' && t !== 'rebut' && !tops.has(t)) errs.push(`${sid}: deck.${r}.${t} 话题不存在`); for (const e of sc.deck[r][t]) { (e.reveal || []).forEach(i => need(i, `deck.${r}.${t}`)); if (e.cut) need(e.cut, 'deck.cut'); if (e.kind === 'lie' && r !== sc.killer) errs.push(`${sid}: ${r} 不是凶手却有谎话`); } }
  for (const id in sc.showTopic) { need(id, 'showTopic'); if (!tops.has(sc.showTopic[id])) errs.push(`${sid}: showTopic.${id} 话题不存在`); }
  for (const r in sc.showTopicBy || {}) { if (!sc.suspects.includes(r)) errs.push(`${sid}: showTopic.${r} 不是嫌疑人`); for (const id in sc.showTopicBy[r]) { need(id, `showTopic.${r}`); if (!tops.has(sc.showTopicBy[r][id])) errs.push(`${sid}: showTopic.${r}.${id} 话题不存在`); } }
  for (const c of sc.contra) for (const r in c.sayBy || {}) if (r !== '_' && !roles.has(r)) errs.push(`${sid}: contra.say 按人写的 ${r} 不是角色`);
  for (const L of sc.links || []) { need(L.a, 'links'); need(L.b, 'links'); (L.reveal || []).forEach(i => need(i, 'links.reveal')); for (const r in L.brk || {}) L.brk[r].forEach(t => { if (!sc.ans[r] || !sc.ans[r][t]) errs.push(`${sid}: links 打开的 ${r}.${t} 没有回答`); }); if (!(L.reveal || []).length && !L.brk) errs.push(`${sid}: link ${L.a}+${L.b} 什么也不做`); }
  const lk = new Set(); for (const L of sc.links || []) { const k = [L.a, L.b].sort().join('+'); if (lk.has(k)) errs.push(`${sid}: link 重复 ${k}`); lk.add(k); }
  for (const r of sc.suspects.concat(['det'])) { const it = (sc.intros || {})[r]; if (!it || it.length !== 3) errs.push(`${sid}: ${r} 的自我介绍不是 3 条`); }
  for (const r of sc.suspects) { const f = (sc.finals || {})[r]; if (!f || !f.length) errs.push(`${sid}: ${r} 没有最终陈述`); else f.forEach(e => { if (e.kind === 'lie' && r !== sc.killer) errs.push(`${sid}: ${r} 不是凶手却有谎话（最终陈述）`); }); }
  sc.questions.forEach((q, i) => { if (q.a == null || q.a >= q.opts.length) errs.push(`${sid}: 第 ${i + 1} 题答案不对`); });
  if (sc.questions[0].roles[sc.questions[0].a] !== sc.killer) errs.push(`${sid}: 第一题答案不是凶手`);
  sc.timeline.rows.forEach((r, i) => { if (r.length !== sc.timeline.cols.length + 1) errs.push(`${sid}: 时间线第 ${i + 1} 行列数不对`); });
  /* Claude 相关数据（25_ai.js 用）和平面图 */
  for (const r of sc.suspects) { if (!(sc.voice || {})[r]) errs.push(`${sid}: ${r} 没有 voice（Claude 扮演时的说话风格）`); if (!((sc.dodge || {})[r] || []).length) errs.push(`${sid}: ${r} 没有 dodge（剧本外问题的中性回避句）`); }
  for (const S of sc.secrets || []) { if (!S.words || !S.words.length) errs.push(`${sid}: secrets 有一项没有 words`); (S.ok || []).forEach(i => need(i, 'secrets.ok')); }
  if (!(sc.secrets || []).length) errs.push(`${sid}: 没有 secrets（Claude 不许提前说出的词）`);
  if (Object.prototype.toString.call(sc.confess) !== '[object RegExp]') errs.push(`${sid}: 没有 confess 正则（凶手认罪说法）`);
  for (const t in sc.topicScope || {}) if (!tops.has(t)) errs.push(`${sid}: topicScope.${t} 话题不存在`);
  for (const t of sc.topics) if (!(sc.topicScope || {})[t.id]) errs.push(`${sid}: 话题 ${t.id} 没有 topicScope（自由提问归类用）`);
  for (const t in sc.topicWords || {}) if (!tops.has(t)) errs.push(`${sid}: topicWords.${t} 话题不存在`);
  for (const t of sc.pressTopics || []) if (!tops.has(t)) errs.push(`${sid}: pressTopics 里 ${t} 话题不存在`);
  for (const A of sc.planAreas || []) { if (A.length < 5 || A[0] >= A[2] || A[1] >= A[3]) errs.push(`${sid}: planAreas 坐标不对 ${JSON.stringify(A)}`); if (A[4]) need(A[4], 'planAreas'); else if (!A[5]) errs.push(`${sid}: planAreas 没线索也没提示`); }
  for (const c in sc.clues) if (sc.clues[c].img && !sc.clues[c].img.match(/^[a-z]+$/)) errs.push(`${sid}: 线索 ${c} 的 img 键名不对`);
  if (sc.truthGame && !TEXT[sc.truthGame]) errs.push(`${sid}: truthGame 指向的原文 ${sc.truthGame} 不存在`);
  for (const r in sc.roles) if (sc.roles[r].sex && !['f', 'm'].includes(sc.roles[r].sex)) errs.push(`${sid}: roles.${r}.sex 只能是 'f' 或 'm'`);
  warnScript(sid, sc);
  console.log(`${sc.title}: ${Object.keys(sc.clues).length} 条线索 · ${Object.keys(sc.facts).length} 条证词/推论 · ${sc.talk.length} 条 AI 发言 · ${n} 处引用已检查`);
}
const nw = Object.values(warns).reduce((a, w) => a + w.length, 0);
if (nw) { console.log(`\n警告 ${nw} 条（不影响构建，剧本作者自查）：`); for (const sid in warns) { console.log(`【${(ctx.SCRIPTS[sid] || {}).title || sid}】`); warns[sid].forEach(m => console.log('警告：' + m)); } }
if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
