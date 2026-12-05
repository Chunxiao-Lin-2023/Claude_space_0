/* 双人探案《天黑请闭眼》：改编自百变大侦探两人本《天黑请闭眼》第二章的复盘（text/tb_truth.txt，原作复盘）。
   原作两位玩家是王冲、陈悦，做成两位侦探。第一章的杀人游戏推理和第三章的连环案不做。
   游戏版复盘见 text/tb_game.txt（truthGame）。
   核心：凶手在外地，靠手机遥控的雾化浇水器喷麻醉剂——人一睡着低头，项圈上粘的手术刀片就扎进颈动脉。
   2026-12 按审查报告（audit/tianhei.md）重做：
   - 原作只在复盘里提到、游戏里补成线索的：董欣的机票行程单、冯教授的通话记录（“上飞机前告诉她官司稳赢”）、
     赵宏的催收短信（干扰项）、婷婷 08:02 发给钱心怡的“有人按门铃”（原作“敲门、婷婷自己开门”）、
     开锁收据、地下室窗框（戴手套擦过）、椅子背后的胶块（原作“胶水是牙膏状、粘着狗毛”）。
   - 董欣的谎话分两段时间：前天早上（morning）和昨天下午（afternoon），各自“先撒谎 → 被证据顶住改口一部分”，
     最后被项圈/刀片/胶逼到说不出话（crack，不认罪）。23 点她确实在外地酒店（where 说真话）。 */
