import { numbering } from './pdftoc.js';
// Document symbols (outline / breadcrumbs / sticky scroll / Ctrl+Shift+O), snippets, and Verilog instantiation
let K; // monaco.languages.SymbolKind

// strip comments + strings while keeping column positions (so regexes don't match inside them)
function stripC(lines, lineCommentRe = /\/\/.*$/, block = ['/*', '*/']) {
  let inBlock = false;
  return lines.map((ln) => {
    let out = '';
    for (let i = 0; i < ln.length; i++) {
      if (inBlock) { if (ln.startsWith(block[1], i)) { inBlock = false; out += ' '.repeat(block[1].length); i += block[1].length - 1; } else out += ' '; continue; }
      if (block && ln.startsWith(block[0], i)) { inBlock = true; out += ' '.repeat(block[0].length); i += block[0].length - 1; continue; }
      const ch = ln[i];
      if (ch === '"') { let j = i + 1; while (j < ln.length && ln[j] !== '"') { if (ln[j] === '\\') j++; j++; } out += '"' + ' '.repeat(Math.max(0, Math.min(j, ln.length) - i - 1)) + (j < ln.length ? '"' : ''); i = j; continue; }
      out += ch;
    }
    const m = lineCommentRe && lineCommentRe.exec(out);
    return m ? out.slice(0, m.index) + ' '.repeat(out.length - m.index) : out;
  });
}

const R = (l1, c1, l2, c2) => ({ startLineNumber: l1, startColumn: c1, endLineNumber: l2, endColumn: c2 });
function sym(name, detail, kind, line, col, endLine, endCol, len) {
  return { name: name || '?', detail: detail || '', kind, tags: [], range: R(line, 1, endLine, endCol || 1), selectionRange: R(line, col, line, col + (len || name.length)), children: [] };
}
// nest flat symbols by range containment
function nest(list) {
  list.sort((a, b) => a.range.startLineNumber - b.range.startLineNumber || b.range.endLineNumber - a.range.endLineNumber);
  const contains = (p, c) => p.range.startLineNumber <= c.range.startLineNumber && p.range.endLineNumber >= c.range.endLineNumber &&
    (p.range.startLineNumber < c.range.startLineNumber || p.range.endLineNumber > c.range.endLineNumber);
  const roots = [], stack = [];
  for (const s of list) {
    while (stack.length && !contains(stack[stack.length - 1], s)) stack.pop();
    if (stack.length) stack[stack.length - 1].children.push(s); else roots.push(s);
    stack.push(s);
  }
  return roots;
}

// ---------------------------------------------------------------- Verilog / SystemVerilog
const V_KEYWORDS = new Set(('always always_ff always_comb always_latch assign begin end case casex casez endcase default else for forever generate endgenerate genvar if ' +
  'initial input output inout integer localparam module endmodule parameter reg wire logic signed unsigned function endfunction task endtask while repeat ' +
  'posedge negedge or and not xor nand nor buf bufif0 bufif1 tri supply0 supply1 real time realtime event fork join join_any join_none disable wait ' +
  'typedef enum struct union packed interface endinterface modport package endpackage import export class endclass program endprogram property ' +
  'endproperty sequence endsequence assert assume cover return break continue unique priority bit byte int shortint longint string var automatic static const defparam specify endspecify').split(' '));
const V_BLOCKS = { module: 'endmodule', macromodule: 'endmodule', interface: 'endinterface', package: 'endpackage', program: 'endprogram', class: 'endclass', function: 'endfunction', task: 'endtask', generate: 'endgenerate', property: 'endproperty', sequence: 'endsequence', covergroup: 'endgroup' };

function findEndKeyword(code, from, endKw) {
  const re = new RegExp(`\\b${endKw}\\b`);
  for (let i = from; i < code.length; i++) if (re.test(code[i])) return i;
  return code.length - 1;
}
function blockEnd(code, from) {
  // after an always/initial line: follow begin/end nesting, or a single statement up to ';'
  let depth = 0, seenBegin = false;
  for (let i = from; i < code.length; i++) {
    const toks = code[i].match(/\b(begin|end|case[xz]?|endcase|fork|join(?:_any|_none)?)\b|;/g) || [];
    for (const t of toks) {
      if (t === 'begin' || t === 'fork' || /^case/.test(t)) { depth++; seenBegin = true; }
      else if (t === 'end' || t === 'endcase' || /^join/.test(t)) { depth--; if (seenBegin && depth <= 0) return i; }
      else if (t === ';' && !seenBegin) return i;
    }
  }
  return from;
}

