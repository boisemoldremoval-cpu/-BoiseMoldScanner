// Where the spoken words go. They never sit on top of anybody: the words look for the clear place nearest to the
// speaker, and when there isn't one, the picture slides down a little so that there is room above everybody's head.
"use strict";
const SAY = { rects: [], sizes: null, text: null, at: null, to: null, next: 0, lift: 0, want: 0, rest: 0 }, CORNER = V3();
function bodies() { // every part of every person and animal in the picture, as flat boxes [left, top, right, bottom]
  const out = [], b = $("stage").getBoundingClientRect(), add = o => o.traverseVisible(m => { const g = m.geometry; if (!m.isMesh || !g?.attributes.position || m.material?.transparent) return; if (!g.boundingBox) g.computeBoundingBox(); const { min, max } = g.boundingBox; let l = 1e9, t = 1e9, r = -1e9, d = -1e9;
    for (let i = 0; i < 8; i++) { CORNER.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(m.matrixWorld).project(lens); const x = (CORNER.x + 1) / 2 * b.width, y = (1 - CORNER.y) / 2 * b.height; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); d = Math.max(d, y); }
    if (r > 0 && l < size.w && d > 0 && t < size.h) out.push([l, t, r, d]); });
  for (const A of allActors()) add(A.root); for (const r in tiles) if (tiles[r].on) for (const p of tiles[r].pets || []) if (p.in_.visible) add(p.in_); return out;
}
const covers = (R, x, y, w, h) => { let n = 0; for (const [l, t, r, d] of R) { const a = Math.min(x + w, r) - Math.max(x, l), b = Math.min(y + h, d) - Math.max(y, t); if (a > 0 && b > 0) n += a * b; } return n; };
function placeWords(dt) {
  const s = $("say"), W = size.w, H = size.h; if (!talking || s.hidden) { SAY.text = null; if ((SAY.rest += dt) > 700) SAY.want = 0; return; } SAY.rest = 0;
  const key = talking + s.textContent + W; const fresh_ = SAY.text !== key; if (fresh_) { SAY.text = key; SAY.next = 0; SAY.sizes = [440, 600].map(m => { m = Math.min(m * (EASY ? 1.15 : 1), W - 16); s.style.maxWidth = m + "px"; return [m, s.offsetWidth, s.offsetHeight]; }).filter((q, i, L) => !i || q[2] < L[0][2]); SAY.to = null; }
  if ((SAY.next -= dt) <= 0) { SAY.next = 220; const b = $("stage").getBoundingClientRect(), A = actorOf(talking), R = bodies(), low = view === "hill" || S.f.sc_ride, [hx, hy] = A && !low ? project(headOf(A).add(V3(0, .16, 0))).map((v, i) => v - (i ? b.top : b.left)) : [W / 2, low ? H - 64 : H * .3];
    const T = SAY.to; if (T && !covers(R, T[0] - 5, T[1] - 4, T[2] + 10, T[3] + 8) && Math.abs(hx - T[4]) < 90 && Math.abs(hy - T[5]) < 70 && Math.abs(SAY.want - SAY.lift) < 1) { SAY.head = [hx, hy]; return glide(s, dt); }
    const box = e => { const q = e?.getBoundingClientRect(); return q?.width && e.offsetParent ? [q.left - b.left - 6, q.top - b.top - 4, q.right - b.left + 6, q.bottom - b.top + 4] : null; }, B = [$("top"), $("bag"), $("heroes"), $("skipBtn"), $("verbs"), $("inv")].filter(e => e && getComputedStyle(e).visibility !== "hidden").map(box).filter(q => q && q[3] > 0 && q[1] < H); let best = null, room_ = 1e9;
    for (const [m, w, h] of SAY.sizes) { const y1 = H - h - 6, N = w > W * .8 ? 4 : 10; for (let i = 0; i <= N; i++) { const x = lerp(8, Math.max(8, W - w - 8), i / N), C = R.filter(q => q[0] < x + w + 5 && q[2] > x - 5), U_ = B.filter(q => q[0] < x + w && q[2] > x); /* only what stands in this column matters */
      let y0 = 6, top = H; while (y0 < H * .3 && covers(U_, x, y0, w, h)) y0 += 6; /* the first free height, under the buttons if need be */ for (const q of C) top = Math.min(top, q[1]); room_ = Math.min(room_, y0 + h + 8 - top);
      const side = Math.abs(clamp(hx, x + 20, x + w - 20) - hx) * 1.2 + Math.abs(x + w / 2 - hx) * .25 + (m > 500 ? 30 : 0) + (T ? Math.abs(x - T[0]) * .25 : 0);
      for (let y = 6; y <= y1; y += 9) { let c = side + Math.abs(y + h + 6 - hy) * .6 + Math.max(0, y + h - hy) * 1.5 + (T ? Math.abs(y - T[1]) * .25 : 0); if (best && c >= best.c) continue; const over = covers(C, x - 5, y - 4, w + 10, h + 8); if (over) c += over * 6 + 900; if (best && c >= best.c) continue; const ui_ = covers(U_, x, y, w, h); if (ui_) c += ui_ * 20 + 2000; if (!best || c < best.c) best = { c, x, y, m, h, w, over }; } } }
    const need = clamp(SAY.lift + room_, 0, H * .26); if (view !== "hill") { if (fresh_ && SAY.want) SAY.want = need; else if (best.over > 0 || best.y + best.h > hy + 30 && !low) SAY.want = Math.max(SAY.want, need); }
    if (Math.abs(s.offsetWidth - best.w) > 1 || !s.style.maxWidth) s.style.maxWidth = best.m + "px"; SAY.to = [best.x, best.y, best.w, best.h, hx, hy]; SAY.head = [hx, hy]; if (fresh_) SAY.at = SAY.to.slice(0, 2); }
  glide(s, dt);
}
function glide(s, dt) { // the words slide, they never jump
  const k = 1 - Math.exp(-dt / 110); SAY.at[0] += (SAY.to[0] - SAY.at[0]) * k; SAY.at[1] += (SAY.to[1] - SAY.at[1]) * k; s.style.left = SAY.at[0] + "px"; s.style.top = SAY.at[1] + "px";
  const [, , w, h] = SAY.to, [hx, hy] = SAY.head; s.classList.toggle("tail", hy > SAY.at[1] + h - 4 && talking !== "narr"); s.style.setProperty("--tx", clamp(hx - SAY.at[0], 24, w - 24) + "px"); s.style.setProperty("--lean", clamp((hx - SAY.at[0] - clamp(hx - SAY.at[0], 24, w - 24)) * .3, -40, 40) + "deg");
}
function makeRoom(dt) { // called by the camera, before anything is measured
  const e = snap ? 1 : 1 - Math.exp(-dt / 170), was = SAY.lift; SAY.lift += (SAY.want - SAY.lift) * e; if (Math.abs(SAY.want - SAY.lift) < .3) SAY.lift = SAY.want; if (SAY.lift) lens.setViewOffset(size.w, size.h, 0, -SAY.lift, size.w, size.h); else if (was || lens.view?.enabled) lens.clearViewOffset();
}
