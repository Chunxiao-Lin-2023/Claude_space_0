// Writing editable overlay objects into a PDF with pdf-lib (raw content-stream operators, so rotation, skew,
// character spacing, rise and per-run fonts all work), plus annotation builders and page-level file operations.
let L;
export function setPdfLib(lib) { L = lib; }

const f = (n) => (Math.abs(n) < 1e-6 ? '0' : Number(n.toFixed(4)).toString());
export function rgb01(c) { const n = parseInt(String(c || '#000').replace('#', '').padEnd(6, '0').slice(0, 6), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
const rgbOp = (c, stroke) => rgb01(c).map(f).join(' ') + (stroke ? ' RG' : ' rg');

// wrap the original page content once in q … Q so whatever state it leaves cannot disturb our drawing
const wrapped = new WeakSet();
function addContent(doc, page, str) {
  if (!wrapped.has(page)) {
    const q = doc.context.register(doc.context.stream('q\n'));
    const Q = doc.context.register(doc.context.stream('\nQ\n'));
    page.node.normalize();
    page.node.wrapContentStreams(q, Q);
    wrapped.add(page);
  }
  page.node.addContentStream(doc.context.register(doc.context.flateStream(str)));
}
function prependContent(doc, page, str) {
  // content drawn before (under) the existing page content
  page.node.normalize();
  const contents = page.node.Contents();
  const ref = doc.context.register(doc.context.flateStream('q\n' + str + '\nQ\n'));
  if (contents instanceof L.PDFArray) contents.insert(0, ref);
  else { const arr = doc.context.obj([ref]); if (contents) arr.push(page.node.get(L.PDFName.of('Contents'))); page.node.set(L.PDFName.of('Contents'), arr); }
}
const fontKey = (page, font) => page.node.newFontDictionary(font.name, font.ref).toString();
function gsKey(doc, page, dict) { return page.node.newExtGState('GS', doc.context.register(doc.context.obj(dict))).toString(); }

// ------------------------------------------------------------------ geometry: object frame (view units, y down) → PDF
// The box is laid out in the view it was created in (rotation o.rot) and may be rotated by o.angle (clockwise, degrees)
export function frameFor(vp, o) {
  const c = [[o.x, o.y], [o.x + o.w, o.y + o.h]].map(([x, y]) => vp.convertToViewportPoint(x, y));
  const vx = Math.min(c[0][0], c[1][0]), vy = Math.min(c[0][1], c[1][1]);
  const vw = Math.abs(c[1][0] - c[0][0]), vh = Math.abs(c[1][1] - c[0][1]);
  const a = ((o.angle || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const cx = vx + vw / 2, cy = vy + vh / 2;
  const toView = (lx, ly) => { const dx = vx + lx - cx, dy = vy + ly - cy; return [cx + dx * ca - dy * sa, cy + dx * sa + dy * ca]; };
  const toPdf = (lx, ly) => vp.convertToPdfPoint(...toView(lx, ly));
  // unit vectors (PDF space) of the local x axis and of "up"
  const p0 = toPdf(0, 0), px = toPdf(1, 0), py = toPdf(0, -1);
  const u = [px[0] - p0[0], px[1] - p0[1]], v = [py[0] - p0[0], py[1] - p0[1]];
  return { vw, vh, toPdf, u, v };
}

// ------------------------------------------------------------------ rich text layout
// pieces: [{ t, font (PDFFont), size, color, fb (fake bold), fi (fake italic), u, s, v ('sup'|'sub') }]
function tokenize(pieces) {
  const toks = [];
  for (const p of pieces) {
    for (const part of String(p.t).split(/(\n)/)) {
      if (part === '\n') { toks.push({ nl: true }); continue; }
      const re = /[A-Za-z0-9À-ɏ_\-.,;:!?'"()\[\]{}@#$%^&*+=/\\|<>~`]+\s*|\s+|[\s\S]/gu;
      let m; while ((m = re.exec(part))) toks.push({ t: m[0], p });
    }
  }
  return toks;
}
const effSize = (p) => (p.v ? p.size * 0.7 : p.size);
const tokW = (t, p, cs) => p.font.widthOfTextAtSize(t, effSize(p)) + (cs || 0) * [...t].length;
export function layoutPieces(pieces, maxW, cs) {
  const lines = [[]];
  let w = 0;
  for (const tk of tokenize(pieces)) {
    if (tk.nl) { lines.push([]); w = 0; continue; }
    const tw = tokW(tk.t, tk.p, cs);
    const line = lines[lines.length - 1];
    if (maxW && w + tw > maxW + 0.01 && line.length && !/^\s+$/.test(tk.t)) {
      // break: drop trailing spaces of the previous line
      if (line.length) { const last = line[line.length - 1]; last.t = last.t.replace(/\s+$/, ''); }
      lines.push([]); w = 0;
      if (tw > maxW && tk.t.length > 1) { // very long word: break by character
        for (const ch of tk.t) { const cw = tokW(ch, tk.p, cs); if (w + cw > maxW && lines[lines.length - 1].length) { lines.push([]); w = 0; } lines[lines.length - 1].push({ t: ch, p: tk.p }); w += cw; }
        continue;
      }
    }
    if (!lines[lines.length - 1].length && /^\s+$/.test(tk.t) && lines.length > 1) continue;
    lines[lines.length - 1].push({ t: tk.t, p: tk.p }); w += tw;
  }
  // merge neighbouring tokens with identical style
  return lines.map(segs => segs.reduce((acc, s) => { const l = acc[acc.length - 1]; if (l && l.p === s.p) l.t += s.t; else acc.push({ ...s }); return acc; }, []));
}

export function drawTextObject(doc, page, vp, o, pieces) {
  const fr = frameFor(vp, o);
  const cs = o.cs || 0;
  const lines = layoutPieces(pieces, fr.vw, cs);
  const base = pieces[0] || { size: o.size, font: null };
  const lhPt = (o.lh || 1.25) * o.size;
  let ops = '';
  lines.forEach((segs, li) => {
    const lw = segs.reduce((s, g) => s + tokW(g.t, g.p, cs), 0);
    let x = o.align === 'center' ? (fr.vw - lw) / 2 : o.align === 'right' ? fr.vw - lw : 0;
    const font0 = (segs[0] && segs[0].p.font) || base.font;
    const A = font0 ? font0.heightAtSize(o.size, { descender: false }) : o.size * 0.8;
    const D = font0 ? font0.heightAtSize(o.size) - A : o.size * 0.2;
    const baseline = li * lhPt + lhPt / 2 + (A - D) / 2;
    for (const g of segs) {
      const p = g.p, size = effSize(p), w = tokW(g.t, p, cs);
      const rise = p.v === 'sup' ? -o.size * 0.33 : p.v === 'sub' ? o.size * 0.12 : 0;
      if (g.t.trim()) {
        const [X, Y] = fr.toPdf(x, baseline + rise);
        const k = p.fi ? 0.21 : 0;
        const vv = [fr.v[0] + k * fr.u[0], fr.v[1] + k * fr.u[1]];
        const fk = fontKey(page, p.font);
        ops += `q BT ${fk} ${f(size)} Tf ${rgbOp(p.color)} ${cs ? f(cs) + ' Tc ' : ''}`;
        if (p.fb) ops += `2 Tr ${f(size * 0.035)} w ${rgbOp(p.color, true)} `;
        ops += `${f(fr.u[0])} ${f(fr.u[1])} ${f(vv[0])} ${f(vv[1])} ${f(X)} ${f(Y)} Tm ${p.font.encodeText(g.t.replace(/\s+$/, '')).toString()} Tj ET Q\n`;
      }
      const deco = (dy, th) => { const [x0, y0] = fr.toPdf(x, baseline + rise + dy), [x1, y1] = fr.toPdf(x + w - (/\s$/.test(g.t) ? tokW(g.t.match(/\s+$/)[0], p, cs) : 0), baseline + rise + dy); ops += `q ${rgbOp(p.color, true)} ${f(th)} w ${f(x0)} ${f(y0)} m ${f(x1)} ${f(y1)} l S Q\n`; };
      if (p.u) deco(size * 0.13, size * 0.06);
      if (p.s) deco(-size * 0.3, size * 0.06);
      x += w;
    }
  });
  addContent(doc, page, ops);
}

export async function drawImageObject(doc, page, vp, o) {
  const bytes = Uint8Array.from(atob(o.dataUrl.split(',')[1]), c => c.charCodeAt(0));
  const img = /^data:image\/jpe?g/.test(o.dataUrl) ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
  const fr = frameFor(vp, o);
  const [X, Y] = fr.toPdf(0, fr.vh); // bottom-left as seen
  const key = page.node.newXObject('Im', img.ref).toString();
  let gs = '';
  if (o.opacity != null && o.opacity < 1) gs = gsKey(doc, page, { Type: 'ExtGState', ca: o.opacity, CA: o.opacity }) + ' gs ';
  addContent(doc, page, `q ${gs}${f(fr.u[0] * fr.vw)} ${f(fr.u[1] * fr.vw)} ${f(fr.v[0] * fr.vh)} ${f(fr.v[1] * fr.vh)} ${f(X)} ${f(Y)} cm ${key} Do Q\n`);
}

export function drawCover(doc, page, vp, o) {
  if (!o.color) return; // pure redaction / in-place text edit: nothing painted
  const fr = frameFor(vp, { ...o, angle: 0 });
  const pts = [[0, 0], [fr.vw, 0], [fr.vw, fr.vh], [0, fr.vh]].map(([x, y]) => fr.toPdf(x, y));
  addContent(doc, page, `q ${rgbOp(o.color)} ${pts.map(([x, y], i) => `${f(x)} ${f(y)} ${i ? 'l' : 'm'}`).join(' ')} h f Q\n`);
}

// ------------------------------------------------------------------ annotations with appearance streams
const pdfDate = (d = new Date()) => { const z = (n) => String(n).padStart(2, '0'); return `D:${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`; };
const txt = (s) => L.PDFHexString.fromText(String(s || ''));
function addAnnot(doc, page, dict, ap, apResources) {
  const ctx = doc.context;
  const rect = dict.Rect;
  const full = { Type: 'Annot', F: 4, M: L.PDFString.of(pdfDate()), NM: L.PDFString.of('moyue-' + Math.random().toString(36).slice(2, 10)), ...dict };
  if (ap != null) {
    const stream = ctx.stream(ap, { Type: 'XObject', Subtype: 'Form', BBox: rect, ...(apResources ? { Resources: apResources } : {}) });
    full.AP = { N: ctx.register(stream) };
  }
  const ref = ctx.register(ctx.obj(full));
  page.node.addAnnot(ref);
  return ref;
}
const bboxOf = (pts, pad = 0) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad]; };

function cloudPath(pts, r) {
  // scalloped outline along a closed polygon (bumps bulge outward for a clockwise-in-view rectangle)
  let s = '';
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.round(len / (r * 2)));
    const dx = (b[0] - a[0]) / n, dy = (b[1] - a[1]) / n;
    const nx = dy / Math.hypot(dx, dy) * r * 1.2, ny = -dx / Math.hypot(dx, dy) * r * 1.2;
    for (let k = 0; k < n; k++) {
      const x0 = a[0] + dx * k, y0 = a[1] + dy * k, x1 = x0 + dx, y1 = y0 + dy;
      if (!s) s += `${f(x0)} ${f(y0)} m `;
      s += `${f(x0 + nx)} ${f(y0 + ny)} ${f(x1 + nx)} ${f(y1 + ny)} ${f(x1)} ${f(y1)} c `;
    }
  });
  return s + 'h ';
}
const KAPPA = 0.5523;
export function addShapeAnnot(doc, page, vp, o, author) {
  const lw = o.lw || 2, col = rgb01(o.color), fill = o.fill ? rgb01(o.fill) : null;
  const common = { C: col, BS: { W: lw, S: o.dash ? 'D' : 'S', ...(o.dash ? { D: [3 * lw, 2 * lw] } : {}) }, T: txt(author), Contents: txt(o.note || ''), CA: o.opacity ?? 1 };
  if (fill) common.IC = fill;
  const gs = o.opacity != null && o.opacity < 1 ? { ExtGState: { G0: { Type: 'ExtGState', CA: o.opacity, ca: o.opacity } } } : null;
  const head = `${gs ? '/G0 gs ' : ''}${col.map(f).join(' ')} RG ${fill ? fill.map(f).join(' ') + ' rg ' : ''}${f(lw)} w ${o.dash ? `[${f(3 * lw)} ${f(2 * lw)}] 0 d ` : ''}1 j 1 J `;
  const paint = fill ? 'B' : 'S';
  if (o.kind === 'line' || o.kind === 'arrow') {
    const a = [o.x1, o.y1], b = [o.x2, o.y2];
    let ap = `${head}${f(a[0])} ${f(a[1])} m ${f(b[0])} ${f(b[1])} l S `;
    const pts = [a, b];
    if (o.kind === 'arrow') {
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), hl = Math.max(8, lw * 4);
      const h1 = [b[0] - hl * Math.cos(ang - 0.45), b[1] - hl * Math.sin(ang - 0.45)], h2 = [b[0] - hl * Math.cos(ang + 0.45), b[1] - hl * Math.sin(ang + 0.45)];
      ap += `${f(h1[0])} ${f(h1[1])} m ${f(b[0])} ${f(b[1])} l ${f(h2[0])} ${f(h2[1])} l S`;
      pts.push(h1, h2);
    }
    return addAnnot(doc, page, { Subtype: 'Line', Rect: bboxOf(pts, lw + 2), L: [a[0], a[1], b[0], b[1]], LE: ['None', o.kind === 'arrow' ? 'OpenArrow' : 'None'], ...common }, ap, gs);
  }
  const fr = frameFor(vp, o);
  const lp = (x, y) => fr.toPdf(x, y);
  const W = fr.vw, H = fr.vh;
  const corners = [[0, 0], [W, 0], [W, H], [0, H]].map(([x, y]) => lp(x, y));
  if (o.kind === 'ellipse') {
    const cx = W / 2, cy = H / 2, rx = W / 2, ry = H / 2, kx = rx * KAPPA, ky = ry * KAPPA;
    const P = (x, y) => lp(x, y).map(f).join(' ');
    const ap = `${head}${P(cx + rx, cy)} m ${P(cx + rx, cy + ky)} ${P(cx + kx, cy + ry)} ${P(cx, cy + ry)} c ${P(cx - kx, cy + ry)} ${P(cx - rx, cy + ky)} ${P(cx - rx, cy)} c ${P(cx - rx, cy - ky)} ${P(cx - kx, cy - ry)} ${P(cx, cy - ry)} c ${P(cx + kx, cy - ry)} ${P(cx + rx, cy - ky)} ${P(cx + rx, cy)} c h ${paint}`;
    return addAnnot(doc, page, { Subtype: 'Circle', Rect: bboxOf(corners, lw), ...common }, ap, gs);
  }
  if (o.kind === 'cloud') {
    const r = Math.max(4, Math.min(W, H) / 8);
    const ap = `${head}${cloudPath(corners, r)}${paint}`;
    return addAnnot(doc, page, { Subtype: 'Polygon', Rect: bboxOf(corners, r * 1.4 + lw), Vertices: corners.flat(), BE: { S: 'C', I: 1 }, ...common }, ap, gs);
  }
  const ap = `${head}${corners.map(([x, y], i) => `${f(x)} ${f(y)} ${i ? 'l' : 'm'}`).join(' ')} h ${paint}`;
  if (!o.angle) return addAnnot(doc, page, { Subtype: 'Square', Rect: bboxOf(corners, lw / 2), ...common }, ap, gs);
  return addAnnot(doc, page, { Subtype: 'Polygon', Rect: bboxOf(corners, lw), Vertices: corners.flat(), ...common }, ap, gs);
}

