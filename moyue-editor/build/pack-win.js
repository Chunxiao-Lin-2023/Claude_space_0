// Build a portable Windows x64 app folder with @electron/packager (no Wine needed: resedit sets icon/metadata)
let packager;
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

// Every file name in the shipped zip must be pure ASCII: zip tools / Windows Explorer disagree on how
// non-ASCII names are encoded (UTF-8 vs the system code page, e.g. GBK), which shows up as mojibake.
function assertAsciiNames(dir) {
  const bad = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (/[^\x20-\x7e]/.test(e.name)) bad.push(path.relative(dir, full));
      if (e.isDirectory()) walk(full);
    }
  };
  walk(dir);
  if (bad.length) throw new Error('打包中止：以下文件名含非 ASCII 字符，解压后可能显示为乱码，请改用英文文件名：\n  ' + bad.join('\n  '));
}

function makeZip(folder) {
  const parent = path.dirname(folder), name = path.basename(folder), zip = folder + '.zip';
  fs.rmSync(zip, { force: true });
  if (process.platform === 'win32') execFileSync('tar.exe', ['-a', '-c', '-f', zip, name], { cwd: parent, stdio: 'inherit' });
  else execFileSync('zip', ['-q', '-r', '-6', '-UN=UTF8', zip, name], { cwd: parent, stdio: 'inherit' });
  return zip;
}

// node_modules allowlist: main-process deps (with their dependency closure) + browser bundles loaded by the renderer.
// Everything else (e.g. the ~200 MB of mermaid's source dependencies; mermaid ships a self-contained UMD) stays out.
const MAIN_DEPS = ['iconv-lite', 'safer-buffer', 'jschardet', 'subset-font', 'fontverter', 'wawoff2', 'woff2sfnt-sfnt2woff', 'pako', 'harfbuzzjs', 'p-limit', 'yocto-queue',
  // PDF engine worker (lib/pdfworker.mjs): MuPDF, qpdf, signing
  'mupdf', '@neslinesli93/qpdf-wasm', '@pdf-lib/standard-fonts', '@pdf-lib/upng', 'tslib', '@signpdf/signpdf', '@signpdf/utils', '@signpdf/signer-p12', '@signpdf/placeholder-pdf-lib', 'node-forge'];
const RENDERER_DEPS = ['@highlightjs/cdn-assets', '@pdf-lib/fontkit', 'katex', 'mammoth', 'marked', 'mermaid', 'pdf-lib', 'pdfjs-dist',
  'tesseract.js', 'tesseract.js-core', '@tesseract.js-data/eng', '@tesseract.js-data/chi_sim', '@tesseract.js-data/chi_tra', '@tesseract.js-data/jpn',
  '@tesseract.js-data/kor', '@tesseract.js-data/deu', '@tesseract.js-data/fra', 'xlsx', 'lxgw-wenkai-webfont', 'monaco-editor', 'docx'];
