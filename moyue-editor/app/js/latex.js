// LaTeX in 阅: compile (built-in Tectonic or the system TeX), PDF beside the source, SyncTeX both ways,
// problems from the log on the right lines, completion for commands / environments / labels / citations / files,
// templates and word count.
import { h, toast } from './util.js';

let A = null;   // app context: { api, monaco, settings, saveSettings, activeTab, isText, ed, openPath, saveTab, viewCtx, newUntitled, $ }
const views = new Map();      // pdf path → PdfView shown in the preview pane
const results = new Map();    // root .tex → last compile result
let engineInfo = null, building = null, shownPdf = null, logOpen = false, logTab = 'problems', liveOut = '';

const isTex = (tab) => A && A.isText(tab) && tab.model.getLanguageId() === 'latex' && !/\.bib$/i.test(tab.path || '');
const dirOf = (p) => p.replace(/[\\/][^\\/]*$/, '');
const sep = () => (navigator.platform.startsWith('Win') ? '\\' : '/');
const join = (d, n) => d.replace(/[\\/]$/, '') + sep() + n;
const base = (p) => p.replace(/^.*[\\/]/, '');

// ---------------------------------------------------------------- UI
let bar, statusEl, engineSel, problemsBtn, stopBtn, drawer, drawerList, drawerOut, pane, placeholder;
function buildUi() {
  const wrap = A.$('#editorWrap');
  const tb = (label, title, fn, cls = '') => h('button', { class: 'tbtn small ' + cls, title, onclick: fn }, label);
  engineSel = h('select', { class: 'tex-engine', title: '编译引擎', onchange: () => { A.settings.latexEngine = engineSel.value; A.saveSettings(); } });
  statusEl = h('span', { class: 'tex-status muted' }, '');
  problemsBtn = tb('问题', '编译问题和输出 (Ctrl+Alt+L)', () => toggleDrawer());
  stopBtn = tb('■ 停止', '停止编译', () => A.api.latexStop(), 'tex-stop');
  stopBtn.style.display = 'none';
  const modeBtns = [['edit', '源码'], ['split', '分屏'], ['preview', 'PDF']].map(([m, l]) => h('button', { class: 'tex-mode', 'data-mode': m, title: { edit: '只看源码', split: '源码和 PDF 左右分屏', preview: '只看 PDF' }[m], onclick: () => A.setMode(m) }, l));
  bar = h('div', { id: 'texBar' },
    tb('▶ 编译', '编译成 PDF (Ctrl+Alt+B)；保存时也会自动编译', () => compileActive(), 'primary tex-build'), stopBtn, engineSel,
    tb('⇄ 定位到 PDF', '在 PDF 中找到光标所在的位置 (Ctrl+Alt+J)。在 PDF 上 Ctrl+单击可跳回源码', () => syncToPdf()),
    h('div', { class: 'tex-modes' }, ...modeBtns), statusEl, h('span', { class: 'spacer' }), problemsBtn,
    tb('⋯', '更多', (e) => moreMenu(e.currentTarget)));
  wrap.insertBefore(bar, A.$('#editorRow'));
  drawerList = h('div', { class: 'tex-problems' });
  drawerOut = h('pre', { class: 'tex-output' });
  const tabBtn = (id, label) => h('button', { class: 'tex-dtab', 'data-t': id, onclick: () => { logTab = id; renderDrawer(); } }, label);
  drawer = h('div', { id: 'texDrawer' },
    h('div', { class: 'tex-dhead' }, tabBtn('problems', '问题'), tabBtn('output', '输出'), tabBtn('log', '日志'), h('span', { class: 'spacer' }), h('button', { class: 'tbtn small icon', title: '关闭', onclick: () => toggleDrawer(false) }, '×')),
    drawerList, drawerOut);
  wrap.append(drawer);
  pane = h('div', { id: 'texPane' });
  placeholder = h('div', { class: 'tex-placeholder' }, h('div', { class: 'tex-ph-icon' }, '📄'), h('div', {}, '还没有编译'), h('div', { class: 'muted' }, '点“▶ 编译”或按 Ctrl+S 保存，PDF 会显示在这里'));
  pane.append(placeholder);
  A.$('#previewPane').append(pane);
  A.api.onLatexOutput((s) => { liveOut += s; if (liveOut.length > 400000) liveOut = liveOut.slice(-300000); if (logOpen && logTab === 'output') { drawerOut.textContent = liveOut; drawerOut.scrollTop = drawerOut.scrollHeight; } noteProgress(s); });
}
function noteProgress(s) {
  if (!building) return;
  if (/download|connecting to|Downloading/i.test(s) && !building.downloadNoted) { building.downloadNoted = true; statusEl.textContent = '编译中…（首次使用，正在下载需要的宏包和字体，可能要一两分钟）'; }
}
async function fillEngines() {
  engineInfo = await A.api.latexEngines().catch(() => null);
  const s = engineInfo && engineInfo.system || {};
  const opts = [
    ['auto', engineInfo && engineInfo.tectonic ? '自动（内置 Tectonic）' : '自动（电脑上的 TeX）'],
    ['tectonic', '内置 Tectonic' + (engineInfo && engineInfo.tectonic ? '' : '（不可用）')],
    ['pdflatex', 'pdfLaTeX' + (s.pdflatex ? '' : '（未安装）')], ['xelatex', 'XeLaTeX' + (s.xelatex ? '' : '（未安装）')], ['lualatex', 'LuaLaTeX' + (s.lualatex ? '' : '（未安装）')],
  ];
  engineSel.innerHTML = '';
  for (const [v, l] of opts) engineSel.append(h('option', { value: v, disabled: /未安装|不可用/.test(l) }, l));
  engineSel.value = A.settings.latexEngine || 'auto';
}
function moreMenu(anchor) {
  const r = anchor.getBoundingClientRect();
  A.contextMenu(r.left, r.bottom + 2, [
    { label: (A.settings.latexAutoCompile !== false ? '✓ ' : '　') + '保存时自动编译', action: () => { A.settings.latexAutoCompile = A.settings.latexAutoCompile === false; A.saveSettings(); } },
    { label: '字数统计', action: () => wordCount() },
    { label: '清理辅助文件（.aux .log …）', action: () => cleanAux() },
    { label: '打开编译出的 PDF（单独标签页）', action: () => { const t = A.activeTab(); const res = t && results.get(t.rootFile); if (res && res.pdf) A.openPath(res.pdf); else toast('还没有编译出的 PDF', 'warn'); } },
    { sep: true },
    { label: '新建 LaTeX 文档…', action: () => newDocument() },
    { label: '重新检测 TeX 引擎', action: async () => { await A.api.latexEngines(true); await fillEngines(); toast('已重新检测：' + describeEngines(), 'ok', 6000); } },
  ]);
}
function describeEngines() {
  if (!engineInfo) return '';
  const s = engineInfo.system, sys = ['pdflatex', 'xelatex', 'lualatex'].filter(k => s[k]);
  return `${engineInfo.tectonic ? '内置 ' + (engineInfo.tectonicVersion || 'Tectonic') : '内置 Tectonic 不可用'}；电脑上的 TeX：${sys.length ? sys.join(' / ') + (s.latexmk ? ' + latexmk' : '') : '未安装'}`;
}

