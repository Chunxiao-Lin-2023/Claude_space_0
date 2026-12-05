/* ===================== AI dialogue (round 9): chats, pawn stories, night side-stories =====================
   claude.ai build: the artifact's `sample` capability (no key). Web build: the player's own Anthropic key, kept only in
   this browser (localStorage, never in the save or cloud sync). Main-story scenes stay hand-written. Every AI call has a
   hand-written fallback, so the game plays the same with AI off. */
const AI_EX = 'nhasuywlp';
const CUTE = new Set(['xuetuan', 'lizi', 'jiaoling', 'tuling', 'yingkui', 'bobo', 'jiujiu', 'linglan', 'xiaofu', 'tuanzi']);
const ARCH_N = { tsun: '傲娇，嘴硬心软', gentle: '温柔体贴', play: '活泼爱闹', cool: '冷淡寡言，偶尔流露温柔', shy: '害羞怯生', sultry: '成熟妩媚，爱逗人' };
const AIC = Object.assign({ on: 1, key: '', model: 'claude-haiku-5-5' }, store.get('ai', {}));
const aiSave = () => store.set('ai', AIC);
let aiSampleP = null, aiSampleOk = null, aiFailT = 0;
/* the hub keeps one API key for every game on this origin (shared/aikit: localStorage 'hub.ai'), e.g. the one entered in 剧本杀 */
function hubKey() { try { const v = JSON.parse(localStorage.getItem('hub.ai') || '{}'); return v && v.key || ''; } catch (e) { return ''; } }
function aiKey() { return AIC.key || hubKey(); }
/* window.claude appears after the page's first script run: wait for it (up to ~12 s) */
function aiSample() {
  if (!window.__ARTIFACT__) return Promise.resolve(null);
  return aiSampleP || (aiSampleP = (async () => {
    for (let i = 0; i < 60 && !(window.claude && window.claude.use); i++) await sleep(200);
    let s = null; try { if (window.claude && window.claude.use) s = await window.claude.use('sample'); } catch (e) { s = null; }
    aiSampleOk = !!s; return s;
  })());
}
if (window.__ARTIFACT__) setTimeout(aiSample, 0);
function aiReady() { return !!AIC.on && (window.__ARTIFACT__ ? aiSampleOk !== false : !!aiKey()); }
const AI_SYS = '你在为竖屏养成放置游戏《魔城夜当》写台词。世界：魔王闭关，玩家是魔王城的「总管」，打理城堡，夜里在城下开一间用魂火收货的「夜当铺」，收留妖魔、精怪与人类女子做伙伴。货币是魂火，还有魔晶、契约灯笼、魔物。基调：轻松、温柔，带一点暧昧的日常。\n' +
  '规则：只写简体中文；所有角色都是成年人；可以调情、暧昧、脸红、牵手、拥抱、靠肩、额头相抵，不写性行为、不写裸露或身体部位描写；不写血腥；不提现实世界、不提 AI 或游戏；每句不超过 40 字；不用英文。\n' +
  '表情代码 ex：n 平静 h 开心 a 生气 s 难过 u 惊讶 y 害羞 w 俏皮眨眼 l 温柔深情 p 嘟嘴撒娇。\n只输出一个 JSON 对象，不要任何其它文字。';
/* structured output: Haiku is forced to call a tool whose input is the JSON we need (no free-text parsing).
   One call at a time; one retry on timeout / 429 / 5xx / bad output; only 3 failures in a row pause AI for 30 s. */
