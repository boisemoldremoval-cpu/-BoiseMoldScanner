// Screens and game flow. Rules live in sim.js, content in data.js, the 3D town in town.js.
import { CAREERS, CARDS, HEROES, MENTOR, PLACES, GOALS, CHECKED } from './data.js';
import * as S from './sim.js';
import { createTown, SPOTS, HOUSES } from './town.js';
import { play } from './mini.js';
import { loadPack, url } from './assets.js';
import * as snd from './sound.js';
const { sfx } = snd, $ = q => document.querySelector(q), money = S.money, wait = ms => new Promise(r => setTimeout(r, ms));
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const P = { phone: 'M7 3h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4c0 2-2 3-4 3C10 21 4 13 4 7c0-2 1-4 3-4Z', tool: 'M21 6l-4 4-3-3 4-4a6 6 0 0 0-8 7L3 17l4 4 7-7a6 6 0 0 0 7-8Z', book: 'M4 4h7l1 1 1-1h7v15h-7l-1 1-1-1H4ZM12 6v12', bulb: 'M12 2a7 7 0 0 0-4 13v3h8v-3a7 7 0 0 0-4-13ZM9 20h6v2H9Z', home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3Z', paper: 'M5 2h10l4 4v16H5ZM8 10h8M8 14h8M8 18h5', coin: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z', shield: 'M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5Z', horn: 'M3 9v6h4l9 5V4L7 9ZM19 8c2 2 2 6 0 8', x: 'M5 5l14 14M19 5L5 19', gear: 'M4 6h16M4 12h16M4 18h16' };
const ico = (n, c = 'currentColor') => { const line = ['x', 'gear'].includes(n); return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}" fill="${line ? 'none' : c}" stroke="${line ? 'currentColor' : n === 'paper' || n === 'book' ? '#ffffffcc' : c}" stroke-width="${line ? 3.4 : 1.4}" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };
const HUES = { state: '#7a5cff', bank: '#e29a0c', insure: '#2f7de1', ads: '#f26b3a', supply: '#1f9d62', hq: '#d8372e' };
const star = f => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.1.9-5.200 5 1.300 7.100L12 17.900l-6.300 3.500L7 14.300l-5.200-5 7.100-.9Z" fill="${f ? '#ffc53d' : '#8a86a866'}"/></svg>`;
const face = c => url(`assets/face/${c}.webp`);

let s = null, town = null, busy = false, ck = null;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const save = () => s && store.set('shingle.save', s);
const level = () => !s ? 0 : s.rev > 45000 ? 3 : s.rev > 20000 ? 2 : s.rev > 6000 ? 1 : 0;

// ---------- small pieces ----------
function toast(t, good) { const d = document.createElement('div'); d.textContent = t; if (good) d.className = 'good'; $('#toasts').append(d); setTimeout(() => d.remove(), 3200); while ($('#toasts').children.length > 2) $('#toasts').firstChild.remove(); }
const wide = () => innerWidth >= 900;
function open(html, { tall = false, lock = false } = {}) { const e = $('#sheet'); e.innerHTML = html; e.className = 'on' + (tall ? ' tall' : ''); e.scrollTop = 0; e.dataset.lock = lock ? 1 : ''; aim(e); e.querySelectorAll('.x').forEach(b => b.onclick = () => { sfx('close'); close(); }); $('#dock').hidden = true; tagsDirty = true; }
// Slide the view so the character stays in the part of the screen the panel leaves free
function aim(e) { document.body.classList.add('panel'); if (!town) return; const H = innerHeight, top = s && !$('#hud').hidden ? 80 : 0, mid = (top + H - e.offsetHeight) / 2; town.setSheet(wide() ? 0 : (H / 2 - mid) / (H / 2), wide() ? .28 : 0); }
function close() { document.body.classList.remove('panel'); $('#sheet').className = ''; town.setSheet(0, 0); $('#dock').hidden = !s; tagsDirty = true; }
const head = (t, p = '') => `<div class="top"><h2>${t}${p ? `<p style="font:600 15px/1.4 Nunito">${p}</p>` : ''}</h2><button class="x" aria-label="Close">${ico('x')}</button></div>`;
const tip = t => `<div class="tip"><img src="${face(MENTOR.c)}" alt="Mack"><span>${t}</span></div>`;
const learnBox = id => { const c = CARDS[id]; return `<div class="learn"><h3>${c.t}</h3><p>${c.b}</p>${c.s ? `<a href="${c.s[1]}" target="_blank" rel="noopener">${c.s[0]}</a>` : ''}</div>`; };
const on = (q, f) => document.querySelectorAll(q).forEach(b => b.addEventListener('click', e => { sfx('tap'); f(b, e); }));
const ask = (html, sel, opt = {}) => new Promise(r => { open(html, { lock: true, ...opt }); on(sel, b => r(b.dataset.v ?? true)); });

