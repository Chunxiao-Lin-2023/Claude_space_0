// Theme registry: every theme is a small palette; UI shades, the Monaco editor theme and the Markdown preview colours
// are derived from it, so adding themes costs a few hundred bytes each and no extra memory.
//   bg: editor / page   side: side bars & panels   bar: title / tab bar   fg: text   accent: highlights
//   syntax: c comment · k keyword · s string · n number · t type · v variable / identifier · a annotation / attribute

const T = (id, name, group, dark, bg, side, bar, fg, accent, syn) => ({ id, name, group, dark, bg, side, bar, fg, accent, syn });
const S = (c, k, s, n, t, v, a) => ({ c, k, s, n, t, v, a });

const RAW_THEMES = [
  // ---------------------------------------------------------------- dark
  T('dark', '默认深色', '深色', true, '#1e1f22', '#26282c', '#2b2d30', '#d7dae0', '#4c9be8', S('7f8c98', 'c678dd', '98c379', 'd19a66', '4ec9b0', '61afef', 'e5c07b')),
  T('onedark', 'One Dark', '深色', true, '#282c34', '#21252b', '#1d2026', '#abb2bf', '#61afef', S('5c6370', 'c678dd', '98c379', 'd19a66', 'e5c07b', 'e06c75', '56b6c2')),
  T('tokyonight', '东京之夜 Tokyo Night', '深色', true, '#1a1b26', '#16161e', '#13131a', '#c0caf5', '#7aa2f7', S('565f89', 'bb9af7', '9ece6a', 'ff9e64', '2ac3de', '7dcfff', 'e0af68')),
  T('catppuccin', '卡布奇诺 Catppuccin Mocha', '深色', true, '#1e1e2e', '#181825', '#11111b', '#cdd6f4', '#cba6f7', S('6c7086', 'cba6f7', 'a6e3a1', 'fab387', 'f9e2af', '89b4fa', 'f5c2e7')),
  T('dracula', 'Dracula', '深色', true, '#282a36', '#21222c', '#191a21', '#f8f8f2', '#bd93f9', S('6272a4', 'ff79c6', 'f1fa8c', 'bd93f9', '8be9fd', '50fa7b', 'ffb86c')),
  T('nord', '北极 Nord', '深色', true, '#2e3440', '#2a2f3a', '#3b4252', '#d8dee9', '#88c0d0', S('616e88', '81a1c1', 'a3be8c', 'b48ead', '8fbcbb', '88c0d0', 'ebcb8b')),
  T('ghdimmed', 'GitHub 暗灰', '深色', true, '#22272e', '#1c2128', '#2d333b', '#adbac7', '#539bf5', S('768390', 'f47067', '96d0ff', '6cb6ff', 'f69d50', 'dcbdfb', '8ddb8c')),
  T('everforest', '森林 Everforest', '深色', true, '#2d353b', '#272e33', '#232a2e', '#d3c6aa', '#a7c080', S('859289', 'e67e80', 'a7c080', 'd699b6', 'dbbc7f', '7fbbb3', 'e69875')),
  T('gruvbox', '复古 Gruvbox', '深色', true, '#282828', '#1d2021', '#32302f', '#ebdbb2', '#fabd2f', S('928374', 'fb4934', 'b8bb26', 'd3869b', 'fabd2f', '83a598', 'fe8019')),
  T('monokai', 'Monokai', '深色', true, '#272822', '#1e1f1c', '#1a1b17', '#f8f8f2', '#a6e22e', S('75715e', 'f92672', 'e6db74', 'ae81ff', '66d9ef', 'a6e22e', 'fd971f')),
  T('soldark', 'Solarized 深色', '深色', true, '#002b36', '#00232c', '#073642', '#93a1a1', '#268bd2', S('586e75', '859900', '2aa198', 'd33682', 'b58900', '268bd2', 'cb4b16')),
  T('rosepine', '玫瑰松 Rosé Pine', '深色', true, '#191724', '#1f1d2e', '#16141f', '#e0def4', '#ebbcba', S('6e6a86', '3e8fb0', 'f6c177', 'ebbcba', '9ccfd8', 'c4a7e7', 'eb6f92')),
  T('inkdark', '墨夜', '深色', true, '#1b1d1f', '#161718', '#202224', '#d9d4c7', '#c8a96a', S('6f6a60', 'c98f6b', 'a3b18a', 'd4a373', '8fb3a9', 'c7b48a', 'b48ead')),
  T('midnight', '午夜蓝', '深色', true, '#0f172a', '#0b1222', '#111c33', '#cbd5e1', '#38bdf8', S('64748b', 'c084fc', '86efac', 'fbbf24', '2dd4bf', '93c5fd', 'f472b6')),
  // ---------------------------------------------------------------- light
  T('light', '默认浅色', '浅色', false, '#ffffff', '#eef0f3', '#f3f4f6', '#1f2328', '#2f6fd6', S('6a737d', 'cf222e', '0a3069', '0550ae', '953800', '8250df', 'b08800')),
  T('xuanzhi', '宣纸', '浅色', false, '#faf8f2', '#f1ede3', '#ebe6d9', '#2b2b2b', '#b5332e', S('9a958a', 'b5332e', '3f6e3f', 'a0522d', '1f5f7a', '4a4a8a', '8a6d1f')),
  T('sepia', '护眼 纸张', '浅色', false, '#f5ecd7', '#ece1c6', '#e6d9ba', '#3d3426', '#a0522d', S('8c7b62', '9c3d2f', '4f6b2a', '9a5b13', '2f6f6f', '3a5a8c', '8a5a00')),
  T('celadon', '青瓷', '浅色', false, '#f2f7f4', '#e3eee8', '#d9e8df', '#22332b', '#3e8e7e', S('7f9a8c', '2e6f9e', '4f7942', 'b06a2e', '3e8e7e', '6b4f9e', 'a0522d')),
  T('sakura', '樱花', '浅色', false, '#fff7f9', '#fdecf1', '#fae1e8', '#4a3540', '#d6668c', S('a48b96', 'c2416b', '4f8a5b', 'b5651d', '3d7ea6', '8a4fae', 'c27c0e')),
  T('latte', '拿铁 Catppuccin Latte', '浅色', false, '#eff1f5', '#e6e9ef', '#dce0e8', '#4c4f69', '#8839ef', S('9ca0b0', '8839ef', '40a02b', 'fe640b', 'df8e1d', '1e66f5', 'ea76cb')),
  T('snow', '雪原 Nord Light', '浅色', false, '#eceff4', '#e5e9f0', '#d8dee9', '#2e3440', '#5e81ac', S('7b88a1', '5e81ac', '5c7f3c', '9a6b94', '3b7f8f', '4c6e9c', 'b0892f')),
  T('dawn', '晨曦 Rosé Pine Dawn', '浅色', false, '#faf4ed', '#fffaf3', '#f2e9e1', '#575279', '#d7827e', S('9893a5', '286983', 'ea9d34', 'd7827e', '56949f', '907aa9', 'b4637a')),
  T('sollight', 'Solarized 浅色', '浅色', false, '#fdf6e3', '#eee8d5', '#e6dfc8', '#586e75', '#268bd2', S('93a1a1', '859900', '2aa198', 'd33682', 'b58900', '268bd2', 'cb4b16')),
  T('gruvlight', '复古浅色 Gruvbox Light', '浅色', false, '#fbf1c7', '#f2e5bc', '#ebdbb2', '#3c3836', '#076678', S('928374', '9d0006', '79740e', '8f3f71', 'b57614', '076678', 'af3a03')),
  // ---------------------------------------------------------------- high contrast
  T('hc', '高对比度', '高对比度', true, '#000000', '#0b0b0b', '#0b0b0b', '#ffffff', '#f38518', S('7ca668', '569cd6', 'ce9178', 'b5cea8', '4ec9b0', '9cdcfe', 'dcdcaa')),
];

