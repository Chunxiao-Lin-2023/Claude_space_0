/* ===================== data tables: balance, elements, floors, servants, monsters, companions, regions ===================== */
const BAL = {
  offlineCapH: 8,            /* hours of offline income kept (寝殿 adds +1h per level) */
  custEvery: 150,            /* seconds between pawn customers at 当铺 lv1 (round 9: was 210) */
  pawnSoulSec: 90,           /* round 9: an item is worth at least this many seconds of soul output */
  custMax: 3,                /* queue size at 当铺 lv1 (+1 every 5 levels) */
  raidEvery: 100 * 60,       /* seconds between hero raids once unlocked */
  raidPenalty: 0.25,         /* production lost while a raid waits at the gate */
  servCost: [60, 1.32],      /* soul cost of the n-th servant: a * b^n */
  lanternEvery: 300,         /* seconds per lantern at 灯笼坊 lv1 */
  potionSoul: 120, lanternSoul: 150,
  elemUp: 1.5, elemDown: 0.7,
  partyMax: 5, supMax: 2,
  petMax: 40
};
const ELEM = {
  fire: { n: '火', c: '#ff7a45' }, water: { n: '水', c: '#4fb3ff' }, wood: { n: '木', c: '#6fcf5a' },
  light: { n: '光', c: '#ffd75a' }, dark: { n: '暗', c: '#b07cff' }, none: { n: '无', c: '#aaa' }
};
function elemMul(a, d) {
  if (a === 'fire' && d === 'wood' || a === 'wood' && d === 'water' || a === 'water' && d === 'fire') return BAL.elemUp;
  if (d === 'fire' && a === 'wood' || d === 'wood' && a === 'water' || d === 'water' && a === 'fire') return BAL.elemDown;
  if (a === 'light' && d === 'dark' || a === 'dark' && d === 'light') return BAL.elemUp;
  return 1;
}

/* castle floors, listed bottom → top. prod: what it makes per second at lv1 (grows ×lv^1.18) */
const FLOORS = [
  { id: 'dangpu', n: '夜当铺', icon: '🏮', ch: 1, base: 80, grow: 1.6, sv: 'paper', desc: '客人来得更快、排队更长。驻场伙伴能提高转手收益。', hue: 18 },
  { id: 'hunhuo', n: '魂火井', icon: '🔥', ch: 1, base: 50, grow: 1.55, sv: 'goblin', prod: { soul: 1.0 }, desc: '从地脉里汲取魂火，城里的一切都靠它。', hue: 8 },
  { id: 'mojing', n: '魔晶矿', icon: '💎', ch: 2, base: 400, grow: 1.7, sv: 'goblin', prod: { gem: 1 / 1200 }, desc: '慢慢长出魔晶。魔晶用来进化魔物、修习技能。', hue: 270 },
  { id: 'denglong', n: '灯笼坊', icon: '🪔', ch: 2, base: 300, grow: 1.65, sv: 'imp', desc: '糊契约灯笼。收服魔物要用。', hue: 40 },
  { id: 'shitang', n: '魔物食堂', icon: '🍖', ch: 3, base: 900, grow: 1.7, sv: 'imp', desc: '所有魔物（包括没上阵的）都会慢慢长经验。', hue: 30 },
  { id: 'dilao', n: '地牢', icon: '⛓️', ch: 3, base: 1200, grow: 1.75, sv: 'skeleton', desc: '关押俘虏。等级越高，劝降的冷却越短。', hue: 220 },
  { id: 'xunlian', n: '演武场', icon: '⚔️', ch: 4, base: 2500, grow: 1.75, sv: 'skeleton', desc: '所有伙伴（包括没上阵的）都会慢慢长经验。', hue: 200 },
  { id: 'qindian', n: '魔王寝殿', icon: '👑', ch: 5, base: 8000, grow: 2.1, sv: null, desc: '魔王闭关之处。每升一级，离线收益多保留 1 小时。', hue: 300, top: 1 }
];
const FL = Object.fromEntries(FLOORS.map(f => [f.id, f]));

const SERVANTS = {
  goblin: { n: '哥布林矿工', icon: 'goblin', fit: '魂火井 · 魔晶矿', desc: '力气大、话多，干活时会唱跑调的歌。' },
  paper: { n: '纸人伙计', icon: 'paper', fit: '夜当铺', desc: '轻飘飘的，算账从不出错，就是怕下雨。' },
  imp: { n: '提灯小鬼', icon: 'imp', fit: '灯笼坊 · 魔物食堂', desc: '手巧嘴馋，糊灯笼和做饭都在行。' },
  skeleton: { n: '骷髅卫兵', icon: 'skeleton', fit: '地牢 · 演武场', desc: '不吃不睡，站岗最合适。' }
};

