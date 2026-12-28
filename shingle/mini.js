// Four quick mini-games. play() resolves to a score from 0 to 1.
import { SKIN } from './data.js';
import { sfx } from './sound.js';
import { url } from './assets.js';
export const G = { // small drawings used inside the games, 48x48
  drip: '<path d="M24 5c9 12 13 18 13 25a13 13 0 0 1-26 0C11 23 15 17 24 5Z" fill="#2f9be1"/><path d="M17 30a7 7 0 0 0 7 7" stroke="#bfe6ff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  pipe: '<path d="M6 17h20a7 7 0 0 1 7 7v18" stroke="#8a86a8" stroke-width="12" fill="none"/><path d="M6 14h20a10 10 0 0 1 10 10v18" stroke="#c3c0da" stroke-width="3" fill="none"/><path d="M4 9h7v16H4zM25 36h16v7H25z" fill="#5c587c"/>',
  dry: '<rect x="8" y="8" width="32" height="32" rx="5" fill="#f3e3c2"/><path d="M8 19h32M8 30h32M20 8v11M30 19v11M18 30v10" stroke="#d8c08d" stroke-width="3"/>',
  stain: '<path d="M13 14c5-8 17-7 21 0 8 1 9 12 3 15 0 9-12 12-17 6-9 3-15-6-10-12-2-4 0-8 3-9Z" fill="#8a5a36"/><circle cx="20" cy="21" r="4" fill="#b17b4f"/>',
  spark: '<path d="M24 4l5 14 14 6-14 5-5 15-5-15-14-5 14-6Z" fill="#ffc53d"/><path d="M24 12l3 9 8 3-8 3-3 9" fill="#fff0bd"/>',
  weed: '<path d="M24 44V22" stroke="#2c7a37" stroke-width="5"/><path d="M24 28C10 30 5 20 6 10c11 0 18 6 18 18ZM24 24c0-12 7-18 18-18 1 11-6 19-18 18Z" fill="#4aa84f"/><path d="M24 40c-8 0-12-4-13-9 7-1 12 2 13 9Z" fill="#2c7a37"/>',
  flower: '<path d="M24 44V24" stroke="#4aa84f" stroke-width="4"/><g fill="#ff7fa8"><circle cx="24" cy="10" r="7"/><circle cx="33" cy="18" r="7"/><circle cx="29" cy="28" r="7"/><circle cx="19" cy="28" r="7"/><circle cx="15" cy="18" r="7"/></g><circle cx="24" cy="19" r="6" fill="#ffc53d"/>',
  bug: '<ellipse cx="24" cy="27" rx="12" ry="15" fill="#e8453c"/><path d="M24 14v28M12 20l-8-5M11 28H3M13 36l-8 5M36 20l8-5M37 28h8M35 36l8 5" stroke="#2b2747" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="12" r="7" fill="#2b2747"/><circle cx="21" cy="11" r="2" fill="#fff"/><circle cx="27" cy="11" r="2" fill="#fff"/>',
  heart: '<path d="M24 42C6 29 5 18 9 12c5-6 12-4 15 2 3-6 10-8 15-2 4 6 3 17-15 30Z" fill="#ff7fa8"/>',
  nail: '<path d="M14 6h20v6H14zM21 12h6v26l-3 6-3-6Z" fill="#8a86a8"/>', fan: '<circle cx="24" cy="24" r="19" fill="#ffc53d"/><circle cx="24" cy="24" r="14" fill="#2b2747"/><path d="M24 24c-9-3-9-10-3-12 5 1 5 7 3 12Zm0 0c6-7 13-5 12 1-3 4-8 2-12-1Zm0 0c4 8 0 14-6 11-2-5 2-8 6-11Z" fill="#cfcbe8"/>',
  leaf: '<circle cx="24" cy="20" r="15" fill="#4aa84f"/><circle cx="19" cy="15" r="6" fill="#79ca6b"/><path d="M21 32h6v12h-6z" fill="#8a5a36"/>', patty: '<ellipse cx="24" cy="26" rx="19" ry="12" fill="#7a4327"/><ellipse cx="24" cy="22" rx="19" ry="11" fill="#a35c35"/><path d="M12 21l8 4M22 16l9 6" stroke="#7a4327" stroke-width="3"/>', square: '<rect x="8" y="8" width="32" height="32" rx="7" fill="#7a5cff"/><path d="M16 26l6 6 11-14" stroke="#fff" stroke-width="5" fill="none"/>',
  w0: '<rect x="5" y="9" width="38" height="30" rx="4" fill="#7a5cff"/><path d="M5 17h38" stroke="#fff" stroke-width="3"/><path d="M12 25h16M12 32h10" stroke="#fff" stroke-width="3"/>', w1: '<rect x="5" y="9" width="38" height="30" rx="4" fill="#2f9be1"/><circle cx="16" cy="19" r="4" fill="#ffc53d"/><path d="M8 36l11-11 8 7 6-5 8 9Z" fill="#fff"/>', w2: '<rect x="4" y="15" width="40" height="18" rx="9" fill="#f26b3a"/><path d="M14 24h20" stroke="#fff" stroke-width="4"/>', w3: '<path d="M24 4a15 15 0 0 1 15 15c0 11-15 25-15 25S9 30 9 19A15 15 0 0 1 24 4Z" fill="#e8453c"/><circle cx="24" cy="19" r="6" fill="#fff"/>', w4: '<path d="M4 8h7l6 22h20l5-15H14" stroke="#2b2747" stroke-width="4" fill="none"/><circle cx="19" cy="38" r="4" fill="#2b2747"/><circle cx="34" cy="38" r="4" fill="#2b2747"/>', w5: '<rect x="4" y="10" width="40" height="28" rx="4" fill="#3aa655"/><path d="M6 13l18 14 18-14" stroke="#fff" stroke-width="4" fill="none"/>',
};
export const pic = k => `<svg viewBox="0 0 48 48" aria-hidden="true">${G[k]}</svg>`;
const el = (h, c, x = '') => { const d = document.createElement('div'); d.className = c; d.innerHTML = x; h.append(d); return d; };

