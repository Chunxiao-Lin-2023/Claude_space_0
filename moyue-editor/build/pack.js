// Build 阅 for Windows (portable folder + NSIS installer), macOS (.app → .dmg + update .zip) and Ubuntu / Debian (.deb + .tar.gz)
//   node build/pack.js --platform win32|darwin|linux [--arch x64|arm64] [--no-installer]
// Windows and Linux can be built on any OS; macOS signing (ad-hoc) and the .dmg need a Mac (GitHub's macos runner).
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
  /^\/test($|\/)/, /^\/dist($|\/)/, /^\/build\/(pack(-win)?\.js|reader\.js|README\.txt|icon\.(ico|icns)|installer\.nsi|linux($|\/)|mac($|\/)|vendor($|\/))/,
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
  // Electron always has WebAssembly SIMD: the plain (non-SIMD) core is never loaded
  /^\/node_modules\/tesseract\.js-core\/(?!package\.json|tesseract-core-(simd|relaxedsimd)-lstm\.wasm\.js$)/,
  // the renderer loads the minified pdf.js builds; Monaco only needs its Chinese UI strings
  /^\/node_modules\/pdfjs-dist\/build\/pdf(\.worker)?\.mjs$/,
  /^\/node_modules\/monaco-editor\/min\/vs\/nls\/lang\/(?!zh-cn\.js$)/,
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


const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const PLATFORM = arg('platform', 'win32'), ARCH = arg('arch', 'x64');
const pkg = require('../package.json');
const VERSION = pkg.version;
const DIST = path.join(__dirname, '..', 'dist');
const sha256File = (f) => { const h = require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex'); fs.writeFileSync(f + '.sha256', `${h}  ${path.basename(f)}\n`); return f; };
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });

// file types offered in macOS "Open With" (UTIs) — extensions not covered by a system UTI are listed separately
const MAC_UTIS = ['com.adobe.pdf', 'org.idpf.epub-container', 'public.plain-text', 'public.source-code', 'public.script', 'public.shell-script', 'public.python-script', 'public.c-source', 'public.c-header',
  'public.c-plus-plus-source', 'public.c-plus-plus-header', 'net.daringfireball.markdown', 'public.json', 'public.xml', 'public.yaml', 'public.html', 'public.comma-separated-values-text',
  'public.tab-separated-values-text', 'public.log', 'org.openxmlformats.wordprocessingml.document', 'org.openxmlformats.spreadsheetml.sheet', 'public.png', 'public.jpeg', 'public.svg-image'];
const EXTRA_EXTS = ['epub', 'mobi', 'azw', 'azw3', 'fb2', 'cbz', 'v', 'vh', 'sv', 'svh', 'vhd', 'vhdl', 'tcl', 'xdc', 'sdc', 'coe', 'mem', 'qsf', 'm', 'tex', 'md', 'markdown', 'log', 'ini', 'cfg', 'conf', 'txt', 'csv', 'tsv'];
const LINUX_MIME = ['application/pdf', 'text/plain', 'text/markdown', 'text/x-markdown', 'text/x-csrc', 'text/x-chdr', 'text/x-c++src', 'text/x-c++hdr', 'text/x-python', 'text/x-python3',
  'text/x-verilog', 'text/x-systemverilog', 'text/x-vhdl', 'text/x-tcl', 'text/x-tex', 'text/x-log', 'text/csv', 'text/tab-separated-values', 'application/json', 'application/xml', 'text/xml',
  'application/x-yaml', 'text/x-matlab', 'application/x-shellscript', 'text/html', 'image/png', 'image/jpeg', 'image/svg+xml',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'inode/directory',
  'application/epub+zip', 'application/x-mobipocket-ebook', 'application/vnd.amazon.mobi8-ebook', 'application/x-fictionbook+xml', 'application/vnd.comicbook+zip'];

