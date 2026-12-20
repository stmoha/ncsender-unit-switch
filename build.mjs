// Makes dist/ from src/unit-switch.js: a CommonJS copy for Node, and a script
// for pasting into a plugin's config.html, which sets window.NcUnitSwitch.
// After ncsender-feeds' build.mjs (Tony Muka, GPL-3.0).
// node build.mjs           write them
// node build.mjs --check   fail if either is out of date (npm test runs this)
import fs from 'node:fs';

const src = fs.readFileSync(new URL('./src/unit-switch.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const names = [...src.matchAll(/^export (?:function|var) (\w+)/gm)].map((m) => m[1]);
const body = src.replace(/^export /gm, '');
const head = '// Generated from src/unit-switch.js by build.mjs: edit that, then npm run build.\n';
const list = names.map((n) => `${n}: ${n}`).join(', ');
const out = {
  'dist/unit-switch.cjs': `${head}'use strict';\n${body}\nmodule.exports = { ${list} };\n`,
  'dist/unit-switch.global.js': `${head}var NcUnitSwitch = (function () {\n${body}\nreturn { ${list} };\n})();\nif (typeof window !== 'undefined') window.NcUnitSwitch = NcUnitSwitch;\n`,
};

// Line endings aside (a Windows checkout may turn LF into CRLF).
const same = (f) => fs.existsSync(f) && fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') === out[f];
if (process.argv.includes('--check')) {
  const stale = Object.keys(out).filter((f) => !same(f));
  if (stale.length) { console.error(`out of date: ${stale.join(', ')} (npm run build)`); process.exit(1); }
} else {
  for (const [f, text] of Object.entries(out)) fs.writeFileSync(f, text);
  console.log(`built ${Object.keys(out).join(', ')}: ${names.join(', ')}`);
}