// ---------------------------------------------------------------- layout (called by the app for the active tab)
export function applyLayout(tab, mode) {
  const wrap = A.$('#editorWrap');
  const on = isTex(tab);
  wrap.classList.toggle('tex', on);
  if (!on) { if (logOpen) drawer.style.display = 'none'; return; }
  drawer.style.display = logOpen ? '' : 'none';
  bar.querySelectorAll('.tex-mode').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  const res = results.get(tab.rootFile);
  renderStatus(res);
  renderDrawer();
  if (mode !== 'edit') showPdfFor(tab).catch(e => console.warn(e));
}
function renderStatus(res) {
  if (building) return;
  if (!res) { statusEl.textContent = ''; problemsBtn.textContent = '问题'; problemsBtn.classList.remove('bad'); return; }
  const err = res.diagnostics.filter(d => d.severity === 'error').length, warn = res.diagnostics.filter(d => d.severity === 'warning').length;
  statusEl.textContent = res.error ? '✗ ' + res.error : res.ok ? `✓ 已编译 · ${(res.ms / 1000).toFixed(1)} 秒 · ${engineLabel(res.engine)}` : `✗ 编译失败 · ${err} 个错误`;
  statusEl.className = 'tex-status ' + (res.ok ? 'ok' : 'bad');
  problemsBtn.textContent = `问题 ${err ? '✗' + err : ''}${warn ? ' ⚠' + warn : ''}`.trim();
  problemsBtn.classList.toggle('bad', err > 0);
}
const engineLabel = (e) => ({ tectonic: 'Tectonic', pdflatex: 'pdfLaTeX', xelatex: 'XeLaTeX', lualatex: 'LuaLaTeX' }[e] || e);

async function rootOf(tab) {
  if (!tab.path) return null;
  tab.rootFile = await A.api.latexRoot(tab.path, tab.model.getValue()).catch(() => tab.path);
  return tab.rootFile;
}
const pdfOf = (root) => root.replace(/\.[^.\\/]+$/, '') + '.pdf';

