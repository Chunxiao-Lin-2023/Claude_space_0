// Update UI: check GitHub Releases, show what's new, download with progress, install (silent in-place update).
import { h, toast, form, modal, escapeHtml, formatSize } from './util.js';

const api = window.api;
let busy = false;

// manual = from the menu (always report); otherwise a quiet background check
export async function checkForUpdates({ manual = false, confirmQuit } = {}) {
  if (busy) return;
  const cfg = await api.updateConfig();
  if (!manual) {
    if (!cfg.auto) return;
    if (Date.now() - (cfg.lastCheck || 0) < 20 * 60 * 1000) return; // background checks: at most every 20 minutes
    if (document.querySelector('.update-banner')) return;
  }
  let info;
  try { info = await api.updateCheck(); }
  catch (e) { if (manual) toast('检查更新失败：' + e.message, 'error', 6000); return; }
  if (!info.available) { if (manual) toast(info.latest ? `已是最新版本（${info.current}）` : `没有找到发布的版本（${cfg.repo}）`, 'ok'); return; }
  if (!manual && info.skipped) return;
  if (!manual) return showBanner(info, confirmQuit);
  return showDialog(info, confirmQuit);
}

// banner: an installed copy downloads the new version in the background first, so one click restarts into it
async function showBanner(info, confirmQuit) {
  document.querySelector('.update-banner')?.remove();
  const env = await api.updateInfo();
  const msg = h('span', { class: 'ub-msg' }, `“阅” ${info.latest} 已发布（当前 ${info.current}）`);
  const prog = h('div', { class: 'ub-prog', style: { display: 'none' } }, h('div', { class: 'bar' }));
  const mainBtn = h('button', { class: 'btn small primary' }, env.installed ? '立即更新' : '下载安装程序');
  const notesBtn = h('button', { class: 'btn small', title: '查看这个版本更新了什么', onclick: () => { bar.remove(); showDialog(info, confirmQuit); } }, '更新说明');
  const laterBtn = h('button', { class: 'btn small', title: '下次启动时再提醒', onclick: () => bar.remove() }, '稍后');
  const skipBtn = h('button', { class: 'btn small', onclick: async () => { await api.updateConfig({ skip: info.latest }); bar.remove(); toast('已跳过这个版本，可在“帮助 → 检查更新”中再次更新'); } }, '跳过此版本');
  const bar = h('div', { class: 'update-banner' }, h('span', { class: 'ub-icon' }, '⬆'), h('div', { class: 'ub-text' }, msg, prog), mainBtn, notesBtn, laterBtn, skipBtn);
  document.body.append(bar);
  let file = null, dl = null;
  const off = api.onUpdateProgress((p) => { if (p.total) prog.querySelector('.bar').style.width = (p.received / p.total * 100).toFixed(1) + '%'; });
  const download = () => (dl ||= (async () => {
    busy = true;
    prog.style.display = '';
    try { file = await api.updateDownload(info); return file; }
    finally { busy = false; prog.style.display = 'none'; off && off(); }
  })());
  const ready = () => { msg.textContent = `“阅” ${info.latest} 已下载好，点“立即重启更新”即可完成（当前 ${info.current}）`; mainBtn.textContent = '立即重启更新'; mainBtn.disabled = false; };
  mainBtn.onclick = async () => {
    mainBtn.disabled = true;
    try {
      if (!file) { msg.textContent = `正在下载 ${info.latest}…`; await download(); }
      if (!env.installed) { await install(file, null); bar.remove(); return; }
      msg.textContent = '正在更新，完成后会自动重新打开…';
      await install(file, confirmQuit);
      ready();
    } catch (e) { toast('更新失败：' + e.message, 'error', 8000); dl = null; mainBtn.disabled = false; mainBtn.textContent = '重试'; msg.textContent = `“阅” ${info.latest} 下载失败，可以重试或稍后再试`; }
  };
  // installed copies: fetch it right away in the background (verified by SHA-256), then offer the restart
  if (env.installed) {
    mainBtn.disabled = true; mainBtn.textContent = '正在下载…';
    msg.textContent = `“阅” ${info.latest} 已发布，正在后台下载…`;
    download().then(ready).catch(() => { dl = null; mainBtn.disabled = false; mainBtn.textContent = '立即更新'; msg.textContent = `“阅” ${info.latest} 已发布（当前 ${info.current}）`; });
  }
}

