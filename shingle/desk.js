// Computer work for the web design career: real tasks on your screen. Tracing, briefs and sorting still run on mini.js.
import { play as mini } from './mini.js';
import { sfx } from './sound.js';
const mix = a => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }, lim = v => Math.max(0, Math.min(1, v));

export function play(T, host, opt = {}) {
  if (!['lines', 'arrange', 'colors', 'align'].includes(T.k)) return mini(T, host, opt);
  const { easy = false, lv = 0, n = 1, of = 1 } = opt; host.innerHTML = `<header><h2>${T.t}</h2><p>${of > 1 ? `<b>Task ${n} of ${of}.</b> ` : ''}${T.h}</p></header><div class="clock"><i></i></div><div class="arena desk"></div><button class="plain" id="skip">Skip and do steady work</button>`;
  const box = host.querySelector('.arena'), bar = host.querySelector('.clock i'); let limit = 40, score = () => 0, done = false, e = 0;
  const el = (h, c, x = '', t = 'div') => { const d = document.createElement(t); d.className = c; d.innerHTML = x; h.append(d); return d; }, say = (t, good) => { const d = el(box, 'say-pop ' + (good ? 'yes' : 'bad'), t); setTimeout(() => d.remove(), 900); };
  return new Promise(res => {
    const end = (s, skip) => { if (done) return; done = true; clearInterval(tick); s = lim(s); if (!skip) { el(box, 'stamp', s > .85 ? 'Perfect!' : s > .62 ? 'Nice work' : s > .4 ? 'Good enough' : 'Rough'); sfx(s > .62 ? 'good' : 'bad', .7); } setTimeout(() => res(s), skip ? 150 : 900); };
    const tick = setInterval(() => { if (!host.isConnected) return end(.6, true); if (document.hidden) return; e += .1; bar.style.transform = `scaleX(${Math.max(0, 1 - Math.max(0, e - 2) / limit)})`; if (e - 2 >= limit) end(score()); }, 100); host.querySelector('#skip').onclick = () => end(.6, true); ({ lines, arrange, colors, align })[T.k]();
    // Read the list and tap what's wrong with it. rows: [text, 0 or what you did about it]
    function lines() {
      const bad = mix(T.rows.filter(r => r[1])).slice(0, 3 + (lv > 0)), good = mix(T.rows.filter(r => !r[1])).slice(0, 4), rows = mix([...bad, ...good]); let got = 0, miss = 0; limit = easy ? 48 : 40; score = () => (got - miss * .5) / bad.length;
      const w = el(box, 'win', `<div class="bar"><i></i><i></i><i></i><span>${T.app}</span></div>`), left = el(box, 'left', `${bad.length} to fix`); for (const r of rows) { const b = el(w, 'line', `<span>${r[0]}</span>`, 'button'); b.dataset.ok = r[1] ? 1 : 0; b.onclick = () => { if (b.disabled || done) return; b.disabled = true; if (r[1]) { got++; b.classList.add('fixed'); el(b, '', r[1], 'em'); sfx('pop'); left.textContent = got < bad.length ? `${bad.length - got} to fix` : 'All fixed'; if (got >= bad.length) setTimeout(() => end(score()), 900); } else { miss++; b.classList.add('fine'); el(b, '', 'This one was fine', 'em'); sfx('bad'); } }; }
    }
    // Put the blocks in order
    function arrange() {
      const L = T.blocks; let k = 0, bad = 0; limit = easy ? 48 : 40; score = () => k / L.length - bad * .09; const page = el(box, 'page', '<p>Your page</p>'), tray = el(box, 'tray'); mix(L).forEach(t => { const b = el(tray, 'chip', t, 'button'); b.dataset.ok = L.indexOf(t); b.onclick = () => { if (done) return; if (L[k] === t) { if (!k) page.innerHTML = ''; el(page, 'sec s' + k, t); b.remove(); k++; sfx('thud', .7); if (k >= L.length) end(score()); } else { bad++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx('bad'); say(k ? 'Something comes before that' : 'Not first', false); } }; });
    }
    // The client's paint chip, and shades that are nearly right
    function colors() {
      const P = mix(T.parts).slice(0, 4 + (lv > 1)); let k = 0, sum = 0; limit = easy ? 44 : 36; score = () => sum / P.length; const show = () => { box.querySelectorAll('.match').forEach(x => x.remove()); const [name, hex] = P[k], v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), off = (easy ? 46 : 34) - lv * 5, near = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, -1, -1], [.8, .8, -.6]].map(d => d.map((q, i) => Math.max(0, Math.min(255, v[i] + (v[i] + q * off > 255 ? -q : q) * off)))), css = a => `rgb(${a.map(Math.round)})`, m = el(box, 'match', `<div class="chipc" style="background:${hex}"></div><b>${name}</b><small>${k + 1} of ${P.length}</small><div class="sw"></div>`); let tries = 0;
        for (const c of mix([v, ...near])) { const b = el(m.querySelector('.sw'), '', '', 'button'); b.style.background = css(c); b.setAttribute('aria-label', css(c)); b.dataset.ok = c === v ? 1 : 0; b.onclick = () => { if (done || b.disabled) return; if (c === v) { sum += [1, .6, .3][tries] ?? .1; sfx('pop'); say('That’s it', true); if (++k >= P.length) end(score()); else show(); } else { tries++; b.disabled = true; sfx('bad'); say('Close, but no', false); } }; } }; show();
    }
    // Drag it to the middle by eye. Thin guides show up only when you're close
    function align() {
      let k = 0, sum = 0; const N = 3; limit = 34; score = () => sum / N; const show = () => { box.querySelectorAll('.canv,.big').forEach(x => x.remove()); const A = el(box, 'canv a' + k, '<i class="gx"></i><i class="gy"></i><div class="logo">Logo</div>'), g = A.querySelector('.logo'), W = A.clientWidth, H = A.clientHeight, w = g.offsetWidth, h = g.offsetHeight; let x = (k % 2 ? W - w - 14 : 14), y = k === 1 ? 12 : H - h - 12, from = null; const put = () => { g.style.transform = `translate(${x}px,${y}px)`; const dx = x + w / 2 - W / 2, dy = y + h / 2 - H / 2, z = easy ? 12 : 7; A.classList.toggle('x', Math.abs(dx) < z); A.classList.toggle('y', Math.abs(dy) < z); return Math.hypot(dx, dy); }; put(); g.tabIndex = 0;
        g.onpointerdown = q => { from = [q.clientX - x, q.clientY - y]; g.setPointerCapture(q.pointerId); }; g.onpointermove = q => { if (!from) return; x = Math.max(0, Math.min(W - w, q.clientX - from[0])); y = Math.max(0, Math.min(H - h, q.clientY - from[1])); put(); }; g.onpointerup = g.onpointercancel = () => from = null; g.onkeydown = q => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[q.key]; if (d) { q.preventDefault(); x += d[0]; y += d[1]; put(); } };
        el(box, 'big', 'Place it here', 'button').onclick = () => { if (done) return; const d = put(), s = lim(1 - Math.max(0, d - 3) / 45); sum += s; say(s > .95 ? 'Dead center' : s > .6 ? `${Math.round(d)} pixels off` : 'Way off', s > .6); sfx(s > .6 ? 'pop' : 'bad'); if (++k >= N) end(score()); else setTimeout(show, 350); }; }; show();
    }
  });
}