// text markup: rects in PDF space [[x0,y0,x1,y1]...]
export function addMarkupAnnot(doc, page, o, author) {
  const col = rgb01(o.color);
  const sub = { underline: 'Underline', strike: 'StrikeOut', squiggly: 'Squiggly', highlight: 'Highlight' }[o.kind];
  const quads = [], pts = [];
  let ap = '';
  let res = null;
  if (o.kind === 'highlight') { res = { ExtGState: { G0: { Type: 'ExtGState', BM: 'Multiply', ca: 0.6 } } }; ap += '/G0 gs ' + col.map(f).join(' ') + ' rg '; }
  else ap += col.map(f).join(' ') + ' RG ';
  for (const [x0, y0, x1, y1] of o.rects) {
    quads.push(x0, y1, x1, y1, x0, y0, x1, y0);
    pts.push([x0, y0], [x1, y1]);
    const h = y1 - y0, th = Math.max(0.6, h * 0.07);
    if (o.kind === 'highlight') ap += `${f(x0)} ${f(y0)} ${f(x1 - x0)} ${f(h)} re f `;
    else if (o.kind === 'underline') ap += `${f(th)} w ${f(x0)} ${f(y0 + h * 0.1)} m ${f(x1)} ${f(y0 + h * 0.1)} l S `;
    else if (o.kind === 'strike') ap += `${f(th)} w ${f(x0)} ${f(y0 + h * 0.45)} m ${f(x1)} ${f(y0 + h * 0.45)} l S `;
    else { // squiggly
      const step = Math.max(2, h * 0.2), amp = h * 0.06; ap += `${f(th)} w ${f(x0)} ${f(y0 + h * 0.08)} m `;
      for (let x = x0, k = 0; x < x1; x += step, k++) ap += `${f(Math.min(x1, x + step))} ${f(y0 + h * 0.08 + (k % 2 ? 0 : amp * 2))} l `;
      ap += 'S ';
    }
  }
  return addAnnot(doc, page, { Subtype: sub, Rect: bboxOf(pts, 1), QuadPoints: quads, C: col, CA: o.kind === 'highlight' ? 0.6 : 1, T: txt(author), Contents: txt(o.note || o.text || '') }, ap, res);
}

