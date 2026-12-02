/* 《校园不可思议事件》：原文 text/xy_*.txt。简写格式（05_lite.js 编译）。
   中元节夜，六个大学生在 H 大旧教学楼“试胆”，张恶霸死在东北角的枯井里，脸上挂着诡异的微笑。 */
SC_ORDER.push('xiaoyuan');
defineScript({
  id: 'xiaoyuan', title: '校园不可思议事件', sub: '中元节试胆大会', minutes: '40–55 分钟',
  blurb: '中元节夜里，六个年轻人翻墙进了 H 大，去验证“校园七大不可思议”。数台阶、看会流血的水龙头……灯一灭，所有人四散奔逃。第二天，张恶霸被发现死在东北角的枯井里，脸上挂着诡异的微笑。五个人里，至少有四个想要他的命——但只有一个人得手了，也只有那个人会说谎。',
  victim: '张恶霸', victimId: 'zhang', victimAlias: ['恶霸', '霸哥'], killer: 'lin', suspects: ['li', 'wang', 'zhao', 'lin', 'hao'],
  bg: 'xy_bg', truth: 'xy_truth',
  whereQ: '生物室灯灭以后，你跑去了哪里？之后都在哪？', sawQ: '那天夜里你看到或听到了什么？', victimQ: '你和张恶霸是什么关系？',
  detTitle: '市局刑警', detBook: '你是市局刑警。\n\n中元节晚上 11 点，六个大学生从后门翻墙进了 H 大，去旧教学楼验证“七大不可思议”。11:15 他们在 4 楼数台阶，11:20 到 4 楼生物室看水龙头——王学习的手上一片血红，手电筒摔灭，所有人四散逃开。约好午夜在校长像前集合，可快到 12 点时门卫拿着铁棒出来巡逻，大家尖叫着翻墙跑了。\n\n第二天，张恶霸的尸体在校园东北角的枯井里被发现。\n\n五个人都和他有仇。只有凶手会说谎——其他人也许干过见不得人的事，会隐瞒，但不会编造。',
  roles: {
    li: { name: '李小弟', seal: '李', title: '张恶霸最“忠实”的跟班', color: '#4a5d7a', book: 'xy_li', alias: ['小弟', '跟班', '李'],
      intro: '我是李小弟，霸哥的兄弟。霸哥出了事，我比谁都难受。',
      voice: '油滑的跟班，说话殷勤、爱拍马屁，一提到“表哥”语气就变了', dodge: ['我就是跟着霸哥混的，别的不知道。', '我吓坏了，哪记得那么多。'] },
    wang: { name: '王学习', seal: '王', title: '内向的学霸，张恶霸的高中同学', color: '#5c6f7a', book: 'xy_wang', alias: ['学霸', '王'],
      intro: '我……我叫王学习。我和张恶霸是高中同学。那天晚上我真的很害怕。',
      voice: '胆小内向的学霸，说话小声、结结巴巴，说起高中的事会突然咬紧牙', dodge: ['我……我不记得了。', '我太害怕了，一直躲着。'] },
    zhao: { name: '赵帅哥', seal: '赵', title: '富二代，张恶霸的好兄弟', color: '#2f5f4f', book: 'xy_zhao', alias: ['帅哥', '赵'],
      intro: '我是赵帅哥。试胆是我提的，跟恶霸打了个赌。谁知道会出这种事。',
      voice: '潇洒的富家公子，说话轻松自信，被戳到身世时会冷下来', dodge: ['这跟今晚的事没关系。', '我就是找他找了一晚上。'] },
    lin: { name: '林校花', seal: '林', title: '校花，张恶霸的未婚妻', color: '#a04848', book: 'xy_lin', alias: ['校花', '未婚妻', '林'],
      intro: '我是林校花，张恶霸是我……未婚夫。那天晚上我吓坏了，一直躲着，什么也没看见。',
      voice: '娇弱的校花，说话柔声细气、动不动就说害怕，被逼急了会掉眼泪', dodge: ['我好害怕，别问我了。', '我一直躲着，什么都不知道。'] },
    hao: { name: '郝闺蜜', seal: '郝', title: '林校花的好闺蜜', color: '#8a4a6a', book: 'xy_hao', alias: ['闺蜜', '郝'],
      intro: '我是郝闺蜜，校花的好朋友。是她叫我来的。张恶霸……那段时间是在追我。',
      voice: '妖艳明丽的女生，说话带笑、会撩人，提到小树林会突然沉默', dodge: ['女孩子的事，你问那么多干嘛。', '我不想说。'] }
  },
  planCaption: 'H 大校园 · 中元节夜',
  plan: { walls: [[.03, .03, .97, .03], [.03, .03, .03, .97], [.97, .03, .97, .97], [.03, .97, .97, .97]],
    rects: [[.06, .08, .3, .52, '旧教学楼'], [.4, .08, .22, .26, '新教学楼'], [.42, .44, .18, .2, '校长像'], [.72, .08, .22, .32, '枯井（东北角）'], [.06, .68, .32, .26, '小树林（西南角）'], [.66, .7, .18, .2, '门卫室']],
    labels: [[.9, .93, '后门', 13], [.21, .3, '2 楼厕所 · 4 楼生物室 · 5 楼音乐室', 10]] },
  spots: { c_body: [.79, .22], c_stone: [.88, .32], c_map: [.51, .56], c_pit: [.22, .84], c_guard: [.75, .82] },
  clues: {
    c_body: { r: 1, title: '枯井里的尸体', text: '张恶霸的尸体在枯井里被发现，脸上带着诡异的微笑，身上有摔进井里的伤痕，没有挣扎的痕迹。死亡时间在晚上 11 点到 12 点之间。' },
    c_stone: { r: 1, title: '井边的大石头', text: '枯井旁边有一块四五十斤重的大石头。熟悉周边的学校职工说，以前从没见过这里有石头。' },
    c_guard: { r: 1, title: '门卫大爷', text: '门卫是个驼背、腿脚不便的大爷。他说快到 12 点时有人敲他的窗户，他拿着铁棒出去查看，在校长像前看见几个人影；他一走过去，那些人就尖叫着跑了。' },
    c_pit: { r: 1, title: '小树林里的深坑', text: '小树林里有一个被简单遮掩的深坑，坑里有一个长发白衣的假人和一截绳子。' },
    c_map: { r: 1, title: '学校简易地图', text: '从旧教学楼到小树林、校长像、枯井，走路都要 5 分钟；枯井到小树林走路要 10 分钟，跑起来大约 7–8 分钟。' },

    c_poison: { r: 2, scene: true, title: '尸检：死因', text: '经检验，张恶霸是中毒死亡。毒药叫“死亡微笑”，是一种可吸入的粉末，吸入后不久就会窒息而死，死者面部会留下微笑一样的表情。' },
    c_li_cousin: { r: 2, owner: 'li', title: '李小弟的表哥', text: '李小弟有个表哥叫李大哥，曾和张恶霸在同一所高中，现在有些残疾。', sus: { li: 1 } },
    c_li_receipt: { r: 2, owner: 'li', title: '李小弟的黑市收据', text: '一张黑市收据，只有商品编号，不知道买的是什么。', sus: { li: 1.5 } },
    c_wang_med: { r: 2, owner: 'wang', title: '旧病历', text: '王学习那里有一堆跌打药和骨科病历，日期都是六七年前的。', sus: { wang: 1 } },
    c_wang_receipt: { r: 2, owner: 'wang', title: '王学习的黑市收据', text: '一张黑市收据，只有商品编号，不知道买的是什么。', sus: { wang: 1.5 } },
    c_zhao_photo: { r: 2, owner: 'zhao', title: '钱包里的合影', text: '赵帅哥的钱包里有一张他小时候和一个女人的合影。经指认，这个女人是张恶霸的后妈。', sus: { zhao: 1.5 } },
    c_zhao_poor: { r: 2, owner: 'zhao', title: '赵帅哥的家底', text: '赵帅哥在学校出手阔绰，和张恶霸一样像个富二代。可调查发现他早年丧父、母亲改嫁，一直跟条件一般的亲戚生活。', sus: { zhao: 1 } },
    c_zhao_letter: { r: 2, owner: 'zhao', title: '一封情书', text: '赵帅哥家里有一封林校花写给他的情书。', sus: { lin: 1 } },
    c_lin_diary: { r: 2, owner: 'lin', title: '林校花的日记', text: '林校花的日记本上写着：“如果他死了多好。”', sus: { lin: 1.5 } },
    c_lin_contract: { r: 2, owner: 'lin', title: '结婚合同', text: '林校花家里有一份结婚合同：她毕业后就和张恶霸举行婚礼，附带张氏集团和林氏集团的合作事宜。', sus: { lin: 1 } },
    c_lin_receipt: { r: 2, owner: 'lin', title: '林校花的黑市收据', text: '一张黑市收据，只有商品编号，不知道买的是什么。', sus: { lin: 1.5 } },
    c_hao_receipt: { r: 2, owner: 'hao', title: '假发和假人的收据', text: '郝闺蜜有一张购买假发和假人的收据。', sus: { hao: 1.5 } },
    c_hao_photo: { r: 2, owner: 'hao', title: '郝闺蜜的合影', text: '郝闺蜜家里有一张她和一个差不多大的漂亮女生的亲密合影。经指认，那个女生就是被张恶霸强奸后、在小树林里上吊的女生。', sus: { hao: 1.5 } }
  },
  facts: {
    f_li_ev: { who: 'li', text: '李小弟：灯灭以后吓得跑下楼，在教学楼里躲着，后来去了校长像' },
    f_li_5f: { who: 'li', t: '11:20', text: '李小弟：跑到二楼又折回去，在生物室门口碰到郝闺蜜，一起上 5 楼音乐室，看见霸哥和王学习；我给霸哥递了一瓶水，郝闺蜜拉霸哥说悄悄话，霸哥就让我和王学习去 2 楼厕所，他和郝闺蜜去了小树林' },
    f_li_drug: { who: 'li', text: '李小弟：那瓶水里放了我从黑市买的强力迷幻药——我想让他出丑、出事', sus: { li: .5 } },
    f_li_ghost: { who: 'lin', t: '11:22', text: '李小弟：在 2 楼厕所门口我说要开最后一格的门，里面传出女人的哭声，门慢慢开了，伸出一只惨白的手；我和王学习吓得往两边跑' },
    f_li_3f: { who: 'li', t: '11:25', text: '李小弟：我一直躲在 3 楼楼梯角，谁也没上下过；赵帅哥上来拍我肩膀问霸哥去哪了，我说去了小树林' },
    f_li_statue: { who: 'li', t: '11:45', text: '李小弟：后来往小树林走，半路遇见郝闺蜜，一起去校长像，11:45 到时没人；过 5 分钟林校花来了，又过 5 分钟王学习，快 12 点赵帅哥才到' },
    f_li_cousin: { who: 'li', text: '李小弟：我表哥李大哥高中时被张恶霸打断了腿，一辈子毁了；我跟着他就是为了报复' },
    f_wang_ev: { who: 'wang', text: '王学习：灯灭以后我一直在 4 楼生物室待着，谁也没看见' },
    f_wang_blood: { who: 'wang', t: '11:20', text: '王学习：水龙头没流血，是我手里捏爆了血包，又故意摔灭手电；我躲在门口，被张恶霸揪去 5 楼音乐室', sus: { wang: .5 } },
    f_wang_5f: { who: 'wang', t: '11:20', text: '王学习：我在 5 楼准备了喷了黑市昏迷药的手帕，想迷倒他推下楼装成意外；刚要动手，李小弟和郝闺蜜进来了', sus: { wang: .5 } },
    f_wang_ghost: { who: 'lin', t: '11:22', text: '王学习：在 2 楼厕所，最后一格传出女人的哭声，门开了，伸出一只惨白的手；我和李小弟各自跑了' },
    f_wang_clean: { who: 'wang', t: '11:30', text: '王学习：我回 4 楼生物室把地上的血擦干净、血包冲进水管，一直弄到 11:45 才出楼' },
    f_wang_shadow: { who: 'zhao', t: '11:45', text: '王学习：11:45 出楼去校长像，半路看见一个男人的身影从枯井方向匆匆往小树林跑；我绕去枯井边看了看，没敢往井里看，就去了校长像' },
    f_wang_bully: { who: 'wang', text: '王学习：高中三年被张恶霸霸凌，药瓶和病历我都留着；他还打断过李大哥的腿' },
    f_zhao_ev: { who: 'zhao', text: '赵帅哥：我一直在校园里找张恶霸，最后去了校长像' },
    f_zhao_stone: { who: 'zhao', t: '11:20', text: '赵帅哥：灯灭以后我先跑去枯井，在井边放了一块大石头，打算把他骗过去推下井、再用石头砸', sus: { zhao: 1 } },
    f_zhao_chase: { who: 'zhao', t: '11:30', text: '赵帅哥：11:25 回旧楼，看见楼上有间教室亮着微光；在 3 楼碰到李小弟，他说张恶霸去了小树林；11:30 到小树林只看见郝闺蜜，她说张恶霸发了疯往教学楼跑了' },
    f_zhao_well: { who: 'zhao', t: '11:40', text: '赵帅哥：我猜他去了枯井，11:40 赶到时他坐在井边一动不动，脸上挂着诡异的笑——已经死了。我怕被怀疑，把他推进井里' },
    f_zhao_guard: { who: 'zhao', t: '11:55', text: '赵帅哥：然后我绕路去敲了门卫的窗户，骗他出来巡逻，好把大家吓跑、别去枯井' },
    f_zhao_mom: { who: 'zhao', text: '赵帅哥：张恶霸的后妈是我亲妈，他天天打她；我装成富二代接近他，试胆就是我设的局' },
    f_lin_lie: { who: 'lin', t: '11:50', text: '林校花：灯灭以后我一直躲在 3 楼的一间教室里，谁也没看见，看时间差不多才去校长像' },
    f_lin_frame: { who: 'zhao', t: '11:35', text: '林校花：我从 3 楼教室窗口看见赵帅哥往枯井那边跑' },
    f_lin_victim: { who: 'lin', text: '林校花：他是我爸给我定的未婚夫。他花天酒地，还打我' },
    f_hao_ev: { who: 'hao', text: '郝闺蜜：跑散以后我回 4 楼找大家，后来就去校长像了' },
    f_hao_5f: { who: 'hao', t: '11:20', text: '郝闺蜜：我回 4 楼碰到李小弟，一起上 5 楼找到张恶霸，悄悄约他跟我去小树林' },
    f_hao_forest: { who: 'hao', t: '11:25', text: '郝闺蜜：11:25 到小树林，我布置的上吊假人一出来，他突然大叫“不要杀我”，抱着头往枯井方向跑了' },
    f_hao_pit: { who: 'hao', text: '郝闺蜜：深坑是我挖的，假人是我买的；我想把他推进坑里再用石头砸死，装成失足', sus: { hao: 1 } },
    f_hao_zhao: { who: 'zhao', t: '11:30', text: '郝闺蜜：赵帅哥追到小树林，我怕他看见坑，骗他说张恶霸往教学楼跑了；他走后我把坑遮了遮' },
    f_hao_cousin: { who: 'hao', text: '郝闺蜜：在小树林上吊的那个女生，是我表姐。是张恶霸害死了她' },
    d_drug: { who: 'deduce', text: '推论：张恶霸喝下了李小弟的迷幻药，所以一见假人就看见“真鬼”、发疯跑向枯井', sus: { li: -.5 } },
    d_cause: { who: 'deduce', text: '推论：死因是吸入“死亡微笑”毒粉；坠井、井边的石头、小树林的深坑都没要他的命', sus: { hao: -1.5, zhao: -1 } },
    d_ghost: { who: 'deduce', text: '推论：11:22 前后郝闺蜜和张恶霸在去小树林的路上——2 楼厕所里装女鬼的女人只能是林校花', sus: { lin: 2.5 } },
    d_wang_clear: { who: 'deduce', text: '推论：赵帅哥 11:25 看见楼上教室亮着微光，正是王学习在生物室擦血——他 11:45 前一直在楼里', sus: { wang: -2 } },
    d_lihao: { who: 'deduce', text: '推论：李小弟一直躲在 3 楼楼梯，之后和郝闺蜜一路同行到校长像——他俩都没去过枯井', sus: { li: -2, hao: -1.5 } },
    d_zhao_late: { who: 'deduce', text: '推论：张恶霸跑向枯井时，赵帅哥还在小树林里被郝闺蜜拦着；他 11:40 赶到时人已经死了', sus: { zhao: -2 } },
    d_lin_out: { who: 'deduce', text: '推论：林校花说一直躲在 3 楼教室，可李小弟就守在 3 楼楼梯、谁也没见过；她其实早就出了楼——11:25 到 11:45 没有人知道她在哪', sus: { lin: 2 } },
    d_lin: { who: 'deduce', text: '推论：从黑市买了东西、装女鬼吓走两人、谎称躲在 3 楼、一路没人见过——追到枯井撒出毒粉的是林校花', sus: { lin: 4 } }
  },
  topics: [{ id: 'buy', q: '你在黑市买过什么？' }],
  topicScope: { buy: '他从黑市或别处买过的东西（药、毒、迷幻药、血包、假人假发）以及用途' },
  topicWords: { buy: /黑市|收据|买|药|假人|假发|血包|毒/ },
  ans: {
    li: {
      where: [
        { when: P => P.brk('li', 'where'), kind: 'truth', say: '……我说。我跑到二楼又折回去，在生物室门口碰到郝闺蜜，一起上 5 楼音乐室，霸哥和王学习都在。我给霸哥递了瓶水，郝闺蜜拉着他说悄悄话，霸哥就打发我和王学习去 2 楼厕所，他和郝闺蜜去了小树林。在厕所……有个女鬼！我吓得躲到 3 楼楼梯角，一直没人经过，直到赵帅哥上来问霸哥去哪了。后来我往小树林走，半路碰到郝闺蜜，就一起去了校长像，11:45 到的。', reveal: ['f_li_5f', 'f_li_ghost', 'f_li_3f', 'f_li_statue'] },
        { kind: 'evade', say: '灯一灭我就吓跑了，在楼里躲了一阵，后来去校长像等大家。', reveal: ['f_li_ev'] }
      ],
      saw: [{ kind: 'truth', say: '我和郝闺蜜 11:45 先到的校长像，一个人都没有。过了 5 分钟林校花来了，又过 5 分钟王学习，快 12 点赵帅哥才来。然后门卫就来了。', reveal: ['f_li_statue'] }],
      victim: [{ when: P => P.has('c_li_cousin') || P.brk('li', 'victim'), kind: 'truth', say: '……行吧。我表哥李大哥，高中时被他打断了腿，一辈子就毁了。我跟着他，就是想找机会让他遭报应。', reveal: ['f_li_cousin'] },
        { kind: 'evade', say: '霸哥是我大哥，我跟着他混。' }],
      buy: [{ when: P => P.has('c_li_receipt') || P.brk('li', 'buy'), kind: 'truth', say: '……是强力迷幻药。我放在给霸哥的那瓶水里了。我只想让他出丑，让他自己作死，没想要他的命。', reveal: ['f_li_drug'] },
        { kind: 'evade', say: '没买过什么。' }],
      about_wang: [{ kind: 'truth', say: '王学习和霸哥是一个高中的。他跟我说过，霸哥高中就打断过人的腿。' }]
    },
    wang: {
      where: [
        { when: P => P.brk('wang', 'where'), kind: 'truth', say: '……好。水龙头根本没流血，是我手里捏爆了血包，又故意把手电摔灭。我躲在门口，被他揪去 5 楼音乐室。我准备了喷了昏迷药的手帕，想迷倒他推下楼……刚要动手，李小弟和郝闺蜜进来了。后来他打发我们去 2 楼厕所，最后一格里有女人在哭，伸出一只白手，我们俩吓得往两边跑。我回生物室把血擦干净、血包冲进水管，弄到 11:45 才出楼。', reveal: ['f_wang_blood', 'f_wang_5f', 'f_wang_ghost', 'f_wang_clean'] },
        { kind: 'evade', say: '灯灭以后我……我一直在 4 楼生物室待着，谁也没看见。', reveal: ['f_wang_ev'] }
      ],
      saw: [{ kind: 'truth', say: '11:45 我出楼去校长像，半路看见一个男人的身影从枯井方向急匆匆往小树林跑。我……我绕去枯井边看了一眼，什么也没有，我不敢往井里看，就走了。', reveal: ['f_wang_shadow'] }],
      victim: [{ when: P => P.has('c_wang_med') || P.brk('wang', 'victim'), kind: 'truth', say: '高中三年，我被他打了三年。每一瓶药、每一张病历我都留着。他还打断过李大哥的腿。', reveal: ['f_wang_bully'] },
        { kind: 'evade', say: '我们……是高中同学。' }],
      buy: [{ when: P => P.has('c_wang_receipt') || P.brk('wang', 'buy'), kind: 'truth', say: '……是强力昏迷药，还有血包。昏迷药我喷在手帕上，可还没来得及用。', reveal: ['f_wang_5f'] },
        { kind: 'evade', say: '我……我没去过黑市。' }]
    },
    zhao: {
      where: [
        { when: P => P.brk('zhao', 'where') && P.any('c_zhao_photo', 'c_stone', 'f_wang_shadow', 'd_zhao_late'), kind: 'truth', say: '……我全说。灯一灭我就跑去了枯井，在井边放了一块大石头。11:25 回旧楼，看见楼上有间教室亮着一点光；在 3 楼碰到李小弟，他说张恶霸去了小树林。11:30 我到小树林只看见郝闺蜜，她说张恶霸疯了一样往教学楼跑了。我猜他去了枯井，11:40 赶到——他坐在井边，脸上挂着笑，已经死了。我怕说不清，把他推进了井里，又绕去敲门卫的窗户，骗他出来，好把大家吓散。', reveal: ['f_zhao_stone', 'f_zhao_chase', 'f_zhao_well', 'f_zhao_guard'] },
        { when: P => P.brk('zhao', 'where'), kind: 'crack', say: '11:25 我回旧楼找他，看见楼上有间教室亮着微光；在 3 楼碰到李小弟，他说张恶霸去了小树林。11:30 我到小树林只看见郝闺蜜，她说张恶霸往教学楼跑了。', reveal: ['f_zhao_chase'] },
        { kind: 'evade', say: '我一直在校园里找张恶霸，找了一圈没找着，就去了校长像。', reveal: ['f_zhao_ev'] }
      ],
      saw: [{ when: P => P.brk('zhao', 'where'), kind: 'truth', say: '11:25 我看见旧楼上面有间教室亮着一点光。3 楼楼梯角躲着李小弟，吓得直哆嗦。' },
        { kind: 'evade', say: '黑灯瞎火的，能看见什么。' }],
      victim: [{ when: P => P.any('c_zhao_photo', 'c_zhao_poor') || P.brk('zhao', 'victim'), kind: 'truth', say: '……他的后妈，是我亲妈。他对我妈动手动脚、拿她撒气。我拿我爸的保险金装成富二代接近他，这次试胆，就是我设的局。', reveal: ['f_zhao_mom'] },
        { kind: 'evade', say: '我们是好兄弟。' }],
      buy: [{ kind: 'evade', say: '我没去过黑市，也用不着。' }],
      about_lin: [{ when: P => P.has('c_zhao_letter'), kind: 'truth', say: '她给我写过情书。我跟她说了，她是张恶霸的未婚妻，我不能接受。' }]
    },
    lin: {
      where: [{ kind: 'lie', say: '灯一灭我就吓跑了，一直躲在 3 楼的一间教室里，谁也没看见。我看时间差不多了，才去的校长像。', reveal: ['f_lin_lie'] }],
      saw: [{ kind: 'lie', say: '我躲在教室里，什么都没看见……真的。' }],
      victim: [
        { when: P => P.any('c_lin_contract', 'c_lin_diary'), kind: 'crack', say: '……他是我爸给我定的未婚夫。他在外面花天酒地，我告他一状，他就打我。日记上那句话……谁没在生气的时候写过这种话？', reveal: ['f_lin_victim'] },
        { kind: 'lie', say: '他是我的未婚夫。我们……在培养感情。' }
      ],
      buy: [{ kind: 'lie', say: '那张收据是买化妆品的，黑市便宜，女生都知道。' }],
      about_zhao: [{ kind: 'lie', say: '赵帅哥人很好，我们是普通同学。' }],
      about_hao: [{ kind: 'lie', say: '郝闺蜜是我最好的朋友。不过……张恶霸那段时间一直在追她。' }]
    },
    hao: {
      where: [
        { when: P => P.brk('hao', 'where'), kind: 'truth', say: '……好吧。我回 4 楼碰到李小弟，一起上 5 楼找到张恶霸，我悄悄约他跟我去小树林。11:25 到了小树林，我事先挂好的上吊假人一出来，他突然大叫“不要杀我”，抱着头就往枯井那边跑了。赵帅哥追过来，我怕他发现那个坑，就骗他说张恶霸往教学楼跑了。后来我往校长像走，路上碰到李小弟，就一起去了。', reveal: ['f_hao_5f', 'f_hao_forest', 'f_hao_zhao'] },
        { kind: 'evade', say: '跑散了以后我回 4 楼找大家，后来就去校长像了。', reveal: ['f_hao_ev'] }
      ],
      saw: [{ when: P => P.brk('hao', 'where'), kind: 'truth', say: '他在小树林里叫得像见了鬼，抱着头往枯井的方向跑了。', reveal: ['f_hao_forest'] },
        { kind: 'evade', say: '我没看见什么。' }],
      victim: [{ when: P => P.has('c_hao_photo') || P.brk('hao', 'victim'), kind: 'truth', say: '……在小树林里上吊的那个女生，是我表姐。是他强奸了她、拍了照片威胁她。我考进 H 大，就是为了这个。', reveal: ['f_hao_cousin'] },
        { kind: 'evade', say: '他在追我。我吊着他玩儿呢。' }],
      buy: [{ when: P => P.has('c_hao_receipt') || P.brk('hao', 'buy'), kind: 'truth', say: '假发和假人是我买的，坑也是我挖的。我想把他推进坑里，用石头砸死，装成失足摔死的。可我还没来得及动手，他自己就疯了。', reveal: ['f_hao_pit'] },
        { kind: 'evade', say: '没买过什么特别的。' }],
      about_lin: [{ kind: 'truth', say: '她不想嫁给张恶霸，可家里逼她。张恶霸还打她。' }]
    }
  },
  show: {
    li: { c_li_receipt: { say: '……', brk: ['buy', 'where'] }, c_li_cousin: { say: '……你们查到我表哥了。', brk: ['victim'] }, f_hao_5f: { say: '……是，我也在 5 楼。', brk: ['where'] } },
    wang: { c_wang_receipt: { say: '……', brk: ['buy', 'where'] }, f_li_5f: { say: '……我说。', brk: ['where'] }, c_wang_med: { say: '……那些都是我高中挨的打。', brk: ['victim'] } },
    zhao: { c_stone: { when: P => P.has('c_zhao_photo') || P.brk('zhao', 'where'), say: '……那块石头是我搬的。', brk: ['where'] }, f_li_3f: { say: '……是，我去 3 楼找过他。', brk: ['where'] }, f_wang_shadow: { say: '……那个人是我。', brk: ['where'] }, c_zhao_photo: { say: '……', brk: ['victim', 'where'] } },
    lin: {
      c_lin_receipt: { say: '买化妆品的收据，有什么好看的。' },
      d_ghost: { say: '我……我一直在 3 楼！厕所里那个不是我！' },
      c_lin_diary: { say: '生气的时候随便写的。', reveal: ['f_lin_victim'] },
      f_li_3f: { say: '3 楼那么多教室，他在楼梯角，看不见我很正常。' }
    },
    hao: { c_hao_receipt: { say: '……', brk: ['buy', 'where'] }, c_pit: { when: P => P.has('c_hao_receipt'), say: '……坑是我挖的。', brk: ['buy'] }, c_hao_photo: { say: '……', brk: ['victim'] }, f_li_5f: { say: '……我是约他去了小树林。', brk: ['where'] } }
  },
  contra: [
    { a: 'f_lin_lie', b: 'f_li_3f', who: 'lin', add: 3, by: ['li', 'wang'], say: '我一直守在 3 楼楼梯角，谁也没上下过。你说你躲在 3 楼教室——你是怎么上去的？' },
    { a: 'f_lin_lie', b: 'd_ghost', who: 'lin', add: 3, by: ['wang', 'li', 'hao'], say: '厕所里装鬼的是个女人，那时候郝闺蜜在小树林。你真的一直在 3 楼？' },
    { a: 'f_lin_frame', b: 'f_li_3f', who: 'lin', add: 2, by: ['li', 'zhao'], say: '你说你在 3 楼教室窗口看见赵帅哥——可 3 楼楼梯我一直守着，你根本不在楼里。' }
  ],
  links: [
    { a: 'c_li_receipt', b: 'f_li_5f', reveal: ['d_drug'] },
    { a: 'f_li_drug', b: 'f_hao_forest', reveal: ['d_drug'] },
    { a: 'c_poison', b: 'c_body', reveal: ['d_cause'] },
    { a: 'c_poison', b: 'c_stone', reveal: ['d_cause'] },
    { a: 'f_li_ghost', b: 'f_hao_5f', reveal: ['d_ghost'], by: ['wang', 'li', 'hao'] },
    { a: 'f_wang_ghost', b: 'f_hao_5f', reveal: ['d_ghost'], by: ['li', 'hao'] },
    { a: 'f_li_ghost', b: 'f_li_5f', reveal: ['d_ghost'], by: ['wang', 'hao'] },
    { a: 'f_zhao_chase', b: 'f_wang_clean', reveal: ['d_wang_clear'] },
    { a: 'f_li_3f', b: 'f_li_statue', reveal: ['d_lihao'] },
    { a: 'f_li_statue', b: 'f_hao_forest', reveal: ['d_lihao'] },
    { a: 'f_hao_zhao', b: 'f_zhao_well', reveal: ['d_zhao_late'] },
    { a: 'f_hao_forest', b: 'f_zhao_well', reveal: ['d_zhao_late'] },
    { a: 'f_lin_lie', b: 'f_li_3f', reveal: ['d_lin_out'], by: ['li', 'wang', 'zhao'] },
    { a: 'f_lin_lie', b: 'd_ghost', reveal: ['d_lin_out'], by: ['wang', 'hao'] },
    { a: 'c_hao_receipt', b: 'c_pit', brk: { hao: ['buy', 'where'] } },
    { a: 'c_zhao_photo', b: 'c_stone', brk: { zhao: ['where'] } },
    { a: 'd_lin_out', b: 'c_lin_receipt', reveal: ['d_lin'], say: false },
    { a: 'd_lin_out', b: 'c_poison', reveal: ['d_lin'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['zhao', 'hao'], say: '他脸上那个笑……就像传说里枯井叫人下去陪它一样。' },
    { id: 'o2', who: ['wang', 'li'], say: '身上只有摔进井的伤，一点挣扎的痕迹都没有。人是摔死的吗？' },
    { id: 'o3', who: ['li', 'wang'], say: '小树林那个坑里有个长头发的假人。有人在扮“白衣女鬼”。' },
    { id: 'o4', who: ['hao', 'lin'], say: '快 12 点的时候，是谁去敲门卫的窗户？门卫一出来，我们全吓跑了。' },
    { id: 'p1', r: 2, when: P => P.has('c_poison') && !P.has('d_cause'), who: ['wang', 'li'], say: '他是中了“死亡微笑”的毒，吸进去就死。井、石头、坑，都不是死因。', reveal: ['d_cause'] },
    { id: 'p2', r: 2, when: P => P.has('d_ghost') && !P.has('d_lin_out'), who: ['li', 'wang', 'hao'], say: '厕所里那个“女鬼”是林校花。她说一直躲在 3 楼——她到底去了哪？', reveal: ['d_lin_out'] },
    { id: 'p3', r: 2, when: P => P.has('d_lin_out') && P.any('c_lin_receipt', 'c_poison') && !P.has('d_lin'), who: ['li', 'wang', 'zhao', 'hao'], say: '装鬼吓走人、谎称躲在 3 楼、11:25 以后谁也没见过她，黑市还买过东西——在枯井边撒毒粉的，是林校花。', reveal: ['d_lin'] },
    { id: 'p4', r: 2, when: P => P.has('f_wang_shadow') && !P.brk('zhao', 'where'), who: ['wang', 'li'], show: { to: 'zhao', id: 'f_wang_shadow' } }
  ],
  rebut: [
    { cut: 'd_ghost', say: '厕所里那个怎么就是我？说不定真的是鬼！这学校本来就闹鬼！', counter: '世上没有鬼。那个时候郝闺蜜和张恶霸在一起，六个人里另一个女生，只有你。', counterWhen: P => P.any('f_hao_5f', 'f_li_5f') },
    { cut: 'd_lin', say: '收据是买化妆品的！我一个女生，一路都在躲，你们凭什么说是我？', counter: '买化妆品要去黑市？你说你躲在 3 楼，可 3 楼楼梯一直有人守着，谁也没见过你。', counterWhen: P => P.has('f_li_3f') }
  ],
  frame: { say: '有件事我一直不敢说。我在 3 楼教室窗口，看见赵帅哥往枯井那边跑。他一开始就想骗张恶霸去枯井！', reveal: ['f_lin_frame'], push: { zhao: 2 } },
  questions: [
    { q: '张恶霸真正的死因是什么？', opts: ['吸入“死亡微笑”毒粉', '坠井摔死', '被石头砸死', '迷幻药过量'], a: 0 },
    { q: '2 楼厕所里吓跑李小弟和王学习的“女鬼”是谁？', opts: ['林校花', '郝闺蜜', '张恶霸', '真的有鬼'], a: 0 },
    { q: '张恶霸为什么在小树林里突然发疯？', opts: ['他喝了李小弟下了迷幻药的水', '王学习的昏迷药', '他真的看见了鬼', '郝闺蜜推了他'], a: 0 },
    { q: '是谁把尸体推进井里、又去敲门卫的窗户？', opts: ['赵帅哥', '王学习', '郝闺蜜', '李小弟'], a: 0 },
    { q: '生物室水龙头的“血”是怎么回事？', opts: ['王学习手里捏爆了血包', '水管生锈', '林校花的恶作剧', '真的流出了血'], a: 0 },
    { q: '小树林里的深坑和假人是谁布置的？', opts: ['郝闺蜜', '林校花', '赵帅哥', '李小弟'], a: 0 }
  ],
  sideText: { li: '隐瞒你在水里下迷幻药', wang: '隐瞒你在 5 楼准备昏迷药的计划', zhao: '隐瞒你把尸体推进井里、敲门卫窗户', hao: '隐瞒你挖坑设陷阱的事' },
  sides: {
    li: G => !G.pub.includes('f_li_drug'),
    wang: G => !G.pub.includes('f_wang_5f'),
    zhao: G => !G.pub.includes('f_zhao_well'),
    hao: G => !G.pub.includes('f_hao_pit')
  },
  timeline: [
    ['11:00', '翻墙进校，撬开旧楼大门', '和李小弟撬开大门', '和大家一起', '一起', '一起', '一起'],
    ['11:15', '4 楼数台阶', '4 楼数台阶', '劝张恶霸接着玩', '4 楼数台阶', '4 楼数台阶', '不耐烦'],
    ['11:20', '跑下楼又折回，和郝闺蜜上 5 楼，递了下迷幻药的水', '捏爆血包、摔灭手电；被揪去 5 楼', '跑去枯井放石头', '尖叫，躲进 2 楼厕所最后一格', '折回 4 楼，和李小弟上 5 楼', '喝下迷幻药，跟郝闺蜜去小树林'],
    ['11:22', '在 2 楼厕所被“女鬼”吓跑，躲到 3 楼楼梯', '被“女鬼”吓跑，回生物室擦血', '—', '装女鬼吓走两人', '—', '—'],
    ['11:25', '3 楼楼梯，赵帅哥来问', '生物室擦血', '回旧楼，看见楼上微光，3 楼碰到李小弟', '服下解药，出楼', '到小树林，假人出场', '见“鬼”发疯，往枯井跑'],
    ['11:30', '往小树林走', '生物室', '到小树林，郝闺蜜骗他“往教学楼跑了”', '追着张恶霸', '拦住赵帅哥，遮坑', '—'],
    ['11:33', '半路遇郝闺蜜', '生物室', '赶往枯井', '在枯井边撒出“死亡微笑”', '和李小弟同行', '遇害'],
    ['11:40', '—', '—', '到枯井，发现已死，推进井里', '绕回旧楼外躲着', '—', '—'],
    ['11:45', '和郝闺蜜到校长像', '出楼，看见黑影从枯井往小树林跑', '往小树林跑，绕路', '跟在王学习后面', '到校长像', '—'],
    ['11:50', '校长像', '去枯井边看了一眼', '绕去敲门卫窗户', '到校长像', '校长像', '—'],
    ['12:00', '门卫来了，尖叫着跑了', '到校长像，门卫来了', '最后到，喊“多出来的第七个人”', '尖叫“有鬼”', '跑了', '—']
  ],
  endings: {
    lin: { title: '第七个人', text: '林校花被带走的那天，校园里又多了一个传说：中元节夜里，枯井边会站着一个穿裙子的女生，冲你笑。\n\n她说她只是不想嫁给那个人。黑市卖家给了她一盒“死亡微笑”，还附赠了一瓶解药。\n\n那天晚上，六个人里有四个想要张恶霸的命。只有她，把毒粉撒了出去。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n林校花在法庭外哭得梨花带雨。张林两家的婚约自然作废了。\n\n那张黑市收据上的商品编号，再也没人去查。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n“七大不可思议”从此变成了“八大”。第八个是：一个人在枯井边笑着死去。' }
  },
  epilogues: [
    { role: 'li', text: G => G.pub.includes('f_li_drug') ? '李小弟：下迷幻药的事被查实，他被学校开除。他去看了表哥，第一次说了实话。' : '李小弟：他把那张收据撕了。表哥问他学校好不好，他说挺好的。' },
    { role: 'wang', text: G => G.pub.includes('f_wang_5f') ? '王学习：他承认了血包和昏迷药，背了处分。可他说，那是他第一次觉得自己不再是奴隶。' : '王学习：他把那些旧病历一张张烧掉了。' },
    { role: 'zhao', text: G => G.pub.includes('f_zhao_well') ? '赵帅哥：移尸的事查清了。他终于去找了他妈妈，说：“跟我回家吧。”' : '赵帅哥：他继续扮着富二代，直到父亲留下的钱花完。' },
    { role: 'hao', text: G => G.pub.includes('f_hao_pit') ? '郝闺蜜：那个坑被填平了。她在小树林里给表姐烧了一沓纸。' : '郝闺蜜：她一个人去小树林，把坑填上了。' }
  ],
  secrets: [
    { words: ['血包'], ok: ['f_wang_blood', 'f_wang_5f'] },
    { words: ['迷幻药'], ok: ['f_li_drug', 'd_drug'] },
    { words: ['昏迷药', '手帕'], ok: ['f_wang_5f'] },
    { words: ['表哥', '李大哥'], ok: ['c_li_cousin', 'f_li_cousin', 'f_wang_bully'] },
    { words: ['表姐'], ok: ['c_hao_photo', 'f_hao_cousin'] },
    { words: ['后妈', '亲妈'], ok: ['c_zhao_photo', 'f_zhao_mom'] },
    { words: ['推进井', '推下井', '敲门卫', '敲了窗户'], ok: ['f_zhao_well', 'f_zhao_guard'] },
    { words: ['挖的坑', '假人是我'], ok: ['f_hao_pit'] },
    { words: ['死亡微笑', '解药', '毒粉'], ok: ['c_poison', 'd_cause'] }
  ]
});
