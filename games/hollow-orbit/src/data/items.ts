export type Slot = 'weapon' | 'helm' | 'core' | 'gloves' | 'boots' | 'implant' | 'relay';
export type WeaponKind = 'blade' | 'hammer' | 'pistol';
export type Rarity = 0 | 1 | 2 | 3;
export const SLOTS: Slot[] = ['weapon', 'helm', 'core', 'gloves', 'boots', 'implant', 'relay'];
export const SLOT_NAME: Record<Slot, string> = { weapon: 'Weapon', helm: 'Helm', core: 'Core plate', gloves: 'Gloves', boots: 'Boots', implant: 'Implant', relay: 'Relay' };
export const RARITY = [
  { name: 'Standard', color: '#c3ccd6', mult: 1 },
  { name: 'Enhanced', color: '#4db4ff', mult: 1.06 },
  { name: 'Prototype', color: '#ffd24a', mult: 1.12 },
  { name: 'Exotic', color: '#ff7a2f', mult: 1.2 },
] as const;

export type StatKey = 'dmgPct' | 'crit' | 'critDmg' | 'aspd' | 'life' | 'lifePct' | 'armorPct' | 'regenE' | 'loh' | 'speed' | 'skill' | 'cdr' | 'find';
/** base = value at item level 1; grow = scales with item level; tier = lowest rarity that can roll it */
export interface Affix { key: StatKey; label: string; base: [number, number]; grow: boolean; tier: Rarity; pct: boolean; slots?: Slot[] }
export const AFFIXES: Affix[] = [
  { key: 'dmgPct', label: 'damage', base: [5, 12], grow: false, tier: 1, pct: true },
  { key: 'life', label: 'maximum health', base: [12, 22], grow: true, tier: 1, pct: false },
  { key: 'armorPct', label: 'armour', base: [8, 18], grow: false, tier: 1, pct: true, slots: ['helm', 'core', 'gloves', 'boots', 'relay'] },
  { key: 'regenE', label: 'energy per second', base: [0.8, 1.8], grow: false, tier: 1, pct: false },
  { key: 'loh', label: 'health on hit', base: [1, 2.2], grow: true, tier: 1, pct: false, slots: ['weapon', 'gloves', 'implant', 'relay'] },
  { key: 'speed', label: 'movement speed', base: [4, 9], grow: false, tier: 1, pct: true, slots: ['boots'] },
  { key: 'find', label: 'better loot', base: [8, 18], grow: false, tier: 1, pct: true, slots: ['helm', 'gloves', 'implant', 'relay'] },
  { key: 'crit', label: 'critical chance', base: [3, 7], grow: false, tier: 1, pct: true, slots: ['weapon', 'helm', 'gloves', 'implant', 'relay'] },
  { key: 'critDmg', label: 'critical damage', base: [14, 32], grow: false, tier: 2, pct: true, slots: ['weapon', 'gloves', 'implant', 'relay'] },
  { key: 'aspd', label: 'attack speed', base: [5, 10], grow: false, tier: 2, pct: true, slots: ['weapon', 'gloves', 'implant'] },
  { key: 'skill', label: 'skill damage', base: [8, 18], grow: false, tier: 2, pct: true },
  { key: 'cdr', label: 'cooldown reduction', base: [4, 8], grow: false, tier: 2, pct: true, slots: ['helm', 'core', 'implant', 'relay'] },
  { key: 'lifePct', label: 'maximum health', base: [5, 10], grow: false, tier: 2, pct: true, slots: ['core', 'implant', 'relay'] },
];

export interface Base { id: string; slot: Slot; names: string[]; kind?: WeaponKind; dmg?: number; armor?: number }
export const BASES: Base[] = [
  { id: 'blade', slot: 'weapon', kind: 'blade', names: ['Plasma Cutter', 'Arc Sabre', 'Monofilament Edge'], dmg: 10 },
  { id: 'hammer', slot: 'weapon', kind: 'hammer', names: ['Hull Breaker', 'Pulse Maul', 'Gravity Sledge'], dmg: 17 },
  { id: 'pistol', slot: 'weapon', kind: 'pistol', names: ['Rivet Gun', 'Rail Pistol', 'Ion Repeater'], dmg: 7.6 },
  { id: 'helm', slot: 'helm', names: ['Visor', 'Rebreather', 'Halo Rig'], armor: 6 },
  { id: 'core', slot: 'core', names: ['Hull Vest', 'Reactive Plate', 'Lattice Shell'], armor: 11 },
  { id: 'gloves', slot: 'gloves', names: ['Grips', 'Servo Gauntlets', 'Conductor Gloves'], armor: 5 },
  { id: 'boots', slot: 'boots', names: ['Mag Boots', 'Thruster Boots', 'Void Treads'], armor: 5 },
  { id: 'implant', slot: 'implant', names: ['Neural Shunt', 'Adrenal Pump', 'Ghost Lobe'] },
  { id: 'relay', slot: 'relay', names: ['Signal Relay', 'Capacitor Ring', 'Echo Coil'] },
];
export const PREFIX = ['Scorched', 'Tuned', 'Overclocked', 'Phantom', 'Volatile', 'Hardened', 'Silent', 'Redline', 'Fractal', 'Haunted'];
export const SUFFIX = ['of the Ninth Dock', 'of Static', 'of the Long Dark', 'of Hesper', 'of Recoil', 'of the Drowned Signal', 'of Teeth', 'of Clear Skies'];

export type Power = 'chain' | 'afterimage' | 'detonate' | 'swarm' | 'barrage' | 'bulwark' | 'split' | 'feedback';
export const EXOTICS: { power: Power; name: string; base: string; text: string; flavour: string }[] = [
  { power: 'chain', name: "Lightkeeper's Edge", base: 'blade', text: 'Primary attacks arc lightning to 2 nearby enemies.', flavour: 'It still hums the harbour song.' },
  { power: 'detonate', name: 'Last Argument', base: 'hammer', text: 'Enemies you kill explode for 60% of your damage.', flavour: 'There was no second argument.' },
  { power: 'split', name: 'Two-Faced Liar', base: 'pistol', text: 'Primary shots split into 3.', flavour: 'One of them is always true.' },
  { power: 'afterimage', name: 'Yesterday Boots', base: 'boots', text: 'Dodging leaves a blast where you stood.', flavour: 'You were never really there.' },
  { power: 'swarm', name: 'Shepherd Crown', base: 'helm', text: 'Hunter Drone deploys 2 extra drones.', flavour: 'They follow. They always follow.' },
  { power: 'barrage', name: 'Hand of Noon', base: 'gloves', text: 'Orbital Lance strikes 2 more times.', flavour: 'Somewhere above, a door opens.' },
  { power: 'bulwark', name: 'Coffin for One', base: 'core', text: 'Below 35% health you take 45% less damage.', flavour: 'Occupancy: one. Vacancy: always.' },
  { power: 'feedback', name: 'Choirbreaker', base: 'relay', text: 'Critical hits cut all cooldowns by 0.4 s.', flavour: 'A single wrong note.' },
];
