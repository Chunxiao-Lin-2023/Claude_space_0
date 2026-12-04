// PDF editing, second layer: rich text boxes (per-character bold / italic / colour / super- & subscript), rotation,
// line & letter spacing, shapes, underline / strike-out / squiggly / highlight markup, sticky notes with replies,
// form fields, true redaction, in-place text editing, multi-select with snapping / align / distribute,
// one undo history for everything (+ history panel), clipboard paste, stamps and typed signatures,
// certificate signing & verification, form data import / export / flatten, glyph fallback, TTC font preview.
import { h, toast, prompt, confirmBox, form, contextMenu, basename, escapeHtml, infoBox } from './util.js';
import * as D from './pdfdraw.js';

let S;
const faces = new Map(); // font path → { family, fk, ready }

export function installEdit(PdfView, shared) {
  S = shared;
  const P = PdfView.prototype;
  const prev = { makeViewer: P.makeViewer, onKey: P.onKey, setTool: P.setTool, currentBytes: P.currentBytes, onPointerDown: P.onPointerDown, signMenu: P.signMenu };
  Object.assign(P, methods(prev));
  PdfView.hooks.ui.push(function () { this.initEditUi(); });
}

const SHAPES = [['rect', '▭ 矩形'], ['ellipse', '◯ 椭圆'], ['line', '╱ 直线'], ['arrow', '➝ 箭头'], ['cloud', '☁ 云形框']];
const MARKUPS = [['underline', 'U̲ 下划线'], ['strike', 'S̶ 删除线'], ['squiggly', '〰 波浪线'], ['highlight', '▍ 高亮（批注）']];
const FIELDS = [['text', '文本框'], ['checkbox', '复选框'], ['dropdown', '下拉列表'], ['radio', '单选按钮组']];
const STAMPS = [['已批准', 'APPROVED', '#1a7f37'], ['草稿', 'DRAFT', '#6e7781'], ['机密', 'CONFIDENTIAL', '#cf222e'], ['已审阅', 'REVIEWED', '#0969da'], ['作废', 'VOID', '#cf222e'], ['已收到', 'RECEIVED', '#8250df']];
const isCjk = (ch) => /[⺀-鿿豈-﫿＀-￯　-〿]/.test(ch);
const clone = (x) => JSON.parse(JSON.stringify(x));

