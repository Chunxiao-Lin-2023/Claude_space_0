// Smart table of contents for PDFs without (or with poor) bookmarks.
// Works on per-glyph data from MuPDF (text, boxes, size, font, bold flag, colour) — no DOM, so it can be tested in Node.
//
//  1. If the document has a printed contents page ("Contents" / "目录" with dot leaders and page numbers), it is parsed and
//     every entry is located on its real page (the offset between printed and physical page numbers is learnt from the matches,
//     roman front-matter numbers are found by searching). Levels come from numbering, then indentation.
//  2. Otherwise headings are recognised typographically: the body style is the most common (size, weight); candidate lines
//     are short, stand alone, and are bigger / bolder / capitalised / numbered; running headers & footers, captions, page
//     numbers, formulas and table cells are rejected. Styles that behave like headings are ranked into levels, consistent
//     with numbering depth (1 / 1.1 / 1.1.1, I. / A., 第一章 / 第一节, 一、/（一）…). Wrapped two-line headings are joined.
//  Every entry keeps its exact position on the page (top), so a click lands on the heading itself.

const NFKC = /[\uFB00-\uFB06]|[\u{1D400}-\u{1D7FF}]|[\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A]/gu;
const norm = (s) => String(s).replace(NFKC, (c) => c.normalize('NFKC'));
const BOLD_NAME = /bold|black|heavy|semibold|demi|medi(um)?\b|[-,_ ]b$|cmbx|cmb\d|\bbx\d|-bd|w[6-9]$|粗|黑体|simhei|hei\b/i;
const ITALIC_NAME = /italic|oblique|cmti|cmmi|-it\b|-i$|ti\d+$/i;
const CN_NUM = '一二三四五六七八九十百零〇两';
const ROMAN_RE = /^(?=[IVXLC])(C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

export function romanToInt(s) {
  s = String(s).toUpperCase();
  if (!ROMAN_RE.test(s)) return null;
  const v = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  let n = 0;
  for (let i = 0; i < s.length; i++) n += v[s[i]] < (v[s[i + 1]] || 0) ? -v[s[i]] : v[s[i]];
  return n;
}
const cnToInt = (s) => {
  const d = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  if (/^\d+$/.test(s)) return Number(s);
  let n = 0, cur = 0;
  for (const ch of s) { if (ch in d) cur = d[ch]; else if (ch === '十') { n += (cur || 1) * 10; cur = 0; } else if (ch === '百') { n += (cur || 1) * 100; cur = 0; } }
  return n + cur;
};

// ------------------------------------------------------------------ numbering → level
// returns { depth, kind, label } or null.  kind groups numbering schemes so that "1." and "1.1" relate, "I." and "A." relate, …
export function numbering(t) {
  let m;
  if ((m = /^(?:chapter|chap\.)\s+(\d+|[IVXLC]+)\b/i.exec(t))) return { depth: 1, kind: 'chapter', label: m[0] };
  if ((m = /^part\s+([IVXLC]+|\d+|one|two|three|four|five)\b/i.exec(t))) return { depth: 0, kind: 'part', label: m[0] };
  if ((m = new RegExp(`^第\\s*([${CN_NUM}\\d]+)\\s*([篇部])`).exec(t))) return { depth: 0, kind: 'cn-part', label: m[0] };
  if ((m = new RegExp(`^第\\s*([${CN_NUM}\\d]+)\\s*章`).exec(t))) return { depth: 1, kind: 'cn', label: m[0] };
  if ((m = new RegExp(`^第\\s*([${CN_NUM}\\d]+)\\s*节`).exec(t))) return { depth: 2, kind: 'cn', label: m[0] };
  if ((m = new RegExp(`^[${CN_NUM}]{1,3}\\s*[、.．]`).exec(t))) return { depth: 1, kind: 'cn-list', label: m[0] };
  if ((m = new RegExp(`^[（(][${CN_NUM}]{1,3}[）)]`).exec(t))) return { depth: 2, kind: 'cn-list', label: m[0] };
  if ((m = /^(appendix|附录)\s*([A-Z\d]{1,2})?(?=[\s.:：、]|$)/i.exec(t))) return { depth: 1, kind: 'appendix', label: m[0] };
  if ((m = /^([A-Z])\.(\d{1,2})(\.\d{1,2}){0,2}\.?(?=\s)/.exec(t))) return { depth: (m[0].match(/\./g) || []).length + (m[0].endsWith('.') ? 0 : 1), kind: 'dec', label: m[0] };
  if ((m = /^([1-9]\d?)((?:\.\d{1,2}){0,4})\.?(?=\s*[\p{L}\u3000-\u9fff])/u.exec(t)) && !/^\d+(\.\d+)?\s+(?:[a-zA-Zµ]{1,3}|%)(?:\s|$|[,;.])/.test(t)) {
    const depth = 1 + (m[2].match(/\./g) || []).length;
    return { depth, kind: 'dec', label: m[0] };
  }
  if ((m = /^([IVX]{1,5})\.(?=\s)/.exec(t)) && romanToInt(m[1])) return { depth: 1, kind: 'roman', label: m[0] };
  if ((m = /^([A-H])\.(?=\s+[A-Z])/.exec(t))) return { depth: 2, kind: 'roman', label: m[0] };
  if ((m = /^(\d{1,2})\)(?=\s+[A-Z])/.exec(t))) return { depth: 3, kind: 'roman', label: m[0] };
  return null;
}
const SPECIAL = /^(abstract|摘\s*要|references|bibliography|参考文献|acknowledg(e)?ments?|致\s*谢|appendix|appendices|附\s*录|index|索\s*引|glossary|preface|前\s*言|foreword|序\s*言?|introduction|conclusions?|summary|结\s*论|总\s*结|绪\s*论|引\s*言|contents|目\s*录|table of contents|list of (figures|tables)|nomenclature|keywords|关键词)\s*$/i;
const CAPTION = /^(fig(ure)?s?\.?|tab(le)?s?\.?|algorithm|listing|eq(uation)?\.?|图|表|算法|公式|式)\s*[\dIVX]+[\s.:：\-—–]/i;
const TOC_TITLE = /^((table\s+of\s+)?contents|目\s*录|目\s*次|inhalt(sverzeichnis)?|table des matières|sommaire)$/i;
// "1.2 Title ........ 15"  /  "Title    xv"
const TOC_LINE = /^(.{2,}?)(?:\s*[.·…_\-–—]{2,}\s*|\s{2,}|\s+(?=\S+$))(\d{1,4}|[ivxlc]{1,7})\s*$/i;

