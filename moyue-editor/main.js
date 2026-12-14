'use strict';
// 阅 (Yue) — Electron main process
const { app, BrowserWindow, Menu, ipcMain, dialog, shell, protocol, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const { Readable } = require('stream');
const { pathToFileURL } = require('url');
const { decodeBuffer, encodeText, canEncode } = require('./lib/encoding');
const fsu = require('./lib/fsutil');
const fonts = require('./lib/fonts');
const search = require('./lib/search');
const tools = require('./lib/tools');
const latex = require('./lib/latex');
const synctex = require('./lib/synctex');
const updater = require('./lib/updater');
const { Worker } = require('worker_threads');

// ---- PDF engine (MuPDF / qpdf / signing) in a worker thread
let engine = null, engineSeq = 0;
const enginePending = new Map();
function pdfEngine(op, args) {
  if (!engine) {
    // the worker file must be on the real disk when packaged (asar can't host ESM workers) → app.asar.unpacked
    const wp = path.join(ROOT, 'lib', 'pdfworker.mjs').replace(/app\.asar([\\/])/, 'app.asar.unpacked$1');
    engine = new Worker(wp);
    engine.on('message', ({ id, ok, result, error }) => { const p = enginePending.get(id); if (!p) return; enginePending.delete(id); ok ? p.resolve(result) : p.reject(new Error(error)); });
    engine.on('error', (e) => { for (const p of enginePending.values()) p.reject(e); enginePending.clear(); engine = null; });
    engine.on('exit', () => { for (const p of enginePending.values()) p.reject(new Error('PDF 引擎已退出')); enginePending.clear(); engine = null; });
  }
  const id = ++engineSeq;
  return new Promise((resolve, reject) => { enginePending.set(id, { resolve, reject }); engine.postMessage({ id, op, args }); });
}

// a minimal EPUB for the smoke test (mimetype first and stored, as the format requires)
function smokeEpub(title, body) {
  return require('./lib/zip').makeZip([
    { name: 'mimetype', data: 'application/epub+zip', store: true },
    { name: 'META-INF/container.xml', data: '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>' },
    { name: 'OEBPS/content.opf', data: `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${title}</dc:title><dc:identifier id="id">yue-smoke</dc:identifier><dc:language>en</dc:language></metadata><manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>` },
    { name: 'OEBPS/c1.xhtml', data: `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${title}</title></head><body>${body}</body></html>` },
  ]);
}

const APP_NAME = '阅';
const ROOT = __dirname;

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
  { scheme: 'mfile', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, bypassCSP: true } },
]);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.bmp': 'image/bmp', '.ico': 'image/x-icon',
  '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.gz': 'application/gzip',
  '.bcmap': 'application/octet-stream', '.pfb': 'application/octet-stream', '.icc': 'application/octet-stream', '.map': 'application/json',
  '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mkv': 'video/x-matroska', '.mov': 'video/quicktime', '.m4v': 'video/mp4',
  '.ogv': 'video/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.flac': 'audio/flac', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.opus': 'audio/opus',
  '.avif': 'image/avif', '.tif': 'image/tiff', '.tiff': 'image/tiff',
};

let mainWindow = null;
let pendingFiles = [];
let forceQuit = false;
const allowedFiles = new Set();

// ---------- single instance ----------
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
app.on('second-instance', (_e, argv) => {
  const files = filesFromArgv(argv.slice(1));
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
    if (files.length) mainWindow.webContents.send('open-files', files);
  }
});
// macOS: files opened from Finder / the Dock arrive as events, before or after the window exists
let initialFilesTaken = false;
app.on('open-file', (e, p) => {
  e.preventDefault();
  if (mainWindow && initialFilesTaken) { mainWindow.webContents.send('open-files', [p]); if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); }
  else pendingFiles.push(p);
});
function filesFromArgv(argv) {
  const out = [];
  for (const a of argv) {
    if (!a || a.startsWith('-')) continue;
    try {
      const p = path.resolve(a);
      if (p === process.execPath || p === path.resolve(ROOT) || p.endsWith('.asar')) continue;
      if (fs.existsSync(p)) out.push(p);
    } catch { /* ignore */ }
  }
  return out;
}

// ---------- Windows Explorer integration (per-user HKCU, no admin) ----------
const ASSOC_EXTS = ['pdf', 'txt', 'log', 'md', 'markdown', 'csv', 'tsv', 'ini', 'cfg', 'conf', 'json', 'yaml', 'yml', 'xml', 'html', 'htm',
  'py', 'c', 'h', 'cpp', 'hpp', 'cc', 'v', 'vh', 'sv', 'svh', 'vhd', 'vhdl', 'tcl', 'xdc', 'sdc', 'coe', 'mem', 'qsf', 'm', 'sh', 'bat', 'ps1', 'js', 'ts', 'tex',
  'docx', 'xlsx', 'png', 'jpg', 'jpeg', 'svg', 'epub', 'mobi', 'azw3', 'fb2', 'cbz'];
