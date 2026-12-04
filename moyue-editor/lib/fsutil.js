'use strict';
// Atomic writes, crash-recovery backups, change watching
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const selfWrites = new Map();
const markSelfWrite = (p) => selfWrites.set(path.resolve(p).toLowerCase(), Date.now());
const isSelfWrite = (p) => { const t = selfWrites.get(path.resolve(p).toLowerCase()); return t && Date.now() - t < 2000; };

// Write to a temp file in the same folder, flush, then rename over the target.
// A crash or power loss mid-save can therefore never leave a truncated file behind.
async function writeAtomic(target, data) {
  let real = target;
  try { real = await fsp.realpath(target); } catch { /* new file */ }
  let mode = null;
  try { mode = (await fsp.stat(real)).mode; } catch { /* new file */ }
  if (mode != null) {
    // honour read-only files: renaming over them would silently bypass the attribute
    try { await fsp.access(real, fs.constants.W_OK); } catch { const e = new Error('文件是只读的：' + path.basename(real)); e.code = 'EACCES'; throw e; }
  }
  const dir = path.dirname(real);
  const tmp = path.join(dir, `.${path.basename(real)}.${crypto.randomBytes(4).toString('hex')}.moyue-tmp`);
  markSelfWrite(target); markSelfWrite(real);
  let fh;
  try {
    fh = await fsp.open(tmp, 'w', mode == null ? 0o666 : mode & 0o777);
    await fh.writeFile(data);
    await fh.sync();
    await fh.close(); fh = null;
    try {
      await fsp.rename(tmp, real);
    } catch (e) {
      // Windows refuses to replace a file another program keeps open without FILE_SHARE_DELETE: fall back to in-place write
      if (e.code === 'EPERM' || e.code === 'EBUSY' || e.code === 'EACCES' || e.code === 'EXDEV') {
        await fsp.writeFile(real, data);
        await fsp.unlink(tmp).catch(() => {});
      } else throw e;
    }
  } catch (e) {
    if (fh) await fh.close().catch(() => {});
    await fsp.unlink(tmp).catch(() => {});
    throw e;
  }
  markSelfWrite(target);
  return fsp.stat(real);
}

// ---- crash-recovery backups (hot exit) ----
let backupDir = null;
function initBackups(userData) { backupDir = path.join(userData, 'backups'); fs.mkdirSync(backupDir, { recursive: true }); }
const backupFile = (id) => path.join(backupDir, String(id).replace(/[^\w.-]/g, '_') + '.json');
async function writeBackup(id, obj) { await fsp.writeFile(backupFile(id), JSON.stringify(obj)); }
async function deleteBackup(id) { await fsp.unlink(backupFile(id)).catch(() => {}); }
async function listBackups() {
  const out = [];
  let names = [];
  try { names = await fsp.readdir(backupDir); } catch { return out; }
  for (const n of names) {
    if (!n.endsWith('.json')) continue;
    try { out.push({ id: n.slice(0, -5), ...JSON.parse(await fsp.readFile(path.join(backupDir, n), 'utf8')) }); } catch { /* corrupt */ }
  }
  return out.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

// ---- watching: survives editors that save via "write temp + rename" ----
const watchers = new Map();
function watchFile(p, notify) {
  if (watchers.has(p)) return;
  const state = { w: null, timer: null, closed: false };
  const fire = () => {
    clearTimeout(state.timer);
    state.timer = setTimeout(async () => {
      if (state.closed) return;
      let st = null; try { st = await fsp.stat(p); } catch { /* gone */ }
      if (!isSelfWrite(p)) notify(p, st ? st.mtimeMs : null);
      attach(); // re-arm: after a rename-replace the old handle points at a deleted inode
    }, 350);
  };
  const attach = () => {
    if (state.closed) return;
    if (state.w) { try { state.w.close(); } catch { /* ignore */ } state.w = null; }
    if (!fs.existsSync(p)) { setTimeout(() => { if (!state.closed && fs.existsSync(p)) { attach(); fire(); } }, 1500); return; }
    try {
      state.w = fs.watch(p, { persistent: false }, (ev) => fire(ev));
      state.w.on('error', () => { state.w = null; setTimeout(attach, 1000); });
    } catch { /* unwatchable */ }
  };
  attach();
  watchers.set(p, state);
}
function unwatchFile(p) {
  const s = watchers.get(p);
  if (s) { s.closed = true; clearTimeout(s.timer); try { s.w && s.w.close(); } catch { /* ignore */ } watchers.delete(p); }
}

// folder watcher for the explorer tree
const dirWatchers = new Map();
function watchDir(dir, notify) {
  unwatchDir(dir);
  let timer = null;
  try {
    const w = fs.watch(dir, { persistent: false, recursive: process.platform !== 'linux' }, (_ev, name) => {
      if (name && /(^|[\\/])(\.git|node_modules)([\\/]|$)|\.moyue-tmp$/.test(name)) return;
      clearTimeout(timer); timer = setTimeout(() => notify(dir), 400);
    });
    w.on('error', () => {});
    dirWatchers.set(dir, w);
  } catch { /* ignore */ }
}
function unwatchDir(dir) { const w = dirWatchers.get(dir); if (w) { try { w.close(); } catch { /* ignore */ } dirWatchers.delete(dir); } }

module.exports = { writeAtomic, markSelfWrite, isSelfWrite, initBackups, writeBackup, deleteBackup, listBackups, watchFile, unwatchFile, watchDir, unwatchDir };
