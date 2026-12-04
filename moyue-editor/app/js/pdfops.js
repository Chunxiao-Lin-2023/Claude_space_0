// PDF file-level operations on top of pdf-lib: outlines (bookmarks), overlay objects, compression, PDF/A, OCR text layer
let L; // pdf-lib module
export function setPdfLib(lib) { L = lib; }

// ---------------------------------------------------------------- outlines
// model: [{ title, page (0-based), open, children: [...] }]
export async function readOutline(pdfDoc) {
  let raw = null;
  try { raw = await pdfDoc.getOutline(); } catch { /* none */ }
  if (!raw) return [];
  const resolve = async (dest) => {
    try {
      if (typeof dest === 'string') dest = await pdfDoc.getDestination(dest);
      if (!Array.isArray(dest)) return {};
      const ref = dest[0];
      const top = dest[1] && dest[1].name === 'XYZ' && typeof dest[3] === 'number' ? dest[3] : dest[1] && /^FitB?H$/.test(dest[1].name) && typeof dest[2] === 'number' ? dest[2] : null;
      if (ref && typeof ref === 'object') return { page: await pdfDoc.getPageIndex(ref), top };
      if (Number.isInteger(ref)) return { page: ref, top };
    } catch { /* broken dest */ }
    return {};
  };
  const walk = async (items) => {
    const out = [];
    for (const it of items) { const d = it.dest ? await resolve(it.dest) : {}; out.push({ title: it.title || '', page: d.page ?? null, top: d.top ?? null, url: it.url || null, bold: it.bold, italic: it.italic, open: !!(it.count && it.count > 0), children: await walk(it.items || []) }); }
    return out;
  };
  return walk(raw);
}

// replace the document outline with `items`
export function writeOutline(doc, items) {
  const { PDFName, PDFNumber, PDFHexString, PDFNull } = L;
  const ctx = doc.context;
  const pages = doc.getPages();
  const catalog = doc.catalog;
  const clean = (list) => list.filter(it => (it.page != null && pages[it.page]) || it.url || (it.children && it.children.length));
  const top = clean(items);
  if (!top.length) { catalog.delete(PDFName.of('Outlines')); return; }
  const rootRef = ctx.nextRef();
  const build = (list, parentRef) => {
    const refs = list.map(() => ctx.nextRef());
    let total = 0;
    list.forEach((it, i) => {
      const kids = clean(it.children || []);
      const d = ctx.obj({});
      d.set(PDFName.of('Title'), PDFHexString.fromText(it.title || '无标题'));
      d.set(PDFName.of('Parent'), parentRef);
      if (i > 0) d.set(PDFName.of('Prev'), refs[i - 1]);
      if (i < list.length - 1) d.set(PDFName.of('Next'), refs[i + 1]);
      if (it.page != null && pages[it.page]) d.set(PDFName.of('Dest'), ctx.obj([pages[it.page].ref, PDFName.of('XYZ'), PDFNull, it.top != null ? PDFNumber.of(Math.round(it.top)) : PDFNull, PDFNull]));
      else if (it.url) d.set(PDFName.of('A'), ctx.obj({ S: 'URI', URI: L.PDFString.of(it.url) }));
      if (it.bold || it.italic) d.set(PDFName.of('F'), PDFNumber.of((it.italic ? 1 : 0) | (it.bold ? 2 : 0)));
      if (kids.length) {
        const sub = build(kids, refs[i]);
        d.set(PDFName.of('First'), sub.first); d.set(PDFName.of('Last'), sub.last);
        d.set(PDFName.of('Count'), PDFNumber.of(it.open ? sub.count : -sub.count));
        if (it.open) total += sub.count;
      }
      ctx.assign(refs[i], d);
      total++;
    });
    return { first: refs[0], last: refs[refs.length - 1], count: total };
  };
  const r = build(top, rootRef);
  ctx.assign(rootRef, ctx.obj({ Type: 'Outlines', First: r.first, Last: r.last, Count: r.count }));
  catalog.set(PDFName.of('Outlines'), rootRef);
}
export function remapOutline(items, map) {
  const out = [];
  for (const it of items) {
    const kids = remapOutline(it.children || [], map);
    const p = it.page == null ? null : map(it.page);
    if (p == null || p < 0) { out.push(...kids); continue; }
    out.push({ ...it, page: p, children: kids });
  }
  return out;
}
export const countOutline = (items) => items.reduce((n, it) => n + 1 + countOutline(it.children || []), 0);