function hud() {
  if (!s) return; const g = S.goal(s), total = S.maxDays(s);
  $('#hud').hidden = false; $('#hud').innerHTML = `<div class="bar"><div><div class="num cash ${s.cash < 0 ? 'neg' : ''}">${money(s.cash)}</div><small>${s.taxJar ? money(s.taxJar) + ' in tax jar' : 'in the bank'}</small></div><div class="mid"><small>Week ${Math.min(s.week, 52)} of 52</small><div class="days" aria-label="${s.days} work days left">${Array.from({ length: Math.max(total, s.days) }, (_, i) => `<i class="${i < s.days ? 'on' : ''}"></i>`).join('')}</div></div><div class="rate"><div class="st"><b>${s.rep.toFixed(1)}</b>${star(1)}</div><small>${s.done ? s.done + (s.done > 1 ? ' jobs' : ' job') : 'New'}</small></div><button class="gear" id="menu" aria-label="Menu">${ico('gear')}</button></div>` + (g ? `<button class="goal-strip" id="goal"><img src="${face(MENTOR.c)}" alt=""><div><b>${g.t}</b><span>${g.d}</span></div></button>` : '');
  $('#dock').innerHTML = [['phone', 'Calls', s.leads.length], ['tool', 'Jobs', s.jobs.length], ['book', 'Books', 0], ['bulb', 'Playbook', 0]].map(([i, n, c]) => `<button data-d="${i}">${ico(i)}${n}${c ? `<em>${c}</em>` : ''}</button>`).join('') + `<button class="end" data-d="end">End week</button>`;
  $('#menu').onclick = () => { if (!busy) { sfx('open'); menu(); } }; if (g) $('#goal').onclick = () => { if (busy) return; sfx('tap'); if (g.at) visit(g.at); else if (g.id === 'job1' || g.id === 'five' || g.id === 'big') s.jobs.length ? jobs() : calls(); else books(); };
  on('#dock button', b => { if (!busy) ({ phone: calls, tool: jobs, book: books, bulb: playbook, end: endWeek })[b.dataset.d](); }); tagsDirty = true; save();
}

// ---------- labels over the town ----------
let tagsDirty = true, tags = [];
function buildTags() {
  tagsDirty = false; const box = $('#tags'); box.innerHTML = ''; tags = []; if (!s || $('#sheet').classList.contains('on') || $('#stage').classList.contains('on')) return;
  const add = (cls, html, x, y, z, f, label) => { const b = document.createElement('button'); b.className = 'tag ' + cls; b.innerHTML = html; if (label) b.setAttribute('aria-label', label); b.onclick = () => { if (!busy) { sfx('tap'); f(); } }; box.append(b); tags.push({ b, x, y, z }); };
  const g = S.goal(s); for (const [k, p] of Object.entries(PLACES)) add(g?.at === k ? 'goal' : '', ico(p.icon, HUES[k]) + p.n, SPOTS[k].x, k === 'hq' ? 2.1 : 2.55, SPOTS[k].z, () => visit(k));
  for (const L of s.leads) { const h = HOUSES[L.house]; add('ring', ico('phone', '#2b2747'), h.x, 2.1, h.z, () => quote(L), 'Call from ' + L.name); }
  for (const J of s.jobs) { const h = HOUSES[J.house]; add('work', ico('tool'), h.x, 2.1, h.z, () => jobs(), 'Job for ' + J.name); }
}
function moveTags() { if (tagsDirty) buildTags(); for (const t of tags) { const [x, y, v] = town.project(t.x, t.y, t.z); const w = t.w ??= t.b.offsetWidth; t.b.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(y - 22).toFixed(1)}px)`; t.b.style.visibility = v && y > 120 && y < innerHeight - 90 ? '' : 'hidden'; } }

// ---------- start ----------
function title() {
  s = null; $('#hud').hidden = $('#dock').hidden = true; const old = store.get('shingle.save');
  town.setSign('Hang Your Shingle'); town.park(); town.focus(3.1, -.5, 11); open(`<div class="start"><h1>Hang Your Shingle</h1><p class="lead">Pick a career, start a company from nothing, and try to make it through the first year. The paperwork, prices and problems are based on real ones.</p>${old && !old.over ? `<button class="btn wide" id="cont">Continue: ${esc(old.name)}, week ${old.week}</button><button class="btn wide alt" id="new">Start a new company</button>` : '<button class="btn wide" id="new">Start a company</button>'}</div>`, { lock: true });
  on('#new', pickCareer); on('#cont', () => { s = old; begin(false); });
}
function pickCareer() {
  open(`<div class="start"><div class="top"><h2>What will you build?</h2></div>${CAREERS.map(c => `<button class="career" data-c="${c.id}" style="--c:color-mix(in srgb,${c.hue},#1c1638 32%)"><img src="${face('car-' + c.car)}" alt=""><div><h3>${c.name}</h3><p>${c.pitch}</p><small>${c.level}. You start with ${money(c.cash)}</small></div></button>`).join('')}</div>`, { tall: true, lock: true });
  on('.career', b => setup(b.dataset.c));
}
const IDEAS = { remodel: ['Level Best', 'Square Deal Builds', 'Second Coat'], mold: ['Spore Losers', 'Dry Humor', 'Clear Air Co.'], clean: ['Dust Bunnies', 'Mop Stars', 'Good Riddance'], lawn: ['Lawn Order', 'Grass Act', 'Mow Money'], food: ['Lettuce Eat', 'Rolling Scones', 'Wrap Battle'], web: ['Pixel Perfect', 'Site Unseen', 'Tab Hoarders'] };
function setup(id) {
  const c = CAREERS.find(x => x.id === id); let hero = HEROES[0], n = 0;
  open(`<div class="top"><h2>${c.name}</h2></div><label for="co">Company name</label><div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px"><input type="text" id="co" maxlength="22" value="${IDEAS[id][0]}" autocomplete="off"><button class="btn alt" id="idea">New idea</button></div><label>Who’s the boss?</label><div class="heroes">${HEROES.map((h, i) => `<button data-h="${h}" class="${i ? '' : 'on'}" aria-label="Character ${i + 1}"><img src="${face(h)}" alt=""></button>`).join('')}</div><button class="btn wide" id="go" style="margin-top:18px">Open for business</button><button class="btn wide alt" id="back">Pick a different career</button>`, { tall: true, lock: true });
  const show = () => town.setSign($('#co').value.trim() || c.short); show(); $('#co').oninput = show;
  on('#idea', () => { $('#co').value = IDEAS[id][++n % 3]; show(); }); on('.heroes button', b => { hero = b.dataset.h; document.querySelectorAll('.heroes button').forEach(x => x.classList.toggle('on', x === b)); });
  on('#back', pickCareer); on('#go', () => { s = S.newGame({ career: id, name: $('#co').value.trim() || IDEAS[id][0], hero, owner: 'You' }); begin(true); });
}
async function begin(fresh) {
  const c = S.career(s); busy = true; close(); $('#dock').hidden = true; await town.setOwner({ hero: s.hero, car: c.car, hue: c.hue, name: s.name }); town.setLevel(level()); town.season(S.month(s)); town.home(); ck = store.get('shingle.ck');
  if (fresh) { store.set('shingle.ck', s); ck = s; town.focus(2.2, .2, 8); await wait(500); town.cheer(); await ask(`<div class="story"><img src="${face(MENTOR.c)}" alt=""><h2>Mack, retired contractor</h2></div><p class="say">“So you quit your job. Bold! I ran my own shop for 31 years and made every mistake there is. Follow my list up top and you’ll make fewer.”</p><p>Each week you have five work days. Spend them on jobs, errands and getting the word out. Every week you also need ${money(S.DRAW)} to live on. Run out of money and it’s over.</p><button class="btn wide" id="ok">Let’s go</button>`, '#ok'); close(); town.home(); }
  busy = false; hud(); $('#dock').hidden = false;
}

