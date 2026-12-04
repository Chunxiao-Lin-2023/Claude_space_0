// Small fixes to third-party packages, applied after `npm install` (and checked again by pack-win.js).
//  mupdf.js: structured-text characters outside the BMP (e.g. math italic 𝐾 U+1D43E) were passed through
//  String.fromCharCode, which truncates them to 16 bits (𝐾 became 퐾). fromCodePoint keeps them intact.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'node_modules', 'mupdf', 'dist', 'mupdf.js');
if (fs.existsSync(f)) {
  const s = fs.readFileSync(f, 'utf8');
  const t = s.replace('String.fromCharCode(libmupdf._wasm_stext_char_get_c(ch))', 'String.fromCodePoint(libmupdf._wasm_stext_char_get_c(ch))');
  if (t !== s) { fs.writeFileSync(f, t); console.log('patched mupdf.js (astral characters)'); }
}
