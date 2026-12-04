// LaTeX → PDF for 阅.
//  • built-in engine: Tectonic (shipped next to the app in resources/tectonic[.exe]); it fetches the packages a
//    document needs on first use and keeps them in its cache, so later builds work offline
//  • system engines: latexmk (or the engine run directly) from TeX Live / MiKTeX / MacTeX
// Output (.pdf, .synctex.gz, .log) goes next to the root .tex file, as in every TeX editor.
'use strict';
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const isWin = process.platform === 'win32';
const EXE = isWin ? '.exe' : '';

// ---------------------------------------------------------------- engines
function bundledTectonic() {
  const vendor = path.join(__dirname, '..', 'build', 'vendor');   // development: what build/pack.js downloaded
  let dev = [];
  try { dev = fs.readdirSync(vendor).filter(n => n.startsWith('tectonic-')).map(n => path.join(vendor, n, 'tectonic' + EXE)); } catch { /* none */ }
  const cands = [process.resourcesPath && path.join(process.resourcesPath, 'tectonic' + EXE), path.join(vendor, 'tectonic' + EXE), ...dev].filter(Boolean);
  return cands.find(p => fs.existsSync(p)) || null;
}

// TeX installs are often missing from PATH of GUI apps (macOS) or only in their own folders (MiKTeX per-user)
function texDirs() {
  const dirs = (process.env.PATH || '').split(path.delimiter);
  if (process.platform === 'darwin') dirs.push('/Library/TeX/texbin', '/usr/local/bin', '/opt/homebrew/bin');
  else if (isWin) {
    const la = process.env.LOCALAPPDATA || '', pf = process.env.ProgramFiles || 'C:\\Program Files';
    dirs.push(path.join(la, 'Programs', 'MiKTeX', 'miktex', 'bin', 'x64'), path.join(pf, 'MiKTeX', 'miktex', 'bin', 'x64'));
    try { for (const y of fs.readdirSync('C:\\texlive').filter(n => /^\d{4}$/.test(n)).sort().reverse()) dirs.push(`C:\\texlive\\${y}\\bin\\windows`, `C:\\texlive\\${y}\\bin\\win64`, `C:\\texlive\\${y}\\bin\\win32`); } catch { /* none */ }
  } else {
    dirs.push('/usr/bin', '/usr/local/bin');
    try { for (const y of fs.readdirSync('/usr/local/texlive').filter(n => /^\d{4}$/.test(n)).sort().reverse()) dirs.push(`/usr/local/texlive/${y}/bin/x86_64-linux`, `/usr/local/texlive/${y}/bin/aarch64-linux`); } catch { /* none */ }
  }
  return [...new Set(dirs.filter(Boolean))];
}
function which(name) {
  for (const d of texDirs()) {
    for (const ext of isWin ? ['.exe', '.bat', '.cmd', ''] : ['']) {
      const p = path.join(d, name + ext);
      try { if (fs.statSync(p).isFile()) return p; } catch { /* next */ }
    }
  }
  return null;
}

let engineCache = null;
function engines(refresh) {
  if (engineCache && !refresh) return engineCache;
  const sys = {};
  for (const n of ['latexmk', 'pdflatex', 'xelatex', 'lualatex', 'bibtex', 'biber', 'perl']) sys[n] = which(n);
  let tectonicVersion = null;
  const tec = bundledTectonic();
  if (tec) { try { tectonicVersion = (/Tectonic\s+[\d.]+/i.exec(execFileSync(tec, ['--version'], { timeout: 8000 }).toString()) || ['Tectonic'])[0]; } catch { /* broken binary */ } }
  engineCache = { tectonic: tec, tectonicVersion, system: sys, hasSystem: !!(sys.pdflatex || sys.xelatex || sys.lualatex) };
  return engineCache;
}

// ---------------------------------------------------------------- root file / magic comments
const MAGIC_ROOT = /^\s*%\s*!\s*TEX\s+root\s*=\s*(.+?)\s*$/im;
const MAGIC_PROGRAM = /^\s*%\s*!\s*TEX\s+(?:TS-)?program\s*=\s*([a-z]+)\s*$/im;
const head = (t) => t.slice(0, 4000);

