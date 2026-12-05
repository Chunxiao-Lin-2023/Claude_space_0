# 和平饭店（heping）50 点优化

## 总评（3–5 句）
本子的骨架很好：“一夜五个人带刀带枪带毒，推开门时人已经死了”的层层迟到结构，被拆成了时间窗、果盘去向、冒充保洁三条推理线，`check.js` 0 错误，`sim.js` 各档都能投中江钟。最大的问题有三类。一是**违背引擎核心规则“只有凶手说谎”**：杨沧海、胡归、何小弟（还有白晓梅）的回避台词、证词、自我介绍里写的都是假话，玩家按规则会把他们当凶手。二是**定罪链有跳步、证据还会提前漏出来**：没有任何证据把江钟放进 9:00–9:17 的 1203；时间窗只靠胡归的口供，等于循环论证；第二轮第一句 AI 就用还没公开的事实喊出“凶手是江钟”；反驳时 AI 引用了没公开的线索。三是**江钟的对话不分层**：枪都搜出来了，他还说“身上只有抹布”。另外难度明显偏低：标准·旁听 江 21 对 2.5，困难·消极凶手照样 15.5 对 3 被抓。原作里的“三人同盟”、江钟的家仇、“杀手老 K”在游戏里都拿不到，复盘时会显得突兀。

（核对方式：逐条读了 `16_heping.js` 与 `text/hp_*.txt`；跑了 `node check.js`、`node test/sim.js heping [--v]`；用 /tmp/heping_x/log.js 在 test.html 上跑了标准、困难两局完整日志，并补测了 about_*、weapon、出示徽章、出示纸条等动作。）