// sticky note (Text annotation) with a reply thread (IRT / RT R) and a popup
export function addStickyAnnot(doc, page, o, author) {
  const col = rgb01(o.color || '#f2cc60');
  const r = [o.x, o.y, o.x + 20, o.y + 20];
  const icon = `${col.map(f).join(' ')} rg 0 0 0 RG 0.8 w 1 4 m 1 19 l 19 19 l 19 4 l 9 4 l 5 0 l 6 4 l h B 0 g 4 15 m 16 15 l 4 11.5 m 16 11.5 l 4 8 m 12 8 l S`;
  const iconAP = (rect) => `q 1 0 0 1 ${f(rect[0])} ${f(rect[1])} cm ${icon} Q`;
  const parent = addAnnot(doc, page, { Subtype: 'Text', Rect: r, Name: 'Comment', C: col, T: txt(o.author || author), Contents: txt(o.text), Open: false, F: 4 | 8 | 16, Subj: txt('批注') }, iconAP(r));
  const popup = doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Popup', Rect: [r[2] + 4, r[1] - 120, r[2] + 220, r[3]], Parent: parent, Open: false, F: 28 }));
  doc.context.lookup(parent).set(L.PDFName.of('Popup'), popup);
  page.node.addAnnot(popup);
  for (const rep of o.replies || []) {
    addAnnot(doc, page, { Subtype: 'Text', Rect: r, Name: 'Comment', C: col, T: txt(rep.author || author), Contents: txt(rep.text), IRT: parent, RT: 'R', Open: false, F: 4 | 8 | 16 | 32 }, iconAP(r));
  }
  return parent;
}

