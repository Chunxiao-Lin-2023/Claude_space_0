/* node tools/love2_pack.js -> ../models/love.json (long corpus, loaded at runtime by 56_love.js loadLove2)
   sources: src/love2/long_<id>.json, dates_<key>.json, rp_<id>.json */
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '..', 'love2');
const rd = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const out = { v: 2, h: {}, dates: {}, rp: {} };
for (const f of fs.readdirSync(D).sort()) {
  let m;
  if ((m = f.match(/^long_(\w+)\.json$/))) { const j = rd(f); delete j.id; out.h[m[1]] = j; }
  else if ((m = f.match(/^dates_(\w+)\.json$/))) out.dates[m[1]] = rd(f);
  else if ((m = f.match(/^rp_(\w+)\.json$/))) { const j = rd(f); out.rp[j.id || m[1]] = j; }
}
const dst = path.join(__dirname, '..', '..', 'models', 'love.json');
fs.writeFileSync(dst, JSON.stringify(out));
console.log('heroes', Object.keys(out.h).length, 'dates', Object.keys(out.dates).length, 'rp', Object.keys(out.rp).length, 'bytes', fs.statSync(dst).size);