## 清单
| # | 类别 | 层级 | 严重度 | 位置 | 问题 | 改法 |
|---|---|---|---|---|---|---|
| 1 | 剧情 | 本剧本 | 高 | `ans.yang.where[1]`/`f_yang_ev`/`roles.yang.intro`/`ans.yang.saw[1]`/`roles.yang.dodge[1]`；`ans.hu.where[1]`/`f_hu_ev`/`ans.hu.weapon[1]`；`ans.he.where[1]`/`f_he_ev`/`roles.he.intro`/`ans.he.weapon[1]`；`ans.bai.saw[1]` | 无辜者的“回避”其实都是谎话。杨说“一直在 1204 没出过门”“没开门看”“我在自己房里，什么都不知道”，可他 9:20 开过门、9:28 进过 1203。胡说“9:15 回房一直没出来”，其实撬进了 1203。何说“下了班就回宿舍”，其实 9:20 进过 1203。“哪有什么家伙”也是假的，胡带了刀和撬锁工具，何带了刀。白说“我喝多了什么都没看清”，她是装醉。规则和 detBook 都说“其他人会隐瞒但不会编造”，玩家一看到 f_yang_ev 和 f_yang_2128 对不上，就会按规则认定杨是凶手。SCRIPT_GUIDE 第 9 节踩过同一个坑（“我在家看孩子”） | 改成只隐瞒、不陈述假事实的说法：杨 where「那晚我大部分时间在 1204。别的……等我想清楚再说。」，saw「走廊上一直有人来来往往，别的我不想多说。」，intro 改成「那天晚上我住隔壁 1204。」；胡 where「九点二姨太约我去咖啡厅，9:15 我先走了。之后的事，我不想多说。」；何 where「我九点该下班了。之后的事……跟咖啡厅没关系。」，intro 去掉“什么都不知道”；weapon 回避统一用「这跟案子有什么关系？」；白 saw「那晚的事我不想再回想了。」；杨 dodge[1] 改成「这个问题，我不便回答。」。f_*_ev 的文本照着改 |
| 2 | 剧情 | 本剧本 | 高 | `contra[3]`（f_jiang_2120 + c_jiang_badge） | 这条不是矛盾。江钟自己说“弯腰捡个东西”，捡的是徽章并不能拆穿他，可引擎会判他说谎，嫌疑 +1.5 | 删掉这条 contra，改成 link：`{a:'f_jiang_2120', b:'c_jiang_badge', reveal:['d_badge']}`，新推论 d_badge：「推论：江钟 9:20 回 1203 门口捡的是他掉的徽章——徽章掉在门口，说明他之前进出过 1203」，sus `{jiang:1.5}` |
| 3 | 剧情 | 本剧本 | 高 | `d_jiang` 及全部 links/talk | 推论说死亡时间在 9:00–9:17，可没有任何证据让江钟在这段时间进过 1203。d_jiang 用的证据要么在 9:20 以后（门口），要么只是间接证据（纸巾、名单）。原作里江钟 9:05 以打扫为名进门，c_room 的“客厅十分整洁”就是他收拾的，但这条线没人用 | ① c_room 加一句「客厅明显被人收拾过，烟灰缸是空的」；② 杨 where 的 truth 补「九点过几分，我听见有人敲 1203，说‘打扫房间’」（原作杨一直盯着走廊，属合理补写，在文件头注明），新证词 f_yang_2105（t 21:05）；③ link f_yang_2105 + c_room → d_clean「九点过后有个保洁进 1203 收拾过客厅」，再和 d_cart / f_jiang_2120 组合 → d_jiang |
| 4 | 剧情 | 本剧本 | 高 | `d_window`、`d_hu_after`，links f_hu_stab+f_hu_cafe / f_hu_stab+c_body | “胡归来时人已经死了”“有几刀是死后补的”只有胡归自己的口供，没有物证，属于循环论证。时间窗的下限 9:00 也没来源，没人证明海北 9 点还活着 | c_body 加法医结论：「致命的一刀直入心脏，周围大量出血；另有几刀几乎不出血，是人死后才捅的。」；白 where 的 truth 加「我九点出门时他在里屋睡着，还打着鼾」，并 reveal；d_hu_after 的 link 改成 c_body + f_hu_stab 不变、文案引用法医；d_window 增加 link f_bai_2125 + c_body |
| 5 | 剧情 | 本剧本 | 中 | `d_window`/`d_he_late`/`d_hu_after` | 三条洗白推论都挂在 f_hu_stab 上，而胡的破防只能靠 c_hu_tools、c_hu_fruit。sim `easy 侦探·主动` 正好缺这三条（没人搜 c_hu_tools），何小弟也就洗不白 | 给 d_he_late 加不依赖胡的路径：link f_he_cafe + f_he_door（9:18 才进电梯，9:20 开门人已经死了）；给 d_window 加 f_bai_2125 + f_he_cafe 路径 |
| 6 | 剧情 | 本剧本 | 高 | `rebut[0].counter`/`counterWhen` | 回击说“1202、1204 的（果盘）还在房里”，可这件事只写在 c_hu_fruit、c_yang_key 里，`counterWhen` 只检查了 c_order，AI 会引用没公开的线索。另外“只有 1203 的不见了”本身也没有对应的推论 | counterWhen 改成 `P => P.has('c_order','c_hu_fruit','c_yang_key')`；新增推论 d_plates「1202、1204 的果盘和刀都还在房里，少的只有 1203 那份」，link c_hu_fruit + c_yang_key；d_cart 增加 link d_plates + c_jiang_cart |
| 7 | 剧情 | 本剧本 | 中 | `facts.d_missing` | 末句“那晚在十二楼收餐具的，是保洁”在任何线索里都找不到。第一轮只靠 c_room+c_order 就把矛头指向唯一的保洁（江 +1.5），太早 | 删掉末句，sus 改为 `{}`；“保洁收餐具”放进第二轮的 c_jiang_cart / d_cart |
| 8 | 剧情 | 本剧本 | 高 | `talk.p2` | 条件 `P.any('f_he_door','c_tissue','d_fake')` 只靠 c_tissue（AI 搜证最先搜的现场线索）就能满足，台词却说“冒充保洁、9:20 在 1203 门口”。实测标准局第二轮第一、二句就是 p1、p2，d_fake、f_he_door 都还没公开，凶手就被 AI 喊出来了 | 条件改成 `P.has('d_cart') && P.any('f_he_door','f_jiang_2120','d_badge') && P.has('d_fake') && !P.has('d_jiang')`；或者按实际已公开的内容拼台词 |
| 9 | 剧情 | 本剧本 | 中 | `talk.p1` | `P.any('d_missing','c_order')` 恒为真（c_order 是第一轮线索），所以第二轮会跳过 d_weapon/d_missing 直接得出 d_cart | 改为 `P.has('c_jiang_cart','d_missing') && !P.has('d_cart')` |
| 10 | 剧情 | 本剧本 | 中 | `frame.say`、`facts.f_jiang_frame.t` | 嫁祸内容（胡跑楼梯上来、撬开 1203）和事实完全一致，可 9:15 江钟在楼下换衣服，不可能知道这些，玩家核对后反而会觉得他“说的是真的”。台词说“9:15 左右”，证词 t 却是 21:17，袖子上全是血也和原作“撸起袖子”不符 | 改成他能编出来的话：「我推车经过 1202 门口，听见里面哗哗地冲水，好一阵子——胡秘书在洗什么？」（9:20 前后，t:'21:20'），push 不变；或者加条件 `when: P => P.has('c_hu_tools')`，让嫁祸只引用已公开的东西 |
| 11 | 剧情 | 本剧本 | 中 | `questions[4]`（江钟身份），`clues.c_jiang_*` | 正确选项“江氏集团少爷”在任何线索、证词里都没出现过，只能靠排除法猜。江钟的动机（运输线被夺、军火）只在结局里出现 | c_jiang_shirt 加「领口内侧绣着一个‘江’字，是江氏洋行的订制标」；c_jiang_gun 的小本子改成「海北 / 军火 / 江家旧运输线 / 1203 / 每月初四」；secrets 同步 |
| 12 | 剧情 | 本剧本 | 中 | 全剧本 facts；`sideText.yang`、`sides.yang` | 原作中层的核心“杨、胡、白三人同盟，互相做不在场证明，胡归放假消息逼杨动手”在数据里完全没有，复盘读到 hp_truth 会很突兀。sideText.yang 写“隐瞒三人合谋”，sides 判的却是 f_yang_plan（动机） | 新增 f_hu_pact（胡 victim 第二段，条件 `P.brk('hu','victim') && P.has('f_bai_yang')`）：「杨老板六月找过我，我们说好谁得手另外两人给他作证……那个‘海北要除掉杨’的风声，是我放的。」；加一道题「三人同盟里，是谁散布了‘海北要除掉杨沧海’的消息？」；sides.yang 改成判 f_hu_pact |
| 13 | 剧情 | 本剧本 | 低 | `clues.c_jiang_gun`（“杀手老 K”纸条）、`questions[4]` 选项“杀手老 K” | 原作里杨沧海就是老 K（c_yang_gun 的老茧就是伏笔），游戏里这张纸条没有下文，玩家会怀疑江钟雇了杀手 | show.yang 加 `c_jiang_gun: { say: '老 K……这名号，很多年没人叫了。' }`；hp_truth 末尾或杨的 epilogue 补一句“老 K 早就改行做了古董商” |
| 14 | 剧情 | 本剧本 | 中 | `ans.bai.about_hu`、`ans.hu.saw` reveal `f_hu_cafe` | f_hu_cafe 的文本是“胡归：……她神色慌张、前言不搭后语”，白回答时公开出来的却是胡在说她慌张，说话人和内容都对不上 | 新增 f_bai_hu「白晓梅：九点到九点一刻，胡秘书一直和我在咖啡厅」（who:'hu', t:'21:15'），给 bai.about_hu 用；f_hu_cafe 只由胡公开 |
| 15 | 剧情 | 本剧本 | 中 | `ans.yang.victim` 的 when、`show.yang.c_yang_hanky.brk` | c_bai_note 没写杨的名字，一公开杨就主动交代“联合日本人除掉我”；出示梅花手绢本该逼出私情，brk 的却是 victim（日本人那段），实测困难局就是这样 | yang.victim 的 when 改为 `P.has('c_yang_gun') \|\| P.brk('yang','victim') \|\| P.has('c_bai_note','c_yang_hanky')`；c_yang_hanky 的 brk 改成 `['about_bai']`，about_bai 的 truth 条件改为 `P.brk('yang','about_bai') \|\| P.has('c_yang_hanky')` |
| 16 | 对话 | 本剧本 | 中 | 自动 about_*：`bai.about_yang`、`hu.about_yang`、`yang.about_hu`、`hu.about_bai`；`ans.yang.about_bai` | 白说杨沧海“我和他不算熟”（两人是情人），胡对杨也这么说（两人结过盟），无辜者又在说谎。yang.about_bai 只有一条带 when 的回答，条件不满足时 pickAns 返回 null，随机回一句“生意上的事，恕我不便多说” | 用 `about` 字段手写：`'bai:yang':'杨老板？见过几面，是个体面人。'`（evade），`'hu:yang':'杨老板和会长有生意往来，别的我不便说。'`，`'yang:hu':'海会长的秘书，年轻人，挺精明。'`；yang.about_bai 补一条兜底 evade「海太太？点过头的交情。」 |
| 17 | 剧情 | 本剧本 | 低 | `clues.c_keys.text` | “另一把没有找到”没说清是谁的钥匙；按原作是白从海北身上偷走、交给杨的那把 | 改成「十二楼每个房间配两把钥匙。1203 的一把在白晓梅身上；海北随身那把不见了。」 |
| 18 | 对话 | 本剧本 | 低 | `ans.hu.saw` | 问题是“那天晚上你在十二楼看到或听到了什么”，胡却答咖啡厅里的事，答非所问；破防后也不说 9:17 在 1203 看到的情形，而那正好能佐证果盘早已不见 | 加第一条 `{when:P=>P.brk('hu','where'), kind:'truth', say:'我撬开门的时候，客厅已经收拾得干干净净，果盘没了，桌上只有一杯红酒。', reveal:['f_hu_room']}`（t 21:17）；咖啡厅那条移到 about_bai |
| 19 | 剧情 | 本剧本 | 低 | `ans.bai.saw[0]`、`facts.f_bai_2125` | 白说的“果盘都不见了”是重要时间点（9:25 前果盘已经被拿走），但这条回答不 reveal 任何东西，f_bai_2125 也只写了红酒 | f_bai_2125 改成「……客厅整整齐齐，果盘不见了，只有那杯红酒原封不动……」；bai.saw[0] 加 `reveal:['f_bai_2125']` |
| 20 | 操作 | 本剧本 | 中 | `facts.*.who`：f_yang_2120→'he'，f_he_door→'jiang'，f_bai_yang→'yang'，f_hu_cafe→'bai'，f_jiang_frame→'hu' | 时间线板按 who 分列，结果杨 9:20 开门这件事落在何小弟那列，何 9:20 进门落在江钟那列，玩家在自己怀疑的人那一列找不到他本人的行动 | 证词一律放在说话人自己的列（f_yang_2120→yang，f_he_door→he）；“看见别人”的信息留在文本里 |
| 21 | 剧情 | 本剧本 | 低 | `timeline` | 有几格是空的或写得含糊：何 21:15/21:17 是“—”（其实在咖啡厅等咖啡机）；白 21:20 是“—”（在电梯里）；胡 21:18 写“回房洗刀（9:20）”和下一行重复；江 21:17 是“—” | 何「在咖啡厅附近转悠、等咖啡机」，白「电梯里」，胡 21:18「离开 1203」、21:20「1202 冲洗刀上的血」，江 21:17「衣帽间发现徽章丢了」 |
| 22 | 剧情 | 本剧本 | 低 | `endings.jiang.text` | “十二楼有五把刀、两把枪”数目不对：刀只有三把水果刀（1202、1203、1204）加何的砍刀，一共四把 | 改成“四把刀、两把枪、一杯毒酒、一套撬锁工具” |
| 23 | 对话 | 本剧本 | 低 | `roles.he.voice`、`roles.he.alias` | 何 1916 年 15 岁，1935 年是 34 岁，不是“四十来岁”；“何五”原作里没有（他是六兄弟里最小的）；voice 写“提到长白山会突然发狠”，等于引导 Claude 去说秘密词，会被 aiCheck 反复拦下、退回原句 | voice 改成「三十出头、显老的服务生，赔着笑、说话谨慎，提到海北的过去时压不住火」；alias 删掉“何五”，改成“小何”“何服务生” |
| 24 | 剧情 | 本剧本 | 低 | `clues.c_order.text`、`blurb` | “1203 海太太”容易被当成正房（白是二姨太，正房不在场）；blurb“他们推开门时，他已经死了”直接告诉玩家所有带刀带枪的人都迟到了，削弱了怀疑面 | c_order 改成“1203 的白小姐（海会长的二姨太）叫过……”；blurb 改成“……那一晚，至少三个人揣着刀、枪或毒药，想要他的命。” |
| 25 | 操作 | 本剧本 | 中 | 江钟相关 sus / contra.add | 难度偏低。sim：标准·旁听 江 21.0 对 白 2.5；标准·消极凶手 15.5 对 3.0；困难·消极凶手 15.5 对 3.0，第 5 节的目标是“困难可以逃掉”。江钟的分来源：线索 4.5 + 推论 10.5 + 矛盾 8 | d_jiang 4→2.5，d_cart 3→2，c_jiang_shirt 1.5→1，contra[0].add 2.5→2；配合第 2、7 点去掉的 +1.5 和 +1.5；改完重跑 sim，目标困难·消极凶手领先 <3 |
| 26 | 操作 | 本剧本 | 中 | `questions[1]`；缺 crimeWord | Q2“毒是谁下的”在 c_room、o4、c_bai_poison 公开后几乎白送。没有一道题考“怎么杀、几点杀”。胡也捅过尸体，Q1 只写“谁是凶手”，有歧义 | Q2 换成「江钟是怎么进入 1203 的？」（以打扫为名敲门，海北让他收拾客厅 / 撬锁 / 万能钥匙 / 偷来的钥匙），要配合第 3 点；加 `crimeWord: '刺死海北的人'` |
| 27 | 操作 | 本剧本 | 中 | `links` | 几组明显该成立的组合不成立：c_keys + c_yang_key（丢的钥匙在杨身上）；c_tissue + c_jiang_cart（刀擦净了，纸巾扔在电梯旁）；c_jiang_badge + c_jiang_gun → d_fake；c_jiang_cart + f_bai_poison（“没动过的果盘”正好是海北不碰白经手的东西）。另外 d_fake + d_missing → d_jiang 很牵强（没有车上的刀，也没有时间） | 加 `{a:'c_keys',b:'c_yang_key',brk:{yang:['where'],bai:['victim']}}`；`{a:'c_tissue',b:'c_jiang_cart',reveal:['d_cart']}`；`{a:'c_jiang_badge',b:'c_jiang_gun',reveal:['d_fake']}`；`{a:'c_jiang_cart',b:'f_bai_poison',reveal:['d_cart']}`；d_fake+d_missing 改成 d_fake + d_cart |
| 28 | 操作 | 本剧本 | 中 | `plan`/`spots`，没有 `planAreas` | 平面图上 1202、1204、1210、电梯、地下室都画了，点了只有“这里没发现什么”。电梯旁正是第二轮的关键现场（垃圾桶），却没有提示。Hu 跑的楼梯没画。c_keys 的热点放在走廊（钥匙其实在白身上），c_order 放在咖啡厅（其实是客房送餐） | 加 planAreas：电梯 `[.8,.62,.97,.74,null,'电梯旁有个垃圾桶……第二轮可以深入调查。']`，1210「江钟说他在这里打扫了一晚上」，1202/1204「第二轮可以搜他的房间」；walls 里加楼梯间并标上“楼梯”；c_keys 挪进 1203 客厅 |
| 29 | 操作 | 本剧本 | 低 | `clues.c_yang_key.title`、`c_jiang_gun.title`、`c_he_book.title` | c_yang_key 和 c_keys 同名“1203 的钥匙”，在关联列表里分不清；c_yang_key 里还藏着“1204 的果盘”，c_jiang_gun 里藏着关键的小本子，c_he_book 里藏着血布条，光看标题找不到 | 改名为「杨沧海身上的 1203 钥匙」「保洁员的枪和小本子」「血布条和写满‘海’的本子」；1204 的果盘拆成单独一条 c_yang_fruit（配合第 6 点） |
| 30 | 操作 | 本剧本 | 中 | 第二轮搜证分布 | 白只有 2 条线索，而且都是决定性的；sim --v 显示 c_hu_tools、c_he_photo、c_he_book、c_he_tools 常常没人搜，何、胡洗不白 | 给白加第 3 条（如 c_bai_bar「一楼酒保：二姨太 9:30 才下来喝酒，一点不像醉」），给 d_window 加路径；在 c_he_tools 文案里提到“咖啡杯”，以便和 f_he_cafe 组合，提高被关注度 |
| 31 | 操作 | 本剧本 | 中 | 真人江钟的 deck、`showTopic` | 原作给凶手的锦囊“保洁车也不是我一个人用”，真人只有在 d_cart 公开后才能在 rebut 里选到；被出示保洁车时 showTopic 没设，只能选“我就是个打扫卫生的。”。也没有“等于认罪的实话”和带 tip 的推荐谎话 | 写 `deck.jiang.weapon/cart`：`{kind:'lie',vol:1,tip:'原作锦囊',say:'保洁车也不是我一个人用，收上来的东西多了。'}`、`{kind:'truth',confess:1,say:'……那把刀，是我从 1203 的果盘上拿的。'}`；`showTopic: {c_jiang_cart:'weapon', c_jiang_badge:'victim'}` |
| 32 | 操作 | 本剧本 | 低 | `sides`/`sideText` | 江钟没有支线，原作任务 2 是“隐藏爱国青年身份”；白的原作任务也包括“不暴露三人合谋”，sides.bai 只判私情 | `sides.jiang = G => !G.pub.includes('c_jiang_badge')`，sideText「别让人知道你是爱国青年组织的人」；sides.bai 增加 f_hu_pact（第 12 点） |
| 33 | 操作 | 本剧本 | 低 | `topicWords.weapon`、topics | 正则里的“钥匙”“果盘”会把“1203 的钥匙在谁那”“果盘去哪了”都归到“你带了什么家伙”，于是白答“我一个女人能带什么家伙”，答非所问 | weapon 去掉“钥匙|果盘”；新增话题 `{id:'fruit', q:'1203 那份果盘和水果刀，你见过吗？'}`，写 topicScope，江、白、胡分别给回答 |
| 34 | 对话 | 本剧本 | 高 | `ans.jiang.weapon/victim/saw` | 江钟每个话题只有一句，没有分层：c_jiang_gun 公开后还说“身上只有抹布”，d_fake 后还说“我就是个打扫的”，自己已经承认 9:20 看见服务生出来，saw 还说“没注意走廊”。实测标准局里都是原样 | weapon 前面加 `{when:P=>P.has('c_jiang_gun'),kind:'crack',say:'……枪是防身的。这世道，谁不带一把。'}`；victim 加 `{when:P=>P.has('d_fake'),kind:'crack',say:'我是谁不重要。重要的是你们查清楚，他是什么人。'}`；saw 加 `{when:P=>P.has('f_jiang_2120'),kind:'lie',say:'就看见那个服务生从屋里慌慌张张跑出来，别的没注意。'}` |
| 35 | 剧情 | 本剧本 | 中 | `facts.f_jiang_2120`、`contra` | 第二套谎话真正的谎点是“我没进过 1203”，台词里说了，证词文本里却没有，所以撞不上 d_cart；能抓第二套谎话的只有第 2 点那条无效矛盾 | f_jiang_2120 文本末尾加“……我没进过 1203。”；新增 contra `{a:'f_jiang_2120', b:'d_cart', who:'jiang', add:2, by:['hu','he'], say:'你说没进过 1203，那份果盘和刀怎么跑到你车上的？'}` |
| 36 | 对话 | 本剧本 | 中 | `show.jiang` | 江钟最怕的徽章被出示时，回的是默认“我就是个打扫卫生的。”，毫无反应。f_he_door、d_fake、c_order 也没写反应 | `c_jiang_badge:{say:'……捡的。走廊上捡的，不知道是谁的。'}`，`f_he_door:{say:'我说过了，我就在门口捡个东西，没进去。'}`，`d_fake:{say:'名单是饭店的事。我在这儿干活，你们都看见了。'}` |
| 37 | 对话 | 本剧本 | 中 | `show.hu.c_hu_note`、`show.he.c_he_book`、`show.bai.c_yang_hanky`、`show.yang.c_keys` | 出示 c_hu_note 时胡回“这是会长的私事，我不便多说”（实测），可那是白约他的纸条，答非所问；其他几条走的也是默认回避 | hu.c_hu_note「是二姨太约我的。九点，咖啡厅。」；he.c_he_book `{say:'……', brk:['victim']}`；bai.c_yang_hanky「这……这手绢怎么在他那儿？」并 `brk:['victim']`；yang.c_keys「钥匙？我自己房间的钥匙在我身上。」 |
| 38 | 对话 | 本剧本 | 中 | links 自动生成的 L-talk 的 `by` | 推论台词默认由第一个无辜者说，白总是排第一：实测白自己说出“红酒里的毒是白晓梅下的”“白晓梅和胡归那时都在咖啡厅”，胡的补刀也由白说。用第三人称说自己，很出戏 | 给这些 links 写 `by`：d_poison 用 `['hu','he','yang']`，d_window 用 `['he','yang']`，d_hu_after 用 `['he','yang','bai']`，d_yang_late 用 `['hu','he']` |
| 39 | 对话 | 本剧本 | 低 | `talk.o3`（who: ['bai','yang']） | “第二把钥匙不见了，谁拿着谁就能随便进出”由白先说，可钥匙就是她偷去给杨的；杨排第二，拿着钥匙的就是他本人 | who 改成 `['he','hu']` |
| 40 | 对话 | 本剧本 | 中 | 自动 `intros` 的 strong/mislead | 用的是通用模板：白的强势版是“谁想往我身上泼脏水，我奉陪到底”，不像软糯的姨太太；江钟的误导版指向杨（按 index 算出来的），跟他的嫁祸对象胡对不上 | 写 `introStrong`/`introMislead`：白「老爷没了，我一个女人家还能图什么？各位可别冤枉好人。」；江「我就提醒一句：那晚胡秘书是从楼梯跑上来的，急得很。」（push hu 0.5）等 |
| 41 | 对话 | 本剧本 | 低 | 自动 `finals` | 五个人的最终陈述都是同一句模板“我说的都是实话……”，可白、杨、胡都藏着事 | 按人设写：白「我是恨他，可我没本事杀他。」；胡「我对他做了什么，我认。可他死的时候，我在楼下。」；何「我等了二十年，可我去晚了。」；江（谎）「我就是个推车的，你们别被一件衬衫骗了。」 |
| 42 | 对话 | 本剧本 | 中 | `idle`（未写，默认用 dodge） | 实测闲话里冒出“生意上的事，恕我不便多说”“这是会长的私事，我不便多说”，没人问也这么说，前后不接 | 写 `idle`：白「这饭店的酒，倒是一点没变。」、杨「走廊上那么多人，偏偏谁都没看见。」、胡「会长待人一向谨慎……这次怎么会让人进了门？」、何「咖啡要凉了。」、江「十二楼的地毯，今晚算是白扫了。」 |
| 43 | 对话 | 本剧本 | 中 | `secrets` | 漏了：江的“江氏/江家/少爷/运输线”，杨的“老 K/杀手”，同盟的“同盟/三个人/作证/放风声/假消息”，白的“下了毒/下毒/安眠药”，胡的“撬锁”，杨的“日本人”（ok f_yang_plan）。“父亲”太宽泛，可能误伤其他人的台词 | 按上面各补一组，ok 写对应的线索或证词；“父亲”换成“我爹/亲生”，只给胡用 |
| 44 | 对话 | 本剧本 | 低 | `ans.bai.victim[0]` | 白的动机只有一句“把我当摆设”，原作里真正的恨是“被他送去伺候日本高官，许诺扶正又反悔” | 改成「……他为了跟日本人做生意，把我送去陪一个日本军官，说事成了扶我做正房。后来呢？提都不提。我和杨老板好了……」（加进 secrets：“日本军官”） |
| 45 | 对话 | 通用 | 中 | `05_lite.js` defineScript：L-talk `who: l.by \|\| inno` | 推论由谁说默认取全体无辜者，不排除推论本身说的那个人（第 38 点的根源，每本都可能出现“某某下的毒”出自某某本人之口） | 自动生成时过滤掉名字出现在推论文本里、或在该推论 sus 里为正分的角色：`who: l.by \|\| inno.filter(r => !sc.facts[rv[0]].text.includes(nm(r)))` |
| 46 | 剧情 | 通用 | 中 | `05_lite.js`：talk 排序 `open2.forEach(...)` 在 L-talk 之前 | 手写的第二轮台词一律排在自动推论前面，所以手写的“最终指认”会先于中间推论说出（第 8 点的放大器） | 把 r:2 手写 talk 中 reveal 了 `say:false` 那类最终推论的条目挪到 L-talk 之后；或者 check.js 检查“talk 的 reveal 前提是否已公开” |
| 47 | 对话 | 通用 | 中 | `22_talk.js` tkAiPress / tkBystander；`20_engine.js` itemTitle | 推论没有标题，追问时引用的是截断的推论文本：“江钟，「冒充保洁混进十二楼、9:20 在 1…」、「江钟保洁车上那份没动过的果盘和水果刀…」，可你说……”，很生硬；被追问的人回“凭什么是我？我刚才说过了，……”，两句拼起来也很别扭 | facts 支持可选 `title`（如“冒充保洁”“车上的刀”），itemTitle 优先用它；没有 title 时用 tkShort 取第一小句；tkDefend 在 again 时去掉 lead |
| 48 | 对话 | 通用 | 中 | `05_lite.js` 第二轮追问 `a2_*` | 第二轮会给每个还没在 where 破防的人重问一遍行踪。实测困难局连着五条“我说了，……（明显不耐烦了。）”，刷屏而且白白耗掉 AI 预算 | a2 的 when 加 `!P.asked(t,'where')`，或者只对第一轮之后有新相关线索公开的人追问；同一轮最多 2 条 |
| 49 | 对话 | 通用 | 中 | `20_engine.js` pickAns；`05_lite.js` ans 补全；`check.js` | 剧本写了某话题但每条都带 when 时，条件都不满足就返回 null，随机回一句 show._（第 16 点里杨被问白时答“生意上的事”）。05_lite 默认的 about_ 回答“我和他不算熟”标成 truth，对有关系的两人等于让无辜者说谎 | 05_lite：用户的列表里没有无条件条目时，自动补一条 dodge；默认 about_ 改成 `kind:'evade'`、「他啊……这个我不好说。」；check.js 对“全部带 when 的 ans 列表”给出警告 |
| 50 | 对话 | 通用 | 低 | `05_lite.js` 默认 `confess` 正则 | 默认认罪正则 `/(是我\|我)(杀\|害死\|毒死\|下的手\|下的毒\|干的)\|人是我/` 不含“捅/刺/扎”，刀杀的本子（本剧本、所有水果刀案）Claude 改写出“那一刀是我捅的”拦不住 | 默认加 `捅\|刺\|扎\|砍`：`/(是我\|我)(杀\|害死\|毒死\|捅\|刺\|扎\|砍\|下的手\|下的毒\|干的)\|人是我/`；本剧本另设 `confess` 加“刀是我拿的\|我进过 1203” |

