// PDF reading features: link / citation / figure preview, back & forward, side-by-side compare and second view,
// automatic bookmarks, column-aware text, clean copy, annotation list, TODO / coloured-text finder, attachments,
// layers, page labels, presentation mode with loupe and spotlight, region export, grid view, search history and
// scrollbar marks, colour-preserving night mode.
import { h, toast, prompt, confirmBox, form, contextMenu, basename, debounce, escapeHtml } from './util.js';
import * as T from './pdftext.js';
import { smartToc, flatten as flattenToc } from './pdftoc.js';

let S; // shared helpers from pdfview.js
const tcCache = new WeakMap(); // pdfDoc → Map(pageIndex → textContent)

export function installRead(PdfView, shared) {
  S = shared;
  const P = PdfView.prototype;
  const orig = { setSide: P.setSide, makeViewer: P.makeViewer, viewMenu: P.viewMenu, runSearch: P.runSearch, onKey: P.onKey, gotoResult: P.gotoResult, setColorMode: P.setColorMode, markThumb: P.markThumb, thumbClick: P.thumbClick, renderOutline: P.renderOutline, loadOutline: P.loadOutline };
  Object.assign(P, methods);
  P._orig = Object.assign(P._orig || {}, orig);
  PdfView.hooks.ui.push(function () { this.initReadUi(); });
  PdfView.hooks.open.push(function (doc) { this.onReadOpen(doc); });
  PdfView.hooks.rendered.push(function (n) { this.onReadRendered(n); });
  PdfView.hooks.pagesinit.push(function () { this.updateSearchMarks(); });
  PdfView.hooks.dispose.push(function () { this.exitPresentation(); if (this.second) this.closeSecond(); });
}

