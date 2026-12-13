// Sidebar panels: file explorer, find-in-files, outline
import { $, $$, h, basename, dirname, extname, escapeHtml, toast, prompt, confirmBox, contextMenu, debounce } from './util.js';
import { symbolsForModel, symbolKindIcon } from './symbols.js';

let app; // host API injected from app.js
export function initSidebar(host) {
  app = host;
  $$('.act-btn[data-panel]').forEach(b => b.addEventListener('click', () => {
    if (app.settings.sidebar && app.settings.sidePanel === b.dataset.panel) app.toggleSidebar(false);
    else showPanel(b.dataset.panel);
  }));
  $('#sideToggle').addEventListener('click', () => app.toggleSidebar());
  initExplorer();
  initSearch();
  initOutline();
}
export function showPanel(name, opts = {}) {
  // opts.quiet: pick the panel without opening a hidden sidebar (startup, restoring a folder)
  if (!app.settings.sidebar && !opts.quiet) app.toggleSidebar(true);
  $$('.act-btn[data-panel]').forEach(b => b.classList.toggle('on', b.dataset.panel === name));
  $$('.side-panel').forEach(p => { p.style.display = p.dataset.panel === name ? '' : 'none'; });
  app.settings.sidePanel = name; app.saveSettings();
  if (name === 'search') setTimeout(() => { $('#searchQuery').focus(); $('#searchQuery').select(); }, 0);
  if (name === 'outline') refreshOutline();
}

