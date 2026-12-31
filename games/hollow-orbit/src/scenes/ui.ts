import { AFFIXES, EXOTICS, RARITY, SLOT_NAME, SLOTS, type Slot } from '../data/items';
import { MAX_RANK, RANK_BONUS, SKILLS, type Skill } from '../data/skills';
import { FINAL_FLOOR, isBossFloor, sectorOf } from '../data/sectors';
import { DIALOGUE, LOGS, STAGES, type Choice } from '../data/story';
import { isFloor } from '../systems/dungeon';
import { BAG_SIZE, derive, xpNeed, type Hero } from '../systems/hero';
import { buyValue, itemArmor, itemDmg, MAX_UP, score, sellValue, upgradeCost, type Item } from '../systems/items';
import type { Sim } from '../systems/sim';
import type { Quality } from './view';

const ICON: Record<string, string> = {
  blade: 'M5 19L18 4l2 0 0 2L7 19zM4 15l5 5', hammer: 'M4 20L13 10M10 5l5-2 6 6-2 5z', pistol: 'M3 8h17v4h-8l-2 7H6l2-7H3z', helm: 'M5 18v-6a7 7 0 0114 0v6h-5v-5h-4v5z', core: 'M5 5l4-1 3 2 3-2 4 1-1 6v8H6v-8zM12 10v6', gloves: 'M7 20v-6L5 9l2-1 2 4V4h2v7V3h2v8V5h2v7l2-3 1 1-2 6v4z', boots: 'M8 3h6v10l6 4v3H7z', implant: 'M12 4a5 5 0 015 5c2 1 2 5 0 6 0 3-3 5-5 5s-5-2-5-5c-2-1-2-5 0-6a5 5 0 015-5zM12 4v16M8 11h8', relay: 'M12 8a5 5 0 100 10 5 5 0 000-10zM9 5l3-3 3 3-3 3z',
};
const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const fmt = (n: number) => (n >= 10000 ? `${(n / 1000).toFixed(1)}k` : Math.round(n).toLocaleString('en-US'));
export interface Hooks {
  start(fresh: boolean): void; use(i: number): void; pick(i: number): void; close(): void; equip(id: string): void; sell(id: string, junk?: boolean): void; buy(n: number): void; gamble(): void; upgrade(slot: Slot): void; rank(id: Skill['id']): void;
  choose(c: Choice): void; floor(n: number): void; hub(): void; quit(): void; setting(k: 'sfx' | 'music' | 'quality', v: number | Quality): void; drop(id: string): void; click(): void;
}
export type PanelName = 'inv' | 'skills' | 'shop' | 'lift' | 'talk' | 'pause' | 'log' | 'dead' | 'exit' | null;
export interface Settings { sfx: number; music: number; quality: Quality }
export class Ui {
  el = document.getElementById('ui')!; panel: PanelName = null; private hud: HTMLElement | null = null; private map: CanvasRenderingContext2D | null = null; private explored = new Uint8Array(0); private sel: string | null = null; stock: Item[] = []; private ref: Record<string, HTMLElement> = {}; private node = ''; touch = false; private layer!: HTMLElement; private mapT = 0; private logN = 0;
  constructor(private h: Hooks) { this.el.addEventListener('click', e => { if ((e.target as HTMLElement).closest('button')) this.h.click(); }); }
  private on(root: ParentNode, sel: string, f: (el: HTMLElement) => void) { root.querySelectorAll<HTMLElement>(sel).forEach(b => b.addEventListener('click', () => f(b))); }
  loading(f: number) { if (!this.el.querySelector('.title')) this.el.innerHTML = `<div class="title"><h1>Hollow<span>Orbit</span></h1><p>Docking with ring station Hesper.</p><div class="bar"><i></i></div></div>`; (this.el.querySelector('.bar i') as HTMLElement).style.width = `${f * 100}%`; }
  title(save: Hero | null, confirm = false) {
    this.hud = null; this.panel = null; const s = save && sectorOf(save.progress.maxFloor);
    this.el.innerHTML = `<div class="title"><h1>Hollow<span>Orbit</span></h1><p>${confirm ? 'Starting over erases your current salvager and everything they carry.' : 'Ring station Hesper went silent nine years ago. The machines aboard are still repairing the crew. Go down and take what is left.'}</p><div class="row">${confirm ? '<button data-a="fresh">Erase and start over</button><button data-a="back" class="main">Keep my salvager</button>' : `${save ? `<button class="main" data-a="cont">Continue</button><button data-a="ask">New game</button><span class="dim">Level ${save.level}, floor ${save.progress.maxFloor}, ${s!.name}</span>` : '<button class="main" data-a="fresh">Begin the descent</button>'}`}</div><div class="keys"><kbd>Click</kbd>move, attack, pick up &nbsp; <kbd>Right click</kbd>selected skill &nbsp; <kbd>1-6</kbd>skills &nbsp; <kbd>Space</kbd>dodge &nbsp; <kbd>Q</kbd>repair<br><br><kbd>WASD</kbd>move instead of clicking &nbsp; <kbd>E</kbd>interact &nbsp; <kbd>I</kbd>gear &nbsp; <kbd>K</kbd>skills &nbsp; <kbd>Esc</kbd>menu</div></div>`;
    this.on(this.el, 'button', b => { const a = b.dataset.a; if (a === 'ask') this.title(save, true); else if (a === 'back') this.title(save); else this.h.start(a === 'fresh'); });
  }
  build(sim: Sim) {
    this.explored = new Uint8Array(sim.d.size ** 2); document.documentElement.style.setProperty('--sect', sectorOf(sim.floor).css);
    this.el.innerHTML = `<div class="vig"></div><div class="hud"><div class="quest"><b></b><small></small><small class="fl"></small></div><div class="boss" hidden><b></b><div><i></i></div></div>
    <div class="top"><canvas class="map" width="420" height="300"></canvas><div class="menu"><button data-p="inv">Gear</button><button data-p="skills">Skills</button><button data-p="pause">Menu</button></div></div>
    <div class="prompt" hidden></div><div class="dock"><div class="orb hp"><i></i><b></b></div><div class="mid"><div class="lvl"><span class="lv"></span><span class="sc"></span></div><div class="skills">${SKILLS.map((s, i) => `<button class="sk" data-i="${i}" style="--c:${s.color}" aria-label="${s.name}">${svg(s.icon)}<span class="cd"></span><span class="n"></span><em>${i + 1}</em></button>`).join('')}<button class="sk pot" style="--c:#ff7a7a" aria-label="Repair injector">${svg('M8 3h8M10 3v5l-3 4v8h10v-8l-3-4V3M12 13v5M9.500 15.500h5')}<span class="cd"></span><em>Q</em><span class="n" style="place-items:start end;padding:0 5px"></span></button></div><div class="xp"><i></i></div></div><div class="orb en"><i></i><b></b></div></div>
    <div class="stick"><i></i></div><div class="tb"></div><div class="toasts" aria-live="polite"></div></div><div class="layer"></div>`;
    this.hud = this.el.querySelector('.hud'); this.layer = this.el.querySelector('.layer')!; this.map = (this.el.querySelector('.map') as HTMLCanvasElement).getContext('2d');
    this.ref = {}; for (const [k, q] of Object.entries({ hp: '.hp i', hpt: '.hp b', hpo: '.hp', en: '.en i', ent: '.en b', lv: '.lv', sc: '.sc', xp: '.xp i', qt: '.quest b', qs: '.quest small', fl: '.fl', boss: '.boss', bn: '.boss b', bi: '.boss i', prompt: '.prompt', vig: '.vig', toasts: '.toasts', pot: '.pot .n' })) this.ref[k] = this.el.querySelector(q)!;
    this.on(this.el, '[data-p]', b => this.open(this.panel === b.dataset.p ? null : (b.dataset.p as PanelName), sim));
    this.on(this.el, '.sk[data-i]', b => this.h.pick(+b.dataset.i!)); this.on(this.el, '.pot', () => this.h.use(-1));
    this.panel = null; this.mapT = 0;
  }
  toast(t: string, c = '') { if (!this.ref.toasts) return; const d = document.createElement('div'); d.textContent = t; if (c) d.className = c; this.ref.toasts.append(d); while (this.ref.toasts.children.length > 5) this.ref.toasts.firstChild!.remove(); setTimeout(() => d.remove(), 3200); }
  banner(a: string, b = '') { this.el.querySelector('.banner')?.remove(); const d = document.createElement('div'); d.className = 'banner'; d.innerHTML = '<b></b><span></span>'; d.children[0].textContent = a; d.children[1].textContent = b; this.el.append(d); setTimeout(() => d.remove(), 3400); }
  private text(k: string, v: string) { const e = this.ref[k]; if (e && e.textContent !== v) e.textContent = v; }
  frame(sim: Sim, rmb: number, dt: number) {
    if (!this.hud) return;
    const h = sim.hero, s = sim.stats;
    this.ref.hp.style.transform = `scaleY(${sim.hp / s.life})`; this.text('hpt', fmt(Math.ceil(sim.hp))); this.ref.hpo.classList.toggle('low', sim.hp < s.life * 0.3); this.ref.en.style.transform = `scaleY(${sim.energy / 100})`; this.text('ent', fmt(sim.energy));
    this.text('lv', `Level ${h.level}`); this.text('sc', `${fmt(h.scrap)} scrap`); this.ref.xp.style.width = `${(h.xp / xpNeed(h.level)) * 100}%`; this.text('pot', String(sim.potions));
    this.ref.vig.style.opacity = String(Math.max(sim.hurtT < 0.25 ? 0.55 : 0, sim.hp < s.life * 0.3 ? 0.38 : 0));
    this.el.querySelectorAll<HTMLElement>('.sk[data-i]').forEach((b, i) => { const k = SKILLS[i], cd = sim.cds[k.id], lock = !h.ranks[k.id]; b.classList.toggle('lock', lock); b.classList.toggle('poor', sim.energy < k.cost); b.classList.toggle('sel', i === rmb); (b.querySelector('.cd') as HTMLElement).style.transform = `scaleY(${cd / sim.cooldown(k.id)})`; const n = b.querySelector('.n')!, t = lock ? `L${k.level}` : cd > 0 ? (cd < 1 ? cd.toFixed(1) : String(Math.ceil(cd))) : ''; if (n.textContent !== t) n.textContent = t; });
    const g = STAGES[h.progress.stage]; this.text('qt', g.title); this.text('qs', g.text); this.text('fl', sim.floor > 0 ? `Floor ${sim.floor}, ${sectorOf(sim.floor).name}` : 'Dock Nine');
    const b = sim.enemies.find(e => e.boss && e.state !== 'sleep' && e.state !== 'dead'); this.ref.boss.hidden = !b; if (b) { this.text('bn', `${b.name}, ${b.boss!.title}`); this.ref.bi.style.width = `${(b.hp / b.max) * 100}%`; }
    this.hud.querySelector('[data-p=skills]')!.classList.toggle('ping', h.points > 0);
    this.hud.querySelector('[data-p=inv]')!.classList.toggle('ping', h.bag.some(i => !h.gear[i.slot]));
    const near = this.panel || sim.dead ? null : sim.nearest(); this.ref.prompt.hidden = !near; if (near) { const t = near.use ? { chest: 'Open chest', log: 'Take crew log', lift: 'Take the lift', exitlift: 'Lift', vesna: 'Talk to Vesna', oko: 'Trade with Oko' }[near.use.kind] : near.drop!.item!.name; if (this.ref.prompt.dataset.t !== t) { this.ref.prompt.dataset.t = t; this.ref.prompt.innerHTML = '<kbd>E</kbd>'; this.ref.prompt.append(t); } }
    if ((this.mapT -= dt) < 0) { this.mapT = 0.12; this.drawMap(sim); }
  }
  private drawMap(sim: Sim) {
    const c = this.map!, d = sim.d, px = sim.x / 4, py = sim.z / 4;
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y < 18) { const i = Math.floor(px) + x, j = Math.floor(py) + y; if (i >= 0 && j >= 0 && i < d.size && j < d.size) this.explored[j * d.size + i] = 1; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 420, 300); c.translate(210, 150); c.scale(13, 9.2); c.rotate(Math.PI / 4); c.translate(-px, -py);
    for (let y = 0; y < d.size; y++) for (let x = 0; x < d.size; x++) if (this.explored[y * d.size + x] && isFloor(d, x, y)) { c.fillStyle = 'rgba(120,150,185,.42)'; c.fillRect(x, y, 1.02, 1.02); }
    const dot = (o: { x: number; z: number }, col: string, r: number) => { if (!this.explored[Math.floor(o.z / 4) * d.size + Math.floor(o.x / 4)]) return; c.fillStyle = col; c.beginPath(); c.arc(o.x / 4, o.z / 4, r, 0, 7); c.fill(); };
    for (const e of sim.enemies) if (e.state !== 'dead' && e.state !== 'sleep') dot(e, '#ff5a4a', e.boss ? 0.7 : e.traits.length ? 0.42 : 0.25);
    for (const u of sim.usables) if (!u.used) dot(u, { chest: '#ffd24a', log: '#4db4ff', lift: '#fff', exitlift: '#fff', vesna: '#b98cff', oko: '#ffb04a' }[u.kind], u.kind.includes('lift') ? 0.55 : 0.38);
    for (const q of sim.drops) if (q.item && q.item.rarity >= 2) dot(q, RARITY[q.item.rarity].color, 0.32);
    c.fillStyle = '#5fe6ff'; c.beginPath(); c.arc(px, py, 0.42, 0, 7); c.fill();
  }
  open(p: PanelName, sim: Sim, arg?: string | number) {
    if (this.panel && p === null) this.h.close();
    this.panel = p; if (p === 'talk' && arg) this.node = String(arg); if (p === 'log') this.logN = Number(arg); if (p === 'inv' || p === 'shop') this.sel = null; this.redraw(sim);
  }
  private wrap(title: string, body: string, close = true) { return `<div class="shade"><section class="panel" role="dialog" aria-label="${title}"><div class="head"><h2>${title}</h2>${close ? '<button data-x>Close</button>' : ''}</div>${body}</section></div>`; }
  private cell(i: Item | undefined, cur: Item | undefined, label = '', id = '') { if (!i) return `<button class="cell" disabled><small>${label}</small></button>`; const d = cur && cur !== i ? score(i) - score(cur) : cur ? 0 : 1; return `<button class="cell q${this.sel === (id || i.id) ? ' sel' : ''}" data-id="${id || i.id}" style="--c:${RARITY[i.rarity].color}" aria-label="${i.name}">${svg(ICON[i.base])}${i.up ? `<small>+${i.up}</small>` : ''}${d > 0 ? '<u class="good">▲</u>' : d < 0 ? '<u class="bad">▼</u>' : ''}</button>`; }
  private info(i: Item, cur?: Item) {
    const line = (k: string, v: number) => { const a = AFFIXES.find(q => q.key === k)!; return `+${v}${a.pct ? '%' : ''} ${a.label}`; }, ex = i.power && EXOTICS.find(e => e.power === i.power)!, cmp = (a: number, b: number) => (cur && cur !== i && a !== b ? ` <span class="${a > b ? 'good' : 'bad'}">${a > b ? '+' : ''}${(a - b).toFixed(i.dmg ? 1 : 0)}</span>` : '');
    return `<b class="n r${i.rarity}">${i.name}${i.up ? ` +${i.up}` : ''}</b><span class="dim">${RARITY[i.rarity].name} ${SLOT_NAME[i.slot].toLowerCase()}, item level ${i.ilvl}</span>${i.dmg ? `<div><span class="big">${itemDmg(i).toFixed(1)}</span> damage${cmp(itemDmg(i), cur ? itemDmg(cur) : 0)}</div>` : i.armor ? `<div><span class="big">${itemArmor(i)}</span> armour${cmp(itemArmor(i), cur ? itemArmor(cur) : 0)}</div>` : ''}<ul>${Object.entries(i.stats).map(([k, v]) => `<li>${line(k, v)}</li>`).join('')}</ul>${ex ? `<div class="pw">${ex.text}</div><i>${ex.flavour}</i>` : ''}${cur && cur !== i ? `<p class="dim" style="margin-top:10px">Equipped: <span class="r${cur.rarity}">${cur.name}</span>, ${Object.entries(cur.stats).map(([k, v]) => line(k, v)).join(', ') || 'no bonuses'}</p>` : ''}`;
  }
  redraw(sim: Sim) {
    const h = sim.hero, L = this.layer; if (!L) return; const old = L.querySelector('.panel')?.scrollTop ?? 0;
    const all = [...h.bag, ...SLOTS.map(s => h.gear[s]), ...this.stock].filter(Boolean) as Item[], cur = all.find(i => i.id === this.sel), worn = cur && h.gear[cur.slot];
    switch (this.panel) {
      case null: L.innerHTML = ''; return;
      case 'inv': case 'shop': {
        const shop = this.panel === 'shop', inBag = cur && h.bag.includes(cur), forSale = cur && this.stock.includes(cur), s = derive(h), dps = s.dmg * s.aps * (1 + (s.crit / 100) * (s.critDmg / 100));
        const acts = !cur ? '' : `<div class="row">${inBag ? `<button class="main" data-do="equip">Equip</button><button data-do="sell">${shop ? 'Sell' : 'Break down'} for ${sellValue(cur)}</button>` : ''}${forSale ? `<button class="main" data-do="buy" ${h.scrap < buyValue(cur) || h.bag.length >= BAG_SIZE ? 'disabled' : ''}>Buy for ${buyValue(cur)}</button>` : ''}${shop && cur === worn ? `<button class="main" data-do="up" ${cur.up >= MAX_UP || h.scrap < upgradeCost(cur) ? 'disabled' : ''}>${cur.up >= MAX_UP ? 'Fully upgraded' : `Upgrade for ${upgradeCost(cur)}`}</button>` : ''}</div>`;
        const left = `<div><div class="gear">${SLOTS.map(k => this.cell(h.gear[k], h.gear[k], SLOT_NAME[k])).join('')}</div>${shop ? '' : `<div class="stats"><span>Damage per second</span><span>${fmt(dps)}</span><span>Health</span><span>${fmt(s.life)}</span><span>Armour</span><span>${s.armor}</span><span>Critical</span><span>${s.crit}%</span><span>Critical damage</span><span>+${s.critDmg}%</span><span>Skill damage</span><span>+${s.skill}%</span><span>Cooldowns</span><span>-${s.cdr}%</span></div>`}</div>`;
        const sale = shop ? `<h3>Oko's stock</h3><div class="bag" style="margin:6px 0 14px">${this.stock.map(i => this.cell(i, h.gear[i.slot])).join('')}<button class="cell" data-do="gamble" style="--c:#ff7a2f" title="Mystery crate" ${h.scrap < gambleCost(h) ? 'disabled' : ''}>${svg('M9 9a3 3 0 116 0c0 2-3 2-3 5M12 18v.5')}<small>${gambleCost(h)}</small></button></div>` : '';
        const low = h.bag.filter(i => i.rarity <= 1 && h.gear[i.slot] && score(i) <= score(h.gear[i.slot]!));
        L.innerHTML = this.wrap(shop ? `Trade with Oko, ${fmt(h.scrap)} scrap` : 'Gear', `<div class="inv">${left}<div>${sale}<h3>Bag ${h.bag.length}/${BAG_SIZE}</h3><div class="bag" style="margin-top:6px">${h.bag.map(i => this.cell(i, h.gear[i.slot])).join('')}${'<button class="cell" disabled></button>'.repeat(Math.max(0, (shop ? 15 : 25) - h.bag.length))}</div><div class="row" style="margin-top:10px"><button data-do="junk" ${low.length ? '' : 'disabled'}>${shop ? 'Sell' : 'Break down'} weaker gear (${low.length})</button></div></div><div class="info">${cur ? this.info(cur, worn) + acts : `<p class="dim">${shop ? 'Select an item to buy or sell it. Select something you wear to upgrade it. The question mark is a mystery crate, always Enhanced or better.' : 'Select an item to compare it with what you are wearing. Double-click to equip.'}</p>`}</div></div>`);
        this.on(L, '[data-id]', b => { this.sel = b.dataset.id!; this.redraw(sim); });
        L.querySelectorAll<HTMLElement>('.bag [data-id]').forEach(b => { b.oncontextmenu = e => { e.preventDefault(); if (h.bag.some(i => i.id === b.dataset.id)) this.h.equip(b.dataset.id!); }; });
        L.querySelector('.inv')!.addEventListener('dblclick', () => { if (this.sel && h.bag.some(i => i.id === this.sel)) this.h.equip(this.sel); });
        this.on(L, '[data-do]', b => { const a = b.dataset.do; if (a === 'equip') this.h.equip(cur!.id); if (a === 'sell') this.h.sell(cur!.id); if (a === 'buy') this.h.buy(this.stock.indexOf(cur!)); if (a === 'up') this.h.upgrade(cur!.slot); if (a === 'gamble') this.h.gamble(); if (a === 'junk') this.h.sell(low.map(i => i.id).join(','), true); });
        break;
      }
      case 'skills': L.innerHTML = this.wrap(`Skills, ${h.points} point${h.points === 1 ? '' : 's'} to spend`, `<div class="sklist">${SKILLS.map(s => { const r = h.ranks[s.id]; return `<div class="skrow${r ? '' : ' lock'}" style="--c:${s.color}">${svg(s.icon)}<div><b>${s.name}</b> <span class="dim">${r ? `rank ${r} of ${MAX_RANK}` : `unlocks at level ${s.level}`}</span><br>${s.text}<br><span class="dim">${s.dmg ? `${Math.round(s.dmg * (1 + RANK_BONUS * Math.max(0, r - 1)) * 100)}% weapon damage, ` : ''}${s.cost} energy, ${sim.cooldown(s.id).toFixed(1)} s cooldown</span></div><button data-r="${s.id}" ${r && r < MAX_RANK && h.points ? '' : 'disabled'}>Upgrade</button></div>`; }).join('')}</div>`); this.on(L, '[data-r]', b => this.h.rank(b.dataset.r as Skill['id'])); break;
      case 'talk': { const n = DIALOGUE[this.node]; L.innerHTML = `<section class="panel talk" role="dialog" aria-label="Conversation"><h2></h2><p></p><div class="opts">${n.choices.map((_, i) => `<button data-c="${i}"></button>`).join('')}</div></section>`; L.querySelector('h2')!.textContent = n.who; L.querySelector('p')!.textContent = n.text; L.querySelectorAll('[data-c]').forEach((b, i) => { b.innerHTML = `<kbd>${i + 1}</kbd>`; b.append(n.choices[i].text); }); this.on(L, '[data-c]', b => this.h.choose(n.choices[+b.dataset.c!])); break; }
      case 'log': { const l = LOGS[this.logN - 1]; L.innerHTML = this.wrap(l.title, `<p style="font-size:20px;max-width:26em">${l.text}</p><p class="dim" style="margin-top:14px">${h.progress.logs.length} of 6 logs recovered</p>`); break; }
      case 'lift': { const m = h.progress.maxFloor; const fl = Array.from({ length: m }, (_, i) => m - i); L.innerHTML = this.wrap('Lift', `<div class="lift">${fl.map(f => `<button data-f="${f}" style="--c:${sectorOf(f).css}"><span>Floor ${f}, ${sectorOf(f).name}</span><span class="dim">${isBossFloor(f) ? 'Boss' : ''}</span></button>`).join('')}</div>`); this.on(L, '[data-f]', b => this.h.floor(+b.dataset.f!)); break; }
      case 'exit': L.innerHTML = this.wrap('Lift', `<div class="lift"><button data-f="${sim.floor + 1}" style="--c:${sectorOf(sim.floor + 1).css}"><span>Down to floor ${sim.floor + 1}, ${sectorOf(sim.floor + 1).name}</span><span class="dim">${isBossFloor(sim.floor + 1) ? 'Boss' : ''}</span></button><button data-hub style="--c:#55c8ff">Back to Dock Nine</button></div>`); this.on(L, '[data-f]', b => this.h.floor(+b.dataset.f!)); this.on(L, '[data-hub]', () => this.h.hub()); break;
      case 'pause': { const s = this.settings; L.innerHTML = this.wrap('Paused', `<div class="opt"><label>Sound <input type="range" min="0" max="1" step=".05" value="${s.sfx}" data-s="sfx"></label><label>Music <input type="range" min="0" max="1" step=".05" value="${s.music}" data-s="music"></label><label>Graphics <button data-q>${s.quality === 'high' ? 'High' : 'Low, faster'}</button></label><p class="dim">${fmt(h.kills)} kills, ${h.deaths} deaths, ${Math.floor(h.time / 60)} minutes played${h.progress.maxFloor > FINAL_FLOOR ? `, deepest floor ${h.progress.maxFloor}` : ''}. The game saves by itself.</p><div class="row"><button class="main" data-x>Resume</button>${sim.floor > 0 ? '<button data-hub>Return to dock</button>' : ''}<button data-quit>Title screen</button></div></div>`, false); L.querySelectorAll<HTMLInputElement>('[data-s]').forEach(i => (i.oninput = () => this.h.setting(i.dataset.s as 'sfx', +i.value))); this.on(L, '[data-q]', () => { this.h.setting('quality', s.quality === 'high' ? 'low' : 'high'); this.redraw(sim); }); this.on(L, '[data-hub]', () => this.h.hub()); this.on(L, '[data-quit]', () => this.h.quit()); break; }
      case 'dead': L.innerHTML = `<div class="shade"><section class="panel dead" role="dialog" aria-label="You died"><h2>Signal lost</h2><p style="margin:12px 0 20px">Oko's drones dragged you back to the dock. They kept a tenth of your scrap. Your gear is safe.</p><div class="row" style="justify-content:center"><button class="main" data-f="${sim.floor}">Try floor ${sim.floor} again</button><button data-hub>Wake up at Dock Nine</button></div></section></div>`; this.on(L, '[data-f]', b => this.h.floor(+b.dataset.f!)); this.on(L, '[data-hub]', () => this.h.hub()); break;
    }
    this.on(L, '[data-x]', () => this.open(null, sim)); const p = L.querySelector('.panel'); if (p) p.scrollTop = old;
  }
  settings: Settings = { sfx: 0.7, music: 0.5, quality: 'high' };
  key(n: number) { (this.layer?.querySelector(`[data-c="${n - 1}"]`) as HTMLElement | null)?.click(); }
}
export const gambleCost = (h: Hero) => 40 + h.progress.maxFloor * 35;
export { fmt };
