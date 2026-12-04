// PDF engine worker (runs in a worker_thread of the main process so the UI never blocks)
//  • MuPDF  : true redaction, baking annotations/forms, vector SVG pages, structured text, repair,
//             object de-duplication, appearance streams for notes in encrypted files, page labels, attachments
//  • qpdf   : encryption / decryption, linearization, object streams, repair
//  • signing: PKCS#7 detached signatures from .p12/.pfx (@signpdf) and signature verification (node-forge + node:crypto)
import { parentPort } from 'node:worker_threads';
import { createRequire } from 'node:module';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const NM = path.join(ROOT, 'node_modules');
let mupdf = null, qpdfFactory = null;
async function mu() { if (!mupdf) mupdf = await import(toUrl(path.join(NM, 'mupdf', 'dist', 'mupdf.js'))); return mupdf; }
async function qpdf(args, files) {
  if (!qpdfFactory) qpdfFactory = (await import(toUrl(path.join(NM, '@neslinesli93', 'qpdf-wasm', 'dist', 'qpdf.js')))).default;
  const log = [];
  const M = await qpdfFactory({ print: (t) => log.push(t), printErr: (t) => log.push(t), locateFile: (f) => path.join(NM, '@neslinesli93', 'qpdf-wasm', 'dist', f) });
  for (const [name, data] of Object.entries(files)) M.FS.writeFile('/' + name, data);
  let rc;
  try { rc = M.callMain(args); } catch (e) { rc = e && e.status != null ? e.status : 2; log.push(String(e && e.message || e)); }
  let out = null;
  try { out = M.FS.readFile('/out.pdf'); } catch { /* no output */ }
  // qpdf exit code 3 = succeeded with warnings
  if ((rc !== 0 && rc !== 3) || !out) throw new Error('qpdf: ' + (log.filter(Boolean).slice(-3).join(' ') || 'exit ' + rc));
  return { bytes: out, warnings: rc === 3 ? log.filter(Boolean) : [] };
}
function toUrl(p) { return pathToFileURL(p).href; }
const u8 = (b) => (b instanceof Uint8Array ? b : new Uint8Array(b));
function openMu(M, bytes, password) {
  const doc = M.Document.openDocument(u8(bytes), 'application/pdf');
  let level = 1;
  if (doc.needsPassword()) { level = doc.authenticatePassword(password || ''); if (!level) throw new Error('密码错误'); }
  return { doc: doc.asPDF(), level };
}
const save = (doc, opts) => doc.saveToBuffer(opts).asUint8Array().slice();
// PDF user space rect → MuPDF page space
function toFitz(page, [x0, y0, x1, y1]) {
  const [a, b, c, d, e, f] = page.getTransform();
  const pts = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]);
  return [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
}

// documents kept open between calls (per-glyph text queries come page by page)
const openDocs = new Map();
function cachedDoc(M, key, bytes, password) {
  if (bytes) { openDocs.delete(key); const { doc } = openMu(M, bytes, password); openDocs.set(key, doc); while (openDocs.size > 3) openDocs.delete(openDocs.keys().next().value); }
  const d = openDocs.get(key);
  if (!d) throw new Error('NODOC');
  return d;
}