const PROGID = 'MoyueEditor.Document';
async function shellIntegration(register) {
  if (process.platform !== 'win32') return { ok: false, msg: '仅 Windows 支持' };
  const exe = process.execPath;
  const q = (x) => x.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const cmdLine = q(`"${exe}" "%1"`);
  const icon = q(`"${exe}",0`);
  const C = 'HKEY_CURRENT_USER\\Software\\Classes';
  const L = ['Windows Registry Editor Version 5.00', ''];
  if (register) {
    L.push(`[${C}\\*\\shell\\MoyueEditor]`, '@="用“阅”打开"', `"Icon"="${icon}"`, '');
    L.push(`[${C}\\*\\shell\\MoyueEditor\\command]`, `@="${cmdLine}"`, '');
    L.push(`[${C}\\Directory\\shell\\MoyueEditor]`, '@="用“阅”打开文件夹"', `"Icon"="${icon}"`, '');
    L.push(`[${C}\\Directory\\shell\\MoyueEditor\\command]`, `@="${cmdLine}"`, '');
    L.push(`[${C}\\${PROGID}]`, '@="“阅”文档"', '');
    L.push(`[${C}\\${PROGID}\\DefaultIcon]`, `@="${icon}"`, '');
    L.push(`[${C}\\${PROGID}\\shell\\open\\command]`, `@="${cmdLine}"`, '');
    L.push(`[${C}\\Applications\\MoyueEditor.exe]`, '"FriendlyAppName"="阅"', '');
    L.push(`[${C}\\Applications\\MoyueEditor.exe\\shell\\open\\command]`, `@="${cmdLine}"`, '');
    L.push(`[${C}\\Applications\\MoyueEditor.exe\\SupportedTypes]`, ...ASSOC_EXTS.map(e => `".${e}"=""`), '');
    for (const e of ASSOC_EXTS) L.push(`[${C}\\.${e}\\OpenWithProgids]`, `"${PROGID}"=""`, '');
  } else {
    L.push(`[-${C}\\*\\shell\\MoyueEditor]`, '', `[-${C}\\Directory\\shell\\MoyueEditor]`, '', `[-${C}\\${PROGID}]`, '', `[-${C}\\Applications\\MoyueEditor.exe]`, '');
    for (const e of ASSOC_EXTS) L.push(`[${C}\\.${e}\\OpenWithProgids]`, `"${PROGID}"=-`, '');
  }
  const tmp = path.join(os.tmpdir(), `moyue-${Date.now()}.reg`);
  await fsp.writeFile(tmp, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(L.join('\r\n'), 'utf16le')]));
  const { execFile } = require('child_process');
  return new Promise((resolve) => {
    execFile('reg', ['import', tmp], { windowsHide: true }, (err, _o, stderr) => {
      fsp.unlink(tmp).catch(() => {});
      resolve(err ? { ok: false, msg: String(stderr || err.message) } : { ok: true });
    });
  });
}
// installed copies: the installer owns the machine-wide entries; remove per-user leftovers of older versions /
// portable copies (extra "Open with" items, old 墨 icon on files) and refresh Explorer's name + icon caches
function installedHere() { return process.platform === 'win32' && fs.existsSync(path.join(path.dirname(process.execPath), 'Uninstall MoyueEditor.exe')); }
function cleanShellLeftovers() {
  if (!installedHere()) return Promise.resolve({ ok: false, msg: '仅安装版可用' });
  const { execFile } = require('child_process');
  const run = (cmd, args) => new Promise((res) => execFile(cmd, args, { windowsHide: true }, () => res()));
  const C = 'HKCU\\Software\\Classes';
  const jobs = [`${C}\\*\\shell\\MoyueEditor`, `${C}\\Directory\\shell\\MoyueEditor`, `${C}\\${PROGID}`, `${C}\\Applications\\MoyueEditor.exe`]
    .map(k => run('reg', ['delete', k, '/f']));
  for (const e of ASSOC_EXTS) jobs.push(run('reg', ['delete', `${C}\\.${e}\\OpenWithProgids`, '/v', PROGID, '/f']));
  const mui = `${C}\\Local Settings\\Software\\Microsoft\\Windows\\Shell\\MuiCache`;
  jobs.push(run('reg', ['delete', mui, '/v', process.execPath + '.FriendlyAppName', '/f']), run('reg', ['delete', mui, '/v', process.execPath + '.ApplicationCompany', '/f']));
  return Promise.all(jobs).then(() => run(path.join(process.env.WINDIR || 'C:\\Windows', 'System32', 'ie4uinit.exe'), ['-show'])).then(() => ({ ok: true }));
}
async function repairShell() {
  const r = await cleanShellLeftovers();
  dialog.showMessageBox(mainWindow, { type: r.ok ? 'info' : 'error', title: APP_NAME, message: r.ok ? '已修复文件图标和“打开方式”' : '操作失败',
    detail: r.ok ? '已清除旧版本 / 免安装版留下的重复条目，并刷新了图标缓存。文件图标如果还没变，注销或重启一次电脑即可。' : r.msg });
}
async function registerShell(on) {
  const r = await shellIntegration(on);
  dialog.showMessageBox(mainWindow, {
    type: r.ok ? 'info' : 'error', title: APP_NAME,
    message: r.ok ? (on ? '已添加到资源管理器' : '已从资源管理器移除') : '操作失败',
    detail: r.ok ? (on ? '现在可以在任意文件上右键选择“用“阅”打开”，或在“打开方式”中选择阅（勾选“始终使用此应用”即可设为默认程序）。\n\n如果之后移动了程序所在文件夹，请重新执行一次。' : '右键菜单与打开方式中的阅条目已删除。') : r.msg,
  });
}

// ---------- window ----------
function createWindow() {
  const state = loadWindowState();
  mainWindow = new BrowserWindow({
    width: state.width || 1440, height: state.height || 920, x: state.x, y: state.y, minWidth: 720, minHeight: 480,
    title: APP_NAME, backgroundColor: nativeTheme.shouldUseDarkColors ? '#1e1f22' : '#ffffff', show: false,
    icon: path.join(ROOT, 'build', 'icon.png'),
    webPreferences: { preload: path.join(ROOT, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false, spellcheck: true },
  });
  if (process.platform !== 'darwin') mainWindow.setMenuBarVisibility(false);
  if (state.maximized) mainWindow.maximize();
  mainWindow.once('ready-to-show', () => mainWindow.show());
  // full screen hides the menu bar: tell the page so it can offer a way back (Esc, a button at the top edge)
  mainWindow.on('enter-full-screen', () => mainWindow.webContents.send('fullscreen', true));
  mainWindow.on('leave-full-screen', () => mainWindow.webContents.send('fullscreen', false));
  // spell checking (PDF text boxes, form inputs): only English is checked; Chinese is ignored by the checker
  try { if (process.platform !== 'darwin') mainWindow.webContents.session.setSpellCheckerLanguages(['en-US']); } catch { /* unsupported */ }
  mainWindow.webContents.on('context-menu', (_e, params) => {
    if (!params.misspelledWord) return;
    const wc = mainWindow.webContents;
    const items = params.dictionarySuggestions.slice(0, 6).map(w => ({ label: w, click: () => wc.replaceMisspelling(w) }));
    if (!items.length) items.push({ label: '（无拼写建议）', enabled: false });
    items.push({ type: 'separator' }, { label: `添加“${params.misspelledWord}”到词典`, click: () => wc.session.addWordToSpellCheckerDictionary(params.misspelledWord) });
    Menu.buildFromTemplate(items).popup({ window: mainWindow });
  });
  mainWindow.loadURL('app://moyue/app/index.html');
  mainWindow.on('close', (e) => {
    saveWindowState();
    if (forceQuit) return;
    e.preventDefault();
    mainWindow.webContents.send('before-close');
  });
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });
  buildMenu({});
}
const winStateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadWindowState() { try { return JSON.parse(fs.readFileSync(winStateFile(), 'utf8')); } catch { return {}; } }
function saveWindowState() {
  if (!mainWindow) return;
  try { fs.writeFileSync(winStateFile(), JSON.stringify({ ...mainWindow.getNormalBounds(), maximized: mainWindow.isMaximized() })); } catch { /* ignore */ }
}

