# 10 本新剧本 · 工作记录（做完后并入 SCRIPT_GUIDE.md 再删）

原文来源：用户电脑 `D:\000_backup\entertainment\居本杀（往期合集）\3.无需主持封闭式剧本杀\`，已转成 txt 放在容器 `/home/claude/jbs10src/jbs10/<sid>/`
（设备上的打包文件 `_claude_tmp_jbs10.tar.gz` 做完要挪进 `_to_delete/`）。

| # | sid | 剧本 | 人数 | 文件 | 状态 |
|---|---|---|---|---|---|
| 1 | bingdu | 病毒 | 4 | 12_bingdu.js / text/bd_* | ✅ check+sim+smoke |
| 2 | zhuxin | 诛心太平间 | 5 | 13_zhuxin.js / text/zx_* | ✅ |
| 3 | shengdan | 致命圣诞夜 | 5 | | |
| 4 | yexi | 夜袭 | 5 | | |
| 5 | xuehai | 血海无涯 | 5 | | |
| 6 | xueyu | 雪玉山 | 5 | | |
| 7 | xiaoyuan | 校园不可思议事件 | 5 | | |
| 8 | jinghun | 惊魂首映 | 5 | | |
| 9 | heping | 和平饭店 | 5 | | |
| 10 | gubao | 古堡迷踪 | 6 | | |
备选：jiangxia 江夏劫(5)、wanling 万灵血(6)、ningshi 凝视深渊(6)

每本流程：读 txt → text/<前缀>_*.txt → 1N_<sid>.js（defineScript）→ `python3 build.py` → `node test/sim.js <sid>` → `node test/smoke.js <sid>`
引擎改动：05_lite.js（简写编译器）、SC_ORDER、单一存档 'save'、选本网格、联机选本 NET.setSid、没有平面图时线索卡、plan spec 通用平面图、endings[killer]。

之后：20 条游戏性优化 → 三轮找 bug（flow/ux/smoke/sim/crawl/coop/ai/真实 API）→ 文档。
