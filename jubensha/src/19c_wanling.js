/* 《万灵血》（6 人）：原文 text/wl_*.txt。简写格式。
   元历千年祭天大典，圣皇死在后花园的树丛里，胸口插着一柄血剑。六部首各怀鬼胎，只有一个人捡到了那把剑。
   （原文的“密道滴水计时”等写在【其他信息】里，这里做成第二轮的现场线索。） */
SC_ORDER.push('wanling');
defineScript({
  id: 'wanling', title: '万灵血', sub: '祭天大典 · 血剑弑君', minutes: '50–70 分钟', crimeWord: '用血剑刺死圣皇的人',
  blurb: '元历一千年，祭天大典。申霸当场发难，城外战鼓齐鸣；观星楼上一发火球砸碎了祭台。混乱中圣皇逃进万灵殿，再被找到时，已死在后花园的树丛里，胸口插着一柄散着血光的剑。六部首里，有人造反、有人放炮、有人下毒、有人撒药——可那把剑，只有一个人捡到过。',
  victim: '圣皇', victimId: 'emperor', victimAlias: ['皇上', '陛下'], killer: 'bai', suspects: ['li', 'shen', 'guo', 'bai', 'bu', 'ding'],
  players: '1–2 名真人 + AI（共 6 名嫌疑人）',
  bg: 'wl_bg', truth: 'wl_truth',
  whereQ: '火球砸中祭台以后，你去了哪？几点在哪？', sawQ: '那段时间你在宫里看到或碰到了谁？', victimQ: '你和圣皇是什么关系？',
  detTitle: '大理寺卿', detBook: '你是大理寺卿。\n\n元历一千年一月十四日上午，圣皇在万灵殿外广场开坛祭天，六部首分坐祭台六方。申霸当场发难、发射信号弹，城外战鼓齐鸣；紧接着观星楼上飞来一颗火球，砸碎了祭台。圣皇在郭成护卫下逃进万灵殿。\n\n后来，圣皇被发现死在后花园一处隐蔽的树丛里，胸口插着一柄散着血光的剑。\n\n六部首：东南首李康、东王首申霸、东北首郭成、西王首白鸯、西北首布善、西南首丁鹫。只有凶手会说谎——其他人也许造了反、下了手，会隐瞒，但不会编造。',
  roles: {
    li: { name: '李康', seal: '康', title: '东南首', color: '#4a5d7a', book: 'wl_li', alias: ['东南首', '李'],
      intro: '东南首李康。乱起来的时候我去了万灵殿——圣皇的死，我也想知道真相。',
      voice: '自视甚高的东南首，说话傲慢、以自我为中心，提到白鸯时语气会软', dodge: ['本座的事，不劳你操心。', '无可奉告。'] },
    shen: { name: '申霸', seal: '申', title: '东王首，起兵发难者', color: '#3a3a3a', book: 'wl_shen', alias: ['东王首', '申'],
      intro: '东王首申霸。没错，是我起的兵——可圣皇不是我杀的。',
      voice: '嗜血好战的东王首，说话粗豪直接，被戳中时会拍案而起，处处护着白鸯', dodge: ['老子的事，轮不到你问。', '我在指挥军队。'] },
    guo: { name: '郭成', seal: '郭', title: '东北首，护驾的忠臣', color: '#2f5f4f', book: 'wl_guo', alias: ['东北首', '郭'],
      intro: '东北首郭成。我一直护着陛下……后来的事，我记不清了。',
      voice: '忠厚正直的老将，说话诚恳，提到自己记不清的那段时会痛苦地按着头', dodge: ['我记不清了……', '我一心护驾。'] },
    bai: { name: '白鸯', seal: '鸯', title: '西王首，羽神教领袖', color: '#a04848', book: 'wl_bai', alias: ['西王首', '白'],
      intro: '西王首白鸯。我一个弱女子，乱起来时只能躲进万灵殿。陛下他……真是太可怜了。',
      voice: '楚楚动人的西王首，说话柔弱可怜、爱示弱，眼神却很冷', dodge: ['我一个弱女子，什么都不知道。', '我一直躲着。'] },
    bu: { name: '布善', seal: '布', title: '西北首', color: '#6b4a2f', book: 'wl_bu', alias: ['西北首', '布'],
      intro: '西北首布善。我的兵是动了，可只是些老弱残兵。宫里的事，我不太清楚。',
      voice: '外表文静的西北首，说话轻声细语，骨子里透着嗜血', dodge: ['我在城外。', '这件事，我不便多说。'] },
    ding: { name: '丁鹫', seal: '丁', title: '西南首，年迈的智者', color: '#8a6a2a', book: 'wl_ding', alias: ['西南首', '丁老', '丁'],
      intro: '老朽丁鹫，西南首。一把年纪了，打打杀杀的事，老朽躲都来不及。',
      voice: '只求快活的老顽童，说话嬉皮笑脸、爱打哈哈，眼里精光一闪而过', dodge: ['老朽年纪大了，记不清咯。', '哈哈，这可难倒老朽了。'] }
  },
  planCaption: '万灵殿 · 元历一千年一月十四日',
  plan: { walls: [[.3, .33, .3, .62], [.6, .33, .6, .62]],
    rects: [[.03, .05, .3, .25, '祭台广场'], [.38, .05, .2, .2, '观星楼（宫墙外）'], [.03, .38, .25, .24, '九龙阁'], [.33, .38, .25, .24, '神将阁'], [.63, .38, .34, .56, '后花园'], [.03, .7, .25, .24, '惊阙阁']],
    labels: [[.3, .66, '密道：九龙阁→神将阁旁，神将阁→后花园', 10]] },
  spots: { c_altar: [.18, .2], c_cannon: [.48, .17], c_guards: [.155, .54], c_body: [.8, .72], c_map: [.155, .86] },
  clues: {
    c_body: { r: 1, title: '圣皇的遗体', text: '圣皇死在后花园一处隐蔽的树丛里，直接死因是胸口插着的一柄血剑——剑身散着蒙蒙血光。他身上还有一处带毒的伤口，毒量足以致死，但还没攻入心脉血液就停了：中毒到中剑，不超过十分钟。' },
    c_cannon: { r: 1, title: '观星楼顶', text: '观星楼顶有一座可以移动的炮台，炮口正对着已成废墟的祭台。' },
    c_altar: { r: 1, title: '祭台废墟', text: '祭台里有一些金色液体，据说是“龙脉灵液”，用途不明。' },
    c_guards: { r: 1, title: '九龙阁', text: '九龙阁里有几具龙字卫的尸体——龙字卫是禁军中武功最强的护卫。' },
    c_map: { r: 1, title: '宫中路程', text: '每个缺口都是一道门。从九龙阁到后花园走路要 10 分钟，从惊阙阁到后花园要 25 分钟。' },

    c_tunnel: { r: 2, scene: true, title: '两条密道', text: '九龙阁和神将阁各有一条逃生密道。九龙阁的机关许久没启动过；神将阁的机关全部启动过，满地暗箭，墙上的印子都很新。密道一旦打开，出入口都会开；入口要人主动关，出口在人走出后自动关。每次关上入口会启动滴水计时：九龙阁入口在 10:25 左右关过一次；神将阁入口在 10:30 和 10:36 各关过一次。' },
    c_liquid: { r: 2, scene: true, title: '龙脉灵液', text: '查过了：龙脉灵液没有任何实际用途，是皇室用来“聚气运”的，一年才凝成一滴，祭台里那些要积上百年。' },
    c_li_arms: { r: 2, owner: 'li', title: '李康的兵甲', text: '李康那里有各式各样奇怪的兵甲，大多用于战斗，覆盖几乎所有行当。他父母健在，一口浓重的东北口音。帝域住处还有一封密报：“部首，您要的东西已经调来，请派一支十人队来取。”', sus: { li: 1.5 } },
    c_shen_totem: { r: 2, owner: 'shen', title: '申家军的图腾', text: '申霸军队的图腾是一条黑龙。他屋里有一张帝域城郭地形图，各处安防标得极为缜密。', sus: { shen: 1.5 } },
    c_shen_paper: { r: 2, owner: 'shen', title: '一张旧纸', text: '一张很旧的纸，隐约能看清几个字：“城外龙气需要百人威能”。', sus: { shen: .5 } },
    c_bai_book: { r: 2, owner: 'bai', title: '《羽神教义》', text: '一本《羽神教义》，其中一句被红笔圈出：“非我教徒，其心必异。”', sus: { bai: 1 } },
    c_bai_map: { r: 2, owner: 'bai', title: '白鸯的地图', text: '一张和万灵殿很像的地图，在九龙阁和神将阁各标出一条通道：九龙阁的通往神将阁旁，神将阁的通往后花园。', sus: { bai: 1.5 } },
    c_bai_files: { r: 2, owner: 'bai', title: '五部的隐秘', text: '白鸯那里有另外五部的隐秘资料，其中西南和西北两部是空白的。', sus: { bai: .5 } },
    c_bu_letter: { r: 2, owner: 'bu', title: '布善的捷报', text: '“主，本月矿民新入三万五千七百人，消耗八千三百二十四人，人数巨大，收获颇丰，抵往常半年有余，特来报捷。999 年 12 月末”', sus: { bu: 1 } },
    c_bu_report: { r: 2, owner: 'bu', title: '冶炼报告', text: '一份报告，详细记着一种冶炼技术，还附了一种特殊剑鞘的炼法——普通剑鞘是木头或铁做的，不知这种有何用处。', sus: { bu: 1 } },
    c_bu_wound: { r: 2, owner: 'bu', title: '布善的伤', text: '布善身上有一处剑伤，非常新鲜。', sus: { bu: 1.5 } },
    c_guo_plan: { r: 2, owner: 'guo', title: '观星楼设计图', text: '郭成那里有观星楼的设计图，很精巧的一座塔楼，图上没有任何炮台的基座或炮口。另有几张帝域布防用的调兵书。', sus: { guo: 1 } },
    c_ding_powder: { r: 2, owner: 'ding', title: '一瓶粉末', text: '一瓶粉末，标着“疯痴草”。丁鹫的家谱上，却没有丁鹫的名字。', sus: { ding: 1.5 } }
  },
  facts: {
    f_li_ev: { who: 'li', text: '李康：乱起来以后我去了万灵殿，想找陛下' },
    f_li_920: { who: 'li', t: '10:20', text: '李康：10:20 我在九龙阁，圣皇和郭成带着龙字卫过来，我攻了上去，杀了几个护卫；他们从九龙阁的密道逃了' },
    f_li_bai: { who: 'bai', text: '李康：是白鸯告诉我，九龙阁有我需要的东西' },
    f_li_1035: { who: 'ding', t: '10:35', text: '李康：10:35 我在后花园撞上匆匆走过的丁鹫，提议分头找，他径直走了' },
    f_li_cannon: { who: 'li', text: '李康：观星楼顶的炮台是我放的', sus: { li: .5 } },
    f_li_sword: { who: 'shen', text: '李康：那柄血剑，就是当年那个黑甲人手里的剑' },
    f_shen_ev: { who: 'shen', text: '申霸：我发了信号弹，就回去指挥军队了' },
    f_shen_hide: { who: 'bai', t: '10:20', text: '申霸：白鸯告诉我神将阁有我需要的东西，我就去了，躲在角落里' },
    f_shen_1030: { who: 'guo', t: '10:30', text: '申霸：10:30 圣皇被发了疯的郭成追着砍，一脚把郭成踹飞，拍开机关钻进神将阁的密道；郭成爬起来就走了' },
    f_shen_1033: { who: 'shen', t: '10:33', text: '申霸：10:33 我打开机关追了进去，暗箭齐飞，我抽出血龙剑一路劈砍，最后剑被打飞了；10:40 我空着手冲出出口，撞上布善' },
    f_shen_bu: { who: 'bu', text: '申霸：布善找我要过三万平民' },
    f_guo_ev: { who: 'guo', text: '郭成：我一直护着陛下，后来的事记不清了' },
    f_guo_1020: { who: 'guo', t: '10:25', text: '郭成：火球砸下来，我护着陛下逃到九龙阁，李康攻了过来，我们钻进密道；10:25 出来碰到丁鹫，他朝我脸上撒了一把粉，我就什么都不记得了' },
    f_guo_bu: { who: 'bu', text: '郭成：布善没派他最强的苍狼军，只派了些老弱残兵' },
    f_bai_lie: { who: 'bai', text: '白鸯：乱起来以后我躲进万灵殿，一直待在殿里没出去' },
    f_bai_crack: { who: 'bai', t: '10:30', text: '白鸯：我是去过神将阁旁边的小屋躲着，听见里面打打杀杀就跑了，没进过神将阁' },
    f_bai_frame: { who: 'guo', t: '10:45', text: '白鸯：我看见郭成满身是血，提着一把发红光的剑往后花园去' },
    f_bu_ev: { who: 'bu', text: '布善：我在城外指挥军队' },
    f_bu_1040: { who: 'shen', t: '10:40', text: '布善：我追着圣皇进了万灵殿，跟丢了，绕到后花园；10:40 撞见申霸从里面冲出来，灰头土脸、两手空空，我没砍他' },
    f_bu_1045: { who: 'bu', t: '10:45', text: '布善：10:45 我在后花园找到圣皇，和他交手，挨了他一剑，也砍中他一刀；他往另一边逃了' },
    f_bu_blade: { who: 'bu', text: '布善：我的刀是陨铁打的，带毒；可毒要两个时辰才致命' },
    f_ding_ev: { who: 'ding', text: '丁鹫：老朽一把年纪，在殿里躲着' },
    f_ding_1025: { who: 'guo', t: '10:25', text: '丁鹫：10:25 我在九龙阁密道的出口等到圣皇和郭成，朝郭成撒了一把疯痴草，转身就跑' },
    f_ding_1035: { who: 'li', t: '10:35', text: '丁鹫：10:35 我到后花园，碰上李康，他提议分头找，我就走了' },
    f_ding_plot: { who: 'guo', text: '丁鹫：观星楼是我和白鸯设计让郭成建的，好让他背上“居心不良”的罪名' },
    f_ding_li: { who: 'li', text: '丁鹫：李康当年在宝物埋藏之地出现过，带走了宝书' },
    d_poison: { who: 'deduce', text: '推论：带毒的那一刀是布善砍的——他的刀带毒、身上有新剑伤；可毒还没攻心，人就中了剑', sus: { bu: -1.5 } },
    d_owner: { who: 'deduce', text: '推论：黑龙图腾，黑甲人手里的剑——血剑的主人是申霸', sus: { shen: 1.5 } },
    d_lost: { who: 'deduce', text: '推论：申霸冲出密道时两手空空——血剑丢在了神将阁的密道里', sus: { shen: -3 } },
    d_third: { who: 'deduce', text: '推论：神将阁入口 10:30 关一次是圣皇进去，10:33 申霸追进去；10:36 又关了一次——有第三个人进了密道，捡到了那把剑', sus: { bai: .5 } },
    d_lid: { who: 'deduce', text: '推论：10:35 李康和丁鹫在后花园碰面——他们不可能 10:36 在神将阁关上密道入口', sus: { li: -2, ding: -2 } },
    d_guo_mad: { who: 'deduce', text: '推论：郭成 10:25 被丁鹫撒了疯痴草，之后神志不清，被圣皇踹飞后就走了', sus: { guo: -2 } },
    d_plan: { who: 'deduce', text: '推论：是白鸯把李康和申霸分别引去九龙阁和神将阁——两条密道的入口；她手里正有一张标着这两条密道的地图', sus: { bai: 2.5 } },
    d_bai: { who: 'deduce', text: '推论：10:36 进神将阁密道捡起血剑、绕到后花园、把剑刺进圣皇胸口的——只能是白鸯', sus: { bai: 4 } }
  },
  topics: [{ id: 'sword', q: '那柄血剑，你见过吗？' }],
  topicScope: { sword: '那柄散着血光的剑：见没见过、是谁的、在哪见到、碰没碰过' },
  topicWords: { sword: /血剑|剑|血龙|黑甲/ },
  ans: {
    li: {
      where: [
        { when: P => P.brk('li', 'where'), kind: 'truth', say: '……好。10:20 我在九龙阁，圣皇和郭成带着龙字卫过来，我攻了上去，杀了几个护卫，可他们从九龙阁的密道逃了。我在宫里转来转去，10:35 到后花园，撞上丁鹫，提议分头找，他径直走了。我到最后也没找到陛下。', reveal: ['f_li_920', 'f_li_1035'] },
        { kind: 'evade', say: '乱起来以后我去了万灵殿，想找陛下。', reveal: ['f_li_ev'] }
      ],
      saw: [{ when: P => P.brk('li', 'where'), kind: 'truth', say: '10:35 在后花园碰到丁鹫，那老头走得很急。', reveal: ['f_li_1035'] },
        { kind: 'evade', say: '宫里乱成一团，谁顾得上看。' }],
      victim: [{ when: P => P.brk('li', 'victim') || P.has('c_li_arms'), kind: 'truth', say: '……观星楼顶的炮台是我放的。我要掌控自己的命，挡路的人都得死。', reveal: ['f_li_cannon'] },
        { kind: 'evade', say: '他是圣皇，我是东南首。' }],
      sword: [{ when: P => P.brk('li', 'sword') || P.has('c_shen_totem'), kind: 'truth', say: '……那把血剑，我认得。就是当年那个黑甲人手里的剑。', reveal: ['f_li_sword'] },
        { kind: 'evade', say: '没见过这样的剑。' }],
      about_bai: [{ when: P => P.brk('li', 'where'), kind: 'truth', say: '……是白鸯告诉我，九龙阁有我需要的东西。', reveal: ['f_li_bai'] },
        { kind: 'evade', say: '白鸯是个可怜的姑娘，别难为她。' }]
    },
    shen: {
      where: [
        { when: P => P.brk('shen', 'where'), kind: 'truth', say: '……行，老子认。白鸯说神将阁有我需要的东西，我就去躲在角落里。10:30，圣皇被发了疯的郭成追着砍，他一脚把郭成踹飞，拍开机关钻进了密道，郭成爬起来就走了。10:33 我打开机关追进去，里面暗箭乱飞，我抽出血龙剑一路劈，最后剑都被打飞了。10:40 我空着手冲出来，撞上了布善。', reveal: ['f_shen_hide', 'f_shen_1030', 'f_shen_1033'] },
        { kind: 'evade', say: '我发了信号弹，就回去指挥军队了。', reveal: ['f_shen_ev'] }
      ],
      saw: [{ when: P => P.brk('shen', 'where'), kind: 'truth', say: '我冲出密道的时候撞上布善，他举刀要砍，又收了回去。', reveal: ['f_bu_1040'] },
        { kind: 'truth', say: '说起来，布善找我要过三万平民，不知道拿去干什么。', reveal: ['f_shen_bu'] }],
      victim: [{ kind: 'truth', say: '他是我要推翻的人。这我不瞒着。' }],
      sword: [{ when: P => P.brk('shen', 'where'), kind: 'truth', say: '……那是我的血龙剑。在密道里被暗箭打飞了，我没顾上捡。' },
        { kind: 'evade', say: '一把剑而已，谁知道是谁的。' }]
    },
    guo: {
      where: [{ kind: 'truth', say: '火球砸下来，我护着陛下逃到九龙阁，李康攻了过来，我们钻进密道。10:25 出来，碰到丁鹫，他说是来护驾的，转手就朝我脸上撒了一把粉……之后的事，我什么都不记得了。', reveal: ['f_guo_1020'] }],
      saw: [{ kind: 'truth', say: '那天在祭台上，斥候报：布善也反了，可他没派最强的苍狼军，只派了些老弱残兵。', reveal: ['f_guo_bu'] }],
      victim: [{ kind: 'truth', say: '我郭家世代忠良，名将堂里供着我家先祖的牌位。我拼了命护着陛下。' }],
      sword: [{ kind: 'evade', say: '我……我不记得了。' }],
      about_ding: [{ kind: 'truth', say: '丁鹫！是他朝我撒的粉！', reveal: ['f_guo_1020'] }]
    },
    bai: {
      where: [
        { when: P => P.any('f_shen_hide', 'f_li_bai', 'c_bai_map'), kind: 'lie', say: '……我是去过神将阁旁边的小屋躲着。里面打打杀杀的，我一个弱女子吓得跑了，没进过神将阁。', reveal: ['f_bai_crack'] },
        { kind: 'lie', say: '乱起来以后我躲进了万灵殿，一直待在殿里，没出去过。', reveal: ['f_bai_lie'] }
      ],
      saw: [{ kind: 'lie', say: '我躲着，什么都没看见……' }],
      victim: [{ kind: 'lie', say: '陛下待我一直很好。' }],
      sword: [{ kind: 'lie', say: '那种煞气冲天的东西，我碰都不敢碰。' }]
    },
    bu: {
      where: [
        { when: P => P.brk('bu', 'where'), kind: 'truth', say: '……我追着圣皇进了万灵殿，跟丢了，绕到后花园。10:40 撞上申霸从里面冲出来，灰头土脸、两手空空，我没砍他。10:45 我在后花园找到圣皇，跟他交了手，挨了他一剑，也砍中他一刀。他往另一边逃了。', reveal: ['f_bu_1040', 'f_bu_1045'] },
        { kind: 'evade', say: '我在城外指挥军队。', reveal: ['f_bu_ev'] }
      ],
      saw: [{ when: P => P.brk('bu', 'where'), kind: 'truth', say: '10:40 申霸从密道出口冲出来，手里什么都没有。', reveal: ['f_bu_1040'] },
        { kind: 'evade', say: '我没留意。' }],
      victim: [{ when: P => P.has('c_bu_letter') || P.brk('bu', 'victim'), kind: 'truth', say: '……我反他，是为了让天下重新乱起来。乱了，才有我的机会。' },
        { kind: 'evade', say: '他是圣皇，我是西北首。' }],
      sword: [{ when: P => P.any('c_bu_wound', 'c_bu_report') || P.brk('bu', 'sword'), kind: 'truth', say: '……我的刀是陨铁打的，带毒。可那毒要两个时辰才要命——他身上那一刀是我砍的，胸口那一剑不是。', reveal: ['f_bu_blade'] },
        { kind: 'evade', say: '我的伤？打仗难免的。' }]
    },
    ding: {
      where: [
        { when: P => P.brk('ding', 'where'), kind: 'truth', say: '……嘿，老朽认了。10:25 我在九龙阁密道的出口等到圣皇和郭成，朝郭成撒了一把疯痴草，转身就跑。10:35 到后花园，碰上李康，他说分头找，老朽就走了——老朽这把老骨头，可打不过圣皇。', reveal: ['f_ding_1025', 'f_ding_1035'] },
        { kind: 'evade', say: '老朽一把年纪，在殿里躲着呢。', reveal: ['f_ding_ev'] }
      ],
      saw: [{ when: P => P.brk('ding', 'where'), kind: 'truth', say: '10:35 在后花园碰见李康，那小子杀气腾腾的。', reveal: ['f_ding_1035'] },
        { kind: 'evade', say: '老朽眼花，看不清喽。' }],
      victim: [{ when: P => P.brk('ding', 'victim'), kind: 'truth', say: '……观星楼，是老朽和白鸯设计让郭成建的，好让他背上“居心不良”的罪名。', reveal: ['f_ding_plot'] },
        { kind: 'evade', say: '老朽替陛下招贤纳士几十年喽。' }],
      sword: [{ kind: 'evade', say: '那种凶器，老朽可不敢碰。' }],
      about_li: [{ kind: 'truth', say: '李康啊……当年宝物埋藏的地方，他出现过，还带走了宝书。', reveal: ['f_ding_li'] }]
    }
  },
  show: {
    li: { c_guards: { when: P => P.has('c_li_arms'), say: '……龙字卫是我杀的。', brk: ['where'] }, f_guo_1020: { say: '……是，九龙阁那个是我。', brk: ['where'] }, c_li_arms: { say: '……', brk: ['victim'] }, c_shen_totem: { say: '黑龙……', brk: ['sword'] } },
    shen: { c_shen_totem: { say: '……', brk: ['where'] }, f_bu_1040: { say: '……没错，我是从那里冲出来的。', brk: ['where'] }, d_owner: { say: '……是我的剑。', brk: ['where'] } },
    bu: { c_bu_wound: { say: '……', brk: ['where', 'sword'] }, f_shen_bu: { say: '……', brk: ['victim'] }, c_bu_report: { say: '……', brk: ['sword'] } },
    ding: { c_ding_powder: { say: '……嘿嘿。', brk: ['where'] }, f_guo_1020: { say: '……那小子记性倒好。', brk: ['where'] }, f_li_1035: { say: '……是碰见过。', brk: ['where'] } },
    bai: {
      c_bai_map: { say: '这……这是我收着的旧图，没什么用的。' },
      d_third: { say: '10:36？宫里那么多人，凭什么是我？' },
      d_plan: { say: '我只是随口跟他们提了一句……' }
    }
  },
  contra: [
    { a: 'f_bai_lie', b: 'f_shen_hide', who: 'bai', add: 2.5, by: ['shen', 'li'], say: '是你让我去神将阁的。你说你一直躲在殿里？' },
    { a: 'f_bai_lie', b: 'f_li_bai', who: 'bai', add: 2.5, by: ['li', 'shen'], say: '是你告诉我九龙阁有我要的东西。你一直待在殿里，怎么知道九龙阁？' },
    { a: 'f_bai_crack', b: 'd_third', who: 'bai', add: 2, by: ['bu', 'guo'], say: '你说你在神将阁旁边的小屋——10:36 关上神将阁密道入口的人，离那儿最近的就是你。' },
    { a: 'f_bai_frame', b: 'd_guo_mad', who: 'bai', add: 2, by: ['guo', 'ding'], say: '郭成中了疯痴草、被圣皇踹飞就走了，他哪来的剑？你说你一直躲着，又是在哪看见他的？' }
  ],
  links: [
    { a: 'c_body', b: 'c_bu_wound', reveal: ['d_poison'] },
    { a: 'c_body', b: 'f_bu_1045', reveal: ['d_poison'] },
    { a: 'c_shen_totem', b: 'f_li_sword', reveal: ['d_owner'] },
    { a: 'f_shen_1033', b: 'f_bu_1040', reveal: ['d_lost'] },
    { a: 'c_tunnel', b: 'f_shen_1033', reveal: ['d_third'], by: ['shen', 'bu', 'guo'] },
    { a: 'c_tunnel', b: 'f_shen_1030', reveal: ['d_third'], by: ['shen', 'li'] },
    { a: 'f_li_1035', b: 'd_third', reveal: ['d_lid'] },
    { a: 'f_ding_1035', b: 'c_tunnel', reveal: ['d_lid'] },
    { a: 'f_ding_1025', b: 'f_shen_1030', reveal: ['d_guo_mad'] },
    { a: 'c_ding_powder', b: 'f_guo_1020', reveal: ['d_guo_mad'] },
    { a: 'f_shen_hide', b: 'f_li_bai', reveal: ['d_plan'], by: ['li', 'shen', 'guo'] },
    { a: 'c_bai_map', b: 'f_shen_hide', reveal: ['d_plan'], by: ['shen', 'bu'] },
    { a: 'c_bai_map', b: 'f_li_bai', reveal: ['d_plan'], by: ['li', 'ding'] },
    { a: 'c_cannon', b: 'c_guo_plan', brk: { li: ['victim'] } },
    { a: 'd_third', b: 'd_plan', reveal: ['d_bai'], say: false },
    { a: 'd_lid', b: 'd_lost', reveal: ['d_bai'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['guo', 'bu'], say: '陛下身上还有一处带毒的刀伤，可毒还没攻心，人就中了剑。' },
    { id: 'o2', who: ['ding', 'shen'], say: '观星楼顶的炮台正对着祭台。观星楼可是郭成督造的。' },
    { id: 'o3', who: ['bu', 'li'], say: '九龙阁死了好几个龙字卫。能杀龙字卫的，不是寻常人。' },
    { id: 'o4', who: ['shen', 'guo'], say: '那柄血剑煞气冲天，不是陛下的佩剑。是谁带进宫的？' },
    { id: 'p1', r: 2, when: P => P.has('c_tunnel', 'f_shen_1033') && !P.has('d_third'), who: ['bu', 'guo', 'shen'], say: '10:30 陛下进了神将阁密道，10:33 申霸追进去丢了剑；10:36 入口又关了一次——还有第三个人进去过。', reveal: ['d_third'] },
    { id: 'p2', r: 2, when: P => P.has('d_third') && P.any('d_plan', 'd_lid') && !P.has('d_bai'), who: ['li', 'shen', 'guo', 'bu', 'ding'], say: '李康和丁鹫 10:35 在后花园，郭成疯了；是你把他们俩引到两条密道口，你手里还有密道图——捡起那把剑的，是你，白鸯。', reveal: ['d_bai'] },
    { id: 'p3', r: 2, when: P => P.has('c_bu_wound') && !P.brk('bu', 'where'), who: ['guo', 'shen'], show: { to: 'bu', id: 'c_bu_wound' } },
    { id: 'p4', r: 2, when: P => P.has('c_shen_totem') && !P.brk('shen', 'where'), who: ['li', 'bu'], show: { to: 'shen', id: 'c_shen_totem' } },
    { id: 'p5', r: 2, when: P => P.has('c_ding_powder') && !P.brk('ding', 'where'), who: ['guo', 'li'], show: { to: 'ding', id: 'c_ding_powder' } }
  ],
  rebut: [
    { cut: 'd_third', say: '10:36 关门的，凭什么就是我？宫里乱成那样，谁都可能进去！', counter: '李康和丁鹫 10:35 在后花园，申霸在密道里，布善在后花园，郭成疯了——10:36 能在神将阁关门的，只剩躲在神将阁旁边的你。', counterWhen: P => P.any('d_lid', 'f_bai_crack') },
    { cut: 'd_plan', say: '我只是随口跟他们提了一句，他们自己要去的，跟我有什么关系？', counter: '随口一提，偏偏一个去了九龙阁密道口、一个去了神将阁密道口？你手里那张图上，标的就是这两条密道。', counterWhen: P => P.has('c_bai_map') }
  ],
  frame: { say: '有件事我一直不敢说……我躲着的时候，看见郭成满身是血，提着一把发红光的剑往后花园去了。观星楼也是他造的。', reveal: ['f_bai_frame'], push: { guo: 2 } },
  questions: [
    { q: '圣皇的致命伤是什么？', opts: ['胸口那一剑（血剑）', '布善那一刀上的毒', '观星楼的炮击', '龙字卫倒戈'], a: 0 },
    { q: '血剑本来是谁的？', opts: ['申霸', '李康', '郭成', '布善'], a: 0 },
    { q: '血剑是怎么从申霸手里到凶手手里的？', opts: ['申霸在神将阁密道里被暗箭打飞了剑，凶手 10:36 进去捡到', '申霸亲手交给凶手', '凶手从申霸房里偷的', '剑一直在后花园'], a: 0 },
    { q: '观星楼顶的炮台是谁放的？', opts: ['李康', '郭成', '丁鹫', '申霸'], a: 0 },
    { q: '郭成为什么记不清 10:25 之后的事？', opts: ['丁鹫朝他撒了疯痴草', '他被炮火震晕了', '他被李康打伤了', '他在说谎'], a: 0 },
    { q: '圣皇身上带毒的那一刀是谁砍的？', opts: ['布善', '李康', '申霸', '丁鹫'], a: 0 }
  ],
  sideText: { li: '保护白鸯，别让她被投出去', shen: '保护白鸯，别让她被投出去', guo: '洗清观星楼的冤屈', bu: '隐瞒陨铁刀的秘密', ding: '隐瞒你和白鸯陷害郭成的事' },
  sides: {
    li: G => G.verdict !== 'bai',
    shen: G => G.verdict !== 'bai',
    guo: G => G.pub.includes('f_ding_plot') || G.pub.includes('d_guo_mad'),
    bu: G => !G.pub.includes('f_bu_blade'),
    ding: G => !G.pub.includes('f_ding_plot')
  },
  timeline: [
    ['祭天', '在座位上', '当场发难，发信号弹', '冲上祭台护驾', '坐在正西', '城外起兵（只派残兵）', '坐在西南', '登上祭台'],
    ['火球', '（炮台是他放的）去九龙阁', '去神将阁，躲在角落', '把陛下推下祭台，护着逃进万灵殿', '溜进万灵殿，去神将阁旁的小屋', '被掀飞，追进万灵殿，跟丢', '溜进万灵殿', '逃进万灵殿'],
    ['10:20', '在九龙阁攻上去，杀了几个龙字卫', '神将阁角落', '和陛下钻进九龙阁密道', '小屋里听见神将阁有人走动', '在宫里绕路', '去九龙阁密道出口等着', '钻进九龙阁密道'],
    ['10:25', '在宫里转', '神将阁角落', '出密道，被丁鹫撒了疯痴草，发疯', '小屋', '绕路', '朝郭成撒疯痴草，转身就跑', '被发疯的郭成追砍'],
    ['10:30', '在宫里转', '看见陛下踹飞郭成、钻进神将阁密道', '被踹飞，爬起来走了', '听见喊杀声和石门声', '绕路', '往后花园走', '钻进神将阁密道（入口关）'],
    ['10:33', '—', '追进密道，暗箭里血剑被打飞', '—', '悄悄走进神将阁', '—', '—', '密道里'],
    ['10:35', '在后花园撞见丁鹫', '密道里', '—', '进密道，捡到血剑（10:36 入口关）', '—', '在后花园碰到李康，走开', '—'],
    ['10:40', '找人', '空手冲出出口，撞上布善', '—', '拿着剑退出来，绕路去后花园', '在后花园撞见空手的申霸，没砍他', '—', '—'],
    ['10:45', '找人', '回去指挥作战', '—', '绕路', '找到陛下交手，互相砍中，陛下逃走', '—', '中了毒刀，逃进树丛'],
    ['10:50', '没找到，作罢', '—', '—', '到后花园，循着血迹找到陛下，把血剑刺进他胸口', '负伤逃走', '—', '遇害']
  ],
  endings: {
    bai: { title: '万灵血', text: '白鸯被带走时，嘴里念着羽神教义：“非我教徒，其心必异。”\n\n她不是最能打的那个，也不是最狠的那个。她只是把李康送去九龙阁，把申霸送去神将阁，再在别人打完之后，捡起地上那把剑。\n\n一千年的圣皇时代，结束在一个“弱女子”的手里。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n新皇登基那天，羽神教的教众站满了万灵殿外的广场。白鸯站在最前面，笑得楚楚可怜。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n六部各自回到封地，万灵大陆重新陷入了纷乱。' }
  },
  epilogues: [
    { role: 'li', text: G => G.pub.includes('f_li_cannon') ? '李康：观星楼的炮台被查到了他头上。他到最后都不肯说一句白鸯的不是。' : '李康：他回到东南，把那些兵甲锁进了库房。' },
    { role: 'shen', text: G => G.pub.includes('f_shen_1033') ? '申霸：起兵谋反，罪无可赦。他只问了一句：我的剑呢？' : '申霸：他的血龙剑，再也没找回来。' },
    { role: 'guo', text: G => G.pub.includes('f_ding_plot') ? '郭成：观星楼的冤屈洗清了，郭家的牌位依旧供在名将堂里。' : '郭成：他背着“居心不良”的罪名，被削去了东北首的位置。' },
    { role: 'bu', text: G => G.pub.includes('f_bu_blade') ? '布善：陨铁矿的事被翻了出来，“消耗”的八千多条人命，有人要他偿还。' : '布善：他的矿还在挖，每个月都在“报捷”。' },
    { role: 'ding', text: G => G.pub.includes('f_ding_plot') ? '丁鹫：老顽童笑着认了罪，说这辈子值了。' : '丁鹫：没人知道他到底姓不姓丁。' }
  ],
  secrets: [
    { words: ['炮台是我', '放的炮'], ok: ['f_li_cannon'] },
    { words: ['血龙剑', '我的剑'], ok: ['f_shen_1033', 'd_owner'] },
    { words: ['疯痴草', '撒了一把粉'], ok: ['c_ding_powder', 'f_ding_1025', 'f_guo_1020'] },
    { words: ['陨铁', '毒刀'], ok: ['f_bu_blade', 'd_poison'] },
    { words: ['密道图', '两条密道'], ok: ['c_bai_map', 'c_tunnel'] },
    { words: ['设计让郭成', '陷害郭成'], ok: ['f_ding_plot'] },
    { words: ['黑甲人'], ok: ['f_li_sword'] },
    { words: ['宝书'], ok: ['f_ding_li'] }
  ]
});
