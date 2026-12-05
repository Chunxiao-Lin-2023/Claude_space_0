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
  /* round 17: the 28 new companions */
  dew_arrow: { n: '晨露一矢', kind: 'dmg', m: 2.1, cd: 3, pen: 0.4, d: '从最高的树梢射出的一箭，无视 40% 防御' },
  moon_blades: { n: '月下双刃', kind: 'multi', m: 0.45, n2: 5, cd: 2, d: '影子里递出的双刃，随机攻击 5 次' },
  dragon_tail: { n: '逆鳞之怒', kind: 'stun', m: 1.7, cd: 3, p: 0.25, d: '龙尾横扫，强力伤害，25% 眩晕' },
  foxfire_rite: { n: '九尾祈火', kind: 'aoe', m: 0.95, cd: 3, st: ['weak', 2, 0.2], d: '九条尾巴点起狐火，全体伤害并削弱攻击 20%' },
  moon_howl: { n: '月嚎猎杀', kind: 'debuff', m: 1.3, cd: 2, st: ['expose', 2, 0.25], d: '循着气味咬住要害，伤害并破甲 25%' },
  cloud_bless: { n: '云朵祝福', kind: 'heal', m: 1.9, cd: 2, d: '小小的翅膀扑扇几下，大量回复一名队友' },
  broken_halo: { n: '断环斩', kind: 'aoe', m: 0.9, cd: 3, st: ['expose', 2, 0.2], d: '裂开的光环化作剑光，全体伤害并破甲 20%' },
  tide_song: { n: '潮声之歌', kind: 'healall', m: 0.8, cd: 2, d: '深海的歌声，全体回复（按攻击力）' },
  jelly_hug: { n: '果冻抱抱', kind: 'shield', m: 0.4, cd: 3, d: '软乎乎地抱住最危险的队友，护盾（最大生命 40%）' },
  unsent_letter: { n: '未寄之信', kind: 'dot', m: 0.85, cd: 3, st: ['curse', 3, 0.4], d: '两百年的思念缠上对方，伤害并诅咒 3 回合' },
  trick_box: { n: '机关匣', kind: 'aoe', m: 0.8, cd: 3, st: ['expose', 2, 0.2], d: '藏在舞台下的机关一齐弹出，全体伤害并破甲 20%' },
  shield_wall: { n: '英灵盾墙', kind: 'shield', m: 0.18, cd: 4, all: 1, d: '女武神立起盾墙，全队护盾（最大生命 18%）' },
  oni_club: { n: '鬼王棒', kind: 'dmg', m: 2.0, cd: 3, d: '狼牙棒当头砸下，强力单体伤害' },
  frozen_breath: { n: '冰封吐息', kind: 'aoe', m: 0.7, cd: 3, st: ['slow', 2, 0.4], d: '一口寒气吹过湖面，全体伤害并迟缓 40%' },
  tengu_wind: { n: '天狗风斩', kind: 'multi', m: 0.7, n2: 3, cd: 2, d: '借山风连出三剑，随机攻击 3 次' },
  feather_rain: { n: '彩羽雨', kind: 'multi', m: 0.4, n2: 6, cd: 2, d: '五颜六色的羽毛落下来，随机攻击 6 次' },
  naihe_soup: { n: '奈何汤', kind: 'heal', m: 1.5, cd: 2, st: ['rage', 2, 0.25], d: '一碗慢火熬的热汤，回复一名队友并提升攻击 25%' },
  bell_prank: { n: '铃兰恶作剧', kind: 'debuff', m: 1.1, cd: 2, st: ['weak', 2, 0.3], d: '花粉撒进对方眼睛，伤害并削弱攻击 30%' },
  card_flurry: { n: '飞牌戏法', kind: 'multi', m: 0.6, n2: 4, cd: 3, d: '袖子里飞出一整副牌，随机攻击 4 次' },
  broadside: { n: '舷炮齐射', kind: 'aoe', m: 0.9, cd: 3, d: '“全体开炮！”全体伤害' },
  fresh_tea: { n: '一盏新茶', kind: 'healall', m: 1.0, cd: 3, d: '雨天里的一盏热茶，全体回复（按攻击力）' },
  talisman_hop: { n: '镇尸符', kind: 'taunt', m: 0.55, cd: 3, d: '符纸一歪蹦到最前面，嘲讽 2 回合，防御大增' },
  leaf_double: { n: '树叶替身', kind: 'shield', m: 0.16, cd: 3, all: 1, d: '变出一排带尾巴的替身，全队护盾（最大生命 16%）' },
  star_fall: { n: '星轨坠落', kind: 'aoe', m: 1.05, cd: 3, d: '拨动星轨，让流星落在敌阵里，全体伤害' },
  alpha_roar: { n: '族长之威', kind: 'debuff', m: 0.8, cd: 3, st: ['weak', 2, 0.35], d: '狼族族长的一声低吼，伤害并削弱攻击 35%' },
  checkmate: { n: '步步紧逼', kind: 'debuff', m: 1.1, cd: 3, st: ['expose', 2, 0.35], d: '把对手逼到角落，伤害并破甲 35%' },
  twin_tail: { n: '双尾勾魂', kind: 'drain', m: 1.4, cd: 2, pct: 0.55, d: '两条尾巴缠住对方，伤害并回复伤害的 55%' },
  serpent_coil: { n: '青蛇缠', kind: 'stun', m: 1.0, cd: 3, p: 0.6, d: '绕着对方一圈一圈地缠上去，伤害，60% 眩晕' },
  /* foes only */
  hero_slash: { n: '勇者之剑', kind: 'dmg', m: 1.8, cd: 2, d: '强力斩击' },
  wolf_charge: { n: '狼骑冲锋', kind: 'stun', m: 1.6, cd: 3, p: 0.5, d: '骑狼直冲敌阵，强力伤害，50% 眩晕' },
  talon_dive: { n: '鹰爪俯冲', kind: 'multi', m: 0.45, n2: 5, cd: 2, d: '从高空连续俯冲，随机攻击 5 次' },
  sand_blade: { n: '沙暴弯刀', kind: 'dmg', m: 1.7, cd: 2, pen: 0.25, d: '卷着黄沙的一刀，无视 25% 防御' },
  silk_web: { n: '银丝罗网', kind: 'stun', m: 0.9, cd: 3, p: 0.65, d: '撒出一张银网，伤害，65% 眩晕' },
  heron_arrow: { n: '鹭羽穿云', kind: 'dmg', m: 2.2, cd: 3, pen: 0.3, d: '三百步外的一箭，无视 30% 防御' },
  field_aid: { n: '战地包扎', kind: 'healall', m: 0.9, cd: 3, d: '手脚麻利地给全队包扎，全体回复' },
  aegis_oath: { n: '圣盾誓言', kind: 'taunt', m: 0.5, cd: 3, d: '举盾立誓，嘲讽 2 回合，防御大增' },
  velvet_decree: { n: '城主手令', kind: 'debuff', m: 1.1, cd: 3, st: ['expose', 2, 0.3], d: '一纸手令断了对方的补给，伤害并破甲 30%' },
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
    bio: '丢了王座的魅魔女王，夜蔷从前的主人。她来当铺，本想把逃走的账房抢回去。', like: '红酒、被人仰望、嘴硬' },
  /* round 17: 28 new companions (they join through the new main line 《百夜赎月》, story3 `join:`) */
  ailin: { n: '艾琳', t: '森精灵弓手', e: 'wood', role: '狙击', st: [118, 25, 8, 14], sk: 'dew_arrow', job: ['mojing', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '住在魔境之森最高那棵树上的精灵弓手，箭从不落空。她来当铺典当一根“射不中的箭”，说那是她唯一一次失手。', like: '晨露、松果、安静地看人' },
  yelan: { n: '夜澜', t: '暗精灵刺客', e: 'dark', role: '连击', st: [118, 20, 8, 18], sk: 'moon_blades', job: ['dilao', 0.4], style: '3d', exp: 5, route: { k: 'story' },
    bio: '地下城的暗精灵刺客，接了刺杀总管的委托，却在动手前被一碗夜宵收买了。', like: '月光、刀刃的寒气、甜汤圆（不承认）' },
  chilin: { n: '赤鳞', t: '火龙公主', e: 'fire', role: '重击', st: [165, 22, 12, 8], sk: 'dragon_tail', job: ['hunhuo', 0.4], style: '3d', exp: 5, route: { k: 'story' },
    bio: '火龙一族的公主，离家出走时把自己的逆鳞当了换路费，现在想赎回来却付不起利息。', like: '金币、温泉、被夸鳞片漂亮' },
  yuzao: { n: '玉藻', t: '九尾狐仙', e: 'light', role: '法术', st: [125, 21, 9, 11], sk: 'foxfire_rite', job: ['hunhuo', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '修行千年的九尾狐仙，说自己是来考察人间烟火的。她每条尾巴都记着一段旧情，最后一条还空着。', like: '油豆腐、香火、看人脸红' },
  cangyue: { n: '苍月', t: '狼族猎手', e: 'water', role: '输出', st: [145, 22, 11, 14], sk: 'moon_howl', job: ['mojing', 0.3], style: '3d', exp: 5, route: { k: 'story' },
    bio: '霜原狼族最年轻的猎手，鼻子灵得能闻出谎话。她追着一头雪怪进了城，然后迷路了。', like: '烤肉、满月、被挠下巴' },
  baiyu: { n: '白羽', t: '见习天使', e: 'light', role: '治疗', st: [125, 15, 11, 12], sk: 'cloud_bless', job: ['hunhuo', 0.3], style: '3d', exp: 5, route: { k: 'story' },
    bio: '天界派来“监督魔王城”的见习天使，翅膀太小飞不高，第一天就掉进了城堡的花园。', like: '云朵面包、赞美诗、软软的枕头' },
  anling: { n: '黯翎', t: '堕天剑士', e: 'dark', role: '输出', st: [150, 23, 11, 12], sk: 'broken_halo', job: ['xunlian', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '被天界放逐的剑士，光环裂了一道缝。她不说为什么堕天，只说“那天我选了自己想守护的东西”。', like: '雨声、黑咖啡、没人打扰的屋顶' },
  shanhu: { n: '珊瑚', t: '人鱼歌姬', e: 'water', role: '治疗', st: [130, 16, 11, 11], sk: 'tide_song', job: ['shitang', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '深海人鱼族的歌姬，用歌声换来一双腿上岸寻找失踪的姐姐。上岸以后最大的烦恼是不会穿鞋。', like: '贝壳、潮声、热乎乎的鱼汤' },
  bobo: { n: '波波', t: '史莱姆娘', e: 'water', role: '护盾', st: [140, 16, 13, 13], sk: 'jelly_hug', job: ['shitang', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '城堡下水道里长大的史莱姆，修炼成了人形。软乎乎、黏人、什么都想尝一口。', like: '果冻、泡澡、被抱着' },
  youlan: { n: '幽兰', t: '古宅幽灵', e: 'dark', role: '诅咒', st: [118, 22, 8, 12], sk: 'unsent_letter', job: ['denglong', 0.4], style: '3d', exp: 5, route: { k: 'story' },
    bio: '在城郊古宅里飘了两百年的幽灵小姐，生前是位等信的闺秀。她来当铺，想当掉那封没寄出去的信。', like: '兰花、旧信纸、有人陪她说话' },
  yinling: { n: '银铃', t: '双子魔术师·妹', e: 'water', role: '法术', st: [120, 21, 9, 12], sk: 'trick_box', job: ['mojing', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '双子魔术师里的妹妹，安静害羞，所有魔术的机关都是她做的。她说不清自己是更怕人群，还是更怕离开姐姐。', like: '安静的角落、精巧的机关、姐姐的背影' },
  bulin: { n: '布琳', t: '女武神', e: 'light', role: '坦克', st: [195, 15, 17, 7], sk: 'shield_wall', job: ['xunlian', 0.4], style: '3d', exp: 5, route: { k: 'story' },
    bio: '负责把英灵带回天界的女武神，名单上写着总管的名字——可她觉得这一定是搞错了，于是留下来“调查”。', like: '蜂蜜酒、盾牌保养、英勇的故事' },
  hongye: { n: '红叶', t: '鬼族酒豪', e: 'fire', role: '重击', st: [170, 22, 12, 8], sk: 'oni_club', job: ['hunhuo', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '东边鬼族的女头领，一只角，一个大酒葫芦。她听说魔王城的酒好，就带着狼牙棒上门“拜访”了。', like: '烈酒、摔跤、豪爽的人' },
  xueqi: { n: '雪绮', t: '雪女', e: 'water', role: '控制', st: [130, 19, 10, 12], sk: 'frozen_breath', job: ['dilao', 0.3], style: '3d', exp: 5, route: { k: 'story' },
    bio: '霜原深处的雪女，呼吸能让湖面结冰。她来城里，是因为听说人类的手是暖的，想确认一下。', like: '初雪、刨冰、暖和的手' },
  yayu: { n: '鸦羽', t: '天狗剑客', e: 'dark', role: '连击', st: [122, 20, 9, 18], sk: 'tengu_wind', job: ['xunlian', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '山中天狗一族的剑客，戴着半张面具，骄傲得不肯低头。她输给了总管一盘棋，只好按约定留下来做护卫。', like: '下棋、山风、团子' },
  jiujiu: { n: '啾啾', t: '小鸟人信使', e: 'wood', role: '连击', st: [115, 18, 8, 20], sk: 'feather_rain', job: ['denglong', 0.3], style: '3d', exp: 5, route: { k: 'story' },
    bio: '哈比族的送信员，翅膀上的羽毛五颜六色。她把总管的城堡当成了中转站，每天都来歇脚吃面包屑。', like: '面包屑、亮晶晶的东西、唱歌' },
  mengniang: { n: '孟娘', t: '奈何汤铺掌柜', e: 'dark', role: '治疗', st: [145, 16, 12, 9], sk: 'naihe_soup', job: ['shitang', 0.45], style: '3d', exp: 5, route: { k: 'story' },
    bio: '在奈何桥头熬了几百年汤的掌柜，看上去五十上下，风韵犹存，说话慢悠悠的。她说自己“什么样的人都见过”，却第一次见到总管这样不肯喝汤的。', like: '熬汤、听故事、年轻人陪她说话' },
  linglan: { n: '铃兰', t: '花仙子', e: 'light', role: '削弱', st: [120, 20, 9, 17], sk: 'bell_prank', job: ['denglong', 0.3], style: '3d', exp: 5, route: { k: 'story' },
    bio: '住在铃兰花里的妖精，只有巴掌大时最爱恶作剧，变大以后还是爱恶作剧。', like: '花蜜、捉迷藏、亮闪闪的露珠' },
  jinling: { n: '金铃', t: '双子魔术师·姐', e: 'fire', role: '连击', st: [120, 20, 8, 18], sk: 'card_flurry', job: ['dangpu', 0.3], style: '3d', exp: 5, route: { k: 'story' },
    bio: '巡回马戏团的双子魔术师里的姐姐，活泼爱闹，负责把观众逗笑。妹妹银铃在哪里，她就在哪里。马戏团散了，姐妹俩来当铺押下一顶魔术帽。', like: '掌声、变戏法、捉弄妹妹' },
  kalin: { n: '卡琳', t: '海盗船长', e: 'water', role: '输出', st: [148, 23, 11, 12], sk: 'broadside', job: ['dangpu', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '黑帆海盗团的船长，船沉了，人还很潇洒。她来当铺押下船长帽，说要招募新船员——第一个目标是总管。', like: '朗姆酒、海图、赢下的赌局' },
  wenwan: { n: '温婉', t: '茶馆老板娘', e: 'light', role: '治疗', st: [132, 16, 11, 11], sk: 'fresh_tea', job: ['dangpu', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '妖市口那家小茶馆的年轻老板娘，丈夫三年前出海没有回来，她守着茶馆等到不再等。她来当铺，想当掉那枚旧戒指。', like: '新茶、雨打屋檐、有人夸她的点心' },
  xiaofu: { n: '小符', t: '僵尸道姑', e: 'dark', role: '坦克', st: [190, 14, 18, 6], sk: 'talisman_hop', job: ['denglong', 0.3], style: '3d', exp: 5, route: { k: 'story' },
    bio: '额头贴着符纸的小僵尸，符纸一掉就会到处乱跳。她其实是位迷糊的道姑，把镇尸符贴在了自己头上。', like: '糯米团、跳格子、太阳下山' },
  tuanzi: { n: '团子', t: '狸猫妖', e: 'wood', role: '护盾', st: [140, 16, 12, 13], sk: 'leaf_double', job: ['shitang', 0.3], style: '3d', exp: 5, route: { k: 'story' },
    bio: '会变身的狸猫妖，变什么都会留下一条尾巴。她在夜市摆摊卖“变身体验”，生意惨淡。', like: '树叶、肚子被摸、团子（同名的那种）' },
  xingyao: { n: '星瑶', t: '占星师', e: 'light', role: '法术', st: [118, 22, 8, 11], sk: 'star_fall', job: ['mojing', 0.4], style: '3d', exp: 5, route: { k: 'story' },
    bio: '从星空坠落的星灵，能读懂星轨。她说总管的命星和她的连在一起，这件事让她很困扰。', like: '夜空、望远镜、安静的城垛' },
  canglan: { n: '苍岚', t: '狼族族长', e: 'water', role: '坦克', st: [185, 16, 16, 9], sk: 'alpha_roar', job: ['xunlian', 0.4], style: '3d', exp: 5, route: { k: 'story' },
    bio: '霜原狼族的族长，苍月的母亲。女儿跑进魔王城不回家，她亲自来接人，结果自己也被城里的热汤留住了。', like: '清冷的月夜、族人平安、女儿听话（从来没有过）' },
  liuruyan: { n: '柳如烟', t: '妖市商会会长', e: 'fire', role: '削弱', st: [135, 22, 10, 15], sk: 'checkmate', job: ['dangpu', 0.45], style: '3d', exp: 5, route: { k: 'story' },
    bio: '妖市商会的会长，三十多岁，手腕老练，半条街的铺子都欠她人情。她亲自来当铺谈一笔“长期合作”，合作对象是总管本人。', like: '好茶、聪明人、把对手逼到角落' },
  maoyou: { n: '绯绡', t: '猫又', e: 'dark', role: '吸血', st: [140, 23, 10, 15], sk: 'twin_tail', job: ['dilao', 0.4], style: '3d', exp: 5, route: { k: 'story' },
    bio: '活了两百年的猫又，两条尾巴，一双会勾人的眼睛。她在妖市开了家猫咖，来当铺是想“收购”总管。', like: '鲜鱼、晒太阳、看人手足无措' },
  biyi: { n: '碧漪', t: '青蛇舞姬', e: 'wood', role: '控制', st: [130, 19, 9, 14], sk: 'serpent_coil', job: ['dilao', 0.35], style: '3d', exp: 5, route: { k: 'story' },
    bio: '西湖边修行了五百年的青蛇，化作人形在妖市跳舞。她的瞳孔是竖的，笑起来像在打量猎物——其实只是近视。', like: '雨天、雄黄酒以外的一切酒、缠着人说话' },
  /* round 18: enemy commanders — captured in 攻城掠营 (42_conq.js), then won over in the captive camp */
  langya: { n: '狼牙', t: '狼骑营统领', e: 'wood', role: '重击', st: [175, 24, 13, 11], sk: 'wolf_charge', job: ['xunlian', 0.35], style: '3d', exp: 5, route: { k: 'conq', r: 'wolfcamp' },
    bio: '草原狼骑营的女统领，左眉一道旧疤，说话只说半句。她的狼比她爱笑。', like: '烤肉、烈酒、不废话的人' },
  qiongyu: { n: '琼羽', t: '鹰崖女王', e: 'wood', role: '连击', st: [125, 20, 8, 17], sk: 'talon_dive', job: ['denglong', 0.35], style: '3d', exp: 5, route: { k: 'conq', r: 'eagle' },
    bio: '住在鹰崖顶上的鹰身女王，一双金褐色的大翅膀。自称天空的主人，最爱抢亮晶晶的东西。', like: '亮晶晶的东西、晒太阳、被人夸羽毛漂亮' },
  shayue: { n: '沙月', t: '沙盗女头领', e: 'fire', role: '输出', st: [150, 25, 10, 14], sk: 'sand_blade', job: ['dangpu', 0.35], style: '3d', exp: 5, route: { k: 'conq', r: 'sandfort' },
    bio: '沙海上最有名的女沙盗，只劫贪官和奸商，劫完还要留一张画着笑脸的字条。', like: '金币、骆驼、听人讲笑话' },
  yinzhu: { n: '银蛛', t: '蛛丝洞女王', e: 'dark', role: '控制', st: [140, 19, 11, 13], sk: 'silk_web', job: ['mojing', 0.35], style: '3d', exp: 5, route: { k: 'conq', r: 'spider' },
    bio: '在洞里织了三百年网的蛛女，背后伸着几条银色的蛛足。她说织网和织毛衣差不多，就是更费心。', like: '安静、织东西、有人陪她喝下午茶' },
  mingxian: { n: '明弦', t: '白鹭城弓骑长', e: 'water', role: '狙击', st: [120, 24, 8, 15], sk: 'heron_arrow', job: ['hunhuo', 0.35], style: '3d', exp: 5, route: { k: 'conq', r: 'bailu' },
    bio: '白鹭城外城的女弓骑长，三百步外能射落一片柳叶。弓弦从不离身，睡觉也挂在床头。', like: '清晨的城墙、好马、安静的人' },
  heyu: { n: '鹤语', t: '随军女医官', e: 'water', role: '治疗', st: [130, 16, 10, 12], sk: 'field_aid', job: ['shitang', 0.35], style: '3d', exp: 5, route: { k: 'conq', r: 'medtent' },
    bio: '跟着讨伐军走了七年的女医官。她给敌人也包扎，被骂过很多次，一次也没改。', like: '干净的绷带、热粥、睡一个整觉' },
  lingshuang: { n: '凌霜', t: '圣堂骑士团长', e: 'light', role: '坦克', st: [200, 18, 16, 9], sk: 'aegis_oath', job: ['dilao', 0.35], style: '3d', exp: 5, route: { k: 'conq', r: 'chapel' },
    bio: '圣堂骑士团史上最年轻的女团长，铠甲擦得能照人。她发誓要踏平魔王城——被你俘虏之前。', like: '规矩、晨祷、被人认真比试' },
  zhuyan: { n: '朱颜', t: '白鹭城城主夫人', e: 'fire', role: '削弱', st: [140, 20, 10, 12], sk: 'velvet_decree', job: ['qindian', 0.35], style: '3d', exp: 5, route: { k: 'conq', r: 'manor' },
    bio: '白鹭城城主的遗孀，独自撑着一座城。账算得比谁都精，笑起来却像春天的牡丹。', like: '好茶、听琴、被人当成对手认真对待' }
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
  ['c_anime1', '橘发少女'], ['c_anime2', '晚归的旅人'], ['c_anime3', '金发少年'], ['c_anime4', '落魄商人'], ['c_anime5', '林间猎人'],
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
