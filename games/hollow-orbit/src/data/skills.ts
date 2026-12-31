export type SkillId = 'nova' | 'blink' | 'arc' | 'drone' | 'lance' | 'overdrive';
export interface Skill { id: SkillId; name: string; level: number; cost: number; cd: number; dmg: number; text: string; icon: string; color: string }
export const SKILLS: Skill[] = [
  { id: 'nova', name: 'Shock Nova', level: 1, cost: 20, cd: 4, dmg: 1.7, text: 'Blast everything around you, knocking it back and slowing it.', icon: 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.500 15.500L19 19M19 5l-3.500 3.500M8.500 15.500L5 19', color: '#5ff0ff' },
  { id: 'blink', name: 'Phase Strike', level: 2, cost: 18, cd: 5, dmg: 2.1, text: 'Dash through enemies toward the pointer, cutting all in your path. You cannot be hit while dashing.', icon: 'M3 18L14 7M14 7H8M14 7v6M13 20l8-8M17 20l4-4', color: '#b58cff' },
  { id: 'arc', name: 'Arc Lightning', level: 3, cost: 24, cd: 3.2, dmg: 1.5, text: 'A bolt that leaps between up to 6 enemies.', icon: 'M13 2L5 13h6l-1 9 9-12h-6z', color: '#8fd3ff' },
  { id: 'drone', name: 'Hunter Drone', level: 5, cost: 32, cd: 14, dmg: 0.55, text: 'Deploy a drone that shoots nearby enemies for 10 seconds.', icon: 'M12 9a3 3 0 100 6 3 3 0 000-6zM4 6h4M16 6h4M6 6l4 4M18 6l-4 4M4 18h4M16 18h4M6 18l4-4M18 18l-4-4', color: '#7dffb0' },
  { id: 'lance', name: 'Orbital Lance', level: 7, cost: 40, cd: 10, dmg: 4.6, text: 'Call a beam down on the pointer after a short delay.', icon: 'M12 2v14M8 5v8M16 5v8M4 20a8 3 0 0016 0 8 3 0 00-16 0', color: '#ffb45e' },
  { id: 'overdrive', name: 'Overdrive', level: 9, cost: 30, cd: 24, dmg: 0, text: 'For 8 seconds: 35% more damage, 30% faster attacks and movement.', icon: 'M4 15a8 8 0 1116 0M12 15l4-6M7 19h10', color: '#ff5c7a' },
];
export const MAX_RANK = 10;
export const RANK_BONUS = 0.14;