// ---------------------------------------------------------------- colour helpers
const hex = (c) => { c = c.replace('#', ''); if (c.length === 3) c = [...c].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
const toHex = (rgb) => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, f) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * f)); };
const lum = (c) => { const [r, g, b] = hex(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// darken (light themes) or lighten (dark themes) a colour just enough to reach a WCAG contrast ratio on every background
function ensure(c, bgs, target, dark) {
  const to = dark ? '#ffffff' : '#000000';
  let out = c;
  for (let f = 0.04; f <= 1.0001 && Math.min(...bgs.map(b => contrast(out, b))) < target; f += 0.04) out = mix(c, to, f);
  return out;
}
// Readability floor for every theme: body text ≥ 7:1 (WCAG AAA), syntax colours and comments ≥ 4.5:1 (AA),
// accent (links, active marks) ≥ 3:1. Themes that already meet it are unchanged.
function readable(t) {
  if (t.id === 'hc') return t;
  const bgs = [t.bg, t.side, t.bar], d = t.dark;
  const syn = Object.fromEntries(Object.entries(t.syn).map(([k, v]) => [k, ensure('#' + v, [t.bg], 4.5, d).slice(1)]));
  return { ...t, fg: ensure(t.fg, bgs, 7, d), accent: ensure(t.accent, bgs, 3, d), syn };
}
export const THEMES = RAW_THEMES.map(readable);
export const themeById = (id) => THEMES.find(t => t.id === id) || THEMES[0];

// CSS custom properties for the application UI
export function uiVars(t) {
  const d = t.dark, hc = t.id === 'hc';
  const hover = hc ? '#1d1d1d' : mix(t.side, t.fg, d ? 0.09 : 0.07), surfaces = [t.bg, t.side, t.bar, hover];
  return {
    '--bg': t.bg, '--bg2': t.bar, '--bg3': mix(t.bg, t.side, 0.5), '--panel': t.side,
    '--hover': hc ? '#1d1d1d' : mix(t.side, t.fg, d ? 0.09 : 0.07), '--active': hc ? '#2a2a2a' : mix(t.side, t.fg, d ? 0.15 : 0.12),
    // secondary text ≥ 5.5:1 and hints / icons ≥ 4.5:1 on every surface they sit on
    '--fg': t.fg, '--fg2': ensure(mix(t.fg, t.bg, 0.25), surfaces, 5.5, d), '--muted': ensure(mix(t.fg, t.bg, 0.45), surfaces, 4.5, d),
    '--border': hc ? '#6fc3df' : mix(t.side, t.fg, d ? 0.13 : 0.14), '--accent': t.accent, '--accent-fg': lum(t.accent) > 0.45 ? '#111111' : '#ffffff',
    '--tab-active': t.bg, '--scroll': mix(t.side, t.fg, d ? 0.22 : 0.25),
    '--shadow': d ? '0 8px 28px rgba(0,0,0,.45)' : '0 8px 28px rgba(0,0,0,.16)',
    '--pdf-bg': d ? mix(t.bg, '#8a8a8a', 0.18) : mix(t.side, '#000000', 0.07),
  };
}

// Monaco editor theme
export function monacoThemeData(t) {
  const s = t.syn, d = t.dark;
  const csvCols = [s.v, s.a, s.s, s.k, s.t, s.n, s.c, t.fg.slice(1)];
  return {
    base: t.id === 'hc' ? 'hc-black' : d ? 'vs-dark' : 'vs', inherit: true,
    rules: [
      { token: '', foreground: t.fg.slice(1) },
      { token: 'comment', foreground: s.c, fontStyle: 'italic' },
      { token: 'keyword', foreground: s.k }, { token: 'keyword.control', foreground: s.k },
      { token: 'type', foreground: s.t }, { token: 'type.identifier', foreground: s.t },
      { token: 'number', foreground: s.n }, { token: 'number.hex', foreground: s.n }, { token: 'number.float', foreground: s.n },
      { token: 'string', foreground: s.s }, { token: 'string.escape', foreground: s.a },
      { token: 'annotation', foreground: s.a }, { token: 'attribute.name', foreground: s.a }, { token: 'attribute.value', foreground: s.s },
      { token: 'variable', foreground: s.v }, { token: 'variable.predefined', foreground: s.v }, { token: 'predefined', foreground: s.v },
      { token: 'tag', foreground: s.k }, { token: 'metatag', foreground: s.a }, { token: 'regexp', foreground: s.a },
      { token: 'delimiter', foreground: mix(t.fg, t.bg, 0.2).slice(1) }, { token: 'operator', foreground: mix(t.fg, t.bg, 0.1).slice(1) },
      { token: 'keyword.md', foreground: s.k }, { token: 'strong', fontStyle: 'bold' }, { token: 'emphasis', fontStyle: 'italic' },
      { token: 'invalid', foreground: d ? 'ff6b6b' : 'd73a49' },
      ...csvCols.map((c, i) => ({ token: `csv${i}`, foreground: c })),
    ],
    colors: {
      'editor.background': t.bg, 'editor.foreground': t.fg,
      'editor.lineHighlightBackground': mix(t.bg, t.fg, d ? 0.05 : 0.04), 'editor.lineHighlightBorder': '#00000000',
      'editor.selectionBackground': t.accent + (d ? '55' : '40'), 'editor.inactiveSelectionBackground': t.accent + '28',
      'editor.selectionHighlightBackground': t.accent + '22', 'editor.wordHighlightBackground': t.accent + '22',
      'editor.findMatchBackground': t.accent + '66', 'editor.findMatchHighlightBackground': t.accent + '33',
      'editorCursor.foreground': t.accent,
      'editorLineNumber.foreground': ensure(mix(t.fg, t.bg, 0.6), [t.bg], 3.5, d), 'editorLineNumber.activeForeground': t.fg,
      'editorIndentGuide.background1': mix(t.bg, t.fg, 0.08), 'editorIndentGuide.activeBackground1': mix(t.bg, t.fg, 0.3),
      'editorGutter.background': t.bg, 'minimap.background': t.bg, 'editorWhitespace.foreground': mix(t.bg, t.fg, 0.18),
      'editorRuler.foreground': mix(t.bg, t.fg, 0.08), 'editorStickyScroll.background': mix(t.bg, t.side, 0.6),
      'editorWidget.background': t.side, 'editorWidget.border': mix(t.side, t.fg, 0.15), 'editorSuggestWidget.background': t.side,
      'editorSuggestWidget.selectedBackground': mix(t.side, t.accent, 0.25), 'editorHoverWidget.background': t.side,
      'input.background': t.bg, 'dropdown.background': t.side, 'list.hoverBackground': mix(t.side, t.fg, 0.08),
      'scrollbarSlider.background': mix(t.side, t.fg, 0.25) + '70', 'scrollbarSlider.hoverBackground': mix(t.side, t.fg, 0.35) + '90',
      'editorBracketMatch.background': t.accent + '30', 'editorBracketMatch.border': t.accent + '80',
      'diffEditor.insertedTextBackground': (d ? '#3fb950' : '#2da44e') + '30', 'diffEditor.removedTextBackground': (d ? '#f85149' : '#cf222e') + '30',
    },
  };
}

// Markdown preview variables
export function previewVars(t) {
  const d = t.dark;
  return `--scheme:${d ? 'dark' : 'light'};--fg:${t.fg};--bg:${t.bg};--border:${mix(t.bg, t.fg, d ? 0.16 : 0.15)};--link:${t.accent};` +
    `--code-bg:${mix(t.bg, t.fg, d ? 0.08 : 0.06)};--pre-bg:${mix(t.bg, t.fg, d ? 0.04 : 0.03)};--quote:${t.accent};--quote-bg:${mix(t.bg, t.accent, 0.06)};` +
    `--muted:${ensure(mix(t.fg, t.bg, 0.4), [t.bg], 4.5, t.dark)};--stripe:${mix(t.bg, t.fg, 0.025)}`;
}
