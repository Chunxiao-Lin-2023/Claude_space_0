/* 双人探案《第十三双眼睛》：改编自百变大侦探两人本《第十三双眼睛》第二章“局中局”（复盘改写在 text/sy_truth.txt）。
   原作两位玩家是安北、苏离，做成两位侦探。原作里“韩宝儿为什么没被迷晕”靠的是人物身体特征，
   游戏版改成她没喝那壶安神茶（茶倒进花盆）；第一章谜题、第三章科幻设定不做。 */
SC_ORDER.push('shisan');
defineScript({
  id: 'shisan', pair: true, title: '第十三双眼睛', sub: '尼奥斯湖畔的密室', minutes: '30–45 分钟',
  blurb: '喀麦隆，尼奥斯湖畔的白色别墅。富商维克多死在从里面反锁的书房里，门缝塞着毛巾，炉子还有余温——一氧化碳中毒。书房只有一个出气口：屋顶上那根又高又细的烟囱。第二天，一件胸口有窟窿、沾满烟灰的黑色运动服，出现在他年轻妻子的房间里。',
  victim: '维克多', victimId: 'victor', victimAlias: ['维克多先生', '老维克多'], killer: 'bao', suspects: ['bao', 'jack', 'anna', 'alice'],
  bgText: '三十多年前，尼奥斯湖一夜之间涌出毒气，湖边的村子死了上千人。安北的父亲那年在湖边，侥幸活了下来，几年后的平安夜却自杀了，把全部家产留给了最好的朋友维克多。\n\n今年秋天，安北收到一封没有署名的信，约他和朋友苏离来尼奥斯湖畔见一个人。他们见到了维克多，和他的一家：女儿安娜、年轻的妻子爱丽丝、安娜的朋友杰克，以及住在附近的韩国姐妹——韩宝儿和姐姐水清。\n\n第二天早上，维克多没有从书房出来。',
  truth: 'sy_truth',
  whereQ: '昨晚喝完茶以后，你都做了什么？', sawQ: '昨晚或者今早，你看到过什么奇怪的事？', victimQ: '你和维克多是什么关系？',
  detBook: '维克多死在反锁的书房里，一氧化碳中毒。\n\n你们分工：安北（侦探·甲）手里有尸检、书房的情况，以及维克多昨晚私下告诉他的一件事；苏离（侦探·乙）记得昨天每个人的穿着和举动，也记得那壶茶。要互相告诉对方。\n\n四个相关的人里只有凶手会说谎；别人各有算计，会躲闪，但不会编造。\n\n要复原的是：密室是怎么来的，烟囱是怎么被堵上的，那件运动服是谁的，安娜和爱丽丝究竟是什么关系，谁在背后指使。',
  dets: { det: { name: '安北', seal: '北', title: '维克多故友之子' }, det2: { name: '苏离', seal: '离', title: '安北的朋友' } },
  roles: {
    bao: { name: '韩宝儿', seal: '宝', title: '住在湖边的韩国姑娘', color: '#7a5a8a', alias: ['宝儿', '韩小姐'],
      intro: '我是韩宝儿……我昨晚喝了茶就睡着了，什么都不知道。',
      voice: '高挑结实的年轻姑娘，话很少，声音轻，眼睛总往杰克那边看', dodge: ['我不知道。', '……'] },
    jack: { name: '杰克', seal: '杰', title: '安娜的朋友，英国人', color: '#4a6a8a', alias: ['杰克先生'],
      intro: '杰克。我是陪安娜来度假的，谁知道会出这种事。',
      voice: '英俊的年轻英国人，说话圆滑讨巧，常常替安娜说话，被追问时爱打哈哈', dodge: ['这我可不清楚。', '你们问安娜吧。'] },
    anna: { name: '安娜', seal: '安', title: '维克多的女儿', color: '#9a4a4a', alias: ['安娜小姐'],
      intro: '安娜。他是我父亲……虽然他从来没给过我好脸色。',
      voice: '浓妆艳抹的年轻女人，说话尖刻，抱怨父亲吝啬，一提爱丽丝就冒火', dodge: ['关你什么事。', '我没什么好说的。'] },
    alice: { name: '爱丽丝', seal: '爱', title: '维克多的妻子', color: '#4a7a5a', alias: ['爱丽丝夫人'],
      intro: '爱丽丝，维克多的妻子。那件衣服不是我的——你们自己看看我穿得下吗？',
      voice: '娇小的年轻女人，穿一身绿色连衣裙，说话带刺，对安娜总是笑里藏刀', dodge: ['这是我们家的事。', '你猜？'] }
  },
  planCaption: '尼奥斯湖畔的白色别墅',
  plan: { walls: [[.03, .5, .97, .5]],
    rects: [[.03, .08, .3, .38, '一楼 书房'], [.36, .08, .28, .38, '屋外 烟囱下'], [.67, .08, .3, .38, '湖边 储物棚'], [.03, .56, .3, .38, '一楼 客厅'], [.36, .56, .28, .38, '二楼 爱丽丝的房间'], [.67, .56, .3, .38, '后门']] },
  spots: { c_study: [.18, .3], c_chimney: [.5, .3], c_gun: [.82, .3], c_tea: [.18, .76], c_suit: [.5, .76], c_door: [.82, .76] },
  clues: {
    c_autopsy: { r: 0, holder: 'det', title: '尸检', text: '一氧化碳中毒，死亡时间约在凌晨两点到三点。死者伏在书桌上，像是睡着了，没有挣扎。' },
    c_will: { r: 0, holder: 'det', title: '维克多昨晚的话', text: '昨晚睡前，维克多把安北叫到一边：“我今晚要写一份新遗嘱，全部留给你——是你父亲当年留给我的，该还了。别跟她们说。”' },
    c_room: { r: 0, holder: 'det', title: '书房的情况', text: '门从里面反锁，钥匙插在里面；门缝四周塞着毛巾，窗户封死；炉子里的炭烧完了。抽屉里锁着一份昨晚刚签好的遗嘱。整个房间唯一的出气口，是炉子上的烟囱。' },
    c_clothes: { r: 0, holder: 'det2', title: '苏离：昨天的穿着', text: '昨天白天，韩宝儿穿一身黑色运动服，帮大家扛鱼枪去湖边，一枪一条鱼，准得吓人。今天早上她换上了一条连衣裙，一直低头攥着裙角。爱丽丝昨天今天都是绿色连衣裙。' },
    c_teanote: { r: 0, holder: 'det2', title: '苏离：那壶茶', text: '晚饭后韩宝儿给每个人端了一杯安神茶。喝完没多久，大家都困得睁不开眼，连我也是一觉睡到大天亮，这在平时从没有过。' },
    c_letters: { r: 0, holder: 'det2', title: '苏离：她们怎么称呼对方', text: '回想起来，安娜和爱丽丝从没叫过对方“妈妈”或“女儿”，也没人叫维克多“爸爸”或“老公”——只有爱丽丝当着大家，笑着叫过一声安娜“乖女儿”。' },

    c_study: { r: 1, title: '书房', text: '维克多伏在桌上。毛巾塞得很严实，是他自己的浴巾——他怕冷，冬天常这么塞。桌上的墨水还没完全干。' },
    c_chimney: { r: 1, title: '烟囱下', text: '烟囱又高又细，直径不过二十厘米，人爬不上去。拐脖处有新鲜的刮痕，挂着几根黑色化纤线头；下面草地上有一串脚印，还有一截剪断的鱼线。' },
    c_gun: { r: 1, title: '湖边储物棚', text: '鱼枪挂在墙上，枪头上缠着黑色纤维，鱼线绕得乱七八糟，被人剪掉了一截。' },
    c_tea: { r: 1, title: '客厅的茶具', text: '茶壶底有安眠药的残渣。几只杯子都喝空了，只有一只是满的、凉透了；旁边花盆的土是湿的，泛着茶香。' },
    c_suit: { r: 1, title: '爱丽丝床下的运动服', text: '一件黑色运动服，胸口被扎了个窟窿，沾满了烟灰。尺码很大，袖子比爱丽丝的胳膊长出一截。' },
    c_door: { r: 1, title: '后门', text: '别墅的大门、后门都不上锁。后门外的泥地上，有一串往湖边去的脚印。' },

    c_rope: { r: 2, owner: 'bao', title: '韩宝儿的手', text: '她两只手掌心都有一道新的红痕，像是被细线用力勒过。连衣裙口袋里有一小截鱼线。', sus: { bao: 2.5 } },
    c_bdiary: { r: 2, owner: 'bao', title: '韩宝儿的日记', text: '“他说，只要我帮他这一次，我们就能在一起。为了你，我什么都愿意做。”', sus: { bao: 2 } },
    c_jdiary: { r: 2, owner: 'jack', title: '杰克的日记', text: '“老头子的钱迟早是安娜的。不想脏了自己的手——让宝儿去做，再推给那个女人。成了，钱是我们的；不成，也是宝儿的事。”', sus: { jack: 2 } },
    c_debt: { r: 2, owner: 'anna', title: '安娜的手袋', text: '几张赌场的欠条，数目吓人。一张发黄的黑白旧照片，照片上的女人和安娜长得很像。手上戴着一枚男式款的旧戒指。', sus: { anna: 1.5 } },
    c_adiary: { r: 2, owner: 'alice', title: '爱丽丝的日记', text: '“这声‘乖女儿’叫得舒服吗？当初你抢走杰克的时候，没想到会有这一天吧。”', sus: { alice: 1 } }
  },
  facts: {
    f_bao_lie: { who: 'bao', t: '21:00', text: '韩宝儿：我也喝了茶，一觉睡到天亮。鱼枪下午就放回棚子里了，我晚上没出过门' },
    f_bao_crack: { who: 'bao', text: '韩宝儿：……我晚上是出去了一会儿，睡不着，去湖边练枪' },
    f_bao_frame: { who: 'alice', text: '韩宝儿：那件衣服是在爱丽丝房里找到的……她和维克多先生一直不和' },
    f_anna_saw: { who: 'bao', t: '01:00', text: '安娜：半夜一点多我起来喝水，看见宝儿拿着鱼枪从后门出去' },
    f_anna_debt: { who: 'anna', text: '安娜：……我欠了一大笔赌债，他一分钱都不肯给。杰克说他有办法，我没问是什么办法' },
    f_jack_conf: { who: 'jack', text: '杰克：……是我让宝儿去的。我说衣服放到爱丽丝房里就没事了。可我没碰过那根烟囱' },
    f_jack_night: { who: 'jack', text: '杰克：昨晚我喝了茶就睡了，一觉到天亮' },
    f_alice_size: { who: 'alice', text: '爱丽丝：那件运动服我穿上能当裙子。我昨晚也喝了茶，睡得死死的' },
    f_alice_rel: { who: 'alice', text: '爱丽丝：我是维克多的妻子，安娜是他的女儿——也就是我的“乖女儿”。杰克原来是我的男朋友，被她抢走了' },
    d_vent: { who: 'deduce', text: '推论：门缝塞死、窗户封死，唯一的出气口是烟囱——有人堵了烟囱，炉子的一氧化碳把他闷死在书房里' },
    d_lock: { who: 'deduce', text: '推论：他刚写完把遗产全给安北的遗嘱，门是他自己反锁的，毛巾也是他自己塞的——密室不是凶手造的' },
    d_gun: { who: 'deduce', text: '推论：烟囱太高太细，人上不去；鱼枪头上的黑纤维对得上拐脖的线头——是用鱼枪把衣服射进烟囱拐脖堵住，鱼线留在外面，第二天一拽就收回', sus: { bao: 1.5 } },
    d_suit: { who: 'deduce', text: '推论：带窟窿、沾烟灰的黑运动服，就是堵烟囱的那件；它大得爱丽丝穿不了——是有人塞进她房里栽赃的', sus: { alice: -2 } },
    d_owner: { who: 'deduce', text: '推论：昨天穿黑运动服、枪法最准的是韩宝儿，今天她却换了连衣裙——那件衣服是她的', sus: { bao: 2.5 } },
    d_tea: { who: 'deduce', text: '推论：安神茶是宝儿端的，茶里有安眠药，那只满杯配着湿花盆——她自己没喝，迷倒大家是为了自己夜里行动', sus: { bao: 2.5 } },
    d_family: { who: 'deduce', text: '推论：没人叫过“妈妈”“女儿”，只有爱丽丝叫安娜“乖女儿”——爱丽丝是维克多的新妻子、安娜的继母，安娜才是亲生女儿' },
    d_jack: { who: 'deduce', text: '推论：杰克想要安娜的遗产，又不想脏手，让宝儿动手、推给爱丽丝——他是指使者', sus: { jack: 1 } },
    d_bao: { who: 'deduce', text: '推论：端茶迷倒众人、夜里用鱼枪把自己的运动服射进烟囱、第二天收回栽赃给爱丽丝——动手杀维克多的是韩宝儿', sus: { bao: 4 } }
  },
  topics: [{ id: 'money', q: '维克多的遗产，你知道多少？' }],
  topicScope: { money: '维克多的遗产、谁想要、昨晚的新遗嘱' },
  topicWords: { money: /遗产|遗嘱|钱|继承/ },
  ans: {
    bao: {
      where: [
        { when: P => P.any('f_anna_saw', 'c_tea', 'c_rope'), kind: 'lie', say: '……我晚上是出去了一会儿，睡不着，去湖边练枪。练完就回来睡了，没去过别墅那边。', reveal: ['f_bao_crack'] },
        { kind: 'lie', say: '我也喝了茶，一觉睡到天亮。鱼枪下午就放回棚子里了，我晚上没出过门。', reveal: ['f_bao_lie'] }
      ],
      saw: [{ kind: 'lie', say: '那件衣服是在爱丽丝房里找到的……她和维克多先生一直不和。', reveal: ['f_bao_frame'] }],
      victim: [{ kind: 'lie', say: '他是安娜的父亲。我……不太认识他。' }],
      money: [{ kind: 'lie', say: '我不知道这些。' }]
    },
    jack: {
      where: [
        { when: P => P.brk('jack', 'where'), kind: 'truth', say: '……是我让宝儿去的。我说衣服放到爱丽丝房里就没事了。可我没碰过那根烟囱，那晚我是真睡着了。', reveal: ['f_jack_conf', 'f_jack_night'] },
        { kind: 'truth', say: '昨晚我喝了茶就睡了，一觉到天亮。', reveal: ['f_jack_night'] }
      ],
      saw: [{ kind: 'evade', say: '没看见什么。' }],
      victim: [{ kind: 'evade', say: '安娜的父亲。挺严肃的老人。' }],
      money: [{ kind: 'evade', say: '那是他们家的事，我一个外人。' }]
    },
    anna: {
      where: [{ kind: 'truth', say: '我也喝了茶，可半夜一点多渴醒了，起来喝水，看见宝儿拿着鱼枪从后门出去。我还以为她发神经，半夜钓鱼。', reveal: ['f_anna_saw'] }],
      saw: [{ kind: 'truth', say: '半夜一点多，宝儿拿着鱼枪从后门出去了。', reveal: ['f_anna_saw'] }],
      victim: [{ kind: 'evade', say: '他是我父亲。一个连一分钱都舍不得给女儿的父亲。' }],
      money: [{ when: P => P.brk('anna', 'money'), kind: 'truth', say: '……我欠了一大笔赌债，他一分钱都不肯给。杰克说他有办法，我没问是什么办法。', reveal: ['f_anna_debt'] },
        { kind: 'evade', say: '他的钱，早晚是我的。' }],
      about_alice: [{ kind: 'evade', say: '那个女人？别跟我提她。' }]
    },
    alice: {
      where: [{ kind: 'truth', say: '那件运动服我穿上能当裙子。我昨晚也喝了茶，睡得死死的，什么都不知道。', reveal: ['f_alice_size'] }],
      saw: [{ kind: 'truth', say: '今早宝儿换了条裙子，攥着裙角一句话不说。她昨天不是一直穿运动服吗？' }],
      victim: [{ when: P => P.brk('alice', 'victim'), kind: 'truth', say: '我是维克多的妻子，安娜是他的女儿——也就是我的“乖女儿”。杰克原来是我的男朋友，被她抢走了。我嫁给维克多，就是要让她天天叫不出口。', reveal: ['f_alice_rel'] },
        { kind: 'evade', say: '你们觉得呢？' }],
      money: [{ kind: 'evade', say: '我是他的妻子，遗产的事轮不到外人问。' }]
    }
  },
  show: {
    bao: { c_rope: { say: '……练枪的时候勒的。' }, c_suit: { say: '那不是我的。' }, d_owner: { say: '……' }, c_tea: { say: '我、我喝了的……' } },
    jack: { c_jdiary: { say: '……', brk: ['where'] }, d_jack: { say: '……', brk: ['where'] } },
    anna: { c_debt: { say: '……', brk: ['money'] } },
    alice: { c_adiary: { say: '……', brk: ['victim'] }, c_letters: { say: '……', brk: ['victim'] } }
  },
  contra: [
    { a: 'f_bao_lie', b: 'f_anna_saw', who: 'bao', add: 2.5, by: ['anna', 'alice'], say: '你晚上没出过门？我半夜一点亲眼看见你拿着鱼枪从后门出去。' },
    { a: 'f_bao_lie', b: 'c_tea', who: 'bao', add: 2, by: ['alice', 'anna'], say: '就你那杯是满的，花盆的土还是湿的——你根本没喝。' },
    { a: 'f_bao_crack', b: 'c_chimney', who: 'bao', add: 1.5, by: ['alice', 'anna'], say: '去湖边练枪？烟囱底下的脚印和那截鱼线又是谁的？' }
  ],
  links: [
    { a: 'c_room', b: 'c_autopsy', reveal: ['d_vent'] },
    { a: 'c_room', b: 'c_chimney', reveal: ['d_vent'] },
    { a: 'c_will', b: 'c_room', reveal: ['d_lock'] },
    { a: 'c_will', b: 'c_study', reveal: ['d_lock'] },
    { a: 'c_chimney', b: 'c_gun', reveal: ['d_gun'] },
    { a: 'c_suit', b: 'c_chimney', reveal: ['d_suit'] },
    { a: 'c_suit', b: 'f_alice_size', reveal: ['d_suit'], by: ['alice', 'anna'] },
    { a: 'c_clothes', b: 'c_suit', reveal: ['d_owner'] },
    { a: 'c_teanote', b: 'c_tea', reveal: ['d_tea'] },
    { a: 'c_letters', b: 'c_adiary', reveal: ['d_family'] },
    { a: 'c_letters', b: 'f_alice_rel', reveal: ['d_family'] },
    { a: 'c_letters', b: 'c_debt', reveal: ['d_family'] },
    { a: 'c_jdiary', b: 'c_bdiary', reveal: ['d_jack'] },
    { a: 'c_jdiary', b: 'f_anna_debt', reveal: ['d_jack'] },
    { a: 'd_gun', b: 'd_owner', reveal: ['d_bao'], say: false },
    { a: 'd_tea', b: 'd_owner', reveal: ['d_bao'], say: false },
    { a: 'd_gun', b: 'c_rope', reveal: ['d_bao'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['alice', 'anna'], say: '门是从里面锁的，钥匙还插在里面——鬼进去的吗？' },
    { id: 'o2', who: ['anna', 'jack'], say: '昨晚我睡得跟死了一样，平时我可没这么能睡。' },
    { id: 'o3', who: ['jack', 'alice'], say: '那件衣服是在爱丽丝床底下找到的，大家都看见了。' },
    { id: 'p1', r: 2, when: P => P.has('c_jdiary') && !P.brk('jack', 'where'), who: ['alice', 'anna'], show: { to: 'jack', id: 'c_jdiary' } },
    { id: 'p2', r: 2, when: P => P.has('c_debt') && !P.brk('anna', 'money'), who: ['alice', 'jack'], show: { to: 'anna', id: 'c_debt' } },
    { id: 'p3', r: 2, when: P => P.has('d_owner') && P.any('d_gun', 'd_tea') && !P.has('d_bao'), who: ['alice', 'anna'], say: '茶是你端的，枪是你最准，衣服是你的——宝儿，是你堵的烟囱。', reveal: ['d_bao'] }
  ],
  rebut: [
    { cut: 'd_owner', say: '黑运动服谁都能买，凭什么说是我的？', counter: '昨天一整天穿着它扛鱼枪的人是你；今天你换了裙子，那件衣服就到了爱丽丝床底下。', counterWhen: P => P.has('c_clothes') },
    { cut: 'd_tea', say: '我喝了！我也睡着了！', counter: '就你那一杯是满的，花盆的土泛着茶香；何况半夜一点，安娜看见你拿着鱼枪出了后门。', counterWhen: P => P.any('c_tea', 'f_anna_saw') }
  ],
  frame: { say: '那件衣服是在爱丽丝房里找到的……她和维克多先生一直不和。', reveal: ['f_bao_frame'], push: { alice: 2 } },
  questions: [
    { q: '维克多是怎么死的？', opts: ['烟囱被堵住，炉子的一氧化碳闷死在锁着的书房里', '喝了有毒的茶', '尼奥斯湖涌出的毒气', '心脏病发作'], a: 0 },
    { q: '烟囱是怎么被堵上的？', opts: ['用鱼枪把衣服射进烟囱拐脖，第二天拽鱼线收回', '爬上屋顶塞的', '被风吹进去的树叶', '本来就堵着'], a: 0 },
    { q: '书房为什么从里面锁着？', opts: ['维克多刚写了把遗产全给安北的遗嘱，自己锁的门', '凶手用机关从外面锁的', '爱丽丝锁的', '门锁坏了'], a: 0 },
    { q: '爱丽丝床下那件运动服是谁的？', opts: ['韩宝儿的，被塞进去栽赃', '爱丽丝自己的', '杰克的', '安娜的'], a: 0 },
    { q: '安娜和爱丽丝是什么关系？', opts: ['爱丽丝是维克多的新妻子，安娜的继母', '安娜是妻子，爱丽丝是女儿', '亲姐妹', '没有关系'], a: 0 },
    { q: '是谁在背后指使？', opts: ['杰克——成了遗产归他和安娜，不成也是宝儿顶罪', '安娜', '水清', '没有人指使'], a: 0 }
  ],
  sides: {},
  timeline: [
    ['昨天白天', '穿黑运动服扛鱼枪去湖边', '交代宝儿今晚动手', '—', '—', '遇见安北，心神不宁'],
    ['晚饭后', '给每人端加了安眠药的安神茶，自己那杯倒进花盆', '喝茶睡下', '喝茶睡下', '喝茶睡下', '告诉安北要写新遗嘱，进书房反锁门、塞毛巾'],
    ['01:00', '拿鱼枪从后门出去，把黑运动服射进烟囱拐脖', '—', '渴醒，看见宝儿出门', '—', '写完遗嘱，伏在桌上睡着'],
    ['02:00–03:00', '—', '—', '—', '—', '一氧化碳中毒身亡'],
    ['今早', '拽鱼线收回运动服，塞到爱丽丝床下；换上连衣裙', '—', '—', '被众人从床下翻出运动服', '被发现死在书房']
  ],
  endings: {
    bao: { title: '第十三双眼睛', text: '韩宝儿攥着裙角，终于抬起头，看的却是杰克。杰克把脸转开了。\n\n“他说只要这一次，我们就能在一起。”\n\n书房的抽屉被打开了：维克多前一晚写好的遗嘱，把全部遗产留给了安北。杰克和安娜机关算尽，一分钱也拿不到。尼奥斯湖很安静，像三十多年前那一夜之前一样。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n杰克松了口气。宝儿把那截鱼线扔进了湖里，湖面上一圈一圈的涟漪，很快就平了。' },
    none: { title: '悬案', text: '你们没有给出答案。\n\n维克多的死被记作“炉子使用不当”。烟囱上那几根黑色线头，被风吹走了。' }
  },
  epilogues: [
    { role: 'jack', text: G => G.pub.includes('f_jack_conf') ? '杰克：教唆杀人。他在庭上说自己什么都没做，宝儿一次也没有看他。' : '杰克：他陪安娜回了英国，没过多久就分了手。' },
    { role: 'alice', text: G => G.pub.includes('f_alice_rel') ? '爱丽丝：她终于不用再叫谁“乖女儿”了。她把那枚戒指的事，也一起放下了。' : '爱丽丝：她穿着那身绿裙子，办完了丈夫的丧事。' }
  ],
  secrets: [
    { words: ['让宝儿', '是我让'], ok: ['c_jdiary', 'f_jack_conf', 'd_jack'] },
    { words: ['赌债', '欠条'], ok: ['c_debt', 'f_anna_debt'] }
  ]
});
