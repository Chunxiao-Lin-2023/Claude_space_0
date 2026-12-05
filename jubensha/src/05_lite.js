/* 剧本“简写”编译器：新剧本用 defineScript({...}) 写，只写剧情相关的内容，
   引擎需要的其余部分（真人台词库 deck、自我介绍三选一、最终陈述、AI 讨论里的互相提问/出示/推论、
   默认话题、答卷第一题、复盘时间线的列、快捷语、Claude 用的话题说明……）在这里自动生成。
   字段说明见 SCRIPT_GUIDE.md 第 3b 节。《人吃人》是手写的完整格式，不经过这里。 */
/* 句子里有没有“事实”（行踪、否认、时间、知不知道）：缺省回避只用不含事实的句子；check.js 也用它找无辜者回避句里的可疑说法 */
const FACT_RE = /一直在|一直待|一直呆|没去过|没去|没出门|没出去|没离开|没回|没进|没碰|没看见|没看到|没见过|没见着|没听见|没听到|什么都没|不认识|在家|回家|回房|在房里|睡了|睡着|\d{1,2}\s*[:：点]\d*|[一二三四五六七八九十]{1,3}点/;
const KNOW_RE = /不清楚|不知道|不记得|没印象/;
function factyLine(s) { return FACT_RE.test(String(s || '')); }
/* 缺省回避：剧本 dodge 里不含事实、也不说“不知道”的句子；一句都没有就用通用的 */
const EVADE0 = ['这个……我不想多说。', '我没什么好说的。', '……换个问题吧。', '这事我现在不想谈。'];
/* 缺省闲话：中性的环境/情绪句（以前直接拿 dodge 当闲话，dodge 是回答问题的句子，主动说出来像答非所问） */
const IDLE0 = ['……（叹了口气。）', '这一夜真长。', '……（看了看窗外，没说话。）', '（揉了揉眉心。）', '……大家都别急。', '（低头想着什么。）'];
function defineScript(d) {
  const sc = Object.assign({}, d), sus = d.suspects, killer = d.killer, V = d.victim;
  const R = r => sc.roles[r], nm = r => R(r).name, others = r => sus.filter(x => x !== r);
  const inno = sus.filter(r => r !== killer);
  /* 代词（roles.<r>.sex: 'f' → 她）；人名 + 别称（自动挑说话人时排除被点名的人） */
  const pr = r => (R(r) || {}).sex === 'f' ? '她' : '他', names = r => [nm(r)].concat(R(r).alias || []).filter(x => x && x.length >= 2);
  const named = (text, r) => names(r).some(n => String(text || '').includes(n));
  const hs = k => { let h = 7; for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  /* 非命案本（noMurder: true）：默认文案不写“凶手”“案发” */
  const NM = !!d.noMurder, cw = NM ? (d.crimeWord || '真相背后的人') : '凶手', ev = NM ? '事发' : '案发';
  sc.noMurder = NM;
  /* 游戏版复盘（truthGame）、真相页时间线标题（nightTitle）原样带给界面 */
  sc.truthGame = d.truthGame; sc.nightTitle = d.nightTitle;
  sc.victimId = d.victimId || 'victim';
  sc.players = d.players || '1–2 名真人 + AI';
  /* 侦探 */
  sc.roles = Object.assign({}, d.roles);
  sc.roles.det = Object.assign({ name: '侦探', seal: '探', title: d.detTitle || '负责此案的探员', color: '#7a2a2a', detective: true,
    bookText: d.detBook || ('你是负责此案的探员。\n\n' + (d.blurb || '') + '\n\n先看现场，再听每个人怎么说。只有' + cw + '会说谎——其他人也许会隐瞒，但不会编造。') }, d.roles.det || {});
  /* 背景可以直接写在数据里（复盘类素材没有单独的背景文件） */
  if (d.bgText) { TEXT[d.id + '_bg'] = d.bgText; sc.bg = d.id + '_bg'; }
  /* 双人探案：两个侦探位，书是同一份案情简报，各自手里的档案在线索里（r: 0, holder） */
  if (d.pair) {
    sc.pair = true;
    for (const r of d.suspects) if (!sc.roles[r].book) sc.roles[r] = Object.assign({}, sc.roles[r], { book: d.truth });
    sc.roles.det = Object.assign(sc.roles.det, { name: '侦探·甲', seal: '甲' }, (d.dets || {}).det || {});
    sc.roles.det2 = Object.assign({}, sc.roles.det, { name: '侦探·乙', seal: '乙', color: '#2a4a7a' }, (d.dets || {}).det2 || {});
  }
  /* 话题：三个通用的 + 剧本自己的 */
  const T0 = [
    { id: 'where', q: d.whereQ || ev + '那段时间你在哪？做了什么？' },
    { id: 'saw', q: d.sawQ || '那段时间你看到或听到什么了吗？' },
    { id: 'victim', q: d.victimQ || `你和${V}是什么关系？` }
  ];
  sc.topics = T0.concat(d.topics || []);
  const tids = sc.topics.map(t => t.id).concat(sus.map(r => 'about_' + r));
  sc.topicScope = Object.assign({
    where: '他本人' + ev + '前后的行踪：几点去了哪、做了什么、有没有不在场证明',
    saw: '他' + ev + '前后看到或听到的人和事、注意到的可疑动静',
    victim: `他和${V}的关系、对${V}的看法、两人之间的过节`
  }, d.topicScope || {});
  /* 死者的称呼按整词匹配（逐字匹配会让“有”“张”这种常用字把问题误判成“和死者的关系”） */
  const vChars = [V].concat(d.victimAlias || []).join('|');
  /* 话题关键词（25_ai 按键的顺序取第一个匹配的）：剧本写了 saw/where/victim 就和通用的合并（剧本的词在前），位置按剧本里写的顺序；
     没写的：saw（看到/听到，最具体）放最前，剧本自己的话题其次，where（含“那晚/当时”这类很宽的词）和 victim 放最后——
     以前剧本的话题一律排在最前、还会被通用正则覆盖 */
  const TW0 = {
    saw: /看到|看见|听到|听见|注意到|发现|可疑|碰见|遇到/,
    where: /在哪|去哪|去了哪|干什么|干嘛|做什么|做了什么|行踪|几点|那晚|那天|当晚|当时|不在场/,
    victim: new RegExp((vChars ? vChars + '|' : '') + '死者|被害|关系|过节|恩怨')
  }, TWd = d.topicWords || {}, mergeRe = (a, b) => new RegExp(a.source + '|' + b.source);
  sc.topicWords = {};
  if (!TWd.saw) sc.topicWords.saw = TW0.saw;
  for (const k in TWd) sc.topicWords[k] = TW0[k] ? mergeRe(TWd[k], TW0[k]) : TWd[k];
  for (const k of ['where', 'victim']) if (!TWd[k]) sc.topicWords[k] = TW0[k];
  /* 怀疑权重：线索/证词里写的 sus 合并进来 */
  sc.sus = Object.assign({}, d.sus || {});
  for (const id in d.clues) if (d.clues[id].sus) sc.sus[id] = d.clues[id].sus;
  for (const id in d.facts) if (d.facts[id].sus) sc.sus[id] = d.facts[id].sus;
  /* contra.say 可以按说话人写 { <r>: '…', _: '…' }：编译后 say 是缺省那句（旧代码照常用），按人的放 sayBy；引擎用 contraSay(c, 说话人) */
  sc.contra = (d.contra || []).map(c => c.say && typeof c.say === 'object' ? Object.assign({}, c, { sayBy: c.say, say: c.say._ || Object.values(c.say)[0] }) : c);
  /* Claude / 回避 */
  sc.voice = {}; sc.dodge = {}; sc.idle = {}; sc.evade0 = {}; sc.idleSet = {};
  /* 自称（roles.<r>.selfName：老夫、本座……）：默认台词里的“我”换成它 */
  const I = r => (R(r) || {}).selfName || '我', imN = r => R(r).selfName ? R(r).selfName + nm(r) : '我是' + nm(r);
  for (const r of sus) {
    sc.voice[r] = R(r).voice || ''; sc.dodge[r] = R(r).dodge || ['这个我不清楚。', '我没什么好说的。'];
    /* 没写 idle 的人：中性的环境/情绪句，不再拿 dodge 当闲话 */
    if ((d.idle || {})[r]) sc.idleSet[r] = 1;
    sc.idle[r] = (d.idle || {})[r] || [0, 1, 2].map(k => IDLE0[(hs(r) + k * 2) % IDLE0.length]);
    /* 缺省回避（没写的话题、deck 里补的回避、条件都不满足时）：dodge 里不含事实的句子，没有就用通用句，按人和话题轮换 */
    const ok = sc.dodge[r].filter(x => !factyLine(x) && !KNOW_RE.test(x));
    sc.evade0[r] = ok.length ? ok : EVADE0.map(x => x.replace(/我/g, I(r)));
  }
  const ev0 = (r, k) => sc.evade0[r][hs(r + ':' + k) % sc.evade0[r].length];
  /* 默认认罪正则：自称除“我”外也认（老夫、在下、妾身……），和 25_ai.js 的 CONFESS0 一致 */
  const SELF0 = '我|老夫|在下|妾身|本座|本官|老子|俺|咱|奴家|小女子|本小姐|朕|本王|洒家|老身|鄙人|小的';
  /* 单字动作（捅/刺/勒/推……）要跟着“的/了/死/伤/他”才算，免得“我推断”“我刺激”被当成认罪 */
  const V0 = '(杀|害死|毒死|下的手|下的毒|干的|(?:捅|刺|扎|砍|勒|掐|推|烧|淹|毒|砸|闷)(?:的|了|死|伤|下去|进去|他|她))';
  sc.confess = d.confess || new RegExp('(?<!不)是(?:' + SELF0 + ')' + V0 + '|(?<!不是)(?:' + SELF0 + ')' + V0 + '|(?<!不)人是(?:' + SELF0 + ')'); /* “人不是我杀的”不算 */
  /* AI 回答：没写的话题补一句回避。没写 about 的 about_<人> 用不含事实判断的回避（以前是“我和他不算熟”，对熟人就是假话） */
  const ABOUT0 = [
    (n, p) => `${n}……${p}的事你还是问${p}本人吧，我不好说。`,
    (n, p) => `${n}？这个人我不好评价。你直接问${p}吧。`,
    (n, p) => `说到${n}……我没什么好说的。`,
    (n, p) => `${n}的事，我不便多嘴。`
  ];
  /* about['r:o']：字符串或 { say, kind, reveal, when }。kind 缺省 truth（以前凶手的 about 一律标 lie）；
     字符串写法下，凶手的这句和他 ans 里某条 lie 原句相同时才算 lie */
  const killerLies = new Set(Object.values((d.ans || {})[killer] || {}).flat().filter(e => e.kind === 'lie').map(e => e.say));
  const aboutEnt = (r, ab) => typeof ab === 'object' ? Object.assign({ kind: 'truth' }, ab) : { kind: r === killer && killerLies.has(ab) ? 'lie' : 'truth', say: ab };
  sc.ans = {};
  for (const r of sus) {
    sc.ans[r] = Object.assign({}, (d.ans || {})[r] || {});
    for (const t of tids) if (t !== 'about_' + r && !sc.ans[r][t]) {
      const o = t.slice(6), ab = (d.about || {})[r + ':' + o];
      sc.ans[r][t] = t.startsWith('about_') ? [ab ? aboutEnt(r, ab) : { kind: 'evade', soft: 1, say: ABOUT0[hs(r + o) % ABOUT0.length](nm(o), pr(o)).replace(/我/g, I(r)) }]
        : [{ kind: 'evade', say: ev0(r, t) }];
    }
  }
  /* 出示反应：默认回避 */
  /* show[r][id] 可以写数组 [{ when, say, brk, … }, …]：引擎取第一条 when 成立的（showEnt）。
     编译后 sc.show[r][id] 仍是一个对象（第一条），多条时带 list，旧代码读 .brk/.say 照常能用 */
  sc.show = {}; sc.showAuto = {};
  const showList = {};
  for (const r of sus) {
    sc.show[r] = { _: sc.dodge[r] }; showList[r] = {};
    for (const id in (d.show || {})[r] || {}) {
      const v = d.show[r][id]; if (id === '_') { sc.show[r]._ = v; continue; }
      const L = [].concat(v); showList[r][id] = L;
      sc.show[r][id] = L.length === 1 ? L[0] : Object.assign({}, L[0], { list: L });
    }
    if (!((d.show || {})[r] || {})._) sc.showAuto[r] = 1; /* 没写 _ 的：引擎按线索标题回一句回避（showDefault） */
  }
  /* 出示后打开的话题 → 真人被出示时从哪个话题选回答。showTopic 可以按人写：showTopic[r][id]（兼容全局 showTopic[id]）。
     解析顺序：按人手写 > 全局手写 > 他自己这条出示的 brk[0] > 别人这条出示的 brk[0]。引擎用 showTopicOf(sc, r, id) */
  const ST = d.showTopic || {}, isRoleMap = k => sus.includes(k) && ST[k] && typeof ST[k] === 'object';
  sc.showTopic = {}; sc.showTopicBy = {};
  for (const k in ST) if (!isRoleMap(k)) sc.showTopic[k] = ST[k];
  const brk0 = (r, id) => { for (const e of (showList[r] || {})[id] || []) if ((e.brk || []).length) return e.brk[0]; };
  for (const r of sus) for (const id in showList[r]) { const t = brk0(r, id); if (t && !sc.showTopic[id] && !Object.keys(ST).includes(id)) sc.showTopic[id] = t; }
  for (const r of sus) {
    const own = isRoleMap(r) ? ST[r] : {}, m = sc.showTopicBy[r] = {};
    for (const id of new Set(Object.keys(own).concat(Object.keys(showList[r] || {})))) { const t = own[id] || ST[id] || brk0(r, id); if (t && typeof t === 'string') m[id] = t; }
  }
  /* 真人台词库：从 AI 回答里来（真人想说实话随时能说），凶手另加反驳和嫁祸 */
  sc.deck = {};
  /* 支线：说了这句（公开它的 reveal）会让这个人的支线失败 → confess: 2（用空状态试算 sides） */
  const g0 = pub => ({ pub, brk: {}, confess: {}, answers: {}, votes: {}, verdict: null, contraUsed: {}, own: {}, taken: {}, log: [], seats: [] });
  const sideFail = (r, e) => { const f = (d.sides || {})[r]; if (!f || !(e.reveal || []).length) return false; try { return !!f(g0([]), r) && !f(g0(e.reveal.slice()), r); } catch (x) { return false; } };
  const cp = (r, e) => ({ kind: e.kind, say: e.say, reveal: e.reveal, push: e.push, cut: e.cut, uncut: e.uncut, confess: e.confess || (sideFail(r, e) ? 2 : undefined), tip: e.tip || (!e.confess && sideFail(r, e) ? '说了支线就失败' : undefined), when: e.when, fromAns: 1, vol: e.kind === 'evade' ? 0 : 1 });
  for (const r of sus) {
    const dk = sc.deck[r] = {};
    for (const t in sc.ans[r]) { const seen = new Set(); dk[t] = sc.ans[r][t].filter(e => !seen.has(e.say) && seen.add(e.say)).map(e => cp(r, e)); if (!dk[t].some(e => e.kind === 'evade')) dk[t].push({ kind: 'evade', say: ev0(r, t) }); }
    for (const t in (d.deck || {})[r] || {}) dk[t] = (d.deck[r][t] || []).concat(dk[t] || []);
    dk._ = [{ kind: 'evade', say: ev0(r, '_') }].concat(r === killer ? [{ kind: 'lie', say: '这跟' + I(r) + '可没关系。' }] : []);
  }
  /* rebut[]：{ cut, say, push, tip, when, counter, counterBy, counterWhen } */
  if (d.rebut) sc.deck[killer].rebut = d.rebut.map(x => ({ kind: 'lie', vol: 1, tip: x.tip || '反驳推论', when: P => P.has(x.cut) && (!x.when || x.when(P)), cut: x.cut, push: x.push, say: x.say }));
  /* 嫁祸句放进 frame.topic（缺省 saw）：排在手写 deck 和 ans 来的说法后面、回避前面（以前总插到第一个，真人一打开就先看到它） */
  if (d.frame) { const ft = d.frame.topic || 'saw', L = sc.deck[killer][ft] = sc.deck[killer][ft] || [], fe = Object.assign({ kind: 'lie', vol: 1, tip: '嫁祸' }, d.frame);
    const k = L.findIndex(e => e.kind === 'evade'); L.splice(k < 0 ? L.length : k, 0, fe); }
  /* 误导对象：剧本里这个人 frame/push 指向的人 → 没有就看和他相关的线索/证词的 sus 里指向谁最多 → 再没有就不生成误导 */
  const misTarget = r => {
    const pushes = [];
    if (r === killer && d.frame && d.frame.push) pushes.push(...Object.keys(d.frame.push));
    if (r === killer) (d.rebut || []).forEach(x => pushes.push(...Object.keys(x.push || {})));
    (d.talk || []).forEach(t => { if ([].concat(t.who || [])[0] === r) pushes.push(...Object.keys(t.push || {})); });
    for (const t in (d.deck || {})[r] || {}) (d.deck[r][t] || []).forEach(e => pushes.push(...Object.keys(e.push || {})));
    const p = pushes.find(x => x !== r && sus.includes(x)); if (p) return p;
    const w = {}, mine = id => (d.clues[id] && d.clues[id].owner === r) || (d.facts[id] && (d.facts[id].who === r || String(d.facts[id].text).startsWith(nm(r) + '：')));
    for (const id in sc.sus) if (mine(id)) for (const x in sc.sus[id]) if (x !== r && sc.sus[id][x] > 0) w[x] = (w[x] || 0) + sc.sus[id][x];
    const best = Object.keys(w).sort((a, b) => w[b] - w[a])[0]; return best || null;
  };
  /* 自我介绍三选一 */
  sc.intros = {};
  for (const r of sus.concat('det')) {
    const ro = sc.roles[r], tgt = r === 'det' ? null : misTarget(r);
    if (r === 'det' && d.pair) {
      /* 两位侦探各自一组：甲是主办（下判断），乙是搭档（记录、追问细节） */
      sc.intros.det = (d.intros || {}).det || [
        { style: 'low', label: '温和', say: '这个案子由我们两个负责。大家别紧张，我们只想把那天发生的事一件一件弄清楚。' },
        { style: 'strong', label: '威严', say: '这个案子我们接了。谁说了假话，我们两个一对就知道。' },
        { style: 'mislead', label: '试探', say: '来之前我已经看过一部分材料了。你们当中有人，知道的比说出来的多。' }];
      sc.intros.det2 = (d.intros || {}).det2 || [
        { style: 'low', label: '温和', say: '我是搭档，负责记录和核对。大家想起什么细节，随时跟我说。' },
        { style: 'strong', label: '较真', say: '我会把每个人的话一条条记下来、对时间。前后对不上的，我会当面问。' },
        { style: 'mislead', label: '试探', say: '我手上也有一份材料，和刚才那份不太一样。谁的话和它对不上，我心里有数。' }];
      continue;
    }
    sc.intros[r] = (d.intros || {})[r] || [
      { style: 'low', label: r === 'det' ? '温和' : '低调', say: ro.intro || (r === 'det' ? '我是负责这个案子的探员。大家别紧张，我只想把事情弄清楚。' : `${imN(r)}。问什么${I(r)}答什么。`) },
      { style: 'strong', label: r === 'det' ? '威严' : '强势', say: ro.introStrong || (r === 'det' ? '这个案子由我接手。谁撒谎，我一定把他揪出来。' : `${imN(r)}。话${I(r)}放在这儿：谁想往${I(r)}身上泼脏水，${I(r)}奉陪到底。`) },
      r === 'det' || ro.introMislead || tgt
        ? { style: 'mislead', label: r === 'det' ? '试探' : '带点误导', say: ro.introMislead || (r === 'det' ? '我来之前已经听说了一些事。你们当中有人，知道的比他说的多得多。' : `${imN(r)}。${I(r)}就提醒一句：${nm(tgt)}那段时间，好像不太对劲。`), push: !ro.introMislead && tgt ? { [tgt]: 0.5 } : undefined }
        : { style: 'low', label: '沉稳', say: `${imN(r)}。${I(r)}知道的都会说，大家一起把事情弄清楚。` }
    ];
  }
  /* 最终陈述（真人嫌疑人投票前说一句） */
  /* 凶手的“我还是那句话：X 嫌疑最大”只在当前难度有嫁祸、而且嫁祸那句已经说过时出现（deckFor 过滤 final 的 when） */
  const FD = d.finalsDefault || {};
  const frameSaid = P => !!(P.D && P.D.frame) && P.said(P.who, d.frame.say);
  sc.finals = {};
  for (const r of sus) sc.finals[r] = (d.finals || {})[r] || (r === killer
    ? (FD.killer || [{ kind: 'lie', say: NM ? `这事和${I(r)}没关系。大家好好想想，到底谁的话前后对不上。` : `${I(r)}没做过。大家好好想想，到底谁的话前后对不上。` }]).concat(d.frame && d.frame.push && d.frame.say ? [{ kind: 'lie', say: `${I(r)}还是那句话：${nm(Object.keys(d.frame.push)[0])}的嫌疑最大。`, push: d.frame.push, when: frameSaid }] : [])
    : (FD.inno || [{ kind: 'truth', say: NM ? `${I(r)}说的都是实话。证据会说话。` : `${I(r)}说的都是实话。凶手就在剩下的人里——证据会说话。` }, { kind: 'evade', say: `该说的${I(r)}都说了，大家自己判断吧。` }]));
  /* 指出关联 */
  sc.links = (d.links || []).map(l => ({ a: l.a, b: l.b, reveal: l.reveal, brk: l.brk }));
  /* AI 讨论：手写的 + 自动生成（第一轮互相问行踪/所见/和死者的关系；第二轮出示关键证据、说出推论、凶手反驳、无辜者回击、嫁祸） */
  /* 立场 roles.<r>.protects：自动生成的互问/出示/回击里，护着 t 的人排到最后，并标 prot: t——引擎在他还护着（本人 where 没破防、没认罪）时跳过他 */
  const protOf = r => (R(r) || {}).protects || [];
  const talk = [], asker = (t, k) => { const o = others(t), rot = o.slice(k % o.length).concat(o.slice(0, k % o.length)); return rot.filter(r => !protOf(r).includes(t)).concat(rot.filter(r => protOf(r).includes(t))); };
  let k = 0;
  const open = (d.talk || []).filter(t => (t.r || 1) === 1), open2 = (d.talk || []).filter(t => t.r === 2);
  const asks1 = [];
  /* 第一轮互问：已经破防（where）或认罪的人不再问 */
  for (const tp of ['where', 'victim', 'saw']) sus.forEach((t, i) => asks1.push({ id: 'a1_' + tp + '_' + t, r: 1, when: P => !P.brk(t, 'where') && !P.confessed(t), who: asker(t, i + k++), prot: t, ask: { to: t, topic: tp } }));
  for (let i = 0; i < Math.max(open.length, asks1.length); i++) { if (open[i]) talk.push(Object.assign({ r: 1 }, open[i])); if (asks1[i]) talk.push(asks1[i]); }
  /* 第二轮：手写的 + 自动推论 L*（按推论依赖排序）→ 凶手反驳 R* / 无辜者回击 / 嫁祸 F → 出示破防 S_* → 追问 a2_* */
  /* 推论台词的说话人：先 l.by、再其他无辜者；排除凶手和推论文本/台词里点了名的人（不然会用第三人称说自己、亲口指认自己护着的人）；都排除完就不说，留给玩家 */
  const Ls = [];
  (d.links || []).forEach((l, i) => { if (!l.reveal || !l.reveal.length || l.say === false) return; const rv = l.reveal;
    const say = l.say || sc.facts[rv[0]].text.replace(/^推论：/, ''), txt = say + rv.map(x => (sc.facts[x] || {}).text || '').join(' ');
    const who = [...new Set([].concat(l.by || []).concat(inno))].filter(r => r !== killer && !named(txt, r)); if (!who.length) return;
    Ls.push({ id: 'L' + i, r: l.r || 2, when: P => P.has(l.a, l.b) && !P.has(...rv), who, say, reveal: rv, la: [l.a, l.b] }); });
  /* 排序：手写的第二轮台词里 reveal 推论的，排在它所需推论（得出它的 links 里用到的推论、它 when 里要求的推论）的 L* 之后——
     以前手写台词一律排在 L* 前面，最终指认会先于中间推论说出来。其余保持书写顺序（稳定拓扑排序） */
  const isD = x => /^d_/.test(x) || ((sc.facts[x] || {}).who === 'deduce');
  const fP = has => ({ has: (...ids) => ids.every(has), any: (...ids) => ids.some(has), round: 2, brk: () => false, human: () => false, cut: () => false, who: null, asked: () => 1, last: () => undefined, D: { frame: true, rebut: true, aiDeduce: true }, said: () => false, told: () => false, busted: () => false, confessed: () => false });
  const tw = (f, P) => { try { return !!f(P); } catch (e) { return false; } };
  const r2 = open2.concat(Ls), prod = {};
  r2.forEach(it => (it.reveal || []).forEach(x => (prod[x] = prod[x] || []).push(it)));
  const needOf = it => {
    const own = new Set(it.reveal || []), n = new Set();
    if (it.la) it.la.forEach(x => n.add(x));
    else if ((it.reveal || []).some(isD)) {
      for (const x of it.reveal) if (isD(x)) for (const l of d.links || []) if ((l.reveal || []).includes(x)) [l.a, l.b].forEach(y => { if (isD(y)) n.add(y); });
      if (typeof it.when === 'function') { const base = id => !own.has(id); if (tw(it.when, fP(base))) for (const x in prod) if (!own.has(x) && isD(x) && !tw(it.when, fP(id => base(id) && id !== x))) n.add(x); }
    }
    return [...n].filter(x => prod[x] && !own.has(x));
  };
  const needs = new Map(r2.map(it => [it, needOf(it)])), done = new Set();
  while (done.size < r2.length) {
    const it = r2.find(x => !done.has(x) && needs.get(x).every(id => prod[id].some(p => done.has(p)))) || r2.find(x => !done.has(x));
    done.add(it); talk.push(it);
  }
  Ls.forEach(it => delete it.la);
  /* 反驳/回击/嫁祸排在出示 S_* 前面：人多的本 S_* 有十几条，困难难度预算小，以前轮不到嫁祸 */
  (d.rebut || []).forEach((x, i) => {
    talk.push({ id: 'R' + i, r: 2, diff: 'rebut', when: P => P.has(x.cut) && !P.cut(x.cut) && (!x.when || x.when(P)), who: killer, cut: x.cut, push: x.push, say: x.say });
    /* 回击的默认说话人：无辜者里排除台词点了名的人；护着凶手的人排到最后（还护着时引擎跳过） */
    const cw0 = inno.filter(r => !named(x.counter, r));
    if (x.counter) talk.push({ id: 'R' + i + 'c', r: 2, diff: 'rebut', when: P => P.cut(x.cut) && (!x.counterWhen || x.counterWhen(P)), who: x.counterBy || cw0.filter(r => !protOf(r).includes(killer)).concat(cw0.filter(r => protOf(r).includes(killer))), prot: x.counterBy ? undefined : killer, uncut: x.cut, say: x.counter });
  });
  if (d.frame) talk.push({ id: 'F', r: 2, diff: 'frame', when: d.frame.when, who: killer, reveal: d.frame.reveal, push: d.frame.push, say: d.frame.say });
  /* 出示破防 S_*：show 可以是数组，取当时第一条 when 成立的；它有 brk、他那个话题还没破防、也还没把那个话题的实话说完（真人如实说过的也算）才出示 */
  for (const r of sus) for (const id in showList[r]) { const L = showList[r][id], eb = L.find(e => (e.brk || []).length); if (!eb) continue;
    const sel = P => L.find(e => !e.when || tw(e.when, P));
    talk.push({ id: 'S_' + r + '_' + id, r: 2, when: P => { if (!P.has(id)) return false; const e = sel(P); return !!(e && (e.brk || []).length && !P.brk(r, e.brk[0]) && !P.told(r, e.brk[0])); },
      who: eb.by || others(r).filter(x => x !== killer).concat(r === killer ? [] : [killer]), prot: r, show: { to: r, id } }); }
  /* 第二轮再追问一遍还没开口的人 */
  /* 只追问：第一轮根本没被问过 where 的人，或 where 现在能给出一条还没说过的回答（不是回避）的人。如实回答完的、已破防/认罪的不再问 */
  const moreWhere = (P, t) => { if (P.brk(t, 'where') || P.confessed(t)) return false; if (!P.asked(t, 'where')) return true; if (P.human(t)) return false;
    const e = (sc.ans[t].where || []).find(x => !x.when || x.when(P)); return !!e && e.kind !== 'evade' && e.say !== P.last(t, 'where'); };
  sus.forEach((t, i) => talk.push({ id: 'a2_' + t, r: 2, when: P => moreWhere(P, t), who: asker(t, i + 1), prot: t, ask: { to: t, topic: 'where' } }));
  sc.talk = talk;
  /* 答卷：第一题固定是指认 */
  sc.questions = [{ q: d.killerQ || `谁是${d.crimeWord || '凶手'}？`, opts: sus.map(nm), a: sus.indexOf(killer), killer: 1, roles: sus.slice() }].concat(d.questions || []);
  sc.sides = d.sides || {};
  /* 支线任务的说明（复盘页显示“支线：……”） */
  for (const r in sc.sides) sc.roles[r] = Object.assign({}, sc.roles[r], { side: (d.sideText || {})[r] || '守住你剧本里不能主动说出的秘密' });
  sc.timeline = { cols: sus.concat(sc.victimId), colName: { [sc.victimId]: V }, rows: d.timeline || [] };
  sc.endings = Object.assign({
    [killer]: { title: '真相大白', text: `${nm(killer)}被指认了。` },
    other: { title: '错判', text: '你们指认了 {name}。真正的' + cw + '松了一口气。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。案子就这样挂了起来。' }
  }, d.endings || {});
  sc.epilogues = d.epilogues || [];
  if (d.hintLast) sc.hintLast = d.hintLast;
  sc.quick = d.quick || ['我怀疑你。', '你刚才说的和证词对不上。', '我同意。', '先别急着下结论。', '你手上还有没公开的线索吧？'].concat(sus.map(r => `我觉得是${nm(r)}。`));
  sc.rules = d.rules || (d.pair ? [
    '两位侦探一起查案，嫌疑人全部由 AI 扮演。只有' + cw + '会说谎；其他人可能隐瞒、回避，但不会编造。',
    '你们手里的档案各有一半：联机时各拿各的，点「告诉搭档」才会公开给对方（和所有人）；单人时两份档案都在你手里。',
    '第一轮看现场、向嫌疑人提问和出示；第二轮两人各有几点行动点搜证，加起来也搜不完，要商量着搜。',
    '把两条能放在一起看的线索或证词「指出关联」，可能得出推论、逼出实话或抓到谎话。标准/困难难度 AI 不会替你们推理、不会替你们喊破矛盾，要你们自己指出。',
    '没有投票：最后两人各自答卷——指认' + cw + '，再回答几道复原题（手法、时间、动机……），按答对的题数评级。'
  ] : [
    '只有' + cw + '会说谎；其他人可能隐瞒、回避，但不会编造。', '第一轮看现场线索、互相询问；第二轮每人用行动点搜查别人和现场，搜到的线索可以公开或留着。', '把两条能放在一起看的线索“指出关联”，可能得出推论、逼出实话或抓到谎话。', '最后投票指认' + cw + '，并回答几道关于真相的题。']);
  sc.secrets = d.secrets || [];
  sc.spots = d.spots || {};
  SCRIPTS[d.id] = sc;
  return sc;
}
