/* 双人探案《连体》：改编自百变大侦探两人本《连体》的复盘（text/lt_truth.txt，原作参考）。原作两位玩家扮演一对“连体姐妹”，
   游戏里改成两位侦探来查；“小庄和小乔是什么”保留成一道题。凶手本杰明在三名相关人里，会说谎。
   游戏版复盘见 text/lt_game.txt（truthGame）。
   补出来的线索（原作没有、为了游戏里能推）：乙的毒理/药店记录、邻居走访、本杰明的借债；塔拉没上锁的抽屉（本杰明的毒从哪来）；
   婴儿车被子下的双头娃娃（第二轮掀开）；佛才德泡着血水的衬衫。2026-12 按 audit/lianti.md 改过一轮。 */
SC_ORDER.push('lianti');
defineScript({
  id: 'lianti', pair: true, title: '连体', sub: '合租屋里的分尸案', minutes: '30–45 分钟',
  blurb: '一栋合租的老房子里，房客法尔死在书房，头和四肢都不见了。女房东塔拉、法尔的弟弟本杰明、楼上的漫画家佛才德都在家。塔拉总说她有两个女儿，小庄和小乔，做饭时也要背着她们。毒是谁下的、尸体是谁砍的、头去了哪——你们两个得一件一件拼回来。',
  victim: '法尔', victimId: 'fal', victimAlias: ['法尔先生'], killer: 'ben', suspects: ['tara', 'ben', 'fo'],
  crimeWord: '毒死法尔的人', nightTitle: '从下午到半夜', truthGame: 'lt_game',
  bgText: '一栋三层的合租老房子。房东塔拉独自住在二楼，她总说自己有两个女儿，小庄和小乔，做饭时也要背着她们，平时放在卧室的婴儿车里，谁也不让碰。她的男朋友法尔半年前搬进来，没多久，法尔的弟弟本杰明也住进了二楼。三楼书房隔壁，住着沉默寡言的漫画家佛才德。\n\n昨天夜里，法尔死在书房。今天早上，你们两位侦探被派来接手这个案子。',
  truth: 'lt_truth',
  whereQ: '昨天下午到晚上你都在做什么？', sawQ: '昨天你在屋里看到或听到了什么？', victimQ: '你和法尔是什么关系？',
  detBook: '昨天夜里，房客法尔死在三楼书房。今早发现时，尸体的头和四肢都不见了，地上有一只摔碎的杯子。\n\n你们是两位搭档。温衡拿着法医报告、红酒化验单、保险单和警方旧档案；舒岚拿着毒理专家和药店的说明、“套娃”小组的调查、邻居的走访笔录和本杰明的借债情况。一个人看不全：好几条关键的推论，要甲手里的一条加上乙手里的一条才推得出来，记得「告诉搭档」。\n\n屋里还有三个人：房东塔拉、法尔的弟弟本杰明、漫画家佛才德。他们当中只有毒死法尔的人会说谎——别人也许干过见不得人的事，会隐瞒、回避，但不会编造。\n\n要复原的不只是“谁毒死了他”：\n1. 毒是怎么进他身体的？\n2. 毒是什么时候进去的？\n3. 餐桌上那杯毒酒为什么没毒死他？\n4. 尸体是谁砍的，为什么？\n5. 他的头在哪？\n6. 塔拉对法尔做过什么？\n7. 塔拉的“女儿们”小庄和小乔，到底是什么？\n8. 凶手的动机是什么？',
  dets: { det: { name: '温衡', seal: '温', title: '负责尸检、化验和案卷', sex: 'm' }, det2: { name: '舒岚', seal: '舒', title: '负责走访和背景调查', sex: 'f' } },
  roles: {
    tara: { name: '塔拉', seal: '塔', sex: 'f', title: '房东，法尔的女朋友', color: '#8a4a6a', alias: ['房东'],
      intro: '我是塔拉，这是我的房子。法尔……是我的男朋友。我的两个女儿小庄和小乔也在，我得一直陪着她们。',
      voice: '温柔得有点怪的女人，说话轻声细语，常提到“我的女儿们”，提到法尔时又爱又恨', dodge: ['这个……我不太想说。', '这个……我得先问问小庄。'] },
    ben: { name: '本杰明', seal: '本', sex: 'm', title: '法尔的弟弟', color: '#a04848', alias: ['弟弟'],
      intro: '我是本杰明，法尔的弟弟。我哥……我到现在都不敢相信。昨天我一整天都在家。',
      voice: '瘦削的年轻人，说话快、偶尔吸鼻子，有点神经质，提到哥哥时装得很悲伤', dodge: ['我不知道。', '你们问这个干嘛？'] },
    fo: { name: '佛才德', seal: '佛', sex: 'm', title: '住书房隔壁的漫画家', color: '#4a5d7a', alias: ['漫画家'], protects: ['tara'],
      intro: '佛才德，画漫画的。我住书房隔壁。别的不想多说。',
      voice: '孤僻的漫画家，话少、声音低，回避眼神，提到塔拉时会停顿', dodge: ['……不关我的事。', '（低头看着自己的手）……我不想说。'] }
  },
  intros: {
    det: [
      { style: 'low', label: '温和', say: '我是温衡，负责尸检和化验。大家别紧张，我们只想把昨晚的事一件一件弄清楚。' },
      { style: 'strong', label: '威严', say: '我是温衡。尸体会说话——谁的话和尸检对不上，我一眼就看得出来。' },
      { style: 'mislead', label: '试探', say: '我是温衡。来之前我已经看过化验单了。你们当中有人，知道的比说出来的多。' }],
    det2: [
      { style: 'low', label: '温和', say: '我是舒岚，跑走访和背景的。大家想起什么细节，随时跟我说。' },
      { style: 'strong', label: '较真', say: '我是舒岚。这屋里每个人的来历我都查过，前后对不上的，我会当面问。' },
      { style: 'mislead', label: '试探', say: '我是舒岚。我手上有一份走访笔录——有人昨天做的事，邻居看见了。' }],
    tara: [
      { style: 'low', label: '低调', say: '我是塔拉，这是我的房子。法尔……是我的男朋友。我的两个女儿小庄和小乔也在，我得一直陪着她们。' },
      { style: 'strong', label: '强势', say: '我是塔拉，这栋房子是我的。你们想问什么就问吧，只是别吵到我的女儿们。' },
      { style: 'mislead', label: '带点误导', say: '我是塔拉。这屋里每个人都有自己的秘密……我也有。' }],
    ben: [
      { style: 'low', label: '低调', say: '我是本杰明，法尔的弟弟。我哥……我到现在都不敢相信。昨天我一整天都在家。' },
      { style: 'strong', label: '强势', say: '我是本杰明，死的是我亲哥。谁要是敢往我身上泼脏水，我跟他没完。' },
      { style: 'mislead', label: '带点误导', say: '我是本杰明。我就提一句：塔拉跟我哥最近老吵架，她那些“女儿”……你们自己去看吧。', push: { tara: 0.5 } }],
    fo: [
      { style: 'low', label: '低调', say: '佛才德，画漫画的。我住书房隔壁。别的不想多说。' },
      { style: 'strong', label: '强势', say: '佛才德。我住书房隔壁，墙很薄。要问就问，我不爱绕弯子。' },
      { style: 'mislead', label: '带点误导', say: '佛才德。……这屋里有人比我更清楚昨天下午楼下出了什么事。', push: { ben: 0.5 } }]
  },
  planCaption: '合租老房子 · 昨夜',
  plan: { walls: [[.03, .35, .97, .35], [.03, .67, .97, .67]],
    rects: [[.12, .05, .42, .27, '书房'], [.57, .05, .4, .27, '佛才德的房间'], [.12, .38, .42, .26, '塔拉的卧室'], [.57, .38, .4, .26, '本杰明的房间'], [.12, .7, .42, .26, '餐厅'], [.57, .7, .4, .26, '厨房']],
    labels: [[.06, .2, '三楼', 12], [.06, .52, '二楼', 12], [.06, .84, '一楼', 12]] },
  spots: { c_study: [.33, .2], c_dolls: [.33, .53], c_glass: [.33, .85], c_kitchen: [.68, .84], c_fridge: [.88, .84] },
  planAreas: [
    [.57, .05, .97, .32, null, '佛才德的房间：门关着。第二轮可以搜他的身和屋子。'],
    [.57, .38, .97, .64, null, '本杰明的房间：门关着。第二轮可以搜他的身和屋子。']
  ],
  clues: {
    /* 侦探·甲（温衡）的档案 */
    c_autopsy: { r: 0, holder: 'det', title: '法医报告', text: '死者法尔，中毒死亡，死亡时间约昨晚 22:55。胃部被烧伤穿孔；口腔和食管完好，没有烧伤和腐蚀。胃里另有少量铅，量不致命。头和四肢是死后才砍下的：砍口整齐，是厚背的重刀一刀一刀剁的，断口出血很少。' },
    c_wine: { r: 0, holder: 'det', title: '红酒化验单', text: '餐桌上那杯红酒里检出紫色粉末，是锇酸钾。酒倒得齐着杯口，杯沿干干净净，没有唇印。' },
    c_policy: { r: 0, holder: 'det', title: '人身保险单', text: '法尔两个月前买了一份高额人身保险，受益人是他的弟弟本杰明。' },
    c_record: { r: 0, holder: 'det', title: '法尔的底细', text: '警方旧档案：法尔多次被女性报案，说他谈恋爱骗钱，都因证据不足没有立案。这半年塔拉的房子、开销，都是她在出。' },
    /* 侦探·乙（舒岚）的档案 */
    c_toxin: { r: 0, holder: 'det2', title: '毒理专家和药店的说明', text: '毒理专家：锇酸钾碰到口腔、食管会立刻烧伤腐蚀，一进胃就发作。药店：法尔常吃的那种补肾胶囊是明胶壳，吞下去大约十分钟才在胃里化开。' },
    c_group: { r: 0, holder: 'det2', title: '“套娃互助小组”', text: '塔拉和佛才德几年前都参加过一个叫“套娃”的心理互助小组。塔拉当时已经是讲师，常给新人上课。佛才德是半年前看到塔拉的招租启事才搬来的——他稿费不少，本不需要合租。' },
    c_visit: { r: 0, holder: 'det2', title: '邻居的走访笔录', text: '对面楼的邻居：昨天下午三点来钟，塔拉和法尔一起出的门，傍晚才回来。晚饭后隔着窗，看见塔拉站在餐桌边，往一只酒杯里撒了点什么。' },
    c_debt: { r: 0, holder: 'det2', title: '本杰明的借债', text: '走访：本杰明这两个月找好几个人借过钱，一分没还。有人听他抱怨：“我哥一分钱都不肯给我。”' },

    c_study: { r: 1, title: '书房', text: '法尔的躯干倒在书桌旁，头和四肢都不见了，断口附近血很少。地上一只摔碎的玻璃杯，残留的是白开水，化验无毒。书房和佛才德的房间只隔着一层薄薄的木板墙。' },
    c_glass: { r: 1, title: '满满一杯红酒', text: '餐桌上还摆着一杯倒得满满的红酒，没人动过。' },
    c_kitchen: { r: 1, title: '厨房：空药瓶和洗过的刀', text: '灶台上一个空了的保健品药瓶——法尔每晚睡前吃的补肾胶囊，标签写着“每晚两粒”。刀架上的剁骨刀洗过，可刀柄缠绳里还渗着血。' },
    c_fridge: { r: 1, title: '冰箱', text: '冰箱冷冻层里，整整齐齐地放着法尔的四肢，用保鲜膜一块块包着。头不在。' },
    c_dolls: { r: 1, title: '婴儿车', text: '塔拉卧室里有一辆婴儿车，盖着小被子，被子下面露出两缕头发。塔拉不让任何人掀开。' },

    c_nails: { r: 2, owner: 'tara', title: '塔拉的指甲', text: '塔拉的指甲缝里有紫色的粉末。', sus: { tara: 1.5 } },
    c_diary: { r: 2, owner: 'tara', title: '塔拉的日记', text: '“他只是为了钱才和我在一起。可我不能让他走。只有那样，他才会一辈子留在我身边。”', sus: { tara: 1.5 } },
    c_stash: { r: 2, owner: 'tara', title: '塔拉的抽屉', text: '塔拉梳妆台抽屉里有一个小纸包，装着紫色粉末，看折痕少了一大半。抽屉没有锁。', sus: { tara: .5 } },
    c_bear: { r: 2, scene: true, title: '塔拉床头的玩具熊', text: '塔拉床头一只半人高的毛绒熊，脖子处有血迹，熊头耷拉在胸前，里面鼓鼓囊囊的。', sus: { tara: 1 } },
    c_dolls2: { r: 2, scene: true, title: '掀开婴儿车的被子', text: '被子下面是一个双头的布娃娃。两个头的后颈各缝着一块布签：“庄”那头印着“-”，“乔”那头印着“+”。布面磨得发亮。' },
    c_caps: { r: 2, owner: 'ben', title: '本杰明的盒子', text: '本杰明房间的盒子里有一把补肾胶囊，和厨房空瓶里的是同一种，化验含铅。盒底沾着一点紫色粉末。', sus: { ben: 2 } },
    c_drug: { r: 2, owner: 'ben', title: '卷纸里的东西', text: '卫生纸卷芯里藏着一小包毒品，枕头里有针管。本杰明的脚背上有很多针孔，手臂上却一个都没有。', sus: { ben: 1.5 } },
    c_pc: { r: 2, owner: 'ben', title: '本杰明屋里的电脑', text: '开机用户名是 Fal，密码是法尔的生日。里面有一份名单，全是女人的名字和详细资料，有几个后面打了勾——塔拉也在上面，打了勾。', sus: { tara: .5 } },
    c_palm: { r: 2, owner: 'fo', title: '佛才德的手', text: '佛才德虎口磨破了皮，指甲缝里有洗不干净的暗红色。他一直把手揣在兜里。', sus: { fo: 1.5 } },
    c_shirt: { r: 2, owner: 'fo', title: '佛才德的洗衣盆', text: '佛才德房里的洗衣盆泡着一件衬衫，水是淡红色的，袖口还有没泡开的暗斑。', sus: { fo: 1 } },
    c_photos: { r: 2, owner: 'fo', title: '佛才德的墙', text: '佛才德房里贴着“套娃”小组的海报，抽屉里全是塔拉讲课时的照片和录像。', sus: { fo: .5 } }
  },
  facts: {
    f_tara_night: { who: 'tara', t: '22:45', title: '塔拉：22:45 他吃了保健品去书房', text: '塔拉：晚饭后我洗完碗，陪法尔在餐桌聊天，给他重新倒了一杯酒。22:45 他吃了睡前的保健品，就上书房去了，我回了自己房间' },
    f_tara_wine: { who: 'tara', title: '塔拉：酒里的粉是我放的', text: '塔拉：那杯酒里的紫色粉末是我放的。前几天我还往他的保健品里掺过铅。可他那杯酒一口都没喝', sus: { tara: .5 } },
    f_tara_head: { who: 'tara', t: '00:30', title: '塔拉：00:30 我把他藏了起来', text: '塔拉：00:30 我去书房，他已经被砍成那样了。我把他的手脚包好放进冰箱，头……藏进了我床头的熊里。我想让他一直陪着我' },
    f_tara_kids: { who: 'tara', title: '塔拉：小庄和小乔', text: '塔拉：小庄爱听不开心的事，小乔爱听开心的事。我做饭的时候背着她们，法尔说我不正常，还说要把她们扔掉' },
    f_ben_lie: { who: 'ben', title: '本杰明：一次都没出过房门', text: '本杰明：昨天我一整天都关在自己房里打游戏，一次都没出过房门' },
    f_ben_water: { who: 'ben', title: '本杰明：下午出去倒过水', text: '本杰明：下午我出去倒过一杯水，就一会儿' },
    f_ben_deaf: { who: 'ben', title: '本杰明：戴着耳机，什么都没看见', text: '本杰明：我一整天戴着耳机，什么都没看见，什么都没听见' },
    f_ben_pills: { who: 'ben', title: '本杰明：没碰过保健品', text: '本杰明：我哥的保健品，我从来没碰过' },
    f_ben_keep: { who: 'ben', title: '本杰明：胶囊是我哥让我收着的', text: '本杰明：盒子里那些胶囊是我哥让我帮他收着的，说吃不完，我没打开过' },
    f_ben_crack: { who: 'ben', title: '本杰明：胶囊是我拿走的', text: '本杰明：……胶囊是我从厨房拿走的。可我没往里放任何东西！' },
    f_ben_frame: { who: 'ben', title: '本杰明：看见塔拉摆弄药瓶', text: '本杰明：下午我出来倒水，看见塔拉一个人在厨房摆弄我哥的药瓶' },
    f_fo_night: { who: 'fal', t: '22:55', title: '佛才德：22:55 呻吟和摔杯', text: '佛才德：法尔在书房里一直唱歌，22:55 我听见他呻吟了一声，接着杯子摔碎了' },
    f_fo_kitchen: { who: 'fo', t: '15:00', title: '佛才德：下午楼下厨房有人翻东西', text: '佛才德：15:00 左右塔拉和法尔出门了，屋里只剩我和本杰明。我听见楼下厨房有人翻东西，翻了好一阵' },
    f_fo_cut: { who: 'fo', t: '23:00', title: '佛才德：是我砍的', text: '佛才德：我过去一看，他已经死了。23:00 左右，我去厨房拿了剁骨刀……把他的头和手脚都砍了。他骗塔拉，他配不上她', sus: { fo: -1 } },
    f_fo_love: { who: 'fo', title: '佛才德：追着塔拉搬来', text: '佛才德：我在“套娃”小组听过塔拉讲课。看到她招租，我就搬来了' },
    d_not_wine: { who: 'deduce', title: '他没喝那杯毒酒', text: '推论：他没喝那杯毒酒——锇酸钾一碰口腔食管就会烧伤，可死者的口腔食管完好，毒是装在胶囊里直接进了胃', sus: { tara: -2 } },
    d_capsule: { who: 'deduce', title: '毒在睡前的胶囊里', text: '推论：毒在睡前的胶囊里——22:45 吃保健品，22:55 毒发，正好是胶囊在胃里化开的十分钟' },
    d_swap: { who: 'deduce', title: '胶囊被整瓶换过', text: '推论：胶囊被整瓶换过——塔拉掺了铅的那批藏进了本杰明的盒子，瓶里只留了一晚的量：两颗灌了锇酸钾的胶囊', sus: { ben: 3 } },
    d_motive: { who: 'deduce', title: '本杰明缺钱，保险金归他', text: '推论：本杰明缺钱，保险金归他——他到处借钱，哥哥卡着不给；哥哥一死，高额保险金就是他的', sus: { ben: 2 } },
    d_ben: { who: 'deduce', title: '换药下毒的是本杰明', text: '推论：换药下毒的是本杰明——下午屋里只有他和佛才德，翻厨房的不是佛才德；他趁哥哥出门换掉胶囊、灌进锇酸钾', sus: { ben: 4 } },
    d_fo_after: { who: 'deduce', title: '砍尸的是佛才德，在人死后', text: '推论：砍尸的是佛才德，在人死后——他连隔壁一声呻吟都听得见，砍头剁手这么大的动静却只字不提；22:55 法尔已经毒发倒地，他是在人死后才动的刀', sus: { fo: -1.5 } },
    d_fo_love: { who: 'deduce', title: '佛才德是追着塔拉搬来的', text: '推论：佛才德是追着塔拉搬来的——他敬慕她，恨法尔骗她', sus: { fo: -.5 } },
    d_head: { who: 'deduce', title: '头在塔拉床头的熊里', text: '推论：头在塔拉床头的熊里——把四肢一块块包好放进冰箱的，是最舍不得法尔的人' },
    d_dolls: { who: 'deduce', title: '小庄和小乔是双头娃娃', text: '推论：小庄和小乔是双头娃娃，不是孩子——“-”那头听塔拉说不开心的事，“+”那头听开心的事' },
    d_conman: { who: 'deduce', title: '法尔是骗婚的惯犯', text: '推论：法尔是骗婚的惯犯——电脑是他放在弟弟屋里的，名单上打勾的都是他骗过的女人，塔拉也在其中', sus: { tara: .5 } }
  },
  topics: [
    { id: 'pills', q: '法尔每晚吃的保健品，你碰过吗？' },
    { id: 'dolls', q: '小庄和小乔是谁？' },
    { id: 'body', q: '书房里砍尸、冰箱里的手脚，是谁做的？' }
  ],
  topicScope: {
    pills: '法尔每晚吃的补肾胶囊：谁碰过、换过、往里放过东西',
    dolls: '塔拉说的两个女儿小庄和小乔：她们是谁、是什么',
    body: '法尔死后尸体被砍、四肢进冰箱、头不见了：这些是谁做的、头在哪'
  },
  topicWords: { dolls: /小庄|小乔|女儿|婴儿车|娃娃/, body: /砍|分尸|四肢|手脚|冰箱|尸体|头在哪/, pills: /保健品|胶囊|补肾|药瓶|铅/ },
  ans: {
    tara: {
      where: [
        { when: P => P.brk('tara', 'where'), kind: 'truth', say: '……好吧。00:30 我去书房找他，他已经……被砍成那样了。我把他的手脚包好放进冰箱，头，我藏进了床头那只熊里。这样他就能一直陪着我和女儿们了。在那之前——晚饭后我洗完碗，陪他聊天，给他倒了杯酒。22:45 他吃了保健品去了书房。', reveal: ['f_tara_night', 'f_tara_head'] },
        { kind: 'truth', say: '晚饭后我洗完碗，陪法尔在餐桌聊了会儿天，又给他倒了一杯酒。22:45 他吃了睡前的保健品，就上书房去了。我回了自己房间。', reveal: ['f_tara_night'] }
      ],
      saw: [{ kind: 'truth', say: '我回房以后就陪着女儿们。小庄爱听不开心的事，小乔爱听开心的事，我做饭的时候也背着她们。法尔总说我不正常，还说要把她们扔掉。', reveal: ['f_tara_kids'] }],
      victim: [{ when: P => P.has('c_diary') || P.brk('tara', 'victim'), kind: 'truth', say: '他只是为了钱才和我在一起的，我知道。那杯酒里的紫色粉末是我放的，前几天我还往他的保健品里掺过铅。可他那杯酒一口都没喝。', reveal: ['f_tara_wine'] },
        { kind: 'evade', say: '他是我的男朋友。我很爱他。' }],
      pills: [{ when: P => P.brk('tara', 'victim') || P.has('f_tara_wine'), kind: 'truth', say: '我往他的保健品里掺过铅，一点点，不会马上死的。酒里的粉也是我放的……可他一口都没喝。', reveal: ['f_tara_wine'] },
        { kind: 'evade', say: '那是他自己的东西……我不想说。' }],
      dolls: [{ when: P => P.has('c_dolls2'), kind: 'truth', say: '……她们是陪我说话的娃娃。小庄听我说难过的事，小乔听我说开心的事。法尔说我不正常，要把她们扔掉。', reveal: ['f_tara_kids'] },
        { kind: 'evade', say: '她们是我最亲的人。你们别去掀她们的被子。' }],
      body: [{ when: P => P.brk('tara', 'where'), kind: 'truth', say: '手脚是我放进冰箱的，头在我床头的熊里。可砍他的不是我——00:30 我去的时候，他已经那样了。', reveal: ['f_tara_head'] },
        { kind: 'evade', say: '……我不想去想那间屋子。' }],
      about_ben: [{ kind: 'truth', say: '本杰明总是吸鼻子，天天关在房里。法尔管他管得很严，一分钱都不肯多给他。' }],
      about_fo: [{ kind: 'truth', say: '佛才德是个安静的人，房租从来不拖。他看我的时候……总是很快就把眼睛移开。' }]
    },
    ben: {
      where: [
        { when: P => P.any('d_swap', 'd_ben'), kind: 'crack', say: '我之前说一次都没出过房门……好，好！下午我是去了厨房，胶囊是我拿走的。可我没往里放东西！我什么都没放！', reveal: ['f_ben_lie', 'f_ben_water', 'f_ben_crack'] },
        { when: P => P.has('c_caps'), kind: 'lie', say: '我之前说一次都没出过房门，是记岔了……下午我出去倒过一杯水，就一会儿。盒子里那些胶囊是我哥让我帮他收着的，说吃不完，我没打开过。', reveal: ['f_ben_lie', 'f_ben_water', 'f_ben_keep'] },
        { when: P => P.has('f_fo_kitchen'), kind: 'lie', say: '我一整天都关在自己房里打游戏，一次都没出过房门……哦，下午出去倒过一杯水，就一会儿，这也要算？', reveal: ['f_ben_lie', 'f_ben_water'] },
        { kind: 'lie', say: '昨天我一整天都关在自己房里打游戏，一次都没出过房门。', reveal: ['f_ben_lie'] }
      ],
      saw: [{ kind: 'lie', say: '我一整天戴着耳机，什么都没看见，什么都没听见。', reveal: ['f_ben_deaf'] }],
      victim: [{ when: P => P.has('d_motive'), kind: 'lie', say: '他是我哥！保险是他自己买的，受益人写的是我，我也是今天才知道。我们感情一直很好……' },
        { kind: 'lie', say: '他是我哥，我们感情一直很好。他走了，我以后怎么办……' }],
      pills: [
        { when: P => P.has('d_swap'), kind: 'crack', say: '……胶囊是我从厨房拿走的，行了吧？可我没往里放任何东西！我没有！', reveal: ['f_ben_crack'] },
        { when: P => P.has('c_caps'), kind: 'lie', say: '盒子里那些胶囊是我哥让我帮他收着的，说吃不完，我没打开过。', reveal: ['f_ben_keep'] },
        { kind: 'lie', say: '我哥的保健品？我从来没碰过。', reveal: ['f_ben_pills'] }
      ],
      dolls: [{ kind: 'truth', say: '塔拉那两个“女儿”？她天天推着那辆婴儿车，谁也不让看。我才懒得管。' }],
      body: [{ kind: 'lie', say: '我怎么知道？我一整天都在自己房里。' }],
      about_tara: [{ kind: 'lie', say: '她？神神叨叨的，天天对着婴儿车说话。我哥早就受不了她了。' }],
      about_fo: [{ kind: 'truth', say: '怪人一个，整天关在屋里，眼睛老往塔拉身上瞟。' }]
    },
    fo: {
      where: [
        { when: P => P.brk('fo', 'where'), kind: 'truth', say: '……法尔在书房里一直唱歌，吵得我画不下去。22:55 我听见他呻吟了一声，接着杯子摔碎了。我过去一看，他已经死了。23:00 左右，我去厨房拿了剁骨刀……把他的头和手脚都砍了。他骗塔拉，他配不上她。', reveal: ['f_fo_night', 'f_fo_cut'] },
        { kind: 'truth', say: '法尔在书房里一直唱歌，吵得我画不下去。22:55 我听见他呻吟了一声，接着杯子摔碎了。……后面的事，我不想说。', reveal: ['f_fo_night'] }
      ],
      saw: [{ kind: 'truth', say: '15:00 左右塔拉和法尔出门了，屋里只剩我和本杰明。我听见楼下厨房有人翻东西，翻了好一阵。', reveal: ['f_fo_kitchen'] }],
      victim: [{ when: P => P.brk('fo', 'where'), kind: 'truth', say: '……他骗塔拉的钱，还说要把她的“女儿们”扔掉。我恨他。' },
        { kind: 'evade', say: '……他的事，我不想说。' }],
      pills: [{ kind: 'truth', say: '我不碰别人的东西。' }],
      dolls: [{ kind: 'evade', say: '……那是塔拉的事。别去问她这个。' }],
      body: [{ when: P => P.brk('fo', 'where'), kind: 'truth', say: '是我砍的。冰箱和熊不是我——我只做了一半。', reveal: ['f_fo_cut'] },
        { kind: 'evade', say: '……别问我。' }],
      about_tara: [{ when: P => P.has('c_photos') || P.brk('fo', 'where'), kind: 'truth', say: '……我在“套娃”小组听过她讲课。看到她招租，我就搬来了。', reveal: ['f_fo_love'] },
        { kind: 'evade', say: '她是房东。……她是个好人。' }],
      about_ben: [{ kind: 'truth', say: '整天关着门，一股怪味，老吸鼻子。昨天下午家里就我们俩。' }]
    }
  },
  show: {
    tara: {
      c_bear: { say: '……别碰他。别把他从我身边拿走。', brk: ['where'] },
      c_fridge: { when: P => P.has('c_bear'), say: '……是我放的。', brk: ['where'] },
      c_diary: { say: '你们怎么能看这个……那是我写给自己的。', brk: ['victim'] },
      c_nails: { say: '……我洗过手的。我洗了好几遍。', brk: ['victim'] },
      c_visit: { say: '……他们看见了？', brk: ['victim'] },
      c_stash: { say: '那是我的东西……抽屉一直没锁。少了？', brk: ['victim'] },
      c_pc: { say: '……打了勾。我早就知道了。', brk: ['victim'] },
      c_dolls: { say: '嘘——别吵醒她们。' },
      c_dolls2: { say: '……别这样看着她们。她们只是听我说话。' }
    },
    ben: {
      c_caps: { say: '那是我哥让我帮他收着的。', reveal: ['f_ben_keep'] },
      c_drug: { say: '……那是朋友放我这儿的。' },
      c_policy: { say: '保险是我哥自己买的，受益人写谁我哪知道。' },
      c_pc: { say: '那是我哥的电脑，放我这儿的。密码是他生日，又不是我的。' },
      c_kitchen: { say: '药瓶空了，说明他吃完了呗，关我什么事。' },
      c_stash: { say: '她屋里的东西我哪知道。' },
      c_debt: { say: '借钱犯法吗？谁还没个手紧的时候。' },
      d_swap: { say: '凭什么说是我换的？屋里又不止我一个人。' }
    },
    fo: {
      c_palm: { say: '（把手往兜里缩）……画画画久了。……算了。', brk: ['where'] },
      c_shirt: { say: '……那件衬衫。……算了，我说。', brk: ['where'] },
      d_fo_after: { say: '……对，是我砍的。', brk: ['where'] },
      c_photos: { say: '……我只是很敬佩她。她讲课的样子，你们没见过。', reveal: ['f_fo_love'] },
      c_fridge: { say: '……冰箱里的东西不是我放进去的。' }
    }
  },
  contra: [
    { a: 'f_ben_lie', b: 'f_fo_kitchen', who: 'ben', add: 2.5, by: ['fo', 'tara'], say: '下午屋里只有你和我。厨房里翻东西的不是我——你不是说一次都没出过房门吗？' },
    { a: 'f_ben_lie', b: 'c_caps', who: 'ben', add: 2, by: ['tara', 'fo'], say: '一次都没出过房门，法尔放在厨房的胶囊怎么会在你盒子里？' },
    { a: 'f_ben_pills', b: 'c_caps', who: 'ben', add: 1.5, by: ['tara', 'fo'], say: '你说从来没碰过他的保健品，可他的胶囊就在你的盒子里。' },
    { a: 'f_ben_frame', b: 'f_fo_kitchen', who: 'ben', add: 2, by: ['fo'], say: '下午塔拉和法尔都出门了，屋里只有你和我——你看见的塔拉是从哪来的？' },
    { a: 'f_ben_frame', b: 'c_visit', who: 'ben', add: 2, by: ['fo', 'tara'], say: { tara: '邻居看见我下午和法尔一起出的门，傍晚才回来。你在厨房看见的是谁？', _: '邻居看见塔拉下午和法尔一起出的门，傍晚才回来。你在厨房看见的是谁？' } },
    { a: 'f_ben_deaf', b: 'f_ben_frame', who: 'ben', add: 1, by: ['fo', 'tara'], say: { tara: '你刚才还说戴着耳机什么都没看见，现在又看见我在厨房了？', _: '你刚才还说戴着耳机什么都没看见，现在又看见塔拉在厨房了？' } }
  ],
  links: [
    { a: 'c_autopsy', b: 'c_toxin', reveal: ['d_not_wine'] },
    { a: 'c_wine', b: 'c_toxin', reveal: ['d_not_wine'] },
    { a: 'c_toxin', b: 'f_tara_night', reveal: ['d_capsule'] },
    { a: 'd_not_wine', b: 'c_kitchen', reveal: ['d_capsule'] },
    { a: 'c_caps', b: 'f_tara_wine', reveal: ['d_swap'], by: ['fo'] },
    { a: 'c_caps', b: 'd_capsule', reveal: ['d_swap'], by: ['fo'] },
    { a: 'c_caps', b: 'c_kitchen', reveal: ['d_swap'], by: ['fo'] },
    { a: 'c_caps', b: 'c_stash', reveal: ['d_swap'], by: ['fo'] },
    { a: 'f_ben_keep', b: 'c_kitchen', reveal: ['d_swap'], by: ['fo'] },
    { a: 'c_policy', b: 'c_debt', reveal: ['d_motive'], by: ['tara', 'fo'] },
    { a: 'c_policy', b: 'c_drug', reveal: ['d_motive'], by: ['tara', 'fo'] },
    { a: 'c_palm', b: 'f_fo_night', reveal: ['d_fo_after'] },
    { a: 'c_shirt', b: 'f_fo_night', reveal: ['d_fo_after'] },
    { a: 'c_palm', b: 'c_kitchen', reveal: ['d_fo_after'] },
    { a: 'f_fo_cut', b: 'c_autopsy', reveal: ['d_fo_after'] },
    { a: 'c_group', b: 'c_photos', reveal: ['d_fo_love'] },
    { a: 'c_group', b: 'f_fo_cut', reveal: ['d_fo_love'] },
    { a: 'c_bear', b: 'c_fridge', reveal: ['d_head'] },
    { a: 'c_dolls2', b: 'f_tara_kids', reveal: ['d_dolls'] },
    { a: 'c_dolls2', b: 'c_dolls', reveal: ['d_dolls'] },
    { a: 'c_pc', b: 'c_record', reveal: ['d_conman'] },
    { a: 'c_diary', b: 'c_record', reveal: ['d_conman'] },
    { a: 'c_nails', b: 'c_wine', brk: { tara: ['victim'] } },
    { a: 'c_visit', b: 'c_wine', brk: { tara: ['victim'] } },
    { a: 'c_stash', b: 'c_wine', brk: { tara: ['victim'] } },
    { a: 'd_swap', b: 'f_fo_kitchen', reveal: ['d_ben'], say: false },
    { a: 'd_swap', b: 'd_motive', reveal: ['d_ben'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['tara', 'fo'], say: '他的头和手脚都不见了……可地上没有多少血。' },
    { id: 'o2', who: ['fo'], say: '昨晚十点多，书房里一直有人在唱歌。' },
    { id: 'o3', who: ['ben'], say: '冰箱里那些……是谁放进去的？' },
    { id: 'p1', r: 2, when: P => P.has('c_caps') && P.any('d_capsule', 'f_tara_wine') && !P.has('d_swap'), who: ['fo'], say: '法尔的胶囊怎么会在本杰明的盒子里？瓶子里剩下的那两颗，被人换过。', reveal: ['d_swap'] },
    { id: 'p4', r: 2, when: P => P.has('d_swap', 'f_fo_kitchen') && !P.has('d_ben'), who: ['fo'], say: '下午家里只有我和你。趁屋里没人换掉胶囊、灌上毒——是你，本杰明。', reveal: ['d_ben'] }
  ],
  rebut: [
    { cut: 'd_swap', say: '那是我哥让我帮他收着的胶囊！屋里又不止我一个人，谁都能往瓶子里放东西。', counter: '下午屋里只有你和佛才德，佛才德听见厨房有人翻东西；你一开始还说一次都没出过房门。', counterWhen: P => P.has('f_fo_kitchen') },
    { cut: 'd_motive', say: '保险是我哥自己买的，我根本不知道受益人是我。', counter: '你到处借钱，你哥一分都不给你——你比谁都缺钱。', counterWhen: P => P.any('c_debt', 'c_drug') }
  ],
  frame: { say: '有件事我本来不想说……下午我出来倒水，看见塔拉一个人在厨房摆弄我哥的药瓶。', reveal: ['f_ben_frame'], push: { tara: 2 } },
  questions: [
    { q: '毒是怎么进入法尔身体的？', opts: ['装在补肾胶囊里吞下去的', '喝了餐桌上那杯红酒', '下在饭菜里', '注射'], a: 0 },
    { q: '毒是什么时候进入法尔身体的？', opts: ['22:45 睡前吃下胶囊的时候', '晚饭时喝酒的时候', '22:55 在书房里', '下午出门的时候'], a: 0 },
    { q: '餐桌上那杯毒酒为什么没毒死法尔？', opts: ['法尔一口都没喝', '毒药过期了', '本杰明把酒换了', '佛才德把酒倒掉了'], a: 0 },
    { q: '是谁砍下了法尔的头和四肢，为什么？', opts: ['佛才德：恨法尔骗了他敬慕的塔拉', '本杰明：想毁掉中毒的痕迹', '塔拉：想把他永远留在身边', '佛才德：受本杰明指使'], a: 0 },
    { q: '法尔的头现在在哪里？', opts: ['塔拉床头那只毛绒熊里', '冰箱里', '书房暗格里', '本杰明的房间'], a: 0 },
    { q: '塔拉对法尔做过什么？', opts: ['往酒里下毒、往胶囊里掺铅、死后把头藏进熊里', '什么都没做', '亲手毒死了他', '砍下了他的四肢'], a: 0 },
    { q: '小庄和小乔是什么？', opts: ['塔拉倾诉心事用的双头娃娃', '塔拉的双胞胎女儿', '一对连体姐妹', '塔拉想象出来的人'], a: 0 },
    { q: '本杰明的动机是什么？', opts: ['缺钱（吸毒、欠债），想拿哥哥的保险金', '替塔拉报仇', '争塔拉的房子', '和佛才德合谋'], a: 0 }
  ],
  sides: {},
  timeline: [
    ['前几天', '往法尔的补肾胶囊里掺了一点铅', '—', '—', '—'],
    ['15:00 前后', '和法尔出门', '去厨房翻出哥哥的胶囊，从塔拉没锁的抽屉里拿了锇酸钾，灌进两颗放回瓶里，其余的藏进自己的盒子', '在房里，听见楼下厨房有人翻东西', '和塔拉出门'],
    ['晚饭后', '洗完碗，往他的酒里撒了锇酸钾，又把酒倒满', '在房里', '在房里画画', '陪塔拉聊天，那杯酒一口没喝'],
    ['22:45', '回自己房间', '在房里', '在房里', '吃下瓶里最后两颗胶囊，去书房唱歌'],
    ['22:55', '—', '—', '听见呻吟和摔杯声', '胶囊在胃里化开，毒发身亡'],
    ['23:00', '—', '—', '过去一看人已经死了，拿剁骨刀砍下头和四肢', '—'],
    ['00:30', '到书房，把四肢包好放进冰箱，头藏进熊里', '—', '—', '—']
  ],
  endings: {
    ben: { title: '连体', text: '本杰明被带走时一直在吸鼻子。他说他只是想要一点钱，哥哥不肯给。\n\n那一夜，三个人都对法尔下了手：塔拉的毒酒他没喝，佛才德的刀砍在一具刚刚断气的身体上，只有弟弟换进瓶里的那两颗胶囊，悄悄在他胃里化开。\n\n塔拉抱着她的双头娃娃坐在楼梯上，跟小庄说：“他不会走了。”' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n本杰明领到了保险金。三个月后，他在一间出租屋里被人发现，脚背上又多了几个针孔。' },
    none: { title: '悬案', text: '你们没有给出答案。\n\n那栋老房子被贴上了封条。婴儿车里的双头娃娃，一直睁着眼睛。' }
  },
  epilogues: [
    { role: 'tara', text: G => G.pub.includes('f_tara_head') ? '塔拉：她被送去做了精神鉴定。她只提了一个要求：让她带着小庄和小乔。' : '塔拉：她每天背着小庄和小乔做饭，餐桌上总多摆一个杯子。' },
    { role: 'fo', text: G => G.pub.includes('f_fo_cut') ? '佛才德：侮辱尸体罪。他在看守所里画完了一本漫画，主角是一个讲课的女人。' : '佛才德：他搬走了，没留新地址。' }
  ],
  secrets: [
    { words: ['是我砍', '我砍的', '我去厨房拿了', '我过去一看', '我进去一看'], ok: ['f_fo_cut', 'd_fo_after'] },
    { words: ['熊里', '藏进了', '床头的熊'], ok: ['c_bear', 'f_tara_head', 'd_head'] },
    { words: ['是我放进冰箱', '我把他的手脚'], ok: ['f_tara_head', 'd_head'] },
    { words: ['掺过铅', '掺了铅', '掺铅'], ok: ['f_tara_wine', 'd_swap'] },
    { words: ['紫色粉末', '紫粉'], ok: ['c_nails', 'c_wine', 'f_tara_wine', 'c_stash', 'c_caps'] },
    { words: ['毒品', '针孔', '针管', '吸毒', '毒瘾'], ok: ['c_drug'] },
    { words: ['套娃', '讲课'], ok: ['c_group', 'c_photos', 'f_fo_love'] },
    { words: ['喜欢她', '暗恋', '照片', '录像'], ok: ['c_photos', 'f_fo_love'] },
    { words: ['娃娃', '布娃娃', '玩偶'], ok: ['c_dolls2', 'd_dolls'] },
    { words: ['打了勾', '骗过的女人', '名单'], ok: ['c_pc', 'd_conman'] },
    { words: ['盒子', '帮他收着'], ok: ['c_caps', 'f_ben_keep'] },
    { words: ['抽屉'], ok: ['c_stash'] }
  ],
  confess: /(?<!不)(是我|我)(杀|害死|毒死|下的毒|干的|换的|灌的|放的毒)|(?<!没)换了(我哥的)?胶囊|胶囊是我换|(?<!没)往胶囊里(灌|放|装)|(?<!不)人是我/
});