function methods(prev) {
  return {
    // ================================================================ UI
    initEditUi() {
      this.shapeKind = 'rect'; this.markupKind = 'underline'; this.fieldKind = 'text';
      this.selIds = new Set();
      this.shapeStyle = { lw: 2, fill: null, dash: false, opacity: 1 };
      this.colors.shape = '#e5534b'; this.colors.markup = '#e5534b'; this.colors.sticky = '#f2cc60'; this.colors.redact = '#000000';
      this.textStyle = { ...this.textStyle, italic: false, lh: 1.25, cs: 0 };
      const tg = this.toolBtns.select.parentElement;
      const tb = (label, title, fn, cls = '') => h('button', { class: 'tbtn ' + cls, title, onclick: fn }, label);
      const add = (id, label, title, fn) => { const b = tb(label, title, fn || (() => this.setTool(id)), 'tool'); this.toolBtns[id] = b; tg.append(b); };
      add('shape', '◇ 形状▾', '形状：矩形、椭圆、直线、箭头、云形框（标准 PDF 注释，可在其他阅读器中编辑）', (e) => this.kindMenu(e.currentTarget, SHAPES, (k) => { this.shapeKind = k; this.setTool('shape'); }));
      add('markup', 'U̲ 标注▾', '选中文字后加下划线 / 删除线 / 波浪线 / 高亮（也可在选中文字后右键）', (e) => this.kindMenu(e.currentTarget, MARKUPS, (k) => { this.markupKind = k; this.setTool('markup'); }));
      add('sticky', '🗨 便签', '便签批注：点击页面放置，可回复讨论 (O)');
      add('field', '☐ 表单▾', '添加表单域：文本框、复选框、下拉列表、单选按钮', (e) => this.kindMenu(e.currentTarget, FIELDS, (k) => { this.fieldKind = k; this.setTool('field'); }));
      add('redact', '■ 涂黑', '真正的涂黑：保存时把框内的文字、图片像素和线条从文件中删除，无法恢复 (X)');
      add('edittext', '✎ 改字', '原位改字：点击一行文字（或框选一段），删除原文字并在原处用相近字体重写 (E)');
      add('snap', '⬚ 截图', '截取区域：复制为图片，导出 PNG / 矢量 PDF / SVG', () => this.startSnapshot());
      // extra style controls
      const sb = (label, title, fn, cls = '') => h('button', { class: 'tbtn style-btn ' + cls, title, onclick: fn }, label);
      this.italicBtn = sb('I', '斜体', () => this.toggleRunStyle('i', 'italic'), 'it');
      this.strikeBtn = sb('S', '删除线', () => this.toggleRunStyle('s', 'strikeThrough'), 'st');
      this.supBtn = sb('x²', '上标（编辑时作用于选中文字）', () => this.toggleRunStyle('sup', 'superscript'));
      this.subBtn = sb('x₂', '下标（编辑时作用于选中文字）', () => this.toggleRunStyle('sub', 'subscript'));
      this.lhSel = h('select', { title: '行距', onchange: (e) => this.setObjProp('lh', Number(e.target.value), '行距') }, ...[1, 1.15, 1.25, 1.5, 1.75, 2].map(v => h('option', { value: v }, `行距 ${v}`)));
      this.csInput = h('input', { type: 'number', step: '0.1', class: 'num-input', title: '字距（pt，可为负）', onchange: (e) => this.setObjProp('cs', Number(e.target.value) || 0, '字距') });
      this.textOpts.append(this.italicBtn, this.strikeBtn, this.supBtn, this.subBtn, this.lhSel, this.csInput);
      this.lwSel = h('select', { title: '线宽', onchange: (e) => this.setObjProp('lw', Number(e.target.value), '线宽') }, ...[0.5, 1, 1.5, 2, 3, 4, 6, 8].map(v => h('option', { value: v }, `${v} pt`)));
      this.fillBtn = sb('▉', '填充（浅色）', () => { const o = this.selectedObj(); const cur = o ? o.fill : this.shapeStyle.fill; this.setObjProp('fill', cur ? null : lighten(o ? o.color : this.colors.shape), '填充'); }, '');
      this.dashBtn = sb('┄', '虚线', () => { const o = this.selectedObj(); this.setObjProp('dash', !(o ? o.dash : this.shapeStyle.dash), '虚线'); });
      this.opSel = h('select', { title: '不透明度', onchange: (e) => this.setObjProp('opacity', Number(e.target.value), '不透明度') }, ...[1, 0.8, 0.6, 0.4, 0.25].map(v => h('option', { value: v }, `${Math.round(v * 100)}%`)));
      this.shapeOpts = h('div', { class: 'tgroup' }, this.lwSel, this.fillBtn, this.dashBtn, this.opSel);
      this.angleInput = h('input', { type: 'number', step: '1', class: 'num-input', title: '旋转角度（°，顺时针）', onchange: (e) => this.setObjProp('angle', ((Number(e.target.value) || 0) % 360 + 360) % 360, '旋转') });
      this.alignBtn2 = sb('⊞ 对齐▾', '对齐 / 分布（选中多个对象）', (e) => this.alignMenu(e.currentTarget));
      this.objOpts = h('div', { class: 'tgroup' }, h('span', { class: 'muted' }, '∠'), this.angleInput, this.alignBtn2);
      this.optGroup.after(this.shapeOpts); this.shapeOpts.after(this.objOpts);
      // edit history panel
      this.historyBox = h('div', { class: 'pdf-panel pdf-history', 'data-panel': 'history', style: { display: 'none' } });
      this.side.append(this.historyBox);
      // clipboard / selection menus / markup on mouse-up
      this.el.addEventListener('paste', (e) => this.onPaste(e));
      this.el.addEventListener('copy', (e) => this.onObjCopy(e), true);
      this.container.addEventListener('mouseup', (e) => this.onMarkupMouseUp(e));
      this.container.addEventListener('contextmenu', (e) => this.onSelectionMenu(e), true);
      this.ctx.api.info().then(i => { this.author = localStorage.getItem('moyue.author') || basename(i.home || '') || '用户'; }).catch(() => { this.author = '用户'; });
      document.execCommand && document.execCommand('styleWithCSS', false, false);
      this.renderToolOptions();
    },
    kindMenu(anchor, list, fn) { const r = anchor.getBoundingClientRect(); contextMenu(r.left, r.bottom + 2, list.map(([k, l]) => ({ label: l, action: () => fn(k) }))); },

    makeViewer() {
      prev.makeViewer.call(this);
      // every pdf.js annotation command also goes into our single undo history
      this.eventBus.on('annotationeditoruimanager', ({ uiManager }) => {
        const add = uiManager.addCommands.bind(uiManager);
        uiManager.addCommands = (params) => {
          add(params);
          if (this._inPdfjs) return;
          const last = this.history[this.history.length - 1];
          if (params.overwriteIfSameType && last && last.type === 'pdfjs' && last.ptype === params.type) return;
          this.pushHistory({ type: 'pdfjs', ptype: params.type, label: { highlight: '高亮', ink: '画笔', note: '批注文本框', image: '图片' }[this.tool] || '批注编辑' });
        };
      });
    },

    setTool(id) {
      if (id === 'snap') return this.startSnapshot();
      const NEW = ['shape', 'markup', 'sticky', 'field', 'redact', 'edittext'];
      if (!NEW.includes(id)) { this.selIds = new Set(); const r = prev.setTool.call(this, id); this.renderToolOptions(); return r; }
      if (this.encrypted) return toast('加密 PDF 不支持这个工具（需要重写文件）。可先在“文件 ▾ → 安全”中移除加密。', 'warn');
      this.commitEditing();
      try { this.viewer.annotationEditorMode = { mode: S.pdfjs.AnnotationEditorType.NONE }; } catch { /* ignore */ }
      this.tool = id;
      this.selectObj(null);
      Object.entries(this.toolBtns).forEach(([k, b]) => b.classList.toggle('on', k === id));
      this.container.classList.toggle('tool-overlay', id !== 'markup');
      this.container.dataset.tool = id;
      if (id === 'edittext') this.loadFontMetrics();
      this.renderToolOptions();
      if (id === 'markup') toast('选中文字后松开鼠标即添加' + MARKUPS.find(m => m[0] === this.markupKind)[1].slice(2));
      if (id === 'redact') toast('框选要删除的内容。保存时文字、图片、线条会被真正移除（不只是遮住）', 'warn', 4500);
      if (id === 'edittext') toast('点击要修改的那一行文字，或框选一段文字');
    },
    isPdfjsTool() { return ['highlight', 'ink', 'note', 'image'].includes(this.tool); },

    renderToolOptions() {
      if (!this.shapeOpts) return;
      const o = this.selectedObj();
      const t = o ? (o.type === 'cover' && o.redact ? 'redact' : o.type) : this.tool;
      const map = { text: 'text', replace: 'text', edittext: 'text', note: 'note', ink: 'ink', cover: 'cover', highlight: 'highlight', shape: 'shape', markup: 'markup', sticky: 'sticky', redact: 'redact' };
      const kind = map[t];
      this.optGroup.style.display = kind && kind !== 'redact' ? '' : 'none';
      this.swatchBox.innerHTML = '';
      const pal = kind === 'highlight' ? S.HL_SWATCHES.map(x => x[1]) : S.SWATCHES;
      const cur = o ? o.color : this.colors[kind];
      for (const c of pal) this.swatchBox.append(h('button', { class: 'swatch' + (cur && cur.toLowerCase() === c.toLowerCase() ? ' on' : ''), style: { background: c }, title: c, onclick: () => this.setColor(c) }));
      if (kind !== 'highlight') this.swatchBox.append(h('input', { type: 'color', class: 'swatch-custom', title: '自定义颜色', value: cur || '#000000', onchange: (e) => this.setColor(e.target.value) }));
      this.sizeSel.style.display = ['text', 'note', 'ink'].includes(kind) ? '' : 'none';
      this.sizeSel.innerHTML = '';
      const sizes = kind === 'ink' ? [1, 2, 3, 4, 6, 8, 12, 16, 20] : [6, 7, 8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72];
      const curSize = o && o.type === 'text' ? o.size : this.sizes[kind === 'text' ? 'text' : kind];
      if (curSize && !sizes.includes(curSize)) { sizes.push(curSize); sizes.sort((a, b) => a - b); }
      for (const s of sizes) this.sizeSel.append(h('option', { value: s, selected: s === curSize }, kind === 'ink' ? `${s} px` : `${s} pt`));
      this.textOpts.style.display = kind === 'text' ? '' : 'none';
      if (kind === 'text') {
        const st = o && o.type === 'text' ? this.objStyle(o) : this.textStyle;
        this.boldBtn.classList.toggle('on', !!st.bold); this.ulBtn.classList.toggle('on', !!st.underline);
        this.italicBtn.classList.toggle('on', !!st.italic); this.strikeBtn.classList.toggle('on', !!st.strike);
        this.alignBtn.textContent = { left: '⇤', center: '↔', right: '⇥' }[(o || this.textStyle).align || 'left'];
        this.lhSel.value = String((o || this.textStyle).lh || 1.25);
        this.csInput.value = String((o || this.textStyle).cs || 0);
        if (o && o.font) this.fontSel.value = o.font;
      }
      this.shapeOpts.style.display = kind === 'shape' ? '' : 'none';
      if (kind === 'shape') { const ss = o || this.shapeStyle; this.lwSel.value = String(ss.lw || 2); this.fillBtn.classList.toggle('on', !!ss.fill); this.dashBtn.classList.toggle('on', !!ss.dash); this.opSel.value = String(ss.opacity ?? 1); }
      this.objOpts.style.display = o ? '' : 'none';
      if (o) { this.angleInput.value = String(o.angle || 0); this.angleInput.disabled = !['text', 'image', 'shape'].includes(o.type) || o.kind === 'line' || o.kind === 'arrow'; this.alignBtn2.style.display = this.selIds.size > 1 ? '' : 'none'; }
    },
    objStyle(o) {
      const runs = this.runsOf(o);
      const all = (k) => runs.length && runs.every(r => r[k]);
      return { bold: all('b'), italic: all('i'), underline: all('u'), strike: all('s') };
    },
    runsOf(o) { return o.runs && o.runs.length ? o.runs : [{ t: o.text || '', b: !!o.bold, i: !!o.italic, u: !!o.underline }]; },

    // apply a property to the selected objects (or to the tool defaults)
    setObjProp(k, v, label) {
      const objs = this.selectedObjs();
      if (!objs.length) { if (['lw', 'fill', 'dash', 'opacity'].includes(k)) this.shapeStyle[k] = v; else this.textStyle[k] = v; this.renderToolOptions(); return; }
      this.pushObjHistory(label);
      for (const o of objs) o[k] = v;
      this.renderObjects(); this.markDirty(); this.renderToolOptions();
    },
    setColor(c) {
      const objs = this.selectedObjs();
      if (this.editingObj && this.editingObj.type === 'text' && hasSelIn(this.editEl())) { document.execCommand('foreColor', false, c); return; }
      if (objs.length) {
        this.pushObjHistory('颜色');
        for (const o of objs) { if (o.type === 'cover' && o.redact) continue; o.color = c; if (o.runs) o.runs.forEach(r => { delete r.c; }); if (o.type === 'shape' && o.fill) o.fill = lighten(c); }
        this.renderObjects(); this.markDirty();
      } else { const key = { replace: 'text', edittext: 'text' }[this.tool] || this.tool; this.colors[key] = c; this.applyParams(); }
      this.renderToolOptions();
    },
    setSize(s) {
      const objs = this.selectedObjs().filter(o => o.type === 'text');
      if (objs.length) { this.pushObjHistory('字号'); objs.forEach(o => { o.size = s; }); this.renderObjects(); this.markDirty(); }
      else { this.sizes[{ replace: 'text', edittext: 'text' }[this.tool] || this.tool] = s; this.applyParams(); }
    },
    setTextStyle(k, v) {
      const cmd = { bold: 'bold', underline: 'underline', align: null }[k];
      if (k === 'align') return this.setObjProp('align', v, '对齐');
      this.toggleRunStyle({ bold: 'b', underline: 'u' }[k], cmd);
    },
    // toggle b / i / u / s / sup / sub: on the selection while editing, else on whole objects
    toggleRunStyle(key, execCmd) {
      if (this.editingObj && this.editingObj.type === 'text' && hasSelIn(this.editEl())) { document.execCommand(execCmd, false, null); return; }
      const objs = this.selectedObjs().filter(o => o.type === 'text');
      if (!objs.length) { const k = { b: 'bold', i: 'italic', u: 'underline', s: 'strike' }[key]; if (k) this.textStyle[k] = !this.textStyle[k]; this.renderToolOptions(); return; }
      this.pushObjHistory('文字样式');
      for (const o of objs) {
        const runs = this.runsOf(o).map(r => ({ ...r }));
        if (key === 'sup' || key === 'sub') { const on = !runs.every(r => r.v === key); runs.forEach(r => { r.v = on ? key : ''; }); }
        else { const on = !runs.every(r => r[key]); runs.forEach(r => { r[key] = on; }); }
        o.runs = runs; delete o.bold; delete o.underline; delete o.italic;
      }
      this.renderObjects(); this.markDirty(); this.renderToolOptions();
    },

    // ================================================================ fonts: faces (TTC-safe preview), coverage, variants
    async loadFace(path) {
      if (!path) return null;
      let f = faces.get(path);
      if (f) return f.promise;
      f = {};
      f.promise = (async () => {
        await S.ensurePdfLib(); // fontkit is needed for glyph coverage
        const fam = 'mf' + faces.size + '_' + Math.random().toString(36).slice(2, 6);
        const label = (this.fontList || []).find(x => x.path === path);
        try {
          const bytes = await this.ctx.api.fontFace(path);
          const ff = new FontFace(fam, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
          document.fonts.add(await ff.load());
          try { f.fk = S.fontkit ? S.fontkit.create(bytes) : null; } catch { f.fk = null; }
        } catch (e) { console.warn('face', path, e); }
        f.family = `'${fam}'${label ? `, '${label.family.replace(/'/g, '')}'` : ''}, 'Microsoft YaHei', sans-serif`;
        S.fontFaces.set(path, f.family);
        return f;
      })();
      faces.set(path, f);
      return f.promise;
    },
    async loadFontMetrics() { await S.ensurePdfLib(); if (this.font) this.loadFace(this.font); },
    hasGlyph(path, ch) { const f = faces.get(path); if (!f || !f.fk) return true; try { return f.fk.hasGlyphForCodePoint(ch.codePointAt(0)); } catch { return true; } },
    variantOf(path, b, i) {
      const list = this.fontList || [];
      const base = list.find(x => x.path === path);
      if (!base || (!b && !i)) return { path, fb: false, fi: false };
      const fam = list.filter(x => x.family === base.family);
      const want = b && i ? /bold.*(italic|oblique)|(italic|oblique).*bold/i : b ? /^(bold|semibold|粗体)$/i : /^(italic|oblique|斜体)$/i;
      const v = fam.find(x => want.test(x.style));
      if (v) return { path: v.path, fb: false, fi: false };
      if (b && i) { const vb = fam.find(x => /^bold$/i.test(x.style)); if (vb) return { path: vb.path, fb: false, fi: true }; }
      return { path, fb: b, fi: i };
    },
    async fallbackFor(ch) {
      if (isCjk(ch)) return this.cjkFont();
      const names = /^(Segoe UI Symbol|Segoe UI|Arial Unicode MS|Cambria Math|DejaVu Sans|Noto Sans Symbols2?|Symbola)$/i;
      for (const f of (this.fontList || []).filter(x => names.test(x.family) && /^(regular|normal|book)$/i.test(x.style))) { await this.loadFace(f.path); if (this.hasGlyph(f.path, ch)) return f.path; }
      return this.cjkFont();
    },
    // text object → pieces with a concrete font path per run of characters (missing glyphs fall back)
    async piecesFor(o) {
      const out = [];
      for (const r of this.runsOf(o)) {
        const v = this.variantOf(o.font, !!r.b, !!r.i);
        await this.loadFace(v.path);
        let cur = null;
        for (const ch of r.t) {
          let path = v.path;
          if (ch !== '\n' && ch.trim() && !this.hasGlyph(v.path, ch)) { path = await this.fallbackFor(ch); await this.loadFace(path); }
          if (!cur || cur.path !== path) { cur = { t: '', path, fb: v.fb && path === v.path, fi: v.fi && path === v.path, u: !!r.u, s: !!r.s, v: r.v || '', color: r.c || o.color }; out.push(cur); }
          cur.t += ch;
        }
      }
      return out;
    },

    // ================================================================ pointer: new tools
    onPointerDown(e) {
      const NEW = ['shape', 'sticky', 'field', 'redact', 'edittext'];
      if (!NEW.includes(this.tool) || e.button !== 0 || this.spaceHand || e.target.closest('.pdf-obj')) return prev.onPointerDown.call(this, e);
      if (this.editingObj) { this.commitEditing(); e.preventDefault(); e.stopPropagation(); return; }
      const p = this.pageAt(e); if (!p) return;
      e.preventDefault(); e.stopPropagation();
      if (this.tool === 'sticky') return this.addSticky(p);
      const line = this.tool === 'shape' && (this.shapeKind === 'line' || this.shapeKind === 'arrow');
      this.dragFree(p, line, (r, click) => {
        if (this.tool === 'edittext') return click ? this.editLineAt(p, e) : this.addReplace(p, r, { inplace: true });
        if (click) return;
        if (this.tool === 'shape') return this.addShape(p, r);
        if (this.tool === 'field') return this.addField(p, r);
        if (this.tool === 'redact') { const pdf = this.viewRectToPdf(p.vp, r); this.addObject({ type: 'cover', redact: 'all', page: p.num - 1, ...pdf, color: '#000000' }, false, '涂黑'); }
      });
    },
    // rubber-band rectangle or line; done(rect, isClick)
    dragFree(p, asLine, done) {
      const pr = p.pageEl.getBoundingClientRect();
      const offX = p.r.left - pr.left, offY = p.r.top - pr.top;
      const svgNS = 'http://www.w3.org/2000/svg';
      const ghost = asLine ? document.createElementNS(svgNS, 'svg') : h('div', { class: 'pdf-cover-preview', style: { background: 'rgba(47,129,247,.12)', border: '1px dashed #2f81f7' } });
      if (asLine) { ghost.setAttribute('class', 'line-ghost'); Object.assign(ghost.style, { left: offX + 'px', top: offY + 'px', width: p.r.width + 'px', height: p.r.height + 'px' }); ghost.innerHTML = '<line stroke="#2f81f7" stroke-width="2" stroke-dasharray="4 3"/>'; }
      p.pageEl.append(ghost);
      const x0 = p.x, y0 = p.y; let x1 = x0, y1 = y0;
      const clamp = (v, m) => Math.max(0, Math.min(m, v));
      const move = (ev) => {
        x1 = clamp((ev.clientX - p.r.left) * p.k, p.vp.width); y1 = clamp((ev.clientY - p.r.top) * p.k, p.vp.height);
        if (ev.shiftKey && asLine) { const a = Math.round(Math.atan2(y1 - y0, x1 - x0) / (Math.PI / 4)) * (Math.PI / 4), d = Math.hypot(x1 - x0, y1 - y0); x1 = x0 + d * Math.cos(a); y1 = y0 + d * Math.sin(a); }
        else if (ev.shiftKey) { const d = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); x1 = x0 + Math.sign(x1 - x0 || 1) * d; y1 = y0 + Math.sign(y1 - y0 || 1) * d; }
        if (asLine) { const l = ghost.firstChild; l.setAttribute('x1', x0 / p.k); l.setAttribute('y1', y0 / p.k); l.setAttribute('x2', x1 / p.k); l.setAttribute('y2', y1 / p.k); }
        else Object.assign(ghost.style, { left: (offX + Math.min(x0, x1) / p.k) + 'px', top: (offY + Math.min(y0, y1) / p.k) + 'px', width: Math.abs(x1 - x0) / p.k + 'px', height: Math.abs(y1 - y0) / p.k + 'px' });
      };
      const up = () => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        ghost.remove();
        const click = Math.abs(x1 - x0) < 3 && Math.abs(y1 - y0) < 3;
        done(asLine ? { lx0: x0, ly0: y0, lx1: x1, ly1: y1 } : { vx0: Math.min(x0, x1), vy0: Math.min(y0, y1), vx1: Math.max(x0, x1), vy1: Math.max(y0, y1) }, click);
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    },
    curRot(page) { return (this.pdfPageRotate(page) + this.rot()) % 360; },
    addShape(p, r) {
      const st = this.shapeStyle;
      const base = { type: 'shape', kind: this.shapeKind, page: p.num - 1, color: this.colors.shape, lw: st.lw, fill: st.fill ? lighten(this.colors.shape) : null, dash: st.dash, opacity: st.opacity, rot: this.curRot(p.num - 1), angle: 0 };
      if (r.lx0 != null) {
        if (Math.hypot(r.lx1 - r.lx0, r.ly1 - r.ly0) < 4) return;
        const a = p.vp.convertToPdfPoint(r.lx0, r.ly0), b = p.vp.convertToPdfPoint(r.lx1, r.ly1);
        return this.addObject({ ...base, x1: a[0], y1: a[1], x2: b[0], y2: b[1], ...lineBox(a, b) }, false, '形状');
      }
      this.addObject({ ...base, ...this.viewRectToPdf(p.vp, r) }, false, '形状');
    },
    addSticky(p) {
      const [x, y] = p.vp.convertToPdfPoint(p.x, p.y);
      const o = this.addObject({ type: 'sticky', page: p.num - 1, x: x - 10, y: y - 10, w: 20, h: 20, color: this.colors.sticky, text: '', author: this.author, time: new Date().toISOString(), replies: [] }, false, '便签');
      this.setTool('select');
      setTimeout(() => this.openSticky(o), 30);
    },
    async addField(p, r) {
      const pdf = this.viewRectToPdf(p.vp, r);
      const kind = this.fieldKind;
      const n = this.objects.filter(o => o.type === 'field').length + 1;
      const fields = [{ key: 'name', label: '字段名称', value: `${{ text: 'Text', checkbox: 'Check', dropdown: 'Choice', radio: 'Option' }[kind]}${n}` }];
      if (kind === 'dropdown' || kind === 'radio') fields.push({ key: 'options', label: '选项（逗号分隔）', value: kind === 'radio' ? '是,否' : '选项 1,选项 2,选项 3' });
      if (kind === 'text') fields.push({ key: 'value', label: '默认值', value: '' }, { key: 'multiline', label: '多行', type: 'checkbox', value: pdf.h > 30 });
      if (kind === 'checkbox') fields.push({ key: 'value', label: '默认勾选', type: 'checkbox', value: false });
      const v = await form('添加表单域：' + FIELDS.find(f => f[0] === kind)[1], fields);
      if (!v) return;
      if (kind === 'checkbox' || kind === 'radio') { const s = Math.min(pdf.w, pdf.h, 18); pdf.w = kind === 'radio' ? Math.max(pdf.w, s) : s; pdf.h = s; }
      this.addObject({ type: 'field', kind, page: p.num - 1, ...pdf, name: v.name, options: v.options ? v.options.split(/[,，]/).map(s => s.trim()).filter(Boolean) : null, value: v.value, multiline: !!v.multiline }, false, '表单域');
    },

    // ================================================================ text markup from a selection
    selectionRects() {
      const sel = window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
      const range = sel.getRangeAt(0);
      if (!this.container.contains(range.commonAncestorContainer)) return null;
      const byPage = new Map();
      for (const cr of range.getClientRects()) {
        if (cr.width < 1 || cr.height < 1) continue;
        const el = document.elementsFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2).find(x => x.classList && x.classList.contains('page'));
        if (!el) continue;
        const num = Number(el.dataset.pageNumber), view = this.viewer.getPageView(num - 1);
        const ref = el.querySelector('.canvasWrapper').getBoundingClientRect(), k = view.viewport.width / ref.width;
        const vr = { vx0: (cr.left - ref.left) * k, vy0: (cr.top - ref.top) * k, vx1: (cr.right - ref.left) * k, vy1: (cr.bottom - ref.top) * k };
        const pr = this.viewRectToPdf(view.viewport, vr);
        if (!byPage.has(num - 1)) byPage.set(num - 1, []);
        const list = byPage.get(num - 1);
        // merge pieces on the same line
        const same = list.find(q => Math.abs(q[1] - pr.y) < pr.h * 0.5 && Math.abs(q[3] - (pr.y + pr.h)) < pr.h * 0.5 && pr.x - q[2] < pr.h);
        if (same) { same[0] = Math.min(same[0], pr.x); same[2] = Math.max(same[2], pr.x + pr.w); same[1] = Math.min(same[1], pr.y); same[3] = Math.max(same[3], pr.y + pr.h); }
        else list.push([pr.x, pr.y, pr.x + pr.w, pr.y + pr.h]);
      }
      return { byPage, text: sel.toString() };
    },
    addMarkupFromSelection(kind) {
      const s = this.selectionRects(); if (!s || !s.byPage.size) return false;
      this.pushObjHistory(MARKUPS.find(m => m[0] === kind)[1].replace(/^\S+\s*/, ''));
      for (const [page, rects] of s.byPage) {
        const xs = rects.flatMap(r => [r[0], r[2]]), ys = rects.flatMap(r => [r[1], r[3]]);
        this.objects.push({ id: this.objSeq++, type: 'markup', kind, page, rects, text: s.text, color: kind === 'highlight' ? '#f2cc60' : this.colors.markup, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) });
        this.renderObjects(page + 1);
      }
      window.getSelection().removeAllRanges();
      this.markDirty();
      return true;
    },
    onMarkupMouseUp() { if (this.tool === 'markup') setTimeout(() => this.addMarkupFromSelection(this.markupKind), 0); },
    onSelectionMenu(e) {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !e.target.closest('.textLayer') || this.encrypted) return;
      e.preventDefault(); e.stopPropagation();
      contextMenu(e.clientX, e.clientY, [
        { label: '复制', hint: 'Ctrl+C', action: () => document.execCommand('copy') },
        { sep: true },
        ...MARKUPS.map(([k, l]) => ({ label: l, action: () => this.addMarkupFromSelection(k) })),
        { label: '🗨 添加便签（引用选中文字）', action: () => { const s = this.selectionRects(); if (!s) return; const [page, rects] = [...s.byPage][0]; const r = rects[0]; const o = this.addObject({ type: 'sticky', page, x: r[2] + 2, y: r[3] - 10, w: 20, h: 20, color: this.colors.sticky, text: `“${s.text.trim().slice(0, 80)}”\n`, author: this.author, time: new Date().toISOString(), replies: [] }, false, '便签'); setTimeout(() => this.openSticky(o), 30); } },
        { label: '✎ 原位修改这段文字', action: () => { const s = this.selectionRects(); if (!s) return; const [page, rects] = [...s.byPage][0]; const xs = rects.flatMap(r => [r[0], r[2]]), ys = rects.flatMap(r => [r[1], r[3]]); const view = this.viewer.getPageView(page); const vp = view.viewport; const a = vp.convertToViewportPoint(Math.min(...xs), Math.max(...ys)), b = vp.convertToViewportPoint(Math.max(...xs), Math.min(...ys)); const pageEl = view.div; const ref = pageEl.querySelector('.canvasWrapper'); const rr = ref.getBoundingClientRect(); const p = { pageEl, num: page + 1, pageView: view, vp, r: rr, k: vp.width / rr.width }; window.getSelection().removeAllRanges(); this.addReplace(p, { vx0: Math.min(a[0], b[0]), vy0: Math.min(a[1], b[1]), vx1: Math.max(a[0], b[0]), vy1: Math.max(a[1], b[1]) }, { inplace: true }); } },
      ]);
    },

    // ================================================================ replace / in-place edit (font matching, spacing)
    async editLineAt(p, e) {
      // click on a text line: use that span as the box
      const spans = [...p.pageEl.querySelectorAll('.textLayer span')];
      const hit = spans.find(s => { const b = s.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top - 2 && e.clientY <= b.bottom + 2; });
      if (!hit) return toast('这里没有可识别的文字（可能是图片或曲线），可用框选 + “替换”工具', 'warn');
      const b = hit.getBoundingClientRect();
      const pad = b.height * 0.08;
      this.addReplace(p, { vx0: (b.left - p.r.left) * p.k, vy0: (b.top - p.r.top - pad) * p.k, vx1: (b.right - p.r.left) * p.k, vy1: (b.bottom - p.r.top + pad) * p.k }, { inplace: true });
    },
    async addReplace(p, r, opts = {}) {
      const pdf = this.viewRectToPdf(p.vp, r);
      // background / text colour from the rendered canvas
      const canvas = p.pageEl.querySelector('.canvasWrapper canvas');
      let bg = '#ffffff', fg = this.colors.replace || '#000000';
      if (canvas) {
        try {
          const sx = canvas.width / p.vp.width, sy = canvas.height / p.vp.height;
          const g = canvas.getContext('2d', { willReadFrequently: true });
          const d = g.getImageData(Math.floor(r.vx0 * sx), Math.floor(r.vy0 * sy), Math.max(1, Math.ceil((r.vx1 - r.vx0) * sx)), Math.max(1, Math.ceil((r.vy1 - r.vy0) * sy))).data;
          const counts = new Map(); let dark = null, darkL = 1e9;
          for (let i = 0; i < d.length; i += 16) {
            const key = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
            const c = counts.get(key) || [0, 0, 0, 0]; c[0]++; c[1] += d[i]; c[2] += d[i + 1]; c[3] += d[i + 2]; counts.set(key, c);
            const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; if (l < darkL) { darkL = l; dark = [d[i], d[i + 1], d[i + 2]]; }
          }
          let best = null; for (const c of counts.values()) if (!best || c[0] > best[0]) best = c;
          const avg = [best[1] / best[0], best[2] / best[0], best[3] / best[0]].map(v => (v >= 246 ? 255 : v));
          bg = toHex(avg); if (dark && darkL < 200) fg = toHex(dark);
        } catch { /* ignore */ }
      }
      // original characters inside the box, size, font name, width
      let text = '', size = 0, origW = 0, fontName = '', lastTop = null;
      // exact glyphs (text, size, font, real fill colour) when available
      const exact = this.charsInRect ? await this.charsInRect(p.num - 1, pdf).catch(() => null) : null;
      if (exact && exact.count) { text = exact.text; size = exact.size; fontName = exact.font; origW = exact.width; if (!/^#(f[0-9a-f]){3}/i.test(exact.color)) fg = exact.color; }
      const tl = exact && exact.count ? null : p.pageEl.querySelector('.textLayer');
      if (tl) {
        const box = { l: p.r.left + r.vx0 / p.k, t: p.r.top + r.vy0 / p.k, r: p.r.left + r.vx1 / p.k, b: p.r.top + r.vy1 / p.k };
        const rng = document.createRange();
        let lineW = 0, minL = 1e9, maxR = -1e9;
        for (const s of tl.querySelectorAll('span')) {
          const b = s.getBoundingClientRect(); const cy = (b.top + b.bottom) / 2;
          if (!(b.width > 0 && b.right > box.l + 1 && b.left < box.r - 1 && cy > box.t && cy < box.b)) continue;
          const node = s.firstChild; let part = '';
          if (node && node.nodeType === 3) for (let i = 0; i < node.length; i++) { rng.setStart(node, i); rng.setEnd(node, i + 1); const cr = rng.getBoundingClientRect(); const cx = (cr.left + cr.right) / 2; if (cx >= box.l && cx <= box.r) { part += node.data[i]; minL = Math.min(minL, cr.left); maxR = Math.max(maxR, cr.right); } }
          if (!part) continue;
          if (lastTop != null && Math.abs(b.top - lastTop) > b.height * 0.6) { text += '\n'; lineW = Math.max(lineW, maxR - minL); minL = 1e9; maxR = -1e9; }
          text += part; lastTop = b.top; size = Math.max(size, b.height * p.k / p.vp.scale * 0.82);
        }
        lineW = Math.max(lineW, maxR - minL);
        origW = lineW > 0 ? lineW * p.k / p.vp.scale : 0;
      }
      text = text.replace(/[ﬀ-ﬆ]/g, (c) => c.normalize('NFKC'));
      if (!fontName) try {
        const tc = await p.pageView.pdfPage.getTextContent();
        const names = new Map();
        for (const it of tc.items) { if (!it.str || !it.transform) continue; const [x, y] = [it.transform[4], it.transform[5]]; if (y >= pdf.y - 2 && y <= pdf.y + pdf.h + 2 && x <= pdf.x + pdf.w && x + (it.width || 0) >= pdf.x) names.set(it.fontName, (names.get(it.fontName) || 0) + it.str.length); }
        const top = [...names.entries()].sort((a, b) => b[1] - a[1])[0];
        if (top) { const fo = p.pageView.pdfPage.commonObjs.has(top[0]) ? p.pageView.pdfPage.commonObjs.get(top[0]) : null; fontName = (fo && fo.name) || ''; }
      } catch { /* keep default */ }
      if (!size) size = Math.max(6, Math.min(36, pdf.h * 0.75));
      size = Math.round(size * 4) / 4;
      const match = this.matchFont(fontName, text);
      await this.loadFace(match.path);
      // letter spacing so the unchanged text keeps the original width
      let cs = 0;
      if (origW > 0 && text && !text.includes('\n')) {
        const meas = document.createElement('canvas').getContext('2d');
        meas.font = `${match.bold ? 700 : 400} ${match.italic ? 'italic ' : ''}${size}px ${S.fontFaces.get(match.path) || 'sans-serif'}`;
        const w = meas.measureText(text).width, n = [...text].length;
        if (n > 1) cs = Math.max(-size * 0.15, Math.min(size * 0.3, (origW - w) / n));
        cs = Math.round(cs * 100) / 100;
      }
      this.pushObjHistory(opts.inplace ? '改字' : '替换文字');
      const cover = { id: this.objSeq++, type: 'cover', page: p.num - 1, ...pdf, color: opts.inplace ? null : bg, screenColor: bg, redact: opts.inplace ? 'text' : null };
      const t = { id: this.objSeq++, type: 'text', page: p.num - 1, x: pdf.x, y: pdf.y, w: Math.max(pdf.w, 20), h: pdf.h, rot: this.curRot(p.num - 1), runs: [{ t: text.trim(), b: match.bold, i: match.italic }], text: text.trim(), size, color: fg, font: match.path, align: 'left', lh: 1.15, cs, auto: true, srcFont: fontName };
      this.objects.push(cover, t);
      this.selIds = new Set([t.id]); this.selected = t.id;
      this.markDirty();
      this.renderObjects(p.num);
      setTimeout(() => this.editObj(t), 0);
      this.renderToolOptions();
      toast(text ? `已识别原文字（原字体 ${fontName.replace(/^[A-Z]{6}\+/, '') || '未知'} → ${this.fontLabel(match.path)}）。直接修改，点击空白处完成` : '未识别到文字（可能是图片），请输入新文字');
    },
    // map a PDF font name onto an installed font (+ bold / italic flags)
    matchFont(name, text) {
      const list = this.fontList || [];
      const n = String(name || '').replace(/^[A-Z]{6}\+/, '');
      const bold = /Bold|Black|Heavy|Semibold|Demi|-B\b|,Bold|W[6-9]\b/i.test(n), italic = /Italic|Oblique|-It\b|,Italic/i.test(n);
      const cjkText = /[⺀-鿿]/.test(text);
      const RULES = [
        [/Times|Termes|Roman|Nimbus ?Rom|STIX|CMR|LMRoman|Minion|Garamond|Georgia|Cambria|Serif|Book ?Antiqua|Palatino|Pagella/i, ['Times New Roman', 'TeX Gyre Termes', 'Liberation Serif', 'Nimbus Roman', 'Georgia', 'DejaVu Serif', 'Cambria']],
        [/Helvetica|Arial|Heros|Nimbus ?San|Liberation ?Sans|Calibri|Segoe|Verdana|Tahoma|Sans/i, ['Arial', 'Helvetica', 'Liberation Sans', 'Calibri', 'Segoe UI', 'DejaVu Sans']],
        [/Courier|Cursor|Mono|Consol|Menlo|CMTT/i, ['Courier New', 'Consolas', 'Liberation Mono', 'DejaVu Sans Mono']],
        [/SimSun|Song|宋|STSong|NSimSun|Ming|Mincho/i, ['宋体', 'SimSun', '新宋体', 'NSimSun', 'Noto Serif CJK SC', '思源宋体']],
        [/SimHei|Hei|黑|YaHei|Gothic|DengXian|等线/i, ['微软雅黑', 'Microsoft YaHei', '黑体', 'SimHei', '等线', 'Noto Sans CJK SC']],
        [/Kai|楷/i, ['楷体', 'KaiTi', 'STKaiti']], [/FangSong|仿宋/i, ['仿宋', 'FangSong', 'STFangsong']],
      ];
      let pick = null;
      for (const [re, cands] of RULES) {
        if (!re.test(n)) continue;
        for (const c of cands) { const f = list.find(x => (x.family === c || x.zhName === c || x.label === c) && /^(regular|normal|book|roman|常规)$/i.test(x.style)); if (f && (!cjkText || f.cjk)) { pick = f; break; } }
        if (pick) break;
      }
      if (!pick) { const fam = n.split(/[-,]/)[0]; pick = list.find(x => x.family.replace(/\s/g, '').toLowerCase() === fam.replace(/\s/g, '').toLowerCase() && (!cjkText || x.cjk)); }
      const path = pick ? pick.path : (cjkText ? this.cjkFont() : this.font);
      return { path, bold, italic };
    },

    // ================================================================ objects: create / render / select / move
    selectedObj() { return this.objects.find(o => o.id === this.selected) || null; },
    selectedObjs() { return this.objects.filter(o => this.selIds.has(o.id) || o.id === this.selected); },
    pushObjHistory(label) { this.pushHistory({ type: 'objects', objects: clone(this.objects), label: label || '对象编辑' }); },
    pushHistory(entry) {
      if (entry.type === 'bytes') { entry.label ||= this._opLabel || '页面 / 文件修改'; this._opLabel = null; this.history = this.history.filter(x => x.type !== 'pdfjs'); }
      this.history.push(entry); this.redoStack = [];
      let total = 0;
      for (let i = this.history.length - 1; i >= 0; i--) { total += this.history[i].bytes ? this.history[i].bytes.length : 0; if (total > 400 * 1024 * 1024 || this.history.length - i > 100) { this.history.splice(0, i + 1); break; } }
      this.updateUndoButtons();
      if (this.sideMode === 'history') this.renderHistory();
    },
    addObject(o, edit, label) {
      this.pushObjHistory(label || ({ text: '添加文字', cover: '遮盖', image: '图片/签名' }[o.type]));
      o.id = this.objSeq++;
      this.objects.push(o);
      this.markDirty();
      this.selIds = new Set([o.id]); this.selected = o.id;
      this.renderObjects(o.page + 1);
      if (edit) setTimeout(() => this.editObj(o), 0);
      this.renderToolOptions();
      return o;
    },
    async createTextAt(p) {
      const size = this.sizes.text;
      const pdf = this.viewRectToPdf(p.vp, { vx0: p.x, vy0: p.y - size * 0.2 * p.vp.scale, vx1: p.x + 220 * p.vp.scale, vy1: p.y + size * 1.25 * p.vp.scale });
      await this.loadFace(this.font);
      const st = this.textStyle;
      this.addObject({ type: 'text', page: p.num - 1, ...pdf, rot: this.curRot(p.num - 1), runs: [{ t: '', b: !!st.bold, i: !!st.italic, u: !!st.underline, s: !!st.strike }], text: '', size, color: this.colors.text, font: this.font, align: st.align || 'left', lh: st.lh || 1.25, cs: st.cs || 0, angle: 0, auto: true }, true, '添加文字');
    },
    renderObjects(pageNumber) {
      if (!this.viewer || !this.pdfDoc) return;
      const pages = pageNumber ? [pageNumber] : Array.from({ length: this.pdfDoc.numPages }, (_, i) => i + 1);
      for (const n of pages) {
        const view = this.viewer.getPageView(n - 1);
        if (!view || !view.div) continue;
        let layer = view.div.querySelector(':scope > .obj-layer');
        const objs = this.objects.filter(o => o.page === n - 1);
        if (!objs.length) { if (layer) layer.remove(); continue; }
        if (!layer) { layer = h('div', { class: 'obj-layer' }); view.div.append(layer); }
        const ref = view.div.querySelector('.canvasWrapper');
        if (ref) Object.assign(layer.style, { left: ref.offsetLeft + 'px', top: ref.offsetTop + 'px', width: ref.offsetWidth + 'px', height: ref.offsetHeight + 'px' });
        const vp = view.viewport, k = ref && ref.offsetWidth ? ref.offsetWidth / vp.width : 1, s = vp.scale * k;
        const keep = new Set();
        for (const o of objs) {
          keep.add(String(o.id));
          let el = layer.querySelector(`:scope > [data-id="${o.id}"]`);
          if (!el || el.dataset.type !== objKey(o)) { if (el) el.remove(); el = this.makeObjEl(o); layer.append(el); }
          const pts = [[o.x, o.y], [o.x + o.w, o.y + o.h]].map(([x, y]) => vp.convertToViewportPoint(x, y));
          const vx = Math.min(pts[0][0], pts[1][0]) * k, vy = Math.min(pts[0][1], pts[1][1]) * k;
          const vw = Math.abs(pts[1][0] - pts[0][0]) * k, vh = Math.abs(pts[1][1] - pts[0][1]) * k;
          Object.assign(el.style, { left: vx + 'px', top: vy + 'px', width: vw + 'px', transform: o.angle ? `rotate(${o.angle}deg)` : '' });
          el.classList.toggle('sel', this.selIds.has(o.id) || o.id === this.selected);
          if (o.type === 'text') {
            const body = el.querySelector('.obj-text');
            Object.assign(body.style, { fontSize: o.size * s + 'px', lineHeight: String(o.lh || 1.25), color: o.color, textAlign: o.align || 'left', letterSpacing: (o.cs || 0) * s + 'px', fontFamily: S.fontFaces.get(o.font) || "'Microsoft YaHei', sans-serif" });
            if (!body.isContentEditable) body.innerHTML = runsToHtml(this.runsOf(o));
            el.style.height = 'auto'; el.style.minHeight = vh + 'px';
          } else if (o.type === 'cover') {
            el.style.height = vh + 'px';
            el.style.background = o.redact === 'all' ? '' : (o.color || o.screenColor || 'transparent');
            el.classList.toggle('redact', o.redact === 'all'); el.classList.toggle('inplace', o.redact === 'text');
          } else if (o.type === 'shape') {
            el.style.height = vh + 'px';
            el.querySelector('svg').innerHTML = shapeSvg(o, vp, k, vx, vy, vw, vh);
          } else if (o.type === 'markup') {
            el.style.height = vh + 'px';
            el.innerHTML = '';
            for (const [x0, y0, x1, y1] of o.rects) {
              const a = vp.convertToViewportPoint(x0, y1), b = vp.convertToViewportPoint(x1, y0);
              el.append(h('div', { class: 'mk mk-' + o.kind, style: { left: (Math.min(a[0], b[0]) * k - vx) + 'px', top: (Math.min(a[1], b[1]) * k - vy) + 'px', width: Math.abs(b[0] - a[0]) * k + 'px', height: Math.abs(b[1] - a[1]) * k + 'px', '--mk': o.color } }));
            }
            el.append(h('div', { class: 'obj-del', title: '删除 (Del)' }, '×'));
          } else if (o.type === 'sticky') {
            Object.assign(el.style, { width: 20 * s + 'px', height: 20 * s + 'px' });
            el.querySelector('.sticky-icon').style.background = o.color;
            el.querySelector('.sticky-count').textContent = o.replies && o.replies.length ? String(o.replies.length) : '';
          } else if (o.type === 'field') {
            el.style.height = vh + 'px';
            el.querySelector('.field-label').textContent = `${FIELDS.find(f => f[0] === o.kind)[1]}：${o.name}${o.value && o.value !== true ? ' = ' + o.value : ''}`;
          } else el.style.height = vh + 'px';
        }
        for (const el of [...layer.children]) if (!keep.has(el.dataset.id) && !el.classList.contains('guide')) el.remove();
      }
    },
    makeObjEl(o) {
      const el = h('div', { class: `pdf-obj pdf-obj-${o.type}` + (o.kind ? ' k-' + o.kind : ''), 'data-id': o.id, 'data-type': objKey(o) });
      if (o.type === 'text') el.append(h('div', { class: 'obj-text', spellcheck: 'false' }));
      if (o.type === 'image') el.append(h('img', { src: o.dataUrl, draggable: 'false', style: { opacity: o.opacity ?? 1 } }));
      if (o.type === 'shape') el.append(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
      if (o.type === 'sticky') el.append(h('div', { class: 'sticky-icon' }, '🗨'), h('div', { class: 'sticky-count' }));
      if (o.type === 'field') el.append(h('div', { class: 'field-label' }));
      if (o.type === 'cover' && o.redact === 'all') el.append(h('div', { class: 'redact-label' }, '涂黑'));
      const resizable = !['markup', 'sticky'].includes(o.type) && !(o.type === 'shape' && (o.kind === 'line' || o.kind === 'arrow'));
      if (resizable) el.append(h('div', { class: 'obj-handle', title: '拖动调整大小（图片按 Shift 自由比例）' }));
      if (['text', 'image', 'shape'].includes(o.type) && resizable) el.append(h('div', { class: 'obj-rot', title: '拖动旋转（Shift 以 15° 为步长）' }));
      if (o.type === 'shape' && (o.kind === 'line' || o.kind === 'arrow')) el.append(h('div', { class: 'obj-end e1', 'data-end': '1' }), h('div', { class: 'obj-end e2', 'data-end': '2' }));
      if (o.type !== 'markup') el.append(h('div', { class: 'obj-del', title: '删除 (Del)' }, '×'));
      el.addEventListener('pointerdown', (e) => {
        if (e.target.classList.contains('obj-del')) { e.stopPropagation(); e.preventDefault(); this.deleteObj(o.id); return; }
        this.objPointerDown(e, o.id, el);
      });
      el.addEventListener('dblclick', (e) => { e.stopPropagation(); const ob = this.objects.find(x => x.id === o.id); if (!ob) return; if (ob.type === 'text') this.editObj(ob); else if (ob.type === 'sticky') this.openSticky(ob); else if (ob.type === 'field') this.editFieldProps(ob); else if (ob.type === 'shape' || ob.type === 'markup') this.editNote(ob); });
      return el;
    },
    objPointerDown(e, id, el) {
      if (e.button !== 0) return;
      const o = this.objects.find(x => x.id === id); if (!o) return;
      if (el.querySelector('.obj-text[contenteditable="true"]') && e.target.closest('.obj-text')) return;
      e.stopPropagation(); e.preventDefault();
      if (this.editingObj && this.editingObj !== o) this.commitEditing();
      // selection: Shift / Ctrl toggles, plain click selects (keeps group when clicking a member)
      if (e.shiftKey || e.ctrlKey || e.metaKey) { if (this.selIds.has(id)) this.selIds.delete(id); else this.selIds.add(id); this.selected = this.selIds.size ? (this.selIds.has(id) ? id : [...this.selIds][0]) : null; }
      else if (!this.selIds.has(id)) { this.selIds = new Set([id]); this.selected = id; }
      else this.selected = id;
      this.refreshSelection();
      if (o.type === 'sticky' && !e.shiftKey && !e.ctrlKey) { const t0 = Date.now(); this._stickyClick = { id, t0 }; }
      const view = this.viewer.getPageView(o.page), vp = view.viewport, layer = el.parentElement, k = layer.offsetWidth / vp.width;
      const mode = e.target.classList.contains('obj-handle') ? 'resize' : e.target.classList.contains('obj-rot') ? 'rotate' : e.target.dataset.end ? 'end' + e.target.dataset.end : 'move';
      const x0 = e.clientX, y0 = e.clientY;
      const group = mode === 'move' ? this.selectedObjs().filter(x => x.page === o.page) : [o];
      const starts = new Map(group.map(g => [g.id, { ...g }]));
      const start = starts.get(o.id);
      let moved = false;
      const lr = layer.getBoundingClientRect();
      const toPdfDelta = (dx, dy) => { const a = vp.convertToPdfPoint(0, 0), b = vp.convertToPdfPoint(dx, dy); return [b[0] - a[0], b[1] - a[1]]; };
      const viewBox = (g) => { const a = vp.convertToViewportPoint(g.x, g.y), b = vp.convertToViewportPoint(g.x + g.w, g.y + g.h); return { l: Math.min(a[0], b[0]), t: Math.min(a[1], b[1]), r: Math.max(a[0], b[0]), b: Math.max(a[1], b[1]) }; };
      const others = this.objects.filter(x => x.page === o.page && !starts.has(x.id)).map(viewBox);
      others.push({ l: 0, t: 0, r: vp.width, b: vp.height });
      const move = (ev) => {
        let dx = (ev.clientX - x0) / k, dy = (ev.clientY - y0) / k;
        if (!moved && Math.hypot(dx, dy) < 2) return;
        if (!moved) { moved = true; this.pushObjHistory({ move: '移动', resize: '调整大小', rotate: '旋转', end1: '调整端点', end2: '调整端点' }[mode]); }
        if (mode === 'rotate') {
          const b = viewBox(start), cx = lr.left + (b.l + b.r) / 2 * k, cy = lr.top + (b.t + b.b) / 2 * k;
          let ang = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI + 90;
          if (ev.shiftKey) ang = Math.round(ang / 15) * 15; else if (Math.abs(((ang % 90) + 90) % 90) < 3 || Math.abs(((ang % 90) + 90) % 90) > 87) ang = Math.round(ang / 90) * 90;
          o.angle = ((Math.round(ang) % 360) + 360) % 360;
        } else if (mode === 'end1' || mode === 'end2') {
          const [px, py] = toPdfDelta(dx, dy);
          if (mode === 'end1') { o.x1 = start.x1 + px; o.y1 = start.y1 + py; } else { o.x2 = start.x2 + px; o.y2 = start.y2 + py; }
          Object.assign(o, lineBox([o.x1, o.y1], [o.x2, o.y2]));
        } else if (mode === 'resize') {
          const c0 = vp.convertToViewportPoint(start.x, start.y), c1 = vp.convertToViewportPoint(start.x + start.w, start.y + start.h);
          const vx0 = Math.min(c0[0], c1[0]), vy0 = Math.min(c0[1], c1[1]);
          let vx1 = Math.max(c0[0], c1[0]) + dx, vy1 = Math.max(c0[1], c1[1]) + dy;
          if (vx1 - vx0 < 8 || vy1 - vy0 < 5) return;
          if ((o.type === 'image' && !ev.shiftKey) || (o.type === 'shape' && ev.shiftKey)) { const ar = (Math.max(c0[0], c1[0]) - vx0) / (Math.max(c0[1], c1[1]) - vy0); vy1 = vy0 + (vx1 - vx0) / ar; }
          Object.assign(o, this.viewRectToPdf(vp, { vx0, vy0, vx1, vy1 }));
          if (o.type === 'text') o.auto = false;
        } else {
          // snap the dragged object's edges / centre to other objects and the page
          this.clearGuides(layer);
          if (group.length === 1 && !ev.altKey) {
            const b = viewBox(start), w = b.r - b.l, hh = b.b - b.t;
            const cand = { l: b.l + dx, cx: b.l + dx + w / 2, r: b.l + dx + w, t: b.t + dy, cy: b.t + dy + hh / 2, b: b.t + dy + hh };
            const th = 5 / k;
            let sx = null, sy = null;
            for (const ob of others) {
              for (const [ck, ov] of [['l', ob.l], ['l', ob.r], ['r', ob.r], ['r', ob.l], ['cx', (ob.l + ob.r) / 2]]) if (sx == null && Math.abs(cand[ck] - ov) < th) { sx = ov - cand[ck]; this.drawGuide(layer, 'v', ov * k); }
              for (const [ck, ov] of [['t', ob.t], ['t', ob.b], ['b', ob.b], ['b', ob.t], ['cy', (ob.t + ob.b) / 2]]) if (sy == null && Math.abs(cand[ck] - ov) < th) { sy = ov - cand[ck]; this.drawGuide(layer, 'h', ov * k); }
            }
            if (sx != null) dx += sx; if (sy != null) dy += sy;
          }
          const [px, py] = toPdfDelta(dx, dy);
          for (const g of group) { const s0 = starts.get(g.id); moveObj(g, s0, px, py); }
        }
        this.renderObjects(o.page + 1);
      };
      const up = () => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        this.clearGuides(layer);
        if (moved) { this.markDirty(); this.renderToolOptions(); }
        else if (o.type === 'text' && this.tool !== 'select' && !e.shiftKey && !e.ctrlKey) this.editObj(o);
        else if (o.type === 'sticky' && !e.shiftKey && !e.ctrlKey) this.openSticky(o);
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    },
    drawGuide(layer, dir, pos) { layer.append(h('div', { class: 'guide ' + dir, style: dir === 'v' ? { left: pos + 'px' } : { top: pos + 'px' } })); },
    clearGuides(layer) { layer.querySelectorAll('.guide').forEach(g => g.remove()); },
    refreshSelection() {
      this.el.querySelectorAll('.pdf-obj').forEach(x => x.classList.toggle('sel', this.selIds.has(Number(x.dataset.id)) || x.dataset.id === String(this.selected)));
      this.renderToolOptions();
    },
    selectObj(id) {
      this.selected = id;
      this.selIds = id == null ? new Set() : new Set([id]);
      this.refreshSelection && this.selIds ? this.refreshSelection() : null;
    },
    deleteObj(id) {
      const ids = this.selIds.has(id) && this.selIds.size > 1 ? new Set(this.selIds) : new Set([id]);
      this.pushObjHistory(ids.size > 1 ? `删除 ${ids.size} 个对象` : '删除对象');
      this.objects = this.objects.filter(o => !ids.has(o.id));
      this.selIds = new Set(); this.selected = null;
      this.renderObjects(); this.markDirty(); this.renderToolOptions();
    },
    nudge(dx, dy) {
      const objs = this.selectedObjs(); if (!objs.length) return false;
      if (!this._nudgeT || Date.now() - this._nudgeT > 800) this.pushObjHistory('微调位置');
      this._nudgeT = Date.now();
      for (const o of objs) {
        const vp = this.viewer.getPageView(o.page).viewport;
        const a = vp.convertToPdfPoint(0, 0), b = vp.convertToPdfPoint(dx * vp.scale, dy * vp.scale);
        moveObj(o, { ...o }, b[0] - a[0], b[1] - a[1]);
      }
      this.renderObjects(); this.markDirty();
      return true;
    },
    alignMenu(anchor) {
      const r = anchor.getBoundingClientRect();
      const go = (kind) => this.alignObjs(kind);
      contextMenu(r.left, r.bottom + 2, [
        { label: '左对齐', action: () => go('l') }, { label: '水平居中', action: () => go('cx') }, { label: '右对齐', action: () => go('r') },
        { label: '顶端对齐', action: () => go('t') }, { label: '垂直居中', action: () => go('cy') }, { label: '底端对齐', action: () => go('b') },
        { sep: true }, { label: '水平均匀分布', action: () => go('dh') }, { label: '垂直均匀分布', action: () => go('dv') },
        { label: '统一宽度（以第一个为准）', action: () => go('sw') },
      ]);
    },
    alignObjs(kind) {
      const objs = this.selectedObjs(); if (objs.length < 2) return;
      const page = objs[0].page; const list = objs.filter(o => o.page === page);
      const vp = this.viewer.getPageView(page).viewport;
      const box = (o) => { const a = vp.convertToViewportPoint(o.x, o.y), b = vp.convertToViewportPoint(o.x + o.w, o.y + o.h); return { o, l: Math.min(a[0], b[0]), t: Math.min(a[1], b[1]), r: Math.max(a[0], b[0]), b: Math.max(a[1], b[1]) }; };
      const bs = list.map(box);
      this.pushObjHistory('对齐与分布');
      const shift = (b, dx, dy) => { const a = vp.convertToPdfPoint(0, 0), c = vp.convertToPdfPoint(dx, dy); moveObj(b.o, { ...b.o }, c[0] - a[0], c[1] - a[1]); };
      const L0 = Math.min(...bs.map(b => b.l)), R0 = Math.max(...bs.map(b => b.r)), T0 = Math.min(...bs.map(b => b.t)), B0 = Math.max(...bs.map(b => b.b));
      if (kind === 'l') bs.forEach(b => shift(b, L0 - b.l, 0));
      if (kind === 'r') bs.forEach(b => shift(b, R0 - b.r, 0));
      if (kind === 'cx') bs.forEach(b => shift(b, (L0 + R0) / 2 - (b.l + b.r) / 2, 0));
      if (kind === 't') bs.forEach(b => shift(b, 0, T0 - b.t));
      if (kind === 'b') bs.forEach(b => shift(b, 0, B0 - b.b));
      if (kind === 'cy') bs.forEach(b => shift(b, 0, (T0 + B0) / 2 - (b.t + b.b) / 2));
      if (kind === 'dh' && bs.length > 2) { bs.sort((a, b) => a.l - b.l); const tot = bs.reduce((s, b) => s + b.r - b.l, 0), gap = (R0 - L0 - tot) / (bs.length - 1); let x = L0; for (const b of bs) { shift(b, x - b.l, 0); x += b.r - b.l + gap; } }
      if (kind === 'dv' && bs.length > 2) { bs.sort((a, b) => a.t - b.t); const tot = bs.reduce((s, b) => s + b.b - b.t, 0), gap = (B0 - T0 - tot) / (bs.length - 1); let y = T0; for (const b of bs) { shift(b, 0, y - b.t); y += b.b - b.t + gap; } }
      if (kind === 'sw') { const w = objs[0].w; for (const o of list.slice(1)) if (o.type !== 'shape' || (o.kind !== 'line' && o.kind !== 'arrow')) o.w = w; }
      this.renderObjects(page + 1); this.markDirty();
    },

    // ================================================================ rich text editing
    editEl() { const o = this.editingObj; return o ? this.el.querySelector(`.pdf-obj[data-id="${o.id}"] .obj-text`) : null; },
    editObj(o) {
      const el = this.el.querySelector(`.pdf-obj[data-id="${o.id}"]`); if (!el) return;
      const body = el.querySelector('.obj-text');
      this.editingObj = o;
      this.editStart = JSON.stringify(this.runsOf(o));
      this._editHist = false;
      body.contentEditable = 'true';
      body.spellcheck = true;
      el.classList.add('editing');
      body.focus();
      const sel = window.getSelection(); sel.selectAllChildren(body); if (o.text) sel.collapseToEnd();
      body.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') { e.preventDefault(); this.commitEditing(); this.selectObj(null); }
        else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.commitEditing(); }
        else if ((e.ctrlKey || e.metaKey) && ['b', 'i', 'u'].includes(e.key.toLowerCase())) { e.preventDefault(); document.execCommand({ b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()]); }
        else if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) { e.preventDefault(); document.execCommand(e.shiftKey ? 'superscript' : 'subscript'); }
      };
      body.oninput = () => { if (!this._editHist) { this._editHist = true; this.history.push({ type: 'objects', objects: clone(this.objects.map(x => x.id === o.id ? { ...x, runs: JSON.parse(this.editStart), text: JSON.parse(this.editStart).map(r => r.t).join('') } : x)), label: '编辑文字' }); this.redoStack = []; this.updateUndoButtons(); } };
      body.onpaste = (e) => { e.preventDefault(); e.stopPropagation(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); };
    },
    commitEditing() {
      const o = this.editingObj; if (!o) return;
      this.editingObj = null;
      const el = this.el.querySelector(`.pdf-obj[data-id="${o.id}"]`);
      if (el) {
        const body = el.querySelector('.obj-text');
        o.runs = htmlToRuns(body);
        o.text = o.runs.map(r => r.t).join('');
        body.contentEditable = 'false'; body.spellcheck = false;
        el.classList.remove('editing');
      }
      if (!o.text.trim()) { this.objects = this.objects.filter(x => x.id !== o.id); if (el) el.remove(); }
      else {
        if (JSON.stringify(o.runs) !== this.editStart) this.markDirty();
        if (o.auto && el && !o.angle) {
          // grow / shrink new boxes to their content
          const body = el.querySelector('.obj-text');
          const view = this.viewer.getPageView(o.page), k = el.parentElement.offsetWidth / view.viewport.width;
          // measure without wrapping (a clone with white-space: pre)
          const meas = body.cloneNode(true);
          Object.assign(meas.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', width: 'auto', left: '-9999px', top: '0' });
          document.body.append(meas);
          const wView = Math.min(meas.getBoundingClientRect().width / k + 4, view.viewport.width);
          const hView = Math.max(meas.getBoundingClientRect().height / k, o.size * (o.lh || 1.25) * view.viewport.scale);
          meas.remove();
          const c0 = view.viewport.convertToViewportPoint(o.x, o.y + o.h);
          if (this.curRot(o.page) === 0 && (o.rot || 0) === 0) Object.assign(o, this.viewRectToPdf(view.viewport, { vx0: c0[0], vy0: c0[1], vx1: c0[0] + Math.max(wView, 20), vy1: c0[1] + hView }));
        }
      }
      this.renderObjects(o.page + 1);
    },

    // ================================================================ sticky notes, notes on shapes, field properties
    openSticky(o) {
      this.closeSticky();
      const el = this.el.querySelector(`.pdf-obj[data-id="${o.id}"]`); if (!el) return;
      const ta = h('textarea', { class: 'sticky-text', placeholder: '输入批注内容…', spellcheck: 'true' }, o.text || '');
      const replies = h('div', { class: 'sticky-replies' });
      const renderReplies = () => { replies.innerHTML = ''; (o.replies || []).forEach((r, i) => replies.append(h('div', { class: 'sticky-reply' }, h('b', {}, r.author || ''), h('span', { class: 'muted' }, ' ' + new Date(r.time || Date.now()).toLocaleString('zh-CN')), h('button', { class: 'tbtn small', title: '删除回复', onclick: () => { this.pushObjHistory('删除回复'); o.replies.splice(i, 1); renderReplies(); this.renderObjects(o.page + 1); this.markDirty(); } }, '×'), h('div', {}, r.text)))); };
      renderReplies();
      const rin = h('input', { class: 'sticky-reply-input', placeholder: '回复…（Enter 发送）', spellcheck: 'true', onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter' && rin.value.trim()) { this.pushObjHistory('回复'); (o.replies ||= []).push({ author: this.author, text: rin.value.trim(), time: new Date().toISOString() }); rin.value = ''; renderReplies(); this.renderObjects(o.page + 1); this.markDirty(); } } });
      const pop = h('div', { class: 'sticky-pop' },
        h('div', { class: 'sticky-head' }, h('b', {}, o.author || this.author), h('span', { class: 'muted' }, ' ' + new Date(o.time || Date.now()).toLocaleString('zh-CN')), h('span', { class: 'spacer' }), h('button', { class: 'tbtn small', onclick: () => this.closeSticky() }, '✕')),
        ta, replies, rin);
      ta.addEventListener('keydown', (e) => e.stopPropagation());
      ta.addEventListener('input', () => { if (!this._stickyHist) { this._stickyHist = true; this.pushObjHistory('编辑便签'); } o.text = ta.value; this.markDirty(); });
      pop.addEventListener('pointerdown', (e) => e.stopPropagation());
      el.parentElement.append(pop);
      pop.style.left = (el.offsetLeft + el.offsetWidth + 6) + 'px'; pop.style.top = el.offsetTop + 'px';
      this.stickyPop = pop; this._stickyHist = false;
      setTimeout(() => ta.focus(), 0);
    },
    closeSticky() { if (this.stickyPop) { this.stickyPop.remove(); this.stickyPop = null; } },
    async editNote(o) {
      const v = await prompt(o.type === 'markup' ? '标注的批注内容' : '形状的批注内容', o.note || '', { hint: '保存后作为注释内容显示在其他阅读器的批注列表中' });
      if (v == null) return;
      this.pushObjHistory('批注内容'); o.note = v; this.markDirty();
    },
    async editFieldProps(o) {
      const fields = [{ key: 'name', label: '字段名称', value: o.name }];
      if (o.options) fields.push({ key: 'options', label: '选项（逗号分隔）', value: o.options.join(',') });
      if (o.kind === 'text') fields.push({ key: 'value', label: '默认值', value: o.value || '' }, { key: 'multiline', label: '多行', type: 'checkbox', value: !!o.multiline });
      if (o.kind === 'checkbox') fields.push({ key: 'value', label: '默认勾选', type: 'checkbox', value: !!o.value });
      const v = await form('表单域属性', fields); if (!v) return;
      this.pushObjHistory('表单域属性');
      Object.assign(o, { name: v.name, value: v.value, multiline: !!v.multiline });
      if (v.options != null) o.options = v.options.split(/[,，]/).map(s => s.trim()).filter(Boolean);
      this.renderObjects(o.page + 1); this.markDirty();
    },

    // ================================================================ undo / redo / history panel
    async undo() {
      if (this.editingObj) this.commitEditing();
      this.closeSticky();
      const e = this.history.pop();
      if (!e) { if (this.editorCanUndo) { this._inPdfjs = true; this.eventBus.dispatch('editingaction', { source: this, name: 'undo' }); this._inPdfjs = false; return; } toast('没有可撤销的操作'); return; }
      if (e.type === 'pdfjs') { this._inPdfjs = true; this.eventBus.dispatch('editingaction', { source: this, name: 'undo' }); this._inPdfjs = false; this.redoStack.push(e); }
      else if (e.type === 'objects') { this.redoStack.push({ type: 'objects', objects: clone(this.objects), label: e.label }); this.objects = e.objects; this.selIds = new Set(); this.selected = null; this.renderObjects(); }
      else {
        this.redoStack.push({ type: 'bytes', bytes: await this.currentBytes(), objects: clone(this.objects), outline: this.outline, label: e.label });
        this.redoStack = this.redoStack.filter(x => x.type !== 'pdfjs');
        this.objects = e.objects; await this.open({ data: e.bytes }, this.position(), { thumbMap: (i) => i });
      }
      this.markDirty(); this.updateUndoButtons(); this.renderToolOptions();
      if (this.sideMode === 'history') this.renderHistory();
    },
    async redo() {
      const e = this.redoStack.pop();
      if (!e) { if (this.editorCanRedo) { this._inPdfjs = true; this.eventBus.dispatch('editingaction', { source: this, name: 'redo' }); this._inPdfjs = false; } return; }
      if (e.type === 'pdfjs') { this._inPdfjs = true; this.eventBus.dispatch('editingaction', { source: this, name: 'redo' }); this._inPdfjs = false; this.history.push(e); }
      else if (e.type === 'objects') { this.history.push({ type: 'objects', objects: clone(this.objects), label: e.label }); this.objects = e.objects; this.renderObjects(); }
      else { this.history.push({ type: 'bytes', bytes: await this.currentBytes(), objects: clone(this.objects), label: e.label }); this.objects = e.objects; await this.open({ data: e.bytes }, this.position(), { thumbMap: (i) => i }); }
      this.markDirty(); this.updateUndoButtons();
      if (this.sideMode === 'history') this.renderHistory();
    },
    updateUndoButtons() {
      this.undoBtn.disabled = !(this.history.length || this.editorCanUndo);
      this.redoBtn.disabled = !(this.redoStack.length || this.editorCanRedo);
      this.undoBtn.title = '撤销' + (this.history.length ? '：' + this.history[this.history.length - 1].label : '') + ' (Ctrl+Z)';
      this.redoBtn.title = '重做' + (this.redoStack.length ? '：' + this.redoStack[this.redoStack.length - 1].label : '') + ' (Ctrl+Y)';
    },
    renderHistory() {
      const box = this.historyBox; if (!box) return;
      box.innerHTML = '';
      box.append(h('div', { class: 'ol-toolbar' }, h('b', {}, '编辑历史'), h('span', { class: 'muted', style: { marginLeft: '8px' } }, '点击某一步可回到该步之后的状态')));
      const go = async (n) => { while (this.history.length > n) await this.undo(); };
      box.append(h('div', { class: 'hist-item' + (this.history.length === 0 ? ' cur' : ''), onclick: () => go(0) }, '◎ 打开时的状态'));
      this.history.forEach((e, i) => box.append(h('div', { class: 'hist-item' + (i === this.history.length - 1 ? ' cur' : ''), onclick: () => go(i + 1) }, `${i + 1}. ${e.label || '编辑'}`)));
      [...this.redoStack].reverse().forEach((e) => box.append(h('div', { class: 'hist-item redo', onclick: async () => { const target = this.redoStack.indexOf(e); while (this.redoStack.length > target) await this.redo(); } }, `↷ ${e.label || '编辑'}（已撤销）`)));
    },

    // ================================================================ keyboard, clipboard
    onKey(e) {
      const t = e.target;
      if (t.closest && (t.closest('input,textarea,select,[contenteditable="true"],[contenteditable="plaintext-only"]') || t.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        if (k === 'z' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); this.undo(); return; }
        if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); e.stopPropagation(); this.redo(); return; }
        if (k === 'd' && this.selectedObjs().length) { e.preventDefault(); this.duplicateObjs(); return; }
        if (k === 'a' && this.objects.length && this.tool === 'select' && !window.getSelection().toString() && document.activeElement !== this.thumbBox && e.shiftKey) { e.preventDefault(); const pg = this.viewer.currentPageNumber - 1; this.selIds = new Set(this.objects.filter(o => o.page === pg).map(o => o.id)); this.selected = [...this.selIds][0] ?? null; this.refreshSelection(); return; }
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && this.selectedObjs().length && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault(); const st = e.shiftKey ? 10 : 1;
        this.nudge(e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0); return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && this.selected) { e.preventDefault(); this.deleteObj(this.selected); return; }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && this.viewer.annotationEditorMode <= 0) {
        const more = { o: 'sticky', x: 'redact', e: 'edittext', u: 'markup' };
        if (more[k]) { e.preventDefault(); if (k === 'u') this.markupKind = 'underline'; this.setTool(more[k]); return; }
      }
      if (e.key === 'Escape') { this.closeSticky(); }
      return prev.onKey.call(this, e);
    },
    duplicateObjs() {
      const objs = this.selectedObjs(); if (!objs.length) return;
      this.pushObjHistory('复制对象');
      const ids = new Set();
      for (const o of objs) { const c = clone(o); c.id = this.objSeq++; moveObj(c, { ...c }, 10, -10); this.objects.push(c); ids.add(c.id); }
      this.selIds = ids; this.selected = [...ids][0];
      this.renderObjects(); this.markDirty(); this.refreshSelection();
    },
    onObjCopy(e) {
      if (window.getSelection().toString()) return;
      const objs = this.selectedObjs(); if (!objs.length || (e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]'))) return;
      e.clipboardData.setData('application/x-moyue-objects', JSON.stringify(objs));
      e.clipboardData.setData('text/plain', objs.map(o => o.text || '').filter(Boolean).join('\n'));
      e.preventDefault(); e.stopPropagation();
      toast(`已复制 ${objs.length} 个对象`);
    },
    async onPaste(e) {
      if (e.target.closest && e.target.closest('input,textarea,[contenteditable="true"],[contenteditable="plaintext-only"]')) return;
      if (!this.pdfDoc || this.encrypted) return;
      const cd = e.clipboardData;
      const objsJson = cd.getData('application/x-moyue-objects');
      const pageIdx = this.viewer.currentPageNumber - 1;
      const view = this.viewer.getPageView(pageIdx); if (!view) return;
      const vp = view.viewport;
      // centre of the visible part of the current page
      const pr = view.div.getBoundingClientRect(), cr = this.container.getBoundingClientRect();
      const cx = (Math.max(pr.left, cr.left) + Math.min(pr.right, cr.right)) / 2 - pr.left, cy = (Math.max(pr.top, cr.top) + Math.min(pr.bottom, cr.bottom)) / 2 - pr.top;
      const k = vp.width / pr.width, [px, py] = vp.convertToPdfPoint(cx * k, cy * k);
      if (objsJson) {
        e.preventDefault();
        const objs = JSON.parse(objsJson);
        this.pushObjHistory('粘贴对象');
        const ids = new Set();
        const bx = Math.min(...objs.map(o => o.x)), by = Math.min(...objs.map(o => o.y));
        for (const o of objs) { const c = { ...o, id: this.objSeq++, page: pageIdx }; moveObj(c, { ...o }, px - bx - 20, py - by); this.objects.push(c); ids.add(c.id); }
        this.selIds = ids; this.selected = [...ids][0]; this.renderObjects(); this.markDirty(); this.refreshSelection();
        return;
      }
      const img = [...cd.items].find(it => it.kind === 'file' && /^image\//.test(it.type));
      if (img) {
        e.preventDefault();
        const blob = img.getAsFile();
        const dataUrl = await S.blobToDataUrl(/png|jpe?g/.test(blob.type) ? blob : new Blob([await S.toPng(new Uint8Array(await blob.arrayBuffer()))], { type: 'image/png' }));
        const im = new Image(); im.src = dataUrl; await im.decode();
        const w = Math.min(300, im.width * 0.75), hh = w * im.height / im.width;
        this.addObject({ type: 'image', page: pageIdx, x: px - w / 2, y: py - hh / 2, w, h: hh, rot: this.curRot(pageIdx), angle: 0, dataUrl }, false, '粘贴图片');
        this.setTool('select');
        return;
      }
      const text = cd.getData('text/plain');
      if (text && text.trim()) {
        e.preventDefault();
        await this.loadFace(this.font);
        const size = this.sizes.text;
        const lines = text.replace(/\r/g, '').split('\n');
        const w = Math.min(450, Math.max(...lines.map(l => l.length)) * size * 0.6 + 10), hh = lines.length * size * 1.25;
        this.addObject({ type: 'text', page: pageIdx, x: px - w / 2, y: py - hh / 2, w, h: hh, rot: this.curRot(pageIdx), runs: [{ t: text.replace(/\r/g, '') }], text, size, color: this.colors.text, font: this.font, align: 'left', lh: 1.25, cs: 0, angle: 0, auto: false }, false, '粘贴文字');
      }
    },

    // ================================================================ signatures, stamps
    signMenu() {
      const r = this.toolBtns.sign.getBoundingClientRect();
      const sigs = this.signatures();
      contextMenu(r.left, r.bottom + 2, [
        ...sigs.map((s, i) => ({ label: `使用签名 ${i + 1}`, action: () => this.startPlacing(s.data) })),
        ...(sigs.length ? [{ sep: true }] : []),
        { label: '✍ 手写新签名…', action: () => this.drawSignature() },
        { label: 'Aa 键入姓名生成签名…', action: () => this.typedSignature() },
        { label: '从图片文件导入签名…', action: async () => { const f = await this.ctx.api.openDialog({ title: '选择签名图片（PNG 透明背景最佳）', single: true, filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg'] }] }); if (f[0]) { const { data } = await this.ctx.api.readBinary(f[0]); const url = await S.blobToDataUrl(new Blob([data], { type: /\.png$/i.test(f[0]) ? 'image/png' : 'image/jpeg' })); this.saveSignature(url); this.startPlacing(url); } } },
        { sep: true },
        { label: '📅 日期章（今天）', action: () => this.startPlacing(stampImage(new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '-'), '#cf222e', { small: true })) },
        ...STAMPS.map(([zh, en, col]) => ({ label: `图章：${zh} / ${en}`, action: () => this.startPlacing(stampImage(`${zh} ${en}`, col, { date: true })) })),
        { label: '自定义图章…', action: async () => { const v = await form('自定义图章', [{ key: 'text', label: '文字', value: '已核对' }, { key: 'color', label: '颜色', value: '#cf222e' }, { key: 'date', label: '附加日期', type: 'checkbox', value: true }]); if (v && v.text) this.startPlacing(stampImage(v.text, v.color, { date: v.date })); } },
        { sep: true },
        { label: '🔏 数字证书签名（.p12 / .pfx）…', action: () => this.certSign() },
        { label: '验证本文件的数字签名', action: () => this.verifySignatures() },
        ...(sigs.length ? [{ label: '删除已保存的签名…', action: async () => { const v = await prompt('删除第几个签名？', '1'); const i = Number(v) - 1; if (sigs[i]) { sigs.splice(i, 1); localStorage.setItem('moyue.signatures', JSON.stringify(sigs)); toast('已删除'); } } }] : []),
      ]);
    },
    async typedSignature() {
      const scripts = ['Segoe Script', 'Lucida Handwriting', 'Brush Script MT', 'Mistral', 'Freestyle Script', '华文行楷', 'STXingkai', '楷体', 'KaiTi', '华文楷体', 'STKaiti', '隶书', 'LiSu'];
      const avail = scripts.filter(f => (this.fontList || []).some(x => x.family === f || x.zhName === f));
      const r = await form('键入签名', [{ key: 'name', label: '姓名', value: localStorage.getItem('moyue.sigName') || '' }, { key: 'font', label: '字体', type: 'select', value: avail[0] || 'cursive', options: [...avail, 'cursive', 'serif'].map(f => ({ label: f, value: f })) }, { key: 'color', label: '颜色', type: 'select', value: '#1d3fbb', options: [{ label: '蓝', value: '#1d3fbb' }, { label: '黑', value: '#000000' }] }]);
      if (!r || !r.name) return;
      localStorage.setItem('moyue.sigName', r.name);
      const fam = `'${r.font}', cursive`;
      await document.fonts.load(`96px ${fam}`).catch(() => {});
      const c = document.createElement('canvas').getContext('2d'); c.font = `96px ${fam}`;
      const w = Math.ceil(c.measureText(r.name).width) + 40;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = 150;
      const g = cv.getContext('2d'); g.font = `96px ${fam}`; g.fillStyle = r.color; g.textBaseline = 'middle'; g.fillText(r.name, 20, 78);
      const url = cv.toDataURL('image/png'); this.saveSignature(url); this.startPlacing(url);
    },
    async certSign() {
      if (this.encrypted) return toast('请先移除加密再进行数字签名', 'warn');
      let p12Path = localStorage.getItem('moyue.p12') || '';
      const r = await form('数字证书签名', [
        { key: 'p12', label: '证书文件（.p12 / .pfx）', value: p12Path, hint: '点“浏览”选择；证书私钥只在本机内存中使用，不会保存密码', button: { label: '浏览…', action: async (set) => { const f = await this.ctx.api.openDialog({ single: true, filters: [{ name: '证书', extensions: ['p12', 'pfx'] }] }); if (f[0]) set(f[0]); } } },
        { key: 'pass', label: '证书密码', type: 'password', value: '' },
        { key: 'name', label: '签名人', value: localStorage.getItem('moyue.sigName') || this.author || '' },
        { key: 'reason', label: '原因', value: '我同意本文档内容' }, { key: 'location', label: '地点', value: '' },
        { key: 'visible', label: '在当前页右下角显示签名框', type: 'checkbox', value: true },
      ], { ok: '签名并另存为…' });
      if (!r) return;
      if (!r.p12) return toast('请选择证书文件', 'warn');
      localStorage.setItem('moyue.p12', r.p12);
      const out = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '') + '-signed.pdf', filters: this.saveFilters() });
      if (!out) return;
      try {
        this.busy = true;
        let bytes = await this.finalBytes();
        const page = this.viewer.currentPageNumber - 1;
        let rect = [0, 0, 0, 0];
        if (r.visible) {
          await S.ensurePdfLib(); D.setPdfLib(S.PDFLib);
          const doc = await S.PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
          const pg = doc.getPage(page); const { x, y, width } = pg.getCropBox();
          const lines = [`数字签名：${r.name}`, `时间：${new Date().toLocaleString('zh-CN')}`, r.reason ? `原因：${r.reason}` : '', r.location ? `地点：${r.location}` : ''].filter(Boolean);
          const font = await this.fontFor(doc, this.cjkFont(), lines.join(''));
          const bw = 190, bh = 14 + lines.length * 11, bx = x + width - bw - 36, by = y + 36;
          pg.drawRectangle({ x: bx, y: by, width: bw, height: bh, borderColor: S.PDFLib.rgb(0.1, 0.35, 0.7), borderWidth: 0.8, color: S.PDFLib.rgb(0.95, 0.97, 1) });
          lines.forEach((l, i) => pg.drawText(l, { x: bx + 6, y: by + bh - 13 - i * 11, size: 8, font, color: S.PDFLib.rgb(0.1, 0.2, 0.45) }));
          rect = [bx, by, bx + bw, by + bh];
          bytes = await doc.save({ useObjectStreams: false });
        }
        const { data: p12 } = await this.ctx.api.readBinary(r.p12);
        const res = await this.ctx.api.pdfEngine('sign', { bytes, p12, passphrase: r.pass, reason: r.reason, location: r.location, name: r.name, page, rect });
        await this.ctx.api.writeBinary(out, res.bytes);
        if ((await confirmBox('已签名', `已用证书签名并保存到：\n${out}\n\n签名后请不要再修改该文件，否则签名会失效。`, ['打开签名文件', '关闭'])) === 0) this.ctx.openPath(out);
      } catch (e) { toast('签名失败：' + (/mac verify|Invalid password|PKCS#12/i.test(e.message) ? '证书密码错误或证书格式不受支持' : e.message), 'error', 8000); }
      finally { this.busy = false; }
    },
    async verifySignatures() {
      const { data } = await this.ctx.api.readBinary(this.tab.path);
      const { signatures } = await this.ctx.api.pdfEngine('verify', { bytes: data });
      if (!signatures.length) return toast('此文件没有数字签名', 'info');
      const rows = signatures.map((s, i) => `<tr><th colspan="2">签名 ${i + 1}：${s.ok ? '<span style="color:#3fb950">✓ 签名有效，内容未被改动</span>' : '<span style="color:#e5534b">✗ 签名无效</span>'}</th></tr>
        ${s.signer ? `<tr><td>签名人</td><td>${escapeHtml(s.signer)}</td></tr><tr><td>颁发者</td><td>${escapeHtml(s.issuer)}${s.selfSigned ? '（自签名证书）' : ''}</td></tr><tr><td>证书有效期</td><td>${escapeHtml(s.validFrom)} — ${escapeHtml(s.validTo)}</td></tr>` : ''}
        ${s.signingTime ? `<tr><td>签名时间</td><td>${new Date(s.signingTime).toLocaleString('zh-CN')}</td></tr>` : ''}
        <tr><td>覆盖范围</td><td>${s.coversWholeFile ? '整个文件' : '签名后文件有追加修改'}</td></tr>
        ${s.problems.length ? `<tr><td>问题</td><td>${s.problems.map(escapeHtml).join('<br>')}</td></tr>` : ''}`).join('');
      infoBox('数字签名验证', `<table class="kbd-table">${rows}</table><p class="muted">证书是否受信任（证书链 / 吊销状态）未校验：请确认颁发者是你信任的机构。</p>`);
    },

    // ================================================================ final bytes: redaction + overlay objects + glyph fallback
    async currentBytes() {
      if (this.encrypted && (this.annotDirty || this.pdfDoc.annotationStorage.size > 0)) {
        // pdf.js saves encrypted files incrementally; CJK notes get their appearance from the engine (keeps encryption)
        const saved = await this.pdfDoc.saveDocument();
        let notes = '';
        try { for (const v of (this.pdfDoc.annotationStorage.serializable.map || new Map()).values()) if (v && v.annotationType === 3 && v.value) notes += v.value; } catch { /* ignore */ }
        if (!/[^\x00-\xff]/.test(notes)) return saved;
        try {
          const fontBytes = await this.ctx.api.fontSubset(this.cjkFont(), notes);
          return (await this.ctx.api.pdfEngine('encNotesAP', { bytes: saved, password: this.password || '', fontBytes })).bytes;
        } catch (e) { console.warn('encrypted notes AP', e); return saved; }
      }
      return prev.currentBytes.call(this);
    },
    async finalBytes() {
      this.commitEditing();
      let cur = await this.currentBytes();
      if (!this.objects.length) return cur;
      if (this.encrypted) throw new Error('加密 PDF 不能写入文字/形状/表单等对象，请先移除加密');
      const red = this.objects.filter(o => o.type === 'cover' && o.redact);
      if (red.length) cur = (await this.ctx.api.pdfEngine('redact', { bytes: cur, items: red.map(o => ({ page: o.page, rects: [[o.x, o.y, o.x + o.w, o.y + o.h]], textOnly: o.redact === 'text' })) })).bytes;
      await S.ensurePdfLib(); D.setPdfLib(S.PDFLib);
      const doc = await S.PDFLib.PDFDocument.load(cur, { updateMetadata: false });
      doc.registerFontkit(S.fontkit);
      const vpCache = new Map();
      const vpAt = async (i, rot) => { const key = i + ':' + rot; if (!vpCache.has(key)) vpCache.set(key, (await this.pdfDoc.getPage(i + 1)).getViewport({ scale: 1, rotation: rot })); return vpCache.get(key); };
      // fonts: one subset per font file for all text that uses it
      const texts = this.objects.filter(o => o.type === 'text' && o.text && o.text.trim());
      const pieceMap = new Map();
      const byPath = new Map();
      for (const o of texts) { const ps = await this.piecesFor(o); pieceMap.set(o.id, ps); for (const p of ps) byPath.set(p.path, (byPath.get(p.path) || '') + p.t); }
      const embedded = new Map();
      for (const [path, t] of byPath) embedded.set(path, await this.fontFor(doc, path, t));
      const order = { cover: 0, image: 1, text: 2, shape: 3, markup: 4, sticky: 5, field: 6 };
      for (const o of [...this.objects].sort((a, b) => order[a.type] - order[b.type])) {
        const page = doc.getPage(o.page); if (!page) continue;
        const vp = await vpAt(o.page, o.rot || 0);
        if (o.type === 'cover') D.drawCover(doc, page, vp, o);
        else if (o.type === 'image') await D.drawImageObject(doc, page, vp, o);
        else if (o.type === 'text' && pieceMap.has(o.id)) D.drawTextObject(doc, page, vp, o, pieceMap.get(o.id).map(p => ({ ...p, font: embedded.get(p.path), size: o.size })));
        else if (o.type === 'shape') D.addShapeAnnot(doc, page, vp, o, this.author);
        else if (o.type === 'markup') D.addMarkupAnnot(doc, page, o, this.author);
        else if (o.type === 'sticky') D.addStickyAnnot(doc, page, o, this.author);
      }
      const fields = this.objects.filter(o => o.type === 'field');
      if (fields.length) await D.addFields(doc, fields, async () => this.fontFor(doc, this.cjkFont(), fields.map(f => (f.value || '') + (f.options || []).join('')).join('') + 'abcdefghijklmnopqrstuvwxyz0123456789'));
      return doc.save({ useObjectStreams: true });
    },

    // ================================================================ form data: export / import / flatten
    async formValues() {
      const fields = await this.pdfDoc.getFieldObjects();
      const out = {};
      if (!fields) return out;
      const st = this.pdfDoc.annotationStorage;
      for (const [name, arr] of (fields instanceof Map ? [...fields.entries()] : Object.entries(fields))) {
        for (const f of arr) {
          if (!f.type || f.type === 'button' || f.type === 'signature') continue; // parent nodes / push buttons
          const v = st.getRawValue ? st.getRawValue(f.id) : null;
          let val = v && v.value !== undefined ? v.value : f.value;
          if (f.type === 'checkbox') val = val === true || (typeof val === 'string' && val !== 'Off' && val !== '');
          if (f.type === 'radiobutton') { const on = val === true || (typeof val === 'string' && val !== 'Off' && val !== '' && val === f.buttonValue); if (on) out[name] = f.buttonValue || val; else if (out[name] === undefined) out[name] = ''; continue; }
          if (out[name] === undefined || out[name] === '') out[name] = val ?? '';
        }
      }
      return out;
    },
    async exportFormData(fmt) {
      const vals = await this.formValues();
      const names = Object.keys(vals);
      if (!names.length) return toast('此文档没有表单域', 'warn');
      const esc = (s) => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
      const pdfStr = (s) => '(' + String(s).replace(/[\\()]/g, '\\$&') + ')';
      let text, ext;
      if (fmt === 'json') { text = JSON.stringify(vals, null, 2); ext = 'json'; }
      else if (fmt === 'xfdf') { text = `<?xml version="1.0" encoding="UTF-8"?>\n<xfdf xmlns="http://ns.adobe.com/xfdf/" xml:space="preserve">\n  <f href="${esc(basename(this.tab.path))}"/>\n  <fields>\n${names.map(n => `    <field name="${esc(n)}"><value>${esc(vals[n] === true ? 'Yes' : vals[n] === false ? 'Off' : vals[n])}</value></field>`).join('\n')}\n  </fields>\n</xfdf>\n`; ext = 'xfdf'; }
      else {
        const enc = (s) => /[^\x00-\x7f]/.test(String(s)) ? '<FEFF' + [...String(s)].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '>' : pdfStr(s);
        text = `%FDF-1.2\n1 0 obj\n<< /FDF << /F ${pdfStr(basename(this.tab.path))} /Fields [\n${names.map(n => `<< /T ${enc(n)} /V ${vals[n] === true ? '/Yes' : vals[n] === false ? '/Off' : enc(vals[n])} >>`).join('\n')}\n] >> >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`; ext = 'fdf';
      }
      const p = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '') + '-form.' + ext, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
      if (!p) return;
      await this.ctx.api.writeBinary(p, new TextEncoder().encode(text));
      toast(`已导出 ${names.length} 个字段`, 'ok');
    },
    async importFormData() {
      const f = await this.ctx.api.openDialog({ title: '选择表单数据（JSON / XFDF / FDF）', single: true, filters: [{ name: '表单数据', extensions: ['json', 'xfdf', 'fdf', 'xml'] }] });
      if (!f.length) return;
      const { data } = await this.ctx.api.readBinary(f[0]);
      const raw = new TextDecoder('utf-8').decode(data);
      let vals = {};
      if (/\.json$/i.test(f[0])) vals = JSON.parse(raw);
      else if (/<xfdf/i.test(raw)) { const xml = new DOMParser().parseFromString(raw, 'application/xml'); xml.querySelectorAll('field').forEach(fe => { const v = fe.querySelector(':scope > value'); if (v) { let name = fe.getAttribute('name'); let p = fe.parentElement; while (p && p.tagName === 'field') { name = p.getAttribute('name') + '.' + name; p = p.parentElement; } vals[name] = v.textContent; } }); }
      else {
        const latin = new TextDecoder('latin1').decode(data);
        const re = /\/T\s*(\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f\s]*>)\s*\/V\s*(\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f\s]*>|\/\w+)/g; let m;
        const dec = (s) => { if (s.startsWith('/')) return s.slice(1); if (s.startsWith('<')) { const hx = s.slice(1, -1).replace(/\s/g, ''); let o = ''; for (let i = 4; i < hx.length; i += 4) o += String.fromCharCode(parseInt(hx.slice(i, i + 4), 16)); return hx.startsWith('FEFF') || hx.startsWith('feff') ? o : hx; } return s.slice(1, -1).replace(/\\([\\()])/g, '$1'); };
        while ((m = re.exec(latin))) vals[dec(m[1])] = dec(m[2]);
      }
      let n = 0, missing = [];
      this._opLabel = '导入表单数据';
      await this.pdfOp(async (doc) => {
        const form = doc.getForm();
        const cjk = Object.values(vals).some(v => /[^\x00-\x7f]/.test(String(v)));
        for (const [name, v] of Object.entries(vals)) {
          const fld = form.getFieldMaybe(name); if (!fld) { missing.push(name); continue; }
          const Lb = S.PDFLib; // class names are minified: use instanceof
          try {
            if (fld instanceof Lb.PDFTextField) fld.setText(String(v ?? ''));
            else if (fld instanceof Lb.PDFCheckBox) { if (v === true || /^(yes|on|true|1)$/i.test(String(v))) fld.check(); else fld.uncheck(); }
            else if (fld instanceof Lb.PDFDropdown || fld instanceof Lb.PDFOptionList) fld.select(String(v));
            else if (fld instanceof Lb.PDFRadioGroup) fld.select(String(v));
            else { missing.push(name + '（不支持的字段类型）'); continue; }
            n++;
          } catch (e) { missing.push(name + '（' + e.message + '）'); }
        }
        if (cjk) form.updateFieldAppearances(await this.fontFor(doc, this.cjkFont(), Object.values(vals).join('')));
        return { oldToNew: (i) => i, newToOld: (i) => i };
      }, { keepThumbs: true });
      toast(`已填入 ${n} 个字段${missing.length ? `，${missing.length} 个未匹配：${missing.slice(0, 5).join('、')}` : ''}`, missing.length ? 'warn' : 'ok', 6000);
    },
    async flatten(annots, widgets) {
      if (this.encrypted) return toast('加密 PDF 不能拍平', 'warn');
      const what = annots && widgets ? '批注和表单' : annots ? '批注' : '表单';
      if ((await confirmBox('拍平' + what, `${what}将变成普通页面内容，之后不能再作为${what}编辑（文字、外观保持不变）。`, ['拍平', '取消'])) !== 0) return;
      this._opLabel = '拍平' + what;
      await this.commit(async (bytes) => ({ bytes: (await this.ctx.api.pdfEngine('bake', { bytes, annots, widgets })).bytes }), { keepThumbs: true });
      toast('已拍平' + what, 'ok');
    },
  };
}