## 最该先改的 10 点
1、3、4、8、2、6、34、35、25、11

## 处理结果（2026-12）
| # | 结果（已改/引擎已修/不改） | 说明 |
|---|---|---|
| 1 | 已改 | 无辜者的回避全部改成只隐瞒不编造：杨 where「那晚我大部分时间在 1204。别的……等我想清楚再说。」、saw「走廊上一直有人来来往往，别的我不想多说。」、intro「那天晚上我住隔壁 1204」、dodge[1]「这个问题，我不便回答」；胡 where「9:15 我先走了。之后的事，我不想多说」；何 where「我九点该下班了。之后去了哪……我不想说」、intro 去掉“什么都不知道”；三人 weapon 回避改「这跟案子有什么关系？」；白 saw「那晚的事我不想再回想了」；f_*_ev 照改。顺带改掉胡 intro 的“我很难过”、杨被出示枪时的“防身用的”、杨 weapon 回避的“带枪防身”（他带枪是为了杀人） |
| 2 | 已改 | 删掉 f_jiang_2120 + c_jiang_badge 的 contra；改成 link → 新推论 d_badge（sus 江 .5），另加 f_he_door + c_jiang_badge 路径 |
| 3 | 已改 | c_room 加“客厅明显被人收拾过，烟灰缸是空的”；杨 where/saw 的实话补「九点过几分听见有人敲 1203 说‘打扫房间’」（f_yang_2105，文件头注明补写理由）；新推论 d_clean（f_yang_2105 + c_room / d_missing）；d_jiang 改由 d_cart+d_clean、d_fake+d_clean、d_cart+d_fake 得出 |
| 4 | 已改 | c_body 加法医结论（致命一刀 + 几刀死后伤）；白 where 实话加「九点出门前老爷在里屋还应了我一声」（f_bai_2100；原作是“跟海北说出去逛逛”，所以没用审查建议的“睡着打鼾”）；d_window 改为“9:00–9:20 之间”，由 f_bai_2100 + f_hu_stab / f_bai_2100 + f_he_door 得出 |
| 5 | 已改 | d_he_late 加 f_he_cafe + f_he_door 路径；d_window 加不依赖胡的 f_bai_2100 + f_he_door 路径；d_hu_after 加 f_hu_stab + d_window 路径。另按要求给 f_hu_stab 加了第二条来路：白破防后说出的 f_bai_cafe（9:15 胡跑楼梯上楼）出示给胡 → 胡 where 破防，或「指出关联」f_bai_cafe + f_hu_ev。白的破防有 f_hu_cafe（胡 saw 回避就会说）、c_hu_note、c_bai_note、c_bai_bar 四条路，不依赖搜到胡的私有线索 |
| 6 | 已改 | 1204 果盘拆成 c_yang_fruit；新推论 d_plates（c_hu_fruit + c_yang_fruit / f_hu_stab + c_yang_fruit / f_hu_stab + f_yang_2128）；rebut 回击 counterWhen 改成 `P.has('d_plates')`；d_plates + c_jiang_cart → d_cart |
| 7 | 已改 | d_missing 删掉“收餐具的是保洁”，sus 清空 |
| 8 | 已改 | p2 条件改成 `P.has('d_cart','d_fake','d_clean')`，台词只引用这三条推论；困难难度不说（见 25） |
| 9 | 已改 | p1 条件改 `P.has('c_jiang_cart','d_missing') && !P.has('d_cart')` |
| 10 | 已改 | 嫁祸改成「九点二十前后推车经过 1202 门口，听见里面哗哗冲水」（他确实可能听到），f_jiang_frame t 21:20、放在江钟自己那列；和 f_jiang_lie 撞成矛盾 |
| 11 | 已改 | c_jiang_shirt 加领口“江”字、江氏洋行订制标；c_jiang_gun 小本子加“江家旧运输线”；身份题答案改“江家（江氏洋行）的少爷，爱国青年组织的人”；secrets 同步 |
| 12 | 已改 | 新增 f_hu_pact（胡 victim 第二段：c_hu_lock/破防 且 白杨关系已公开），新增答卷题“谁放出了风声”；sides.yang/bai/hu 都判 f_hu_pact |
| 13 | 已改 | show.yang.c_jiang_gun「老 K……这名号，很多年没人叫了。」；杨的 epilogue 末尾补“年轻时外号老 K”；纸条写明“被划掉了”；身份题去掉“杀手老 K”选项 |
| 14 | 已改 | 新增 f_bai_hu 给 bai.about_hu；f_hu_cafe 只由胡公开（胡 saw 的回避） |
| 15 | 已改 | yang.victim 条件改 `c_yang_gun || brk || (c_bai_note && c_yang_hanky)`；手绢出示改 brk about_bai，about_bai 实话公开新证词 f_yang_bai（杨自己说，不再借用白的证词） |
| 16 | 已改 | 写 `about`：白→杨、胡→白、胡→杨、杨→胡、何→杨/胡/白、江→其余；杨 about_bai 补兜底回避；另设 `protects`：白护杨、杨护白（talk.js 里白曾说“杨沧海最可疑”） |
| 17 | 已改 | c_keys「1203 的一把在白晓梅身上；海北随身带的那把不见了」，标题改“1203 的两把钥匙” |
| 18 | 已改 | 胡 saw 第一条：破防后说撬门时客厅已收拾干净、果盘没了（f_hu_room，t 21:17）；回避版改成“九点到九点一刻在咖啡厅，十二楼的事不想多说” |
| 19 | 已改 | f_bai_2125 加“果盘不见了”；bai.saw[0] reveal f_bai_2125 |
| 20 | 已改 | f_yang_2120→yang、f_he_door→he、f_bai_yang→bai、f_hu_cafe→hu、f_jiang_frame→jiang |
| 21 | 已改 | 时间线：何 21:05–21:17 转悠/等咖啡机/做咖啡、21:18 进电梯；白 21:20 电梯里；胡 21:18 离开 1203、21:20 冲刀；江 21:15 换衣服、21:17 发现徽章丢了；海北 21:00 应了白一声；杨 21:05 听见敲门 |
| 22 | 已改 | “四把刀、两把枪、一杯毒酒、一套撬锁工具” |
| 23 | 已改 | voice「三十出头、显老……提到海北的过去时压不住火」；alias 改“服务生/小何/何服务生”。另删掉所有单字 alias（白/杨/胡/何/江） |
| 24 | 已改 | c_order「1203 的白小姐（海会长的二姨太）」，标题“客房送餐记录”；blurb 去掉“他们推开门时，他已经死了” |
| 25 | 已改 | 江相关：c_jiang_cart/gun/shirt 各 .5、badge .25、d_cart 1.5、d_fake .75、d_badge .5、d_jiang 3，contra 2/1.5/1.5/2/1.5；p2（AI 说出最终指认）困难难度不说（`!(P.D && P.D.frame)`）。sim 见下 |
| 26 | 已改 | Q2 换成“江钟是怎么进入 1203 的？”；加 `crimeWord: '刺死海北的人'`（Q1 变“谁是刺死海北的人？”）。毒是谁下的仍由 d_poison 体现，不再单独出题 |
| 27 | 已改 | 加 c_keys + c_yang_key（brk 杨 where、白 victim）、c_tissue + c_jiang_cart、c_jiang_badge + c_jiang_gun、c_jiang_shirt + c_jiang_badge、c_jiang_cart + f_bai_poison；d_fake + d_missing 改成 d_fake + d_cart |
| 28 | 已改 | 加 planAreas（电梯、楼梯、1210、1202、1204、咖啡厅、宿舍），平面图加“楼梯”框和“客厅/卧室”标签；c_keys 挪进 1203 客厅，c_order 挪到走廊 |
| 29 | 已改 | 改名「杨沧海身上的 1203 钥匙」「保洁员的枪和小本子」「血布条和写满‘海’的本子」「保洁服底下的衬衫」；1204 果盘单列 c_yang_fruit |
| 30 | 已改 | 白加第 3 条 c_bai_bar（酒保：九点半下来、一点不像醉），出示/关联可让白 where 破防。没在 c_he_tools 里加“咖啡杯”（原作何的咖啡放在 1203 里，和“桌上只剩红酒”冲突） |
| 31 | 已改 | deck.jiang.fruit：原作锦囊（tip）+ 等于认罪的实话（confess:1）；showTopic：cart/d_cart→fruit、badge/shirt→victim、gun→weapon、tissue→where |
| 32 | 已改 | sides.jiang（徽章别公开）+ sideText；sides.bai 加 f_hu_pact、f_yang_bai |
| 33 | 已改 | weapon 正则去掉“钥匙|果盘”；新话题 fruit（topicScope、topicWords 排在 weapon 前），五人各有回答 |
| 34 | 已改 | 江钟分层：where 四层（一直在 1210 → 9:20 路过没进去 → 进去收拾过、出来时他好好的 → d_jiang 后沉默）；saw/victim/weapon/fruit 各按 f_jiang_2120 / d_fake / c_jiang_gun / d_cart 改口 |
| 35 | 已改 | f_jiang_2120 文本加“我没进过 1203”；新 contra f_jiang_2120 + d_cart；第三层谎话 f_jiang_crack + c_tissue 也是 contra |
| 36 | 已改 | show.jiang 加 c_jiang_badge、f_he_door、d_fake |
| 37 | 已改 | hu.c_hu_note「是二姨太约我的」、he.c_he_book（brk victim）、bai.c_yang_hanky（brk victim）、yang.c_keys（有 c_yang_key 时 brk where）；另加 bai.c_bai_bar、yang.c_yang_fruit、hu.f_bai_cafe、hu.d_hu_after（brk victim）、he.f_yang_2120 |
| 38 | 已改 | 推论 links 都写了 `by`（引擎也已排除被点名的人） |
| 39 | 已改 | o3 who 改 ['he','hu']；o4 改 ['he','yang']（白是下毒的人） |
| 40 | 已改 | 五人都写 introStrong / introMislead；无辜者的“误导”都是真话（白：胡 9:15 跑上楼；胡：二姨太像在拖住我；杨/何：去问十二楼的人） |
| 41 | 已改 | 五人 finals 按人设写，无辜者只说真话；江钟另有一条拿“1202 冲水”嫁祸的 |
| 42 | 已改 | 写 idle |
| 43 | 已改 | secrets 补：江家/江氏/少爷/运输线、老 K/杀手、同盟/作证/假消息/风声、联合日本人/日本军官、我下了毒/安眠药、撬锁、说打扫；“父亲”换成“我爹/亲生” |
| 44 | 已改 | 白 victim 实话改成被送去陪日本军官、许诺扶正又反悔 |
| 45 | 引擎已修 | 05_lite 自动推论台词已排除凶手和被点名的人 |
| 46 | 不改（剧本侧已规避） | 05_lite 仍把手写 r:2 talk 排在自动推论前面；本剧本 p1/p2 条件已改成要求前置推论都已公开，不再越级 |
| 47 | 引擎已修 | facts 支持 `title`；本剧本给所有证词、推论写了短标题 |
| 48 | 引擎已修 | a2_* 只问没问过或有新回答的人 |
| 49 | 引擎已修 | 都不满足时回 dodge；默认 about_ 改成 evade；本剧本也给杨 about_bai 补了兜底 |
| 50 | 已改（剧本侧）/ 引擎未修 | 本剧本自写 `confess`，加了 捅/刺/扎 和“刀是我拿/捅”；05_lite 默认认罪正则仍没有“捅/刺/扎”，见下 |

