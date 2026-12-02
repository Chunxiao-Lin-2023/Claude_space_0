/* 双人探案《灵能侦探》：改编自百变大侦探两人本《灵能侦探》的复盘（text/ln_truth.txt）。
   原作两位玩家是私家侦探顾阳和灵能者洛叶，正好做成两位侦探：一个看物证，一个“看得见阴气”。
   要复原的是一辆“幽灵巴士”上每一个异象是怎么做出来的。 */
SC_ORDER.push('lingneng');
defineScript({
  id: 'lingneng', pair: true, title: '灵能侦探', sub: '吞噬主播的幽灵巴士', minutes: '30–45 分钟',
  blurb: '网红主播开哥带着团队直播“夜坐幽灵巴士”。车上冷得像冰窖，座位上映出不存在的人影，车窗外浮出血红的手印和字：“下车受死”。所有人都逃下了车，只有开哥死活不肯下——巴士开下悬崖，烧得只剩骨架。你们两人当晚也在车上：一个是侦探，一个看得见鬼。',
  victim: '开哥', victimId: 'kai', victimAlias: ['主播', '开哥哥'], killer: 'biao', suspects: ['biao', 'tuan', 'dan', 'su'],
  bgText: '一个月前，一个女孩从楼顶跳了下去。网上有人说，她生前被网红主播开哥骗得很惨。\n\n最近城里流传着“幽灵巴士”的传说：深夜的山路上会来一辆没有站牌的末班车，上了车中途不能下，司机不是人。开哥最信这些，也最爱拿这些涨粉。今晚，他带着摄像彪子、助理团团、搞笑担当蛋仔，坐上了这辆车直播。\n\n车上还有一对年轻男女坐在前排，以及你们两个：受人委托跟踪开哥的私家侦探顾阳，和他那位“看得见”的搭档洛叶。',
  truth: 'ln_truth',
  whereQ: '车上出事的时候，你在什么位置、在干什么？', sawQ: '车上那些怪事，你看到了什么？', victimQ: '你和开哥是什么关系？',
  detBook: '幽灵巴士坠崖烧毁，主播开哥死在车里。所有人都说是“冤魂索命”。\n\n你们两人分工：顾阳（侦探·甲）手里有委托档案、天气和事故调查；洛叶（侦探·乙）能感应阴气，也记下了车上每一件怪事的先后。各自看到的不一样，要互相告诉对方。\n\n车上四个人里只有凶手会说谎；别人也许有不想说的事，会躲闪，但不会编造。\n\n要复原的是：这到底是不是灵异事件？血字、人影、寒冷、颤动、笑声、大火，各自是怎么来的？开哥为什么死也不下车？',
  dets: { det: { name: '顾阳', seal: '顾', title: '私家侦探' }, det2: { name: '洛叶', seal: '洛', title: '灵能者，顾阳的搭档' } },
  roles: {
    biao: { name: '彪子', seal: '彪', title: '开哥的摄像', color: '#6a4a3a', alias: ['彪哥', '摄像'],
      intro: '彪子，给开哥扛机器的。今晚这事……我到现在腿还是软的。',
      voice: '高大沉默的摄像师，说话简短，提到开哥时语气冷淡，常说“我就是个扛机器的”', dodge: ['我在拍，没注意。', '我就是个扛机器的。'] },
    tuan: { name: '团团', seal: '团', title: '开哥的助理', color: '#a05a7a', alias: ['团团妹妹'],
      intro: '我是团团，开哥的助理……他最后看我的眼神，像看鬼一样。',
      voice: '娇小的女助理，说话带哭腔，委屈，常看自己的指甲', dodge: ['我不知道……', '别问我了。'] },
    dan: { name: '蛋仔', seal: '蛋', title: '直播的搞笑担当', color: '#a07a3a', alias: ['蛋哥'],
      intro: '蛋仔！平时是逗大家笑的……今晚是真笑不出来了。',
      voice: '圆脸的胖小伙，话多，紧张时爱开玩笑掩饰，记事很细', dodge: ['这我真没留意。', '哎，别吓我。'] },
    su: { name: '苏晴', seal: '苏', title: '坐在前排的女乘客', color: '#4a6a8a', alias: ['前排女孩', '苏小姐'],
      intro: '苏晴。我只是碰巧坐了这班车。',
      voice: '冷淡的年轻女人，话很少，盯着人看，提到开哥时咬字很重', dodge: ['与你们无关。', '我不想说。'] }
  },
  planCaption: '幽灵巴士 · 残骸与录像',
  plan: { walls: [[.03, .5, .97, .5]],
    rects: [[.03, .08, .22, .38, '车头·驾驶位'], [.27, .08, .22, .38, '前排'], [.51, .08, .22, .38, '中排'], [.75, .08, .22, .38, '后排'], [.03, .56, .45, .38, '崖下残骸'], [.52, .56, .45, .38, '直播录像']] },
  spots: { c_dummy: [.14, .3], c_soap: [.62, .3], c_ink: [.86, .3], c_ice: [.16, .8], c_shavings: [.36, .8], c_video: [.64, .76], c_legend: [.86, .86] },
  clues: {
    c_case: { r: 0, holder: 'det', title: '委托档案', text: '一个月前，有人匿名出钱请顾阳查开哥：查他和那个跳楼女孩的事。委托款的转账，追到一个叫苏晴的账户。' },
    c_weather: { r: 0, holder: 'det', title: '当晚的天气', text: '天气预报说要降温，实际并没有：当晚山上 6℃。可车上冷得人人哈白气，大家都说比车外还冷。' },
    c_fireinv: { r: 0, holder: 'det', title: '事故调查', text: '巴士烧得异常彻底，遥控、电路、车窗几乎都烧没了。消防说：大巴车没有助燃物，很难烧成这样。' },
    c_aura: { r: 0, holder: 'det2', title: '洛叶的感应', text: '车上没有凶灵，团团身上也什么都没有。只有前排那个女孩身上有很淡的阴气——是一个月前沾上的，像是刚失去了很亲的人，不是附身。何况鬼物再凶，也放不出能烧毁一辆车的火。' },
    c_order: { r: 0, holder: 'det2', title: '洛叶记下的怪事顺序', text: '①上车就冷。②座位上映出人影。③彪子把晕车的蛋仔扶到窗边靠着，之后窗外显出淡红的“下车受死”，颜色很浅、字缺了一角。④车剧烈一抖，字没了。⑤开哥和彪子换了座位。⑥车里慢慢暖和起来，手印和血字一下子全浮了出来。⑦黑暗里有人在笑。' },
    c_live: { r: 0, holder: 'det2', title: '直播间的录像', text: '直播镜头把每一个异象都拍下来了——人影、血字、手印，都在画面里，不是谁眼花的幻觉。' },

    c_dummy: { r: 1, title: '驾驶座的残骸', text: '驾驶座上烧剩的是一具假人的骨架和一个接收器，方向盘连着一套电机。这辆车根本没有司机。' },
    c_soap: { r: 1, title: '车窗内侧', text: '一块没烧透的车窗内侧有一层干掉的白痕，形状像个坐着的人。在灯下一照，玻璃会把这个形状投到座位上。' },
    c_ink: { r: 1, title: '车窗外侧', text: '车窗外侧残片上有一层涂料，化验结果：热敏涂料，冷的时候透明，一捂热就慢慢变红。残片上还能看出半个手印。' },
    c_ice: { r: 1, title: '车底的暗格', text: '车底焊了一个暗格，里面有干冰的残留。车开起来时，底下一直冒白雾。' },
    c_shavings: { r: 1, title: '车体夹层', text: '车壁夹层里烧剩大量细碎的木灰——是刨木花，无色无味，一点就着。' },
    c_video: { r: 1, title: '录像里的车厢', text: '回看录像：头顶空调口一直在吹冷风，车里显示 2℃。第一次车抖之前，彪子的一只手揣在兜里攥着什么。' },
    c_legend: { r: 1, title: '“幽灵巴士”的传言', text: '网上最早的几条帖子：“中途不能下车”“司机不是人”。都是同一个新注册的账号发的，发帖时间是三个月前。' },

    c_crates: { r: 2, owner: 'biao', title: '彪子家楼下', text: '彪子家楼下的垃圾站里，堆着二十多个拆散的瓷器木箱，有几块木板被刨过。网购记录：瓷器、热敏涂料、干冰。', sus: { biao: 2.5 } },
    c_remote: { r: 2, owner: 'biao', title: '彪子的口袋', text: '彪子外套口袋里有一个烧化了一半的小遥控器，按键上标着“门”“油”“离”“冷”。', sus: { biao: 2.5 } },
    c_bus: { r: 2, owner: 'biao', title: '一张收据', text: '一家报废车场的收据：三个月前卖出一辆事故报废的大巴，买家留的电话是彪子的。', sus: { biao: 2 } },
    c_nail: { r: 2, owner: 'tuan', title: '团团的美甲收据', text: '美容院收据：当天下午做了“温变指甲油”——冷的时候透明，热了会慢慢变深。指甲油只有一小瓶。', sus: { tuan: .5 } },
    c_dancam: { r: 2, owner: 'dan', title: '蛋仔的手机', text: '蛋仔偷偷录的小视频：彪子扶他靠窗时，彪子的手掌一直贴在玻璃上。', sus: { biao: 1 } },
    c_sister: { r: 2, owner: 'su', title: '苏晴的手机', text: '屏保是两个长得很像的女孩。相册里有很多偷拍开哥的照片，还有一张转账截图——收款人是顾阳的事务所。', sus: { su: 1.5 } }
  },
  facts: {
    f_biao_lie: { who: 'biao', text: '彪子：我一直在后排扛着机器拍，从头到尾没碰过车窗，也没离开过座位' },
    f_biao_bus: { who: 'biao', text: '彪子：这车是哪来的我哪知道，传言又不是我编的' },
    f_biao_frame: { who: 'tuan', text: '彪子：团团的指甲一下全黑了，开哥都吓坏了——要说附身，就是她' },
    f_tuan_nail: { who: 'tuan', text: '团团：开哥安慰我的时候看见我指甲黑了，像见了鬼一样，马上跟彪子换了位子' },
    f_tuan_salon: { who: 'tuan', text: '团团：那是我下午做的温变美甲，冷了透明、热了变深，就是好玩' },
    f_dan_lean: { who: 'biao', text: '蛋仔：我晕车，是彪子把我扶到窗边靠着的，他还用手撑着玻璃。之后窗外就出字了' },
    f_dan_bump: { who: 'dan', text: '蛋仔：车第一次抖的时候我撞到了顾侦探，等我爬起来，字已经没了' },
    f_dan_warm: { who: 'dan', text: '蛋仔：开哥和彪子换完座位，车里一下就不冷了，然后满窗都是手印' },
    f_su_laugh: { who: 'su', text: '苏晴：……那个笑声是我。我妹妹就是那个跳楼的女孩。我以为是她回来了，我高兴' },
    f_su_hire: { who: 'su', text: '苏晴：请顾阳查开哥的人是我。我上这班车是为了跟着他，可那辆车、那些字，跟我没关系' },
    f_kai_last: { who: 'kai', text: '开哥最后说：“团团被附身了，她要引我下去！你们走，我不下！”' },
    d_real: { who: 'deduce', text: '推论：录像把每个异象都拍下来了，鬼也放不出那样的火——这不是灵异事件，是有人布置的' },
    d_cold: { who: 'deduce', text: '推论：车外没降温，车里却只有 2℃，空调一直吹冷风——有人故意把车里压冷，让热敏涂料保持透明', sus: { biao: 1 } },
    d_ink: { who: 'deduce', text: '推论：彪子手贴着车窗之后才显出字，字又浅又缺一角——那是用手掌体温临时捂出来的', sus: { biao: 2.5 } },
    d_shake: { who: 'deduce', text: '推论：车没有司机，靠遥控开；字一出现、一消失都正好赶上车剧烈颤抖——抖车是为了遮住字慢慢变化的过程', sus: { biao: 1 } },
    d_shadow: { who: 'deduce', text: '推论：座位上的人影，是车窗内侧人形涂层被灯光折射出来的' },
    d_nail: { who: 'deduce', text: '推论：团团的指甲是温变指甲油，车里一暖就变深——她没被附身，可开哥被吓得换了座位', sus: { tuan: -1.5 } },
    d_laugh: { who: 'deduce', text: '推论：苏晴是跳楼女孩的姐姐，身上的阴气是一个月前沾的；她来盯开哥，笑是以为妹妹索命——但车不是她布置的', sus: { su: -1.5 } },
    d_fire: { who: 'deduce', text: '推论：夹层里的刨木花来自瓷器木箱，彪子家楼下堆着二十多个刨过的木箱——大火是事先备好的，为了烧掉遥控和涂层', sus: { biao: 2 } },
    d_stay: { who: 'deduce', text: '推论：开哥心虚、信鬼，又认定团团被附身要引他下车——他自己选了留在车上' },
    d_biao: { who: 'deduce', text: '推论：买报废大巴、编传言、涂热敏涂料、遥控车门油门、塞满刨花——布置幽灵巴士杀死开哥的是彪子', sus: { biao: 4 } }
  },
  topics: [{ id: 'kaisin', q: '那个跳楼的女孩，和开哥有什么关系？' }],
  topicScope: { kaisin: '一个月前跳楼的女孩和开哥之间的事' },
  topicWords: { kaisin: /跳楼|女孩|妹妹|一个月前/ },
  ans: {
    biao: {
      where: [{ kind: 'lie', say: '我一直在后排扛着机器拍，从头到尾没碰过车窗，也没离开过座位。', reveal: ['f_biao_lie'] }],
      saw: [{ kind: 'lie', say: '还能是什么？鬼呗。这车是哪来的我哪知道，传言又不是我编的。', reveal: ['f_biao_bus'] }],
      victim: [{ kind: 'lie', say: '我是他的摄像。他给钱，我拍。' }],
      kaisin: [{ kind: 'lie', say: '那是开哥自己的事，我不清楚。' }]
    },
    tuan: {
      where: [{ kind: 'truth', say: '我坐在开哥旁边。他安慰我的时候看见我指甲黑了，像见了鬼一样，马上跟彪子换了位子。', reveal: ['f_tuan_nail'] }],
      saw: [{ kind: 'truth', say: '开哥最后喊：“团团被附身了，她要引我下去！你们走，我不下！”……我没有，我真的没有。', reveal: ['f_kai_last'] }],
      victim: [{ kind: 'truth', say: '我是他的助理。他人……其实不怎么好，可罪不至死。' }],
      kaisin: [{ kind: 'evade', say: '我不知道……开哥不让我们提这事。' }]
    },
    dan: {
      where: [{ kind: 'truth', say: '我晕车，是彪子把我扶到窗边靠着的，他还用手撑着玻璃。之后窗外就出字了。车第一次抖的时候我撞到了顾侦探，等我爬起来，字已经没了。', reveal: ['f_dan_lean', 'f_dan_bump'] }],
      saw: [{ kind: 'truth', say: '开哥和彪子换完座位，车里一下就不冷了，然后满窗都是手印。我当时差点尿裤子。', reveal: ['f_dan_warm'] }],
      victim: [{ kind: 'truth', say: '我跟开哥混饭吃的。他胆子其实特别小，最信这些。' }],
      kaisin: [{ kind: 'truth', say: '网上都在骂开哥，说那女孩是被他逼死的。开哥那阵子天天做噩梦。' }]
    },
    su: {
      where: [{ kind: 'evade', say: '我坐前排，没动过。' }],
      saw: [{ when: P => P.brk('su', 'saw'), kind: 'truth', say: '……那个笑声是我。我妹妹就是那个跳楼的女孩。我以为是她回来了，我高兴。', reveal: ['f_su_laugh'] }, { kind: 'evade', say: '和你们看到的一样。' }],
      victim: [{ when: P => P.brk('su', 'saw'), kind: 'truth', say: '请顾阳查开哥的人是我。我上这班车是为了跟着他，可那辆车、那些字，跟我没关系。', reveal: ['f_su_hire'] }, { kind: 'evade', say: '不认识。' }],
      kaisin: [{ when: P => P.brk('su', 'saw'), kind: 'truth', say: '她是我妹妹。她死之前给我打过电话，哭着说开哥骗了她。', reveal: ['f_su_hire'] }, { kind: 'evade', say: '……' }]
    }
  },
  show: {
    biao: { c_remote: { say: '捡的。车上乱成那样，谁知道是谁的。' }, c_crates: { say: '我买点瓷器摆家里，犯法？' }, c_dancam: { say: '我扶他一把，手放哪儿还要报备？' }, d_ink: { say: '体温？你们编故事比开哥还会。' } },
    tuan: {},
    dan: {},
    su: { c_sister: { say: '……', brk: ['saw'] }, c_case: { say: '……', brk: ['saw'] } }
  },
  contra: [
    { a: 'f_biao_lie', b: 'f_dan_lean', who: 'biao', add: 2.5, by: ['dan', 'tuan'], say: '你没碰过车窗？是你把我扶到窗边，手一直按在玻璃上的！' },
    { a: 'f_biao_lie', b: 'f_tuan_nail', who: 'biao', add: 1.5, by: ['tuan', 'dan'], say: '你说你一直没离开座位，可后来开哥是跟你换了位子的。' },
    { a: 'f_biao_bus', b: 'c_bus', who: 'biao', add: 2.5, by: ['dan', 'su'], say: '买那辆报废大巴留的电话就是你的，你说不知道车是哪来的？' },
    { a: 'f_biao_frame', b: 'f_tuan_salon', who: 'biao', add: 1, by: ['tuan', 'dan'], say: '那是我下午做的温变美甲，你天天跟着我们，你会不知道？' }
  ],
  links: [
    { a: 'c_live', b: 'c_aura', reveal: ['d_real'] },
    { a: 'c_live', b: 'c_fireinv', reveal: ['d_real'] },
    { a: 'c_weather', b: 'c_video', reveal: ['d_cold'] },
    { a: 'c_weather', b: 'c_ink', reveal: ['d_cold'] },
    { a: 'c_ink', b: 'c_order', reveal: ['d_ink'] },
    { a: 'c_ink', b: 'f_dan_lean', reveal: ['d_ink'], by: ['dan', 'tuan'] },
    { a: 'c_dancam', b: 'c_ink', reveal: ['d_ink'] },
    { a: 'c_dummy', b: 'c_order', reveal: ['d_shake'] },
    { a: 'c_dummy', b: 'f_dan_bump', reveal: ['d_shake'] },
    { a: 'c_soap', b: 'c_order', reveal: ['d_shadow'] },
    { a: 'c_soap', b: 'c_live', reveal: ['d_shadow'] },
    { a: 'c_nail', b: 'f_tuan_nail', reveal: ['d_nail'] },
    { a: 'f_tuan_salon', b: 'f_dan_warm', reveal: ['d_nail'], by: ['dan', 'su'] },
    { a: 'c_aura', b: 'c_case', reveal: ['d_laugh'] },
    { a: 'c_aura', b: 'c_sister', reveal: ['d_laugh'] },
    { a: 'c_shavings', b: 'c_crates', reveal: ['d_fire'] },
    { a: 'c_shavings', b: 'c_fireinv', reveal: ['d_fire'] },
    { a: 'f_kai_last', b: 'd_nail', reveal: ['d_stay'] },
    { a: 'f_kai_last', b: 'c_legend', reveal: ['d_stay'] },
    { a: 'd_ink', b: 'd_fire', reveal: ['d_biao'], say: false },
    { a: 'd_ink', b: 'c_remote', reveal: ['d_biao'], say: false },
    { a: 'd_fire', b: 'c_bus', reveal: ['d_biao'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['dan', 'tuan'], say: '那车开着开着底下就冒白烟，跟电影里一模一样……' },
    { id: 'o2', who: ['tuan', 'dan'], say: '车里冷得要命，我哈气都是白的。' },
    { id: 'o3', who: ['dan', 'su'], say: '车停站那会儿，就开了前门，开哥缩在最后面不肯过来。' },
    { id: 'p1', r: 2, when: P => P.has('c_sister') && !P.brk('su', 'saw'), who: ['dan', 'tuan'], show: { to: 'su', id: 'c_sister' } },
    { id: 'p2', r: 2, when: P => P.has('c_ink') && P.any('f_dan_lean', 'c_dancam') && !P.has('d_ink'), who: ['dan', 'tuan'], say: '涂料一捂热就变红……彪子当时手一直贴在玻璃上。', reveal: ['d_ink'] },
    { id: 'p3', r: 2, when: P => P.has('d_ink') && P.any('d_fire', 'c_remote') && !P.has('d_biao'), who: ['dan', 'su'], say: '车是你买的，涂料是你买的，刨花是你那些木箱子……彪子，是你。', reveal: ['d_biao'] }
  ],
  rebut: [
    { cut: 'd_ink', say: '我扶蛋仔一把，手碰了下玻璃，就成杀人了？', counter: '字是你手贴上去以后才出来的，颜色又浅又缺角——要是鬼写的，用得着等你捂？', counterWhen: P => P.has('c_order') },
    { cut: 'd_fire', say: '我网购点瓷器犯法吗？木箱谁家没有？', counter: '二十多个箱子，好几块木板被刨过；车壁夹层里烧剩的正是刨木花。', counterWhen: P => P.has('c_shavings') }
  ],
  frame: { say: '你们没看见吗？团团的指甲一下全黑了，开哥都吓坏了——要说附身，就是她。', reveal: ['f_biao_frame'], push: { tuan: 2 } },
  questions: [
    { q: '这是灵异事件吗？', opts: ['不是，全是人为布置的', '是，跳楼女孩的冤魂索命', '是，团团被附身了', '一半一半，鬼借了人的手'], a: 0 },
    { q: '窗外的血字是怎么出现的？', opts: ['热敏涂料被彪子的手掌体温捂热，显了出来', '鬼魂写上去的', '团团用指甲油写的', '投影仪打上去的'], a: 0 },
    { q: '车里为什么比车外还冷？', opts: ['凶手开空调制冷，好让热敏涂料保持透明', '车上有凶灵', '暗格里的干冰漏进了车厢', '车窗破了'], a: 0 },
    { q: '黑暗里的笑声是谁？', opts: ['苏晴——跳楼女孩的姐姐', '团团', '女孩的鬼魂', '彪子'], a: 0 },
    { q: '巴士为什么烧得那么干净？', opts: ['夹层里塞满了瓷器木箱刨成的刨木花', '鬼火', '油箱爆炸', '干冰助燃'], a: 0 },
    { q: '开哥为什么死也不肯下车？', opts: ['心虚又信鬼，认定团团被附身要引他下车送死', '车门被锁死了', '他睡着了', '他想把直播做完'], a: 0 }
  ],
  sides: {},
  timeline: [
    ['三个月前', '买下报废大巴，改成遥控驾驶，涂涂层、焊暗格、塞刨花；发帖造“幽灵巴士”传言', '—', '—', '—', '—'],
    ['一个月前', '—', '—', '—', '妹妹跳楼；出钱请顾阳查开哥', '和跳楼女孩有纠葛'],
    ['当天下午', '—', '做了温变美甲', '—', '—', '—'],
    ['上车', '遥控空调制冷，压住涂料', '坐开哥旁边', '晕车', '坐前排盯着开哥', '开直播'],
    ['第一次血字', '扶蛋仔靠窗，手掌捂热涂料显出“下车受死”，随即遥控抖车', '—', '撞到顾阳', '笑出了声', '吓坏了'],
    ['换座位', '和开哥换位，车里转暖，手印血字全现', '指甲变深', '—', '—', '以为团团被附身，躲到后面'],
    ['停站', '跟着众人下车，遥控巴士开向悬崖', '下车', '下车', '下车', '不肯下车，随车坠崖烧死']
  ],
  endings: {
    biao: { title: '幽灵巴士', text: '彪子没再辩解。他只说了一句：“他最怕鬼，我就让他见鬼。”\n\n警方找到了巴士的改造记录，车上少了避震器，到处是遥控改装的痕迹。\n\n“吞噬主播的幽灵巴士”没能成为都市传说。它只是一个人，用三个月时间，替一个他认定的冤魂讨了债。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n证据不足，一个月后人被放了出来。“吞噬主播的幽灵巴士”在网上越传越玄，每到深夜，总有人去山路上等那班车。' },
    none: { title: '悬案', text: '你们没有给出答案。\n\n洛叶说，那条山路上什么都没有。顾阳说，那才是最可怕的。' }
  },
  epilogues: [
    { role: 'su', text: G => G.pub.includes('f_su_laugh') ? '苏晴：她把妹妹的照片换成了自己的头像。委托费，她坚持付完了。' : '苏晴：她下车后就消失了，委托款照常到账。' },
    { role: 'tuan', text: () => '团团：她把那瓶温变指甲油扔了，再也没做过美甲。' }
  ],
  secrets: [
    { words: ['遥控', '刨花', '涂料', '干冰'], ok: ['c_remote', 'c_crates', 'c_ink', 'c_ice', 'c_shavings', 'd_ink', 'd_fire', 'd_cold', 'd_shake'] },
    { words: ['我妹妹', '是我请'], ok: ['c_sister', 'c_case', 'f_su_laugh', 'f_su_hire', 'd_laugh'] }
  ]
});
