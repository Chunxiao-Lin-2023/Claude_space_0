/* ===================== round 18: 俘虏营 — captured commanders. Order them around (端茶、斟酒、捶背、捶腿…): they grumble,
   then comply, then soften. 顺从 (ob) ≥ 60 → 收为伙伴 or 留作侍从 (a servant who stays, raises soul output, and can still be ordered around).
   Tone: bossy-but-harmless household orders and bickering; no humiliation, nothing physical beyond a shoulder/leg rub. ===================== */
const CMD = [
  { k: 'tea', n: '端茶', i: '🍵', a: 'wave' }, { k: 'wine', n: '斟酒', i: '🍶', a: 'lean' }, { k: 'back', n: '捶背', i: '👐', a: 'shy' },
  { k: 'legs', n: '捶腿', i: '🦵', a: 'shy' }, { k: 'fan', n: '扇扇子', i: '🪭', a: 'sway' }, { k: 'sing', n: '唱个曲', i: '🎵', a: 'sway' }, { k: 'sweep', n: '打扫大厅', i: '🧹', a: 'stretch' }
];
/* CL[arch][cmd] = [stage0 嘴硬, stage1 别扭, stage2 软化]; each stage two lines [ex, text] */
const CL = {
  tsun: {
    tea: [[['a', '端茶？我堂堂……好好好，端就端！烫死你！'], ['a', '喏。别指望我跪着递。']], [['u', '茶。今天这壶是我自己挑的叶子，别多想。'], ['s', '……水温我试过了，刚好。']], [['h', '茶来了。你昨晚咳了两声，我加了点川贝。'], ['l', '看什么看，趁热喝。']]],
    wine: [[['a', '自己没手吗？……倒满了，呛死你。'], ['a', '一杯够了吧？我还要回去擦铠甲。']], [['u', '只倒七分满，喝多了明天又误事。'], ['s', '……我没管你，我是怕你吐在我刚扫的地上。']], [['h', '最后一杯。陪你喝的那杯，我自己倒。'], ['l', '干杯就干杯，你脸红什么。']]],
    back: [[['a', '捶背？你当我是什么人！……就三下！'], ['a', '一、二、三。好了，别哼哼。']], [['u', '肩膀这么硬，你一天到晚都在干什么。'], ['s', '……力道够不够？不够你就说，不说我怎么知道。']], [['h', '又在柜台坐了一整晚吧？别动，我帮你揉开。'], ['l', '……别回头，专心坐好。']]],
    legs: [[['a', '捶腿？！你、你给我坐好，敢乱动就捶断！'], ['a', '哼，跑了一天腿也不嫌累。']], [['u', '我捶的是小腿，别想歪了。'], ['s', '……走那么多路，鞋子也不换双好的。']], [['h', '明天我帮你去鞋匠那里挑一双。别谢我。'], ['l', '……好了，今天就到这里。你、你早点睡。']]],
    fan: [[['a', '扇扇子？……呼！呼！满意了吧！'], ['a', '风大？那是你太弱。']], [['u', '这么热还穿这么多，笨。'], ['s', '……我扇慢一点，你别睡着了。']], [['h', '睡吧。我在旁边扇着，没人敢吵你。'], ['l', '……睡着的时候倒挺老实的。']]],
    sing: [[['a', '唱曲？我是骑士不是歌女！……就一句！'], ['a', '……啦。唱完了。']], [['u', '我只会家乡的一首小调，难听别笑。'], ['s', '……你还真听完了。']], [['h', '再唱一遍？……好吧，就为你一个人。'], ['l', '下次你也得唱给我听，公平。']]],
    sweep: [[['a', '打扫？我在家都是别人给我打扫！'], ['a', '……扫完了。哼，比你那些纸人扫得干净。']], [['u', '这角落多久没人扫了？真是的。'], ['s', '你别站那，我要扫你脚下了。']], [['h', '大厅我扫好了，你的书桌我也顺手理了一下。'], ['l', '……别夸了，我会骄傲的。']]]
  },
  cool: {
    tea: [[['n', '茶。'], ['a', '……没下毒。要下我会直说。']], [['n', '今天的茶浓一点。你看起来没睡。'], ['u', '喝完再说话。']], [['h', '茶。还有一块饼，我烤的。'], ['l', '……吃吧。没别人有。']]],
    wine: [[['n', '倒了。'], ['a', '酒量不行就别逞强。']], [['n', '草原的酒更烈。这个，凑合。'], ['u', '……我陪你喝一杯。只一杯。']], [['h', '你醉了会笑。我想看。'], ['l', '再倒一点。今晚不急着回去。']]],
    back: [[['a', '……转过去。'], ['n', '力气大，忍着。']], [['n', '肩胛这里有结。别躲。'], ['u', '……疼就说。我不笑你。']], [['h', '松多了。我手艺不错吧。'], ['l', '……别谢。下次早点叫我。']]],
    legs: [[['a', '捶腿。……行。'], ['n', '别抖。']], [['n', '你走路右腿吃力。旧伤？'], ['u', '……我给你配一副护膝。']], [['h', '护膝做好了。穿上。'], ['l', '……不合脚就说。我再改。']]],
    fan: [[['n', '……呼。'], ['a', '够了没有。']], [['n', '这屋子不透风。我把窗开了。'], ['u', '……扇子在这，我继续。']], [['h', '你睡你的。我守着。'], ['l', '……以前守的是营地。现在守你。']]],
    sing: [[['a', '不唱。'], ['n', '……狼嚎算不算？嗷——'], ]],
    sweep: [[['n', '扫了。'], ['a', '你们城里的灰比草原的沙子还多。']], [['n', '武器架我也擦了。刀放错位置了。'], ['u', '……我按顺手的摆的。你试试。']], [['h', '你的城，我熟了。'], ['l', '哪块砖松了，我闭眼都知道。']]]
  },
  play: {
    tea: [[['w', '茶来咯～收你一个金币！'], ['a', '不给？那我在茶里加盐！']], [['h', '这是沙海的玫瑰茶，独门配方哦。'], ['w', '好喝吧？好喝就夸我。大声点。']], [['h', '我偷偷去集市买了你爱吃的点心。茶配点心！'], ['l', '钱是从你账上扣的，嘿嘿。']]],
    wine: [[['w', '倒酒可以，你先陪我划拳！'], ['a', '又输？你是不是故意的！']], [['h', '来来来，满上！今天不醉不归！'], ['w', '你喝一杯，我喝一杯，你再喝一杯……']], [['h', '其实我酒量很差的，每次都是装的。'], ['l', '……这个秘密只告诉你一个人。']]],
    back: [[['w', '捶背？加钱！'], ['a', '好吧好吧，咚咚咚——舒服吧？']], [['h', '你这背硬得跟骆驼峰一样！'], ['w', '我给你按个沙海独门的，保准你哇哇叫。']], [['h', '舒服吗舒服吗？舒服就笑一个。'], ['l', '……你笑起来真好看，平时多笑笑嘛。']]],
    legs: [[['w', '捶腿？那你得先给我讲个笑话！'], ['a', '一点都不好笑！……好吧捶就捶。']], [['h', '腿长就是麻烦，捶半天都捶不完～'], ['w', '我边捶边给你讲沙盗的故事好不好？']], [['h', '你走那么多路，下次带我一起去嘛。'], ['l', '我给你牵骆驼，不收钱。']]],
    fan: [[['w', '扇扇子？我扇一下你给一个铜板！'], ['a', '扇了二十下了！欠我二十！']], [['h', '沙海里我都是这么给骆驼扇的。'], ['w', '开玩笑的啦，你比骆驼可爱一点点。']], [['h', '你睡着了吗？……我偷偷看一会儿。'], ['l', '嘘，别醒。']]],
    sing: [[['w', '要听沙盗的歌？可都是骂官府的哦！'], ['h', '劫了财主一百两～分给穷人九十九～']], [['h', '这首是我娘教的，平时不唱给别人听。'], ['w', '……你要是敢说跑调，我就再唱一遍。']], [['h', '我新编了一首，叫《魔王城的总管是个傻瓜》。'], ['l', '……最后一句是，但我挺喜欢他的。']]],
    sweep: [[['a', '打扫？我是来当寨主的，不是当丫鬟的！'], ['w', '扫完了！顺手捡到三个铜板，归我。']], [['h', '你们城里好东西真多，扫地都像寻宝。'], ['w', '放心，我只捡，不偷。']], [['h', '你的大厅我承包了！以后谁弄脏我揍谁。'], ['l', '……反正我也不想走了。']]]
  },
  sultry: {
    tea: [[['w', '让我给你端茶？好呀。……可要我喂吗？'], ['a', '开个玩笑。你这么紧张做什么。']], [['h', '茶温刚好。我连你喜欢几分烫都记住了。'], ['w', '你说，这算不算我输了？']], [['l', '茶。今晚我不想走，陪你喝到天亮好不好？'], ['h', '就喝茶。你别想多。']]],
    wine: [[['w', '斟酒？总管好会使唤人呢。'], ['a', '下回让你给我斟，扯平。']], [['h', '这杯我替你温过了。你的手太凉。'], ['w', '再来一杯？还是……再来一杯。']], [['l', '你喝酒的样子，我能看一整夜。'], ['h', '最后一杯，我们交换着喝。']]],
    back: [[['w', '捶背？可以，但我收费很贵哦。'], ['a', '……你肩膀怎么这么硬，平时都扛什么了。']], [['h', '放松。你越绷着，我越要捶。'], ['w', '嗯——舒服就说出来，我又不笑你。']], [['l', '以后累了，不用命令我。叫一声我就来。'], ['h', '……你说我这算不算被你驯服了？']]],
    legs: [[['w', '捶腿呀……总管，你确定要我来？'], ['a', '坐好，别乱动，我手可重了。']], [['h', '跑了一天吧。我轻一点。'], ['w', '你脸红什么？我只是捶腿而已。']], [['l', '有我在，你的腿不会累的。'], ['h', '……好了，今天就到这里。剩下的明天。']]],
    fan: [[['w', '扇风？我扇的风可是带香的。'], ['a', '不许打喷嚏，很失礼。']], [['h', '你闭眼的时候，睫毛挺长的。'], ['w', '……我继续扇，你继续睡。']], [['l', '睡吧。我就在这里，哪也不去。'], ['h', '醒了第一眼要看见我哦。']]],
    sing: [[['w', '我唱曲可是要包场的。'], ['h', '……就唱一段。听完不许走。']], [['h', '这首是我当年在宴会上唱的，满座的人都忘了喝酒。'], ['w', '你也忘了？很好。']], [['l', '这一首，以后只唱给你一个人听。'], ['h', '……别说出去，我会害羞的。']]],
    sweep: [[['a', '扫地？我这辈子都没拿过扫帚。'], ['w', '……扫干净了。你满意的话，夸我。']], [['h', '你的屋子有我一半功劳了。'], ['w', '是不是该给我一把钥匙？']], [['l', '花厅我摆了一瓶花。你喜欢吗？'], ['h', '以后每天换一束。只为你。']]]
  },
  gentle: {
    tea: [[['s', '……茶，请用。我、我不是自愿的。'], ['n', '但茶是好茶，别浪费。']], [['h', '加了一点甘草，喝着不苦。'], ['n', '你最近太累了，脸色不好。']], [['h', '每天这个时候给你泡一壶，好不好？'], ['l', '就当是……我想这么做。']]],
    wine: [[['s', '酒？你少喝一点……我是说，喝多了伤身。'], ['n', '……我只倒半杯。']], [['h', '配一点咸菜，空腹喝酒不好。'], ['n', '你看，我又在当大夫了。']], [['h', '你喝，我陪着。醉了我扶你回去。'], ['l', '……我扶得动的。']]],
    back: [[['s', '捶、捶背？……好吧，转过去。'], ['n', '这里有点硬。是久坐。']], [['h', '我给你按几个穴位，会有点酸。'], ['n', '酸就对了，说明有用。']], [['h', '舒服些了吗？你总是不说累。'], ['l', '以后累了就告诉我，好吗？']]],
    legs: [[['s', '……腿伸过来。我是医官，不是丫鬟。'], ['n', '浮肿了。你站太久了。']], [['h', '我配了一副泡脚的药，晚上用。'], ['n', '药渣别倒花盆里，会烧根。']], [['h', '好多了。这些天你都乖乖泡了吧？'], ['l', '……嗯，我看得出来。']]],
    fan: [[['s', '扇扇子……这样可以吗？'], ['n', '你出了好多汗。']], [['h', '慢慢扇，凉得快，也不会着凉。'], ['n', '……这是我照顾伤员时学的。']], [['h', '睡一会儿吧。我在这儿。'], ['l', '……你睡着的时候，眉头还是皱着的。']]],
    sing: [[['s', '我、我不太会唱歌……'], ['n', '……只会军营里的摇篮曲。']], [['h', '伤员们睡不着的时候，我就唱这首。'], ['n', '……你也睡不着吗？']], [['h', '这首是我小时候娘唱的。'], ['l', '我以为我忘了。在你这里，又想起来了。']]],
    sweep: [[['s', '扫地我会的……医帐里每天都要扫。'], ['n', '……这里比医帐大多了。']], [['h', '角落里我洒了一点艾草水，防虫。'], ['n', '闻着有点苦，但很干净。']], [['h', '你的城，现在有点像家了。'], ['l', '……是你的家。也有一点点，是我的。']]]
  }
};
CL.cool.sing = [[['a', '不唱。'], ['n', '……狼嚎算不算？嗷——']], [['n', '草原上的歌，只有一句。'], ['u', '……唱的是，风停了，人就回来了。']], [['h', '再唱一次那首。'], ['l', '……风停了。我回来了。']]];
const CREFUSE = { tsun: ['不干！今天心情不好！', '你再命令我一次试试？'], cool: ['……不。', '今天不行。'], play: ['不干不干！除非你先陪我玩！', '罢工！我要罢工！'],
  sultry: ['今天不想。你哄哄我，或许就想了。', '总管，你这样命令人，会没朋友的。'], gentle: ['……对不起，我今天真的做不动了。', '让我歇一会儿，好吗？'] };
