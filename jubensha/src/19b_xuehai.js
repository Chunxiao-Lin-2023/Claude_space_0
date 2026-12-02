/* 《血海无涯》：原文 text/xh_*.txt。简写格式。
   2018 年 6 月 1 日散伙饭后，同一栋宿舍楼里死了两个人：秦老大和贾美丽。要找的是勒死贾美丽的人。
   原文没有列出监控记录、小树林里的衣物和萧体育藏起的耳钉，这三条按人物剧本/真相里写明的行动补成线索。 */
SC_ORDER.push('xuehai');
defineScript({
  id: 'xuehai', title: '血海无涯', sub: '散伙饭之夜 · 两具尸体', minutes: '45–60 分钟', crimeWord: '勒死贾美丽的人',
  killerQ: '是谁勒死了贾美丽？',
  blurb: '2018 年 6 月 1 日，高三（7）班散伙饭。当晚九点到九点半，同一栋宿舍楼里死了两个人：秦老大浑身是刀伤、内脏发黑；贾美丽背上满是细小的钉伤，脖子上一道勒痕。五个人里有人下迷药、有人捅刀、有人设机关、有人擦掉了血迹——你要找的，是勒死贾美丽的那个人。只有她（他）会说谎。',
  victim: '贾美丽', victimId: 'jia', victimAlias: ['美丽'], killer: 'zhuang', suspects: ['xue', 'zheng', 'zhuang', 'wei', 'xiao'],
  bg: 'xh_bg', truth: 'xh_truth',
  whereQ: '6 月 1 日晚上九点以后，你在哪？进过宿舍楼吗？', sawQ: '那天晚上你看到或碰到过谁？', victimQ: '你和贾美丽是什么关系？',
  detTitle: '区刑警队的警官', detBook: '你是区刑警队的警官。\n\n6 月 1 日是清北高中高三最后一天课。高三（7）班晚上七点到九点在学校旁的餐馆吃散伙饭。十点，秦老大的司机在宿舍找到了他血肉模糊的尸体；所有人被传唤到宿舍楼下时，唯独不见贾美丽——她死在自己的宿舍里。\n\n两人都死于晚上九点到九点半之间。\n\n五个人。你要找的是勒死贾美丽的人。只有这个人会说谎——其他人也许对秦老大、对贾美丽做过见不得人的事，会隐瞒，但不会编造。',
  roles: {
    xue: { name: '薛媚娘', seal: '薛', title: '音乐老师', color: '#8a4a6a', book: 'xh_xue', alias: ['薛老师', '音乐老师', '薛'],
      intro: '我是音乐老师薛媚娘，贾美丽和庄清纯都是我带的艺考生。那晚我在教师宿舍。',
      voice: '风情万种的女老师，说话软中带刺、爱打太极，被戳中时笑意会僵住', dodge: ['老师的事，学生就别打听了。', '我那晚在教师宿舍。'] },
    zheng: { name: '郑友好', seal: '郑', title: '沉默的文科学霸', color: '#4a5d7a', book: 'xh_zheng', alias: ['学霸', '郑'],
      intro: '我是郑友好。吃完饭我就回家了。',
      voice: '沉默寡言的学霸，回答简短，提到秦老大时咬牙，提到贾美丽会脸红', dodge: ['……我回家了。', '我不想说。'] },
    zhuang: { name: '庄清纯', seal: '庄', title: '音乐艺考生', color: '#a04848', book: 'xh_zhuang', alias: ['清纯', '庄'],
      intro: '我是庄清纯，贾美丽……以前是我最好的朋友。散伙饭后我们一起走回学校，在校门口分开的。我真不敢相信。',
      voice: '清纯的女孩，说话轻柔、眼圈发红，被逼问时会突然冷下来', dodge: ['我不知道……', '我那晚一直在宿舍。'] },
    wei: { name: '韦小弟', seal: '韦', title: '秦老大的跟班', color: '#6b4a2f', book: 'xh_wei', alias: ['小弟', '韦'],
      intro: '我是韦小弟，跟着大哥混的。散伙饭后我和大哥一起回宿舍拿东西，九点二十我就提着行李走了。',
      voice: '圆滑的跟班，说话客气、爱赔笑，心里藏事时会看别处', dodge: ['我就是个跟班。', '我拿了行李就走了。'] },
    xiao: { name: '萧体育', seal: '萧', title: '体育老师，当晚值班', color: '#2f5f4f', book: 'xh_xiao', alias: ['萧老师', '体育老师', '萧'],
      intro: '我是体育老师萧体育，那晚值班巡逻。十点我在男生宿舍发现了秦老大，和他的司机一起报的警。',
      voice: '阳光的体育老师，说话爽朗，心虚时笑得更大声', dodge: ['我在巡逻，例行公事。', '这个我不清楚。'] }
  },
  planCaption: '清北高中 · 6 月 1 日夜',
  plan: { walls: [[.35, .2, .35, .76]],
    rects: [[.05, .2, .6, .56, '宿舍楼（左男右女）'], [.7, .08, .26, .22, '琴房'], [.7, .38, .26, .24, '宿舍楼旁小树林'], [.7, .7, .26, .2, '教师宿舍'], [.05, .82, .3, .14, '校外餐馆']],
    labels: [[.2, .27, '男生宿舍', 12], [.5, .27, '女生宿舍', 12], [.35, .8, '大门（有监控）', 11]] },
  spots: { c_qin_body: [.2, .48], c_jia_body: [.5, .48], c_cctv: [.35, .7], c_map: [.2, .89] },
  clues: {
    c_qin_body: { r: 1, title: '秦老大的尸体', text: '秦老大死于晚上九点到九点半之间。腹部一道深 15cm 的刀痕；全身另有 43 处深 7cm 的刀痕——两种刀痕，两把不同的刀。解剖发现内脏发黑，真正致死的原因是中毒。血液里还有迷药成分，但不致死。', sus: { wei: .5, zheng: .5 } },
    c_jia_body: { r: 1, title: '贾美丽的尸体', text: '贾美丽死于晚上九点到九点半之间。身上有多处一个月内的陈旧击打伤；背上有多处 1–2cm 深的细尖伤口，像是钉子扎的，受伤时间在生前、离死亡很近；颈部有明显勒痕，窒息而死。' },
    c_cctv: { r: 1, title: '宿舍楼的门', text: '宿舍楼只有大门处有监控。左半边是男生宿舍，右半边是女生宿舍；监控只拍得到进出的人，拍不到去了哪一边。男女宿舍各有南北两个楼梯。' },
    c_map: { r: 1, title: '学校平面图', text: '从餐馆走回宿舍楼约 15 分钟，从餐馆到琴房约 10 分钟。' },

    c_cctv_log: { r: 2, scene: true, title: '大门监控记录', text: '21:15 秦老大、韦小弟进楼；21:20 韦小弟提着行李出楼，同时一个穿黑色男款运动服、戴帽子的“男生”进楼；21:22 郑友好进楼；21:25 贾美丽进楼，走路摇摇晃晃；21:30 黑衣“男生”出楼，萧体育进楼；21:35 郑友好出楼；21:40 庄清纯进楼；22:00 一名中年男子（秦老大的司机）进楼。', sus: { zheng: 1, xiao: .5 } },
    c_woods: { r: 2, scene: true, title: '小树林里藏着的东西', text: '宿舍楼旁的小树林里藏着一顶男士假发、一套黑色男款运动服、一双男士休闲鞋和一根绳子。休闲鞋底沾着湿泥。' },
    c_powder: { r: 2, scene: true, title: '贾美丽身上的药粉', text: '贾美丽身上有一包白色药粉，包装写着“心力交瘁粉：服用数小时后心脏功能衰竭，内脏发黑”。上面只有贾美丽的指纹。' },
    c_xue_album: { r: 2, owner: 'xue', title: '薛媚娘的相册', text: '一本 DIY 相册，是薛媚娘出道以来每次演出后和工作人员的合照。2008 年 7 月 14 日那张，有一个女人的脸被抠掉了。', sus: { xue: 1 } },
    c_zheng_diary: { r: 2, owner: 'zheng', title: '郑友好的日记', text: '“2018 年 3 月 5 日，我恨秦老大！他一直拿我当狗使！总有一天我会让他付出代价！”“2018 年 4 月 5 日，弟弟，哥哥一定会给你报仇的！”', sus: { zheng: 1.5 } },
    c_zhuang_mud: { r: 2, owner: 'zhuang', title: '庄清纯的鞋', text: '庄清纯的鞋底有湿润的泥土。', sus: { zhuang: 1.5 } },
    c_wei_note: { r: 2, owner: 'wei', title: '韦小弟的笔记本', text: '一本笔记本，详细记录着秦老大的行踪。', sus: { wei: 1.5 } },
    c_xiao_sms: { r: 2, owner: 'xiao', title: '一条短信', text: '萧体育手机里，一个陌生号码 5 月 5 日发来：“再不给钱，下次举报的时候我就不会只说某些校领导了！”', sus: { xiao: 1 } },
    c_xiao_ear: { r: 2, owner: 'xiao', title: '萧体育口袋里的耳钉', text: '萧体育的口袋里有一只蝴蝶耳钉。', sus: { xiao: 1 } }
  },
  facts: {
    f_xue_ev: { who: 'xue', text: '薛媚娘：那晚我在教师宿舍' },
    f_xue_trap: { who: 'jia', t: '21:10', text: '薛媚娘：凌晨两点半我翻窗进了贾美丽的琴房，在钢琴盖里装了一排钉子和鱼线；傍晚发短信让她散伙饭后去拿琴谱。钉子不锋利，要不了命', sus: { xue: 1 } },
    f_xue_woods: { who: 'zhuang', t: '21:10', text: '薛媚娘：八点五十我躲在小树林里盯着琴房；九点十分看见树林另一头有人在换衣服，看不清是谁；贾美丽进了琴房，五分钟后颤颤巍巍地走了；九点二十我进去清理装置，九点四十回宿舍' },
    f_xue_plan: { who: 'xue', text: '薛媚娘：秦老大让我教训贾美丽。我匿名告诉她“秦老大想杀你”，再用琴房的钉子让她信以为真——我想借她的手除掉秦老大', sus: { xue: .5 } },
    f_zheng_ev: { who: 'zheng', text: '郑友好：吃完饭我就回家了' },
    f_zheng_drug: { who: 'zheng', text: '郑友好：散伙饭上我往秦老大的酒里下了迷药', sus: { zheng: .5 } },
    f_zheng_night: { who: 'zheng', t: '21:22', text: '郑友好：我跟着秦老大和韦小弟回学校，躲在楼下树后；九点二十韦小弟提着行李走了，我进了秦老大宿舍——他已经死在血泊里。我掏出瑞士军刀对着尸体乱刺了一通' },
    f_zheng_door: { who: 'jia', t: '21:31', text: '郑友好：九点三十一我到贾美丽宿舍门外，门口的灯坏了；我敲了很久，没人开门，以为她不在，就走了，九点三十五出的楼' },
    f_zheng_why: { who: 'zheng', text: '郑友好：秦老大的父亲害了我妈，还害死了我弟弟' },
    f_zhuang_lie: { who: 'zhuang', t: '21:05', text: '庄清纯：九点零五我和贾美丽在校门口分开，我直接回了宿舍，一直没出门' },
    f_zhuang_crack: { who: 'zhuang', t: '21:40', text: '庄清纯：我心里难受，在小树林那边走了很久，九点四十才回宿舍' },
    f_zhuang_frame: { who: 'xiao', t: '21:40', text: '庄清纯：我回宿舍时，看见萧老师从贾美丽宿舍出来，手里拿着一根绳子' },
    f_zhuang_sis: { who: 'zhuang', text: '庄清纯：我妈嫁给了秦老大的父亲。我妈病死，是因为贾美丽勒索秦家、秦父偷换了她的药' },
    f_wei_ev: { who: 'wei', t: '21:20', text: '韦小弟：我回宿舍拿行李，九点二十就走了' },
    f_wei_pass: { who: 'zhuang', t: '21:20', text: '韦小弟：九点二十我走出宿舍楼大门，一个穿黑衣服的男生和我擦肩而过，我没在意' },
    f_wei_stab: { who: 'wei', t: '21:15', text: '韦小弟：九点十五我拿着水果刀进了秦老大宿舍，他脸色苍白蹲在地上，我朝他腹部捅了一刀，看他还在挣扎，九点十八就走了', sus: { wei: .5 } },
    f_wei_dad: { who: 'wei', text: '韦小弟：秦老大的父亲剽窃了我爸的曲子，打压我家多年，我爸郁郁而终' },
    f_xiao_ev: { who: 'xiao', t: '22:00', text: '萧体育：八点半开始巡逻校园，九点半进宿舍楼；十点在男生宿舍发现秦老大，和他的司机一起报了警' },
    f_xiao_jia: { who: 'jia', t: '21:37', text: '萧体育：九点三十七我巡到贾美丽宿舍，门口灯泡坏了，我换上新的，发现门外有血；用钥匙开门，她已经死在地上。地上有一只蝴蝶耳钉，我藏了起来，又把门外的血擦干净' },
    f_xiao_ear: { who: 'zhuang', text: '萧体育：那只蝴蝶耳钉是我亲手设计的，只送给过庄清纯——我和她在谈恋爱' },
    f_xiao_sms: { who: 'jia', text: '萧体育：短信是贾美丽发的，她抓住我的把柄勒索我' },
    d_qin_poison: { who: 'deduce', text: '推论：秦老大是被贾美丽毒死的——她在散伙饭上殷勤敬酒，身上的心力交瘁粉只有她的指纹', sus: { wei: -1, zheng: -1 } },
    d_nails: { who: 'deduce', text: '推论：贾美丽背上的钉伤来自琴房的机关，不致命；她是回宿舍以后才被勒死的', sus: { xue: -2 } },
    d_window: { who: 'deduce', text: '推论：贾美丽九点一刻离开琴房，九点二十五才摇摇晃晃回到宿舍楼——她是在九点二十五到九点三十之间被勒死的' },
    d_zheng_late: { who: 'deduce', text: '推论：郑友好九点三十一敲门没人应，那时她已经死了；他在秦老大宿舍待到九点二十八', sus: { zheng: -2 } },
    d_xiao_late: { who: 'deduce', text: '推论：萧体育九点半才进楼，九点三十七开门时她已经死了——他只是擦了血、藏了东西', sus: { xiao: -2 } },
    d_wei_out: { who: 'deduce', text: '推论：韦小弟九点二十就出了宿舍楼，贾美丽九点二十五才回来', sus: { wei: -2 } },
    d_black: { who: 'deduce', text: '推论：九点二十进楼、九点三十出楼的黑衣“男生”不是班上的任何男生——韦小弟刚出门，郑友好两分钟后才进来；他出去十分钟后，庄清纯才进楼', sus: { zhuang: 2 } },
    d_disguise: { who: 'deduce', text: '推论：男款衣服、假发、绳子藏在宿舍旁的小树林，鞋底沾着湿泥——庄清纯的鞋上也是湿泥。黑衣“男生”是女扮男装', sus: { zhuang: 2.5 } },
    d_ear: { who: 'deduce', text: '推论：贾美丽宿舍地上那只蝴蝶耳钉，只有庄清纯有', sus: { zhuang: 2.5 } },
    d_zhuang: { who: 'deduce', text: '推论：女扮男装、九点二十进楼躲在她宿舍、九点二十五勒死她、掉了耳钉、九点三十出楼换回衣服——凶手是庄清纯', sus: { zhuang: 4 } }
  },
  topics: [{ id: 'qin', q: '秦老大的死，你知道多少？' }],
  topicScope: { qin: '秦老大那晚的死：谁下了药、谁捅了刀、谁和他有仇' },
  topicWords: { qin: /秦老大|秦|大哥|迷药|捅|刀/ },
  ans: {
    xue: {
      where: [
        { when: P => P.brk('xue', 'where'), kind: 'truth', say: '……好吧。凌晨两点半，我翻窗进了贾美丽的琴房，在钢琴盖里装了一排钉子和鱼线，傍晚发短信让她散伙饭后去拿琴谱。钉子不锋利，要不了命。八点五十我躲在小树林里盯着，九点十分看见树林另一头有人在换衣服，看不清是谁。贾美丽进了琴房，五分钟后颤颤巍巍地走了。九点二十我进去收拾装置，九点四十回宿舍。', reveal: ['f_xue_trap', 'f_xue_woods'] },
        { kind: 'evade', say: '那晚我在教师宿舍。', reveal: ['f_xue_ev'] }
      ],
      saw: [{ when: P => P.brk('xue', 'where'), kind: 'truth', say: '九点十分，小树林另一头有个人在换衣服，天黑，看不清是男是女。', reveal: ['f_xue_woods'] },
        { kind: 'evade', say: '我没看见什么。' }],
      victim: [{ when: P => P.brk('xue', 'victim'), kind: 'truth', say: '……秦老大让我教训贾美丽。我匿名告诉她“秦老大想杀你”，再用琴房的钉子让她信以为真。我想借她的手，除掉秦老大。', reveal: ['f_xue_plan'] },
        { kind: 'evade', say: '她是我的学生，艺考生。' }],
      qin: [{ kind: 'evade', say: '秦老大？一个学生罢了。' }]
    },
    zheng: {
      where: [
        { when: P => P.brk('zheng', 'where'), kind: 'truth', say: '……我没回家。我跟着秦老大和韦小弟回了学校，躲在楼下树后。九点二十韦小弟提着行李走了，我进了秦老大的宿舍——他已经死在血泊里了。我掏出瑞士军刀，对着他乱刺了一通。九点三十一我去贾美丽宿舍，门口的灯坏了，我敲了很久没人开，以为她不在，九点三十五就走了。', reveal: ['f_zheng_night', 'f_zheng_door'] },
        { kind: 'evade', say: '吃完饭我就回家了。', reveal: ['f_zheng_ev'] }
      ],
      saw: [{ when: P => P.brk('zheng', 'where'), kind: 'truth', say: '我在楼下树后看见韦小弟九点二十提着行李出来，慢慢走远了。', reveal: ['f_wei_ev'] },
        { kind: 'evade', say: '我没看见什么。' }],
      victim: [{ when: P => P.brk('zheng', 'where'), kind: 'truth', say: '……我喜欢她。那晚我本想去她宿舍跟她表白的。' },
        { kind: 'evade', say: '同学。' }],
      qin: [{ when: P => P.has('c_zheng_diary') || P.brk('zheng', 'qin'), kind: 'truth', say: '……散伙饭上，我往他酒里下了迷药。他爸害了我妈，还害死了我弟弟。', reveal: ['f_zheng_drug', 'f_zheng_why'] },
        { kind: 'evade', say: '我和他不熟。' }]
    },
    zhuang: {
      where: [
        { when: P => P.any('c_cctv_log'), kind: 'lie', say: '……好吧，我没直接回宿舍。我心里难受，在小树林那边走了很久，九点四十才回去。', reveal: ['f_zhuang_crack'] },
        { kind: 'lie', say: '九点零五我和贾美丽在校门口分开，她说要去琴房拿琴谱。我直接回了宿舍，一直没出门。', reveal: ['f_zhuang_lie'] }
      ],
      saw: [{ kind: 'lie', say: '我在宿舍，什么都没看见。' }],
      victim: [{ kind: 'lie', say: '她是我最好的朋友……后来有点疏远了，但我从没恨过她。' }],
      qin: [{ kind: 'lie', say: '秦老大？我和他不熟。' }]
    },
    wei: {
      where: [
        { when: P => P.brk('wei', 'where') && P.any('c_wei_note', 'c_qin_body'), kind: 'truth', say: '……我认。九点十五我拿着水果刀进了大哥的宿舍，他脸色苍白蹲在地上。我假装关心，朝他肚子狠狠捅了一刀。看他还在挣扎，我九点十八就走了，九点二十提着行李出了楼。贾美丽的事我真不知道。', reveal: ['f_wei_stab', 'f_wei_ev'] },
        { kind: 'evade', say: '我回宿舍拿行李，九点二十就走了。', reveal: ['f_wei_ev'] }
      ],
      saw: [{ kind: 'truth', say: '九点二十我走出宿舍楼大门的时候，一个穿黑衣服的男生和我擦肩而过，我没在意。', reveal: ['f_wei_pass'] }],
      victim: [{ kind: 'evade', say: '同学而已。散伙饭上她对大哥特别殷勤，还主动敬酒，平时他俩根本没交集。' }],
      qin: [{ when: P => P.has('c_wei_note') || P.brk('wei', 'qin'), kind: 'truth', say: '……他爸剽窃了我爸的曲子，还打压我家这么多年，我爸是郁郁而终的。我跟在他身边，就是为了这一天。', reveal: ['f_wei_dad'] },
        { kind: 'evade', say: '他是我大哥。' }]
    },
    xiao: {
      where: [
        { when: P => P.brk('xiao', 'where'), kind: 'truth', say: '……我说实话。九点三十七我巡到贾美丽宿舍，门口灯泡坏了，我顺手换上，发现门外有血。我用钥匙开了门，她已经死在地上。地上还有一只蝴蝶耳钉……我藏了起来，又把门外的血擦干净了——那只耳钉是我亲手设计的，只送给过清纯。然后我去男生宿舍巡逻，十点发现了秦老大。', reveal: ['f_xiao_jia', 'f_xiao_ear'] },
        { kind: 'evade', say: '八点半我开始巡逻校园，九点半进宿舍楼。十点在男生宿舍发现秦老大，和他的司机一起报了警。', reveal: ['f_xiao_ev'] }
      ],
      saw: [{ kind: 'evade', say: '我一直在巡逻，没看见什么可疑的人。' }],
      victim: [{ when: P => P.has('c_xiao_sms') || P.brk('xiao', 'victim'), kind: 'truth', say: '……那条短信是她发的。她抓住了我的把柄，一直在勒索我。', reveal: ['f_xiao_sms'] },
        { kind: 'evade', say: '一个学生，我不太熟。' }],
      qin: [{ kind: 'evade', say: '我只是发现了他。' }],
      about_zhuang: [{ when: P => P.brk('xiao', 'where') || P.has('c_xiao_ear'), kind: 'truth', say: '……那只蝴蝶耳钉是我亲手设计的，只送给过清纯。我们……在谈恋爱。', reveal: ['f_xiao_ear'] }]
    }
  },
  show: {
    xue: { c_jia_body: { when: P => P.has('c_xue_album'), say: '……那些钉子……', brk: ['where'] }, c_xue_album: { say: '……那是很久以前的事了。', brk: ['victim'] }, d_nails: { say: '……是我装的。', brk: ['where'] } },
    zheng: { c_cctv_log: { say: '……我是回了学校。', brk: ['where'] }, c_zheng_diary: { say: '……', brk: ['qin'] } },
    zhuang: {
      c_zhuang_mud: { say: '我在小树林走了走，鞋上沾点泥很奇怪吗？', reveal: ['f_zhuang_crack'] },
      d_ear: { say: '那种耳钉到处都有卖的，凭什么说是我的？' },
      c_woods: { say: '那些男人的东西，跟我有什么关系？' }
    },
    wei: { c_wei_note: { say: '……', brk: ['where', 'qin'] }, c_cctv_log: { when: P => P.has('c_qin_body'), say: '……我说。', brk: ['where'] } },
    xiao: { c_xiao_ear: { say: '……', brk: ['where'] }, c_cctv_log: { say: '我九点半进的楼，在巡逻。', reveal: ['f_xiao_ev'] }, c_xiao_sms: { say: '……', brk: ['victim'] } }
  },
  contra: [
    { a: 'f_zhuang_lie', b: 'c_cctv_log', who: 'zhuang', add: 3, by: ['wei', 'xiao'], say: '监控拍到你九点四十才进宿舍楼。你不是说九点零五就直接回宿舍了吗？' },
    { a: 'f_zhuang_frame', b: 'f_zhuang_lie', who: 'zhuang', add: 2, by: ['zheng', 'xue'], say: '你一会儿说一直在宿舍没出门，一会儿又说看见萧老师从她宿舍出来——你到底在哪？' },
    { a: 'f_zhuang_frame', b: 'f_xiao_jia', who: 'zhuang', add: 1.5, by: ['xiao', 'zheng'], say: '萧老师进门时她已经死了，他手里拿的是灯泡，不是绳子。' }
  ],
  links: [
    { a: 'c_qin_body', b: 'c_powder', reveal: ['d_qin_poison'] },
    { a: 'c_jia_body', b: 'f_xue_trap', reveal: ['d_nails'] },
    { a: 'f_xue_woods', b: 'c_map', reveal: ['d_window'] },
    { a: 'f_xue_woods', b: 'c_cctv_log', reveal: ['d_window'] },
    { a: 'f_zheng_door', b: 'd_window', reveal: ['d_zheng_late'] },
    { a: 'f_zheng_door', b: 'c_cctv_log', reveal: ['d_zheng_late'] },
    { a: 'f_xiao_jia', b: 'c_cctv_log', reveal: ['d_xiao_late'] },
    { a: 'f_wei_ev', b: 'c_cctv_log', reveal: ['d_wei_out'] },
    { a: 'c_cctv_log', b: 'f_wei_pass', reveal: ['d_black'], by: ['wei', 'zheng', 'xiao'] },
    { a: 'c_woods', b: 'c_zhuang_mud', reveal: ['d_disguise'], by: ['xue', 'xiao', 'wei'] },
    { a: 'f_xue_woods', b: 'c_woods', reveal: ['d_disguise'], by: ['xue', 'zheng'] },
    { a: 'c_xiao_ear', b: 'f_xiao_ear', reveal: ['d_ear'] },
    { a: 'f_xiao_jia', b: 'f_xiao_ear', reveal: ['d_ear'] },
    { a: 'c_xiao_ear', b: 'c_jia_body', brk: { xiao: ['where'] } },
    { a: 'd_black', b: 'd_disguise', reveal: ['d_zhuang'], say: false },
    { a: 'd_ear', b: 'd_black', reveal: ['d_zhuang'], say: false },
    { a: 'd_ear', b: 'd_disguise', reveal: ['d_zhuang'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['xiao', 'zheng'], say: '秦老大身上两种刀伤，可真正要命的是毒。下手的人不止一个。' },
    { id: 'o2', who: ['wei', 'xue'], say: '贾美丽背上那些小伤口像是钉子扎的，可她是被勒死的。' },
    { id: 'o3', who: ['zheng', 'wei'], say: '宿舍楼大门有监控，可拍不到人去了男生那边还是女生那边。' },
    { id: 'p1', r: 2, when: P => P.has('c_cctv_log') && !P.has('d_black'), who: ['wei', 'xiao', 'zheng'], say: '监控里九点二十进楼、九点三十出楼的那个黑衣“男生”是谁？班上的男生对不上号。', reveal: ['d_black'] },
    { id: 'p2', r: 2, when: P => P.has('d_black') && P.any('d_disguise', 'd_ear') && !P.has('d_zhuang'), who: ['xiao', 'wei', 'zheng', 'xue'], say: '黑衣“男生”出去十分钟后，庄清纯才进楼；树林里藏着男装和绳子，她鞋上有泥，那只耳钉也是她的——是你，庄清纯。', reveal: ['d_zhuang'] },
    { id: 'p3', r: 2, when: P => P.has('c_xiao_ear') && !P.brk('xiao', 'where'), who: ['zheng', 'xue'], show: { to: 'xiao', id: 'c_xiao_ear' } },
    { id: 'p4', r: 2, when: P => P.has('c_cctv_log') && !P.brk('zheng', 'where'), who: ['wei', 'xiao'], show: { to: 'zheng', id: 'c_cctv_log' } }
  ],
  rebut: [
    { cut: 'd_disguise', say: '那些男人的衣服跟我有什么关系？我在小树林散步，鞋上沾点泥很奇怪吗？', counter: '你一开始说九点零五就直接回了宿舍，监控拍到你九点四十才进楼。偏偏那段时间里，有个穿男装的人在楼里待了十分钟。', counterWhen: P => P.has('c_cctv_log') },
    { cut: 'd_ear', say: '蝴蝶耳钉到处都有卖的，凭什么说是我的？', counter: '那是萧老师亲手设计的，只做了这一只送你。', counterWhen: P => P.has('f_xiao_ear') }
  ],
  frame: { say: '有件事我一直不敢说……九点四十我回宿舍的时候，看见萧老师从贾美丽宿舍里出来，手里拿着一根绳子。', reveal: ['f_zhuang_frame'], push: { xiao: 2 } },
  questions: [
    { q: '秦老大真正的死因是什么？下手的是谁？', opts: ['中毒——贾美丽在散伙饭上下的心力交瘁粉', '韦小弟捅的那一刀', '郑友好的乱刀', '郑友好下的迷药'], a: 0 },
    { q: '贾美丽背上的钉伤是怎么来的？', opts: ['薛媚娘在琴房钢琴里设的机关', '庄清纯行凶时扎的', '秦老大打的', '萧体育弄的'], a: 0 },
    { q: '九点二十和韦小弟擦肩而过的黑衣“男生”是谁？', opts: ['女扮男装的庄清纯', '郑友好', '萧体育', '秦老大的司机'], a: 0 },
    { q: '是谁擦掉了贾美丽宿舍门外的血迹？', opts: ['萧体育', '庄清纯', '郑友好', '薛媚娘'], a: 0 },
    { q: '郑友好九点三十一去贾美丽宿舍做什么？', opts: ['想向她表白，敲门没人应', '去杀她', '去找庄清纯', '去还东西'], a: 0 }
  ],
  sideText: { xue: '隐瞒你借刀杀人的计划', zheng: '隐瞒你母亲和弟弟的事', wei: '隐瞒你父亲的事', xiao: '隐瞒你和庄清纯的关系、清理现场的事' },
  sides: {
    xue: G => !G.pub.includes('f_xue_plan'),
    zheng: G => !G.pub.includes('f_zheng_why'),
    wei: G => !G.pub.includes('f_wei_dad'),
    xiao: G => !G.pub.includes('f_xiao_jia') && !G.pub.includes('f_xiao_ear')
  },
  timeline: [
    ['凌晨 2:30', '翻窗进琴房，在钢琴里装钉子机关', '—', '—', '—', '—', '—'],
    ['19:00', '—', '散伙饭上给秦老大下迷药', '散伙饭', '散伙饭', '—', '散伙饭上给秦老大敬酒下毒'],
    ['21:00', '—', '说回家了，跟着秦、韦二人', '和贾美丽走回学校', '和秦老大回宿舍拿东西', '八点半起巡逻校园', '和庄清纯走回学校'],
    ['21:05', '躲在小树林盯着琴房', '跟踪', '校门口分开，去小树林换上男装、拿上绳子', '—', '巡逻', '去琴房拿琴谱'],
    ['21:10', '看见树林另一头有人换衣服', '—', '换装', '—', '巡逻', '在琴房被钉子扎伤'],
    ['21:15', '看见贾美丽颤颤巍巍离开', '躲在宿舍楼下树后', '往宿舍楼走', '进秦老大宿舍捅了他一刀（秦老大同时毒发）', '巡逻', '往宿舍走'],
    ['21:20', '进琴房清理机关', '看见韦小弟走远', '进楼，躲进贾美丽宿舍的厕所', '出楼，和黑衣“男生”擦肩而过', '巡逻', '—'],
    ['21:22', '清理', '进秦老大宿舍，对尸体乱刺', '等着', '—', '巡逻', '—'],
    ['21:25', '清理', '在秦老大宿舍', '从背后勒死了她', '—', '巡逻', '摇摇晃晃回到宿舍，遇害'],
    ['21:30', '清理', '去贾美丽宿舍', '出楼，回小树林换回衣服', '—', '进宿舍楼巡逻', '—'],
    ['21:31', '—', '敲贾美丽的门，没人应', '—', '—', '—', '—'],
    ['21:37', '—', '21:35 出楼', '—', '—', '换灯泡，开门发现她死了，藏起耳钉，擦掉血迹', '—'],
    ['21:40', '回教师宿舍', '回家', '回到自己宿舍', '回家', '去男生宿舍巡逻', '—'],
    ['22:00', '—', '—', '—', '—', '发现秦老大，和司机报警', '—']
  ],
  endings: {
    zhuang: { title: '血海无涯', text: '庄清纯被带走时，耳朵上只剩一只蝴蝶耳钉。\n\n那一夜，五个人都想要秦家的人付出代价：有人下药，有人捅刀，有人设了机关，有人借刀杀人。贾美丽以为秦老大要杀她，先下了毒；而她自己，死在了曾经最好的朋友手里。\n\n学海无涯。淹没他们的，从来不是考试。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n高考如期举行。庄清纯走进考场时，耳朵上戴着一对新的耳钉。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n两具尸体，四种凶器，一个夏天。案卷被锁进了档案室。' }
  },
  epilogues: [
    { role: 'xue', text: G => G.pub.includes('f_xue_plan') ? '薛媚娘：借刀杀人的事败露，她的星途彻底结束了。' : '薛媚娘：相册里那张被抠掉脸的照片，她烧掉了。' },
    { role: 'zheng', text: G => G.pub.includes('f_zheng_night') ? '郑友好：侮辱尸体，他没能参加高考。他说，能替弟弟出这口气，值了。' : '郑友好：他把那把瑞士军刀扔进了河里，第二天照常去考场。' },
    { role: 'wei', text: G => G.pub.includes('f_wei_stab') ? '韦小弟：那一刀没要秦老大的命，却要了他的前途。' : '韦小弟：那本记满秦老大行踪的笔记本，他再也用不上了。' },
    { role: 'xiao', text: G => G.pub.includes('f_xiao_jia') ? '萧体育：清理现场、隐瞒证据，他丢了工作。' : '萧体育：那只耳钉一直在他口袋里，他不知道该还给谁。' }
  ],
  secrets: [
    { words: ['钉子', '鱼线', '机关'], ok: ['c_jia_body', 'f_xue_trap', 'd_nails'] },
    { words: ['借刀杀人', '匿名告诉'], ok: ['f_xue_plan'] },
    { words: ['迷药'], ok: ['c_qin_body', 'f_zheng_drug'] },
    { words: ['乱刺', '瑞士军刀'], ok: ['f_zheng_night'] },
    { words: ['水果刀', '捅了一刀', '捅了他'], ok: ['f_wei_stab'] },
    { words: ['耳钉'], ok: ['c_xiao_ear', 'f_xiao_jia', 'f_xiao_ear'] },
    { words: ['谈恋爱', '男朋友', '女朋友'], ok: ['f_xiao_ear'] },
    { words: ['擦掉', '擦干净', '清理'], ok: ['f_xiao_jia', 'f_xue_woods'] },
    { words: ['剽窃'], ok: ['f_wei_dad'] },
    { words: ['继母', '我妈嫁'], ok: ['f_zhuang_sis'] }
  ]
});
