// 阅 — renderer core: tabs, Monaco editors (with split), preview, status bar, commands, session & crash recovery
import { $, $$, h, basename, dirname, extname, joinPath, debounce, toast, prompt, confirmBox, pick, form, infoBox, contextMenu, escapeHtml, formatSize, modal } from './util.js';
import { registerLanguages, languageFor, LANG_LABELS, detectLanguage } from './languages.js';
import { registerLanguageFeatures, symbolPath, symbolsForModel, parseVerilogModules, instantiationTemplate, symbolKindIcon } from './symbols.js';
import * as views from './views.js';
import { THEMES, themeById, uiVars, monacoThemeData } from './themes.js';
import { initLatex } from './latex.js';
import { ReaderView, EBOOK_EXTS, canReadText } from './readerview.js';
import { initMenubar } from './menubar.js';
import * as side from './sidebar.js';
import { checkForUpdates, updateFromFile, updateSettings } from './update.js';

const api = window.api;
let monaco, editor, editor2 = null, lastFocused = null, registerEditorKeys = () => {};

// ---------------------------------------------------------------- settings
const FONT_PRESETS = {
  default: "'Cascadia Mono', 'Cascadia Code', Consolas, 'Sarasa Mono SC', 'Microsoft YaHei UI', 'Microsoft YaHei', 'PingFang SC', monospace",
  wenkai: "'LXGW WenKai Mono', 'Cascadia Mono', Consolas, monospace",
};
const DEFAULTS = {
  theme: 'dark', themeDark: 'dark', themeLight: 'light', splitDir: 'row', splitRatio: 0.5, latexEngine: 'auto', latexAutoCompile: true, fontSize: 15, uiFontSize: 13, uiZoom: 1, sidebarStart: 'remember', nativeMenu: false, fontPreset: 'default', fontFamily: FONT_PRESETS.default,
  tabSize: 4, insertSpaces: true, detectIndentation: true, wordWrap: false, whitespace: 'selection', minimap: true,
  lineNumbers: 'on', stickyScroll: true, bracketColors: true, rulers: '', smoothScroll: true, cursorStyle: 'line',
  fontLigatures: false, restoreSession: true, autoSave: 'off', sidebar: true, sidebarWidth: 280, sidePanel: 'files',
  defaultEncoding: 'utf-8', defaultEol: 'CRLF', mdMode: 'split', renderControl: false, lastFolder: null, lintOnSave: true,
  hideIgnored: false, largeFileMB: 50, breadcrumbs: true,
};
const settings = (() => {
  let s;
  try { s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('moyue.settings') || '{}') }; } catch { s = { ...DEFAULTS }; }
  // 1.7.2: "界面字号" became a whole-interface zoom (it only enlarged some of the text before)
  if (s.uiFontSize && s.uiFontSize !== 13 && !localStorage.getItem('moyue.settings.zoomMigrated')) { s.uiZoom = Math.round(s.uiFontSize / 13 * 20) / 20; s.uiFontSize = 13; }
  try { localStorage.setItem('moyue.settings.zoomMigrated', '1'); } catch {}
  if (s.sidebarStart === 'hidden') s.sidebar = false; else if (s.sidebarStart === 'shown') s.sidebar = true;
  return s;
})();
const UI_ZOOMS = [0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
const saveSettings = () => localStorage.setItem('moyue.settings', JSON.stringify(settings));
let recent = (() => { try { return JSON.parse(localStorage.getItem('moyue.recent') || '[]'); } catch { return []; } })();
let systemDark = true;
// theme id in use (system mode picks the preferred dark / light theme); kind = dark | light | hc for theme-specific CSS
const effectiveTheme = () => themeById(settings.theme === 'system' ? (systemDark ? settings.themeDark : settings.themeLight) : settings.theme).id;
const themeKind = (id = effectiveTheme()) => { const t = themeById(id); return t.id === 'hc' ? 'hc' : t.dark ? 'dark' : 'light'; };
function paintTheme(id = effectiveTheme()) {
  const t = themeById(id), root = document.documentElement;
  root.dataset.theme = themeKind(id);
  for (const [k, v] of Object.entries(uiVars(t))) root.style.setProperty(k, v);
}

// ---------------------------------------------------------------- state
const state = { tabs: [], active: null, folder: null, untitledN: 1, nextId: 1, closed: [], active2: null, focusGroup: 0 };
const ENC_LABEL = { 'utf-8': 'UTF-8', 'utf-8-bom': 'UTF-8 BOM', gb18030: 'GB18030', gbk: 'GBK', big5: 'Big5', 'utf-16le': 'UTF-16 LE', 'utf-16be': 'UTF-16 BE', shift_jis: 'Shift_JIS', 'euc-kr': 'EUC-KR', 'windows-1252': 'Windows-1252', 'iso-8859-1': 'ISO-8859-1' };
const ENC_LIST = ['utf-8', 'utf-8-bom', 'gb18030', 'big5', 'utf-16le', 'utf-16be', 'shift_jis', 'euc-kr', 'windows-1252', 'iso-8859-1'];
const encLabel = (tab) => (tab.encoding === 'utf-8' && tab.bom ? 'UTF-8 BOM' : ENC_LABEL[tab.encoding] || tab.encoding.toUpperCase());

const KIND_BY_EXT = {
  pdf: 'pdf',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', bmp: 'image', webp: 'image', ico: 'image', avif: 'image', jfif: 'image', tif: 'image', tiff: 'image',
  mp4: 'media', webm: 'media', mkv: 'media', mov: 'media', m4v: 'media', ogv: 'media', mp3: 'media', wav: 'media', flac: 'media', ogg: 'media', m4a: 'media', aac: 'media', opus: 'media',
  docx: 'docx', docm: 'docx', dotx: 'docx',
  xlsx: 'sheet', xlsm: 'sheet', xls: 'sheet', ods: 'sheet', xlsb: 'sheet',
  doc: 'unsupported', ppt: 'unsupported', pptm: 'unsupported', odp: 'unsupported', rtf: 'text',
  ...Object.fromEntries(EBOOK_EXTS.map(e => [e, 'reader'])),
  zip: 'binary', '7z': 'binary', rar: 'binary', exe: 'binary', dll: 'binary', bit: 'binary', bin: 'binary', elf: 'binary', o: 'binary', obj: 'binary', so: 'binary', a: 'binary', lib: 'binary', dcp: 'binary', rbf: 'binary', sof: 'binary', pof: 'binary', jic: 'binary', mcs: 'text',
};
const ICONS = {
  pdf: ['PDF', '#e5534b'], md: ['MD', '#4c9be8'], markdown: ['MD', '#4c9be8'], py: ['PY', '#f1c40f'], c: ['C', '#5c8fd6'], h: ['H', '#9b7fd1'],
  cpp: ['C++', '#5c8fd6'], hpp: ['H++', '#9b7fd1'], v: ['V', '#2fb380'], sv: ['SV', '#2fb380'], vh: ['VH', '#2fb380'], svh: ['SVH', '#2fb380'], vhd: ['VHD', '#26a69a'],
  vhdl: ['VHD', '#26a69a'], tcl: ['TCL', '#d98c3f'], xdc: ['XDC', '#d98c3f'], sdc: ['SDC', '#d98c3f'], qsf: ['QSF', '#d98c3f'], coe: ['COE', '#b07fd6'], mem: ['MEM', '#b07fd6'],
  hex: ['HEX', '#b07fd6'], txt: ['TXT', '#9aa0a6'], log: ['LOG', '#8a8f98'], json: ['{}', '#d4b106'],
  js: ['JS', '#e8c547'], ts: ['TS', '#3b82c4'], html: ['<>', '#e5734b'], xml: ['<>', '#e5734b'], css: ['#', '#4c9be8'], m: ['M', '#e07b39'],
  sh: ['$', '#7cb342'], bat: ['BAT', '#7cb342'], ps1: ['PS', '#3b82c4'], docx: ['W', '#2b78d0'], xlsx: ['X', '#2e9b55'], xls: ['X', '#2e9b55'],
  csv: ['CSV', '#2e9b55'], tsv: ['TSV', '#2e9b55'], tex: ['TeX', '#3d8b7d'], yml: ['YML', '#b55a9c'], yaml: ['YML', '#b55a9c'], ini: ['INI', '#8a8f98'], ld: ['LD', '#8a8f98'],
};
function iconFor(name, kind) {
  if (kind === 'reader') return h('span', { class: 'ficon', style: { color: '#c0841a' } }, '书');
  const ext = extname(name);
  let [t, c] = ICONS[ext] || [];
  if (!t) {
    kind = kind || KIND_BY_EXT[ext] || 'text';
    if (kind === 'image') [t, c] = ['IMG', '#b07fd6'];
    else if (kind === 'media') [t, c] = ['▶', '#e07b39'];
    else if (kind === 'binary' || kind === 'hex') [t, c] = ['BIN', '#777'];
    else if (kind === 'diff') [t, c] = ['⇄', '#4c9be8'];
    else [t, c] = [ext ? ext.slice(0, 3).toUpperCase() : '≡', '#8a8f98'];
  }
  return h('span', { class: 'ficon', style: { color: c } }, t);
}

// ---------------------------------------------------------------- monaco bootstrap
function loadMonaco() {
  return new Promise((resolve) => {
    window.require.config({ paths: { vs: '../node_modules/monaco-editor/min/vs' } });
    window.require(['vs/editor/editor.main'], (m) => resolve(m && m.editor ? m : window.monaco));
  });
}
const definedThemes = new Set();
const monacoTheme = (id = effectiveTheme()) => {
  const name = 'yue-' + id;
  if (monaco && !definedThemes.has(name)) { monaco.editor.defineTheme(name, monacoThemeData(themeById(id))); definedThemes.add(name); }
  return name;
};

// the editor has its own size (A− / A+): divide out the interface zoom so it stays the same on screen
const edFontSize = () => Math.round(settings.fontSize / (settings.uiZoom || 1) * 100) / 100;
function editorOptions() {
  const rulers = String(settings.rulers || '').split(/[,\s]+/).map(Number).filter(n => n > 0);
  return {
    fontSize: edFontSize(), fontFamily: settings.fontFamily, lineHeight: Math.round(settings.fontSize * 1.5) / (settings.uiZoom || 1),
    fontLigatures: settings.fontLigatures, wordWrap: settings.wordWrap ? 'on' : 'off',
    renderWhitespace: settings.whitespace, renderControlCharacters: settings.renderControl || settings.whitespace === 'all',
    minimap: { enabled: settings.minimap, renderCharacters: false, showSlider: 'mouseover' },
    lineNumbers: settings.lineNumbers, stickyScroll: { enabled: settings.stickyScroll, defaultModel: 'outlineModel' },
    bracketPairColorization: { enabled: settings.bracketColors },
    guides: { indentation: true, highlightActiveIndentation: true, bracketPairs: 'active', bracketPairsHorizontal: 'active' },
    rulers, smoothScrolling: settings.smoothScroll, cursorBlinking: 'smooth', cursorSmoothCaretAnimation: 'on', cursorStyle: settings.cursorStyle,
    mouseWheelZoom: false, unicodeHighlight: { ambiguousCharacters: false, invisibleCharacters: true, nonBasicASCII: false },
    folding: true, showFoldingControls: 'mouseover', renderLineHighlight: 'all', scrollBeyondLastLine: false, padding: { top: 6, bottom: 6 },
    fixedOverflowWidgets: true, links: true, dragAndDrop: true, matchBrackets: 'always', occurrencesHighlight: 'singleFile',
    'semanticHighlighting.enabled': false, wordBasedSuggestions: 'currentDocument', quickSuggestions: { other: true, comments: false, strings: false },
    automaticLayout: true, scrollbar: { verticalScrollbarSize: 12, horizontalScrollbarSize: 12 }, largeFileOptimizations: true,
  };
}
// the editor commands should act on: the split editor if it was focused last
const ed = () => (state.focusGroup === 1 && editor2 && isText(activeIn(1)) ? editor2 : editor);

// ---------------------------------------------------------------- tabs
// two editor groups: 0 = left / top (full features), 1 = right / bottom. Each tab belongs to one group.
const groupOf = (t) => (t && t.group) || 0;
const activeIn = (g) => state.tabs.find(t => t.id === (g ? state.active2 : state.active)) || null;
const activeTab = () => (state.focusGroup === 1 && activeIn(1)) || activeIn(0);
const groupTabs = (g) => state.tabs.filter(t => groupOf(t) === g);
const realTabs = () => state.tabs.filter(t => !t.twinOf);
const isText = (t) => t && t.kind === 'text';
const samePath = (a, b) => a && b && a.toLowerCase() === b.toLowerCase();
const findTabByPath = (p) => state.tabs.find(t => samePath(t.path, p) && t.kind !== 'diff' && !t.twinOf);
const tabModel = (t) => (t && t.model) || null;

function sortPinned() { state.tabs.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)); }
function renderTabs() {
  for (const g of [0, 1]) renderTabBar(g);
  layoutGroups();
  $('#welcome').style.display = state.tabs.length ? 'none' : '';
  $('#tabOverflow').style.display = $('#tabs').scrollWidth > $('#tabs').clientWidth + 4 ? '' : 'none';
}
function renderTabBar(g) {
  const bar = g ? $('#tabs2') : $('#tabs');
  bar.innerHTML = '';
  const act = g ? state.active2 : state.active;
  for (const t of groupTabs(g)) {
    const el = h('div', {
      class: 'tab' + (t.id === act ? ' active' : '') + (t.dirty ? ' dirty' : '') + (t.pinned ? ' pinned' : '') + (t.kind === 'lazy' ? ' lazy' : ''),
      title: (t.path || t.title) + (t.readOnly ? '（只读）' : ''), draggable: 'true',
      onmousedown: (e) => { if (e.button === 1) { e.preventDefault(); if (!t.pinned) closeTab(t); } else if (e.button === 0) activate(t); },
      oncontextmenu: (e) => { e.preventDefault(); tabMenu(t, e.clientX, e.clientY); },
      ondragstart: (e) => { e.dataTransfer.setData('moyue/tab', String(t.id)); },
      ondragover: (e) => { if ([...e.dataTransfer.types].includes('moyue/tab')) e.preventDefault(); },
      ondrop: (e) => {
        const id = Number(e.dataTransfer.getData('moyue/tab')); if (!id) return;
        e.preventDefault(); e.stopPropagation();
        const moving = state.tabs.find(x => x.id === id);
        if (moving && groupOf(moving) !== g) moveToGroup(moving, g);
        const from = state.tabs.findIndex(x => x.id === id), to = state.tabs.indexOf(t);
        const [m] = state.tabs.splice(from, 1); state.tabs.splice(to, 0, m); sortPinned(); renderTabs();
      },
    }, t.pinned ? h('span', { class: 'pin' }, '📌') : null, iconFor(t.path || t.title, t.kind), h('span', { class: 'tab-title' }, t.title),
    t.readOnly ? h('span', { class: 'ro', title: '只读' }, '🔒') : null,
    t.pinned ? null : h('span', { class: 'tab-close', title: '关闭 (Ctrl+W)', onmousedown: (e) => { e.stopPropagation(); if (e.button === 0) closeTab(t); } }));
    if (t.twinOf || t.dirty !== undefined) el.classList.toggle('dirty', !!t.dirty);
    bar.append(el);
  }
  const a = bar.querySelector('.tab.active'); if (a) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function tabMenu(t, x, y) {
  const idx = state.tabs.indexOf(t);
  contextMenu(x, y, [
    { label: '关闭', hint: 'Ctrl+W', action: () => closeTab(t) },
    { label: '关闭其他', action: () => closeMany(state.tabs.filter(o => o !== t && !o.pinned)) },
    { label: '关闭右侧', action: () => closeMany(state.tabs.slice(idx + 1).filter(o => !o.pinned)) },
    { label: '关闭已保存', action: () => closeMany(state.tabs.filter(o => !o.dirty && !o.pinned)) },
    { sep: true },
    { label: t.pinned ? '取消固定' : '固定标签页', action: () => { t.pinned = !t.pinned; sortPinned(); renderTabs(); saveSession(); } },
    { label: '向右拆分', action: () => splitTo(t, 'row') },
    { label: '向下拆分', action: () => splitTo(t, 'col') },
    { label: groupOf(t) ? (settings.splitDir === 'col' ? '移到上方' : '移到左侧') : (settings.splitDir === 'col' ? '移到下方' : '移到右侧'), action: () => moveToGroup(t, groupOf(t) ? 0 : 1) },
    ...(isText(t) ? [{ label: '与已保存版本比较', disabled: !t.path, action: () => diffWithSaved(t) }] : []),
    { sep: true },
    { label: '复制路径', disabled: !t.path, action: () => navigator.clipboard.writeText(t.path) },
    { label: '在资源管理器中显示', disabled: !t.path, action: () => api.reveal(t.path) },
    { label: '用系统默认程序打开', disabled: !t.path, action: () => api.openPath(t.path) },
  ]);
}
function addTab(tab, index, group) {
  tab.id = state.nextId++;
  tab.group = group ?? tab.group ?? (state.focusGroup === 1 && groupTabs(1).length ? 1 : 0);
  if (index != null && index >= 0) state.tabs.splice(index, 0, tab); else state.tabs.push(tab);
  sortPinned();
  if (tab.view) (tab.group ? $('#viewHost2') : $('#viewHost')).append(tab.view.el);
  activate(tab);
  return tab;
}

async function activate(tab, opts = {}) {
  if (tab && tab.kind === 'lazy') return materialize(tab);
  if (tab && groupOf(tab) === 1) return activate1(tab, opts);
  const prev = activeIn(0);
  if (prev && prev !== tab && isText(prev) && editor.getModel() === prev.model) prev.viewState = editor.saveViewState();
  state.active = tab ? tab.id : null;
  if (tab && !opts.noFocus) setFocusGroup(0, true);
  for (const t of groupTabs(0)) if (t.view) t.view.el.style.display = t === tab ? '' : 'none';
  const wrap = $('#editorWrap');
  if (tab && isText(tab)) {
    wrap.style.display = '';
    if (opts.noFocus && editor.hasTextFocus()) document.activeElement.blur();
    if (editor.getModel() !== tab.model) {
      editor.setModel(tab.model);
      if (tab.viewState) editor.restoreViewState(tab.viewState);
    }
    editor.updateOptions({ readOnly: !!tab.readOnly });
    applyPreviewLayout(tab);
    if (!opts.noFocus) setTimeout(() => editor.focus(), 0);
  } else {
    // a hidden editor keeps DOM focus and would report focus again when shown: move it to the view
    if (document.activeElement && wrap.contains(document.activeElement)) document.activeElement.blur();
    wrap.style.display = 'none';
    if (tab && tab.view && tab.view.onShow) { try { tab.view.onShow(); } catch (e) { console.warn(e); } }
    if (tab && tab.view && !opts.noFocus) focusView(tab);
  }
  renderTabs();
  updateStatus();
  updateBreadcrumbs();
  api.setTitle(tab ? (tab.dirty ? '● ' : '') + (tab.path || tab.title) : '');
  side.highlightTree();
  side.refreshOutlineSoon();
}
// lazily restored tabs become real tabs on first activation
async function materialize(lazy) {
  const idx = state.tabs.indexOf(lazy);
  state.tabs.splice(idx, 1);
  const t = await openPath(lazy.path, { index: idx, pinned: lazy.pinned, asHex: lazy.asHex, group: groupOf(lazy) });
  if (!t) renderTabs();
  return t;
}

async function closeTab(tab, { skipConfirm = false } = {}) {
  if (!tab) return true;
  if (tab.twinOf) return closeTwin(tab);
  if (tab.view && tab.view.busy) { toast('PDF 正在处理，请稍候再关闭', 'warn'); return false; }
  if (tab.dirty && !skipConfirm) {
    await activate(tab);
    const r = await api.messageBox({ type: 'warning', title: '阅', message: `是否保存对“${tab.title}”的修改？`, detail: '如果不保存，你的修改将会丢失。', buttons: ['保存', '不保存', '取消'], defaultId: 0, cancelId: 2 });
    if (r === 2) return false;
    if (r === 0 && !(await saveTab(tab))) return false;
  }
  const i = state.tabs.indexOf(tab);
  if (i < 0) return true;
  state.tabs.splice(i, 1);
  if (tab.path && tab.kind !== 'lazy') { state.closed.push(tab.path); if (state.closed.length > 30) state.closed.shift(); }
  if (tab.path && !findTabByPath(tab.path)) api.unwatch(tab.path);
  api.backupDelete(backupId(tab));
  for (const tw of state.tabs.filter(x => x.twinOf === tab)) closeTwin(tw, true);
  if (isText(tab)) {
    if (editor.getModel() === tab.model) editor.setModel(null);
    if (editor2 && editor2.getModel() === tab.model) editor2.setModel(null);
    tab.disposers?.forEach(d => d.dispose());
    const usedByDiff = state.tabs.some(t => t.kind === 'diff' && t.view && (t.view.modified === tab.model || t.view.original === tab.model));
    if (!usedByDiff) tab.model.dispose();
  }
  if (tab.view) { try { tab.view.dispose(); } catch { /* ignore */ } tab.view.el.remove(); }
  await afterTabRemoved(tab, i);
  saveSession();
  return true;
}
// pick the next tab of the same side; an emptied side closes (the right / bottom one) or takes over the other
async function afterTabRemoved(tab, i) {
  const g = groupOf(tab), wasActive = (g ? state.active2 : state.active) === tab.id;
  if (g === 1) { if (wasActive) state.active2 = null; } else if (wasActive) state.active = null;
  const left = groupTabs(g);
  if (!left.length && g === 0 && groupTabs(1).length) { mergeGroups(); return; }
  if (!left.length && g === 1) { state.active2 = null; setFocusGroup(0); renderTabs(); const a = activeIn(0); if (a) await activate(a); return; }
  if (wasActive) {
    const pos = state.tabs.slice(0, i).filter(t => groupOf(t) === g).length;
    await activate(left[Math.min(pos, left.length - 1)] || null);
  } else renderTabs();
}
async function closeMany(list) { for (const t of [...list]) if (!(await closeTab(t))) return false; return true; }
// the same text file shown on both sides: a twin tab shares the model (and dirty state, saving) with the original
function makeTwin(tab) {
  const tw = Object.create(tab);
  tw.twinOf = tab; tw.viewState = null; tw.pinned = false;
  return tw;
}
async function closeTwin(tw, quiet) {
  const i = state.tabs.indexOf(tw);
  if (i < 0) return true;
  state.tabs.splice(i, 1);
  if (editor2 && groupOf(tw) === 1 && state.active2 === tw.id && editor2.getModel() === tw.model) editor2.setModel(null);
  if (!quiet) await afterTabRemoved(tw, i);
  else { if (state.active2 === tw.id) state.active2 = null; if (state.active === tw.id) state.active = null; }
  return true;
}

function setDirty(tab, dirty) {
  if (tab.dirty === dirty) return;
  tab.dirty = dirty;
  renderTabs();
  if (tab === activeTab()) api.setTitle((dirty ? '● ' : '') + (tab.path || tab.title));
  if (!dirty) api.backupDelete(backupId(tab));
}
function pushRecent(p) {
  recent = [p, ...recent.filter(r => !samePath(r, p))].slice(0, 30);
  localStorage.setItem('moyue.recent', JSON.stringify(recent));
  syncMenu(); renderWelcome();
}

// ---------------------------------------------------------------- opening files
async function openPath(p, opts = {}) {
  const existing = findTabByPath(p);
  if (existing) {
    const wantOther = (opts.asText && existing.kind !== 'text') || (opts.asHex && existing.kind !== 'hex');
    if (wantOther) { if (!(await closeTab(existing))) return null; }
    else if (existing.kind === 'lazy') return materialize(existing);
    else { await activate(existing); return existing; }
  }
  const st = await api.stat(p);
  if (!st) { toast('文件不存在：' + p, 'error'); recent = recent.filter(r => r !== p); localStorage.setItem('moyue.recent', JSON.stringify(recent)); syncMenu(); renderWelcome(); return null; }
  if (st.isDir) { openFolder(p); return null; }
  const ext = extname(p);
  let kind = opts.asHex ? 'hex' : opts.asText ? 'text' : (KIND_BY_EXT[ext] || 'text');
  if (kind === 'binary') kind = 'hex';
  if (ext === 'svg' && !opts.asText) kind = 'image';
  if (kind === 'text' && !opts.asText && st.size > settings.largeFileMB * 1024 * 1024) kind = 'large';
  let tab;
  try {
    if (kind === 'text') tab = await openTextFile(p, opts.encoding, opts);
    else tab = await openViewTab(p, kind, st, opts);
  } catch (err) {
    console.error(err);
    toast('打开失败：' + (err.message || err), 'error', 5000);
    return null;
  }
  if (tab) {
    tab.readOnly = tab.readOnly || st.readOnly;
    if (opts.pinned) { tab.pinned = true; sortPinned(); }
    renderTabs();
    pushRecent(p); api.watch(p); saveSession();
  }
  return tab;
}

async function openTextFile(p, forcedEnc, opts = {}) {
  const r = await api.readText(p, forcedEnc);
  if (r.binary) return openViewTab(p, 'hex', { size: r.size }, opts);
  const uri = monaco.Uri.file(p);
  const old = monaco.editor.getModel(uri); if (old) old.dispose();
  const model = monaco.editor.createModel(r.text, languageFor(monaco, p), uri);
  model.setEOL(r.eol === 'CRLF' ? monaco.editor.EndOfLineSequence.CRLF : monaco.editor.EndOfLineSequence.LF);
  const tab = { kind: 'text', path: p, title: basename(p), model, encoding: r.encoding, bom: r.bom, mtime: r.mtime, dirty: false, mdMode: settings.mdMode };
  setupModel(tab);
  addTab(tab, opts.index, opts.group);
  if (r.mixedEol) {
    const e = r.eolCounts;
    toast(`此文件混用了换行符（CRLF ${e.crlf} 行、LF ${e.lf} 行${e.cr ? `、CR ${e.cr} 行` : ''}），编辑器已统一显示为 ${r.eol}；保存时会全部改为 ${r.eol}。可点右下角切换。`, 'warn', 9000);
    tab.mixedEol = true;
  }
  return tab;
}

function setupModel(tab) {
  const m = tab.model;
  m.updateOptions({ tabSize: settings.tabSize, insertSpaces: settings.insertSpaces });
  if (settings.detectIndentation) m.detectIndentation(settings.insertSpaces, settings.tabSize);
  tab.savedVersion = m.getAlternativeVersionId();
  tab.disposers = [
    m.onDidChangeContent(() => {
      setDirty(tab, m.getAlternativeVersionId() !== tab.savedVersion || (!tab.path && m.getValueLength() > 0 && tab.everEdited !== false));
      if (tab.mdMode !== 'edit' && hasPreview(tab)) schedulePreview(tab);
      if (settings.autoSave === 'afterDelay' && tab.path) autoSave(tab);
      if (!tab.path && !tab.userLang && m.getLanguageId() === 'plaintext' && m.getValueLength() > 20) autoDetectLanguage(tab);
      scheduleBackup(tab);
      updateBreadcrumbsSoon();
      side.refreshOutlineSoon();
    }),
    m.onDidChangeLanguage(() => { applyPreviewLayout(tab); updateStatus(); updateBreadcrumbs(); }),
  ];
}
const autoDetectLanguage = debounce((tab) => {
  if (!state.tabs.includes(tab) || tab.userLang) return;
  const lang = detectLanguage(tab.model.getValue());
  if (lang && lang !== tab.model.getLanguageId()) { monaco.editor.setModelLanguage(tab.model, lang); toast(`已自动识别为 ${LANG_LABELS[lang] || lang}（右下角可修改）`); }
}, 600);
const autoSaveTimers = new Map();
function autoSave(tab) {
  clearTimeout(autoSaveTimers.get(tab.id));
  autoSaveTimers.set(tab.id, setTimeout(() => { if (tab.dirty && state.tabs.includes(tab)) saveTab(tab); }, 1500));
}

function newUntitled(text = '', lang = 'plaintext', title, opts = {}) {
  const model = monaco.editor.createModel(text, lang);
  model.setEOL(settings.defaultEol === 'CRLF' ? monaco.editor.EndOfLineSequence.CRLF : monaco.editor.EndOfLineSequence.LF);
  const tab = { kind: 'text', path: null, title: title || `未命名-${state.untitledN++}`, model, encoding: settings.defaultEncoding === 'utf-8-bom' ? 'utf-8' : settings.defaultEncoding, bom: settings.defaultEncoding === 'utf-8-bom', dirty: false, mdMode: settings.mdMode, userLang: lang !== 'plaintext' };
  setupModel(tab);
  if (text) setDirty(tab, true);
  addTab(tab, opts.index, opts.group);
  if (text) scheduleBackup(tab);
  return tab;
}

const viewCtx = {
  api, toast, settings,
  isDark: () => themeKind() !== 'light',
  refreshTabs: () => { renderTabs(); updateStatus(); saveSession(); },
  focusTab: (tab) => { const g = groupOf(tab); if (g !== state.focusGroup) setFocusGroup(g); },
  get monaco() { return monaco; },
  theme: () => monacoTheme(),
  languageFor: (p) => languageFor(monaco, p),
  confirm: (t, m, b) => confirmBox(t, m, b),
  prompt: (t, v, o) => prompt(t, v, o),
  setDirty: (tab, d) => setDirty(tab, d),
  updateStatus: () => updateStatus(),
  openUntitled: (text, lang, title) => newUntitled(text, lang, title),
  openPath: (p, o) => openPath(p, o),
  saveTab: (tab) => saveTab(tab),
  isActive: (tab) => tab === activeTab(),
};

async function openViewTab(p, kind, st, opts = {}) {
  const tab = { kind, path: p, title: basename(p), dirty: false, mtime: st && st.mtime };
  if (kind === 'pdf') {
    const { PdfView } = await import('./pdfview.js');
    tab.view = new PdfView(tab, viewCtx);
  } else {
    if (kind === 'reader') tab.view = new ReaderView(tab, viewCtx, { path: p });
    else {
    const Cls = { image: views.ImageView, media: views.MediaView, docx: views.DocxView, sheet: views.SheetView, hex: views.HexView, large: views.LargeFileView, unsupported: views.UnsupportedView }[kind];
    tab.view = new Cls(tab, viewCtx);
    }
  }
  addTab(tab, opts.index, opts.group);
  try { await tab.view.load(); }
  catch (err) {
    console.error(err);
    if (err && err.name === 'PasswordCancelled') { closeTab(tab, { skipConfirm: true }); return null; }
    tab.view.el.innerHTML = '';
    tab.view.el.append(h('div', { class: 'view-error' }, h('h3', {}, '无法打开此文件'), h('pre', {}, String(err && err.message || err)),
      h('button', { class: 'btn', onclick: () => { closeTab(tab, { skipConfirm: true }); openPath(p, { asText: true }); } }, '以文本方式打开'),
      h('button', { class: 'btn', onclick: () => { closeTab(tab, { skipConfirm: true }); openPath(p, { asHex: true }); } }, '以十六进制打开'),
      h('button', { class: 'btn', onclick: () => api.openPath(p) }, '用系统默认程序打开')));
  }
  updateStatus();
  return tab;
}

// ---------------------------------------------------------------- reader (墨阅): shelf and reading mode
function readerTab(src, title, opts = {}) {
  const tab = { kind: 'reader', path: null, title, dirty: false };
  tab.view = new ReaderView(tab, viewCtx, src);
  addTab(tab, opts.index, opts.group);
  tab.view.load();
  renderTabs(); updateStatus();
  return tab;
}
function openShelf() {
  const ex = state.tabs.find(t => t.kind === 'reader' && !t.view.cur);
  if (ex) { activate(ex); return ex; }
  return readerTab(null, '书架');
}
// TXT / Markdown in the editor → the same text in the reader (pagination, fonts, bookmarks, notes, read-aloud)
function readMode(tab = activeTab()) {
  if (tab && tab.twinOf) tab = tab.twinOf;
  if (!canReadText(tab)) { toast('阅读模式适用于 TXT、Markdown 等文本文件；电子书会直接用阅读模式打开', 'warn'); return; }
  const src = { text: tab.model.getValue(), name: tab.path ? basename(tab.path) : (/\.\w+$/.test(tab.title) ? tab.title : tab.title + '.txt'), path: tab.path || null };
  const ex = state.tabs.find(t => t.kind === 'reader' && t.view.cur && t.view.cur.text != null && t.view.cur.path && t.view.cur.path === src.path);
  if (ex) { ex.view.cur = src; ex.view.send(); activate(ex); return ex; }
  return readerTab(src, tab.title, { index: state.tabs.indexOf(tab) + 1, group: groupOf(tab) });
}

// ---------------------------------------------------------------- saving
async function saveTab(tab, saveAs = false) {
  if (tab && tab.twinOf) tab = tab.twinOf;
  if (!tab) return false;
  if (tab.kind === 'lazy') return true;
  if (tab.kind === 'text') {
    let p = tab.path;
    if (tab.readOnly && !saveAs) {
      const r = await confirmBox('文件是只读的', `“${tab.title}” 是只读文件，无法直接保存。`, ['另存为…', '取消']);
      if (r !== 0) return false;
      saveAs = true;
    }
    if (!p || saveAs) {
      const ext = { latex: '.tex', markdown: '.md', python: '.py', c: '.c', cpp: '.cpp', verilog: '.v', systemverilog: '.sv', vhdl: '.vhd', tcl: '.tcl', json: '.json', html: '.html', csv: '.csv' }[tab.model.getLanguageId()] || '.txt';
      p = await api.saveDialog({ defaultPath: tab.path || (tab.title.includes('.') ? tab.title : tab.title + ext), filters: [{ name: '所有文件', extensions: ['*'] }] });
      if (!p) return false;
    }
    if (tab.model.getLanguageId() === 'markdown' && TOC_START.test(tab.model.getValue())) updateMdToc(tab, true);
    const text = tab.model.getValue();
    if (!(await api.canEncode(text, tab.encoding))) {
      const r = await confirmBox('编码无法表示部分字符', `当前编码 ${encLabel(tab)} 无法表示文档中的某些字符（例如中文或特殊符号）。`, ['改用 UTF-8 保存', '仍按原编码保存（字符会丢失）', '取消']);
      if (r === 2) return false;
      if (r === 0) { tab.encoding = 'utf-8'; tab.bom = false; }
    }
    try {
      const res = await api.writeText(p, text, tab.encoding, tab.bom);
      tab.mtime = res.mtime;
    } catch (err) {
      const msg = String(err.message || err).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
      const r = await confirmBox('保存失败', msg + (/EPERM|EACCES|EBUSY/.test(msg) ? '\n\n文件可能被其他程序占用或没有写入权限。' : ''), ['另存为…', '取消']);
      if (r === 0) return saveTab(tab, true);
      return false;
    }
    if (!samePath(p, tab.path)) {
      if (tab.path) api.unwatch(tab.path);
      tab.path = p; tab.title = basename(p); tab.readOnly = false;
      const lang = languageFor(monaco, p);
      if (lang !== 'plaintext' || tab.model.getLanguageId() === 'plaintext') monaco.editor.setModelLanguage(tab.model, lang);
      api.watch(p); pushRecent(p);
    }
    tab.savedVersion = tab.model.getAlternativeVersionId();
    tab.mixedEol = false;
    setDirty(tab, false);
    api.backupDelete(backupId(tab));
    renderTabs(); updateStatus(); saveSession();
    api.setTitle(tab.path);
    if (settings.lintOnSave) runLint(tab, true);
    if (tex) tex.afterSave(tab);
    return true;
  }
  if (tab.view && tab.view.save) {
    if (tab.view.busy) { toast('正在处理，请稍候再保存', 'warn'); return false; }
    let p = tab.path;
    if (saveAs || !p) {
      p = await api.saveDialog({ defaultPath: tab.path, filters: tab.view.saveFilters ? tab.view.saveFilters() : [{ name: '所有文件', extensions: ['*'] }] });
      if (!p) return false;
    }
    try {
      const ok = await tab.view.save(p);
      if (ok === false) return false;
    } catch (err) { console.error(err); toast('保存失败：' + err.message, 'error', 6000); return false; }
    if (!samePath(p, tab.path)) { if (tab.path) api.unwatch(tab.path); tab.path = p; tab.title = basename(p); api.watch(p); pushRecent(p); }
    setDirty(tab, false); renderTabs(); updateStatus();
    toast('已保存：' + basename(p), 'ok');
    return true;
  }
  if (!tab.dirty) return true;
  toast('此类文件为只读预览，无法保存', 'warn');
  return false;
}

async function reopenWithEncoding(tab, enc) {
  if (!isText(tab) || !tab.path) return toast('只有已保存的文本文件可以按编码重新打开', 'warn');
  if (tab.dirty) {
    const r = await confirmBox('重新打开', '文件有未保存的修改，重新打开会丢弃这些修改。', ['丢弃并重新打开', '取消']);
    if (r !== 0) return;
  }
  const r = await api.readText(tab.path, enc);
  const vs = editor.saveViewState();
  tab.model.setValue(r.text);
  tab.encoding = enc === 'utf-8-bom' ? 'utf-8' : enc; tab.bom = r.bom || enc === 'utf-8-bom'; tab.mtime = r.mtime;
  tab.savedVersion = tab.model.getAlternativeVersionId(); setDirty(tab, false);
  if (vs) editor.restoreViewState(vs);
  updateStatus();
}
async function reloadFromDisk(tab, silent) {
  if (!tab || !tab.path) return;
  if (isText(tab)) {
    const r = await api.readText(tab.path, tab.encoding === 'utf-8' && tab.bom ? 'utf-8-bom' : tab.encoding);
    if (r.binary) return;
    const vs = tab === activeTab() ? editor.saveViewState() : null;
    tab.model.pushEditOperations([], [{ range: tab.model.getFullModelRange(), text: r.text }], () => null);
    tab.savedVersion = tab.model.getAlternativeVersionId(); tab.mtime = r.mtime; setDirty(tab, false);
    if (vs) editor.restoreViewState(vs);
  } else if (tab.view && tab.view.reload) {
    await tab.view.reload(); setDirty(tab, false);
  }
  if (!silent) toast('已重新加载：' + tab.title);
}

// ---------------------------------------------------------------- crash recovery (hot exit) — userData/backups, not localStorage
const backupId = (tab) => 'tab-' + (tab.backupKey || (tab.backupKey = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)));
const backupTimers = new Map();
function scheduleBackup(tab) {
  clearTimeout(backupTimers.get(tab.id));
  backupTimers.set(tab.id, setTimeout(() => {
    if (!state.tabs.includes(tab) || !isText(tab)) return;
    if (!tab.dirty && tab.path) { api.backupDelete(backupId(tab)); return; }
    if (!tab.path && tab.model.getValueLength() === 0) { api.backupDelete(backupId(tab)); return; }
    api.backupWrite(backupId(tab), {
      path: tab.path, title: tab.title, text: tab.model.getValue(), encoding: tab.encoding, bom: tab.bom,
      eol: tab.model.getEOL() === '\r\n' ? 'CRLF' : 'LF', lang: tab.model.getLanguageId(), mtime: tab.mtime, order: state.tabs.indexOf(tab), time: Date.now(),
    }).catch(() => {});
  }, 1500));
}
async function restoreBackups() {
  const list = await api.backupList();
  let n = 0;
  for (const b of list) {
    if (b.id === 'session') continue;
    try {
      if (b.path) {
        const st = await api.stat(b.path);
        let tab = st ? await openPath(b.path) : null;
        if (tab && isText(tab)) {
          if (tab.model.getValue() !== b.text) { tab.model.pushEditOperations([], [{ range: tab.model.getFullModelRange(), text: b.text }], () => null); n++; }
        } else if (!tab) { const t = newUntitled(b.text, b.lang, basename(b.path) + '（恢复）'); t.restoredFrom = b.path; n++; }
      } else { newUntitled(b.text, b.lang, b.title); n++; }
    } catch (e) { console.warn('restore failed', e); }
    api.backupDelete(b.id);
  }
  if (n) toast(`已恢复 ${n} 个未保存的文件（上次异常退出或未保存关闭前的内容）`, 'ok', 6000);
}

