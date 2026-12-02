/* 双人探案《迷失港》：改编自百变大侦探两人本《迷失港》的复盘（text/ms_truth.txt）。
   原作两位玩家是警探和作家，正好做成两位侦探。原作三条线（闹鬼、十五年前的珠宝劫案、布莱克之死）保留，
   主线是康纳·布莱克之死；劫案的另两名劫匪、买凶的沃克、作家住址谜题都去掉了。 */
SC_ORDER.push('mishi');
defineScript({
  id: 'mishi', pair: true, title: '迷失港', sub: '冰桶、断手与白衣新娘', minutes: '40–55 分钟',
  blurb: '1889 年，港口小城迷失港。年轻人康纳·布莱克的尸体从宰鱼场漂到下游，卡在一艘废弃巨轮底下，左手被锯掉了——像是传说中的“玫瑰杀手”。同一夜，宰鱼场工人亚历山大报案说他家后院闹鬼。可那天早上七点以后，明明还有好几个人看见康纳活着。',
  victim: '康纳·布莱克', victimId: 'connor', victimAlias: ['康纳', '布莱克'], killer: 'carol', suspects: ['carol', 'wells', 'ryan', 'alex'],
  bgText: '十五年前的平安夜，迷失港的珠宝店被一伙劫匪洗劫，赶去阻止的巡警爱德华·布莱克被劫持后再也没回来。他留下一个儿子，叫康纳。\n\n1889 年 9 月 29 日，康纳本该坐上 7:40 的船离开迷失港。船开了，他没上。第二天中午，他的尸体在港口被发现。\n\n你们两人：一位是负责此案的警探，一位是住在城里、认识康纳的作家。',
  truth: 'ms_truth',
  whereQ: '29 号早上到夜里，你都在哪？', sawQ: '那天你看见过康纳，或者别的怪事吗？', victimQ: '你和康纳是什么关系？',
  detBook: '康纳·布莱克死了，左手被锯掉，尸体从宰鱼场漂到了港口。\n\n你们分工：警探（侦探·甲）手里有尸检、现场勘查和那天早上的走访；作家（侦探·乙）认识康纳，也收着十五年前那桩劫案的旧报纸和康纳朋友的口供。要互相告诉对方。\n\n相关的四个人里只有凶手会说谎；别人也许干过见不得人的事，会躲闪，但不会编造。\n\n要复原的是：康纳究竟几点、死在哪；七点以后那些“康纳”是谁；尸体怎么到了宰鱼场；断手、闹鬼、十五年前的旧案，各是怎么回事。',
  dets: { det: { name: '警探', seal: '警', title: '迷失港警局' }, det2: { name: '作家', seal: '作', title: '认识康纳的作家' } },
  roles: {
    carol: { name: '卡洛儿', seal: '卡', title: '鹿头酒馆的女招待', color: '#9a4a5a', alias: ['卡洛儿小姐'],
      intro: '我是卡洛儿，鹿头酒馆是我和父亲开的。康纳……他是常客。',
      voice: '年轻的酒馆女招待，说话温和但发紧，提到康纳时会停顿，手上缠着布条', dodge: ['我在店里忙，没注意。', '这个……我不知道。'] },
    wells: { name: '威尔斯', seal: '威', title: '鹿头酒馆老板，卡洛儿的父亲', color: '#6a4a2a', alias: ['老威尔斯', '威尔斯先生'],
      intro: '威尔斯，酒馆老板。腿伤了，坐着跟你们说吧。',
      voice: '沉默寡言的老猎人，嗓音粗哑，护着女儿，提到十五年前时会沉默很久', dodge: ['我老了，记不住。', '问我女儿做什么？问我。'] },
    ryan: { name: '莱恩·迪伦', seal: '莱', title: '大学老师', color: '#3a5a7a', alias: ['莱恩', '迪伦老师', '迪伦'],
      intro: '莱恩·迪伦，在大学教书。我那天早上在上课，全班学生都能作证。',
      voice: '斯文的大学老师，说话慢条斯理、爱引经据典，被逼问时会推眼镜', dodge: ['我那时在上课。', '这不是一个教师该关心的事。'] },
    alex: { name: '亚历山大', seal: '亚', title: '宰鱼场工人', color: '#4a6a5a', alias: ['亚历山大先生'],
      intro: '亚历山大，在宰鱼场干活。那天夜里……我看见鬼了。真的。',
      voice: '胆小的中年工人，说话结巴，一提那晚就发抖，对威尔斯家很回避', dodge: ['我、我不知道。', '别问我以前的事。'] }
  },
  planCaption: '迷失港 · 1889年9月29日',
  plan: { walls: [],
    rects: [[.03, .08, .28, .38, '鹿头酒馆'], [.36, .08, .28, .38, '咖啡馆'], [.69, .08, .28, .38, '亚历山大家（白色别墅旧址）'], [.03, .54, .28, .38, '宰鱼场'], [.36, .54, .28, .38, '港口'], [.69, .54, .28, .38, '医院']] },
  spots: { c_bucket: [.1, .3], c_coat: [.24, .38], c_cafe: [.5, .3], c_ghost: [.83, .3], c_fish: [.17, .76], c_port: [.5, .76], c_cart: [.83, .76] },
  clues: {
    c_autopsy: { r: 0, holder: 'det', title: '尸检报告', text: '胸腹部有五处刺伤，深浅不一，像是不会用刀的人乱刺的。左手被锯下，锯口粗糙。推断死亡时间 7:50 左右。附注：尸体若被冰冻过，推断会比实际晚约一小时。' },
    c_visit: { r: 0, holder: 'det', title: '警探的走访记录', text: '8:50 去鹿头酒馆歇脚，要了杯啤酒——一点都不冰。卡洛儿说冰都用完了。' },
    c_rose: { r: 0, holder: 'det', title: '“玫瑰杀手”的报道', text: '旧报纸：连环杀手“玫瑰杀手”专砍受害者的左手，现场留一枝玫瑰。他已经三年没出现了。' },
    c_face: { r: 0, holder: 'det2', title: '作家眼里的康纳', text: '康纳右边眉毛上有一道小时候摔的疤；他从不戴帽子，只有一顶父亲留下的贝雷帽，总揣在兜里。' },
    c_henry: { r: 0, holder: 'det2', title: '亨利的口供', text: '康纳的朋友亨利：“我和康纳约好坐 7:40 的船离开这里。我翻窗溜出教室，7:50 赶到港口，船已经开了，康纳一直没来。”' },
    c_robbery: { r: 0, holder: 'det2', title: '十五年前的旧报纸', text: '1874 年平安夜珠宝劫案：三名劫匪，一人镶大金牙，一人戴银耳环，一人持猎枪。巡警爱德华·布莱克被劫持上马车后失踪，据说他总戴着一个装着全家福的银吊坠。' },

    c_bucket: { r: 1, title: '酒馆的冰桶', text: '后厨一只大冰桶，大得能蹲进一个人。桶底的缝里有没擦干净的血水。' },
    c_coat: { r: 1, title: '酒馆墙上的大衣', text: '墙上挂着一件男式大衣，不是威尔斯的尺码。袖口内侧有一片洗过的暗红。' },
    c_cafe: { r: 1, title: '咖啡馆的素描', text: '学生画的速写：7:20，一个戴贝雷帽的“康纳”坐在窗边等人，眉毛上干干净净。桌上那杯给别人点的咖啡没动过，杯底有白色沉淀——迷药。' },
    c_ghost: { r: 1, title: '亚历山大家后院', text: '后院有个空衣架，地上一截白窗帘；窗台被炸焦了一块，残渣化验是电石——碰到雨水就会燃爆。' },
    c_fish: { r: 1, title: '宰鱼场', text: '水槽边有大片血迹，一把带倒刺的锯齿宰鱼刀，刀齿上有血和一点木屑。下水道直通河，河往下游流到港口。' },
    c_port: { r: 1, title: '港口的水边', text: '码头水边捞到一顶贝雷帽和一把带血的小刀。有船工说 7:30 看见“康纳”从这里走过，扔了什么东西就走了。' },
    c_cart: { r: 1, title: '马车租借凭证', text: '23:00 有人用威尔斯的名字租了一辆马车，凌晨才还。医院登记：威尔斯 23:42 腿伤就诊。' },

    c_wound: { r: 2, owner: 'carol', title: '卡洛儿的手', text: '卡洛儿右手掌一道深深的扎伤，伤口里还有没挑干净的木刺。', sus: { carol: 2 } },
    c_letter: { r: 2, owner: 'carol', title: '没寄出的信', text: '卡洛儿写给康纳的信：“你说要坐船走，去一个没人认识你的地方。那我呢？你不能走。我不许你走。”', sus: { carol: 2 } },
    c_leg: { r: 2, owner: 'wells', title: '威尔斯的医疗报告', text: '小腿骨裂，伤口是钝器砸的，形状和酒馆柜台上那尊钢铁鲷鱼雕像的底座一样。他左手还有一道新划的刀口，很整齐。', sus: { wells: 1.5 } },
    c_locket: { r: 2, owner: 'wells', title: '威尔斯抽屉里的吊坠', text: '一个旧银吊坠，里面是一家三口的照片：一个巡警、他的妻子和一个眉毛上有疤的小男孩。', sus: { wells: 1.5 } },
    c_ransom: { r: 2, owner: 'ryan', title: '莱恩没寄出的信', text: '写给威尔斯：“交出你当年私藏的东西，否则你的宝贝女儿会出事。”抽屉里还有一小瓶迷药。', sus: { ryan: 2 } },
    c_twin: { r: 2, owner: 'ryan', title: '莱恩家的壁画', text: '一幅双人肖像：两个一模一样的男人，其中一个戴着银耳环。莱恩从不戴饰品。他那天早上的讲稿写得极详细，像是写给别人照念的。', sus: { ryan: 1 } },
    c_news70: { r: 2, owner: 'alex', title: '亚历山大的旧报纸', text: '1870 年的报纸：一名马车夫撞死了鹿头酒馆的老板娘，车夫叫亚历山大。之后他就改行去了宰鱼场。', sus: { alex: .5 } }
  },
  facts: {
    f_carol_lie: { who: 'carol', t: '早上', text: '卡洛儿：那天早上我一直在后厨准备开张，康纳根本没来过' },
    f_carol_crack: { who: 'connor', t: '6:40', text: '卡洛儿：……他是来过，来道别的，拿了一枝门口的蔷薇就走了。七点我还看见他戴着贝雷帽往港口去了' },
    f_carol_frame: { who: 'alex', text: '卡洛儿：亚历山大那天半夜还在外面晃，宰鱼场就是他上班的地方' },
    f_alex_morning: { who: 'connor', t: '6:40', text: '亚历山大：早上六点四十我去上班，路过鹿头酒馆，看见康纳推门进去，顺手拿了门口一枝蔷薇' },
    f_alex_night: { who: 'carol', t: '23:30', text: '亚历山大：半夜我回宰鱼场拿东西，看见一个女人把一个人拖进水槽，拿锯在锯……我吓得跑回家了' },
    f_alex_ghost: { who: 'alex', t: '01:00', text: '亚历山大：凌晨一点下起雨，窗台“轰”地炸了，我往外一看，后院站着个白衣新娘' },
    f_wells_hosp: { who: 'wells', t: '23:42', text: '威尔斯：那晚我腿伤了，在医院躺到凌晨两点，女儿来接的我' },
    f_wells_conf: { who: 'wells', text: '威尔斯：……七点我穿上康纳的衣服、戴上他的帽子去了港口，把刀扔了。夜里我租马车，把他扶上车，像扶个醉汉。腿是我自己砸的。人是谁杀的，你们别问了，要抓就抓我' },
    f_wells_past: { who: 'wells', text: '威尔斯：十五年前那个巡警，是我杀的。吊坠我留着，是因为看见了照片上那个孩子' },
    f_ryan_class: { who: 'ryan', t: '6:30', text: '莱恩：那天早上我在大学上课，六点半到九点，学生都看见了' },
    f_ryan_conf: { who: 'ryan', text: '莱恩：……上课的是我双胞胎兄弟凯恩。7:20 咖啡馆里戴贝雷帽的是我，我想迷倒卡洛儿，逼威尔斯交出当年私藏的东西。亚历山大家的“女鬼”也是我摆的——骷髅架和窗帘。那房子以前是威尔斯的' },
    d_time: { who: 'deduce', text: '推论：尸体冰冻过，推断的 7:50 要往前提一小时——康纳实际死于 6:50 左右；酒馆的酒不冰，是因为冰桶里装着他', sus: { carol: 1.5, wells: 1 } },
    d_tavern: { who: 'deduce', text: '推论：6:40 他走进鹿头酒馆，6:50 就死了——他死在酒馆里', sus: { carol: 2, wells: 1 } },
    d_fakes: { who: 'deduce', text: '推论：死人不会走路——7:20 咖啡馆里没有疤的“康纳”、7:30 港口扔刀扔帽子的“康纳”，都是穿戴他东西的别人' },
    d_ryan: { who: 'deduce', text: '推论：咖啡馆里的“康纳”是莱恩：上课的是他的双胞胎兄弟；他下迷药、写勒索信，是冲着威尔斯，不是康纳', sus: { ryan: -1.5 } },
    d_carry: { who: 'deduce', text: '推论：夜里威尔斯租马车，给尸体套上大衣假装扶醉汉，运到宰鱼场；再自己砸伤腿去医院，给自己造不在场', sus: { wells: 1.5 } },
    d_hand: { who: 'deduce', text: '推论：在宰鱼场锯掉左手、扮成玫瑰杀手的是个女人，被木刺扎了手——是卡洛儿', sus: { carol: 2.5 } },
    d_who: { who: 'deduce', text: '推论：五刀深浅不一，是不会用刀的人乱刺；威尔斯是老猎人，一刀就够——刀是卡洛儿捅的，父亲在替她收拾、顶罪', sus: { carol: 2, wells: -1.5 } },
    d_motive: { who: 'deduce', text: '推论：康纳要坐 7:40 的船离开迷失港，卡洛儿写信说“不许你走”——他来道别，她接受不了', sus: { carol: 1.5 } },
    d_ghost: { who: 'deduce', text: '推论：凌晨下雨，窗台的电石遇水燃爆；后院的“新娘”是衣架和白窗帘——是莱恩布置来吓走亚历山大的', sus: { ryan: .5 } },
    d_locket: { who: 'deduce', text: '推论：十五年前持猎枪的劫匪是老猎人威尔斯，他杀了康纳的父亲；他私藏的“财宝”只是那个吊坠，出于愧疚' },
    d_carol: { who: 'deduce', text: '推论：6:50 在酒馆刺死康纳、藏进冰桶、夜里锯手抛尸——凶手是卡洛儿，父亲威尔斯是帮凶', sus: { carol: 4 } }
  },
  topics: [{ id: 'ship', q: '康纳那天要坐船离开迷失港，你知道吗？' }],
  topicScope: { ship: '康纳打算坐 7:40 的船离开迷失港这件事' },
  topicWords: { ship: /船|离开|走了|港口/ },
  ans: {
    carol: {
      where: [
        { when: P => P.any('f_alex_morning', 'd_tavern', 'd_time'), kind: 'lie', say: '……他是来过，来道别的，拿了一枝门口的蔷薇就走了。七点我还看见他戴着贝雷帽往港口去了。之后我一直在店里，八点开张。', reveal: ['f_carol_crack'] },
        { kind: 'lie', say: '那天早上我一直在后厨准备开张，康纳根本没来过。', reveal: ['f_carol_lie'] }
      ],
      saw: [{ kind: 'lie', say: '没什么怪事……亚历山大那天半夜还在外面晃，宰鱼场就是他上班的地方。', reveal: ['f_carol_frame'] }],
      victim: [{ kind: 'lie', say: '他是常客，我们……只是朋友。' }],
      ship: [{ kind: 'lie', say: '他是说过想走。走了也好。' }]
    },
    wells: {
      where: [
        { when: P => P.brk('wells', 'where'), kind: 'truth', say: '……七点我穿上康纳的衣服、戴上他的帽子去了港口，把刀扔了。夜里我租马车，把他扶上车，像扶个醉汉。腿是我自己砸的。人是谁杀的，你们别问了，要抓就抓我。', reveal: ['f_wells_conf', 'f_wells_hosp'] },
        { kind: 'truth', say: '那晚我腿伤了，在医院躺到凌晨两点，女儿来接的我。', reveal: ['f_wells_hosp'] }
      ],
      saw: [{ kind: 'evade', say: '我一天都在店里，没看见什么。' }],
      victim: [{ when: P => P.brk('wells', 'victim'), kind: 'truth', say: '十五年前那个巡警，是我杀的。吊坠我留着，是因为看见了照片上那个孩子。……就是康纳。', reveal: ['f_wells_past'] },
        { kind: 'evade', say: '……酒馆的客人。' }],
      ship: [{ kind: 'evade', say: '年轻人想走，拦不住的。' }]
    },
    ryan: {
      where: [
        { when: P => P.brk('ryan', 'where'), kind: 'truth', say: '……好吧。上课的是我双胞胎兄弟凯恩。7:20 咖啡馆里戴贝雷帽的是我，我想迷倒卡洛儿，逼威尔斯交出当年私藏的东西。亚历山大家的“女鬼”也是我摆的——骷髅架和窗帘。那房子以前是威尔斯的。可康纳的死跟我没关系，我到的时候他根本没来。', reveal: ['f_ryan_conf'] },
        { kind: 'evade', say: '那天早上我在大学上课，学生都看见了。', reveal: ['f_ryan_class'] }
      ],
      saw: [{ kind: 'evade', say: '我在课堂上，能看见什么。' }],
      victim: [{ kind: 'truth', say: '康纳？他的朋友亨利是我的学生。他俩整天嚷着要离开这里。' }],
      ship: [{ kind: 'truth', say: '亨利那天早上翻窗溜了，我猜就是去坐船。' }]
    },
    alex: {
      where: [{ kind: 'truth', say: '早上六点四十我去上班，路过鹿头酒馆，看见康纳推门进去，顺手拿了门口一枝蔷薇。', reveal: ['f_alex_morning'] }],
      saw: [{ kind: 'truth', say: '半夜我回宰鱼场拿东西，看见一个女人把一个人拖进水槽，拿锯在锯……我吓得跑回家。凌晨一点下起雨，窗台“轰”地炸了，我往外一看，后院站着个白衣新娘！', reveal: ['f_alex_night', 'f_alex_ghost'] }],
      victim: [{ kind: 'truth', say: '那孩子见了谁都笑。他常去鹿头酒馆，卡洛儿……很喜欢他。' }],
      ship: [{ kind: 'truth', say: '不知道。我不坐船。' }],
      about_wells: [{ kind: 'evade', say: '我……我对不起他家。别问了。' }]
    }
  },
  show: {
    carol: { c_wound: { say: '后厨劈柴扎的。' }, c_letter: { say: '……那是我写着玩的。' }, d_hand: { say: '我一个女人，怎么可能锯得动……' }, c_bucket: { say: '冰桶脏了，还没来得及洗。' } },
    wells: { c_leg: { say: '……', brk: ['where'] }, d_carry: { say: '……', brk: ['where'] }, c_locket: { say: '……', brk: ['victim'] } },
    ryan: { c_cafe: { say: '……', brk: ['where'] }, c_twin: { say: '……', brk: ['where'] }, c_ransom: { say: '……', brk: ['where'] } },
    alex: {}
  },
  contra: [
    { a: 'f_carol_lie', b: 'f_alex_morning', who: 'carol', add: 2.5, by: ['alex', 'ryan'], say: '六点四十我亲眼看见他推门进了你们酒馆！' },
    { a: 'f_carol_crack', b: 'd_time', who: 'carol', add: 2, by: ['ryan', 'alex'], say: '他六点五十就死了，你七点看见的是谁？' },
    { a: 'f_carol_crack', b: 'c_face', who: 'carol', add: 1, by: ['alex', 'ryan'], say: '康纳从来不戴帽子，你怎么记得那么清楚他戴着贝雷帽？' },
    { a: 'f_carol_frame', b: 'f_alex_night', who: 'carol', add: 1, by: ['alex', 'wells'], say: '我半夜是去了宰鱼场——我看见的是一个女人。' }
  ],
  links: [
    { a: 'c_autopsy', b: 'c_bucket', reveal: ['d_time'] },
    { a: 'c_autopsy', b: 'c_visit', reveal: ['d_time'] },
    { a: 'd_time', b: 'f_alex_morning', reveal: ['d_tavern'], by: ['alex', 'ryan'] },
    { a: 'c_visit', b: 'f_alex_morning', reveal: ['d_tavern'], by: ['alex', 'ryan'] },
    { a: 'd_time', b: 'c_cafe', reveal: ['d_fakes'] },
    { a: 'd_time', b: 'c_port', reveal: ['d_fakes'] },
    { a: 'c_face', b: 'c_cafe', reveal: ['d_fakes'] },
    { a: 'c_cafe', b: 'c_twin', reveal: ['d_ryan'] },
    { a: 'c_cafe', b: 'c_ransom', reveal: ['d_ryan'] },
    { a: 'c_cart', b: 'c_coat', reveal: ['d_carry'] },
    { a: 'c_cart', b: 'c_leg', reveal: ['d_carry'] },
    { a: 'c_fish', b: 'c_wound', reveal: ['d_hand'] },
    { a: 'c_rose', b: 'f_alex_night', reveal: ['d_hand'], by: ['alex', 'ryan'] },
    { a: 'c_autopsy', b: 'c_locket', reveal: ['d_who'] },
    { a: 'c_autopsy', b: 'c_robbery', reveal: ['d_who'] },
    { a: 'c_henry', b: 'c_letter', reveal: ['d_motive'] },
    { a: 'c_ghost', b: 'f_alex_ghost', reveal: ['d_ghost'], by: ['alex', 'ryan'] },
    { a: 'c_ghost', b: 'c_ransom', reveal: ['d_ghost'] },
    { a: 'c_robbery', b: 'c_locket', reveal: ['d_locket'] },
    { a: 'd_tavern', b: 'd_hand', reveal: ['d_carol'], say: false },
    { a: 'd_tavern', b: 'd_who', reveal: ['d_carol'], say: false },
    { a: 'd_motive', b: 'd_hand', reveal: ['d_carol'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['ryan', 'alex'], say: '左手没了……玫瑰杀手不是三年前就没动静了吗？' },
    { id: 'o2', who: ['alex', 'ryan'], say: '尸体是从宰鱼场漂下去的，卡在港口那艘废船底下。' },
    { id: 'o3', who: ['wells', 'ryan'], say: '那天一大早，港口好多人都说看见康纳了。' },
    { id: 'p1', r: 2, when: P => P.has('c_leg') && P.has('c_cart') && !P.brk('wells', 'where'), who: ['ryan', 'alex'], show: { to: 'wells', id: 'c_leg' } },
    { id: 'p2', r: 2, when: P => P.any('c_cafe', 'c_twin') && P.any('c_ransom', 'c_twin') && !P.brk('ryan', 'where'), who: ['alex', 'wells'], show: { to: 'ryan', id: 'c_cafe' } },
    { id: 'p3', r: 2, when: P => P.has('d_tavern') && P.any('d_hand', 'd_who') && !P.has('d_carol'), who: ['alex', 'ryan'], say: '他是来跟你道别的，卡洛儿。你没让他走出那扇门。', reveal: ['d_carol'] }
  ],
  rebut: [
    { cut: 'd_hand', say: '我一个女人，怎么锯得动一只手？那是玫瑰杀手干的！', counter: '亚历山大亲眼看见锯手的是个女人；宰鱼刀上的木屑，就扎在你手心里。', counterWhen: P => P.has('f_alex_night') },
    { cut: 'd_tavern', say: '他是来过，可他拿了花就走了！七点我还看见他了！', counter: '尸体冰冻过，他 6:50 就死了；七点以后那些“康纳”，眉毛上都没有疤。', counterWhen: P => P.has('d_time') }
  ],
  frame: { say: '你们去问亚历山大，他那天半夜还在外面晃，宰鱼场就是他上班的地方。', reveal: ['f_carol_frame'], push: { alex: 2 } },
  questions: [
    { q: '康纳实际是几点、死在哪的？', opts: ['6:50 左右，鹿头酒馆', '7:50，港口', '23:30，宰鱼场', '7:20，咖啡馆'], a: 0 },
    { q: '七点以后出现的那几个“康纳”是谁？', opts: ['港口的是威尔斯，咖啡馆的是莱恩', '都是康纳本人', '都是莱恩', '都是莱恩的双胞胎兄弟'], a: 0 },
    { q: '白天尸体藏在哪？', opts: ['鹿头酒馆的冰桶里', '宰鱼场的水槽', '港口的废船', '咖啡馆后门'], a: 0 },
    { q: '是谁锯下了死者的左手？为什么？', opts: ['卡洛儿，假装成玫瑰杀手作案', '威尔斯，为了拿走吊坠', '玫瑰杀手本人', '亚历山大，报复威尔斯家'], a: 0 },
    { q: '卡洛儿为什么杀康纳？', opts: ['他要坐船离开迷失港，她接受不了', '替父亲灭口十五年前的旧案', '为了他身上的钱', '失手误伤'], a: 0 },
    { q: '亚历山大看见的“白衣新娘”是什么？', opts: ['莱恩用衣架和白窗帘摆的，想吓他搬走', '卡洛儿', '真的女鬼', '威尔斯'], a: 0 },
    { q: '莱恩以为威尔斯私藏的“财宝”，其实是什么？', opts: ['十五年前那个巡警的银吊坠', '珠宝店的珠宝', '一箱金币', '房契'], a: 0 }
  ],
  sides: {},
  timeline: [
    ['6:30', '在店里', '在店里', '双胞胎兄弟替他上课', '去宰鱼场上班', '—'],
    ['6:40', '—', '—', '—', '路过酒馆，看见康纳进门', '到鹿头酒馆道别，拿了一枝蔷薇'],
    ['6:50', '不许他走，连刺五刀', '—', '—', '—', '死在酒馆'],
    ['7:00', '把尸体藏进冰桶', '穿上康纳的衣服、戴贝雷帽去港口', '—', '—', '—'],
    ['7:20–7:30', '—', '在港口扔掉刀和帽子', '戴贝雷帽在咖啡馆下迷药等卡洛儿', '—', '没赶上 7:40 的船'],
    ['8:50', '对警探说冰用完了', '—', '—', '—', '—'],
    ['22:30', '—', '—', '在亚历山大家后院摆“新娘”', '—', '—'],
    ['23:00–23:42', '到宰鱼场锯下左手、抛尸，被木刺扎伤', '租马车运尸，砸伤自己的腿去医院', '—', '看见女人锯尸，吓跑', '尸体顺河漂向港口'],
    ['01:00', '—', '—', '—', '电石遇雨燃爆，看见“新娘”', '—']
  ],
  endings: {
    carol: { title: '迷失港', text: '卡洛儿解开手上的布条，木刺还在肉里。她说：“他说要去一个没人认识他的地方。我只是不想被留下。”\n\n威尔斯坚持说人是他杀的。没有人信。他交出了那个银吊坠，说这十五年，他每天都想还给那个孩子。\n\n康纳终究还是离开了迷失港。他从宰鱼场一路漂到了港口，卡在一艘再也不会起航的船底下。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n“玫瑰杀手重现迷失港”上了报纸。鹿头酒馆照常营业，冰桶换了一只新的。' },
    none: { title: '悬案', text: '你们没有给出答案。\n\n每天早上 7:40，都有一艘船离开迷失港。再没有人在码头等谁。' }
  },
  epilogues: [
    { role: 'ryan', text: G => G.pub.includes('f_ryan_conf') ? '莱恩：恐吓、投毒未遂，他和戴银耳环的兄弟一起被带走了。十五年前那桩劫案，终于凑齐了第二个人。' : '莱恩：他继续在大学讲莎士比亚，讲稿写得一如既往地详细。' },
    { role: 'alex', text: () => '亚历山大：他把窗台上那堆电石扫了，在后院给威尔斯的妻子立了块小木牌。' }
  ],
  secrets: [
    { words: ['双胞胎', '凯恩', '迷药'], ok: ['c_twin', 'c_cafe', 'c_ransom', 'f_ryan_conf', 'd_ryan'] },
    { words: ['冰桶里', '锯下', '锯掉'], ok: ['c_bucket', 'c_fish', 'f_alex_night', 'd_time', 'd_hand'] },
    { words: ['吊坠', '那个巡警'], ok: ['c_locket', 'f_wells_past', 'd_locket'] }
  ]
});
