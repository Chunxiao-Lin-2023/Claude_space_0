/* ===================== art: portraits (WebP) + procedural monsters / servants ===================== */
/* ART_INLINE is injected by build.py for the artifact build; the standalone page loads art/<name>.webp from its own folder. */
const ART_SET = new Set(typeof ART_NAMES !== 'undefined' ? ART_NAMES : []);
function ART(name) {
  if (typeof ART_INLINE !== 'undefined' && ART_INLINE[name]) return ART_INLINE[name];
  return 'art/' + name + '.webp';
}
const hasArt = n => ART_SET.has(n);
/* portrait of a companion / npc with an expression; falls back to _n. */
function face(id, ex = 'n') { const k = id + '_' + ex; return ART(hasArt(k) ? k : (hasArt(id + '_n') ? id + '_n' : id)); }
const EMOTE = { h: '♪', a: '💢', s: '💧', u: '❗' };
function heroFull(id) { return hasArt(id + '_full') ? ART(id + '_full') : face(id); }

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
function lighten(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; r = Math.round(r + (255 - r) * k); g = Math.round(g + (255 - g) * k); b = Math.round(b + (255 - b) * k); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
function darken(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; return '#' + ((1 << 24) + (Math.round(r * (1 - k)) << 16) + (Math.round(g * (1 - k)) << 8) + Math.round(b * (1 - k))).toString(16).slice(1); }
const PET_CACHE = {};
function petImg(sp, evo = 0) {
  const k = sp + evo; if (PET_CACHE[k]) return PET_CACHE[k];
  const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d');
  g.scale(1.92, 1.92); drawPet(g, sp, evo);
  return PET_CACHE[k] = c.toDataURL('image/png');
}
function drawPet(g, sp, evo) {
  let [base, dark, hi] = PAL[sp] || PAL.slime;
  if (evo) { g.filter = 'hue-rotate(' + EVO_HUE[evo] + 'deg) saturate(' + (1 + evo * 0.15) + ')'; }
  const L = 3, ol = darken(dark, 0.35);
  const fillS = (grad) => { g.fillStyle = grad; g.fill(); g.lineWidth = L; g.strokeStyle = ol; g.lineJoin = 'round'; g.stroke(); };
  const rg = (x, y, r, a = base, b = dark) => { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.1); q.addColorStop(0, lighten(a, 0.35)); q.addColorStop(0.55, a); q.addColorStop(1, b); return q; };
  const ell = (x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
  const eye = (x, y, r, glow) => {
    ell(x, y, r, r * 1.15); g.fillStyle = glow || '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = ol; g.stroke();
    if (!glow) { ell(x + r * 0.12, y + r * 0.15, r * 0.62, r * 0.78); g.fillStyle = '#1b1426'; g.fill(); }
    ell(x - r * 0.18, y - r * 0.25, r * 0.28, r * 0.28); g.fillStyle = '#fff'; g.fill();
  };
  const blush = (x, y) => { ell(x, y, 5, 3); g.fillStyle = 'rgba(255,110,140,.45)'; g.fill(); };
  const smile = (x, y, w, open) => { g.beginPath(); if (open) { g.moveTo(x - w, y); g.quadraticCurveTo(x, y + w * 1.4, x + w, y); g.closePath(); g.fillStyle = '#5a1a2a'; g.fill(); g.strokeStyle = ol; g.lineWidth = 2; g.stroke(); } else { g.moveTo(x - w, y); g.quadraticCurveTo(x, y + w, x + w, y); g.strokeStyle = ol; g.lineWidth = 2.2; g.stroke(); } };
  const fang = (x, y) => { g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x, y + 4); g.lineTo(x + 2, y); g.fillStyle = '#fff'; g.fill(); };
  /* ground shadow */
  ell(50, 92, 26, 5); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill();
  if (evo === 2) { ell(50, 56, 44, 40); const a = g.createRadialGradient(50, 56, 10, 50, 56, 46); a.addColorStop(0, 'rgba(255,240,180,.0)'); a.addColorStop(0.7, 'rgba(255,230,150,.18)'); a.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = a; g.fill(); }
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
  (S[sp] || S.slime)();
  if (evo >= 1) {
    g.filter = 'none';
    g.beginPath(); const cx = 50, cy = evo === 1 ? 14 : 12, w = evo === 1 ? 9 : 13;
    g.moveTo(cx - w, cy + 7); g.lineTo(cx - w, cy - 2); g.lineTo(cx - w / 2, cy + 3); g.lineTo(cx, cy - 5); g.lineTo(cx + w / 2, cy + 3); g.lineTo(cx + w, cy - 2); g.lineTo(cx + w, cy + 7); g.closePath();
    g.fillStyle = evo === 1 ? '#d9d9e8' : '#ffd24a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#6a4a10'; g.stroke();
  }
  g.filter = 'none';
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
