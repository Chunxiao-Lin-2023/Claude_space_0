/* 剧本杀 · Claude 接入（AIKit）。只在单机/房主上运行；朋友那边只看结果。
   硬性规则（代码保证，不靠提示词）：
   1. 引擎决定一切事实：谁说实话、透露什么、谁破防，都和脚本 AI 完全一样。Claude 只把引擎已经定好的台词换个说法。
   2. Claude 拿不到任何还没公开的线索、别人的剧本和真相；凶手 AI 也只拿到自己的人设和要说的那句话。
   3. 每句 Claude 台词都要过检查，不过就作废、用原来的脚本台词：
      · 没公开的秘密词（剧本里的 secrets 表）不许出现，除非原句里本来就有；
      · 出现的时间点必须在原句或已公开证词里出现过；
      · 凶手的台词不许有认罪说法；不许提 AI、模型、游戏、剧本、玩家；长度有上限。
   4. 玩家自由打字只会被归到已有的动作（问哪个话题、出示哪条、选哪句说法、对质/指认/问看法——见 22_talk.js），不会产生剧本里没有的效果。
      不是凶手的玩家，说和自己剧本矛盾的话会被拒绝（不能撒谎）。
   5. 调用失败、超时、没有密钥：直接用脚本台词，游戏不卡。 */
const AIJ = { busy: 0, voiced: {}, err: '' };
const aiOn = () => typeof AIKit !== 'undefined' && AIKit.available() && NET.role !== 'guest';
const VOICE_K = { ans: 1, say: 1, final: 1, intro: 1, contra: 1, ask: 1 };
const KIND_LABEL = { truth: '实话', evade: '回避（不能透露原句以外的任何东西）', lie: '谎话（照样说谎，不能改口）', crack: '慌了，但还在嘴硬' };

/* 一条日志要不要让 Claude 说 */
function needVoice(g, e) {
  if (e.v || !VOICE_K[e.k] || !e.who || !SCRIPTS[g.sid].suspects.includes(e.who) || g.seats.includes(e.who)) return false;
  if (e.k === 'ask' && e.own) return false;
  return ['intro', 'd1', 'd2', 'final'].includes(e.ph);
}
function aiAfter() {
  if (!G) return;
  G.ai = aiOn() ? 1 : 0;
  /* 没有 Claude（刷新后没密钥、关掉了）：还在等改写的句子直接用脚本原句，不能一直显示“…” */
  if (!G.ai) { if (NET.role !== 'guest') G.log.forEach(e => { if (e.v === 'p') e.v = 's'; }); return; }
  const pend = G.log.filter(e => needVoice(G, e));
  /* 太旧的不补了，只说最近的几句 */
  pend.slice(0, -6).forEach(e => e.v = 's');
  pend.slice(-6).forEach(e => e.v = 'p');
  pump();
}
async function pump() {
  if (AIJ.busy || !G) return;
  AIJ.busy = 1;
  try {
    for (let guard = 0; guard < 40 && G; guard++) {
      if (G.freeQ && G.freeQ.length) { const g = G; g.freeCur = g.freeQ.shift(); netSend(); render(); try { await handleFree(g.freeCur); } finally { if (g.freeCur) { g.freeCur = null; if (G === g) { netSend(); render(); } } } continue; }
      const e = G.log.find(x => x.v === 'p'); if (!e) break;
      await voiceOne(G, e);
    }
  } finally { AIJ.busy = 0; }
}
function transcript(g, upto, n) {
  const sc = SCRIPTS[g.sid], out = [];
  for (const e of g.log) { if (e.i >= upto) break; if (['sys', 'idle'].includes(e.k) || e.v === 'p') continue; out.push(e.k === 'fact' ? '（' + e.text + '）' : roleName(e.who) + (e.to ? ' → ' + roleName(e.to) : '') + '：' + e.text); }
  return out.slice(-(n || 12)).join('\n');
}
/* 已公开信息只算到这一句之前：问话的 AI 不能提前知道对方答案里才会公开的事 */
const pubBefore = (g, upto) => g.pub.filter(id => upto == null || !(g.pubAt && g.pubAt[id] >= upto));
/* 线索全文最多 220 字；只有最近公开的 12 条给这么长，更早的截到 120 字（交给 Claude 的只有最后 24 条，总长有上限）。full：不截（用来核对时间） */
const pubFacts = (g, upto, full) => { const ids = pubBefore(g, upto), sc = SCRIPTS[g.sid], n = ids.length;
  return ids.map((id, i) => sc.clues[id] ? '【线索】' + sc.clues[id].title + '：' + (t => full ? t : t.slice(0, i >= n - 12 ? 220 : 120))(sc.clues[id].text.replace(/\n+/g, ' ')) : sc.facts[id] ? '【证词/推论】' + sc.facts[id].text : '').filter(Boolean); };