const methods = {
  // ================================================================== UI scaffolding
  initReadUi() {
    this.navBack = []; this.navFwd = [];
    this.copyJoin = localStorage.getItem('moyue.pdf.copyJoin') !== '0';
    // compact side tabs (icons) for all panels
    this.annotBox = h('div', { class: 'pdf-panel pdf-annots' });
    this.attachBox = h('div', { class: 'pdf-panel pdf-attach' });
    this.layerBox = h('div', { class: 'pdf-panel pdf-layers' });
    this.diffBox = h('div', { class: 'pdf-panel pdf-diff' });
    this.panels = { thumbs: this.thumbBox, outline: this.outlineBox, search: this.searchBox, annots: this.annotBox, attach: this.attachBox, layers: this.layerBox, diff: this.diffBox };
    for (const [id, el] of Object.entries(this.panels)) { if (!el.parentNode) this.side.append(el); el.dataset.panel = id; }
    const tabs = this.side.querySelector('.side-tabs');
    tabs.innerHTML = '';
    const TABS = [['thumbs', '▦', '缩略图'], ['outline', '☰', '书签'], ['search', '⌕', '搜索'], ['annots', '✎', '批注列表'], ['attach', '📎', '附件'], ['layers', '◫', '图层'], ['history', '↺', '编辑历史'], ['diff', '⇄', '比较结果']];
    for (const [id, icon, title] of TABS) tabs.append(h('button', { class: 'side-tab icon' + (id === this.sideMode ? ' on' : ''), 'data-id': id, title: title + '（再次点击隐藏侧栏）',
      onclick: () => (id === this.sideMode && !this.el.classList.contains('no-side') ? this.toggleSide(false) : this.setSide(id)) }, icon));
    tabs.append(h('button', { class: 'side-tab icon side-collapse', title: '隐藏侧栏（工具栏 ☰ 或左边缘可再打开）', onclick: () => this.toggleSide(false) }, '«'));
    // resizable side panel; drag to the far left hides it, a thin edge handle brings it back
    const sw = Number(localStorage.getItem('moyue.pdf.sideW')) || 0;
    if (sw >= 140) this.el.style.setProperty('--side-w', sw + 'px');
    this.sideGrip = h('div', { class: 'pdf-side-grip', title: '拖动调整宽度；拖到最窄即隐藏；双击 显示/隐藏' });
    this.side.after(this.sideGrip);
    this.sideGrip.addEventListener('dblclick', () => this.toggleSide());
    this.sideGrip.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const x0 = this.side.parentNode.getBoundingClientRect().left, wasOpen = !this.el.classList.contains('no-side');
      let moved = false;
      document.body.classList.add('col-resizing');
      const move = (ev) => {
        if (Math.abs(ev.clientX - e.clientX) > 3) moved = true;
        if (!moved) return;
        const w = ev.clientX - x0;
        if (w < 100) { if (!this.el.classList.contains('no-side')) this.toggleSide(false); return; }
        if (this.el.classList.contains('no-side')) this.toggleSide(true);
        const v = Math.max(140, Math.min(600, w));
        this.el.style.setProperty('--side-w', v + 'px'); localStorage.setItem('moyue.pdf.sideW', v);
      };
      const up = () => {
        document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);
        document.body.classList.remove('col-resizing');
        if (!moved && !wasOpen) this.toggleSide(true);
      };
      document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    });
    tabs.querySelector('[data-id=diff]').style.display = 'none';
    // grid view + thumbnail size controls on top of the thumbnails
    this.thumbBar = h('div', { class: 'ol-toolbar thumb-bar' },
      h('button', { class: 'tbtn small', title: '网格视图：大面积浏览、多选、拖动排序（再次点击返回）', onclick: () => this.toggleGrid() }, '⊞ 网格'),
      h('select', { class: 'thumb-size', title: '缩略图大小', onchange: (e) => { this.el.style.setProperty('--thumbW', e.target.value + 'px'); } },
        ...[['90', '小'], ['150', '中'], ['220', '大']].map(([v, l]) => h('option', { value: v, selected: v === '150' }, l))),
      h('span', { class: 'spacer' }),
      h('button', { class: 'tbtn small', title: '插入其他 PDF 的页面（按缩略图挑选）', onclick: () => this.insertFromPicker && this.insertFromPicker() }, '＋页面'));
    this.side.insertBefore(this.thumbBar, this.thumbBox);
    // back / forward buttons
    const g = this.toolbar.querySelector('.tgroup');
    this.backBtn = h('button', { class: 'tbtn', title: '后退 (Alt+←)', disabled: true, onclick: () => this.navGo(-1) }, '⟵');
    this.fwdBtn = h('button', { class: 'tbtn', title: '前进 (Alt+→)', disabled: true, onclick: () => this.navGo(1) }, '⟶');
    g.append(this.backBtn, this.fwdBtn);
    // search panel extras: history + TODO finder
    this.sHist = h('datalist', { id: 'pdfSearchHist' + Math.random().toString(36).slice(2, 7) });
    this.sInput.setAttribute('list', this.sHist.id);
    this.searchBox.append(this.sHist);
    this.fillSearchHistory();
    const bar = this.searchBox.querySelector('.pdf-sbar');
    bar.insertBefore(h('button', { class: 'tbtn small', title: '找出 TODO / TBD / 待定 等占位文字和红色、彩色文字', onclick: () => this.findTodo() }, '⚑ 待办/红字'), bar.querySelector('.spacer'));
    // scrollbar marks
    this.marks = h('div', { class: 'search-marks' });
    this.main.append(this.marks);
    new ResizeObserver(debounce(() => this.updateSearchMarks(), 200)).observe(this.container);
    // preview popup for links / citations / figures
    this.preview = h('div', { class: 'pdf-peek', style: { display: 'none' } });
    this.main.append(this.preview);
    this.container.addEventListener('mousemove', (e) => this.onPeekMove(e));
    this.container.addEventListener('mouseleave', () => this.hidePeek(true));
    this.container.addEventListener('click', (e) => this.onPeekClick(e), true);
    this.container.addEventListener('copy', (e) => this.onCopy(e), true);
    this.el.addEventListener('keydown', (e) => this.onReadKey(e), true);
    this.setSide(this.sideMode || 'thumbs');
    document.addEventListener('fullscreenchange', this._fsHandler = () => { if (!document.fullscreenElement && this.presenting) this.exitPresentation(); });
  },
  toggleSide(show) {
    const open = typeof show === 'boolean' ? show : this.el.classList.contains('no-side');
    if (open) return this.setSide(this.sideMode || 'thumbs');
    this.el.classList.add('no-side');
    if (this.el.classList.contains('grid-view')) this.toggleGrid(false);
  },
  setSide(id) {
    if (id === 'history' && this.renderHistory) this.renderHistory();
    this.sideMode = id;
    this.el.classList.remove('no-side');
    this.side.querySelectorAll('.side-tab').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    const panels = { ...this.panels, ...(this.historyBox ? { history: this.historyBox } : {}) };
    for (const [k, el] of Object.entries(panels)) el.style.display = k === id ? '' : 'none';
    this.thumbBar.style.display = id === 'thumbs' ? '' : 'none';
    if (id === 'search') setTimeout(() => this.sInput.focus(), 0);
    if (id === 'annots') this.renderAnnotList();
    if (id === 'attach') this.renderAttachments();
    if (id === 'layers') this.renderLayers();
    if (id !== 'thumbs' && this.el.classList.contains('grid-view')) this.toggleGrid(false);
  },
  makeViewer() {
    this._orig.makeViewer.call(this);
    // colour-preserving night mode: no pdf.js colour mapping, CSS inversion + image restore instead
    if (this.colorMode === 'night') this.viewer.pageColors = null;
    this.container.classList.toggle('night2', this.colorMode === 'night');
    // remember link destinations (for previews) and record navigation history
    const ls = this.linkService;
    this.destByHash = new Map();
    const gdh = ls.getDestinationHash.bind(ls);
    ls.getDestinationHash = (dest) => { const hsh = gdh(dest); if (dest) this.destByHash.set(hsh, dest); return hsh; };
    const gtd = ls.goToDestination.bind(ls);
    ls.goToDestination = (dest) => { this.pushNav(); return gtd(dest); };
    const gtp = ls.goToPage.bind(ls);
    ls.goToPage = (v) => { this.pushNav(); return gtp(v); };
  },
  async setColorMode(mode) {
    await this._orig.setColorMode.call(this, mode);
    this.el.classList.remove('night-ui');
    this.container.classList.toggle('night2', mode === 'night');
  },
  viewMenu(anchor) {
    const r = anchor.getBoundingClientRect();
    const SM = S.pv.ScrollMode, SP = S.pv.SpreadMode;
    contextMenu(r.left, r.bottom + 2, [
      { label: (this.viewer.scrollMode === SM.VERTICAL ? '✓ ' : '') + '连续滚动', action: () => { this.viewer.scrollMode = SM.VERTICAL; } },
      { label: (this.viewer.scrollMode === SM.PAGE ? '✓ ' : '') + '单页翻页', action: () => { this.viewer.scrollMode = SM.PAGE; } },
      { label: (this.viewer.scrollMode === SM.WRAPPED ? '✓ ' : '') + '平铺', action: () => { this.viewer.scrollMode = SM.WRAPPED; } },
      { label: (this.viewer.spreadMode === SP.ODD ? '✓ ' : '') + '双页（奇数页在左）', action: () => { this.viewer.spreadMode = this.viewer.spreadMode === SP.ODD ? SP.NONE : SP.ODD; } },
      { label: (this.viewer.spreadMode === SP.EVEN ? '✓ ' : '') + '双页（封面单独）', action: () => { this.viewer.spreadMode = this.viewer.spreadMode === SP.EVEN ? SP.NONE : SP.EVEN; } },
      { sep: true },
      { label: '演示模式（全屏）', hint: 'F5', action: () => this.startPresentation() },
      { label: (this.tool === 'loupe' ? '✓ ' : '') + '放大镜', hint: 'L', action: () => this.toggleLoupe() },
      { label: (this.spotlight ? '✓ ' : '') + '聚光灯', action: () => this.toggleSpotlight() },
      { label: '同一文档的第二个视图（分屏）', action: () => this.openSecond('same') },
      { label: '与另一个 PDF 并排比较…', action: () => this.comparePdf() },
      ...(this.second ? [{ label: '关闭第二视图', action: () => this.closeSecond() }] : []),
      { sep: true },
      { label: (this.colorMode === 'normal' ? '✓ ' : '') + '原色', action: () => this.setColorMode('normal') },
      { label: (this.colorMode === 'night' ? '✓ ' : '') + '夜间（反转明暗，保留图表色彩和照片）', action: () => this.setColorMode('night') },
      { label: (this.colorMode === 'sepia' ? '✓ ' : '') + '护眼（米黄底色）', action: () => this.setColorMode('sepia') },
      { sep: true },
      { label: (this.copyJoin ? '✓ ' : '') + '复制时合并换行、去掉断词连字符', action: () => { this.copyJoin = !this.copyJoin; localStorage.setItem('moyue.pdf.copyJoin', this.copyJoin ? '1' : '0'); } },
      { label: (this.compatFonts ? '✓ ' : '') + '字体兼容模式（按字形轮廓绘制）', action: () => this.setCompatFonts(!this.compatFonts) },
    ]);
  },

  onReadOpen(doc) {
    this.imgRects = new Map();
    this.pageItemMaps = null;
    this.annotCache = new Map();
    (async () => {
      try {
        const labels = await doc.getPageLabels();
        this.pageLabels = labels && labels.some((l, i) => l !== String(i + 1)) ? labels : null;
        if (this.pageLabels) { this.viewer.setPageLabels(this.pageLabels); this.thumbBox.querySelectorAll('.thumb').forEach(t => { const n = Number(t.dataset.page); t.querySelector('.thumb-num').textContent = `${this.pageLabels[n - 1]} (${n})`; }); }
      } catch { this.pageLabels = null; }
      try { this.attachments = await doc.getAttachments(); } catch { this.attachments = null; }
      try { this.ocConfig = await doc.getOptionalContentConfig(); } catch { this.ocConfig = null; }
      const hasLayers = this.ocConfig && [...(this.ocConfig || [])].length;
      this.side.querySelector('[data-id=layers]').classList.toggle('has', !!hasLayers);
      this.side.querySelector('[data-id=attach]').classList.toggle('has', !!(this.attachments && attEntries(this.attachments).length));
      if (this.sideMode === 'annots') this.renderAnnotList();
      if (this.sideMode === 'attach') this.renderAttachments();
      if (this.sideMode === 'layers') this.renderLayers();
    })();
  },
  onReadRendered(n) {
    if (this.colorMode === 'night') this.restoreImages(n);
  },

  // ================================================================== navigation history
  pushNav() {
    if (!this.pdfDoc) return;
    const cur = { page: this.viewer.currentPageNumber, top: this.container.scrollTop, left: this.container.scrollLeft };
    const last = this.navBack[this.navBack.length - 1];
    if (last && Math.abs(last.top - cur.top) < 20) return;
    this.navBack.push(cur); if (this.navBack.length > 100) this.navBack.shift();
    this.navFwd = [];
    this.updateNavButtons();
  },
  navGo(d) {
    const from = d < 0 ? this.navBack : this.navFwd, to = d < 0 ? this.navFwd : this.navBack;
    const st = from.pop(); if (!st) return;
    to.push({ page: this.viewer.currentPageNumber, top: this.container.scrollTop, left: this.container.scrollLeft });
    this.container.scrollTop = st.top; this.container.scrollLeft = st.left;
    this.updateNavButtons();
  },
  updateNavButtons() { if (this.backBtn) { this.backBtn.disabled = !this.navBack.length; this.fwdBtn.disabled = !this.navFwd.length; } },
  onReadKey(e) {
    if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"],[contenteditable="plaintext-only"]')) return;
    if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); e.stopPropagation(); this.navGo(e.key === 'ArrowLeft' ? -1 : 1); return; }
    if (e.key === 'F5') { e.preventDefault(); this.startPresentation(); return; }
    if (e.key === 'F4' && !this.presenting) { e.preventDefault(); e.stopPropagation(); this.toggleSide(); return; }
    if (this.presenting) {
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); this.viewer.nextPage(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); this.viewer.previousPage(); }
      else if (e.key === 'Escape') { e.preventDefault(); this.exitPresentation(); }
      else if (e.key.toLowerCase() === 'l') { e.preventDefault(); this.toggleLoupe(); }
      else if (e.key.toLowerCase() === 'k') { e.preventDefault(); this.toggleSpotlight(); }
      return;
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'l' && this.viewer.annotationEditorMode <= 0) { e.preventDefault(); e.stopPropagation(); this.toggleLoupe(); }
  },
  thumbClick(idx, e) { if (!e.shiftKey && !e.ctrlKey && !e.metaKey) this.pushNav(); return this._orig.thumbClick.call(this, idx, e); },
  gotoResult(i) { this.pushNav(); return this._orig.gotoResult.call(this, i); },

  // ================================================================== text: per page lines in reading order
  async pageTC(i) {
    let m = tcCache.get(this.pdfDoc); if (!m) { m = new Map(); tcCache.set(this.pdfDoc, m); }
    if (!m.has(i)) m.set(i, (await this.pdfDoc.getPage(i + 1)).getTextContent());
    return m.get(i);
  },
  async pageLines(i) {
    const page = await this.pdfDoc.getPage(i + 1);
    return T.orderLines(T.linesFromText(await this.pageTC(i)), page.view[2] - page.view[0]);
  },
  // search index: reading-order text per page + char offset → y position (for scrollbar marks)
  async getPageTexts() {
    if (this.pageTexts && this.pageTextsDoc === this.pdfDoc) return this.pageTexts;
    const doc = this.pdfDoc, n = doc.numPages, out = new Array(n), maps = new Array(n);
    for (let i = 0; i < n; i++) {
      const page = await doc.getPage(i + 1);
      const lines = await this.pageLines(i);
      const H = page.view[3] - page.view[1];
      let s = ''; const map = [];
      for (const l of lines) { map.push([s.length, 1 - (l.y - page.view[1]) / H]); s += T.fixLigatures(l.text) + '\n'; }
      out[i] = s; maps[i] = map;
      if (i % 20 === 19 && this.findCount) this.findCount.textContent = `正在建立索引… ${i + 1}/${n}`;
      if (doc !== this.pdfDoc) return [];
    }
    this.pageTexts = out; this.pageItemMaps = maps; this.pageTextsDoc = doc;
    return out;
  },
  yOf(page, index) { const map = this.pageItemMaps && this.pageItemMaps[page]; if (!map) return 0; let y = 0; for (const [off, fy] of map) { if (off > index) break; y = fy; } return y; },
  async extractText() {
    toast('正在提取文本…');
    const texts = await this.getPageTexts();
    const vocab = T.buildVocab(texts);
    const body = texts.map((s, i) => `——— 第 ${this.pageLabels ? this.pageLabels[i] + '（' + (i + 1) + '）' : i + 1} 页 ———\n${T.cleanCopy(s, { vocab })}`).join('\n\n');
    this.ctx.openUntitled(body, 'plaintext', basename(this.tab.path).replace(/\.pdf$/i, '') + '.txt');
  },
  // copy: reading order across columns + ligatures / hyphenation / wrapped lines fixed
  onCopy(e) {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    if (!this.container.contains(range.commonAncestorContainer)) return;
    const spans = [...this.container.querySelectorAll('.textLayer span')].filter(sp => range.intersectsNode(sp));
    if (!spans.length) return;
    const pieces = [];
    for (const sp of spans) {
      const node = sp.firstChild; if (!node || node.nodeType !== 3) continue;
      let t = node.data;
      if (node === range.startContainer && node === range.endContainer) t = t.slice(range.startOffset, range.endOffset);
      else if (node === range.startContainer) t = t.slice(range.startOffset);
      else if (node === range.endContainer) t = t.slice(0, range.endOffset);
      else if (range.startContainer === sp && range.startOffset > 0) continue;
      if (!t) continue;
      const r = sp.getBoundingClientRect(); const pg = sp.closest('.page');
      const pr = pg.getBoundingClientRect();
      pieces.push({ t, page: Number(pg.dataset.pageNumber), x0: r.left - pr.left, x1: r.right - pr.left, y: r.top - pr.top, hgt: r.height, pw: pr.width });
    }
    if (!pieces.length) return;
    // group into lines, order each page by columns
    const byPage = new Map();
    for (const p of pieces) { if (!byPage.has(p.page)) byPage.set(p.page, []); byPage.get(p.page).push(p); }
    const lines = [];
    for (const [, ps] of [...byPage.entries()].sort((a, b) => a[0] - b[0])) {
      const rows = [];
      for (const p of ps.sort((a, b) => a.y - b.y || a.x0 - b.x0)) {
        const r = rows.find(rr => Math.abs(rr.y - p.y) < p.hgt * 0.5 && p.x0 - rr.x1 < p.hgt * 2 && p.x0 > rr.x0 - 2);
        if (r) { r.text += (p.x0 - r.x1 > p.hgt * 0.2 && !/\s$/.test(r.text) ? ' ' : '') + p.t; r.x1 = Math.max(r.x1, p.x1); }
        else rows.push({ y: p.y, x0: p.x0, x1: p.x1, text: p.t });
      }
      const pw = ps[0].pw;
      const asPdf = rows.map(r => ({ ...r, y: -r.y })); // orderLines expects y up
      lines.push(...T.orderLines(asPdf.sort((a, b) => b.y - a.y || a.x0 - b.x0), pw).map(r => r.text.trim()));
    }
    let text = lines.join('\n');
    text = this.copyJoin ? T.cleanCopy(text, { vocab: this.vocab || (this.pageTexts ? (this.vocab = T.buildVocab(this.pageTexts)) : null) }) : T.fixLigatures(text);
    e.clipboardData.setData('text/plain', text);
    e.preventDefault();
    e.stopImmediatePropagation(); // pdf.js' own copy handler would overwrite our cleaned text
  },

  // ================================================================== smart table of contents
  // glyph data (text, boxes, sizes, fonts with bold/italic flags) for every page, fetched from the engine in batches
  async tocGlyphs(onProgress) {
    const key = await this.ensureEngineDoc();
    const doc = this.pdfDoc, n = doc.numPages, out = [];
    for (let s = 0; s < n; s += 12) {
      const pages = Array.from({ length: Math.min(12, n - s) }, (_, k) => s + k);
      const { pages: got } = await this.ctx.api.pdfEngine('chars', { key, pages });
      for (const pg of got) { pg.view = (await doc.getPage(pg.page + 1)).view; out.push(pg); }
      if (doc !== this.pdfDoc) return null;
      onProgress && onProgress(Math.min(n, s + 12), n);
    }
    return out;
  },
  async computeSmartToc(onProgress) {
    const ver = this.docVersion, doc = this.pdfDoc;
    try {
      const glyphs = await this.tocGlyphs(onProgress);
      if (!glyphs || doc !== this.pdfDoc || ver !== this.docVersion) return null;
      return smartToc(glyphs);
    } catch (e) {
      console.warn('smart toc via engine failed, falling back to text content', e);
      const pages = [];
      for (let i = 0; i < doc.numPages; i++) { const page = await doc.getPage(i + 1); pages.push({ page: i, width: page.view[2], lines: await this.pageLines(i) }); }
      const { items, count } = T.detectHeadings(pages);
      return { source: 'basic', tree: items, count, items: [] };
    }
  },
  tocSourceText(r) {
    if (!r) return '';
    if (r.source === 'toc') return `根据文档里的目录页识别（第 ${r.tocPages.map(x => x + 1).join('、')} 页${r.offset ? `，页码偏移 ${r.offset > 0 ? '+' : ''}${r.offset}` : ''}）`;
    if (r.source === 'style') return '根据标题的字号、粗细、编号和位置识别';
    return '根据标题编号和字号识别';
  },
  // interactive: from the toolbar / menu → becomes editable bookmarks; auto: shown as a preview when the PDF has no bookmarks
  async smartOutline({ interactive = false, auto = false } = {}) {
    if (this.tocBusy) return;
    const doc = this.pdfDoc;
    if (auto && doc.numPages > 600) return;
    this.tocBusy = true;
    if (auto) { this.autoToc = { pending: true }; if (this.sideMode === 'outline') this.renderOutline(); }
    let r;
    try {
      r = await this.computeSmartToc((k, n) => {
        const el = this.outlineBox.querySelector('.toc-progress');
        if (el) el.textContent = `正在识别目录… ${k}/${n} 页`;
        else if (interactive && n > 40 && k % 48 === 0) toast(`正在识别目录… ${k}/${n} 页`);
      });
    } finally { this.tocBusy = false; }
    if (doc !== this.pdfDoc) return;
    if (!r || !r.count) {
      this.autoToc = { none: true };
      if (this.sideMode === 'outline' || interactive) this.renderOutline();
      if (interactive) toast('没有识别出标题（扫描件请先做 OCR，或在“书签”面板手动添加）', 'warn');
      return;
    }
    if (auto) { this.autoToc = { result: r }; this.renderOutline(); return; }
    if (!interactive) return r;
    if (this.encrypted) { this.autoToc = { result: r }; this.setSide('outline'); this.renderOutline(); toast('加密 PDF 不能写入书签，目录仅在此显示', 'warn'); return; }
    let mode = 0;
    if (this.outline && this.outline.length) {
      const preview = flattenToc(r.tree).map(it => '　'.repeat(it.level - 1) + it.title + `  (p${it.page + 1})`).join('\n');
      mode = await confirmBox(`识别出 ${r.count} 个标题`, this.tocSourceText(r) + '\n\n' + preview.slice(0, 2500), ['替换现有书签', '追加到现有书签后', '取消']);
      if (mode === 2 || mode < 0) return;
    }
    this.applyToc(r, mode === 1);
  },
  applyToc(r, append) {
    const strip = (list) => list.map(it => ({ title: it.title, page: it.page, top: it.top ?? null, open: it.open, children: strip(it.children || []) }));
    const tree = strip(r.tree);
    this.editOutline(() => { if (append) this.outline.push(...tree); else this.outline = tree; });
    this.autoToc = null;
    this.setSide('outline');
    toast(`已生成 ${r.count} 项目录：${this.tocSourceText(r)}。可在“书签”面板拖改层级，保存后写入文件`, 'ok');
  },
  autoBookmarks() { return this.smartOutline({ interactive: true }); },
  // jump to a bookmark: exact heading position when known
  gotoOutline(it) {
    if (it.page == null) { if (it.url) this.ctx.api.openExternal(it.url); return; }
    this.pushNav && this.pushNav();
    if (it.top != null) this.viewer.scrollPageIntoView({ pageNumber: it.page + 1, destArray: [null, { name: 'XYZ' }, null, it.top, null] });
    else this.viewer.currentPageNumber = it.page + 1;
  },
  outlineText(list = this.outline, d = 0) {
    return list.map(it => '    '.repeat(d) + it.title + (it.page != null ? '\t' + (it.page + 1) : '') + '\n' + this.outlineText(it.children || [], d + 1)).join('');
  },
  async loadOutline() {
    await this._orig.loadOutline.call(this);
    this.autoToc = null;
    // no bookmarks: recognise a table of contents in the background and show it in the panel
    if (!this.outline.length && this.pdfDoc.numPages >= 2) {
      const doc = this.pdfDoc;
      setTimeout(() => { if (doc === this.pdfDoc && !this.outline.length && !this.autoToc) this.smartOutline({ auto: true }).catch(e => console.warn('auto toc', e)); }, 1200);
    }
  },
  renderOutline() {
    this._orig.renderOutline.call(this);
    const box = this.outlineBox, bar = box.querySelector('.ol-toolbar');
    if (bar) {
      bar.insertBefore(h('button', { class: 'tbtn small toc-smart', title: '智能识别目录：优先解析文档自带的目录页，否则按标题字号 / 粗体 / 编号识别 (Ctrl+Alt+T)', onclick: () => this.smartOutline({ interactive: true }) }, '✨ 智能目录'), bar.firstChild);
      if (this.outline.length) bar.append(h('button', { class: 'tbtn small', title: '复制目录（缩进 + 页码），可粘贴到 Word / 邮件', onclick: () => navigator.clipboard.writeText(this.outlineText()).then(() => toast('目录已复制', 'ok')) }, '复制'));
    }
    if (this.outline.length || !this.autoToc) return;
    const msg = box.querySelector('.muted.pad');
    const a = this.autoToc;
    let panel;
    if (a.pending) panel = h('div', { class: 'muted pad toc-progress' }, '正在识别目录…');
    else if (a.none) panel = h('div', { class: 'muted pad' }, '此文档没有书签，也没有识别出标题。可点“添加”在当前页手动创建。');
    else {
      const r = a.result;
      panel = h('div', { class: 'auto-toc' },
        h('div', { class: 'auto-toc-head' },
          h('div', { class: 'auto-toc-title' }, `自动识别的目录 · ${r.count} 项`),
          h('div', { class: 'auto-toc-src muted' }, this.tocSourceText(r) + '。尚未写入文件。'),
          h('div', { class: 'auto-toc-btns' },
            this.encrypted ? null : h('button', { class: 'btn small primary', title: '变成可编辑的书签，保存时写入 PDF', onclick: () => this.applyToc(r, false) }, '保存为书签'),
            h('button', { class: 'btn small', onclick: () => navigator.clipboard.writeText(flattenToc(r.tree).map(it => '    '.repeat(it.level - 1) + it.title + '\t' + (it.page + 1)).join('\n')).then(() => toast('目录已复制', 'ok')) }, '复制'),
            h('button', { class: 'btn small', title: '重新识别', onclick: () => { this.autoToc = null; this.smartOutline({ auto: true }); } }, '重新识别'))));
      const build = (items, depth) => {
        const g = h('div', { class: 'ol-group' });
        for (const it of items) {
          g.append(h('div', { class: 'ol-item auto', style: { paddingLeft: (6 + depth * 14) + 'px' }, title: `${it.title} · 第 ${it.page + 1} 页`, onclick: () => this.gotoOutline(it) },
            h('span', { class: 'ol-twisty' }, ''), h('span', { class: 'ol-title', style: { fontWeight: depth === 0 ? '600' : '' } }, it.title), h('span', { class: 'ol-page' }, String(it.page + 1))));
          if (it.children && it.children.length) g.append(build(it.children, depth + 1));
        }
        return g;
      };
      panel.append(build(r.tree, 0));
    }
    if (msg) msg.replaceWith(panel); else box.append(panel);
  },

  // ================================================================== link / citation / figure preview
  onPeekMove(e) {
    clearTimeout(this.peekTimer);
    if (this.tool !== 'select' || e.buttons) { this.hidePeek(); return; }
    const x = e.clientX, y = e.clientY, target = e.target;
    this.peekTimer = setTimeout(() => this.peekAt(target, x, y), 280);
  },
  hidePeek(force) {
    if (!force && this.preview.matches(':hover')) return;
    this.preview.style.display = 'none'; this.peekKey = null;
  },
  async peekAt(target, x, y) {
    let info = null;
    const a = target.closest && target.closest('.annotationLayer a[href]');
    if (a) {
      const href = a.getAttribute('href') || '';
      if (href.startsWith('#')) { const dest = this.destByHash && this.destByHash.get(href.slice(1)); info = { kind: 'dest', dest, key: 'd' + href }; }
      else if (/^https?:|^mailto:/.test(href)) info = { kind: 'url', url: href, key: 'u' + href };
    } else if (target.closest && target.closest('.textLayer')) info = this.citationAt(x, y);
    if (!info) { this.hidePeek(); return; }
    if (this.peekKey === info.key && this.preview.style.display !== 'none') return;
    this.peekKey = info.key;
    try {
      const loc = await this.resolvePeek(info);
      if (!loc || this.peekKey !== info.key) return;
      this.showPeek(loc, x, y);
    } catch (err) { console.warn('peek', err); }
  },
  // "[12]", "[3]–[5]", "Fig. 4", "Table II", "Section IV", "Eq. (3)", "图 2", "表 3"
  citationAt(x, y) {
    const pos = document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null;
    if (!pos || pos.startContainer.nodeType !== 3) return null;
    const node = pos.startContainer, off = pos.startOffset, s = node.data;
    const around = (re) => { re.lastIndex = 0; let m; while ((m = re.exec(s))) { if (off >= m.index && off <= m.index + m[0].length) return m; } return null; };
    let m;
    if ((m = around(/\[(\d{1,3})(?:\s*[,–\-]\s*\d{1,3})*\]/g))) {
      // which number exactly is under the mouse
      const nums = [...m[0].matchAll(/\d{1,3}/g)];
      const hit = nums.find(n => off >= m.index + n.index && off <= m.index + n.index + n[0].length) || nums[0];
      return { kind: 'ref', n: hit[0], key: 'r' + hit[0] };
    }
    if ((m = around(/(Fig(?:ure)?s?\.?|图)\s*(\d{1,3})/g))) return { kind: 'fig', n: m[2], key: 'f' + m[2] };
    if ((m = around(/(Table|TABLE|表)\s*([IVX]{1,6}|\d{1,3})/g))) return { kind: 'table', n: m[2], key: 't' + m[2] };
    if ((m = around(/(Sec(?:tion|\.)?|§)\s*([IVX]{1,6}(?:-[A-H])?|\d+(?:\.\d+)*)/g))) return { kind: 'sec', n: m[2], key: 's' + m[2] };
    if ((m = around(/(Eq(?:uation|s)?\.?)\s*\((\d{1,3})\)/g))) return { kind: 'eq', n: m[2], key: 'e' + m[2] };
    return null;
  },
  async findLine(pred, { fromEnd = false } = {}) {
    const n = this.pdfDoc.numPages;
    for (let k = 0; k < n; k++) {
      const i = fromEnd ? n - 1 - k : k;
      const tc = await this.pageTC(i);
      const lines = T.linesFromText(tc);
      for (let j = 0; j < lines.length; j++) if (pred(lines[j].text, lines[j], lines, j)) return { page: i, line: lines[j], lines, j };
    }
    return null;
  },
  async resolvePeek(info) {
    const pdf = this.pdfDoc;
    if (info.kind === 'url') return { text: info.url };
    if (info.kind === 'dest') {
      let dest = info.dest;
      if (typeof dest === 'string') dest = await pdf.getDestination(dest);
      if (!Array.isArray(dest)) return null;
      const pageIndex = typeof dest[0] === 'object' ? await pdf.getPageIndex(dest[0]) : dest[0];
      const page = await pdf.getPage(pageIndex + 1);
      const top = dest[1] && dest[1].name === 'XYZ' && dest[3] != null ? dest[3] : page.view[3];
      return { page: pageIndex, top: Math.min(page.view[3], top + 6), height: 170 };
    }
    if (info.kind === 'ref') {
      const re = new RegExp(`^\\[${info.n}\\]\\s*\\S`);
      const hit = await this.findLine((t) => re.test(t), { fromEnd: true });
      if (!hit) return null;
      // reference entry: this line + following lines until the next "[n]"
      let k = hit.j + 1, bottom = hit.line.y;
      while (k < hit.lines.length && !/^\[\d+\]/.test(hit.lines[k].text) && hit.lines[k].y > hit.line.y - 60) { bottom = Math.min(bottom, hit.lines[k].y); k++; }
      return { page: hit.page, top: hit.line.y + hit.line.size + 2, height: hit.line.y - bottom + hit.line.size * 1.6, left: hit.line.x0 - 4, width: 270 };
    }
    if (info.kind === 'fig' || info.kind === 'table') {
      const re = info.kind === 'fig' ? new RegExp(`^(Fig(ure)?\\.?|图)\\s*${info.n}[.:：\\s]`) : new RegExp(`^(TABLE|Table|表)\\s*${info.n}\\b`);
      const hit = await this.findLine((t) => re.test(t));
      if (!hit) return null;
      const page = await pdf.getPage(hit.page + 1);
      if (info.kind === 'fig') return { page: hit.page, top: Math.min(page.view[3], hit.line.y + 260), height: 290, caption: true };
      return { page: hit.page, top: hit.line.y + hit.line.size + 4, height: 230 };
    }
    if (info.kind === 'sec') {
      const re = new RegExp(`^${info.n.replace(/\./g, '\\.')}\\.?\\s+\\S`);
      const hit = await this.findLine((t) => re.test(t) && t.length < 90);
      if (!hit) return null;
      return { page: hit.page, top: hit.line.y + hit.line.size + 4, height: 150 };
    }
    if (info.kind === 'eq') {
      const re = new RegExp(`\\(${info.n}\\)\\s*$`);
      const hit = await this.findLine((t, l) => re.test(t) && l.x1 > 200);
      if (!hit) return null;
      return { page: hit.page, top: hit.line.y + 28, height: 60 };
    }
    return null;
  },
  async showPeek(loc, x, y) {
    const box = this.preview;
    box.innerHTML = '';
    if (loc.text) box.append(h('div', { class: 'peek-url' }, loc.text));
    else {
      const page = await this.pdfDoc.getPage(loc.page + 1);
      const [px0, , px1] = page.view;
      const left = loc.left != null ? loc.left : px0 + 20, width = loc.width || Math.min(px1 - left - 10, 560);
      const scale = Math.min(2, 420 / width) * devicePixelRatio;
      const vp = page.getViewport({ scale });
      const [vx, vy] = vp.convertToViewportPoint(left, loc.top);
      const cw = Math.ceil(width * scale), ch = Math.ceil(loc.height * scale);
      const cv = h('canvas', { width: cw, height: ch, style: { width: cw / devicePixelRatio + 'px', height: ch / devicePixelRatio + 'px' } });
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch);
      await page.render({ canvas: cv, canvasContext: g, viewport: vp, transform: [1, 0, 0, 1, -vx, -vy] }).promise;
      box.append(cv, h('div', { class: 'peek-foot' }, `第 ${this.pageLabels ? this.pageLabels[loc.page] : loc.page + 1} 页 · 点击跳转`));
      this.peekLoc = loc;
    }
    const mr = this.main.getBoundingClientRect();
    box.style.display = '';
    const bw = box.offsetWidth, bh = box.offsetHeight;
    let lx = x - mr.left + 14, ly = y - mr.top + 18;
    if (lx + bw > mr.width - 8) lx = Math.max(8, x - mr.left - bw - 14);
    if (ly + bh > mr.height - 8) ly = Math.max(8, y - mr.top - bh - 14);
    box.style.left = lx + 'px'; box.style.top = ly + 'px';
  },
  onPeekClick(e) {
    if (this.tool !== 'select' || e.button !== 0 || window.getSelection().toString()) return;
    if (!e.target.closest('.textLayer') || e.target.closest('.annotationLayer a')) return;
    const info = this.citationAt(e.clientX, e.clientY);
    if (!info) return;
    this.resolvePeek(info).then((loc) => {
      if (!loc || loc.text) return;
      this.pushNav();
      this.viewer.scrollPageIntoView({ pageNumber: loc.page + 1, destArray: [null, { name: 'XYZ' }, null, loc.top + 20, null] });
      this.hidePeek(true);
    });
  },

  // ================================================================== annotations list
  async collectAnnots() {
    const out = [];
    const doc = this.pdfDoc;
    const TYPES = { Highlight: '高亮', Underline: '下划线', StrikeOut: '删除线', Squiggly: '波浪线', Text: '便签', FreeText: '文本框', Ink: '手绘', Square: '矩形', Circle: '椭圆', Line: '直线', Polygon: '多边形', PolyLine: '折线', Stamp: '图章', FileAttachment: '附件', Caret: '插入符', Redact: '涂黑' };
    for (let i = 0; i < doc.numPages; i++) {
      let annots = this.annotCache.get(i);
      if (!annots) { annots = await (await doc.getPage(i + 1)).getAnnotations(); this.annotCache.set(i, annots); }
      for (const a of annots) {
        if (!TYPES[a.subtype] || a.inReplyTo) continue;
        out.push({ src: 'file', type: a.subtype, label: TYPES[a.subtype], page: i, rect: a.rect, author: a.titleObj ? a.titleObj.str : '', text: a.contentsObj ? a.contentsObj.str : '', time: a.modificationDate || '', color: a.color ? '#' + [...a.color].map(v => v.toString(16).padStart(2, '0')).join('') : '' ,
          replies: annots.filter(r => r.inReplyTo === a.id).map(r => ({ author: r.titleObj ? r.titleObj.str : '', text: r.contentsObj ? r.contentsObj.str : '' })) });
      }
    }
    // unsaved pdf.js editors
    try {
      const st = doc.annotationStorage.serializable;
      const map = st && st.map ? st.map : null;
      if (map) for (const v of map.values()) {
        if (!v || v.annotationType == null || v.deleted) continue;
        const lbl = { 3: '文本框', 9: '高亮', 13: '图片', 15: '手绘' }[v.annotationType]; if (!lbl) continue;
        out.push({ src: 'new', type: lbl, label: lbl + '（未保存）', page: v.pageIndex, rect: v.rect, author: '', text: v.value || v.text || '' });
      }
    } catch { /* ignore */ }
    for (const o of this.objects || []) out.push({ src: 'obj', id: o.id, type: o.type, label: ({ text: '文字', cover: o.redact ? '涂黑' : '遮盖', image: '图片/签名', shape: '形状', markup: { underline: '下划线', strike: '删除线', squiggly: '波浪线', highlight: '高亮' }[o.kind], sticky: '便签', field: '表单域' }[o.type] || o.type) + '（待写入）', page: o.page, rect: [o.x, o.y, o.x + o.w, o.y + o.h], text: o.text || o.note || '', replies: o.replies });
    return out.sort((a, b) => a.page - b.page || (b.rect ? b.rect[3] : 0) - (a.rect ? a.rect[3] : 0));
  },
  async renderAnnotList() {
    const box = this.annotBox;
    if (!this.pdfDoc) return;
    const list = await this.collectAnnots();
    this.annotList = list;
    const filter = this.annotFilter || '';
    const q = (this.annotQuery || '').toLowerCase();
    box.innerHTML = '';
    const types = [...new Set(list.map(a => a.label.replace(/（.*）/, '')))];
    const sel = h('select', { onchange: (e) => { this.annotFilter = e.target.value; this.renderAnnotList(); } }, h('option', { value: '' }, `全部（${list.length}）`), ...types.map(t => h('option', { value: t, selected: t === filter }, t)));
    const qi = h('input', { class: 'pdf-search', placeholder: '筛选文字/作者', value: this.annotQuery || '', oninput: debounce((e) => { this.annotQuery = e.target.value; this.renderAnnotList(); }, 250) });
    box.append(h('div', { class: 'ol-toolbar' }, sel, qi, h('button', { class: 'tbtn small', title: '导出批注（Markdown / CSV）', onclick: (e) => this.exportAnnots(e.currentTarget) }, '导出')));
    const shown = list.filter(a => (!filter || a.label.startsWith(filter)) && (!q || (a.text + a.author).toLowerCase().includes(q)));
    if (!shown.length) { box.append(h('div', { class: 'muted pad' }, list.length ? '没有匹配的批注' : '此文档没有批注。用高亮、批注、画笔、形状等工具添加的内容会列在这里。')); return; }
    let lastPage = -1;
    for (const a of shown) {
      if (a.page !== lastPage) { box.append(h('div', { class: 'sr-page' }, `第 ${this.pageLabels ? this.pageLabels[a.page] : a.page + 1} 页`)); lastPage = a.page; }
      const row = h('div', { class: 'annot-item', onclick: () => this.gotoRect(a.page, a.rect, a) },
        h('span', { class: 'annot-type', style: { borderColor: a.color || '' } }, a.label),
        a.author ? h('span', { class: 'annot-author' }, a.author) : null,
        a.text ? h('div', { class: 'annot-text' }, a.text.slice(0, 300)) : null,
        ...(a.replies || []).map(r => h('div', { class: 'annot-reply' }, `↳ ${r.author ? r.author + '：' : ''}${r.text}`)));
      box.append(row);
    }
  },
  gotoRect(page, rect, a) {
    this.pushNav();
    this.viewer.scrollPageIntoView({ pageNumber: page + 1, destArray: rect ? [null, { name: 'XYZ' }, rect[0] - 20, rect[3] + 40, null] : null });
    if (a && a.src === 'obj' && this.selectObj) setTimeout(() => this.selectObj(a.id), 200);
  },
  exportAnnots(anchor) {
    const r = anchor.getBoundingClientRect();
    const list = this.annotList || [];
    const name = basename(this.tab.path).replace(/\.pdf$/i, '');
    contextMenu(r.left, r.bottom + 2, [
      { label: '导出为 Markdown（新标签页）', action: () => {
        let md = `# ${name} — 批注汇总\n\n`; let last = -1;
        for (const a of list) { if (a.page !== last) { md += `\n## 第 ${a.page + 1} 页\n\n`; last = a.page; } md += `- **${a.label}**${a.author ? `（${a.author}）` : ''}${a.text ? '：' + a.text.replace(/\n/g, ' ') : ''}\n`; for (const rp of a.replies || []) md += `  - ↳ ${rp.author ? rp.author + '：' : ''}${rp.text}\n`; }
        this.ctx.openUntitled(md, 'markdown', name + '-批注.md');
      } },
      { label: '导出为 CSV…', action: async () => {
        const esc = (s) => `"${String(s || '').replace(/"/g, '""')}"`;
        const csv = '﻿页码,类型,作者,内容,回复\n' + list.map(a => [a.page + 1, a.label, a.author, a.text, (a.replies || []).map(r => `${r.author}: ${r.text}`).join(' | ')].map(esc).join(',')).join('\n');
        const p = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '') + '-annotations.csv', filters: [{ name: 'CSV', extensions: ['csv'] }] });
        if (p) { await this.ctx.api.writeBinary(p, new TextEncoder().encode(csv)); toast('已导出 ' + list.length + ' 条批注', 'ok'); }
      } },
    ]);
  },

  // ================================================================== TODO / coloured text finder
  async findTodo() {
    this.setSide('search');
    this.sList.innerHTML = '';
    this.findCount.textContent = '正在查找…';
    const res = [];
    const texts = await this.getPageTexts();
    const re = /\b(TODO|TBD|TBA|FIXME|XXX)\b|待定|待补充|待确认|待完善|\?\?/g;
    texts.forEach((t, p) => { const flat = t.replace(/\n/g, ' '); let m; re.lastIndex = 0; while ((m = re.exec(flat))) res.push({ page: p, index: m.index, text: m[0], pre: flat.slice(Math.max(0, m.index - 30), m.index), post: flat.slice(m.index + m[0].length, m.index + m[0].length + 60), tag: '占位' }); });
    // coloured text: sample the rendered colour under each text run
    const N = Math.min(this.pdfDoc.numPages, 200);
    for (let i = 0; i < N; i++) {
      this.findCount.textContent = `正在分析文字颜色 ${i + 1}/${N}…`;
      const page = await this.pdfDoc.getPage(i + 1);
      const vp = page.getViewport({ scale: 1 });
      const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
      const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvas: cv, canvasContext: g, viewport: vp, annotationMode: S.pdfjs.AnnotationMode.DISABLE }).promise;
      const tc = await this.pageTC(i);
      let run = null;
      const flush = () => { if (run && run.text.trim().length > 1) res.push({ page: i, text: run.text.trim(), pre: '', post: '', tag: run.color, y: run.y }); run = null; };
      for (const it of tc.items) {
        if (!it.str || !it.str.trim() || !it.transform) continue;
        const [x0, y0] = vp.convertToViewportPoint(it.transform[4], it.transform[5]);
        const hgt = Math.hypot(it.transform[2], it.transform[3]);
        const w = Math.max(2, it.width), hh = Math.max(2, hgt * 0.8);
        let data; try { data = g.getImageData(Math.max(0, Math.floor(x0)), Math.max(0, Math.floor(y0 - hh)), Math.ceil(w), Math.ceil(hh)).data; } catch { continue; }
        let cr = 0, cg = 0, cb = 0, nInk = 0;
        for (let k = 0; k < data.length; k += 8) { const r = data[k], gg = data[k + 1], b = data[k + 2]; if (r + gg + b < 600) { cr += r; cg += gg; cb += b; nInk++; } }
        let color = null;
        if (nInk > 3) {
          const r = cr / nInk, gg = cg / nInk, b = cb / nInk, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
          if (mx - mn > 60) color = r > gg + 40 && r > b + 40 ? '红色' : b > r + 30 && b > gg ? '蓝色' : gg > r + 30 && gg > b ? '绿色' : r > b + 40 && gg > b + 40 ? '橙/黄色' : '彩色';
        }
        if (color && color !== '蓝色') { if (run && run.color === color && Math.abs(run.y - it.transform[5]) < hgt * 2) run.text += (/\s$/.test(run.text) ? '' : ' ') + it.str; else { flush(); run = { color, text: it.str, y: it.transform[5] }; } }
        else flush();
      }
      flush();
    }
    res.sort((a, b) => a.page - b.page);
    this.sResults = res; this.sCur = -1;
    this.findCount.textContent = res.length ? `${res.length} 处待办/彩色文字（不含蓝色链接）` : '没有找到 TODO 或彩色文字';
    let lastPage = -1;
    res.forEach((r, i) => {
      if (r.page !== lastPage) { this.sList.append(h('div', { class: 'sr-page' }, `第 ${r.page + 1} 页`)); lastPage = r.page; }
      this.sList.append(h('div', { class: 'sr-match', 'data-i': i, onclick: () => this.gotoResult(i) }, h('span', { class: 'sr-tag' }, r.tag), h('span', { html: `${escapeHtml(r.pre)}<mark>${escapeHtml(r.text)}</mark>${escapeHtml(r.post)}` })));
    });
    this.updateSearchMarks();
  },

  // ================================================================== search history & scrollbar marks
  fillSearchHistory() {
    let hist = []; try { hist = JSON.parse(localStorage.getItem('moyue.pdfsearch') || '[]'); } catch { /* ignore */ }
    this.sHist.innerHTML = '';
    for (const q of hist) this.sHist.append(h('option', { value: q }));
  },
  async runSearch() {
    const q = this.sInput.value.trim();
    if (q) { let hist = []; try { hist = JSON.parse(localStorage.getItem('moyue.pdfsearch') || '[]'); } catch { /* ignore */ } hist = [q, ...hist.filter(x => x !== q)].slice(0, 10); localStorage.setItem('moyue.pdfsearch', JSON.stringify(hist)); this.fillSearchHistory(); }
    await this._orig.runSearch.call(this);
    this.updateSearchMarks();
  },
  clearSearch() { this.sInput.value = ''; this.sResults = []; this.sList.innerHTML = ''; this.findCount.textContent = ''; this.eventBus.dispatch('findbarclose', { source: this }); this.updateSearchMarks(); },
  updateSearchMarks() {
    if (!this.marks) return;
    this.marks.innerHTML = '';
    const res = this.sResults || [];
    if (!res.length || !this.viewer || !this.pdfDoc) return;
    const total = this.container.scrollHeight;
    if (!total) return;
    const H = this.container.clientHeight;
    const seen = new Set();
    for (const r of res.slice(0, 3000)) {
      const pvw = this.viewer.getPageView(r.page); if (!pvw || !pvw.div) continue;
      const fy = r.y != null ? null : this.yOf(r.page, r.index);
      const top = pvw.div.offsetTop + pvw.div.offsetHeight * (fy != null ? fy : 0.5);
      const px = Math.round(top / total * (H - 6));
      if (seen.has(px)) continue; seen.add(px);
      this.marks.append(h('div', { class: 'smark' + (r.tag ? ' todo' : ''), style: { top: px + 'px' } }));
    }
  },

  // ================================================================== attachments & layers
  async renderAttachments() {
    const box = this.attachBox; box.innerHTML = '';
    box.append(h('div', { class: 'ol-toolbar' }, h('button', { class: 'tbtn small', onclick: () => this.addAttachment() }, '＋ 添加附件'), h('span', { class: 'muted', style: { marginLeft: '6px' } }, '附件随 PDF 一起保存')));
    const files = attEntries(this.attachments);
    if (!files.length) { box.append(h('div', { class: 'muted pad' }, '此文档没有嵌入附件。')); return; }
    for (const [id, f0] of files) {
      const f = { ...f0 };
      const name = f.filename || f.rawFilename || '附件';
      if (!f.content) { try { f.content = await this.pdfDoc.getAttachmentContent(id); } catch { /* lazy */ } }
      box.append(h('div', { class: 'annot-item' },
        h('div', {}, '📎 ', h('b', {}, name), h('span', { class: 'muted' }, `  ${f.content ? (f.content.length / 1024).toFixed(1) + ' KB' : ''}`)),
        f.description ? h('div', { class: 'annot-text' }, f.description) : null,
        h('div', { class: 'row-actions' },
          h('button', { class: 'tbtn small', onclick: async () => { const p = await this.ctx.api.saveDialog({ defaultPath: name }); if (p) { await this.ctx.api.writeBinary(p, f.content); toast('已保存附件', 'ok'); } } }, '另存为…'),
          h('button', { class: 'tbtn small', onclick: async () => { const p = await this.ctx.api.saveDialog({ defaultPath: name, title: '保存后用默认程序打开' }); if (p) { await this.ctx.api.writeBinary(p, f.content); this.ctx.api.openPath(p); } } }, '打开'),
          h('button', { class: 'tbtn small', onclick: () => this.removeAttachment(name) }, '删除'))));
    }
  },
  async addAttachment() {
    if (this.encrypted) return toast('加密文件不能添加附件', 'warn');
    const files = await this.ctx.api.openDialog({ title: '选择要嵌入的文件' });
    if (!files.length) return;
    await this.commit(async (bytes) => {
      let cur = bytes;
      for (const f of files) { const { data } = await this.ctx.api.readBinary(f); cur = (await this.ctx.api.pdfEngine('addAttachment', { bytes: cur, name: basename(f), data })).bytes; }
      return { bytes: cur };
    }, { keepThumbs: true, label: '添加附件' });
    this.setSide('attach');
  },
  async removeAttachment(name) {
    if ((await confirmBox('删除附件', name, ['删除', '取消'])) !== 0) return;
    await this.commit(async (bytes) => ({ bytes: (await this.ctx.api.pdfEngine('deleteAttachment', { bytes, name })).bytes }), { keepThumbs: true, label: '删除附件' });
  },
  renderLayers() {
    const box = this.layerBox; box.innerHTML = '';
    const cfg = this.ocConfig;
    const groups = cfg ? [...cfg] : [];
    if (!groups.length) { box.append(h('div', { class: 'muted pad' }, '此文档没有图层（可选内容组）。CAD 图纸、地图、带隐藏内容的设计稿常有图层。')); return; }
    box.append(h('div', { class: 'ol-toolbar' }, h('button', { class: 'tbtn small', onclick: () => { for (const [id] of groups) cfg.setVisibility(id, true); this.applyLayers(); } }, '全部显示'), h('button', { class: 'tbtn small', onclick: () => { for (const [id] of groups) cfg.setVisibility(id, false); this.applyLayers(); } }, '全部隐藏')));
    for (const [id, grp] of groups) {
      box.append(h('label', { class: 'layer-row' }, h('input', { type: 'checkbox', checked: grp.visible, onchange: (e) => { cfg.setVisibility(id, e.target.checked); this.applyLayers(); } }), ' ', grp.name || id));
    }
  },
  applyLayers() { this.viewer.optionalContentConfigPromise = Promise.resolve(this.ocConfig); this.renderLayers(); },

  // ================================================================== page labels editor
  async editPageLabels() {
    const cur = this.pageLabels ? this.describeLabels(this.pageLabels) : '1,1,,1';
    const r = await form('页码标签（逻辑页码）', [
      { key: 'spec', label: '规则（每行一段）', type: 'textarea', value: cur, hint: '格式：起始物理页,样式,前缀,起始数字\n样式：1=阿拉伯数字 i=小写罗马 I=大写罗马 a=小写字母 A=大写字母 -=无编号\n例：\n1,i,,1   （第 1 页起：i, ii, iii…）\n5,1,,1   （第 5 页起：1, 2, 3…）\n20,A,附录-,1' },
    ], { ok: '应用' });
    if (!r) return;
    const STY = { '1': 'D', i: 'r', I: 'R', a: 'a', A: 'A', '-': '' };
    const ranges = r.spec.split(/\n/).map(l => l.trim()).filter(Boolean).map(l => { const [p, st, prefix, first] = l.split(/[,，]/); return { start: Math.max(1, Number(p) || 1) - 1, style: STY[(st || '1').trim()] ?? 'D', prefix: (prefix || '').trim(), first: Number(first) || 1 }; }).sort((a, b) => a.start - b.start);
    if (!ranges.length || ranges[0].start !== 0) ranges.unshift({ start: 0, style: 'D', prefix: '', first: 1 });
    await this.commit(async (bytes) => ({ bytes: (await this.ctx.api.pdfEngine('setPageLabels', { bytes, ranges })).bytes }), { keepThumbs: true, label: '页码标签' });
    toast('已设置页码标签', 'ok');
  },
  describeLabels(labels) {
    const toStyle = (l) => (/^\d+$/.test(l) ? '1' : /^[ivxlcdm]+$/.test(l) ? 'i' : /^[IVXLCDM]+$/.test(l) ? 'I' : /^[a-z]+$/.test(l) ? 'a' : /^[A-Z]+$/.test(l) ? 'A' : '-');
    const out = []; let prev = null;
    labels.forEach((l, i) => { const st = toStyle(l); if (!prev || prev.st !== st) { out.push(`${i + 1},${st},,${st === '1' ? Number(l) || 1 : 1}`); prev = { st }; } });
    return out.join('\n');
  },

  // ================================================================== presentation, loupe, spotlight
  async startPresentation() {
    if (this.presenting) return;
    this.presenting = { scroll: this.viewer.scrollMode, spread: this.viewer.spreadMode, scale: this.viewer.currentScaleValue, side: this.el.classList.contains('no-side') };
    this.el.classList.add('presenting');
    try { await this.main.requestFullscreen(); } catch { /* not allowed */ }
    this.viewer.scrollMode = S.pv.ScrollMode.PAGE; this.viewer.spreadMode = S.pv.SpreadMode.NONE;
    setTimeout(() => { this.viewer.currentScaleValue = 'page-fit'; }, 150);
    this.container.focus();
    toast('演示模式：←/→ 翻页，L 放大镜，K 聚光灯，Esc 退出', 'info', 3500);
  },
  exitPresentation() {
    const st = this.presenting; if (!st) return;
    this.presenting = null;
    this.el.classList.remove('presenting');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    this.viewer.scrollMode = st.scroll; this.viewer.spreadMode = st.spread;
    setTimeout(() => { this.viewer.currentScaleValue = st.scale; }, 100);
    if (this.spotlight) this.toggleSpotlight();
    if (this.tool === 'loupe') this.toggleLoupe();
  },
  toggleLoupe() {
    if (this.tool === 'loupe') { this.loupe && this.loupe.remove(); this.loupe = null; this.setTool('select'); return; }
    this.setTool('select'); this.tool = 'loupe'; this.container.dataset.tool = 'loupe';
    const lens = h('canvas', { class: 'pdf-loupe', width: 260 * devicePixelRatio, height: 260 * devicePixelRatio });
    this.main.append(lens); this.loupe = lens;
    const hiRes = new Map();
    const move = async (e) => {
      if (this.tool !== 'loupe') { this.container.removeEventListener('mousemove', move); return; }
      const pageEl = e.target.closest && e.target.closest('.page'); if (!pageEl) { lens.style.display = 'none'; return; }
      const n = Number(pageEl.dataset.pageNumber);
      const src = pageEl.querySelector('.canvasWrapper canvas'); if (!src) return;
      const mr = this.main.getBoundingClientRect(), r = src.getBoundingClientRect();
      lens.style.display = ''; lens.style.left = (e.clientX - mr.left - 130) + 'px'; lens.style.top = (e.clientY - mr.top - 130) + 'px';
      // render the page at 3× once and sample from it
      let hi = hiRes.get(n);
      if (!hi && !hiRes.has(n)) { hiRes.set(n, null); this.renderPageCanvas(n, 72 * 3 * Math.max(1, this.viewer.currentScale)).then(c => hiRes.set(n, c)); }
      const img = hi || src;
      const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      const zoom = 2.5, sw = (lens.width / zoom) * (img.width / (r.width * devicePixelRatio)), sh = sw;
      const g = lens.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, lens.width, lens.height);
      g.drawImage(img, fx * img.width - sw / 2, fy * img.height - sh / 2, sw, sh, 0, 0, lens.width, lens.height);
    };
    this.container.addEventListener('mousemove', move);
    toast('放大镜：移动鼠标查看细节，再按 L 关闭');
  },
  toggleSpotlight() {
    if (this.spotlight) { this.spotlight.remove(); this.spotlight = null; return; }
    const sp = h('div', { class: 'pdf-spotlight' });
    this.main.append(sp); this.spotlight = sp;
    const move = (e) => { if (!this.spotlight) { this.main.removeEventListener('mousemove', move); return; } const r = this.main.getBoundingClientRect(); sp.style.setProperty('--x', (e.clientX - r.left) + 'px'); sp.style.setProperty('--y', (e.clientY - r.top) + 'px'); };
    this.main.addEventListener('mousemove', move);
  },

  // ================================================================== region export (snapshot tool)
  startSnapshot() {
    this.setTool('select'); this.tool = 'snap'; this.container.dataset.tool = 'snap'; this.container.classList.add('tool-overlay');
    toast('拖出一个矩形区域：可复制为图片、导出 PNG / 矢量 PDF / SVG');
    const down = (e) => {
      const p = this.pageAt(e); if (!p || e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      this.container.removeEventListener('pointerdown', down, true);
      this.dragRect(p, (rect) => { this.setTool('select'); this.snapshotMenu(p, rect, e); });
    };
    this.container.addEventListener('pointerdown', down, true);
  },
  snapshotMenu(p, rect, e) {
    const pdfR = this.viewRectToPdf(p.vp, rect);
    const page = p.num - 1;
    const base = basename(this.tab.path).replace(/\.pdf$/i, '') + `-p${p.num}-region`;
    const renderPng = async (dpi) => {
      const pg = await this.pdfDoc.getPage(p.num);
      const vp = pg.getViewport({ scale: dpi / 72, rotation: (pg.rotate + this.rot()) % 360 });
      const a = vp.convertToViewportPoint(pdfR.x, pdfR.y + pdfR.h), b = vp.convertToViewportPoint(pdfR.x + pdfR.w, pdfR.y);
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), hh = Math.abs(b[1] - a[1]);
      const cv = document.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(hh);
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      await pg.render({ canvas: cv, canvasContext: g, viewport: vp, transform: [1, 0, 0, 1, -x, -y], annotationMode: S.pdfjs.AnnotationMode.ENABLE_STORAGE }).promise;
      return cv;
    };
    const croppedPdf = async () => {
      await S.ensurePdfLib();
      const src = await S.PDFLib.PDFDocument.load(await this.finalBytes(), { ignoreEncryption: true });
      const out = await S.PDFLib.PDFDocument.create();
      const [pg] = await out.copyPages(src, [page]); out.addPage(pg);
      pg.setCropBox(pdfR.x, pdfR.y, pdfR.w, pdfR.h); pg.setMediaBox(pdfR.x, pdfR.y, pdfR.w, pdfR.h);
      pg.node.delete(S.PDFLib.PDFName.of('Annots'));
      return out.save();
    };
    contextMenu(e.clientX, e.clientY, [
      { label: '复制为图片（300 DPI）', action: async () => { const cv = await renderPng(300); const blob = await new Promise(r => cv.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast('已复制到剪贴板', 'ok'); } },
      { label: '导出 PNG…', action: async () => { const r = await form('导出区域 PNG', [{ key: 'dpi', label: 'DPI', type: 'select', value: '300', options: ['150', '300', '600'].map(v => ({ label: v, value: v })) }]); if (!r) return; const fp = await this.ctx.api.saveDialog({ defaultPath: base + '.png', filters: [{ name: 'PNG', extensions: ['png'] }] }); if (!fp) return; const cv = await renderPng(Number(r.dpi)); const blob = await new Promise(res => cv.toBlob(res, 'image/png')); await this.ctx.api.writeBinary(fp, new Uint8Array(await blob.arrayBuffer())); toast('已导出 ' + basename(fp), 'ok'); } },
      { label: '导出矢量 PDF（适合插入 LaTeX / Word）…', action: async () => { const fp = await this.ctx.api.saveDialog({ defaultPath: base + '.pdf', filters: [{ name: 'PDF', extensions: ['pdf'] }] }); if (!fp) return; await this.ctx.api.writeBinary(fp, await croppedPdf()); toast('已导出矢量 PDF：' + basename(fp), 'ok'); } },
      { label: '导出 SVG（矢量，文字转曲线）…', action: async () => { const fp = await this.ctx.api.saveDialog({ defaultPath: base + '.svg', filters: [{ name: 'SVG', extensions: ['svg'] }] }); if (!fp) return; const { svgs } = await this.ctx.api.pdfEngine('svg', { bytes: await croppedPdf(), pages: [0] }); await this.ctx.api.writeBinary(fp, new TextEncoder().encode(svgs[0])); toast('已导出 SVG：' + basename(fp), 'ok'); } },
    ]);
  },

  // ================================================================== grid view
  toggleGrid(on) {
    const want = on ?? !this.el.classList.contains('grid-view');
    if (want && this.sideMode !== 'thumbs') this.setSide('thumbs');
    this.el.classList.toggle('grid-view', want);
    if (!want) { const cur = this.thumbBox.querySelector('.thumb.on'); if (cur) cur.scrollIntoView({ block: 'nearest' }); }
    if (want && !this._gridDbl) {
      this._gridDbl = true;
      this.thumbBox.addEventListener('dblclick', (e) => { const t = e.target.closest('.thumb'); if (t && this.el.classList.contains('grid-view')) { this.toggleGrid(false); this.viewer.currentPageNumber = Number(t.dataset.page); } });
    }
  },

  async imageRectsOf(n) {
    if (!this.imgRects) this.imgRects = new Map();
    if (!this.imgRects.has(n)) this.imgRects.set(n, await imageRects(await this.pdfDoc.getPage(n)));
    return this.imgRects.get(n);
  },
  // ================================================================== night mode: restore images (photos stay natural)
  async restoreImages(n) {
    const pv0 = this.viewer.getPageView(n - 1); if (!pv0 || !pv0.div || !pv0.pdfPage) return;
    let rects = this.imgRects.get(n);
    if (!rects) {
      rects = await imageRects(pv0.pdfPage);
      this.imgRects.set(n, rects);
    }
    let layer = pv0.div.querySelector(':scope > .img-restore');
    if (layer) layer.remove();
    if (!rects.length) return;
    const ref = pv0.div.querySelector('.canvasWrapper'); if (!ref) return;
    layer = h('div', { class: 'img-restore' });
    Object.assign(layer.style, { left: ref.offsetLeft + 'px', top: ref.offsetTop + 'px', width: ref.offsetWidth + 'px', height: ref.offsetHeight + 'px' });
    const vp = pv0.viewport, k = ref.offsetWidth / vp.width;
    for (const [x0, y0, x1, y1] of rects) {
      const a = vp.convertToViewportPoint(x0, y0), b = vp.convertToViewportPoint(x1, y1);
      const l = Math.min(a[0], b[0]) * k, t = Math.min(a[1], b[1]) * k, w = Math.abs(b[0] - a[0]) * k, hh = Math.abs(b[1] - a[1]) * k;
      if (w < 4 || hh < 4) continue;
      layer.append(h('div', { style: { left: l + 'px', top: t + 'px', width: w + 'px', height: hh + 'px' } }));
    }
    pv0.div.append(layer);
  },

  // ================================================================== second view (same document or another PDF) + compare
  async openSecond(mode, otherPath) {
    if (this.second) this.closeSecond();
    const wrap = h('div', { class: 'pdf-second' });
    const head = h('div', { class: 'second-head' });
    const cont = h('div', { class: 'pdf-container second', tabindex: '0' }, h('div', { class: 'pdfViewer' }));
    wrap.append(head, cont);
    this.main.classList.add('split');
    this.main.append(wrap);
    const eventBus = new S.pv.EventBus();
    const linkService = new S.pv.PDFLinkService({ eventBus });
    const viewer = new S.pv.PDFViewer({ container: cont, viewer: cont.firstChild, eventBus, linkService, l10n: this.viewer.l10n, annotationEditorMode: S.pdfjs.AnnotationEditorType.DISABLE, maxCanvasPixels: 2 ** 24 });
    linkService.setViewer(viewer);
    let doc = this.pdfDoc, title = '第二视图（同一文档，独立滚动和缩放）';
    if (mode === 'other') {
      const { data } = await this.ctx.api.readBinary(otherPath);
      doc = await S.pdfjs.getDocument({ data, worker: S.getWorker(), cMapUrl: S.NM + 'pdfjs-dist/cmaps/', cMapPacked: true, standardFontDataUrl: S.NM + 'pdfjs-dist/standard_fonts/', wasmUrl: S.NM + 'pdfjs-dist/wasm/', useSystemFonts: true }).promise;
      title = '比较：' + basename(otherPath);
    }
    viewer.setDocument(doc); linkService.setDocument(doc);
    eventBus.on('pagesinit', () => { viewer.currentScaleValue = 'page-width'; });
    const sync = h('label', { class: 'muted' }, h('input', { type: 'checkbox', checked: mode === 'other' }), ' 同步滚动');
    head.append(h('span', {}, title), h('span', { class: 'spacer' }), sync, h('button', { class: 'tbtn small', title: '关闭', onclick: () => this.closeSecond() }, '×'));
    this.second = { wrap, viewer, doc, mode, cont, eventBus, sync: sync.querySelector('input') };
    // synced scrolling by page + fraction
    let lock = false;
    const follow = (from, fv, to, tv) => () => {
      if (!this.second || !this.second.sync.checked || lock) return;
      lock = true;
      const n = fv.currentPageNumber, pvw = fv.getPageView(n - 1);
      const frac = pvw && pvw.div ? (from.scrollTop - pvw.div.offsetTop) / pvw.div.offsetHeight : 0;
      const tp = tv.getPageView(Math.min(n, tv.pagesCount) - 1);
      if (tp && tp.div) to.scrollTop = tp.div.offsetTop + frac * tp.div.offsetHeight;
      requestAnimationFrame(() => { lock = false; });
    };
    this._sync1 = follow(this.container, this.viewer, cont, viewer); this._sync2 = follow(cont, viewer, this.container, this.viewer);
    this.container.addEventListener('scroll', this._sync1); cont.addEventListener('scroll', this._sync2);
    return this.second;
  },
  closeSecond() {
    if (!this.second) return;
    this.container.removeEventListener('scroll', this._sync1);
    try { this.second.viewer.setDocument(null); } catch { /* ignore */ }
    if (this.second.mode === 'other') this.second.doc.loadingTask.destroy();
    this.second.wrap.remove(); this.second = null;
    this.main.classList.remove('split');
    this.side.querySelector('[data-id=diff]').style.display = 'none';
    if (this.sideMode === 'diff') this.setSide('thumbs');
  },
  async comparePdf(path) {
    if (!path) { const f = await this.ctx.api.openDialog({ title: '选择要比较的另一个 PDF（例如旧版本）', single: true, filters: [{ name: 'PDF', extensions: ['pdf'] }] }); if (!f.length) return; path = f[0]; }
    const sec = await this.openSecond('other', path);
    toast('正在比较文字…');
    const words = async (doc, own) => {
      const out = [];
      for (let i = 0; i < doc.numPages; i++) {
        const page = await doc.getPage(i + 1);
        const tc = own ? await this.pageTC(i) : await page.getTextContent();
        const lines = T.orderLines(T.linesFromText(tc), page.view[2]);
        const text = T.joinLines(lines.map(l => T.fixLigatures(l.text)));
        for (const w of text.split(/\s+/).filter(Boolean)) out.push({ w, page: i });
      }
      return out;
    };
    const [a, b] = [await words(sec.doc, false), await words(this.pdfDoc, true)];
    const hunks = T.diffHunks(a, b);
    const box = this.diffBox; box.innerHTML = '';
    this.side.querySelector('[data-id=diff]').style.display = '';
    this.setSide('diff');
    if (!hunks) { box.append(h('div', { class: 'muted pad' }, '两个文件差异过大，无法逐词比较。')); return; }
    box.append(h('div', { class: 'ol-toolbar' }, h('b', {}, `${hunks.length} 处不同`), h('span', { class: 'muted', style: { marginLeft: '8px' } }, `左：${basename(this.tab.path)}（当前）  右：${basename(path)}`)));
    if (!hunks.length) box.append(h('div', { class: 'muted pad' }, '文字内容完全相同（图片、排版的差异不在比较范围内）。'));
    hunks.forEach((hk) => {
      box.append(h('div', { class: 'diff-item', onclick: () => {
        this.pushNav();
        this.viewer.currentPageNumber = hk.pageB + 1;
        sec.sync.checked = false;
        sec.viewer.currentPageNumber = hk.pageA + 1;
        this.sInput.value = (hk.ins.join(' ') || hk.post.slice(0, 3).join(' ')).slice(0, 60);
        if (this.sInput.value) this.eventBus.dispatch('find', { source: this, type: '', query: this.sInput.value, caseSensitive: true, highlightAll: true, findPrevious: false });
      } },
      h('div', { class: 'muted' }, `当前第 ${hk.pageB + 1} 页 ↔ 对比文件第 ${hk.pageA + 1} 页`),
      h('div', { html: `${escapeHtml(hk.pre.slice(-5).join(' '))} ${hk.del.length ? `<del>${escapeHtml(hk.del.join(' ').slice(0, 400))}</del>` : ''} ${hk.ins.length ? `<ins>${escapeHtml(hk.ins.join(' ').slice(0, 400))}</ins>` : ''} ${escapeHtml(hk.post.join(' '))}` })));
    });
    // swap so the current document is on the left
    this.main.classList.add('compare');
  },
};