// ------------------------------------------------------------------ glyph data → lines with typography
export function pageLinesFromGlyphs(pg, view) {
  const n = pg.text.length, box = pg.box;
  const [vx0, vy0, vx1, vy1] = view || [0, 0, 612, 792];
  const W = vx1 - vx0, H = vy1 - vy0;
  const byId = new Map(), lines = [];
  for (let i = 0; i < n; i++) {
    const id = pg.line[i];
    let L = byId.get(id);
    if (!L) { L = { id, block: pg.block[i], idx: [] }; byId.set(id, L); lines.push(L); }
    L.idx.push(i);
  }
  const fontBold = pg.fontBold || pg.fonts.map(f => BOLD_NAME.test(String(f).replace(/^[A-Z]{6}\+/, '')));
  const fontItalic = pg.fontItalic || pg.fonts.map(f => ITALIC_NAME.test(String(f).replace(/^[A-Z]{6}\+/, '')));
  const out = [];
  for (const L of lines) {
    const ids = L.idx.sort((a, b) => box[a * 4] - box[b * 4]);
    let text = '', x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, prevX1 = null, prevSz = 0;
    const sizes = [], fcount = new Map();
    let boldN = 0, italN = 0, letters = 0, upper = 0, vis = 0, colorN = new Map();
    for (const i of ids) {
      const ch = pg.text[i];
      const bx0 = box[i * 4], bx1 = box[i * 4 + 2];
      if (prevX1 != null && ch.trim() && !/\s$/.test(text) && bx0 - prevX1 > Math.max(prevSz, pg.size[i]) * 0.22) text += ' ';
      text += ch;
      if (!ch.trim()) continue;
      vis++;
      prevX1 = bx1; prevSz = pg.size[i];
      x0 = Math.min(x0, bx0); x1 = Math.max(x1, bx1); y0 = Math.min(y0, box[i * 4 + 1]); y1 = Math.max(y1, box[i * 4 + 3]);
      sizes.push(pg.size[i]);
      fcount.set(pg.font[i], (fcount.get(pg.font[i]) || 0) + 1);
      if (fontBold[pg.font[i]]) boldN++;
      if (fontItalic[pg.font[i]]) italN++;
      if (/\p{L}/u.test(ch)) { letters++; if (ch !== ch.toLowerCase() && ch === ch.toUpperCase()) upper++; }
      if (pg.color) colorN.set(pg.color[i], (colorN.get(pg.color[i]) || 0) + 1);
    }
    if (!vis) continue;
    text = norm(text).replace(/\s+/g, ' ').trim();
    // run-in heading: a bold / italic lead ("1) Gram Accumulator: The …", "Method. We …")
    let prefix = '';
    {
      const vi = ids.filter(i => pg.text[i].trim());
      const emph = (i) => fontBold[pg.font[i]] || fontItalic[pg.font[i]];
      if (vi.length > 6) {
        let k = 0, px = null, sawEmph = false;
        const parts = [];
        for (const i of ids) {
          const ch = pg.text[i];
          if (ch.trim()) {
            const e = emph(i);
            if (!e && sawEmph && !/[.:：)]/.test(ch)) break;
            if (e) sawEmph = true;
            if (!e && !sawEmph && k > 4) break;
            if (px != null && box[i * 4] - px > pg.size[i] * 0.22 && parts.length && parts[parts.length - 1] !== ' ') parts.push(' ');
            px = box[i * 4 + 2]; k++;
          } else { if (parts.length && parts[parts.length - 1] !== ' ') parts.push(' '); continue; }
          parts.push(ch);
        }
        const pre = norm(parts.join('')).replace(/\s+/g, ' ').trim();
        if (sawEmph && pre.length >= 4 && pre.length < text.length - 3 && /[.:：]$/.test(pre)) prefix = pre;
      }
    }
    sizes.sort((a, b) => a - b);
    // small caps: the dominant size is the small one, capitals are bigger — use the largest common size
    const size = sizes[Math.floor(sizes.length * 0.5)];
    const maxSize = sizes[sizes.length - 1];
    const font = [...fcount.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const color = colorN.size ? [...colorN.entries()].sort((a, b) => b[1] - a[1])[0][0] : 0;
    out.push({
      text, prefix, block: L.block, x0, x1, y0, y1, size: Math.round(size * 4) / 4, maxSize, font, fontName: pg.fonts[font] || '',
      bold: boldN / vis > 0.6, italic: italN / vis > 0.6, boldStart: ids.length > 2 && fontBold[pg.font[ids.find(i => pg.text[i].trim())]],
      caps: letters >= 3 && upper / letters > 0.85, letters, color, relY: 1 - (y1 - vy0) / H, relX: (x0 - vx0) / W, W, H,
    });
  }
  // columns + reading order (blocks left / right of the middle on two-column pages)
  const mid = vx0 + W / 2;
  const blocks = new Map();
  for (const l of out) { const b = blocks.get(l.block) || { x0: 1e9, x1: -1e9, y1: -1e9, lines: [] }; b.x0 = Math.min(b.x0, l.x0); b.x1 = Math.max(b.x1, l.x1); b.y1 = Math.max(b.y1, l.y1); b.lines.push(l); blocks.set(l.block, b); }
  const bl = [...blocks.values()];
  for (const b of bl) b.col = b.x1 < mid + 8 ? 'L' : b.x0 > mid - 8 ? 'R' : 'F';
  const twoCol = bl.filter(b => b.col === 'L').length > 1 && bl.filter(b => b.col === 'R').length > 1;
  let ordered;
  if (!twoCol) ordered = bl.sort((a, b) => b.y1 - a.y1 || a.x0 - b.x0);
  else {
    ordered = []; let Lb = [], Rb = [];
    for (const b of bl.sort((a, c) => c.y1 - a.y1 || a.x0 - c.x0)) { if (b.col === 'L') Lb.push(b); else if (b.col === 'R') Rb.push(b); else { ordered.push(...Lb, ...Rb, b); Lb = []; Rb = []; } }
    ordered.push(...Lb, ...Rb);
  }
  const res = [];
  for (const b of ordered) {
    b.lines.sort((a, c) => c.y1 - a.y1 || a.x0 - c.x0);
    // merge fragments that MuPDF split on the same baseline (e.g. "1" + "Introduction")
    for (const l of b.lines) {
      const prev = res[res.length - 1];
      if (prev && prev.block === l.block && Math.abs(prev.y0 - l.y0) < l.size * 0.3 && l.x0 >= prev.x1 - 1 && l.x0 - prev.x1 < l.size * 3) {
        prev.text += (l.x0 - prev.x1 > l.size * 0.2 ? ' ' : '') + l.text; prev.x1 = l.x1; prev.size = Math.max(prev.size, l.size); prev.maxSize = Math.max(prev.maxSize, l.maxSize);
        prev.bold = prev.bold && l.bold; prev.letters += l.letters; continue;
      }
      l.col = twoCol ? b.col : 'F';
      l.blockLines = b.lines.length;
      res.push(l);
    }
  }
  // vertical gaps to neighbours in the same column (headings stand apart from the text)
  for (let i = 0; i < res.length; i++) {
    const l = res[i], p = res[i - 1], q = res[i + 1];
    l.gapAbove = p && p.col === l.col && p.y0 > l.y1 ? p.y0 - l.y1 : 99;
    l.gapBelow = q && q.col === l.col && l.y0 > q.y1 ? l.y0 - q.y1 : 99;
  }
  return res;
}