// ---------------------------------------------------------------- markdown / html / csv preview
const PREVIEW_LANGS = ['markdown', 'html', 'csv', 'tsv', 'latex'];
const hasPreview = (tab) => isText(tab) && PREVIEW_LANGS.includes(tab.model.getLanguageId()) && !(tab.model.getLanguageId() === 'latex' && /\.(bib|sty|cls)$/i.test(tab.path || ''));
let tex = null;   // LaTeX support (latex.js)
function applyPreviewLayout(tab) {
  const wrap = $('#editorWrap');
  if (!tab || tab !== activeTab()) return;
  const pv = hasPreview(tab);
  wrap.classList.toggle('has-preview', pv);
  const def = ['csv', 'tsv'].includes(tab.model.getLanguageId()) ? (tab.csvMode || 'edit') : (tab.mdMode || 'split');
  const mode = pv ? def : 'edit';
  wrap.dataset.mode = mode;
  $$('#previewBar button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  if (tex) tex.applyLayout(tab, mode);
  if (pv && mode !== 'edit') renderPreview(tab);
  editor.layout();
}
const previewTimers = new Map();
function schedulePreview(tab) {
  clearTimeout(previewTimers.get(tab.id));
  const delay = tab.model.getValueLength() > 200000 ? 600 : 180;
  previewTimers.set(tab.id, setTimeout(() => { if (tab === activeTab()) renderPreview(tab); }, delay));
}
let syncing = 0;
async function renderPreview(tab) {
  const frame = $('#previewFrame');
  const lang = tab.model.getLanguageId();
  if (lang === 'latex') return;   // the compiled PDF is shown by latex.js
  const theme = effectiveTheme();
  await views.ensurePreviewFrame(frame, theme);
  const doc = frame.contentDocument;
  const scroll = doc.scrollingElement ? doc.scrollingElement.scrollTop : 0;
  if (lang === 'markdown') {
    doc.body.className = 'markdown-body';
    doc.body.innerHTML = await views.renderMarkdown(tab.model.getValue());
    views.renderMermaid(doc, theme).catch(e => console.warn(e));
  } else if (lang === 'csv' || lang === 'tsv') {
    doc.body.className = 'csv-body';
    doc.body.innerHTML = views.renderCsvTable(tab.model.getValue(), lang === 'tsv' ? '\t' : ',');
  } else {
    doc.body.className = 'html-body';
    doc.body.innerHTML = views.sanitizeHtml(tab.model.getValue());
  }
  if (tab.path) views.resolveLocalImages(doc, dirname(tab.path), api);
  syncing = Date.now();
  if (doc.scrollingElement) doc.scrollingElement.scrollTop = scroll;
  frame.dataset.tab = tab.id;
  if (!frame.dataset.scrollHooked) {
    frame.dataset.scrollHooked = '1';
    doc.addEventListener('scroll', onPreviewScroll, { passive: true });
  }
}
function onPreviewScroll() {
  const t = activeTab();
  if (!hasPreview(t) || t.mdMode !== 'split' || t.model.getLanguageId() !== 'markdown') return;
  if (Date.now() - syncing < 120) return;
  syncing = -Date.now();
  const line = views.previewTopLine($('#previewFrame').contentDocument);
  editor.setScrollTop(editor.getTopForLineNumber(Math.floor(line)) + (line % 1) * editor.getOption(monaco.editor.EditorOption.lineHeight));
}
function setMdMode(mode) {
  const tab = activeTab(); if (!hasPreview(tab)) return toast('仅 Markdown / HTML / CSV / LaTeX 文件支持预览', 'warn');
  if (['csv', 'tsv'].includes(tab.model.getLanguageId())) tab.csvMode = mode; else tab.mdMode = mode;
  applyPreviewLayout(tab);
}
async function pasteImageFromClipboard(file) {
  const tab = activeTab();
  if (!isText(tab) || tab.model.getLanguageId() !== 'markdown') return false;
  if (!tab.path) { toast('请先保存 Markdown 文件，图片会保存到同目录的 assets 文件夹', 'warn'); return true; }
  if (!file) {
    const items = await navigator.clipboard.read().catch(() => []);
    for (const it of items) { const type = it.types.find(t => t.startsWith('image/')); if (type) { file = await it.getType(type); break; } }
    if (!file) { toast('剪贴板里没有图片'); return true; }
  }
  const d = new Date(), pad = (n) => String(n).padStart(2, '0');
  const name = `${basename(tab.path).replace(/\.[^.]+$/, '')}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.png`;
  const dir = joinPath(dirname(tab.path), 'assets');
  await api.mkdirp(dir);
  let bytes = new Uint8Array(await file.arrayBuffer());
  if (file.type !== 'image/png') {
    const bmp = await createImageBitmap(file); const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height; cv.getContext('2d').drawImage(bmp, 0, 0);
    bytes = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/png'))).arrayBuffer());
  }
  await api.writeBinary(joinPath(dir, name), bytes);
  const e = ed();
  e.executeEdits('paste-image', e.getSelections().map(s => ({ range: s, text: `![${name.replace(/\.png$/, '')}](assets/${name})`, forceMoveMarkers: true })));
  toast('图片已保存到 assets/' + name, 'ok');
  return true;
}

// ---------------------------------------------------------------- editor groups
function ensureEditor2() {
  if (editor2) return editor2;
  editor2 = monaco.editor.create($('#editorHost2'), { model: null, theme: monacoTheme(), ...editorOptions() });
  editor2.onDidFocusEditorText(() => { lastFocused = editor2; setFocusGroup(1); updateStatus(); updateBreadcrumbs(); });
  editor2.onDidChangeCursorSelection(() => { if (lastFocused === editor2) { updateStatus(); updateBreadcrumbsSoon(); } });
  $('#editorHost2').addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); e.stopPropagation(); zoom(e.deltaY < 0 ? 1 : -1); } }, { capture: true, passive: false });
  registerEditorKeys(editor2);
  return editor2;
}
async function activate1(tab, opts = {}) {
  const prev = activeIn(1);
  if (prev && prev !== tab && isText(prev) && editor2 && editor2.getModel() === prev.model) prev.viewState = editor2.saveViewState();
  state.active2 = tab ? tab.id : null;
  for (const t of groupTabs(1)) if (t.view) t.view.el.style.display = t === tab ? '' : 'none';
  const wrap = $('#editorWrap2');
  if (tab && isText(tab)) {
    ensureEditor2();
    wrap.style.display = '';
    if (editor2.getModel() !== tab.model) { editor2.setModel(tab.model); if (tab.viewState) editor2.restoreViewState(tab.viewState); }
    editor2.updateOptions({ readOnly: !!tab.readOnly });
    setTimeout(() => { editor2.layout(); if (!opts.noFocus) editor2.focus(); }, 0);
  } else {
    if (document.activeElement && wrap.contains(document.activeElement)) document.activeElement.blur();
    wrap.style.display = 'none';
    if (tab && tab.view && tab.view.onShow) { try { tab.view.onShow(); } catch (e) { console.warn(e); } }
    if (tab && tab.view && !opts.noFocus) {
      if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#editorWrap')) document.activeElement.blur();
      focusView(tab);
    }
  }
  if (!opts.noFocus) setFocusGroup(1, true);
  renderTabs();
  updateStatus();
  updateBreadcrumbs();
  api.setTitle(tab ? (tab.dirty ? '● ' : '') + (tab.path || tab.title) : '');
  side.highlightTree();
  side.refreshOutlineSoon();
}
// keyboard focus for a non-text view (the PDF page area, an image…)
function focusView(tab) {
  const v = tab && tab.view; if (!v) return;
  const el = (v.container && v.container.tabIndex >= 0 && v.container) || (v.el.tabIndex >= 0 && v.el) || v.el.querySelector('[tabindex="0"]');
  if (el) el.focus({ preventScroll: true });
}
function setFocusGroup(g, quiet) {
  if (g === 1 && !groupTabs(1).length) g = 0;
  const changed = state.focusGroup !== g;
  state.focusGroup = g;
  $('#group0').classList.toggle('focused', g === 0);
  $('#group1').classList.toggle('focused', g === 1);
  if (changed && !quiet) {
    const t = activeTab();
    updateStatus(); updateBreadcrumbs(); side.highlightTree(); side.refreshOutlineSoon();
    api.setTitle(t ? (t.dirty ? '● ' : '') + (t.path || t.title) : '');
  }
}
function layoutGroups() {
  const two = groupTabs(1).length > 0;
  const dir = settings.splitDir === 'col' ? 'col' : 'row';
  const groups = $('#groups');
  groups.classList.toggle('row', dir === 'row'); groups.classList.toggle('col', dir === 'col');
  groups.classList.toggle('two', two);
  $('#group1').style.display = two ? '' : 'none';
  $('#groupSplitter').style.display = two ? '' : 'none';
  const r = Math.min(0.85, Math.max(0.15, settings.splitRatio || 0.5));
  $('#group0').style.flex = two ? `0 0 calc(${(r * 100).toFixed(2)}% - 2px)` : '1 1 auto';
  $('#groupFlip').textContent = dir === 'row' ? '⇅' : '⇆';
  $('#groupFlip').title = dir === 'row' ? '改为上下排列' : '改为左右排列';
  if (!two && state.focusGroup === 1) setFocusGroup(0, true);
}
function setSplitDir(dir) { settings.splitDir = dir; saveSettings(); layoutGroups(); }
// move a tab to the other side (its place on the old side is taken by the neighbouring tab)
async function moveToGroup(tab, g, dir) {
  if (!tab || groupOf(tab) === g) { if (dir) setSplitDir(dir); return; }
  if (dir) setSplitDir(dir);
  const from = groupOf(tab), edFrom = from ? editor2 : editor;
  if (g === 0 && tab.twinOf) { await closeTwin(tab); return activate(tab.twinOf); }
  if (isText(tab) && edFrom && edFrom.getModel() === tab.model) { tab.viewState = edFrom.saveViewState(); edFrom.setModel(null); }
  const i = state.tabs.indexOf(tab);
  const wasActive = (from ? state.active2 : state.active) === tab.id;
  tab.group = g;
  if (tab.view) (g ? $('#viewHost2') : $('#viewHost')).append(tab.view.el);
  if (wasActive) {
    if (from) state.active2 = null; else state.active = null;
    const rest = groupTabs(from);
    if (!rest.length && from === 0) { mergeGroups(); return; }
    if (rest.length) { const pos = state.tabs.slice(0, i).filter(t => groupOf(t) === from).length; await activate(rest[Math.min(pos, rest.length - 1)], { noFocus: true }); }
  }
  await activate(tab);
  // the side that was left may grab focus back while it re-shows its editor: hand it to the moved tab afterwards
  setTimeout(() => {
    if (!state.tabs.includes(tab)) return;
    if (isText(tab)) (g ? editor2 : editor)?.focus();
    else if (tab.view) { if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.monaco-editor')) document.activeElement.blur(); focusView(tab); }
    setFocusGroup(g);
  }, 80);
  saveSession();
}
// "split right / down": move the tab over when its side has others; a lone text file is shown on both sides;
// a lone PDF / image asks which file to put on the other side
async function splitTo(tabArg, dir) {
  const tab = tabArg || activeTab();
  if (!tab) return toast('先打开一个文件', 'warn');
  setSplitDir(dir);
  const g = groupOf(tab), other = g ? 0 : 1;
  if (groupTabs(other).length) return moveToGroup(tab, other, dir);
  if (groupTabs(g).length > 1) return moveToGroup(tab, other, dir);
  if (isText(tab)) { const tw = makeTwin(tab); addTab(tw, null, 1); return; }
  const files = await api.openDialog({ single: true, title: '选择在另一侧打开的文件' }).catch(() => null);
  const p = Array.isArray(files) ? files[0] : files;
  if (p) await openPath(p, { group: 1 });
}
// one side left: everything goes back to the left / top
function mergeGroups() {
  const keep = state.active2;
  for (const t of groupTabs(1)) {
    if (t.twinOf) { const i = state.tabs.indexOf(t); state.tabs.splice(i, 1); continue; }
    if (isText(t) && editor2 && editor2.getModel() === t.model) { t.viewState = editor2.saveViewState(); editor2.setModel(null); }
    t.group = 0;
    if (t.view) $('#viewHost').append(t.view.el);
  }
  state.active2 = null;
  setFocusGroup(0, true);
  const a = state.tabs.find(t => t.id === keep) || activeIn(0) || state.tabs[state.tabs.length - 1] || null;
  activate(a);
  saveSession();
}
function focusOtherGroup() {
  const g = state.focusGroup ? 0 : 1;
  const t = activeIn(g);
  if (!t) return toast('只有一侧', 'warn');
  activate(t);
}

// ---------------------------------------------------------------- breadcrumbs
function updateBreadcrumbs() {
  renderBreadcrumbs($('#breadcrumbs'), editor, activeIn(0));
  if (editor2) renderBreadcrumbs($('#breadcrumbs2'), editor2, activeIn(1));
}
// the path / symbol bar above an editor (each side has its own)
function renderBreadcrumbs(bar, e, tab) {
  bar.innerHTML = '';
  if (!settings.breadcrumbs || !isText(tab) || !e.getModel()) { bar.style.display = 'none'; return; }
  bar.style.display = '';
  const m = e.getModel();
  const t = tab && tab.model === m ? tab : state.tabs.find(x => x.model === m) || tab;
  if (t.path && state.folder && t.path.startsWith(state.folder)) {
    const rel = t.path.slice(state.folder.length + 1).split(/[\\/]/);
    rel.forEach((seg, i) => { bar.append(h('span', { class: 'bc-seg' + (i === rel.length - 1 ? ' file' : '') }, seg)); bar.append(h('span', { class: 'bc-sep' }, '›')); });
  } else { bar.append(h('span', { class: 'bc-seg file' }, t.title)); bar.append(h('span', { class: 'bc-sep' }, '›')); }
  const pos = e.getPosition();
  const path = pos ? symbolPath(m, pos) : [];
  path.forEach((s, i) => {
    const [ic, col] = symbolKindIcon(s.kind);
    const seg = h('span', { class: 'bc-seg sym', title: s.detail || '' }, h('span', { class: 'sym-ic', style: { color: col } }, ic), s.name);
    seg.addEventListener('click', () => { e.focus(); e.trigger('bc', 'editor.action.quickOutline'); });
    bar.append(seg);
    if (i < path.length - 1) bar.append(h('span', { class: 'bc-sep' }, '›'));
  });
  if (!path.length) bar.lastChild && bar.lastChild.classList.contains('bc-sep') && bar.lastChild.remove();
  if (canReadText(t)) bar.append(h('button', { class: 'bc-read', title: '用阅读模式打开（分页、字体排版、书签、笔记、朗读）  Ctrl+Alt+R', onclick: () => readMode(t) }, '📖 阅读模式'));
}
const updateBreadcrumbsSoon = debounce(updateBreadcrumbs, 150);

// ---------------------------------------------------------------- lint / format with external tools
const LINT_LANGS = ['verilog', 'systemverilog', 'vhdl', 'python', 'c', 'cpp'];
async function runLint(tab, quiet) {
  if (!isText(tab)) return;
  const lang = tab.model.getLanguageId();
  if (!LINT_LANGS.includes(lang)) { if (!quiet) toast('当前语言没有可用的语法检查器', 'warn'); return; }
  const r = await api.lint(tab.path, lang, tab.model.getValue());
  if (!r.tool) {
    monaco.editor.setModelMarkers(tab.model, 'moyue-lint', []);
    if (!quiet) toast(`未找到检查工具：${(r.missing || []).join(' / ')}。安装后加入 PATH 即可使用。`, 'warn', 7000);
    return;
  }
  const S = monaco.MarkerSeverity;
  monaco.editor.setModelMarkers(tab.model, 'moyue-lint', r.markers.map(mk => {
    const line = Math.min(Math.max(1, mk.line), tab.model.getLineCount());
    const col = Math.max(1, mk.col);
    const word = tab.model.getWordAtPosition({ lineNumber: line, column: col });
    return { startLineNumber: line, startColumn: col, endLineNumber: line, endColumn: word ? word.endColumn : tab.model.getLineMaxColumn(line), message: mk.message, source: r.tool,
      severity: mk.severity === 'warning' ? S.Warning : mk.severity === 'info' ? S.Info : S.Error };
  }));
  tab.lintCount = r.markers.length;
  updateStatus();
  if (!quiet) toast(r.markers.length ? `${r.tool}：${r.markers.length} 个问题（F8 / 状态栏查看）` : `${r.tool}：没有发现问题 ✓`, r.markers.length ? 'warn' : 'ok');
}
function registerExternalFormatters() {
  for (const lang of ['verilog', 'systemverilog', 'c', 'cpp', 'python']) {
    monaco.languages.registerDocumentFormattingEditProvider(lang, {
      displayName: '外部格式化工具',
      async provideDocumentFormattingEdits(model, options) {
        const r = await api.format(lang, model.getValue(), { tabSize: options.tabSize });
        if (!r.tool) { toast(`未找到格式化工具：${(r.missing || []).join(' / ')}`, 'warn', 6000); return []; }
        if (r.error) { toast(`${r.tool}：${r.error}`, 'error', 6000); return []; }
        return [{ range: model.getFullModelRange(), text: r.text }];
      },
    });
  }
}

// ---------------------------------------------------------------- diff
async function diffWithSaved(tab) {
  tab = tab || activeTab();
  if (!isText(tab) || !tab.path) return toast('请先切换到已保存的文本文件', 'warn');
  const r = await api.readText(tab.path, tab.encoding === 'utf-8' && tab.bom ? 'utf-8-bom' : tab.encoding);
  openDiff({ leftText: r.text, leftTitle: tab.title + '（磁盘）', rightModel: tab.model, rightTitle: tab.title + '（编辑中）', lang: tab.model.getLanguageId(), title: `${tab.title} ↔ 已保存` });
}
async function modelOrTextFor(p) {
  const t = findTabByPath(p);
  if (isText(t)) return { model: t.model, title: t.title, lang: t.model.getLanguageId() };
  const r = await api.readText(p);
  if (r.binary) throw new Error('二进制文件无法比较：' + basename(p));
  return { text: r.text, title: basename(p), lang: languageFor(monaco, p) };
}
async function diffWith(otherPath, basePath) {
  const cur = activeTab();
  const leftP = basePath || (isText(cur) && cur.path);
  let left;
  if (leftP) left = await modelOrTextFor(leftP);
  else if (isText(cur)) left = { model: cur.model, title: cur.title, lang: cur.model.getLanguageId() };
  else return toast('请先打开一个文本文件', 'warn');
  const right = await modelOrTextFor(otherPath);
  openDiff({ leftModel: left.model, leftText: left.text, leftTitle: left.title, rightModel: right.model, rightText: right.text, rightTitle: right.title, lang: left.lang || right.lang, title: `${left.title} ↔ ${right.title}` });
}
async function diffPick() {
  const items = [
    ...state.tabs.filter(t => isText(t)).map(t => ({ label: t.title, detail: t.path || '（未保存）', value: 'tab:' + t.id })),
    { label: '从磁盘选择文件…', value: 'disk' },
  ];
  const pickOne = async (title) => {
    const v = await pick(items, { title, placeholder: '选择要比较的文件' });
    if (!v) return null;
    if (v === 'disk') { const f = await api.openDialog({ title, single: true }); return f[0] ? await modelOrTextFor(f[0]) : null; }
    const t = state.tabs.find(x => x.id === Number(v.slice(4)));
    return { model: t.model, title: t.title, lang: t.model.getLanguageId() };
  };
  const a = await pickOne('比较：选择左侧（原始）文件'); if (!a) return;
  const b = await pickOne('比较：选择右侧（修改后）文件'); if (!b) return;
  openDiff({ leftModel: a.model, leftText: a.text, leftTitle: a.title, rightModel: b.model, rightText: b.text, rightTitle: b.title, lang: a.lang || b.lang, title: `${a.title} ↔ ${b.title}` });
}
async function openDiff(spec) {
  const tab = { kind: 'diff', path: null, title: spec.title, dirty: false };
  tab.view = new views.DiffView(tab, viewCtx, spec);
  addTab(tab);
  await tab.view.load();
}

// ---------------------------------------------------------------- Verilog module instantiation
async function instantiateModule() {
  const e = ed(); const tab = activeTab();
  if (!isText(tab) || !['verilog', 'systemverilog'].includes(e.getModel().getLanguageId())) return toast('请在 Verilog / SystemVerilog 文件中使用', 'warn');
  const mods = [];
  const add = (list, src) => list.forEach(m => { if (!mods.some(x => x.name === m.name)) mods.push({ ...m, src }); });
  for (const t of state.tabs) if (isText(t) && ['verilog', 'systemverilog'].includes(t.model.getLanguageId())) add(parseVerilogModules(t.model.getValue()), t.title);
  if (state.folder) {
    toast('正在扫描文件夹中的模块…');
    const r = await api.findInFiles({ root: state.folder, query: '^\\s*module\\s+\\w+', regex: true, include: '*.v,*.sv,*.vh,*.svh', maxResults: 3000 });
    for (const f of r.results.slice(0, 400)) {
      if (findTabByPath(f.path)) continue;
      const txt = await api.readText(f.path).catch(() => null);
      if (txt && !txt.binary) add(parseVerilogModules(txt.text), basename(f.path));
    }
  }
  if (!mods.length) return toast('没有找到模块定义', 'warn');
  const v = await pick(mods.map((m, i) => ({ label: m.name, detail: `${m.src} · ${m.ports.length} 个端口${m.params.length ? ` · ${m.params.length} 个参数` : ''}`, value: i })), { title: '选择要例化的模块' });
  if (v === undefined || v === null) return;
  const model = e.getModel();
  const pos = e.getPosition();
  const indent = model.getLineContent(pos.lineNumber).match(/^\s*/)[0];
  const unit = model.getOptions().insertSpaces ? ' '.repeat(model.getOptions().tabSize) : '\t';
  const text = instantiationTemplate(mods[v], unit).split('\n').map((l, i) => (i ? indent + l : l)).join(model.getEOL());
  e.executeEdits('instantiate', [{ range: e.getSelection(), text, forceMoveMarkers: true }]);
  e.focus();
}

// ---------------------------------------------------------------- sidebar helpers
async function openFolder(dir, opts = {}) {
  if (!dir) { const r = await api.openDialog({ folder: true, title: '打开文件夹' }); if (!r.length) return; dir = r[0]; }
  state.folder = dir; settings.lastFolder = dir; saveSettings();
  if (!settings.sidebar && !opts.restore) toggleSidebar(true);
  side.showPanel('files', { quiet: !!opts.restore });
  await side.loadFolder(dir);
  saveSession();
}
function toggleSidebar(force) {
  settings.sidebar = typeof force === 'boolean' ? force : !settings.sidebar;
  saveSettings();
  syncSidebarUi();
  syncMenu();
}
function syncSidebarUi() {
  $('#app').classList.toggle('no-sidebar', !settings.sidebar);
  const b = $('#sideToggle');
  if (b) { b.textContent = settings.sidebar ? '«' : '»'; b.title = (settings.sidebar ? '隐藏' : '显示') + '侧边栏 (Ctrl+B)'; }
  requestAnimationFrame(() => { editor && editor.layout(); editor2 && editor2.layout(); });
}
async function revealInFile(target, line, col, len) {
  const tab = typeof target === 'string' ? await openPath(target) : target;
  if (!tab) return;
  if (tab !== activeTab()) await activate(tab);
  if (!isText(tab)) return;
  const range = { startLineNumber: line, startColumn: col || 1, endLineNumber: line, endColumn: (col || 1) + (len || 0) };
  editor.revealRangeInCenterIfOutsideViewport(range);
  editor.setSelection(range);
  editor.focus();
}
function replaceInModel(tab, q) {
  const src = q.regex ? q.query : q.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const ms = tab.model.findMatches(src, false, true, q.caseSensitive, q.wholeWord ? '`~!@#$%^&*()-=+[{]}\\|;:\'",.<>/? \t' : null, true);
  if (!ms.length) return 0;
  tab.model.pushEditOperations([], ms.map(m => ({ range: m.range, text: q.regex ? m.matches[0].replace(new RegExp(src, q.caseSensitive ? 'u' : 'iu'), q.replacement) : q.replacement })), () => null);
  return ms.length;
}

// ---------------------------------------------------------------- status bar
function sbItem(text, title, onclick, cls) {
  return h('span', { class: 'sb-item' + (onclick ? ' clickable' : '') + (cls ? ' ' + cls : ''), title: title || '', onclick }, text);
}
function updateStatus() {
  const left = $('#sbLeft'), right = $('#sbRight');
  left.innerHTML = ''; right.innerHTML = '';
  if ((settings.uiZoom || 1) !== 1) right.append(sbItem(`界面 ${Math.round(settings.uiZoom * 100)}%`, '界面缩放（Ctrl+Shift+= / Ctrl+Shift+-），点击恢复 100%', () => uiZoom(0)));
  const tab = activeTab();
  if (!tab) { left.append(sbItem('就绪')); return; }
  if (isText(tab)) {
    const e = ed();
    const m = e.getModel() || tab.model;
    const pos = e.getPosition() || { lineNumber: 1, column: 1 };
    const sels = e.getSelections() || [];
    const selLen = sels.reduce((n, s) => n + m.getValueLengthInRange(s), 0);
    const owner = state.tabs.find(t => t.model === m) || tab;
    left.append(sbItem((owner.path || owner.title) + (owner.readOnly ? '（只读）' : ''), owner.path || ''));
    const markers = monaco.editor.getModelMarkers({ resource: m.uri });
    const errs = markers.filter(x => x.severity === monaco.MarkerSeverity.Error).length, warns = markers.length - errs;
    if (markers.length) left.append(sbItem(`⨯ ${errs}  ⚠ ${warns}`, '问题（F8 跳到下一个）', () => { e.focus(); e.trigger('sb', 'editor.action.marker.next'); }, errs ? 'err' : 'warn'));
    right.append(
      sbItem(`行 ${pos.lineNumber}，列 ${pos.column}` + (selLen ? `（已选 ${selLen}${sels.length > 1 ? `，${sels.length} 处` : ''}）` : ''), '转到行 (Ctrl+G)', () => runEditorAction('editor.action.gotoLine')),
      sbItem(`${m.getLineCount()} 行 · ${m.getValueLength()} 字符`, '文档统计'),
      sbItem(m.getOptions().insertSpaces ? `空格: ${m.getOptions().tabSize}` : `Tab: ${m.getOptions().tabSize}`, '选择缩进方式', pickIndent),
      sbItem(encLabel(owner), '选择编码', pickEncoding),
      sbItem((m.getEOL() === '\r\n' ? 'CRLF' : 'LF') + (owner.mixedEol ? ' ⚠' : ''), owner.mixedEol ? '文件原本混用了换行符，保存时将统一' : '切换换行符', () => setEol(m.getEOL() === '\r\n' ? 'LF' : 'CRLF'), owner.mixedEol ? 'warn' : ''),
      sbItem(LANG_LABELS[m.getLanguageId()] || m.getLanguageId(), '选择语言模式', pickLanguage),
      sbItem(`${settings.fontSize}px`, '字号（Ctrl+滚轮 / Ctrl+= / Ctrl+-）', () => zoom(0)),
    );
  } else if (tab.view) {
    left.append(sbItem(tab.path || tab.title, tab.path || ''));
    let items = [];
    try { items = tab.view.status ? tab.view.status() : []; } catch { /* view not ready */ }
    for (const it of items) right.append(sbItem(it.text, it.title, it.onclick));
  } else if (tab.kind === 'lazy') left.append(sbItem(tab.path));
}

async function pickIndent() {
  const m = ed().getModel(); if (!m) return;
  const v = await pick([
    { label: '使用空格缩进', value: 'spaces' }, { label: '使用 Tab 缩进', value: 'tabs' },
    { label: '将缩进转换为空格', value: 'toSpaces' }, { label: '将缩进转换为 Tab', value: 'toTabs' },
    { label: '根据内容检测缩进', value: 'detect' },
    ...[2, 3, 4, 8].map(n => ({ label: `缩进宽度 ${n}`, value: 'w' + n, current: m.getOptions().tabSize === n })),
  ], { placeholder: '缩进设置' });
  if (!v) return;
  if (v === 'spaces') m.updateOptions({ insertSpaces: true });
  else if (v === 'tabs') m.updateOptions({ insertSpaces: false });
  else if (v === 'toSpaces') runEditorAction('editor.action.indentationToSpaces');
  else if (v === 'toTabs') runEditorAction('editor.action.indentationToTabs');
  else if (v === 'detect') m.detectIndentation(settings.insertSpaces, settings.tabSize);
  else m.updateOptions({ tabSize: Number(v.slice(1)) });
  updateStatus();
}
async function pickEncoding() {
  const tab = activeTab(); if (!isText(tab)) return;
  const action = await pick([{ label: '使用编码重新打开', detail: '按指定编码重新读取文件（乱码时使用）', value: 'reopen' }, { label: '使用编码保存', detail: '保存时转换为指定编码', value: 'save' }], { placeholder: '选择操作' });
  if (!action) return;
  const enc = await pick(ENC_LIST.filter(e => action === 'save' || e !== 'utf-8-bom').map(e => ({ label: ENC_LABEL[e], value: e, current: e === tab.encoding })), { placeholder: '选择编码' });
  if (!enc) return;
  if (action === 'reopen') reopenWithEncoding(tab, enc); else setEncoding(tab, enc);
}
function setEncoding(tab, enc) {
  if (!isText(tab)) return;
  tab.encoding = enc === 'utf-8-bom' ? 'utf-8' : enc;
  tab.bom = enc === 'utf-8-bom' || /^utf-16/.test(enc);
  if (enc === 'utf-8') tab.bom = false;
  setDirty(tab, true); updateStatus();
  toast('保存时将使用 ' + encLabel(tab));
}
function setEol(eol) {
  const m = ed().getModel(); if (!m) return;
  m.pushEOL(eol === 'CRLF' ? monaco.editor.EndOfLineSequence.CRLF : monaco.editor.EndOfLineSequence.LF);
  const t = state.tabs.find(x => x.model === m); if (t) { t.mixedEol = false; setDirty(t, true); }
  updateStatus();
}
async function pickLanguage() {
  const m = ed().getModel(); if (!m) return;
  const cur = m.getLanguageId();
  const langs = monaco.languages.getLanguages().map(l => ({ label: LANG_LABELS[l.id] || (l.aliases && l.aliases[0]) || l.id, detail: (l.extensions || []).slice(0, 4).join(' '), value: l.id, current: l.id === cur, keywords: l.id }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const v = await pick(langs, { placeholder: '选择语言模式' });
  if (v) setLanguage(v);
}
function setLanguage(id) {
  const m = ed().getModel(); if (!m) return;
  monaco.editor.setModelLanguage(m, id);
  const t = state.tabs.find(x => x.model === m); if (t) t.userLang = true;
  updateStatus();
}

// ---------------------------------------------------------------- commands
function runEditorAction(id) {
  const tab = activeTab(); if (!isText(tab)) return false;
  const e = ed();
  e.focus();
  const a = e.getAction(id);
  if (a) { if (a.isSupported && !a.isSupported()) { toast('当前语言不支持此操作', 'warn'); return false; } a.run(); return true; }
  e.trigger('menu', id, null);
  return true;
}
// whole-interface zoom (top bar, tabs, sidebar, status bar, dialogs…); the editor text keeps its own size
function uiZoom(dir) {
  const cur = settings.uiZoom || 1;
  let next = 1;
  if (dir > 0) next = UI_ZOOMS.find(z => z > cur + 0.001) || UI_ZOOMS[UI_ZOOMS.length - 1];
  else if (dir < 0) next = [...UI_ZOOMS].reverse().find(z => z < cur - 0.001) || UI_ZOOMS[0];
  if (next === cur && dir) return;
  settings.uiZoom = next; saveSettings(); applyZoom();
  toast(`界面缩放 ${Math.round(next * 100)}%`);
}
function applyZoom() {
  api.setUiZoom(settings.uiZoom || 1);
  if (editor) editor.updateOptions(editorOptions());
  if (editor2) editor2.updateOptions(editorOptions());
  for (const t of state.tabs) if (t.view && t.view.onZoom) try { t.view.onZoom(); } catch {}
  updateStatus();
}
function zoom(dir) {
  const tab = activeTab();
  if (tab && tab.view && tab.view.zoom) return tab.view.zoom(dir);
  settings.fontSize = dir === 0 ? DEFAULTS.fontSize : Math.max(8, Math.min(48, settings.fontSize + dir));
  saveSettings(); editor.updateOptions(editorOptions()); if (editor2) editor2.updateOptions(editorOptions()); updateStatus();
}
let wenkaiLoaded = false;
function applySettings() {
  const theme = effectiveTheme();
  paintTheme(theme);
  document.documentElement.style.setProperty('--ui-font-size', '13px');
  applyZoom();
  api.setTheme(settings.theme === 'system' ? 'system' : themeKind(theme) === 'light' ? 'light' : 'dark');
  if (settings.fontPreset === 'wenkai' && !wenkaiLoaded) {
    wenkaiLoaded = true;
    document.head.append(h('link', { rel: 'stylesheet', href: '../node_modules/lxgw-wenkai-webfont/lxgwwenkaimono-regular.css' }));
    document.fonts.load("16px 'LXGW WenKai Mono'", '中文Ab').then(() => { monaco.editor.remeasureFonts(); });
  }
  monaco.editor.setTheme(monacoTheme());
  editor.updateOptions(editorOptions());
  if (editor2) editor2.updateOptions(editorOptions());
  syncSidebarUi();
  $('#sidebar').style.width = settings.sidebarWidth + 'px';
  for (const t of state.tabs) if (t.view && t.view.onTheme) t.view.onTheme(theme);
  const tab = activeTab(); if (hasPreview(tab)) { views.resetPreviewFrame($('#previewFrame')); $('#previewFrame').dataset.scrollHooked = ''; applyPreviewLayout(tab); }
  syncMenu(); updateStatus(); updateBreadcrumbs();
}
function syncMenu() {
  api.setMenuState({ recent, wordWrap: settings.wordWrap, minimap: settings.minimap, whitespace: settings.whitespace === 'all', sidebar: settings.sidebar, theme: settings.theme, themes: THEMES.map(t => ({ id: t.id, name: t.name, group: t.group })), stickyScroll: settings.stickyScroll, lintOnSave: settings.lintOnSave, nativeMenu: !!settings.nativeMenu });
}
function toggleSetting(key, on, off) {
  if (on !== undefined) settings[key] = settings[key] === on ? off : on; else settings[key] = !settings[key];
  saveSettings(); applySettings();
}

async function openSettings() {
  const r = await form('设置', [
    { key: 'latexEngine', label: 'LaTeX 编译引擎', type: 'select', value: settings.latexEngine || 'auto', options: [{ label: '自动（优先内置 Tectonic）', value: 'auto' }, { label: '内置 Tectonic', value: 'tectonic' }, { label: '电脑上的 pdfLaTeX', value: 'pdflatex' }, { label: '电脑上的 XeLaTeX', value: 'xelatex' }, { label: '电脑上的 LuaLaTeX', value: 'lualatex' }] },
    { key: 'latexAutoCompile', label: '保存 .tex 时自动编译', type: 'checkbox', value: settings.latexAutoCompile !== false },
    { key: 'theme', label: '主题', type: 'select', value: settings.theme, options: [{ label: '跟随系统（深色 / 浅色自动切换）', value: 'system' }, ...THEMES.map(t => ({ label: `${t.group} · ${t.name}`, value: t.id }))], button: { label: '预览挑选…', action: (set) => themePicker().then(() => set(settings.theme)) } },
    { key: 'fontSize', label: '编辑器字号', type: 'number', value: settings.fontSize, min: 8, max: 48 },
    { key: 'uiZoom', label: '界面缩放', type: 'select', value: String(settings.uiZoom || 1), options: UI_ZOOMS.map(z => ({ label: `${Math.round(z * 100)}%` + (z === 1 ? '（默认）' : ''), value: String(z) })), hint: '放大或缩小顶部栏、标签、侧边栏、状态栏和对话框；编辑器字号单独调。\n快捷键 Ctrl+Shift+= / Ctrl+Shift+-，或在这些区域按住 Ctrl 滚动滚轮' },
    ...(/Mac/.test(navigator.platform) ? [] : [{ key: 'nativeMenu', label: '使用系统菜单栏', type: 'checkbox', value: !!settings.nativeMenu, hint: '默认用软件自己画的菜单栏：跟随主题，也跟着界面缩放；勾选后换回 Windows 的白色菜单栏' }]),
    { key: 'sidebarStart', label: '启动时侧边栏', type: 'select', value: settings.sidebarStart || 'remember', options: [{ label: '保持上次关闭时的状态', value: 'remember' }, { label: '总是隐藏', value: 'hidden' }, { label: '总是显示', value: 'shown' }], hint: 'Ctrl+B 随时显示 / 隐藏' },
    { key: 'fontPreset', label: '编辑器字体方案', type: 'select', value: settings.fontPreset, options: [{ label: 'Cascadia / Consolas + 微软雅黑（默认）', value: 'default' }, { label: '霞鹜文楷等宽（中文严格占 2 个英文宽，注释表格对齐）', value: 'wenkai' }, { label: '自定义（使用下一项）', value: 'custom' }] },
    { key: 'fontFamily', label: '自定义字体', value: settings.fontFamily, hint: '字体方案选“自定义”时生效；按顺序回退' },
    { key: 'tabSize', label: '默认缩进宽度', type: 'number', value: settings.tabSize, min: 1, max: 16 },
    { key: 'insertSpaces', label: '按 Tab 插入空格', type: 'checkbox', value: settings.insertSpaces },
    { key: 'detectIndentation', label: '根据文件内容自动检测缩进', type: 'checkbox', value: settings.detectIndentation },
    { key: 'wordWrap', label: '自动换行', type: 'checkbox', value: settings.wordWrap },
    { key: 'whitespace', label: '显示空白字符', type: 'select', value: settings.whitespace, options: [{ label: '不显示', value: 'none' }, { label: '仅选中内容', value: 'selection' }, { label: '仅行尾', value: 'trailing' }, { label: '缩进与行尾之外', value: 'boundary' }, { label: '全部（含 Tab/空格）', value: 'all' }] },
    { key: 'rulers', label: '标尺列', value: settings.rulers, hint: '例如 80,120；留空不显示' },
    { key: 'lineNumbers', label: '行号', type: 'select', value: settings.lineNumbers, options: [{ label: '显示', value: 'on' }, { label: '相对行号', value: 'relative' }, { label: '隐藏', value: 'off' }] },
    { key: 'minimap', label: '小地图', type: 'checkbox', value: settings.minimap },
    { key: 'breadcrumbs', label: '面包屑导航（文件 › 模块 › always）', type: 'checkbox', value: settings.breadcrumbs },
    { key: 'stickyScroll', label: '粘性滚动（顶部显示当前函数/模块）', type: 'checkbox', value: settings.stickyScroll },
    { key: 'bracketColors', label: '彩色括号配对', type: 'checkbox', value: settings.bracketColors },
    { key: 'fontLigatures', label: '连字（需字体支持）', type: 'checkbox', value: settings.fontLigatures },
    { key: 'cursorStyle', label: '光标样式', type: 'select', value: settings.cursorStyle, options: [{ label: '竖线', value: 'line' }, { label: '方块', value: 'block' }, { label: '下划线', value: 'underline' }] },
    { key: 'defaultEncoding', label: '新建文件编码', type: 'select', value: settings.defaultEncoding, options: ENC_LIST.map(e => ({ label: ENC_LABEL[e], value: e })) },
    { key: 'defaultEol', label: '新建文件换行符', type: 'select', value: settings.defaultEol, options: [{ label: 'CRLF (Windows)', value: 'CRLF' }, { label: 'LF (Unix)', value: 'LF' }] },
    { key: 'mdMode', label: 'Markdown 默认视图', type: 'select', value: settings.mdMode, options: [{ label: '编辑', value: 'edit' }, { label: '分屏', value: 'split' }, { label: '预览', value: 'preview' }] },
    { key: 'lintOnSave', label: '保存时自动语法检查（需外部工具）', type: 'checkbox', value: settings.lintOnSave },
    { key: 'largeFileMB', label: '大文件只读模式阈值 (MB)', type: 'number', value: settings.largeFileMB, min: 5, max: 2000 },
    { key: 'autoSave', label: '自动保存', type: 'select', value: settings.autoSave, options: [{ label: '关闭', value: 'off' }, { label: '停止输入 1.5 秒后', value: 'afterDelay' }] },
    { key: 'restoreSession', label: '启动时恢复上次打开的文件', type: 'checkbox', value: settings.restoreSession },
  ], { ok: '保存设置' });
  if (!r) return;
  Object.assign(settings, r);
  settings.uiZoom = Number(settings.uiZoom) || 1;
  syncMenu();
  if (settings.fontPreset !== 'custom') settings.fontFamily = FONT_PRESETS[settings.fontPreset] || FONT_PRESETS.default;
  saveSettings();
  for (const t of state.tabs) if (isText(t) && !settings.detectIndentation) t.model.updateOptions({ tabSize: settings.tabSize, insertSpaces: settings.insertSpaces });
  applySettings();
}

async function documentHtml(tab, forPrint) {
  const lang = tab.model.getLanguageId();
  let body, css;
  if (lang === 'markdown') {
    let inner = await views.renderMarkdown(tab.model.getValue());
    // render mermaid diagrams into the exported HTML as static SVG
    const tmp = document.createElement('div'); tmp.innerHTML = inner;
    if (tmp.querySelector('.mermaid-pending')) { await views.renderMermaid(tmp, 'light'); inner = tmp.innerHTML; }
    inner = await views.inlineLocalImages(inner, tab.path ? dirname(tab.path) : null, api);
    body = `<article class="markdown-body">${inner}</article>`;
    css = await views.exportCss();
  } else if (lang === 'csv' || lang === 'tsv') {
    body = views.renderCsvTable(tab.model.getValue(), lang === 'tsv' ? '\t' : ',');
    css = (await views.exportCss()) + '.csv-table td,.csv-table th{color:#222 !important}';
  } else {
    const prev = monacoTheme();
    monaco.editor.setTheme('vs');
    const colored = await monaco.editor.colorize(tab.model.getValue(), lang, { tabSize: tab.model.getOptions().tabSize });
    const tokenCss = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } })
      .filter(r => r.selectorText && /\.mtk\d+|\.mtk[ibus]/.test(r.selectorText)).map(r => r.cssText).join('\n');
    monaco.editor.setTheme(prev);
    const lines = colored.split(/<br\/?>/);
    body = `<table class="code"><tbody>${lines.map((l, i) => `<tr><td class="ln">${i + 1}</td><td class="src">${l || ' '}</td></tr>`).join('')}</tbody></table>`;
    css = tokenCss + `\nbody{margin:0}.code{border-collapse:collapse;font-family:Consolas,'Cascadia Mono','Microsoft YaHei',monospace;font-size:9.5pt;line-height:1.45;tab-size:${tab.model.getOptions().tabSize}}
.code td{vertical-align:top;padding:0}.code .ln{color:#999;text-align:right;padding-right:10px;user-select:none;border-right:1px solid #ddd}.code .src{padding-left:10px;white-space:pre-wrap;word-break:break-all}
h1.title{font:600 11pt 'Microsoft YaHei',sans-serif;margin:0 0 8px;color:#444}`;
    body = `<h1 class="title">${escapeHtml(tab.path || tab.title)}</h1>` + body;
  }
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>${escapeHtml(tab.title)}</title><style>${css}</style></head><body>${body}</body></html>`;
}
async function exportPdf() {
  const tab = activeTab();
  if (!isText(tab)) return toast('请先切换到文本或 Markdown 文件', 'warn');
  const out = await api.saveDialog({ defaultPath: (tab.path ? tab.path.replace(/\.[^.\\/]+$/, '') : tab.title) + '.pdf', filters: [{ name: 'PDF', extensions: ['pdf'] }] });
  if (!out) return;
  toast('正在导出 PDF…');
  const html = await documentHtml(tab);
  const bytes = await api.exportPdf(html, { baseDir: tab.path ? dirname(tab.path) : null, pageNumbers: true });
  await api.writeBinary(out, bytes);
  const r = await confirmBox('导出完成', out, ['用“阅”打开', '关闭']);
  if (r === 0) openPath(out);
}
async function exportHtml() {
  const tab = activeTab();
  if (!isText(tab) || tab.model.getLanguageId() !== 'markdown') return toast('仅 Markdown 文件可导出 HTML', 'warn');
  const out = await api.saveDialog({ defaultPath: (tab.path ? tab.path.replace(/\.[^.\\/]+$/, '') : tab.title) + '.html', filters: [{ name: 'HTML', extensions: ['html'] }] });
  if (!out) return;
  await api.writeText(out, await documentHtml(tab), 'utf-8', false);
  toast('已导出：' + basename(out) + '（图片与公式字体已内嵌）', 'ok');
}
async function printActive() {
  const tab = activeTab();
  if (!tab) return;
  if (tab.view && tab.view.print) return tab.view.print();
  if (!isText(tab)) return toast('此类文件请用系统程序打印', 'warn');
  const html = await documentHtml(tab, true);
  await api.printHtml(html, { baseDir: tab.path ? dirname(tab.path) : null });
}

function removeEmptyLines() {
  const e = ed(); const m = e.getModel(); if (!m) return;
  const eol = m.getEOL();
  const text = m.getValue().split(eol).filter(l => l.trim() !== '').join(eol);
  e.pushUndoStop(); e.executeEdits('removeEmpty', [{ range: m.getFullModelRange(), text }]); e.pushUndoStop();
}
function insertDate() {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  const s = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  const e = ed(); e.focus();
  e.executeEdits('date', e.getSelections().map(sel => ({ range: sel, text: s, forceMoveMarkers: true })));
}
async function reopenClosed() {
  while (state.closed.length) { const p = state.closed.pop(); if (await api.stat(p)) { await openPath(p); return; } }
  toast('没有可重新打开的标签页');
}
async function tabOverflowMenu() {
  const v = await pick(state.tabs.map(t => ({ label: (t.dirty ? '● ' : '') + t.title, detail: t.path || '', value: t.id, current: t === activeTab() })), { placeholder: '切换到标签页…' });
  if (v != null) { const t = state.tabs.find(x => x.id === v); if (t) activate(t); }
}
async function toolsInfo() {
  const r = await api.toolsAvailable();
  const row = (k, d) => `<tr><td>${k}</td><td>${r[k] ? '<span style="color:#3fb950">✓ 已找到</span>' : '<span class="muted">未安装</span>'}</td><td class="muted">${d}</td></tr>`;
  infoBox('外部工具', `<p>以下工具在系统 PATH 中找到后会自动启用（保存时检查 / F8 检查 / Shift+Alt+F 格式化）：</p><table class="kbd-table">
    ${row('verilator', 'Verilog/SV 语法与 lint（推荐）')}${row('verible-verilog-lint', 'SV 风格检查')}${row('verible-verilog-format', 'Verilog/SV 格式化')}${row('iverilog', 'Verilog 语法检查')}
    ${row('ghdl', 'VHDL 语法检查')}${row('python', 'Python 语法检查')}${row('python3', 'Python 语法检查')}${row('gcc', 'C 语法检查')}${row('clang', 'C 语法检查')}
    ${row('clang-format', 'C/C++ 格式化')}${row('ruff', 'Python 格式化')}${row('black', 'Python 格式化')}</table>`);
}

// ---------------------------------------------------------------- Markdown table of contents
const TOC_START = /^[ \t]*<!--\s*toc\s*-->[ \t]*$/im, TOC_END = /^[ \t]*<!--\s*tocstop\s*-->[ \t]*$/im;
function mdHeadings(lines) {
  const heads = [];
  let fence = false, inToc = false;
  lines.forEach((ln, i) => {
    if (/^\s{0,3}(```|~~~)/.test(ln)) { fence = !fence; return; }
    if (fence) return;
    if (TOC_START.test(ln)) { inToc = true; return; }
    if (TOC_END.test(ln)) { inToc = false; return; }
    if (inToc) return;
    let m = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(ln);
    if (m) { heads.push({ level: m[1].length, name: m[2], line: i }); return; }
    if (ln.trim() && i + 1 < lines.length && (i === 0 || !lines[i - 1].trim()) && !/^\s*([-*+>|]|\d+[.)])\s/.test(ln)) {
      if (/^=+\s*$/.test(lines[i + 1])) heads.push({ level: 1, name: ln.trim(), line: i });
      else if (/^-{2,}\s*$/.test(lines[i + 1])) heads.push({ level: 2, name: ln.trim(), line: i });
    }
  });
  return heads;
}
function buildMdToc(text, eol, maxDepth = 3) {
  const lines = text.split(/\r?\n/);
  const heads = mdHeadings(lines);
  const seen = new Map();
  for (const hd of heads) hd.slug = views.uniqueSlug(hd.name, seen);   // same order as the preview → same anchors
  let list = heads.filter(hd => !/^(目\s*录|contents|table of contents|toc)$/i.test(views.plainHeading(hd.name)));
  // a single leading H1 is the document title, not a TOC entry
  if (list.length > 1 && list[0].level === 1 && list.filter(hd => hd.level === 1).length === 1) list = list.slice(1);
  if (!list.length) return null;
  const min = Math.min(...list.map(hd => hd.level));
  list = list.filter(hd => hd.level < min + maxDepth);
  const body = list.map(hd => '  '.repeat(hd.level - min) + `- [${views.plainHeading(hd.name).replace(/([[\]])/g, '\\$1')}](#${hd.slug})`);
  return { text: ['<!-- toc -->', ...body, '<!-- tocstop -->'].join(eol), count: list.length };
}
function updateMdToc(tab, silent) {
  tab = tab || activeTab();
  if (!isText(tab) || tab.model.getLanguageId() !== 'markdown') { if (!silent) toast('目录生成适用于 Markdown 文件；PDF 请在“书签”面板点“智能目录”', 'warn'); return; }
  const model = tab.model, text = model.getValue(), eol = model.getEOL();
  const toc = buildMdToc(text, eol);
  if (!toc) { if (!silent) toast('文档里还没有标题（# 标题）', 'warn'); return; }
  const lines = text.split(/\r?\n/);
  const a = lines.findIndex(l => TOC_START.test(l));
  const b = a >= 0 ? lines.findIndex((l, i) => i > a && TOC_END.test(l)) : -1;
  let range;
  if (a >= 0 && b > a) {
    const cur = lines.slice(a, b + 1).join(eol);
    if (cur === toc.text) { if (!silent) toast('目录已是最新', 'ok'); return; }
    range = new monaco.Range(a + 1, 1, b + 1, lines[b].length + 1);
  } else {
    if (silent) return;
    const e = ed(), pos = e.getPosition() || { lineNumber: 1 };
    const ln = pos.lineNumber, cur = model.getLineContent(ln);
    range = cur.trim() ? new monaco.Range(ln, cur.length + 1, ln, cur.length + 1) : new monaco.Range(ln, 1, ln, 1);
    toc.text = cur.trim() ? eol + eol + toc.text : toc.text + eol;
  }
  model.pushEditOperations([], [{ range, text: toc.text }], () => null);
  if (!silent) toast(`已${a >= 0 ? '更新' : '插入'}目录（${toc.count} 项，保存时会自动更新）`, 'ok');
}

