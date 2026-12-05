/* 《和平饭店》：原文 text/hp_*.txt（hp_truth 里一处“胡归拦下了江钟”是原文笔误，已按人物剧本改成何小弟）。简写格式。
   1935 年十月初四夜，海氏商会会长海北死在和平饭店 1203 号房。
   游戏版改编（复盘见 text/hp_game.txt）：
   - 杨沧海 9:05 听见有人敲 1203、说“打扫房间”（f_yang_2105）：原作杨一直在 1204 等走廊安静，江钟敲门时也“听到 1204 有动静”，属合理补写，用来把江钟放进 9:00–9:17 的 1203。
   - 白晓梅九点出门前海北在里屋应了她一声（f_bai_2100）：原作“和海北说你出去逛逛”，用来定时间窗的下限。
   - 法医结论（c_body：致命一刀 + 几刀死后伤）、一楼酒保的话（c_bai_bar）、江钟衬衫领口的“江”字、小本子上的“江家旧运输线”、1204 的果盘单列（c_yang_fruit）：原作人物剧本里写明、真相里没有落成线索的细节。
   - 江钟的嫁祸改成他 9:20 在十二楼确实可能听到的事（1202 里冲水），不再说他不可能看见的“撬门”。 */
SC_ORDER.push('heping');
defineScript({
  id: 'heping', title: '和平饭店', sub: '1935 · 1203 号房', minutes: '45–60 分钟',
  blurb: '1935 年，沦陷的东北。和平饭店里依旧纸醉金迷。十月初四夜里，海氏商会会长海北死在他长年包下的 1203 号房，胸口连中数刀，凶器不见了。那一晚，至少三个人揣着刀、枪或毒药，想要他的命。只有凶手会说谎。',
  victim: '海北', victimId: 'hai', victimAlias: ['海会长', '老爷'], killer: 'jiang', suspects: ['bai', 'yang', 'hu', 'he', 'jiang'],
  bg: 'hp_bg', truth: 'hp_truth', truthGame: 'hp_game', crimeWord: '刺死海北的人',
  whereQ: '十月初四晚上九点以后，你在哪？进过 1203 吗？', sawQ: '那天晚上你在十二楼看到或听到了什么？', victimQ: '你和海北是什么关系？',
  detTitle: '警察厅探长', detBook: '你是警察厅的探长。\n\n十月初四晚上 9:50，和平饭店 1203 号房传出女人的尖叫——海氏商会会长海北仰面倒在套间卧室的血泊里，胸口连中数刀，凶器不在现场。发现他的是二姨太白晓梅和扶她回房的酒保。\n\n十二楼：1202 住着海北的秘书胡归，1203 是海北的套间（外间客厅、里间卧室），1204 住着古董商杨沧海。\n\n这一夜，五个人和这间房都有牵扯。只有凶手会说谎——其他人也许揣着刀、藏着毒，会隐瞒，但不会编造。',
  roles: {
    bai: { name: '白晓梅', seal: '白', sex: 'f', protects: ['yang'], title: '海北的二姨太', color: '#8a4a6a', book: 'hp_bai', alias: ['二姨太', '姨太', '海太太'],
      intro: '我是海北的二姨太白晓梅。人是我发现的……我到现在手还在抖。',
      introStrong: '老爷没了，我一个女人家还能图什么？各位可别冤枉好人。',
      introMislead: '我就说一句：那天晚上九点一刻，胡秘书突然从咖啡厅起身跑上楼了。',
      voice: '歌女出身的姨太太，说话软糯带嗲，眼波流转，心虚时会拿手帕掩嘴', dodge: ['哎呀，女人家的事，您就别问了。', '这个……我不想再提了。'] },
    yang: { name: '杨沧海', seal: '杨', protects: ['bai'], title: '古董商人，住 1204', color: '#6b4a2f', book: 'hp_yang', alias: ['古董商', '杨老板'],
      intro: '鄙人杨沧海，做古董生意的，和海会长有些买卖往来。那天晚上我住隔壁 1204。',
      introStrong: '鄙人做了半辈子生意，什么场面没见过。谁想拿我顶罪，先拿出证据来。',
      introMislead: '那晚十二楼走廊上穿饭店衣服的人进进出出，诸位不妨先问问他们。',
      voice: '老江湖古董商，说话慢条斯理、滴水不漏，偶尔露出一股狠劲', dodge: ['生意上的事，恕我不便多说。', '这个问题，我不便回答。'] },
    hu: { name: '胡归', seal: '胡', title: '海北的秘书，住 1202', color: '#4a5d7a', book: 'hp_hu', alias: ['秘书', '胡秘书'],
      intro: '我是会长的秘书胡归，跟着他来饭店谈生意。',
      introStrong: '我跟了会长四年，他的账、他的人，我比谁都清楚。谁也别想糊弄我。',
      introMislead: '那晚是二姨太约我九点去咖啡厅的。她说话前言不搭后语，像是在拖住我。',
      voice: '年轻干练的秘书，说话斯文有礼，提到海北时语气里压着一股冷意', dodge: ['这是会长的私事，我不便多说。', '我只是个秘书。'] },
    he: { name: '何小弟', seal: '何', title: '和平饭店咖啡厅的服务生', color: '#2f5f4f', book: 'hp_he', alias: ['服务生', '小何', '何服务生'],
      intro: '我是楼下咖啡厅的服务生，姓何。各位有话就问吧。',
      introStrong: '我是下人，可我不傻。谁想把脏水往我身上泼，我不会认。',
      introMislead: '咖啡厅在一楼。十二楼的事，各位该多问问住在十二楼的人。',
      voice: '三十出头、显老的服务生，赔着笑、说话谨慎，提到海北的过去时压不住火', dodge: ['我就是个端咖啡的。', '客人的事，我们做下人的不敢打听。'] },
    jiang: { name: '江钟', seal: '江', title: '和平饭店的保洁员', color: '#a04848', book: 'hp_jiang', alias: ['保洁', '保洁员'],
      intro: '我是饭店的保洁，那天晚上在十二楼收拾客房。听见尖叫的时候，我在 1210 打扫。',
      introStrong: '我就是个打扫的，可也不是谁都能随便冤枉的。',
      introMislead: '我就提醒一句：那晚胡秘书是从楼梯跑上来的，急得很。',
      voice: '自称保洁的年轻人，说话客气但不卑不亢，谈吐不像下人，被逼问时很镇定', dodge: ['我就是个打扫卫生的。', '客人的事，我不清楚。'] }
  },
  idle: {
    bai: ['这饭店的酒，倒是一点没变。'], yang: ['走廊上那么多人，偏偏谁都说没看清。'], hu: ['会长待人一向谨慎……这次怎么会让人进了门？'],
    he: ['咖啡要凉了。'], jiang: ['十二楼的地毯，今晚算是白扫了。']
  },
  planCaption: '和平饭店十二楼 · 十月初四夜',
  plan: { walls: [[.03, .44, .97, .44], [.03, .58, .97, .58], [.38, .08, .38, .2], [.38, .3, .38, .44]],
    rects: [[.03, .08, .18, .36, '1202 胡归'], [.23, .08, .3, .36, '1203 海北'], [.55, .08, .2, .36, '1204 杨沧海'], [.77, .08, .2, .36, '1210'], [.8, .62, .17, .12, '电梯'], [.6, .62, .17, .12, '楼梯'], [.03, .78, .42, .18, '一楼咖啡厅'], [.5, .78, .28, .18, '地下室宿舍']],
    labels: [[.3, .42, '客厅', 10], [.46, .42, '卧室', 10], [.42, .51, '十 二 楼 走 廊', 14]] },
  spots: { c_room: [.3, .32], c_keys: [.3, .16], c_body: [.46, .26], c_order: [.18, .51], c_found: [.66, .51] },
  planAreas: [
    [.8, .62, .97, .74, null, '电梯旁有个垃圾桶……第二轮可以深入调查。'],
    [.6, .62, .77, .74, null, '楼梯：电梯慢的时候，有人会走楼梯上下。'],
    [.77, .08, .97, .44, null, '1210：江钟说他那晚一直在这里打扫。'],
    [.03, .08, .21, .44, null, '1202 胡归的房间：第二轮可以搜他的东西。'],
    [.55, .08, .75, .44, null, '1204 杨沧海的房间：第二轮可以搜他的东西。'],
    [.03, .78, .45, .96, null, '一楼咖啡厅：坐电梯上十二楼要等好一会儿。'],
    [.5, .78, .78, .96, null, '地下室员工宿舍：尸体被发现时，何小弟在这里。']
  ],
  clues: {
    c_body: { r: 1, title: '卧室里的尸体', text: '海北倒在卧室门内的血泊里，胸口连中数刀，现场没有凶器。法医：致命的是心口一刀，周围大量出血；另有几刀几乎不出血，是人死后才捅的。刀口薄、刀刃不锋利，最可能是饭店专用的水果刀。' },
    c_room: { r: 1, title: '套间客厅', text: '1203 是套间，死者死在里间卧室，卧室床铺凌乱，有人睡过。外间客厅明显被人收拾过，烟灰缸是空的，桌上只有一杯没喝过的红酒——检测出毒药。' },
    c_order: { r: 1, title: '客房送餐记录', text: '客房部记录：1203 的白小姐（海会长的二姨太）叫过一杯红酒和一份果盘；1202 的胡先生、1204 的杨先生也各叫过一份果盘到自己房间。每份果盘都配一把饭店专用水果刀。' },
    c_keys: { r: 1, title: '1203 的两把钥匙', text: '十二楼每个房间配两把钥匙。1203 的一把在白晓梅身上；海北随身带的那把不见了。' },
    c_found: { r: 1, title: '9:50 各人在哪', text: '尸体被发现时：胡归在自己的 1202 号房；江钟在同层 1210 号房打扫；杨沧海在自己的 1204 号房；何小弟在地下室的员工宿舍。' },

    c_tissue: { r: 2, scene: true, title: '电梯旁的垃圾桶', text: '十二楼电梯旁边的垃圾桶里，有一团擦过血的纸巾，血已经发暗，像是擦过刀刃。' },
    c_jiang_cart: { r: 2, scene: true, title: '十二楼的保洁车', text: '江钟推着的那辆保洁车上放着收回来的餐盘、酒杯，一份一口没动的果盘和配套的水果刀，还有换下来的床单。', sus: { jiang: .5 } },
    c_bai_poison: { r: 2, owner: 'bai', title: '空毒药包', text: '白晓梅的衣服口袋里有一个空的毒药包装。', sus: { bai: 1.5 } },
    c_bai_note: { r: 2, owner: 'bai', title: '外套里的纸条', text: '白晓梅的外套口袋里有张纸条：“十月初四动手，为防止胡归对我二人不利，务必在九点左右将他引开。”', sus: { bai: 1, yang: .5 } },
    c_bai_bar: { r: 2, owner: 'bai', title: '一楼酒保的话', text: '一楼酒吧的酒保：二姨太九点半左右才下来，要了两杯酒，说话清清楚楚，一点不像醉了；9:50 却非要我扶她上楼。', sus: { bai: .5 } },
    c_jiang_gun: { r: 2, owner: 'jiang', title: '保洁员的枪和小本子', text: '江钟身上带着一把枪。随身小本子里记着：海北 / 军火 / 江家旧运输线 / 和平饭店 1203 / 每月初四；还夹着一张纸条：“杀手老 K，××路××号”，被划掉了。', sus: { jiang: .5 } },
    c_jiang_shirt: { r: 2, owner: 'jiang', title: '保洁服底下的衬衫', text: '江钟的保洁服里穿着高级衬衫，领口内侧绣着一个“江”字，是江氏洋行的订制标。饭店的保洁员名单上，没有江钟这个名字。', sus: { jiang: .5 } },
    c_jiang_badge: { r: 2, owner: 'jiang', title: '裤兜里的徽章', text: '江钟裤兜里有一枚爱国青年组织的标志物，上面有最近被踩过的鞋印。', sus: { jiang: .25 } },
    c_hu_lock: { r: 2, owner: 'hu', title: '长命锁和旧信', text: '胡归有一把长命锁，背面刻着“海”。行李箱里有几封 1917 到 1930 年海管家写给胡小姐的信，还有一张旧药方：“心病还需心药，相思之病，要么儿郎归，要么儿郎亡。”', sus: { hu: 1 } },
    c_hu_note: { r: 2, owner: 'hu', title: '“梅”的纸条', text: '胡归身上有张纸条：“晚九点在楼下咖啡厅有事相商。梅”', sus: { bai: .5 } },
    c_hu_tools: { r: 2, owner: 'hu', title: '撬锁工具', text: '胡归那里有一套撬锁工具。', sus: { hu: 1.5 } },
    c_hu_fruit: { r: 2, owner: 'hu', title: '1202 的果盘', text: '1202 客厅桌上有一份果盘和配套的水果刀。刀很干净，刀柄缝里却还有一点没冲掉的血。', sus: { hu: .5 } },
    c_yang_hanky: { r: 2, owner: 'yang', title: '梅花手绢', text: '杨沧海身上有一条绣着梅花的女式手绢。', sus: { yang: .5, bai: .5 } },
    c_yang_gun: { r: 2, owner: 'yang', title: '杨沧海的枪', text: '杨沧海身上有一把手枪。他手上有很厚的老茧，像是常年舞刀弄枪的人。', sus: { yang: 1.5 } },
    c_yang_key: { r: 2, owner: 'yang', title: '杨沧海身上的 1203 钥匙', text: '杨沧海身上有一把 1203 房间的钥匙。', sus: { yang: 1.5 } },
    c_yang_fruit: { r: 2, owner: 'yang', title: '1204 的果盘', text: '1204 桌上有一份果盘，配套的水果刀放在一边，刀刃干干净净，没沾过血。', sus: { yang: -.5 } },
    c_he_tools: { r: 2, owner: 'he', title: '奇怪的工具', text: '何小弟房里有绳索、糯米、冷烟火、洛阳铲、风水书，还有一把砍刀。另有一张和平饭店的万能钥匙。', sus: { he: 1.5 } },
    c_he_photo: { r: 2, owner: 'he', title: '长白山合影', text: '一张 1917 年的报纸：“长白山古墓出土文物拍卖会”。还有一张旧合影：年轻的海北和几个年轻男子在长白山脚下，其中一个是少年时的何小弟，其余好几个后来都成了失踪人口，已确定死亡。', sus: { he: 1 } },
    c_he_book: { r: 2, owner: 'he', title: '血布条和写满“海”的本子', text: '一条带血的布条，上面用血写着“海”字。小本子里写满了“海”，都打了叉，“海北”两个字旁边打了一串问号；还记着近几个月杨沧海和海北的部分行程。', sus: { he: 1 } }
  },
  facts: {
    f_bai_ev: { who: 'bai', title: '白晓梅：九点出去了一趟', text: '白晓梅：九点我出去了一趟，后来在一楼喝了两杯，9:50 请酒保扶我回房，一进卧室就看见老爷倒在地上' },
    f_bai_2100: { who: 'bai', t: '21:00', title: '白晓梅：九点出门时海北还应了声', text: '白晓梅：九点我出门前跟老爷说出去逛逛，他在里屋还应了我一声' },
    f_bai_cafe: { who: 'bai', t: '21:15', title: '白晓梅：9:15 胡归跑楼梯上楼', text: '白晓梅：九点我约胡归在楼下咖啡厅聊天；9:15 他突然起身跑楼梯上楼，我穿高跟鞋追不动，只好等电梯' },
    f_bai_hu: { who: 'bai', t: '21:15', title: '白晓梅：九点到九点一刻和胡归在一起', text: '白晓梅：九点到九点一刻，胡秘书一直和我在楼下咖啡厅' },
    f_bai_2125: { who: 'bai', t: '21:25', title: '白晓梅：9:25 回房人已经死了', text: '白晓梅：9:25 我回到 1203，客厅整整齐齐，果盘不见了，只有那杯红酒原封不动；推开卧室，他已经倒在血泊里，我吓得跑了' },
    f_bai_poison: { who: 'bai', title: '白晓梅：红酒里的毒是我下的', text: '白晓梅：那杯红酒里我下了毒。可他好几个月都不碰我经手的东西了', sus: { bai: .5 } },
    f_bai_yang: { who: 'bai', title: '白晓梅：我和杨沧海好了', text: '白晓梅：我和杨沧海好了。他让我十月初四九点把胡归引开，他好动手；我还偷了老爷的房间钥匙给他' },
    f_yang_ev: { who: 'yang', title: '杨沧海：那晚大部分时间在 1204', text: '杨沧海：那晚我大部分时间在 1204，别的不愿多说' },
    f_yang_2105: { who: 'yang', t: '21:05', title: '杨沧海：九点过几分有人敲 1203 说打扫', text: '杨沧海：九点过几分（9:05 前后），我听见有人敲隔壁 1203 的门，说“打扫房间”，门开了又关上' },
    f_yang_2120: { who: 'yang', t: '21:20', title: '杨沧海：9:20 看见 1203 门口两个服务员', text: '杨沧海：9:20 走廊上安静了些，我推门出去，看见 1203 门开着，门口两个穿饭店衣服的在说话，我又退回了房间' },
    f_yang_2128: { who: 'yang', t: '21:28', title: '杨沧海：9:28 进 1203 人已死', text: '杨沧海：9:28 我拿着水果刀和钥匙进了 1203，推开卧室，海北已经倒在血泊里；我关好门回了自己房间，那把刀一滴血没沾，放回了桌上' },
    f_yang_plan: { who: 'yang', title: '杨沧海：我本想先下手', text: '杨沧海：有风声说海北要联合日本人在交易时除掉我，我决定先下手。我带了枪，可走廊上人来人往，一直没法开枪', sus: { yang: .5 } },
    f_yang_bai: { who: 'yang', title: '杨沧海：手绢是晓梅的', text: '杨沧海：那条梅花手绢是晓梅的。我和她好了两年' },
    f_hu_ev: { who: 'hu', t: '21:15', title: '胡归：9:15 先离开了咖啡厅', text: '胡归：九点二姨太约我去咖啡厅，9:15 我先走了。之后的事，我不想多说' },
    f_hu_cafe: { who: 'hu', t: '21:15', title: '胡归：九点到九点一刻和二姨太在咖啡厅', text: '胡归：九点到九点一刻我和二姨太在楼下咖啡厅，她神色慌张、前言不搭后语' },
    f_hu_stab: { who: 'hu', t: '21:17', title: '胡归：撬门进去时人已死，又捅了几刀', text: '胡归：我怀疑他们要对付我，跑楼梯上了十二楼，9:17 拿撬锁工具开了 1203——他已经死在卧室里了。我掏出自己的水果刀又捅了几下，9:20 回房把刀上的血冲干净', sus: { hu: .5 } },
    f_hu_room: { who: 'hu', t: '21:17', title: '胡归：9:17 客厅已经收拾干净', text: '胡归：我 9:17 撬开门的时候，客厅已经收拾得干干净净，果盘没了，桌上只有一杯红酒' },
    f_hu_son: { who: 'hu', title: '胡归：海北是我的生父', text: '胡归：海北是我的生父。他抛下了我娘，我娘到死都在等他' },
    f_hu_pact: { who: 'hu', title: '胡归：三人同盟，风声是我放的', text: '胡归：六月杨老板找过我，我们和二姨太三个说好，谁得手，另外两个给他作证。那个“海北要除掉杨老板”的风声，是我放出去逼他动手的' },
    f_he_ev: { who: 'he', title: '何小弟：九点该下班了', text: '何小弟：我九点该下班了。之后去了哪，我不想说' },
    f_he_cafe: { who: 'he', t: '21:18', title: '何小弟：9:18 坐电梯上十二楼', text: '何小弟：九点我看见海北带来的那对男女进了咖啡厅，就去做了一杯咖啡当幌子，坐电梯上十二楼——电梯里的表是 9:18' },
    f_he_door: { who: 'he', t: '21:20', title: '何小弟：9:20 开门人已死，门口撞上保洁', text: '何小弟：9:20 我用万能钥匙进了 1203，他已经死了；我跑出门，正撞上一个保洁在门口弯腰捡东西，我说屋里不方便别进去；这时 1204 的门开了，一个男人看了一眼又关上' },
    f_he_cave: { who: 'he', title: '何小弟：长白山的仇', text: '何小弟：1916 年一个姓海的老板雇我们兄弟去长白山盗墓，后来五个哥哥都死在里面，只有我逃出来。那个海老板就是海北' },
    f_jiang_lie: { who: 'jiang', t: '21:00', title: '江钟：九点以后一直在 1210', text: '江钟：九点以后我一直在 1210 打扫，客人拦着我收拾了一晚上，直到听见尖叫' },
    f_jiang_2120: { who: 'jiang', t: '21:20', title: '江钟：9:20 路过 1203 门口，没进去', text: '江钟：9:20 我推车路过 1203 门口，弯腰捡个东西，一个咖啡厅服务生从里面慌慌张张出来，说里面不方便；我就去 1210 打扫了。我没进过 1203' },
    f_jiang_crack: { who: 'jiang', t: '21:05', title: '江钟：九点过后进 1203 收拾过客厅', text: '江钟：九点过后（9:05 前后）我是敲过 1203 的门说打扫，他让我收拾了客厅，我把果盘端走就出来了，那时候他好好的' },
    f_jiang_frame: { who: 'jiang', t: '21:20', title: '江钟：9:20 听见 1202 里冲水', text: '江钟：九点二十前后我推车经过 1202 门口，听见里面哗哗地冲水，冲了好一阵' },
    d_weapon: { who: 'deduce', title: '凶器是饭店的水果刀', text: '推论：凶器是饭店专用的水果刀——那晚 1202、1203、1204 各叫过一份果盘，每份配一把' },
    d_missing: { who: 'deduce', title: '1203 的果盘和刀不见了', text: '推论：1203 叫过果盘，现场却只剩红酒——那份果盘和水果刀被人拿走了，凶器多半就是那把刀' },
    d_plates: { who: 'deduce', title: '少的只有 1203 那份', text: '推论：1202、1204 的果盘和水果刀都还在各自房里，不见的只有 1203 那份' },
    d_clean: { who: 'deduce', title: '九点过后有“保洁”进过 1203', text: '推论：九点过后有人以打扫为名进了 1203，把客厅收拾干净、端走了果盘——海北是自己开门让他进去的' },
    d_cart: { who: 'deduce', title: '保洁车上的刀就是 1203 那把', text: '推论：江钟保洁车上那份没动过的果盘和水果刀，就是 1203 不见了的那一份——凶器在他车上', sus: { jiang: 1.5 } },
    d_fake: { who: 'deduce', title: '江钟是冒充的保洁', text: '推论：保洁员名单上没有江钟，他贴身的东西也不是一个保洁该有的——他是冒充保洁混进来的', sus: { jiang: .75 } },
    d_badge: { who: 'deduce', title: '江钟回来捡自己掉的徽章', text: '推论：江钟 9:20 在 1203 门口弯腰捡的，就是他那枚被踩过的徽章——他是回来找自己掉在那儿的东西，之前到过 1203', sus: { jiang: .5 } },
    d_poison: { who: 'deduce', title: '毒是白晓梅下的，但酒没动', text: '推论：红酒里的毒是白晓梅下的，可酒原封未动，海北死于刀伤，不是毒', sus: { bai: -1 } },
    d_window: { who: 'deduce', title: '海北死在 9:00–9:20 之间', text: '推论：海北是在九点以后、九点二十之前被杀的——九点他还活着，九点二十以前人已经死了；那段时间白晓梅和胡归在楼下咖啡厅', sus: { bai: -1, hu: -.5 } },
    d_he_late: { who: 'deduce', title: '何小弟来晚了', text: '推论：何小弟 9:18 才进电梯，9:20 开门时人已经死了——他来晚了', sus: { he: -2 } },
    d_hu_after: { who: 'deduce', title: '死后那几刀是胡归补的', text: '推论：胸口那几刀里，几乎不出血的那几刀是胡归 9:17 补的——那时人已经死了', sus: { hu: -1.5 } },
    d_yang_late: { who: 'deduce', title: '杨沧海晚了一步', text: '推论：杨沧海 9:28 才进 1203，那时海北早就死了——他晚了一步', sus: { yang: -1.5 } },
    d_jiang: { who: 'deduce', title: '杀死海北的是江钟', text: '推论：冒充保洁、九点过后以打扫为名进了 1203、端走的果盘和水果刀就在他车上——杀死海北的是江钟', sus: { jiang: 3 } }
  },
  topics: [
    { id: 'fruit', q: '1203 那份果盘和水果刀，你见过吗？' },
    { id: 'weapon', q: '那天晚上你身上带着什么家伙？刀、枪，还是毒？' }
  ],
  topicScope: { fruit: '1203 那份果盘和配套的水果刀：见没见过、谁拿走了、现在在哪', weapon: '他那晚身上带的刀、枪、毒药、撬锁工具、万能钥匙，以及打算拿来做什么' },
  topicWords: { fruit: /果盘|水果刀/, weapon: /刀|枪|毒|撬锁|家伙|凶器/ },
  about: {
    'bai:yang': '杨老板是老爷做生意的朋友，住隔壁。别的……您还是问他吧。',
    'hu:bai': '二姨太。那晚是她约我去的咖啡厅，别的我不便多说。',
    'hu:yang': '杨老板和会长有古董生意往来。别的我不便说。',
    'yang:hu': '海会长的秘书，年轻人，挺精明。',
    'he:yang': '杨老板常来饭店住，我们下人都认得。',
    'he:hu': '那位秘书？每月跟着会长来，咖啡厅里见过。',
    'he:bai': '会长带来的那位太太，每个月都来。',
    'jiang:bai': '二姨太？我只在走廊上碰见过。',
    'jiang:hu': '胡秘书？见过几回，客客气气的。',
    'jiang:yang': '1204 的客人，不怎么出门。',
    'jiang:he': '楼下咖啡厅的服务生，不熟。'
  },
  ans: {
    bai: {
      where: [
        { when: P => P.brk('bai', 'where'), kind: 'truth', say: '……好，我说。九点我出门前跟老爷说出去逛逛，他在里屋还应了我一声。我约胡秘书去楼下咖啡厅聊天，9:15 他突然起身，跑楼梯上楼了，我穿着高跟鞋追不动，只好等电梯。9:25 我回到 1203，客厅整整齐齐，果盘不见了，只有那杯红酒原封不动；推开卧室……他已经倒在血泊里了。我吓得跑了出去，后来喝了两杯，才让酒保扶我回来。', reveal: ['f_bai_2100', 'f_bai_cafe', 'f_bai_2125'] },
        { kind: 'evade', say: '九点我出去了一趟，后来在一楼喝了两杯。9:50 请酒保扶我回房，一进卧室就看见老爷……', reveal: ['f_bai_ev'] }
      ],
      saw: [{ when: P => P.brk('bai', 'where'), kind: 'truth', say: '9:25 我回去的时候，客厅干干净净，果盘不见了，只剩那杯红酒。', reveal: ['f_bai_2125'] },
        { kind: 'evade', say: '那晚的事我不想再回想了。' }],
      victim: [{ when: P => P.brk('bai', 'victim') || P.has('c_bai_note'), kind: 'truth', say: '……他为了跟日本人做生意，把我送去陪一个日本军官，说事成了就扶我做正房。后来呢？提都不提。我和杨老板好了。杨老板说十月初四一定要动手，让我九点前后把胡秘书引开，我还偷了老爷的钥匙给他。可我回去的时候，人已经死了。', reveal: ['f_bai_yang'] },
        { kind: 'evade', say: '我是他的二姨太。别的……您就别问了。' }],
      weapon: [{ when: P => P.has('c_bai_poison') || P.brk('bai', 'weapon'), kind: 'truth', say: '……那杯红酒里，我下了毒。可他好几个月都不碰我经手的东西了，酒原封不动地摆在桌上。他不是我毒死的。', reveal: ['f_bai_poison'] },
        { kind: 'evade', say: '这跟案子有什么关系？' }],
      fruit: [{ kind: 'truth', say: '果盘是我给老爷叫的，和红酒一起送来的。我九点出门的时候，它还在客厅桌上。' }],
      about_hu: [{ kind: 'truth', say: '九点到九点一刻，胡秘书一直和我在楼下咖啡厅。', reveal: ['f_bai_hu'] }]
    },
    yang: {
      where: [
        { when: P => P.brk('yang', 'where'), kind: 'truth', say: '……罢了。九点过几分，我听见有人敲隔壁 1203 的门，说“打扫房间”，门开了又关上。9:20 走廊上安静了些，我推门出去，看见 1203 的门开着，门口两个穿饭店衣服的在说话，我又退了回来。9:28 我拿着水果刀和钥匙进了 1203，推开卧室——海北已经倒在血泊里了。我关好门回了房间，那把刀一滴血没沾，放回了桌上。我晚了一步，人不是我杀的。', reveal: ['f_yang_2105', 'f_yang_2120', 'f_yang_2128'] },
        { kind: 'evade', say: '那晚我大部分时间在 1204。别的……等我想清楚再说。', reveal: ['f_yang_ev'] }
      ],
      saw: [{ when: P => P.brk('yang', 'where'), kind: 'truth', say: '九点过几分有人敲 1203 说打扫。9:20 1203 门口站着两个穿饭店衣服的，一个从屋里出来，一个在门口弯腰。我没敢多看。', reveal: ['f_yang_2105', 'f_yang_2120'] },
        { kind: 'evade', say: '走廊上一直有人来来往往，别的我不想多说。' }],
      victim: [{ when: P => P.has('c_yang_gun') || P.brk('yang', 'victim') || P.has('c_bai_note', 'c_yang_hanky'), kind: 'truth', say: '……有风声说他要联合日本人，在交易时除掉我。我决定先下手。枪我带了，可走廊上人来人往，一直没法开枪。', reveal: ['f_yang_plan'] },
        { kind: 'evade', say: '我们有些古董生意上的往来。' }],
      weapon: [{ when: P => P.brk('yang', 'where'), kind: 'truth', say: '我有枪，也拿了果盘里的水果刀过去。可我那把刀一滴血都没沾，现在还在我房里。' },
        { kind: 'evade', say: '这跟案子有什么关系？我不便多说。' }],
      fruit: [{ when: P => P.brk('yang', 'where'), kind: 'truth', say: '我自己那份的刀，我拿去过 1203，一滴血没沾，现在还在我房里。1203 那份，我没见着。' },
        { kind: 'evade', say: '我自己叫过一份果盘。1203 的事，你问别人吧。' }],
      about_bai: [{ when: P => P.brk('yang', 'about_bai') || P.has('c_yang_hanky'), kind: 'truth', say: '……那条手绢是晓梅的。我和她好了两年。我们的事，瞒不住了。', reveal: ['f_yang_bai'] },
        { kind: 'evade', say: '海太太？这个，你还是问她本人吧。' }]
    },
    hu: {
      where: [
        { when: P => P.brk('hu', 'where'), kind: 'truth', say: '……我承认。9:15 我看二姨太神色不对，以为她和杨沧海要对付我，就跑楼梯上了十二楼，拿撬锁工具开了 1203。可他已经死在卧室里了。我……我掏出自己的水果刀，又捅了他几下。9:20 我回房，把刀上的血冲干净了。', reveal: ['f_hu_stab'] },
        { kind: 'evade', say: '九点二姨太约我去咖啡厅，9:15 我先走了。之后的事，我不想多说。', reveal: ['f_hu_ev'] }
      ],
      saw: [{ when: P => P.brk('hu', 'where'), kind: 'truth', say: '我撬开门的时候，客厅已经收拾得干干净净，果盘没了，桌上只有一杯红酒。', reveal: ['f_hu_room'] },
        { kind: 'evade', say: '九点到九点一刻我和二姨太在楼下咖啡厅，她神色慌张，说话前言不搭后语。十二楼的事，我不想多说。', reveal: ['f_hu_cafe'] }],
      victim: [
        { when: P => (P.has('c_hu_lock') || P.brk('hu', 'victim')) && P.any('f_bai_yang', 'f_yang_bai', 'c_bai_note'), kind: 'truth', say: '……他是我的生父。当年他在长白山脚下骗了我娘，一走了之，我娘到死都在等他。既然二姨太和杨老板的事已经摆在这儿了，我也不瞒了：六月杨老板找过我，我们三个说好，谁得手，另外两个给他作证。那个“海北要除掉杨老板”的风声，是我放出去逼他动手的。', reveal: ['f_hu_son', 'f_hu_pact'] },
        { when: P => P.has('c_hu_lock') || P.brk('hu', 'victim'), kind: 'truth', say: '……他是我的生父。当年他在长白山脚下骗了我娘，一走了之。我娘到死都在等他。', reveal: ['f_hu_son'] },
        { kind: 'evade', say: '我是会长的秘书，跟他学做生意。别的是私事。' }],
      weapon: [{ when: P => P.brk('hu', 'where'), kind: 'truth', say: '我带了撬锁工具和自己果盘里的水果刀。刀是我捅的，可他那时候已经死了。' },
        { kind: 'evade', say: '这跟案子有什么关系？' }],
      fruit: [{ when: P => P.brk('hu', 'where'), kind: 'truth', say: '我撬门进去时，1203 的果盘已经没了。我用的是自己房里那把刀，洗干净放回去了。' },
        { kind: 'evade', say: '1203 的果盘……这事你别问我。' }]
    },
    he: {
      where: [
        { when: P => P.brk('he', 'where'), kind: 'truth', say: '……我说。九点我看见海北带来的那对男女进了咖啡厅，就知道他一个人在房里。我做了杯咖啡当幌子，坐电梯上十二楼，电梯里的表是 9:18。9:20 我敲门没人应，用万能钥匙开了门——他已经死了。我跑出来，正撞上一个保洁在门口弯腰捡东西，我让他别进去。那时候 1204 的门开了，一个男人看了一眼又关上了。', reveal: ['f_he_cafe', 'f_he_door'] },
        { kind: 'evade', say: '我九点该下班了。之后去了哪……我不想说。', reveal: ['f_he_ev'] }
      ],
      saw: [{ when: P => P.brk('he', 'where'), kind: 'truth', say: '9:20 我从 1203 出来，门口那个保洁正弯腰捡什么东西，看见我也吓了一跳。', reveal: ['f_he_door'] },
        { kind: 'evade', say: '十二楼的事……我不想多说。' }],
      victim: [{ when: P => P.any('c_he_photo', 'c_he_book') || P.brk('he', 'victim'), kind: 'truth', say: '……1916 年，一个姓海的老板雇我们兄弟进长白山盗墓。进去六个，出来一个。我找了他快二十年。那个海老板，就是海北。', reveal: ['f_he_cave'] },
        { kind: 'evade', say: '会长是贵客。我们下人，不敢多嘴。' }],
      weapon: [{ when: P => P.brk('he', 'where'), kind: 'truth', say: '我带了刀，也有万能钥匙。可我一刀都没捅，他已经死了。' },
        { kind: 'evade', say: '这跟案子有什么关系？' }],
      fruit: [{ when: P => P.brk('he', 'where'), kind: 'truth', say: '我进去的时候，客厅桌上只有一杯红酒，没看见果盘。' },
        { kind: 'evade', say: '果盘是客房部送的，不归咖啡厅管。' }]
    },
    jiang: {
      where: [
        { when: P => P.has('d_jiang'), kind: 'crack', say: '……海北用我家的运输线，给日本人运军火。你们查到这一步，我没什么可说的了。' },
        { when: P => P.has('d_clean', 'f_jiang_2120') && P.any('d_cart', 'c_jiang_cart'), kind: 'lie', say: '……好，九点过后我是敲过 1203 的门，说打扫。他让我收拾了客厅，我把果盘端走就出来了，那时候他好好的。9:20 我是回去找东西的，跟屋里的事没关系。', reveal: ['f_jiang_crack'] },
        { when: P => P.any('f_he_door', 'f_yang_2120'), kind: 'lie', say: '……9:20 我是推车路过 1203 门口，弯腰捡了个东西。一个咖啡厅的服务生从里面慌慌张张出来，说屋里不方便。我就去 1210 打扫了。我没进过 1203。', reveal: ['f_jiang_2120'] },
        { kind: 'lie', say: '九点以后我一直在 1210 打扫，那位客人拦着我收拾了一晚上，直到听见尖叫。', reveal: ['f_jiang_lie'] }
      ],
      saw: [{ when: P => P.has('d_jiang'), kind: 'crack', say: '我看见什么，已经不重要了。' },
        { when: P => P.has('f_jiang_2120'), kind: 'lie', say: '就看见那个服务生从屋里慌慌张张跑出来，别的没注意。' },
        { kind: 'lie', say: '我一直在 1210 打扫，没注意走廊。' }],
      victim: [{ when: P => P.has('d_fake'), kind: 'crack', say: '我是谁不重要。重要的是你们查清楚，他是什么人。' },
        { kind: 'lie', say: '海会长是饭店的贵客，我就是个打扫的，跟他说不上话。' }],
      weapon: [{ when: P => P.has('c_jiang_gun'), kind: 'crack', say: '……枪是防身的。这世道，谁不带一把。' },
        { kind: 'lie', say: '我就是个打扫卫生的，身上只有抹布。' }],
      fruit: [{ when: P => P.has('d_cart'), kind: 'lie', say: '保洁车也不是我一个人用，收上来的东西多了，我哪知道哪份是谁房里的。' },
        { kind: 'lie', say: '客房的东西我都按规矩收，没留意哪一份是 1203 的。' }]
    }
  },
  show: {
    bai: { c_bai_poison: { say: '……', brk: ['weapon'] }, c_bai_note: { say: '……这张纸条……', brk: ['victim', 'where'] }, c_hu_note: { say: '是我约的胡秘书。', brk: ['where'] }, f_hu_cafe: { say: '……是，是我约他去的咖啡厅。', brk: ['where'] },
      c_bai_bar: { say: '……我是装的。我不想让人知道我早就回去过。', brk: ['where'] }, c_yang_hanky: { say: '这……这手绢怎么在他那儿？', brk: ['victim'] } },
    yang: { c_yang_key: { say: '……', brk: ['where', 'weapon'] }, c_yang_gun: { say: '……枪是我的。', brk: ['victim'] }, f_he_door: { say: '……那个开门看了一眼的人，是我。', brk: ['where'] },
      c_yang_hanky: { say: '……这是晓梅的手绢。', brk: ['about_bai'] }, c_yang_fruit: { say: '那把刀我拿出去过，又原样拿回来了。', brk: ['where'] },
      c_keys: { say: '钥匙？……', brk: ['where'], when: P => P.has('c_yang_key') }, c_jiang_gun: { say: '老 K……这名号，很多年没人叫了。' } },
    hu: { c_hu_tools: { say: '……', brk: ['where', 'weapon'] }, c_hu_fruit: { when: P => P.has('c_body'), say: '……刀是我洗的。', brk: ['where'] }, c_hu_lock: { say: '……', brk: ['victim'] },
      c_hu_note: { say: '是二姨太约我的。九点，咖啡厅。' }, f_bai_cafe: { say: '……9:15 我是跑楼梯上去了。', brk: ['where'] }, d_hu_after: { say: '……你想问我为什么恨他。', brk: ['victim'] } },
    he: { c_he_tools: { say: '……', brk: ['where', 'weapon'] }, f_jiang_2120: { say: '……从 1203 出来的那个服务生，是我。', brk: ['where'] }, f_yang_2120: { say: '……从屋里出来的那个，是我。', brk: ['where'] },
      c_he_photo: { say: '……', brk: ['victim'] }, c_he_book: { say: '……', brk: ['victim'] } },
    jiang: {
      c_jiang_cart: { say: '保洁车也不是我一个人用，收上来的东西多了，我哪知道是谁房里的。' },
      c_jiang_gun: { say: '世道乱，带把枪防身而已。' },
      c_jiang_shirt: { say: '我是新来的，名单还没更新。衬衫是别人送的。' },
      c_jiang_badge: { say: '……捡的。走廊上捡的，不知道是谁的。' },
      c_tissue: { say: '垃圾桶谁都能扔东西。' },
      f_he_door: { say: '我说过了，我就在门口捡个东西，没进去。' },
      d_cart: { say: '那车上的果盘是从别的房间收的，你们怎么知道是 1203 的？' },
      d_fake: { say: '名单是饭店的事。我在这儿干活，你们都看见了。' }
    }
  },
  showTopic: { c_jiang_cart: 'fruit', d_cart: 'fruit', c_jiang_badge: 'victim', c_jiang_shirt: 'victim', c_jiang_gun: 'weapon', c_tissue: 'where' },
  deck: {
    jiang: {
      fruit: [{ kind: 'lie', vol: 1, tip: '原作锦囊', say: '保洁车也不是我一个人用啊，收上来的东西多了。' },
        { kind: 'truth', confess: 1, say: '……那把刀，是我从 1203 的果盘上拿的。' }]
    }
  },
  finals: {
    bai: [{ kind: 'truth', say: '我是恨他。可他不是我杀的。' }, { kind: 'evade', say: '该说的我都说了，各位自己判断吧。' }],
    yang: [{ kind: 'truth', say: '我是想要他的命，可我晚了一步。' }, { kind: 'evade', say: '该说的我都说了。' }],
    hu: [{ kind: 'truth', say: '我对他做了什么，我认。可他死的时候，我在楼下。' }, { kind: 'evade', say: '我没什么要补充的了。' }],
    he: [{ kind: 'truth', say: '我等了快二十年，可我去晚了。' }, { kind: 'evade', say: '我就是个端咖啡的，各位明察。' }],
    jiang: [{ kind: 'lie', say: '我就是个推车的。你们别被一件衬衫骗了。' }, { kind: 'lie', say: '九点二十，1202 里冲水冲了好一阵——你们都忘了吗？', push: { hu: 1 } }]
  },
  contra: [
    { a: 'f_jiang_lie', b: 'f_he_door', who: 'jiang', add: 2, by: ['he', 'yang'], say: '9:20 我从 1203 出来，撞上的那个保洁就是你。你不是说一直在 1210 吗？' },
    { a: 'f_jiang_lie', b: 'f_yang_2120', who: 'jiang', add: 1.5, by: ['yang', 'he'], say: '9:20 1203 门口站着两个穿饭店衣服的。你说你一直在 1210？' },
    { a: 'f_jiang_frame', b: 'f_jiang_lie', who: 'jiang', add: 1.5, by: ['hu', 'bai'], say: '你不是说九点以后一直关在 1210 里打扫吗？怎么又推车经过 1202 门口了？' },
    { a: 'f_jiang_2120', b: 'd_cart', who: 'jiang', add: 2, by: ['hu', 'he'], say: '你说没进过 1203，那 1203 的果盘和刀怎么跑到你车上的？' },
    { a: 'f_jiang_crack', b: 'c_tissue', who: 'jiang', add: 1.5, by: ['he', 'yang'], say: '你说端走果盘时他还好好的——那电梯旁那团擦过刀的血纸巾，是谁扔的？' }
  ],
  links: [
    { a: 'c_body', b: 'c_order', reveal: ['d_weapon'] },
    { a: 'c_room', b: 'c_order', reveal: ['d_missing'] },
    { a: 'd_weapon', b: 'c_room', reveal: ['d_missing'] },
    { a: 'c_hu_fruit', b: 'c_yang_fruit', reveal: ['d_plates'] },
    { a: 'f_hu_stab', b: 'c_yang_fruit', reveal: ['d_plates'] },
    { a: 'f_hu_stab', b: 'f_yang_2128', reveal: ['d_plates'] },
    { a: 'f_yang_2105', b: 'c_room', reveal: ['d_clean'], by: ['he', 'hu', 'bai'] },
    { a: 'f_yang_2105', b: 'd_missing', reveal: ['d_clean'], by: ['he', 'hu', 'bai'] },
    { a: 'd_missing', b: 'c_jiang_cart', reveal: ['d_cart'], by: ['yang', 'he', 'hu'] },
    { a: 'c_order', b: 'c_jiang_cart', reveal: ['d_cart'], by: ['he', 'hu'] },
    { a: 'd_plates', b: 'c_jiang_cart', reveal: ['d_cart'], by: ['he', 'hu'] },
    { a: 'c_tissue', b: 'c_jiang_cart', reveal: ['d_cart'], by: ['he', 'yang'] },
    { a: 'c_jiang_cart', b: 'f_bai_poison', reveal: ['d_cart'], by: ['hu', 'he'] },
    { a: 'c_jiang_shirt', b: 'c_jiang_gun', reveal: ['d_fake'], by: ['yang', 'hu'] },
    { a: 'c_jiang_badge', b: 'c_jiang_gun', reveal: ['d_fake'], by: ['yang', 'hu'] },
    { a: 'c_jiang_shirt', b: 'c_jiang_badge', reveal: ['d_fake'], by: ['yang', 'hu'] },
    { a: 'f_jiang_2120', b: 'c_jiang_badge', reveal: ['d_badge'], by: ['he', 'yang'] },
    { a: 'f_he_door', b: 'c_jiang_badge', reveal: ['d_badge'], by: ['yang', 'hu'] },
    { a: 'c_room', b: 'c_bai_poison', reveal: ['d_poison'], by: ['hu', 'he', 'yang'] },
    { a: 'f_bai_poison', b: 'c_body', reveal: ['d_poison'], by: ['hu', 'he', 'yang'] },
    { a: 'f_bai_2100', b: 'f_hu_stab', reveal: ['d_window'], by: ['he', 'yang'] },
    { a: 'f_bai_2100', b: 'f_he_door', reveal: ['d_window'], by: ['yang', 'hu'] },
    { a: 'f_he_cafe', b: 'f_he_door', reveal: ['d_he_late'], by: ['yang', 'hu', 'bai'] },
    { a: 'f_he_cafe', b: 'd_window', reveal: ['d_he_late'], by: ['yang', 'hu', 'bai'] },
    { a: 'f_hu_stab', b: 'c_body', reveal: ['d_hu_after'], by: ['he', 'yang', 'bai'] },
    { a: 'f_hu_stab', b: 'd_window', reveal: ['d_hu_after'], by: ['he', 'yang', 'bai'] },
    { a: 'f_yang_2128', b: 'c_yang_fruit', reveal: ['d_yang_late'], by: ['hu', 'he'] },
    { a: 'f_yang_2128', b: 'f_he_door', reveal: ['d_yang_late'], by: ['hu', 'bai'] },
    { a: 'f_yang_2128', b: 'd_window', reveal: ['d_yang_late'], by: ['hu', 'he'] },
    { a: 'c_bai_note', b: 'c_hu_note', brk: { bai: ['where', 'victim'] } },
    { a: 'c_yang_hanky', b: 'c_bai_note', brk: { yang: ['victim', 'about_bai'] } },
    { a: 'c_keys', b: 'c_yang_key', brk: { yang: ['where'], bai: ['victim'] } },
    { a: 'c_bai_bar', b: 'f_bai_ev', brk: { bai: ['where'] } },
    { a: 'f_bai_cafe', b: 'f_hu_ev', brk: { hu: ['where'] } },
    { a: 'd_cart', b: 'd_clean', reveal: ['d_jiang'], say: false },
    { a: 'd_fake', b: 'd_clean', reveal: ['d_jiang'], say: false },
    { a: 'd_cart', b: 'd_fake', reveal: ['d_jiang'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['yang', 'hu'], say: '刀口薄、不锋利，是饭店的水果刀。那晚好几个房间都叫了果盘。' },
    { id: 'o2', who: ['hu', 'he'], say: '1203 也叫过果盘，可客厅桌上只剩一杯红酒。那份果盘去哪了？' },
    { id: 'o3', who: ['he', 'hu'], say: '海会长随身那把钥匙不见了。谁拿着它，谁就能随便进出 1203。' },
    { id: 'o4', who: ['he', 'yang'], say: '红酒里有毒，可酒一口没动。他是被刀捅死的。' },
    { id: 'p1', r: 2, when: P => P.has('c_jiang_cart', 'd_missing') && !P.has('d_cart'), who: ['he', 'yang', 'hu'], say: '保洁车上有一份没动过的果盘和水果刀——1203 不见的那份，会不会就在这儿？', reveal: ['d_cart'] },
    { id: 'p2', r: 2, when: P => !(P.D && P.D.frame) && P.has('d_cart', 'd_fake', 'd_clean') && !P.has('d_jiang'), who: ['he', 'yang', 'hu'], say: '冒充保洁混进十二楼，九点过后以打扫为名进了 1203，端走的果盘和水果刀就在他车上——杀海北的，是江钟。', reveal: ['d_jiang'] },
    { id: 'p3', r: 2, when: P => P.has('c_hu_tools') && !P.brk('hu', 'where'), who: ['bai', 'he'], show: { to: 'hu', id: 'c_hu_tools' } },
    { id: 'p4', r: 2, when: P => P.has('c_he_tools') && !P.brk('he', 'where'), who: ['yang', 'hu'], show: { to: 'he', id: 'c_he_tools' } }
  ],
  rebut: [
    { cut: 'd_cart', say: '保洁车也不是我一个人在用，那一晚上收的果盘多了，凭什么说是 1203 的？', counter: '那晚十二楼叫果盘的只有三间：1202、1204 的果盘和刀都还在房里，只有 1203 的不见了。车上那份就是它。', counterWhen: P => P.has('d_plates') },
    { cut: 'd_fake', say: '我是新来的，名单还没更新。枪是防身的，这世道谁不带一把？', counter: '新来的保洁穿得起绣着“江”字的订制衬衫？本子上还记着“海北 / 1203 / 每月初四”——你是冲着他来的。', counterWhen: P => P.has('c_jiang_gun', 'c_jiang_shirt') }
  ],
  frame: { say: '有件事我本不想说。九点二十前后我推车经过 1202 门口，听见里面哗哗地冲水，冲了好一阵——胡秘书大晚上的在洗什么？', reveal: ['f_jiang_frame'], push: { hu: 2 } },
  questions: [
    { q: '江钟是怎么进入 1203 的？', opts: ['九点过后以打扫为名敲门，海北让他进去收拾客厅', '用撬锁工具撬开了门', '用饭店的万能钥匙开的门', '用白晓梅偷出来的那把钥匙开的门'], a: 0 },
    { q: '凶器是什么？后来在哪里？', opts: ['1203 那份果盘的水果刀，在江钟的保洁车上', '1202 胡归房里的水果刀', '杨沧海的手枪', '何小弟的砍刀'], a: 0 },
    { q: '死者胸口那几刀里，人死后才补上去的是谁捅的？', opts: ['胡归', '杨沧海', '何小弟', '白晓梅'], a: 0 },
    { q: '白晓梅为什么九点约胡归去咖啡厅？', opts: ['杨沧海让她把胡归引开', '她想向胡归告密', '是胡归约的她', '只是巧合'], a: 0 },
    { q: '江钟的真实身份是什么？', opts: ['江家（江氏洋行）的少爷，爱国青年组织的人', '饭店新来的保洁员', '日本特务', '杨沧海雇来的杀手'], a: 0 },
    { q: '9:20 在 1203 门口说话的两个人是谁？', opts: ['何小弟和江钟', '胡归和杨沧海', '白晓梅和酒保', '何小弟和胡归'], a: 0 },
    { q: '杨、胡、白三人同盟里，是谁放出了“海北要除掉杨沧海”的风声？', opts: ['胡归', '杨沧海', '白晓梅', '何小弟'], a: 0 }
  ],
  sideText: { bai: '隐瞒你和杨沧海的关系，以及三人合谋', yang: '隐瞒三人合谋，以及你和白晓梅的关系', hu: '隐瞒你是海北的私生子，以及三人合谋', he: '别被投出去', jiang: '别让人知道你是爱国青年组织的人' },
  sides: {
    bai: G => !G.pub.includes('f_bai_yang') && !G.pub.includes('f_yang_bai') && !G.pub.includes('f_hu_pact'),
    yang: G => !G.pub.includes('f_bai_yang') && !G.pub.includes('f_yang_bai') && !G.pub.includes('f_yang_plan') && !G.pub.includes('f_hu_pact'),
    hu: G => !G.pub.includes('f_hu_son') && !G.pub.includes('f_hu_pact'),
    he: G => G.verdict !== 'he',
    jiang: G => !G.pub.includes('c_jiang_badge')
  },
  timeline: [
    ['20:00', '—', '入住 1204，叫了果盘', '入住 1202，叫了果盘', '咖啡厅上班', '偷了保洁服，推车上十二楼', '在套间卧室睡觉'],
    ['21:00', '给海北叫了下毒的红酒和果盘，跟他说出去逛逛，约胡归去咖啡厅', '在房里等机会，走廊人来人往没法开枪', '和二姨太在咖啡厅', '看见那对男女进了咖啡厅', '看见两人下楼', '在里屋应了白晓梅一声'],
    ['21:05', '咖啡厅', '1204，听见有人敲 1203 说“打扫房间”', '咖啡厅', '在咖啡厅附近转悠、等咖啡机', '敲门进 1203“打扫”，听见 1204 有动静，收起枪', '让他打扫客厅，自己回卧室'],
    ['21:08', '咖啡厅', '1204', '咖啡厅', '等咖啡机', '收起果盘、藏起水果刀，敲卧室门，开门时一刀刺进心口', '遇害'],
    ['21:10', '咖啡厅', '1204', '咖啡厅', '等咖啡机', '用纸巾擦净刀，推车离开，纸巾扔进电梯旁垃圾桶，下楼', '—'],
    ['21:15', '他突然起身离开，追不上，等电梯', '1204', '起疑，跑楼梯上楼', '做咖啡', '衣帽间换衣服', '—'],
    ['21:17', '等电梯', '1204', '撬开 1203，人已死，又捅了几刀', '端着咖啡等电梯', '发现徽章丢了', '—'],
    ['21:18', '等电梯', '1204', '离开 1203', '进电梯（表上 9:18）', '推车回十二楼找徽章', '—'],
    ['21:20', '电梯里', '开门看见 1203 门口两个服务员，退回', '回到 1202，冲洗刀上的血', '用万能钥匙进门，人已死；出门撞上江钟', '在 1203 门口捡起徽章；被 1210 客人拦下打扫', '—'],
    ['21:25', '回到 1203，看见尸体，跑了', '1204', '1202', '离开', '1210 打扫', '—'],
    ['21:28', '一楼喝酒', '拿着水果刀和钥匙进 1203，人已死，回房', '1202', '地下室宿舍', '1210 打扫', '—'],
    ['21:50', '装醉让酒保扶回房，尖叫', '1204', '1202', '地下室宿舍', '1210 打扫', '尸体被发现']
  ],
  endings: {
    jiang: { title: '和平', text: '江钟被带走时，裤兜里那枚踩脏了的徽章被搜了出来。他没有辩解，只说：“海北用我家的运输线给日本人运军火。”\n\n那一夜，十二楼有四把刀、两把枪、一杯毒酒、一套撬锁工具。最后杀死海北的，是他自己房里那份果盘上的水果刀。\n\n和平饭店的大门依旧金碧辉煌。门外，战火还在烧。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n第二天，一个保洁员从和平饭店的名单上消失了——其实他本来就不在名单上。\n\n几个月后，一列运往关东军的军火列车在半路被炸。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n海氏商会很快换了新会长。和平饭店 1203 号房被重新粉刷，挂上了“暂停使用”的牌子。' }
  },
  epilogues: [
    { role: 'bai', text: G => G.pub.includes('f_bai_yang') || G.pub.includes('f_yang_bai') ? '白晓梅：投毒未遂、与人合谋，她和杨沧海的事传遍了全城。' : '白晓梅：她守了三个月的孝，然后跟着杨沧海离开了东北。' },
    { role: 'hu', text: G => G.pub.includes('f_hu_son') ? '胡归：私生子的身世传开后，海家的人把他赶了出去。他回了长白山脚下，给母亲上了坟。' : '胡归：那把长命锁，他一直贴身带着。' },
    { role: 'he', text: G => G.pub.includes('f_he_cave') ? '何小弟：他把那条写着“海”字的血布条烧在了长白山脚下。五个哥哥，可以闭眼了。' : '何小弟：他辞了咖啡厅的活，再没人见过他。' },
    { role: 'yang', text: G => (G.pub.includes('f_yang_plan') ? '杨沧海：古董生意做不下去了。听说他去了上海。' : '杨沧海：那批长白山的古董，最后到了他手里。') + '很少有人知道，这位古董商年轻时有个外号，叫老 K。' }
  ],
  secrets: [
    { words: ['私生子', '生父', '亲爹', '我爹', '亲生'], ok: ['c_hu_lock', 'f_hu_son'] },
    { words: ['相好', '情人', '我们好了', '我和晓梅', '我和杨', '幽会'], ok: ['c_yang_hanky', 'c_bai_note', 'f_bai_yang', 'f_yang_bai'] },
    { words: ['盗墓', '长白山', '五个哥哥'], ok: ['c_he_photo', 'c_he_book', 'f_he_cave', 'c_hu_lock', 'f_hu_son'] },
    { words: ['爱国青年', '徽章'], ok: ['c_jiang_badge'] },
    { words: ['军火', '运输线', '江家', '江氏', '少爷'], ok: ['c_jiang_gun', 'c_jiang_shirt'] },
    { words: ['老 K', '老K', '杀手'], ok: ['c_jiang_gun'] },
    { words: ['同盟', '结盟', '给他作证', '假消息', '放出去'], ok: ['f_hu_pact'] },
    { words: ['风声'], ok: ['f_yang_plan', 'f_hu_pact'] },
    { words: ['联合日本人', '日本军官'], ok: ['f_yang_plan', 'f_bai_yang'] },
    { words: ['我下了毒', '安眠药'], ok: ['c_bai_poison', 'f_bai_poison'] },
    { words: ['补了几刀', '又捅', '撬开', '撬锁'], ok: ['f_hu_stab', 'c_hu_tools'] },
    { words: ['引开胡归', '把胡归引开', '引开他'], ok: ['c_bai_note', 'f_bai_yang'] },
    { words: ['万能钥匙'], ok: ['c_he_tools', 'f_he_door'] },
    { words: ['说打扫', '打扫房间'], ok: ['f_yang_2105', 'f_jiang_crack'] }
  ],
  confess: /(?<!不)是(?:我|小的|在下)(?:杀|害死|捅|刺|扎|下的手|干的)|(?<!不是)(?:我|小的|在下)(?:杀|害死|捅死|刺死|捅了|刺了|扎了|下的手|干的)|(?<!不)人是(?:我|小的|在下)|刀是我(?:拿|捅)/
});