/* monsters (pets and wild foes). st: [hp, atk, def, spd] at lv1. sk: special skill (see SKILLS) */
const SPECIES = {
  slime: { n: '泡泡史莱姆', evo: ['泡泡史莱姆', '果冻王', '琉璃凝胶'], e: 'water', st: [90, 12, 10, 8], sk: 'bubble', r: 1, d: '软乎乎，挨打会弹回去。' },
  mush: { n: '毒伞菇', evo: ['毒伞菇', '雾伞菇', '孢子领主'], e: 'wood', st: [80, 13, 9, 7], sk: 'spore', r: 1, d: '一紧张就喷孢子。' },
  wisp: { n: '迷途鬼火', evo: ['迷途鬼火', '幽冥灯', '青焰魂'], e: 'fire', st: [64, 17, 6, 13], sk: 'ember', r: 1, d: '找不到回家的路，就一直在林子里转。' },
  bat: { n: '夜蝠', evo: ['夜蝠', '血翼蝠', '月影蝠王'], e: 'dark', st: [70, 15, 7, 15], sk: 'drain', r: 1, d: '白天倒挂着睡，晚上去偷水果。' },
  umbrella: { n: '伞妖', evo: ['伞妖', '独眼伞', '百年唐伞'], e: 'water', st: [86, 15, 9, 10], sk: 'tongue', r: 2, d: '旧纸伞放了一百年，长出了一只眼睛。' },
  lantern: { n: '灯笼鬼', evo: ['灯笼鬼', '提灯怪', '百鬼灯'], e: 'fire', st: [76, 17, 8, 11], sk: 'flare', r: 2, d: '夜市里最多的妖怪，见人就笑。' },
  foxfire: { n: '狐火', evo: ['狐火', '双尾狐火', '九尾狐火'], e: 'fire', st: [72, 19, 7, 14], sk: 'charm', r: 3, d: '尾巴越多越难抓。' },
  cat: { n: '影猫', evo: ['影猫', '夜行猫', '冥界猫又'], e: 'dark', st: [74, 18, 7, 17], sk: 'scratch', r: 2, d: '只在影子里走路。' },
  snow: { n: '雪团子', evo: ['雪团子', '冰晶团', '霜雪精灵'], e: 'water', st: [96, 13, 12, 8], sk: 'frost', r: 2, d: '抱起来凉凉的，夏天很受欢迎。' },
  jelly: { n: '灯水母', evo: ['灯水母', '霓光水母', '深海灯母'], e: 'water', st: [80, 14, 9, 11], sk: 'shock', r: 3, d: '会发光，会漂浮，会电人。' },
  gargoyle: { n: '石像鬼', evo: ['石像鬼', '岩翼鬼', '城堡守护者'], e: 'none', st: [120, 13, 16, 6], sk: 'guard', r: 3, d: '白天是雕像，晚上活过来。' },
  dog: { n: '骨犬', evo: ['骨犬', '冥犬', '三头骨犬'], e: 'dark', st: [88, 17, 9, 13], sk: 'bite', r: 2, d: '叼着自己的骨头到处跑。' },
  pumpkin: { n: '南瓜灯', evo: ['南瓜灯', '鬼面南瓜', '南瓜大王'], e: 'wood', st: [92, 15, 11, 9], sk: 'seed', r: 2, d: '里面的蜡烛永远不灭。' },
  bird: { n: '骨雀', evo: ['骨雀', '骸羽鸟', '冥府信使'], e: 'dark', st: [62, 16, 6, 18], sk: 'peck', r: 2, d: '替冥府送信，路上爱偷懒。' },
  imp: { n: '小恶魔', evo: ['小恶魔', '恶作剧精', '魔界公爵'], e: 'dark', st: [78, 18, 8, 13], sk: 'prank', r: 3, d: '最喜欢在别人鞋子里放虫子。' },
  dragon: { n: '幼龙', evo: ['幼龙', '翼龙', '天穹古龙'], e: 'light', st: [110, 21, 12, 12], sk: 'breath', r: 4, d: '天界裂隙里掉下来的蛋孵出来的。' }
};