async function showPdfFor(tab) {
  const root = tab.rootFile || (await rootOf(tab));
  if (!root) { setPaneContent(null); return; }
  const pdf = (results.get(root) || {}).pdf || pdfOf(root);
  const st = await A.api.stat(pdf).catch(() => null);
  if (!st) { setPaneContent(null); return; }
  await showPdf(pdf, false);
}
function setPaneContent(view) {
  for (const v of views.values()) v.el.style.display = v === view ? '' : 'none';
  placeholder.style.display = view ? 'none' : '';
  shownPdf = view ? view.tab.path : null;
}
async function showPdf(pdf, reload) {
  let v = views.get(pdf);
  if (!v) {
    const { PdfView } = await import('./pdfview.js');
    const tab = { kind: 'pdf', path: pdf, title: base(pdf), dirty: false, texPreview: true };
    v = new PdfView(tab, { ...A.viewCtx, setDirty: (t, d) => { t.dirty = d; }, updateStatus: () => {}, isActive: () => shownPdf === pdf });
    v.el.classList.add('tex-pdf', 'no-side');   // compact: reading tools only, no side panel (☰ / F4 opens it)
    pane.append(v.el);
    views.set(pdf, v);
    setPaneContent(v);
    await v.load();
    let known = false; try { known = !!(v.loadPosition && v.loadPosition()); } catch { /* none */ }
    if (!known) { try { v.viewer.currentScaleValue = 'page-width'; v.el.classList.add('no-side'); } catch { /* not ready */ } }
    hookInverse(v);
    return v;
  }
  setPaneContent(v);
  if (reload) {
    if (v.tab.dirty) { const r = await A.confirm('PDF 预览里有未保存的批注', '重新编译会覆盖预览里的批注。', ['覆盖', '保留（不刷新）']); if (r !== 0) return v; v.tab.dirty = false; }
    await v.reload();
  } else v.onShow && v.onShow();
  return v;
}

// ---------------------------------------------------------------- compile
async function saveDirtyTex(active) {
  for (const t of A.tabs()) if (isTex(t) && t.dirty && t.path && t !== active) await A.saveTab(t);
}
export async function compileActive() {
  const tab = A.activeTab();
  if (!isTex(tab)) return toast('请先打开一个 .tex 文件', 'warn');
  if (!tab.path || tab.dirty) { if (!(await A.saveTab(tab))) return; if (A.settings.latexAutoCompile !== false) return; }  // saving compiles
  return compile(tab);
}
// after a save of a .tex file (from the app)
export function afterSave(tab) {
  if (isTex(tab) && A.settings.latexAutoCompile !== false) compile(tab);
}
export async function compile(tab) {
  if (building) { building.again = tab; return; }
  building = { tab };
  await saveDirtyTex(tab);
  const root = await rootOf(tab);
  if (!root) { building = null; return; }
  building.root = root;
  liveOut = '';
  statusEl.textContent = '编译中…'; statusEl.className = 'tex-status';
  stopBtn.style.display = '';
  bar.classList.add('building');
  let res;
  try {
    res = await A.api.latexCompile({ file: tab.path, text: tab.path === root ? tab.model.getValue() : undefined, engine: A.settings.latexEngine || 'auto' });
  } catch (e) {
    res = { ok: false, error: String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), diagnostics: [], output: liveOut, root };
  }
  const again = building.again;
  building = null;
  stopBtn.style.display = 'none';
  bar.classList.remove('building');
  if (res.cancelled) { statusEl.textContent = '已停止'; return; }
  results.set(root, res);
  applyMarkers(res);
  const cur = A.activeTab();
  if (cur && cur.rootFile === root) {
    renderStatus(res); renderDrawer();
    if (!res.ok && res.diagnostics.some(d => d.severity === 'error') && !logOpen) toggleDrawer(true, 'problems');
    if (res.error) { toggleDrawer(true, 'output'); toast(res.error, 'error', 8000); }
    if (res.pdf && (res.fresh || !views.has(res.pdf))) {
      if (cur.mdMode === 'edit') A.setMode('split');
      await showPdf(res.pdf, true).catch(e => console.warn(e));
    }
  }
  if (again) compile(again);
}

function applyMarkers(res) {
  const { monaco } = A;
  const byFile = new Map();
  for (const d of res.diagnostics || []) { if (!byFile.has(d.file)) byFile.set(d.file, []); byFile.get(d.file).push(d); }
  for (const t of A.tabs()) {
    if (!isTex(t) || t.rootFile !== res.root && t.path !== res.root) continue;
    const list = byFile.get(t.path) || [];
    monaco.editor.setModelMarkers(t.model, 'latex', list.map(d => {
      const line = Math.min(Math.max(1, d.line), t.model.getLineCount());
      return { severity: d.severity === 'error' ? monaco.MarkerSeverity.Error : d.severity === 'warning' ? monaco.MarkerSeverity.Warning : monaco.MarkerSeverity.Info,
        message: d.message, startLineNumber: line, endLineNumber: line, startColumn: t.model.getLineFirstNonWhitespaceColumn(line) || 1, endColumn: t.model.getLineMaxColumn(line), source: 'LaTeX' };
    }));
  }
}

