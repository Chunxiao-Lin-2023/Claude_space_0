/* 《人吃人》第二批数据：自我介绍三选一、玩家“指出关联”、最终陈述 */
Object.assign(SCRIPTS.renchiren, {
  /* 自我介绍：low 低调 / strong 强势（AI 会多一分戒心）/ mislead 把话头往别人身上引（非凶手只能说实话式的暗示） */
  intros: {
    wang: [
      { style: 'low', label: '低调', say: '我就是个种地的村长，各位领导问啥我答啥，绝不隐瞒。' },
      { style: 'strong', label: '强势', say: '这是我们村，出了事我这个村长要负责。我把话放这儿：谁敢在我们村杀人，我第一个不放过他！' },
      { style: 'mislead', label: '带点误导', say: '赵老板是好人。可村里这几个月来的外人，一个身上带着枪，一个天天发呆……我不多说，大家心里有数。', push: { li: 1 } }
    ],
    zhang: [
      { style: 'low', label: '低调', say: '……张。村里的。' },
      { style: 'strong', label: '强势', say: '（他猛地抬起头，挨个盯着每个人看了一圈。）……不是我。' },
      { style: 'mislead', label: '带点误导', say: '……村长家。晚上。灯亮得很晚。', push: { wang: 0.5 } }
    ],
    li: [
      { style: 'low', label: '低调', say: '李，南城来的，在村里办点事。具体的不方便说。' },
      { style: 'strong', label: '强势', say: '我是警察。从现在起，所有人都别想离开这个村子。谁说谎，我都会查出来。' },
      { style: 'mislead', label: '带点误导', say: '我在村里住了三个月，只说一句：这个村子里，手上沾过血的不止一个。', push: { zhang: 0.5 } }
    ],
    hu: [
      { style: 'low', label: '低调', say: '我姓胡，市里扶贫调研组的。我……我就是来做调研的。' },
      { style: 'strong', label: '强势', say: '我研究贫困问题很多年了，可以负责任地说：赵慈善不是什么慈善家。他死了，没几个人会难过。' },
      { style: 'mislead', label: '带点误导', say: '我和村民说话都靠王村长翻译。只想提醒大家一句：在这个村子里，你听到的话，未必是别人真正说的话。', push: { wang: 0.5 } }
    ],
    det: [
      { style: 'low', label: '温和', say: '我是南城刑警队的探员。大家别紧张，我只是想把那一晚弄清楚。' },
      { style: 'strong', label: '威严', say: '这个案子由我接手。从现在起，谁都不许离开村子——谁撒谎，我一定把他揪出来。' },
      { style: 'mislead', label: '试探', say: '我来之前已经听说了一些事。你们当中有人，知道的比他说的多得多。' }
    ]
  },
  /* 玩家自己把两条线索/证词放在一起：对了就得出推论（或逼出实话） */
  links: [
    { a: 'c_cup', b: 'c_room', reveal: ['d_water'] },
    { a: 'c_cup', b: 'f_wang_mineral', reveal: ['d_water'] },
    { a: 'd_water', b: 'f_li_shot', reveal: ['d_noshot'] },
    { a: 'c_cellar', b: 'f_zh_cellar', reveal: ['d_club'] },
    { a: 'd_club', b: 'f_hu_925', reveal: ['d_time'] },
    { a: 'f_zh_cellar', b: 'f_hu_925', reveal: ['d_time'] },
    { a: 'c_candle', b: 'f_zh_cellar', reveal: ['d_dark'] },
    { a: 'c_cellar', b: 'd_time', reveal: ['d_cellar'] },
    { a: 'f_wang_cellar', b: 'd_time', reveal: ['d_cellar'] },
    { a: 'f_hu_threat', b: 'd_cellar', reveal: ['d_nohu'] },
    { a: 'f_hu_threat', b: 'd_water', reveal: ['d_nohu'] },
    { a: 'c_zh_father', b: 'f_li_case', reveal: ['d_zk'] },
    { a: 'c_li_records', b: 'f_li_case', reveal: ['d_zk'] },
    { a: 'c_zh_knife', b: 'd_zk', reveal: ['d_zk'] },
    { a: 'c_body', b: 'd_zk', reveal: ['d_notzk'] },
    { a: 'c_body', b: 'f_li_case', reveal: ['d_notzk'] },
    { a: 'c_zh_loan', b: 'f_li_night', reveal: ['d_gamble'] },
    { a: 'c_zh_loan', b: 'f_zh_dad', reveal: ['d_gamble'] },
    { a: 'f_zh_work', b: 'f_li_night', reveal: ['d_gamble'] },
    { a: 'c_wang_form', b: 'f_hu_theory', reveal: ['d_poor'] },
    { a: 'c_msg', b: 'd_gamble', reveal: ['d_word'] },
    { a: 'd_word', b: 'f_wang_lie', reveal: ['d_motive'] },
    { a: 'c_body', b: 'c_cellar', reveal: ['d_hid'] },
    { a: 'c_body', b: 'f_zh_cellar', reveal: ['d_hid'] },
    { a: 'c_bullets', b: 'c_li_gun', reveal: ['d_gun'], brk: { li: ['where'] } },
    { a: 'c_bullets', b: 'f_li_shot', reveal: ['d_gun'] },
    { a: 'c_hu_knife', b: 'f_hu_940', brk: { hu: ['where'] } },
    { a: 'c_hu_knife', b: 'f_hu_925', brk: { hu: ['where'] } },
    { a: 'c_hu_rec', b: 'c_hu_sons', brk: { hu: ['zhao'] } },
    { a: 'f_hu_threat', b: 'f_hu_940', brk: { hu: ['where'] } },
    { a: 'c_cellar', b: 'f_hu_940', brk: { zhang: ['where'] } },
    { a: 'd_hid', b: 'f_wang_seezh', brk: { zhang: ['where'] } }
  ],
  /* 最终陈述：真人嫌疑人投票前的最后一句话 */
  finals: {
    wang: [
      { kind: 'lie', say: '我在这个村子活了五十年，从没害过一个人。你们要是冤枉我，全村人都不会答应。' },
      { kind: 'lie', say: '那晚一身土回来的是张家小子，地洞他也下去过。你们好好想想，到底是谁。', push: { zhang: 1 } },
      { kind: 'evade', say: '我没什么好说的。' }
    ],
    zhang: [
      { kind: 'truth', say: '……不是我杀的。我下去了，挨了一棍，醒来他已经死了。', push: { zhang: -1 } },
      { kind: 'evade', say: '……' }
    ],
    li: [
      { kind: 'truth', say: '我开了枪，我认。但他是被毒死的——我递过去的水，他不可能喝。', push: { li: -1 } },
      { kind: 'truth', say: '王村长从头到尾都在演。一个穷成这样的村子，村长的手上却没有一点老茧。', push: { wang: 1 } },
      { kind: 'evade', say: '证据都摆在这儿了，你们自己判断。' }
    ],
    hu: [
      { kind: 'truth', say: '我去过两次，也带过刀，可我连他的面都没见着。我有不得不去的理由，但人不是我杀的。', push: { hu: -1 } },
      { kind: 'truth', say: '赵慈善第二天一早就要下山了。谁最怕他活着下山，谁就是凶手。', push: { wang: 1 } },
      { kind: 'evade', say: '我说完了。' }
    ]
  },
  /* 快捷语（联机两人之间） */
  quick: ['我怀疑你。', '你刚才说的和证词对不上。', '我同意。', '先别急着下结论。', '你手上还有没公开的线索吧？', '我觉得是王村长。', '我觉得是张村民。', '我觉得是李警察。', '我觉得是胡调研。']
});