const ops = {
  async openDoc({ key, bytes, password }) { const M = await mu(); cachedDoc(M, key, bytes, password); return { ok: true }; },
  async closeDoc({ key }) { openDocs.delete(key); return { ok: true }; },
  // every glyph of the given pages: text, quad bbox in PDF user space, line / block ids, size, font, fill colour
  async chars({ key, pages }) {
    const M = await mu();
    const doc = cachedDoc(M, key);
    const out = [];
    for (const pi of pages) {
      const page = doc.loadPage(pi);
      const [a, b, c, d, e, f] = page.getTransform();
      const det = a * d - b * c;
      const inv = (X, Y) => [(d * (X - e) - c * (Y - f)) / det, (-b * (X - e) + a * (Y - f)) / det];
      const text = [], box = [], line = [], block = [], size = [], font = [], color = [];
      const fonts = [], fontIdx = new Map(), fontBold = [], fontItalic = [];
      let li = -1, bi = -1;
      const st = page.toStructuredText('preserve-whitespace,preserve-ligatures,dehyphenate');
      st.walk({
        beginTextBlock() { bi++; },
        beginLine() { li++; },
        onChar(ch, origin, fnt, sz, quad, col) {
          const pts = [inv(quad[0], quad[1]), inv(quad[2], quad[3]), inv(quad[4], quad[5]), inv(quad[6], quad[7])];
          const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
          text.push(ch); box.push(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
          line.push(li); block.push(bi); size.push(sz);
          const fname = fnt ? fnt.getName() : '';
          if (!fontIdx.has(fname)) {
            fontIdx.set(fname, fonts.length); fonts.push(fname);
            let b = false, it = false;
            try { b = !!fnt.isBold(); it = !!fnt.isItalic(); } catch { /* flags unavailable */ }
            const bare = fname.replace(/^[A-Z]{6}\+/, '');
            fontBold.push(b || /bold|black|heavy|semibold|demi|medi(um)?\b|cmbx|-bd\b|粗|黑体|simhei/i.test(bare));
            fontItalic.push(it || /italic|oblique|cmti|-it\b/i.test(bare));
          }
          font.push(fontIdx.get(fname));
          const cc = Array.isArray(col) ? col : [0];
          const rgb = cc.length >= 3 ? cc.slice(0, 3) : cc.length === 4 ? [(1 - cc[0]) * (1 - cc[3]), (1 - cc[1]) * (1 - cc[3]), (1 - cc[2]) * (1 - cc[3])] : [cc[0], cc[0], cc[0]];
          color.push(((Math.round(rgb[0] * 255) & 255) << 16) | ((Math.round(rgb[1] * 255) & 255) << 8) | (Math.round(rgb[2] * 255) & 255));
        },
      });
      out.push({ page: pi, text, box: new Float32Array(box), line: new Int32Array(line), block: new Int32Array(block), size: new Float32Array(size), font: new Int32Array(font), color: new Uint32Array(color), fonts, fontBold, fontItalic, view: page.getBounds() });
    }
    return { pages: out };
  },

  // which password was accepted: 1 none needed, 2 user, 4 owner (bitmask)
  async auth({ bytes, password }) {
    const M = await mu();
    const doc = M.Document.openDocument(u8(bytes), 'application/pdf');
    if (!doc.needsPassword()) return { level: 1, encrypted: false };
    const lvl = doc.authenticatePassword(password || '');
    const owner = M.Document.openDocument(u8(bytes), 'application/pdf').authenticatePassword('');
    return { level: lvl, encrypted: true, emptyOwner: !!(owner & 4) };
  },

  // items: [{ page, rects: [[x0,y0,x1,y1]], textOnly }] in PDF user space
  async redact({ bytes, items }) {
    const M = await mu();
    const { doc } = openMu(M, bytes);
    const byPage = new Map();
    for (const it of items) { if (!byPage.has(it.page)) byPage.set(it.page, { text: [], all: [] }); byPage.get(it.page)[it.textOnly ? 'text' : 'all'].push(...it.rects); }
    let n = 0;
    for (const [pi, g] of byPage) {
      const page = doc.loadPage(pi);
      for (const [rects, args] of [[g.text, [false, 0, 0, 0]], [g.all, [false, 2, 1, 0]]]) {
        if (!rects.length) continue;
        for (const r of rects) { const a = page.createAnnotation('Redact'); a.setRect(toFitz(page, r)); a.update(); n++; }
        // black_boxes=false (we draw our own fill), images: pixels / none, line art: remove if covered / none, text: remove
        page.applyRedactions(...args);
      }
    }
    return { bytes: save(doc, 'compress'), count: n };
  },

  async bake({ bytes, annots = true, widgets = true }) {
    const M = await mu();
    const { doc } = openMu(M, bytes);
    doc.bake(annots, widgets);
    return { bytes: save(doc, 'compress') };
  },

  // vector SVG of pages (glyphs as outlines so printing needs no fonts)
  async svg({ bytes, pages, password, annots = true }) {
    const M = await mu();
    const { doc } = openMu(M, bytes, password);
    const out = [];
    for (const i of pages) {
      const page = doc.loadPage(i);
      const buf = new M.Buffer();
      const w = new M.DocumentWriter(buf, 'svg', 'text=path,no-reuse-images');
      const dev = w.beginPage(page.getBounds());
      if (annots) page.run(dev, M.Matrix.identity); else page.runPageContents(dev, M.Matrix.identity);
      w.endPage(); w.close();
      out.push(buf.asString());
    }
    return { svgs: out };
  },

  // structured text: blocks / lines / font info, used for Word/Markdown export, tables and auto bookmarks
  async stext({ bytes, password, pages }) {
    const M = await mu();
    const { doc } = openMu(M, bytes, password);
    const n = doc.countPages();
    const list = pages || [...Array(n).keys()];
    const out = [];
    for (const i of list) {
      const page = doc.loadPage(i);
      const st = page.toStructuredText('preserve-whitespace,preserve-ligatures,preserve-images');
      const j = JSON.parse(st.asJSON());
      out.push({ page: i, width: page.getBounds()[2] - page.getBounds()[0], height: page.getBounds()[3] - page.getBounds()[1], blocks: j.blocks });
    }
    return { pages: out };
  },

  // repair a damaged file: MuPDF rebuilds the xref, qpdf then normalises the structure
  async repair({ bytes, password }) {
    const M = await mu();
    let out, repaired = false, notes = [];
    let pagesFound = 0;
    try {
      const { doc } = openMu(M, bytes, password);
      pagesFound = doc.countPages();
      for (let i = 0; i < doc.countPages(); i++) { try { doc.loadPage(i).toStructuredText(''); } catch (e) { notes.push(`第 ${i + 1} 页：${e.message}`); } }
      repaired = doc.wasRepaired();
      out = save(doc, 'garbage=compact,compress');
    } catch (e) { notes.push('MuPDF: ' + e.message); out = u8(bytes); }
    if (!pagesFound) {
      // MuPDF found nothing: let qpdf try its own reconstruction on the original bytes
      try { const r = await qpdf(['/in.pdf', '/out.pdf'], { 'in.pdf': u8(bytes) }); out = r.bytes; repaired = true; const d2 = M.Document.openDocument(out, 'application/pdf'); pagesFound = d2.countPages(); } catch (e) { notes.push(e.message); }
      if (!pagesFound) throw new Error('文件损坏严重：找不到任何页面（文件可能被截断，页面数据已丢失）');
    } else {
      try { const r = await qpdf(['--object-streams=generate', '/in.pdf', '/out.pdf'], { 'in.pdf': out }); out = r.bytes; notes.push(...r.warnings.slice(0, 5)); }
      catch (e) { notes.push(e.message); }
    }
    return { bytes: out, repaired, notes, pages: pagesFound };
  },

  // optimise: dedupe identical objects, compress streams, object streams, optional linearization
  async optimize({ bytes, dedupe = true, linearize = false, objstm = true }) {
    const M = await mu();
    let out = u8(bytes);
    const before = out.length;
    if (dedupe) { const { doc } = openMu(M, out); const d = save(doc, 'garbage=deduplicate,compress,compress-fonts,compress-images'); if (d.length < out.length || linearize) out = d; }
    if (linearize || objstm) {
      const args = ['--compress-streams=y', '--recompress-flate', '--compression-level=9'];
      if (objstm) args.push('--object-streams=generate');
      if (linearize) args.push('--linearize');
      const q = (await qpdf([...args, '/in.pdf', '/out.pdf'], { 'in.pdf': out })).bytes;
      if (linearize || q.length < out.length) out = q;
    }
    return { bytes: out, before, after: out.length };
  },

  // lossless (Flate / LZW / RLE) photographic images → JPEG; very large ones are also scaled down
  async recompressImages({ bytes, quality = 0.75, maxPx = 2600, minRaw = 60000 }) {
    const M = await mu();
    const { doc } = openMu(M, bytes);
    let changed = 0, saved = 0;
    const n = doc.countObjects();
    for (let i = 1; i < n; i++) {
      let ref;
      try { ref = doc.newIndirect(i); if (!ref.isStream()) continue; } catch { continue; }
      const d = ref.resolve();
      if (d.get('Subtype').asName() !== 'Image' || d.get('ImageMask').asBoolean?.()) continue;
      const filt = String(d.get('Filter'));
      if (/DCT|JPX|JBIG2|CCITT/.test(filt) || d.get('BitsPerComponent').asNumber() !== 8) continue;
      let raw; try { raw = ref.readRawStream(); } catch { continue; }
      if (raw.getLength() < minRaw) continue;
      try {
        let pix = doc.loadImage(ref).toPixmap();
        if (pix.getAlpha()) continue;
        const cs = pix.getColorSpace();
        if (pix.getNumberOfComponents() === 4 || (cs && /CMYK/i.test(cs.getName ? cs.getName() : ''))) pix = pix.convertToColorSpace(M.ColorSpace.DeviceRGB);
        const w = pix.getWidth(), hgt = pix.getHeight();
        const sc = Math.min(1, maxPx / Math.max(w, hgt));
        if (sc < 1) pix = pix.warp([[0, 0], [w, 0], [w, hgt], [0, hgt]], Math.round(w * sc), Math.round(hgt * sc));
        const jpg = pix.asJPEG(Math.round(quality * 100), false);
        // only worth it for photo-like content: line art stays lossless
        if (jpg.getLength() > raw.getLength() * 0.6) continue;
        ref.writeRawStream(jpg);
        d.put('Filter', doc.newName('DCTDecode')); d.delete('DecodeParms');
        d.put('Width', doc.newInteger(pix.getWidth())); d.put('Height', doc.newInteger(pix.getHeight()));
        d.put('ColorSpace', doc.newName(pix.getNumberOfComponents() === 1 ? 'DeviceGray' : 'DeviceRGB')); d.put('BitsPerComponent', doc.newInteger(8));
        d.delete('Decode');
        saved += raw.getLength() - jpg.getLength(); changed++;
      } catch { /* skip this image */ }
    }
    return { bytes: changed ? save(doc, 'compress') : u8(bytes), changed, saved };
  },

  async encrypt({ bytes, password, userPw, ownerPw, perms = {} }) {
    const yn = (v) => (v ? 'y' : 'n');
    const args = [];
    if (password) args.push('--password=' + password);
    args.push('/in.pdf', '/out.pdf', '--encrypt', '--user-password=' + (userPw || ''), '--owner-password=' + (ownerPw || crypto.randomBytes(12).toString('hex')), '--bits=256',
      '--print=' + (perms.print === false ? 'none' : perms.printLow ? 'low' : 'full'), '--modify=' + (perms.modify === false ? 'none' : 'all'),
      '--extract=' + yn(perms.copy !== false), '--annotate=' + yn(perms.annotate !== false), '--form=' + yn(perms.form !== false), '--assemble=' + yn(perms.assemble !== false), '--');
    return { bytes: (await qpdf(args, { 'in.pdf': u8(bytes) })).bytes };
  },
  async decrypt({ bytes, password }) {
    // removing security needs the owner password (or a file whose owner password is empty)
    const a = await ops.auth({ bytes, password });
    if (a.encrypted && !(a.level & 4) && !a.emptyOwner) throw new Error('需要所有者密码（权限密码）才能移除安全设置');
    return { bytes: (await qpdf(['--password=' + (password || ''), '--decrypt', '/in.pdf', '/out.pdf'], { 'in.pdf': u8(bytes) })).bytes };
  },

  // appearance streams for CJK FreeText notes inside an ENCRYPTED file: written as an incremental update so the
  // file keeps its encryption (pdf-lib cannot write encrypted files)
  async encNotesAP({ bytes, password, fontBytes }) {
    const M = await mu();
    const { doc } = openMu(M, bytes, password);
    const font = new M.Font('MoyueCJK', u8(fontBytes));
    let fontRef = null, n = 0;
    for (let i = 0; i < doc.countPages(); i++) {
      const pageObj = doc.findPage(i);
      const annots = pageObj.get('Annots');
      if (!annots || !annots.isArray()) continue;
      for (let k = 0; k < annots.length; k++) {
        const a = annots.get(k);
        if (!a.isDictionary() || a.get('Subtype').asName() !== 'FreeText' || !a.get('AP').isNull()) continue;
        const text = a.get('Contents').isString() ? a.get('Contents').asString() : '';
        if (!text || !/[^\x00-\xff]/.test(text)) continue;
        if (!fontRef) fontRef = doc.addFont(font);
        const r = a.get('Rect'); const R = [0, 1, 2, 3].map(j => r.get(j).asNumber());
        const rw = Math.abs(R[2] - R[0]), rh = Math.abs(R[3] - R[1]);
        const rot = ((a.get('Rotate').isNumber() ? a.get('Rotate').asNumber() : 0) % 360 + 360) % 360;
        const W = rot % 180 ? rh : rw, H = rot % 180 ? rw : rh;
        const da = a.get('DA').isString() ? a.get('DA').asString() : '';
        const size = Number((/([\d.]+)\s+Tf/.exec(da) || [])[1]) || 12;
        const col = (/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+rg/.exec(da) || [0, 0, 0, 0]).slice(1, 4).map(Number);
        const lines = text.split(/\r?\n/);
        const adv = (s) => [...s].reduce((w, ch) => w + font.advanceGlyph(font.encodeCharacter(ch.codePointAt(0)), 0) * size, 0);
        const maxW = Math.max(...lines.map(adv), 1);
        const fs = size * Math.min(1, W / maxW, H / (1.35 * size * lines.length));
        let c = `q BT /F0 ${fs.toFixed(3)} Tf ${col.join(' ')} rg ${(1.35 * fs).toFixed(3)} TL 0 ${(H - fs).toFixed(3)} Td\n`;
        lines.forEach((line, li) => { const hex = [...line].map(ch => font.encodeCharacter(ch.codePointAt(0)).toString(16).padStart(4, '0')).join(''); c += (li ? 'T* ' : '') + `<${hex}> Tj\n`; });
        c += 'ET Q';
        const matrix = { 0: [1, 0, 0, 1, 0, 0], 90: [0, 1, -1, 0, 0, 0], 180: [-1, 0, 0, -1, 0, 0], 270: [0, -1, 1, 0, 0, 0] }[rot];
        const dict = doc.newDictionary();
        dict.put('Type', doc.newName('XObject')); dict.put('Subtype', doc.newName('Form'));
        const bbox = doc.newArray(); [0, 0, W, H].forEach(v => bbox.push(doc.newReal(v))); dict.put('BBox', bbox);
        const mtx = doc.newArray(); matrix.forEach(v => mtx.push(doc.newReal(v))); dict.put('Matrix', mtx);
        const res = doc.newDictionary(); const fd = doc.newDictionary(); fd.put('F0', fontRef); res.put('Font', fd); dict.put('Resources', res);
        const ap = doc.addStream(c, dict);
        const apd = doc.newDictionary(); apd.put('N', ap); a.put('AP', apd);
        n++;
      }
    }
    if (!n) return { bytes: u8(bytes), count: 0 };
    return { bytes: save(doc, doc.canBeSavedIncrementally() ? 'incremental' : 'compress'), count: n };
  },

  async setPageLabels({ bytes, ranges }) {
    const M = await mu();
    const { doc } = openMu(M, bytes);
    for (let i = doc.countPages() - 1; i >= 0; i--) { try { doc.deletePageLabels(i); } catch { /* none */ } }
    for (const r of ranges) doc.setPageLabels(r.start, r.style || 'D', r.prefix || '', r.first || 1);
    return { bytes: save(doc, 'compress') };
  },

  async addAttachment({ bytes, name, mime, data }) {
    const M = await mu();
    const { doc } = openMu(M, bytes);
    const fs = doc.addEmbeddedFile(name, mime || 'application/octet-stream', u8(data), new Date(), new Date(), true);
    doc.insertEmbeddedFile(name, fs);
    return { bytes: save(doc, 'compress') };
  },
  async deleteAttachment({ bytes, name }) {
    const M = await mu();
    const { doc } = openMu(M, bytes);
    doc.deleteEmbeddedFile(name);
    return { bytes: save(doc, 'compress') };
  },

  // ---- digital signatures
  async sign({ bytes, p12, passphrase, reason, location, name, contactInfo, page = 0, rect = [0, 0, 0, 0] }) {
    const { PDFDocument } = require(path.join(NM, 'pdf-lib'));
    const { pdflibAddPlaceholder } = require(path.join(NM, '@signpdf', 'placeholder-pdf-lib'));
    const { P12Signer } = require(path.join(NM, '@signpdf', 'signer-p12'));
    const signpdf = require(path.join(NM, '@signpdf', 'signpdf')).default;
    const signer = new P12Signer(Buffer.from(u8(p12)), { passphrase: passphrase || '' });
    const pdfDoc = await PDFDocument.load(u8(bytes), { updateMetadata: false });
    pdflibAddPlaceholder({ pdfDoc, pdfPage: pdfDoc.getPage(page), reason: reason || '', location: location || '', name: name || '', contactInfo: contactInfo || '', signatureLength: 16384, widgetRect: rect, appName: '墨阅编辑器' });
    const withPh = Buffer.from(await pdfDoc.save({ useObjectStreams: false }));
    const signed = await signpdf.sign(withPh, signer);
    return { bytes: new Uint8Array(signed) };
  },

  async verify({ bytes }) {
    const forge = require(path.join(NM, 'node-forge'));
    const buf = Buffer.from(u8(bytes));
    const latin = buf.toString('latin1');
    const out = [];
    const re = /\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g;
    let m;
    while ((m = re.exec(latin))) {
      const [a, b, c, d] = m.slice(1, 5).map(Number);
      const res = { byteRange: [a, b, c, d], coversWholeFile: c + d === buf.length, ok: false, problems: [] };
      try {
        // the signature contents sit between the two byte ranges: <hex>
        const hex = latin.slice(a + b, c).replace(/[<>\s]/g, '').replace(/(00)+$/, '');
        const der = Buffer.from(hex.length % 2 ? hex + '0' : hex, 'hex');
        const asn = forge.asn1.fromDer(forge.util.createBuffer(der.toString('binary')));
        const p7 = forge.pkcs7.messageFromAsn1(asn);
        const signerInfo = p7.rawCapture.signerInfos[0];
        const kids = signerInfo.value;
        const digestAlgOid = forge.asn1.derToOid(kids[2].value[0].value);
        const hashName = { '2.16.840.1.101.3.4.2.1': 'sha256', '2.16.840.1.101.3.4.2.2': 'sha384', '2.16.840.1.101.3.4.2.3': 'sha512', '1.3.14.3.2.26': 'sha1' }[digestAlgOid] || 'sha256';
        const signed = Buffer.concat([buf.subarray(a, a + b), buf.subarray(c, c + d)]);
        const digest = crypto.createHash(hashName).update(signed).digest();
        const attrsNode = kids.find(k => k.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && k.type === 0);
        const sigNode = kids.find((k, i) => i > 2 && k.type === forge.asn1.Type.OCTETSTRING && k.tagClass === forge.asn1.Class.UNIVERSAL);
        let signedData = signed, attrDigestOk = null;
        if (attrsNode) {
          for (const attr of attrsNode.value) {
            const oid = forge.asn1.derToOid(attr.value[0].value);
            const val = attr.value[1].value[0];
            if (oid === '1.2.840.113549.1.9.4') attrDigestOk = Buffer.from(val.value, 'binary').equals(digest);
            if (oid === '1.2.840.113549.1.9.5') { try { res.signingTime = (val.type === forge.asn1.Type.UTCTIME ? forge.asn1.utcTimeToDate(val.value) : forge.asn1.generalizedTimeToDate(val.value)).toISOString(); } catch { /* ignore */ } }
          }
          const attrDer = forge.asn1.toDer(attrsNode).getBytes();
          signedData = Buffer.from('\x31' + attrDer.slice(1), 'binary');
        }
        const sig = Buffer.from(sigNode.value, 'binary');
        const certs = (p7.rawCapture.certificates ? p7.rawCapture.certificates.value : []).map(cn => new crypto.X509Certificate(Buffer.from(forge.asn1.toDer(cn).getBytes(), 'binary')));
        let signerCert = null;
        for (const cert of certs) { try { if (crypto.verify(hashName, signedData, cert.publicKey, sig)) { signerCert = cert; break; } } catch { /* try next */ } }
        res.digestOk = attrDigestOk !== false;
        res.signatureOk = !!signerCert;
        if (signerCert) {
          res.signer = signerCert.subject.replace(/\n/g, ', ');
          res.issuer = signerCert.issuer.replace(/\n/g, ', ');
          res.validFrom = signerCert.validFrom; res.validTo = signerCert.validTo;
          res.selfSigned = signerCert.subject === signerCert.issuer;
          const t = res.signingTime ? new Date(res.signingTime) : new Date();
          if (t < new Date(signerCert.validFrom) || t > new Date(signerCert.validTo)) res.problems.push('签名时间不在证书有效期内');
        } else res.problems.push('签名值与证书不匹配');
        if (attrDigestOk === false) res.problems.push('文档摘要不匹配：签名覆盖的内容已被改动');
        if (!res.coversWholeFile) res.problems.push('签名之后文件又有增量修改（可能是批注或另一个签名）');
        res.ok = res.digestOk && res.signatureOk;
      } catch (e) { res.problems.push('无法解析签名：' + e.message); }
      out.push(res);
    }
    return { signatures: out };
  },
};

parentPort.on('message', async ({ id, op, args }) => {
  try {
    if (!ops[op]) throw new Error('unknown op ' + op);
    const result = await ops[op](args || {});
    const transfer = [];
    if (result && result.bytes && result.bytes.buffer) transfer.push(result.bytes.buffer);
    parentPort.postMessage({ id, ok: true, result }, transfer);
  } catch (e) {
    parentPort.postMessage({ id, ok: false, error: e && e.message ? e.message : String(e) });
  }
});
