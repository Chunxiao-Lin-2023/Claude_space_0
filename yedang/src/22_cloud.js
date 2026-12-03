/* ===================== cloud saves (shared/hubsync: the user's private GitHub repo, token shared with 墨阅) ===================== */
const CLOUD = { busy: 0, t: 0, lastPull: 0, msg: '' };
const cloudOn = () => typeof HubSync !== 'undefined' && HubSync.on();
const slotName = n => 'save' + n;
function cloudStatus() {
  if (typeof HubSync === 'undefined' || !HubSync.available()) return '这个版本不能用云存档（请用游戏厅网页版）';
  if (!HubSync.on()) return '没有连接。连接后，iPhone、iPad、电脑之间自动同步存档';
  return '已连接 ' + HubSync.repo() + (HubSync.source() === 'moyue' ? '（用的是墨阅的令牌）' : '') + (HubSync.err ? ' · ⚠ ' + HubSync.err : HubSync.last ? ' · 上次同步 ' + new Date(HubSync.last).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '');
}
/* push the current slot a few seconds after a save; immediately (keepalive) when the page is hidden */
function cloudQueue() { if (!cloudOn() || !S) return; clearTimeout(CLOUD.t); CLOUD.t = setTimeout(() => cloudPush(SLOT), 6000); }
async function cloudPush(n, keepalive) {
  if (!cloudOn()) return; clearTimeout(CLOUD.t);
  const s = store.get(saveKey(n), null); if (!s) return;
  try { await HubSync.put('yedang', slotName(n), s, { keepalive }); } catch (e) { CLOUD.msg = e.message; }
}
/* on boot: for every slot, keep whichever copy (local / cloud) was saved later; back up a replaced local copy */
async function cloudPullAll() {
  if (!cloudOn()) return 0; let got = 0;
  for (let n = 1; n <= SLOTS; n++) {
    try {
      const r = await HubSync.get('yedang', slotName(n)), l = store.get(saveKey(n), null);
      if (r && r.res && (!l || (r.t || 0) > (l.t || 0) + 3000)) { if (l) store.set('bak' + n, l); store.set(saveKey(n), r); got++; }
      else if (l && (!r || (l.t || 0) > (r.t || 0) + 3000)) await HubSync.put('yedang', slotName(n), l);
    } catch (e) { CLOUD.msg = e.message; break; }
  }
  CLOUD.lastPull = now(); return got;
}
/* back from another device while the game was open here */
async function cloudCheckCurrent() {
  if (!cloudOn() || !S || !GAME_ON || now() - CLOUD.lastPull < 20000) return;
  CLOUD.lastPull = now();
  let r; try { r = await HubSync.get('yedang', slotName(SLOT)); } catch (e) { return; }
  if (!r || !r.res || (r.t || 0) <= (S.t || 0) + 3000 || !GAME_ON) return;
  const when = new Date(r.t).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  sheet(H('另一台设备上有更新的进度', '☁️') + '<p>云端的 ' + SLOT + ' 号存档保存于 <b>' + when + '</b>，比这台设备上的新（' + (CHN[r.ch] || '第' + r.ch + '章') + ' · 魂火 ' + fmt(r.res.soul) + '）。</p>' +
    '<div class="opts"><button class="btn pri w" id="cUse">换成云端的进度</button><button class="btn w" id="cKeep">保留这台设备的进度（会覆盖云端）</button></div>');
  $('#cUse').onclick = () => { store.set('bak' + SLOT, S); store.set(saveKey(SLOT), r); closeSheet(); GAME_ON = false; load(SLOT); startGame(); toast('☁️ 已换成云端的进度'); };
  $('#cKeep').onclick = () => { closeSheet(); save(); cloudPush(SLOT); };
}
function cloudConnectHtml() {
  return '<div style="line-height:1.7;font-size:.92em">' +
    '<p>存档会放进你自己的 <b>GitHub 私有仓库</b>（和墨阅阅读器用同一个），换设备打开就是同一份进度。' + (HubSync.source() === 'moyue' ? '这台设备上墨阅已经连过 GitHub，游戏会直接用它的令牌，不用再填。' : '') + '</p>' +
    '<ol style="padding-left:1.2em;margin:6px 0"><li>还没有仓库：<a href="' + HubSync.newRepoUrl + '" target="_blank" rel="noopener">新建私有仓库 moyue-library</a>（墨阅用过的可以直接用）。</li>' +
    '<li><a href="' + HubSync.tokenUrl + '" target="_blank" rel="noopener">生成令牌</a>：Repository access 选 Only select repositories 并勾上这个仓库，权限已填好（Contents 读写），点 Generate token 复制。</li>' +
    '<li>把仓库名和令牌填在下面。每台设备填一次；游戏厅里其他接了云存档的游戏会自动共用。</li></ol>' +
    '<input id="cRepo" placeholder="用户名/仓库名，例如 Chunxiao-Lin-2023/moyue-library" style="width:100%;font-size:16px;padding:9px;margin:4px 0;border-radius:8px;border:1px solid #4a3a66;background:#120d1c;color:#efe6f6" value="' + esc(HubSync.repo()) + '">' +
    '<input id="cTok" type="password" placeholder="github_pat_…" autocomplete="off" style="width:100%;font-size:16px;padding:9px;margin:4px 0;border-radius:8px;border:1px solid #4a3a66;background:#120d1c;color:#efe6f6">' +
    '<div id="cMsg" style="min-height:1.5em;color:#ff9a8a;font-size:.9em"></div>' +
    '<p style="font-size:.82em;opacity:.75">令牌只保存在这台设备的浏览器里，只发给 GitHub。</p></div>';
}
function bindConnect(root, done) {
  const go = root.querySelector('#cGo'); if (!go) return;
  go.onclick = async () => {
    go.disabled = true; root.querySelector('#cMsg').textContent = '正在检查仓库……'; if (S && GAME_ON) save();
    const r = await HubSync.connect(root.querySelector('#cRepo').value, root.querySelector('#cTok').value);
    go.disabled = false; root.querySelector('#cMsg').textContent = r.ok ? '' : r.msg;
    if (r.ok) { const n = await cloudPullAll(); done(r.msg + (n ? '，取回了 ' + n + ' 个云端存档' : '，已上传本机存档')); }
  };
}
function cloudSheet() {
  if (typeof HubSync === 'undefined' || !HubSync.available()) return sheet(H('云存档', '☁️') + '<p>' + cloudStatus() + '</p>');
  if (HubSync.on()) {
    sheet(H('云存档', '☁️') + '<p class="small">' + cloudStatus() + '</p><div class="opts"><button class="btn pri w" id="cSync">立即同步</button>' + (HubSync.source() === 'hub' ? '<button class="btn red w" id="cOff">断开（这台设备）</button>' : '<p class="small dim">令牌来自墨阅。要断开，请在墨阅里断开 GitHub 同步。</p>') + '</div>');
    $('#cSync').onclick = async () => { save(); await cloudPush(SLOT); const n = await cloudPullAll(); toast('☁️ 已同步' + (n ? '，取回 ' + n + ' 个更新的存档' : '')); cloudSheet(); };
    if ($('#cOff')) $('#cOff').onclick = () => { HubSync.disconnect(); toast('已断开云存档'); cloudSheet(); };
    return;
  }
  const el = sheet(H('连接云存档', '☁️') + cloudConnectHtml() + '<button class="btn pri w" id="cGo">连接并同步</button>');
  bindConnect(el, msg => { toast('☁️ ' + msg); closeSheet(); if (S && GAME_ON) { load(SLOT); render(); } });
}