// ---------------------------------------------------------------- theme picker (hover to preview, click to choose)
function themeCard(t, onPick, onHover) {
  const s = t.syn, line = (w, c) => h('i', { style: { width: w + '%', background: '#' + c } });
  const card = h('button', { class: 'theme-card', title: t.name, 'data-id': t.id, onclick: () => onPick(t), onmouseenter: () => onHover(t), onfocus: () => onHover(t) },
    h('div', { class: 'tc-mock', style: { background: t.bg } },
      h('div', { class: 'tc-bar', style: { background: t.bar } }, h('b', { style: { background: t.accent } })),
      h('div', { class: 'tc-body' },
        h('div', { class: 'tc-side', style: { background: t.side } }, h('i', { style: { background: t.accent } }), h('i', { style: { background: t.fg, opacity: .35 } }), h('i', { style: { background: t.fg, opacity: .35 } })),
        h('div', { class: 'tc-code' },
          h('div', {}, line(18, s.k), line(30, s.v), line(22, s.s)),
          h('div', {}, line(12, s.k), line(26, s.t), line(14, s.n)),
          h('div', {}, line(55, s.c)),
          h('div', {}, line(20, s.a), line(34, s.v))))),
    h('div', { class: 'tc-name' }, t.name));
  return card;
}
function themePicker() {
  const before = { theme: settings.theme, themeDark: settings.themeDark, themeLight: settings.themeLight };
  let chosen = false;
  const preview = (id) => { paintTheme(id); monaco.editor.setTheme(monacoTheme(id)); };
  const restore = () => { paintTheme(); monaco.editor.setTheme(monacoTheme()); };
  return modal((box, close) => {
    box.classList.add('theme-picker');
    const mark = () => box.querySelectorAll('.theme-card').forEach(c => c.classList.toggle('on', settings.theme !== 'system' && c.dataset.id === settings.theme));
    const pick = (t) => { settings.theme = t.id; if (t.dark) settings.themeDark = t.id; else settings.themeLight = t.id; sys.checked = false; saveSettings(); applySettings(); chosen = true; mark(); };
    const grid = h('div', { class: 'theme-grid' });
    for (const g of ['深色', '浅色', '高对比度']) {
      grid.append(h('div', { class: 'theme-group' }, g));
      for (const t of THEMES.filter(x => x.group === g)) grid.append(themeCard(t, pick, (x) => preview(x.id)));
    }
    grid.addEventListener('mouseleave', restore);
    const opt = (list, val) => list.map(t => h('option', { value: t.id, selected: t.id === val }, t.name));
    const selD = h('select', { onchange: () => { settings.themeDark = selD.value; saveSettings(); applySettings(); } }, ...opt(THEMES.filter(t => t.dark), settings.themeDark));
    const selL = h('select', { onchange: () => { settings.themeLight = selL.value; saveSettings(); applySettings(); } }, ...opt(THEMES.filter(t => !t.dark), settings.themeLight));
    const sys = h('input', { type: 'checkbox', checked: settings.theme === 'system', onchange: () => { settings.theme = sys.checked ? 'system' : effectiveTheme(); saveSettings(); applySettings(); mark(); } });
    box.append(
      h('div', { class: 'modal-title' }, '选择主题'),
      h('div', { class: 'modal-body' },
        h('div', { class: 'theme-sys' }, h('label', {}, sys, ' 跟随系统：深色时用 '), selD, h('span', {}, ' ，浅色时用 '), selL),
        h('div', { class: 'muted theme-tip' }, '鼠标移到主题上即可预览，点击选用。主题只是几组颜色，不占内存，也不增加软件大小。'),
        grid),
      h('div', { class: 'modal-actions' },
        h('button', { class: 'btn', onclick: () => { Object.assign(settings, before); saveSettings(); applySettings(); close(false); } }, '还原'),
        h('span', { class: 'spacer' }),
        h('button', { class: 'btn primary', onclick: () => close(true) }, '完成')));
    mark();
  }).then((r) => { if (r === undefined && !chosen) restore(); return r; });
}

