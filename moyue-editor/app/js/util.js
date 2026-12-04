// Shared helpers: DOM, dialogs, toasts, script loading
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const basename = (p) => (p || '').split(/[\\/]/).pop();
export const dirname = (p) => { const i = Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\')); return i >= 0 ? p.slice(0, i) : ''; };
export const extname = (p) => { const b = basename(p); const i = b.lastIndexOf('.'); return i > 0 ? b.slice(i + 1).toLowerCase() : ''; };
export const sep = (p) => (p && p.includes('\\') ? '\\' : '/');
export function joinPath(dir, rel) {
  const s = sep(dir);
  const parts = (dir + s + rel).split(/[\\/]+/);
  const out = [];
  for (const part of parts) {
    if (part === '..') out.pop(); else if (part !== '.' && part !== '') out.push(part);
    else if (part === '' && out.length === 0) out.push('');
  }
  let r = out.join(s);
  if (/^[A-Za-z]:$/.test(out[0] || '')) r = out.join(s);
  return r;
}
export function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
export function formatSize(n) {
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1024 ** 3) return (n / 1024 / 1024).toFixed(1) + ' MB';
  return (n / 1024 ** 3).toFixed(2) + ' GB';
}

// Load a UMD script as a global even though the Monaco AMD loader defines `define`
const umdCache = new Map();
export function loadUMD(src, globalName) {
  if (window[globalName]) return Promise.resolve(window[globalName]);
  if (umdCache.has(src)) return umdCache.get(src);
  const p = new Promise((resolve, reject) => {
    const savedDefine = window.define;
    window.define = undefined;
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => { window.define = savedDefine; resolve(window[globalName]); };
    s.onerror = (e) => { window.define = savedDefine; reject(new Error('无法加载 ' + src)); };
    document.head.appendChild(s);
  });
  umdCache.set(src, p);
  return p;
}

// ---------- toast ----------
let toastTimer;
export function toast(msg, kind = 'info', ms = 2600) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'show ' + kind;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, ms);
}

// ---------- modal dialogs (window.prompt/confirm are not available in Electron) ----------
export function modal(build) {
  return new Promise((resolve) => {
    const root = $('#modalRoot');
    const back = h('div', { class: 'modal-back' });
    const box = h('div', { class: 'modal' });
    back.append(box);
    let done = false;
    const close = (v) => { if (done) return; done = true; back.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(undefined); } };
    document.addEventListener('keydown', onKey, true);
    back.addEventListener('mousedown', (e) => { if (e.target === back) close(undefined); });
    build(box, close);
    root.append(back);
    const f = box.querySelector('[autofocus]') || box.querySelector('input,select,textarea,button');
    if (f) setTimeout(() => { f.focus(); if (f.select) f.select(); }, 0);
  });
}

export function prompt(title, value = '', opts = {}) {
  return modal((box, close) => {
    const input = h(opts.multiline ? 'textarea' : 'input', { class: 'modal-input', type: opts.password ? 'password' : 'text', autofocus: true, placeholder: opts.placeholder || '' });
    input.value = value;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (!opts.multiline || e.ctrlKey || e.metaKey)) { e.preventDefault(); close(input.value); }
    });
    box.append(
      h('div', { class: 'modal-title' }, title),
      opts.hint ? h('div', { class: 'modal-hint' }, opts.hint) : null,
      input,
      h('div', { class: 'modal-actions' },
        h('button', { class: 'btn', onclick: () => close(undefined) }, '取消'),
        h('button', { class: 'btn primary', onclick: () => close(input.value) }, opts.ok || '确定')),
    );
  });
}

export function confirmBox(title, message, buttons = ['确定', '取消']) {
  return modal((box, close) => {
    box.append(
      h('div', { class: 'modal-title' }, title),
      message ? h('div', { class: 'modal-msg' }, message) : null,
      h('div', { class: 'modal-actions' }, ...buttons.map((b, i) =>
        h('button', { class: 'btn' + (i === 0 ? ' primary' : ''), onclick: () => close(i) }, b))),
    );
  }).then(v => (v === undefined ? buttons.length - 1 : v));
}

export function infoBox(title, html) {
  return modal((box, close) => {
    box.classList.add('wide');
    box.append(h('div', { class: 'modal-title' }, title), h('div', { class: 'modal-body', html }),
      h('div', { class: 'modal-actions' }, h('button', { class: 'btn primary', onclick: () => close() }, '关闭')));
  });
}

