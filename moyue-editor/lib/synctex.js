// SyncTeX: jump between LaTeX source lines and positions in the compiled PDF.
// Reads <name>.synctex.gz (or .synctex) written by TeX engines with -synctex=1 / Tectonic --synctex.
// Coordinates: synctex units → PDF big points via unit / 65781.76 (= 65536 sp/pt × 72.27/72); y counts down from the page top.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const cache = new Map(); // synctex file → { mtime, data }

function synctexFileFor(pdf) {
  const base = pdf.replace(/\.pdf$/i, '');
  for (const f of [base + '.synctex.gz', base + '.synctex']) if (fs.existsSync(f)) return f;
  return null;
}

function parse(text, baseDir) {
  const inputs = new Map();   // tag → absolute path
  const pages = new Map();    // page → [records]
  let unit = 1, xoff = 0, yoff = 0, mag = 1000;
  let page = 0, recs = null, stack = [];
  const lines = text.split('\n');
  for (const ln of lines) {
    if (!ln) continue;
    const c = ln[0];
    if (c === 'I' && ln.startsWith('Input:')) {
      const m = /^Input:(\d+):(.*)$/.exec(ln);
      if (m) { let p = m[2].trim(); if (!path.isAbsolute(p)) p = path.resolve(baseDir, p); inputs.set(Number(m[1]), path.normalize(p)); }
      continue;
    }
    if (c === 'U' && ln.startsWith('Unit:')) { unit = Number(ln.slice(5)) || 1; continue; }
    if (c === 'X' && ln.startsWith('X Offset:')) { xoff = Number(ln.slice(9)) || 0; continue; }
    if (c === 'Y' && ln.startsWith('Y Offset:')) { yoff = Number(ln.slice(9)) || 0; continue; }
    if (c === 'M' && ln.startsWith('Magnification:')) { mag = Number(ln.slice(14)) || 1000; continue; }
    if (c === '{') { page = Number(ln.slice(1)); recs = []; stack = []; pages.set(page, recs); continue; }
    if (c === '}') { recs = null; continue; }
    if (!recs) continue;
    if (c === ']' || c === ')') { stack.pop(); continue; }
    // [ ( h v : boxes with size;  x k g $ : points (kern / glue / math)
    const m = /^([[(hvxkg$])(\d+),(\d+)(?:,-?\d+)?:(-?\d+),(-?\d+)(?::(-?\d+)(?:,(-?\d+),(-?\d+))?)?/.exec(ln);
    if (!m) continue;
    const r = { t: m[1], tag: Number(m[2]), line: Number(m[3]), x: Number(m[4]), y: Number(m[5]), w: m[6] != null ? Number(m[6]) : 0, h: m[7] != null ? Number(m[7]) : 0, d: m[8] != null ? Number(m[8]) : 0, parent: stack[stack.length - 1] || null };
    recs.push(r);
    if (r.t === '[' || r.t === '(') stack.push(r);
  }
  const k = unit * (mag / 1000) / 65781.76;
  const ox = xoff / 65781.76, oy = yoff / 65781.76;
  for (const list of pages.values()) for (const r of list) { r.x = r.x * k + ox; r.y = r.y * k + oy; r.w *= k; r.h *= k; r.d *= k; }
  return { inputs, pages };
}

function load(pdf) {
  const f = synctexFileFor(pdf);
  if (!f) throw new Error('没有找到 SyncTeX 文件（需要用 -synctex=1 编译，“阅”的编译会自动打开）');
  const mtime = fs.statSync(f).mtimeMs;
  const c = cache.get(f);
  if (c && c.mtime === mtime) return c.data;
  let buf = fs.readFileSync(f);
  if (f.endsWith('.gz')) buf = zlib.gunzipSync(buf);
  const data = parse(buf.toString('utf8'), path.dirname(pdf));
  cache.set(f, { mtime, data });
  return data;
}

const samePath = (a, b) => (process.platform === 'win32' || process.platform === 'darwin' ? a.toLowerCase() === b.toLowerCase() : a === b);
function tagFor(data, file) {
  const want = path.normalize(path.resolve(file));
  for (const [tag, p] of data.inputs) if (samePath(p, want)) return tag;
  // fall back to the file name (paths written differently, e.g. through a symlink)
  const base = path.basename(want).toLowerCase();
  for (const [tag, p] of data.inputs) if (path.basename(p).toLowerCase() === base) return tag;
  return null;
}

// source line → boxes on a page: { page, rects:[{x,y,w,h}] } (y from the top of the page, PDF points)
function forward(pdf, file, line) {
  const data = load(pdf);
  const tag = tagFor(data, file);
  if (tag == null) throw new Error('PDF 里没有这个文件的位置信息：' + path.basename(file));
  // nearest line at or after the requested one (blank lines / comments have no boxes), then before
  let best = null;
  for (const [page, recs] of data.pages) for (const r of recs) {
    if (r.tag !== tag) continue;
    const dist = r.line >= line ? r.line - line : (line - r.line) * 2 + 0.5;
    if (!best || dist < best.dist) best = { dist, line: r.line, page };
  }
  if (!best) throw new Error('这一行在 PDF 里没有对应位置');
  const page = best.page, rects = [], seen = new Set();
  const box = (b) => { if (!seen.has(b)) { seen.add(b); rects.push({ x: b.x, y: b.y - b.h, w: b.w, h: Math.max(4, b.h + b.d) }); } };
  for (const r of data.pages.get(page)) {
    if (r.tag !== tag || r.line !== best.line) continue;
    if ((r.t === '(' || r.t === 'h') && r.w > 0.5 && r.h + r.d > 0.5) { box(r); continue; }
    // a point (glyph run / kern / glue / math): use the line box around it
    let p = r.parent;
    while (p && p.t !== '(') p = p.parent;
    if (p && p.w > 0.5) box(p); else rects.push({ x: r.x, y: r.y - 10, w: Math.max(8, r.w || 20), h: 12 });
  }
  // merge boxes of the same baseline into lines
  rects.sort((a, b) => a.y - b.y || a.x - b.x);
  const merged = [];
  for (const r of rects) {
    const m = merged.find(q => Math.abs(q.y - r.y) < 2 && Math.abs(q.h - r.h) < 4);
    if (m) { const x1 = Math.max(m.x + m.w, r.x + r.w); m.x = Math.min(m.x, r.x); m.w = x1 - m.x; } else merged.push({ ...r });
  }
  return { page, line: best.line, rects: merged.slice(0, 12) };
}

// position on a page (x, y from the top, PDF points) → { file, line }
function inverse(pdf, page, x, y) {
  const data = load(pdf);
  const recs = data.pages.get(page);
  if (!recs || !recs.length) throw new Error('这一页没有位置信息');
  const inBox = (r, slack = 1) => x >= r.x - slack && x <= r.x + r.w + slack && y >= r.y - r.h - slack && y <= r.y + r.d + slack;
  const depth = (r) => { let n = 0; for (let p = r.parent; p; p = p.parent) n++; return n; };
  // 1. the innermost horizontal box (a typeset line) under the pointer; otherwise the nearest one
  let target = null, bestD = -1, bestDist = Infinity;
  for (const r of recs) {
    if (r.t !== '(') continue;
    if (inBox(r)) { const d = depth(r); if (d > bestD || (d === bestD && r.w < target.w)) { bestD = d; target = r; } }
  }
  if (!target) for (const r of recs) {
    if (r.t !== '(' || r.w < 1) continue;
    const dx = Math.max(r.x - x, 0, x - r.x - r.w), dy = Math.max(r.y - r.h - y, 0, y - r.y - r.d);
    const dist = dy * 4 + dx;
    if (dist < bestDist) { bestDist = dist; target = r; }
  }
  // 2. inside that line, the record whose x is closest to the pointer (left of it preferred)
  let best = null, bd = Infinity;
  for (const r of recs) {
    if (!data.inputs.has(r.tag)) continue;
    let p = r.parent; while (p && p !== target) p = p.parent;
    if (target && p !== target && r !== target) continue;
    const dist = r.x <= x ? x - r.x : (r.x - x) * 3;
    if (dist < bd) { bd = dist; best = r; }
  }
  if (!best && target && data.inputs.has(target.tag)) best = target;
  if (!best) throw new Error('这里没有对应的源码');
  return { file: data.inputs.get(best.tag), line: best.line };
}

module.exports = { forward, inverse, synctexFileFor };
