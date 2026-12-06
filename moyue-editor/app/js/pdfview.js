// PDF reading & editing
//  • PDF.js viewer: text selection, links, forms, search, thumbnails, outline, annotations (highlight / ink / note / stamp)
//  • editable overlay objects (text, cover-up, replace-text, signatures) applied with pdf-lib only when saving
//  • page/file operations with pdf-lib: rotate, delete, insert, reorder, merge, split, extract, bookmarks, OCR, compression, PDF/A
import { h, $$, toast, prompt, confirmBox, form, contextMenu, basename, loadUMD, debounce, escapeHtml, formatSize } from './util.js';
import * as ops from './pdfops.js';
import * as draw from './pdfdraw.js';

const NM = 'app://moyue/node_modules/';
let pdfjs, pv, PDFLib, fontkitLib, sharedWorker = null;

// ---------------------------------------------------------------- libraries
let fontHookInstalled = false;
function installFontFailureHook() {
  if (fontHookInstalled) return;
  fontHookInstalled = true;
  const orig = console.warn.bind(console);
  console.warn = (...args) => {
    orig(...args);
    const msg = String(args[0] || '');
    if (/Failed to load font|Error during font loading|FontFallback failed/i.test(msg)) window.dispatchEvent(new CustomEvent('moyue-pdf-fontfail', { detail: msg }));
  };
}
async function ensurePdfjs() {
  if (pdfjs) return;
  pdfjs = await import(NM + 'pdfjs-dist/build/pdf.min.mjs');
  globalThis.pdfjsLib = pdfjs;
  pdfjs.GlobalWorkerOptions.workerSrc = NM + 'pdfjs-dist/build/pdf.worker.min.mjs';
  installFontFailureHook();
  pv = await import(NM + 'pdfjs-dist/web/pdf_viewer.mjs');
  if (!document.getElementById('pdfjs-css')) {
    const l = document.createElement('link');
    l.id = 'pdfjs-css'; l.rel = 'stylesheet'; l.href = NM + 'pdfjs-dist/web/pdf_viewer.css';
    document.head.append(l);
    await new Promise(r => { l.onload = r; l.onerror = r; });
  }
}
// one PDF.js worker for every document and every reload (creating a worker per load is slow)
function getWorker() {
  if (!sharedWorker || sharedWorker.destroyed) sharedWorker = new pdfjs.PDFWorker({ name: 'moyue-pdf' });
  return sharedWorker;
}
async function ensurePdfLib() {
  if (!PDFLib) { PDFLib = await import(NM + 'pdf-lib/dist/pdf-lib.esm.min.js'); ops.setPdfLib(PDFLib); draw.setPdfLib(PDFLib); }
  if (!fontkitLib) fontkitLib = await loadUMD(NM + '@pdf-lib/fontkit/dist/fontkit.umd.min.js', 'fontkit');
}
class StubL10n {
  getLanguage() { return 'zh-CN'; }
  getDirection() { return 'ltr'; }
  async get(ids, args, fallback) { return Array.isArray(ids) ? ids.map(() => fallback || '') : (fallback || ''); }
  async translate() {} async translateOnce() {} async destroy() {} pause() {} resume() {}
}

const SWATCHES = ['#000000', '#ffffff', '#e5534b', '#f0883e', '#f2cc60', '#3fb950', '#2f81f7', '#a371f7'];
const HL_SWATCHES = [['yellow', '#FFFF98'], ['green', '#53FFBC'], ['blue', '#80EBFF'], ['pink', '#FFCBE6'], ['red', '#FF4F5F']];
const PREFERRED_FONTS = /^(微软雅黑|Microsoft YaHei|黑体|SimHei|等线|DengXian|宋体|SimSun|思源黑体|Source Han Sans|Noto Sans CJK SC|Noto Sans SC|文泉驛正黑|WenQuanYi)/i;
const POS_KEY = 'moyue.pdfpos';
const MAX_UNDO_BYTES = 400 * 1024 * 1024;

function parseRanges(str, count) {
  const out = new Set();
  for (const part of String(str).split(/[,，\s]+/).filter(Boolean)) {
    const m = /^(\d+)?\s*[-~]\s*(\d+)?$/.exec(part);
    if (m) { const a = Math.max(1, Number(m[1] || 1)), b = Math.min(count, Number(m[2] || count)); for (let i = a; i <= b; i++) out.add(i - 1); }
    else if (/^\d+$/.test(part)) { const n = Number(part); if (n >= 1 && n <= count) out.add(n - 1); }
  }
  return [...out].sort((a, b) => a - b);
}
const rangesText = (idx) => { const r = []; let s = null, p = null; for (const i of idx) { if (s === null) { s = p = i; } else if (i === p + 1) p = i; else { r.push(s === p ? `${s + 1}` : `${s + 1}-${p + 1}`); s = p = i; } } if (s !== null) r.push(s === p ? `${s + 1}` : `${s + 1}-${p + 1}`); return r.join(','); };
const fontFaces = new Map();
async function cssFontFor(path, api) {
  if (!path) return "'Microsoft YaHei', sans-serif";
  if (fontFaces.has(path)) return fontFaces.get(path);
  const fam = 'moyue-f' + fontFaces.size;
  // the installed family name is a fallback when the browser refuses the raw font file (e.g. some .ttc)
  const label = (cssFontFor.labels && cssFontFor.labels.get(path)) || '';
  fontFaces.set(path, `'${fam}'${label ? `, '${label.replace(/'/g, '')}'` : ''}, 'Microsoft YaHei', sans-serif`);
  try { const url = await api.mediaUrl(path); const ff = new FontFace(fam, `url("${url}")`); document.fonts.add(await ff.load()); } catch (e) { console.warn('font face', e); }
  return fontFaces.get(path);
}

export class PdfView {
  constructor(tab, ctx) {
    this.tab = tab; this.ctx = ctx;
    this.tool = 'select';
    this.history = []; this.redoStack = [];
    this.objects = []; this.objSeq = 1; this.selected = null;
    this.annotDirty = false; this.editorCanUndo = false; this.editorCanRedo = false;
    this.colors = { text: '#000000', note: '#e5534b', ink: '#e5534b', cover: '#ffffff', highlight: '#FFFF98', replace: '#000000' };
    this.sizes = { text: 14, note: 14, ink: 2, replace: 12 };
    this.textStyle = { bold: false, align: 'left', underline: false };
    this.font = null;
    this.sideMode = 'thumbs';
    this.selPages = new Set();
    this.colorMode = 'normal';
    this.el = h('div', { class: 'view pdf-view' });
    this.buildUi();
  }