// ---------------------------------------------------------------- built-in LaTeX engine (Tectonic, MIT licence)
const TECTONIC_VERSION = '0.15.0';
function tectonicTarget() {
  if (PLATFORM === 'win32') return 'x86_64-pc-windows-msvc';
  if (PLATFORM === 'darwin') return ARCH === 'arm64' ? 'aarch64-apple-darwin' : 'x86_64-apple-darwin';
  return ARCH === 'arm64' ? 'aarch64-unknown-linux-musl' : 'x86_64-unknown-linux-musl';
}
function fetchTectonic() {
  const target = tectonicTarget(), exe = PLATFORM === 'win32' ? 'tectonic.exe' : 'tectonic';
  const dir = path.join(__dirname, 'vendor', `tectonic-${TECTONIC_VERSION}-${target}`);
  const bin = path.join(dir, exe);
  if (fs.existsSync(bin)) return bin;
  fs.mkdirSync(dir, { recursive: true });
  const archive = `tectonic-${TECTONIC_VERSION}-${target}.${PLATFORM === 'win32' ? 'zip' : 'tar.gz'}`;
  const url = `https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%40${TECTONIC_VERSION}/${archive}`;
  const file = path.join(dir, archive);
  console.log('downloading', url);
  sh('curl', ['-fsSL', '--retry', '3', '-o', file, url]);
  if (archive.endsWith('.zip')) sh('unzip', ['-o', '-q', file, '-d', dir]); else sh('tar', ['-xzf', file, '-C', dir]);
  fs.rmSync(file, { force: true });
  if (!fs.existsSync(bin)) throw new Error('Tectonic binary missing after extracting ' + archive);
  fs.chmodSync(bin, 0o755);
  return bin;
}

function packOptions() {
  const base = {
    extraResource: [fetchTectonic()],
    dir: path.join(__dirname, '..'), out: DIST, platform: PLATFORM, arch: ARCH, overwrite: true, prune: true,
    // the PDF engine runs in a worker_thread, which must load from real files: unpack it with its dependencies
    asar: { unpackDir: '{lib,node_modules/harfbuzzjs,node_modules/mupdf,node_modules/@neslinesli93,node_modules/pdf-lib,node_modules/@pdf-lib,node_modules/pako,node_modules/tslib,node_modules/@signpdf,node_modules/node-forge}' },
    appCopyright: 'Chunxiao Lin', appVersion: VERSION, ignore: shouldIgnore,
  };
  if (PLATFORM === 'win32') return { ...base, name: 'MoyueEditor', executableName: 'MoyueEditor', icon: path.join(__dirname, 'icon.ico'),
    win32metadata: { CompanyName: 'Moyue', FileDescription: '阅', ProductName: '阅', InternalName: 'MoyueEditor' } };
  if (PLATFORM === 'darwin') return { ...base, name: 'Yue', executableName: 'Yue', icon: path.join(__dirname, 'icon.icns'),
    appBundleId: 'io.github.chunxiaolin.yue', appCategoryType: 'public.app-category.productivity', darwinDarkModeSupport: true,
    extendInfo: {
      CFBundleDisplayName: '阅', LSHasLocalizedDisplayName: true, NSHumanReadableCopyright: 'Chunxiao Lin',
      CFBundleDocumentTypes: [
        { CFBundleTypeName: '文档', CFBundleTypeRole: 'Editor', LSHandlerRank: 'Alternate', LSItemContentTypes: MAC_UTIS },
        { CFBundleTypeName: '源代码 / 文本', CFBundleTypeRole: 'Editor', LSHandlerRank: 'Alternate', CFBundleTypeExtensions: EXTRA_EXTS },
        { CFBundleTypeName: '文件夹', CFBundleTypeRole: 'Viewer', LSHandlerRank: 'Alternate', LSItemContentTypes: ['public.folder'] },
      ],
    } };
  return { ...base, name: 'MoyueEditor', executableName: 'moyue-editor', icon: path.join(__dirname, 'icon.png') };
}

