import { chromium, webkit } from 'playwright'; import fs from 'fs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });   // default autoplay policy: sound needs a tap
const p = await (await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
let html = fs.readFileSync(process.argv[2], 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; window.__SND = SND; boot();\n').replace('const SBUF = {};', 'const SBUF = window.__SBUF = {};').replace('function play(k, when, vol) {', 'function play(k, when, vol) { (window.__played = window.__played || []).push(k + ":" + (SND.ac && SND.ac.state));');
await p.setContent('<style>#intro,#loader,#banner{display:none!important}</style>' + html);
console.log('before any tap:', await p.evaluate(() => __SND.ac ? __SND.ac.state : 'no audio yet'));
await p.waitForSelector('#wgo', {timeout: 6000}).catch(() => {}); await p.tap('body', {position: {x: 200, y: 400}}).catch(() => {}); await p.keyboard.press('Escape'); await p.waitForTimeout(1200);
console.log('after one tap:', await p.evaluate(() => __SND.ac && __SND.ac.state), '| silent clip playing:', await p.evaluate(() => !!(__SND.el && !__SND.el.paused)), '| sounds decoded:', await p.evaluate(() => Object.values(__SBUF).flat().filter(Boolean).length));
await p.click('[data-playnow]'); await p.waitForTimeout(12000);
const pl = await p.evaluate(() => window.__played || []); console.log('played at table:', pl.length, [...new Set(pl)].join(' '), '| errors', JSON.stringify(errs)); await b.close();
