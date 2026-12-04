'use strict';
// Optional external tools: linters / formatters found on PATH (verilator, iverilog, verible, ghdl, gcc/clang, python…)
const { execFile, spawn } = require('child_process');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');

const found = new Map();
function which(cmd) {
  if (found.has(cmd)) return found.get(cmd);
  const p = new Promise((resolve) => {
    const finder = process.platform === 'win32' ? 'where' : 'which';
    execFile(finder, [cmd], { windowsHide: true, timeout: 4000 }, (err, out) => resolve(err ? null : String(out).split(/\r?\n/)[0].trim() || null));
  });
  found.set(cmd, p);
  return p;
}
async function firstAvailable(cmds) { for (const c of cmds) { const p = await which(c); if (p) return { cmd: c, path: p }; } return null; }

function run(cmd, args, { cwd, input, timeout = 20000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, windowsHide: true });
    let out = '', err = '';
    const t = setTimeout(() => { child.kill(); }, timeout);
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.on('error', (e) => { clearTimeout(t); resolve({ code: -1, out, err: err + e.message }); });
    child.on('close', (code) => { clearTimeout(t); resolve({ code, out, err }); });
    if (input != null) { child.stdin.end(input); }
  });
}

const LINTERS = {
  verilog: [['verilator'], ['verible-verilog-lint'], ['iverilog']],
  systemverilog: [['verilator'], ['verible-verilog-lint'], ['iverilog']],
  vhdl: [['ghdl']],
  python: [['python', 'python3', 'py']],
  c: [['gcc', 'clang']],
  cpp: [['g++', 'clang++']],
};

function parseGeneric(text, tmpBase, sev) {
  const out = [];
  const re = /^(?:%(Warning|Error)[-\w]*:\s*)?(.*?):(\d+):(?:(\d+):?)?(?:-\d+:)?\s*(?:(error|warning|note|fatal error)\s*:\s*)?(.*)$/gim;
  let m;
  while ((m = re.exec(text))) {
    const file = m[2];
    if (!file || !(file.endsWith(tmpBase) || path.basename(file) === tmpBase)) continue;
    const kind = (m[1] || m[5] || sev || 'error').toLowerCase();
    out.push({ line: Number(m[3]), col: Number(m[4] || 1), severity: /warn/.test(kind) ? 'warning' : /note/.test(kind) ? 'info' : 'error', message: m[6].trim() });
  }
  return out;
}

async function lint(filePath, language, text) {
  const cands = LINTERS[language];
  if (!cands) return { tool: null, markers: [] };
  const tool = await firstAvailable(cands.flat());
  if (!tool) return { tool: null, markers: [], missing: cands.flat() };
  const ext = path.extname(filePath || '') || { verilog: '.v', systemverilog: '.sv', vhdl: '.vhd', python: '.py', c: '.c', cpp: '.cpp' }[language];
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'moyue-lint-'));
  const base = (filePath ? path.basename(filePath, ext) : 'untitled') + ext;
  const tmp = path.join(dir, base);
  await fsp.writeFile(tmp, text, 'utf8');
  const srcDir = filePath && fs.existsSync(path.dirname(filePath)) ? path.dirname(filePath) : dir;
  let r, markers = [];
  try {
    switch (tool.cmd) {
      case 'verilator':
        r = await run(tool.path, ['--lint-only', '-Wall', '-Wno-DECLFILENAME', '-Wno-UNUSEDSIGNAL', '-Wno-EOFNEWLINE', `-I${srcDir}`, tmp], { cwd: srcDir });
        markers = parseGeneric(r.err + r.out, base); break;
      case 'verible-verilog-lint':
        r = await run(tool.path, [tmp]); markers = parseGeneric(r.out + r.err, base, 'warning'); break;
      case 'iverilog':
        r = await run(tool.path, ['-t', 'null', language === 'systemverilog' ? '-g2012' : '-g2005', `-I${srcDir}`, tmp], { cwd: srcDir });
        markers = parseGeneric(r.err + r.out, base); break;
      case 'ghdl':
        r = await run(tool.path, ['-s', '--std=08', tmp], { cwd: dir }); markers = parseGeneric(r.err + r.out, base); break;
      case 'python': case 'python3': case 'py': {
        const code = 'import ast,sys,json\ntry:\n ast.parse(open(sys.argv[1],encoding="utf-8").read())\nexcept SyntaxError as e:\n print(json.dumps({"line":e.lineno or 1,"col":e.offset or 1,"msg":e.msg}))';
        r = await run(tool.path, ['-c', code, tmp]);
        const line = r.out.trim().split(/\r?\n/).pop();
        if (line && line.startsWith('{')) { const j = JSON.parse(line); markers = [{ line: j.line, col: j.col, severity: 'error', message: 'SyntaxError: ' + j.msg }]; }
        break;
      }
      default: // gcc / clang family
        r = await run(tool.path, ['-fsyntax-only', '-Wall', `-I${srcDir}`, tmp], { cwd: srcDir });
        markers = parseGeneric(r.err + r.out, base);
    }
  } finally { fsp.rm(dir, { recursive: true, force: true }).catch(() => {}); }
  return { tool: tool.cmd, markers };
}

const FORMATTERS = {
  verilog: ['verible-verilog-format'], systemverilog: ['verible-verilog-format'],
  c: ['clang-format'], cpp: ['clang-format'], python: ['ruff', 'black'],
};
async function format(language, text, opts = {}) {
  const cands = FORMATTERS[language];
  if (!cands) return { tool: null };
  const tool = await firstAvailable(cands);
  if (!tool) return { tool: null, missing: cands };
  let r;
  if (tool.cmd === 'verible-verilog-format') r = await run(tool.path, [`--indentation_spaces=${opts.tabSize || 2}`, '-'], { input: text });
  else if (tool.cmd === 'clang-format') r = await run(tool.path, [`--style={BasedOnStyle: llvm, IndentWidth: ${opts.tabSize || 4}, ColumnLimit: 120}`], { input: text });
  else if (tool.cmd === 'ruff') r = await run(tool.path, ['format', '-'], { input: text });
  else r = await run(tool.path, ['-q', '-'], { input: text });
  if (r.code !== 0 || !r.out) return { tool: tool.cmd, error: (r.err || '格式化失败').slice(0, 500) };
  return { tool: tool.cmd, text: r.out };
}

async function available() {
  const all = ['verilator', 'verible-verilog-lint', 'verible-verilog-format', 'iverilog', 'ghdl', 'python', 'python3', 'gcc', 'clang', 'clang-format', 'ruff', 'black'];
  const res = {};
  for (const c of all) res[c] = !!(await which(c));
  return res;
}

module.exports = { lint, format, available };