/* skills. kind: dmg (single), aoe, heal (single lowest), healall, shield, buff, debuff, multi, dot, stun, drain, taunt */
const SKILLS = {
  hit: { n: '攻击', kind: 'dmg', m: 1.0, cd: 0 },
  bubble: { n: '泡泡弹', kind: 'shield', m: 0.25, cd: 3, self: 1, d: '给自己一层护盾（最大生命 25%）' },
  spore: { n: '迷魂孢子', kind: 'aoe', m: 0.6, cd: 3, st: ['weak', 2, 0.25], d: '全体伤害并削弱攻击 2 回合' },
  ember: { n: '鬼火', kind: 'dot', m: 0.8, cd: 2, st: ['burn', 3, 0.3], d: '伤害并灼烧 3 回合' },
  drain: { n: '吸血', kind: 'drain', m: 1.2, cd: 2, pct: 0.5, d: '伤害并回复伤害的一半' },
  tongue: { n: '长舌卷', kind: 'stun', m: 1.0, cd: 3, p: 0.45, d: '伤害，45% 眩晕 1 回合' },
  flare: { n: '灯火燎原', kind: 'aoe', m: 0.75, cd: 3, d: '全体伤害' },
  charm: { n: '狐火魅', kind: 'debuff', m: 0.9, cd: 3, st: ['weak', 2, 0.35], d: '伤害并削弱攻击 35%' },
  scratch: { n: '影爪', kind: 'multi', m: 0.5, n2: 3, cd: 2, d: '随机攻击 3 次' },
  frost: { n: '霜息', kind: 'aoe', m: 0.6, cd: 3, st: ['slow', 2, 0.3], d: '全体伤害并减速' },
  shock: { n: '电光触', kind: 'stun', m: 0.9, cd: 3, p: 0.5, d: '伤害，50% 眩晕' },
  guard: { n: '石化守护', kind: 'taunt', m: 0.3, cd: 3, d: '嘲讽敌人 2 回合，防御大增' },
  bite: { n: '撕咬', kind: 'dmg', m: 1.6, cd: 2, d: '强力单体伤害' },
  seed: { n: '南瓜籽', kind: 'healall', m: 0.5, cd: 3, d: '全体回复' },
  peck: { n: '连啄', kind: 'multi', m: 0.45, n2: 4, cd: 2, d: '随机攻击 4 次' },
  prank: { n: '恶作剧', kind: 'debuff', m: 0.7, cd: 2, st: ['expose', 2, 0.3], d: '伤害并破甲 30%' },
  breath: { n: '龙息', kind: 'aoe', m: 1.0, cd: 3, d: '全体伤害' },
  /* companions */
  ice_bloom: { n: '寒霜绽放', kind: 'aoe', m: 0.85, cd: 3, st: ['slow', 2, 0.3], d: '全体伤害并减速 2 回合' },
  sun_slash: { n: '曜日斩', kind: 'dmg', m: 2.2, cd: 3, d: '光芒一斩，强力单体伤害' },
  blood_feast: { n: '血宴', kind: 'drain', m: 1.5, cd: 2, pct: 0.6, d: '伤害并回复伤害的 60%' },
  holy_heal: { n: '圣愈', kind: 'healall', m: 0.95, cd: 3, d: '全体回复（按攻击力）' },
  rip_intel: { n: '情报撕裂', kind: 'debuff', m: 1.2, cd: 2, st: ['weak', 2, 0.3], d: '伤害并削弱攻击 30%' },
  nine_lives: { n: '九命', kind: 'shield', m: 0.2, cd: 4, all: 1, d: '全队护盾（最大生命 20%）' },
  snack: { n: '栗子点心', kind: 'heal', m: 1.7, cd: 2, st: ['rage', 2, 0.25], d: '回复一名队友并提升攻击 25%' },
  old_lamp: { n: '往事灯', kind: 'aoe', m: 1.05, cd: 3, st: ['expose', 2, 0.2], d: '全体伤害并破甲 20%' },
  doll_curse: { n: '人偶诅咒', kind: 'dot', m: 0.9, cd: 3, st: ['curse', 3, 0.45], d: '伤害并诅咒 3 回合' },
  confess: { n: '告解', kind: 'taunt', m: 0.5, cd: 3, d: '嘲讽 2 回合，防御大增' },
  moon_combo: { n: '月兔连击', kind: 'multi', m: 0.55, n2: 4, cd: 2, d: '随机攻击 4 次' },
  tide: { n: '潮汐', kind: 'aoe', m: 0.9, cd: 3, heal: 0.25, d: '全体伤害，全队回复少许' },
  pierce: { n: '贯穿弹', kind: 'dmg', m: 2.0, cd: 3, pen: 0.5, d: '无视一半防御的狙击' },
  vine_bind: { n: '缠藤', kind: 'stun', m: 1.1, cd: 3, p: 0.55, d: '伤害，55% 眩晕' },
  bubble_shield: { n: '泡沫', kind: 'shield', m: 0.35, cd: 2, d: '给最危险的队友护盾（最大生命 35%）' },
  horn_ram: { n: '角撞', kind: 'stun', m: 1.6, cd: 3, p: 0.3, d: '强力伤害，30% 眩晕' },
  sakura_fire: { n: '樱火', kind: 'aoe', m: 1.0, cd: 3, st: ['burn', 2, 0.3], d: '全体伤害并灼烧' },
  veil_dance: { n: '灯纱之舞', kind: 'aoe', m: 0.8, cd: 3, st: ['slow', 2, 0.3], d: '全体伤害并迟缓 2 回合' },
  queen_kiss: { n: '女王之吻', kind: 'debuff', m: 1.3, cd: 3, st: ['weak', 2, 0.4], d: '伤害并削弱攻击 40%' },
  violet_smoke: { n: '紫烟', kind: 'dot', m: 1.0, cd: 2, st: ['curse', 3, 0.35], d: '伤害并诅咒 3 回合' },
  warm_wine: { n: '温酒', kind: 'heal', m: 1.6, cd: 2, st: ['rage', 2, 0.3], d: '回复一名队友并提升攻击 30%' },
  allure: { n: '魅惑', kind: 'stun', m: 0.6, cd: 4, p: 0.7, d: '伤害，70% 让对方失神 1 回合' },
  /* foes only */
  hero_slash: { n: '勇者之剑', kind: 'dmg', m: 1.8, cd: 2, d: '强力斩击' },
  hero_burst: { n: '光明审判', kind: 'aoe', m: 1.5, cd: 4, charge: 1, d: '蓄力一回合后全体重击（防御可减半，打断需要伤害）' },
  boss_slam: { n: '震地', kind: 'aoe', m: 1.4, cd: 4, charge: 1, d: '蓄力一回合后全体重击' }
};