// ================================================================ explorer
const expanded = new Set();
let ignoreRes = [];
const PAGE = 400;
function initExplorer() {
  $('#treeOpen').addEventListener('click', () => app.openFolder());
  $('#treeRefresh').addEventListener('click', () => refreshTree());
  $('#treeNewFile').addEventListener('click', () => newEntry(app.state.folder, false));
  $('#treeNewDir').addEventListener('click', () => newEntry(app.state.folder, true));
  $('#treeCollapse').addEventListener('click', () => { expanded.clear(); refreshTree(); });
  $('#treeIgnore').addEventListener('click', () => { app.settings.hideIgnored = !app.settings.hideIgnored; app.saveSettings(); $('#treeIgnore').classList.toggle('on', app.settings.hideIgnored); refreshTree(); });
  $('#treeIgnore').classList.toggle('on', !!app.settings.hideIgnored);
  window.api.onDirChanged(debounce(() => refreshTree(true), 300));
}
export async function loadFolder(dir) {
  expanded.clear();
  $('#folderName').textContent = basename(dir) || dir;
  $('#folderName').title = dir;
  window.api.watchDir(dir);
  await refreshTree();
}
async function loadIgnore() {
  ignoreRes = [];
  if (!app.state.folder || !app.settings.hideIgnored) return;
  const pats = await window.api.gitignoreList?.(app.state.folder) || [];
  ignoreRes = pats.map(p => ({ neg: p.neg, re: new RegExp(p.re) }));
}
function isIgnored(full, isDir) {
  if (!ignoreRes.length) return false;
  let rel = full.slice(app.state.folder.length).replace(/\\/g, '/').replace(/^\//, '');
  if (isDir) rel += '/';
  let ig = false; for (const r of ignoreRes) if (r.re.test(rel)) ig = !r.neg;
  return ig;
}
export async function refreshTree(keepScroll) {
  const tree = $('#tree');
  if (!app.state.folder) return;
  const st = tree.scrollTop;
  await loadIgnore();
  const frag = document.createDocumentFragment();
  await renderDir(frag, app.state.folder, 0);
  tree.innerHTML = '';
  tree.append(frag);
  if (keepScroll !== false) tree.scrollTop = st;
  highlightTree();
}
async function renderDir(container, dir, depth, limit = PAGE, preset = null, from = 0) {
  let ents = preset;
  if (!ents) {
    try { ents = await window.api.readDir(dir); } catch { container.append(h('div', { class: 'tree-err', style: { paddingLeft: (depth * 12 + 24) + 'px' } }, '无法读取')); return; }
    ents = ents.filter(e => !(app.settings.hideIgnored && (e.name === 'node_modules' || isIgnored(e.path, e.isDir))));
  }
  for (const e of ents.slice(from, from + limit)) {
    const row = h('div', { class: 'tree-item' + (e.isDir && expanded.has(e.path) ? ' open' : ''), 'data-path': e.path, 'data-dir': e.isDir ? '1' : '', style: { paddingLeft: (depth * 12 + 6) + 'px' }, title: e.path, draggable: 'true' },
      h('span', { class: 'twisty' }, e.isDir ? '›' : ''), e.isDir ? h('span', { class: 'ficon folder' }, '▰') : app.iconFor(e.name),
      h('span', { class: 'tree-name' }, e.name));
    const kids = h('div', { class: 'tree-children', style: { display: e.isDir && expanded.has(e.path) ? '' : 'none' } });
    row.addEventListener('click', async () => {
      $$('#tree .tree-item.focus').forEach(x => x.classList.remove('focus')); row.classList.add('focus');
      if (e.isDir) {
        const open = !expanded.has(e.path);
        if (open) expanded.add(e.path); else expanded.delete(e.path);
        row.classList.toggle('open', open);
        kids.style.display = open ? '' : 'none';
        if (open && !kids.dataset.loaded) { kids.dataset.loaded = '1'; await renderDir(kids, e.path, depth + 1); }
      } else app.openPath(e.path);
    });
    row.addEventListener('dragstart', (ev) => { ev.dataTransfer.setData('text/plain', e.path); });
    row.addEventListener('contextmenu', (ev) => { ev.preventDefault(); entryMenu(e, ev.clientX, ev.clientY); });
    container.append(row, kids);
    if (e.isDir && expanded.has(e.path)) { kids.dataset.loaded = '1'; await renderDir(kids, e.path, depth + 1); }
  }
  if (ents.length > from + limit) {
    const more = h('div', { class: 'tree-more', style: { paddingLeft: (depth * 12 + 24) + 'px' } }, `显示更多（还有 ${ents.length - from - limit} 项）`);
    more.addEventListener('click', async () => {
      const frag = document.createDocumentFragment();
      await renderDir(frag, dir, depth, PAGE * 2, ents, from + limit);
      more.replaceWith(frag);
    });
    container.append(more);
  }
  if (!ents.length) container.append(h('div', { class: 'tree-empty', style: { paddingLeft: (depth * 12 + 24) + 'px' } }, '（空）'));
}
export function highlightTree() {
  const t = app.activeTab();
  $$('#tree .tree-item.active').forEach(e => e.classList.remove('active'));
  if (t && t.path) { const el = $$('#tree .tree-item').find(e => e.dataset.path === t.path); if (el) el.classList.add('active'); }
}
function entryMenu(e, x, y) {
  const dir = e.isDir ? e.path : dirname(e.path);
  contextMenu(x, y, [
    ...(e.isDir ? [] : [{ label: '打开', action: () => app.openPath(e.path) }, { label: '以文本方式打开', action: () => app.openPath(e.path, { asText: true }) }, { label: '以十六进制打开', action: () => app.openPath(e.path, { asHex: true }) }, { label: '与当前文件比较', action: () => app.diffWith(e.path) }, { sep: true }]),
    { label: '新建文件…', action: () => newEntry(dir, false) },
    { label: '新建文件夹…', action: () => newEntry(dir, true) },
    { label: '重命名…', hint: 'F2', action: () => renameEntry(e) },
    { label: '删除（移到回收站）', hint: 'Del', action: () => deleteEntry(e) },
    { sep: true },
    ...(e.isDir ? [{ label: '在此文件夹中查找…', action: () => { showPanel('search'); $('#searchInclude').value = e.path.slice(app.state.folder.length + 1).replace(/\\/g, '/') + '/**'; } }] : []),
    { label: '复制路径', action: () => navigator.clipboard.writeText(e.path) },
    { label: '复制相对路径', action: () => navigator.clipboard.writeText(e.path.slice(app.state.folder.length + 1)) },
    { label: '在资源管理器中显示', action: () => window.api.reveal(e.path) },
    { label: '用系统默认程序打开', action: () => window.api.openPath(e.path) },
  ]);
}
async function newEntry(dir, isDir) {
  if (!dir) return toast('请先打开文件夹', 'warn');
  const name = await prompt(isDir ? '新建文件夹' : '新建文件', '', { hint: '位置：' + dir, placeholder: isDir ? '文件夹名' : '文件名，例如 top.v' });
  if (!name) return;
  const p = dir + (dir.includes('\\') ? '\\' : '/') + name;
  try { await window.api.createEntry(p, isDir); } catch (err) { return toast(err.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'error'); }
  expanded.add(dir);
  await refreshTree();
  if (!isDir) app.openPath(p);
}
async function renameEntry(e) {
  const name = await prompt('重命名', basename(e.path));
  if (!name || name === basename(e.path)) return;
  const to = dirname(e.path) + (e.path.includes('\\') ? '\\' : '/') + name;
  try { await window.api.rename(e.path, to); } catch (err) { return toast(err.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'error'); }
  app.onRenamed(e.path, to);
  await refreshTree();
}
async function deleteEntry(e) {
  const r = await confirmBox('删除', `将“${basename(e.path)}”移到回收站？`, ['删除', '取消']);
  if (r !== 0) return;
  try { await window.api.trash(e.path); } catch (err) { return toast('删除失败：' + err.message, 'error'); }
  app.onDeleted(e.path);
  await refreshTree();
}
document.addEventListener('keydown', (ev) => {
  const sel = document.activeElement && document.activeElement.closest && document.activeElement.closest('#tree');
  if (!sel) return;
  const cur = $('#tree .tree-item.focus') || $('#tree .tree-item.active');
  if (!cur) return;
  const e = { path: cur.dataset.path, isDir: !!cur.dataset.dir };
  if (ev.key === 'F2') { ev.preventDefault(); renameEntry(e); }
  else if (ev.key === 'Delete') { ev.preventDefault(); deleteEntry(e); }
});

// ================================================================ find in files
let lastResults = null;
function initSearch() {
  const run = () => runSearch();
  $('#searchQuery').addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  $('#searchInclude').addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  $('#searchExclude').addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  $('#searchRun').addEventListener('click', run);
  $('#searchReplaceAll').addEventListener('click', () => replaceAll());
  for (const id of ['searchCase', 'searchWord', 'searchRegex']) $('#' + id).addEventListener('click', (e) => { e.currentTarget.classList.toggle('on'); if ($('#searchQuery').value) run(); });
  $('#searchToggleReplace').addEventListener('click', () => { $('#searchReplaceRow').classList.toggle('show'); });
}
function query() {
  return {
    root: app.state.folder, query: $('#searchQuery').value, replacement: $('#searchReplace').value,
    caseSensitive: $('#searchCase').classList.contains('on'), wholeWord: $('#searchWord').classList.contains('on'), regex: $('#searchRegex').classList.contains('on'),
    include: $('#searchInclude').value, exclude: $('#searchExclude').value, useGitignore: !!app.settings.hideIgnored, maxResults: 5000,
  };
}
async function runSearch() {
  const q = query();
  const box = $('#searchResults');
  if (!q.query) { box.innerHTML = ''; $('#searchSummary').textContent = ''; return; }
  if (q.regex) { try { new RegExp(q.query); } catch (e) { $('#searchSummary').textContent = '正则表达式错误：' + e.message; return; } }
  $('#searchSummary').textContent = '搜索中…';
  box.innerHTML = '';
  let res;
  if (q.root) res = await window.api.findInFiles(q);
  else res = searchOpenTabs(q);
  lastResults = res;
  // prefer unsaved content of open tabs
  for (const r of res.results) {
    const t = app.findTabByPath(r.path);
    if (t && t.model && t.dirty) r.matches = searchModel(t.model, q);
  }
  renderResults(res, q);
}
function searchModel(model, q) {
  let src = q.regex ? q.query : q.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const ms = model.findMatches(src, false, true, q.caseSensitive, q.wholeWord ? '`~!@#$%^&*()-=+[{]}\\|;:\'",.<>/? \t' : null, false, 2000);
  return ms.map(m => ({ line: m.range.startLineNumber, col: m.range.startColumn, len: m.range.endColumn - m.range.startColumn, text: model.getLineContent(m.range.startLineNumber), offset: 0 }));
}
function searchOpenTabs(q) {
  const results = [];
  let total = 0;
  for (const t of app.state.tabs) if (t.model) { const m = searchModel(t.model, q); if (m.length) { results.push({ path: t.path || t.title, tabId: t.id, matches: m }); total += m.length; } }
  return { results, total, files: app.state.tabs.length, truncated: false, openTabs: true };
}
function renderResults(res, q) {
  const box = $('#searchResults');
  box.innerHTML = '';
  $('#searchSummary').textContent = `${res.total}${res.truncated ? '+' : ''} 个结果，${res.results.length} 个文件` + (res.openTabs ? '（未打开文件夹：仅搜索已打开的标签页）' : '');
  for (const f of res.results) {
    const kids = h('div', { class: 'sr-kids' });
    const head = h('div', { class: 'sr-file open', title: f.path },
      h('span', { class: 'twisty' }, '›'), app.iconFor(f.path), h('span', { class: 'sr-name' }, basename(f.path)),
      h('span', { class: 'sr-dir' }, app.state.folder && f.path.startsWith(app.state.folder) ? dirname(f.path).slice(app.state.folder.length + 1) : ''),
      h('span', { class: 'sr-count' }, String(f.matches.length)));
    head.addEventListener('click', () => { head.classList.toggle('open'); kids.style.display = head.classList.contains('open') ? '' : 'none'; });
    for (const m of f.matches.slice(0, 500)) {
      const start = m.col - 1 - (m.offset || 0);
      const pre = m.text.slice(Math.max(0, start - 40), start).replace(/^\s+/, '');
      const hit = m.text.slice(start, start + m.len);
      const post = m.text.slice(start + m.len, start + m.len + 120);
      const row = h('div', { class: 'sr-match', title: `第 ${m.line} 行` }, h('span', { class: 'sr-ln' }, String(m.line)),
        h('span', { html: `${escapeHtml(pre)}<mark>${escapeHtml(hit)}</mark>${escapeHtml(post)}` }));
      row.addEventListener('click', () => app.revealInFile(f.tabId ? app.state.tabs.find(t => t.id === f.tabId) : f.path, m.line, m.col, m.len));
      kids.append(row);
    }
    if (f.matches.length > 500) kids.append(h('div', { class: 'muted pad' }, `…还有 ${f.matches.length - 500} 处`));
    box.append(head, kids);
  }
}
async function replaceAll() {
  const q = query();
  if (!q.query || !lastResults || !lastResults.results.length) return toast('请先搜索', 'warn');
  const files = lastResults.results.map(r => r.path);
  const dirtyOpen = files.map(p => app.findTabByPath(p)).filter(t => t && t.dirty);
  const r = await confirmBox('全部替换', `将在 ${files.length} 个文件中替换 ${lastResults.total} 处“${q.query}” → “${q.replacement}”。\n已打开且有未保存修改的文件会直接在编辑器中替换（不写盘）。此操作可用每个文件的撤销恢复。`, ['替换', '取消']);
  if (r !== 0) return;
  let count = 0;
  for (const t of dirtyOpen) count += app.replaceInModel(t, q);
  const onDisk = files.filter(p => !dirtyOpen.some(t => t.path === p) && !lastResults.openTabs);
  if (lastResults.openTabs) for (const f of lastResults.results) { const t = app.state.tabs.find(x => x.id === f.tabId); if (t && !dirtyOpen.includes(t)) count += app.replaceInModel(t, q); }
  if (onDisk.length) {
    // files open but clean: replace in editor (keeps undo) and save
    const disk = [];
    for (const p of onDisk) { const t = app.findTabByPath(p); if (t && t.model) { count += app.replaceInModel(t, q); await app.saveTab(t); } else disk.push(p); }
    if (disk.length) { const rr = await window.api.replaceInFiles(q, disk); count += rr.count; }
  }
  toast(`已替换 ${count} 处`, 'ok');
  runSearch();
}
export function focusSearch(text) {
  showPanel('search');
  if (text) $('#searchQuery').value = text;
  setTimeout(() => { $('#searchQuery').focus(); $('#searchQuery').select(); }, 0);
}

// ================================================================ outline
function initOutline() {
  $('#outlineFilter').addEventListener('input', () => refreshOutline());
}
export const refreshOutlineSoon = debounce(() => refreshOutline(), 400);
export function refreshOutline() {
  const box = $('#outlineTree');
  if (!box || $('.side-panel[data-panel="outline"]').style.display === 'none') return;
  const tab = app.activeTab();
  box.innerHTML = '';
  if (tab && tab.kind === 'pdf') { box.append(h('div', { class: 'tree-hint' }, 'PDF 的目录在文档左侧的“书签”面板（☰）；没有书签的 PDF 会自动识别目录，也可以按 Ctrl+Alt+T 智能生成。')); return; }
  if (!tab || !tab.model) { box.append(h('div', { class: 'tree-hint' }, '当前文件没有大纲')); return; }
  const syms = symbolsForModel(tab.model);
  if (!syms.length) { box.append(h('div', { class: 'tree-hint' }, '未找到大纲（支持 Markdown、纯文本章节、LaTeX、Verilog/SV、VHDL、Python、C/C++、Tcl、MATLAB）')); return; }
  const filter = $('#outlineFilter').value.trim().toLowerCase();
  const pos = app.editor().getPosition();
  const walk = (list, depth) => {
    for (const s of list) {
      const match = !filter || s.name.toLowerCase().includes(filter);
      const [ic, col] = symbolKindIcon(s.kind);
      if (match) {
        const row = h('div', { class: 'ol-row', style: { paddingLeft: (8 + depth * 14) + 'px' }, title: `${s.name} ${s.detail || ''} · 第 ${s.range.startLineNumber} 行` },
          h('span', { class: 'sym-ic', style: { color: col } }, ic), h('span', { class: 'ol-name' }, s.name), s.detail ? h('span', { class: 'ol-detail' }, s.detail) : null);
        if (pos && s.range.startLineNumber <= pos.lineNumber && s.range.endLineNumber >= pos.lineNumber) row.classList.add('cur');
        row.addEventListener('click', () => app.revealInFile(tab, s.selectionRange.startLineNumber, s.selectionRange.startColumn, s.name.length));
        box.append(row);
      }
      walk(s.children, filter ? depth : depth + 1);
    }
  };
  walk(syms, 0);
}
