// Viewmodel from outside: node fpdbg.js <html> <out.png> <weapon> [ext: side|top|fp] [aim 0/1] [reload 0..1]
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const [file, out, wpn = 'pk9', views = 'fp,side,top', aim = '0', rl = '-1'] = process.argv.slice(2); const html = fs.readFileSync(file, 'utf8');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const page = await b.newPage({ viewport: { width: 640, height: 480 } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
  const T = path.join(__dirname, 'package');
  await page.route('**/*', r => { const u = r.request().url(); const ex = u.indexOf('/examples/js/'); if (ex >= 0) return r.fulfill({ path: path.join(T, u.slice(ex)) }); if (u.includes('three.min.js')) return r.fulfill({ path: path.join(T, 'build/three.min.js') });
    if (u.startsWith('http://test/assets/')) { const fp = path.join(__dirname, '..', 'halcyon', u.slice(12)); return fs.existsSync(fp) ? r.fulfill({ path: fp }) : r.fulfill({ status: 404, body: '' }); }
    if (u.startsWith('http://test/')) return r.fulfill({ body: '<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>' + html + '</body></html>', contentType: 'text/html' }); return r.abort(); });
  await page.goto('http://test/'); await page.evaluate(g => { __halcyon.save.opts.gfx = g; __halcyon.save.opts.pixel = false; }, process.env.GFXM || 'enhanced'); await page.waitForTimeout(2500);
  await page.evaluate(() => __halcyon.startMission(0, 0)); await page.waitForTimeout(6500);
  const imgs = [];
  for (const v of views.split(',')) {
    const data = await page.evaluate(([w, v, aim, rl]) => {
      const H = __halcyon, G = H.G, p = G.player; for (const s of ['#introCard', '#engage']) { const e = document.querySelector(s); if (e) e.hidden = true; }
      G.state = 'play'; G.actors.forEach(a => a.group.visible = false); ['rattler','ks7','krait','grenade'].forEach(x => p.has[x] = true); p.ammo.grenade = 3; H.switchWeapon(w); p.switchT = 0; p.aim = aim === '1'; p.vm3 = null;
      if (+rl >= 0) { p.reloadDur = 1; p.reload = 1 - +rl; } else p.reload = 0;
      H.pauseGame(); return true; }, [wpn, v, aim, rl]);
    await page.waitForTimeout(300);
    const url = await page.evaluate(([v, rl, process_env_NOGUN, process_env_BRIGHT]) => { const H = __halcyon, G = H.G, p = G.player; H.resumeGame(); document.querySelectorAll('.menu,#pause,#pauseMenu').forEach(e => e.hidden = true);
      // step the viewmodel a few frames with the game loop running
      return new Promise(res => setTimeout(() => { H.pauseGame(); if (+rl >= 0) { p.reloadDur = 1; p.reload = 1 - +rl; }
        const R = H.renderer, cam = v === 'fp' ? H.vCam : new THREE.PerspectiveCamera(40, H.vCam.aspect, .01, 10);
        if (v === 'side') { cam.position.set(.9, .05, -.15); cam.lookAt(0, -.15, -.15); } if (v === 'top') { cam.position.set(.05, .9, -.1); cam.lookAt(.05, -.1, -.12); } if (v === 'front') { cam.position.set(.1, -.05, -1.1); cam.lookAt(.05, -.15, 0); } if (v.startsWith('cu')) { const h = H.getVM().userData[v === 'cuL' || v === 'cuL2' ? 'lh' : 'rh']; const wp = new THREE.Vector3().setFromMatrixPosition(h.matrixWorld);
          const off = { cuR: [.12, .02, .05], cuR2: [-.1, .03, -.08], cuR3: [.02, -.13, .02], cuL: [-.12, .02, .03], cuL2: [.05, -.12, -.05] }[v].map(x => x * 2.6); cam.fov = 30; cam.updateProjectionMatrix(); cam.position.set(wp.x + off[0], wp.y + off[1], wp.z + off[2]); cam.lookAt(wp.x, wp.y + .02, wp.z - .02); }
        const ud = H.getVM().userData; H.fpArmsUpdate(); if (process_env_NOGUN) { ud.gun.children.forEach(c => { if (c !== ud.rh && c !== ud.lh) c.visible = false; }); } if (process_env_BRIGHT) H.vScene.traverse(o => { if (o.isAmbientLight) o.intensity = 1.6; }); H.vScene.updateMatrixWorld(true);
        R.setRenderTarget(null); R.autoClear = true; const bg = H.vScene.background; if (v !== 'fp') H.vScene.background = new THREE.Color(0x707880);
        R.render(H.vScene, cam); H.vScene.background = bg; res(R.domElement.toDataURL('image/png')); }, 700)); }, [v, rl, !!process.env.NOGUN, !!process.env.BRIGHT]);
    imgs.push(Buffer.from(url.split(',')[1], 'base64'));
  }
  imgs.forEach((im, i) => fs.writeFileSync(out.replace('.png', `_${i}.png`), im)); console.log('errors', errs.slice(0, 3)); await b.close();
})();