// ---------------------------------------------------------------- macOS: ad-hoc signature, .dmg (drag to Applications) and update .zip
function finishMac(dir) {
  const app = path.join(dir, 'Yue.app');
  // the packager sets the bundle name from the (ASCII) app name: show 阅 in the Dock, menu bar and Finder
  const plist = path.join(app, 'Contents', 'Info.plist');
  let xml = fs.readFileSync(plist, 'utf8');
  // (CFBundleName stays "Yue": Electron finds its "Yue Helper" apps by that name; Finder / Dock use the display name)
  for (const k of ['CFBundleDisplayName']) xml = xml.replace(new RegExp(`(<key>${k}</key>\\s*<string>)[^<]*(</string>)`), '$1阅$2');
  fs.writeFileSync(plist, xml);
  // Finder shows "阅" for the bundle in every language
  for (const lp of ['zh_CN', 'zh-Hans', 'en', 'Base']) {
    const d = path.join(app, 'Contents', 'Resources', lp + '.lproj');
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'InfoPlist.strings'), '"CFBundleDisplayName" = "阅";\n"CFBundleName" = "阅";\n', 'utf8');
  }
  const out = [];
  sh('chmod', ['-R', 'u+rwX,go+rX,go-w', app]);
  if (process.platform !== 'darwin') { console.log('(not on macOS: skipping signature, .dmg and update .zip)'); return out; }
  // loose executables in Resources are not covered by --deep: sign the LaTeX engine first
  const tec = path.join(app, 'Contents', 'Resources', 'tectonic');
  if (fs.existsSync(tec)) sh('codesign', ['--force', '--sign', '-', tec]);
  sh('codesign', ['--force', '--deep', '--sign', '-', app]);
  sh('codesign', ['--verify', '--deep', '--strict', app]);
  const zip = path.join(DIST, `MoyueEditor-${VERSION}-mac-${ARCH}.zip`);
  fs.rmSync(zip, { force: true });
  sh('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', app, zip]);
  out.push(sha256File(zip));
  const stage = path.join(DIST, `dmg-${ARCH}`);
  fs.rmSync(stage, { recursive: true, force: true }); fs.mkdirSync(stage);
  sh('ditto', [app, path.join(stage, 'Yue.app')]);
  fs.symlinkSync('/Applications', path.join(stage, 'Applications'));
  const dmg = path.join(DIST, `MoyueEditor-${VERSION}-mac-${ARCH}.dmg`);
  fs.rmSync(dmg, { force: true });
  sh('hdiutil', ['create', '-volname', '阅', '-srcfolder', stage, '-ov', '-format', 'UDZO', '-fs', 'HFS+', dmg]);
  fs.rmSync(stage, { recursive: true, force: true });
  out.push(sha256File(dmg));
  return out;
}

// ---------------------------------------------------------------- Linux: .deb (installs to /opt/MoyueEditor) and .tar.gz
function finishLinux(dir) {
  const debArch = ARCH === 'arm64' ? 'arm64' : 'amd64';
  const root = path.join(DIST, `deb-${debArch}`);
  fs.rmSync(root, { recursive: true, force: true });
  const opt = path.join(root, 'opt', 'MoyueEditor');
  fs.mkdirSync(path.dirname(opt), { recursive: true });
  sh('cp', ['-a', dir, opt]);
  // the packager works in a private (0700) temp folder: make the program readable / runnable by every user
  sh('chmod', ['-R', 'u+rwX,go+rX,go-w', opt]);
  fs.mkdirSync(path.join(root, 'usr', 'bin'), { recursive: true });
  fs.symlinkSync('/opt/MoyueEditor/moyue-editor', path.join(root, 'usr', 'bin', 'moyue-editor'));
  for (const [sz, src] of [[256, 'icon.png'], [512, 'icon-512.png']]) {
    const d = path.join(root, 'usr', 'share', 'icons', 'hicolor', `${sz}x${sz}`, 'apps');
    fs.mkdirSync(d, { recursive: true });
    fs.copyFileSync(path.join(__dirname, src), path.join(d, 'moyue-editor.png'));
  }
  const apps = path.join(root, 'usr', 'share', 'applications');
  fs.mkdirSync(apps, { recursive: true });
  fs.writeFileSync(path.join(apps, 'moyue-editor.desktop'), [
    '[Desktop Entry]', 'Type=Application', 'Name=阅', 'Name[zh_CN]=阅', 'GenericName=Document Reader & Editor', 'GenericName[zh_CN]=文档阅读与编辑',
    'Comment=PDF reading & editing, code and Markdown editor', 'Comment[zh_CN]=PDF 阅读编辑、代码与 Markdown 编辑',
    'Exec=/opt/MoyueEditor/moyue-editor %U', 'Icon=moyue-editor', 'Terminal=false', 'StartupWMClass=MoyueEditor',
    'Categories=Office;Viewer;TextEditor;Development;', 'Keywords=pdf;markdown;editor;verilog;阅;', `MimeType=${LINUX_MIME.join(';')};`, '',
  ].join('\n'));
  // installed size in KiB
  const du = Number(execFileSync('du', ['-sk', opt]).toString().split(/\s/)[0]);
  const deb = path.join(root, 'DEBIAN');
  fs.mkdirSync(deb);
  fs.writeFileSync(path.join(deb, 'control'), [
    'Package: moyue-editor', `Version: ${VERSION}`, `Architecture: ${debArch}`, 'Maintainer: Chunxiao Lin <noreply@users.noreply.github.com>',
    `Installed-Size: ${du}`, 'Section: editors', 'Priority: optional', 'Homepage: https://github.com/Chunxiao-Lin-2023/Claude_space_0',
    'Depends: libgtk-3-0t64 | libgtk-3-0, libnss3, libasound2t64 | libasound2, libgbm1, libxss1, libxtst6, libnotify4, xdg-utils, libsecret-1-0',
    'Recommends: fonts-noto-cjk', 'Description: 阅 — PDF reader/editor, code and Markdown editor',
    ' PDF reading, annotation, editing and file tools (PDF.js, pdf-lib, MuPDF, qpdf, Tesseract OCR),',
    ' plus a Monaco-based editor for code (Verilog, VHDL, Python, C…) and Markdown with live preview.', '',
  ].join('\n'));
  // Chromium's sandbox helper must be setuid root (Ubuntu 24.04 blocks unprivileged user namespaces)
  fs.writeFileSync(path.join(deb, 'postinst'), [
    '#!/bin/sh', 'set -e', 'chown root:root /opt/MoyueEditor/chrome-sandbox 2>/dev/null || true', 'chmod 4755 /opt/MoyueEditor/chrome-sandbox 2>/dev/null || true',
    'command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true',
    'command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true', 'exit 0', '',
  ].join('\n'), { mode: 0o755 });
  fs.writeFileSync(path.join(deb, 'postrm'), [
    '#!/bin/sh', 'set -e', 'command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true', 'exit 0', '',
  ].join('\n'), { mode: 0o755 });
  const debFile = path.join(DIST, `moyue-editor_${VERSION}_${debArch}.deb`);
  sh('dpkg-deb', ['--root-owner-group', '-Zxz', '--build', root, debFile]);
  fs.rmSync(root, { recursive: true, force: true });
  sh('chmod', ['-R', 'u+rwX,go+rX,go-w', dir]);
  const tgz = path.join(DIST, `MoyueEditor-${VERSION}-linux-${ARCH}.tar.gz`);
  sh('tar', ['-czf', tgz, '-C', path.dirname(dir), path.basename(dir)]);
  return [sha256File(debFile), sha256File(tgz)];
}