// ---------- menu ----------
let menuState = { recent: [], wordWrap: false, minimap: true, whitespace: false, sidebar: true, theme: 'dark', stickyScroll: true, lintOnSave: true };
function cmd(id, extra) { return () => mainWindow && mainWindow.webContents.send('menu', id, extra); }
// "local" shortcuts are shown in the menu but left to the page, so Monaco / the PDF view handle the keystroke
function item(label, id, accel, opts = {}) {
  const o = { label, click: cmd(id, opts.arg) };
  if (accel) { o.accelerator = accel; if (opts.local) o.registerAccelerator = false; }
  if (opts.type) { o.type = opts.type; o.checked = !!opts.checked; }
  return o;
}
function buildMenu(state) {
  menuState = { ...menuState, ...state };
  const s = menuState;
  const encs = [
    ['UTF-8', 'utf-8'], ['UTF-8 带 BOM', 'utf-8-bom'], ['GB18030 / GBK（简体中文）', 'gb18030'], ['Big5（繁体中文）', 'big5'],
    ['UTF-16 LE', 'utf-16le'], ['UTF-16 BE', 'utf-16be'], ['Shift_JIS（日文）', 'shift_jis'], ['EUC-KR（韩文）', 'euc-kr'],
    ['Windows-1252（西欧）', 'windows-1252'], ['ISO-8859-1', 'iso-8859-1'],
  ];
  const isWin = process.platform === 'win32', isMac = process.platform === 'darwin';
  const template = [
    // macOS: the first menu is the application menu
    ...(isMac ? [{ label: '阅', submenu: [
      item('关于“阅”', 'about'), { type: 'separator' },
      item('设置…', 'settings', 'Cmd+,'), item('检查更新…', 'checkUpdate'), { type: 'separator' },
      { role: 'services', label: '服务' }, { type: 'separator' },
      { role: 'hide', label: '隐藏“阅”' }, { role: 'hideOthers', label: '隐藏其他' }, { role: 'unhide', label: '全部显示' }, { type: 'separator' },
      { role: 'quit', label: '退出“阅”' },
    ] }] : []),
    { label: '文件(&F)', submenu: [
      item('新建', 'new', 'CmdOrCtrl+N'),
      item('新建 LaTeX 文档…', 'latexNew'),
      item('打开文件…', 'open', 'CmdOrCtrl+O'),
      item('打开文件夹…', 'openFolder', 'CmdOrCtrl+Alt+O'),
      item('书架（电子书 / 小说）', 'openShelf'),
      { label: '最近打开', submenu: s.recent.length ? [
        ...s.recent.slice(0, 15).map(p => ({ label: p, click: cmd('openPath', p) })),
        { type: 'separator' }, item('清除最近记录', 'clearRecent'),
      ] : [{ label: '（空）', enabled: false }] },
      item('重新打开关闭的标签页', 'reopenClosed', 'CmdOrCtrl+Shift+T'),
      { type: 'separator' },
      item('保存', 'save', 'CmdOrCtrl+S'),
      item('另存为…', 'saveAs', 'CmdOrCtrl+Shift+S'),
      item('全部保存', 'saveAll', 'CmdOrCtrl+Alt+S'),
      { type: 'separator' },
      item('打印…', 'print', 'CmdOrCtrl+Alt+P', { local: true }),
      item('导出为 PDF…（Markdown / 文本）', 'exportPdf'),
      item('导出为 HTML…（Markdown）', 'exportHtml'),
      { type: 'separator' },
      item('与已保存版本比较', 'diffSaved'),
      item('比较两个文件…', 'diffPick'),
      { type: 'separator' },
      item('在资源管理器中显示', 'reveal'),
      item('用系统默认程序打开', 'openExternal'),
      item('重新从磁盘加载', 'reload'),
      { type: 'separator' },
      item('关闭标签页', 'closeTab', 'CmdOrCtrl+W'),
      item('关闭全部标签页', 'closeAll', 'CmdOrCtrl+Shift+W'),
      { type: 'separator' },
      { label: '退出', accelerator: 'Alt+F4', click: () => mainWindow && mainWindow.close() },
    ] },
    { label: '编辑(&E)', submenu: [
      item('撤销', 'undo', 'CmdOrCtrl+Z', { local: true }),
      item('重做', 'redo', 'CmdOrCtrl+Y', { local: true }),
      { type: 'separator' },
      { label: '剪切', role: 'cut' }, { label: '复制', role: 'copy' }, { label: '粘贴', role: 'paste' },
      item('全选', 'selectAll', 'CmdOrCtrl+A', { local: true }),
      { type: 'separator' },
      item('查找', 'find', 'CmdOrCtrl+F', { local: true }),
      item('替换', 'replace', 'CmdOrCtrl+H', { local: true }),
      item('在文件中查找 / 替换', 'findInFiles', 'CmdOrCtrl+Shift+F', { local: true }),
      item('转到行…', 'gotoLine', 'CmdOrCtrl+G', { local: true }),
      item('转到符号…', 'gotoSymbol', 'CmdOrCtrl+Shift+O', { local: true }),
      item('快速打开…', 'quickOpen', 'CmdOrCtrl+P', { local: true }),
      item('编辑器命令面板…', 'commandPalette', 'F1', { local: true }),
      { type: 'separator' },
      item('切换行注释', 'toggleComment', 'CmdOrCtrl+/', { local: true }),
      item('切换块注释', 'blockComment', 'Shift+Alt+A', { local: true }),
      item('格式化文档', 'format', 'Shift+Alt+F', { local: true }),
      { label: '行操作', submenu: [
        item('复制当前行（向下）', 'copyLineDown', 'Shift+Alt+Down', { local: true }),
        item('上移行', 'moveLineUp', 'Alt+Up', { local: true }),
        item('下移行', 'moveLineDown', 'Alt+Down', { local: true }),
        item('删除行', 'deleteLine', 'CmdOrCtrl+Shift+K', { local: true }),
        item('合并行', 'joinLines'), item('升序排列行', 'sortAsc'), item('降序排列行', 'sortDesc'),
        item('删除重复行', 'dedupLines'), item('删除空行', 'removeEmptyLines'), item('去除行尾空格', 'trimTrailing'),
      ] },
      { label: '大小写', submenu: [item('转为大写', 'upper'), item('转为小写', 'lower'), item('首字母大写', 'title')] },
      { label: '缩进', submenu: [
        item('缩进转换为空格', 'indentToSpaces'), item('缩进转换为 Tab', 'indentToTabs'), item('根据内容检测缩进', 'detectIndent'),
        { type: 'separator' },
        item('缩进宽度 2', 'tabSize', null, { arg: 2 }), item('缩进宽度 4', 'tabSize', null, { arg: 4 }), item('缩进宽度 8', 'tabSize', null, { arg: 8 }),
      ] },
      item('列（块）选择：Shift+Alt+拖动', 'columnHint'),
      { type: 'separator' },
      item('插入日期时间', 'insertDate', 'F5', { local: true }),
    ] },
    { label: '视图(&V)', submenu: [
      item('侧边栏', 'toggleSidebar', 'CmdOrCtrl+B', { type: 'checkbox', checked: s.sidebar }),
      item('资源管理器', 'sidePanel', 'CmdOrCtrl+Shift+E', { arg: 'files' }),
      item('搜索', 'sidePanel', null, { arg: 'search' }),
      item('大纲', 'sidePanel', null, { arg: 'outline' }),
      { type: 'separator' },
      item('向右拆分（左右两个文件）', 'splitRight', 'CmdOrCtrl+\\', { local: true }),
      item('向下拆分（上下两个文件）', 'splitDown'),
      item('把当前文件移到另一侧', 'moveToOtherGroup'),
      item('切换到另一侧', 'focusOtherGroup'),
      item('切换左右 / 上下排列', 'flipSplit'),
      item('合并为一组', 'closeSplit'),
      { type: 'separator' },
      item('阅读模式（TXT / Markdown）', 'readMode', 'CmdOrCtrl+Alt+R'),
      item('自动换行', 'toggleWrap', 'Alt+Z', { type: 'checkbox', checked: s.wordWrap }),
      item('显示空白字符', 'toggleWhitespace', null, { type: 'checkbox', checked: s.whitespace }),
      item('小地图', 'toggleMinimap', null, { type: 'checkbox', checked: s.minimap }),
      item('粘性滚动（显示当前作用域）', 'toggleSticky', null, { type: 'checkbox', checked: s.stickyScroll }),
      { type: 'separator' },
      item('放大编辑器文字', 'zoomIn', 'CmdOrCtrl+=', { local: true }),
      item('缩小编辑器文字', 'zoomOut', 'CmdOrCtrl+-', { local: true }),
      item('重置缩放', 'zoomReset', 'CmdOrCtrl+0', { local: true }),
      { label: '界面缩放（顶部栏、侧边栏、标签…）', submenu: [
        item('放大界面', 'uiZoomIn', 'CmdOrCtrl+Shift+=', { local: true }),
        item('缩小界面', 'uiZoomOut', 'CmdOrCtrl+Shift+-', { local: true }),
        item('恢复 100%', 'uiZoomReset'),
      ] },
      { type: 'separator' },
      { label: '主题', submenu: [
        item('选择主题…（预览）', 'themePicker'),
        { type: 'separator' },
        item('跟随系统', 'theme', null, { arg: 'system', type: 'radio', checked: s.theme === 'system' }),
        ...['深色', '浅色', '高对比度'].flatMap((g, gi) => [
          ...(gi ? [{ type: 'separator' }] : []),
          ...(s.themes || [{ id: 'dark', name: '深色', group: '深色' }, { id: 'light', name: '浅色', group: '浅色' }, { id: 'hc', name: '高对比度', group: '高对比度' }])
            .filter(t => t.group === g).map(t => item(t.name, 'theme', null, { arg: t.id, type: 'radio', checked: s.theme === t.id })),
        ]),
      ] },
      item('Markdown / CSV：编辑 / 分屏 / 预览', 'mdCycle', 'CmdOrCtrl+Shift+V'),
      item('设置…', 'settings', 'CmdOrCtrl+,'),
      { type: 'separator' },
      { label: '全屏（F11 / Esc 退出）', accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11', click: () => mainWindow && mainWindow.setFullScreen(!mainWindow.isFullScreen()) },
      { label: '开发者工具', role: 'toggleDevTools' },
    ] },
    { label: '编码(&N)', submenu: [
      { label: '使用编码重新打开', submenu: encs.filter(e => e[1] !== 'utf-8-bom').map(([l, v]) => item(l, 'reopenEnc', null, { arg: v })) },
      { label: '转换为编码（保存时生效）', submenu: encs.map(([l, v]) => item(l, 'setEnc', null, { arg: v })) },
      { type: 'separator' },
      item('换行符：Windows (CRLF)', 'eol', null, { arg: 'CRLF' }),
      item('换行符：Unix (LF)', 'eol', null, { arg: 'LF' }),
    ] },
    { label: '语言(&L)', submenu: [
      item('选择语言模式…', 'pickLanguage'),
      { type: 'separator' },
      ...[['纯文本', 'plaintext'], ['Markdown', 'markdown'], ['Python', 'python'], ['C', 'c'], ['C++', 'cpp'],
        ['Verilog', 'verilog'], ['SystemVerilog', 'systemverilog'], ['VHDL', 'vhdl'], ['Tcl / XDC', 'tcl'], ['COE / MEM', 'coe'],
        ['Intel HEX', 'ihex'], ['Quartus QSF', 'qsf'], ['链接脚本 (ld)', 'ld'], ['CSV', 'csv'],
        ['JavaScript', 'javascript'], ['TypeScript', 'typescript'], ['JSON', 'json'], ['HTML', 'html'], ['XML', 'xml'],
        ['YAML', 'yaml'], ['Shell', 'shell'], ['批处理 (bat)', 'bat'], ['PowerShell', 'powershell'], ['MATLAB', 'matlab'],
        ['LaTeX', 'latex'], ['Makefile', 'makefile'], ['日志 (log)', 'log'], ['INI / 配置', 'ini'], ['SQL', 'sql']]
        .map(([l, v]) => item(l, 'setLanguage', null, { arg: v })),
    ] },
    { label: '工具(&T)', submenu: [
      item('语法检查（当前文件）', 'lintNow', 'F8', { local: true }),
      item('保存时自动语法检查', 'toggleLint', null, { type: 'checkbox', checked: s.lintOnSave }),
      item('检测可用的外部工具…', 'toolsInfo'),
      { type: 'separator' },
      item('从模块声明生成例化模板', 'instantiate', 'CmdOrCtrl+Alt+I', { local: true }),
      item('Markdown：粘贴剪贴板图片', 'pasteImage', null),
      item('自动生成目录（Markdown 插入目录 / PDF 智能书签）', 'mdToc', 'CmdOrCtrl+Alt+T'),
      { label: 'LaTeX', submenu: [
        item('编译', 'latexCompile', 'CmdOrCtrl+Alt+B'),
        item('停止编译', 'latexStop'),
        item('定位到 PDF（SyncTeX）', 'latexSync', 'CmdOrCtrl+Alt+J'),
        item('问题和日志', 'latexLog', 'CmdOrCtrl+Alt+L'),
        { type: 'separator' },
        item('新建 LaTeX 文档…', 'latexNew'),
        item('字数统计', 'latexWordCount'),
        item('清理辅助文件', 'latexClean'),
      ] },
    ] },
    { label: '帮助(&H)', submenu: [
      { label: '修复文件图标和“打开方式”（清除重复条目）', visible: isWin && installedHere(), click: () => repairShell() },
      { label: '添加到资源管理器右键菜单和“打开方式”', visible: isWin && !installedHere(), click: () => registerShell(true) },
      { label: '从资源管理器移除', visible: isWin && !installedHere(), click: () => registerShell(false) },
      { type: 'separator', visible: isWin },
      item('快捷键一览', 'shortcuts'),
      { type: 'separator' },
      item('检查更新…', 'checkUpdate'),
      ...(isWin ? [item('从安装包更新…', 'updateFromFile')] : []),
      item('更新设置…', 'updateSettings'),
      { type: 'separator' },
      item('关于“阅”', 'about'),
    ] },
  ];
  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
  sendMenuModel(menu);
}

// ---------- in-window menu bar (Windows / Linux) ----------
// The native menu bar is drawn by the OS: it ignores the theme and the interface zoom. The page draws its own
// from this model instead; clicks come back as ids and run the real MenuItem, so roles and accelerators behave the same.
let menuItemsById = new Map(), menuModel = [];
const useInAppMenu = () => process.platform !== 'darwin' && menuState.nativeMenu !== true;
function accelLabel(a) {
  if (!a) return '';
  return String(a).replace(/CmdOrCtrl|CommandOrControl/g, 'Ctrl').replace(/Plus/g, '+').replace(/Escape/g, 'Esc');
}
function sendMenuModel(menu) {
  menuItemsById = new Map();
  let n = 0;
  const walk = (items) => items.filter(it => it.visible !== false).map((it) => {
    if (it.type === 'separator') return { sep: true };
    const id = 'm' + (++n);
    menuItemsById.set(id, it);
    const o = { id, label: it.label, enabled: it.enabled !== false };
    if (it.type === 'checkbox' || it.type === 'radio') { o.type = it.type; o.checked = !!it.checked; }
    if (it.accelerator) o.accel = accelLabel(it.accelerator);
    if (it.submenu) o.submenu = walk(it.submenu.items);
    return o;
  });
  menuModel = walk(menu.items);
  // drop separators at the edges or doubled (left behind by hidden items)
  const tidy = (list) => list.filter((x, i, a) => !(x.sep && (i === 0 || i === a.length - 1 || a[i - 1].sep))).map(x => (x.submenu ? { ...x, submenu: tidy(x.submenu) } : x));
  menuModel = tidy(menuModel);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('menu:model', { items: menuModel, inApp: useInAppMenu() });
    if (process.platform !== 'darwin') mainWindow.setMenuBarVisibility(!useInAppMenu());
  }
}

