// Non-text viewers (image, media, docx, spreadsheet, binary) + markdown/html preview helpers
import { h, escapeHtml, loadUMD, formatSize, basename, joinPath, extname } from './util.js';

const NM = 'app://moyue/node_modules/';

// ---------------------------------------------------------------- markdown (GFM + KaTeX math + Mermaid + line anchors)
let markedInst = null, hljs = null, katex = null;
async function getMarked() {
  if (markedInst) return markedInst;
  const [{ Marked }, hl, kx] = await Promise.all([
    import(NM + 'marked/lib/marked.esm.js'), import(NM + '@highlightjs/cdn-assets/es/highlight.min.js'), import(NM + 'katex/dist/katex.mjs')]);
  hljs = hl.default; katex = kx.default;
  const extra = ['verilog', 'vhdl', 'tcl', 'matlab', 'latex', 'makefile', 'powershell', 'dos'];
  await Promise.all(extra.map(async (l) => { try { const m = await import(`${NM}@highlightjs/cdn-assets/es/languages/${l}.min.js`); hljs.registerLanguage(l, m.default); } catch { /* optional */ } }));
  hljs.registerAliases(['v', 'sv', 'systemverilog'], { languageName: 'verilog' });
  hljs.registerAliases(['vhd'], { languageName: 'vhdl' });
  hljs.registerAliases(['xdc', 'sdc'], { languageName: 'tcl' });
  hljs.registerAliases(['bat', 'cmd'], { languageName: 'dos' });
  const tex = (src, display) => { try { return katex.renderToString(src, { displayMode: display, throwOnError: false, output: 'html', strict: 'ignore' }); } catch (e) { return `<code class="math-error">${escapeHtml(src)}</code>`; } };
  markedInst = new Marked({ gfm: true, breaks: false });
  markedInst.use({
    extensions: [
      { name: 'mathBlock', level: 'block', start: (src) => { const i = src.indexOf('$$'); return i < 0 ? undefined : i; },
        tokenizer(src) { const m = /^\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/.exec(src); if (m) return { type: 'mathBlock', raw: m[0], text: m[1].trim() }; },
        renderer: (t) => `<div class="math-block">${tex(t.text, true)}</div>\n` },
      { name: 'mathInline', level: 'inline', start: (src) => { const i = src.indexOf('$'); return i < 0 ? undefined : i; },
        tokenizer(src) { const m = /^\$(?![\s$])((?:\\\$|[^$\n])+?)(?<!\s)\$(?![\d$])/.exec(src); if (m) return { type: 'mathInline', raw: m[0], text: m[1] }; },
        renderer: (t) => tex(t.text, false) },
    ],
    renderer: {
      heading(tok) {
        const id = uniqueSlug(plainHeading(tok.text), slugSeen);
        return `<h${tok.depth} id="${escapeHtml(id)}">${this.parser.parseInline(tok.tokens)}</h${tok.depth}>\n`;
      },
      code(tok) {
        const lang = (tok.lang || '').trim().split(/\s+/)[0].toLowerCase();
        if (lang === 'mermaid') return `<div class="mermaid-pending" data-src="${escapeHtml(tok.text)}"><pre>${escapeHtml(tok.text)}</pre></div>\n`;
        if (lang === 'math' || lang === 'latex-math') return `<div class="math-block">${tex(tok.text, true)}</div>\n`;
        let html;
        try {
          if (lang && hljs.getLanguage(lang)) html = hljs.highlight(tok.text, { language: lang, ignoreIllegals: true }).value;
          else if (!lang && tok.text.length < 8000) html = hljs.highlightAuto(tok.text, ['verilog', 'python', 'c', 'cpp', 'bash', 'json', 'tcl', 'vhdl', 'matlab', 'javascript']).value;
          else html = escapeHtml(tok.text);
        } catch { html = escapeHtml(tok.text); }
        return `<pre><code class="hljs${lang ? ' language-' + escapeHtml(lang) : ''}">${html}</code></pre>\n`;
      },
    },
  });
  return markedInst;
}
// GitHub-compatible heading anchors (shared by the preview and the Markdown TOC generator)
export const plainHeading = (s) => String(s).replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, '').replace(/[*_`~]/g, '').replace(/\s+#+\s*$/, '').trim();
export const slugify = (s) => plainHeading(s).toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/\s/g, '-');
export function uniqueSlug(text, seen) {
  const base = slugify(text) || 'section';
  let id = base, n = seen.get(base) || 0;
  if (n) id = base + '-' + n;
  seen.set(base, n + 1);
  return id;
}
let slugSeen = new Map();
const countNl = (s) => { let n = 0; for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) n++; return n; };
// Each top-level block is wrapped with its source line so editor ⇄ preview scrolling can follow by line
export async function renderMarkdown(text) {
  const m = await getMarked();
  let fm = '', line = 1;
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  if (fmMatch) { fm = `<pre class="front-matter" data-line="1">${escapeHtml(fmMatch[1])}</pre>`; text = text.slice(fmMatch[0].length); line += countNl(fmMatch[0]); }
  slugSeen = new Map();
  const tokens = m.lexer(text.replace(/\r\n?/g, '\n'));
  let html = '';
  for (const tok of tokens) {
    if (tok.type !== 'space' && tok.type !== 'def') {
      const arr = [tok]; arr.links = tokens.links;
      html += `<div class="md-blk" data-line="${line}">${m.parser(arr)}</div>`;
    }
    line += countNl(tok.raw);
  }
  return fm + sanitizeHtml(html);
}
// ---- mermaid diagrams (rendered in the main page, injected as SVG; cached by source + theme)
const mermaidCache = new Map();
let mermaidSeq = 0;
export async function renderMermaid(doc, theme) {
  const pend = [...doc.querySelectorAll('.mermaid-pending')];
  if (!pend.length) return;
  const mermaid = await loadUMD(NM + 'mermaid/dist/mermaid.min.js', 'mermaid');
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: theme === 'light' ? 'default' : 'dark', fontFamily: 'Microsoft YaHei, sans-serif' });
  for (const el of pend) {
    const src = el.getAttribute('data-src');
    const key = theme + '\u0000' + src;
    let svg = mermaidCache.get(key);
    if (!svg) {
      try { svg = (await mermaid.render('mmd' + (++mermaidSeq), src)).svg; }
      catch (e) { svg = `<pre class="math-error">Mermaid 语法错误：${escapeHtml(String(e.message || e).split('\n')[0])}</pre>`; document.querySelectorAll('[id^="dmmd"]').forEach(n => n.remove()); }
      if (mermaidCache.size > 50) mermaidCache.clear();
      mermaidCache.set(key, svg);
    }
    el.className = 'mermaid-done'; el.innerHTML = svg;
  }
}
// ---- line ⇄ position mapping for scroll sync
export function previewScrollToLine(doc, line) {
  const blocks = [...doc.querySelectorAll('[data-line]')];
  if (!blocks.length || !doc.scrollingElement) return;
  let prev = blocks[0], next = null;
  for (const b of blocks) { const l = +b.dataset.line; if (l <= line) prev = b; else { next = b; break; } }
  const top = (el) => el.getBoundingClientRect().top + doc.scrollingElement.scrollTop;
  const pl = +prev.dataset.line, pt = top(prev);
  let y = pt;
  if (next) { const nl = +next.dataset.line; y = pt + (top(next) - pt) * Math.min(1, (line - pl) / Math.max(1, nl - pl)); }
  doc.scrollingElement.scrollTop = Math.max(0, y - 8);
}
export function previewTopLine(doc) {
  const blocks = [...doc.querySelectorAll('[data-line]')];
  for (let i = 0; i < blocks.length; i++) {
    const r = blocks[i].getBoundingClientRect();
    if (r.bottom > 4) {
      const l = +blocks[i].dataset.line, nl = blocks[i + 1] ? +blocks[i + 1].dataset.line : l + 1;
      const frac = r.height > 0 ? Math.max(0, -r.top) / r.height : 0;
      return l + frac * (nl - l);
    }
  }
  return 1;
}
// ---- CSV / TSV table preview
export function parseDelimited(text, sep, limit = 5000) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"' && cell === '') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; if (rows.length >= limit) break; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
export function renderCsvTable(text, sep) {
  const rows = parseDelimited(text, sep);
  const cols = rows.reduce((m, r) => Math.max(m, r.length), 0);
  let html = '<table class="csv-table"><thead><tr><th class="rn">#</th>';
  const head = rows[0] || [];
  for (let c = 0; c < cols; c++) html += `<th class="c${c % 8}">${escapeHtml(head[c] ?? '')}</th>`;
  html += '</tr></thead><tbody>';
  rows.slice(1).forEach((r, i) => {
    html += `<tr><td class="rn">${i + 2}</td>`;
    for (let c = 0; c < cols; c++) { const v = r[c] ?? ''; html += `<td class="c${c % 8}${/^-?[\d.,]+(e-?\d+)?%?$/i.test(v.trim()) ? ' num' : ''}">${escapeHtml(v)}</td>`; }
    html += '</tr>';
  });
  html += '</tbody></table>';
  if (rows.length >= 5000) html += '<p class="front-matter">仅预览前 5000 行</p>';
  return html;
}

// Minimal sanitizer: preview runs in a sandboxed iframe without script permission, but strip active content anyway
export function sanitizeHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  tpl.content.querySelectorAll('script,iframe,object,embed,link[rel=import],meta[http-equiv],base').forEach(n => n.remove());
  tpl.content.querySelectorAll('*').forEach(el => {
    for (const a of [...el.attributes]) {
      if (/^on/i.test(a.name)) el.removeAttribute(a.name);
      else if (/^(href|src|xlink:href|action|formaction)$/i.test(a.name) && /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name);
    }
  });
  return tpl.innerHTML;
}

const PREVIEW_CSS = `
:root{color-scheme:var(--scheme)}
html,body{margin:0;padding:0}
body{font-family:-apple-system,'Segoe UI','Microsoft YaHei UI','Microsoft YaHei','PingFang SC',sans-serif;font-size:15px;line-height:1.7;color:var(--fg);background:var(--bg);padding:24px 36px 80px;word-wrap:break-word}
.markdown-body{max-width:900px;margin:0 auto}
h1,h2,h3,h4,h5,h6{margin:1.4em 0 .6em;font-weight:600;line-height:1.3}
h1{font-size:1.9em;border-bottom:1px solid var(--border);padding-bottom:.3em}
h2{font-size:1.5em;border-bottom:1px solid var(--border);padding-bottom:.25em}
h3{font-size:1.25em} p,ul,ol,table,pre,blockquote{margin:0 0 1em}
a{color:var(--link);text-decoration:none} a:hover{text-decoration:underline}
code{font-family:'Cascadia Mono',Consolas,'Microsoft YaHei',monospace;font-size:.9em;background:var(--code-bg);padding:.15em .4em;border-radius:4px}
pre{background:var(--pre-bg);border:1px solid var(--border);border-radius:8px;padding:14px 16px;overflow:auto;line-height:1.5}
pre code,pre code.hljs{background:transparent;padding:0;font-size:13px;overflow:visible}
li:has(> input[type=checkbox]){list-style:none;margin-left:-1.2em}
blockquote{border-left:4px solid var(--quote);margin-left:0;padding:.2em 1em;color:var(--muted);background:var(--quote-bg);border-radius:0 6px 6px 0}
table{border-collapse:collapse;display:block;overflow:auto;max-width:100%}
th,td{border:1px solid var(--border);padding:6px 13px} th{background:var(--pre-bg);font-weight:600}
tr:nth-child(2n) td{background:var(--stripe)}
img{max-width:100%;border-radius:4px} hr{border:0;border-top:1px solid var(--border);margin:1.6em 0}
li.task-item{list-style:none;margin-left:-1.3em} li.task-item input{margin-right:.4em}
.front-matter{font-size:12px;color:var(--muted)}
kbd{border:1px solid var(--border);border-bottom-width:2px;border-radius:4px;padding:0 .35em;font-size:.85em}
.html-body{padding:0}
.md-blk>:last-child{margin-bottom:1em}
.math-block{overflow-x:auto;margin:0 0 1em;text-align:center}
.math-error{color:#e5534b}
.mermaid-done{text-align:center;margin:0 0 1em} .mermaid-done svg{max-width:100%;height:auto}
.mermaid-pending pre{opacity:.5}
.csv-body{padding:0}
.csv-table{border-collapse:collapse;display:table;font-family:'Cascadia Mono',Consolas,'Microsoft YaHei',monospace;font-size:13px;white-space:nowrap}
.csv-table th,.csv-table td{border:1px solid var(--border);padding:3px 10px;max-width:420px;overflow:hidden;text-overflow:ellipsis}
.csv-table thead th{position:sticky;top:0;background:var(--pre-bg);z-index:1}
.csv-table .rn{color:var(--muted);text-align:right;position:sticky;left:0;background:var(--pre-bg)}
.csv-table td.num{text-align:right}
.csv-table .c0{color:#61afef}.csv-table .c1{color:#e5c07b}.csv-table .c2{color:#98c379}.csv-table .c3{color:#c678dd}
.csv-table .c4{color:#56b6c2}.csv-table .c5{color:#e06c75}.csv-table .c6{color:#d19a66}.csv-table .c7{color:#abb2bf}
`;
const THEME_VARS = {
  dark: '--scheme:dark;--fg:#d7dae0;--bg:#1e1f22;--border:#3a3d43;--link:#61afef;--code-bg:#2e3036;--pre-bg:#25272b;--quote:#4c9be8;--quote-bg:#23262b;--muted:#9aa0a6;--stripe:#222429',
  light: '--scheme:light;--fg:#1f2328;--bg:#ffffff;--border:#d0d7de;--link:#0969da;--code-bg:#eff1f3;--pre-bg:#f6f8fa;--quote:#4c9be8;--quote-bg:#f6f8fa;--muted:#656d76;--stripe:#f8f9fb',
};
THEME_VARS.hc = THEME_VARS.dark.replace('#1e1f22', '#000000');

export async function ensurePreviewFrame(frame, theme) {
  if (frame.dataset.ready === theme && frame.contentDocument && frame.contentDocument.getElementById('pv-style')) return;
  await new Promise((resolve) => {
    frame.onload = () => resolve();
    const hl = theme === 'light' ? 'github' : 'github-dark';
    frame.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank">
      <link rel="stylesheet" href="app://moyue/node_modules/@highlightjs/cdn-assets/styles/${hl}.min.css">
      <link rel="stylesheet" href="app://moyue/node_modules/katex/dist/katex.min.css">
      <style id="pv-style">:root{${THEME_VARS[theme] || THEME_VARS.dark}}${PREVIEW_CSS}</style></head><body></body></html>`;
  });
  frame.dataset.ready = theme;
  const doc = frame.contentDocument;
  doc.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault();
    const href = a.getAttribute('href') || '';
    if (href.startsWith('#')) { const t = doc.getElementById(decodeURIComponent(href.slice(1))) || doc.querySelector(`[name="${href.slice(1)}"]`); if (t) t.scrollIntoView(); return; }
    if (/^(https?|mailto):/i.test(href)) { window.api.openExternal(href); return; }
    if (frame.dataset.base && href) window.dispatchEvent(new CustomEvent('moyue-open', { detail: joinPath(frame.dataset.base, decodeURI(href.split('#')[0])) }));
  });
}
export function resetPreviewFrame(frame) { frame.dataset.ready = ''; }
const imgUrlCache = new Map();
export function resolveLocalImages(doc, baseDir, api) {
  doc.defaultView.frameElement.dataset.base = baseDir;
  doc.querySelectorAll('img').forEach(img => {
    const src = img.getAttribute('src') || '';
    if (!src || /^(https?:|data:|mfile:|blob:|app:)/i.test(src)) return;
    const abs = /^([A-Za-z]:[\\/]|\/)/.test(src) ? src : joinPath(baseDir, decodeURI(src));
    const hit = imgUrlCache.get(abs);
    if (hit) { img.src = hit; return; }
    img.removeAttribute('src');
    api.mediaUrl(abs).then(u => { imgUrlCache.set(abs, u); img.src = u; });
  });
}
// CSS for exported HTML/PDF (light theme; KaTeX fonts inlined as data: URLs so the export is self-contained)
let exportCssCache = null;
export async function exportCss() {
  if (exportCssCache) return exportCssCache;
  const get = async (u) => { try { return await (await fetch(u)).text(); } catch { return ''; } };
  const hl = await get(NM + '@highlightjs/cdn-assets/styles/github.min.css');
  let kx = await get(NM + 'katex/dist/katex.min.css');
  const fonts = [...new Set([...kx.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g)].map(m => m[1]))];
  for (const f of fonts) {
    try {
      const buf = new Uint8Array(await (await fetch(NM + 'katex/dist/' + f)).arrayBuffer());
      let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      kx = kx.split(`url(${f})`).join(`url(data:font/woff2;base64,${btoa(bin)})`);
    } catch { /* ignore */ }
  }
  kx = kx.replace(/,url\(fonts\/[^)]+\.(woff|ttf)\) format\("(woff|truetype)"\)/g, '');
  exportCssCache = `:root{${THEME_VARS.light}}${PREVIEW_CSS}\nbody{padding:0}\n@page{margin:16mm}\npre{white-space:pre-wrap}\n.md-blk{break-inside:auto}\n${hl}\n${kx}`;
  return exportCssCache;
}
// Inline local images (relative / absolute paths) as data: URLs so exported HTML/PDF keep them
export async function inlineLocalImages(html, baseDir, api) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  for (const img of tpl.content.querySelectorAll('img')) {
    const src = img.getAttribute('src') || '';
    if (!src || /^(https?:|data:|blob:)/i.test(src) || !baseDir) continue;
    const abs = /^([A-Za-z]:[\\/]|\/)/.test(src) ? decodeURI(src) : joinPath(baseDir, decodeURI(src.split('?')[0]));
    try {
      const { data } = await api.readBinary(abs);
      const ext = (abs.split('.').pop() || 'png').toLowerCase();
      const mime = { jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp', bmp: 'image/bmp' }[ext] || 'image/png';
      let bin = ''; for (let i = 0; i < data.length; i += 0x8000) bin += String.fromCharCode(...data.subarray(i, i + 0x8000));
      img.setAttribute('src', `data:${mime};base64,${btoa(bin)}`);
    } catch { /* missing image: leave as is */ }
  }
  return tpl.innerHTML;
}

