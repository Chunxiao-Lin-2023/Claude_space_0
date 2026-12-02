/* 《江夏劫》：原文 text/jx_*.txt。简写格式。
   元历 1742 年千机宴，千机阁阁主娄万智被杀、尸骨成灰，通天楼被炸。毒、炸药、高温火枪都用上了——致命的只有一颗钢珠。 */
SC_ORDER.push('jiangxia');
defineScript({
  id: 'jiangxia', title: '江夏劫', sub: '千机宴 · 古风架空', minutes: '45–60 分钟',
  blurb: '元历 1742 年，江夏五大势力齐聚千机宴。下午三点，一声巨响，千机阁通天楼化为废墟，阁主娄万智的卧室也被震塌——人不见了，只剩一堆亮晶晶的骨灰和一块烧黑的阁主金牌。五位族长里，有人下毒，有人埋炸药，有人带着能把人烧成灰的火枪……只有真凶会说谎。',
  victim: '娄万智', victimId: 'lou', victimAlias: ['阁主', '娄阁主'], killer: 'kang', suspects: ['li', 'bai', 'kang', 'shen', 'qin'],
  bg: 'jx_bg', truth: 'jx_truth',
  whereQ: '千机宴那天下午两点半到三点，你在哪？去过后院吗？', sawQ: '那天下午你在后院看到或听到了什么？', victimQ: '你和娄万智是什么关系？有什么恩怨？',
  detTitle: '江夏军的监察使', detBook: '你是江夏军派来的监察使。\n\n元历 1742 年 10 月 9 日，千机阁一年一度的千机宴。下午三点，后院一声巨响，千机阁重地通天楼化为废墟，旁边阁主娄万智的卧室也被震塌。人们冲过去时，阁主不见了，只在废墟旁找到一堆亮晶晶的骨灰。\n\n背景：江夏贼寇横行，李家掌管机械与军火，为江夏军提供攻城弩、投石车、连发弩；近年洛水一带上游涝、下游旱，饥荒瘟疫不断。\n\n五位与千机阁有牵扯的人。只有凶手会说谎——其他人或许各怀杀心、各藏秘密，会隐瞒，但不会编造。',
  roles: {
    li: { name: '李开元', seal: '李', title: '李家族长，江夏军统帅', color: '#4a5d7a', book: 'jx_li', alias: ['李族长', '李家', '李'],
      intro: '在下李开元，江夏军统帅。爆炸的时候我就在后院，差点没命。',
      voice: '军人出身的族长，说话干脆、带着火药味，被冤枉时会拍桌子', dodge: ['军务机密，无可奉告。', '这与李家无关。'] },
    bai: { name: '白凤儿', seal: '白', title: '白家族长，羽神教圣女', color: '#8a4a6a', book: 'jx_bai', alias: ['圣女', '白族长', '白'],
      intro: '我是羽神教圣女、白家族长白凤儿。羽神在上，千机阁今日之劫，是天意。',
      voice: '高傲的圣女，说话端庄、句句不离羽神，提到娄万智时眼里有恨', dodge: ['羽神的事，凡人不必知道。', '本座无可奉告。'] },
    kang: { name: '康天寿', seal: '康', title: '康家族长，以乐善好施闻名', color: '#a04848', book: 'jx_kang', alias: ['康族长', '康家', '康'],
      intro: '老夫康天寿。阁主是江夏少有的明白人，竟遭此横祸，老夫痛心啊。',
      voice: '和蔼的大善人，说话慈眉善目、爱讲百姓疾苦，被逼急了眼神发冷', dodge: ['老夫一心向善，不问这些。', '这个老夫就不清楚了。'] },
    shen: { name: '神农济', seal: '神', title: '神农族族长，神医', color: '#2f5f4f', book: 'jx_shen', alias: ['神农族', '神医', '神农'],
      intro: '神农济，行医之人。今日来赴宴，没想到要来收尸。',
      voice: '清高的神医，说话淡漠、爱打机锋，对生死看得很轻', dodge: ['医者只管治病。', '天机不可泄露。'] },
    qin: { name: '秦世今', seal: '秦', title: '千机阁副阁主', color: '#6b4a2f', book: 'jx_qin', alias: ['副阁主', '秦副阁主', '秦'],
      intro: '我是千机阁副阁主秦世今，今日宴会由我主持。阁主出了事，千机阁会给各位一个交代。',
      voice: '温文尔雅的副阁主，说话周到圆融，提到康家的人时语气会柔下来', dodge: ['千机阁的事，恕难奉告。', '我一直在前厅主持宴会。'] }
  },
  planCaption: '千机阁 · 千机宴当日下午',
  plan: { walls: [[.36, .1, .36, .44], [.36, .56, .36, .9]],
    rects: [[.03, .1, .3, .8, '前厅（千机宴）'], [.39, .1, .58, .8, '后院'], [.44, .2, .22, .3, '阁主卧室（废墟）'], [.71, .2, .22, .3, '通天楼（废墟）']],
    labels: [[.36, .5, '后院出入口', 11]] },
  spots: { c_blood: [.55, .38], c_center: [.82, .38], c_bowl: [.46, .68], c_bones: [.62, .68], c_li_sit: [.8, .68] },
  clues: {
    c_bowl: { r: 1, title: '摔碎的药碗', text: '后院有一个摔碎的药碗，里面的药渣经检查没有毒，只是有些药性相克。' },
    c_bones: { r: 1, title: '骨灰和金牌', text: '娄万智不见了。离废墟不远处有一大堆亮晶晶的骨灰，里面翻出一块熏得焦黑的金牌，写着“千机阁”——只有阁主才有，材质特殊，不惧水火。' },
    c_blood: { r: 1, title: '卧室里的血', text: '清理废墟时，在娄万智卧室原来的位置发现一滩溅射状的血迹。' },
    c_li_sit: { r: 1, title: '坐在废墟边的人', text: '大家冲到废墟边上时，李开元正灰头土脸地坐在那里。', sus: { li: 1 } },
    c_center: { r: 1, title: '爆炸中心', text: '爆炸的正中心是千机阁通天楼。娄万智据说一直在离通天楼不远的卧室里休息，卧室也被爆炸震毁了。' },

    c_ball: { r: 2, scene: true, title: '废墟里的钢珠', text: '废墟中发现一颗钢珠，拍去灰尘，上面沾着血迹和脑浆。' },
    c_plaque: { r: 2, scene: true, title: '一块牌匾', text: '通天楼和阁主卧室的废墟里，翻出一块牌匾，写着：“江夏陨，西门开。”' },
    c_li_letter: { r: 2, owner: 'li', title: '李开元的信', text: '一封书信：“工匠家人已经安顿好，设计图纸也全部烧毁，确保万事妥当，望族长知悉。”', sus: { li: 1.5 } },
    c_kang_letter: { r: 2, owner: 'kang', title: '康家的信', text: '康家发现一封信：“月圆之夜，三江湖畔，财至货出 ...”（信末是三个点。）', sus: { kang: 1.5 } },
    c_bai_herb: { r: 2, owner: 'bai', title: '白家的“圣草”', text: '白家种着一片药田，白家人说是圣草。医师鉴定后发现只是一种稀有的幻草，点燃吸食会致幻。', sus: { bai: .5 } },
    c_bai_letter: { r: 2, owner: 'bai', title: '白家的信', text: '一封书信：“元历 1742 年 10 月 6 日，最后一批货已经送到千机阁，三日之后，娄万智必死无疑。”', sus: { bai: 2 } },
    c_shen_map: { r: 2, owner: 'shen', title: '千机阁地图', text: '神农济那里有一份千机阁的详细地图。', sus: { shen: 1.5 } },
    c_shen_letter: { r: 2, owner: 'shen', title: '神农族的信', text: '一封信：“神仙草已经全部采收完成，正在运往家族途中。”', sus: { shen: .5 } },
    c_qin_poem: { r: 2, owner: 'qin', title: '磨损的旧信', text: '一封磨损得很厉害、却被保存得很好的书信：“昔日繁华子，安陵与龙阳。”', sus: { qin: .5 } },
    c_qin_book: { r: 2, owner: 'qin', title: '《毒经》', text: '秦世今那里有一本《毒经》，记载着各式各样毒药的配法。', sus: { qin: 1.5 } }
  },
  facts: {
    f_li_ev: { who: 'li', text: '李开元：我在宴会上，听见爆炸就冲去了后院' },
    f_li_2250: { who: 'shen', t: '14:50', text: '李开元：两点五十我进后院，在门口迎面撞上神农济带着神农族的人出来' },
    f_li_shot: { who: 'li', t: '15:00', text: '李开元：三点左右我走到阁主门口，听见一声微弱的“砰”，很像枪声；敲门没人应，里面有动静；我推门进去，前厅没人，刚要绕到屏风后，爆炸了，我扑出了门' },
    f_li_burn: { who: 'li', t: '15:01', text: '李开元：爆炸后我看见娄万智躺在不远处，额头正中一个血窟窿——一看就是李家火枪打的。我怕说不清，就用自己带的高温火枪把他烧成了灰', sus: { li: 1 } },
    f_li_plan: { who: 'li', text: '李开元：娄万智处处和李家作对。我本想用新造的高温火枪伪造白家的“涅槃神迹”，把他烧死在千机宴上', sus: { li: .5 } },
    f_li_kang: { who: 'kang', text: '李开元：康家常从李家买走大量机械，说是农用，数量多到能搬走一座山' },
    f_li_san: { who: 'kang', text: '李开元：信末尾那三个点……是我们李家仓库总管李三写信的习惯' },
    f_bai_ev: { who: 'bai', text: '白凤儿：我在前厅赴宴，羽神会看着一切' },
    f_bai_240: { who: 'bai', t: '14:40', text: '白凤儿：两点四十我去卧室探望他，送了一碗补药；他检查过没毒才喝下。我出门把药碗摔了，就回了前厅' },
    f_bai_poison: { who: 'bai', text: '白凤儿：我买通千机阁的厨子，两年来在他饮食里加药，今天那碗是最后一剂，只等宴上饮酒为引', sus: { bai: .5 } },
    f_bai_shame: { who: 'bai', text: '白凤儿：两年前大长老说羽神有命，让我去侍奉他。事后他大笑，说“回去告诉大长老，你们的事我不会泄露”，把我赶了出来' },
    f_shen_ev: { who: 'shen', text: '神农济：我在前厅赴宴' },
    f_shen_bomb: { who: 'shen', t: '14:40', text: '神农济：两点半我进后院直奔通天楼，手下杀了看守，埋好炸药，两点四十点上引线——能烧二十分钟' },
    f_shen_bai: { who: 'bai', t: '14:40', text: '神农济：我在后院看见白凤儿从一间屋子里出来，挥手摔碎了一个碗' },
    f_shen_why: { who: 'shen', text: '神农济：娄万智密信说知道了我和康家的勾当，要在千机宴上公之于众；康文说千机阁的情报都在通天楼，毁了它他就口说无凭', sus: { shen: .5 } },
    f_qin_ev: { who: 'qin', text: '秦世今：我一直在前厅主持宴会' },
    f_qin_poison: { who: 'qin', text: '秦世今：今天上午我在阁主专用的酒壶里下了药——不致命，只会让人神智尽失', sus: { qin: .5 } },
    f_qin_kw: { who: 'kang', t: '14:40', text: '秦世今：两点四十康家来人，我只见到了康文，没见到康天寿。康文说康族长和阁主结了冤仇，今天可能会动手' },
    f_qin_left: { who: 'kang', t: '14:45', text: '秦世今：爆炸之前，康天寿悄悄离开了会场' },
    f_qin_bai: { who: 'bai', text: '秦世今：两年前白凤儿在阁主房里大吵大闹，被阁主赶了出去' },
    f_kang_lie: { who: 'kang', text: '康天寿：老夫一直在前厅和宾客叙话，没去过后院' },
    f_kang_crack: { who: 'kang', t: '14:50', text: '康天寿：老夫是去后院找过阁主，没找到人，就回前厅了' },
    f_kang_frame: { who: 'li', t: '14:55', text: '康天寿：老夫在后院看见李开元朝阁主的窗户举起一把古怪的枪' },
    d_gun: { who: 'deduce', text: '推论：卧室里溅射状的血、沾着血和脑浆的钢珠——娄万智是被火器打穿头颅而死的，不是炸死、也不是烧死' },
    d_burn: { who: 'deduce', text: '推论：骨灰是死后才烧的。爆炸后第一个守在废墟边、灰头土脸的李开元，烧了尸体', sus: { li: 1 } },
    d_bomb: { who: 'deduce', text: '推论：炸药冲着通天楼去，要毁的是千机阁的情报，卧室只是被波及', sus: { shen: -1.5 } },
    d_slow: { who: 'deduce', text: '推论：白凤儿的慢性毒还差宴上饮酒为引，人在那之前就死了——毒不是死因', sus: { bai: -2 } },
    d_qin: { who: 'deduce', text: '推论：秦世今下在酒壶里的药只会让人失智，不会要命，何况他还没喝到酒', sus: { qin: -2 } },
    d_li_door: { who: 'deduce', text: '推论：李开元在门外听到枪响，屋里没人——开枪的人在远处，打的是李家的火器', sus: { li: -2.5 } },
    d_trade: { who: 'deduce', text: '推论：康家和李家明面上交易频繁，暗地里通过仓库总管李三买过“货”——三江湖畔交的，就是一把李家火枪', sus: { kang: 3 } },
    d_motive: { who: 'deduce', text: '推论：康天寿和阁主结了冤仇，康文说他今天会动手，他又在爆炸前悄悄离开了会场', sus: { kang: 2 } },
    d_kang: { who: 'deduce', text: '推论：从李三手里买枪、两点五十溜进后院、远远一枪打穿阁主的头——杀死娄万智的是康天寿', sus: { kang: 4 } }
  },
  topics: [{ id: 'secret', q: '娄万智手里有没有你的把柄？' }],
  topicScope: { secret: '娄万智掌握的他（或他家族）的把柄、威胁信，以及他为此做过的准备' },
  topicWords: { secret: /把柄|威胁|密信|丑事|秘密|要挟/ },
  ans: {
    li: {
      where: [
        { when: P => P.brk('li', 'where') && P.any('c_ball', 'c_li_letter', 'd_burn'), kind: 'truth', say: '两点五十我进的后院，迎面撞上神农济带着人出来。三点左右我走到阁主门口，听见一声很轻的“砰”，像是枪响。我敲门没人应，里面有动静，就推门进去——前厅没人，我刚要绕到屏风后面，就炸了，我扑出了门。 我全说。爆炸平息后，我看见娄万智躺在不远处，额头正中一个血窟窿——那是李家火枪打的，我一眼就认得。不知道哪个天杀的偷了我李家的东西！我跳进黄河也洗不清，干脆抽出自己带的新火枪，把他烧成了灰。人不是我杀的，我进门之前他就中枪了。', reveal: ['f_li_2250', 'f_li_shot', 'f_li_burn'] },
        { when: P => P.brk('li', 'where'), kind: 'crack', say: '两点五十我进的后院，迎面撞上神农济带着人出来。三点左右我走到阁主门口，听见一声很轻的“砰”，像是枪响。我敲门没人应，里面有动静，就推门进去——前厅没人，我刚要绕到屏风后面，就炸了，我扑出了门。', reveal: ['f_li_2250', 'f_li_shot'] },
        { kind: 'evade', say: '我在宴会上，听见爆炸就冲去了后院。', reveal: ['f_li_ev'] }
      ],
      saw: [{ when: P => P.brk('li', 'where'), kind: 'truth', say: '两点五十在后院门口碰到神农济一行人，彼此点了点头。', reveal: ['f_li_2250'] },
        { kind: 'evade', say: '前厅人多，我没留意。' }],
      victim: [{ when: P => P.brk('li', 'victim') || P.has('c_li_letter'), kind: 'truth', say: '……他处处跟李家作对。我让人造了一种高温火枪，本想伪造白家的“涅槃神迹”，在千机宴上烧死他。可我还没动手，他就已经死了。', reveal: ['f_li_plan'] },
        { kind: 'evade', say: '千机阁和李家，向来不对付。' }],
      secret: [{ kind: 'truth', say: '说起来，康家常从李家买走大量机械，说是农用，数量多得能搬走一座山。', reveal: ['f_li_kang'] }],
      about_kang: [{ when: P => P.has('c_kang_letter'), kind: 'truth', say: '这封信末尾的三个点……是我们李家仓库总管李三写信的习惯！', reveal: ['f_li_san'] },
        { kind: 'truth', say: '康家和李家有不少生意往来，都是农用机械。', reveal: ['f_li_kang'] }]
    },
    bai: {
      where: [
        { when: P => P.brk('bai', 'where'), kind: 'truth', say: '……两点四十我去卧室探望他，送了一碗补药。他多疑，验过没毒才喝。我出门就把那碗摔了，回了前厅。', reveal: ['f_bai_240'] },
        { kind: 'evade', say: '我在前厅赴宴。羽神会看着一切。', reveal: ['f_bai_ev'] }
      ],
      saw: [{ kind: 'evade', say: '本座不屑于留意旁人。' }],
      victim: [{ when: P => P.brk('bai', 'victim'), kind: 'truth', say: '……两年前，大长老说羽神有命，要我去侍奉他。事后他大笑，说“回去告诉大长老，你们的事我不会泄露”，就把我赶了出来。他侮辱的是羽神。', reveal: ['f_bai_shame'] },
        { kind: 'evade', say: '他与羽神教素无往来。' }],
      secret: [{ when: P => P.has('c_bai_letter') || P.brk('bai', 'secret'), kind: 'truth', say: '……我买通了千机阁的厨子，两年来在他饮食里加药。今天那碗补药是最后一剂，只要宴上饮酒为引，他就会无声无息地死去。可他没等到喝酒。', reveal: ['f_bai_poison'] },
        { kind: 'evade', say: '羽神教没有把柄。' }]
    },
    shen: {
      where: [
        { when: P => P.brk('shen', 'where'), kind: 'truth', say: '……行医的人也会杀人。两点半我进后院直奔通天楼，手下解决了看守，埋好炸药，两点四十点上引线，能烧二十分钟。我要毁的是通天楼，不是他的卧室。', reveal: ['f_shen_bomb'] },
        { kind: 'evade', say: '我在前厅赴宴。', reveal: ['f_shen_ev'] }
      ],
      saw: [{ when: P => P.brk('shen', 'where'), kind: 'truth', say: '在后院，我看见白凤儿从一间屋子里出来，挥手摔碎了一个碗。我跟着出后院，在门口撞见了李开元。', reveal: ['f_shen_bai'] },
        { kind: 'evade', say: '我什么都没看见。' }],
      victim: [{ kind: 'evade', say: '一个将死之人罢了。' }],
      secret: [{ when: P => P.any('c_shen_map', 'c_shen_letter') || P.brk('shen', 'secret'), kind: 'truth', say: '……他给我寄了密信，说知道了我和康家的勾当，要在千机宴上公之于众。康文说千机阁的情报都藏在通天楼，毁了它，他就口说无凭。地图也是康文给的。', reveal: ['f_shen_why'] },
        { kind: 'evade', say: '神农族行得正。' }]
    },
    qin: {
      where: [{ kind: 'truth', say: '我一直在前厅主持宴会。两点四十康家来人，我出去迎，只见到了康文，没见到康族长。爆炸之前，康天寿悄悄离开了会场。', reveal: ['f_qin_ev', 'f_qin_kw', 'f_qin_left'] }],
      saw: [{ kind: 'truth', say: '两年前白凤儿在阁主房里大吵大闹，被阁主赶了出去，那一幕我记得很清楚。', reveal: ['f_qin_bai'] }],
      victim: [{ kind: 'evade', say: '阁主赏识我，提拔我做了副阁主。' }],
      secret: [{ when: P => P.has('c_qin_book') || P.brk('qin', 'secret'), kind: 'truth', say: '……今天上午，我在阁主专用的酒壶里下了药。不致命，只会让人神智尽失——他知道的太多了，我只想让他闭嘴，不想要他的命。', reveal: ['f_qin_poison'] },
        { kind: 'evade', say: '千机阁的事，恕难奉告。' }],
      about_kang: [{ kind: 'truth', say: '康文跟我说，康族长和阁主结了冤仇，今天可能会动手。', reveal: ['f_qin_kw'] }]
    },
    kang: {
      where: [
        { when: P => P.any('f_qin_left', 'f_qin_kw'), kind: 'lie', say: '……老夫是去后院找过阁主，想跟他说说赈灾的事。没找到人，就回前厅了。', reveal: ['f_kang_crack'] },
        { kind: 'lie', say: '老夫一直在前厅和各位叙话，没去过后院。', reveal: ['f_kang_lie'] }
      ],
      saw: [{ kind: 'lie', say: '前厅热闹得很，老夫没注意什么。' }],
      victim: [{ kind: 'lie', say: '阁主是江夏少有的明白人，老夫和他交情很好。' }],
      secret: [{ kind: 'lie', say: '老夫一辈子乐善好施，能有什么把柄？' }]
    }
  },
  show: {
    li: { c_li_letter: { say: '……', brk: ['where', 'victim'] }, c_li_sit: { say: '我是在那里，那又怎样？', brk: ['where'] }, f_shen_bai: { say: '后院……对，我也在。', brk: ['where'] }, c_kang_letter: { say: '这三个点……', reveal: ['f_li_san'] } },
    bai: { c_bai_letter: { say: '……', brk: ['secret', 'where'] }, f_shen_bai: { say: '……那碗是我摔的。', brk: ['where'] }, f_qin_bai: { say: '……', brk: ['victim'] } },
    shen: { c_shen_map: { say: '……', brk: ['where', 'secret'] }, f_li_2250: { say: '……是，我从后院出来。', brk: ['where'] } },
    qin: { c_qin_book: { say: '……', brk: ['secret'] } },
    kang: {
      c_kang_letter: { say: '这是收粮的信，三江湖畔交粮，有什么问题？' },
      d_trade: { say: '康家和李家做的都是农具买卖，光明正大。' },
      c_ball: { say: '钢珠？那是李家的东西，跟老夫有什么关系。' }
    }
  },
  contra: [
    { a: 'f_kang_lie', b: 'f_qin_left', who: 'kang', add: 3, by: ['qin', 'li'], say: '爆炸之前，你悄悄离开了会场。你不是说一直在前厅吗？' },
    { a: 'f_kang_frame', b: 'f_li_shot', who: 'kang', add: 2, by: ['li', 'shen'], say: '枪响的时候李开元就站在阁主门口，屋里屋外就他一个——他朝谁的窗户举枪？' },
    { a: 'f_kang_frame', b: 'f_kang_lie', who: 'kang', add: 2, by: ['qin', 'bai'], say: '你说你一直在前厅，又说在后院看见李开元举枪——你到底在哪？' }
  ],
  links: [
    { a: 'c_ball', b: 'c_blood', reveal: ['d_gun'] },
    { a: 'c_ball', b: 'c_bones', reveal: ['d_gun'] },
    { a: 'c_bones', b: 'c_li_sit', reveal: ['d_burn'], by: ['bai', 'shen', 'qin'] },
    { a: 'c_center', b: 'c_shen_map', reveal: ['d_bomb'] },
    { a: 'f_shen_bomb', b: 'c_center', reveal: ['d_bomb'] },
    { a: 'c_bowl', b: 'c_bai_letter', reveal: ['d_slow'] },
    { a: 'f_bai_poison', b: 'd_gun', reveal: ['d_slow'] },
    { a: 'c_qin_book', b: 'f_qin_poison', reveal: ['d_qin'] },
    { a: 'f_li_shot', b: 'c_ball', reveal: ['d_li_door'] },
    { a: 'f_li_shot', b: 'd_gun', reveal: ['d_li_door'] },
    { a: 'c_kang_letter', b: 'f_li_san', reveal: ['d_trade'], by: ['li', 'qin', 'shen'] },
    { a: 'c_kang_letter', b: 'f_li_kang', reveal: ['d_trade'], by: ['li', 'bai'] },
    { a: 'f_qin_kw', b: 'f_qin_left', reveal: ['d_motive'], by: ['qin', 'li', 'bai'] },
    { a: 'f_shen_bai', b: 'c_bowl', brk: { bai: ['where'] } },
    { a: 'd_trade', b: 'd_gun', reveal: ['d_kang'], say: false },
    { a: 'd_motive', b: 'd_gun', reveal: ['d_kang'], say: false },
    { a: 'd_trade', b: 'd_motive', reveal: ['d_kang'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['shen', 'qin'], say: '亮晶晶的骨灰，还有阁主的金牌……人怎么会烧成这样？爆炸可烧不出这种灰。' },
    { id: 'o2', who: ['qin', 'bai'], say: '卧室那滩血是溅射状的。他在爆炸之前就受了伤。' },
    { id: 'o3', who: ['bai', 'kang'], say: '爆炸的时候，李开元就坐在废墟边上。这么巧？' },
    { id: 'o4', who: ['li', 'shen'], say: '后院那个摔碎的药碗是谁的？药渣没毒，只是药性相克。' },
    { id: 'p1', r: 2, when: P => P.has('c_ball') && !P.has('d_gun'), who: ['li', 'qin', 'shen'], say: '钢珠上有血和脑浆——阁主是被火器打穿了头。', reveal: ['d_gun'] },
    { id: 'p2', r: 2, when: P => P.has('c_kang_letter') && !P.has('f_li_san'), who: ['qin', 'bai'], show: { to: 'li', id: 'c_kang_letter' } },
    { id: 'p3', r: 2, when: P => P.has('d_gun') && P.any('d_trade', 'd_motive') && !P.has('d_kang'), who: ['li', 'qin', 'shen'], say: '火器出自李家，可李开元在门外听到的枪声；从李三手里买“货”、和阁主结仇、爆炸前溜出会场的——是康天寿。', reveal: ['d_kang'] },
    { id: 'p4', r: 2, when: P => P.has('c_shen_map') && !P.brk('shen', 'where'), who: ['qin', 'li'], show: { to: 'shen', id: 'c_shen_map' } }
  ],
  rebut: [
    { cut: 'd_trade', say: '康家和李家做的是农具买卖，光明正大。“财至货出”说的是收粮，三江湖畔交粮，有什么稀奇？', counter: '收粮要偷偷摸摸约在城外湖边？信末那三个点是李家仓库总管李三的记号——你从李三手里买的“货”，就是那把枪。', counterWhen: P => P.has('f_li_san') },
    { cut: 'd_motive', say: '康文那孩子说话没轻没重。老夫离开会场，是去后院找阁主商量赈灾的事。', counter: '商量赈灾要瞒着所有人溜出去？你一开始还说自己一直在前厅。', counterWhen: P => P.has('f_kang_lie') }
  ],
  frame: { say: '有件事老夫本不想说。老夫在后院，看见李开元朝阁主的窗户举起了一把古怪的枪。那是李家的东西，你们也都知道。', reveal: ['f_kang_frame'], push: { li: 2 } },
  questions: [
    { q: '娄万智真正的死因是什么？', opts: ['被火枪的钢珠打穿头颅', '被炸死', '被烧成灰', '慢性毒药发作'], a: 0 },
    { q: '是谁把尸体烧成了骨灰？为什么？', opts: ['李开元，怕李家火枪的伤口让自己说不清', '神农济，毁尸灭迹', '白凤儿，伪造涅槃神迹', '康天寿，嫁祸李家'], a: 0 },
    { q: '通天楼为什么会爆炸？', opts: ['神农济埋了炸药，要毁掉千机阁的情报', '李家的火药走火', '白凤儿的“羽神之火”', '康天寿埋的炸药'], a: 0 },
    { q: '康家那封信末尾的三个点是什么意思？', opts: ['李家仓库总管李三的记号——枪是从他那里买的', '省略的粮价', '暗号“三江湖”', '没有意义'], a: 0 },
    { q: '白凤儿那碗补药为什么没要了娄万智的命？', opts: ['还差宴上饮酒为引，他在那之前就被枪杀了', '药被换掉了', '娄万智没喝', '药本来就没毒'], a: 0 }
  ],
  sideText: { li: '隐瞒你本想用火枪烧死阁主的计划', bai: '隐瞒你和阁主两年前的事', shen: '隐瞒神农族和康家的勾当', qin: '隐瞒你在酒壶里下药' },
  sides: {
    li: G => !G.pub.includes('f_li_plan'),
    bai: G => !G.pub.includes('f_bai_shame'),
    shen: G => !G.pub.includes('f_shen_why'),
    qin: G => !G.pub.includes('f_qin_poison')
  },
  timeline: [
    ['上午', '—', '—', '—', '—', '在阁主专用的酒壶里下药', '—'],
    ['14:30', '—', '到会场', '—', '进后院直奔通天楼，杀了看守，埋炸药', '前厅主持宴会', '在卧室休息'],
    ['14:40', '—', '给阁主送最后一剂“补药”，出门摔了碗', '带着持枪的随从到会场，打听到阁主在后院', '点上引线（20 分钟）离开，看见白凤儿摔碗', '只见到康文：康族长今天可能动手', '喝下补药'],
    ['14:50', '揣着高温火枪进后院，撞见神农济', '回前厅', '溜进后院，远远瞄准卧室', '出后院', '前厅', '—'],
    ['14:55', '找阁主的房间', '前厅', '让仆人引阁主站到窗前，一枪打穿他的头', '—', '前厅', '遇害'],
    ['15:00', '到门口听见“砰”，敲门进屋，屋里没人；爆炸，扑出门', '前厅', '仆人听见敲门翻窗而出；离开后院', '—', '前厅', '—'],
    ['15:01', '看见尸体额头的枪伤，用高温火枪把他烧成骨灰，坐在废墟边', '听见爆炸', '回到人群里', '—', '听见爆炸', '尸骨无存']
  ],
  endings: {
    kang: { title: '江夏劫', text: '康天寿被押走的时候，嘴里还念着百姓疾苦。\n\n那一天，千机宴上有慢性毒药、失智之药、整整一座楼的炸药和一把能把人烧成灰的火枪——真正要了娄万智性命的，是一颗从李家仓库里偷运出来的钢珠。\n\n而那块“江夏陨，西门开”的牌匾，提醒着所有人：千机阁本身，也不是为江夏而生。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n康天寿在江夏广场上开仓放粮，百姓跪了一地，喊他“康大善人”。\n\n洛水的上游，水还是那样涝，下游还是那样旱。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n五大势力各自回去，千机阁再也没有办过千机宴。' }
  },
  epilogues: [
    { role: 'li', text: G => G.pub.includes('f_li_burn') ? '李开元：毁尸的事传开，李家的名声一落千丈。他回去第一件事，是把仓库总管李三抓了起来。' : '李开元：那把高温火枪，他亲手熔了。' },
    { role: 'bai', text: G => G.pub.includes('f_bai_shame') ? '白凤儿：她回到白家，第一次当着全族的面质问大长老——羽神，真的存在吗？' : '白凤儿：她依旧是羽神教的圣女，只是再也不去看那片“圣草”了。' },
    { role: 'shen', text: G => G.pub.includes('f_shen_bomb') ? '神农济：炸楼的事认了，神农族在百丈原闭门谢客。' : '神农济：通天楼的灰烬里，再也找不到神农族的任何把柄。' },
    { role: 'qin', text: G => G.pub.includes('f_qin_poison') ? '秦世今：他辞去副阁主，带着那封旧信离开了江夏。' : '秦世今：他成了千机阁新的阁主。那封“安陵与龙阳”的信，一直压在枕下。' }
  ],
  secrets: [
    { words: ['烧成了灰', '烧成灰', '高温火枪'], ok: ['f_li_burn', 'f_li_plan', 'd_burn'] },
    { words: ['侍奉', '处子'], ok: ['f_bai_shame'] },
    { words: ['厨子', '最后一剂'], ok: ['f_bai_poison', 'c_bai_letter'] },
    { words: ['炸药', '引线', '埋'], ok: ['f_shen_bomb', 'd_bomb'] },
    { words: ['神仙草'], ok: ['c_shen_letter'] },
    { words: ['酒壶', '失智', '神智尽失'], ok: ['f_qin_poison', 'd_qin'] },
    { words: ['康文'], ok: ['f_qin_kw', 'f_shen_why'] },
    { words: ['李三'], ok: ['f_li_san', 'd_trade'] },
    { words: ['西门'], ok: ['c_plaque'] }
  ]
});
