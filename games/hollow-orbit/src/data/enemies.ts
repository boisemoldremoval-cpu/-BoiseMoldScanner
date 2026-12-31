export type Attack = 'melee' | 'shoot' | 'leap' | 'charge' | 'slam' | 'explode' | 'mortar';
export type BossMove = 'slam' | 'charge' | 'summon' | 'ring' | 'spiral' | 'mortar' | 'beams' | 'fan';
export interface EnemyDef {
  id: string; name: string; model: 'human' | 'George' | 'Leela' | 'Mike' | 'Stan' | 'Alien_Cyclop' | 'Alien_Oculichrysalis' | 'Alien_Scolitex' | 'Enemy_EyeDrone' | 'Enemy_QuadShell' | 'Enemy_Trilobite';
  height: number; hp: number; dmg: number; speed: number; radius: number; xp: number;
  attack: Attack; range: number; windup: number; cd: number; shots?: number; burst?: number;
  weight: number; from: number; pack: [number, number]; float?: boolean; tint?: string;
}
export const ENEMIES: Record<string, EnemyDef> = {
  husk: { id: 'husk', name: 'Husk', model: 'human', height: 1.8, hp: 26, dmg: 7, speed: 3.7, radius: 0.45, xp: 8, attack: 'melee', range: 1.7, windup: 0.45, cd: 1.3, weight: 10, from: 1, pack: [4, 7] },
  gunner: { id: 'gunner', name: 'Husk Gunner', model: 'human', height: 1.8, hp: 20, dmg: 7, speed: 3, radius: 0.45, xp: 10, attack: 'shoot', range: 10, windup: 0.55, cd: 2.2, weight: 6, from: 1, pack: [2, 3], tint: '#ff9b4a' },
  crusher: { id: 'crusher', name: 'Crusher', model: 'Leela', height: 2.5, hp: 72, dmg: 15, speed: 2.7, radius: 0.8, xp: 24, attack: 'charge', range: 9, windup: 0.8, cd: 4, weight: 4, from: 1, pack: [1, 2] },
  stalker: { id: 'stalker', name: 'Stalker', model: 'George', height: 2.3, hp: 48, dmg: 12, speed: 4.4, radius: 0.6, xp: 20, attack: 'leap', range: 7, windup: 0.65, cd: 3.2, weight: 5, from: 2, pack: [2, 3] },
  watcher: { id: 'watcher', name: 'Watcher', model: 'Enemy_EyeDrone', height: 0.95, hp: 22, dmg: 7, speed: 4, radius: 0.45, xp: 12, attack: 'shoot', range: 9, windup: 0.5, cd: 2, weight: 5, from: 2, pack: [2, 4], float: true },
  gazer: { id: 'gazer', name: 'Gazer', model: 'Alien_Cyclop', height: 1.7, hp: 40, dmg: 8, speed: 2.5, radius: 0.6, xp: 18, attack: 'shoot', range: 11, windup: 0.7, cd: 2.8, shots: 3, weight: 5, from: 3, pack: [2, 3], float: true },
  spore: { id: 'spore', name: 'Spore', model: 'Alien_Oculichrysalis', height: 1.3, hp: 18, dmg: 20, speed: 5, radius: 0.5, xp: 9, attack: 'explode', range: 1.9, windup: 0.65, cd: 9, weight: 5, from: 3, pack: [3, 5], float: true },
  warden: { id: 'warden', name: 'Warden', model: 'Stan', height: 2.9, hp: 120, dmg: 20, speed: 2.4, radius: 0.9, xp: 36, attack: 'slam', range: 3, windup: 0.95, cd: 3.2, weight: 4, from: 4, pack: [1, 2] },
  sentry: { id: 'sentry', name: 'Sentry', model: 'Enemy_QuadShell', height: 1.7, hp: 66, dmg: 7, speed: 2.6, radius: 0.8, xp: 26, attack: 'shoot', range: 11, windup: 0.8, cd: 3.4, burst: 5, weight: 4, from: 4, pack: [1, 2] },
  walker: { id: 'walker', name: 'Siege Walker', model: 'Enemy_Trilobite', height: 3, hp: 150, dmg: 15, speed: 2, radius: 1.1, xp: 44, attack: 'mortar', range: 12, windup: 0.9, cd: 4, weight: 3, from: 5, pack: [1, 1] },
};
export interface BossDef extends EnemyDef { title: string; phases: { until: number; moves: BossMove[]; rest: number }[]; summons: string }
const boss = (b: Partial<EnemyDef> & Pick<BossDef, 'id' | 'name' | 'model' | 'title' | 'phases' | 'summons' | 'height' | 'hp' | 'dmg' | 'speed' | 'radius'>): BossDef =>
  ({ xp: 220, attack: 'slam', range: 3.6, windup: 0.8, cd: 2, weight: 0, from: 99, pack: [1, 1], ...b });
export const BOSSES: Record<string, BossDef> = {
  foreman: boss({ id: 'foreman', name: 'The Foreman', title: 'Shift Never Ends', model: 'Stan', height: 5, hp: 620, dmg: 17, speed: 3, radius: 1.5, summons: 'husk',
    phases: [{ until: 0.55, moves: ['slam', 'charge', 'slam', 'summon'], rest: 1.5 }, { until: 0, moves: ['charge', 'charge', 'mortar', 'slam', 'summon'], rest: 1.05 }] }),
  matriarch: boss({ id: 'matriarch', name: 'Brood Matriarch', title: 'Mother of the Vaults', model: 'Alien_Scolitex', height: 4.8, hp: 680, dmg: 17, speed: 2.6, radius: 1.6, summons: 'spore', float: true,
    phases: [{ until: 0.6, moves: ['fan', 'mortar', 'fan', 'summon'], rest: 1.5 }, { until: 0, moves: ['ring', 'mortar', 'summon', 'fan', 'slam', 'ring'], rest: 1.1 }] }),
  choir: boss({ id: 'choir', name: 'The Choir', title: 'Every Voice Aboard', model: 'Mike', height: 5.6, hp: 820, dmg: 17, speed: 2.6, radius: 1.6, summons: 'gunner', tint: '#ffd98a',
    phases: [{ until: 0.66, moves: ['fan', 'beams', 'ring', 'slam'], rest: 1.4 }, { until: 0.33, moves: ['spiral', 'beams', 'summon', 'mortar'], rest: 1.2 }, { until: 0, moves: ['beams', 'spiral', 'charge', 'mortar', 'ring'], rest: 0.85 }] }),
};
export type Trait = 'Swift' | 'Volatile' | 'Shielded' | 'Arcing' | 'Mending';
export const TRAITS: Trait[] = ['Swift', 'Volatile', 'Shielded', 'Arcing', 'Mending'];
export const ELITE_NAMES = ['Null', 'Rust', 'Cinder', 'Vesper', 'Marrow', 'Ohm', 'Tallow', 'Grist', 'Sable', 'Quill'];
