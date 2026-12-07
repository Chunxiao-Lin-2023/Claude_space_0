/* ================= (round 59) 对战: two-player versus modes =================
   尸王夜袭 (W.vs 'zk'): 尸城求生 underneath, but one player is the 尸王. The king is a zombie in W.zs (k 'zking', z.ctl = its player),
   so every weapon, turret and mine already hurts it and no zombie ever goes for it; its player (W.p[W.kp]) is flagged gone + zk, which keeps
   it out of targeting, revives, sharing and the lose check. The king's owner moves it (kingMove, like a player moves itself) and sends the
   position; the host copies it onto the zombie every step (zkTick). skills run on cooldowns only (round 68: 尸气 is gone); the survivor wins by living through VS.zk.nights
   nights, the king by knocking the survivor down VS.zk.downs times.
   废城决斗 (W.vs 'duel'): no zombies, everything unlocked, first to the goal in kills. Each player has a stand-in zombie (PVPX[i], z.pv = i) that is
   only in W.zs while the OTHER player's actions run (pvpWrap), so every gun, blast, punch and skill that hits zombies hits it; hurtZombie
   passes the hit on to the player (pvpHurt).
   (round 60) balance + playability pass on both: see README "Round 60". */
let VS_KP = 1, VS_GOAL = 5; // from the room (startGame sets them before newWorld): who plays the king; a duel's kill goal
const VS = {
  // 废城决斗 (round 64: you loot your own kit, hide in buildings and woods, no lock-on, and no damage floor — more health and damage reduction instead)
  pvp: 0.3, mechHit: 7, goals: [3, 5, 10], respawn: 4, inv: 2, invBehind: 3.5, hpK: 3, burnDps: 9, burnMax: 2, // health ×3 (300)
  pvpW: [0.6, 0.7, 0.25, 0.3, 0.35, 0.2, 0.3],       // (round 64) pistol 0.45 → 0.6 (you start with it); shotgun 0.25 → 0.7: its pellets mostly miss a thin target      // per gun (pistol, shotgun, rifle, sniper, crossbow, flamer, launcher); anything else ×pvp
  knife: 0.6, aux: 0.15, evoK: 0.6, drone: 0.15, mechGun: 0.4, vehGun: { 6: 0.5 }, // the knife; 千臂's extra guns; 疾风's drones; mech weapons; the tank's gun
  vehArm: { 1: 0.85, 2: 0.8, 3: 0.75, 4: 0.5, 5: 0.75, 6: 0.4, 7: 0.75 }, // (round 64) what a rider takes from the other player, by vehicle
  armPiece: [0.1, 0.08, 0.05], armSet: [0.1, 0, 0], hullEq: [600, 0.2], // (round 65) by set (蜘蛛, 疾光, 千臂): each piece worn −10% / −8% / −5%, a full set ×0.6 / ×0.76 / ×0.85; a mech hull lasts 600 + 0.2 × hull of player damage
  spiderSense: 12,                                     // (round 65) a full 蜘蛛 set feels anyone hidden within 12; 疾光 (full) firing from cover stays hidden; 千臂 (full) can't hide in woods / grass
  trail: 0.1, trailMax: 3, bounty: 2, // +10% damage a point behind (up to 3); 2+ behind: longer cover on respawn
  dodgeK: 1, bikeDodgeK: 0.375, /* (round 65) 疾光's dodge works fully against a player again (12% / 25%) */ batK: 1.5, fuelK: 1.67, regenK: 0.5, // dodges halved (bike 40% → 15%), mech battery ×1.5 drain, planes' fuel ×1.67 drain, hull regen ×0.5
  heal: 6, healAfter: 6, evoPer: 10,                   // out of a fight 6 s: +6 hp/s; 10 player damage from a mech = 1% 进化
  zone: { r0: 120, r1: 22, wait: 240, T: 420, dps: 12 }, time: 900, start: 4, spawnD: [70, 110], respawnD: [40, 70], dropEvery: 50, dropMax: 2,
  terr: { cover: 0.6, high: 1.15, highZ: 1.15 }, /* (round 71) low cover between you and the shooter: ×0.6; shooting down from a floor up: ×1.15 */
  see: { lurk: 9, still: 1.2, smoke: 3, high: 5, step: 13, stepV: 2.6, eng: 32, gun: 50, close: 4, bush: 7, shot: 1.5 },               // (round 64) hidden in woods / tall grass unless within 7, indoors unless within 4 or in the same building; firing shows you for 1.5 s
  loot: { t: 0.5, t2: 150, t3: 240, gear: 0.42, pace0: 4, pace: 2, ahead: 0.15, aheadMin: 0.3, behind: 0.12, behindMax: 1.6, capAhead: 4, dropBest: 2, medCap: 4, nadeCap: 4 },
  zk: {
    nights: 5, downs: 3, back: 5, backInv: 6, backAt: { camp: 30, min: 35, max: 60 }, disperseR: 18, duskD: 24, sumMinD: 8, sumRise: 0.6, /* (round 89) the night summon comes up at least 8 from a survivor, climbing out 0.6 s; the king comes up at dusk at least 24 from the survivor; back from a knock-down: 6 s untouchable, away from the king, and its zombies round the body crumble */ hp: 3000, hpN: 400, /* (round 78) 3500 / 500 */ spd: 5.6, mechClaw: 1.6, /* (round 78) 2.5 → 1.6 */ svK: 1.3, /* (round 78) survivors' hits on the king ×1.3 */ snakeCk: { wait: 3, still: 1.5 }, /* (round 78) 毒蛇 melts away after 3 s without biting or being hit, 1.5 s of it standing still (was 1.5 s, moving or not) */ vehMin: 0.6, kq: 3, /* (round 64) faster than you on foot (4.4); tears mech armour ×2.5 (round 78: ×1.6); vehicle armour stops at most 40% of it */ hpGear: 0.5, respawnDay: 15, respawnNight: 9,
    lvK: 3, lvMax: 8, lvW: { veh: { bike: 0.5, armor: 1.2, tank: 1.6, jet: 1.4 }, gun: 1, arm: 0.6, set: 0.8, mup: 0.5, gup: 0.4, bp: 0.3 }, /* (round 70) the king's level (every "+n" below): what the survivors have built up, not the night — about 3 points a level, at most 8 */
    nat: 0.5, cap: 38, capN: 4, /* (round 89) 45 + 5n → 38 + 4n */ capDay: 30, capDayN: 3, capDay0: 20, /* (round 79) 30 + 4n / 16 / 10 → 45 + 5n / 30 + 3n / 20 */ /* (round 68) 尸气 is gone: skills only have cooldowns. Fewer, stronger zombies: caps were 60 + 6n / 30 / 20 */
    day: { soul: 22, surf: { n: 2, n0: 0, T: 20, dmg: 0.6, out: 0.15 }, sum: { n: 4, n0: 2, minD: 10, tell: 0.8 }, trap: { max: 10, regen: 30, live: 6, arm: 0, grab: 1.2, wave: 4, ev: 1, warn: 1, R: 3.4, core: 2, band: 1.2, gaps: 2, rise: 0.6, riseTaken: 1.5, vehSlow: 0.4, hold: 2, /* (round 86) the ground cracks in a ring first (warn s) with gaps; the middle (core) and the cracked ring (R ± band) hold you `grab` s when it bursts; the zombies rise on the ring (rise s: no bite, take ×riseTaken); vehicles ×vehSlow while it cracks */ pick: 4.5, sense: 8 }, pos: { n0: 0, cd: 10, out: 2, R: 7, skCd: 6 }, eye: { first: [6, 14], every: [20, 42], pair: 0.35 } /* (round 87) an evil eye over the survivor now and then while the king is under the ground (the first 6-14 s after it goes down, then every 20-42 s; 35% with two small ones) */ /* (round 81c) traps: 10 charges, one back every 30 s, live at once, 6 at a time; easier picking */ }, /* (round 79) the king by day: a soul under the ground. 现身 2 a day × 20 s (claws ×0.6; back down after losing 15%); 4 remote waves a day (≥ 10 from anyone, 0.8 s warning); 5 traps a day, 3 live at once, armed after 5 s: a hand holds the one who opens it for 2 s and 5 强化 II climb out; possess one of its zombies (10 s after it dies). The first day: 2 waves, 3 traps, no 现身, no possessing */
    wave: { d: 8, dN: 2, n: 9, /* (round 88) night 8 → 10; (round 89) → 9 + 2n */ nN: 2, hp: 1.4, hpN: 0.2, spd: 1.15, elite: 1.5, evDay: 1, evNight: 2, iii: 2, iiiLv: 5 }, /* (round 79) day remote wave 8 + 2n, night 8 + 3n (was 4 + n / 6 + 2n); HP ×(2 + 0.25n) → ×(1.4 + 0.2n) since the 强化 stage now multiplies it (day I ×1.6, night II ×2.3; from level 5 two of each night wave are III) */ /* (round 68) each summon's wave: day 4 + n, night 6 + 2n (was 10 + 2n / 16 + 3n); HP ×(2 + 0.25n), speed ×1.15; the elite ×1.5 HP */
    guard: { n: 3, nN: 1, night: 4, nightN: 1, cap: 5, capN: 1, hp: 3, share: 0.35, shareN: 0.35, /* (round 78) 0.5 / 0.6; (round 89) 0.45 → 0.35 */ R: 5 }, /* (round 67) 尸卫 round the king; while one is within 5 it takes 50% (night 60%) of the king's damage. (round 68) fewer, tougher: 3 + n by day, 4 + n at night, at most 5 + n (was 6 + n / 8 + 2n / 10 + 2n), HP ×3 (was ×1.5) */
    psn: { per: 0.1, max: 4, T: 4 }, /* (round 67) 尸毒: each bite of the king's zombies −10% speed, up to 4 stacks, 4 s */
    mechTaken: 0.65, dayTaken: 1.2, dayClaw: 0.8, nightClaw: 1.0, /* (round 78) 1.4 → 1.2; (round 79) → 1.0 */ nightSpd: 1.2, /* (round 89) 1.3 → 1.2 */ day0Claw: 0.7, nightCd: 0.6, /* (round 65) night: claw ×1.15 → ×1.4, speed ×1.15 → ×1.3, every cooldown ×0.6 */
    minDmg: 2, minDmgN: 1.15, minDmgD: 0.8, /* (round 68) was 1.5; (round 89) 1.3 → 1.15 */ swarmSlow: 0.6, swampSlow: 0.45, srchRev: 4, ping: { r: 20, off: 14, every: 8, T: 20, lk: 12 }, day0: { floor: 0.3, inv: 1.5 }, /* (round 77) the first day: no pings at all, and the king can't knock anyone down (they stop at 30%, 1.5 s untouchable) */ /* (round 77) by day a noise shows the king a 20-cell circle somewhere around the survivor (it can be off by 14), at most every 8 s, for 20 s; the last real sighting stays 12 s; no screen-edge arrow for either */ /* (round 65) its own zombies bite ×1.5 (×1.95 at night), grab vehicles (×0.6 speed) and don't let a moving one through; a survivor searching is on the king's map for 4 s */
    blade: { k: 0.5, /* (round 78) 0.7 */ R: 11, RN: 14, spd: 20, cd: 3.5, /* (round 79) 2.4 */ w: 0.8 }, /* (round 65) every claw swing also throws a 尸气刃 (70% of the claw) down a line, one every 2.4 s (×0.6 at night) */
    regen: 0.02, regenAfter: 6, shockR: 7, shockStun: 1.5, visDay: 22, visNight: 28, warnR: 22, revealR: 32, fuzzy: 6, aimR: 16, /* (round 64) sees farther; summons land up to 16 away */
    leap: { R: 15, cd: 3, /* (round 79) 2 */ crouch: 0.35, T: 0.36, r: 2.2, stg: 0.8, off: 1 }, /* (round 76) a 0.35 s crouch first (the landing ring shows on the survivors' screens), it lands where the king aimed (not homing), hits within 2.2 of where it lands; a miss leaves it staggered 0.8 s */ /* (round 75) R 8 → 12, cd 3 → 2, T 0.32 → 0.36; the landing claw always throws a rider off a light vehicle */ /* (round 74) 跃斩: 重爪 with nobody in reach but someone 3–8 cells ahead → it pounces first and claws on landing; every 3 s (×0.6 at night) */
    claw: { dmg: 26, dmgN: 3, /* (round 78) 36 / 4 */ cd: 0.9, /* (round 79) 0.6 */ reach: 3.0, arc: 1.5, bdmg: 140, kb: 6 }, /* (round 64) was 26 / 3 / 0.75 s / reach 1.75: it couldn't hit anyone; (round 72) reach 2.4 → 3.0, arc 1.2 → 1.5 */
    /* (round 72) five forms, each with its own attack (left button) and skill (right button / Space); 1–5 or Q / E switch, 1 s apart.
       who: how it moves ('k' the giant tramples rocks, fences, crates and cars but not walls or doors; 'q' a small beast also slips through doors into buildings; fly: over everything).
       hop: how many floors it climbs up a ledge by pushing into it. taken: damage it takes. rmb: the old skill it casts. */
    forms: [
      { k: 'king', n: '尸王', ic: '👑', spd: 1.15, /* (round 75) 1 → 1.15 */ taken: 0.85, who: 'k', hop: 1, r: 0.6, h: 3.2, lmb: '重爪', rmb: '咆哮', sk: 7, rmbN: '尸卫扑抱', skN: 8, tip: '巨大、最耐打：左键重爪（先抬爪 0.25 秒、方向锁定，再大范围横扫；每 2.4 秒甩出一道尸气刃）；瞄准处在 15 格内、身边没人时先跃斩：蹲 0.35 秒（幸存者能看到落点紫圈），跳到瞄准处砸一圈、把人掀下车；扑空就硬直 0.8 秒、受伤 ×1.5，右键咆哮（护盾 + 狂化屏幕里所有丧尸；夜里换成尸卫扑抱）；能踩过石头、栅栏、箱子、车；夜里尸群咬中的人带猎印时，跃斩够 24 格、直接扑到他身上' },
      { k: 'wolf', n: '恶狼', ic: '🐺', spd: 1.45, taken: 1.15, who: 'q', hop: 1, r: 0.45, h: 1.5, lmb: '撕咬', rmb: '冲锋', sk: 3, rmbN: '狼群', skN: 9, tip: '最快：左键撕咬（先蓄 0.18 秒再往前扑咬）；夜里瞄准处在 8 格内先扑咬：蹲 0.25 秒（亮粉圈），扑过去咬一口、把人掀下车，扑空硬直 0.5 秒（猎印时 14 格、直接扑到他身上）；右键白天狂奔冲锋，夜里狼群包抄；能钻进屋里' },
      { k: 'snake', n: '毒蛇', ic: '🐍', spd: 1.15, /* (round 75) 1 → 1.3; (round 76) → 1.15: by day no form but the wolf outruns a bike */ taken: 1, who: 'q', hop: 1, r: 0.6, h: 1.3, /* (round 78) 0.4 / 0.8: bullets flew over it */ lmb: '毒牙', rmb: '尸遁', sk: 4, rmbN: '蛇窟', skN: 10, tip: '3 秒不出手、没挨打、停下 1.5 秒就慢慢隐身（5 格外看不见，挨打就现形，第一口 ×1.6）：左键毒牙（先蓄 0.2 秒；叠 2 层尸毒，开车的只慢一半，医疗包能解）；瞄准处在 11 格内先窜咬：蹲 0.35 秒（亮绿圈），扑空硬直 0.5 秒，右键尸遁（钻到地下，从瞄准处冒出来掀翻人；夜里换成蛇窟）；猎印时窜咬够 17 格、直接扑到他身上；能钻进屋里' },
      { k: 'frog', n: '毒蛙', ic: '🐸', spd: 1.1, taken: 1, who: 'q', hop: 2, r: 0.5, h: 1.3, lmb: '毒舌', rmb: '腐沼', sk: 1, rmbN: '尸潭', skN: 11, tip: '左键毒舌（22 格，把人卷到面前、掀下车；勾带猎印的人自动瞄准、冷却减半），右键腐沼（夜里换成尸潭：沼里爬出尸群）；一跳能上两层高；能钻进屋里' },
      { k: 'bat', n: '尸蝠', ic: '🦇', spd: 1.3, /* (round 75) 1.2 → 1.6; (round 76) → 1.3 */ taken: 1.25, fly: 1, r: 0.6, h: 1.4, lmb: '俯冲', rmb: '召唤', sk: 0, rmbN: '召唤', skN: 0, /* (round 88) at night each form's right button is its own squad (skN) */ tip: '在天上飞，翻墙过楼：左键俯冲（瞄准处 10 格内先亮红圈，0.4 秒后砸下来一片伤害）；2 秒内被打掉 4% 血就被打下来，在地上待 1.5 秒，右键召唤尸潮（尸群 + 尸卫 + 尸犬）；猎印时俯冲够 16 格、落在他身上；受伤 ×1.25' },
    ],
    formCd: 1, flyH: 3.2, skForm: [4, 3, 3, 1, 2, 2, 0, 0, 0, 1, 2, 3], /* which form each old skill belongs to (tests and the computer still cast by skill) */
    bite: { cd: 0.55, /* (round 79) 0.35 */ k: 0.55, reach: 2.3, arc: 1.1, lunge: 7 }, fang: { cd: 1.0, /* (round 79) 0.7 */ k: 0.6, reach: 2.8, arc: 1.0, psn: 2, R: 11, lcd: 2, /* (round 79) 1.2 */ crouch: 0.35, T: 0.24, r: 1.6, stg: 0.5 } /* (round 75) reach 2.5 → 2.8; 窜咬 every 1.2 s; (round 76) 窜咬 R 9 → 11 to the aim point, crouch 0.35 s, area r 1.6, misses stagger 0.5 s */, tongue: { cd: 6 } /* (round 79) 4.5 */, dive: { cd: 1.6, /* (round 79) 1.0 */ k: 0.9, r: 2.6, R: 10, fall: 0.4 } /* (round 76) it lands 0.4 s after the click, a red ring marking where */,
    pounce: { R: 8, cd: 2.5, crouch: 0.25, T: 0.22, r: 1.5, stg: 0.5, k: 0.8, off: 1 }, /* (round 88) the 恶狼's 扑咬 at night (folded into the bite): a crouch, a leap to the aim point, a bite that throws a rider off; a miss staggers it */
    mark: { T: 4, /* (round 90) 3 → 4 */ R: [24, 14, 17, 0, 16], /* (round 90) 22/12/15/14 → 24/14/17/16 */ R1: [18, 10, 13, 0, 12], snap1: 0.8, spd: 1.25, rest: 0.6, near: 4, crouch: 0.7, snap: 1.2, tongue: 0.5 }, /* (round 90) two tiers: R1/snap1 while one of the night squad's zombies is still alive (跃斩 15 → 18, 扑咬 8 → 10, 窜咬 11 → 13, 俯冲 10 → 12, 毒舌 0.45 → 0.8 rad); with a 猎印 out the king also runs ×1.25, but only one attack: the first one at / landing on a marked survivor uses every mark up and the king stands still 0.6 s after it */ /* (round 88) 猎印: a survivor a night squad's zombie hits is marked 3 s; then the form's gap-closer reaches R[form] (跃斩 22, 扑咬 12, 窜咬 15, 俯冲 14) and lands on them when the aim is within 4 of them, crouching ×0.7; the tongue snaps onto them from 1.2 rad and cools ×0.5 */
    clutch: { r: [0, 0, 1.2, 1.5], slow: [1, 1, 0.8, 0.7], veh: 0.5, dps: 2.5, dpsN: 0.25, /* (computer-vs-computer, 6 nights: ×0.7 / 0.6 and 5 / s took the knock-downs 2 → 9; these 4) */ tick: 0.5, cap: 3 }, /* (round 90e) 强化 II / III zombies grab at whoever passes: within r (+ its body) of one you're slowed (the strongest counts; half on a vehicle, not in a mech or the air) and lose dps (+ dpsN per level) each, up to 3 of them */
    sq: { n: 3, per: 3, cap: 14, iiiLv: 5 }, /* (round 88) a night squad: 3 + 1 per 3 levels, at most 14 alive; from level 5 one of them a stage higher */
    chase: { burst: 1.8, burstV: 1.3, burstT: 2, recover: 2, /* (round 79) 1.2; (round 89) 1.6 → 2 */ offProt: 4, wind: [0.25, 0.18, 0.2], stgTaken: 1.5, batDown: 0.04, batWin: 2, batT: 1.5, psnVeh: 0.5 } /* (round 76) the chase: a survivor the king hits runs ×1.8 (in a vehicle ×1.3) for 2 s; the king can't attack again for 1.2 s; thrown off a vehicle → 4 s before it can happen again; wind-up before the claw / bite / fang lands (direction locked when it starts); staggered → takes ×1.5; the 尸蝠 knocked down by 4% of its health in 2 s (1.5 s on the ground); 尸毒 slows a vehicle half as much */ /* (round 75) R 5 → 8, cd 1.1 → 1.0 */,
    sk: [ /* (round 65) after Identity V's hunters (a patroller, a chain hook, a rocket charge) and the 能力者' own tricks (cloak, swamp, shield), stronger */
      { n: '召唤尸潮', s: '召唤', cd: 9, /* (round 79) 14 */ hounds: 2, life: 20, dmg: 22, dmgN: 3, /* (round 78) 30 / 4 */ r: 2, slowT: 3, tip: '瞄准处（16 格内）钻出一队精壮的狂暴丧尸（白天 4 + 等级只，夜里 6 + 2×等级只，血量 ×2 起、更快、咬得更狠），咬中让人中尸毒变慢、会扒住车；身边再围上几只尸卫替你挡伤害（血量 ×3，挡一半，夜里六成），外加一只追猎尸犬；等级 2 起带 1 只精锐' }, /* (round 68) cd 4 → 14, no 尸气 */
      { n: '腐沼', s: '腐沼', cd: 14, /* (round 68) 12 → 14 */ R: 20, r: 5, T: 8, dps: 6, dpsN: 1, tip: '瞄准处（20 格内）化出一片 5 格的腐沼，持续 8 秒：里面的幸存者（连车带机甲）走不动（×0.45），还持续掉血' },
      { n: '尸链', s: '尸链', cd: 6, /* (round 68) 5 → 6 */ R: 22, wu: 0.2, w: 1.2, snap: 0.45, dmg: 22, dmgN: 2, /* (round 78) 30 / 3 */ tip: '朝瞄准方向甩出尸链（22 格，瞄得差不多就自动勾向那个人）：勾中的人被拽到你面前、掀下车；勾中机甲让它踉跄减速' },
      { n: '狂奔冲锋', s: '冲锋', cd: 9, /* (round 68) 6 → 7; (round 79) → 9 */ T: 2.6, spd: 15, turn: 2.8, home: 3.5, homeR: 30, dmg: 45, dmgN: 5, /* (round 78) 70 / 7 */ tip: '朝前狂奔 2.6 秒（比摩托快得多），不拐弯就自动追向前方最近的人；撞开木墙，撞上人重击、掀下车、机甲踉跄' },
      { n: '尸遁', s: '尸遁', cd: 12, /* (round 68) 14 → 15; (round 72) 12, to anywhere you aim */ T: 1.1, R: 30, dmg: 32, dmgN: 4, /* (round 78) 45 / 5 */ r: 2.6, tip: '钻进地下，从离瞄准处最近的一只丧尸身边钻出来（60 格内），破土时掀翻身边的人' },
      { n: '隐身', s: '隐身', cd: 18, /* (round 68) 16 → 18 */ T: 8, TN: 11, spd: 1.3, amb: 1.6, tip: '隐身 8 秒（夜里 11 秒）：5 格外看不见你、地图上也没有你，跑得快 30%；从隐身里出手的第一爪 ×1.6；挨打会现形' },
      { n: '尸王护盾', s: '护盾', cd: 20, /* (round 68) 18 → 20 */ T: 5, TN: 7, k: 0.2, tip: '撑起护盾 5 秒（夜里 7 秒）：受到的伤害只剩 20%' },
      { n: '尸王咆哮', s: '咆哮', cd: 22, R: 26, T: 8, TN: 10, spd: 1.3, dmg: 1.5, taken: 0.6, tip: '强化你屏幕内（26 格内）所有丧尸 8 秒（夜里 10 秒）：狂暴、跑得快 30%、伤害 ×1.5、受到的伤害只剩 60%（眼睛发紫光；睡着的不算）' }, /* (round 68) new */
      /* (round 88) the night squads (each form's right button at night): a few 强化 zombies of the form's own kind sent at the survivor nearest the aim; one of them landing a hit marks the survivor (猎印) */
      { n: '尸卫扑抱', s: '扑抱', cd: 12, ev: 2, tip: '（夜里，不限距离）瞄准处（离幸存者至少 5 格；瞄得离谁都远，就从最近的幸存者身后钻出来，和你前后夹击）钻出 3 只强化 Ⅱ 游荡者（每 3 级多 1 只），朝最近的幸存者扑过去、举臂扑抱；被小队咬中 / 抱住的人身上冒紫烟（猎印 4 秒）：你的跃斩够 24 格、蹲得更短、直接扑到他身上' },
      { n: '狼群包抄', s: '狼群', cd: 12, ev: 2, d: 7, tip: '（夜里，不限距离）瞄准处最近的幸存者前方和两侧 7 格各钻出 1 只强化 Ⅱ 尸犬（每 3 级多 1 只），从你的反方向包抄；尸犬咬中能把人掀下车，并打上猎印：4 秒内恶狼的扑咬够 14 格、直接扑到他身上' },
      { n: '蛇窟', s: '蛇窟', cd: 12, ev: 3, d: 6, tip: '（夜里，不限距离）瞄准处（离幸存者至少 6 格；瞄得离谁都远，就从他身后钻出来）钻出 3 只强化 Ⅲ 爬行尸（每 3 级多 1 只），马上钻进地下朝他追过去，从脚下冒出来掀翻人；被它们打中的人带猎印：4 秒内窜咬够 17 格、直接扑到他身上' },
      { n: '尸潭', s: '尸潭', cd: 14, ev: 2, R: 20, r: 4.5, T: 8, rise: 0.6, tip: '（夜里，不限距离）瞄准处化出一片 4.5 格的腐沼（走不动、掉血，8 秒），里面爬出 3 只强化 Ⅱ 游荡者（每 3 级多 1 只，刚爬出 0.6 秒不能咬）；站在沼边用毒舌把人卷进来；带猎印的人毒舌自动瞄准、冷却减半' },
    ],
  },
};
ZT.zking = { name: '尸王', hp: 3500, spd: 5.2, r: 0.48, h: 2.3, dmg: 26, bdmg: 90, cd: 0.75, sc: 2.1, kb: 7, boss: 1, look: 'boss', skin: '#5b3d6e' };
ZKEYS.push('zking'); // (the net id is the index: appended last)
MODE_IDS.push('zk', 'duel');
const vsOn = () => !!(W && W.vs);
const vsWonMe = () => !!W && (W.vs === 'zk' ? (ME === W.kp ? W.over === 'lose' : W.over === 'win') : W.overW === ME); /* (round 89) did this screen's side win */
// (round 66) the king's keys on a computer besides 1–8: Q 召唤, E 腐沼, right mouse 尸链 (index 2, no key), Space 冲锋, R 尸遁, F 隐身, Shift 护盾, (round 68) G 狂化
const ZK_KEYS = ['q', 'e', '', ' ', 'r', 'f', 'Shift', 'g'], ZK_KEYN = ['Q', 'E', '右键', '空格', 'R', 'F', 'Shift', 'G']; /* (round 72) no longer bound: the king has forms now (1–5, Q / E, left / right button) */
const zkMe = () => !!(W && W.vs === 'zk' && ME === W.kp && W.p[ME]);
const zkKing = () => W && W.zs.find(z => z.k === 'zking' && z.hp > 0) || null;
const vsFoe = (a, b) => a !== b && !!W.vs && (W.vs === 'duel' || (a.zk ? 1 : 0) !== (b.zk ? 1 : 0));
let PVP_WPN = -1, PVP_AUX = false, PVP_KNIFE = false, PVP_DRONE = false;
// (round 63) a duel mech's hull, in player damage (eq = 350 + 0.12 × hull), so heavy ones can be beaten and light ones aren't paper
const vsHullK = p => { if (!inMech(p)) return 1; const M = MECHS[p.veh]; if (!M) return VS.mechHit; return M.hp * BAL.mechTough / (M.armor * (VS.hullEq[0] + VS.hullEq[1] * M.hp)); }; /* (round 64) 疾风 ≈ 800, 铁卫 ≈ 1080 player damage */
const vsArmK = p => { if (inMech(p)) return 1; let k = 1; for (let s = 0; s < 3; s++) { const w = p.armW ? p.armW[s] : -1; if (w >= 0 && armHas(p, w * 3 + s)) k -= VS.armPiece[w]; } for (let w = 0; w < 3; w++) if (armFullS(p, w)) k -= VS.armSet[w]; return k; }; /* (round 64/65) a duel: armour pieces cut damage, by set */