const LINE = { type: 'object', properties: { ex: { type: 'string', enum: AI_EX.split('') }, t: { type: 'string' } }, required: ['ex', 't'] };
const AI_SCHEMA = {
  chat: { type: 'object', properties: { lines: { type: 'array', items: LINE }, choices: { type: 'array', items: { type: 'object', properties: { t: { type: 'string' }, b: { type: 'integer', enum: [0, 1] }, r: { type: 'array', items: LINE } }, required: ['t', 'b', 'r'] } }, mem: { type: 'string' } }, required: ['lines', 'choices', 'mem'] },
  story: { type: 'object', properties: { t: { type: 'string' }, gossip: { type: 'string' } }, required: ['t'] },
  night: { type: 'object', properties: { title: { type: 'string' }, lines: { type: 'array', items: LINE }, choices: { type: 'array', items: { type: 'object', properties: { t: { type: 'string' }, r: { type: 'array', items: LINE } }, required: ['t', 'r'] } }, mem: { type: 'string' } }, required: ['title', 'lines', 'choices', 'mem'] },
  test: { type: 'object', properties: { t: { type: 'string' } }, required: ['t'] }
};
const AIS = { ok: 0, fail: 0, streak: 0, last: '' };
let aiChain = Promise.resolve(), aiToastT = 0;
function aiCall(user, maxTok = 1500, kind = 'chat') { const p = aiChain.then(() => aiCallNow(user, maxTok, kind)); aiChain = p.catch(() => { }); return p; }
async function aiOnce(user, maxTok, kind) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 30000);
  try {
    if (window.__ARTIFACT__) {
      const s = await aiSample(); if (!s) { const e = new Error('claude.ai 没有允许这个页面调用 Claude'); e.fatal = 1; throw e; }
      try { return await s.json(user + '\n\n只输出一个 JSON 对象，结构：' + JSON.stringify(AI_SCHEMA[kind].properties), { modelTier: 'quick', cache: false, signal: ctl.signal }); }
      catch (e) { if (e && e.code === 'not_granted') { aiSampleOk = false; e.fatal = 1; } if (e && e.code === 'rate_limited') e.retry = 1; throw e; }
    }
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', 'x-api-key': aiKey(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: AIC.model || 'claude-haiku-5-5', max_tokens: maxTok, system: [{ type: 'text', text: AI_SYS, cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content: user }],
        tools: [{ name: 'out', description: '给出结果', input_schema: AI_SCHEMA[kind] }], tool_choice: /haiku/.test(AIC.model || 'haiku') ? { type: 'tool', name: 'out' } : { type: 'auto' } }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(r.status === 401 ? '密钥无效（401）' : r.status === 429 ? '调用太频繁或额度用完（429）' : r.status === 529 || r.status >= 500 ? '服务器繁忙（' + r.status + '）' : ((j.error && j.error.message) || 'HTTP ' + r.status)); e.retry = r.status === 429 || r.status >= 500; e.fatal = r.status === 401 || r.status === 403; throw e; }
    const tu = (j.content || []).find(x => x.type === 'tool_use'); if (tu && tu.input) return tu.input;
    const txt = (j.content || []).map(c => c.text || '').join(''), m = txt.match(/\{[\s\S]*\}/);
    if (m) try { return JSON.parse(m[0]); } catch (e) { }
    const e = new Error(j.stop_reason === 'max_tokens' ? '回答太长被截断' : '没有拿到结构化结果'); e.retry = 1; throw e;
  } catch (e) { if (e.name === 'AbortError') { const t = new Error('超时（30 秒）'); t.retry = 1; throw t; } if (e instanceof TypeError) { const t = new Error('网络连不上 api.anthropic.com'); t.retry = 1; throw t; } throw e; }
  finally { clearTimeout(to); }
}
async function aiCallNow(user, maxTok, kind) {
  if (!aiReady() || now() < aiFailT) return null;
  for (let a = 0; a < 2; a++) {
    try { const v = await aiOnce(user, maxTok, kind); AIS.ok++; AIS.streak = 0; return v; }
    catch (e) {
      AIS.last = (e && e.message) || String(e);
      if (e && e.retry && !e.fatal && a === 0) { await sleep(1500); continue; }
      AIS.fail++; AIS.streak++; if (e && e.fatal || AIS.streak >= 3) aiFailT = now() + 30e3;
      if (now() - aiToastT > 20e3) { aiToastT = now(); toast('AI 这次没接上（' + esc(AIS.last.slice(0, 40)) + '），先用写好的对话'); }
      return null;
    }
  }
  return null;
}
const aiTx = t => String(t || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
const aiEx = e => AI_EX.includes(e) && e ? e : 'n';
const aiLines = L => (Array.isArray(L) ? L : []).map(x => [aiEx(x.ex), aiTx(x.t)]).filter(x => x[1]).slice(0, 40);
function heroCard(id) {
  const Hh = HEROES[id], h = S.heroes[id], T = TALK[id], b = h.bond || 0;
  const voice = T ? [].concat(...T.t).slice(0, 9).filter((x, i) => i % 2 === 0).map(x => '「' + x[1] + '」').join('') : '';
  return Hh.n + '，' + Hh.t + '；性格：' + (ARCH_N[ARCH[id]] || '温柔') + '；属性' + ELEM[Hh.e].n + '；和总管的羁绊 ' + b + '/10（' + ['刚熟悉', '是朋友', '彼此有好感', '暧昧', '恋人未满'][Math.min(4, Math.floor(b / 2.2))] + '）。' +
    (CUTE.has(id) ? '她外表娇小可爱，互动保持纯情：只写害羞、开心、撒娇，不写调情。' : '') + (voice ? '她说话的样子：' + voice + '。' : '') +
    ((h.mem || []).length ? '她和总管最近的事：' + h.mem.slice(-4).join('；') + '。' : '');
}
function aiMem(id, m) { const h = S.heroes[id]; m = aiTx(m).slice(0, 36); if (!m) return; h.mem = (h.mem || []).concat(m).slice(-6); }
function vnWait(id) { vnShow(id, 'n', '……'); const nx = $('#vn .nx'); if (nx) nx.hidden = true; }

/* ---------- 1. companion chat (replaces the hand-written lines when AI is on) ---------- */
/* the request starts as soon as her sheet opens, so pressing 聊聊天 rarely waits */
const AI_PRE = {};
function aiChatReq(id) {
  const topic = pick(['今晚当铺里来的怪客', '城里的日常琐事', '她自己的过去', '她最近的小烦恼', '她想和总管一起做的事', '魔物们的趣事', '夜市上的新鲜事', '她对总管的看法', '天气和夜色', '她的小爱好']);
  return aiCall('写一段' + HEROES[id].n + '主动找总管闲聊的对话，话题：' + topic + '。\n人物：' + heroCard(id) +
    '\n格式：{"lines":[{"ex":"h","t":"她说的话"}],"choices":[{"t":"总管的回答","b":1,"r":[{"ex":"y","t":"她的反应"}]}],"mem":"用一句话记下这次聊了什么"}' +
    '\nlines 24 到 28 句，像真的聊天一样有来有回、话题自然转折（总管的话用「」写进她的台词里转述，例如「你刚才说……」），最后一句是向总管提的问题；choices 正好 3 个，两个体贴（b 为 1）、一个不太得体（b 为 0），顺序打乱；每个 r 3 到 4 句。', 4000, 'chat');
}
function aiPrefetch(id) { if (!aiReady() || now() < aiFailT) return; const P = AI_PRE[id]; if (P && now() - P.t < 5 * 60e3) return; AI_PRE[id] = { t: now(), p: aiChatReq(id) }; }
async function aiChat(id) {
  vnOpen(); vnBg(pick(['hall', 'night', 'pawn'])); vnWait(id);
  const P = AI_PRE[id]; delete AI_PRE[id];
  const J = await (P && now() - P.t < 5 * 60e3 ? P.p : aiChatReq(id));
  if (!J || !Array.isArray(J.choices) || J.choices.length < 2) { vnClose(); return null; }
  for (const [ex, t] of aiLines(J.lines)) await vnShow(id, ex, t);
  const C = J.choices.slice(0, 3).map(c => ({ t: aiTx(c.t).slice(0, 30) || '……', b: c.b ? 1 : 0, r: aiLines(c.r) }));
  const o = await vnChoice(C.map(c => ({ t: c.t }))), O = C.find(c => c.t === o.t) || C[0];
  for (const [ex, t] of O.r) await vnShow(id, ex, t);
  vnClose(); aiMem(id, J.mem); return O.b;
}

/* ---------- 2. pawn: ask the customer about the item (free, once; the story is a hint) ---------- */
const PAWN_STORY = {
  antique: { good: ['是我太爷爷从旧王都带出来的，底下还刻着窑口的印。', '当年一位老掌柜用三车米换的，账本我还留着。', '它在我家供了六十年，香火熏出来的包浆，假不了。', '前朝宫里流出来的，盒子上的封条都没拆过。'],
    bad: ['昨天在桥头小摊……啊不，祖传的，祖传的。', '这个嘛，听说很老，具体多老我也说不清。', '卖我的人说是古董，还送了我两个一样的。', '颜色是新了点，可能是保养得好吧，嘿嘿。'] },
  relic: { good: ['夜里会自己发光，我不敢放在枕边。', '我师父临终前交给我的，说用过三次大法术。', '每到月圆它就发烫，猫都不敢靠近。', '上面的符文是活的，你看，它在动。'],
    bad: ['据说很灵，不过我用了一次，什么也没发生。', '摊主说是魔王用过的，打八折卖给我的。', '它发光要先充魂火……好像也没亮过。', '上面的字是我妹妹描上去的，原来的磨掉了。'] },
  memory: { good: ['那天的雪好大，我到现在还记得手心的温度。', '这段记忆陪了我二十年，每一个细节都在。', '我常常梦见它，醒来眼角都是湿的。', '舍不得，可是我需要魂火救我娘。'],
    bad: ['好像是……去年？还是前年？记不太清了。', '是我朋友的记忆，他说可以替他来当。', '其实没那么美好，我只记得开头。', '我编……我是说，我亲身经历过的。'] },
  life: { good: ['我自愿的，契约书上有守夜人的印。', '我还年轻，三天寿命换一家人过冬，值得。', '这是我攒下的好运，从没用过。', '昨夜做的好梦，我一醒就封进瓶子里了。'],
    bad: ['寿命嘛，谁说得准是谁的呢。', '这瓶好运……我昨天刚摔了一跤。', '契约书在路上丢了，不过你信我。', '梦是做了，就是醒来有点头疼。'] },
  egg: { good: ['在温泉边捡的，它会对着我的手指转。', '母兽是我养大的，蛋是它送我的。', '晚上贴着耳朵听，能听见里面在唱歌。', '它比普通的蛋暖，暖得像揣着一个小太阳。'],
    bad: ['路边捡的，不知道放了多久。', '它好像……很久没有动过了。', '摊主说是魔物蛋，我也没见过别的蛋。', '敲起来声音有点空，不过应该没事吧。'] }
};
async function pawnStory(c) {
  if (c.story || now() - (c.storyBusy || 0) < 30e3) return; c.storyBusy = now(); renderPawn();
  const I = c.item, good = Math.random() < PGOOD[I.g];
  let t = null;
  if (aiReady()) {
    const J = await aiCall('当铺里的客人「' + c.name + '」想当掉「' + I.n + '」。总管问起它的来历。物品真实品级：' + GRADES[I.g].n + '（' + ['其实是赝品或不值钱', '普通的旧物', '有点来头', '难得的宝贝'][I.g] + '）。' +
      '\n写客人讲的来历，2 到 3 句，用客人的口吻，带一点人情味或八卦；' + (good ? '细节要可信、具体，让人觉得是真货。' : '露出一个让细心的人起疑的小破绽，但不要直说是假的。') +
      '\n格式：{"t":"客人的话","gossip":"客人顺口说的一句夜市八卦"}', 600, 'story');
    if (J && J.t) t = aiTx(J.t) + (J.gossip ? ' ' + aiTx(J.gossip) : '');
  }
  if (!t) t = pick(PAWN_STORY[I.cat][good ? 'good' : 'bad']);
  c.story = { t, good }; c.storyBusy = 0; c.msg = '这东西啊，说来话长……（来历写在下面）'; sfx('page'); save(); if (TAB === 'pawn') renderPawn();
}

/* ---------- 3. night side-stories: a companion comes to the office with something on her mind ---------- */
const NIGHT_FB = [
  { tt: '偷吃的点心', l: [['p', '总管……厨房的桂花糕，是你吃掉的吗？'], ['a', '我留了一下午的！'], ['s', '算了……反正也不是很想吃。']], c: [{ t: '明天陪你去夜市买新的', r: [['h', '真的？说好了，不许反悔！']] }, { t: '是魔物们干的', r: [['w', '哦——那我去审问它们。你也一起来。']] }] },
  { tt: '睡不着', l: [['n', '今晚月亮太亮了，我睡不着。'], ['l', '你也还没睡啊……那，陪我坐一会儿？']], c: [{ t: '坐到她身边', r: [['y', '……肩膀借我，就一下。'], ['l', '嗯，这样就能睡着了。']] }, { t: '给她泡一杯热茶', r: [['h', '好香……你连我喜欢的味道都记得。']] }] },
  { tt: '新衣服', l: [['y', '那个……你觉得这件怎么样？'], ['w', '夜市的裁缝说，很衬我。']], c: [{ t: '很好看，像月光一样', r: [['y', '说、说什么呢……'], ['l', '那我明天也穿。']] }, { t: '换个颜色会更好', r: [['p', '哼，那你下次陪我去挑。']] }] },
  { tt: '迷路的魔物', l: [['u', '总管！有只小魔物躲在我床底下！'], ['s', '它一直在发抖，好像是走丢了。']], c: [{ t: '一起把它送回去', r: [['h', '它在蹭你的手呢，好像很喜欢你。'], ['l', '……我也是。']] }, { t: '先留它过一夜', r: [['w', '那今晚它睡我这边，你睡那边。']] }] },
  { tt: '星星的名字', l: [['n', '你知道那颗最亮的星叫什么吗？'], ['h', '我小时候以为，它是有人点在天上的灯笼。']], c: [{ t: '那我们一起给它取个名字', r: [['l', '就叫……「夜当」吧。只有我们知道。']] }, { t: '那是魔王城的守夜星', r: [['h', '原来如此，那它一直在看着我们呢。']] }] },
  { tt: '账本', l: [['a', '这个月的账又对不上了！'], ['s', '是不是我算错了……总管，帮我看看嘛。']], c: [{ t: '握着她的手一起算', r: [['y', '你、你的手……算了，继续算。'], ['h', '对上了！果然有你就行。']] }, { t: '明天再算，先休息', r: [['l', '……嗯，听你的。']] }] },
  { tt: '雨夜', l: [['s', '外面下雨了，我的伞被风吹走了。'], ['y', '可以……和你撑同一把吗？']], c: [{ t: '把伞往她那边倾', r: [['u', '你的肩膀都湿了！'], ['l', '……笨蛋。靠近一点就好了啊。']] }, { t: '干脆一起淋雨跑回去', r: [['h', '哈哈，好久没这么疯过了！']] }] },
  { tt: '练习', l: [['n', '我在练新招式，你来当靶子。'], ['w', '放心，我会手下留情的。大概。']], c: [{ t: '认真陪她练', r: [['h', '不错嘛，总管。下次我请你喝酒。']] }, { t: '假装被打倒', r: [['u', '喂，你没事吧？！'], ['p', '……骗我的？过分！']] }] },
  { tt: '许愿灯', l: [['h', '灯笼坊多糊了一盏灯，我们去放了吧？'], ['y', '要许愿的哦，不许偷看我的。']], c: [{ t: '许愿她每天开心', r: [['y', '……都说了不许说出来。'], ['l', '不过，谢谢你。']] }, { t: '偷偷看她写了什么', r: [['a', '不许看！'], ['y', '……反正，和你有关就是了。']] }] },
  { tt: '旧照片', l: [['s', '收拾东西的时候，翻到一张以前的画像。'], ['n', '那时候的我，还没遇见你。']], c: [{ t: '以后我们一起画一张', r: [['h', '好啊，要画在城堡最高的地方。']] }, { t: '那时候的你也很好看', r: [['y', '现在呢？现在就不好看了？'], ['w', '开玩笑的。']] }] }
];
let NIGHT_PRE = null;
function nightReq(id) { return aiCall('写一个小支线：深夜，' + HEROES[id].n + '来总管的书房找他，带着一件小事（自己编，和城堡、当铺、魔物、夜市或她的过去有关）。\n人物：' + heroCard(id) +
    '\n格式：{"title":"四到六字的标题","lines":[{"ex":"n","t":"她的话"}],"choices":[{"t":"总管的做法","r":[{"ex":"h","t":"她的反应"}]}],"mem":"一句话记下这件事"}\nlines 4 到 6 句；choices 正好 2 个，都温柔但方向不同；每个 r 1 到 2 句。', 1500, 'night'); }
function nightPrefetch(id) { if (aiReady() && now() >= aiFailT && (!NIGHT_PRE || NIGHT_PRE.id !== id)) NIGHT_PRE = { id, p: nightReq(id) }; }
function nightDue() { if (!S || Object.keys(S.heroes).length < 2) return false; if (!S.night) S.night = now() + 4 * 60e3; return now() >= S.night; }
function nightPick() { const ids = Object.keys(S.heroes).filter(id => HEROES[id] && id !== 'zongguan'); return pick(ids); }
async function nightTalk() {
  const id = S.nightWho && S.heroes[S.nightWho] ? S.nightWho : nightPick(); if (!id) return;
  S.night = now() + rnd(6, 10) * 60e3; S.nightWho = null;
  vnOpen(); vnBg('night'); vnWait(id);
  let tt, L, C, mem;
  const pre = NIGHT_PRE && NIGHT_PRE.id === id ? NIGHT_PRE.p : null; NIGHT_PRE = null;
  const J = pre ? await pre : aiReady() ? await nightReq(id) : null;
  if (J && Array.isArray(J.choices) && J.choices.length >= 2) { tt = aiTx(J.title).slice(0, 10) || '夜谈'; L = aiLines(J.lines); C = J.choices.slice(0, 2).map(c => ({ t: aiTx(c.t).slice(0, 30), r: aiLines(c.r) })); mem = J.mem; }
  else { const F = pick(NIGHT_FB); tt = F.tt; L = F.l; C = F.c; mem = F.tt; }
  for (const [ex, t] of L) await vnShow(id, ex, t);
  const o = await vnChoice(C.map(c => ({ t: c.t }))), O = C.find(c => c.t === o.t) || C[0];
  for (const [ex, t] of O.r) await vnShow(id, ex, t);
  vnClose(); aiMem(id, mem);
  const gift = Math.max(50, Math.round(prodRate().soul * 120)); addRes('soul', gift);
  S.nightLog = (S.nightLog || []).concat({ id, tt, L, ch: O.t, r: O.r }).slice(-12);
  toast('🌙 ' + HEROES[id].n + '：「' + tt + '」 · 她塞给你 🔥' + fmt(gift)); save(); render();
}
function nightLogSheet() {
  const L = (S.nightLog || []).slice().reverse();
  sheet(H('夜谈记录', '🌙') + (L.length ? '<div class="opts">' + L.map((e, i) => '<button class="li" data-nl="' + i + '"><img src="' + face(e.id, 'n') + '" style="width:40px;height:40px;border-radius:50%;object-fit:cover;object-position:50% 8%"><div class="grow"><b>' + esc(e.tt) + '</b><div class="small dim">' + HEROES[e.id].n + ' · 你选了：' + esc(e.ch) + '</div></div></button>').join('') + '</div>' : '<p class="dim">还没有夜谈。</p>'));
  $$('[data-nl]').forEach(b => b.onclick = async () => { const e = L[+b.dataset.nl]; closeSheet(); vnOpen(); vnBg('night'); for (const [ex, t] of e.L) await vnShow(e.id, ex, t); await vnShow(null, null, '（你选了：' + e.ch + '）'); for (const [ex, t] of e.r) await vnShow(e.id, ex, t); vnClose(); });
}

/* ---------- settings ---------- */
function aiSheet() {
  const art = !!window.__ARTIFACT__;
  sheet(H('AI 对话', '✨') + '<div class="small dim" style="margin-bottom:8px">打开后，伙伴闲聊、当铺客人讲的来历、深夜的小支线都由 AI 现编，会记得你们最近聊过的事；主线剧情不变。关掉或连不上时，用写好的对话。</div><div class="opts">' +
    '<div class="li"><div class="grow"><b>使用 AI</b><div class="small dim">' + (art ? '这个版本直接使用 Claude，第一次会请你同意。' : '需要你自己的 Anthropic API 密钥，按调用次数计费（Haiku 很便宜）。') + '</div></div><button class="btn sm ' + (AIC.on ? 'ok' : '') + '" id="aiOn">' + (AIC.on ? '开' : '关') + '</button></div>' +
    (art ? '' : '<div class="li" style="flex-wrap:wrap"><div class="grow"><b>API 密钥</b><div class="small dim">' + (!AIC.key && hubKey() ? '<span class="okc">已经在用游戏厅共享的密钥（剧本杀等游戏里填的那一个）</span>，不用再填。' : '和游戏厅里其它游戏（剧本杀等）共用，只存在这台设备的浏览器里，不进存档、不进云同步。') + '</div></div><input id="aiKey" type="password" autocomplete="off" placeholder="' + (hubKey() ? '留空 = 用共享密钥' : 'sk-ant-…') + '" value="' + esc(AIC.key) + '" style="width:100%;margin-top:6px"></div>' +
      '<div class="li" style="flex-wrap:wrap"><div class="grow"><b>模型</b></div><input id="aiModel" value="' + esc(AIC.model) + '" style="width:100%;margin-top:6px"></div>') +
    '<div class="small dim" style="margin-top:6px">这次打开以来：成功 ' + AIS.ok + ' 次，失败 ' + AIS.fail + ' 次' + (AIS.last ? '；最近一次失败：' + esc(AIS.last) : '') + '</div>' +
    '<div class="row" style="gap:8px;margin-top:8px"><button class="btn pri grow" id="aiTest">保存并测试</button></div><div id="aiRes" class="small dim" style="margin-top:6px"></div></div>');
  $('#aiOn').onclick = () => { AIC.on = AIC.on ? 0 : 1; aiSave(); aiSheet(); };
  $('#aiTest').onclick = async () => {
    if (!art) { const k = $('#aiKey').value.trim(); AIC.key = ''; AIC.model = $('#aiModel').value.trim() || 'claude-haiku-5-5';
      if (k) { try { const v = JSON.parse(localStorage.getItem('hub.ai') || '{}'); v.key = k; localStorage.setItem('hub.ai', JSON.stringify(v)); } catch (e) { AIC.key = k; } } }
    AIC.on = 1; aiSave(); aiFailT = 0;
    $('#aiRes').textContent = '连接中……';
    const J = await aiCall('用霜璃（傲娇的冰雪妖狐）的口吻对总管说一句晚安。格式：{"t":"她的话"}', 200, 'test');
    $('#aiRes').textContent = J && J.t ? '✓ 连上了。霜璃：「' + aiTx(J.t) + '」' : '✗ 没连上：' + (AIS.last || '检查密钥和模型名');
  };
}