// ---------- calls and quotes ----------
function calls() {
  open(head('Calls', s.leads.length ? 'People wait about two weeks, then hire someone else.' : '') + (s.leads.length ? s.leads.map(L => `<div class="item pic"><img src="${face(L.who)}" alt=""><div><b>${L.n}</b><p>${esc(L.name)}${L.sub ? ', subcontract work' : ''}. ${L.ttl < 2 ? 'Last chance this week' : 'New'}</p></div><button class="btn" data-q="${L.id}">Quote</button></div>`).join('') : `<p>No one is calling yet.</p>${tip('A quiet phone is a marketing problem. Visit the ad shop. Flyers and breakfast meetings bring work fast.')}<button class="btn wide" id="ads">Go to the ad shop</button>`));
  sfx('open'); on('[data-q]', b => quote(s.leads.find(l => l.id == b.dataset.q))); on('#ads', () => visit('ads'));
}
function quote(L) {
  const h = HOUSES[L.house]; town.focus(h.x, h.z, 10); let price = L.sub ? L.fair : Math.round(L.fair * .95 / 10) * 10, dep = 0, paper = false; const lo = Math.max(50, Math.round(L.fair * .55 / 10) * 10), hi = Math.round(L.fair * 1.6 / 10) * 10, bills = S.weeklyBills(s).reduce((a, b) => a + b[1], 0) / S.maxDays(s);
  open(head(L.n) + `<div class="item pic" style="border:0;padding-top:0"><img src="${face(L.who)}" alt=""><div><b>${esc(L.name)}</b><p>“${L.ask}”</p></div></div><div class="facts"><div><span class="num">${money(L.m)}</span><small>materials you buy</small></div><div><span class="num">${L.d} ${L.d > 1 ? 'days' : 'day'}</span><small>of your time</small></div><div><span class="num">${money(bills)}</span><small>your bills per work day</small></div></div>
  <div class="price"><div><small>${L.sub ? 'They pay' : 'Your price'}</small><div class="num" id="pr"></div></div><div class="odds" id="od"></div></div>${L.sub ? '' : `<input type="range" id="price" min="${lo}" max="${hi}" step="10" value="${price}" aria-label="Your price">`}<p id="keep"></p>
  ${L.sub ? tip('No advertising and no haggling. But the money comes about a month after you finish, so keep cash on hand.') : `<label>Deposit before you start</label><div class="seg" id="dep"><button data-v="0" class="on">None</button><button data-v=".3">30%</button><button data-v=".5">50%</button></div><label class="tick"><input type="checkbox" id="paper">Put it in a written contract</label>`}<div id="warn"></div><button class="btn wide" id="send">${L.sub ? 'Take the job' : 'Send quote'}</button>`, { tall: true });
  const draw = () => { const c = S.chance(s, L, price, dep, paper), keep = price - L.m; $('#pr').textContent = money(price); const o = $('#od'); [o.textContent, o.style.background] = L.sub ? ['Yours if you want it', '#14774a'] : c > .72 ? ['Likely yes', '#14774a'] : c > .42 ? ['Could go either way', '#8a5a00'] : c > .18 ? ['Long shot', '#b84318'] : ['They’ll laugh', '#a3231b']; $('#keep').innerHTML = `You keep <b class="${keep / L.d < bills ? 'neg' : 'pos'}">${money(keep)}</b> after materials, or ${money(keep / L.d)} a day. That’s a ${Math.round(keep / price * 100)}% margin.`;
    $('#warn').innerHTML = S.needsReg(s, price) ? tip('This is $2,000 or more, so it needs contractor registration. Many customers check. The State Office can set you up.') : L.sub && !s.flags.gl ? tip('They’ll ask for an insurance certificate, and you don’t have one yet.') : keep / L.d < bills ? tip('That won’t cover your bills for the days it takes. Charge more, or let it go.') : ''; };
  draw(); if (!L.sub) { $('#price').oninput = e => { price = +e.target.value; draw(); }; on('#dep button', b => { dep = +b.dataset.v; document.querySelectorAll('#dep button').forEach(x => x.classList.toggle('on', x === b)); draw(); }); $('#paper').onchange = e => { paper = e.target.checked; sfx('switch'); draw(); }; }
  on('#send', async () => { const r = S.quote(s, L.id, price, dep, paper); if (!r) return close();
    const say = r.won ? (r.L.sub ? '“Good. Don’t be late.”' : ['“You’re hired!”', '“Deal. When can you start?”', '“Finally, someone who calls back.”'][s.won % 3]) : { price: '“That’s more than I wanted to spend. Thanks, though.”', rick: '“I went with Lowest Bidder. He was so much cheaper!”', reg: '“I looked you up with the state and you’re not registered. Sorry.”', coi: '“No insurance certificate, no job.”' }[r.why];
    sfx(r.won ? 'good' : 'bad'); if (r.up) { town.burst({ x: h.x, y: 1.6, z: h.z, clone() { return this; } }, 14); sfx('coin'); }
    open(`<div class="story" style="${r.won ? '' : 'background:#d9d3ea'}"><img src="${face(L.who)}" alt=""><h2>${r.won ? 'You got the job' : 'Not this time'}</h2></div><p class="say">${say}</p>${r.up ? `<div class="chips"><span class="up">+${money(r.up)} deposit</span></div>` : ''}${r.won && !r.L.paper && !r.L.sub ? tip('Nothing in writing, huh? I’ve got a drawer full of those stories.') : ''}<button class="btn wide" id="ok">${r.won ? 'See my jobs' : 'On to the next'}</button>`); hud(); $('#dock').hidden = true; if (S.checkGoals(s).length) hud(); on('#ok', () => r.won ? jobs() : (close(), town.home())); });
}