// ---------------------------------------------------------------- helpers
function objKey(o) { return o.type + (o.kind || '') + (o.redact || ''); }
function lineBox(a, b) { const pad = 6; return { x: Math.min(a[0], b[0]) - pad, y: Math.min(a[1], b[1]) - pad, w: Math.abs(b[0] - a[0]) + pad * 2, h: Math.abs(b[1] - a[1]) + pad * 2 }; }
function moveObj(o, s0, px, py) {
  o.x = s0.x + px; o.y = s0.y + py;
  if (s0.x1 != null) { o.x1 = s0.x1 + px; o.y1 = s0.y1 + py; o.x2 = s0.x2 + px; o.y2 = s0.y2 + py; }
  if (s0.rects) o.rects = s0.rects.map(([a, b, c, d]) => [a + px, b + py, c + px, d + py]);
}
function toHex(a) { return '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function lighten(c) { const n = parseInt(String(c || '#888').replace('#', ''), 16); return toHex([(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => v + (255 - v) * 0.75)); }
function hasSelIn(el) { const s = window.getSelection(); return !!(el && s && s.rangeCount && !s.isCollapsed && el.contains(s.getRangeAt(0).commonAncestorContainer)); }

function runsToHtml(runs) {
  return runs.map(r => {
    let s = escapeHtml(r.t).replace(/\n/g, '<br>');
    if (r.v === 'sup') s = `<sup>${s}</sup>`; else if (r.v === 'sub') s = `<sub>${s}</sub>`;
    if (r.s) s = `<strike>${s}</strike>`; if (r.u) s = `<u>${s}</u>`; if (r.i) s = `<i>${s}</i>`; if (r.b) s = `<b>${s}</b>`;
    if (r.c) s = `<font color="${r.c}">${s}</font>`;
    return s;
  }).join('') || '';
}
// contenteditable DOM → runs (tags from execCommand + inline styles)
function htmlToRuns(root) {
  const runs = [];
  const push = (t, st) => { const last = runs[runs.length - 1]; if (last && last.b === st.b && last.i === st.i && last.u === st.u && last.s === st.s && last.v === st.v && last.c === st.c) last.t += t; else runs.push({ t, ...st }); };
  const walk = (node, st) => {
    for (const ch of node.childNodes) {
      if (ch.nodeType === 3) { if (ch.data) push(ch.data.replace(/ /g, ' '), st); continue; }
      if (ch.nodeType !== 1) continue;
      const tag = ch.tagName, cs = ch.style || {};
      if (tag === 'BR') { push('\n', st); continue; }
      const block = tag === 'DIV' || tag === 'P';
      if (block && runs.length && !runs[runs.length - 1].t.endsWith('\n')) push('\n', st);
      const n = { ...st };
      if (tag === 'B' || tag === 'STRONG' || Number(cs.fontWeight) >= 600 || cs.fontWeight === 'bold') n.b = true;
      if (cs.fontWeight === 'normal') n.b = false;
      if (tag === 'I' || tag === 'EM' || cs.fontStyle === 'italic') n.i = true;
      if (tag === 'U' || /underline/.test(cs.textDecoration || '')) n.u = true;
      if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL' || /line-through/.test(cs.textDecoration || '')) n.s = true;
      if (tag === 'SUP' || cs.verticalAlign === 'super') n.v = 'sup';
      if (tag === 'SUB' || cs.verticalAlign === 'sub') n.v = 'sub';
      const col = ch.getAttribute && (ch.getAttribute('color') || cs.color);
      if (col) n.c = cssToHex(col);
      walk(ch, n);
    }
  };
  walk(root, { b: false, i: false, u: false, s: false, v: '', c: null });
  const out = runs.map(r => { const o = { t: r.t }; if (r.b) o.b = true; if (r.i) o.i = true; if (r.u) o.u = true; if (r.s) o.s = true; if (r.v) o.v = r.v; if (r.c) o.c = r.c; return o; });
  if (out.length) out[out.length - 1].t = out[out.length - 1].t.replace(/\n$/, '');
  return out.filter(r => r.t);
}
function cssToHex(c) { if (/^#/.test(c)) return c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c; const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c); return m ? toHex([+m[1], +m[2], +m[3]]) : null; }

function shapeSvg(o, vp, k, vx, vy, vw, vh) {
  const s = vp.scale * k, lw = Math.max(0.8, (o.lw || 2) * s);
  const stroke = `stroke="${o.color}" stroke-width="${lw}" ${o.dash ? `stroke-dasharray="${3 * lw} ${2 * lw}"` : ''} stroke-linecap="round" stroke-linejoin="round" opacity="${o.opacity ?? 1}"`;
  const fill = o.fill ? `fill="${o.fill}"` : 'fill="none"';
  const P = (x, y) => { const p = vp.convertToViewportPoint(x, y); return [p[0] * k - vx, p[1] * k - vy]; };
  let body = '';
  if (o.kind === 'line' || o.kind === 'arrow') {
    const a = P(o.x1, o.y1), b = P(o.x2, o.y2);
    body = `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${stroke}/>`;
    if (o.kind === 'arrow') { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), hl = Math.max(8 * s, lw * 4); body += `<polyline points="${b[0] - hl * Math.cos(ang - 0.45)},${b[1] - hl * Math.sin(ang - 0.45)} ${b[0]},${b[1]} ${b[0] - hl * Math.cos(ang + 0.45)},${b[1] - hl * Math.sin(ang + 0.45)}" fill="none" ${stroke}/>`; }
  } else if (o.kind === 'ellipse') body = `<ellipse cx="${vw / 2}" cy="${vh / 2}" rx="${Math.max(1, vw / 2 - lw / 2)}" ry="${Math.max(1, vh / 2 - lw / 2)}" ${fill} ${stroke}/>`;
  else if (o.kind === 'cloud') {
    const r = Math.max(4 * s, Math.min(vw, vh) / 8);
    const pts = [[0, 0], [vw, 0], [vw, vh], [0, vh]];
    let d = '';
    pts.forEach((a, i) => { const b = pts[(i + 1) % 4]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.round(len / (r * 2))); const dx = (b[0] - a[0]) / n, dy = (b[1] - a[1]) / n; const nl = Math.hypot(dx, dy); const nx = -dy / nl * r * 1.2, ny = dx / nl * r * 1.2; for (let q = 0; q < n; q++) { const x0 = a[0] + dx * q, y0 = a[1] + dy * q; if (!d) d = `M${x0},${y0} `; d += `C${x0 + nx},${y0 + ny} ${x0 + dx + nx},${y0 + dy + ny} ${x0 + dx},${y0 + dy} `; } });
    body = `<path d="${d}Z" ${fill} ${stroke}/>`;
  } else body = `<rect x="${lw / 2}" y="${lw / 2}" width="${Math.max(1, vw - lw)}" height="${Math.max(1, vh - lw)}" ${fill} ${stroke}/>`;
  return body;
}

// rubber-stamp images drawn on a canvas (transparent PNG)
function stampImage(text, color, { date = false, small = false } = {}) {
  const fs = small ? 44 : 64;
  const c0 = document.createElement('canvas').getContext('2d'); c0.font = `800 ${fs}px 'Microsoft YaHei', 'Segoe UI', sans-serif`;
  const sub = date ? new Date().toLocaleDateString('zh-CN') : '';
  const w = Math.ceil(Math.max(c0.measureText(text).width, sub ? c0.measureText(sub).width * 0.45 : 0)) + 70, hh = small ? 84 : sub ? 150 : 116;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
  const g = cv.getContext('2d');
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 7;
  const r = 18;
  g.beginPath(); g.moveTo(r + 6, 6); g.arcTo(w - 6, 6, w - 6, hh - 6, r); g.arcTo(w - 6, hh - 6, 6, hh - 6, r); g.arcTo(6, hh - 6, 6, 6, r); g.arcTo(6, 6, w - 6, 6, r); g.closePath(); g.stroke();
  g.lineWidth = 2.5; g.strokeRect(14, 14, w - 28, hh - 28);
  g.font = `800 ${fs}px 'Microsoft YaHei', 'Segoe UI', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, sub ? hh * 0.4 : hh / 2 + 2);
  if (sub) { g.font = `600 ${Math.round(fs * 0.42)}px 'Microsoft YaHei', 'Segoe UI', sans-serif`; g.fillText(sub, w / 2, hh * 0.76); }
  return cv.toDataURL('image/png');
}
