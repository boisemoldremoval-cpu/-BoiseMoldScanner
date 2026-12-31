import { isBossFloor } from '../data/sectors';
import { int, makeRng, pick, range, type Rng } from './rng';
export const CELL = 4;
export interface Room { x: number; y: number; w: number; h: number; dist: number }
export type PropKind = 'crate' | 'crate2' | 'barrel' | 'column' | 'pipes' | 'computer' | 'lamp';
export interface Prop { kind: PropKind; x: number; z: number; r: number; rot: number }
export interface Dungeon { size: number; cells: Uint8Array; rooms: Room[]; start: { x: number; z: number }; exit: { x: number; z: number }; bossRoom: Room | null; props: Prop[]; chests: { x: number; z: number; rot: number }[]; log: { x: number; z: number } | null; npcs: { id: 'vesna' | 'oko'; x: number; z: number; rot: number }[]; hub: boolean }
export const isFloor = (d: Dungeon, cx: number, cy: number) => cx >= 0 && cy >= 0 && cx < d.size && cy < d.size && d.cells[cy * d.size + cx] === 1;
export const cellOf = (v: number) => Math.floor(v / CELL);
export const mid = (c: number) => (c + 0.5) * CELL;
export const walkable = (d: Dungeon, x: number, z: number) => isFloor(d, cellOf(x), cellOf(z));
const centre = (r: Room) => ({ x: (r.x + r.w / 2) * CELL, z: (r.y + r.h / 2) * CELL });