/* companions. art: _full and _n/_h/_a/_s/_u (flat/single styles fall back to _n plus an emote).
   job: floor + bonus. route describes how she joins. */
const HEROES = {
  shuangli: { n: '霜璃', t: '冰角魔将', e: 'water', role: '输出', st: [150, 22, 12, 12], sk: 'ice_bloom', job: ['hunhuo', 0.35], style: '3d', exp: 5, route: { k: 'start' },
    bio: '魔王最信任的部下，留守城堡的冰角魔将。嘴上嫌你笨手笨脚，实际上每件事都替你记着。', like: '安静的夜晚、冰镇梅子汤' },
  shudeng: { n: '书灯', t: '典当记忆的人', e: 'light', role: '法术', st: [120, 21, 9, 10], sk: 'old_lamp', job: ['dangpu', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '提着一盏旧灯走进当铺，想当掉“一段不知道是谁的记忆”。她自己什么都不记得。', like: '书页的气味、别人讲故事' },
  rosalyn: { n: '罗萨琳', t: '圣女', e: 'light', role: '治疗', st: [130, 16, 11, 11], sk: 'holy_heal', job: ['xunlian', 0.35], style: '3d', exp: 5, route: { k: 'raid' },
    bio: '跟着勇者来讨伐魔王城的圣女。她相信每个人都值得被拯救，包括魔物。', like: '白蔷薇、孩子们的歌声' },
  feiye: { n: '绯夜', t: '吸血伯爵', e: 'dark', role: '吸血', st: [145, 23, 10, 13], sk: 'blood_feast', job: ['dilao', 0.4], style: '3d', exp: 5, route: { k: 'story' },
    bio: '关在地牢最深处的囚犯，比魔王闭关还要早。她说她知道魔王去了哪里。', like: '红茶、雨夜、不被打扰' },
  ziyuan: { n: '紫鸢', t: '夜市情报贩', e: 'dark', role: '削弱', st: [125, 21, 9, 17], sk: 'rip_intel', job: ['dangpu', 0.3], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '妖市里什么消息都卖的人。欠了一屁股债，来当铺典当“一个秘密”。', like: '新到的八卦、甜到发腻的奶茶' },
  xuetuan: { n: '雪团', t: '白猫妖', e: 'wood', role: '护盾', st: [135, 17, 12, 15], sk: 'nine_lives', job: ['denglong', 0.35], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '九条命已经用掉了八条，想把最后一条拿来当掉。', like: '晒太阳、毛线球、被人摸头（不承认）' },
  lizi: { n: '栗子', t: '点心铺老板娘', e: 'wood', role: '治疗', st: [130, 16, 11, 10], sk: 'snack', job: ['shitang', 0.5], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '夜市点心铺的老板娘，店被地痞砸了，只好来当祖传的栗子糕方子。', like: '揉面、看人吃得开心' },
  fule: { n: '芙勒', t: '西洋雏神', e: 'dark', role: '诅咒', st: [120, 22, 8, 12], sk: 'doll_curse', job: ['denglong', 0.3], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '从西边漂来的人偶神，任性又多变。想当掉“主人给她起的名字”。', like: '缎带、茶会、被人夸好看' },
  yeqiang: { n: '夜蔷', t: '魅魔账房', e: 'dark', role: '控制', st: [125, 19, 9, 14], sk: 'allure', job: ['dangpu', 0.45], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '算盘打得比谁都精的魅魔。她来当铺不是为了当东西，是来应聘的。', like: '对得上的账、昂贵的口红' },
  qingteng: { n: '青藤', t: '森之藤妖', e: 'wood', role: '控制', st: [150, 19, 13, 9], sk: 'vine_bind', job: ['shitang', 0.35], style: '3d', exp: 5, route: { k: 'boss', r: 'forest' },
    bio: '魔境之森的守林人。森林生病了，她以为是魔王城干的。', like: '下雨、苔藓、安静的鸟' },
  manao: { n: '玛瑙', t: '独眼修女', e: 'dark', role: '坦克', st: [190, 15, 17, 7], sk: 'confess', job: ['dilao', 0.35], style: '3d', exp: 5, route: { k: 'boss', r: 'tomb' },
    bio: '骨墓园里替亡者念经的修女，额头上那只眼睛能看见人说谎。', like: '蜡烛、旧经文、诚实的人' },
  tuling: { n: '兔铃', t: '月兔信使', e: 'light', role: '连击', st: [120, 19, 8, 19], sk: 'moon_combo', job: ['hunhuo', 0.25], style: '3d', exp: 5, route: { k: 'boss', r: 'alley' },
    bio: '月宫来的送信兔，信送错了地址，被妖市恶霸扣下了。', like: '萝卜糕、跑得快、准时' },
  lanjing: { n: '鲸歌', t: '深海机关少女', e: 'water', role: '法术', st: [130, 20, 10, 11], sk: 'tide', job: ['mojing', 0.35], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '从海底沉船里爬出来的机关人，头顶的小鱼是她的雷达。', like: '咸咸的风、齿轮油' },
  moqiang: { n: '墨枪', t: '枪械魔女', e: 'fire', role: '狙击', st: [120, 25, 8, 13], sk: 'pierce', job: ['mojing', 0.3], style: '3d', exp: 5, route: { k: 'raid' },
    bio: '跟着勇者队混饭吃的赏金猎人，谁出钱多就替谁开枪。', like: '火药味、现结' },
  xi: { n: '汐', t: '霜原水灵', e: 'water', role: '护盾', st: [135, 17, 11, 12], sk: 'bubble_shield', job: ['denglong', 0.3], style: '3d', exp: 5, route: { k: 'boss', r: 'frost' },
    bio: '霜原冰湖里的水灵，冻了一百年刚醒，脾气不太好。', like: '冰湖、发呆、听别人吵架' },
  jiaoling: { n: '角铃', t: '羊角牧灵', e: 'fire', role: '重击', st: [160, 21, 12, 9], sk: 'horn_ram', job: ['xunlian', 0.35], style: '3d', exp: 5, route: { k: 'boss', r: 'rift' },
    bio: '替天界放牧云羊的牧灵，从裂隙里摔下来，回不去了。', like: '暖和的帽子、数羊' },
  yingkui: { n: '樱葵', t: '樱火巫女', e: 'fire', role: '群攻', st: [125, 22, 9, 12], sk: 'sakura_fire', job: ['hunhuo', 0.3], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '樱花神社的见习巫女，来当掉一条“不想要的围巾”。', like: '樱饼、热闹、长长的围巾' },
  yanli: { n: '曜璃', t: '曜角魔将', e: 'light', role: '暴击', st: [150, 25, 11, 13], sk: 'sun_slash', job: ['xunlian', 0.4], style: '3d', exp: 5, route: { k: 'boss', r: 'rift2' },
    bio: '霜璃的双胞胎妹妹。百年前投向天界，如今带着天界的命令回来了。', like: '日出、赢' },
  dainiang: { n: '黛娘', t: '醉月楼老板娘', e: 'fire', role: '治疗', st: [140, 17, 11, 11], sk: 'warm_wine', job: ['shitang', 0.45], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '妖市醉月楼的老板娘，酒量好、嘴也厉害。那坛三十年的女儿红，是她给自己备的嫁妆——人没等到。', like: '桂花酿、热闹的酒桌、说话算数的人' },
  yisha: { n: '伊莎', t: '灯中舞姬', e: 'fire', role: '群攻', st: [130, 22, 9, 15], sk: 'veil_dance', job: ['denglong', 0.4], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '在一盏旧油灯里睡了三百年的灯灵舞姬。每个擦灯的人都要她跳舞，她想把灯当掉，换回自由。', like: '沙漠的夜风、金脚铃、自己想跳的舞' },
  suwan: { n: '苏绾', t: '紫苑阁阁主', e: 'water', role: '诅咒', st: [130, 22, 9, 14], sk: 'violet_smoke', job: ['dangpu', 0.4], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '妖市销金窟「紫苑阁」的主人，半个夜市的生意都要过她的手。她来当铺押一支紫玉簪，说是要“看一看”新来的总管。', like: '好茶、准时、懂规矩的人' },
  feiluo: { n: '绯罗', t: '魅魔女王', e: 'dark', role: '削弱', st: [145, 24, 10, 14], sk: 'queen_kiss', job: ['dilao', 0.45], style: '3d', exp: 5, route: { k: 'pawn' },
    bio: '丢了王座的魅魔女王，夜蔷从前的主人。她来当铺，本想把逃走的账房抢回去。', like: '红酒、被人仰望、嘴硬' }
};
const HERO_ORDER = Object.keys(HEROES);

/* wild regions. foes: species pool; lv: base level; boss: final stage */
const REGIONS = [
  { id: 'forest', n: '魔境之森', ch: 2, lv: 1, stages: 8, foes: ['slime', 'mush', 'wisp', 'bat'], hue: 120, bg: ['#0e2a18', '#1d4a2a'],
    boss: { id: 'qingteng', foes: [['mush', 0], ['hero:qingteng', 2], ['mush', 0]], line: '这片林子是我在守。你们魔王城的人，滚回去。' }, desc: '城外的老林子，最近总有东西在里面哭。' },
  { id: 'alley', n: '妖市暗巷', ch: 4, lv: 8, stages: 8, foes: ['umbrella', 'lantern', 'cat', 'foxfire'], hue: 20, bg: ['#2a1410', '#4a2418'],
    boss: { id: 'tuling', foes: [['lantern', 0], ['cust:c_mask', 3], ['umbrella', 0]], line: '收保护费！今天这只兔子我也要定了！', boss: '面具恶霸' }, desc: '夜市背后的窄巷，摊贩不敢走的地方。' },
  { id: 'frost', n: '霜原', ch: 4, lv: 15, stages: 8, foes: ['snow', 'jelly', 'gargoyle', 'slime'], hue: 200, bg: ['#0e2030', '#24485e'],
    boss: { id: 'xi', foes: [['jelly', 0], ['hero:xi', 3], ['snow', 0]], line: '吵死了……我才刚睡醒……' }, desc: '永远下雪的原野，冰湖下面压着很老的东西。' },
  { id: 'tomb', n: '骨墓园', ch: 5, lv: 22, stages: 8, foes: ['dog', 'bird', 'pumpkin', 'imp'], hue: 280, bg: ['#1a1222', '#33244a'],
    boss: { id: 'manao', foes: [['dog', 0], ['hero:manao', 3], ['bird', 0]], line: '亡者需要安息。生者，请你说实话。' }, desc: '城北的墓园，骨头们白天睡觉，夜里开派对。' },
  { id: 'rift', n: '天界裂隙', ch: 5, lv: 30, stages: 10, foes: ['dragon', 'gargoyle', 'foxfire', 'jelly'], hue: 50, bg: ['#2a2410', '#5a4a1a'],
    boss: { id: 'jiaoling', foes: [['dragon', 1], ['hero:jiaoling', 4], ['dragon', 1]], line: '咩——不对！我是说，站住！' }, desc: '寝殿正上方的天空裂开了一道缝，光从里面漏下来。' },
  { id: 'rift2', n: '裂隙深处', ch: 6, lv: 40, stages: 6, foes: ['dragon', 'imp', 'foxfire', 'gargoyle'], hue: 45, bg: ['#30260c', '#6a5214'],
    boss: { id: 'yanli', foes: [['dragon', 2], ['hero:yanli', 6], ['dragon', 2]], line: '姐姐，你守着一座空城，守了一百年。' }, desc: '裂隙的另一头。曜璃在等你。' }
];
const RG = Object.fromEntries(REGIONS.map(r => [r.id, r]));

/* hero-raid party pool (foes that come to the castle) */
const RAIDERS = [
  { id: 'yongzhe', n: '勇者青川', art: 'yongzhe_n', e: 'light', st: [190, 22, 13, 12], sk: 'hero_slash', lead: 1 },
  { id: 'baiyan', n: '书记官白砚', art: 'baiyan_n', e: 'none', st: [120, 16, 9, 11], sk: 'holy_heal' },
  { id: 'adv_sword', n: '女剑士', art: 'adv', e: 'none', st: [150, 20, 12, 11], sk: 'bite' },
  { id: 'adv_ranger', n: '游侠', art: 'adv', e: 'wood', st: [120, 21, 8, 15], sk: 'peck' },
  { id: 'adv_mage', n: '见习法师', art: 'adv', e: 'fire', st: [110, 23, 7, 12], sk: 'flare' }
];

/* pawn items: base value in soul, by category */
const ITEMS = {
  antique: { n: ['青花瓷碗', '鎏金香炉', '旧怀表', '镶贝首饰盒', '断弦琵琶', '铜镜', '玉簪'], icon: ['🥣', '🏺', '⌚', '💍', '🎻', '🪞', '🪮'], base: 90 },
  relic: { n: ['褪色护符', '半截魔杖', '封印骰子', '会说话的铃铛', '星砂瓶', '龙鳞片'], icon: ['🧿', '🪄', '🎲', '🔔', '⏳', '🐉'], base: 160 },
  memory: { n: ['第一次下雪的记忆', '某个夏天的蝉声', '一段走失的旋律', '外婆的晚饭', '告白前的心跳'], icon: ['❄️', '🌞', '🎵', '🍲', '💓'], base: 220 },
  life: { n: ['三天寿命', '一个月寿命', '一场好梦', '一次好运'], icon: ['🕯️', '🕯️', '💤', '🍀'], base: 260 },
  egg: { n: ['斑点魔物蛋', '温热的魔物蛋', '会动的魔物蛋'], icon: ['🥚', '🥚', '🥚'], base: 140 }
};
const GRADES = [
  { n: '赝品', m: 0.25, c: '#8a8a8a' }, { n: '寻常', m: 1, c: '#c9c2b0' }, { n: '精品', m: 2, c: '#7fc8ff' }, { n: '珍品', m: 4, c: '#ffcf5a' }
];
/* everyday customers: face art + lines */
const CUSTOMERS = [
  ['c_anime1', '橘发少女'], ['c_anime2', '晚归的学生'], ['c_anime3', '金发少年'], ['c_anime4', '落魄商人'], ['c_anime5', '林间猎人'],
  ['c_anime6', '青发歌女'], ['c_anime7', '银发旅人'], ['c_anime8', '紫发书生'], ['c_bone', '骨面舞娘'], ['c_pumpkin', '南瓜灯小姐'],
  ['c_catgirl', '猫耳店员'], ['c_devil', '红衣小恶魔'], ['c_marigold', '万寿菊歌手'], ['c_violet', '紫发画师'], ['c_mask', '面具客'],
  ['c_dino', '恐龙睡衣怪'], ['c_gasmask', '防毒面具少年'], ['c_stitch', '缝线娃娃'], ['c_catpink', '粉尾猫又'], ['c_teary', '爱哭的雨女'],
  ['huxian', '狐先生'], ['c_iron', '铁面商人'], ['c_gear', '机关客'], ['c_cyber', '赛博妖'], ['c_neon', '霓虹面具']
];
const CUST_LINES = [
  '这个……能当多少？', '急用钱，您看着给吧。', '家里传下来的，要不是没办法……', '听说这里什么都收？', '先说好，我只是暂时当掉，会回来赎的。',
  '别看它旧，来头可大了。', '今晚的夜市好热闹啊。', '魔王大人还在闭关吗？', '帮我看看，是不是真货。', '换点魂火，我要去买灯笼。'
];

/* ---------- round 10: battle depth ---------- */
/* monster quality (资质): multiplies all stats; old pets without q count as B */
const QUAL = [{ n: 'C', m: 0.94, c: '#9a9a9a' }, { n: 'B', m: 1, c: '#7fc8ff' }, { n: 'A', m: 1.08, c: '#c08cff' }, { n: 'S', m: 1.15, c: '#ffcf5a' }];
function rollQ(bonus = 0) { const r = Math.random() - bonus; return r < 0.05 ? 3 : r < 0.25 ? 2 : r < 0.7 ? 1 : 0; }
/* species traits (特性); evolution stage 2 「觉醒」 makes the numbers ×1.5 */
const TRAITS = {
  slime: { n: '弹性', d: '受到的伤害 -10%', dr: 0.1 }, mush: { n: '孢子', d: '攻击时 20% 让目标虚弱 1 回合', onHit: ['weak', 1, 0.2, 0.2] },
  wisp: { n: '鬼火', d: '暴击率 +10%', crit: 0.1 }, bat: { n: '吸血', d: '造成伤害的 15% 回复自己', ls: 0.15 },
  umbrella: { n: '撑伞', d: '开场获得 15% 生命的护盾', sh: 0.15 }, lantern: { n: '照明', d: '全队暴击率 +5%', aura: 0.05 },
  foxfire: { n: '魅惑', d: '被攻击时 20% 让对方迟缓 2 回合', onHurt: ['slow', 2, 0.3, 0.2] }, cat: { n: '闪避', d: '15% 躲开攻击', dodge: 0.15 },
  snow: { n: '寒气', d: '攻击时 20% 让目标迟缓 2 回合', onHit: ['slow', 2, 0.3, 0.2] }, jelly: { n: '带电', d: '被攻击时反弹 15% 伤害', thorns: 0.15 },
  gargoyle: { n: '石肤', d: '防御 +25%', defm: 0.25 }, dog: { n: '忠犬', d: '有队友倒下后攻击 +30%', loyal: 0.3 },
  pumpkin: { n: '烛心', d: '每回合回复 5% 生命', regen: 0.05 }, bird: { n: '疾羽', d: '速度 +20%', spdm: 0.2 },
  imp: { n: '捣蛋', d: '技能冷却 -1 回合', cdm: 1 }, dragon: { n: '龙威', d: '对首领和精英的伤害 +20%', big: 0.2 }
};
/* companion roles → leader skill (first party slot) and ultimate (奥义, needs ♥3) */
const ROLE_G = { '输出': 'atk', '重击': 'atk', '狙击': 'atk', '暴击': 'atk', '连击': 'atk', '治疗': 'heal', '吸血': 'heal', '护盾': 'shield', '坦克': 'shield', '控制': 'slow', '削弱': 'armor', '诅咒': 'armor', '法术': 'skill', '群攻': 'skill' };
const LEADER = { atk: { n: '锋芒', d: '全队攻击 +10%' }, heal: { n: '庇佑', d: '每回合开始全队回复 4% 生命' }, shield: { n: '铁壁', d: '开场全队获得 12% 生命的护盾' },
  slow: { n: '压制', d: '敌方速度 -12%' }, armor: { n: '洞察', d: '敌方防御 -12%' }, skill: { n: '灵力', d: '全队技能伤害 +15%' } };
const ULT = { atk: { n: '绝影', d: '对全体敌人造成 2.4 倍伤害，无视 30% 防御' }, heal: { n: '回春', d: '全队回复 45% 生命并清除负面状态' },
  shield: { n: '不动', d: '全队获得 35% 生命的护盾，自己嘲讽 2 回合' }, slow: { n: '定身', d: '全体 1.3 倍伤害并眩晕 1 回合（首领一半几率）' },
  armor: { n: '蚀骨', d: '全体 1.5 倍伤害，破甲 30%、虚弱 25%，3 回合' }, skill: { n: '焚天', d: '全体 2 倍伤害并灼烧 3 回合' } };
const ELITE = [{ n: '坚硬', k: 'def', m: 1.5 }, { n: '迅捷', k: 'spd', m: 1.4 }, { n: '狂暴', k: 'atk', m: 1.3 }, { n: '再生', k: 'regen', m: 0.06 }];
const BARK = {
  tsun: { ult: '看好了，我只做一次！', ko: '……我、我还没输……', win: '哼，这种程度也敢来？' }, gentle: { ult: '大家，请再坚持一下！', ko: '对不起……我先休息一下……', win: '太好了，大家都没事吧？' },
  play: { ult: '压轴登场——看我的！', ko: '呜哇，被打飞了～', win: '赢啦！晚上要加餐！' }, cool: { ult: '……结束了。', ko: '啧，大意了。', win: '无趣。' },
  shy: { ult: '我、我会努力的！', ko: '呜……好痛……', win: '赢、赢了吗？太好了……' }, sultry: { ult: '让你们见识一下，什么叫女王。', ko: '弄乱我的头发，可是要赔的……', win: '总管，今晚记得奖励我哦。' } };