function verilogSymbols(text) {
  const lines = text.split(/\r?\n/);
  const code = stripC(lines);
  const out = [];
  let moduleStart = -1, moduleEnd = -1;
  for (let i = 0; i < code.length; i++) {
    const ln = code[i];
    let m;
    if ((m = /^\s*(?:virtual\s+)?(module|macromodule|interface|package|program|class|covergroup)\s+(?:automatic\s+|static\s+)?([A-Za-z_]\w*)/.exec(ln))) {
      const end = findEndKeyword(code, i + 1, V_BLOCKS[m[1]]);
      const kind = { module: K.Module, macromodule: K.Module, interface: K.Interface, package: K.Package, program: K.Module, class: K.Class, covergroup: K.Struct }[m[1]];
      out.push(sym(m[2], m[1], kind, i + 1, ln.indexOf(m[2]) + 1, end + 1, (lines[end] || '').length + 1));
      if (m[1] === 'module' || m[1] === 'macromodule') {
        moduleStart = i; moduleEnd = end;
        // ports declared on the module line itself, e.g. module top(input clk, output [7:0] q);
        const hdr = /\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*;/.exec(ln.slice(ln.indexOf(m[2])));
        if (hdr && /\b(input|output|inout)\b/.test(hdr[1])) {
          let dir = '', width = '';
          for (const part of hdr[1].split(',')) {
            const d = /^\s*(input|output|inout)\b\s*(?:wire|reg|logic|signed|\s)*(\[[^\]]*\])?\s*(\w+)/.exec(part);
            const nm = d ? d[3] : part.trim().split(/\s+/)[0];
            if (d) { dir = d[1]; width = d[2] || ''; }
            if (nm && /^[A-Za-z_]\w*$/.test(nm)) out.push(sym(nm, `${dir}${width ? ' ' + width : ''}`, K.Field, i + 1, ln.indexOf(nm, ln.indexOf(m[2]) + m[2].length) + 1, i + 1, ln.length + 1));
          }
        }
      }
      continue;
    }
    if ((m = /^\s*(?:virtual\s+|static\s+|protected\s+|local\s+|extern\s+)*(function|task)\s+(?:automatic\s+|static\s+)?(?:[\w:]+\s+|\[[^\]]*\]\s*)*([A-Za-z_]\w*)\s*[(;]/.exec(ln))) {
      const end = findEndKeyword(code, i + 1, V_BLOCKS[m[1]]);
      out.push(sym(m[2], m[1], m[1] === 'function' ? K.Function : K.Method, i + 1, ln.lastIndexOf(m[2]) + 1, end + 1, (lines[end] || '').length + 1));
      continue;
    }
    if ((m = /^\s*(?:([A-Za-z_]\w*)\s*:\s*)?(always_ff|always_comb|always_latch|always|initial|final)\b\s*(@\s*\*|@\s*\([^)]*\)|@\*)?/.exec(ln))) {
      const end = blockEnd(code, i);
      const label = m[1] || (lines[i].match(/\bbegin\s*:\s*(\w+)/) || [])[1];
      const sens = (m[3] || '').replace(/\s+/g, ' ');
      out.push(sym(label ? `${m[2]} : ${label}` : `${m[2]} ${sens}`.trim(), '', K.Event, i + 1, ln.indexOf(m[2]) + 1, end + 1, (lines[end] || '').length + 1, m[2].length));
      continue;
    }
    if ((m = /^\s*(?:for\s*\(.*\)\s*|if\s*\(.*\)\s*|else\s*)?begin\s*:\s*([A-Za-z_]\w*)/.exec(ln)) && /generate|for|if/.test(ln + (code[i - 1] || ''))) {
      const end = blockEnd(code, i);
      out.push(sym(m[1], 'generate', K.Namespace, i + 1, ln.indexOf(m[1]) + 1, end + 1, 1));
      continue;
    }
    if (i > moduleStart && i <= moduleEnd) {
      if ((m = /^\s*(?:parameter|localparam)\s+(?:[\w:]+\s+)?(?:\[[^\]]*\]\s*)?([A-Za-z_]\w*)\s*=\s*([^,;)]*)/.exec(ln))) {
        out.push(sym(m[1], m[2].trim(), K.Constant, i + 1, ln.indexOf(m[1], ln.indexOf('param')) + 1, i + 1, ln.length + 1));
        continue;
      }
      if (/^\s*(input|output|inout)\b/.test(ln)) {
        for (const seg of ln.split(';')) {
          const pm = /^\s*(input|output|inout)\b\s*(?:wire|reg|logic|var|signed|unsigned|tri|\s)*(\[[^\]]*\])?\s*([A-Za-z_][\w\s,]*)/.exec(seg);
          if (!pm) continue;
          for (const nm of pm[3].split(',').map(x => x.trim().split(/\s+/)[0]).filter(n => n && !V_KEYWORDS.has(n))) {
            out.push(sym(nm, `${pm[1]}${pm[2] ? ' ' + pm[2] : ''}`, K.Field, i + 1, Math.max(1, ln.indexOf(nm) + 1), i + 1, ln.length + 1));
          }
        }
        continue;
      }
      if ((m = /^\s*([A-Za-z_]\w*)\s*(#\s*\(.*?\)?)?\s+([A-Za-z_]\w*)\s*(\[[^\]]*\]\s*)?\(/.exec(ln)) && !V_KEYWORDS.has(m[1]) && !V_KEYWORDS.has(m[3])) {
        // module instance; find closing ");"
        let end = i; for (let j = i; j < Math.min(code.length, i + 400); j++) { if (/\)\s*;/.test(code[j])) { end = j; break; } }
        out.push(sym(m[3], m[1], K.Object, i + 1, ln.indexOf(m[3], m[1].length) + 1, end + 1, (lines[end] || '').length + 1));
        continue;
      }
      if ((m = /^\s*(wire|reg|logic|integer|genvar|bit|int)\b\s*(?:signed\s+|unsigned\s+)?(\[[^\]]*\])?\s*([A-Za-z_][\w\s,=\[\]:'"`+\-*]*);/.exec(ln))) {
        for (const nm of m[3].split(',').map(s => s.trim().split(/[\s=\[]/)[0]).filter(n => n && !V_KEYWORDS.has(n))) {
          out.push(sym(nm, `${m[1]}${m[2] ? ' ' + m[2] : ''}`, K.Variable, i + 1, Math.max(1, ln.indexOf(nm, ln.indexOf(m[1]) + m[1].length) + 1), i + 1, ln.length + 1));
        }
      }
      if ((m = /^\s*typedef\s+(?:enum|struct|union)[^;]*?\}\s*([A-Za-z_]\w*)\s*;/.exec(ln)) || (m = /^\s*}\s*([A-Za-z_]\w*)\s*;/.exec(ln))) {
        out.push(sym(m[1], 'typedef', K.Enum, i + 1, ln.lastIndexOf(m[1]) + 1, i + 1, ln.length + 1));
      }
    }
  }
  return nest(out);
}