function toggleDrawer(on = !logOpen, tab) {
  logOpen = on; if (tab) logTab = tab;
  drawer.style.display = on ? '' : 'none';
  renderDrawer();
  A.layout();
}
function renderDrawer() {
  if (!drawer) return;
  drawer.querySelectorAll('.tex-dtab').forEach(b => b.classList.toggle('on', b.dataset.t === logTab));
  const t = A.activeTab(), res = t && results.get(t.rootFile);
  drawerList.style.display = logTab === 'problems' ? '' : 'none';
  drawerOut.style.display = logTab === 'problems' ? 'none' : '';
  if (logTab === 'output') { drawerOut.textContent = building ? liveOut : (res && (res.cmdline ? '> ' + res.cmdline + '\n\n' : '') + (res.output || res.error || '')) || '（还没有编译）'; drawerOut.scrollTop = drawerOut.scrollHeight; return; }
  if (logTab === 'log') { drawerOut.textContent = (res && res.log) || '（没有日志）'; return; }
  drawerList.innerHTML = '';
  const list = (res && res.diagnostics) || [];
  if (!list.length) { drawerList.append(h('div', { class: 'muted pad' }, res ? (res.ok ? '没有问题 ✓' : '编译失败，但日志里没有找到具体位置，请看“输出”。') : '还没有编译')); return; }
  const icon = { error: '✗', warning: '⚠', info: 'ℹ' };
  for (const d of [...list].sort((a, b) => ['error', 'warning', 'info'].indexOf(a.severity) - ['error', 'warning', 'info'].indexOf(b.severity))) {
    drawerList.append(h('div', { class: 'tex-prob ' + d.severity, title: '点击跳到源码', onclick: () => reveal(d.file, d.line) },
      h('span', { class: 'ic' }, icon[d.severity]), h('span', { class: 'msg' }, d.message), h('span', { class: 'loc muted' }, `${base(d.file)}:${d.line}`)));
  }
}
async function reveal(file, line) {
  await A.openPath(file);
  const e = A.ed();
  if (!e) return;
  e.revealLineInCenter(line); e.setPosition({ lineNumber: line, column: 1 }); e.focus();
  const deco = e.createDecorationsCollection([{ range: new A.monaco.Range(line, 1, line, 1), options: { isWholeLine: true, className: 'synctex-line' } }]);
  setTimeout(() => deco.clear(), 1800);
}

// ---------------------------------------------------------------- SyncTeX
export async function syncToPdf() {
  const tab = A.activeTab();
  if (!isTex(tab)) return;
  const root = tab.rootFile || (await rootOf(tab));
  const res = results.get(root);
  const pdf = (res && res.pdf) || pdfOf(root);
  if (tab.mdMode === 'edit') A.setMode('split');
  let v;
  try { v = await showPdf(pdf, false); } catch { return toast('还没有编译出的 PDF', 'warn'); }
  const line = A.ed().getPosition().lineNumber;
  let r;
  try { r = await A.api.latexForward(pdf, tab.path, line); } catch (e) { return toast(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'warn'); }
  highlightInPdf(v, r.page, r.rects);
}
function highlightInPdf(v, page, rects) {
  const pv = v.viewer.getPageView(page - 1);
  if (!pv) return;
  const vb = pv.pdfPage ? pv.pdfPage.view : [0, 0, 612, 792];
  const top = Math.min(...rects.map(r => r.y));
  v.viewer.scrollPageIntoView({ pageNumber: page, destArray: [null, { name: 'XYZ' }, null, vb[3] - top + 60, null], allowNegativeOffset: true });
  const draw = () => {
    const p = v.viewer.getPageView(page - 1);
    if (!p || !p.div) return;
    p.div.querySelectorAll('.synctex-hl').forEach(n => n.remove());
    for (const r of rects) {
      const [x0, y0] = p.viewport.convertToViewportPoint(vb[0] + r.x, vb[3] - r.y), [x1, y1] = p.viewport.convertToViewportPoint(vb[0] + r.x + r.w, vb[3] - r.y - r.h);
      const el = h('div', { class: 'synctex-hl', style: { left: Math.min(x0, x1) - 2 + 'px', top: Math.min(y0, y1) - 1 + 'px', width: Math.abs(x1 - x0) + 4 + 'px', height: Math.abs(y1 - y0) + 2 + 'px' } });
      p.div.append(el);
      setTimeout(() => el.remove(), 2600);
    }
  };
  setTimeout(draw, 120);
}
function hookInverse(v) {
  v.el.addEventListener('click', async (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const pageDiv = e.target.closest && e.target.closest('.page[data-page-number]');
    if (!pageDiv) return;
    e.preventDefault(); e.stopPropagation();
    const n = Number(pageDiv.dataset.pageNumber), p = v.viewer.getPageView(n - 1);
    const box = (pageDiv.querySelector('.canvasWrapper') || pageDiv).getBoundingClientRect();
    const [px, py] = p.viewport.convertToPdfPoint(e.clientX - box.left, e.clientY - box.top);
    const vb = p.pdfPage.view;
    try {
      const r = await A.api.latexInverse(v.tab.path, n, px - vb[0], vb[3] - py);
      await reveal(r.file, r.line);
    } catch (err) { toast(String(err.message || err).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'warn'); }
  }, true);
  v.el.title = '';
  const hint = h('div', { class: 'tex-inv-hint' }, 'Ctrl+单击 PDF 跳回源码');
  v.el.append(hint);
  setTimeout(() => hint.remove(), 6000);
}