async function findRoot(file, text) {
  if (text == null) text = await fsp.readFile(file, 'utf8').catch(() => '');
  const m = MAGIC_ROOT.exec(head(text));
  if (m) { const r = path.resolve(path.dirname(file), m[1]); if (fs.existsSync(r)) return r; }
  if (/\\documentclass/.test(text) || /\\begin\{document\}/.test(text)) return file;
  // a chapter file: find the main file in this folder or the parent that \input / \include / \subfile's it
  const name = path.basename(file, '.tex');
  const rel = (dir) => path.relative(dir, file).replace(/\\/g, '/').replace(/\.tex$/, '');
  for (const dir of [path.dirname(file), path.dirname(path.dirname(file))]) {
    let names = [];
    try { names = (await fsp.readdir(dir)).filter(n => n.toLowerCase().endsWith('.tex')); } catch { continue; }
    for (const n of names) {
      const p = path.join(dir, n);
      if (p === file) continue;
      const t = await fsp.readFile(p, 'utf8').catch(() => '');
      if (!/\\documentclass/.test(t)) continue;
      const r = rel(dir).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\\\(input|include|subfile|import\\{[^}]*\\})\\{\\s*(\\./)?(${r}|${name})(\\.tex)?\\s*\\}`).test(t)) return p;
    }
  }
  return file;
}

// ---------------------------------------------------------------- log parsing
// errors / warnings with file and line; file names come from -file-line-error messages or the "(file" stack in the log
function parseLog(log, rootDir, rootFile) {
  const out = [];
  const add = (severity, file, line, message) => {
    if (!message) return;
    let f = file ? path.resolve(rootDir, file.replace(/^"|"$/g, '')) : rootFile;
    if (!/\.(tex|sty|cls|bib|ltx|dtx)$/i.test(f) && !fs.existsSync(f)) f = rootFile;
    const key = severity + f + line + message;
    if (out.some(d => d.key === key)) return;
    out.push({ key, severity, file: f, line: line || 1, message: message.trim() });
  };
  // join lines wrapped at 79 characters by TeX
  const lines = log.replace(/\r/g, '').split('\n');
  const stack = [];
  const fileRe = /\((?:"([^"]+)"|((?:[A-Za-z]:)?[^\s()"]*\.(?:tex|sty|cls|cfg|def|clo|fd|bbl|aux|ldf|ltx|toc|lof|lot|out|nav|dtx)))/g;
  const curFile = () => { for (let i = stack.length - 1; i >= 0; i--) if (stack[i] && /\.tex$/i.test(stack[i])) return stack[i]; return null; };
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    // track which file TeX is in
    let pos = 0, m;
    const tokens = [];
    fileRe.lastIndex = 0;
    while ((m = fileRe.exec(ln))) tokens.push({ at: m.index, file: m[1] || m[2] });
    for (let k = 0; k < ln.length; k++) {
      const tok = tokens.find(t => t.at === k);
      if (tok) { stack.push(tok.file); k += tok.file.length; continue; }
      if (ln[k] === '(') stack.push(null);
      else if (ln[k] === ')' && stack.length) stack.pop();
    }
    void pos;
    // -file-line-error:  ./main.tex:12: Undefined control sequence.
    if ((m = /^(?:error:\s*)?((?:[A-Za-z]:)?[^:\s][^:]*?\.(?:tex|sty|cls|ltx)):(\d+):\s*(.*)$/.exec(ln))) {
      let msg = m[3];
      if (/^(LaTeX|Package)/.test(msg) === false && lines[i + 1] && /^l\.\d+/.test(lines[i + 1])) msg += ' ' + lines[i + 1].replace(/^l\.\d+\s*/, '');
      add('error', m[1], Number(m[2]), msg); continue;
    }
    // classic:  ! Undefined control sequence.  …  l.12 \foo
    if (ln.startsWith('! ')) {
      let msg = ln.slice(2), line = 0;
      for (let j = i + 1; j < Math.min(lines.length, i + 12); j++) { const lm = /^l\.(\d+)\s?(.*)/.exec(lines[j]); if (lm) { line = Number(lm[1]); if (lm[2]) msg += '：' + lm[2].trim(); break; } }
      add('error', curFile(), line, msg); continue;
    }
    // tectonic console:  warning: main.tex:12: Overfull \hbox …
    if ((m = /^warning:\s*((?:[A-Za-z]:)?[^:\s][^:]*?\.(?:tex|sty|cls)):(\d+):\s*(.*)$/.exec(ln))) { add(/Overfull|Underfull/.test(m[3]) ? 'info' : 'warning', m[1], Number(m[2]), m[3]); continue; }
    // LaTeX / package warnings, possibly continued on following lines
    if ((m = /^(?:LaTeX|Package\s+(\S+)|Class\s+(\S+)|LaTeX Font)\s+Warning:\s*(.*)$/.exec(ln))) {
      let msg = m[3];
      const pkg = m[1] || m[2];
      for (let j = i + 1; j < lines.length && lines[j].trim() && (/^\(\S+\)\s/.test(lines[j]) || (!pkg && /^\S/.test(lines[j]) && !/^(\(|\[|<|!|LaTeX|Package|Overfull|Underfull)/.test(lines[j]) && !/[.:]$/.test(msg))); j++) msg += ' ' + lines[j].replace(/^\(\S+\)\s+/, '').trim();
      const lm = /on input line (\d+)/.exec(msg);
      if (/There were undefined references|Label\(s\) may have changed|Rerun to get/.test(msg)) continue;
      add('warning', curFile(), lm ? Number(lm[1]) : 0, (pkg ? `[${pkg}] ` : '') + msg.replace(/\s*on input line \d+\.?/, ''));
      continue;
    }
    if ((m = /^(Over|Under)full \\([hv])box \((.*?)\).*?(?:lines? (\d+)(?:--(\d+))?)?\s*$/.exec(ln))) {
      if (m[1] === 'Under') continue;   // underfull boxes are noise for most users
      add('info', curFile(), m[4] ? Number(m[4]) : 0, `${m[1] === 'Over' ? '超出边界' : '不足'} \\${m[2]}box（${m[3]}）`);
      continue;
    }
    if ((m = /^Warning--(.*)$/.exec(ln))) add('warning', rootFile, 0, '[BibTeX] ' + m[1]);
  }
  return out.map(({ key, ...d }) => d);
}

// ---------------------------------------------------------------- compile
let current = null;   // running build { proc, root }
function stop() { if (current && current.proc) { try { current.proc.kill(); } catch { /* gone */ } } current = null; }

function run(cmd, args, cwd, onOut, env, timeoutMs, stdin) {
  return new Promise((resolve) => {
    // long log lines (TeX wraps them at 79 characters otherwise, which breaks file names and messages)
    const proc = spawn(cmd, args, { cwd, windowsHide: true, env: { ...process.env, max_print_line: '10000', error_line: '254', half_error_line: '238', ...env } });
    if (current) current.proc = proc;
    if (stdin != null) { proc.stdin.end(stdin); } else proc.stdin.end();
    let out = '';
    const take = (d) => { const s = d.toString(); out += s; if (out.length > 4e6) out = out.slice(-2e6); onOut && onOut(s); };
    proc.stdout.on('data', take); proc.stderr.on('data', take);
    proc.on('error', (e) => resolve({ code: -1, out: out + '\n' + e.message }));
    const timer = timeoutMs ? setTimeout(() => { out += `\n[timeout after ${timeoutMs / 1000}s]\n`; try { proc.kill(); } catch { /* gone */ } }, timeoutMs) : null;
    proc.on('close', (code) => { if (timer) clearTimeout(timer); resolve({ code, out }); });
  });
}

// programs a document asks for with "% !TEX program = xelatex"
const PROGRAMS = { pdflatex: 'pdf', xelatex: 'xe', lualatex: 'lua', latex: 'pdf', xetex: 'xe', luatex: 'lua' };

async function compile({ file, text, engine = 'auto', onOutput, timeoutMs }) {
  stop();
  const eng = engines();
  const root = await findRoot(file, text);
  const rootText = root === file && text != null ? text : await fsp.readFile(root, 'utf8').catch(() => '');
  const dir = path.dirname(root), base = path.basename(root, path.extname(root));
  const pdf = path.join(dir, base + '.pdf');
  const magic = (MAGIC_PROGRAM.exec(head(rootText)) || [])[1];
  // choose
  let use = engine;
  if (use === 'auto') use = eng.tectonic ? 'tectonic' : magic && PROGRAMS[magic.toLowerCase()] ? magic.toLowerCase() : /\\usepackage(\[[^\]]*\])?\{(ctex|xeCJK|fontspec)\}|\\documentclass(\[[^\]]*\])?\{ctex/.test(rootText) ? 'xelatex' : 'pdflatex';
  if (use !== 'tectonic' && !eng.hasSystem) {
    if (!eng.tectonic) throw new Error('没有可用的 LaTeX 引擎：内置的 Tectonic 缺失，电脑上也没有找到 TeX Live / MiKTeX');
    use = 'tectonic';
  }
  if (use === 'tectonic' && !eng.tectonic) throw new Error('内置的 Tectonic 不可用，请在设置里改用电脑上的 TeX');
  const t0 = Date.now();
  current = { root };
  const me = current;
  let res, cmdline;
  if (use === 'tectonic') {
    // macOS: ctex picks the system Songti / Heiti .ttc fonts there, which Tectonic's PDF writer handles extremely slowly.
    // Unless the document chooses a font set itself, use the bundled Fandol fonts (same as on Linux): the document is fed
    // through a one-line wrapper on stdin and the outputs are renamed back to the document's name.
    const ctex = /\\documentclass(\[[^\]]*\])?\{ctex(art|rep|book|beamer)\}|\\usepackage(\[[^\]]*\])?\{ctex\}/.test(rootText);
    const wrap = process.platform === 'darwin' && ctex && !/fontset\s*=/.test(rootText);
    if (wrap) {
      const opt = 'fontset=fandol';
      const pre = `\\PassOptionsToPackage{${opt}}{ctex}` + ['ctexart', 'ctexrep', 'ctexbook', 'ctexbeamer'].map(c => `\\PassOptionsToClass{${opt}}{${c}}`).join('') + `\\input{${path.basename(root)}}\n`;
      const args = ['--synctex', '--keep-logs', '--chatter', 'minimal', '-'];
      cmdline = 'tectonic ' + args.join(' ') + '   (stdin: fontset=fandol + \\input{' + path.basename(root) + '})';
      res = await run(eng.tectonic, args, dir, onOutput, undefined, timeoutMs, pre);
      for (const ext of ['pdf', 'synctex.gz', 'log']) {
        const from = path.join(dir, 'texput.' + ext);
        if (fs.existsSync(from)) { try { fs.renameSync(from, path.join(dir, `${base}.${ext}`)); } catch { /* in use */ } }
      }
    } else {
      const args = ['--synctex', '--keep-logs', '--chatter', 'minimal', path.basename(root)];
      cmdline = 'tectonic ' + args.join(' ');
      // Tectonic keeps its package cache in the user cache folder; nothing else is written outside the document folder
      res = await run(eng.tectonic, args, dir, onOutput, undefined, timeoutMs);
    }
  } else {
    const kind = PROGRAMS[use] || 'pdf';
    const program = { pdf: 'pdflatex', xe: 'xelatex', lua: 'lualatex' }[kind];
    const common = ['-synctex=1', '-interaction=nonstopmode', '-file-line-error', '-halt-on-error'];
    if (eng.system.latexmk && (eng.system.perl || !isWin)) {
      const args = ['-' + (kind === 'pdf' ? 'pdf' : kind === 'xe' ? 'xelatex' : 'lualatex'), ...common.filter(a => a !== '-halt-on-error'), '-f', path.basename(root)];
      cmdline = 'latexmk ' + args.join(' ');
      res = await run(eng.system.latexmk, args, dir, onOutput);
    } else {
      // no latexmk: engine, BibTeX when the document has a bibliography, then twice more for references
      const exe = eng.system[program];
      if (!exe) throw new Error(`电脑上没有找到 ${program}`);
      const args = [...common, path.basename(root)];
      cmdline = `${program} ${args.join(' ')}`;
      res = await run(exe, args, dir, onOutput);
      const aux = path.join(dir, base + '.aux');
      const auxText = await fsp.readFile(aux, 'utf8').catch(() => '');
      if (res.code === 0 && /\\bibdata/.test(auxText) && eng.system.bibtex) { const b = await run(eng.system.bibtex, [base], dir, onOutput); res.out += b.out; }
      for (let k = 0; k < 2 && res.code === 0 && /Rerun to get|undefined references|\\bibdata|\\citation/.test(res.out + auxText); k++) { const r2 = await run(exe, args, dir, onOutput); res = { code: r2.code, out: res.out + r2.out }; }
    }
  }
  if (current !== me) return { cancelled: true };
  current = null;
  const logText = await fsp.readFile(path.join(dir, base + '.log'), 'utf8').catch(() => '');
  const blg = await fsp.readFile(path.join(dir, base + '.blg'), 'utf8').catch(() => '');
  const diagnostics = parseLog((use === 'tectonic' ? res.out + '\n' : '') + logText + '\n' + blg, dir, root);
  // failures without a position (network, missing files, engine errors) — say what happened in plain words
  if (res.code !== 0 && !diagnostics.some(d => d.severity === 'error')) {
    const lines = res.out.split('\n').filter(l => /^error:|^!|Fatal|not found|could not|cannot/i.test(l)).map(l => l.replace(/^error:\s*/, '').trim()).filter(Boolean);
    let msg = lines[0] || `编译程序退出（代码 ${res.code}）`;
    if (/tunnel|error sending request|failed to connect|dns error|timed out|network|resolve host/i.test(res.out)) msg = '无法下载需要的宏包：网络连接失败。内置引擎第一次编译某类文档时需要联网，之后可离线使用（' + msg + '）';
    else if (/not found in bundle|couldn't find file|File `.*' not found/i.test(res.out)) msg = '缺少文件或宏包：' + msg;
    diagnostics.unshift({ severity: 'error', file: root, line: 1, message: msg });
  }
  const pdfOk = fs.existsSync(pdf) && fs.statSync(pdf).mtimeMs >= t0 - 2000;
  // Tectonic prints its own error summary; keep the console output when there is no log
  return {
    ok: res.code === 0 && fs.existsSync(pdf), code: res.code, engine: use, cmdline, root, pdf: pdfOk || fs.existsSync(pdf) ? pdf : null, fresh: pdfOk,
    ms: Date.now() - t0, diagnostics, output: res.out.slice(-200000), log: logText.slice(-400000),
  };
}

// remove build files of a root document (never the .tex / .bib / images / .pdf)
async function clean(file) {
  const root = await findRoot(file);
  const dir = path.dirname(root), base = path.basename(root, path.extname(root));
  const exts = ['aux', 'log', 'out', 'toc', 'lof', 'lot', 'bbl', 'blg', 'bcf', 'run.xml', 'fls', 'fdb_latexmk', 'synctex.gz', 'synctex', 'nav', 'snm', 'vrb', 'xdv', 'idx', 'ind', 'ilg', 'glo', 'gls', 'glg', 'acn', 'acr', 'alg', 'thm', 'loa', 'synctex(busy)'];
  let n = 0;
  for (const e of exts) { try { await fsp.unlink(path.join(dir, `${base}.${e}`)); n++; } catch { /* absent */ } }
  return n;
}

module.exports = { engines, findRoot, compile, stop, clean, parseLog, bundledTectonic };
void os;