// Parse module headers (ANSI and non-ANSI) for instantiation templates
export function parseVerilogModules(text) {
  const lines = text.split(/\r?\n/);
  const code = stripC(lines).join('\n');
  const mods = [];
  const re = /\bmodule\s+([A-Za-z_]\w*)\s*(#\s*\(([\s\S]*?)\)\s*)?(\(([\s\S]*?)\))?\s*;([\s\S]*?)\bendmodule\b/g;
  let m;
  while ((m = re.exec(code))) {
    const params = [];
    if (m[3]) for (const pm of m[3].matchAll(/(?:parameter\s+)?(?:[\w:]+\s+)?(?:\[[^\]]*\]\s*)?([A-Za-z_]\w*)\s*=\s*([^,]+)/g)) params.push({ name: pm[1], value: pm[2].trim() });
    const body = m[6] || '';
    for (const pm of body.matchAll(/\bparameter\s+(?:[\w:]+\s+)?(?:\[[^\]]*\]\s*)?([A-Za-z_]\w*)\s*=\s*([^;,]+)/g)) if (!params.some(p => p.name === pm[1])) params.push({ name: pm[1], value: pm[2].trim() });
    const ports = [];
    const header = m[5] || '';
    const addDecls = (src) => {
      let dir = null, width = '';
      for (const part of src.split(/[,;]/)) {
        const d = /^\s*(input|output|inout)\b\s*(?:wire|reg|logic|var|signed|unsigned|tri|\s)*(\[[^\]]*\])?\s*(.*)$/s.exec(part);
        let name;
        if (d) { dir = d[1]; width = d[2] || ''; name = d[3]; } else name = part;
        name = (name || '').trim().split(/[\s=\[]/)[0];
        if (dir && name && /^[A-Za-z_]\w*$/.test(name) && !V_KEYWORDS.has(name) && !ports.some(p => p.name === name)) ports.push({ dir, width, name });
      }
    };
    if (/\b(input|output|inout)\b/.test(header)) addDecls(header);
    else {
      const order = header.split(',').map(s => s.trim()).filter(Boolean);
      const decl = {};
      for (const dm of body.matchAll(/\b(input|output|inout)\b\s*(?:wire|reg|logic|signed|\s)*(\[[^\]]*\])?\s*([^;]+);/g)) {
        for (const nm of dm[3].split(',').map(s => s.trim())) decl[nm] = { dir: dm[1], width: dm[2] || '' };
      }
      for (const nm of order) if (decl[nm]) ports.push({ name: nm, ...decl[nm] }); else if (/^[A-Za-z_]\w*$/.test(nm)) ports.push({ name: nm, dir: '?', width: '' });
    }
    mods.push({ name: m[1], params, ports });
  }
  return mods;
}
export function instantiationTemplate(mod, indent = '    ') {
  const pw = Math.max(0, ...mod.ports.map(p => p.name.length), ...mod.params.map(p => p.name.length));
  const lines = [];
  if (mod.params.length) {
    lines.push(`${mod.name} #(`);
    mod.params.forEach((p, i) => lines.push(`${indent}.${p.name.padEnd(pw)} (${p.value})${i < mod.params.length - 1 ? ',' : ''}`));
    lines.push(`) u_${mod.name} (`);
  } else lines.push(`${mod.name} u_${mod.name} (`);
  mod.ports.forEach((p, i) => lines.push(`${indent}.${p.name.padEnd(pw)} (${p.name.padEnd(pw)})${i < mod.ports.length - 1 ? ',' : ''}  // ${p.dir}${p.width ? ' ' + p.width : ''}`));
  lines.push(');');
  return lines.join('\n');
}

