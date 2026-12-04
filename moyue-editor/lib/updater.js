// In-app updates from GitHub Releases.
//  • releases are tagged  <prefix><version>  (default prefix "moyue-editor-v") in the configured repository
//  • the release carries MoyueEditor-Setup-<version>.exe and MoyueEditor-Setup-<version>.exe.sha256
//  • installed copies update silently in place (installer /S /UPDATE /D=<install dir>, one UAC prompt);
//    portable copies open the installer so the user can choose where to install
const { app, net, shell } = require('electron');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');

const DEFAULTS = { repo: 'Chunxiao-Lin-2023/Claude_space_0', tagPrefix: 'moyue-editor-v', token: '', auto: true, skip: '', lastCheck: 0 };
const cfgFile = () => path.join(app.getPath('userData'), 'update.json');
function getConfig() { try { return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(cfgFile(), 'utf8')) }; } catch { return { ...DEFAULTS }; } }
function setConfig(patch) { const c = { ...getConfig(), ...patch }; fs.writeFileSync(cfgFile(), JSON.stringify(c, null, 2)); return c; }

function cmpVer(a, b) {
  const pa = String(a).split(/[.-]/).map(x => (/^\d+$/.test(x) ? Number(x) : x)), pb = String(b).split(/[.-]/).map(x => (/^\d+$/.test(x) ? Number(x) : x));
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? 0, y = pb[i] ?? 0;
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    return String(x) < String(y) ? -1 : 1;
  }
  return 0;
}
function headers(cfg, accept = 'application/vnd.github+json') {
  const h = { 'User-Agent': 'MoyueEditor/' + app.getVersion(), Accept: accept, 'X-GitHub-Api-Version': '2022-11-28' };
  if (cfg.token) h.Authorization = 'Bearer ' + cfg.token;
  return h;
}

