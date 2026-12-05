/* 双人探案《迷失港》：改编自百变大侦探两人本《迷失港》的复盘（text/ms_truth.txt，原作参考）；游戏版复盘见 text/ms_game.txt。
   原作两位玩家是警探和作家，正好做成两位侦探。原作三条线（闹鬼、十五年前的珠宝劫案、布莱克之死）保留，
   主线是康纳·布莱克之死；劫案的另一名劫匪戈登、买凶的沃克、作家住址谜题、R217 密码都去掉了。
   2026-12 按审查报告（audit/mishi.md）改：
   - 只有凶手说谎：莱恩“我在上课”、威尔斯“我一早都在店里”挪进警探的走访记录（c_class、c_visit），本人只回避；
   - 补原作里有、游戏里缺的物证：酒馆墙上的猎具（威尔斯是老猎人）、钢铁鲷鱼雕像、冰桶里的蔷薇花瓣、莱恩书房的空骷髅支架、威尔斯手上的新刀口；
   - “冰冻会推迟一小时”从尸检挪到作家的考证笔记（c_freeze），死亡时间要两人合作；亨利的口供里加上讲台上的“迪伦老师”戴耳环（和警探的大学走访合起来看出替课）；
   - 莱恩、威尔斯、亚历山大都分层破防；父女互相护着（protects），人物关系写进 about。 */