const ALLOWED = new Set([...MAIN_DEPS, ...RENDERER_DEPS]);
const DROP = [
  /^\/test($|\/)/, /^\/dist($|\/)/, /^\/build\/(pack-win\.js|README\.txt|icon\.ico)$/,
  /\.map$/, /\.d\.ts$/, /\.d\.mts$/, /\/(CHANGELOG|HISTORY)(\.md)?$/i,
  /^\/node_modules\/monaco-editor\/(esm|dev)($|\/)/,
  /^\/node_modules\/pdfjs-dist\/(legacy|types|image_decoders)($|\/)/,
  /^\/node_modules\/pdfjs-dist\/build\/pdf\.(sandbox|renderer)/,
  /^\/node_modules\/xlsx\/(dist|bin|types)($|\/)/,
  /^\/node_modules\/@highlightjs\/cdn-assets\/(languages|highlight\.js|highlight\.min\.js)($|\/)/,
  /^\/node_modules\/@highlightjs\/cdn-assets\/styles\/(?!github(-dark)?\.min\.css$)/,
  /^\/node_modules\/marked\/(bin|man|lib\/marked\.umd)/,
  /^\/node_modules\/mammoth\/(test|lib|bin)($|\/)/,
  /^\/node_modules\/pdf-lib\/(es|src|ts)($|\/)/,
  /^\/node_modules\/mupdf\/dist\/.*\.(br|d\.ts)$/,
  /^\/node_modules\/docx\/(?!package\.json|dist($|\/index\.iife\.js$))/,
  /^\/node_modules\/node-forge\/(dist|flash|nodejs)($|\/)/,
  /^\/node_modules\/@signpdf\/[^/]+\/(src|__tests__)($|\/)/,
  /^\/node_modules\/jschardet\/(dist|src\/.*\.ts$)/,
  /^\/node_modules\/mermaid\/dist\/(?!mermaid\.min\.js$)/, /^\/node_modules\/mermaid\/(?!dist|package\.json)/,
  /^\/node_modules\/katex\/(src|contrib|cli\.js)/, /^\/node_modules\/katex\/dist\/(contrib|katex\.js|katex\.min\.js)/, /^\/node_modules\/katex\/dist\/fonts\/.*\.(ttf|woff)$/,
  /^\/node_modules\/tesseract\.js\/(?!dist|package\.json)/,
  /^\/node_modules\/tesseract\.js-core\/(?!package\.json|tesseract-core(-simd|-relaxedsimd)?-lstm\.wasm\.js$)/,
  /^\/node_modules\/@tesseract\.js-data\/[^/]+\/(?!4\.0\.0_best_int|package\.json)/,
  /^\/node_modules\/lxgw-wenkai-webfont\/(?!package\.json|lxgwwenkaimono-regular\.css|files($|\/lxgwwenkaimono-regular))/,
];
function shouldIgnore(p) {
  if (DROP.some(re => re.test(p))) return true;
  const m = /^\/node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(p);
  if (!m) return false;
  if (m[1].startsWith('@') && p === '/node_modules/' + m[1].split('/')[0]) return false; // scope folder itself
  const name = m[1];
  if (name === '@tesseract.js-data') return false;
  return !ALLOWED.has(name);
}

// NSIS installer (makensis runs natively on Linux / macOS / Windows) + SHA-256 file for the in-app updater
function makeInstaller(dir) {
  const { execFileSync } = require('child_process');
  const crypto = require('crypto');
  const version = require('../package.json').version;
  const outFile = path.join(path.dirname(dir), `MoyueEditor-Setup-${version}.exe`);
  execFileSync('makensis', ['-V2', '-INPUTCHARSET', 'UTF8', `-DVERSION=${version}`, `-DSRCDIR=${dir}`, `-DOUTFILE=${outFile}`, path.join(__dirname, 'installer.nsi')], { stdio: 'inherit', cwd: __dirname });
  const hash = crypto.createHash('sha256').update(fs.readFileSync(outFile)).digest('hex');
  fs.writeFileSync(outFile + '.sha256', `${hash}  ${path.basename(outFile)}\n`);
  return outFile;
}

(async () => {
  require('./patch-deps.js');
  ({ packager } = await import('@electron/packager'));
  const out = await packager({
    dir: path.join(__dirname, '..'),
    out: path.join(__dirname, '..', 'dist'),
    name: 'MoyueEditor',
    executableName: 'MoyueEditor',
    platform: 'win32',
    arch: 'x64',
    overwrite: true,
    prune: true,
    // the PDF engine runs in a worker_thread, which must load from real files: unpack it with its dependencies
    asar: { unpackDir: '{lib,node_modules/harfbuzzjs,node_modules/mupdf,node_modules/@neslinesli93,node_modules/pdf-lib,node_modules/@pdf-lib,node_modules/pako,node_modules/tslib,node_modules/@signpdf,node_modules/node-forge}' },
    icon: path.join(__dirname, 'icon.ico'),
    appCopyright: 'Chunxiao Lin',
    win32metadata: { CompanyName: 'Moyue', FileDescription: '墨阅编辑器', ProductName: '墨阅编辑器', InternalName: 'MoyueEditor' },
    ignore: shouldIgnore,
  });
  for (const dir of out) {
    fs.copyFileSync(path.join(__dirname, 'README.txt'), path.join(dir, 'README.txt'));
    assertAsciiNames(dir);
    console.log('packaged:', dir);
    console.log('zip:', makeZip(dir));
    if (!process.argv.includes('--no-installer')) console.log('installer:', makeInstaller(dir));
  }
})().catch((e) => { console.error(e); process.exit(1); });
