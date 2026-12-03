// Round 75: the slow forms can catch a vehicle. A survivor flees on a motorbike down an endless straight road (re-mounting 0.8 s after being thrown off);
// the king chases in each form for 12 s by day, spamming its left button. 尸王 (跃斩 12, the landing claw throws riders off), 毒蛇 (窜咬 9, poison slows the bike),
// 尸蝠 (×1.6, 俯冲 8) all land hits now; before round 75 they fell 20–40 cells behind with 0–2 hits.
const { execFileSync } = require('child_process');
let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
const out = execFileSync('node', [__dirname + '/chase75.js'], { env: Object.assign({}, process.env, { T: '12', VEHS: '2', FORMS: '0,1,2,3,4' }), encoding: 'utf8', timeout: 500000 });
const row = n => { const m = out.match(new RegExp(n + ' vs 摩托: hits (\\d+), dmg (\\d+), off (\\d+), gap ([\\d.]+)')); return m ? { hits: +m[1], dmg: +m[2], off: +m[3], gap: +m[4] } : null; };
const K = row('尸王'), Wf = row('恶狼'), Sn = row('毒蛇'), Fr = row('毒蛙'), Bt = row('尸蝠');
console.log(out.split('\n').filter(l => l.includes('摩托')).join('\n'));
check('尸王 keeps up with a motorbike and its 跃斩 throws the rider off', K && K.hits >= 6 && K.off >= 2 && K.gap < 6, JSON.stringify(K));
check('毒蛇 catches it (窜咬, then the poison slows the bike)', Sn && Sn.hits >= 5 && Sn.gap < 6, JSON.stringify(Sn));
check('尸蝠 outflies it and dives on it', Bt && Bt.hits >= 6 && Bt.gap < 10, JSON.stringify(Bt));
check('恶狼 and 毒蛙 still do (unchanged)', Wf && Wf.hits >= 10 && Fr && Fr.off >= 2, JSON.stringify([Wf, Fr]));
check('no page errors', !/^ERR/m.test(out));
console.log(ok ? 'ALL PASS' : 'SOME FAIL');
