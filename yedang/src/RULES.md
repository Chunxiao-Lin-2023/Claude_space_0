# 魔城夜当 · rules for whoever edits this game next

Portrait-first (iPhone) idle / raising / life / battle game. Merges the 魔王城总管 and 妖市当铺 concepts.

## Build
- Edit `src/*.js`, `src/template.html`; never edit `../index.html` directly.
- `python3 src/build.py` → `src/out/test.html` (with `window.__dbg.api`) and `src/out/artifact.html` (art inlined).
- `python3 src/build.py --deploy` → `../index.html` + `../art/*.webp` (the page loads `art/<name>.webp` from its own folder).
- build.py checks: duplicate top-level functions, missing pawn-chain / story-end scenes, hero/customer art, unknown scene speakers, `node --check`.
- Patches: assert-count replacements only; inline comments `/* */` only.
- localStorage prefix `yedang.` (slots `save1..3`, `set`, `slot`).

## Art
- `src/art/*.webp` + `manifest.json` come from `src/tools/make_art.py`.
- 3D portraits: `tools/render.html` + `tools/shoot2.js` + `tools/heroines.json` (three@0.160, @pixiv/three-vrm@2.1, Playwright, swiftshader). **Reload the model before every pose** (spring bones accumulate otherwise and skirts/hair fly). Recolor = canvas filter on HAIR/CLOTH textures only (曜璃 = Vita, 勇者 = HairSample_Male).
- Sources (not in repo): VRoid sample models (github madjin/vrm-samples; beta samples CC0, AvatarSample_A/B/C VRoid preset terms), OpenGameArt CC0: wlily's characters (VRM), 式神 COLLECTION (karindou, CC0; VANASYA and YUÈJI not used), character_5 VN sprites, dastashiart halloween pack, AllAnime samples, Lorestrome portraits, cyber faces, succubus.
- Not used on purpose: school-uniform samples (Sendagaya) as recruitable heroines; revealing models; the rude-gesture halloween sprite.
- Monsters and servants are procedural (`15_art.js`, 16 species × 3 evolutions).

## Design rules kept
- Offline income uses real time (user approved), capped at 8 h + 1 h per 寝殿 level.
- One view at a time; dialogue overlay with expression portraits, choices are stored and read back (rosWindow, xtKeep, calledFule, ykNice, lzLoan, zyBought…).
- Story never dead-ends: dungeon persuasion always advances (good answers only raise starting bond); raid 1 repeats until won.
- Battle: enemy intents shown; bosses charge one turn (defend halves, ≥16% max HP during charge interrupts); potions are free actions; auto battle never throws lanterns.
- No balance changes without telling the user old → new.

## Cloud saves
- `src/vendor/hubsync.js` = copy of `shared/hubsync/hubsync.js` (sync with `python3 shared/hubsync/sync.py`). Credentials: `hub.gh`, else 墨阅's `moyue.gh` (same origin). Files: `games/yedang/save1..3.json` in that private repo.
- Push 6 s after each save and immediately (keepalive) on hide/pagehide; on boot pull every slot, newer `t` wins (replaced local copy kept as `yedang.bak<n>`); on return to a running game, a newer cloud copy asks before switching. Deleting a slot deletes the cloud copy. Off in the artifact build.
- `node src/test/cloud.js` mocks api.github.com (two devices + connect form + artifact).

