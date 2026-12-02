/* 《诛心太平间》：原文 text/zx_*.txt。简写格式（05_lite.js 编译）。
   2018 年 2 月 3 日夜，健康医院新上任的甄主任死在停尸间，心脏被挖走。五个人当晚都动过手脚，只有一刀是致命的。 */
SC_ORDER.push('zhuxin');
defineScript({
  id: 'zhuxin', title: '诛心太平间', sub: '医院挖心案', minutes: '45–60 分钟', crimeWord: '杀死甄主任的凶手',
  killerQ: '谁刺出了致命的那一刀？',
  blurb: '2018 年 2 月 3 日晚 11 点 10 分，健康医院报警：新上任的甄主任横尸停尸间，胸口被剖开，心脏不翼而飞。那天夜里，五个人先后去过二楼——有人下毒，有人下药，有人动刀，有人挖心，有人拖尸。只有一个人刺出了致命的一刀，也只有那个人会说谎。',
  victim: '甄主任', victimId: 'zhen', victimAlias: ['甄医生'], killer: 'wei', suspects: ['ke', 'bai', 'pan', 'wang', 'wei'],
  bg: 'zx_bg', truth: 'zx_truth',
  whereQ: '2 月 3 日晚上你在哪？几点去过哪里？', sawQ: '那天晚上你在医院看到或听到过什么？', victimQ: '你和甄主任是什么关系？',
  detTitle: '市局刑警', detBook: '你是市局刑警。\n\n2 月 3 日晚 11 点 10 分，健康医院值班护士报警：心外科新上任的甄主任死在二楼走廊尽头的停尸间里，胸口被剖开，心脏不见了。\n\n医院二楼是办公区：甄主任、潘副院长、柯会计的办公室都在这一层，走廊一头是杂物室，一头是停尸间。上二楼有两个楼梯，西侧那个早就废弃不用。一楼是前台和护士休息室。大楼后面有一栋独立的供电房。\n\n五个人当晚都和甄主任有牵扯。只有凶手会说谎——其他人或许做过见不得人的事，会隐瞒，但不会编造。\n\n注意：挖心的、拖尸的、下毒的，不一定就是杀人的。',
  roles: {
    ke: { name: '柯会计', seal: '柯', title: '健康医院的会计', color: '#4a5d7a', book: 'zx_ke', alias: ['会计', '柯'],
      intro: '我是医院的会计，姓柯。甄主任的事……我也是刚听说。器材费那件事大家可能都知道了，我是被冤枉的。',
      voice: '老实巴交的中年会计，说话吞吞吐吐，紧张时搓手，提到贾医生会突然激动', dodge: ['这个……我不太清楚。', '我就是个会计，这些事我不懂。'] },
    bai: { name: '白患者', seal: '白', title: '刚出院的心脏病患者', color: '#5c6f7a', book: 'zx_bai', alias: ['患者', '病人', '白'],
      intro: '我叫白患者，以前在这儿住过院，心脏不好。手术被取消以后，我就出院了。甄主任……我不想多说他。',
      voice: '病弱的年轻人，脸色苍白，说话平静克制，提到魏女儿时会护着她', dodge: ['我身体不好，那天在家休息。', '这个我不想说。'] },
    pan: { name: '潘副院长', seal: '潘', title: '健康医院副院长', color: '#6b4a2f', book: 'zx_pan', alias: ['副院长', '院长', '潘'],
      intro: '我是这家医院的副院长。出了这种事，医院有责任配合调查。不过我先说清楚：甄主任的事，和我没有关系。',
      voice: '圆滑的中年领导，打官腔，爱说“我们医院”，被逼急了会冒汗、语气发硬', dodge: ['这个问题，我看没有必要回答。', '我是副院长，这些具体的事我不过问。'] },
    wang: { name: '王护士', seal: '王', title: '当晚值班的护士', color: '#8a4a6a', book: 'zx_wang', alias: ['护士', '王'],
      intro: '我是王护士，那天晚上我在前台值班。人是我发现的，警也是我报的。',
      voice: '年轻护士，说话利落、带点冷淡，心思重，被问到贾医生会沉默一下', dodge: ['我在值班，别的不清楚。', '这是我的私事。'] },
    wei: { name: '魏女儿', seal: '魏', title: '甄主任的继女，医学院学生', color: '#a04848', book: 'zx_wei', alias: ['女儿', '继女', '小魏', '魏'],
      intro: '我是魏女儿，甄主任是我继父。那天晚上我给他送过饭。我……我不知道怎么会这样。',
      voice: '十八岁的女学生，说话轻声细气、显得害怕，提到继父时语气发冷', dodge: ['我不知道……', '我不想说这个。'] }
  },
  planCaption: '健康医院二楼及周边 · 2 月 3 日夜',
  plan: { walls: [[.03, .38, .97, .38], [.03, .56, .97, .56]],
    rects: [[.03, .1, .15, .28, '杂物室'], [.19, .1, .23, .28, '甄主任办公室'], [.43, .1, .19, .28, '潘副院长办公室'], [.63, .1, .19, .28, '柯会计办公室'], [.83, .1, .14, .28, '停尸间'],
      [.03, .56, .15, .17, '西楼梯（废弃）'], [.45, .56, .12, .16, '楼梯'], [.03, .76, .3, .2, '一楼 前台 · 休息室 · 手术室'], [.36, .76, .18, .2, '医院外垃圾桶'], [.57, .76, .18, .2, '供电房（楼后）'], [.78, .76, .19, .2, '商场垃圾桶']],
    labels: [[.5, .47, '二 楼 走 廊', 16]] },
  spots: { c_storage: [.105, .25], c_cup: [.26, .21], c_knife: [.35, .31], c_morgue: [.9, .25], c_stairs: [.105, .67], c_or: [.18, .89], c_heart: [.45, .89], c_power: [.66, .89], c_trash: [.875, .89] },
  clues: {
    c_cup: { r: 1, title: '半杯水', text: '甄主任办公桌上有半杯水，检测出微量慢性毒药和强效安眠药的成分。' },
    c_knife: { r: 1, title: '桌下的手术刀', text: '办公桌和椅子之间的地上有一滩血迹。桌子下有一把手术刀，刀上有些血迹。死者手上有一处刀伤，与这把手术刀吻合。' },
    c_or: { r: 1, title: '手术室记录', text: '医院手术室 18:20 的记录显示：丢了一把手术刀。' },
    c_stairs: { r: 1, title: '西侧楼梯', text: '废置的西侧楼梯上有新留下的脚印，是男人的脚印。' },
    c_storage: { r: 1, title: '杂物室', text: '走廊尽头的杂物室里有一套丢弃不久的手术服，上面有男人的脚印。还有一把散发着血腥味的拖把。' },
    c_trash: { r: 1, title: '商场附近的垃圾桶', text: '商场附近的垃圾桶里找到一套黑色血衣和一把匕首。匕首与死者胸腔四壁的伤口吻合。' },
    c_power: { r: 1, title: '供电房', text: '医院大楼后面的独栋供电房里，通往二楼的电线被整齐地切断了。二楼没有病人，停电不会被紧急修复。' },
    c_heart: { r: 1, title: '垃圾桶里的心脏', text: '医院外的垃圾桶里，一个黑色塑料袋装着死者的心脏。心脏上有一个手术刀造成的伤口。检验报告：死因正是这个细小的伤口——伤口非常薄，出血量也不大。' },
    c_morgue: { r: 1, title: '停尸间', text: '死者躺在二楼走廊尽头的停尸间里，胸口被剖开，心脏被取走。停尸间平时上锁。' },

    c_ke_cut: { r: 2, owner: 'ke', title: '柯会计的手', text: '柯会计右手食指根部有一道细细的刀伤。', sus: { ke: 2 } },
    c_ke_call: { r: 2, owner: 'ke', title: '传唤书和通话记录', text: '柯会计办公室有一份法院传唤书，事由是挪用医院器材费，金额 80 万。他的手机显示 2 月 3 日上午曾与死者通话。', sus: { ke: 1 } },
    c_ke_report: { r: 2, owner: 'ke', title: '毒药检验报告', text: '柯会计的文件夹里有一份检验报告：送检的结晶体是慢性毒药，长期服用一个月可导致心脏衰竭。他的手机里还有几张偷拍贾医生的照片。' },
    c_ke_pen: { r: 2, owner: 'ke', title: '兔子钢笔', text: '柯会计桌上有一支贴着兔子贴纸的钢笔，笔的内壳上刻着很细的署名：妹·王护士。' },
    c_pan_money: { r: 2, owner: 'pan', title: '潘副院长的账户', text: '账户里有两笔大额进账：50 万、80 万；一笔转出：50 万。他电脑里的心外科账目显示，器材费被挪用了 80 万。', sus: { pan: .5 } },
    c_pan_rec: { r: 2, owner: 'pan', title: '甄主任保险柜里的录音笔', text: '甄主任保险柜里有一支录音笔，录的是潘副院长和买家做器官交易。潘副院长的文件夹里还有一份贾医生的死亡报告：死因是慢性中毒导致心脏衰竭。', sus: { pan: 1 } },
    c_pan_keys: { r: 2, owner: 'pan', title: '一串钥匙', text: '潘副院长身上有医院二楼所有房间的钥匙——包括停尸间。', sus: { pan: .5 } },
    c_pan_knife: { r: 2, owner: 'pan', title: '潘副院长的手术刀', text: '潘副院长身上有一把手术刀，和现场桌下那把是同一型号。', sus: { pan: 1 } },
    c_pan_door: { r: 2, owner: 'pan', title: '办公室门口', text: '潘副院长办公室门口有一点点很难发现的血迹。', sus: { pan: .5 } },
    c_wei_family: { r: 2, owner: 'wei', title: '撕碎的照片和欠条', text: '魏女儿的抽屉里有一张撕碎的照片，是甄主任和魏母的合照。一本书里夹着许多欠条，借款人甄主任、欠款人魏女儿，总计 10 万左右。', sus: { wei: 1 } },
    c_wei_knife: { r: 2, owner: 'wei', title: '包里的手术刀', text: '魏女儿包里有一把手术刀，和现场桌下那把是同一型号。', sus: { wei: 1.5 } },
    c_wei_sleeve: { r: 2, owner: 'wei', title: '衣袖上的血', text: '魏女儿的衣袖上有一滴圆形的血迹。', sus: { wei: 1.5 } },
    c_wei_nail: { r: 2, owner: 'wei', title: '指甲缝', text: '魏女儿的指甲缝里检测出了强效安眠药。', sus: { wei: 1.5 } },
    c_wei_taxi: { r: 2, owner: 'wei', title: '打车记录', text: '魏女儿的手机显示，当晚 20 点打车去了医院。本子上写满了白患者的名字，画了许多爱心。' },
    c_bai_contracts: { r: 2, owner: 'bai', title: '器官交易合同', text: '白患者家里有潘副院长和所有器官买家的交易合同，买家里有甄主任，也有白父。还有一份白父的死亡报告：死因脑溢血。', sus: { bai: 1, pan: 1 } },
    c_bai_pi: { r: 2, owner: 'bai', title: '私家侦探的资料', text: '白患者请私家侦探调查过甄主任：他造成多起医疗事故，都侥幸逃脱制裁，其中一名受害者是魏女儿的生父。', sus: { bai: 1, wei: 1 } },
    c_bai_call: { r: 2, owner: 'bai', title: '20:40 的电话', text: '白患者手机里有当晚 20:40 的通话记录，对方是黑市卖家，买了什么查不出来。', sus: { bai: 1.5 } },
    c_bai_torch: { r: 2, owner: 'bai', title: '手电筒', text: '白患者随身带着一个手电筒。他家里还有一些处方镇静药，经查是医院丢失的那批。', sus: { bai: 1 } },
    c_wang_poison: { r: 2, owner: 'wang', title: '抽屉里的毒药', text: '王护士的抽屉里有一袋慢性毒药，长期服用一个月左右可导致心脏衰竭。', sus: { wang: 2 } },
    c_wang_msg: { r: 2, owner: 'wang', title: '1 月 30 日的短信', text: '王护士手机里有 1 月 30 日晚上甄主任发来的信息：她和潘副院长约会的照片，还有她倒卖医院药品的记录。', sus: { wang: 1, pan: .5 } },
    c_wang_coat: { r: 2, owner: 'wang', title: '带血的白大褂', text: '王护士休息室里有一件衣角沾了血迹的白大褂。前台有一个手电筒。', sus: { wang: 1 } }
  },
  facts: {
    f_ke_home: { who: 'ke', text: '柯会计：18:30 下班，在前台碰见王护士，之后就回家了' },
    f_ke_or: { who: 'ke', t: '18:00', text: '柯会计：18:00 穿手术服混进手术室偷了一把手术刀，18:20 把手术服扔进二楼杂物室', sus: { ke: 1 } },
    f_ke_2110: { who: 'ke', t: '21:10', text: '柯会计：21:10 到甄主任办公室，一个女孩坐在里面，甄主任在吃饭盒里的饭，见我来了就让女孩先回家' },
    f_ke_fight: { who: 'ke', t: '21:20', text: '柯会计：21:20 趁他不备想用手术刀刺他，被他用手握住刀刃夺了过去，我食指根部被划伤，慌忙逃走', sus: { ke: 1 } },
    f_ke_mall: { who: 'ke', t: '22:25', text: '柯会计：21:25 离开医院去商场逛了一小时；22:25 看见刚才甄主任办公室里那个女孩走进商场洗手间' },
    f_ke_hear: { who: 'ke', text: '柯会计：1 月 26 日在潘副院长门外偷听到，潘说他知道贾医生是怎么死的、知道甄挪了器材费栽赃给会计；甄说钱最后进了潘的腰包' },
    f_ke_motive: { who: 'ke', text: '柯会计：贾医生是被慢性毒药害死的，器材费也是甄挪用了嫁祸给我——我要替贾医生报仇', sus: { ke: 1 } },
    f_bai_home: { who: 'bai', text: '白患者：那天晚上我在家休息，没去医院' },
    f_bai_2040: { who: 'bai', t: '20:40', text: '白患者：20:40 到医院附近取黑市订的黑衣和匕首，远远看见魏女儿走进医院，就把交易推迟了四十分钟' },
    f_bai_cafe: { who: 'bai', t: '21:15', text: '白患者：21:15 看见魏女儿走进医院附近的咖啡厅' },
    f_bai_power: { who: 'bai', t: '21:35', text: '白患者：21:35–21:50 撬开供电房的门，用匕首割断了二楼的电线' },
    f_bai_heart: { who: 'bai', t: '22:00', text: '白患者：22:00 摸黑到甄主任办公室，他趴在桌上，地上一滩血，心口有个不明显的伤口，已经没气了；我把他拖到潘副院长门口，剖开胸口取走心脏', sus: { bai: 1 } },
    f_bai_dump: { who: 'bai', t: '22:15', text: '白患者：22:15 把装心脏的袋子扔进医院外的垃圾桶，血衣和匕首扔在商场附近' },
    f_bai_motive: { who: 'bai', text: '白患者：原本给我的心脏被甄主任用 80 万买走了，我父亲急火攻心脑溢血去世', sus: { bai: 1 } },
    f_pan_home: { who: 'pan', text: '潘副院长：18:00 和王护士做完最后一台手术就下班了，晚上没回过医院' },
    f_pan_2110: { who: 'pan', t: '21:10', text: '潘副院长：21:00 从后门进医院，走废弃的西楼梯上二楼；21:10 在甄主任门口听见柯会计在里面，就躲进了杂物室' },
    f_pan_steps: { who: 'pan', t: '21:40', text: '潘副院长：21:10–21:50 躲在杂物室里，走廊里断断续续有脚步声' },
    f_pan_found: { who: 'pan', t: '21:55', text: '潘副院长：21:55 出来时二楼已经停电；摸黑进甄主任办公室，他趴在桌上，胸口有刀伤，地上有血滴和一把带血的手术刀，人已经死了；我从西楼梯离开' },
    f_pan_move: { who: 'pan', t: '22:40', text: '潘副院长：22:40 回来找钱包，看见甄主任躺在我办公室门口、心脏被挖走；我用钥匙开了停尸间把他拖进去，用杂物室的拖把清了血迹' },
    f_pan_motive: { who: 'pan', text: '潘副院长：甄主任手里有我做器官交易的录音，一直拿它要挟我；我查出贾医生是被他下毒害死的，想拿这个反过来压他', sus: { pan: 1 } },
    f_pan_jia: { who: 'pan', text: '潘副院长：贾医生不是累死的，是被人下了慢性毒药；真正的死因报告在我手里' },
    f_wang_desk: { who: 'wang', t: '20:40', text: '王护士：一直在前台值班；18:30 看见柯会计下班；20:40 看见魏女儿拎着饭盒上楼' },
    f_wang_2145: { who: 'wang', t: '21:45', text: '王护士：21:45 到二楼转了转，路过甄主任办公室，看见他趴在桌上像是睡着了，我没进去；21:50 回一楼休息室睡觉' },
    f_wang_2300: { who: 'wang', t: '23:00', text: '王护士：23:00 闹钟响，发现二楼停电，拿手电上楼，在停尸间发现甄主任；回休息室换下蹭到血的白大褂，报了警' },
    f_wang_ke: { who: 'wang', text: '王护士：1 月 26 日看见柯会计在潘副院长办公室门口偷听，走的时候还撞了我一下' },
    f_wang_sister: { who: 'wang', text: '王护士：贾医生是我同父异母的姐姐，那支兔子钢笔是我送她的入职礼物' },
    f_wang_poison: { who: 'wang', text: '王护士：甄主任拿我和潘副院长的照片、倒卖药品的记录威胁我；我从他抽屉里拿到慢性毒药，每天往送进他办公室的水桶里打一针', sus: { wang: 1 } },
    f_wei_lie: { who: 'wei', t: '21:10', text: '魏女儿：20:45 给他送饭，21:10 柯会计来了，他让我先回家，我就直接回家了' },
    f_wei_cafe: { who: 'wei', t: '21:15', text: '魏女儿：21:10 离开后在附近咖啡店坐了一会儿，然后去商场逛了逛，再回家；没再回过医院' },
    f_wei_ke: { who: 'wei', t: '21:10', text: '魏女儿：21:10 柯会计敲门进来，脸色很难看' },
    f_wei_wang: { who: 'wei', t: '20:40', text: '魏女儿：20:40 到医院时在前台看见王护士' },
    f_wei_step: { who: 'wei', text: '魏女儿：甄主任是我继父，他打我妈妈也打我，给我的学费都要我打欠条' },
    f_wei_dad: { who: 'wei', text: '魏女儿：1 月 30 日夜里听见他亲口承认，我亲生父亲的死和他有关', sus: { wei: 1.5 } },
    f_wei_frame: { who: 'wei', t: '21:40', text: '魏女儿：我在咖啡店窗边看见白患者穿一身黑，往医院后面走' },
    d_ke_knife: { who: 'deduce', text: '推论：桌下那把手术刀是柯会计从手术室偷的；它划伤的是死者的手和柯会计自己的手指——这是一场失败的刺杀', sus: { ke: .5 } },
    d_cause: { who: 'deduce', text: '推论：致命伤是心脏上那道很薄的手术刀口；胸口那些匕首伤是死后剖心留下的——挖心的人不是凶手', sus: { bai: -2 } },
    d_bai: { who: 'deduce', text: '推论：割电线、剖心、扔心脏的都是白患者——但他 22:00 到的时候，甄主任已经死了', sus: { bai: -2 } },
    d_slow: { who: 'deduce', text: '推论：水里的慢性毒药要连服一个月才致命，不是这次的死因——下毒的人另有其人，但不是凶手', sus: { wang: -2 } },
    d_sleep: { who: 'deduce', text: '推论：水里的强效安眠药，是魏女儿藏在指甲里弹进去的——她想先把人迷倒', sus: { wei: 2 } },
    d_window: { who: 'deduce', text: '推论：21:20 甄主任还在和柯会计扭打，21:55 潘副院长进去时人已死——致命一刀在 21:25 到 21:55 之间', sus: { ke: -1.5, pan: -1 } },
    d_return: { who: 'deduce', text: '推论：下安眠药的人得等他喝下、睡着再回来；那段时间走廊里确实有人来过——魏女儿 21:25 之后回过办公室', sus: { wei: 2 } },
    d_spatter: { who: 'deduce', text: '推论：魏女儿袖子上那滴血是圆形的，是刺下去时溅上的，不是蹭上的', sus: { wei: 2 } },
    d_pan_move: { who: 'deduce', text: '推论：有人把尸体从潘副院长门口拖进上锁的停尸间、又用拖把清了血迹——只有带着二楼全部钥匙的潘副院长做得到', sus: { pan: .5 } },
    d_wang_coat: { who: 'deduce', text: '推论：王护士白大褂上的血是 23:00 在停尸间蹭的；她 21:45 只在门口看了一眼', sus: { wang: -1.5 } },
    d_wei: { who: 'deduce', text: '推论：先下安眠药、等人睡着再回来、用同型号手术刀刺进心脏、袖口溅上血——凶手是魏女儿', sus: { wei: 4 } }
  },
  topics: [{ id: 'jia', q: '你知道贾医生是怎么死的吗？' }, { id: 'knife', q: '你有没有手术刀或者刀具？' }],
  topicScope: { jia: '一月去世的贾医生：他和贾医生的关系、知不知道她其实是被毒死的', knife: '他身上、家里有没有手术刀匕首之类的刀具，从哪来、用来干什么' },
  topicWords: { jia: /贾医生|贾|姐姐|死因报告|慢性/, knife: /手术刀|刀|匕首|凶器/ },
  ans: {
    ke: {
      where: [
        { when: P => P.brk('ke', 'where'), kind: 'truth', say: '……我说。我 21:10 去了甄主任办公室，有个女孩坐在里面，他在吃饭，见我来了就让她先回家。我们谈器材费的事，21:20 我……我拿刀想捅他，被他一把攥住刀刃抢了过去，我手指也被割了。我就跑了，21:25 离开医院去商场逛了一个小时。22:25 我还看见那个女孩进了商场的洗手间。', reveal: ['f_ke_2110', 'f_ke_fight', 'f_ke_mall'] },
        { kind: 'evade', say: '我 18:30 下的班，在前台还碰到王护士了。后来就回家了。', reveal: ['f_ke_home'] }
      ],
      saw: [{ kind: 'truth', say: '1 月 26 号我去找潘副院长，在门外听见他和甄主任吵架。潘副院长说他知道贾医生是怎么死的，还说甄主任挪了器材费栽赃给我。甄主任说那些钱最后都进了潘副院长的腰包。', reveal: ['f_ke_hear'] }],
      victim: [{ when: P => P.brk('ke', 'where'), kind: 'truth', say: '我恨他。贾医生是被他毒死的，器材费也是他挪了栽到我头上。我约他晚上见面，就是想让他偿命。', reveal: ['f_ke_motive'] },
        { kind: 'evade', say: '他是心外科的主任，我管账，就是工作关系。器材费的事我是被冤枉的。' }],
      jia: [{ kind: 'truth', say: '贾医生是这世上最好的人。她死后我在她杯子里发现了结晶，拿去一验，是慢性毒药。她不是累死的。' }],
      knife: [{ when: P => P.brk('ke', 'where'), kind: 'truth', say: '那天 18:00 有台手术刚结束，我穿上手术服混进去拿了一把手术刀。我一个会计，谁会怀疑我碰过手术刀……手术服我扔在二楼杂物间了。', reveal: ['f_ke_or'] },
        { kind: 'evade', say: '我是会计，要手术刀干什么。' }],
      about_wang: [{ kind: 'truth', say: '王护士给我看过贾医生的死亡报告，上面写的是过劳。' }],
      about_pan: [{ kind: 'truth', say: '潘副院长和甄主任之间有见不得人的勾当，那天他们吵得很凶。' }]
    },
    bai: {
      where: [
        { when: P => P.brk('bai', 'where') && P.any('c_trash', 'c_heart') && P.any('c_bai_torch', 'c_bai_call', 'd_bai'), kind: 'truth', say: '……我是去过医院附近。20:40 去拿点东西，看见她……看见有人进了医院，我就把时间推迟了。别的我不想说。 我认。21:35 我撬开供电房，把二楼的电线割了。22:00 我拿着手电上楼，他趴在桌上，地上一滩血，心口有个很小的伤口——我摸了颈动脉，已经死了。我还是把他拖到潘副院长门口，剖开胸口，把心挖了出来。这种人不配有一颗健康的心。袋子扔在医院外的垃圾桶，血衣和匕首扔在商场那边。可人不是我杀的，我去的时候他已经死了。', reveal: ['f_bai_2040', 'f_bai_power', 'f_bai_heart', 'f_bai_dump'] },
        { when: P => P.brk('bai', 'where'), kind: 'crack', say: '……我是去过医院附近。20:40 去拿点东西，看见她……看见有人进了医院，我就把时间推迟了。别的我不想说。', reveal: ['f_bai_2040'] },
        { kind: 'evade', say: '那天晚上我在家休息。我这身体，还能去哪。', reveal: ['f_bai_home'] }
      ],
      saw: [{ when: P => P.brk('bai', 'saw'), kind: 'truth', say: '……好吧。21:15 我看见魏女儿走进医院附近那家咖啡厅。但她不可能做这种事，她是个好女孩。', reveal: ['f_bai_cafe'] },
        { kind: 'evade', say: '我没看见什么人。' }],
      victim: [{ when: P => P.has('c_bai_contracts'), kind: 'truth', say: '原本属于我的那颗心脏，被他花 80 万买走了。手术前三天取消，我爸急火攻心，脑溢血走了。你说我恨不恨他？', reveal: ['f_bai_motive'] },
        { kind: 'evade', say: '他是我以前的主治科室主任。我的手术被取消了。' }],
      jia: [{ kind: 'evade', say: '贾医生？我出院后才来的，不认识。' }],
      knife: [{ when: P => P.brk('bai', 'where'), kind: 'truth', say: '匕首和黑衣是我在黑市买的，20:40 那通电话就是约交易。用完我都扔在商场附近了。' },
        { kind: 'evade', say: '我一个病人，要刀干什么。' }],
      about_wei: [{ kind: 'truth', say: '她是我认识的一个好女孩。甄主任是她继父，一直欺负她。她跟这件事没关系。' }],
      about_pan: [{ kind: 'truth', say: '潘副院长收了我家 50 万买心脏，转手又卖给了出价更高的人。' }]
    },
    pan: {
      where: [
        { when: P => P.brk('pan', 'where') && P.any('c_pan_door', 'c_storage', 'd_pan_move'), kind: 'truth', say: '……我是回过医院。21:00 从后门进来，走西楼梯上去。21:10 到他门口，听见柯会计在里面，我就躲进了杂物室。里面待到 21:50，走廊里断断续续有脚步声。21:55 出来，二楼已经停电，我摸进他办公室——他趴在桌上，胸口有刀伤，地上有血和一把手术刀，人已经没了。我怕说不清，就从西楼梯走了。 我全说。22:25 我结账时发现钱包丢了，怕落在现场，22:40 又回去。结果甄主任躺在我办公室门口，胸口空了——有人要嫁祸给我！我用钥匙开了停尸间，把他拖了进去，又拿杂物室的拖把把一路的血擦干净，钱包是在杂物室找到的。', reveal: ['f_pan_2110', 'f_pan_steps', 'f_pan_found', 'f_pan_move'] },
        { when: P => P.brk('pan', 'where'), kind: 'crack', say: '……我是回过医院。21:00 从后门进来，走西楼梯上去。21:10 到他门口，听见柯会计在里面，我就躲进了杂物室。里面待到 21:50，走廊里断断续续有脚步声。21:55 出来，二楼已经停电，我摸进他办公室——他趴在桌上，胸口有刀伤，地上有血和一把手术刀，人已经没了。我怕说不清，就从西楼梯走了。', reveal: ['f_pan_2110', 'f_pan_steps', 'f_pan_found'] },
        { kind: 'evade', say: '18:00 我和王护士做完最后一台手术就下班了，晚上没回过医院。', reveal: ['f_pan_home'] }
      ],
      saw: [{ when: P => P.brk('pan', 'where'), kind: 'truth', say: '21:10 我在门口听见柯会计和甄主任在里面说话。我躲在杂物室那段时间，走廊里来来回回好几次脚步声，具体是谁我没敢看。', reveal: ['f_pan_steps'] },
        { kind: 'evade', say: '我都不在医院，能看见什么。' }],
      victim: [{ when: P => P.has('c_pan_rec'), kind: 'truth', say: '……他手里有我一段录音，一直拿它要挟我。我查到贾医生是他毒死的，本想拿这个反过来压他。', reveal: ['f_pan_motive'] },
        { kind: 'evade', say: '他是我们医院的业务骨干，工作上偶尔有分歧，很正常。' }],
      jia: [{ kind: 'truth', say: '贾医生不是过劳死。我亲自复查过，是慢性中毒。真正的报告在我手里。', reveal: ['f_pan_jia'] }],
      knife: [{ when: P => P.brk('pan', 'where'), kind: 'truth', say: '那把手术刀……是我带去的，可我一刀都没动。我进去的时候他已经死了，地上那把也不是我的。' },
        { kind: 'evade', say: '我是外科出身，身上有把手术刀很奇怪吗？' }],
      about_wang: [{ kind: 'evade', say: '王护士是我们医院的骨干护士，工作上经常配合。别的就没什么了。' }],
      about_ke: [{ kind: 'truth', say: '器材费那 80 万，查到最后其实是甄主任挪的，柯会计是被栽赃的。' }]
    },
    wang: {
      where: [
        { when: P => P.brk('wang', 'where'), kind: 'truth', say: '……21:45 我上过二楼，路过他办公室，看见他趴在桌上，像睡着了，我没进去。21:50 回休息室睡觉。23:00 闹钟响，二楼停电了，我拿手电上去，在停尸间发现了他。白大褂蹭到了血，我换下来才报的警。', reveal: ['f_wang_2145', 'f_wang_2300'] },
        { kind: 'truth', say: '我一直在前台值班。18:30 柯会计下班，我还问他怎么晚走了半小时。20:40 魏女儿拎着饭盒上楼，应该是给甄主任送饭。23:00 我巡楼时发现了尸体，报了警。', reveal: ['f_wang_desk'] }
      ],
      saw: [{ kind: 'truth', say: '1 月 26 号我路过潘副院长办公室，看见柯会计在门口偷听，走的时候还撞了我一下。', reveal: ['f_wang_ke'] }],
      victim: [{ when: P => P.has('c_wang_poison') || P.brk('wang', 'victim'), kind: 'truth', say: '……他拿我和潘副院长的照片，还有药品的记录威胁我，要钱，还要……我从他抽屉里拿到一袋慢性毒药，每天往送进他办公室的水桶里打一针。可那药要一个月才有用，他不是我毒死的。', reveal: ['f_wang_poison'] },
        { kind: 'evade', say: '他是主任，我是护士，工作关系。' }],
      jia: [{ when: P => P.has('c_ke_pen') || P.brk('wang', 'jia'), kind: 'truth', say: '……贾医生是我同父异母的姐姐。那支兔子钢笔是我送她的入职礼物。潘副院长喝醉的时候说过，她是被人下毒害死的。', reveal: ['f_wang_sister'] },
        { kind: 'evade', say: '她做完手术晕倒，没抢救过来。报告上写的是过劳。' }],
      knife: [{ kind: 'evade', say: '我是护士，手术器械都是登记的。' }],
      about_wei: [{ kind: 'truth', say: '20:40 她拎着饭盒从前台过，没跟我打招呼。' }],
      about_pan: [{ kind: 'evade', say: '副院长？那天 18:00 我们一起做完最后一台手术。' }]
    },
    wei: {
      where: [
        { when: P => P.any('f_ke_mall', 'f_bai_cafe'), kind: 'lie', say: '……我是没直接回家。我心里堵得慌，在附近咖啡店坐了一会儿，又去商场逛了逛才回去。可我真的没再回医院。', reveal: ['f_wei_cafe'] },
        { kind: 'lie', say: '20:45 我给他送饭，21:10 柯会计来了，他让我先回家，我就直接回家了。', reveal: ['f_wei_lie'] }
      ],
      saw: [{ kind: 'lie', say: '20:40 我在前台看见王护士，没打招呼。21:10 柯会计敲门进来，脸色很难看，像是要吵架。', reveal: ['f_wei_wang', 'f_wei_ke'] }],
      victim: [
        { when: P => P.any('c_wei_family', 'c_bai_pi'), kind: 'crack', say: '……他是我继父。他打我妈妈，也打我。给我的学费都要我打欠条。1 月 30 号那天夜里，我听见他亲口说，我爸爸的死跟他有关。……可我没有杀他。', reveal: ['f_wei_step', 'f_wei_dad'] },
        { kind: 'lie', say: '他是我继父。我妈让我给他送饭，我就去了。' }
      ],
      jia: [{ kind: 'lie', say: '我不认识贾医生。' }],
      knife: [{ kind: 'lie', say: '我是医学院的学生，包里有练习用的手术刀很正常，每个同学都有。' }]
    }
  },
  show: {
    ke: {
      c_ke_cut: { say: '……这是……', brk: ['where', 'knife'] },
      d_ke_knife: { say: '……瞒不住了。', brk: ['where', 'knife'] },
      c_ke_call: { say: '上午我是给他打过电话，约他晚上谈器材费。' },
      c_ke_report: { say: '那是我在贾医生杯子里发现的东西。', brk: ['victim'] }
    },
    bai: {
      c_bai_call: { say: '……', brk: ['where'] },
      c_bai_torch: { when: P => P.has('c_power'), say: '……带个手电筒怎么了。', brk: ['where'] },
      d_cause: { when: P => P.brk('bai', 'where'), say: '……对，他早就死了。', brk: ['where'] },
      f_wei_frame: { say: '她这么说？……那我也不瞒了。', brk: ['saw', 'where'] },
      c_bai_contracts: { say: '……你都看到了。', brk: ['victim'] }
    },
    pan: {
      c_stairs: { say: '西楼梯谁都能走。', brk: ['where'] },
      c_pan_knife: { say: '……', brk: ['where', 'knife'] },
      c_pan_door: { when: P => P.brk('pan', 'where'), say: '……我说。', brk: ['where'] },
      d_pan_move: { say: '……我是被逼的，有人要嫁祸给我！', brk: ['where'] },
      c_pan_rec: { say: '……这录音……', brk: ['victim'] }
    },
    wang: {
      c_wang_poison: { say: '……', brk: ['victim'] },
      c_wang_coat: { say: '……那是我在停尸间蹭到的。', brk: ['where'] },
      f_pan_steps: { say: '……我是上过二楼。', brk: ['where'] },
      c_ke_pen: { say: '……那支笔。', brk: ['jia'] }
    },
    wei: {
      c_wei_nail: { say: '我……我失眠，自己吃的药。' },
      c_wei_sleeve: { say: '那是前几天流鼻血蹭的。' },
      c_wei_knife: { say: '学医的都有，练习用的。' },
      f_ke_mall: { say: '……我是去了商场，那又怎样。', reveal: ['f_wei_cafe'] },
      f_bai_cafe: { say: '……我是在咖啡店坐了一会儿。', reveal: ['f_wei_cafe'] },
      d_return: { say: '走廊里人来人往，凭什么说是我？' }
    }
  },
  contra: [
    { a: 'f_wei_lie', b: 'f_ke_mall', who: 'wei', add: 2.5, by: ['ke', 'wang'], say: '你说 21:10 就直接回家了？柯会计 22:25 还在商场看见你进洗手间。' },
    { a: 'f_wei_lie', b: 'f_bai_cafe', who: 'wei', add: 2.5, by: ['ke', 'pan'], say: '白患者 21:15 看见你进了咖啡厅。你不是说直接回家了？' },
    { a: 'f_wei_lie', b: 'f_wei_frame', who: 'wei', add: 2, by: ['bai', 'ke'], say: '你一会儿说直接回家，一会儿又说在咖啡店窗边看见白患者——到底哪句是真的？' },
    { a: 'f_wei_cafe', b: 'd_sleep', who: 'wei', add: 2, by: ['wang', 'pan'], say: '安眠药是你下的，下完药你会不等他睡着就走？你说没回过医院，谁信？' }
  ],
  links: [
    { a: 'c_knife', b: 'c_ke_cut', reveal: ['d_ke_knife'], by: ['pan', 'wang'] },
    { a: 'c_or', b: 'c_ke_cut', reveal: ['d_ke_knife'], by: ['wang', 'bai'] },
    { a: 'c_heart', b: 'c_trash', reveal: ['d_cause'] },
    { a: 'c_heart', b: 'c_morgue', reveal: ['d_cause'] },
    { a: 'd_cause', b: 'f_bai_heart', reveal: ['d_bai'] },
    { a: 'c_power', b: 'c_bai_torch', brk: { bai: ['where'] } },
    { a: 'c_cup', b: 'c_wang_poison', reveal: ['d_slow'], by: ['ke', 'pan'] },
    { a: 'c_cup', b: 'c_ke_report', reveal: ['d_slow'], by: ['ke', 'bai'] },
    { a: 'c_cup', b: 'c_wei_nail', reveal: ['d_sleep'], by: ['ke', 'wang', 'bai'] },
    { a: 'f_ke_fight', b: 'f_pan_found', reveal: ['d_window'] },
    { a: 'f_ke_fight', b: 'f_wang_2145', reveal: ['d_window'] },
    { a: 'd_sleep', b: 'f_pan_steps', reveal: ['d_return'], by: ['pan', 'ke', 'wang'] },
    { a: 'd_sleep', b: 'd_window', reveal: ['d_return'], by: ['ke', 'wang'] },
    { a: 'c_wei_sleeve', b: 'c_heart', reveal: ['d_spatter'], by: ['wang', 'ke'] },
    { a: 'c_wei_sleeve', b: 'c_wei_knife', reveal: ['d_spatter'], by: ['wang', 'pan'] },
    { a: 'c_pan_keys', b: 'c_storage', reveal: ['d_pan_move'] },
    { a: 'c_pan_door', b: 'c_morgue', reveal: ['d_pan_move'] },
    { a: 'c_wang_coat', b: 'f_wang_2300', reveal: ['d_wang_coat'] },
    { a: 'c_ke_pen', b: 'c_ke_report', brk: { wang: ['jia'] } },
    { a: 'd_return', b: 'd_spatter', reveal: ['d_wei'], say: false },
    { a: 'd_sleep', b: 'c_wei_knife', reveal: ['d_wei'], say: false }
  ],
  talk: [
    { id: 'o1', who: ['pan', 'ke'], say: '心脏被挖走了，胸口剖开……这得多大的仇。不过检验报告说死因是心脏上一道很细的刀口，出血也不多。' },
    { id: 'o2', who: ['wang', 'bai'], say: '水里有慢性毒药，还有安眠药——想要他命的，不止一个人吧。' },
    { id: 'o3', who: ['wei', 'bai'], say: '手术室 18:20 丢了一把手术刀，桌下那把会不会就是它？' },
    { id: 'o4', who: ['ke', 'wang'], say: '西楼梯废弃那么久，上面却有男人的新脚印。有人不想被前台看见。' },
    { id: 'p1', r: 2, when: P => P.has('d_sleep', 'd_window') && !P.has('d_return'), who: ['ke', 'wang', 'pan'], say: '安眠药是魏女儿下的，致命一刀又在 21:25 之后——下了药的人，总得回来看看药有没有起效。', reveal: ['d_return'] },
    { id: 'p2', r: 2, when: P => P.has('c_wei_sleeve') && !P.has('d_spatter'), who: ['wang', 'ke'], say: '魏女儿袖子上那滴血是圆的。蹭上去的血是一抹，圆点是溅上去的。', reveal: ['d_spatter'] },
    { id: 'p3', r: 2, when: P => P.has('c_ke_cut') && !P.brk('ke', 'where'), who: ['pan', 'wang'], show: { to: 'ke', id: 'c_ke_cut' } },
    { id: 'p4', r: 2, when: P => P.has('c_cup', 'c_wei_nail') && !P.has('d_sleep'), who: ['ke', 'bai'], say: '水里的安眠药，和魏女儿指甲缝里的是同一种。', reveal: ['d_sleep'] },
    { id: 'p5', r: 2, when: P => P.has('d_return', 'd_spatter') && !P.has('d_wei'), who: ['ke', 'pan', 'wang'], say: '先下药，等他睡着回来，用同样的手术刀刺进心脏，袖口溅上了血——凶手只能是魏女儿。', reveal: ['d_wei'] },
    { id: 'p6', r: 2, when: P => P.has('c_bai_call') && !P.brk('bai', 'where'), who: ['ke', 'pan'], ask: { to: 'bai', topic: 'where' } }
  ],
  rebut: [
    { cut: 'd_sleep', say: '我失眠，自己常备安眠药，指甲缝里有一点药粉很奇怪吗？水是他自己倒的。', counter: '你失眠吃药，会把药粉藏在指甲缝里？水里的安眠药偏偏是同一种。', counterWhen: P => P.has('c_wei_nail') },
    { cut: 'd_spatter', say: '那滴血是我前几天流鼻血蹭的。袖子上沾点血有什么奇怪的？', counter: '流鼻血蹭上的是一抹，不是一滴圆点。圆形的血滴，是刺下去的那一下溅上来的。', counterWhen: P => P.has('c_wei_sleeve') }
  ],
  frame: { say: '有件事我刚才不敢说。我在咖啡店坐着的时候，从窗户看见白患者穿一身黑，往医院后面走。他恨我继父恨得要死。', reveal: ['f_wei_frame'], push: { bai: 2 } },
  questions: [
    { q: '甄主任的致命伤是什么？', opts: ['心脏上那道很薄的手术刀口', '胸口被匕首剖开的伤', '水里的慢性毒药', '手上的刀伤'], a: 0 },
    { q: '是谁剖开胸口、挖走了心脏？', opts: ['白患者', '潘副院长', '柯会计', '王护士'], a: 0 },
    { q: '是谁把尸体拖进停尸间、又拖干净了血迹？', opts: ['潘副院长', '白患者', '王护士', '魏女儿'], a: 0 },
    { q: '桌下那把带血的手术刀是谁带来的？', opts: ['柯会计', '魏女儿', '潘副院长', '王护士'], a: 0 },
    { q: '水里的慢性毒药是谁下的？', opts: ['王护士', '魏女儿', '潘副院长', '柯会计'], a: 0 },
    { q: '二楼为什么停电？', opts: ['白患者割断了供电房的电线', '潘副院长拉了闸', '线路老化跳闸', '王护士关的'], a: 0 }
  ],
  sideText: { ke: '不暴露你和甄主任动过刀', pan: '隐瞒你第一次去过现场', bai: '隐瞒挖心的事，也别让魏女儿被投出去', wang: '隐瞒你和贾医生的姐妹关系' },
  sides: {
    ke: G => !G.pub.includes('f_ke_fight'),
    pan: G => !G.pub.includes('f_pan_2110'),
    bai: G => !G.pub.includes('f_bai_heart') && G.verdict !== 'bai',
    wang: G => !G.pub.includes('f_wang_sister')
  },
  timeline: [
    ['18:00', '穿手术服混进手术室偷手术刀', '—', '和王护士做完最后一台手术', '做完手术到前台值班', '—', '18:20 手术室丢了一把手术刀'],
    ['18:30', '前台碰见王护士，回家', '—', '下班', '问柯会计怎么晚走半小时', '—', '—'],
    ['20:40', '—', '取黑市货，远远看见魏女儿进医院，推迟交易', '—', '看见魏女儿拎饭盒上楼', '到医院', '—'],
    ['20:45', '—', '—', '—', '前台值班', '送饭，把指甲里的安眠药弹进水杯', '吃饭'],
    ['21:00', '绕开前台上二楼', '—', '从后门进，走西楼梯', '—', '—', '—'],
    ['21:10', '进甄主任办公室，甄让女孩回家', '—', '在门口听见柯会计，躲进杂物室', '—', '离开', '—'],
    ['21:15', '谈“封口费”', '看见魏女儿进咖啡厅，去交易', '杂物室', '—', '咖啡店等', '—'],
    ['21:20', '刺杀失败，被夺刀划伤手指，逃走', '拿到黑衣和匕首', '杂物室，听见脚步', '—', '咖啡店', '夺下刀扔在地上，喝水压惊，被迷倒'],
    ['21:40', '商场', '21:35 撬开供电房', '杂物室', '离开前台转转', '回办公室，在心口刺了一刀', '遇害'],
    ['21:45', '商场', '21:50 割断二楼电线', '杂物室', '路过门口，看见他趴在桌上，没进去', '离开，去商场', '—'],
    ['21:55', '商场', '—', '出来，停电，发现人已死，从西楼梯离开', '21:50 回休息室睡觉', '商场', '—'],
    ['22:00', '商场', '摸黑进办公室，拖到潘门口剖心', '去商场', '睡觉', '商场', '—'],
    ['22:25', '看见魏女儿进洗手间，回家', '22:15 扔掉心脏、血衣和匕首', '发现钱包丢了', '睡觉', '在洗手间洗净手术刀，回家', '—'],
    ['22:40', '—', '—', '回来，把尸体拖进停尸间，拖地，找回钱包', '睡觉', '—', '—'],
    ['23:00', '—', '—', '—', '巡楼发现尸体，换下白大褂，23:10 报警', '—', '—']
  ],
  endings: {
    wei: { title: '诛心', text: '魏女儿被带走的时候没有哭。她说她只是想让他也尝尝死在手术刀下的滋味——就像她的父亲那样。\n\n那天夜里，五个人都想要甄主任的命。有人下了一个月的毒，有人在黑市买了匕首，有人揣着手术刀在杂物室里等了四十分钟。\n\n最后刺进心脏的，是那个他从没放在眼里的十八岁女孩。' },
    other: { title: '错判', text: '你们指认了 {name}。\n\n案子结了。没有人再去查那半杯水里的安眠药，也没有人注意到一个女学生袖口上那滴圆形的血。\n\n魏女儿考上了心外科。她说，她要做最好的心脏医生。' },
    none: { title: '悬案', text: '票数打平，没有人被指认。\n\n五个人，五把刀，一颗被挖走的心。案卷越积越厚，却始终少了最关键的那一页。' }
  },
  epilogues: [
    { role: 'ke', text: G => G.pub.includes('f_ke_fight') ? '柯会计：他承认了那场失败的刺杀，以故意杀人未遂被起诉。器材费的事查清了，他是清白的。' : '柯会计：他手指上的伤慢慢好了。贾医生的照片，他还留在手机里。' },
    { role: 'pan', text: G => G.pub.includes('f_pan_move') ? '潘副院长：移尸、破坏现场，又被翻出器官交易的旧账。他没能再回医院。' : '潘副院长：他把那把手术刀扔进了河里。录音笔却留在了甄主任的保险柜里。' },
    { role: 'bai', text: G => G.pub.includes('f_bai_heart') ? '白患者：他以侮辱尸体罪被起诉。法庭上他说：“我只是拿走了一颗本该属于我的心。”' : '白患者：他没等到下一颗心脏。最后一次见魏女儿，他什么也没说。' },
    { role: 'wang', text: G => G.pub.includes('f_wang_sister') ? '王护士：她终于在姐姐的墓前说了一声“姐”。投毒和倒卖药品的事，她都认了。' : '王护士：那支兔子钢笔，她从柯会计那里要了回来。' }
  ],
  secrets: [
    { words: ['安眠药'], ok: ['c_cup', 'c_wei_nail', 'd_sleep'] },
    { words: ['同父异母', '姐姐', '妹妹'], ok: ['c_ke_pen', 'f_wang_sister'] },
    { words: ['挖心', '挖了心', '剖开', '取走心脏', '割断', '割了电线'], ok: ['c_heart', 'c_morgue', 'c_trash', 'c_power', 'f_bai_heart', 'f_bai_power', 'd_bai'] },
    { words: ['拖进停尸间', '拖把', '拖地', '钱包'], ok: ['c_storage', 'f_pan_move', 'd_pan_move'] },
    { words: ['器官交易', '录音', '卖心脏'], ok: ['c_pan_rec', 'c_bai_contracts', 'f_pan_motive', 'f_bai_motive'] },
    { words: ['下毒', '慢性毒药', '水桶'], ok: ['c_cup', 'c_wang_poison', 'f_wang_poison', 'c_ke_report', 'd_slow'] },
    { words: ['刺杀', '偷了一把手术刀', '偷手术刀'], ok: ['f_ke_fight', 'f_ke_or', 'd_ke_knife'] },
    { words: ['杂物室', '躲'], ok: ['f_pan_2110', 'c_storage'] }
  ],
  confess: /(是我|我)(杀|刺|捅|下的手|害死)|人是我/
});
