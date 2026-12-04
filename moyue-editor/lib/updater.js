// In-app updates from GitHub Releases.
//  • releases are tagged  <prefix><version>  (default prefix "moyue-editor-v") in the configured repository
//  • every asset has a .sha256 next to it; which asset is used depends on the platform:
//      Windows  MoyueEditor-Setup-<v>.exe        silent in-place update (installer /S /UPDATE /D=<dir>, one UAC prompt)
//      macOS    MoyueEditor-<v>-mac-<arch>.zip   the .app bundle is replaced after the app quits, then reopened
//      Linux    moyue-editor_<v>_<arch>.deb      installed with pkexec (one password prompt), then reopened
//  • portable copies get the package downloaded and shown, so the user can install it where they like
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

const debArch = () => (process.arch === 'arm64' ? 'arm64' : 'amd64');
function assetName(v) {
  if (process.platform === 'darwin') return `MoyueEditor-${v}-mac-${process.arch === 'arm64' ? 'arm64' : 'x64'}.zip`;
  if (process.platform === 'linux') return isInstalled() ? `moyue-editor_${v}_${debArch()}.deb` : `MoyueEditor-${v}-linux-${process.arch === 'arm64' ? 'arm64' : 'x64'}.tar.gz`;
  return `MoyueEditor-Setup-${v}.exe`;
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
    const name = assetName(best.version);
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
  const exe = rel.r.assets.find(a => a.name === assetName(rel.version));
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
    const m = /^(?:MoyueEditor|moyue-editor)\D*?(\d+\.\d+\.\d+)/.exec(name);
    if (!keep && m && !name.endsWith('.part') && cmpVer(m[1], app.getVersion()) > 0) continue; // a newer one, downloaded but not installed yet
    try { await fsp.rm(full, { force: true, recursive: true }); n++; } catch { /* in use */ }
  }
  if (!keep) { try { if (!(await fsp.readdir(dir)).length) await fsp.rmdir(dir); } catch { /* ignore */ } }
  return n;
}

let downloading = null;
async function download(info, onProgress) {
  if (downloading) return downloading;
  downloading = (async () => {
    const cfg = getConfig();
    const dir = path.join(os.tmpdir(), 'moyue-update');
    const file = path.join(dir, info.asset.name);
    await cleanDownloads(file);
    await fsp.mkdir(dir, { recursive: true });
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
    let streamErr = null;
    const failed = new Promise((_, j) => out.once('error', (e) => { streamErr = e; j(new Error('无法保存安装包：' + e.message)); }));
    failed.catch(() => {});
    let received = 0, lastSent = 0;
    const reader = res.body.getReader();
    for (;;) {
      if (streamErr) throw new Error('无法保存安装包：' + streamErr.message);
      const { done, value } = await reader.read();
      if (done) break;
      hash.update(value); received += value.length;
      if (!out.write(Buffer.from(value))) await Promise.race([new Promise(r => out.once('drain', r)), failed]);
      if (onProgress && Date.now() - lastSent > 150) { lastSent = Date.now(); onProgress({ received, total }); }
    }
    await Promise.race([new Promise((r, j) => out.end((e) => (e ? j(e) : r()))), failed]);
    const got = hash.digest('hex');
    if (expect && got !== expect) { await fsp.unlink(file + '.part').catch(() => {}); throw new Error('下载的安装包校验失败（SHA-256 不一致），已删除，请重试'); }
    await fsp.rename(file + '.part', file);
    onProgress && onProgress({ received, total });
    return file;
  })();
  try { return await downloading; } finally { downloading = null; }
}

// macOS: the .app bundle; elsewhere the program folder
function installDir() {
  if (process.platform === 'darwin') { const m = /^(.*?\.app)\/Contents\/MacOS\//.exec(process.execPath); if (m) return m[1]; }
  return path.dirname(process.execPath);
}
function isInstalled() {
  if (process.env.MOYUE_FAKE_INSTALLED === '1') return true;
  if (process.platform === 'win32') return fs.existsSync(path.join(installDir(), 'Uninstall MoyueEditor.exe'));
  if (process.platform === 'darwin') {
    const appDir = installDir();
    // a quarantined app run from the Downloads folder / the dmg runs from a read-only translocated copy
    if (!/\.app$/.test(appDir) || /AppTranslocation|^\/Volumes\//.test(appDir)) return false;
    try { fs.accessSync(path.dirname(appDir), fs.constants.W_OK); return true; } catch { return false; }
  }
  return process.execPath.startsWith('/opt/MoyueEditor/');
}
// run a helper script after this process exits (it replaces the program and starts it again)
function runDetached(script, args) {
  const file = path.join(os.tmpdir(), 'moyue-update', 'apply-update.sh');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, script, { mode: 0o755 });
  spawn('/bin/sh', [file, String(process.pid), ...args], { detached: true, stdio: 'ignore' }).unref();
}
const MAC_SCRIPT = `#!/bin/sh
PID="$1"; ZIP="$2"; APP="$3"
while kill -0 "$PID" 2>/dev/null; do sleep 0.3; done
TMP=$(mktemp -d)
if /usr/bin/ditto -x -k "$ZIP" "$TMP" && NEW=$(ls -d "$TMP"/*.app | head -n 1) && [ -d "$NEW" ]; then
  rm -rf "$APP.old"
  if mv "$APP" "$APP.old" && /usr/bin/ditto "$NEW" "$APP"; then rm -rf "$APP.old"; else rm -rf "$APP"; mv "$APP.old" "$APP"; fi
  /usr/bin/xattr -dr com.apple.quarantine "$APP" 2>/dev/null
fi
rm -rf "$TMP"
/usr/bin/open "$APP"
`;
const LINUX_SCRIPT = `#!/bin/sh
PID="$1"; DEB="$2"
while kill -0 "$PID" 2>/dev/null; do sleep 0.3; done
ok=1
if command -v pkexec >/dev/null 2>&1; then
  if command -v apt-get >/dev/null 2>&1; then pkexec /usr/bin/env DEBIAN_FRONTEND=noninteractive apt-get install -y --allow-downgrades "$DEB" && ok=0
  else pkexec /usr/bin/dpkg -i "$DEB" && ok=0; fi
fi
[ $ok -ne 0 ] && command -v xdg-open >/dev/null 2>&1 && xdg-open "$DEB" >/dev/null 2>&1 &
nohup /opt/MoyueEditor/moyue-editor >/dev/null 2>&1 &
`;

// returns { mode: 'silent' | 'interactive' } once the installer has been started; the caller then quits the app
async function install(file) {
  if (process.platform === 'darwin' || process.platform === 'linux') {
    if (!isInstalled()) { shell.showItemInFolder(file); return { mode: 'manual' }; }
    if (process.platform === 'darwin') runDetached(MAC_SCRIPT, [file, installDir()]);
    else runDetached(LINUX_SCRIPT, [file]);
    return { mode: 'silent' };
  }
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
