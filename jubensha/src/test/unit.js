/* node test/unit.js — 小单元测试（不走整局）：时间线板排序、认罪拦截与自称、重复回答取句、追问引用。需要 serve.js out 8781 */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.JBS_BASE || 'http://localhost:8781') + '/test.html');
  const res = await p.evaluate(() => {
    const out = [], eq = (name, got, want) => out.push([name, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got), JSON.stringify(want)]);
    const fake = ts => ({ facts: Object.fromEntries(ts.map((t, i) => ['f' + i, { t, text: 'x' }])) });
    const S = ts => tlSort(fake(ts), ts.slice().reverse());
    /* 时间线板排序 */
    eq('一位数小时', S(['10:05', '9:40', '11:50', '9:15']), ['9:15', '9:40', '10:05', '11:50']);
    eq('跨午夜：凌晨排在晚上后面', S(['22:45', '00:30', '22:55', '15:00', '23:00']), ['15:00', '22:45', '22:55', '23:00', '00:30']);
    eq('早上 + 晚上 + 凌晨（迷失港）', S(['早上', '6:40', '23:30', '01:00', '23:42', '6:30']), ['6:30', '6:40', '早上', '23:30', '23:42', '01:00']);
    eq('前天/昨天 + 不写日子（天黑请闭眼）', S(['前天早上', '前天 8:00', '22:00', '昨天傍晚', '昨天下午', '20:00']), ['前天早上', '前天 8:00', '20:00', '22:00', '昨天下午', '昨天傍晚']);
    eq('N日 + 下午（诡村遗墓）', S(['26日下午', '15:30', '18:10']), ['26日下午', '15:30', '18:10']);
    eq('次日/第二天、上午中午下午', S(['次日 07:00', '下午3点', '中午', '上午', '晚上9点半', '第二天凌晨']), ['上午', '中午', '下午3点', '晚上9点半', '第二天凌晨', '次日 07:00']);
    eq('区间取开头', S(['21:40–22:00', '21:00–21:40', '22:00']), ['21:00–21:40', '21:40–22:00', '22:00']);
    eq('解析不了的按原顺序放最后', tlSort(fake(['开展第二晚', '12:00']), ['某甲', '12:00', '某乙', '11:00']), ['11:00', '12:00', '某甲', '某乙']);
    eq('不跨夜的白天案子不挪', S(['12:05', '11:50', '12:20']), ['11:50', '12:05', '12:20']);
    eq('深夜 / 凌晨（无钟点）', S(['凌晨', '深夜', '傍晚']), ['傍晚', '深夜', '凌晨']);
    /* 认罪拦截：自称 + 否定 */
    for (const [t, w] of [['人是我杀的', true], ['人是老夫杀的', true], ['是在下下的毒', true], ['妾身毒死了他', true], ['本座亲手杀了他', true], ['人是俺干的', true], ['朕下的手', true],
      ['人不是我杀的', false], ['不是我捂死的', false], ['人不是老夫杀的', false], ['我没杀人', false]]) eq('CONFESS0 ' + t, CONFESS0.test(t), w);
    for (const [t, w] of [['老夫没去过那里', true], ['在下见过他', true], ['妾身从来没进过书房', true], ['我没去过', true], ['这事我心里没底', false]]) eq('自由回答承认/否认 ' + t, FREE_FACT.test(t), w);
    /* 重复回答取第一句：跳过铺垫 */
    eq('tkFirst 跳过“行行行，我说。”', tkFirst('行行行，我说。12 点 12 分我去网吧办了张临时卡。'), '12 点 12 分我去网吧办了张临时卡。');
    eq('tkFirst 跳过反问', tkFirst('董怀仁？他那晚一直在书房里抄账本。'), '他那晚一直在书房里抄账本。');
    eq('tkFirst 普通句', tkFirst('那天晚上我一直在自己的房间里看书。后来睡了。'), '那天晚上我一直在自己的房间里看书。');
    /* 追问引用：优先剧本 contra；无关的话不引用 */
    const sid = 'renchiren', sc = SCRIPTS[sid], c = sc.contra.find(x => sc.facts[x.a] && sc.facts[x.b]);
    if (c) {
      const g = __dbg.newGame(sid, 'det', ['det'], 'std'); const st = sc.facts[c.a].text.startsWith(sc.roles[c.who].name + '：') ? c.a : c.b, ev = st === c.a ? c.b : c.a;
      const other = Object.keys(sc.facts).find(id => id !== st && id[0] !== 'd' && sc.facts[id].text.startsWith(sc.roles[c.who].name + '：'));
      g.pub = [other, st, ev].filter(Boolean);
      eq('tkPressStmt 取 contra 那句', tkPressStmt(g, c.who, [ev]), st);
      eq('tkPressStmt 无关证据不引用', tkPressStmt(g, c.who, ['__none__']), null);
    }
    /* 已招认的人不被追问、立场 protects */
    const g2 = __dbg.newGame(sid, 'det', ['det'], 'std'); g2.phase = 'd2'; g2.pub = Object.keys(sc.clues).concat(Object.keys(sc.facts));
    const v0 = tkView(g2, sc.suspects.find(r => r !== sc.killer), 1);
    if (v0.top) { g2.brk[v0.top].where = 1; const v1 = tkView(g2, sc.suspects.find(r => r !== sc.killer), 1); eq('已破防的人不当追问对象', v1.top !== v0.top, true); }
    const viewer = sc.suspects.find(r => r !== sc.killer), v2 = tkView(g2, viewer);
    if (v2.top) { const keep = sc.roles[viewer].protects; sc.roles[viewer].protects = [v2.top]; eq('protects 的人不当 top', tkView(g2, viewer).top !== v2.top, true); sc.roles[viewer].protects = keep; }
    return out;
  });
  let bad = 0; for (const [n, ok, got, want] of res) { if (!ok) bad++; console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : '  得到 ' + got + '  应为 ' + want)); }
  console.log(bad ? bad + ' FAIL' : 'ALL OK', 'errors', errs); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
