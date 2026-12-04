墨阅编辑器 Moyue Editor (Windows x64)
=====================================================

安装：运行 MoyueEditor-Setup-x.y.z.exe，可选择安装位置、开始菜单/桌面快捷方式、右键菜单与“打开方式”。
  安装包未做代码签名，首次运行如出现 SmartScreen 提示，点“更多信息 → 仍要运行”。
更新：帮助 → 检查更新（启动时也会自动检查）。新版本发布在
  https://github.com/Chunxiao-Lin-2023/Claude_space_0/releases （标签 moyue-editor-vX.Y.Z）
  已安装的版本会在原位置一键更新（需允许一次管理员权限），未保存的文本会在重启后自动恢复。
  也可以用“帮助 → 从安装包更新”选择手动下载的安装包。
卸载：Windows 设置 → 应用 → 墨阅编辑器。用户设置保存在 %APPDATA%\MoyueEditor，不会被删除。
免安装版：解压 MoyueEditor-win32-x64.zip 后直接运行 MoyueEditor.exe；检查更新时会打开安装程序。

支持格式：
  编辑：txt / md / py / c / cpp / h / v / sv / vhd / tcl / xdc / json / xml / yaml / log / m / sh / bat …（任何文本文件）
  PDF ：阅读、搜索、目录、缩略图、高亮、画笔、写入文字（嵌入中文字体）、批注、遮盖、插入图片/签名、
        旋转/删除/插入/移动/复制页面、合并、拆分、提取页面、提取文本、添加页码、水印、导出 PNG
  预览：docx（可转 Markdown/文本编辑）、xlsx/xls、图片、音视频；Markdown / HTML 实时预览，可导出 PDF/HTML
  编码：自动识别 UTF-8 / GBK / GB18030 / Big5 / UTF-16 等，右下角可切换和转换

PDF 字体：内置 CJK CMap 与 14 种标准字体数据，未嵌入字体优先使用系统字体；遇到浏览器无法加载的
  损坏/非标准嵌入字体会自动切换到“字体兼容模式 (Aa)”，直接按字形轮廓绘制。工具栏 ⓘ 可查看文档字体列表。

快捷键：帮助 → 快捷键一览