// ------------------------------------------------------------------ helpers
const key = (s) => norm(s).toLowerCase().replace(/^(?:(\d+(\.\d+)*|[ivxlc]+|[a-h]|appendix\s+\w+|chapter\s+\w+)(?:[.、．:)]\s*|\s+)|第\s*\S+?[章节篇部]\s*)/i, '').replace(/[^\p{L}\p{N}]+/gu, '');
function dominant(map) { let best = null, bn = -1; for (const [k, v] of map) if (v > bn) { best = k; bn = v; } return best; }

// running headers / footers: same text (digits ignored) near the top or bottom of many pages
function repeatedMargins(pages) {
  const cnt = new Map(), n = pages.length;
  for (const p of pages) {
    const seen = new Set();
    for (const l of p.lines) {
      if (l.relY > 0.1 && l.relY < 0.9) continue;
      const k = l.text.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ');
      if (!seen.has(k)) { seen.add(k); cnt.set(k, (cnt.get(k) || 0) + 1); }
    }
  }
  const min = Math.max(3, Math.ceil(n * 0.2));
  return new Set([...cnt.entries()].filter(([, c]) => c >= min).map(([k]) => k));
}

const isTocPage = (p) => {
  const entries = p.lines.filter(l => TOC_LINE.test(l.text) && /[.·…_]{3,}|\s{2,}|[.·…] [.·…] /.test(l.text)).length;
  return (p.lines.some(l => TOC_TITLE.test(l.text)) && entries >= 2) || entries >= 6 && entries / Math.max(1, p.lines.length) > 0.35;
};
// ------------------------------------------------------------------ strategy 1: printed contents page
function parsePrintedToc(pages, all) {
  const n = pages.length, lim = Math.min(n, 30);
  let start = -1;
  for (let i = 0; i < lim && start < 0; i++) {
    const p = pages[i];
    const titled = p.lines.some(l => TOC_TITLE.test(l.text.replace(/\s+/g, ' ').trim()));
    const entries = p.lines.filter(l => TOC_LINE.test(l.text) && /\p{L}/u.test(l.text)).length;
    if ((titled && entries >= 3) || entries >= 8 && entries / Math.max(1, p.lines.length) > 0.5) start = i;
  }
  if (start < 0) return null;
  const tocPages = new Set();
  const entries = [];
  for (let i = start; i < Math.min(n, start + 12); i++) {
    const p = pages[i];
    const got = [];
    let pend = null;
    for (const l of p.lines) {
      const t = l.text;
      if (TOC_TITLE.test(t)) continue;
      const m = TOC_LINE.exec(t);
      if (m && /\p{L}/u.test(m[1])) { got.push({ title: (pend ? pend.text + ' ' : '') + m[1].replace(/[\s.·…_\-–—]+$/, '').trim(), num: m[2], x0: pend ? pend.x0 : l.x0, size: l.size, bold: l.bold || (pend && pend.bold), caps: l.caps }); pend = null; }
      else if (/^(\d{1,4}|[ivxlc]{1,7})$/i.test(t) && pend) { got.push({ title: pend.text, num: t, x0: pend.x0, size: pend.size, bold: pend.bold, caps: pend.caps }); pend = null; }
      else if (/\p{L}/u.test(t) && t.length < 120 && l.relY > 0.06 && l.relY < 0.94) pend = l;
      else pend = null;
    }
    const ratio = got.length / Math.max(1, p.lines.length);
    if (i > start && (got.length < 3 || ratio < 0.3)) break;
    tocPages.add(i);
    entries.push(...got);
  }
  if (entries.length < 4) return null;
  // locate every entry on a physical page
  const keys = pages.map(p => p.lines.map(l => ({ l, k: key(l.text) })));
  const findOn = (pi, k) => { if (pi < 0 || pi >= n || tocPages.has(pi)) return null; for (const e of keys[pi]) if (e.k && k && (e.k === k || (k.length >= 6 && (e.k.startsWith(k) || k.startsWith(e.k) && e.k.length >= 6)))) return e.l; return null; };
  const offs = new Map();
  for (const e of entries) {
    e.k = key(e.title);
    const pn = /^\d+$/.test(e.num) ? Number(e.num) : null;
    if (pn == null || !e.k) continue;
    for (let pi = 0; pi < n; pi++) if (findOn(pi, e.k)) { const o = pi - (pn - 1); offs.set(o, (offs.get(o) || 0) + 1); }
  }
  const offset = offs.size ? Number(dominant(offs)) : 0;
  let matched = 0;
  const firstBody = Math.max(...tocPages) + 1;
  for (const e of entries) {
    let guess = /^\d+$/.test(e.num) ? Number(e.num) - 1 + offset : null;
    let hit = null, page = null;
    if (guess != null) for (const d of [0, 1, -1, 2, -2]) { if ((hit = findOn(guess + d, e.k))) { page = guess + d; break; } }
    if (!hit) {  // roman / unmatched: search forward
      const from = guess != null ? Math.max(firstBody, guess - 3) : firstBody;
      for (let pi = from; pi < n && !hit; pi++) if ((hit = findOn(pi, e.k))) page = pi;
    }
    if (hit) { matched++; e.page = page; e.top = hit.y1; }
    else e.page = guess != null && guess >= 0 && guess < n ? guess : null;
  }
  const located = entries.filter(e => e.page != null);
  if (located.length < 4 || matched < entries.length * 0.4) return null;
  // levels: numbering depth first, then indentation clusters
  const indents = [];
  for (const e of located) if (!indents.some(v => Math.abs(v - e.x0) < 6)) indents.push(e.x0);
  indents.sort((a, b) => a - b);
  for (const e of located) {
    const nb = numbering(e.title);
    const ind = indents.findIndex(v => Math.abs(v - e.x0) < 6) + 1;
    e.level = nb && nb.depth >= 1 ? Math.min(4, nb.depth + (nb.kind === 'dec' && located.some(x => numbering(x.title)?.kind === 'chapter') ? 1 : 0)) : Math.min(4, ind || 1);
    if (nb && nb.depth === 0) e.level = 1;
  }
  return { source: 'toc', tocPages: [...tocPages], offset, matched, items: located.map(e => ({ title: e.title, page: e.page, top: e.top ?? null, level: e.level })) };
}