// AcroForm fields
export async function addFields(doc, fields, cjkFontFor) {
  const form = doc.getForm();
  const needCjk = fields.some(x => /[^\x00-\x7f]/.test((x.value || '') + (x.options || []).join('')));
  for (const o of fields) {
    const page = doc.getPage(o.page);
    let name = o.name || `field_${o.id}`;
    let k = 1; while (form.getFieldMaybe(name)) name = `${o.name || 'field'}_${++k}`;
    const box = { x: o.x, y: o.y, width: o.w, height: o.h, borderColor: L.rgb(0.4, 0.4, 0.45), borderWidth: 1 };
    if (o.kind === 'checkbox') { const cb = form.createCheckBox(name); cb.addToPage(page, box); if (o.value) cb.check(); }
    else if (o.kind === 'dropdown') { const dd = form.createDropdown(name); dd.addOptions(o.options && o.options.length ? o.options : ['选项 1', '选项 2']); dd.addToPage(page, box); if (o.value) dd.select(o.value); }
    else if (o.kind === 'radio') { const rg = form.createRadioGroup(name); (o.options && o.options.length ? o.options : ['A']).forEach((opt, i) => rg.addOptionToPage(opt, page, { ...box, x: o.x + i * (o.h + 6), width: o.h })); }
    else { const tf = form.createTextField(name); if (o.multiline) tf.enableMultiline(); tf.addToPage(page, box); if (o.value) tf.setText(o.value); }
  }
  if (needCjk) form.updateFieldAppearances(await cjkFontFor());
}

