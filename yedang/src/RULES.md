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

## Tests
- `node src/test/smoke.js http://localhost:PORT` with the repo root served (`python3 -m http.server`): iPhone 393×852, new game → intro → all tabs → pawn → auto + manual battle → **every scene played to the end** → offline 3 h catch-up. Exit code ≠ 0 on page errors / HTTP ≥ 400.
- Env: `PW=<path to playwright>`, `CHROME=<chromium path>`.