## Layouts, sound, companion talk, polish (round 3)
- Phone = single column + bottom nav. ≥760 px (iPad): nav becomes a left rail, sheets centred, VN/battle use the full width. ≥1000 px: pawn shop 2 columns. ≥1100 px (desktop): 3 columns with `#side` (tonight's numbers, party, recent log) — `renderSide()` only rewrites its HTML when it changes; the two timers are filled by `[data-sd]` spans.
- `05_audio.js`: extra synthesized SFX + a procedural music sequencer (`music('castle'|'story'|'battle')`), settings `mus` / `musVol`. The AudioContext is suspended while the page is hidden.
- `52_talk.js`: `TALK[id].t` = 3 bond tiers (♥0–3 / 4–6 / 7–10) of lines; `TALK[id].q` = topic questions with 3 answers each (best/ok answers +1 bond, a bad answer 0). Every 2nd chat (or from ♥2) asks an unused topic. Bond scenes `bond_<id>_<3|6|9>` play when the bond crosses that level and show up in the memoir. Tone: warm/flirty but never explicit; each heroine keeps her quirk (吸血鬼的茶、魅魔会计的账、羊、兔子邮差…). Chat cooldown unchanged (25 min).
- `70_polish.js`: keyboard (1–5 tabs, Esc menu/close; VN Space/Enter, 1–9 choices, A auto, S skip; battle A/S/C/P or 1–4, Space auto, Enter continue; pawn Q/W/E offers, L appraise, N decline, T talk), swipe-down on a sheet title closes it, `askText()` replaces `prompt()` (blocked in the tea-house iframe), `logSheet()`, hold-to-upgrade, error guard (toast + save).
- VN typewriter (`SET.tw`: 0 instant / 1 normal / 2 fast; off when motion is off) and auto-play (`SET.vnAuto`). First run follows `prefers-reduced-motion`.
- Local backup: once a minute the previous save is copied to `yedang.prev<n>`; `load()` falls back to it if the main save is unreadable.
- `ytest`-style checks used this round: all 18 heroines × 6 chats, keyboard/lock/rename/sort/hold-upgrade/welcome buttons, desktop + iPad screenshots.

## Portraits & monsters (round 4)
- Extra portrait tags: `_k` = eyes-closed frame of `_n` (same crop; the VN swaps to it for 140 ms every 2–5 s), `_y` = shy/blush, `_full2` = bond portrait (full body, shown in the companion sheet from ♥6, `S.heroes[id].pic` toggles it; crossing ♥6 in a chat turns it on).
- VRM heroines: `tools/shoot3.js` (+ `tools/pose2.json` poses: wave by default, hand-on-chest for 绯夜/罗萨琳/书灯/玛瑙) renders k / y / full2 with `tools/render.html` (now supports `bones`, extra expressions `ex`, and a drawn anime blush placed from the projected eye bones). 2D heroines use character_5's `blink` / `shy` / `happy` sprites; 青藤's bond portrait is her awakened vine form (`whappy`); 青藤 and 夜蔷 get a Pillow-drawn blush (`blush()` in make_art.py). The unused `qingteng2_*` set was dropped.
- `face(id,'y')` falls back to `_h` + 💗. In the VN a heroine's `h` line becomes `y` when the text matches `SHY_RE` (心跳、陪我、晚安、想你…); chat lines written as flustered use `y`.
- Monsters: no more crowns-only evolutions. Stage size 86% / 94% / 100%; per-species `BACK`/`FRONT` decor in `drawPet` follows each stage's name (果冻王 crown, 琉璃凝胶 crystals + mini slimes, 九尾狐火 tail fan, 三头骨犬 three heads, 冥界猫又 flame tail, 南瓜大王 crown + cape, 冥府信使 halo + letter, 魔界公爵 horns + cape + trident, 天穹古龙 halo + clouds …), element particles (`sparks`, seeded) from stage 2 of 3 and an element-coloured aura at the last stage. `EVO_HUE_SP` overrides stage hues (青焰魂 blue, 血翼蝠 red).
- Idle motion: portraits breathe, monsters bob (off when 动画 is off).

## Mature heroines (round 5): 黛娘 / 伊莎 / 苏绾 / 绯罗
- Pawnshop chains (3 visits each): 黛娘 ch2 (醉月楼老板娘, 食堂 +45%, `warm_wine`), 伊莎 ch3 (灯中舞姬, 灯笼坊 +40%, `veil_dance`), 苏绾 ch4 (紫苑阁阁主, 当铺 +40%, `violet_smoke`; named 苏绾 so she is not confused with 紫鸢), 绯罗 ch5 (魅魔女王, 夜蔷's old queen, 地牢 +45%, `queen_kiss`). Scenes dn1-3 / ys1-3 / sw1-3 / fr1-3, TALK entries and bond scenes ♥3/6/9.
- Designs were screened by the user one by one (4 rounds). Line kept: swimsuit-level at most — chest always covered (a request to remove 苏绾's chest cover was declined; she got a plunge-to-navel cut instead). All four are written as adult women.
- Art pipeline (kitbash, no new downloads): `tools/designs.json` + `tools/shoot_kit.js` render n/h/a/s/u/k/y/full/full2 with `tools/render.html`:
  - `window.kit(parts)`: parts[0] is the body/face model, others lend only meshes whose material matches `show` (hair donors with `align` are moved so their head sits on the body's head); `tex` swaps the body texture, `texs` swaps any material texture, `rc` recolours, `noGlow` kills emission/rim.
  - pose `scale` sets raw bone scales: longer legs (UpperLeg y ×1.1–1.13, Foot y back), head ×0.9–0.95, bust/hips (J_Sec_*_Bust1, Hips with Spine inverse).
  - Outfits are painted into the shared VRoid body UV: `tools/comp.py` lifts garment pixels from another model's body texture (Vita leotard, VULPEK bodysuit, AvatarSample_A lace + tights) onto bare skin and recolours; `tools/make_tex.py` rebuilds every texture (torso column: front x 0.36–0.64, back at the 0.22/0.78 edges; bust rows ≈ 0.12–0.29). `tools/facepaint.py` removes cheek blush and adds eyeshadow + lipstick.

## Everyone remade (round 6)
- All 22 companions and the named NPCs (总管, 勇者青川, 狐先生, 白砚) now come from `tools/designs.json` (generated by `tools/build_designs.py`) through `tools/shoot_kit.js`; the old 2D sprites (character_5, succubus) and low-poly models (兔铃, 鲸歌, 墨枪, 玛瑙) are gone and every companion is `style: '3d'`.
- House style: `mature()` = head ×0.93–0.95, legs ×1.07–1.1 (bust/hips for the adult-seductive ones), painted makeup per face (`tools/facepaint.py`: blush kept only for the cute ones; 玛瑙 gets a painted third eye), outfits via body-texture compositing (`tools/comp.py`, mode `dw` = take very dark / near-white pixels, used for AvatarSample_B's outfit and to recolour the base's white bikini).
- Hair colour often lives in the MToon colour factor, not the texture: use `tint: [[regex, litHex, shadeHex]]` (window.tint) instead of `rc` for light/dark changes (汐 white, 角铃 cream, 樱葵 pink, 白砚 white).
- Cute-coded companions (雪团, 栗子, 角铃, 兔铃, 樱葵…) got adult proportions but no extra exposure; all were screened by the user in four galleries.
- Monsters: drawn at 288 px; every filled part gets top-left light / bottom-right core shadow, a species surface texture (`TEXF`: stone speckle + cracks, dragon scales, feather scallops, bubbles, fur, paper fibres, ribs, gills…) drawn with Path2D so the part's own path survives for the outline, a soft inner highlight line, gradient irises with two catch-lights and a lash line, and a soft radial ground shadow.

## Large screens (round 7)
- ≥1100 px: app up to 1600 px wide on a starry backdrop; HUD chips no longer stretch, menu at the far right; castle floors in a 2-column grid (3 columns ≥1500 px, highest floor first via `--o`); pawn counter fills ~60 % of the height with the customer scaled up; hero sheet 860 px wide with a 620 px portrait; VN portrait fills the stage above a 1040 px box with larger text; battle is truly full-screen (the old `#bt{max-width:1060px}` + padding squeezed it to ~200 px) with 230 px cards.
- Side panel adds 「想和你聊聊」 (companions whose chat is ready, click → sheet); the queue opens the pawnshop, the party opens 伙伴.
- HD portraits: `make_art.py` also writes `art/hd/<name>.webp` at the render's native resolution (half ≤ 620 px wide, full ≤ 960 px tall) plus `art/hd/manifest.json`; the web/test builds get `HD_NAMES` and `ART()` prefers `art/hd/`. The artifact keeps the 1× inlined set (size).

## Tests
- `node src/test/smoke.js http://localhost:PORT` with the repo root served (`python3 -m http.server`): iPhone 393×852, new game → intro → all tabs → pawn → auto + manual battle → **every scene played to the end** → offline 3 h catch-up. Exit code ≠ 0 on page errors / HTTP ≥ 400.
- Env: `PW=<path to playwright>`, `CHROME=<chromium path>`.

## Round 8 — one-screen desktop, more expressions, closeness choices
- Desktop (>=1100px) must fit every tab in one screen with no page scroll. Test: `ytest/fit.js` measures `#main` overflow at 1280x720 … 1920x1080 (expect 0).
  Compact block in template.html ("desktop compact (round 8)"): 64px sky, tight floors, 88x104 party slots, dense grids, side panel is a flex column whose last card (log) clips.
- Rosters page instead of scrolling: a `.grid[data-pg=<key>]` is measured by `fitGrid()` (70_polish.js) after render; overflowing cards go to pages (‹ n/m ›, mouse wheel flips). Call `fitGrid()` at the end of any render that has such a grid.
- Expressions: tags n h a s u y + new w (wink), l (tender, hand on chest), p (pout/kiss) + k blink; poses live in `tools/expr_poses.json`, merged in `tools/shoot_kit.js`.
  `face()` falls back w→h, l→y→h, p→y→h. Design flag `noArms` (manao: huge sleeves tear when arms rise) keeps arms down for every tag.
- After an ordinary chat at bond >=1 the heroine asks a one-line prompt and offers closeness choices (摸头 b1 / 牵手 b3 / 凑近 b5 / 靠肩 b7, last three shown + 聊到这里).
  Reactions come from 6 archetypes (`ARCH`, `TOUCH_R` in 52_talk.js). No bond change — balance stays: +1 max per chat, 25 min cooldown.
- Desktop hover on a hero card swaps to a bond-dependent look (h/u → h/w/y → w/l/p/y).
- Content line unchanged: swimsuit-level max, chest covered, adults only; cute-coded heroines get innocent reactions.

## Round 9 — desktop font, AI dialogue, pawn income
- Desktop base font 17px (18px ≥1500; settings 大/特大 = 18.5/20 and 19.5/21). No label smaller than ~.8em on desktop.
- "Full" state must fit too: `ytest/fullfit.js` (ch6, all floors Lv35 with 12 servants, 22 heroines ♥9, 40 pets, huge numbers). Servant slots collapse into one counter button when a floor has >4 slots; `fitTight()` (70_polish.js) adds `#main.tight` / `.tight2` on desktop when a tab still overflows; side chat list shows 6 faces + "+N".
- Battle must fit at 1280x720 … 1920x1080 and on phones (`ytest/btfit.js`).
- AI (53_ai.js): artifact build uses the `sample` capability (declared on the artifact; waits up to 12 s for window.claude); web build uses the hub-wide key in localStorage `hub.ai` (shared/aikit, same key as 剧本杀; saving a key in 魔城夜当 writes it there too), never in saves/cloud, default model `claude-haiku-5-5`, header `anthropic-dangerous-direct-browser-access`.
  AI writes: companion chats (3–5 lines + 3 choices, best answers b=1, gain ≤ +1 as before), pawn item stories (「💬 问来历」, free, once; story is a hint: true-feeling when the hidden clue roll is good), night side-stories (alert every 14–24 min, reward = 120 s of soul output). Main story stays hand-written. Every AI path has a hand-written fallback (PAWN_STORY, NIGHT_FB). Heroines remember the last 6 AI/side-story summaries (`h.mem`).
  System prompt keeps the content line: adults only, flirting ok, no sex/nudity/body description; cute-coded heroines (雪团 栗子 角铃 兔铃 樱葵) stay innocent.
- Pawn income: item value ≥ soul/s × `BAL.pawnSoulSec` (90) × rnd(0.8–1.3); `custEvery` 210 → 150 s.
- Tests: `ytest/ai.js` mocks api.anthropic.com (chat, pawn story, night talk) and checks the fallbacks with AI off.

## Round 10 — battle depth (20 items)
Leader skill by the first heroine's role (`ROLE_G`, `LEADER`); element resonance (2 same +8% atk, 3 same +15% atk/+10% hp, 3 kinds +10% spd, light+dark +8% crit);
奥义 gauge (deal +5/crit +4/advantage +4, take +3, break +15, ally down +10) — heroines with ♥3 use `ULT[group]`, ♥6 ×1.2, ♥9 also heals 15%; cut-in with portrait;
同属性魔物协力追击 (45%); 破绽 bar (advantage +22, else +8, skill +8, crit +6; 60 / boss 100) → stun (boss 50%) + 2 turns +30% damage, interrupts charging;
boss phase at 50% (+25% atk, cleanse); elite foes from stage 3 (15%, ×1.3 hp + affix, +50% soul, +1 gem, capture quality ≥ A);
16 species traits (`TRAITS`, evo 2 「觉醒」 ×1.5); pet quality C/B/A/S ×0.94/1/1.08/1.15 (old pets = B); evolution skill +12%/stage;
turn-order strip, intent damage (~N), attack preview, perfect guard vs boss release (counter 60% + gauge 20), in-battle 1×/2×/3×, barks, MVP (+20% exp) and damage list,
stage stars (win / nobody down / ≤5 rounds, boss ≤7) with +2 gems on first 3★, sweep 3★ stages (×0.6 soul/exp, no capture), 一键编队 (power + element vs region foes + keeps a healer/shield).

## Round 11 — real-time 3D full-body companions
- Models: `yedang/models/<id>.glb` (22 heroines + 总管/勇者/狐先生/白砚, ~1.4 MB each). Make them with `node tools/export_glb.js tools/designs.json [ids]` (kit page `tools/render.html` → `window.exportKit`: rest pose, design bone scales baked, MToon → standard material with OUTLINE placeholders, per-part extras `hum` = humanoid→raw bone names, `ex` = expression → [mesh, morph index, weight], `align` for hair donors), then `node tools/compress.mjs in.glb out.glb 1024` (webp textures ≤1024, meshopt). Export serves files through `page.route` (no web server).
- Runtime `17_y3d.js` (`Y3`): three@0.160 from jsDelivr `+esm` (one shared instance; GLTFLoader + meshopt + SkeletonUtils). One WebGL renderer, each stage is a 2D canvas the frame is copied into. Toon material + inverted-hull outline. Own humanoid rig maths (three-vrm formula) with angles calibrated on this rig: spine/chest/neck x+ = lean/look back; right arm y+ = forward (left y−); right forearm y− bends forward, z+ lifts; upper leg x+ forward; knee bend = lower leg x−. GLTFLoader renames duplicate donor bone names (`_1`), the rig looks those up too.
- Animations: idle (breath/sway, random blinks), stretch 伸懒腰, legs 压腿, sway 扭一扭, wave, shy, attack, skill, hit, ko (holds), win. Facings: front, side, sideL, back, back3, back3L, three, threeL.
- `SET.anim`: 0 off (still `_full` images), 1 only when touched/hovered, 2 power-saving 12 fps (phone default), 3 smooth 30 fps (desktop default). Stages pause when the tab is hidden or the stage is off-screen; if the CDN or WebGL fails, still images stay.
- Where: story (speaker in full body, expression → morphs, gestures for h/y/p/w/u), hero sheet (actions + 正/侧/背), hero cards and party (full-body stills, desktop hover animates), battle (heroine units and heroine bosses in 3D: allies stand back/back-¾, turn side to attack, front to take hits, kneel on KO, all turn front and cheer on victory; monsters get CSS lunge/flash; slash / magic burst / aura effects; impact sounds).
- Artifact build loads models from `cdn.jsdelivr.net/gh/Chunxiao-Lin-2023/Claude_space_0@<last commit touching yedang/models>/yedang/models/` — commit and push the models before building the artifact.
- Test: `ytest/g3d.js` serves the repo and a jsDelivr mock via `page.route` and screenshots sheet / story / battle with 3D.

## Round 12 — flirty idle actions, battle without cards
- Extra actions in `17_y3d.js` `ANIM` (all take `(u, s, c)`, `c` = cute-coded → `CUTE` set): stretch 伸懒腰 (yawn + side bend), legs 压腿 (heel pop behind + finger to lips + wink), sway 扭腰 (hands on hips, hip swing), hair 撩发 (cute: 捧脸), kiss 飞吻, lookback 回眸, lean 弯腰撒娇. Cute versions (雪团 栗子 角铃 兔铃 樱葵) are 卖萌 (hands clasped, little hops, kick-back). Content line unchanged.
- Verified bone signs on this rig: left upper arm y− = forward, z+ = down (right mirrors: y+, z−); **forearm hinge: left y− / right y+ bends forward**, forearm z (left −, right +) lifts the hand towards the face. The old comment "right forearm y− bends forward" was wrong.
- `NOARMS` (玛瑙): arm bones keep only 12 % of any motion (her sleeves tear otherwise). Expression key `Surprised` is normalised to `surprised`. Outline shader uses `normal` (objectNormal is undeclared on non-skinned meshes).
- Stages with `fidget: 1` (hero sheet) / `'slow'` (story) play a random `EXTRA` action every ~7–14 s (12–19 s) when `SET.anim >= 2`. Hero sheet has 9 action buttons.
- Battle: units have no card frame (`#bt .u` transparent, ground-shadow ellipse; gold = acting, red = target); 3D allies are taller (`.u.y3u .pic.y3p`). Ally facings fan towards the middle: 3 allies `three / front / threeL`, 2 allies `three / threeL`; attacks turn `side` (`sideL` for the right one). The action bar keeps its height while a unit acts (no jumping).
- Tests: `node test/y3lab.js cells.json out.png` renders actors frame-by-frame (cells: id, anim, u, face; three served from a local npm install, CDN mocked); `node test/g3shots.js W H [m]` plays the real game (hero sheet + manual battle) with 3D and writes screenshots.
- Textures used by `tools/designs.json` are now kept in `tools/tex/*.webp` (recovered from the shipped renders by UV back-projection: `tools/bp.js` + `tools/recover.py` with `tools/render_bp.html`). Convert them back to PNG under `/vrmrender/tex/` before running the kit tools.

- Round 12b: desktop battle heroines enlarged (`#bt .u.y3u .pic.y3p`: min(32vh,330px) / ≤940h min(30vh,280px) / ≤780h 24vh). Check 1366×768, 1440×900, 1920×1080: the second action-button row must stay on screen.

## Round 13 — horns + rendered customer portraits
- Procedural add-ons (`prims` in `tools/designs.json`): `ram` (角铃) and `demon` (绯罗, 夜蔷) horns, `mask` (customers). Made in `tools/render.html` `addPrim` and parented rigidly to the head bone with an OUTLINE shell. Front direction comes from the toe/foot bones; skinned-mesh bounding boxes are unreliable for VRM0 (bind pose can face the other way).
- Do NOT re-export a whole heroine to add a prim: the committed GLBs don't always match `designs.json` any more (夜蔷 re-exported differently). Export the design, then `node graft.mjs old.glb new_raw.glb out.glb` (needs @gltf-transform 4 + meshoptimizer) copies only the PRIM meshes onto the committed model under the same-named bone.
- Card art `<id>_full` for the horned three is re-rendered from the live GLB (`src/test/cards.js`), so cards match the 3D model.
- Pawn-shop customers (user: "精致的2D", not real-time 3D): `tools/customers.json` → `node tools/shoot_cust.js tools/customers.json` (half-body renders to /tmp/cust) → `python3 tools/make_cust.py` (art/<id>_n.webp 300 px + art/hd, crop to width×1.15). Each customer reuses VRoid sample bodies with recolours/hair swaps; never a heroine's body base (玛瑙/伊莎/芙勒/狐先生 use the shiki models). The four pixel customers became c_iron/c_gear/c_cyber/c_neon; px*.webp stay for old saves.

## Round 14 — anime-style poses
- Old anims bent the elbows backwards (forearm y sign was wrong) and kept fingers flat. Now every pose is built with `arm(o, side)` / `pose(l, r, extra)` in `17_y3d.js` (calibration in the comment there: upper arm x+ raises forward, right forearm y+ flexes, fingers curl right z- / left z+). Key poses live in `K`; anims lerp `REST` → key pose. Never write raw forearm y values by hand.
- New extra actions: `shh` (嘘 / cute 戳脸), `pinup` (抱头, not for cute), `heart` (比心). Shy = hands over the face peeking through the fingers (cute: palms on cheeks).
- Check poses with `src/test/calib.js` (big-cell renders, `js` cells can call `Y3.H.arm`).

## Round 15 — everything moves on phones
- `liveCards()` (34_heroes.js, called from render()) turns every companion card and party slot into a live 3D figure when 角色动画 ≥ 省电: idle drawn every 2nd tick (`rate: 2`), random slow fidgets, hover plays an action. Off-screen stages are skipped by the IntersectionObserver.
- 2D pawn customers breathe (CSS `cbr`, off with body.nomo). Locked cards are 3:4 to save space; short phones (≤700px tall) get a shorter pawn counter so the action buttons fit.

## Round 16 — phone hero sheet + romance system
- Phone hero sheet (≤600px wide): three layouts were screenshotted at iPhone 18 Pro size (402×874 with safe areas, 402×740 Safari): A stacked, B wide left column, C full-screen immersive. C won: sheet is full screen, header sticky under the Dynamic Island, the 3D stage is sticky (58dvh) and the info panel scrolls over it; action chips are one horizontal strip. CSS lives in template.html under "round 16"; the variants are in `test/sheetvar/` and `test/sheetvariants.js` (`VAR=... SAFE=1 node sheetvariants.js 402 874 m`).
- Romance (`56_love.js`): six stages from bond hearts — 初识 0–1 · 熟络 2–3 · 暧昧 4–5 · 心动 6–7 · 恋人 8–9 · 誓约 10. `h.aff` 0–100 fills the next heart (`loveGain`). Crossing a heart runs `bondCross` (old bond_ scenes, pic unlock, then the new stage scene).
- Actions on the sheet: 聊天 (old, 25 min), 调情 (3 min, +8/20/35), 约会 (8 places, 90 min, +40..90, the daily ♥ place gives +20), 扮演 (unlocks at 暧昧; duo or group with 2–3 heroines, 2 h, every participant gains), 心事 (5 backstory chapters, replay stage scenes).
- Styles: lines are picked by `lstyle(id)` = ARCH (tsun gentle play cool shy sultry); the five cute heroines (CUTE) always use `pure` — no flirting, no kisses.
- Corpus source: `src/love/*.json` (+ the writer briefs BRIEF.md / HERO_FMT.md / SHARED_FMT.md). Edit the JSON, then `node tools/love_pack.js` to regenerate `54_lovedata.js`. Never hand-edit 54_lovedata.js.
- Content line (all corpus and AI output): adults only, flirting OK, no body/sexual description, swimsuit max, kisses only on hand/forehead at stage 4–5 for non-cute heroines, no school settings. AI output is filtered by `LOVE_BAN` / `CUTE_BAN` and rejected if it fails.
- AI top-up (`loveRefresh`): when AI is on, every 4 h it writes 4 flirt items + 4 daily lines for the least-recently refreshed heroine at her current stage, and every 12 h one new roleplay script (marked ✨). Stored in localStorage `lovepack` (capped 40/heroine, 12 scripts). Test with `test/loveshots.js` (mocks api.anthropic.com).

## Round 17 — pawnshop depth
Player feedback: "典当铺可以增加可玩性". Five systems in `32_pawn.js` (CSS block "round 17: pawnshop depth" at the end of template.html). All taps, no typing; every deal is still 1–3 taps.
- **Magnifier (真假鉴定)** replaces the old 3 random clues (`CLUE_KINDS` removed; `PGOOD` kept for `pawnStory`). Each item has 4 detail spots (`SPOTS[cat]`: 底款/纹饰/包浆/接缝, 符文/灵光/材质/刻痕 …) rolled by `makeSpots(cat, g)`: 赝品 1–2 「破绽」, 寻常 30% 「旧伤」, 精品 50% 「宝光」 (+30% 旧伤), 珍品 1–2 宝光. Tap a spot (or 🔍 放大镜 / key L for the next one): first 2 looks free, more cost 1 ❤. Seen 破绽 → 「☝ 指出破绽」: she gives up and offers 「按赝品价收」 = T × 0.7 (small sure profit). Seen 旧伤 → min/ask × 0.85. Buying a fake without looking still loses as before.
- **Haggling + mood**: customers show 开价 `ask` (= hidden floor `min` × 1.3–1.6) and mood 0–100 (start 48–68, +4 per reputation level). An offer ≥ min (× 1.1 if mood < 30) is a deal, exactly as before. Below min she no longer just grumbles: −1 ❤, mood −15 (−30 if offer < half her ask) and she counters `ask − (ask − offer) × 0.3` (never below min). Then 「✅ 成交」 or 「🤏 再压一点」 (midpoint; success 15% + mood/120 + 30% if ≥ min, max 2 rounds); failing costs ❤ and mood −20. ❤ 0 or mood 0 → she leaves, reputation −3.
- **Pledges (典当 / 赎回 / 流当)**: 30% of non-egg customers come to pledge (line says so, 🎫 tag, floor × 0.85). The deal writes a ticket into `S.ps.tk` (term 20–35 real minutes). With chance 30/60/75/85% by grade she comes back before the term ends as a 「赎当」 customer who pays principal × 1.25 (× 1.30 from 妖市名铺), one tap, reputation +2. Otherwise at expiry the item becomes a 流当品 in the display case `S.ps.shelf` (4 slots, +2 at Lv4 and Lv5; full → auto-sold at T × 0.9). In the case: 「挂牌」 = a buyer takes it after 8–15 min for T × 1.25 × (1 + 当铺 staff bonus), or 「速卖」 T × 0.9 now. `psTick()` runs from `simulate()` (so offline catch-up handles returns, forfeits and sales) and from `renderPawn()`.
- **Reputation (口碑)** `S.ps.rep`: deal with final mood ≥ 55 +1, ≥ 80 +2 (paying ≥ her ask adds +15 mood), redeem +2, customer leaves angry −3. Levels `REP`: 无名小铺 0 · 街坊熟店 12 · 夜市老字号 35 (queue +1) · 妖市名铺 70 (贵客 10%, always 精品+; pledge interest 30%) · 百鬼信赖 120 (queue +1, case +2) · 魔城第一当 200 (贵客 15%, case +2). Every level: +2% better goods in the grade roll, +4 starting mood. The 🏅 chip opens the level sheet.
- **Counter companion (柜台伙伴)** = the existing 当铺 staff slot (`S.fl.dangpu.staff`, castle bonus unchanged); the 👤 chip opens `counterSheet()`. Skills `CSK_OF` → `CSKILL`: 慧眼 eye (manao cangyue xingyao yelan ziyuan: reveals one 破绽 for free when the customer steps up), 精算 abacus (yeqiang suwan liuruyan dainiang moqiang: 再压 +25%, one more round), 魅惑 charm (feiluo yisha fule yuzao maoyou biyi kalin: mood +20, mood losses halved), 萌 cute (xuetuan lizi yingkui tuling jiaoling bobo jiujiu tuanzi linglan xiaofu: ❤ +1, angry leave only −1), 博识 lore (shudeng feiye youlan mengniang xi: 3 free looks), 诚信 kind (rosalyn lanjing wenwan shanhu baiyu ailin: redeem chance +15%, redeem rep +3). New roster ids only work once `HEROES[id]` exists and she is recruited. Others keep the old whispered hint.
- **First-time tips**: one gold line (`PTIPS`, `.ptip`) per feature the first time it shows (mag, mood, haggle, pledge, redeem, rep, staff, vip, shelf); any tap on the pawn page marks it read (`S.ps.tips`).
- **Save fields**: `S.ps = { rep, tk[], shelf[], tips{}, n, st{flaw, haggle, redeem, forfeit, sold, angry} }` (default in `newState`; `load()` adds it; `psFix()` fills missing sub-keys). Customers gain `ask, mood, hag, counter, last, spots[], looks, kind ('buy'|'pledge'|'redeem'), vip, flawUsed, fakeP, eyeDone`; queue customers from old saves are upgraded by `custFix()`. `custMax()` adds `repQueue()`.
- **Balance (old → new)**: Round 9 value formula untouched (V ≥ soul/s × 90 × 0.8–1.3, customer every 150 s). Offers ≥ min behave exactly as before. New upside: haggling now makes 珍品 buyable (before, its floor 1.6–2.8 V was above 豪气 1.6 V almost always); fakes found can be flipped for +0.3 T; pledges average about the same profit as an outright buy (+25% interest or a 流当品 worth T × 1.25). Reputation: queue 3 (+1/5 当铺 lv) → up to +2; grade roll up to +10% at Lv5 (expected item multiplier ≈ 1.43 → 1.8 at max level). Downside: angry customers cost reputation.
- Test: `/tmp/pawn17/t.js` style (Playwright, 393×852 mobile, 3D off): every flow screenshotted, checks no pageerror, no button off-screen / clipped, no overlapping boxes; also 1280×720 desktop.

## Round 17 — new main line, 50 companions, magical-girl moves, party of 5
- **New main line 《百夜赎月》** (`love/NEW_STORY_PLAN.md`, scenes in `story3/act1–6.js`, appended by build.py after the NN_ files). New saves get `S.story.line = 2` and `STEPS2` (50_story.js); old saves keep `STEPS1` (`setLine()` on load/new game). Each step has `ch` = progression tier (unlocks floors/regions/raids/lvCap, unchanged meaning) and `nc` = story chapter 1–30. Entering a chapter plays `nNN_open` (+ `NC_AFTER[nc]`, ch10 → `x_ch3_feiye`), leaving it plays `nNN_end`. In line 2 `playScene(id)` swaps in `x_<id>` when it exists (boss_*, raid1_pre/post, ch3_feiye). Scene element `{ join: id }` recruits. Story fights: step `fight: key` → `FIGHTS[key]`, button in the goal sheet, flag `fight_<key>`. NPCs: ying 影, wangshu 望舒, shouyue 收月使, wumian 无面大祭司, yelan_mo 夜阑 (voice only). Extra bgs: moon sea shrine mountain tea circus manor market heaven. build.py checks all 60 n-scenes exist, story3 speakers and join targets.
- **28 new companions** (`love/roster_new.json`): HEROES + 28 skills in 10_data.js (route `story`, join via story3), ARCH/TALK fallback in 52_talk.js, CUTE adds bobo jiujiu linglan xiaofu tuanzi. Art: `tools/build_designs17.py`, `make_tex17.py`, `make_art17.py` (only new ids, merges manifest; `make_art.py` would wipe art/), new prims in render.html `addPrim2` (ears, elf, halo, dragon, hats, talisman, wings, petals, tail, wisp, hair buns/tails …). Long corpus in `models/love.json`. `heroPlaceholder()` covers missing art. Mother/daughter 苍岚/苍月 separate routes, never ambiguous together.
- **Battle**: `BAL.partyMax` 3 → 5; 2 support monsters (`S.support`, `BAL.supMax`) cast at round start (`supportCast`, about half power: bolt / heal / shield / weaken by skill kind); foes get +22 % HP (+7.7 % atk) per ally beyond 3 and +6 % HP per support. Magical-girl moves `MGANIM` in 17_y3d.js (`Y3.pickMove`).
- Chat: 12 long chats per heroine (≥30 lines), seen-tracking `h.cseen`; dialog box height drives `--bh` so figures sit above it.
- Round 17b (user: dialogue felt padded → shorter but more often): `splitStory()` (run after story3) cuts each chapter opening at a choice near the middle; `nNN_open_b` plays when the chapter's first goal is done (or before `nNN_end`). Ch10 stays whole. Long corpus chats (24+ beats) are told in two sittings (`beatSplit`, `h.cpend`, “（续）”). Chat cooldown 12 → 5 min; companion invitations every 6–10 min (was 14–24). Pawn: result banner `S.pawn.last` on the counter (赚/亏), one-screen phone layout (fits 402×708, the 百戏茶馆 iframe), offers stay after 指出破绽, unaffordable offers greyed. In iframes `:root.inframe` zeroes safe-area insets (the host handles them).
- **Round 18 art** (8 captured commanders langya qiongyu shayue yinzhu mingxian heyu lingshuang zhuyan): `python3 tools/make_tex18.py` (faces f_langya with brow scar, f_qiongyu, f_yinzhu, f_lingshuang, f_zhuyan, f_vclean = Vita face without cheek markings; lt_silver, lt_sand_tan) → `python3 tools/build_designs18.py` (merges into designs.json) → `OUT=/tmp/r18/glb node tools/export_glb.js tools/designs.json <ids>` → `node compress.mjs in out 1024` (run from /home/claude/gt, which has @gltf-transform + sharp) → models/<id>.glb (1.5–1.8 MB) → portraits `OUT=/tmp/r18/out node tools/shoot_kit18.js tools/designs.json <ids>` (shoot_kit.js without a web server, page.route; extra view tags back/side/side2/b3) → live-GLB cards `node /home/claude/vrmrender/cards18.js <ids>` (lab18.html = lab17 + new MODEL_NAMES) → `RENDERS=/tmp/r18/out CARDS=/tmp/cards18 python3 tools/make_art17.py <ids>`. New render.html addPrim2 prims: spider (jointed legs from the upper back), sash (waist band, fitted to the clothes by `fitSlice`), collar (cowl/fur scarf fitted to neck + shoulders), bandana, bow (longbow on the back), cape (white sheet + gold hem), pauldron (on the upper-arm bones), crane (hair ornament), saber (scabbard at the hip). Idle/action check: `node /home/claude/vrmrender/anim18.js <ids>` (0 page errors).
