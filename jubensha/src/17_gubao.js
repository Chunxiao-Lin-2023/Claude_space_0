/* 《古堡迷踪》（6 人）：原文 text/gb_*.txt，游戏版复盘 text/gb_game.txt。简写格式。
   12 月 5 日夜，古堡主人甄有钱死在卧室，吊在房梁上。那一夜，六个人里有五个都对他下过手，只有一个人真正杀死了他。
   2026-12 按审查报告（audit/gubao.md）改过：无辜者的回避不再说假话；补了原作人物剧本里写明、但原数据没做成线索的物证
   （腰带、王作家的麻绳和纸条、甄公子的红印泥、窗外的拇指、丁助手袖口、床头烛台、张小妹母亲的旧信）；
   丁助手到门口的时间按真相改成十点二十二三（原作人物剧本写 10:25，和“听见的是李管家的脚步声”对不上）；去掉了数据自己加的 1883 年。 */
SC_ORDER.push('gubao');
defineScript({
  id: 'gubao', title: '古堡迷踪', sub: '吊在房梁上的堡主', minutes: '50–70 分钟',
  blurb: '12 月 6 日清晨，古堡主人甄有钱被发现吊死在自己的卧室里。可他后脑有伤、枕头上有血，右手的大拇指不见了，天窗从里面锁着，房梁上一尘不染。那天夜里，不止一个人朝他的房间走去。只有真正杀死他的人会说谎。',
  victim: '甄有钱', victimId: 'youqian', victimAlias: ['堡主', '老爷', '甄老爷', '老头子', '甄兄'], killer: 'zhang', suspects: ['wang', 'guo', 'li', 'zhen', 'zhang', 'ding'],
  crimeWord: '真正杀死甄有钱的人',
  players: '1–2 名真人 + AI（共 6 名嫌疑人）',
  bg: 'gb_bg', truth: 'gb_truth', truthGame: 'gb_game', nightTitle: '12 月 5 日夜',
  whereQ: '12 月 5 日晚上十点以后，你在哪？去过堡主的卧室吗？', sawQ: '那天夜里你在古堡里看到或听到了什么？', victimQ: '你和甄有钱是什么关系？',
  detTitle: '受邀前来的探长', detBook: '你是受邀前来的探长。\n\n12 月 6 日清晨，古堡主人甄有钱被发现吊死在卧室的房梁上，用的是一条长长的布腰带。\n\n古堡有上百个房间：王作家、他的儿子王国庆和助手丁助手住在一处；李管家和他的养女张小妹住在另一处；甄公子单独住。从任何人的房间走到堡主卧室，都要十分钟以上。卧室隔壁有一间空房，窗台外就是屋顶。\n\n六个人。只有真正杀死他的人会说谎——其他人也许都怀着鬼胎、做过见不得人的事，会隐瞒、会岔开话，但不会编造。\n\n提醒：在这座古堡里，对他下过手的人，不一定就是杀死他的人。先把每个人“做了什么”排出来，再看谁做的那件事才要了他的命。',
  roles: {
    wang: { name: '王作家', seal: '作', sex: 'm', title: '推理小说家，堡主的老友', color: '#4a5d7a', book: 'gb_wang', alias: ['作家', '王作家', '老王', '王先生'],
      intro: '我是王作家，写推理小说的，甄兄是我的老友兼书迷。这样的死法……很有意思，不是吗？',
      introStrong: '死亡是我的专业。诸位最好别在我面前编故事——破绽我一眼就看得出来。',
      introMislead: '我只提醒一句：甄兄的家产，惦记它的可不止一个人。',
      voice: '古怪的推理小说家，自说自话，爱用推理腔，对死亡带着病态的兴趣；称死者“甄兄”', dodge: ['这与本案无关。', '有意思的问题，可惜我没兴趣回答。'] },
    guo: { name: '王国庆', seal: '国', sex: 'm', title: '王作家的儿子', color: '#5c6f7a', book: 'gb_guo', alias: ['国庆', '小王', '王国庆'], protects: ['zhang'],
      intro: '我是王国庆，王作家的儿子。昨天……是我母亲的忌日。',
      introStrong: '我是王国庆。我做过的事我不会躲；不是我的事，谁也别想扣到我头上。',
      introMislead: '这座古堡里恨他的人，不止一个。',
      voice: '儒雅忧郁的年轻人，说话克制，提到父亲时语气发冷，护着张小妹', dodge: ['我不想说。', '这跟这件事没关系。'] },
    li: { name: '李管家', seal: '李', sex: 'm', title: '跟了堡主几十年的老管家', color: '#6b4a2f', book: 'gb_li', alias: ['管家', '老李', '李伯', '李伯伯'], protects: ['zhang'],
      intro: '老奴是府上的管家，伺候老爷几十年了。昨晚九点五十五，是我最后一个服侍老爷睡下的。',
      introStrong: '老奴伺候老爷几十年。今天把话放在这儿：谁要动小妹，先过老奴这一关。',
      introMislead: '老爷这一年疯疯癫癫，吃的是谁推荐的药，诸位心里有数。',
      voice: '忠厚的老管家，自称“老奴”，说话恭敬、慢条斯理，称死者“老爷”，一提到张小妹就护犊子', dodge: ['老奴不敢乱说。', '这是府上的家事。'] },
    zhen: { name: '甄公子', seal: '甄', sex: 'm', title: '堡主的独子', color: '#8a6a2a', book: 'gb_zhen', alias: ['公子', '少爷', '甄公子'],
      intro: '我是甄公子，这座古堡将来是我的。老头子死了，你们一个个都给我说清楚。',
      introStrong: '这座古堡是我的。谁敢在这儿撒野，本少爷让他滚出去。',
      introMislead: '那个管家的丫头和姓王的小子整天鬼鬼祟祟凑在一块，你们怎么不去问问他们？',
      voice: '傲慢的纨绔少爷，自称“本少爷”，说话冲、看不起人，心虚时嗓门更大，称父亲“老头子”', dodge: ['本少爷没必要回答你。', '关你什么事？'] },
    zhang: { name: '张小妹', seal: '张', sex: 'f', title: '李管家的养女', color: '#a04848', book: 'gb_zhang', alias: ['小妹', '张小妹'],
      intro: '我是张小妹，李管家的女儿。老爷待我……一直很好。昨晚我早早就睡了。',
      introStrong: '我是张小妹。我知道我只是个管家的女儿……可你们别想欺负我。',
      introMislead: '李伯伯那晚……好像出去过。',
      voice: '安静忧郁的少女，说话轻、总低着头；被逼问时声音发紧，会下意识去摸散着的头发（偶尔用）', dodge: ['我不知道……', '我……我不想说。'] },
    ding: { name: '丁助手', seal: '丁', sex: 'm', title: '王作家的助手', color: '#2f5f4f', book: 'gb_ding', alias: ['助手', '小丁', '丁助手'],
      intro: '我是王作家的助手，帮他整理书稿、查资料。我跟堡主不熟。',
      introStrong: '查资料是我的本行。谁的话前后对不上，我记得清清楚楚。',
      introMislead: '王先生那几天好像跟堡主约过，要单独谈点什么。',
      voice: '不得志的年轻助手，说话圆滑、眼神躲闪，提到书稿会格外紧张；称死者“堡主”、称王作家“王先生”', dodge: ['我只是个助手。', '这个……我说不好。'] }
  },
  planCaption: '甄家古堡 · 12 月 5 日夜 · 各处到卧室都要走十分钟以上',
  plan: { walls: [[.27, .24, .3, .24], [.27, .52, .3, .52], [.7, .2, .73, .2], [.7, .7, .73, .7]],
    rects: [[.3, .12, .4, .66, '堡主卧室（顶上有天窗）'], [.03, .06, .24, .3, '王作家 · 王国庆 · 丁助手'], [.03, .42, .24, .2, '隔壁空房'], [.73, .06, .24, .3, '李管家 · 张小妹'], [.73, .62, .24, .3, '甄公子'], [.3, .82, .4, .12, '窗外草丛']] },
  spots: { c_drugs: [.37, .24], c_skylight: [.5, .22], c_phono: [.63, .24], c_beam: [.5, .38], c_belt: [.5, .53], c_steps: [.62, .53], c_bruise: [.38, .68], c_thumb: [.62, .68] },
  planAreas: [
    [.03, .06, .27, .36, null, '王作家、王国庆、丁助手的住处：第二轮可以搜查他们'],
    [.73, .06, .97, .36, null, '李管家和张小妹的住处：第二轮可以搜查他们'],
    [.73, .62, .97, .92, null, '甄公子的住处：第二轮可以搜查他'],
    [.03, .42, .27, .62, null, '隔壁空房：窗台外就是卧室的屋顶，爬得上去'],
    [.3, .82, .7, .94, null, '卧室窗外的草丛：第二轮可以深入调查现场']
  ],
  clues: {
    c_drugs: { r: 1, title: '精神类药物', text: '床头柜里有大量精神类药物，药瓶上贴着“王作家荐”的字条，剩下的药量看得出，他吃的剂量远超医嘱。', sus: { wang: .5 } },
    c_bruise: { r: 1, title: '伤痕和血', text: '后脑勺被重物击打过，枕头上有大量血迹。身上有几处青紫，颜色已经发暗，像是死前一阵子扭打留下的。指甲缝里很干净。' },
    c_thumb: { r: 1, title: '消失的拇指', text: '死者右手的大拇指不见了，断口参差不齐，像是被咬下来的；食指上沾着一点红印泥。' },
    c_phono: { r: 1, title: '留声机', text: '房里有一台留声机，堡主每晚都要听唱片。唱机上的那张放到一半，夹着几声女人的哭泣和含混的低语。' },
    c_skylight: { r: 1, title: '天窗', text: '尸体悬挂位置的正上方有一扇天窗，是从里面锁死的。' },
    c_beam: { r: 1, title: '房梁', text: '悬挂尸体的房梁上很干净，一尘不染——古堡里别处的房梁都积着厚厚的灰。' },
    c_steps: { r: 1, title: '门口的鞋印', text: '卧室门外的地毯上有几个小小的鞋印，像是女人的软底鞋，在门边来回踩过好几圈；旁边还有一双男人的大鞋印。', sus: { zhang: .5 } },
    c_belt: { r: 1, title: '腰带', text: '吊着他的是一条长长的布腰带，打着老式的绳结，另一头系在房梁上。' },

    c_autopsy: { r: 2, scene: true, title: '法医鉴定', text: '死因是窒息。颈部只有死后留下的勒痕，没有掐痕；口鼻周围有轻微压痕，鼻腔里有几根细丝线。颈椎的错位发生在死亡之后——上吊并不是真正的死因。' },
    c_thumb_out: { r: 2, scene: true, title: '窗外的拇指', text: '卧室窗外的草丛里找到一截拇指，指肚上全是红印泥，断口有清楚的牙印。', sus: { zhen: .5 } },
    c_candle: { r: 2, scene: true, title: '床头烛台', text: '床头的铜烛台底座被擦得过分干净，摆放的角度也和平时不一样；底座的缝里还嵌着一点干掉的血。', sus: { guo: .5 } },
    c_wang_cd: { r: 2, owner: 'wang', title: '一摞唱片', text: '王作家房里有一摞唱片，其中几张和堡主房里那张一模一样，标签是王作家的笔迹。', sus: { wang: .5 } },
    c_wang_books: { r: 2, owner: 'wang', title: '王作家的书', text: '王作家房里的书籍和资料：《灵异事件精选》《精神病的诊断与治疗》《心理学百解》，书页上画满了记号。', sus: { wang: 1 } },
    c_wang_rope: { r: 2, owner: 'wang', title: '新麻绳', text: '王作家的外套口袋里塞着一截新麻绳，一头已经打好了活结。', sus: { wang: 1.5 } },
    c_wang_note: { r: 2, owner: 'wang', title: '纸条', text: '王作家的笔记本里夹着一张纸条，是堡主的笔迹：“小心你的助手。”', sus: { ding: .5 } },
    c_ding_ms: { r: 2, owner: 'ding', title: '书稿', text: '丁助手枕头底下压着一份王作家亲笔的书稿《古堡杀人案》，写的是用唱片和药把一个人一步步逼到自杀。', sus: { ding: 1, wang: .5 } },
    c_ding_bump: { r: 2, owner: 'ding', title: '丁助手的袖口', text: '丁助手换下的外衣，袖口沾着几根灰白的头发和一点干血——他自己的头发是黑的。', sus: { ding: 1 } },
    c_guo_blood: { r: 2, owner: 'guo', title: '带血的衣服', text: '王国庆房里换下来的衣服，衣角有一大片擦过的血迹。', sus: { guo: 2.5 } },
    c_guo_diary: { r: 2, owner: 'guo', title: '王国庆的日记', text: '日记上写着：“12 月 5 日，母亲，两年了，愿您在天国安息。”后面几页被撕掉了。', sus: { guo: .5 } },
    c_zhang_scarf: { r: 2, owner: 'zhang', title: '丝巾和照片', text: '张小妹房里有一条平时束头发的丝巾，皱得厉害，中间有一圈干掉的口水印，还挂着一根花白的胡须。丝巾包着一张甄有钱年轻时候的照片。', sus: { zhang: 1 } },
    c_zhang_letter: { r: 2, owner: 'zhang', title: '旧信', text: '张小妹的枕头底下压着一封发黄的旧信，是一个女人的笔迹：“有钱，孩子的眉眼越来越像你了。你什么时候回来？”', sus: { zhang: .5 } },
    c_li_dust: { r: 2, owner: 'li', title: '沾满灰的衣服', text: '李管家换下的外衣上沾满了陈年的灰尘和瓦屑。他今天腰间空着，没系平日那条长腰带。', sus: { li: 1.5 } },
    c_li_will: { r: 2, owner: 'li', title: '管家手里的遗嘱', text: '甄有钱的遗嘱：“将所有的财产交付甄公子，但由李管家全权打理。”有甄有钱的签名和手印，纸已经有些旧了。', sus: { li: .5 } },
    c_zhen_will: { r: 2, owner: 'zhen', title: '公子手里的遗书', text: '一份遗书：“甄有钱死后，遗产全归甄公子所有。”签名有些生硬；手印是新鲜的红印泥，纹路歪斜，像是被人捏着手指按上去的。', sus: { zhen: 2 } },
    c_zhen_ink: { r: 2, owner: 'zhen', title: '红印泥', text: '甄公子房里有一盒红印泥，刚用过，盒盖上还留着半个指印。', sus: { zhen: 1 } }
  },
  facts: {
    f_wang_night: { who: 'wang', t: '22:00', title: '王作家：十点带着绳子出门，半路被打晕', text: '王作家：十点我带着绳子去他的卧室，想亲手给小说写一个“自杀”的结局；半路被人从背后打晕，后脑起了个包。深夜醒来再过去，从门缝里看见他已经吊在房梁上，回到房间已是十二点半', sus: { wang: .5 } },
    f_wang_plan: { who: 'wang', title: '王作家：用唱片和药逼他自杀', text: '王作家：我换了他的唱片，在里面夹进恐怖的声音，夜里在他窗外弄些鬼影低语，再给他开过量的精神药。我想写一个被逼到自杀的人——《古堡杀人案》', sus: { wang: 1 } },
    f_wang_will: { who: 'wang', title: '王作家：堡主要把家产平分给张小妹', text: '王作家：12 月 1 日他找我，说张小妹是他的私生女，要把财产平分给她和甄公子，10 号当众宣布，让我做公证人；还塞给我一张纸条：“小心你的助手”', sus: { zhang: .5, zhen: .5 } },
    f_guo_fight: { who: 'guo', t: '22:20', title: '王国庆：十点二十进屋扭打，砸了他后脑', text: '王国庆：十点二十我和张小妹去了他的卧室，她在门口放风；我进去和他扭打，抄起硬物砸了他的后脑，看他不动了，把东西擦干净放回原处，拉着她离开', sus: { guo: 1 } },
    f_guo_steps: { who: 'guo', title: '王国庆：身后有脚步声，张小妹让我先走', text: '王国庆：出来没走多远，身后传来脚步声；张小妹说她熟悉古堡，她回去看看，让我先走' },
    f_guo_mom: { who: 'guo', title: '王国庆：母亲的死和父亲的小说一模一样', text: '王国庆：两年前的 12 月 5 日，我母亲离奇死亡；父亲后来写的《月黑风高夜》里，那个女人的死法和她一模一样，书里用到的东西还是甄有钱给他弄来的' },
    f_li_ev: { who: 'li', t: '21:55', text: '李管家：九点五十五我服侍老爷睡下，就往回走了' },
    f_li_back: { who: 'li', t: '22:10', title: '李管家：十点十分小妹不在房里', text: '李管家：十点十分我回到住处，推开小妹的门，她不在房里，我又往老爷房间赶' },
    f_li_cough: { who: 'li', t: '22:23', title: '李管家：十点二十三听见老爷咳嗽', text: '李管家：十点二十三分我赶到老爷门口，推开门缝，听见老爷在咳嗽，屋里没别人，我就关上门走开；没走几步，身后那扇门又开了、关了' },
    f_li_roof: { who: 'li', t: '22:25', title: '李管家：从天窗下去，把老爷吊上房梁', text: '李管家：十点二十五我从隔壁空房爬上屋顶，从天窗看见一个人影走开，老爷躺在床上不动；我以为老爷还活着，打开天窗下去，用自己的腰带把老爷吊在房梁上，擦掉房梁上的脚印，锁好天窗离开', sus: { li: 1.5 } },
    f_li_heard: { who: 'li', title: '李管家：偷听到小妹和国庆商量动手', text: '李管家：11 月 25 日夜里，我在小妹门外听见她和王国庆商量，12 月 5 日要杀了老爷', sus: { zhang: 1, guo: .5 } },
    f_li_secret: { who: 'li', title: '李管家：小妹是老爷的亲骨肉', text: '李管家：小妹是老爷年轻时和一个平民女子生的，是老爷让我把她接回来养的' },
    f_li_will: { who: 'li', title: '李管家：真遗嘱全给少爷、由我打理', text: '李管家：老爷的遗嘱写明财产全给少爷、由老奴全权打理，老爷说是怕少爷败光家业，也好让老奴多帮衬着小妹' },
    f_zhen_go: { who: 'zhen', t: '22:15', title: '甄公子：十点十五出门，路上撞见丁助手', text: '甄公子：十点十五我去找老头子，路上撞见丁助手从他房间那边慌慌张张过来' },
    f_zhen_thumb: { who: 'zhen', t: '22:30', title: '甄公子：十点半到时他已经吊着，我按了手印', text: '甄公子：十点半我到的时候，他已经吊在房梁上了；我掏出准备好的遗书，用他的手指按了手印，红印泥擦不掉，我就把他的拇指咬下来扔出了窗外', sus: { zhen: 1.5 } },
    f_zhen_heard: { who: 'zhen', title: '甄公子：偷听到要分一半家产给张小妹', text: '甄公子：12 月 1 日我偷听到老头子跟王作家说，张小妹是他的私生女，要把一半家产分给她，10 号当众宣布', sus: { zhen: .5, zhang: .5 } },
    f_ding_hit: { who: 'ding', t: '22:00', title: '丁助手：十点把王作家打晕在半路', text: '丁助手：十点我跟在王作家后面，弄出了动静，情急之下抄起硬物把他打晕了' },
    f_ding_door: { who: 'ding', t: '22:22', title: '丁助手：摸到门口，被脚步声吓跑', text: '丁助手：十点二十二三分我才摸到堡主门口，刚要进去，就听见急促的脚步声，吓得逃开；转过拐角，听见有门开关的声音；回去路上碰到甄公子' },
    f_ding_ms: { who: 'ding', title: '丁助手：偷书稿被堡主撞见', text: '丁助手：11 月 30 日我偷王作家的书稿被堡主撞见，他说要找王作家单独谈——我得在那之前让他闭嘴', sus: { ding: 1 } },
    f_ding_couple: { who: 'ding', title: '丁助手：国庆和张小妹快谈婚论嫁了', text: '丁助手：国庆常来找我聊天，他和张小妹好得都快谈婚论嫁了' },
    f_zhang_lie: { who: 'zhang', text: '张小妹：那晚我一直在自己房里，十点前就睡下了' },
    f_zhang_crack: { who: 'zhang', t: '22:20', title: '张小妹：我放了风，之后再没回去', text: '张小妹：十点二十我是和国庆去了，在门口放风。他出来以后我们一起回去，我再没回过那个房间' },
    f_zhang_back: { who: 'zhang', title: '张小妹：我回去看了一眼，没进去', text: '张小妹：我是回去看了一眼。走到门口听见他在咳嗽，我害怕，就跑回去了，我没进那个房间' },
    f_zhang_frame: { who: 'zhang', title: '张小妹：看见李管家拿着腰带推门进去', text: '张小妹：回来的路上，我看见李管家拿着腰带，推门进了老爷的房间' },
    f_zhang_mom: { who: 'zhang', title: '张小妹：他是我的生父', text: '张小妹：那张照片是我娘的遗物。他是我的生父，抛下了我娘，我娘到死都捧着这张照片', sus: { zhang: 1 } },
    d_roof: { who: 'deduce', title: '推论：有人上过房梁，又把脚印擦了', text: '推论：别处的房梁都积着灰，这根却一尘不染、还系着腰带——有人站上过房梁，又把脚印擦掉了；天窗从里面锁着，那人多半是从天窗下来的' },
    d_torment: { who: 'deduce', title: '推论：他的“疯”是有人弄出来的', text: '推论：唱片里夹着哭声低语、王作家推荐的药吃到远超医嘱——堡主这一年的“疯”，是有人一点点弄出来的', sus: { wang: 1 } },
    d_fake_hang: { who: 'deduce', title: '推论：上吊是死后才挂上去的', text: '推论：他是窒息死的，脖子上只有死后的勒痕，颈椎错位也在死后——上吊是死后才挂上去的', sus: { li: .5 } },
    d_li_hang: { who: 'deduce', title: '推论：是李管家从天窗下去把人吊上去的', text: '推论：天窗从里面锁着、房梁擦得一尘不染，李管家一身灰、腰带不见了——是他从屋顶天窗下去，把人吊上房梁的', sus: { li: 1 } },
    d_li_after: { who: 'deduce', title: '推论：李管家吊他时他已经死了', text: '推论：李管家吊起他的时候，他已经窒息死了——李管家只是对一个死人“再杀一次”', sus: { li: -2 } },
    d_thumb: { who: 'deduce', title: '推论：拇指是按完手印后被咬掉的', text: '推论：甄公子那份遗书上的红手印是死者被人捏着按上去的——拇指是按完手印后才被咬掉的，咬掉它是为了毁掉擦不掉的印泥', sus: { zhen: .5 } },
    d_forged: { who: 'deduce', title: '推论：甄公子那份遗书是伪造的', text: '推论：两份遗嘱内容相反，管家那份旧、甄公子那份手印新鲜歪斜——甄公子那份是伪造的', sus: { zhen: .5 } },
    d_zhen_out: { who: 'deduce', title: '推论：甄公子到时人早已被吊上去', text: '推论：李管家十点二十五过后就把人吊上了房梁，甄公子十点二十几分还在路上撞见丁助手——他十点半看到的已经是吊着的尸体，只在死人身上动了手脚', sus: { zhen: -2 } },
    d_cough: { who: 'deduce', title: '推论：王国庆那一下没要他的命', text: '推论：王国庆十点二十砸完离开后，李管家十点二十三还听见他在咳嗽——后脑那一下没要他的命', sus: { guo: -1.5 } },
    d_wang_out: { who: 'deduce', title: '推论：王作家根本没走到卧室', text: '推论：王作家十点就被丁助手打晕在半路，深夜才醒——他根本没走到卧室', sus: { wang: -1.5 } },
    d_ding_out: { who: 'deduce', title: '推论：丁助手被脚步声吓跑，没进门', text: '推论：丁助手十点二十几分在门口被急促的脚步声吓跑，没进门；李管家推开门缝时屋里也没人——丁助手没进去过', sus: { ding: -1.5 } },
    d_return: { who: 'deduce', title: '推论：十点二十三过后进屋的是张小妹', text: '推论：王国庆走后，张小妹独自折回；李管家十点二十三关门走开，身后那扇门就开了又关，接着他从天窗看见一个人影离开——那时进屋的，是张小妹', sus: { zhang: 3 } },
    d_smother: { who: 'deduce', title: '推论：他是被丝巾捂死的', text: '推论：窒息、没有掐痕、指甲缝干净，口鼻有压痕、鼻腔里有细丝线——他是被人用丝巾一类的东西捂住口鼻、没挣扎就死了；张小妹那条丝巾上正有口水印和花白胡须', sus: { zhang: 2.5 } },
    d_zhang: { who: 'deduce', title: '推论：杀死甄有钱的是张小妹', text: '推论：王国庆走后他还活着，张小妹独自折回进了屋，他被丝巾捂住口鼻窒息而死，那条丝巾包着他年轻时的照片——真正杀死甄有钱的，是张小妹', sus: { zhang: 3 } }
  },
  topics: [{ id: 'will', q: '遗产、遗嘱的事，你知道些什么？' }, { id: 'book', q: '王作家的书、书稿的事，你知道些什么？' }],
  topicScope: { will: '甄有钱的遗嘱、遗书和遗产怎么分，谁偷听到了什么、谁的遗书是真是假', book: '王作家写的小说（《古堡杀人案》《月黑风高夜》）、他的书稿和素材、谁动过书稿' },
  topicWords: { will: /遗产|遗嘱|遗书|财产|家产|手印|平分/, book: /书稿|小说|新书|月黑风高夜|古堡杀人案|素材|写书/ },
  ans: {
    wang: {
      where: [
        { when: P => P.brk('wang', 'where'), kind: 'truth', say: '……好吧。十点我带着绳子去他的卧室——我的小说需要一个“自杀”的结局，我打算亲手给它画上句号。可走在半路，身后有动静，回头只看见一只手，我就什么都不知道了，后脑到现在还肿着。深夜醒来，我再过去，从门缝里看见他已经吊在房梁上了。回到房间是十二点半。', reveal: ['f_wang_night'] },
        { kind: 'evade', say: '那晚我在做什么，与本案无关。' }
      ],
      saw: [{ when: P => P.brk('wang', 'where'), kind: 'truth', say: '深夜醒来，我又过去了一趟。门虚掩着，月光底下，他已经吊在房梁上了。很美。我没进去。' },
        { kind: 'evade', say: '我看见了什么，那是我的事。' }],
      victim: [{ when: P => P.brk('wang', 'victim'), kind: 'truth', say: '……他是我的老友，也是我的素材。我换了他的唱片，在里面夹进恐怖的声音，夜里在他窗外弄些鬼影低语，再给他开过量的精神药。我想写一个被逼到自杀的人——《古堡杀人案》。', reveal: ['f_wang_plan'] },
        { kind: 'evade', say: '他是我的老朋友，也是我的忠实读者。' }],
      will: [{ when: P => P.brk('wang', 'will') || P.has('f_zhen_heard'), kind: 'truth', say: '12 月 1 日他找我，说张小妹是他的私生女，要把财产平分给她和甄公子，10 号当众宣布，让我做公证人。他还塞给我一张纸条：“小心你的助手。”', reveal: ['f_wang_will'] },
        { kind: 'evade', say: '甄兄的家事，我不便多嘴。' }],
      book: [{ when: P => P.brk('wang', 'victim'), kind: 'truth', say: '《古堡杀人案》。一个被一点点逼到自杀的人——素材就在这座古堡里。' },
        { kind: 'evade', say: '我的新书？还没到给人看的时候。' }],
      about_ding: [{ kind: 'truth', say: '我的助手。甄兄提醒过我要小心他——我没放在心上。' }]
    },
    guo: {
      where: [
        { when: P => P.brk('guo', 'where'), kind: 'truth', say: '……是我。十点二十我和小妹去了他的卧室，她在门口放风，我进去。他突然说“不要过来”，我扑上去跟他扭打，他力气大得吓人，我抄起旁边的硬物砸了他后脑。看他不动了，我把东西擦干净放回原处，拉着小妹就走。没走多远，身后有脚步声，小妹说她熟悉古堡，她回去看看，让我先走……', reveal: ['f_guo_fight', 'f_guo_steps'] },
        { kind: 'evade', say: '那晚的事……我现在不想说。' }
      ],
      saw: [{ when: P => P.brk('guo', 'where'), kind: 'truth', say: '我们走出去没多远，身后有脚步声。小妹让我先走，她回去看看。', reveal: ['f_guo_steps'] },
        { kind: 'evade', say: '……别问了。' }],
      victim: [{ when: P => P.has('c_guo_diary') || P.brk('guo', 'victim'), kind: 'truth', say: '……两年前的 12 月 5 日，我母亲离奇地死了。父亲后来写的《月黑风高夜》，里面那个女人的死法和她一模一样。书里用到的东西，是甄有钱给他弄来的。', reveal: ['f_guo_mom'] },
        { kind: 'evade', say: '他是我父亲的朋友。' }],
      will: [{ kind: 'evade', say: '遗产跟我没关系。' }],
      book: [{ when: P => P.has('c_guo_diary') || P.brk('guo', 'victim'), kind: 'truth', say: '《月黑风高夜》……书里那个女人的死法，和我母亲一模一样。我读了一遍，就再也不敢读第二遍。' },
        { kind: 'evade', say: '父亲的书……我不想谈。' }],
      about_zhang: [{ kind: 'truth', say: '小妹是我喜欢的人。她心里很苦，求你们别逼她。' }]
    },
    li: {
      where: [
        { when: P => P.brk('li', 'where') && P.any('c_li_dust', 'd_li_hang', 'd_fake_hang'), kind: 'truth', say: '……十点十分我推开小妹的门，她不在。我赶回老爷房间，十点二十三分到的门口，推开门缝，听见老爷在咳嗽，屋里没别人，我就关上门走了。刚走几步，身后的门又开了、关了。我从隔壁空房爬上屋顶，从天窗看见一个人影走开，老爷躺在床上不动。我想，老爷身子骨硬朗，哪那么容易死。我打开天窗下去，用自己的腰带把老爷吊在房梁上，擦掉了房梁上的脚印，锁好天窗才走。人是我吊的。', reveal: ['f_li_back', 'f_li_cough', 'f_li_roof'] },
        { when: P => P.brk('li', 'where'), kind: 'crack', say: '……十点十分我推开小妹的门，她不在。我赶回老爷房间，十点二十三分到的门口，推开门缝，听见老爷在咳嗽，屋里没别人，我就关上门走了。刚走几步，身后的门又开了、关了。后面的事……求您别再问了。', reveal: ['f_li_back', 'f_li_cough'] },
        { kind: 'evade', say: '九点五十五我服侍老爷睡下，就往回走了。后面的事，老奴不想说。', reveal: ['f_li_ev'] }
      ],
      saw: [{ when: P => P.brk('li', 'where'), kind: 'truth', say: '我从天窗往下看，有个人影慢慢走开了。天太黑，没看清脸。' },
        { kind: 'evade', say: '老奴……不好说。' }],
      victim: [{ when: P => P.brk('li', 'victim'), kind: 'truth', say: '……11 月 25 日夜里，我在小妹门外听见她和王国庆商量，12 月 5 日要杀了老爷。小妹是老爷年轻时和一个平民女子生的，是老爷让我接回来养的。我不能让这孩子亲手杀了自己的父亲。', reveal: ['f_li_heard', 'f_li_secret'] },
        { kind: 'evade', say: '老爷待老奴恩重如山。' }],
      will: [{ when: P => P.brk('li', 'will'), kind: 'truth', say: '老爷立过遗嘱：财产全给少爷，由老奴全权打理。老爷说少爷没本事，怕他败光了家业，也好让老奴多帮衬着小妹。', reveal: ['f_li_will'] },
        { kind: 'evade', say: '老爷的遗嘱，老奴不便说。' }],
      about_zhang: [{ kind: 'evade', say: '小妹是个苦命的孩子，老奴从她五岁起把她带大。求您别为难她。' }]
    },
    zhen: {
      where: [
        { when: P => P.brk('zhen', 'where') && (P.any('c_zhen_will', 'c_thumb_out') || P.brk('zhen', 'will')), kind: 'truth', say: '十点十五我是去找过老头子，路上撞见丁助手从他房间那边慌慌张张地过来。我说！十点半我到的时候，他已经吊在房梁上了！我掏出准备好的遗书，用他的手指按了个手印，红印泥怎么都擦不掉，我……我就把他的拇指咬下来，扔出了窗外。可人不是我杀的！', reveal: ['f_zhen_go', 'f_zhen_thumb'] },
        { when: P => P.brk('zhen', 'where'), kind: 'crack', say: '十点十五我是去找过老头子，路上撞见丁助手从他房间那边慌慌张张地过来。别的你们少问！', reveal: ['f_zhen_go'] },
        { kind: 'evade', say: '本少爷去哪还要跟你报备？' }
      ],
      saw: [{ when: P => P.brk('zhen', 'where'), kind: 'truth', say: '路上碰到丁助手，他从老头子房间那边过来，慌里慌张的。', reveal: ['f_zhen_go'] },
        { kind: 'evade', say: '本少爷看见什么，凭什么告诉你？' }],
      victim: [{ when: P => P.brk('zhen', 'will'), kind: 'truth', say: '……他从小就护着那个丫头。原来她才是他的心头肉。我在他眼里算什么？一个继承人罢了。' },
        { kind: 'evade', say: '他是我爹。他死了，这座古堡就是我的。' }],
      will: [{ when: P => P.has('c_zhen_will') || P.brk('zhen', 'will'), kind: 'truth', say: '……12 月 1 日我偷听到老头子跟王作家说，张小妹是他的私生女，要分一半家产给她！我的家产，凭什么分给那个穷丫头！', reveal: ['f_zhen_heard'] },
        { kind: 'evade', say: '家产当然该全是我的。' }]
    },
    zhang: {
      where: [
        { when: P => P.has('f_guo_steps') && P.any('f_li_cough', 'f_li_roof', 'd_return'), kind: 'lie', say: '……我、我是回去看了一眼。走到门口，听见他在咳嗽，我害怕，就跑回去了。我没进那个房间。', reveal: ['f_zhang_back'] },
        { when: P => P.any('f_guo_fight', 'f_li_back', 'f_li_heard'), kind: 'lie', say: '……十点二十我是和国庆去了，在门口放风。他出来以后，我们就一起回去了。我再没回过那个房间。', reveal: ['f_zhang_crack'] },
        { kind: 'lie', say: '那晚我一直在自己房里，十点前就睡下了。', reveal: ['f_zhang_lie'] }
      ],
      saw: [{ kind: 'evade', say: '我……我不想说。' }],
      victim: [
        { when: P => P.any('c_zhang_scarf', 'c_zhang_letter', 'f_li_secret', 'f_wang_will', 'f_zhen_heard'), kind: 'crack', say: '……那张照片是我娘的遗物。他是我的生父。他抛下了我娘，我娘到死都捧着这张照片。……可我没有杀他。', reveal: ['f_zhang_mom'] },
        { kind: 'evade', say: '他是堡主。我只是管家的女儿……别问我了。' }
      ],
      will: [{ kind: 'evade', say: '遗产的事……我不懂，也不想懂。' }]
    },
    ding: {
      where: [
        { when: P => P.brk('ding', 'where'), kind: 'truth', say: '……我说。十点王先生往堡主那边去，我跟在后面，不小心弄出了动静，情急之下抄起东西把他打晕了。我在古堡里找了十来分钟，十点二十二三分才摸到堡主门口，刚要进去，就听见急促的脚步声，吓得赶紧跑了。转过拐角，听见有门开关的声音。回去的路上碰到甄公子。', reveal: ['f_ding_hit', 'f_ding_door'] },
        { kind: 'evade', say: '我……那晚的事说来话长，先别问我。' }
      ],
      saw: [{ when: P => P.brk('ding', 'where'), kind: 'truth', say: '我在拐角听见那扇门开了又关。回去路上碰到甄公子，他往堡主那边赶。', reveal: ['f_ding_door'] },
        { kind: 'evade', say: '我不想说。' }],
      victim: [{ when: P => P.brk('ding', 'victim'), kind: 'truth', say: '……11 月 30 日我偷王先生的书稿，被堡主撞见了。第二天他就找王先生，说要单独谈。我得在那之前……让他闭嘴。', reveal: ['f_ding_ms'] },
        { kind: 'evade', say: '我只是个助手，和堡主说不上几句话。' }],
      will: [{ kind: 'evade', say: '遗产的事，轮不到我一个助手过问。' }],
      book: [{ when: P => P.brk('ding', 'victim'), kind: 'truth', say: '……那份书稿是我拿的。我跟了王先生这么多年，他写什么从来不告诉我，我只是想……出人头地。' },
        { kind: 'evade', say: '王先生写什么，从来不让我知道。' }],
      about_guo: [{ kind: 'truth', say: '国庆常来找我聊天。他和张小妹好得都快谈婚论嫁了。', reveal: ['f_ding_couple'] }]
    }
  },
  about: {
    'wang:guo': '我儿子。一个好孩子，可惜没继承我的想象力。', 'wang:li': '忠心的老管家，甄兄走到哪他跟到哪。',
    'wang:zhen': '甄兄的独子，被宠坏了。他对家产的兴趣，比对他父亲大得多。', 'wang:zhang': '管家家的姑娘，安静得像个影子。',
    'guo:wang': '我父亲……他眼里只有他的小说。我不想多谈他。', 'guo:li': '李伯待小妹像亲女儿一样，是个好人。',
    'guo:zhen': '甄公子从来看不起我们这些寄住的人。', 'guo:ding': '小丁是这里唯一能和我聊几句的人。',
    'li:wang': '王先生是老爷的好友。老爷吃的药就是王先生推荐的……吃了以后是不见鬼了，可身子一天不如一天。',
    'li:guo': '国庆少爷是个斯文孩子，常来找小妹说话。', 'li:zhen': '少爷被老爷宠坏了，可本性不坏。', 'li:ding': '王先生的助手，平日不大出门。',
    'zhen:wang': '老头子的老朋友，写些神神叨叨的书。', 'zhen:guo': '姓王的穷小子，整天跟那个丫头黏在一块。',
    'zhen:li': '老李？老头子身边最忠心的一条老狗。', 'zhen:zhang': '那个管家领回来的丫头？我从小就看不上她。', 'zhen:ding': '那个助手？我跟他不熟。',
    'zhang:wang': '王先生……他是国庆的父亲，我和他说不上话。', 'zhang:guo': '国庆……他是个好人。别把他扯进来。',
    'zhang:li': '李伯伯把我养大，他是天底下最好的人。', 'zhang:zhen': '公子从小就欺负我。', 'zhang:ding': '丁先生？我不太认识。',
    'ding:wang': '王先生是个天才，也是个怪人。他从不听别人说话。', 'ding:zhen': '公子跟我们不来往。',
    'ding:li': '李管家是古堡里最勤快的人。', 'ding:zhang': '张小妹……国庆的心上人，话很少。'
  },
  show: {
    wang: {
      c_wang_books: { say: '……收集素材而已。', brk: ['victim'] },
      c_ding_ms: { say: '那是我的书稿！……你都看过了？', brk: ['victim'] },
      f_ding_hit: { say: '……原来打晕我的是小丁。', brk: ['where'] },
      c_wang_rope: { say: '……绳子是我带的。', brk: ['where'] },
      c_zhen_will: { say: '……这和甄兄跟我说的不一样。', brk: ['will'] },
      c_wang_note: { say: '甄兄塞给我的纸条……好吧，那天他找过我。', brk: ['will'] },
      c_drugs: { say: '那是我推荐给甄兄的药，都是正规的精神药。' },
      c_wang_cd: { say: '我收藏唱片，有什么奇怪的？' }
    },
    guo: {
      c_guo_blood: { say: '……', brk: ['where'] }, c_guo_diary: { say: '……', brk: ['victim'] },
      f_li_heard: { say: '……李伯都听见了。', brk: ['where'] }, c_candle: { say: '……', brk: ['where'] }
    },
    li: {
      c_li_dust: { say: '……', brk: ['where'] },
      f_guo_steps: { say: '……那脚步声，多半是老奴的。', brk: ['where'] },
      f_zhang_frame: { say: '小妹，你……老奴没推过那扇门。', brk: ['where'] },
      c_zhang_scarf: { when: P => P.brk('li', 'where'), say: '……小妹……', brk: ['victim'] },
      c_li_will: { say: '这是老爷亲手立的遗嘱。', brk: ['will'] },
      c_zhen_will: { say: '这……老爷的遗嘱不是这么写的！', brk: ['will'] },
      c_belt: { say: '……' }
    },
    zhen: {
      c_zhen_will: { say: '这……这是老头子亲手按的！', brk: ['will'] },
      c_zhen_ink: { say: '印泥又怎么了！', brk: ['will'] },
      c_thumb: { say: '看、看什么看！本少爷没兴趣看死人的手。' },
      c_thumb_out: { say: '……', brk: ['where'] },
      f_ding_door: { say: '……是，我是在路上。', brk: ['where'] }
    },
    zhang: {
      c_zhang_scarf: { say: '这……那张照片是我娘的遗物。他是我的生父，抛下了我娘，我娘到死都捧着这张照片。', reveal: ['f_zhang_mom'] },
      c_zhang_letter: { say: '别碰我娘的信！……他是我的生父，抛下了我娘，我娘到死都捧着他的照片。', reveal: ['f_zhang_mom'] },
      f_guo_fight: { when: P => !P.any('f_zhang_crack', 'f_zhang_back'), say: '……国庆，你为什么要说出来。……是，十点二十我是和国庆去了，在门口放风。他出来以后我们一起回去，我再没回过那个房间。', reveal: ['f_zhang_crack'] },
      f_li_back: { when: P => !P.any('f_zhang_crack', 'f_zhang_back'), say: '我、我出去透了透气……' },
      f_li_roof: { say: '……李伯伯？不……不会的。' },
      c_steps: { say: '那……那也不一定是我的。' },
      d_return: { when: P => !P.has('f_zhang_back'), say: '我没有回去！十点二十我是和国庆去了，在门口放风。他出来以后我们一起回去，我再没回过那个房间。', reveal: ['f_zhang_crack'] },
      d_smother: { say: '一条丝巾而已，女孩子谁没有？' },
      d_zhang: { say: '……（攥紧了手，很久没说话）你们什么都不懂。' }
    },
    ding: {
      c_ding_ms: { say: '……', brk: ['victim'] }, c_wang_note: { say: '“小心你的助手”……堡主到底还是说了。', brk: ['victim'] },
      f_zhen_go: { say: '……我是出去过。', brk: ['where'] }, c_ding_bump: { say: '……', brk: ['where'] }
    }
  },
  contra: [
    { a: 'f_zhang_lie', b: 'c_steps', who: 'zhang', add: 1, by: ['ding', 'wang', 'zhen'], say: '门口地毯上那几个小鞋印，是女人的软底鞋——这古堡里就你一个姑娘。你不是说一直在房里？' },
    { a: 'f_zhang_lie', b: 'f_guo_fight', who: 'zhang', add: 2, by: ['wang', 'ding'], say: '王国庆说你那晚就在门口放风。你不是说十点前就睡了？' },
    { a: 'f_zhang_lie', b: 'f_li_back', who: 'zhang', add: 1.5, by: ['ding', 'zhen'], say: '十点十分你根本不在房里。你说你早就睡下了？' },
    { a: 'f_zhang_crack', b: 'f_guo_steps', who: 'zhang', add: 2, by: ['ding', 'wang', 'zhen'], say: '王国庆说是你让他先走、自己折回去的。你说你们一起回去了？' },
    { a: 'f_zhang_back', b: 'f_li_roof', who: 'zhang', add: 2, by: ['wang', 'ding', 'zhen'], say: '李管家从天窗看见屋里有个人影走开，紧接着就是你折回去的时候。你说你没进那个房间？' },
    { a: 'f_zhang_frame', b: 'f_li_roof', who: 'zhang', add: 1.5, by: ['wang', 'ding'], say: '李管家是从屋顶天窗下去的，不是推门进去的。你在路上看见了什么？' }
  ],
  links: [
    /* 第一轮就能指出的 */
    { a: 'c_skylight', b: 'c_beam', reveal: ['d_roof'], by: ['zhen', 'ding'] },
    { a: 'c_belt', b: 'c_beam', reveal: ['d_roof'], by: ['guo', 'zhen'] },
    { a: 'c_phono', b: 'c_drugs', reveal: ['d_torment'], by: ['ding', 'li'] },
    /* 吊上去的人 */
    { a: 'c_autopsy', b: 'c_bruise', reveal: ['d_fake_hang'], by: ['ding', 'zhen'] },
    { a: 'c_autopsy', b: 'c_belt', reveal: ['d_fake_hang'], by: ['guo', 'ding'] },
    { a: 'c_li_dust', b: 'c_skylight', reveal: ['d_li_hang'], brk: { li: ['where'] }, by: ['zhen', 'ding'] },
    { a: 'c_li_dust', b: 'c_beam', reveal: ['d_li_hang'], brk: { li: ['where'] }, by: ['ding', 'zhen'] },
    { a: 'c_belt', b: 'c_li_dust', reveal: ['d_li_hang'], brk: { li: ['where'] }, by: ['zhen', 'guo'] },
    { a: 'f_li_roof', b: 'c_skylight', reveal: ['d_li_hang'], by: ['ding', 'zhen'] },
    { a: 'd_li_hang', b: 'd_fake_hang', reveal: ['d_li_after'], by: ['ding', 'guo'] },
    { a: 'f_li_roof', b: 'c_autopsy', reveal: ['d_li_after'], by: ['guo', 'ding'] },
    /* 拇指和遗书 */
    { a: 'c_zhen_will', b: 'c_thumb', reveal: ['d_thumb'], brk: { zhen: ['where'] }, by: ['ding', 'li'] },
    { a: 'c_thumb_out', b: 'c_zhen_will', reveal: ['d_thumb'], by: ['li', 'guo'] },
    { a: 'f_zhen_thumb', b: 'c_thumb', reveal: ['d_thumb'], by: ['guo', 'ding'] },
    { a: 'c_zhen_will', b: 'c_li_will', reveal: ['d_forged'], brk: { zhen: ['will'] }, by: ['guo', 'ding'] },
    { a: 'c_zhen_ink', b: 'c_zhen_will', reveal: ['d_forged'], by: ['ding', 'guo'] },
    { a: 'c_zhen_will', b: 'f_li_will', reveal: ['d_forged'], by: ['guo', 'ding'] },
    { a: 'f_zhen_thumb', b: 'f_li_roof', reveal: ['d_zhen_out'], by: ['guo', 'wang'] },
    { a: 'f_zhen_thumb', b: 'd_li_hang', reveal: ['d_zhen_out'], by: ['wang', 'guo'] },
    /* 排除：王国庆、王作家、丁助手 */
    { a: 'f_guo_fight', b: 'f_li_cough', reveal: ['d_cough'], by: ['ding', 'zhen'] },
    { a: 'c_guo_blood', b: 'f_li_cough', reveal: ['d_cough'], by: ['zhen', 'ding'] },
    { a: 'f_ding_hit', b: 'f_wang_night', reveal: ['d_wang_out'], by: ['zhen', 'li'] },
    { a: 'c_ding_bump', b: 'f_wang_night', reveal: ['d_wang_out'], brk: { ding: ['where'] }, by: ['li', 'zhen'] },
    { a: 'f_ding_door', b: 'f_zhen_go', reveal: ['d_ding_out'], by: ['guo', 'wang'] },
    { a: 'f_ding_door', b: 'f_li_cough', reveal: ['d_ding_out'], by: ['wang', 'guo'] },
    /* 张小妹 */
    { a: 'f_guo_steps', b: 'f_li_cough', reveal: ['d_return'], by: ['ding', 'wang', 'zhen'] },
    { a: 'f_guo_steps', b: 'f_li_roof', reveal: ['d_return'], by: ['wang', 'ding', 'zhen'] },
    { a: 'c_autopsy', b: 'c_zhang_scarf', reveal: ['d_smother'], say: false },
    { a: 'd_fake_hang', b: 'c_zhang_scarf', reveal: ['d_smother'], say: false },
    { a: 'd_return', b: 'd_smother', reveal: ['d_zhang'], say: false },
    { a: 'f_zhang_back', b: 'd_smother', reveal: ['d_zhang'], say: false },
    /* 逼出实话 */
    { a: 'c_guo_blood', b: 'c_bruise', brk: { guo: ['where'] } },
    { a: 'c_candle', b: 'c_guo_blood', brk: { guo: ['where'] } },
    { a: 'c_wang_cd', b: 'c_phono', brk: { wang: ['victim'] } },
    { a: 'c_wang_books', b: 'c_drugs', brk: { wang: ['victim'] } },
    { a: 'c_ding_ms', b: 'c_wang_books', brk: { wang: ['victim'] } },
    { a: 'c_wang_note', b: 'c_ding_ms', brk: { ding: ['victim'] } }
  ],
  talk: [
    { id: 'o1', who: ['wang', 'ding'], say: '后脑有伤、枕头上有血，可人却吊在房梁上。这不像自杀，倒像有人布置过。' },
    { id: 'o2', who: ['zhen', 'guo'], say: '腰带系在房梁上，可房梁上一点灰都没有，天窗还从里面锁着——有人上过房梁。' },
    { id: 'o3', who: ['wang', 'ding'], say: '右手的拇指没了，食指上还沾着红印泥……谁会要一根拇指？' },
    { id: 'o4', who: ['ding', 'guo'], say: '房里那么多精神药，唱片里还夹着哭声……他这一年疯疯癫癫的，难道不是病，是有人在折磨他？' },
    { id: 'p1', r: 2, when: P => P.has('c_autopsy') && !P.has('d_fake_hang'), who: ['ding', 'wang'], say: '法医说他是窒息死的，脖子上只有死后的勒痕——是死了以后才被挂上去的。', reveal: ['d_fake_hang'] },
    { id: 'p2', r: 2, when: P => P.has('c_autopsy', 'c_zhang_scarf') && !P.has('d_smother'), who: ['zhen', 'wang', 'ding'], say: '鼻腔里有细丝线、口鼻有压痕，指甲缝干净——他是被丝巾一类的东西捂死的。张小妹那条丝巾上，正有口水印和花白的胡须。', reveal: ['d_smother'] },
    { id: 'p3', r: 2, when: P => P.has('c_guo_blood') && !P.brk('guo', 'where'), who: ['zhen', 'ding'], show: { to: 'guo', id: 'c_guo_blood' } },
    { id: 'p4', r: 2, when: P => P.has('c_li_dust') && !P.brk('li', 'where'), who: ['zhen', 'wang'], show: { to: 'li', id: 'c_li_dust' } },
    { id: 'p5', r: 2, when: P => P.has('f_guo_steps') && !P.any('f_zhang_back', 'd_zhang'), who: 'guo', ask: { to: 'zhang', topic: 'where' } }
  ],
  rebut: [
    { cut: 'd_return', say: '门开了又关，就一定是我？那天夜里来来去去的人那么多，脚步声、开门声，谁知道是谁！', counter: '是王国庆自己说的：你让他先走，自己折回去。李管家一关门走开，那扇门就开了又关——那时候还会有谁？', counterWhen: P => P.has('f_guo_steps'), counterBy: ['ding', 'wang', 'zhen'] },
    { cut: 'd_smother', say: '一条丝巾而已，女孩子谁没有？窒息也可能是被人掐死的！', counter: '法医说了，脖子上没有掐痕，只有口鼻的压痕和鼻腔里的丝线。身上那些青紫是更早扭打留下的，他被捂住的时候没挣扎。你那条丝巾上的口水印和胡须，又是哪来的？', counterWhen: P => P.has('c_zhang_scarf', 'c_autopsy'), counterBy: ['ding', 'wang', 'zhen'] }
  ],
  frame: { say: '有件事我一直不敢说……那晚我回来的路上，看见李管家拿着一条腰带，推门进了老爷的房间。', reveal: ['f_zhang_frame'], push: { li: 2 } },
  confess: /(?<![不没]是?)(?:是我|我)(?:亲手|用丝巾|拿丝巾)?(?:杀|害死|捂死|捂住|闷死|下的手|干的)|(?<![不没])人是我(?!没|不)|(?<![不没])我(?:后来|又)+(?:回去|折回|进)|(?<![不没])我进了(?:那个|他的)房间|丝巾是我/,
  idle: {
    wang: ['死亡在烛光下总是最诚实的。', '每个人都在演自己的那一章。'],
    guo: ['……这座古堡太冷了。', '先把时间对一对吧。'],
    li: ['老爷房里的灯，往常这个时辰该添油了。', '诸位喝口热茶，暖暖身子。'],
    zhen: ['一群人吵得我头疼。', '快点弄清楚，本少爷没工夫陪你们耗。'],
    zhang: ['外面的风好大。', '……我想回房间。'],
    ding: ['王先生总说，细节会出卖一切。', '这古堡的走廊，我到现在都认不全。']
  },
  finals: {
    wang: [{ kind: 'truth', say: '一个完美的结局。可惜作者不是我。' }, { kind: 'evade', say: '该说的我都说了，诸位自己推理吧。' }],
    guo: [{ kind: 'truth', say: '我做过的事，我认。可我离开那间屋子的时候，他还活着。' }, { kind: 'evade', say: '我没什么要说的了。求你们……别为难小妹。' }],
    li: [{ kind: 'truth', say: '人是老奴吊的，老奴认。可老奴吊他的时候……老爷已经走了。' }, { kind: 'evade', say: '老奴该说的都说了。求诸位别冤枉了小妹。' }],
    zhen: [{ kind: 'truth', say: '我是混蛋，可我没杀他。' }, { kind: 'evade', say: '本少爷该说的都说了。' }],
    ding: [{ kind: 'truth', say: '我是想过让他闭嘴……可我连那扇门都没进去。' }, { kind: 'evade', say: '我说完了，大家自己判断吧。' }]
  },
  questions: [
    { q: '甄有钱真正的死因是什么？', opts: ['被捂住口鼻窒息', '上吊勒死', '后脑重击', '药物过量'], a: 0 },
    { q: '是谁把他吊上房梁的？', opts: ['李管家', '王作家', '甄公子', '王国庆'], a: 0 },
    { q: '他的拇指为什么不见了？', opts: ['甄公子为毁掉印泥咬掉的', '凶手拿走当作纪念', '李管家吊人时扯断的', '王国庆扭打时咬断的'], a: 0 },
    { q: '他后脑那一下是谁砸的？', opts: ['王国庆', '丁助手', '李管家', '张小妹'], a: 0 },
    { q: '王作家那晚为什么没走到卧室？', opts: ['半路被丁助手打晕', '他睡过头了', '他临时改了主意', '被李管家拦住了'], a: 0 },
    { q: '堡主这一年为什么“疯疯癫癫”？', opts: ['王作家用唱片和药折磨他', '古堡真的闹鬼', '甄公子在饭里下药', '只是年老体衰'], a: 0 },
    { q: '张小妹为什么要杀他？', opts: ['他是她的生父，抛弃了她母亲', '为了一半遗产', '替王国庆报母仇', '被甄公子逼的'], a: 0 },
    { q: '李管家为什么把他吊起来？', opts: ['以为他还活着，想替小妹动手', '想伪装成自杀骗过众人', '受甄公子指使', '替王作家完成小说'], a: 0 }
  ],
  sideText: { wang: '别说出堡主要把遗产平分给张小妹（原作的唯一线索）', guo: '隐瞒你怀疑父亲设局杀死了母亲（原作的唯一线索）', li: '别说出你偷听到小妹和国庆商量动手（原作的唯一线索）', zhen: '隐瞒你伪造手印、咬掉拇指', ding: '隐瞒你偷书稿、想让堡主闭嘴的动机' },
  sides: {
    wang: G => !G.pub.includes('f_wang_will'),
    guo: G => !G.pub.includes('f_guo_mom'),
    li: G => !G.pub.includes('f_li_heard'),
    zhen: G => !G.pub.includes('f_zhen_thumb'),
    ding: G => !G.pub.includes('f_ding_ms')
  },
  timeline: [
    ['21:55', '在房里', '在房里', '服侍老爷睡下，往回走', '在房里', '在房里', '盯着王作家', '睡下'],
    ['22:00', '带着绳子出门，半路被人从背后打晕', '在房里', '往回走', '在房里', '在房里', '跟在王作家身后，把他打晕', '—'],
    ['22:10', '昏迷', '和张小妹往卧室走', '推开小妹的门，她不在，往卧室赶', '在房里', '和王国庆往卧室走', '在古堡里找卧室', '—'],
    ['22:15', '昏迷', '路上', '路上', '出门去找父亲', '路上', '找路', '—'],
    ['22:20', '昏迷', '进屋扭打，砸了后脑，拉着张小妹离开', '路上', '路上', '在门口放风', '找路', '被砸伤后脑，昏过去'],
    ['22:21', '昏迷', '听见身后脚步声，张小妹让他先走', '快到门口', '路上', '说回去看看，躲在门外暗处', '快到门口', '—'],
    ['22:22', '昏迷', '回房', '脚步急促地赶来', '路上', '躲在暗处', '到门口，被脚步声吓跑', '醒来'],
    ['22:23', '昏迷', '—', '推开门缝，听见咳嗽，屋里没人，关门走开', '路上', '—', '转角听见门开关', '咳嗽'],
    ['22:24', '昏迷', '—', '身后门开了又关，绕去隔壁空房爬上屋顶', '路上', '推门进去，用丝巾捂住他的口鼻', '回去路上撞见甄公子', '说“自作孽，动手吧”，没有挣扎，窒息而死'],
    ['22:25', '昏迷', '—', '从天窗看见人影离开', '撞见丁助手', '确认他断了气，离开', '—', '—'],
    ['22:27', '昏迷', '—', '从天窗下去，用腰带把他吊上房梁，擦净房梁，锁好天窗', '—', '回房，用丝巾包起母亲的照片', '回房', '被吊上房梁'],
    ['22:30', '昏迷', '—', '回房', '到卧室，按手印，咬下拇指扔出窗外', '—', '—', '—'],
    ['00:30', '醒来去看，人已吊在房梁上，回房', '—', '—', '—', '—', '—', '—']
  ],
  endings: {
    zhang: { title: '丝巾', text: '张小妹被带走的时候，一句话也没有说。\n\n那一夜，有人用唱片和药把他逼疯，有人在半路打晕了别人，有人砸破了他的后脑，有人把他吊上房梁，有人咬掉了他的拇指。\n\n只有她在黑暗里听见他说：“自作孽，动手吧，是我对不起她。”\n\n李管家后来说，他宁愿那根腰带才是真正的凶器。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n古堡的大门关上了。王作家的新书《古堡杀人案》出版后大卖，书里的凶手，和你们指认的那个人一模一样。\n\n张小妹把那条包着照片的丝巾，埋在了她娘的坟前。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n古堡里每个人都有罪，于是没有人有罪。' }
  },
  epilogues: [
    { role: 'wang', text: G => G.pub.includes('f_wang_plan') ? '王作家：他用一年时间把老友逼疯的事被揭了出来。他在狱中写完了《古堡杀人案》。' : '王作家：《古堡杀人案》出版了，扉页上写着：献给我的老友。' },
    { role: 'guo', text: G => G.pub.includes('f_guo_mom') ? '王国庆：他把《月黑风高夜》交给了警察。这一次，有人愿意去查了。' : '王国庆：他没有再追问母亲的死。' },
    { role: 'li', text: G => G.pub.includes('f_li_roof') ? '李管家：他说吊起老爷的是自己，求警察放过小妹。没有人答应他。' : '李管家：他把那件沾满灰的衣服烧了，像往常一样去给老爷房里点灯。' },
    { role: 'zhen', text: G => G.pub.includes('f_zhen_thumb') ? '甄公子：伪造遗书、毁坏尸体，遗产一分没拿到。' : '甄公子：他拿着那份按了手印的遗书，继承了整座古堡。' },
    { role: 'ding', text: G => G.pub.includes('f_ding_ms') ? '丁助手：偷书稿、打晕雇主，他被王作家赶了出去。' : '丁助手：他把偷来的书稿誊了一份，署上了自己的名字。' }
  ],
  secrets: [
    { words: ['私生女', '亲生父亲', '生父', '亲生女儿', '亲骨肉'], ok: ['f_wang_will', 'f_li_secret', 'f_zhang_mom', 'f_zhen_heard', 'c_zhang_letter'] },
    { words: ['砸了', '砸他', '扭打'], ok: ['f_guo_fight', 'c_guo_blood', 'c_candle'] },
    { words: ['天窗下去', '爬上屋顶', '吊上房梁', '吊起来'], ok: ['f_li_roof', 'd_li_hang'] },
    { words: ['丝巾', '捂'], ok: ['c_zhang_scarf', 'd_smother'] },
    { words: ['折回', '回去看看', '放风'], ok: ['f_guo_fight', 'f_guo_steps', 'f_zhang_crack'] },
    { words: ['咳嗽'], ok: ['f_li_cough', 'd_cough', 'f_zhang_back'] },
    { words: ['伪造'], ok: ['d_forged', 'f_zhen_thumb'] },
    { words: ['绳子', '麻绳'], ok: ['f_wang_night', 'c_wang_rope'] },
    { words: ['打晕', '敲晕'], ok: ['f_ding_hit', 'f_wang_night'] },
    { words: ['换了唱片', '换了他的唱片', '夹进', '鬼影', '装神弄鬼'], ok: ['f_wang_plan'] },
    { words: ['偷书稿', '偷了书稿', '偷王', '书稿是我'], ok: ['f_ding_ms'] },
    { words: ['月黑风高夜'], ok: ['f_guo_mom'] }
  ]
});
