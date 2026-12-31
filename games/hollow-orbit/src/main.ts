import '@fontsource/rajdhani/latin-500.css';
import '@fontsource/rajdhani/latin-700.css';
import { RARITY } from './data/items';
import { sectorIndex, sectorOf, isBossFloor } from './data/sectors';
import { SKILLS, type SkillId } from './data/skills';
import { dialogueFor } from './data/story';
import { addToBag, advanceTalk, equip, newHero, rankUp, sell, syncQuest, type Hero } from './systems/hero';
import { buyValue, makeItem, MAX_UP, rollRarity, upgradeCost, type Item } from './systems/items';
import { makeRng } from './systems/rng';
import { loadHero, saveHero, wipeSave } from './systems/save';
import { noInput, Sim, type Ev, type Usable } from './systems/sim';
import { Audio } from './scenes/audio';
import { loadAll } from './scenes/assets';
import { fmt, gambleCost, Ui, type Settings } from './scenes/ui';
import { View } from './scenes/view';

const canvas = document.getElementById('view') as HTMLCanvasElement, over = document.getElementById('over') as HTMLCanvasElement, g = over.getContext('2d')!;
const audio = new Audio();
let view: View, sim: Sim, hero: Hero, playing = false, rmb: SkillId = 'nova', slowmo = 0, saveT = 0, deadT = 0, hinted = 0;
const mouse = { x: innerWidth / 2, y: innerHeight / 2, left: false, right: false, shift: false }, keys = new Set<string>(), stick = { x: 0, y: 0, on: false }, hold = { attack: false };
let want: { skill: SkillId | null; dodge: boolean; heal: boolean } = { skill: null, dodge: false, heal: false }, wantT = 0;
const seed = () => (Math.random() * 2 ** 31) | 0;