// ---------- jobs ----------
function jobs() {
  open(head('Jobs', `${s.days} work ${s.days === 1 ? 'day' : 'days'} left this week`) + (s.jobs.length ? s.jobs.map(J => `<div class="item pic"><img src="${face(J.who)}" alt=""><div><b>${J.n}</b><p>${esc(J.name)}, ${money(J.price)}. ${J.left} ${J.left > 1 ? 'days' : 'day'} left${J.started ? '' : `, ${money(J.m)} in materials`}. ${s.week > J.due ? '<b class="neg">Late</b>' : 'Due by week ' + J.due}</p></div><button class="btn" data-j="${J.id}" ${s.days ? '' : 'disabled'}>Work</button></div>`).join('') + (s.days ? '' : tip('You’re out of days. End the week to get more.')) : '<p>No jobs lined up. Send some quotes first.</p><button class="btn wide" id="c">See who’s calling</button>'));
  sfx('open'); on('#c', calls); on('[data-j]', b => work(s.jobs.find(j => j.id == b.dataset.j)));
}
const ANIM = { scrub: 'interact-right', nail: 'attack-melee-right', spot: 'crouch', order: 'holding-both' };
async function work(J) {
  if (busy) return; busy = true; close(); $('#dock').hidden = true; await town.goHouse(J.house); town.work(J.house, true, ANIM[J.g]);
  const st = $('#stage'); st.innerHTML = ''; st.classList.add('on'); aim(st); tagsDirty = true; const score = await play(J.g, s.career, st, { easy: !!s.flags.tools }); st.classList.remove('on');
  const r = S.workJob(s, J.id, score); town.work(J.house, false); const good = score > .62; town.cheer(good); sfx(r.finished ? (r.stars > 3 ? 'win' : 'bad') : 'good'); if (r.paid) setTimeout(() => sfx('coin'), 350);
  const up = town.setLevel(level()); hud(); $('#dock').hidden = true;
  if (!r.finished) await ask(`<h2>Good progress</h2><p class="say" style="margin-top:8px">${r.n} ${r.n > 1 ? 'days' : 'day'} done, ${J.left} to go. ${s.days ? '' : 'You’re out of days this week.'}</p>${r.mats ? `<div class="chips"><span class="dn">−${money(r.mats)} materials</span></div>` : ''}<button class="btn wide" id="ok">Pack up the truck</button>`, '#ok');
  else {
    const rev = r.stars === 5 ? 'Showed up, did it right, cleaned up after. Ten out of ten.' : r.stars === 4 ? 'Good work. I’d call again.' : r.stars === 3 ? 'It’s fine. It’s mostly straight.' : 'I’ve seen better work from my nephew. He’s nine.';
    await ask(`<div class="stars" aria-label="${r.stars} stars">${[1, 2, 3, 4, 5].map(i => star(i <= r.stars)).join('')}</div><p class="say" style="text-align:center">“${rev}”${r.late ? ' “Late, though.”' : ''}</p><div class="sum"><span>Price</span><span>${money(J.price)}</span></div><div class="sum"><span>Materials</span><span>−${money(J.m)}</span></div>${r.dispute ? `<div class="sum neg"><span>${esc(J.name)} says that wasn’t the deal. There’s no contract.</span><span>−${money(r.dispute)}</span></div>` : ''}<div class="sum tot"><span>You made</span><span class="${r.profit < 0 ? 'neg' : 'pos'}">${money(r.profit)}</span></div><div class="chips">${r.paid ? `<span class="up">${money(r.paid)} paid today</span>` : ''}${r.jar ? `<span>${money(r.jar)} to tax jar</span>` : ''}${r.note.includes('net30') ? `<span class="dn">${money(r.bal)} due in about a month</span>` : ''}${r.note.includes('late') ? `<span class="dn">${money(r.bal)} invoiced, not paid yet</span>` : ''}${r.note.includes('referral') ? '<span class="up">They told a friend</span>' : ''}</div>${r.dispute ? learnBox('contract') : ''}<button class="btn wide" id="ok">Nice</button>`, '#ok'); }
  close(); if (up) { town.focus(2.1, -.6, 9); toast('Your shop just got bigger!', true); sfx('win'); await wait(1500); } town.home(); busy = false; goals(); hud(); $('#dock').hidden = false;
}
function goals() { const g = S.checkGoals(s); if (g.length) { toast('Done: ' + g.at(-1).t, true); sfx('win'); town.burstAt(); } return g.length; }