// ------------------------------------------------------------------ page-level operations
export function expandTokens(tpl, ctx) {
  return String(tpl || '').replace(/\{(n|total|date|time|file|title|author|bates)\}/g, (_, k) => String(ctx[k] ?? ''));
}
// header / footer / Bates: slots hl hc hr fl fc fr
export async function headerFooter(doc, o, fontFor) {
  const pages = doc.getPages();
  const all = ['hl', 'hc', 'hr', 'fl', 'fc', 'fr'].map(k => o[k] || '').join('');
  const font = await fontFor(all + '0123456789/-:' + (o.batesPrefix || ''));
  const total = pages.length - (o.start - 1) + (o.first - 1);
  const now = new Date();
  pages.forEach((p, i) => {
    if (!o.indices.has(i) || i + 1 < o.start) return;
    const n = i + 1 - o.start + o.first;
    const ctx = { n, total, date: now.toLocaleDateString('zh-CN'), time: now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }), file: o.file, title: o.title, author: o.author, bates: (o.batesPrefix || '') + String((o.batesStart || 1) + (n - o.first)).padStart(o.batesDigits || 6, '0') };
    const { x: bx, y: by, width, height } = p.getCropBox();
    const rot = p.getRotation().angle % 360;
    const W = rot % 180 ? height : width, H = rot % 180 ? width : height;
    const slots = { hl: [0, 1], hc: [1, 1], hr: [2, 1], fl: [0, 0], fc: [1, 0], fr: [2, 0] };
    for (const [k, [col, top]] of Object.entries(slots)) {
      const t = expandTokens(o[k], ctx); if (!t) continue;
      const w = font.widthOfTextAtSize(t, o.size);
      const vx = col === 0 ? o.margin : col === 1 ? (W - w) / 2 : W - w - o.margin;
      const vy = top ? o.margin + o.size * 0.8 : H - o.margin; // baseline, view coords (y down)
      const pos = { 0: [bx + vx, by + H - vy], 90: [bx + vy, by + vx], 180: [bx + W - vx, by + vy], 270: [bx + width - vy, by + height - vx] }[rot];
      p.drawText(t, { x: pos[0], y: pos[1], size: o.size, font, color: L.rgb(...rgb01(o.color || '#404040')), rotate: L.degrees(rot) });
    }
  });
}

