// kept for compatibility: same as  node build/pack.js --platform win32 --arch x64
if (!process.argv.includes('--platform')) process.argv.push('--platform', 'win32', '--arch', 'x64');
require('./pack.js');
