// PDF file operations: security, compression & de-duplication, PDF/A pre-flight, linearization, incremental save of
// large files, batch processing, header / footer / Bates, advanced watermark, crop / resize / N-up / split pages,
// insert pages picked from thumbnails, OCR (languages, deskew, image regions, parallel, confidence report),
// Word / Markdown / table export, metadata & sanitising, repair, vector printing.
import { h, toast, prompt, confirmBox, form, contextMenu, basename, escapeHtml, formatSize, infoBox, loadUMD, modal } from './util.js';
import * as D from './pdfdraw.js';
import * as T from './pdftext.js';
import * as ops from './pdfops.js';

let S;
const PAPER = { A4: [595.28, 841.89], A3: [841.89, 1190.55], A5: [419.53, 595.28], Letter: [612, 792], Legal: [612, 1008], B5: [498.9, 708.66] };
const LANGS = [['chi_sim', '简体中文'], ['chi_tra', '繁體中文'], ['eng', 'English'], ['jpn', '日本語'], ['kor', '한국어'], ['deu', 'Deutsch'], ['fra', 'Français']];

export function installFile(PdfView, shared) {
  S = shared;
  const P = PdfView.prototype;
  const prev = { load: P.load, save: P.save };
  Object.assign(P, methods(prev));
}