export async function watermark(doc, o, fontFor) {
  const pages = doc.getPages();
  let font = null, img = null;
  if (o.kind === 'image') img = /^data:image\/jpe?g/.test(o.dataUrl) ? await doc.embedJpg(o.bytes) : await doc.embedPng(o.bytes);
  else font = await fontFor(o.text);
  const col = rgb01(o.color || '#888888');
  for (let i = 0; i < pages.length; i++) {
    if (!o.indices.has(i)) continue;
    const page = pages[i];
    const { x: bx, y: by, width, height } = page.getCropBox();
    const gs = gsKey(doc, page, { Type: 'ExtGState', ca: o.opacity, CA: o.opacity });
    const spots = o.tile ? [[0.25, 0.22], [0.75, 0.22], [0.5, 0.5], [0.25, 0.78], [0.75, 0.78]] : [[0.5, 0.5]];
    const ang = (o.angle == null ? (Math.atan2(height, width) * 180) / Math.PI : o.angle) * Math.PI / 180;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    let s = `${gs} gs `;
    for (const [fx, fy] of spots) {
      const cx = bx + width * fx, cy = by + height * fy;
      if (img) {
        const w = Math.min(width, height) * (o.scale || 0.4), h = w * img.height / img.width;
        const key = page.node.newXObject('Wm', img.ref).toString();
        s += `q ${f(ca * w)} ${f(sa * w)} ${f(-sa * h)} ${f(ca * h)} ${f(cx - (ca * w - sa * h) / 2)} ${f(cy - (sa * w + ca * h) / 2)} cm ${key} Do Q `;
      } else {
        const w = font.widthOfTextAtSize(o.text, o.size), hh = o.size * 0.35;
        const x = cx - ca * w / 2 + sa * hh, y = cy - sa * w / 2 - ca * hh;
        s += `q BT ${fontKey(page, font)} ${f(o.size)} Tf ${col.map(f).join(' ')} rg ${f(ca)} ${f(sa)} ${f(-sa)} ${f(ca)} ${f(x)} ${f(y)} Tm ${font.encodeText(o.text).toString()} Tj ET Q `;
      }
    }
    if (o.under) prependContent(doc, page, s); else addContent(doc, page, s);
  }
}

