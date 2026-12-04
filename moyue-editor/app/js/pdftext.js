// Text analysis for PDFs: lines from pdf.js text content, reading order for multi-column pages,
// copy clean-up (ligatures, hyphenation, wrapped lines), heading detection for bookmarks, word diff,
// table detection and Markdown generation from MuPDF structured text.

export const LIGATURES = /[\uFB00-\uFB06]|[\u{1D400}-\u{1D7FF}]/gu; // ligatures + math italic / bold letters
export const fixLigatures = (s) => String(s).replace(LIGATURES, (c) => c.normalize('NFKC'));

// ---------------------------------------------------------------- lines from pdf.js textContent (PDF space, unrotated)
// returns [{ y, x0, x1, size, text, items, font }] sorted top → bottom, left → right
export function linesFromText(tc, { gap = 18 } = {}) {
  const items = tc.items.filter(it => it.str !== undefined && it.transform);
  const rows = [];
  for (const it of items) {
    if (!it.str && !it.hasEOL) continue;
    const t = it.transform;
    const size = Math.hypot(t[2], t[3]) || it.height || 10;
    const x0 = t[4], y = t[5], x1 = x0 + (it.width || 0);
    let row = null;
    for (let k = rows.length - 1; k >= Math.max(0, rows.length - 6); k--) {
      const r = rows[k];
      if (Math.abs(r.y - y) < Math.max(1.5, size * 0.35) && x0 - r.x1 < gap && x0 > r.x0 - 2) { row = r; break; }
    }
    if (!row) { row = { y, x0, x1, size, parts: [], font: it.fontName }; rows.push(row); }
    row.parts.push({ x0, x1, str: it.str, size });
    row.x0 = Math.min(row.x0, x0); row.x1 = Math.max(row.x1, x1); row.size = Math.max(row.size, size);
  }
  for (const r of rows) {
    r.parts.sort((a, b) => a.x0 - b.x0);
    let s = '', last = null;
    for (const p of r.parts) {
      if (last && p.x0 - last.x1 > p.size * 0.18 && !/\s$/.test(s) && !/^\s/.test(p.str)) s += ' ';
      s += p.str; last = p;
    }
    r.text = s.replace(/\s+/g, ' ').trim();
  }
  return rows.filter(r => r.text).sort((a, b) => b.y - a.y || a.x0 - b.x0);
}

// reading order for one- and two-column layouts: columns are read top to bottom, full-width lines split the flow
export function orderLines(lines, pageWidth) {
  const mid = pageWidth / 2;
  const left = lines.filter(l => l.x1 < mid + 6), right = lines.filter(l => l.x0 > mid - 6);
  const twoCol = left.length > 6 && right.length > 6;
  if (!twoCol) return lines;
  const out = [];
  let L = [], R = [];
  const flush = () => { out.push(...L, ...R); L = []; R = []; };
  for (const l of lines) {
    if (l.x1 < mid + 6) L.push(l);
    else if (l.x0 > mid - 6) R.push(l);
    else { flush(); out.push(l); }
  }
  flush();
  return out;
}

// join lines into paragraphs; remove line-break hyphenation (prefers the spelling found elsewhere in the document)
export function joinLines(lines, { vocab } = {}) {
  let out = '';
  for (let i = 0; i < lines.length; i++) {
    const cur = lines[i];
    if (!out) { out = cur; continue; }
    const prevEnd = out.slice(-1);
    if (cur === '') { out += '\n\n'; continue; }
    if (/[A-Za-z]-$/.test(out) && /^[a-z]/.test(cur)) {
      const a = /([A-Za-z]+)-$/.exec(out)[1], b = /^([A-Za-z]+)/.exec(cur)[1];
      const joined = (a + b).toLowerCase(), hyph = (a + '-' + b).toLowerCase();
      const keep = vocab && (vocab.get(hyph) || 0) > (vocab.get(joined) || 0);
      out = keep ? out + cur : out.slice(0, -1) + cur;
    } else if (/[　-鿿＀-￯]$/.test(out) && /^[　-鿿＀-￯]/.test(cur)) out += cur;
    else out += (prevEnd === '\n' ? '' : ' ') + cur;
  }
  return out;
}
export function buildVocab(texts) {
  const m = new Map();
  for (const t of texts) for (const w of String(t).toLowerCase().match(/[a-z]+(?:-[a-z]+)*/g) || []) m.set(w, (m.get(w) || 0) + 1);
  return m;
}
// clean text copied from a PDF selection
export function cleanCopy(text, { vocab, joinParagraphs = true } = {}) {
  let t = fixLigatures(text).replace(/­/g, '').replace(/\r/g, '');
  if (!joinParagraphs) return t.replace(/([A-Za-z])-\n([a-z])/g, '$1$2');
  const paras = t.split(/\n\s*\n/);
  return paras.map(p => joinLines(p.split('\n').map(s => s.trim()), { vocab })).join('\n\n');
}

