// Film strip of scanned soldiers moving: node motion.js <html> <out.png> <mode: walk|run|jog|idle|death|back|aimwalk> [frames]
// The game loop is paused; each actor is stepped by hand at a fixed speed so every frame is a known point in the stride.
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8'), out = process.argv[3], mode = process.argv[4] || 'walk', NF = +(process.argv[5] || 6);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage({ viewport: { width: 1600, height: 700 } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
  const T = path.join(__dirname, 'package');
  await page.route('**/*', r => { const u = r.request().url(); const ex = u.indexOf('/examples/js/'); if (ex >= 0) return r.fulfill({ path: path.join(T, u.slice(ex)) }); if (u.includes('three.min.js')) return r.fulfill({ path: path.join(T, 'build/three.min.js') });
    if (u.startsWith('http://test/assets/')) { const fp = path.join(__dirname, '..', 'halcyon', u.slice(12)); return fs.existsSync(fp) ? r.fulfill({ path: fp }) : r.fulfill({ status: 404, body: '' }); }
    if (u.startsWith('http://test/')) return r.fulfill({ body: '<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>' + html + '</body></html>', contentType: 'text/html' }); return r.abort(); });
  await page.goto('http://test/');
  await page.evaluate(() => { const o = __halcyon.save.opts; o.gfx = 'retro'; o.quality = 'high'; o.pixel = false; o.music = 0; o.sfx = 0; });
  await page.waitForTimeout(2500); await page.evaluate(() => __halcyon.startMission(0, 1)); await page.waitForTimeout(6500);
  const shots = [];
  const info = await page.evaluate(([mode, NF]) => {
    const H = __halcyon, G = H.G, p = G.player;
    for (const s of ['#introCard', '#engage']) { const e = document.querySelector(s); if (e) e.hidden = true; }
    const st = document.createElement('style'); st.textContent = '#msgs,#hud,#watch,#engage,#introCard,#vm,canvas#hudc{visibility:hidden!important}'; document.head.appendChild(st);
    G.state = 'play'; G.actors.forEach(a => { a.group.visible = false; if (a.shadow) a.shadow.visible = false; }); G.actors = [];
    if (G.vmRoot) G.vmRoot.visible = false;
    let best = 0, by = p.yaw; for (let k = 0; k < 16; k++) { const yw = k / 16 * Math.PI * 2; let d = 0; for (let s = .5; s < 12; s += .5) { const x = p.pos.x - Math.sin(yw) * s, z = p.pos.z - Math.cos(yw) * s, c = G.grid[Math.floor(z / 3) * G.W + Math.floor(x / 3)]; if (!c || c.wall || c.crate) break; d = s; } if (d > best) { best = d; by = yw; } }
    p.yaw = by; p.pitch = -.12; const fx = -Math.sin(by), fz = -Math.cos(by), rx = -fz, rz = fx;
    const D = 4.2; window.__M = [];
    for (let j = 0; j < NF; j++) { const off = (j - (NF - 1) / 2) * .8;
      const a = H.spawnActor(j % 2 ? 'trooper' : 'guard', p.pos.x + fx * D + rx * off, p.pos.z + fz * D + rz * off, { v: j, heading: by + Math.PI / 2 }); a.fireCD = 99; a.hostile = false; a.kind = 'prop';
      if (mode === 'aimwalk') { a.pose = 'aim'; a.heading = by + Math.PI; }
      __M.push(a); }
    G.actors = __M.slice(); return { n: __M.length, mc: __M.map(a => !!a.rig.mc) };
  }, [mode, NF]);
  // step: all actors advance the same time; actor j is offset in time so the strip shows the whole cycle
  await page.evaluate(([mode]) => { window.__step = (dt, j, a) => { const H = __halcyon;
      const sp = { walk: 1.3, jog: 2.4, run: 3.6, idle: 0, death: 0, back: 1.2, aimwalk: 1.2 }[mode] || 0;
      if (mode === 'death' || mode === 'deathrun') { if (!a.dead) H.killActor(a, 'body', new THREE.Vector3(1, 0, 0)); H.updateActor(a, dt); return; }
      const dir = mode === 'back' ? Math.PI : mode === 'aimwalk' ? Math.PI / 2 : 0;
      a.pos.x += Math.sin(a.heading + dir) * sp * dt * 0; a.pos.z += Math.cos(a.heading + dir) * sp * dt * 0;   // in place (treadmill), but feed the travel direction
      a.mcLast = a.mcLast || a.pos.clone(); a.mcLast.x = a.pos.x - Math.sin(a.heading + dir) * sp * dt; a.mcLast.z = a.pos.z - Math.cos(a.heading + dir) * sp * dt;
      a.speed = sp; const save = a.mcLast.clone(); H.animate(a, dt); H.placeActor(a); a.mcLast.copy(save); H.rbAnimate(a, dt); };
    H = __halcyon; H.pauseGame && H.pauseGame(); }, [mode]);
  await page.evaluate(([NF, mode]) => { for (let j = 0; j < NF; j++) { const a = __M[j], T = mode.startsWith('death') ? j * .25 : 3 + j * (mode === 'idle' ? 1.3 : .13); for (let t = 0; t < T; t += 1 / 60) __step(1 / 60, j, a); } }, [NF, mode]);
  await page.evaluate(() => { const H = __halcyon; H.resumeGame && H.resumeGame(); H.G.actors = []; document.querySelectorAll('#pause,#pauseMenu,.menu').forEach(e => e.hidden = true); });
  await page.waitForTimeout(700); await page.screenshot({ path: out }); console.log(JSON.stringify(info), 'errors', errs.slice(0, 3)); await b.close();
})();