/* ---------- placing people ---------- */
// an open spot dmin..dmax from all of `from`; inside the ring (cx, cy, R) if given
function vsSpot(from, dmin, dmax, ring) {
  let best = null, bs = -1e9;
  for (let k = 0; k < 500; k++) {
    let x, y; if (ring) { const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * ring[2]; x = Math.floor(ring[0] + Math.cos(a) * d); y = Math.floor(ring[1] + Math.sin(a) * d); if (x < 4 || y < 4 || x > MW - 5 || y > MH - 5) continue; } else { x = 4 + Math.floor(rand() * (MW - 8)); y = 4 + Math.floor(rand() * (MH - 8)); }
    if (!openCell(x, y, 1) || inLot(x, y, 2) || skyTop(x + 0.5, y + 0.5) > gAt(x, y)) continue;
    const L = gAt(x, y); if (!standable(x, y, L, 'p') || !standable(x, y, L, 'z')) continue;
    const d = from && from.length ? Math.min(...from.map(f => Math.hypot(f[0] - x, f[1] - y))) : 30, s = (d >= dmin && d <= dmax ? 100 : 0) - Math.abs(d - (dmin + dmax) / 2) * 0.5 + rand() * 4;
    if (s > bs) { bs = s; best = [x, y, L]; }
  }
  return best || [W.radio.x + 6, W.radio.y + 6, gAt(W.radio.x + 6, W.radio.y + 6)];
}
// who the other side can see on the map (host, every 0.5 s): exact while revealed, else the last place they were seen (fuzzy for the king)
function vsReveal(dt, rule, track) { /* (round 77) rule → true: exact; 'n': a noise (a rough ping in O.ns); track(p) false → no last-known refresh while hidden */
  const O = W.obj; O.rv = O.rv || []; O.lk = O.lk || []; if ((O.rvT = (O.rvT || 0) - dt) > 0) return; O.rvT = 0.5; let ch = false;
  for (const p of W.p) {
    const pos = p.zk ? zkKing() : p; if (!pos || p.dead || (p.gone && !p.zk)) { if (O.rv[p.i]) { O.rv[p.i] = 0; ch = true; } continue; }
    const r0 = rule(p, pos), r = r0 && r0 !== 'n' ? 1 : 0; if (r !== O.rv[p.i]) { O.rv[p.i] = r; ch = true; }
    if (r0 === 'n' && !r) { O.ns = O.ns || []; const N = O.ns[p.i], C = VS.zk.ping; if (!N || W.t - N[2] > C.every) { const a = rand() * 6.283, o = rand() * C.off; O.ns[p.i] = [r2(pos.x + Math.cos(a) * o), r2(pos.y + Math.sin(a) * o), r2(W.t)]; ch = true; } }
    const lk = O.lk[p.i], fz = p.zk ? VS.zk.fuzzy : 0, stale = (!track || track(p)) && (!lk || W.t - (lk[2] || 0) > (p.zk ? 8 : 5));
    if (r || stale) { O.lk[p.i] = [r2(pos.x + (r ? 0 : (rand() - 0.5) * 2 * fz)), r2(pos.y + (r ? 0 : (rand() - 0.5) * 2 * fz)), r2(W.t)]; ch = true; }
  }
  if (ch) objChanged();
}
const vsShowP = p => !W.vs || p.i === ME || (W.vs !== 'duel' && (!W.obj.rv || !!W.obj.rv[p.i])); /* (round 64) a duel: the other player is never on the map */

/* ================= 尸王夜袭 ================= */
MODES.zk = Object.assign({}, MODES.siege, {
  name: '尸王夜袭', icon: '👑', map: 'town', vs: 'zk',
  desc: '一人守城一人当尸王。幸存者照尸城求生的玩法搜刮、建据点，撑过 5 夜就赢；尸王亲自下场，能在五种形态之间变：尸王（重爪 + 咆哮）、恶狼（撕咬 + 冲锋）、毒蛇（隐身、毒牙 + 尸遁）、毒蛙（毒舌 + 腐沼）、尸蝠（会飞，俯冲 + 召唤尸潮），把幸存者击倒 3 次就赢。白天尸王在地下看得见你，远程召唤强化丧尸、在你要搜的东西里下陷阱，夜里大幅加强去进攻。房间里选谁当尸王。',
  init() {
    MODES.siege.init();
    const O = W.obj; Object.assign(O, { downs: 0, kd: 0, ce: [0, 0, 0, 0, 0, 0, 0, 0], kc: 0, lp: null, dg: null, kills: 0, rv: [], lk: [], st: { sum: 0, hits: 0, kst: 0 } });
    const p = W.p[W.kp]; if (!p) return;
    p.zk = 1; p.gone = true; p.r = ZT.zking.r; p.lives = 0; p.hp = p.maxHp;
    zkSpawnKing(); if (W.phase !== 'night') zkDawnK(); /* (round 79) the first day: under the ground */
  },
  tick(dt) { MODES.siege.tick(dt); zkTick(dt); },
  night(n) { MODES.siege.night(n); zkDuskK(); /* (round 79) out of the ground for the night */ say('入夜：尸王出来了——更快、技能冷却 ×0.6，召唤的都是强化 Ⅱ 尸群（最多 ' + zkCap() + ' 只），幸存者能在地图上看到它的位置', '#c46aff'); },
  dawn() {
    for (const z of W.zs) { if (z.hp <= 0 || z.ctl != null) continue; if (z.kmin) { z.hp = 0; continue; } /* (round 89) the king goes back under: its night army crumbles with it (57 of them used to wait round the survivor at dawn) */ if (z.mz) continue; if (!nearPl(z.x, z.y, 14)) z.hp = 0; else z.mz = 1; }
    W.zs = W.zs.filter(z => z.hp > 0);
    if (W.night >= VS.zk.nights) { endGame('win', '幸存者撑过了 ' + VS.zk.nights + ' 夜，尸王的尸潮退去了'); return true; }
    siegeReoccupy(); zkDawnK(); modeSay('天亮了：第 ' + W.night + '/' + VS.zk.nights + ' 夜撑过去了——尸王回到地下：它看得见你，会远程召唤强化丧尸、在你要搜的东西里下陷阱', '#ffd76a'); return false;
  },
  hud() {
    const O = W.obj, z = zkKing(), kh = z ? Math.ceil(z.hp / z.max * 100) : 0, night = W.phase === 'night', nt = night ? '第 ' + W.night + '/' + VS.zk.nights + ' 夜' : '第 ' + (W.night + 1) + '/' + VS.zk.nights + ' 夜前';
    if (zkMe()) return { t: 'Lv ' + zkLv().toFixed(1) + ' · 击倒 ' + (O.downs || 0) + '/' + VS.zk.downs + ' · ' + nt + (night ? ' · 夜里你更强' : ' · 白天你较弱'), s: !z ? '尸王倒下了：' + Math.ceil(O.kd || 0) + ' 秒后在远处复活' : (O.mkT > W.t ? '🎯猎印 ' + Math.ceil(O.mkT - W.t) + 's：移速 ×' + VS.zk.mark.spd + '、扑击最远，只能出手一次 · ' : night && O.sqU ? '小队在场：扑击够得更远 · ' : '') /* (round 90) */ + (O.ck > W.t ? '隐身中 ' + Math.ceil(O.ck - W.t) + 's（出手第一爪 ×1.6）· ' : '') + (O.shd > W.t ? '护盾 ' + Math.ceil(O.shd - W.t) + 's · ' : '') + (O.kbT > W.t ? '狂化 ' + Math.ceil(O.kbT - W.t) + 's · ' : '') + (night ? '夜里：冷却 ×0.6，召唤强化 Ⅱ 尸群——进攻！' : O.lat && !(O.suT > W.t) ? '白天在地下（看得见他）：召唤 ' + (zkDayN('sum') - (O.dS || 0)) + '/' + zkDayN('sum') + ' · 陷阱 ' + (O.trC | 0) + '/' + VS.zk.day.trap.max + (O.trR > W.t ? '（' + Math.ceil(O.trR - W.t) + ' 秒后回一次）' : '') + ' · 现身 ' + (zkDayN('surf') - (O.dSu || 0)) + '/' + zkDayN('surf') + (zkDay0() ? ' · 第一个白天击倒不了他' : '') : '白天现身：' + Math.max(0, Math.ceil((O.suT || 0) - W.t)) + ' 秒后回到地下（爪击 ×0.6）') + (' · ' + VS.zk.forms[zkFormOf(W.p[ME])].ic + VS.zk.forms[zkFormOf(W.p[ME])].n + '：' + (INP.touch ? '攻击键 ' : '左键 ') + VS.zk.forms[zkFormOf(W.p[ME])].lmb + ' · ' + (INP.touch ? '技能键 ' : '右键 / 空格 ') + zkRmbName(zkFormOf(W.p[ME])) /* (round 88) at night: the squad */ + (INP.touch ? ' · 右边换形态' : ' · 1–5 / Q E 换形态')), p: z ? z.hp / z.max : 0 };
    return { t: nt + ' · 尸王 Lv ' + zkLv().toFixed(1) + ' ' + (z ? kh + '%' : '复活中 ' + Math.ceil(O.kd || 0) + 's') + ' · 被击倒 ' + (O.downs || 0) + '/' + VS.zk.downs, s: /* (round 90d) 尸毒 is on the status bar now */ (night ? '撑到天亮：尸王夜里更快更狠，会派强化小队来追你——被小队咬中会冒紫烟（猎印 4 秒），这时尸王跑得更快、扑击够得更远（但它只能扑一次，扑完会停顿），快拉开距离、看地上的落点圈躲开；别让它把你击倒 ' + VS.zk.downs + ' 次' : (zkDay0() ? '第一个白天：尸王在地下看得见你，但击倒不了你——放心搜刮；' : '白天：尸王在地下，你看不到它在哪，它却看得见你；它会远程召唤强化丧尸，还会在你要搜的东西里下陷阱（打开时地面先裂开一圈，从没裂开的缺口冲出去；慢了会被手抓住，丧尸从缺口两边钻出来）；') + '尸群会扒住车，尸链能把你从车上拽下来。打倒尸王能拖住它，还掉蓝图'), p: z ? z.hp / z.max : 0, boss: !!z };
  },
  marks() {
    const out = [], O = W.obj, me = W.p[ME];
    if (zkMe()) { for (const p of W.p) if (!p.gone && !p.dead) { const show = vsShowP(p), lk = O.lk && O.lk[p.i]; if (show) { out.push({ x: p.x, y: p.y, n: p.name, c: '#8fe39a', a: 1 }); continue; } const day = W.phase !== 'night', C = VS.zk.ping, ns = O.ns && O.ns[p.i];
      if (!day) { if (lk) out.push({ x: lk[0], y: lk[1], n: p.name + '?（' + Math.max(0, Math.round(W.t - lk[2])) + ' 秒前）', c: '#a0b8a0', a: 1, r: VS.zk.fuzzy }); continue; }
      if (ns && W.t - ns[2] < C.T) out.push({ x: ns[0], y: ns[1], n: '有动静（' + Math.max(0, Math.round(W.t - ns[2])) + ' 秒前）', c: '#d8c27a', a: 0, r: C.r }); /* (round 77) by day: a rough circle, no arrow */
      if (lk && W.t - lk[2] < C.lk) out.push({ x: lk[0], y: lk[1], n: p.name + '（' + Math.max(0, Math.round(W.t - lk[2])) + ' 秒前在这）', c: '#a0b8a0', a: 0 }); } return out; }
    const m = MODES.siege.marks(), z = zkKing(), lk = O.lk && O.lk[W.kp];
    if (z && vsShowP(W.p[W.kp])) m.push({ x: z.x, y: z.y, n: '尸王', c: '#c46aff', a: 1 }); else if (z && lk && !zkLat() /* (round 87) under the ground: no mark at all */) m.push({ x: lk[0], y: lk[1], n: '尸王?（大概）', c: '#9a7ab4', a: 1, r: VS.zk.fuzzy });
    return m;
  },
});
// (round 70) the king's level: the survivors' blueprints and gear — extra vehicles, guns, armour pieces and full sets, mech / gun upgrades, blueprints waiting to be installed
function zkScore() { const ps = W.p.filter(q => !q.zk && !q.gone); if (!ps.length) return 0; const L = VS.zk.lvW; let s = 0;
  for (let v = 1; v < VEH.length; v++) { const k = VEH[v] && VEH[v].k; if (k && L.veh[k] && hasBP(k)) s += L.veh[k]; }
  s += (W.gbp || []).length * L.gun + (W.mlv || []).reduce((a, b) => a + (b || 0), 0) * L.mup + (W.wlv || []).reduce((a, b) => a + (b || 0), 0) * L.gup + (W.bps || []).filter(b => b && b[0] !== 'c').length * L.bp;
  for (const q of ps) { for (let k = 0; k < ARM.length; k++) if (armHas(q, k)) s += L.arm / ps.length; for (let a = 0; a < ASETS.length; a++) if ([0, 1, 2].every(sl => armHas(q, a * 3 + sl))) s += L.set / ps.length; }
  return s; }
function zkLv() { if (!W || !W.p) return 0; if (W.zkLvF != null) return W.zkLvF; /* tests */ if (W._zlT === W.t && W._zl != null) return W._zl; W._zlT = W.t; return (W._zl = Math.min(VS.zk.lvMax, zkScore() / VS.zk.lvK)); }
const zkLvI = () => Math.floor(zkLv() + 1e-6);
// (round 70) a zombie of the king's: health and speed on the night curve, at the king's level instead of the night
function zkMinion(m, mul, ev) { const Z = ZT[m.k], n = Math.max(1, Math.round(zkLv())); m.hp = m.max = Math.round(Z.hp * BAL.hpMul(BAL.lvN(n)) * (W.D.hp || 1) * (mul || 1)); m.spd = Z.spd * BAL.spdMul(BAL.lvN(n)) * (0.85 + rand() * 0.3); m.ev = 0; m.evB = ev || 0; zEvSet(m, m.evB); } /* (round 79) + its 强化 stage */
// (round 79) a wave of the king's zombies round a spot: n of them at stage ev (iii of them at III), plus an elite from level 2
function zkWave(x, y, n, ev, o) { o = o || {}; const nn = zkLvI(), Wv = VS.zk.wave, hpK = Wv.hp + Wv.hpN * zkLv(); let made = 0, iii = o.iii || 0;
  for (let k = 0; k < n; k++) { const r = rand(), kind = nn >= 2 && r < 0.2 ? 'runner' : nn >= 3 && r < 0.3 ? 'dog' : r < 0.42 ? 'crawler' : nn >= 1 && r < 0.52 ? 'climber' : 'walker', m = zAround(kind, x, y, o.r0 != null ? o.r0 : 0.5, o.r1 || 3.4) || (o.r0 >= 3 ? zAround(kind, x, y, 3, o.r0) : null) || (o.alt ? zAround(kind, o.alt.x, o.alt.y, 1.3, 3.4) : null);
    if (m) { m.kmin = 1; m.rage = 60; zkMinion(m, hpK, iii > 0 ? 3 : ev); if (iii > 0) iii--; made++; } }
  if (nn >= 2 && !o.noElite) { const pool = ['spitter', 'bloater', 'screamer', 'armored', 'brute'].concat(nn >= 3 ? ['blinker', 'shade', 'caller'] : []), m = zAround(pool[Math.floor(rand() * pool.length)], x, y, 0.5, 3); if (m) { m.kmin = 1; zkMinion(m, Wv.elite, ev); made++; } }
  return made; }
