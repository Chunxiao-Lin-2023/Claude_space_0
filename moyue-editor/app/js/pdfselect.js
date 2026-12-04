// Precise text selection, box selection, highlighting and search on per-glyph geometry from MuPDF.
//  • every character has its exact quad, line, block (paragraph / column piece), size, font and fill colour
//  • reading order is computed per page (columns read top-to-bottom, full-width blocks split the flow)
//  • drag = caret-to-caret selection in reading order; the end follows the character under the pointer;
//    gutters / margins snap to the column the drag started in, so it never jumps across columns
//  • Alt+drag = rectangular (box) selection of exactly the characters inside the box
//  • double-click = word, triple-click = line, Shift+click = extend, Ctrl+A = page
//  • highlight / underline / strike-out use the exact glyph boxes; search hits are located glyph-exactly
import { h, toast } from './util.js';
import * as T from './pdftext.js';

let S;
export function installSelect(PdfView, shared) {
  S = shared;
  const P = PdfView.prototype;
  const prev = { setTool: P.setTool, selectionRects: P.selectionRects, getPageTexts: P.getPageTexts, gotoResult: P.gotoResult, clearSearch: P.clearSearch, onSelectionMenu: P.onSelectionMenu, findTodo: P.findTodo, addReplace: P.addReplace, editLineAt: P.editLineAt, onMarkupMouseUp: P.onMarkupMouseUp, runSearch: P.runSearch };
  Object.assign(P, methods(prev));
  PdfView.hooks.ui.push(function () { this.initSelectUi(); });
  PdfView.hooks.open.push(function () { this.docVersion = (this.docVersion || 0) + 1; this.charData = new Map(); this.psel = null; this.pageTexts = null; });
  PdfView.hooks.rendered.push(function (n) { this.prefetchChars(n - 1); this.renderSel(n); this.renderSearchHits(n); });
  PdfView.hooks.dispose.push(function () { if (this._engKey) this.ctx.api.pdfEngine('closeDoc', { key: this._engKey }).catch(() => {}); });
}