const ui = new Ui({
  click: () => audio.ui('click'),
  start(fresh) { audio.start(); if (fresh) { wipeSave(); hero = newHero(); } else hero = loadHero() ?? newHero(); syncQuest(hero.progress); playing = true; rmb = 'nova'; go(0); if (fresh) hint(['Click the floor to walk. Speak with Vesna, the figure with violet lights.']); },
  close() { audio.ui('click'); }, use: () => { want.heal = true; wantT = 0.3; },
  pick(i) { const s = SKILLS[i]; if (!hero.ranks[s.id]) return ui.toast(`${s.name} unlocks at level ${s.level}`); if (ui.touch) { cast(s.id); return; } rmb = s.id; ui.toast(`Right click now casts ${s.name}`); },
  equip(id) { if (equip(hero, id)) { audio.ui('equip'); sim.refresh(); ui.redraw(sim); saveHero(hero); } },
  sell(ids) { let n = 0; for (const id of ids.split(',')) n += sell(hero, id); if (n) { audio.ui('equip'); ui.toast(`+${fmt(n)} scrap`); } ui.redraw(sim); saveHero(hero); },
  buy(n) { const it = ui.stock[n]; if (!it || hero.scrap < buyValue(it) || !addToBag(hero, it)) return audio.ui('bad'); hero.scrap -= buyValue(it); ui.stock.splice(n, 1); audio.ui('equip'); ui.redraw(sim); saveHero(hero); },
  gamble() { const c = gambleCost(hero); if (hero.scrap < c) return audio.ui('bad'); const r = makeRng(seed()), it = makeItem(r, hero.progress.maxFloor, Math.max(1, rollRarity(r, 80, hero.progress.maxFloor)) as 1); if (!addToBag(hero, it)) return ui.toast('Your bag is full'); hero.scrap -= c; audio.ui('upgrade'); ui.toast(it.name, `r${it.rarity}`); ui.redraw(sim); saveHero(hero); },
  upgrade(s) { const it = hero.gear[s]; if (!it || it.up >= MAX_UP || hero.scrap < upgradeCost(it)) return audio.ui('bad'); hero.scrap -= upgradeCost(it); it.up++; audio.ui('upgrade'); sim.refresh(); ui.redraw(sim); saveHero(hero); },
  rank(id) { if (rankUp(hero, id)) { audio.ui('upgrade'); ui.redraw(sim); saveHero(hero); } },
  choose(c) {
    const p = hero.progress;
    if (c.set && !p.choice) p.choice = c.set;
    if (c.advance) { const was = p.stage; advanceTalk(p); if (was === 4) reward(p.choice === 'purge' ? makeItem(makeRng(seed()), 5, 3, { slot: 'weapon', power: ({ blade: 'chain', hammer: 'detonate', pistol: 'split' } as const)[sim.stats.kind] }) : makeItem(makeRng(seed()), 5, 3, { power: 'feedback' })); if (was === 6 && !p.ended) { p.ended = true; ui.banner(p.choice === 'free' ? 'Four hundred voices' : 'Silence', p.choice === 'free' ? 'You set the crew free. The Deep Grid is open.' : 'You ended it. The Deep Grid is open.'); } audio.handle({ t: 'quest' }, 0, 0); }
    if (c.logs) { p.logsRewarded = true; reward(makeItem(makeRng(seed()), Math.max(6, p.maxFloor), 3)); }
    saveHero(hero);
    if (c.to) ui.open('talk', sim, c.to); else if (c.shop) ui.open('shop', sim); else ui.open(null, sim);
  },
  floor(n) { go(n); }, hub() { go(0); }, quit() { saveHero(hero); playing = false; ui.title(loadHero()); },
  drop() {}, setting(k, v) { (ui.settings as unknown as Record<string, unknown>)[k] = v; apply(); try { localStorage.setItem('hollow-orbit-settings', JSON.stringify(ui.settings)); } catch { /* storage blocked */ } },
});
/** Story rewards must never be lost to a full bag. */
function reward(it: Item) { if (!addToBag(hero, it)) hero.bag.push(it); ui.toast(`Received ${it.name}`, 'r3'); }
function apply() { audio.sfx = ui.settings.sfx; audio.music = ui.settings.music; audio.volumes(); if (view.quality !== ui.settings.quality) view.setQuality(ui.settings.quality); }
function hint(lines: string[]) { lines.forEach((l, i) => setTimeout(() => ui.toast(l), 700 + i * 2600)); }
function go(floor: number) {
  hero.progress.maxFloor = Math.max(hero.progress.maxFloor, floor);
  sim = new Sim(hero, floor, seed()); numbers.length = 0; deadT = 0; slowmo = 0; keys.clear(); mouse.left = mouse.right = false;
  if (floor === 0) { const r = makeRng(seed()), l = hero.progress.maxFloor; ui.stock = Array.from({ length: 8 }, (_, i) => makeItem(r, l, i < 5 ? 1 : 2, i < 2 ? { slot: 'weapon' } : undefined)); }
  view.load(sim); ui.build(sim); ui.touch && touchUi(); audio.mode = floor ? 'dungeon' : 'hub'; audio.root = floor ? [0, -2, 3, -4][sectorIndex(floor)] : 5;
  const s = sectorOf(floor); ui.banner(s.name, floor ? `Floor ${floor}${isBossFloor(floor) ? ', something large is awake' : ''}` : 'The last quiet place aboard');
  saveHero(hero);
  if (floor === 1 && hero.kills === 0) hint(['Click an enemy to attack. Hold to keep attacking.', 'Press Space to dodge out of red areas.', 'Press 1 for Shock Nova, Q to repair.']);
}
const cast = (id: SkillId) => { want.skill = id; wantT = 0.3; };