// VS Code-style quick pick: items = [{label, detail?, value}]
export function pick(items, opts = {}) {
  return modal((box, close) => {
    box.classList.add('quickpick');
    const input = h('input', { class: 'modal-input', placeholder: opts.placeholder || '输入以筛选…', autofocus: true });
    const list = h('div', { class: 'qp-list' });
    let filtered = items, idx = Math.max(0, items.findIndex(i => i.current));
    const render = () => {
      list.innerHTML = '';
      filtered.forEach((it, i) => {
        const row = h('div', { class: 'qp-item' + (i === idx ? ' active' : '') + (it.current ? ' current' : ''), onmousedown: (e) => { e.preventDefault(); close(it.value); } },
          h('span', { class: 'qp-label' }, it.label), it.detail ? h('span', { class: 'qp-detail' }, it.detail) : null);
        list.append(row);
      });
      const a = list.children[idx]; if (a) a.scrollIntoView({ block: 'nearest' });
    };
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      filtered = !q ? items : items.filter(i => (i.label + ' ' + (i.detail || '') + ' ' + (i.keywords || '')).toLowerCase().includes(q));
      idx = 0; render();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { idx = Math.min(filtered.length - 1, idx + 1); render(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); render(); e.preventDefault(); }
      else if (e.key === 'Enter') { if (filtered[idx]) close(filtered[idx].value); e.preventDefault(); }
    });
    box.append(opts.title ? h('div', { class: 'modal-title' }, opts.title) : null, input, list);
    render();
  });
}

// custom form dialog: fields = [{key,label,type:'number'|'text'|'select'|'checkbox', options, value}]
export function form(title, fields, opts = {}) {
  return modal((box, close) => {
    box.classList.add('wide');
    const inputs = {};
    const grid = h('div', { class: 'form-grid' });
    for (const f of fields) {
      let el;
      if (f.type === 'select') {
        el = h('select', {}, ...f.options.map(o => { const op = h('option', { value: o.value }, o.label); if (String(o.value) === String(f.value)) op.selected = true; return op; }));
      } else if (f.type === 'checkbox') {
        el = h('input', { type: 'checkbox' }); el.checked = !!f.value;
      } else if (f.type === 'textarea') {
        el = h('textarea', { rows: f.rows || 6, spellcheck: 'false' }); el.value = f.value ?? '';
        el.addEventListener('keydown', (e) => e.stopPropagation());
      } else {
        el = h('input', { type: f.type || 'text', min: f.min, max: f.max, step: f.step }); el.value = f.value ?? '';
      }
      inputs[f.key] = el;
      const btn = f.button ? h('button', { class: 'btn small', type: 'button', onclick: () => f.button.action((v) => { el.value = v; }) }, f.button.label) : null;
      grid.append(h('label', { class: 'form-label' }, f.label), h('div', { class: 'form-field' }, btn ? h('div', { class: 'form-row' }, el, btn) : el, f.hint ? h('span', { class: 'form-hint', style: { whiteSpace: 'pre-line' } }, f.hint) : null));
    }
    const collect = () => {
      const out = {};
      for (const f of fields) {
        const el = inputs[f.key];
        out[f.key] = f.type === 'checkbox' ? el.checked : f.type === 'number' ? Number(el.value) : el.value;
      }
      return out;
    };
    box.append(h('div', { class: 'modal-title' }, title), grid,
      h('div', { class: 'modal-actions' },
        h('button', { class: 'btn', onclick: () => close(undefined) }, '取消'),
        h('button', { class: 'btn primary', onclick: () => close(collect()) }, opts.ok || '确定')));
  });
}

// popup context menu: items = [{label, action, disabled, sep}]
export function contextMenu(x, y, items) {
  document.querySelectorAll('.ctx-menu').forEach(m => m.remove());
  const menu = h('div', { class: 'ctx-menu' });
  for (const it of items) {
    if (it.sep) { menu.append(h('div', { class: 'ctx-sep' })); continue; }
    menu.append(h('div', { class: 'ctx-item' + (it.disabled ? ' disabled' : ''), onmousedown: (e) => { e.preventDefault(); e.stopPropagation(); if (it.disabled) return; menu.remove(); it.action(); } },
      h('span', {}, it.label), it.hint ? h('span', { class: 'ctx-hint' }, it.hint) : null));
  }
  document.body.append(menu);
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.min(x, innerWidth - r.width - 4) + 'px';
  menu.style.top = Math.min(y, innerHeight - r.height - 4) + 'px';
  const off = (e) => { if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('mousedown', off, true); } };
  setTimeout(() => document.addEventListener('mousedown', off, true), 0);
}