const zkKingHp = () => Math.round(VS.zk.hp + VS.zk.hpN * zkLv());
const zkCap = () => W.phase === 'night' ? VS.zk.cap + VS.zk.capN * zkLvI() : zkDay0() ? VS.zk.capDay0 : VS.zk.capDay + VS.zk.capDayN * zkLvI(); /* (round 79) */
function zkSpawnKing() {
  const p = W.p[W.kp]; if (!p) return null;
  const others = W.p.filter(q => !q.zk && !q.gone).map(q => [q.x, q.y]);
  const [x, y, L] = vsSpot(others.length ? others : [[W.radio.x, W.radio.y]], 40, 60);
  const z = putZombie('zking', x, y, L); z.ctl = W.kp; z.mz = 1; z.hp = z.max = zkKingHp(); /* (round 70) by level (was 3500 + 500 a night, × up to 1.5 for armour) */ z.sleep = 0; z.x = x + 0.5; z.y = y + 0.5; z.z = surfZ(z.x, z.y, L);
  p.x = z.x; p.y = z.y; p.L = L; p.z = z.z; p.vx = p.vy = 0; p.jz = 0; p.kLeap = null; p.kDig = null; p.kbx = p.kby = 0;
  if (W.obj) { W.obj.lastHp = z.hp; W.obj.hitT = -99; }
  return z;
}
// the king's owner moves it (host or guest) — zombie rules: doors and walls stop it, stairs are fine; a leap is a scripted arc, 尸遁 a sink and a pop-up
function kingMove(p, dt) {
  const z = zkKing(); if (!z || W.over) { p.vx = p.vy = 0; p.kDig = null; p.kLeap = null; return; }
  { const O3 = W.obj || {}; if (O3.lat && !(O3.suT > W.t)) { /* (round 79) under the ground: the soul glides anywhere, fast; possessing: it rides along */ p.kDig = null; p.kLeap = null; p.kChg = null; p.jz = 0; p.kbx = p.kby = 0;
    if (O3.pos) { const m = W.zs.find(q => q.id === O3.pos); if (m) { p.x = m.x; p.y = m.y; p.L = m.L; p.z = m.z; p.vx = p.vy = 0; return; } }
    const I = p.inp || {}, mm = Math.hypot(I.mx || 0, I.my || 0), k = mm > 1 ? 1 / mm : 1, sp = VS.zk.day.soul; if (p.i === ME && I.fire && !p._dsF) zkDayKey('sum'); p._dsF = !!I.fire; /* (round 79) left button / attack key: a wave where you aim */ p.vx = (I.mx || 0) * k * sp; p.vy = (I.my || 0) * k * sp; p.x = clamp(p.x + p.vx * dt, 1, MW - 1.01); p.y = clamp(p.y + p.vy * dt, 1, MH - 1.01); p.L = gAt(Math.floor(p.x), Math.floor(p.y)); p.z = surfZ(p.x, p.y, p.L); p.anim = (p.anim || 0) + dt * 3; return; } }
  if (p.kDig) { const D = p.kDig; D.t += dt; p.vx = p.vy = 0; p.jz = -Math.min(1, D.t / 0.4) * 2.2;
    if (D.t >= D.T) { p.x = D.x; p.y = D.y; p.L = D.L; p.z = surfZ(p.x, p.y, p.L); p.jz = 0; p.kDig = null; emitLocal('land'); } return; }
  if (p.kChg) { /* (round 65) 狂奔冲锋: fast, steerable, ends on a wall */
    const J = p.kChg, S = VS.zk.sk[3], I = p.inp || {}; J.t += dt;
    if (Math.hypot(I.mx || 0, I.my || 0) > 0.2) J.a += clamp(angDiff(J.a, Math.atan2(I.my, I.mx)), -S.turn * dt, S.turn * dt);
    else { let tg = null, td = S.homeR; for (const q of W.p) { if (q.zk || q.gone || q.dead) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < td && Math.abs(angDiff(J.a, Math.atan2(q.y - p.y, q.x - p.x))) < 1.1) { td = d; tg = q; } } if (tg) J.a += clamp(angDiff(J.a, Math.atan2(tg.y - p.y, tg.x - p.x)), -S.home * dt, S.home * dt); } /* (round 65) no steering: it homes on the nearest survivor ahead */
    p.aim = J.a; p.vx = Math.cos(J.a) * S.spd; p.vy = Math.sin(J.a) * S.spd; const x0 = p.x, y0 = p.y; moveEnt(p, p.vx * dt, p.vy * dt, 'z', true); p.jz = 0; p.z = surfZ(p.x, p.y, p.L); p.anim = (p.anim || 0) + dt * 12;
    J.st = Math.hypot(p.x - x0, p.y - y0) < S.spd * dt * 0.25 ? (J.st || 0) + dt : 0; /* slides along walls; only a dead stop for 0.15 s ends it */
    if (J.t >= J.T || J.st > 0.15) { p.kChg = null; p.vx *= 0.25; p.vy *= 0.25; } return; }
  if (p.kLeap) {
    const J = p.kLeap; J.t += dt; const f = Math.min(1, J.t / J.T);
    p.x = lerp(J.x0, J.x1, f); p.y = lerp(J.y0, J.y1, f); const zz = lerp(J.z0, J.z1, f) + Math.sin(f * Math.PI) * J.h;
    p.L = f < 1 ? Math.max(J.L0, J.L1) : J.L1; p.jz = Math.max(0, zz - surfZ(p.x, p.y, p.L)); p.z = surfZ(p.x, p.y, p.L);
    p.vx = (J.x1 - J.x0) / J.T; p.vy = (J.y1 - J.y0) / J.T;
    if (f >= 1) { p.kLeap = null; p.jz = 0; p.L = J.L1; p.vx *= 0.2; p.vy *= 0.2; emitLocal('land'); }
    return;
  }
  const O2 = W.obj || {}, held = !!O2.pj || O2.stg > W.t; /* (round 76) crouching for a pounce or in the air (no steering: it lands where it was aimed), or staggered: no walking */
  const F = VS.zk.forms[zkFormOf(p)] || VS.zk.forms[0], I = p.inp, m = Math.hypot(I.mx, I.my), k = m > 1 ? 1 / m : 1, spd = (held ? 0 : 1) * VS.zk.spd * F.spd /* (round 72) the form */ * (O2.mkT > W.t ? VS.zk.mark.spd : 1) /* (round 90) 猎印 */ * (W.phase === 'night' ? VS.zk.nightSpd : 1) * (W.obj && W.obj.wsl > W.t ? STG.amel[AS_SP].kSlow : 1) /* (round 81) a spider's web */ * (W.obj && W.obj.ck > W.t ? VS.zk.sk[5].spd : 1) /* (round 65) cloaked */ * (inMud(p.x, p.y, p.L) ? MUD_SLOW : 1) * ((W.cz && W.cz.length && cloudAt(p.x, p.y, p.z) & 1) ? BAL.slowMul : 1), a = Math.min(1, dt * 10);
  p.vx = lerp(p.vx || 0, I.mx * k * spd, a); p.vy = lerp(p.vy || 0, I.my * k * spd, a);
  p.kbx = (p.kbx || 0) * Math.max(0, 1 - dt * 5); p.kby = (p.kby || 0) * Math.max(0, 1 - dt * 5); /* (round 60) a shove (the survivor's comeback blast) */
  if (F.fly) { /* (round 72) 尸蝠: over walls, roofs and trees */ p.x = clamp(p.x + (p.vx + p.kbx) * dt, 1, MW - 1.01); p.y = clamp(p.y + (p.vy + p.kby) * dt, 1, MH - 1.01); p.L = skyTop(p.x, p.y); p.jz = O2.stg > W.t ? Math.max(0, (p.jz || 0) - dt * 8) : Math.min(VS.zk.flyH, (p.jz || 0) + dt * 6); p.z = surfZ(p.x, p.y, p.L); p.anim = (p.anim || 0) + dt * 3; return; } /* (round 76) shot down: it drops, then climbs back */
  if (p.L > skyTop(p.x, p.y) + 0.01) { const s = freeSpot(p.x, p.y, Math.min(p.L, skyTop(p.x, p.y))); if (s) { p.x = s.x; p.y = s.y; p.L = s.L; } } /* landed from the air into something / onto a roof edge */
  { const J = O2.pj; if (J && W.t >= J.t1 && W.t < J.t2 + 0.1) { /* (round 76) a pounce in the air flies straight to the spot it showed (the owner records where it took off) */ if (p._pjK !== J.t1) { p._pjK = J.t1; p._pjX = p.x; p._pjY = p.y; } const u = clamp((W.t - J.t1) / Math.max(0.05, J.t2 - J.t1), 0, 1), e = u * (2 - u), hop = Math.sin(Math.PI * u) * Math.min(2.2, 0.15 * Math.hypot(J.x - p._pjX, J.y - p._pjY)); p.kbx = p.kby = 0; p.vx = p.vy = 0;
    moveEnt(p, p._pjX + (J.x - p._pjX) * e - p.x, p._pjY + (J.y - p._pjY) * e - p.y, F.who, true); p.jz = hop; p.z = surfZ(p.x, p.y, p.L); return; } }
  moveEnt(p, (p.vx + p.kbx) * dt, (p.vy + p.kby) * dt, F.who, true); p.jz = 0; p.z = surfZ(p.x, p.y, p.L); /* (round 72) the giant tramples clutter; the small beasts go through doors */
  // (round 72) push into a ledge for a moment: hop up onto it (one floor; the 毒蛙 two)
  if (p.bump >= 0 && m > 0.5 && F.hop && (W.blk[p.bump] === 20 || W.blk[p.bump] === 24)) { const cx = Math.floor(p.x), cy = Math.floor(p.y), bx = cx_(p.bump), by = cy_(p.bump); /* natural terrace edges only: walls and doors still stop it */
    if (Math.abs(bx - cx) + Math.abs(by - cy) === 1 && ((bx - cx) * I.mx + (by - cy) * I.my) / m > 0.6) { p._hopT = (p._hopT || 0) + dt;
      if (p._hopT > 0.12) for (let h = 1; h <= F.hop; h++) { const L2 = p.L + h; if (L2 >= ML) break; let room = true; for (let l = 1; l <= h; l++) if (!enterable(cx, cy, p.L + l, F.who) || W.slab[ci(cx, cy, p.L + l)]) room = false;
        if (room && standable(bx, by, L2, F.who)) { p.kLeap = { t: 0, T: 0.28 + 0.1 * h, x0: p.x, y0: p.y, x1: bx + 0.5, y1: by + 0.5, z0: p.z, z1: surfZ(bx + 0.5, by + 0.5, L2), L0: p.L, L1: L2, h: 0.5 + 0.35 * h }; p._hopT = 0; break; } } } else p._hopT = 0; } else p._hopT = 0;
  const sp = Math.hypot(p.vx, p.vy); if (sp > 0.3) p.anim = (p.anim || 0) + dt * sp * 1.5;
}
// where a leap aimed at (x, y) comes down: the top surface there, or the nearest spot round it a zombie can stand on
function kingLeapSpot(p, x, y) {
  const S = VS.zk.sk[3], dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > S.R) { x = p.x + dx / d * S.R; y = p.y + dy / d * S.R; }
  let best = null, bd = 1e9;
  for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) { const cx = Math.floor(x) + ox, cy = Math.floor(y) + oy; if (!inMap(cx, cy)) continue; const L = skyTop(cx + 0.5, cy + 0.5); if (!standable(cx, cy, L, 'z')) continue; const e = ox * ox + oy * oy; if (e < bd) { bd = e; best = [cx + 0.5, cy + 0.5, L]; } }
  return best;
}
const kingAimPt = me => me.aimPt || { x: me.x + Math.cos(me.aim) * 7, y: me.y + Math.sin(me.aim) * 7 };
// 尸遁: the zombie (not the king) nearest the aim point, within 40 of the king, and a free cell beside it
function kingDigSpot(me) { /* (round 72) the 毒蛇 burrows to where you aim (within reach), the nearest free cell there */
  const pt = kingAimPt(me), R = VS.zk.sk[4].R, dx = pt.x - me.x, dy = pt.y - me.y, d = Math.hypot(dx, dy), k = d > R ? R / d : 1, x = me.x + dx * k, y = me.y + dy * k;
  for (let r = 0; r <= 3; r++) for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) { if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue; const cx = Math.floor(x) + ox, cy = Math.floor(y) + oy; if (!inMap(cx, cy)) continue; const L = gAt(cx, cy); if (standable(cx, cy, L, 'q') && skyTop(cx + 0.5, cy + 0.5) >= L) return [cx + 0.5, cy + 0.5, L]; }
  return null;
}
function kingDigSpotOld(me) {
  const pt = kingAimPt(me); let best = null, bd = 1e9;
  for (const z of W.zs) { if (z.k === 'zking' || z.hp <= 0 || ZT[z.k].fly || Math.hypot(z.x - me.x, z.y - me.y) > VS.zk.sk[4].R) continue; const d = Math.hypot(z.x - pt.x, z.y - pt.y); if (d < bd) { bd = d; best = z; } }
  if (!best) return null;
  for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 0]]) { const cx = Math.floor(best.x) + ox, cy = Math.floor(best.y) + oy, L = best.L; if (inMap(cx, cy) && standable(cx, cy, L, 'z')) return [cx + 0.5, cy + 0.5, L]; }
  return null;
}
// the king's keys / buttons (its own screen); the leap is aimed while held (a red ring) and goes on release
function zkSkill(n, phase) {
  if (phase === 'up') return; /* (round 65) nothing is held any more (the leap is gone) */
  n = zkNightSk(n); /* (round 88) */
  const me = W.p[ME], O = W.obj, S = VS.zk.sk[n]; if (!zkMe() || !S || W.over || STATE.paused) return;
  if (!zkKing()) { toast('尸王倒下了，' + Math.ceil(O.kd || 0) + ' 秒后复活'); return; }
  if (me.kChg || me.kDig) return;
  const cd = (O.ce && O.ce[n] || 0) - W.t; if (cd > 0) { toast(S.n + '还要 ' + cd.toFixed(1) + ' 秒'); return; }
  { const f = VS.zk.skForm[n]; if (f != null && zkFormOf(me) !== f) { me.kf = f; if (f === 4) me.L = skyTop(me.x, me.y); } } /* (round 72) the skill brings its form with it */
  const pt = kingAimPt(me), a = Math.atan2(pt.y - me.y, pt.x - me.x);
  if (n >= 8) { act('zk', { s: n, x: r2(pt.x), y: r2(pt.y) }); return; } /* (round 90e) no distance limit */ /* (round 88) a night squad where you aim */
  if (n === 0 || n === 1) { const R = n === 1 ? S.R : VS.zk.aimR, dx = pt.x - me.x, dy = pt.y - me.y, d = Math.hypot(dx, dy), k = d > R ? R / d : 1; act('zk', { s: n, x: r2(me.x + dx * k), y: r2(me.y + dy * k) }); return; } /* (round 64) summons / the swamp where you aim */
  if (n === 2) { let b = a, bd = 1e9; for (const q of W.p) { if (q.zk || q.gone || q.dead) continue; const d = Math.hypot(q.x - me.x, q.y - me.y), da = Math.abs(angDiff(a, Math.atan2(q.y - me.y, q.x - me.x))); if (d < S.R + 2 && da < S.snap && da * 10 + d < bd) { bd = da * 10 + d; b = Math.atan2(q.y - me.y, q.x - me.x); } } act('zk', { s: 2, a: r2(b) }); return; } /* (round 65) a near miss snaps onto them */
  if (n === 3) { me.kChg = { t: 0, T: S.T, a }; me.aim = a; emitLocal('jump'); act('zk', { s: 3, a: r2(a) }); return; }
  if (n === 4) {
    const s = kingDigSpot(me); if (!s) { toast('那里钻不出来'); return; }
    me.kDig = { t: 0, T: S.T, x: s[0], y: s[1], L: s[2] }; emitLocal('jump');
    act('zk', { s: 4, x: r2(s[0]), y: r2(s[1]), l: s[2] }); return;
  }
  act('zk', { s: n });
}
// this screen, every frame: the leap's landing ring while aiming, the claw's swing right away
// (round 79) this screen by day: the soul's wisps and the traps (the king's own screen); a 蜘蛛 full set feels armed traps within 8
function zkDayFx(dt) { if (W.vs !== 'zk' || W.over) return; const O = W.obj || {}, me = W.p[ME]; if (!me) return; RND.zdT = (RND.zdT || 0) - dt; const pulse = RND.zdT <= 0; if (pulse) RND.zdT = 0.3;
  if (zkMe()) { if (zkLat() && !O.pos) for (let k = 0; k < 2; k++) if (Math.random() < dt * 18) addP({ x: me.x + frnd(-0.4, 0.4), y: me.y + frnd(-0.4, 0.4), z: me.z + 0.1, vx: 0, vy: 0, vz: frnd(0.6, 1.8), g: 0, col: k ? '#d27aff' : '#5a2a8a', s: 0.12, life: 0.7 });
    if (pulse) for (const T of O.traps || []) fxEvent({ k: 'ktell', s: 'disc', x: cx_(T.i) + 0.5, y: cy_(T.i) + 0.5, z: cl_(T.i) * FH + 0.05, r: 0.9, t: 0.32, c: W.t >= T.at ? '#d27aff' : '#7a6a90' });
    if (pulse && zkLat() && !O.pos && W.phase !== 'night') { const i = zkTrapAt(me), had = i >= 0 && (O.traps || []).some(t => t.i === i); if (i >= 0 && (had || (O.trC | 0) > 0)) fxEvent({ k: 'ktell', s: 'disc', x: cx_(i) + 0.5, y: cy_(i) + 0.5, z: cl_(i) * FH + 0.05, r: had ? 0.45 : 0.6, t: 0.32, c: had ? '#ff6a6a' : '#ffd84a' });
      if (!zkDay0() && !(O.posCd > W.t)) { const q = zkPosAt(me); if (q) fxEvent({ k: 'ktell', s: 'disc', x: q.x, y: q.y, z: q.z + 0.05, r: (q.r || 0.4) * 2.2, t: 0.32, c: '#c87aff' }); } } /* (round 81b/c) a yellow mark on what a trap would go into (red: picking it takes the trap back); purple on who 附身 would take */
    return; }
  if (pulse && armFullS(me, AS_SP)) for (const T of O.traps || []) { const x = cx_(T.i) + 0.5, y = cy_(T.i) + 0.5; if (W.t >= T.at && Math.hypot(x - me.x, y - me.y) < VS.zk.day.trap.sense) fxEvent({ k: 'ktell', s: 'disc', x, y, z: cl_(T.i) * FH + 0.05, r: 0.8, t: 0.32, c: '#ff5a6a' }); } }
function zkLocal(dt) {
  if (!zkMe()) return;
  const me = W.p[ME];
  INP.zkClaw = (INP.zkClaw || 0) - dt;
  if (me.inp.fire && INP.zkClaw <= 0 && zkKing() && !me.kChg && !me.kDig) { INP.zkClaw = VS.zk.claw.cd; const z = zkKing(); z.atk = 0.45; sfx('mswing', me.x, me.y); }
}
// (round 65) standing in the king's 腐沼 (W.cz kind 6)
// (round 67) 尸卫: while one is within reach of the king, it takes a share of the king's damage (a purple link shows it)
// (round 78) a survivor's hit on the king: a number over it for the shooter, a flash for everyone (summed, at most ~8 a second per shooter)
function zkHitFx(z, dmg, p) { if (!p || p.i == null || p.zk || !(dmg > 0)) return; const A = (z._kh = z._kh || {}); const a = A[p.i] = A[p.i] || { d: 0, t: -9 }; a.d += dmg;
  if (W.t - a.t >= 0.12 || z.hp - dmg <= 0) { emit({ k: 'khit', o: p.i, d: Math.max(1, Math.round(a.d)), x: r2(z.x), y: r2(z.y), z: r2(z.z + (z.h || 2) * 0.9), g: W.obj && W.obj.stg > W.t ? 1 : 0 }); a.d = 0; a.t = W.t; } }
function zkGuardShare(z, dmg, p) {
  const G = VS.zk.guard; let g = null, gd = G.R; for (const o of W.zs) { if (!o.guard || o.hp <= 0) continue; const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < gd) { gd = d; g = o; } }
  if (!g) return dmg; const sh = dmg * (W.phase === 'night' ? G.shareN : G.share); hurtZombie(g, sh, p, 0, 0, true);
  if (!(W.obj._gsT > W.t)) { W.obj._gsT = W.t + 0.25; emit({ k: 'kchain', x: r2(z.x), y: r2(z.y), z: r2(z.z + 1.6), x2: r2(g.x), y2: r2(g.y), z2: r2(g.z + 1), h: 0 }); }
  return dmg - sh;
}
// (round 67) 尸毒 from the king's zombies: slower with each bite (no extra damage)
function zkPoison(p) { const P = VS.zk.psn; p._psN = Math.min(P.max, (p._psT > W.t ? p._psN || 0 : 0) + 1); p._psT = W.t + P.T; emit({ k: 'kpsn', p: p.i, n: p._psN, t: P.T }); }
const zkSlowP = p => 1; /* (round 80) 尸毒 no longer slows: it ticks damage instead (dotStep, 1.5 / s per stack) */
const zkSwampAt = q => !!(W.cz && W.cz.some(c => c.k === 6 && Math.hypot(q.x - c.x, q.y - c.y) < c.r && Math.abs((q.z != null ? q.z : 0) - c.z) < 1.8));
// (round 64) where a summon goes: the aim point the king sent (within VS.zk.aimR, on open ground), else round the king
function zkAt(z, v) { const x = +v.x, y = +v.y; if (!isFinite(x) || !isFinite(y) || Math.hypot(x - z.x, y - z.y) > VS.zk.aimR + 2 || !inMap(Math.floor(x), Math.floor(y))) return { x: z.x, y: z.y, far: 0 }; return { x, y, far: Math.hypot(x - z.x, y - z.y) > 4 ? 1 : 0 }; }
// (round 64) the king hits a survivor: a mech's armour is torn (×VS.zk.mechClaw); off = throw them off a light ground vehicle (bike, motorbike, trike)
const zkDay0 = () => W.phase !== 'night' && (W.night | 0) === 0; /* (round 77) the first day: the survivor searches in peace */
function zkHit(s, dmg, z, kx, ky, off) {
  if (inMech(s)) dmg *= VS.zk.mechClaw;
  const mkd = s._kMk > W.t; hurtPlayer(s, dmg, z); if (kx || ky) knock(s, kx, ky); zkChaseHit(s); if (mkd) zkMarkUse(W.obj); /* (round 90) a hit on a marked survivor is the 猎印's one attack */
  if (off && !s.dead && groundVeh(s) && !VEH[s.veh].armor && VEH[s.veh].gun !== 'cannon' && !(s._offT > W.t - VS.zk.chase.offProt)) { s._offT = W.t; s.ride = false; s.pass = -1; for (const q of W.p) if (q.pass === s.i) q.pass = -1; emit({ k: 'deny', p: s.i, why: '尸王把你掀下了车！' }); emit({ k: 'sfx', n: 'smash', x: s.x, y: s.y }); }
}
// (round 76) after any hit by the king: the survivor gets a burst of speed (synced: guests move themselves), the king a recovery
function zkChaseHit(s) { const C = VS.zk.chase; s._hbT = W.t + C.burstT; emit({ k: 'khb', p: s.i, t: C.burstT }); const O = W.obj; if (O) { O.kr = W.t + C.recover; objChanged(); } }
// host: a skill from the king's player
/* ================= (round 79) the king by day: a soul under the ground ================= */
const zkLat = () => !!(W && W.vs === 'zk' && W.obj && W.obj.lat && !(W.obj.suT > W.t)); /* under the ground right now */
/* (round 88) at night a form's right button is its squad; VS.zk.sqOff (older tests) keeps the old skills */
const zkNightSk = n => { if (!W || W.phase !== 'night' || VS.zk.sqOff) return n; const f = VS.zk.skForm[n], F = f != null ? VS.zk.forms[f] : null; return F && F.sk === n && F.skN != null ? F.skN : n; };
const zkRmbSk = f => zkNightSk(VS.zk.forms[f].sk), zkRmbName = f => zkRmbSk(f) !== VS.zk.forms[f].sk ? VS.zk.forms[f].rmbN : VS.zk.forms[f].rmb;
const zkDayN = k => { const D = VS.zk.day[k]; return zkDay0() && D.n0 != null ? D.n0 : D.n; }; /* today's budget */
const ZK_PSK = ['扑击', '尸链', '冲锋', '尸遁', '腐沼', '护盾', '狂化']; /* a possessed zombie's weakened 尸王 skill (one at random each time) */
function zkDawnK() { const O = W.obj; if (!O) return; if (VS.zk.day.off) { O.lat = 0; return; } /* (tests of the older rounds: the king stays up by day) */ zkUnpossess(); O.lat = 1; O.suT = 0; O.dS = 0; O.trC = VS.zk.day.trap.max; O.trR = 0; O.dSu = 0; O.traps = []; O.pend = []; const z = zkKing(); if (z) { z.hidden = 1; emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z), big: 1 }); } objChanged(); }
function zkDuskK() { const O = W.obj, p = W.p[W.kp], z = zkKing(); if (!O) return; zkUnpossess(); O.lat = 0; O.suT = 0; O.traps = []; O.pend = []; if (z && p) { zkDuskAway(p); zkSurfaceAt(p, z); } { let n = 0; for (const q of W.p) if (!q.zk && !q.gone && !q.dead) n += zkDisperse(q.x, q.y, VS.zk.duskD); if (n) modeSay('入夜：围在幸存者身边的 ' + n + ' 只白天召出的丧尸散回了地下，尸王亲自出来了', '#c46aff'); } /* (round 89) no ambush waiting round them when the night starts */ objChanged(); }
/* (round 89) at dusk the king comes up at least VS.zk.duskD from every survivor (its soul may have been sitting on top of them all day) */
function zkDuskAway(p) { const D = VS.zk.duskD; let s = null, bd = 1e9; for (const q of W.p) { if (q.zk || q.gone || q.dead) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; s = q; } } if (!s || bd >= D) return;
  const a = bd > 0.5 ? Math.atan2(p.y - s.y, p.x - s.x) : rand() * 6.283; for (let k = 0; k < 16; k++) { const aa = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4, d = D + 2 + (k % 3) * 2, x = clamp(s.x + Math.cos(aa) * d, 2, MW - 3), y = clamp(s.y + Math.sin(aa) * d, 2, MH - 3), L = skyTop(x, y);
    if (standable(Math.floor(x), Math.floor(y), L, 'k') && W.p.every(q => q.zk || q.gone || q.dead || Math.hypot(q.x - x, q.y - y) >= D)) { p.x = x; p.y = y; p.L = L; return; } }
  const v = vsSpot(W.p.filter(q => !q.zk && !q.gone && !q.dead).map(q => [q.x, q.y]), D, D + 16); p.x = v[0] + 0.5; p.y = v[1] + 0.5; p.L = v[2]; }
function zkSurfaceAt(p, z) { let x = clamp(p.x, 1, MW - 1.01), y = clamp(p.y, 1, MH - 1.01), L = skyTop(x, y); if (!standable(Math.floor(x), Math.floor(y), L, 'k')) { const q = freeSpot(x, y, L); if (q) { x = q.x; y = q.y; L = q.L; } }
  p.x = x; p.y = y; p.L = L; p.z = surfZ(x, y, L); p.vx = p.vy = 0; p.jz = 0; z.x = x; z.y = y; z.L = L; z.z = p.z; z.hidden = 0;
  emit({ k: 'dig', x: r2(x), y: r2(y), z: r2(p.z), big: 1 }); emit({ k: 'sfx', n: 'groan', x, y }); if (W.kp !== ME) emit({ k: 'tp', p: W.kp, x: r2(x), y: r2(y), l: L }); }
function zkUnpossess(died) { const O = W.obj; if (!O || !O.pos) return; const m = W.zs.find(q => q.id === O.pos); if (m) { m.pos = 0; m.rage = 60; } O.pos = 0; O.posCd = W.t + (died ? VS.zk.day.pos.cd : VS.zk.day.pos.out); objChanged(); }
// host, every step while the king is under the ground: waves coming up, the possessed zombie
function zkPendTick(O) {
  if (W.tq && W.tq.length) { const due = W.tq.filter(Q => W.t >= Q.tE); if (due.length) { W.tq = W.tq.filter(Q => W.t < Q.tE); for (const Q of due) zkTrapBurst(Q); } } /* (round 86) */
  if (O.pend && O.pend.length) { const due = O.pend.filter(w => W.t >= w.t); if (due.length) { O.pend = O.pend.filter(w => W.t < w.t); for (const w of due) { const made = zkWave(w.x, w.y, w.n, w.ev, { noElite: !!w.small, r0: w.r0, r1: w.r1 }); O.st.sum += made; emit({ k: 'scream', x: w.x, y: w.y, z: r2(surfZ(w.x, w.y, gAt(Math.floor(w.x), Math.floor(w.y)))) }); emit({ k: 'sfx', n: 'summon', x: w.x, y: w.y }); } objChanged(); } } }
