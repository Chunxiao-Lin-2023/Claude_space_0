/* 《惊魂首映》：原文 text/jh_*.txt。简写格式（05_lite.js 编译）。游戏版复盘 text/jh_game.txt（truthGame）。
   2018 年 4 月 19 日电影首映礼，女主角甄演员 18:45 死在后台化妆室。毒在定妆喷雾里；半杯水里另有安眠药。
   和原作不同、为游戏补的东西（2026-12）：
   · 监控只装在厕所门口（走廊其他地方没有），当天只拍到四次进厕所：12:50 甜记者、14:00 严歌手、14:40 魏学霸、15:30 程导演。
   · 严歌手外套口袋里的屈臣氏小票（13:41），原作只写在他的人物剧本里；衣柜里的应援手环（现场深入）。
   · 甜记者看见白经纪 17:10 回到媒体区、坐在她前排直到 18:50（用来戳破严歌手的嫁祸）。
   · 去掉了“确诊单是伪造的”（原作没有，真假到最后也没人知道）。 */
SC_ORDER.push('jinghun');
defineScript({
  id: 'jinghun', title: '惊魂首映', sub: '首映礼后台毒杀案', minutes: '30–45 分钟',
  blurb: '2018 年 4 月 19 日，电影《为妳打 call！》首映礼。电影快放完时，后台传来消息：女主角甄演员死在化妆室里。她手边掉着一瓶定妆喷雾，桌上还有半杯水。五个人那天都进过后台。只有凶手会说谎。',
  victim: '甄演员', victimId: 'zhen', victimAlias: ['甄老师', '女主角'], killer: 'yan', suspects: ['bai', 'wei', 'cheng', 'yan', 'tian'],
  bg: 'jh_bg', truth: 'jh_truth', truthGame: 'jh_game', nightTitle: '首映礼当天',
  whereQ: '4 月 19 日那天你几点在哪？进过后台化妆室吗？', sawQ: '那天在后台你看到或碰到过谁？', victimQ: '你和甄演员是什么关系？',
  detTitle: '分局刑警', detBook: '你是分局刑警。\n\n4 月 19 日，666 国际影城一号厅举行电影《为妳打 call！》首映礼。17:00 电影开始播放，5 分钟后女主角甄演员被经纪人扶进后台化妆室休息。18:50 经纪人去叫她，发现她已经没了呼吸。\n\n首映礼流程：12:30–13:15 媒体进场；13:45–15:00 媒体在后台采访；15:30 观众进场；16:10 开场；16:30 主创致词；17:00–19:00 播放电影；19:00 大合照。\n\n后台只有厕所门口装了监控，走廊和化妆室都没有。五个人当天都到过后台。只有凶手会说谎——其他人也许各有不能说的秘密，会隐瞒，但不会编造。',
  roles: {
    bai: { name: '白经纪', seal: '白', title: '甄演员的经纪人', color: '#4a5d7a', book: 'jh_bai', alias: ['经纪人', '经纪', '白'], sex: 'm',
      intro: '我是甄演员的经纪人，姓白。人是我发现的……她只是想睡一会儿，怎么就……',
      introMislead: '我只提醒一句：中午拿盒饭的时候，严歌手看我的那个眼神，我到现在都忘不了。',
      voice: '疲惫的年轻经纪人，说话克制，处处维护甄演员的形象，提到她时声音发哑；说起她时偶尔说漏“我们”又改口', dodge: ['我现在脑子很乱，让我想想。', '这个……我不想说。'] },
    wei: { name: '魏学霸', seal: '魏', title: '严歌手后援会会长，甜记者的妹妹', color: '#8a4a6a', book: 'jh_wei', alias: ['学霸', '妹妹', '魏'], sex: 'f', protects: ['yan'],
      intro: '我叫魏学霸，是严歌手后援会的会长。今天是来看首映的。',
      introMislead: '我就说一句：甄演员和她那个经纪人，关系可没那么简单。',
      voice: '十九岁的狂热粉丝，说话急、护着严歌手，心虚时声音发尖；称甜记者为“我姐”', dodge: ['你们别老盯着我！', '我不想回答。'] },
    cheng: { name: '程导演', seal: '程', title: '《为妳打 call！》的导演', color: '#6b4a2f', book: 'jh_cheng', alias: ['导演', '程'], sex: 'm',
      intro: '我是这部电影的导演。首映礼出这种事，我比谁都痛心。有什么问题，问吧。',
      introMislead: '有件事大家可以想想：严歌手以前拒绝过那么多导演，这部戏却一口就答应了。',
      voice: '有名的大导演，说话居高临下、爱讲排场，被戳到痛处会沉下脸', dodge: ['这个问题，我不想回答。', '换个问题吧。'] },
    yan: { name: '严歌手', seal: '严', title: '男主角，当红歌手', color: '#a04848', book: 'jh_yan', alias: ['歌手', '男主角', '严'], sex: 'm',
      intro: '我是严歌手，这部戏的男主角。甄老师是很好的合作伙伴……她以前自己开工作室，吃了很多苦，好不容易才熬出来。',
      voice: '当红偶像，说话温和得体、带点明星腔，被逼问时笑容发僵；提到白经纪时语气发冷，偶尔阴阳怪气', dodge: ['这个……我不太方便说。', '我们换个话题吧。'] },
    tian: { name: '甜记者', seal: '甜', title: '芒果日报八卦栏目组长', color: '#2f5f4f', book: 'jh_tian', alias: ['记者', '姐姐', '甜'], sex: 'f', protects: ['wei'],
      intro: '我是芒果日报的记者。我妹妹是严歌手的超级粉丝——这点大家应该都知道。今天我是来工作的。',
      introMislead: '我只说我知道的：程导演的采访 14:20 就结束了，后面那段时间他在哪，大家可以问问他。',
      voice: '干练的八卦记者，说话快、爱追问，护着妹妹，自己的料捂得很紧；称魏学霸为“我妹”', dodge: ['这个我不便说。', '先问别人吧。'] }
  },
  planCaption: '666 国际影城 · 首映礼后台（只有厕所门口有监控）',
  plan: { walls: [[.03, .5, .97, .5], [.03, .64, .97, .64]],
    rects: [[.03, .1, .3, .4, '甄演员的化妆室'], [.35, .1, .2, .4, '严歌手的化妆室'], [.57, .1, .2, .4, '后台采访区'], [.79, .1, .18, .4, '厕所'], [.03, .64, .94, .3, '一号厅（首映会场）']],
    labels: [[.42, .57, '后 台 走 廊', 14], [.86, .57, '厕所门口有监控', 11], [.07, .2, '衣柜', 11]] },
  spots: { c_death: [.13, .32], c_room: [.25, .4], c_toilet: [.88, .28], c_cctv: [.88, .43], c_flow: [.5, .8] },
  planAreas: [
    [.03, .12, .11, .26, null, '衣柜：第二轮可以深入调查。'],
    [.35, .1, .55, .5, null, '严歌手的化妆室：第二轮可以搜查严歌手本人。'],
    [.57, .1, .77, .5, null, '后台采访区：13:45–15:00 媒体在这里采访主创，14:30 轮到甄演员。']
  ],
  clues: {
    c_death: { r: 1, title: '死因', text: '甄演员掉在地上的定妆喷雾里装的是“一碰即亡”的毒药，这就是死因。她旁边那半杯喝剩的水里混着安眠药。法医推断死亡时间在 18:40–18:50 之间；她脸上的妆是新补的，粉扑还攥在手里。' },
    c_room: { r: 1, title: '化妆桌', text: '化妆桌上有吃完的盒饭、死者的水杯（剩半杯水）、满地的化妆品，还有一封匿名恐吓信：“甄演员，妳今日必死无疑。”' },
    c_toilet: { r: 1, title: '厕所垃圾桶', text: '厕所垃圾桶里有一双白色橡胶手套，上面残留着“一碰即亡”的毒药；还有一个空矿泉水瓶，瓶底残留的水里有安眠药。检测垃圾桶里的液体，发现正是被倒掉的原装定妆喷雾。' },
    c_cctv: { r: 1, title: '厕所门口监控', text: '厕所门口的监控（走廊其他地方没有摄像头）当天只拍到四次有人进厕所：12:50 甜记者；14:00 严歌手；14:40 魏学霸；15:30 程导演。' },
    c_flow: { r: 1, title: '首映礼流程', text: '12:30–13:15 媒体进场；13:45–15:00 媒体在后台采访；15:30–16:10 观众进场；16:10 开场；16:30 主创致词；17:00–19:00 播放电影；19:00 大合照。' },

    c_closet: { r: 2, scene: true, title: '化妆室的衣柜', text: '甄演员化妆室的衣柜里，衣架被挤到一边，柜底落着一只严歌手后援会的应援手环——有人在里面躲过。', sus: { wei: 1 } },
    c_bai_pills: { r: 2, owner: 'bai', title: '白经纪的包', text: '白经纪随身包里有一瓶助眠用的安眠药，吃掉了小半瓶。', sus: { bai: 1.5 } },
    c_bai_med: { r: 2, owner: 'bai', title: '家人的微信', text: '白经纪的微信里，家人多次找他要母亲的住院费。他回复：“钱都在她那儿，我再去求她。”', sus: { bai: .5 } },
    c_wei_chat: { r: 2, owner: 'wei', title: '姐妹俩的微信', text: '魏学霸和甜记者的聊天记录——12:40 魏学霸：“姐姐，采访甄演员的时间是什么时候？”甜记者：“14:30。”', sus: { wei: 1.5 } },
    c_wei_pills: { r: 2, owner: 'wei', title: '魏学霸的包', text: '魏学霸包里有安眠药药丸，少了几颗。', sus: { wei: 1.5 } },
    c_cheng_report: { r: 2, owner: 'cheng', title: '口袋里的确诊单', text: '程导演西装内袋里有一张折起来的甄演员怀孕确诊单。', sus: { cheng: 1.5 } },
    c_cheng_money: { r: 2, owner: 'cheng', title: '4 月 17 日的转账', text: '程导演的微信显示，4 月 17 日他给甄演员转过一大笔钱。', sus: { cheng: 1 } },
    c_yan_receipt: { r: 2, owner: 'yan', title: '外套口袋里的小票', text: '严歌手外套口袋里的购物小票：屈臣氏，4 月 19 日 13:41，定妆喷雾一瓶——和甄演员手边掉的那瓶是同一款。', sus: { yan: 1 } },
    c_yan_photos: { r: 2, owner: 'yan', title: '手机里的合照', text: '严歌手手机里有很多张和甄演员的合照。除了片场照，还有几张是深夜在餐厅包间、海边的私下合影，日期都在三月底以后。', sus: { yan: .5 } },
    c_yan_letter: { r: 2, owner: 'yan', title: '匿名信', text: '严歌手化妆室桌上有一封匿名信，里面只有一张照片：白经纪和甄演员当街拥吻。', sus: { yan: .5, bai: .5 } },
    c_tian_rec: { r: 2, owner: 'tian', title: '采访录音笔', text: '甜记者的录音笔里，是 14:30 她采访甄演员的内容。最后她问：“请问甄老师是否还单身？还是已经有了地下恋情？”白经纪随即打断，说采访时间到了。' },
    c_tian_card: { r: 2, owner: 'tian', title: '相机内存卡', text: '甜记者相机的内存卡里，有白经纪和甄演员拥吻的照片，拍摄日期是去年 11 月。', sus: { tian: 1 } }
  },
  facts: {
    f_bai_day: { who: 'bai', t: '10:00', title: '白经纪：上午送她到后台，14:30 陪她采访', text: '白经纪：10:00 开车送甄演员到后台；12:00 去拿盒饭；14:30 陪她接受采访' },
    f_bai_1705: { who: 'bai', t: '17:05', title: '白经纪：17:05 扶她进化妆室睡觉', text: '白经纪：17:05 扶她进化妆室趴着睡，说好电影快结束时来叫她去大合照；安顿好她就回了会场' },
    f_bai_1850: { who: 'bai', t: '18:50', text: '白经纪：18:50 去叫她，人已经没气了' },
    f_bai_yan: { who: 'bai', t: '12:00', text: '白经纪：12:00 拿盒饭时碰到严歌手，他恶狠狠地瞪着我' },
    f_bai_aud: { who: 'bai', title: '白经纪：程导演约她去酒店“试镜”', text: '白经纪：去年 9 月程导演约甄演员晚上 8 点到王牌酒店 233 号房“试镜”，回来她说搞定了，别的闭口不谈' },
    f_bai_letters: { who: 'bai', title: '白经纪：工作室一直收到恐吓信', text: '白经纪：电影官宣以后，工作室一直收到匿名恐吓信，骂她离严歌手远一点；我都藏起来了，没告诉她' },
    f_bai_love: { who: 'bai', title: '白经纪：我和她从高中就在一起了', text: '白经纪：我和她从高中就在一起了，五年多。为了陪她，我才当了经纪人' },
    f_bai_pills: { who: 'bai', title: '白经纪：安眠药是我自己吃的', text: '白经纪：母亲住院急需用钱，工资都在她那儿；我累得睡不着，才买了安眠药自己吃' },
    f_wei_hall: { who: 'wei', t: '15:30', text: '魏学霸：15:30 跟着观众一起进场' },
    f_wei_room: { who: 'wei', t: '14:25', title: '魏学霸：14:25 溜进化妆室，在杯子里倒了安眠药水', text: '魏学霸：14:00 在矿泉水里下了安眠药；14:25 带着水和恐吓信溜进她的化妆室；出来后把水倒进她杯子、信放桌上；14:40 把瓶子扔进厕所', sus: { wei: 1 } },
    f_wei_closet: { who: 'wei', t: '14:30', title: '魏学霸：衣柜里听到先后两个人进来', text: '魏学霸：我刚进去就有人开门，我躲进衣柜；第一个人在翻东西，待到 14:30 走了，紧接着又进来一个人，2 分钟后才走' },
    f_wei_plan: { who: 'wei', title: '魏学霸：只想让她睡过头，没想要她的命', text: '魏学霸：安眠药能让人睡三个小时——我只想让她睡过头、赶不上大合照挨骂，没想要她的命', sus: { wei: -1 } },
    f_wei_fan: { who: 'wei', title: '魏学霸：恐吓信是我写的', text: '魏学霸：恐吓信是我写的，以前也寄过好多封。严歌手是为了她才接这部戏的，我受不了' },
    f_cheng_day: { who: 'cheng', t: '12:15', title: '程导演：12:15 到后台，14:20 采访结束', text: '程导演：12:15 到后台，路过时看见甄演员和白经纪在吃盒饭；14:20 采访结束' },
    f_cheng_wc: { who: 'cheng', t: '15:30', text: '程导演：15:30 去了趟厕所；17:00 起坐在观众席看电影' },
    f_cheng_room: { who: 'cheng', t: '14:27', title: '程导演：14:27 溜进她化妆室拿走确诊单', text: '程导演：14:27 趁她在接受采访，溜进她的化妆室翻包，拿走了那张确诊单，14:30 出来' },
    f_cheng_metyan: { who: 'cheng', t: '14:30', title: '程导演：14:30 出门碰见严歌手往里走', text: '程导演：14:30 我从她化妆室出来，正碰见严歌手往里走' },
    f_cheng_bm: { who: 'cheng', title: '程导演：她拿怀孕确诊单要钱要资源', text: '程导演：4 月 17 日她发来怀孕确诊单，要钱、要资源，答应了就去打掉；我转了钱，但怀疑是假的，想拿到单子亲自去查' },
    f_cheng_yan: { who: 'cheng', title: '程导演：严歌手一口就答应了这部戏', text: '程导演：严歌手以前拒绝了很多导演，这部戏他却一口就答应了' },
    f_yan_wc: { who: 'yan', t: '14:30', title: '严歌手：14:30 一直在自己化妆室', text: '严歌手：14:00 只是去了趟厕所；14:30 一直在自己化妆室准备采访，14:45 接受采访' },
    f_yan_crack: { who: 'yan', t: '14:30', title: '严歌手改口：14:30 进过她化妆室', text: '严歌手（改口）：14:30 进过她化妆室找她对台词，她不在，我马上就出来了' },
    f_yan_nospray: { who: 'yan', title: '严歌手：从来没买过定妆喷雾', text: '严歌手：定妆喷雾这种东西我不用，也从来没买过' },
    f_yan_gift: { who: 'yan', title: '严歌手改口：喷雾是买来送她的', text: '严歌手（改口）：那瓶喷雾是我买来想送甄老师的，后来不知道放哪儿了' },
    f_yan_noletter: { who: 'yan', title: '严歌手：没收到过匿名信', text: '严歌手：没收到过什么匿名信' },
    f_yan_frame: { who: 'yan', t: '18:00', title: '严歌手：18:00 看见白经纪拿着喷雾出来', text: '严歌手：18:00 左右我去后台透气，看见白经纪从她化妆室出来，手里拿着一瓶喷雾' },
    f_yan_studio: { who: 'yan', title: '严歌手：她以前自己开工作室，很困难', text: '严歌手：甄演员以前脱离原公司自己开工作室，前期非常困难' },
    f_tian_day: { who: 'tian', t: '12:30', title: '甜记者：12:30 入场，告诉妹妹采访在 14:30', text: '甜记者：12:30 以记者身份入场；12:40 妹妹问我采访甄演员的时间，我说 14:30；12:50 去厕所补了个妆' },
    f_tian_1430: { who: 'tian', t: '14:30', title: '甜记者：14:30 采访她，追问恋情被打断', text: '甜记者：14:30 采访甄演员，最后追问地下恋情，被白经纪打断' },
    f_tian_bai: { who: 'tian', t: '17:10', title: '甜记者：白经纪 17:10 起一直坐在我前排', text: '甜记者：17:10 白经纪回到媒体区，坐在我前排，一直到 18:50 才起身去后台' },
    f_tian_fan: { who: 'tian', title: '甜记者：妹妹为严歌手连书都不念了', text: '甜记者：我妹妹魏学霸非常喜欢严歌手，为了他连书都不念了' },
    f_tian_photo: { who: 'tian', title: '甜记者：拥吻照是我拍的，寄给了严歌手', text: '甜记者：去年 11 月我在片场外拍到甄演员和白经纪拥吻，首映前两天匿名把照片寄给了严歌手，也告诉了妹妹', sus: { tian: .5 } },
    d_toilet: { who: 'deduce', title: '推论：毒是在厕所灌进喷雾的', text: '推论：毒是在厕所灌进喷雾的，手套和倒掉的原装喷雾都在那儿——下毒的人一定进过厕所；白经纪不在监控名单上', sus: { bai: -2 } },
    d_bai_pills: { who: 'deduce', title: '推论：白经纪的安眠药和那杯水无关', text: '推论：装安眠药水的矿泉水瓶扔在厕所，可白经纪一次都没进过厕所——他包里的安眠药和那杯水无关', sus: { bai: -.5 } },
    d_sleep: { who: 'deduce', title: '推论：安眠药是魏学霸下的', text: '推论：安眠药是魏学霸下的——她特意打听了 14:30 化妆室没人的时候，包里有安眠药，14:40 又进过扔矿泉水瓶的厕所', sus: { wei: .5 } },
    d_wei_no: { who: 'deduce', title: '推论：下安眠药的人不是下毒的人', text: '推论：已经放了一碰即亡的毒，就没必要再下安眠药——下安眠药的魏学霸不是下毒的人（何况她 14:40 才第一次进厕所，毒喷雾是在厕所灌的）', sus: { wei: -2.5 } },
    d_alibi: { who: 'deduce', title: '推论：甜记者和白经纪互相作证', text: '推论：14:30 前后甜记者在采访甄演员，白经纪就在旁边打断她——两人互相作证（录音笔也能证明），都没空进化妆室', sus: { tian: -1.5, bai: -.5 } },
    d_cheng: { who: 'deduce', title: '推论：程导演只想把确诊单的事压下去', text: '推论：程导演拿走确诊单是想查真假、把事压下去——首映礼是他的心血，他最怕今天出事', sus: { cheng: -1 } },
    d_cheng_time: { who: 'deduce', title: '推论：程导演进化妆室时手里没有毒喷雾', text: '推论：程导演 14:27 进化妆室，15:30 才第一次去厕所——毒是在厕所灌的，他进化妆室时手里不可能有毒喷雾', sus: { cheng: -2 } },
    d_second: { who: 'deduce', title: '推论：衣柜外的第二个人进去干什么？', text: '推论：衣柜外的第一个人是程导演（翻包拿确诊单，14:30 走）；紧跟着进去的第二个人只待了 2 分钟——他进去干什么？', sus: { yan: .5 } },
    d_yan_in: { who: 'deduce', title: '推论：第二个进化妆室的是严歌手', text: '推论：程导演 14:30 出门正碰见严歌手往里走——衣柜外的第二个人就是严歌手，他说 14:30 一直在自己化妆室是假话', sus: { yan: 3 } },
    d_receipt: { who: 'deduce', title: '推论：倒掉的原装喷雾是严歌手买的', text: '推论：严歌手 13:41 买了一瓶和她同款的定妆喷雾，14:00 就进了厕所——厕所里倒掉的原装喷雾，就是他买的那一瓶', sus: { yan: 2 } },
    d_motive: { who: 'deduce', title: '推论：严歌手觉得被背叛了', text: '推论：严歌手和她私下在交往，首映前两天却收到她和白经纪拥吻的照片——他觉得被背叛了', sus: { yan: 2 } },
    d_yan: { who: 'deduce', title: '推论：凶手是严歌手', text: '推论：14:00 在厕所换了毒喷雾，14:30 趁她在采访溜进化妆室放下——凶手是严歌手', sus: { yan: 4 } }
  },
  topics: [{ id: 'letter', q: '恐吓信、匿名照片，你知道些什么？' }, { id: 'spray', q: '那瓶定妆喷雾、那杯水，你碰过吗？' }],
  topicScope: { letter: '恐吓信是谁写的、拥吻照片是谁拍的、寄给了谁、谁收到过匿名信', spray: '定妆喷雾、半杯水、安眠药：有没有碰过、买过、换过、往里放过东西' },
  topicWords: { letter: /恐吓信|匿名信|信件|那封信|照片|拥吻|偷拍|寄/, spray: /喷雾|水杯|矿泉水|安眠药|毒药|手套|小票/ },
  about: {
    'bai:yan': '严歌手……12:00 拿盒饭的时候他狠狠瞪了我一眼。我跟他不熟，不知道哪儿得罪他了。',
    'bai:tian': '就是采访时追着问她有没有地下恋情的那个记者。',
    'wei:tian': '我姐？她就会管我。她今天是来工作的。',
    'wei:bai': '甄演员的经纪人。别的我不想说。',
    'cheng:bai': '甄演员的经纪人，年轻，做事还算周到。',
    'cheng:tian': '芒果日报的，专挖八卦。',
    'yan:bai': '他？一直跟在甄老师身边，盯人盯得很紧。',
    'yan:wei': '我后援会的会长，很能干的一个小姑娘。',
    'yan:cheng': '程导演是前辈，这部戏是他请我来的。',
    'yan:tian': '芒果日报的记者。今天采访我的时候，她看我的眼神怪怪的。',
    'tian:yan': '我跟拍他好几年了，干净得很，一条花边新闻都没有——就是我妹为他疯了。',
    'tian:cheng': '大导演。今天 14:20 他的采访结束以后，我就没再留意他。'
  },
  ans: {
    bai: {
      where: [{ kind: 'truth', say: '10:00 我开车送她到后台。12:00 去拿了两份盒饭。14:30 陪她接受媒体采访。17:00 电影开始，她说很困，我 17:05 扶她进化妆室趴着睡，说好电影快完的时候来叫她去大合照，安顿好她我就回了会场。18:50 我去叫她……她已经没气了。', reveal: ['f_bai_day', 'f_bai_1705', 'f_bai_1850'] }],
      saw: [{ kind: 'truth', say: '12:00 拿盒饭的时候碰到严歌手，他狠狠地瞪了我一眼，我跟他又不熟。', reveal: ['f_bai_yan'] }],
      victim: [
        { when: P => P.brk('bai', 'victim') || P.any('c_tian_card', 'c_yan_letter', 'f_tian_photo'), kind: 'truth', say: '……瞒不住了。我和她高中就在一起了，五年多。她进了演艺圈，我就当了她的经纪人。公司不让我们交往，我们才出来开工作室。还有件事我必须说：去年 9 月程导演约她晚上去王牌酒店 233 号房“试镜”，我劝她别去，她回来只说搞定了。', reveal: ['f_bai_love', 'f_bai_aud'] },
        { kind: 'evade', say: '我是她的经纪人。别的是她的私事，我不方便说。有件事我必须说：去年 9 月程导演约她晚上去王牌酒店 233 号房“试镜”，我劝她别去。她回来只说搞定了。', reveal: ['f_bai_aud'] }
      ],
      letter: [{ kind: 'truth', say: '电影官宣以后，工作室一直收到匿名信，骂她离严歌手远一点、说她不得好死。我怕影响她拍戏，都藏起来了。', reveal: ['f_bai_letters'] }],
      spray: [{ when: P => P.any('c_bai_pills', 'c_bai_med') || P.brk('bai', 'spray'), kind: 'truth', say: '我包里那瓶安眠药是我自己吃的。我妈住院急需用钱，工资都压在她那儿……我累得整夜睡不着，才去买的。她的水和喷雾我都没碰过。', reveal: ['f_bai_pills'] },
        { kind: 'evade', say: '她的化妆品，我从来不碰。' }],
      about_cheng: [{ kind: 'truth', say: '程导演那次“试镜”，选在酒店房间。哪有导演这么试镜的。', reveal: ['f_bai_aud'] }]
    },
    wei: {
      where: [
        { when: P => P.brk('wei', 'where'), kind: 'truth', say: '……好，我说。14:00 我在一瓶矿泉水里下了安眠药。14:25 我拿着水和一封信溜进她的化妆室，刚进去就有人开门，我赶紧躲进衣柜。那个人在翻东西，待到 14:30 走了，我刚想出来，门又开了，又进来一个人，过了 2 分钟才走。我出来把水倒进她杯子里，信放在桌上，14:40 把瓶子扔进了厕所。15:30 才跟观众一起进场。', reveal: ['f_wei_room', 'f_wei_closet', 'f_wei_hall'] },
        { kind: 'evade', say: '我 15:30 跟观众一起进的场。之前在哪……我没必要跟你们交代！', reveal: ['f_wei_hall'] }
      ],
      saw: [{ when: P => P.brk('wei', 'where') || P.brk('wei', 'saw'), kind: 'truth', say: '我躲在衣柜里，没看清脸。第一个人翻包翻得很急，待到 14:30 走了；第二个人脚步很轻，放下个什么东西，“咚”的一声，2 分钟就走了。', reveal: ['f_wei_closet'] },
        { kind: 'evade', say: '我什么都不想说。' }],
      victim: [{ kind: 'evade', say: '她是严歌手的女主角。我不喜欢她，不行吗？' }],
      letter: [{ when: P => P.brk('wei', 'where') || P.brk('wei', 'letter'), kind: 'truth', say: '……恐吓信是我写的，以前也寄过好多封。严歌手是为了她才接这部戏的，我受不了！', reveal: ['f_wei_fan'] },
        { kind: 'evade', say: '信？……我不想谈这个。' }],
      spray: [{ when: P => P.brk('wei', 'where') || P.brk('wei', 'spray'), kind: 'truth', say: '安眠药是我下的。药效三个小时，我只想让她睡过头、赶不上大合照挨骂。喷雾我碰都没碰过！', reveal: ['f_wei_plan'] },
        { kind: 'evade', say: '喷雾？我又不是她的化妆师。' }],
      about_yan: [{ kind: 'truth', say: '严歌手是最好的！你们别想往他身上泼脏水！' }]
    },
    cheng: {
      where: [
        { when: P => P.brk('cheng', 'where'), kind: 'truth', say: '……12:15 我到的后台，14:20 采访结束。14:27 我趁她在接受采访，进了她的化妆室，从包里拿走了那张确诊单，14:30 就出来了，别的什么都没碰。15:30 去了趟厕所，17:00 坐在观众席。', reveal: ['f_cheng_day', 'f_cheng_room', 'f_cheng_wc'] },
        { kind: 'evade', say: '12:15 我到的后台，路过她化妆室，看见她和白经纪在吃盒饭。14:20 采访结束。之后在忙什么，我没必要一一跟你汇报。15:30 去了趟厕所，17:00 坐在观众席。', reveal: ['f_cheng_day', 'f_cheng_wc'] }
      ],
      saw: [{ when: P => P.brk('cheng', 'saw'), kind: 'truth', say: '……14:30 我从她化妆室出来，正碰见严歌手往里走。他看见我，愣了一下。', reveal: ['f_cheng_metyan'] },
        { kind: 'evade', say: '12:15 路过她化妆室，看见她和白经纪在吃盒饭。别的……我忙得很，没工夫盯着谁。' }],
      victim: [{ when: P => P.has('c_cheng_money') || P.brk('cheng', 'victim'), kind: 'truth', say: '……4 月 17 日她发来一张怀孕确诊单，说要钱、要资源捧红她，答应了就去打掉。我转了钱，可我不信，想把单子拿到手亲自去查。首映礼是我的心血，我怎么会挑今天出事？', reveal: ['f_cheng_bm'] },
        { kind: 'evade', say: '她是我挑的女主角，我很看好她。' }],
      letter: [{ kind: 'evade', say: '恐吓信？这种东西我不清楚，你们问她身边的人。' }],
      spray: [{ kind: 'evade', say: '女演员的化妆品，我碰它干什么。' }],
      about_yan: [{ kind: 'truth', say: '严歌手以前从来不接戏，这部戏他却一口就答应了。', reveal: ['f_cheng_yan'] }]
    },
    yan: {
      where: [
        { when: P => P.has('d_yan'), kind: 'crack', say: '……（笑容僵住）我不想再说了。你们想怎么认定，就怎么认定吧。14:30 我是进去过，就两分钟。', reveal: ['f_yan_crack'] },
        { when: P => P.brk('yan', 'where') || P.has('f_cheng_metyan'), kind: 'crack', say: '……好吧，14:30 我是进去过一下，想找甄老师对台词。她不在，我马上就出来了。', reveal: ['f_yan_crack'] },
        { kind: 'lie', say: '14:00 我是去了趟厕所，监控拍到了也正常。14:30 我一直在自己化妆室准备采访，14:45 就去接受采访了。', reveal: ['f_yan_wc'] }
      ],
      saw: [{ kind: 'truth', say: '12:00 拿盒饭的时候碰见白经纪，他手里揣着两份盒饭。17:05 电影刚开始，我看见他扶着甄老师去了后台。' }],
      victim: [
        { when: P => P.has('d_motive'), kind: 'crack', say: '……我们私下是一起吃过几次饭。她以前自己开工作室，吃了很多苦，我是真心佩服她……算了，人都不在了，说这些有什么用。', reveal: ['f_yan_studio'] },
        { kind: 'lie', say: '我们就是合作伙伴。甄老师以前脱离原公司自己开工作室，前期非常困难，我挺佩服她的。', reveal: ['f_yan_studio'] }
      ],
      letter: [
        { when: P => P.has('c_yan_letter'), kind: 'crack', say: '……是收到过一封，里面一张照片。这种东西我收到过很多，没当回事。' },
        { kind: 'lie', say: '什么匿名信？我没收到过。', reveal: ['f_yan_noletter'] }
      ],
      spray: [
        { when: P => P.has('c_yan_receipt'), kind: 'crack', say: '……小票是我的。那瓶喷雾是我买来想送甄老师的，后来……随手放哪儿了，我也不记得了。', reveal: ['f_yan_gift'] },
        { kind: 'lie', say: '我是男演员，定妆喷雾这种东西我不用，也从来没买过。', reveal: ['f_yan_nospray'] }
      ]
    },
    tian: {
      where: [{ kind: 'truth', say: '12:30 我以芒果日报的名义入场。12:40 妹妹发微信问我采访甄演员的时间，我说 14:30。12:50 我去厕所补了个妆。14:30 我采访她，最后问她有没有地下恋情，她脸都变了，白经纪赶紧把我们打断。', reveal: ['f_tian_day', 'f_tian_1430'] }],
      saw: [{ kind: 'truth', say: '14:30 采访的时候，白经纪一直贴在她旁边。18:50 我听见后台有人喊，抓着相机就冲过去，看见她趴在桌上。' }],
      victim: [{ kind: 'evade', say: '她是我的采访对象。做八卦的，总得问点尖锐的。' }],
      letter: [{ when: P => P.has('c_tian_card') || P.brk('tian', 'letter'), kind: 'truth', say: '……照片是我拍的。去年 11 月在片场外，甄演员和白经纪抱在一起亲。首映前两天我匿名寄给了严歌手，也告诉了我妹妹，想让她死心。', reveal: ['f_tian_photo'] },
        { kind: 'evade', say: '这是我的消息来源，不能说。' }],
      spray: [{ kind: 'evade', checked: 1, say: '她的化妆品我没碰过。下午我不是在采访，就是在媒体区。' }],
      about_wei: [{ kind: 'truth', say: '我妹妹魏学霸非常喜欢严歌手，为了他连书都不念了。她答应过我不会乱来的。', reveal: ['f_tian_fan'] }],
      about_bai: [{ kind: 'truth', say: '甄演员的经纪人，护她护得很紧。电影放映的时候，他 17:10 回到媒体区，就坐在我前排，一直到 18:50 才起身去后台。', reveal: ['f_tian_bai'] }]
    }
  },
  show: {
    bai: {
      c_bai_pills: { when: P => !P.has('f_bai_pills'), say: '……你们翻我包了？', brk: ['spray'] },
      c_bai_med: { say: '……这是我家里的事。我妈住院，要钱。' },
      c_tian_card: { say: '……这张照片……' },
      c_yan_letter: { say: '……这张照片……' },
      c_room: { say: '又是这种信……工作室收到过好多封，我都藏起来了。', reveal: ['f_bai_letters'] }
    },
    wei: {
      c_wei_chat: { when: P => !P.has('f_wei_closet'), say: '我……我就是问问。', brk: ['where'], by: ['bai', 'cheng'] },
      c_wei_pills: { when: P => !P.has('f_wei_closet', 'f_wei_plan'), say: '……', brk: ['where', 'spray'], by: ['bai', 'cheng'] },
      c_closet: { when: P => !P.has('f_wei_closet'), say: '……那个手环……', brk: ['where'], by: ['bai', 'cheng'] },
      d_sleep: { when: P => !P.has('f_wei_closet', 'f_wei_plan', 'f_wei_fan'), say: '……是我。', brk: ['where', 'spray', 'letter'], by: ['bai', 'cheng'] },
      c_cctv: { say: '后台厕所谁都能去。我去那儿干什么，跟你们没关系。' }
    },
    cheng: {
      c_cheng_report: { when: P => !P.has('f_cheng_room'), say: '……', brk: ['where'] },
      c_cheng_money: { when: P => !P.has('f_cheng_bm'), say: '……这笔钱，说来话长。', brk: ['victim'] },
      f_wei_closet: { when: P => !P.has('f_cheng_room'), say: '……第一个人是我。', brk: ['where'] },
      d_second: { when: P => !P.has('f_cheng_metyan'), say: '……第二个人，我看见了。', brk: ['saw'] }
    },
    yan: {
      f_cheng_metyan: { when: P => !P.has('f_yan_crack'), say: '……', brk: ['where'], by: ['tian', 'bai', 'cheng'] },
      d_yan_in: { when: P => !P.has('f_yan_crack'), say: '我就进去了一下，找她对台词。这能说明什么？', brk: ['where'], by: ['tian', 'bai', 'cheng'] },
      c_yan_letter: { say: '这种匿名信，我收到过很多。' },
      c_yan_photos: { say: '拍戏的时候拍的工作照而已。' },
      c_yan_receipt: { say: '……一瓶喷雾而已，能说明什么？' },
      c_cctv: { say: '去趟厕所也有问题？' },
      c_toilet: { say: '手套？我从来不戴那种东西。' }
    },
    tian: {
      c_tian_card: { when: P => !P.has('f_tian_photo'), say: '……我说。', brk: ['letter'] },
      c_yan_letter: { when: P => P.has('c_tian_card') && !P.has('f_tian_photo'), say: '……那封是我寄的。', brk: ['letter'] },
      c_cctv: { say: '12:50 我刚进场，去补了个妆。' }
    }
  },
  showTopic: { c_tian_card: 'letter' },
  contra: [
    { a: 'f_yan_wc', b: 'f_cheng_metyan', who: 'yan', add: 1.5, by: ['cheng', 'bai', 'tian'], say: { cheng: '我 14:30 出门，正碰见你往她化妆室里走。你说你一直在自己化妆室？', _: '程导演 14:30 出门正碰见你往她化妆室里走。你说你一直在自己化妆室？' } },
    { a: 'f_yan_crack', b: 'f_wei_closet', who: 'yan', add: 1.5, by: ['tian', 'bai', 'cheng'], say: '她不在你马上就走了？衣柜里的人听见第二个人在里面待了整整两分钟，还放下了什么东西。' },
    { a: 'f_yan_nospray', b: 'c_yan_receipt', who: 'yan', add: 2, by: ['bai', 'tian', 'cheng'], say: '你说从来没买过定妆喷雾？那这张 13:41 屈臣氏的小票是谁的？' },
    { a: 'f_yan_gift', b: 'c_toilet', who: 'yan', add: 1.5, by: ['tian', 'cheng', 'bai'], say: '不知道放哪儿了？厕所垃圾桶里倒掉的就是原装定妆喷雾——你 14:00 刚进过那个厕所。' },
    { a: 'f_yan_noletter', b: 'c_yan_letter', who: 'yan', add: 1.5, by: ['bai', 'tian', 'cheng'], say: { bai: '没收到过？你化妆室桌上就放着一封，里面是我和甄演员的照片。', _: '没收到过？你化妆室桌上就放着一封，里面是白经纪和甄演员的照片。' } },
    { a: 'f_yan_noletter', b: 'f_tian_photo', who: 'yan', add: 1.5, by: ['cheng', 'bai'], say: '甜记者都认了，那张照片是她首映前两天寄给你的。你说没收到过？' },
    { a: 'f_yan_frame', b: 'f_tian_bai', who: 'yan', add: 2, by: ['cheng', 'tian'], say: { tian: '18:00？白经纪 17:10 回到媒体区就没离开过，一直坐在我前排，到 18:50 才起身。你看见的是谁？', _: '18:00？白经纪 17:10 回到媒体区就没离开过，一直坐在甜记者前排，到 18:50 才起身。你看见的是谁？' } }
  ],
  links: [
    { a: 'c_death', b: 'c_toilet', reveal: ['d_toilet'] },
    { a: 'c_toilet', b: 'c_cctv', reveal: ['d_toilet'] },
    { a: 'c_bai_pills', b: 'c_cctv', reveal: ['d_bai_pills'], by: ['tian', 'cheng'] },
    { a: 'c_bai_pills', b: 'c_toilet', reveal: ['d_bai_pills'], by: ['tian', 'cheng'] },
    { a: 'c_wei_pills', b: 'c_cctv', reveal: ['d_sleep'], by: ['bai', 'cheng'] },
    { a: 'c_wei_chat', b: 'c_tian_rec', reveal: ['d_sleep'], by: ['bai', 'cheng'] },
    { a: 'd_sleep', b: 'c_death', reveal: ['d_wei_no'], by: ['tian', 'cheng', 'bai'] },
    { a: 'f_wei_plan', b: 'c_death', reveal: ['d_wei_no'], by: ['tian', 'cheng', 'bai'] },
    { a: 'f_wei_room', b: 'c_cctv', reveal: ['d_wei_no'], by: ['tian', 'cheng', 'bai'] },
    { a: 'c_tian_rec', b: 'c_flow', reveal: ['d_alibi'] },
    { a: 'f_tian_1430', b: 'f_bai_day', reveal: ['d_alibi'] },
    { a: 'c_cheng_report', b: 'c_cheng_money', reveal: ['d_cheng'] },
    { a: 'f_cheng_bm', b: 'c_cheng_report', reveal: ['d_cheng'] },
    { a: 'f_cheng_room', b: 'c_cctv', reveal: ['d_cheng_time'], by: ['bai', 'tian'] },
    { a: 'f_cheng_room', b: 'f_cheng_wc', reveal: ['d_cheng_time'], by: ['bai', 'tian'] },
    { a: 'f_wei_closet', b: 'f_cheng_room', reveal: ['d_second'], by: ['tian', 'bai'] },
    { a: 'f_wei_closet', b: 'c_cheng_report', reveal: ['d_second'], brk: { cheng: ['where'] }, by: ['tian', 'bai'] },
    { a: 'd_second', b: 'f_cheng_metyan', reveal: ['d_yan_in'], by: ['tian', 'bai'] },
    { a: 'f_wei_closet', b: 'f_cheng_metyan', reveal: ['d_yan_in'], by: ['tian', 'bai'] },
    { a: 'c_yan_receipt', b: 'c_toilet', reveal: ['d_receipt'], say: false },
    { a: 'c_yan_receipt', b: 'c_cctv', reveal: ['d_receipt'], say: false },
    { a: 'c_yan_photos', b: 'c_yan_letter', reveal: ['d_motive'], say: false },
    { a: 'c_yan_photos', b: 'f_tian_photo', reveal: ['d_motive'], say: false },
    { a: 'c_tian_card', b: 'c_yan_letter', brk: { tian: ['letter'] } },
    { a: 'd_yan_in', b: 'd_toilet', reveal: ['d_yan'], say: false },
    { a: 'd_yan_in', b: 'c_cctv', reveal: ['d_yan'], say: false },
    { a: 'd_yan_in', b: 'd_receipt', reveal: ['d_yan'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['bai', 'cheng'], say: '毒在定妆喷雾里，一碰就死。可她杯子里又有安眠药——下药的和下毒的，未必是同一个人。' },
    { id: 'o2', who: ['tian', 'cheng'], say: '手套和原装喷雾都在厕所垃圾桶里。厕所门口的监控拍到四个人进去过，白经纪不在里面。' },
    { id: 'o3', who: ['cheng', 'tian'], say: '恐吓信上写着“今日必死无疑”。这么明目张胆，倒像是故意吓人的。' },
    { id: 'p3', r: 2, when: P => P.has('d_yan_in', 'd_toilet', 'd_wei_no') && P.any('d_cheng', 'd_cheng_time') && !P.has('d_yan'), who: ['bai', 'tian'], say: '下安眠药的是魏学霸，程导演只拿了确诊单。剩下那个 14:00 去厕所换喷雾、14:30 趁她在采访溜进化妆室放下的人——严歌手，就是你。', reveal: ['d_yan'] }
  ],
  rebut: [
    { cut: 'd_yan_in', say: '我是进去过，找甄老师对一下台词，她不在我就走了。进过化妆室的又不止我一个，凭什么是我？', counter: '进过化妆室的是有三个人：一个下安眠药，一个拿确诊单，只有你进去两分钟、放下东西就走。而且你 14:00 刚去过厕所——毒喷雾就是在厕所里灌的。', counterWhen: P => P.has('d_toilet'), counterBy: ['tian', 'bai', 'cheng'] },
    { cut: 'd_motive', say: '合照是拍戏时的工作照，匿名信谁都可能收到。我们就是合作伙伴。', counter: '工作照？深夜的餐厅包间、海边，日期都在三月底以后。偏偏首映前两天，你收到她和白经纪接吻的照片。', counterWhen: P => P.has('c_yan_photos') && P.any('c_yan_letter', 'f_tian_photo'), counterBy: ['bai', 'cheng', 'tian'] }
  ],
  frame: { say: '有件事我一直没说。电影放到一半，大概 18:00，我去后台透气，看见白经纪从她化妆室出来，手里拿着一瓶喷雾。', reveal: ['f_yan_frame'], push: { bai: 3 } },
  questions: [
    { q: '致命的毒药下在哪里？', opts: ['定妆喷雾', '半杯水', '盒饭', '矿泉水瓶'], a: 0 },
    { q: '水里的安眠药是谁下的？', opts: ['魏学霸', '白经纪', '严歌手', '甜记者'], a: 0 },
    { q: '14:27 溜进化妆室翻包的人是谁？去干什么？', opts: ['程导演，拿走怀孕确诊单', '严歌手，放毒喷雾', '魏学霸，放恐吓信', '白经纪，送盒饭'], a: 0 },
    { q: '白经纪和甄演员拥吻的照片是谁寄给严歌手的？', opts: ['甜记者', '魏学霸', '程导演', '白经纪自己'], a: 0 },
    { q: '严歌手为什么要杀甄演员？', opts: ['和她私下交往，却收到她和白经纪拥吻的照片，觉得被背叛', '怕她抢了自己的风头', '被她拿怀孕的事勒索', '替后援会出气'], a: 0 },
    { q: '甄演员是什么时候中毒身亡的？', opts: ['18:45 左右醒来补妆、用了定妆喷雾时', '14:30 采访时', '16:30 致词时', '17:05 刚进化妆室时'], a: 0 }
  ],
  sideText: { bai: '隐瞒你和甄演员的恋情（尽力维护她的公众形象）', wei: '别让人知道那些恐吓信是你寄的（你最想护着的，是严歌手）', cheng: '隐瞒你被甄演员拿怀孕确诊单勒索的事', tian: '隐瞒你偷拍并匿名寄出照片的事' },
  sides: {
    bai: G => !G.pub.includes('f_bai_love'),
    wei: G => !G.pub.includes('f_wei_fan'),
    cheng: G => !G.pub.includes('f_cheng_bm'),
    tian: G => !G.pub.includes('f_tian_photo')
  },
  timeline: [
    ['10:00', '开车送她到后台', '—', '—', '10:30 到后台化妆', '—', '到后台化妆'],
    ['12:00', '去拿两份盒饭，被严歌手瞪了一眼', '—', '12:15 到后台，看见她和白经纪吃盒饭', '出去拿盒饭，瞪了白经纪一眼', '—', '和白经纪吃盒饭'],
    ['12:40', '—', '发微信问姐姐采访时间', '会场忙', '—', '12:30 入场；回妹妹“14:30”；12:50 去厕所补妆', '—'],
    ['13:30', '—', '—', '—', '去屈臣氏买了一瓶她常用的定妆喷雾（13:41 小票）', '—', '—'],
    ['14:00', '—', '在矿泉水里下安眠药', '采访到 14:20 结束', '在厕所戴手套倒掉原装喷雾、灌进毒药，手套扔进垃圾桶', '—', '—'],
    ['14:25', '陪她去采访', '带着水和恐吓信溜进化妆室，听见有人来，躲进衣柜', '14:27 溜进化妆室翻包', '—', '—', '后台接受采访'],
    ['14:30', '采访中，打断甜记者的追问', '衣柜里', '拿走确诊单，出门碰见严歌手', '进化妆室，把毒喷雾放在桌上显眼处', '追问地下恋情', '接受采访'],
    ['14:32', '—', '出来倒水、放信', '—', '离开', '—', '—'],
    ['14:40', '—', '把瓶子扔进厕所', '—', '14:45 接受采访', '—', '—'],
    ['15:30', '—', '跟观众一起进场', '去了趟厕所', '—', '—', '—'],
    ['16:30', '觉得她精神恍惚', '观众席，看出她精神不济', '主创致词', '主创致词，发现她一脸疲惫', '媒体区', '致词时开始犯困'],
    ['17:05', '扶她进化妆室趴着睡，17:10 回到媒体区', '观众席', '观众席', '看着他们离开', '媒体区，白经纪坐在前排', '在化妆室睡着'],
    ['18:45', '媒体区', '观众席', '观众席', '—', '媒体区', '醒来补妆，用了定妆喷雾，中毒身亡'],
    ['18:50', '来叫她，发现没气了，报警', '看见后台骚动', '被叫去后台', '跟着程导演跑去后台', '冲去后台', '—']
  ],
  endings: {
    yan: { title: '为妳打 call', text: '严歌手被带走的时候，首映礼的大屏幕上还在放电影的片尾——他和她并肩站在海边，字幕写着“为妳打 call”。\n\n他以为自己是被背叛的那个。可他不知道，那张照片是谁拍的、为什么偏偏在首映前两天寄到他手里。\n\n一瓶定妆喷雾，三个小时的安眠药，让她在睡梦里多活了一个半小时。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n第二天的头条是“首映礼惊魂：女星命丧后台”。严歌手在镜头前红了眼眶，说会永远记得这位搭档。\n\n那张 13:41 的屈臣氏小票，后来被扔进了影城门口的垃圾桶。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n电影票房大卖。“女主角离奇死亡”成了最好的宣传。' }
  },
  epilogues: [
    { role: 'wei', text: G => G.pub.includes('f_wei_room') ? '魏学霸：下安眠药、躲在衣柜里的事都说了出来。她解散了后援会，回学校去念书了。' : '魏学霸：她把衣柜里听到的那两分钟，烂在了肚子里。' },
    { role: 'cheng', text: G => (G.pub.includes('f_cheng_bm') ? '程导演：确诊单和那笔转账的事传了出去，单子是真是假，再也没人能去问她了。' : '程导演：他把那张确诊单烧了，到最后也不知道是真是假。') + (G.pub.includes('f_bai_aud') ? '酒店 233 号房“试镜”的事也被翻了出来，他的下一部电影，没有一个演员敢接。' : '电影票房很好。') },
    { role: 'bai', text: G => G.pub.includes('f_bai_love') ? '白经纪：他终于能当着所有人的面说：她是我女朋友。可她已经听不见了。' : '白经纪：他到最后也没说出他们的关系。他说，这是她最后的公众形象。' },
    { role: 'tian', text: G => G.pub.includes('f_tian_photo') ? '甜记者：她没有发那条独家新闻。她说，那张照片已经害死一个人了。' : '甜记者：那张内存卡还在她的相机里，她没敢再打开。' }
  ],
  idle: {
    bai: ['……她说就睡一会儿的。'],
    wei: ['首映都还没放完……'],
    cheng: ['这首映，算是毁了。'],
    yan: ['甄老师她……唉。'],
    tian: ['这条新闻，我都不知道该不该发。']
  },
  finals: {
    wei: [{ kind: 'truth', say: '我承认我讨厌她，可我从来没想让她死。严歌手……求你们再好好想想。' }, { kind: 'evade', say: '该说的我都说了。' }],
    bai: [{ kind: 'truth', say: '不管你们怎么看她，她不该这样走。请别再往她身上泼脏水，把害她的人找出来。' }, { kind: 'evade', say: '该说的我都说了，大家自己判断吧。' }]
  },
  confess: /(?<!不)(是我|我)(杀|害死|毒死|下的手|下的毒|干的)|(?<!不)人是我|喷雾是我(放|换|灌)|我(换|放|灌)(了|的)?(那瓶)?(毒)?喷雾|毒是我|手套是我/,
  secrets: [
    { words: ['高中就在一起', '男朋友', '女朋友', '交往'], ok: ['c_tian_card', 'c_yan_letter', 'f_bai_love', 'f_tian_photo'] },
    { words: ['衣柜'], ok: ['f_wei_closet', 'c_closet'] },
    { words: ['恐吓信是我', '我写的信'], ok: ['f_wei_fan'] },
    { words: ['我下的药', '药是我下', '安眠药是我', '矿泉水是我'], ok: ['f_wei_room', 'f_wei_plan'] },
    { words: ['确诊单', '怀孕', '打掉'], ok: ['c_cheng_report', 'f_cheng_bm'] },
    { words: ['酒店', '233'], ok: ['f_bai_aud'] },
    { words: ['屈臣氏', '小票', '买了一瓶'], ok: ['c_yan_receipt'] },
    { words: ['偷拍', '拍到他们', '拍到甄', '寄给了严'], ok: ['c_tian_card', 'f_tian_photo'] },
    { words: ['碰见严歌手', '撞见严歌手'], ok: ['f_cheng_metyan'] }
  ]
});