// Chromium ships UI strings for ~55 languages (~50 MB unpacked); 阅 only needs Chinese and English
const KEEP_LOCALES = new Set(['en-US', 'en-GB', 'zh-CN', 'zh-TW']);
function pruneLocales(dir) {
  let removed = 0;
  const loc = path.join(dir, 'locales');
  if (fs.existsSync(loc)) for (const f of fs.readdirSync(loc)) {
    if (f.endsWith('.pak') && !KEEP_LOCALES.has(f.slice(0, -4))) { fs.rmSync(path.join(loc, f)); removed++; }
  }
  // macOS: Electron Framework.framework/Resources/<lang>.lproj/locale.pak
  const fw = path.join(dir, 'Yue.app', 'Contents', 'Frameworks', 'Electron Framework.framework', 'Versions', 'A', 'Resources');
  if (fs.existsSync(fw)) for (const f of fs.readdirSync(fw)) {
    const m = /^(.+)\.lproj$/.exec(f);
    if (m && !KEEP_LOCALES.has(m[1].replace('_', '-')) && !['en', 'zh_CN', 'zh_TW', 'Base'].includes(m[1])) {
      fs.rmSync(path.join(fw, f), { recursive: true, force: true }); removed++;
    }
  }
  console.log('pruned locales:', removed);
}

(async () => {
  require('./patch-deps.js');
  require('./reader.js').build();
  ({ packager } = await import('@electron/packager'));
  const out = await packager(packOptions());
  for (const dir of out) {
    fs.copyFileSync(path.join(__dirname, 'README.txt'), path.join(dir, 'README.txt'));
    pruneLocales(dir);
    assertAsciiNames(dir);
    console.log('packaged:', dir);
    if (PLATFORM === 'win32') {
      console.log('zip:', makeZip(dir));
      if (!process.argv.includes('--no-installer')) console.log('installer:', makeInstaller(dir));
    } else if (PLATFORM === 'darwin') console.log('mac:', finishMac(dir));
    else console.log('linux:', finishLinux(dir));
  }
})().catch((e) => { console.error(e); process.exit(1); });