function methods(prev) {
  return {
    // ================================================================ menus
    fileMenu(anchor) {
      const r = anchor.getBoundingClientRect();
      const head = (t) => ({ label: t, disabled: true, cls: 'ctx-head' });
      contextMenu(r.left, r.bottom + 2, [
        { label: '打印（矢量）…', hint: 'Ctrl+Alt+P', action: () => this.print() },
        { label: '另存为副本…', action: () => this.saveAsCopy() },
        { label: (this.linearizeOnSave ? '✓ ' : '') + '保存时优化为“网页快速查看”', action: () => { this.linearizeOnSave = !this.linearizeOnSave; toast(this.linearizeOnSave ? '保存时将线性化（大文件在网页/网盘中可边下边看）' : '已关闭'); } },
        head('导出'),
        { label: '导出为 Word（.docx）…', action: () => this.exportWord() },
        { label: '导出为 Markdown…', action: () => this.exportMarkdown() },
        { label: '提取表格到 Excel / CSV…', action: () => this.exportTables() },
        { label: '提取全部文本（按阅读顺序）', action: () => this.extractText() },
        { label: '导出当前页 / 全部页为 PNG…', action: () => this.exportPngMenu() },
        head('页面与文档结构'),
        { label: '提取页面为新 PDF…', action: () => this.extractPages() },
        { label: '自定义拆分（多段，分别命名）…', action: () => this.splitCustom() },
        { label: '拆分为单页 PDF…', action: () => this.splitAll() },
        { label: '按书签拆分…', disabled: !this.outline || !this.outline.length, action: () => this.splitByBookmarks() },
        { label: '智能生成目录（书签）…', action: () => this.smartOutline({ interactive: true }) },
        { label: '页码标签（i, ii, 1, 2…）…', action: () => this.editPageLabels() },
        { label: '批量处理多个 PDF…', action: () => this.batchDialog() },
        head('识别与优化'),
        { label: 'OCR 文字识别…', action: () => this.runOcr() },
        { label: '压缩优化…', action: () => this.compress() },
        { label: '修复损坏的文件', action: () => this.repairFile() },
        { label: 'PDF/A 检查与转换…', action: () => this.toPdfA() },
        head('安全与隐私'),
        { label: this.encrypted ? '修改密码与权限…' : '加密（密码与权限）…', action: () => this.securityDialog() },
        { label: '移除安全设置…', disabled: !this.encrypted, action: () => this.removeSecurity() },
        { label: '文档属性与元数据…', action: () => this.editProperties() },
        { label: '清除隐藏信息…', action: () => this.sanitizeDialog() },
        { label: '数字证书签名…', action: () => this.certSign() },
        { label: '验证数字签名', action: () => this.verifySignatures() },
        head('表单'),
        { label: '导出表单数据（JSON / XFDF / FDF）…', action: (e) => contextMenu(r.left + 40, r.bottom + 40, [['json', 'JSON'], ['xfdf', 'XFDF（Adobe）'], ['fdf', 'FDF']].map(([k, l]) => ({ label: l, action: () => this.exportFormData(k) }))) },
        { label: '导入表单数据…', action: () => this.importFormData() },
        { label: '拍平表单', action: () => this.flatten(false, true) },
        { label: '拍平批注', action: () => this.flatten(true, false) },
        { sep: true },
        { label: '用系统默认程序打开', action: () => this.ctx.api.openPath(this.tab.path) },
      ]);
    },
    pageMenu(anchor, x, y) {
      if (anchor) { const r = anchor.getBoundingClientRect(); x = r.left; y = r.bottom + 2; }
      const tp = this.targetPages(), n = this.pdfDoc.numPages;
      const lbl = tp.length > 1 ? `选中的 ${tp.length} 页` : `第 ${tp[0] + 1} 页`;
      const L = (label, fn) => ({ label, action: () => { this._opLabel = label.replace(/…$/, ''); fn(); } });
      contextMenu(x, y, [
        L(`顺时针旋转${lbl}`, () => this.rotatePages(tp, 90)),
        L(`逆时针旋转${lbl}`, () => this.rotatePages(tp, -90)),
        { label: `删除${lbl}`, disabled: tp.length >= n, action: () => { this._opLabel = '删除页面'; this.deletePages(tp); } },
        L(`复制${lbl}`, () => this.duplicatePages(tp)),
        { label: `提取${lbl}为新 PDF…`, action: () => this.extractPages(tp) },
        L('在后面插入空白页', () => this.insertBlank(tp[tp.length - 1])),
        L('上移', () => this.movePages(tp, tp[0] - 1)),
        L('下移', () => this.movePages(tp, tp[tp.length - 1] + 2)),
        { sep: true },
        { label: '按页码范围选择…', action: async () => { const v = await prompt('选择页面', S.rangesText(tp), { hint: `如 1-3,5,8-（共 ${n} 页）` }); if (v) this.selectPages(S.parseRanges(v, n)); } },
        { label: '全选 / 取消全选', action: () => this.selectPages(this.selPages.size === n ? [] : [...Array(n).keys()]) },
        { label: '删除页面（按范围）…', disabled: n <= 1, action: () => this.deleteMany() },
        { label: '旋转页面（按范围）…', action: () => this.rotateMany() },
        { sep: true },
        { label: '从其他 PDF 挑选页面插入…', action: () => this.insertFromPicker() },
        { label: '合并其他 PDF（插入到当前页后）…', action: () => this.mergePdf(this.viewer.currentPageNumber) },
        { label: '合并其他 PDF（追加到末尾）…', action: () => this.mergePdf(n) },
        { label: '插入图片为新页面…', action: () => this.insertImagePage(this.viewer.currentPageNumber) },
        { sep: true },
        { label: '裁剪页面…', action: () => this.cropDialog() },
        { label: '更改页面尺寸…', action: () => this.resizeDialog() },
        { label: '拆分页面（左右 / 上下）…', action: () => this.splitPagesDialog() },
        { label: '多页合一 / 小册子拼版…', action: () => this.nupDialog() },
        { sep: true },
        { label: '页眉页脚 / 页码 / Bates 编号…', action: () => this.headerFooterDialog() },
        { label: '水印…', action: () => this.watermarkDialog() },
        { label: '页码标签…', action: () => this.editPageLabels() },
        { label: '文档属性…', action: () => this.editProperties() },
      ]);
    },
    async exportPngMenu() { const r = await confirmBox('导出 PNG', '导出哪些页？', ['当前页', '全部页', '取消']); if (r === 0) this.exportPng(); else if (r === 1) this.exportPng(true); },

    // ================================================================ load (repair offer) / save (linearize, append)
    async load() {
      try { return await prev.load.call(this); }
      catch (e) {
        if (e && e.name === 'PasswordCancelled') throw e;
        const r = await confirmBox('无法打开 PDF', `${e.message || e}\n\n文件可能已损坏。要尝试修复吗？（修复结果需另存，原文件不变）`, ['尝试修复', '取消']);
        if (r !== 0) throw e;
        const { data } = await this.ctx.api.readBinary(this.tab.path);
        const res = await this.ctx.api.pdfEngine('repair', { bytes: data });
        if (!this.viewer) { await S.ensurePdfjs(); this.makeViewer(); }
        await this.open({ data: res.bytes });
        this.initFonts();
        this.ctx.setDirty(this.tab, true);
        toast('已修复并打开（标记为未保存）。请用“另存为”保存修复后的文件。', 'ok', 7000);
      }
    },
    async repairFile() {
      const { data } = await this.ctx.api.readBinary(this.tab.path);
      const res = await this.ctx.api.pdfEngine('repair', { bytes: data });
      if ((await confirmBox('修复', `${res.repaired ? '发现并修复了交叉引用表等结构错误。' : '没有发现结构错误，已重新整理文件结构。'}${res.notes.length ? '\n\n' + res.notes.slice(0, 6).join('\n') : ''}\n\n原 ${formatSize(data.length)} → ${formatSize(res.bytes.length)}`, ['应用修复结果', '取消'])) !== 0) return;
      this._opLabel = '修复文件';
      await this.commit(async () => ({ bytes: res.bytes }), { keepThumbs: true });
    },
    async save(p) {
      const onlyAnnots = !this.objects.length && !this.history.some(x => x.type === 'bytes');
      // very large file, only annotations changed: append the incremental update instead of rewriting gigabytes
      if (onlyAnnots && !this.linearizeOnSave && p.toLowerCase() === (this.tab.path || '').toLowerCase() && this.fileSize > 50 * 1024 * 1024 && !this.encrypted) {
        const saved = await this.pdfDoc.saveDocument();
        if (saved.length > this.fileSize) {
          this.busy = true;
          try {
            const r = await this.ctx.api.appendBinary(p, saved.subarray(this.fileSize), this.fileSize);
            this.tab.mtime = r.mtime; this.fileSize = r.size;
            this.pdfDoc.annotationStorage.resetModified(); this.annotDirty = false;
            toast(`已追加保存 ${formatSize(saved.length - (r.size - (saved.length - this.fileSize)))}（增量更新，未重写原文件）`, 'ok');
            return true;
          } finally { this.busy = false; }
        }
      }
      if (!this.linearizeOnSave) return prev.save.call(this, p);
      const origFinal = this.finalBytes;
      this.finalBytes = async () => (await this.ctx.api.pdfEngine('optimize', { bytes: await origFinal.call(this), dedupe: false, objstm: false, linearize: true })).bytes;
      try { return await prev.save.call(this, p); } finally { delete this.finalBytes; }
    },

    // ================================================================ security
    async securityDialog() {
      const r = await form(this.encrypted ? '修改密码与权限' : '加密 PDF（AES-256）', [
        { key: 'user', label: '打开密码', type: 'password', value: '', hint: '留空 = 任何人都能打开，只限制下面的权限' },
        { key: 'owner', label: '权限密码', type: 'password', value: '', hint: '修改权限、移除加密时需要（必须与打开密码不同）' },
        { key: 'print', label: '允许打印', type: 'checkbox', value: true },
        { key: 'copy', label: '允许复制文字和图片', type: 'checkbox', value: true },
        { key: 'modify', label: '允许修改内容', type: 'checkbox', value: false },
        { key: 'annotate', label: '允许添加批注', type: 'checkbox', value: true },
        { key: 'form', label: '允许填写表单', type: 'checkbox', value: true },
        { key: 'assemble', label: '允许插入 / 删除 / 旋转页面', type: 'checkbox', value: false },
      ], { ok: '加密' });
      if (!r) return;
      if (!r.owner) return toast('请设置权限密码', 'warn');
      if (r.owner === r.user) return toast('权限密码不能与打开密码相同', 'warn');
      if (this.objects.length && (await confirmBox('写入待保存对象', `加密前会先把 ${this.objects.length} 个文字/形状/签名等对象写入页面（加密后无法再编辑它们）。`, ['继续', '取消'])) !== 0) return;
      const pw = this.password;
      this._opLabel = '加密';
      const wasEnc = this.encrypted;
      await this.commit(async () => {
        let bytes = await this.finalBytes();
        if (wasEnc) bytes = (await this.ctx.api.pdfEngine('decrypt', { bytes, password: pw })).bytes;
        const out = (await this.ctx.api.pdfEngine('encrypt', { bytes, userPw: r.user, ownerPw: r.owner, perms: r })).bytes;
        this.password = r.owner; // we know the owner password: full access while editing
        return { bytes: out, map: () => -1 };
      }, { keepThumbs: true });
      toast('已加密（AES-256）。保存后生效，请牢记权限密码。', 'ok', 6000);
    },
    async removeSecurity() {
      const pw = this.password || '';
      let bytes;
      try { bytes = (await this.ctx.api.pdfEngine('decrypt', { bytes: await this.currentBytes(), password: pw })).bytes; }
      catch (e) {
        if (!/所有者密码/.test(e.message)) return toast(e.message, 'error');
        const owner = await prompt('需要权限密码', '', { password: true, hint: '这个文件设置了权限密码（所有者密码），输入后才能移除安全设置' });
        if (!owner) return;
        try { bytes = (await this.ctx.api.pdfEngine('decrypt', { bytes: await this.currentBytes(), password: owner })).bytes; }
        catch (e2) { return toast(e2.message, 'error'); }
      }
      this._opLabel = '移除加密';
      await this.commit(async () => ({ bytes }), { keepThumbs: true });
      this.password = null;
      toast('已移除加密，保存后生效', 'ok');
    },

    // ================================================================ compression
    async compress() {
      const fonts = await this.listDocFonts(Math.min(this.pdfDoc.numPages, 200)).catch(() => []);
      const dupNames = {}; for (const f of fonts) { const base = String(f.name || '').replace(/^[A-Z]{6}\+/, ''); dupNames[base] = (dupNames[base] || 0) + 1; }
      const dups = Object.entries(dupNames).filter(([, c]) => c > 1);
      const r = await form('压缩优化', [
        { key: 'dpi', label: 'JPEG 图片最大分辨率', type: 'select', value: '150', options: [{ label: '72 DPI（最小）', value: '72' }, { label: '100 DPI', value: '100' }, { label: '150 DPI（屏幕阅读）', value: '150' }, { label: '220 DPI（打印）', value: '220' }, { label: '不缩小', value: '0' }] },
        { key: 'quality', label: 'JPEG 质量', type: 'select', value: '0.75', options: [{ label: '高 (0.85)', value: '0.85' }, { label: '中 (0.75)', value: '0.75' }, { label: '低 (0.6)', value: '0.6' }] },
        { key: 'lossless', label: '无损大图（PNG 类照片）转 JPEG', type: 'checkbox', value: true, hint: '只转换照片类图片；线条图、截图保持无损' },
        { key: 'dedupe', label: '合并重复对象（相同字体、图片只保留一份）', type: 'checkbox', value: true, hint: dups.length ? `检测到同名字体多次嵌入：${dups.slice(0, 4).map(([n, c]) => `${n}×${c}`).join('、')}（内容不同的子集无法合并）` : '' },
        { key: 'objstm', label: '对象流压缩（PDF 1.5+）', type: 'checkbox', value: true },
      ], { ok: '开始压缩' });
      if (!r) return;
      const before = (await this.currentBytes()).length;
      this.busy = true;
      let msg = [];
      try {
        let bytes = await this.currentBytes();
        if (Number(r.dpi) > 0) {
          await S.ensurePdfLib();
          const doc = await S.PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
          const st = await ops.compressDoc(doc, { maxDpi: Number(r.dpi), quality: Number(r.quality) });
          if (st.changed) { bytes = await doc.save({ useObjectStreams: true }); msg.push(`重新编码 ${st.changed} 张 JPEG`); }
        }
        if (r.lossless) { const st = await this.ctx.api.pdfEngine('recompressImages', { bytes, quality: Number(r.quality) }); if (st.changed) { bytes = st.bytes; msg.push(`${st.changed} 张无损图片转 JPEG`); } }
        if (r.dedupe || r.objstm) { const st = await this.ctx.api.pdfEngine('optimize', { bytes, dedupe: r.dedupe, objstm: r.objstm }); bytes = st.bytes; }
        this.busy = false;
        this._opLabel = '压缩优化';
        if (bytes.length >= before) { toast(`文件已经很紧凑（${formatSize(before)}），没有可以再压缩的内容`, 'info', 6000); return; }
        await this.commit(async () => ({ bytes }), { keepThumbs: true });
        toast(`压缩完成：${formatSize(before)} → ${formatSize(bytes.length)}（-${Math.round(100 - bytes.length * 100 / before)}%）${msg.length ? '，' + msg.join('，') : ''}。保存后生效。`, 'ok', 8000);
      } finally { this.busy = false; }
    },

    // ================================================================ PDF/A
    async toPdfA() {
      await S.ensurePdfLib(); D.setPdfLib(S.PDFLib);
      const fontsInfo = await this.listDocFonts(this.pdfDoc.numPages);
      const fonts = fontsInfo.map(f => ({ name: f.name, embedded: !f.missingFile }));
      const check = async (bytes) => D.pdfaCheck(await S.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }), { fonts, encrypted: this.encrypted });
      const report = (res) => `<table class="kbd-table">${res.map(x => `<tr><td>${x.ok ? '<span style="color:#3fb950">✓</span>' : x.level === 'warn' ? '<span style="color:#d29922">!</span>' : '<span style="color:#e5534b">✗</span>'}</td><td>${escapeHtml(x.text)}</td></tr>`).join('')}</table>`;
      const res = await check(await this.currentBytes());
      const bad = res.filter(x => !x.ok && x.level === 'error');
      const box = h('div', { html: `<p>PDF/A-2B 预检（${bad.length ? `${bad.length} 项不符合` : '全部通过'}）：</p>${report(res)}<p class="muted">“转换”会写入 XMP 与 sRGB 输出意图、补齐文档 ID、给批注加打印标志、删除 JavaScript，并为缺少外观的批注生成外观。字体未嵌入的问题无法自动修复。最终请用 veraPDF 等工具校验。</p>` });
      const choice = await new Promise((resolve) => {
        const back = h('div', { class: 'modal-back' });
        const close = (v) => { back.remove(); resolve(v); };
        back.append(h('div', { class: 'modal wide' }, h('div', { class: 'modal-title' }, 'PDF/A-2B 检查与转换'), h('div', { class: 'modal-body' }, box),
          h('div', { class: 'modal-actions' }, h('button', { class: 'btn', onclick: () => close(false) }, '关闭'), h('button', { class: 'btn primary', disabled: this.encrypted, onclick: () => close(true) }, '转换为 PDF/A-2B'))));
        document.getElementById('modalRoot').append(back);
      });
      if (!choice) return;
      const icc = new Uint8Array(await (await fetch('app://moyue/app/assets/sRGB.icc')).arrayBuffer());
      this._opLabel = 'PDF/A 转换';
      let fixed = null;
      await this.commit(async () => {
        let bytes = await this.finalBytes();
        const doc = await S.PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
        // annotations without appearance → bake them into content
        const noAP = (await check(bytes)).find(x => /外观流/.test(x.text) && !x.ok);
        if (noAP) { bytes = (await this.ctx.api.pdfEngine('bake', { bytes, annots: true, widgets: false })).bytes; }
        const d2 = noAP ? await S.PDFLib.PDFDocument.load(bytes, { updateMetadata: false }) : doc;
        fixed = D.pdfaFix(d2);
        await ops.makePdfA(d2, icc);
        return { bytes: await d2.save({ useObjectStreams: false }), map: () => -1 };
      }, { keepThumbs: true });
      const after = await check(await this.currentBytes());
      infoBox('PDF/A-2B 转换结果', `<p>已转换${fixed && fixed.fixedAnnots ? `，修正 ${fixed.fixedAnnots} 个批注标志` : ''}${fixed && fixed.removed.length ? '，' + fixed.removed.join('、') : ''}。保存后生效。</p>${report(after)}`);
    },

    // ================================================================ header / footer / Bates, watermark
    async detectPageNumbers() {
      const N = Math.min(this.pdfDoc.numPages, 12); if (N < 2) return null;
      const hits = { top: 0, bottom: 0 }; let where = null, xpos = null;
      for (let i = 0; i < N; i++) {
        const page = await this.pdfDoc.getPage(i + 1); const [, y0, , y1] = page.view, H = y1 - y0;
        const tc = await this.pageTC(i);
        for (const it of tc.items) {
          if (!it.transform || !/^\s*\d{1,4}\s*$/.test(it.str)) continue;
          const y = it.transform[5]; const band = y > y1 - H * 0.09 ? 'top' : y < y0 + H * 0.09 ? 'bottom' : null; if (!band) continue;
          const nval = Number(it.str), off = nval - (i + 1);
          if (Math.abs(off) <= 20) { hits[band]++; where = band; xpos = it.transform[4] / (page.view[2] - page.view[0]); break; }
        }
      }
      const best = hits.top >= hits.bottom ? 'top' : 'bottom';
      if (hits[best] >= Math.max(2, N * 0.6)) return { band: best, col: xpos < 0.33 ? 'l' : xpos > 0.66 ? 'r' : 'c' };
      void where; return null;
    },
    async headerFooterDialog() {
      const det = await this.detectPageNumbers();
      const n = this.pdfDoc.numPages;
      const slot = det ? (det.band === 'bottom' ? 'hr' : 'fc') : 'fc';
      const r = await form('页眉页脚 / 页码 / Bates 编号', [
        ...(det ? [{ key: '_', label: '⚠ 检测', type: 'checkbox', value: false, hint: `文件在${det.band === 'top' ? '页眉' : '页脚'}${{ l: '左侧', c: '中间', r: '右侧' }[det.col]}已经有页码，默认把新内容放到别的位置以免重叠` }] : []),
        { key: 'hl', label: '页眉 左', value: '' }, { key: 'hc', label: '页眉 中', value: '' }, { key: 'hr', label: '页眉 右', value: slot === 'hr' ? '{n} / {total}' : '' },
        { key: 'fl', label: '页脚 左', value: '' }, { key: 'fc', label: '页脚 中', value: slot === 'fc' ? '第 {n} 页 / 共 {total} 页' : '' }, { key: 'fr', label: '页脚 右', value: '' },
        { key: 'help', label: '可用变量', type: 'checkbox', value: false, hint: '{n} 页码  {total} 总页数  {date} 日期  {time} 时间  {file} 文件名  {title} 标题  {author} 作者  {bates} Bates 编号' },
        { key: 'size', label: '字号', type: 'number', value: 9 }, { key: 'margin', label: '边距 (pt)', type: 'number', value: 28 }, { key: 'color', label: '颜色', value: '#404040' },
        { key: 'range', label: '页面范围', value: `1-${n}` }, { key: 'start', label: '从第几页开始', type: 'number', value: 1 }, { key: 'first', label: '起始编号', type: 'number', value: 1 },
        { key: 'batesPrefix', label: 'Bates 前缀', value: 'DOC-' }, { key: 'batesStart', label: 'Bates 起始号', type: 'number', value: 1 }, { key: 'batesDigits', label: 'Bates 位数', type: 'number', value: 6 },
      ], { ok: '添加' });
      if (!r) return;
      if (!['hl', 'hc', 'hr', 'fl', 'fc', 'fr'].some(k => r[k])) return;
      const info = this.info || {};
      this._opLabel = '页眉页脚';
      return this.pdfOp(async (doc) => {
        await D.headerFooter(doc, { ...r, indices: new Set(S.parseRanges(r.range, n)), file: basename(this.tab.path), title: info.Title || '', author: info.Author || '' }, async (t) => this.fontFor(doc, /[^\x00-\x7f]/.test(t) ? this.cjkFont() : this.latinFont(), t));
        return { oldToNew: (i) => i, newToOld: () => -1 };
      });
    },
    latinFont() { const f = (this.fontList || []).find(x => /^(Arial|Helvetica|Liberation Sans|DejaVu Sans|Segoe UI)$/i.test(x.family) && /^(regular|normal|book)$/i.test(x.style)); return f ? f.path : this.cjkFont(); },
    addPageNumbers() { return this.headerFooterDialog(); },
    async watermarkDialog() {
      const n = this.pdfDoc.numPages;
      let imgPath = '';
      const r = await form('水印', [
        { key: 'kind', label: '类型', type: 'select', value: 'text', options: [{ label: '文字', value: 'text' }, { label: '图片', value: 'image' }] },
        { key: 'text', label: '文字', value: '内部资料' },
        { key: 'image', label: '图片文件', value: '', button: { label: '浏览…', action: async (set) => { const f = await this.ctx.api.openDialog({ single: true, filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg'] }] }); if (f[0]) { imgPath = f[0]; set(f[0]); } } } },
        { key: 'size', label: '字号 / 图片大小(%)', type: 'number', value: 48 },
        { key: 'angle', label: '角度（°，空 = 沿对角线）', value: '' },
        { key: 'opacity', label: '不透明度 (0-1)', type: 'number', value: 0.15, step: 0.05 },
        { key: 'color', label: '颜色', value: '#888888' },
        { key: 'tile', label: '平铺多个', type: 'checkbox', value: false },
        { key: 'under', label: '放在内容下方（不遮挡文字）', type: 'checkbox', value: true },
        { key: 'range', label: '页面范围', value: `1-${n}` },
      ], { ok: '添加水印' });
      if (!r) return;
      const o = { kind: r.kind, text: r.text, size: r.size, angle: r.angle === '' ? null : Number(r.angle), opacity: r.opacity, color: r.color, tile: r.tile, under: r.under, indices: new Set(S.parseRanges(r.range, n)) };
      if (r.kind === 'image') {
        const p = r.image || imgPath; if (!p) return toast('请选择图片', 'warn');
        const { data } = await this.ctx.api.readBinary(p);
        o.bytes = /\.png$/i.test(p) || /\.jpe?g$/i.test(p) ? data : await S.toPng(data); o.dataUrl = /\.jpe?g$/i.test(p) ? 'data:image/jpeg' : 'data:image/png'; o.scale = Math.max(0.05, Math.min(1, r.size / 100));
      } else if (!r.text) return;
      this._opLabel = '水印';
      return this.pdfOp(async (doc) => { await D.watermark(doc, o, async (t) => this.fontFor(doc, /[^\x00-\x7f]/.test(t) ? this.cjkFont() : this.latinFont(), t)); return { oldToNew: (i) => i, newToOld: () => -1 }; });
    },
    addWatermark() { return this.watermarkDialog(); },

    // ================================================================ crop / resize / split / N-up
    async cropDialog() {
      const n = this.pdfDoc.numPages;
      const r = await form('裁剪页面', [
        { key: 'mode', label: '方式', type: 'select', value: 'auto', options: [{ label: '自动裁掉白边', value: 'auto' }, { label: '按边距（pt）', value: 'margins' }, { label: '在页面上框选区域', value: 'draw' }, { label: '恢复原始大小（取消裁剪）', value: 'reset' }] },
        { key: 't', label: '上', type: 'number', value: 36 }, { key: 'b', label: '下', type: 'number', value: 36 }, { key: 'l', label: '左', type: 'number', value: 36 }, { key: 'rr', label: '右', type: 'number', value: 36 },
        { key: 'pad', label: '自动裁剪留白 (pt)', type: 'number', value: 8 },
        { key: 'range', label: '页面范围', value: this.selPages.size > 1 ? S.rangesText([...this.selPages].sort((a, b) => a - b)) : `1-${n}` },
      ], { ok: '裁剪' });
      if (!r) return;
      const idx = S.parseRanges(r.range, n);
      this._opLabel = '裁剪页面';
      if (r.mode === 'draw') {
        toast('在任意一页上拖出要保留的区域');
        this.setTool('select'); this.container.classList.add('tool-overlay'); this.container.dataset.tool = 'place';
        const down = (e) => {
          const p = this.pageAt(e); if (!p) return; e.preventDefault(); e.stopPropagation();
          this.container.removeEventListener('pointerdown', down, true);
          this.dragRect(p, (rect) => { this.setTool('select'); const box = this.viewRectToPdf(p.vp, rect); this.pdfOp((doc) => { D.cropPages(doc, idx, { box: { x: box.x, y: box.y, width: box.w, height: box.h } }); return { oldToNew: (i) => i, newToOld: (i) => (idx.includes(i) ? -1 : i) }; }); });
        };
        this.container.addEventListener('pointerdown', down, true);
        return;
      }
      if (r.mode === 'reset') return this.pdfOp((doc) => { for (const i of idx) { const p = doc.getPage(i); const m = p.getMediaBox(); p.setCropBox(m.x, m.y, m.width, m.height); } return { oldToNew: (i) => i, newToOld: (i) => (idx.includes(i) ? -1 : i) }; });
      if (r.mode === 'margins') return this.pdfOp((doc) => { D.cropPages(doc, idx, { margins: { t: r.t, b: r.b, l: r.l, r: r.rr } }); return { oldToNew: (i) => i, newToOld: (i) => (idx.includes(i) ? -1 : i) }; });
      // auto: content bounds from a low-resolution render of each page
      toast('正在分析页面内容边界…');
      const boxes = new Map();
      for (const i of idx) {
        const page = await this.pdfDoc.getPage(i + 1);
        const vp = page.getViewport({ scale: 0.6, rotation: 0 });
        const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
        const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
        await page.render({ canvas: cv, canvasContext: g, viewport: vp, annotationMode: S.pdfjs.AnnotationMode.ENABLE_STORAGE }).promise;
        const d = g.getImageData(0, 0, cv.width, cv.height).data;
        let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
        for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const k = (y * cv.width + x) * 4; if (d[k] < 245 || d[k + 1] < 245 || d[k + 2] < 245) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
        if (x1 < 0) continue;
        const a = vp.convertToPdfPoint(x0, y1), b = vp.convertToPdfPoint(x1, y0);
        boxes.set(i, { x: Math.min(a[0], b[0]) - r.pad, y: Math.min(a[1], b[1]) - r.pad, width: Math.abs(b[0] - a[0]) + 2 * r.pad, height: Math.abs(b[1] - a[1]) + 2 * r.pad });
      }
      return this.pdfOp((doc) => { for (const [i, box] of boxes) D.cropPages(doc, [i], { box }); return { oldToNew: (i) => i, newToOld: (i) => (boxes.has(i) ? -1 : i) }; });
    },
    async resizeDialog() {
      const n = this.pdfDoc.numPages;
      const r = await form('更改页面尺寸', [
        { key: 'paper', label: '纸张', type: 'select', value: 'A4', options: [...Object.keys(PAPER).map(k => ({ label: k, value: k })), { label: '自定义（mm）', value: 'custom' }] },
        { key: 'w', label: '自定义宽 (mm)', type: 'number', value: 210 }, { key: 'hh', label: '自定义高 (mm)', type: 'number', value: 297 },
        { key: 'fit', label: '内容', type: 'select', value: 'fit', options: [{ label: '等比缩放以适应', value: 'fit' }, { label: '不缩放（居中）', value: 'none' }] },
        { key: 'range', label: '页面范围', value: `1-${n}` },
      ], { ok: '应用' });
      if (!r) return;
      const size = r.paper === 'custom' ? [r.w * 72 / 25.4, r.hh * 72 / 25.4] : PAPER[r.paper];
      const idx = S.parseRanges(r.range, n);
      this._opLabel = '更改页面尺寸';
      return this.pdfOp(async (doc) => { await D.resizePages(doc, idx, size, r.fit); return { oldToNew: (i) => i, newToOld: (i) => (idx.includes(i) ? -1 : i) }; });
    },
    // ================================================================ custom split: several page ranges → several named PDFs (folder or ZIP)
    async splitCustom() {
      const n = this.pdfDoc.numPages;
      const base = basename(this.tab.path || 'document.pdf').replace(/\.pdf$/i, '');
      const r = await splitCustomDialog(n, base, this._splitPlan, (this.outline || []).filter(o => o.page != null).sort((a, b) => a.page - b.page));
      if (!r) return;
      this._splitPlan = r.plan; // reopening the dialog keeps the plan for this document
      await S.ensurePdfLib();
      toast('正在拆分…');
      const PDFLib = S.PDFLib;
      const src = await PDFLib.PDFDocument.load(await this.finalBytes(), { ignoreEncryption: true });
      const files = [];
      for (const part of r.parts) {
        const out = await PDFLib.PDFDocument.create();
        (await out.copyPages(src, part.idx)).forEach(pg => out.addPage(pg));
        if (r.keepOutline && this.outline && this.outline.length) ops.writeOutline(out, ops.remapOutline(this.outline, (i) => part.idx.indexOf(i)));
        out.setTitle(part.name); out.setProducer('阅');
        files.push({ name: part.name + '.pdf', data: await out.save() });
      }
      const api = this.ctx.api;
      let where;
      if (r.mode === 'zip') {
        const p = await api.saveDialog({ title: '保存 ZIP', defaultPath: dirOf(this.tab.path) + r.folder + '.zip', filters: [{ name: 'ZIP 压缩包', extensions: ['zip'] }] });
        if (!p) return;
        await api.writeZip(p, files);
        where = p;
      } else {
        const dir = await api.openDialog({ folder: true, title: '选择保存位置' });
        if (!dir.length) return;
        const sep = dir[0].includes('\\') ? '\\' : '/';
        const target = r.newFolder ? dir[0] + sep + r.folder : dir[0];
        if (r.newFolder) await api.mkdirp(target);
        const exist = [];
        for (const f of files) if (await api.stat(target + sep + f.name)) exist.push(f.name);
        if (exist.length && (await confirmBox('文件已存在', `${exist.length} 个文件已存在：\n${exist.slice(0, 6).join('\n')}${exist.length > 6 ? '\n…' : ''}\n\n要覆盖吗？`, ['覆盖', '取消'])) !== 0) return;
        for (const f of files) await api.writeBinary(target + sep + f.name, f.data);
        where = target + sep + files[0].name;
      }
      const total = files.reduce((a, f) => a + f.data.length, 0);
      const msg = `已生成 ${files.length} 个 PDF（共 ${formatSize(total)}）\n${r.mode === 'zip' ? where : dirOf(where).replace(/[\\/]$/, '')}`;
      if ((await confirmBox('拆分完成', msg, [r.mode === 'zip' ? '在文件夹中显示' : '打开文件夹', '关闭'])) === 0) api.reveal(where);
    },
    async splitPagesDialog() {
      const n = this.pdfDoc.numPages;
      const r = await form('拆分页面', [
        { key: 'dir', label: '方向', type: 'select', value: 'v', options: [{ label: '左右各一半（扫描的双页）', value: 'v' }, { label: '上下各一半', value: 'h' }] },
        { key: 'parts', label: '份数', type: 'select', value: '2', options: ['2', '3', '4'].map(v => ({ label: v, value: v })) },
        { key: 'range', label: '页面范围', value: this.selPages.size > 1 ? S.rangesText([...this.selPages].sort((a, b) => a - b)) : `1-${n}` },
      ], { ok: '拆分' });
      if (!r) return;
      const idx = S.parseRanges(r.range, n), parts = Number(r.parts);
      const newToOld = []; for (let i = 0; i < n; i++) { newToOld.push(idx.includes(i) ? -1 : i); if (idx.includes(i)) for (let k = 1; k < parts; k++) newToOld.push(-1); }
      const oldToNew = (i) => { let c = 0; for (let k = 0; k < i; k++) c += idx.includes(k) ? parts : 1; return c; };
      this._opLabel = '拆分页面';
      return this.pdfOp(async (doc) => { await D.splitPages(doc, idx, parts, r.dir); return { oldToNew, newToOld: (i) => newToOld[i] }; });
    },
    async nupDialog() {
      const r = await form('多页合一 / 小册子', [
        { key: 'mode', label: '方式', type: 'select', value: '2', options: [{ label: '2 页合一（横向）', value: '2' }, { label: '4 页合一', value: '4' }, { label: '6 页合一', value: '6' }, { label: '9 页合一', value: '9' }, { label: '小册子（对折装订，双面短边打印）', value: 'booklet' }] },
        { key: 'paper', label: '纸张', type: 'select', value: 'A4', options: Object.keys(PAPER).map(k => ({ label: k, value: k })) },
        { key: 'border', label: '画页面边框', type: 'checkbox', value: false },
      ], { ok: '生成新 PDF…' });
      if (!r) return;
      const p = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '') + (r.mode === 'booklet' ? '-booklet.pdf' : `-${r.mode}up.pdf`), filters: this.saveFilters() });
      if (!p) return;
      await S.ensurePdfLib(); D.setPdfLib(S.PDFLib);
      const src = await S.PDFLib.PDFDocument.load(await this.finalBytes(), { ignoreEncryption: true });
      const out = await D.nUp(src, { n: r.mode === 'booklet' ? 2 : Number(r.mode), size: PAPER[r.paper], order: r.mode === 'booklet' ? D.bookletOrder(src.getPageCount()) : null, border: r.border });
      await this.ctx.api.writeBinary(p, await out.save());
      if ((await confirmBox('已生成', p + (r.mode === 'booklet' ? '\n\n打印时选择“双面 · 短边翻转”，然后对折装订。' : ''), ['打开', '关闭'])) === 0) this.ctx.openPath(p);
    },

    // ================================================================ insert pages picked from thumbnails
    async insertFromPicker() {
      const f = await this.ctx.api.openDialog({ title: '选择要从中挑选页面的 PDF', single: true, filters: [{ name: 'PDF', extensions: ['pdf'] }] });
      if (!f.length) return;
      const { data } = await this.ctx.api.readBinary(f[0]);
      const other = await S.pdfjs.getDocument({ data: data.slice(), worker: S.getWorker(), cMapUrl: S.NM + 'pdfjs-dist/cmaps/', cMapPacked: true, standardFontDataUrl: S.NM + 'pdfjs-dist/standard_fonts/' }).promise;
      const chosen = new Set();
      const grid = h('div', { class: 'pick-grid' });
      const io = new IntersectionObserver(async (ents) => { for (const en of ents) if (en.isIntersecting && !en.target.dataset.done) { en.target.dataset.done = 1; const i = Number(en.target.dataset.i); const pg = await other.getPage(i + 1); const vp1 = pg.getViewport({ scale: 1 }); const vp = pg.getViewport({ scale: 220 / vp1.width }); const cv = en.target.querySelector('canvas'); cv.width = vp.width; cv.height = vp.height; await pg.render({ canvas: cv, canvasContext: cv.getContext('2d'), viewport: vp }).promise; } }, { root: grid, rootMargin: '200px' });
      for (let i = 0; i < other.numPages; i++) {
        const cell = h('div', { class: 'pick-cell', 'data-i': i, onclick: () => { if (chosen.has(i)) chosen.delete(i); else chosen.add(i); cell.classList.toggle('on', chosen.has(i)); info.textContent = `已选 ${chosen.size} 页`; } }, h('canvas', {}), h('div', { class: 'thumb-num' }, String(i + 1)));
        grid.append(cell); io.observe(cell);
      }
      const info = h('span', { class: 'muted' }, '点击缩略图选择页面');
      const pos = h('input', { type: 'number', min: 0, max: this.pdfDoc.numPages, value: this.viewer.currentPageNumber, class: 'num-input', title: '插入到当前文档第几页之后（0 = 最前面）' });
      const go = await new Promise((resolve) => {
        const back = h('div', { class: 'modal-back' });
        const close = (v) => { io.disconnect(); back.remove(); resolve(v); };
        back.append(h('div', { class: 'modal xwide' }, h('div', { class: 'modal-title' }, '从 ' + basename(f[0]) + ' 挑选页面'), grid,
          h('div', { class: 'modal-actions' }, info, h('button', { class: 'btn', onclick: () => { for (let i = 0; i < other.numPages; i++) chosen.add(i); grid.querySelectorAll('.pick-cell').forEach(c => c.classList.add('on')); info.textContent = `已选 ${chosen.size} 页`; } }, '全选'),
            h('span', { class: 'spacer' }), h('span', {}, '插入到第 '), pos, h('span', {}, ' 页之后 '),
            h('button', { class: 'btn', onclick: () => close(false) }, '取消'), h('button', { class: 'btn primary', onclick: () => close(true) }, '插入'))));
        document.getElementById('modalRoot').append(back);
      });
      other.loadingTask.destroy();
      if (!go || !chosen.size) return;
      const sel = [...chosen].sort((a, b) => a - b), after = Math.max(0, Math.min(this.pdfDoc.numPages, Number(pos.value) || 0)), k = sel.length;
      this._opLabel = `插入 ${k} 页`;
      return this.pdfOp(async (doc) => {
        const src = await S.PDFLib.PDFDocument.load(data, { ignoreEncryption: true });
        const pages = await doc.copyPages(src, sel);
        pages.forEach((pg, j) => doc.insertPage(after + j, pg));
        return { oldToNew: (i) => (i < after ? i : i + k), newToOld: (i) => (i < after ? i : i < after + k ? -1 : i - k) };
      });
    },

    // ================================================================ OCR (languages, deskew, image regions, parallel, report)
    async runOcr() {
      if (this.encrypted) return toast('加密 PDF 不支持 OCR', 'warn');
      const texts = await this.getPageTexts();
      const scanned = texts.map((t, i) => (t.replace(/\s/g, '').length < 20 ? i : -1)).filter(i => i >= 0);
      const userLangs = await this.ctx.api.ocrUserLangs().catch(() => []);
      const saved = (localStorage.getItem('moyue.ocrLangs') || 'chi_sim,eng').split(',');
      const r = await form('OCR 文字识别', [
        { key: 'range', label: '页面范围', value: scanned.length ? S.rangesText(scanned) : `${this.viewer.currentPageNumber}`, hint: scanned.length ? `检测到 ${scanned.length} 页几乎没有文字（扫描件）` : '此文档已有文字层：可指定页码，并勾选“只识别图片区域”' },
        ...LANGS.map(([k, l]) => ({ key: 'L_' + k, label: l, type: 'checkbox', value: saved.includes(k) })),
        ...userLangs.map(k => ({ key: 'L_' + k, label: k + '（自定义）', type: 'checkbox', value: saved.includes(k) })),
        { key: 'addLang', label: '添加语言', type: 'checkbox', value: false, hint: '勾选后会让你选择 .traineddata 文件（可从 tesseract-ocr/tessdata 下载）' },
        { key: 'dpi', label: '识别分辨率', type: 'select', value: '300', options: [{ label: '200 DPI（快）', value: '200' }, { label: '300 DPI（推荐）', value: '300' }, { label: '400 DPI（小字）', value: '400' }] },
        { key: 'deskew', label: '自动纠正歪斜', type: 'checkbox', value: true },
        { key: 'regions', label: '只识别图片区域（保留已有文字）', type: 'checkbox', value: !scanned.length },
        { key: 'workers', label: '并行识别', type: 'select', value: String(Math.min(4, Math.max(1, Math.floor((navigator.hardwareConcurrency || 4) / 2)))), options: ['1', '2', '3', '4'].map(v => ({ label: v + ' 个进程', value: v })) },
        { key: 'report', label: '完成后生成置信度报告', type: 'checkbox', value: true },
      ], { ok: '开始识别' });
      if (!r) return;
      if (r.addLang) { const f = await this.ctx.api.openDialog({ title: '选择 .traineddata 语言文件', filters: [{ name: 'Tesseract 语言', extensions: ['traineddata', 'gz'] }] }); for (const p of f) { const code = await this.ctx.api.ocrAddLang(p); r['L_' + code] = true; toast('已添加语言 ' + code); } }
      const langs = Object.keys(r).filter(k => k.startsWith('L_') && r[k]).map(k => k.slice(2));
      if (!langs.length) return toast('请至少选择一种语言', 'warn');
      localStorage.setItem('moyue.ocrLangs', langs.join(','));
      const idx = S.parseRanges(r.range, this.pdfDoc.numPages);
      if (!idx.length) return;
      const tmod = await import(S.NM + 'tesseract.js/dist/tesseract.esm.min.js');
      const Tesseract = tmod.createWorker ? tmod : tmod.default;
      const prog = h('div', { class: 'ocr-progress' }, '正在加载识别模型…');
      const cancelBtn = h('button', { class: 'btn small' }, '取消');
      const panel = h('div', { class: 'pdf-busy-panel' }, prog, cancelBtn);
      this.main.append(panel);
      let cancelled = false; cancelBtn.onclick = () => { cancelled = true; prog.textContent = '正在取消…'; };
      const nW = Math.min(Number(r.workers), idx.length);
      const scheduler = Tesseract.createScheduler();
      try {
        for (let w = 0; w < nW; w++) {
          const worker = await Tesseract.createWorker(langs, 1, { workerPath: S.NM + 'tesseract.js/dist/worker.min.js', corePath: S.NM + 'tesseract.js-core/', langPath: 'app://moyue/tessdata', gzip: true, workerBlobURL: false }, { debug_file: '/dev/null' });
          scheduler.addWorker(worker);
          prog.textContent = `正在加载识别模型（${w + 1}/${nW}）…`;
        }
        let done = 0;
        const results = await Promise.all(idx.map(async (pi) => {
          if (cancelled) return null;
          const page = await this.pdfDoc.getPage(pi + 1);
          const vp = page.getViewport({ scale: Number(r.dpi) / 72, rotation: page.rotate });
          const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
          const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
          await page.render({ canvas: cv, canvasContext: g, viewport: vp, annotationMode: S.pdfjs.AnnotationMode.DISABLE }).promise;
          // regions: only image areas of the page
          let regions = [{ x: 0, y: 0, w: cv.width, h: cv.height }];
          if (r.regions) {
            const rects = await this.imageRectsOf(pi + 1);
            regions = rects.map(([x0, y0, x1, y1]) => { const a = vp.convertToViewportPoint(x0, y0), b = vp.convertToViewportPoint(x1, y1); return { x: Math.max(0, Math.floor(Math.min(a[0], b[0]))), y: Math.max(0, Math.floor(Math.min(a[1], b[1]))), w: Math.ceil(Math.abs(b[0] - a[0])), h: Math.ceil(Math.abs(b[1] - a[1])) }; }).filter(q => q.w > 60 && q.h > 30);
          }
          const words = []; let confSum = 0, confN = 0; const low = [];
          for (const rg of regions) {
            if (cancelled) break;
            let src = cv;
            if (regions.length > 1 || rg.w !== cv.width) { src = document.createElement('canvas'); src.width = rg.w; src.height = rg.h; src.getContext('2d').drawImage(cv, rg.x, rg.y, rg.w, rg.h, 0, 0, rg.w, rg.h); }
            const { data } = await scheduler.addJob('recognize', src, { rotateAuto: !!r.deskew }, { blocks: true });
            const ang = data.rotateRadians || 0, cx = src.width / 2, cy = src.height / 2, ca = Math.cos(-ang), sa = Math.sin(-ang);
            const back = (x, y) => [cx + (x - cx) * ca - (y - cy) * sa + rg.x, cy + (x - cx) * sa + (y - cy) * ca + rg.y];
            for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
              let run = null;
              for (const w of l.words || []) {
                confSum += w.confidence; confN++; if (w.confidence < 60 && w.text.trim()) low.push(w.text);
                const cjk = /[　-鿿가-힯＀-￯]/.test(w.text);
                if (run && cjk && run.cjk && w.bbox.x0 - run.bbox.x1 < (w.bbox.y1 - w.bbox.y0) * 0.6) { run.text += w.text; run.bbox.x1 = w.bbox.x1; run.bbox.y0 = Math.min(run.bbox.y0, w.bbox.y0); run.bbox.y1 = Math.max(run.bbox.y1, w.bbox.y1); run.confidence = Math.min(run.confidence, w.confidence); }
                else { if (run) words.push(run); run = { text: w.text, bbox: { ...w.bbox }, confidence: w.confidence, cjk }; }
              }
              if (run) words.push(run);
            }
            // map boxes back to page pixels (undo deskew rotation and region offset)
            for (const w of words) if (!w.mapped) { const c = back((w.bbox.x0 + w.bbox.x1) / 2, (w.bbox.y0 + w.bbox.y1) / 2); const hw = (w.bbox.x1 - w.bbox.x0) / 2, hh = (w.bbox.y1 - w.bbox.y0) / 2; w.bbox = { x0: c[0] - hw, x1: c[0] + hw, y0: c[1] - hh, y1: c[1] + hh }; w.mapped = true; }
          }
          done++; prog.textContent = `已识别 ${done}/${idx.length} 页…`;
          return { page: pi, words, w: cv.width, hgt: cv.height, conf: confN ? confSum / confN : 0, low };
        }));
        if (cancelled) { toast('已取消 OCR'); return; }
        const res = results.filter(Boolean);
        const allText = res.map(x => x.words.map(w => w.text).join('')).join('');
        if (!allText.trim()) { toast('没有识别出文字', 'warn'); return; }
        prog.textContent = '正在写入文字层…';
        this._opLabel = 'OCR 文字层';
        await this.pdfOp(async (doc) => {
          const font = await this.fontFor(doc, this.cjkFont(), allText);
          for (const x of res) await ops.addOcrLayer(doc, x.page, x.words, x.w, x.hgt, font);
          return { oldToNew: (i) => i, newToOld: (i) => i };
        }, { keepThumbs: true });
        this.pageTexts = null;
        const avg = res.reduce((s, x) => s + x.conf, 0) / res.length;
        toast(`OCR 完成：${res.length} 页，平均置信度 ${avg.toFixed(0)}%。现在可以搜索和复制文字`, 'ok', 6000);
        if (r.report) {
          const rep = `# OCR 置信度报告 — ${basename(this.tab.path)}\n\n语言：${langs.join(' + ')}，${r.dpi} DPI${r.deskew ? '，自动纠偏' : ''}${r.regions ? '，仅图片区域' : ''}\n\n| 页 | 词数 | 平均置信度 | 低置信度词（<60%） |\n|---|---|---|---|\n` + res.map(x => `| ${x.page + 1} | ${x.words.length} | ${x.conf.toFixed(1)}% | ${x.low.slice(0, 15).join(' ').replace(/\|/g, '\\|')}${x.low.length > 15 ? ` …（共 ${x.low.length} 个）` : ''} |`).join('\n') + '\n\n低置信度的词建议对照原图检查。\n';
          this.ctx.openUntitled(rep, 'markdown', basename(this.tab.path).replace(/\.pdf$/i, '') + '-OCR报告.md');
        }
      } catch (e) { console.error(e); toast('OCR 失败：' + e.message, 'error', 8000); }
      finally { try { await scheduler.terminate(); } catch { /* ignore */ } panel.remove(); }
    },

    // ================================================================ Word / Markdown / tables
    async stextPages() {
      const bytes = await this.finalBytes();
      const { pages } = await this.ctx.api.pdfEngine('stext', { bytes, password: this.password || '' });
      return pages;
    },
    async renderRegionPng(page, bbox, dpi = 150) {
      // bbox in MuPDF page space (top-left origin, unrotated)
      const pg = await this.pdfDoc.getPage(page + 1);
      const vp = pg.getViewport({ scale: dpi / 72, rotation: 0 });
      const H = pg.view[3] - pg.view[1];
      const [vx, vy] = vp.convertToViewportPoint(bbox.x + pg.view[0], H - bbox.y + pg.view[1]);
      const w = Math.max(1, Math.ceil(bbox.w * dpi / 72)), hh = Math.max(1, Math.ceil(bbox.h * dpi / 72));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh);
      await pg.render({ canvas: cv, canvasContext: g, viewport: vp, transform: [1, 0, 0, 1, -vx, -vy] }).promise;
      const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
      return { bytes: new Uint8Array(await blob.arrayBuffer()), w, h: hh };
    },
    async exportMarkdown() {
      const p = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '.md'), filters: [{ name: 'Markdown', extensions: ['md'] }] });
      if (!p) return;
      toast('正在分析版面…');
      const pages = await this.stextPages();
      const sep = p.includes('\\') ? '\\' : '/';
      const dir = p.slice(0, p.lastIndexOf(sep)), stem = basename(p).replace(/\.md$/i, ''), assets = `${stem}-assets`;
      const images = {}; let n = 0;
      for (const pg of pages) for (const b of pg.blocks || []) {
        if (b.type !== 'image' || b.bbox.w < 30 || b.bbox.h < 30) continue;
        const img = await this.renderRegionPng(pg.page, b.bbox, 150);
        if (!n) await this.ctx.api.mkdirp(dir + sep + assets);
        const name = `p${pg.page + 1}-img${++n}.png`;
        await this.ctx.api.writeBinary(dir + sep + assets + sep + name, img.bytes);
        images[`${pg.page}:${Math.round(b.bbox.x)}:${Math.round(b.bbox.y)}`] = `${assets}/${name}`;
      }
      const vocab = T.buildVocab(await this.getPageTexts());
      const md = T.toMarkdown(pages, { images, vocab });
      await this.ctx.api.writeBinary(p, new TextEncoder().encode(md));
      if ((await confirmBox('已导出 Markdown', `${p}\n图片 ${n} 张（${assets}/）`, ['打开', '关闭'])) === 0) this.ctx.openPath(p);
    },
    async exportTables() {
      toast('正在查找表格…');
      const pages = await this.stextPages();
      const tables = [];
      for (const pg of pages) for (const [k, t] of T.findTables(T.stextLines(pg), pg.width).entries()) tables.push({ page: pg.page, k, rows: t.rows });
      if (!tables.length) return toast('没有识别出表格（只支持文字对齐的表格；图片表格请先 OCR）', 'warn', 6000);
      const r = await form(`找到 ${tables.length} 个表格`, [{ key: 'fmt', label: '格式', type: 'select', value: 'xlsx', options: [{ label: 'Excel（每个表格一个工作表）', value: 'xlsx' }, { label: 'CSV（所有表格依次排列）', value: 'csv' }, { label: 'Markdown 表格（新标签页）', value: 'md' }] }], { ok: '导出' });
      if (!r) return;
      if (r.fmt === 'md') { this.ctx.openUntitled(tables.map(t => `### 第 ${t.page + 1} 页 表 ${t.k + 1}\n\n${T.tableMd(t.rows)}`).join('\n'), 'markdown', basename(this.tab.path).replace(/\.pdf$/i, '') + '-tables.md'); return; }
      const p = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '') + '-tables.' + r.fmt, filters: [{ name: r.fmt.toUpperCase(), extensions: [r.fmt] }] });
      if (!p) return;
      if (r.fmt === 'csv') {
        const esc = (s) => /[",\n]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : s;
        const csv = '﻿' + tables.map(t => `第 ${t.page + 1} 页 表 ${t.k + 1}\n` + t.rows.map(row => row.map(esc).join(',')).join('\n')).join('\n\n');
        await this.ctx.api.writeBinary(p, new TextEncoder().encode(csv));
      } else {
        const XLSX = await import(S.NM + 'xlsx/xlsx.mjs');
        const wb = XLSX.utils.book_new();
        for (const t of tables) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(t.rows.map(row => row.map(c => (/^-?\d+(\.\d+)?$/.test(c) ? Number(c) : c)))), `P${t.page + 1}-T${t.k + 1}`.slice(0, 31));
        await this.ctx.api.writeBinary(p, new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })));
      }
      toast(`已导出 ${tables.length} 个表格`, 'ok');
    },
    async exportWord() {
      const r = await form('导出为 Word', [{ key: 'breaks', label: '每个 PDF 页面后分页', type: 'checkbox', value: false }, { key: 'images', label: '包含图片', type: 'checkbox', value: true }], { ok: '导出…' });
      if (!r) return;
      const p = await this.ctx.api.saveDialog({ defaultPath: this.tab.path.replace(/\.pdf$/i, '.docx'), filters: [{ name: 'Word', extensions: ['docx'] }] });
      if (!p) return;
      toast('正在分析版面并生成 Word…');
      const docx = await loadUMD(S.NM + 'docx/dist/index.iife.js', 'docx');
      const pages = await this.stextPages();
      const all = pages.flatMap(pg => T.stextLines(pg).filter(l => !l.image).map(l => Math.round(l.size)));
      const cnt = new Map(); all.forEach(s => cnt.set(s, (cnt.get(s) || 0) + 1));
      const body = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 10;
      const vocab = T.buildVocab(await this.getPageTexts());
      const children = [];
      const run = (l, text) => new docx.TextRun({ text, bold: l.bold, italics: l.italic, size: Math.round(Math.min(l.size, body * 2.2) * 2), font: l.mono ? 'Consolas' : undefined });
      for (const pg of pages) {
        const lines = T.stextLines(pg);
        const tables = T.findTables(lines, pg.width);
        const used = new Set();
        let para = [], paraBlock = null, paraStyle = null;
        const flush = () => { if (!para.length) return; const text = T.joinLines(para.map(x => x.text), { vocab }); children.push(new docx.Paragraph({ children: [run(paraStyle, text)], spacing: { after: 120 } })); para = []; };
        for (const l of lines) {
          if (l.image) {
            flush();
            if (r.images && l.bbox.w > 30 && l.bbox.h > 30) { const img = await this.renderRegionPng(pg.page, l.bbox, 150); const wPt = Math.min(450, l.bbox.w); children.push(new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.ImageRun({ data: img.bytes, type: 'png', transformation: { width: wPt * 96 / 72, height: wPt * l.bbox.h / l.bbox.w * 96 / 72 } })] })); }
            continue;
          }
          const t = tables.find(tb => (l.y0 + l.y1) / 2 >= tb.y0 - 2 && (l.y0 + l.y1) / 2 <= tb.y1 + 2);
          if (t) {
            if (!used.has(t)) { flush(); used.add(t); const ncol = Math.max(...t.rows.map(x => x.length)); children.push(new docx.Table({ width: { size: 100, type: docx.WidthType.PERCENTAGE }, rows: t.rows.map((row, ri) => new docx.TableRow({ children: Array.from({ length: ncol }, (_, ci) => new docx.TableCell({ children: [new docx.Paragraph({ children: [new docx.TextRun({ text: row[ci] || '', bold: ri === 0, size: 18 })] })] })) })) }), new docx.Paragraph({})); }
            continue;
          }
          const text = l.text.trim(); if (!text) continue;
          const isHead = (l.size > body * 1.25 || (l.bold && text.length < 80 && /^([IVX]+|\d+(\.\d+)*|[A-H])\.?\s/.test(text))) && text.length < 120;
          if (isHead) { flush(); const lvl = l.size > body * 1.8 ? docx.HeadingLevel.TITLE : l.size > body * 1.35 ? docx.HeadingLevel.HEADING_1 : docx.HeadingLevel.HEADING_2; children.push(new docx.Paragraph({ heading: lvl, children: [new docx.TextRun({ text })] })); continue; }
          if (paraBlock && (paraBlock !== l.block || paraStyle.bold !== l.bold || paraStyle.italic !== l.italic)) flush();
          paraBlock = l.block; paraStyle = l; para.push(l);
        }
        flush();
        if (r.breaks && pg !== pages[pages.length - 1]) children.push(new docx.Paragraph({ children: [new docx.PageBreak()] }));
      }
      const info = this.info || {};
      const d = new docx.Document({ creator: info.Author || '阅', title: info.Title || basename(this.tab.path), styles: { default: { document: { run: { font: 'Times New Roman', size: body * 2 } } } }, sections: [{ children }] });
      const blob = await docx.Packer.toBlob(d);
      await this.ctx.api.writeBinary(p, new Uint8Array(await blob.arrayBuffer()));
      if ((await confirmBox('已导出 Word', p + '\n\n说明：版面按段落、标题、表格、图片重建；复杂排版（双栏、公式）会转为单栏文字。', ['打开', '关闭'])) === 0) this.ctx.api.openPath(p);
    },

    // ================================================================ metadata & sanitising
    async editProperties() {
      await S.ensurePdfLib();
      const doc = await S.PDFLib.PDFDocument.load(await this.currentBytes(), { ignoreEncryption: true, updateMetadata: false });
      const { PDFName, PDFDict } = S.PDFLib;
      const infoRef = doc.context.trailerInfo.Info; const infoDict = infoRef ? doc.context.lookup(infoRef, PDFDict) : null;
      const STD = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer', 'CreationDate', 'ModDate', 'Trapped'];
      const custom = [];
      if (infoDict) for (const [k, v] of infoDict.entries()) { const key = k.asString().slice(1); if (!STD.includes(key)) custom.push(`${key}=${v.decodeText ? v.decodeText() : String(v)}`); }
      const fmtD = (d) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
      const r = await form('文档属性与元数据', [
        { key: 'title', label: '标题', value: doc.getTitle() || '' }, { key: 'author', label: '作者', value: doc.getAuthor() || '' },
        { key: 'subject', label: '主题', value: doc.getSubject() || '' }, { key: 'keywords', label: '关键词', value: doc.getKeywords() || '' },
        { key: 'creator', label: '创建程序', value: doc.getCreator() || '' }, { key: 'producer', label: 'PDF 生成器', value: doc.getProducer() || '' },
        { key: 'created', label: '创建时间', type: 'datetime-local', value: fmtD(doc.getCreationDate()) }, { key: 'modified', label: '修改时间', type: 'datetime-local', value: fmtD(new Date()) },
        { key: 'lang', label: '文档语言', value: (doc.catalog.get(PDFName.of('Lang')) || '').toString().replace(/^\(|\)$/g, ''), hint: '如 zh-CN、en-US（读屏软件使用）' },
        { key: 'custom', label: '自定义字段', type: 'textarea', rows: 4, value: custom.join('\n'), hint: '每行一个：名称=值' },
        { key: 'xmp', label: '同时写入 XMP 元数据', type: 'checkbox', value: true },
      ], { ok: '保存属性' });
      if (!r) return;
      this._opLabel = '文档属性';
      return this.pdfOp((d) => {
        d.setTitle(r.title, { showInWindowTitleBar: true }); d.setAuthor(r.author); d.setSubject(r.subject);
        d.setKeywords(r.keywords.split(/[,，;；]\s*/).filter(Boolean)); d.setCreator(r.creator); d.setProducer(r.producer);
        if (r.created) d.setCreationDate(new Date(r.created)); d.setModificationDate(r.modified ? new Date(r.modified) : new Date());
        if (r.lang) d.catalog.set(PDFName.of('Lang'), S.PDFLib.PDFString.of(r.lang));
        const info = d.context.lookup(d.context.trailerInfo.Info, PDFDict);
        for (const line of r.custom.split('\n')) { const m = /^\s*([^=\s][^=]*?)\s*=\s*(.*)$/.exec(line); if (m && !STD.includes(m[1])) info.set(PDFName.of(m[1].replace(/[^A-Za-z0-9_.-]/g, '_')), S.PDFLib.PDFHexString.fromText(m[2])); }
        if (r.xmp) writeXmp(d, r);
        return { oldToNew: (i) => i };
      }, { keepThumbs: true });
    },
    async sanitizeDialog() {
      const r = await form('清除隐藏信息', [
        { key: 'metadata', label: '元数据（作者、程序、XMP、编辑记录）', type: 'checkbox', value: true },
        { key: 'js', label: 'JavaScript 与自动动作', type: 'checkbox', value: true },
        { key: 'attachments', label: '嵌入的附件', type: 'checkbox', value: true },
        { key: 'annots', label: '批注（保留链接）', type: 'checkbox', value: false },
        { key: 'forms', label: '表单（拍平为普通内容）', type: 'checkbox', value: false },
        { key: 'hiddenLayers', label: '图层信息', type: 'checkbox', value: false },
        { key: 'gc', label: '清理已删除但仍残留在文件中的旧内容（重建文件）', type: 'checkbox', value: true },
      ], { ok: '清除' });
      if (!r) return;
      let removed = [];
      this._opLabel = '清除隐藏信息';
      await this.commit(async () => {
        await S.ensurePdfLib(); D.setPdfLib(S.PDFLib);
        const doc = await S.PDFLib.PDFDocument.load(await this.finalBytes(), { updateMetadata: false });
        removed = D.sanitize(doc, r);
        let bytes = await doc.save({ useObjectStreams: true });
        if (r.gc) bytes = (await this.ctx.api.pdfEngine('optimize', { bytes, dedupe: true, objstm: true })).bytes;
        return { bytes, map: () => -1 };
      }, { keepThumbs: true });
      toast(removed.length ? '已清除：' + removed.join('、') + '。保存后生效' : '没有发现需要清除的内容', 'ok', 7000);
    },

    // ================================================================ batch processing
    async batchDialog() {
      const files = await this.ctx.api.openDialog({ title: '选择要批量处理的 PDF（可多选）', filters: [{ name: 'PDF', extensions: ['pdf'] }] });
      if (!files.length) return;
      const r = await form(`批量处理 ${files.length} 个文件`, [
        { key: 'merge', label: '合并为一个 PDF（按选择顺序，保留书签）', type: 'checkbox', value: false },
        { key: 'ocr', label: 'OCR（只处理没有文字的页面，中文+英文）', type: 'checkbox', value: false },
        { key: 'compress', label: '压缩优化', type: 'checkbox', value: true },
        { key: 'numbers', label: '添加页码（页脚居中“{n} / {total}”）', type: 'checkbox', value: false },
        { key: 'wm', label: '文字水印（留空不加）', value: '' },
        { key: 'sanitize', label: '清除元数据与 JavaScript', type: 'checkbox', value: false },
        { key: 'pw', label: '加密：打开密码（留空不加密）', type: 'password', value: '' },
        { key: 'linearize', label: '优化为网页快速查看', type: 'checkbox', value: false },
        { key: 'suffix', label: '输出文件名后缀', value: '-processed' },
      ], { ok: '选择输出文件夹…' });
      if (!r) return;
      const dir = await this.ctx.api.openDialog({ folder: true, title: '选择输出文件夹' });
      if (!dir.length) return;
      const sep = dir[0].includes('\\') ? '\\' : '/';
      await S.ensurePdfLib(); D.setPdfLib(S.PDFLib); ops.setPdfLib(S.PDFLib);
      const log = h('div', { class: 'batch-log' });
      const panel = h('div', { class: 'pdf-busy-panel batch' }, log);
      this.main.append(panel);
      const say = (t, cls = '') => { log.append(h('div', { class: cls }, t)); log.scrollTop = log.scrollHeight; };
      const process = async (bytes, name) => {
        const L = S.PDFLib;
        if (r.ocr) {
          const js = await S.pdfjs.getDocument({ data: bytes.slice(), worker: S.getWorker() }).promise;
          const empty = [];
          for (let i = 0; i < js.numPages; i++) { const t = await (await js.getPage(i + 1)).getTextContent(); if (t.items.map(x => x.str).join('').replace(/\s/g, '').length < 20) empty.push(i); }
          if (empty.length) {
            say(`  OCR ${empty.length} 页…`);
            const tm = await import(S.NM + 'tesseract.js/dist/tesseract.esm.min.js'); const Tess = tm.createWorker ? tm : tm.default;
            const worker = await Tess.createWorker(['chi_sim', 'eng'], 1, { workerPath: S.NM + 'tesseract.js/dist/worker.min.js', corePath: S.NM + 'tesseract.js-core/', langPath: 'app://moyue/tessdata', gzip: true, workerBlobURL: false }, { debug_file: '/dev/null' });
            const doc = await L.PDFDocument.load(bytes, { updateMetadata: false });
            const res = [];
            for (const i of empty) {
              const pg = await js.getPage(i + 1); const vp = pg.getViewport({ scale: 300 / 72, rotation: pg.rotate });
              const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
              const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
              await pg.render({ canvas: cv, canvasContext: g, viewport: vp }).promise;
              const { data } = await worker.recognize(cv, {}, { blocks: true });
              const words = []; for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) for (const w of l.words || []) words.push({ text: w.text, bbox: w.bbox, confidence: w.confidence });
              res.push({ i, words, w: cv.width, hgt: cv.height });
            }
            await worker.terminate();
            const all = res.map(x => x.words.map(w => w.text).join('')).join('');
            if (all.trim()) { const font = await this.fontFor(doc, this.cjkFont(), all); for (const x of res) await ops.addOcrLayer(doc, x.i, x.words, x.w, x.hgt, font); bytes = await doc.save(); }
          }
          js.loadingTask.destroy();
        }
        if (r.numbers || r.wm || r.sanitize) {
          const doc = await L.PDFDocument.load(bytes, { updateMetadata: false });
          const all = new Set(doc.getPageIndices());
          if (r.numbers) await D.headerFooter(doc, { fc: '{n} / {total}', size: 9, margin: 24, indices: all, start: 1, first: 1, file: name }, async (t) => this.fontFor(doc, this.latinFont(), t));
          if (r.wm) await D.watermark(doc, { kind: 'text', text: r.wm, size: 48, opacity: 0.15, color: '#888888', under: true, indices: all }, async (t) => this.fontFor(doc, /[^\x00-\x7f]/.test(t) ? this.cjkFont() : this.latinFont(), t));
          if (r.sanitize) D.sanitize(doc, { metadata: true, js: true });
          bytes = await doc.save({ useObjectStreams: true });
        }
        if (r.compress) { const st = await this.ctx.api.pdfEngine('recompressImages', { bytes }); bytes = st.bytes; bytes = (await this.ctx.api.pdfEngine('optimize', { bytes, dedupe: true, objstm: true })).bytes; }
        if (r.linearize) bytes = (await this.ctx.api.pdfEngine('optimize', { bytes, dedupe: false, objstm: false, linearize: true })).bytes;
        if (r.pw) bytes = (await this.ctx.api.pdfEngine('encrypt', { bytes, userPw: r.pw, ownerPw: r.pw + '#owner' })).bytes;
        return bytes;
      };
      let ok = 0;
      try {
        if (r.merge) {
          say(`合并 ${files.length} 个文件…`);
          const out = await S.PDFLib.PDFDocument.create(); const outline = [];
          for (const f of files) {
            const { data } = await this.ctx.api.readBinary(f);
            const src = await S.PDFLib.PDFDocument.load(data, { ignoreEncryption: true });
            if (src.isEncrypted) { say('  跳过（加密）：' + basename(f), 'err'); continue; }
            let items = []; try { const js = await S.pdfjs.getDocument({ data: data.slice(), worker: S.getWorker() }).promise; items = await ops.readOutline(js); js.loadingTask.destroy(); } catch { /* none */ }
            const start = out.getPageCount();
            (await out.copyPages(src, src.getPageIndices())).forEach(pg => out.addPage(pg));
            outline.push({ title: basename(f).replace(/\.pdf$/i, ''), page: start, children: ops.remapOutline(items, (i) => start + i) });
          }
          ops.writeOutline(out, outline);
          const bytes = await process(await out.save(), 'merged');
          const p = `${dir[0]}${sep}merged${r.suffix}.pdf`;
          await this.ctx.api.writeBinary(p, bytes); ok = 1; say('✓ ' + p, 'ok');
        } else {
          for (const f of files) {
            try {
              say(basename(f));
              const { data } = await this.ctx.api.readBinary(f);
              const bytes = await process(data, basename(f));
              const p = `${dir[0]}${sep}${basename(f).replace(/\.pdf$/i, '')}${r.suffix}.pdf`;
              await this.ctx.api.writeBinary(p, bytes); ok++;
              say(`  ✓ ${formatSize(data.length)} → ${formatSize(bytes.length)}`, 'ok');
            } catch (e) { say('  ✗ ' + e.message, 'err'); }
          }
        }
      } finally {
        say(`完成：${ok} 个文件写入 ${dir[0]}`);
        panel.append(h('button', { class: 'btn small', onclick: () => panel.remove() }, '关闭'), h('button', { class: 'btn small', onclick: () => this.ctx.api.openPath(dir[0]) }, '打开文件夹'));
      }
    },

    // ================================================================ vector printing
    async print() {
      const n = this.pdfDoc.numPages;
      const r = await form('打印', [
        { key: 'range', label: '页码范围', value: `1-${n}`, hint: '如 1-3,5；当前页：' + this.viewer.currentPageNumber },
        { key: 'copies', label: '份数', type: 'number', value: 1, min: 1 },
        { key: 'duplex', label: '双面', type: 'select', value: 'simplex', options: [{ label: '单面', value: 'simplex' }, { label: '双面（长边翻转）', value: 'longEdge' }, { label: '双面（短边翻转）', value: 'shortEdge' }] },
        { key: 'nup', label: '每张纸页数', type: 'select', value: '1', options: ['1', '2', '4', '6', '9', '16'].map(v => ({ label: v, value: v })) },
        { key: 'booklet', label: '小册子（自动拼版，双面短边）', type: 'checkbox', value: false },
        { key: 'color', label: '彩色', type: 'checkbox', value: true },
        { key: 'annots', label: '打印批注与表单内容', type: 'checkbox', value: true },
        { key: 'mode', label: '方式', type: 'select', value: 'vector', options: [{ label: '矢量（清晰，推荐）', value: 'vector' }, { label: '图像（兼容性最好）', value: 'raster' }] },
      ], { ok: '下一步：选择打印机' });
      if (!r) return;
      let idx = S.parseRanges(r.range, n);
      if (!idx.length) return toast('页码无效', 'warn');
      this.busy = true;
      try {
        let bytes = await this.finalBytes();
        await S.ensurePdfLib(); D.setPdfLib(S.PDFLib);
        if (r.booklet) {
          const src = await S.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
          const sub = await S.PDFLib.PDFDocument.create(); (await sub.copyPages(src, idx)).forEach(pg => sub.addPage(pg));
          const firstSize = src.getPage(idx[0]).getSize();
          const out = await D.nUp(sub, { n: 2, size: firstSize.width < firstSize.height ? [firstSize.width, firstSize.height] : [firstSize.height, firstSize.width], order: D.bookletOrder(sub.getPageCount()), margin: 0, gap: 0 });
          bytes = await out.save(); idx = out.getPageIndices(); r.duplex = 'shortEdge';
        }
        let html = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{margin:0}html,body{margin:0;background:#fff}.pg{page-break-after:always;break-after:page;overflow:hidden;position:relative}.pg>img,.pg>svg{display:block;width:100%;height:100%}</style></head><body>';
        const vector = r.mode === 'vector' && idx.length <= 150;
        const js = vector ? null : await S.pdfjs.getDocument({ data: bytes.slice(), worker: S.getWorker() }).promise;
        const meta = await S.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
        const pageCss = [];
        for (let k = 0; k < idx.length; k += 10) {
          const chunk = idx.slice(k, k + 10);
          toast(`正在准备打印 ${Math.min(k + 10, idx.length)}/${idx.length}…`);
          let svgs = [];
          if (vector) svgs = (await this.ctx.api.pdfEngine('svg', { bytes, pages: chunk, password: this.password || '', annots: r.annots })).svgs;
          for (let j = 0; j < chunk.length; j++) {
            const pg = meta.getPage(chunk[j]); const { width, height } = pg.getCropBox(); const rot = pg.getRotation().angle % 180;
            const W = rot ? height : width, H = rot ? width : height;
            pageCss.push([W, H]);
            if (vector) html += `<div class="pg" style="width:${W}pt;height:${H}pt"><img src="data:image/svg+xml;base64,${b64(svgs[j])}"></div>`;
            else {
              const page = await js.getPage(chunk[j] + 1); const vp = page.getViewport({ scale: 200 / 72 });
              const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
              const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
              await page.render({ canvas: cv, canvasContext: g, viewport: vp, annotationMode: r.annots ? S.pdfjs.AnnotationMode.ENABLE_STORAGE : S.pdfjs.AnnotationMode.DISABLE }).promise;
              html += `<div class="pg" style="width:${W}pt;height:${H}pt"><img src="${cv.toDataURL('image/jpeg', 0.92)}"></div>`;
            }
          }
        }
        if (js) js.loadingTask.destroy();
        const [W0, H0] = pageCss[0];
        html = html.replace('@page{margin:0}', `@page{margin:0;size:${W0}pt ${H0}pt}`) + '</body></html>';
        const res = await this.ctx.api.printHtml(html, { duplexMode: r.duplex === 'simplex' ? undefined : r.duplex, copies: Math.max(1, r.copies | 0), pagesPerSheet: Number(r.nup) > 1 ? Number(r.nup) : undefined, color: r.color, landscape: W0 > H0 });
        if (res && !res.ok && res.reason && res.reason !== 'cancelled') toast('打印失败：' + res.reason, 'error');
      } finally { this.busy = false; }
    },
    // PNG export & other renderers see everything that will be saved (objects, shapes, markup…)
    async renderPageCanvas(n, dpi, mode = S.pdfjs.AnnotationMode.ENABLE_STORAGE) {
      let doc = this.pdfDoc;
      if (this.objects.length) {
        const key = JSON.stringify(this.objects).length + ':' + this.history.length;
        if (this._rdKey !== key) { if (this._rdDoc) this._rdDoc.loadingTask.destroy(); this._rdDoc = await S.pdfjs.getDocument({ data: await this.finalBytes(), worker: S.getWorker(), cMapUrl: S.NM + 'pdfjs-dist/cmaps/', cMapPacked: true, standardFontDataUrl: S.NM + 'pdfjs-dist/standard_fonts/' }).promise; this._rdKey = key; }
        doc = this._rdDoc;
      }
      const page = await doc.getPage(n);
      const vp = page.getViewport({ scale: dpi / 72, rotation: (page.rotate + this.viewer.pagesRotation) % 360 });
      const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvas: cv, canvasContext: g, viewport: vp, annotationMode: mode }).promise;
      return cv;
    },
  };
}

