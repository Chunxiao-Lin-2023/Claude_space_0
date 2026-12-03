# 游戏厅

网址：https://chunxiao-lin-2023.github.io/Claude_space_0/

| 游戏 | 文件夹 | 状态 |
| --- | --- | --- |
| 魔城夜当（竖屏放置养成，收在百戏茶馆「单人休闲」里） | `yedang/` | 开发中 |
| 剧本杀 · 夜半推理馆 | `jubensha/` | 开发中 |
| 机巧百战 | `jiqiao/` | 已完成 |
| 云岛冒险 | `cloudisle/` | 开发中 |
| 裂隙守卫 | `riftwardens/` | 开发中 |
| 幽宅双影 | `hollowmanor/` | 开发中 |
| 百物语（目录与九十则清单） | `baiwuyu/` | 开发中 |
| 　百物语·壹 | `nighttales/` | 开发中 |
| 　百物语·贰 | `guaitan2/` | 开发中 |
| 　百物语·叁 | `guaitan3/` | 开发中 |
| 尸潮堡垒 | `deadtide/` | 开发中 |
| 尸夜孤楼（侧视前作，已从大厅隐藏） | `lasttower/` | 隐藏 |
| 百戏茶馆 | `baixi/` | 开发中 |
| 　沙丘乱斗（从百戏茶馆进入） | `dunerumble/` | 开发中 |
| 百变迷藏 | `prophunt/` | 开发中 |
| 完美世界（旧版像素，已从大厅隐藏） | `wanmei/` | 隐藏 |
| 完美世界 · 石昊篇（文字版） | `wanmeiol/` | 开发中 |
| 我有一座恐怖屋 · 陈歌篇（文字版） | `kongbuwu/` | 开发中 |

| 工具 | 文件夹 | 状态 |
| --- | --- | --- |
| 墨阅（文档阅读器） | `reader/` | 已完成 |

## 规则（保证一个游戏的维护不影响别的）

- 每个游戏只住在自己的文件夹里，是一个自包含的 `index.html`，不引用其他文件夹的任何文件。
- 改某个游戏时，只改它自己的文件夹。提交前 `git diff --stat` 确认没有碰到别的文件夹；游戏自己的说明写在 `<文件夹>/README.md`。
- 根目录只有大厅和通用规范：`index.html`、`games.js`、`covers/`、`README.md`、`IPHONE.md`、`GAME_DESIGN_NOTES.md`、`GAME_DESIGN_NOTES_DETAILS.md`、`.nojekyll`，以及只在构建时用的通用组件 `shared/`。大厅只放链接，不含游戏代码。
- 每个游戏的本地存储键都带自己的前缀（`jqbz-`、`cloudisle.`、`riftwardens_`、`dunerumble.`、`pawpals.`、`hollowmanor.`、`nighttales.`、`guaitan2.`、`guaitan3.`、`lasttower.`、`deadtide.`、`baixi.`、`housemogul.`、`prophunt.`、`wanmei.`、`wanmeiol.`、`kbw.`；工具：墨阅 `moyue.`），大厅用 `hub.`，互不覆盖。
- **一个游戏只由它自己的会话修改。** 别的会话需要改它（比如加通用功能）时，写成规范放进仓库（如 `IPHONE.md`），由该游戏的会话在自己的源码里实现，不直接改别人的文件。
- **源码进仓库**：每个游戏的源码和构建脚本放在 `<文件夹>/src/`，`index.html` 只是构建产物。开工前先 `git pull --rebase`，从源码构建一次确认和仓库里的 `index.html` 一致；不一致说明有人直接改过产物，先把那些改动合进源码。
- 多个会话同时改这个仓库时，推送前先 `git pull --rebase`。
- 通用适配规范：[`IPHONE.md`](IPHONE.md)（iPhone 竖屏 / 横屏）。
- 设计经验汇总：[`GAME_DESIGN_NOTES.md`](GAME_DESIGN_NOTES.md)（所有游戏的用户反馈、通用做法、踩过的坑和未完成事项；新游戏开工前先读「开工前速查」）；逐会话明细：[`GAME_DESIGN_NOTES_DETAILS.md`](GAME_DESIGN_NOTES_DETAILS.md)。
- **统一的开始界面**：所有游戏（包括百戏茶馆里的每个游戏）都用 [`shared/titlekit`](shared/titlekit/README.md)：继续 / 新游戏 → 开局设置 / 同屏 / 联机（创建、加入、房间、邀请链接）/ 存档（读取、导出、删除、导入）/ 记录，顶栏 游戏厅 · 玩法 · 设置 · 声音。每个游戏只保留自己的背景、标题字和主色。组件放在 `shared/`，每个游戏在 `src/vendor/` 里有一份副本、构建时内联，运行时仍不引用别的文件夹；改了组件就跑 `python3 shared/titlekit/sync.py`，再重建用到它的游戏。新游戏也用它。
- **Claude 当 AI 玩家**：[`shared/aikit`](shared/aikit/README.md)，用主人自己的 API 密钥（只存在浏览器 `localStorage['hub.ai']`，整个游戏厅共用一份，绝不进仓库/存档/网络消息），浏览器直连 Anthropic API，不需要 Cloudflare；联机只由房主调用，朋友不用密钥；在 claude.ai artifact 里用 `sample` 能力。硬性规则：引擎决定事实，Claude 只改说法或把玩家的话归到已有动作，每句都校验，失败退回脚本。同样是 `src/vendor/` 副本 + `python3 shared/aikit/sync.py`。已接入：剧本杀。

## 加一个新游戏或工具

1. 新建文件夹 `<名字>/index.html`（可选 `<名字>/README.md`）。
2. 在 `games.js` 里加一项（`status`: `done` 已完成 / `dev` 开发中；工具再加 `kind: 'tool'`，大厅会把它放进「工具」分类）。不想在大厅显示、但保留网址能玩的旧版本，加 `hidden: true`。
3. 在 `covers/` 放一张 16:9 封面（800×450 WebP）。