// ---------------------------------------------------------------- tools
function stripTex(t) {
  return t.replace(/(^|[^\\])%.*$/gm, '$1')
    .replace(/\\begin\{(equation|align|gather|multline|eqnarray|displaymath|tikzpicture|figure|table|verbatim|lstlisting)\*?\}[\s\S]*?\\end\{\1\*?\}/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[^$]*\$|\\\([\s\S]*?\\\)/g, ' ')
    .replace(/\\(cite\w*|ref|eqref|cref|Cref|label|includegraphics|input|include|usepackage|documentclass|bibliography\w*|url|href)(\[[^\]]*\])*\{[^}]*\}/g, ' ')
    .replace(/\\[a-zA-Z@]+\*?/g, ' ').replace(/[{}[\]~\\&#^_]/g, ' ');
}
async function wordCount() {
  const tab = A.activeTab(); if (!isTex(tab)) return;
  let text = tab.model.getValue();
  const body = /\\begin\{document\}([\s\S]*?)(\\end\{document\}|$)/.exec(text);
  if (body) text = body[1];
  const plain = stripTex(text);
  const cjk = (plain.match(/[\u3400-\u9fff\uf900-\ufaff]/g) || []).length;
  const words = (plain.replace(/[\u3400-\u9fff\uf900-\ufaff]/g, ' ').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
  A.confirm('字数统计', `${base(tab.path || tab.title)}（正文，不含公式、注释和命令）\n\n英文单词：${words}\n中文字符：${cjk}\n合计：${words + cjk}`, ['确定']);
}
async function cleanAux() {
  const tab = A.activeTab(); if (!isTex(tab) || !tab.path) return;
  const n = await A.api.latexClean(tab.path);
  toast(n ? `已删除 ${n} 个辅助文件（PDF 和源文件保留）` : '没有需要清理的辅助文件', 'ok');
}

const TEMPLATES = {
  article: ['英文文章（article）', `\\documentclass[11pt]{article}
\\usepackage[margin=1in]{geometry}
\\usepackage{amsmath,amssymb}
\\usepackage{graphicx}
\\usepackage{hyperref}

\\title{Title}
\\author{Author}
\\date{\\today}

\\begin{document}
\\maketitle

\\begin{abstract}
Abstract.
\\end{abstract}

\\section{Introduction}
Text, an equation
\\begin{equation}
  E = mc^2 \\label{eq:energy}
\\end{equation}
and a reference to Eq.~\\eqref{eq:energy}.

\\end{document}
`],
  ctex: ['中文文章（ctexart，XeLaTeX）', `% !TEX program = xelatex
\\documentclass[UTF8,a4paper,12pt]{ctexart}
\\usepackage{amsmath,amssymb}
\\usepackage{graphicx}
\\usepackage{hyperref}

\\title{标题}
\\author{作者}
\\date{\\today}

\\begin{document}
\\maketitle

\\section{引言}
这里是正文，可以直接写中文。公式：
\\begin{equation}
  E = mc^2 \\label{eq:energy}
\\end{equation}
见式~\\eqref{eq:energy}。

\\end{document}
`],
  ieee: ['IEEE 会议论文（IEEEtran）', `\\documentclass[conference]{IEEEtran}
\\usepackage{amsmath,amssymb}
\\usepackage{graphicx}
\\usepackage{cite}

\\begin{document}

\\title{Paper Title}
\\author{\\IEEEauthorblockN{Author Name}
\\IEEEauthorblockA{Affiliation\\\\ email@example.com}}
\\maketitle

\\begin{abstract}
Abstract.
\\end{abstract}

\\begin{IEEEkeywords}
keyword one, keyword two
\\end{IEEEkeywords}

\\section{Introduction}
Text~\\cite{key}.

\\bibliographystyle{IEEEtran}
% \\bibliography{refs}

\\end{document}
`],
  beamer: ['幻灯片（Beamer）', `\\documentclass{beamer}
\\usetheme{Madrid}
\\title{Talk Title}
\\author{Author}
\\date{\\today}

\\begin{document}
\\frame{\\titlepage}

\\begin{frame}{First Slide}
  \\begin{itemize}
    \\item Point one
    \\item Point two
  \\end{itemize}
\\end{frame}

\\end{document}
`],
};
async function newDocument() {
  const keys = Object.keys(TEMPLATES);
  const r = await A.confirm('新建 LaTeX 文档', '选择模板（保存后即可编译）', [...keys.map(k => TEMPLATES[k][0]), '取消']);
  if (r < 0 || r >= keys.length) return;
  const tab = A.newUntitled(TEMPLATES[keys[r]][1], 'latex', 'main.tex');
  if (tab) tab.mdMode = 'split';
}

// ---------------------------------------------------------------- completion
const ENVS = ['equation', 'equation*', 'align', 'align*', 'gather', 'multline', 'split', 'cases', 'matrix', 'pmatrix', 'bmatrix', 'figure', 'figure*', 'table', 'table*', 'tabular', 'tabularx',
  'itemize', 'enumerate', 'description', 'center', 'flushleft', 'flushright', 'abstract', 'quote', 'verbatim', 'lstlisting', 'minipage', 'subfigure', 'theorem', 'lemma', 'proof', 'definition',
  'algorithm', 'algorithmic', 'frame', 'columns', 'column', 'block', 'thebibliography', 'tikzpicture', 'IEEEkeywords', 'document'];
const CMDS = [
  ['section', '{$1}'], ['subsection', '{$1}'], ['subsubsection', '{$1}'], ['paragraph', '{$1}'], ['chapter', '{$1}'], ['section*', '{$1}'],
  ['textbf', '{$1}'], ['textit', '{$1}'], ['emph', '{$1}'], ['underline', '{$1}'], ['texttt', '{$1}'], ['textsc', '{$1}'], ['textcolor', '{${1:red}}{$2}'],
  ['frac', '{$1}{$2}'], ['dfrac', '{$1}{$2}'], ['sqrt', '{$1}'], ['sum', '_{${1:i=1}}^{${2:n}}'], ['int', '_{${1:a}}^{${2:b}}'], ['prod', '_{$1}^{$2}'], ['lim', '_{${1:x \\to \\infty}}'],
  ['left(', ' $1 \\right)'], ['left[', ' $1 \\right]'], ['mathbf', '{$1}'], ['mathrm', '{$1}'], ['mathcal', '{$1}'], ['mathbb', '{$1}'], ['boldsymbol', '{$1}'], ['hat', '{$1}'], ['bar', '{$1}'], ['tilde', '{$1}'], ['vec', '{$1}'], ['dot', '{$1}'],
  ['label', '{$1}'], ['ref', '{$1}'], ['eqref', '{$1}'], ['cref', '{$1}'], ['cite', '{$1}'], ['citep', '{$1}'], ['citet', '{$1}'], ['footnote', '{$1}'], ['url', '{$1}'], ['href', '{$1}{$2}'],
  ['includegraphics', '[width=${1:\\linewidth}]{$2}'], ['caption', '{$1}'], ['centering', ''], ['input', '{$1}'], ['include', '{$1}'], ['usepackage', '{$1}'], ['documentclass', '{${1:article}}'],
  ['item', ' '], ['maketitle', ''], ['tableofcontents', ''], ['newpage', ''], ['clearpage', ''], ['noindent', ''], ['vspace', '{${1:1em}}'], ['hspace', '{${1:1em}}'], ['hline', ''], ['toprule', ''], ['midrule', ''], ['bottomrule', ''],
  ['multicolumn', '{${1:2}}{${2:c}}{$3}'], ['multirow', '{${1:2}}{*}{$2}'], ['bibliography', '{$1}'], ['bibliographystyle', '{${1:IEEEtran}}'], ['addbibresource', '{$1}'], ['title', '{$1}'], ['author', '{$1}'], ['date', '{${1:\\today}}'],
  ['newcommand', '{\\\\${1:name}}[${2:1}]{$3}'], ['renewcommand', '{\\\\$1}{$2}'], ['DeclareMathOperator', '{\\\\$1}{$2}'],
  ['alpha', ''], ['beta', ''], ['gamma', ''], ['delta', ''], ['epsilon', ''], ['varepsilon', ''], ['theta', ''], ['lambda', ''], ['mu', ''], ['sigma', ''], ['omega', ''], ['phi', ''], ['pi', ''], ['rho', ''], ['tau', ''], ['eta', ''],
  ['Delta', ''], ['Sigma', ''], ['Omega', ''], ['Phi', ''], ['infty', ''], ['partial', ''], ['nabla', ''], ['cdot', ''], ['cdots', ''], ['ldots', ''], ['times', ''], ['leq', ''], ['geq', ''], ['neq', ''], ['approx', ''], ['in', ''], ['rightarrow', ''], ['Rightarrow', ''], ['mathbb{R}', ''],
];
const PKGS = ['amsmath', 'amssymb', 'amsthm', 'graphicx', 'hyperref', 'geometry', 'booktabs', 'multirow', 'xcolor', 'tikz', 'pgfplots', 'algorithm', 'algpseudocode', 'algorithmic', 'listings', 'subcaption', 'cleveref', 'siunitx', 'enumitem', 'caption', 'float', 'cite', 'natbib', 'biblatex', 'fontspec', 'ctex', 'xeCJK', 'microtype', 'tabularx', 'array', 'bm', 'mathtools', 'url', 'fancyhdr', 'setspace', 'lipsum'];

const projCache = new Map(); // path → { mtime, text }
async function readCached(p) {
  const st = await A.api.stat(p).catch(() => null); if (!st) return '';
  const c = projCache.get(p); if (c && c.mtime === st.mtime) return c.text;
  const text = (await A.api.readTextSmall(p)) || '';
  projCache.set(p, { mtime: st.mtime, text });
  return text;
}
async function projectTexts(tab) {
  const out = [];
  const open = new Map(A.tabs().filter(t => A.isText(t) && t.path).map(t => [t.path, t.model.getValue()]));
  if (!tab.path) return { texts: [{ path: '', text: tab.model.getValue() }], files: [], dir: '' };
  const dir = dirOf(tab.rootFile || tab.path);
  const walk = async (d, depth) => {
    let ents = [];
    try { ents = await A.api.readDir(d); } catch { return; }
    for (const e of ents) {
      if (e.isDir) { if (depth < 2 && !/^(\.|node_modules|build|out)/.test(e.name)) await walk(e.path, depth + 1); continue; }
      out.push(e.path);
    }
  };
  await walk(dir, 0);
  const files = out;
  const texts = [];
  for (const p of files.filter(p => /\.(tex|bib)$/i.test(p)).slice(0, 200)) texts.push({ path: p, text: open.get(p) ?? await readCached(p) });
  return { texts, files, dir };
}
function registerCompletion() {
  const { monaco } = A;
  const K = monaco.languages.CompletionItemKind;
  monaco.languages.registerCompletionItemProvider('latex', {
    triggerCharacters: ['\\', '{', ',', '/'],
    async provideCompletionItems(model, pos) {
      const tab = A.tabs().find(t => t.model === model);
      const before = model.getValueInRange({ startLineNumber: pos.lineNumber, startColumn: 1, endLineNumber: pos.lineNumber, endColumn: pos.column });
      let m;
      const range = (len) => new monaco.Range(pos.lineNumber, pos.column - len, pos.lineNumber, pos.column);
      // inside an argument: complete the current comma-separated item
      if ((m = /\\(ref|eqref|cref|Cref|autoref|pageref|nameref|vref|labelcref)\{([^}]*)$/.exec(before))) {
        const cur = m[2].split(',').pop();
        const proj = tab ? await projectTexts(tab) : { texts: [] };
        const seen = new Set(), items = [];
        for (const { path, text } of proj.texts || []) {
          if (/\.bib$/i.test(path)) continue;
          const lines = text.split('\n');
          lines.forEach((ln, i) => { for (const mm of ln.matchAll(/\\label\{([^}]+)\}/g)) if (!seen.has(mm[1])) { seen.add(mm[1]); items.push({ label: mm[1], kind: K.Reference, detail: `${base(path)}:${i + 1}`, documentation: lines.slice(Math.max(0, i - 1), i + 2).join('\n').trim(), insertText: mm[1], range: range(cur.length) }); } });
        }
        return { suggestions: items };
      }
      if ((m = /\\(?:[a-zA-Z]*cite[a-zA-Z]*|nocite)\*?(?:\[[^\]]*\]){0,2}\{([^}]*)$/.exec(before))) {
        const cur = m[1].split(',').pop().trimStart();
        const proj = tab ? await projectTexts(tab) : { texts: [] };
        const items = [];
        for (const { path, text } of (proj.texts || []).filter(t => /\.bib$/i.test(t.path))) {
          for (const e of text.matchAll(/@(\w+)\s*\{\s*([^,\s]+)\s*,([\s\S]*?)(?=\n\s*@|$)/g)) {
            if (/^(comment|string|preamble)$/i.test(e[1])) continue;
            const field = (f) => { const fm = new RegExp(`\\b${f}\\s*=\\s*[{"]([\\s\\S]*?)[}"]\\s*,?\\s*\\n`, 'i').exec(e[3]); return fm ? fm[1].replace(/[{}]/g, '').replace(/\s+/g, ' ') : ''; };
            const title = field('title'), author = field('author'), year = field('year');
            items.push({ label: { label: e[2], description: year }, kind: K.Value, detail: title, documentation: `${author}\n${title}\n${year} · ${base(path)}`, insertText: e[2], filterText: `${e[2]} ${title} ${author}`, range: range(cur.length) });
          }
        }
        if (!items.length) items.push({ label: '（没有找到 .bib 文献库）', kind: K.Text, insertText: '', range: range(0) });
        return { suggestions: items };
      }
      if ((m = /\\(includegraphics|input|include|subfile|lstinputlisting|bibliography|addbibresource)(?:\[[^\]]*\])?\{([^}]*)$/.exec(before))) {
        const cur = m[2];
        if (!tab || !tab.path) return { suggestions: [] };
        const proj = await projectTexts(tab);
        const want = { includegraphics: /\.(pdf|png|jpe?g|eps|svg)$/i, input: /\.tex$/i, include: /\.tex$/i, subfile: /\.tex$/i, lstinputlisting: /./, bibliography: /\.bib$/i, addbibresource: /\.bib$/i }[m[1]];
        const strip = ['input', 'include', 'subfile', 'bibliography'].includes(m[1]);
        const items = proj.files.filter(p => want.test(p)).map(p => {
          let rel = p.slice(proj.dir.length + 1).replace(/\\/g, '/');
          if (strip) rel = rel.replace(/\.(tex|bib)$/i, '');
          return { label: rel, kind: K.File, insertText: rel, range: range(cur.length) };
        });
        return { suggestions: items };
      }
      if ((m = /\\(begin|end)\{([^}]*)$/.exec(before))) {
        const cur = m[2];
        const after = model.getLineContent(pos.lineNumber).slice(pos.column - 1);
        const closes = after.startsWith('}');
        return { suggestions: ENVS.map(env => ({ label: env, kind: K.Module,
          insertText: m[1] === 'begin' && !closes ? `${env}}\n\t$0\n\\end{${env}}` : env, insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, range: range(cur.length) })) };
      }
      if ((m = /\\usepackage(?:\[[^\]]*\])?\{([^}]*)$/.exec(before))) {
        const cur = m[1].split(',').pop().trimStart();
        return { suggestions: PKGS.map(p => ({ label: p, kind: K.Module, insertText: p, range: range(cur.length) })) };
      }
      if ((m = /\\([a-zA-Z]*)$/.exec(before))) {
        const cur = m[1];
        const items = CMDS.map(([name, args]) => ({ label: '\\' + name, kind: K.Function, insertText: name + args, filterText: name, insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, range: range(cur.length) }));
        items.push({ label: '\\begin{…}', kind: K.Snippet, insertText: 'begin{${1:environment}}\n\t$0\n\\end{${1:environment}}', filterText: 'begin', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, range: range(cur.length) });
        for (const [lab, env] of [['figure', 'figure'], ['table', 'table'], ['equation', 'equation'], ['align', 'align'], ['itemize', 'itemize'], ['enumerate', 'enumerate']]) {
          const body = env === 'figure' ? '[t]\n\t\\centering\n\t\\includegraphics[width=\\linewidth]{$1}\n\t\\caption{$2}\n\t\\label{fig:$3}\n'
            : env === 'table' ? '[t]\n\t\\centering\n\t\\caption{$1}\n\t\\label{tab:$2}\n\t\\begin{tabular}{${3:lcc}}\n\t\t\\toprule\n\t\t$0 \\\\\\\\\n\t\t\\bottomrule\n\t\\end{tabular}\n'
              : env === 'itemize' || env === 'enumerate' ? '\n\t\\item $0\n' : '\n\t$0\n';
          items.push({ label: `\\begin{${lab}} …`, kind: K.Snippet, insertText: `begin{${env}}${body}\\end{${env}}`, filterText: lab, detail: '环境模板', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, range: range(cur.length) });
        }
        // user-defined commands in the project
        if (tab) for (const { text } of (await projectTexts(tab)).texts || []) for (const nc of text.matchAll(/\\(?:newcommand|renewcommand|DeclareMathOperator)\*?\{?\\([a-zA-Z@]+)\}?(?:\[(\d)\])?/g)) {
          const n = Number(nc[2] || 0);
          items.push({ label: '\\' + nc[1], kind: K.Variable, detail: '文档中定义的命令', insertText: nc[1] + Array.from({ length: n }, (_, k) => `{$${k + 1}}`).join(''), filterText: nc[1], insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, range: range(cur.length) });
        }
        return { suggestions: items };
      }
      return { suggestions: [] };
    },
  });
}

// ---------------------------------------------------------------- init
export function initLatex(ctx) {
  A = ctx;
  buildUi();
  fillEngines();
  registerCompletion();
  return { isTex, applyLayout, afterSave, compile: compileActive, syncToPdf, newDocument, wordCount, cleanAux, toggleDrawer: () => toggleDrawer(), stop: () => A.api.latexStop(), describeEngines: () => describeEngines(), engineInfo: () => engineInfo };
}
