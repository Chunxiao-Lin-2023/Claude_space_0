/* 《校园不可思议事件》：原文 text/xy_*.txt。简写格式（05_lite.js 编译）。
   中元节夜，六个大学生在 H 大旧教学楼“试胆”，张恶霸死在东北角的枯井里，脸上挂着诡异的微笑。
   游戏版改动（2026-12，见 text/xy_game.txt）：
   - 只有凶手说谎：原作里王学习、李小弟对大家说的“一直在生物室/旧楼，谁也没看见”改成只省略、不编造。
   - 补了一条现场深入线索“2 楼厕所最后一格”（原作林校花在那里拆毒药、读说明书），三张黑市收据各写了能对照的细节，
     尸检补了死亡时间（11:30–11:40）、致幻成分、“毒粉配解药一起卖”。
   - 删掉“李小弟守着 3 楼楼梯所以林不在 3 楼”这条推理（旧楼有东西两个楼梯，推不出）；改成“装鬼的林校花见过人，却说谁也没看见”。 */
SC_ORDER.push('xiaoyuan');
defineScript({
  id: 'xiaoyuan', title: '校园不可思议事件', sub: '中元节试胆大会', minutes: '40–55 分钟',
  blurb: '中元节夜里，六个年轻人翻墙进了 H 大，去验证“校园七大不可思议”。数台阶、看会流血的水龙头……灯一灭，所有人四散奔逃。第二天，张恶霸被发现死在东北角的枯井里，脸上挂着诡异的微笑。五个人里，至少有四个想要他的命——但只有一个人得手了，也只有那个人会说谎。',
  victim: '张恶霸', victimId: 'zhang', victimAlias: ['恶霸', '霸哥'], killer: 'lin', suspects: ['li', 'wang', 'zhao', 'lin', 'hao'],
  bg: 'xy_bg', truth: 'xy_truth', truthGame: 'xy_game',
  crimeWord: '害死张恶霸的人',
  whereQ: '生物室灯灭以后，你跑去了哪里？之后都在哪？', sawQ: '那天夜里你看到或听到了什么？', victimQ: '你和张恶霸是什么关系？',
  detTitle: '市局刑警', detBook: '你是市局刑警。\n\n中元节晚上 11 点，六个大学生从后门翻墙进了 H 大，去旧教学楼验证“七大不可思议”。他们先在 4 楼西头楼梯数台阶，11:15 到 4 楼生物室看水龙头——王学习的手上一片血红，手电筒摔灭，所有人四散逃开。约好午夜在校长像前集合，可快到 12 点时门卫拿着铁棒从正门那边过来巡逻，大家尖叫着翻墙跑了。\n\n第二天，张恶霸的尸体在校园东北角的枯井里被发现。\n\n五个人都和他有仇。只有凶手会说谎——其他人也许干过见不得人的事，会隐瞒，但不会编造。',
  roles: {
    li: { name: '李小弟', seal: '李', title: '张恶霸最“忠实”的跟班', color: '#4a5d7a', book: 'xy_li', alias: ['小弟', '跟班'], sex: 'm',
      intro: '我是李小弟，霸哥的兄弟。霸哥出了事，我比谁都难受。',
      voice: '油滑的跟班，说话殷勤、爱拍马屁，一提到家里人语气就变了', dodge: ['这个……你问别人吧。', '我吓坏了，脑子乱得很。'] },
    wang: { name: '王学习', seal: '王', title: '内向的学霸，张恶霸的高中同学', color: '#5c6f7a', book: 'xy_wang', alias: ['学霸'], sex: 'm',
      intro: '我……我叫王学习。我和张恶霸是高中同学。那天晚上我真的很害怕。',
      voice: '胆小内向的学霸，说话小声、结结巴巴，说起高中的事会突然咬紧牙', dodge: ['我……我不知道该怎么说。', '能不能……先别问我。'] },
    zhao: { name: '赵帅哥', seal: '赵', title: '出手阔绰的“富二代”，张恶霸的好兄弟', color: '#2f5f4f', book: 'xy_zhao', alias: ['帅哥'], sex: 'm',
      intro: '我是赵帅哥。试胆是我提的，跟恶霸打了个赌。谁知道会出这种事。',
      voice: '潇洒的公子哥，说话轻松自信，被戳到身世时会冷下来', dodge: ['这个我没什么好说的。', '该说的我会说，别逼我。'] },
    lin: { name: '林校花', seal: '林', title: '校花，张恶霸的未婚妻', color: '#a04848', book: 'xy_lin', alias: ['校花', '未婚妻'], sex: 'f',
      intro: '我是林校花，张恶霸是我……未婚夫。那天晚上我吓坏了，一直躲着，什么也没看见。',
      voice: '娇弱的校花，说话柔声细气、动不动就说害怕，被逼急了会掉眼泪；被追问时先装可怜，被逼到墙角就哭着把话题往赵帅哥身上引，咬死自己没去过枯井', dodge: ['我好害怕，别问我了。', '我……我真的什么都不知道。'] },
    hao: { name: '郝闺蜜', seal: '郝', title: '林校花的好闺蜜', color: '#8a4a6a', book: 'xy_hao', alias: ['闺蜜'], sex: 'f', protects: ['lin'],
      intro: '我是郝闺蜜，校花的好朋友。是她叫我来的。张恶霸……那段时间是在追我。',
      voice: '妖艳明丽的女生，说话带笑、会撩人，提到小树林会突然沉默；护着林校花', dodge: ['女孩子的事，你问那么多干嘛。', '我不想说。'] }
  },
  intros: {
    li: [
      { style: 'low', label: '低调', say: '我是李小弟，霸哥的兄弟。霸哥出了事，我比谁都难受。' },
      { style: 'strong', label: '强势', say: '我李小弟跟了霸哥这么久，谁敢说我害他，先拿出证据来！' },
      { style: 'mislead', label: '带点误导', say: '我是李小弟。我就说一句：那晚赵帅哥找过我，打听霸哥去哪了。', push: { zhao: .5 } }],
    wang: [
      { style: 'low', label: '低调', say: '我……我叫王学习。我和张恶霸是高中同学。那天晚上我真的很害怕。' },
      { style: 'strong', label: '强势', say: '我……我没做亏心事，你们尽管查。' },
      { style: 'mislead', label: '带点误导', say: '我叫王学习。我只知道……那天晚上想让张恶霸出事的，不止一个人。' }],
    zhao: [
      { style: 'low', label: '低调', say: '我是赵帅哥。试胆是我提的，跟恶霸打了个赌。谁知道会出这种事。' },
      { style: 'strong', label: '强势', say: '我是赵帅哥。查吧，我不怕查。' },
      { style: 'mislead', label: '带点误导', say: '我是赵帅哥。那晚是郝闺蜜单独把恶霸拉走的，你们问问她去了哪。', push: { hao: .5 } }],
    lin: [
      { style: 'low', label: '低调', say: '我是林校花，张恶霸是我……未婚夫。那天晚上我吓坏了，一直躲着，什么也没看见。' },
      { style: 'strong', label: '强势', say: '我是他未婚妻，谁会害自己的未婚夫？' },
      { style: 'mislead', label: '带点误导', say: '我就说一句……赵帅哥那天晚上，好像一直在打听霸……张恶霸去哪了。', push: { zhao: .5 } }],
    hao: [
      { style: 'low', label: '低调', say: '我是郝闺蜜，校花的好朋友。是她叫我来的。张恶霸……那段时间是在追我。' },
      { style: 'strong', label: '强势', say: '我是郝闺蜜。想问什么就问，别拐弯抹角的。' },
      { style: 'mislead', label: '带点误导', say: '我是郝闺蜜。那晚最后一个到校长像的，是赵帅哥。', push: { zhao: .5 } }]
  },
  finals: {
    li: [{ kind: 'truth', say: '我跟着霸哥，有我的理由。可那天晚上我 11:40 前一直在旧楼里，人不是我杀的。' }, { kind: 'evade', say: '该说的我都说了，大家自己判断吧。' }],
    wang: [{ kind: 'truth', say: '我……我是恨他。可那天晚上我 11:45 才出楼，他的死跟我没关系。' }, { kind: 'evade', say: '该说的我都说了。' }],
    zhao: [{ kind: 'truth', say: '我做过的事我认，没做过的不认。我到枯井的时候，他已经死了。' }, { kind: 'evade', say: '证据会说话，大家自己判断吧。' }],
    lin: [{ kind: 'lie', say: '我只是个吓坏了的女生……我连他的手都没碰过。' }, { kind: 'lie', say: '赵帅哥才是一直在找他的人，你们问问他到底去没去过枯井。', push: { zhao: 2 } }],
    hao: [{ kind: 'truth', say: '我想过要他死，可我没来得及。证据会说话。' }, { kind: 'evade', say: '我不想再说了，大家自己判断吧。' }]
  },
  idle: {
    li: ['这破学校，以后打死我也不晚上来了。', '霸哥平时那么横，怎么就……'],
    wang: ['……贝多芬的眼睛，根本没动。', '我想回去了。'],
    zhao: ['七大不可思议……说到底都是人吓人。', '这个赌，谁也没赢。'],
    lin: ['我到现在手还在抖……', '那天晚上的月亮好白。'],
    hao: ['我妆都哭花了，你们还问。', '早知道就不该来。']
  },
  about: {
    'li:wang': '王学习和霸哥是一个高中的，霸哥平时没少使唤他。',
    'li:zhao': '赵帅哥是新来的，出手大方，跟霸哥称兄道弟。',
    'li:lin': '林校花是霸哥的未婚妻，家里给定的亲。',
    'li:hao': '郝闺蜜……霸哥那阵子在追她，她一直吊着霸哥。',
    'wang:li': '李小弟……张恶霸最殷勤的跟班。',
    'wang:zhao': '赵帅哥是张恶霸新交的朋友，看着很有钱。我跟他说不上话。',
    'wang:lin': '她是张恶霸的未婚妻。我跟她说不上话。',
    'wang:hao': '郝闺蜜是林校花叫来的。',
    'zhao:li': '李小弟是恶霸的跟班，天天跟在他屁股后面。',
    'zhao:wang': '王学习是恶霸的高中同学，恶霸老拿他撒气。',
    'zhao:hao': '林校花的闺蜜。恶霸那阵子在追她。',
    'hao:li': '他跟着张恶霸跑前跑后的。',
    'hao:wang': '王学习话少，那晚老被张恶霸使唤。',
    'hao:zhao': '赵帅哥是张恶霸的朋友，试胆就是他俩打赌打出来的。'
  },
  planCaption: 'H 大校园 · 中元节夜',
  plan: { walls: [[.03, .03, .97, .03], [.03, .03, .03, .97], [.97, .03, .97, .97], [.03, .97, .97, .97]],
    rects: [[.06, .08, .3, .52, '旧教学楼'], [.4, .08, .22, .26, '新教学楼'], [.42, .44, .18, .2, '校长像'], [.72, .08, .22, .32, '枯井（东北角）'], [.06, .68, .32, .26, '小树林（西南角）'], [.66, .7, .18, .2, '门卫室']],
    labels: [[.9, .93, '后门', 13], [.5, .93, '正门', 13], [.21, .45, '2 楼厕所 · 4 楼生物室 · 5 楼音乐室', 10]] },
  planAreas: [[.06, .08, .36, .6, null, '旧教学楼：生物室、厕所这些地方，第二轮可以深入调查'], [.4, .08, .62, .34, null, '新教学楼：那晚没人进去过']],
  spots: { c_body: [.79, .22], c_stone: [.88, .32], c_map: [.51, .56], c_pit: [.22, .84], c_guard: [.75, .82] },
  clues: {
    c_body: { r: 1, title: '枯井里的尸体', text: '张恶霸的尸体在枯井里被发现，脸上带着诡异的微笑，身上有摔进井里的伤痕，没有挣扎的痕迹。初步判断死亡时间在晚上 11 点到 12 点之间。' },
    c_stone: { r: 1, title: '井边的大石头', text: '枯井旁边有一块四五十斤重的大石头。熟悉周边的学校职工说，以前从没见过这里有石头。' },
    c_guard: { r: 1, title: '门卫大爷', text: '门卫是个驼背、腿脚不便的大爷。他说快到 12 点时有人敲他的窗户，他拿着铁棒出去查看，从正门那边走到校长像，看见几个人影；他一走近，那些人就尖叫着跑了。' },
    c_pit: { r: 1, title: '小树林里的深坑', text: '小树林里有一个被简单遮掩的深坑，坑里有一个长发白衣的假人和一截绳子。' },
    c_map: { r: 1, title: '学校简易地图', text: '从旧教学楼走到校长像约 3 分钟，走到小树林、枯井各约 5 分钟；枯井到小树林走路要 10 分钟，跑起来大约 7–8 分钟。' },

    c_poison: { r: 2, scene: true, title: '尸检：死因', text: '张恶霸死于吸入毒粉“死亡微笑”：肺部麻痹、全身僵硬、面部抽成微笑，几分钟内窒息。结合尸僵，死亡时间约在 11:30 到 11:40 之间。血液里还检出致幻成分。这种毒粉在黑市上通常和一瓶事先服用的解药配套出售。' },
    c_toilet: { r: 2, scene: true, title: '2 楼厕所最后一格', text: '旧教学楼 2 楼东头厕所最后一格：隔间地上撒落少许白色粉末，角落有一小片撕下的说明书，上面写着“……投放前请提前服下配套药剂……”。' },
    c_li_cousin: { r: 2, owner: 'li', title: '李小弟的表哥', text: '李小弟有个表哥叫李大哥，曾和张恶霸在同一所高中，现在腿有残疾。', sus: { li: 1 } },
    c_li_receipt: { r: 2, owner: 'li', title: '李小弟的黑市收据', text: '一张黑市收据：商品编号 HX-03，致幻液剂一小瓶。', sus: { li: 1 } },
    c_wang_med: { r: 2, owner: 'wang', title: '旧病历', text: '王学习那里有一堆跌打药和骨科病历，日期都是六七年前的。', sus: { wang: 1 } },
    c_wang_receipt: { r: 2, owner: 'wang', title: '王学习的黑市收据', text: '一张黑市收据：商品编号 SM-11，昏迷喷雾一支；商品编号 XB-02，血浆袋两个。', sus: { wang: 1 } },
    c_zhao_photo: { r: 2, owner: 'zhao', title: '钱包里的合影', text: '赵帅哥的钱包里有一张他小时候和一个女人的合影。经指认，这个女人是张恶霸的后妈。', sus: { zhao: 1.5 } },
    c_zhao_poor: { r: 2, owner: 'zhao', title: '赵帅哥的家底', text: '赵帅哥在学校出手阔绰，和张恶霸一样像个富二代。可调查发现他早年丧父、母亲改嫁，一直跟条件一般的亲戚生活。', sus: { zhao: .5 } },
    c_zhao_letter: { r: 2, owner: 'zhao', title: '一封情书', text: '赵帅哥家里有一封林校花写给他的情书。', sus: { lin: .5 } },
    c_lin_diary: { r: 2, owner: 'lin', title: '林校花的日记', text: '林校花的日记本上写着：“如果他死了多好。”', sus: { lin: .5 } },
    c_lin_contract: { r: 2, owner: 'lin', title: '结婚合同', text: '林校花家里有一份结婚合同：她毕业后就和张恶霸举行婚礼，附带张氏集团和林氏集团的合作事宜。', sus: { lin: .5 } },
    c_lin_receipt: { r: 2, owner: 'lin', title: '林校花的黑市收据', text: '一张黑市收据：商品编号 DS-07，粉剂一盒，另附配套口服液剂一瓶。品名一栏被撕掉了。', sus: { lin: .5 } },
    c_hao_receipt: { r: 2, owner: 'hao', title: '假发和假人的收据', text: '郝闺蜜有一张购买假发和假人的收据。', sus: { hao: 1.5 } },
    c_hao_photo: { r: 2, owner: 'hao', title: '郝闺蜜的合影', text: '郝闺蜜家里有一张她和一个差不多大的漂亮女生的亲密合影。经指认，那个女生就是被张恶霸强奸后、在小树林里上吊的女生。', sus: { hao: 1.5 } }
  },
  facts: {
    f_li_ev: { who: 'li', title: '李小弟：灯灭后一直在旧楼里', text: '李小弟：灯一灭我就吓跑了，后来一直在旧楼里，11:40 才出来去校长像' },
    f_li_5f: { who: 'li', t: '11:20', title: '李小弟：和郝闺蜜上 5 楼，给霸哥递了瓶水', text: '李小弟：跑到二楼又折回去，在生物室门口碰到郝闺蜜，11:20 一起上 5 楼音乐室，看见霸哥和王学习；我给霸哥递了一瓶水，郝闺蜜拉霸哥说悄悄话，霸哥就让我和王学习去 2 楼厕所，他和郝闺蜜去了小树林' },
    f_li_drug: { who: 'li', title: '李小弟：水里放了迷幻药', text: '李小弟：那瓶水里放了我从黑市买的强力迷幻药——我想让他出丑、出事', sus: { li: .5 } },
    f_li_ghost: { who: 'li', t: '11:22', title: '李小弟：2 楼厕所里有“女鬼”', text: '李小弟：11:22 前后在 2 楼厕所门口，我说要开最后一格的门，里面传出女人的哭声，门慢慢开了，伸出一只惨白的手；我和王学习吓得往两边跑' },
    f_li_3f: { who: 'li', t: '11:25', title: '李小弟：躲在 3 楼西头楼梯，赵帅哥来问过', text: '李小弟：我躲到 3 楼西头的楼梯角；11:25 左右赵帅哥上来拍我肩膀，问霸哥去哪了，我说去了小树林' },
    f_li_statue: { who: 'li', t: '11:40', title: '李小弟：11:40 出楼，和郝闺蜜先到校长像', text: '李小弟：11:40 我出楼想去小树林看看，远远看见一个女生从小树林往校长像走，跟过去才知道是郝闺蜜；11:45 我俩到校长像时没人，过 5 分钟林校花来了，又过 5 分钟王学习，快 12 点赵帅哥才到' },
    f_li_cousin: { who: 'li', title: '李小弟：表哥被张恶霸打断了腿', text: '李小弟：我表哥李大哥高中时被张恶霸打断了腿，一辈子毁了；我跟着他就是为了报复' },
    f_wang_ev: { who: 'wang', title: '王学习：灯灭后没出楼', text: '王学习：灯灭以后我没出过旧楼，后来回了 4 楼生物室，11:45 才出楼去校长像' },
    f_wang_up: { who: 'wang', t: '11:20', title: '王学习：被张恶霸揪去 5 楼', text: '王学习：灯灭后我蹲在生物室门口，被张恶霸揪起来，11:20 到了 5 楼音乐室；后来李小弟和郝闺蜜也上来了' },
    f_wang_blood: { who: 'wang', t: '11:15', title: '王学习：水龙头的血是血包', text: '王学习：11:15 在生物室，水龙头根本没流血，是我手里捏爆了血包，又故意摔灭手电', sus: { wang: .5 } },
    f_wang_5f: { who: 'wang', t: '11:20', title: '王学习：在 5 楼准备了昏迷药手帕', text: '王学习：11:20 在 5 楼，我准备了喷了黑市昏迷药的手帕，想迷倒他推下楼装成意外；刚要动手，李小弟和郝闺蜜进来了', sus: { wang: .5 } },
    f_wang_ghost: { who: 'wang', t: '11:22', title: '王学习：2 楼厕所里有“女鬼”', text: '王学习：张恶霸搂着郝闺蜜走了，打发我和李小弟去 2 楼厕所；11:22 前后最后一格传出女人的哭声，门开了，伸出一只惨白的手，我们俩各自跑了' },
    f_wang_clean: { who: 'wang', t: '11:25', title: '王学习：回生物室擦血到 11:45', text: '王学习：11:25 前后我回了 4 楼生物室，借着手机光把地上的血擦干净、血包袋冲进水管，一直弄到 11:45 才出楼' },
    f_wang_shadow: { who: 'wang', t: '11:45', title: '王学习：看见一个男人从枯井方向跑开', text: '王学习：11:45 出楼去校长像，半路看见一个男人的身影从枯井方向匆匆往小树林跑；我绕去枯井边看了看，没敢往井里看，11:55 才到校长像' },
    f_wang_bully: { who: 'wang', title: '王学习：高中三年被张恶霸霸凌', text: '王学习：高中三年被张恶霸霸凌，药瓶和病历我都留着；他还打断过李大哥的腿' },
    f_zhao_ev: { who: 'zhao', title: '赵帅哥：在校园里找张恶霸', text: '赵帅哥：灯一灭大家都散了，后来我在校园里找张恶霸，最后去了校长像' },
    f_zhao_stone: { who: 'zhao', t: '11:20', title: '赵帅哥：井边的石头是他放的', text: '赵帅哥：灯灭以后我先跑去枯井，11:20 在井边放了一块大石头，打算把他骗过去推下井、再用石头砸', sus: { zhao: 1 } },
    f_zhao_chase: { who: 'zhao', t: '11:25', title: '赵帅哥：3 楼问过李小弟，11:30 到小树林', text: '赵帅哥：11:25 回旧楼，看见楼上有间教室亮着微光；在 3 楼碰到李小弟，他说张恶霸去了小树林；11:30 到小树林只看见郝闺蜜，她说张恶霸发了疯往教学楼跑了' },
    f_zhao_well: { who: 'zhao', t: '11:40', title: '赵帅哥：11:40 到枯井时人已经死了', text: '赵帅哥：我猜他去了枯井，11:40 赶到时他坐在井边一动不动，脸上挂着诡异的笑——已经死了。我怕被怀疑，把他推进井里' },
    f_zhao_guard: { who: 'zhao', t: '11:50', title: '赵帅哥：是他敲的门卫窗户', text: '赵帅哥：然后我绕路，11:50 前后去敲了门卫的窗户，骗他出来巡逻，好把大家吓跑、别去枯井' },
    f_zhao_mom: { who: 'zhao', title: '赵帅哥：张恶霸的后妈是他亲妈', text: '赵帅哥：张恶霸的后妈是我亲妈，他天天拿她撒气；我装成富二代接近他，试胆就是我设的局' },
    f_lin_lie: { who: 'lin', t: '11:50', title: '林校花：一直躲在 3 楼教室，谁也没看见', text: '林校花：灯灭以后我一直躲在 3 楼的一间教室里，谁也没看见，看时间差不多，11:50 才去的校长像' },
    f_lin_lie2: { who: 'lin', title: '林校花：在旧楼里呆了半天，谁也没碰见', text: '林校花：我在旧教学楼里呆了半天，谁也没碰见' },
    f_lin_ghost: { who: 'lin', title: '林校花：我不在 2 楼', text: '林校花：我又不在 2 楼，厕所的事我不知道' },
    f_lin_crack: { who: 'lin', title: '林校花改口：装鬼的是我，但没去过枯井', text: '林校花：厕所里装鬼的是我，我只是害怕被他们笑话；后来我跑出楼，一直在楼外躲着，没去过枯井' },
    f_lin_saw: { who: 'lin', title: '林校花：什么都没看见', text: '林校花：我躲在教室里，什么都没看见' },
    f_lin_frame: { who: 'lin', title: '林校花：看见赵帅哥往枯井跑', text: '林校花：我躲在 3 楼教室的时候，从窗口看见赵帅哥往枯井那边跑' },
    f_lin_victim: { who: 'lin', title: '林校花：他花天酒地，还打我', text: '林校花：他是我爸给我定的未婚夫。他花天酒地，还打我' },
    f_lin_love: { who: 'lin', title: '林校花：我们在培养感情', text: '林校花：他是我的未婚夫，我们在培养感情' },
    f_lin_zhao: { who: 'lin', title: '林校花：和赵帅哥是普通同学', text: '林校花：赵帅哥人很好，我们是普通同学' },
    f_lin_nobuy: { who: 'lin', title: '林校花：没去过黑市', text: '林校花：黑市？我一个女生去那种地方干嘛' },
    f_lin_buy: { who: 'lin', title: '林校花：收据是买化妆品的', text: '林校花：那张黑市收据是买化妆品的' },
    f_hao_ev: { who: 'hao', title: '郝闺蜜：回 4 楼找大家，后来去校长像', text: '郝闺蜜：跑散以后我回 4 楼找大家，后来就去校长像了' },
    f_hao_5f: { who: 'hao', t: '11:20', title: '郝闺蜜：约张恶霸去小树林', text: '郝闺蜜：我回 4 楼碰到李小弟，11:20 一起上 5 楼找到张恶霸，悄悄约他跟我去小树林' },
    f_hao_forest: { who: 'hao', t: '11:25', title: '郝闺蜜：张恶霸见了假人发疯跑了', text: '郝闺蜜：11:25 到小树林，我布置的上吊假人一出来，他突然大叫“不要杀我”，抱着头往枯井方向跑了' },
    f_hao_pit: { who: 'hao', title: '郝闺蜜：深坑是她挖的', text: '郝闺蜜：深坑是我挖的，假人是我买的；我想把他推进坑里再用石头砸死，装成失足', sus: { hao: 1 } },
    f_hao_zhao: { who: 'hao', t: '11:30', title: '郝闺蜜：骗走了追来的赵帅哥', text: '郝闺蜜：11:30 赵帅哥追到小树林，我怕他看见坑，骗他说张恶霸往教学楼跑了；他走后我把坑遮了遮' },
    f_hao_cousin: { who: 'hao', title: '郝闺蜜：上吊的女生是她表姐', text: '郝闺蜜：在小树林上吊的那个女生，是我表姐。是张恶霸害死了她' },
    d_drug: { who: 'deduce', title: '张恶霸喝了李小弟的迷幻药', text: '推论：张恶霸喝了李小弟递的那瓶下了迷幻药的水，所以一见假人就看见“真鬼”、发疯跑向枯井', sus: { li: -.5 } },
    d_cause: { who: 'deduce', title: '死因是“死亡微笑”毒粉', text: '推论：死因是吸入“死亡微笑”毒粉；坠井、井边的石头、小树林的深坑都没要他的命', sus: { hao: -1, zhao: -1 } },
    d_ghost: { who: 'deduce', title: '厕所里装鬼的是林校花', text: '推论：11:22 前后郝闺蜜正跟张恶霸往小树林走——2 楼厕所里装女鬼的女人只能是林校花', sus: { lin: 2 } },
    d_wang_clear: { who: 'deduce', title: '王学习 11:45 前一直在楼里', text: '推论：赵帅哥 11:25 看见楼上教室亮着微光，正是王学习在生物室擦血——他 11:45 前一直在楼里', sus: { wang: -2 } },
    d_li_clear: { who: 'deduce', title: '李小弟买的是致幻液剂，不是毒粉', text: '推论：李小弟从黑市买的是致幻液剂，不是“死亡微笑”毒粉——他想让张恶霸出丑，毒死张恶霸的另有其人', sus: { li: -1.5 } },
    d_hao_clear: { who: 'deduce', title: '郝闺蜜 11:30–11:40 都在小树林', text: '推论：11:30 郝闺蜜在小树林拦住赵帅哥，11:40 李小弟又看见她从小树林往校长像走；枯井来回要跑 15 分钟，张恶霸死的时候她不在井边', sus: { hao: -1.5 } },
    d_zhao_late: { who: 'deduce', title: '赵帅哥到枯井时人已经死了', text: '推论：张恶霸 11:25 从小树林跑向枯井，赵帅哥 11:30 才到小树林，又被郝闺蜜引向教学楼；他 11:40 绕到枯井时人已经死了', sus: { zhao: -2 } },
    d_lin_out: { who: 'deduce', title: '林校花说谎：装鬼时见过人', text: '推论：林校花说一直躲着、谁也没见过，可 11:22 在 2 楼厕所装鬼吓人的就是她——她在说谎；11:25 以后到 11:50 出现在校长像之前，没有任何人见过她', sus: { lin: 1.5 } },
    d_lin_poison: { who: 'deduce', title: '林校花的收据：毒粉配解药', text: '推论：林校花那张收据是“粉剂一盒配口服液剂一瓶”，正是“死亡微笑”连解药一起卖的样子', sus: { lin: 1 } },
    d_lin: { who: 'deduce', title: '撒毒粉的是林校花', text: '推论：林校花躲在 2 楼厕所拆毒药、服解药，被人撞见就装鬼；之后谎称一直躲着、一路没人见过——追到枯井撒出“死亡微笑”的是林校花', sus: { lin: 2.5 } }
  },
  topics: [{ id: 'buy', q: '你在黑市买过什么？' }, { id: 'ghost', q: '2 楼厕所里的“女鬼”，你知道什么？' }],
  topicScope: {
    buy: '他从黑市或别处买过的东西（迷幻药、昏迷药、血包、假人假发、收据上的东西）以及用途',
    ghost: '2 楼东头厕所最后一格的“女鬼”：谁在里面、谁被吓跑、他对这件事知道什么'
  },
  topicWords: { ghost: /厕所|女鬼|哭声|白手|隔间|装鬼/, buy: /黑市|收据|买了?什么|买过|假人|假发|血包|迷幻药|昏迷药/ },
  ans: {
    li: {
      where: [
        { when: P => P.brk('li', 'where'), kind: 'truth', say: '……我说。我跑到二楼又折回去，在生物室门口碰到郝闺蜜，11:20 一起上 5 楼音乐室，霸哥和王学习都在。我给霸哥递了瓶水，郝闺蜜拉着他说悄悄话，霸哥就打发我和王学习去 2 楼厕所，他和郝闺蜜去了小树林。在厕所……最后一格里有女人在哭，伸出一只白手！我吓得躲到 3 楼西头楼梯角，11:25 左右赵帅哥上来问霸哥去哪了。11:40 我出楼，远远看见郝闺蜜从小树林往校长像走，就跟过去了，11:45 到的。', reveal: ['f_li_5f', 'f_li_ghost', 'f_li_3f', 'f_li_statue'] },
        { kind: 'evade', say: '灯一灭我就吓跑了，后来一直在旧楼里躲着，11:40 才出来去校长像等大家。', reveal: ['f_li_ev'] }
      ],
      saw: [{ kind: 'truth', say: '11:40 我出楼的时候，远远看见一个女生从小树林往校长像走，跟过去才知道是郝闺蜜。我俩 11:45 到的校长像，一个人都没有。过了 5 分钟林校花来了，又过 5 分钟王学习，快 12 点赵帅哥才来。然后门卫就来了。', reveal: ['f_li_statue'] }],
      victim: [{ when: P => P.has('c_li_cousin') || P.brk('li', 'victim'), kind: 'truth', say: '……行吧。我表哥李大哥，高中时被他打断了腿，一辈子就毁了。我跟着他，就是想找机会让他遭报应。', reveal: ['f_li_cousin'] },
        { kind: 'evade', say: '霸哥是我大哥，我跟着他混。' }],
      buy: [{ when: P => P.has('c_li_receipt') || P.brk('li', 'buy'), kind: 'truth', say: '……是强力迷幻药。我放在给霸哥的那瓶水里了。我只想让他出丑，让他自己作死，没想要他的命。', reveal: ['f_li_drug'] },
        { kind: 'evade', say: '买东西？这跟霸哥的事有什么关系。' }],
      ghost: [{ when: P => P.brk('li', 'where') || P.brk('li', 'ghost'), kind: 'truth', say: '霸哥打发我和王学习去 2 楼厕所。我说开最后一格看看，里面就传出女人的哭声，门慢慢开了，伸出一只惨白的手……我们俩吓得往两边跑。', reveal: ['f_li_ghost'] },
        { kind: 'evade', say: '厕所……别提了，我不想再想起来。' }]
    },
    wang: {
      where: [
        { when: P => P.brk('wang', 'where') && (P.has('c_wang_receipt') || P.brk('wang', 'buy')), kind: 'truth', say: '……好，我全说。水龙头根本没流血，是我手里捏爆了血包，又故意把手电摔灭。我蹲在门口，被他揪去 5 楼音乐室。我准备了喷了昏迷药的手帕，想迷倒他推下楼……刚要动手，李小弟和郝闺蜜进来了。后来他搂着郝闺蜜走了，打发我们去 2 楼厕所，最后一格里有女人在哭，伸出一只白手，我们俩吓得往两边跑。我回生物室把血擦干净、血包冲进水管，弄到 11:45 才出楼。', reveal: ['f_wang_blood', 'f_wang_up', 'f_wang_5f', 'f_wang_ghost', 'f_wang_clean'] },
        { when: P => P.brk('wang', 'where'), kind: 'truth', say: '……我说。灯灭以后我蹲在生物室门口，被张恶霸揪去了 5 楼音乐室，后来李小弟和郝闺蜜也上来了。他搂着郝闺蜜走了，打发我和李小弟去 2 楼厕所——最后一格里有女人在哭，伸出一只白手，我们俩各自跑了。我回生物室……把地上弄干净，一直到 11:45 才出楼。', reveal: ['f_wang_up', 'f_wang_ghost', 'f_wang_clean'] },
        { kind: 'evade', say: '灯灭以后我……我没出过楼，后来回了 4 楼生物室，11:45 才出去。', reveal: ['f_wang_ev'] }
      ],
      saw: [{ kind: 'truth', say: '11:45 我出楼去校长像，半路看见一个男人的身影从枯井方向急匆匆往小树林跑。我……我绕去枯井边看了一眼，什么也没有，我不敢往井里看，就走了。', reveal: ['f_wang_shadow'] }],
      victim: [{ when: P => P.has('c_wang_med') || P.brk('wang', 'victim'), kind: 'truth', say: '高中三年，我被他打了三年。每一瓶药、每一张病历我都留着。他还打断过李大哥的腿。', reveal: ['f_wang_bully'] },
        { kind: 'evade', say: '我们……是高中同学。' }],
      buy: [{ when: P => P.has('c_wang_receipt') || P.brk('wang', 'buy'), kind: 'truth', say: '……是强力昏迷药，还有血包。水龙头的血是我捏爆的血包；昏迷药我喷在手帕上，可还没来得及用。', reveal: ['f_wang_blood', 'f_wang_5f'] },
        { kind: 'evade', say: '我……这个能不能不说。' }],
      ghost: [{ when: P => P.brk('wang', 'where') || P.brk('wang', 'ghost'), kind: 'truth', say: '张恶霸搂着郝闺蜜走了，打发我和李小弟去 2 楼厕所。最后一格传出女人的哭声，门开了，伸出一只惨白的手……我们俩各自跑了。', reveal: ['f_wang_ghost'] },
        { kind: 'evade', say: '我……我不想说那个厕所。' }]
    },
    zhao: {
      where: [
        { when: P => P.brk('zhao', 'where') && P.any('c_zhao_photo', 'f_wang_shadow', 'd_zhao_late'), kind: 'truth', say: '……我全说。灯一灭我就跑去了枯井，在井边放了一块大石头。11:25 回旧楼，看见楼上有间教室亮着一点光；在 3 楼碰到李小弟，他说张恶霸去了小树林。11:30 我到小树林只看见郝闺蜜，她说张恶霸疯了一样往教学楼跑了。我猜他去了枯井，11:40 赶到——他坐在井边，脸上挂着笑，已经死了。我怕说不清，把他推进了井里，又绕去敲门卫的窗户，骗他出来，好把大家吓散。', reveal: ['f_zhao_stone', 'f_zhao_chase', 'f_zhao_well', 'f_zhao_guard'] },
        { when: P => P.brk('zhao', 'where'), kind: 'crack', say: '11:25 我回旧楼找他，看见楼上有间教室亮着微光；在 3 楼碰到李小弟，他说张恶霸去了小树林。11:30 我到小树林只看见郝闺蜜，她说张恶霸往教学楼跑了。后来的事……我不想说。', reveal: ['f_zhao_chase'] },
        { kind: 'evade', say: '灯一灭大家都散了。后来我在校园里找张恶霸，最后去了校长像。', reveal: ['f_zhao_ev'] }
      ],
      saw: [{ when: P => P.brk('zhao', 'where'), kind: 'truth', say: '11:25 我看见旧楼上面有间教室亮着一点光。3 楼楼梯角躲着李小弟，吓得直哆嗦。' },
        { kind: 'evade', say: '黑灯瞎火的，能看见什么。' }],
      victim: [{ when: P => P.any('c_zhao_photo', 'c_zhao_poor') || P.brk('zhao', 'victim'), kind: 'truth', say: '……他的后妈，是我亲妈。他拿我妈撒气、动手动脚。我拿我爸的保险金装成富二代接近他，这次试胆，就是我设的局。', reveal: ['f_zhao_mom'] },
        { kind: 'evade', say: '试胆是我跟他打的赌。别的，我不想多说。' }],
      buy: [{ kind: 'truth', say: '我没去过黑市，也用不着。' }],
      ghost: [{ kind: 'truth', say: '那会儿我不在楼里，厕所的事我不知道。' }],
      about_lin: [{ when: P => P.has('c_zhao_letter'), kind: 'truth', say: '她给我写过情书。我跟她说了，她是恶霸的未婚妻，我不能接受。' },
        { kind: 'evade', say: '恶霸的未婚妻，同级的。别的……是她的私事。' }]
    },
    lin: {
      where: [
        { when: P => P.has('d_lin'), kind: 'crack', say: '你们……你们就是想找个人顶罪！厕所里装鬼的是我又怎么样？我后来一直在楼外躲着，我没去过枯井……我没有！', reveal: ['f_lin_crack'] },
        { when: P => P.has('d_ghost') && P.any('f_lin_lie', 'f_lin_lie2', 'f_lin_ghost'), kind: 'crack', say: '……好，厕所里那个是我！我吓得躲进最后一格，听见有人要开门，怕被他们笑话才装的鬼。后来我就跑出楼了，一直在楼外躲着，我没去过枯井！', reveal: ['f_lin_crack'] },
        { kind: 'lie', say: '灯一灭我就吓跑了，一直躲在 3 楼的一间教室里，谁也没看见。我看时间差不多了，11:50 才去的校长像。', reveal: ['f_lin_lie'] }
      ],
      ghost: [
        { when: P => P.has('d_lin'), kind: 'crack', say: '是我装的鬼又怎么样！我后来一直在楼外躲着，我没去过枯井……你们别逼我了！', reveal: ['f_lin_crack'] },
        { when: P => P.has('d_ghost') && P.any('f_lin_lie', 'f_lin_lie2', 'f_lin_ghost'), kind: 'crack', say: '……是我。我吓得躲进最后一格，听见有人要开门，怕被他们笑话才装的鬼。后来我就跑出楼了，一直在楼外躲着，我没去过枯井！', reveal: ['f_lin_crack'] },
        { kind: 'lie', say: '我又不在 2 楼，厕所的事我怎么知道？', reveal: ['f_lin_ghost'] }
      ],
      saw: [
        { when: P => P.has('f_lin_crack'), kind: 'crack', say: '我在楼外躲着，黑乎乎的，什么也没看清……' },
        { kind: 'lie', say: '我躲在教室里，什么都没看见……真的。', reveal: ['f_lin_saw'] }
      ],
      victim: [
        { when: P => P.has('c_lin_diary'), kind: 'crack', say: '……他是我爸给我定的未婚夫。他在外面花天酒地，我告他一状，他就打我。日记上那句话……谁没在生气的时候写过这种话？', reveal: ['f_lin_victim'] },
        { when: P => P.has('c_lin_contract'), kind: 'crack', say: '……那是我爸给我定的婚事。他在外面花天酒地，我告他一状，他就打我。', reveal: ['f_lin_victim'] },
        { kind: 'lie', say: '他是我的未婚夫。我们……在培养感情。', reveal: ['f_lin_love'] }
      ],
      buy: [
        { when: P => P.has('d_lin_poison'), kind: 'crack', say: '我……那盒东西我早就扔了！我从来没用过！' },
        { when: P => P.has('c_lin_receipt'), kind: 'lie', say: '那张收据是买化妆品的，黑市便宜，女生都知道。', reveal: ['f_lin_buy'] },
        { kind: 'lie', say: '黑市？我一个女生去那种地方干嘛。', reveal: ['f_lin_nobuy'] }
      ],
      about_zhao: [
        { when: P => P.has('c_zhao_letter'), kind: 'crack', say: '……情书是我写的，那是我一时糊涂。这跟他的死有什么关系！' },
        { kind: 'lie', say: '赵帅哥人很好，我们是普通同学。', reveal: ['f_lin_zhao'] }
      ],
      about_hao: [{ kind: 'truth', say: '郝闺蜜是我最好的朋友。不过……张恶霸那段时间一直在追她。' }],
      about_li: [{ kind: 'truth', say: '李小弟是他的跟班。' }],
      about_wang: [{ kind: 'truth', say: '王学习……是他的高中同学吧。' }]
    },
    hao: {
      where: [
        { when: P => P.brk('hao', 'where'), kind: 'truth', say: '……好吧。我回 4 楼碰到李小弟，11:20 一起上 5 楼找到张恶霸，我悄悄约他跟我去小树林。11:25 到了小树林，我事先挂好的上吊假人一出来，他突然大叫“不要杀我”，抱着头就往枯井那边跑了。11:30 赵帅哥追过来，我怕他发现那个坑，就骗他说张恶霸往教学楼跑了。我在林子里收拾了一会儿，11:40 往校长像走，李小弟也跟过来了。', reveal: ['f_hao_5f', 'f_hao_forest', 'f_hao_zhao'] },
        { kind: 'evade', say: '跑散了以后我回 4 楼找大家，后来就去校长像了。', reveal: ['f_hao_ev'] }
      ],
      saw: [{ when: P => P.brk('hao', 'where'), kind: 'truth', say: '他在小树林里叫得像见了鬼，抱着头往枯井的方向跑了。', reveal: ['f_hao_forest'] },
        { kind: 'evade', say: '黑灯瞎火的……我不想说。' }],
      victim: [{ when: P => P.has('c_hao_photo') || P.brk('hao', 'victim'), kind: 'truth', say: '……在小树林里上吊的那个女生，是我表姐。是他强奸了她、拍了照片威胁她。我考进 H 大，就是为了这个。', reveal: ['f_hao_cousin'] },
        { kind: 'evade', say: '他在追我。我吊着他玩儿呢。' }],
      buy: [{ when: P => P.has('c_hao_receipt') || P.brk('hao', 'buy'), kind: 'truth', say: '假发和假人是我买的，坑也是我挖的。我想把他推进坑里，用石头砸死，装成失足摔死的。可我还没来得及动手，他自己就疯了。', reveal: ['f_hao_pit'] },
        { kind: 'evade', say: '女孩子买点东西很正常吧。' }],
      ghost: [{ when: P => P.brk('hao', 'where'), kind: 'truth', say: '那时候我正跟张恶霸往小树林走，厕所里的事我不在场。' },
        { kind: 'evade', say: '那个我不清楚，你问去过的人。' }],
      about_lin: [{ kind: 'truth', say: '她不想嫁给张恶霸，可家里逼她。张恶霸还打她。' }]
    }
  },
  deck: {
    lin: {
      where: [
        { kind: 'lie', vol: 1, tip: '原文推荐的说法', say: '我在旧教学楼里呆了半天，谁也没碰见。', reveal: ['f_lin_lie2'] },
        { kind: 'crack', tip: '弃车保帅：只认装鬼', when: P => P.has('d_ghost'), say: '……好，厕所里那个是我！我怕被他们笑话才装的鬼。后来我就跑出楼了，一直在楼外躲着，我没去过枯井！', reveal: ['f_lin_crack'] }
      ]
    }
  },
  show: {
    li: {
      c_li_receipt: { say: '……', brk: ['buy', 'where'] }, c_li_cousin: { say: '……你们查到我表哥了。', brk: ['victim'] },
      f_hao_5f: { say: '……是，我也在 5 楼。', brk: ['where'] }, f_wang_up: { say: '……是，我也上了 5 楼。', brk: ['where'] },
      f_wang_ghost: { say: '……对，我也在厕所。', brk: ['where'] }
    },
    wang: {
      c_wang_receipt: { say: '……', brk: ['buy', 'where'] }, f_li_5f: { say: '……我说。', brk: ['where'] },
      f_li_ghost: { say: '……是，我也在厕所。', brk: ['where'] }, f_hao_5f: { say: '……是，我那时候在 5 楼。', brk: ['where'] },
      c_wang_med: { say: '……那些都是我高中挨的打。', brk: ['victim'] }
    },
    zhao: {
      c_stone: { when: P => P.has('c_zhao_photo') || P.brk('zhao', 'where'), say: '……那块石头是我搬的。', brk: ['where'] },
      f_li_3f: { say: '……是，我去 3 楼找过他。', brk: ['where'] }, f_hao_zhao: { say: '……是，我去过小树林。', brk: ['where'] },
      f_wang_shadow: { say: '……那个人是我。', brk: ['where'] }, c_zhao_photo: { say: '……', brk: ['victim', 'where'] },
      c_zhao_poor: { say: '……查得挺细。行，我不是什么富二代。', brk: ['victim'] }
    },
    lin: {
      c_lin_receipt: { say: '买化妆品的收据，有什么好看的。' },
      d_ghost: { say: '我……厕所里那个不是我！说不定真的是鬼！' },
      c_lin_diary: { say: '生气的时候随便写的……他花天酒地，还打我，我写两句气话不行吗？', reveal: ['f_lin_victim'] },
      c_lin_contract: { say: '那是我爸签的，不是我。' },
      c_poison: { say: '什么死亡微笑……我连听都没听过！' },
      c_toilet: { say: '厕所里有什么……关我什么事？' },
      c_zhao_letter: { say: '……那是我一时糊涂。这跟他的死有什么关系！' },
      d_lin_out: { say: '我……我躲在哪儿非要跟你们报备吗？' },
      d_lin_poison: { say: '那盒东西……我没用过，我早就扔了！' },
      d_lin: { say: '（声音发抖）你们没有证据……你们没有！' },
      f_li_3f: { say: '3 楼那么多教室，他在楼梯角，看不见我很正常。' }
    },
    hao: {
      c_hao_receipt: { say: '……', brk: ['buy', 'where'] }, c_pit: { when: P => P.has('c_hao_receipt'), say: '……坑是我挖的。', brk: ['buy'] },
      c_hao_photo: { say: '……', brk: ['victim'] }, f_li_5f: { say: '……我是约他去了小树林。', brk: ['where'] },
      f_wang_up: { say: '……是，我和李小弟上了 5 楼。', brk: ['where'] }, f_zhao_chase: { say: '……他是来过小树林。', brk: ['where'] }
    }
  },
  contra: [
    { a: 'f_lin_lie', b: 'd_ghost', who: 'lin', add: 1.5, by: ['wang', 'li', 'zhao'], say: '你说一直躲在 3 楼、谁也没看见？那时候郝闺蜜在去小树林的路上，2 楼厕所里装鬼的女人还能是谁？' },
    { a: 'f_lin_lie2', b: 'd_ghost', who: 'lin', add: 1.5, by: ['wang', 'li', 'zhao'], say: '你说在旧楼里谁也没碰见？2 楼厕所里装鬼吓人的就是你——你明明见过人。' },
    { a: 'f_lin_ghost', b: 'd_ghost', who: 'lin', add: 1, by: ['wang', 'li', 'zhao'], say: '你说你不在 2 楼？那 2 楼厕所里装鬼的女人是谁？' },
    { a: 'f_lin_crack', b: 'c_toilet', who: 'lin', add: 1, by: ['li', 'wang', 'zhao'], say: '你说躲进厕所只是害怕？那隔间地上的白粉、“提前服下配套药剂”的说明书是谁留下的？' },
    { a: 'f_lin_saw', b: 'f_lin_frame', who: 'lin', add: 1.5, by: ['li', 'wang', 'hao'], say: '刚才还说什么都没看见，现在又看见赵帅哥往枯井跑了？' },
    { a: 'f_lin_zhao', b: 'c_zhao_letter', who: 'lin', add: .5, by: ['li', 'wang', 'hao'], say: '林校花给赵帅哥写过情书，这也叫普通同学？' },
    { a: 'f_lin_love', b: 'c_lin_diary', who: 'lin', add: .5, by: ['wang', 'li', 'zhao'], say: '日记里写着“如果他死了多好”，这叫培养感情？' },
    { a: 'f_lin_nobuy', b: 'c_lin_receipt', who: 'lin', add: 1, by: ['li', 'wang', 'zhao'], say: '没去过黑市？那这张黑市收据是谁的？' },
    { a: 'f_lin_buy', b: 'd_lin_poison', who: 'lin', add: 1, by: ['li', 'wang', 'zhao'], say: '粉剂一盒、配套液剂一瓶——这是化妆品？' }
  ],
  links: [
    { a: 'c_li_receipt', b: 'f_li_5f', reveal: ['d_drug'] },
    { a: 'f_li_drug', b: 'f_hao_forest', reveal: ['d_drug'] },
    { a: 'c_poison', b: 'f_li_5f', reveal: ['d_drug'] },
    { a: 'c_poison', b: 'c_body', reveal: ['d_cause'] },
    { a: 'c_poison', b: 'c_stone', reveal: ['d_cause'] },
    { a: 'c_poison', b: 'c_pit', reveal: ['d_cause'] },
    { a: 'c_toilet', b: 'c_poison', reveal: ['d_cause'] },
    { a: 'f_li_ghost', b: 'f_hao_5f', reveal: ['d_ghost'], by: ['wang', 'zhao'] },
    { a: 'f_wang_ghost', b: 'f_hao_5f', reveal: ['d_ghost'], by: ['li', 'zhao'] },
    { a: 'f_li_ghost', b: 'f_li_5f', reveal: ['d_ghost'], by: ['wang', 'zhao'] },
    { a: 'f_wang_ghost', b: 'f_wang_up', reveal: ['d_ghost'], by: ['li', 'zhao'] },
    { a: 'f_zhao_chase', b: 'f_wang_clean', reveal: ['d_wang_clear'] },
    { a: 'c_li_receipt', b: 'c_poison', reveal: ['d_li_clear'] },
    { a: 'f_li_drug', b: 'c_poison', reveal: ['d_li_clear'] },
    { a: 'f_hao_zhao', b: 'f_li_statue', reveal: ['d_hao_clear'] },
    { a: 'f_zhao_chase', b: 'f_li_statue', reveal: ['d_hao_clear'] },
    { a: 'f_hao_zhao', b: 'f_zhao_well', reveal: ['d_zhao_late'] },
    { a: 'f_hao_forest', b: 'f_zhao_well', reveal: ['d_zhao_late'] },
    { a: 'f_lin_lie', b: 'd_ghost', reveal: ['d_lin_out'], by: ['wang', 'li', 'zhao'] },
    { a: 'f_lin_lie2', b: 'd_ghost', reveal: ['d_lin_out'], by: ['wang', 'li', 'zhao'] },
    { a: 'f_lin_ghost', b: 'd_ghost', reveal: ['d_lin_out'], by: ['wang', 'li', 'zhao'] },
    { a: 'c_poison', b: 'c_lin_receipt', reveal: ['d_lin_poison'] },
    { a: 'c_toilet', b: 'c_lin_receipt', reveal: ['d_lin_poison'] },
    { a: 'c_hao_receipt', b: 'c_pit', brk: { hao: ['buy', 'where'] } },
    { a: 'c_zhao_photo', b: 'c_stone', brk: { zhao: ['where'] } },
    { a: 'c_zhao_photo', b: 'c_zhao_poor', brk: { zhao: ['victim'] } },
    { a: 'c_li_cousin', b: 'f_wang_bully', brk: { li: ['victim'] } },
    { a: 'c_guard', b: 'f_li_statue', brk: { zhao: ['where'] } },
    { a: 'f_wang_shadow', b: 'c_stone', brk: { zhao: ['where'] } },
    { a: 'd_ghost', b: 'c_toilet', reveal: ['d_lin'], say: false },
    { a: 'd_lin_out', b: 'c_toilet', reveal: ['d_lin'], say: false },
    { a: 'd_lin_out', b: 'd_lin_poison', reveal: ['d_lin'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['zhao', 'hao'], say: '他脸上那个笑……就像传说里枯井叫人下去陪它一样。' },
    { id: 'o2', who: ['wang', 'li'], say: '身上只有摔进井的伤，一点挣扎的痕迹都没有。人是摔死的吗？' },
    { id: 'o3', who: ['li', 'wang'], say: '小树林那个坑里有个长头发的假人。有人在扮“白衣女鬼”。' },
    { id: 'o4', who: ['hao', 'lin'], say: '快 12 点的时候，是谁去敲门卫的窗户？门卫一出来，我们全吓跑了。' },
    { id: 'p1', r: 2, when: P => P.has('c_poison') && !P.has('d_cause'), who: ['wang', 'li'], say: '他是中了“死亡微笑”的毒，吸进去就死。井、石头、坑，都不是死因。', reveal: ['d_cause'] },
    { id: 'p2', r: 2, when: P => P.has('d_ghost') && P.any('f_lin_lie', 'f_lin_lie2', 'f_lin_ghost') && !P.has('d_lin_out'), who: ['li', 'wang', 'zhao'], say: '厕所里装鬼的是林校花，她明明见过人，却说一直躲着、谁也没看见——那之后她到底去了哪？', reveal: ['d_lin_out'] },
    { id: 'p3a', r: 2, when: P => P.has('d_lin_out', 'c_toilet') && !P.has('d_lin'), who: ['li', 'wang', 'zhao'], say: '厕所最后一格撒着白粉，还有“提前服下配套药剂”的说明——装鬼的林校花那会儿正在拆毒药。11:25 以后谁也没见过她……在枯井边撒毒粉的，是她。', reveal: ['d_lin'] },
    { id: 'p3b', r: 2, when: P => P.has('d_lin_out', 'd_lin_poison') && !P.has('d_lin'), who: ['li', 'wang', 'zhao'], say: '她那张收据是粉剂配解药，正是“死亡微笑”的卖法；11:25 以后又谁也没见过她——在枯井边撒毒粉的，是林校花。', reveal: ['d_lin'] },
    { id: 'p4', r: 2, when: P => P.has('f_wang_shadow') && !P.brk('zhao', 'where'), who: ['wang', 'li'], show: { to: 'zhao', id: 'f_wang_shadow' } }
  ],
  rebut: [
    { cut: 'd_ghost', say: '厕所里那个怎么就是我？说不定真的是鬼！这学校本来就闹鬼！', counter: '世上没有鬼。那个时候郝闺蜜正跟张恶霸往小树林走，六个人里另一个女生，只有你。', counterBy: ['li', 'wang', 'zhao'], counterWhen: P => P.any('f_hao_5f', 'f_li_5f', 'f_wang_ghost') },
    { cut: 'd_lin', say: '什么厕所、什么毒粉！我一个女生，一路都在躲，你们凭什么说是我？', counter: '一路都在躲？11:22 你在 2 楼厕所装鬼，之后到 11:50 谁也没见过你——正好是追去枯井的时间。', counterBy: ['li', 'wang', 'zhao'], counterWhen: P => P.has('d_lin_out') },
    { cut: 'd_lin_out', say: '没人看见我，就说明我去了枯井？那天晚上谁不是一个人躲着！', counter: '别人的去向一条条都对上了，只有你，先说了谎，之后又没人见过。', counterBy: ['li', 'wang', 'zhao'], counterWhen: P => P.any('d_wang_clear', 'd_hao_clear', 'd_zhao_late') }
  ],
  frame: { say: '有件事我一直不敢说。我躲在 3 楼教室的时候，从窗口看见赵帅哥往枯井那边跑。', reveal: ['f_lin_frame'], push: { zhao: 3 } },
  questions: [
    { q: '张恶霸真正的死因是什么？', opts: ['吸入“死亡微笑”毒粉', '坠井摔死', '被石头砸死', '迷幻药过量'], a: 0 },
    { q: '2 楼厕所里吓跑李小弟和王学习的“女鬼”是谁？', opts: ['林校花', '郝闺蜜', '李小弟自导自演', '真的有鬼'], a: 0 },
    { q: '张恶霸为什么在小树林里突然发疯？', opts: ['他喝了李小弟下了迷幻药的水', '王学习的昏迷药', '他真的看见了鬼', '郝闺蜜推了他'], a: 0 },
    { q: '王学习 11:45 看见从枯井方向跑向小树林的男人是谁？', opts: ['赵帅哥', '张恶霸', '李小弟', '门卫'], a: 0 },
    { q: '林校花在枯井边撒毒粉，自己为什么没事？', opts: ['事先在厕所里服下了配套的解药', '她戴了口罩', '毒粉对女生无效', '她站在上风口'], a: 0 },
    { q: '小树林里的深坑和假人是谁布置的？', opts: ['郝闺蜜', '林校花', '赵帅哥', '李小弟'], a: 0 }
  ],
  sideText: { li: '隐瞒你在水里下迷幻药', wang: '隐瞒你在 5 楼准备昏迷药的计划', zhao: '隐瞒你把尸体推进井里、敲门卫窗户', hao: '隐瞒你挖坑设陷阱的事' },
  sides: {
    li: G => !G.pub.includes('f_li_drug') && !G.pub.includes('d_drug') && !G.pub.includes('d_li_clear'),
    wang: G => !G.pub.includes('f_wang_5f'),
    zhao: G => !G.pub.includes('f_zhao_well'),
    hao: G => !G.pub.includes('f_hao_pit')
  },
  timeline: [
    ['11:00', '翻墙进校，和王学习撬开旧楼大门；4 楼西头楼梯数台阶', '和李小弟撬开大门；数台阶', '数台阶，劝张恶霸接着玩', '数台阶，冲赵帅哥抛媚眼', '数台阶', '不耐烦，想回去'],
    ['11:15', '生物室，灯灭后跑下楼', '捏爆血包、摔灭手电，蹲在门口', '跑出旧楼', '尖叫“有血”，躲进 2 楼厕所最后一格', '跑到 2 楼又折回 4 楼', '最后出门，揪起王学习'],
    ['11:20', '和郝闺蜜上 5 楼，递了下迷幻药的水', '5 楼音乐室，昏迷药手帕没来得及用', '在枯井边放石头', '在厕所隔间里读毒药说明', '和李小弟上 5 楼，约张恶霸去小树林', '喝下迷幻药，跟郝闺蜜去小树林'],
    ['11:22', '在 2 楼厕所被“女鬼”吓跑', '被“女鬼”吓跑', '往回走', '装女鬼吓走两人', '往小树林走', '往小树林走'],
    ['11:25', '躲在 3 楼西头楼梯，赵帅哥来问', '回生物室擦血', '回旧楼，看见楼上微光，3 楼碰到李小弟', '服下解药出楼，看见张恶霸往枯井跑', '到小树林，假人落下', '见“鬼”发疯，往枯井跑'],
    ['11:30', '3 楼楼梯', '生物室擦血', '到小树林，被郝闺蜜骗往教学楼', '追着张恶霸', '拦住赵帅哥，然后遮坑', '往枯井跑'],
    ['11:33', '3 楼楼梯', '生物室', '往枯井赶', '在枯井边撒出“死亡微笑”', '遮坑', '遇害'],
    ['11:40', '出楼，远远看见郝闺蜜', '生物室', '到枯井，人已死，推进井里', '绕回旧楼外躲着', '从小树林往校长像走', '—'],
    ['11:45', '和郝闺蜜到校长像', '出楼，看见黑影从枯井往小树林跑', '往小树林跑，再绕去门卫室', '悄悄跟在王学习后面', '到校长像', '—'],
    ['11:50', '校长像', '到枯井边看了一眼', '敲门卫窗户', '到校长像，说“一直躲着谁也没见”', '校长像', '—'],
    ['11:55', '校长像', '到校长像', '绕路往校长像走', '校长像', '校长像', '—'],
    ['12:00', '门卫来了，尖叫着跑了', '门卫来了，跑了', '最后到，喊“多出来的第七个人”', '尖叫“有鬼”', '跑了', '—']
  ],
  endings: {
    lin: { title: '第七个人', text: '林校花被带走的那天，校园里又多了一个传说：中元节夜里，枯井边会站着一个穿裙子的女生，冲你笑。\n\n她说她只是不想嫁给那个人。黑市卖家给了她一盒“死亡微笑”，还附赠了一瓶解药——她在 2 楼厕所的隔间里服下了它。\n\n那天晚上，六个人里有四个想要张恶霸的命。只有她，把毒粉撒了出去。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n林校花在张恶霸的葬礼上哭得梨花带雨。张林两家的婚约自然作废了。\n\n那张黑市收据上的商品编号，再也没人去查。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n“七大不可思议”从此变成了“八大”。第八个是：一个人在枯井边笑着死去。' }
  },
  epilogues: [
    { role: 'li', text: G => G.pub.includes('f_li_drug') || G.pub.includes('d_drug') ? '李小弟：下迷幻药的事被查实，他被学校开除。他去看了表哥，第一次说了实话。' : '李小弟：他把那张收据撕了。表哥问他学校好不好，他说挺好的。' },
    { role: 'wang', text: G => G.pub.includes('f_wang_5f') ? '王学习：他承认了血包和昏迷药，背了处分。可他说，那是他第一次觉得自己不再是奴隶。' : '王学习：他把那些旧病历一张张烧掉了。' },
    { role: 'zhao', text: G => G.pub.includes('f_zhao_well') ? '赵帅哥：移尸的事查清了。他终于去找了他妈妈，说：“跟我回家吧。”' : '赵帅哥：他继续扮着富二代，直到父亲留下的钱花完。' },
    { role: 'hao', text: G => G.pub.includes('f_hao_pit') ? '郝闺蜜：那个坑被填平了。她在小树林里给表姐烧了一沓纸。' : '郝闺蜜：她一个人去小树林，把坑填上了。' }
  ],
  secrets: [
    { words: ['血包'], ok: ['f_wang_blood', 'f_wang_5f', 'c_wang_receipt'] },
    { words: ['迷幻药'], ok: ['f_li_drug', 'd_drug'] },
    { words: ['昏迷药', '手帕'], ok: ['f_wang_5f', 'c_wang_receipt'] },
    { words: ['表哥', '李大哥'], ok: ['c_li_cousin', 'f_li_cousin', 'f_wang_bully'] },
    { words: ['表姐', '强奸'], ok: ['c_hao_photo', 'f_hao_cousin'] },
    { words: ['假发'], ok: ['c_hao_receipt', 'f_hao_pit'] },
    { words: ['后妈', '亲妈'], ok: ['c_zhao_photo', 'f_zhao_mom'] },
    { words: ['保险金', '装成富二代', '不是什么富二代'], ok: ['c_zhao_poor', 'f_zhao_mom'] },
    { words: ['情书'], ok: ['c_zhao_letter'] },
    { words: ['病历', '霸凌'], ok: ['c_wang_med', 'f_wang_bully'] },
    { words: ['石头是我', '搬的石头', '放了一块大石头'], ok: ['f_zhao_stone'] },
    { words: ['擦血', '擦干净'], ok: ['f_wang_clean', 'd_wang_clear'] },
    { words: ['推进井', '推下井', '敲门卫', '敲了窗户'], ok: ['f_zhao_well', 'f_zhao_guard'] },
    { words: ['挖的坑', '坑是我', '假人是我'], ok: ['f_hao_pit'] },
    { words: ['死亡微笑', '解药', '毒粉'], ok: ['c_poison', 'd_cause', 'c_toilet'] },
    { words: ['配套', '说明书'], ok: ['c_toilet', 'c_lin_receipt'] }
  ],
  confess: /(?<!不)是我(杀|害死|毒死|撒的|下的手|下的毒|干的)|(?<!不是)我(杀了|害死|毒死|下的手|下的毒)|(?<![不没])人是我|粉是我|毒是我|我撒(了|的)毒|我追到(了)?枯井|(?<!没)我去(过|了)枯井/
});