// ---------- numbers, bars and labels ----------
interface Num { x: number; y: number; z: number; t: number; s: string; c: string; k: number; dx: number }
const numbers: Num[] = []; let labels: { id: number; x: number; y: number; w: number; h: number }[] = [];
const num = (x: number, z: number, s: string, c: string, k = 1, y = 2) => { numbers.push({ x, y, z, t: 0, s, c, k, dx: Math.random() - 0.5 }); if (numbers.length > 70) numbers.shift(); };
function draw(dt: number) {
  const p = Math.min(devicePixelRatio, 2); if (over.width !== Math.round(innerWidth * p) || over.height !== Math.round(innerHeight * p)) { over.width = Math.round(innerWidth * p); over.height = Math.round(innerHeight * p); }
  g.setTransform(p, 0, 0, p, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); g.textAlign = 'center'; g.textBaseline = 'middle';
  const font = (n: number) => (g.font = `700 ${n}px Rajdhani,Bahnschrift,"DIN Alternate","Roboto Condensed","Arial Narrow",sans-serif`);
  for (const e of sim.enemies) if (e.state !== 'dead' && e.state !== 'sleep' && !e.boss && (e.hp < e.max || e.traits.length)) {
    const s = view.screen(e.x, e.def.height * e.scale + (e.def.float ? 0.9 : 0.35), e.z); if (!s) continue; const w = e.traits.length ? 84 : 46;
    g.fillStyle = 'rgba(5,8,12,.8)'; g.fillRect(s.x - w / 2 - 1, s.y - 4, w + 2, 7); g.fillStyle = e.traits.length ? '#ffb13d' : '#ff4b3e'; g.fillRect(s.x - w / 2, s.y - 3, w * e.hp / e.max, 5); if (e.shield > 0) { g.fillStyle = '#8f9dff'; g.fillRect(s.x - w / 2, s.y - 3, w * Math.min(1, e.shield / (e.max * 0.35)), 2); }
    if (e.traits.length) { font(15); g.lineWidth = 3; g.strokeStyle = '#05080c'; g.strokeText(e.name, s.x, s.y - 27); g.fillStyle = '#ffd08a'; g.fillText(e.name, s.x, s.y - 27); font(13); g.strokeText(e.traits.join(', '), s.x, s.y - 13); g.fillStyle = '#b9c5d3'; g.fillText(e.traits.join(', '), s.x, s.y - 13); }
  }
  labels = []; font(15);
  for (const d of [...sim.drops].filter(q => q.item && q.age > 0.35 && Math.hypot(q.x - sim.x, q.z - sim.z) < 16).sort((a, b) => b.item!.rarity - a.item!.rarity)) {
    const s = view.screen(d.x, 0.95, d.z); if (!s) continue; const w = g.measureText(d.item!.name).width + 14, l = { id: d.id, x: s.x - w / 2, y: s.y - 24, w, h: 21 };
    for (let i = 0; i < 12 && labels.some(o => l.x < o.x + o.w && l.x + l.w > o.x && l.y < o.y + o.h + 2 && l.y + l.h + 2 > o.y); i++) l.y -= 23; labels.push(l);
    const hot = inside(l, mouse.x, mouse.y); g.fillStyle = hot ? 'rgba(40,54,74,.95)' : 'rgba(6,9,14,.82)'; g.fillRect(l.x, l.y, l.w, l.h); g.fillStyle = RARITY[d.item!.rarity].color; g.fillRect(l.x, l.y, 3, l.h); g.fillText(d.item!.name, s.x, l.y + 11);
  }
  for (const u of sim.usables) if (['vesna', 'oko', 'lift'].includes(u.kind)) { const s = view.screen(u.x, u.kind === 'lift' ? 3.1 : 2.4, u.z); if (s) { font(17); g.lineWidth = 4; g.strokeStyle = '#05080c'; g.strokeText(u.label, s.x, s.y); g.fillStyle = '#e6edf5'; g.fillText(u.label, s.x, s.y); if (u.kind !== 'lift' && calls(u)) { font(30); g.strokeText('!', s.x, s.y - 26); g.fillStyle = '#ffd24a'; g.fillText('!', s.x, s.y - 26); } } }
  for (const n of numbers) { n.t += dt; const s = view.screen(n.x + n.dx * n.t * 1.2, n.y + 1.5 * n.t - 1.1 * n.t * n.t, n.z); if (!s) continue; const pop = n.t < 0.1 ? 1.5 - n.t * 5 : 1; g.globalAlpha = Math.min(1, (0.85 - n.t) * 4); font(19 * n.k * pop); g.lineWidth = 4; g.strokeStyle = 'rgba(4,6,10,.9)'; g.strokeText(n.s, s.x, s.y); g.fillStyle = n.c; g.fillText(n.s, s.x, s.y); }
  g.globalAlpha = 1; for (let i = numbers.length; i--;) if (numbers[i].t > 0.84) numbers.splice(i, 1);
}
const inside = (l: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= l.x && x <= l.x + l.w && y >= l.y && y <= l.y + l.h;
const calls = (u: Usable) => (u.kind === 'vesna' ? [0, 2, 4, 6].includes(hero.progress.stage) : hero.progress.logs.length >= 6 && !hero.progress.logsRewarded);

// ---------- input ----------
/** What is under the pointer: enemies are matched on screen, so tall ones can be clicked anywhere on the body. */
function hover() {
  let best: number | null = null, bd = 1e9;
  for (const e of sim.enemies) if (e.state !== 'dead' && Math.hypot(e.x - sim.x, e.z - sim.z) < 20) { const lo = e.def.float ? 0.5 : 0, a = view.screen(e.x, lo, e.z), b = view.screen(e.x, lo + e.def.height * e.scale, e.z); if (!a || !b) continue; const y = Math.max(b.y, Math.min(a.y, mouse.y)), d = Math.hypot(a.x - mouse.x, y - mouse.y), r = Math.max(24, (a.y - b.y) * 0.42); if (d < r && d < bd) { bd = d; best = e.id; } }
  return best;
}
let pressed: 'move' | 'enemy' | null = null;
function press() {
  const l = labels.find(q => inside(q, mouse.x, mouse.y)); if (l) { sim.order = { kind: 'take', id: l.id }; pressed = null; return; }
  const e = hover(); if (e !== null) { sim.order = { kind: 'attack', id: e }; pressed = 'enemy'; return; }
  const p = view.ground(mouse.x, mouse.y), q = view.ground(mouse.x, mouse.y, 1);
  const u = sim.usables.find(k => !k.used && Math.min(Math.hypot(k.x - p.x, k.z - p.z), Math.hypot(k.x - q.x, k.z - q.z)) < (k.kind.includes('lift') ? 1.9 : 1.2)); if (u) { sim.order = { kind: 'use', id: u.id }; pressed = null; return; }
  pressed = 'move'; sim.order = { kind: 'move', ...p };
}
canvas.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.shift = e.shiftKey; });
canvas.addEventListener('pointerdown', e => {
  audio.start(); mouse.x = e.clientX; mouse.y = e.clientY; mouse.shift = e.shiftKey;
  if (e.pointerType === 'touch' && !ui.touch) { ui.touch = true; touchUi(); }
  if (!playing || ui.panel || sim.dead) return;
  if (e.button === 0) { mouse.left = true; if (!mouse.shift && !moveKeys()) press(); } if (e.button === 2) { mouse.right = true; cast(rmb); }
});
addEventListener('pointerup', e => { if (e.button === 0) { mouse.left = false; pressed = null; } if (e.button === 2) mouse.right = false; });
addEventListener('blur', () => { keys.clear(); mouse.left = mouse.right = hold.attack = false; stick.x = stick.y = 0; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (view && playing && !ui.panel) view.zoom = Math.max(0.5, Math.min(1.15, view.zoom + e.deltaY * 0.0006)); }, { passive: true });
addEventListener('resize', () => view?.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { saveHero(hero); if (!ui.panel && !sim.dead) ui.open('pause', sim); } });
const moveKeys = () => ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(k => keys.has(k));
addEventListener('keydown', e => {
  if (!playing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && !ui.panel) e.preventDefault();
  if (e.repeat) return; keys.add(e.code);
  const n = /^Digit([1-6])$/.exec(e.code);
  if (e.code === 'Escape') return sim.dead ? undefined : ui.open(ui.panel ? null : 'pause', sim);
  if (ui.panel === 'talk') { if (n) ui.key(+n[1]); return; }
  if (sim.dead) return;
  if (e.code === 'KeyI' || e.code === 'KeyC') return ui.open(ui.panel === 'inv' ? null : 'inv', sim); if (e.code === 'KeyK') return ui.open(ui.panel === 'skills' ? null : 'skills', sim);
  if (ui.panel) { if (e.code === 'KeyE') ui.open(null, sim); return; }
  if (n) cast(SKILLS[+n[1] - 1].id); if (e.code === 'Space') { want.dodge = true; wantT = 0.3; } if (e.code === 'KeyQ') { want.heal = true; wantT = 0.3; } if (e.code === 'KeyE') interact();
});
addEventListener('keyup', e => keys.delete(e.code));
function interact() { const n = sim.nearest(); if (n?.use) sim.use(n.use.id); else if (n?.drop) sim.take(n.drop.id); }
function touchUi() {
  document.body.classList.add('touch'); const st = document.querySelector<HTMLElement>('.stick'), tb = document.querySelector<HTMLElement>('.tb'); if (!st || !tb) return; const nub = st.firstElementChild as HTMLElement;
  const mv = (e: PointerEvent) => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - 70) / 55, y = (e.clientY - r.top - 70) / 55; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * 42}px,${y * 42}px)`; };
  st.onpointerdown = e => { st.setPointerCapture(e.pointerId); stick.on = true; mv(e); }; st.onpointermove = e => { if (stick.on) mv(e); }; st.onpointerup = st.onpointercancel = () => { stick.on = false; stick.x = stick.y = 0; nub.style.transform = ''; };
  const b = (t: string, r: number, bt: number, s: number, cls = '') => `<button class="${cls}" style="right:${r}px;bottom:${bt}px;width:${s}px;height:${s}px">${t}</button>`;
  tb.innerHTML = b('Attack', 0, 0, 86, 'ta') + b('Dodge', 94, 0, 58, 'td') + b('Use', 160, 0, 50, 'tu') + b('Repair', 218, 0, 54, 'th') + SKILLS.map((s, i) => { const a = i < 3 ? i : i - 3, y = i < 3 ? 66 : 128; return b(`<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="${s.color}" stroke-width="1.7"><path d="${s.icon}"/></svg>`, 94 + a * 60 - (i < 3 ? 0 : 60), y, 54, `ts" data-k="${s.id}`); }).join('');
  const down = (q: string, f: () => void) => { const el = tb.querySelector<HTMLElement>(q)!; el.onpointerdown = e => { e.preventDefault(); audio.start(); f(); }; return el; };
  const at = down('.ta', () => { hold.attack = true; }); at.onpointerup = at.onpointercancel = at.onpointerleave = () => { hold.attack = false; };
  down('.td', () => { want.dodge = true; wantT = 0.3; }); down('.tu', interact); down('.th', () => { want.heal = true; wantT = 0.3; }); tb.querySelectorAll<HTMLElement>('.ts').forEach(e => (e.onpointerdown = () => cast(e.dataset.k as SkillId)));
}
function input(dt: number) {
  const i = noInput(), on = (...k: string[]) => (k.some(q => keys.has(q)) ? 1 : 0); let sx = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + stick.x, sy = on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp') + stick.y; const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; }
  // The camera looks along (-1,-1), so screen directions are rotated by 45 degrees.
  i.mx = (sx + sy) * Math.SQRT1_2; i.mz = (sy - sx) * Math.SQRT1_2;
  const p = view.ground(mouse.x, mouse.y, 0.6); i.aimX = p.x; i.aimZ = p.z;
  if (ui.touch) { const e = sim.enemies.filter(q => q.state !== 'dead' && q.state !== 'sleep').sort((a, b) => Math.hypot(a.x - sim.x, a.z - sim.z) - Math.hypot(b.x - sim.x, b.z - sim.z))[0]; if (e && Math.hypot(e.x - sim.x, e.z - sim.z) < 12) { i.aimX = e.x; i.aimZ = e.z; } else { i.aimX = sim.x + Math.sin(sim.face) * 5; i.aimZ = sim.z + Math.cos(sim.face) * 5; } i.attack = hold.attack; }
  else { const h = hover(); if (h !== null) { const e = sim.enemies.find(q => q.id === h)!; i.aimX = e.x; i.aimZ = e.z; } canvas.style.cursor = h !== null ? 'crosshair' : 'default';
    if (mouse.left) { if (mouse.shift || moveKeys()) i.attack = true; else if (pressed === 'move') { if (Math.hypot(p.x - sim.x, p.z - sim.z) > 0.6) sim.order = { kind: 'move', x: p.x, z: p.z }; } else if (pressed === 'enemy' && !sim.order || (sim.order?.kind === 'attack' && !sim.enemies.some(e => e.id === (sim.order as { id: number }).id && e.state !== 'dead'))) { if (h !== null) sim.order = { kind: 'attack', id: h }; else sim.order = null; } }
    else if (sim.order?.kind === 'attack' && sim.act?.kind === 'attack') sim.order = null;
    if (mouse.right && !want.skill) cast(rmb);
    view.marker(sim.order?.kind === 'move' ? sim.order.x : 0, sim.order?.kind === 'move' ? sim.order.z : 0, sim.order?.kind === 'move'); }
  if (wantT > 0) { wantT -= dt; i.skill = want.skill; i.dodge = want.dodge; i.heal = want.heal; } else want = { skill: null, dodge: false, heal: false };
  return i;
}
// ---------- events ----------
function handle(e: Ev) {
  view.handle(e, sim); audio.handle(e, sim.x, sim.z);
  switch (e.t) {
    case 'dmg': num(e.x!, e.z!, fmt(Math.max(1, e.n!)) + (e.crit ? '!' : ''), e.crit ? '#ffd24a' : '#ffffff', e.crit ? 1.5 : e.big ? 1.15 : 1); break;
    case 'hurt': num(e.x!, e.z!, fmt(e.n!), '#ff6a5e', e.big ? 1.4 : 1.1, 2.2); break;
    case 'cast': want.skill = null; break; case 'dodge': want.dodge = false; break; case 'heal': want.heal = false; break;
    case 'scrap': num(e.x!, e.z!, `+${e.n}`, '#ffc46b', 0.85, 1); break; case 'cells': num(e.x!, e.z!, 'Repaired', '#54ff9a', 0.85, 1.4); break;
    case 'level': { const s = SKILLS.find(k => k.level === e.n); ui.banner(`Level ${e.n}`, s ? `${s.name} unlocked` : 'You have a skill point to spend'); saveHero(hero); break; }
    case 'gotitem': ui.toast(e.text!, `r${e.n}`); if (hinted++ === 0 && hero.level < 3) ui.toast('Press I to compare and equip it'); break;
    case 'full': ui.toast('Your bag is full. Press I and break down weaker gear.'); audio.ui('bad'); break;
    case 'potion': ui.toast('Repair injector refilled'); break;
    case 'boss': audio.mode = 'boss'; ui.banner(e.text!, sim.enemies.find(q => q.id === e.id)?.boss?.title ?? ''); break;
    case 'bossdead': audio.mode = 'dungeon'; slowmo = 1.6; ui.banner(`${e.text} destroyed`, 'The way down is open'); saveHero(hero); break;
    case 'dead': slowmo = 1.4; deadT = 0.01; audio.mode = 'dungeon'; saveHero(hero); break;
    case 'use': {
      if (e.kind === 'vesna' || e.kind === 'oko') { ui.open('talk', sim, dialogueFor(e.kind, hero.progress)); if (!hero.progress.met.includes(e.kind)) hero.progress.met.push(e.kind); }
      if (e.kind === 'lift') ui.open('lift', sim); if (e.kind === 'exitlift') ui.open('exit', sim); if (e.kind === 'log') ui.open('log', sim, sim.floor); saveHero(hero); break; }
  }
}
let before = performance.now(), slow = 0, frames = 0;
function loop(now: number) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.05, (now - before) / 1000); const real = (now - before) / 1000; before = now;
  if (!sim) return;
  // On the title screen the dock idles behind the menu.
  if (!playing) { view.sync(sim, dt); view.render(); g.clearRect(0, 0, over.width, over.height); audio.update(false, dt); return; }
  if (ui.panel) { view.sync(sim, ui.panel === 'talk' || ui.panel === 'dead' ? dt : 0); }
  else {
    if (slowmo > 0) { slowmo -= dt; dt *= 0.3; }
    // Fixed small steps keep fast attacks fair on slow machines.
    const i = input(dt), n = Math.max(1, Math.ceil(dt / 0.02)); for (let k = 0; k < n; k++) { sim.update(dt / n, k ? { ...i, skill: null, dodge: false, heal: false } : i); }
    const ev = sim.events; sim.events = []; for (const e of ev) handle(e);
    view.sync(sim, dt);
    if (deadT > 0 && (deadT += real) > 2.4) { deadT = 0; ui.open('dead', sim); }
    if ((saveT += dt) > 15) { saveT = 0; if (!sim.dead) saveHero(hero); }
    // Drop to low graphics by itself if the machine clearly cannot keep up.
    frames++; if (real > 0.045) slow++; if (frames === 240) { if (slow > 160 && ui.settings.quality === 'high' && !new URLSearchParams(location.search).has('hq')) { ui.settings.quality = 'low'; apply(); ui.toast('Graphics set to low for smoother play. Change it in the menu.'); } frames = slow = 0; }
  }
  draw(ui.panel ? 0 : dt); ui.frame(sim, SKILLS.findIndex(s => s.id === rmb), dt); audio.update(sim.combat > 0, dt); view.render();
}
async function boot() {
  try { Object.assign(ui.settings, JSON.parse(localStorage.getItem('hollow-orbit-settings') ?? '{}') as Partial<Settings>); } catch { /* keep defaults */ }
  ui.loading(0);
  try { view = new View(canvas); await loadAll(f => ui.loading(f)); } catch (e) { console.error(e); ui.el.innerHTML = '<div class="title"><h1>Hollow<span>Orbit</span></h1><p>The game could not start. It needs a browser with WebGL 2 turned on, and a connection to finish loading. Reload to try again.</p></div>'; return; }
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches) { ui.touch = true; document.body.classList.add('touch'); }
  apply(); hero = loadHero() ?? newHero(); sim = new Sim(hero, 0, 1); view.load(sim); ui.title(loadHero());
  if (import.meta.env.DEV) Object.assign(window, { __game: { get sim() { return sim; }, get hero() { return hero; }, view, ui, go, handle } });
  requestAnimationFrame(loop);
}
void boot();