export function play(kind, career, host, { easy = false, look } = {}) {
  const [title, how, a, b] = SKIN[kind][career] || Object.values(SKIN[kind])[0];
  host.innerHTML = `<header><h2>${title}</h2><p>${how}</p></header><div class="clock"><i></i></div><div class="arena ${kind}"></div><button class="plain" id="skip">Skip and do steady work</button>`;
  const arena = host.querySelector('.arena'), bar = host.querySelector('.clock i'); let done = false, t0 = 0, raf = 0, limit = 10, onFrame = null;
  return new Promise(res => {
    const end = s => { if (done) return; done = true; cancelAnimationFrame(raf); clearInterval(poll); setTimeout(() => res(Math.max(0, Math.min(1, s))), 350); };
    let score = () => 0; const loop = n => { if (done) return; t0 ||= n; const e = (n - t0) / 1000; bar.style.transform = `scaleX(${Math.max(0, 1 - e / limit)})`; onFrame?.(e, n); if (e >= limit) return end(score()); raf = requestAnimationFrame(loop); };
    const poll = setInterval(() => { if (!host.isConnected) end(.6); }, 800);
    host.querySelector('#skip').onclick = () => end(.6);
    ({ scrub, nail, spot, order })[kind](); raf = requestAnimationFrame(loop);

    function scrub() {
      limit = easy ? 11 : 9; const cv = document.createElement('canvas'); arena.append(cv); const w = arena.clientWidth, h = arena.clientHeight, k = Math.min(2, devicePixelRatio || 1); cv.width = w * k; cv.height = h * k; arena.style.background = `repeating-linear-gradient(${career === 'lawn' ? 90 : 135}deg,${b} 0 26px,color-mix(in srgb,${b},#fff 28%) 26px 52px)`;
      const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = a; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.09)`; c.beginPath(); career === 'lawn' ? c.rect(Math.random() * w, Math.random() * h, 3, 13) : c.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 15, 0, 7); c.fill(); }
      const r = Math.min(w, h) * (easy ? .125 : .1), nx = 22, ny = 12, hit = new Set(), tool = el(arena, 'tool'); tool.style.width = tool.style.height = r * 2 + 'px'; let p = null, n = 0;
      const rub = e => { const q = arena.getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top; c.globalCompositeOperation = 'destination-out'; c.lineWidth = r * 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(...(p || [x - .1, y])); c.lineTo(x, y); c.stroke(); const [ax, ay] = p || [x, y], m = Math.ceil(Math.hypot(x - ax, y - ay) / 8) || 1; for (let i = 0; i <= m; i++) { const X = ax + (x - ax) * i / m, Y = ay + (y - ay) * i / m; for (let gx = 0; gx < nx; gx++) for (let gy = 0; gy < ny; gy++) if (Math.hypot((gx + .5) / nx * w - X, (gy + .5) / ny * h - Y) < r) hit.add(gx * ny + gy); } p = [x, y]; tool.style.transform = `translate(${x - r}px,${y - r}px)`; if (++n % 9 === 0) sfx('tick', .35); if (hit.size >= nx * ny * .985) { sfx('good'); end(1); } };
      arena.onpointerdown = e => { arena.setPointerCapture(e.pointerId); p = null; rub(e); }; arena.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') rub(e); }; arena.onpointerup = () => p = null; score = () => hit.size / (nx * ny) * 1.03;
    }
    function nail() {
      limit = 22; const N = 5, got = []; const row = el(arena, 'row', Array(N).fill(`<span>${pic(a === undefined ? 'nail' : a)}</span>`).join('')), tr = el(arena, 'track', '<b></b><i></i>'), z = tr.firstChild, m = tr.lastChild; const btn = document.createElement('button'); btn.className = 'big'; btn.textContent = 'Tap!'; arena.append(btn); let zx, zw, pos = 0, sp, hold = 0; const icon = SKIN.nail[career]?.[2] || 'nail'; row.querySelectorAll('span').forEach(s => s.innerHTML = pic(icon));
      const next = () => { zw = (easy ? .26 : .19) - got.length * .018; zx = .08 + Math.random() * (.84 - zw); sp = .75 + got.length * .16; z.style.left = zx * 100 + '%'; z.style.width = zw * 100 + '%'; }; next();
      onFrame = (e, n) => { if (n < hold) return; const q = (e * sp) % 2; pos = q > 1 ? 2 - q : q; m.style.left = pos * 100 + '%'; };
      const hitIt = () => { if (done || got.length >= N || performance.now() < hold) return; const d = Math.abs(pos - (zx + zw / 2)) / (zw / 2), s = d < .4 ? 1 : d < 1 ? .85 : d < 1.7 ? .4 : 0; got.push(s); row.children[got.length - 1].className = s > .8 ? 'ok' : s ? 'meh' : 'no'; sfx(s > .8 ? 'thud' : 'bad'); hold = performance.now() + 320; if (got.length >= N) end(score()); else next(); };
      btn.onpointerdown = hitIt; btn.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hitIt(); } }; btn.focus({ preventScroll: true }); score = () => got.reduce((x, y) => x + y, 0) / N;
    }
    function spot() {
      limit = 12; const cells = Array.from({ length: 12 }, () => { const x = document.createElement('button'); x.setAttribute('aria-label', 'Spot'); arena.append(x); return x; }); let total = 0, hits = 0, bad = 0, nextAt = .2;
      const show = () => { const free = cells.filter(x => !x.dataset.k); if (!free.length) return; const x = free[Math.random() * free.length | 0], good = Math.random() < .3; x.dataset.k = good ? 'g' : 'b'; x.innerHTML = pic(good ? b : a); x.className = 'up'; if (!good) total++; const id = x.dataset.id = Math.random(); setTimeout(() => { if (x.dataset.id == id && x.dataset.k) clear(x); }, easy ? 1500 : 1200); }, clear = x => { delete x.dataset.k; x.className = ''; x.innerHTML = ''; };
      cells.forEach(x => x.onpointerdown = () => { if (!x.dataset.k || done) return; const g = x.dataset.k === 'g'; g ? bad++ : hits++; sfx(g ? 'bad' : 'pop'); delete x.dataset.k; x.className = g ? 'no' : 'ok'; setTimeout(() => clear(x), 260); });
      onFrame = e => { if (e > nextAt && e < limit - 1) { show(); nextAt = e + .62 - e * .018; } }; score = () => (hits - bad * .7) / Math.max(1, total) * 1.06;
    }
    function order() {
      limit = easy ? 24 : 20; const food = career === 'food', items = food ? ['burger', 'fries', 'taco', 'soda', 'pizza', 'salad'] : ['w0', 'w1', 'w2', 'w3', 'w4', 'w5'], art = i => food ? `<img src="${url(`assets/food/${i}.png`)}" alt="${i}">` : pic(i), N = 5; let k = 0, right = 0, want = [], miss = false; const top = el(arena, 'want'), pad = el(arena, 'pad');
      const faces = ['female-a', 'male-b', 'female-e', 'robot', 'male-a', 'alien', 'female-d', 'knight'].sort(() => Math.random() - .5);
      const next = () => { miss = false; want = [...items].sort(() => Math.random() - .5).slice(0, 2 + (k > 1)).map(i => ({ i, ok: false })); top.innerHTML = `<img class="who" src="${url(`assets/face/${faces[k]}.webp`)}" alt=""><div class="bub">${want.map(w => `<span>${art(w.i)}</span>`).join('')}</div>`; };
      items.forEach(i => { const x = document.createElement('button'); x.innerHTML = art(i); x.setAttribute('aria-label', i); x.onpointerdown = () => { if (done || k >= N) return; const j = want.findIndex(w => w.i === i && !w.ok); if (j < 0) { miss = true; sfx('bad'); x.className = 'no'; setTimeout(() => x.className = '', 250); return; } want[j].ok = true; top.querySelectorAll('.bub span')[j].className = 'ok'; sfx('pop'); if (want.every(w => w.ok)) { right += miss ? .55 : 1; k++; sfx('coin'); if (k >= N) end(right / N); else setTimeout(next, 260); } }; pad.append(x); });
      next(); score = () => right / N;
    }
  });
}