// ---------------------------------------------------------------- overlay objects → page content
// obj: { type:'text'|'cover'|'image', page, x, y, w, h (PDF user space, y up), rot, text, size, color, font, bold, align, lh, dataUrl }
function hex(c) { const n = parseInt(String(c || '#000').replace('#', ''), 16); return L.rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }
export function wrapLines(text, font, size, maxW) {
  const out = [];
  for (const para of String(text).replace(/\r/g, '').split('\n')) {
    if (!maxW || font.widthOfTextAtSize(para, size) <= maxW) { out.push(para); continue; }
    let line = '';
    const tokens = para.match(/[A-Za-z0-9_\-.,;:!?'"()\[\]{}@#$%^&*+=/\\|<>~`]+\s*|\s+|./gsu) || [];
    for (const tk of tokens) {
      if (font.widthOfTextAtSize(line + tk, size) <= maxW || !line) {
        if (!line && font.widthOfTextAtSize(tk, size) > maxW && tk.length > 1) {
          for (const ch of tk) { if (font.widthOfTextAtSize(line + ch, size) > maxW && line) { out.push(line); line = ''; } line += ch; }
        } else line += tk;
      } else { out.push(line.replace(/\s+$/, '')); line = tk.replace(/^\s+/, ''); }
    }
    out.push(line);
  }
  return out;
}
// viewportAt(pageIndex, rotation) → pdf.js viewport at scale 1; fontFor(doc, fontPath, text) → embedded PDFFont
export async function applyObjects(doc, objects, { viewportAt, fontFor }) {
  const { degrees, pushGraphicsState, popGraphicsState, setTextRenderingMode, TextRenderingMode, setLineWidth, setStrokingRgbColor } = L;
  const fonts = new Map();
  for (const o of objects) {
    const page = doc.getPage(o.page);
    if (!page) continue;
    if (o.type === 'cover') {
      page.drawRectangle({ x: o.x, y: o.y, width: o.w, height: o.h, color: hex(o.color), borderWidth: 0 });
      continue;
    }
    if (o.type === 'image') {
      const bytes = Uint8Array.from(atob(o.dataUrl.split(',')[1]), c => c.charCodeAt(0));
      const img = /^data:image\/jpe?g/.test(o.dataUrl) ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
      const vp = await viewportAt(o.page, o.rot || 0);
      // draw so the image looks upright in the view it was placed in
      const r = o.rot || 0;
      const opts = { width: r % 180 ? o.h : o.w, height: r % 180 ? o.w : o.h, rotate: degrees(r) };
      const corner = { 0: [o.x, o.y], 90: [o.x + o.w, o.y], 180: [o.x + o.w, o.y + o.h], 270: [o.x, o.y + o.h] }[r] || [o.x, o.y];
      void vp;
      page.drawImage(img, { x: corner[0], y: corner[1], ...opts });
      continue;
    }
    if (o.type === 'text' && o.text && o.text.trim()) {
      const key = o.font + '\u0000' + o.page + '\u0000' + o.id;
      let font = fonts.get(key);
      if (!font) { font = await fontFor(doc, o.font, objects.filter(x => x.type === 'text' && x.font === o.font).map(x => x.text).join('')); fonts.set(key, font); for (const x of objects) if (x.font === o.font) fonts.set(x.font + '\u0000' + x.page + '\u0000' + x.id, font); }
      const vp = await viewportAt(o.page, o.rot || 0);
      // the box's top-left corner as seen in the (rotated) view
      const pts = [[o.x, o.y], [o.x + o.w, o.y], [o.x, o.y + o.h], [o.x + o.w, o.y + o.h]].map(([x, y]) => vp.convertToViewportPoint(x, y));
      const vx = Math.min(...pts.map(p => p[0])), vy = Math.min(...pts.map(p => p[1]));
      const vw = Math.max(...pts.map(p => p[0])) - vx;
      const lines = wrapLines(o.text, font, o.size, vw);
      // same line box as the on-screen editor (CSS line-height): baseline = half-leading + ascent
      const A = font.heightAtSize(o.size, { descender: false }), D = font.heightAtSize(o.size) - A;
      const lh = (o.lh || 1.25) * o.size;
      const base = lh / 2 + (A - D) / 2;
      lines.forEach((line, i) => {
        if (!line) return;
        const lw = font.widthOfTextAtSize(line, o.size);
        const dx = o.align === 'center' ? (vw - lw) / 2 : o.align === 'right' ? vw - lw : 0;
        const [px, py] = vp.convertToPdfPoint(vx + dx, vy + i * lh + base);
        if (o.bold) page.pushOperators(pushGraphicsState(), setTextRenderingMode(TextRenderingMode.FillAndOutline), setLineWidth(o.size * 0.035), setStrokingRgbColor(...rgbArr(o.color)));
        page.drawText(line, { x: px, y: py, size: o.size, font, color: hex(o.color), rotate: degrees(o.rot || 0) });
        if (o.bold) page.pushOperators(popGraphicsState());
        if (o.underline) {
          const [ux, uy] = vp.convertToPdfPoint(vx + dx, vy + i * lh + base + o.size * 0.12);
          const [ex, ey] = vp.convertToPdfPoint(vx + dx + lw, vy + i * lh + base + o.size * 0.12);
          page.drawLine({ start: { x: ux, y: uy }, end: { x: ex, y: ey }, thickness: o.size * 0.06, color: hex(o.color) });
        }
      });
    }
  }
}
function rgbArr(c) { const n = parseInt(String(c || '#000').replace('#', ''), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }

// ---------------------------------------------------------------- invisible OCR text layer
export async function addOcrLayer(doc, pageIndex, words, imgW, imgH, font) {
  const { pushGraphicsState, popGraphicsState, setTextRenderingMode, TextRenderingMode, setCharacterSqueeze } = L;
  const page = doc.getPage(pageIndex);
  const { x: bx, y: by, width: W, height: H } = page.getMediaBox();
  const rot = page.getRotation().angle % 360;
  // OCR ran on the page as displayed (with /Rotate applied); map image px → unrotated user space
  const toUser = (px, py) => {
    const u = px / imgW, v = py / imgH; // 0..1 in displayed page, v down
    switch (rot) {
      case 90: return [bx + v * W, by + u * H];
      case 180: return [bx + (1 - u) * W, by + v * H];
      case 270: return [bx + (1 - v) * W, by + (1 - u) * H];
      default: return [bx + u * W, by + (1 - v) * H];
    }
  };
  const sx = (rot % 180 ? H : W) / imgW;
  page.pushOperators(pushGraphicsState(), setTextRenderingMode(TextRenderingMode.Invisible));
  for (const w of words) {
    const t = (w.text || '').trim();
    if (!t || w.confidence < 20) continue;
    const { x0, y0, x1, y1 } = w.bbox;
    const hPt = (y1 - y0) * sx, wPt = (x1 - x0) * sx;
    const size = Math.max(1, hPt * 0.88);
    const natural = font.widthOfTextAtSize(t, size) || 1;
    const [px, py] = toUser(x0, y1 - (y1 - y0) * 0.18);
    page.pushOperators(setCharacterSqueeze(Math.max(10, Math.min(500, 100 * wPt / natural))));
    page.drawText(t, { x: px, y: py, size, font, rotate: L.degrees(rot) });
  }
  page.pushOperators(setCharacterSqueeze(100), popGraphicsState());
}

// ---------------------------------------------------------------- compression
// Re-encode oversized JPEG images; garbage-collect unreferenced objects. Returns stats.
export async function compressDoc(doc, { maxDpi = 150, quality = 0.75 } = {}) {
  const { PDFName, PDFRawStream, PDFNumber } = L;
  const ctx = doc.context;
  // largest displayed size of each image XObject (pt), from page sizes as an upper bound
  const pageMaxPt = Math.max(...doc.getPages().map(p => Math.max(p.getWidth(), p.getHeight())));
  let changed = 0, saved = 0;
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const d = obj.dict;
    if (d.get(PDFName.of('Subtype')) !== PDFName.of('Image')) continue;
    const filter = d.get(PDFName.of('Filter'));
    const isJpeg = filter === PDFName.of('DCTDecode') || (filter && filter.asArray && filter.asArray().length === 1 && filter.asArray()[0] === PDFName.of('DCTDecode'));
    if (!isJpeg || d.get(PDFName.of('SMask')) || d.get(PDFName.of('Mask')) || d.get(PDFName.of('Decode'))) continue;
    const cs = d.get(PDFName.of('ColorSpace'));
    if (cs !== PDFName.of('DeviceRGB') && cs !== PDFName.of('DeviceGray')) continue;
    const w = d.lookup(PDFName.of('Width')).asNumber(), h = d.lookup(PDFName.of('Height')).asNumber();
    const limit = (pageMaxPt / 72) * maxDpi;
    const scale = Math.min(1, limit / Math.max(w, h));
    try {
      const bmp = await createImageBitmap(new Blob([obj.contents], { type: 'image/jpeg' }));
      const nw = Math.max(1, Math.round(w * scale)), nh = Math.max(1, Math.round(h * scale));
      const cv = new OffscreenCanvas(nw, nh);
      const g = cv.getContext('2d');
      g.drawImage(bmp, 0, 0, nw, nh);
      if (cs === PDFName.of('DeviceGray')) { /* keep RGB jpeg but tag correctly */ }
      const blob = await cv.convertToBlob({ type: 'image/jpeg', quality });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (bytes.length >= obj.contents.length * 0.95) continue;
      const nd = d.clone(ctx);
      nd.set(PDFName.of('Width'), PDFNumber.of(nw)); nd.set(PDFName.of('Height'), PDFNumber.of(nh));
      nd.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB')); nd.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
      nd.set(PDFName.of('Length'), PDFNumber.of(bytes.length)); nd.delete(PDFName.of('DecodeParms'));
      ctx.assign(ref, PDFRawStream.of(nd, bytes));
      saved += obj.contents.length - bytes.length; changed++;
    } catch { /* undecodable: keep */ }
  }
  return { changed, saved };
}
// copy pages + outline + metadata into a fresh document, dropping unreferenced objects
export async function rebuildDoc(src, outline) {
  const out = await L.PDFDocument.create({ updateMetadata: false });
  const pages = await out.copyPages(src, src.getPageIndices());
  pages.forEach(p => out.addPage(p));
  const meta = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer'];
  for (const k of meta) { try { const v = src[`get${k}`](); if (v) out[`set${k}`](k === 'Keywords' ? v.split(/[,;]\s*/) : v); } catch { /* ignore */ } }
  if (outline && outline.length) writeOutline(out, outline);
  return out;
}

// ---------------------------------------------------------------- PDF/A-2B (metadata + output intent)
export async function makePdfA(doc, iccBytes) {
  const { PDFName, PDFHexString, PDFString } = L;
  const ctx = doc.context;
  const now = new Date();
  const iso = now.toISOString().replace(/\.\d+Z$/, 'Z');
  const title = doc.getTitle() || '', author = doc.getAuthor() || '', producer = doc.getProducer() || '阅';
  const esc = (s) => String(s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  const xmp = `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:format>application/pdf</dc:format>
<dc:title><rdf:Alt><rdf:li xml:lang="x-default">${esc(title)}</rdf:li></rdf:Alt></dc:title>
<dc:creator><rdf:Seq><rdf:li>${esc(author)}</rdf:li></rdf:Seq></dc:creator></rdf:Description>
<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><xmp:CreateDate>${iso}</xmp:CreateDate><xmp:ModifyDate>${iso}</xmp:ModifyDate><xmp:MetadataDate>${iso}</xmp:MetadataDate><xmp:CreatorTool>阅</xmp:CreatorTool></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><pdf:Producer>${esc(producer)}</pdf:Producer></rdf:Description>
</rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>`;
  doc.setModificationDate(now); doc.setCreationDate(doc.getCreationDate() || now); doc.setProducer(producer);
  const meta = ctx.stream(new TextEncoder().encode(xmp), { Type: 'Metadata', Subtype: 'XML' });
  doc.catalog.set(PDFName.of('Metadata'), ctx.register(meta));
  const icc = ctx.stream(iccBytes, { N: 3 });
  const intent = ctx.obj({ Type: 'OutputIntent', S: 'GTS_PDFA1', OutputConditionIdentifier: PDFString.of('sRGB IEC61966-2.1'), Info: PDFString.of('sRGB IEC61966-2.1'), DestOutputProfile: ctx.register(icc) });
  doc.catalog.set(PDFName.of('OutputIntents'), ctx.obj([ctx.register(intent)]));
  // document ID required by PDF/A
  const id = PDFHexString.of([...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''));
  ctx.trailerInfo.ID = ctx.obj([id, id]);
}
