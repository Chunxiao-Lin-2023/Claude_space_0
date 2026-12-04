// Language registration and file-extension → language mapping
const EXTRA_EXT = {
  v: 'verilog', vh: 'verilog', vt: 'verilog', vo: 'verilog', sv: 'systemverilog', svh: 'systemverilog', svi: 'systemverilog',
  vhd: 'vhdl', vhdl: 'vhdl', vho: 'vhdl',
  tcl: 'tcl', xdc: 'tcl', sdc: 'tcl', ucf: 'tcl', do: 'tcl', tm: 'tcl',
  c: 'c', h: 'c', cc: 'cpp', cpp: 'cpp', cxx: 'cpp', hpp: 'cpp', hh: 'cpp', hxx: 'cpp', ino: 'cpp', cu: 'cpp', cuh: 'cpp',
  py: 'python', pyw: 'python', pyi: 'python', ipy: 'python',
  m: 'matlab', mat: 'matlab',
  tex: 'latex', sty: 'latex', cls: 'latex', bib: 'latex',
  mk: 'makefile', mak: 'makefile',
  log: 'log', rpt: 'log', out: 'log', jou: 'tcl',
  coe: 'coe', mem: 'mem', mif: 'mem', hex: 'ihex', ihex: 'ihex', ihx: 'ihex', qsf: 'qsf', qpf: 'qsf', pcf: 'tcl', lpf: 'lpf', ld: 'ld', lds: 'ld',
  csv: 'csv', tsv: 'tsv',
  md: 'markdown', markdown: 'markdown', mdx: 'markdown', mkd: 'markdown',
  txt: 'plaintext', text: 'plaintext', nfo: 'plaintext',
  ini: 'ini', cfg: 'ini', conf: 'ini', properties: 'ini', toml: 'ini', inf: 'ini', reg: 'ini',
  json: 'json', jsonc: 'json', json5: 'json', ipynb: 'json',
  yml: 'yaml', yaml: 'yaml',
  sh: 'shell', bash: 'shell', zsh: 'shell',
  bat: 'bat', cmd: 'bat', ps1: 'powershell', psm1: 'powershell',
  html: 'html', htm: 'html', xhtml: 'html', xml: 'xml', svg: 'xml', xsd: 'xml', xci: 'xml', xpr: 'xml', bd: 'json',
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
  rs: 'rust', go: 'go', java: 'java', kt: 'kotlin', cs: 'csharp', rb: 'ruby', php: 'php', lua: 'lua', r: 'r', sql: 'sql',
  swift: 'swift', scala: 'scala', pl: 'perl', dart: 'dart', css: 'css', scss: 'scss', less: 'less',
};
const FILENAMES = { makefile: 'makefile', gnumakefile: 'makefile', dockerfile: 'dockerfile', 'cmakelists.txt': 'plaintext' };

export const LANG_LABELS = {
  plaintext: '纯文本', markdown: 'Markdown', python: 'Python', c: 'C', cpp: 'C++', verilog: 'Verilog', systemverilog: 'SystemVerilog',
  vhdl: 'VHDL', tcl: 'Tcl', javascript: 'JavaScript', typescript: 'TypeScript', json: 'JSON', html: 'HTML', xml: 'XML',
  yaml: 'YAML', shell: 'Shell', bat: 'Batch', powershell: 'PowerShell', matlab: 'MATLAB', latex: 'LaTeX', makefile: 'Makefile',
  log: 'Log', ini: 'INI', sql: 'SQL', css: 'CSS', rust: 'Rust', go: 'Go', java: 'Java', csharp: 'C#',
  coe: 'COE', mem: 'MEM', ihex: 'Intel HEX', qsf: 'Quartus QSF', lpf: 'Lattice LPF', ld: 'Linker Script', csv: 'CSV', tsv: 'TSV',
};

