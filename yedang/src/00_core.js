'use strict';
/* ===================== core: helpers, storage, sound ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const now = () => Date.now();
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return String(n);
  if (n < 1e8) return (n / 1e4).toFixed(n < 1e5 ? 1 : 0).replace(/\.0$/, '') + '万';
  return (n / 1e8).toFixed(2).replace(/\.?0+$/, '') + '亿';
}
function fmtRate(r) { return r >= 10 ? fmt(r) : r >= 1 ? r.toFixed(1) : r.toFixed(2); }
function fmtDur(s) {
  s = Math.max(0, Math.ceil(s));
  if (s < 60) return s + ' 秒';
  if (s < 3600) return Math.floor(s / 60) + ' 分' + (s % 60 ? ' ' + (s % 60) + ' 秒' : '');
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return h + ' 小时' + (m ? ' ' + m + ' 分' : '');
}
const HUB = /\/yedang\/(index\.html)?$/.test(location.pathname);
const inArtifact = () => !!window.__ARTIFACT__;
/* ?embed=1: shown inside 百戏茶馆 (baixi) in an iframe — the "back to the hub" actions go back to the tea-house lobby */
const EMBED = HUB && /[?&]embed=1\b/.test(location.search);
/* inside an iframe (百戏茶馆, claude.ai) the host page already keeps clear of the notch / home bar; iOS still reports the
   screen's safe-area insets to the frame, which doubled the gap above the top bar and below the tab bar */
let INFRAME = false; try { INFRAME = window.self !== window.top; } catch (e) { INFRAME = true; }
if (INFRAME || EMBED) document.documentElement.classList.add('inframe');
function toHall() { try { save(); } catch (e) { } if (EMBED) { try { parent.postMessage({ yedang: 1, lobby: 1 }, '*'); } catch (e) { } } else location.href = '../'; }
window.addEventListener('message', e => { if (e.data && e.data.yedang && e.data.save) try { save(); } catch (x) { } });
const PREFIX = 'yedang.';
const store = {
  get(k, d) { try { const v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(PREFIX + k); } catch (e) { } }
};
const SET = Object.assign({ snd: 1, motion: 1, fast: 0, font: 0, autoBattle: 1, tw: 1, vnAuto: 0, anim: (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) ? 2 : 3 }, store.get('set', {}));
if (!store.get('set', null)) { try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) SET.motion = 0; } catch (e) { } }
const saveSet = () => store.set('set', SET);

/* ---- synthesized sound (Web Audio, no files) ---- */
let AC = null, MASTER = null, NOISE = null; const sfxLast = {};
function audioInit() {
  if (AC || !SET.snd) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const comp = AC.createDynamicsCompressor(); MASTER = AC.createGain(); MASTER.gain.value = 0.5;
    MASTER.connect(comp); comp.connect(AC.destination);
    NOISE = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { AC = null; }
}
function tone(type, f0, f1, dur, vol, delay = 0, lp = 0) {
  if (!AC || !SET.snd) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  const j = 1 + (Math.random() - 0.5) * 0.16; o.type = type; o.frequency.setValueAtTime(f0 * j, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * j), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let n = o; if (lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); n = f; }
  n.connect(g); g.connect(MASTER); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, type = 'bandpass', f0 = 1200, f1 = 400, Q = 1, delay = 0) {
  if (!AC || !SET.snd) return; const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NOISE; f.type = type; f.Q.value = Q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(MASTER); s.start(t); s.stop(t + dur + 0.02);
}
const SFX = {
  tap() { tone('triangle', 660, 520, 0.06, 0.12); },
  coin() { tone('square', 988, 988, 0.06, 0.08); tone('square', 1319, 1319, 0.12, 0.08, 0.06); },
  up() { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.12, 0.13, i * 0.06)); },
  hit() { noise(0.12, 0.35, 'lowpass', 1800, 200); tone('square', 180, 70, 0.1, 0.12); },
  crit() { noise(0.18, 0.4, 'lowpass', 3000, 300); tone('sawtooth', 320, 60, 0.18, 0.15); },
  heal() { [784, 988, 1175].forEach((f, i) => tone('sine', f, f * 1.02, 0.18, 0.1, i * 0.07)); },
  magic() { tone('sine', 400, 1400, 0.3, 0.1); noise(0.3, 0.12, 'highpass', 3000, 6000, 0.7); },
  lantern() { tone('sine', 880, 440, 0.4, 0.12); tone('triangle', 1320, 660, 0.4, 0.06, 0.05); },
  catch() { [523, 784, 1047, 1568].forEach((f, i) => tone('triangle', f, f, 0.16, 0.14, i * 0.09)); },
  fail() { tone('sawtooth', 300, 120, 0.3, 0.12, 0, 900); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, 0.2, 0.14, i * 0.08)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * 0.98, 0.25, 0.12, i * 0.12)); },
  impact() { tone('sine', 140, 55, 0.16, 0.22); noise(0.08, 0.16, 'lowpass', 900, 300); },
  impact2() { tone('square', 220, 60, 0.18, 0.12); tone('sine', 110, 40, 0.25, 0.25); noise(0.12, 0.22, 'bandpass', 1600, 500); },
  heart() { [659, 784].forEach((f, i) => tone('sine', f, f * 1.03, 0.22, 0.09, i * 0.16)); },
  page() { noise(0.08, 0.08, 'highpass', 2500, 4000, 0.5); },
  alarm() { [0, 0.25, 0.5].forEach(d => tone('square', 660, 440, 0.18, 0.1, d)); }
};
function sfx(k) { if (!SET.snd) return; audioInit(); const t = now(); if (sfxLast[k] && t - sfxLast[k] < 45) return; sfxLast[k] = t; try { SFX[k] && SFX[k](); } catch (e) { } }
document.addEventListener('pointerdown', () => { audioInit(); if (AC && AC.state === 'suspended') AC.resume(); }, { capture: true });