const CPRAISE = { tsun: [['a', '谁、谁要你夸！'], ['s', '……再说一遍。'], ['l', '哼……我也觉得自己做得不错。']], cool: [['n', '嗯。'], ['u', '……还行。'], ['l', '你夸人的时候，眼睛很亮。']],
  play: [['w', '再夸！再夸一句我请你吃糖！'], ['h', '嘿嘿嘿，我就知道！'], ['l', '……被你夸，比劫到金子还高兴。']], sultry: [['w', '嘴真甜。抹了蜜？'], ['h', '再夸一句，我就原谅你把我抓来。'], ['l', '你的夸奖，我收下了。要还的。']],
  gentle: [['s', '没、没什么的……'], ['h', '谢谢你。好久没人这样说了。'], ['l', '……能帮上你，真好。']] };
const CSCOLD = { tsun: [['a', '你凶什么凶！'], ['a', '……知道了啦。'], ['s', '我下次会做好的……别生气了。']], cool: [['a', '……'], ['n', '记住了。'], ['u', '……别皱眉。我改。']],
  play: [['a', '哇，好凶！我要哭了！'], ['u', '……好啦好啦，我认真点。'], ['s', '对不起嘛。你笑一个我就好好干。']], sultry: [['a', '凶我？胆子不小。'], ['u', '……行，你说了算。'], ['s', '被你这样说，我还挺难过的。']],
  gentle: [['s', '对、对不起……'], ['n', '我会注意的。'], ['s', '……是我不好。你别累着。']] };
