export interface Sector { name: string; accent: number; css: string; ambient: number; sky: number; fog: number; floors: string[]; wall: string[]; tint: 'red' | 'blue' | 'plain'; boss: string }
export const SECTORS: Sector[] = [
  { name: 'Cargo Decks', accent: 0xff8a3c, css: '#ff8a3c', ambient: 0x3a4660, sky: 0x9fb8ff, fog: 0x07090f, floors: ['Platform_Metal', 'Platform_Squares', 'Platform_Metal2', 'Platform_X'], wall: ['WallBand_Straight', 'WallBand_Straight', 'WallWindow_Straight'], tint: 'red', boss: 'foreman' },
  { name: 'Gene Vaults', accent: 0x42ffb0, css: '#42ffb0', ambient: 0x2c5550, sky: 0x9fffe0, fog: 0x040c0b, floors: ['Platform_Simple2', 'Platform_Squares', 'Platform_3Plates', 'Platform_CenterPlate'], wall: ['WallAstra_Straight', 'WallAstra_Straight', 'WallWindow_Straight'], tint: 'plain', boss: 'matriarch' },
  { name: 'Reactor Cathedral', accent: 0xff3d6e, css: '#ff3d6e', ambient: 0x503050, sky: 0xffb0c8, fog: 0x0d0509, floors: ['Platform_DarkPlates', 'Platform_X', 'Platform_CenterPlate', 'Platform_DarkPlates'], wall: ['WallBand_Straight', 'WallWindow_Straight', 'WallBand_Straight'], tint: 'red', boss: 'choir' },
  { name: 'Deep Grid', accent: 0x6f7dff, css: '#6f7dff', ambient: 0x343a78, sky: 0xb0b8ff, fog: 0x05060f, floors: ['Platform_X', 'Platform_DarkPlates', 'Platform_3Plates', 'Platform_Metal'], wall: ['WallWindow_Straight', 'WallBand_Straight', 'WallAstra_Straight'], tint: 'blue', boss: 'choir' },
];
export const HUB: Sector = { name: 'Dock Nine', accent: 0x55c8ff, css: '#55c8ff', ambient: 0x4a5f80, sky: 0xcfe4ff, fog: 0x060a12, floors: ['Platform_Squares', 'Platform_Metal', 'Platform_CenterPlate', 'Platform_3Plates'], wall: ['WallAstra_Straight', 'WallWindow_Straight', 'WallBand_Straight'], tint: 'plain', boss: '' };
export const FINAL_FLOOR = 6;
export const sectorIndex = (f: number) => (f > FINAL_FLOOR ? 3 : Math.floor((f - 1) / 2));
export const sectorOf = (f: number) => (f <= 0 ? HUB : SECTORS[sectorIndex(f)]);
export const isBossFloor = (f: number) => (f > FINAL_FLOOR ? f % 3 === 0 : f > 0 && f % 2 === 0);
export const bossOf = (f: number) => (f > FINAL_FLOOR ? ['foreman', 'matriarch', 'choir'][(f / 3) % 3] : sectorOf(f).boss);