function zkDayTick(p, z, O, dt) {
  { const D = VS.zk.day.trap; if (O.trC == null) O.trC = D.max; if ((O.trC | 0) < D.max) { if (!(O.trR > 0)) O.trR = W.t + D.regen; if (W.t >= O.trR) { O.trC = (O.trC | 0) + 1; O.trR = O.trC < D.max ? W.t + D.regen : 0; objChanged(); } } else O.trR = 0; } /* (round 81c) a trap charge back every 30 s */
  if (O.pos) { const m = W.zs.find(q => q.id === O.pos && q.hp > 0); if (!m) { zkUnpossess(true); emit({ k: 'deny', p: p.i, why: '附身的丧尸死了：' + VS.zk.day.pos.cd + ' 秒后才能再附身' }); return; }
    const I = p.inp || {}, mm = Math.hypot(I.mx || 0, I.my || 0), k = mm > 1 ? 1 / mm : 1, sp = m.spd * 1.15;
    if (m.pch) { const C = m.pch; if (W.t >= C.t) m.pch = null; else { moveEnt(m, Math.cos(C.a) * 12 * dt, Math.sin(C.a) * 12 * dt, 'z', true); for (const s2 of W.p) { if (s2.zk || s2.gone || s2.dead) continue; const d = Math.hypot(s2.x - m.x, s2.y - m.y); if (d < 1.3) { hurtPlayer(s2, 30 * (W.D.dmg || 1), m); knock(s2, Math.cos(C.a) * 10, Math.sin(C.a) * 10); m.pch = null; break; } } } }
    else if (m.pdg) { if (W.t >= m.pdg.t) { const D = m.pdg; m.pdg = null; m.hidden = 0; m.x = D.x; m.y = D.y; m.L = D.L; m.z = surfZ(D.x, D.y, D.L); emit({ k: 'dig', x: r2(D.x), y: r2(D.y), z: r2(m.z), big: 0 }); for (const s2 of W.p) { if (s2.zk || s2.gone || s2.dead) continue; if (Math.hypot(s2.x - D.x, s2.y - D.y) < 2) hurtPlayer(s2, 20 * (W.D.dmg || 1), m); } } }
    else if (m.plp) { const J = m.plp; const u = clamp((W.t - J.t0) / 0.3, 0, 1); m.x = J.x0 + (J.x - J.x0) * u; m.y = J.y0 + (J.y - J.y0) * u; m.z = surfZ(m.x, m.y, m.L) + Math.sin(Math.PI * u) * 1.2; if (u >= 1) { m.plp = null; m.z = surfZ(m.x, m.y, m.L); emit({ k: 'slam', x: r2(m.x), y: r2(m.y), z: r2(m.z), a: 0, R: 1.9, r: 1.6, c: '#d27aff', s: 1 }); for (const s2 of W.p) { if (s2.zk || s2.gone || s2.dead) continue; if (Math.hypot(s2.x - m.x, s2.y - m.y) < 1.6) hurtPlayer(s2, ZT[m.k].dmg * 2 * (W.D.dmg || 1), m); } } }
    else if (mm > 0.1) { moveEnt(m, I.mx * k * sp * dt, I.my * k * sp * dt, 'z', true); m.moving = true; } else m.moving = false;
    m.face = p.aim || m.face; m.stun = 0; m.rage = 60;
    if (I.fire && !(m.pcd > W.t)) { const T = ZT[m.k]; m.pcd = W.t + Math.max(0.5, T.cd || 1); m.atk = 0.4; let best = null, bd = 1e9; for (const s2 of W.p) { if (s2.zk || s2.gone || s2.dead) continue; const dx = s2.x - m.x, dy = s2.y - m.y, d = Math.hypot(dx, dy); if (d < m.r + 1.4 && Math.cos(angDiff(m.face, Math.atan2(dy, dx))) > 0.2 && d < bd) { bd = d; best = s2; } } if (best) { hurtPlayer(best, T.dmg * 1.5 * (W.D.dmg || 1), m); emit({ k: 'sfx', n: 'flesh', x: m.x, y: m.y }); } }
  }
}
// (round 79) the day kit (host): 现身 / 召唤 / 陷阱 / 附身 and the possessed zombie's skill
function zkDayAct(p, v) { const O = W.obj, z = zkKing(), D = VS.zk.day, deny = why => emit({ k: 'deny', p: p.i, why }); if (!z) return deny('尸王倒下了');
  if (W.phase === 'night' || !O.lat) return deny('只有白天才能这样做'); const lat = !(O.suT > W.t);
  if (v.s === 'dsurf') { if (!lat) { O.suT = W.t; objChanged(); return; } if (O.pos) return deny('先离开附身的丧尸（F）'); const n = zkDayN('surf'); if ((O.dSu || 0) >= n) return deny(n ? '今天的现身次数用完了（' + n + ' 次）' : '第一个白天不能现身');
    O.dSu = (O.dSu || 0) + 1; O.suT = W.t + D.surf.T; O.suHp0 = z.hp; zkSurfaceAt(p, z); objChanged(); return; }
  if (!lat) return deny('现身时只能用这个形态的招式（F 回到地下）');
  if (v.s === 'dsk') return zkPosSkill(p, v);
  if (v.s === 'dout') return zkUnpossess();
  if (v.s === 'dpos') { if (zkDay0()) return deny('第一个白天不能附身'); if (O.posCd > W.t) return deny('还要 ' + (O.posCd - W.t).toFixed(1) + ' 秒才能附身');
    const m = W.zs.find(q => q.id === +v.id && q.hp > 0 && q.k !== 'zking' && q.pv == null && !ZT[q.k].boss && !ZT[q.k].kaiju && !q.sleep); if (!m) return deny('那里没有能附身的丧尸'); if (!(m.kmin || m.evB)) return deny('只能附身强化丧尸');
    zkUnpossess(); m.pos = 1; O.pos = m.id; O.posSk = Math.floor(rand() * ZK_PSK.length); O.posSkT = 0; objChanged(); emit({ k: 'deny', p: p.i, why: '附身' + ZT[m.k].name + '（强化 +1）：右键 / 空格 = ' + ZK_PSK[O.posSk] + '，F 离开' }); emit({ k: 'scream', x: r2(m.x), y: r2(m.y), z: r2(m.z) }); return; }
  if (v.s === 'dsum') { const n = zkDayN('sum'); if ((O.dS || 0) >= n) return deny('今天的远程召唤用完了（' + n + ' 次）'); const x = +v.x, y = +v.y; if (!isFinite(x) || !isFinite(y) || !inMap(Math.floor(x), Math.floor(y))) return;
    const L = gAt(Math.floor(x), Math.floor(y)); if (!standable(Math.floor(x), Math.floor(y), L, 'z')) return deny('那里召不出来');
    for (const s2 of W.p) if (!s2.zk && !s2.gone && !s2.dead && Math.hypot(s2.x - x, s2.y - y) < D.sum.minD) return deny('离幸存者太近了（至少 ' + D.sum.minD + ' 格）');
    const mine = W.zs.filter(q => q.kmin && q.hp > 0).length, cap = zkCap(); if (mine >= cap) return deny('尸群已经够多了（最多 ' + cap + ' 只）'); const Wv = VS.zk.wave;
    O.dS = (O.dS || 0) + 1; O.pend = (O.pend || []).concat([{ t: W.t + D.sum.tell, x: r2(x), y: r2(y), n: Math.min(Wv.d + Wv.dN * zkLvI(), cap - mine), ev: Wv.evDay }]); objChanged();
    emit({ k: 'ktell', s: 'disc', x: r2(x), y: r2(y), z: r2(surfZ(x, y, L)), r: 3.2, t: D.sum.tell, c: '#d27aff' }); emit({ k: 'dig', x: r2(x), y: r2(y), z: r2(surfZ(x, y, L)), big: 0 }); return; }
  if (v.s === 'dtrap') { const i = v.i | 0; O.traps = O.traps || []; const had = O.traps.findIndex(t => t.i === i);
    if (had >= 0) { O.traps.splice(had, 1); O.trC = Math.min(D.trap.max, (O.trC | 0) + 1); objChanged(); emit({ k: 'ktip', p: p.i, why: '陷阱收回了（还有 ' + O.trC + ' 次）' }); emit({ k: 'sfx', n: 'swap', x: cx_(i) + 0.5, y: cy_(i) + 0.5, o: p.i }); return; } /* (round 81c) picking a trapped thing again takes the trap back */
    if ((O.trC | 0) <= 0) return deny('陷阱次数用完了：' + Math.ceil(Math.max(0, (O.trR || 0) - W.t)) + ' 秒后回一次'); if (O.traps.length >= D.trap.live) return deny('最多同时 ' + D.trap.live + ' 个陷阱（再选一次已经下的能收回）');
    if (!(i >= 0 && i < NC) || !W.blk[i] || !B[W.blk[i]].spot || W.srch.has(i)) return deny('那里没有能下陷阱的东西');
    if ((O.trC | 0) >= D.trap.max) O.trR = W.t + D.trap.regen; O.trC = (O.trC | 0) - 1; O.traps.push({ i, at: D.trap.arm ? r2(W.t + D.trap.arm) : 0 }); /* (round 83) live at once: rounding W.t up made an instant open count as early */ objChanged(); emit({ k: 'sfx', n: 'swap', x: cx_(i) + 0.5, y: cy_(i) + 0.5, o: p.i }); emit({ k: 'ktip', p: p.i, why: '陷阱布下了，立刻生效（还有 ' + O.trC + ' 次；再选一次能收回）' }); return; } /* (round 81b) say so */
}
// a possessed zombie's skill (host)
function zkPosSkill(p, v) { const O = W.obj, m = O.pos && W.zs.find(q => q.id === O.pos && q.hp > 0); if (!m) return; if (O.posSkT > W.t) return emit({ k: 'deny', p: p.i, why: ZK_PSK[O.posSk] + '还要 ' + (O.posSkT - W.t).toFixed(1) + ' 秒' });
  const n = O.posSk | 0, x0 = +v.x, y0 = +v.y, a = isFinite(+v.a) ? +v.a : m.face, D = Math.hypot(x0 - m.x, y0 - m.y), cl = R => { const k = D > R ? R / D : 1; return [m.x + (x0 - m.x) * k, m.y + (y0 - m.y) * k]; };
  if (n === 0) { const [x, y] = cl(6); if (!standable(Math.floor(x), Math.floor(y), m.L, 'z')) return; m.plp = { t0: W.t, x0: m.x, y0: m.y, x, y }; emit({ k: 'ktell', s: 'disc', x: r2(x), y: r2(y), z: r2(surfZ(x, y, m.L)), r: 1.6, t: 0.3, c: '#d27aff' }); }
  else if (n === 1) { let best = null, bd = 1e9; for (const s2 of W.p) { if (s2.zk || s2.gone || s2.dead) continue; const d = Math.hypot(s2.x - m.x, s2.y - m.y), da = Math.abs(angDiff(a, Math.atan2(s2.y - m.y, s2.x - m.x))); if (d < 12 && da < 0.35 && d < bd) { bd = d; best = s2; } }
    emit({ k: 'kchain', x: r2(m.x), y: r2(m.y), z: r2(m.z + 1), x2: r2(best ? best.x : m.x + Math.cos(a) * 12), y2: r2(best ? best.y : m.y + Math.sin(a) * 12), z2: r2(best ? (best.z || 0) + 1 : m.z + 1), h: best ? 1 : 0 });
    if (best) { if (best.ride && groundVeh(best) && !inMech(best) && !(best._offT > W.t - VS.zk.chase.offProt)) { best._offT = W.t; best.ride = false; } const tx = m.x + Math.cos(a) * 1.4, ty = m.y + Math.sin(a) * 1.4; if (standable(Math.floor(tx), Math.floor(ty), m.L, 'p') && !inMech(best)) { best.x = tx; best.y = ty; best.L = m.L; best.z = surfZ(tx, ty, m.L); emit({ k: 'tp', p: best.i, x: r2(tx), y: r2(ty), l: m.L }); } hurtPlayer(best, 15 * (W.D.dmg || 1), m); } }
  else if (n === 2) { m.pch = { t: W.t + 1.2, a }; emit({ k: 'ktell', s: 'line', x: r2(m.x), y: r2(m.y), z: r2(m.z), x2: r2(m.x + Math.cos(a) * 14), y2: r2(m.y + Math.sin(a) * 14), w: 1.4, t: 0.4, c: '#ff5ad2' }); }
  else if (n === 3) { const [x, y] = cl(10), L = gAt(Math.floor(x), Math.floor(y)); if (!standable(Math.floor(x), Math.floor(y), L, 'z')) return; m.pdg = { t: W.t + 0.8, x, y, L }; m.hidden = 1; emit({ k: 'dig', x: r2(m.x), y: r2(m.y), z: r2(m.z), big: 0 }); emit({ k: 'ktell', s: 'disc', x: r2(x), y: r2(y), z: r2(surfZ(x, y, L)), r: 2, t: 0.8, c: '#9dff4a' }); }
  else if (n === 4) { const [x, y] = cl(10), gz = gAt(Math.floor(x), Math.floor(y)) * FH; (W.cz = W.cz || []).push({ k: 6, x: r2(x), y: r2(y), z: gz, r: 3, t: 5 }); emit({ k: 'ktell', s: 'disc', x: r2(x), y: r2(y), z: r2(gz), r: 3, t: 0.5 }); emit({ k: 'sfx', n: 'acid', x, y }); }
  else if (n === 5) { m.shdT = W.t + 4; emit({ k: 'ktell', s: 'disc', x: r2(m.x), y: r2(m.y), z: r2(m.z), r: 1.2, t: 4 }); emit({ k: 'sfx', n: 'clank', x: m.x, y: m.y }); }
  else { for (const o of W.zs) { if (o.hp <= 0 || o.pv != null || o.k === 'zking' || Math.hypot(o.x - m.x, o.y - m.y) > 8) continue; o.kbT = W.t + 6; o.rage = Math.max(o.rage || 0, 6); } emit({ k: 'scream', x: r2(m.x), y: r2(m.y), z: r2(m.z) }); }
  O.posSkT = W.t + VS.zk.day.pos.skCd; objChanged(); }
// a trap goes off when a survivor finishes searching it (armed); one opened before it armed just fizzles
function zkTrapFire(p, i) { const O = W.obj; if (W.vs !== 'zk' || !O || !O.traps || !O.traps.length) return false; const k = O.traps.findIndex(t => t.i === i); if (k < 0) return false; const T = O.traps[k]; O.traps.splice(k, 1); objChanged(); if (W.t < T.at) { O.trC = Math.min(VS.zk.day.trap.max, (O.trC | 0) + 1); emit({ k: 'ktip', p: W.kp, why: '陷阱还没布好就被打开了：这次不算，返还一个' }); return false; } /* (round 81b) opened before it was armed: given back */
  const C = VS.zk.day.trap, Q = zkTrapRing(p); Q.p = p.i; Q.tE = W.t + C.warn; p._twT = Q.tE; (W.tq = W.tq || []).push(Q);
  emit({ k: 'ktip', p: W.kp, why: '陷阱被打开了：地面裂开，看他能不能从缺口跑出去' }); emit({ k: 'sfx', n: 'trap', x: p.x, y: p.y, o: W.kp });
  emit({ k: 'trapw', p: p.i, x: r2(Q.x), y: r2(Q.y), z: r2(Q.z), R: C.R, core: C.core, band: C.band, gaps: Q.gaps, m: Q.mounds.map(q => [r2(q.x), r2(q.y), r2(q.z)]), t: C.warn });
  emit({ k: 'deny', p: p.i, why: '是尸王的陷阱！脚下裂开了——从没裂开的缺口跑出去' }); return true; }
/* (round 86) the ring a trap cracks open: 8 sectors round where you stand; 1–2 gaps that lead somewhere open (2+ sectors apart if it can);
   the zombies come up in the cracked sectors, on the ring */
function zkTrapRing(p) { const C = VS.zk.day.trap, N = 8, x = p.x, y = p.y, L = p.L, z = p.z || 0, open = [], all = [...Array(N).keys()], mix = a => a.map(v => [rand(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  for (let s = 0; s < N; s++) { const a = s / N * Math.PI * 2; let n = 0; for (let d = 0.5; d <= C.R + C.band + 0.6; d += 0.5) { const gx = Math.floor(x + Math.cos(a) * d), gy = Math.floor(y + Math.sin(a) * d); if (!inMap(gx, gy) || !standable(gx, gy, L, 'p')) break; n = d; } open.push(n); }
  let cand = mix(all.filter(s => open[s] >= C.R + C.band)); if (!cand.length) cand = [all.slice().sort((a, b) => open[b] - open[a])[0]];
  const gaps = [cand[0]]; if (C.gaps > 1) { const g2 = cand.find(s => s !== cand[0] && Math.min((s - cand[0] + N) % N, (cand[0] - s + N) % N) >= 2); if (g2 != null) gaps.push(g2); }
  const mounds = [], spots = [];
  /* they come up flanking the gaps (so once you've been held, the way out is guarded), then anywhere on the cracked ring */
  for (const g of gaps) for (const o of [-0.62, 0.62]) spots.push(g + o); for (const s of mix(all.filter(s => !gaps.includes(s)))) spots.push(s + frnd(-0.25, 0.25));
  for (const sv of spots) { if (mounds.length >= C.wave) break;
    for (const d of [C.R - 0.4, C.R, C.R - 1, C.R - 1.8, C.R + 0.6]) { const a = sv / N * Math.PI * 2, mx = x + Math.cos(a) * d, my = y + Math.sin(a) * d, gx = Math.floor(mx), gy = Math.floor(my);
      if (inMap(gx, gy) && standable(gx, gy, L, 'z') && los(x, y, z + 0.6, mx, my, z + 0.6) && !mounds.some(m => Math.hypot(m.x - mx, m.y - my) < 0.7)) { mounds.push({ x: mx, y: my, z: surfZ(mx, my, L), L }); break; } } } /* in the same room as you (not through a wall) */
  return { x, y, z, L, gaps, mounds }; }
// is (px, py) caught when the ring bursts: in the middle, or on the cracked ring outside the gaps
function zkTrapCaught(Q, q) { const C = VS.zk.day.trap, d = Math.hypot(q.x - Q.x, q.y - Q.y); if (Math.abs((q.L | 0) - (Q.L | 0)) > 1) return false; if (d < C.core) return true; if (d > C.R + C.band) return false;
  const s = ((Math.round(Math.atan2(q.y - Q.y, q.x - Q.x) / (Math.PI * 2) * 8) % 8) + 8) % 8; return !Q.gaps.includes(s); }
function zkTrapBurst(Q) { const C = VS.zk.day.trap, O = W.obj; let got = 0;
  for (const p of W.p) { if (p.gone || p.dead || p.zk || p.down || !zkTrapCaught(Q, p)) continue; got++;
    p._grabT = W.t + C.grab; p.ccImm = W.t + C.grab + STG.cc.imm; /* (round 80) then 3 s immune to holds */ if (p.ride && !inMech(p)) { p.ride = false; p.pass = -1; } p.vx = p.vy = 0;
    emit({ k: 'khand', p: p.i, x: r2(p.x), y: r2(p.y), z: r2(p.z || 0), t: C.grab }); emit({ k: 'deny', p: p.i, why: '没跑出去：被地下的手抓住 ' + C.grab + ' 秒' }); }
  for (let s = 0; s < 8; s++) if (!Q.gaps.includes(s)) { const a = s / 8 * Math.PI * 2; zoneAdd(Q.x + Math.cos(a) * C.R, Q.y + Math.sin(a) * C.R, Q.z, 5, C.band * 1.05, C.hold); } zoneAdd(Q.x, Q.y, Q.z, 5, C.core * 0.95, C.hold); /* (round 86) the cracked ground keeps clutching a while (not the gaps) */
  const nn = zkLvI(), hpK = VS.zk.wave.hp + VS.zk.wave.hpN * zkLv(), ids = [];
  for (const m0 of Q.mounds) { const r = rand(), kind = nn >= 2 && r < 0.2 ? 'runner' : nn >= 3 && r < 0.3 ? 'dog' : r < 0.42 ? 'crawler' : nn >= 1 && r < 0.52 ? 'climber' : 'walker', m = spawnZombie(kind, 0); if (!m) continue;
    m.x = m0.x; m.y = m0.y; m.L = m0.L; m.z = m0.z; m.kmin = 1; m.rage = 60; m.sleep = false; m.aware = 1; zkMinion(m, hpK, C.ev); m.riseT = W.t + C.rise; m.stun = Math.max(m.stun || 0, C.rise); ids.push(m.id); }
  if (O && O.st) O.st.sum += ids.length;
  emit({ k: 'trape', x: r2(Q.x), y: r2(Q.y), z: r2(Q.z), ids, t: C.rise, got }); emit({ k: 'sfx', n: 'smash', x: Q.x, y: Q.y }); emit({ k: 'sfx', n: 'summon', x: Q.x, y: Q.y });
  emit({ k: 'ktip', p: W.kp, why: got ? '陷阱抓住了幸存者！' : '幸存者从缺口跑掉了' }); objChanged(); }
function zkAct(p, v) {
  if (W.vs !== 'zk' || p.i !== W.kp || W.over || !v) return;
  if (typeof v.s === 'string' && v.s[0] === 'd') return zkDayAct(p, v); /* (round 79) the day kit */
  if (v.s !== 'f' && zkLat()) return emit({ k: 'deny', p: p.i, why: '在地下：左键召唤 · 右键陷阱 · F 附身 · 空格现身' });
  if (v.s === 'f') { const O = W.obj, f = v.f | 0, z = zkKing(); if (!z || f < 0 || f > 4 || (O.kf | 0) === f || O.dg) return; if ((O.kfT || 0) > W.t + 0.1) return emit({ k: 'deny', p: p.i, why: '变形还要 ' + (O.kfT - W.t).toFixed(1) + ' 秒' }); O.kf = f; p.kf = f; O.kfT = W.t + VS.zk.formCd; zkFormFx(z, f); objChanged(); return; } /* (round 72) */
  if (v.s === 'r') { const f = W.obj.kf | 0; v = Object.assign({}, v, { s: zkRmbSk(f) }); } /* (round 72) the right button: this form's skill; (round 88) at night its squad */
  else if (isFinite(+v.s) && zkNightSk(+v.s | 0) !== (+v.s | 0)) v = Object.assign({}, v, { s: zkNightSk(+v.s | 0) });
  const O = W.obj, n = v.s | 0, S = VS.zk.sk[n], z = zkKing(); if (!S || !z) return;
  const deny = why => emit({ k: 'deny', p: p.i, why });
  if ((O.ce[n] || 0) > W.t + 0.15) return deny(S.n + '还在冷却');
  { const f = VS.zk.skForm[n]; if (f != null && (O.kf | 0) !== f) { O.kf = f; p.kf = f; zkFormFx(z, f); } } /* (round 72) a skill is cast in its own form */
  const night = W.phase === 'night', nn = zkLvI(), mine = W.zs.filter(q => q.kmin && q.hp > 0).length, cap = zkCap();
  if (n === 0 && !night && O.lat) return deny('白天在地下用远程召唤（左键）'); /* (round 79) */
  if (n === 0) {
    const G = VS.zk.guard, gNow = W.zs.filter(q => q.guard && q.hp > 0).length, gWant = Math.max(0, Math.min(night ? G.night + G.nightN * nn : G.n + G.nN * nn, G.cap + G.capN * nn - gNow)), Wv = VS.zk.wave, hpK = Wv.hp + Wv.hpN * zkLv();
    const zid0 = W.zid, want = Math.min(night ? Wv.n + Wv.nN * nn : Wv.d + Wv.dN * nn, cap - mine + gNow), at = zkAway(zkAt(z, v), z, VS.zk.sumMinD); /* (round 89) never right on top of a survivor */ /* (round 68) fewer, stronger (guards don't count against the cap) */
    for (let k = 0; k < gWant; k++) { const m = zAround(nn >= 2 && k % 3 === 0 ? 'armored' : 'walker', z.x, z.y, 1.2, 3.2); if (m) { m.kmin = 1; m.guard = 1; m.gA = k / Math.max(1, gWant) * Math.PI * 2; m.rage = 60; zkMinion(m, G.hp, night ? Wv.evNight : Wv.evDay); } } /* (round 67) 尸卫; (round 68) ×3 HP */
    if (want <= 0 && !gWant && W.zs.filter(q => q.hound && q.hp > 0).length >= VS.zk.sk[0].hounds) return deny('尸群已经够多了（现在最多 ' + cap + ' 只），等它们死掉一些');
    let made = zkWave(at.x, at.y, want, night ? Wv.evNight : Wv.evDay, { r0: at.far ? 0.5 : 1.3, r1: at.far ? 3 : 3.4, alt: z, iii: night && nn >= Wv.iiiLv ? Wv.iii : 0 }); /* (round 79) */
    /* (round 68) the night rage round the king moved to 尸潮狂化 */
    if (W.zs.filter(q => q.hound && q.hp > 0).length < VS.zk.sk[0].hounds) { const h = zAround('dog', z.x, z.y, 1, 2.5); if (h) { h.kmin = 1; h.rage = 60; h.hound = W.t + VS.zk.sk[0].life; zkMinion(h, 3, night ? Wv.evNight : Wv.evDay); made++; } } /* (round 65) 追猎尸犬 comes with every summon */
    if (!made) return deny('那里没地方'); O.st.sum += made; { const rise = VS.zk.sumRise; for (const q of W.zs) if (q.id >= zid0 && q.kmin && !q.guard && !q.hound && q.hp > 0) { q.riseT = W.t + rise; q.stun = Math.max(q.stun || 0, rise); } } /* (round 89) they climb out first (0.6 s: no bite) */
    emit({ k: 'scream', x: r2(at.x), y: r2(at.y), z: r2(z.z) }); emit({ k: 'ktell', s: 'disc', x: r2(at.x), y: r2(at.y), z: r2(surfZ(at.x, at.y, gAt(Math.floor(at.x), Math.floor(at.y)))), r: 3.2, t: 0.7, c: '#d27aff' }); /* (round 72) */ emit({ k: 'sfx', n: 'summon', x: at.x, y: at.y }); if (at.far) emit({ k: 'dig', x: r2(at.x), y: r2(at.y), z: r2(surfZ(at.x, at.y, gAt(Math.floor(at.x), Math.floor(at.y)))), big: 0 });
  } else if (n >= 8) { const why = zkSquad(z, n, v, night); if (why !== true) return deny(why || '那里没地方'); /* (round 88) */
  } else if (n === 1) { /* 腐沼 */
    let x = +v.x, y = +v.y; if (!isFinite(x) || !isFinite(y) || Math.hypot(x - z.x, y - z.y) > S.R + 2) { x = z.x; y = z.y; }
    const gz = gAt(Math.floor(x), Math.floor(y)) * FH; (W.cz = W.cz || []).push({ k: 6, x: r2(x), y: r2(y), z: gz, r: S.r, t: S.T }); emit({ k: 'sfx', n: 'acid', x, y }); emit({ k: 'ktell', s: 'disc', x: r2(x), y: r2(y), z: r2(gz), r: S.r, t: 0.6 });
  } else if (n === 2) { /* 尸链: thrown after a short wind-up */
    O.hk = { t: W.t + S.wu, a: isFinite(+v.a) ? +v.a : z.face }; emit({ k: 'sfx', n: 'mswing', x: z.x, y: z.y });
  } else if (n === 3) { /* 狂奔冲锋 */
    O.chg = { t: W.t + S.T + 0.3, hit: 0, bT: 0 }; { const a = isFinite(+v.a) ? +v.a : z.face; emit({ k: 'ktell', s: 'line', x: r2(z.x), y: r2(z.y), z: r2(z.z), x2: r2(z.x + Math.cos(a) * 16), y2: r2(z.y + Math.sin(a) * 16), w: 1.8, t: 0.6, c: '#ff5ad2' }); } /* (round 72) the lane it's coming down */ emit({ k: 'sfx', n: 'scream', x: z.x, y: z.y }); if (!(O.ck > W.t)) O.lkT = W.t + 4;
  } else if (n === 5) { /* 隐身 */
    O.ck = W.t + (night ? S.TN : S.T); O.ckOn = 1; z.ck = 1; emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z), big: 0 }); emit({ k: 'sfx', n: 'swap', x: z.x, y: z.y });
  } else if (n === 6) { /* 尸王护盾 */
    const T = night ? S.TN : S.T; O.shd = W.t + T; emit({ k: 'ktell', s: 'disc', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: 2.2, t: T }); emit({ k: 'sfx', n: 'clank', x: z.x, y: z.y });
  } else if (n === 7) { /* (round 68) 尸潮狂化: every zombie on the king's screen */
    const T = night ? S.TN : S.T; let k = 0; for (const o of W.zs) { if (o === z || o.hp <= 0 || o.pv != null || o.sleep) continue; /* (round 69) sleepers stay asleep: in town it woke whole streets */ if (Math.hypot(o.x - z.x, o.y - z.y) > S.R) continue; o.kbT = W.t + T; o.rage = Math.max(o.rage || 0, T); k++; }
    { const S6 = VS.zk.sk[6], T6 = night ? S6.TN : S6.T; O.shd = W.t + T6; emit({ k: 'sfx', n: 'clank', x: z.x, y: z.y }); } /* (round 72) 咆哮: the shield comes with it */ O.kbT = k ? W.t + T : O.kbT; emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z) }); emit({ k: 'ktell', s: 'disc', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: S.R, t: 0.8 }); emit({ k: 'sfx', n: 'summon', x: z.x, y: z.y });
  } else if (n === 4) {
    const x = +v.x, y = +v.y, L = v.l | 0; if (!inMap(Math.floor(x), Math.floor(y)) || !standable(Math.floor(x), Math.floor(y), L, 'q') || Math.hypot(x - z.x, y - z.y) > S.R + 3) return deny('那里钻不出来');
    O.dg = { t: W.t + S.T, x, y, L }; z.hidden = 1; emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z), big: 1 }); emit({ k: 'ktell', s: 'disc', x: r2(x), y: r2(y), z: r2(surfZ(x, y, L)), r: VS.zk.sk[4].r, t: S.T, c: '#9dff4a' }); /* (round 72) where it comes up */
  }
  O.ce[n] = W.t + S.cd * (night ? VS.zk.nightCd : 1); objChanged();
}
/* (round 88) the night squads: the survivor nearest a point; send the squad; the hunt mark; who is marked near the aim */
/* (round 89) a summon point pushed back towards the king until it is d0 from every survivor */
function zkAway(at, z, d0) { let x = at.x, y = at.y; for (let k = 0; k < 3; k++) { let s = null, bd = d0; for (const q of W.p) { if (q.zk || q.gone || q.dead) continue; const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; s = q; } } if (!s) break; let ux = z.x - s.x, uy = z.y - s.y, ul = Math.hypot(ux, uy); if (ul < 0.5) { ux = x - s.x; uy = y - s.y; ul = Math.hypot(ux, uy) || 1; } x = s.x + ux / ul * d0; y = s.y + uy / ul * d0; }
  x = clamp(x, 2, MW - 3); y = clamp(y, 2, MH - 3); return { x, y, far: Math.hypot(x - z.x, y - z.y) > 4 ? 1 : 0 }; }