### 必做清单
- sex：白 `sex:'f'`，其余男（缺省）。有关系的人都写了 `about`（白↔杨情人、胡↔白/杨同盟、杨→胡、何→杨/胡/白），并设白↔杨 `protects`。
- 只有凶手说谎：逐句查过无辜者的 ans/show/intro/intros/finals/idle/dodge/about，删掉所有假话（见 1）；deck 由 ans 生成，无辜者 deck 没有 lie。
- 凶手谎话说得出口、contra 能触发、分层破防：where 四层，每层条件只在前一层已说过/对应证据公开后成立（第三层要求 f_jiang_2120 已公开，避免被引擎判成“已戳穿”而说不出口）；五条 contra 用 log 实测都能触发（9:20 门口 ×2、嫁祸、车上的刀、血纸巾）。check.js 无“谎话说不出口”警告。
- 推论只靠公开信息、证词都有获取途径、动机能拿到：13 条推论 sim 主动侦探三档都 13/13；江钟动机在 c_jiang_gun（军火/江家旧运输线）+ c_jiang_shirt（江氏洋行）+ 最终破防台词。
- 不在第一轮送案：d_missing 不再指向保洁（sus 0），第一轮现场线索没有江钟专属的指向；简介/背景/头衔/题干无答案（blurb 删“推开门时已经死了”，身份题去掉“杀手老 K”这个误导性的真名号）。
- 时间线板：证词都放在说话人自己那列，江钟的嫁祸也在他自己那列；t 全是补零的 HH:MM，同一晚不跨天。
- 双人本：不适用（非 pair）。
- 改编复盘：新写 text/hp_game.txt（谁、怎么进门、时间线、凶器去向、每个人的未遂/补刀、三人同盟、怎么推出来），设 `truthGame: 'hp_game'`；案发在夜里，不设 nightTitle。
- 指出关联：加了 9 组明显该成立的，删掉 d_fake + d_missing 这组牵强的（改 d_cart + d_fake）。
- AI 台词像真人：重写 idle、finals、intros、出示反应；修掉胡 saw 答非所问、白用第三人称说自己下毒（o4、L-talk by）。
- check.js：本剧本 0 错误 0 警告。