SC_ORDER.push('tianhei');
defineScript({
  id: 'tianhei', pair: true, title: '天黑请闭眼', sub: '地下室里的项圈', minutes: '30–45 分钟',
  blurb: '开宠物店的贾婷婷被发现死在自家别墅的地下室里，被绑在椅子上，脖子上一道长长的刀口，钱包里的现金不见了。法医说她死于前天夜里 23 点左右——那个时间，嫌疑最大的几个人都有不在场证明，有一个甚至在千里之外。',
  victim: '贾婷婷', victimId: 'jia', victimAlias: ['婷婷', '贾老板', '小贾'], killer: 'dong', suspects: ['dong', 'feng', 'zhao', 'qian'],
  crimeWord: '害死贾婷婷的人',
  bgText: '贾婷婷原本是医学院最出色的学生。她的毕业论文被导师冯教授拿去，署上自己的名字发表，轰动了医学界；她却连工作都找不到，最后开了一家宠物店。她一直在申诉，冯教授则请了律师，告她诽谤。\n\n前天，贾婷婷没去店里。昨天傍晚，闺蜜钱心怡叫来开锁师傅，在地下室找到了她。\n\n你们两人是她的老同学：王冲，和陈悦。',
  truth: 'tb_truth', truthGame: 'tb_game', nightTitle: '前天清早到昨天傍晚',
  whereQ: '前天夜里 23 点前后，你在哪？', sawQ: '这两天你在婷婷家附近见过什么人吗？', victimQ: '你和贾婷婷是什么关系？',
  detBook: '贾婷婷死在自家地下室，法医说死亡时间是前天 23 点左右。\n\n你们分工：王冲（侦探·甲）手里是尸检报告、那晚和赵宏在网吧的经过，还知道冯教授那篇论文是怎么回事；陈悦（侦探·乙）去问了血迹鉴定，拿到了冯教授的律师函，也查了几个人的背景。两份档案要放在一起看——尸检里的伤要配上鉴定和背景才说得清，律师函要配上论文的来历才看得出谁最不想她死。\n\n四个相关的人里只有凶手会说谎；别人也许有难言之隐，会躲闪，但不会编造。\n\n要复原的是：致命伤是什么造成的；凶手 23 点不在场，是怎么动的手；她是什么时候落到凶手手里的；脖子上那道长刀口、擦过的血迹、锁上的门和丢掉的现金各是为了什么；冯教授在这件事里是什么角色；凶手为什么要这么做。',
  dets: { det: { name: '王冲', seal: '冲', title: '贾婷婷的大学同学', sex: 'm' }, det2: { name: '陈悦', seal: '悦', title: '贾婷婷的大学同学', sex: 'f' } },
  intros: {
    det: [
      { style: 'low', label: '温和', say: '婷婷是我们的同学。我们只想知道，她最后那两天到底经历了什么。' },
      { style: 'strong', label: '强势', say: '我们俩把能查的都查了。谁说了假话，我们对一对就知道。' },
      { style: 'mislead', label: '试探', say: '有些事婷婷生前跟我们提过。你们当中有人，知道的比说出来的多。' }],
    det2: [
      { style: 'low', label: '温和', say: '我是陈悦。我手上有几份材料，和王冲的不一样。大家想起什么，随时跟我说。' },
      { style: 'strong', label: '较真', say: '每个人那两天几点在哪，我都会一条条对。对不上的，我当面问。' },
      { style: 'mislead', label: '试探', say: '血迹的事我去问过鉴定员了。现场被人收拾过——收拾的人自己心里清楚。' }]
  },
  roles: {
    dong: { name: '董欣', seal: '董', sex: 'f', title: '冯教授的女朋友，医院护士', color: '#8a4a6a', alias: ['董护士', '董小姐', '小董'], protects: ['feng'],
      intro: '董欣。我前天去外地开会了，昨天下午才回来。听说这事，我也很震惊。',
      voice: '干练漂亮的外科护士，说话得体从容，护着男友，提到贾婷婷时语气轻蔑；被问到出差就流畅得像背过；被拿出证据时先冷笑再挑字眼；没被出示之前绝不主动提狗、车、阳台',
      dodge: ['这个我不清楚。', '你们问错人了吧。'] },
    feng: { name: '冯教授', seal: '冯', sex: 'm', title: '贾婷婷的导师', color: '#4a5a6a', alias: ['冯导师', '冯老师', '老冯'], protects: ['dong'],
      intro: '我是冯教授。婷婷是我的学生……我们之间有些分歧，但我从没想过让她出事。',
      voice: '体面的中年学者，说话慢、爱讲大道理，提到“论文”就打官腔，偶尔搬出律师',
      dodge: ['这个问题我不便回答。', '我们还是就事论事。'] },
    zhao: { name: '赵宏', seal: '赵', sex: 'm', title: '大学同学，手头拮据', color: '#6a5a3a', alias: ['宏子', '老赵'],
      intro: '赵宏。我知道你们怀疑我缺钱……可那晚我一直跟王冲在网吧啊！王冲，你说是不是？',
      voice: '邋遢的年轻人，说话急、爱叫屈，被逼急了偶尔提一句自己欠的钱；跟王冲说话像哥们',
      dodge: ['我真不知道。', '你们别老盯着我。'] },
    qian: { name: '钱心怡', seal: '钱', sex: 'f', title: '贾婷婷的闺蜜', color: '#4a7a6a', alias: ['心怡', '钱小姐'],
      intro: '我是钱心怡，是我发现婷婷的……（声音发抖）',
      voice: '说话又急又冲，替婷婷抱不平，提到冯教授就咬牙；伤心时会哽住、说半句停半句',
      dodge: ['我现在脑子很乱，你让我想想。', '这个我真不知道……'] }
  },
  planCaption: '贾婷婷的独栋别墅 · 一楼和地下室',
  plan: { walls: [[.03, .5, .97, .5]],
    rects: [[.03, .08, .3, .38, '一楼 客厅'], [.36, .08, .28, .38, '一楼 厨房'], [.67, .08, .3, .38, '大门'], [.03, .56, .45, .38, '地下室'], [.52, .56, .45, .38, '窗外 · 花园']],
    labels: [[.05, .92, '楼梯↑', 12]] },
  spots: { c_wallet: [.18, .3], c_knife: [.5, .3], c_door: [.82, .3], c_chair: [.12, .74], c_cabinet: [.28, .86], c_window: [.43, .68] },
  planAreas: [[.52, .56, .97, .94, null, '花园的草地很平整，看不出有人走过。窗框上的痕迹，第二轮可以去地下室细看。']],
  clues: {
    /* 侦探·甲（王冲）的档案 */
    c_autopsy: { r: 0, holder: 'det', title: '尸检报告', text: '颈动脉破裂失血死亡，时间前天 23 点左右。颈部那道长切口是死后割的，切口里藏着几道更细、更深的刺伤，气管没伤到。脖子上有一圈很窄、很匀的环形压痕；手腕有长时间捆绑和挣扎的伤。体内检出麻醉剂。' },
    c_game: { r: 0, holder: 'det', title: '王冲：那晚和赵宏', text: '前天晚上 22 点到凌晨 2 点，我和赵宏在网吧连着打游戏，他一直坐在我旁边。' },
    c_thesis: { r: 0, holder: 'det', title: '王冲：冯教授的论文', text: '冯教授不懂临床，连病房都很少进，却发表了一篇轰动医学界的论文——内容和婷婷大四时跟我讲过的毕业课题一模一样。' },
    /* 侦探·乙（陈悦）的档案 */
    c_spray: { r: 0, holder: 'det2', title: '陈悦：血迹鉴定', text: '地下室地上的血被人用拖把擦过，没擦干净。拖痕从椅子一带呈扇形往外铺开；墙上一米多高处留着几点没擦到的细小血点。' },
    c_lawyer: { r: 0, holder: 'det2', title: '律师函', text: '冯教授的律师前天发给婷婷的函件：起诉她诽谤，索赔数十万，函里写着“证据充分，胜诉在望”。' },
    c_bg: { r: 0, holder: 'det2', title: '陈悦：几个人的背景', text: '董欣，冯教授的女朋友，医院外科护士，从小狗养起一只萨摩耶，开一辆白色 SUV。赵宏，欠了一屁股网贷。钱心怡，婷婷最好的朋友，一直帮她写申诉，前天晚上一个人在家。' },

    c_chair: { r: 1, title: '地下室的椅子', text: '一把客厅的餐椅被搬到地下室墙角，椅子腿用胶水粘死在地上。椅背很高，正好顶到后脑。' },
    c_cabinet: { r: 1, title: '被拖动过的柜子', text: '一只半人高的矮柜靠在对面墙边，地上有两道来回的划痕，一直延伸到椅子旁边；柜子朝椅子那一侧有擦过的血迹。柜面落了灰，只有一圈直径约 12 厘米、没灰的圆印。' },
    c_window: { r: 1, title: '地下室的窗', text: '双层隔音窗，对着自家花园。这是独栋别墅，窗一关，在里面喊破喉咙外面也听不见。钱心怡进来时，窗是开着的。' },
    c_knife: { r: 1, title: '厨房刀架少了一把小刀', text: '厨房刀架上少了一把小刀，在地下室墙角找到。刀刃约两指宽，刃口沾血。' },
    c_door: { r: 1, title: '大门', text: '门锁完好，没有撬过的痕迹。门把手上的指纹被抹掉了。婷婷的家门钥匙不见了。钱心怡说，她来的时候门是锁着的。' },
    c_wallet: { r: 1, title: '婷婷的钱包', text: '扔在客厅地上，现金全没了，银行卡和证件都在。' },

    c_mist: { r: 2, owner: 'dong', title: '阳台上的遥控雾化器', text: '董欣家阳台上一台能用手机远程开关的雾化浇水器，没接在花盆上；独立水箱里残留着一点化学药剂——化验是吸入式麻醉剂。底座是圆的，直径 12 厘米。', sus: { dong: 2.5 } },
    c_collar: { r: 2, owner: 'dong', title: '萨摩耶的项圈', text: '狗项圈从小狗时用到现在，孔眼一路打得很密，可以收得很紧。内侧有干掉的胶，粘着几根白狗毛。保姆说：董小姐出差那天一大早，破天荒自己出门遛了狗。', sus: { dong: 2 } },
    c_trunk: { r: 2, owner: 'dong', title: '董欣的车', text: '后备箱里一瓶卸甲油（化验：和强力胶清除剂同一配方），一盒手术刀片少了好几片；角落里有一只机场安检口没收的打火机，和一团烧焦的一次性手套。', sus: { dong: 2.5 } },
    c_ticket: { r: 2, owner: 'dong', title: '董欣的机票行程单', text: '去程：前天 11:20 起飞；回程：昨天 13:40 落地。', sus: { dong: .5 } },
    c_fpaper: { r: 2, owner: 'feng', title: '书房里的论文手稿', text: '冯教授书房里，那篇论文的手稿复印件，字迹是婷婷的。小区监控显示，前天晚上 20 点以后冯教授一直在家没出门。', sus: { feng: .5 } },
    c_fcall: { r: 2, owner: 'feng', title: '冯教授的通话记录', text: '前天 10:50 打给“小董”，通话 4 分钟。随后一条短信：“律师说稳了，你别再替我操心那个学生的事。”', sus: { dong: .5 } },
    c_phone: { r: 2, owner: 'zhao', title: '赵宏的维修单', text: '手机维修单：前天上午送修，昨天下午取回。他只有这一部手机。', sus: { zhao: -1 } },
    c_loan: { r: 2, owner: 'zhao', title: '赵宏的催收短信', text: '网贷催收：“前天是最后期限，三万二，再不还就上门。”同一个本子上，记着他向婷婷借的每一笔钱。', sus: { zhao: 1 } },
    c_draft: { r: 2, owner: 'qian', title: '钱心怡的申诉书第七稿', text: '帮婷婷起草的申诉书，改到第七稿。前天 9:12 发给婷婷：“稿子我改好了，晚上给你送过去？”一直显示未读。', sus: { qian: -.5 } },
    c_chat: { r: 2, owner: 'qian', title: '婷婷最后一条消息', text: '钱心怡手机里，婷婷前天 08:02 发来的最后一条：“这么早谁按门铃？我去开一下，回头聊。”之后再没有消息。' },
    c_receipt: { r: 2, owner: 'qian', title: '开锁收据', text: '开锁师傅的收据：昨天 18:20。备注：大门锁舌完好，是从外面用钥匙反锁了两圈。' },
    c_winframe: { r: 2, scene: true, title: '地下室的窗框', text: '窗把手和窗框内侧被擦得干干净净，一个指纹都没有，连婷婷自己的都没有。窗台角落卡着一小片蓝色的一次性手套碎片。' },
    c_glue: { r: 2, scene: true, title: '椅子背后的胶块', text: '椅背后面的地上掉着一小块干掉的胶，又厚又黏，像挤出来的牙膏，能把东西按任何角度粘住；上面嵌着一根白色的长狗毛。' }
  },
  facts: {
    f_dong_hotel: { who: 'dong', t: '前天 23:00', title: '董欣：前天 23 点在外地酒店', text: '董欣：前天夜里 23 点我在外地的会议酒店，前台和同事都能作证' },
    f_dong_lie: { who: 'dong', t: '前天 08:00', title: '董欣：前天 8 点在去机场的路上', text: '董欣：前天早上 8 点我已经在去机场的路上了，这两天我根本没去过贾婷婷家' },
    f_dong_crack: { who: 'dong', t: '前天 08:00', title: '董欣：前天 8 点在她家门口停过', text: '董欣：……前天早上 8 点我是顺路在她家门口停了一下，想劝她别再闹了。她没开门，我就走了' },
    f_dong_home: { who: 'dong', t: '昨天 13:40', title: '董欣：昨天落地直接回家', text: '董欣：昨天下午 1 点 40 落地，我直接开车回了家，一直没出门' },
    f_dong_back: { who: 'dong', t: '昨天 15:00', title: '董欣：昨天 3 点回去过她家', text: '董欣：……昨天下午 3 点我是回去过，想再跟她谈谈。门没锁，我下去一看，她已经死了。我怕说不清，就走了——人不是我杀的' },
    f_dong_frame: { who: 'zhao', title: '董欣：她那些同学里有人欠网贷', text: '董欣：现金没了，那就是图财。她那些同学里，不是有个欠了一屁股网贷的吗？' },
    f_zhao_car: { who: 'zhao', t: '前天 08:00', title: '赵宏：前天 8 点门口有辆白车', text: '赵宏：前天早上 8 点我想去找婷婷借钱，在她家门口看见一辆白车，下来个女的，拎着个大包往门口走' },
    f_zhao_night: { who: 'zhao', t: '前天 22:00', title: '赵宏：前天 22 点起在网吧', text: '赵宏：前天晚上 22 点我就跟王冲在网吧了，一直打到凌晨 2 点' },
    f_qian_night: { who: 'qian', t: '前天 23:00', title: '钱心怡：前天夜里一个人在家', text: '钱心怡：前天夜里 23 点我一个人在家改申诉书，没人能证明' },
    f_qian_car: { who: 'qian', t: '昨天 15:40', title: '钱心怡：昨天 3 点 40 看见白车', text: '钱心怡：昨天下午 3 点 40 左右，我在婷婷家那条街口下公交，看见一辆白车从她家那边开出来' },
    f_qian_found: { who: 'qian', t: '昨天 18:20', title: '钱心怡：昨天 18:20 开锁进门', text: '钱心怡：我敲门、打电话都没人应，等到 18:20 叫了开锁的。地下室的窗开着，屋里一股怪味' },
    f_feng_home: { who: 'feng', t: '前天 20:00', title: '冯教授：前天 20 点后在家', text: '冯教授：前天晚上 20 点以后我一直在家，小区监控能查' },
    f_feng_call: { who: 'feng', t: '前天 10:50', title: '冯教授：10:50 告诉小董官司稳了', text: '冯教授：前天上午 10 点 50 我给小董打了电话，律师刚来消息说官司稳赢，我让她别再为这事操心' },
    f_feng_conf: { who: 'feng', title: '冯教授：论文是她写的', text: '冯教授：……论文是她写的。可我已经在走法律途径了，官司赢了她得赔我钱——她活着对我才有用' },

    d_bound: { who: 'deduce', title: '她被绑着熬了很久', text: '推论：她被绑着熬了很久——椅子粘死在地上、椅背顶着后脑、手腕挣扎了很长时间' },
    d_ring: { who: 'deduce', title: '压痕是带孔眼的项圈勒的', text: '推论：脖子那圈压痕是带孔眼的项圈勒的——又窄又匀、扣得很紧，像是从小狗养起的宠物项圈', sus: { dong: .5 } },
    d_spray: { who: 'deduce', title: '擦掉的是动脉喷溅的形状', text: '推论：擦掉的是动脉喷溅的形状——她死时颈动脉被刺破，血是喷出来的，有人不想让人看出这一点' },
    d_blade: { who: 'deduce', title: '小刀是事后拿来盖伤口的', text: '推论：小刀是事后拿来盖伤口的——长刀口里藏着更细的刺伤，致命的刀刃比两指宽的小刀细得多' },
    d_delay: { who: 'deduce', title: '凶手提前布好了局', text: '推论：凶手提前布好了局，23 点人不必在场——她被绑着熬了一整天才死，而 23 点那会儿有嫌疑的人偏偏有人作证' },
    d_cabinet: { who: 'deduce', title: '柜子当时就在她身边', text: '推论：柜子当时就在她身边——喷出的血溅到了柜子侧面，事后才被拖回墙边；柜面那圈圆印是当时架在上面的东西' },
    d_remote: { who: 'deduce', title: '柜面圆印是遥控雾化器', text: '推论：柜面那圈 12 厘米的圆印就是遥控雾化器的底座——它架在她身边，23 点有人用手机远程喷出麻醉剂，让她睡了过去', sus: { dong: 3 } },
    d_blade2: { who: 'deduce', title: '细刺伤是手术刀片造成的', text: '推论：细刺伤是手术刀片造成的——董欣车里那盒刀片少了好几片', sus: { dong: 2 } },
    d_glue: { who: 'deduce', title: '强力胶和清除剂对上了', text: '推论：地下室里粘东西用的强力胶，清除剂（卸甲油同配方）就在董欣车里', sus: { dong: 1.5 } },
    d_collar: { who: 'deduce', title: '勒在她脖子上的是董欣家的狗项圈', text: '推论：勒在她脖子上的是董欣家的狗项圈——孔眼密、能收得很紧，内侧涂过胶、粘过东西；它逼着她仰着头，一低头就出事。那天一早董欣破天荒自己遛了狗', sus: { dong: 2 } },
    d_window: { who: 'deduce', title: '窗是第二天有人回来打开的', text: '推论：窗是第二天有人回来打开的——她喊了一整天都没人听见，说明那时窗关着；后来有人戴着手套开窗，散掉屋里的药味' },
    d_return: { who: 'deduce', title: '第二天有人戴着手套回来过', text: '推论：第二天有人戴着手套、用拿走的钥匙回来过——开窗通风、挪回柜子、用小刀把细伤口连成一道、擦掉喷溅，走时又把门反锁', sus: { dong: 1.5 } },
    d_cash: { who: 'deduce', title: '拿走现金是伪装成图财', text: '推论：拿走现金是伪装成图财——只拿现金、不动银行卡，像入室抢劫；可最缺钱的赵宏那晚一直在网吧', sus: { zhao: -1.5 } },
    d_phone: { who: 'deduce', title: '赵宏遥控不了雾化器', text: '推论：赵宏遥控不了雾化器——他唯一的手机前天上午就送修了，昨天下午才取回', sus: { zhao: -1.5 } },
    d_morning: { who: 'deduce', title: '她前天早上就落到了凶手手里', text: '推论：她前天早上就落到了凶手手里——8 点前后有人上门，之后她再没回过任何消息' },
    d_feng_out: { who: 'deduce', title: '冯教授犯不着杀她', text: '推论：冯教授犯不着杀她——论文确实是偷的，可他的官司快赢了，她活着他才拿得到赔偿', sus: { feng: -1 } },
    d_motive: { who: 'deduce', title: '急着让她闭嘴的是董欣', text: '推论：急着让她闭嘴的，不是稳操胜券的冯教授，而是替男友着急的女朋友董欣', sus: { dong: 1.5, feng: -.5 } },
    d_dong: { who: 'deduce', title: '凶手是董欣', text: '推论：凶手是董欣——前天清早敲门迷晕她、绑人、套上粘了刀片的项圈、架好遥控雾化器，锁门飞去外地；23 点远程喷药，第二天回来收拾现场', sus: { dong: 4 } }
  },
  topics: [
    { id: 'morning', q: '前天早上，你在哪？' },
    { id: 'afternoon', q: '昨天下午，你在哪？' },
    { id: 'paper', q: '婷婷和冯教授论文的事，你怎么看？' }
  ],
  topicScope: {
    morning: '他本人前天早上到上午的行踪：几点在哪、做了什么、有没有去过贾婷婷家',
    afternoon: '他本人昨天下午的行踪：几点在哪、做了什么、有没有去过贾婷婷家',
    paper: '贾婷婷的毕业论文被冯教授拿去发表、她申诉、冯教授起诉她'
  },
  topicWords: { morning: /前天早上|前天上午|清早|一早|早上|上午|八点|8点|去机场|出差那天/, afternoon: /昨天下午|下午|落地|下飞机|回来以后|回来之后/, paper: /论文|申诉|官司|律师|诽谤/ },
  about: {
    'dong:feng': '老冯是我男朋友。他是个好人，被那个学生缠了一年多。',
    'dong:zhao': '不认识。',
    'dong:qian': '那个闺蜜？老冯说申诉材料都是她帮着写的。',
    'feng:dong': '小董是我女朋友，在医院做护士。前天去外地开会了。',
    'feng:zhao': '赵宏也上过我的课。别的我不了解。',
    'feng:qian': '钱心怡……申诉材料是她帮着写的。年轻人，不知道法律的分量。',
    'zhao:dong': '冯教授的女朋友？我不认识她。',
    'zhao:feng': '冯教授……婷婷的论文就是被他拿走的，我们同学都知道。',
    'zhao:qian': '心怡是婷婷最好的朋友，一直在帮她写申诉。她不可能害婷婷。',
    'qian:dong': '冯教授的女朋友？我只听婷婷提过一次，说是个护士。',
    'qian:feng': '他偷了婷婷的论文，还反过来告她！',
    'qian:zhao': '他老找婷婷借钱……可他不至于。'
  },
  ans: {
    dong: {
      where: [{ kind: 'truth', say: '前天夜里 23 点我在外地的会议酒店，前台和同事都能作证。几百公里，你们自己算。', reveal: ['f_dong_hotel'] }],
      morning: [
        { when: P => P.has('f_dong_lie') && (P.brk('dong', 'morning') || P.has('f_zhao_car')), kind: 'lie', say: '……行，前天早上 8 点我是顺路在她家门口停了一下，想劝她别再闹了。她没开门，我就走了，直接去的机场。', reveal: ['f_dong_crack'] },
        { kind: 'lie', say: '前天早上 8 点我已经在去机场的路上了，这两天我根本没去过贾婷婷家。', reveal: ['f_dong_lie'] }
      ],
      afternoon: [
        { when: P => P.has('f_dong_back') && P.any('d_collar', 'd_blade2', 'd_glue'), kind: 'crack', say: '（她盯着桌上的东西，脸色一点点白下去）……你们想怎么写就怎么写吧。我没什么要说的了。' },
        { when: P => P.has('f_dong_home') && (P.brk('dong', 'afternoon') || P.any('d_return', 'd_window')), kind: 'lie', say: '……好，昨天下午 3 点我是回去过，想再跟她谈谈。门没锁，我下去一看，她已经死了。我怕说不清，就走了——人不是我杀的。', reveal: ['f_dong_back'] },
        { kind: 'lie', say: '昨天下午 1 点 40 落地，我直接开车回了家，一直没出门。', reveal: ['f_dong_home'] }
      ],
      saw: [
        { when: P => P.has('f_dong_back'), kind: 'lie', say: '我回去那会儿，街上没什么人。我什么人都没看见。' },
        { when: P => P.has('f_dong_crack'), kind: 'lie', say: '我说了，我只在门口停了一下，没见着什么人。' },
        { kind: 'lie', say: '前天一早我就去机场了，她家附近什么人我都没见过。', reveal: ['f_dong_lie'] }
      ],
      victim: [{ kind: 'lie', say: '她是老冯的学生，我见过几次。她一直在网上抹黑老冯。' }],
      paper: [{ kind: 'lie', say: '论文是老冯的心血，她就是想讹钱。' }]
    },
    feng: {
      where: [{ kind: 'truth', say: '前天晚上 20 点以后我一直在家，小区监控能查。', reveal: ['f_feng_home'] }],
      morning: [{ kind: 'truth', say: '前天上午我在学校。10 点 50 给小董打了个电话——律师刚来消息，说官司稳赢，我让她别再为这事操心。', reveal: ['f_feng_call'] }],
      afternoon: [{ kind: 'truth', say: '昨天下午我在学校办公室，同事都在。' }],
      saw: [{ kind: 'truth', say: '我这两天在学校和家，两点一线，没去过她那一带。' }],
      victim: [{ kind: 'evade', say: '她曾经是我最好的学生。后来……我们之间有些分歧。' }],
      paper: [{ when: P => P.brk('feng', 'paper'), kind: 'truth', say: '……论文是她写的。可我已经在走法律途径了，官司赢了她得赔我钱——她活着对我才有用。', reveal: ['f_feng_conf'] },
        { kind: 'evade', say: '这件事已经进入法律程序，我不便多谈。' }]
    },
    zhao: {
      where: [{ kind: 'truth', say: '前天晚上 22 点我就跟王冲在网吧了，一直打到凌晨 2 点。王冲，你自己说！', reveal: ['f_zhao_night'] }],
      morning: [{ kind: 'truth', say: '前天早上 8 点我去婷婷家想借钱，在她家门口看见一辆白车，下来个女的，拎着个大包往门口走。我没好意思过去，就走了，上午把手机拿去送修了。', reveal: ['f_zhao_car'] }],
      afternoon: [{ kind: 'truth', say: '昨天下午我去修理店取手机，然后回家睡觉。' }],
      saw: [{ kind: 'truth', say: '前天早上 8 点我想去找婷婷借钱，在她家门口看见一辆白车，下来个女的，拎着个大包往门口走。我没敢过去，就走了。', reveal: ['f_zhao_car'] }],
      victim: [{ kind: 'truth', say: '同学。她人好，借过我好几次钱，从来不催。' }],
      paper: [{ kind: 'truth', say: '冯教授偷她论文的事，我们同学都知道。' }]
    },
    qian: {
      where: [{ kind: 'truth', say: '前天夜里 23 点我一个人在家改申诉书，没人能证明。', reveal: ['f_qian_night'] }],
      morning: [{ kind: 'truth', say: '前天早上我在公司。九点多给她发了改好的稿子，她一直没回……我还以为她在忙店里的事。' }],
      afternoon: [{ kind: 'truth', say: '昨天下午我去她店里，店没开门，我就坐公交往她家赶。3 点 40 左右在街口下车，看见一辆白车从她家那边开出来。我敲门、打电话都没人应，等到 18:20 叫了开锁的。地下室的窗开着，屋里一股怪味。', reveal: ['f_qian_car', 'f_qian_found'] }],
      saw: [{ kind: 'truth', say: '昨天下午 3 点 40 左右，我在婷婷家那条街口下公交，看见一辆白车从她家那边开出来。', reveal: ['f_qian_car'] }],
      victim: [{ kind: 'truth', say: '她是我最好的朋友。我一直在帮她写申诉。' }],
      paper: [{ kind: 'truth', say: '那篇论文每一个字都是婷婷写的！冯教授还反过来告她诽谤。' }]
    }
  },
  show: {
    dong: {
      c_mist: { say: '……那台浇水器前两天拆下来洗了，还没装回去。里面装的什么，你们问保姆。' },
      c_collar: { say: '狗项圈而已。我家狗戴了好几年了。' },
      c_trunk: { say: '我是护士，车里有刀片很正常。卸甲油是我自己用的。打火机？机场没收的，我顺手捡的。' },
      c_ticket: { say: '行程单上写得清清楚楚，前天夜里我在外地。' },
      c_bg: { say: '我有车、养狗，犯法吗？' },
      c_door: { say: '她家的钥匙？我从来就没有。' },
      c_chat: { say: '她开门见了谁，我怎么知道？' },
      c_winframe: { say: '擦过的窗户也算证据？' },
      d_remote: { say: '你们编故事的本事真不小。' },
      f_zhao_car: { say: '……', brk: ['morning'], when: P => P.has('f_dong_lie') && !P.has('f_dong_crack') },
      f_qian_car: { say: '……', brk: ['afternoon'], when: P => P.has('f_dong_home') && !P.has('f_dong_back') },
      d_return: { say: '……', brk: ['afternoon'], when: P => P.has('f_dong_home') && !P.has('f_dong_back') }
    },
    feng: {
      c_fpaper: { say: '……', brk: ['paper'] },
      c_thesis: { say: '……', brk: ['paper'] },
      c_lawyer: { say: '律师说得很清楚，这官司我稳赢。我何必冒这个险？' },
      c_fcall: { say: '我给小董打电话，是让她别替我操心。这有什么问题？' },
      d_motive: { say: '小董？……你们别乱说。她脾气是急，可她是护士，是救人的。' }
    },
    zhao: {
      c_wallet: { say: '我是缺钱，可我从来没拿过她一分不还的！' },
      c_phone: { say: '对，前天上午就送修了，我就这一部手机。' },
      c_game: { say: '王冲，你说句话啊！那晚我一直坐你旁边。' },
      c_loan: { say: '……催债的天天打电话，我知道这看着不好。可婷婷借我的钱，我都记着账，一分没想赖。' },
      c_bg: { say: '网贷是我自己作的孽，跟婷婷没关系。' },
      f_dong_frame: { say: '我那晚一直在网吧，王冲能作证，网吧也有监控。' }
    },
    qian: {
      c_door: { say: '我来的时候门锁得死死的，敲了半天没人应。' },
      c_window: { say: '我进去的时候地下室的窗就开着，一股说不上来的怪味。' },
      c_draft: { say: '第七稿……她一直没回我。我还以为她生我气了。' },
      c_chat: { say: '这是她最后一条消息。我那会儿没多想……要是我当时打个电话就好了。' },
      c_receipt: { say: '开锁师傅说，锁是从外面用钥匙锁上的，锁得好好的。' },
      c_thesis: { say: '我手里有她的初稿，每一页都有日期。' },
      c_lawyer: { say: '他还有脸告婷婷诽谤？！' }
    }
  },
  contra: [
    { a: 'f_dong_lie', b: 'f_zhao_car', who: 'dong', add: 2.5, by: ['zhao', 'qian'], say: '前天早上 8 点，婷婷家门口停着一辆白车，下来个拎大包的女的——你那会儿真在去机场的路上？' },
    { a: 'f_dong_crack', b: 'c_chat', who: 'dong', add: 2, by: ['qian', 'zhao'], say: '8 点 02 分婷婷还给我发消息，说有人按门铃、她去开门——你说她没开门？' },
    { a: 'f_dong_home', b: 'f_qian_car', who: 'dong', add: 2, by: ['qian', 'zhao'], say: '昨天下午 3 点 40，我在街口看见一辆白车从婷婷家那边开出来——你不是落地就回家了吗？' },
    { a: 'f_dong_back', b: 'c_door', who: 'dong', add: 2, by: ['qian', 'zhao'], say: '门没锁？我来的时候门是锁着的，钥匙也不见了——你走的时候，拿什么锁的门？' },
    { a: 'f_dong_back', b: 'c_receipt', who: 'dong', add: 1, by: ['qian', 'zhao'], say: '开锁师傅说了，大门是从外面用钥匙反锁了两圈的——“门没锁”？' },
    { a: 'f_dong_back', b: 'c_trunk', who: 'dong', add: 1.5, by: ['zhao', 'qian'], say: '只是“怕说不清”，用得着戴手套、再把手套烧掉吗？' }
  ],
  links: [
    { a: 'c_autopsy', b: 'c_chair', reveal: ['d_bound'] },
    { a: 'c_bg', b: 'c_autopsy', reveal: ['d_ring'] },
    { a: 'c_spray', b: 'c_autopsy', reveal: ['d_spray'] },
    { a: 'c_autopsy', b: 'c_knife', reveal: ['d_blade'] },
    { a: 'c_knife', b: 'd_spray', reveal: ['d_blade'] },
    { a: 'd_bound', b: 'f_dong_hotel', reveal: ['d_delay'] },
    { a: 'd_bound', b: 'f_feng_home', reveal: ['d_delay'] },
    { a: 'd_bound', b: 'c_game', reveal: ['d_delay'] },
    { a: 'c_cabinet', b: 'c_spray', reveal: ['d_cabinet'] },
    { a: 'c_cabinet', b: 'd_spray', reveal: ['d_cabinet'] },
    { a: 'c_cabinet', b: 'c_mist', reveal: ['d_remote'] },
    { a: 'd_cabinet', b: 'c_mist', reveal: ['d_remote'] },
    { a: 'd_delay', b: 'c_mist', reveal: ['d_remote'] },
    { a: 'c_autopsy', b: 'c_mist', reveal: ['d_remote'] },
    { a: 'f_dong_hotel', b: 'c_mist', reveal: ['d_remote'] },
    { a: 'c_trunk', b: 'c_autopsy', reveal: ['d_blade2'] },
    { a: 'c_trunk', b: 'd_blade', reveal: ['d_blade2'] },
    { a: 'c_trunk', b: 'c_chair', reveal: ['d_glue'] },
    { a: 'c_trunk', b: 'c_collar', reveal: ['d_glue'] },
    { a: 'c_trunk', b: 'c_glue', reveal: ['d_glue'] },
    { a: 'c_collar', b: 'd_ring', reveal: ['d_collar'] },
    { a: 'c_collar', b: 'd_bound', reveal: ['d_collar'] },
    { a: 'c_collar', b: 'd_blade2', reveal: ['d_collar'] },
    { a: 'c_collar', b: 'c_glue', reveal: ['d_collar'] },
    { a: 'c_window', b: 'f_qian_found', reveal: ['d_window'] },
    { a: 'c_window', b: 'd_bound', reveal: ['d_window'] },
    { a: 'c_window', b: 'c_winframe', reveal: ['d_window'] },
    { a: 'c_door', b: 'c_trunk', reveal: ['d_return'] },
    { a: 'c_door', b: 'f_qian_car', reveal: ['d_return'], by: ['qian', 'zhao'] },
    { a: 'c_door', b: 'd_window', reveal: ['d_return'] },
    { a: 'c_door', b: 'c_receipt', reveal: ['d_return'] },
    { a: 'c_winframe', b: 'c_trunk', reveal: ['d_return'] },
    { a: 'c_winframe', b: 'c_door', reveal: ['d_return'] },
    { a: 'c_wallet', b: 'c_game', reveal: ['d_cash'] },
    { a: 'c_wallet', b: 'f_zhao_night', reveal: ['d_cash'] },
    { a: 'c_phone', b: 'd_remote', reveal: ['d_phone'] },
    { a: 'c_phone', b: 'c_mist', reveal: ['d_phone'] },
    { a: 'c_chat', b: 'f_zhao_car', reveal: ['d_morning'] },
    { a: 'c_draft', b: 'f_zhao_car', reveal: ['d_morning'] },
    { a: 'c_chat', b: 'c_door', reveal: ['d_morning'] },
    { a: 'c_lawyer', b: 'c_thesis', reveal: ['d_feng_out'] },
    { a: 'c_lawyer', b: 'f_feng_conf', reveal: ['d_feng_out'] },
    { a: 'c_lawyer', b: 'c_fcall', reveal: ['d_feng_out'] },
    { a: 'd_feng_out', b: 'd_remote', reveal: ['d_motive'] },
    { a: 'd_feng_out', b: 'c_fcall', reveal: ['d_motive'] },
    { a: 'f_zhao_car', b: 'c_bg', brk: { dong: ['morning'] } },
    { a: 'c_ticket', b: 'f_qian_car', brk: { dong: ['afternoon'] } },
    { a: 'd_remote', b: 'd_collar', reveal: ['d_dong'], say: false },
    { a: 'd_remote', b: 'd_return', reveal: ['d_dong'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['qian', 'zhao'], say: '她被绑在地下室那么久……喊了也没人听见吗？' },
    { id: 'o2', who: 'zhao', say: '法医说是 23 点。那会儿我跟王冲在网吧，他最清楚。' },
    { id: 'o3', who: ['qian', 'zhao'], say: '钱包里只少了现金，银行卡都在……像是图财？' },
    { id: 'o4', who: ['qian', 'zhao'], ask: { to: 'dong', topic: 'morning' } },
    { id: 'p0', r: 2, who: ['qian', 'zhao'], ask: { to: 'dong', topic: 'afternoon' } },
    { id: 'p1', r: 2, when: P => P.has('c_fpaper') && !P.brk('feng', 'paper'), who: ['qian', 'zhao'], show: { to: 'feng', id: 'c_fpaper' } },
    { id: 'p2', r: 2, when: P => P.has('d_remote') && P.any('d_collar', 'd_return') && !P.has('d_dong'), who: ['qian', 'zhao'], say: '你人在外地，手却伸到了婷婷的地下室——董欣，是你按的那个开关。', reveal: ['d_dong'] }
  ],
  rebut: [
    { cut: 'd_remote', say: '23 点我在外地的酒店，几百公里远！我怎么杀人？', counter: '雾化器一个手机就能开，你在哪儿都一样。', counterWhen: P => P.has('c_mist'), counterBy: ['qian', 'zhao'] },
    { cut: 'd_collar', say: '我家狗的项圈，跟她有什么关系？', counter: '内侧的胶和白狗毛，对得上她脖子那圈压痕；那天早上你还破天荒自己遛了狗。', counterWhen: P => P.has('c_autopsy'), counterBy: ['qian', 'zhao'] },
    { cut: 'd_return', say: '钥匙、手套，哪样写着我的名字？烧手套？我是护士，处理用过的手套不行吗？', counter: '那团手套是在你车里烧的，打火机还是机场安检没收的——处理医疗垃圾，用得着这样？', counterWhen: P => P.has('c_trunk'), counterBy: ['qian', 'zhao'] }
  ],
  frame: { say: '现金没了，那就是图财。她那些同学里，不是有个欠了一屁股网贷的吗？', reveal: ['f_dong_frame'], push: { zhao: 2 } },
  hintLast: '23 点人人都可能不在场。别盯着 23 点了——看看前天早上和昨天下午，谁到过她家，谁的东西出现在地下室。',
  questions: [
    { q: '贾婷婷的致命伤是什么造成的？', opts: ['项圈上粘着的手术刀片刺穿颈动脉', '厨房那把小刀', '被项圈勒死', '麻醉剂过量'], a: 0 },
    { q: '凶手 23 点人在外地，是怎么动的手？', opts: ['用手机遥控雾化器喷麻醉剂，她一睡着低头，刀片就扎了进去', '雾化器设了定时，到点自动喷毒气把她毒死', '冯教授在本市替她动的手', '她半夜飞回来亲自动的手'], a: 0 },
    { q: '贾婷婷是什么时候落到凶手手里的？', opts: ['前天早上 8 点前后，她自己开的门', '前天夜里 22 点', '昨天下午', '前天傍晚'], a: 0 },
    { q: '她脖子上那道长刀口是怎么回事？', opts: ['凶手第二天回来用厨房小刀割的，为了盖住刀片的细伤口', '就是致命伤', '凶手想伪装成自杀', '钱心怡发现时碰的'], a: 0 },
    { q: '地上的血为什么被擦过？', opts: ['为了破坏动脉喷溅的形状', '凶手自己受了伤', '为了擦掉脚印', '钱心怡发现时擦的'], a: 0 },
    { q: '凶手为什么锁门、带走钥匙？', opts: ['怕有人误闯进来把她救下，第二天自己还要回来收拾', '为了偷屋里的东西', '为了嫁祸给有钥匙的人', '门是婷婷自己锁的'], a: 0 },
    { q: '钱包里的现金为什么不见了？', opts: ['伪装成图财的入室抢劫，把人往缺钱的人身上引', '赵宏偷的', '婷婷自己花掉了', '开锁师傅拿的'], a: 0 },
    { q: '冯教授在这件事里是什么角色？', opts: ['偷了她的论文还起诉她，但她活着对他更有利，他没有动手', '幕后指使董欣', '帮董欣布置了现场', '和这件事毫无关系'], a: 0 },
    { q: '董欣为什么要杀贾婷婷？', opts: ['替男友冯教授除掉追着论文不放的人', '为了钱', '情杀', '冯教授指使的'], a: 0 }
  ],
  sides: {},
  timeline: [
    ['前天 07:00', '破天荒自己出门遛狗，带走项圈', '—', '—', '—', '—'],
    ['前天 08:00', '在她家门口按门铃，婷婷一开门就喷麻醉剂', '—', '来借钱，看见门口的白车和拎大包的女人，没敢过去', '—', '08:02 给钱心怡发消息说有人按门铃；开门后被迷晕'],
    ['前天 08:30', '把餐椅粘死在地下室，绑人；等她醒来套上粘了刀片的项圈，把柜子拖到身边架好雾化器；关窗、锁门、带走钥匙', '—', '—', '—', '被绑在地下室，项圈逼她仰着头'],
    ['前天 上午', '开车去机场，11:20 起飞', '10:50 给董欣打电话：律师说官司稳赢', '把手机送修', '09:12 给婷婷发稿子，没回', '挣扎、呼救，窗关着，没人听见'],
    ['前天 23:00', '在外地酒店，用手机远程喷出麻醉剂', '在家（监控）', '和王冲在网吧', '一个人在家改申诉书', '睡着低头，刀片刺穿颈动脉'],
    ['昨天 13:40', '落地', '—', '—', '—', '—'],
    ['昨天 15:00', '戴手套用钥匙开门，屏住气开窗通风、挪回柜子、取下项圈，用厨房小刀把伤口连成一道，擦掉喷溅，拿走现金，反锁大门离开', '在学校', '取回手机', '15:40 在街口看见白车开出', '—'],
    ['昨天 傍晚', '在车里用卸甲油洗掉刀片上的胶，烧掉手套，项圈给狗戴回去', '—', '—', '敲门打电话没人应，18:20 叫开锁师傅，发现婷婷', '—']
  ],
  endings: {
    dong: { title: '天黑请闭眼', text: '上飞机前，老冯打来电话，语气轻松：律师说官司稳赢，那个学生只会赔钱，翻不了身。\n\n她握着手机，屏幕上就是那个开关。地下室里的人已经绑了三个钟头——现在放手，她就是入室绑架。她没有回头。\n\n天黑请闭眼。地下室里的人撑了一整天没敢合眼，最后还是闭上了。\n\n董欣被带走那天，那只萨摩耶还戴着那个项圈。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n董欣的不在场证明无懈可击：几百公里外的酒店，前台和同事都能作证。她家阳台上的雾化器，重新接回了花盆。' },
    none: { title: '悬案', text: '你们没有给出答案。\n\n婷婷的宠物店转让了。地下室的门，再也没有人打开过。' }
  },
  epilogues: [
    { role: 'dong', text: G => G.verdict === 'dong' ? '董欣：以故意杀人罪受审。法庭上她只说了一句：“我只是想让他睡个安稳觉。”' : '董欣：她照常上班。只是从那以后，她再也没自己遛过狗。' },
    { role: 'feng', text: G => G.pub.includes('f_feng_conf') ? '冯教授：学术不端被查实，撤稿、解聘。他终于承认那篇论文不是他的。' : '冯教授：他撤回了起诉。论文的署名，一个字也没改。' },
    { role: 'zhao', text: () => '赵宏：他找了份夜班工作。婷婷借给他的钱，他一笔一笔还进了她的宠物店，交给了接手的人。' },
    { role: 'qian', text: () => '钱心怡：她把第七稿申诉书和那篇论文的手稿复印件，一起寄到了学校学术委员会。' }
  ],
  secrets: [
    { words: ['论文是她写的', '是她写的'], ok: ['c_thesis', 'c_fpaper', 'f_feng_conf'] },
    { words: ['雾化', '浇水器', '遥控'], ok: ['c_mist', 'd_remote'] },
    { words: ['麻醉'], ok: ['c_autopsy', 'c_mist', 'd_remote'] },
    { words: ['萨摩耶'], ok: ['c_bg', 'c_collar'] },
    { words: ['项圈', '遛狗'], ok: ['c_collar', 'd_ring', 'd_collar'] },
    { words: ['刀片', '手术刀'], ok: ['c_trunk', 'd_blade2'] },
    { words: ['卸甲油', '打火机', '手套'], ok: ['c_trunk', 'c_winframe', 'd_return', 'd_window'] },
    { words: ['钥匙'], ok: ['c_door', 'c_receipt'] },
    { words: ['白车', '白色'], ok: ['f_zhao_car', 'f_qian_car', 'c_bg'] },
    { words: ['送修', '修理'], ok: ['c_phone'] },
    { words: ['第七稿'], ok: ['c_draft'] },
    { words: ['门铃'], ok: ['c_chat'] },
    { words: ['阳台'], ok: ['c_mist'] }
  ],
  confess: /(?<!不)是我(杀|害|按|喷|套|粘|绑|干)|(?<!不是)我(杀了|害死|下的手|干的)|(?<!不)人是我|开关是我|项圈是我|刀片是我/
});
