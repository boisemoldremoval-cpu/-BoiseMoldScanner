export const RARITY = [{ name: 'Worn', color: '#aeb4b8', k: 1 }, { name: 'Tuned', color: '#5fb39a', k: 1.06 }, { name: 'Prime', color: '#e0813f', k: 1.12 }, { name: 'Relic', color: '#e8c54a', k: 1.18 }];
// view: model scale, grip / off-hand / muzzle points in model units (barrel along +x)
export const GUNS = {
  rifle: { name: 'Harrier', type: 'Assault rifle', dmg: 30, rate: 5.6, mag: 30, reload: 2.2, spread: .02, ads: .0035, bloom: .006, kick: .011, ammo: 'light', auto: true, head: 1.6, struct: 30, far: 60, snd: 'rifle', view: { s: .165, grip: [.05, -.42, 0], fore: [1.75, -.02, 0], muzzle: [3.62, .3, 0], sight: .72, back: .06 } },
  smg: { name: 'Wasp', type: 'Submachine gun', dmg: 17, rate: 11, mag: 28, reload: 1.9, spread: .03, ads: .014, bloom: .0045, kick: .006, ammo: 'light', auto: true, head: 1.5, struct: 22, far: 28, snd: 'smg', view: { s: .19, grip: [.02, -.42, 0], fore: [1.15, -.12, 0], muzzle: [2.2, .3, 0], sight: .7, back: .02 } },
  shotgun: { name: 'Thumper', type: 'Pump shotgun', dmg: 10.5, pellets: 9, rate: 1.05, mag: 6, reload: .55, shells: true, spread: .055, ads: .042, bloom: 0, kick: .05, ammo: 'shell', head: 1.4, struct: 12, far: 14, snd: 'shotgun', view: { s: .165, grip: [-.25, -.2, 0], fore: [1.95, -.12, 0], muzzle: [4.32, .2, 0], sight: .42, back: .05 } },
  sniper: { name: 'Longbow', type: 'Bolt-action rifle', dmg: 98, rate: .72, mag: 4, reload: 2.8, spread: .05, ads: 0, bloom: 0, kick: .07, ammo: 'heavy', head: 2.3, struct: 80, far: 200, scope: true, snd: 'sniper', view: { s: .95, grip: [-.24, -.03, 0], fore: [.16, -.02, 0], muzzle: [.6, .035, 0], sight: .085, back: .05 } },
  pistol: { name: 'Sidekick', type: 'Service pistol', dmg: 23, rate: 5.6, mag: 14, reload: 1.4, spread: .018, ads: .006, bloom: .007, kick: .012, ammo: 'light', head: 1.7, struct: 18, far: 34, snd: 'pistol', view: { s: 1, grip: [.015, -.005, 0], fore: [0, -.02, 0], muzzle: [.165, .066, 0], sight: .085, back: -.12, oneHand: true } },
};
export const ITEMS = {
  bandage: { name: 'Field dressing', hp: 25, cap: 75, time: 2.4, stack: 10, give: 5, color: '#aeb4b8' }, medkit: { name: 'Trauma kit', hp: 100, cap: 100, time: 6, stack: 3, give: 1, color: '#e0813f' },
  plate: { name: 'Armor plate', armor: 50, cap: 100, time: 2.6, stack: 6, give: 2, color: '#5fb39a' }, frag: { name: 'Frag grenade', frag: true, stack: 6, give: 2, color: '#e0813f' },
};
export const AMMO = { light: { name: 'Light rounds', give: 40, max: 300 }, heavy: { name: 'Heavy rounds', give: 8, max: 40 }, shell: { name: 'Shells', give: 10, max: 60 } };
export const gun = (id, rar = 0) => ({ gun: id, rar, mag: GUNS[id].mag });
export const stack = (id, n = ITEMS[id].give) => ({ item: id, n });
export const label = it => it.gun ? GUNS[it.gun].name : ITEMS[it.item].name;