// ---------------------------------------------------------------- base view
class BaseView {
  constructor(tab, ctx) { this.tab = tab; this.ctx = ctx; this.el = h('div', { class: 'view' }); }
  async load() {}
  dispose() {}
  status() { return []; }
  toolbar(...items) { return h('div', { class: 'view-toolbar' }, ...items); }
}

// ---------------------------------------------------------------- image
export class ImageView extends BaseView {
  constructor(tab, ctx) { super(tab, ctx); this.scale = 0; this.el.classList.add('image-view'); }
  async load() {
    const url = await this.ctx.api.mediaUrl(this.tab.path);
    this.img = h('img', { src: url, draggable: 'false' });
    this.stage = h('div', { class: 'img-stage checker' }, this.img);
    this.info = h('span', { class: 'muted' });
    this.el.append(this.toolbar(
      h('button', { class: 'tbtn', title: '适合窗口', onclick: () => this.setScale(0) }, '适合'),
      h('button', { class: 'tbtn', title: '实际大小', onclick: () => this.setScale(1) }, '1:1'),
      h('button', { class: 'tbtn', onclick: () => this.zoom(-1) }, '−'),
      h('button', { class: 'tbtn', onclick: () => this.zoom(1) }, '+'),
      h('button', { class: 'tbtn', title: '旋转', onclick: () => { this.rot = ((this.rot || 0) + 90) % 360; this.apply(); } }, '⟳'),
      h('span', { class: 'spacer' }), this.info,
      extname(this.tab.path) === 'svg' ? h('button', { class: 'tbtn', onclick: () => this.ctx.openPath(this.tab.path, { asText: true }) }, '编辑 SVG 源码') : null,
    ), this.stage);
    await new Promise((res, rej) => { this.img.onload = res; this.img.onerror = () => rej(new Error('图片无法解码')); });
    const st = await this.ctx.api.stat(this.tab.path);
    this.info.textContent = `${this.img.naturalWidth} × ${this.img.naturalHeight} 像素 · ${formatSize(st.size)}`;
    this.stage.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1 : -1); } }, { passive: false });
    this.apply();
  }
  setScale(s) { this.scale = s; this.apply(); }
  zoom(d) {
    if (d === 0) return this.setScale(0);
    const cur = this.scale || this.fitScale();
    this.scale = Math.max(0.05, Math.min(16, cur * (d > 0 ? 1.2 : 1 / 1.2))); this.apply();
  }
  fitScale() {
    const r = this.stage.getBoundingClientRect();
    const sw = this.rot % 180 ? this.img.naturalHeight : this.img.naturalWidth, sh = this.rot % 180 ? this.img.naturalWidth : this.img.naturalHeight;
    return Math.min(1, (r.width - 40) / sw, (r.height - 40) / sh) || 1;
  }
  apply() {
    if (!this.img || !this.img.naturalWidth) return;
    const s = this.scale || this.fitScale();
    this.img.style.width = this.img.naturalWidth * s + 'px';
    this.img.style.transform = `rotate(${this.rot || 0}deg)`;
    this.img.classList.toggle('pixelated', s > 2);
    this.ctx.updateStatus();
  }
  onShow() { if (this.img && !this.scale) this.apply(); }
  status() { return [{ text: `${Math.round((this.scale || (this.img && this.img.naturalWidth ? this.fitScale() : 1)) * 100)}%` }, { text: '图片' }]; }
}

