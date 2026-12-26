import { chromium } from 'playwright'; import fs from 'fs'; import { makeStore, connect } from './fakedb.mjs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const store = makeStore();
const html = fs.readFileSync(process.argv[2], 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; window.__send = send; window.__attach = attach; window.__bankOp = bankOp; boot();\n');
async function page(id, name) { const c = await b.newContext({ viewport: {width: 1280, height: 900} }); const p = await c.newPage(); await connect(p, store, id, name);
  await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
  await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload(); await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); return p; }
const A = await page('u-ann', 'Ann');
await A.click('[data-playnow]'); await A.waitForFunction(() => __ctx.isHost && __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'u-ann'), null, {timeout: 30000});
const tid = await A.evaluate(() => __ctx.tableId);
const B = await page('u-bob', 'Bob');
await B.evaluate(async id => { await __attach(id); }, tid);
await B.waitForFunction(() => __ctx.T, null, {timeout: 15000});
const bank0 = await B.evaluate(() => __ctx.bank.balance);
// the dealer stops picking up actions (keeps its claim, like a frozen tab)
const cdp = await A.context().newCDPSession(A); await cdp.send('Debugger.enable'); await cdp.send('Debugger.pause');
// Bob buys in, then 6 s later sends a chat — which overwrites the buy-in in his action slot
await B.evaluate(async () => { await __bankOp(b => { b.balance -= 1000; }); await __send({type: 'join', amount: 1000, seat: -1}); });
await B.waitForTimeout(6000);
await B.evaluate(() => __send({type: 'say', k: 1}));
const slot = store.docs.get('actions/u-bob'); console.log('Bob\'s action slot now holds:', slot.type, '| carry', JSON.stringify(slot.carry));
// the dealer comes back and picks up the latest action
await B.waitForFunction(() => __ctx.isHost, null, {timeout: 60000}); console.log('Bob took over as dealer');
await B.waitForTimeout(3000);
const bank1 = await B.evaluate(() => __ctx.bank.balance), seated = await B.evaluate(() => __ctx.T.seats.some(s => s && s.pid === 'u-bob'));
console.log((bank1 === bank0 || seated ? 'PASS' : 'FAIL') + ' Bob\'s 1,000 buy-in is not lost: bank ' + bank0 + ' → ' + bank1 + ', seated: ' + seated);
await b.close();