const APP_COMMANDS = [
  ['新建文件', 'new', 'Ctrl+N'], ['打开文件', 'open', 'Ctrl+O'], ['打开文件夹', 'openFolder', 'Ctrl+Alt+O'], ['保存', 'save', 'Ctrl+S'],
  ['另存为', 'saveAs', 'Ctrl+Shift+S'], ['全部保存', 'saveAll'], ['关闭标签页', 'closeTab', 'Ctrl+W'], ['重新打开关闭的标签页', 'reopenClosed', 'Ctrl+Shift+T'],
  ['打印', 'print', 'Ctrl+Alt+P'], ['导出为 PDF', 'exportPdf'], ['导出为 HTML', 'exportHtml'], ['在文件中查找', 'findInFiles', 'Ctrl+Shift+F'],
  ['转到符号', 'gotoSymbol', 'Ctrl+Shift+O'], ['大纲', 'sidePanel:outline'], ['资源管理器', 'sidePanel:files'],
  ['书架（电子书 / 小说）', 'openShelf'], ['阅读模式（TXT / Markdown）', 'readMode', 'Ctrl+Alt+R'], ['向右拆分（左右两个文件）', 'splitRight', 'Ctrl+\\'], ['向下拆分（上下两个文件）', 'splitDown'], ['把当前文件移到另一侧', 'moveToOtherGroup'], ['切换到另一侧', 'focusOtherGroup', 'Ctrl+Alt+←/→'], ['切换左右 / 上下排列', 'flipSplit'], ['合并为一组', 'closeSplit'], ['与已保存版本比较', 'diffSaved'], ['比较两个文件', 'diffPick'],
  ['语法检查', 'lintNow', 'F8'], ['从模块声明生成例化模板', 'instantiate', 'Ctrl+Alt+I'], ['检测外部工具', 'toolsInfo'],
  ['设置', 'settings', 'Ctrl+,'], ['切换侧边栏', 'toggleSidebar', 'Ctrl+B'], ['切换自动换行', 'toggleWrap', 'Alt+Z'],
  ['切换空白字符显示', 'toggleWhitespace'], ['切换小地图', 'toggleMinimap'], ['选择语言模式', 'pickLanguage'], ['选择编码', 'pickEncoding'],
  ['换行符改为 CRLF', 'eol:CRLF'], ['换行符改为 LF', 'eol:LF'], ['选择主题（预览）', 'themePicker'], ['LaTeX：编译', 'latexCompile'], ['LaTeX：定位到 PDF', 'latexSync'], ['LaTeX：问题和日志', 'latexLog'], ['LaTeX：新建文档…', 'latexNew'], ['LaTeX：字数统计', 'latexWordCount'], ['LaTeX：清理辅助文件', 'latexClean'], ['跟随系统主题', 'theme:system'], ...THEMES.map(t => [`主题：${t.name}`, 'theme:' + t.id]),
  ['预览：编辑', 'md:edit'], ['预览：分屏', 'md:split'], ['预览：仅预览', 'md:preview'], ['Markdown 粘贴剪贴板图片', 'pasteImage'], ['Markdown：插入 / 更新目录', 'mdToc'], ['格式化文档', 'format', 'Shift+Alt+F'],
  ['去除行尾空格', 'trimTrailing'], ['删除空行', 'removeEmptyLines'], ['删除重复行', 'dedupLines'], ['升序排列行', 'sortAsc'], ['缩进转换为空格', 'indentToSpaces'],
  ['缩进转换为 Tab', 'indentToTabs'], ['转为大写', 'upper'], ['转为小写', 'lower'], ['重新从磁盘加载', 'reload'], ['在资源管理器中显示', 'reveal'],
  ['快捷键一览', 'shortcuts'], ['关于', 'about'],
];