SC_ORDER.push('mishi');
const MS_SC = defineScript({
  id: 'mishi', pair: true, title: '迷失港', sub: '冰桶、断手与白衣新娘', minutes: '40–55 分钟',
  blurb: '1889 年，港口小城迷失港。年轻人康纳·布莱克的尸体从宰鱼场漂到下游，卡在一艘废弃巨轮底下，左手被锯掉了——像是传说中的“玫瑰杀手”。同一夜，宰鱼场工人亚历山大报案说他家后院闹鬼。可那天早上七点以后，明明还有人看见康纳活着。',
  victim: '康纳·布莱克', victimId: 'connor', victimAlias: ['康纳', '布莱克'], killer: 'carol', suspects: ['carol', 'wells', 'ryan', 'alex'],
  crimeWord: '刺死康纳的人',
  bgText: '十五年前的平安夜，迷失港的珠宝店被一伙劫匪洗劫，赶去阻止的巡警爱德华·布莱克被劫持后再也没回来。他留下一个儿子，叫康纳。\n\n1889 年 9 月 29 日，康纳本打算那天早上离开迷失港。他没走成。第二天中午，他的尸体在港口被发现。\n\n你们两人：一位是负责此案的警探，一位是住在城里、认识康纳的作家。',
  truth: 'ms_truth', truthGame: 'ms_game', nightTitle: '9 月 29 日 · 从清晨到次日凌晨',
  whereQ: '29 号早上到夜里，你都在哪？', sawQ: '那天你看见过康纳，或者别的怪事吗？', victimQ: '你和康纳是什么关系？',
  detBook: '康纳·布莱克死了，左手被锯掉，尸体从宰鱼场漂到了港口。\n\n你们分工：警探（侦探·甲）手里有尸检报告、那天在大学和鹿头酒馆的走访记录、“玫瑰杀手”的旧档；作家（侦探·乙）认识康纳，收着自己写小说时的考证笔记、十五年前那桩劫案的旧报纸和康纳朋友亨利的口供。两份材料要合起来看，记得告诉搭档。\n\n相关的四个人里，只有凶手会当着你们的面说谎；别人也许干过见不得人的事，会躲闪，但不会编造。走访记录里记下的，是他们当时对警探说的话——那些话不一定是真的。\n\n要复原的是：康纳究竟几点、死在哪；七点以后那些“康纳”是谁；尸体怎么到了宰鱼场；断手、闹鬼、十五年前的旧案，各是怎么回事；还有，谁在替谁收拾。',
  dets: { det: { name: '警探', seal: '警', title: '迷失港警局' }, det2: { name: '作家', seal: '作', title: '认识康纳的作家' } },
  intros: {
    det: [
      { style: 'low', label: '温和', say: '我是警局的。康纳的案子由我负责。大家别紧张，我只想弄清楚 29 号那天到底发生了什么。' },
      { style: 'strong', label: '威严', say: '我是负责此案的警探。那天我走访过你们当中几位，记录都在我这儿——谁说的和记录对不上，我会当面问。' },
      { style: 'mislead', label: '试探', say: '玫瑰杀手三年没出现了。我不太信他会挑这个时候回来。' }],
    det2: [
      { style: 'low', label: '温和', say: '我是写小说的，认识康纳。今天跟警探一起来，想替他问个明白。' },
      { style: 'strong', label: '较真', say: '康纳是我的朋友。他是什么样的人、平时戴什么不戴什么，我比谁都清楚。' },
      { style: 'mislead', label: '试探', say: '我写过不少侦探小说。有些“死亡时间”，是可以做出来的。' }],
    carol: [
      { style: 'low', label: '低调', say: '我是卡洛儿，鹿头酒馆是我和父亲开的。康纳……他是常客。' },
      { style: 'strong', label: '强势', say: '我是卡洛儿。我和爸爸一天到晚守着店，要问什么就问，别冤枉好人。' },
      { style: 'mislead', label: '带点误导', say: '我是卡洛儿。我就提一句：宰鱼场那一带，半夜有人在外面晃。', push: { alex: 0.5 } }],
    wells: [
      { style: 'low', label: '低调', say: '威尔斯，酒馆老板。腿伤了，坐着跟你们说吧。' },
      { style: 'strong', label: '强势', say: '威尔斯。有话冲我来，别去烦我女儿。' },
      { style: 'low', label: '沉默', say: '……威尔斯。卡洛儿是我女儿。' }],
    ryan: [
      { style: 'low', label: '低调', say: '莱恩·迪伦，在大学教书。有什么要问的，请便。' },
      { style: 'strong', label: '强势', say: '莱恩·迪伦。我是教书的，不习惯被人当犯人审——不过请问吧。' },
      { style: 'mislead', label: '带点误导', say: '莱恩·迪伦。我只提醒一句：亚历山大那晚好像吓得不轻，不妨先问问他看见了什么。', push: { alex: 0.5 } }],
    alex: [
      { style: 'low', label: '低调', say: '亚历山大，在宰鱼场干活。那天夜里……我看见鬼了。真的。' },
      { style: 'strong', label: '强势', say: '我、我是亚历山大。我是来报案的，不是来被审的！' },
      { style: 'mislead', label: '带点误导', say: '亚历山大。那、那天半夜宰鱼场有人。不是我。' }]
  },
  roles: {
    carol: { name: '卡洛儿', seal: '卡', title: '鹿头酒馆的女招待', color: '#9a4a5a', alias: ['卡洛儿小姐'], sex: 'f', protects: ['wells'],
      intro: '我是卡洛儿，鹿头酒馆是我和父亲开的。康纳……他是常客。',
      voice: '年轻的酒馆女招待，说话温和但发紧，提到康纳时会停顿，下意识把右手藏在身后', dodge: ['这个……我不知道。', '我想不起来了。'] },
    wells: { name: '威尔斯', seal: '威', title: '鹿头酒馆老板，卡洛儿的父亲', color: '#6a4a2a', alias: ['老威尔斯', '威尔斯先生'], sex: 'm', protects: ['carol'],
      intro: '威尔斯，酒馆老板。腿伤了，坐着跟你们说吧。',
      voice: '沉默寡言的酒馆老板，嗓音粗哑，话很短，护着女儿，提到十五年前时会沉默很久', dodge: ['……这事我不想说。', '……'] },
    ryan: { name: '莱恩·迪伦', seal: '莱', title: '大学老师', color: '#3a5a7a', alias: ['莱恩', '迪伦老师', '迪伦'], sex: 'm',
      intro: '莱恩·迪伦，在大学教书。有什么要问的，请便。',
      voice: '斯文的大学老师，说话慢条斯理、偶尔引一句莎士比亚，被逼问时会推眼镜', dodge: ['这个问题，我恐怕答不了。', '恕我无可奉告。'] },
    alex: { name: '亚历山大', seal: '亚', title: '宰鱼场工人', color: '#4a6a5a', alias: ['亚历山大先生'], sex: 'm',
      intro: '亚历山大，在宰鱼场干活。那天夜里……我看见鬼了。真的。',
      voice: '胆小的中年工人，说话结巴，一提那晚就发抖，对威尔斯父女很回避', dodge: ['我、我说不清楚。', '别、别问我这个。'] }
  },
  planCaption: '迷失港 · 1889年9月29日 · 从酒馆去港口必经宰鱼场，河往下游流到港口',
  plan: { walls: [[.05, .93, .62, .93]],
    rects: [[.03, .06, .28, .4, '鹿头酒馆'], [.36, .06, .28, .4, '咖啡馆'], [.69, .06, .28, .4, '亚历山大家'], [.03, .52, .28, .36, '宰鱼场'], [.36, .52, .28, .36, '港口'], [.69, .52, .28, .36, '马车行']],
    labels: [[.33, .97, '河 → 下游流到港口', 10], [.17, .49, '↓ 必经宰鱼场', 10]] },
  spots: { c_bucket: [.1, .24], c_coat: [.24, .24], c_trophy: [.17, .38], c_cafe: [.5, .28], c_ghost: [.83, .28], c_fish: [.17, .72], c_port: [.5, .72], c_cart: [.83, .72] },
  clues: {
    /* 侦探·甲（警探）的档案 */
    c_autopsy: { r: 0, holder: 'det', title: '尸检报告', text: '胸腹部五处刺伤，深浅不一，像是不会用刀的人乱刺的。左手被锯下，锯口粗糙。推断死亡时间 7:50 左右。皮肤上有一片片冻伤似的白斑，法医没写原因。' },
    c_visit: { r: 0, holder: 'det', title: '走访记录：鹿头酒馆', text: '8:50 我去鹿头酒馆歇脚，要了杯啤酒——一点都不冰，卡洛儿说冰都用完了。老威尔斯坐在柜台后面，对我说他一早就在店里，哪儿也没去。' },
    c_class: { r: 0, holder: 'det', title: '走访记录：大学', text: '莱恩·迪伦当时对我说：“那天早上六点半到九点我在上课，学生都看见了。”学生们说，那天迪伦老师一直照着稿子念，念得特别慢，跟平时判若两人。' },
    c_rose: { r: 0, holder: 'det', title: '“玫瑰杀手”的旧档', text: '连环杀手“玫瑰杀手”专砍受害者的左手，锯口利落，现场总留一枝玫瑰。他已经三年没出现了。' },
    /* 侦探·乙（作家）的档案 */
    c_freeze: { r: 0, holder: 'det2', title: '作家的考证笔记', text: '写侦探小说时向法医考证过：尸体若在冰里放过几个小时，验尸推断的死亡时间会比实际晚一小时左右，皮肤上还会留下冻伤似的白斑。' },
    c_face: { r: 0, holder: 'det2', title: '作家眼里的康纳', text: '康纳右边眉毛上有一道小时候摔的疤。他平时从不戴帽子，只说过：离开迷失港那天，要戴上父亲留下的那顶贝雷帽。' },
    c_henry: { r: 0, holder: 'det2', title: '亨利的口供', text: '康纳的朋友亨利：“我和康纳约好坐 7:40 的船离开这里。七点半我翻窗溜出教室——讲台上的迪伦老师耳朵上闪了一下，像戴着耳环，我还纳闷他什么时候戴这个了。7:50 我赶到港口，船已经开了，康纳一直没来。”' },
    c_robbery: { r: 0, holder: 'det2', title: '十五年前的旧报纸', text: '1874 年平安夜珠宝劫案：三名劫匪，一人镶大金牙，一人戴银耳环，一人持猎枪。巡警爱德华·布莱克被劫持上马车后失踪，据说他总戴着一个装着全家福的银吊坠。' },

    /* 第一轮现场 */
    c_bucket: { r: 1, title: '酒馆的冰桶', text: '后厨一只大冰桶，大得能蹲进一个人。桶底的缝里有没擦干净的血水。' },
    c_coat: { r: 1, title: '酒馆墙上的大衣', text: '墙上挂着一件男式大衣，不是威尔斯的尺码。袖口内侧有一片洗过的暗红，衣摆还潮着，沾着几片鱼鳞。' },
    c_trophy: { r: 1, title: '酒馆墙上的猎具', text: '墙上挂满鹿头、兽夹和猎刀，柜台后挂着一杆擦得锃亮的老猎枪。常客都叫老板威尔斯“老猎人”——听说他年轻时一刀就能放倒一头鹿。' },
    c_cafe: { r: 1, title: '咖啡馆的素描', text: '学生画的速写：7:20，一个戴贝雷帽的“康纳”坐在窗边等人，眉毛上干干净净。桌上那杯给别人点的咖啡没动过，杯底有白色沉淀——迷药。' },
    c_ghost: { r: 1, title: '亚历山大家后院', text: '后院立着一副骷髅标本的支架，地上一截白窗帘；窗台被炸焦了一块，残渣化验是电石——碰到雨水就会燃爆。这栋白房子十年前是威尔斯家的。' },
    c_fish: { r: 1, title: '宰鱼场', text: '水槽边有大片血迹，一把带倒刺的锯齿宰鱼刀，刀齿上有血和一点木屑。下水道直通河，河往下游流到港口。' },
    c_port: { r: 1, title: '港口的水边', text: '码头水边捞到一顶贝雷帽和一把带血的小刀。有船工说 7:30 看见“康纳”从这里走过，扔了什么东西就走了——个子比康纳矮一截，背有点弓。' },
    c_cart: { r: 1, title: '马车行的登记', text: '23:00 有人用威尔斯的名字租了一辆带篷马车，凌晨才还。车厢地板上有几片鱼鳞，座垫上一块潮乎乎的暗渍。' },

    /* 第二轮：搜身 */
    c_wound: { r: 2, owner: 'carol', title: '卡洛儿的手', text: '卡洛儿右手掌心一道深深的扎伤，伤口里还有没挑干净的木刺。', sus: { carol: 2 } },
    c_letter: { r: 2, owner: 'carol', title: '没寄出的信', text: '卡洛儿写给康纳的信：“你说要坐船走，去一个没人认识你的地方。那我呢？你不能走。我不许你走。”', sus: { carol: 2 } },
    c_leg: { r: 2, owner: 'wells', title: '威尔斯的医疗报告', text: '9 月 29 日 23:42 就诊：右小腿骨裂，伤口是带棱角的铁器砸的，不像摔伤。凌晨两点由女儿接走。', sus: { wells: 1.5 } },
    c_whand: { r: 2, owner: 'wells', title: '威尔斯的手', text: '威尔斯右手掌心缠着新纱布，底下是一道很整齐的刀口——医院的就诊登记上没有这道伤。', sus: { wells: .5 } },
    c_locket: { r: 2, owner: 'wells', title: '威尔斯抽屉里的吊坠', text: '一个旧银吊坠，里面是一家三口的照片：一个巡警、他的妻子和一个眉毛上有疤的小男孩。', sus: { wells: 1 } },
    c_ransom: { r: 2, owner: 'ryan', title: '莱恩没寄出的信', text: '写给威尔斯：“交出你当年私藏的东西，否则你的宝贝女儿会出事。”抽屉里还有一小瓶迷药。', sus: { ryan: 2 } },
    c_twin: { r: 2, owner: 'ryan', title: '莱恩家的壁画', text: '一幅双人肖像：两个一模一样的男人，其中一个戴着银耳环。莱恩从不戴饰品。书桌上压着那天早上的讲稿，写得极详细，像是写给别人照念的。', sus: { ryan: 1 } },
    c_skel: { r: 2, owner: 'ryan', title: '莱恩的书房', text: '书房角落的骷髅标本只剩一个空底座，支架不见了；那扇他从不拉开窗帘的窗户，窗帘杆上空空的。', sus: { ryan: 1 } },
    c_news70: { r: 2, owner: 'alex', title: '亚历山大的旧报纸', text: '1870 年的报纸：一名马车夫撞死了鹿头酒馆的老板娘，车夫叫亚历山大。之后他就改行去了宰鱼场。', sus: { alex: .5 } },
    /* 第二轮：现场深入（搜到直接公开） */
    c_statue: { r: 2, scene: true, title: '柜台上的钢铁鲷鱼', text: '鹿头酒馆柜台上那尊钢铁鲷鱼雕像：底座的棱角上有擦过的血迹，缝里卡着几根深色粗布纤维——像是裤腿上的。', sus: { wells: 1 } },
    c_petal: { r: 2, scene: true, title: '冰桶底的花瓣', text: '冰桶深处、碎冰底下，卡着一片压扁的蔷薇花瓣——和酒馆门口那丛蔷薇是一个颜色。', sus: { carol: 1, wells: .5 } }
  },
  facts: {
    f_carol_lie: { who: 'carol', t: '06:00', title: '卡洛儿：康纳根本没来过', text: '卡洛儿：那天早上六点起我就在后厨准备开张，康纳根本没来过' },
    f_carol_crack: { who: 'carol', t: '07:00', title: '卡洛儿：他来道别，七点往港口去了', text: '卡洛儿：……他是来过，来道别的，拿了一枝门口的蔷薇就走了。七点我还看见他戴着贝雷帽往港口去了' },
    f_carol_frame: { who: 'alex', title: '卡洛儿：那晚我一直在店里，亚历山大半夜在外面晃', text: '卡洛儿：那天晚上我一直在店里。倒是亚历山大，半夜还在外面晃，宰鱼场就是他上班的地方' },
    f_carol_ship: { who: 'carol', title: '卡洛儿：他想走，走了也好', text: '卡洛儿：他是说过想走。走了也好' },
    f_carol_admit: { who: 'carol', title: '卡洛儿：他拿着蔷薇说要走……', text: '卡洛儿：……他是来过。他拿着那枝蔷薇说要走……后来的事，我不记得了' },
    f_alex_morning: { who: 'connor', t: '06:40', title: '亚历山大：6:40 看见康纳走进鹿头酒馆', text: '亚历山大：早上六点四十我去上班，路过鹿头酒馆，看见康纳推门进去，顺手拿了门口一枝蔷薇' },
    f_alex_night: { who: 'alex', t: '23:30', title: '亚历山大：半夜看见一个女人在宰鱼场锯尸', text: '亚历山大：半夜十一点半我回宰鱼场拿东西，看见一个女人把一个人拖进水槽，拿锯在锯他的手……我吓得跑回家了' },
    f_alex_ghost: { who: 'alex', t: '次日 01:00', title: '亚历山大：凌晨一点窗台炸了，后院站着白衣新娘', text: '亚历山大：凌晨一点下起雨，窗台“轰”地炸了，我往外一看，后院站着个白衣新娘' },
    f_alex_past: { who: 'alex', title: '亚历山大：1870 年我撞死了威尔斯的老婆', text: '亚历山大：1870 年我赶马车撞死了威尔斯的老婆，是我对不起他家……那晚宰鱼场那个女人，我不敢往下想，所以一直没报警' },
    f_wells_hosp: { who: 'wells', t: '23:42', title: '威尔斯：腿伤了，23:42 进医院', text: '威尔斯：那晚我腿伤了，23:42 进的医院，躺到凌晨两点，女儿来接的我' },
    f_wells_night: { who: 'wells', t: '23:00', title: '威尔斯：夜里我租马车把他拉到宰鱼场', text: '威尔斯：……夜里十一点我租了马车，给他套上那件大衣扶上车，像扶个醉汉，拉到宰鱼场。路上我拿那尊铁鲷鱼砸了自己的腿，再去的医院。人是谁杀的，你们别问。要抓就抓我' },
    f_wells_morning: { who: 'wells', t: '07:00', title: '威尔斯：七点港口那个“康纳”是我', text: '威尔斯：……七点我穿上康纳的大衣、戴上他的贝雷帽出了酒馆，到港口把刀和帽子扔进水里。跟警探说一早都在店里，那不是真的' },
    f_wells_past: { who: 'wells', title: '威尔斯：十五年前那个巡警是我杀的', text: '威尔斯：十五年前那个巡警，是我杀的。吊坠是他的，我留着它，是因为看见了照片上那个孩子——就是康纳' },
    f_ryan_conf: { who: 'ryan', t: '07:20', title: '莱恩：咖啡馆戴贝雷帽的是我', text: '莱恩：……那天上课的是我双胞胎兄弟凯恩——戴银耳环那个，他照我的讲稿念。我冒康纳的名义给卡洛儿留了字条，约她七点二十在咖啡馆见，说他会戴贝雷帽，我也戴了一顶。咖啡里下了迷药，我想带走她，逼威尔斯交出当年私藏的东西——凯恩说分赃那晚，看见威尔斯偷偷往兜里塞了什么。可她没来。康纳的死跟我没关系' },
    f_ryan_ghost: { who: 'ryan', t: '22:30', title: '莱恩：亚历山大家的“新娘”是我摆的', text: '莱恩：……亚历山大家那个“新娘”是我摆的：书房的骷髅标本支架，套上我那幅白窗帘，晚上十点半放进他后院。窗台的电石是我前几天从学校化学教室拿的，扔上去的。那栋房子十年前是威尔斯家的，我以为东西埋在那儿，想把他吓走' },
    d_ice: { who: 'deduce', title: '推论：那天冰桶里装过别的东西', text: '推论：那天鹿头酒馆的冰桶里装过别的东西——酒一点都不冰，桶底还有血水', sus: { carol: .5, wells: .5 } },
    d_time: { who: 'deduce', title: '推论：康纳实际死于 6:50 左右', text: '推论：尸体在冰里放过——尸检推断的 7:50 要往前提一小时，康纳实际死于 6:50 左右', sus: { carol: 1, wells: 1 } },
    d_tavern: { who: 'deduce', title: '推论：康纳死在鹿头酒馆', text: '推论：6:40 走进鹿头酒馆的康纳没再走出来——他死在酒馆里，尸体在冰桶里藏了一整天', sus: { carol: 2, wells: 1 } },
    d_fakes: { who: 'deduce', title: '推论：七点以后的“康纳”都是假的', text: '推论：死人不会走路——7:20 咖啡馆里眉毛没疤的“康纳”、7:30 港口扔刀扔帽子的“康纳”，都是穿戴他东西的别人' },
    d_twin: { who: 'deduce', title: '推论：那天上课的不是莱恩本人', text: '推论：讲台上的“迪伦老师”照着稿子慢慢念，耳朵上还戴着耳环——那天上课的不是莱恩本人', sus: { ryan: 1 } },
    d_ryan: { who: 'deduce', title: '推论：咖啡馆里的“康纳”是莱恩', text: '推论：咖啡馆里没疤的“康纳”是莱恩：他下迷药、写勒索信，冲的是卡洛儿和威尔斯，不是康纳', sus: { ryan: -1.5 } },
    d_kane: { who: 'deduce', title: '推论：戴银耳环的劫匪是莱恩的兄弟凯恩', text: '推论：莱恩从不戴饰品，戴银耳环的是他的双胞胎兄弟凯恩——十五年前戴银耳环的劫匪就是凯恩', sus: { ryan: -.5 } },
    d_carry: { who: 'deduce', title: '推论：夜里威尔斯租马车运尸到宰鱼场', text: '推论：夜里威尔斯租马车，把套上大衣的尸体运去了宰鱼场——马车和大衣上都沾着鱼鳞', sus: { wells: 1.5 } },
    d_leg: { who: 'deduce', title: '推论：威尔斯的腿是自己砸的', text: '推论：威尔斯的腿是拿柜台那尊钢铁鲷鱼自己砸的——“腿伤就医”是给那一夜找的去向', sus: { wells: 1 } },
    d_hand: { who: 'deduce', title: '推论：锯手的女人是卡洛儿', text: '推论：在宰鱼场锯掉左手的是个女人，锯齿刀上的木屑扎进了她的掌心——是卡洛儿', sus: { carol: 2.5 } },
    d_copy: { who: 'deduce', title: '推论：断手是模仿玫瑰杀手', text: '推论：断手是有人在模仿“玫瑰杀手”——真凶锯口利落、总留一枝玫瑰，这次锯口粗糙，也没留花', sus: { alex: -.5 } },
    d_cover: { who: 'deduce', title: '推论：威尔斯照女儿的伤给自己划了一刀', text: '推论：威尔斯照着女儿掌心的伤，回家后给自己也划了一刀——想把伤、把罪都揽到自己身上', sus: { carol: 1, wells: -1 } },
    d_who: { who: 'deduce', title: '推论：刀不是老猎人威尔斯捅的', text: '推论：五刀深浅不一，是不会用刀的人乱刺的；老猎人威尔斯一刀就够——刀不是他捅的，他在替人收拾、顶罪', sus: { carol: 1.5, wells: -1.5 } },
    d_motive: { who: 'deduce', title: '推论：康纳来道别，卡洛儿不许他走', text: '推论：康纳要坐 7:40 的船离开迷失港，卡洛儿在信里写“我不许你走”——他来道别，她接受不了', sus: { carol: 1.5 } },
    d_ghost: { who: 'deduce', title: '推论：白衣新娘是莱恩布置的', text: '推论：凌晨下雨，窗台的电石遇水燃爆；后院的“新娘”是莱恩书房的骷髅标本支架套上白窗帘——他想吓走亚历山大', sus: { ryan: .5 } },
    d_locket: { who: 'deduce', title: '推论：持猎枪的劫匪是威尔斯，私藏的只是吊坠', text: '推论：巡警的吊坠在威尔斯抽屉里——十五年前持猎枪的劫匪就是威尔斯，康纳的父亲死在他手上；他私藏的“财宝”只是这个吊坠' },
    d_carol: { who: 'deduce', title: '推论：凶手是卡洛儿，威尔斯是帮凶', text: '推论：6:50 在酒馆刺死康纳、藏进冰桶、夜里锯手抛尸——凶手是卡洛儿，父亲威尔斯是帮凶', sus: { carol: 4 } }
  },
  topics: [{ id: 'ship', q: '康纳那天要坐船离开迷失港，你知道吗？' }],
  topicScope: { ship: '康纳打算坐 7:40 的船离开迷失港这件事：知不知道、怎么看他要走' },
  topicWords: { ship: /坐船|船票|7:40|七点四十|离开迷失港|离开这里|要走/ },
  ans: {
    carol: {
      where: [
        { when: P => P.has('d_carol'), kind: 'crack', say: '……他是来过。他拿着那枝蔷薇说要走……后来的事，我不记得了。我什么都不记得了。', reveal: ['f_carol_admit'] },
        { when: P => P.any('f_alex_morning', 'd_tavern', 'c_petal'), kind: 'lie', say: '……他是来过，来道别的，拿了一枝门口的蔷薇就走了。七点我还看见他戴着贝雷帽往港口去了。之后我一直在店里，八点开张。', reveal: ['f_carol_crack'] },
        { kind: 'lie', say: '那天早上六点起我就在后厨准备开张，康纳根本没来过。', reveal: ['f_carol_lie'] }
      ],
      saw: [
        { when: P => P.has('d_hand'), kind: 'crack', say: '……那晚我是出过门。凌晨我去医院接爸爸……别的，我不想说。' },
        { kind: 'lie', say: '那天晚上我一直在店里，没什么怪事。倒是亚历山大，半夜还在外面晃，宰鱼场就是他上班的地方。', reveal: ['f_carol_frame'] }
      ],
      victim: [
        { when: P => P.has('c_letter'), kind: 'crack', say: '……我喜欢他。从小就喜欢。可他眼里只有那条船。' },
        { kind: 'lie', say: '他是常客，我们……只是朋友。' }
      ],
      ship: [
        { when: P => P.has('c_letter'), kind: 'crack', say: '……我求过他别走。他不听。' },
        { kind: 'lie', say: '他是说过想走。走了也好。', reveal: ['f_carol_ship'] }
      ],
      about_wells: [{ kind: 'truth', say: '爸爸腿脚不好，那晚还进了医院……你们别为难他。' }],
      about_ryan: [{ kind: 'truth', say: '迪伦老师偶尔来喝一杯。他看人的眼神，我不喜欢。' }],
      about_alex: [{ kind: 'truth', say: '他……从来不进我们店。我也不想提他。' }]
    },
    wells: {
      where: [
        { when: P => P.brk('wells', 'where'), kind: 'truth', say: '……夜里我租了马车，给他套上那件大衣扶上车，像扶个醉汉，拉到宰鱼场。路上我拿那尊铁鲷鱼砸了自己的腿，再去的医院，躺到凌晨两点女儿来接。人是谁杀的，你们别问。要抓就抓我。', reveal: ['f_wells_night', 'f_wells_hosp'] },
        { kind: 'truth', say: '那晚我腿伤了，23:42 进的医院，躺到凌晨两点，女儿来接的我。', reveal: ['f_wells_hosp'] }
      ],
      saw: [
        { when: P => P.brk('wells', 'saw'), kind: 'truth', say: '……七点，我穿上康纳的大衣、戴上他的贝雷帽出了酒馆，到港口把刀和帽子扔进了水里。跟警探说我一早都在店里——那不是真的。', reveal: ['f_wells_morning'] },
        { kind: 'evade', say: '……我没什么好说的。问我也是这句。' }
      ],
      victim: [
        { when: P => P.brk('wells', 'victim'), kind: 'truth', say: '……十五年前那个巡警，是我杀的。吊坠是他的。我留着它，是因为看见了照片上那个孩子——就是康纳。', reveal: ['f_wells_past'] },
        { kind: 'evade', say: '……酒馆的客人。' }
      ],
      ship: [{ kind: 'evade', say: '年轻人想走，拦不住的。' }],
      about_carol: [{ kind: 'evade', say: '她是我女儿。有什么事，问我。' }],
      about_ryan: [{ kind: 'evade', say: '教书的。我跟他没话说。' }],
      about_alex: [{ kind: 'evade', say: '……不提他。' }]
    },
    ryan: {
      where: [
        { when: P => P.brk('ryan', 'where'), kind: 'truth', say: '……好吧。那天上课的是我双胞胎兄弟凯恩——戴银耳环那个，他照我的讲稿念。我冒康纳的名义给卡洛儿留了字条，约她七点二十在咖啡馆见，说他会戴贝雷帽，我也戴了一顶。咖啡里下了迷药，我想带走她，逼威尔斯交出当年私藏的东西——凯恩说分赃那晚，看见威尔斯偷偷往兜里塞了什么。可她没来。康纳的死跟我没关系。', reveal: ['f_ryan_conf'] },
        { kind: 'evade', say: '课表上那节课是我的。别的……我不想多说。' }
      ],
      saw: [
        { when: P => P.brk('ryan', 'saw'), kind: 'truth', say: '……亚历山大家那个“新娘”是我摆的：书房的骷髅标本支架，套上我那幅白窗帘，晚上十点半放进他后院。窗台的电石是我前几天从学校化学教室拿的，扔上去的。那栋房子十年前是威尔斯家的，我以为东西埋在那儿，想把他吓走。', reveal: ['f_ryan_ghost'] },
        { kind: 'evade', say: '那天的事，我没什么可说的。' }
      ],
      victim: [{ kind: 'truth', say: '康纳？他的朋友亨利是我的学生。他俩整天嚷着要离开这里。' }],
      ship: [{ kind: 'truth', say: '听学生说，亨利那天早上翻窗溜了，我猜是去坐船。' }],
      about_carol: [{ kind: 'evade', say: '酒馆的女招待。别的……我不便说。' }],
      about_wells: [{ kind: 'evade', say: '鹿头酒馆的老板。他的事，我不便多说。' }],
      about_alex: [{ kind: 'truth', say: '宰鱼场的工人，住在那栋白房子里。胆子很小。' }]
    },
    alex: {
      where: [{ kind: 'truth', say: '早上六点四十去宰鱼场上班，白天都在那儿干活，天黑就回家了。半夜……又出去过一趟。' }],
      saw: [
        { when: P => P.brk('alex', 'saw'), kind: 'truth', say: '……半夜十一点半，我回宰鱼场拿东西，看见一个女人把一个人拖进水槽，拿锯在锯他的手……我吓得跑回家了。早上六点四十我路过鹿头酒馆，看见康纳推门进去，顺手拿了门口一枝蔷薇。凌晨一点下起雨，窗台“轰”地炸了，后院站着个白衣新娘！', reveal: ['f_alex_night', 'f_alex_morning', 'f_alex_ghost'] },
        { kind: 'truth', say: '早上六点四十我路过鹿头酒馆，看见康纳推门进去，顺手拿了门口一枝蔷薇。夜里……凌晨一点下起雨，窗台“轰”地炸了，我往外一看，后院站着个白衣新娘！', reveal: ['f_alex_morning', 'f_alex_ghost'] }
      ],
      victim: [{ kind: 'truth', say: '那孩子见了谁都笑。他常去鹿头酒馆，卡洛儿……很喜欢他。' }],
      ship: [{ kind: 'truth', say: '不、不知道。我不坐船。' }],
      about_wells: [
        { when: P => P.brk('alex', 'about_wells'), kind: 'truth', say: '……1870 年，我赶马车撞死了威尔斯的老婆。是我对不起他家。那晚宰鱼场那个女人……我不敢往下想，所以一直没报警。', reveal: ['f_alex_past'] },
        { kind: 'evade', say: '我……我对不起他家。别问了。' }
      ],
      about_carol: [{ kind: 'evade', say: '她……我没脸跟她说话。' }],
      about_ryan: [{ kind: 'truth', say: '迪伦老师？他、他前阵子来问过我，房子卖不卖。' }]
    }
  },
  show: {
    carol: {
      c_wound: { say: '后厨劈柴扎的。' }, d_hand: { say: '……柴、柴是我劈的……你们别看我的手。' },
      c_letter: { say: '……那是我写着玩的。' }, c_bucket: { say: '冰桶脏了，还没来得及洗。' },
      c_visit: { say: '那天……客人多，冰用得快。' }, c_leg: { say: '爸爸的腿是在路上摔的。' },
      c_petal: { say: '门口就是蔷薇，掉进去一片有什么奇怪的。' }, c_coat: { say: '客人落下的大衣。' }
    },
    wells: {
      c_leg: { say: '……', brk: ['where'] }, c_statue: { say: '……', brk: ['where'] }, d_carry: { say: '……', brk: ['where'] },
      c_port: { when: P => P.has('d_fakes'), say: '……', brk: ['saw'] },
      c_locket: { say: '……', brk: ['victim'] }, d_locket: { say: '……', brk: ['victim'] },
      c_cart: { say: '车是我租的。别的我不想说。' }, c_wound: { say: '……别碰她的手。有什么冲我来。' },
      c_whand: { say: '……一点小伤。' }, d_who: { say: '……我说过了，要抓就抓我。' }, d_cover: { say: '……你们别问她。' },
      c_trophy: { say: '年轻时打过猎。早不打了。' }
    },
    ryan: {
      c_cafe: { say: '一个学生的涂鸦而已。' }, c_twin: { say: '……', brk: ['where'] }, c_ransom: { say: '……', brk: ['where'] },
      c_skel: { say: '……', brk: ['saw'] }, c_ghost: { say: '……那栋房子怎么了？' }, c_class: { say: '课表上写着我的名字，学生也都在。' }
    },
    alex: {
      c_fish: { say: '那、那是我干活的水槽……那晚……', brk: ['saw'] },
      c_ghost: { say: '就、就是那儿！窗户“轰”一声，它就站在那儿……' },
      c_news70: { say: '……', brk: ['about_wells'] }
    }
  },
  contra: [
    { a: 'f_carol_lie', b: 'f_alex_morning', who: 'carol', add: 2.5, by: ['alex', 'ryan'], say: '六点四十我亲眼看见他推门进了你们酒馆！' },
    { a: 'f_carol_lie', b: 'c_petal', who: 'carol', add: 1.5, by: ['ryan', 'alex'], say: '他没来过？那你们冰桶底下，怎么会卡着门口那丛蔷薇的花瓣？' },
    { a: 'f_carol_crack', b: 'd_time', who: 'carol', add: 2, by: ['ryan', 'alex'], say: '他六点五十就死了，你七点看见的是谁？' },
    { a: 'f_carol_crack', b: 'f_wells_morning', who: 'carol', add: 2, by: ['ryan', 'alex'], say: '七点往港口去的是你父亲，穿着康纳的大衣——你说你看见的是康纳？' },
    { a: 'f_carol_frame', b: 'f_alex_night', who: 'carol', add: 1, by: ['alex'], say: '我半夜是在宰鱼场——可你说你一直在店里，怎么知道我在那儿？除非你也在。' },
    { a: 'f_carol_ship', b: 'c_letter', who: 'carol', add: 1.5, by: ['alex', 'ryan'], say: '“走了也好”？你在信里写的是“我不许你走”。' }
  ],
  links: [
    /* 死亡时间：警探的尸检/走访 + 作家的考证笔记（甲乙各出一条） */
    { a: 'c_bucket', b: 'c_visit', reveal: ['d_ice'], by: ['alex', 'ryan'] },
    { a: 'c_autopsy', b: 'c_freeze', reveal: ['d_time'], by: ['ryan', 'alex'] },
    { a: 'c_visit', b: 'c_freeze', reveal: ['d_time'], by: ['ryan', 'alex'] },
    { a: 'd_ice', b: 'c_freeze', reveal: ['d_time'], by: ['ryan', 'alex'] },
    /* 死在酒馆 */
    { a: 'd_time', b: 'f_alex_morning', reveal: ['d_tavern'], by: ['alex', 'ryan'] },
    { a: 'c_petal', b: 'f_alex_morning', reveal: ['d_tavern'], by: ['alex', 'ryan'] },
    /* 假康纳 */
    { a: 'd_time', b: 'c_cafe', reveal: ['d_fakes'], by: ['ryan', 'alex'] },
    { a: 'd_time', b: 'c_port', reveal: ['d_fakes'], by: ['ryan', 'alex'] },
    { a: 'c_face', b: 'c_cafe', reveal: ['d_fakes'], by: ['alex', 'ryan'] },
    { a: 'c_visit', b: 'd_fakes', brk: { wells: ['saw'] } },
    /* 莱恩：警探的大学走访 + 作家的亨利口供 → 替课（甲乙各出一条） */
    { a: 'c_class', b: 'c_henry', reveal: ['d_twin'], brk: { ryan: ['where'] }, by: ['alex'] },
    { a: 'c_class', b: 'c_twin', reveal: ['d_twin'], brk: { ryan: ['where'] }, by: ['alex'] },
    { a: 'c_cafe', b: 'c_ransom', reveal: ['d_ryan'], by: ['alex'] },
    { a: 'c_cafe', b: 'f_ryan_conf', reveal: ['d_ryan'], by: ['alex'] },
    { a: 'c_twin', b: 'c_robbery', reveal: ['d_kane'], by: ['alex'] },
    { a: 'f_ryan_conf', b: 'c_robbery', reveal: ['d_kane'], by: ['alex'] },
    /* 运尸、砸腿 */
    { a: 'c_cart', b: 'c_coat', reveal: ['d_carry'], by: ['alex', 'ryan'] },
    { a: 'c_cart', b: 'f_alex_night', reveal: ['d_carry'], by: ['alex', 'ryan'] },
    { a: 'c_leg', b: 'c_statue', reveal: ['d_leg'], by: ['alex', 'ryan'] },
    { a: 'c_leg', b: 'c_cart', reveal: ['d_leg'], by: ['alex', 'ryan'] },
    /* 断手 */
    { a: 'c_wound', b: 'f_alex_night', reveal: ['d_hand'], by: ['alex', 'ryan'] },
    { a: 'c_wound', b: 'c_fish', reveal: ['d_hand'], by: ['ryan', 'alex'] },
    { a: 'c_rose', b: 'c_autopsy', reveal: ['d_copy'], by: ['ryan'] },
    { a: 'c_rose', b: 'f_alex_night', reveal: ['d_copy'], by: ['ryan'] },
    /* 父亲替女儿 */
    { a: 'c_whand', b: 'c_wound', reveal: ['d_cover'], by: ['alex', 'ryan'] },
    { a: 'c_whand', b: 'd_hand', reveal: ['d_cover'], by: ['alex', 'ryan'] },
    { a: 'c_autopsy', b: 'c_trophy', reveal: ['d_who'], by: ['ryan', 'alex'] },
    { a: 'c_autopsy', b: 'd_cover', reveal: ['d_who'], by: ['ryan', 'alex'] },
    /* 动机 */
    { a: 'c_henry', b: 'c_letter', reveal: ['d_motive'], by: ['alex', 'ryan'] },
    { a: 'c_letter', b: 'f_carol_crack', reveal: ['d_motive'], by: ['alex', 'ryan'] },
    /* 闹鬼 */
    { a: 'c_ghost', b: 'c_skel', reveal: ['d_ghost'], brk: { ryan: ['saw'] }, by: ['alex'] },
    { a: 'f_alex_ghost', b: 'c_skel', reveal: ['d_ghost'], brk: { ryan: ['saw'] }, by: ['alex'] },
    /* 十五年前 */
    { a: 'c_robbery', b: 'c_locket', reveal: ['d_locket'], by: ['ryan', 'alex'] },
    { a: 'c_locket', b: 'c_face', reveal: ['d_locket'], by: ['ryan', 'alex'] },
    /* 指认 */
    { a: 'd_tavern', b: 'd_hand', reveal: ['d_carol'], say: false },
    { a: 'd_tavern', b: 'd_who', reveal: ['d_carol'], say: false },
    { a: 'd_motive', b: 'd_hand', reveal: ['d_carol'], say: false },
    { a: 'd_cover', b: 'd_tavern', reveal: ['d_carol'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['ryan', 'alex'], say: '左手没了……玫瑰杀手不是好几年没动静了吗？' },
    { id: 'o2', who: ['alex', 'ryan'], say: '尸、尸体是从宰鱼场漂下去的，卡在港口那艘废船底下。' },
    { id: 'o3', who: ['ryan', 'alex'], say: '听说港口有个船工，七点半还看见“康纳”从码头走过。' },
    { id: 'p3', r: 2, when: P => P.has('d_tavern') && P.any('d_hand', 'd_who') && !P.has('d_carol'), who: ['alex', 'ryan'], say: '他是来跟你道别的，卡洛儿。你没让他走出那扇门。', reveal: ['d_carol'] }
  ],
  rebut: [
    { cut: 'd_hand', say: '玫瑰杀手专砍左手，报上写着呢！你们凭什么扯到我身上？', counter: '亚历山大亲眼看见锯手的是个女人；宰鱼刀上的木屑，就扎在你手心里。', counterWhen: P => P.has('f_alex_night', 'c_wound'), counterBy: ['alex', 'ryan'] },
    { cut: 'd_tavern', say: '他是来过，可他拿了花就走了！七点我还看见他了！', counter: '尸体冰冻过，他 6:50 就死了；咖啡馆那个“康纳”连眉毛上的疤都没有。', counterWhen: P => P.has('d_time', 'c_face', 'c_cafe'), counterBy: ['ryan', 'alex'] }
  ],
  frame: { say: '你们去问亚历山大，他那天半夜还在外面晃，宰鱼场就是他上班的地方。', reveal: ['f_carol_frame'], push: { alex: 2 } },
  finals: {
    wells: [{ kind: 'evade', say: '要抓就抓我。别的，我没什么要说的。' }],
    ryan: [{ kind: 'truth', say: '我做过的事我认，可康纳的死跟我没关系。' }, { kind: 'evade', say: '该说的我都说了。' }],
    alex: [{ kind: 'evade', say: '我、我……大家自己判断吧。' }]
  },
  questions: [
    { q: '康纳实际是几点、死在哪的？', opts: ['6:50 左右，鹿头酒馆', '7:50，港口', '23:30，宰鱼场', '7:20，咖啡馆'], a: 0 },
    { q: '七点以后出现的那几个“康纳”是谁？', opts: ['港口的是威尔斯，咖啡馆的是莱恩', '都是康纳本人', '都是莱恩', '都是莱恩的双胞胎兄弟'], a: 0 },
    { q: '尸体是怎么从酒馆到宰鱼场的？', opts: ['夜里威尔斯租马车，给尸体套上大衣运过去', '顺着河漂过去的', '卡洛儿一个人背过去的', '莱恩用自己的马车运走的'], a: 0 },
    { q: '是谁锯下了死者的左手？为什么？', opts: ['卡洛儿，假装成玫瑰杀手作案', '威尔斯，为了拿走吊坠', '玫瑰杀手本人', '亚历山大，报复威尔斯家'], a: 0 },
    { q: '威尔斯在这件事里做了什么？', opts: ['替女儿收拾：扮康纳扔刀、夜里运尸、砸伤自己的腿、划手想顶罪', '他是凶手，卡洛儿替他遮掩', '他和这件事无关，只是碰巧受伤', '他雇了莱恩下手'], a: 0 },
    { q: '卡洛儿为什么杀康纳？', opts: ['他要坐船离开迷失港，她接受不了', '替父亲灭口十五年前的旧案', '为了他身上的钱', '失手误伤'], a: 0 },
    { q: '亚历山大看见的“白衣新娘”和窗台的爆炸是怎么回事？', opts: ['莱恩用骷髅标本支架和白窗帘摆的；窗台的电石遇雨燃爆', '卡洛儿穿着白衣躲在后院', '真的闹鬼', '威尔斯放火吓他'], a: 0 },
    { q: '十五年前戴银耳环的劫匪是谁？莱恩以为威尔斯私藏的“财宝”又是什么？', opts: ['莱恩的双胞胎兄弟凯恩；其实只是那个巡警的银吊坠', '莱恩本人；珠宝店的珠宝', '亚历山大；一箱金币', '威尔斯；白房子的房契'], a: 0 }
  ],
  sides: {},
  timeline: [
    ['06:30', '准备开张', '在店里', '双胞胎兄弟凯恩替他上课', '出门上班', '—'],
    ['06:40', '—', '—', '—', '路过酒馆，看见康纳进门', '到鹿头酒馆道别，拿了门口一枝蔷薇'],
    ['06:50', '不许他走，连刺五刀', '—', '—', '—', '死在酒馆'],
    ['07:00', '和父亲把尸体藏进冰桶', '穿上康纳的大衣、戴贝雷帽出门', '—', '在宰鱼场干活', '尸体在冰桶里'],
    ['07:20', '—', '—', '戴贝雷帽在咖啡馆下迷药等卡洛儿，她没来', '—', '尸体在冰桶里'],
    ['07:30', '—', '在港口把刀和贝雷帽扔进水里', '—', '—', '尸体在冰桶里'],
    ['08:00', '照常开张', '回到店里', '—', '—', '尸体在冰桶里'],
    ['08:50', '对警探说冰用完了', '对警探说一早都在店里', '—', '—', '尸体在冰桶里'],
    ['22:30', '—', '—', '把骷髅支架和白窗帘摆进亚历山大家后院', '—', '尸体在冰桶里'],
    ['23:00', '和父亲给尸体套上大衣，扶上马车', '租马车回来运尸', '—', '—', '被当成醉汉扶上车'],
    ['23:30', '在宰鱼场锯下左手、推进下水道，被木刺扎伤', '把女儿放在宰鱼场，拿铁鲷鱼砸伤自己的腿', '—', '回宰鱼场拿东西，看见女人锯尸，吓跑', '尸体顺河漂向港口'],
    ['23:42', '—', '到医院就诊', '—', '—', '—'],
    ['次日 01:00', '—', '—', '—', '电石遇雨燃爆，看见“新娘”', '—'],
    ['次日 02:00', '到医院接父亲回家', '回家后照女儿的伤给自己划了一刀', '—', '—', '—'],
    ['次日 12:00', '—', '—', '—', '—', '在港口废船底下被发现']
  ],
  endings: {
    carol: { title: '迷失港', text: '卡洛儿解开手上的布条，木刺还在肉里。她说：“他说要去一个没人认识他的地方。我只是不想被留下。”\n\n威尔斯坚持说人是他杀的。没有人信。他交出了那个银吊坠，说这十五年，他每天都想还给那个孩子。\n\n康纳终究还是离开了迷失港。他从宰鱼场一路漂到了港口，卡在一艘再也不会起航的船底下。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n“玫瑰杀手重现迷失港”上了报纸。鹿头酒馆照常营业，冰桶换了一只新的。' },
    none: { title: '悬案', text: '你们没有给出答案。\n\n每天早上 7:40，都有一艘船离开迷失港。再没有人在码头等谁。' }
  },
  epilogues: [
    { role: 'carol', text: G => G.pub.includes('d_carol') ? '卡洛儿：她在法庭上只说了一句话：“我不许他走。”' : '卡洛儿：鹿头酒馆照常开门。她手上的布条换过很多次，伤口一直没好。' },
    { role: 'wells', text: G => G.pub.includes('f_wells_past') ? '威尔斯：十五年前的命案和这次的帮凶罪一起判了。他托人把那个吊坠放在了康纳的棺木上。' : '威尔斯：他坚持人是他杀的，直到女儿认罪那天才不再开口。' },
    { role: 'ryan', text: G => G.pub.includes('f_ryan_conf') ? '莱恩：恐吓、投毒未遂，他和戴银耳环的兄弟凯恩一起被带走了。十五年前那桩劫案，又多了一个名字。' : '莱恩：他继续在大学讲莎士比亚，讲稿写得一如既往地详细。' },
    { role: 'alex', text: G => G.pub.includes('f_alex_past') ? '亚历山大：他终于去警局把那晚看见的都说了，然后在后院给威尔斯的妻子立了块小木牌。' : '亚历山大：他把窗台上那堆电石扫了，在后院给威尔斯的妻子立了块小木牌。' }
  ],
  confess: /(?<!不)是我(杀|捅|刺|锯|砍|藏|下的手)|(?<!不是)我(杀|捅|刺|锯|砍)了|我把他(藏|锯|塞|捅|刺)|冰桶里是我/,
  secrets: [
    { words: ['双胞胎', '凯恩'], ok: ['c_twin', 'f_ryan_conf', 'd_twin', 'd_kane'] },
    { words: ['六点五十', '6:50', '冻过'], ok: ['d_time', 'd_tavern'] },
    { words: ['铁鲷鱼', '砸'], ok: ['c_leg', 'c_statue', 'f_wells_night', 'd_leg'] },
    { words: ['顶罪', '替她'], ok: ['d_who', 'd_cover'] },
    { words: ['不许你走'], ok: ['c_letter'] },
    { words: ['撞死'], ok: ['c_news70', 'f_alex_past'] },
    { words: ['那个巡警是我', '巡警是我杀'], ok: ['f_wells_past', 'd_locket'] }
  ]
});
/* 父女互相护着：自动生成的第一轮/第二轮互问里，不让威尔斯和卡洛儿互相盘问（简写编译器的 asks1/a2 不看 protects） */
MS_SC.talk.forEach(t => { if (t.ask && Array.isArray(t.who)) { const w = t.who.filter(r => !((MS_SC.roles[r].protects || []).includes(t.ask.to))); if (w.length) t.who = w; } });