// ---------- protocols ----------
function rangeResponse(file, req) {
  return fsp.stat(file).then((st) => {
    const mime = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.get('range');
    const base = { 'content-type': mime, 'accept-ranges': 'bytes', 'cache-control': 'no-store' };
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      let start = m && m[1] ? Number(m[1]) : 0;
      let end = m && m[2] ? Number(m[2]) : st.size - 1;
      if (m && !m[1] && m[2]) { start = Math.max(0, st.size - Number(m[2])); end = st.size - 1; }
      end = Math.min(end, st.size - 1);
      if (start > end || start >= st.size) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${st.size}` } });
      const stream = Readable.toWeb(fs.createReadStream(file, { start, end }));
      return new Response(stream, { status: 206, headers: { ...base, 'content-length': String(end - start + 1), 'content-range': `bytes ${start}-${end}/${st.size}` } });
    }
    return new Response(Readable.toWeb(fs.createReadStream(file)), { status: 200, headers: { ...base, 'content-length': String(st.size) } });
  });
}
function registerProtocols() {
  protocol.handle('app', async (req) => {
    const u = new URL(req.url);
    let rel = decodeURIComponent(u.pathname);
    // the embedded 墨阅 reader runs on its own origin (app://reader), isolated from the editor's storage and preload API
    if (u.host === 'reader') rel = '/app/reader' + (rel === '/' ? '/index.html' : rel);
    else if (rel.startsWith('/app/reader/')) return new Response('forbidden', { status: 403 });
    // OCR language data lives in per-language npm packages; expose them under one folder
    const td = /^\/tessdata\/([A-Za-z0-9_\-]+)\.traineddata\.gz$/.exec(rel);
    if (td) {
      rel = `/node_modules/@tesseract.js-data/${td[1]}/4.0.0_best_int/${td[1]}.traineddata.gz`;
      // languages the user added live in userData/tessdata
      const user = path.join(app.getPath('userData'), 'tessdata', td[1] + '.traineddata.gz');
      if (!fs.existsSync(path.join(ROOT, rel)) && fs.existsSync(user)) {
        try { return new Response(await fsp.readFile(user), { headers: { 'content-type': 'application/gzip' } }); } catch { return new Response('not found', { status: 404 }); }
      }
    }
    const full = path.normalize(path.join(ROOT, rel));
    if (!full.startsWith(path.normalize(ROOT))) return new Response('forbidden', { status: 403 });
    try {
      const data = await fsp.readFile(full);
      return new Response(data, { headers: { 'content-type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' } });
    } catch { return new Response('not found', { status: 404 }); }
  });
  // files the user opened (images, media, large PDFs): streamed with HTTP range support
  protocol.handle('mfile', async (req) => {
    const p = new URL(req.url).searchParams.get('p');
    if (!p || !allowedFiles.has(p)) return new Response('forbidden', { status: 403 });
    try { return await rangeResponse(p, req); } catch { return new Response('not found', { status: 404 }); }
  });
}

// ---------- IPC ----------
const toU8 = (buf) => new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
function registerIpc() {
  const userData = app.getPath('userData');
  fsu.initBackups(userData);
  fonts.initFontCache(userData);
  const notifyChange = (p, mtime) => mainWindow && mainWindow.webContents.send('file-changed', p, mtime);

  ipcMain.handle('dlg:open', async (_e, opts = {}) => {
    const props = opts.folder ? ['openDirectory'] : ['openFile', ...(opts.single ? [] : ['multiSelections'])];
    const r = await dialog.showOpenDialog(mainWindow, { properties: props, filters: opts.filters, defaultPath: opts.defaultPath, title: opts.title });
    return r.canceled ? [] : r.filePaths;
  });
  ipcMain.handle('dlg:save', async (_e, opts = {}) => {
    const r = await dialog.showSaveDialog(mainWindow, { defaultPath: opts.defaultPath, filters: opts.filters, title: opts.title });
    return r.canceled ? null : r.filePath;
  });
  ipcMain.handle('dlg:message', async (_e, opts) => (await dialog.showMessageBox(mainWindow, { noLink: true, ...opts })).response);
  ipcMain.handle('fs:stat', async (_e, p) => {
    try { const s = await fsp.stat(p); let ro = false; try { await fsp.access(p, fs.constants.W_OK); } catch { ro = true; } return { size: s.size, mtime: s.mtimeMs, isDir: s.isDirectory(), readOnly: ro }; } catch { return null; }
  });
  ipcMain.handle('fs:readText', async (_e, p, forced) => {
    const buf = await fsp.readFile(p);
    const st = await fsp.stat(p);
    const r = decodeBuffer(buf, forced ? (forced === 'utf-8-bom' ? 'utf-8' : forced) : null);
    return { ...r, size: st.size, mtime: st.mtimeMs };
  });
  ipcMain.handle('fs:readBinary', async (_e, p) => {
    const buf = await fsp.readFile(p);
    const st = await fsp.stat(p);
    return { data: toU8(buf), mtime: st.mtimeMs, size: st.size };
  });
  ipcMain.handle('fs:writeText', async (_e, p, text, encoding, bom) => {
    const st = await fsu.writeAtomic(p, encodeText(text, encoding, bom));
    return { mtime: st.mtimeMs, size: st.size };
  });
  ipcMain.handle('fs:canEncode', (_e, text, encoding) => canEncode(text, encoding));
  // append-only write: incremental PDF updates of very large files
  ipcMain.handle('fs:appendBinary', async (_e, p, data, expectSize) => {
    const st0 = await fsp.stat(p);
    if (expectSize != null && st0.size !== expectSize) throw new Error('文件在磁盘上已改变，取消追加写入');
    await fsp.appendFile(p, Buffer.from(data));
    const st = await fsp.stat(p);
    return { mtime: st.mtimeMs, size: st.size };
  });
  ipcMain.handle('ocr:addLang', async (_e, src) => {
    const zlib = require('zlib');
    let buf = await fsp.readFile(src);
    const name = path.basename(src).replace(/\.traineddata(\.gz)?$/i, '').replace(/[^A-Za-z0-9_\-]/g, '_');
    if (!(buf[0] === 0x1f && buf[1] === 0x8b)) buf = zlib.gzipSync(buf);
    const dir = path.join(app.getPath('userData'), 'tessdata');
    await fsp.mkdir(dir, { recursive: true });
    await fsp.writeFile(path.join(dir, name + '.traineddata.gz'), buf);
    return name;
  });
  ipcMain.handle('ocr:userLangs', async () => {
    try { return (await fsp.readdir(path.join(app.getPath('userData'), 'tessdata'))).filter(f => f.endsWith('.traineddata.gz')).map(f => f.replace('.traineddata.gz', '')); } catch { return []; }
  });
  // entries: [{ name, data }] → one ZIP file (used by "split PDF → ZIP")
  ipcMain.handle('fs:writeZip', async (_e, p, entries) => {
    const buf = require('./lib/zip').makeZip(entries.map(e => ({ name: e.name, data: Buffer.from(e.data) })));
    const st = await fsu.writeAtomic(p, buf);
    return { mtime: st.mtimeMs, size: st.size };
  });
  ipcMain.handle('fs:writeBinary', async (_e, p, data) => {
    const st = await fsu.writeAtomic(p, Buffer.from(data));
    return { mtime: st.mtimeMs, size: st.size };
  });
  ipcMain.handle('fs:readDir', async (_e, dir) => {
    const ents = await fsp.readdir(dir, { withFileTypes: true });
    return ents
      .filter(e => !['.git', '$RECYCLE.BIN', 'System Volume Information'].includes(e.name) && !e.name.endsWith('.moyue-tmp'))
      .map(e => ({ name: e.name, path: path.join(dir, e.name), isDir: e.isDirectory() }))
      .sort((a, b) => (b.isDir - a.isDir) || a.name.localeCompare(b.name, 'zh-CN', { numeric: true, sensitivity: 'base' }));
  });
  ipcMain.handle('fs:readTextSmall', async (_e, p) => { try { return await fsp.readFile(p, 'utf8'); } catch { return null; } });
  ipcMain.handle('fs:create', async (_e, p, isDir) => {
    if (fs.existsSync(p)) throw new Error('已存在同名文件或文件夹');
    if (isDir) await fsp.mkdir(p, { recursive: true }); else await fsp.writeFile(p, '');
    return true;
  });
  ipcMain.handle('fs:rename', async (_e, from, to) => {
    if (fs.existsSync(to)) throw new Error('目标已存在：' + path.basename(to));
    await fsp.rename(from, to); return true;
  });
  ipcMain.handle('fs:trash', async (_e, p) => { await shell.trashItem(p); return true; });
  ipcMain.handle('fs:mkdirp', async (_e, p) => { await fsp.mkdir(p, { recursive: true }); return true; });
  ipcMain.handle('fs:watch', (_e, p) => { fsu.watchFile(p, notifyChange); return true; });
  ipcMain.handle('fs:unwatch', (_e, p) => { fsu.unwatchFile(p); return true; });
  ipcMain.handle('fs:watchDir', (_e, d) => { fsu.watchDir(d, (dir) => mainWindow && mainWindow.webContents.send('dir-changed', dir)); return true; });
  ipcMain.handle('media:allow', (_e, p) => { allowedFiles.add(p); return 'mfile://local/?p=' + encodeURIComponent(p); });
  ipcMain.handle('font:list', () => fonts.listFonts());
  ipcMain.handle('pdf:engine', (_e, op, args) => pdfEngine(op, args));
  // LaTeX: compile with the built-in Tectonic or the system TeX, SyncTeX lookups, cleaning build files
  ipcMain.handle('latex:engines', (_e, refresh) => latex.engines(refresh));
  ipcMain.handle('latex:compile', (e, opts) => latex.compile({ ...opts, onOutput: (s) => { if (!e.sender.isDestroyed()) e.sender.send('latex:output', s); } }));
  ipcMain.handle('latex:stop', () => latex.stop());
  ipcMain.handle('latex:clean', (_e, file) => latex.clean(file));
  ipcMain.handle('latex:root', (_e, file, text) => latex.findRoot(file, text));
  ipcMain.handle('latex:forward', (_e, pdf, file, line) => synctex.forward(pdf, file, line));
  ipcMain.handle('latex:inverse', (_e, pdf, page, x, y) => synctex.inverse(pdf, page, x, y));
  ipcMain.handle('win:fullscreen', (_e, on) => { if (mainWindow) mainWindow.setFullScreen(!!on); });
  ipcMain.handle('font:face', async (_e, fontPath) => toU8(await fonts.loadFontBuffer(fontPath)));
  ipcMain.handle('font:subset', async (_e, fontPath, text) => toU8(await fonts.subsetFont(fontPath, text)));
  ipcMain.handle('search:find', (_e, q) => search.findInFiles(q, buildIgnore(q.root, q.useGitignore)));
  ipcMain.handle('fs:listFiles', (_e, root, max, useIg) => search.listFiles(root, max, buildIgnore(root, useIg)));
  ipcMain.handle('search:replace', (_e, q, paths) => search.replaceInFiles(q, paths));
  ipcMain.handle('large:read', (_e, p, offset, length, enc) => search.readChunk(p, offset, length, enc));
  ipcMain.handle('large:search', (_e, p, q) => search.searchLarge(p, q));
  ipcMain.handle('tools:lint', (_e, p, lang, text) => tools.lint(p, lang, text));
  ipcMain.handle('tools:format', (_e, lang, text, opts) => tools.format(lang, text, opts));
  ipcMain.handle('tools:available', () => tools.available());
  ipcMain.handle('backup:write', (_e, id, obj) => fsu.writeBackup(id, obj));
  ipcMain.handle('backup:delete', (_e, id) => fsu.deleteBackup(id));
  ipcMain.handle('backup:list', () => fsu.listBackups());
  ipcMain.handle('gitignore:get', (_e, root) => { const ig = buildIgnore(root, true); return ig ? ig.patterns : []; });
  ipcMain.handle('shell:openPath', (_e, p) => shell.openPath(p));
  ipcMain.handle('shell:reveal', (_e, p) => shell.showItemInFolder(p));
  ipcMain.handle('shell:external', (_e, url) => { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); });
  ipcMain.handle('app:initialFiles', () => { const f = pendingFiles; pendingFiles = []; initialFilesTaken = true; return f; });
  ipcMain.handle('app:info', () => ({ version: app.getVersion(), platform: process.platform, electron: process.versions.electron, home: os.homedir(), userData }));
  ipcMain.on('app:setTitle', (_e, t) => { if (mainWindow) mainWindow.setTitle(t ? `${t} - ${APP_NAME}` : APP_NAME); });
  ipcMain.on('app:menuState', (_e, st) => buildMenu(st));
  ipcMain.handle('menu:get', () => ({ items: menuModel, inApp: useInAppMenu() }));
  ipcMain.on('menu:invoke', (_e, id) => {
    const it = menuItemsById.get(id);
    if (!it || !it.enabled) return;
    try { it.click(undefined, mainWindow, mainWindow.webContents); } catch (e) { console.error('menu', e); }
  });
  ipcMain.on('app:theme', (_e, src) => { nativeTheme.themeSource = src === 'light' ? 'light' : src === 'system' ? 'system' : 'dark'; });
  ipcMain.handle('app:systemDark', () => nativeTheme.shouldUseDarkColors);
  nativeTheme.on('updated', () => mainWindow && mainWindow.webContents.send('system-theme', nativeTheme.shouldUseDarkColors));
  ipcMain.on('app:closeConfirmed', () => { forceQuit = true; if (mainWindow) mainWindow.close(); });
  // ---- updates
  ipcMain.handle('update:check', () => updater.check());
  ipcMain.handle('update:download', (e, info) => updater.download(info, (p) => { if (!e.sender.isDestroyed()) e.sender.send('update:progress', p); if (mainWindow) mainWindow.setProgressBar(p.total ? p.received / p.total : 2); }).finally(() => mainWindow && mainWindow.setProgressBar(-1)));
  ipcMain.handle('update:install', async (_e, file) => { const r = await updater.install(file); if (r.mode !== 'manual') { forceQuit = true; setTimeout(() => app.quit(), 300); } return r; });
  ipcMain.handle('update:config', (_e, patch) => (patch ? updater.setConfig(patch) : updater.getConfig()));
  ipcMain.handle('update:info', () => ({ installed: updater.isInstalled(), dir: updater.installDir(), version: app.getVersion(), platform: process.platform }));
  ipcMain.handle('export:pdf', async (_e, html, opts = {}) => withHtmlWindow(html, opts.baseDir, async (win) => {
    const pdf = await win.webContents.printToPDF({ printBackground: true, pageSize: opts.pageSize || 'A4', margins: { top: 0.6, bottom: 0.6, left: 0.6, right: 0.6 }, displayHeaderFooter: !!opts.pageNumbers,
      headerTemplate: '<span></span>', footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#888"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
    return toU8(pdf);
  }));
  ipcMain.handle('print:html', async (_e, html, opts = {}) => withHtmlWindow(html, opts.baseDir, (win) => new Promise((resolve) => {
    const po = { silent: false, printBackground: true, deviceName: '' };
    if (opts.duplexMode) po.duplexMode = opts.duplexMode;
    if (opts.copies) po.copies = opts.copies;
    if (opts.pagesPerSheet) po.pagesPerSheet = opts.pagesPerSheet;
    if (opts.landscape) po.landscape = true;
    if (opts.color === false) po.color = false;
    if (opts.margins) po.margins = opts.margins;
    win.webContents.print(po, (ok, reason) => resolve({ ok, reason }));
  })));
}

// Render an HTML string in a hidden window. The temp file is written next to the source document
// (baseDir) when possible, so relative image paths in Markdown keep working; otherwise a <base> tag is used.
async function withHtmlWindow(html, baseDir, fn) {
  const win = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true } });
  let tmp = path.join(os.tmpdir(), `moyue-export-${Date.now()}.html`);
  if (baseDir && fs.existsSync(baseDir)) {
    const href = pathToFileURL(baseDir.endsWith(path.sep) ? baseDir : baseDir + path.sep).href;
    html = html.replace(/<head>/i, `<head><base href="${href}">`);
  }
  await fsp.writeFile(tmp, html, 'utf8');
  try { await win.loadFile(tmp); await new Promise(r => setTimeout(r, 300)); return await fn(win); }
  finally { win.destroy(); fsp.unlink(tmp).catch(() => {}); }
}

// minimal .gitignore support (root file only; *, **, ?, trailing /, leading /, ! negation)
function buildIgnore(root, enabled) {
  if (!enabled || !root) return null;
  let txt; try { txt = fs.readFileSync(path.join(root, '.gitignore'), 'utf8'); } catch { return null; }
  const rules = [];
  for (let line of txt.split(/\r?\n/)) {
    line = line.trim(); if (!line || line.startsWith('#')) continue;
    const neg = line.startsWith('!'); if (neg) line = line.slice(1);
    const dirOnly = line.endsWith('/'); if (dirOnly) line = line.slice(0, -1);
    const anchored = line.startsWith('/') || line.includes('/'); line = line.replace(/^\//, '');
    const re = line.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '(?:.*/)?').replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]');
    rules.push({ neg, dirOnly, re: new RegExp((anchored ? '^' : '(^|/)') + re + (dirOnly ? '/' : '(/|$)')) });
  }
  const fnIg = (rel) => { let ig = false; for (const r of rules) if (r.re.test(rel)) ig = !r.neg; return ig; };
  fnIg.patterns = rules.map(r => ({ neg: r.neg, re: r.re.source }));
  return fnIg;
}

// ---------- lifecycle ----------
if (gotLock) {
  pendingFiles = [...pendingFiles, ...filesFromArgv(process.argv.slice(app.isPackaged ? 1 : 2))];
  app.whenReady().then(() => {
    registerProtocols();
    registerIpc();
    createWindow();
    if (process.argv.includes('--smoke-test')) {
      const fail = setTimeout(() => { console.error('SMOKE FAIL: timeout'); app.exit(1); }, process.env.MOYUE_SMOKE_TEX === '1' ? 600000 : 90000);
      const poll = setInterval(async () => {
        try {
          const ok = await mainWindow.webContents.executeJavaScript("document.body.classList.contains('ready') && !!window.monaco");
          if (!ok) return;
          clearInterval(poll);
          // the PDF engine worker (MuPDF / qpdf wasm, unpacked from the asar) must load on this platform too
          const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Contents 4 0 R/Resources<</Font<</F1<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>>>>>>>endobj 4 0 obj<</Length 36>>stream\nBT /F1 24 Tf 20 100 Td (Smoke) Tj ET\nendstream endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
          await pdfEngine('openDoc', { key: 'smoke', bytes: new Uint8Array(pdf), password: '' });
          const { pages } = await pdfEngine('chars', { key: 'smoke', pages: [0] });
          const text = pages[0].text.join('');
          if (!/Smoke/.test(text)) throw new Error('engine text: ' + text);
          console.log('SMOKE engine OK:', text.trim());
          // the embedded reader: open a tiny EPUB and wait for the tab to take the book's title
          {
            const ep = path.join(require('os').tmpdir(), 'yue-smoke.epub');
            fs.writeFileSync(ep, smokeEpub('Smoke Book', '<h1>Chapter 1</h1><p>Hello from the reader.</p>'));
            await mainWindow.webContents.executeJavaScript(`window.__moyue.commands.openPath(${JSON.stringify(ep)}).then(() => 1)`);
            let title = '';
            for (let i = 0; i < 120 && title !== 'Smoke Book'; i++) { await new Promise(r => setTimeout(r, 250)); title = await mainWindow.webContents.executeJavaScript("(window.__moyue.activeTab() || {}).title || ''"); }
            if (title !== 'Smoke Book') throw new Error('engine: reader did not open the EPUB (tab title: ' + title + ')');
            console.log('SMOKE reader OK');
          }
          // MOYUE_SMOKE_TEX=1: compile an English and a Chinese document with the built-in Tectonic (needs the network once)
          if (process.env.MOYUE_SMOKE_TEX === '1') {
            const eng = latex.engines();
            if (!eng.tectonic) throw new Error('engine: built-in Tectonic missing');
            console.log('SMOKE tectonic:', eng.tectonic, eng.tectonicVersion);
            const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'yue-tex-'));
            const docs = {
              'en.tex': '\\documentclass{article}\n\\usepackage{amsmath,graphicx,hyperref}\n\\begin{document}\n\\section{Intro}\nHello $E=mc^2$, see Eq.~\\eqref{e}.\n\\begin{equation}a^2+b^2=c^2\\label{e}\\end{equation}\n\\end{document}\n',
              'zh.tex': '\\documentclass[UTF8]{ctexart}\n\\begin{document}\n\\section{引言}\n中文测试，阅。\n\\end{document}\n',
              'ieee.tex': '\\documentclass[conference]{IEEEtran}\n\\begin{document}\n\\title{T}\\author{\\IEEEauthorblockN{A}}\\maketitle\n\\section{Introduction}\nText.\n\\end{document}\n',
            };
            for (const [name, src] of Object.entries(docs)) {
              fs.writeFileSync(path.join(dir, name), src);
              const r = await latex.compile({ file: path.join(dir, name), engine: 'tectonic', timeoutMs: 240000, onOutput: (s) => process.stdout.write(s) });
              if (!r.ok) { console.error(r.output.slice(-3000)); throw new Error('engine: LaTeX ' + name + ' failed: ' + JSON.stringify(r.diagnostics.slice(0, 3))); }
              const fwd = synctex.forward(r.pdf, path.join(dir, name), 4);
              console.log('SMOKE TeX OK', name, (r.ms / 1000).toFixed(1) + 's', 'synctex page', fwd.page);
            }
          }
          clearTimeout(fail); console.log('SMOKE OK', app.getVersion(), process.platform, process.arch); forceQuit = true; app.exit(0);
        } catch (e) { if (String(e && e.message).startsWith('engine')) { console.error('SMOKE FAIL', e.message); app.exit(1); } }
      }, 500);
      return;
    }
    setTimeout(() => updater.cleanDownloads().catch(() => {}), 15000);
    // first start of a new version on an installed copy: clear per-user leftovers once (old name / icon / duplicates)
    try {
      const mark = path.join(app.getPath('userData'), 'shell-clean.json');
      let done = ''; try { done = JSON.parse(fs.readFileSync(mark, 'utf8')).version; } catch { /* first time */ }
      if (installedHere() && done !== app.getVersion()) cleanShellLeftovers().then(() => fs.writeFileSync(mark, JSON.stringify({ version: app.getVersion() }))).catch(() => {});
    } catch { /* ignore */ }
  });
  app.on('window-all-closed', () => app.quit());
}