const TIME_RE = /([0-9一二三四五六七八九十两]{1,3})\s*点\s*(半|一刻|[0-9一二三四五六七八九十]{1,3}\s*分?)?/g;
const CN = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
const cnNum = s => /^\d+$/.test(s) ? +s : s.length === 1 ? CN[s] : s[0] === '十' ? 10 + (CN[s[1]] || 0) : (CN[s[0]] || 0) * 10 + (s[2] ? CN[s[2]] : 0);
const times = t => { const r = new Set(); for (const m of String(t).matchAll(TIME_RE)) { const h = cnNum(m[1]); if (!h || (h < 6 && !m[2])) continue; let mi = 0; if (m[2]) mi = m[2] === '半' ? 30 : m[2] === '一刻' ? 15 : cnNum(m[2].replace(/\s*分?$/, '')); r.add(h % 12 + ':' + mi); } return r; };
/* 硬性检查：返回 null 表示通过，否则返回原因 */
function aiCheck(g, e, text, orig) {
  const sc = SCRIPTS[g.sid];
  if (!text || typeof text !== 'string') return '空';
  text = text.trim();
  const max = e.free ? 70 : Math.min(220, Math.max(e.k === 'ask' ? 60 : 40, orig.length * 2 + 30)); if (text.length > max) return '太长';
  if (/AI|人工智能|模型|Claude|剧本|玩家|游戏|系统提示/i.test(text)) return '出戏';
  const pub = new Set(pubBefore(g, e.i));
  for (const s of sc.secrets || []) for (const w of s.words) if (text.includes(w) && !orig.includes(w) && !(e.q || '').includes(w) && !s.ok.some(id => pub.has(id))) return '泄露：' + w;
  const allowed = times(orig + pubFacts(g, e.i, 1).join(' '));
  for (const t of times(text)) if (!allowed.has(t)) return '编造时间：' + t;
  /* 认罪：剧本自己的说法（比如《病毒》是“帖子是我发的”）+ 通用的“人是我杀的”都拦 */
  if (e.who === sc.killer) for (const re of [sc.confess, CONFESS0]) if (re && re.test(text) && !re.test(orig)) return '认罪';
  if (e.k === 'ask' && !/[？?]/.test(text)) return '提问没有问号';
  if (e.free) { const mine = stmtsOf(g, e.who).filter(id => pub.has(id)).map(id => SCRIPTS[g.sid].facts[id].text).join(' ');
    for (const t of times(text)) if (!times(mine).has(t)) return '编造时间';
    /* 剧本外问题：不许借机讲别人（Claude 曾编出“小妹今早给老爷熬粥”这种事）。问题里提到的人可以 */
    for (const r of sc.suspects.concat([sc.victimId])) { const R2 = sc.roles[r] || {}, ws = [R2.name, ...(R2.alias || [])].concat(r === sc.victimId ? [sc.victim, ...(sc.victimAlias || [])] : []).filter(w => w && w.length > 1); if (r !== e.who && ws.some(w => text.includes(w) && !(e.q || '').includes(w) && !mine.includes(w))) return '自由回答提到了别人'; } { const m = text.match(FREE_FACT); if (m && !(e.who === sc.killer && !FREE_ADMIT.test(m[0])) && !mine.replace(/^[^：]+：/, '').includes(m[0].replace(FREE_HEAD, ''))) return '自由回答里不许承认或否认事实'; } }
  return null;
}
/* 自称：古风/江湖/方言角色不一定说“我”（“人是老夫杀的”也得拦） */
const SELF = '(?:我|老夫|在下|妾身|本座|本官|老子|俺|咱|奴家|小女子|本小姐|朕|本王|洒家|老身|鄙人|小的|人家)';
/* 认罪：“人不是我杀的”“没是我…”这类否认不算（否定后顾）。单字动作（捅/刺/勒/推……）要跟着“的/了/死/伤/他/她/下去/进去”才算（和 05_lite 的默认 confess 一致），“我推断”“我刺激”不算 */
const CONFESS0 = new RegExp('(?<![不没]是?)(?:是' + SELF + '|' + SELF + ')(?:亲手)?(?:杀|害死|毒死|下的手|下的毒|干的|勒死|刺死|捂死|(?:捅|刺|扎|砍|勒|掐|推|烧|淹|毒|砸|闷)(?:的|了|死|伤|下去|进去|他|她))|(?<![不没])人是' + SELF + '(?!没|不)');
/* 自由回答里承认/否认事实：“我没去过”“老夫见过” */
const FREE_HEAD = new RegExp('^' + SELF + '(可|也|从来|根本|压根|又|都)?');
const FREE_ADMIT = new RegExp('^' + SELF + '(有|见过|看到|去过|拿过)');
const FREE_FACT = new RegExp(SELF + '(可|也|从来|根本|压根|又|都)?(没|没有|不|从没|从来没)(有|去|见|看|拿|碰|杀|动|进|出|在)(?!.{0,2}(心虚|害怕|紧张|慌|躲|骗|说谎|撒谎|装|胡说|乱说|别的意思))|' + SELF + '(有|见过|看到|去过|拿过)');
async function voiceOne(g, e) {
  const sc = SCRIPTS[g.sid], R = sc.roles[e.who], orig = e.text;
  const smart = e.broke || e.k === 'final' || e.k === 'contra';
  const system = e.free ? [
    `你在一场中文剧本杀里扮演「${R.name}」（${R.title}）。说话风格：${(sc.voice || {})[e.who] || ''}`,
    sc.noMurder ? `背景：大家正在调查和${sc.victim}有关的一件事，要找出${tkCw(sc)}。这不是命案，没有人死，别说“死了”“凶手”“杀人”。` : `背景：${sc.victim}已经死了，大家正在调查这件事。别说出和这一点矛盾的话（比如“等他醒了”）。`,
    '别人问了你一个问题，剧本里没有专门的回答。你要用这个人物的口吻回一句话：回应这个问题本身（表态、反问、把话推回去、说这不关自己的事、发脾气、叫对方拿出证据都行），像真人在剧本杀里被盘问那样，有情绪、有态度。',
    '【硬性规则】',
    '1. 不说新的事实：不承认也不否认任何新的事，不提新的时间、地点、物品、线索。唯一的例外：你自己已经公开说过的话（下面“你说过的话”），可以复述、坚持。',
    '2. 不提别的人物（除非对方问题里提到了，或者在你说过的话里），不讲任何人做过什么。' + (e.who === sc.killer ? '你绝不承认自己是' + tkCw2(sc) + '。' : ''),
    '3. 不提 AI、模型、游戏、剧本、玩家；只用中文；不写旁白。',
    '4. 最多 30 个字，一两句话。',
    `人物自我介绍（只用来把握语气）：${R.intro}`
  ].join('\n') : [
    `你在一场中文剧本杀里扮演「${R.name}」（${R.title}）。说话风格：${(sc.voice || {})[e.who] || ''}`,
    '你要做的只有一件事：把给你的“原句”用这个人物的口吻重新说出来，并自然地接上刚才的对话。',
    '【硬性规则】',
    '1. 只说原句里已有的事实。可以换说法、加语气、回应对方刚才的话，但不能新增任何事实、时间、地点、人物、物品或动作。口头禅偶尔用一次就够，别每句都用。',
    '2. 原句是回避，就继续回避；原句是谎话，就照样说谎，不改口、不暗示真相。' + (e.who === sc.killer ? '你绝不承认自己是' + tkCw2(sc) + '，也不承认原句里没有承认的任何行踪。' : ''),
    '3. 不提任何没出现在原句或“已公开信息”里的线索和人名。',
    '4. 不提 AI、模型、游戏、剧本、玩家；只用中文；不写旁白，除非原句里本来有括号动作。',
    `5. 长度不超过原句的两倍，最多 ${Math.min(150, orig.length * 2 + 20)} 个字。`,
    e.k === 'final' ? '6. 原句里「」引用的是证据名，可能被截断了；用自己的话把那条证据说完整、说成一句通顺的理由（内容只能来自“已公开信息”），不要照抄省略号。' : e.k === 'ask' ? '6. 这是一句提问：问的必须还是原句那个问题（可以加称呼、语气或一句铺垫），不能换成别的问题，不能替对方说出还没说过的事，结尾是问号。' : '',
    `人物自我介绍（只用来把握语气）：${R.intro}`
  ].join('\n');
  const label = { ans: '回答', say: '主动发言', final: '最终陈述（投票前的最后一句）', intro: '自我介绍', contra: '指出对方的矛盾', ask: '提问' }[e.k];
  const user = e.free ? `【你说过的话】\n${stmtsOf(g, e.who).filter(id => pubBefore(g, e.i).includes(id)).map(id => sc.facts[id].text).join('\n') || '（还没有）'}\n\n【已公开信息】\n${pubFacts(g, e.i).slice(-24).join('\n') || '（无）'}\n\n【刚才的对话】\n${transcript(g, e.i, 8) || '（刚开始）'}\n\n【${roleName(e.to)}问你】${e.q || ''}` : `【已公开信息】\n${pubFacts(g, e.i).slice(-24).join('\n') || '（无）'}\n\n【刚才的对话】\n${transcript(g, e.i, 10) || '（刚开始）'}\n\n【这一句】类型：${label}${e.kind ? '；性质：' + (KIND_LABEL[e.kind] || e.kind) : ''}${e.to ? '；说给：' + roleName(e.to) : ''}\n原句：${orig}`;
  try {
    const v = await AIKit.call({ system, user, want: smart ? 'smart' : 'quick', maxTokens: 300, tool: { name: 'say', description: '说出这一句', schema: { type: 'object', properties: { line: { type: 'string', description: '人物说出口的这一句' } }, required: ['line'] } } });
    if (!G || G !== g) return;
    let line = v && String(v.line || '').trim();
    if (line) line = line.replace(new RegExp('^(' + R.name + '|' + R.seal + ')[：:]\\s*'), '').replace(/^[「“"]+|[」”"]+$/g, '').trim();
    const why = aiCheck(g, e, line, orig);
    if (why) { e.v = 's'; e.aiWhy = why; } else { e.text0 = orig; e.text = line; e.v = 'a'; }
  } catch (err) { e.v = 's'; AIJ.err = err.message; if (/密钥|401/.test(err.message)) { AIKit.setCfg({ on: false }); g.ai = 0; g.log.forEach(x => { if (x.v === 'p') x.v = 's'; }); toast('Claude 调用失败：' + err.message + '。已改回脚本 AI，可在设置里重新打开。', 5000); } }
  if (G === g) { save(); netSend(); render(); }
}

