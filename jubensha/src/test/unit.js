/* node test/unit.js — 小单元测试（不走整局）：时间线板排序、认罪拦截与自称、重复回答取句、追问引用、
   “……”去重、voice 语气模板、protects 招认后失效、无辜者认下自己的事、只在出示时说过的谎被对质、复盘列名、非命案本结局文案。需要 serve.js out 8781 */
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
    /* “……”前缀 + 以“……”开头的台词：不叠成“…………” */
    eq('tkDots', tkDots('……' + '……我不想再说这个了。'), '……我不想再说这个了。');
    { const g = __dbg.newGame('gubao', 'det', ['det'], 'std'), sg = SCRIPTS.gubao, r = sg.suspects.find(x => (sg.ans[x] || {}).where); g.lastAns[r + ':where'] = 'x';
      const keep = sg.ans[r].where; sg.ans[r].where = [{ kind: 'evade', say: '……我不想说。' }]; tkAnswer(g, r, 'det', 'where', '……'); sg.ans[r].where = keep;
      eq('tkAnswer 前缀不叠', g.log[g.log.length - 1].text, '……我不想说。'); }
    /* voice 语气 */
    eq('tkVoice 话少', tkVoice(sc, 'zhang'), 'short');
    eq('tkVoice 讲道理（文雅）', tkVoice(sc, 'hu'), 'refined');
    eq('tkVoice 普通', tkVoice({ voice: { a: '圆滑热情' }, roles: {} }, 'a'), '');
    eq('tkPressText 话少只问一句', tkPressText(sc, 'zhang', 'wang', ['「甲」', '「乙」'], null), '王村长。「甲」。怎么回事？');
    eq('tkPressText 普通', tkPressText(sc, 'wang', 'li', ['「甲」'], '我在家'), '李警察，「甲」，可你说“我在家”——你怎么解释？');
    /* protects：护人者自己 where 破防后不再护 */
    { const g = __dbg.newGame(sid, 'det', ['det'], 'std'), a = sc.suspects[0], t = sc.suspects[1], keep = sc.roles[a].protects; sc.roles[a].protects = [t];
      eq('protects 生效', tkProtects(sc, a, t, g), true); g.brk[a].where = 1; eq('护人者招认后不再护', tkProtects(sc, a, t, g), false); sc.roles[a].protects = keep; }
    /* 无辜者被拿自己的私有线索追问：认下“是从我这儿找到的”，不说“你冤枉人了” */
    { let hit = null; for (const s2 of Object.keys(SCRIPTS)) { const S2 = SCRIPTS[s2]; if (S2.pair) continue; for (const r of S2.suspects) { if (r === S2.killer) continue; const c = Object.keys(S2.clues).find(id => S2.clues[id].owner === r && !(((S2.show[r] || {})[id] || {}).brk || []).length); if (c) { hit = [s2, r, c]; break; } } if (hit) break; }
      if (hit) { const [s2, r, c] = hit, S2 = SCRIPTS[s2], g = __dbg.newGame(s2, 'det', ['det'], 'std'); g.phase = 'd2'; g.pub = [c]; const by = S2.suspects.find(x => x !== r);
        tkDefend(g, r, by, [c]); const e = g.log.filter(x => x.who === r).pop(); eq('无辜者认下自己的东西（' + s2 + '/' + r + '）', !!e && e.text.includes(tkTitle(S2, c)) && !/你冤枉人了|你有证据就拿出来/.test(e.text), true);
        const n0 = g.log.length; tkDefend(g, r, by, []); const e2 = g.log.slice(n0).find(x => x.who === r); eq('没有他的证据时仍是态度句', !!e2 && !e2.text.includes(tkTitle(S2, c)), true); } }
    /* 对质一句只在出示时说过的谎（江夏劫：康天寿看密约时说“收粮的信”）：回到慌乱回避，不去答 where */
    if (SCRIPTS.jiangxia) { const S3 = SCRIPTS.jiangxia, g = __dbg.newGame('jiangxia', 'det', ['det'], 'std'); g.phase = 'd2'; g.pub = ['c_kang_letter', 'f_kang_grain', 'f_li_san'];
      const where0 = (S3.ans.kang.where || [])[0], n0 = g.log.length; tkConfront(g, 'det', 'kang', 'f_kang_grain', 'f_li_san');
      const e = g.log.slice(n0).find(x => x.who === 'kang' && x.k === 'ans'); eq('对质出示时的谎：慌乱回避', !!e && /^……/.test(e.text) && !/…{3}/.test(e.text) && (!where0 || !e.text.includes(tkFirst(where0.say))), true);
      eq('对质出示时的谎：算矛盾命中', !!g.contraUsed[S3.contra.findIndex(c => c.a === 'f_kang_grain' && c.b === 'f_li_san')], true); }
    /* 复盘时间线列名 */
    eq('tlColName timelineCols', tlColName({ timelineCols: { v: '陈路远 / 许章润' }, timeline: { colName: { v: '陈路远' } }, roles: {}, victimId: 'v', victim: '陈路远' }, 'v'), '陈路远 / 许章润');
    eq('tlColName colName', tlColName({ timeline: { colName: { v: '赵慈善' } }, roles: {}, victimId: 'v', victim: '赵' }, 'v'), '赵慈善');
    eq('tlColName 缺省角色名', tlColName(sc, 'wang'), '王村长');
    /* 非命案本：结局文案不说“凶手/真凶” */
    if (SCRIPTS.bingdu) { const B = SCRIPTS.bingdu, txt = ['det', B.killer, B.suspects.find(x => x !== B.killer)].flatMap(r => [B.killer, null, B.suspects.find(x => x !== B.killer)].map(v => outcomeLine(r, v, B))).join('');
      eq('noMurder 结局不说凶手', /凶/.test(txt), false); eq('noMurder 结局用 crimeWord', txt.includes(B.crimeWord), true); }
    eq('命案本仍说真凶', /真凶/.test(outcomeLine('det', sc.killer, sc)), true);
    return out;
  });
  let bad = 0; for (const [n, ok, got, want] of res) { if (!ok) bad++; console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : '  得到 ' + got + '  应为 ' + want)); }
  console.log(bad ? bad + ' FAIL' : 'ALL OK', 'errors', errs); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
