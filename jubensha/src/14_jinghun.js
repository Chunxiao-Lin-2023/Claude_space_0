/* 《惊魂首映》：原文 text/jh_*.txt。简写格式（05_lite.js 编译）。
   2018 年 4 月 19 日电影首映礼，女主角甄演员 18:45 死在后台化妆室。毒在定妆喷雾里；半杯水里另有安眠药。 */
SC_ORDER.push('jinghun');
defineScript({
  id: 'jinghun', title: '惊魂首映', sub: '首映礼后台毒杀案', minutes: '30–45 分钟',
  blurb: '2018 年 4 月 19 日，电影《为妳打 call！》首映礼。电影快放完时，后台传来消息：女主角甄演员死在化妆室里。她手边掉着一瓶定妆喷雾，桌上还有半杯水。五个人那天都进过后台。只有凶手会说谎。',
  victim: '甄演员', victimId: 'zhen', victimAlias: ['甄老师', '女主角'], killer: 'yan', suspects: ['bai', 'wei', 'cheng', 'yan', 'tian'],
  bg: 'jh_bg', truth: 'jh_truth',
  whereQ: '4 月 19 日那天你几点在哪？进过后台化妆室吗？', sawQ: '那天在后台你看到或碰到过谁？', victimQ: '你和甄演员是什么关系？',
  detTitle: '分局刑警', detBook: '你是分局刑警。\n\n4 月 19 日，666 国际影城一号厅举行电影《为妳打 call！》首映礼。17:00 电影开始播放，5 分钟后女主角甄演员被经纪人扶进后台化妆室休息。18:50 经纪人去叫她，发现她已经没了呼吸。\n\n首映礼流程：12:30–13:15 媒体进场；13:45–15:00 媒体在后台采访；15:30 观众进场；16:10 开场；16:30 主创致词；17:00–19:00 播放电影；19:00 大合照。\n\n五个人当天都到过后台。只有凶手会说谎——其他人也许各有不能说的秘密，会隐瞒，但不会编造。',
  roles: {
    bai: { name: '白经纪', seal: '白', title: '甄演员的经纪人', color: '#4a5d7a', book: 'jh_bai', alias: ['经纪人', '经纪', '白'],
      intro: '我是甄演员的经纪人，姓白。人是我发现的……她只是想睡一会儿，怎么就……',
      voice: '疲惫的年轻经纪人，说话克制，处处维护甄演员的形象，提到她时声音发哑', dodge: ['这是艺人的隐私，我不方便说。', '我只是她的经纪人。'] },
    wei: { name: '魏学霸', seal: '魏', title: '严歌手后援会会长，甜记者的妹妹', color: '#8a4a6a', book: 'jh_wei', alias: ['学霸', '妹妹', '魏'],
      intro: '我叫魏学霸，是严歌手后援会的会长。我是来看首映的，跟后台的事没关系。',
      voice: '十九岁的狂热粉丝，说话急、护着严歌手，心虚时声音发尖', dodge: ['我就是来看首映的！', '这跟我没关系。'] },
    cheng: { name: '程导演', seal: '程', title: '《为妳打 call！》的导演', color: '#6b4a2f', book: 'jh_cheng', alias: ['导演', '程'],
      intro: '我是这部电影的导演。首映礼出这种事，我比谁都痛心。有什么问题，问吧。',
      voice: '有名的大导演，说话居高临下、爱讲排场，被戳到痛处会沉下脸', dodge: ['这种事我没必要回答。', '我是导演，忙着呢，哪顾得上这些。'] },
    yan: { name: '严歌手', seal: '严', title: '男主角，当红歌手', color: '#a04848', book: 'jh_yan', alias: ['歌手', '男主角', '严'],
      intro: '我是严歌手，这部戏的男主角。甄老师是很好的合作伙伴……她以前自己开工作室，吃了很多苦，好不容易才熬出来。',
      voice: '当红偶像，说话温和得体、带点明星腔，被逼问时笑容发僵', dodge: ['这个问题我不太方便回答。', '我们只是工作上的合作。'] },
    tian: { name: '甜记者', seal: '甜', title: '芒果日报八卦栏目组长', color: '#2f5f4f', book: 'jh_tian', alias: ['记者', '姐姐', '甜'],
      intro: '我是芒果日报的记者。我妹妹是严歌手的超级粉丝——这点大家应该都知道。今天我是来工作的。',
      voice: '干练的八卦记者，说话快、爱追问，护着妹妹，自己的料捂得很紧', dodge: ['这是我的消息来源，不能说。', '我是来工作的。'] }
  },
  planCaption: '666 国际影城 · 首映礼后台',
  plan: { walls: [[.03, .5, .97, .5], [.03, .64, .97, .64]],
    rects: [[.03, .1, .3, .4, '甄演员的化妆室'], [.35, .1, .2, .4, '严歌手的化妆室'], [.57, .1, .2, .4, '后台采访区'], [.79, .1, .18, .4, '厕所'], [.03, .64, .94, .3, '一号厅（首映会场）']],
    labels: [[.5, .57, '后 台 走 廊（有监控）', 14]] },
  spots: { c_death: [.12, .28], c_room: [.25, .4], c_toilet: [.88, .3], c_cctv: [.62, .57], c_flow: [.5, .8] },
  clues: {
    c_death: { r: 1, title: '死因', text: '甄演员掉在地上的定妆喷雾里装的是“一碰即亡”的毒药，这就是死因。她旁边那半杯喝剩的水里混着安眠药。' },
    c_room: { r: 1, title: '化妆室', text: '化妆桌上有吃完的盒饭、死者的水杯（剩半杯水）、满地的化妆品，还有一封匿名恐吓信：“甄演员，妳今日必死无疑。”' },
    c_toilet: { r: 1, title: '厕所垃圾桶', text: '厕所垃圾桶里有一双白色橡胶手套，上面残留着“一碰即亡”的毒药；还有一个空矿泉水瓶，瓶底残留的水里有安眠药。检测垃圾桶里的液体，发现正是被倒掉的原装定妆喷雾。' },
    c_cctv: { r: 1, title: '走廊监控', text: '走廊监控显示：12:50 甜记者去过厕所；14:00 严歌手去过厕所；14:40 魏学霸去过厕所；15:30 程导演去过厕所。' },
    c_flow: { r: 1, title: '首映礼流程', text: '12:30–13:15 媒体进场；13:45–15:00 媒体在后台采访；15:30–16:10 观众进场；16:10 开场；16:30 主创致词；17:00–19:00 播放电影；19:00 大合照。17:05 甄演员被白经纪扶进化妆室休息。' },

    c_bai_pills: { r: 2, owner: 'bai', title: '白经纪的包', text: '白经纪随身包里有助眠用的安眠药。', sus: { bai: 1.5 } },
    c_bai_med: { r: 2, owner: 'bai', title: '家人的微信', text: '白经纪的微信里，家人多次找他要医疗费。', sus: { bai: 1 } },
    c_wei_chat: { r: 2, owner: 'wei', title: '姐妹俩的微信', text: '魏学霸和甜记者的聊天记录——12:40 魏学霸：“姐姐，采访甄演员的时间是什么时候？”甜记者：“14:30。”', sus: { wei: 1.5 } },
    c_wei_pills: { r: 2, owner: 'wei', title: '魏学霸的包', text: '魏学霸包里有安眠药药丸。', sus: { wei: 1.5 } },
    c_cheng_report: { r: 2, owner: 'cheng', title: '口袋里的确诊单', text: '程导演口袋里有一张甄演员的怀孕确诊单。经现场医生鉴定，这张单子是伪造的。', sus: { cheng: 1.5 } },
    c_cheng_money: { r: 2, owner: 'cheng', title: '4 月 17 日的转账', text: '程导演的微信显示，4 月 17 日他给甄演员转过一大笔钱。', sus: { cheng: 1 } },
    c_yan_photos: { r: 2, owner: 'yan', title: '手机里的合照', text: '严歌手手机里有很多张和甄演员的合照，看起来很亲密。', sus: { yan: 1 } },
    c_yan_letter: { r: 2, owner: 'yan', title: '匿名信', text: '严歌手化妆室桌上有一封匿名信，里面只有一张照片：白经纪和甄演员当街拥吻。', sus: { yan: 1.5, bai: .5 } },
    c_tian_rec: { r: 2, owner: 'tian', title: '采访录音笔', text: '甜记者的录音笔里，是 14:30 她采访甄演员的内容。最后她问：“请问甄老师是否还单身？还是已经有了地下恋情？”白经纪随即打断，说采访时间到了。' },
    c_tian_card: { r: 2, owner: 'tian', title: '相机内存卡', text: '甜记者相机的内存卡里，有白经纪和甄演员拥吻的照片。', sus: { tian: 1 } }
  },
  facts: {
    f_bai_day: { who: 'bai', t: '14:30', text: '白经纪：10:00 开车送甄演员到后台；12:00 去拿盒饭；14:30 陪她接受采访；17:05 扶她进化妆室睡觉，说好电影快结束时来叫她；18:50 来叫她，人已经没气了' },
    f_bai_yan: { who: 'yan', t: '12:00', text: '白经纪：12:00 拿盒饭时碰到严歌手，他恶狠狠地瞪着我' },
    f_bai_aud: { who: 'cheng', text: '白经纪：去年 9 月程导演约甄演员晚上 8 点到王牌酒店 233 号房“试镜”，回来她说搞定了，别的闭口不谈' },
    f_bai_letters: { who: 'bai', text: '白经纪：电影官宣以后，工作室一直收到匿名恐吓信，骂她离严歌手远一点；我都藏起来了，没告诉她' },
    f_bai_love: { who: 'bai', text: '白经纪：我和她从高中就在一起了，五年多。为了陪她，我才当了经纪人' },
    f_bai_pills: { who: 'bai', text: '白经纪：母亲住院急需用钱，工资都在她那儿；我累得睡不着，才买了安眠药自己吃' },
    f_wei_lie: { who: 'wei', t: '15:30', text: '魏学霸：15:30 跟着观众一起进场看首映，没去过后台' },
    f_wei_room: { who: 'wei', t: '14:30', text: '魏学霸：14:00 在矿泉水里下了安眠药；14:25 带着水和恐吓信溜进她的化妆室，倒进她的杯子里，信放在桌上；14:40 把瓶子扔进厕所', sus: { wei: 1 } },
    f_wei_closet: { who: 'wei', t: '14:30', text: '魏学霸：我刚进去就有人开门，我躲进衣柜；第一个人待到 14:30 走了，紧接着又进来一个人，2 分钟后才走' },
    f_wei_plan: { who: 'wei', text: '魏学霸：安眠药能让人睡三个小时——我只想让她错过大合照挨骂，再把她和白经纪的事爆出去，没想要她的命', sus: { wei: -1 } },
    f_wei_fan: { who: 'wei', text: '魏学霸：恐吓信是我写的，以前也寄过好多封。严歌手是为了她才接这部戏的，我受不了' },
    f_cheng_day: { who: 'cheng', t: '12:15', text: '程导演：12:15 到后台，路过时看见甄演员和白经纪在吃盒饭；14:20 接受完采访；17:00 坐在观众席看电影' },
    f_cheng_room: { who: 'cheng', t: '14:27', text: '程导演：14:27 趁她在接受采访，溜进她的化妆室翻包，拿走了那张确诊单' },
    f_cheng_metyan: { who: 'yan', t: '14:30', text: '程导演：14:30 我从她化妆室出来，正碰见严歌手往里走' },
    f_cheng_bm: { who: 'cheng', text: '程导演：4 月 17 日她发来怀孕确诊单，要钱、要资源，答应了就去打掉；我转了钱，但怀疑是假的，想拿到单子亲自去查' },
    f_cheng_yan: { who: 'yan', text: '程导演：严歌手以前拒绝了很多导演，这部戏他却一口就答应了' },
    f_yan_lie: { who: 'yan', t: '14:00', text: '严歌手：那天除了 12:00 出去拿盒饭，我一直待在自己的化妆室' },
    f_yan_wc: { who: 'yan', t: '14:30', text: '严歌手：14:00 只是去了趟厕所；14:30 一直在自己化妆室准备采访，14:45 接受采访' },
    f_yan_frame: { who: 'bai', t: '17:05', text: '严歌手：17:05 白经纪扶她进化妆室，过了很久才出来，手里拿着一瓶喷雾' },
    f_yan_studio: { who: 'yan', text: '严歌手：甄演员以前脱离原公司自己开工作室，前期非常困难' },
    f_tian_day: { who: 'tian', t: '14:30', text: '甜记者：12:30 以记者身份入场；12:40 妹妹问我采访甄演员的时间，我说 14:30；14:30 采访她，最后追问地下恋情，被白经纪打断' },
    f_tian_fan: { who: 'wei', text: '甜记者：我妹妹魏学霸非常喜欢严歌手，为了他连书都不念了' },
    f_tian_photo: { who: 'tian', text: '甜记者：去年 11 月我在片场外拍到甄演员和白经纪拥吻，首映前两天匿名把照片寄给了严歌手，也告诉了妹妹', sus: { tian: .5 } },
    d_toilet: { who: 'deduce', text: '推论：下毒的人在厕所里戴手套把原装喷雾倒掉、灌进毒药——只有进过厕所的人能做到，白经纪不在监控名单上', sus: { bai: -2 } },
    d_sleep: { who: 'deduce', text: '推论：安眠药是魏学霸下的——她问好了采访时间，趁化妆室没人把水倒进杯子，瓶子扔进了厕所' },
    d_wei_no: { who: 'deduce', text: '推论：已经放了一碰即亡的毒，就没必要再下安眠药——下安眠药的魏学霸不是下毒的人', sus: { wei: -2.5 } },
    d_alibi: { who: 'deduce', text: '推论：14:30 前后甜记者和白经纪一直在后台采访甄演员，录音为证——他们俩没空进化妆室', sus: { tian: -1.5, bai: -1 } },
    d_cheng: { who: 'deduce', text: '推论：程导演拿走确诊单是想查真假、把事压下去——他最怕首映出事，不会挑今天动手', sus: { cheng: -2 } },
    d_second: { who: 'deduce', text: '推论：14:27 进去拿确诊单的第一个人是程导演；14:30 紧跟着进去、待了 2 分钟的第二个人，才是放毒喷雾的人', sus: { yan: 1.5 } },
    d_yan_in: { who: 'deduce', text: '推论：程导演 14:30 出门正碰见严歌手往里走——第二个进化妆室的就是严歌手，他说一直在自己化妆室是假话', sus: { yan: 3 } },
    d_motive: { who: 'deduce', text: '推论：严歌手手机里全是和她的合照，又收到她和白经纪拥吻的照片——他觉得被背叛了', sus: { yan: 2 } },
    d_yan: { who: 'deduce', text: '推论：14:00 在厕所换了毒喷雾，14:30 趁她在采访溜进化妆室放下——凶手是严歌手', sus: { yan: 4 } }
  },
  topics: [{ id: 'letter', q: '恐吓信、匿名照片，你知道些什么？' }, { id: 'spray', q: '那瓶定妆喷雾、那杯水，你碰过吗？' }],
  topicScope: { letter: '恐吓信是谁写的、拥吻照片是谁拍的、寄给了谁', spray: '定妆喷雾和半杯水：有没有碰过、买过、换过、往里放过东西' },
  topicWords: { letter: /信|照片|拥吻|偷拍|寄/, spray: /喷雾|水杯|矿泉水|安眠药|毒药|手套/ },
  ans: {
    bai: {
      where: [{ kind: 'truth', say: '10:00 我开车送她到后台。12:00 去拿了两份盒饭。14:30 陪她接受媒体采访。17:00 电影开始，她说很困，我 17:05 扶她进化妆室趴着睡，说好电影快完的时候来叫她去大合照。18:50 我去叫她……她已经没气了。', reveal: ['f_bai_day'] }],
      saw: [{ kind: 'truth', say: '12:00 拿盒饭的时候碰到严歌手，他狠狠地瞪了我一眼，我跟他又不熟。', reveal: ['f_bai_yan'] }],
      victim: [
        { when: P => P.brk('bai', 'victim') || P.any('c_tian_card', 'c_yan_letter'), kind: 'truth', say: '……瞒不住了。我和她高中就在一起了，五年多。她进了演艺圈，我就当了她的经纪人。公司不让我们交往，我们才出来开工作室。', reveal: ['f_bai_love'] },
        { kind: 'evade', say: '我是她的经纪人，工作关系。有件事我必须说：去年 9 月程导演约她晚上去王牌酒店 233 号房“试镜”，我劝她别去。她回来只说搞定了。', reveal: ['f_bai_aud'] }
      ],
      letter: [{ kind: 'truth', say: '电影官宣以后，工作室一直收到匿名信，骂她离严歌手远一点、说她不得好死。我怕影响她拍戏，都藏起来了。', reveal: ['f_bai_letters'] }],
      spray: [{ when: P => P.has('c_bai_pills'), kind: 'truth', say: '那是我自己吃的。我妈住院急需用钱，工资都压在她那儿……我累得整夜睡不着，才去买的安眠药。水我没碰过。', reveal: ['f_bai_pills'] },
        { kind: 'evade', say: '她的化妆品我从来不碰。' }],
      about_cheng: [{ kind: 'truth', say: '程导演那次“试镜”，选在酒店房间。哪有导演这么试镜的。', reveal: ['f_bai_aud'] }]
    },
    wei: {
      where: [
        { when: P => P.brk('wei', 'where'), kind: 'truth', say: '……好，我说。14:25 我拿着下了安眠药的矿泉水和一封信溜进她的化妆室。刚进去就有人开门，我赶紧躲进衣柜。那个人待到 14:30 走了，我刚想出来，门又开了，又进来一个人，过了 2 分钟才走。我出来把水倒进她杯子里，信放在桌上，瓶子扔进了厕所。', reveal: ['f_wei_room', 'f_wei_closet'] },
        { kind: 'evade', say: '我 15:30 跟着观众一起进场看首映，后台我没去过。', reveal: ['f_wei_lie'] }
      ],
      saw: [{ when: P => P.brk('wei', 'where'), kind: 'truth', say: '我躲在衣柜里，没看清人。第一个人在翻东西，待到 14:30；第二个人进来，只待了 2 分钟就走了。', reveal: ['f_wei_closet'] },
        { kind: 'evade', say: '我在观众席，什么也没看见。' }],
      victim: [{ kind: 'evade', say: '她是严歌手的女主角。我不喜欢她，不行吗？' }],
      letter: [{ when: P => P.brk('wei', 'where') || P.brk('wei', 'letter'), kind: 'truth', say: '……恐吓信是我写的，以前也寄过好多封。严歌手是为了她才演这部戏的。我姐说她和白经纪早就在一起了，她凭什么还去缠着严歌手！', reveal: ['f_wei_fan'] },
        { kind: 'evade', say: '什么信？我不知道。' }],
      spray: [{ when: P => P.brk('wei', 'where'), kind: 'truth', say: '安眠药是我下的，可我只想让她睡过头、赶不上大合照挨骂，再把她和白经纪的事爆出去。喷雾我碰都没碰过！', reveal: ['f_wei_plan'] },
        { kind: 'evade', say: '我没碰过她的东西。' }],
      about_yan: [{ kind: 'truth', say: '严歌手是最好的！他不可能做这种事！' }]
    },
    cheng: {
      where: [
        { when: P => P.brk('cheng', 'where'), kind: 'truth', say: '……14:27 我趁她在接受采访，进了她的化妆室，从包里拿走了那张确诊单。14:30 我出门的时候，正好碰见严歌手往里走。', reveal: ['f_cheng_room', 'f_cheng_metyan'] },
        { kind: 'evade', say: '12:15 我到的后台，路过她化妆室，看见她和白经纪在吃盒饭。14:20 接受完采访我就去会场忙了，17:00 一直坐在观众席。', reveal: ['f_cheng_day'] }
      ],
      saw: [{ when: P => P.brk('cheng', 'where'), kind: 'truth', say: '14:30 我从她化妆室出来，严歌手正往里走。他看见我愣了一下。', reveal: ['f_cheng_metyan'] },
        { kind: 'truth', say: '说起来，严歌手以前拒绝过很多导演，这部戏他却一口就答应了。我当时还挺意外。', reveal: ['f_cheng_yan'] }],
      victim: [{ when: P => P.has('c_cheng_money') || P.brk('cheng', 'victim'), kind: 'truth', say: '……4 月 17 日她发来一张怀孕确诊单，说要钱、要资源捧红她，答应了就去打掉。我转了钱，可我不信，想把单子拿到手亲自去查。首映礼是我的心血，我怎么会挑今天出事？', reveal: ['f_cheng_bm'] },
        { kind: 'evade', say: '她是我挑的女主角，我很看好她。' }],
      spray: [{ kind: 'evade', say: '女演员的化妆品，我碰它干什么。' }],
      about_yan: [{ kind: 'truth', say: '严歌手以前从来不接戏，这部戏他却一口就答应了。', reveal: ['f_cheng_yan'] }]
    },
    yan: {
      where: [
        { when: P => P.any('c_cctv'), kind: 'lie', say: '14:00 我是去了趟厕所，监控拍到了也正常。14:30 我一直在自己化妆室准备采访，14:45 就去接受采访了。', reveal: ['f_yan_wc'] },
        { kind: 'lie', say: '那天除了 12:00 出去拿盒饭，我一直待在自己的化妆室里。', reveal: ['f_yan_lie'] }
      ],
      saw: [{ kind: 'lie', say: '12:00 拿盒饭的时候碰见白经纪，他手里揣着两份盒饭。17:00 电影开始，我看见他扶着甄老师去了后台。' }],
      victim: [{ kind: 'lie', say: '我们就是合作伙伴。甄老师以前脱离原公司自己开工作室，前期非常困难，我挺佩服她的。', reveal: ['f_yan_studio'] }],
      letter: [{ kind: 'lie', say: '什么匿名信？我没收到过。' }],
      spray: [{ kind: 'lie', say: '我是男演员，定妆喷雾这种东西我不用。' }]
    },
    tian: {
      where: [{ kind: 'truth', say: '12:30 我以芒果日报的名义入场。12:40 妹妹发微信问我采访甄演员的时间，我说 14:30。14:30 我采访她，最后问她有没有地下恋情，她脸都变了，白经纪赶紧把我们打断。', reveal: ['f_tian_day'] }],
      saw: [{ kind: 'truth', say: '我妹妹魏学霸非常喜欢严歌手，为了他连书都不念了。这事大家都知道。', reveal: ['f_tian_fan'] }],
      victim: [{ kind: 'evade', say: '她是我的采访对象。做八卦的，总得问点尖锐的。' }],
      letter: [{ when: P => P.has('c_tian_card') || P.brk('tian', 'letter'), kind: 'truth', say: '……照片是我拍的。去年 11 月在片场外，甄演员和白经纪抱在一起亲。首映前两天我匿名寄给了严歌手，也告诉了我妹妹，想让她死心。', reveal: ['f_tian_photo'] },
        { kind: 'evade', say: '这是我的消息来源，不能说。' }],
      spray: [{ kind: 'evade', say: '我连她化妆室的门都没进过。' }],
      about_wei: [{ kind: 'truth', say: '我妹妹就是太迷严歌手了。她答应过我不会乱来的。', reveal: ['f_tian_fan'] }]
    }
  },
  show: {
    bai: { c_bai_pills: { say: '那是我自己吃的……', brk: ['spray'] }, c_tian_card: { say: '……', brk: ['victim'] }, c_yan_letter: { say: '……这张照片……', brk: ['victim'] } },
    wei: {
      c_wei_chat: { say: '我……我就是问问。', brk: ['where'] },
      c_wei_pills: { say: '……', brk: ['where', 'spray'] },
      d_sleep: { say: '……是我。', brk: ['where', 'spray', 'letter'] }
    },
    cheng: { c_cheng_report: { say: '……', brk: ['where'] }, c_cheng_money: { say: '……那是片酬的事。', brk: ['victim'] }, f_wei_closet: { say: '……第一个人是我。', brk: ['where'] } },
    yan: {
      f_cheng_metyan: { say: '……我是去找甄老师对一下台词，她不在我就走了。' },
      c_yan_letter: { say: '这种匿名信，我收到过很多。' },
      c_yan_photos: { say: '拍戏的时候拍的工作照而已。' },
      d_yan_in: { say: '我就进去了一下，找她对台词。这能说明什么？' }
    },
    tian: { c_tian_card: { say: '……我说。', brk: ['letter'] }, c_yan_letter: { when: P => P.has('c_tian_card'), say: '……那封是我寄的。', brk: ['letter'] } }
  },
  contra: [
    { a: 'f_yan_lie', b: 'c_cctv', who: 'yan', add: 2, by: ['tian', 'cheng'], say: '监控拍到你 14:00 去过厕所。你不是说一直待在自己化妆室吗？' },
    { a: 'f_yan_wc', b: 'f_cheng_metyan', who: 'yan', add: 3, by: ['cheng', 'bai', 'tian'], say: '程导演 14:30 出门正碰见你往她化妆室里走。你说你一直在自己化妆室？' },
    { a: 'f_yan_lie', b: 'f_cheng_metyan', who: 'yan', add: 3, by: ['cheng', 'bai'], say: '14:30 你在她化妆室门口，程导演亲眼看见的。' },
    { a: 'f_yan_frame', b: 'd_toilet', who: 'yan', add: 2, by: ['bai', 'tian'], say: '毒是在厕所里灌进喷雾的，白经纪根本没进过厕所。你说他拿着喷雾，是想把脏水泼给谁？' }
  ],
  links: [
    { a: 'c_death', b: 'c_toilet', reveal: ['d_toilet'] },
    { a: 'c_toilet', b: 'c_cctv', reveal: ['d_toilet'] },
    { a: 'c_toilet', b: 'c_wei_pills', reveal: ['d_sleep'], by: ['tian', 'bai', 'cheng'] },
    { a: 'c_wei_chat', b: 'c_room', reveal: ['d_sleep'], by: ['bai', 'cheng'] },
    { a: 'd_sleep', b: 'c_death', reveal: ['d_wei_no'] },
    { a: 'f_wei_plan', b: 'c_death', reveal: ['d_wei_no'] },
    { a: 'c_tian_rec', b: 'c_flow', reveal: ['d_alibi'] },
    { a: 'f_tian_day', b: 'f_bai_day', reveal: ['d_alibi'] },
    { a: 'c_cheng_report', b: 'c_cheng_money', reveal: ['d_cheng'] },
    { a: 'f_cheng_bm', b: 'c_cheng_report', reveal: ['d_cheng'] },
    { a: 'f_wei_closet', b: 'f_cheng_room', reveal: ['d_second'], by: ['wei', 'tian', 'bai'] },
    { a: 'd_second', b: 'f_cheng_metyan', reveal: ['d_yan_in'], by: ['cheng', 'wei', 'bai', 'tian'] },
    { a: 'f_wei_closet', b: 'f_cheng_metyan', reveal: ['d_yan_in'], by: ['wei', 'cheng'] },
    { a: 'c_yan_photos', b: 'c_yan_letter', reveal: ['d_motive'], by: ['bai', 'tian'] },
    { a: 'c_tian_card', b: 'c_yan_letter', brk: { tian: ['letter'] } },
    { a: 'd_yan_in', b: 'd_toilet', reveal: ['d_yan'], say: false },
    { a: 'd_yan_in', b: 'c_cctv', reveal: ['d_yan'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['bai', 'cheng'], say: '毒在定妆喷雾里，一碰就死。可她杯子里又有安眠药——下药的和下毒的，未必是同一个人。' },
    { id: 'o2', who: ['tian', 'bai'], say: '手套和原装喷雾都在厕所垃圾桶里。监控拍到四个人去过厕所，白经纪不在里面。' },
    { id: 'o3', who: ['cheng', 'tian'], say: '恐吓信上写着“今日必死无疑”。这么明目张胆，倒像是故意吓人的。' },
    { id: 'p1', r: 2, when: P => P.has('f_wei_closet', 'f_cheng_room') && !P.has('d_second'), who: ['tian', 'bai'], say: '第一个进去的是程导演，拿了确诊单 14:30 走的。那 14:30 紧跟着进去、只待了两分钟的人，是去干什么的？', reveal: ['d_second'] },
    { id: 'p2', r: 2, when: P => P.has('d_sleep', 'c_death') && !P.has('d_wei_no'), who: ['tian', 'cheng'], say: '已经在喷雾里放了一碰就死的毒，还下什么安眠药？下药的人和下毒的人不是一个。', reveal: ['d_wei_no'] },
    { id: 'p3', r: 2, when: P => P.has('d_yan_in') && !P.has('d_yan'), who: ['bai', 'cheng', 'wei'], say: '14:00 去厕所换喷雾，14:30 趁她在采访溜进化妆室放下——严歌手，就是你。', reveal: ['d_yan'] },
    { id: 'p4', r: 2, when: P => P.has('c_cheng_report') && !P.brk('cheng', 'where'), who: ['bai', 'tian'], show: { to: 'cheng', id: 'c_cheng_report' } }
  ],
  rebut: [
    { cut: 'd_yan_in', say: '我是进去过，找甄老师对一下台词，她不在我就走了。进过化妆室的又不止我一个，凭什么是我？', counter: '你一开始说一直待在自己化妆室，被撞见才改口。再说，你 14:00 刚去过厕所——毒喷雾就是在厕所里灌的。', counterWhen: P => P.has('c_cctv') },
    { cut: 'd_motive', say: '合照是拍戏时的工作照，匿名信谁都可能收到。我们就是合作伙伴。', counter: '工作照？那么多张，全是私下约会拍的。偏偏首映前两天你收到她和白经纪接吻的照片。', counterWhen: P => P.has('c_yan_photos') }
  ],
  frame: { say: '有件事我一直没说。17:05 白经纪扶她进化妆室，过了很久才出来，我看见他手里拿着一瓶喷雾。他俩的关系，大家现在也都知道了。', reveal: ['f_yan_frame'], push: { bai: 2 } },
  questions: [
    { q: '致命的毒药下在哪里？', opts: ['定妆喷雾', '半杯水', '盒饭', '矿泉水瓶'], a: 0 },
    { q: '水里的安眠药是谁下的？', opts: ['魏学霸', '白经纪', '严歌手', '甜记者'], a: 0 },
    { q: '14:27 第一个溜进化妆室的人是谁？去干什么？', opts: ['程导演，拿走怀孕确诊单', '严歌手，放毒喷雾', '甜记者，找新闻', '白经纪，拿化妆品'], a: 0 },
    { q: '白经纪和甄演员拥吻的照片是谁寄给严歌手的？', opts: ['甜记者', '魏学霸', '程导演', '白经纪自己'], a: 0 },
    { q: '甄演员是什么时候中毒身亡的？', opts: ['18:45 醒来补妆、用了定妆喷雾时', '14:30 采访时', '16:30 致词时', '17:05 刚进化妆室时'], a: 0 }
  ],
  sideText: { bai: '隐瞒你和甄演员的恋情', wei: '别让严歌手被投出去', cheng: '隐瞒你潜规则甄演员、被她勒索的事', tian: '隐瞒你偷拍并匿名寄出照片的事' },
  sides: {
    bai: G => !G.pub.includes('f_bai_love'),
    wei: G => G.verdict !== 'yan',
    cheng: G => !G.pub.includes('f_cheng_bm'),
    tian: G => !G.pub.includes('f_tian_photo')
  },
  timeline: [
    ['12:00', '去拿两份盒饭，被严歌手瞪了一眼', '—', '12:15 到后台', '出去拿盒饭，瞪了白经纪一眼', '—', '和白经纪吃盒饭'],
    ['12:40', '—', '问姐姐采访时间', '会场忙', '—', '12:30 入场；回妹妹“14:30”', '—'],
    ['13:30', '—', '—', '—', '去屈臣氏买了一瓶她常用的定妆喷雾', '—', '—'],
    ['14:00', '—', '在矿泉水里下安眠药', '14:20 接受采访', '在厕所戴手套倒掉喷雾、灌进毒药', '—', '—'],
    ['14:25', '陪她去采访', '带着水和恐吓信溜进化妆室，听见有人来，躲进衣柜', '14:27 溜进化妆室翻包', '—', '—', '后台接受采访'],
    ['14:30', '采访中，打断甜记者的追问', '衣柜里', '拿走确诊单，出门碰见严歌手', '进化妆室，把毒喷雾放在桌上显眼处', '追问地下恋情', '接受采访'],
    ['14:32', '—', '出来倒水、放信', '—', '离开', '—', '—'],
    ['14:40', '—', '把瓶子扔进厕所', '—', '14:45 接受采访', '—', '—'],
    ['16:30', '觉得她精神恍惚', '进场看首映', '主创致词', '主创致词，发现她一脸疲惫', '媒体区', '致词时开始犯困'],
    ['17:05', '扶她进化妆室趴着睡', '观众席', '观众席', '看着他们离开', '媒体区', '在化妆室睡着'],
    ['18:45', '—', '—', '—', '—', '—', '醒来补妆，用了定妆喷雾，中毒身亡'],
    ['18:50', '来叫她，发现没气了，报警', '看见后台骚动', '被叫去后台', '跟着跑去后台', '冲去后台', '—']
  ],
  endings: {
    yan: { title: '为妳打 call', text: '严歌手被带走的时候，首映礼的大屏幕上还在放电影的片尾——他和她并肩站在海边，字幕写着“为妳打 call”。\n\n他以为自己是被背叛的那个。可他不知道，那张照片是谁拍的、为什么偏偏在首映前两天寄到他手里。\n\n一瓶定妆喷雾，三个小时的安眠药，让她在睡梦里多活了一个半小时。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n第二天的头条是“首映礼惊魂：女星命丧后台”。严歌手在镜头前红了眼眶，说会永远记得这位搭档。\n\n那瓶在屈臣氏买的定妆喷雾，再也没人问起。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n电影票房大卖。“女主角离奇死亡”成了最好的宣传。' }
  },
  epilogues: [
    { role: 'wei', text: G => G.pub.includes('f_wei_room') ? '魏学霸：下安眠药、写恐吓信的事都认了。她解散了后援会，回学校去念书了。' : '魏学霸：她把衣柜里听到的那两分钟，烂在了肚子里。' },
    { role: 'cheng', text: G => G.pub.includes('f_cheng_bm') ? '程导演：酒店“试镜”的事被翻了出来。他的下一部电影，没有一个演员敢接。' : '程导演：他把那张伪造的确诊单烧了。电影票房很好。' },
    { role: 'bai', text: G => G.pub.includes('f_bai_love') ? '白经纪：他终于能当着所有人的面说：她是我女朋友。可她已经听不见了。' : '白经纪：他到最后也没说出他们的关系。他说，这是她最后的公众形象。' },
    { role: 'tian', text: G => G.pub.includes('f_tian_photo') ? '甜记者：她没有发那条独家新闻。她说，那张照片已经害死一个人了。' : '甜记者：那张内存卡还在她的相机里，她没敢再打开。' }
  ],
  secrets: [
    { words: ['高中就在一起', '男朋友', '女朋友', '地下恋情', '交往'], ok: ['c_tian_card', 'c_yan_letter', 'f_bai_love', 'f_tian_photo'] },
    { words: ['衣柜'], ok: ['f_wei_closet'] },
    { words: ['恐吓信是我', '我写的信'], ok: ['f_wei_fan'] },
    { words: ['确诊单', '怀孕', '打掉'], ok: ['c_cheng_report', 'f_cheng_bm'] },
    { words: ['酒店', '233'], ok: ['f_bai_aud'] },
    { words: ['屈臣氏', '买了一瓶', '手套'], ok: ['c_toilet'] },
    { words: ['拍到', '偷拍', '寄给了严'], ok: ['c_tian_card', 'f_tian_photo'] }
  ]
});
