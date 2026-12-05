/* 双人探案《灵能侦探》：改编自百变大侦探两人本《灵能侦探》的复盘（text/ln_truth.txt）。
   原作两位玩家是私家侦探顾阳和灵能者洛叶，正好做成两位侦探：一个看物证，一个“看得见阴气”。
   要复原的是一辆“幽灵巴士”上每一个异象是怎么做出来的。
   游戏版改动（2026-12，见 text/ln_game.txt）：
   · 原作没写的物证补成线索：车顶固定机位录像 c_cam、停站监控 c_stop、空调压缩机 c_ac、开哥的随身包 c_kai_bag、
     彪子手机里女孩的消息 c_biao_girl（动机）、蛋仔和彪子的聊天 c_dan_chat、团团的工作群 c_tuan_phone、苏晴的笔记 c_su_note。
   · 时间：23:00 上车、23:40 停站；买车和发帖改到“三周前”（女孩一个月前出事，计划在那之后）。
   · 蛋仔晕车睁不开眼，不知道扶他的是谁，看了自己手机偷录的视频才知道是彪子；洛叶的记录里也不点名（太暗）。
   · 前排女孩的男伴不是嫌疑人，只在苏晴的证词里出现（他拉住了想上前质问开哥的苏晴）。 */
SC_ORDER.push('lingneng');
defineScript({
  id: 'lingneng', pair: true, title: '灵能侦探', sub: '吞噬主播的幽灵巴士', minutes: '30–45 分钟',
  blurb: '网红主播开哥带着团队直播“夜坐幽灵巴士”。车上冷得像冰窖，座位上映出不存在的人影，车窗外浮出血红的手印和字：“下车受死”。所有人都逃下了车，只有开哥死活不肯下——巴士开下悬崖，烧得只剩骨架。你们两人当晚也在车上：一个是侦探，一个看得见鬼。',
  victim: '开哥', victimId: 'kai', victimAlias: ['主播'], killer: 'biao', suspects: ['biao', 'tuan', 'dan', 'su'],
  crimeWord: '害死开哥的人', killerQ: '谁是害死开哥的人？',
  bgText: '一个月前，一个女孩从楼顶跳了下去。网上有人说，她生前被网红主播开哥骗得很惨。\n\n最近城里流传着“幽灵巴士”的传说：深夜的山路上会来一辆没有站牌的末班车，上了车中途不能下，司机不是人。开哥最信这些，也最爱拿这些涨粉。今晚 23:00，他带着摄像彪子、助理团团、搞笑担当蛋仔，坐上了这辆车直播。\n\n车上还有一位坐在前排的年轻女乘客和她的男伴，以及你们两个：受人委托跟踪开哥的私家侦探顾阳，和他那位“看得见”的搭档洛叶。',
  truth: 'ln_truth', truthGame: 'ln_game', nightTitle: '幽灵巴士上的四十分钟',
  whereQ: '车上出事的时候，你在什么位置、在干什么？', sawQ: '车上那些怪事，你看到了什么？', victimQ: '你和开哥是什么关系？',
  detBook: '幽灵巴士坠崖烧毁，主播开哥死在车里。所有人都说是“冤魂索命”。23:00 上车，23:40 停站，其余的人都下了车，只有开哥留在车上。\n\n你们两人分工：顾阳（侦探·甲）手里有委托档案、当晚的天气和事故调查；洛叶（侦探·乙）能感应阴气，也记下了车上每一件怪事的先后，还有直播画面。各自看到的不一样，要互相告诉对方——好几条推论要两人的档案合在一起才能成立。\n\n车上四个人里只有凶手会说谎；别人也许有不想说的事，会躲闪，但不会编造。\n\n要复原的是：这到底是不是灵异事件？车底的白烟、车里的寒冷、座位上的人影、窗外的血字、两次剧烈颤抖、团团变黑的指甲、黑暗里的笑声、烧光一切的大火，各自是怎么来的？开哥为什么死也不下车？害死他的人图的是什么？',
  dets: { det: { name: '顾阳', seal: '顾', title: '私家侦探' }, det2: { name: '洛叶', seal: '洛', title: '灵能者，顾阳的搭档' } },
  roles: {
    biao: { name: '彪子', seal: '彪', title: '开哥的摄像', color: '#6a4a3a', alias: ['彪哥', '摄像'], sex: 'm',
      intro: '彪子，给开哥扛机器的。今晚这事……我到现在腿还是软的。',
      voice: '高大沉默的摄像师，说话简短，提到开哥时语气冷淡；偶尔说“我就是个扛机器的”', dodge: ['这个我不知道。', '问我干什么。'] },
    tuan: { name: '团团', seal: '团', title: '开哥的助理', color: '#a05a7a', alias: [], sex: 'f',
      intro: '我是团团，开哥的助理……他最后看我的眼神，像看鬼一样。',
      voice: '娇小的女助理，说话带哭腔，委屈；紧张时会把手藏起来', dodge: ['我……我说不上来。', '别问我了。'] },
    dan: { name: '蛋仔', seal: '蛋', title: '直播的搞笑担当', color: '#a07a3a', alias: ['蛋哥'], sex: 'm',
      intro: '蛋仔！平时是逗大家笑的……今晚是真笑不出来了。',
      voice: '圆脸的胖小伙，话多，紧张时爱开玩笑掩饰，记事很细', dodge: ['这个……我说不上来。', '哎，别吓我。'] },
    su: { name: '苏晴', seal: '苏', title: '坐在前排的女乘客', color: '#4a6a8a', alias: ['苏小姐'], sex: 'f',
      intro: '苏晴。坐这班车的理由，我没义务告诉你们。',
      voice: '冷淡的年轻女人，话很少，盯着人看，提到开哥时咬字很重', dodge: ['与你们无关。', '我不想说。'] }
  },
  intros: {
    det: [
      { style: 'low', label: '温和', say: '我是顾阳，私家侦探。今晚我本来就在这辆车上——我只想把每一件怪事弄清楚。' },
      { style: 'strong', label: '威严', say: '顾阳。我不信鬼。车上发生的每一件事，都会有个解释。' },
      { style: 'mislead', label: '试探', say: '顾阳。我是受人之托来跟着开哥的——托我的人是谁，你们当中有人心里有数。' }],
    det2: [
      { style: 'low', label: '温和', say: '我是洛叶，顾阳的搭档。今晚车上的每一件怪事，我都按顺序记下来了。' },
      { style: 'strong', label: '较真', say: '洛叶。别拿冤魂当挡箭牌——这车上有没有鬼，我最清楚。' },
      { style: 'mislead', label: '试探', say: '洛叶。车上有个人身上带着阴气，我还没说是谁。' }],
    biao: [
      { style: 'low', label: '低调', say: '彪子，给开哥扛机器的。今晚这事……我到现在腿还是软的。' },
      { style: 'strong', label: '强势', say: '彪子。我就是个扛机器的，鬼要索命，也轮不到我头上。' },
      { style: 'mislead', label: '带点误导', say: '彪子。你们没看见吗？团团那指甲……开哥就是被她吓成那样的。', push: { tuan: 0.5 } }],
    tuan: [
      { style: 'low', label: '低调', say: '我是团团，开哥的助理……他最后看我的眼神，像看鬼一样。' },
      { style: 'strong', label: '强势', say: '我是团团。开哥最后说我被附身——我没有！谁再这么说，我跟谁急。' },
      { style: 'mislead', label: '带点误导', say: '我是团团……那么吓人的场面，前排那个女的居然一点都不怕。', push: { su: 0.5 } }],
    dan: [
      { style: 'low', label: '低调', say: '蛋仔！平时是逗大家笑的……今晚是真笑不出来了。' },
      { style: 'strong', label: '强势', say: '蛋仔。我晕车归晕车，车上的事我记得一清二楚，谁说错了我当场指出来。' },
      { style: 'low', label: '沉稳', say: '我是蛋仔。我知道的都会说，大家一起把事情弄清楚。' }],
    su: [
      { style: 'low', label: '低调', say: '苏晴。坐这班车的理由，我没义务告诉你们。' },
      { style: 'strong', label: '强势', say: '苏晴。开哥死了，我不难过。但那辆车跟我没关系。' },
      { style: 'mislead', label: '带点误导', say: '苏晴。要查，先查查开哥身边的人。', push: { biao: 0.5 } }]
  },
  idle: {
    biao: ['……这条山路，以后我是不会再走了。'],
    tuan: ['……我想回家。'],
    dan: ['我现在一闭眼就是满窗的手印……'],
    su: ['这么晚了，还要问多久？']
  },
  planCaption: '幽灵巴士 · 残骸与录像',
  plan: { walls: [[.03, .5, .97, .5]],
    rects: [[.03, .08, .22, .38, '车头·驾驶位'], [.27, .08, .22, .38, '前排'], [.51, .08, .22, .38, '中排'], [.75, .08, .22, .38, '后排'], [.03, .56, .45, .38, '崖下残骸'], [.52, .56, .45, .38, '录像与网络']] },
  planAreas: [[.27, .08, .49, .46, null, '前排：苏晴和她的同伴坐的位置。第二轮可以查她。']],
  spots: { c_dummy: [.14, .3], c_soap: [.62, .3], c_ink: [.86, .3], c_ice: [.16, .8], c_shavings: [.36, .8], c_video: [.64, .76], c_legend: [.86, .86] },
  clues: {
    /* 档案：甲（顾阳）三条、乙（洛叶）三条，要合起来看 */
    c_case: { r: 0, holder: 'det', title: '委托档案', text: '一个月前，有人匿名出钱请顾阳查开哥：查他和那个跳楼女孩的事。委托款的转账，追到一个叫苏晴的账户。' },
    c_weather: { r: 0, holder: 'det', title: '当晚的天气', text: '天气预报说要降温，实际并没有：当晚山上 6℃。可车上冷得人人哈白气，大家都说比车外还冷。' },
    c_fireinv: { r: 0, holder: 'det', title: '事故调查', text: '巴士烧得异常彻底，遥控、电路、车窗几乎都烧没了。消防说：大巴车没有助燃物，很难烧成这样。' },
    c_aura: { r: 0, holder: 'det2', title: '洛叶的感应', text: '车上没有凶灵，团团身上也什么都没有。只有前排那个女乘客身上有很淡的阴气——是一个月前沾上的，像是刚失去了很亲的人，不是附身。何况鬼物再凶，也放不出能烧毁一辆车的火。' },
    c_order: { r: 0, holder: 'det2', title: '洛叶记下的怪事顺序', text: '①23:00 上车就冷，车外白雾缭绕。②23:05 座位上映出人影。③23:10 有人把晕车的蛋仔扶到窗边靠着（太暗，没看清是谁），之后窗外显出淡红的“下车受死”，颜色很浅。④23:12 车剧烈一抖，字没了。⑤23:20 开哥握着团团的手安慰她，忽然惊叫，慌忙跟后排的人换了座位。⑥23:25 车里暖和起来，车又猛抖一阵，抖完满窗都是手印和血字。⑦23:27 黑暗里有人在笑。⑧23:40 停站，只开了前门。' },
    c_live: { r: 0, holder: 'det2', title: '洛叶：直播画面都拍到了', text: '直播镜头把每一个异象都拍下来了——车外的白雾、座位上的人影、窗外的血字和手印，都在画面里，不是谁眼花的幻觉。' },

    /* 第一轮现场 */
    c_dummy: { r: 1, title: '驾驶座的残骸', text: '驾驶座上烧剩的是一具假人的骨架和一个接收器，方向盘、油门、离合都连着电机。这辆车根本没有司机。' },
    c_soap: { r: 1, title: '车窗内侧', text: '一块没烧透的车窗内侧有一层干掉的白痕，形状像个坐着的人，摸上去滑滑的，像干掉的肥皂水。' },
    c_ink: { r: 1, title: '车窗外侧', text: '车窗外侧残片上有一层涂料，化验结果：热敏涂料，冷的时候透明，一捂热就慢慢变红。残片拼得出完整的一行：“下车受死吧”，旁边还有半个手印。' },
    c_ice: { r: 1, title: '车底的暗格', text: '车底焊了一个暗格，里面有干冰的残留。暗格是密封焊死的，只通车底，不通车厢。' },
    c_shavings: { r: 1, title: '车体夹层', text: '车壁夹层里烧剩大量细碎的木灰——是刨木花，无色无味，一点就着。' },
    c_video: { r: 1, title: '直播回放：空调与温度', text: '回看直播：头顶空调口一直在吹冷风，车厢里的温度计显示 2℃。' },
    c_legend: { r: 1, title: '“幽灵巴士”的传言', text: '网上最早的几条帖子：“中途不能下车”“司机不是人”。都是同一个新注册的账号发的，发帖时间是三周前，账号绑定的手机号尾号 0417。' },

    /* 第二轮：搜身 */
    c_crates: { r: 2, owner: 'biao', title: '彪子家楼下', text: '彪子家楼下的垃圾站里，堆着二十多个拆散的瓷器木箱，好几块木板被刨过。旁边扔着几张快递单：瓷器、热敏涂料、干冰，收件人彪子。', sus: { biao: 2.5 } },
    c_remote: { r: 2, owner: 'biao', title: '彪子的口袋', text: '彪子外套口袋里有一个巴掌大的遥控器，外壳被砸裂了，没烧过。按键上标着“门”“油”“离”“冷”。', sus: { biao: 2.5 } },
    c_biao_girl: { r: 2, owner: 'biao', title: '彪子的手机', text: '彪子手机里存着那个跳楼女孩的直播录屏。她出事前一晚给彪子发过消息：“彪哥，开哥说的那些都是骗我的吗？”彪子回：“别信他。”之后再没有回音。', sus: { biao: 1.5 } },
    c_nail: { r: 2, owner: 'tuan', title: '团团的美甲收据', text: '美容院收据：当天下午做了“温变指甲油”——冷的时候透明，热了会慢慢变深。指甲油只有一小瓶。', sus: { tuan: 1 } },
    c_tuan_phone: { r: 2, owner: 'tuan', title: '团团的工作群', text: '直播团队的工作群里，开哥一个月前发过一条：“那女孩的事，谁问都说不认识，别给我惹事。”' },
    c_dancam: { r: 2, owner: 'dan', title: '蛋仔的手机', text: '蛋仔架着手机偷录的花絮：23:10 彪子扶他靠窗时，彪子的手掌一直贴在他旁边的玻璃上，贴了很久。', sus: { biao: 1.5 } },
    c_dan_chat: { r: 2, owner: 'dan', title: '蛋仔和彪子的聊天', text: '女孩出事后没几天，彪子问蛋仔：“开哥最怕什么？”蛋仔回：“鬼呗，他走夜路都得开着直播壮胆。”', sus: { biao: 1 } },
    c_sister: { r: 2, owner: 'su', title: '苏晴的手机', text: '屏保是两个长得很像的女孩。相册里有很多偷拍开哥的照片，还有一张转账截图——收款人是顾阳的事务所。', sus: { su: 1 } },
    c_su_note: { r: 2, owner: 'su', title: '苏晴的笔记本', text: '一个月来开哥每一场直播的时间、地点。最后一页：“他直播预告说今晚去坐那辆‘幽灵巴士’。我也去。”', sus: { su: -0.5 } },
    /* 第二轮：现场深入（搜到直接公开） */
    c_bus: { r: 2, scene: true, title: '报废车场的记录', text: '报废车场的记录：三周前卖出一辆事故报废的大巴，买家留的电话尾号 0417，是彪子的号码。', sus: { biao: 2 } },
    c_ac: { r: 2, scene: true, title: '空调压缩机', text: '车尾的空调压缩机被改过：开关不在司机台上，接着一个无线接收器。' },
    c_cam: { r: 2, scene: true, title: '车顶固定机位的录像', text: '开哥另开的一路车顶固定机位，录像存在云端：23:12、23:25 两次猛抖之前，画面角落里的彪子都没在扛机器，一只手揣在兜里攥着什么。', sus: { biao: 1.5 } },
    c_stop: { r: 2, scene: true, title: '停站处的监控', text: '停站处路边的监控：23:40 众人下车后，彪子站在路边一直低头按兜里的东西；车门关上、巴士开走，他一眼都没回头。', sus: { biao: 1.5 } },
    c_kai_bag: { r: 2, scene: true, title: '开哥的随身包', text: '崖下找到开哥烧剩一半的随身包：一叠各家寺庙求来的护身符，一瓶安眠药，处方日期是一个月前。' }
  },
  facts: {
    f_biao_lie: { who: 'biao', title: '彪子：一直在后排拍，没碰过车窗', text: '彪子：我一直在后排扛着机器拍，从头到尾没碰过车窗，也没离开过座位' },
    f_biao_lean: { who: 'biao', title: '彪子：扶了蛋仔一把，手碰了玻璃', text: '彪子：我是扶了蛋仔一把，手碰了下玻璃——字是鬼写的，跟我没关系' },
    f_biao_bus: { who: 'biao', title: '彪子：不知道车哪来的', text: '彪子：这车是哪来的我哪知道，传言又不是我编的' },
    f_biao_buscrack: { who: 'biao', title: '彪子：报废大巴是我买的', text: '彪子：车……是我买的报废大巴，想拍个专题，早就转手了' },
    f_biao_kaisin: { who: 'biao', title: '彪子：跟那女孩不熟', text: '彪子：那是开哥自己的事，我跟那女孩不熟' },
    f_biao_girl: { who: 'biao', title: '彪子：女孩找过我', text: '彪子：……她找过我，问开哥说的是不是真的。我让她别信。我没拦住她' },
    f_biao_remote: { who: 'biao', title: '彪子：遥控器是捡的', text: '彪子：遥控器是下车时在座位底下捡的，我都不知道是干什么用的' },
    f_biao_frame: { who: 'biao', title: '彪子：团团被附身', text: '彪子：团团的指甲一下全黑了，开哥都吓坏了——要说附身，就是她' },
    f_tuan_nail: { who: 'tuan', t: '23:20', title: '团团：开哥看见我指甲黑了', text: '团团：23:20 左右，开哥握着我的手安慰我，突然盯着我的指甲像见了鬼，马上跟后排的人换了位子' },
    f_tuan_swap: { who: 'tuan', t: '23:20', title: '团团：跟开哥换位子的是彪子', text: '团团：23:20 跟开哥换位子的是彪子，他从后排坐到了我旁边' },
    f_tuan_salon: { who: 'tuan', title: '团团：那是温变美甲', text: '团团：那是我当天下午做的温变美甲，冷了透明、热了变深，就是觉得好玩' },
    f_dan_smoke: { who: 'dan', t: '23:00', title: '蛋仔：车底一直冒白烟', text: '蛋仔：23:00 一上车就看见车底一直冒白烟，跟电影里一模一样' },
    f_dan_hand: { who: 'dan', t: '23:10', title: '蛋仔：有人扶我靠窗，手撑着玻璃', text: '蛋仔：23:10 我晕车晕得睁不开眼，有人把我扶到窗边靠着，手一直撑在我旁边的玻璃上，然后窗外就出字了' },
    f_dan_lean: { who: 'dan', t: '23:10', title: '蛋仔：扶我的是彪哥', text: '蛋仔：看了我手机偷录的视频才知道，23:10 扶我靠窗的是彪哥，他的手掌一直贴在玻璃上' },
    f_dan_bump: { who: 'dan', t: '23:12', title: '蛋仔：车一抖我撞到顾侦探', text: '蛋仔：23:12 车第一次猛抖，我撞到了顾侦探，爬起来字已经没了', sus: { dan: 1 } },
    f_dan_warm: { who: 'dan', t: '23:25', title: '蛋仔：车里转暖，满窗手印', text: '蛋仔：23:25 开哥换完座位没多久，车里就不冷了，车又一阵猛抖，然后满窗都是手印' },
    f_dan_dream: { who: 'dan', title: '蛋仔：开哥天天做噩梦', text: '蛋仔：网上都骂开哥逼死了那个女孩，他那阵子天天做噩梦' },
    f_dan_door: { who: 'dan', t: '23:40', title: '蛋仔：停站开了前门，开哥不过来', text: '蛋仔：23:40 停站只开了前门，开哥缩在最后一排，怎么喊都不过来' },
    f_su_watch: { who: 'su', title: '苏晴：想上前质问，被同伴拉住', text: '苏晴：我坐前排，一直盯着他。我想过去当面问他，被同伴拉住了' },
    f_su_laugh: { who: 'su', t: '23:27', title: '苏晴：笑声是我', text: '苏晴：23:27 那个笑声是我。我妹妹就是那个跳楼的女孩，我以为是她回来了' },
    f_su_hire: { who: 'su', title: '苏晴：请顾阳的人是我', text: '苏晴：请顾阳查开哥的人是我。我上这班车是为了跟着他，可那辆车、那些字，跟我没关系' },
    f_su_sister: { who: 'su', title: '苏晴：妹妹说开哥骗了她', text: '苏晴：妹妹死前给我打过电话，哭着说开哥骗了她' },
    f_kai_last: { who: 'kai', t: '23:40', title: '开哥：团团被附身了，我不下', text: '开哥：“团团被附身了，她要引我下去！你们走，我不下！”（23:40 停站时的最后一句）', sus: { tuan: 0.5 } },
    d_real: { who: 'deduce', title: '不是灵异事件，是有人布置的', text: '推论：录像拍下了每个异象，鬼也放不出烧毁整辆车的火——这不是灵异事件，是有人布置的' },
    d_cold: { who: 'deduce', title: '有人故意把车里压冷', text: '推论：车外 6℃ 没降温，车里却只有 2℃、空调一直吹冷风——有人故意把车里压冷，让热敏涂料保持透明' },
    d_ink: { who: 'deduce', title: '血字是手掌捂出来的', text: '推论：字是在有人把手贴上车窗之后才显出来的，又浅、又少了个“吧”——是用手掌体温临时捂出来的' },
    d_shake: { who: 'deduce', title: '抖车是遥控的，为了遮住字的变化', text: '推论：车没有司机、靠遥控开；字消失、手印全现时，车都正好剧烈一抖——抖车是为了遮住字慢慢变化的过程' },
    d_shadow: { who: 'deduce', title: '人影是窗上涂层的投影', text: '推论：座位上的人影，是车窗内侧的人形涂层在路灯下投出来的' },
    d_smoke: { who: 'deduce', title: '白烟是暗格里的干冰', text: '推论：车底的白雾是暗格里的干冰，为了让车看着像传说里的幽灵巴士' },
    d_nail: { who: 'deduce', title: '团团的指甲是温变指甲油', text: '推论：团团涂的是温变指甲油，开哥握着她的手一捂就变深——她没被附身，开哥却吓得换了座位', sus: { tuan: -2 } },
    d_sister: { who: 'deduce', title: '苏晴是跳楼女孩的姐姐', text: '推论：前排的苏晴是跳楼女孩的姐姐，请顾阳查开哥的就是她', sus: { su: 1 } },
    d_laugh: { who: 'deduce', title: '笑声是苏晴，车不是她布置的', text: '推论：黑暗里的笑声是苏晴，她以为妹妹回来索命；她身上的阴气是一个月前沾的，不是附身，车也不是她布置的', sus: { su: -2.5 } },
    d_fire: { who: 'deduce', title: '大火是事先备好的', text: '推论：夹层里塞满了刨木花，大火是事先备好的——为了烧掉遥控、电路和车窗上的涂层' },
    d_fire2: { who: 'deduce', title: '刨花来自彪子家的木箱', text: '推论：夹层里的刨花，就是从彪子家楼下那些瓷器木箱上刨下来的', sus: { biao: 2.5 } },
    d_legend: { who: 'deduce', title: '传言和买车是同一个号码', text: '推论：造“幽灵巴士”传言的账号和买报废大巴的是同一个手机号，都在三周前——是彪子在给这辆车铺路', sus: { biao: 2.5 } },
    d_stay: { who: 'deduce', title: '开哥是自己不肯下车', text: '推论：开哥心里有鬼、又信鬼，认定团团被附身要引他下车——停站时前门开着，是他自己不肯下' },
    d_motive: { who: 'deduce', title: '彪子认定开哥骗死了女孩', text: '推论：跳楼的女孩生前找过彪子求证，彪子认定是开哥骗死了她——他有替她讨债的理由', sus: { biao: 2 } },
    d_biao: { who: 'deduce', title: '布置幽灵巴士的是彪子', text: '推论：买车、造传言、涂涂料、装遥控、塞刨花——布置幽灵巴士害死开哥的是彪子', sus: { biao: 4 } }
  },
  topics: [{ id: 'kaisin', q: '那个跳楼的女孩，和开哥有什么关系？' }, { id: 'remote', q: '彪子兜里那个遥控器，是怎么回事？', when: P => P.has('c_remote') }],
  topicScope: {
    where: '出事时他坐在车上哪个位置、换没换过座位、手在干什么',
    saw: '他看到的车上异象：白烟、寒冷、人影、血字、颤抖、笑声，以及开哥的反应',
    victim: '他和开哥的关系、对开哥的看法',
    kaisin: '一个月前跳楼的女孩和开哥之间的事、他自己和那个女孩认不认识',
    remote: '彪子口袋里搜出的那个遥控器：从哪来、按过没有、是干什么用的'
  },
  topicWords: { kaisin: /跳楼|那个女孩|跳楼的女孩|一个月前/, remote: /遥控/ },
  ans: {
    biao: {
      where: [
        { when: P => P.has('c_dancam') || P.has('f_dan_lean'), kind: 'crack', say: '我是扶了蛋仔一把，手碰了下玻璃——那又怎么样？字是鬼写的，跟我没关系。', reveal: ['f_biao_lean'] },
        { kind: 'lie', say: '我一直在后排扛着机器拍，从头到尾没碰过车窗，也没离开过座位。', reveal: ['f_biao_lie'] }],
      saw: [
        { when: P => P.has('c_bus'), kind: 'crack', say: '车……是我买的报废大巴，想拍个专题，早就转手了。后来怎么跑到这条路上，我不知道。', reveal: ['f_biao_buscrack'] },
        { kind: 'lie', say: '还能是什么？鬼呗。这车是哪来的我哪知道，传言又不是我编的。', reveal: ['f_biao_bus'] }],
      victim: [
        { when: P => P.has('d_biao'), kind: 'crack', say: '你们都查到这一步了，还要我说什么？他最怕鬼——我只是让他看见了鬼。' },
        { when: P => P.any('d_fire2', 'd_legend', 'd_motive'), kind: 'crack', say: '他给钱，我拍。他干过什么亏心事，你们去问那个女孩。' },
        { kind: 'truth', say: '我是他的摄像，跟了他两年。他给钱，我拍。' }],
      kaisin: [
        { when: P => P.has('c_biao_girl'), kind: 'crack', say: '她……她找过我，问开哥说的是不是真的。我让她别信。我没拦住她。', reveal: ['f_biao_girl'] },
        { kind: 'lie', say: '那是开哥自己的事，我跟那女孩不熟。', reveal: ['f_biao_kaisin'] }],
      remote: [
        { when: P => P.has('c_stop'), kind: 'crack', say: '按了几下又怎样？车门本来就要关，车本来就要开走。' },
        { kind: 'lie', say: '捡的。下车的时候在座位底下捡的，我都不知道是干什么用的。', reveal: ['f_biao_remote'] }]
    },
    tuan: {
      where: [
        { when: P => P.has('c_nail'), kind: 'truth', say: '那是我当天下午做的温变美甲，冷了透明、热了变深，就是觉得好玩。23:20 左右开哥握着我的手安慰我，突然盯着我的指甲像见了鬼，马上跟彪子换了位子——彪子从后排坐到了我旁边。', reveal: ['f_tuan_nail', 'f_tuan_salon', 'f_tuan_swap'] },
        { when: P => P.round === 2, kind: 'truth', say: '23:20 左右开哥握着我的手安慰我，突然盯着我的指甲像见了鬼，马上跟后排的人换了位子。跟他换的是彪子，彪子坐到了我旁边。', reveal: ['f_tuan_nail', 'f_tuan_swap'] },
        { kind: 'truth', say: '我坐在开哥旁边。23:20 左右他握着我的手安慰我，突然盯着我的指甲像见了鬼，马上跟后排的人换了位子。', reveal: ['f_tuan_nail'] }],
      saw: [{ kind: 'truth', say: '停站的时候开哥喊：“团团被附身了，她要引我下去！你们走，我不下！”……我没有，我真的没有。', reveal: ['f_kai_last'] }],
      victim: [{ kind: 'truth', say: '我是他的助理。他人……其实不怎么好，可罪不至死。' }],
      kaisin: [
        { when: P => P.has('c_tuan_phone'), kind: 'truth', say: '开哥在群里说过，那女孩的事谁问都说不认识……他自己心里是有鬼的。' },
        { kind: 'evade', say: '……开哥不让我们提这事。' }],
      remote: [{ kind: 'truth', say: '在车上我没见过那个遥控器……我一直缩在座位上。' }]
    },
    dan: {
      where: [
        { when: P => P.has('c_dancam'), kind: 'truth', say: '我看了自己手机偷录的那段才知道——23:10 扶我靠窗的是彪哥，他的手掌一直贴在玻璃上。我晕得睁不开眼，听见大家尖叫，窗外就出字了。23:12 车一猛抖，我撞到顾侦探身上，爬起来字就没了。', reveal: ['f_dan_lean', 'f_dan_hand', 'f_dan_bump'] },
        { kind: 'truth', say: '23:10 我晕车晕得睁不开眼，有人把我扶到窗边靠着，手一直撑在我旁边的玻璃上，然后窗外就出字了。23:12 车第一次猛抖，我撞到了顾侦探，爬起来字已经没了。', reveal: ['f_dan_hand', 'f_dan_bump'] }],
      saw: [{ kind: 'truth', say: '23:25 开哥换完座位没多久，车里就不冷了，车又一阵猛抖，然后满窗都是手印。我当时差点尿裤子。', reveal: ['f_dan_warm'] }],
      victim: [{ kind: 'truth', say: '我跟开哥混饭吃的。他胆子其实特别小，最信这些。' }],
      kaisin: [{ kind: 'truth', say: '网上都在骂开哥，说那女孩是被他逼死的。开哥那阵子天天做噩梦。', reveal: ['f_dan_dream'] }],
      remote: [{ kind: 'truth', say: '车上没见过。彪哥兜里揣着什么，我哪知道。' }]
    },
    su: {
      where: [
        { when: P => P.brk('su', 'victim') || P.brk('su', 'saw'), kind: 'truth', say: '我坐前排，一直盯着他。我想过去当面问他，被同伴拉住了。', reveal: ['f_su_watch'] },
        { kind: 'evade', say: '我坐前排。别的不想说。' }],
      saw: [
        { when: P => P.brk('su', 'saw'), kind: 'truth', say: '……23:27 那个笑声是我。我妹妹就是那个跳楼的女孩。我以为是她回来了。', reveal: ['f_su_laugh'] },
        { kind: 'evade', say: '和你们看到的差不多。' }],
      victim: [
        { when: P => P.brk('su', 'victim') || P.brk('su', 'saw'), kind: 'truth', say: '请顾阳查开哥的人是我。我上这班车是为了跟着他，可那辆车、那些字，跟我没关系。', reveal: ['f_su_hire'] },
        { kind: 'evade', say: '……我知道他是谁。别的不想说。' }],
      kaisin: [
        { when: P => P.brk('su', 'saw') || P.brk('su', 'kaisin'), kind: 'truth', say: '她是我妹妹。她死之前给我打过电话，哭着说开哥骗了她。', reveal: ['f_su_sister'] },
        { kind: 'evade', say: '……我不想提她。' }],
      remote: [{ kind: 'truth', say: '车上我没注意到那东西。' }]
    }
  },
  about: {
    'biao:tuan': '她？胆子小，就会哭。指甲黑成那样，谁知道怎么回事。',
    'biao:dan': '蛋仔话多，人不坏。',
    'biao:su': '前排坐着的，我没注意。',
    'tuan:biao': '彪哥话少，跟了开哥两年，开哥骂他他也不吭声。',
    'tuan:dan': '蛋仔人挺好的，一路都在逗我……今晚他也吓坏了。',
    'tuan:su': '前排那个女的？我不认识她。她一直盯着开哥看，怪吓人的。',
    'dan:biao': '彪哥人闷，机器扛得稳。最近老一个人往外跑，问他也不说。',
    'dan:tuan': '团团胆子小，今晚哭了一路。她要是被附身，我就是如来佛。',
    'dan:su': '前排那位？不认识。她上车就盯着开哥，我还以为是粉丝。',
    'su:biao': '我只盯着开哥，他身边的人我没注意。',
    'su:tuan': '我只盯着开哥，他身边的人我没注意。',
    'su:dan': '我只盯着开哥，他身边的人我没注意。'
  },
  show: {
    biao: {
      c_remote: { say: '捡的。下车的时候在座位底下捡的，我都不知道是干什么用的。', reveal: ['f_biao_remote'] },
      c_crates: { say: '我买点瓷器摆家里，犯法？' },
      c_dancam: { say: '我扶他一把，手放哪儿还要报备？' },
      c_bus: { say: '……车是我买的，想拍个专题，早就转手了。', reveal: ['f_biao_buscrack'] },
      c_legend: { say: '网上的帖子跟我有什么关系。' },
      c_cam: { say: '手揣兜里取暖，不行？' },
      c_shavings: { say: '烧剩的木头渣子，你们也能编出花来。' },
      c_stop: { say: '下了车腿软，站那儿缓缓，不行？' },
      c_dan_chat: { say: '随口一问。谁不知道开哥怕鬼。' },
      c_biao_girl: { say: '……', brk: ['kaisin'] },
      d_ink: { say: '体温？你们编故事比开哥还会。' }
    },
    tuan: {
      c_nail: { say: '这是我下午做的温变美甲，冷了透明、热了变深……我就是觉得好玩，谁知道开哥会吓成那样。', reveal: ['f_tuan_salon'] },
      f_biao_frame: { say: '你胡说！那是温变美甲，冷了透明热了变深，你天天跟着我们拍，你会不知道？', reveal: ['f_tuan_salon'] },
      d_nail: { say: '……所以开哥是被我的指甲吓的？他到死都以为我要害他。' },
      f_kai_last: { say: '我真的没有引他下车……我只想让他快点跟大家走。' },
      c_tuan_phone: { say: '……开哥让我们谁都别提那个女孩。' }
    },
    dan: {
      c_dancam: { say: '这是我架着手机偷录的花絮，还没来得及看……你看，扶我的是彪哥，他的手掌一直按在玻璃上，按了好久。', reveal: ['f_dan_lean'] },
      f_biao_lie: { when: P => P.has('c_dancam'), say: '彪哥你说啥呢？视频里扶我的就是你啊。' },
      c_dan_chat: { say: '彪哥那会儿问我开哥最怕什么，我说鬼呗……我哪知道他问这个干嘛。' }
    },
    su: {
      c_case: { say: '……', brk: ['victim'] },
      c_sister: { say: '……', brk: ['saw', 'kaisin'] },
      c_su_note: { say: '我跟了他一个月。今晚这班车，是他自己在直播预告里说要坐的。' }
    }
  },
  contra: [
    { a: 'f_biao_lie', b: 'c_dancam', who: 'biao', add: 2.5, by: ['dan', 'tuan'], say: '你没碰过车窗？视频里你的手掌整个贴在玻璃上！' },
    { a: 'f_biao_lie', b: 'f_dan_lean', who: 'biao', add: 2, by: ['dan', 'tuan'], say: '彪哥，扶我靠窗、手一直按在玻璃上的就是你啊。' },
    { a: 'f_biao_lie', b: 'f_tuan_swap', who: 'biao', add: 1.5, by: ['tuan', 'dan'], say: '你说你一直没离开座位，可开哥是跟你换的位子，你坐到了我旁边。' },
    { a: 'f_biao_lie', b: 'c_cam', who: 'biao', add: 1.5, by: ['su', 'dan'], say: '固定机位拍得清清楚楚：两次抖车前你都没在扛机器，手揣在兜里。' },
    { a: 'f_biao_bus', b: 'c_bus', who: 'biao', add: 2.5, by: ['dan', 'su'], say: '买那辆报废大巴留的电话就是你的，你说不知道车是哪来的？' },
    { a: 'f_biao_bus', b: 'd_legend', who: 'biao', add: 1.5, by: ['su', 'dan'], say: '发传言的账号绑的就是你的手机号，你说传言不是你编的？' },
    { a: 'f_biao_kaisin', b: 'c_biao_girl', who: 'biao', add: 2, by: ['su', 'tuan'], say: '不熟？她出事前一晚还在问你开哥是不是骗她。' },
    { a: 'f_biao_remote', b: 'c_stop', who: 'biao', add: 2, by: ['tuan', 'su'], say: '不知道是干什么用的？那你下了车一直按它干什么——车门一关，车就开走了。' },
    { a: 'f_biao_frame', b: 'f_tuan_salon', who: 'biao', add: 1, by: ['tuan', 'dan'], say: '那是我下午做的温变美甲，你天天跟着我们，你会不知道？' }
  ],
  links: [
    { a: 'c_live', b: 'c_fireinv', reveal: ['d_real'] },
    { a: 'c_fireinv', b: 'c_aura', reveal: ['d_real'] },
    { a: 'c_weather', b: 'c_order', reveal: ['d_cold'] },
    { a: 'c_weather', b: 'c_video', reveal: ['d_cold'] },
    { a: 'c_weather', b: 'c_ac', reveal: ['d_cold'] },
    { a: 'c_remote', b: 'c_video', reveal: ['d_cold'] },
    { a: 'c_ink', b: 'c_order', reveal: ['d_ink'] },
    { a: 'c_ink', b: 'f_dan_hand', reveal: ['d_ink'], by: ['tuan', 'su'] },
    { a: 'c_dummy', b: 'c_order', reveal: ['d_shake'] },
    { a: 'c_remote', b: 'c_dummy', reveal: ['d_shake'] },
    { a: 'c_cam', b: 'c_dummy', reveal: ['d_shake'] },
    { a: 'c_soap', b: 'c_order', reveal: ['d_shadow'] },
    { a: 'c_soap', b: 'c_live', reveal: ['d_shadow'] },
    { a: 'c_ice', b: 'f_dan_smoke', reveal: ['d_smoke'], by: ['tuan', 'su'] },
    { a: 'c_ice', b: 'c_live', reveal: ['d_smoke'] },
    { a: 'c_nail', b: 'f_tuan_nail', reveal: ['d_nail'] },
    { a: 'c_nail', b: 'c_order', reveal: ['d_nail'] },
    { a: 'f_tuan_salon', b: 'f_tuan_nail', reveal: ['d_nail'], by: ['dan', 'su'] },
    { a: 'c_case', b: 'c_aura', reveal: ['d_sister'] },
    { a: 'c_case', b: 'c_sister', reveal: ['d_sister'] },
    { a: 'f_su_laugh', b: 'c_aura', reveal: ['d_laugh'] },
    { a: 'f_su_laugh', b: 'c_su_note', reveal: ['d_laugh'] },
    { a: 'c_shavings', b: 'c_fireinv', reveal: ['d_fire'] },
    { a: 'c_shavings', b: 'd_real', reveal: ['d_fire'] },
    { a: 'c_shavings', b: 'c_crates', reveal: ['d_fire2'] },
    { a: 'd_fire', b: 'c_crates', reveal: ['d_fire2'] },
    { a: 'c_legend', b: 'c_bus', reveal: ['d_legend'] },
    { a: 'c_legend', b: 'f_biao_buscrack', reveal: ['d_legend'] },
    { a: 'f_kai_last', b: 'f_dan_dream', reveal: ['d_stay'] },
    { a: 'f_kai_last', b: 'f_dan_door', reveal: ['d_stay'] },
    { a: 'f_kai_last', b: 'c_kai_bag', reveal: ['d_stay'] },
    { a: 'c_biao_girl', b: 'f_su_sister', reveal: ['d_motive'] },
    { a: 'c_biao_girl', b: 'd_sister', reveal: ['d_motive'] },
    { a: 'f_biao_girl', b: 'f_dan_dream', reveal: ['d_motive'] },
    { a: 'c_remote', b: 'd_legend', reveal: ['d_biao'], say: false },
    { a: 'd_fire2', b: 'd_legend', reveal: ['d_biao'], say: false },
    { a: 'c_remote', b: 'd_fire2', reveal: ['d_biao'], say: false }
  ],
  talk: [
    { id: 'o1', who: 'dan', say: '那车开着开着，底下就一直冒白烟，跟电影里一模一样……', reveal: ['f_dan_smoke'] },
    { id: 'o2', who: 'tuan', say: '车里冷得要命，我哈气都是白的。' },
    { id: 'o3', who: 'dan', say: '停站那会儿只开了前门，开哥缩在最后一排，怎么喊都不过来。', reveal: ['f_dan_door'] },
    { id: 'o4', who: 'su', ask: { to: 'biao', topic: 'kaisin' } },
    { id: 'p1', r: 2, when: P => P.has('c_sister') && !P.brk('su', 'saw'), who: ['dan', 'tuan'], show: { to: 'su', id: 'c_sister' } },
    { id: 'p2', r: 2, when: P => P.has('c_ink', 'f_dan_hand') && !P.has('d_ink'), who: ['tuan', 'su'], say: '涂料一捂热就变红……扶蛋仔的那个人，手一直撑在玻璃上。', reveal: ['d_ink'] },
    { id: 'p4', r: 2, when: P => P.has('c_remote') && !P.has('f_biao_remote'), who: ['dan', 'tuan'], show: { to: 'biao', id: 'c_remote' } },
    { id: 'p5', r: 2, when: P => P.has('c_crates'), who: ['su', 'dan'], show: { to: 'biao', id: 'c_crates' } },
    { id: 'p6', r: 2, when: P => P.has('c_stop'), who: ['tuan', 'su'], show: { to: 'biao', id: 'c_stop' } },
    { id: 'p7', r: 2, when: P => P.has('f_biao_frame') && !P.has('f_tuan_salon'), who: 'tuan', say: '你胡说！那是我下午做的温变美甲，冷了透明、热了变深，你天天跟着我们拍，你会不知道？', reveal: ['f_tuan_salon'] },
    { id: 'p8', r: 2, when: P => P.has('c_dan_chat'), who: 'dan', show: { to: 'biao', id: 'c_dan_chat' } }
  ],
  rebut: [
    { cut: 'd_fire2', say: '我网购点瓷器犯法吗？木箱谁家没有？', counter: '二十多个箱子，好几块木板被刨过；车壁夹层里烧剩的正是刨木花。', counterWhen: P => P.has('c_shavings') },
    { cut: 'd_legend', say: '号码是我的又怎样？谁都能拿别人的号去注册。', counter: '买车留的是你的号，发帖绑的也是你的号，还都在三周前——哪有这么巧？', counterWhen: P => P.has('c_bus') }
  ],
  frame: { say: '你们没看见吗？团团的指甲一下全黑了，开哥都吓坏了——要说附身，就是她。', reveal: ['f_biao_frame'], push: { tuan: 2 } },
  questions: [
    { q: '这是灵异事件吗？', opts: ['不是，是有人布置的', '是，跳楼女孩的冤魂索命', '是，团团被附身了', '有人布置，也真有冤魂'], a: 0 },
    { q: '第一次出现的那行血字是怎么来的？', opts: ['有人用手掌贴着玻璃把热敏涂料捂热', '车里一转暖，涂料自己显了色', '团团的温变指甲油蹭到了玻璃上', '玻璃夹层里藏着红色灯带'], a: 0 },
    { q: '车里为什么比车外还冷？', opts: ['有人遥控空调制冷，压住涂料不显色', '车底暗格里的干冰漏进了车厢', '车窗关不严，山风灌了进来', '车上真有阴气'], a: 0 },
    { q: '座位上的人影是怎么来的？', opts: ['车窗内侧的人形涂层被路灯投到座位上', '有人提前在车上装了投影仪', '苏晴的同伴蹲在座位后面', '直播镜头反光造成的错觉'], a: 0 },
    { q: '车为什么两次剧烈颤抖？', opts: ['有人遥控离合和油门，遮住字的变化', '车胎被石头扎爆了', '蛋仔晕车撞到人，带得车一晃', '山路上碾到了石头'], a: 0 },
    { q: '团团的指甲为什么变黑？', opts: ['温变指甲油被开哥的手心捂热了', '车窗上的热敏涂料蹭到了她手上', '车里太冷，指甲冻得发紫', '她真的被附身了'], a: 0 },
    { q: '黑暗里的笑声是谁？', opts: ['苏晴，她以为妹妹回来索命', '团团，吓得又哭又笑', '布置这一切的人，看计划得逞', '直播间里放的音效'], a: 0 },
    { q: '车底为什么一直冒白烟？', opts: ['暗格里放了干冰，造幽灵巴士的气氛', '发动机过热冒的烟', '山里起了夜雾', '空调排出的冷凝水汽'], a: 0 },
    { q: '巴士为什么烧得那么干净？', opts: ['夹层里塞满了木箱刨成的刨木花', '团团那瓶指甲油洒在了座椅上', '车底的干冰助燃', '油箱漏油起火'], a: 0 },
    { q: '开哥为什么死也不肯下车？', opts: ['心虚信鬼，认定团团被附身要引他下车', '车门被遥控锁死，他下不去', '他想把这场直播做完', '他吓晕在了座位上'], a: 0 },
    { q: '凶手为什么要这样对付开哥？', opts: ['认定开哥骗死了那个女孩，替她讨债', '开哥拖欠工资不给', '想拍一段爆红的灵异直播', '受了苏晴的雇佣'], a: 0 }
  ],
  sides: {},
  timeline: [
    ['三周前', '买下报废大巴改成遥控驾驶，涂涂层、焊干冰暗格、塞刨花；发帖造“幽灵巴士”传言', '—', '—', '跟踪开哥', '—'],
    ['一个月前', '女孩出事前一晚找他求证，他回“别信他”', '—', '—', '妹妹跳楼；出钱请顾阳查开哥', '和女孩有纠葛，事后天天做噩梦'],
    ['当天下午', '—', '做了温变美甲', '—', '—', '—'],
    ['23:00', '遥控空调制冷，压住涂料；车底干冰冒白雾', '坐开哥旁边', '晕车', '坐前排盯着开哥', '开直播'],
    ['23:05', '—', '—', '—', '—', '被座位上的人影吓到'],
    ['23:10', '扶蛋仔靠窗，手掌捂热涂料，显出“下车受死”', '—', '被扶到窗边，手机偷录花絮', '—', '吓坏了'],
    ['23:12', '遥控抖车，字随即褪去', '—', '撞到顾阳', '—', '—'],
    ['23:20', '和开哥换了座位，坐到团团旁边', '被开哥握着手，指甲变深', '—', '—', '以为团团被附身，躲到后排'],
    ['23:25', '停掉制冷，车里转暖；再遥控猛抖，手印血字全现', '—', '—', '—', '—'],
    ['23:27', '—', '—', '—', '看到满窗血字，笑出了声', '—'],
    ['23:40', '跟众人下车，在路边按遥控让巴士关门开走', '下车', '下车', '下车（被同伴拉着）', '不肯下车，随车坠崖烧死']
  ],
  endings: {
    biao: { title: '幽灵巴士', text: '彪子没再辩解。他只说了一句：“他最怕鬼，我就让他见鬼。”\n\n警方找到了巴士的改造记录，车上少了避震器，到处是遥控改装的痕迹。他手机里那条消息一直没删：“彪哥，开哥说的那些都是骗我的吗？”\n\n“吞噬主播的幽灵巴士”没能成为都市传说。它只是一个人，用三周时间，替一个他没能拦住的女孩讨了债。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n证据不足，一个月后人被放了出来。“吞噬主播的幽灵巴士”在网上越传越玄，每到深夜，总有人去山路上等那班车。' },
    none: { title: '悬案', text: '你们没有给出答案。\n\n洛叶说，那条山路上什么都没有。顾阳说，那才是最可怕的。' }
  },
  epilogues: [
    { role: 'su', text: G => G.pub.includes('f_su_laugh') ? '苏晴：她把头像换成了妹妹的照片。委托费，她坚持付完了。' : '苏晴：她下车后就消失了，委托款照常到账。' },
    { role: 'tuan', text: () => '团团：她把那瓶温变指甲油扔了，再也没做过美甲。' },
    { role: 'dan', text: () => '蛋仔：他退出了直播圈，开了家小吃店，再也不讲鬼故事。' }
  ],
  secrets: [
    { words: ['遥控', '刨花', '刨木花', '热敏', '干冰'], ok: ['c_remote', 'c_crates', 'c_ink', 'c_ice', 'c_shavings', 'c_ac', 'd_ink', 'd_fire', 'd_cold', 'd_shake', 'd_smoke'] },
    { words: ['妹妹', '姐姐', '委托', '雇', '事务所'], ok: ['c_sister', 'c_case', 'f_su_laugh', 'f_su_hire', 'f_su_sister', 'd_sister', 'd_laugh'] },
    { words: ['报废', '改装', '买的车'], ok: ['c_bus', 'f_biao_buscrack', 'd_legend', 'd_biao'] },
    { words: ['木箱', '瓷器'], ok: ['c_crates', 'd_fire2'] },
    { words: ['肥皂', '人形涂层'], ok: ['c_soap', 'd_shadow'] },
    { words: ['温变', '指甲油'], ok: ['c_nail', 'f_tuan_salon', 'd_nail'] }
  ],
  confess: /(车|巴士|遥控器?|涂料|传言|帖子|刨花|字)[^，。！？]{0,4}是我(改|发|弄|涂|放|捂|写)|我(改|遥控|涂|捂|布置)(的|了)|(?<!不)是我(杀|害死|干的)|(?<!不是)我(杀了|害死了)/
});