/* Claude 扮演 AI 玩家时用：说话风格，以及“没公开之前谁都不许说出口”的词 */
Object.assign(SCRIPTS.renchiren, {
  /* 平面图下的说明、平面图上画了但第一轮不能查的东西（[x0, y0, x1, y1, 线索 id 或 null, 提示]）、AI 追问真人的话题顺序 */
  planCaption: '赵慈善借住的屋子 · 5 月 15 日清晨',
  planAreas: [[0.66, 0.18, 0.9, 0.54, null, '床板好像能整块掀开……第二轮搜证时可以深入调查。'], [0.6, 0.58, 0.86, 0.72, 'c_room'],
    [0.58, 0.46, 0.66, 0.58, null, '卧室门的门闩断了，门板上有个鞋印——是被人一脚踹开的。'], [0.92, 0.22, 1, 0.5, null, '窗户大开，窗台上的土被蹭掉一块，像是有人从这儿翻出去过。'], [0.08, 0.86, 0.32, 1, null, '大门没上闩。']],
  pressTopics: ['where', 'zhao', 'saw', 'village'],
  dodge: { wang: ['哎呀领导，这个我可说不好……', '这事儿我真不清楚，您问问别人？'], zhang: ['……不知道。', '……不晓得。'], li: ['无可奉告。', '这个问题，问别人。'], hu: ['这个……我不太清楚。', '这我回答不了，抱歉。'] },
  topicScope: { where: '他本人那晚的行踪：几点去了哪、做了什么、有没有不在场证明', saw: '他那晚看到或听到的人和事、注意到的可疑动静', zhao: '他和死者赵慈善的关系、对赵慈善的看法', village: '这个村子本身哪里反常：穷、风气、村民晚上的去向、村长家的聚会', cellar: '赵家床底下的地洞/地下室' },
  topicWords: { cellar: /地洞|地下室|地窖|床板|床底|床下/, saw: /看到|看见|听到|听见|注意到|发现|可疑/, where: /在哪|去哪|去了哪|干什么|干嘛|做什么|做了什么|行踪|几点|那晚|那天晚上|当晚|昨晚|昨天晚上|不在场/, zhao: /赵|死者|慈善|被害/, village: /村里|村子|这个村|穷|赌|乡亲/ },
  voice: {
    wang: '圆滑热情，满口“领导”“同志”，爱打官腔，带点乡音；总以“我给大家翻译”自居，讲到村里的事就一口咬定“乡亲们都听我的”；心里有鬼时会急着把话题往别人身上引。',
    zhang: '极少说话，一次只蹦几个词，方言很重，像山里的野兽一样警惕；从不长篇大论，一句话不超过二十个字。',
    li: '冷峻、话少、像审讯一样直接；提到女友时压着情绪。心里压着一股杀气，被问到那晚的行踪时会沉默很久。',
    hu: '知识分子，说话讲道理、有条理，偶尔搬出“研究”“定理”（不是每句都用）；紧张时语速快、会结巴。心里压着一件天大的急事，常走神，但不说是什么事。',
    det: '南城刑警队的探员，冷静、直接。'
  },
  /* 词出现在 AI 的台词里时，ok 里至少要有一条已经公开（或原句本来就有这个词），否则这句作废、改用脚本台词 */
  secrets: [
    { words: ['赌徒'], ok: ['d_word'] },
    { words: ['赌局', '赌场', '赌桌', '坐庄', '开赌', '赌博', '赌钱', '牌局'], ok: ['d_gamble'] },
    { words: ['地洞', '地下室', '床底', '床板', '地窖'], ok: ['c_cellar', 'f_zh_cellar', 'f_wang_cellar', 'd_hid'] },
    { words: ['老宅', '祖上', '蜡油'], ok: ['c_cellar', 'f_wang_cellar'] },
    { words: ['绑', '儿子', '两个孩子', '视频'], ok: ['c_hu_sons', 'f_hu_threat'] },
    { words: ['加班', '工资', '压榨'], ok: ['c_hu_rec', 'f_hu_threat'] },
    { words: ['打牌', '押注', '押钱', '庄家', '牌九'], ok: ['d_gamble'] },
    { words: ['女朋友', '女友', '上吊'], ok: ['c_li_gf', 'f_li_gf'] },
    { words: ['消音器'], ok: ['c_li_gun'] },
    { words: ['手指', '食指', '中指', '杀人狂', '连环'], ok: ['f_li_case', 'f_li_zk', 'd_zk'] },
    { words: ['录音'], ok: ['c_hu_rec', 'f_hu_threat'] },
    { words: ['申请表', '补助'], ok: ['c_wang_form', 'f_hu_theory', 'd_poor'] },
    { words: ['借条', '高利贷', '李三柱'], ok: ['c_zh_loan'] },
    { words: ['柴刀'], ok: ['c_zh_knife'] },
    { words: ['水果刀'], ok: ['c_hu_knife', 'f_hu_925'] },
    { words: ['矿泉水'], ok: ['c_room', 'f_wang_mineral'] },
    { words: ['戳瞎', '眼睛没了', '瞎了', '双眼'], ok: ['c_zh_father'] }
  ],
  /* 凶手的 AI 台词里出现这些说法 = 认罪，作废 */
  confess: /(是我|我)(杀|毒死|下的毒|下了毒|下毒|害死|倒的那杯|倒了那杯)|(我|是我).{0,6}(地洞里找到|劝他出来|劝出来)|那杯水是我|我给他倒|是我倒的|我(把他)?从(地洞|地下室)(里)?(叫|劝|拉)|我九点半(去|到)/
});
SCRIPTS.renchiren.hintLast = '赵慈善九点二十五以后才从地洞里出来——他肯听谁的话爬出来、肯喝谁递的水？把“地洞”和“亲手倒水”放一起想，再看看洞口的蜡油是谁的灯笼留下的。';
SCRIPTS.renchiren.truthGame = 'rcr_game';
