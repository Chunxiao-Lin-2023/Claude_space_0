/* 《古堡迷踪》（6 人）：原文 text/gb_*.txt。简写格式。
   1883 年 12 月 5 日夜，古堡主人甄有钱死在卧室，吊在房梁上。那一夜，六个人里有五个都对他下过手。 */
SC_ORDER.push('gubao');
defineScript({
  id: 'gubao', title: '古堡迷踪', sub: '1883 · 吊在房梁上的堡主', minutes: '50–70 分钟',
  blurb: '1883 年 12 月 6 日清晨，古堡主人甄有钱被发现吊死在自己的卧室里。可他后脑有伤、枕头上有血，右手的大拇指不见了，天窗从里面锁着，房梁上一尘不染。那天夜里，六个人里几乎每个人都去过他的房间。只有真正杀死他的人会说谎。',
  victim: '甄有钱', victimId: 'youqian', victimAlias: ['堡主', '老爷', '甄老爷'], killer: 'zhang', suspects: ['wang', 'guo', 'li', 'zhen', 'zhang', 'ding'],
  players: '1–2 名真人 + AI（共 6 名嫌疑人）',
  bg: 'gb_bg', truth: 'gb_truth',
  whereQ: '12 月 5 日晚上十点以后，你在哪？去过堡主的卧室吗？', sawQ: '那天夜里你在古堡里看到或听到了什么？', victimQ: '你和甄有钱是什么关系？',
  detTitle: '苏格兰场的探长', detBook: '你是受邀前来的探长。\n\n1883 年 12 月 6 日清晨，古堡主人甄有钱被发现吊死在卧室的房梁上，用的是一条长长的腰带。\n\n古堡有上百个房间：王作家、他的儿子王国庆和助手丁助手住在一处；李管家和他的女儿张小妹住隔壁；甄公子单独住。从任何人的房间走到堡主卧室，都要十分钟以上。\n\n六个人。只有凶手会说谎——其他人也许都怀着鬼胎、做过见不得人的事，会隐瞒，但不会编造。\n\n提醒：在这座古堡里，对他下过手的人，不一定就是杀死他的人。',
  roles: {
    wang: { name: '王作家', seal: '作', title: '推理小说家，堡主的老友', color: '#4a5d7a', book: 'gb_wang', alias: ['作家', '王作家', '老王'],
      intro: '我是王作家，写推理小说的，甄兄是我的老友兼书迷。这样的死法……很有意思，不是吗？',
      voice: '古怪的推理小说家，自说自话，爱用推理腔，对死亡带着病态的兴趣', dodge: ['这与本案无关。', '我在构思新书，没留意那些。'] },
    guo: { name: '王国庆', seal: '国', title: '王作家的儿子', color: '#5c6f7a', book: 'gb_guo', alias: ['国庆', '小王', '王国庆'],
      intro: '我是王国庆，王作家的儿子。昨天……是我母亲的忌日。',
      voice: '儒雅忧郁的年轻人，说话克制，提到父亲时语气发冷，护着张小妹', dodge: ['我不想说。', '那晚我在自己房里。'] },
    li: { name: '李管家', seal: '李', title: '跟了堡主几十年的老管家', color: '#6b4a2f', book: 'gb_li', alias: ['管家', '老李', '李'],
      intro: '老奴是府上的管家，伺候老爷几十年了。昨晚九点五十五，是我最后一个服侍老爷睡下的。',
      voice: '忠厚的老管家，说话恭敬、慢条斯理，一提到张小妹就护犊子', dodge: ['老奴不敢乱说。', '这是府上的家事。'] },
    zhen: { name: '甄公子', seal: '甄', title: '堡主的独子', color: '#8a6a2a', book: 'gb_zhen', alias: ['公子', '少爷', '甄公子'],
      intro: '我是甄公子，这座古堡将来是我的。老头子死了，你们一个个都给我说清楚。',
      voice: '傲慢的纨绔少爷，说话冲、看不起人，心虚时嗓门更大', dodge: ['本少爷没必要回答你。', '关你什么事？'] },
    zhang: { name: '张小妹', seal: '张', title: '李管家的养女', color: '#a04848', book: 'gb_zhang', alias: ['小妹', '张小妹'],
      intro: '我是张小妹，李管家的女儿。老爷待我……一直很好。昨晚我早早就睡了。',
      voice: '安静忧郁的少女，说话轻、低着头，被逼问时手会攥紧发间的丝巾', dodge: ['我不知道……', '我那晚一直在房里。'] },
    ding: { name: '丁助手', seal: '丁', title: '王作家的助手', color: '#2f5f4f', book: 'gb_ding', alias: ['助手', '小丁', '丁'],
      intro: '我是王作家的助手，帮他整理书稿。我跟堡主不熟，昨晚一直在整理资料。',
      voice: '不得志的年轻助手，说话圆滑、眼神躲闪，提到书稿会格外紧张', dodge: ['我只是个助手。', '我在整理资料，什么都不知道。'] }
  },
  planCaption: '甄家古堡 · 1883 年 12 月 5 日夜 · 各处到卧室都要走十分钟以上',
  plan: { walls: [[.27, .5, .3, .5], [.7, .5, .73, .5]],
    rects: [[.3, .16, .4, .64, '堡主卧室（顶上有天窗）'], [.03, .1, .24, .3, '王作家 · 王国庆 · 丁助手'], [.73, .1, .24, .3, '李管家 · 张小妹'], [.73, .62, .24, .3, '甄公子'], [.03, .62, .24, .3, '书房']] },
  spots: { c_drugs: [.37, .3], c_skylight: [.5, .3], c_phono: [.63, .3], c_beam: [.5, .48], c_bruise: [.38, .66], c_thumb: [.62, .66] },
  clues: {
    c_drugs: { r: 1, title: '精神类药物', text: '房间里发现大量精神类药物。' },
    c_bruise: { r: 1, title: '伤痕和血', text: '死者身上有青紫色的痕迹，后脑勺被击打过，枕头上有大量血迹。看起来不是自杀。' },
    c_thumb: { r: 1, title: '消失的拇指', text: '死者右手的大拇指不见了。' },
    c_phono: { r: 1, title: '针式留声机', text: '房里有一台针式留声机，堡主每晚都有听黑胶唱片的习惯。' },
    c_skylight: { r: 1, title: '天窗', text: '尸体悬挂位置的正上方有一扇天窗，是从里面锁死的。' },
    c_beam: { r: 1, title: '房梁', text: '悬挂尸体的房梁上很干净，一尘不染。' },

    c_autopsy: { r: 2, scene: true, title: '法医鉴定', text: '死因是窒息。解剖颈部后发现，颈椎的错位发生在死亡之后——上吊并不是真正的死因。' },
    c_wang_cd: { r: 2, owner: 'wang', title: '大量黑胶唱片', text: '王作家房里有大量黑胶唱片。', sus: { wang: 1 } },
    c_wang_books: { r: 2, owner: 'wang', title: '王作家的书', text: '王作家房里的书籍和资料：《灵异事件精选》《精神病的诊断与治疗》《心理学百解》。', sus: { wang: 1.5 } },
    c_ding_ms: { r: 2, owner: 'ding', title: '书稿', text: '丁助手那里有一份书稿：《古堡杀人案》。', sus: { ding: 1, wang: .5 } },
    c_guo_blood: { r: 2, owner: 'guo', title: '带血的衣服', text: '王国庆房里换下来的衣服，衣角有血迹。', sus: { guo: 2 } },
    c_guo_diary: { r: 2, owner: 'guo', title: '王国庆的日记', text: '日记上写着：“1881 年 12 月 5 日，母亲，愿您在天国安息。”', sus: { guo: .5 } },
    c_zhang_scarf: { r: 2, owner: 'zhang', title: '丝巾和照片', text: '张小妹房里有一条丝巾，包着一张甄有钱年轻时候的照片。', sus: { zhang: 1.5 } },
    c_li_dust: { r: 2, owner: 'li', title: '沾满灰的衣服', text: '李管家有一件沾满灰尘的衣服。', sus: { li: 1.5 } },
    c_li_will: { r: 2, owner: 'li', title: '管家手里的遗嘱', text: '甄有钱的遗嘱：“将所有的财产交付甄公子，但由李管家全权打理。”有甄有钱的签名和手印。', sus: { li: .5 } },
    c_zhen_will: { r: 2, owner: 'zhen', title: '公子手里的遗书', text: '一份遗书：“甄有钱死后，遗产全归甄公子所有。”有甄有钱的签名和手印。', sus: { zhen: 2 } }
  },
  facts: {
    f_wang_ev: { who: 'wang', text: '王作家：那晚我在房里构思新书，早早睡了' },
    f_wang_night: { who: 'wang', t: '22:00', text: '王作家：十点我带着绳子去他的卧室，路上被人从背后打晕；深夜醒来再过去，他已经吊在房梁上了，回到房间已是十二点半', sus: { wang: .5 } },
    f_wang_plan: { who: 'wang', text: '王作家：我换了他的唱片，夹进恐怖的声音，夜里在他窗外弄鬼影低语，又给他开过量的精神药——我想看一个人被逼到自杀，写进《古堡杀人案》', sus: { wang: 1 } },
    f_wang_will: { who: 'zhang', text: '王作家：12 月 1 日他告诉我，张小妹是他的私生女，他要把财产平分给她和甄公子，12 月 10 日当众宣布；还塞给我一张纸条：“小心你的助手”' },
    f_guo_ev: { who: 'guo', text: '王国庆：那晚我一直在自己房里' },
    f_guo_fight: { who: 'zhang', t: '22:20', text: '王国庆：十点二十我和张小妹去了他的卧室，她在门口放风；我进去和他扭打，抄起硬物砸了他的后脑，看他不动了，把东西擦干净放回原处，拉着她离开' },
    f_guo_steps: { who: 'zhang', t: '22:22', text: '王国庆：没走多远身后传来脚步声，张小妹说她熟悉古堡，回去看看，让我先走' },
    f_guo_mom: { who: 'wang', text: '王国庆：两年前的今天我母亲离奇死亡；父亲的小说《月黑风高夜》里的死法和她一模一样，用到的东西还是甄有钱给他弄来的' },
    f_li_ev: { who: 'li', t: '21:55', text: '李管家：九点五十五服侍老爷睡下，就回房了' },
    f_li_back: { who: 'zhang', t: '22:10', text: '李管家：十点十分我推开小妹的门，她不在房里；我赶回老爷房间，推开门缝听见老爷在咳嗽，屋里没别人，我关上门走了；没走几步就听见身后的门又开了、关了' },
    f_li_roof: { who: 'li', t: '22:25', text: '李管家：我从隔壁房间爬上屋顶，从天窗看见一个人影走开，老爷躺在床上；我打开天窗下去，用腰带把老爷吊在房梁上，擦掉房梁上的脚印，锁好天窗离开', sus: { li: 1 } },
    f_li_heard: { who: 'zhang', text: '李管家：11 月 25 日夜里，我在小妹门外听见她和王国庆商量 12 月 5 日杀死老爷' },
    f_li_secret: { who: 'zhang', text: '李管家：小妹是老爷年轻时和一个平民女子生的，是老爷让我把她接回来养的' },
    f_zhen_ev: { who: 'zhen', text: '甄公子：那晚本少爷在自己房里' },
    f_zhen_go: { who: 'ding', t: '22:15', text: '甄公子：十点十五我去找老头子，路上撞见丁助手从他房间那边慌慌张张过来' },
    f_zhen_thumb: { who: 'zhen', t: '22:30', text: '甄公子：十点半我到的时候，他已经吊在房梁上了；我掏出伪造的遗书，用他的手指按了手印，红印泥擦不掉，我就把他的拇指咬下来扔出了窗外', sus: { zhen: 1 } },
    f_zhen_heard: { who: 'zhen', text: '甄公子：12 月 1 日我偷听到老头子要把一半家产分给张小妹，10 号当众宣布' },
    f_ding_ev: { who: 'ding', text: '丁助手：那晚我一直在整理资料' },
    f_ding_hit: { who: 'wang', t: '22:00', text: '丁助手：十点我跟在王作家后面，弄出了动静，抄起硬物把他打晕了' },
    f_ding_door: { who: 'ding', t: '22:25', text: '丁助手：十点二十五我摸到堡主门口，听见急促的脚步声，吓得逃开，转角听见有门开关的声音；回去路上碰到甄公子' },
    f_ding_ms: { who: 'ding', text: '丁助手：11 月 30 日我偷王作家的书稿被堡主撞见，他说要找王作家单独谈——我得在那之前让他闭嘴', sus: { ding: 1 } },
    f_zhang_lie: { who: 'zhang', text: '张小妹：那晚我一直在自己房里，十点前就睡下了' },
    f_zhang_crack: { who: 'zhang', t: '22:22', text: '张小妹：我是和国庆去了，在门口放风。他出来以后我们一起回去，我再没回过那个房间' },
    f_zhang_frame: { who: 'li', t: '22:25', text: '张小妹：回来的路上，我看见李管家拿着腰带，推门进了老爷的房间' },
    f_zhang_mom: { who: 'zhang', text: '张小妹：照片是我娘的遗物。他是我的生父，抛下了我娘，我娘到死都捧着这张照片' },
    d_fake_hang: { who: 'deduce', text: '推论：他是窒息死的，颈椎错位发生在死后——上吊是死后才挂上去的', sus: { li: .5 } },
    d_li_hang: { who: 'deduce', text: '推论：天窗从里面锁着、房梁擦得一尘不染、李管家一身灰——是他从屋顶天窗下去，把人吊上房梁的', sus: { li: 1 } },
    d_li_after: { who: 'deduce', text: '推论：李管家吊起他的时候，他已经死了——李管家只是“再杀一次”', sus: { li: -2.5 } },
    d_thumb: { who: 'deduce', text: '推论：甄公子的遗书上有手印——拇指是按完手印后被弄掉的；他十点半到时人已经吊在房梁上了', sus: { zhen: -2 } },
    d_cough: { who: 'deduce', text: '推论：王国庆砸完离开后，李管家还听见他在咳嗽——后脑那一下没要他的命', sus: { guo: -2 } },
    d_wang_out: { who: 'deduce', text: '推论：王作家十点就被丁助手打晕在半路，深夜才醒——他根本没走到卧室', sus: { wang: -2 } },
    d_ding_out: { who: 'deduce', text: '推论：丁助手十点二十五被脚步声吓跑，没进门；回去路上撞上了甄公子', sus: { ding: -2 } },
    d_return: { who: 'deduce', text: '推论：王国庆走后，张小妹独自折回；李管家刚离开，身后那扇门就开了又关——十点二十五回到卧室的，是张小妹', sus: { zhang: 2.5 } },
    d_smother: { who: 'deduce', text: '推论：窒息、没有挣扎——是被人用东西捂住口鼻；张小妹那条丝巾正包着他年轻时的照片', sus: { zhang: 2.5 } },
    d_zhang: { who: 'deduce', text: '推论：王国庆走后折回、他还在咳嗽、她进门、他窒息而死、丝巾包着他的照片——杀死甄有钱的是张小妹', sus: { zhang: 4 } }
  },
  topics: [{ id: 'will', q: '遗产、遗嘱的事，你知道些什么？' }],
  topicScope: { will: '甄有钱的遗嘱、遗书和遗产怎么分，谁偷听到了什么、伪造了什么' },
  topicWords: { will: /遗产|遗嘱|遗书|财产|家产|手印|平分/ },
  ans: {
    wang: {
      where: [
        { when: P => P.brk('wang', 'where'), kind: 'truth', say: '……好吧。十点我带着绳子去他的卧室——我想亲眼看看一个被逼到绝境的人上吊。可走在半路，身后有动静，回头只看见一只手，我就什么都不知道了。深夜醒来，我再过去，他果然已经吊在房梁上了。回到房间是十二点半。', reveal: ['f_wang_night'] },
        { kind: 'evade', say: '那晚我在房里构思新书，早早就睡了。', reveal: ['f_wang_ev'] }
      ],
      saw: [{ when: P => P.brk('wang', 'where'), kind: 'truth', say: '深夜我透过门缝看见他吊在房梁上，月光照着，很美。我没进去。' },
        { kind: 'evade', say: '我什么都没看见。' }],
      victim: [{ when: P => P.any('c_wang_cd', 'c_wang_books') || P.brk('wang', 'victim'), kind: 'truth', say: '……他是我的老友，也是我的素材。我换了他的唱片，在里面夹进恐怖的声音，夜里在他窗外弄些鬼影低语，再给他开过量的精神药。我想写一个被逼到自杀的人——《古堡杀人案》。', reveal: ['f_wang_plan'] },
        { kind: 'evade', say: '他是我的老朋友，也是我的忠实读者。' }],
      will: [{ kind: 'truth', say: '12 月 1 日他找我，说张小妹是他的私生女，要把财产平分给她和甄公子，10 号当众宣布，让我做公证人。他还塞给我一张纸条：“小心你的助手。”', reveal: ['f_wang_will'] }],
      about_ding: [{ kind: 'truth', say: '我的助手？他总想偷看我的书稿。甄兄还提醒我要小心他。' }]
    },
    guo: {
      where: [
        { when: P => P.brk('guo', 'where'), kind: 'truth', say: '……是我。十点二十我和小妹去了他的卧室，她在门口放风，我进去。他突然说“不要过来”，我扑上去跟他扭打，他力气大得吓人，我抄起旁边的硬物砸了他后脑。看他不动了，我把东西擦干净放回原处，拉着小妹就走。没走多远，身后有脚步声，小妹说她熟悉古堡，回去看看，让我先走……', reveal: ['f_guo_fight', 'f_guo_steps'] },
        { kind: 'evade', say: '那晚我一直在自己房里。', reveal: ['f_guo_ev'] }
      ],
      saw: [{ when: P => P.brk('guo', 'where'), kind: 'truth', say: '我们走出去没多远，身后有脚步声。小妹让我先走，她回去看看。', reveal: ['f_guo_steps'] },
        { kind: 'evade', say: '我没看见什么。' }],
      victim: [{ when: P => P.has('c_guo_diary') || P.brk('guo', 'victim'), kind: 'truth', say: '……两年前的昨天，我母亲离奇地死了。父亲后来写的《月黑风高夜》，里面那个女人的死法和她一模一样。书里用到的东西，是甄有钱给他弄来的。', reveal: ['f_guo_mom'] },
        { kind: 'evade', say: '他是我父亲的朋友。' }],
      will: [{ kind: 'evade', say: '遗产跟我没关系。' }],
      about_zhang: [{ kind: 'truth', say: '小妹是我喜欢的人。她心里很苦。' }]
    },
    li: {
      where: [
        { when: P => P.brk('li', 'where') && P.any('c_li_dust', 'd_li_hang', 'c_autopsy'), kind: 'truth', say: '……十点十分我推开小妹的门，她不在。我赶回老爷房间，推开门缝，听见老爷在咳嗽，屋里没别人，我就关上门走了。刚走几步，身后的门又开了、关了。 我从隔壁房间爬上屋顶，从天窗看见一个人影走开，老爷还躺在床上。我想，老爷身子骨硬朗，哪那么容易死。我打开天窗下去，用自己的腰带把老爷吊在房梁上，擦掉了房梁上的脚印，锁好天窗才走。人是我吊的。', reveal: ['f_li_back', 'f_li_roof'] },
        { when: P => P.brk('li', 'where'), kind: 'crack', say: '……十点十分我推开小妹的门，她不在。我赶回老爷房间，推开门缝，听见老爷在咳嗽，屋里没别人，我就关上门走了。刚走几步，身后的门又开了、关了。', reveal: ['f_li_back'] },
        { kind: 'evade', say: '九点五十五我服侍老爷睡下，就回房了。', reveal: ['f_li_ev'] }
      ],
      saw: [{ when: P => P.brk('li', 'where'), kind: 'truth', say: '我从天窗往下看，有个人影慢慢走开了。天太黑，我没看清是谁。' },
        { kind: 'evade', say: '老奴什么都没看见。' }],
      victim: [{ when: P => P.brk('li', 'victim'), kind: 'truth', say: '……11 月 25 日夜里，我在小妹门外听见她和王国庆商量，12 月 5 日要杀了老爷。小妹是老爷年轻时和一个平民女子生的，是老爷让我接回来养的。我不能让这孩子亲手杀了自己的父亲。', reveal: ['f_li_heard', 'f_li_secret'] },
        { kind: 'evade', say: '老爷待老奴恩重如山。' }],
      will: [{ kind: 'truth', say: '老爷立过遗嘱：财产全给少爷，由老奴全权打理。老爷说少爷没本事，怕他败光了家业，也好让我多帮衬着小妹。' }],
      about_zhang: [{ kind: 'evade', say: '小妹是个好孩子，她什么都不知道。' }]
    },
    zhen: {
      where: [
        { when: P => P.brk('zhen', 'where') && P.any('c_zhen_will', 'c_thumb'), kind: 'truth', say: '十点十五我是去找过老头子，路上撞见丁助手从他房间那边慌慌张张地过来。 我说！十点半我到的时候，他已经吊在房梁上了！我掏出准备好的遗书，用他的手指按了个手印，红印泥怎么都擦不掉，我……我就把他的拇指咬下来，扔出了窗外。可人不是我杀的！', reveal: ['f_zhen_go', 'f_zhen_thumb'] },
        { when: P => P.brk('zhen', 'where'), kind: 'crack', say: '十点十五我是去找过老头子，路上撞见丁助手从他房间那边慌慌张张地过来。', reveal: ['f_zhen_go'] },
        { kind: 'evade', say: '那晚本少爷在自己房里。', reveal: ['f_zhen_ev'] }
      ],
      saw: [{ when: P => P.brk('zhen', 'where'), kind: 'truth', say: '路上碰到丁助手，他从老头子房间那边过来，慌里慌张的。', reveal: ['f_zhen_go'] },
        { kind: 'evade', say: '我什么都没看见。' }],
      victim: [{ kind: 'evade', say: '他是我爹。他死了，这座古堡就是我的。' }],
      will: [{ when: P => P.has('c_zhen_will') || P.brk('zhen', 'will'), kind: 'truth', say: '……12 月 1 日我偷听到老头子跟王作家说，张小妹是他的私生女，要分一半家产给她！我的家产，凭什么分给那个穷丫头！', reveal: ['f_zhen_heard'] },
        { kind: 'evade', say: '家产当然全是我的。' }]
    },
    zhang: {
      where: [
        { when: P => P.any('f_guo_fight', 'f_li_back', 'f_li_heard'), kind: 'lie', say: '……我是和国庆去了，在门口放风。他出来以后，我们就一起回去了。我再没回过那个房间。', reveal: ['f_zhang_crack'] },
        { kind: 'lie', say: '那晚我一直在自己房里，十点前就睡下了。', reveal: ['f_zhang_lie'] }
      ],
      saw: [{ kind: 'lie', say: '我什么都没看见……' }],
      victim: [
        { when: P => P.any('c_zhang_scarf', 'f_li_secret', 'f_wang_will'), kind: 'crack', say: '……那张照片是我娘的遗物。他是我的生父。他抛下了我娘，我娘到死都捧着这张照片。……可我没有杀他。', reveal: ['f_zhang_mom'] },
        { kind: 'lie', say: '他是堡主，待我一直很好。' }
      ],
      will: [{ kind: 'lie', say: '遗产？那跟我一个管家的女儿有什么关系。' }]
    },
    ding: {
      where: [
        { when: P => P.brk('ding', 'where'), kind: 'truth', say: '……我说。十点王作家往堡主那边去，我跟在后面，不小心弄出了动静，情急之下抄起东西把他打晕了。我在古堡里找了十来分钟，十点二十五才摸到堡主门口，刚要进去，就听见急促的脚步声，吓得赶紧跑了。转过拐角，听见有门开关的声音。回去的路上碰到甄公子。', reveal: ['f_ding_hit', 'f_ding_door'] },
        { kind: 'evade', say: '那晚我一直在整理资料。', reveal: ['f_ding_ev'] }
      ],
      saw: [{ when: P => P.brk('ding', 'where'), kind: 'truth', say: '我在拐角听见那扇门开了又关。回去路上碰到甄公子，他往堡主那边赶。', reveal: ['f_ding_door'] },
        { kind: 'evade', say: '我没出门，什么都没看见。' }],
      victim: [{ when: P => P.has('c_ding_ms') || P.brk('ding', 'victim'), kind: 'truth', say: '……11 月 30 日我偷王作家的书稿，被堡主撞见了。第二天他就找王作家，说要单独谈。我得在那之前……让他闭嘴。', reveal: ['f_ding_ms'] },
        { kind: 'evade', say: '我和堡主不熟。' }],
      will: [{ kind: 'evade', say: '遗产的事我一个助手怎么会知道。' }]
    }
  },
  show: {
    wang: { c_wang_books: { say: '……收集素材而已。', brk: ['victim'] }, f_ding_hit: { say: '……原来是你。', brk: ['where'] }, c_ding_ms: { say: '那是我的书稿！', brk: ['where'] } },
    guo: { c_guo_blood: { say: '……', brk: ['where'] }, c_guo_diary: { say: '……', brk: ['victim'] }, f_li_heard: { say: '……您都听见了。', brk: ['where'] } },
    li: { c_li_dust: { say: '……', brk: ['where'] }, f_guo_steps: { say: '……那个脚步声，是我。', brk: ['where'] }, c_zhang_scarf: { when: P => P.brk('li', 'where'), say: '……小妹……', brk: ['victim'] } },
    zhen: { c_zhen_will: { say: '这……这是老头子亲手按的！', brk: ['will'] }, c_thumb: { when: P => P.has('c_zhen_will'), say: '……', brk: ['where'] }, f_ding_door: { say: '……是，我在路上。', brk: ['where'] } },
    zhang: {
      c_zhang_scarf: { say: '这……这是我娘的遗物。', reveal: ['f_zhang_mom'] },
      d_return: { say: '我没有回去！我跟国庆一起走的！' },
      d_smother: { say: '一条丝巾而已，女孩子谁没有？' }
    },
    ding: { c_ding_ms: { say: '……', brk: ['victim'] }, f_zhen_go: { say: '……我是去过。', brk: ['where'] } }
  },
  contra: [
    { a: 'f_zhang_lie', b: 'f_guo_fight', who: 'zhang', add: 3, by: ['guo', 'li'], say: '国庆说你那晚就在门口放风。你不是说十点前就睡了？' },
    { a: 'f_zhang_lie', b: 'f_li_back', who: 'zhang', add: 2.5, by: ['li', 'guo'], say: '十点十分你根本不在房里。你说你早就睡下了？' },
    { a: 'f_zhang_crack', b: 'f_guo_steps', who: 'zhang', add: 3, by: ['guo', 'li', 'ding'], say: '国庆说是你让他先走、自己折回去的。你说你们一起回去了？' },
    { a: 'f_zhang_frame', b: 'f_li_roof', who: 'zhang', add: 2, by: ['li', 'wang'], say: '李管家是从屋顶天窗下去的，不是推门进去的。你在路上看见了什么？' }
  ],
  links: [
    { a: 'c_autopsy', b: 'c_bruise', reveal: ['d_fake_hang'] },
    { a: 'c_autopsy', b: 'c_beam', reveal: ['d_fake_hang'] },
    { a: 'c_li_dust', b: 'c_skylight', reveal: ['d_li_hang'], by: ['zhen', 'guo', 'ding'] },
    { a: 'c_li_dust', b: 'c_beam', reveal: ['d_li_hang'], by: ['guo', 'wang'] },
    { a: 'd_li_hang', b: 'd_fake_hang', reveal: ['d_li_after'] },
    { a: 'f_li_roof', b: 'c_autopsy', reveal: ['d_li_after'] },
    { a: 'c_zhen_will', b: 'c_thumb', reveal: ['d_thumb'] },
    { a: 'f_zhen_thumb', b: 'c_thumb', reveal: ['d_thumb'] },
    { a: 'f_guo_fight', b: 'f_li_back', reveal: ['d_cough'] },
    { a: 'c_guo_blood', b: 'f_li_back', reveal: ['d_cough'] },
    { a: 'f_ding_hit', b: 'f_wang_night', reveal: ['d_wang_out'] },
    { a: 'f_ding_door', b: 'f_zhen_go', reveal: ['d_ding_out'] },
    { a: 'f_guo_steps', b: 'f_li_back', reveal: ['d_return'], by: ['guo', 'li', 'ding'] },
    { a: 'f_guo_steps', b: 'f_ding_door', reveal: ['d_return'], by: ['guo', 'ding'] },
    { a: 'd_fake_hang', b: 'c_zhang_scarf', reveal: ['d_smother'], by: ['wang', 'zhen', 'ding'] },
    { a: 'c_autopsy', b: 'c_zhang_scarf', reveal: ['d_smother'], by: ['wang', 'ding'] },
    { a: 'c_li_dust', b: 'c_li_will', brk: { li: ['where'] } },
    { a: 'c_wang_cd', b: 'c_phono', brk: { wang: ['victim'] } },
    { a: 'd_return', b: 'd_smother', reveal: ['d_zhang'], say: false },
    { a: 'd_return', b: 'c_autopsy', reveal: ['d_zhang'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['wang', 'ding'], say: '后脑有伤、枕头上有血，可人却吊在房梁上。这不是自杀，是有人布置的。' },
    { id: 'o2', who: ['zhen', 'guo'], say: '天窗从里面锁着，房梁上一点灰都没有。有人上过房梁。' },
    { id: 'o3', who: ['li', 'wang'], say: '右手的拇指没了。谁会要一根拇指？' },
    { id: 'o4', who: ['ding', 'zhen'], say: '房里那么多精神药……老爷这一年疯疯癫癫的，难道不是病，是有人在折磨他？' },
    { id: 'p1', r: 2, when: P => P.has('c_autopsy') && !P.has('d_fake_hang'), who: ['wang', 'ding', 'zhen'], say: '法医说他是窒息死的，颈椎错位在死后——是死了以后才被挂上去的。', reveal: ['d_fake_hang'] },
    { id: 'p2', r: 2, when: P => P.has('d_return', 'd_smother') && !P.has('d_zhang'), who: ['guo', 'li', 'wang', 'ding'], say: '王国庆走后她折回去，那时人还在咳嗽；他是被捂死的，她的丝巾正包着他的照片——是张小妹。', reveal: ['d_zhang'] },
    { id: 'p3', r: 2, when: P => P.has('c_guo_blood') && !P.brk('guo', 'where'), who: ['zhen', 'ding'], show: { to: 'guo', id: 'c_guo_blood' } },
    { id: 'p4', r: 2, when: P => P.has('c_li_dust') && !P.brk('li', 'where'), who: ['zhen', 'wang'], show: { to: 'li', id: 'c_li_dust' } }
  ],
  rebut: [
    { cut: 'd_return', say: '我没有回去！我和国庆一起走的，后来那些脚步声、开门声，谁知道是谁！', counter: '是国庆自己说的：你让他先走，自己折回去。李管家刚离开，门就开了又关——那时候还会有谁？', counterWhen: P => P.has('f_guo_steps') },
    { cut: 'd_smother', say: '一条丝巾而已，女孩子谁没有？窒息也可能是被人掐死的！', counter: '他身上没有挣扎的痕迹，脖子上的错位是死后才有的。用丝巾捂住口鼻，就是这样。你为什么要拿那条丝巾包着他的照片？', counterWhen: P => P.has('c_zhang_scarf') }
  ],
  frame: { say: '有件事我一直不敢说……那晚我回去的路上，看见李管家拿着一条腰带，推门进了老爷的房间。', reveal: ['f_zhang_frame'], push: { li: 2 } },
  questions: [
    { q: '甄有钱真正的死因是什么？', opts: ['被人用丝巾捂住口鼻窒息而死', '上吊', '后脑被砸', '精神药物过量'], a: 0 },
    { q: '是谁把他吊上房梁的？', opts: ['李管家（从天窗下去）', '王作家', '甄公子', '丁助手'], a: 0 },
    { q: '他的拇指为什么不见了？', opts: ['甄公子按了手印擦不掉印泥，把拇指咬下来扔了', '被野狗叼走了', '是凶手留下的记号', '王作家拿去做研究'], a: 0 },
    { q: '他后脑那一下是谁砸的？', opts: ['王国庆', '丁助手', '李管家', '张小妹'], a: 0 },
    { q: '王作家那晚为什么没走到卧室？', opts: ['他在路上被丁助手打晕了', '他睡过头了', '他改了主意', '他被李管家拦住了'], a: 0 },
    { q: '堡主这一年为什么“疯疯癫癫”？', opts: ['王作家换了他的唱片、装神弄鬼，又给他过量的精神药', '古堡真的闹鬼', '甄公子在折磨他', '只是年纪大了'], a: 0 }
  ],
  sideText: { wang: '隐瞒你用唱片和药把堡主逼疯', guo: '保护张小妹，别让她被投出去', li: '保护张小妹，别说出你偷听到的密谋', zhen: '隐瞒你伪造手印、咬掉拇指', ding: '隐瞒你偷书稿、想杀堡主的动机' },
  sides: {
    wang: G => !G.pub.includes('f_wang_plan'),
    guo: G => G.verdict !== 'zhang',
    li: G => G.verdict !== 'zhang' && !G.pub.includes('f_li_heard'),
    zhen: G => !G.pub.includes('f_zhen_thumb'),
    ding: G => !G.pub.includes('f_ding_ms')
  },
  timeline: [
    ['21:55', '在房里', '在房里', '服侍老爷睡下，往回走', '在房里', '准备出门', '盯着王作家', '睡下'],
    ['22:00', '带着绳子出门，半路被人打晕', '和张小妹会合', '路上', '在房里', '和王国庆会合', '跟在王作家身后，把他打晕', '—'],
    ['22:10', '昏迷', '往卧室走', '发现小妹不在房里，赶回卧室', '出门（10:15）', '往卧室走', '在古堡里找卧室', '—'],
    ['22:20', '昏迷', '进屋扭打，砸了后脑，拉着张小妹离开', '赶到门口', '路上', '在门口放风', '找路', '被砸伤后脑，昏过去'],
    ['22:22', '昏迷', '听见脚步声，张小妹让他先走', '推开门缝，听见咳嗽，关门离开；身后门开了又关', '路上', '独自折回，听见咳嗽，进屋', '—', '醒来咳嗽'],
    ['22:25', '昏迷', '回房', '从隔壁爬上屋顶，从天窗看见人影离开', '路上撞见丁助手', '用丝巾捂住他的口鼻，确认他死了才离开', '到门口，听见脚步声，逃开；碰到甄公子', '遇害'],
    ['22:27', '昏迷', '—', '从天窗下去，用腰带把他吊上房梁，擦净房梁，锁好天窗', '—', '回房，用丝巾包起母亲留下的照片', '回房', '—'],
    ['22:30', '昏迷', '—', '回房', '到卧室，按手印，咬下拇指扔出窗外', '—', '—', '—'],
    ['00:30', '醒来去看，人已吊在房梁上，回房', '—', '—', '—', '—', '—', '—']
  ],
  endings: {
    zhang: { title: '丝巾', text: '张小妹被带走的时候，手里还攥着那条丝巾。\n\n那一夜，有人用唱片和药把他逼疯，有人在半路打晕了别人，有人砸破了他的后脑，有人把他吊上房梁，有人咬掉了他的拇指。\n\n只有她在黑暗里听见他说：“自作孽，动手吧，是我对不起她。”\n\n李管家后来说，他宁愿那根腰带才是真正的凶器。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n古堡的大门关上了。王作家的新书《古堡杀人案》出版后大卖，书里的凶手，和你们指认的那个人一模一样。\n\n张小妹再也没有解下过那条丝巾。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n古堡里每个人都有罪，于是没有人有罪。' }
  },
  epilogues: [
    { role: 'wang', text: G => G.pub.includes('f_wang_plan') ? '王作家：他用一年时间把老友逼疯的事被揭了出来。他在狱中写完了《古堡杀人案》。' : '王作家：《古堡杀人案》出版了，扉页上写着：献给我的老友。' },
    { role: 'guo', text: G => G.pub.includes('f_guo_mom') ? '王国庆：他把《月黑风高夜》交给了警察。这一次，有人愿意去查了。' : '王国庆：他没有再追问母亲的死。' },
    { role: 'li', text: G => G.pub.includes('f_li_roof') ? '李管家：他说吊起老爷的是自己，求警察放过小妹。没有人答应他。' : '李管家：他把那条沾满灰的衣服烧了，像往常一样去给老爷房里点灯。' },
    { role: 'zhen', text: G => G.pub.includes('f_zhen_thumb') ? '甄公子：伪造遗书、毁坏尸体，遗产一分没拿到。' : '甄公子：他拿着那份按了手印的遗书，继承了整座古堡。' },
    { role: 'ding', text: G => G.pub.includes('f_ding_ms') ? '丁助手：偷书稿、打晕雇主，他被王作家赶了出去。' : '丁助手：他把偷来的书稿誊了一份，署上了自己的名字。' }
  ],
  secrets: [
    { words: ['私生女', '亲生父亲', '生父', '亲生女儿'], ok: ['f_wang_will', 'f_li_secret', 'f_zhang_mom', 'f_zhen_heard'] },
    { words: ['砸了', '砸他', '扭打'], ok: ['f_guo_fight', 'c_guo_blood'] },
    { words: ['天窗下去', '爬上屋顶', '腰带'], ok: ['f_li_roof', 'd_li_hang', 'c_li_dust'] },
    { words: ['咬下', '咬掉', '印泥'], ok: ['f_zhen_thumb', 'd_thumb'] },
    { words: ['打晕'], ok: ['f_ding_hit', 'f_wang_night'] },
    { words: ['换了唱片', '恐怖的声音', '装神弄鬼'], ok: ['f_wang_plan'] },
    { words: ['偷书稿', '偷了书稿'], ok: ['f_ding_ms'] },
    { words: ['月黑风高夜'], ok: ['f_guo_mom'] }
  ]
});