function methods(prev) {
  return {
    // the highlight tool marks exactly the dragged characters (real Highlight annotation); pdf.js' own highlighter
    // is only used for encrypted files, which pdf-lib cannot rewrite
    setTool(id) {
      this.clearSel && this.psel && this.clearSel();
      if (id !== 'highlight' || this.encrypted) return prev.setTool.call(this, id);
      this.markupKind = 'highlight';
      const r = prev.setTool.call(this, 'markup');
      this.tool = 'highlight'; this.container.dataset.tool = 'highlight';
      Object.entries(this.toolBtns).forEach(([k, b]) => b.classList.toggle('on', k === 'highlight'));
      this.renderToolOptions();
      return r;
    },
    initSelectUi() {
      this.container.addEventListener('mousedown', (e) => this.onSelDown(e), true);
      this.el.addEventListener('copy', (e) => { if (this.psel && !isEditable(e.target)) { e.clipboardData.setData('text/plain', this.selText()); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
      this.el.addEventListener('keydown', (e) => {
        if (isEditable(e.target)) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && this.psel) { e.preventDefault(); e.stopPropagation(); navigator.clipboard.writeText(this.selText()).then(() => toast('已复制')); }
        else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'a' && ['select', 'markup', 'highlight'].includes(this.tool) && !this.selectedObjs().length && document.activeElement !== this.thumbBox) { e.preventDefault(); e.stopPropagation(); this.selectPageText(this.viewer.currentPageNumber - 1); }
        else if (e.key === 'Escape' && this.psel) { this.clearSel(); }
      }, true);
    },

    // ================================================================ glyph data
    async ensureEngineDoc() {
      if (this._engVer === this.docVersion && this._engKey) return this._engKey;
      if (this._engLoading && this._engLoadingVer === this.docVersion) return this._engLoading;
      this._engLoadingVer = this.docVersion;
      this._engLoading = (async () => {
        const key = 'v' + Math.random().toString(36).slice(2, 9);
        const bytes = this.bytes ? this.bytes.slice() : await this.pdfDoc.getData();
        await this.ctx.api.pdfEngine('openDoc', { key, bytes, password: this.password || '' });
        if (this._engKey) this.ctx.api.pdfEngine('closeDoc', { key: this._engKey }).catch(() => {});
        this._engKey = key; this._engVer = this._engLoadingVer;
        return key;
      })();
      try { return await this._engLoading; } finally { this._engLoading = null; }
    },
    async pageChars(i) {
      if (!this.charData) this.charData = new Map();
      const c = this.charData.get(i);
      if (c) return c.promise || c;
      const ver = this.docVersion;
      const pending = { promise: null };
      this.charData.set(i, pending);
      pending.promise = (async () => {
        try {
          const key = await this.ensureEngineDoc();
          // fetch a few neighbouring pages in one round trip
          const want = [i, i + 1, i + 2].filter(k => k < this.pdfDoc.numPages && (k === i || !this.charData.has(k)));
          want.slice(1).forEach(k => this.charData.set(k, { promise: pending.promise.then(() => this.charData.get(k)) }));
          const { pages } = await this.ctx.api.pdfEngine('chars', { key, pages: want });
          if (ver !== this.docVersion) return null;
          for (const pg of pages) this.charData.set(pg.page, buildPage(pg, (await this.pdfDoc.getPage(pg.page + 1)).view));
          return this.charData.get(i);
        } catch (e) { console.warn('glyph data', e); this.charData.set(i, { failed: true }); return null; }
      })();
      return pending.promise;
    },
    prefetchChars(i) { if (this.charData && !this.charData.has(i)) this.pageChars(i); },
    charsNow(i) { const c = this.charData && this.charData.get(i); return c && c.ord ? c : null; },

    // ================================================================ hit testing
    // pointer in PDF space → caret position (rank in reading order, 0..n)
    caretAt(cd, x, y, prefCol) {
      let best = null, bd = 1e9;
      for (const L of cd.lines) {
        const dy = y < L.y0 ? L.y0 - y : y > L.y1 ? y - L.y1 : 0;
        const dx = x < L.x0 ? L.x0 - x : x > L.x1 ? x - L.x1 : 0;
        let d = dx + dy * 3;
        if (prefCol != null && L.col !== prefCol && L.col !== 'F' && dx > 0) d += 30; // stay in the starting column when in a gutter
        if (d < bd) { bd = d; best = L; }
      }
      if (!best) return null;
      // character inside the line
      let k0 = best.ord0, k1 = best.ord1; // ranks [k0, k1)
      let rank = k1;
      for (let r = k0; r < k1; r++) {
        const ci = cd.ord[r], bx0 = cd.box[ci * 4], bx1 = cd.box[ci * 4 + 2];
        if (x < (bx0 + bx1) / 2) { rank = r; break; }
      }
      return { rank, line: best };
    },
    pdfPointOf(e) {
      const p = this.pageAt(e); if (!p) return null;
      const [x, y] = p.vp.convertToPdfPoint(p.x, p.y);
      return { page: p.num - 1, x, y, p };
    },

    // ================================================================ mouse
    async onSelDown(e) {
      if (e.button !== 0 || this.spaceHand || !['select', 'markup', 'highlight'].includes(this.tool)) return;
      const t = e.target;
      if (!t.closest || !t.closest('.page') || t.closest('.pdf-obj, .pdf-peek, .sticky-pop, .annotationLayer a, .annotationLayer .linkAnnotation, .annotationLayer .buttonWidgetAnnotation, .annotationLayer input, .annotationLayer textarea, .annotationLayer select, .annotationEditorLayer .selectedEditor')) return;
      if (e.ctrlKey || e.metaKey) return; // let thumbnails / objects handle their modifiers
      const hit = this.pdfPointOf(e); if (!hit) return;
      const cd = this.charsNow(hit.page);
      if (!cd) { this.pageChars(hit.page); return; } // first touch on a page: native selection this time
      if (!cd.ord.length) return;
      e.preventDefault(); e.stopPropagation();
      window.getSelection().removeAllRanges();
      this.container.focus({ preventScroll: true });
      // rectangular selection
      if (e.altKey) return this.boxSelect(e, hit);
      const c = this.caretAt(cd, hit.x, hit.y);
      if (!c) return;
      if (e.detail === 2 || e.detail === 3) {
        const [a, b] = e.detail === 2 ? wordAround(cd, c.rank) : [c.line.ord0, c.line.ord1];
        this.psel = { mode: 'range', a: { page: hit.page, r: a }, b: { page: hit.page, r: b } };
        this.renderSel(); this.afterSelect();
        return;
      }
      const anchor = e.shiftKey && this.psel && this.psel.mode === 'range' ? this.psel.a : { page: hit.page, r: c.rank };
      const startCol = c.line.col;
      this.psel = { mode: 'range', a: anchor, b: { page: hit.page, r: c.rank } };
      this.renderSel();
      let moved = false, lastEv = e;
      const update = (ev) => {
        const h2 = this.pdfPointOf(ev); if (!h2) return;
        const cd2 = this.charsNow(h2.page); if (!cd2) { this.pageChars(h2.page); return; }
        const c2 = this.caretAt(cd2, h2.x, h2.y, h2.page === anchor.page ? startCol : null); if (!c2) return;
        this.psel.b = { page: h2.page, r: c2.rank };
        this.renderSel();
      };
      const move = (ev) => { moved = true; lastEv = ev; update(ev); };
      // auto-scroll while dragging near the top / bottom edge
      const timer = setInterval(() => {
        if (!moved) return;
        const r = this.container.getBoundingClientRect();
        const dy = lastEv.clientY < r.top + 30 ? -18 : lastEv.clientY > r.bottom - 30 ? 18 : 0;
        if (dy) { this.container.scrollTop += dy; update(lastEv); }
      }, 40);
      const up = () => {
        clearInterval(timer);
        window.removeEventListener('mousemove', move, true); window.removeEventListener('mouseup', up, true);
        if (!moved && !e.shiftKey && cmpPos(this.psel.a, this.psel.b) === 0) { this.clearSel(); return; }
        this.afterSelect();
      };
      window.addEventListener('mousemove', move, true); window.addEventListener('mouseup', up, true);
    },
    boxSelect(e, hit) {
      const p = hit.p;
      const ghost = h('div', { class: 'pdf-cover-preview', style: { background: 'rgba(47,129,247,.08)', border: '1px dashed #2f81f7' } });
      p.pageEl.append(ghost);
      const pr = p.pageEl.getBoundingClientRect(), offX = p.r.left - pr.left, offY = p.r.top - pr.top;
      const x0 = p.x, y0 = p.y;
      const cd = this.charsNow(hit.page);
      const move = (ev) => {
        const x1 = Math.max(0, Math.min(p.vp.width, (ev.clientX - p.r.left) * p.k)), y1 = Math.max(0, Math.min(p.vp.height, (ev.clientY - p.r.top) * p.k));
        Object.assign(ghost.style, { left: (offX + Math.min(x0, x1) / p.k) + 'px', top: (offY + Math.min(y0, y1) / p.k) + 'px', width: Math.abs(x1 - x0) / p.k + 'px', height: Math.abs(y1 - y0) / p.k + 'px' });
        const a = p.vp.convertToPdfPoint(Math.min(x0, x1), Math.min(y0, y1)), b = p.vp.convertToPdfPoint(Math.max(x0, x1), Math.max(y0, y1));
        const rx0 = Math.min(a[0], b[0]), rx1 = Math.max(a[0], b[0]), ry0 = Math.min(a[1], b[1]), ry1 = Math.max(a[1], b[1]);
        const ranks = [];
        for (let r = 0; r < cd.ord.length; r++) {
          const ci = cd.ord[r], cx = (cd.box[ci * 4] + cd.box[ci * 4 + 2]) / 2, cy = (cd.box[ci * 4 + 1] + cd.box[ci * 4 + 3]) / 2;
          if (cx >= rx0 && cx <= rx1 && cy >= ry0 && cy <= ry1) ranks.push(r);
        }
        this.psel = { mode: 'box', page: hit.page, ranks };
        this.renderSel();
      };
      const up = () => { window.removeEventListener('mousemove', move, true); window.removeEventListener('mouseup', up, true); ghost.remove(); if (!this.psel || !this.psel.ranks || !this.psel.ranks.length) this.clearSel(); else this.afterSelect(); };
      window.addEventListener('mousemove', move, true); window.addEventListener('mouseup', up, true);
    },
    afterSelect() {
      if (this.tool === 'markup') this.addMarkupFromSelection(this.markupKind);
      else if (this.tool === 'highlight') this.addMarkupFromSelection('highlight');
    },
    onMarkupMouseUp() { if (!this.psel && (this.tool === 'markup' || this.tool === 'highlight')) setTimeout(() => window.getSelection().toString() && this.addMarkupFromSelection(this.tool === 'highlight' ? 'highlight' : this.markupKind), 0); },
    selectPageText(page) {
      const cd = this.charsNow(page); if (!cd) { this.pageChars(page).then(() => this.selectPageText(page)); return; }
      this.psel = { mode: 'range', a: { page, r: 0 }, b: { page, r: cd.ord.length } };
      this.renderSel();
    },
    clearSel() { this.psel = null; this.container.querySelectorAll('.psel-layer').forEach(l => l.remove()); },

    // ================================================================ selection → per page rank ranges / rects / text
    selRanges() {
      const s = this.psel; if (!s) return [];
      if (s.mode === 'box') return [{ page: s.page, ranks: s.ranks }];
      let [a, b] = cmpPos(s.a, s.b) <= 0 ? [s.a, s.b] : [s.b, s.a];
      const out = [];
      for (let pg = a.page; pg <= b.page; pg++) {
        const cd = this.charsNow(pg); if (!cd) continue;
        const from = pg === a.page ? a.r : 0, to = pg === b.page ? b.r : cd.ord.length;
        if (to > from) out.push({ page: pg, from, to });
      }
      return out;
    },
    // line-merged rectangles in PDF space for each page: [[x0,y0,x1,y1], ...]
    selRects() {
      const byPage = new Map();
      for (const sp of this.selRanges()) {
        const cd = this.charsNow(sp.page); if (!cd) continue;
        const ranks = sp.ranks || range(sp.from, sp.to);
        const rects = [];
        let cur = null;
        for (const r of ranks) {
          const ci = cd.ord[r], L = cd.lineOf[ci];
          const x0 = cd.box[ci * 4], x1 = cd.box[ci * 4 + 2];
          if (/\s/.test(cd.text[ci]) && (!cur || cur.L !== L)) continue;
          if (cur && cur.L === L && x0 >= cur.x1 - 2) { cur.x1 = Math.max(cur.x1, x1); }
          else { if (cur) rects.push(cur); cur = { L, x0, x1, y0: cd.lines[L].y0, y1: cd.lines[L].y1 }; }
        }
        if (cur) rects.push(cur);
        // trim trailing spaces from rects
        byPage.set(sp.page, rects.filter(r => r.x1 - r.x0 > 0.3).map(r => [r.x0, r.y0, r.x1, r.y1]));
      }
      return byPage;
    },
    selText({ clean = true } = {}) {
      const parts = [];
      for (const sp of this.selRanges()) {
        const cd = this.charsNow(sp.page); if (!cd) continue;
        const ranks = sp.ranks || range(sp.from, sp.to);
        let s = '', lastL = -1;
        for (const r of ranks) {
          const ci = cd.ord[r], L = cd.lineOf[ci];
          if (lastL >= 0 && L !== lastL) s = s.replace(/[ \t]+$/, '') + '\n';
          s += cd.text[ci]; lastL = L;
        }
        parts.push(s.trim());
      }
      const raw = parts.join('\n');
      if (!clean) return raw;
      return this.copyJoin ? T.cleanCopy(raw, { vocab: this.vocab || (this.pageTexts ? (this.vocab = T.buildVocab(this.pageTexts)) : null) }) : T.fixLigatures(raw);
    },
    selectionRects() {
      if (!this.psel) return prev.selectionRects.call(this);
      const byPage = this.selRects();
      for (const [k, v] of byPage) if (!v.length) byPage.delete(k);
      if (!byPage.size) return null;
      return { byPage, text: this.selText({ clean: false }) };
    },
    addMarkupFromSelection(kind) {
      const s = this.selectionRects(); if (!s || !s.byPage.size) return false;
      this.pushObjHistory({ underline: '下划线', strike: '删除线', squiggly: '波浪线', highlight: '高亮' }[kind]);
      const color = kind === 'highlight' ? (this.colors.highlight || '#FFFF98') : this.colors.markup;
      for (const [page, rects] of s.byPage) {
        const xs = rects.flatMap(r => [r[0], r[2]]), ys = rects.flatMap(r => [r[1], r[3]]);
        this.objects.push({ id: this.objSeq++, type: 'markup', kind, page, rects, text: s.text, color, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) });
        this.renderObjects(page + 1);
      }
      window.getSelection().removeAllRanges();
      this.clearSel();
      this.markDirty();
      return true;
    },
    onSelectionMenu(e) {
      if (!this.psel || !e.target.closest('.page')) return prev.onSelectionMenu.call(this, e);
      e.preventDefault(); e.stopPropagation();
      const menu = [
        { label: '复制', hint: 'Ctrl+C', action: () => navigator.clipboard.writeText(this.selText()).then(() => toast('已复制')) },
        { label: '复制（保留原换行）', action: () => navigator.clipboard.writeText(this.selText({ clean: false })).then(() => toast('已复制')) },
        { label: '在文档中搜索', action: () => { this.setSide('search'); this.sInput.value = this.selText({ clean: true }).slice(0, 80); this.runSearch(); } },
      ];
      if (!this.encrypted) menu.push({ sep: true },
        ...[['highlight', '▍ 高亮'], ['underline', 'U̲ 下划线'], ['strike', 'S̶ 删除线'], ['squiggly', '〰 波浪线']].map(([k, l]) => ({ label: l, action: () => this.addMarkupFromSelection(k) })),
        { label: '🗨 添加便签（引用选中文字）', action: () => { const s = this.selectionRects(); if (!s) return; const [page, rects] = [...s.byPage][0]; const r = rects[0]; const o = this.addObject({ type: 'sticky', page, x: r[2] + 2, y: r[3] - 10, w: 20, h: 20, color: this.colors.sticky, text: `“${s.text.trim().slice(0, 80)}”\n`, author: this.author, time: new Date().toISOString(), replies: [] }, false, '便签'); this.clearSel(); setTimeout(() => this.openSticky(o), 30); } },
        { label: '✎ 原位修改这段文字', action: () => { const s = this.selectionRects(); if (!s) return; const [page, rects] = [...s.byPage][0]; this.clearSel(); this.replaceRects(page, rects); } });
      import('./util.js').then(({ contextMenu }) => contextMenu(e.clientX, e.clientY, menu));
    },
    replaceRects(page, rects) {
      const xs = rects.flatMap(r => [r[0], r[2]]), ys = rects.flatMap(r => [r[1], r[3]]);
      const view = this.viewer.getPageView(page), vp = view.viewport;
      const a = vp.convertToViewportPoint(Math.min(...xs), Math.max(...ys)), b = vp.convertToViewportPoint(Math.max(...xs), Math.min(...ys));
      const ref = view.div.querySelector('.canvasWrapper'), rr = ref.getBoundingClientRect();
      const p = { pageEl: view.div, num: page + 1, pageView: view, vp, r: rr, k: vp.width / rr.width };
      return this.addReplace(p, { vx0: Math.min(a[0], b[0]), vy0: Math.min(a[1], b[1]), vx1: Math.max(a[0], b[0]), vy1: Math.max(a[1], b[1]) }, { inplace: true });
    },

    // ================================================================ drawing the selection
    renderSel(pageNumber) {
      if (!this.viewer) return;
      const rects = this.psel ? this.selRects() : new Map();
      const pages = pageNumber ? [pageNumber - 1] : [...new Set([...rects.keys(), ...[...this.container.querySelectorAll('.psel-layer')].map(l => Number(l.dataset.page))])];
      for (const pg of pages) {
        const view = this.viewer.getPageView(pg); if (!view || !view.div) continue;
        let layer = view.div.querySelector(':scope > .psel-layer');
        const list = rects.get(pg);
        if (!list || !list.length) { if (layer) layer.remove(); continue; }
        if (!layer) { layer = h('div', { class: 'psel-layer', 'data-page': pg }); view.div.append(layer); }
        placeLayer(layer, view);
        const vp = view.viewport, k = layer.offsetWidth / vp.width || 1;
        layer.innerHTML = '';
        for (const [x0, y0, x1, y1] of list) {
          const a = vp.convertToViewportPoint(x0, y1), b = vp.convertToViewportPoint(x1, y0);
          layer.append(h('div', { style: { left: Math.min(a[0], b[0]) * k + 'px', top: Math.min(a[1], b[1]) * k + 'px', width: Math.abs(b[0] - a[0]) * k + 'px', height: Math.abs(b[1] - a[1]) * k + 'px' } }));
        }
      }
    },

    // ================================================================ search on glyphs
    async getPageTexts() {
      if (this.pageTexts && this.pageTextsDoc === this.pdfDoc) return this.pageTexts;
      const doc = this.pdfDoc, n = doc.numPages;
      try {
        await this.ensureEngineDoc();
        const out = new Array(n), maps = new Array(n), cmap = new Array(n);
        for (let i = 0; i < n; i += 8) {
          if (this.findCount && n > 16) this.findCount.textContent = `正在建立索引… ${Math.min(i + 8, n)}/${n}`;
          await Promise.all(range(i, Math.min(n, i + 8)).map(k => this.pageChars(k)));
          if (doc !== this.pdfDoc) return [];
        }
        for (let i = 0; i < n; i++) {
          const cd = this.charsNow(i);
          if (!cd) throw new Error('no glyph data');
          out[i] = cd.str; cmap[i] = cd.strMap;
          maps[i] = cd.lines.length ? cd.lineStarts.map(([off, L]) => [off, 1 - (cd.lines[L].y1 - cd.view[1]) / (cd.view[3] - cd.view[1])]) : [];
        }
        this.pageTexts = out; this.pageItemMaps = maps; this.pageCharMaps = cmap; this.pageTextsDoc = doc;
        return out;
      } catch (e) {
        console.warn('glyph search index unavailable, using pdf.js text', e);
        this.pageCharMaps = null;
        return prev.getPageTexts.call(this);
      }
    },
    async runSearch() { this.searchHits = null; await prev.runSearch.call(this); },
    gotoResult(i) {
      const r = this.sResults && this.sResults[i];
      const map = r && this.pageCharMaps && this.pageCharMaps[r.page];
      const cd = r && this.charsNow(r.page);
      if (!map || !cd || r.tag) return prev.gotoResult.call(this, i);
      this.pushNav && this.pushNav();
      this.sCur = i;
      this.sList.querySelectorAll('.sr-match.on').forEach(x => x.classList.remove('on'));
      const el = this.sList.querySelector(`.sr-match[data-i="${i}"]`); if (el) { el.classList.add('on'); el.scrollIntoView({ block: 'nearest' }); }
      this.findCount.textContent = `${i + 1} / ${this.sResults.length}`;
      // exact glyph rectangles for this hit + all other hits on the same page
      const rectsFor = (res) => { const ranks = []; for (let k = res.index; k < res.index + res.text.length; k++) { const ci = map[k]; if (ci >= 0) ranks.push(cd.rank[ci]); } return lineRects(cd, ranks); };
      this.searchHits = { page: r.page, cur: rectsFor(r), others: this.sResults.filter(x => x.page === r.page && x !== r).flatMap(rectsFor) };
      this.eventBus.dispatch('findbarclose', { source: this });
      const c = this.searchHits.cur[0];
      if (c) this.viewer.scrollPageIntoView({ pageNumber: r.page + 1, destArray: [null, { name: 'XYZ' }, Math.max(0, c[0] - 60), c[3] + 90, null] });
      else this.viewer.currentPageNumber = r.page + 1;
      this.container.querySelectorAll('.psearch-layer').forEach(l => { if (Number(l.dataset.page) !== r.page) l.remove(); });
      this.renderSearchHits(r.page + 1);
    },
    clearSearch() { this.searchHits = null; this.container.querySelectorAll('.psearch-layer').forEach(l => l.remove()); return prev.clearSearch.call(this); },
    renderSearchHits(n) {
      const hs = this.searchHits; if (!hs || hs.page !== n - 1) return;
      const view = this.viewer.getPageView(n - 1); if (!view || !view.div) return;
      let layer = view.div.querySelector(':scope > .psearch-layer');
      if (!layer) { layer = h('div', { class: 'psearch-layer', 'data-page': n - 1 }); view.div.append(layer); }
      placeLayer(layer, view);
      const vp = view.viewport, k = layer.offsetWidth / vp.width || 1;
      layer.innerHTML = '';
      const add = ([x0, y0, x1, y1], cls) => { const a = vp.convertToViewportPoint(x0, y1), b = vp.convertToViewportPoint(x1, y0); layer.append(h('div', { class: cls, style: { left: Math.min(a[0], b[0]) * k + 'px', top: Math.min(a[1], b[1]) * k + 'px', width: Math.abs(b[0] - a[0]) * k + 'px', height: Math.abs(b[1] - a[1]) * k + 'px' } })); };
      hs.others.forEach(r => add(r, 'hit'));
      hs.cur.forEach(r => add(r, 'hit cur'));
    },

    // ================================================================ exact text / font / colour inside a box (replace, in-place edit)
    async charsInRect(page, rect) {
      const cd = await this.pageChars(page); if (!cd || !cd.ord) return null;
      const ranks = [];
      for (let r = 0; r < cd.ord.length; r++) {
        const ci = cd.ord[r], cx = (cd.box[ci * 4] + cd.box[ci * 4 + 2]) / 2, cy = (cd.box[ci * 4 + 1] + cd.box[ci * 4 + 3]) / 2;
        if (cx >= rect.x && cx <= rect.x + rect.w && cy >= rect.y && cy <= rect.y + rect.h) ranks.push(r);
      }
      if (!ranks.length) return { text: '', count: 0 };
      let text = '', lastL = -1, lineW = 0, x0 = 1e9, x1 = -1e9;
      const fontCount = new Map(), colCount = new Map(), sizes = [];
      for (const r of ranks) {
        const ci = cd.ord[r], L = cd.lineOf[ci];
        if (lastL >= 0 && L !== lastL) { text = text.replace(/\s+$/, '') + '\n'; lineW = Math.max(lineW, x1 - x0); x0 = 1e9; x1 = -1e9; }
        text += cd.text[ci]; lastL = L;
        if (cd.text[ci].trim()) {
          x0 = Math.min(x0, cd.box[ci * 4]); x1 = Math.max(x1, cd.box[ci * 4 + 2]);
          sizes.push(cd.size[ci]);
          const fn = cd.fonts[cd.font[ci]]; fontCount.set(fn, (fontCount.get(fn) || 0) + 1);
          colCount.set(cd.color[ci], (colCount.get(cd.color[ci]) || 0) + 1);
        }
      }
      lineW = Math.max(lineW, x1 - x0);
      sizes.sort((a, b) => a - b);
      const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      const col = top(colCount) ?? 0;
      return { text: T.fixLigatures(text.trim()), size: sizes[Math.floor(sizes.length / 2)] || 0, font: top(fontCount) || '', color: '#' + col.toString(16).padStart(6, '0'), width: lineW > 0 ? lineW : 0, count: ranks.length };
    },
    async editLineAt(p, e) {
      const cd = await this.pageChars(p.num - 1);
      if (!cd || !cd.ord) return prev.editLineAt.call(this, p, e);
      const [x, y] = p.vp.convertToPdfPoint(p.x, p.y);
      const L = cd.lines.find(l => x >= l.x0 - 2 && x <= l.x1 + 2 && y >= l.y0 - 1 && y <= l.y1 + 1);
      if (!L) return toast('这里没有可识别的文字（可能是图片或曲线），可框选后用“替换”', 'warn');
      return this.replaceRects(p.num - 1, [[L.x0, L.y0, L.x1, L.y1]]);
    },

    // ================================================================ TODO / coloured text from the real fill colours
    async findTodo() {
      try { await this.getPageTexts(); } catch { /* ignore */ }
      if (!this.pageCharMaps) return prev.findTodo.call(this);
      this.setSide('search');
      this.sList.innerHTML = '';
      const res = [];
      const re = /\b(TODO|TBD|TBA|FIXME|XXX)\b|待定|待补充|待确认|待完善|\?\?/g;
      for (let p = 0; p < this.pdfDoc.numPages; p++) {
        const cd = this.charsNow(p); if (!cd) continue;
        const flat = cd.str.replace(/\n/g, ' ');
        let m; re.lastIndex = 0;
        while ((m = re.exec(flat))) res.push({ page: p, index: m.index, text: m[0], pre: flat.slice(Math.max(0, m.index - 30), m.index), post: flat.slice(m.index + m[0].length, m.index + m[0].length + 60), tag: '占位' });
        // runs of coloured (not black / grey / blue-link) characters, in reading order
        let run = null;
        const flush = () => { if (run && run.text.trim().length > 1) res.push({ page: p, index: run.index, text: run.text.trim(), pre: '', post: '', tag: run.name }); run = null; };
        for (let k = 0; k < cd.str.length; k++) {
          const ci = cd.strMap[k];
          if (ci < 0) { if (run) run.text += ' '; continue; }
          const c = cd.color[ci], r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          const name = mx - mn < 60 ? null : r > g + 40 && r > b + 40 ? (g > 120 ? '橙/黄色' : '红色') : g > r + 30 && g > b ? '绿色' : b > r + 30 && b > g ? null : '彩色';
          if (!cd.text[ci].trim()) { if (run) run.text += cd.text[ci]; continue; }
          if (name && run && run.name === name) run.text += cd.text[ci];
          else { flush(); if (name) run = { name, text: cd.text[ci], index: k }; }
        }
        flush();
      }
      res.sort((a, b) => a.page - b.page || a.index - b.index);
      this.sResults = res; this.sCur = -1;
      this.findCount.textContent = res.length ? `${res.length} 处待办 / 彩色文字（按真实文字颜色，不含蓝色链接）` : '没有找到 TODO 或彩色文字';
      let lastPage = -1;
      res.forEach((r, i) => {
        if (r.page !== lastPage) { this.sList.append(h('div', { class: 'sr-page' }, `第 ${r.page + 1} 页`)); lastPage = r.page; }
        this.sList.append(h('div', { class: 'sr-match', 'data-i': i, onclick: () => this.gotoResultExact(i) }, h('span', { class: 'sr-tag' }, r.tag), h('span', {}, r.pre), h('mark', {}, r.text), h('span', {}, r.post)));
      });
      this.updateSearchMarks && this.updateSearchMarks();
    },
    gotoResultExact(i) { const r = this.sResults[i]; const saved = r.tag; r.tag = null; try { this.gotoResult(i); } finally { r.tag = saved; } },
  };
}