// ------------------------------------------------------------------ strategy 2: typography
function typographic(pages) {
  const n = pages.length;
  // body style
  const sz = new Map();
  let total = 0;
  for (const p of pages) for (const l of p.lines) { const k = Math.round(l.size * 2) / 2; sz.set(k, (sz.get(k) || 0) + l.letters); total += l.letters; }
  const body = Number(dominant(sz)) || 10;
  const bodyBold = (() => { let b = 0, all = 0; for (const p of pages) for (const l of p.lines) if (Math.abs(l.size - body) < 0.6) { all += l.letters; if (l.bold) b += l.letters; } return b / Math.max(1, all) > 0.5; })();
  const margins = repeatedMargins(pages);
  // running heads / feet: in the outer 15% band, repeated on 2+ pages (numbers ignored) or sharing the baseline with a page number
  const running = new Set();
  {
    const band = (l) => l.relY < 0.15 || l.relY > 0.88;
    const k = (t) => t.toLowerCase().replace(/[\d\s.]+/g, '#');
    const seen = new Map();
    for (const p of pages) { const s1 = new Set(); for (const l of p.lines) if (band(l)) s1.add(k(l.text)); for (const x of s1) seen.set(x, (seen.get(x) || 0) + 1); }
    for (const p of pages) for (const l of p.lines) {
      if (!band(l) || l.size >= body * 1.12) continue;
      const withNum = p.lines.some(o => o !== l && Math.abs(o.y0 - l.y0) < 2 && /^(\d{1,4}|[ivxlc]{1,6})$/i.test(o.text));
      if ((seen.get(k(l.text)) || 0) >= 2 || withNum) running.add(l);
    }
  }
  const maxSize = Math.max(...pages.flatMap(p => p.lines.map(l => l.maxSize)));
  const cand = [];
  let afterRefs = false;
  for (const p of pages) {
    const tocPage = isTocPage(p);
    for (let i = 0; i < p.lines.length; i++) {
      const l = p.lines[i];
      let t = l.text;
      if (!t) continue;
      if (tocPage && !TOC_TITLE.test(t)) continue;
      // run-in heading "1) Name: text…" — keep only the emphasised lead
      let runIn = false;
      if (l.prefix && !l.bold) {
        const nbp = numbering(l.prefix);
        if (nbp && nbp.kind === 'roman' && nbp.depth === 3 && /:$/.test(l.prefix)) { t = l.prefix.replace(/[.:：]$/, ''); runIn = true; }
      }
      if (!runIn && (l.italic || l.bold) && /:$/.test(t)) { const nbp = numbering(t); if (nbp && nbp.kind === 'roman' && nbp.depth === 3) { t = t.replace(/[:：]$/, ''); runIn = true; } }
      if (t.length > 160) continue;
      const mk = t.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ');
      if ((l.relY < 0.1 || l.relY > 0.9) && (margins.has(mk) || /^[\divxlc\-–—\s/|.页第共]+$/i.test(t))) continue;
      if (running.has(l)) continue;
      if (!/\p{L}/u.test(t) || l.letters < 2 && !/[　-鿿]/.test(t)) continue;
      const nb = numbering(t);
      const special = SPECIAL.test(t.replace(/^([IVX]+|\d+)\.?\s+/, '').replace(/[:：]$/, ''));
      if (/^(references|bibliography|参考文献)/i.test(t.replace(/^([IVX]+|\d+)\.?\s+/, '')) && special && !tocPage) afterRefs = p.page >= n * 0.4;
      else if (afterRefs && nb && (nb.kind === 'appendix' || nb.kind === 'chapter' || nb.kind === 'cn')) afterRefs = false;
      else if (afterRefs && !special) continue;
      if (nb && nb.kind === 'roman' && nb.depth === 3 && !runIn) continue;
      if (CAPTION.test(t) && !special) continue;
      const letterRatio = (t.match(/[\p{L}\s]/gu) || []).length / t.length;
      if (letterRatio < 0.55 && !nb) continue;
      if (/[=<>≤≥±∑∫√]|https?:|@\w|\[\d/.test(t)) continue;
      const bigger = l.size >= body * 1.12 || l.maxSize >= body * 1.25 && l.caps;
      const emph = (l.bold && !bodyBold) || l.caps || (l.italic && nb && nb.kind === 'roman');
      const alone = l.blockLines <= 3 || l.gapAbove > l.size * 0.6 || l.gapBelow > l.size * 0.6 || i === 0;
      const sentence = /[.。;；,，]$/.test(t) && !(nb && t.length < 60) && !special;
      const longish = t.length > 90 || t.split(/\s+/).length > 14;
      let score = 0;
      if (bigger) score += 2;
      if (emph) score += 1.2;
      if (nb) score += nb.kind === 'dec' && nb.depth === 1 && !emph && !bigger ? 0.6 : 1.4;
      if (special) score += 1.5;
      if (alone) score += 0.6;
      if (sentence) score -= 2;
      if (longish) score -= 1.5;
      if (l.size < body * 0.9) score -= 2;
      // a numbered line at body size in plain type is almost always a list item / equation label
      if (nb && !emph && !bigger && !special && (t.length > 60 || !alone || t.split(/\s+/).length > 10 || /-$/.test(t))) score -= 1.5;
      if (runIn) score = Math.max(score, 2.5);
      if (score < 2) continue;
      cand.push({ l, t, nb, special, page: p.page, i, score, bigger, emph, runIn });
    }
  }
  // document title on the first page (largest text, near the top) is not a section
  // document title / authors on the first page (everything before its first numbered or named section)
  const firstReal = cand.findIndex(c => c.page > 0 || c.nb && c.nb.kind !== 'roman' || c.nb && c.nb.depth === 1 || c.special);
  const title = cand.filter((c, k) => c.page === 0 && (firstReal < 0 || k < firstReal) && pages.length > 1);
  void maxSize;
  // style statistics
  const styleOf = (c) => `${Math.round(c.l.size * 2) / 2}|${c.l.bold ? 1 : 0}|${c.l.caps ? 1 : 0}|${c.l.italic ? 1 : 0}`;
  const styles = new Map();
  for (const c of cand) { if (title.includes(c)) continue; const k = styleOf(c); c.style = k; const s = styles.get(k) || { k, items: [], pages: new Set(), size: c.l.size, bold: c.l.bold, caps: c.l.caps, italic: c.l.italic, depths: new Map(), kinds: new Map() }; s.items.push(c); s.pages.add(c.page); if (c.nb) { s.depths.set(c.nb.depth, (s.depths.get(c.nb.depth) || 0) + 1); s.kinds.set(c.nb.kind, (s.kinds.get(c.nb.kind) || 0) + 1); } styles.set(k, s); }
  const good = [];
  for (const s of styles.values()) {
    const numbered = [...s.depths.values()].reduce((a, b) => a + b, 0);
    const special = s.items.filter(c => c.special).length;
    const perPage = s.items.length / Math.max(1, n);
    s.numbered = numbered;
    // too frequent → emphasis inside text, table headers, etc.
    if (perPage > 6 && numbered < s.items.length * 0.5) continue;
    // body-sized plain styles need numbering to count
    if (!s.bold && !s.caps && s.size < body * 1.12 && numbered + special < s.items.length * 0.6) { s.items = s.items.filter(c => c.nb || c.special); if (!s.items.length) continue; }
    // a style seen once that is neither numbered, special, nor clearly bigger is noise
    if (s.items.length === 1 && !numbered && !special && s.size < body * 1.3) continue;
    s.prom = s.size / body + (s.bold ? 0.18 : 0) + (s.caps ? 0.12 : 0) - (s.italic ? 0.05 : 0);
    good.push(s);
  }
  if (!good.length) return { source: 'style', items: [], body };
  // level per style: numbering depth where known, otherwise by prominence relative to known styles
  good.sort((a, b) => b.prom - a.prom);
  for (const s of good) s.level = s.numbered >= Math.max(1, s.items.length * 0.4) ? Number(dominant(s.depths)) : null;
  const minDepth = Math.min(...good.filter(s => s.level != null).map(s => s.level), 9);
  let last = 0;
  for (const s of good) {
    if (s.level == null) {
      const above = good.filter(x => x.level != null && x.prom > s.prom + 0.02).map(x => x.level);
      const below = good.filter(x => x.level != null && x.prom < s.prom - 0.02).map(x => x.level);
      s.level = above.length ? Math.max(...above) + (below.length && Math.min(...below) <= Math.max(...above) + 1 ? 0 : 1) : below.length ? Math.max(1, Math.min(...below) - 1) : last + 1;
      if (above.length && below.length && Math.max(...above) + 1 > Math.min(...below)) s.level = Math.min(...below);
    }
    last = s.level;
  }
  // normalise: shift so the top level is 1 (chapters numbered 1 with a 'part' level 0 above)
  const shift = Math.min(...good.map(s => s.level)) - 1;
  for (const s of good) s.level = Math.max(1, Math.min(4, s.level - shift));
  void minDepth;
  // entries, with per-item numbering depth overriding the style level where it disagrees
  let items = [];
  for (const s of good) for (const c of s.items) {
    let level = s.level;
    if (c.nb && s.numbered >= s.items.length * 0.4) level = Math.max(1, Math.min(4, c.nb.depth - shift));
    if (c.special && /^(abstract|摘\s*要|references|bibliography|参考文献|acknowledg|致\s*谢|appendix|附\s*录|index|索\s*引|contents|目\s*录)/i.test(c.t.replace(/^([IVX]+|\d+)\.?\s+/, ''))) level = Math.min(level, 1);
    items.push({ title: c.t, page: c.page, top: c.l.y1, level, i: c.i, l: c.l, style: s.k, runIn: c.runIn });
  }
  items.sort((a, b) => a.page - b.page || a.i - b.i);
  // "Chapter 1" / "Introduction" on two lines → one entry
  const label = new RegExp(`^(chapter|part|appendix|chap\\.)\\s+[\\dA-Z]+\\.?$|^第\\s*[${CN_NUM}\\d]+\\s*[章篇部]$`, 'i');
  for (let k = 0; k < items.length - 1; k++) {
    const a = items[k], b = items[k + 1];
    if (label.test(a.title) && b.page === a.page && b.i === a.i + 1 && !numbering(b.title)) { a.title += ' ' + b.title; a.joinedI = b.i; items.splice(k + 1, 1); }
  }
  // join headings wrapped onto two lines (same style, adjacent lines, close together)
  const joined = [];
  for (const it of items) {
    const prev = joined[joined.length - 1];
    if (prev && prev.page === it.page && prev.style === it.style && it.i === prev.lastI + 1 && !prev.runIn && !it.runIn && prev.l.col === it.l.col && prev.l.y0 - it.l.y1 < it.l.size * 0.9 && !numbering(it.title)) {
      prev.title += (/[　-鿿]$/.test(prev.title) && /^[　-鿿]/.test(it.title) ? '' : ' ') + it.title; prev.lastI = it.i; continue;
    }
    it.lastI = it.joinedI ?? it.i;
    joined.push(it);
  }
  for (const it of joined) it.title = it.title.replace(/([a-z])- ([a-z])/g, '$1$2');
  items = joined.filter(it => it.title.length <= 140);
  // a running head that repeats a nearby heading ("3.2. FIXED-POINT …" over the page) is dropped
  items = items.filter(it => {
    if (!(it.l.relY < 0.15 || it.l.relY > 0.88)) return true;
    const k1 = key(it.title).replace(/\d+$/, '');
    return !items.some(o => o !== it && Math.abs(o.page - it.page) <= 3 && !(o.l.relY < 0.15 || o.l.relY > 0.88) && (() => { const k2 = key(o.title); return k1.length >= 8 && k2.length >= 8 && (k1.startsWith(k2.slice(0, 20)) || k2.startsWith(k1.slice(0, 20))); })());
  });
  // run-in "1) …:" headings only count below a lettered / second-level heading
  { let lastLevel = 0; items = items.filter(it => { if (it.runIn) { if (lastLevel < 2) return false; it.level = Math.max(it.level, lastLevel + 1); return true; } lastLevel = it.level; return true; }); }
  // drop exact duplicates (repeated chapter title in running heads that escaped the margin filter)
  const seen = new Set();
  items = items.filter(it => { const k = it.page + '|' + it.title; if (seen.has(k)) return false; seen.add(k); return true; });
  return { source: 'style', body, items: items.map(({ title, page, top, level }) => ({ title, page, top, level })) };
}

// ------------------------------------------------------------------ public
// rawPages: [{ page, text, box, line, block, size, font, fonts, fontBold?, color, view }]
export function smartToc(rawPages, { mode = 'auto' } = {}) {
  const pages = rawPages.map(pg => ({ page: pg.page, lines: pageLinesFromGlyphs(pg, pg.view) }));
  let res = null;
  if (mode !== 'style') try { res = parsePrintedToc(pages); } catch (e) { res = null; }
  const ty = typographic(pages);
  if (!res || res.items.length < Math.min(5, ty.items.length * 0.5)) res = ty;
  // fix level gaps (1 → 3 becomes 1 → 2)
  let prev = 0;
  for (const it of res.items) { if (it.level > prev + 1) it.level = prev + 1; prev = it.level; }
  return { ...res, items: res.items, tree: nest(res.items), count: res.items.length };
}
export function nest(items) {
  const root = [], stack = [];
  for (const hd of items) {
    const item = { title: hd.title, page: hd.page, top: hd.top != null ? Math.round(hd.top + 6) : null, children: [], open: hd.level === 1, auto: true };
    while (stack.length && stack[stack.length - 1].level >= hd.level) stack.pop();
    (stack.length ? stack[stack.length - 1].item.children : root).push(item);
    stack.push({ level: hd.level, item });
  }
  return root;
}
export function flatten(tree, d = 1, out = []) { for (const it of tree) { out.push({ title: it.title, page: it.page, top: it.top, level: d }); flatten(it.children || [], d + 1, out); } return out; }