// ---------- places ----------
async function visit(k) { if (busy) return; busy = true; close(); $('#dock').hidden = true; tagsDirty = true; if (k === 'hq') { town.focus(2.1, -.4, 9); } else await town.goPlace(k); busy = false; place(k); }
function place(k, msg) {
  const F = s.flags, c = S.career(s), rows = [], add = (t, d, id, label, o = {}) => rows.push(`<div class="item"><div><b>${t}</b><p>${d}</p></div>${o.done ? `<span class="ok-line">${o.done}</span>` : `<button class="btn ${o.alt ? 'alt' : ''}" data-a="${id}" ${o.v != null ? `data-v="${o.v}"` : ''} ${o.off || (S.ACT_CASH[id] && s.cash < S.ACT_CASH[id]) || (o.day && !s.days) ? 'disabled' : ''}>${label}</button>`}</div>`); let extra = '', note = '';
  if (k === 'state') {
    if (!s.structure) { add('Sole proprietor', 'The simplest way to start. It’s just you, and so is the risk.', 'sole', 'Free'); add('LLC', 'A separate legal company. It helps protect your own savings.', 'llc', '$100'); }
    else add(s.structure === 'llc' ? 'LLC' : 'Sole proprietor', s.structure === 'llc' ? 'Your company is on file with the state.' : 'You and the business are the same thing in the eyes of the law.', '', '', { done: 'Set up' }), s.structure === 'sole' && add('Switch to an LLC', 'It’s never too late to add some protection.', 'llc', '$100', { alt: true });
    add('Tax ID (EIN)', 'You need it for a business bank account and for hiring. The IRS gives it out free.', 'ein', 'Free', { done: F.ein && 'Got it' });
    if (s.reqs.includes('register')) add('Contractor registration', F.gl || F.register ? 'Needed for construction jobs of $2,000 or more. Good for two years.' : 'Needed for jobs of $2,000 or more. Get liability insurance first.', 'register', '$120', { done: F.register && 'Registered', off: !F.gl });
    if (s.reqs.includes('food')) add('Mobile food license', 'Plan review, a license and an inspection. It takes a day.', 'food', '$200', { done: F.food && 'Licensed', day: 1 });
    if (s.structure === 'llc' && s.week >= 40) add('Annual report', 'A short form that keeps your LLC active.', 'annual', 'Free', { done: F.annual && 'Filed' });
  } else if (k === 'bank') {
    add('Business account', F.ein ? 'It keeps your money and the company’s money apart. Free to open.' : 'Bring a tax ID (EIN) from the State Office first.', 'bank', 'Open', { done: F.bank && 'Open', off: !F.ein });
    extra = `<div class="item" style="display:block"><b>Tax jar</b><p>Set aside part of every payment for taxes. You have ${money(s.taxJar)} saved.</p><div class="seg" style="margin-top:9px">${[0, .15, .22, .3].map(v => `<button data-a="tax" data-v="${v}" class="${s.taxRate === v ? 'on' : ''}" ${F.bank ? '' : 'disabled'}>${v ? v * 100 + '%' : 'None'}</button>`).join('')}</div></div>`;
    s.loan > 0 ? add('Your loan', `You owe ${money(s.loan)}, paid at $53 a week.`, 'payloan', 'Pay it off', { alt: true, off: s.cash < 100 }) : add('$5,000 loan', F.bank ? 'You pay back $53 a week for two years, $5,520 in all.' : 'Open an account first.', 'loan', 'Borrow', { alt: true, off: !F.bank });
  } else if (k === 'insure') {
    F.gl ? add('General liability', `${money(c.gl)} a month. You’re covered if something goes wrong.`, 'nogl', 'Cancel', { alt: true }) : add('General liability', `${money(c.gl)} a month. It pays when your work breaks something or hurts someone.`, 'gl', 'Get covered');
    add('Workers’ comp', 'Required once you have an employee. About $28 a week for each helper.', 'comp', 'Get covered', { done: F.comp && 'Active' });
  } else if (k === 'ads') {
    note = `Right now you can expect about ${S.leadRate(s).toFixed(1)} calls a week.`;
    add('Business profile', 'Free, and it’s how most people will find you. Takes a day.', 'profile', '1 day', { done: F.profile && 'Live', day: 1 }); add('Flyers', 'Brings extra calls for three weeks. Takes a day of walking.', 'flyers', '$60', { day: 1, done: s.flyers && 'Out now' }); add('Breakfast networking', 'Meet people who send you work for five weeks. Takes a morning.', 'network', '$25', { day: 1, done: s.network && 'Working' }); add('Website', 'Brings a few more calls every week, for good.', 'site', '$400', { done: F.site && 'Live' }); add('Yard signs', 'Every job advertises the next one.', 'signs', '$120', { done: F.signs && 'Up' }); if (s.done > 2) add('Ask for reviews', 'Call happy customers and ask for an honest review.', 'askrev', '1 day', { day: 1, done: s.flags.askWeek && s.week - s.flags.askWeek < 8 && 'Asked' });
    extra = `<div class="item" style="display:block"><b>Search ads</b><p>In your trade a call costs about ${money(c.cpl)}, and not every call becomes a job.</p><div class="seg" style="margin-top:9px">${[0, 75, 150, 300].map(v => `<button data-a="ads" data-v="${v}" class="${s.ads === v ? 'on' : ''}">${v ? '$' + v : 'Off'}</button>`).join('')}</div></div>`;
  } else if (k === 'supply') { add(s.career === 'web' ? 'A faster computer and software' : 'Better tools', 'Mini-games get easier, and longer jobs take one day less.', 'tools', '$1,200', { done: F.tools && 'Yours' }); add('Invoicing app', '$9 a week. Bills go out right away, so fewer people pay late.', 'soft', 'Get it', { done: F.soft && 'Running' }); }
  if (k === 'supply' || k === 'hq') { add('Hire a helper', `Adds four work days a week. Costs $790 a week with payroll tax.${F.ein ? (F.comp ? '' : ' You’ll need workers’ comp.') : ' You need an EIN first.'}`, 'hire', 'Hire', { off: !F.ein || s.crew > 2 }); if (s.crew) add('Let a helper go', `You have ${s.crew} on the crew.`, 'fire', 'Let go', { alt: true }); }
  if (k === 'hq') { note = `${s.name}, ${['a small start', 'a real office', 'a proper storefront', 'headquarters'][level()]}. The shop grows as you earn.`; add('Go over the books', 'Bills, taxes, and who owes you.', '_books', 'Open', { alt: true }); }
  open(head(PLACES[k].n, esc(note)) + (msg ? tip(esc(msg)) : '') + rows.join('') + extra + '<button class="btn wide alt" id="leave">Head out</button>', { tall: rows.length > 3 }); if (!msg) sfx('open');
  on('#leave', () => { close(); town.home(); });
  on('[data-a]', b => { const a = b.dataset.a; if (a === '_books') return books(); const known = s.cards.length, m = S.act(s, a, b.dataset.v != null ? +b.dataset.v : undefined); if (!m) return; const spent = S.ACT_CASH[a]; sfx(spent ? 'coin' : a === 'hire' || a === 'gl' ? 'good' : 'switch'); if (a !== 'fire' && a !== 'nogl') town.cheer(true); const fresh = s.cards.length > known ? s.cards.at(-1) : null; goals(); hud(); $('#dock').hidden = true; place(k, m); if (fresh) { document.querySelector('.tip').insertAdjacentHTML('afterend', learnBox(fresh)); } });
}