// crop: box in PDF space for every page index, or margins (pt) relative to each page's crop box
export function cropPages(doc, indices, { box, margins }) {
  for (const i of indices) {
    const p = doc.getPage(i);
    let r;
    if (box) r = box;
    else { const c = p.getCropBox(); r = { x: c.x + margins.l, y: c.y + margins.b, width: c.width - margins.l - margins.r, height: c.height - margins.t - margins.b }; }
    if (r.width < 10 || r.height < 10) continue;
    p.setCropBox(r.x, r.y, r.width, r.height);
  }
}
// scale each page onto a new paper size (content centred, aspect kept)
export async function resizePages(doc, indices, [W, H], fit = 'fit') {
  for (const i of indices) {
    const p = doc.getPage(i);
    const { x, y, width, height } = p.getCropBox();
    const rot = p.getRotation().angle % 180;
    const tw = rot ? H : W, th = rot ? W : H;
    const s = fit === 'none' ? 1 : Math.min(tw / width, th / height);
    const dx = (tw - width * s) / 2 - x * s, dy = (th - height * s) / 2 - y * s;
    const q = doc.context.register(doc.context.stream(`q ${f(s)} 0 0 ${f(s)} ${f(dx)} ${f(dy)} cm\n`));
    const Q = doc.context.register(doc.context.stream('\nQ\n'));
    p.node.normalize(); p.node.wrapContentStreams(q, Q);
    // annotations move with the content
    const annots = p.node.Annots();
    if (annots) for (let k = 0; k < annots.size(); k++) {
      const a = annots.lookup(k); const rr = a && a.lookup(L.PDFName.of('Rect'));
      if (rr && rr.asRectangle) { const R = rr.asRectangle(); a.set(L.PDFName.of('Rect'), doc.context.obj([R.x * s + dx, R.y * s + dy, (R.x + R.width) * s + dx, (R.y + R.height) * s + dy])); }
    }
    p.setMediaBox(0, 0, tw, th); p.setCropBox(0, 0, tw, th);
    for (const k of ['BleedBox', 'TrimBox', 'ArtBox']) p.node.delete(L.PDFName.of(k));
  }
}
// N-up / booklet imposition into a new document
export async function nUp(src, { n, size: [W, H], order, margin = 18, gap = 10, border = false }) {
  const out = await L.PDFDocument.create();
  const cols = n === 2 ? 2 : n === 4 ? 2 : n === 6 ? 3 : n === 9 ? 3 : 1, rows = Math.ceil(n / cols);
  const landscape = n === 2 || n === 6;
  const PW = landscape ? Math.max(W, H) : Math.min(W, H), PH = landscape ? Math.min(W, H) : Math.max(W, H);
  const seq = order || src.getPageIndices();
  const cellW = (PW - 2 * margin - (cols - 1) * gap) / cols, cellH = (PH - 2 * margin - (rows - 1) * gap) / rows;
  const embedded = await out.embedPages(seq.filter(i => i != null && i >= 0).map(i => src.getPage(i)));
  let e = 0;
  for (let s = 0; s < seq.length; s += n) {
    const page = out.addPage([PW, PH]);
    for (let k = 0; k < n && s + k < seq.length; k++) {
      if (seq[s + k] == null || seq[s + k] < 0) continue;
      const ep = embedded[e++];
      const c = k % cols, r = Math.floor(k / cols);
      const sc = Math.min(cellW / ep.width, cellH / ep.height);
      const w = ep.width * sc, h = ep.height * sc;
      const x = margin + c * (cellW + gap) + (cellW - w) / 2, y = PH - margin - (r + 1) * cellH - r * gap + (cellH - h) / 2;
      page.drawPage(ep, { x, y, width: w, height: h });
      if (border) page.drawRectangle({ x, y, width: w, height: h, borderColor: L.rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
    }
  }
  return out;
}
export function bookletOrder(count) {
  const n = Math.ceil(count / 4) * 4, seq = [];
  for (let i = 0; i < n / 2; i += 2) seq.push(n - 1 - i, i, i + 1, n - 2 - i);
  return seq.map(i => (i < count ? i : -1));
}
// split each page into parts (e.g. scanned two-page spreads) by duplicating it with different crop boxes
export async function splitPages(doc, indices, parts = 2, dir = 'v') {
  const sorted = [...indices].sort((a, b) => b - a);
  for (const i of sorted) {
    const copies = await doc.copyPages(doc, Array(parts - 1).fill(i));
    copies.forEach((c, k) => doc.insertPage(i + 1 + k, c));
    for (let k = 0; k < parts; k++) {
      const p = doc.getPage(i + k); const { x, y, width, height } = p.getCropBox();
      if (dir === 'v') p.setCropBox(x + width * k / parts, y, width / parts, height);
      else p.setCropBox(x, y + height * (parts - 1 - k) / parts, width, height / parts);
    }
  }
}

// ------------------------------------------------------------------ metadata & sanitising
export function sanitize(doc, o) {
  const { PDFName, PDFDict } = L;
  const cat = doc.catalog;
  const removed = [];
  if (o.metadata) {
    if (cat.get(PDFName.of('Metadata'))) { cat.delete(PDFName.of('Metadata')); removed.push('XMP 元数据'); }
    const info = doc.context.trailerInfo.Info;
    if (info) { doc.context.trailerInfo.Info = doc.context.register(doc.context.obj({})); removed.push('文档信息（标题、作者、程序等）'); }
    for (const p of doc.getPages()) p.node.delete(PDFName.of('PieceInfo'));
    cat.delete(PDFName.of('PieceInfo'));
  }
  if (o.js) {
    let n = 0;
    const names = cat.lookupMaybe(PDFName.of('Names'), PDFDict);
    if (names && names.get(PDFName.of('JavaScript'))) { names.delete(PDFName.of('JavaScript')); n++; }
    for (const k of ['OpenAction', 'AA']) if (cat.get(PDFName.of(k))) { cat.delete(PDFName.of(k)); n++; }
    for (const p of doc.getPages()) {
      if (p.node.get(PDFName.of('AA'))) { p.node.delete(PDFName.of('AA')); n++; }
      const annots = p.node.Annots();
      if (annots) for (let i = 0; i < annots.size(); i++) { const a = annots.lookup(i); if (a instanceof PDFDict) { for (const k of ['A', 'AA']) { const act = a.lookup(PDFName.of(k)); if (act instanceof PDFDict && /JavaScript|Launch|SubmitForm|ImportData/.test(String(act.get(PDFName.of('S'))))) { a.delete(PDFName.of(k)); n++; } } } }
    }
    const acro = cat.lookupMaybe(PDFName.of('AcroForm'), PDFDict);
    if (n) removed.push(`${n} 处 JavaScript / 自动动作`);
    void acro;
  }
  if (o.annots) {
    let n = 0;
    for (const p of doc.getPages()) {
      const annots = p.node.Annots(); if (!annots) continue;
      const keep = [];
      for (let i = 0; i < annots.size(); i++) { const a = annots.lookup(i); const st = a instanceof PDFDict ? String(a.get(PDFName.of('Subtype'))) : ''; if (/Link|Widget/.test(st)) keep.push(annots.get(i)); else n++; }
      p.node.set(PDFName.of('Annots'), doc.context.obj(keep));
    }
    if (n) removed.push(`${n} 个批注`);
  }
  if (o.attachments) {
    const names = cat.lookupMaybe(PDFName.of('Names'), PDFDict);
    if (names && names.get(PDFName.of('EmbeddedFiles'))) { names.delete(PDFName.of('EmbeddedFiles')); removed.push('嵌入的附件'); }
  }
  if (o.hiddenLayers) {
    const oc = cat.lookupMaybe(PDFName.of('OCProperties'), PDFDict);
    if (oc) { cat.delete(PDFName.of('OCProperties')); removed.push('图层设置（隐藏图层将变为可见）'); }
  }
  if (o.forms) { const acro = cat.get(PDFName.of('AcroForm')); if (acro) { try { doc.getForm().flatten(); removed.push('表单（已拍平为页面内容）'); } catch { /* ignore */ } } }
  return removed;
}

// ------------------------------------------------------------------ PDF/A-2B pre-flight
// fonts: [{ name, embedded, type3 }] from pdf.js; returns [{ ok, level: 'error'|'warn', text, fix? }]
export function pdfaCheck(doc, { fonts = [], encrypted = false } = {}) {
  const { PDFName, PDFDict, PDFStream, PDFArray } = L;
  const res = [];
  const add = (ok, text, level = 'error') => res.push({ ok, text, level });
  add(!encrypted, '文件不能加密');
  const cat = doc.catalog;
  const meta = cat.lookupMaybe(PDFName.of('Metadata'), PDFStream);
  let xmp = '';
  if (meta) { try { xmp = new TextDecoder().decode(L.decodePDFRawStream ? L.decodePDFRawStream(meta).decode() : meta.getContents()); } catch { xmp = ''; } }
  add(!!meta, '包含 XMP 元数据');
  add(/pdfaid:part\s*=\s*["']?2|<pdfaid:part>2/.test(xmp), 'XMP 声明 PDF/A-2（pdfaid:part=2）');
  const oi = cat.lookupMaybe(PDFName.of('OutputIntents'), PDFArray);
  add(!!(oi && oi.size()), '包含输出意图（OutputIntent，如 sRGB ICC）');
  add(!!doc.context.trailerInfo.ID, '文件尾包含文档 ID');
  const missing = fonts.filter(x => !x.embedded);
  add(!missing.length, missing.length ? `所有字体必须嵌入（未嵌入：${missing.map(x => x.name).slice(0, 6).join('、')}）` : '所有字体已嵌入');
  let js = !!(cat.lookupMaybe(PDFName.of('Names'), PDFDict) || { get: () => null }).get?.(PDFName.of('JavaScript'));
  let lzw = 0, noAP = 0, noPrint = 0, embedded = 0, transfer = 0, launch = 0;
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    const dict = obj instanceof PDFStream ? obj.dict : obj instanceof PDFDict ? obj : null;
    if (!dict) continue;
    const filt = dict.get(PDFName.of('Filter'));
    if (filt && /LZWDecode/.test(String(filt))) lzw++;
    const type = String(dict.get(PDFName.of('Type')) || ''), sub = String(dict.get(PDFName.of('Subtype')) || ''), s = String(dict.get(PDFName.of('S')) || '');
    if (s === '/JavaScript') js = true;
    if (s === '/Launch') launch++;
    if (type === '/EmbeddedFile' || type === '/Filespec' && dict.get(PDFName.of('EF'))) embedded++;
    if (dict.get(PDFName.of('TR')) || dict.get(PDFName.of('TR2'))) transfer++;
    if (type === '/Annot' && sub !== '/Popup' && sub !== '/Link') {
      if (!dict.get(PDFName.of('AP'))) noAP++;
      const fl = dict.get(PDFName.of('F')); const fv = fl && fl.asNumber ? fl.asNumber() : 0;
      if (!(fv & 4)) noPrint++;
    }
  }
  add(!js, '不能包含 JavaScript');
  add(!launch, '不能包含启动外部程序的动作');
  add(!lzw, '不能使用 LZW 压缩');
  add(!transfer, '不能使用传递函数（TR）');
  add(!noAP, noAP ? `${noAP} 个批注缺少外观流（AP）` : '所有批注都有外观流');
  add(!noPrint, noPrint ? `${noPrint} 个批注没有设置“打印”标志（可自动修复）` : '批注均设置“打印”标志');
  add(!embedded, embedded ? `含 ${embedded} 个附件：PDF/A-2 只允许嵌入 PDF/A 文件` : '无附件', embedded ? 'warn' : 'error');
  return res;
}
export function pdfaFix(doc) {
  const { PDFName, PDFDict } = L;
  let n = 0;
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFDict)) continue;
    if (String(obj.get(PDFName.of('Type'))) === '/Annot' && String(obj.get(PDFName.of('Subtype'))) !== '/Popup') {
      const fl = obj.get(PDFName.of('F')); const v = fl && fl.asNumber ? fl.asNumber() : 0;
      if (!(v & 4)) { obj.set(PDFName.of('F'), L.PDFNumber.of((v | 4) & ~(1 | 2 | 32))); n++; }
    }
  }
  const sanitized = sanitize(doc, { js: true });
  return { fixedAnnots: n, removed: sanitized };
}
