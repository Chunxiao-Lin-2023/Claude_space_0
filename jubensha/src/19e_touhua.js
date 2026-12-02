/* 双人探案《偷画者死》：改编自百变大侦探两人本《偷画者死》的复盘（text/th_truth.txt）。
   核心诡计是双胞胎换身份：画展上的“维肖纳”其实是董怀仁，山里那具穿着董怀仁衣服的尸体才是维肖纳。
   凶手角色名就叫“维肖纳”（带引号），复原题里问“他其实是谁”。原作的密码题去掉了。 */
SC_ORDER.push('touhua');
defineScript({
  id: 'touhua', pair: true, title: '偷画者死', sub: '画展失窃与山中尸体', minutes: '30–45 分钟',
  blurb: '名画家维肖纳的个人画展上，已故大师于敏洋的遗作《偷画贼》不翼而飞。三天后，有人在深山里董怀仁的小屋发现了那幅画——画旁边躺着一具死了好些天的尸体，穿着董怀仁的衣服。死的是谁？画是谁偷的？为什么要把画放在尸体旁边？',
  victim: '山中的死者', victimId: 'body', victimAlias: ['死者', '尸体', '董怀仁'], killer: 'wei', suspects: ['wei', 'shi', 'yang', 'xia'],
  bgText: '于敏洋大师生前收养过一对被遗弃在庙里的孤儿，教他们画画。哥哥维肖纳后来名满天下；弟弟董怀仁隐居深山，潜心作画，世人几乎没听说过他。\n\n大师去世后，他最后的作品《偷画贼》借给了维肖纳的个人画展。开展第二天夜里，这幅画被偷了。三天后，护林员在董怀仁山中的小屋里发现了它，旁边是一具已经死了好几天的尸体。\n\n画展的人都还在城里。你们两位侦探，一位查尸体，一位查画。',
  truth: 'th_truth',
  whereQ: '画丢的那天夜里你在哪？', sawQ: '画展这几天你看到过什么反常的事？', victimQ: '你认识山里那个人吗？',
  detBook: '一幅画失窃，一具尸体在深山小屋里被发现，画就放在尸体旁边。\n\n你们是两位搭档。材料分成两份：侦探·甲拿着山里尸体的尸检和身世档案，侦探·乙拿着画展和失窃案的材料。一个人看不全，要互相告诉对方。\n\n相关的四个人里只有凶手会说谎；别人也许藏着见不得人的事，会躲闪，但不会编造。\n\n要复原的不只是凶手：死的究竟是谁、画展上那个人是谁、画是谁偷的、为什么偷。',
  dets: { det: { title: '负责山中尸体' }, det2: { title: '负责画展失窃' } },
  crimeWord: '杀死山中死者的凶手',
  roles: {
    wei: { name: '“维肖纳”', seal: '维', title: '画展的主人，名画家', color: '#8a3a3a', alias: ['维肖纳', '维先生'],
      intro: '我是维肖纳，这次画展是我的。山里那个……是我弟弟董怀仁，我们好几年没见了。',
      voice: '清瘦的画家，说话不多但很稳，提到“师父”于敏洋时语气会变，尽量少谈自己的近况', dodge: ['我不想谈这个。', '这和画展有什么关系？'] },
    shi: { name: '诗墨瞳', seal: '诗', title: '画展策展人', color: '#7a5a9a', alias: ['诗小姐', '策展人'],
      intro: '诗墨瞳，这次画展是我策划的。画丢了，我比谁都急。',
      voice: '干练的策展人，说话快、爱抱怨，对维肖纳又捧又嫌', dodge: ['这个我不清楚。', '你问维肖纳去。'] },
    yang: { name: '杨景轩', seal: '杨', title: '画展雇的搬画工', color: '#5a6a4a', alias: ['搬画工', '小杨'],
      intro: '我叫杨景轩，在画展搬东西的。画丢那天晚上我是在仓库，可我真没拿。',
      voice: '身手利落的年轻人，嘴上客气，眼神总在打量东西值多少钱，被问到来历就打哈哈', dodge: ['我就一搬东西的。', '这我哪知道。'] },
    xia: { name: '夏语夕', seal: '夏', title: '来看画展的大学生', color: '#4a7a8a', alias: ['小夏', '夏同学'],
      intro: '我叫夏语夕，学画的学生。我是专门来看维肖纳的画的……不过有件事挺奇怪。',
      voice: '直率的女大学生，说话带点兴奋，讲到山里的事很认真', dodge: ['我不太确定。', '我也说不好。'] }
  },
  planCaption: '城里的画展 · 山中小屋',
  plan: { walls: [[.6, .05, .6, .95]],
    rects: [[.03, .08, .32, .4, '展厅'], [.37, .08, .2, .4, '休息室'], [.03, .55, .32, .4, '仓库'], [.37, .55, .2, .4, '监控室'], [.63, .08, .34, .4, '山中 董怀仁的小屋'], [.63, .55, .34, .4, '于敏洋旧居']] },
  spots: { c_frame: [.19, .3], c_yingcai: [.12, .2], c_lounge: [.47, .3], c_cctv: [.47, .78], c_cabin: [.8, .3], c_tizi: [.8, .72], c_palette: [.9, .86] },
  clues: {
    c_autopsy: { r: 0, holder: 'det', title: '尸检报告', text: '死者男性，三十多岁，死亡约七天——比画丢早了四天。胸口一处匕首刺伤，死前和人扭打过。身上穿着董怀仁的衣服，脸已经腐坏，难以辨认。' },
    c_orphan: { r: 0, holder: 'det', title: '庙里的收养记录', text: '三十多年前，庙里收留过一对被丢弃的双胞胎男婴，后被画家于敏洋领养，取名维肖纳、董怀仁。' },
    c_master: { r: 0, holder: 'det', title: '于敏洋的死', text: '于敏洋半年前死于心脏病发。邻居说，那天下午听见屋里有人大声争吵，后来看见维肖纳匆匆离开。没人叫救护车，第二天才被发现。' },
    c_theft: { r: 0, holder: 'det2', title: '失窃报告', text: '《偷画贼》在开展第二晚失窃。门窗完好，警报没响，展柜是用钥匙打开的——警方判断是内部人员所为。' },
    c_painting: { r: 0, holder: 'det2', title: '《偷画贼》', text: '于敏洋的遗作，画的是一个夜里抱着画逃走的人。画中人的衣角上，有一颗小小的星星标记。' },
    c_star: { r: 0, holder: 'det2', title: '维肖纳的底细', text: '维肖纳成名后应酬不断，这几年作品一幅不如一幅，已经一年多没有新作了。他所有画作的背面都盖着自己的标记：一颗星星。' },

    c_frame: { r: 1, title: '空画框', text: '展厅正中的展柜开着，《偷画贼》的画框还在，画被整张取走，裁得很齐。' },
    c_yingcai: { r: 1, title: '《映彩图》', text: '画展借来的另一幅于敏洋名作《映彩图》。翻到背面，角落里盖着一颗星星——维肖纳的标记，又被人用墨涂过。' },
    c_lounge: { r: 1, title: '休息室', text: '画架上一幅没画完的山水，笔法老练，颜料还没干。地上堆着十几张画废的草稿。' },
    c_cctv: { r: 1, title: '监控记录', text: '开展前几天，“维肖纳”每天半夜都在休息室画个不停。可去年电视台拍他的纪录片里，他对着画纸愁容满面，几个小时一笔都没下。' },
    c_cabin: { r: 1, title: '山中小屋', text: '小屋里摆满了画，画风和维肖纳早年很像，但更沉稳。尸体倒在画案前，《偷画贼》被端端正正地摆在他胸前。' },
    c_tizi: { r: 1, title: '旧居里的题字', text: '于敏洋旧居的墙上挂着一幅他亲笔的题字：“偷画者死”。落款日期是他去世前一周。' },
    c_palette: { r: 1, title: '墙上的调色板', text: '于大师生前用过的几块调色板挂在墙上，上面还留着他调的颜料。你想拿起来看看，被于家的后人厉声喝止。' },

    c_sketch: { r: 2, owner: 'wei', title: '“维肖纳”的速写本', text: '速写本上全是山、树和庙，笔法和山中小屋里那些画一模一样。最后一页写着：“师父，我做到了。”', sus: { wei: 2 } },
    c_mud: { r: 2, owner: 'wei', title: '“维肖纳”的鞋', text: '他的鞋底缝里卡着红色的山泥——和董怀仁小屋门前的土一样。他说自己好几年没进过山。', sus: { wei: 1.5 } },
    c_key: { r: 2, owner: 'wei', title: '展柜钥匙', text: '“维肖纳”的外套内袋里有一把展柜的备用钥匙。作为画展主人，他本来就有一把。', sus: { wei: 1 } },
    c_sms: { r: 2, owner: 'shi', title: '诗墨瞳的短信', text: '诗墨瞳发给维肖纳：“画丢了！你人呢？”——“上次核对画展你把时间地点全记错，这次又不见人，你到底怎么了？”', sus: { shi: .5 } },
    c_face: { r: 2, owner: 'yang', title: '杨景轩的旧照片', text: '杨景轩包里有一张旧照片，是个长相完全不同的男人，背后写着“K”。还有一本手册，记满了于敏洋旧居的平面图和“宝藏？”。', sus: { yang: 2 } },
    c_ytime: { r: 2, owner: 'yang', title: '杨景轩的工时表', text: '画丢那晚，杨景轩从 21:00 到 1:00 都登记在仓库搬画，仓库门口的打卡机能对上。', sus: { yang: -1 } },
    c_photo: { r: 2, owner: 'xia', title: '夏语夕的照片', text: '去年夏天，夏语夕在山里迷路时拍的照片：一间小屋，门口站着一个和维肖纳长得一模一样的男人。', sus: { xia: .5 } }
  },
  facts: {
    f_wei_lie: { who: 'wei', t: '开展第二晚', text: '“维肖纳”：画丢那天晚上我早早回酒店睡了，没在画展待着' },
    f_wei_crack: { who: 'wei', text: '“维肖纳”：……那晚我是在休息室画画。我是画展主人，在自己的地方画画不行吗' },
    f_wei_brother: { who: 'wei', text: '“维肖纳”：我和弟弟好几年没见了，我也好几年没进过山' },
    f_wei_frame: { who: 'yang', text: '“维肖纳”：画丢那晚，我看见那个搬画工在展厅附近转悠' },
    f_yang_saw: { who: 'wei', t: '开展第二晚', text: '杨景轩：画丢那晚我在仓库搬画，维肖纳先生一直在休息室画画，画到半夜' },
    f_yang_k: { who: 'yang', text: '杨景轩：……行，我就是 K。我整过容，混进来是冲着于敏洋的宝藏。可那幅画我没碰——它不值我出手' },
    f_shi_wrong: { who: 'wei', text: '诗墨瞳：开展前我跟维肖纳核对，他把时间地点全记错了；可他又天天半夜在画馆画个不停，像换了个人' },
    f_shi_dull: { who: 'wei', text: '诗墨瞳：说实话，他这两年已经画不出东西了，画展用的都是旧作' },
    f_xia_hermit: { who: 'xia', text: '夏语夕：去年我在山里迷路，一位画家收留过我一晚。他说他常年隐居，从不下山' },
    f_xia_left: { who: 'wei', text: '夏语夕：开展那天，“维肖纳”一看见我，脸色就变了，转身匆匆走了' },
    d_body: { who: 'deduce', text: '推论：死者死了七天，比画丢还早四天；双胞胎长得一样，穿谁的衣服都认不出——山里的尸体不一定是董怀仁' },
    d_swap: { who: 'deduce', text: '推论：真维肖纳早就画不出画、愁容满面；画展上的“维肖纳”却半夜画个不停，还记错画展时间地点——他是董怀仁假扮的', sus: { wei: 3 } },
    d_victim: { who: 'deduce', text: '推论：画展上的是董怀仁，那山里穿着董怀仁衣服的死者，就是维肖纳', sus: { wei: 1 } },
    d_xia: { who: 'deduce', text: '推论：“维肖纳”见到夏语夕就躲——他就是山里那个说自己从不下山的隐居画家', sus: { wei: 1.5 } },
    d_stole: { who: 'deduce', text: '推论：《映彩图》背面盖着维肖纳的星星，《偷画贼》画中人衣角也有星星——维肖纳偷过师父的画，《偷画贼》骂的就是他' },
    d_motive: { who: 'deduce', text: '推论：大师被维肖纳气得心脏病发、没人救；墙上“偷画者死”——董怀仁要替师父讨这笔债', sus: { wei: 1.5 } },
    d_thief: { who: 'deduce', text: '推论：内部人员、手里有钥匙、当晚就在休息室——偷画的是“维肖纳”；他把《偷画贼》摆在尸体胸前，是在完成“偷画者死”', sus: { wei: 2 } },
    d_k: { who: 'deduce', text: '推论：杨景轩是整容后的大盗 K，但当晚在仓库打卡到一点，盯的是于敏洋的宝藏，不是这幅画', sus: { yang: -2 } },
    d_treasure: { who: 'deduce', text: '推论：于家人什么都让看，唯独不许碰调色板；大师名作叫《映彩图》——他的“宝藏”是他自己调的颜料' },
    d_wei: { who: 'deduce', text: '推论：董怀仁杀了维肖纳、换上衣服冒名顶替，又偷画摆在尸体旁——凶手就是画展上的“维肖纳”', sus: { wei: 4 } }
  },
  topics: [{ id: 'paint', q: '你最近画了什么？画画还顺手吗？' }],
  topicScope: { paint: '自己最近的画作和画技' },
  topicWords: { paint: /画了|画技|新作|作品|顺手|灵感/ },
  ans: {
    wei: {
      where: [
        { when: P => P.any('f_yang_saw', 'c_cctv', 'c_key'), kind: 'lie', say: '……那晚我是在休息室画画。我是画展主人，在自己的地方画画不行吗？我一直画到半夜就走了，展厅那边我没去。', reveal: ['f_wei_crack'] },
        { kind: 'lie', say: '画丢那天晚上我早早回酒店睡了，没在画展待着。', reveal: ['f_wei_lie'] }
      ],
      saw: [{ kind: 'lie', say: '没什么反常的。硬要说的话……那个搬画工总在展厅附近转悠。', reveal: ['f_wei_frame'] }],
      victim: [{ kind: 'lie', say: '是我弟弟董怀仁。我和他好几年没见了，我也好几年没进过山。', reveal: ['f_wei_brother'] }],
      paint: [{ kind: 'lie', say: '还行。灵感这东西，时有时无。' }],
      about_xia: [{ kind: 'lie', say: '那个学生？不认识。' }]
    },
    shi: {
      where: [{ kind: 'truth', say: '我在办公室对第二天的账，十一点就走了。第二天一早才发现画没了。' }],
      saw: [{ kind: 'truth', say: '最反常的就是维肖纳。开展前我跟他核对，他把时间地点全记错了；可他又天天半夜在画馆画个不停，像换了个人。', reveal: ['f_shi_wrong'] }],
      victim: [{ kind: 'truth', say: '董怀仁？听维肖纳提过，没见过。', }],
      paint: [{ kind: 'truth', say: '我不画画。不过说实话，维肖纳这两年已经画不出东西了，画展用的全是旧作。', reveal: ['f_shi_dull'] }],
      about_wei: [{ kind: 'truth', say: '他这两年已经画不出东西了，画展用的全是旧作。我要不是看他名气……算了。', reveal: ['f_shi_dull'] }]
    },
    yang: {
      where: [{ kind: 'truth', say: '我在仓库搬画，九点干到一点，打卡机上都有。中间我去休息室借过一次火，维肖纳先生一直在里面画画，画到半夜。', reveal: ['f_yang_saw'] }],
      saw: [{ kind: 'truth', say: '维肖纳先生天天半夜在休息室画画，挺拼的。', reveal: ['f_yang_saw'] }],
      victim: [{ when: P => P.brk('yang', 'victim'), kind: 'truth', say: '……行，我就是 K。我整过容，混进来是冲着于敏洋的宝藏。可那幅画我没碰，它不值我出手。山里那个人我更不认识。', reveal: ['f_yang_k'] },
        { kind: 'evade', say: '不认识。我就是个搬东西的。' }],
      paint: [{ kind: 'evade', say: '我只会搬画，不会画画。' }]
    },
    xia: {
      where: [{ kind: 'truth', say: '我住学校宿舍，那晚没去画展。' }],
      saw: [{ kind: 'truth', say: '开展那天，维肖纳一看见我，脸色就变了，转身匆匆走了。我还想找他签名呢。', reveal: ['f_xia_left'] }],
      victim: [{ kind: 'truth', say: '去年夏天我在山里迷路，一位画家收留过我一晚。他说他常年隐居，从不下山。他长得……跟维肖纳特别像。', reveal: ['f_xia_hermit'] }],
      paint: [{ kind: 'truth', say: '我画得不好，所以才来看大师的画。' }]
    }
  },
  show: {
    wei: { c_sketch: { say: '画山画树，有什么奇怪的。' }, c_mud: { say: '城里也有红土。' }, d_swap: { say: '荒唐。我就是维肖纳。' }, c_photo: { say: '……长得像的人多了。' } },
    yang: { c_face: { say: '……', brk: ['victim'] } },
    shi: {}, xia: {}
  },
  contra: [
    { a: 'f_wei_lie', b: 'f_yang_saw', who: 'wei', add: 2.5, by: ['yang', 'shi'], say: '那晚我去休息室借火，你明明就在里面画画，怎么说回酒店了？' },
    { a: 'f_wei_lie', b: 'c_cctv', who: 'wei', add: 2, by: ['shi', 'yang'], say: '监控里你天天半夜在休息室，那晚也一样。' },
    { a: 'f_wei_brother', b: 'c_mud', who: 'wei', add: 2, by: ['xia', 'shi'], say: '好几年没进过山，鞋底怎么会有山里的红泥？' },
    { a: 'f_wei_frame', b: 'c_ytime', who: 'wei', add: 1.5, by: ['yang', 'shi'], say: '我那晚一直在仓库，打卡机记着呢，你看见的是谁？' }
  ],
  links: [
    { a: 'c_autopsy', b: 'c_orphan', reveal: ['d_body'] },
    { a: 'c_autopsy', b: 'c_theft', reveal: ['d_body'] },
    { a: 'c_star', b: 'c_cctv', reveal: ['d_swap'] },
    { a: 'c_star', b: 'f_shi_wrong', reveal: ['d_swap'], by: ['shi', 'yang'] },
    { a: 'f_shi_dull', b: 'c_lounge', reveal: ['d_swap'], by: ['shi', 'xia'] },
    { a: 'd_swap', b: 'd_body', reveal: ['d_victim'] },
    { a: 'd_swap', b: 'c_orphan', reveal: ['d_victim'] },
    { a: 'f_xia_hermit', b: 'f_xia_left', reveal: ['d_xia'], by: ['xia', 'shi'] },
    { a: 'c_photo', b: 'f_xia_left', reveal: ['d_xia'] },
    { a: 'c_yingcai', b: 'c_painting', reveal: ['d_stole'] },
    { a: 'c_star', b: 'c_painting', reveal: ['d_stole'] },
    { a: 'c_master', b: 'c_tizi', reveal: ['d_motive'] },
    { a: 'd_stole', b: 'c_tizi', reveal: ['d_motive'] },
    { a: 'c_theft', b: 'f_yang_saw', reveal: ['d_thief'], by: ['yang', 'shi'] },
    { a: 'c_key', b: 'c_cabin', reveal: ['d_thief'] },
    { a: 'c_theft', b: 'c_cabin', reveal: ['d_thief'] },
    { a: 'c_face', b: 'c_ytime', reveal: ['d_k'] },
    { a: 'f_yang_k', b: 'c_ytime', reveal: ['d_k'] },
    { a: 'c_palette', b: 'c_yingcai', reveal: ['d_treasure'] },
    { a: 'c_palette', b: 'f_yang_k', reveal: ['d_treasure'] },
    { a: 'd_victim', b: 'd_motive', reveal: ['d_wei'], say: false },
    { a: 'd_victim', b: 'd_thief', reveal: ['d_wei'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['shi', 'yang'], say: '门窗都好好的，展柜是用钥匙开的——外人进不来。' },
    { id: 'o2', who: ['xia', 'shi'], say: '他把画摆在尸体胸前……像是在祭奠什么。' },
    { id: 'o3', who: ['yang', 'xia'], say: '那具尸体死了七天？可画是三天前才丢的。' },
    { id: 'p1', r: 2, when: P => P.has('c_face') && !P.brk('yang', 'victim'), who: ['shi', 'xia'], show: { to: 'yang', id: 'c_face' } },
    { id: 'p2', r: 2, when: P => P.any('f_shi_wrong', 'c_cctv') && P.has('c_star') && !P.has('d_swap'), who: ['shi', 'xia'], say: '画不出画的人，怎么突然天天半夜画个不停？还把自己的画展记错——这真是维肖纳吗？', reveal: ['d_swap'] },
    { id: 'p3', r: 2, when: P => P.has('d_victim') && P.any('d_motive', 'd_thief') && !P.has('d_wei'), who: ['xia', 'shi'], say: '你不是维肖纳。你是董怀仁——山里死的那个才是你哥哥。', reveal: ['d_wei'] }
  ],
  rebut: [
    { cut: 'd_swap', say: '荒唐！我天天熬夜画画，就成了别人？人总有状态好的时候。', counter: '夏语夕在山里见过一个和你一模一样、说自己从不下山的画家；你一看见她就躲。', counterWhen: P => P.any('f_xia_hermit', 'c_photo') },
    { cut: 'd_thief', say: '有钥匙的又不止我一个，诗墨瞳也有！', counter: '诗墨瞳十一点就走了；那晚待在休息室、离展厅只有一步之遥的，是你。', counterWhen: P => P.has('f_yang_saw') }
  ],
  frame: { say: '我想起来了，画丢那晚，我看见那个搬画工在展厅附近转悠。', reveal: ['f_wei_frame'], push: { yang: 2 } },
  questions: [
    { q: '山里那具穿着董怀仁衣服的尸体，其实是谁？', opts: ['维肖纳', '董怀仁', '国际大盗 K', '于家的后人'], a: 0 },
    { q: '画展上的“维肖纳”其实是谁？', opts: ['董怀仁', '维肖纳本人', '整容后的 K', '于敏洋的后人'], a: 0 },
    { q: '是谁偷了《偷画贼》？', opts: ['画展上的“维肖纳”', '搬画工杨景轩', '策展人诗墨瞳', '夏语夕'], a: 0 },
    { q: '为什么要把《偷画贼》摆在尸体胸前？', opts: ['完成师父“偷画者死”的遗愿', '嫁祸给大盗 K', '画太大带不走', '盖住伤口'], a: 0 },
    { q: '于敏洋大师是怎么死的？', opts: ['被维肖纳气得心脏病发，维肖纳见死不救', '被董怀仁下毒', '被 K 闯进旧居吓死', '自然病逝，与任何人无关'], a: 0 },
    { q: '于敏洋留下的“宝藏”是什么？', opts: ['他自己调的颜料', '《映彩图》的真迹', '藏在旧居里的金条', '一本画谱'], a: 0 }
  ],
  sides: {},
  timeline: [
    ['半年前', '（董怀仁）在山中隐居作画', '—', '—', '—', '（维肖纳）偷《映彩图》被发现；和师父争吵，师父心脏病发，他见死不救'],
    ['十天前', '（董怀仁）去旧居祭拜，看到“偷画者死”', '—', '—', '—', '—'],
    ['七天前', '（董怀仁）在山中小屋和哥哥摊牌，扭打中用匕首杀了他，互换衣服', '—', '—', '—', '来小屋索要弟弟的新画，被识破、被杀'],
    ['开展', '冒充维肖纳出席，见到夏语夕匆匆走开；半夜在休息室画画', '记录他记错时间地点', '整容成搬画工混进画展', '认出了山里的画家', '—'],
    ['开展第二晚', '用钥匙打开展柜，取走《偷画贼》', '十一点下班', '仓库搬画到一点', '在宿舍', '—'],
    ['三天前', '把画摆在尸体胸前', '—', '—', '—', '尸体被护林员发现']
  ],
  endings: {
    wei: { title: '偷画者死', text: '“维肖纳”放下画笔，说：“我叫董怀仁。”\n\n他说师父是他的一切，师父写下的四个字，他只是照做。他没想过逃，只是想多画几天。\n\n可他忘了，替哥哥活下去的那几天里，他自己也偷了一样东西——哥哥的名字。偷画者死，一语成谶。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n画展如期闭幕，“维肖纳”的新作卖出了天价。山里那具尸体，以董怀仁的名字下了葬。' },
    none: { title: '悬案', text: '你们没有给出答案。\n\n《偷画贼》被送回了于家。画中人衣角上那颗小星星，没有人再注意过。' }
  },
  epilogues: [
    { role: 'yang', text: G => G.pub.includes('f_yang_k') ? '杨景轩：K 的身份暴露后连夜消失。据说他最后还是去了于家旧居，对着那几块调色板站了很久。' : '杨景轩：画展结束后，搬画工领了工钱就走了。' },
    { role: 'xia', text: () => '夏语夕：她后来又去了一次山里。小屋空了，门口的红泥上，只剩她自己的脚印。' }
  ],
  secrets: [
    { words: ['我就是 K', '我是K', '整过容'], ok: ['c_face', 'f_yang_k', 'd_k'] },
    { words: ['冒充', '假扮', '我叫董怀仁', '我是董怀仁'], ok: ['d_swap', 'd_wei'] }
  ]
});