// ---------- books and playbook ----------
function chart(h) { const W = 320, H = 100, lo = Math.min(0, ...h), hi = Math.max(1000, ...h), y = v => H - 6 - (v - lo) / (hi - lo) * (H - 12), x = i => h.length < 2 ? 0 : i / (h.length - 1) * W, p = h.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' '); return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Cash by week"><polygon points="0,${y(0)} ${p} ${W},${y(0)}" fill="#d5f3e3"/><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="#2b2747" stroke-width="1.5" vector-effect="non-scaling-stroke"/><polyline points="${p}" fill="none" stroke="#1f9d62" stroke-width="4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg></div>`; }
function books() {
  const b = S.weeklyBills(s), tot = b.reduce((a, x) => a + x[1], 0), est = Math.max(0, s.qProfit * S.TAX), next = [15, 24, 37, 52].find(w => w >= s.week) || 52, wk = s.cash / tot;
  open(head('The books', `Cash since week 1. It would last about ${Math.max(0, Math.floor(wk))} ${Math.floor(wk) === 1 ? 'week' : 'weeks'} with no new work.`) + chart(s.hist) + `<h3>Bills each week</h3>${b.map(x => `<div class="sum"><span>${x[0]}</span><span>${money(x[1])}</span></div>`).join('')}<div class="sum tot"><span>Total</span><span>${money(tot)}</span></div><h3 style="margin-top:18px">Who owes you</h3>${s.invoices.length ? s.invoices.map(i => `<div class="sum"><span>${esc(i.who)}, about ${i.wk} ${i.wk > 1 ? 'weeks' : 'week'}</span><span>${money(i.amt)}</span></div>`).join('') : '<p>Nobody. Enjoy it.</p>'}<h3 style="margin-top:18px">Next tax bill, week ${next}</h3><div class="sum"><span>You’d owe about</span><span>${money(est)}</span></div><div class="sum"><span>In your tax jar</span><span class="${s.taxJar < est ? 'neg' : 'pos'}">${money(s.taxJar)}</span></div>${s.taxOwed > 0 ? `<div class="sum neg"><span>Still owed to the IRS</span><span>${money(s.taxOwed)}</span></div>` : ''}${tip('The game uses a flat 22% to keep it simple. Your real rate depends on your whole tax return.')}`, { tall: true }); sfx('open');
}
function playbook() { const n = Object.keys(CARDS).length; open(head('Playbook', `${s.cards.length} of ${n} lessons found`) + (s.cards.length ? [...s.cards].reverse().map(learnBox).join('') : '<p>Lessons land here as you play. Each one is something real owners learn, often the hard way.</p>') + `<p style="font-size:14px;color:var(--soft)">Rules and prices use Idaho as the example and were looked up in ${CHECKED}. Other states differ, and rules change. This is a game, not legal or tax advice.</p>`, { tall: true }); sfx('open'); }
function menu() { open(head('Menu') + `<button class="btn wide alt" id="snd">Sound is ${snd.on ? 'on' : 'off'}</button><button class="btn wide alt" id="re">Start over</button><claude-share></claude-share><p style="font-size:14px;color:var(--soft);margin-top:16px">Your game saves on this device. Models and sounds by Kenney (kenney.nl), free to use under CC0. 3D by three.js.</p>`); on('#snd', b => { b.textContent = `Sound is ${snd.toggle() ? 'on' : 'off'}`; }); let sure = false; on('#re', b => { if (!sure) { sure = true; b.textContent = 'Tap again to close this company'; return; } store.set('shingle.save', null); title(); }); }

