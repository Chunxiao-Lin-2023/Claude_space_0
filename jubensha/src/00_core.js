/* 剧本杀 · 核心：工具、状态、存档、难度 */
const SCRIPTS = {};
const QS = new URLSearchParams(location.search);
const HUB = /\/jubensha\/(index\.html)?$/.test(location.pathname);
const ARTIFACT = !!window.__ARTIFACT__;
const LS = 'jbs-';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
function lsGet(k, d) { try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { } }
function lsDel(k) { try { localStorage.removeItem(LS + k); } catch (e) { } }
/* 可复现的随机数（测试要确定） */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

const OPT = Object.assign({ anim: true, sound: true, autoAI: true, typing: true }, lsGet('opt', {}));
function saveOpt() { lsSet('opt', OPT); }

let G = null;          /* 共享状态（联机时由房主同步） */
let ME = { seat: 0 };  /* 本机：座位号；角色从 G.seats 里查 */
const S = () => SCRIPTS[G.sid];
const myRole = () => G && G.seats ? G.seats[ME.seat] : null;
const isHuman = r => G && G.seats && G.seats.includes(r);
/* 双人探案（pair）有两个侦探位：det（房主）和 det2（朋友） */
const isDet = r => r === 'det' || r === 'det2';
const DEFAULT_SID = 'renchiren';
/* 选本界面的顺序：剧本文件里 SC_ORDER.push(id)（不在里面的不显示） */
const SC_ORDER = ['renchiren'];
/* 死者在证词/时间线里的 id：sc.victimId（默认 zhao） */
const isVictim = (sc, r) => r === (sc.victimId || 'zhao');
/* roleName(r, x)：x 可以是状态 g（按 g.sid 取剧本）或剧本 sc；不传时才用全局 G（以前一律看全局 G，模拟/调试时会拿别的剧本的名字拼句） */
const scOf = x => x ? (x.sid ? SCRIPTS[x.sid] : x) : G ? S() : SCRIPTS[DEFAULT_SID];
const roleName = (r, x) => { const sc = scOf(x); return isVictim(sc, r) ? sc.victim : r === 'deduce' ? '推论' : (sc.roles[r] || {}).name || r; };
/* 代词：roles.<r>.sex === 'f' 用“她”，缺省“他” */
function pron(r, sc) { return ((scOf(sc).roles || {})[r] || {}).sex === 'f' ? '她' : '他'; }
const PHASES = [
  { id: 'read', name: '读本' },
  { id: 'intro', name: '自我介绍' },
  { id: 'r1', name: '第一轮 · 现场勘查' },
  { id: 'd1', name: '第一轮 · 讨论' },
  { id: 'r2', name: '第二轮 · 搜身搜屋' },
  { id: 'd2', name: '第二轮 · 讨论' },
  { id: 'final', name: '最终陈述' },
  { id: 'answer', name: '答卷与指认' },
  { id: 'reveal', name: '真相' }
];
const phaseIdx = id => PHASES.findIndex(p => p.id === id);
/* 难度：标准 = 第一版的数值 */
const DIFF = {
  easy: { name: '简单', desc: 'AI 多说话、多推理；提示不扣分；7 点行动点（线索多的剧本更多）。', budget: { d1: 10, d2: 16 }, ap: 7, aiAp: 2, hintCost: 0, rebut: false, frame: false, status: true, aiDeduce: true },
  std: { name: '标准', desc: 'AI 凶手会反驳推论；用一次提示扣 3 分；6 点行动点（线索多的剧本更多）。', budget: { d1: 8, d2: 12 }, ap: 6, aiAp: 2, hintCost: 3, rebut: true, frame: false, status: true, aiDeduce: true },
  hard: { name: '困难', desc: 'AI 话少，凶手还会嫁祸；当侦探时 AI 不替你下结论（推论要你自己指出关联）；提示扣 6 分；5 点行动点（线索多的剧本更多）；不显示嫌疑条。', budget: { d1: 6, d2: 8 }, ap: 5, aiAp: 2, hintCost: 6, rebut: true, frame: true, status: false, aiDeduce: false }
};
const dif = g => DIFF[(g || G).diff] || DIFF.std;

function newGame(sid, mode, seats, diff) {
  const sc = SCRIPTS[sid];
  const g = {
    v: 2, sid, mode, diff: diff || 'std', gid: Math.random().toString(36).slice(2, 8), seats: seats.slice(), phase: 'read',
    pub: [], own: {}, taken: {}, ap: {}, aiAp: {}, brk: {}, log: [], used: {}, contraUsed: {}, contraAdd: {}, cut: {},
    evade: {}, evadeT: {}, prompts: [], ready: {}, answers: {}, votes: {}, verdict: null, confess: {}, aiN: { d1: 0, d2: 0 }, idleI: 0, acts: 0,
    asked: {}, lastAns: {}, saidV: {}, hints: {}, hintText: {}, wrong: {}, introStyle: {}, finalSaid: {}, status: {}, again: {},
    t0: Date.now(), pt0: Date.now(), seed: (Date.now() & 0xffff) || 7, nid: 1
  };
  for (const r of sc.suspects.concat(['det', 'det2'])) { g.own[r] = []; g.brk[r] = {}; g.evade[r] = 0; g.evadeT[r] = {}; }
  /* 侦探档案（r: 0, holder）：联机两人各拿自己那一半（私有，公开 = 告诉搭档）；单人一个人拿全部，直接放进公开线索 */
  const two = g.seats.includes('det2');
  for (const c in sc.clues) { const h = sc.clues[c].holder; if (sc.clues[c].r !== 0) continue; g.taken[c] = two ? h : 'det'; if (two) g.own[h].push(c); else g.pub.push(c); }
  return g;
}
/* 只有一个存档位（存档里带着 sid）；旧版按剧本分开存的 save-renchiren 也认 */
function save() { if (!G || NET.role === 'guest') return; if (NET.role === 'host') G.room = NET.code; lsSet('save', G); }
function loadSave() { const g = lsGet('save', null) || lsGet('save-renchiren', null); return g && g.v === 2 && SCRIPTS[g.sid] ? g : null; }
const clearSave = () => { lsSet('save', null); lsSet('save-renchiren', null); };
const NUMCN = n => '零一二三四五六七八九十'[n] || String(n);
