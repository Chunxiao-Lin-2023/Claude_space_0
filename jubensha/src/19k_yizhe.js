/* 双人探案《医者仁心》：改编自百变大侦探两人本《叩问真相·医者仁心》第二幕的复盘（text/yz_truth.txt，原作复盘）。
   游戏版复盘另写在 text/yz_game.txt（truthGame）。
   “人人都想杀他”的案子：五个人先后对马明远下手，只有一下是致命的。凶手杨小小会说谎；
   另外四个人都干过见不得人的事（未遂、策划、鞭尸），按规则只回避，被拿出证据后才招认自己那一下。
   原作里靠“案情重演”“吕颐的证言”“黄雄视角”给出的信息，游戏里补成了线索：
   隔壁值班室的洗手池和量杯（c_sink，倒掉的 100ml 药液）、胸腔穿刺记录（c_tap）、楼梯间门禁（c_stairlog）、
   护士站同事的话（c_video）、马明远的手机（c_maphone）、黄雄的工具房（c_rag）。
   原作的阿托品一节游戏里删掉了。 */
SC_ORDER.push('yizhe');
defineScript({
  id: 'yizhe', pair: true, title: '医者仁心', sub: '五个人，一个病人', minutes: '40–55 分钟',
  blurb: '胸外科医生马明远潜水出了意外，被送回自己工作的医院，一个半小时后死在病房里。你们越查越发现，那天想让他死的不止一个人。五个人，五双手，到底是哪一下要了他的命？',
  victim: '马明远', victimId: 'ma', victimAlias: ['马医生', '马主任', '马大夫'], killer: 'yang', suspects: ['yang', 'liu', 'zhang', 'xiao', 'huang'],
  crimeWord: '真正要了马明远命的人',
  bgText: '2020 年 7 月 21 日。胸外科年轻的骨干马明远马上要出国进修，回来就接任科室主任。\n\n这天上午，他和一位潜水同好去礁崖下找沉船，妻子张思晏在船上等。他从水下急升上来，意识不清，被送进震旦医院。副主任刘光建给他做了胸腔穿刺，护士杨小小给他挂上输液，准备进高压氧舱。\n\n13:25，病房里的监测仪报警，抢救无效。医院出了死亡记录，家属当天就签了和解书，不做尸检。\n\n可当天傍晚，有人往市局寄了一张照片：马明远耳后的一个小针眼。照片是从刘光建的手机里流出来的。你们连夜赶到医院时，病房和值班室都还没来得及清理。',
  truth: 'yz_truth', truthGame: 'yz_game', nightTitle: '7 月 21 日经过',
  whereQ: '马明远出事那天，你都在哪、做了什么？', sawQ: '病房那边，你看到过什么？', victimQ: '你和马明远是什么关系？',
  detBook: '马明远死了，死因是潜水员症合并空气栓塞——两样都能“解释成意外”。\n\n你们分工：刑警（侦探·甲）手里有潜水表、病房的监测与监控记录，以及从刘光建保险箱里搜出的东西；医疗鉴定专家（侦探·乙）看了死因鉴定、医嘱和船夫的口供。要互相告诉对方。\n\n五个相关的人里只有一个人会说谎；可另外四个也未必干净——他们会躲闪，但不会编造。\n\n要复原的是：\n1. 五个人各自做了什么；\n2. 哪一下是致命的，从几点开始；\n3. 潜水时的急升、耳后的针眼、病房里的假护士，分别是谁；\n4. 凶手怎么在众人眼皮底下把空气送进他的血管，事后怎么处理工具；\n5. 她为什么要这么做。',
  dets: { det: { name: '刑警', seal: '警', title: '市局刑警' }, det2: { name: '鉴定专家', seal: '鉴', title: '医疗事故鉴定专家' } },
  roles: {
    yang: { name: '杨小小', seal: '杨', title: '胸外科护士', color: '#a05a7a', alias: ['小杨', '杨护士'], sex: 'f',
      intro: '我是杨小小，马医生病房的责任护士。我……我尽力了。',
      voice: '年轻的护士，说话利落专业，语速快，提到马明远时眼圈发红，但很快恢复；被逼急了会拿“护理规范”挡', dodge: ['这跟护理没关系吧。', '我都是按规范来的。'] },
    liu: { name: '刘光建', seal: '刘', title: '胸外科副主任', color: '#4a5a7a', alias: ['刘主任', '刘副主任', '刘医生'], sex: 'm',
      intro: '刘光建，胸外科副主任。马医生的穿刺是我做的。',
      voice: '五十来岁的老医生，说话四平八稳、爱讲资历，提到“主任”二字时语气发酸', dodge: ['按诊疗规范来的。', '穿刺本来就有风险，鉴定专家应该比我清楚。'] },
    zhang: { name: '张思晏', seal: '张', title: '马明远的妻子', color: '#7a5a4a', alias: ['马太太', '张女士'], sex: 'f',
      intro: '我是他太太，张思晏。我一直陪着他……从船上到医院。',
      voice: '苍白安静的女人，说话轻、很慢，提到“孩子”时会停住', dodge: ['我不想说这个。', '我当时太乱了。'] },
    xiao: { name: '肖翎', seal: '肖', title: '和马明远一起潜水的人', color: '#4a7a7a', alias: ['肖小姐'], sex: 'f',
      intro: '肖翎，那天是我约马医生去潜水的。',
      voice: '干练冷静的年轻女人，说话简短，提到“医疗事故”时会冷笑', dodge: ['我不清楚。', '这个问我没用。'] },
    huang: { name: '黄雄', seal: '黄', title: '医院勤杂工', color: '#6a6a4a', alias: ['老黄', '黄师傅'], sex: 'm',
      intro: '黄雄，在科里打扫卫生的。那天我在这层擦天花板。',
      voice: '瘦削的老工人，咳嗽不断，说话很少；被问到家里人时会沉默很久', dodge: ['我就是个打扫的。', '咳……这个我说不上来。'] }
  },
  intros: {
    det: [
      { style: 'low', label: '温和', say: '我是市局的刑警。死亡记录上写的是意外，我们只是来把那天的事一件件弄清楚。' },
      { style: 'strong', label: '威严', say: '和解书签了，尸检没做——可有人往市局寄了照片。这案子我们接了，谁说了假话，我们一对就知道。' },
      { style: 'mislead', label: '试探', say: '来之前我看过刘主任保险箱里的东西。你们当中有人，知道的比说出来的多。' }],
    det2: [
      { style: 'low', label: '温和', say: '我是医疗事故鉴定专家，负责看病历和医嘱。各位想起什么细节，随时跟我说。' },
      { style: 'strong', label: '较真', say: '每一毫升药、每一个时间点我都会对。前后对不上的，我会当面问。' },
      { style: 'mislead', label: '试探', say: '死因鉴定我看过了。有几处，和“意外”两个字不太对得上。' }],
    yang: [
      { style: 'low', label: '低调', say: '我是杨小小，马医生病房的责任护士。我……我尽力了。' },
      { style: 'strong', label: '强势', say: '我是杨小小，他的责任护士。每一步我都是按规范做的，谁有疑问，拿病历来对。' },
      { style: 'mislead', label: '带点误导', say: '我是杨小小。我就提醒一句：那天走廊上有个戴口罩的“护士”，不是我们科的。', push: { huang: 0.5 } }],
    liu: [
      { style: 'low', label: '低调', say: '刘光建，胸外科副主任。马医生的穿刺是我做的。' },
      { style: 'strong', label: '强势', say: '刘光建。我在这个科干了二十多年，穿刺、医嘱都有记录，查就是了。' },
      { style: 'low', label: '沉稳', say: '刘光建。马医生是我们科的人，出了这种事，我配合调查。' }],
    zhang: [
      { style: 'low', label: '低调', say: '我是他太太，张思晏。我一直陪着他……从船上到医院。' },
      { style: 'strong', label: '强势', say: '我是张思晏。和解书是我签的，我只想让他安安静静地走。' },
      { style: 'low', label: '沉稳', say: '张思晏。你们想问什么就问吧。' }],
    xiao: [
      { style: 'low', label: '低调', say: '肖翎，那天是我约马医生去潜水的。' },
      { style: 'strong', label: '强势', say: '肖翎。我跟马明远不熟，潜水群里认识的。问吧，我赶时间。' },
      { style: 'mislead', label: '带点误导', say: '肖翎。我就说一句：那天在走廊上，进出病房的人不止一个。' }],
    huang: [
      { style: 'low', label: '低调', say: '黄雄，在科里打扫卫生的。那天我在这层擦天花板。' },
      { style: 'strong', label: '强势', say: '黄雄。我一个干活的，有什么就问，别绕弯子。' },
      { style: 'low', label: '沉稳', say: '咳……黄雄，打扫卫生的。' }]
  },
  finals: {
    yang: [{ kind: 'lie', say: '我是他的护士，我比谁都希望他活下来。你们没有尸检，凭什么说是那袋输液？' }],
    liu: [{ kind: 'truth', say: '我做过的，我认。可那一下要不了他的命——你们算一算时间就知道。' }, { kind: 'evade', say: '该说的我都说了。' }],
    zhang: [{ kind: 'truth', say: '我们每个人都恨过他。可他是在病房里没的，不是在船上。' }, { kind: 'evade', say: '……我想回家了。' }],
    xiao: [{ kind: 'truth', say: '我从走廊上看到的，都告诉你们了。剩下的，是你们的事。' }, { kind: 'evade', say: '我没什么要补充的。' }],
    huang: [{ kind: 'truth', say: '咳……我说的都是实话。那机器响的时候，我还没碰到他。' }, { kind: 'evade', say: '我一个打扫的，没什么好说的。' }]
  },
  planCaption: '震旦医院胸外科 · 7月21日',
  plan: { walls: [],
    rects: [[.03, .06, .3, .38, '马明远的病房'], [.36, .06, .28, .38, '隔壁值班室'], [.67, .06, .3, .38, '楼梯拐角'],
      [.03, .48, .94, .16, '走廊'], [.03, .7, .45, .26, '楼下值班室'], [.52, .7, .45, .26, '工具房']],
    labels: [[.08, .6, '← 西头厕所', 11], [.8, .6, '楼梯 → 楼下', 11]] },
  spots: { c_ward: [.18, .28], c_trash: [.5, .28], c_stair: [.82, .28], c_cam: [.3, .56], c_downduty: [.25, .85] },
  planAreas: [
    [.52, .7, .97, .96, null, '工具房：勤杂工的水盆和抹布都在里面——第二轮可以搜黄雄的东西。'],
    [.03, .48, .2, .64, null, '西头厕所：这里没发现什么。'],
    [.04, .07, .12, .2, 'c_ward', '病床边的输液架空着。']
  ],
  clues: {
    c_watch: { r: 0, holder: 'det', title: '马明远的潜水表', text: '最大深度 13.69 米。下潜到这里后，有一段异常急速的上浮。' },
    c_monitor: { r: 0, holder: 'det', title: '病房监测与监控记录', text: '床旁监护仪：12:55 开始静脉滴注；13:25 血氧骤降，红灯报警；13:27 氧流量曲线中断（面罩离开口鼻）。门口监控：13:10 起画面一片灰，什么也看不清。' },
    c_safe: { r: 0, holder: 'det', title: '刘光建的保险箱', text: '一团纸巾裹着一支 30ml 的空针筒，针头上有人体分泌物。还有一张照片：马明远耳后的一个小针眼，拍摄时间是他入院后不久。' },
    c_cause: { r: 0, holder: 'det2', title: '死因鉴定', text: '潜水员症合并空气栓塞，肺水肿、脑水肿、缺氧休克。鉴定意见：静脉进入空气要超过 100ml 才足以致死，进了这么多人很快就会休克；从 30 米以下急升才会引发严重的潜水员症。' },
    c_rx: { r: 0, holder: 'det2', title: '刘光建开的医嘱', text: '入高压氧舱前静脉滴注脱水剂和激素：常规 200ml，这次开了 300ml，约需 1.5 小时滴完——签字人刘光建。' },
    c_boat: { r: 0, holder: 'det2', title: '船夫的口供', text: '“马医生一冒出来就趴在水面上，我和他太太费劲把他拖上船。我忙着打电话叫救援，他太太把他的头枕在自己腿上，两只手在底下托着。”' },

    c_ward: { r: 1, title: '病房：空着的输液架', text: '输液架空着，输液袋和管子都被拿走了。地面干干净净，没有一滴药水。氧气面罩掉在枕边。' },
    c_trash: { r: 1, title: '隔壁值班室的垃圾桶', text: '一只用过的 300ml 输液袋和一根输液管，袋上贴着马明远的床号。输液袋口的输液嘴盖子被拔开过，又按了回去。' },
    c_cam: { r: 1, title: '病房门口的监控', text: '镜头被一块脏抹布擦过，糊满了灰。走廊上的人都说，那会儿勤杂工在擦天花板。' },
    c_stair: { r: 1, title: '楼梯垃圾桶：不见了的纸巾', text: '清洁记录：中午这里扔进过一大团纸巾，下午收垃圾时已经不见了。' },
    c_downduty: { r: 1, title: '楼下值班室：被穿过的护士服', text: '挂着几套闲置的护士服，其中一套刚被人穿过又挂回来，口罩塞在口袋里；袖口蹭着一道灰。' },

    c_maphone: { r: 2, scene: true, title: '马明远的手机', text: '聊天记录删得干干净净。通讯录里只有一个号码被拉黑，备注“小杨”。黑名单拦下的最后一条：“你要我打掉孩子，还要我闭嘴？你当了主任，我在这医院还待得下去吗？”', sus: { yang: 1.5 } },
    c_balloon: { r: 2, owner: 'yang', title: '杨小小的挎包', text: '一包透明的细长颈小气球皮，薄得几乎看不见；还有一把夹眉毛的小镊子，尖上沾着一点乳胶碎屑。', sus: { yang: 2.5 } },
    c_affair: { r: 2, owner: 'yang', title: '杨小小的手机', text: '一张三个月前的黑诊所流产单据。相册最深处藏着一张她和马明远的合影。', sus: { yang: 2 } },
    c_weibo: { r: 2, owner: 'liu', title: '刘光建的私信', text: '刘光建和肖翎的往来私信：“你父亲那台手术，主刀的是马明远。”“他最近迷上了潜水，水下出点意外，谁也说不清。”', sus: { liu: 1.5 } },
    c_ref: { r: 2, owner: 'liu', title: '刘光建写的推荐信（黄雄）', text: '刘光建亲笔：推荐黄雄到胸外科做勤杂工。日期是半年前。', sus: { liu: .5 } },
    c_meds: { r: 2, owner: 'zhang', title: '张思晏的药盒', text: '她长期在家给自己打针，药盒里的 30ml 针筒少了一支。病历：几个月前孕五个月流产，引产时发生过空气栓塞；家属陈述“夫妻争执中摔倒”。', sus: { zhang: 1.5 } },
    c_plan: { r: 2, owner: 'xiao', title: '肖翎的电脑', text: '浏览记录：“潜水 关闭氧气阀 急升”“30 米以下 潜水员症”。还有她父亲那台心脏移植手术的病历。', sus: { xiao: 1.5 } },
    c_daughter: { r: 2, owner: 'huang', title: '黄雄的钱包', text: '一张女孩的照片，背面写着“洋洋”。夹着一张病危通知书：心脏瓣膜二次修复术后感染。原定主刀：马明远（临时出国，更换）。', sus: { huang: 1.5 } },
    c_rag: { r: 2, owner: 'huang', title: '黄雄的工具房', text: '一只水盆、一块还没干的抹布，抹布上糊着灰，和病房门口镜头上的灰一个颜色。', sus: { huang: 1.5 } },
    c_stairlog: { r: 2, scene: true, title: '楼梯间门禁记录', text: '13:12，刘光建的工牌刷开了楼梯间的门，两分钟后又刷了回来。', sus: { liu: .5 } },
    c_tap: { r: 2, scene: true, title: '胸腔穿刺记录', text: '12:30 胸腔穿刺抽液。附注：抽液时针筒里见微量气泡回流。操作者：刘光建；记录：杨小小。', sus: { liu: 1 } },
    c_video: { r: 2, scene: true, title: '护士站同事的话', text: '“小杨最近老刷她朋友吹‘俄罗斯套娃气球’的视频——大气球里再套一个小气球，还转到科室群里问我们好不好看。”', sus: { yang: 1 } },
    c_sink: { r: 2, scene: true, title: '隔壁值班室：洗手池和量杯', text: '池边一圈刚冲过的药水渍，带着脱水剂的甜味；量杯里残着一点药液，内壁的水线停在 100ml。配药登记：12:40，配药人杨小小。', sus: { yang: 2 } },
    c_study: { r: 2, scene: true, title: '隔壁值班室：杨小小的学习资料', text: '“输液袋”那一页被折了角，页边写着：“我爱我的工作！别怕，冲鸭！”', sus: { yang: 1.5 } }
  },
  facts: {
    f_yang_lie: { who: 'yang', t: '12:55', title: '杨小小：一直在值班室，一步没离开', text: '杨小小：12:55 挂好输液，我请大家都出来，之后一直在隔壁值班室盯着，一步都没离开，直到听见叫声' },
    f_yang_toilet: { who: 'yang', t: '13:20', text: '杨小小：13:20 左右我是去了趟厕所，就几分钟，回来他就已经那样了' },
    f_yang_frame: { who: 'yang', text: '杨小小：我看见一个戴口罩、手套的“护士”进过病房，不是我们科的人' },
    f_yang_bag: { who: 'yang', text: '杨小小：抢救乱成一团，那袋输液不知道被谁收走了' },
    f_xiao_corr: { who: 'xiao', t: '13:20', title: '肖翎：13:20 杨护士去了厕所', text: '肖翎：挂上输液以后我一直在走廊守着。13:20 刚过，杨护士往西头厕所去了；她回来的时候，张太太正好从病房里跑出来叫人' },
    f_xiao_nurse: { who: 'xiao', title: '肖翎：杨护士不在时，假护士进出', text: '肖翎：杨护士不在的时候，一个戴口罩、手套的护士进了病房，没一会儿就出来，头也不回地跑了' },
    f_xiao_iv: { who: 'xiao', t: '12:55', text: '肖翎：12:55 挂输液的时候我们都在病房里，看着药水一滴一滴下来，杨护士就让我们都出去了' },
    f_xiao_bag: { who: 'xiao', title: '肖翎：杨护士抱走了输液袋', text: '肖翎：抢救的时候，我看见杨护士抱着那袋输液和管子进了隔壁值班室' },
    f_xiao_conf: { who: 'xiao', text: '肖翎：……是我关了他的氧气阀。我本想带他下到 30 米以下，可他耳朵受不了，13 米多就要上去，我只好提前动手。是刘光建跟我说，我父亲是死在马明远的手术台上' },
    f_zhang_back: { who: 'zhang', text: '张思晏：我办完住院手续回来，肖小姐说刚有个戴口罩的护士进去又跑了。我进去一看，氧气罩掉了，就跑出来叫人' },
    f_zhang_saw: { who: 'zhang', text: '张思晏：杨护士冲进来让我按铃，我按完回头，看见她在弄输液管' },
    f_zhang_iv: { who: 'zhang', title: '张思晏：药液下去了三分之一', text: '张思晏：我回头的时候，袋子里的药液大概下去了三分之一，还在一滴一滴地滴' },
    f_zhang_conf: { who: 'zhang', text: '张思晏：……船上，我用平时打针的针筒，往他耳后推了二十几毫升空气。我知道不够。我只是……想让他也疼一次。针筒我用纸巾包着，扔进了楼梯的垃圾桶' },
    f_zhang_affair: { who: 'zhang', text: '张思晏：他外面有人，是他科里的一个护士。我拿着他手机问他，他推开我……五个月的孩子就没了' },
    f_liu_work: { who: 'liu', t: '12:40', text: '刘光建：12:40 前后穿刺做完，医嘱也是我开的。挂上输液以后我回了办公室' },
    f_liu_conf: { who: 'liu', text: '刘光建：……穿刺时我让一点空气混了进去，输液开到 300ml，是想让气栓多伤他一会儿。我没想要他的命，一个傻子是当不了主任的。肖翎那边……是我提的醒，老黄也是我推荐进来的。针筒是我从楼梯垃圾桶捡的' },
    f_huang_conf: { who: 'huang', t: '13:10', text: '黄雄：……13:10 那会儿镜头是我糊的，护士是我扮的。我进去拔他氧气罩的时候，那机器已经在亮红灯了' },
    f_huang_tissue: { who: 'huang', text: '黄雄：中午我看见马太太往楼梯垃圾桶里塞了一大团纸巾，后来刘主任过去翻走了' },
    d_dive: { who: 'deduce', text: '推论：严重的潜水员症要从 30 米以下急升，他只潜到 13.69 米——水下那次急升要不了他的命', sus: { xiao: -1 } },
    d_xiao: { who: 'deduce', text: '推论：肖翎查过怎么关氧气阀逼人急升——13.69 米那次异常急升是她干的，可她没能把人带到 30 米', sus: { xiao: -.5 } },
    d_boat: { who: 'deduce', text: '推论：耳后的针眼是船上张思晏扎的——她托着他的头，用的是自己打针的 30ml 针筒，推进去的空气连致死量的三分之一都不到', sus: { zhang: -1 } },
    d_tissue: { who: 'deduce', text: '推论：保险箱里那团纸巾就是楼梯垃圾桶里不见的那团——针筒是别人扔掉、刘光建捡回去的，针眼不是他扎的', sus: { liu: -.5 } },
    d_liu_harm: { who: 'deduce', text: '推论：穿刺时混进的只是微量气泡，又把输液从 200ml 加到 300ml 拖长时间——刘光建想让气栓多伤他一阵，不是当场要命', sus: { liu: -1 } },
    d_liu_boss: { who: 'deduce', text: '推论：刘光建私下挑唆肖翎，又把恨马明远的黄雄安插进科——他是在背后安排别人动手的人', sus: { liu: .5 } },
    d_nurse: { who: 'deduce', text: '推论：先用抹布糊镜头、再穿楼下的护士服进病房——那个假护士就是擦天花板的勤杂工黄雄', sus: { huang: .5 } },
    d_huang: { who: 'deduce', text: '推论：13:25 先报警、13:27 面罩才离开口鼻——黄雄进去拔罩时人已经休克了，他是在“鞭尸”', sus: { huang: -2 } },
    d_rate: { who: 'deduce', text: '推论：12:55 开始滴、13:25 报警，正好半小时；300ml 要滴 1.5 小时——这半小时里，袋子里正好下去 100ml', sus: { yang: .5 } },
    d_100: { who: 'deduce', text: '推论：半小时里下去的那 100ml 不是药液——袋子里事先藏了 100ml 空气，看着却还是满满一袋；100ml 正好是致死量，他也正是在这时休克的', sus: { yang: 2.5 } },
    d_trick: { who: 'deduce', text: '推论：透明气球皮塞进输液袋，打进 100ml 空气做成“套娃”气囊——针先插在药液层，等大家出去再扎进气囊', sus: { yang: 2.5 } },
    d_bag: { who: 'deduce', text: '推论：垃圾桶里那只 300ml 的袋子就是病房里不见的那袋——抢救时被人拿到隔壁值班室，袋口的盖子还被拔开过', sus: { yang: 1 } },
    d_clean: { who: 'deduce', text: '推论：袋口的盖子被拔过，镊子尖上有乳胶碎屑——事后有人把瘪了的气球皮从袋口夹出来，洗净混回那包气球皮里', sus: { yang: 2 } },
    d_motive: { who: 'deduce', text: '推论：马明远和杨小小有过一段，逼她去黑诊所打掉孩子、拉黑了她；他一当主任，她连工作都保不住——她要先下手', sus: { yang: 1.5 } },
    d_yang: { who: 'deduce', text: '推论：五个人都下过手，前面几下都不致命；要命的是那袋藏着 100ml 空气的输液——挂它、抱走它的都是杨小小', sus: { yang: 4 } }
  },
  topics: [{ id: 'iv', q: '马明远那袋输液，你碰过吗？' }, { id: 'dive', q: '潜水、上船那段，到底发生了什么？' }],
  topicScope: { iv: '病房里那袋 300ml 的输液、输液管和它后来的去向', dive: '上午潜水时水下的急升、被拖上船以后船上发生的事' },
  topicWords: { iv: /输液|吊瓶|滴注|输液袋|药液/, dive: /潜水|船上|上船|水下|氧气阀|上浮|急升/ },
  ans: {
    yang: {
      where: [
        { when: P => P.has('d_yang'), kind: 'crack', say: '……你们没有尸检。袋子是空的，气球是道具。你们说的这些，拿什么证明？' },
        { when: P => P.has('f_yang_lie', 'f_xiao_corr'), kind: 'crack', say: '……13:20 左右我是去了趟厕所，就几分钟！人有三急，这也算？我回来他就已经那样了。', reveal: ['f_yang_toilet'] },
        { kind: 'lie', say: '12:55 挂好输液，我请大家都出来，之后一直在隔壁值班室盯着，一步都没离开，直到听见叫声才冲进去。', reveal: ['f_yang_lie'] }],
      saw: [
        { when: P => P.has('f_yang_frame', 'f_xiao_nurse'), kind: 'crack', say: '……我是听肖小姐说的，我自己没看见。那会儿乱，我记混了。' },
        { kind: 'lie', say: '我看见一个戴口罩、手套的“护士”进过病房，不是我们科的人。', reveal: ['f_yang_frame'] }],
      victim: [
        { when: P => P.has('d_motive'), kind: 'crack', say: '……是，我们好过。他让我去黑诊所的时候，跟我说“别怕”。这是我的私事，跟他怎么死的没关系。' },
        { when: P => P.any('c_affair', 'c_maphone'), kind: 'crack', say: '那是我的私事！跟这件事没关系。' },
        { kind: 'lie', say: '他是我们科的医生，我是他的护士。就这样。' }],
      iv: [
        { when: P => P.has('d_trick'), kind: 'crack', say: '气球？我……那是帮朋友带的道具。输液袋我按规程挂的，大家都看见它在滴！' },
        { when: P => P.has('f_yang_bag', 'f_xiao_bag'), kind: 'crack', say: '……是我收的。抢救完那些东西总得有人收拾，扔了而已，有什么问题？' },
        { kind: 'lie', say: '我进去的时候，输液一切正常，药液滴了三分之一左右。后来抢救乱成一团，那袋输液不知道被谁收走了。', reveal: ['f_yang_bag'] }],
      dive: [{ kind: 'evade', say: '潜水的事我不知道，我只管病房。' }],
      about_liu: [{ kind: 'lie', say: '刘主任技术好，资历老。穿刺是他做的，我只是记录。' }],
      about_zhang: [{ kind: 'lie', say: '马太太一直守着，挺可怜的。' }],
      about_xiao: [{ kind: 'lie', say: '肖小姐？她一直在走廊，进进出出的，我没太注意。' }],
      about_huang: [{ kind: 'lie', say: '老黄？那天他在走廊擦天花板，后来就不见人了。' }]
    },
    liu: {
      where: [
        { when: P => P.brk('liu', 'where'), kind: 'truth', say: '……穿刺时我让一点空气混了进去，输液开到 300ml，是想让气栓多伤他一会儿。我没想要他的命——一个傻子是当不了主任的。肖翎那边……是我提的醒，老黄也是我推荐进来的。针筒是我从楼梯垃圾桶捡的，留着当把柄。12:40 前后穿刺做完，挂上输液以后我回了办公室。', reveal: ['f_liu_conf', 'f_liu_work'] },
        { kind: 'truth', say: '12:40 前后穿刺做完，医嘱也是我开的。挂上输液以后我回了办公室。', reveal: ['f_liu_work'] }],
      saw: [
        { when: P => P.brk('liu', 'where'), kind: 'truth', say: '13:12 我去过一趟楼梯间，把垃圾桶里那团纸巾翻了出来，里面裹着一支针筒。我猜有人在船上动过手，就留下了，还给他耳后的针眼拍了照。' },
        { kind: 'evade', say: '我后来出来走过一趟……别的，我现在不想说。' }],
      victim: [
        { when: P => P.brk('liu', 'where'), kind: 'truth', say: '他比我小十几岁，主任的位子却是他的。我恨他，可我只想让他坐不上那把椅子。' },
        { kind: 'evade', say: '同事。年轻有为，院里很看重他。' }],
      iv: [
        { when: P => P.brk('liu', 'where'), kind: 'truth', say: '300ml 是我故意开的，想让他在舱外多熬一会儿。药是小杨配的、小杨挂的，我没碰过那袋子。' },
        { kind: 'evade', say: '医嘱是我开的，签字在上面。配药挂瓶是护士的事。' }],
      dive: [{ kind: 'evade', say: '潜水的时候我不在场。人送来的时候已经意识不清了。' }],
      about_yang: [{ kind: 'truth', say: '小杨手脚麻利，是科里最好的护士之一。最近……总有点魂不守舍的。' }],
      about_zhang: [{ kind: 'truth', say: '马太太是家属，以前科里聚会见过几面。身体不太好。' }],
      about_xiao: [
        { when: P => P.has('c_weibo') || P.brk('liu', 'where'), kind: 'truth', say: '……我们网上聊过。她父亲那台手术，是我跟她提的。' },
        { kind: 'evade', say: '肖小姐是马医生的潜友，她的事你问她吧。' }],
      about_huang: [
        { when: P => P.has('c_ref') || P.brk('liu', 'where'), kind: 'truth', say: '老黄是我推荐进科的。他家里的事……我知道一些。' },
        { kind: 'evade', say: '老黄在科里打扫卫生，干活挺勤快。' }]
    },
    zhang: {
      where: [
        { when: P => P.brk('zhang', 'where'), kind: 'truth', say: '……船上，我用平时打针的针筒，往他耳后推了二十几毫升空气。我知道不够。我只是……想让他也疼一次。针筒我用纸巾包着，扔进了楼梯的垃圾桶。后来我去办手续，回来就看见氧气罩掉了。', reveal: ['f_zhang_conf', 'f_zhang_back'] },
        { kind: 'truth', say: '我去楼下办住院手续。回来的时候肖小姐说刚有个戴口罩的护士进去又跑了，我心里一慌就进去看，氧气罩掉了，我跑出来叫人。', reveal: ['f_zhang_back'] }],
      saw: [{ kind: 'truth', say: '杨护士冲进来让我按铃，我手抖，找了半天才按到。按完回头，看见她在弄输液管。', reveal: ['f_zhang_saw'] }],
      victim: [
        { when: P => P.brk('zhang', 'where'), kind: 'truth', say: '他外面有人，是他科里的一个护士。我拿着他手机问他，他推开我……五个月的孩子就没了。', reveal: ['f_zhang_affair'] },
        { kind: 'evade', say: '他是我丈夫。……我们本来会有个孩子。' }],
      iv: [{ kind: 'truth', say: '我回头的时候，袋子里的药液大概下去了三分之一，还在一滴一滴地滴。', reveal: ['f_zhang_iv'] }],
      dive: [
        { when: P => P.brk('zhang', 'where'), kind: 'truth', say: '船夫打电话的时候，我把他的头放在腿上，两只手在底下托着……针就是那时候扎的。' },
        { kind: 'evade', say: '他一冒出来就趴在水面上，我和船夫把他拖上船。后来的事……我当时太乱了。' }],
      about_yang: [
        { when: P => P.brk('zhang', 'where'), kind: 'truth', say: '她是他的护士。……他外面那个人，就在他科里。我不想猜是谁。' },
        { kind: 'evade', say: '她是他的护士。……我不想说她。' }],
      about_liu: [{ kind: 'truth', say: '刘主任是他科里的副主任。他们俩……面上客客气气的。' }],
      about_xiao: [{ kind: 'truth', say: '肖小姐是他的潜友，那天是她约他去的。' }],
      about_huang: [{ kind: 'evade', say: '打扫的师傅？我没留意过。' }]
    },
    xiao: {
      where: [
        { when: P => P.brk('xiao', 'where'), kind: 'truth', say: '……是我关了他的氧气阀。我本想带他下到 30 米以下，可他耳朵受不了，13 米多就要上去，我只好提前动手。是刘光建跟我说，我父亲是死在马明远的手术台上。挂上输液以后，我一直在走廊守着，13:20 刚过杨护士往西头厕所去了。', reveal: ['f_xiao_conf', 'f_xiao_corr'] },
        { kind: 'truth', say: '挂上输液以后我一直在走廊守着。13:20 刚过，杨护士往西头厕所去了；她回来的时候，张太太正好从病房里跑出来叫人。', reveal: ['f_xiao_corr'] }],
      saw: [{ kind: 'truth', say: '杨护士不在的时候，一个戴口罩、手套的护士进了病房，没一会儿就出来，头也不回地跑了。张太太回来，我跟她说了。', reveal: ['f_xiao_nurse'] }],
      victim: [
        { when: P => P.brk('xiao', 'where'), kind: 'truth', say: '我父亲的心脏移植……我一直以为是他主刀、是他出的事故。我进那个潜水群，就是为了接近他。' },
        { kind: 'evade', say: '潜水认识的。我们在一个潜水群里。' }],
      iv: [{ kind: 'truth', say: '12:55 挂输液的时候我们都在病房里，看着药水一滴一滴下来，杨护士就让我们都出去了。抢救的时候，我看见她抱着那袋输液和管子进了隔壁值班室。', reveal: ['f_xiao_iv', 'f_xiao_bag'] }],
      dive: [
        { when: P => P.brk('xiao', 'where'), kind: 'truth', say: '到 13 米多他就打手势要上去。我游到他背后，把氧气阀拧死了。他一下子就往上冲。' },
        { kind: 'evade', say: '他耳朵受不了，13 米多就打手势要上去。上来以后他就不太清醒了。' }],
      about_yang: [{ kind: 'truth', say: '杨护士做事很快。那天中午她出过一趟值班室，往厕所那边去了。' }],
      about_liu: [
        { when: P => P.has('c_weibo') || P.brk('xiao', 'where'), kind: 'truth', say: '……是刘光建先找的我。我父亲的事，是他告诉我的。' },
        { kind: 'evade', say: '刘医生？……我们网上聊过几句。' }],
      about_zhang: [{ kind: 'truth', say: '张太太从船上一直守到医院。那个“护士”跑了以后，是她进去发现的。' }],
      about_huang: [{ kind: 'truth', say: '打扫的老师傅，那天在走廊擦过天花板。' }]
    },
    huang: {
      where: [
        { when: P => P.brk('huang', 'where'), kind: 'truth', say: '……13:10 那会儿镜头是我糊的，护士是我扮的。我进去拔他氧气罩的时候，那机器已经在亮红灯了。咳……我女儿的仇，到底不是我报的。', reveal: ['f_huang_conf'] },
        { kind: 'evade', say: '我……那天一上午都在这层干活。' }],
      saw: [
        { when: P => P.brk('huang', 'where'), kind: 'truth', say: '我从病房出来的时候，那机器已经在叫了。还有……中午我看见马太太往楼梯垃圾桶里塞了一大团纸巾，后来刘主任过去翻走了。', reveal: ['f_huang_tissue'] },
        { kind: 'evade', say: '我一个打扫的，看见什么也轮不到我说。' }],
      victim: [
        { when: P => P.brk('huang', 'where'), kind: 'truth', say: '我女儿洋洋的手术，本来是他主刀……他要出国，换了人。洋洋没下来。' },
        { kind: 'evade', say: '……主任医生，我一个打扫的，跟他说不上话。' }],
      iv: [{ kind: 'evade', say: '输液？我不懂这些。' }],
      dive: [{ kind: 'evade', say: '那是他们上午的事，我不在。' }],
      about_liu: [
        { when: P => P.has('c_ref') || P.brk('huang', 'where'), kind: 'truth', say: '是刘主任介绍我进科的。他知道洋洋的事。' },
        { kind: 'evade', say: '刘主任……对我们干活的挺客气。' }],
      about_yang: [{ kind: 'truth', say: '杨护士人好，见了我们也打招呼。' }],
      about_zhang: [
        { when: P => P.brk('huang', 'where'), kind: 'truth', say: '马太太中午往楼梯那边去过一趟，扔了一大团纸巾。' },
        { kind: 'evade', say: '马太太……我没跟她说过话。' }],
      about_xiao: [{ kind: 'evade', say: '那位小姐一直在走廊站着，我没跟她说过话。' }]
    }
  },
  show: {
    yang: {
      c_balloon: { say: '那是我朋友表演用的道具，我帮她带的。' },
      c_trash: { say: '用过的输液袋都扔那儿，有什么奇怪。' },
      c_study: { say: '折角怎么了？护士学输液袋不正常吗。那句话是给自己打气的。' },
      c_sink: { say: '配药的时候洒了一点，冲掉而已。' },
      c_affair: { say: '那是我的私事！' },
      c_maphone: { say: '……他拉黑谁，关我什么事。' },
      c_video: { say: '我朋友是做气球表演的，我转发一下也不行？' },
      c_monitor: { say: '13:25 报警……我听见就冲进去了。' },
      c_ward: { say: '抢救的时候东西都收走了，谁记得。' },
      c_tap: { say: '穿刺是刘主任做的，我只是照实记录。' },
      f_xiao_corr: { say: '就去了一下厕所……几分钟而已。' },
      f_xiao_bag: { say: '抢救完总得有人收拾……' },
      d_100: { say: '……滴得快一点而已。' },
      d_trick: { say: '你们编故事呢？' }
    },
    liu: {
      c_weibo: { say: '你们从哪……行，我说。', brk: ['where'] },
      c_tap: { say: '（他盯着“微量气泡”四个字看了很久）……行，我说。', brk: ['where'] },
      d_tissue: { say: '……是，我捡的。我说。', brk: ['where'] },
      c_rx: { say: '医嘱是我开的，签字在上面。你们想问什么？' },
      c_safe: { say: '我的保险箱你们也查了？……我现在不想说。' },
      c_ref: { say: '老黄家里困难，我帮个忙，这也有问题？' }
    },
    zhang: {
      c_meds: { say: '（盯着药盒很久）……他也该疼一次的。', brk: ['where'] },
      d_boat: { say: '（她的手抖了一下）……你们都知道了。', brk: ['where'] },
      c_boat: { say: '我托着他的头……他那时候已经不清醒了。' },
      c_safe: { say: '（她的手抖了一下，没说话。）' },
      c_affair: { say: '（她看了很久，一句话也没说。）' }
    },
    xiao: {
      c_plan: { say: '……原来你们都查到了。', brk: ['where'] },
      d_xiao: { say: '……原来你们都知道了。', brk: ['where'] },
      c_weibo: { say: '……他把私信都留着？行。', brk: ['where'] },
      c_watch: { say: '他耳朵不行，下不去，我们就上来了。' }
    },
    huang: {
      d_nurse: { say: '咳、咳……是我。', brk: ['where'] },
      c_daughter: { say: '咳……那是我女儿。', brk: ['where'] },
      c_rag: { say: '（他咳了好一阵）……抹布是我的。', brk: ['where'] },
      c_downduty: { say: '（他咳了好一阵，没接话。）' },
      c_cam: { say: '（他低下头去咳嗽，没说话。）' },
      c_ref: { say: '刘主任是好人，给了我一口饭吃。' }
    }
  },
  contra: [
    { a: 'f_yang_lie', b: 'f_xiao_corr', who: 'yang', add: 2.5, by: ['xiao', 'zhang'], say: '一步都没离开？13:20 刚过，你从我面前往西头厕所去了。' },
    { a: 'f_yang_frame', b: 'f_xiao_nurse', who: 'yang', add: 2, by: ['xiao'], say: '那个护士进去的时候你根本不在，你在厕所。你在哪看见的？' },
    { a: 'f_yang_bag', b: 'f_xiao_bag', who: 'yang', add: 2, by: ['xiao', 'zhang'], say: '袋子是你自己抱走的，我就站在门口。' }
  ],
  links: [
    { a: 'c_watch', b: 'c_cause', reveal: ['d_dive'] },
    { a: 'c_watch', b: 'c_plan', reveal: ['d_dive', 'd_xiao'] },
    { a: 'c_weibo', b: 'c_plan', reveal: ['d_xiao'] },
    { a: 'c_safe', b: 'c_boat', reveal: ['d_boat'] },
    { a: 'c_meds', b: 'c_safe', reveal: ['d_boat'] },
    { a: 'c_meds', b: 'c_boat', reveal: ['d_boat'] },
    { a: 'c_safe', b: 'c_stair', reveal: ['d_tissue'] },
    { a: 'c_stair', b: 'c_stairlog', reveal: ['d_tissue'] },
    { a: 'c_tap', b: 'c_rx', reveal: ['d_liu_harm'] },
    { a: 'c_tap', b: 'c_cause', reveal: ['d_liu_harm'] },
    { a: 'c_weibo', b: 'c_ref', reveal: ['d_liu_boss'] },
    { a: 'c_ref', b: 'c_daughter', reveal: ['d_liu_boss'] },
    { a: 'c_cam', b: 'c_downduty', reveal: ['d_nurse'] },
    { a: 'c_cam', b: 'f_xiao_nurse', reveal: ['d_nurse'] },
    { a: 'c_rag', b: 'c_downduty', reveal: ['d_nurse'] },
    { a: 'd_nurse', b: 'c_monitor', reveal: ['d_huang'] },
    { a: 'f_huang_conf', b: 'c_monitor', reveal: ['d_huang'] },
    { a: 'c_monitor', b: 'c_rx', reveal: ['d_rate'] },
    { a: 'c_monitor', b: 'f_zhang_iv', reveal: ['d_rate'] },
    { a: 'd_rate', b: 'c_sink', reveal: ['d_100'] },
    { a: 'd_rate', b: 'c_balloon', reveal: ['d_100'] },
    { a: 'c_sink', b: 'c_cause', reveal: ['d_100'] },
    { a: 'c_balloon', b: 'c_video', reveal: ['d_trick'] },
    { a: 'c_balloon', b: 'c_study', reveal: ['d_trick'] },
    { a: 'c_balloon', b: 'd_100', reveal: ['d_trick'] },
    { a: 'c_trash', b: 'c_ward', reveal: ['d_bag'] },
    { a: 'c_trash', b: 'f_xiao_bag', reveal: ['d_bag'] },
    { a: 'd_bag', b: 'c_balloon', reveal: ['d_clean'] },
    { a: 'c_trash', b: 'c_balloon', reveal: ['d_clean'] },
    { a: 'c_affair', b: 'c_maphone', reveal: ['d_motive'] },
    { a: 'c_affair', b: 'c_study', reveal: ['d_motive'] },
    { a: 'c_maphone', b: 'f_zhang_affair', reveal: ['d_motive'] },
    { a: 'd_100', b: 'd_trick', reveal: ['d_yang'], say: false },
    { a: 'd_trick', b: 'f_xiao_bag', reveal: ['d_yang'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['liu', 'zhang'], say: '潜水员症加空气栓塞，这种病人本来就凶险。' },
    { id: 'o2', who: ['xiao'], say: '那袋输液后来去哪了？抢救的时候，我看见杨护士抱着它进了隔壁值班室。', reveal: ['f_xiao_bag'] },
    { id: 'o3', who: ['zhang', 'xiao'], say: '门口的摄像头那天怎么是糊的……' },
    { id: 'p1', r: 2, when: P => P.has('c_daughter') && !P.brk('huang', 'where'), who: ['xiao', 'zhang'], show: { to: 'huang', id: 'c_daughter' } },
    { id: 'p2', r: 2, when: P => P.has('c_weibo') && !P.brk('liu', 'where'), who: ['zhang', 'huang'], show: { to: 'liu', id: 'c_weibo' } },
    { id: 'p3', r: 2, when: P => P.has('d_100', 'd_trick') && !P.has('d_yang'), who: ['zhang', 'xiao'], say: '我们每个人都伤过他。可最后那一袋空气，是你挂上去的，小杨。', reveal: ['d_yang'] }
  ],
  rebut: [
    { cut: 'd_100', say: '滴得快一点而已，病人血管条件好！量杯里剩点药有什么稀奇？', counter: '量杯里倒掉的正好是 100ml，袋子却看着是满的；人又恰好在下去 100ml 的时候休克——下去的不是药。', counterWhen: P => P.has('c_sink') },
    { cut: 'd_trick', say: '气球是我帮朋友带的道具，和输液有什么关系？', counter: '你资料里折角的那一页就是输液袋；袋口的盖子被拔开过，你的镊子尖上还有乳胶碎屑。', counterWhen: P => P.any('c_study', 'c_trash') }
  ],
  frame: { say: '我看见一个戴口罩、手套的“护士”进过病房，不是我们科的人。你们查查她。', reveal: ['f_yang_frame'], push: { huang: 2 } },
  questions: [
    { q: '杨小小怎么在众人眼皮底下把空气送进去的？', opts: ['把透明气球皮塞进输液袋做成气囊，针先插在药液层，大家出去后再扎进气囊', '趁 13:20 大家不注意，溜回病房用空针筒往输液管里直接推空气', '把滴速调到最快，让 300ml 药液在半小时里冲进去，造成急性肺水肿', '配药时把脱水剂换成了一袋没有标签的药，挂上后谁也没发现'], a: 0 },
    { q: '空气是从什么时候开始进入他的血管的？', opts: ['12:55 挂上输液、大家出去之后', '13:20 她去厕所、病房里没人时', '13:25 监测仪报警的那一刻', '抢救时她把针头退回药液层之前'], a: 0 },
    { q: '刘光建保险箱照片里，马明远耳后的针眼是谁扎的？', opts: ['张思晏', '刘光建', '肖翎', '杨小小'], a: 0 },
    { q: '黄雄拔氧气罩的时候，马明远怎么样了？', opts: ['监测仪已经报警，人已经休克，他是在“鞭尸”', '人还清醒，是他拔罩之后才开始缺氧报警', '人已经死了，他进去是想确认死没死透', '人在挣扎，他进去本想把面罩扶正'], a: 0 },
    { q: '刘光建在这件事里是什么角色？', opts: ['幕后策划：挑唆肖翎、安插黄雄，自己穿刺放气、加大输液量', '帮凶：替杨小小开了 300ml 医嘱，给她的输液袋拖出时间', '替罪羊：被张思晏栽赃，针筒是别人放进他保险箱的', '目击者：看见杨小小配药，捡到针筒想拿来要挟她'], a: 0 },
    { q: '肖翎关了氧气阀，为什么没能要他的命？', opts: ['他耳朵受不了，只潜到 13.69 米，不到 30 米', '氧气阀没拧死，他还能吸到一点氧气', '船夫及时把他拖上船，做了急救', '她关的是备用气瓶，主气瓶还在供氧'], a: 0 },
    { q: '杨小小为什么要杀他？', opts: ['被他逼去黑诊所打胎、拉黑，他当了主任她就保不住工作', '嫉妒他年纪轻轻就要当主任，挡了自己升护士长的路', '替父亲报仇，以为父亲死在他主刀的手术台上', '替黄雄的女儿出气，看不惯他临时出国换了主刀'], a: 0 },
    { q: '那张气球皮最后去了哪？', opts: ['被镊子从袋口夹出、洗净，混回杨小小挎包里那包气球皮', '跟输液袋一起扔进了隔壁值班室的垃圾桶', '冲进了隔壁值班室的洗手池下水道', '被刘光建捡走，和针筒一起锁进了保险箱'], a: 0 }
  ],
  sides: {},
  timeline: [
    ['之前', '和马明远有过一段，被逼去黑诊所打胎、拉黑', '私信挑唆肖翎，推荐黄雄进科', '发现丈夫出轨，争执中流产，引产时发生过气栓', '听信刘光建，以为父亲死于马明远的医疗事故', '女儿因换主刀病逝，自己也查出了病', '和杨小小分手、逼她打胎；即将接任主任'],
    ['上午·水下', '—', '—', '在船上等', '在 13.69 米处关掉他的氧气阀', '—', '潜水寻沉船，急升出水'],
    ['上午·船上', '—', '—', '托着他的头，用 30ml 针筒往耳后推了二十几毫升空气', '—', '—', '意识不清'],
    ['12:30', '记录穿刺：针筒里见微量气泡', '胸腔穿刺时让少量空气混入，开了 300ml 输液', '—', '—', '—', '胸腔穿刺'],
    ['12:40', '配药：倒掉 100ml 药液，往输液袋里塞气球皮，打进 100ml 空气', '穿刺做完', '在病房陪着', '在病房陪着', '—', '准备进高压氧舱'],
    ['12:55', '当众挂上输液，请大家出去时把针扎进气囊', '看着挂上输液，回办公室', '看着挂上输液，去楼下办住院手续，路上把纸巾包着的针筒扔进楼梯垃圾桶', '在病房里看着挂输液，随后被请出，在走廊守着', '—', '空气开始进入血管'],
    ['13:10', '在值班室', '13:12 去楼梯间，捡走纸巾裹着的针筒', '—', '在走廊', '用抹布糊住门口摄像头', '—'],
    ['13:20–13:28', '去西头厕所；回来时正撞见张思晏跑出来', '—', '办完手续回来，听肖翎说有个怪护士，进去发现面罩脱落，跑出来叫人', '看见戴口罩的“护士”进出病房，告诉张思晏', '穿楼下的护士服进病房拔氧气罩——13:25 机器已在报警', '13:25 血氧骤降、休克；13:27 面罩离开口鼻'],
    ['13:28 以后', '冲进病房，把针退回药液层；抢救时抱走输液袋，在值班室夹出气球皮洗净', '—', '按铃，回头看见杨小小在弄输液管', '看见杨小小抱着输液袋进了值班室', '还了护士服，拿着水盆抹布装作打水回来', '抢救无效死亡']
  ],
  endings: {
    yang: { title: '医者仁心', text: '杨小小没有哭。她说：“他让我去黑诊所的时候，跟我说‘别怕’。我在资料上也写了‘别怕’。”\n\n五个人，每个人都对马明远下过手，只有她那一袋空气走完了最后一步。可输液袋里的气球皮早被夹走洗净；没有尸检，袋子里查不出空气进过血管。那张气球皮混在一包道具里，谁也分不出是哪一张。\n\n你们知道了真相，却拿不出能定罪的证据。这是一桩无证之罪。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n那个人确实对马明远下过手，可要了他命的不是那一下。杨小小照常上班，挎包里那包气球皮，一张也没少。' },
    none: { title: '悬案', text: '你们没有给出答案。\n\n马明远的死被定为潜水意外引起的并发症。下个月，胸外科换了新主任。' }
  },
  epilogues: [
    { role: 'yang', text: () => '杨小小：她后来辞了职。那包气球皮，她一直留着。' },
    { role: 'liu', text: G => G.pub.includes('f_liu_conf') ? '刘光建：教唆、故意伤害，吊销执照。他终究没能坐上那把椅子。' : '刘光建：他如愿当上了科室主任。那支针筒的来历，他到最后也没说。' },
    { role: 'zhang', text: G => G.pub.includes('f_zhang_conf') ? '张思晏：她给自己申请了心理援助，把那盒针剂交了出去。' : '张思晏：她搬回了娘家，再没碰过针。' },
    { role: 'xiao', text: G => G.pub.includes('f_xiao_conf') ? '肖翎：她后来才知道，父亲死于自身的排异反应，和马明远无关。' : '肖翎：她退出了那个潜水群。' },
    { role: 'huang', text: G => G.pub.includes('f_huang_conf') ? '黄雄：他把女儿的照片放回钱包，去肿瘤科挂了号。' : '黄雄：他第二天照常来擦天花板，咳得比以前更厉害了。' }
  ],
  secrets: [
    { words: ['氧气阀'], ok: ['c_plan', 'f_xiao_conf', 'd_xiao'] },
    { words: ['针筒', '耳后', '针眼'], ok: ['c_safe', 'c_meds', 'f_zhang_conf', 'd_boat'] },
    { words: ['扮的护士', '护士是我', '拔了氧气罩', '拔他氧气罩', '假护士'], ok: ['f_huang_conf', 'd_nurse', 'd_huang'] },
    { words: ['女儿', '洋洋', '瓣膜'], ok: ['c_daughter', 'f_huang_conf'] },
    { words: ['出轨', '打胎', '流产', '黑诊所', '拉黑'], ok: ['c_affair', 'c_maphone', 'c_meds', 'f_zhang_affair', 'd_motive'] },
    { words: ['私信', '挑唆'], ok: ['c_weibo', 'f_liu_conf', 'f_xiao_conf', 'd_liu_boss'] },
    { words: ['气球', '套娃', '气囊', '镊子'], ok: ['c_balloon', 'c_video', 'd_trick'] },
    { words: ['倒掉', '量杯'], ok: ['c_sink', 'd_100'] },
    { words: ['气泡'], ok: ['c_tap', 'f_liu_conf', 'd_liu_harm'] }
  ]
});
