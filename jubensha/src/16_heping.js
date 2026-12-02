/* 《和平饭店》：原文 text/hp_*.txt（hp_truth 里一处“胡归拦下了江钟”是原文笔误，已按人物剧本改成何小弟）。简写格式。
   1935 年十月初四夜，海氏商会会长海北死在和平饭店 1203 号房。 */
SC_ORDER.push('heping');
defineScript({
  id: 'heping', title: '和平饭店', sub: '1935 · 1203 号房', minutes: '45–60 分钟',
  blurb: '1935 年，沦陷的东北。和平饭店里依旧纸醉金迷。十月初四夜里，海氏商会会长海北死在他长年包下的 1203 号房，胸口连中数刀，凶器不见了。那一晚，至少三个人揣着刀、枪或毒药，想要他的命——可他们推开门时，他已经死了。只有凶手会说谎。',
  victim: '海北', victimId: 'hai', victimAlias: ['海会长', '老爷'], killer: 'jiang', suspects: ['bai', 'yang', 'hu', 'he', 'jiang'],
  bg: 'hp_bg', truth: 'hp_truth',
  whereQ: '十月初四晚上九点以后，你在哪？进过 1203 吗？', sawQ: '那天晚上你在十二楼看到或听到了什么？', victimQ: '你和海北是什么关系？',
  detTitle: '警察厅探长', detBook: '你是警察厅的探长。\n\n十月初四晚上 9:50，和平饭店 1203 号房传出女人的尖叫——海氏商会会长海北仰面倒在套间卧室的血泊里，胸口连中数刀，凶器不在现场。发现他的是二姨太白晓梅和扶她回房的酒保。\n\n十二楼：1202 住着海北的秘书胡归，1203 是海北的套间（外间客厅、里间卧室），1204 住着古董商杨沧海。\n\n这一夜，五个人和这间房都有牵扯。只有凶手会说谎——其他人也许揣着刀、藏着毒，会隐瞒，但不会编造。',
  roles: {
    bai: { name: '白晓梅', seal: '白', title: '海北的二姨太', color: '#8a4a6a', book: 'hp_bai', alias: ['二姨太', '姨太', '白'],
      intro: '我是海北的二姨太白晓梅。人是我发现的……我到现在手还在抖。',
      voice: '歌女出身的姨太太，说话软糯带嗲，眼波流转，心虚时会拿手帕掩嘴', dodge: ['哎呀，女人家的事，您就别问了。', '我一个妇道人家，哪懂这些。'] },
    yang: { name: '杨沧海', seal: '杨', title: '古董商人，住 1204', color: '#6b4a2f', book: 'hp_yang', alias: ['古董商', '杨老板', '杨'],
      intro: '鄙人杨沧海，做古董生意的，和海会长有些买卖往来。那天晚上我一直在隔壁房间。',
      voice: '老江湖古董商，说话慢条斯理、滴水不漏，偶尔露出一股狠劲', dodge: ['生意上的事，恕我不便多说。', '我在自己房里，什么都不知道。'] },
    hu: { name: '胡归', seal: '胡', title: '海北的秘书，住 1202', color: '#4a5d7a', book: 'hp_hu', alias: ['秘书', '胡秘书', '胡'],
      intro: '我是会长的秘书胡归，跟着他来饭店谈生意。会长出了这种事……我很难过。',
      voice: '年轻干练的秘书，说话斯文有礼，提到海北时语气里压着一股冷意', dodge: ['这是会长的私事，我不便多说。', '我只是个秘书。'] },
    he: { name: '何小弟', seal: '何', title: '和平饭店咖啡厅的服务生', color: '#2f5f4f', book: 'hp_he', alias: ['服务生', '小何', '何五', '何'],
      intro: '我、我是楼下咖啡厅的服务生，姓何。出事的时候我在地下室宿舍，什么都不知道。',
      voice: '四十来岁的服务生，赔着笑、说话谨慎，提到长白山会突然发狠', dodge: ['我就是个端咖啡的。', '客人的事，我们做下人的不敢打听。'] },
    jiang: { name: '江钟', seal: '江', title: '和平饭店的保洁员', color: '#a04848', book: 'hp_jiang', alias: ['保洁', '保洁员', '江'],
      intro: '我是饭店的保洁，那天晚上在十二楼收拾客房。听见尖叫的时候，我在 1210 打扫。',
      voice: '自称保洁的年轻人，说话客气但不卑不亢，谈吐不像下人，被逼问时很镇定', dodge: ['我就是个打扫卫生的。', '客人的事，我不清楚。'] }
  },
  planCaption: '和平饭店十二楼 · 十月初四夜',
  plan: { walls: [[.03, .44, .97, .44], [.03, .58, .97, .58], [.38, .08, .38, .2], [.38, .3, .38, .44]],
    rects: [[.03, .08, .18, .36, '1202 胡归'], [.23, .08, .3, .36, '1203 海北（客厅｜卧室）'], [.55, .08, .2, .36, '1204 杨沧海'], [.77, .08, .2, .36, '1210'], [.8, .62, .17, .12, '电梯'], [.03, .78, .42, .18, '一楼 咖啡厅'], [.5, .78, .28, .18, '地下室 员工宿舍']],
    labels: [[.42, .51, '十 二 楼 走 廊', 14]] },
  spots: { c_room: [.3, .26], c_body: [.46, .3], c_keys: [.3, .51], c_found: [.66, .51], c_order: [.22, .88] },
  clues: {
    c_body: { r: 1, title: '卧室里的尸体', text: '海北仰面倒在卧室的血泊里，胸口连中数刀，现场没有凶器。刀口很薄、刀刃不锋利，比对后最可能的凶器是和平饭店专用的水果刀——在猪肉上试过，伤口基本吻合。' },
    c_room: { r: 1, title: '套间客厅', text: '1203 是套间，死者死在里间卧室，卧室床铺凌乱，明显有人睡过。外间客厅十分整洁，桌上只有一杯没喝过的红酒——检测出毒药。' },
    c_order: { r: 1, title: '送餐记录', text: '据饭店服务员回忆：1203 海太太叫过一杯红酒和一份果盘；1202 的胡先生、1204 的杨先生也各叫过一份果盘到自己房间。每份果盘都配一把饭店专用水果刀。' },
    c_keys: { r: 1, title: '1203 的钥匙', text: '十二楼每个房间配两把钥匙。1203 的钥匙一把在白晓梅身上，另一把没有找到。' },
    c_found: { r: 1, title: '9:50 各人在哪', text: '尸体被发现时：胡归在自己的 1202 号房；江钟在同层 1210 号房打扫；杨沧海在自己的 1204 号房；何小弟在地下室的员工宿舍。' },

    c_tissue: { r: 2, scene: true, title: '电梯旁的垃圾桶', text: '十二楼电梯旁边的垃圾桶里，有一些带血的纸巾。' },
    c_bai_poison: { r: 2, owner: 'bai', title: '空毒药包', text: '白晓梅的衣服口袋里有一个空的毒药包装。', sus: { bai: 1.5 } },
    c_bai_note: { r: 2, owner: 'bai', title: '外套里的纸条', text: '白晓梅的外套口袋里有张纸条：“十月初四动手，为防止胡归对我二人不利，务必在九点左右将他引开。”', sus: { bai: 1, yang: 1 } },
    c_jiang_cart: { r: 2, scene: true, title: '十二楼的保洁车', text: '江钟推着的那辆保洁车上放着收回来的吃剩的餐盘、餐具、酒杯，一份没动过的果盘和配套的水果刀，还有换下来的床上用品。', sus: { jiang: 1 } },
    c_jiang_gun: { r: 2, owner: 'jiang', title: '保洁员的枪', text: '江钟身上带着一把枪。他的随身小本子里记着：海北 / 军火 / 和平饭店 1203 / 每月初四；还夹着一张纸条：“杀手老 K，××路××号”。', sus: { jiang: 1.5 } },
    c_jiang_shirt: { r: 2, owner: 'jiang', title: '保洁服底下', text: '江钟的保洁服里穿着高级衬衫，只有非常富有的人才买得到。饭店的保洁员名单上，没有江钟这个名字。', sus: { jiang: 1.5 } },
    c_jiang_badge: { r: 2, owner: 'jiang', title: '裤兜里的徽章', text: '江钟裤兜里有一枚爱国青年组织的标志物，上面有最近被踩过的痕迹。', sus: { jiang: .5 } },
    c_hu_lock: { r: 2, owner: 'hu', title: '长命锁和旧信', text: '胡归有一把长命锁，背面刻着“海”。行李箱里有几封 1917 到 1930 年海管家写给胡小姐的信，还有一张旧药方：“心病还需心药，相思之病，要么儿郎归，要么儿郎亡。”', sus: { hu: 1 } },
    c_hu_note: { r: 2, owner: 'hu', title: '“梅”的纸条', text: '胡归身上有张纸条：“晚九点在楼下咖啡厅有事相商。梅”', sus: { bai: .5 } },
    c_hu_tools: { r: 2, owner: 'hu', title: '撬锁工具', text: '胡归那里有一些撬锁工具。', sus: { hu: 1.5 } },
    c_hu_fruit: { r: 2, owner: 'hu', title: '1202 的果盘', text: '1202 客厅桌上有一份果盘和配套的水果刀。刀很干净。', sus: { hu: .5 } },
    c_yang_hanky: { r: 2, owner: 'yang', title: '梅花手绢', text: '杨沧海身上有一条绣着梅花的手绢。', sus: { yang: .5, bai: .5 } },
    c_yang_gun: { r: 2, owner: 'yang', title: '杨沧海的枪', text: '杨沧海身上有一把手枪。他手上有很厚的老茧，像是常年舞刀弄枪的人。', sus: { yang: 1.5 } },
    c_yang_key: { r: 2, owner: 'yang', title: '1203 的钥匙', text: '杨沧海身上有 1203 房间的钥匙。1204 房里还有一份果盘和配套的水果刀。', sus: { yang: 1.5 } },
    c_he_tools: { r: 2, owner: 'he', title: '奇怪的工具', text: '何小弟房里有绳索、糯米、冷烟火、洛阳铲、风水书，还有一把砍刀。另有一张和平饭店的万能钥匙。', sus: { he: 1.5 } },
    c_he_photo: { r: 2, owner: 'he', title: '长白山合影', text: '一张 1917 年的报纸：“长白山古墓出土文物拍卖会”。还有一张旧合影：年轻的海北和七个年轻男子在长白山脚下，其中一个是何小弟，其余好几个后来都成了失踪人口，已确定死亡。', sus: { he: 1 } },
    c_he_book: { r: 2, owner: 'he', title: '写满“海”的本子', text: '一条带血的布条，上面用血写着“海”字。小本子里写满了“海”，都打了叉，“海北”两个字旁边打了一串问号；还记着近几个月杨沧海和海北的部分行程。', sus: { he: 1 } }
  },
  facts: {
    f_bai_ev: { who: 'bai', text: '白晓梅：九点出去逛了逛，在一楼喝了两杯，9:50 请酒保扶我回房，一进卧室就看见老爷倒在地上' },
    f_bai_cafe: { who: 'bai', t: '21:15', text: '白晓梅：九点约胡归在楼下咖啡厅聊天；9:15 他突然起身跑楼梯上楼，我穿高跟鞋追不动，只好等电梯' },
    f_bai_2125: { who: 'bai', t: '21:25', text: '白晓梅：9:25 回到 1203，客厅整整齐齐，只有那杯红酒原封不动；推开卧室，他已经倒在血泊里，我吓得跑了' },
    f_bai_poison: { who: 'bai', text: '白晓梅：那杯红酒里我下了毒。可他好几个月都不碰我经手的东西了', sus: { bai: .5 } },
    f_bai_yang: { who: 'yang', text: '白晓梅：我和杨沧海好了。他让我十月初四九点把胡归引开，他好动手；我还偷了老爷的房间钥匙给他' },
    f_yang_ev: { who: 'yang', text: '杨沧海：那晚我一直在 1204 没出门，直到听见尖叫' },
    f_yang_2120: { who: 'he', t: '21:20', text: '杨沧海：9:20 走廊上安静了些，我推门出去，看见 1203 门开着，门口两个服务员在说话，我又退回了房间' },
    f_yang_2128: { who: 'yang', t: '21:28', text: '杨沧海：9:28 我拿着水果刀和钥匙进了 1203，推开卧室，海北已经倒在血泊里；我关好门回了自己房间' },
    f_yang_plan: { who: 'yang', text: '杨沧海：听说海北要联合日本人在交易时除掉我，我决定先下手。我带了枪，可走廊上人来人往，一直没法开枪', sus: { yang: .5 } },
    f_hu_ev: { who: 'hu', t: '21:15', text: '胡归：九点二姨太约我去咖啡厅，9:15 我就回了自己房间，一直没出来' },
    f_hu_cafe: { who: 'bai', t: '21:15', text: '胡归：二姨太 9:00 到 9:15 一直和我在咖啡厅，她神色慌张、前言不搭后语' },
    f_hu_stab: { who: 'hu', t: '21:17', text: '胡归：我怀疑他们要对付我，跑楼梯上了十二楼，拿撬锁工具开了 1203——他已经死在卧室里了。我掏出水果刀又捅了几下，9:20 回房把刀上的血冲干净', sus: { hu: .5 } },
    f_hu_son: { who: 'hu', text: '胡归：海北是我的生父。他抛下了我娘，我娘到死都在等他' },
    f_he_ev: { who: 'he', text: '何小弟：那天晚上我下了班就回地下室宿舍了' },
    f_he_cafe: { who: 'he', t: '21:18', text: '何小弟：九点我看见海北带来的那对男女进了咖啡厅，就去做了一杯咖啡，坐电梯上十二楼——电梯里的表是 9:18' },
    f_he_door: { who: 'jiang', t: '21:20', text: '何小弟：9:20 我用万能钥匙进了 1203，他已经死了；我跑出门，正撞上一个保洁在门口弯腰捡东西，我说屋里不方便别进去；这时 1204 的门开了，一个男人看了一眼又关上' },
    f_he_cave: { who: 'he', text: '何小弟：1916 年一个姓海的老板雇我们兄弟去长白山盗墓，后来五个哥哥都死在里面，只有我逃出来。那个海老板就是海北' },
    f_jiang_lie: { who: 'jiang', t: '21:00', text: '江钟：九点以后我一直在 1210 打扫，客人拦着我收拾了一晚上，直到听见尖叫' },
    f_jiang_2120: { who: 'jiang', t: '21:20', text: '江钟：9:20 我推车路过 1203 门口，弯腰捡个东西，一个咖啡厅服务生从里面慌慌张张出来，说里面不方便；我就去 1210 打扫了' },
    f_jiang_frame: { who: 'hu', t: '21:17', text: '江钟：我看见胡秘书从楼梯跑上来，撬开 1203 的门进去，出来的时候袖子上全是血' },
    d_weapon: { who: 'deduce', text: '推论：凶器是饭店专用的水果刀——那晚 1202、1203、1204 各叫过一份果盘，每份配一把' },
    d_missing: { who: 'deduce', text: '推论：1203 叫过果盘，现场却只剩红酒——那份果盘和水果刀被人拿走了，凶器多半就是它。那晚在十二楼收餐具的，是保洁', sus: { jiang: 1.5 } },
    d_cart: { who: 'deduce', text: '推论：江钟保洁车上那份没动过的果盘和水果刀，就是 1203 不见了的那一份——凶器在他车上', sus: { jiang: 3 } },
    d_fake: { who: 'deduce', text: '推论：名单上没有江钟，他穿着高级衬衫、带着枪、本子上记着海北的行踪——他是冒充保洁混进来的', sus: { jiang: 2 } },
    d_poison: { who: 'deduce', text: '推论：红酒里的毒是白晓梅下的，可酒原封未动，海北死于刀伤，不是毒', sus: { bai: -1 } },
    d_window: { who: 'deduce', text: '推论：9:15 胡归冲上楼时海北已经死了——他是在 9:00 到 9:17 之间被杀的；白晓梅和胡归那时都在咖啡厅', sus: { bai: -1.5, hu: -1 } },
    d_he_late: { who: 'deduce', text: '推论：何小弟 9:18 才进电梯，9:20 进门时人早已死了', sus: { he: -2 } },
    d_hu_after: { who: 'deduce', text: '推论：胸口那几刀里，有几刀是胡归 9:17 补的——那时人已经死了', sus: { hu: -1.5 } },
    d_yang_late: { who: 'deduce', text: '推论：杨沧海自己的水果刀还在 1204，9:28 他进去时人已死——他晚了一步', sus: { yang: -1.5 } },
    d_jiang: { who: 'deduce', text: '推论：冒充保洁混进十二楼、9:20 在 1203 门口出现、车上有 1203 的水果刀、电梯旁扔着带血纸巾——杀死海北的是江钟', sus: { jiang: 4 } }
  },
  topics: [{ id: 'weapon', q: '那天晚上你身上带着什么家伙？刀、枪，还是毒？' }],
  topicScope: { weapon: '他那晚身上带的刀、枪、毒药、撬锁工具、万能钥匙，以及打算拿来做什么' },
  topicWords: { weapon: /刀|枪|毒|撬锁|钥匙|果盘|家伙|凶器/ },
  ans: {
    bai: {
      where: [
        { when: P => P.brk('bai', 'where'), kind: 'truth', say: '……好，我说。九点我约胡秘书去楼下咖啡厅聊天。9:15 他突然起身，跑楼梯上楼了，我穿着高跟鞋追不动，只好等电梯。9:25 我回到 1203，客厅整整齐齐，只有那杯红酒原封不动；推开卧室……他已经倒在血泊里了。我吓得跑了出去，后来喝了两杯，才让酒保扶我回来。', reveal: ['f_bai_cafe', 'f_bai_2125'] },
        { kind: 'evade', say: '九点我出去逛了逛，在一楼喝了两杯。9:50 请酒保扶我回房，一进卧室就看见老爷……', reveal: ['f_bai_ev'] }
      ],
      saw: [{ when: P => P.brk('bai', 'where'), kind: 'truth', say: '我回去的时候，客厅干干净净，果盘都不见了，只剩那杯红酒。' },
        { kind: 'evade', say: '我喝多了，什么都没看清。' }],
      victim: [{ when: P => P.brk('bai', 'victim') || P.has('c_bai_note'), kind: 'truth', say: '……他娶我进门，转头就把我当摆设。我和杨老板好了。杨老板说十月初四一定要动手，让我九点前后把胡秘书引开，我还偷了老爷的钥匙给他。可我回去的时候，人已经死了。', reveal: ['f_bai_yang'] },
        { kind: 'evade', say: '我是他的二姨太。他待我……还算好吧。' }],
      weapon: [{ when: P => P.has('c_bai_poison') || P.brk('bai', 'weapon'), kind: 'truth', say: '……那杯红酒里，我下了毒。可他好几个月都不碰我经手的东西了，酒原封不动地摆在桌上。他不是我毒死的。', reveal: ['f_bai_poison'] },
        { kind: 'evade', say: '我一个女人，能带什么家伙。' }],
      about_hu: [{ kind: 'truth', say: '九点到九点一刻，胡秘书一直和我在咖啡厅。', reveal: ['f_hu_cafe'] }]
    },
    yang: {
      where: [
        { when: P => P.brk('yang', 'where'), kind: 'truth', say: '……罢了。9:20 走廊上安静了些，我推门出去，看见 1203 的门开着，门口两个服务员在说话，我又退了回来。9:28 我拿着水果刀和钥匙进了 1203，推开卧室——海北已经倒在血泊里了。我关好门回了房间。我晚了一步，人不是我杀的。', reveal: ['f_yang_2120', 'f_yang_2128'] },
        { kind: 'evade', say: '那晚我一直在 1204，没出过门，直到听见尖叫。', reveal: ['f_yang_ev'] }
      ],
      saw: [{ when: P => P.brk('yang', 'where'), kind: 'truth', say: '9:20 1203 门口站着两个穿饭店衣服的，一个从屋里出来，一个在门口弯腰。我没敢多看。', reveal: ['f_yang_2120'] },
        { kind: 'evade', say: '走廊上一直有人来来往往，我没开门看。' }],
      victim: [{ when: P => P.any('c_yang_gun', 'c_bai_note') || P.brk('yang', 'victim'), kind: 'truth', say: '……有风声说他要联合日本人，在交易时除掉我。我决定先下手。枪我带了，可走廊上人来人往，一直没法开枪。', reveal: ['f_yang_plan'] },
        { kind: 'evade', say: '我们有些古董生意上的往来。' }],
      weapon: [{ when: P => P.brk('yang', 'where'), kind: 'truth', say: '我有枪，也拿了果盘里的水果刀过去。可我那把刀一滴血都没沾，现在还在我房里。' },
        { kind: 'evade', say: '世道乱，做生意的带把枪防身，不稀奇。' }],
      about_bai: [{ when: P => P.has('c_yang_hanky'), kind: 'truth', say: '……那条手绢是晓梅的。我们的事，瞒不住了。', reveal: ['f_bai_yang'] }]
    },
    hu: {
      where: [
        { when: P => P.brk('hu', 'where'), kind: 'truth', say: '……我承认。9:15 我看二姨太神色不对，以为她和杨沧海要对付我，就跑楼梯上了十二楼，拿撬锁工具开了 1203。可他已经死在卧室里了。我……我掏出自己的水果刀，又捅了他几下。9:20 我回房，把刀上的血冲干净了。', reveal: ['f_hu_stab'] },
        { kind: 'evade', say: '九点二姨太约我去咖啡厅，9:15 我就回自己房间了，一直没出来。', reveal: ['f_hu_ev'] }
      ],
      saw: [{ kind: 'truth', say: '九点到九点一刻，二姨太一直和我在咖啡厅。她心不在焉，说话前言不搭后语。', reveal: ['f_hu_cafe'] }],
      victim: [{ when: P => P.has('c_hu_lock') || P.brk('hu', 'victim'), kind: 'truth', say: '……他是我的生父。当年他在长白山脚下骗了我娘，一走了之。我娘到死都在等他。', reveal: ['f_hu_son'] },
        { kind: 'evade', say: '我是会长的秘书，跟他学做生意。' }],
      weapon: [{ when: P => P.brk('hu', 'where'), kind: 'truth', say: '我带了撬锁工具和自己果盘里的水果刀。刀是我捅的，可他那时候已经死了。' },
        { kind: 'evade', say: '我一个秘书，哪有什么家伙。' }]
    },
    he: {
      where: [
        { when: P => P.brk('he', 'where'), kind: 'truth', say: '……我说。九点我看见海北带来的那对男女进了咖啡厅，就知道他一个人在房里。我做了杯咖啡当幌子，坐电梯上十二楼，电梯里的表是 9:18。9:20 我敲门没人应，用万能钥匙开了门——他已经死了。我跑出来，正撞上一个保洁在门口弯腰捡东西，我让他别进去。那时候 1204 的门开了，一个男人看了一眼又关上了。', reveal: ['f_he_cafe', 'f_he_door'] },
        { kind: 'evade', say: '那天晚上我下了班就回地下室宿舍了。', reveal: ['f_he_ev'] }
      ],
      saw: [{ when: P => P.brk('he', 'where'), kind: 'truth', say: '9:20 我从 1203 出来，门口那个保洁正弯腰捡什么东西，看见我也吓了一跳。', reveal: ['f_he_door'] },
        { kind: 'evade', say: '我在宿舍，什么也没看见。' }],
      victim: [{ when: P => P.any('c_he_photo', 'c_he_book') || P.brk('he', 'victim'), kind: 'truth', say: '……1916 年，一个姓海的老板雇我们兄弟进长白山盗墓。进去六个，出来一个。我找了他二十年。那个海老板，就是海北。', reveal: ['f_he_cave'] },
        { kind: 'evade', say: '会长是贵客，我们只远远见过。' }],
      weapon: [{ when: P => P.brk('he', 'where'), kind: 'truth', say: '我带了刀，也有万能钥匙。可我一刀都没捅，他已经死了。' },
        { kind: 'evade', say: '我一个端咖啡的，哪有什么家伙。' }]
    },
    jiang: {
      where: [
        { when: P => P.any('f_he_door', 'f_yang_2120'), kind: 'lie', say: '……9:20 我是推车路过 1203 门口，弯腰捡了个东西。一个咖啡厅的服务生从里面慌慌张张出来，说屋里不方便。我就去 1210 打扫了。我没进过 1203。', reveal: ['f_jiang_2120'] },
        { kind: 'lie', say: '九点以后我一直在 1210 打扫，那位客人拦着我收拾了一晚上，直到听见尖叫。', reveal: ['f_jiang_lie'] }
      ],
      saw: [{ kind: 'lie', say: '我一直在打扫，没注意走廊。' }],
      victim: [{ kind: 'lie', say: '海会长是饭店的贵客，我就是个打扫的，跟他说不上话。' }],
      weapon: [{ kind: 'lie', say: '我就是个打扫卫生的，身上只有抹布。' }]
    }
  },
  show: {
    bai: { c_bai_poison: { say: '……', brk: ['weapon'] }, c_bai_note: { say: '……这张纸条……', brk: ['victim', 'where'] }, c_hu_note: { say: '是我约的胡秘书。', brk: ['where'] }, f_hu_cafe: { say: '……是，我和他在咖啡厅。', brk: ['where'] } },
    yang: { c_yang_key: { say: '……', brk: ['where', 'weapon'] }, c_yang_gun: { say: '防身用的。', brk: ['victim'] }, f_he_door: { say: '……那个开门的人是我。', brk: ['where'] }, c_yang_hanky: { say: '……', brk: ['victim'] } },
    hu: { c_hu_tools: { say: '……', brk: ['where', 'weapon'] }, c_hu_fruit: { when: P => P.has('c_body'), say: '……刀是我洗的。', brk: ['where'] }, c_hu_lock: { say: '……', brk: ['victim'] } },
    he: { c_he_tools: { say: '……', brk: ['where', 'weapon'] }, f_jiang_2120: { say: '……从 1203 出来的那个服务生，是我。', brk: ['where'] }, c_he_photo: { say: '……', brk: ['victim'] } },
    jiang: {
      c_jiang_cart: { say: '保洁车也不是我一个人用，收上来的东西多了，我哪知道是谁房里的。' },
      c_jiang_gun: { say: '世道乱，带把枪防身而已。' },
      c_jiang_shirt: { say: '我是新来的，名单还没更新。衬衫是别人送的。' },
      c_tissue: { say: '垃圾桶谁都能扔东西。' },
      d_cart: { say: '那车上的果盘是从别的房间收的，你们怎么知道是 1203 的？' }
    }
  },
  contra: [
    { a: 'f_jiang_lie', b: 'f_he_door', who: 'jiang', add: 2.5, by: ['he', 'yang'], say: '9:20 我从 1203 出来，撞上的那个保洁就是你。你不是说一直在 1210 吗？' },
    { a: 'f_jiang_lie', b: 'f_yang_2120', who: 'jiang', add: 2, by: ['yang', 'he'], say: '9:20 1203 门口站着两个穿饭店衣服的。你说你一直在 1210？' },
    { a: 'f_jiang_frame', b: 'f_jiang_lie', who: 'jiang', add: 2, by: ['hu', 'bai'], say: '你一直关在 1210 里打扫，怎么看见胡秘书在走廊上撬门的？' },
    { a: 'f_jiang_2120', b: 'c_jiang_badge', who: 'jiang', add: 1.5, by: ['he', 'yang'], say: '你在 1203 门口捡的，就是这枚被踩过的徽章吧？它怎么会掉在 1203 门口？' }
  ],
  links: [
    { a: 'c_body', b: 'c_order', reveal: ['d_weapon'] },
    { a: 'c_room', b: 'c_order', reveal: ['d_missing'] },
    { a: 'd_weapon', b: 'c_room', reveal: ['d_missing'] },
    { a: 'd_missing', b: 'c_jiang_cart', reveal: ['d_cart'], by: ['yang', 'he', 'hu'] },
    { a: 'c_order', b: 'c_jiang_cart', reveal: ['d_cart'], by: ['he', 'bai'] },
    { a: 'c_jiang_shirt', b: 'c_jiang_gun', reveal: ['d_fake'], by: ['yang', 'bai'] },
    { a: 'c_room', b: 'c_bai_poison', reveal: ['d_poison'] },
    { a: 'f_bai_poison', b: 'c_body', reveal: ['d_poison'] },
    { a: 'f_hu_stab', b: 'f_hu_cafe', reveal: ['d_window'] },
    { a: 'f_hu_stab', b: 'f_bai_cafe', reveal: ['d_window'] },
    { a: 'f_he_cafe', b: 'd_window', reveal: ['d_he_late'] },
    { a: 'f_he_cafe', b: 'f_hu_stab', reveal: ['d_he_late'] },
    { a: 'f_hu_stab', b: 'c_body', reveal: ['d_hu_after'] },
    { a: 'f_yang_2128', b: 'c_yang_key', reveal: ['d_yang_late'] },
    { a: 'c_bai_note', b: 'c_hu_note', brk: { bai: ['where', 'victim'] } },
    { a: 'c_yang_hanky', b: 'c_bai_note', brk: { yang: ['victim'] } },
    { a: 'd_cart', b: 'f_he_door', reveal: ['d_jiang'], say: false },
    { a: 'd_cart', b: 'c_tissue', reveal: ['d_jiang'], say: false },
    { a: 'd_fake', b: 'd_missing', reveal: ['d_jiang'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['yang', 'hu'], say: '刀口薄、不锋利，是饭店的水果刀。那晚好几个房间都叫了果盘。' },
    { id: 'o2', who: ['hu', 'he'], say: '1203 也叫过果盘，可客厅桌上只剩一杯红酒。那份果盘去哪了？' },
    { id: 'o3', who: ['bai', 'yang'], say: '1203 的第二把钥匙不见了。谁拿着它，谁就能随便进出。' },
    { id: 'o4', who: ['he', 'bai'], say: '红酒里有毒，可酒一口没动。他是被刀捅死的。' },
    { id: 'p1', r: 2, when: P => P.has('c_jiang_cart') && P.any('d_missing', 'c_order') && !P.has('d_cart'), who: ['he', 'yang', 'hu'], say: '保洁车上有一份没动过的果盘和水果刀——1203 不见的那份，会不会就在这儿？', reveal: ['d_cart'] },
    { id: 'p2', r: 2, when: P => P.has('d_cart') && P.any('f_he_door', 'c_tissue', 'd_fake') && !P.has('d_jiang'), who: ['he', 'yang', 'bai'], say: '冒充保洁、9:20 在 1203 门口、车上有 1203 的水果刀——杀海北的，是江钟。', reveal: ['d_jiang'] },
    { id: 'p3', r: 2, when: P => P.has('c_hu_tools') && !P.brk('hu', 'where'), who: ['bai', 'he'], show: { to: 'hu', id: 'c_hu_tools' } },
    { id: 'p4', r: 2, when: P => P.has('c_he_tools') && !P.brk('he', 'where'), who: ['yang', 'hu'], show: { to: 'he', id: 'c_he_tools' } }
  ],
  rebut: [
    { cut: 'd_cart', say: '保洁车也不是我一个人在用，那一晚上收的果盘多了，凭什么说是 1203 的？', counter: '那晚十二楼叫果盘的只有三间：1202、1204 的还在房里，只有 1203 的不见了。车上那份就是它。', counterWhen: P => P.has('c_order') },
    { cut: 'd_fake', say: '我是新来的，名单还没更新。枪是防身的，这世道谁不带一把？', counter: '新来的保洁穿得起这种衬衫？本子上还记着“海北 / 1203 / 每月初四”——你是冲着他来的。', counterWhen: P => P.has('c_jiang_gun') }
  ],
  frame: { say: '有件事我本不想说。9:15 左右我看见胡秘书从楼梯跑上来，撬开 1203 的门进去，出来的时候袖子上全是血。', reveal: ['f_jiang_frame'], push: { hu: 2 } },
  questions: [
    { q: '凶器是什么？后来在哪里？', opts: ['1203 那份果盘的水果刀，在江钟的保洁车上', '1202 胡归房里的水果刀', '杨沧海的手枪', '何小弟的砍刀'], a: 0 },
    { q: '红酒里的毒是谁下的？', opts: ['白晓梅', '杨沧海', '胡归', '江钟'], a: 0 },
    { q: '死者胸口那几刀里，后来补上去的是谁捅的？', opts: ['胡归', '杨沧海', '何小弟', '白晓梅'], a: 0 },
    { q: '白晓梅为什么九点约胡归去咖啡厅？', opts: ['杨沧海让她把胡归引开', '她想向胡归告密', '是胡归约的她', '只是巧合'], a: 0 },
    { q: '江钟的真实身份是什么？', opts: ['江氏集团少爷、爱国青年组织骨干', '饭店的保洁员', '日本特务', '杀手老 K'], a: 0 },
    { q: '9:20 在 1203 门口说话的两个人是谁？', opts: ['何小弟和江钟', '胡归和杨沧海', '白晓梅和酒保', '何小弟和胡归'], a: 0 }
  ],
  sideText: { bai: '隐瞒你和杨沧海的关系', yang: '隐瞒三人合谋，以及你和白晓梅的关系', hu: '隐瞒你是海北的私生子', he: '别被投出去' },
  sides: {
    bai: G => !G.pub.includes('f_bai_yang'),
    yang: G => !G.pub.includes('f_bai_yang') && !G.pub.includes('f_yang_plan'),
    hu: G => !G.pub.includes('f_hu_son'),
    he: G => G.verdict !== 'he'
  },
  timeline: [
    ['20:00', '—', '入住 1204，叫了果盘', '入住 1202，叫了果盘', '咖啡厅上班', '偷了保洁服，推车上十二楼', '在套间卧室睡觉'],
    ['21:00', '给海北叫了下毒的红酒和果盘，约胡归去咖啡厅', '在房里等机会，走廊人来人往没法开枪', '和二姨太在咖啡厅', '看见那对男女进了咖啡厅', '看见两人下楼', '—'],
    ['21:05', '咖啡厅', '1204', '咖啡厅', '咖啡厅', '敲门进 1203“打扫”，听见 1204 有动静，收起枪', '让他打扫客厅，自己回卧室'],
    ['21:08', '咖啡厅', '1204', '咖啡厅', '做咖啡', '端起果盘、藏起水果刀，敲卧室门，开门时一刀刺进心口', '遇害'],
    ['21:10', '咖啡厅', '1204', '咖啡厅', '做咖啡', '用纸巾擦净刀，推车离开，纸巾扔进电梯旁垃圾桶；发现徽章丢了', '—'],
    ['21:15', '他突然起身离开，追不上，等电梯', '1204', '起疑，跑楼梯上楼', '—', '下楼换衣服', '—'],
    ['21:17', '等电梯', '1204', '撬开 1203，人已死，又捅了几刀', '—', '—', '—'],
    ['21:18', '等电梯', '1204', '回房洗刀（9:20）', '端咖啡进电梯', '推车回十二楼找徽章', '—'],
    ['21:20', '—', '开门看见 1203 门口两个服务员，退回', '1202', '用万能钥匙进门，人已死；出门撞上江钟', '在 1203 门口捡起徽章；被 1210 客人拦下打扫', '—'],
    ['21:25', '回到 1203，看见尸体，跑了', '1204', '1202', '离开', '1210 打扫', '—'],
    ['21:28', '一楼喝酒', '拿着水果刀和钥匙进 1203，人已死，回房', '1202', '地下室宿舍', '1210 打扫', '—'],
    ['21:50', '装醉让酒保扶回房，尖叫', '1204', '1202', '地下室宿舍', '1210 打扫', '尸体被发现']
  ],
  endings: {
    jiang: { title: '和平', text: '江钟被带走时，裤兜里那枚踩脏了的徽章被搜了出来。他没有辩解，只说：“海北用我家的运输线给日本人运军火。”\n\n那一夜，十二楼有五把刀、两把枪、一杯毒酒。最后杀死海北的，是他自己房里那份果盘上的水果刀。\n\n和平饭店的大门依旧金碧辉煌。门外，战火还在烧。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n第二天，一个保洁员从和平饭店的名单上消失了——其实他本来就不在名单上。\n\n几个月后，一列运往关东军的军火列车在半路被炸。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n海氏商会很快换了新会长。和平饭店 1203 号房被重新粉刷，挂上了“暂停使用”的牌子。' }
  },
  epilogues: [
    { role: 'bai', text: G => G.pub.includes('f_bai_yang') ? '白晓梅：投毒未遂、与人合谋，她和杨沧海的事传遍了全城。' : '白晓梅：她守了三个月的孝，然后跟着杨沧海离开了东北。' },
    { role: 'hu', text: G => G.pub.includes('f_hu_son') ? '胡归：私生子的身世传开后，海家的人把他赶了出去。他回了长白山脚下，给母亲上了坟。' : '胡归：那把长命锁，他一直贴身带着。' },
    { role: 'he', text: G => G.pub.includes('f_he_cave') ? '何小弟：他把那条写着“海”字的血布条烧在了长白山脚下。五个哥哥，可以闭眼了。' : '何小弟：他辞了咖啡厅的活，再没人见过他。' },
    { role: 'yang', text: G => G.pub.includes('f_yang_plan') ? '杨沧海：古董生意做不下去了。听说他去了上海。' : '杨沧海：那批长白山的古董，最后到了他手里。' }
  ],
  secrets: [
    { words: ['私生子', '生父', '亲爹', '父亲'], ok: ['c_hu_lock', 'f_hu_son'] },
    { words: ['相好', '情人', '我们好了', '我和晓梅', '我和杨'], ok: ['c_yang_hanky', 'c_bai_note', 'f_bai_yang'] },
    { words: ['盗墓', '长白山', '五个哥哥'], ok: ['c_he_photo', 'c_he_tools', 'f_he_cave'] },
    { words: ['爱国青年', '徽章', '军火'], ok: ['c_jiang_badge', 'c_jiang_gun'] },
    { words: ['补了几刀', '又捅', '撬开'], ok: ['f_hu_stab', 'c_hu_tools'] },
    { words: ['引开胡归', '把胡归引开', '引开他'], ok: ['c_bai_note', 'f_bai_yang'] },
    { words: ['万能钥匙'], ok: ['c_he_tools', 'f_he_door'] }
  ]
});
