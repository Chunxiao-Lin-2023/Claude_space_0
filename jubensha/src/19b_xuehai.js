/* 《血海无涯》：原文 text/xh_*.txt。简写格式。
   2018 年 6 月 1 日散伙饭后，同一栋宿舍楼里死了两个人：秦老大和贾美丽。要找的是勒死贾美丽的人。
   原文没有列出的物证，按人物剧本/真相里写明的行动补成线索：大门监控记录、小树林里的衣物、萧体育藏起的耳钉、
   琴房钢琴里的机关（薛媚娘离开时“被什么东西勾住了”→窗框上的丝线）、侦探所发给庄清纯的邮件、萧体育网购的心力交瘁粉。
   游戏版复盘见 text/xh_game.txt（truthGame）。2026-12 按 audit/xuehai.md 修订。 */
SC_ORDER.push('xuehai');
const XH = defineScript({
  id: 'xuehai', title: '血海无涯', sub: '散伙饭之夜 · 两具尸体', minutes: '45–60 分钟', crimeWord: '勒死贾美丽的人',
  killerQ: '是谁勒死了贾美丽？',
  blurb: '2018 年 6 月 1 日，高三（7）班散伙饭。当晚九点到九点半，同一栋宿舍楼里死了两个人：秦老大浑身是刀伤、内脏发黑；贾美丽背上满是细小的伤口，脖子上一道勒痕。五个人里有人下迷药、有人捅刀、有人设机关、有人擦掉了血迹——你要找的，是勒死贾美丽的那个人。只有这个人会说谎。',
  victim: '贾美丽', victimId: 'jia', victimAlias: ['美丽'], killer: 'zhuang', suspects: ['xue', 'zheng', 'zhuang', 'wei', 'xiao'],
  bg: 'xh_bg', truth: 'xh_truth', truthGame: 'xh_game', nightTitle: '6 月 1 日夜',
  whereQ: '6 月 1 日晚上九点以后，你在哪？进过宿舍楼吗？', sawQ: '那天晚上你看到或碰到过谁？', victimQ: '你和贾美丽是什么关系？',
  detTitle: '区刑警队的警官', detBook: '你是区刑警队的警官。\n\n6 月 1 日是清北高中高三最后一天课。高三（7）班晚上七点到九点在学校旁的餐馆吃散伙饭。十点，秦老大的司机在宿舍找到了他血肉模糊的尸体；所有人被传唤到宿舍楼下时，唯独不见贾美丽——她死在自己的宿舍里。\n\n两人都死于晚上九点到九点半之间。\n\n五个人。你要找的是勒死贾美丽的人。只有这个人会说谎——其他人也许对秦老大、对贾美丽做过见不得人的事，会隐瞒，但不会编造。',
  roles: {
    xue: { name: '薛媚娘', seal: '薛', title: '音乐老师', color: '#8a4a6a', book: 'xh_xue', alias: ['薛老师', '音乐老师', '媚娘'], sex: 'f',
      intro: '我是音乐老师薛媚娘，贾美丽和庄清纯都是我带的艺考生。',
      introStrong: '我是薛媚娘。想问什么尽管问，不过别指望我陪你们兜圈子。',
      introMislead: '我是薛媚娘。我只提醒一句：秦老大身边那几个跟班，平时可没少受他的气。',
      voice: '风情万种的女老师，说话软中带刺、爱打太极，被戳中时笑意会僵住', dodge: ['这种事，有什么好问的？', '我只是个音乐老师。'] },
    zheng: { name: '郑友好', seal: '郑', title: '沉默的文科学霸', color: '#4a5d7a', book: 'xh_zheng', alias: ['学霸', '友好'],
      intro: '我是郑友好。……我没什么好说的。',
      introStrong: '……我没什么好怕的。问吧。',
      introMislead: '我是郑友好。那晚出事的……不止秦老大一个。',
      voice: '沉默寡言的学霸，回答简短；被戳到家里的事时会攥紧拳头（偶尔一次），提到贾美丽会不自在', dodge: ['……', '我不想说。'] },
    zhuang: { name: '庄清纯', seal: '庄', title: '音乐艺考生', color: '#a04848', book: 'xh_zhuang', alias: ['清纯'], sex: 'f',
      intro: '我是庄清纯，贾美丽……以前是我最好的朋友。散伙饭后我们一起走回学校，在校门口分开的。我真不敢相信。',
      introStrong: '我是庄清纯。美丽是我最好的朋友，谁害了她，我比你们更想知道。',
      introMislead: '我是庄清纯。美丽最近总说有人找她麻烦……那晚值班的老师，宿舍楼可比谁都熟。',
      voice: '清纯的女孩，说话轻柔、眼圈发红，被逼问时会突然冷下来', dodge: ['我不知道……', '别问我了，好吗？'] },
    wei: { name: '韦小弟', seal: '韦', title: '秦老大的跟班', color: '#6b4a2f', book: 'xh_wei', alias: ['小弟'],
      intro: '我是韦小弟，跟着大哥混的。散伙饭后我和大哥一起回宿舍，九点二十我就提着行李走了。',
      introStrong: '我是韦小弟。该说的我会说，别想往我头上扣帽子。',
      introMislead: '我是韦小弟。那晚我出楼的时候，有个人跟我擦肩而过……各位可以想想是谁。',
      voice: '圆滑的跟班，客气、爱赔笑，叫秦老大“大哥”；被出示证据时才会躲闪', dodge: ['我就是个跟班。', '这……我真不清楚。'] },
    xiao: { name: '萧体育', seal: '萧', title: '体育老师，当晚值班', color: '#2f5f4f', book: 'xh_xiao', alias: ['萧老师', '体育老师'], protects: ['zhuang'],
      intro: '我是体育老师萧体育，那晚值班巡逻。十点我在男生宿舍发现了秦老大，和他的司机一起报的警。',
      introStrong: '我是萧体育，那晚值班的就是我。有什么问题，冲我来。',
      introMislead: '我是萧体育。那晚楼里进进出出的人，大门的监控应该都拍到了。',
      voice: '阳光的体育老师，说话爽朗，心虚时笑得更大声', dodge: ['我在巡逻，例行公事。', '这个我说不好。'] }
  },
  planCaption: '清北高中 · 6 月 1 日夜',
  plan: { walls: [[.35, .3, .35, .62]],
    rects: [[.05, .2, .6, .56, '宿舍楼（左男右女）'], [.7, .08, .26, .22, '琴房'], [.7, .38, .26, .24, '宿舍楼旁小树林'], [.7, .7, .26, .2, '教师宿舍'], [.05, .85, .3, .13, '校外餐馆']],
    labels: [[.2, .27, '男生宿舍', 12], [.5, .27, '女生宿舍', 12], [.35, .80, '大门（有监控）', 10]] },
  spots: { c_qin_body: [.2, .48], c_jia_body: [.5, .48], c_cctv: [.35, .68], c_map: [.5, .92] },
  planAreas: [
    [.7, .08, .96, .30, null, '琴房的门锁着，窗户好像能推开……第二轮可以深入调查。'],
    [.7, .38, .96, .62, null, '树林很密，地上是湿泥……第二轮可以深入调查。'],
    [.7, .70, .96, .90, null, '教师宿舍楼，老师们住在这里。'],
    [.05, .85, .35, .98, 'c_map', '散伙饭的餐馆。从这里走回学校……']
  ],
  clues: {
    c_qin_body: { r: 1, title: '秦老大的尸体', text: '秦老大死于晚上九点到九点半之间。腹部一道深 15cm 的刀痕；全身另有 43 处深 7cm 的刀痕——两种刀痕，两把不同的刀。解剖发现内脏发黑，真正致死的原因是中毒。血液里还有迷药成分，但不致死。', sus: { wei: .5, zheng: .5 } },
    c_jia_body: { r: 1, title: '贾美丽的尸体', text: '贾美丽死于晚上九点到九点半之间。颈部有明显勒痕，窒息而死。背上有多处 1–2cm 深的细尖伤口，像是钉子扎的，受伤时间在生前、离死亡很近；身上还有多处一个月内的陈旧击打伤。她宿舍门口的灯泡是新换的，门外地面干干净净，像是刚擦过。' },
    c_cctv: { r: 1, title: '宿舍楼的门', text: '宿舍楼只有大门处有监控。左半边是男生宿舍，右半边是女生宿舍；监控只拍得到进出的人，拍不到去了哪一边。男女宿舍各有南北两个楼梯。' },
    c_map: { r: 1, title: '从餐馆回学校的路', text: '餐馆到校门约 5 分钟；校门到宿舍楼约 10 分钟，宿舍楼旁就是小树林；校门到琴房约 5 分钟，琴房到宿舍楼约 5 分钟。' },

    c_cctv_log: { r: 2, scene: true, title: '大门监控记录', text: '21:15 秦老大、韦小弟进楼；21:20 韦小弟提着行李出楼，同时一个穿黑色男款运动服、短发、低着头看不清脸的男生进楼；21:22 郑友好进楼；21:25 贾美丽进楼，走路摇摇晃晃；21:30 那个黑衣男生出楼，萧体育进楼；21:35 郑友好出楼；21:40 庄清纯进楼；22:00 一名中年男子（秦老大的司机）进楼。', sus: { zheng: 1, xiao: .5, zhuang: .5 } },
    c_woods: { r: 2, scene: true, title: '小树林里藏着的东西', text: '宿舍楼旁的小树林里藏着一顶男士短发假发、一套黑色男款运动服、一双男士休闲鞋和一根绳子。休闲鞋底沾着湿泥。' },
    c_powder: { r: 2, scene: true, title: '贾美丽包里的空药袋', text: '贾美丽的包里有一个撕开的空药袋，印着“心力交瘁粉：服用数小时后心脏功能衰竭，内脏发黑”。袋子上只有贾美丽的指纹。' },
    c_piano: { r: 2, scene: true, title: '琴房的钢琴', text: '贾美丽专用琴房的三角钢琴：琴盖支撑杆被挪到了凹槽外，琴盖内侧钉着一排钉子，钉尖有血；侧面琴角绑着一截断掉的鱼线。琴房门锁完好，窗框上勾着一缕酒红色的丝线。', sus: { xue: 1 } },
    c_xue_album: { r: 2, owner: 'xue', title: '薛媚娘的相册', text: '一本 DIY 相册，是薛媚娘出道以来每次演出后和工作人员的合照，照片里她常穿一条酒红色长裙。2008 年 7 月 14 日那张，有一个女人的脸被抠掉了。', sus: { xue: 1 } },
    c_zheng_diary: { r: 2, owner: 'zheng', title: '郑友好的日记', text: '“2018 年 3 月 5 日，我恨秦老大！他一直拿我当狗使！总有一天我会让他付出代价！”“2018 年 4 月 5 日，弟弟，哥哥一定会给你报仇的！”', sus: { zheng: 1.5 } },
    c_zhuang_mud: { r: 2, owner: 'zhuang', title: '庄清纯的鞋', text: '庄清纯的鞋底有湿润的泥土。', sus: { zhuang: 1 } },
    c_zhuang_mail: { r: 2, owner: 'zhuang', title: '一封侦探所的邮件', text: '5 月 25 日“真相大白私家侦探事务所”发给庄清纯的邮件：贾美丽 1 月起与秦专家往来，3 月怀孕后向他索要 1000 万；秦专家为了凑钱，把秦夫人——庄清纯的母亲——的特效药换成了廉价药。', sus: { zhuang: 1 } },
    c_wei_note: { r: 2, owner: 'wei', title: '韦小弟的笔记本', text: '一本笔记本，详细记录着秦老大每天的行踪。最后一页写着：“6.1 散伙饭后回宿舍拿行李，21:15。”', sus: { wei: 1.5 } },
    c_xiao_sms: { r: 2, owner: 'xiao', title: '一条短信', text: '萧体育手机里，一个陌生号码 5 月 5 日发来：“再不给钱，下次举报的时候我就不会只说某些校领导了！”', sus: { xiao: 1 } },
    c_xiao_ear: { r: 2, owner: 'xiao', title: '萧体育口袋里的耳钉', text: '萧体育的口袋里有一只蝴蝶耳钉，做工精细，不像是买来的。', sus: { xiao: 1 } },
    c_xiao_buy: { r: 2, owner: 'xiao', title: '网购记录', text: '萧体育的手机里有一条 5 月 10 日的网购记录：一瓶“心力交瘁粉”。那瓶药还在他宿舍抽屉里，没有开封。', sus: { xiao: 1.5 } }
  },
  facts: {
    f_xue_ev: { who: 'xue', t: '21:40', text: '薛媚娘：九点四十我回到教师宿舍。之前在哪……老师也有私事' },
    f_xue_sms: { who: 'xue', t: '18:00', text: '薛媚娘：傍晚六点我发短信给贾美丽，说放假要清琴房，让她散伙饭后去把琴谱拿走' },
    f_xue_trap: { who: 'xue', title: '薛媚娘：凌晨在钢琴里装了钉子机关', text: '薛媚娘：凌晨两点半我翻窗进了贾美丽的琴房，把琴盖支撑杆挪到凹槽外、绑上鱼线，在琴盖里钉了一排钉子。钉子不锋利，要不了命', sus: { xue: 1 } },
    f_xue_woods: { who: 'xue', t: '21:10', title: '薛媚娘：九点十分在小树林看见有人穿衣服', text: '薛媚娘：八点五十我躲进小树林盯着琴房；九点十分看见树林另一头有人在穿衣服，看不清是谁；贾美丽进了琴房，五分钟后颤颤巍巍地走了；九点二十我进去收拾装置，九点四十离开' },
    f_xue_plan: { who: 'xue', title: '薛媚娘：想借贾美丽的手除掉秦老大', text: '薛媚娘：我和秦老大私下在一起，他让我教训贾美丽。我用匿名号码告诉她“秦老大想杀你”，找小混混用秦老大的名义找她麻烦，又用琴房的钉子让她信以为真——我想借她的手除掉秦老大', sus: { xue: .5 } },
    f_xue_quake: { who: 'xue', title: '薛媚娘：W 市地震里丢下了秦老大的生母', text: '薛媚娘：2008 年 W 市地震，秦老大的生母把我从废墟里拉出来；她被墙压住向我求救，我跑了。秦老大一直在查这件事' },
    f_zheng_ev: { who: 'zheng', text: '郑友好：吃完饭我离开了餐馆。后面的事……我不想说' },
    f_zheng_drug: { who: 'zheng', text: '郑友好：散伙饭上我往秦老大的酒里下了迷药', sus: { zheng: .5 } },
    f_zheng_saw: { who: 'zheng', t: '21:20', text: '郑友好：我躲在宿舍楼下树后，九点二十看见韦小弟提着行李出楼，慢慢走远了' },
    f_zheng_night: { who: 'zheng', t: '21:22', title: '郑友好：进门时秦老大已经死了，他对尸体乱刺', text: '郑友好：九点二十二我进了秦老大宿舍——他已经死在血泊里。我掏出瑞士军刀对着尸体乱刺了一通，九点二十八离开' },
    f_zheng_door: { who: 'zheng', t: '21:31', title: '郑友好：九点三十一敲贾美丽的门没人应', text: '郑友好：九点三十一我到贾美丽宿舍门外，门口的灯坏了；我敲了很久，没人开门，以为她不在，九点三十五出的楼' },
    f_zheng_love: { who: 'zheng', text: '郑友好：我喜欢贾美丽，九点三十一去她宿舍是想跟她表白' },
    f_zheng_toast: { who: 'zheng', text: '郑友好：散伙饭上贾美丽一直给秦老大敬酒，平时他俩根本说不上话' },
    f_zheng_why: { who: 'zheng', text: '郑友好：秦老大的父亲害了我妈，还害死了我弟弟' },
    f_zhuang_lie: { who: 'zhuang', t: '21:05', title: '庄清纯：校门口分开后直接回了宿舍', text: '庄清纯：九点零五我和贾美丽在校门口分开，我直接回了宿舍，一直没出门' },
    f_zhuang_crack: { who: 'zhuang', t: '21:40', title: '庄清纯：在小树林走了很久，九点四十才回宿舍', text: '庄清纯：我没直接回去。我心里难受，在小树林那边走了很久，九点四十才回宿舍' },
    f_zhuang_frame: { who: 'zhuang', t: '21:40', title: '庄清纯：看见萧老师拿着绳子从她宿舍出来', text: '庄清纯：九点四十我回宿舍时，看见萧老师从贾美丽宿舍出来，手里拿着一根绳子' },
    f_zhuang_sis: { who: 'zhuang', title: '庄清纯：我妈嫁进了秦家', text: '庄清纯：我妈嫁给了秦老大的父亲，秦老大是我继兄。我妈病死，是因为贾美丽勒索秦家、秦父偷换了她的药' },
    f_wei_ev: { who: 'wei', t: '21:20', text: '韦小弟：我回宿舍拿行李，九点二十就提着行李出了楼' },
    f_wei_pass: { who: 'wei', t: '21:20', title: '韦小弟：出楼时和一个黑衣男生擦肩而过', text: '韦小弟：九点二十我走出宿舍楼大门，一个穿黑衣服的男生和我擦肩而过——个子不高、肩膀很窄，低着头走得很快' },
    f_wei_toast: { who: 'wei', text: '韦小弟：散伙饭上贾美丽对大哥特别殷勤，主动敬酒，平时他俩根本没交集' },
    f_wei_stab: { who: 'wei', t: '21:15', title: '韦小弟：九点十五用水果刀捅了秦老大一刀', text: '韦小弟：九点十五我拿着水果刀进了秦老大宿舍，他脸色苍白蹲在地上，我朝他腹部捅了一刀，看他还在挣扎，九点十八就走了', sus: { wei: .5 } },
    f_wei_dad: { who: 'wei', text: '韦小弟：秦老大的父亲剽窃了我爸的曲子，打压我家多年，我爸郁郁而终' },
    f_xiao_ev: { who: 'xiao', t: '21:30', text: '萧体育：八点半开始巡逻校园，九点半进宿舍楼巡逻；十点在男生宿舍发现秦老大，和他的司机一起报了警' },
    f_xiao_jia: { who: 'xiao', t: '21:37', title: '萧体育：九点三十七开门时她已经死了', text: '萧体育：九点三十七我巡到贾美丽宿舍，门口灯泡坏了，我换上新的，发现门外有血；用钥匙开门，她已经死在地上。地上有一只蝴蝶耳钉，我藏了起来，又把门外的血擦干净' },
    f_xiao_ear: { who: 'xiao', title: '萧体育：那只耳钉只送给过庄清纯', text: '萧体育：我在贾美丽宿舍地上捡到的那只蝴蝶耳钉，是我亲手设计的，独一无二，只送给过庄清纯——我和她在谈恋爱' },
    f_xiao_sms: { who: 'xiao', text: '萧体育：短信是贾美丽发的。她撞见了我的事，一直在勒索我' },
    f_xiao_buy: { who: 'xiao', text: '萧体育：那瓶心力交瘁粉是我买的，我想过让她闭嘴。可我还没动手她就死了，药到现在都没开封' },
    d_qin_poison: { who: 'deduce', title: '秦老大是被贾美丽毒死的', text: '推论：秦老大是被贾美丽毒死的——让内脏发黑的心力交瘁粉，药袋上只有她的指纹；她在散伙饭上一反常态地给他敬酒', sus: { wei: -1, zheng: -1 } },
    d_jia_why: { who: 'deduce', title: '贾美丽以为秦老大要杀她，先下了手', text: '推论：贾美丽先下手毒死秦老大，是因为她信了匿名短信“秦老大想杀你”，又被琴房的钉子扎伤——她被人借了刀', sus: { xue: -.5 } },
    d_nails: { who: 'deduce', title: '钉伤来自琴房的机关，不致命', text: '推论：贾美丽背上的钉伤来自琴房钢琴里的机关，不致命；她是回宿舍以后才被勒死的', sus: { xue: -1.5 } },
    d_window: { who: 'deduce', title: '她九点二十五以后才在宿舍遇害', text: '推论：贾美丽在琴房被钉子扎伤后，九点二十五摇摇晃晃地进了宿舍楼——她是九点二十五以后才在宿舍里遇害的' },
    d_zheng_late: { who: 'deduce', title: '郑友好不是那个黑衣人', text: '推论：九点三十黑衣男生已经出楼，郑友好九点三十一才到她门口、敲门没人应——那时她已经死了。郑友好进出楼的时间都对得上，他不是那个黑衣人', sus: { zheng: -2 } },
    d_xiao_late: { who: 'deduce', title: '萧体育进楼时她已经死了', text: '推论：萧体育九点半才进楼，九点三十七开门时黑衣男生早已出楼——她已经死了，他只是擦了血、藏了东西', sus: { xiao: -2 } },
    d_wei_out: { who: 'deduce', title: '韦小弟在她回来前就出楼了', text: '推论：韦小弟九点二十就出了宿舍楼，贾美丽九点二十五才回来——他碰不到她', sus: { wei: -2 } },
    d_xiao_powder: { who: 'deduce', title: '萧体育那瓶药没开封', text: '推论：萧体育那瓶心力交瘁粉没开封，毒死秦老大的是贾美丽包里那一袋——萧体育想过下毒，却没有下', sus: { xiao: -1 } },
    d_knife_wei: { who: 'deduce', title: '腹部那一刀是韦小弟的', text: '推论：腹部那道 15cm 的刀伤是韦小弟的水果刀；他走时秦老大还在挣扎——秦老大真正死于中毒', sus: { wei: -.5 } },
    d_knife_zheng: { who: 'deduce', title: '43 处刀伤是郑友好的', text: '推论：43 处 7cm 的刀伤是郑友好的瑞士军刀，他捅的时候秦老大已经死了', sus: { zheng: -.5 } },
    d_black: { who: 'deduce', title: '黑衣男生不是班上的男生', text: '推论：九点二十进楼、九点三十出楼的黑衣男生，不是韦小弟（刚出门），也不是郑友好（两分钟后才进来）；他个子不高、肩膀很窄，十点前再没出现。他出楼十分钟后，庄清纯才进楼', sus: { zhuang: 1 } },
    d_disguise: { who: 'deduce', title: '黑衣男生是乔装的', text: '推论：黑衣男生的行头——男款运动服、男士短发假发、男鞋——都藏在宿舍旁的小树林里。他是乔装进楼的，戴假发扮男生，多半是女扮男装', sus: { zhuang: 1 } },
    d_mud: { who: 'deduce', title: '庄清纯去过藏衣服的地方', text: '推论：庄清纯鞋底的湿泥，和小树林里那双男鞋上的泥一样——她那晚去过藏男装的地方', sus: { zhuang: 1 } },
    d_rope: { who: 'deduce', title: '勒人的绳子和男装藏在一起', text: '推论：勒死贾美丽的绳子，就是和男装一起藏在小树林里的那根——勒死她的就是那个乔装的人' },
    d_ear: { who: 'deduce', title: '现场的耳钉只有庄清纯有', text: '推论：贾美丽宿舍地上那只蝴蝶耳钉独一无二，只有庄清纯有——她到过案发现场', sus: { zhuang: 2 } },
    d_motive: { who: 'deduce', title: '庄清纯有杀贾美丽的理由', text: '推论：庄清纯认定是贾美丽的勒索害死了她母亲——她有杀贾美丽的理由', sus: { zhuang: 1 } },
    d_zhuang: { who: 'deduce', title: '凶手是庄清纯', text: '推论：女扮男装、九点二十进楼躲在她宿舍、九点二十五勒死她、掉了耳钉、九点三十出楼换回衣服——凶手是庄清纯', sus: { zhuang: 2.5 } }
  },
  topics: [{ id: 'dinner', q: '散伙饭上有什么不对劲的？' }, { id: 'qin', q: '秦老大的死，你知道多少？' }],
  topicScope: { dinner: '散伙饭（19:00–21:00）席间的事：谁和谁喝酒、谁给秦老大敬酒、谁有反常举动', qin: '秦老大那晚的死：谁下了药、谁捅了刀、谁和他或他家有仇' },
  topicWords: { dinner: /散伙饭|敬酒|倒酒|喝酒|饭局|饭桌|席间/, qin: /秦老大|秦专家|秦家|大哥|迷药|捅|刀伤|水果刀|军刀|毒死/ },
  about: {
    'xue:zheng': '郑友好成绩很好，上我的课很安静。', 'xue:zhuang': '清纯是我带的艺考生，琴弹得很好。', 'xue:wei': '韦小弟总跟在秦老大身边，嘴很甜。', 'xue:xiao': '他是我男朋友，学校里谁不知道。',
    'zheng:xue': '薛老师教我们音乐。', 'zheng:zhuang': '庄清纯？她和贾美丽一直走得很近。', 'zheng:wei': '韦小弟……对我还算客气，常替我说话。', 'zheng:xiao': '萧老师教我们体育。',
    'zhuang:xue': '薛老师是我的专业课老师。', 'zhuang:zheng': '郑友好？成绩很好，不怎么说话。', 'zhuang:wei': '秦老大的跟班，我跟他没什么来往。', 'zhuang:xiao': '萧老师？就是上过他的体育课。',
    'wei:xue': '薛老师和萧老师是学校的模范情侣，谁都知道。', 'wei:zheng': '友好帮大哥跑腿，是个老实人。', 'wei:zhuang': '她……挺好的。琴弹得好。', 'wei:xiao': '萧老师和薛老师是学校的模范情侣。',
    'xiao:xue': '媚娘是我女朋友。', 'xiao:zheng': '成绩很好的学生，话不多。', 'xiao:wei': '秦老大身边那个机灵的。'
  },
  ans: {
    xue: {
      where: [
        { when: P => P.brk('xue', 'where'), kind: 'truth', say: '……好吧。傍晚六点我发短信让贾美丽散伙饭后去琴房拿琴谱。凌晨两点半，我翻窗进了她的琴房，把琴盖的支撑杆挪到凹槽外、绑上鱼线，在琴盖里钉了一排钉子——钉子不锋利，要不了命。八点五十我躲在小树林里盯着，九点十分看见树林另一头有人在穿衣服，看不清是谁。贾美丽进了琴房，五分钟后颤颤巍巍地走了。九点二十我进去收拾装置，九点四十回的教师宿舍。', reveal: ['f_xue_sms', 'f_xue_trap', 'f_xue_woods', 'f_xue_ev'] },
        { kind: 'evade', say: '九点四十我回的教师宿舍。之前在哪……老师也有私事。', reveal: ['f_xue_ev'] }
      ],
      saw: [{ when: P => P.brk('xue', 'where'), kind: 'truth', say: '九点十分，小树林另一头有个人在穿衣服。天黑，看不清是男是女。', reveal: ['f_xue_woods'] },
        { kind: 'evade', say: '我看见什么，跟你们有什么关系？' }],
      victim: [{ when: P => P.brk('xue', 'victim'), kind: 'truth', say: '……我和秦老大私下在一起，他让我教训贾美丽。我用匿名号码告诉她“秦老大想杀你”，找小混混用秦老大的名义找她麻烦，又用琴房的钉子让她信以为真。我想借她的手，除掉秦老大。', reveal: ['f_xue_plan'] },
        { kind: 'evade', say: '她是我带的艺考生。别的我不想多说。' }],
      qin: [{ when: P => P.brk('xue', 'qin'), kind: 'truth', say: '……2008 年 W 市地震，是他妈妈把我从废墟里拉出来的。她被墙压住，向我求救……我跑了。秦老大一直在查这件事。', reveal: ['f_xue_quake'] },
        { kind: 'evade', say: '他在我班上。别的……我不想谈。' }],
      dinner: [{ kind: 'evade', say: '散伙饭是学生的事，我没去。' }]
    },
    zheng: {
      where: [
        { when: P => P.brk('zheng', 'where'), kind: 'truth', say: '……我跟着秦老大和韦小弟回了学校，躲在楼下树后。九点二十韦小弟提着行李走了，九点二十二我进了秦老大的宿舍——他已经死在血泊里了。我掏出瑞士军刀，对着他乱刺了一通，九点二十八才出来。九点三十一我去贾美丽宿舍，门口的灯坏了，我敲了很久没人开，以为她不在，九点三十五就出了楼。', reveal: ['f_zheng_saw', 'f_zheng_night', 'f_zheng_door', 'f_zheng_ev'] },
        { kind: 'evade', say: '吃完饭我离开了餐馆。后面的事……我不想说。', reveal: ['f_zheng_ev'] }
      ],
      saw: [{ when: P => P.brk('zheng', 'where'), kind: 'truth', say: '我在楼下树后看见韦小弟九点二十提着行李出来，慢慢走远了。', reveal: ['f_zheng_saw'] },
        { kind: 'evade', say: '……我不想说。' }],
      victim: [{ when: P => P.brk('zheng', 'where') || P.has('f_zheng_door'), kind: 'truth', say: '……我喜欢她。那晚去她宿舍，是想跟她表白的。', reveal: ['f_zheng_love'] },
        { kind: 'evade', say: '同学。' }],
      qin: [{ when: P => P.has('c_zheng_diary') || P.brk('zheng', 'qin'), kind: 'truth', say: '……散伙饭上，我往他酒里下了迷药。他爸害了我妈，还害死了我弟弟。', reveal: ['f_zheng_drug', 'f_zheng_why'] },
        { kind: 'evade', say: '……他是我们班的。' }],
      dinner: [{ kind: 'truth', say: '贾美丽一直给秦老大敬酒。平时他俩根本说不上话。', reveal: ['f_zheng_toast'] }]
    },
    zhuang: {
      where: [
        { when: P => P.has('d_zhuang'), kind: 'crack', say: '……（她沉默了很久）你们想听什么？我妈嫁进秦家，最后病死在医院里。她拿我妈的命换钱的时候，有没有想过我？', reveal: ['f_zhuang_sis'] },
        { when: P => P.has('c_cctv_log'), kind: 'lie', say: '……我没直接回去。我心里难受，在小树林那边走了很久，九点四十才回宿舍。', reveal: ['f_zhuang_crack'] },
        { kind: 'lie', say: '九点零五我和贾美丽在校门口分开，她说要去琴房拿琴谱。我直接回了宿舍，一直没出门。', reveal: ['f_zhuang_lie'] }
      ],
      saw: [{ when: P => P.has('f_zhuang_crack'), kind: 'lie', say: '树林里黑漆漆的，我什么也没看见。' },
        { kind: 'lie', say: '我在宿舍，什么都没看见。' }],
      victim: [{ when: P => P.has('d_ear'), kind: 'crack', say: '……那对耳钉，我早就弄丢了一只。我和她……早就不是朋友了。' },
        { kind: 'lie', say: '她是我最好的朋友……后来有点疏远了，但我从没恨过她。' }],
      qin: [{ when: P => P.has('f_zhuang_sis'), kind: 'truth', say: '……他是我继兄。我妈嫁进秦家那年，我九岁。' },
        { kind: 'lie', say: '秦老大？同班同学而已，我和他不熟。' }],
      dinner: [{ kind: 'truth', say: '美丽那晚一直给秦老大敬酒，我还奇怪呢。' }]
    },
    wei: {
      where: [
        { when: P => P.brk('wei', 'where'), kind: 'truth', say: '……我认。九点十五我拿着水果刀进了大哥的宿舍，他脸色苍白蹲在地上。我假装关心，朝他肚子狠狠捅了一刀。看他还在挣扎，我九点十八就走了，九点二十提着行李出了楼。贾美丽的事我真不知道。', reveal: ['f_wei_stab', 'f_wei_ev'] },
        { kind: 'evade', say: '我回宿舍拿行李，九点二十就提着行李出了楼。', reveal: ['f_wei_ev'] }
      ],
      saw: [{ kind: 'truth', say: '九点二十我走出宿舍楼大门的时候，一个穿黑衣服的男生和我擦肩而过。个子不高，肩膀很窄，低着头走得很快，我没在意。', reveal: ['f_wei_pass'] }],
      victim: [{ kind: 'evade', say: '同学，平时没什么来往。' }],
      qin: [{ when: P => P.has('c_wei_note') || P.brk('wei', 'qin'), kind: 'truth', say: '……他爸剽窃了我爸的曲子，还打压我家这么多年，我爸是郁郁而终的。我跟在他身边，就是为了这一天。', reveal: ['f_wei_dad'] },
        { kind: 'evade', say: '他是我大哥。' }],
      dinner: [{ kind: 'truth', say: '贾美丽对大哥特别殷勤，还主动敬酒。平时他俩根本没交集。', reveal: ['f_wei_toast'] }]
    },
    xiao: {
      where: [
        { when: P => P.brk('xiao', 'where'), kind: 'truth', say: '九点三十七我巡到贾美丽宿舍，门口灯泡坏了，我顺手换上，发现门外有血。我用钥匙开了门，她已经死在地上，地上还有一只蝴蝶耳钉……我藏了起来，又把门外的血擦干净了。那只耳钉是我亲手设计的，只送给过清纯——我们在谈恋爱。九点四十五我去了男生宿舍，十点发现了秦老大。', reveal: ['f_xiao_jia', 'f_xiao_ear', 'f_xiao_ev'] },
        { kind: 'evade', say: '八点半我开始巡逻校园，九点半进宿舍楼。十点在男生宿舍发现秦老大，和他的司机一起报了警。', reveal: ['f_xiao_ev'] }
      ],
      saw: [{ when: P => P.brk('xiao', 'where'), kind: 'truth', say: '我开门的时候，只看见她倒在地上，还有那只耳钉。别的人，我一个也没碰见。' },
        { kind: 'evade', say: '巡逻的事……我得想想怎么说。' }],
      victim: [{ when: P => P.has('c_xiao_sms') || P.brk('xiao', 'victim'), kind: 'truth', say: '……那条短信是她发的。她撞见了我的事，一直在勒索我。', reveal: ['f_xiao_sms'] },
        { kind: 'evade', say: '她是我教的学生……别的我不想多说。' }],
      qin: [{ kind: 'evade', say: '十点我在男生宿舍发现了他，和他司机一起报的警。别的我不知道。' }],
      dinner: [{ kind: 'evade', say: '散伙饭我没去，我在值班。' }],
      about_zhuang: [{ when: P => P.brk('xiao', 'where'), kind: 'truth', say: '……那只蝴蝶耳钉是我亲手设计的，只送给过清纯。我们……在谈恋爱。', reveal: ['f_xiao_ear'] },
        { kind: 'evade', say: '清纯是我班上的学生。' }]
    }
  },
  show: {
    xue: {
      c_piano: { say: '……', brk: ['where'] },
      c_xue_album: { say: '……那是很久以前的事了。', brk: ['qin'] },
      d_nails: { say: '……是我装的。可那些钉子要不了她的命。', brk: ['where', 'victim'] }
    },
    zheng: { c_cctv_log: { say: '……我是回了学校。', brk: ['where'] }, c_zheng_diary: { say: '……', brk: ['qin'] } },
    zhuang: {
      c_zhuang_mud: { say: '操场边上到处是泥，谁鞋上没有？' },
      c_cctv_log: { say: '……我没直接回去。我在小树林那边走了很久，九点四十才进的楼。', reveal: ['f_zhuang_crack'] },
      c_zhuang_mail: { say: '……那是我家里的事。我妈嫁进秦家，最后死在医院里——跟你们没关系。', reveal: ['f_zhuang_sis'] },
      c_xiao_ear: { say: '（脸色一下子白了）……萧老师口袋里的东西，问他去。' },
      c_woods: { say: '那些男人的东西，跟我有什么关系？' },
      d_disguise: { say: '女扮男装？你们电视剧看多了吧。' },
      d_mud: { say: '我说过我在树林里走过，鞋上有泥怎么了？' },
      d_ear: { say: '那种耳钉到处都有卖的，凭什么说是我的？' },
      d_motive: { say: '……她害死了我妈。可那又怎样？恨一个人，不等于杀了她。' },
      d_zhuang: { say: '（突然冷下来）你们有证据，就抓我。' },
      c_jia_body: { say: '……别给我看这个。' }
    },
    wei: { c_wei_note: { say: '……', brk: ['qin'] }, c_cctv_log: { say: '我九点二十就走了，监控上不是拍得清清楚楚吗？' } },
    xiao: {
      c_xiao_ear: { say: '……', brk: ['where'] },
      c_cctv_log: { say: '我九点半进的楼，在巡逻。', reveal: ['f_xiao_ev'] },
      c_xiao_sms: { say: '……', brk: ['victim'] },
      c_xiao_buy: { say: '……那瓶药是我买的。我是想过让她闭嘴——可我还没动手，她就已经死了。药到现在都没开封。', reveal: ['f_xiao_buy'] }
    }
  },
  contra: [
    { a: 'f_zhuang_lie', b: 'c_cctv_log', who: 'zhuang', add: 2, by: ['wei', 'xiao'], say: '监控拍到你九点四十才进宿舍楼。你不是说九点零五就直接回宿舍了吗？' },
    { a: 'f_zhuang_lie', b: 'c_zhuang_mud', who: 'zhuang', add: 1.5, by: ['xue', 'wei'], say: '你说一直没出门，那鞋底的湿泥是哪来的？' },
    { a: 'f_zhuang_frame', b: 'f_zhuang_lie', who: 'zhuang', add: 1.5, by: ['zheng', 'xue'], say: '你一会儿说一直在宿舍没出门，一会儿又说看见萧老师从她宿舍出来——你到底在哪？' },
    { a: 'f_zhuang_frame', b: 'c_woods', who: 'zhuang', add: 2, by: ['zheng', 'xue'], say: '绳子跟男装一起藏在小树林里。萧老师从宿舍拿着绳子出来，再跑去树林里藏？' },
    { a: 'f_zhuang_frame', b: 'd_xiao_late', who: 'zhuang', add: 1.5, by: ['wei', 'zheng'], say: '萧老师九点半才进楼，那时黑衣人已经出去了，她早就死了。你看见他拿着绳子，又能说明什么？' }
  ],
  links: [
    { a: 'c_qin_body', b: 'c_powder', reveal: ['d_qin_poison'], by: ['wei', 'zheng'] },
    { a: 'c_powder', b: 'f_wei_toast', reveal: ['d_qin_poison'], by: ['wei', 'zheng'] },
    { a: 'c_powder', b: 'f_zheng_toast', reveal: ['d_qin_poison'], by: ['zheng', 'wei'] },
    { a: 'f_xue_plan', b: 'd_qin_poison', reveal: ['d_jia_why'], by: ['xiao', 'zheng'] },
    { a: 'f_xue_trap', b: 'd_qin_poison', brk: { xue: ['victim'] } },
    { a: 'c_piano', b: 'c_jia_body', reveal: ['d_nails'], by: ['wei', 'xiao'] },
    { a: 'f_xue_trap', b: 'c_jia_body', reveal: ['d_nails'], by: ['xiao', 'wei'] },
    { a: 'c_piano', b: 'c_xue_album', brk: { xue: ['where'] } },
    { a: 'f_xue_woods', b: 'c_cctv_log', reveal: ['d_window'], by: ['zheng', 'wei'] },
    { a: 'c_piano', b: 'c_cctv_log', reveal: ['d_window'], by: ['wei', 'zheng'] },
    { a: 'f_zheng_door', b: 'c_cctv_log', reveal: ['d_zheng_late'], by: ['wei', 'xiao'] },
    { a: 'f_zheng_door', b: 'd_window', reveal: ['d_zheng_late'], by: ['xiao', 'wei'] },
    { a: 'f_xiao_jia', b: 'c_cctv_log', reveal: ['d_xiao_late'], by: ['zheng', 'wei'] },
    { a: 'f_xiao_jia', b: 'd_window', reveal: ['d_xiao_late'], by: ['wei', 'zheng'] },
    { a: 'f_wei_ev', b: 'c_cctv_log', reveal: ['d_wei_out'], by: ['zheng', 'xiao'] },
    { a: 'f_zheng_saw', b: 'd_window', reveal: ['d_wei_out'], by: ['xiao', 'xue'] },
    { a: 'c_xiao_buy', b: 'c_powder', reveal: ['d_xiao_powder'], by: ['zheng', 'wei'] },
    { a: 'f_xiao_buy', b: 'c_powder', reveal: ['d_xiao_powder'], by: ['wei', 'zheng'] },
    { a: 'c_qin_body', b: 'f_wei_stab', reveal: ['d_knife_wei'], by: ['xue', 'xiao'] },
    { a: 'c_qin_body', b: 'f_zheng_night', reveal: ['d_knife_zheng'], by: ['xiao', 'xue'] },
    { a: 'c_cctv_log', b: 'f_wei_pass', reveal: ['d_black'], by: ['xiao', 'xue'] },
    { a: 'c_woods', b: 'c_cctv_log', reveal: ['d_disguise'], by: ['xiao', 'wei'] },
    { a: 'f_xue_woods', b: 'c_woods', reveal: ['d_disguise'], by: ['xue', 'zheng'] },
    { a: 'c_woods', b: 'c_zhuang_mud', reveal: ['d_mud'], by: ['wei', 'xue'] },
    { a: 'f_zhuang_crack', b: 'c_woods', reveal: ['d_mud'], by: ['xue', 'zheng'] },
    { a: 'c_woods', b: 'c_jia_body', reveal: ['d_rope'], by: ['zheng', 'xue'] },
    { a: 'f_xiao_jia', b: 'f_xiao_ear', reveal: ['d_ear'], by: ['wei', 'zheng'] },
    { a: 'c_xiao_ear', b: 'f_xiao_ear', reveal: ['d_ear'], by: ['zheng', 'wei'] },
    { a: 'c_xiao_ear', b: 'c_jia_body', brk: { xiao: ['where'] } },
    { a: 'f_zheng_door', b: 'c_jia_body', brk: { xiao: ['where'] } },
    { a: 'c_wei_note', b: 'c_qin_body', brk: { wei: ['where'] } },
    { a: 'f_zheng_night', b: 'f_wei_ev', brk: { wei: ['where'] } },
    { a: 'c_cctv_log', b: 'f_zheng_ev', brk: { zheng: ['where'] } },
    { a: 'c_zhuang_mail', b: 'c_jia_body', reveal: ['d_motive'], by: ['xue', 'wei'] },
    { a: 'f_zhuang_sis', b: 'c_jia_body', reveal: ['d_motive'], by: ['wei', 'xue'] },
    { a: 'd_disguise', b: 'd_mud', reveal: ['d_zhuang'], say: false },
    { a: 'd_ear', b: 'd_disguise', reveal: ['d_zhuang'], say: false },
    { a: 'd_ear', b: 'd_black', reveal: ['d_zhuang'], say: false },
    { a: 'd_mud', b: 'd_black', reveal: ['d_zhuang'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['xiao', 'zheng'], say: '秦老大身上两种刀伤，可真正要命的是毒。下手的人不止一个。' },
    { id: 'o2', who: ['wei', 'xue'], say: '贾美丽背上那些小伤口像是钉子扎的，可她是被勒死的。' },
    { id: 'o3', who: ['zheng', 'wei'], say: '宿舍楼大门有监控，可拍不到人去了男生那边还是女生那边。' },
    { id: 'o4', who: ['xiao', 'xue'], ask: { to: 'wei', topic: 'dinner' } },
    /* 第二轮先把能逼出实话的证据摆给无辜者（困难难度预算少，指向庄清纯的推论排在后面，未必轮得到） */
    { id: 'p1', r: 2, when: P => P.has('c_cctv_log') && !P.brk('zheng', 'where'), who: ['wei', 'xiao', 'xue'], show: { to: 'zheng', id: 'c_cctv_log' } },
    { id: 'p2', r: 2, when: P => P.has('c_piano') && !P.brk('xue', 'where'), who: ['wei', 'zheng', 'xiao'], show: { to: 'xue', id: 'c_piano' } },
    { id: 'p3', r: 2, when: P => P.has('c_xiao_ear') && !P.brk('xiao', 'where'), who: ['zheng', 'wei', 'xue'], show: { to: 'xiao', id: 'c_xiao_ear' } },
    { id: 'p4', r: 2, when: P => P.has('c_wei_note') && !P.brk('wei', 'qin'), who: ['zheng', 'xiao', 'xue'], show: { to: 'wei', id: 'c_wei_note' } }
  ],
  rebut: [
    { cut: 'd_disguise', say: '那些男人的衣服跟我有什么关系？谁规定戴假发的就是女的？', counter: '你一开始说九点零五就直接回了宿舍，监控拍到你九点四十才进楼。偏偏那段时间里，有个乔装的人在楼里待了十分钟。', counterWhen: P => P.has('c_cctv_log', 'f_zhuang_lie') },
    { cut: 'd_ear', say: '蝴蝶耳钉到处都有卖的，凭什么说是我的？', counter: '那是萧老师亲手设计的，独一无二，只送给了你。另一只呢？', counterWhen: P => P.has('f_xiao_ear'), counterBy: ['wei', 'zheng', 'xue'] }
  ],
  frame: { say: '有件事我一直不敢说……九点四十我回宿舍的时候，看见萧老师从贾美丽宿舍里出来，手里拿着一根绳子。', reveal: ['f_zhuang_frame'], push: { xiao: 2 }, when: P => P.has('f_zhuang_crack') && !P.has('f_xiao_jia') },
  deck: {
    zhuang: {
      where: [
        { kind: 'lie', say: '我在校门口和美丽分开以后……心里乱，到处走了走。', tip: '原文推荐：先别把行踪说死', vol: 1 },
        { kind: 'truth', say: '……是我。我换了男装，躲在她宿舍的厕所里，等她回来。', confess: 1 }
      ],
      victim: [{ kind: 'truth', say: '……她拿我妈的命换钱。是我勒死了她。', confess: 1 }]
    }
  },
  finals: {
    xue: [{ kind: 'truth', say: '我做过的事我认。可贾美丽不是我杀的。' }, { kind: 'evade', say: '该说的我都说了。' }],
    zheng: [{ kind: 'truth', say: '贾美丽……我从来没想过伤她。' }, { kind: 'evade', say: '……我没什么要说的了。' }],
    zhuang: [{ kind: 'lie', say: '美丽是我最好的朋友……你们真要冤枉我，我也没办法。' }],
    wei: [{ kind: 'truth', say: '贾美丽回楼的时候，我已经走了。她的死跟我没关系。' }, { kind: 'evade', say: '各位，我该说的都说了。' }],
    xiao: [{ kind: 'truth', say: '那晚我在巡逻。贾美丽不是我害的。' }, { kind: 'evade', say: '大家自己判断吧。' }]
  },
  questions: [
    { q: '秦老大真正的死因是什么？下手的是谁？', opts: ['中毒——贾美丽在散伙饭上下的心力交瘁粉', '韦小弟捅的那一刀', '郑友好的乱刀', '郑友好下的迷药'], a: 0 },
    { q: '贾美丽背上的钉伤是怎么来的？', opts: ['薛媚娘在琴房钢琴里设的机关', '凶手行凶时扎的', '秦老大派人打的', '萧体育弄的'], a: 0 },
    { q: '贾美丽为什么要毒死秦老大？', opts: ['她收到匿名短信说秦老大要杀她，又在琴房被钉子扎伤', '秦老大抛弃了她', '秦专家让她这么做的', '她撞见秦老大捅人'], a: 0 },
    { q: '勒死贾美丽的人，动机是什么？', opts: ['贾美丽勒索秦专家，秦专家为凑钱换掉了凶手母亲的救命药', '贾美丽抢了凶手的男朋友', '艺考名额之争', '贾美丽撞见凶手偷东西'], a: 0 },
    { q: '是谁擦掉了贾美丽宿舍门外的血迹？', opts: ['萧体育', '庄清纯', '郑友好', '薛媚娘'], a: 0 },
    { q: '郑友好九点三十一去贾美丽宿舍做什么？', opts: ['想向她表白，敲门没人应', '去杀她', '去找庄清纯', '去还东西'], a: 0 }
  ],
  sideText: { xue: '隐藏 2008 年 W 市地震里发生的事', zheng: '隐瞒你母亲和弟弟的事', zhuang: '隐藏你和秦老大的兄妹关系', wei: '隐瞒你父亲的事', xiao: '隐瞒你和庄清纯的关系、清理现场的事' },
  sides: {
    xue: G => !G.pub.includes('f_xue_quake'),
    zheng: G => !G.pub.includes('f_zheng_why'),
    zhuang: G => !G.pub.includes('f_zhuang_sis'),
    wei: G => !G.pub.includes('f_wei_dad'),
    xiao: G => !G.pub.includes('f_xiao_jia') && !G.pub.includes('f_xiao_ear')
  },
  timeline: [
    ['凌晨 02:30', '翻窗进琴房，在钢琴里装钉子机关', '—', '—', '—', '—', '—'],
    ['18:00', '发短信让贾美丽散伙饭后去琴房拿琴谱', '—', '—', '—', '—', '收到短信'],
    ['19:00', '—', '散伙饭上给秦老大下迷药', '散伙饭', '散伙饭', '—', '散伙饭上给秦老大敬酒下毒'],
    ['20:30', '—', '散伙饭', '散伙饭', '散伙饭', '开始巡逻校园', '散伙饭'],
    ['20:50', '躲进小树林盯着琴房', '散伙饭', '散伙饭', '散伙饭', '巡逻', '散伙饭'],
    ['21:00', '—', '说回家了，跟着秦、韦二人', '和贾美丽走回学校', '和秦老大回宿舍拿行李', '巡逻', '和庄清纯走回学校'],
    ['21:05', '盯着琴房', '跟踪', '校门口分开，去小树林', '—', '巡逻', '去琴房拿琴谱'],
    ['21:10', '看见树林另一头有人穿衣服', '—', '换上男装、假发，拿上绳子', '—', '巡逻', '在琴房被钉子扎伤'],
    ['21:15', '看见贾美丽颤颤巍巍离开', '躲在宿舍楼下树后', '往宿舍楼走', '进秦老大宿舍捅了他一刀（秦老大同时毒发）', '巡逻', '往宿舍走'],
    ['21:20', '进琴房清理机关', '看见韦小弟走远', '进楼，躲进贾美丽宿舍的厕所', '出楼，和黑衣“男生”擦肩而过', '巡逻', '—'],
    ['21:22', '清理', '进秦老大宿舍，对尸体乱刺', '等着', '—', '巡逻', '—'],
    ['21:25', '清理', '在秦老大宿舍', '从背后勒死了她', '—', '巡逻', '摇摇晃晃回到宿舍，遇害'],
    ['21:28', '清理', '离开秦老大宿舍，去贾美丽宿舍', '—', '—', '巡逻', '—'],
    ['21:30', '清理', '—', '出楼，回小树林换回衣服', '—', '进宿舍楼巡逻', '—'],
    ['21:31', '—', '敲贾美丽的门，没人应', '—', '—', '—', '—'],
    ['21:35', '—', '出楼，回家', '—', '—', '—', '—'],
    ['21:37', '—', '—', '—', '—', '换灯泡，开门发现她死了，藏起耳钉，擦掉血迹', '—'],
    ['21:40', '离开琴房，回教师宿舍', '—', '回到自己宿舍', '—', '—', '—'],
    ['21:45', '—', '—', '—', '—', '去男生宿舍巡逻', '—'],
    ['22:00', '—', '—', '—', '—', '发现秦老大，和司机报警', '—']
  ],
  endings: {
    zhuang: { title: '血海无涯', text: '庄清纯被带走时，耳朵上只剩一只蝴蝶耳钉。\n\n那一夜，有人下迷药，有人捅刀，有人设机关借刀杀人，有人想下毒却晚了一步。贾美丽以为秦老大要杀她，先下了毒；而她自己，死在了曾经最好的朋友手里。\n\n学海无涯。淹没他们的，从来不是考试。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n高考如期举行。庄清纯走进考场时，耳朵上戴着一对新的耳钉。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n两具尸体，四种凶器，一个夏天。案卷被锁进了档案室。' }
  },
  epilogues: [
    { role: 'xue', text: G => G.pub.includes('f_xue_plan') ? '薛媚娘：借刀杀人的事败露，她的星途彻底结束了。' : G.pub.includes('f_xue_quake') ? '薛媚娘：W 市的事终究被翻了出来。她在秦老大的灵前站了很久。' : '薛媚娘：相册里那张被抠掉脸的照片，她烧掉了。' },
    { role: 'zheng', text: G => G.pub.includes('f_zheng_night') ? '郑友好：侮辱尸体，他没能参加高考。他说，能替弟弟出这口气，值了。' : '郑友好：他把那把瑞士军刀扔进了河里，第二天照常去考场。' },
    { role: 'wei', text: G => G.pub.includes('f_wei_stab') ? '韦小弟：那一刀没要秦老大的命，却要了他的前途。' : '韦小弟：那本记满秦老大行踪的笔记本，他再也用不上了。' },
    { role: 'xiao', text: G => G.pub.includes('f_xiao_jia') ? '萧体育：清理现场、隐瞒证据，他丢了工作。' : '萧体育：那只耳钉一直在他口袋里，他不知道该还给谁。' }
  ],
  secrets: [
    { words: ['鱼线', '琴盖', '支撑杆'], ok: ['c_piano', 'f_xue_trap'] },
    { words: ['借刀杀人', '匿名'], ok: ['f_xue_plan', 'd_jia_why'] },
    { words: ['地震', 'W市', 'W 市'], ok: ['f_xue_quake'] },
    { words: ['我下了迷药', '下的迷药', '往他酒里'], ok: ['f_zheng_drug'] },
    { words: ['乱刺', '瑞士军刀'], ok: ['f_zheng_night'] },
    { words: ['表白', '喜欢她'], ok: ['f_zheng_love'] },
    { words: ['弟弟', '强奸'], ok: ['c_zheng_diary', 'f_zheng_why'] },
    { words: ['水果刀', '捅了一刀', '捅了他'], ok: ['f_wei_stab'] },
    { words: ['剽窃', '曲子'], ok: ['f_wei_dad'] },
    { words: ['耳钉'], ok: ['c_xiao_ear', 'f_xiao_jia', 'f_xiao_ear'] },
    { words: ['谈恋爱', '地下情'], ok: ['f_xiao_ear'] },
    { words: ['勒索'], ok: ['c_xiao_sms', 'f_xiao_sms', 'c_zhuang_mail', 'f_zhuang_sis'] },
    { words: ['擦掉', '擦干净'], ok: ['f_xiao_jia'] },
    { words: ['清理装置', '收拾装置'], ok: ['f_xue_woods', 'f_xue_trap'] },
    { words: ['假发', '男装', '厕所'], ok: ['c_woods', 'd_disguise'] },
    { words: ['换衣服', '穿衣服'], ok: ['c_woods', 'f_xue_woods'] },
    { words: ['继母', '继兄', '我妈嫁', '特效药'], ok: ['f_zhuang_sis', 'c_zhuang_mail'] },
    { words: ['没开封', '网购'], ok: ['c_xiao_buy', 'f_xiao_buy'] }
  ],
  confess: /(?<!不)是我(勒|杀|害死|下的手)|(?<!不是)我(勒死|勒住|杀了|害死|下的手)|(?<!不)人是我|我换(上)?了?男装|我躲在她(宿舍)?的?厕所/
});
/* 嫁祸（困难难度的 talk F）：只在她已经改口“在小树林走了很久”、萧体育还没招认开门发现尸体时说（05_lite 不给 F 带 when，这里补上） */
(XH.talk.find(t => t.id === 'F') || {}).when = P => P.has('f_zhuang_crack') && !P.has('f_xiao_jia');
