// In-window menu bar for Windows / Linux. The model (labels, shortcuts, check marks) comes from the main process,
// which also runs the chosen item, so this is only drawing + keyboard/mouse handling. Unlike the OS menu bar it
// follows the theme and the interface zoom.
import { h } from './util.js';

let bar, model = [], openIdx = -1, stack = [], api;

export function initMenubar(_api, host) {
  api = _api;
  bar = host;
  bar.addEventListener('mousedown', (e) => e.preventDefault()); // keep the editor's focus and selection
  api.onMenuModel((m) => apply(m));
  api.menuGet().then(apply).catch(() => {});
  document.addEventListener('mousedown', (e) => { if (openIdx >= 0 && !e.target.closest('.mb-pop, #menubar')) closeAll(); }, true);
  window.addEventListener('blur', () => closeAll());
  window.addEventListener('resize', () => closeAll());
  document.addEventListener('keydown', onKey, true);
}

function apply(m) {
  if (!m) return;
  model = m.items || [];
  document.body.classList.toggle('inapp-menu', !!m.inApp);
  const wasOpen = openIdx;
  render();
  if (wasOpen >= 0 && document.querySelector('.mb-pop')) openTop(wasOpen, false);
}

// "文件(&F)" → shows "文件(F)" with F underlined; Alt+F opens it
const mnemonic = (label) => { const m = /&(\w)/.exec(label || ''); return m ? m[1].toLowerCase() : ''; };
function labelEl(label) {
  const parts = String(label || '').split(/&(\w)/);
  return parts.length < 3 ? [label] : [parts[0], h('u', {}, parts[1]), parts.slice(2).join('')];
}
function render() {
  bar.innerHTML = '';
  model.forEach((top, i) => {
    const b = h('div', { class: 'mb-top' + (i === openIdx ? ' open' : ''), onmousedown: (e) => { e.preventDefault(); openIdx === i ? closeAll() : openTop(i, true); },
      onmouseenter: () => { if (openIdx >= 0 && openIdx !== i) openTop(i, true); } }, ...labelEl(top.label));
    bar.append(b);
  });
}

function closeAll() {
  document.querySelectorAll('.mb-pop').forEach(p => p.remove());
  stack = [];
  if (openIdx >= 0) { openIdx = -1; render(); }
}

function openTop(i, fresh) {
  document.querySelectorAll('.mb-pop').forEach(p => p.remove());
  stack = [];
  openIdx = i; render();
  const anchor = bar.children[i].getBoundingClientRect();
  popup(model[i].submenu || [], anchor.left, anchor.bottom, 0, fresh ? -1 : 0);
}

function popup(items, x, y, level, active = -1) {
  const pop = h('div', { class: 'mb-pop' });
  pop.addEventListener('mousedown', (e) => e.preventDefault());
  const rows = [];
  items.forEach((it) => {
    if (it.sep) { pop.append(h('div', { class: 'mb-sep' })); return; }
    const row = h('div', { class: 'mb-item' + (it.enabled ? '' : ' disabled') + (it.submenu ? ' has-sub' : '') },
      h('span', { class: 'mb-check' }, it.checked ? (it.type === 'radio' ? '●' : '✓') : ''),
      h('span', { class: 'mb-label' }, String(it.label || '').replace(/&(\w)/g, '$1')),
      h('span', { class: 'mb-accel' }, it.submenu ? '›' : it.accel || ''));
    row._it = it;
    row.addEventListener('mouseenter', () => setActive(level, rows.indexOf(row), true));
    row.addEventListener('mouseup', () => choose(level, rows.indexOf(row)));
    rows.push(row); pop.append(row);
  });
  document.body.append(pop);
  const r = pop.getBoundingClientRect();
  pop.style.left = Math.max(2, Math.min(x, innerWidth - r.width - 4)) + 'px';
  pop.style.top = Math.max(2, Math.min(y, innerHeight - r.height - 4)) + 'px';
  stack[level] = { pop, rows, active: -1 };
  stack.length = level + 1;
  if (active >= 0) setActive(level, firstEnabled(rows, active, 1), false);
  return pop;
}

