// Plays the real game in a headless browser: node game/test.js [screenshot-dir]
// 1. a full real-click walkthrough start, 2. random play from many seeds, each then
// finished by following the hints. A stuck state, missing line or page error fails.
const { chromium } = require("playwright"), path = require("path");
const url = "file://" + path.join(__dirname, "index.html"), out = process.argv[2];
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const open = async (w, h, o = {}) => { const p = await b.newPage({ viewport: { width: w, height: h }, ...o }); await p.route(/^https?:/, r => r.abort()); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); await p.goto(url); return p; };
  const solve = async part => { // rules only: artwork is not redrawn, so this is quick
    const p = await open(1280, 800);
    const r = await p.evaluate(async part => {
      const res = []; let ended = false; fast = true; draw = ui = camera = () => {}; window.ending = () => { ended = true; };
      const finish = async () => { let n = 0; while (!ended && n++ < 80) { const q = nextStep(); if (!q) return "no step"; if (q.item && !has(q.item)) return "missing " + q.item;
          if (q.item && holder(q.item) !== q.by) { S.hero = holder(q.item); S.at[S.hero] = [HERO[S.hero].home, 500]; choose.pick = o => o.find(x => x[0].includes("to " + HERO[q.by].name)); await act("use", "fridge", q.item); continue; }
          S.hero = q.by; if (S.at[q.by][0] !== q.room) { const d = spots().find(x => ["yard", "door", "exit"].includes(x.id)); await act("use", d.id); if (S.at[q.by][0] !== q.room) return "cannot reach " + q.room; }
          choose.pick = o => o.find(x => /nap/.test(x[0])) || o[o.length - 1]; const [v, t] = q.act.split(" "); await act(v, t, q.item); if (!q.ok(S) && !ended) return "step did nothing: " + q.act; }
        return ended ? "ok" : "too long"; };
      for (let seed = part; seed < 150; seed += 5) { S = fresh(); ended = false; let x = seed * 7919 + 1; const rnd = n => (x = (x * 48271) % 2147483647) % n;
        choose.pick = o => o[rnd(o.length)];
        for (let i = 0; i < seed * 4 && !ended; i++) { S.hero = Object.keys(HERO)[rnd(3)]; const L = spots(), p = L[rnd(L.length)], inv = S.inv[S.hero]; await act(VERBS[rnd(5)][0], p.id, inv.length && rnd(2) ? inv[rnd(inv.length)] : null); }
        const r = ended ? "ok (by luck)" : await finish(); if (!r.startsWith("ok")) res.push(seed + ": " + r); }
      const missing = []; for (const r in ROOM) for (const p of ROOM[r].spots) if (!DO["look " + p.id]) missing.push(r + "/" + p.id);
      return { res, missing, badText: log.filter(l => /undefined|null|NaN/.test(l)), lines: new Set(log).size };
    }, part);
    console.log("solver", part + ":", JSON.stringify(r), "errors:", p.errs); if (r.res.length || r.missing.length || r.badText.length || p.errs.length) bad++; await p.close();
  };
  const real = async () => { // real clicks and real timing, skipping speech
    const p = await open(1280, 800); const sh = n => out && p.screenshot({ path: `${out}/${n}.png` });
    await sh("title"); await p.click("#play"); await p.waitForTimeout(1900); await sh("intro");
    const calm = async () => { for (let i = 0; i < 300; i++) { const st = await p.evaluate(() => { if (skip) skip(); return busy && $("choices").hidden; }); if (!st) return; await p.waitForTimeout(60); } throw Error("still busy"); };
    const spot = async id => { await calm(); const q = await p.evaluate(i => { const g = document.querySelector(`.spot[data-id="${i}"] > rect, .spot[data-id="${i}"] rect[fill=transparent]`).getBoundingClientRect(); for (let a = .5, k = 0; k < 40; k++) { const x = g.x + g.width * (k % 8 + .5) / 8, y = g.y + g.height * (Math.floor(k / 8) + .5) / 5; if (document.elementFromPoint(x, y)?.closest(".spot")?.dataset.id === i) return [x, y]; } return null; }, id); if (!q) throw Error("covered: " + id); await p.mouse.click(...q); await p.waitForTimeout(80); await calm(); };
    try {
      await calm(); await sh("lobby"); for (const id of ["rules", "portrait", "desk", "vending", "prof"]) { await spot(id); if (id === "prof") { await sh("choices"); await p.click("#choices button:last-child"); } }
      await spot("pen"); await spot("bell"); await p.click('.item[data-i="pen"]'); await spot("fridge"); await sh("send"); await p.click("#choices button:first-child"); await calm();
      await spot("yard"); await sh("yardNow"); for (const id of ["linda", "patch", "table"]) await spot(id);
      await p.click('#heroes [data-h="dewey"]'); await p.waitForTimeout(100); await sh("parlor"); await p.click('.item[data-i="pen"]'); await spot("colonel"); await p.click("#choices button:nth-child(3)"); await calm(); await spot("fire"); await p.click('#verbs [data-v="take"]'); await spot("sofa");
      await spot("yard"); await sh("yardOld"); for (const id of ["johns", "bucket", "well", "line"]) await spot(id); await p.click('#verbs [data-v="look"]'); await spot("kevin");
      await p.click('#heroes [data-h="gus"]'); await p.waitForTimeout(100); await sh("pantry"); for (const id of ["spork", "relics", "window", "cans", "exit"]) await spot(id);
      const s = await p.evaluate(() => ({ inv: S.inv, rule: S.rule })); console.log("real clicks:", JSON.stringify(s), "errors:", p.errs);
      if (s.rule !== "nap" || s.inv.dewey.length !== 3 || p.errs.length) bad++;
      await p.reload(); await p.click("#cont"); if (await p.evaluate(() => S.hero) !== "gus") { bad++; console.log("save did not load"); }
      await p.evaluate(() => { Object.assign(S.f, { asleep: 1 }); S.at.gus = ["throne", 300]; draw(); }); await sh("throneWet"); await p.evaluate(() => { Object.assign(S.f, { cactus: 1, planted: 1, linda: 1, lindaPlaced: 1 }); draw(); say("moldred", "The judge walked right past me. She gave the blue ribbon to a FRUIT SALAD."); }); await p.waitForTimeout(500); await sh("throneDry"); await spot("cactus"); await spot("flakeF"); await spot("humid");
      await p.evaluate(() => { S.hero = "dewey"; draw(); }); await sh("yardOld2"); await spot("linda"); await spot("patch"); await p.evaluate(() => { S.hero = "mags"; draw(); }); await sh("yardNow2"); await spot("patch");
      await p.click("#menuBtn"); await p.click("#hintBtn"); await sh("menu");
    } catch (e) { bad++; console.log("REAL CLICK FAIL", e.message, p.errs); await sh("fail"); } await p.close();
  };
  const small = async (n, w, h) => { const p = await open(w, h, { hasTouch: true }); out && await p.screenshot({ path: `${out}/${n}-title.png` }); await p.evaluate(() => { S = fresh(); S.started = true; S.inv.mags = ["pen", "bell", "seeds", "linda", "johns", "flower"]; begin(false); }); await p.waitForTimeout(300); await p.evaluate(() => { say("prof", "One: his FOG. Mold adores damp. Dry that place out!"); }); await p.waitForTimeout(900); out && await p.screenshot({ path: `${out}/${n}.png` });
    const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight); if (over || p.errs.length) { bad++; console.log(n, "overflow", over, p.errs); } await p.close(); };
  await Promise.all([0, 1, 2, 3, 4].map(solve).concat([real(), small("phone", 375, 700), small("land", 740, 360)]));
  await b.close(); console.log(bad ? "FAILED" : "ALL PASSED"); process.exit(bad ? 1 : 0);
})();