// fallback when the REST API is rate-limited (60 requests / hour / IP without a token): the public Atom feed
// lists the newest releases, and asset URLs are predictable
async function checkViaAtom(cfg) {
  const res = await net.fetch(`https://github.com/${cfg.repo}/releases.atom`, { headers: { 'User-Agent': 'MoyueEditor/' + app.getVersion() } });
  if (!res.ok) throw new Error(`检查更新失败：HTTP ${res.status}`);
  const xml = await res.text();
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m => m[1]);
  const rels = [];
  for (const e of entries) {
    const tag = decodeURIComponent((/\/releases\/tag\/([^"<]+)/.exec(e) || [])[1] || '');
    if (!tag.startsWith(cfg.tagPrefix)) continue;
    const version = tag.slice(cfg.tagPrefix.length);
    const body = ((/<content type="html">([\s\S]*?)<\/content>/.exec(e) || [])[1] || '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
      .replace(/<li>/g, '- ').replace(/<\/(p|li|h\d)>/g, '\n').replace(/<h\d[^>]*>/g, '### ').replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n');
    rels.push({ tag, version, title: ((/<title>([\s\S]*?)<\/title>/.exec(e) || [])[1] || tag), date: (/<updated>([^<]+)/.exec(e) || [])[1], body });
  }
  return rels;
}

async function check() {
  const cfg = getConfig();
  const url = `https://api.github.com/repos/${cfg.repo}/releases?per_page=40`;
  const res = await net.fetch(url, { headers: headers(cfg) });
  if (res.status === 404 && cfg.token) throw new Error(`找不到更新仓库 ${cfg.repo}（检查仓库名和访问令牌）`);
  if (res.status === 403 || res.status === 429 || (res.status === 404 && !cfg.token)) {
    const rels = await checkViaAtom(cfg);
    if (!rels.length && res.status === 404) throw new Error(`找不到更新仓库 ${cfg.repo}（私有仓库需要在“更新设置”里填写访问令牌）`);
    setConfig({ lastCheck: Date.now() });
    const best = rels.sort((a, b) => cmpVer(b.version, a.version))[0];
    const current = app.getVersion();
    if (!best) return { available: false, current, latest: null };
    const base = `https://github.com/${cfg.repo}/releases/download/${encodeURIComponent(best.tag)}/`;
    const name = `MoyueEditor-Setup-${best.version}.exe`;
    let size = 0;
    try { const hd = await net.fetch(base + name, { method: 'HEAD', redirect: 'follow' }); size = Number(hd.headers.get('content-length')) || 0; if (!hd.ok) return { available: false, current, latest: best.version }; } catch { /* unknown size */ }
    return { available: cmpVer(best.version, current) > 0, current, latest: best.version, skipped: cfg.skip === best.version, name: best.title, notes: best.body, date: best.date, page: `https://github.com/${cfg.repo}/releases/tag/${encodeURIComponent(best.tag)}`,
      asset: { name, size, url: base + name, api: base + name }, sha: { url: base + name + '.sha256', api: base + name + '.sha256' } };
  }
  if (!res.ok) throw new Error(`检查更新失败：HTTP ${res.status}`);
  const list = await res.json();
  setConfig({ lastCheck: Date.now() });
  const rel = list.filter(r => !r.draft && !r.prerelease && r.tag_name.startsWith(cfg.tagPrefix))
    .map(r => ({ r, version: r.tag_name.slice(cfg.tagPrefix.length) }))
    .sort((a, b) => cmpVer(b.version, a.version))[0];
  const current = app.getVersion();
  if (!rel) return { available: false, current, latest: null };
  const exe = rel.r.assets.find(a => /^MoyueEditor-Setup-.*\.exe$/i.test(a.name));
  const sha = rel.r.assets.find(a => exe && a.name === exe.name + '.sha256');
  return {
    available: !!exe && cmpVer(rel.version, current) > 0, current, latest: rel.version, skipped: cfg.skip === rel.version,
    name: rel.r.name || rel.r.tag_name, notes: rel.r.body || '', date: rel.r.published_at, page: rel.r.html_url,
    asset: exe ? { name: exe.name, size: exe.size, url: exe.browser_download_url, api: exe.url } : null,
    sha: sha ? { url: sha.browser_download_url, api: sha.url } : null,
  };
}

// fetch a release asset (follows the redirect to GitHub's download host)
async function fetchAsset(cfg, asset) {
  // private repositories need the API URL with Accept: application/octet-stream
  const url = cfg.token ? asset.api : asset.url;
  const res = await net.fetch(url, { headers: headers(cfg, 'application/octet-stream'), redirect: 'follow' });
  if (!res.ok) throw new Error(`下载失败：HTTP ${res.status}`);
  return res;
}

// downloaded installers live in %TEMP%\moyue-update. They can't be removed while the installer runs, so the next
// start clears them: everything older than the running version (and stray .part files) goes; with keep, only that file stays
async function cleanDownloads(keep) {
  const dir = path.join(os.tmpdir(), 'moyue-update');
  let names = [];
  try { names = await fsp.readdir(dir); } catch { return 0; }
  let n = 0;
  for (const name of names) {
    const full = path.join(dir, name);
    if (keep && (full === keep || full === keep + '.part')) continue;
    const m = /MoyueEditor-Setup-(\d+\.\d+\.\d+)/.exec(name);
    if (!keep && m && !name.endsWith('.part') && cmpVer(m[1], app.getVersion()) > 0) continue; // a newer one, downloaded but not installed yet
    try { await fsp.rm(full, { force: true, recursive: true }); n++; } catch { /* in use */ }
  }
  try { if (!(await fsp.readdir(dir)).length) await fsp.rmdir(dir); } catch { /* ignore */ }
  return n;
}

let downloading = null;
async function download(info, onProgress) {
  if (downloading) return downloading;
  downloading = (async () => {
    const cfg = getConfig();
    const dir = path.join(os.tmpdir(), 'moyue-update');
    await fsp.mkdir(dir, { recursive: true });
    const file = path.join(dir, info.asset.name);
    await cleanDownloads(file);
    let expect = null;
    if (info.sha) { try { expect = (await (await fetchAsset(cfg, info.sha)).text()).trim().split(/\s+/)[0].toLowerCase(); } catch { /* no checksum */ } }
    // already downloaded and verified?
    if (fs.existsSync(file) && expect) {
      const h = crypto.createHash('sha256').update(await fsp.readFile(file)).digest('hex');
      if (h === expect) { onProgress && onProgress({ received: info.asset.size, total: info.asset.size }); return file; }
    }
    const res = await fetchAsset(cfg, info.asset);
    const total = Number(res.headers.get('content-length')) || info.asset.size || 0;
    const hash = crypto.createHash('sha256');
    const out = fs.createWriteStream(file + '.part');
    let received = 0, lastSent = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      hash.update(value); received += value.length;
      if (!out.write(Buffer.from(value))) await new Promise(r => out.once('drain', r));
      if (onProgress && Date.now() - lastSent > 150) { lastSent = Date.now(); onProgress({ received, total }); }
    }
    await new Promise((r, j) => out.end((e) => (e ? j(e) : r())));
    const got = hash.digest('hex');
    if (expect && got !== expect) { await fsp.unlink(file + '.part').catch(() => {}); throw new Error('下载的安装包校验失败（SHA-256 不一致），已删除，请重试'); }
    await fsp.rename(file + '.part', file);
    onProgress && onProgress({ received, total });
    return file;
  })();
  try { return await downloading; } finally { downloading = null; }
}

function installDir() { return path.dirname(process.execPath); }
function isInstalled() { if (process.env.MOYUE_FAKE_INSTALLED === '1') return true; return process.platform === 'win32' && fs.existsSync(path.join(installDir(), 'Uninstall MoyueEditor.exe')); }

// returns { mode: 'silent' | 'interactive' } once the installer has been started; the caller then quits the app
async function install(file) {
  if (process.platform !== 'win32') { shell.showItemInFolder(file); return { mode: 'manual' }; }
  if (!isInstalled()) { const err = await shell.openPath(file); if (err) throw new Error(err); return { mode: 'interactive' }; }
  // silent in-place update; Start-Process -Verb RunAs shows the UAC prompt (the install folder may be under Program Files)
  const q = (s) => s.replace(/'/g, "''");
  const ps = `Start-Process -FilePath '${q(file)}' -ArgumentList '/S /UPDATE /D=${q(installDir())}' -Verb RunAs`;
  await new Promise((resolve, reject) => {
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', ps], { windowsHide: true });
    let errText = '';
    p.stderr.on('data', (d) => { errText += d; });
    p.on('error', reject);
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(/canceled|取消|cancelled/i.test(errText) ? '已取消（需要允许管理员权限才能更新）' : '无法启动安装程序：' + errText.trim().slice(0, 200)))));
  });
  return { mode: 'silent' };
}

module.exports = { getConfig, setConfig, check, download, install, isInstalled, installDir, cmpVer, cleanDownloads };
