/* 《江夏劫》：原文 text/jx_*.txt。简写格式。游戏版复盘 text/jx_game.txt（truthGame），原作解析 jx_truth 折叠参考。
   元历 1742 年千机宴，千机阁阁主娄万智被杀、尸骨成灰，通天楼被炸。毒、炸药、高温火枪都用上了——致命的只有一颗钢珠。
   2026-12 按 audit/jiangxia.md 改：
   · 补了原作人物本里写明、原数据缺的物证：卧室开着的后窗（康的仆人翻窗逃走）、娄万智给康家和李家的威胁信（动机）。
   · 无辜者的回避句不再含假话；秦世今分段开口；康天寿的谎话分三层（咬死 → 被秦拆穿后退一步 → 崩溃），每层都有能撞破的证据。
   · 推理链：d_gun → d_li_door / d_far（远处开枪）；d_trade → d_trade2（卖家是李三）→ d_kgun（买的是远射火枪）；d_motive / d_flood（动机）→ d_kang。
   · 时间统一：14:55 枪响（李开元到门口），15:00 爆炸。 */
SC_ORDER.push('jiangxia');
defineScript({
  id: 'jiangxia', title: '江夏劫', sub: '千机宴 · 古风架空', minutes: '45–60 分钟',
  blurb: '元历 1742 年，江夏五大势力齐聚千机宴。下午三点，一声巨响，千机阁通天楼化为废墟，阁主娄万智的卧室也被震塌——人不见了，只剩一堆亮晶晶的骨灰和一块烧黑的阁主金牌。五方来客里，有人恨他入骨，有人怕他开口，有人早就备好了手段……只有真凶会说谎。',
  victim: '娄万智', victimId: 'lou', victimAlias: ['阁主', '娄阁主'], killer: 'kang', suspects: ['li', 'bai', 'kang', 'shen', 'qin'],
  bg: 'jx_bg', truth: 'jx_truth', truthGame: 'jx_game', nightTitle: '千机宴当日下午',
  crimeWord: '杀死娄万智的真凶',
  whereQ: '千机宴那天下午两点半到三点，你在哪？去过后院吗？', sawQ: '那天下午你在后院看到或听到了什么？', victimQ: '你和娄万智是什么关系？有什么恩怨？',
  detTitle: '五族共推的仲裁使', detBook: '你是五大势力共同推举的仲裁使。五族早有约定：千机宴上出了事，由仲裁使查清，各家须配合问话和搜查。\n\n元历 1742 年 10 月 9 日，千机阁一年一度的千机宴。下午三点，后院一声巨响，千机阁重地通天楼化为废墟，旁边阁主娄万智的卧室也被震塌。人们冲过去时，阁主不见了，只在废墟旁找到一堆亮晶晶的骨灰。\n\n背景：江夏贼寇横行，李家掌管机械与军火，为江夏军提供攻城弩、投石车、连发弩；近年洛水一带上游涝、下游旱，饥荒瘟疫不断。\n\n在场五位与千机阁有牵扯的人。只有凶手会说谎——其他人或许各怀杀心、各藏秘密，会隐瞒，但不会编造。要弄清的不只是谁开的枪：骨灰是谁烧的、楼是谁炸的、那碗药为什么没要命、凶手图什么。',
  roles: {
    li: { name: '李开元', seal: '李', sex: 'm', title: '李家族长，江夏军统帅', color: '#4a5d7a', book: 'jx_li', alias: ['李族长', '李家', '李统帅'],
      intro: '在下李开元，江夏军统帅。今天这一声炸响，差点要了我的命。',
      introStrong: '我是江夏军统帅李开元。谁想往李家身上泼脏水，先问问我手底下的兵答不答应！',
      introMislead: '李开元。我只提醒一句：后院那只摔碎的药碗，总有个主人。',
      voice: '军人出身的族长，说话干脆、带着火药味；被冤枉时嗓门变大、爱用军中粗话', dodge: ['这事我现在不便多说。', '军务机密，无可奉告。'] },
    bai: { name: '白凤儿', seal: '白', sex: 'f', title: '白家族长，羽神教圣女', color: '#8a4a6a', book: 'jx_bai', alias: ['圣女', '白族长', '白家'],
      intro: '我是羽神教圣女、白家族长白凤儿。羽神在上，千机阁今日之劫，是天意。',
      introStrong: '本座行事，只向羽神交代。谁敢污蔑羽神教，自有天罚。',
      introMislead: '本座只说一句：今日之劫，是有人逆天而行。机械造得再精，也挡不住羽神降罚。',
      voice: '高傲的圣女，自称“本座”，说话端庄、句句不离羽神；提到娄万智时语气发冷', dodge: ['羽神的事，凡人不必知道。', '本座无可奉告。'] },
    kang: { name: '康天寿', seal: '康', sex: 'm', title: '康家族长，以乐善好施闻名', color: '#a04848', book: 'jx_kang', alias: ['康族长', '康家', '康大善人'],
      intro: '老夫康天寿。阁主是江夏少有的明白人，竟遭此横祸，老夫痛心啊。',
      introStrong: '老夫康天寿，赈了几十年的灾，江夏谁人不知？今天谁要往老夫身上泼脏水，老夫倒要听听凭什么。',
      introMislead: '老夫只说一句：大家冲到废墟边上时，灰头土脸坐在那儿的，可是李族长。',
      voice: '和蔼的大善人，自称“老夫”，说话慈眉善目、爱讲百姓疾苦；被逼急了说话变短、变冷，开始反问', dodge: ['老夫一心向善，不问这些。', '这个老夫就不清楚了。'] },
    shen: { name: '神农济', seal: '神', sex: 'm', title: '神农族族长，神医', color: '#2f5f4f', book: 'jx_shen', alias: ['神农族', '神医', '神族长'],
      intro: '神农济，行医之人。今日来赴宴，没想到要来收尸。',
      introStrong: '神农济。医者见惯生死，诸位想问什么，尽管问。',
      introMislead: '我只说一句：骨灰亮成那样，不是寻常的火能烧出来的。',
      voice: '清高的神医，说话淡漠、爱打机锋，对生死看得很轻', dodge: ['医者只管治病。', '天机不可泄露。'] },
    qin: { name: '秦世今', seal: '秦', sex: 'm', title: '千机阁副阁主', color: '#6b4a2f', book: 'jx_qin', alias: ['副阁主', '秦副阁主'],
      intro: '我是千机阁副阁主秦世今，今日宴会由我主持。阁主出了事，千机阁会给各位一个交代。',
      introStrong: '我是千机阁副阁主秦世今。今日之事，千机阁必会查个水落石出，谁也别想敷衍过去。',
      introMislead: '秦世今。我只提醒诸位：今日宴席上中途离席的，不止一位。',
      voice: '温文尔雅的副阁主，说话周到圆融、滴水不漏；说到康文时会下意识替他开脱', dodge: ['千机阁的事，恕难奉告。', '这件事，容我改日再答。'] }
  },
  idle: {
    li: ['这一仗打得，比江夏军守城还乱。', '要我说，查案跟打仗一样，先摸清谁在哪。'],
    bai: ['羽神在看。', '凡人的争吵，羽神听得见。'],
    kang: ['唉，今年洛水两岸的百姓又难熬了。', '诸位别急，慢慢说，慢慢说。'],
    shen: ['人死如灯灭。', '急什么，死人又不会跑。'],
    qin: ['诸位稍安，千机阁会有交代。', '茶凉了，我让人再换一壶。']
  },
  finals: {
    li: [{ kind: 'truth', say: '我李开元手上不干净，这我不否认；可娄万智不是我杀的。证据会说话。' }, { kind: 'evade', say: '该说的我都说了，诸位自己判断。' }],
    bai: [{ kind: 'truth', say: '羽神在上，本座没有杀他。' }, { kind: 'evade', say: '本座无话可说，羽神自有公断。' }],
    kang: [{ kind: 'lie', say: '老夫行善一辈子，问心无愧。诸位再想想，谁家才造得出那样的东西？' }, { kind: 'lie', say: '老夫没杀人。诸位好好想想，到底谁的话前后对不上。' }],
    shen: [{ kind: 'truth', say: '人不是我杀的。该说的我都说了，诸位自己判断。' }, { kind: 'evade', say: '医者不争口舌。' }],
    qin: [{ kind: 'truth', say: '阁主不是我害的。千机阁会给诸位一个交代。' }, { kind: 'evade', say: '我无话可说。' }]
  },
  planCaption: '千机阁 · 千机宴当日下午',
  plan: { walls: [[.36, .1, .36, .44], [.36, .56, .36, .9]],
    rects: [[.03, .1, .3, .8, '前厅（千机宴）'], [.39, .1, .58, .8, '后院'], [.44, .2, .22, .3, '阁主卧室'], [.71, .2, .22, .3, '通天楼'], [.83, .58, .12, .18, '假山']],
    labels: [[.355, .5, '出入口', 10], [.665, .3, '窗', 10]] },
  planAreas: [
    [.03, .1, .33, .9, null, '前厅的宴席照常摆着——谁中途离席，问问主持宴会的副阁主。'],
    [.335, .44, .385, .56, null, '后院的出入口。下午进出后院的人，多半在这里打过照面——可以问问。'],
    [.66, .22, .705, .48, null, '阁主卧室朝后院的那面墙。第二轮可以深入调查。'],
    [.83, .58, .95, .76, null, '后院的假山，离卧室有好一段距离。第二轮可以深入调查。']
  ],
  spots: { c_blood: [.55, .38], c_center: [.82, .38], c_bowl: [.46, .7], c_li_sit: [.6, .62], c_bones: [.73, .7] },
  clues: {
    c_bowl: { r: 1, title: '摔碎的药碗', text: '后院有一个摔碎的药碗，里面的药渣经检查没有毒，只是有些药性相克。' },
    c_bones: { r: 1, title: '骨灰和金牌', text: '娄万智不见了。离废墟不远处有一大堆亮晶晶的骨灰，里面翻出一块熏得焦黑的金牌，写着“千机阁”——只有阁主才有，材质特殊，不惧水火。' },
    c_blood: { r: 1, title: '卧室里的血', text: '清理废墟时，在娄万智卧室原来的位置发现一滩溅射状的血迹。' },
    c_li_sit: { r: 1, title: '坐在废墟边的人', text: '大家冲到废墟边上时，李开元正灰头土脸地坐在那里。', sus: { li: 1 } },
    c_center: { r: 1, title: '爆炸中心', text: '爆炸正中心是通天楼，楼已夷平；三丈外的阁主卧室被震塌。' },

    c_ball: { r: 2, scene: true, title: '废墟里的钢珠', text: '卧室废墟中发现一颗钢珠，拍去灰尘，上面沾着血迹和脑浆。' },
    c_window: { r: 2, scene: true, title: '卧室开着的后窗', text: '卧室塌了半边，朝后院的窗框还在，窗扇是从里面推开的。窗台上有一个新鲜的泥脚印，窗外的草被一路踩倒，通向远处的假山。' },
    c_plaque: { r: 2, scene: true, title: '一块牌匾', text: '通天楼的废墟里，翻出一块牌匾，写着：“江夏陨，西门开。”' },
    c_li_letter: { r: 2, owner: 'li', title: '李家下属的回信（工匠与图纸）', text: '李开元身上的一封书信：“工匠家人已经安顿好，设计图纸也全部烧毁，确保万事妥当，望族长知悉。”', sus: { li: 1.5 } },
    c_li_threat: { r: 2, owner: 'li', title: '千机阁给李家的信', text: '千机阁写给李开元的信：“再不遣散匪帮，下一次千机宴上，李家的脏事便公之于天下。”', sus: { li: .5 } },
    c_kang_letter: { r: 2, owner: 'kang', title: '康家搜出的密约（信末三个点）', text: '康家搜出一封信：“月圆之夜，三江湖畔，财至货出 ...”（信末是三个点。）', sus: { kang: 1.5 } },
    c_kang_threat: { r: 2, owner: 'kang', title: '娄万智给康家的信', text: '千机阁主写给康天寿的信，只有一句：“还百姓安宁，否则谁也藏不住你的丑事。”', sus: { kang: .5 } },
    c_bai_herb: { r: 2, owner: 'bai', title: '白家的“圣草”', text: '白家种着一片药田，白家人说是圣草。医师鉴定后发现只是一种稀有的幻草，点燃吸食会致幻。', sus: { bai: .5 } },
    c_bai_letter: { r: 2, owner: 'bai', title: '白家搜出的信（必死无疑）', text: '一封书信：“元历 1742 年 10 月 6 日：最后一剂药已交到千机阁厨子手里，三日之后宴上饮酒，娄万智必死无疑。”', sus: { bai: 2 } },
    c_shen_map: { r: 2, owner: 'shen', title: '千机阁地图', text: '神农济那里有一份千机阁的详细地图，通天楼的位置被圈了出来。', sus: { shen: 1.5 } },
    c_shen_letter: { r: 2, owner: 'shen', title: '神农族的运货信（神仙草）', text: '一封信：“神仙草已经全部采收完成，正在运往家族途中。”', sus: { shen: .5 } },
    c_qin_poem: { r: 2, owner: 'qin', title: '磨损的旧信', text: '一封磨损得很厉害、却被保存得很好的书信：“昔日繁华子，安陵与龙阳。”', sus: { qin: .5 } },
    c_qin_book: { r: 2, owner: 'qin', title: '《毒经》', text: '秦世今那里有一本《毒经》，记载着各式各样毒药的配法。', sus: { qin: 1.5 } }
  },
  facts: {
    f_li_ev: { who: 'li', title: '李开元：爆炸时人在后院', text: '李开元：听见爆炸时我人就在后院，之前去了哪不想细说' },
    f_li_2250: { who: 'li', t: '14:50', title: '李开元：两点五十在出入口撞上神农济', text: '李开元：两点五十我进后院，在出入口迎面撞上神农济带着神农族的人出来' },
    f_li_shot: { who: 'li', t: '14:55', title: '李开元：在门口听见一声“砰”', text: '李开元：两点五十五前后我走到阁主门口，听见一声微弱的“砰”，像枪声；敲门没人应，里面却有动静；推门进去，前厅没人，刚要绕到屏风后，就炸了，我扑出了门' },
    f_li_burn: { who: 'li', t: '15:00', title: '李开元：尸体是我烧的', text: '李开元：三点爆炸后，我看见娄万智躺在不远处，额头正中一个血窟窿——一看就是李家火枪打的。我怕说不清，就用自己带的高温火枪把他烧成了灰', sus: { li: 1 } },
    f_li_plan: { who: 'li', title: '李开元：本想伪造涅槃神迹烧死他', text: '李开元：娄万智处处和李家作对。我本想用新造的高温火枪伪造白家的“涅槃神迹”，把他烧死在千机宴上', sus: { li: .5 } },
    f_li_ball: { who: 'li', title: '李开元：这是李家燧火枪的钢珠', text: '李开元：这是李家新式燧火枪的钢珠，能远射数百步，就是枪声大。这批货不该流到外面', sus: { li: .5 } },
    f_li_kang: { who: 'li', title: '李开元：康家买的机械能搬走一座山', text: '李开元：康家常从李家买走大量搬沙运土的机械，说是农用，数量多到能搬走一座山' },
    f_li_san: { who: 'li', title: '李开元：信末三个点是李三的习惯', text: '李开元：信末尾那三个点……是我们李家仓库总管李三写信的习惯' },
    f_bai_ev: { who: 'bai', title: '白凤儿：行踪不向凡人交代', text: '白凤儿：本座去了哪里，用不着向凡人交代' },
    f_bai_240: { who: 'bai', t: '14:40', title: '白凤儿：两点四十送了一碗补药', text: '白凤儿：两点四十我去卧室探望他，送了一碗补药；他检查过没毒才喝下。我出门把药碗摔了，就回了前厅' },
    f_bai_poison: { who: 'bai', title: '白凤儿：两年来在他饮食里下药', text: '白凤儿：我买通千机阁的厨子，两年来在他饮食里加药，今天那碗是最后一剂，只等宴上饮酒为引', sus: { bai: .5 } },
    f_bai_shame: { who: 'bai', title: '白凤儿：两年前被骗去侍奉他', text: '白凤儿：两年前大长老说羽神有命，让我去侍奉他。事后他大笑，说“回去告诉大长老，你们的事我不会泄露”，把我赶了出来' },
    f_shen_ev: { who: 'shen', title: '神农济：走开过一阵', text: '神农济：宴席上人来人往，我也走开过一阵' },
    f_shen_bomb: { who: 'shen', t: '14:30', title: '神农济：通天楼的炸药是我埋的', text: '神农济：两点半我进后院直奔通天楼，手下杀了看守，埋好炸药，两点四十点上引线——能烧二十分钟', sus: { shen: 1 } },
    f_shen_bai: { who: 'bai', t: '14:40', title: '神农济：看见白凤儿摔碗', text: '神农济：两点四十我在后院看见白凤儿从一间屋子里出来，挥手摔碎了一个碗' },
    f_shen_li: { who: 'li', t: '14:50', title: '神农济：出后院时撞上李开元', text: '神农济：两点五十我出后院时，在出入口迎面撞上了李开元' },
    f_shen_why: { who: 'shen', title: '神农济：娄万智要揭神农族和康家的勾当', text: '神农济：娄万智密信说知道了我和康家的勾当，要在千机宴上公之于众；康文说千机阁的情报都在通天楼，毁了它他就口说无凭', sus: { shen: .5 } },
    f_shen_kw: { who: 'shen', title: '神农济：康文离不开神仙草', text: '神农济：神仙草能让人离不开它。康家那位年轻的大长老康文，就是这样替神农族办事的' },
    f_qin_ev: { who: 'qin', title: '秦世今：一直在前厅主持宴会', text: '秦世今：我一直在前厅主持宴会' },
    f_qin_poison: { who: 'qin', title: '秦世今：在阁主的酒壶里下了药', text: '秦世今：今天上午我在阁主专用的酒壶里下了药——不致命，只会让人神智尽失', sus: { qin: .5 } },
    f_qin_kw: { who: 'qin', t: '14:40', title: '秦世今：康文说康族长今天可能动手', text: '秦世今：两点四十康家来人，我出去迎，只见到了康文。康文说康族长和阁主结了冤仇，今天可能会动手' },
    f_qin_left: { who: 'qin', t: '14:40', title: '秦世今：康天寿一到就往后院去了', text: '秦世今：门房说，两点四十康族长一进门就打听阁主在哪，带着随从往后院去了，一直到爆炸都没回席' },
    f_qin_bai: { who: 'bai', title: '秦世今：两年前白凤儿在阁主房里大闹', text: '秦世今：两年前白凤儿在阁主房里大吵大闹，被阁主赶了出去' },
    f_kang_lie: { who: 'kang', title: '康天寿：一直在前厅，没去过后院', text: '康天寿：老夫一直在前厅和宾客叙话，没去过后院' },
    f_kang_crack: { who: 'kang', title: '康天寿：去后院没找到人就回来了', text: '康天寿：老夫是去后院找过阁主，想说说赈灾的事；没找到人，就回前厅了' },
    f_kang_friend: { who: 'kang', title: '康天寿：和阁主交情很好', text: '康天寿：阁主是江夏少有的明白人，老夫和他交情很好' },
    f_kang_grain: { who: 'kang', title: '康天寿：那是收粮的信', text: '康天寿：这是收粮的信，三江湖畔交粮，有什么问题？' },
    f_kang_ball: { who: 'kang', title: '康天寿一眼认出钢珠是李家的', text: '康天寿：钢珠？那是李家的东西，跟老夫有什么关系', sus: { kang: 1 } },
    f_kang_lisan: { who: 'kang', title: '康天寿：不认识什么李三', text: '康天寿：李三？老夫不认识什么李三' },
    f_kang_rumor: { who: 'kang', title: '康天寿：信里的“丑事”是有人造谣', text: '康天寿：阁主信里说的“丑事”，是有人在他面前嚼老夫的舌根' },
    f_kang_frame: { who: 'kang', t: '14:55', title: '康天寿：看见李开元朝窗户举枪', text: '康天寿：两点五十五左右，老夫在后院看见李开元朝阁主的窗户举起一把古怪的枪' },
    d_gun: { who: 'deduce', title: '推论：娄万智是被火器打穿头颅死的', text: '推论：卧室里溅射状的血、沾着血和脑浆的钢珠——娄万智是被火器打穿头颅而死的，不是炸死、也不是烧死' },
    d_burn: { who: 'deduce', title: '推论：尸体是李开元用高温火枪烧的', text: '推论：能把人烧成亮晶晶骨灰的，是李开元新造的高温火枪——尸体是他烧的', sus: { li: 1 } },
    d_bomb: { who: 'deduce', title: '推论：炸药冲着通天楼的情报去', text: '推论：炸药冲着通天楼去，要毁的是千机阁藏在楼里的情报，卧室只是被波及', sus: { shen: -1.5 } },
    d_slow: { who: 'deduce', title: '推论：白凤儿的毒不是死因', text: '推论：白凤儿那碗是慢性毒的最后一剂，还差宴上饮酒为引才发作；人没等到开席就死在卧室里——毒不是死因', sus: { bai: -2 } },
    d_qin: { who: 'deduce', title: '推论：秦世今的药不是死因', text: '推论：秦世今下在酒壶里的药只会让人失智、不会致命，娄万智又是被枪打穿了头——这药不是死因', sus: { qin: -2 } },
    d_li_door: { who: 'deduce', title: '推论：枪响时李开元在门外', text: '推论：枪响时李开元站在门外、还在敲门，屋里有动静却没人应——开枪的人不在门口；李开元是听到枪声后才进的门', sus: { li: -2.5 } },
    d_far: { who: 'deduce', title: '推论：枪是从窗外远处打进来的', text: '推论：卧室后窗从里面推开、窗台留着新泥脚印——子弹是从窗外远处打进来的；屋里另有一个人把阁主引到窗前，事后翻窗跑了', sus: { li: -1 } },
    d_trade: { who: 'deduce', title: '推论：康家有一笔见不得光的买卖', text: '推论：明面上的农具生意之外，康家还在城外湖边和人“财至货出”——有一笔见不得光的买卖', sus: { kang: 1 } },
    d_trade2: { who: 'deduce', title: '推论：康家暗中和李三做买卖', text: '推论：信末三个点是李家仓库总管李三的习惯——康家那笔见不得光的买卖，卖家是李家的仓库总管', sus: { kang: 2 } },
    d_kgun: { who: 'deduce', title: '推论：康家从李三手里买的是远射火枪', text: '推论：钢珠出自李家新式燧火枪，能远射数百步；康家暗中从李三手里买的“货”，就是这种枪', sus: { kang: 2.5 } },
    d_motive: { who: 'deduce', title: '推论：康天寿有仇，案发时去了后院', text: '推论：康天寿和阁主结了仇；他一到会场就打听阁主、往后院去，爆炸前一直没回席——他有杀机，也有时间', sus: { kang: 2 } },
    d_flood: { who: 'deduce', title: '推论：“丑事”是康家堵洛水造天灾', text: '推论：康家买的搬沙机械多得能搬走一座山，洛水却上游涝、下游旱——娄万智信里的“丑事”，就是康家堵洛水造天灾、抬粮价', sus: { kang: 1.5 } },
    d_herb: { who: 'deduce', title: '推论：“羽神之命”是大长老借幻草设的局', text: '推论：白家的“圣草”只是幻草——所谓面见羽神、羽神命她侍奉千机阁主，都是大长老借幻草设的局' },
    d_kang: { who: 'deduce', title: '推论：杀死娄万智的是康天寿', text: '推论：杀死娄万智的是康天寿——开枪的人在远处，用的是能远射的李家火枪，而康天寿有这把枪的来路、有灭口的理由', sus: { kang: 4 } }
  },
  topics: [{ id: 'secret', q: '娄万智手里有没有你的把柄？' }, { id: 'gun', q: '你见过这种钢珠、或者能打这么远的火器吗？', when: P => P.has('c_ball') }],
  topicScope: { secret: '娄万智掌握的他（或他家族）的把柄、威胁信，以及他为此做过的准备', gun: '火器、钢珠、燧火枪、高温火枪的来历和下落，谁有、谁见过' },
  topicWords: { gun: /火枪|火器|钢珠|燧|枪/, secret: /把柄|威胁|密信|丑事|秘密|要挟/ },
  ans: {
    li: {
      where: [
        { when: P => P.brk('li', 'where') && P.any('d_gun', 'd_burn'), kind: 'truth', say: '……好，我全说。两点五十我进的后院，迎面撞上神农济带着人出来。两点五十五前后我走到阁主门口，听见一声很轻的“砰”，像是枪响。我敲门没人应，里面有动静，就推门进去——前厅没人，我刚要绕到屏风后面，就炸了，我扑出了门。等烟尘落定，我看见娄万智躺在不远处，额头正中一个血窟窿——那是李家火枪打的，我一眼就认得。我跳进黄河也洗不清，干脆抽出自己带的新火枪，把他烧成了灰。人不是我杀的，我进门之前他就中枪了。', reveal: ['f_li_2250', 'f_li_shot', 'f_li_burn'] },
        { when: P => P.brk('li', 'where'), kind: 'crack', say: '……行，我是进了后院。两点五十进去的，迎面撞上神农济带着人出来。两点五十五前后我走到阁主门口，听见一声很轻的“砰”，像是枪响。我敲门没人应，里面有动静，就推门进去——前厅没人，我刚要绕到屏风后面，就炸了，我扑出了门。后面的事，我不想多说。', reveal: ['f_li_2250', 'f_li_shot'] },
        { kind: 'evade', say: '那天下午我走动过几处，听见爆炸的时候人就在后院——之前的事，容我想想再说。', reveal: ['f_li_ev'] }
      ],
      saw: [{ when: P => P.brk('li', 'where'), kind: 'truth', say: '两点五十在后院出入口碰到神农济一行人，彼此点了点头。', reveal: ['f_li_2250'] },
        { kind: 'evade', say: '后院的事……容我想想再说。' }],
      victim: [{ when: P => P.brk('li', 'victim'), kind: 'truth', say: '……他处处跟李家作对。我让人造了一种高温火枪，本想伪造白家的“涅槃神迹”，在千机宴上烧死他。可我还没动手，他就已经死了。', reveal: ['f_li_plan'] },
        { kind: 'evade', say: '千机阁和李家，向来不对付。' }],
      secret: [{ when: P => P.has('c_li_threat'), kind: 'truth', say: '……他写信逼我遣散手底下的一些人，不然就在千机宴上把李家的事抖出去。别的，我不想多说。' },
        { kind: 'evade', say: '他那种人，谁身上没被他记几笔？' }],
      gun: [{ when: P => P.brk('li', 'gun') || P.has('f_li_ball'), kind: 'truth', say: '……这是李家新式燧火枪的钢珠，能打几百步远，就是枪声大。这批货不该流到外面！是怎么流出去的，我也想知道。', reveal: ['f_li_ball'] },
        { kind: 'evade', say: '钢珠？李家造的东西多了，我得仔细看看再说。' }],
      about_kang: [{ when: P => P.brk('li', 'about_kang'), kind: 'truth', say: '康家常从李家买走大量搬沙运土的机械，说是农用，数量多得能搬走一座山。还有这封信末尾的三个点……那是我们李家仓库总管李三写信的习惯！', reveal: ['f_li_kang', 'f_li_san'] },
        { when: P => P.round === 2, kind: 'truth', say: '康家常从李家买走大量搬沙运土的机械，说是农用，数量多得能搬走一座山。我赚我的钱，没多问。', reveal: ['f_li_kang'] },
        { kind: 'evade', say: '康家和李家有些生意往来，买卖而已，我不多问。' }],
      about_bai: [{ kind: 'truth', say: '白家天天在讲坛上骂李家的机械招灾，害得我好些地方生意难做。我能说她什么好？' }]
    },
    bai: {
      where: [
        { when: P => P.brk('bai', 'where'), kind: 'truth', say: '……两点四十我去卧室探望他，送了一碗补药。他多疑，验过没毒才喝。我出门就把那碗摔了，回了前厅。', reveal: ['f_bai_240'] },
        { kind: 'evade', say: '本座去了哪里，用不着向凡人交代。羽神会看着一切。', reveal: ['f_bai_ev'] }
      ],
      saw: [{ kind: 'evade', say: '本座不屑于留意旁人。' }],
      victim: [{ when: P => P.brk('bai', 'victim'), kind: 'truth', say: '……两年前，大长老说羽神有命，要我去侍奉他。事后他大笑，说“回去告诉大长老，你们的事我不会泄露”，就把我赶了出来。他侮辱的是羽神。', reveal: ['f_bai_shame'] },
        { kind: 'evade', say: '他的事，本座不愿再提。' }],
      secret: [{ when: P => P.has('c_bai_letter') || P.brk('bai', 'secret'), kind: 'truth', say: '……我买通了千机阁的厨子，两年来在他饮食里加药。今天那碗补药是最后一剂，只要宴上饮酒为引，他就会无声无息地死去。可他没等到喝酒。', reveal: ['f_bai_poison'] },
        { kind: 'evade', say: '羽神教的事，轮不到外人过问。' }],
      gun: [{ kind: 'truth', say: '羽神教不碰凡人的火器。本座没见过。' }],
      about_li: [{ kind: 'truth', say: '李家的机械蛊惑人心，让世人以为能操控天地。羽神迟早降罪。' }],
      about_qin: [{ kind: 'evade', say: '千机阁的人，本座一个也不愿多谈。' }]
    },
    shen: {
      where: [
        { when: P => P.brk('shen', 'where'), kind: 'truth', say: '……行医的人也会杀人。两点半我进后院直奔通天楼，手下解决了看守，埋好炸药，两点四十点上引线，能烧二十分钟。我要毁的是通天楼，不是他的卧室。', reveal: ['f_shen_bomb'] },
        { kind: 'evade', say: '宴席上人来人往，我也走开过一阵。去了哪儿，我现在不想说。', reveal: ['f_shen_ev'] }
      ],
      saw: [{ when: P => P.brk('shen', 'where'), kind: 'truth', say: '两点四十在后院，我看见白凤儿从一间屋子里出来，挥手摔碎了一个碗。我等她走了才跟着出去，两点五十在出入口撞见了李开元。', reveal: ['f_shen_bai', 'f_shen_li'] },
        { kind: 'evade', say: '看见什么也未必作数。医者只信自己验过的东西。' }],
      victim: [{ kind: 'evade', say: '千机阁主手眼通天，和神农族谈不上交情。' }],
      secret: [{ when: P => P.brk('shen', 'secret'), kind: 'truth', say: '……他给我寄了密信，说知道了我和康家的勾当，要在千机宴上公之于众。康文说千机阁的情报都藏在通天楼，毁了它，他就口说无凭。地图也是康文给的。', reveal: ['f_shen_why'] },
        { kind: 'evade', say: '神农族的事，不劳费心。' }],
      gun: [{ kind: 'truth', say: '我是行医的，枪炮的事不懂。' }],
      about_kang: [{ when: P => P.has('f_shen_why'), kind: 'truth', say: '我和康家的事已经说了。康家到底在外面做了什么，康文从来不肯告诉我。' },
        { kind: 'evade', say: '康家的事，问康家去。' }],
      about_bai: [{ when: P => P.brk('shen', 'where'), kind: 'truth', say: '圣女？我在后院看见她摔了一个碗。别的我不知道。', reveal: ['f_shen_bai'] },
        { kind: 'evade', say: '圣女的事，我不便多嘴。' }]
    },
    qin: {
      where: [
        { when: P => P.brk('qin', 'where'), kind: 'truth', say: '两点四十康家来人，我出去迎时没见着康族长；后来门房告诉我，康族长一进门就打听阁主在哪，带着随从往后院去了，一直到爆炸都没回席。我自己一直在前厅主持宴会。', reveal: ['f_qin_ev', 'f_qin_left'] },
        { kind: 'evade', say: '我一直在前厅主持宴会，迎来送往，脱不开身。', reveal: ['f_qin_ev'] }
      ],
      saw: [{ kind: 'truth', say: '我一直在前厅，只记得两点半白家圣女到了，两点四十康家来人……后院的事，我不知道。' }],
      victim: [{ kind: 'evade', say: '阁主赏识我，提拔我做了副阁主。别的，恕我不便多说。' }],
      secret: [{ when: P => P.has('c_qin_book') || P.brk('qin', 'secret'), kind: 'truth', say: '……今天上午，我在阁主专用的酒壶里下了药。不致命，只会让人神智尽失——他知道的太多了，我只想让他闭嘴，不想要他的命。', reveal: ['f_qin_poison'] },
        { kind: 'evade', say: '千机阁的事，恕难奉告。' }],
      gun: [{ kind: 'truth', say: '千机阁只收消息，不碰兵器。这样的东西我没见过。' }],
      about_kang: [{ when: P => P.brk('qin', 'about_kang'), kind: 'truth', say: '……两点四十康家来人，我出去迎，只见到了康文。康文跟我说，康族长和阁主结了冤仇，今天可能会动手。他只是提醒我一句。', reveal: ['f_qin_kw'] },
        { kind: 'evade', say: '康家来人时我出去迎过。别的，我不便议论。' }],
      about_bai: [{ kind: 'truth', say: '两年前她在阁主房里闹过一场，被阁主赶了出去。她平日那么高傲，那一回我印象很深。', reveal: ['f_qin_bai'] }]
    },
    kang: {
      where: [
        { when: P => P.has('d_kang'), kind: 'crack', say: '……你们、你们拿一个仓库伙计的三个点就定老夫的罪？老夫赈过多少灾，救过多少人！' },
        { when: P => P.any('f_qin_left', 'f_qin_kw'), kind: 'lie', tip: '被秦世今说破后退一步', say: '……老夫是去后院找过阁主，想跟他说说赈灾的事。没找到人，就回前厅了。', reveal: ['f_kang_crack'] },
        { kind: 'lie', tip: '原文推荐：先咬死没去过后院', say: '老夫一直在前厅和各位叙话，没去过后院。', reveal: ['f_kang_lie'] },
        { when: () => false, kind: 'truth', confess: 1, tip: '等于认罪', say: '……是老夫让仆人把他引到窗前的。那一枪，是老夫开的。' }
      ],
      saw: [
        { when: P => P.has('d_far'), kind: 'crack', say: '……后院？老夫什么都没看见！什么窗户、什么脚印，老夫一概不知！' },
        { kind: 'lie', say: '前厅热闹得很，老夫没注意什么。' }
      ],
      victim: [
        { when: P => P.has('d_kang'), kind: 'crack', say: '老夫……老夫跟他是有过节，可有过节的又不止老夫一个！' },
        { when: P => P.any('c_kang_threat', 'f_qin_kw'), kind: 'lie', say: '……是有些误会，为赈灾的事拌过几句嘴，算不上冤仇。' },
        { kind: 'lie', say: '阁主是江夏少有的明白人，老夫和他交情很好。', reveal: ['f_kang_friend'] }
      ],
      secret: [
        { when: P => P.has('d_flood'), kind: 'crack', say: '……洛水是天灾！老天爷的事，也要算到老夫头上？' },
        { when: P => P.has('c_kang_threat'), kind: 'lie', tip: '被搜出娄万智的来信时用', say: '阁主信里说的“丑事”，是有人在他面前嚼老夫的舌根。老夫行得正。', reveal: ['f_kang_rumor'] },
        { kind: 'lie', say: '老夫一辈子乐善好施，能有什么把柄？' }
      ],
      gun: [
        { when: P => P.has('d_kgun'), kind: 'crack', say: '……李家的东西，老夫怎么会有！谁看见老夫拿枪了？' },
        { kind: 'lie', say: '老夫只懂锄头犁耙，火器那种东西，见都没见过。' }
      ],
      about_li: [{ kind: 'lie', say: '李族长？生意上的朋友罢了，老夫买过他几件农具。' }],
      about_shen: [{ kind: 'evade', say: '神医妙手，老夫向来敬重。别的就不清楚了。' }],
      about_qin: [{ kind: 'evade', say: '副阁主年轻有为，宴会办得周到。' }]
    }
  },
  show: {
    li: {
      c_li_letter: { say: '……这封信，我可以解释。', brk: ['victim'] },
      c_li_sit: { say: '我是在那里，那又怎样？', brk: ['where'] },
      f_shen_li: { say: '……是，我进了后院。', brk: ['where'] },
      d_burn: { say: '……好，我认，尸体是我烧的，可人不是我杀的！', brk: ['where'] },
      c_kang_letter: { say: '这三个点……', brk: ['about_kang'] },
      c_ball: { say: '……这钢珠，我认得。', brk: ['gun'] },
      c_li_threat: { say: '……这封信的事，我不想多说。', brk: ['secret'] }
    },
    bai: {
      c_bai_letter: { say: '……', brk: ['secret', 'where'] },
      f_shen_bai: { say: '……那碗是我摔的。', brk: ['where'] },
      f_qin_bai: { say: '……', brk: ['victim'] },
      c_bai_herb: { say: '圣草……是幻草？那我看到的羽神……', brk: ['victim'] },
      c_bowl: { say: '一只碗而已，摔了便摔了。' }
    },
    shen: {
      c_shen_map: { say: '……地图是别人给的。', brk: ['secret'] },
      f_li_2250: { say: '……是，我从后院出来。', brk: ['where'] },
      f_shen_why: { when: P => P.has('c_shen_letter'), say: '……神仙草是好药，也是好绳子。', reveal: ['f_shen_kw'] },
      c_shen_letter: { when: P => P.has('f_shen_why'), say: '……神仙草是好药，也是好绳子。', reveal: ['f_shen_kw'] },
      c_center: { say: '通天楼不过两层，几包药就够了——我是说，换作谁都一样。' }
    },
    qin: {
      c_qin_book: { say: '……', brk: ['secret'] },
      f_kang_lie: { say: '……康族长既然这么说，我不得不讲一句。', brk: ['where'] },
      c_qin_poem: { say: '……这是故人的诗，与此案无关。你们要问康家的事，我说便是。', brk: ['about_kang'] },
      d_slow: { say: '……宴上饮酒为引？', brk: ['secret'] }
    },
    kang: {
      c_kang_letter: { say: '这是收粮的信，三江湖畔交粮，有什么问题？', reveal: ['f_kang_grain'] },
      c_kang_threat: { say: '阁主信里说的“丑事”，是有人在他面前嚼老夫的舌根。老夫行得正。', reveal: ['f_kang_rumor'] },
      c_ball: { say: '钢珠？那是李家的东西，跟老夫有什么关系。', reveal: ['f_kang_ball'] },
      f_li_san: { say: '李三？老夫不认识什么李三。', reveal: ['f_kang_lisan'] },
      f_qin_left: { say: '老夫……老夫是去后院找过阁主，想说说赈灾的事，没找到人就回来了。那又怎样？', reveal: ['f_kang_crack'] },
      f_qin_kw: { say: '康文那孩子说话没轻没重……' },
      d_trade: { say: '康家和李家做的都是农具买卖，光明正大。' },
      c_window: { say: '窗户开着有什么稀奇，许是阁主自己推开透气的。' },
      d_flood: { say: '……洛水是天灾！老天爷的事，也要算到老夫头上？' },
      d_kang: { say: '……荒唐！老夫赈了一辈子灾！' }
    }
  },
  contra: [
    { a: 'f_kang_lie', b: 'f_qin_left', who: 'kang', add: 3, by: ['qin', 'li'], say: '门房说你一进门就打听阁主、往后院去了，一直没回席。你不是说一直在前厅、没去过后院吗？' },
    { a: 'f_kang_crack', b: 'f_qin_left', who: 'kang', add: 2, by: ['qin', 'shen'], say: '你说没找到人就回了前厅，可门房说你一直到爆炸都没回席——这段时间你在后院做什么？' },
    { a: 'f_kang_friend', b: 'c_kang_threat', who: 'kang', add: 2, by: ['li', 'qin'], say: '交情很好？阁主写给你的信里说“谁也藏不住你的丑事”——这是交情很好的人会写的话？' },
    { a: 'f_kang_friend', b: 'f_qin_kw', who: 'kang', add: 1.5, by: ['shen', 'bai'], say: '你说和阁主交情很好，可你们康家的大长老亲口说，你和阁主结了冤仇。' },
    { a: 'f_kang_grain', b: 'f_li_san', who: 'kang', add: 2, by: ['li', 'qin'], say: { li: '收粮的信？信末三个点是我家仓库总管李三的习惯——我的仓库总管什么时候改卖粮了？', _: '收粮的信？信末三个点是李家仓库总管李三的习惯——李家的仓库总管什么时候改卖粮了？' } },
    { a: 'f_kang_lisan', b: 'd_trade2', who: 'kang', add: 1.5, by: ['li', 'shen'], say: '你说不认识李三，可你那封信就是李三写的。' },
    { a: 'f_kang_rumor', b: 'd_flood', who: 'kang', add: 1.5, by: ['shen', 'li'], say: '有人嚼舌根？你买的机械能搬走一座山，洛水偏偏上游涝、下游旱——这也是舌根嚼出来的？' },
    { a: 'f_kang_frame', b: 'f_li_shot', who: 'kang', add: 2, by: ['li', 'shen'], say: { li: '枪响时我正在门口敲门，后来进屋差点被炸死——要是我在窗外开的枪，我还敲什么门、进什么屋？', _: '李开元说枪响时他正在门口敲门，后来进屋差点被炸死——要是他在窗外开的枪，他还敲什么门、进什么屋？' } },
    { a: 'f_kang_frame', b: 'f_kang_lie', who: 'kang', add: 2, by: ['qin', 'bai'], say: '你说你一直在前厅，又说在后院看见李开元举枪——你到底在哪？' }
  ],
  links: [
    { a: 'c_ball', b: 'c_blood', reveal: ['d_gun'] },
    { a: 'c_ball', b: 'c_bones', reveal: ['d_gun'] },
    { a: 'd_gun', b: 'f_li_plan', reveal: ['d_burn'], by: ['bai', 'shen', 'qin'] },
    { a: 'c_bones', b: 'f_li_plan', reveal: ['d_burn'], by: ['bai', 'shen', 'qin'] },
    { a: 'f_shen_why', b: 'c_center', reveal: ['d_bomb'] },
    { a: 'f_shen_bomb', b: 'c_center', reveal: ['d_bomb'] },
    { a: 'c_center', b: 'c_shen_map', brk: { shen: ['where'] } },
    { a: 'f_bai_poison', b: 'c_bowl', reveal: ['d_slow'] },
    { a: 'f_bai_poison', b: 'd_gun', reveal: ['d_slow'] },
    { a: 'c_bowl', b: 'c_bai_letter', brk: { bai: ['secret'] } },
    { a: 'f_shen_bai', b: 'c_bowl', brk: { bai: ['where'] } },
    { a: 'f_bai_240', b: 'c_bowl', brk: { bai: ['secret'] } },
    { a: 'c_bai_herb', b: 'f_bai_shame', reveal: ['d_herb'] },
    { a: 'c_qin_book', b: 'f_qin_poison', reveal: ['d_qin'] },
    { a: 'f_qin_poison', b: 'd_gun', reveal: ['d_qin'] },
    { a: 'f_li_shot', b: 'c_ball', reveal: ['d_li_door'] },
    { a: 'f_li_shot', b: 'd_gun', reveal: ['d_li_door'] },
    { a: 'f_li_shot', b: 'c_window', reveal: ['d_li_door'] },
    { a: 'c_window', b: 'c_ball', reveal: ['d_far'] },
    { a: 'c_window', b: 'd_gun', reveal: ['d_far'] },
    { a: 'c_kang_letter', b: 'f_li_kang', reveal: ['d_trade'], by: ['li', 'bai'] },
    { a: 'c_kang_letter', b: 'f_li_san', reveal: ['d_trade2'], by: ['li', 'qin', 'shen'] },
    { a: 'd_trade', b: 'f_li_san', reveal: ['d_trade2'], by: ['li', 'qin'] },
    { a: 'f_li_ball', b: 'd_trade2', reveal: ['d_kgun'], by: ['li', 'shen'] },
    { a: 'f_kang_ball', b: 'd_trade2', reveal: ['d_kgun'], by: ['li', 'qin'] },
    { a: 'f_qin_kw', b: 'f_qin_left', reveal: ['d_motive'], by: ['li', 'bai', 'shen'] },
    { a: 'c_kang_threat', b: 'f_qin_left', reveal: ['d_motive'], by: ['li', 'bai', 'shen'] },
    { a: 'f_li_kang', b: 'c_kang_threat', reveal: ['d_flood'], by: ['shen', 'li'] },
    { a: 'd_kgun', b: 'd_far', reveal: ['d_kang'], say: false },
    { a: 'd_kgun', b: 'd_li_door', reveal: ['d_kang'], say: false },
    { a: 'd_motive', b: 'd_far', reveal: ['d_kang'], say: false },
    { a: 'd_flood', b: 'd_far', reveal: ['d_kang'], say: false },
    { a: 'd_trade2', b: 'd_li_door', reveal: ['d_kang'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['shen', 'qin'], say: '亮晶晶的骨灰，还有阁主的金牌……人怎么会烧成这样？爆炸可烧不出这种灰。' },
    { id: 'o2', who: ['qin', 'bai'], say: '卧室那滩血是溅射状的，不像压出来的，倒像被什么东西猛地打中。' },
    { id: 'o3', who: ['bai', 'kang'], say: '大家赶到的时候，李开元已经灰头土脸地坐在废墟边了。这么巧？' },
    { id: 'o4', who: ['li', 'shen'], say: '后院那个摔碎的药碗是谁的？药渣没毒，只是药性相克。' },
    { id: 'p1', r: 2, when: P => P.has('c_ball') && !P.has('d_gun'), who: ['li', 'qin', 'shen'], say: '钢珠上有血和脑浆——阁主是被火器打穿了头。', reveal: ['d_gun'] },
    { id: 'p2', r: 2, when: P => P.has('c_kang_threat') && P.any('d_burn', 'd_li_door') && !P.has('f_li_kang'), who: ['shen', 'qin', 'bai'], ask: { to: 'li', topic: 'about_kang' } },
    { id: 'p3', r: 2, when: P => P.any('d_li_door', 'd_far') && P.any('d_kgun', 'd_trade2') && P.any('d_motive', 'd_flood') && !P.has('d_kang'), who: ['li', 'qin', 'shen'], say: '开枪的人在远处，枪是李家的；康家暗中跟李家的仓库总管做买卖，又跟阁主有仇——是康天寿。', reveal: ['d_kang'] }
  ],
  rebut: [
    { cut: 'd_trade2', say: '三个点谁不会画？李家仓库总管写字什么习惯，老夫怎么知道。“财至货出”说的是收粮，三江湖畔交粮，有什么稀奇？', counter: '收粮要偷偷摸摸约在城外湖边、“财至货出”？信末三个点偏偏是李三的习惯——这笔买卖见不得光。', counterWhen: P => P.has('f_li_san') },
    { cut: 'd_motive', say: '康文那孩子说话没轻没重。老夫离开会场，是去后院找阁主商量赈灾的事。', counter: '商量赈灾要瞒着所有人溜进后院？你一开始还说自己一直在前厅。', counterWhen: P => P.has('f_kang_lie') }
  ],
  frame: { say: '有件事老夫本不想说。两点五十五左右，老夫在后院看见李开元朝阁主的窗户举起了一把古怪的枪。那是李家的东西，你们也都知道。', reveal: ['f_kang_frame'], push: { li: 2 } },
  questions: [
    { q: '娄万智真正的死因是什么？', opts: ['被火枪的钢珠打穿头颅', '被炸死', '被烧成灰', '慢性毒药发作'], a: 0 },
    { q: '是谁把尸体烧成了骨灰？为什么？', opts: ['李开元，怕李家火枪的伤口让自己说不清', '神农济，毁尸灭迹', '白凤儿，伪造涅槃神迹', '康天寿，嫁祸李家'], a: 0 },
    { q: '通天楼为什么会爆炸？', opts: ['神农济埋了炸药，要毁掉千机阁的情报', '李家的火药走火', '白凤儿的“羽神之火”', '康天寿埋的炸药'], a: 0 },
    { q: '康家那封信末尾的三个点是什么意思？', opts: ['李家仓库总管李三的记号——康家的“货”是从他那里买的', '省略的粮价', '暗号“三江湖”', '没有意义'], a: 0 },
    { q: '白凤儿那碗补药为什么没要了娄万智的命？', opts: ['还差宴上饮酒为引，他在那之前就被枪杀了', '药被秦世今换掉了', '娄万智验出了毒没喝', '神农济给他服了解药'], a: 0 },
    { q: '枪响时，李开元在门外听到屋里的“动静”是谁？', opts: ['康天寿的仆人：把阁主引到开着的窗前，听见敲门翻窗逃走', '秦世今', '白凤儿的手下', '李开元自己的随从'], a: 0 },
    { q: '娄万智握着康家的什么把柄？', opts: ['康家用李家的机械堵洛水造天灾、抬粮价', '康家私通西潦', '康家偷税漏税', '康家囤积军火'], a: 0 },
    { q: '牌匾“江夏陨，西门开”说明千机阁是什么？', opts: ['千机阁暗中图谋倾覆江夏，为“西门”开路', '江夏官府的耳目', '羽神教的分支', '李家的产业'], a: 0 }
  ],
  sideText: { li: '查清娄万智为什么处处和李家作对（千机阁的真面目）', bai: '发现大长老隐瞒的秘密', shen: '查清康家是怎么引起“天灾”的', qin: '查清娄万智和白凤儿两年前的矛盾' },
  sides: {
    li: G => G.pub.includes('c_plaque'),
    bai: G => G.pub.includes('d_herb'),
    shen: G => G.pub.includes('d_flood'),
    qin: G => G.pub.includes('f_bai_shame')
  },
  timeline: [
    ['上午', '—', '—', '—', '—', '在阁主专用的酒壶里下药', '在卧室休息，身体已很虚弱'],
    ['14:30', '—', '到会场', '—', '进后院直奔通天楼，手下杀了看守，埋炸药', '前厅主持宴会', '在卧室'],
    ['14:40', '—', '给阁主送最后一剂“补药”，出门摔了碗，回前厅', '带着持枪的仆人到会场，打听到阁主在后院，溜进后院', '点上引线（烧 20 分钟），看见白凤儿摔碗', '出去迎康家，只见到康文', '验过没毒，喝下补药'],
    ['14:50', '揣着高温火枪进后院，在出入口撞见神农济', '前厅', '在远处用枪上的瞄准镜找阁主', '出后院，在出入口撞见李开元', '前厅', '—'],
    ['14:55', '走到阁主门口，听见“砰”的一声；敲门，里面有动静；推门进屋', '前厅', '仆人把阁主引到开着的窗前，康天寿远远一枪打穿他的头；仆人听见敲门，翻窗逃走', '—', '前厅', '中枪身亡'],
    ['15:00', '绕向屏风时爆炸，扑出门外', '听见爆炸', '往回走时听见爆炸', '—', '听见爆炸', '卧室被震塌'],
    ['爆炸后', '看见尸体额头的枪伤，用高温火枪把尸体烧成骨灰，坐在废墟边', '—', '混回人群', '—', '—', '尸骨成灰']
  ],
  endings: {
    kang: { title: '江夏劫', text: '康天寿被押走的时候，嘴里还念着百姓疾苦。\n\n那一天，千机宴上有慢性毒药、失智之药、整整一座楼的炸药和一把能把人烧成灰的火枪——真正要了娄万智性命的，是一颗从李家仓库里偷运出来的钢珠。\n\n洛水上游那些搬沙的机械，后来被一台台拆了下来。\n\n而那块“江夏陨，西门开”的牌匾，提醒着所有人：千机阁本身，也不是为江夏而生。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n康天寿在江夏广场上开仓放粮，百姓跪了一地，喊他“康大善人”。\n\n洛水的上游，水还是那样涝，下游还是那样旱。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n五大势力各自回去，千机阁再也没有办过千机宴。' }
  },
  epilogues: [
    { role: 'li', text: G => G.pub.includes('f_li_burn') ? '李开元：毁尸的事传开，李家的名声一落千丈。他回去第一件事，是把仓库总管李三抓了起来。' : '李开元：那把高温火枪，他亲手熔了。' },
    { role: 'bai', text: G => G.pub.includes('d_herb') ? '白凤儿：她回到白家，第一次当着全族的面质问大长老——羽神，真的存在吗？' : '白凤儿：她依旧是羽神教的圣女，只是再也不去看那片“圣草”了。' },
    { role: 'shen', text: G => (G.pub.includes('f_shen_bomb') ? '神农济：炸楼的事认了，神农族在百丈原闭门谢客。' : '神农济：通天楼的灰烬里，再也找不到神农族的任何把柄。') + (G.pub.includes('d_flood') ? '他终于明白，那几年的“天灾”是怎么来的。' : '') },
    { role: 'qin', text: G => G.pub.includes('f_qin_poison') ? '秦世今：他辞去副阁主，带着那封旧信离开了江夏。' : '秦世今：他成了千机阁新的阁主。那封“安陵与龙阳”的信，一直压在枕下。' }
  ],
  confess: /(?<![不没]是?)(?:是)?(?:老夫|我)(?:亲手)?(?:杀|害死|毒死|打死|开的枪|开枪打|下的手|干的)|(?<![不没])(?:人|枪)是(?:老夫|我)(?!没|不)|(?<![不没])是(?:老夫|我)开的|(?:老夫|我)(?:让|叫|派)(?:仆人|随从)/,
  secrets: [
    { words: ['烧成了灰', '烧成灰', '高温火枪'], ok: ['f_li_burn', 'f_li_plan', 'd_burn'] },
    { words: ['侍奉', '处子'], ok: ['f_bai_shame'] },
    { words: ['厨子', '最后一剂'], ok: ['f_bai_poison', 'c_bai_letter'] },
    { words: ['炸药', '引线', '埋炸药', '埋好'], ok: ['f_shen_bomb', 'd_bomb'] },
    { words: ['神仙草'], ok: ['c_shen_letter', 'f_shen_kw'] },
    { words: ['酒壶', '失智', '神智尽失'], ok: ['f_qin_poison', 'd_qin'] },
    { words: ['康文'], ok: ['f_qin_kw', 'f_shen_why'] },
    { words: ['李三'], ok: ['f_li_san', 'd_trade2'] },
    { words: ['西门'], ok: ['c_plaque'] },
    { words: ['丑事', '堵洛水', '造天灾'], ok: ['c_kang_threat', 'd_flood'] },
    { words: ['仆人', '翻窗'], ok: ['c_window', 'd_far'] },
    { words: ['匪帮'], ok: ['c_li_threat'] },
    { words: ['幻草'], ok: ['c_bai_herb', 'd_herb'] },
    { words: ['燧火枪', '远射'], ok: ['f_li_ball', 'd_kgun'] }
  ]
});