// ---------------------------------------------------------------- VHDL
function vhdlSymbols(text) {
  const lines = text.split(/\r?\n/);
  const code = stripC(lines, /--.*$/, null).map(l => l.toLowerCase());
  const out = [];
  const findEnd = (from, re) => { for (let i = from; i < code.length; i++) if (re.test(code[i])) return i; return code.length - 1; };
  for (let i = 0; i < code.length; i++) {
    const ln = code[i]; let m;
    if ((m = /^\s*entity\s+(\w+)\s+is/.exec(ln))) { const e = findEnd(i + 1, new RegExp(`^\\s*end(\\s+entity)?(\\s+${m[1]})?\\s*;`)); out.push(sym(lines[i].substr(ln.indexOf(m[1]), m[1].length), 'entity', K.Module, i + 1, ln.indexOf(m[1]) + 1, e + 1, 1)); }
    else if ((m = /^\s*architecture\s+(\w+)\s+of\s+(\w+)/.exec(ln))) { const e = findEnd(i + 1, new RegExp(`^\\s*end(\\s+architecture)?(\\s+${m[1]})?\\s*;`)); out.push(sym(lines[i].substr(ln.indexOf(m[1]), m[1].length), 'of ' + m[2], K.Class, i + 1, ln.indexOf(m[1]) + 1, e + 1, 1)); }
    else if ((m = /^\s*(?:(\w+)\s*:\s*)?process\b/.exec(ln))) { const e = findEnd(i + 1, /^\s*end\s+process/); out.push(sym(m[1] ? lines[i].substr(ln.indexOf(m[1]), m[1].length) : 'process', 'process', K.Event, i + 1, ln.indexOf('process') + 1, e + 1, 1)); }
    else if ((m = /^\s*(function|procedure)\s+(\w+)/.exec(ln))) { const e = findEnd(i + 1, new RegExp(`^\\s*end(\\s+${m[1]})?(\\s+${m[2]})?\\s*;`)); out.push(sym(lines[i].substr(ln.indexOf(m[2]), m[2].length), m[1], K.Function, i + 1, ln.indexOf(m[2]) + 1, e + 1, 1)); }
    else if ((m = /^\s*component\s+(\w+)/.exec(ln))) { const e = findEnd(i + 1, /^\s*end\s+component/); out.push(sym(lines[i].substr(ln.indexOf(m[1]), m[1].length), 'component', K.Interface, i + 1, ln.indexOf(m[1]) + 1, e + 1, 1)); }
    else if ((m = /^\s*package\s+(?:body\s+)?(\w+)\s+is/.exec(ln))) { const e = findEnd(i + 1, /^\s*end(\s+package)?/); out.push(sym(lines[i].substr(ln.indexOf(m[1]), m[1].length), 'package', K.Package, i + 1, ln.indexOf(m[1]) + 1, e + 1, 1)); }
    else if ((m = /^\s*(\w+)\s*:\s*(?:entity\s+[\w.]+|(\w+))\s*(generic|port)\s+map/.exec(ln))) out.push(sym(lines[i].substr(ln.indexOf(m[1]), m[1].length), 'instance', K.Object, i + 1, ln.indexOf(m[1]) + 1, i + 1, 1));
    else if ((m = /^\s*(signal|constant|variable)\s+([\w\s,]+?)\s*:\s*([^;:=]+)/.exec(ln))) {
      for (const nm of m[2].split(',').map(s => s.trim()).filter(Boolean)) out.push(sym(lines[i].substr(ln.indexOf(nm), nm.length), m[3].trim(), m[1] === 'constant' ? K.Constant : K.Variable, i + 1, ln.indexOf(nm) + 1, i + 1, 1));
    } else if ((m = /^\s*(\w+)\s*:\s*(in|out|inout|buffer)\s+([^;]+)/.exec(ln))) out.push(sym(lines[i].substr(ln.indexOf(m[1]), m[1].length), `${m[2]} ${m[3].trim()}`, K.Field, i + 1, ln.indexOf(m[1]) + 1, i + 1, 1));
  }
  return nest(out);
}

