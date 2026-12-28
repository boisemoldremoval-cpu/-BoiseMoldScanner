// Shardfall content: factions, units, buildings, maps. Distances in cells, times in seconds, speeds in cells/s.
const DATA = (() => {
  const races = [
    { id: 'v', name: 'Vanguard', tag: 'Exiled miners with stolen artillery', how: 'Builds anywhere, repairs everything. Fragile infantry, brutal siege guns.', perks: ['Riggers can repair', 'Build on any ground', 'Siege from 12 cells away', 'Buildings lift off and fly'], power: { name: 'Orbital lance', text: 'Two seconds after the mark, 170 damage falls from the sky.' } },
    { id: 'm', name: 'Mycel', tag: 'One mind, spreading underfoot', how: 'Every unit hatches from larvae at the Heart. Heals and runs faster on growth.', perks: ['Three larvae per Heart, any unit from each', 'All wounds slowly heal', 'Fast on its own growth'], power: { name: 'Eruption', text: 'Eight short-lived Skitters burst out of the ground anywhere you can see.' } },
    { id: 'a', name: 'Auric', tag: 'Light that learned to hold a blade', how: 'Few, costly, shielded. Shields refill out of combat, so retreat and return.', perks: ['Shields recharge after 7 s', 'One worker can start many buildings', 'Blink, storm and beam'], power: { name: 'Stillness', text: 'Enemies in the field move and fire at a third of their speed for 6 seconds.' } }
  ];
  const T = {};
  // w: [damage, cooldown, range, splash, projectileSpeed(0=instant), hitsAir, hitsGround, bonus vs heavy]
  const U = (id, race, name, m, g, t, sup, hp, sh, ar, sp, r, sight, heavy, air, w, from, x = {}) => T[id] = { id, kind: 'u', race, name, m, g, t, sup, hp, sh, ar, sp, r, sight, heavy, air, w: w && { d: w[0], cd: w[1], rg: w[2], spl: w[3], pr: w[4], air: w[5], gnd: w[6], bh: w[7] || 0 }, from, n: 1, ...x };
  U('v_wrk', 0, 'Rigger', 50, 0, 11, 1, 45, 0, 0, 3.2, .36, 7, 0, 0, [4, 1.2, .3, 0, 0, 0, 1], 'v_hq', { role: 'wrk', text: 'Mines, builds, repairs.' });
  U('v_inf', 0, 'Trooper', 50, 0, 14, 1, 55, 0, 0, 2.8, .36, 8, 0, 0, [6.9, .68, 5, 0, 0, 1, 1], 'v_t1', { role: 'core', strip: 1.1, text: 'Cheap rifle that hits air and ground. Slugs hit shields a little harder.', ab: { id: 'stim', name: 'Adrenal', kind: 'self', cd: 9, text: 'Lose 10 life. Move and fire 50% faster for 8 s.' } });
  U('v_fir', 0, 'Scorcher', 90, 25, 18, 2, 120, 0, 1, 2.5, .44, 7, 0, 0, [15.5, 1.1, 2.2, 1.5, 0, 0, 1], 'v_t1', { role: 'splash', strip: .6, req: 'v_lab', text: 'Fire cone that melts swarms. Weak against shields.' });
  U('v_sge', 0, 'Longbow', 150, 75, 26, 3, 160, 0, 1, 2.2, .7, 9, 1, 0, [15, 1.2, 6, 0, 16, 0, 1, 14], 'v_t2', { role: 'siege', text: 'Tank that becomes a fortress gun.', ab: { id: 'siege', name: 'Deploy', kind: 'self', cd: 2, text: 'Anchor for range 12 and heavy splash. Cannot move, or hit up close.' } });
  U('v_air', 0, 'Kestrel', 140, 75, 26, 2, 125, 0, 0, 4, .6, 9, 0, 1, [11, .8, 5, 0, 20, 1, 1, 5], 'v_t3', { role: 'air', en: 200, text: 'Fast gunship that can vanish.', ab: { id: 'cloak', name: 'Ghost field', kind: 'self', cd: 1, cost: 25, text: 'Invisible until switched off or out of energy. Only detectors see it.' } });
  U('v_big', 0, 'Warden', 300, 200, 45, 6, 420, 0, 3, 2, 1, 9, 1, 0, [32, 1.2, 6.5, .8, 22, 1, 1], 'v_t2', { role: 'big', en: 200, req: 'v_t3', text: 'Walking fortress.', ab: { id: 'barrage', name: 'Barrage', kind: 'point', rg: 9, cd: 3, cost: 75, text: 'Rockets deal 65 damage in a wide area.' } });
  U('m_wrk', 1, 'Tender', 50, 0, 11, 1, 40, 0, 0, 3.2, .36, 7, 0, 0, [4, 1.2, .3, 0, 0, 0, 1], 'm_hq', { role: 'wrk', text: 'Mines. Becomes the building it plants.' });
  U('m_inf', 1, 'Skitter', 50, 0, 15, .5, 38, 0, 0, 4.1, .3, 8, 0, 0, [5.5, .55, .25, 0, 0, 0, 1], 'm_hq', { role: 'core', req: 'm_t1', n: 2, strip: 1.6, text: 'Hatches in pairs. Surround and shred. Claws bite into shields.' });
  U('m_bst', 1, 'Burster', 40, 25, 15, 1, 32, 0, 0, 3.6, .36, 7, 0, 0, [38, 1, .3, 2, 0, 0, 1], 'm_hq', { role: 'splash', req: 'm_lab', suicide: 1, text: 'Runs in. Explodes.', ab: { id: 'pop', name: 'Detonate', kind: 'self', cd: 0, text: 'Explode right now.' } });
  U('m_rng', 1, 'Spitter', 75, 25, 18, 2, 116, 0, 1, 2.9, .45, 8, 0, 0, [13, 1, 5, 0, 15, 1, 1], 'm_hq', { role: 'siege', strip: 1.3, req: 'm_t2', text: 'Sturdy acid thrower, hits air and ground. Acid eats shields.', ab: { id: 'dig', name: 'Dig in', kind: 'self', cd: 1, text: 'Burrow out of sight: heal 9 a second and take half damage, but cannot act. Only detectors see it.' } });
  U('m_air', 1, 'Drifter', 100, 90, 25, 2, 125, 0, 0, 4.2, .55, 9, 0, 1, [9, 1, 3.5, 0, 14, 1, 1], 'm_hq', { role: 'air', req: 'm_t3', bounce: 1, text: 'Flying ray. Its barbs bounce to a second target.' });
  U('m_big', 1, 'Behemoth', 275, 175, 42, 6, 520, 0, 4, 2.9, 1, 9, 1, 0, [32, .95, .6, 1.5, 0, 0, 1], 'm_hq', { role: 'big', req: 'm_t3', text: 'A hill with tusks.', ab: { id: 'roar', name: 'War cry', kind: 'self', cd: 22, text: 'Nearby allies attack 40% faster for 6 s.' } });
  U('a_wrk', 2, 'Mote', 50, 0, 11, 1, 20, 22, 0, 3.2, .36, 7, 0, 0, [4, 1.2, .3, 0, 0, 0, 1], 'a_hq', { role: 'wrk', text: 'Mines. Calls in buildings and flies on.' });
  U('a_inf', 2, 'Lancer', 100, 0, 21, 2, 100, 45, 1, 3.05, .42, 8, 0, 0, [14.5, .95, .5, 0, 0, 0, 1], 'a_t1', { role: 'core', text: 'Shielded duellist.' });
  U('a_rng', 2, 'Prism', 125, 50, 26, 2, 75, 65, 1, 3, .46, 9, 1, 0, [12.5, 1.15, 6, 0, 20, 1, 1, 6], 'a_t1', { role: 'core', req: 'a_lab', text: 'Ranged glass walker, hits air and ground.', ab: { id: 'blink', name: 'Blink', kind: 'point', rg: 7, cd: 10, text: 'Teleport up to 7 cells, even up cliffs.' } });
  U('a_cst', 2, 'Oracle', 75, 125, 30, 2, 45, 60, 0, 2.6, .42, 9, 0, 0, [7, 1.2, 5, 0, 16, 1, 1], 'a_t2', { role: 'siege', en: 200, text: 'Weak alone, terrifying behind a line.', ab: { id: 'storm', name: 'Storm', kind: 'point', rg: 8, cd: 2, cost: 75, text: 'Lightning deals 80 damage over 4 s to everything beneath, friends too.' } });
  U('a_air', 2, 'Seraph', 200, 125, 34, 3, 130, 110, 1, 3.8, .7, 10, 1, 1, [20, 1.05, 5, 0, 22, 1, 1, 6], 'a_t3', { role: 'air', en: 200, text: 'Heavy fighter that hides the army below it.', ab: { id: 'veil', name: 'Veil', kind: 'self', cd: 2, cost: 75, text: 'Ground allies within 5 cells turn invisible for 9 s. Only detectors see them.' } });
  U('a_big', 2, 'Monolith', 300, 200, 45, 6, 230, 170, 2, 2.3, .9, 10, 1, 0, [23, 1.25, 7, 1.6, 0, 0, 1], 'a_t2', { role: 'big', req: 'a_t3', text: 'Sweeping beam, long legs, no mercy.' });
  const B = (id, race, role, name, m, g, t, hp, sh, size, x = {}) => T[id] = { id, kind: 'b', race, role, name, m, g, t, hp, sh, size, ar: 1, sight: role === 'hq' ? 11 : 8, heavy: 1, air: 0, ...x };
  const names = [
    { hq: 'Command Rig', sup: 'Supply Stack', ref: 'Gas Pump', t1: 'Barracks', t2: 'Foundry', t3: 'Skyport', lab: 'Workshop', tur: 'Flak Nest' },
    { hq: 'Heart', sup: 'Spore Bloom', ref: 'Gas Sac', t1: 'Skitter Nest', t2: 'Acid Pit', t3: 'Elder Spire', lab: 'Mutation Pool', tur: 'Thorn Coil' },
    { hq: 'Beacon', sup: 'Obelisk', ref: 'Gas Siphon', t1: 'Threshold', t2: 'Reliquary', t3: 'Halo Dock', lab: 'Lens Forge', tur: 'Prism Spire' }];
  races.forEach((r, i) => {
    const p = r.id + '_', n = names[i], sh = i === 2 ? 1 : 0, k = i === 1 ? .85 : 1, H = v => sh ? Math.round(v * .55) : v, S = v => sh ? Math.round(v * .5) : 0, M = v => Math.round(v * k / 5) * 5;
    B(p + 'hq', i, 'hq', n.hq, i === 1 ? 325 : 400, 0, 62, H(1500), S(1500), 4, { food: 12, par: i === 1 ? 99 : 1, larva: i === 1 ? 3 : 0, en: 200, text: 'Workers return cargo here.' + (i === 1 ? ' Every unit hatches here from a larva.' : '') });
    B(p + 'sup', i, 'sup', n.sup, 100, 0, 18, H(400), S(400), 2, { food: 10, text: '+10 supply.' + (i === 2 ? ' Powers buildings within 7 cells.' : i === 1 ? ' Spreads growth.' : '') });
    B(p + 'ref', i, 'ref', n.ref, 75, 0, 18, H(500), S(500), 2, { text: 'Place on a gas vent. Three workers fill it.' });
    B(p + 't1', i, 't1', n.t1, M(150), 0, 30, H(900), S(900), 3, { par: 1, text: ['Trains Troopers and Scorchers.', 'Unlocks Skitters.', 'Trains Lancers and Prisms.'][i] });
    B(p + 'lab', i, 'lab', n.lab, M(125), i === 1 ? 25 : 50, 28, H(700), S(700), 3, { par: 1, req: p + 't1', text: 'Weapon and armour upgrades, commander power, and unlocks the ' + ['Scorcher.', 'Burster.', 'Prism.'][i] });
    B(p + 't2', i, 't2', n.t2, M(150), 100, 34, H(950), S(950), 3, { par: 1, req: p + 'lab', text: ['Builds Longbows and Wardens.', 'Unlocks Spitters.', 'Trains Oracles and Monoliths.'][i] });
    B(p + 't3', i, 't3', n.t3, M(175), 125, 38, H(950), S(950), 3, { par: 1, req: p + 't2', text: ['Builds Kestrels, unlocks Wardens.', 'Unlocks Drifters and Behemoths.', 'Builds Seraphs, unlocks Monoliths.'][i] });
    B(p + 'tur', i, 'tur', n.tur, 100, 0, 16, H(420), S(420), 2, { req: p + 't1', sight: 10, detect: 9, w: { d: 19, cd: .85, rg: 7, spl: 0, pr: 20, air: 1, gnd: 1, bh: 0 }, text: 'Hits air and ground, and reveals hidden enemies nearby.' });
    r.units = Object.keys(T).filter(x => T[x].kind === 'u' && T[x].race === i);
    r.builds = ['hq', 'sup', 'ref', 't1', 'lab', 't2', 't3', 'tur'].map(x => p + x);
  });
  T.min = { id: 'min', kind: 'r', name: 'Shard field', size: 1 }; T.rich = { id: 'rich', kind: 'r', name: 'Fallen shards', size: 1, rich: 1 }; T.gas = { id: 'gas', kind: 'r', name: 'Gas vent', size: 2 };
  const up = [{ m: 100, g: 100, t: 50 }, { m: 150, g: 150, t: 65 }, { m: 200, g: 200, t: 80 }];
  // building up a finished building: cost, seconds, and what it gives (IMPX: supply, work speed, gas a trip, turret damage and range)
  const imp = { hq: { m: 150, g: 75, t: 35, text: '+6 supply. Trains 30% faster.' }, sup: { m: 50, g: 0, t: 15, text: '+6 supply.' }, ref: { m: 75, g: 0, t: 18, text: 'Workers carry 25% more gas.' }, t1: { m: 100, g: 50, t: 25 }, t2: { m: 125, g: 75, t: 28 }, t3: { m: 125, g: 100, t: 30 }, lab: { m: 100, g: 75, t: 25, text: 'Research runs 30% faster.' }, tur: { m: 75, g: 25, t: 16, text: '25% more damage and 1 more range.' } };
  // Half of each map; the other half is the same turned 180 degrees. bases: [x, y, angle to minerals in degrees]
  const maps = [
    { name: 'Twin Mesas', text: 'High mains, one ramp each, a fortress hill in the middle.', high: [['r', -4, -4, 29, 27]], ramps: [[22, 26, 22, 33, 4]], center: 9, cramps: [[48, 37, 48, 43, 3]], rocks: [[36, 26, 3], [34, 60, 4], [58, 26, 3.4], [8, 62, 4]], bases: [[13, 12, 225], [19, 44, 180], [48, 10, 270], [10, 80, 135]], fall: [[34, 48], [48, 48], [70, 28]] },
    { name: 'Longwater Pass', text: 'Mains on opposite flanks. Two lanes and a ridge between them.', high: [['r', -4, 32, 25, 62], ['r', 40, 17, 56, 26]], ramps: [[24, 42, 32, 42, 4], [48, 25, 48, 31, 3]], center: 0, cramps: [], rocks: [[48, 48, 6], [33, 56, 3.2], [30, 28, 3.4], [62, 10, 3]], bases: [[12, 47, 180], [14, 20, 225], [16, 80, 135], [44, 8, 270]], fall: [[40, 40], [48, 36], [30, 70]] },
    { name: 'Open Basin', text: 'Low walls, short rush distance. Bring an army early.', high: [['r', 38, 3, 58, 13]], ramps: [[48, 12, 48, 18, 4]], center: 6, cramps: [[41, 48, 36, 48, 2.5]], rocks: [[32, 14, 3], [14, 34, 3.4], [36, 32, 2.6]], bases: [[22, 24, 225], [44, 26, 270], [12, 50, 180], [18, 80, 135]], fall: [[48, 48], [34, 62], [48, 34]] }
  ];
  races.forEach((r, i) => r.sweep = ['Radar sweep', 'Scent bloom', 'Far sight'][i]);
  // ENR: energy a second. LARVA: seconds per larva. SWEEP: energy for the headquarters scan
  return { N: 96, TPS: 20, CAP: 100, ENR: 1.4, LARVA: 5, SWEEP: 50, races, T, up, imp, maps };
})();
if (typeof module !== 'undefined') module.exports = DATA;