const firstEnabled = (rows, from, dir) => {
  for (let k = 0; k < rows.length; k++) { const i = (from + dir * k + rows.length * 4) % rows.length; if (rows[i]._it.enabled) return i; }
  return -1;
};

let subTimer = 0;
function setActive(level, i, byMouse) {
  const st = stack[level]; if (!st) return;
  st.rows.forEach((r, k) => r.classList.toggle('active', k === i));
  st.active = i;
  // close deeper levels, open this item's submenu (after a short hover delay with the mouse)
  for (let l = stack.length - 1; l > level; l--) stack[l].pop.remove();
  stack.length = level + 1;
  clearTimeout(subTimer);
  const it = st.rows[i] && st.rows[i]._it;
  if (it && it.submenu && it.enabled) {
    const open = () => { if (stack[level] && stack[level].active === i) { const rr = st.rows[i].getBoundingClientRect(); popup(it.submenu, rr.right - 2, rr.top - 4, level + 1); } };
    if (byMouse) subTimer = setTimeout(open, 120); else open();
  }
}

function choose(level, i) {
  const st = stack[level]; if (!st) return;
  const it = st.rows[i] && st.rows[i]._it;
  if (!it || !it.enabled) return;
  if (it.submenu) { clearTimeout(subTimer); const rr = st.rows[i].getBoundingClientRect(); if (!stack[level + 1]) popup(it.submenu, rr.right - 2, rr.top - 4, level + 1, 0); return; }
  closeAll();
  api.menuInvoke(it.id);
}

function onKey(e) {
  // Alt+F / F10 style access: Alt alone toggles keyboard focus onto the bar
  if (openIdx < 0) {
    if (!document.body.classList.contains('inapp-menu')) return;
    if (e.key === 'F10' && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); openTop(0, false); return; }
    if (e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && /^Key[A-Z]$/.test(e.code)) {
      const i = model.findIndex(t => mnemonic(t.label) === e.code.slice(3).toLowerCase());
      if (i >= 0) { e.preventDefault(); e.stopPropagation(); openTop(i, false); }
    }
    return;
  }
  // inside an open menu, a letter picks the item with that mnemonic
  if (/^Key[A-Z]$/.test(e.code) && !e.ctrlKey && !e.metaKey) {
    const st = stack[stack.length - 1], k = e.code.slice(3).toLowerCase();
    const i = st.rows.findIndex(r => mnemonic(r._it.label) === k && r._it.enabled);
    if (i >= 0) { e.preventDefault(); e.stopPropagation(); setActive(stack.length - 1, i, false); choose(stack.length - 1, i); return; }
  }
  const lvl = stack.length - 1, st = stack[lvl];
  const stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.key === 'Escape') { stop(); if (lvl > 0) { stack[lvl].pop.remove(); stack.length = lvl; } else closeAll(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); const d = e.key === 'ArrowDown' ? 1 : -1; setActive(lvl, firstEnabled(st.rows, (st.active < 0 ? (d > 0 ? -1 : 0) : st.active) + d, d), false); }
  else if (e.key === 'ArrowRight') {
    stop();
    const it = st.rows[st.active] && st.rows[st.active]._it;
    if (it && it.submenu) { const rr = st.rows[st.active].getBoundingClientRect(); popup(it.submenu, rr.right - 2, rr.top - 4, lvl + 1, 0); }
    else openTop((openIdx + 1) % model.length, false);
  } else if (e.key === 'ArrowLeft') {
    stop();
    if (lvl > 0) { stack[lvl].pop.remove(); stack.length = lvl; } else openTop((openIdx - 1 + model.length) % model.length, false);
  } else if (e.key === 'Enter' || e.key === ' ') { stop(); if (st.active >= 0) choose(lvl, st.active); }
}
