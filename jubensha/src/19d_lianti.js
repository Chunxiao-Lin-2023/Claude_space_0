/* 双人探案《连体》：改编自百变大侦探两人本《连体》的复盘（text/lt_truth.txt）。原作两位玩家扮演一对“连体姐妹”，
   游戏里改成两位侦探来查；“小庄和小乔是什么”保留成一道题。凶手本杰明在三名相关人里，会说谎。 */
SC_ORDER.push('lianti');
defineScript({
  id: 'lianti', pair: true, title: '连体', sub: '合租屋里的分尸案', minutes: '30–45 分钟',
  blurb: '一栋合租的老房子里，房客法尔死在书房，头和四肢都不见了。女房东塔拉、法尔的弟弟本杰明、楼上的漫画家佛才德都在家。塔拉的卧室里有一对一直“看着你”的双头娃娃，她管她们叫小庄和小乔。毒是谁下的、尸体是谁砍的、头去了哪——你们两个得一件一件拼回来。',
  victim: '法尔', victimId: 'fal', victimAlias: ['法尔先生'], killer: 'ben', suspects: ['tara', 'ben', 'fo'],
  bgText: '一栋三层的合租老房子。房东塔拉独自住在二楼，带着一对双头娃娃“小庄和小乔”，做饭时也把她们背在背上。她的男朋友法尔半年前搬进来，没多久，法尔的弟弟本杰明也住了进来。三楼书房隔壁，住着沉默寡言的漫画家佛才德。\n\n昨天夜里，法尔死在书房。今天早上，你们两位侦探被派来接手这个案子。',
  truth: 'lt_truth',
  whereQ: '昨天晚上你都在做什么？', sawQ: '昨天你在屋里看到或听到了什么？', victimQ: '你和法尔是什么关系？',
  detBook: '昨天夜里，房客法尔死在三楼书房。今早发现时，尸体的头和四肢都不见了，地上有一只摔碎的杯子。\n\n你们是两位搭档。这个案子的材料分成了两份：一份是法医和化验（侦探·甲），一份是人物背景调查（侦探·乙）。一个人看不全，要互相告诉对方。\n\n屋里还有三个人：房东塔拉、法尔的弟弟本杰明、漫画家佛才德。他们当中只有凶手会说谎——别人也许干过见不得人的事，会隐瞒，但不会编造。\n\n要复原的不只是“谁杀了他”：毒是怎么进他身体的、尸体是谁砍的、头在哪、塔拉的“女儿们”到底是什么。',
  dets: { det: { title: '负责法医与化验' }, det2: { title: '负责人物背景调查' } },
  roles: {
    tara: { name: '塔拉', seal: '塔', title: '房东，法尔的女朋友', color: '#8a4a6a', alias: ['房东'],
      intro: '我是塔拉，这是我的房子。法尔……是我的男朋友。我的两个女儿小庄和小乔也在，她们吓坏了。',
      voice: '温柔得有点怪的女人，说话轻声细语，常提到“我的女儿们”，提到法尔时又爱又恨', dodge: ['这个……我不太想说。', '小庄说我不该跟你们讲这个。'] },
    ben: { name: '本杰明', seal: '本', title: '法尔的弟弟', color: '#a04848', alias: ['弟弟'],
      intro: '我是本杰明，法尔的弟弟。我哥……我到现在都不敢相信。昨天我一整天都在家。',
      voice: '瘦削的年轻人，说话快、爱吸鼻子，有点神经质，提到哥哥时装得很悲伤', dodge: ['我不知道。', '你们问这个干嘛？'] },
    fo: { name: '佛才德', seal: '佛', title: '住书房隔壁的漫画家', color: '#4a5d7a', alias: ['漫画家'],
      intro: '佛才德，画漫画的。我住书房隔壁。别的不想多说。',
      voice: '孤僻的漫画家，话少、声音低，回避眼神，提到塔拉时会停顿', dodge: ['……不关我的事。', '我在画画。'] }
  },
  planCaption: '合租老房子 · 昨夜',
  plan: { walls: [[.03, .5, .97, .5]],
    rects: [[.03, .08, .3, .4, '三楼 书房'], [.35, .08, .3, .4, '三楼 佛才德的房间'], [.67, .08, .3, .4, '本杰明的房间'], [.03, .55, .3, .4, '一楼 餐厅'], [.35, .55, .3, .4, '一楼 厨房'], [.67, .55, .3, .4, '二楼 塔拉的卧室']] },
  spots: { c_study: [.18, .3], c_glass: [.18, .78], c_kitchen: [.44, .78], c_fridge: [.56, .86], c_dolls: [.82, .78] },
  clues: {
    c_autopsy: { r: 0, holder: 'det', title: '法医报告', text: '死者法尔，死于中毒，死亡时间约在昨晚 22:55。胃部被烧伤穿孔；口腔和食管完好，没有烧伤和腐蚀。头和四肢都是死后才被砍下的，砍口整齐，用的是厨房的剁骨刀。' },
    c_toxin: { r: 0, holder: 'det', title: '化验：毒药', text: '胃里检出锇酸钾。这种毒碰到口腔、食管就会立刻烧伤腐蚀，吞下去马上发作。装在胶囊里吞服的话，胶囊在胃里大约要十分钟才会化开。另外检出少量铅，含量不致命。' },
    c_wine: { r: 0, holder: 'det', title: '化验：餐桌上的红酒', text: '餐桌上那杯满满的红酒里有紫色粉末，正是锇酸钾。杯沿上没有死者的唇印。' },
    c_policy: { r: 0, holder: 'det2', title: '人身保险单', text: '法尔两个月前买了一份高额人身保险，受益人是他的弟弟本杰明。' },
    c_record: { r: 0, holder: 'det2', title: '法尔的底细', text: '警方旧档案：法尔多次被女性报案，说他谈恋爱骗钱，都因证据不足没有立案。塔拉的房子、开销，这半年都是她在出。' },
    c_group: { r: 0, holder: 'det2', title: '“套娃互助小组”', text: '塔拉和佛才德几年前都参加过一个叫“套娃”的心理互助小组。塔拉当时已经是讲师，常给新人上课。佛才德是半年前看到塔拉的招租启事才搬来的——他有稿费，本不需要合租。' },

    c_study: { r: 1, title: '书房', text: '法尔的躯干倒在书桌旁，头和四肢都不见了。地上一只摔碎的玻璃杯。书房和佛才德的房间只隔着一层薄薄的木板墙。' },
    c_glass: { r: 1, title: '餐桌上的红酒', text: '餐桌上还摆着一杯倒得满满的红酒，没人动过。' },
    c_kitchen: { r: 1, title: '厨房', text: '灶台上一个空了的保健品药瓶（法尔每晚睡前吃的补肾胶囊）。刀架上的剁骨刀被洗过，还湿着。' },
    c_fridge: { r: 1, title: '冰箱', text: '冰箱冷冻层里，整整齐齐地放着法尔的四肢，用保鲜膜包着。头不在。' },
    c_dolls: { r: 1, title: '双头娃娃', text: '塔拉卧室的婴儿车里躺着一个双头娃娃，一个头叫小庄，一个叫小乔。小庄脖子后面印着“-”，小乔脖子后面印着“+”。' },

    c_nails: { r: 2, owner: 'tara', title: '塔拉的指甲', text: '塔拉的指甲缝里有紫色的粉末。', sus: { tara: 1.5 } },
    c_bear: { r: 2, owner: 'tara', title: '卧室里的玩具熊', text: '塔拉床头一只半人高的毛绒熊，脖子处有血迹，熊头耷拉在胸前，里面鼓鼓囊囊的。', sus: { tara: 1 } },
    c_diary: { r: 2, owner: 'tara', title: '塔拉的日记', text: '“他只是为了钱才和我在一起。可我不能让他走。只有那样，他才会一辈子留在我身边。”', sus: { tara: 1.5 } },
    c_caps: { r: 2, owner: 'ben', title: '本杰明的盒子', text: '本杰明房间的盒子里有一把胶囊——正是法尔吃的那种补肾胶囊，化验含铅。', sus: { ben: 2 } },
    c_drug: { r: 2, owner: 'ben', title: '卷纸里的东西', text: '卫生纸卷芯里藏着一小包毒品，枕头里有针管。本杰明的脚背上有很多针孔。', sus: { ben: 1.5 } },
    c_pc: { r: 2, owner: 'ben', title: '本杰明屋里的电脑', text: '电脑密码是法尔的生日。里面有一份名单，全是女人的名字和详细资料，有几个后面打了勾，塔拉也在上面。', sus: { ben: .5 } },
    c_palm: { r: 2, owner: 'fo', title: '佛才德的手', text: '佛才德的掌心有一道很深的红印，像是用力握什么东西握了很久，过一会儿才会消。', sus: { fo: 2 } },
    c_photos: { r: 2, owner: 'fo', title: '佛才德的墙', text: '佛才德房里贴着“套娃”小组的海报，抽屉里全是塔拉讲课时的照片和录像。', sus: { fo: 1 } }
  },
  facts: {
    f_tara_night: { who: 'tara', t: '22:45', text: '塔拉：晚饭后我洗完碗，陪法尔在餐桌聊天，给他重新倒了一杯酒。22:45 他吃了睡前的保健品，就上书房去了，我回房陪女儿们' },
    f_tara_wine: { who: 'tara', text: '塔拉：那杯酒里的紫色粉末是我放的。前几天我还往他的保健品里掺过铅。可他那杯酒一口都没喝', sus: { tara: .5 } },
    f_tara_head: { who: 'fal', t: '00:30', text: '塔拉：半夜十二点半我去书房，他已经被砍成那样了。我把他的手脚放进冰箱，头……藏进了我床头的熊里。我想让他一直陪着我' },
    f_tara_kids: { who: 'tara', text: '塔拉：小庄爱说不开心的事，小乔爱说开心的事。我做饭的时候背着她们，法尔说我不正常，还说要把她们扔掉' },
    f_ben_lie: { who: 'ben', text: '本杰明：昨天我一整天都关在自己房里打游戏，一次都没出过房门' },
    f_ben_crack: { who: 'ben', text: '本杰明：下午我是去厨房倒了杯水，就一会儿。那些胶囊是我哥让我帮他收着的' },
    f_ben_frame: { who: 'fo', text: '本杰明：我半夜听见佛才德在书房里剁东西，剁了很久' },
    f_fo_night: { who: 'fal', t: '22:55', text: '佛才德：法尔在书房里一直唱歌，22:55 我听见他呻吟了一声，接着杯子摔碎了' },
    f_fo_kitchen: { who: 'ben', t: '15:00', text: '佛才德：下午塔拉和法尔出门了，屋里只剩我和本杰明。我听见楼下厨房有人翻东西，翻了好一阵' },
    f_fo_cut: { who: 'fo', t: '23:00', text: '佛才德：我过去一看，他已经死了。我去厨房拿了剁骨刀……把他的头和手脚都砍了。他骗塔拉，他配不上她', sus: { fo: .5 } },
    f_fo_love: { who: 'fo', text: '佛才德：我在“套娃”小组听过塔拉讲课。看到她招租，我就搬来了' },
    d_not_wine: { who: 'deduce', text: '推论：锇酸钾一碰口腔食管就会烧伤，可死者的口腔食管完好——他没喝那杯毒酒，毒是装在胶囊里吞下去的', sus: { tara: -2 } },
    d_capsule: { who: 'deduce', text: '推论：22:45 吃保健品，22:55 毒发——正好是胶囊在胃里化开的十分钟。毒在他的补肾胶囊里' },
    d_swap: { who: 'deduce', text: '推论：塔拉掺了铅的那批胶囊被人整瓶换走，藏在本杰明房里；瓶里只剩几颗灌了锇酸钾的——换药的是本杰明', sus: { ben: 3 } },
    d_motive: { who: 'deduce', text: '推论：本杰明吸毒、缺钱，哥哥管着他；哥哥一死，高额保险金归他', sus: { ben: 2 } },
    d_fo_after: { who: 'deduce', text: '推论：佛才德连隔壁的呻吟都听得见，却说没听见剁尸体——他就是砍尸的人；可他 22:55 听到摔杯时人已经毒发，砍是在死后', sus: { fo: -1.5 } },
    d_head: { who: 'deduce', text: '推论：把四肢包好放进冰箱的，是最舍不得法尔的人——头就在塔拉床头那只熊里' },
    d_dolls: { who: 'deduce', text: '推论：小庄和小乔脖子后面印着“-”和“+”，是塔拉倾诉心事用的双头娃娃，不是真人' },
    d_ben: { who: 'deduce', text: '推论：趁屋里没人换掉哥哥的胶囊、灌进锇酸钾——毒死法尔的是本杰明', sus: { ben: 4 } }
  },
  topics: [{ id: 'pills', q: '法尔每晚吃的保健品，你碰过吗？' }],
  topicScope: { pills: '法尔每晚吃的补肾胶囊：谁碰过、换过、往里放过东西' },
  topicWords: { pills: /保健品|胶囊|药|补肾|铅/ },
  ans: {
    tara: {
      where: [
        { when: P => P.brk('tara', 'where'), kind: 'truth', say: '……好吧。半夜十二点半我去书房找他，他已经……被砍成那样了。我把他的手脚包好放进冰箱，头，我藏进了床头那只熊里。这样他就能一直陪着我和女儿们了。在那之前——晚饭后我洗完碗，陪他聊天，给他倒了杯酒。22:45 他吃了保健品去了书房。', reveal: ['f_tara_night', 'f_tara_head'] },
        { kind: 'truth', say: '晚饭后我洗完碗，陪法尔在餐桌聊了会儿天，又给他倒了一杯酒。22:45 他吃了睡前的保健品，就上书房去了。我回房陪女儿们睡觉。', reveal: ['f_tara_night'] }
      ],
      saw: [{ kind: 'truth', say: '我在房里陪女儿们，什么也没听见。小庄爱说不开心的事，她说她害怕；小乔爱说开心的事。法尔总说我不正常，还说要把她们扔掉。', reveal: ['f_tara_kids'] }],
      victim: [{ when: P => P.any('c_diary', 'c_nails') || P.brk('tara', 'victim'), kind: 'truth', say: '……他只是为了钱才和我在一起的，我知道。那杯酒里的紫色粉末是我放的，前几天我还往他的保健品里掺过铅。可他那杯酒一口都没喝。', reveal: ['f_tara_wine'] },
        { kind: 'evade', say: '他是我的男朋友。我很爱他。' }],
      pills: [{ when: P => P.brk('tara', 'victim'), kind: 'truth', say: '我往里面掺过铅，一点点，不会马上死的。', reveal: ['f_tara_wine'] },
        { kind: 'evade', say: '他的保健品都是他自己吃的。' }],
      about_ben: [{ kind: 'truth', say: '本杰明总是吸鼻子，天天关在房里。法尔不太管他。' }],
      about_fo: [{ kind: 'truth', say: '佛才德是个安静的人，房租从来不拖。' }]
    },
    ben: {
      where: [
        { when: P => P.any('f_fo_kitchen', 'c_caps'), kind: 'lie', say: '……下午我是去厨房倒了杯水，就一会儿。那些胶囊是我哥让我帮他收着的，说吃不完。', reveal: ['f_ben_crack'] },
        { kind: 'lie', say: '昨天我一整天都关在自己房里打游戏，一次都没出过门。', reveal: ['f_ben_lie'] }
      ],
      saw: [{ kind: 'lie', say: '我戴着耳机，什么都没听见。' }],
      victim: [{ kind: 'lie', say: '他是我哥，我们感情一直很好。他走了，我以后怎么办……' }],
      pills: [{ kind: 'lie', say: '他的保健品？我没碰过。' }]
    },
    fo: {
      where: [
        { when: P => P.brk('fo', 'where'), kind: 'truth', say: '……法尔在书房里一直唱歌，吵得我画不下去。22:55 我听见他哼了一声，接着杯子摔碎了。我过去一看，他已经死了。我去厨房拿了剁骨刀……把他的头和手脚都砍了。他骗塔拉，他配不上她。', reveal: ['f_fo_night', 'f_fo_cut'] },
        { kind: 'truth', say: '我一直在房里画画。法尔在书房里一直唱歌，22:55 我听见他哼了一声，接着杯子摔碎了。后来就没声音了。', reveal: ['f_fo_night'] }
      ],
      saw: [{ kind: 'truth', say: '下午塔拉和法尔出门了，屋里只剩我和本杰明。我听见楼下厨房有人翻东西，翻了好一阵。', reveal: ['f_fo_kitchen'] }],
      victim: [{ kind: 'evade', say: '……我跟他不熟。' }],
      pills: [{ kind: 'evade', say: '我不碰别人的东西。' }],
      about_tara: [{ when: P => P.has('c_photos') || P.brk('fo', 'where'), kind: 'truth', say: '……我在“套娃”小组听过她讲课。看到她招租，我就搬来了。', reveal: ['f_fo_love'] },
        { kind: 'evade', say: '她是房东。' }]
    }
  },
  show: {
    tara: { c_bear: { say: '……别碰他。', brk: ['where'] }, c_fridge: { when: P => P.has('c_bear'), say: '……是我放的。', brk: ['where'] }, c_diary: { say: '……', brk: ['victim'] }, c_nails: { say: '……', brk: ['victim'] } },
    ben: {
      c_caps: { say: '那是我哥让我帮他收着的。' },
      c_drug: { say: '……那是朋友放我这儿的。' },
      c_policy: { say: '保险是我哥自己买的，受益人写谁我哪知道。' },
      d_swap: { say: '凭什么说是我换的？屋里又不止我一个人。' }
    },
    fo: { c_palm: { say: '……', brk: ['where'] }, d_fo_after: { say: '……对，是我砍的。', brk: ['where'] }, c_photos: { say: '……', brk: ['where'] } }
  },
  contra: [
    { a: 'f_ben_lie', b: 'f_fo_kitchen', who: 'ben', add: 2.5, by: ['fo', 'tara'], say: '下午屋里只有你和我。厨房里翻东西的不是我——你不是说一次都没出过房门吗？' },
    { a: 'f_ben_lie', b: 'c_caps', who: 'ben', add: 2, by: ['tara', 'fo'], say: '一次都没出过房门，法尔放在厨房的胶囊怎么会在你盒子里？' },
    { a: 'f_ben_frame', b: 'f_ben_lie', who: 'ben', add: 1.5, by: ['fo', 'tara'], say: '你说你戴着耳机什么都没听见，又说听见我在书房剁东西？' }
  ],
  links: [
    { a: 'c_autopsy', b: 'c_toxin', reveal: ['d_not_wine'] },
    { a: 'c_autopsy', b: 'c_wine', reveal: ['d_not_wine'] },
    { a: 'c_toxin', b: 'f_tara_night', reveal: ['d_capsule'] },
    { a: 'd_not_wine', b: 'c_kitchen', reveal: ['d_capsule'] },
    { a: 'c_caps', b: 'f_tara_wine', reveal: ['d_swap'], by: ['tara', 'fo'] },
    { a: 'c_caps', b: 'd_capsule', reveal: ['d_swap'], by: ['fo', 'tara'] },
    { a: 'c_policy', b: 'c_drug', reveal: ['d_motive'], by: ['tara', 'fo'] },
    { a: 'c_palm', b: 'f_fo_night', reveal: ['d_fo_after'] },
    { a: 'f_fo_cut', b: 'c_autopsy', reveal: ['d_fo_after'] },
    { a: 'c_bear', b: 'c_fridge', reveal: ['d_head'] },
    { a: 'c_dolls', b: 'f_tara_kids', reveal: ['d_dolls'] },
    { a: 'c_dolls', b: 'c_group', reveal: ['d_dolls'] },
    { a: 'd_swap', b: 'd_capsule', reveal: ['d_ben'], say: false },
    { a: 'd_swap', b: 'd_motive', reveal: ['d_ben'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['tara', 'fo'], say: '他的头和手脚都不见了……可地上没有多少血。' },
    { id: 'o2', who: ['fo', 'ben'], say: '餐桌上那杯酒，满满的，没人碰过。' },
    { id: 'o3', who: ['ben', 'tara'], say: '冰箱里那些……是谁放进去的？' },
    { id: 'p1', r: 2, when: P => P.has('c_caps') && P.any('d_capsule', 'f_tara_wine') && !P.has('d_swap'), who: ['fo', 'tara'], say: '法尔的胶囊怎么会在本杰明的盒子里？瓶子里剩下的那几颗，被人换过。', reveal: ['d_swap'] },
    { id: 'p2', r: 2, when: P => P.has('c_palm') && !P.brk('fo', 'where'), who: ['tara', 'ben'], show: { to: 'fo', id: 'c_palm' } },
    { id: 'p3', r: 2, when: P => P.has('c_bear') && !P.brk('tara', 'where'), who: ['fo', 'ben'], show: { to: 'tara', id: 'c_bear' } },
    { id: 'p4', r: 2, when: P => P.has('d_swap') && P.any('d_motive', 'd_capsule') && !P.has('d_ben'), who: ['fo', 'tara'], say: '趁屋里没人换掉胶囊、灌上毒——是你，本杰明。', reveal: ['d_ben'] }
  ],
  rebut: [
    { cut: 'd_swap', say: '那是我哥让我帮他收着的胶囊！屋里又不止我一个人，谁都能往瓶子里放东西。', counter: '下午屋里只有你和佛才德，佛才德听见厨房有人翻东西；你一开始还说一次都没出过房门。', counterWhen: P => P.has('f_fo_kitchen') },
    { cut: 'd_motive', say: '保险是我哥自己买的，我根本不知道受益人是我。', counter: '你脚背上全是针孔，毒品藏在卷纸里——你哥不给你钱，你比谁都缺钱。', counterWhen: P => P.has('c_drug') }
  ],
  frame: { say: '有件事我本来不想说……半夜我听见佛才德在书房里剁东西，剁了很久。', reveal: ['f_ben_frame'], push: { fo: 2 } },
  questions: [
    { q: '毒是怎么进入法尔身体的？', opts: ['装在补肾胶囊里吞下去的', '喝了餐桌上那杯红酒', '饭菜里', '注射'], a: 0 },
    { q: '是谁砍下了法尔的头和四肢？', opts: ['佛才德', '本杰明', '塔拉', '小庄和小乔'], a: 0 },
    { q: '法尔的头现在在哪里？', opts: ['塔拉床头那只毛绒熊里', '冰箱里', '书房暗格里', '本杰明的房间'], a: 0 },
    { q: '塔拉下的毒为什么没要了法尔的命？', opts: ['法尔根本没喝那杯酒；铅的量也不致命', '毒药过期了', '本杰明把酒换了', '佛才德倒掉了'], a: 0 },
    { q: '小庄和小乔是什么？', opts: ['塔拉倾诉心事用的双头娃娃', '塔拉的双胞胎女儿', '一对连体姐妹', '塔拉想象出来的人'], a: 0 },
    { q: '本杰明的动机是什么？', opts: ['吸毒缺钱，想拿哥哥的保险金', '替塔拉报仇', '争塔拉的房子', '和佛才德合谋'], a: 0 }
  ],
  sides: {},
  timeline: [
    ['下午', '和法尔出门', '趁屋里没人去厨房，换掉哥哥的胶囊，灌进锇酸钾', '听见楼下厨房有人翻东西', '和塔拉出门'],
    ['晚饭后', '洗完碗，往酒里放了紫色粉末，陪他聊天', '在房里', '在房里画画', '没碰那杯酒'],
    ['22:45', '回房陪“女儿们”', '在房里', '在房里', '吃下睡前的胶囊，去书房唱歌'],
    ['22:55', '—', '—', '听见呻吟和摔杯声', '胶囊在胃里化开，毒发身亡'],
    ['23:00', '—', '—', '拿剁骨刀砍下头和四肢', '—'],
    ['00:30', '到书房，把四肢放进冰箱，头藏进熊里', '—', '—', '—']
  ],
  endings: {
    ben: { title: '连体', text: '本杰明被带走时一直在吸鼻子。他说他只是想要一点钱，哥哥不肯给。\n\n那一夜，三个人都对法尔下了手：塔拉的毒酒他没喝，佛才德的刀砍在一具已经冷下来的身体上，只有弟弟换掉的那几颗胶囊，悄悄在他胃里化开。\n\n塔拉抱着她的双头娃娃坐在楼梯上，跟小庄说：“他不会走了。”' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n本杰明领到了保险金。三个月后，他在一间出租屋里被人发现，脚背上又多了几个针孔。' },
    none: { title: '悬案', text: '你们没有给出答案。\n\n那栋老房子被贴上了封条。婴儿车里的双头娃娃，一直睁着眼睛。' }
  },
  epilogues: [
    { role: 'tara', text: G => G.pub.includes('f_tara_head') ? '塔拉：她被送去做了精神鉴定。她只提了一个要求：让她带着小庄和小乔。' : '塔拉：她每天背着小庄和小乔做饭，餐桌上总多摆一个杯子。' },
    { role: 'fo', text: G => G.pub.includes('f_fo_cut') ? '佛才德：侮辱尸体罪。他在看守所里画完了一本漫画，主角是一个讲课的女人。' : '佛才德：他搬走了，没留新地址。' }
  ],
  secrets: [
    { words: ['剁骨刀', '砍了', '砍下'], ok: ['c_kitchen', 'f_fo_cut', 'd_fo_after', 'c_autopsy'] },
    { words: ['熊里', '藏进了'], ok: ['c_bear', 'f_tara_head', 'd_head'] },
    { words: ['掺过铅', '掺了铅', '紫色粉末'], ok: ['c_nails', 'c_wine', 'f_tara_wine'] },
    { words: ['毒品', '针孔', '针管'], ok: ['c_drug'] },
    { words: ['套娃', '讲课'], ok: ['c_group', 'c_photos', 'f_fo_love'] }
  ]
});