### sim 对比（node test/sim.js heping）
| 局面 | 改前 | 改后 |
|---|---|---|
| easy 侦探·旁听 | 江21.5 杨4.5，推论 9/10 | 江11.5 白3.5，推论 13/13 |
| easy 侦探·主动 | 江21.5 杨5.6，推论 7/10（缺 d_window/d_he_late/d_hu_after） | 江12.5 杨5.1，推论 13/13 |
| easy 凶手·消极 | 江17.0 vs 3.5 | 江8.0 vs 2.5 |
| std 侦探·旁听 | 江21.0 vs 2.5，推论 9/10 | 江11.5 vs 3.5，推论 11/13 |
| std 侦探·主动 | 江21.5 vs 5.5，推论 6/10（缺 d_window/d_he_late/d_hu_after/d_yang_late） | 江11.5 vs 5.5，推论 13/13 |
| std 凶手·消极 | 江16.0 vs 3.0 | 江8.0 vs 2.5（领先 5.5，≥4 ✓） |
| std 无辜×4 | 判决全是江，江 17–21 | 判决全是江，江 7.0–10.0，领先 3.0–5.5（≥2 ✓） |
| hard 侦探·旁听 | AI 4/5，推论 0/10 | AI 0/5，推论 0/13（旁听拿不到推论） |
| hard 侦探·主动 | 江23.0 vs 5.5，推论 6/10 | 江10.7 vs 4.5，推论 13/13 |
| hard 凶手·消极 | 江15.5 vs 3.0 | 江5.0 vs 杨3.5（领先 1.5；聪明凶手反驳 d_cart/d_fake 再嫁祸胡 +2 就能翻盘） |

其他测试：smoke（电脑/手机）、talk、ai_all 全过，无页面报错。smoke 的无辜·白晓梅局判决是杨沧海：该测试里真人白总选第一句、搜到江钟三条私有线索不公开，属测试走法，不是剧本问题。

### 仍需引擎处理
- 05_lite 默认 `confess` 正则没有“捅/刺/扎/砍”（第 50 点）：刀杀的本子如果没自写 confess，Claude 改写出“那一刀是我捅的”拦不住。
- 05_lite 手写 r:2 talk 一律排在自动推论 L* 之前（第 46 点）：本剧本靠写严条件规避，别的本仍可能越级说出最终指认；建议 check.js 检查“talk 的 reveal 前提推论是否都已在 when 里要求”。
- 引擎的“谎话被戳穿后慌乱回避”（lieBusted）按“这条回答 reveal 的证词是否在已用过的 contra 里”判断：分层坦白时高一层如果按 3b 的建议把低一层证词一起 reveal，高一层会被误判成已戳穿、永远说不出口。本剧本改成第三层只 reveal 自己的新证词、条件里要求低一层已公开；建议 SCRIPT_GUIDE 写明，或 lieBusted 只看“本条新增的 reveal”。
