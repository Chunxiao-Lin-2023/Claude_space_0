# 10 本新剧本 · 工作记录（做完后并入 SCRIPT_GUIDE.md 再删）

原文来源：用户电脑 `D:\000_backup\entertainment\居本杀（往期合集）\3.无需主持封闭式剧本杀\`，已转成 txt 放在容器 `/home/claude/jbs10src/jbs10/<sid>/`
（设备上的打包文件 `_claude_tmp_jbs10.tar.gz` 做完要挪进 `_to_delete/`）。

| # | sid | 剧本 | 人数 | 文件 | 状态 |
|---|---|---|---|---|---|
| 1 | bingdu | 病毒 | 4 | 12_bingdu.js / text/bd_* | ✅ |
| 2 | zhuxin | 诛心太平间 | 5 | 13_zhuxin.js / zx_* | ✅ |
| 3 | jinghun | 惊魂首映 | 5 | 14_jinghun.js / jh_* | ✅ |
| 4 | xiaoyuan | 校园不可思议事件 | 5 | 15_xiaoyuan.js / xy_* | ✅ |
| 5 | heping | 和平饭店 | 5 | 16_heping.js / hp_* | ✅ |
| 6 | gubao | 古堡迷踪 | 6 | 17_gubao.js / gb_* | ✅ |
| 7 | jiangxia | 江夏劫 | 5 | 18_jiangxia.js / jx_* | ✅ |
| 8 | yexi | 夜袭 | 5 | 19_yexi.js / yx_* | ✅ |
| 9 | xuehai | 血海无涯 | 5 | 19b_xuehai.js / xh_* | ✅ |
| 10 | wanling | 万灵血 | 6 | 19c_wanling.js / wl_* | ✅ |
没做：致命圣诞夜（解密题，不是命案）、雪玉山（两起命案两个说谎的人，和“只有凶手说谎”冲突）、凝视深渊（未看）。

每本流程：读 txt → text/<前缀>_*.txt → 1N_<sid>.js（defineScript）→ `python3 build.py` → `node test/sim.js <sid>` → `node test/smoke.js <sid>`
引擎改动：05_lite.js（简写编译器）、SC_ORDER、单一存档 'save'、选本网格、联机选本 NET.setSid、没有平面图时线索卡、plan spec 通用平面图、endings[killer]。

之后：20 条游戏性优化 → 三轮找 bug（flow/ux/smoke/sim/crawl/coop/ai/真实 API）→ 文档。