const commands = {
  new: () => newUntitled(),
  open: async () => { const files = await api.openDialog({ title: '打开文件', filters: FILE_FILTERS }); for (const f of files) await openPath(f); },
  openFolder: () => openFolder(),
  openPath: (p, o) => openPath(p, o),
  clearRecent: () => { recent = []; localStorage.setItem('moyue.recent', '[]'); syncMenu(); renderWelcome(); },
  reopenClosed,
  save: () => saveTab(activeTab()),
  saveAs: () => saveTab(activeTab(), true),
  saveAll: async () => { for (const t of realTabs()) if (t.dirty) await saveTab(t); },
  print: printActive,
  exportPdf, exportHtml,
  diffSaved: () => diffWithSaved(), diffPick,
  reveal: () => { const t = activeTab(); if (t && t.path) api.reveal(t.path); },
  openExternal: () => { const t = activeTab(); if (t && t.path) api.openPath(t.path); },
  reload: () => reloadFromDisk(activeTab()),
  closeTab: () => closeTab(activeTab()),
  closeAll: () => closeMany(state.tabs.filter(t => !t.pinned)),
  undo: () => { const t = activeTab(); if (t && t.view && t.view.undo) t.view.undo(); else if (t && t.view && t.view.undoEdit) t.view.undoEdit(); else runEditorAction('undo'); },
  redo: () => { const t = activeTab(); if (t && t.view && t.view.redo) t.view.redo(); else runEditorAction('redo'); },
  selectAll: () => runEditorAction('editor.action.selectAll'),
  find: () => { const t = activeTab(); if (t && t.view && t.view.find) t.view.find(); else runEditorAction('actions.find'); },
  replace: () => runEditorAction('editor.action.startFindReplaceAction'),
  findInFiles: () => { const e = ed(); const sel = isText(activeTab()) && e.getModel() ? e.getModel().getValueInRange(e.getSelection()) : ''; side.focusSearch(sel && !sel.includes('\n') ? sel : ''); },
  gotoLine: () => { const t = activeTab(); if (t && t.view && t.view.gotoPage) t.view.gotoPage(); else if (t && t.view && t.view.gotoLine) t.view.gotoLine(); else runEditorAction('editor.action.gotoLine'); },
  gotoSymbol: () => runEditorAction('editor.action.quickOutline'),
  quickOpen: async () => {
    const items = [...state.tabs.filter(t => t.path).map(t => ({ label: t.title, detail: t.path, value: t.path })),
      ...recent.filter(r => !findTabByPath(r)).map(r => ({ label: basename(r), detail: r, value: r }))];
    if (state.folder) {
      const files = await api.listFiles(state.folder, 20000, !!settings.hideIgnored).catch(() => []);
      const seen = new Set(items.map(i => i.value.toLowerCase()));
      for (const f of files) if (!seen.has(f.toLowerCase())) items.push({ label: basename(f), detail: f.slice(state.folder.length + 1), value: f });
    }
    const v = await pick(items, { placeholder: '按文件名搜索（已打开、最近打开、当前文件夹）…' });
    if (v) openPath(v);
  },
  commandPalette: () => runEditorAction('editor.action.quickCommand'),
  toggleComment: () => runEditorAction('editor.action.commentLine'),
  blockComment: () => runEditorAction('editor.action.blockComment'),
  format: () => runEditorAction('editor.action.formatDocument'),
  copyLineDown: () => runEditorAction('editor.action.copyLinesDownAction'),
  moveLineUp: () => runEditorAction('editor.action.moveLinesUpAction'),
  moveLineDown: () => runEditorAction('editor.action.moveLinesDownAction'),
  deleteLine: () => runEditorAction('editor.action.deleteLines'),
  joinLines: () => runEditorAction('editor.action.joinLines'),
  sortAsc: () => runEditorAction('editor.action.sortLinesAscending'),
  sortDesc: () => runEditorAction('editor.action.sortLinesDescending'),
  dedupLines: () => runEditorAction('editor.action.removeDuplicateLines'),
  removeEmptyLines,
  trimTrailing: () => runEditorAction('editor.action.trimTrailingWhitespace'),
  upper: () => runEditorAction('editor.action.transformToUppercase'),
  lower: () => runEditorAction('editor.action.transformToLowercase'),
  title: () => runEditorAction('editor.action.transformToTitlecase'),
  indentToSpaces: () => runEditorAction('editor.action.indentationToSpaces'),
  indentToTabs: () => runEditorAction('editor.action.indentationToTabs'),
  detectIndent: () => { const m = ed().getModel(); if (m) { m.detectIndentation(settings.insertSpaces, settings.tabSize); updateStatus(); } },
  tabSize: (n) => { const m = ed().getModel(); if (m) { m.updateOptions({ tabSize: n }); updateStatus(); } },
  columnHint: () => toast('列选择：按住 Shift+Alt 拖动鼠标，或 Ctrl+Shift+Alt+方向键；多光标：Alt+点击', 'info', 5000),
  insertDate,
  sidePanel: (p) => side.showPanel(p),
  openShelf: () => openShelf(), readMode: () => readMode(),
  splitRight: () => splitTo(null, 'row'), splitDown: () => splitTo(null, 'col'), closeSplit: () => mergeGroups(), moveToOtherGroup: () => { const t = activeTab(); if (t) moveToGroup(t, groupOf(t) ? 0 : 1); }, focusOtherGroup: () => focusOtherGroup(), flipSplit: () => setSplitDir(settings.splitDir === 'col' ? 'row' : 'col'),
  lintNow: () => runLint(activeTab(), false),
  toggleLint: () => { settings.lintOnSave = !settings.lintOnSave; saveSettings(); syncMenu(); toast(settings.lintOnSave ? '保存时自动检查：开' : '保存时自动检查：关'); },
  toolsInfo, instantiate: instantiateModule,
  pasteImage: () => pasteImageFromClipboard(),
  mdToc: () => { const t = activeTab(); if (t && t.kind === 'pdf' && t.view && t.view.smartOutline) return t.view.smartOutline({ interactive: true }); updateMdToc(); },
  toggleSidebar: () => toggleSidebar(),
  toggleWrap: () => toggleSetting('wordWrap'),
  toggleWhitespace: () => toggleSetting('whitespace', 'all', 'selection'),
  toggleMinimap: () => toggleSetting('minimap'),
  toggleSticky: () => toggleSetting('stickyScroll'),
  zoomIn: () => zoom(1), zoomOut: () => zoom(-1), zoomReset: () => zoom(0),
  uiZoomIn: () => uiZoom(1), uiZoomOut: () => uiZoom(-1), uiZoomReset: () => uiZoom(0),
  theme: (t) => { settings.theme = t; saveSettings(); applySettings(); },
  themePicker: () => themePicker(),
  latexCompile: () => tex && tex.compile(),
  latexSync: () => tex && tex.syncToPdf(),
  latexLog: () => tex && tex.toggleDrawer(),
  latexNew: () => tex && tex.newDocument(),
  latexWordCount: () => tex && tex.wordCount(),
  latexClean: () => tex && tex.cleanAux(),
  latexStop: () => tex && tex.stop(),
  mdCycle: () => { const t = activeTab(); if (!hasPreview(t)) return; const order = ['edit', 'split', 'preview']; const cur = ['csv', 'tsv'].includes(t.model.getLanguageId()) ? (t.csvMode || 'edit') : (t.mdMode || 'split'); setMdMode(order[(order.indexOf(cur) + 1) % 3]); },
  settings: openSettings,
  reopenEnc: (e) => reopenWithEncoding(activeTab(), e),
  setEnc: (e) => setEncoding(activeTab(), e),
  pickEncoding,
  eol: (e) => setEol(e),
  pickLanguage, setLanguage,
  appPalette: async () => {
    const v = await pick(APP_COMMANDS.map(([label, id, key]) => ({ label, detail: key || '', value: id })), { placeholder: '输入命令…' });
    if (!v) return;
    const [id, arg] = v.split(':');
    if (id === 'md') setMdMode(arg); else commands[id] && commands[id](arg);
  },
  shortcuts: () => infoBox('快捷键一览', SHORTCUTS_HTML),
  checkUpdate: () => checkForUpdates({ manual: true, confirmQuit: confirmQuitForUpdate }),
  updateFromFile: () => updateFromFile(confirmQuitForUpdate),
  updateSettings: () => updateSettings(),
  about: async () => {
    const i = await api.info();
    infoBox('关于“阅”', `<p><b>阅 (Yue)</b> v${i.version}（帮助 → 检查更新）</p>
      <p>文本 / 代码编辑基于 Monaco（VS Code 编辑器内核），PDF 阅读与编辑基于 PDF.js、pdf-lib、HarfBuzz 与 Tesseract。</p>
      <p>支持 UTF-8 / GBK / GB18030 / Big5 / UTF-16 等编码自动识别与转换，支持 Verilog、SystemVerilog、VHDL、Tcl/XDC、Python、C/C++、Markdown 等语法高亮、大纲与片段。</p>
      <p class="muted">Electron ${i.electron} · ${i.platform}</p>`);
  },
};
const FILE_FILTERS = [
  { name: '所有文件', extensions: ['*'] },
  { name: 'PDF', extensions: ['pdf'] },
  { name: '电子书 / 小说', extensions: ['epub', 'mobi', 'azw', 'azw3', 'fb2', 'cbz', 'txt'] },
  { name: '文本 / Markdown', extensions: ['txt', 'md', 'markdown', 'log', 'csv', 'tsv', 'json', 'ini', 'cfg', 'yaml', 'yml', 'xml'] },
  { name: '代码', extensions: ['py', 'c', 'h', 'cpp', 'hpp', 'cc', 'v', 'vh', 'sv', 'svh', 'vhd', 'vhdl', 'tcl', 'xdc', 'sdc', 'qsf', 'coe', 'mem', 'js', 'ts', 'm', 'sh', 'bat', 'ps1', 'java', 'rs', 'go', 'ld'] },
  { name: 'Office 文档', extensions: ['docx', 'xlsx', 'xls', 'ods', 'csv'] },
  { name: '图片 / 音视频', extensions: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg', 'mp4', 'webm', 'mp3', 'wav', 'flac'] },
];
const SHORTCUTS_HTML = `<table class="kbd-table">
<tr><th colspan="2">文件</th></tr>
<tr><td>Ctrl+N / Ctrl+O / Ctrl+Alt+O</td><td>新建 / 打开文件 / 打开文件夹</td></tr>
<tr><td>Ctrl+S / Ctrl+Shift+S / Ctrl+Alt+S</td><td>保存 / 另存为 / 全部保存</td></tr>
<tr><td>Ctrl+W / Ctrl+Shift+T / Ctrl+Tab</td><td>关闭标签 / 重新打开关闭的标签 / 切换标签</td></tr>
<tr><td>Ctrl+P / Ctrl+Shift+P / F1</td><td>快速打开 / 应用命令 / 编辑器命令面板</td></tr>
<tr><td>Ctrl+Alt+P</td><td>打印</td></tr>
<tr><th colspan="2">编辑</th></tr>
<tr><td>Ctrl+F / Ctrl+H / Ctrl+Shift+F</td><td>查找 / 替换 / 在文件中查找替换</td></tr>
<tr><td>Ctrl+G / Ctrl+Shift+O</td><td>转到行（PDF 为转到页）/ 转到符号</td></tr>
<tr><td>Ctrl+/ / Shift+Alt+A / Shift+Alt+F</td><td>行注释 / 块注释 / 格式化</td></tr>
<tr><td>Alt+↑↓ / Shift+Alt+↓ / Ctrl+Shift+K</td><td>移动行 / 复制行 / 删除行</td></tr>
<tr><td>Alt+点击 / Ctrl+Alt+↑↓ / Shift+Alt+拖动</td><td>多光标 / 列（块）选择</td></tr>
<tr><td>Ctrl+D / Ctrl+Shift+L</td><td>选择下一个相同项 / 选择全部相同项</td></tr>
<tr><td>Ctrl+Space</td><td>补全与代码片段（输入 fsm、always_pos、tb、entity…）</td></tr>
<tr><td>Ctrl+Alt+I</td><td>从模块声明生成例化模板（Verilog）</td></tr>
<tr><td>F8 / F5</td><td>语法检查 / 插入日期时间</td></tr>
<tr><th colspan="2">视图</th></tr>
<tr><td>Ctrl+B / Ctrl+\\ / Alt+Z</td><td>侧边栏 / 向右拆分 / 自动换行</td></tr>
<tr><td>Ctrl+= / Ctrl+- / Ctrl+0 / Ctrl+滚轮</td><td>放大 / 缩小 / 重置</td></tr>
<tr><td>Ctrl+Shift+V</td><td>Markdown / CSV 编辑 · 分屏 · 预览切换</td></tr>
<tr><th colspan="2">PDF</th></tr>
<tr><td>V / H / D / T / N / W / I / R / S</td><td>选择 / 高亮 / 画笔 / 文字 / 批注 / 遮盖 / 图片 / 替换文字 / 签名</td></tr>
<tr><td>空格+拖动 / ←→ / Home End</td><td>抓手平移 / 翻页 / 首页末页</td></tr>
<tr><td>Ctrl+Z / Ctrl+Y / Del</td><td>撤销 / 重做 / 删除选中对象</td></tr>
</table>`;

// ---------------------------------------------------------------- welcome page
function renderWelcome() {
  const list = $('#welcomeRecent');
  if (!list) return;
  list.innerHTML = '';
  if (!recent.length) list.append(h('div', { class: 'muted' }, '还没有最近打开的文件'));
  for (const r of recent.slice(0, 12)) {
    list.append(h('div', { class: 'recent-item', title: r, onclick: () => openPath(r) }, iconFor(r),
      h('span', { class: 'recent-name' }, basename(r)), h('span', { class: 'recent-dir' }, dirname(r))));
  }
}

// ---------------------------------------------------------------- session (file list only; contents go to backups)
// before an update restarts the app: text tabs keep their unsaved text (crash-recovery backups are written now);
// other unsaved documents (PDF edits, spreadsheets…) must be saved or discarded first
let closeForUpdate = false;
async function confirmQuitForUpdate() {
  saveSession();
  if (state.tabs.some(t => t.view && t.view.busy)) { toast('PDF 正在处理，请稍候再更新', 'warn'); return false; }
  for (const t of state.tabs) {
    if (!t.dirty || !isText(t)) continue;
    await api.backupWrite(backupId(t), { path: t.path, title: t.title, text: t.model.getValue(), encoding: t.encoding, bom: t.bom, eol: t.model.getEOL() === '\r\n' ? 'CRLF' : 'LF', lang: t.model.getLanguageId(), mtime: t.mtime, order: state.tabs.indexOf(t), time: Date.now() });
  }
  const other = realTabs().filter(t => t.dirty && !isText(t));
  if (other.length) {
    const r = await api.messageBox({ type: 'warning', title: '阅', message: `更新前需要处理 ${other.length} 个未保存的文档`, detail: other.map(t => t.path || t.title).join('\n') + '\n\n（未保存的文本文件会在更新后自动恢复）', buttons: ['全部保存', '不保存', '取消'], defaultId: 0, cancelId: 2 });
    if (r === 2) return false;
    if (r === 0) { for (const t of other) if (!(await saveTab(t))) return false; }
  }
  await new Promise(r => setTimeout(r, 400)); // let the session file be written
  closeForUpdate = true;
  return true;
}

function saveSession() {
  const s = {
    files: state.tabs.filter(t => t.path && t.kind !== 'diff' && !t.twinOf).map(t => ({ path: t.path, pinned: !!t.pinned, kind: t.kind === 'hex' ? 'hex' : undefined, group: groupOf(t) || undefined })),
    active2: activeIn(1) && !activeIn(1).twinOf ? activeIn(1).path : undefined,
    active: activeTab() && activeTab().path,
    folder: state.folder,
  };
  try { localStorage.setItem('moyue.session', JSON.stringify(s)); } catch { /* ignore */ }
  // also to a file: localStorage is flushed lazily and is lost if the app is killed
  clearTimeout(saveSession.timer);
  saveSession.timer = setTimeout(() => api.backupWrite('session', { session: true, ...s }).catch(() => {}), 300);
}
async function restoreSession() {
  let s = null;
  try { s = (await api.backupList()).find(b => b.id === 'session') || null; } catch { /* ignore */ }
  if (!s) { try { s = JSON.parse(localStorage.getItem('moyue.session') || 'null'); } catch { s = null; } }
  if (!s) return;
  if (s.folder) { const st = await api.stat(s.folder); if (st && st.isDir) await openFolder(s.folder, { restore: true }); }
  // tabs are restored as placeholders and really opened when first shown (fast startup)
  for (const f of s.files || []) {
    const p = typeof f === 'string' ? f : f.path;
    if (findTabByPath(p)) continue;
    const st = await api.stat(p); if (!st || st.isDir) continue;
    const tab = { kind: 'lazy', path: p, title: basename(p), pinned: !!f.pinned, asHex: f.kind === 'hex', dirty: false, id: state.nextId++, group: f.group === 1 ? 1 : 0 };
    state.tabs.push(tab);
  }
  sortPinned();
  // a right / bottom side without its left / top partner is folded back
  if (!groupTabs(0).length) for (const t of state.tabs) t.group = 0;
  renderTabs();
  const t2 = s.active2 && findTabByPath(s.active2);
  if (t2 && groupOf(t2) === 1) await activate(t2);
  const target = (s.active && findTabByPath(s.active)) || groupTabs(0)[groupTabs(0).length - 1];
  if (target) await activate(target);
}

// ---------------------------------------------------------------- init
async function init() {
  // the shell is interactive before Monaco finishes loading
  bindUi();
  if (!/Mac/.test(navigator.platform)) initMenubar(api, $('#menubar'));
  paintTheme();
  systemDark = await api.systemDark().catch(() => true);
  paintTheme();
  syncSidebarUi();
  $('#sidebar').style.width = settings.sidebarWidth + 'px';
  renderWelcome();
  document.body.classList.add('ready');
  side.initSidebar({ state, settings, saveSettings, openPath, openFolder, activeTab, findTabByPath, iconFor, toggleSidebar, revealInFile, replaceInModel, saveTab, editor: () => ed(),
    diffWith: (p) => diffWith(p), onRenamed, onDeleted });
  side.showPanel(settings.sidePanel || 'files', { quiet: true });

  monaco = await loadMonaco();
  window.monaco = monaco;
  registerLanguages(monaco);
  registerLanguageFeatures(monaco);
  registerExternalFormatters();
  editor = monaco.editor.create($('#editorHost'), { model: null, theme: monacoTheme(), ...editorOptions() });
  tex = initLatex({
    api, monaco, settings, saveSettings, activeTab, isText, ed, openPath, saveTab, viewCtx, newUntitled, $, contextMenu,
    tabs: () => state.tabs, confirm: (t, m, b) => confirmBox(t, m, b), setMode: (m) => setMdMode(m), layout: () => { editor.layout(); editor2 && editor2.layout(); },
  });
  lastFocused = editor;
  editor.onDidFocusEditorText(() => { lastFocused = editor; setFocusGroup(0); updateStatus(); updateBreadcrumbs(); });
  editor.onDidChangeCursorSelection(() => { if (lastFocused === editor) { updateStatus(); updateBreadcrumbsSoon(); side.refreshOutlineSoon(); } });
  $('#editorHost').addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); e.stopPropagation(); zoom(e.deltaY < 0 ? 1 : -1); } }, { capture: true, passive: false });
  editor.onDidScrollChange(() => {
    const t = activeIn(0); if (!hasPreview(t) || t.mdMode !== 'split' || t.model.getLanguageId() !== 'markdown') return;
    if (syncing < 0 && Date.now() + syncing < 150) return;
    const d = $('#previewFrame').contentDocument; if (!d) return;
    const top = editor.getScrollTop(), lh = editor.getOption(monaco.editor.EditorOption.lineHeight);
    const line = editor.getVisibleRanges()[0] ? editor.getVisibleRanges()[0].startLineNumber : 1;
    const frac = Math.max(0, (top - editor.getTopForLineNumber(line)) / lh);
    syncing = Date.now();
    views.previewScrollToLine(d, line + frac);
  });
  monaco.editor.onDidChangeMarkers(() => updateStatus());
  const K = monaco.KeyMod, C = monaco.KeyCode;
  registerEditorKeys = (e) => {
    e.addCommand(C.F5, insertDate);
    e.addCommand(C.F8, () => runLint(activeTab(), false));
    e.addCommand(K.CtrlCmd | K.Shift | C.KeyV, () => commands.mdCycle());
    e.addCommand(K.CtrlCmd | C.KeyY, () => ed().trigger('kb', 'redo', null));
    e.addCommand(K.CtrlCmd | C.Equal, () => zoom(1));
    e.addCommand(K.CtrlCmd | C.Minus, () => zoom(-1));
    e.addCommand(K.CtrlCmd | C.Digit0, () => zoom(0));
    e.addCommand(K.CtrlCmd | C.KeyP, () => commands.quickOpen());
    e.addCommand(K.CtrlCmd | K.Shift | C.KeyP, () => commands.appPalette());
    e.addCommand(K.CtrlCmd | K.Shift | C.KeyF, () => commands.findInFiles());
    e.addCommand(K.CtrlCmd | C.Backslash, () => splitTo(null, 'row'));
    e.addCommand(K.CtrlCmd | K.Alt | C.KeyI, () => instantiateModule());
  };
  registerEditorKeys(editor);
  $('#editorWrap').addEventListener('paste', (e) => {
    const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/'));
    if (f && isText(activeTab()) && activeTab().model.getLanguageId() === 'markdown') { e.preventDefault(); e.stopPropagation(); pasteImageFromClipboard(f); }
  }, true);

  applySettings();
  renderTabs();
  updateStatus();

  api.onMenu((id, arg) => { const fn = commands[id]; if (fn) fn(arg); });
  setTimeout(() => checkForUpdates({ manual: false, confirmQuit: confirmQuitForUpdate }).catch(() => {}), 8000);
  // keep looking while the app stays open (each background check is throttled to once per 20 minutes)
  setInterval(() => checkForUpdates({ manual: false, confirmQuit: confirmQuitForUpdate }).catch(() => {}), 2 * 3600 * 1000);
  api.onOpenFiles(async (files) => { for (const f of files) await openPath(f); });
  api.onSystemTheme((dark) => { systemDark = dark; if (settings.theme === 'system') applySettings(); });
  // full screen: Esc leaves it, and a button appears when the pointer touches the top edge
  let fullScreen = false;
  const fsBtn = h('button', { class: 'fs-exit', title: '退出全屏 (F11 / Esc)', onclick: () => api.setFullScreen(false) }, '⤡ 退出全屏');
  document.body.append(fsBtn);
  api.onFullScreen((on) => { fullScreen = on; document.body.classList.toggle('is-fullscreen', on); fsBtn.classList.remove('show'); if (on) toast('已进入全屏：按 F11 或 Esc 退出，或把鼠标移到屏幕最上沿点“退出全屏”', 'ok', 5000); });
  document.addEventListener('mousemove', (e) => { if (fullScreen) fsBtn.classList.toggle('show', e.clientY < 8 || (fsBtn.classList.contains('show') && e.clientY < 60)); });
  window.addEventListener('keydown', (e) => {
    if (!fullScreen || e.key !== 'Escape' || e.defaultPrevented || document.fullscreenElement || document.querySelector('.modal-back, .ctx-menu')) return;
    api.setFullScreen(false);
  });
  api.onBeforeClose(async () => {
    saveSession();
    const dirty = realTabs().filter(t => t.dirty);
    if (state.tabs.some(t => t.view && t.view.busy)) { toast('PDF 正在处理，请稍候再关闭', 'warn'); return; }
    if (!dirty.length) return api.closeConfirmed();
    if (closeForUpdate) return api.closeConfirmed();
    const r = await api.messageBox({ type: 'warning', title: '阅', message: `有 ${dirty.length} 个文件尚未保存`, detail: dirty.map(t => t.path || t.title).join('\n'), buttons: ['全部保存', '不保存', '取消'], defaultId: 0, cancelId: 2 });
    if (r === 2) return;
    if (r === 0) { for (const t of dirty) if (!(await saveTab(t))) return; }
    else for (const t of dirty) await api.backupDelete(backupId(t));
    api.closeConfirmed();
  });
  api.onFileChanged(async (p, mtime) => {
    const tab = findTabByPath(p);
    if (!tab || tab.kind === 'lazy') return;
    if (mtime == null) { toast(`文件已在磁盘上被删除或移动：${tab.title}`, 'warn', 5000); return; }
    if (tab.mtime && Math.abs(mtime - tab.mtime) < 2) return;
    if (!tab.dirty) { await reloadFromDisk(tab, true); toast(`已从磁盘重新加载：${tab.title}`); }
    else {
      const r = await confirmBox('文件已被外部修改', `“${tab.title}” 在磁盘上被其他程序修改，而你也有未保存的修改。`, ['重新加载（丢弃我的修改）', '比较差异', '保留我的版本']);
      if (r === 0) await reloadFromDisk(tab);
      else if (r === 1) { tab.mtime = mtime; diffWithSaved(tab); }
      else tab.mtime = mtime;
    }
  });

  if (settings.restoreSession) await restoreSession();
  else if (settings.lastFolder) { const st = await api.stat(settings.lastFolder); if (st && st.isDir) openFolder(settings.lastFolder, { restore: true }); }
  await restoreBackups();
  for (const f of await api.initialFiles()) await openPath(f);
}