// ---------- end of the week ----------
async function endWeek() {
  if (busy) return; busy = true; $('#dock').hidden = true;
  if (s.days >= 3 && s.jobs.length && !(await ask(`<h2>You still have ${s.days} days</h2><p class="say" style="margin-top:8px">There’s work waiting. End the week anyway?</p><button class="btn wide" id="stay" data-v="">Keep working</button><button class="btn wide alt" id="end" data-v="1">End the week</button>`, '#stay,#end'))) { close(); busy = false; return; }
  const R = S.endWeek(s), inn = R.paid.reduce((a, p) => a + p[1], 0), out = R.bills.reduce((a, b) => a + b[1], 0); town.season(S.month(s)); town.park(); town.home(); sfx('coin'); hud(); $('#dock').hidden = true;
  const tax = t => t ? `<div class="learn" style="background:#fff3d1"><h3>${t.when} tax bill: ${money(t.due)}</h3><p>${t.due ? `That’s 22% of your ${money(t.profit)} profit since the last one. ${t.jar ? `Your tax jar covered ${money(t.jar)}.` : 'You had nothing set aside.'} ${t.can ? `${money(t.can)} came out of the bank.` : ''} ${t.plan ? `You couldn’t pay it all, so ${money(t.plan)} went on a payment plan with a penalty.` : ''}` : 'No profit, so there’s no tax this time.'}</p></div>` : '';
  await ask(`<div class="top"><h2>Week ${R.week} is done</h2></div>${R.paid.map(p => `<div class="sum pos"><span>${esc(p[0])} paid you</span><span>+${money(p[1])}</span></div>`).join('')}${R.bills.map(b => `<div class="sum"><span>${b[0]}</span><span>−${money(b[1])}</span></div>`).join('')}<div class="sum tot"><span>In the bank</span><span class="${s.cash < 0 ? 'neg' : ''}">${money(s.cash)}</span></div>${tax(R.tax)}${R.news.map(n => tip(esc(n))).join('')}${R.expired ? tip(`${R.expired === 1 ? 'One caller' : R.expired + ' callers'} gave up waiting and hired someone else.`) : ''}${s.cash < 0 && !s.over ? tip(`You’re in the red. ${s.red >= 2 ? 'One or two more weeks like this and it’s over.' : 'Collect what you’re owed, take quick jobs, or see the bank.'}`) : ''}<button class="btn wide" id="ok">${s.over ? 'See how you did' : 'Start week ' + s.week}</button>`, '#ok', { tall: true });
  close(); if (s.over) return finish(R); if (s.week % 13 === 1) { store.set('shingle.ck', s); ck = JSON.parse(JSON.stringify(s)); toast('Quarter saved'); }
  const ev = S.rollEvent(s); if (ev) await story(ev); busy = false; goals(); hud(); $('#dock').hidden = false;
}
async function story(ev) {
  sfx('ring'); town.visitor(ev.who[0]); const i = +await ask(`<div class="story"><img src="${face(ev.who[0])}" alt=""><h2>${ev.who[1]}</h2></div><p class="say">${ev.t}</p>${ev.o.map((o, i) => `<button class="opt" data-v="${i}">${o.l}</button>`).join('')}`, '.opt');
  const r = S.choose(s, ev, i), bad = r.cash < 0 || r.rep < 0; sfx(bad ? 'bad' : 'good'); town.cheer(!bad); town.react(!bad); hud(); $('#dock').hidden = true;
  await ask(`<div class="story" style="${bad ? 'background:#d9d3ea' : ''}"><img src="${face(ev.who[0])}" alt=""><h2>${ev.o[i].l}</h2></div><p class="say">${r.text} ${r.note}</p><div class="chips">${r.cash ? `<span class="${r.cash > 0 ? 'up' : 'dn'}">${r.cash > 0 ? '+' : ''}${money(r.cash)}</span>` : ''}${r.rep ? `<span class="${r.rep > 0 ? 'up' : 'dn'}">${r.rep > 0 ? 'Reputation up' : 'Reputation down'}</span>` : ''}${r.days ? `<span class="dn">${-r.days} ${r.days < -1 ? 'days' : 'day'} gone</span>` : ''}${r.leads ? `<span class="up">${r.leads} new ${r.leads > 1 ? 'calls' : 'call'}</span>` : ''}</div>${r.cards.map(learnBox).join('')}<button class="btn wide" id="ok">Got it</button>`, '#ok'); close(); town.leave(); town.home();
}
function finish(R) {
  save(); const g = S.grade(s), broke = s.over === 'broke', c = S.career(s); $('#hud').hidden = $('#dock').hidden = true; town.park(); town.focus(2.7, -.3, 9); town.cheer(!broke); sfx(broke ? 'bad' : 'win'); const why = [];
  if (!s.flags.gl) why.push('gl'); if (s.taxOwed > 0 || !s.taxRate) why.push('taxes'); if (!s.flags.profile) why.push('ads'); if (s.lost > s.won) why.push('margin'); why.push('cashflow', 'odds');
  open(`<div class="start"><h1>${broke ? 'Out of cash' : 'You made it a year'}</h1><p class="lead">${broke ? `${esc(s.name)} closed in week ${s.week}. It happens to good people. Most owners who make it have a story like this one.` : `${esc(s.name)} is still standing. About one in five new businesses can’t say that.`}${R?.dissolved ? ' One thing, though: you never filed the free annual report, so the state is dissolving your LLC.' : ''}</p><div class="facts"><div><span class="num">${g.g}</span><small>your grade</small></div><div><span class="num">${s.done}</span><small>jobs finished</small></div><div><span class="num">${s.rep.toFixed(1)}</span><small>star rating</small></div></div>${chart(s.hist)}<div class="sum"><span>Customers paid you</span><span>${money(s.rev)}</span></div><div class="sum"><span>Business costs</span><span>−${money(s.cost)}</span></div><div class="sum"><span>Taxes paid</span><span>−${money(s.taxPaid || 0)}</span></div><div class="sum"><span>You paid yourself</span><span>${money(s.drawTotal)}</span></div><div class="sum tot"><span>Company is worth</span><span class="${g.net < 0 ? 'neg' : 'pos'}">${money(g.net)}</span></div>
  <h3 style="margin:20px 0 4px;font-size:22px">${broke ? 'What to try next time' : 'What mattered most'}</h3>${[...new Set(why)].slice(0, 3).map(learnBox).join('')}<h3 style="margin:20px 0 4px;font-size:22px">Starting one for real?</h3>${['Pick a structure and register it with your state', 'Get a free EIN from irs.gov', 'Open a separate business bank account', 'Get liability insurance quotes for your trade', c.reqs.length ? 'Check the license or registration your trade needs' : 'Ask your city and state whether your trade needs a license', 'Save for taxes from the very first payment', 'Find your local Small Business Development Center. Its advice is free'].map(t => `<div class="sum"><span>${t}</span><span></span></div>`).join('')}
  ${broke && ck && ck.week > 1 && ck.career === s.career ? `<button class="btn wide" id="retry">Go back to week ${ck.week}</button>` : ''}<button class="btn wide ${broke && ck?.week > 1 ? 'alt' : ''}" id="again">Start another company</button></div>`, { tall: true, lock: true });
  on('#retry', () => { s = JSON.parse(JSON.stringify(ck)); s.seed = (Math.random() * 1e9) | 0; busy = false; begin(false); }); on('#again', () => { store.set('shingle.save', null); busy = false; title(); });
}

