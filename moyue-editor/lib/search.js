'use strict';
// Find / replace in files, and chunked access to very large text files
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { decodeBuffer, encodeText } = require('./encoding');
const { writeAtomic } = require('./fsutil');

const SKIP_DIRS = new Set(['.git', 'node_modules', '.svn', '.hg', '__pycache__', '.Xil', '.cache', '$RECYCLE.BIN', 'System Volume Information']);
const BIN_EXT = /\.(pdf|png|jpe?g|gif|bmp|ico|webp|zip|7z|rar|gz|tgz|xz|exe|dll|so|o|a|lib|obj|bit|bin|elf|dcp|wdb|xsa|hdf|mp4|mp3|wav|flac|docx|xlsx|pptx|doc|xls|ppt|ttf|otf|ttc|woff2?|class|jar|pyc|npy|npz|mat|h5)$/i;

function globToRegex(glob) {
  const parts = String(glob || '').split(/[,;]\s*/).map(s => s.trim()).filter(Boolean);
  if (!parts.length) return null;
  const re = parts.map(g => '^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/\\\\]*').replace(/\?/g, '.').replace(/\u0000/g, '.*') + '$');
  return new RegExp(re.join('|'), 'i');
}

function buildRegex(q) {
  let src = q.regex ? q.query : q.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (q.wholeWord) src = `(?<![\\w])${src}(?![\\w])`;
  return new RegExp(src, 'g' + (q.caseSensitive ? '' : 'i') + 'u');
}

async function* walk(root, include, exclude, ignore, listing = false) {
  const stack = [root];
  while (stack.length) {
    const d = stack.pop();
    let ents; try { ents = await fsp.readdir(d, { withFileTypes: true }); } catch { continue; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      const rel = path.relative(root, p).replace(/\\/g, '/');
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !(ignore && ignore(rel + '/'))) stack.push(p); continue; }
      if (!e.isFile() || (!listing && BIN_EXT.test(e.name))) continue;
      if (ignore && ignore(rel)) continue;
      if (include && !include.test(e.name) && !include.test(rel)) continue;
      if (exclude && (exclude.test(e.name) || exclude.test(rel))) continue;
      yield p;
    }
  }
}

async function readDecoded(p) {
  const st = await fsp.stat(p);
  if (st.size > 8 * 1024 * 1024) return null;
  const buf = await fsp.readFile(p);
  const r = decodeBuffer(buf);
  return r.binary ? null : r;
}

async function findInFiles(q, ignore) {
  const re = buildRegex(q);
  const include = globToRegex(q.include), exclude = globToRegex(q.exclude);
  const results = [];
  let total = 0, files = 0;
  const max = q.maxResults || 5000;
  for await (const p of walk(q.root, include, exclude, ignore)) {
    files++;
    const r = await readDecoded(p).catch(() => null);
    if (!r) continue;
    const lines = r.text.split(/\r\n|\r|\n/);
    const matches = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line))) {
        if (m[0] === '') { re.lastIndex++; continue; }
        matches.push({ line: i + 1, col: m.index + 1, len: m[0].length, text: line.length > 300 ? line.slice(Math.max(0, m.index - 80), m.index + 200) : line, offset: line.length > 300 ? Math.max(0, m.index - 80) : 0 });
        if (++total >= max) break;
      }
      if (total >= max) break;
    }
    if (matches.length) results.push({ path: p, matches });
    if (total >= max) break;
  }
  return { results, total, files, truncated: total >= max };
}

async function replaceInFiles(q, paths) {
  const re = buildRegex(q);
  let changedFiles = 0, count = 0;
  for (const p of paths) {
    const r = await readDecoded(p).catch(() => null);
    if (!r) continue;
    let n = 0;
    const out = r.text.replace(re, (...args) => { n++; return q.regex ? args[0].replace(new RegExp(re.source, re.flags.replace('g', '')), q.replacement) : q.replacement; });
    if (!n) continue;
    await writeAtomic(p, encodeText(out, r.encoding, r.bom));
    changedFiles++; count += n;
  }
  return { changedFiles, count };
}

// ---- very large files: read windows of text aligned to line boundaries ----
async function readChunk(p, offset, length, encoding) {
  const fh = await fsp.open(p, 'r');
  try {
    const st = await fh.stat();
    const start = Math.max(0, Math.min(offset, st.size));
    const want = Math.min(length + 8192, st.size - start);
    const buf = Buffer.alloc(want);
    await fh.read(buf, 0, want, start);
    let s = 0;
    if (start > 0) { const nl = buf.indexOf(10); s = nl >= 0 && nl < 8192 ? nl + 1 : 0; }
    let e = Math.min(buf.length, s + length);
    if (start + e < st.size) { const nl = buf.lastIndexOf(10, e); if (nl > s) e = nl + 1; }
    const slice = buf.subarray(s, e);
    const enc = encoding || 'utf-8';
    const text = enc === 'utf-8' ? slice.toString('utf8') : require('iconv-lite').decode(slice, enc);
    return { text, start: start + s, end: start + e, size: st.size };
  } finally { await fh.close(); }
}

async function searchLarge(p, q, maxHits = 2000) {
  const re = buildRegex(q);
  const hits = [];
  const fh = await fsp.open(p, 'r');
  try {
    const st = await fh.stat();
    const CH = 4 * 1024 * 1024;
    let pos = 0, carry = Buffer.alloc(0), lineNo = 1, base = 0;
    while (pos < st.size && hits.length < maxHits) {
      const buf = Buffer.alloc(Math.min(CH, st.size - pos));
      await fh.read(buf, 0, buf.length, pos);
      pos += buf.length;
      const all = Buffer.concat([carry, buf]);
      const end = pos >= st.size ? all.length : all.lastIndexOf(10) + 1;
      const part = all.subarray(0, end);
      carry = all.subarray(end);
      let text = part.toString('utf8');
      if (text.endsWith('\n')) text = text.slice(0, -1);
      let off = base;
      for (const line of text.split('\n')) {
        re.lastIndex = 0;
        if (re.test(line)) { hits.push({ line: lineNo, offset: off, text: line.slice(0, 400) }); if (hits.length >= maxHits) break; }
        off += Buffer.byteLength(line, 'utf8') + 1;
        lineNo++;
      }
      base += part.length;
    }
    return { hits, size: st.size };
  } finally { await fh.close(); }
}

async function listFiles(root, max = 20000, ignore) {
  const out = [];
  for await (const p of walk(root, null, null, ignore, true)) { out.push(p); if (out.length >= max) break; }
  return out;
}

module.exports = { listFiles, findInFiles, replaceInFiles, readChunk, searchLarge, globToRegex };