// Guess a language from content (used for untitled tabs, e.g. after pasting code)
export function detectLanguage(text) {
  const t = text.slice(0, 20000);
  if (/^\s*[{[]/.test(t)) { try { JSON.parse(t); return 'json'; } catch { /* not json */ } }
  const tests = [
    ['systemverilog', /\b(always_ff|always_comb|logic\s|interface\s+\w+|endinterface|typedef\s+enum)\b/],
    ['verilog', /\bmodule\s+\w+[\s\S]*?\bendmodule\b|`timescale|\balways\s*@/],
    ['vhdl', /\b(entity\s+\w+\s+is|architecture\s+\w+\s+of|library\s+ieee)\b/i],
    ['latex', /\\(documentclass|begin\{document\}|section\{|usepackage)/],
    ['html', /^\s*<!doctype html|<html[\s>]/i],
    ['xml', /^\s*<\?xml\s/],
    ['python', /^(\s*(def|class)\s+\w+.*:\s*$|\s*(import\s+\w+|from\s+\S+\s+import\s))/m],
    ['cpp', /#include\s*<(iostream|vector|string|map)>|\bstd::|\bnamespace\s+\w+|\btemplate\s*</],
    ['c', /#include\s*[<"]|\bint\s+main\s*\(/],
    ['tcl', /^\s*(set_property|create_clock|set_false_path|get_ports|read_verilog|synth_design|proc\s+\w+)/m],
    ['shell', /^#!.*\b(ba|z)?sh\b/],
    ['matlab', /^\s*function\s+.*=\s*\w+\(|^\s*%\s|\bzeros\(|\bdisp\(/m],
    ['yaml', /^[\w-]+:\s+\S.*\n[\w-]+:\s/m],
    ['markdown', /^#{1,6}\s+\S|^\s*[-*]\s+\[[ x]\]|^```/m],
    ['javascript', /\b(const|let)\s+\w+\s*=|=>\s*{|function\s+\w+\s*\(|console\.log/],
  ];
  for (const [lang, re] of tests) if (re.test(t)) return lang;
  return null;
}

export function languageFor(monaco, filePath) {
  const base = (filePath || '').split(/[\\/]/).pop().toLowerCase();
  if (FILENAMES[base]) return FILENAMES[base];
  const ext = base.includes('.') ? base.split('.').pop() : '';
  if (EXTRA_EXT[ext]) return available(monaco, EXTRA_EXT[ext]);
  for (const l of monaco.languages.getLanguages()) {
    if ((l.extensions || []).some(e => e.toLowerCase() === '.' + ext)) return l.id;
    if ((l.filenames || []).some(f => f.toLowerCase() === base)) return l.id;
  }
  return 'plaintext';
}
function available(monaco, id) {
  return monaco.languages.getLanguages().some(l => l.id === id) ? id : 'plaintext';
}

export function registerLanguages(monaco) {
  const has = (id) => monaco.languages.getLanguages().some(l => l.id === id);
  const reg = (id, ext, aliases, monarch, conf) => {
    if (!has(id)) monaco.languages.register({ id, extensions: ext, aliases });
    monaco.languages.setMonarchTokensProvider(id, monarch);
    if (conf) monaco.languages.setLanguageConfiguration(id, conf);
  };

  // ---- FPGA memory / constraint / build files ----
  reg('coe', ['.coe'], ['COE'], {
    ignoreCase: true,
    tokenizer: { root: [
      [/;.*$/, 'comment'],
      [/\b(memory_initialization_radix|memory_initialization_vector|radix|coefdata)\b/, 'keyword'],
      [/[=,;]/, 'delimiter'],
      [/\b[0-9a-f]+\b/, 'number'],
    ] },
  }, { comments: { lineComment: ';' } });
  reg('mem', ['.mem'], ['MEM'], {
    tokenizer: { root: [
      [/\/\/.*$/, 'comment'], [/\/\*/, 'comment', '@block'], [/#.*$/, 'comment'],
      [/@[0-9a-fA-F_]+/, 'keyword'],
      [/\b[0-9a-fA-FxXzZ_]+\b/, 'number'],
    ], block: [[/\*\//, 'comment', '@pop'], [/./, 'comment']] },
  }, { comments: { lineComment: '//', blockComment: ['/*', '*/'] } });
  reg('ihex', ['.hex', '.ihex'], ['Intel HEX'], {
    tokenizer: { root: [
      [/^(:)([0-9A-Fa-f]{2})([0-9A-Fa-f]{4})([0-9A-Fa-f]{2})([0-9A-Fa-f]*?)([0-9A-Fa-f]{2})$/, ['delimiter', 'number', 'type', 'keyword', 'string', 'comment']],
      [/.*/, 'invalid'],
    ] },
  });
  reg('qsf', ['.qsf', '.qpf'], ['Quartus QSF'], {
    tokenizer: { root: [
      [/#.*$/, 'comment'],
      [/\bset_\w+|\bproject_\w+/, 'keyword'],
      [/-(name|to|from|section_id|entity|tag|comment)\b/, 'type'],
      [/\bPIN_\w+/, 'number'],
      [/"[^"]*"/, 'string'],
      [/\b\d+(\.\d+)?\b/, 'number'],
    ] },
  }, { comments: { lineComment: '#' } });
  reg('lpf', ['.lpf'], ['Lattice LPF'], {
    ignoreCase: true,
    tokenizer: { root: [
      [/#.*$|\/\/.*$/, 'comment'],
      [/\b(LOCATE|COMP|SITE|IOBUF|PORT|FREQUENCY|BLOCK|SYSCONFIG|IO_TYPE|PULLMODE|DRIVE|MHZ|BANK|VCCIO)\b/, 'keyword'],
      [/"[^"]*"/, 'string'], [/\b\d+(\.\d+)?\b/, 'number'],
    ] },
  }, { comments: { lineComment: '#' } });
  reg('ld', ['.ld', '.lds'], ['Linker Script'], {
    tokenizer: { root: [
      [/\/\*/, 'comment', '@block'], [/\/\/.*$/, 'comment'],
      [/\b(MEMORY|SECTIONS|ENTRY|OUTPUT_FORMAT|OUTPUT_ARCH|INCLUDE|PROVIDE|PROVIDE_HIDDEN|KEEP|ALIGN|ORIGIN|LENGTH|SIZEOF|ADDR|LOADADDR|AT|NOLOAD|ASSERT|SORT|FILL|ABSOLUTE|DEFINED|EXTERN|STARTUP|GROUP|INPUT)\b/, 'keyword'],
      [/\.[a-zA-Z_][\w.]*/, 'type'],
      [/0[xX][0-9a-fA-F]+[KMG]?|\b\d+[KMG]?\b/, 'number'],
      [/"[^"]*"/, 'string'], [/[{}();:=>,]/, 'delimiter'],
    ], block: [[/\*\//, 'comment', '@pop'], [/./, 'comment']] },
  }, { comments: { blockComment: ['/*', '*/'] }, brackets: [['{', '}'], ['(', ')']] });

  // ---- CSV / TSV: rainbow columns ----
  const rainbow = (sep) => {
    const states = {};
    for (let i = 0; i < 8; i++) {
      const nxt = `c${(i + 1) % 8}`;
      states[`c${i}`] = [
        [/"([^"]|"")*"/, `csv${i}`],
        [new RegExp(`[^"${sep === '\t' ? '\\t' : sep}]+`), `csv${i}`],
        [new RegExp(sep === '\t' ? '\\t' : sep), { token: 'delimiter', switchTo: `@${nxt}` }],
        [/$/, { token: '', switchTo: '@c0' }],
      ];
    }
    states.root = [[/(?=.)/, { token: '', switchTo: '@c0' }]];
    return { tokenizer: states, start: 'c0' };
  };
  reg('csv', ['.csv'], ['CSV'], rainbow(','));
  reg('tsv', ['.tsv', '.tab'], ['TSV'], rainbow('\t'));

  // ---- VHDL ----
  reg('vhdl', ['.vhd', '.vhdl'], ['VHDL', 'vhdl'], {
    ignoreCase: true,
    keywords: ('abs access after alias all and architecture array assert attribute begin block body buffer bus case component configuration constant ' +
      'context disconnect downto else elsif end entity exit file for force function generate generic group guarded if impure in inertial inout is label ' +
      'library linkage literal loop map mod nand new next nor not null of on open or others out package parameter port postponed procedure process ' +
      'property protected pure range record register reject release rem report return rol ror select sequence severity shared signal sla sll sra srl ' +
      'subtype then to transport type unaffected units until use variable vunit wait when while with xnor xor').split(' '),
    typeKeywords: ('bit bit_vector boolean character integer natural positive real string time std_logic std_logic_vector std_ulogic ' +
      'std_ulogic_vector signed unsigned line text severity_level').split(' '),
    tokenizer: {
      root: [
        [/--.*$/, 'comment'],
        [/\/\*/, 'comment', '@block'],
        [/[a-zA-Z_][\w]*/, { cases: { '@keywords': 'keyword', '@typeKeywords': 'type', '@default': 'identifier' } }],
        [/[xXoObB]?"[^"]*"/, 'string'],
        [/'.'/, 'string'],
        [/\d+#[\da-fA-F_]+#/, 'number'],
        [/\d[\d_]*(\.\d[\d_]*)?([eE][+-]?\d+)?/, 'number'],
        [/<=|=>|:=|\/=|>=|\*\*|[+\-*\/&<>=|]/, 'operator'],
        [/[;,.()]/, 'delimiter'],
      ],
      block: [[/\*\//, 'comment', '@pop'], [/./, 'comment']],
    },
  }, { comments: { lineComment: '--', blockComment: ['/*', '*/'] }, brackets: [['(', ')']],
    autoClosingPairs: [{ open: '(', close: ')' }, { open: '"', close: '"' }] });

  // ---- Log files (Vivado / Quartus / generic) ----
  reg('log', ['.log'], ['Log'], {
    tokenizer: {
      root: [
        [/\b(ERROR|FATAL|CRITICAL WARNING|CRITICAL|FAIL(ED)?|Error|error|错误)\b.*$/, 'invalid'],
        [/\b(WARNING|WARN|Warning|warning|警告)\b/, 'keyword'],
        [/\b(INFO|Info|NOTE|DEBUG|TRACE)\b/, 'type'],
        [/\b(PASS(ED)?|SUCCESS|OK|DONE|成功)\b/, 'string'],
        [/\[[\w\s\-]+ \d+-\d+\]/, 'annotation'],
        [/\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?/, 'number'],
        [/\b\d{1,2}:\d{2}:\d{2}\b/, 'number'],
        [/0x[0-9a-fA-F]+|\b\d+(\.\d+)?\b/, 'number'],
        [/"[^"]*"|'[^']*'/, 'string'],
        [/(?:[A-Za-z]:)?[\\/][\w\-. \\/]+\.\w+(:\d+)?/, 'variable'],
      ],
    },
  });

  // ---- MATLAB ----
  reg('matlab', ['.m'], ['MATLAB', 'matlab'], {
    keywords: ('break case catch classdef continue else elseif end for function global if otherwise parfor persistent return spmd switch try while ' +
      'properties methods events enumeration').split(' '),
    builtins: 'zeros ones eye rand randn size length numel disp fprintf sprintf plot figure hold on off abs sqrt exp log sum mean max min fft ifft find reshape'.split(' '),
    tokenizer: {
      root: [
        [/%\{/, 'comment', '@block'],
        [/%.*$/, 'comment'],
        [/[a-zA-Z_]\w*/, { cases: { '@keywords': 'keyword', '@builtins': 'type', '@default': 'identifier' } }],
        [/"[^"]*"/, 'string'],
        [/'[^'\n]*'/, 'string'],
        [/\d+(\.\d+)?([eE][+-]?\d+)?[ij]?/, 'number'],
        [/[=<>~!&|+\-*\/\\^.:]+/, 'operator'],
      ],
      block: [[/%\}/, 'comment', '@pop'], [/.*/, 'comment']],
    },
  }, { comments: { lineComment: '%', blockComment: ['%{', '%}'] }, brackets: [['(', ')'], ['[', ']'], ['{', '}']] });

  // ---- LaTeX ----
  reg('latex', ['.tex'], ['LaTeX', 'latex'], {
    tokenizer: {
      root: [
        [/%.*$/, 'comment'],
        [/\\(begin|end)\b/, 'keyword', '@env'],
        [/\\[a-zA-Z@]+\*?/, 'keyword'],
        [/\\./, 'keyword'],
        [/\$\$/, 'string', '@mathd'],
        [/\$/, 'string', '@math'],
        [/[{}[\]]/, 'delimiter'],
      ],
      env: [[/\{[^}]*\}/, 'type', '@pop'], [/./, '', '@pop']],
      math: [[/\$/, 'string', '@pop'], [/\\[a-zA-Z]+/, 'string.escape'], [/[^$\\]+/, 'string']],
      mathd: [[/\$\$/, 'string', '@pop'], [/\\[a-zA-Z]+/, 'string.escape'], [/[^$\\]+/, 'string'], [/./, 'string']],
    },
  }, { comments: { lineComment: '%' }, brackets: [['{', '}'], ['[', ']']], autoClosingPairs: [{ open: '{', close: '}' }, { open: '[', close: ']' }, { open: '$', close: '$' }] });

  // ---- Makefile ----
  reg('makefile', [], ['Makefile', 'make'], {
    tokenizer: {
      root: [
        [/#.*$/, 'comment'],
        [/^[\w.%\-\/ ]+(?=\s*::?(?!=))/, 'type'],
        [/^\s*(ifeq|ifneq|ifdef|ifndef|else|endif|include|-include|define|endef|export|override|vpath)\b/, 'keyword'],
        [/\$\([^)]*\)|\$\{[^}]*\}|\$[@<^?*%]/, 'variable'],
        [/^[\w.]+(?=\s*[:+?]?=)/, 'variable'],
        [/"[^"]*"|'[^']*'/, 'string'],
      ],
    },
  }, { comments: { lineComment: '#' } });
}