// ---------- go ----------
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheet').classList.contains('on') && !$('#sheet').dataset.lock) close(); });
async function boot(hot) {
  try { await loadPack(p => $('.load i').style.transform = `scaleX(${p * .85})`); town = await createTown($('#town'), { hero: 'female-f', car: 'truck', name: 'Hang Your Shingle', hue: '#f26b3a', onProgress: p => $('.load i').style.transform = `scaleX(${.85 + p * .15})`, onTap: (t, k) => { if (busy || !s || $('#sheet').classList.contains('on')) return; if (t === 'place') { sfx('tap'); visit(k); } else { const L = s.leads.find(l => l.house === k), J = s.jobs.find(j => j.house === k); if (L) quote(L); else if (J) jobs(); } } }); }
  catch (e) { console.error(e); $('#boot p').textContent = 'The 3D town couldn’t open. Check your connection and reload, or try another browser.'; return; }
  town.setLevel(0); town.season(5); town.onTick(moveTags); $('#boot').classList.add('off'); setTimeout(() => $('#boot').remove(), 500);
  if (hot?.s && !hot.s.over) { s = hot.s; begin(false); } else title();
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ s })); hot?.ready ? hot.ready(boot) : boot(hot?.data);
if (location.hostname === 'localhost') window.__g = { get s() { return s; }, get town() { return town; }, S, hud, work, story, finish, endWeek };