function zkSquadTarget(x, y, R) { let s = null, bd = R || 1e9; for (const q of W.p) { if (q.gone || q.dead || q.zk) continue; const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; s = q; } } return s; }
function zkSquad(z, n, v, night) {
  const S = VS.zk.sk[n], Q = VS.zk.sq, nn = zkLvI(), Wv = VS.zk.wave, hpK = Wv.hp + Wv.hpN * zkLv(), alive = W.zs.filter(q => q.sq && q.hp > 0).length; if (!night) return '夜里才能用';
  const want = Math.min(Q.n + Math.floor(nn / Q.per), Q.cap - alive); if (want <= 0) return '小队已经够多了（最多 ' + Q.cap + ' 只），等它们死掉一些';
  let x = +v.x, y = +v.y; if (!isFinite(x) || !isFinite(y)) { const t0 = zkSquadTarget(z.x, z.y); x = t0 ? t0.x : z.x; y = t0 ? t0.y : z.y; }
  /* (round 90e) no distance limit from the king: the squad goes where you aim, so it can come at them from behind while you come from the front */
  const s = zkSquadTarget(x, y, 14) || zkSquadTarget(x, y), ids = []; let cx = x, cy = y;
  const away = d0 => { if (!s) return; let ux = cx - s.x, uy = cy - s.y, ul = Math.hypot(ux, uy); const bk = () => { ux = s.x - z.x; uy = s.y - z.y; ul = Math.hypot(ux, uy) || 1; };
    if (ul > 14) { bk(); cx = s.x + ux / ul * d0; cy = s.y + uy / ul * d0; return; } /* aimed far from everyone: out of the ground behind the nearest survivor (the side away from you) */
    if (ul >= d0) return; if (ul < 0.3) bk(); cx = s.x + ux / ul * d0; cy = s.y + uy / ul * d0; }; /* not on top of them: pushed out on the side you aimed at */
  const put = (k, px, py, r0, r1) => { const m = zAround(k, px, py, r0, r1) || zAround(k, px, py, r1, r1 + 3); if (!m) return null; m.kmin = 1; m.sq = n; m.rage = 60; m.sleep = false; m.aware = 1; zkMinion(m, hpK, Math.min(3, S.ev + (nn >= Q.iiiLv && !ids.length ? 1 : 0))); ids.push(m.id); emit({ k: 'dig', x: r2(m.x), y: r2(m.y), z: r2(m.z), big: 0 }); return m; };
  if (n === 8) { away(5); for (let k = 0; k < want; k++) put('walker', cx, cy, 0.6, 2); } /* 尸卫扑抱: walkers II (arms up, a hug) */
  else if (n === 9) { const bx = s ? s.x : cx, by = s ? s.y : cy, a0 = Math.atan2(by - z.y, bx - z.x); for (let k = 0; k < want; k++) { const a = a0 + (k === 0 ? 0 : (k % 2 ? 1 : -1) * (1.0 + 0.4 * Math.floor((k - 1) / 2))); put('dog', bx + Math.cos(a) * S.d, by + Math.sin(a) * S.d, 0, 1.5); } } /* 狼群: dogs II ahead of them and on both flanks */
  else if (n === 10) { away(S.d); for (let k = 0; k < want; k++) { const m = put('crawler', cx, cy, 0.5, 2.2); if (m) m.scd2 = 0; } } /* 蛇窟: crawlers III, burrowing at once */
  else if (n === 11) { const gz = gAt(Math.floor(cx), Math.floor(cy)) * FH; (W.cz = W.cz || []).push({ k: 6, x: r2(cx), y: r2(cy), z: gz, r: S.r, t: S.T }); emit({ k: 'sfx', n: 'acid', x: cx, y: cy }); /* 尸潭: a swamp, walkers II climbing out of it */
    for (let k = 0; k < want; k++) { const m = put('walker', cx, cy, 0.5, S.r - 0.8); if (m) { m.riseT = W.t + S.rise; m.stun = Math.max(m.stun || 0, S.rise); } }
    if (ids.length) emit({ k: 'trape', x: r2(cx), y: r2(cy), z: r2(gz), ids, t: S.rise }); }
  if (!ids.length && n !== 11) return '那里没地方';
  if (W.obj.st) W.obj.st.sum += ids.length; emit({ k: 'sfx', n: 'summon', x: cx, y: cy }); emit({ k: 'sfx', n: 'groan', x: cx, y: cy }); return true; /* no big rings: the zombies coming up out of the dirt are the tell */
}
/* (round 90e) the 强化 zombies' grasp: how slowed a survivor is and by how many (both sides compute it: the mover slows, the host hurts) */
function zkClutch(p) { if (!p || W.vs !== 'zk' || p.zk || p.dead || p.down || p.gone || inMech(p) || airborne(p)) return { m: 1, n: 0 }; if (p._clT === W.t && p._clV) return p._clV;
  const C = VS.zk.clutch; let m = 1, n = 0; for (const z of W.zs) { const ev = z.ev | 0; if (ev < 2 || z.hp <= 0 || z.sleep || z.hidden || z.bur || z.k === 'zking' || z.riseT > W.t || z.stun > 0) continue; const r = C.r[ev] + (z.r || 0.3), dx = z.x - p.x; if (dx > r || dx < -r) continue; const dy = z.y - p.y; if (dy > r || dy < -r || dx * dx + dy * dy > r * r || Math.abs((z.z || 0) - (p.z || 0)) > 1.2) continue; n++; if (C.slow[ev] < m) m = C.slow[ev]; }
  if (n && p.ride) m = 1 - (1 - m) * C.veh; p._clT = W.t; return (p._clV = { m, n }); }
function zkMark(p) { if (!p || p.zk || p.gone || p.dead) return; const T = VS.zk.mark.T, O = W.obj; if (!(p._kMkE > W.t - 0.8)) { p._kMkE = W.t; emit({ k: 'kmark', p: p.i, t: T }); } p._kMk = W.t + T; if (O && !(O.mkT >= p._kMk - 0.5)) { O.mkT = p._kMk; objChanged(); } } /* (host); (round 90) O.mkT: the king's 猎印 tier (×1.25 speed, kingMove reads it on the owner's side) */
/* (round 90) the 猎印 is one attack: every mark goes, the king rests 0.6 s once that attack is over (zkTick) */
function zkMarkUse(O) { for (const s of W.p) if (s._kMk > W.t) { s._kMk = 0; emit({ k: 'kmark', p: s.i, t: 0 }); } if (O && O.mkT) { O.mkT = 0; O.mkR = 1; objChanged(); } }
/* (round 90) a gap-closer's reach: base, R1 while a night squad's zombie lives (O.sqU), the mark's when aimed at a marked survivor (the AI passes one) */
function zkReach(f, O, s) { const Mk = VS.zk.mark, b = [VS.zk.leap.R, VS.zk.pounce.R, VS.zk.fang.R, 0, VS.zk.dive.R][f] || 0; return s && s._kMk > W.t ? Math.max(b, Mk.R[f] || 0) : O && O.sqU ? Math.max(b, Mk.R1[f] || 0) : b; }
function zkMarkedNear(z, pt, R) { if (!R) return null; let b = null, bd = VS.zk.mark.near; for (const s of W.p) { if (s.gone || s.dead || s.zk || !(s._kMk > W.t) || Math.hypot(s.x - z.x, s.y - z.y) > R) continue; const e = Math.hypot(s.x - pt.x, s.y - pt.y); if (e < bd) { bd = e; b = s; } } return b; }
// host, every step: the king follows its player, claws, lands its leaps, digs; regen; mines; the survivor coming back; who sees whom
// (round 74) the 尸王's claw swing (was inline in zkTick)
function zkClawSwing(p, z, O, C, dmg, night, leapt) {
    O.kc = C.cd; z.atk = 0.45; O.atkT = W.t; emit({ k: 'kswipe', x: r2(z.x), y: r2(z.y), z: r2(z.z + 1.4), a: r2(z.face), R: C.reach + 0.4, c: '#d27aff' }); /* (round 72) a big purple slash */ const ca = Math.cos(z.face), sa = Math.sin(z.face); let hit = 0; const amb = O.ck > W.t ? VS.zk.sk[5].amb : 1; if (amb > 1) { O.ck = 0; O.ckOn = 0; z.ck = 0; objChanged(); } /* (round 65) out of the cloak: the first claw ×1.6 */
    if (W.t >= (O.bc || 0)) { const Bl = VS.zk.blade, R = night ? Bl.RN : Bl.R; O.bc = W.t + Bl.cd * (night ? VS.zk.nightCd : 1); (W.zkb = W.zkb || []).push({ x: z.x + ca * 0.6, y: z.y + sa * 0.6, z: z.z + 1.2, a: z.face, d: 0, R, dmg: dmg * Bl.k }); emit({ k: 'kblade', x: r2(z.x + ca * 0.6), y: r2(z.y + sa * 0.6), z: r2(z.z + 1.2), a: r2(z.face), R, T: r2(R / Bl.spd) }); } /* (round 65) 尸气刃 */
    for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy) || 0.01, sz = s.z != null ? s.z : pZ(s);
      if (d < C.reach + (inMech(s) ? 0.7 : 0) && Math.abs(sz - z.z) < 1.8 && Math.cos(angDiff(z.face, Math.atan2(dy, dx))) > Math.cos(C.arc)) { zkHit(s, dmg * amb, z, dx / d * C.kb, dy / d * C.kb, !!leapt); hit++; } } /* (round 64) every 3rd hit threw them off a light vehicle; (round 76) only the gap-closers do (跃斩, 冲锋, 毒舌) */
    if (hit) { O.st.hits += hit; emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); }
    const fx = Math.floor(z.x + ca * 0.95), fy = Math.floor(z.y + sa * 0.95);
    if (inMap(fx, fy)) for (const L of [z.L, z.L + 1]) { if (L >= ML) continue; const i = ci(fx, fy, L); if (W.blk[i] && B[W.blk[i]].brk) { damageCell(i, C.bdmg * (W.D.dmg || 1)); emit({ k: 'bash', i, z: 'brute' }); hit++; break; } }
  }
// (round 74) 跃斩: nobody in claw reach, but a survivor 3–12 cells ahead (8 before round 75) (within ±0.6 rad of where it faces): pounce at them; the claw comes on landing
function zkPounce(p, z, O, night, f) { /* (round 76) 跃斩 / 窜咬: a crouch (the survivors see where it will land), then a jump to the aim point; it doesn't home. (round 88) f: 0 尸王, 1 恶狼 (扑咬, night only), 2 毒蛇; a survivor with the 猎印 near the aim point: farther, a shorter crouch, onto them */
  f = f === true ? 2 : f | 0; const A = f === 2 ? VS.zk.fang : f === 1 ? VS.zk.pounce : VS.zk.leap, C = f === 2 ? VS.zk.fang : f === 1 ? VS.zk.bite : VS.zk.claw; if ((O.lsC || 0) > W.t || O.pj || (f === 1 && !night)) return false;
  for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy), sz = s.z != null ? s.z : pZ(s);
    if (d < C.reach + (inMech(s) ? 0.7 : 0) && Math.abs(sz - z.z) < 1.8 && Math.cos(angDiff(z.face, Math.atan2(dy, dx))) > Math.cos(C.arc)) return false; } /* someone's in reach: just attack */
  let pt = kingAimPt(p); const Mk = VS.zk.mark, mk = zkMarkedNear(z, pt, Mk.R[f]); if (mk) { const ld = (A.crouch * Mk.crouch + A.T) * 0.6; pt = { x: mk.x + (mk.vx || 0) * ld, y: mk.y + (mk.vy || 0) * ld }; }
  const dx = pt.x - z.x, dy = pt.y - z.y, d = Math.hypot(dx, dy); if (d < C.reach + 0.5) return false;
  const a = Math.atan2(dy, dx); let go = Math.min(d, mk ? Mk.R[f] : zkReach(f, O)) /* (round 90) R1 while the squad lives */, x = z.x, y = z.y;
  for (; go > 1; go -= 0.5) { x = z.x + Math.cos(a) * go; y = z.y + Math.sin(a) * go; if (inMap(Math.floor(x), Math.floor(y)) && standable(Math.floor(x), Math.floor(y), z.L, f ? 'q' : 'k')) break; } if (go <= 1) return false;
  const cr = A.crouch * (mk ? Mk.crouch : 1), gz = surfZ(x, y, z.L), T = cr + A.T; O.pj = { t1: W.t + cr, t2: W.t + T, x: r2(x), y: r2(y), a: r2(a), f, go: 0, mk: mk ? 1 : 0 }; O.lsC = W.t + (f === 2 ? A.lcd : A.cd) * (night ? VS.zk.nightCd : 1); O.kc = T + 0.05; p.aim = a; z.face = a; objChanged();
  emit({ k: 'ktell', s: 'disc', x: r2(x), y: r2(y), z: r2(gz), r: A.r, t: T, c: f === 2 ? '#9dff4a' : f === 1 ? '#ff5ad2' : '#d27aff' }); emit({ k: 'sfx', n: 'groan', x: z.x, y: z.y }); if (mk) zkMarkUse(O); /* (round 90) */ return true;
}
// (round 76) the pounce in flight (host): launch at t1 (a shove sized to the distance; kingMove bleeds it off at 5 / s), land at t2: hit everyone near, or stagger on a miss
function zkPounceTick(p, z, O, dmg, night) {
  const J = O.pj; if (!J) return; const f = J.f | 0, A = f === 2 ? VS.zk.fang : f === 1 ? VS.zk.pounce : VS.zk.leap, col = f === 2 ? '#9dff4a' : f === 1 ? '#ff5ad2' : '#d27aff';
  if ((O.kf | 0) !== J.f || O.dg) { O.pj = null; objChanged(); return; }
  if (!J.go && W.t >= J.t1) { J.go = 1; objChanged(); /* the owner's kingMove flies it there */
    emit({ k: 'kleap', x: r2(z.x), y: r2(z.y), z: r2(z.z), x2: J.x, y2: J.y, c: f === 2 ? 1 : f === 1 ? 2 : 0 }); emit({ k: 'sfx', n: 'mswing', x: z.x, y: z.y }); }
  if (W.t < J.t2) return; O.pj = null; let hit = 0; const gz = surfZ(z.x, z.y, z.L);
  for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy) || 0.01; if (d < A.r + (inMech(s) ? 0.7 : 0) && Math.abs((s.z != null ? s.z : pZ(s)) - gz) < 2) {
    if (f === 2) { zkHit(s, dmg * A.k, z, dx / d * 3, dy / d * 3, false); if (!inMech(s)) for (let k = 0; k < A.psn; k++) zkPoison(s); } else if (f === 1) zkHit(s, dmg * A.k, z, dx / d * 4, dy / d * 4, !!A.off); else zkHit(s, dmg, z, dx / d * VS.zk.claw.kb, dy / d * VS.zk.claw.kb, !!A.off); hit++; } }
  z.atk = 0.45; O.atkT = W.t; emit({ k: f ? 'kswipe' : 'slam', x: r2(z.x), y: r2(z.y), z: r2(gz + (f ? 0.5 : 0)), a: r2(z.face), R: A.r + 0.3, r: A.r, c: col, s: 1 });
  if (hit) { O.st.hits += hit; emit({ k: 'sfx', n: f ? 'flesh' : 'smash', x: z.x, y: z.y }); }
  else { O.stg = W.t + A.stg; emit({ k: 'deny', p: p.i, why: '扑空了：' + A.stg + ' 秒动不了' }); emit({ k: 'kstg', x: r2(z.x), y: r2(z.y), z: r2(gz), t: A.stg }); } objChanged();
}
// (round 72) the form's left-button attack (not the 尸王's claw, which zkTick does itself)
function zkLmb(p, z, O, dmg, night, go) { /* (round 76) go: the wind-up is over, land the attack now */
  const f = O.kf | 0, F = VS.zk, ca = Math.cos(z.face), sa = Math.sin(z.face), live = q => !q.gone && !q.dead && !q.zk, sz = q => q.z != null ? q.z : pZ(q);
  const amb = O.ck > W.t ? F.sk[5].amb : 1; if (amb > 1) { O.ck = 0; O.ckOn = 0; z.ck = 0; objChanged(); }
  const swipe = (A, k, col, after) => { let hit = 0; O.kc = A.cd; z.atk = 0.45; O.atkT = W.t; emit({ k: 'kswipe', x: r2(z.x), y: r2(z.y), z: r2(z.z + 0.8), a: r2(z.face), R: A.reach + 0.3, c: col, s: 1 });
    for (const s of W.p) { if (!live(s)) continue; const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy) || 0.01; if (d < A.reach + (inMech(s) ? 0.7 : 0) && Math.abs(sz(s) - z.z) < 1.8 && Math.cos(angDiff(z.face, Math.atan2(dy, dx))) > Math.cos(A.arc)) { zkHit(s, dmg * k * amb, z, dx / d * 3, dy / d * 3, false); if (after) after(s); hit++; } }
    if (hit) { O.st.hits += hit; emit({ k: 'sfx', n: 'flesh', x: z.x, y: z.y }); } return hit; };
  if ((f === 1 || f === 2) && !go) { if (zkPounce(p, z, O, night, f)) return; zkWindUp(p, z, O, f); return; } /* (round 88) the wolf's 扑咬 at night too */ /* (round 76) a wind-up first (the 毒蛇: or a dart) */
  if (f === 1) { const A = F.bite; swipe(A, A.k, '#ff5ad2'); knock(p, ca * A.lunge, sa * A.lunge); } /* 撕咬: a quick lunge */
  else if (f === 2) { const A = F.fang; swipe(A, A.k, '#9dff4a', s => { if (!inMech(s)) for (let k = 0; k < A.psn; k++) zkPoison(s); }); } /* 毒牙 */
  else if (f === 3) { /* 毒舌 = the old 尸链 (22 cells, snaps onto someone near the line) */
    O.kc = F.tongue.cd; z.atk = 0.45; O.atkT = W.t; const S = F.sk[2], Mk = F.mark; let a = z.face, bd = 1e9, hm = false; for (const q of W.p) { if (!live(q)) continue; const d = Math.hypot(q.x - z.x, q.y - z.y), da = Math.abs(angDiff(z.face, Math.atan2(q.y - z.y, q.x - z.x))), mk = q._kMk > W.t, sc = da * 10 + d - (mk ? 20 : 0); if (d < S.R + 2 && da < (mk ? Mk.snap : O.sqU ? Mk.snap1 : S.snap) /* (round 90) */ && sc < bd) { bd = sc; a = Math.atan2(q.y - z.y, q.x - z.x); hm = mk; } } /* (round 88) a marked survivor: snapped onto from much wider */
    O.hk = { t: W.t + S.wu * 0.5, a }; O.tgC = W.t + F.tongue.cd * (night ? VS.zk.nightCd : 1) * (hm ? Mk.tongue : 1); if (hm) { O.kc = F.tongue.cd * Mk.tongue; zkMarkUse(O); } objChanged(); emit({ k: 'sfx', n: 'mswing', x: z.x, y: z.y }); }
  else if (f === 4) { /* 俯冲: dive onto the aim point (within 8): (round 76) it comes down 0.4 s later, a red ring showing where */
    const A = F.dive, mk = zkMarkedNear(z, kingAimPt(p), F.mark.R[4]), pt = mk ? { x: mk.x + (mk.vx || 0) * A.fall * 0.6, y: mk.y + (mk.vy || 0) * A.fall * 0.6 } : kingAimPt(p), dx = pt.x - z.x, dy = pt.y - z.y, d = Math.hypot(dx, dy), RR = mk ? F.mark.R[4] : zkReach(4, O) /* (round 90) */, k = d > RR ? RR / d : 1, /* (round 88) a marked survivor: 14 and onto them */ x = z.x + dx * k, y = z.y + dy * k, gz = surfZ(x, y, gAt(Math.floor(x), Math.floor(y)));
    O.kc = A.cd; O.dvC = W.t + A.cd; O.dv = { t: W.t + A.fall, x: r2(x), y: r2(y), z: r2(gz) }; z.atk = 0.45; O.atkT = W.t; if (mk) zkMarkUse(O); objChanged(); emit({ k: 'ktell', s: 'disc', x: r2(x), y: r2(y), z: r2(gz), r: A.r, t: A.fall, c: '#ff6a5a' }); emit({ k: 'sfx', n: 'mswing', x: z.x, y: z.y }); }
}
// (round 76) the dive lands
function zkDiveTick(p, z, O, dmg) { const D = O.dv; if (!D || W.t < D.t) return; O.dv = null; objChanged(); if ((O.kf | 0) !== 4 || O.stg > W.t) return; const A = VS.zk.dive, amb = 1; let hit = 0;
  for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const sz = s.z != null ? s.z : pZ(s), ex = s.x - D.x, ey = s.y - D.y, e = Math.hypot(ex, ey) || 0.01; if (e < A.r + (inMech(s) ? 0.7 : 0) && Math.abs(sz - D.z) < 2.2) { zkHit(s, dmg * A.k * amb, z, ex / e * 5, ey / e * 5, false); hit++; } }
  if (hit) O.st.hits += hit; emit({ k: 'kdive', x: r2(z.x), y: r2(z.y), z: r2(z.z), x2: D.x, y2: D.y, z2: D.z, r: A.r });
}
// (round 76) the claw, bite and fang wind up first: the direction is fixed when it starts, the hit lands when it ends
function zkWindUp(p, z, O, f) { const w = VS.zk.chase.wind[f] || 0.2; O.wu = { t: W.t + w, a: r2(z.face), f, w }; O.kc = w + 0.05; O.atkT = W.t; objChanged(); }
// (round 72) a puff of smoke and a roar when the king changes form (every screen)
function zkFormFx(z, f) { emit({ k: 'kform', x: r2(z.x), y: r2(z.y), z: r2(z.z), f }); if (f === 4) { const p = W.p[W.kp]; if (p) { p.L = skyTop(p.x, p.y); } } }
const zkFormOf = p => p && p.kf != null ? p.kf : (W.obj && W.obj.kf) | 0;
// (round 72) the king's own screen: change form / its right-button skill
function zkDayBtn(n) { if (!zkMe() || !zkLat()) return false; zkDayKey(['sum', 'trap', 'pos', 'surf'][n] || ''); return true; } /* (round 79) the bar's buttons by day */
function zkSetForm(f) {
  const me = W.p[ME], O = W.obj; if (!zkMe() || W.over || STATE.paused || !zkKing()) return; f = ((f % 5) + 5) % 5; if (zkFormOf(me) === f) return;
  if (me.kChg || me.kDig) return; if ((O.kfT || 0) > W.t) { toast('变形还要 ' + (O.kfT - W.t).toFixed(1) + ' 秒'); return; }
  me.kf = f; if (f === 4) { me.L = skyTop(me.x, me.y); } act('zk', { s: 'f', f }); /* the host starts the 1 s wait (O.kfT) */
}
// (round 79) the king's day controls (this screen): 召唤 at the cursor, a trap in the thing under it, 附身 the zombie nearest it, 现身 / back down, the possessed zombie's skill
function zkDayKey(kind) { const me = W.p[ME], O = W.obj || {}; if (!zkMe() || W.over || STATE.paused || !me) return false; if (W.phase === 'night' || !O.lat) return false; const lat = !(O.suT > W.t), pt = kingAimPt(me);
  if (kind === 'surf' || (kind === 'pos' && !lat)) { act('zk', { s: 'dsurf' }); return true; } if (!lat) return false;
  if (O.pos && (kind === 'skill' || kind === 'trap')) { act('zk', { s: 'dsk', x: r2(pt.x), y: r2(pt.y), a: r2(Math.atan2(pt.y - me.y, pt.x - me.x)) }); return true; }
  if (kind === 'sum') { if (O.pos) return false; act('zk', { s: 'dsum', x: r2(pt.x), y: r2(pt.y) }); return true; }
  if (kind === 'pos') { if (O.pos) { act('zk', { s: 'dout' }); return true; } const best = zkPosAt(me);
    if (!best) { toast(zkSelPt(me) ? (zkMouse() ? '光标' : '点的地方') + '附近没有强化丧尸（' + VS.zk.day.pos.R + ' 格内）' : '先在地图上点一下要附身的强化丧尸（会亮紫圈），再按「附身」'); return true; } act('zk', { s: 'dpos', id: best.id }); return true; }
  if (kind === 'trap') { const i = zkTrapAt(me); if (i < 0) { toast(zkSelPt(me) ? (zkMouse() ? '光标' : '点的地方') + '附近没有能下陷阱的东西（没搜过的箱子、柜子、车……）' : '先在地图上点一下箱子、柜子或车（会亮黄点），再按「陷阱」'); return true; } act('zk', { s: 'dtrap', i }); return true; }
  return false; }
