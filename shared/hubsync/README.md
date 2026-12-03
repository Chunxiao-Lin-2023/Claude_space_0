# HubSync — 游戏厅通用云存档

存档放在用户自己的 **GitHub 私有仓库**里，路径 `games/<游戏id>/<存档名>.json`。和墨阅（`reader/`）共用同一个仓库和令牌：游戏厅所有页面都在 `chunxiao-lin-2023.github.io` 同一个源下，本地存储共用，所以

- 在墨阅里连过 GitHub 同步，所有接入 HubSync 的游戏自动可用（读 `moyue.gh`）；
- 在任意游戏里连接，令牌存在 `hub.gh`，其他游戏也能用（墨阅本身仍只读 `moyue.gh`）。

令牌：fine-grained personal access token，只勾那一个私有仓库，权限 Contents: Read and write。墨阅的书和进度（`library.json`、`books/`、`state/`、`settings.json`、`fonts/`）不会被碰。

源码 `shared/hubsync/hubsync.js`，API 写在文件开头。游戏保持自包含：把它复制到 `<游戏>/src/vendor/hubsync.js`，由游戏自己的 `build.py` 内联；改了组件后运行 `python3 shared/hubsync/sync.py` 再重建用到它的游戏。claude.ai artifact 版里不可用（CSP 屏蔽 api.github.com），`HubSync.available()` 返回 false。

已接入：魔城夜当（`yedang/`，2026-12-03）。