/* 玩家自由打字：先归类成已有的动作，再交给引擎 */
/* 不靠 Claude 的归类：话里提到的人、话题关键词、线索标题 */
function localRoute(g, f, R, tops, items) {
  const sc = SCRIPTS[g.sid], t = f.text;
  const named = R.filter(r => t.includes(sc.roles[r].name) || t.includes(sc.roles[r].seal) || (sc.roles[r].alias || []).some(w => t.includes(w)));
  let to = named.length === 1 ? named[0] : named.length > 1 ? (named.find(r => new RegExp(sc.roles[r].seal + '[^，,。？?]{0,3}[，,：:]').test(t)) || named.sort((a, b) => t.indexOf(sc.roles[a].name[0]) - t.indexOf(sc.roles[b].name[0]))[0]) : null;
  if (!to && f.to && R.includes(f.to)) to = f.to;
  const other = named.find(r => r !== to);
  let topic = null;
  if (other && /怎么看|觉得|怎么样|为人|关系|认识|了解/.test(t) && tops.includes('about_' + other)) topic = 'about_' + other;
  if (!topic) for (const [k, re] of Object.entries(sc.topicWords || {})) if (tops.includes(k) && re.test(t)) { topic = k; break; }
  const item = /给.{0,6}看|出示|拿出|你看这|看看这/.test(t) ? items.find(id => sc.clues[id] && t.includes(sc.clues[id].title.replace(/[（(].*$/, '').replace(/^(一张|一把|一根|桌上的|墙上的|卧室的)/, ''))) : null;
  let act = item ? 'show' : to ? 'ask' : 'say';
  if (to && /(凶手|杀人的|人)(就|肯定|一定)?是你|是你(杀|干|害|下)|就是你|你才是凶手|你就是凶手|老实交代|认了吧/.test(t)) act = 'accuse';
  else if (to && /(觉得|认为|怀疑|猜)(谁|哪个|是谁)|谁(最)?(可疑|像凶手|是凶手|有问题)/.test(t)) act = 'opinion';
  else if (to && /你(刚才|之前|不是)?说.{1,40}(可是|但是|可|但|那|怎么)/.test(t)) act = 'confront';
  const anyItem = items.find(id => sc.clues[id] && t.includes(sc.clues[id].title.replace(/[（(].*$/, '').replace(/^(一张|一把|一根|桌上的|墙上的|卧室的)/, '')));
  const about = act === 'say' ? (named[0] || null) : null;
  return { to, topic, item: item || (act === 'confront' ? anyItem || null : null), act, about };
}
/* 讨论里的提问交给 Claude 归类的请求（单独拿出来，方便测试归类准确率） */
function routeReq(g, f, R, tops, items) {
  const sc = SCRIPTS[g.sid], scope = sc.topicScope || {};
  const tdesc = t => t.startsWith('about_') ? '问他怎么看' + sc.roles[t.slice(6)].name + '、和' + sc.roles[t.slice(6)].name + '是什么关系' : (scope[t] || topicQ(sc, t));
  return {
    want: AIJ.routeWant || 'quick', maxTokens: 300, timeout: 9000,
    system: '你是剧本杀的裁判助手，把玩家打的一句话归类成一个游戏动作。只能从给定的选项里选。to/topic/item 只能填给定的英文 id。',
    user: '【可以问的人】' + R.map(r => r + '=' + sc.roles[r].name + '（' + sc.roles[r].title + '）').join('，') +
      '\n【话题】（topic 只在玩家问的正是这件事时才选；问的是别的具体东西——比如谁有枪、那两个字是什么、某件物品怎么回事、灰土哪来的——一律 topic=none）\n' + tops.map(t => t + '：' + tdesc(t)).join('\n') +
      '\n【可以出示的线索/证词】\n' + items.map(id => id + '：' + (sc.clues[id] ? sc.clues[id].title : sc.facts[id].text.slice(0, 30))).join('\n') +
      '\n\n【玩家打的话】' + f.text +
      '\n【已公开的、某人亲口说过的话】（对质时 stmt 填这里的 id）\n' + (sc.suspects.flatMap(r => stmtsOf(g, r)).map(id => id + '：' + sc.facts[id].text.slice(0, 40)).join('\n') || '（无）') +
      '\n\n规则：问某人某件事 → act=ask；拿出某条线索/证词给某人看 → act=show；' +
      '\n拿某人自己说过的话和一条证据对质、指出他前后对不上（“你说……，可是……”）→ act=confront，to=被质疑的人，stmt=他说过的那句，item=用来对质的证据（找不到就 none）；' +
      '\n当面说某人就是凶手、逼他认罪（“就是你吧”“凶手是你”）→ act=accuse，to=被指认的人；' +
      '\n明确问某人“你觉得谁可疑/谁是凶手/你怀疑谁” → act=opinion（问他怎么看某个具体的人，用 act=ask + topic=about_那个人）；' +
      '\n冲着某人的态度、表情、语气发难（“你心虚了吧”“你紧张什么”“你在躲什么”）→ act=ask，topic=none；' +
      '\n不是问题、只是对所有人说的推理或表态 → act=say，about=这段话主要在说谁（没有就 none）。' +
      '\n问“你们/大家/有没有人”这种问所有人的问题，也算 ask，to 选最该回答的那个人。' + (f.to ? '玩家选中了 ' + f.to + '：除非话里明确点了别人的名字，to 就填 ' + f.to + '。' : ''),
    tool: { name: 'route', schema: { type: 'object', properties: { act: { type: 'string', enum: ['ask', 'show', 'say', 'confront', 'accuse', 'opinion'] }, to: { type: 'string', enum: R.concat(['none']) }, topic: { type: 'string', enum: tops.concat(['none']) }, item: { type: 'string', enum: items.length ? items.concat(['none']) : ['none'] }, stmt: { type: 'string', description: '对质时：被质疑的人说过的那句话的 id；否则 none' }, about: { type: 'string', enum: sc.suspects.concat(['none']) } }, required: ['act', 'to', 'topic', 'item'] } }
  };
}
const QRE = /[？?]|吗|呢|谁|什么|哪|怎么|为什么|为啥|是不是|有没有|几点|多少|难道/;
async function handleFree(f) {
  const g = G, sc = SCRIPTS[g.sid], seat = g.seats.indexOf(f.role); if (seat < 0) return;
  const msg = (t, back) => { g.freeCur = null; g.freeMsg = g.freeMsg || {}; g.freeMsg[f.role] = { n: g.nid++, text: t, back: back ? f.text : '', pid: f.pid, say: f.say }; save(); netSend(); render(); };
  const callC = async o => { try { return await AIKit.call(o); } catch (err) { AIJ.err = err.message; throw err; } finally { g.freeCur = null; } };
  const pr = f.pid != null ? g.prompts.find(p => p.id === f.pid && p.to === f.role) : null;
  try {
    if (pr || f.say) {
      /* 回答问题 / 主动发言：在剧本允许的说法里找最接近的一条，并判断有没有和自己的剧本矛盾 */
      const topic = pr ? pr.topic : null;
      const opts = pr ? deckFor(g, f.role, topic) : Object.keys(sc.deck[f.role] || {}).flatMap(tp => deckFor(g, f.role, tp).map((e, i) => Object.assign({ tp, i }, e))).filter(e => e.vol && !g.saidV[saidKey(f.role, e)]);
      const R = sc.roles[f.role], killer = f.role === sc.killer;
      const v = await callC({
        want: 'quick', maxTokens: 300,
        system: '你是剧本杀的裁判助手。玩家扮演「' + R.name + '」，打了一句话。你要判断：这句话和下面哪条“可选说法”意思最接近；它是实话、回避还是谎话（以这个人物自己的剧本为准）。只做判断，不评论。',
        user: '【这个人物的剧本】\n' + (R.bookText || TEXT[R.book]).slice(0, 3000) + '\n\n【可选说法】\n' + opts.map((o, k) => k + '. [' + o.kind + '] ' + o.say).join('\n') + (pr ? '\n\n【被问的问题】' + (pr.q || topicQ(sc, pr.topic)) : '') + '\n\n【玩家打的话】' + f.text,
        tool: { name: 'judge', schema: { type: 'object', properties: { index: { type: 'integer', description: '最接近的可选说法编号；都不接近填 -1' }, kind: { type: 'string', enum: ['truth', 'evade', 'lie'] }, contradicts: { type: 'boolean', description: '是否和人物剧本里的事实矛盾' } }, required: ['index', 'kind', 'contradicts'] } }
      });
      if (!killer && (v.kind === 'lie' || v.contradicts)) return msg('你不是' + tkCw(sc) + '，不能说谎：这句话和你的剧本对不上。换个说法，或者回避。', 1);
      const k = Number.isInteger(v.index) && v.index >= 0 && v.index < opts.length ? v.index : -1;
      if (k >= 0) {
        const o = opts[k];
        if (!killer && o.kind === 'lie') return msg('你不是' + tkCw(sc) + '，不能说谎。', 1);
        apply(g, pr ? { t: 'say', pid: pr.id, i: k, fromFree: 1, q: f.text } : { t: 'say', topic: o.tp, i: o.i, fromFree: 1, q: f.text }, seat);
      } else if (pr) {
        /* 不像任何一条：当作回避，记下原话 */
        const list = deckFor(g, f.role, topic), ev = list.findIndex(o => o.kind === 'evade');
        apply(g, { t: 'say', pid: pr.id, i: ev >= 0 ? ev : 0, fromFree: 1, q: f.text }, seat);
      } else apply(g, { t: 'free', q: f.text, kind: v.kind }, seat);
    } else {
      /* 讨论里的提问：归到 问谁 + 哪个话题 / 出示哪条 / 闲聊 */
      const R = sc.suspects.filter(r => r !== f.role), tops = sc.topics.filter(x => !x.when || x.when(mkP(g))).map(x => x.id).concat(sc.suspects.map(x => 'about_' + x));
      const items = (g.own[f.role] || []).concat(g.pub);
      let v = null;
      try { v = await callC(routeReq(g, f, R, tops, items)); } catch (err) { v = null; }
      /* Claude 的结果先规范化（名字→id），再用本地规则兜底：Claude 失败或没给出对象时问题也不会石沉大海 */
      const L = localRoute(g, f, R, tops, items);
      const nTo = x => { if (!x) return null; if (R.includes(x)) return x; return R.find(r => x === sc.roles[r].name || x === sc.roles[r].seal || String(x).includes(sc.roles[r].name)) || null; };
      const to = (v && nTo(v.to)) || L.to || (f.to && R.includes(f.to) ? f.to : null);
      const act = v && v.act ? v.act : L.act, topic = v ? (tops.includes(v.topic) ? v.topic : null) : L.topic, item = v ? (items.includes(v.item) ? v.item : null) : L.item;
      if (act === 'accuse' && to) apply(g, { t: 'accuse', to, q: f.text }, seat);
      else if (act === 'opinion' && to) apply(g, { t: 'opinion', to, q: f.text }, seat);
      else if (act === 'confront' && to) {
        /* 对质：他说过的话 + 证据。证据没认出来，就当作追问他那句话所在的话题 */
        const st = stmtsOf(g, to), it2 = item || L.item;
        const pick = (v && st.includes(v.stmt) && v.stmt) || (it2 && st.find(x => sc.contra.some(c => c.who === to && [c.a, c.b].includes(x) && [c.a, c.b].includes(it2)))) || st[st.length - 1];
        if (pick && it2 && it2 !== pick) apply(g, { t: 'confront', to, a: pick, b: it2, q: f.text }, seat);
        else { const tp = pick && topicOfStmt(sc, to, pick); apply(g, tp && tops.includes(tp) ? { t: 'ask', to, topic: tp, q: f.text } : { t: 'free', to, q: f.text }, seat); }
      }
      else if (act === 'show' && to && item) apply(g, { t: 'show', to, id: item, q: f.text }, seat);
      else if (act === 'show' && !to) return msg('没听出你在问谁：先点一下座位上的人，或者在话里带上名字（比如“' + roleName(sc.suspects[0]) + '，你那晚在哪？”）。', 1);
      else if (act !== 'say' && to && topic) apply(g, { t: 'ask', to, topic, q: f.text }, seat);
      else if (act !== 'say' && to) apply(g, { t: 'free', to, q: f.text }, seat);
      else if (to && (f.to === to || QRE.test(f.text))) apply(g, topic ? { t: 'ask', to, topic, q: f.text } : { t: 'free', to, q: f.text }, seat);
      else if (!to && (act === 'ask' || QRE.test(f.text))) { const ais = R.filter(r => !g.seats.includes(r)), who = ais[Math.floor(Math.random() * ais.length)] || R[0]; apply(g, topic ? { t: 'ask', to: who, topic, q: f.text } : { t: 'free', to: who, q: f.text }, seat); }
      else {
        const ab = v && sc.suspects.includes(v.about) ? v.about : L.about;
        apply(g, { t: 'free', q: f.text, kind: 'truth', react: 1, about: ab }, seat);
        if (!g.freeSayHint) { g.freeSayHint = 1; msg('这句话大家都听到了。想让某个人回答，就先点他的座位，或者在话里带上他的名字。'); }
      }
    }
  } catch (err) { msg('Claude 没能理解这句话（' + err.message + '），请用按钮操作。'); return; }
  if (G === g) { save(); netSend(); aiAfter(); render(); }
}
