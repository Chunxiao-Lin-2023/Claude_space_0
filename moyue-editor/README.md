# 阅 (Yue)

Windows / macOS / Ubuntu 文档阅读 / 编辑器：Monaco 内核的代码与文本编辑（Verilog、Python、C、Markdown…），以及完整的 PDF 阅读、批注、编辑与文件处理（PDF.js、pdf-lib、MuPDF、qpdf、Tesseract）。

## 下载
在本仓库的 [Releases](https://github.com/Chunxiao-Lin-2023/Claude_space_0/releases) 中下载 `MoyueEditor-Setup-x.y.z.exe`（标签 `moyue-editor-vX.Y.Z`）。安装后在软件里“帮助 → 检查更新”即可更新。

## 发布流程
1. 修改代码，把 `package.json` 的 `version` 加一，并在 `CHANGELOG.md` 顶部写这个版本的说明。
2. 推送到 `main`。工作流 `.github/workflows/moyue-editor.yml` 会在 Linux 上打包 Windows 程序、用 NSIS 生成安装程序，并创建 Release `moyue-editor-v<version>`（附安装程序、SHA-256 和免安装版 zip）。版本号已发布过时不会重复发布。

## 本地构建
```
npm ci            # 会自动运行 build/patch-deps.js
node build/pack-win.js   # 需要 makensis（apt install nsis）；加 --no-installer 只打 zip
```

## 许可
本项目使用的 MuPDF（mupdf.js）为 AGPL-3.0；其余依赖见各自许可。
