/* ===================== more sound: extra effects + procedural background music ===================== */
if (SET.mus == null) SET.mus = 1;
if (SET.musVol == null) SET.musVol = 0.5;
Object.assign(SFX, {
  tab() { tone('triangle', 520, 600, 0.05, 0.07); },
  open() { noise(0.12, 0.05, 'bandpass', 600, 1800, 0.8); tone('sine', 440, 660, 0.1, 0.04); },
  close() { tone('sine', 600, 420, 0.08, 0.04); },
  bell() { [1568, 2093].forEach((f, i) => tone('sine', f, f * 0.995, 0.9, 0.06, i * 0.12)); tone('triangle', 3136, 3100, 0.5, 0.02, 0.05); },
  stamp() { noise(0.06, 0.18, 'lowpass', 900, 200); tone('square', 140, 90, 0.07, 0.06); },
  blip() { tone('sine', 880, 900, 0.03, 0.025); },
  deal() { [1047, 1319, 1568, 2093].forEach((f, i) => tone('square', f, f, 0.07, 0.05, i * 0.05)); noise(0.2, 0.05, 'highpass', 5000, 8000, 0.7, 0.05); },
  grumble() { tone('sawtooth', 160, 110, 0.18, 0.08, 0, 700); tone('sawtooth', 150, 100, 0.22, 0.06, 0.16, 700); },
  charge() { tone('sawtooth', 60, 180, 0.9, 0.08, 0, 500); noise(0.9, 0.08, 'lowpass', 200, 900, 1); },
  interrupt() { noise(0.25, 0.25, 'highpass', 3000, 9000, 0.6); [1760, 2637].forEach((f, i) => tone('triangle', f, f * 0.6, 0.25, 0.08, i * 0.03)); },
  level() { [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.14, 0.1, i * 0.07)); },
  evolve() { tone('sine', 300, 1200, 0.7, 0.1); [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone('triangle', f, f, 0.22, 0.09, 0.55 + i * 0.08)); },
  fanfare() { [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.56], [1047, 0.68]].forEach(([f, d]) => tone('square', f, f, d >= 0.56 ? 0.45 : 0.14, 0.08, d, 2400)); },
  heart() { [0, 0.18].forEach(d => tone('sine', 90, 60, 0.12, 0.18, d)); tone('sine', 1319, 1568, 0.25, 0.04, 0.3); },
  unlock() { noise(0.3, 0.1, 'lowpass', 300, 1200, 1); [392, 523, 784].forEach((f, i) => tone('triangle', f, f, 0.2, 0.1, 0.15 + i * 0.09)); },
  throw() { noise(0.25, 0.08, 'bandpass', 400, 2400, 2); },
  door() { tone('triangle', 220, 180, 0.12, 0.06); noise(0.1, 0.05, 'lowpass', 800, 300); }
});
/* ---- background music: a tiny step sequencer (A minor pentatonic) ---- */
const MUS = { mode: null, want: 'castle', t: 0, next: 0, step: 0, out: null, fx: null };
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const PENTA = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
const CHORDS = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]];
function musInit() {
  if (!AC || MUS.out) return;
  MUS.out = AC.createGain(); MUS.out.gain.value = 0.0001;
  const dl = AC.createDelay(1), fb = AC.createGain(), lp = AC.createBiquadFilter();
  dl.delayTime.value = 0.36; fb.gain.value = 0.32; lp.type = 'lowpass'; lp.frequency.value = 2200;
  MUS.fx = AC.createGain(); MUS.fx.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(MUS.out); MUS.fx.connect(MUS.out);
  MUS.out.connect(MASTER);
}
function mnote(type, f, at, dur, vol, lp) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.03, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  let n = o; if (lp) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
  n.connect(g); g.connect(MUS.fx); o.start(at); o.stop(at + dur + 0.05);
}
function mhat(at, vol) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NOISE; f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05); s.connect(f); f.connect(g); g.connect(MUS.out); s.start(at); s.stop(at + 0.07); }
function mkick(at) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(45, at + 0.15); g.gain.setValueAtTime(0.5, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2); o.connect(g); g.connect(MUS.out); o.start(at); o.stop(at + 0.22); }
function musStep(at) {
  const m = MUS.mode, s = MUS.step++, bar = Math.floor(s / 8), ch = CHORDS[bar % 4], beat = s % 8;
  if (m === 'castle') {
    if (beat === 0) { mnote('sine', NOTE(ch[0]), at, 3.2, 0.16, 600); mnote('sine', NOTE(ch[2] + 12), at, 2.6, 0.035); if (bar % 2 === 0) mnote('sine', NOTE(ch[3] + 24), at, 2.4, 0.03); }
    if (beat === 4) mnote('sine', NOTE(ch[1]), at, 1.6, 0.08, 700);
    if (Math.random() < 0.42) mnote('triangle', NOTE(pick(PENTA) + 12), at, 0.9, 0.05, 3000);
  } else if (m === 'story') {
    if (beat === 0) ch.forEach((n, i) => mnote('sine', NOTE(n + (i ? 12 : 0)), at + i * 0.04, 3.6, i ? 0.03 : 0.08, 900));
    if (beat % 4 === 2 && Math.random() < 0.6) mnote('triangle', NOTE(pick(PENTA) + 12), at, 1.4, 0.035, 2500);
  } else if (m === 'battle') {
    if (beat % 2 === 0) mkick(at);
    mhat(at + 0.11, beat % 2 ? 0.07 : 0.04);
    mnote('square', NOTE(ch[0] + (beat % 4 === 3 ? 12 : 0)), at, 0.18, 0.05, 520);
    if (beat === 0 || (beat === 5 && Math.random() < 0.7)) mnote('sawtooth', NOTE(ch[2] + 12), at, 0.5, 0.025, 1600);
    if (Math.random() < 0.3) mnote('triangle', NOTE(pick(PENTA) + 12), at, 0.25, 0.04, 3200);
  }
}
const MUS_BEAT = { castle: 0.42, story: 0.5, battle: 0.23 };
function musTick() {
  if (!AC || !MUS.out) return;
  const want = SET.snd && SET.mus ? MUS.want : null, tg = want ? 0.0001 + 0.5 * SET.musVol : 0.0001;
  if (want !== MUS.mode) { MUS.mode = want; MUS.step = 0; MUS.next = AC.currentTime + 0.1; MUS.out.gain.cancelScheduledValues(AC.currentTime); MUS.out.gain.setTargetAtTime(0.0001, AC.currentTime, 0.05); MUS.out.gain.setTargetAtTime(tg, AC.currentTime + 0.25, 0.4); }
  else MUS.out.gain.setTargetAtTime(tg, AC.currentTime, 0.3);
  if (!MUS.mode || document.hidden) return;
  while (MUS.next < AC.currentTime + 0.35) { musStep(MUS.next); MUS.next += MUS_BEAT[MUS.mode]; }
}
function music(mode) { MUS.want = mode; }
setInterval(() => { if (AC) { musInit(); musTick(); } }, 120);
