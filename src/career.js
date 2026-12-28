// What the player has done so far, and the outfits it earns. Kept in this browser, and with their account when the page can.
const c = (r, g, b) => [r, g, b];
export const OUTFITS = { // colours of each garment. wear/legs: [r, g, b, how far the cloth is dyed]
  classic: { name: 'Classic', dot: '#8a3a32' },
  midnight: { name: 'Midnight', dot: '#2f4a86', need: r => r.won >= 1, how: 'Win a match', a: { wear: [.10, .16, .36, .85], coat: c(.012, .020, .055), lining: c(.42, .30, .08), felt: c(.012, .017, .040) }, b: { wear: [.03, .06, .22, 1], legs: [.030, .040, .085, 1], coat: c(.022, .042, .125), lining: c(.36, .36, .40), ribbon: c(.05, .10, .34), plume: c(.10, .22, .85) } },
  forest: { name: 'Forest', dot: '#3f6b45', need: r => r.won >= 3, how: 'Win 3 matches', a: { wear: [.13, .24, .12, .85], coat: c(.020, .042, .018), lining: c(.46, .24, .05), felt: c(.030, .042, .022) }, b: { wear: [.05, .15, .05, 1], legs: [.055, .042, .022, 1], coat: c(.030, .085, .036), lining: c(.42, .26, .07), ribbon: c(.36, .24, .05), plume: c(.16, .50, .16) } },
  ivory: { name: 'Ivory', dot: '#d9cdb4', need: r => r.best >= 3, how: 'Win 3 in a row', a: { wear: [.62, .54, .42, .9], coat: c(.36, .31, .23), lining: c(.055, .075, .13), felt: c(.40, .35, .27) }, b: { wear: [.42, .28, .08, 1], legs: [.30, .25, .18, 1], coat: c(.44, .37, .28), lining: c(.05, .09, .13), ribbon: c(.50, .42, .30), plume: c(.90, .82, .70) } },
  onyx: { name: 'Onyx', dot: '#26231f', need: r => r.won >= 10, how: 'Win 10 matches', a: { wear: [.050, .047, .045, .95], coat: c(.011, .010, .010), lining: c(.50, .33, .07), felt: c(.012, .012, .012) }, b: { wear: [.02, .02, .02, 1], legs: [.018, .017, .017, 1], coat: c(.020, .018, .018), lining: c(.50, .34, .08), ribbon: c(.42, .28, .06), plume: c(.10, .10, .11) } },
  plum: { name: 'Plum', dot: '#70407f', need: r => r.online >= 1, how: 'Beat a friend', a: { wear: [.27, .11, .32, .85], coat: c(.050, .014, .058), lining: c(.12, .32, .28), felt: c(.036, .014, .042) }, b: { wear: [.16, .04, .20, 1], legs: [.045, .026, .055, 1], coat: c(.115, .030, .130), lining: c(.12, .32, .28), ribbon: c(.30, .08, .34), plume: c(.52, .16, .60) } },
};
const ZERO = { played: 0, won: 0, streak: 0, best: 0, online: 0, dmg: 0, shots: 0, hits: 0, heads: 0, built: 0, form: 0 };
const clean = r => { const o = { ...ZERO }; if (r && typeof r === 'object') for (const k in o) if (Number.isFinite(r[k])) o[k] = k === 'form' ? Math.max(-1, Math.min(1, r[k])) : Math.max(0, r[k]); return o; };
export class Career {
  constructor(set, save, changed) { this.set = set; this.save = save; this.changed = changed; this.rec = set.rec = clean(set.rec); this.cloud(); }
  async cloud() { // the fuller record wins, so clearing one device never loses it
    try { const use = globalThis.claude?.use; if (!use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = await user?.id(); if (!db || !id) return; const doc = db.doc(`data/users/${id}/career`), s = await doc.get(), far = s.exists ? clean(s.data()) : null; if (!far && s.metadata?.fromCache) return; this.doc = doc; if (far && far.played > this.rec.played) { Object.assign(this.rec, far); this.save(); this.changed(); } else if (this.rec.played > (far?.played || 0)) this.push(); } catch { }
  }
  push() { if (!this.doc) return; const v = { ...this.rec }; this.line = (this.line || Promise.resolve()).then(() => this.doc.set(v)).catch(() => { }); }
  has(k) { return !OUTFITS[k]?.need || OUTFITS[k].need(this.rec); }
  finish(won, online, s) { // returns the outfits this match earned
    const r = this.rec, had = Object.keys(OUTFITS).filter(k => this.has(k)); r.played++; if (won) { r.won++; r.streak++; r.best = Math.max(r.best, r.streak); if (online) r.online++; } else r.streak = 0; if (!online) r.form = Math.max(-1, Math.min(1, r.form + (won ? .25 : -.35))); for (const k of ['dmg', 'shots', 'hits', 'heads', 'built']) r[k] += Math.round(s[k]); this.save(); this.push(); this.changed(); return Object.keys(OUTFITS).filter(k => this.has(k) && !had.includes(k));
  }
  line1() { const r = this.rec; return !r.played ? '' : r.streak > 1 ? `${r.streak} wins in a row. ${r.won} of ${r.played} won` : `${r.won} of ${r.played} ${r.played === 1 ? 'match' : 'matches'} won`; }
  rows() { const r = this.rec; return [['Matches played', r.played], ['Matches won', r.won], ['Win streak', r.streak], ['Best streak', r.best], ['Friends beaten', r.online], ['Damage dealt', r.dmg.toLocaleString('en-US')], ['Accuracy', r.shots ? Math.round(r.hits / r.shots * 100) + '%' : '0%'], ['Headshots', r.heads], ['Pieces built', r.built]]; }
}