function b64(str) { const bytes = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
function writeXmp(doc, r) {
  const { PDFName, PDFDict, PDFStream } = S.PDFLib;
  const esc = (s) => String(s || '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  let pdfa = '';
  const old = doc.catalog.lookupMaybe(PDFName.of('Metadata'), PDFStream);
  if (old) { try { const t = new TextDecoder().decode(S.PDFLib.decodePDFRawStream(old).decode()); const m = /<pdfaid:part>(\d)<\/pdfaid:part>[\s\S]*?<pdfaid:conformance>(\w)<\/pdfaid:conformance>/.exec(t) || /pdfaid:part="(\d)"[\s\S]*?pdfaid:conformance="(\w)"/.exec(t); if (m) pdfa = `<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>${m[1]}</pdfaid:part><pdfaid:conformance>${m[2]}</pdfaid:conformance></rdf:Description>`; } catch { /* ignore */ } }
  const iso = (d) => (d ? new Date(d).toISOString() : new Date().toISOString());
  const xmp = `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:format>application/pdf</dc:format>
<dc:title><rdf:Alt><rdf:li xml:lang="x-default">${esc(r.title)}</rdf:li></rdf:Alt></dc:title>
<dc:creator><rdf:Seq><rdf:li>${esc(r.author)}</rdf:li></rdf:Seq></dc:creator>
<dc:description><rdf:Alt><rdf:li xml:lang="x-default">${esc(r.subject)}</rdf:li></rdf:Alt></dc:description></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><pdf:Keywords>${esc(r.keywords)}</pdf:Keywords><pdf:Producer>${esc(r.producer)}</pdf:Producer></rdf:Description>
<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><xmp:CreatorTool>${esc(r.creator)}</xmp:CreatorTool><xmp:CreateDate>${iso(r.created)}</xmp:CreateDate><xmp:ModifyDate>${iso(r.modified)}</xmp:ModifyDate><xmp:MetadataDate>${iso()}</xmp:MetadataDate></rdf:Description>
${pdfa}
</rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>`;
  const stream = doc.context.stream(new TextEncoder().encode(xmp), { Type: 'Metadata', Subtype: 'XML' });
  doc.catalog.set(PDFName.of('Metadata'), doc.context.register(stream));
  void PDFDict;
}

// ---------------------------------------------------------------- custom split dialog
const dirOf = (p) => (p ? p.replace(/[^\\/]*$/, '') : '');
const cleanName = (s) => String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\.pdf$/i, '').trim().replace(/[. ]+$/, '').slice(0, 120);

// plan = { parts: [{ range, name, auto }], mode: 'folder'|'zip', newFolder, folder, keepOutline }
function splitCustomDialog(n, base, prev, bookmarks) {
  const autoName = (range) => `${base}_p${range.replace(/\s+/g, '').replace(/[,，]/g, '_')}`;
  const half = Math.ceil(n / 2);
  const plan = prev ? JSON.parse(JSON.stringify(prev)) : {
    parts: (n > 1 ? [`1-${half}`, half + 1 === n ? `${n}` : `${half + 1}-${n}`] : ['1']).map(range => ({ range, name: autoName(range), auto: true })),
    mode: 'folder', newFolder: true, folder: `${base}_拆分`, keepOutline: true,
  };
  return modal((box, close) => {
    box.classList.add('wide', 'split-dlg');
    const rowsEl = h('div', { class: 'split-rows' });
    const sumEl = h('div', { class: 'split-sum' });
    const render = () => {
      rowsEl.innerHTML = '';
      plan.parts.forEach((p, i) => {
        const cnt = h('span', { class: 'split-cnt' });
        const range = h('input', { class: 'split-range', value: p.range, placeholder: '如 1-4', spellcheck: 'false' });
        const name = h('input', { class: 'split-name', value: p.name, placeholder: '文件名', spellcheck: 'false' });
        const upd = () => {
          const idx = S.parseRanges(range.value, n);
          const bad = !range.value.trim() || !idx.length;
          range.classList.toggle('bad', bad);
          cnt.textContent = bad ? '页码无效' : `${idx.length} 页`;
          cnt.classList.toggle('bad', bad);
        };
        range.addEventListener('input', () => { p.range = range.value; if (p.auto) { p.name = autoName(p.range); name.value = p.name; } upd(); summary(); });
        name.addEventListener('input', () => { p.name = name.value; p.auto = !name.value.trim(); summary(); });
        for (const el of [range, name]) el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); if (i === plan.parts.length - 1) addRow(); else rowsEl.children[i + 1].querySelector(el === range ? '.split-range' : '.split-name').focus(); }
        });
        rowsEl.append(h('div', { class: 'split-row' },
          h('span', { class: 'split-no' }, String(i + 1)), range, name, cnt,
          Object.assign(h('button', { class: 'split-del', title: '删除这一段', onclick: () => { plan.parts.splice(i, 1); render(); } }, '×'), { disabled: plan.parts.length < 2 })));
        upd();
      });
      summary();
    };
    const summary = () => {
      const covered = new Set();
      let bad = 0;
      for (const p of plan.parts) { const idx = S.parseRanges(p.range, n); if (!idx.length) bad++; idx.forEach(i => covered.add(i)); }
      const miss = n - covered.size;
      sumEl.textContent = `共 ${n} 页 · ${plan.parts.length} 个文件` + (miss ? ` · ${miss} 页没有包含在任何文件里` : ' · 所有页都已包含') + (bad ? ` · ${bad} 段页码无效` : '');
      sumEl.classList.toggle('warn', !!bad);
    };
    const nextStart = () => { let m = 0; for (const p of plan.parts) { const idx = S.parseRanges(p.range, n); if (idx.length) m = Math.max(m, idx[idx.length - 1] + 1); } return m; };
    const addRow = () => {
      const a = nextStart() + 1, range = a > n ? '' : a === n ? `${n}` : `${a}-${n}`;
      plan.parts.push({ range, name: range ? autoName(range) : '', auto: true });
      render();
      const last = rowsEl.lastChild.querySelector('.split-range'); last.focus(); last.select();
    };
    const everyN = h('input', { type: 'number', min: 1, max: n, value: Math.max(1, Math.min(10, n)), class: 'split-every' });
    const byEvery = () => {
      const k = Math.max(1, Math.floor(Number(everyN.value) || 1));
      plan.parts = [];
      for (let a = 1; a <= n; a += k) { const b = Math.min(n, a + k - 1), range = a === b ? `${a}` : `${a}-${b}`; plan.parts.push({ range, name: autoName(range), auto: true }); }
      render();
    };
    const byBookmarks = () => {
      plan.parts = [];
      bookmarks.forEach((bm, k) => {
        const a = bm.page + 1, b = bookmarks[k + 1] ? bookmarks[k + 1].page : n;
        if (b < a) return;
        const range = a === b ? `${a}` : `${a}-${b}`;
        plan.parts.push({ range, name: cleanName(`${String(k + 1).padStart(2, '0')}_${bm.title}`) || autoName(range), auto: false });
      });
      render();
    };
    // output
    const modeFolder = h('input', { type: 'radio', name: 'split-mode' }), modeZip = h('input', { type: 'radio', name: 'split-mode' });
    modeFolder.checked = plan.mode !== 'zip'; modeZip.checked = plan.mode === 'zip';
    const newFolder = h('input', { type: 'checkbox' }); newFolder.checked = plan.newFolder;
    const folder = h('input', { class: 'split-folder', value: plan.folder, spellcheck: 'false' });
    const keep = h('input', { type: 'checkbox' }); keep.checked = plan.keepOutline;
    const folderLbl = h('span', {});
    const syncOut = () => {
      plan.mode = modeZip.checked ? 'zip' : 'folder';
      newFolder.parentNode.style.display = plan.mode === 'zip' ? 'none' : '';
      folderLbl.textContent = plan.mode === 'zip' ? 'ZIP 文件名' : '新文件夹名';
      folder.disabled = plan.mode === 'folder' && !newFolder.checked;
    };
    for (const el of [modeFolder, modeZip, newFolder]) el.addEventListener('change', syncOut);
    folder.addEventListener('input', () => { plan.folder = folder.value; });
    const submit = () => {
      const used = new Map(), parts = [];
      for (let i = 0; i < plan.parts.length; i++) {
        const p = plan.parts[i], idx = S.parseRanges(p.range, n);
        if (!idx.length) { const el = rowsEl.children[i].querySelector('.split-range'); el.focus(); el.select(); return toast(`第 ${i + 1} 段的页码无效`, 'warn'); }
        let name = cleanName(p.name) || autoName(p.range);
        const key = name.toLowerCase(); const c = used.get(key) || 0; used.set(key, c + 1);
        if (c) name += ` (${c + 1})`;
        parts.push({ idx, name });
      }
      plan.newFolder = newFolder.checked; plan.keepOutline = keep.checked;
      plan.folder = cleanName(folder.value) || `${base}_拆分`;
      close({ parts, mode: plan.mode, newFolder: plan.newFolder, folder: plan.folder, keepOutline: plan.keepOutline, plan: JSON.parse(JSON.stringify(plan)) });
    };
    box.append(
      h('div', { class: 'modal-title' }, '自定义拆分 PDF'),
      h('div', { class: 'modal-hint' }, '每一行生成一个 PDF。页码写 1-4、5-10 这样的范围，也可以写 1-3,7（不连续的页合进同一个文件）；页码可以重叠或留空。'),
      h('div', { class: 'split-head' }, h('span', {}, '#'), h('span', {}, '页码'), h('span', {}, '文件名（.pdf）'), h('span', {}, ''), h('span', {}, '')),
      rowsEl,
      h('div', { class: 'split-tools' },
        h('button', { class: 'btn small', onclick: addRow }, '＋ 添加一段'),
        h('span', { class: 'split-every-wrap' }, '每', everyN, '页一个文件', h('button', { class: 'btn small', onclick: byEvery }, '均分')),
        bookmarks.length ? h('button', { class: 'btn small', onclick: byBookmarks, title: '每个顶层书签一段，用书签标题命名' }, '按书签生成') : null),
      sumEl,
      h('div', { class: 'split-out' },
        h('div', { class: 'split-out-row' }, h('label', {}, modeFolder, ' 保存到文件夹'), h('label', {}, modeZip, ' 打包成一个 ZIP'), h('label', {}, newFolder, ' 在所选位置新建文件夹')),
        h('div', { class: 'split-out-row' }, folderLbl, folder),
        h('div', { class: 'split-out-row' }, h('label', {}, keep, ' 保留每段里的书签'))),
      h('div', { class: 'modal-actions' },
        h('button', { class: 'btn', onclick: () => close(undefined) }, '取消'),
        h('button', { class: 'btn primary', onclick: submit }, '拆分并保存')));
    render(); syncOut();
    setTimeout(() => { const f = rowsEl.querySelector('.split-range'); if (f) { f.focus(); f.select(); } }, 0);
  }).then(r => r || null);
}