const attEntries = (a) => (!a ? [] : a instanceof Map ? [...a.entries()] : Object.entries(a));
// image placements on a page (PDF space) from the operator list, tracking the CTM
async function imageRects(pdfPage) {
  const OPS = S.pdfjs.OPS;
  const ol = await pdfPage.getOperatorList({ annotationMode: S.pdfjs.AnnotationMode.DISABLE });
  const mul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [], rects = [];
  const unit = (m, x0 = 0, y0 = 0, x1 = 1, y1 = 1) => { const pts = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]); return [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))]; };
  for (let i = 0; i < ol.fnArray.length; i++) {
    const fn = ol.fnArray[i], args = ol.argsArray[i];
    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() || ctm;
    else if (fn === OPS.transform) ctm = mul(args, ctm);
    else if (fn === OPS.paintFormXObjectBegin) { stack.push(ctm); if (args[0]) ctm = mul(Array.from(args[0]), ctm); }
    else if (fn === OPS.paintFormXObjectEnd) ctm = stack.pop() || ctm;
    else if (fn === OPS.beginGroup) { stack.push(ctm); if (args[0] && args[0].matrix) ctm = mul(Array.from(args[0].matrix), ctm); }
    else if (fn === OPS.endGroup) ctm = stack.pop() || ctm;
    else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject || fn === OPS.paintInlineImageXObjectGroup) rects.push(unit(ctm));
    else if (fn === OPS.paintImageXObjectRepeat) { const [, sx, sy, pos] = args; for (let k = 0; k < (pos || []).length; k += 2) rects.push(unit(ctm, pos[k], pos[k + 1], pos[k] + sx, pos[k + 1] + sy)); }
  }
  return rects;
}