/* (round 81b) where a trap would go: on a touch screen the thing nearest the soul (move the soul onto it), with a mouse the thing under the cursor, else nearest the soul */
/* (round 82) the trap / 附身 target comes only from where you point: the cursor, or on touch the last spot you tapped on the map; never from where the soul is */
const zkMouse = () => !INP.touch || performance.now() - INP.mouseT < 1500;
function zkSelPt(me) { return zkMouse() ? kingAimPt(me) : INP.kTap || null; }
function zkTrapAt(me) { const pt = zkSelPt(me); return pt ? zkTrapPick(pt) : -1; }
function zkTrapPick(pt, R0) { const R = R0 || VS.zk.day.trap.pick, x0 = Math.floor(pt.x), y0 = Math.floor(pt.y); let best = -1, bd = R; const S = Math.ceil(R); for (let y = y0 - S; y <= y0 + S; y++) for (let x = x0 - S; x <= x0 + S; x++) { if (!inMap(x, y)) continue; for (let L = 0; L < ML; L++) { const i = ci(x, y, L), b = W.blk[i]; if (!b || !B[b].spot || W.srch.has(i)) continue; const d = Math.hypot(x + 0.5 - pt.x, y + 0.5 - pt.y); if (d < bd) { bd = d; best = i; } } } return best; }
/* (round 81c) who 附身 would take: with a mouse the 强化 zombie nearest the cursor (7), else nearest the soul; on touch nearest the soul (10) */
function zkPosAt(me) { const ok = q => q.hp > 0 && q.k !== 'zking' && (q.ev > 0 || q.kmin) && !ZT[q.k].boss && !ZT[q.k].kaiju, near = (x, y, R) => { let best = null, bd = R; for (const q of W.zs) { if (!ok(q)) continue; const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } } return best; };
  const pt = zkSelPt(me); if (!pt) return null; if (!zkMouse() && pt.zb && ok(pt.zb)) return pt.zb; /* a tapped zombie stays chosen as it walks */ return near(pt.x, pt.y, VS.zk.day.pos.R); }
function zkRmb() { if (!zkMe()) return; if (zkDayKey('trap')) return; /* (round 79) */ const f = zkFormOf(W.p[ME]); zkSkill(VS.zk.forms[f].sk, 'down'); }
function zkTick(dt) {
  const O = W.obj, p = W.p[W.kp]; if (!p || W.over) return;
  const night = W.phase === 'night';
  // the survivors: back from a knock-down (full health, a medkit; a shockwave throws the king off them)
  for (const s of W.p) { if (s.zk || s.gone) continue;
    if (s.dead) { s._zkDead = 1; continue; }
    if (s._zkDead) { s._zkDead = 0; s.hp = s.maxHp; s.meds = Math.min((s.meds || 0) + 1, 8); s.invT = Math.max(s.invT || 0, VS.zk.backInv); /* (round 89) */ const k = zkKing(); if (k && Math.hypot(k.x - s.x, k.y - s.y) < VS.zk.shockR) { const dx = k.x - s.x, dy = k.y - s.y, d = Math.hypot(dx, dy) || 1; knock(p, dx / d * 14, dy / d * 14); O.kst = W.t + VS.zk.shockStun; emit({ k: 'deny', p: p.i, why: '幸存者回来时的冲击波把你震开了（' + VS.zk.shockStun + ' 秒不能爪击）' }); }
      emit({ k: 'boom', x: r2(s.x), y: r2(s.y), z: r2(s.z || 0), r: 2, b: 1 }); } }
  zkPendTick(O); /* (round 79) waves rising from the ground */
  let z = zkKing();
  if (!z) {
    if (!(O.kd > 0)) {
      O.kd = night ? VS.zk.respawnNight : VS.zk.respawnDay; O.kills = (O.kills || 0) + 1; O.lp = null; O.pj = null; O.wu = null; O.dv = null; O.stg = 0; O.mkT = 0; O.mkR = 0; O.kr = 0; O.dg = null; O.ck = 0; O.ckOn = 0; O.shd = 0; O.chg = null; O.hk = null; /* (round 65) */ p.kLeap = null; p.kDig = null;
      W.res.parts += 8; W.res.steel += 5; const sv = W.p.find(q => !q.zk && !q.gone); let bp = ''; if (sv) { sv.meds = Math.min((sv.meds || 0) + 1, 8); bp = bpRoll(sv) || ''; }
      objChanged(); modeSay('尸王倒下了！' + Math.round(O.kd) + ' 秒后在远处复活（幸存者 +8 零件 +5 钢材 +1 医疗包' + (bp ? ' + ' + bp : '') + '）', '#c46aff', 'all');
    }
    const k0 = Math.ceil(O.kd); O.kd -= dt; if (Math.ceil(O.kd) !== k0) objChanged();
    if (O.kd <= 0) { O.kd = 0; z = zkSpawnKing(); if (W.kp !== ME) emit({ k: 'tp', p: W.kp, x: p.x, y: p.y, l: p.L }); objChanged(); modeSay('尸王在远处复活了', '#c46aff'); }
    return;
  }
  if (O.dg) { z.hidden = 1; if (W.t >= O.dg.t) { const D = O.dg; O.dg = null; z.hidden = 0; p.x = D.x; p.y = D.y; p.L = D.L; emit({ k: 'dig', x: r2(D.x), y: r2(D.y), z: r2(surfZ(D.x, D.y, D.L)), big: 1 }); emit({ k: 'sfx', n: 'groan', x: D.x, y: D.y });
    { const S = VS.zk.sk[4], bd = (S.dmg + S.dmgN * zkLv()) * (W.D.dmg || 1); for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const dx = s.x - D.x, dy = s.y - D.y, d = Math.hypot(dx, dy) || 0.01; if (d < S.r && Math.abs((s.z != null ? s.z : pZ(s)) - surfZ(D.x, D.y, D.L)) < 2.2) { zkHit(s, bd, z, dx / d * 8, dy / d * 8, true); mechCC(s, 'stg', 0.8); } } emit({ k: 'slam', x: r2(D.x), y: r2(D.y), z: r2(surfZ(D.x, D.y, D.L)), r: S.r }); } } } /* (round 64) breaking out of the ground throws people about */
  { const u = night && W.zs.some(q => q.sq && q.hp > 0) ? 1 : 0; if ((O.sqU | 0) !== u) { O.sqU = u; objChanged(); } if (O.mkT && !W.p.some(s => s._kMk > W.t)) { O.mkT = 0; objChanged(); } } /* (round 90) the two chase tiers: a squad alive, a survivor marked */
  { const F = VS.zk.forms[O.kf | 0] || VS.zk.forms[0]; z.r = F.r; z.h = F.h; if (F.fly) { p.jz = O.stg > W.t ? 0 : VS.zk.flyH; } } /* (round 76) a downed 尸蝠 is on the ground */ /* (round 72) the form's size; the bat is up in the air */
  if (z.hidden && !O.dg && !O.lat) z.hidden = 0; /* (round 90b) out of the ground at night (a save loaded at night kept the day's hidden king) */
  if (O.lat) { if (O.suT && (W.t >= O.suT || z.hp < (O.suHp0 || 0) - z.max * VS.zk.day.surf.out)) { O.suT = 0; objChanged(); emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z), big: 1 }); emit({ k: 'deny', p: p.i, why: '回到地下了' }); } /* (round 79) 现身 over (time, or hurt 15%) */
    if (!(O.suT > W.t)) { z.x = clamp(p.x, 1, MW - 1.01); z.y = clamp(p.y, 1, MH - 1.01); z.L = gAt(Math.floor(z.x), Math.floor(z.y)); z.z = surfZ(z.x, z.y, z.L); z.hidden = 1; z.sleep = 0; zkDayTick(p, z, O, dt); zkSeeTick(dt, night, z); return; } } /* under the ground: untouchable, no claws */
  z.x = clamp(p.x, 1, MW - 1.01); z.y = clamp(p.y, 1, MH - 1.01); z.L = p.L; z.z = surfZ(z.x, z.y, z.L) + (p.jz > 0 ? p.jz : 0); z.face = p.aim || 0; z.moving = Math.hypot(p.vx || 0, p.vy || 0) > 0.3; z.kbx = z.kby = 0; z.sleep = 0;
  // health: a hit resets the clock; 6 s untouched it heals 2%/s
  { const L = zkLvI(); if (O.zl == null) O.zl = L; else if (L > O.zl) { O.zl = L; objChanged(); modeSay('尸王升到 Lv ' + L + '：幸存者的蓝图和装备越多，尸王和它的尸群越强', '#c46aff'); } } /* (round 70) */
  if ((O.hpT = (O.hpT || 0) - dt) <= 0) { O.hpT = 1; const want = zkKingHp(); if (want > z.max) { z.hp += want - z.max; z.max = want; O.lastHp = z.hp; } } /* (round 70) its level went up: more health at once */
  if (z.hp < (O.lastHp || z.hp) - 0.01) O.hitT = W.t;
  { const Cc = VS.zk.chase; O.bdw = (O.bdw || 0) * Math.exp(-dt / Cc.batWin) + Math.max(0, (O.lastHp || z.hp) - z.hp); if ((O.kf | 0) === 4 && !(O.stg > W.t) && O.bdw > z.max * Cc.batDown) { O.bdw = 0; O.stg = W.t + Cc.batT; O.dv = null; objChanged(); emit({ k: 'deny', p: p.i, why: '尸蝠被打下来了：' + Cc.batT + ' 秒' }); emit({ k: 'kstg', x: r2(z.x), y: r2(z.y), z: r2(surfZ(z.x, z.y, z.L)), t: Cc.batT, down: 1 }); modeSay('尸蝠被打下来了！趁它在地上打它', '#ffd36a'); } } /* (round 76) shoot the 尸蝠 down */
  if (W.t - (O.hitT || -99) > VS.zk.regenAfter && z.hp < z.max) z.hp = Math.min(z.max, z.hp + z.max * VS.zk.regen * dt);
  O.lastHp = z.hp;
  // mines and traps work on the king too
  if (!O.dg && !(p.jz > 0.3)) { scanCells(); const ti = W.trapAt[ci(Math.floor(z.x), Math.floor(z.y), z.L)], tb = ti >= 0 ? W.blk[ti] : 0;
    if (tb && B[tb].mine) { const mx = cx_(ti) + 0.5, my = cy_(ti) + 0.5, mz = cl_(ti) * FH; setCell(ti, 0, W.slab[ti], null, 'mine'); explode(mx, my, mz + 0.3, null, BAL.mineR, BAL.mineDmg); (W.cz = W.cz || []).push({ k: 1, x: mx, y: my, z: mz, r: BAL.mineSlowR, t: BAL.mineSlowT }); }
    else if (tb && B[tb].trap && !(O.trapT > W.t)) { O.trapT = W.t + 4; O.kst = W.t + 1; hurtZombie(z, BAL.trapDmg * 3, null); emit({ k: 'sfx', n: 'brk', x: z.x, y: z.y }); emit({ k: 'deny', p: p.i, why: '踩到陷阱了：1 秒不能爪击' }); W.bhp[ti] -= B[tb].hp / BAL.trapUses; W.dirty.add(ti); if (W.bhp[ti] <= 0.5) setCell(ti, 0, W.slab[ti], null, 'trap'); }
    z = zkKing(); if (!z) return; }
  O.kc -= dt;
  const C = VS.zk.claw, D = (W.D.dmg || 1) * (night ? VS.zk.nightClaw : zkLv() < 1 ? VS.zk.day0Claw : VS.zk.dayClaw) * (O.lat ? VS.zk.day.surf.dmg : 1) /* (round 79) 现身 by day ×0.6 */, dmg = (C.dmg + C.dmgN * zkLv()) * D;
  const can = p.inp.fire && O.kc <= 0 && !O.dg && !(O.kst > W.t) && !(O.kr > W.t) && !(O.stg > W.t) && !O.wu && !O.pj && !O.dv; /* (round 76) not while recovering from a hit, staggered, winding up or in a pounce */
  if (can && (O.kf | 0) !== 0) zkLmb(p, z, O, dmg, night); /* (round 72) the other forms' attacks */
  else if (can && !(p.jz > 0.3)) { if (!zkPounce(p, z, O, night)) zkWindUp(p, z, O, 0); }
  if (O.wu && W.t >= O.wu.t) { const w = O.wu; O.wu = null; objChanged(); if (!O.dg && (O.kf | 0) === w.f && !(O.stg > W.t)) { const f0 = z.face; z.face = w.a; if (w.f === 0) zkClawSwing(p, z, O, C, dmg, night); else zkLmb(p, z, O, dmg, night, true); z.face = f0; } }
  zkPounceTick(p, z, O, dmg, night); zkDiveTick(p, z, O, dmg);
  if (O.mkR && !O.pj && !O.dv && !O.wu && !O.hk && !O.chg) { O.mkR = 0; const t = VS.zk.mark.rest; if (!(O.stg > W.t + t)) O.stg = W.t + t; emit({ k: 'kstg', x: r2(z.x), y: r2(z.y), z: r2(z.z), t }); emit({ k: 'deny', p: p.i, why: '猎印用掉了：停顿 ' + t + ' 秒' }); objChanged(); } /* (round 90) the rest after the 猎印's one attack */
  const live = q => !q.gone && !q.dead && !q.zk, sz = q => q.z != null ? q.z : pZ(q);
  // (round 65) 隐身: a hit shows it (hurtZombie clears z.ck) and ends it; 腐沼 hurts whoever stands in it
  { if (Math.hypot(z.x - (z._sx || 0), z.y - (z._sy || 0)) > 0.08) { z._sx = z.x; z._sy = z.y; O.mvT = W.t; } } /* (round 78) when it last moved */
  if ((O.kf | 0) === 2 && !O.dg && W.t - (O.hitT || -99) > VS.zk.snakeCk.wait && W.t - (O.atkT || -99) > VS.zk.snakeCk.wait && (O.ck > W.t || W.t - (O.mvT || -99) > VS.zk.snakeCk.still)) { if (!(O.ck > W.t)) objChanged(); O.ck = W.t + 0.4; O.ckOn = 1; z.ck = 1; } /* (round 72) 毒蛇: still for 1.5 s (no biting, not hit) → it melts into the ground */
  if (O.ck > W.t) { if (!z.ck && O.ckOn) { O.ck = 0; O.ckOn = 0; objChanged(); emit({ k: 'deny', p: p.i, why: '挨打现形了' }); } else { z.ck = 1; O.ckOn = 1; } } else if (O.ckOn) { O.ckOn = 0; z.ck = 0; objChanged(); }
  if ((O.clT = (O.clT || 0) - dt) <= 0) { const C = VS.zk.clutch; O.clT = C.tick; for (const s2 of W.p) { if (!live(s2)) continue; const c = zkClutch(s2); if (c.n) hurtPlayer(s2, (C.dps + C.dpsN * zkLv()) * C.tick * Math.min(c.n, C.cap) * (W.D.dmg || 1), { dot: 1 }); } } /* (round 90e) the grasp hurts (no dodging it) */
  if ((O.swT = (O.swT || 0) - dt) <= 0) { O.swT = 0.5; const S = VS.zk.sk[1]; for (const s2 of W.p) if (live(s2) && zkSwampAt(s2)) hurtPlayer(s2, (S.dps + S.dpsN * zkLv()) * 0.5 * (W.D.dmg || 1), z); }
  // (round 65) 尸气刃: down a line, stopped by walls
  if (W.zkb && W.zkb.length) { const Bl = VS.zk.blade; for (const b of W.zkb) { const st = Bl.spd * dt; b.d += st; b.x += Math.cos(b.a) * st; b.y += Math.sin(b.a) * st; const cx = Math.floor(b.x), cy = Math.floor(b.y), L = Math.max(0, Math.floor(b.z / FH));
      if (b.d >= b.R || !inMap(cx, cy) || (W.blk[ci(cx, cy, L)] && solidFor(W.blk[ci(cx, cy, L)], 'b'))) { b.dead = 1; continue; }
      for (const s2 of W.p) { if (!live(s2)) continue; if (Math.hypot(s2.x - b.x, s2.y - b.y) < Bl.w + (inMech(s2) ? 0.7 : 0) && Math.abs(sz(s2) + 1 - b.z) < 2) { zkHit(s2, b.dmg, z, Math.cos(b.a) * 4, Math.sin(b.a) * 4, false); b.dead = 1; emit({ k: 'sfx', n: 'flesh', x: s2.x, y: s2.y }); break; } } }
    W.zkb = W.zkb.filter(b => !b.dead); }
  // 尸链: the first survivor along the line, in sight, is dragged to the king
  if (O.hk && W.t >= O.hk.t) { const S = VS.zk.sk[2], a = O.hk.a, ca = Math.cos(a), sa = Math.sin(a); O.hk = null; let best = null, bp = 1e9;
    for (const s2 of W.p) { if (!live(s2)) continue; const dx = s2.x - z.x, dy = s2.y - z.y, pr = dx * ca + dy * sa, pe = Math.abs(-dx * sa + dy * ca); if (pr > 0.5 && pr < S.R && pe < S.w + (inMech(s2) ? 0.7 : 0) && pr < bp && los(z.x, z.y, z.z + 1.4, s2.x, s2.y, sz(s2) + 1, 0.5)) { bp = pr; best = s2; } }
    const ex = best ? best.x : z.x + ca * S.R, ey = best ? best.y : z.y + sa * S.R; emit({ k: 'kchain', x: r2(z.x), y: r2(z.y), z: r2(z.z + 1.4), x2: r2(ex), y2: r2(ey), z2: r2(best ? sz(best) + 1 : z.z + 1.2), h: best ? 1 : 0 });
    if (best) { const dm = (S.dmg + S.dmgN * zkLv()) * (W.D.dmg || 1);
      if (inMech(best)) { zkHit(best, dm, z, -ca * 4, -sa * 4, false); mechCC(best, 'stg', 1.5); mechCC(best, 'slw', 3); }
      else { if (best.ride && groundVeh(best) && !airborne(best) && !(best._offT > W.t - VS.zk.chase.offProt)) { best._offT = W.t; best.ride = false; best.pass = -1; for (const q of W.p) if (q.pass === best.i) q.pass = -1; }
        let tx = z.x + ca * 1.8, ty = z.y + sa * 1.8; if (!standable(Math.floor(tx), Math.floor(ty), z.L, 'p')) { tx = z.x + ca * 1.1; ty = z.y + sa * 1.1; }
        if (standable(Math.floor(tx), Math.floor(ty), z.L, 'p') && inAirZ(best) == null) { best.x = tx; best.y = ty; best.L = z.L; best.z = surfZ(tx, ty, z.L); best.vx = best.vy = 0; best._tpT = W.t + 0.4; emit({ k: 'tp', p: best.i, x: r2(tx), y: r2(ty), l: z.L }); }
        hurtPlayer(best, dm, z); zkChaseHit(best); emit({ k: 'deny', p: best.i, why: '被尸王的尸链勾住拽了过去！' }); }
      emit({ k: 'sfx', n: 'smash', x: best.x, y: best.y }); O.st.hits++; } }
  // 狂奔冲锋: the first survivor it runs into; wooden walls in the way break
  if (O.chg) { if (W.t >= O.chg.t || O.chg.hit) O.chg = null; else {
    const S = VS.zk.sk[3], va = Math.atan2(p.vy || 0, p.vx || 0);
    for (const s2 of W.p) { if (!live(s2)) continue; const dx = s2.x - z.x, dy = s2.y - z.y, d = Math.hypot(dx, dy) || 0.01; if (d < 2 + (inMech(s2) ? 0.8 : 0) && Math.abs(sz(s2) - z.z) < 2) { zkHit(s2, (S.dmg + S.dmgN * zkLv()) * (W.D.dmg || 1), z, dx / d * 12, dy / d * 12, true); mechCC(s2, 'stg', 1.2); O.chg.hit = 1; emit({ k: 'kchg', p: W.kp }); emit({ k: 'slam', x: r2(s2.x), y: r2(s2.y), z: r2(z.z), r: 1.6 }); emit({ k: 'sfx', n: 'smash', x: s2.x, y: s2.y }); O.st.hits++; break; } }
    if ((O.chg.bT -= dt) <= 0) { O.chg.bT = 0.12; const fx = Math.floor(z.x + Math.cos(va) * 1.1), fy = Math.floor(z.y + Math.sin(va) * 1.1); if (inMap(fx, fy)) for (const L of [z.L, z.L + 1]) { if (L >= ML) continue; const i = ci(fx, fy, L); if (W.blk[i] && B[W.blk[i]].brk) { damageCell(i, 260); emit({ k: 'bash', i, z: 'brute' }); } } } } }
  // 追猎尸犬: pounce on whoever they reach, then they're spent
  for (const h of W.zs) { if (!h.hound || h.hp <= 0) continue; if (W.t > h.hound) { h.hound = 0; hurtZombie(h, 1e6, null); continue; }
    for (const s2 of W.p) { if (!live(s2)) continue; const dx = s2.x - h.x, dy = s2.y - h.y, d = Math.hypot(dx, dy) || 0.01; if (d < 1.3 + (inMech(s2) ? 0.8 : 0) && Math.abs(sz(s2) - h.z) < 1.5) { const S = VS.zk.sk[0]; zkHit(s2, (S.dmg + S.dmgN * zkLv()) * (W.D.dmg || 1), z, dx / d * 5, dy / d * 5, true); mechCC(s2, 'stg', 1.0);
      (W.cz = W.cz || []).push({ k: 6, x: s2.x, y: s2.y, z: sz(s2), r: S.r, t: S.slowT }); /* (round 65) a patch of 腐沼 */ emit({ k: 'boom', x: r2(h.x), y: r2(h.y), z: r2(h.z + 0.4), s: 1 }); h.hound = 0; hurtZombie(h, 1e6, null); break; } } }
  // the survivor hears it coming
  for (const s of W.p) { if (s.zk || s.gone || s.dead || O.ck > W.t || O.lat && !(O.suT > W.t)) continue; const d = Math.hypot(s.x - z.x, s.y - z.y); if (d < VS.zk.warnR && !(s._zkWarn > W.t)) { s._zkWarn = W.t + 20; emit({ k: 'deny', p: s.i, why: '尸王就在附近（' + Math.round(d) + ' 格）！' }); emit({ k: 'sfx', n: 'groan', x: z.x, y: z.y }); } }
  zkSeeTick(dt, night, z);
}
// who is on whose map: the king at night, after a roar / leap, or close (never while it is under the ground); the survivor: (round 79) always for the king
function zkSeeTick(dt, night, z) { const O = W.obj;
  vsReveal(dt, (q, pos) => { if (q.zk && O.lat && !(O.suT > W.t)) return false;
    if (q.zk) return !(O.ck > W.t) && (night || O.lkT > W.t || W.p.some(s => !s.zk && !s.gone && !s.dead && Math.hypot(s.x - pos.x, s.y - pos.y) < VS.zk.revealR));
    const loud = W.t - (q._fT || -99) < 4 || W.t - (q._srT || -99) < VS.zk.srchRev || (q.ride /* (round 65) searching makes a noise */ && VEH[q.veh] && VEH[q.veh].noise && Math.hypot(q.vx || 0, q.vy || 0) > 0.5);
    if (!night) return true; /* (round 79) by day the king sees the whole map, you included (round 77 gave it only a rough ping) */ /* (round 77) by day: seen only up close; gunfire / searching / an engine is just a rough ping */
    return loud || Math.hypot(q.x - z.x, q.y - z.y) < VS.zk.revealR;
  }, q => q.zk ? !zkLat() : night); /* (round 87) the king's last-known spot doesn't refresh while it is under the ground */ /* (round 77) by day the survivor's last-known spot doesn't keep updating */
}
// a survivor at zero in versus: a duel kill, or a knock-down point for the king (back at the base in a few seconds)
function vsDown(p, src) {
  if (W.vs === 'zk' && zkDay0()) { const D = VS.zk.day0; p.hp = Math.max(1, Math.round(p.maxHp * D.floor)); p.invT = Math.max(p.invT || 0, D.inv); emit({ k: 'deny', p: p.i, why: '第一个白天尸王击倒不了你——快跑去补血' }); return; } /* (round 77) */
  p.hp = 0; p.ride = false; p.pass = -1; for (const q of W.p) if (q.pass === p.i) q.pass = -1; p.reloadT = 0; p.medT = 0; p.build = false; p.burnT = 0;
  { const g = skyTop(p.x, p.y); if (p.L > g || inAirZ(p) != null) { p.L = g; } p.z = surfZ(p.x, p.y, p.L); p.alt = 0; p.land = false; p.mfly = false; } /* (round 61) shot down in the air: the body lands */
  if (W.vs === 'duel') return duelDie(p, src);
  const O = W.obj; O.downs = (O.downs || 0) + 1; objChanged(); emit({ k: 'sfx', n: 'down', x: p.x, y: p.y });
  p.dead = true; p.down = false; p.downT = VS.zk.back; p.lives = Math.max(1, p.lives || 0);
  if (O.downs >= VS.zk.downs) { endGame('lose', '尸王第 ' + O.downs + ' 次击倒了幸存者'); return; }
  const gone = zkDisperse(p.x, p.y, VS.zk.disperseR); /* (round 89) the king's zombies round the body crumble back into the ground: no camping the way back */
  modeSay(p.name + ' 被击倒了（' + O.downs + '/' + VS.zk.downs + '）—— ' + VS.zk.back + ' 秒后满血回来（离尸王远的地方）' + (gone ? '；身边 ' + gone + ' 只尸王的丧尸散回了地下' : ''), '#ff6b5a', 'all');
}
/* (round 89) a knock-down scatters the king's zombies near the body (not its 尸卫 round the king itself) */
function zkDisperse(x, y, R) { let n = 0; for (const z of W.zs) { if (z.hp <= 0 || !z.kmin || z.guard || z.k === 'zking' || Math.hypot(z.x - x, z.y - y) > R) continue; z.hp = 0; z.noDrop = 1; n++; emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z || 0), big: 0 }); } if (n) W.zs = W.zs.filter(z => z.hp > 0); return n; }
/* (round 89) where a knocked-down survivor comes back: the camp if the king and its zombies are well away from it, else open ground 35–60 from the king */
function zkBackSpot(p) { const z = zkKing(); if (!z) return null; const B = VS.zk.backAt, cx = W.radio.x + 0.5, cy = W.radio.y + 0.5, near = (x, y, r) => W.zs.filter(q => q.hp > 0 && q.kmin && Math.hypot(q.x - x, q.y - y) < r).length;
  if (Math.hypot(z.x - cx, z.y - cy) >= B.camp && near(cx, cy, 10) < 3) return null; /* the camp is fine */
  const from = [[z.x, z.y]]; for (const q of W.zs) if (q.hp > 0 && q.kmin && from.length < 30) from.push([q.x, q.y]);
  return vsSpot(from, B.min, B.max); }