/* the capture scene and the join scene for each commander */
const CAP_IN = {
  langya: { bg: 'dungeon', l: [['', '', '狼骑营的帅帐倒了。狼牙被押进魔王城的时候，一句话也没说。'], ['langya', 'a', '要杀就杀。'], ['you', '', '杀你做什么？城里缺人手。明天开始，端茶倒水。'], ['langya', 'u', '……端茶？'], ['you', '', '还有扫地。'], ['langya', 'a', '……你比死还狠。']] },
  qiongyu: { bg: 'dungeon', l: [['', '', '鹰崖的女王被罩在一张大网里，羽毛还竖着。'], ['qiongyu', 'a', '放开我！我是天空的主人！'], ['you', '', '那三箱当品呢？'], ['qiongyu', 'u', '……藏在巢里了。亮晶晶的，我舍不得。'], ['you', '', '那就留下来干活还债吧。'], ['qiongyu', 'a', '哼！等我翅膀一好，就飞走！'], ['qiongyu', 's', '……你们城里，有亮晶晶的东西吗？']] },
  shayue: { bg: 'dungeon', l: [['', '', '沙盗寨的寨主被绳子缠住了手腕，却笑得比谁都大声。'], ['shayue', 'w', '哈哈哈！好身手！我沙月栽了！'], ['you', '', '你劫的那些商队——'], ['shayue', 'h', '都是奸商！钱我分了一半给沙海边的穷村子，不信你去问。'], ['you', '', '那你就来我这儿干活抵债。'], ['shayue', 'w', '干活？行啊！包饭吗？']] },
  yinzhu: { bg: 'dungeon', l: [['', '', '蛛丝洞的女主人坐在地牢的角落里，慢条斯理地整理着自己的蛛足。'], ['yinzhu', 'w', '你们魔王城的地牢，网结得太粗了。'], ['you', '', '你不害怕？'], ['yinzhu', 'h', '怕什么。三百年没人来洞里陪我喝茶了。'], ['yinzhu', 'w', '总管大人，你要使唤我做什么？先说好，我手艺很好的。']] },
  mingxian: { bg: 'dungeon', l: [['', '', '明弦的弓被收走了。她盯着那把弓，像盯着被抢走的孩子。'], ['mingxian', 'a', '把弓还我。'], ['you', '', '你先留下来。'], ['mingxian', 'n', '……留下来做什么。'], ['you', '', '端茶，倒水，扫地，捶背。'], ['mingxian', 'a', '……'], ['mingxian', 'u', '弓挂在我看得见的地方。我就干。']] },
  heyu: { bg: 'dungeon', l: [['', '', '前线医帐被拿下的时候，鹤语正蹲着给一个受伤的魔物包扎。'], ['heyu', 's', '等一下……这个结还没打完。'], ['you', '', '你是俘虏了，你知道吗？'], ['heyu', 'n', '知道。但伤口不知道。'], ['heyu', 'h', '……好了。现在你可以带我走了。'], ['you', '', '城里的魔物也经常受伤。你留下来吧。'], ['heyu', 's', '……我是被你抓来的。这件事，你得记清楚。']] },
  lingshuang: { bg: 'dungeon', l: [['', '', '圣堂骑士团长被卸了铠甲，只穿着一身白色的衬袍，背却挺得笔直。'], ['lingshuang', 'a', '魔物！我宁死也不会向你低头！'], ['you', '', '没让你低头。让你端茶。'], ['lingshuang', 'u', '……端、端茶？'], ['you', '', '还有捶背。'], ['lingshuang', 'a', '你——！骑士的尊严不容践踏！'], ['lingshuang', 's', '……茶要几分烫？']] },
  zhuyan: { bg: 'dungeon', l: [['', '', '城主府的花厅里，朱颜坐在主位上，好像被俘的是你。'], ['zhuyan', 'w', '总管大人，你打下了我的城，打算怎么处置我？'], ['you', '', '你留在魔王城。白鹭城的账，你接着管。'], ['zhuyan', 'u', '……不杀我？不关我？'], ['you', '', '要管账，也要端茶。'], ['zhuyan', 'h', '呵。有意思的男人。好，妾身就陪你玩玩。']] }
};
const CAP_JOIN = {
  tsun: [['a', '……你别得意。我不是被你收服了。'], ['s', '是我自己愿意留下的。听清楚了，是我自己。'], ['h', '以后打仗，我站你前面。']],
  cool: [['n', '我留下。'], ['u', '……不是因为输了。是因为你这里，饭好吃。'], ['l', '还有你。']],
  play: [['h', '好吧好吧，我入伙了！'], ['w', '但有一个条件，每个月给我放一天假，我要回沙海看骆驼。'], ['l', '……你要是想，可以一起去。']],
  sultry: [['w', '总管大人终于开口留我了？'], ['h', '我等这句话等了好久呢。'], ['l', '从今天起，你的城，也有我一份了。']],
  gentle: [['s', '我……我也想留下来。'], ['h', '城里的伤员，以后都交给我吧。'], ['l', '还有你。你也是我的病人。']]
};
const CAP_MAID = {
  tsun: [['a', '侍从就侍从！反正端茶倒水我已经很熟练了！'], ['s', '……但只给你一个人端。']], cool: [['n', '侍从。行。'], ['u', '……我守着你的城。']],
  play: [['w', '侍从也不错，包吃包住还能偷懒！'], ['h', '开玩笑的，我会好好干的。']], sultry: [['w', '侍从呀……那以后，你的起居都归我管了。'], ['l', '你可不许嫌我管得多。']],
  gentle: [['h', '那我就留在你身边照顾你吧。'], ['l', '……这样也很好。']]
};
/* ---------- state + numbers ---------- */
const CAP_EN = 3, CAP_EN_S = 6 * 60;
function capEn(c) { const n = Math.floor((now() - c.et) / (CAP_EN_S * 1000)); if (n > 0) { c.en = Math.min(CAP_EN, c.en + n); c.et = c.en >= CAP_EN ? now() : c.et + n * CAP_EN_S * 1000; } return c.en; }
const capStage = c => c.ob >= 70 ? 2 : c.ob >= 35 ? 1 : 0;
const capArch = id => (CL[ARCH[id]] ? ARCH[id] : 'gentle');
const maidBonus = () => (S.cap || []).filter(c => c.maid).reduce((a, c) => a + 0.03 + 0.03 * c.ob / 100, 0);
function captivesHtml() {
  cqInit(); const L = S.cap; if (!L.length && !Object.keys(S.lost).length) return '';
  let h = '';
  if (L.length) h += '<div class="sec">⛓ 俘虏营 · 侍从</div><div class="opts">' + L.map(c => { const en = capEn(c);
    return '<div class="li" data-cp="' + c.id + '"><img src="' + face(c.id, capStage(c) ? 'n' : 'a') + '"><div class="grow"><b>' + HEROES[c.id].n + '</b> <span class="small ' + (c.maid ? 'gold' : 'dim') + '">' + (c.maid ? '侍从' : '俘虏') + ' · ' + HEROES[c.id].t + '</span>' +
      '<div class="small">顺从 ' + c.ob + ' · 心情 ' + c.md + ' · 体力 ' + '●'.repeat(en) + '○'.repeat(CAP_EN - en) + '</div></div><button class="btn ' + (en ? 'pri' : '') + '">使唤</button></div>'; }).join('') + '</div>';
  const lost = Object.keys(S.lost);
  if (lost.length) h += '<div class="sec">被俘的伙伴</div><div class="opts">' + lost.map(id => '<div class="li"><img src="' + face(id, 's') + '"><div class="grow"><b>' + HEROES[id].n + '</b><div class="small redc">关在「' + SITE[S.lost[id].site].n + '」· 去出征页营救</div></div></div>').join('') + '</div>';
  return h;
}
function bindCaptives() { $$('[data-cp]').forEach(b => b.onclick = () => capSheet(b.dataset.cp)); }
let CPS = null;
function capBody(c) {
  const en = capEn(c), st = capStage(c);
  return '<div class="capbars"><span>顺从</span><div class="bar"><i style="width:' + c.ob + '%"></i></div><b>' + c.ob + '</b><span>心情</span><div class="bar md"><i style="width:' + c.md + '%"></i></div><b>' + c.md + '</b></div>' +
    '<div class="small dim" style="text-align:center">体力 ' + '●'.repeat(en) + '○'.repeat(CAP_EN - en) + (en < CAP_EN ? ' · ' + fmtDur((c.et + CAP_EN_S * 1000 - now()) / 1000) + '后恢复 1 点' : '') + ' · ' + ['嘴硬', '别扭', '软化'][st] + '</div>' +
    '<div class="capcmd">' + CMD.map(m => '<button class="btn ' + (en ? '' : 'no') + '" data-cmd="' + m.k + '">' + m.i + '<small>' + m.n + '</small></button>').join('') +
    '<button class="btn ok ' + (en ? '' : 'no') + '" data-cmd="praise">😊<small>夸她</small></button><button class="btn red ' + (en ? '' : 'no') + '" data-cmd="scold">😤<small>训她</small></button></div>' +
    (c.ob >= 60 ? '<div class="opts">' + (c.maid ? '' : '<button class="btn w" id="cpMaid">🧹 留作侍从<small>留在城里伺候你，魂火产出 +' + Math.round((0.03 + 0.03 * c.ob / 100) * 100) + '%，照样能使唤</small></button>') + '<button class="btn pri w" id="cpJoin">💃 收为伙伴<small>' + (c.md >= 40 ? '她会加入出战和聊天' : '心情 40 以上她才肯') + '</small></button></div>' : '<p class="small dim" style="text-align:center">顺从到 60 以后，可以收她为伙伴，或者留作侍从。心情太低她会撂挑子。</p>');
}
function capBind(id) {
  $$('[data-cmd]').forEach(b => b.onclick = () => capDo(id, b.dataset.cmd));
  if ($('#cpMaid')) $('#cpMaid').onclick = () => capMaid(id);
  if ($('#cpJoin')) $('#cpJoin').onclick = () => capJoin(id);
}
function capSheet(id) {
  const c = S.cap.find(x => x.id === id); if (!c) return; const st = capStage(c), Hh = HEROES[id];
  if (CPS) { CPS.destroy && CPS.destroy(); CPS = null; }
  sheet(H(Hh.n + ' <span class="small dim">' + (c.maid ? '侍从' : '俘虏') + ' · ' + Hh.t + '</span>', '⛓') +
    '<div class="capst"><div class="y3box" id="cpStage"></div><div class="capsay" id="cpSay"><b>' + Hh.n + '</b>' + ['（瞪着你）……又要干什么？', '（别过脸）……有事就说。', '（抬头看你）你来啦。'][st] + '</div></div><div id="cpBody">' + capBody(c) + '</div>',
    () => { if (CPS) { CPS.destroy && CPS.destroy(); CPS = null; } render(); });
  const box = $('#cpStage');
  CPS = Y3.has(id) ? Y3.mount(box, id, { face: 'front', fidget: 1 }) : null;
  if (!CPS) box.innerHTML = '<img class="y3s breathe" src="' + heroFull(id) + '">';
  else CPS.ready.then(() => CPS.actor.setEx(st ? 'n' : 'a')).catch(() => { });
  capBind(id);
}
function capLine(id, ex, t) {
  const s = $('#cpSay'); if (s) { s.innerHTML = '<b>' + HEROES[id].n + '</b>' + t; s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); }
  if (CPS && CPS.actor) CPS.actor.setEx(ex || 'n');
}
let CAPBUSY = 0;
async function capDo(id, k) {
  const c = S.cap.find(x => x.id === id); if (!c || CAPBUSY) return; const a = capArch(id), st = capStage(c);
  if (capEn(c) <= 0) return toast('她累了，' + fmtDur((c.et + CAP_EN_S * 1000 - now()) / 1000) + '后再使唤');
  if (c.en === CAP_EN) c.et = now(); c.en--; CAPBUSY = 1;
  let line, anim;
  if (k === 'praise') { line = CPRAISE[a][st]; c.md = Math.min(100, c.md + 14); c.ob = Math.min(100, c.ob + 2); anim = st ? 'heart' : 'shy'; sfx('heart'); }
  else if (k === 'scold') { line = CSCOLD[a][st]; c.ob = Math.min(100, c.ob + 10); c.md = Math.max(0, c.md - 16); anim = 'shy'; sfx('grumble'); }
  else if (c.md < 15 && Math.random() < 0.5) { line = ['a', pick(CREFUSE[a])]; c.ob = Math.min(100, c.ob + 1); anim = null; sfx('grumble'); }
  else { const M = CMD.find(m => m.k === k), L = CL[a][k][st]; c.ob = Math.min(100, c.ob + ri(5, 8) + (c.md >= 60 ? 2 : 0)); c.md = Math.max(0, Math.min(100, c.md + (st === 2 ? 3 : -ri(2, 6))));
    anim = M.a; line = L[0]; capLine(id, line[0], line[1]); if (CPS && anim) CPS.play(anim); sfx('tap'); save(); await sleep(1700); line = L[1]; anim = st === 2 ? 'heart' : null; if (st === 2) sfx('heart'); }
  if (c.maid && k !== 'scold') addRes('soul', Math.round(prodRate().soul * 30));
  save(); capLine(id, line[0], line[1]); if (CPS && anim) CPS.play(anim);
  const bd = $('#cpBody'); if (bd) { bd.innerHTML = capBody(c); capBind(id); }
  if (c.ob >= 60 && !c.told) { c.told = 1; save(); setTimeout(() => toast('💡 ' + HEROES[id].n + ' 的顺从到 60 了：可以收她为伙伴，或者留作侍从'), 600); }
  CAPBUSY = 0;
}
async function capMaid(id) {
  const c = S.cap.find(x => x.id === id); if (!c) return; c.maid = 1; save(); closeSheet();
  vnOpen(); vnBg('hall'); for (const [ex, t] of CAP_MAID[capArch(id)]) await vnShow(id, ex, t); vnClose();
  toast('🧹 ' + HEROES[id].n + ' 成了你的侍从：魂火产出 +' + Math.round((0.03 + 0.03 * c.ob / 100) * 100) + '%'); render();
}
async function capJoin(id) {
  const c = S.cap.find(x => x.id === id); if (!c) return;
  if (c.md < 40) { capLine(id, 'a', pick(['……现在？你先让我高兴一点再说。', '心情不好。改天。', '你就这样开口？连句好听的都没有？'])); return; }
  closeSheet(); vnOpen(); vnBg('hall'); for (const [ex, t] of CAP_JOIN[capArch(id)]) await vnShow(id, ex, t); vnClose();
  S.cap = S.cap.filter(x => x.id !== id); recruit(id); S.heroes[id].bond = Math.min(10, Math.floor(c.md / 25)); save(); render();
}
