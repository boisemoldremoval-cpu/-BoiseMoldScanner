// Bundles assets/ into assets.json so a phone makes one download. Run after changing anything in assets/: node tools/pack.mjs
import fs from 'fs'; import path from 'path';
const o = {}; for (const f of fs.readdirSync('assets', { recursive: true }).map(String).sort()) { const p = path.join('assets', f); if (fs.statSync(p).isFile()) o[p] = fs.readFileSync(p).toString('base64'); }
fs.writeFileSync('assets.json', '{\n' + Object.entries(o).map(([k, v]) => `"${k}":"${v}"`).join(',\n') + '\n}\n');
const n = fs.statSync('assets.json').size; fs.writeFileSync('assets.js', fs.readFileSync('assets.js', 'utf8').replace(/SIZE = \d+/, 'SIZE = ' + n)); console.log(Object.keys(o).length, 'files', (n / 1e6).toFixed(1) + ' MB');