  // ============================================================ UI
  buildUi() {
    const tb = (label, title, fn, cls = '') => h('button', { class: 'tbtn ' + cls, title, onclick: fn }, label);
    this.pageInput = h('input', { class: 'pdf-page-input', value: '1', onkeydown: (e) => { if (e.key === 'Enter') { this.viewer.currentPageNumber = Math.max(1, Math.min(this.pdfDoc.numPages, Number(e.target.value) || 1)); e.target.blur(); } } });
    this.pageCount = h('span', { class: 'muted' }, '/ 0');
    this.scaleSel = h('select', { class: 'pdf-scale', onchange: (e) => { this.viewer.currentScaleValue = e.target.value; } },
      ...[['auto', '自动'], ['page-fit', '整页'], ['page-width', '适合宽度'], ['0.5', '50%'], ['0.75', '75%'], ['1', '100%'], ['1.25', '125%'], ['1.5', '150%'], ['2', '200%'], ['3', '300%'], ['4', '400%']]
        .map(([v, l]) => h('option', { value: v }, l)), h('option', { value: 'custom', hidden: true }, ''));
    this.undoBtn = tb('↶', '撤销 (Ctrl+Z)', () => this.undo());
    this.redoBtn = tb('↷', '重做 (Ctrl+Y)', () => this.redo());
    const TOOLS = [
      ['select', '↖', '选择/阅读：选中文字、点击链接、填写表单、选中并编辑已添加的对象 (V)'],
      ['hand', '✋', '抓手：拖动平移页面（任何工具下按住空格也可） (Space)'],
      ['highlight', '▍高亮', '高亮：拖选文字，或在空白处自由涂抹 (H)'],
      ['ink', '✎ 画笔', '手绘画笔 (D)'],
      ['text', 'T 文字', '添加文字：点击放置，可随时选中移动/修改，保存时写入页面（嵌入字体）(T)'],
      ['replace', 'A→B 替换', '替换文字：框选原文字，自动用背景色遮盖并在原处写新文字 (R)'],
      ['note', '▤ 批注', '可移动的文本框批注（标准 PDF 注释）(N)'],
      ['cover', '▭ 遮盖', '拖出矩形遮盖原有内容（默认白色，可改色）(W)'],
      ['image', '▧ 图片', '插入图片 (I)'],
      ['sign', '✍ 签名', '手写签名：绘制、保存常用签名并放到页面上 (S)'],
    ];
    this.toolBtns = {};
    const toolGroup = h('div', { class: 'tgroup tools' }, ...TOOLS.map(([id, label, title]) => (this.toolBtns[id] = tb(label, title, () => this.setTool(id), 'tool'))));
    this.swatchBox = h('div', { class: 'tgroup swatches' });
    this.sizeSel = h('select', { class: 'pdf-size', title: '字号 / 粗细', onchange: (e) => this.setSize(Number(e.target.value)) });
    this.fontSel = h('select', { class: 'pdf-font', title: '文字使用的字体（会嵌入 PDF）' });
    this.boldBtn = tb('B', '加粗', () => this.setTextStyle('bold', !this.curStyle().bold), 'style-btn bold');
    this.ulBtn = tb('U', '下划线', () => this.setTextStyle('underline', !this.curStyle().underline), 'style-btn ul');
    this.alignBtn = tb('≡', '对齐：左 / 中 / 右', () => { const a = this.curStyle().align || 'left'; this.setTextStyle('align', { left: 'center', center: 'right', right: 'left' }[a]); }, 'style-btn');
    this.textOpts = h('div', { class: 'tgroup' }, this.fontSel, this.boldBtn, this.ulBtn, this.alignBtn);
    this.optGroup = h('div', { class: 'tgroup opts' }, this.swatchBox, this.textOpts, this.sizeSel);

    this.toolbar = h('div', { class: 'pdf-toolbar' },
      h('div', { class: 'tgroup' },
        tb('☰', '侧边栏：缩略图 / 目录 / 搜索 (F4)', () => (this.toggleSide ? this.toggleSide() : this.el.classList.toggle('no-side'))),
        tb('‹', '上一页', () => this.viewer.previousPage()), this.pageInput, this.pageCount, tb('›', '下一页', () => this.viewer.nextPage())),
      h('div', { class: 'tgroup' },
        tb('−', '缩小 (Ctrl+-)', () => this.zoom(-1)), this.scaleSel, tb('+', '放大 (Ctrl+=)', () => this.zoom(1)),
        tb('⟳', '旋转视图（不修改文件）', () => { this.viewer.pagesRotation = (this.viewer.pagesRotation + 90) % 360; this.thumbCache = new Map(); this.buildThumbs(); }),
        (this.viewBtn = tb('视图 ▾', '单页/连续/双页、夜间/护眼、字体兼容模式', (e) => this.viewMenu(e.currentTarget))),
        tb('ⓘ', '文档信息与字体列表', () => this.showDocInfo())),
      toolGroup, this.optGroup,
      h('div', { class: 'tgroup' }, this.undoBtn, this.redoBtn,
        tb('页面 ▾', '页面操作：旋转、删除、插入、移动、合并、页码、水印…（缩略图可多选）', (e) => this.pageMenu(e.currentTarget)),
        tb('文件 ▾', '导出、拆分、提取、OCR、压缩、PDF/A、打印', (e) => this.fileMenu(e.currentTarget))),
    );
    this.banner = h('div', { class: 'pdf-banner', style: { display: 'none' } });
    this.fitToolbarSoon = debounce(() => this.fitToolbar(), 60);
    new ResizeObserver(() => this.fitToolbarSoon()).observe(this.toolbar);

    this.thumbBox = h('div', { class: 'pdf-thumbs', tabindex: '0' });
    this.outlineBox = h('div', { class: 'pdf-outline', style: { display: 'none' } });
    this.searchBox = h('div', { class: 'pdf-searchpanel', style: { display: 'none' } });
    const sideTab = (id, label) => h('button', { class: 'side-tab' + (id === this.sideMode ? ' on' : ''), 'data-id': id, onclick: () => this.setSide(id) }, label);
    this.side = h('div', { class: 'pdf-side' }, h('div', { class: 'side-tabs' }, sideTab('thumbs', '缩略图'), sideTab('outline', '书签'), sideTab('search', '搜索')), this.thumbBox, this.outlineBox, this.searchBox);
    this.buildSearchPanel();
    this.viewerDiv = h('div', { class: 'pdfViewer' });
    this.container = h('div', { class: 'pdf-container', tabindex: '0' }, this.viewerDiv);
    this.main = h('div', { class: 'pdf-main' }, this.container);
    this.el.append(this.toolbar, this.banner, h('div', { class: 'pdf-body' }, this.side, this.main));
    this.renderToolOptions();
    this.runHooks('ui');

    this.container.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      this.viewer.updateScale({ steps: e.deltaY < 0 ? 1 : -1, origin: [e.clientX, e.clientY] });
    }, { passive: false });
    this.container.addEventListener('pointerdown', (e) => this.onPointerDown(e), true);
    this.container.addEventListener('scroll', debounce(() => this.savePosition(), 400), { passive: true });
    this.el.addEventListener('keydown', (e) => this.onKey(e));
    this.el.addEventListener('keyup', (e) => { if (e.key === ' ' && this.spaceHand) { this.spaceHand = false; this.container.classList.remove('hand'); } });
    this.container.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.pdf-obj')) return;
      const page = e.target.closest('.page'); if (!page || window.getSelection().toString()) return;
      e.preventDefault();
      this.viewer.currentPageNumber = Number(page.dataset.pageNumber);
      this.pageMenu(null, e.clientX, e.clientY);
    });
  }
  setSide(id) {
    this.sideMode = id;
    if (this.el.classList.contains('no-side')) this.el.classList.remove('no-side');
    this.side.querySelectorAll('.side-tab').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    this.thumbBox.style.display = id === 'thumbs' ? '' : 'none';
    this.outlineBox.style.display = id === 'outline' ? '' : 'none';
    this.searchBox.style.display = id === 'search' ? '' : 'none';
    if (id === 'search') setTimeout(() => this.sInput.focus(), 0);
  }
  curStyle() { const o = this.selectedObj(); return o && o.type === 'text' ? o : this.textStyle; }
  renderToolOptions() {
    const o = this.selectedObj();
    const t = o ? (o.type === 'text' ? 'text' : o.type) : this.tool;
    const showColor = ['text', 'note', 'ink', 'cover', 'highlight', 'replace'].includes(t);
    this.optGroup.style.display = showColor ? '' : 'none';
    this.swatchBox.innerHTML = '';
    const pal = t === 'highlight' ? HL_SWATCHES.map(x => x[1]) : SWATCHES;
    const cur = o ? o.color : this.colors[t];
    for (const c of pal) this.swatchBox.append(h('button', { class: 'swatch' + (cur && cur.toLowerCase() === c.toLowerCase() ? ' on' : ''), style: { background: c }, title: c, onclick: () => this.setColor(c) }));
    if (t !== 'highlight') this.swatchBox.append(h('input', { type: 'color', class: 'swatch-custom', title: '自定义颜色', value: cur || '#000000', onchange: (e) => this.setColor(e.target.value) }));
    this.sizeSel.style.display = ['text', 'note', 'ink', 'replace'].includes(t) ? '' : 'none';
    this.sizeSel.innerHTML = '';
    const sizes = t === 'ink' ? [1, 2, 3, 4, 6, 8, 12, 16, 20] : [6, 7, 8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72];
    const curSize = o && o.type === 'text' ? o.size : this.sizes[t];
    if (curSize && !sizes.includes(curSize)) { sizes.push(curSize); sizes.sort((a, b) => a - b); }
    for (const s of sizes) { const op = h('option', { value: s }, t === 'ink' ? `${s} px` : `${s} pt`); if (s === curSize) op.selected = true; this.sizeSel.append(op); }
    this.textOpts.style.display = ['text', 'replace'].includes(t) ? '' : 'none';
    const st = this.curStyle();
    this.boldBtn.classList.toggle('on', !!st.bold); this.ulBtn.classList.toggle('on', !!st.underline);
    this.alignBtn.textContent = { left: '⇤', center: '↔', right: '⇥' }[st.align || 'left'];
    if (o && o.type === 'text' && o.font) this.fontSel.value = o.font;
  }
  setColor(c) {
    const o = this.selectedObj();
    if (o && (o.type === 'text' || o.type === 'cover')) { this.pushObjHistory(); o.color = c; this.renderObjects(); this.markDirty(); }
    else { this.colors[this.tool] = c; this.applyParams(); }
    this.renderToolOptions();
  }
  setSize(s) {
    const o = this.selectedObj();
    if (o && o.type === 'text') { this.pushObjHistory(); o.size = s; this.renderObjects(); this.markDirty(); }
    else { this.sizes[this.tool] = s; this.applyParams(); }
  }
  setTextStyle(k, v) {
    const o = this.selectedObj();
    if (o && o.type === 'text') { this.pushObjHistory(); o[k] = v; this.renderObjects(); this.markDirty(); }
    else this.textStyle[k] = v;
    this.renderToolOptions();
  }
  viewMenu(anchor) {
    const r = anchor.getBoundingClientRect();
    const SM = pv.ScrollMode, SP = pv.SpreadMode;
    contextMenu(r.left, r.bottom + 2, [
      { label: (this.viewer.scrollMode === SM.VERTICAL ? '✓ ' : '') + '连续滚动', action: () => { this.viewer.scrollMode = SM.VERTICAL; } },
      { label: (this.viewer.scrollMode === SM.PAGE ? '✓ ' : '') + '单页翻页', action: () => { this.viewer.scrollMode = SM.PAGE; } },
      { label: (this.viewer.scrollMode === SM.WRAPPED ? '✓ ' : '') + '平铺', action: () => { this.viewer.scrollMode = SM.WRAPPED; } },
      { label: (this.viewer.spreadMode === SP.ODD ? '✓ ' : '') + '双页（奇数页在左）', action: () => { this.viewer.spreadMode = this.viewer.spreadMode === SP.ODD ? SP.NONE : SP.ODD; } },
      { sep: true },
      { label: (this.colorMode === 'normal' ? '✓ ' : '') + '原色', action: () => this.setColorMode('normal') },
      { label: (this.colorMode === 'night' ? '✓ ' : '') + '夜间（文字反色，图片保持原色）', action: () => this.setColorMode('night') },
      { label: (this.colorMode === 'sepia' ? '✓ ' : '') + '护眼（米黄底色）', action: () => this.setColorMode('sepia') },
      { sep: true },
      { label: (this.compatFonts ? '✓ ' : '') + '字体兼容模式（按字形轮廓绘制）', action: () => this.setCompatFonts(!this.compatFonts) },
    ]);
  }

  // ============================================================ loading
  async load() {
    await ensurePdfjs();
    this.makeViewer();
    this.onFontFail = (ev) => {
      const m = /'g_(d\d+)_/.exec(ev.detail || '');
      if (!this.loadingTask || (m && m[1] !== this.loadingTask.docId)) return;
      if (this.compatFonts || this.autoCompatDone || !this.pdfDoc) return;
      if (this.el.style.display === 'none') { this.compatPending = true; return; }
      this.autoCompatDone = true;
      clearTimeout(this.fontFailTimer);
      this.fontFailTimer = setTimeout(() => this.setCompatFonts(true, true), 300);
    };
    window.addEventListener('moyue-pdf-fontfail', this.onFontFail);
    const st = await this.ctx.api.stat(this.tab.path);
    this.tab.mtime = st.mtime;
    this.fileSize = st.size;
    if (st.size > 12 * 1024 * 1024) {
      // big file: stream with HTTP range requests, only the pages being viewed are fetched
      this.url = await this.ctx.api.mediaUrl(this.tab.path);
      await this.open({ url: this.url });
    } else {
      const { data } = await this.ctx.api.readBinary(this.tab.path);
      await this.open({ data });
    }
    this.initFonts();
  }
  makeViewer() {
    const old = this.viewer;
    this.eventBus = new pv.EventBus();
    this.linkService = new pv.PDFLinkService({ eventBus: this.eventBus, externalLinkTarget: pv.LinkTarget.BLANK, externalLinkRel: 'noopener noreferrer' });
    this.findController = new pv.PDFFindController({ eventBus: this.eventBus, linkService: this.linkService, updateMatchesCountOnProgress: true });
    const pageColors = this.colorMode === 'night' ? { background: '#1e1f22', foreground: '#d7dae0' } : this.colorMode === 'sepia' ? { background: '#f4ecd8', foreground: '#3b2f22' } : null;
    if (old) { try { old.setDocument(null); } catch { /* ignore */ } this.viewerDiv.innerHTML = ''; }
    this.viewer = new pv.PDFViewer({
      container: this.container, viewer: this.viewerDiv, eventBus: this.eventBus, linkService: this.linkService,
      findController: this.findController, l10n: new StubL10n(), pageColors,
      annotationEditorMode: pdfjs.AnnotationEditorType.NONE,
      annotationEditorHighlightColors: HL_SWATCHES.map(([n, c]) => `${n}=${c}`).join(','),
      imageResourcesPath: NM + 'pdfjs-dist/web/images/', maxCanvasPixels: 2 ** 25, enableAutoLinking: true,
    });
    this.linkService.setViewer(this.viewer);
    const bus = this.eventBus;
    bus.on('pagesinit', () => this.onPagesInit());
    bus.on('pagechanging', ({ pageNumber }) => { this.pageInput.value = pageNumber; this.markThumb(pageNumber); this.ctx.updateStatus(); });
    bus.on('scalechanging', ({ presetValue, scale }) => {
      const v = presetValue || String(scale);
      if ([...this.scaleSel.options].some(o => o.value === v && !o.hidden)) this.scaleSel.value = v;
      else { const c = this.scaleSel.querySelector('option[value=custom]'); c.textContent = Math.round(scale * 100) + '%'; this.scaleSel.value = 'custom'; }
      this.ctx.updateStatus(); this.savePosition();
    });
    bus.on('pagerendered', ({ pageNumber }) => { this.renderObjects(pageNumber); this.runHooks('rendered', pageNumber); });
    bus.on('rotationchanging', () => setTimeout(() => this.renderObjects(), 50));
    bus.on('updatefindmatchescount', ({ matchesCount }) => this.showFindCount(matchesCount));
    bus.on('updatefindcontrolstate', ({ state, matchesCount }) => { if (state === 1) this.findCount.textContent = '无结果'; else if (matchesCount) this.showFindCount(matchesCount); });
    bus.on('editingstateschanged', ({ details }) => { this.editorCanUndo = !!details.hasSomethingToUndo; this.editorCanRedo = !!details.hasSomethingToRedo; this.updateUndoButtons(); });
    bus.on('annotationeditormodechanged', ({ mode }) => {
      if (this.pendingCreate && mode === pdfjs.AnnotationEditorType.STAMP) { this.pendingCreate = false; setTimeout(() => this.eventBus.dispatch('switchannotationeditorparams', { source: this, type: pdfjs.AnnotationEditorParamsType.CREATE }), 50); }
      this.applyParams();
    });
  }

  async open(src, restore, openOpts = {}) {
    this.passwordCancelled = false;
    const params = {
      password: this.password, worker: getWorker(),
      cMapUrl: NM + 'pdfjs-dist/cmaps/', cMapPacked: true, standardFontDataUrl: NM + 'pdfjs-dist/standard_fonts/',
      wasmUrl: NM + 'pdfjs-dist/wasm/', iccUrl: NM + 'pdfjs-dist/iccs/', enableXfa: true,
      useSystemFonts: true, disableFontFace: !!this.compatFonts, fontExtraProperties: true, isEvalSupported: true,
    };
    if (src.url) Object.assign(params, { url: src.url, rangeChunkSize: 1 << 20, disableAutoFetch: true, disableStream: true });
    else { params.data = src.data.slice(); this.bytes = src.data; }
    const task = pdfjs.getDocument(params);
    task.onPassword = async (update, reason) => {
      const pw = await prompt(reason === pdfjs.PasswordResponses.INCORRECT_PASSWORD ? '密码错误，请重新输入' : `“${basename(this.tab.path)}” 受密码保护`, '', { password: true, placeholder: '输入打开密码' });
      if (pw == null) { this.passwordCancelled = true; task.destroy(); } else { this.password = pw; update(pw); }
    };
    let doc;
    try { doc = await task.promise; }
    catch (e) { if (this.passwordCancelled) { const err = new Error('cancelled'); err.name = 'PasswordCancelled'; throw err; } throw e; }
    const oldTask = this.loadingTask;
    this.loadingTask = task;
    this.pdfDoc = doc;
    if (!src.url) this.url = null;
    if (src.url) this.bytes = null;
    this.restore = restore || null;
    this.annotDirty = false;
    doc.annotationStorage.onSetModified = () => { this.annotDirty = true; this.ctx.setDirty(this.tab, true); };
    this.viewer.setDocument(doc);
    this.linkService.setDocument(doc, null);
    this.pageCount.textContent = '/ ' + doc.numPages;
    // destroy the previous document a little later: the viewer may still be finishing requests for it
    if (oldTask) setTimeout(() => oldTask.destroy(), 3000);
    this.pageTexts = null;
    this.buildThumbs(openOpts.thumbMap || null);
    this.loadOutline();
    this.updateUndoButtons();
    this.inspectDoc();
    this.runHooks('open', doc);
  }
  async baseBytes() {
    if (!this.bytes) this.bytes = await this.pdfDoc.getData();
    return this.bytes.slice();
  }
  async inspectDoc() {
    const doc = this.pdfDoc;
    const notes = [];
    try {
      const { info } = await doc.getMetadata();
      this.encrypted = !!(info && info.EncryptFilterName);
      this.info = info || {};
    } catch { this.encrypted = false; }
    this.sigFields = [];
    // signature widgets (getFieldObjects skips signature fields, so read the page annotations; scan at most 60 pages)
    try {
      const info = this.info || {};
      if (info.IsAcroFormPresent || info.IsSignaturesPresent) {
        for (let i = 1; i <= Math.min(doc.numPages, 60); i++) {
          if (doc !== this.pdfDoc) return;
          const annots = await (await doc.getPage(i)).getAnnotations();
          for (const a of annots) if (a.fieldType === 'Sig') this.sigFields.push({ name: a.fieldName || '签名', page: i - 1, signed: !!a.fieldValue });
        }
      }
    } catch { /* no form */ }
    if (this.encrypted) notes.push(`🔒 此 PDF 已加密（${escapeHtml(this.info.EncryptFilterName || '')}）：高亮、画笔、批注、签名图片可用并会保持加密保存；添加文字、遮盖、替换文字与页面操作需要先解除加密。`);
    if (this.sigFields.length) notes.push(`✒ 此文件包含 ${this.sigFields.length} 个签名域（已签 ${this.sigFields.filter(x => x.signed).length} 个）（${this.sigFields.map(s => escapeHtml(s.name)).join('、')}）。仅添加批注会以增量方式保存；使用文字/遮盖/页面操作会重写文件，已有签名将失效。签名的密码学有效性未验证。`);
    this.banner.innerHTML = notes.map(n => `<div>${n}</div>`).join('');
    this.banner.style.display = notes.length ? '' : 'none';
    this.ctx.updateStatus();
  }

  onPagesInit() {
    const r = this.restore || (!this.positionRestored && this.loadPosition());
    this.positionRestored = true;
    if (r) {
      this.viewer.pagesRotation = r.rotation || 0;
      this.viewer.currentScaleValue = r.scale || 'auto';
      if (r.scrollMode != null) this.viewer.scrollMode = r.scrollMode;
      if (r.spreadMode != null) this.viewer.spreadMode = r.spreadMode;
      requestAnimationFrame(() => {
        if (r.top != null) { this.container.scrollTop = r.top; this.container.scrollLeft = r.left || 0; }
        else if (r.page) { this.viewer.currentPageNumber = Math.min(r.page, this.pdfDoc.numPages); if (r.offset) this.container.scrollTop += r.offset * this.viewer.currentScale; }
      });
      if (!this.restore && r.page > 1) toast(`已回到上次阅读位置：第 ${r.page} 页`);
      this.restore = null;
    } else this.viewer.currentScaleValue = 'auto';
    if (this.pendingPage) { const pnum = this.pendingPage; this.pendingPage = null; requestAnimationFrame(() => { try { this.viewer.currentPageNumber = Math.min(pnum, this.pdfDoc.numPages); } catch { /* ignore */ } }); }
    if (this.tool !== 'select') { const t = this.tool; this.tool = 'select'; setTimeout(() => this.setTool(t), 30); }
    this.ctx.updateStatus();
    this.runHooks('pagesinit');
  }
  position() {
    return { scale: this.viewer.currentScaleValue, rotation: this.viewer.pagesRotation, top: this.container.scrollTop, left: this.container.scrollLeft, scrollMode: this.viewer.scrollMode, spreadMode: this.viewer.spreadMode };
  }
  // per-file reading position memory
  savePosition() {
    if (!this.pdfDoc || !this.tab.path) return;
    const pageNum = this.viewer.currentPageNumber;
    const pv0 = this.viewer.getPageView(pageNum - 1);
    const offset = pv0 && pv0.div ? (this.container.scrollTop - pv0.div.offsetTop) / this.viewer.currentScale : 0;
    let all = {}; try { all = JSON.parse(localStorage.getItem(POS_KEY) || '{}'); } catch { /* ignore */ }
    all[this.tab.path.toLowerCase()] = { page: pageNum, offset, scale: this.viewer.currentScaleValue, rotation: this.viewer.pagesRotation, scrollMode: this.viewer.scrollMode, spreadMode: this.viewer.spreadMode, side: this.el.classList.contains('no-side') ? 0 : 1, t: Date.now() };
    const keys = Object.keys(all);
    if (keys.length > 300) keys.sort((a, b) => all[a].t - all[b].t).slice(0, keys.length - 300).forEach(k => delete all[k]);
    try { localStorage.setItem(POS_KEY, JSON.stringify(all)); } catch { /* ignore */ }
  }
  loadPosition() {
    try {
      const p = JSON.parse(localStorage.getItem(POS_KEY) || '{}')[this.tab.path.toLowerCase()];
      if (p && p.side === 0) this.el.classList.add('no-side');
      return p || null;
    } catch { return null; }
  }

  // ============================================================ thumbnails (multi-select, drag to reorder, cached)
  buildThumbs(mapping) {
    if (this.thumbObserver) this.thumbObserver.disconnect();
    const oldCache = this.thumbCache || new Map();
    this.thumbCache = new Map();
    this.thumbBox.innerHTML = '';
    const n = this.pdfDoc.numPages;
    this.thumbObserver = new IntersectionObserver((entries) => { for (const en of entries) if (en.isIntersecting) this.renderThumb(en.target); }, { root: this.thumbBox, rootMargin: '300px' });
    this.selPages = new Set([...this.selPages].filter(i => i < n));
    for (let i = 1; i <= n; i++) {
      const cv = h('canvas', { class: 'thumb-canvas' });
      const t = h('div', { class: 'thumb' + (this.selPages.has(i - 1) ? ' sel' : ''), 'data-page': i, draggable: 'true', title: `第 ${i} 页（Ctrl/Shift 多选，拖动调整顺序，右键操作）`,
        onclick: (e) => this.thumbClick(i - 1, e),
        oncontextmenu: (e) => { e.preventDefault(); if (!this.selPages.has(i - 1)) this.selectPages([i - 1]); this.viewer.currentPageNumber = i; this.pageMenu(null, e.clientX, e.clientY); },
        ondragstart: (e) => { if (!this.selPages.has(i - 1)) this.selectPages([i - 1]); e.dataTransfer.setData('moyue/page', String(i)); e.dataTransfer.effectAllowed = 'move'; },
        ondragover: (e) => { if ([...e.dataTransfer.types].includes('moyue/page')) { e.preventDefault(); t.classList.add('drop'); } },
        ondragleave: () => t.classList.remove('drop'),
        ondrop: (e) => { t.classList.remove('drop'); if (e.dataTransfer.getData('moyue/page')) { e.preventDefault(); this.movePages([...this.selPages], i - 1); } },
      }, h('div', { class: 'thumb-img' }, cv), h('div', { class: 'thumb-num' }, String(i)));
      // reuse the old rendering when the page itself did not change
      const from = mapping ? mapping(i - 1) : null;
      if (from != null && from >= 0 && oldCache.has(from)) {
        const old = oldCache.get(from);
        cv.width = old.width; cv.height = old.height; cv.style.cssText = old.style.cssText;
        cv.getContext('2d').drawImage(old, 0, 0);
        t.dataset.rendered = '1';
        this.thumbCache.set(i - 1, cv);
      }
      this.thumbBox.append(t);
      this.thumbObserver.observe(t);
    }
    this.markThumb(this.viewer.currentPageNumber || 1);
  }
  thumbClick(idx, e) {
    if (e.shiftKey && this.lastSel != null) {
      const [a, b] = [Math.min(this.lastSel, idx), Math.max(this.lastSel, idx)];
      const s = (e.ctrlKey || e.metaKey) ? new Set(this.selPages) : new Set();
      for (let i = a; i <= b; i++) s.add(i);
      this.selectPages([...s], true);
    } else if (e.ctrlKey || e.metaKey) {
      const s = new Set(this.selPages); if (s.has(idx)) s.delete(idx); else s.add(idx);
      this.lastSel = idx; this.selectPages([...s], true);
    } else { this.lastSel = idx; this.selectPages([idx]); this.viewer.currentPageNumber = idx + 1; }
  }
  selectPages(list, keepLast) {
    this.selPages = new Set(list);
    if (!keepLast) this.lastSel = list[0];
    this.thumbBox.querySelectorAll('.thumb').forEach(t => t.classList.toggle('sel', this.selPages.has(Number(t.dataset.page) - 1)));
    this.ctx.updateStatus();
  }
  targetPages() {
    if (this.selPages.size > 1) return [...this.selPages].sort((a, b) => a - b);
    return [this.viewer.currentPageNumber - 1];
  }
  async renderThumb(t) {
    if (t.dataset.rendered) return;
    t.dataset.rendered = '1';
    const doc = this.pdfDoc;
    try {
      const idx = Number(t.dataset.page) - 1;
      const page = await doc.getPage(idx + 1);
      const rot = (page.rotate + (this.viewer.pagesRotation || 0)) % 360;
      const vp1 = page.getViewport({ scale: 1, rotation: rot });
      const scale = (150 * devicePixelRatio) / vp1.width;
      const vp = page.getViewport({ scale, rotation: rot });
      const cv = t.querySelector('canvas');
      cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
      cv.style.width = '150px'; cv.style.height = Math.floor(vp.height / devicePixelRatio) + 'px';
      if (doc !== this.pdfDoc) return;
      await page.render({ canvas: cv, canvasContext: cv.getContext('2d'), viewport: vp, annotationMode: pdfjs.AnnotationMode.ENABLE_FORMS }).promise;
      this.thumbCache.set(idx, cv);
    } catch (e) { if (doc === this.pdfDoc) t.dataset.rendered = ''; }
  }
  markThumb(n) {
    const prev = this.thumbBox.querySelector('.thumb.on'); if (prev) prev.classList.remove('on');
    const cur = this.thumbBox.querySelector(`.thumb[data-page="${n}"]`);
    if (cur) { cur.classList.add('on'); if (this.sideMode === 'thumbs') cur.scrollIntoView({ block: 'nearest' }); }
  }

  // ============================================================ bookmarks (editable)
  async loadOutline() {
    this.outline = await ops.readOutline(this.pdfDoc);
    this.renderOutline();
  }
  renderOutline() {
    const box = this.outlineBox;
    box.innerHTML = '';
    const bar = h('div', { class: 'ol-toolbar' },
      h('button', { class: 'tbtn small', title: '在当前页添加书签', onclick: () => this.addBookmark() }, '＋ 添加'),
      h('button', { class: 'tbtn small', title: '展开全部', onclick: () => { box.querySelectorAll('.ol-group .ol-group').forEach(g => { g.style.display = ''; }); box.querySelectorAll('.ol-item').forEach(r => r.classList.add('open')); } }, '展开'),
      h('button', { class: 'tbtn small', title: '折叠全部', onclick: () => { box.querySelectorAll('.ol-group .ol-group').forEach(g => { g.style.display = 'none'; }); box.querySelectorAll('.ol-item').forEach(r => r.classList.remove('open')); } }, '折叠'));
    box.append(bar);
    if (!this.outline.length) { box.append(h('div', { class: 'muted pad' }, '此文档没有书签。可点“添加”在当前页创建，或右键缩略图。')); return; }
    const build = (items, depth, parent) => {
      const g = h('div', { class: 'ol-group' });
      items.forEach((it, idx) => {
        const kids = it.children && it.children.length ? build(it.children, depth + 1, it) : null;
        if (kids && depth > 0 && !it.open) kids.style.display = 'none';
        const row = h('div', { class: 'ol-item' + (kids && (depth === 0 || it.open) ? ' open' : ''), style: { paddingLeft: (6 + depth * 14) + 'px' }, title: `${it.title}${it.page != null ? ` · 第 ${it.page + 1} 页` : ''}` },
          h('span', { class: 'ol-twisty', onclick: (e) => { e.stopPropagation(); if (kids) { kids.style.display = kids.style.display === 'none' ? '' : 'none'; row.classList.toggle('open'); } } }, kids ? '›' : ''),
          h('span', { class: 'ol-title', style: { fontWeight: it.bold ? '600' : '', fontStyle: it.italic ? 'italic' : '' } }, it.title),
          it.page != null ? h('span', { class: 'ol-page' }, String(it.page + 1)) : null);
        row.addEventListener('click', () => { if (this.gotoOutline) return this.gotoOutline(it); if (it.page != null) this.viewer.currentPageNumber = it.page + 1; else if (it.url) this.ctx.api.openExternal(it.url); });
        row.addEventListener('dblclick', () => this.renameBookmark(it));
        row.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          const list = parent ? parent.children : this.outline;
          contextMenu(e.clientX, e.clientY, [
            { label: '重命名…', action: () => this.renameBookmark(it) },
            { label: '设为当前页', action: () => this.editOutline(() => { it.page = this.viewer.currentPageNumber - 1; it.top = null; }) },
            { label: '在其下添加子书签（当前页）', action: () => this.addBookmark(it) },
            { label: '上移', disabled: idx === 0, action: () => this.editOutline(() => { list.splice(idx - 1, 0, list.splice(idx, 1)[0]); }) },
            { label: '下移', disabled: idx === list.length - 1, action: () => this.editOutline(() => { list.splice(idx + 1, 0, list.splice(idx, 1)[0]); }) },
            { label: '升级（移到上一层）', disabled: !parent, action: () => this.editOutline(() => { list.splice(idx, 1); const pl = this.parentList(parent) || this.outline; pl.splice(pl.indexOf(parent) + 1, 0, it); }) },
            { label: '降级（成为上一项的子项）', disabled: idx === 0, action: () => this.editOutline(() => { list.splice(idx, 1); (list[idx - 1].children ||= []).push(it); list[idx - 1].open = true; }) },
            { label: '删除', action: () => this.editOutline(() => { list.splice(idx, 1, ...(it.children || [])); }) },
          ]);
        });
        g.append(row); if (kids) g.append(kids);
      });
      return g;
    };
    box.append(build(this.outline, 0, null));
  }
  parentList(node, list = this.outline) { for (const it of list) { if ((it.children || []).includes(node)) return list; const r = this.parentList(node, it.children || []); if (r) return r; } return null; }
  async addBookmark(parent) {
    const page = this.viewer.currentPageNumber - 1;
    let guess = '';
    try { const tc = await (await this.pdfDoc.getPage(page + 1)).getTextContent(); guess = (tc.items.find(i => i.str.trim().length > 3) || {}).str || ''; } catch { /* ignore */ }
    const title = await prompt('添加书签', guess.trim().slice(0, 60) || `第 ${page + 1} 页`, { hint: `指向第 ${page + 1} 页` });
    if (!title) return;
    this.editOutline(() => { const it = { title, page, children: [], open: true }; if (parent) { (parent.children ||= []).push(it); parent.open = true; } else this.outline.push(it); });
  }
  async renameBookmark(it) {
    const t = await prompt('重命名书签', it.title);
    if (t && t !== it.title) this.editOutline(() => { it.title = t; });
  }
  editOutline(fn) {
    if (this.encrypted) return toast('加密 PDF 不能修改书签', 'warn');
    fn();
    this.renderOutline();
    const outline = this.outline;
    this.pdfOp((doc) => { ops.writeOutline(doc, outline); return { keepOutline: true }; }, { keepThumbs: true });
  }

  // ============================================================ search panel (case / whole word / regex, result list)
  buildSearchPanel() {
    this.sInput = h('input', { class: 'pdf-search', placeholder: '搜索 PDF（Enter）', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); if (e.shiftKey) this.stepResult(-1); else if (this.sLastQuery === this.sInput.value && this.sResults && this.sResults.length) this.stepResult(1); else this.runSearch(); } else if (e.key === 'Escape') this.clearSearch(); } });
    const opt = (label, title) => h('button', { class: 'opt', title, onclick: (e) => { e.currentTarget.classList.toggle('on'); if (this.sInput.value) this.runSearch(); } }, label);
    this.sCase = opt('Aa', '区分大小写'); this.sWord = opt('ab|', '全字匹配'); this.sRegex = opt('.*', '正则表达式');
    this.findCount = h('span', { class: 'muted' });
    this.sList = h('div', { class: 'pdf-sresults' });
    this.searchBox.append(h('div', { class: 'search-row', style: { padding: '8px' } }, this.sInput, this.sCase, this.sWord, this.sRegex),
      h('div', { class: 'pdf-sbar' }, this.findCount, h('span', { class: 'spacer' }), h('button', { class: 'tbtn small', title: '上一个 (Shift+Enter)', onclick: () => this.stepResult(-1) }, '▲'), h('button', { class: 'tbtn small', title: '下一个 (Enter)', onclick: () => this.stepResult(1) }, '▼')),
      this.sList);
  }
  async getPageTexts() {
    if (this.pageTexts) return this.pageTexts;
    const n = this.pdfDoc.numPages, out = new Array(n);
    for (let i = 0; i < n; i++) {
      const tc = await (await this.pdfDoc.getPage(i + 1)).getTextContent();
      let s = ''; for (const it of tc.items) { s += it.str; if (it.hasEOL) s += '\n'; else if (it.str && !/\s$/.test(it.str)) { /* glyph runs are often split mid-word */ } }
      out[i] = s;
      if (i % 20 === 19) this.findCount.textContent = `正在建立索引… ${i + 1}/${n}`;
    }
    this.pageTexts = out;
    return out;
  }
  async runSearch() {
    const q = this.sInput.value;
    this.sLastQuery = q;
    this.sList.innerHTML = '';
    if (!q) return this.clearSearch();
    let re;
    try {
      let src = this.sRegex.classList.contains('on') ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (this.sWord.classList.contains('on')) src = `(?<![\\p{L}\\p{N}_])${src}(?![\\p{L}\\p{N}_])`;
      re = new RegExp(src, 'gu' + (this.sCase.classList.contains('on') ? '' : 'i'));
    } catch (e) { this.findCount.textContent = '正则错误：' + e.message; return; }
    const texts = await this.getPageTexts();
    const res = [];
    texts.forEach((t, p) => {
      const flat = t.replace(/\n/g, ' ');
      re.lastIndex = 0; let m;
      while ((m = re.exec(flat)) && res.length < 3000) { if (!m[0]) { re.lastIndex++; continue; } res.push({ page: p, index: m.index, text: m[0], pre: flat.slice(Math.max(0, m.index - 30), m.index), post: flat.slice(m.index + m[0].length, m.index + m[0].length + 50) }); }
    });
    this.sResults = res; this.sCur = -1;
    this.findCount.textContent = res.length ? `${res.length}${res.length >= 3000 ? '+' : ''} 处结果` : '无结果';
    let lastPage = -1;
    res.slice(0, 1500).forEach((r, i) => {
      if (r.page !== lastPage) { this.sList.append(h('div', { class: 'sr-page' }, `第 ${r.page + 1} 页`)); lastPage = r.page; }
      this.sList.append(h('div', { class: 'sr-match', 'data-i': i, onclick: () => this.gotoResult(i) }, h('span', { html: `${escapeHtml(r.pre)}<mark>${escapeHtml(r.text)}</mark>${escapeHtml(r.post)}` })));
    });
    if (res.length) this.gotoResult(0);
  }
  gotoResult(i) {
    const r = this.sResults[i]; if (!r) return;
    this.sCur = i;
    this.sList.querySelectorAll('.sr-match.on').forEach(x => x.classList.remove('on'));
    const el = this.sList.querySelector(`.sr-match[data-i="${i}"]`); if (el) { el.classList.add('on'); el.scrollIntoView({ block: 'nearest' }); }
    // let PDF.js highlight the exact string on the page (find within that page)
    this.viewer.currentPageNumber = r.page + 1;
    this.eventBus.dispatch('find', { source: this, type: '', query: r.text, caseSensitive: true, entireWord: false, highlightAll: true, findPrevious: false, matchDiacritics: false });
    this.findCount.textContent = `${i + 1} / ${this.sResults.length}`;
  }
  stepResult(d) { if (!this.sResults || !this.sResults.length) return this.runSearch(); this.gotoResult((this.sCur + d + this.sResults.length) % this.sResults.length); }
  clearSearch() { this.sInput.value = ''; this.sResults = []; this.sList.innerHTML = ''; this.findCount.textContent = ''; this.eventBus.dispatch('findbarclose', { source: this }); }
  showFindCount(mc) { if (!this.sResults || !this.sResults.length) this.findCount.textContent = mc.total ? `${mc.current} / ${mc.total}` : ''; }
  find() { this.setSide('search'); this.sInput.focus(); this.sInput.select(); }
  async gotoPage() {
    const v = await prompt('转到页', String(this.viewer.currentPageNumber), { hint: `1 – ${this.pdfDoc.numPages}` });
    if (v) this.viewer.currentPageNumber = Math.max(1, Math.min(this.pdfDoc.numPages, Number(v) || 1));
  }
  // page views exist only after 'pagesinit'; remember the request until then
  goPage(n) {
    if (this.viewer.pagesCount && this.viewer.getPageView(n - 1)) { try { this.viewer.currentPageNumber = n; return; } catch { /* not ready */ } }
    this.pendingPage = n;
  }
  zoom(d) { if (d === 0) this.viewer.currentScaleValue = 'auto'; else this.viewer.updateScale({ steps: d }); }

  // ============================================================ tools
  setTool(id) {
    this.commitEditing();
    if (['text', 'cover', 'replace'].includes(id) && this.encrypted) {
      if (id === 'text') { toast('加密 PDF 不能写入页面内容，已改用“批注”文本框', 'warn'); id = 'note'; }
      else { toast('加密 PDF 不支持遮盖/替换文字', 'warn'); return; }
    }
    if (id === 'sign') { this.signMenu(); return; }
    this.tool = id;
    this.selectObj(null);
    Object.entries(this.toolBtns).forEach(([k, b]) => b.classList.toggle('on', k === id));
    this.container.classList.toggle('tool-overlay', ['text', 'cover', 'replace', 'hand', 'place'].includes(id));
    this.container.dataset.tool = id;
    this.renderToolOptions();
    const T = pdfjs.AnnotationEditorType;
    const mode = { highlight: T.HIGHLIGHT, ink: T.INK, note: T.FREETEXT, image: T.STAMP }[id] ?? T.NONE;
    if (id === 'text' || id === 'replace') this.loadFontMetrics();
    if (id !== 'select') this.container.focus({ preventScroll: true });
    try {
      if (this.viewer.annotationEditorMode === T.DISABLE) return;
      if (id === 'image') {
        if (this.viewer.annotationEditorMode === T.STAMP) this.eventBus.dispatch('switchannotationeditorparams', { source: this, type: pdfjs.AnnotationEditorParamsType.CREATE });
        else this.pendingCreate = true;
      }
      this.viewer.annotationEditorMode = { mode };
    } catch (e) { console.warn(e); }
  }
  applyParams() {
    const P = pdfjs.AnnotationEditorParamsType;
    const d = (type, value) => this.eventBus.dispatch('switchannotationeditorparams', { source: this, type, value });
    if (this.tool === 'ink') { d(P.INK_COLOR, this.colors.ink); d(P.INK_THICKNESS, this.sizes.ink); }
    else if (this.tool === 'note') { d(P.FREETEXT_COLOR, this.colors.note); d(P.FREETEXT_SIZE, this.sizes.note); }
    else if (this.tool === 'highlight') d(P.HIGHLIGHT_COLOR, this.colors.highlight);
  }
  async initFonts() {
    let list = [];
    try { list = await this.ctx.api.fontList(); } catch { /* ignore */ }
    this.fontList = list;
    cssFontFor.labels = new Map(list.map(f => [f.path, f.label]));
    this.fontSel.innerHTML = '';
    const cjk = list.filter(f => f.cjk), other = list.filter(f => !f.cjk);
    const grp = (label, arr) => { if (!arr.length) return; const g = h('optgroup', { label }); for (const f of arr) g.append(h('option', { value: f.path, title: f.path }, f.label + (f.cff ? ' (OTF)' : ''))); this.fontSel.append(g); };
    grp('中文字体', cjk); grp('西文字体', other);
    this.fontSel.append(h('option', { value: '__custom' }, '其他字体文件…'));
    const pref = cjk.find(f => PREFERRED_FONTS.test(f.label) && !f.cff) || cjk.find(f => !f.cff) || cjk[0] || list[0];
    this.font = pref ? pref.path : null;
    if (this.font) this.fontSel.value = this.font;
    this.fontSel.onchange = async (e) => {
      let v = e.target.value;
      if (v === '__custom') {
        const r = await this.ctx.api.openDialog({ title: '选择字体文件', filters: [{ name: '字体', extensions: ['ttf', 'otf', 'ttc'] }] });
        if (!r.length) { this.fontSel.value = this.font || ''; return; }
        v = r[0];
        if (![...this.fontSel.options].some(o => o.value === v)) this.fontSel.insertBefore(h('option', { value: v }, basename(v)), this.fontSel.lastChild);
        this.fontSel.value = v;
      }
      const o = this.selectedObj();
      if (o && o.type === 'text') { this.pushObjHistory(); o.font = v; this.renderObjects(); this.markDirty(); }
      else { this.font = v; this.fontMetrics = null; this.loadFontMetrics(); }
    };
  }
  fontLabel(path) { const f = (this.fontList || []).find(x => x.path === path); return f ? f.label : basename(path || ''); }
  isCjkFont(path) { const f = (this.fontList || []).find(x => x.path === path); return f ? f.cjk : true; }
  async fontFor(doc, path, text) {
    const bytes = await this.ctx.api.fontSubset(path, text);
    doc.registerFontkit(fontkitLib);
    return doc.embedFont(bytes, { subset: false });
  }
  async loadFontMetrics() { if (this.font) cssFontFor(this.font, this.ctx.api); }
  cjkFont() {
    const f = (this.fontList || []).find(x => x.cjk && PREFERRED_FONTS.test(x.label) && !x.cff) || (this.fontList || []).find(x => x.cjk);
    if (!f) throw new Error('系统中未找到中文字体（如 微软雅黑 / 黑体）');
    return f.path;
  }

  pageAt(e) {
    const pageEl = e.target.closest && e.target.closest('.page');
    if (!pageEl) return null;
    const num = Number(pageEl.dataset.pageNumber);
    const pageView = this.viewer.getPageView(num - 1);
    const ref = pageEl.querySelector('.canvasWrapper') || pageEl;
    const r = ref.getBoundingClientRect();
    const vp = pageView.viewport;
    const k = vp.width / r.width;
    return { pageEl, num, pageView, vp, x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, r, k };
  }
  onPointerDown(e) {
    if (e.button !== 0 && e.button !== 1) return;
    if (e.button === 1 || this.tool === 'hand' || this.spaceHand) { this.startPan(e); return; }
    if (e.target.closest('.pdf-obj')) return; // object handles its own events
    if (this.editingObj && !e.target.closest('.pdf-obj')) {
      // a click outside only finishes the current text box; it does not start a new one
      this.commitEditing();
      if (this.tool === 'text' || this.tool === 'replace') { e.preventDefault(); e.stopPropagation(); return; }
    }
    if (this.tool === 'select' && this.selected) this.selectObj(null);
    if (this.tool === 'place' && this.placing) { const p = this.pageAt(e); if (!p) return; e.preventDefault(); e.stopPropagation(); this.placeImage(p); return; }
    if (this.tool === 'text') {
      const p = this.pageAt(e); if (!p) return;
      e.preventDefault(); e.stopPropagation();
      this.createTextAt(p);
    } else if (this.tool === 'cover' || this.tool === 'replace') {
      const p = this.pageAt(e); if (!p) return;
      e.preventDefault(); e.stopPropagation();
      this.dragRect(p, (rect) => this.tool === 'cover' ? this.addCover(p, rect) : this.addReplace(p, rect));
    }
  }
  startPan(e) {
    e.preventDefault(); e.stopPropagation();
    const c = this.container, x0 = e.clientX, y0 = e.clientY, sl = c.scrollLeft, st = c.scrollTop;
    c.classList.add('panning');
    const move = (ev) => { c.scrollLeft = sl - (ev.clientX - x0); c.scrollTop = st - (ev.clientY - y0); };
    const up = () => { c.classList.remove('panning'); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }
  dragRect(p, done) {
    const box = h('div', { class: 'pdf-cover-preview', style: { background: this.tool === 'cover' ? this.colors.cover : 'rgba(47,129,247,.12)' } });
    p.pageEl.append(box);
    const pr = p.pageEl.getBoundingClientRect();
    const offX = p.r.left - pr.left, offY = p.r.top - pr.top;
    const x0 = p.x, y0 = p.y; let x1 = x0, y1 = y0;
    const place = () => Object.assign(box.style, { left: (offX + Math.min(x0, x1) / p.k) + 'px', top: (offY + Math.min(y0, y1) / p.k) + 'px', width: Math.abs(x1 - x0) / p.k + 'px', height: Math.abs(y1 - y0) / p.k + 'px' });
    const move = (ev) => { x1 = Math.max(0, Math.min(p.vp.width, (ev.clientX - p.r.left) * p.k)); y1 = Math.max(0, Math.min(p.vp.height, (ev.clientY - p.r.top) * p.k)); place(); };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      box.remove();
      if (Math.abs(x1 - x0) < 3 || Math.abs(y1 - y0) < 3) return;
      done({ vx0: Math.min(x0, x1), vy0: Math.min(y0, y1), vx1: Math.max(x0, x1), vy1: Math.max(y0, y1) });
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }
  viewRectToPdf(vp, r) {
    const a = vp.convertToPdfPoint(r.vx0, r.vy0), b = vp.convertToPdfPoint(r.vx1, r.vy1);
    return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), h: Math.abs(b[1] - a[1]) };
  }

  // ============================================================ overlay objects (editable until saved)
  selectedObj() { return this.objects.find(o => o.id === this.selected) || null; }
  pushObjHistory() { this.pushHistory({ type: 'objects', objects: JSON.parse(JSON.stringify(this.objects)) }); }
  pushHistory(entry) {
    this.history.push(entry); this.redoStack = [];
    let total = 0;
    for (let i = this.history.length - 1; i >= 0; i--) { total += this.history[i].bytes ? this.history[i].bytes.length : 0; if (total > MAX_UNDO_BYTES || this.history.length - i > 60) { this.history.splice(0, i + 1); break; } }
    this.updateUndoButtons();
  }
  markDirty() { this.ctx.setDirty(this.tab, true); }
  rot() { return this.viewer.pagesRotation || 0; }
  addObject(o, edit) {
    this.pushObjHistory();
    o.id = this.objSeq++;
    this.objects.push(o);
    this.markDirty();
    this.selected = o.id;
    this.renderObjects(o.page + 1);
    if (edit) setTimeout(() => this.editObj(o), 0);
    this.renderToolOptions();
    return o;
  }
  async createTextAt(p) {
    const size = this.sizes.text;
    const pdf = this.viewRectToPdf(p.vp, { vx0: p.x, vy0: p.y - size * 0.2 * p.vp.scale, vx1: p.x + 220 * p.vp.scale, vy1: p.y + size * 1.25 * p.vp.scale });
    await cssFontFor(this.font, this.ctx.api);
    this.addObject({ type: 'text', page: p.num - 1, ...pdf, rot: (this.pdfPageRotate(p.num - 1) + this.rot()) % 360, text: '', size, color: this.colors.text, font: this.font, ...this.textStyle, lh: 1.25, auto: true }, true);
  }
  pdfPageRotate(idx) { const v = this.viewer.getPageView(idx); return v && v.pdfPage ? v.pdfPage.rotate : 0; }
  addCover(p, r) {
    const pdf = this.viewRectToPdf(p.vp, r);
    this.addObject({ type: 'cover', page: p.num - 1, ...pdf, color: this.colors.cover });
  }
  // replace text: sample background + text colour, read the original text, then cover + editable text box
  async addReplace(p, r) {
    const pdf = this.viewRectToPdf(p.vp, r);
    const canvas = p.pageEl.querySelector('.canvasWrapper canvas');
    let bg = '#ffffff', fg = this.colors.replace;
    if (canvas) {
      try {
        const sx = canvas.width / p.vp.width, sy = canvas.height / p.vp.height;
        const g = canvas.getContext('2d', { willReadFrequently: true });
        const x = Math.floor(r.vx0 * sx), y = Math.floor(r.vy0 * sy), w = Math.max(1, Math.ceil((r.vx1 - r.vx0) * sx)), hh = Math.max(1, Math.ceil((r.vy1 - r.vy0) * sy));
        const d = g.getImageData(x, y, w, hh).data;
        const counts = new Map(); let dark = null, darkL = 1e9;
        for (let i = 0; i < d.length; i += 16) {
          const key = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
          const c = counts.get(key) || [0, 0, 0, 0];
          c[0]++; c[1] += d[i]; c[2] += d[i + 1]; c[3] += d[i + 2];
          counts.set(key, c);
          const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
          if (l < darkL) { darkL = l; dark = [d[i], d[i + 1], d[i + 2]]; }
        }
        let best = null; for (const c of counts.values()) if (!best || c[0] > best[0]) best = c;
        const toHex = (a) => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
        // average of the most common colour bucket; near-white paper snaps to pure white
        const avg = [best[1] / best[0], best[2] / best[0], best[3] / best[0]].map(v => (v >= 246 ? 255 : v));
        bg = toHex(avg);
        if (dark && darkL < 200) fg = toHex(dark);
      } catch { /* tainted / unavailable */ }
    }
    // original text & size from the text layer
    let text = '', size = 0;
    const tl = p.pageEl.querySelector('.textLayer');
    if (tl) {
      const box = { l: p.r.left + r.vx0 / p.k, t: p.r.top + r.vy0 / p.k, r: p.r.left + r.vx1 / p.k, b: p.r.top + r.vy1 / p.k };
      // a span belongs to the selection when its vertical centre is inside the box and it overlaps horizontally
      const spans = [...tl.querySelectorAll('span')].filter(s => { const b = s.getBoundingClientRect(); const cy = (b.top + b.bottom) / 2; return b.width > 0 && b.right > box.l + 1 && b.left < box.r - 1 && cy > box.t && cy < box.b; });
      let lastTop = null, serif = 0, sans = 0;
      const rng = document.createRange();
      for (const s of spans) {
        const b = s.getBoundingClientRect();
        // keep only the characters that are inside the box (a span is often a whole line)
        let part = '';
        const node = s.firstChild;
        if (node && node.nodeType === 3) {
          for (let i = 0; i < node.length; i++) {
            rng.setStart(node, i); rng.setEnd(node, i + 1);
            const cr = rng.getBoundingClientRect(); const cx = (cr.left + cr.right) / 2;
            if (cr.width === 0 ? (cr.left >= box.l && cr.left <= box.r) : (cx >= box.l && cx <= box.r)) part += node.data[i];
          }
        } else part = s.textContent;
        if (!part) continue;
        if (lastTop != null && Math.abs(b.top - lastTop) > b.height * 0.6) text += '\n';
        text += part; lastTop = b.top; size = Math.max(size, b.height * p.k / p.vp.scale * 0.82);
      }
      void serif; void sans;
    }
    text = text.replace(/[\uFB00-\uFB06]/g, (c) => c.normalize('NFKC')); // ﬁ ﬂ ﬀ ligatures → plain letters
    // what font did the original use? (PDF font names, e.g. TeXGyreTermes / TimesNewRoman / SimSun)
    this.replaceSerif = false;
    try {
      const page = p.pageView.pdfPage;
      const tc = await page.getTextContent();
      const names = new Map();
      for (const it of tc.items) {
        if (!it.str || !it.transform) continue;
        const [x, y] = [it.transform[4], it.transform[5]];
        if (y >= pdf.y - 2 && y <= pdf.y + pdf.h + 2 && x <= pdf.x + pdf.w && x + (it.width || 0) >= pdf.x) names.set(it.fontName, (names.get(it.fontName) || 0) + it.str.length);
      }
      const top = [...names.entries()].sort((a, b) => b[1] - a[1])[0];
      if (top) {
        const fo = page.commonObjs.has(top[0]) ? page.commonObjs.get(top[0]) : null;
        const nm = (fo && fo.name) || '';
        this.replaceSerif = /Times|Termes|Roman|Serif|STIX|CMR|LMRoman|Minion|Garamond|Georgia|Cambria|Song|Ming|SimSun|Mincho/i.test(nm) && !/Sans/i.test(nm);
      }
    } catch { /* keep default */ }
    if (!size) size = Math.max(6, Math.min(36, (pdf.h * 0.75)));
    size = Math.round(size * 2) / 2;
    this.pushObjHistory();
    const cover = { id: this.objSeq++, type: 'cover', page: p.num - 1, ...pdf, color: bg };
    // match the look of the original: a serif original (e.g. LaTeX Times) gets a serif system font when the text is Latin
    let font = this.font;
    if (this.replaceSerif && !/[^\x00-\u024f]/.test(text)) {
      const f = (this.fontList || []).find(x => /^(Times New Roman|TeX Gyre Termes|Liberation Serif|Nimbus Roman|DejaVu Serif|Georgia)$/i.test(x.label) && !x.cff);
      if (f) font = f.path;
    }
    const t = { id: this.objSeq++, type: 'text', page: p.num - 1, x: pdf.x, y: pdf.y, w: Math.max(pdf.w, 20), h: pdf.h, rot: (this.pdfPageRotate(p.num - 1) + this.rot()) % 360, text: text.trim(), size, color: fg, font, ...this.textStyle, lh: 1.15, auto: true };
    this.objects.push(cover, t);
    this.selected = t.id;
    this.markDirty();
    await cssFontFor(font, this.ctx.api);
    this.renderObjects(p.num);
    setTimeout(() => this.editObj(t), 0);
    this.renderToolOptions();
    toast(text ? '已识别原文字，直接修改后点击空白处完成' : '未识别到文字（可能是图片），请输入新文字');
  }
  renderObjects(pageNumber) {
    if (!this.viewer) return;
    const pages = pageNumber ? [pageNumber] : Array.from({ length: this.pdfDoc ? this.pdfDoc.numPages : 0 }, (_, i) => i + 1);
    for (const n of pages) {
      const view = this.viewer.getPageView(n - 1);
      if (!view || !view.div) continue;
      let layer = view.div.querySelector(':scope > .obj-layer');
      const objs = this.objects.filter(o => o.page === n - 1);
      if (!objs.length) { if (layer) layer.remove(); continue; }
      if (!layer) { layer = h('div', { class: 'obj-layer' }); view.div.append(layer); }
      const ref = view.div.querySelector('.canvasWrapper');
      if (ref) { layer.style.left = ref.offsetLeft + 'px'; layer.style.top = ref.offsetTop + 'px'; layer.style.width = ref.offsetWidth + 'px'; layer.style.height = ref.offsetHeight + 'px'; }
      const vp = view.viewport;
      const k = ref && ref.offsetWidth ? ref.offsetWidth / vp.width : 1;
      const keep = new Set();
      for (const o of objs) {
        keep.add(String(o.id));
        let el = layer.querySelector(`[data-id="${o.id}"]`);
        if (!el) { el = this.makeObjEl(o); layer.append(el); }
        const pts = [[o.x, o.y], [o.x + o.w, o.y + o.h]].map(([x, y]) => vp.convertToViewportPoint(x, y));
        const vx = Math.min(pts[0][0], pts[1][0]) * k, vy = Math.min(pts[0][1], pts[1][1]) * k;
        const vw = Math.abs(pts[1][0] - pts[0][0]) * k, vh = Math.abs(pts[1][1] - pts[0][1]) * k;
        Object.assign(el.style, { left: vx + 'px', top: vy + 'px', width: vw + 'px' });
        el.classList.toggle('sel', o.id === this.selected);
        if (o.type === 'text') {
          const body = el.querySelector('.obj-text');
          Object.assign(body.style, { fontSize: o.size * vp.scale * k + 'px', lineHeight: String(o.lh || 1.25), color: o.color, fontWeight: o.bold ? '700' : '400', textAlign: o.align || 'left', textDecoration: o.underline ? 'underline' : 'none', fontFamily: fontFaces.get(o.font) || "'Microsoft YaHei', sans-serif" });
          if (!body.isContentEditable && body.textContent !== o.text) body.textContent = o.text;
          el.style.height = 'auto';
          el.style.minHeight = vh + 'px';
        } else {
          el.style.height = vh + 'px';
          if (o.type === 'cover') el.style.background = o.color;
        }
      }
      for (const el of [...layer.children]) if (!keep.has(el.dataset.id)) el.remove();
    }
  }
  makeObjEl(o) {
    const el = h('div', { class: `pdf-obj pdf-obj-${o.type}`, 'data-id': o.id });
    if (o.type === 'text') el.append(h('div', { class: 'obj-text', spellcheck: 'false' }));
    if (o.type === 'image') el.append(h('img', { src: o.dataUrl, draggable: 'false' }));
    el.append(h('div', { class: 'obj-handle', title: '拖动调整宽度/大小' }), h('div', { class: 'obj-del', title: '删除 (Del)' }, '×'));
    el.addEventListener('pointerdown', (e) => this.objPointerDown(e, o.id, el));
    el.addEventListener('dblclick', (e) => { e.stopPropagation(); const ob = this.objects.find(x => x.id === o.id); if (ob && ob.type === 'text') this.editObj(ob); });
    el.querySelector('.obj-del').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.deleteObj(o.id); });
    return el;
  }
  objPointerDown(e, id, el) {
    if (e.button !== 0) return;
    const o = this.objects.find(x => x.id === id); if (!o) return;
    if (el.querySelector('.obj-text[contenteditable="true"]') && e.target.closest('.obj-text')) return; // typing / selecting text
    e.stopPropagation(); e.preventDefault();
    if (this.editingObj && this.editingObj !== o) this.commitEditing();
    this.selectObj(id);
    const view = this.viewer.getPageView(o.page);
    const vp = view.viewport;
    const layer = el.parentElement;
    const k = layer.offsetWidth / vp.width;
    const resize = e.target.classList.contains('obj-handle');
    const x0 = e.clientX, y0 = e.clientY;
    const start = { ...o };
    let moved = false;
    const move = (ev) => {
      const dx = (ev.clientX - x0) / k, dy = (ev.clientY - y0) / k; // view units
      if (!moved && Math.hypot(dx, dy) < 2) return;
      if (!moved) { moved = true; this.pushObjHistory(); }
      // convert a view-space delta into PDF space with the current viewport
      const a = vp.convertToPdfPoint(0, 0), b = vp.convertToPdfPoint(dx, dy);
      const px = b[0] - a[0], py = b[1] - a[1];
      if (resize) {
        const c0 = vp.convertToViewportPoint(start.x, start.y), c1 = vp.convertToViewportPoint(start.x + start.w, start.y + start.h);
        const vx0 = Math.min(c0[0], c1[0]), vy0 = Math.min(c0[1], c1[1]), vx1 = Math.max(c0[0], c1[0]) + dx, vy1 = Math.max(c0[1], c1[1]) + dy;
        if (vx1 - vx0 < 10 || vy1 - vy0 < 6) return;
        let nr = this.viewRectToPdf(vp, { vx0, vy0, vx1, vy1 });
        if (o.type === 'image' && !ev.shiftKey) { const ar = start.w / start.h; nr = { ...nr, h: nr.w / ar }; if (vp.rotation === 0 || vp.rotation === 180) nr.y = start.y + start.h - nr.h; }
        Object.assign(o, nr);
        if (o.type === 'text') o.auto = false;
      } else { o.x = start.x + px; o.y = start.y + py; }
      this.renderObjects(o.page + 1);
    };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      if (moved) this.markDirty();
      else if (o.type === 'text' && this.tool !== 'select') this.editObj(o);
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }
  selectObj(id) {
    this.selected = id;
    this.el.querySelectorAll('.pdf-obj').forEach(x => x.classList.toggle('sel', x.dataset.id === String(id)));
    this.renderToolOptions();
  }
  editObj(o) {
    const el = this.el.querySelector(`.pdf-obj[data-id="${o.id}"]`); if (!el) return;
    const body = el.querySelector('.obj-text');
    this.editingObj = o;
    this.editStart = o.text;
    body.contentEditable = 'plaintext-only';
    if (body.contentEditable !== 'plaintext-only') body.contentEditable = 'true';
    el.classList.add('editing');
    body.focus();
    const sel = window.getSelection(); sel.selectAllChildren(body); if (o.text) sel.collapseToEnd();
    body.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); this.commitEditing(); this.selectObj(null); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.commitEditing(); }
    };
    body.oninput = () => { o.text = body.innerText.replace(/\n$/, ''); };
  }
  commitEditing() {
    const o = this.editingObj; if (!o) return;
    this.editingObj = null;
    const el = this.el.querySelector(`.pdf-obj[data-id="${o.id}"]`);
    if (el) { const body = el.querySelector('.obj-text'); o.text = body.innerText.replace(/\n$/, ''); body.contentEditable = 'false'; el.classList.remove('editing'); }
    if (!o.text.trim()) { this.objects = this.objects.filter(x => x.id !== o.id); if (el) el.remove(); }
    else {
      if (o.text !== this.editStart) { if (this.editStart !== '' || this.history.length === 0 || this.history[this.history.length - 1].type !== 'objects') { /* history already recorded on creation */ } this.markDirty(); }
      if (o.auto && el) {
        // auto-size new text boxes to their content width
        const body = el.querySelector('.obj-text');
        const meas = h('span', { style: { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', font: getComputedStyle(body).font } }, o.text);
        document.body.append(meas);
        const view = this.viewer.getPageView(o.page), k = el.parentElement.offsetWidth / view.viewport.width;
        const wView = Math.max(...o.text.split('\n').map(l => { meas.textContent = l; return meas.getBoundingClientRect().width; })) / k + 4;
        meas.remove();
        const c0 = view.viewport.convertToViewportPoint(o.x, o.y + o.h);
        const nr = this.viewRectToPdf(view.viewport, { vx0: c0[0], vy0: c0[1], vx1: c0[0] + wView, vy1: c0[1] + o.size * (o.lh || 1.25) * view.viewport.scale * o.text.split('\n').length });
        if (this.rot() === 0 && this.pdfPageRotate(o.page) === 0) Object.assign(o, nr);
      }
    }
    this.renderObjects(o.page + 1);
  }
  deleteObj(id) {
    this.pushObjHistory();
    this.objects = this.objects.filter(o => o.id !== id);
    if (this.selected === id) this.selected = null;
    this.renderObjects(); this.markDirty(); this.renderToolOptions();
  }

  // ---- handwritten signatures
  signatures() { try { return JSON.parse(localStorage.getItem('moyue.signatures') || '[]'); } catch { return []; } }
  signMenu() {
    const r = this.toolBtns.sign.getBoundingClientRect();
    const sigs = this.signatures();
    contextMenu(r.left, r.bottom + 2, [
      ...sigs.map((s, i) => ({ label: `使用签名 ${i + 1}`, hint: s.name || '', action: () => this.startPlacing(s.data) })),
      ...(sigs.length ? [{ sep: true }] : []),
      { label: '✍ 手写新签名…', action: () => this.drawSignature() },
      { label: '从图片文件导入签名…', action: async () => { const f = await this.ctx.api.openDialog({ title: '选择签名图片（PNG 透明背景最佳）', single: true, filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg'] }] }); if (f[0]) { const { data } = await this.ctx.api.readBinary(f[0]); const url = await blobToDataUrl(new Blob([data], { type: /\.png$/i.test(f[0]) ? 'image/png' : 'image/jpeg' })); this.saveSignature(url); this.startPlacing(url); } } },
      ...(sigs.length ? [{ label: '删除已保存的签名…', action: async () => { const v = await prompt('删除第几个签名？', '1'); const i = Number(v) - 1; if (sigs[i]) { sigs.splice(i, 1); localStorage.setItem('moyue.signatures', JSON.stringify(sigs)); toast('已删除'); } } }] : []),
    ]);
  }
  saveSignature(data) { const s = this.signatures(); s.unshift({ data, t: Date.now() }); localStorage.setItem('moyue.signatures', JSON.stringify(s.slice(0, 8))); }
  drawSignature() {
    const back = h('div', { class: 'modal-back' });
    const cv = h('canvas', { class: 'sig-pad', width: 1200, height: 400 });
    const colorSel = h('select', {}, h('option', { value: '#000000' }, '黑色'), h('option', { value: '#1d3fbb' }, '蓝色'), h('option', { value: '#c0392b' }, '红色'));
    const widthSel = h('select', {}, h('option', { value: 4 }, '细'), h('option', { value: 7, selected: true }, '中'), h('option', { value: 11 }, '粗'));
    const g = cv.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
    let drawing = false, last = null, any = false;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height, e.pressure || 0.5]; };
    cv.addEventListener('pointerdown', (e) => { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const p = pos(e);
      g.strokeStyle = colorSel.value; g.lineWidth = Number(widthSel.value) * (0.6 + (p[2] || 0.5) * 0.8);
      g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p; any = true;
    });
    cv.addEventListener('pointerup', () => { drawing = false; });
    const close = () => back.remove();
    const ok = () => {
      if (!any) return toast('请先在框内书写', 'warn');
      // crop to ink bounds
      const d = g.getImageData(0, 0, cv.width, cv.height).data; let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
      for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) if (d[(y * cv.width + x) * 4 + 3] > 10) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const pad = 12, w = x1 - x0 + pad * 2, hh = y1 - y0 + pad * 2;
      const out = document.createElement('canvas'); out.width = w; out.height = hh;
      out.getContext('2d').drawImage(cv, x0 - pad, y0 - pad, w, hh, 0, 0, w, hh);
      const url = out.toDataURL('image/png');
      this.saveSignature(url); close(); this.startPlacing(url);
    };
    back.append(h('div', { class: 'modal wide' }, h('div', { class: 'modal-title' }, '手写签名（鼠标、触控板或手写笔）'), cv,
      h('div', { class: 'modal-actions' }, colorSel, widthSel, h('span', { class: 'spacer' }),
        h('button', { class: 'btn', onclick: () => { g.clearRect(0, 0, cv.width, cv.height); any = false; } }, '清除'),
        h('button', { class: 'btn', onclick: close }, '取消'), h('button', { class: 'btn primary', onclick: ok }, '保存并放置'))));
    document.getElementById('modalRoot').append(back);
  }
  startPlacing(dataUrl) {
    if (this.encrypted) return this.placeAsStamp(dataUrl);
    this.placing = dataUrl;
    this.tool = 'place'; this.container.dataset.tool = 'place';
    this.container.classList.add('tool-overlay');
    Object.values(this.toolBtns).forEach(b => b.classList.remove('on')); this.toolBtns.sign.classList.add('on');
    toast('点击页面放置签名，之后可拖动位置、拖右下角调整大小');
  }
  async placeImage(p) {
    const url = this.placing; this.placing = null;
    const img = new Image(); img.src = url; await img.decode();
    const wPt = 150, hPt = wPt * img.height / img.width;
    const s = p.vp.scale;
    const pdf = this.viewRectToPdf(p.vp, { vx0: p.x - wPt * s / 2, vy0: p.y - hPt * s / 2, vx1: p.x + wPt * s / 2, vy1: p.y + hPt * s / 2 });
    this.addObject({ type: 'image', page: p.num - 1, ...pdf, rot: (this.pdfPageRotate(p.num - 1) + this.rot()) % 360, dataUrl: url });
    this.setTool('select');
  }
  async placeAsStamp(dataUrl) {
    // encrypted files: insert as a standard stamp annotation via PDF.js so the encryption is preserved
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], 'signature.png', { type: 'image/png' });
    this.tool = 'image';
    try { this.viewer.annotationEditorMode = { mode: pdfjs.AnnotationEditorType.STAMP }; } catch { /* ignore */ }
    setTimeout(() => this.eventBus.dispatch('switchannotationeditorparams', { source: this, type: pdfjs.AnnotationEditorParamsType.CREATE, value: { bitmapFile: file } }), 120);
  }

  onKey(e) {
    const t = e.target;
    if (t.closest && (t.closest('input,textarea,select,[contenteditable="true"],[contenteditable="plaintext-only"]') || t.isContentEditable)) return;
    if (e.key === ' ' && !e.repeat) { this.spaceHand = true; this.container.classList.add('hand'); e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey) {
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey && !(this.editorCanUndo && this.isPdfjsTool())) { e.preventDefault(); this.undo(); }
      else if ((k === 'y' || (k === 'z' && e.shiftKey)) && !(this.editorCanRedo && this.isPdfjsTool())) { e.preventDefault(); this.redo(); }
      else if (k === 'home') { e.preventDefault(); this.viewer.currentPageNumber = 1; }
      else if (k === 'end') { e.preventDefault(); this.viewer.currentPageNumber = this.pdfDoc.numPages; }
      else if (k === 'a' && document.activeElement === this.thumbBox) { e.preventDefault(); this.selectPages(this.pdfDoc ? [...Array(this.pdfDoc.numPages).keys()] : []); }
      return;
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && this.selected) { e.preventDefault(); this.deleteObj(this.selected); return; }
    if (e.key === 'Delete' && document.activeElement === this.thumbBox && this.selPages.size) { e.preventDefault(); this.deletePages(this.targetPages()); return; }
    if (e.altKey) return;
    const keys = { v: 'select', h: 'highlight', d: 'ink', t: 'text', n: 'note', w: 'cover', i: 'image', r: 'replace', s: 'sign' };
    if (keys[e.key.toLowerCase()] && !e.shiftKey && this.viewer.annotationEditorMode <= 0) { e.preventDefault(); this.setTool(keys[e.key.toLowerCase()]); return; }
    if (e.key === 'Escape') { if (this.selected) this.selectObj(null); else if (this.tool !== 'select') this.setTool('select'); return; }
    const editing = this.viewer.annotationEditorMode > 0;
    if (editing && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Delete', 'Backspace'].includes(e.key)) return;
    const hScroll = this.container.scrollWidth > this.container.clientWidth + 2;
    if (e.key === 'ArrowRight' && !hScroll) { e.preventDefault(); this.viewer.nextPage(); }
    else if (e.key === 'ArrowLeft' && !hScroll) { e.preventDefault(); this.viewer.previousPage(); }
    else if (e.key === 'Home') { e.preventDefault(); this.viewer.currentPageNumber = 1; }
    else if (e.key === 'End') { e.preventDefault(); this.viewer.currentPageNumber = this.pdfDoc.numPages; }
  }
  isPdfjsTool() { return ['highlight', 'ink', 'note', 'image'].includes(this.tool); }

  // ============================================================ bytes, commits, undo, save
  // document bytes incl. PDF.js annotations (not yet the overlay objects)
  async currentBytes() {
    if (this.annotDirty || this.pdfDoc.annotationStorage.size > 0) {
      const saved = await this.pdfDoc.saveDocument();
      return await this.fixFreeTextAppearances(saved);
    }
    return this.baseBytes();
  }
  // final bytes = current + overlay objects
  async finalBytes() {
    const cur = await this.currentBytes();
    if (!this.objects.length) return cur;
    await ensurePdfLib();
    const doc = await PDFLib.PDFDocument.load(cur, { updateMetadata: false });
    await ops.applyObjects(doc, this.objects, {
      viewportAt: async (i, rot) => (await this.pdfDoc.getPage(i + 1)).getViewport({ scale: 1, rotation: rot }),
      fontFor: (d, path, text) => this.fontFor(d, path, text),
    });
    return doc.save({ useObjectStreams: true });
  }
  async fixFreeTextAppearances(bytes) {
    // a signed file must stay an incremental update of the original bytes
    if (this.sigFields && this.sigFields.some(x => x.signed)) return bytes;
    try {
      await ensurePdfLib();
      const { PDFDocument, PDFName, PDFArray, PDFDict, PDFNumber } = PDFLib;
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
      if (doc.isEncrypted) return bytes;
      const todo = [];
      for (const page of doc.getPages()) {
        const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
        if (!annots) continue;
        for (let i = 0; i < annots.size(); i++) {
          const a = annots.lookupMaybe(i, PDFDict);
          if (!a || a.get(PDFName.of('Subtype')) !== PDFName.of('FreeText') || a.get(PDFName.of('AP'))) continue;
          const c = a.lookup(PDFName.of('Contents'));
          const text = c && c.decodeText ? c.decodeText() : '';
          if (!text || !/[^\x00-\xff]/.test(text)) continue;
          todo.push({ a, text });
        }
      }
      if (!todo.length) return bytes;
      const font = await this.fontFor(doc, this.cjkFont(), todo.map(t => t.text).join(''));
      for (const { a, text } of todo) {
        const r = a.lookup(PDFName.of('Rect'), PDFArray).asRectangle();
        const rotObj = a.lookup(PDFName.of('Rotate'));
        const rot = (((rotObj && rotObj.asNumber ? rotObj.asNumber() : 0) % 360) + 360) % 360;
        // form space is the upright box; Matrix rotates it onto the page like PDF.js does for Latin text
        const W = rot % 180 ? r.height : r.width, H = rot % 180 ? r.width : r.height;
        const daObj = a.lookup(PDFName.of('DA'));
        const da = daObj && daObj.decodeText ? daObj.decodeText() : '';
        const size = Number((/([\d.]+)\s+Tf/.exec(da) || [])[1]) || 12;
        const col = (/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+rg/.exec(da) || [0, 0, 0, 0]).slice(1, 4).map(Number);
        const lines = text.split(/\r?\n/);
        const maxW = Math.max(...lines.map(l => font.widthOfTextAtSize(l, size)), 1);
        const fs = size * Math.min(1, W / maxW, H / (1.35 * size * lines.length));
        let opsStr = `q BT /F0 ${fs} Tf ${col.join(' ')} rg ${1.35 * fs} TL 0 ${H - fs} Td\n`;
        lines.forEach((line, i) => { opsStr += (i ? 'T* ' : '') + font.encodeText(line).toString() + ' Tj\n'; });
        opsStr += 'ET Q';
        const matrix = { 0: [1, 0, 0, 1, 0, 0], 90: [0, 1, -1, 0, 0, 0], 180: [-1, 0, 0, -1, 0, 0], 270: [0, -1, 1, 0, 0, 0] }[rot];
        const ap = doc.context.stream(opsStr, { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, W, H], Matrix: matrix.map(n => PDFNumber.of(n)), Resources: { Font: { F0: font.ref } } });
        a.set(PDFName.of('AP'), doc.context.obj({ N: doc.context.register(ap) }));
      }
      return await doc.save({ useObjectStreams: true });
    } catch (e) {
      console.warn('FreeText appearance fix skipped:', e);
      return bytes;
    }
  }
  // file-level change: transform current bytes, reload, remap overlay objects and thumbnails
  async commit(transform, opts = {}) {
    if (this.busy) { toast('正在处理上一个操作…'); return null; }
    this.busy = true;
    this.el.classList.add('busy');
    try {
      await ensurePdfLib();
      this.commitEditing();
      const cur = await this.currentBytes();
      const res = await transform(cur);
      if (!res) return null;
      const out = res.bytes instanceof Uint8Array ? res.bytes : new Uint8Array(res.bytes);
      this.pushHistory({ type: 'bytes', bytes: cur, objects: JSON.parse(JSON.stringify(this.objects)), outline: this.outline });
      const map = res.map || ((i) => i);
      this.objects = this.objects.map(o => ({ ...o, page: map(o.page) })).filter(o => o.page != null && o.page >= 0);
      this.selected = null;
      await this.open({ data: out }, this.position(), { thumbMap: res.thumbMap || (opts.keepThumbs ? (i) => i : null) });
      this.markDirty();
      return res;
    } finally { this.busy = false; this.el.classList.remove('busy'); }
  }
  async undo() {
    if (this.editingObj) { this.commitEditing(); }
    if (this.editorCanUndo && (this.isPdfjsTool() || !this.history.length)) { this.eventBus.dispatch('editingaction', { source: this, name: 'undo' }); return; }
    const e = this.history.pop();
    if (!e) { toast('没有可撤销的操作'); return; }
    if (e.type === 'objects') { this.redoStack.push({ type: 'objects', objects: JSON.parse(JSON.stringify(this.objects)) }); this.objects = e.objects; this.selected = null; this.renderObjects(); }
    else {
      this.redoStack.push({ type: 'bytes', bytes: await this.currentBytes(), objects: JSON.parse(JSON.stringify(this.objects)) });
      this.objects = e.objects; await this.open({ data: e.bytes }, this.position());
    }
    this.markDirty(); this.updateUndoButtons();
  }
  async redo() {
    if (this.editorCanRedo && (this.isPdfjsTool() || !this.redoStack.length)) { this.eventBus.dispatch('editingaction', { source: this, name: 'redo' }); return; }
    const e = this.redoStack.pop(); if (!e) return;
    if (e.type === 'objects') { this.history.push({ type: 'objects', objects: JSON.parse(JSON.stringify(this.objects)) }); this.objects = e.objects; this.renderObjects(); }
    else { this.history.push({ type: 'bytes', bytes: await this.currentBytes(), objects: JSON.parse(JSON.stringify(this.objects)) }); this.objects = e.objects; await this.open({ data: e.bytes }, this.position()); }
    this.markDirty(); this.updateUndoButtons();
  }
  updateUndoButtons() {
    this.undoBtn.disabled = !(this.editorCanUndo || this.history.length);
    this.redoBtn.disabled = !(this.editorCanRedo || this.redoStack.length);
  }
  saveFilters() { return [{ name: 'PDF 文档', extensions: ['pdf'] }]; }
  get busy() { return this._busy; }
  set busy(v) { this._busy = v; }
  async save(p) {
    this.commitEditing();
    if (this.encrypted && this.objects.length) throw new Error('加密 PDF 不能写入文字/遮盖对象，请先删除这些对象或解除加密');
    const rewrites = this.objects.length || this.history.some(x => x.type === 'bytes');
    if (this.sigFields && this.sigFields.length && rewrites && !this.sigWarned) {
      const r = await confirmBox('数字签名将失效', '此文件包含数字签名。保存当前修改需要重写文件，原有签名会失效。建议另存为新文件。', ['另存为新文件', '仍然保存', '取消']);
      if (r === 2) return false;
      if (r === 0) { const np = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '') + '-已编辑.pdf', filters: this.saveFilters() }); if (!np) return false; p = np; }
      this.sigWarned = true;
    }
    this.busy = true;
    try {
      const out = await this.finalBytes();
      const r = await this.ctx.api.writeBinary(p, out);
      if (p.toLowerCase() === (this.tab.path || '').toLowerCase()) this.tab.mtime = r.mtime;
      this.pdfDoc.annotationStorage.resetModified();
      this.annotDirty = false;
      this.savePosition();
    } finally { this.busy = false; }
    return true;
  }
  async reload() {
    const { data, mtime } = await this.ctx.api.readBinary(this.tab.path);
    this.tab.mtime = mtime;
    this.history = []; this.redoStack = []; this.objects = [];
    await this.open({ data }, this.position());
  }
  async setCompatFonts(on, auto) {
    if (!!this.compatFonts === on) return;
    this.compatFonts = on;
    await this.reopenSame();
    toast(on ? (auto ? '检测到浏览器无法直接加载的嵌入字体，已自动切换到字体兼容模式（视图菜单可关闭）' : '已开启字体兼容模式') : '已关闭字体兼容模式', 'info', 4500);
    this.ctx.updateStatus();
  }
  async setColorMode(mode) {
    const pos = this.position();
    this.colorMode = mode;
    this.makeViewer();
    await this.reopenSame(pos);
    this.el.classList.toggle('night-ui', mode === 'night');
  }
  // reload the same content (keeps PDF.js annotations by baking them, keeps overlay objects editable)
  async reopenSame(posArg) {
    const pos = posArg || this.position();
    const dirty = this.tab.dirty;
    if (this.annotDirty || this.pdfDoc.annotationStorage.size > 0) await this.open({ data: await this.currentBytes() }, pos);
    else if (this.url && !this.bytes) await this.open({ url: this.url }, pos);
    else await this.open({ data: await this.baseBytes() }, pos);
    this.ctx.setDirty(this.tab, dirty);
  }

  // ============================================================ page operations
  pageMenu(anchor, x, y) {
    if (anchor) { const r = anchor.getBoundingClientRect(); x = r.left; y = r.bottom + 2; }
    const tp = this.targetPages(), n = this.pdfDoc.numPages;
    const lbl = tp.length > 1 ? `选中的 ${tp.length} 页` : `第 ${tp[0] + 1} 页`;
    contextMenu(x, y, [
      { label: `顺时针旋转${lbl}`, action: () => this.rotatePages(tp, 90) },
      { label: `逆时针旋转${lbl}`, action: () => this.rotatePages(tp, -90) },
      { label: `删除${lbl}`, disabled: tp.length >= n, action: () => this.deletePages(tp) },
      { label: `复制${lbl}`, action: () => this.duplicatePages(tp) },
      { label: `提取${lbl}为新 PDF…`, action: () => this.extractPages(tp) },
      { label: '在后面插入空白页', action: () => this.insertBlank(tp[tp.length - 1]) },
      { label: '上移', disabled: tp[0] <= 0, action: () => this.movePages(tp, tp[0] - 1) },
      { label: '下移', disabled: tp[tp.length - 1] >= n - 1, action: () => this.movePages(tp, tp[tp.length - 1] + 2) },
      { sep: true },
      { label: '按页码范围选择…', action: async () => { const v = await prompt('选择页面', rangesText(tp), { hint: `如 1-3,5,8-（共 ${n} 页）` }); if (v) this.selectPages(parseRanges(v, n)); } },
      { label: '全选 / 取消全选', action: () => this.selectPages(this.selPages.size === n ? [] : [...Array(n).keys()]) },
      { label: '删除页面（按范围）…', disabled: n <= 1, action: () => this.deleteMany() },
      { label: '旋转页面（按范围）…', action: () => this.rotateMany() },
      { sep: true },
      { label: '合并其他 PDF（插入到当前页后）…', action: () => this.mergePdf(this.viewer.currentPageNumber) },
      { label: '合并其他 PDF（追加到末尾）…', action: () => this.mergePdf(n) },
      { label: '插入图片为新页面…', action: () => this.insertImagePage(this.viewer.currentPageNumber) },
      { sep: true },
      { label: '添加页码…', action: () => this.addPageNumbers() },
      { label: '添加文字水印…', action: () => this.addWatermark() },
      { label: '文档属性…', action: () => this.editProperties() },
    ]);
  }
  fileMenu(anchor) {
    const r = anchor.getBoundingClientRect();
    contextMenu(r.left, r.bottom + 2, [
      { label: '打印…', hint: 'Ctrl+Alt+P', action: () => this.print() },
      { label: '另存为副本…', action: () => this.saveAsCopy() },
      { sep: true },
      { label: '提取页面为新 PDF…', action: () => this.extractPages() },
      { label: '拆分为单页 PDF…', action: () => this.splitAll() },
      { label: '按书签拆分…', disabled: !this.outline || !this.outline.length, action: () => this.splitByBookmarks() },
      { label: '提取全部文本到新标签页', action: () => this.extractText() },
      { label: '导出当前页为 PNG 图片…', action: () => this.exportPng() },
      { label: '导出所有页为 PNG 图片…', action: () => this.exportPng(true) },
      { sep: true },
      { label: 'OCR 文字识别（扫描件 → 可搜索/复制）…', action: () => this.runOcr() },
      { label: '压缩优化…', action: () => this.compress() },
      { label: '转换为 PDF/A-2B（归档）…', action: () => this.toPdfA() },
      { sep: true },
      { label: '用系统默认程序打开', action: () => this.ctx.api.openPath(this.tab.path) },
    ]);
  }
  async saveAsCopy() {
    const p = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '') + '-副本.pdf', filters: this.saveFilters() });
    if (!p) return;
    await this.ctx.api.writeBinary(p, await this.finalBytes());
    toast('已另存为：' + basename(p), 'ok');
  }
  // run a pdf-lib edit; fn may return { map } (new index → old index) and/or { keepOutline }
  pdfOp(fn, opts = {}) {
    if (this.encrypted) { toast('加密 PDF 不支持页面级修改（批注、高亮、签名图片仍可使用）', 'warn'); return Promise.resolve(null); }
    return this.commit(async (bytes) => {
      const doc = await PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
      const r = (await fn(doc)) || {};
      if (r === false || r.cancel) return null;
      // keep bookmarks pointing at the right pages
      if (!r.keepOutline && this.outline && this.outline.length && r.oldToNew) ops.writeOutline(doc, ops.remapOutline(this.outline, r.oldToNew));
      const ident = !r.oldToNew && !r.newToOld ? (i) => i : null;
      return { bytes: await doc.save({ useObjectStreams: true }), map: r.oldToNew || ident, thumbMap: r.newToOld || ident };
    }, opts).catch(e => { console.error(e); toast(e.message, 'error', 6000); });
  }
  rotatePages(idx, delta) {
    return this.pdfOp((doc) => {
      for (const i of idx) { const p = doc.getPage(i); p.setRotation(PDFLib.degrees(((p.getRotation().angle + delta) % 360 + 360) % 360)); }
      const set = new Set(idx);
      return { oldToNew: (i) => i, newToOld: (i) => (set.has(i) ? -1 : i) };
    });
  }
  async rotateMany() {
    const r = await form('旋转页面', [
      { key: 'range', label: '页码范围', value: rangesText(this.targetPages()), hint: '如 1-3,5,8-' },
      { key: 'deg', label: '角度', type: 'select', value: '90', options: [{ label: '顺时针 90°', value: '90' }, { label: '180°', value: '180' }, { label: '逆时针 90°', value: '-90' }] },
    ]);
    if (!r) return;
    const idx = parseRanges(r.range, this.pdfDoc.numPages);
    if (idx.length) this.rotatePages(idx, Number(r.deg));
  }
  async deletePages(idx) {
    if (idx.length >= this.pdfDoc.numPages) return toast('不能删除全部页面', 'warn');
    if (idx.length > 1 && (await confirmBox('删除页面', `将删除 ${idx.length} 页：${rangesText(idx)}`, ['删除', '取消'])) !== 0) return;
    const del = new Set(idx);
    const n = this.pdfDoc.numPages;
    const keep = [...Array(n).keys()].filter(i => !del.has(i));
    const oldToNew = (i) => (del.has(i) ? -1 : keep.indexOf(i));
    await this.pdfOp((doc) => { [...idx].sort((a, b) => b - a).forEach(i => doc.removePage(i)); return { oldToNew, newToOld: (i) => keep[i] }; });
    this.selectPages([]);
  }
  async deleteMany() {
    const v = await prompt('删除页面', rangesText(this.targetPages()), { hint: `输入页码范围（共 ${this.pdfDoc.numPages} 页），如 2,4-6` });
    if (!v) return;
    const idx = parseRanges(v, this.pdfDoc.numPages);
    if (!idx.length) return toast('页码无效', 'warn');
    this.deletePages(idx);
  }
  duplicatePages(idx) {
    const n = this.pdfDoc.numPages, last = idx[idx.length - 1];
    const order = [...Array(n).keys()];
    order.splice(last + 1, 0, ...idx);
    return this.pdfOp(async (doc) => {
      const copies = await doc.copyPages(doc, idx);
      copies.forEach((p, k) => doc.insertPage(last + 1 + k, p));
      return { oldToNew: (i) => (i <= last ? i : i + idx.length), newToOld: (i) => order[i] };
    });
  }
  insertBlank(i) {
    const n = this.pdfDoc.numPages;
    return this.pdfOp((doc) => {
      const ref = doc.getPage(i); const { width, height } = ref.getSize();
      const np = doc.insertPage(i + 1, [width, height]); np.setRotation(ref.getRotation());
      return { oldToNew: (k) => (k <= i ? k : k + 1), newToOld: (k) => (k <= i ? k : k === i + 1 ? -1 : k - 1) };
    }).then(() => void n);
  }
  // move a set of pages so they start before old index `target`
  movePages(idx, target) {
    const n = this.pdfDoc.numPages;
    const sel = [...new Set(idx)].sort((a, b) => a - b);
    const rest = [...Array(n).keys()].filter(i => !sel.includes(i));
    const insertAt = rest.filter(i => i < target).length;
    const order = [...rest.slice(0, insertAt), ...sel, ...rest.slice(insertAt)];
    if (order.every((v, i) => v === i)) return;
    return this.pdfOp(async (doc) => {
      const pages = doc.getPages();
      for (let i = n - 1; i >= 0; i--) doc.removePage(i);
      order.forEach((old, i) => doc.insertPage(i, pages[old]));
      return { oldToNew: (i) => order.indexOf(i), newToOld: (i) => order[i] };
    }).then(() => { this.selectPages(sel.map(i => order.indexOf(i))); this.goPage(order.indexOf(sel[0]) + 1); });
  }
  async mergePdf(afterPage) {
    const files = await this.ctx.api.openDialog({ title: '选择要合并的 PDF（可多选，按选择顺序）', filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (!files.length) return;
    const n = this.pdfDoc.numPages;
    let added = 0;
    const outlines = [];
    for (const f of files) {
      try {
        const { data } = await this.ctx.api.readBinary(f);
        const tmp = await pdfjs.getDocument({ data, worker: getWorker() }).promise;
        outlines.push({ file: f, items: await ops.readOutline(tmp), pages: tmp.numPages });
        tmp.loadingTask.destroy();
      } catch { outlines.push({ file: f, items: [], pages: 0 }); }
    }
    await this.pdfOp(async (doc) => {
      let at = afterPage;
      const newOutline = ops.remapOutline(this.outline || [], (i) => (i < afterPage ? i : i + outlines.reduce((s, o) => s + o.pages, 0)));
      for (let k = 0; k < files.length; k++) {
        const { data } = await this.ctx.api.readBinary(files[k]);
        const src = await PDFLib.PDFDocument.load(data, { ignoreEncryption: true });
        if (src.isEncrypted) throw new Error('无法合并加密的 PDF：' + basename(files[k]));
        const pages = await doc.copyPages(src, src.getPageIndices());
        const start = at;
        for (const p of pages) doc.insertPage(at++, p);
        // keep the merged file's bookmarks, nested under one entry named after the file
        const o = outlines[k];
        newOutline.push({ title: basename(files[k]).replace(/\.pdf$/i, ''), page: start, open: false, children: ops.remapOutline(o.items, (i) => start + i) });
        added += pages.length;
      }
      ops.writeOutline(doc, newOutline);
      this.outline = newOutline;
      const total = added;
      return { keepOutline: true, oldToNew: (i) => (i < afterPage ? i : i + total), newToOld: (i) => (i < afterPage ? i : i < afterPage + total ? -1 : i - total) };
    });
    toast(`已合并 ${files.length} 个文件，共 ${added} 页（书签已保留）`, 'ok');
    void n;
  }
  async insertImagePage(afterPage) {
    const files = await this.ctx.api.openDialog({ title: '选择图片', filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'] }] });
    if (!files.length) return;
    const k = files.length;
    return this.pdfOp(async (doc) => {
      let at = afterPage;
      for (const f of files) {
        const { data } = await this.ctx.api.readBinary(f);
        let img;
        if (/\.jpe?g$/i.test(f)) img = await doc.embedJpg(data);
        else if (/\.png$/i.test(f)) img = await doc.embedPng(data);
        else img = await doc.embedPng(await toPng(data));
        const [W, H] = img.width > img.height ? [841.89, 595.28] : [595.28, 841.89];
        const m = 28, s = Math.min((W - 2 * m) / img.width, (H - 2 * m) / img.height, 1);
        const page = doc.insertPage(at++, [W, H]);
        page.drawImage(img, { x: (W - img.width * s) / 2, y: (H - img.height * s) / 2, width: img.width * s, height: img.height * s });
      }
      return { oldToNew: (i) => (i < afterPage ? i : i + k), newToOld: (i) => (i < afterPage ? i : i < afterPage + k ? -1 : i - k) };
    });
  }
  async addPageNumbers() {
    const r = await form('添加页码', [
      { key: 'fmt', label: '格式', value: '{n} / {total}', hint: '{n} 为页码，{total} 为总页数，如：第 {n} 页' },
      { key: 'pos', label: '位置', type: 'select', value: 'bc', options: [{ label: '底部居中', value: 'bc' }, { label: '底部右侧', value: 'br' }, { label: '底部左侧', value: 'bl' }, { label: '顶部右侧', value: 'tr' }, { label: '顶部居中', value: 'tc' }] },
      { key: 'size', label: '字号', type: 'number', value: 10 },
      { key: 'start', label: '从第几页开始编号', type: 'number', value: 1 },
      { key: 'first', label: '起始编号', type: 'number', value: 1 },
      { key: 'range', label: '页面范围', value: `1-${this.pdfDoc.numPages}` },
    ]);
    if (!r) return;
    const idx = new Set(parseRanges(r.range, this.pdfDoc.numPages));
    const needsCjk = /[^\x00-\x7f]/.test(r.fmt);
    return this.pdfOp(async (doc) => {
      const font = needsCjk ? await this.fontFor(doc, this.cjkFont(), r.fmt + '0123456789') : await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const pages = doc.getPages(), total = pages.length - (r.start - 1) + (r.first - 1);
      pages.forEach((p, i) => {
        if (i + 1 < r.start || !idx.has(i)) return;
        const label = r.fmt.replace('{n}', i + 1 - r.start + r.first).replace('{total}', total);
        const { x: bx, y: by, width, height } = p.getMediaBox(); const w = font.widthOfTextAtSize(label, r.size);
        const rot = p.getRotation().angle % 360;
        // place relative to the page as displayed
        const W = rot % 180 ? height : width, Hh = rot % 180 ? width : height;
        const vx = r.pos.endsWith('c') ? (W - w) / 2 : r.pos.endsWith('r') ? W - w - 36 : 36;
        const vy = r.pos.startsWith('t') ? 30 : Hh - 22;
        const map = { 0: [bx + vx, by + Hh - vy], 90: [bx + vy, by + vx], 180: [bx + W - vx, by + vy], 270: [bx + width - vy, by + height - vx] }[rot];
        p.drawText(label, { x: map[0], y: map[1], size: r.size, font, color: PDFLib.rgb(0.25, 0.25, 0.25), rotate: PDFLib.degrees(rot) });
      });
      return { oldToNew: (i) => i, newToOld: (i) => -1 };
    });
  }
  async addWatermark() {
    const r = await form('添加文字水印', [
      { key: 'text', label: '水印文字', value: '内部资料' },
      { key: 'size', label: '字号', type: 'number', value: 48 },
      { key: 'opacity', label: '不透明度 (0-1)', type: 'number', value: 0.15, step: 0.05 },
      { key: 'color', label: '颜色', value: '#888888' },
      { key: 'tile', label: '平铺多行', type: 'checkbox', value: false },
    ]);
    if (!r || !r.text) return;
    return this.pdfOp(async (doc) => {
      const font = await this.fontFor(doc, /[^\x00-\x7f]/.test(r.text) ? this.cjkFont() : ((this.fontList || []).find(f => /^Arial$/i.test(f.label)) || {}).path || this.cjkFont(), r.text);
      const col = parseInt(r.color.replace('#', ''), 16);
      const color = PDFLib.rgb(((col >> 16) & 255) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255);
      for (const p of doc.getPages()) {
        const { width, height } = p.getSize(); const w = font.widthOfTextAtSize(r.text, r.size);
        const ang = Math.atan2(height, width);
        const spots = r.tile ? [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]] : [[0.5, 0.5]];
        for (const [fx, fy] of spots) p.drawText(r.text, { x: width * fx - (w / 2) * Math.cos(ang), y: height * fy - (w / 2) * Math.sin(ang), size: r.size, font, color, opacity: r.opacity, rotate: PDFLib.degrees(ang * 180 / Math.PI) });
      }
      return { oldToNew: (i) => i, newToOld: () => -1 };
    });
  }
  async editProperties() {
    await ensurePdfLib();
    const doc = await PDFLib.PDFDocument.load(await this.currentBytes(), { ignoreEncryption: true, updateMetadata: false });
    const r = await form('文档属性', [
      { key: 'title', label: '标题', value: doc.getTitle() || '' }, { key: 'author', label: '作者', value: doc.getAuthor() || '' },
      { key: 'subject', label: '主题', value: doc.getSubject() || '' }, { key: 'keywords', label: '关键词', value: doc.getKeywords() || '' },
    ]);
    if (!r) return;
    return this.pdfOp((d) => { d.setTitle(r.title, { showInWindowTitleBar: true }); d.setAuthor(r.author); d.setSubject(r.subject); d.setKeywords(r.keywords.split(/[,，;；]\s*/).filter(Boolean)); d.setModificationDate(new Date()); return { oldToNew: (i) => i }; }, { keepThumbs: true });
  }
  async extractPages(pre) {
    const v = pre ? rangesText(pre) : await prompt('提取页面为新 PDF', rangesText(this.targetPages()), { hint: `页码范围（共 ${this.pdfDoc.numPages} 页），如 1-3,7` });
    if (!v) return;
    const idx = parseRanges(v, this.pdfDoc.numPages);
    if (!idx.length) return toast('页码无效', 'warn');
    const p = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '') + `-p${v.replace(/[^\d\-,]/g, '').replace(/,/g, '_')}.pdf`, filters: this.saveFilters() });
    if (!p) return;
    await ensurePdfLib();
    const src = await PDFLib.PDFDocument.load(await this.finalBytes(), { ignoreEncryption: true });
    const out = await PDFLib.PDFDocument.create();
    (await out.copyPages(src, idx)).forEach(pg => out.addPage(pg));
    if (this.outline && this.outline.length) ops.writeOutline(out, ops.remapOutline(this.outline, (i) => idx.indexOf(i)));
    await this.ctx.api.writeBinary(p, await out.save());
    if ((await confirmBox('提取完成', p, ['打开', '关闭'])) === 0) this.ctx.openPath(p);
  }
  async splitAll() {
    const dir = await this.ctx.api.openDialog({ folder: true, title: '选择输出文件夹' });
    if (!dir.length) return;
    await ensurePdfLib();
    const src = await PDFLib.PDFDocument.load(await this.finalBytes(), { ignoreEncryption: true });
    const base = basename(this.tab.path).replace(/\.pdf$/i, '');
    const sep = dir[0].includes('\\') ? '\\' : '/';
    for (const i of src.getPageIndices()) {
      const out = await PDFLib.PDFDocument.create();
      const [pg] = await out.copyPages(src, [i]); out.addPage(pg);
      await this.ctx.api.writeBinary(`${dir[0]}${sep}${base}-${String(i + 1).padStart(3, '0')}.pdf`, await out.save());
    }
    toast(`已拆分为 ${src.getPageCount()} 个文件`, 'ok');
  }
  async splitByBookmarks() {
    const top = (this.outline || []).filter(o => o.page != null).sort((a, b) => a.page - b.page);
    if (!top.length) return toast('没有可用的顶层书签', 'warn');
    const dir = await this.ctx.api.openDialog({ folder: true, title: '选择输出文件夹' });
    if (!dir.length) return;
    await ensurePdfLib();
    const src = await PDFLib.PDFDocument.load(await this.finalBytes(), { ignoreEncryption: true });
    const sep = dir[0].includes('\\') ? '\\' : '/';
    const n = src.getPageCount();
    for (let k = 0; k < top.length; k++) {
      const a = top[k].page, b = (top[k + 1] ? top[k + 1].page : n) - 1;
      if (b < a) continue;
      const idx = Array.from({ length: b - a + 1 }, (_, i) => a + i);
      const out = await PDFLib.PDFDocument.create();
      (await out.copyPages(src, idx)).forEach(pg => out.addPage(pg));
      ops.writeOutline(out, ops.remapOutline(top[k].children || [], (i) => i - a));
      const name = `${String(k + 1).padStart(2, '0')}-${top[k].title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60)}.pdf`;
      await this.ctx.api.writeBinary(`${dir[0]}${sep}${name}`, await out.save());
    }
    toast(`已按书签拆分为 ${top.length} 个文件`, 'ok');
  }
  async extractText() {
    toast('正在提取文本…');
    const texts = await this.getPageTexts();
    this.ctx.openUntitled(texts.map((s, i) => `——— 第 ${i + 1} 页 ———\n${s.trim()}`).join('\n\n'), 'plaintext', basename(this.tab.path).replace(/\.pdf$/i, '') + '.txt');
  }
  async renderPageCanvas(n, dpi, mode = pdfjs.AnnotationMode.ENABLE_STORAGE) {
    const page = await this.pdfDoc.getPage(n);
    const vp = page.getViewport({ scale: dpi / 72, rotation: (page.rotate + this.viewer.pagesRotation) % 360 });
    const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvas: cv, canvasContext: g, viewport: vp, annotationMode: mode }).promise;
    // overlay objects are not in the PDF yet: draw them too
    const objs = this.objects.filter(o => o.page === n - 1);
    for (const o of objs) {
      const a = vp.convertToViewportPoint(o.x, o.y), b = vp.convertToViewportPoint(o.x + o.w, o.y + o.h);
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), hh = Math.abs(b[1] - a[1]);
      if (o.type === 'cover') { g.fillStyle = o.color; g.fillRect(x, y, w, hh); }
      else if (o.type === 'image') { const im = new Image(); im.src = o.dataUrl; await im.decode(); g.drawImage(im, x, y, w, hh); }
      else if (o.type === 'text') {
        g.fillStyle = o.color; g.textBaseline = 'middle';
        g.font = `${o.bold ? 700 : 400} ${o.size * vp.scale}px ${fontFaces.get(o.font) || 'sans-serif'}`;
        o.text.split('\n').forEach((l, i) => g.fillText(l, x, y + (i + 0.5) * o.size * (o.lh || 1.25) * vp.scale));
      }
    }
    return cv;
  }
  async exportPng(all) {
    const n = this.viewer.currentPageNumber;
    const r = await form(all ? '导出所有页为 PNG' : '导出当前页为 PNG', [{ key: 'dpi', label: '分辨率 (DPI)', type: 'select', value: '200', options: ['96', '150', '200', '300', '600'].map(v => ({ label: v, value: v })) }]);
    if (!r) return;
    const dpi = Number(r.dpi);
    if (all) {
      const dir = await this.ctx.api.openDialog({ folder: true, title: '选择输出文件夹' }); if (!dir.length) return;
      const sep = dir[0].includes('\\') ? '\\' : '/'; const base = basename(this.tab.path).replace(/\.pdf$/i, '');
      for (let i = 1; i <= this.pdfDoc.numPages; i++) {
        const cv = await this.renderPageCanvas(i, dpi);
        const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
        await this.ctx.api.writeBinary(`${dir[0]}${sep}${base}-p${String(i).padStart(3, '0')}.png`, new Uint8Array(await blob.arrayBuffer()));
        toast(`正在导出 ${i}/${this.pdfDoc.numPages}…`);
      }
      toast(`已导出 ${this.pdfDoc.numPages} 张 ${dpi} DPI 图片`, 'ok');
      return;
    }
    const p = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '') + `-p${n}.png`, filters: [{ name: 'PNG', extensions: ['png'] }] });
    if (!p) return;
    const cv = await this.renderPageCanvas(n, dpi);
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    await this.ctx.api.writeBinary(p, new Uint8Array(await blob.arrayBuffer()));
    toast(`已导出 ${dpi} DPI 图片`, 'ok');
  }

  // ---- print: render pages to images and hand them to the system print dialog
  async print() {
    const n = this.pdfDoc.numPages;
    const r = await form('打印', [
      { key: 'range', label: '页码范围', value: `1-${n}`, hint: '如 1-3,5；当前页：' + this.viewer.currentPageNumber },
      { key: 'dpi', label: '打印质量', type: 'select', value: '200', options: [{ label: '标准 (150 DPI)', value: '150' }, { label: '高 (200 DPI)', value: '200' }, { label: '精细 (300 DPI)', value: '300' }] },
      { key: 'annots', label: '打印批注与表单内容', type: 'checkbox', value: true },
    ], { ok: '下一步：选择打印机' });
    if (!r) return;
    const idx = parseRanges(r.range, n);
    if (!idx.length) return toast('页码无效', 'warn');
    if (idx.length > 300 && (await confirmBox('页数较多', `将渲染 ${idx.length} 页，可能需要一些时间和内存。`, ['继续', '取消'])) !== 0) return;
    this.busy = true;
    try {
      let html = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{margin:0}html,body{margin:0}img{display:block;width:100%;height:100vh;object-fit:contain;page-break-after:always;break-after:page}</style></head><body>';
      for (let k = 0; k < idx.length; k++) {
        toast(`正在准备打印 ${k + 1}/${idx.length}…`);
        const cv = await this.renderPageCanvas(idx[k] + 1, Number(r.dpi), r.annots ? pdfjs.AnnotationMode.ENABLE_STORAGE : pdfjs.AnnotationMode.DISABLE);
        html += `<img src="${cv.toDataURL('image/jpeg', 0.92)}">`;
      }
      html += '</body></html>';
      const res = await this.ctx.api.printHtml(html, {});
      if (res && !res.ok && res.reason && res.reason !== 'cancelled') toast('打印失败：' + res.reason, 'error');
    } finally { this.busy = false; }
  }

  // ---- OCR (tesseract.js, offline Chinese + English) → invisible text layer
  async runOcr() {
    if (this.encrypted) return toast('加密 PDF 不支持 OCR', 'warn');
    const texts = await this.getPageTexts();
    const scanned = texts.map((t, i) => (t.replace(/\s/g, '').length < 20 ? i : -1)).filter(i => i >= 0);
    const r = await form('OCR 文字识别', [
      { key: 'range', label: '页面范围', value: scanned.length ? rangesText(scanned) : `${this.viewer.currentPageNumber}`, hint: scanned.length ? `检测到 ${scanned.length} 页几乎没有文字（可能是扫描件）` : '此文档已有文字层；可指定页码强制识别' },
      { key: 'lang', label: '语言', type: 'select', value: 'chi_sim+eng', options: [{ label: '简体中文 + 英文', value: 'chi_sim+eng' }, { label: '英文', value: 'eng' }, { label: '简体中文', value: 'chi_sim' }] },
      { key: 'dpi', label: '识别分辨率', type: 'select', value: '300', options: [{ label: '200 DPI（快）', value: '200' }, { label: '300 DPI（推荐）', value: '300' }] },
    ], { ok: '开始识别' });
    if (!r) return;
    const idx = parseRanges(r.range, this.pdfDoc.numPages);
    if (!idx.length) return;
    const tmod = await import(NM + 'tesseract.js/dist/tesseract.esm.min.js');
    const Tesseract = tmod.createWorker ? tmod : tmod.default;
    const prog = h('div', { class: 'ocr-progress' }, '正在加载识别模型…');
    const cancelBtn = h('button', { class: 'btn small' }, '取消');
    const panel = h('div', { class: 'pdf-busy-panel' }, prog, cancelBtn);
    this.main.append(panel);
    let cancelled = false;
    cancelBtn.onclick = () => { cancelled = true; prog.textContent = '正在取消…'; };
    let worker;
    try {
      worker = await Tesseract.createWorker(r.lang.split('+'), 1, {
        workerPath: NM + 'tesseract.js/dist/worker.min.js', corePath: NM + 'tesseract.js-core/', langPath: 'app://moyue/tessdata', gzip: true, workerBlobURL: false,
        logger: (m) => { if (m.status && m.progress != null) prog.textContent = `${{ 'loading tesseract core': '加载引擎', 'loading language traineddata': '加载语言模型', 'initializing api': '初始化', 'recognizing text': '识别中' }[m.status] || m.status} ${Math.round(m.progress * 100)}%`; },
      });
      const results = [];
      for (let k = 0; k < idx.length && !cancelled; k++) {
        prog.textContent = `正在识别第 ${idx[k] + 1} 页（${k + 1}/${idx.length}）…`;
        const page = await this.pdfDoc.getPage(idx[k] + 1);
        const vp = page.getViewport({ scale: Number(r.dpi) / 72, rotation: page.rotate });
        const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
        const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
        await page.render({ canvas: cv, canvasContext: g, viewport: vp, annotationMode: pdfjs.AnnotationMode.DISABLE }).promise;
        const { data } = await worker.recognize(cv, {}, { blocks: true });
        const words = [];
        for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
          // Chinese is recognised per character: merge runs on one line into a single word with its own box
          let run = null;
          for (const w of l.words || []) {
            const cjk = /[　-鿿＀-￯]/.test(w.text);
            if (run && cjk && run.cjk && w.bbox.x0 - run.bbox.x1 < (w.bbox.y1 - w.bbox.y0) * 0.6) { run.text += w.text; run.bbox.x1 = w.bbox.x1; run.bbox.y0 = Math.min(run.bbox.y0, w.bbox.y0); run.bbox.y1 = Math.max(run.bbox.y1, w.bbox.y1); }
            else { if (run) words.push(run); run = { text: w.text, bbox: { ...w.bbox }, confidence: w.confidence, cjk }; }
          }
          if (run) words.push(run);
        }
        results.push({ page: idx[k], words, w: cv.width, hgt: cv.height, text: data.text });
      }
      if (cancelled) { toast('已取消 OCR'); return; }
      prog.textContent = '正在写入文字层…';
      const allText = results.map(x => x.words.map(w => w.text).join('')).join('');
      if (!allText.trim()) { toast('没有识别出文字', 'warn'); return; }
      await this.pdfOp(async (doc) => {
        const font = await this.fontFor(doc, this.cjkFont(), allText);
        for (const res of results) await ops.addOcrLayer(doc, res.page, res.words, res.w, res.hgt, font);
        return { oldToNew: (i) => i, newToOld: (i) => i };
      }, { keepThumbs: true });
      this.pageTexts = null;
      toast(`OCR 完成：${results.length} 页，识别 ${results.reduce((s, x) => s + x.words.length, 0)} 个词，现在可以搜索和复制文字`, 'ok', 6000);
    } catch (e) { console.error(e); toast('OCR 失败：' + e.message, 'error', 8000); }
    finally { if (worker) worker.terminate(); panel.remove(); }
  }

  // ---- compression & PDF/A
  async compress() {
    const r = await form('压缩优化', [
      { key: 'dpi', label: '图片最大分辨率', type: 'select', value: '150', options: [{ label: '72 DPI（最小）', value: '72' }, { label: '100 DPI', value: '100' }, { label: '150 DPI（屏幕阅读）', value: '150' }, { label: '220 DPI（打印）', value: '220' }, { label: '不缩小图片', value: '0' }] },
      { key: 'quality', label: 'JPEG 质量', type: 'select', value: '0.75', options: [{ label: '高 (0.85)', value: '0.85' }, { label: '中 (0.75)', value: '0.75' }, { label: '低 (0.6)', value: '0.6' }] },
      { key: 'gc', label: '清理未使用的对象（重建文件）', type: 'checkbox', value: true },
    ], { ok: '开始压缩' });
    if (!r) return;
    const before = (await this.currentBytes()).length;
    let stats = null;
    await this.pdfOp(async (doc) => {
      if (Number(r.dpi) > 0) stats = await ops.compressDoc(doc, { maxDpi: Number(r.dpi), quality: Number(r.quality) });
      if (r.gc) {
        const rebuilt = await ops.rebuildDoc(doc, this.outline);
        // copy rebuilt content into the working doc by returning its bytes through a temporary swap
        this._rebuilt = await rebuilt.save({ useObjectStreams: true });
      }
      return { oldToNew: (i) => i, newToOld: (i) => i, keepOutline: true };
    }, { keepThumbs: true });
    if (this._rebuilt) {
      const data = this._rebuilt; this._rebuilt = null;
      await this.open({ data }, this.position());
    }
    const after = (await this.currentBytes()).length;
    toast(`压缩完成：${formatSize(before)} → ${formatSize(after)}（${Math.round(100 - after * 100 / before)}%）${stats ? `，重新编码 ${stats.changed} 张图片` : ''}。保存后生效。`, 'ok', 8000);
  }
  async toPdfA() {
    const fonts = await this.listDocFonts();
    const missing = fonts.filter(f => f.missingFile);
    const r = await confirmBox('转换为 PDF/A-2B', `将写入 PDF/A-2B 标识（XMP 元数据）、sRGB 输出意图和文档 ID。${missing.length ? `\n\n⚠ 有 ${missing.length} 个字体未嵌入（${missing.map(f => f.name).slice(0, 5).join('、')}），严格的 PDF/A 要求嵌入全部字体，验证工具可能报告不合规。` : ''}\n${this.encrypted ? '\n⚠ 加密文件不能转换为 PDF/A。' : ''}\n转换后建议用 veraPDF 等工具校验。`, ['转换', '取消']);
    if (r !== 0 || this.encrypted) return;
    const icc = new Uint8Array(await (await fetch('app://moyue/app/assets/sRGB.icc')).arrayBuffer());
    await this.pdfOp(async (doc) => { await ops.makePdfA(doc, icc); return { oldToNew: (i) => i }; }, { keepThumbs: true });
    toast('已添加 PDF/A-2B 元数据与输出意图，保存后生效', 'ok');
  }
  async listDocFonts(maxPages = 30) {
    const fonts = new Map();
    const N = Math.min(this.pdfDoc.numPages, maxPages);
    for (let i = 1; i <= N; i++) {
      const page = await this.pdfDoc.getPage(i);
      const opl = await page.getOperatorList();
      for (let k = 0; k < opl.fnArray.length; k++) {
        if (opl.fnArray[k] !== pdfjs.OPS.setFont) continue;
        const id = opl.argsArray[k][0];
        if (fonts.has(id)) continue;
        let f = null; try { f = page.commonObjs.has(id) ? page.commonObjs.get(id) : null; } catch { /* ignore */ }
        if (f) fonts.set(id, { name: f.name || f.loadedName, type: f.type || (f.isType3Font ? 'Type3' : ''), subtype: f.subtype, missingFile: !!f.missingFile });
      }
    }
    return [...fonts.values()];
  }
  async showDocInfo() {
    const doc = this.pdfDoc;
    const { info } = await doc.getMetadata().catch(() => ({ info: {} }));
    const N = Math.min(doc.numPages, 30);
    const fonts = await this.listDocFonts(N);
    const first = await doc.getPage(1); const [x0, y0, x1, y1] = first.view;
    const mm = (pt) => (pt * 25.4 / 72).toFixed(0);
    const kv = (k, v) => v ? `<tr><td>${k}</td><td colspan="2">${escapeHtml(String(v))}</td></tr>` : '';
    const rows = fonts.map(f => `<tr><td>${escapeHtml(f.name)}</td><td>${escapeHtml((f.type || '') + (f.subtype ? ' / ' + f.subtype : ''))}</td><td>${f.missingFile ? '<span style="color:#d29922">未嵌入 → 系统/替代字体</span>' : '<span style="color:#3fb950">已嵌入</span>'}</td></tr>`).join('');
    const { infoBox } = await import('./util.js');
    infoBox('文档信息', `<table class="kbd-table">
      ${kv('文件', this.tab.path)}${kv('大小', this.fileSize ? formatSize(this.fileSize) : '')}${kv('标题', info.Title)}${kv('作者', info.Author)}${kv('主题', info.Subject)}${kv('关键词', info.Keywords)}
      ${kv('创建程序', info.Creator)}${kv('PDF 生成器', info.Producer)}${kv('PDF 版本', info.PDFFormatVersion)}${kv('页数', doc.numPages)}
      ${kv('页面尺寸（第 1 页）', `${Math.round(x1 - x0)} × ${Math.round(y1 - y0)} pt（${mm(x1 - x0)} × ${mm(y1 - y0)} mm）`)}
      ${kv('加密', this.encrypted ? `是（${info.EncryptFilterName || ''}）` : '否')}${kv('数字签名域', this.sigFields && this.sigFields.length ? this.sigFields.map(s => s.name).join('、') : '')}
      ${kv('表单', info.IsAcroFormPresent ? 'AcroForm' : info.IsXFAPresent ? 'XFA' : '')}${kv('线性化（快速网页查看）', info.IsLinearized ? '是' : '')}
      ${kv('加载方式', this.url && !this.bytes ? '按需分段加载（大文件）' : '完整加载')}
      ${kv('字体渲染', this.compatFonts ? '兼容模式（按字形轮廓绘制）' : '标准模式（浏览器字体引擎）')}
      ${kv('待写入对象', this.objects.length ? `${this.objects.length} 个（文字/遮盖/签名，保存时写入）` : '')}
      <tr><th colspan="3">字体（前 ${N} 页，共 ${fonts.length} 个）</th></tr>
      <tr><td><b>名称</b></td><td><b>类型</b></td><td><b>状态</b></td></tr>${rows || '<tr><td colspan="3" class="muted">未检测到字体（可能是扫描件 / 纯图片，可用 OCR 识别）</td></tr>'}
    </table>`);
  }

  // ============================================================ host hooks
  status() {
    if (!this.pdfDoc) return [{ text: 'PDF' }];
    const items = [
      { text: `第 ${this.viewer.currentPageNumber} / ${this.pdfDoc.numPages} 页`, title: '转到页 (Ctrl+G)', onclick: () => this.gotoPage() },
      { text: `${Math.round(this.viewer.currentScale * 100)}%`, title: '缩放（Ctrl+滚轮）', onclick: () => { this.viewer.currentScaleValue = 'page-width'; } },
    ];
    if (this.selPages.size > 1) items.unshift({ text: `已选 ${this.selPages.size} 页`, title: '在缩略图中 Ctrl/Shift 多选' });
    if (this.objects.length) items.push({ text: `${this.objects.length} 个待写入对象`, title: '文字/遮盖/签名会在保存时写入 PDF' });
    if (this.compatFonts) items.push({ text: '字体兼容模式', title: '点击关闭', onclick: () => this.setCompatFonts(false) });
    items.push({ text: this.encrypted ? 'PDF · 已加密' : 'PDF', title: '文档信息与字体', onclick: () => this.showDocInfo() });
    return items;
  }
  // split "▍高亮" into an icon and a label, then drop labels (and spacing) only as far as needed to stay on one row
  fitToolbar() {
    const tbar = this.toolbar;
    if (!tbar || !tbar.isConnected || !tbar.clientWidth) return;
    for (const b of tbar.querySelectorAll('.tgroup.tools .tbtn:not([data-split])')) {
      b.dataset.split = '1';
      if (b.children.length) continue;
      const m = /^(\S*?)\s*([\u3400-\u9fff].*)$/.exec(b.textContent.trim());
      if (!m) continue;
      b.textContent = '';
      if (m[1]) b.append(h('span', { class: 'ti' }, m[1]));
      b.append(h('span', { class: 'tl' }, m[2]));
    }
    const oneRow = () => tbar.scrollHeight <= 46;
    tbar.classList.remove('compact', 'compact2');
    if (oneRow()) return;
    tbar.classList.add('compact');
    if (oneRow()) return;
    tbar.classList.add('compact2');
  }
  onShow() {
    if (this.compatPending && !this.compatFonts) { this.compatPending = false; this.autoCompatDone = true; setTimeout(() => this.setCompatFonts(true, true), 50); }
    if (this.viewer && this.pdfDoc) { this.viewer.update(); setTimeout(() => this.container.focus({ preventScroll: true }), 0); }
  }
  dispose() {
    this.runHooks('dispose');
    this.savePosition();
    if (this.onFontFail) window.removeEventListener('moyue-pdf-fontfail', this.onFontFail);
    if (this.thumbObserver) this.thumbObserver.disconnect();
    try { this.viewer && this.viewer.setDocument(null); } catch { /* ignore */ }
    if (this.loadingTask) this.loadingTask.destroy();
  }
}