// the king's own numbers on hits it takes (hurtZombie): mechs hurt it less, daylight more
const zkTaken = (z, p) => (p && p.i != null && !p.zk ? VS.zk.svK : 1) /* (round 78) */ * (VS.zk.forms[(W.obj && W.obj.kf) | 0] || VS.zk.forms[0]).taken * (p && p.i != null && inMech(p) ? VS.zk.mechTaken : 1) * (W.phase === 'day' ? VS.zk.dayTaken : 1) * (W.obj && W.obj.shd > W.t ? VS.zk.sk[6].k : 1) /* (round 65) 尸王护盾 */ * (W.obj && W.obj.stg > W.t ? VS.zk.chase.stgTaken : 1); /* (round 76) staggered */

/* ================= 废城决斗 ================= */
// (round 64) you start with a pistol, a knife, a bike and a medkit and search for the rest (3× faster than 尸城求生). Gear has tiers: the better guns,
// the armoured car and the gyrocopter turn up after VS.loot.t2; the sniper rifle, tank, fighter and the 机甲核心 (needed to turn a vehicle into its mech,
// lost when the hull breaks) only come in supply drops, which fall near whoever is behind. Getting ahead on gear slows you down: fewer finds the further
// ahead you are, nothing past a pace that grows with time, and a big leader drops their best piece when knocked down.
const DUEL_IT = [ // t: g gun / a armour piece / v vehicle / c 机甲核心; tier 1 search, 2 search after VS.loot.t2, 3 drops only; gs gear points; w weight
  { t: 'g', v: 1, tier: 1, gs: 1, w: 3 }, { t: 'g', v: 4, tier: 1, gs: 1, w: 3 }, { t: 'g', v: 5, tier: 1, gs: 1, w: 2 },
  { t: 'g', v: 2, tier: 2, gs: 2, w: 3 }, { t: 'g', v: 6, tier: 2, gs: 2, w: 2 }, { t: 'g', v: 3, tier: 3, gs: 3, w: 1 },
  ...ARM.map((a, k) => ({ t: 'a', v: k, tier: 1, gs: 1, w: 1.1 })),
  { t: 'v', v: 2, tier: 1, gs: 1, w: 2 }, { t: 'v', v: 3, tier: 1, gs: 1, w: 1 }, { t: 'v', v: 4, tier: 2, gs: 2, w: 1.5 }, { t: 'v', v: 5, tier: 2, gs: 2, w: 1.2 },
  { t: 'v', v: 6, tier: 3, gs: 3, w: 1 }, { t: 'v', v: 7, tier: 3, gs: 3, w: 1 }, { t: 'c', v: 0, tier: 3, gs: 3, w: 1.6 },
];
const SPQ = { milcrate: 1.6, bpcase: 1.5, toolbox: 1.1, crate: 1, backpack: 1, cabinet: 0.8, car: 0.7, ammobox: 0.5, vending: 0.4, trash: 0.35, rubble: 0.35, barrel: 0.3 }; // how good a container is
const duelCore = p => !!(W.obj && W.obj.mc && W.obj.mc[p.i]);
function duelHas(p, it) { return it.t === 'g' ? !!p.owned[it.v] : it.t === 'a' ? armHas(p, it.v) : it.t === 'v' ? ownsVeh(p, it.v) : duelCore(p); }
const duelItName = it => it.t === 'g' ? WPN[it.v].name : it.t === 'a' ? ARM[it.v].n : it.t === 'v' ? VEH[it.v].name : '机甲核心';
function duelGs(p) { let s = 0; for (const it of DUEL_IT) if (duelHas(p, it)) s += it.gs; for (let k = 0; k < ASETS.length; k++) if (armHas(p, k * 3) && armHas(p, k * 3 + 1) && armHas(p, k * 3 + 2)) s++; return s; }
const duelFoe = p => W.p.find(q => q !== p && !q.gone) || null;
const duelPace = () => VS.loot.pace0 + VS.loot.pace * Math.max(0, (W.t - (W.obj.go || 0)) / 60);
function duelPick(p, tiers) { const L = DUEL_IT.filter(it => tiers.includes(it.tier) && !duelHas(p, it)); if (!L.length) return null; let r = rand() * L.reduce((a, it) => a + it.w, 0); for (const it of L) { r -= it.w; if (r <= 0) return it; } return L[L.length - 1]; }
function duelGive(p, it) {
  if (it.t === 'g') { p.owned[it.v] = 1; p.mag[it.v] = magCap(it.v); p.ammo[it.v] = (p.ammo[it.v] || 0) + WPN[it.v].mag * 2; if (!p.wpn) p.wpn = it.v; }
  else if (it.t === 'a') armGive(p, it.v);
  else if (it.t === 'v') { const g0 = (DUEL_IT.find(q => q.t === 'v' && q.v === p.veh) || { gs: 0 }).gs; p.vehs = (p.vehs || 0) | 1 << it.v; if (VEH[it.v].fly) p.gam = Math.max(p.gam || 0, BAL.gyroStart || 0); if (VEH[it.v].gun === 'cannon') p.shl = Math.max(p.shl || 0, BAL.tankStart || 0); if (!p.ride && it.gs >= g0) p.veh = it.v; }
  else { W.obj.mc = W.obj.mc || []; W.obj.mc[p.i] = 1; objChanged(); }
  return duelItName(it);
}
function duelTake(p, it) { // (a knocked-down leader) lose it
  if (it.t === 'g') { p.owned[it.v] = 0; p.mag[it.v] = 0; p.ammo[it.v] = 0; if (p.wpn === it.v) p.wpn = 0; }
  else if (it.t === 'a') { p.arm &= ~(1 << it.v); const A = ARM[it.v]; if (p.armW && p.armW[A.slot] === A.set) p.armW[A.slot] = -1; }
  else if (it.t === 'v') { p.vehs &= ~(1 << it.v); if (p.veh === it.v) p.veh = [4, 5, 2, 3, 6, 7, 1].find(v => ownsVeh(p, v)) || 0; }
  else if (W.obj.mc) { W.obj.mc[p.i] = 0; objChanged(); }
}
// one search: a piece of gear now and then (rarer the further ahead you are, never past the pace), ammo for your guns, sometimes a medkit or a grenade
function duelSearch(p, key, wx, wy, wz) {
  const L = VS.loot, O = W.obj, fo = duelFoe(p), me = duelGs(p), diff = me - (fo ? duelGs(fo) : me), q = SPQ[key] != null ? SPQ[key] : 0.6, got = [];
  const f = diff > 0 ? Math.max(L.aheadMin, 1 - L.ahead * diff) : Math.min(L.behindMax, 1 - L.behind * diff), tm = W.t - (O.go || 0);
  if (rand() < L.gear * q * f && me < duelPace()) { const it = duelPick(p, diff >= L.capAhead || tm < L.t2 ? [1] : [1, 2]); if (it) got.push(duelGive(p, it)); }
  let am = 0; for (let k = 1; k < NW; k++) if (p.owned[k] && !WPN[k].inf && p.ammo[k] < WPN[k].mag * 6 && rand() < 0.25 + 0.45 * q) { p.ammo[k] += Math.max(1, Math.round(WPN[k].mag * (key === 'ammobox' ? 1.5 : 1))); am++; } if (am) got.push('子弹');
  if (rand() < 0.22 * q + (key === 'cabinet' ? 0.12 : 0) && p.meds < L.medCap) { p.meds++; got.push('医疗包'); }
  if (rand() < 0.16 * q + (key === 'milcrate' ? 0.3 : 0)) { const t = tm >= L.t2 && rand() < 0.4 ? 1 + Math.floor(rand() * 3) : 0; if (t) { p.gn = p.gn || [0, 0, 0]; if (p.gn[t - 1] < L.nadeCap) { p.gn[t - 1]++; got.push(GREN[t].name); } } else if (p.nades < L.nadeCap) { p.nades++; got.push(GREN[0].name); } }
  if ((key === 'barrel' || rand() < 0.1) && (ownsVeh(p, 5) || ownsVeh(p, 7))) { p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; got.push('飞机油'); }
  if (!got.length) got.push('什么也没有');
  emit({ k: 'loot', p: p.i, x: wx, y: wy, z: wz, text: got.join('  ') }); /* only the finder sees it (fxEvent) */
}
MODES.duel = {
  name: '废城决斗', icon: '⚔', map: 'town', vs: 'duel',
  desc: '两个人在大地图上对打：没有丧尸，开局只有手枪、小刀、自行车和一个医疗包，枪、装甲、载具都要自己搜（搜得很快）。好东西要过一阵才搜得到，狙击枪、坦克、战斗机和变机甲用的机甲核心只在空投里。躲进房子、树林、草丛里对手就看不见你（开枪会暴露），地图上也不显示对方。蓝色安全圈 4 分钟后开始缩小。先击倒对方够数（3 / 5 / 10）的人赢；15 分钟到了比分高的赢。装备领先太多会越来越难搜到新东西。',
  init() {
    const goal = VS.goals.includes(+VS_GOAL) ? +VS_GOAL : 5;
    W.obj = { sc: W.p.map(() => 0), goal, dm: W.p.map(() => 0), sk: W.p.map(() => 0), rv: [], lk: [], mc: W.p.map(() => 0), drops: [], dropT: VS.start + VS.dropEvery, go: VS.start, end: VS.start + VS.time, sd: 0 };
    let from = null; const sp = [], c0 = [MW / 2, MH / 2];
    for (const p of W.p) { const s = vsSpot(from, VS.spawnD[0], VS.spawnD[1], from ? null : [c0[0], c0[1], 60]); from = (from || []).concat([[s[0], s[1]]]); sp.push(s); p.x = s[0] + 0.5; p.y = s[1] + 0.5; p.L = s[2]; p.z = surfZ(p.x, p.y, p.L); duelKit(p, true); }
    const cx = sp.reduce((a, s) => a + s[0], 0) / sp.length, cy = sp.reduce((a, s) => a + s[1], 0) / sp.length;
    W.obj.zone = { x: r2(clamp(cx, VS.zone.r0 * 0.5, MW - VS.zone.r0 * 0.5)), y: r2(clamp(cy, VS.zone.r0 * 0.5, MH - VS.zone.r0 * 0.5)), r0: VS.zone.r0, r1: VS.zone.r1, t0: VS.start + VS.zone.wait, T: VS.zone.T };
  },
  tick(dt) {
    const O = W.obj, Z = vsZone(); vsMoveTick();
    if (W.t - (W.svT || 0) > 60) { W.svT = W.t; setTimeout(() => saveGame(true, true), 0); } /* (round 78) no mornings here: autosave every minute */
    if (O.go > 0 && W.t >= O.go && !O.goSaid) { O.goSaid = 1; modeSay('开始！先去搜装备——对手也在找你', '#ffb35a', true); emit({ k: 'sfx', n: 'night' }); }
    if (O.zone && W.t >= O.zone.t0 && !O.zSaid) { O.zSaid = 1; modeSay('安全圈开始缩小了（大地图上的蓝圈）', '#9ad0ff', true); }
    for (const p of W.p) {
      if (p.gone) continue;
      if (p.dead) { p.downT -= dt; if (p.downT <= 0) duelRespawn(p); continue; }
      if (p.burnT > 0) { p.burnT -= dt; p._brA = (p._brA || 0) + dt; const a = W.p[p.burnBy]; if (a && a !== p && (p._brA >= 0.25 || p.burnT <= 0)) { const d = VS.burnDps * p._brA; p._brA = 0; p._hitW = '火'; PVP_HULL = vsHullK(p); try { hurtPlayer(p, d, a); } finally { PVP_HULL = 0; } } } else p._brA = 0; /* (round 61) in 0.25 s chunks: one hurt event each, not 60 a second */
      if (p.dead) continue;
      if (W.t - (p.hitAt || -99) > VS.healAfter && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + VS.heal * dt); /* out of the fight: heal */
      // outside the ring: it hurts (the hull first in a mech)
      if (Math.hypot(p.x - Z.x, p.y - Z.y) > Z.r && W.t >= O.go) { p._zoT = (p._zoT || 0) - dt; if (p._zoT <= 0) { p._zoT = 0.5; PVP_HULL = vsHullK(p); try { hurtPlayer(p, VS.zone.dps * 0.5, null); } finally { PVP_HULL = 0; } if (!(p._zoW > W.t)) { p._zoW = W.t + 3; emit({ k: 'deny', p: p.i, why: '你在安全圈外，正在掉血——回到蓝圈里' }); } } }
    }
    // supply drops inside the ring, near whoever is behind
    if (W.t >= O.go && (O.dropT -= dt) <= 0) { O.dropT = VS.dropEvery; if (O.drops.filter(q => !q.got && !q.die).length < VS.dropMax) { const tr = W.p.filter(q => !q.gone).sort((a, b) => (vsLead(a) - vsLead(b)) || (duelGs(a) - duelGs(b)))[0]; let s = null; if (tr && (vsLead(tr) < 0 || duelGs(tr) < duelGs(duelFoe(tr) || tr))) { s = vsSpot(null, 0, 1e9, [tr.x, tr.y, 18]); if (s && Math.hypot(s[0] - Z.x, s[1] - Z.y) > Z.r * 0.85) s = null; } /* (round 62/64) near whoever is behind on kills or gear */ if (!s) s = vsSpot(null, 0, 1e9, [Z.x, Z.y, Z.r * 0.7]); if (s) { const i = placeObj(s[0], s[1], s[2], 46); emit({ k: 'cell', i, b: 46, s: W.slab[i], d: 0, c: 'spawn' }); O.drops.push({ x: s[0], y: s[1], L: s[2], ci: i, got: 0 }); emit({ k: 'boom', x: s[0] + 0.5, y: s[1] + 0.5, z: s[2] * FH + 0.3, s: 1 }); modeSay('空投补给落下了（大地图上能看到）：医疗包、手雷、弹药，可能有机甲核心、狙击枪、坦克或战斗机', '#9ad0ff'); objChanged(); } } }
    // time's up: the higher score wins; level → the next kill
    if (!O.sd && W.t >= O.end) { const [a, b] = W.p.map(q => O.sc[q.i] || 0); if (a !== b) { const w = W.p.find(q => (O.sc[q.i] || 0) === Math.max(a, b)); endGame('win', '时间到：' + w.name + ' ' + Math.max(a, b) + ' : ' + Math.min(a, b) + ' 领先', w.i); return; } O.sd = 1; objChanged(); modeSay('时间到，平分！决胜局：下一个击倒对方的人赢', '#ff6a5a', true); }
  },
  use(p, i, b) { if (b !== 46) return null; const q = W.obj.drops.find(q => q.ci === i && !q.got); return q ? { k: 'obj', i, t: q.die ? 1 : 2, name: q.die ? '捡起掉落的装备' : '打开空投补给' } : null; },
  done(p, tgt) {
    const O = W.obj, q = O.drops.find(q => q.ci === tgt.i && !q.got); if (!q) return; q.got = 1; setCell(tgt.i, 0, W.slab[tgt.i], null, 'loot'); const got = [];
    if (q.die) { const it = DUEL_IT[q.it]; if (it && !duelHas(p, it)) got.push(duelGive(p, it)); else got.push('（你已经有了）'); }
    else {
      const L = VS.loot, fo = duelFoe(p), diff = duelGs(p) - (fo ? duelGs(fo) : 0), tm = W.t - (O.go || 0);
      const it = diff < L.capAhead ? duelPick(p, tm >= L.t3 ? [3] : []) || duelPick(p, tm >= L.t2 ? [2, 1] : [1]) : null; if (it) got.push(duelGive(p, it));
      p.meds = Math.min((p.meds || 0) + 1, L.medCap); p.nades = Math.min((p.nades || 0) + 1, L.nadeCap); p.gn = (p.gn || [0, 0, 0]).map(n => Math.min(n + 1, L.nadeCap)); WPN.forEach((w, k) => { if (!w.inf && p.owned[k]) p.ammo[k] += w.mag * 2; }); p.bat = BAL.mechBat; p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; p.mh = [];
      got.push('医疗包、手雷、弹药、机甲修好充满、飞机加满油');
    }
    emit({ k: 'loot', p: p.i, x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH + 1.2, text: got.join('  ') }); emit({ k: 'sfx', n: 'craft', x: p.x, y: p.y }); objChanged(); /* (round 64) nobody else is told what's in it */
  },
  hud() {
    const O = W.obj, me = W.p[ME], fo = W.p.find(q => q !== me), a = O.sc[ME] || 0, b = fo ? O.sc[fo.i] || 0 : 0, Z = vsZone(), out = me && Math.hypot(me.x - Z.x, me.y - Z.y) > Z.r, tm = W.t - (O.go || 0);
    const tl = O.sd ? '决胜局：下一杀赢' : '剩 ' + fmtT(Math.max(0, O.end - W.t)), pre = W.t < O.go, cv = me ? vsCover(me) : 0;
    return { t: '你 ' + a + ' : ' + b + ' ' + (fo ? fo.name : '对手') + ' · 先到 ' + O.goal + ' 杀 · ' + tl, s: pre ? Math.ceil(O.go - W.t) + ' 秒后开始' : me && me.dead ? '倒下了，' + Math.max(0, Math.ceil(me.downT)) + ' 秒后在圈里远处复活' : out ? '⚠ 你在安全圈外，正在掉血——离圈 ' + Math.ceil(Math.hypot(me.x - Z.x, me.y - Z.y) - Z.r) + ' 格，跟着蓝色箭头回去' : (cv === 2 ? '🏠 你在屋里：对手在外面看不见你' : cv === 1 ? '🌲 你在树林 / 草丛里：对手 7 格外看不见你' : cv === 4 ? '💨 你在烟里：对手 3 格外看不见你' : cv === 3 ? '🪨 贴着掩体不动：对手 9 格外看不见你' : me && !me.ride && vsNextToCover(me) ? '贴着掩体停 1 秒就能藏住' : '你在明处') + (me && W.t - (me._cvT || -99) < 1.5 ? ' · 🛡 掩体挡了一部分伤害' : '') + vsZoneTxt() + (W.t - (me && me._fT || -99) < VS.see.shot ? '（刚开过枪，暴露了）' : '') + (me && duelCore(me) ? ' · 有机甲核心（上车按 X 变机甲）' : '') + ' · ' + (tm < VS.loot.t2 ? '好枪 ' + fmtT(VS.loot.t2 - tm) + ' 后搜得到' : tm < VS.loot.t3 ? '空投 ' + fmtT(VS.loot.t3 - tm) + ' 后可能有重装备' : b > a ? '落后时伤害更高，补给落在你附近' : '搜东西、找空投、伏击对手'), p: Math.max(a, b) / O.goal, boss: !!out };
  },
  marks() {
    const O = W.obj, me = W.p[ME], Z = vsZone(), dz = me ? Math.hypot(me.x - Z.x, me.y - Z.y) : 0, m = [{ x: Z.x, y: Z.y, n: '安全圈', c: '#4aa8ff', a: 0, ring: Z.r }];
    if (me && !me.dead && dz > Z.r * 0.8 && W.t >= (O.go || 0)) { const e = Math.max(0, Z.r - 2) / (dz || 1); m.push({ x: Z.x + (me.x - Z.x) * e, y: Z.y + (me.y - Z.y) * e, n: dz > Z.r ? '回安全圈' : '圈边', c: '#4aa8ff', a: 1 }); } /* (round 71) the arrow points at the nearest bit of the ring, not its far-off middle */
    if (O.zone && W.t >= O.zone.t0) m.push({ x: O.zone.x, y: O.zone.y, n: '最终圈', c: '#ffffff', a: 0, ring: O.zone.r1 }); /* (round 71) where it ends up */
    for (const q of O.drops || []) if (!q.got && !q.die) m.push({ x: q.x + 0.5, y: q.y + 0.5, n: '空投', c: '#9ad0ff', a: 1 }); /* (round 64) never the other player */
    return m;
  },
};
const vsLead = p => { const O = W.obj; if (!O || !O.sc) return 0; const me = O.sc[p.i] || 0, other = Math.max(...W.p.filter(q => q !== p && !q.gone).map(q => O.sc[q.i] || 0), 0); return me - other; }; /* (round 62) + ahead, − behind */
function vsZone() { const Zn = W.obj && W.obj.zone; if (!Zn) return { x: MW / 2, y: MH / 2, r: 1e9 }; const f = clamp((W.t - Zn.t0) / Zn.T, 0, 1); return { x: Zn.x, y: Zn.y, r: Zn.r0 + (Zn.r1 - Zn.r0) * f }; }
// full: the starting kit (a pistol, a knife, a bike, a medkit, a grenade); a respawn keeps what you own, magazines full and two spare
function duelKit(p, full) {
  if (full) { p.owned = WPN.map((w, k) => k === 0 ? 1 : 0); p.mag = WPN.map((w, k) => k === 0 ? magCap(0) : 0); p.ammo = WPN.map(() => 0); p.wpn = 0; p.nades = 1; p.gn = [0, 0, 0]; p.meds = 1; p.arm = 0; p.armW = [-1, -1, -1]; p.armV = 3; p.vehs = 1 << 1; p.veh = 1; p.gam = 0; p.shl = 0; }
  else { p.mag = WPN.map((w, k) => p.owned[k] ? magCap(k) : 0); p.ammo = WPN.map((w, k) => w.inf || !p.owned[k] ? 0 : Math.max(p.ammo[k] || 0, w.mag * 2)); p.meds = Math.max(p.meds || 0, 1); if (!p.owned[p.wpn]) p.wpn = 0; }
  p.shield = 1; if (ownsVeh(p, 5)) p.gam = Math.max(p.gam || 0, BAL.gyroStart || 0); if (ownsVeh(p, 6)) p.shl = Math.max(p.shl || 0, BAL.tankStart || 0);
  p.maxHp = pMaxHpOf(p); p.hp = p.maxHp; p.mh = []; p.bat = BAL.mechBat; p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; p.lives = 0;
}
const STREAK = ['', '', '二连杀', '三连杀', '四连杀', '五连杀'];
function duelDie(p, src) {
  const O = W.obj, k = src && src.i != null && src !== p ? src : W.p.find(q => q !== p && !q.gone), wn = p._hitW || '';
  // (round 64) far ahead on gear: the best piece falls out where you went down (anyone can pick it up)
  if (k && duelGs(p) - duelGs(k) >= VS.loot.dropBest) { const own = DUEL_IT.map((it, n) => [it, n]).filter(([it]) => duelHas(p, it)).sort((a, b) => b[0].gs - a[0].gs || rand() - 0.5); const best = own[0];
    if (best) { duelTake(p, best[0]); const x0 = Math.floor(p.x), y0 = Math.floor(p.y); let c = null; for (let r = 0; r <= 3 && !c; r++) for (let dy = -r; dy <= r && !c; dy++) for (let dx = -r; dx <= r && !c; dx++) { const x = x0 + dx, y = y0 + dy; for (const L of [p.L, gAt(x, y)]) if (!c && standable(x, y, L, 'p') && !W.blk[ci(x, y, L)]) c = [x, y, L]; }
      if (c) { const i = placeObj(c[0], c[1], c[2], 46); emit({ k: 'cell', i, b: 46, s: W.slab[i], d: 0, c: 'spawn' }); O.drops.push({ x: c[0], y: c[1], L: c[2], ci: i, got: 0, die: 1, it: best[1] }); }
      emit({ k: 'deny', p: p.i, why: '你装备领先太多：倒下时「' + duelItName(best[0]) + '」掉在了原地' }); } }
  p.dead = true; p.down = false; p.downT = VS.respawn; p.mform = 0; p.mtr = 0; p.mfly = false; p.evoOn = false; p.jmp = null; p.dash = null;
  emit({ k: 'sfx', n: 'down', x: p.x, y: p.y });
  O.sk[p.i] = 0;
  const rev = k && O.rk && O.rk[k.i] === p.i; if (k) { O.rk = O.rk || []; O.rk[p.i] = k.i; O.rk[k.i] = -1; } /* (round 89) 复仇: knocking down the one who last knocked you down */
  if (k) { O.sc[k.i] = (O.sc[k.i] || 0) + 1; k.kills++; O.sk[k.i] = (O.sk[k.i] || 0) + 1; }
  objChanged();
  if (k && (O.sc[k.i] >= O.goal || O.sd)) { endGame('win', k.name + (O.sd ? ' 在决胜局拿下了最后一杀' : ' 先拿到 ' + O.goal + ' 杀'), k.i); return; }
  modeSay((k ? k.name + (wn ? ' 用' + wn : '') + ' 击倒了 ' + p.name : p.name + ' 倒下了') + '（' + W.p.map(q => O.sc[q.i] || 0).join(' : ') + '）' + (rev ? ' · 复仇！' : '') + (k && !k.dead ? ' · 剩 ' + Math.ceil(k.hp) + ' 血' : '') + (k && O.sk[k.i] >= 2 ? ' · ' + (STREAK[O.sk[k.i]] || O.sk[k.i] + ' 连杀') + '！' : ''), '#ffb35a', true);
}
function duelRespawn(p) {
  const Z = vsZone(), foes = W.p.filter(q => q !== p && !q.gone && !q.dead).map(q => [q.x, q.y]), s = vsSpot(foes.length ? foes : null, Math.min(VS.respawnD[0], Z.r), VS.respawnD[1], [Z.x, Z.y, Math.max(6, Z.r * 0.9)]);
  p.dead = false; p.down = false; p.downT = 0; p.invT = VS.inv; p.x = s[0] + 0.5; p.y = s[1] + 0.5; p.L = s[2]; p.z = surfZ(p.x, p.y, p.L); p.vx = p.vy = 0; p.kbx = p.kby = 0; p.ride = false; p.pass = -1; p.burnT = 0; p.hitAt = W.t;
  duelKit(p, false); p._tpT = W.t + 0.8; if (vsLead(p) <= -VS.bounty) { p.invT = VS.invBehind; p.meds = Math.min((p.meds || 0) + 1, VS.loot.medCap); } /* (round 62) far behind: longer cover, a medkit */
  emit({ k: 'tp', p: p.i, x: p.x, y: p.y, l: p.L }); emit({ k: 'sfx', n: 'ready', x: p.x, y: p.y });
}
/* ---------- (round 64) hiding: under a roof, or on foot in woods / tall grass. A hidden player isn't drawn, can't be locked on to and is never on the map ---------- */
// 0 in the open, 1 woods / tall grass, 2 indoors (a mech or a vehicle never hides; a rider can't hide in the woods)
function vsCover(q) {
  if (!q || q.dead || inMech(q)) return 0; const x = Math.floor(q.x), y = Math.floor(q.y);
  if (!q.ride && inAirZ(q) == null && (houseInterior(x, y) || skyTop(q.x, q.y) > q.L)) return 2;
  const t = ttAt(x, y); if (!q.ride && (t === TT.forest || t === TT.meadow) && !armFullS(q, AS_MU)) return 1; /* (round 65) 千臂's guns stick out of the bushes */
  if (W.cz && W.cz.length && cloudAt(q.x, q.y, (q.z || 0) + 0.8) & 2) return 4; /* (round 71) in smoke */
  if (!q.ride && inAirZ(q) == null && W.t - (q._mvT || -99) >= VS.see.still && vsNextToCover(q)) return 3; /* (round 71) keeping still against cover: rocks, walls, cars, fences, trees — every map has some */
  return 0;
}
// (round 71) something to crouch against in the eight cells round you (a wall, a rock, a car, a fence, crates, a tree or a bush)
function vsNextToCover(q) { const x0 = Math.floor(q.x), y0 = Math.floor(q.y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy || !inMap(x0 + dx, y0 + dy)) continue; const b = W.blk[ci(x0 + dx, y0 + dy, q.L)]; if (b && (B[b].P || B[b].trunk || b === 41)) return true; } return false; }
const vsZ = q => inAirZ(q) != null ? inAirZ(q) : q.z != null ? q.z : pZ(q);
const vsLowB = b => !!b && !!B[b].P && (!B[b].B || !!B[b].low); /* a body can't walk through it but a bullet can go over / through: half cover */
// (round 71) hit from (fx, fy): is there low cover between you and them, right in front of you?
function vsLowCover(q, fx, fy) { if (!q || q.ride || inMech(q) || inAirZ(q) != null) return false; const dx = fx - q.x, dy = fy - q.y, d = Math.hypot(dx, dy); if (d < 2) return false;
  for (const s of [0.6, 1.1, 1.6]) { const x = Math.floor(q.x + dx / d * s), y = Math.floor(q.y + dy / d * s); if (inMap(x, y) && vsLowB(W.blk[ci(x, y, q.L)])) return true; } return false; }
