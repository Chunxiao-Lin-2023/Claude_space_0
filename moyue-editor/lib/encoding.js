'use strict';
// Text encoding detection / conversion
const iconv = require('iconv-lite');
const jschardet = require('jschardet');

function countEols(text) {
  let crlf = 0, lf = 0, cr = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c === 13) { if (text.charCodeAt(i + 1) === 10) { crlf++; i++; } else cr++; }
    else if (c === 10) lf++;
  }
  return { crlf, lf, cr };
}

function looksBinary(buf) {
  const n = Math.min(buf.length, 8000);
  if (n === 0) return false;
  let zeros = 0, ctrl = 0;
  for (let i = 0; i < n; i++) {
    const b = buf[i];
    if (b === 0) zeros++;
    else if (b < 7 || (b > 13 && b < 32 && b !== 27)) ctrl++;
  }
  if (zeros === 0) return ctrl / n > 0.1;
  let evenZeros = 0, oddZeros = 0;
  for (let i = 0; i < n; i++) if (buf[i] === 0) (i % 2 ? oddZeros++ : evenZeros++);
  if (oddZeros > n * 0.3 && evenZeros < n * 0.02) return 'utf-16le';
  if (evenZeros > n * 0.3 && oddZeros < n * 0.02) return 'utf-16be';
  return true;
}

function normalizeEnc(enc) {
  if (!enc) return null;
  const e = enc.toLowerCase();
  if (e === 'ascii' || e === 'utf-8' || e === 'utf8') return 'utf-8';
  if (e === 'gb2312' || e === 'gbk' || e === 'gb18030' || e === 'hz-gb-2312') return 'gb18030';
  if (iconv.encodingExists(e)) return e;
  return null;
}

// Score how "CJK-plausible" a decoding is (used to arbitrate GBK vs latin guesses)
function cjkScore(text) {
  let cjk = 0, bad = 0;
  for (const ch of text.slice(0, 20000)) {
    const c = ch.codePointAt(0);
    if (c === 0xfffd) bad += 5;
    else if ((c >= 0x4e00 && c <= 0x9fff) || (c >= 0x3000 && c <= 0x303f) || (c >= 0xff00 && c <= 0xffef)) cjk++;
    else if (c >= 0x80 && c < 0x2000) bad++;
  }
  return cjk - bad;
}

function guessLegacy(buf) {
  const sample = buf.subarray(0, 256 * 1024);
  const det = jschardet.detect(sample);
  let enc = normalizeEnc(det && det.encoding);
  if (!enc || /^(windows-125|iso-8859|maccyrillic|ibm|koi8)/.test(enc) || (det && det.confidence < 0.95)) {
    // compare candidate decodings, prefer Chinese when it reads like Chinese
    const cands = [...new Set([enc, 'gb18030', 'big5'].filter(Boolean))];
    let best = enc || 'gb18030', bestScore = -Infinity;
    for (const c of cands) {
      const s = cjkScore(iconv.decode(sample, c)) + (c === 'gb18030' ? 1 : 0);
      if (s > bestScore) { best = c; bestScore = s; }
    }
    enc = best;
  }
  return enc || 'gb18030';
}

function decodeBuffer(buf, forced) {
  let encoding, bom = false, offset = 0;
  if (forced) {
    encoding = forced;
    if (forced === 'utf-8' && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) { bom = true; offset = 3; }
    if (forced === 'utf-16le' && buf[0] === 0xff && buf[1] === 0xfe) { bom = true; offset = 2; }
    if (forced === 'utf-16be' && buf[0] === 0xfe && buf[1] === 0xff) { bom = true; offset = 2; }
  } else if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) { encoding = 'utf-8'; bom = true; offset = 3; }
  else if (buf[0] === 0xff && buf[1] === 0xfe) { encoding = 'utf-16le'; bom = true; offset = 2; }
  else if (buf[0] === 0xfe && buf[1] === 0xff) { encoding = 'utf-16be'; bom = true; offset = 2; }
  else {
    const bin = looksBinary(buf);
    if (bin === true) return { binary: true };
    if (typeof bin === 'string') encoding = bin;
    else {
      try { new TextDecoder('utf-8', { fatal: true }).decode(buf); encoding = 'utf-8'; }
      catch { encoding = guessLegacy(buf); }
    }
  }
  const body = buf.subarray(offset);
  const text = encoding === 'utf-8' ? body.toString('utf8') : iconv.decode(body, encoding);
  const e = countEols(text);
  const eol = e.crlf > e.lf ? 'CRLF' : 'LF';
  const mixed = (e.crlf > 0) + (e.lf > 0) + (e.cr > 0) > 1;
  return { text, encoding, bom, eol, eolCounts: e, mixedEol: mixed, binary: false };
}

function encodeText(text, encoding, bom) {
  const enc = encoding === 'utf-8-bom' ? 'utf-8' : encoding;
  const wantBom = bom || encoding === 'utf-8-bom';
  let buf = enc === 'utf-8' ? Buffer.from(text, 'utf8') : iconv.encode(text, enc, { addBOM: false });
  if (wantBom) {
    const boms = { 'utf-8': [0xef, 0xbb, 0xbf], 'utf-16le': [0xff, 0xfe], 'utf-16be': [0xfe, 0xff] };
    if (boms[enc]) buf = Buffer.concat([Buffer.from(boms[enc]), buf]);
  }
  return buf;
}

function canEncode(text, encoding) {
  const enc = encoding === 'utf-8-bom' ? 'utf-8' : encoding;
  if (/^utf-/.test(enc)) return true;
  try { return iconv.decode(iconv.encode(text, enc), enc) === text; } catch { return false; }
}

module.exports = { decodeBuffer, encodeText, canEncode, looksBinary, iconv };