async function showDialog(info, confirmQuit) {
  const env = await api.updateInfo();
  return modal((box, close) => {
    box.classList.add('wide');
    const prog = h('div', { class: 'update-progress', style: { display: 'none' } }, h('div', { class: 'bar' }), h('span', { class: 'txt' }));
    const okBtn = h('button', { class: 'btn primary' }, env.installed ? '下载并更新' : '下载安装程序');
    const laterBtn = h('button', { class: 'btn', onclick: () => close() }, '稍后');
    const skipBtn = h('button', { class: 'btn', onclick: async () => { await api.updateConfig({ skip: info.latest }); close(); } }, '跳过此版本');
    box.append(
      h('div', { class: 'modal-title' }, `发现新版本 ${info.latest}`),
      h('div', { class: 'modal-body' },
        h('p', {}, `当前版本 ${info.current} → 新版本 ${info.latest}${info.date ? `（${new Date(info.date).toLocaleDateString('zh-CN')} 发布）` : ''}，安装包 ${formatSize(info.asset.size)}。`),
        h('div', { class: 'update-notes', html: renderNotes(info.notes) }),
        h('p', { class: 'muted' }, updateHint(env)),
        prog),
      h('div', { class: 'modal-actions' }, skipBtn, h('span', { class: 'spacer' }), laterBtn, okBtn));
    const off = api.onUpdateProgress((p) => {
      const f = p.total ? p.received / p.total : 0;
      prog.querySelector('.bar').style.width = (f * 100).toFixed(1) + '%';
      prog.querySelector('.txt').textContent = `${formatSize(p.received)} / ${formatSize(p.total)}`;
    });
    okBtn.onclick = async () => {
      if (busy) return;
      busy = true;
      okBtn.disabled = skipBtn.disabled = true; laterBtn.textContent = '后台下载';
      prog.style.display = '';
      try {
        const file = await api.updateDownload(info);
        prog.querySelector('.txt').textContent = '下载完成，已校验';
        if (confirmQuit && !(await confirmQuit())) { okBtn.disabled = false; okBtn.textContent = '安装并重启'; okBtn.onclick = () => install(file, confirmQuit); busy = false; return; }
        await install(file, null);
      } catch (e) { toast(e.message, 'error', 8000); okBtn.disabled = skipBtn.disabled = false; laterBtn.textContent = '稍后'; }
      finally { busy = false; }
    };
    void off;
  });
}

function updateHint(env) {
  if (env.platform === 'darwin') return env.installed
    ? `将下载新版本并替换 ${env.dir}，完成后自动重新打开，未保存的文本会自动恢复。`
    : '“阅”还没有放进“应用程序”文件夹（或正在从下载文件夹 / 磁盘映像运行）：下载后会在访达中显示新版本，请把它拖到“应用程序”。之后的版本就能一键更新。';
  if (env.platform === 'linux') return env.installed
    ? '将下载新的 .deb 安装包并安装，需要输入一次系统密码；完成后自动重新打开，未保存的文本会自动恢复。'
    : '当前是免安装版（tar.gz）：下载后会在文件管理器中显示新版本。用 .deb 安装后即可一键更新。';
  return env.installed
    ? `将下载安装包并在原位置（${env.dir}）更新。需要允许一次管理员权限；更新完成后自动重新打开，未保存的文本会自动恢复。`
    : '当前是免安装版：下载后会打开安装程序，可以选择安装位置。之后的版本就能在软件里一键更新。';
}

async function install(file, confirmQuit) {
  if (confirmQuit && !(await confirmQuit())) return;
  try {
    const r = await api.updateInstall(file);
    if (r.mode === 'silent') toast('正在更新，完成后会自动重新打开…', 'ok', 10000);
    else if (r.mode === 'manual') toast('新版本已下载，已在文件夹中显示：' + file, 'ok', 10000);
  } catch (e) { toast(e.message, 'error', 8000); }
}

export async function updateFromFile(confirmQuit) {
  const f = await api.openDialog({ title: '选择“阅”的安装包', single: true, filters: [{ name: '安装包', extensions: ['exe'] }] });
  if (!f.length) return;
  if (!/MoyueEditor-Setup/i.test(f[0])) { toast('请选择 MoyueEditor-Setup-x.y.z.exe', 'warn'); return; }
  await install(f[0], confirmQuit);
}

export async function updateSettings() {
  const cfg = await api.updateConfig();
  const env = await api.updateInfo();
  const r = await form('更新设置', [
    { key: 'auto', label: '启动时自动检查更新', type: 'checkbox', value: !!cfg.auto },
    { key: 'repo', label: '发布仓库（GitHub）', value: cfg.repo, hint: '格式 owner/repo；新版本以 Releases 中的标签区分' },
    { key: 'tagPrefix', label: '版本标签前缀', value: cfg.tagPrefix },
    { key: 'token', label: '访问令牌（私有仓库才需要）', type: 'password', value: cfg.token || '', hint: 'GitHub fine-grained token，只需 Contents: Read 权限；只保存在本机' },
    { key: 'info', label: '当前', type: 'checkbox', value: false, hint: `版本 ${env.version} · ${env.installed ? '已安装于 ' + env.dir : '免安装版（' + env.dir + '）'}` },
  ], { ok: '保存' });
  if (!r) return;
  await api.updateConfig({ auto: r.auto, repo: r.repo.trim(), tagPrefix: r.tagPrefix.trim() || 'moyue-editor-v', token: r.token.trim(), skip: '' });
  toast('已保存更新设置', 'ok');
}

// release notes: a small, safe Markdown subset
function renderNotes(md) {
  if (!md || !md.trim()) return '<p class="muted">（没有更新说明）</p>';
  const lines = escapeHtml(md).split(/\r?\n/);
  let html = '', inList = false;
  for (const l of lines) {
    const li = /^\s*[-*]\s+(.*)/.exec(l);
    if (li) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${inline(li[1])}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    const hd = /^(#{1,4})\s+(.*)/.exec(l);
    if (hd) html += `<h4>${inline(hd[2])}</h4>`;
    else if (l.trim()) html += `<p>${inline(l)}</p>`;
  }
  if (inList) html += '</ul>';
  return html;
}
const inline = (s) => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