// ---------------------------------------------------------------- heading detection → bookmarks
const ROMAN = /^(?:[IVX]{1,5})\.\s+\S/;
export function detectHeadings(pages) {
  // pages: [{ page, lines (ordered), width }]
  const sizes = new Map();
  for (const p of pages) for (const l of p.lines) sizes.set(Math.round(l.size * 2) / 2, (sizes.get(Math.round(l.size * 2) / 2) || 0) + l.text.length);
  const body = [...sizes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 10;
  const out = [];
  let inRefs = false;
  for (const p of pages) {
    for (const l of p.lines) {
      const t = l.text.trim();
      if (!t || t.length > 90) continue;
      let level = 0;
      if (/^(references|bibliography|参考文献|acknowledg(e)?ments?|appendix|附录|致谢)$/i.test(t.replace(/^[IVX\d]+\.?\s*/, ''))) { level = 1; inRefs = /references|bibliography|参考文献/i.test(t); }
      else if (inRefs) continue;
      else if (ROMAN.test(t) && /^[IVX]+\.\s+[A-Z][A-Z0-9 ,:&\-–—'’()]+$/.test(t)) level = 1;
      else if (/^[A-H]\.\s+[A-Z][\w\s\-–—,:'’()&/]+$/.test(t) && t.length < 70 && !/\.\s*$/.test(t) && !/,\s*[A-Z]\.\s/.test(t)) level = 2;
      else if (/^\d{1,2}(\.\d{1,2}){0,3}\.?\s+([A-Z][A-Za-z]{2,}|[一-鿿]{2,})/.test(t) && t.length < 70 && !/[.;:,]$/.test(t) && Math.abs(l.size - body) < body * 0.25 + 0.01 || false
        ? (t.replace(/[^A-Za-z一-鿿 ]/g, '').length / t.length > 0.7 && !/[=×%±→\[\]]/.test(t) && /^\d{1,2}(\.\d{1,2}){0,3}\.?\s+([A-Z][A-Za-z]{2,}|[一-鿿]{2,})/.test(t) && !/^\d+\s+[A-Z]{2,5}$/.test(t) && t.split(/\s+/).length <= 9 && !/\S\.\s+[A-Z]/.test(t.replace(/^[\d.]+\s*/, ""))) : false) level = Math.min(3, (t.match(/^\d+(\.\d+)*/)[0].match(/\./g) || []).length + 1);
      else if (/^第[一二三四五六七八九十百\d]+[章节部分篇]/.test(t)) level = /章|篇|部分/.test(t) ? 1 : 2;
      else if (/^[一二三四五六七八九十]+[、.．]\s*\S/.test(t) && t.length < 40) level = 1;
      else if (/^[（(][一二三四五六七八九十]+[）)]/.test(t) && t.length < 40) level = 2;
      else if (l.size > body * 1.3 && t.length < 70 && p.page > 0) level = 1;
      else if (/^(abstract|摘要|index terms|keywords|关键词)\b/i.test(t) && t.length < 20) level = 1;
      if (!level) continue;
      out.push({ title: t.replace(/\s+/g, ' '), page: p.page, level, y: l.y });
    }
  }
  // nest by level
  const root = [], stack = [];
  for (const hd of out) {
    const item = { title: hd.title, page: hd.page, children: [], open: hd.level === 1 };
    while (stack.length && stack[stack.length - 1].level >= hd.level) stack.pop();
    (stack.length ? stack[stack.length - 1].item.children : root).push(item);
    stack.push({ level: hd.level, item });
  }
  return { items: root, count: out.length };
}

// ---------------------------------------------------------------- word diff (Myers O(ND))
export function diffTokens(a, b, maxD = 20000) {
  const N = a.length, M = b.length, max = N + M;
  const V = new Map([[1, 0]]), trace = [];
  let found = false;
  for (let D = 0; D <= Math.min(max, maxD) && !found; D++) {
    trace.push(new Map(V));
    for (let k = -D; k <= D; k += 2) {
      let x = (k === -D || (k !== D && (V.get(k - 1) ?? -1) < (V.get(k + 1) ?? -1))) ? (V.get(k + 1) ?? 0) : (V.get(k - 1) ?? 0) + 1;
      let y = x - k;
      while (x < N && y < M && a[x] === b[y]) { x++; y++; }
      V.set(k, x);
      if (x >= N && y >= M) { found = true; break; }
    }
  }
  if (!found) return null;
  // backtrack
  const ops = [];
  let x = N, y = M;
  for (let D = trace.length - 1; D >= 0 && (x > 0 || y > 0); D--) {
    const Vd = trace[D], k = x - y;
    const prevK = (k === -D || (k !== D && (Vd.get(k - 1) ?? -1) < (Vd.get(k + 1) ?? -1))) ? k + 1 : k - 1;
    const prevX = Vd.get(prevK) ?? 0, prevY = prevX - prevK;
    while (x > prevX && y > prevY) { ops.push(['=', a[x - 1], x - 1, y - 1]); x--; y--; }
    if (D > 0) { if (x === prevX) ops.push(['+', b[y - 1], x, y - 1]); else ops.push(['-', a[x - 1], x - 1, y]); }
    x = prevX; y = prevY;
  }
  return ops.reverse();
}
// group diff ops into change hunks with page numbers. tokensA/B: [{ w, page }]
export function diffHunks(tA, tB) {
  const ops = diffTokens(tA.map(t => t.w), tB.map(t => t.w));
  if (!ops) return null;
  const hunks = [];
  let cur = null, ctx = [];
  for (const [op, , ia, ib] of ops) {
    if (op === '=') {
      if (cur) { cur.post.push(tA[ia].w); if (cur.post.length >= 6) { hunks.push(cur); cur = null; } }
      ctx.push(tA[ia].w); if (ctx.length > 6) ctx.shift();
      continue;
    }
    if (cur && cur.post.length) { hunks.push(cur); cur = null; }
    if (!cur) cur = { pre: [...ctx], del: [], ins: [], post: [], pageA: null, pageB: null };
    if (op === '-') { cur.del.push(tA[ia].w); cur.pageA ??= tA[ia].page; cur.pageB ??= ib < tB.length ? tB[ib].page : tB.length ? tB[tB.length - 1].page : 0; }
    else { cur.ins.push(tB[ib].w); cur.pageB ??= tB[ib].page; cur.pageA ??= ia < tA.length ? tA[ia].page : tA.length ? tA[tA.length - 1].page : 0; }
  }
  if (cur) hunks.push(cur);
  return hunks;
}

// ---------------------------------------------------------------- MuPDF structured text → lines with style
// stext page JSON: blocks[{type:'text', bbox, lines:[{bbox, font:{name,family,weight,style,size}, x, y, text}]}]
export function stextLines(page) {
  const out = [];
  for (const b of page.blocks || []) {
    if (b.type !== 'text') { if (b.type === 'image') out.push({ image: true, bbox: b.bbox }); continue; }
    for (const l of b.lines || []) {
      out.push({ text: fixLigatures(l.text || ''), x0: l.bbox.x, y0: l.bbox.y, x1: l.bbox.x + l.bbox.w, y1: l.bbox.y + l.bbox.h, size: l.font?.size || 10, bold: l.font?.weight === 'bold' || /Bold|Black|Heavy|Semibold/i.test(l.font?.name || ''), italic: l.font?.style === 'italic' || /Italic|Oblique/i.test(l.font?.name || ''), mono: l.font?.family === 'monospace' || /Mono|Courier|Consol/i.test(l.font?.name || ''), block: b });
    }
  }
  return out;
}

// tables: runs of ≥3 consecutive rows whose cells line up in ≥2 columns
export function findTables(lines, pageWidth) {
  // two-column pages: look for tables inside each column and in full-width areas separately,
  // otherwise every pair of body-text lines side by side would look like a two-cell row
  const text = lines.filter(x => !x.image);
  const mid = pageWidth / 2;
  const L = text.filter(l => l.x1 < mid + 6), R = text.filter(l => l.x0 > mid - 6), F = text.filter(l => l.x1 >= mid + 6 && l.x0 <= mid - 6);
  const found = L.length > 8 && R.length > 8 ? [...findTables1(L, mid), ...findTables1(R, mid), ...findTables1(F, pageWidth)] : findTables1(text, pageWidth);
  // keep real tables: a "Table …" caption close above/below, or a larger grid that is mostly numbers
  const captions = text.filter(l => /^(TABLE|Table|表)\s*([IVX]+|\d+)/.test(l.text.trim()));
  return found.filter(t => {
    if (captions.some(c => c.y1 <= t.y0 + 2 && t.y0 - c.y1 < 70) || captions.some(c => c.y0 >= t.y1 - 2 && c.y0 - t.y1 < 40)) return true;
    const cells = t.rows.flat().filter(Boolean);
    const num = cells.filter(c => /^[\s\d.,%×x+\-−–()]+$/.test(c)).length;
    return t.rows.length >= 5 && cells.length >= 10 && num / cells.length >= 0.3;
  }).sort((a, b) => a.y0 - b.y0);
}
function findTables1(lines, regionWidth) {
  const pageWidth = regionWidth;
  // rebuild rows: lines with almost the same y
  const rows = [];
  for (const l of lines.slice().sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)) {
    const r = rows.find(rr => Math.abs(rr.y - (l.y0 + l.y1) / 2) < Math.max(2, (l.y1 - l.y0) * 0.45));
    if (r) r.cells.push(l); else rows.push({ y: (l.y0 + l.y1) / 2, cells: [l] });
  }
  rows.sort((a, b) => a.y - b.y);
  for (const r of rows) r.cells.sort((a, b) => a.x0 - b.x0);
  const tables = [];
  let run = [];
  const flushRun = () => {
    if (run.length >= 3) {
      // column anchors: cluster cell left edges
      const xs = run.flatMap(r => r.cells.map(c => c.x0)).sort((a, b) => a - b);
      const cols = [];
      for (const x of xs) { const c = cols.find(cc => Math.abs(cc.x - x) < 12); if (c) { c.n++; c.x = (c.x * (c.n - 1) + x) / c.n; } else cols.push({ x, n: 1 }); }
      const good = cols.filter(c => c.n >= Math.max(2, run.length * 0.5)).sort((a, b) => a.x - b.x);
      if (good.length >= 2) {
        const grid = run.map(r => {
          const cells = good.map(() => []);
          for (const c of r.cells) { let k = 0; for (let i = 0; i < good.length; i++) if (c.x0 >= good[i].x - 12) k = i; cells[k].push(c.text.trim()); }
          return cells.map(cs => cs.join(' '));
        });
        tables.push({ rows: grid, y0: Math.min(...run[0].cells.map(c => c.y0)), y1: Math.max(...run[run.length - 1].cells.map(c => c.y1)) });
      }
    }
    run = [];
  };
  for (const r of rows) {
    const multi = r.cells.length >= 2 && r.cells.every(c => c.x1 - c.x0 < pageWidth * 0.6) && r.cells.some((c, i) => i > 0 && c.x0 - r.cells[i - 1].x1 > 6);
    if (multi && (!run.length || r.y - run[run.length - 1].y < 30)) run.push(r);
    else { flushRun(); if (multi) run.push(r); }
  }
  flushRun();
  return tables;
}

// Markdown from MuPDF structured text (headings by size, paragraphs joined, tables, image placeholders)
export function toMarkdown(pages, { images = {}, vocab } = {}) {
  const all = pages.flatMap(p => stextLines(p).filter(l => !l.image).map(l => l.size));
  const counts = new Map(); for (const s of all) counts.set(Math.round(s), (counts.get(Math.round(s)) || 0) + 1);
  const body = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 10;
  let md = '';
  for (const p of pages) {
    const lines = stextLines(p);
    const tables = findTables(lines, p.width);
    const inTable = (l) => tables.find(t => (l.y0 + l.y1) / 2 >= t.y0 - 2 && (l.y0 + l.y1) / 2 <= t.y1 + 2);
    const done = new Set();
    let para = [], paraBlock = null;
    const flush = () => { if (para.length) { md += joinLines(para, { vocab }) + '\n\n'; para = []; } };
    // keep MuPDF's block order (it follows the content stream, which matches reading order for most documents)
    for (const l of lines) {
      if (l.image) { flush(); const key = `${p.page}:${Math.round(l.bbox.x)}:${Math.round(l.bbox.y)}`; md += images[key] ? `![](${images[key]})\n\n` : ''; continue; }
      const t = inTable(l);
      if (t) { if (!done.has(t)) { flush(); done.add(t); md += tableMd(t.rows) + '\n'; } continue; }
      const text = l.text.trim(); if (!text) continue;
      const isHead = (l.size > body * 1.25 || (l.bold && text.length < 80 && /^([IVX]+|\d+(\.\d+)*|[A-H])\.?\s/.test(text))) && text.length < 120;
      if (isHead) { flush(); const lvl = l.size > body * 1.8 ? 1 : l.size > body * 1.35 ? 2 : 3; md += '#'.repeat(lvl) + ' ' + text + '\n\n'; continue; }
      if (paraBlock && paraBlock !== l.block) flush();
      paraBlock = l.block;
      let s = text.replace(/([*_`])/g, '\\$1');
      if (l.bold && l.italic) s = `***${s}***`; else if (l.bold) s = `**${s}**`; else if (l.italic && text.length > 2) s = `*${s}*`;
      para.push(s);
    }
    flush();
    md += '\n';
  }
  return md.replace(/\n{3,}/g, '\n\n');
}
export function tableMd(rows) {
  const n = Math.max(...rows.map(r => r.length));
  const esc = (s) => String(s || '').replace(/\|/g, '\\|');
  const line = (r) => '| ' + Array.from({ length: n }, (_, i) => esc(r[i])).join(' | ') + ' |';
  return [line(rows[0]), '| ' + Array(n).fill('---').join(' | ') + ' |', ...rows.slice(1).map(line)].join('\n') + '\n';
}
