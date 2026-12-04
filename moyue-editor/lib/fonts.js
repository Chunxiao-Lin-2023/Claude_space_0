'use strict';
// System font discovery (reads only the 'name' table, cached) + HarfBuzz subsetting for PDF embedding
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');

function fontDirs() {
  if (process.platform === 'win32') {
    const d = [path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts')];
    if (process.env.LOCALAPPDATA) d.push(path.join(process.env.LOCALAPPDATA, 'Microsoft', 'Windows', 'Fonts'));
    return d;
  }
  if (process.platform === 'darwin') return ['/System/Library/Fonts', '/Library/Fonts', path.join(os.homedir(), 'Library/Fonts')];
  return ['/usr/share/fonts', '/usr/local/share/fonts', path.join(os.homedir(), '.fonts'), path.join(os.homedir(), '.local/share/fonts')];
}

async function listFontFiles() {
  const out = [];
  const walk = async (d, depth) => {
    let ents; try { ents = await fsp.readdir(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      if (e.isDirectory() && depth < 5) await walk(p, depth + 1);
      else if (/\.(ttf|otf|ttc)$/i.test(e.name)) out.push(p);
    }
  };
  for (const d of fontDirs()) await walk(d, 0);
  return out;
}

const decodeName = (buf, platform) => (platform === 3 || platform === 0)
  ? Buffer.from(buf).swap16().toString('utf16le') : buf.toString('latin1');

async function readFontInfo(file) {
  const fh = await fsp.open(file, 'r');
  try {
    const rd = async (len, pos) => { const b = Buffer.alloc(len); const { bytesRead } = await fh.read(b, 0, len, pos); return b.subarray(0, bytesRead); };
    let base = 0;
    let head = await rd(12, 0);
    if (head.toString('latin1', 0, 4) === 'ttcf') { base = (await rd(4, 12)).readUInt32BE(0); head = await rd(12, base); }
    const n = head.readUInt16BE(4);
    const dir = await rd(n * 16, base + 12);
    let nameOff = -1, nameLen = 0, cff = false, cmapOff = -1, cmapLen = 0;
    for (let i = 0; i < n; i++) {
      const tag = dir.toString('latin1', i * 16, i * 16 + 4);
      if (tag === 'name') { nameOff = dir.readUInt32BE(i * 16 + 8); nameLen = dir.readUInt32BE(i * 16 + 12); }
      if (tag === 'CFF ' || tag === 'CFF2') cff = true;
      if (tag === 'cmap') { cmapOff = dir.readUInt32BE(i * 16 + 8); cmapLen = dir.readUInt32BE(i * 16 + 12); }
    }
    if (nameOff < 0) return null;
    const nb = await rd(Math.min(nameLen, 1 << 20), nameOff);
    const count = nb.readUInt16BE(2), strOff = nb.readUInt16BE(4);
    const names = {};
    for (let i = 0; i < count; i++) {
      const r = 6 + i * 12;
      if (r + 12 > nb.length) break;
      const platform = nb.readUInt16BE(r), lang = nb.readUInt16BE(r + 4), id = nb.readUInt16BE(r + 6);
      const len = nb.readUInt16BE(r + 8), off = nb.readUInt16BE(r + 10);
      if (![1, 2, 4, 16, 17].includes(id)) continue;
      const s = decodeName(nb.subarray(strOff + off, strOff + off + len), platform);
      const zh = platform === 3 && [0x0804, 0x0404, 0x0c04, 0x1004].includes(lang);
      const en = platform === 3 && lang === 0x0409;
      const key = `${id}_${zh ? 'zh' : en ? 'en' : 'x'}`;
      if (!names[key]) names[key] = s;
    }
    const pick = (id) => names[`${id}_zh`] || names[`${id}_en`] || names[`${id}_x`];
    const family = pick(16) || pick(1);
    const style = pick(17) || pick(2) || 'Regular';
    const zhName = names['16_zh'] || names['1_zh'] || null;
    // rough CJK coverage test: a Chinese family name, or a big cmap
    const cjk = !!zhName || cmapLen > 60000;
    return family ? { family, style, zhName, cjk, cff } : null;
  } finally { await fh.close(); }
}

let cache = null, cacheFile = null;
function initFontCache(userData) { cacheFile = path.join(userData, 'fontcache.json'); }
async function listFonts() {
  if (!cache) { try { cache = JSON.parse(await fsp.readFile(cacheFile, 'utf8')); } catch { cache = {}; } }
  const files = await listFontFiles();
  const out = [];
  let changed = false;
  for (const f of files) {
    let st; try { st = await fsp.stat(f); } catch { continue; }
    const key = f + '|' + Math.round(st.mtimeMs) + '|' + st.size;
    let info = cache[key];
    if (info === undefined) { try { info = await readFontInfo(f); } catch { info = null; } cache[key] = info; changed = true; }
    if (info) out.push({ path: f, ...info });
  }
  if (changed) fsp.writeFile(cacheFile, JSON.stringify(cache)).catch(() => {});
  // one entry per family+style, Chinese fonts first, regular styles first
  const seen = new Set();
  const isRegular = (s) => /^(regular|normal|book|roman|常规)$/i.test(s);
  return out
    .map(f => ({ ...f, label: (f.zhName || f.family) + (isRegular(f.style) ? '' : ' ' + f.style) }))
    .filter(f => { if (seen.has(f.label)) return false; seen.add(f.label); return true; })
    .sort((a, b) => (b.cjk - a.cjk) || (isRegular(b.style) - isRegular(a.style)) || a.label.localeCompare(b.label, 'zh-CN'));
}

// Pull one face out of a .ttc collection into a standalone sfnt
function extractTtcFace(buf, index = 0) {
  if (buf.toString('latin1', 0, 4) !== 'ttcf') return buf;
  const num = buf.readUInt32BE(8);
  const off = buf.readUInt32BE(12 + 4 * Math.min(index, num - 1));
  const numTables = buf.readUInt16BE(off + 4);
  const tables = [];
  for (let i = 0; i < numTables; i++) {
    const r = off + 12 + i * 16;
    tables.push({ tag: buf.toString('latin1', r, r + 4), sum: buf.readUInt32BE(r + 4), off: buf.readUInt32BE(r + 8), len: buf.readUInt32BE(r + 12) });
  }
  const headerLen = 12 + numTables * 16;
  let size = headerLen;
  for (const t of tables) size += (t.len + 3) & ~3;
  const out = Buffer.alloc(size);
  buf.copy(out, 0, off, off + 12);
  let pos = headerLen;
  tables.forEach((t, i) => {
    const r = 12 + i * 16;
    out.write(t.tag, r, 'latin1'); out.writeUInt32BE(t.sum, r + 4); out.writeUInt32BE(pos, r + 8); out.writeUInt32BE(t.len, r + 12);
    buf.copy(out, pos, t.off, t.off + t.len);
    pos += (t.len + 3) & ~3;
  });
  return out;
}

const bufCache = new Map();
async function loadFontBuffer(p) {
  if (bufCache.has(p)) return bufCache.get(p);
  if (!p || !fs.existsSync(p)) throw new Error('找不到字体文件：' + p);
  const buf = extractTtcFace(await fsp.readFile(p), 0);
  if (bufCache.size > 3) bufCache.delete(bufCache.keys().next().value);
  bufCache.set(p, buf);
  return buf;
}
let subsetFontFn = null;
async function subsetFont(p, text) {
  if (!subsetFontFn) subsetFontFn = require('subset-font');
  const buf = await loadFontBuffer(p);
  const chars = [...new Set([...String(text) + ' A0'])].join('');
  return subsetFontFn(buf, chars, { targetFormat: 'truetype', noLayoutClosure: true });
}

module.exports = { listFonts, subsetFont, initFontCache, loadFontBuffer };