PdfView.hooks = { ui: [], open: [], pagesinit: [], rendered: [], dispose: [] };
PdfView.prototype.runHooks = function (name, ...args) { for (const fn of PdfView.hooks[name] || []) { try { fn.apply(this, args); } catch (e) { console.error('pdf hook', name, e); } } };
export const shared = {
  NM, get pdfjs() { return pdfjs; }, get pv() { return pv; }, get PDFLib() { return PDFLib; }, get fontkit() { return fontkitLib; },
  ensurePdfjs, ensurePdfLib, getWorker, cssFontFor, fontFaces, parseRanges, rangesText, toPng, blobToDataUrl, PREFERRED_FONTS, SWATCHES, HL_SWATCHES,
};

async function toPng(data) {
  const bmp = await createImageBitmap(new Blob([data]));
  const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
  cv.getContext('2d').drawImage(bmp, 0, 0);
  const out = await new Promise(r => cv.toBlob(r, 'image/png'));
  return new Uint8Array(await out.arrayBuffer());
}
function blobToDataUrl(blob) { return new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); }); }

import { installRead } from './pdfread.js';
import { installEdit } from './pdfedit2.js';
import { installFile } from './pdffile.js';
import { installSelect } from './pdfselect.js';
installRead(PdfView, shared);
installEdit(PdfView, shared);
installFile(PdfView, shared);
installSelect(PdfView, shared);
