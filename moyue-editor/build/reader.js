// Builds the embedded 墨阅 reader into app/reader/ (served to the editor as app://reader/).
// The reader's source lives next to this project in the Claude_space_0 repo (reader/src); its
// parsing libraries come from reader/desktop/package.json, the same versions the Tauri app ships.
//   node build/reader.js            (pack.js runs it automatically)
// Set MOYUE_READER_DIR to point at another checkout of reader/.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'app', 'reader');

function findReader() {
  const cands = [process.env.MOYUE_READER_DIR, path.join(ROOT, '..', 'reader'), path.join(ROOT, '..', 'claude_space_0', 'reader')].filter(Boolean);
  for (const d of cands) if (fs.existsSync(path.join(d, 'src', 'build.py'))) return path.resolve(d);
  return null;
}

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32', ...opts });
  return r.status === 0;
}

function build() {
  const dir = findReader();
  if (!dir) {
    if (fs.existsSync(path.join(OUT, 'index.html'))) { console.log('reader: source not found, keeping the existing app/reader'); return; }
    throw new Error('reader: cannot find reader/src (set MOYUE_READER_DIR)');
  }
  const desk = path.join(dir, 'desktop'), nm = path.join(desk, 'node_modules');
  if (!fs.existsSync(path.join(nm, 'pdfjs-dist')) || !fs.existsSync(path.join(nm, 'katex'))) {
    console.log('reader: installing parsing libraries in', desk);
    if (!run('npm', ['ci', '--omit=dev', '--no-audit', '--no-fund'], { cwd: desk })) throw new Error('reader: npm ci failed');
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  const lib = path.join(OUT, 'lib');
  fs.mkdirSync(path.join(lib, 'hl'), { recursive: true });
  let ok = false;
  for (const py of ['python3', 'python', 'py']) if (run(py, [path.join(dir, 'src', 'build.py'), 'yue', path.join(OUT, 'index.html')])) { ok = true; break; }
  if (!ok) throw new Error('reader: python build failed');
  const copy = (from, to = '') => fs.cpSync(path.join(nm, from), path.join(lib, to || from.split('/').pop()), { recursive: true });
  copy('pdfjs-dist/build/pdf.min.js'); copy('pdfjs-dist/build/pdf.worker.min.js');
  copy('pdfjs-dist/cmaps', 'cmaps'); copy('pdfjs-dist/standard_fonts', 'standard_fonts');
  copy('jszip/dist/jszip.min.js'); copy('mammoth/mammoth.browser.min.js'); copy('docx-preview/dist/docx-preview.min.js');
  copy('xlsx/dist/xlsx.full.min.js'); copy('marked/marked.min.js'); copy('dompurify/dist/purify.min.js');
  copy('@highlightjs/cdn-assets/highlight.min.js'); copy('katex/dist/katex.min.js');
  for (const l of ['verilog', 'vhdl', 'tcl', 'matlab', 'latex', 'dockerfile', 'scala', 'dart', 'powershell', 'cmake', 'protobuf', 'haskell', 'elixir', 'julia', 'fortran', 'nginx', 'groovy', 'x86asm', 'armasm', 'llvm'])
    copy(`@highlightjs/cdn-assets/languages/${l}.min.js`, `hl/${l}.min.js`);
  let bytes = 0;
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else bytes += fs.statSync(p).size; } };
  walk(OUT);
  console.log(`reader: built app/reader from ${dir} (${(bytes / 1048576).toFixed(1)} MB)`);
}

module.exports = { build };
if (require.main === module) build();