function onRenamed(from, to) {
  for (const t of state.tabs) {
    if (!t.path) continue;
    if (samePath(t.path, from) || t.path.toLowerCase().startsWith(from.toLowerCase() + (from.includes('\\') ? '\\' : '/'))) {
      api.unwatch(t.path);
      t.path = to + t.path.slice(from.length); t.title = basename(t.path);
      api.watch(t.path);
    }
  }
  renderTabs(); saveSession();
}
function onDeleted(p) {
  for (const t of state.tabs) if (t.path && (samePath(t.path, p) || t.path.toLowerCase().startsWith(p.toLowerCase()))) { t.dirty = true; t.deletedOnDisk = true; }
  renderTabs();
}

function bindUi() {
  $$('[data-cmd]').forEach(b => b.addEventListener('click', () => { const [id, arg] = b.dataset.cmd.split(':'); commands[id] && commands[id](arg); }));
  $$('#previewBar button').forEach(b => b.addEventListener('click', () => setMdMode(b.dataset.mode)));
  $('#tabs').addEventListener('dblclick', (e) => { if (e.target.id === 'tabs') newUntitled(); });
  $('#tabs').addEventListener('wheel', (e) => { $('#tabs').scrollLeft += e.deltaY; }, { passive: true });
  $('#tabOverflow').addEventListener('click', tabOverflowMenu);
  new ResizeObserver(() => { const b = $('#tabs'); $('#tabOverflow').style.display = b.scrollWidth > b.clientWidth + 4 ? '' : 'none'; }).observe($('#tabs'));
  // ---- two sides: focus follows the pointer, splitter, flip / close, drag a tab to split
  for (const g of [0, 1]) $('#group' + g).addEventListener('mousedown', () => { if (state.focusGroup !== g && activeIn(g)) setFocusGroup(g); }, true);
  $('#groupFlip').addEventListener('click', () => setSplitDir(settings.splitDir === 'col' ? 'row' : 'col'));
  // a side changed size (split, splitter, flip, window): PDFs etc. re-fit (keep "auto / page width" zoom modes)
  for (const g of [0, 1]) {
    let timer = null;
    new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const t = activeIn(g), v = t && t.view;
        if (!v) return;
        if (v.onResize) { try { v.onResize(); } catch { /* ignore */ } return; }
        if (v.viewer && v.pdfDoc) { const sv = v.viewer.currentScaleValue; if (/^(auto|page-width|page-fit|page-actual)$/.test(sv)) v.viewer.currentScaleValue = sv; v.viewer.update(); }
      }, 120);
    }).observe(g ? $('#contentArea2') : $('#contentArea'));
  }
  $('#groupClose').addEventListener('click', () => mergeGroups());
  $('#groupSplitter').addEventListener('dblclick', () => { settings.splitRatio = 0.5; saveSettings(); layoutGroups(); });
  $('#groupSplitter').addEventListener('mousedown', (e) => {
    e.preventDefault();
    const box = $('#groups').getBoundingClientRect(), col = settings.splitDir === 'col';
    document.body.classList.add(col ? 'row-resizing' : 'col-resizing');
    const move = (ev) => { settings.splitRatio = col ? (ev.clientY - box.top) / box.height : (ev.clientX - box.left) / box.width; layoutGroups(); };
    const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); document.body.classList.remove('col-resizing', 'row-resizing'); saveSettings(); };
    document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
  });
  const isTabDrag = (e) => [...(e.dataTransfer?.types || [])].includes('moyue/tab');
  const dragged = (e) => state.tabs.find(x => x.id === Number(e.dataTransfer.getData('moyue/tab')));
  // tab bars accept tabs from the other side (dropped after the last tab)
  for (const [g, sel] of [[0, '#tabs'], [1, '#tabs2']]) {
    $(sel).addEventListener('dragover', (e) => { if (isTabDrag(e)) e.preventDefault(); });
    $(sel).addEventListener('drop', (e) => { if (!isTabDrag(e)) return; e.preventDefault(); const t = dragged(e); if (t && groupOf(t) !== g) moveToGroup(t, g); });
  }
  $('#tabs2').addEventListener('wheel', (e) => { $('#tabs2').scrollLeft += e.deltaY; }, { passive: true });
  $('#tabs2').addEventListener('dblclick', (e) => { if (e.target.id === 'tabs2') { setFocusGroup(1); newUntitled(); } });
  // dragging a tab over the editor area offers "split left / right" and "split top / bottom"
  const drop = $('#splitDrop');
  let dropTimer = null;
  $('#contentArea').addEventListener('dragover', (e) => {
    if (!isTabDrag(e)) return;
    e.preventDefault();
    drop.classList.add('show');
    clearTimeout(dropTimer); dropTimer = setTimeout(() => drop.classList.remove('show', 'row', 'col'), 300);
    const z = e.target.closest && e.target.closest('.sd-zone');
    drop.classList.toggle('row', !!z && z.dataset.dir === 'row'); drop.classList.toggle('col', !!z && z.dataset.dir === 'col');
  });
  drop.addEventListener('drop', (e) => {
    if (!isTabDrag(e)) return;
    e.preventDefault(); drop.classList.remove('show', 'row', 'col');
    const z = e.target.closest && e.target.closest('.sd-zone'), t = dragged(e);
    if (z && t) splitTo(t, z.dataset.dir);
  });
  $('#contentArea2').addEventListener('dragover', (e) => { if (isTabDrag(e)) e.preventDefault(); });
  $('#contentArea2').addEventListener('drop', (e) => { if (!isTabDrag(e)) return; e.preventDefault(); const t = dragged(e); if (t) moveToGroup(t, 1); });

  const sp = $('#splitter');
  sp.title = '拖动调整宽度；拖到最窄即隐藏，从左边缘拖出即显示；双击 显示/隐藏';
  sp.addEventListener('dblclick', () => toggleSidebar());
  sp.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const x0 = $('#activity').getBoundingClientRect().right;
    const wasOpen = settings.sidebar;
    let moved = false;
    document.body.classList.add('col-resizing');
    const move = (ev) => {
      const w = ev.clientX - x0;
      if (Math.abs(ev.clientX - e.clientX) > 3) moved = true;
      if (!moved) return;
      if (w < 120) { if (settings.sidebar) toggleSidebar(false); return; }
      if (!settings.sidebar) toggleSidebar(true);
      settings.sidebarWidth = Math.max(180, Math.min(700, w)); $('#sidebar').style.width = settings.sidebarWidth + 'px';
      editor && editor.layout();
    };
    const up = () => {
      document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);
      document.body.classList.remove('col-resizing');
      if (!moved && !wasOpen) toggleSidebar(true);   // a click on the collapsed edge reopens it
      saveSettings(); editor && editor.layout();
    };
    document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
  });
  const ms = $('#mdSplitter');
  ms.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const row = $('#editorRow'); const r = row.getBoundingClientRect();
    $('#previewFrame').style.pointerEvents = 'none';
    const move = (ev) => { const f = Math.max(0.15, Math.min(0.85, (ev.clientX - r.left) / r.width)); row.style.setProperty('--split', (f * 100) + '%'); };
    const up = () => { $('#previewFrame').style.pointerEvents = ''; document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); editor.layout(); };
    document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
  });

  document.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; document.body.classList.add('dropping'); } });
  document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
  document.addEventListener('drop', async (e) => {
    document.body.classList.remove('dropping');
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    for (const f of e.dataTransfer.files) {
      const p = api.pathForFile(f); if (!p) continue;
      const st = await api.stat(p);
      if (st && st.isDir) openFolder(p); else await openPath(p);
    }
  });

  window.addEventListener('keydown', (e) => {
    const ctrl = e.ctrlKey || e.metaKey;
    // Ctrl+Alt+← / → : jump between the two sides
    if (ctrl && e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') && groupTabs(1).length) {
      e.preventDefault(); e.stopPropagation();
      const want = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : 0;
      const t = activeIn(want); if (t) activate(t);
      return;
    }
    if (ctrl && e.key === 'Tab') {
      e.preventDefault(); e.stopPropagation();
      const list = groupTabs(state.focusGroup), i = list.indexOf(activeTab());
      if (list.length) activate(list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length]);
      return;
    }
    if (ctrl && (e.key === 'PageDown' || e.key === 'PageUp')) {
      e.preventDefault();
      const list = groupTabs(state.focusGroup), i = list.indexOf(activeTab());
      if (list.length) activate(list[(i + (e.key === 'PageUp' ? -1 : 1) + list.length) % list.length]);
      return;
    }
    // interface zoom works everywhere, also while typing in the editor
    if (ctrl && e.shiftKey && !e.altKey && (e.code === 'Equal' || e.key === '+' || e.code === 'NumpadAdd')) { e.preventDefault(); e.stopPropagation(); uiZoom(1); return; }
    if (ctrl && e.shiftKey && !e.altKey && (e.code === 'Minus' || e.key === '_' || e.code === 'NumpadSubtract')) { e.preventDefault(); e.stopPropagation(); uiZoom(-1); return; }
    if (editor && (editor.hasTextFocus() || (editor2 && editor2.hasTextFocus()))) return;
    if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && !e.altKey) return;
    if (document.activeElement && document.activeElement.isContentEditable) return;
    const tab = activeTab();
    const k = e.key.toLowerCase();
    if (ctrl && k === 'p' && !e.shiftKey && !e.altKey) { e.preventDefault(); commands.quickOpen(); }
    else if (ctrl && k === 'p' && e.shiftKey) { e.preventDefault(); commands.appPalette(); }
    else if (ctrl && k === 'p' && e.altKey) { e.preventDefault(); commands.print(); }
    else if (ctrl && k === 'f' && e.shiftKey) { e.preventDefault(); commands.findInFiles(); }
    else if (ctrl && k === 'f') { e.preventDefault(); commands.find(); }
    else if (ctrl && k === 'g') { e.preventDefault(); commands.gotoLine(); }
    else if (ctrl && (k === '=' || k === '+')) { e.preventDefault(); zoom(1); }
    else if (ctrl && k === '-') { e.preventDefault(); zoom(-1); }
    else if (ctrl && k === '0') { e.preventDefault(); zoom(0); }
    else if (ctrl && e.shiftKey && k === 't') { e.preventDefault(); reopenClosed(); }
    else if (isText(tab) && ctrl && ['h', 'a'].includes(k)) { e.preventDefault(); commands[k === 'h' ? 'replace' : 'selectAll'](); }
  }, true);
  window.addEventListener('moyue-open', (e) => openPath(e.detail));
  // (no focus stealing on window focus: the focused element is kept as the user left it)
}

$('#shelfBtn').addEventListener('click', () => openShelf());
{
  let acc = 0, t = 0;
  document.addEventListener('wheel', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    if (!e.target.closest('#toolbar, #activity, #sidebar, #tabbar, #tabbar2, #statusbar, #breadcrumbs, #breadcrumbs2')) return;
    e.preventDefault();
    acc += e.deltaY; const now = Date.now();
    if (Math.abs(acc) >= 40 && now - t > 120) { uiZoom(acc < 0 ? 1 : -1); acc = 0; t = now; }
  }, { passive: false });
}
window.__moyue = { state, commands, activeTab, settings };
init().catch(err => { console.error(err); toast('启动失败：' + (err.message || err), 'error', 10000); });