// ---------------------------------------------------------------- audio / video
export class MediaView extends BaseView {
  async load() {
    const url = await this.ctx.api.mediaUrl(this.tab.path);
    const audio = /^(mp3|wav|flac|ogg|m4a|aac|opus)$/.test(extname(this.tab.path));
    this.media = h(audio ? 'audio' : 'video', { src: url, controls: true, class: 'media-el' });
    this.el.classList.add('media-view');
    this.el.append(h('div', { class: 'media-stage' }, audio ? h('div', { class: 'audio-title' }, '♪ ' + basename(this.tab.path)) : null, this.media));
  }
  dispose() { if (this.media) { this.media.pause(); this.media.removeAttribute('src'); this.media.load(); } }
  status() { return [{ text: '媒体' }]; }
}

// ---------------------------------------------------------------- docx (read-only)
export class DocxView extends BaseView {
  async load() {
    const mammoth = await loadUMD(NM + 'mammoth/mammoth.browser.min.js', 'mammoth');
    const { data } = await this.ctx.api.readBinary(this.tab.path);
    const ab = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    const res = await mammoth.convertToHtml({ arrayBuffer: ab }, { includeDefaultStyleMap: true });
    this.ab = ab;
    this.el.classList.add('doc-view');
    const page = h('div', { class: 'doc-page', html: sanitizeHtml(res.value) });
    this.el.append(this.toolbar(
      h('span', { class: 'badge' }, 'Word 文档 · 只读预览'),
      h('span', { class: 'spacer' }),
      h('button', { class: 'tbtn', onclick: () => this.extract('text') }, '提取为文本编辑'),
      h('button', { class: 'tbtn', onclick: () => this.extract('md') }, '转换为 Markdown'),
      h('button', { class: 'tbtn', onclick: () => this.ctx.api.openPath(this.tab.path) }, '用 Word 打开'),
    ), h('div', { class: 'doc-scroll' }, page));
    page.querySelectorAll('a[href]').forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); this.ctx.api.openExternal(a.href); }));
  }
  async extract(kind) {
    const mammoth = window.mammoth;
    if (kind === 'text') {
      const r = await mammoth.extractRawText({ arrayBuffer: this.ab });
      this.ctx.openUntitled(r.value, 'plaintext', basename(this.tab.path).replace(/\.\w+$/, '') + '.txt');
    } else {
      const r = await mammoth.convertToMarkdown({ arrayBuffer: this.ab });
      this.ctx.openUntitled(r.value.replace(/\\([.\-()!#])/g, '$1'), 'markdown', basename(this.tab.path).replace(/\.\w+$/, '') + '.md');
    }
  }
  status() { return [{ text: 'DOCX（只读）' }]; }
}

// ---------------------------------------------------------------- spreadsheet (editable values)
export class SheetView extends BaseView {
  async load() {
    const XLSX = await import(NM + 'xlsx/xlsx.mjs');
    const { data } = await this.ctx.api.readBinary(this.tab.path);
    this.wb = XLSX.read(data, { type: 'array', cellDates: true, cellFormula: true, cellNF: true });
    this.XLSX = XLSX;
    this.el.classList.add('sheet-view');
    this.tableHost = h('div', { class: 'sheet-scroll' });
    this.tabs = h('div', { class: 'sheet-tabs' });
    this.cellInfo = h('span', { class: 'muted sheet-cellinfo' });
    this.el.append(this.toolbar(
      h('span', { class: 'badge' }, '电子表格 · 双击单元格编辑'), this.cellInfo, h('span', { class: 'spacer' }),
      h('button', { class: 'tbtn', onclick: () => this.addRow() }, '＋ 行'),
      h('button', { class: 'tbtn', onclick: () => this.addCol() }, '＋ 列'),
      h('button', { class: 'tbtn', onclick: () => this.toCsv() }, '当前表转 CSV 编辑'),
      h('button', { class: 'tbtn', onclick: () => this.ctx.api.openPath(this.tab.path) }, '用 Excel 打开'),
    ), this.tableHost, this.tabs);
    this.wb.SheetNames.forEach((n, i) => this.tabs.append(h('div', { class: 'sheet-tab', onclick: () => this.show(i) }, n)));
    this.tableHost.addEventListener('dblclick', (e) => { const td = e.target.closest('td[data-r]'); if (td) this.editCell(td); });
    this.tableHost.addEventListener('click', (e) => { const td = e.target.closest('td[data-r]'); if (td) this.selectCell(td); });
    this.show(0);
  }
  get ws() { return this.wb.Sheets[this.wb.SheetNames[this.cur]]; }
  show(i) {
    this.cur = i;
    [...this.tabs.children].forEach((c, j) => c.classList.toggle('active', j === i));
    const X = this.XLSX, ws = this.ws;
    const range = X.utils.decode_range(ws['!ref'] || 'A1:A1');
    const LIMIT = 5000;
    const maxR = Math.min(range.e.r, range.s.r + LIMIT - 1);
    let html = '<table class="sheet"><thead><tr><th></th>';
    for (let c = 0; c <= range.e.c; c++) html += `<th>${X.utils.encode_col(c)}</th>`;
    html += '</tr></thead><tbody>';
    for (let r = 0; r <= maxR; r++) {
      html += `<tr><th>${r + 1}</th>`;
      for (let c = 0; c <= range.e.c; c++) {
        const cell = ws[X.utils.encode_cell({ r, c })];
        const v = cell ? (cell.w ?? (cell.v instanceof Date ? cell.v.toLocaleString() : String(cell.v ?? ''))) : '';
        html += `<td data-r="${r}" data-c="${c}"${cell && cell.f ? ' class="formula"' : ''}${cell && typeof cell.v === 'number' ? ' style="text-align:right"' : ''}>${escapeHtml(v)}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    if (range.e.r > maxR) html += `<div class="muted" style="padding:8px">仅显示前 ${LIMIT} 行（共 ${range.e.r + 1} 行）</div>`;
    this.tableHost.innerHTML = html;
    this.rowCount = range.e.r + 1;
    this.ctx.updateStatus();
  }
  selectCell(td) {
    this.tableHost.querySelectorAll('td.sel').forEach(x => x.classList.remove('sel'));
    td.classList.add('sel');
    const addr = this.XLSX.utils.encode_cell({ r: +td.dataset.r, c: +td.dataset.c });
    const cell = this.ws[addr];
    this.cellInfo.textContent = `${addr}${cell && cell.f ? '  =' + cell.f : ''}`;
  }
  editCell(td) {
    if (td.isContentEditable) return;
    const X = this.XLSX, r = +td.dataset.r, c = +td.dataset.c, addr = X.utils.encode_cell({ r, c });
    const cell = this.ws[addr];
    td.textContent = cell ? (cell.f ? '=' + cell.f : (cell.v instanceof Date ? cell.w : String(cell.v ?? ''))) : '';
    td.contentEditable = 'true'; td.focus();
    document.getSelection().selectAllChildren(td);
    const done = (commit) => {
      td.contentEditable = 'false';
      td.removeEventListener('keydown', key); td.removeEventListener('blur', blur);
      if (commit) {
        const raw = td.textContent;
        if (raw.startsWith('=')) this.ws[addr] = { t: 'n', f: raw.slice(1) };
        else if (raw === '') delete this.ws[addr];
        else if (/^-?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(raw.trim())) this.ws[addr] = { t: 'n', v: Number(raw) };
        else this.ws[addr] = { t: 's', v: raw };
        const rg = X.utils.decode_range(this.ws['!ref'] || 'A1:A1');
        rg.e.r = Math.max(rg.e.r, r); rg.e.c = Math.max(rg.e.c, c);
        this.ws['!ref'] = X.utils.encode_range(rg);
        this.ctx.setDirty(this.tab, true);
        const v = this.ws[addr]; td.textContent = v ? (v.f ? '=' + v.f : String(v.v)) : '';
        td.classList.toggle('formula', !!(v && v.f));
      } else this.show(this.cur);
    };
    const key = (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); done(true); const nx = this.tableHost.querySelector(`td[data-r="${r + 1}"][data-c="${c}"]`); if (nx) this.selectCell(nx); } else if (e.key === 'Escape') { e.preventDefault(); done(false); } else if (e.key === 'Tab') { e.preventDefault(); done(true); const nx = this.tableHost.querySelector(`td[data-r="${r}"][data-c="${c + 1}"]`); if (nx) this.editCell(nx); } };
    const blur = () => done(true);
    td.addEventListener('keydown', key); td.addEventListener('blur', blur);
  }
  addRow() { const X = this.XLSX, rg = X.utils.decode_range(this.ws['!ref'] || 'A1:A1'); rg.e.r++; this.ws['!ref'] = X.utils.encode_range(rg); this.ctx.setDirty(this.tab, true); this.show(this.cur); }
  addCol() { const X = this.XLSX, rg = X.utils.decode_range(this.ws['!ref'] || 'A1:A1'); rg.e.c++; this.ws['!ref'] = X.utils.encode_range(rg); this.ctx.setDirty(this.tab, true); this.show(this.cur); }
  saveFilters() { return [{ name: 'Excel 工作簿', extensions: ['xlsx'] }, { name: 'Excel 97-2003', extensions: ['xls'] }, { name: 'OpenDocument', extensions: ['ods'] }, { name: 'CSV', extensions: ['csv'] }]; }
  async save(p) {
    if (!this.warned) {
      this.warned = true;
      const r = await this.ctx.confirm('保存电子表格', '会保留数值、文本和公式，但单元格样式、图表、图片、条件格式、宏等不会保留。建议另存为新文件。', ['继续保存', '取消']);
      if (r !== 0) { this.warned = false; return false; }
    }
    const ext = (p.split('.').pop() || 'xlsx').toLowerCase();
    const bookType = { xls: 'biff8', ods: 'ods', csv: 'csv', xlsm: 'xlsm', xlsb: 'xlsb' }[ext] || 'xlsx';
    const out = this.XLSX.write(this.wb, { type: 'array', bookType, compression: true });
    const r = await this.ctx.api.writeBinary(p, new Uint8Array(out));
    this.tab.mtime = r.mtime;
    return true;
  }
  async reload() { const { data } = await this.ctx.api.readBinary(this.tab.path); this.wb = this.XLSX.read(data, { type: 'array', cellDates: true, cellFormula: true, cellNF: true }); this.show(Math.min(this.cur, this.wb.SheetNames.length - 1)); }
  toCsv() {
    const name = this.wb.SheetNames[this.cur];
    const csv = this.XLSX.utils.sheet_to_csv(this.ws);
    this.ctx.openUntitled(csv, 'csv', `${basename(this.tab.path).replace(/\.\w+$/, '')}-${name}.csv`);
  }
  status() { return [{ text: `${this.rowCount || 0} 行` }, { text: '表格' }]; }
}

// ---------------------------------------------------------------- hex editor (virtual scrolling, overwrite editing)
export class HexView extends BaseView {
  async load() {
    const { data, size } = await this.ctx.api.readBinary(this.tab.path);
    this.data = new Uint8Array(data); this.size = size;
    this.modified = new Set(); this.cursor = 0; this.nibble = 0; this.rowH = 20; this.focusAscii = false;
    this.el.classList.add('hex-view');
    this.info = h('span', { class: 'muted' });
    this.findInput = h('input', { class: 'hex-find', placeholder: '查找：文本 或 十六进制（如 DE AD BE EF）', onkeydown: (e) => { if (e.key === 'Enter') this.find(e.shiftKey); } });
    this.el.append(this.toolbar(
      h('span', { class: 'badge' }, `十六进制 · ${formatSize(size)}`), this.info, h('span', { class: 'spacer' }),
      this.findInput,
      h('button', { class: 'tbtn', onclick: () => this.gotoPage() }, '转到偏移…'),
      h('button', { class: 'tbtn', onclick: () => this.ctx.openPath(this.tab.path, { asText: true }) }, '以文本打开'),
      h('button', { class: 'tbtn', onclick: () => this.ctx.api.openPath(this.tab.path) }, '系统程序打开'),
    ));
    this.scroller = h('div', { class: 'hex-scroll', tabindex: '0' });
    this.spacer = h('div', { class: 'hex-spacer' });
    this.rows = h('div', { class: 'hex-rows' });
    this.scroller.append(this.spacer, this.rows);
    this.el.append(h('div', { class: 'hex-head' }, 'Offset    00 01 02 03 04 05 06 07  08 09 0A 0B 0C 0D 0E 0F   ASCII'), this.scroller);
    this.lines = Math.ceil(Math.max(1, this.size) / 16);
    this.spacer.style.height = Math.min(this.lines * this.rowH, 3e7) + 'px';
    this.scale = this.lines * this.rowH > 3e7 ? (this.lines * this.rowH) / 3e7 : 1;
    this.scroller.addEventListener('scroll', () => this.render());
    this.scroller.addEventListener('keydown', (e) => this.onKey(e));
    this.rows.addEventListener('mousedown', (e) => {
      const b = e.target.closest('[data-o]'); if (!b) return;
      this.cursor = +b.dataset.o; this.nibble = 0; this.focusAscii = b.classList.contains('a'); this.render(); this.scroller.focus();
    });
    new ResizeObserver(() => this.render()).observe(this.scroller);
    this.render();
  }
  render() {
    const top = this.scroller.scrollTop * this.scale;
    const first = Math.floor(top / this.rowH);
    const count = Math.ceil(this.scroller.clientHeight / this.rowH) + 2;
    this.rows.style.transform = `translateY(${this.scroller.scrollTop}px)`;
    let html = '';
    for (let r = first; r < Math.min(this.lines, first + count); r++) {
      const off = r * 16;
      let hex = '', asc = '';
      for (let i = 0; i < 16; i++) {
        const o = off + i;
        if (o >= this.size) { hex += '   '; continue; }
        const b = this.data[o];
        const cls = (o === this.cursor ? ' cur' : '') + (this.modified.has(o) ? ' mod' : '') + (this.hl && o >= this.hl[0] && o < this.hl[1] ? ' hl' : '');
        hex += `<span class="b${cls}" data-o="${o}">${b.toString(16).padStart(2, '0').toUpperCase()}</span>${i === 7 ? '  ' : ' '}`;
        asc += `<span class="b a${cls}" data-o="${o}">${b >= 32 && b < 127 ? escapeHtml(String.fromCharCode(b)) : '·'}</span>`;
      }
      html += `<div class="hex-row"><span class="off">${off.toString(16).padStart(8, '0').toUpperCase()}</span>  ${hex} ${asc}</div>`;
    }
    this.rows.innerHTML = html;
    const v = this.data[this.cursor];
    this.info.textContent = `偏移 0x${this.cursor.toString(16).toUpperCase()} (${this.cursor}) · 值 0x${(v ?? 0).toString(16).padStart(2, '0').toUpperCase()} = ${v ?? '-'} · ${this.modified.size ? `已修改 ${this.modified.size} 字节` : '未修改'}`;
  }
  ensureVisible() {
    const row = Math.floor(this.cursor / 16);
    const y = row * this.rowH / this.scale;
    const st = this.scroller.scrollTop, hgt = this.scroller.clientHeight;
    if (y < st) this.scroller.scrollTop = y;
    else if (y + this.rowH > st + hgt) this.scroller.scrollTop = y - hgt + this.rowH * 2;
  }
  onKey(e) {
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16, PageUp: -16 * 20, PageDown: 16 * 20 }[e.key];
    if (move) { e.preventDefault(); this.cursor = Math.max(0, Math.min(this.size - 1, this.cursor + move)); this.nibble = 0; }
    else if (e.key === 'Home' && e.ctrlKey) { this.cursor = 0; }
    else if (e.key === 'End' && e.ctrlKey) { this.cursor = this.size - 1; }
    else if (e.key === 'Tab') { e.preventDefault(); this.focusAscii = !this.focusAscii; this.nibble = 0; }
    else if (!e.ctrlKey && !e.altKey && e.key.length === 1 && this.size) {
      if (this.focusAscii) { this.setByte(this.cursor, e.key.charCodeAt(0) & 0xff); this.cursor = Math.min(this.size - 1, this.cursor + 1); }
      else if (/^[0-9a-f]$/i.test(e.key)) {
        const n = parseInt(e.key, 16), old = this.data[this.cursor];
        this.setByte(this.cursor, this.nibble === 0 ? (n << 4) | (old & 0x0f) : (old & 0xf0) | n);
        if (this.nibble === 0) this.nibble = 1; else { this.nibble = 0; this.cursor = Math.min(this.size - 1, this.cursor + 1); }
      } else return;
      e.preventDefault();
    } else return;
    this.ensureVisible(); this.render();
  }
  setByte(o, v) {
    if (!this.undo) this.undo = [];
    this.undo.push([o, this.data[o]]);
    this.data[o] = v; this.modified.add(o); this.ctx.setDirty(this.tab, true);
  }
  undoEdit() { const u = this.undo && this.undo.pop(); if (u) { this.data[u[0]] = u[1]; this.cursor = u[0]; this.render(); } }
  async gotoPage() {
    const v = await this.ctx.prompt('转到偏移', '0x' + this.cursor.toString(16), { hint: '十六进制以 0x 开头，或十进制；也可输入百分比如 50%' });
    if (!v) return;
    let o = /%$/.test(v) ? Math.floor(this.size * parseFloat(v) / 100) : (/^0x/i.test(v.trim()) ? parseInt(v, 16) : parseInt(v, 10));
    if (Number.isFinite(o)) { this.cursor = Math.max(0, Math.min(this.size - 1, o)); this.ensureVisible(); this.render(); }
  }
  gotoLine() { return this.gotoPage(); }
  find(back) {
    const q = this.findInput.value.trim(); if (!q) return;
    let pat;
    if (/^([0-9a-f]{2}\s*)+$/i.test(q) && q.replace(/\s/g, '').length % 2 === 0) pat = q.replace(/\s/g, '').match(/../g).map(x => parseInt(x, 16));
    else pat = [...new TextEncoder().encode(q)];
    const start = back ? this.cursor - 1 : this.cursor + 1;
    const match = (i) => { for (let j = 0; j < pat.length; j++) if (this.data[i + j] !== pat[j]) return false; return true; };
    let hit = -1;
    if (back) { for (let i = start; i >= 0; i--) if (match(i)) { hit = i; break; } }
    else { for (let i = Math.max(0, start); i <= this.size - pat.length; i++) if (match(i)) { hit = i; break; } }
    if (hit < 0) { this.ctx.toast('未找到'); return; }
    this.cursor = hit; this.hl = [hit, hit + pat.length]; this.ensureVisible(); this.render();
  }
  async save(p) { const r = await this.ctx.api.writeBinary(p, this.data); this.tab.mtime = r.mtime; this.modified.clear(); this.render(); return true; }
  async reload() { const { data } = await this.ctx.api.readBinary(this.tab.path); this.data = new Uint8Array(data); this.modified.clear(); this.render(); }
  saveFilters() { return [{ name: '所有文件', extensions: ['*'] }]; }
  onShow() { setTimeout(() => this.scroller && this.scroller.focus(), 0); }
  status() { return [{ text: `0x${(this.cursor || 0).toString(16).toUpperCase()}` }, { text: '十六进制' }]; }
}
export { HexView as BinaryView };

// ---------------------------------------------------------------- very large text files: read-only, chunked
export class LargeFileView extends BaseView {
  async load() {
    const monaco = this.ctx.monaco;
    const st = await this.ctx.api.stat(this.tab.path);
    this.size = st.size; this.chunk = 2 * 1024 * 1024; this.offset = 0; this.enc = 'utf-8';
    this.el.classList.add('large-view');
    this.pos = h('input', { type: 'range', min: 0, max: 1000, value: 0, class: 'large-pos', oninput: (e) => this.seekDebounced(Number(e.target.value) / 1000) });
    this.posLabel = h('span', { class: 'muted' });
    this.findInput = h('input', { class: 'hex-find', placeholder: '在整个文件中搜索（正则可用）', onkeydown: (e) => { if (e.key === 'Enter') this.search(); } });
    this.results = h('div', { class: 'large-results', style: { display: 'none' } });
    this.encSel = h('select', { class: 'pdf-scale', onchange: (e) => { this.enc = e.target.value; this.read(this.offset); } },
      h('option', { value: 'utf-8' }, 'UTF-8'), h('option', { value: 'gb18030' }, 'GB18030'), h('option', { value: 'utf-16le' }, 'UTF-16 LE'));
    this.el.append(this.toolbar(
      h('span', { class: 'badge' }, `大文件只读模式 · ${formatSize(this.size)}`),
      h('button', { class: 'tbtn', onclick: () => this.read(0) }, '⇤ 开头'),
      h('button', { class: 'tbtn', onclick: () => this.read(Math.max(0, this.offset - this.chunk)) }, '‹ 上一段'),
      this.pos,
      h('button', { class: 'tbtn', onclick: () => this.read(this.end) }, '下一段 ›'),
      h('button', { class: 'tbtn', onclick: () => this.read(Math.max(0, this.size - this.chunk)) }, '末尾 ⇥'),
      this.posLabel, this.encSel, h('span', { class: 'spacer' }), this.findInput,
      h('button', { class: 'tbtn', onclick: () => this.ctx.api.openPath(this.tab.path) }, '系统程序打开'),
    ));
    this.host = h('div', { class: 'large-editor' });
    this.el.append(h('div', { class: 'large-body' }, this.host, this.results));
    this.model = monaco.editor.createModel('', this.ctx.languageFor(this.tab.path));
    this.editor = monaco.editor.create(this.host, { model: this.model, readOnly: true, automaticLayout: true, theme: this.ctx.theme(), fontSize: this.ctx.settings.fontSize, fontFamily: this.ctx.settings.fontFamily, minimap: { enabled: false }, lineNumbers: (n) => '', scrollBeyondLastLine: false, wordWrap: 'off', renderWhitespace: 'none', largeFileOptimizations: true });
    let t; this.seekDebounced = (f) => { clearTimeout(t); t = setTimeout(() => this.read(Math.floor(this.size * f)), 120); };
    await this.read(0);
  }
  async read(off, revealText) {
    const r = await this.ctx.api.largeRead(this.tab.path, off, this.chunk, this.enc);
    this.offset = r.start; this.end = r.end;
    this.model.setValue(r.text);
    this.pos.value = Math.round(1000 * this.offset / Math.max(1, this.size));
    this.posLabel.textContent = `${(100 * this.offset / Math.max(1, this.size)).toFixed(1)}% – ${(100 * this.end / Math.max(1, this.size)).toFixed(1)}%`;
    if (revealText) {
      const m = this.model.findMatches(revealText, false, false, false, null, false)[0];
      if (m) { this.editor.revealRangeInCenter(m.range); this.editor.setSelection(m.range); }
    } else this.editor.setScrollTop(0);
  }
  async search() {
    const q = this.findInput.value; if (!q) return;
    this.results.style.display = ''; this.results.innerHTML = '<div class="muted pad">搜索中…</div>';
    const isRe = /[\\^$.*+?()[\]{}|]/.test(q);
    let r; try { r = await this.ctx.api.largeSearch(this.tab.path, { query: q, regex: isRe, caseSensitive: false }); } catch (e) { this.results.innerHTML = `<div class="pad">${escapeHtml(e.message)}</div>`; return; }
    this.results.innerHTML = '';
    this.results.append(h('div', { class: 'large-results-head' }, `${r.hits.length}${r.hits.length >= 2000 ? '+' : ''} 处匹配`, h('button', { class: 'tbtn small', onclick: () => { this.results.style.display = 'none'; } }, '×')));
    for (const hit of r.hits) this.results.append(h('div', { class: 'large-hit', onclick: () => this.read(Math.max(0, hit.offset - 4096), hit.text.slice(0, 200)) }, h('span', { class: 'muted' }, `#${hit.line}  `), hit.text.slice(0, 200)));
  }
  find() { this.findInput.focus(); this.findInput.select(); }
  dispose() { this.editor && this.editor.dispose(); this.model && this.model.dispose(); }
  onTheme() { /* global monaco theme applies */ }
  status() { return [{ text: `${(100 * (this.offset || 0) / Math.max(1, this.size || 1)).toFixed(1)}%` }, { text: '大文件（只读）' }]; }
}

// ---------------------------------------------------------------- diff (Monaco diff editor)
export class DiffView extends BaseView {
  constructor(tab, ctx, spec) { super(tab, ctx); this.spec = spec; }
  async load() {
    const monaco = this.ctx.monaco, s = this.spec;
    this.el.classList.add('diff-view');
    this.sideBtn = h('button', { class: 'tbtn on', onclick: () => this.toggleInline() }, '并排');
    this.wsBtn = h('button', { class: 'tbtn', onclick: () => this.toggleWs() }, '忽略空白');
    this.count = h('span', { class: 'muted' });
    this.el.append(this.toolbar(
      h('span', { class: 'badge' }, '比较'), h('span', { class: 'diff-names' }, `${s.leftTitle}  ↔  ${s.rightTitle}`), this.count, h('span', { class: 'spacer' }),
      h('button', { class: 'tbtn', title: '上一处差异 (Shift+F7)', onclick: () => this.nav(-1) }, '↑ 上一处'),
      h('button', { class: 'tbtn', title: '下一处差异 (F7)', onclick: () => this.nav(1) }, '↓ 下一处'),
      this.sideBtn, this.wsBtn,
    ));
    this.host = h('div', { class: 'diff-host' });
    this.el.append(this.host);
    this.ownModels = [];
    const mk = (text, lang) => { const m = monaco.editor.createModel(text, lang); this.ownModels.push(m); return m; };
    this.original = s.leftModel || mk(s.leftText, s.lang);
    this.modified = s.rightModel || mk(s.rightText, s.lang);
    this.editor = monaco.editor.createDiffEditor(this.host, {
      automaticLayout: true, readOnly: false, originalEditable: false, renderSideBySide: true, ignoreTrimWhitespace: false,
      fontSize: this.ctx.settings.fontSize, fontFamily: this.ctx.settings.fontFamily, renderOverviewRuler: true, enableSplitViewResizing: true,
      diffAlgorithm: 'advanced', useInlineViewWhenSpaceIsLimited: false,
    });
    this.editor.setModel({ original: this.original, modified: this.modified });
    this.editor.onDidUpdateDiff(() => { const c = this.editor.getLineChanges() || []; this.count.textContent = c.length ? `${c.length} 处差异` : '没有差异'; });
  }
  nav(d) { this.editor.goToDiff(d > 0 ? 'next' : 'previous'); }
  toggleInline() { this.side = !this.side; this.editor.updateOptions({ renderSideBySide: !this.side }); this.sideBtn.classList.toggle('on', !this.side); this.sideBtn.textContent = this.side ? '行内' : '并排'; }
  toggleWs() { this.ws = !this.ws; this.editor.updateOptions({ ignoreTrimWhitespace: this.ws }); this.wsBtn.classList.toggle('on', this.ws); }
  dispose() { try { this.editor.dispose(); } catch { /* ignore */ } this.ownModels.forEach(m => m.dispose()); }
  status() { return [{ text: '比较' }]; }
}

// ---------------------------------------------------------------- unsupported (ppt, legacy doc …)
export class UnsupportedView extends BaseView {
  async load() {
    const ext = extname(this.tab.path).toUpperCase();
    this.el.classList.add('center-view');
    this.el.append(h('div', { class: 'unsupported' },
      h('div', { class: 'big-icon' }, ext),
      h('h3', {}, `暂不支持直接预览 .${ext.toLowerCase()} 文件`),
      h('p', { class: 'muted' }, ext === 'DOC' ? '旧版 Word 二进制格式。可在 Word 中另存为 .docx 或 PDF 后再打开。' : '可用系统中关联的程序打开，或导出为 PDF 后在这里阅读和编辑。'),
      h('div', {}, h('button', { class: 'btn primary', onclick: () => this.ctx.api.openPath(this.tab.path) }, '用系统默认程序打开'),
        h('button', { class: 'btn', onclick: () => this.ctx.openPath(this.tab.path, { asText: true }) }, '以文本方式打开'))));
  }
}
