/* ===================== art: portraits (WebP) + procedural monsters / servants ===================== */
/* ART_INLINE is injected by build.py for the artifact build; the standalone page loads art/<name>.webp from its own folder. */
const ART_SET = new Set(typeof ART_NAMES !== 'undefined' ? ART_NAMES : []);
/* the web build also has art/hd/<name>.webp (native render resolution) for big / retina screens */
const HD_SET = new Set(typeof HD_NAMES !== 'undefined' ? HD_NAMES : []);
function ART(name) {
  if (typeof ART_INLINE !== 'undefined' && ART_INLINE[name]) return ART_INLINE[name];
  return (HD_SET.has(name) ? 'art/hd/' : 'art/') + name + '.webp';
}
const hasArt = n => ART_SET.has(n);
/* portrait of a companion / npc with an expression; falls back to _n. */
const FACE_FB = { y: ['h'], w: ['h'], l: ['y', 'h'], p: ['y', 'h'] };
/* round 17: a companion whose portraits are not delivered yet gets a drawn placeholder (element colour + her name) instead of a 404 */
const PH_CACHE = {};
function heroPlaceholder(id) {
  if (PH_CACHE[id]) return PH_CACHE[id];
  const Hh = HEROES[id], c = (ELEM[Hh.e] || ELEM.none).c, nm = String(Hh.n).replace(/[<>&"']/g, '');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><defs><radialGradient id="g" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="' + c + '" stop-opacity=".55"/><stop offset="1" stop-color="#120d1c"/></radialGradient></defs>' +
    '<rect width="300" height="400" fill="url(#g)"/><circle cx="150" cy="140" r="62" fill="#000" opacity=".35"/><path d="M40 400c10-120 60-170 110-170s100 50 110 170z" fill="#000" opacity=".35"/>' +
    '<text x="150" y="165" font-size="72" text-anchor="middle" fill="' + c + '" font-family="serif">' + nm.slice(0, 1) + '</text><text x="150" y="372" font-size="34" text-anchor="middle" fill="#fff" opacity=".85" font-family="sans-serif">' + nm + '</text></svg>';
  return (PH_CACHE[id] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}
function face(id, ex = 'n') { const k = id + '_' + ex; if (hasArt(k)) return ART(k); for (const f of FACE_FB[ex] || []) if (hasArt(id + '_' + f)) return ART(id + '_' + f); if (!hasArt(id + '_n') && !hasArt(id) && typeof HEROES !== 'undefined' && HEROES[id]) return heroPlaceholder(id); return ART(hasArt(id + '_n') ? id + '_n' : id); }
const EMOTE = { h: '♪', a: '💢', s: '💧', u: '❗', y: '💗', w: '✨', l: '💕', p: '💋' };
/* full-body picture; from bond ♥6 a companion's second (bond) portrait can be shown — S.heroes[id].pic picks it */
const hasFull2 = id => hasArt(id + '_full2');
function heroFull(id, alt) {
  const h = typeof S !== 'undefined' && S && S.heroes ? S.heroes[id] : null;
  const two = alt != null ? alt : !!(h && h.pic && (h.bond || 0) >= 6);
  if (two && hasFull2(id)) return ART(id + '_full2');
  return hasArt(id + '_full') ? ART(id + '_full') : face(id);
}

/* ---------- procedural monsters ---------- */
const PAL = {
  slime: ['#6fd3ff', '#2b84c9', '#c9f2ff'], mush: ['#e0566a', '#8c2034', '#fff0d8'], wisp: ['#ffb347', '#d9531a', '#fff3a8'],
  bat: ['#6b4d9a', '#2d1d4a', '#d7b8ff'], umbrella: ['#d94e4e', '#7a1f24', '#f3e2c0'], lantern: ['#ff8a3d', '#a83a14', '#ffe08a'],
  foxfire: ['#7ad7ff', '#2a6fbf', '#e8fbff'], cat: ['#3a3550', '#14111f', '#ffe066'], snow: ['#eaf6ff', '#8ab4d8', '#ffffff'],
  jelly: ['#ff9ad8', '#a8459a', '#fff0fb'], gargoyle: ['#8d9098', '#4a4d55', '#c8ccd4'], dog: ['#e9e2d0', '#5a5246', '#ff6a4a'],
  pumpkin: ['#ff9a2e', '#b2520a', '#ffe36a'], bird: ['#efe8dc', '#5d5368', '#9fe6ff'], imp: ['#e64a5a', '#7a1828', '#ffd36a'],
  dragon: ['#ffd56a', '#b4801a', '#fff7d6']
};
const EVO_HUE = [0, 28, -40];
/* per-species stage hues where the name asks for it (青焰魂 = blue flame, 血翼蝠 = blood red) */
const EVO_HUE_SP = { wisp: [0, 20, 170], bat: [0, 80, -40], dragon: [0, -14, 0] };
const ELC = { fire: ['#ff7a45', '#ffd36a'], water: ['#4fb3ff', '#c9f2ff'], wood: ['#6fcf5a', '#d9ffb0'], light: ['#ffd75a', '#fff7d6'], dark: ['#b07cff', '#f0dcff'], none: ['#d8d8e8', '#ffffff'] };
function lighten(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; r = Math.round(r + (255 - r) * k); g = Math.round(g + (255 - g) * k); b = Math.round(b + (255 - b) * k); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
function darken(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; return '#' + ((1 << 24) + (Math.round(r * (1 - k)) << 16) + (Math.round(g * (1 - k)) << 8) + Math.round(b * (1 - k))).toString(16).slice(1); }
const PET_CACHE = {};
function petImg(sp, evo = 0) {
  const k = sp + evo; if (PET_CACHE[k]) return PET_CACHE[k];
  const c = document.createElement('canvas'); c.width = c.height = 288; const g = c.getContext('2d');
  g.scale(2.88, 2.88); drawPet(g, sp, evo);
  return PET_CACHE[k] = c.toDataURL('image/png');
}
function drawPet(g, sp, evo) {
  let [base, dark, hi] = PAL[sp] || PAL.slime;
  const L = 3, ol = darken(dark, 0.35);
  /* every filled part gets soft light from the top-left, a core shadow bottom-right and the species' surface texture, then a coloured outline */
  let sd = 7; for (const ch of sp) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const R = () => (sd = (sd * 1103515245 + 12345) >>> 0) / 4294967296;
  const fillS = (grad) => {
    g.fillStyle = grad; g.fill();
    g.save(); g.clip();
    const sh = g.createLinearGradient(22, 14, 84, 96); sh.addColorStop(0, 'rgba(255,255,255,.2)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(0.7, 'rgba(20,0,40,0)'); sh.addColorStop(1, 'rgba(20,0,40,.26)');
    g.fillStyle = sh; g.fillRect(0, 0, 100, 100);
    if (TEXF[sp]) TEXF[sp]();
    g.restore();
    g.lineWidth = L; g.strokeStyle = ol; g.lineJoin = 'round'; g.stroke();
    g.lineWidth = 0.8; g.strokeStyle = 'rgba(255,255,255,.18)'; g.stroke();
  };
  let p = null; /* texture strokes use Path2D so the part's own path survives for the outline */
  const TEXF = {
    gargoyle() { const s0 = sd; for (let i = 0; i < 70; i++) { const x = R() * 100, y = R() * 100, r = 0.4 + R() * 1.1; p = new Path2D(); p.arc(x, y, r, 0, 7); g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.16)'; g.fill(p); }
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 0.7; for (let i = 0; i < 4; i++) { let x = 30 + R() * 40, y = 40 + R() * 40; p = new Path2D(); p.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 8; y += 2 + R() * 4; p.lineTo(x, y); } g.stroke(p); } sd = s0; },
    dragon() { g.strokeStyle = 'rgba(120,70,0,.22)'; g.lineWidth = 0.6; for (let y = 20; y < 96; y += 4.2) for (let x = (y / 4.2 % 2) * 2.5; x < 100; x += 5) { p = new Path2D(); p.arc(x, y, 2.5, 0.15, Math.PI - 0.15); g.stroke(p); } },
    bird() { g.strokeStyle = 'rgba(80,60,100,.2)'; g.lineWidth = 0.6; for (let y = 34; y < 96; y += 3.6) for (let x = (y / 3.6 % 2) * 2.2; x < 100; x += 4.4) { p = new Path2D(); p.arc(x, y, 2.2, 0, Math.PI); g.stroke(p); } },
    slime() { const s0 = sd; for (let i = 0; i < 9; i++) { const x = 25 + R() * 50, y = 40 + R() * 45, r = 1 + R() * 2.6; p = new Path2D(); p.arc(x, y, r, 0, 7); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(p); p = new Path2D(); p.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, 7); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(p); } sd = s0; },
    jelly() { const q = g.createRadialGradient(50, 44, 2, 50, 44, 30); q.addColorStop(0, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 100, 100); },
    snow() { const s0 = sd; for (let i = 0; i < 26; i++) { const x = R() * 100, y = R() * 100; p = new Path2D(); p.arc(x, y, 0.5 + R() * 0.6, 0, 7); g.fillStyle = 'rgba(160,210,255,.55)'; g.fill(p); } sd = s0; },
    cat() { g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 0.6; const s0 = sd; for (let i = 0; i < 60; i++) { const x = R() * 100, y = 30 + R() * 65; p = new Path2D(); p.moveTo(x, y); p.lineTo(x + (R() - 0.5) * 2, y + 2.5); g.stroke(p); } sd = s0; },
    dog() { g.strokeStyle = 'rgba(90,70,50,.25)'; g.lineWidth = 0.7; [[36, 40], [62, 38], [44, 74], [58, 80]].forEach(([x, y]) => { p = new Path2D(); p.moveTo(x, y); p.lineTo(x + 3, y + 3); p.lineTo(x + 1, y + 6); g.stroke(p); }); },
    umbrella() { g.strokeStyle = 'rgba(255,240,220,.12)'; g.lineWidth = 0.5; for (let i = 0; i < 30; i++) { const x = 15 + i * 2.4; p = new Path2D(); p.moveTo(x, 10); p.lineTo(x + 6, 75); g.stroke(p); } },
    pumpkin() { g.strokeStyle = 'rgba(120,50,0,.22)'; g.lineWidth = 0.8; for (const x of [26, 38, 50, 62, 74]) { p = new Path2D(); p.moveTo(x, 36); p.quadraticCurveTo(x + (x - 50) * 0.25, 62, x, 90); g.stroke(p); } },
    mush() { g.strokeStyle = 'rgba(120,40,40,.18)'; g.lineWidth = 0.5; for (let x = 16; x < 86; x += 3) { p = new Path2D(); p.moveTo(x, 58); p.lineTo(50 + (x - 50) * 0.6, 63); g.stroke(p); } },
    imp() { const q = g.createRadialGradient(50, 58, 4, 50, 58, 26); q.addColorStop(0, 'rgba(255,200,120,.18)'); q.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 100, 100); },
    wisp() { const q = g.createRadialGradient(50, 62, 2, 50, 62, 28); q.addColorStop(0, 'rgba(255,255,230,.45)'); q.addColorStop(1, 'rgba(255,255,230,0)'); g.fillStyle = q; g.fillRect(0, 0, 100, 100); },
    foxfire() { const q = g.createRadialGradient(50, 60, 2, 50, 60, 30); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 100, 100); },
    lantern() { const q = g.createRadialGradient(50, 56, 2, 50, 56, 26); q.addColorStop(0, 'rgba(255,250,200,.4)'); q.addColorStop(1, 'rgba(255,250,200,0)'); g.fillStyle = q; g.fillRect(0, 0, 100, 100); }
  };
  const IRIS = darken(base, 0.3);
  const rg = (x, y, r, a = base, b = dark) => { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.1); q.addColorStop(0, lighten(a, 0.35)); q.addColorStop(0.55, a); q.addColorStop(1, b); return q; };
  const ell = (x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
  const eye = (x, y, r, glow) => {
    ell(x, y, r, r * 1.15); g.fillStyle = glow ? glow : '#fff'; g.fill();
    g.save(); ell(x, y, r, r * 1.15); g.clip();
    if (!glow) {
      ell(x, y - r * 1.05, r * 1.4, r * 0.7); g.fillStyle = 'rgba(80,60,120,.22)'; g.fill();
      const ir = g.createRadialGradient(x + r * 0.1, y + r * 0.4, r * 0.05, x + r * 0.12, y + r * 0.15, r * 0.8); ir.addColorStop(0, lighten(IRIS, 0.55)); ir.addColorStop(0.55, IRIS); ir.addColorStop(1, darken(IRIS, 0.6));
      ell(x + r * 0.12, y + r * 0.15, r * 0.66, r * 0.82); g.fillStyle = ir; g.fill();
      ell(x + r * 0.12, y + r * 0.18, r * 0.3, r * 0.4); g.fillStyle = '#120a1c'; g.fill();
    } else { const q = g.createRadialGradient(x, y, 0, x, y, r * 1.1); q.addColorStop(0, '#fff'); q.addColorStop(0.5, glow); q.addColorStop(1, darken(glow, 0.35)); g.fillStyle = q; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); }
    g.restore();
    ell(x, y, r, r * 1.15); g.lineWidth = 1.6; g.strokeStyle = ol; g.stroke();
    g.beginPath(); g.ellipse(x, y, r * 1.02, r * 1.17, 0, Math.PI * 1.08, Math.PI * 1.92); g.lineWidth = 2.6; g.strokeStyle = darken(ol, 0.3); g.stroke();
    ell(x - r * 0.22, y - r * 0.28, r * 0.3, r * 0.3); g.fillStyle = '#fff'; g.fill();
    ell(x + r * 0.32, y + r * 0.42, r * 0.13, r * 0.13); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
  };
  const blush = (x, y) => { ell(x, y, 5, 3); g.fillStyle = 'rgba(255,110,140,.45)'; g.fill(); };
  const smile = (x, y, w, open) => { g.beginPath(); if (open) { g.moveTo(x - w, y); g.quadraticCurveTo(x, y + w * 1.4, x + w, y); g.closePath(); g.fillStyle = '#5a1a2a'; g.fill(); g.strokeStyle = ol; g.lineWidth = 2; g.stroke(); } else { g.moveTo(x - w, y); g.quadraticCurveTo(x, y + w, x + w, y); g.strokeStyle = ol; g.lineWidth = 2.2; g.stroke(); } };
  const fang = (x, y) => { g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x, y + 4); g.lineTo(x + 2, y); g.fillStyle = '#fff'; g.fill(); };
  const E = (typeof SPECIES !== 'undefined' && SPECIES[sp]) ? SPECIES[sp].e : 'none', EC = ELC[E] || ELC.none;
  /* ground shadow (bigger monsters cast a bigger one) */
  { const q = g.createRadialGradient(50, 92, 1, 50, 92, 24 + evo * 4); q.addColorStop(0, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); ell(50, 92, 24 + evo * 4, 5 + evo); g.fillStyle = q; g.fill(); }
  if (evo === 2) { ell(50, 54, 47, 44); const a = g.createRadialGradient(50, 54, 8, 50, 54, 48); a.addColorStop(0, EC[0] + '00'); a.addColorStop(0.62, EC[0] + '40'); a.addColorStop(1, EC[0] + '00'); g.fillStyle = a; g.fill(); }
  const hue = (EVO_HUE_SP[sp] || EVO_HUE)[evo];
  const FIL = evo ? 'hue-rotate(' + hue + 'deg) saturate(' + (1 + evo * 0.15) + ')' : 'none';
  const nof = f => { g.filter = 'none'; f(); g.filter = FIL; };
  const sc = [0.86, 0.94, 1][evo]; g.save(); g.translate(50, 92); g.scale(sc, sc); g.translate(-50, -92);
  g.filter = FIL;
  const S = {
    slime() { g.beginPath(); g.moveTo(18, 86); g.bezierCurveTo(14, 60, 30, 26, 50, 26); g.bezierCurveTo(70, 26, 86, 60, 82, 86); g.quadraticCurveTo(50, 94, 18, 86); fillS(rg(50, 62, 38));
      ell(38, 40, 7, 4, -0.6); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); eye(40, 62, 6); eye(60, 62, 6); blush(32, 72); blush(68, 72); smile(50, 72, 5); },
    mush() { g.beginPath(); g.moveTo(36, 88); g.quadraticCurveTo(34, 60, 40, 56); g.lineTo(60, 56); g.quadraticCurveTo(66, 60, 64, 88); g.closePath(); fillS(rg(50, 72, 18, hi, darken(hi, 0.25)));
      g.beginPath(); g.moveTo(12, 58); g.bezierCurveTo(12, 22, 88, 22, 88, 58); g.quadraticCurveTo(50, 66, 12, 58); fillS(rg(50, 42, 38));
      [[30, 42, 6], [52, 34, 7], [70, 46, 5], [42, 52, 3.5]].forEach(([x, y, r]) => { ell(x, y, r, r * 0.8); g.fillStyle = '#fff6e8'; g.fill(); });
      eye(44, 70, 4); eye(57, 70, 4); smile(50, 79, 3.5); },
    wisp() { g.beginPath(); g.moveTo(50, 12); g.bezierCurveTo(62, 30, 82, 46, 76, 68); g.bezierCurveTo(72, 86, 28, 86, 24, 68); g.bezierCurveTo(20, 50, 40, 36, 50, 12); const q = g.createLinearGradient(50, 12, 50, 86); q.addColorStop(0, hi); q.addColorStop(0.5, base); q.addColorStop(1, dark); g.fillStyle = q; g.fill(); g.lineWidth = L; g.strokeStyle = ol; g.stroke();
      g.beginPath(); g.moveTo(50, 40); g.bezierCurveTo(58, 52, 64, 60, 60, 72); g.bezierCurveTo(56, 80, 44, 80, 40, 72); g.bezierCurveTo(36, 62, 44, 52, 50, 40); g.fillStyle = 'rgba(255,250,210,.75)'; g.fill();
      eye(42, 66, 4.5); eye(58, 66, 4.5); smile(50, 74, 3, 1); },
    bat() { const wing = s => { g.beginPath(); g.moveTo(50 + s * 14, 52); g.quadraticCurveTo(50 + s * 34, 26, 50 + s * 46, 36); g.lineTo(50 + s * 40, 48); g.lineTo(50 + s * 44, 58); g.lineTo(50 + s * 34, 60); g.lineTo(50 + s * 34, 70); g.quadraticCurveTo(50 + s * 22, 62, 50 + s * 14, 66); g.closePath(); fillS(rg(50 + s * 30, 48, 20, darken(base, 0.1), dark)); };
      wing(-1); wing(1); g.beginPath(); g.moveTo(36, 40); g.lineTo(34, 22); g.lineTo(44, 34); g.moveTo(64, 40); g.lineTo(66, 22); g.lineTo(56, 34); fillS(base);
      ell(50, 58, 22, 22); fillS(rg(50, 56, 22)); eye(42, 56, 5); eye(58, 56, 5); smile(50, 66, 4); fang(46, 66); fang(54, 66); },
    umbrella() { g.beginPath(); g.moveTo(50, 8); g.lineTo(84, 70); g.quadraticCurveTo(50, 78, 16, 70); g.closePath(); fillS(rg(50, 44, 40));
      g.strokeStyle = darken(base, 0.35); g.lineWidth = 1.6; [-24, -10, 10, 24].forEach(dx => { g.beginPath(); g.moveTo(50, 10); g.lineTo(50 + dx, 72); g.stroke(); });
      g.beginPath(); g.moveTo(47, 74); g.lineTo(47, 90); g.lineTo(53, 90); g.lineTo(53, 74); fillS('#b58552'); eye(50, 44, 10);
      g.beginPath(); g.moveTo(44, 60); g.quadraticCurveTo(50, 68, 56, 60); g.lineTo(54, 80); g.quadraticCurveTo(50, 86, 48, 78); g.closePath(); g.fillStyle = '#ff6a8a'; g.fill(); g.lineWidth = 2; g.strokeStyle = ol; g.stroke(); },
    lantern() { g.beginPath(); g.ellipse(50, 56, 30, 34, 0, 0, Math.PI * 2); const q = g.createRadialGradient(50, 56, 4, 50, 56, 36); q.addColorStop(0, hi); q.addColorStop(0.6, base); q.addColorStop(1, dark); g.fillStyle = q; g.fill(); g.lineWidth = L; g.strokeStyle = ol; g.stroke();
      g.strokeStyle = darken(base, 0.3); g.lineWidth = 1.5; for (let y = 32; y <= 80; y += 8) { const w = Math.sqrt(Math.max(0, 1 - ((y - 56) / 34) ** 2)) * 30; g.beginPath(); g.moveTo(50 - w, y); g.lineTo(50 + w, y); g.stroke(); }
      g.beginPath(); g.rect(38, 18, 24, 6); g.rect(38, 88, 24, 5); fillS('#3a2a20'); eye(50, 50, 8);
      g.beginPath(); g.moveTo(36, 66); g.quadraticCurveTo(50, 80, 64, 66); g.quadraticCurveTo(50, 72, 36, 66); g.fillStyle = '#5a1a2a'; g.fill(); g.strokeStyle = ol; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.moveTo(52, 70); g.quadraticCurveTo(58, 86, 50, 88); g.quadraticCurveTo(46, 80, 48, 70); g.fillStyle = '#ff6a8a'; g.fill(); },
    foxfire() { g.beginPath(); g.moveTo(26, 80); g.bezierCurveTo(16, 60, 22, 40, 30, 22); g.lineTo(40, 40); g.quadraticCurveTo(50, 34, 60, 40); g.lineTo(70, 22); g.bezierCurveTo(78, 40, 84, 60, 74, 80); g.quadraticCurveTo(50, 92, 26, 80);
      const q = g.createLinearGradient(50, 20, 50, 90); q.addColorStop(0, hi); q.addColorStop(0.5, base); q.addColorStop(1, dark); g.fillStyle = q; g.fill(); g.lineWidth = L; g.strokeStyle = ol; g.stroke();
      [[-1, 1], [1, 1]].forEach(([s]) => { g.beginPath(); g.moveTo(50 + s * 22, 78); g.quadraticCurveTo(50 + s * 44, 70, 50 + s * 40, 50); g.quadraticCurveTo(50 + s * 36, 66, 50 + s * 18, 70); g.fillStyle = lighten(base, 0.3); g.fill(); });
      const e2 = (x, s) => { g.beginPath(); g.moveTo(x - 6, 58); g.quadraticCurveTo(x, 52 - 2 * s, x + 6, 58); g.strokeStyle = ol; g.lineWidth = 2.4; g.stroke(); }; e2(40, 0); e2(60, 0); blush(34, 66); blush(66, 66); smile(50, 68, 3); },
    cat() { g.beginPath(); g.moveTo(26, 90); g.quadraticCurveTo(20, 58, 32, 44); g.lineTo(28, 20); g.lineTo(44, 34); g.quadraticCurveTo(50, 32, 56, 34); g.lineTo(72, 20); g.lineTo(68, 44); g.quadraticCurveTo(80, 58, 74, 90); g.closePath(); fillS(rg(50, 58, 34));
      g.beginPath(); g.moveTo(72, 84); g.quadraticCurveTo(96, 80, 90, 56); g.lineWidth = 6; g.strokeStyle = ol; g.stroke(); g.lineWidth = 3.5; g.strokeStyle = base; g.stroke();
      eye(40, 54, 6.5, hi); eye(60, 54, 6.5, hi); g.fillStyle = '#14111f'; ell(40, 54, 1.6, 5); g.fill(); ell(60, 54, 1.6, 5); g.fill(); smile(50, 64, 3); },
    snow() { ell(50, 62, 30, 28); fillS(rg(50, 58, 30)); ell(50, 30, 18, 16); fillS(rg(50, 28, 18));
      g.beginPath(); g.moveTo(34, 44); g.quadraticCurveTo(50, 52, 66, 44); g.lineTo(66, 50); g.quadraticCurveTo(50, 58, 34, 50); g.closePath(); fillS('#ff6a6a');
      g.beginPath(); g.moveTo(22, 60); g.lineTo(8, 50); g.moveTo(78, 60); g.lineTo(92, 50); g.strokeStyle = '#7a5230'; g.lineWidth = 3; g.stroke();
      eye(44, 28, 3.6); eye(56, 28, 3.6); blush(38, 34); blush(62, 34); g.beginPath(); g.moveTo(50, 32); g.lineTo(58, 34); g.lineTo(50, 35); g.fillStyle = '#ff9a3a'; g.fill();
      [56, 66, 76].forEach(y => { ell(50, y, 2.4, 2.4); g.fillStyle = '#4a5a6a'; g.fill(); }); },
    jelly() { for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(50 + i * 9, 58); g.bezierCurveTo(50 + i * 9 - 6, 72, 50 + i * 9 + 6, 80, 50 + i * 10, 94); g.strokeStyle = lighten(base, 0.2); g.lineWidth = 3; g.stroke(); }
      g.beginPath(); g.moveTo(18, 60); g.bezierCurveTo(16, 22, 84, 22, 82, 60); g.quadraticCurveTo(66, 54, 50, 62); g.quadraticCurveTo(34, 54, 18, 60); g.globalAlpha = 0.92; fillS(rg(50, 42, 34)); g.globalAlpha = 1;
      ell(36, 34, 6, 3.5, -0.5); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); eye(42, 46, 4.5); eye(58, 46, 4.5); smile(50, 53, 3); },
    gargoyle() { const wing = s => { g.beginPath(); g.moveTo(50 + s * 18, 48); g.lineTo(50 + s * 44, 30); g.lineTo(50 + s * 40, 46); g.lineTo(50 + s * 46, 54); g.lineTo(50 + s * 22, 62); g.closePath(); fillS(darken(base, 0.15)); }; wing(-1); wing(1);
      g.beginPath(); g.moveTo(24, 90); g.lineTo(24, 46); g.quadraticCurveTo(50, 22, 76, 46); g.lineTo(76, 90); g.closePath(); fillS(rg(50, 58, 34));
      g.beginPath(); g.moveTo(32, 36); g.lineTo(26, 18); g.lineTo(40, 30); g.moveTo(68, 36); g.lineTo(74, 18); g.lineTo(60, 30); fillS(darken(base, 0.2));
      g.beginPath(); g.moveTo(30, 74); g.lineTo(38, 80); g.lineTo(34, 86); g.moveTo(66, 70); g.lineTo(60, 78); g.strokeStyle = darken(base, 0.4); g.lineWidth = 1.5; g.stroke();
      eye(40, 52, 5, '#ff7a3a'); eye(60, 52, 5, '#ff7a3a'); g.beginPath(); g.moveTo(40, 66); g.lineTo(60, 66); g.strokeStyle = ol; g.lineWidth = 2.5; g.stroke(); fang(44, 66); fang(56, 66); },
    dog() { ell(50, 72, 26, 18); fillS(rg(50, 70, 26, '#4a4038', '#221c18'));
      g.beginPath(); g.moveTo(26, 48); g.lineTo(20, 26); g.lineTo(36, 36); g.moveTo(74, 48); g.lineTo(80, 26); g.lineTo(64, 36); fillS('#4a4038');
      ell(50, 48, 24, 20); fillS(rg(50, 44, 24)); ell(50, 60, 12, 8); fillS(lighten(base, 0.2));
      eye(40, 46, 6, '#1b1426'); eye(60, 46, 6, '#1b1426'); ell(40, 47, 2.4, 2.4); g.fillStyle = hi; g.fill(); ell(60, 47, 2.4, 2.4); g.fill();
      ell(50, 56, 4, 3); g.fillStyle = '#1b1426'; g.fill();
      g.beginPath(); g.rect(30, 64, 40, 6); fillS('#fffaf0'); [30, 70].forEach(x => { ell(x, 63, 4, 4); fillS('#fffaf0'); ell(x, 71, 4, 4); fillS('#fffaf0'); }); },
    pumpkin() { [[-18, 22], [18, 22], [0, 24]].forEach(([dx, rx]) => { ell(50 + dx, 62, rx, 28); fillS(rg(50 + dx, 58, rx + 6)); });
      g.beginPath(); g.moveTo(48, 34); g.quadraticCurveTo(46, 22, 54, 16); g.lineWidth = 5; g.strokeStyle = '#4a7a2a'; g.stroke();
      const glow = '#fff07a'; const tri = (x) => { g.beginPath(); g.moveTo(x - 6, 60); g.lineTo(x, 50); g.lineTo(x + 6, 60); g.closePath(); g.fillStyle = glow; g.fill(); g.strokeStyle = ol; g.lineWidth = 1.8; g.stroke(); }; tri(39); tri(61);
      g.beginPath(); g.moveTo(34, 70); g.lineTo(40, 76); g.lineTo(46, 70); g.lineTo(50, 78); g.lineTo(54, 70); g.lineTo(60, 76); g.lineTo(66, 70); g.quadraticCurveTo(50, 88, 34, 70); g.fillStyle = glow; g.fill(); g.strokeStyle = ol; g.lineWidth = 1.8; g.stroke(); },
    bird() { g.beginPath(); g.moveTo(26, 60); g.quadraticCurveTo(6, 44, 14, 30); g.quadraticCurveTo(28, 46, 36, 50); g.closePath(); fillS(darken(base, 0.1));
      g.beginPath(); g.moveTo(74, 60); g.quadraticCurveTo(94, 44, 86, 30); g.quadraticCurveTo(72, 46, 64, 50); g.closePath(); fillS(darken(base, 0.1));
      ell(50, 60, 24, 24); fillS(rg(50, 56, 24)); g.strokeStyle = darken(dark, 0.1); g.lineWidth = 1.6; [62, 68, 74].forEach(y => { g.beginPath(); g.moveTo(40, y); g.quadraticCurveTo(50, y + 3, 60, y); g.stroke(); });
      eye(42, 50, 5, hi); eye(58, 50, 5, hi); g.beginPath(); g.moveTo(46, 56); g.lineTo(54, 56); g.lineTo(50, 63); g.closePath(); g.fillStyle = '#ffb84a'; g.fill(); g.strokeStyle = ol; g.lineWidth = 1.5; g.stroke();
      g.beginPath(); g.moveTo(44, 84); g.lineTo(42, 92); g.moveTo(56, 84); g.lineTo(58, 92); g.strokeStyle = ol; g.lineWidth = 2; g.stroke(); },
    imp() { const wing = s => { g.beginPath(); g.moveTo(50 + s * 16, 52); g.quadraticCurveTo(50 + s * 36, 30, 50 + s * 44, 40); g.lineTo(50 + s * 34, 52); g.lineTo(50 + s * 38, 62); g.quadraticCurveTo(50 + s * 26, 60, 50 + s * 18, 64); g.closePath(); fillS('#4a1a2a'); }; wing(-1); wing(1);
      g.beginPath(); g.moveTo(68, 78); g.quadraticCurveTo(92, 82, 86, 62); g.lineTo(92, 58); g.lineTo(84, 56); g.strokeStyle = ol; g.lineWidth = 3; g.stroke();
      ell(50, 62, 24, 26); fillS(rg(50, 58, 24)); g.beginPath(); g.moveTo(34, 42); g.quadraticCurveTo(26, 26, 34, 18); g.quadraticCurveTo(36, 32, 42, 38); g.moveTo(66, 42); g.quadraticCurveTo(74, 26, 66, 18); g.quadraticCurveTo(64, 32, 58, 38); fillS(hi);
      eye(42, 58, 5); eye(58, 58, 5); g.beginPath(); g.moveTo(38, 70); g.quadraticCurveTo(50, 82, 62, 70); g.strokeStyle = ol; g.lineWidth = 2.4; g.stroke(); fang(44, 72); fang(56, 72); },
    dragon() { const wing = s => { g.beginPath(); g.moveTo(50 + s * 14, 50); g.quadraticCurveTo(50 + s * 30, 18, 50 + s * 46, 26); g.lineTo(50 + s * 40, 40); g.lineTo(50 + s * 46, 46); g.lineTo(50 + s * 36, 52); g.quadraticCurveTo(50 + s * 26, 56, 50 + s * 16, 60); g.closePath(); fillS(rg(50 + s * 30, 40, 22, lighten(base, 0.1), dark)); }; wing(-1); wing(1);
      g.beginPath(); g.moveTo(66, 82); g.quadraticCurveTo(90, 86, 88, 68); g.lineWidth = 7; g.strokeStyle = ol; g.stroke(); g.lineWidth = 4.5; g.strokeStyle = base; g.stroke();
      ell(50, 70, 22, 20); fillS(rg(50, 68, 22)); ell(50, 74, 12, 12); fillS(hi);
      ell(50, 42, 20, 17); fillS(rg(50, 38, 20)); g.beginPath(); g.moveTo(38, 30); g.lineTo(32, 14); g.lineTo(44, 26); g.moveTo(62, 30); g.lineTo(68, 14); g.lineTo(56, 26); fillS('#fff3d0');
      eye(42, 42, 5); eye(58, 42, 5); ell(46, 50, 1.4, 1); ell(54, 50, 1.4, 1); g.fillStyle = ol; g.fill(); smile(50, 52, 4); }
  };
  /* ---- evolution decor: every stage adds parts that match its name ---- */
  const star = (x, y, r, c) => { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fillStyle = c; g.fill(); };
  const flame = (x, y, w, h, c1, c2) => { g.beginPath(); g.moveTo(x, y - h); g.bezierCurveTo(x + w * 0.9, y - h * 0.45, x + w, y, x, y); g.bezierCurveTo(x - w, y, x - w * 0.9, y - h * 0.45, x, y - h); const q = g.createLinearGradient(x, y - h, x, y); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.fill(); g.lineWidth = 1.6; g.strokeStyle = ol; g.stroke(); };
  const crown = (x, y, w, c = '#ffd24a') => { g.beginPath(); g.moveTo(x - w, y + 6); g.lineTo(x - w, y - 2); g.lineTo(x - w / 2, y + 2); g.lineTo(x, y - 6); g.lineTo(x + w / 2, y + 2); g.lineTo(x + w, y - 2); g.lineTo(x + w, y + 6); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#6a4a10'; g.stroke(); ell(x, y - 6, 1.8, 1.8); g.fillStyle = '#ff5a7a'; g.fill(); ell(x - w * 0.55, y + 3, 1.3, 1.3); ell(x + w * 0.55, y + 3, 1.3, 1.3); g.fillStyle = '#5ad0ff'; g.fill(); };
  const leaf = (x, y, l, a, c = '#6fcf5a') => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -l * 0.38, l, 0); g.quadraticCurveTo(l * 0.5, l * 0.38, 0, 0); g.fillStyle = c; g.fill(); g.lineWidth = 1.4; g.strokeStyle = darken(c, 0.5); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.8, 0); g.lineWidth = 0.8; g.stroke(); g.restore(); };
  const line = (pts, w, c) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); g.lineCap = 'round'; g.lineWidth = w + 3.5; g.strokeStyle = ol; g.stroke(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); g.lineCap = 'butt'; };
  const wingB = (s, sz, c) => { g.beginPath(); g.moveTo(50 + s * 12, 54); g.quadraticCurveTo(50 + s * 30 * sz, 12, 50 + s * 47 * sz, 20); g.lineTo(50 + s * 40 * sz, 36); g.lineTo(50 + s * 48 * sz, 44); g.lineTo(50 + s * 37 * sz, 54); g.lineTo(50 + s * 42 * sz, 64); g.quadraticCurveTo(50 + s * 26, 64, 50 + s * 12, 62); g.closePath(); fillS(c); };
  const bell = (x, y, r) => { ell(x, y, r, r); fillS(rg(x, y, r, '#ffd24a', '#a8780a')); g.beginPath(); g.moveTo(x - r * 0.7, y + r * 0.15); g.lineTo(x + r * 0.7, y + r * 0.15); g.strokeStyle = '#6a4a10'; g.lineWidth = 1; g.stroke(); ell(x, y + r * 0.5, r * 0.25, r * 0.25); g.fillStyle = '#6a4a10'; g.fill(); };
  const talis = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.rect(-4, 0, 8, 15); fillS('#f6eed2'); g.strokeStyle = '#c0392b'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 3); g.lineTo(0, 12); g.moveTo(-2.5, 6); g.lineTo(2.5, 6); g.moveTo(-2.5, 9.5); g.lineTo(2.5, 9.5); g.stroke(); g.restore(); };
  const horn = (x, y, s, h, c = '#fff3d0') => { g.beginPath(); g.moveTo(x - 4 * s, y); g.quadraticCurveTo(x - 2 * s, y - h * 0.6, x + 9 * s, y - h); g.quadraticCurveTo(x + 4 * s, y - h * 0.45, x + 5 * s, y + 2); g.closePath(); fillS(c); };
  const cape = c => { g.beginPath(); g.moveTo(34, 48); g.quadraticCurveTo(12, 70, 16, 93); g.quadraticCurveTo(50, 86, 84, 93); g.quadraticCurveTo(88, 70, 66, 48); g.closePath(); fillS(rg(50, 66, 40, c, darken(c, 0.55))); };
  const halo = (x, y, rx) => { ell(x, y, rx, rx * 0.28); g.lineWidth = 5; g.strokeStyle = 'rgba(255,230,140,.35)'; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = '#ffe38a'; g.stroke(); };
  const ftail = (a, l) => { g.save(); g.translate(50, 72); g.rotate(a); g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(-21, -l * 0.55, 0, -l); g.quadraticCurveTo(21, -l * 0.55, 7, 0); g.closePath(); const q = g.createLinearGradient(0, 0, 0, -l); q.addColorStop(0, base); q.addColorStop(1, hi); g.fillStyle = q; g.fill(); g.lineWidth = 2.4; g.strokeStyle = ol; g.stroke(); g.restore(); };
  const mini = (x, y, r, c1, c2) => { ell(x, y, r, r * 0.85); fillS(rg(x, y, r, c1, c2)); eye(x - r * 0.35, y - r * 0.05, r * 0.22); eye(x + r * 0.35, y - r * 0.05, r * 0.22); };
  const BACK = {
    mush(e) { [[26, 87], [74, 87]].forEach(([x, y]) => { ell(x, y, 12, 5); g.fillStyle = 'rgba(235,240,255,.45)'; g.fill(); });
      if (e === 2) [[16, 1], [84, -1]].forEach(([x, s]) => { g.beginPath(); g.rect(x - 3, 74, 6, 14); fillS(hi); g.beginPath(); g.moveTo(x - 11, 76); g.bezierCurveTo(x - 11, 60, x + 11, 60, x + 11, 76); g.closePath(); fillS(rg(x, 70, 11)); }); },
    wisp(e) { [[-1], [1]].forEach(([s]) => flame(50 + s * 27, 76, 7, 20 + e * 4, hi, base)); if (e === 2) [[-12, 24], [12, 24]].forEach(([dx, y]) => flame(50 + dx, y, 5, 14, hi, base)); },
    bat(e) { if (e === 2) nof(() => { g.beginPath(); g.arc(50, 34, 22, 0, Math.PI * 2); g.arc(58, 28, 20, 0, Math.PI * 2, true); g.fillStyle = '#ffe9a0'; g.fill(); }); },
    foxfire(e) { (e === 1 ? [0.85] : [0.62, 0.9, 1.18, 1.45]).forEach(a => { ftail(-a, 60); ftail(a, 60); }); },
    cat(e) { if (e === 2) { line([70, 84, 104, 66, 82, 30], 3.5, base); nof(() => flame(82, 32, 5, 13, '#e8c8ff', '#9a5aff')); nof(() => flame(90, 58, 5, 13, '#e8c8ff', '#9a5aff')); } },
    snow(e) { if (e === 2) [[-1], [1]].forEach(([s]) => { g.beginPath(); g.moveTo(50 + s * 22, 52); g.lineTo(50 + s * 46, 30); g.lineTo(50 + s * 40, 50); g.lineTo(50 + s * 48, 58); g.lineTo(50 + s * 26, 66); g.closePath(); g.globalAlpha = 0.85; fillS(rg(50 + s * 36, 48, 16, '#e8fbff', '#7ac8f0')); g.globalAlpha = 1; }); },
    jelly(e) { if (e === 2) nof(() => { for (let i = -2; i <= 2; i++) { ell(50 + i * 10, 94 - Math.abs(i) * 2, 1.8, 1.8); g.fillStyle = '#fff6a8'; g.fill(); } }); },
    gargoyle(e) { wingB(-1, 1.05, darken(base, 0.18)); wingB(1, 1.05, darken(base, 0.18)); },
    dog(e) { if (e === 2) [[22, -1], [78, 1]].forEach(([x, s]) => { g.beginPath(); g.moveTo(x - 8 * s, 40); g.lineTo(x - 12 * s, 24); g.lineTo(x + 2 * s, 32); fillS('#4a4038'); ell(x, 44, 14, 12); fillS(rg(x, 42, 14)); eye(x - 5, 42, 3.4, '#ff6a4a'); eye(x + 5, 42, 3.4, '#ff6a4a'); ell(x, 50, 2.6, 2); g.fillStyle = '#1b1426'; g.fill(); }); },
    pumpkin(e) { if (e === 2) cape('#5a2a8a'); [[-1], [1]].forEach(([s]) => { line([50 + s * 30, 44, 50 + s * 46, 40, 50 + s * 44, 24], 2.2, '#4a7a2a'); leaf(50 + s * 44, 26, 12, s > 0 ? -1.2 : -1.9, '#5aa03a'); }); },
    bird(e) { if (e === 2) [[-1], [1]].forEach(([s]) => { line([50 + s * 8, 80, 50 + s * 26, 96, 50 + s * 40, 88], 3, darken(base, 0.1)); ell(50 + s * 40, 88, 4, 3); g.fillStyle = hi; g.fill(); }); },
    imp(e) { if (e === 2) cape('#2a1a3a'); g.beginPath(); g.moveTo(82, 92); g.lineTo(86, 30); g.lineWidth = 5; g.strokeStyle = ol; g.stroke(); g.lineWidth = 2.6; g.strokeStyle = '#8a6a4a'; g.stroke();
      g.beginPath(); g.moveTo(78, 34); g.lineTo(78, 24); g.moveTo(86, 32); g.lineTo(87, 18); g.moveTo(94, 34); g.lineTo(95, 24); g.moveTo(77, 34); g.quadraticCurveTo(86, 40, 95, 34); g.lineWidth = 2.6; g.strokeStyle = '#c8ccd8'; g.stroke(); },
    dragon(e) { [[-1], [1]].forEach(([s]) => wingB(s, 1 + e * 0.05, darken(base, 0.08))); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(40 + i * 10, 56); g.lineTo(45 + i * 10, 44 - (i === 1 ? 4 : 0)); g.lineTo(50 + i * 10, 56); fillS(hi); } }
  };
  const FRONT = {
    slime(e) { if (e === 1) nof(() => crown(50, 25, 10)); else { [[-9, 0.9], [0, 1.25], [9, 0.9]].forEach(([dx, k]) => { g.beginPath(); g.moveTo(50 + dx - 4 * k, 30); g.lineTo(50 + dx, 30 - 13 * k); g.lineTo(50 + dx + 4 * k, 30); g.closePath(); g.globalAlpha = 0.9; fillS(rg(50 + dx, 24, 8, '#e8fbff', '#5ad0e8')); g.globalAlpha = 1; });
      [[12, 86], [88, 86]].forEach(([x, y]) => mini(x, y, 8, base, dark)); } },
    mush(e) { if (e === 2) nof(() => [[30, 42], [52, 34], [70, 46]].forEach(([x, y]) => { ell(x, y, 4, 3.2); g.fillStyle = 'rgba(220,255,140,.85)'; g.fill(); })); },
    bat(e) { ell(50, 77, 11, 5); fillS('#f4ecf8'); if (e === 2) nof(() => { g.beginPath(); g.moveTo(50, 40); g.lineTo(54, 45); g.lineTo(50, 50); g.lineTo(46, 45); g.closePath(); g.fillStyle = '#ff3a5a'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = ol; g.stroke(); }); },
    umbrella(e) { g.save(); g.translate(30, 54); g.rotate(-0.5); g.beginPath(); g.rect(-8, -3, 16, 6); fillS('#f3e8d0'); g.rotate(1.1); g.beginPath(); g.rect(-8, -3, 16, 6); fillS('#f3e8d0'); g.restore();
      if (e === 2) nof(() => { [[18, 70], [82, 70]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x, y); g.strokeStyle = '#7a1f24'; g.lineWidth = 1.2; g.stroke(); bell(x, y + 3, 4); }); talis(64, 24, 0.25); }); },
    lantern(e) { nof(() => [[18, 52], [82, 52]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x + (x < 50 ? 4 : -4), y - 10); g.lineTo(x, y); g.strokeStyle = '#7a1f24'; g.lineWidth = 1.2; g.stroke(); ell(x, y + 5, 3, 6); g.fillStyle = '#d9483a'; g.fill(); }));
      if (e === 2) { g.beginPath(); g.moveTo(40, 18); g.quadraticCurveTo(50, 2, 60, 18); g.lineWidth = 3; g.strokeStyle = ol; g.stroke(); nof(() => { flame(14, 34, 5, 12, '#d8f4ff', '#5ab0ff'); flame(86, 34, 5, 12, '#d8f4ff', '#5ab0ff'); talis(50, 70, 0); }); } },
    foxfire(e) { if (e === 2) nof(() => { g.beginPath(); g.moveTo(50, 40); g.lineTo(53, 46); g.lineTo(50, 52); g.lineTo(47, 46); g.closePath(); g.fillStyle = '#ff3a5a'; g.fill(); }); },
    cat(e) { g.beginPath(); g.moveTo(36, 70); g.quadraticCurveTo(50, 76, 64, 70); g.lineWidth = 4.5; g.strokeStyle = '#c0392b'; g.stroke(); nof(() => bell(50, 76, 4));
      if (e === 2) nof(() => { g.beginPath(); g.arc(50, 42, 4, 0.3, Math.PI - 0.3); g.lineWidth = 2; g.strokeStyle = '#ffd24a'; g.stroke(); }); },
    snow(e) { if (e === 1) [[-8, 0.8], [0, 1.1], [8, 0.8]].forEach(([dx, k]) => { g.beginPath(); g.moveTo(50 + dx - 3.5 * k, 16); g.lineTo(50 + dx, 16 - 10 * k); g.lineTo(50 + dx + 3.5 * k, 16); g.closePath(); fillS('#d8f4ff'); });
      else nof(() => { crown(50, 14, 9, '#d8f4ff'); star(50, 66, 6, '#ffffff'); star(50, 66, 3, '#9fe6ff'); }); },
    jelly(e) { nof(() => [[32, 40, '#ff7ad8'], [68, 40, '#7affe0'], [50, 32, '#fff07a']].forEach(([x, y, c]) => { ell(x, y, 2.6, 2.6); g.fillStyle = c; g.fill(); }));
      if (e === 2) { line([50, 30, 50, 16, 64, 10], 1.6, dark); nof(() => { ell(64, 10, 4.5, 4.5); g.fillStyle = '#fff6a8'; g.fill(); ell(64, 10, 8, 8); g.fillStyle = 'rgba(255,246,168,.3)'; g.fill(); }); } },
    gargoyle(e) { nof(() => { g.strokeStyle = '#7affff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(32, 78); g.lineTo(36, 84); g.lineTo(32, 88); g.moveTo(68, 76); g.lineTo(64, 82); g.stroke(); });
      if (e === 2) { horn(50, 32, 1, 12, darken(base, 0.1)); g.beginPath(); g.moveTo(38, 72); g.lineTo(62, 72); g.lineTo(62, 82); g.quadraticCurveTo(50, 94, 38, 82); g.closePath(); nof(() => { fillS(rg(50, 78, 14, '#c8ccd8', '#6a6d75')); star(50, 80, 5, '#ffd24a'); }); } },
    dog(e) { g.beginPath(); g.rect(34, 64, 32, 5); fillS('#3a2a2a'); nof(() => [38, 46, 54, 62].forEach(x => { g.beginPath(); g.moveTo(x - 2, 64); g.lineTo(x, 60); g.lineTo(x + 2, 64); g.fillStyle = '#d8dce8'; g.fill(); })); },
    pumpkin(e) { if (e === 2) nof(() => crown(50, 30, 13)); else { g.beginPath(); g.moveTo(30, 40); g.lineTo(50, 8); g.lineTo(70, 40); g.closePath(); fillS('#3a2a5a'); ell(50, 40, 26, 4); fillS('#3a2a5a'); g.beginPath(); g.rect(40, 32, 20, 4); g.fillStyle = '#ffd24a'; g.fill(); } },
    bird(e) { [[-0.5, 12], [0, 15], [0.5, 12]].forEach(([a, l]) => { g.save(); g.translate(50, 38); g.rotate(a); g.beginPath(); g.ellipse(0, -l / 2, 2.6, l / 2, 0, 0, Math.PI * 2); fillS(hi); g.restore(); });
      if (e === 2) nof(() => { halo(50, 18, 14); g.beginPath(); g.rect(60, 76, 14, 10); fillS('#f6eed2'); g.beginPath(); g.moveTo(60, 76); g.lineTo(67, 82); g.lineTo(74, 76); g.strokeStyle = '#8a6a4a'; g.lineWidth = 1; g.stroke(); ell(67, 82, 1.8, 1.8); g.fillStyle = '#c0392b'; g.fill(); }); },
    imp(e) { if (e === 2) { horn(36, 40, -1, 20, '#3a2a2a'); horn(64, 40, 1, 20, '#3a2a2a'); nof(() => { g.beginPath(); g.moveTo(36, 74); g.quadraticCurveTo(50, 84, 64, 74); g.lineWidth = 1.6; g.strokeStyle = '#ffd24a'; g.stroke(); ell(50, 81, 3.5, 3.5); g.fillStyle = '#ffd24a'; g.fill(); }); } },
    dragon(e) { if (e === 2) { nof(() => halo(50, 12, 18)); horn(38, 30, -1, 18); horn(62, 30, 1, 18); nof(() => [[22, 90], [78, 90], [50, 94]].forEach(([x, y]) => { ell(x, y, 10, 4); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); })); } }
  };
  /* element particles around evolved monsters (seeded so the cached picture is stable) */
  const sparks = (el, e, key) => {
    let sd = 0; for (const ch of key) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => (sd = (sd * 1103515245 + 12345) >>> 0) / 4294967296;
    const C = ELC[el] || ELC.none, n = e === 1 ? 4 : 7;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i + 0.5) / n * Math.PI * 2 + (rnd() - 0.5) * 0.5, x = 50 + Math.cos(a) * (40 + rnd() * 6), y = 50 + Math.sin(a) * (34 + rnd() * 6);
      const X = Math.max(6, Math.min(94, x)), Y = Math.max(7, Math.min(84, y)), z = 0.8 + rnd() * 0.6;
      if (el === 'fire') flame(X, Y, 2.6 * z, 6 * z, C[1], C[0]);
      else if (el === 'water') { ell(X, Y, 2.6 * z, 2.6 * z); g.fillStyle = 'rgba(200,240,255,.35)'; g.fill(); g.lineWidth = 1; g.strokeStyle = C[1]; g.stroke(); ell(X - 0.8 * z, Y - 0.8 * z, 0.7, 0.7); g.fillStyle = '#fff'; g.fill(); }
      else if (el === 'wood') leaf(X, Y, 7 * z, rnd() * 6, C[0]);
      else if (el === 'light') star(X, Y, 3.6 * z, C[0]);
      else if (el === 'dark') { ell(X, Y, 3.6 * z, 3.6 * z); g.fillStyle = C[0] + '40'; g.fill(); ell(X, Y, 1.6 * z, 1.6 * z); g.fillStyle = C[1]; g.fill(); }
      else star(X, Y, 2.4 * z, C[1]);
    }
  };
  if (evo && BACK[sp]) BACK[sp](evo);
  (S[sp] || S.slime)();
  if (evo && FRONT[sp]) FRONT[sp](evo);
  g.restore(); g.filter = 'none';
  if (evo) sparks(E, evo, sp);
}
/* servants */
const SERV_CACHE = {};
function servImg(k) {
  if (SERV_CACHE[k]) return SERV_CACHE[k];
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.scale(0.96, 0.96);
  const ol = '#1a1220';
  const ell = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
  const fs = (c1) => { g.fillStyle = c1; g.fill(); g.lineWidth = 3; g.strokeStyle = ol; g.lineJoin = 'round'; g.stroke(); };
  const eyes = (y, col = '#fff', d = 9) => { [-d, d].forEach(dx => { ell(50 + dx, y, 4, 4.5); fs(col); ell(50 + dx + 1, y + 1, 2, 2.5); g.fillStyle = '#111'; g.fill(); }); };
  ell(50, 92, 22, 4); g.fillStyle = 'rgba(0,0,0,.25)'; g.fill();
  if (k === 'goblin') {
    g.beginPath(); g.moveTo(22, 42); g.lineTo(6, 30); g.lineTo(30, 52); g.moveTo(78, 42); g.lineTo(94, 30); g.lineTo(70, 52); fs('#7cc25a');
    ell(50, 74, 20, 16); fs('#8a5a32'); ell(50, 46, 24, 20); fs('#8fd06a'); eyes(44, '#ffef9a'); g.beginPath(); g.moveTo(40, 56); g.quadraticCurveTo(50, 62, 60, 56); g.strokeStyle = ol; g.lineWidth = 2.4; g.stroke();
    g.beginPath(); g.moveTo(70, 80); g.lineTo(88, 52); g.lineWidth = 4; g.strokeStyle = '#6a4a2a'; g.stroke(); g.beginPath(); g.moveTo(80, 50); g.lineTo(96, 58); g.lineWidth = 4; g.strokeStyle = '#aab'; g.stroke();
  } else if (k === 'paper') {
    g.beginPath(); g.moveTo(50, 20); g.lineTo(72, 44); g.lineTo(66, 48); g.lineTo(70, 90); g.lineTo(54, 90); g.lineTo(50, 70); g.lineTo(46, 90); g.lineTo(30, 90); g.lineTo(34, 48); g.lineTo(28, 44); g.closePath(); fs('#f4ecd8');
    ell(50, 32, 12, 12); fs('#fffaf0'); g.beginPath(); g.moveTo(44, 32); g.lineTo(48, 32); g.moveTo(52, 32); g.lineTo(56, 32); g.strokeStyle = ol; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.rect(44, 52, 12, 18); fs('#d9483a'); g.fillStyle = '#fff'; g.font = 'bold 9px serif'; g.fillText('令', 45.5, 64);
  } else if (k === 'imp') {
    ell(50, 66, 22, 22); fs('#4a3a6a'); g.beginPath(); g.moveTo(36, 50); g.lineTo(30, 30); g.lineTo(44, 44); g.moveTo(64, 50); g.lineTo(70, 30); g.lineTo(56, 44); fs('#4a3a6a'); eyes(62, '#ffe066', 8);
    g.beginPath(); g.moveTo(72, 70); g.lineTo(86, 50); g.lineWidth = 3; g.strokeStyle = '#6a4a2a'; g.stroke(); ell(86, 44, 9, 11); fs('#ff9a3a'); ell(86, 44, 4, 5); g.fillStyle = '#fff3a8'; g.fill();
  } else {
    ell(50, 74, 16, 16); fs('#e8e2d2'); g.strokeStyle = '#8a8070'; g.lineWidth = 2; [68, 74, 80].forEach(y => { g.beginPath(); g.moveTo(40, y); g.lineTo(60, y); g.stroke(); });
    ell(50, 42, 20, 19); fs('#f4efe2'); ell(42, 42, 5, 6); g.fillStyle = '#1a1220'; g.fill(); ell(58, 42, 5, 6); g.fill(); ell(42, 42, 1.6, 1.6); g.fillStyle = '#7af'; g.fill(); ell(58, 42, 1.6, 1.6); g.fill();
    g.beginPath(); g.rect(42, 54, 16, 5); fs('#fff'); g.beginPath(); g.moveTo(28, 26); g.lineTo(72, 26); g.lineTo(66, 16); g.lineTo(34, 16); g.closePath(); fs('#5a6a8a');
    g.beginPath(); g.moveTo(80, 92); g.lineTo(80, 30); g.lineWidth = 3; g.strokeStyle = '#7a6a5a'; g.stroke(); g.beginPath(); g.moveTo(74, 34); g.lineTo(80, 18); g.lineTo(86, 34); g.closePath(); fs('#c8ccd8');
  }
  return SERV_CACHE[k] = c.toDataURL('image/png');
}
