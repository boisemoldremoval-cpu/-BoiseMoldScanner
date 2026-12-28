// time until the game is usable, on a throttled "4G phone" connection, served over real HTTP
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs';
const dir = '/tmp/rb-srv/';
const srv = http.createServer((q, r) => { const f = dir + q.url.slice(1); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': 'text/html'}); r.end(fs.readFileSync(f)); }).listen(8765);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-proxy-server'] });
const profiles = {'slow 4G (4 Mbps)': 4e6, '3G (1.6 Mbps)': 1.6e6};
for (const [label, bps] of Object.entries(profiles)) for (const f of ['old.html', 'new.html']) {
  const c = await b.newContext({ viewport: {width: 390, height: 844} }); const p = await c.newPage();
  const cdp = await c.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', {offline: false, latency: 150, downloadThroughput: bps / 8, uploadThroughput: 750000 / 8});
  await p.addInitScript(() => { try { localStorage.setItem('rb-intro', '1'); } catch (e) {} });
  const t0 = Date.now(); await p.goto('http://127.0.0.1:8765/' + f, {waitUntil: 'commit'});
  await p.waitForSelector('[data-playnow]', {state: 'visible', timeout: 180000}); const ready = Date.now() - t0;
  const mus = f === 'new.html' ? await p.waitForFunction(() => !!window.RB_MUSIC, null, {timeout: 180000}).then(() => Date.now() - t0).catch(() => -1) : ready;
  console.log(label.padEnd(18), f.padEnd(9), 'game ready', (ready / 1000).toFixed(1) + 's', '| music ready', (mus / 1000).toFixed(1) + 's'); await c.close();
}
await b.close(); srv.close();