// ---------------------------------------------------------------- Python
function pythonSymbols(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  const indentOf = (s) => s.match(/^\s*/)[0].replace(/\t/g, '    ').length;
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*)(async\s+def|def|class)\s+([A-Za-z_]\w*)/.exec(lines[i]);
    if (!m) continue;
    const ind = indentOf(m[1]);
    let end = i;
    for (let j = i + 1; j < lines.length; j++) { if (!lines[j].trim() || /^\s*#/.test(lines[j])) continue; if (indentOf(lines[j]) <= ind) break; end = j; }
    out.push(sym(m[3], m[2].includes('def') ? (lines[i].match(/\(.*?\)/) || [''])[0] : 'class', m[2] === 'class' ? K.Class : (ind ? K.Method : K.Function), i + 1, lines[i].indexOf(m[3]) + 1, end + 1, lines[end].length + 1));
  }
  return nest(out);
}

// ---------------------------------------------------------------- C / C++
function cSymbols(text) {
  const lines = text.split(/\r?\n/);
  const code = stripC(lines);
  const out = [];
  const braceEnd = (from) => { let d = 0, seen = false; for (let i = from; i < code.length; i++) { for (const ch of code[i]) { if (ch === '{') { d++; seen = true; } else if (ch === '}') { d--; if (seen && d === 0) return i; } } } return from; };
  for (let i = 0; i < code.length; i++) {
    const ln = code[i]; let m;
    if ((m = /^\s*#\s*define\s+([A-Za-z_]\w*)/.exec(ln))) { out.push(sym(m[1], 'macro', K.Constant, i + 1, ln.indexOf(m[1]) + 1, i + 1, 1)); continue; }
    if ((m = /^\s*(?:typedef\s+)?(struct|class|enum|union|namespace)\s+([A-Za-z_]\w*)[^;]*$/.exec(ln)) && /\{/.test(ln + (code[i + 1] || ''))) {
      const e = braceEnd(i);
      out.push(sym(m[2], m[1], { struct: K.Struct, class: K.Class, enum: K.Enum, union: K.Struct, namespace: K.Namespace }[m[1]], i + 1, ln.indexOf(m[2]) + 1, e + 1, 1));
      continue;
    }
    if ((m = /^\s*(?:[\w:*&<>,\s]+?\s+[*&]*)?([A-Za-z_][\w:~]*)\s*\([^;{}]*\)\s*(?:const\s*)?(?:noexcept\s*)?(?:override\s*)?\{?\s*$/.exec(ln)) &&
      !/^\s*(if|for|while|switch|return|else|do|sizeof|case)\b/.test(ln) && /\{/.test(ln + (code[i + 1] || '') + (code[i + 2] || ''))) {
      const e = braceEnd(i);
      if (e > i || /\{/.test(ln)) out.push(sym(m[1], (ln.match(/\(.*\)/) || [''])[0], K.Function, i + 1, ln.indexOf(m[1]) + 1, e + 1, 1));
    }
  }
  return nest(out);
}

// ---------------------------------------------------------------- misc languages
function headingSymbols(text, re, levelOf, setext) {
  const lines = text.split(/\r?\n/);
  const heads = [];
  let inFence = false;
  lines.forEach((ln, i) => {
    if (/^\s{0,3}(```|~~~)/.test(ln)) inFence = !inFence;
    if (inFence) return;
    const m = re.exec(ln);
    if (m) heads.push({ level: levelOf(m), name: m[m.length - 1].replace(/\s+#+\s*$/, '').trim(), line: i });
    else if (setext && i + 1 < lines.length && ln.trim() && !/^\s*([-*+>|]|\d+[.)])\s/.test(ln) && (lines[i - 1] === undefined || !lines[i - 1].trim() || heads.length && heads[heads.length - 1].line === i - 2)) {
      if (/^=+\s*$/.test(lines[i + 1])) heads.push({ level: 1, name: ln.trim(), line: i });
      else if (/^-{2,}\s*$/.test(lines[i + 1])) heads.push({ level: 2, name: ln.trim(), line: i });
    }
  });
  const out = heads.map((hd, k) => {
    let end = lines.length - 1;
    for (let j = k + 1; j < heads.length; j++) if (heads[j].level <= hd.level) { end = heads[j].line - 1; break; }
    return sym(hd.name, '', K.String, hd.line + 1, 1, end + 1, (lines[end] || '').length + 1, lines[hd.line].length);
  });
  return nest(out);
}
const tclSymbols = (t) => nest(t.split(/\r?\n/).flatMap((ln, i) => { const m = /^\s*proc\s+([\w:]+)/.exec(ln); return m ? [sym(m[1], 'proc', K.Function, i + 1, ln.indexOf(m[1]) + 1, i + 1, 1)] : []; }));
function matlabSymbols(text) {
  const lines = text.split(/\r?\n/);
  return nest(lines.flatMap((ln, i) => { const m = /^\s*function\s+(?:\[?[\w,\s]*\]?\s*=\s*)?([A-Za-z_]\w*)/.exec(ln); return m ? [sym(m[1], 'function', K.Function, i + 1, ln.indexOf(m[1]) + 1, i + 1, 1)] : []; }));
}

// plain text (notes, novels, exported reports): chapter / numbered / short stand-alone title lines
function textSymbols(text) {
  if (text.length > 4e6) return [];
  const lines = text.split(/\r?\n/);
  const heads = [];
  const blank = (i) => i < 0 || i >= lines.length || !lines[i].trim();
  lines.forEach((ln, i) => {
    const t = ln.trim();
    if (!t || t.length > 60) return;
    const nb = numbering(t);
    const special = /^(摘\s*要|前\s*言|序\s*言?|引\s*言|绪\s*论|结\s*论|总\s*结|附\s*录|参考文献|致\s*谢|abstract|introduction|conclusions?|references|appendix|preface|summary|epilogue|prologue|尾声|楔子)$/i.test(t);
    const underline = i + 1 < lines.length && /^\s*(={3,}|-{3,}|\*{3,})\s*$/.test(lines[i + 1]) && t.length <= 50;
    const sentence = /[。！？；;，,!?]$|[^.]\.$/.test(t) && !nb;
    let level = 0;
    if (nb && (nb.kind === 'chapter' || nb.kind === 'cn' || nb.kind === 'cn-part' || nb.kind === 'part' || nb.kind === 'appendix')) level = Math.max(1, nb.depth);
    else if (nb && (blank(i - 1) || blank(i + 1)) && !sentence && t.length <= 40 && !/^\d+[.)]\s+\S.{25,}/.test(t)) level = Math.min(4, nb.depth + (nb.kind === 'cn-list' || nb.kind === 'roman' ? 0 : 0));
    else if (special && blank(i + 1)) level = 1;
    else if (underline) level = /^=/.test(lines[i + 1].trim()) ? 1 : 2;
    else if (/^[A-Z0-9][A-Z0-9 ,:&'’\-–—]{3,}$/.test(t) && /[A-Z]{3}/.test(t) && blank(i - 1) && blank(i + 1)) level = 1;
    if (level) heads.push({ level, name: t, line: i });
  });
  if (heads.length < 2) return [];
  // shift so the top level is 1
  const min = Math.min(...heads.map(h => h.level));
  const out = heads.map((hd, k) => {
    let end = lines.length - 1;
    for (let j = k + 1; j < heads.length; j++) if (heads[j].level <= hd.level) { end = heads[j].line - 1; break; }
    return sym(hd.name, '', K.String, hd.line + 1, 1, end + 1, (lines[end] || '').length + 1, lines[hd.line].length);
  });
  void min;
  return nest(out);
}

export function computeSymbols(langId, text) {
  switch (langId) {
    case 'verilog': case 'systemverilog': return verilogSymbols(text);
    case 'vhdl': return vhdlSymbols(text);
    case 'python': return pythonSymbols(text);
    case 'c': case 'cpp': return cSymbols(text);
    case 'tcl': return tclSymbols(text);
    case 'matlab': return matlabSymbols(text);
    case 'markdown': return headingSymbols(text, /^ {0,3}(#{1,6})\s+(.+)$/, (m) => m[1].length, true);
    case 'plaintext': return textSymbols(text);
    case 'latex': return headingSymbols(text, /^\s*\\(part|chapter|section|subsection|subsubsection|paragraph)\*?\{(.+?)\}/, (m) => ['part', 'chapter', 'section', 'subsection', 'subsubsection', 'paragraph'].indexOf(m[1]));
    default: return null;
  }
}

const cache = new WeakMap();
export function symbolsForModel(model) {
  const c = cache.get(model);
  const v = model.getVersionId();
  if (c && c.v === v && c.lang === model.getLanguageId()) return c.s;
  const s = computeSymbols(model.getLanguageId(), model.getValue()) || [];
  cache.set(model, { v, s, lang: model.getLanguageId() });
  return s;
}
export function symbolPath(model, pos) {
  const path = [];
  let list = symbolsForModel(model);
  while (list && list.length) {
    const hit = list.find(s => s.range.startLineNumber <= pos.lineNumber && s.range.endLineNumber >= pos.lineNumber);
    if (!hit) break;
    path.push(hit); list = hit.children;
  }
  return path;
}

// ---------------------------------------------------------------- snippets
const SNIP = {
  verilog: [
    ['module', '模块模板', 'module ${1:name} #(\n    parameter integer ${2:WIDTH} = ${3:8}\n) (\n    input  wire             clk,\n    input  wire             rst_n,\n    ${0}\n);\n\nendmodule'],
    ['always_pos', 'always @(posedge clk)', 'always @(posedge ${1:clk} or negedge ${2:rst_n}) begin\n    if (!${2:rst_n}) begin\n        ${3}\n    end else begin\n        ${0}\n    end\nend'],
    ['always_comb', 'always @(*)', 'always @(*) begin\n    ${0}\nend'],
    ['case', 'case 语句', 'case (${1:sel})\n    ${2:2\'d0}: ${3};\n    default: ${0};\nendcase'],
    ['fsm', '三段式状态机', 'localparam [1:0] S_IDLE = 2\'d0,\n                 S_RUN  = 2\'d1,\n                 S_DONE = 2\'d2;\nreg [1:0] state, next_state;\n\nalways @(posedge clk or negedge rst_n) begin\n    if (!rst_n) state <= S_IDLE;\n    else        state <= next_state;\nend\n\nalways @(*) begin\n    next_state = state;\n    case (state)\n        S_IDLE: if (${1:start}) next_state = S_RUN;\n        S_RUN:  if (${2:finish}) next_state = S_DONE;\n        S_DONE: next_state = S_IDLE;\n        default: next_state = S_IDLE;\n    endcase\nend\n${0}'],
    ['genfor', 'generate for', 'genvar ${1:i};\ngenerate\n    for (${1:i} = 0; ${1:i} < ${2:N}; ${1:i} = ${1:i} + 1) begin : ${3:g_loop}\n        ${0}\n    end\nendgenerate'],
    ['initial', 'initial 块', 'initial begin\n    ${0}\nend'],
    ['tb', 'Testbench 模板', '`timescale 1ns / 1ps\nmodule tb_${1:dut};\n    reg clk = 0;\n    reg rst_n = 0;\n    always #5 clk = ~clk;\n\n    initial begin\n        \\$dumpfile("tb_${1:dut}.vcd");\n        \\$dumpvars(0, tb_${1:dut});\n        #20 rst_n = 1;\n        ${0}\n        #1000 \\$finish;\n    end\nendmodule'],
    ['function', 'function', 'function ${1:[7:0]} ${2:name};\n    input ${3:[7:0]} ${4:a};\n    begin\n        ${2:name} = ${0};\n    end\nendfunction'],
    ['task', 'task', 'task ${1:name};\n    input ${2:a};\n    begin\n        ${0}\n    end\nendtask'],
    ['ifelse', 'if / else', 'if (${1:cond}) begin\n    ${2}\nend else begin\n    ${0}\nend'],
  ],
  systemverilog: [
    ['always_ff', 'always_ff', 'always_ff @(posedge ${1:clk} or negedge ${2:rst_n}) begin\n    if (!${2:rst_n}) begin\n        ${3}\n    end else begin\n        ${0}\n    end\nend'],
    ['always_comb', 'always_comb', 'always_comb begin\n    ${0}\nend'],
    ['enum', 'typedef enum', 'typedef enum logic [${1:1}:0] {\n    ${2:IDLE},\n    ${3:RUN}\n} ${4:state_t};'],
    ['struct', 'typedef struct packed', 'typedef struct packed {\n    logic [${1:7}:0] ${2:data};\n    logic          ${3:valid};\n} ${4:pkt_t};'],
    ['interface', 'interface', 'interface ${1:bus_if} (input logic clk);\n    logic valid;\n    logic ready;\n    modport master (output valid, input ready);\n    modport slave  (input valid, output ready);\nendinterface'],
    ['assert', 'assert property', 'assert property (@(posedge ${1:clk}) disable iff (!${2:rst_n}) ${3:a} |-> ##1 ${4:b})\n    else \\$error("${0:assertion failed}");'],
  ],
  vhdl: [
    ['entity', 'entity + architecture', 'library ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\nentity ${1:name} is\n    port (\n        clk   : in  std_logic;\n        rst   : in  std_logic;\n        ${0}\n    );\nend entity;\n\narchitecture rtl of ${1:name} is\nbegin\nend architecture;'],
    ['process', '时钟进程', 'process (${1:clk})\nbegin\n    if rising_edge(${1:clk}) then\n        if ${2:rst} = \'1\' then\n            ${3}\n        else\n            ${0}\n        end if;\n    end if;\nend process;'],
    ['case', 'case', 'case ${1:sel} is\n    when ${2:"00"} => ${3};\n    when others => ${0};\nend case;'],
    ['signal', 'signal', 'signal ${1:name} : ${2:std_logic_vector(7 downto 0)} := (others => \'0\');'],
    ['component', 'component', 'component ${1:name} is\n    port (\n        ${0}\n    );\nend component;'],
  ],
};
SNIP.systemverilog.push(...SNIP.verilog.filter(([k]) => !['always_comb'].includes(k)));

export function registerLanguageFeatures(monaco) {
  K = monaco.languages.SymbolKind;
  const langs = ['verilog', 'systemverilog', 'vhdl', 'python', 'c', 'cpp', 'tcl', 'matlab', 'markdown', 'latex', 'plaintext'];
  for (const lang of langs) {
    monaco.languages.registerDocumentSymbolProvider(lang, { displayName: '阅·大纲', provideDocumentSymbols: (model) => symbolsForModel(model) });
  }
  for (const lang of Object.keys(SNIP)) {
    monaco.languages.registerCompletionItemProvider(lang, {
      provideCompletionItems(model, position) {
        const w = model.getWordUntilPosition(position);
        const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: w.startColumn, endColumn: w.endColumn };
        const items = SNIP[lang].map(([label, detail, body]) => ({
          label, detail: '片段 · ' + detail, kind: monaco.languages.CompletionItemKind.Snippet, documentation: body.replace(/\$\{\d+:?([^}]*)\}/g, '$1').replace(/\$\d/g, ''),
          insertText: body, insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, range, sortText: '0' + label,
        }));
        const kw = lang === 'vhdl' ? [] : [...V_KEYWORDS];
        for (const k of kw) items.push({ label: k, kind: monaco.languages.CompletionItemKind.Keyword, insertText: k, range, sortText: '1' + k });
        // ports / signals of the current file
        for (const s of flatten(symbolsForModel(model))) {
          if ([K.Field, K.Variable, K.Constant].includes(s.kind)) items.push({ label: s.name, detail: s.detail, kind: s.kind === K.Constant ? monaco.languages.CompletionItemKind.Constant : monaco.languages.CompletionItemKind.Variable, insertText: s.name, range, sortText: '05' + s.name });
        }
        return { suggestions: items };
      },
    });
  }
}
export function flatten(list, out = []) { for (const s of list || []) { out.push(s); flatten(s.children, out); } return out; }
export function symbolKindIcon(kind) {
  const k = K || {};
  return {
    [k.Module]: ['M', '#4c9be8'], [k.Interface]: ['I', '#26a69a'], [k.Package]: ['P', '#b07fd6'], [k.Class]: ['C', '#e5a64b'], [k.Function]: ['ƒ', '#c678dd'],
    [k.Method]: ['ƒ', '#c678dd'], [k.Event]: ['⚡', '#e5c07b'], [k.Namespace]: ['G', '#56b6c2'], [k.Constant]: ['π', '#d19a66'], [k.Field]: ['⇄', '#61afef'],
    [k.Object]: ['▣', '#98c379'], [k.Variable]: ['v', '#9aa0a6'], [k.Enum]: ['E', '#e5a64b'], [k.Struct]: ['S', '#e5a64b'], [k.String]: ['#', '#4c9be8'],
  }[kind] || ['•', '#9aa0a6'];
}