const vsHigh = (a, b) => !!a && !!b && vsZ(a) - vsZ(b) >= VS.terr.highZ && inAirZ(a) == null; /* a on a floor or more above b (not flying) */
// (round 71) every frame on every screen: when each player last moved (keeping still is part of hiding)
function vsMoveTick() { for (const p of W.p) if (Math.hypot(p.vx || 0, p.vy || 0) > 0.6 || p.dead || p.ride) p._mvT = W.t; }
function vsHidden(q, v) {
  if (!W || W.vs !== 'duel' || !q || !v || q === v || q.dead) return false;
  const c = vsCover(q); if (!c || (W.t - (q._fT || -99) < VS.see.shot && !armFullS(q, AS_FL))) return false; /* (round 65) 疾光 fires from cover unseen */
  const d = Math.hypot(q.x - v.x, q.y - v.y); if (armFullS(v, AS_SP) && d < VS.spiderSense) return false; /* (round 65) 蜘蛛 feels them */
  if (c === 2) { const k = HOUSE_ID[Math.floor(q.y) * MW + Math.floor(q.x)]; if (d < VS.see.close || (k >= 0 && k === HOUSE_ID[Math.floor(v.y) * MW + Math.floor(v.x)] && vsCover(v) === 2)) return false; return true; }
  if (c === 4) return d >= VS.see.smoke; /* (round 71) smoke hides you even while you shoot (that's checked above, so: shot → seen) */
  return d >= (c === 3 ? VS.see.lurk : VS.see.bush) + (vsHigh(v, q) ? VS.see.high : 0); /* (round 71) from a roof / upper floor you see further into the bushes and behind cover */
}
const vsSeeP = q => !W || W.vs !== 'duel' || !q || q.i === ME || !vsHidden(q, W.p[ME]);

/* ---------- stand-ins: a player as a zombie-shaped target for the other player's weapons ---------- */
const PVPX = []; let PVP_CTX = -1, PVP_HULL = 0;
function pvpProxy(q) {
  const P = PVPX[q.i] || (PVPX[q.i] = { id: -10 - q.i, k: 'walker', pv: q.i, seed: 0, anim: 0, cd: 0, atk: 0, hitT: 0 });
  const m = inMech(q), s = m ? ((MECH_DIM[(MECHS[q.veh] || {}).style] || { s: 1 }).s || 1) : 1, az = inAirZ(q);
  P.x = q.rx != null && q.i === ME ? q.rx : q.x; P.y = q.ry != null && q.i === ME ? q.ry : q.y; P.L = q.L; P.z = (az != null ? az : (q.z != null ? q.z : pZ(q))) + (q.jz || 0);
  P.r = m ? 0.75 * s : q.ride ? 0.6 : 0.34; P.h = m ? 3.2 * s : q.ride ? 1.4 : 1.6; P.hp = q.dead || q.gone ? 0 : Math.max(1, q.hp); P.max = q.maxHp || 100; P.face = q.aim || 0;
  P.stun = 0; P.kbx = P.kby = 0; P.burn = 0; P.psn = 0; P.hidden = 0; P.sleep = 0; P.mlat = null; P.air = null;
  return P;
}
const pvpFoes = o => W.p.filter(q => q.i !== o && !q.gone && !q.dead && vsFoe(q, W.p[o] || q)).map(pvpProxy);
function pvpAfter(px, o) { const q = W.p[px.pv]; if (!q) return; if (px.burn > 0) { q.burnT = Math.max(q.burnT || 0, Math.min(VS.burnMax, px.burn)); q.burnBy = o; } }
// run fn with the enemies of player o standing in W.zs (o = -2: everyone, for blasts that don't pick a target; a hit on yourself is ignored)
function pvpWrap(o, fn) {
  if (!W || W.vs !== 'duel' || PVP_CTX !== -1 || o == null || o === -1) return fn();
  const px = o === -2 ? W.p.filter(q => !q.gone && !q.dead).map(pvpProxy) : pvpFoes(o); if (!px.length) return fn();
  PVP_CTX = o; W.zs = W.zs.concat(px);
  try { return fn(); } finally { W.zs = W.zs.filter(z => z.pv == null); PVP_CTX = -1; for (const x of px) pvpAfter(x, x.burnBy != null ? x.burnBy : o); }
}
// hurtZombie on a stand-in: the hit goes to its player, scaled by the weapon (a mech's hull takes it ×VS.mechHit), capped on foot, more when you're behind
function pvpHurt(z, dmg, src, kx, ky) {
  const q = W.p[z.pv], O = W.obj; if (!q || q.gone || q.dead || !(dmg > 0) || !src || src.i == null || src === q || !vsFoe(src, q)) return;
  if (W.t < (O.go || 0)) return; /* the countdown */
  let m = PVP_KNIFE ? VS.knife : PVP_DRONE ? VS.drone : PVP_WPN >= 0 && VS.pvpW[PVP_WPN] != null ? VS.pvpW[PVP_WPN] : inMech(src) ? VS.mechGun : src.ride && VS.vehGun[src.veh] ? VS.vehGun[src.veh] : VS.pvp; if (PVP_AUX) m *= VS.aux; if (src.evoOn) m *= VS.evoK; /* (round 64) 千臂's extra guns 0.2 → 0.15 (their launcher shells count now); a beast's blows ×0.6 */
  const a = O.sc ? O.sc[src.i] || 0 : 0, b = O.sc ? O.sc[q.i] || 0 : 0; if (a < b) m *= 1 + Math.min(VS.trailMax, b - a) * VS.trail;
  dmg *= m; /* (round 64) no cap / damage budget any more: health and damage reduction (vsArmK, VS.vehArm, vsHullK) carry it */
  if (!PVP_KNIFE) { if (vsHigh(src, q)) dmg *= VS.terr.high; if (vsLowCover(q, src.x, src.y)) { dmg *= VS.terr.cover; q._cvT = W.t; } } /* (round 71) terrain: high ground, half cover */
  if (kx || ky) knock(q, kx * 0.35, ky * 0.35);
  q._hitBy = src.i; q._hitW = PVP_KNIFE ? '刀' : PVP_WPN >= 0 ? WPN[PVP_WPN].name : inMech(src) ? mechOf(src).name : src.ride && VEH[src.veh] ? VEH[src.veh].name : '爆炸';
  const hp0 = q.hp, mh0 = inMech(q) ? mhpOf(q) : 0;
  PVP_HULL = vsHullK(q);
  try { hurtPlayer(q, dmg, src); } finally { PVP_HULL = 0; }
  const did = Math.max(0, hp0 - Math.max(0, q.hp)) + Math.max(0, mh0 - (inMech(q) ? mhpOf(q) : mh0));
  if (did > 0) {
    if (O.dm) O.dm[src.i] = (O.dm[src.i] || 0) + did;
    q._phA = (q._phA || 0) + did; if (W.t - (q._phT || -9) >= 0.12 || q.dead) { emit({ k: 'pvphit', o: src.i, p: q.i, d: Math.max(1, Math.round(q._phA)), x: r2(q.x), y: r2(q.y), z: r2((q.z || 0) + (inMech(q) ? 3.4 : 1.8)), m: inMech(q) ? 1 : 0 }); q._phA = 0; q._phT = W.t; } /* (round 61) at most ~8 a second: a flamer / rifle stream adds up */
    if (inMech(src) && !src.evoOn && EVO[src.veh] && a <= b) { /* (round 62) not while you're ahead */ const was = src.evo || 0; src.evo = Math.min(BAL.evoCap, was + did / VS.evoPer); if (was < 100 && src.evo >= 100) emit({ k: 'evoready', p: src.i, n: EVO[src.veh].name, m: inMech(src) ? 1 : 0 }); } /* 进化 from fighting */
  }
}
// a launcher shell flying into an enemy player bursts on them
function pvpTouch(o, x, y, z) { if (W.vs !== 'duel') return false; for (const q of W.p) { if (q.i === o || q.gone || q.dead) continue; const P = pvpProxy(q); if (Math.hypot(P.x - x, P.y - y) < P.r + 0.2 && z > P.z - 0.1 && z < P.z + P.h + 0.15) return true; } return false; }

/* ---------- this screen: what aiming can lock on to ---------- */
let AIMZ = null;
function vsAimTick(dt) {
  if (!W || !W.vs) { AIMZ = null; return; }
  if (W.vs === 'duel') vsMoveTick();
  zkLocal(dt || 1 / 60); zkDayFx(dt || 1 / 60);
  const me = W.p[ME];
  if (W.vs === 'zk' && !zkMe()) { AIMZ = null; return; }
  const foes = W.p.filter(q => q !== me && !q.gone && !q.dead && (W.vs === 'duel' || !q.zk) && !vsHidden(q, me)).map(pvpProxy); /* (round 64) not while they're hidden */
  AIMZ = W.vs === 'zk' ? foes : W.zs.concat(foes);
}
const aimZs = () => AIMZ || W.zs;
const tgtZs = () => PVP_CTX !== -1 || !W.vs ? W.zs : aimZs(); // inside the host's sim the stand-ins are already in W.zs
// the HUD bits only versus has
// (round 71) the safe ring's state for the HUD line
function vsZoneTxt() { const Zn = W.obj && W.obj.zone; if (!Zn || W.t < (W.obj.go || 0)) return ''; const t1 = Zn.t0 + Zn.T; return W.t < Zn.t0 ? ' · 🔵 安全圈 ' + fmtT(Zn.t0 - W.t) + ' 后开始缩' : W.t < t1 ? ' · 🔵 安全圈在缩，' + fmtT(t1 - W.t) + ' 后缩到最小（大地图白圈）' : ' · 🔵 安全圈已经最小'; }
// (round 71) what you hear of the other player when you can't see them: a shot (50), an engine (32), running footsteps (13) — an arrow round you, roughly that way
function vsCueHtml(me) {
  const q = duelFoe(me); if (!q || q.dead || !me || me.dead) return ''; const d = Math.hypot(q.x - me.x, q.y - me.y), sp = Math.hypot(q.vx || 0, q.vy || 0), S = VS.see; let ic = '';
  if (W.t - (q._fT || -99) < 1.2 && d < S.gun) ic = '💥 枪声'; else if (vsSeeP(q)) return ''; else if (q.ride && sp > 0.5 && d < S.eng) ic = inMech(q) ? '🤖 机甲' : '🚗 引擎'; else if (!q.ride && sp > S.stepV && d < S.step) ic = '👣 脚步';
  if (!ic) return '';
  const k = Math.floor(W.t * 0.7), j = (((k * 9301 + 49297) % 233280) / 233280 - 0.5) * (0.35 + d / 120), a = Math.atan2(q.y - me.y, q.x - me.x) + j, mz = (me.z || 0) + 1;
  const [mx, my] = w2s(me.x, me.y, mz), [tx, ty] = w2s(me.x + Math.cos(a) * 6, me.y + Math.sin(a) * 6, mz), an = Math.atan2(ty - my, tx - mx), R = 120, f = d < 15 ? '#ff6a4a' : d < 30 ? '#ffa45a' : '#ffd08a';
  return `<div class="oa snd" style="left:${(mx + Math.cos(an) * R) | 0}px;top:${(my + Math.sin(an) * R) | 0}px;color:${f}"><i style="transform:rotate(${an}rad)">➤</i>${ic}</div>`;
}
function vsHud(me) {
  const zk = zkMe(), duel = !!(W && W.vs === 'duel'), B2 = document.body;
  if (B2.classList.contains('zkme') !== zk) B2.classList.toggle('zkme', zk);
  if (B2.classList.contains('vsduel') !== duel) B2.classList.toggle('vsduel', duel);
  { const g = $('gcard'); if (g && UI.gcK !== zk) { UI.gcK = zk; if (UI.gc0 == null) UI.gc0 = g.innerHTML; /* (round 89) the 尸王's own touch guide (it was the survivor's: shop, grenades, weapons) */
    g.innerHTML = zk ? '<b>左半屏</b>拖动 = 走（白天在地下飘，夜里是本体）<br><b>白天</b>召唤 = 在点的地方钻出一队强化丧尸（离幸存者至少 10 格）· 陷阱 = 先点地图上的箱子 / 柜子 / 车再按 · 附身 = 先点一只强化丧尸再按 · 现身 = 出来打 20 秒<br><b>夜里</b>右边五个键换形态（尸王 / 恶狼 / 毒蛇 / 毒蛙 / 尸蝠）· 大键 = 这个形态的攻击 · 右上键 = 它的夜间小队<br><b>猎印</b>小队咬中的人冒紫烟 3 秒：这时扑击够得更远、直接扑到他身上<br><small>点任意处关闭 · 随时点「?」再看</small>' : UI.gc0; } }
  { const Z = duel && me && !me.dead && W.t >= (W.obj.go || 0) ? vsZone() : null, out = !!Z && Math.hypot(me.x - Z.x, me.y - Z.y) > Z.r; if (B2.classList.contains('outzone') !== out) B2.classList.toggle('outzone', out); } /* (round 71) blue edges outside the ring */
  { const li = $('iLife'), v = W && W.vs ? 'none' : ''; if (li && li.parentElement.style.display !== v) li.parentElement.style.display = v; } /* lives don't count in versus */
  // a big line in the middle while you wait to come back
  if (W && W.vs && !W.over) { const k = zk ? zkKing() : null, wait = zk ? (!k ? Math.ceil(W.obj.kd || 0) : 0) : me && me.dead ? Math.ceil(me.downT || 0) : 0;
    if (wait > 0 && UI.vsWait !== wait) { UI.vsWait = wait; banner(zk ? '尸王倒下了' : '被击倒了', wait + ' 秒后' + (zk ? '在远处复活' : '在圈里复活，枪和弹药补满'), '#ff6b5a'); } else if (!wait) UI.vsWait = 0; }
  const bar = $('zkBar'); if (!bar) return; bar.classList.toggle('hidden', !zk); if (!zk) return;
  const O = W.obj || {}, alive = !!zkKing();
  { const day = alive && zkLat(), D = VS.zk.day; bar.classList.toggle('zkday', day); /* (round 79) under the ground: 召唤 / 陷阱 / 附身 / 现身 */
    if (day) { const L = [['召唤', '左键', zkDayN('sum') - (O.dS || 0) + '/' + zkDayN('sum'), O.pos || (O.dS || 0) >= zkDayN('sum')], [O.pos ? ZK_PSK[O.posSk | 0] : '陷阱', '右键', O.pos ? (O.posSkT > W.t ? (O.posSkT - W.t).toFixed(1) + 's' : '就绪') : (O.trC | 0) + '/' + VS.zk.day.trap.max + ((O.trC | 0) < VS.zk.day.trap.max ? ' · ' + Math.ceil(Math.max(0, (O.trR || 0) - W.t)) + 's' : '') + ' · ' + ((O.traps || []).length) + ' 个在埋', O.pos ? O.posSkT > W.t : (O.trC | 0) <= 0],
        [O.pos ? '离开' : '附身', 'F', O.pos ? '' : O.posCd > W.t ? (O.posCd - W.t).toFixed(0) + 's' : zkDay0() ? '明天' : '就绪', !O.pos && (O.posCd > W.t || zkDay0())], ['现身', '空格', (zkDayN('surf') - (O.dSu || 0)) + '/' + zkDayN('surf'), !!O.pos || (O.dSu || 0) >= zkDayN('surf')]];
      for (let n = 0; n < 5; n++) { const b = $('zf' + n); if (!b) continue; const q = L[n]; b.style.display = q ? '' : 'none'; if (!q) continue; const lb = q[0] + q[1]; if (b.dataset.lb !== lb) { b.dataset.lb = lb; b.firstElementChild.innerHTML = '<span class="kbd">' + q[1] + '</span>' + q[0]; b.title = ''; } b.classList.remove('on'); b.classList.toggle('dim', !!q[3]); if (b.lastElementChild.textContent !== q[2]) b.lastElementChild.textContent = q[2]; }
      { const b = $('zkR'); if (b) b.style.display = 'none'; } { const sp = document.querySelector('#tFire span'); if (sp && sp.dataset.lmb !== (O.pos ? '攻击' : '召唤')) sp.dataset.lmb = O.pos ? '攻击' : '召唤'; } return; }
    for (let n = 0; n < 5; n++) { const b = $('zf' + n); if (b && b.style.display === 'none') b.style.display = ''; } { const b = $('zkR'); if (b && b.style.display === 'none') b.style.display = ''; } }
  /* (round 72) five form buttons, then this form's skill */
  const cf = zkFormOf(W.p[ME]), fcd = Math.max(0, (O.kfT || 0) - W.t);
  VS.zk.forms.forEach((F, n) => { const b = $('zf' + n); if (!b) return; const lb = F.ic + F.n + (INP.touch ? '' : n + 1); if (b.dataset.lb !== lb) { b.dataset.lb = lb; b.firstElementChild.innerHTML = '<span class="kbd">' + (n + 1) + '</span>' + F.ic + F.n; b.title = F.tip; }
    b.classList.toggle('on', n === cf); b.classList.toggle('dim', !alive || (n !== cf && fcd > 0)); const t = n === cf ? '当前' : F.lmb + '/' + zkRmbName(n); if (b.lastElementChild.textContent !== t) b.lastElementChild.textContent = t; });
  { const b = $('zkR'), sk = zkRmbSk(cf), nm = zkRmbName(cf), S = VS.zk.sk[sk], cd = Math.max(0, (O.ce && O.ce[sk] || 0) - W.t); if (b) { const lb = nm + (INP.touch ? '' : '右键'); if (b.dataset.lb !== lb) { b.dataset.lb = lb; b.firstElementChild.innerHTML = '<span class="kbd">右键</span>' + nm; b.title = S.tip; } /* (round 88) at night: the squad */
    b.classList.toggle('dim', !alive || cd > 0); const t = cd > 0 ? cd.toFixed(1) + 's' : '就绪'; if (b.lastElementChild.textContent !== t) b.lastElementChild.textContent = t; b.style.setProperty('--cd', cd > 0 ? (cd / (S.cd * (W.phase === 'night' ? VS.zk.nightCd : 1)) * 100).toFixed(0) + '%' : '0%'); } }
  { const sp = document.querySelector('#tFire span'); if (sp && sp.dataset.lmb !== VS.zk.forms[cf].lmb) sp.dataset.lmb = VS.zk.forms[cf].lmb; } /* the touch attack button says what it does */
}
function vsTips() {
  if (W.vs === 'duel') return INP.touch ? ['开局只有手枪、小刀和自行车：先去搜（箱子、柜子、车，搜一下只要半秒）', '躲进房子、树林、草丛对手就看不见你；开枪会暴露 1.5 秒', '没有自动锁定：拖右边瞄准，靠近才锁得上，而且打得散', '空投里有机甲核心（变机甲用）、狙击枪、坦克和战斗机'] : ['开局只有手枪、小刀和自行车：先去搜（F，搜一下只要半秒）', '躲进房子、树林、草丛对手就看不见你；开枪会暴露 1.5 秒；地图上永远不显示对手', '好枪 2 分半后才搜得到；空投里有机甲核心（X 变机甲要它）、狙击枪、坦克和战斗机', '装备领先太多：越来越难搜到新东西，倒下时最好的那件会掉在原地'];
  if (zkMe()) return INP.touch ? ['你是尸王：右边五个键换形态（尸王 / 恶狼 / 毒蛇 / 毒蛙 / 尸蝠），攻击键是这个形态的普攻，技能键是它的技能', '恶狼最快、会冲锋；毒蛇不动就隐身、会钻地；毒蛙舌头勾人、吐腐沼；尸蝠会飞、召唤尸群', '尸王形态最耐打：大范围重爪 + 尸气刃，咆哮给自己护盾、让附近丧尸狂化', '白天你在地下：左键（攻击键）远程召唤、右键在箱子里下陷阱、附身一只强化丧尸、每天 2 次现身；夜里你大幅加强（更快、更狠、冷却 ×0.6），去进攻', '夜里右键是这个形态的尸群小队：尸王·尸卫扑抱、恶狼·狼群包抄、毒蛇·蛇窟、毒蛙·尸潭、尸蝠·召唤；小队还活着时扑击就够得更远；小队咬中的人身上冒紫烟（猎印 4 秒），这时你跑得更快、扑击够得最远、直接扑到他身上，毒舌自动瞄准——但只有一次出手，出手完停顿 0.6 秒；恶狼夜里左键先扑咬（8 格）'] : ['你是尸王：1–5（或 Q / E）换形态：尸王 · 恶狼 · 毒蛇 · 毒蛙 · 尸蝠；左键这个形态的普攻，右键（或空格）它的技能', '恶狼最快：撕咬 + 冲锋；毒蛇 3 秒不出手、停下 1.5 秒就隐身：毒牙 + 尸遁；毒蛙：毒舌勾人 + 腐沼，一跳两层', '尸蝠在天上飞、翻墙过楼：俯冲 + 召唤尸潮；尸王最耐打：重爪横扫 + 咆哮（护盾 + 狂化）', '白天你在地下，看得见整张地图：左键远程召唤 · 右键在他要搜的东西里下陷阱 · F 附身强化丧尸 · 空格现身 20 秒；夜里出来，召唤强化 Ⅱ 尸群攻进据点', '夜里右键是这个形态的尸群小队：尸王·尸卫扑抱、恶狼·狼群包抄、毒蛇·蛇窟、毒蛙·尸潭、尸蝠·召唤；小队还活着时扑击就够得更远；小队咬中的人身上冒紫烟（猎印 4 秒），这时你跑得更快、扑击够得最远、直接扑到他身上，毒舌自动瞄准——但只有一次出手，出手完停顿 0.6 秒；恶狼夜里左键先扑咬（8 格）'];
  return ['尸王是戴金冠的紫色巨尸：白天弱、夜里强，会跳过墙、从地下钻出来', '撑过 ' + VS.zk.nights + ' 夜就赢；被击倒 ' + VS.zk.downs + ' 次就输', '给据点加屋顶，尸王跳不进来；地雷和陷阱对它也有用', '打倒尸王能拖住它，还给零件、钢材、医疗包和一张蓝图', '夜里尸王会派小队：游荡者扑抱、尸犬包抄、钻地的爬行尸、腐沼里爬出的尸群；被它们咬中身上会冒紫烟 3 秒，这时尸王能从更远扑到你身上——赶紧拉开距离'];
}