// ---------------------------------------------------------------- page model
// lines (from MuPDF), columns, reading order, search string ↔ glyph map
function buildPage(pg, view) {
  const n = pg.text.length, box = pg.box;
  const lines = [], lineOf = new Int32Array(n);
  const byId = new Map();
  for (let i = 0; i < n; i++) {
    const id = pg.line[i];
    let L = byId.get(id);
    if (!L) { L = { id, block: pg.block[i], chars: [], x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; byId.set(id, L); lines.push(L); }
    L.chars.push(i);
    if (pg.text[i].trim()) { L.x0 = Math.min(L.x0, box[i * 4]); L.x1 = Math.max(L.x1, box[i * 4 + 2]); L.y0 = Math.min(L.y0, box[i * 4 + 1]); L.y1 = Math.max(L.y1, box[i * 4 + 3]); }
  }
  for (const L of lines) if (L.x1 < L.x0) { const i = L.chars[0]; L.x0 = box[i * 4]; L.x1 = box[i * 4 + 2]; L.y0 = box[i * 4 + 1]; L.y1 = box[i * 4 + 3]; }
  // within a line: left → right (MuPDF already is, but be safe for odd content streams)
  for (const L of lines) L.chars.sort((a, b) => box[a * 4] - box[b * 4]);
  // columns: blocks entirely in the left / right half; full-width blocks split the flow
  const [vx0, , vx1] = view;
  const mid = (vx0 + vx1) / 2;
  const blocks = new Map();
  for (const L of lines) { let B = blocks.get(L.block); if (!B) { B = { id: L.block, lines: [], x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; blocks.set(L.block, B); } B.lines.push(L); B.x0 = Math.min(B.x0, L.x0); B.x1 = Math.max(B.x1, L.x1); B.y0 = Math.min(B.y0, L.y0); B.y1 = Math.max(B.y1, L.y1); }
  const bl = [...blocks.values()];
  for (const B of bl) B.col = B.x1 < mid + 8 ? 'L' : B.x0 > mid - 8 ? 'R' : 'F';
  const twoCol = bl.filter(b => b.col === 'L').length > 1 && bl.filter(b => b.col === 'R').length > 1;
  let orderedBlocks;
  if (!twoCol) { orderedBlocks = bl.sort((a, b) => b.y1 - a.y1 || a.x0 - b.x0); bl.forEach(b => { b.col = 'F'; }); }
  else {
    orderedBlocks = [];
    const sorted = bl.sort((a, b) => b.y1 - a.y1 || a.x0 - b.x0);
    let Lb = [], Rb = [];
    const flush = () => { orderedBlocks.push(...Lb, ...Rb); Lb = []; Rb = []; };
    for (const B of sorted) { if (B.col === 'L') Lb.push(B); else if (B.col === 'R') Rb.push(B); else { flush(); orderedBlocks.push(B); } }
    flush();
  }
  const ord = [], orderedLines = [];
  for (const B of orderedBlocks) {
    B.lines.sort((a, b) => b.y1 - a.y1 || a.x0 - b.x0);
    for (const L of B.lines) { L.col = B.col; L.ord0 = ord.length; ord.push(...L.chars); L.ord1 = ord.length; orderedLines.push(L); }
  }
  const rank = new Int32Array(n);
  ord.forEach((ci, r) => { rank[ci] = r; });
  orderedLines.forEach((L, li) => { for (const ci of L.chars) lineOf[ci] = li; L.idx = li; });
  // search string with "\n" between lines; strMap: string offset → glyph index (-1 for inserted breaks)
  let str = ''; const strMap = []; const lineStarts = [];
  for (const L of orderedLines) {
    if (str) { str += '\n'; strMap.push(-1); }
    lineStarts.push([str.length, L.idx]);
    for (const ci of L.chars) { const ch = pg.text[ci].replace(/[\uFB00-\uFB06]|[\u{1D400}-\u{1D7FF}]/u, (c) => c.normalize('NFKC')); for (let q = 0; q < ch.length; q++) { str += ch[q]; strMap.push(ci); } }
  }
  return { ...pg, lines: orderedLines, lineOf, ord: Int32Array.from(ord), rank, str, strMap: Int32Array.from(strMap), lineStarts, view };
}

function lineRects(cd, ranks) {
  const out = []; let cur = null;
  for (const r of ranks.sort((a, b) => a - b)) {
    const ci = cd.ord[r], L = cd.lineOf[ci];
    const x0 = cd.box[ci * 4], x1 = cd.box[ci * 4 + 2];
    if (cur && cur.L === L) cur.x1 = Math.max(cur.x1, x1);
    else { if (cur) out.push(cur); cur = { L, x0, x1, y0: cd.lines[L].y0, y1: cd.lines[L].y1 }; }
  }
  if (cur) out.push(cur);
  return out.map(r => [r.x0, r.y0, r.x1, r.y1]);
}
function wordAround(cd, rank) {
  const isW = (r) => { if (r < 0 || r >= cd.ord.length) return false; const ch = cd.text[cd.ord[r]]; return /[\p{L}\p{N}_\-]/u.test(ch) && !/[　-鿿]/.test(ch); };
  let r = Math.min(rank, cd.ord.length - 1);
  if (!isW(r) && isW(r - 1)) r--;
  if (!isW(r)) return [r, r + 1]; // CJK / punctuation: one character
  let a = r, b = r;
  const L = cd.lineOf[cd.ord[r]];
  while (a > 0 && isW(a - 1) && cd.lineOf[cd.ord[a - 1]] === L) a--;
  while (b < cd.ord.length - 1 && isW(b + 1) && cd.lineOf[cd.ord[b + 1]] === L) b++;
  return [a, b + 1];
}
function placeLayer(layer, view) {
  const ref = view.div.querySelector('.canvasWrapper');
  if (ref) Object.assign(layer.style, { left: ref.offsetLeft + 'px', top: ref.offsetTop + 'px', width: ref.offsetWidth + 'px', height: ref.offsetHeight + 'px' });
}
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
const cmpPos = (p, q) => p.page - q.page || p.r - q.r;
const isEditable = (t) => !!(t && t.closest && t.closest('input,textarea,select,[contenteditable="true"],[contenteditable="plaintext-only"]'));