/** Distance in cells from (x,z) to every reachable cell; -1 = unreachable. */
export function flood(d: Dungeon, x: number, z: number, out: Int16Array<ArrayBufferLike> = new Int16Array(d.size * d.size)): Int16Array {
  out.fill(-1);
  const s = cellOf(z) * d.size + cellOf(x);
  if (!walkable(d, x, z)) return out;
  out[s] = 0;
  const q = [s];
  for (let i = 0; i < q.length; i++) {
    const c = q[i], cx = c % d.size, cy = (c / d.size) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isFloor(d, cx + dx, cy + dy)) {
      const n = (cy + dy) * d.size + cx + dx;
      if (out[n] < 0) { out[n] = out[c] + 1; q.push(n); }
    }
  }
  return out;
}
export function clearLine(d: Dungeon, x0: number, z0: number, x1: number, z1: number, pad = 0): boolean {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
  if (len < 0.01) return true;
  const nx = (-dz / len) * pad, nz = (dx / len) * pad, n = Math.ceil(len / 0.5);
  for (let i = 0; i <= n; i++) {
    const x = x0 + (dx * i) / n, z = z0 + (dz * i) / n;
    if (!walkable(d, x + nx, z + nz) || (pad && !walkable(d, x - nx, z - nz))) return false;
  }
  return true;
}
const carve = (d: Dungeon, x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) d.cells[j * d.size + i] = 1; };
function furnish(d: Dungeon, r: Rng, room: Room, n: number) {
  for (let i = 0; i < n; i++) {
    const cx = int(r, room.x, room.x + room.w - 1), cy = int(r, room.y, room.y + room.h - 1);
    // Tucked into a cell corner: a hero can always pass on the other side.
    const x = mid(cx) + pick(r, [-1.15, 1.15]), z = mid(cy) + pick(r, [-1.15, 1.15]);
    const c = centre(room);
    if (Math.hypot(x - c.x, z - c.z) < 2.6 || d.props.some(p => Math.hypot(p.x - x, p.z - z) < 3)) continue;
    const kind = pick<PropKind>(r, ['crate', 'crate2', 'barrel', 'barrel', 'column', 'pipes', 'computer', 'lamp']);
    d.props.push({ kind, x, z, r: { crate: 0.7, crate2: 0.7, barrel: 0.4, column: 0.75, pipes: 0.6, computer: 0.5, lamp: 0.45 }[kind], rot: kind.startsWith('c') && kind !== 'computer' ? int(r, 0, 3) * Math.PI / 2 : range(r, 0, 6.28) });
  }
}
export function makeHub(): Dungeon {
  const d: Dungeon = { size: 14, cells: new Uint8Array(196), rooms: [], start: { x: 28, z: 26.5 }, exit: { x: 28, z: 14.5 }, bossRoom: null, props: [], chests: [], log: null, npcs: [{ id: 'vesna', x: 22, z: 23, rot: 0.8 }, { id: 'oko', x: 35, z: 24, rot: -0.7 }], hub: true };
  carve(d, 4, 4, 6, 5); carve(d, 5, 3, 4, 1); carve(d, 6, 9, 2, 2);
  d.rooms.push({ x: 4, y: 4, w: 6, h: 5, dist: 0 });
  const p = (kind: PropKind, x: number, z: number, r: number, rot = 0) => d.props.push({ kind, x, z, r, rot });
  p('computer', 20.6, 21.6, 0.5, 0.8); p('crate', 36.6, 21.6, 0.7); p('crate2', 38, 23, 0.7, 0.4); p('barrel', 37.8, 25.4, 0.4); p('column', 17.2, 17.2, 0.75); p('column', 38.8, 17.2, 0.75); p('pipes', 17.2, 34.4, 0.6); p('pipes', 38.8, 34.4, 0.6); p('lamp', 24, 34.6, 0.45, 3.1); p('lamp', 32, 34.6, 0.45, 3.1); p('crate', 18, 30, 0.7, 0.3);
  return d;
}
export function makeDungeon(seed: number, floor: number): Dungeon {
  const r = makeRng(seed);
  const boss = isBossFloor(floor);
  const size = 34;
  const d: Dungeon = { size, cells: new Uint8Array(size * size), rooms: [], start: { x: 0, z: 0 }, exit: { x: 0, z: 0 }, bossRoom: null, props: [], chests: [], log: null, npcs: [], hub: false };
  const want = boss ? 7 : 9 + Math.min(2, Math.floor(floor / 3));
  const fits = (q: Room, gap: number) => q.x > 0 && q.y > 0 && q.x + q.w < size && q.y + q.h < size && d.rooms.every(o => q.x + q.w + gap <= o.x || o.x + o.w + gap <= q.x || q.y + q.h + gap <= o.y || o.y + o.h + gap <= q.y);
  const first = int(r, 0, 3);
  for (let t = 0; t < 900 && d.rooms.length < want; t++) {
    const arena = boss && d.rooms.length === 0;
    const w = arena ? 7 : int(r, 3, 5), h = arena ? 7 : int(r, 3, 5);
    const q: Room = { w, h, dist: 0, x: arena ? (first % 2 ? 2 : size - 9) : int(r, 1, size - w - 1), y: arena ? (first < 2 ? 2 : size - 9) : int(r, 1, size - h - 1) };
    if (fits(q, 2)) d.rooms.push(q);
  }
  for (const q of d.rooms) carve(d, q.x, q.y, q.w, q.h);
  const link = (a: Room, b: Room) => {
    let x = a.x + (a.w >> 1), y = a.y + (a.h >> 1);
    const tx = b.x + (b.w >> 1), ty = b.y + (b.h >> 1);
    const horiz = r() < 0.5;
    const goX = () => { while (x !== tx) { x += Math.sign(tx - x); carve(d, x, y, 1, 1); } };
    const goY = () => { while (y !== ty) { y += Math.sign(ty - y); carve(d, x, y, 1, 1); } };
    if (horiz) { goX(); goY(); } else { goY(); goX(); }
  };
  const gap = (a: Room, b: Room) => Math.abs(a.x + a.w / 2 - b.x - b.w / 2) + Math.abs(a.y + a.h / 2 - b.y - b.h / 2);
  const joined = [d.rooms[boss ? 1 : 0]], left = d.rooms.filter(q => q !== joined[0] && !(boss && q === d.rooms[0]));
  while (left.length) {
    let best: [Room, Room] = [joined[0], left[0]];
    for (const a of joined) for (const b of left) if (gap(a, b) < gap(...best)) best = [a, b];
    link(...best);
    joined.push(best[1]);
    left.splice(left.indexOf(best[1]), 1);
  }
  if (boss) link([...joined].sort((a, b) => gap(a, d.rooms[0]) - gap(b, d.rooms[0]))[0], d.rooms[0]);
  else for (let i = 0; i < 2; i++) link(pick(r, d.rooms), pick(r, d.rooms));

  // The exit is as far as possible from the start: either the arena, or the ends of the longest walk.
  const at = (a: Room) => { const c = centre(a); return { x: mid(cellOf(c.x)), z: mid(cellOf(c.z)) }; };
  const far = (a: Room) => { const f = flood(d, at(a).x, at(a).z); for (const q of d.rooms) q.dist = f[cellOf(at(q).z) * size + cellOf(at(q).x)]; return d.rooms.reduce((m, q) => (q.dist > m.dist ? q : m)); };
  const exit = boss ? d.rooms[0] : far(d.rooms[0]);
  const start = far(exit);
  far(start);
  d.rooms.sort((a, b) => a.dist - b.dist);
  d.start = at(start);
  d.exit = at(exit);
  if (boss) d.bossRoom = exit;
  for (const q of d.rooms) if (q !== start) {
    if (q === d.bossRoom) for (const [i, j] of [[1, 1], [5, 1], [1, 5], [5, 5]]) d.props.push({ kind: 'column', x: mid(q.x + i), z: mid(q.y + j), r: 0.75, rot: 0 });
    else furnish(d, r, q, int(r, 3, 7));
  }
  const spare = d.rooms.filter(q => q !== start && q !== exit);
  const spot = (q: Room) => { for (let i = 0; i < 40; i++) { const x = mid(int(r, q.x, q.x + q.w - 1)), z = mid(int(r, q.y, q.y + q.h - 1)); if (![...d.props, ...d.chests].some(p => Math.hypot(p.x - x, p.z - z) < 1.5) && !(d.log && Math.hypot(d.log.x - x, d.log.z - z) < 1.5)) return { x, z }; } return at(q); };
  if (floor <= 6) d.log = spot(spare[Math.floor(spare.length * 0.6)]);
  for (let i = 0; i < 2 + (r() < 0.5 ? 1 : 0); i++) d.chests.push({ ...spot(spare[(i * 3 + 1) % spare.length]), rot: int(r, 0, 3) * Math.PI / 2 });
  return d;
}
