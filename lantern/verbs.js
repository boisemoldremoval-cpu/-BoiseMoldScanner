// Nine verbs, and which of them fits what.
"use strict";
const SAME = { "take lamp": "look", "use cart": "take", "open cart": "take", "use scroll": "take", "open scroll": "take", "use hay": "take", "use pillow": "take", "use cloth": "take", "pull cloth": "take", "use basket": "take", "open basket": "take", "use rope": "take", "pull rope": "take", "use clover": "take", "pull clover": "take", "use crate": "take", "use palm": "take", "pull palm": "take", "use basin": "take", "use jug": "take", "use towel": "take", "pull towel": "take", "push inn": "use", "talk inn": "use", "take manger": "use", "push bushes": "use", "open bushes": "use", "pull bushes": "use", "use mary": "talk", "use joseph": "talk", "use keeper": "talk", "use eli": "talk", "use peter": "talk", "use boy": "talk", "use eli2": "talk", "use magda": "talk", "use thomas": "talk", "use sheepfold": "talk", "take fire": "use", "push boat": "use", "take ox": "use", "use bird": "talk", "talk tomb": "look", "talk star": "take", "use star": "take", "take woolly": "use", "pull stone": "push", "use stone": "push", "take flowers": "look", "use wall": "talk", "take net": "use", "talk manger": "look", "take biscuit": "use", "use window": "open", "talk boat": "look" };
Object.assign(SAME, LATER); for (const r in ROOM) for (const p of ROOM[r].spots) if (p.edge) SAME["open " + p.id] = SAME["walk " + p.id] = "use";
const means = (v, id) => DO[`${v} ${id}`] ? v : SAME[`${v} ${id}`] || v;
const HINGE = {}, HSND = {}, isOpen = () => false, hinges = () => {}; // nothing here has a lid that stays open

// ---------- which verb fits, and what the sentence says
const PREFER = {};
function smart(p) { // the lit verb: look at something new, then the obvious thing to do with it
  const v = val(p.v), id = p.id; if (p.edge) return "open"; if (v !== "look" || !S.seen[id]) return v; if (HINGE[id] && id !== "portrait" && isOpen(id)) return "close"; const u = DO[`use ${id}`] ? "use" : DO[`take ${id}`] ? "take" : HINGE[id] ? "open" : v; return u === "use" && PREFER[id] || u; }
const verbName = v => VERBS.find(q => q[0] === v)[1];
const sentence = p => { const n = p ? val(p.name) : "..."; return held ? `${verb === "give" ? "Give" : "Use"} ${ITEM[held][0]} ${verb === "give" ? "to" : "with"} ${n}` : verb === "give" ? "Give what?" : verb || p ? `${verbName(verb || smart(p))} ${n}` : ""; };
const suits = (v, id) => !!DO[`${v} ${id}`] && (true); // worth offering on the icon ring
async function onItem(v, i) { // a verb used on something in your pockets
  const h = S.hero; verb = null; if (v === "look") return run(() => say(h, ITEM[i][1])); await run(async () => { const t = HANDY[`${v} ${i}`]; await say(h, t || (v === "take" ? ODD.mine[h] : shrug(v))); }); }

// ---------- putting your back into it
function shove_(id, v = "push") { const n = nodeAt(id); if (!n || !can()) return; const A = heroA[S.hero], side = Math.sign(n.g.getWorldPosition(V3()).x - posOf(A).x) || 1, dir = v === "push" ? side : -side; objSound(id, n);
  if (n.A) { n.A.lv += dir * .3; n.A.slap?.(dir * 2.4, .6); n.A.move(v === "push" ? "hop" : "bounce"); return; } if (n.shoved) return; n.shoved = 1; sound("scrape", .8); setTimeout(() => sound("heave", .5), 160); const g = n.g, x = g.position.x; burst(spotXY(n, 0, .15, .5), "#e8d8c0", 12, .8); tw(k => { g.position.x = k === 1 ? x : x + dir * .11 * Math.sin(Math.min(1, k * 2.4) * Math.PI / 2) * (k < .5 ? 1 : 1 - (k - .5) * 2) + Math.sin(k * 60) * .008 * (1 - k); if (k === 1) n.shoved = 0; }, 620); }
const BODY = { open: 1, close: 1, push: 1, pull: 1 };
async function heave(v, id) { // used by gesture(): lean in, or lean back, twice for the heavy stuff
  const A = heroA[S.hero]; if (v === "open" || v === "close") { if (!HINGE[id]) { const n = nodeAt(id); if (n?.A) n.A.move("nod"); else if (n) wob3(n.g, .3); objSound(id, n); setTimeout(() => sound(v === "open" ? "openS" : "closeS", .7), 90); } return; } A.feel("angry", 900); for (let k = 0; k < 2; k++) { A.pv += v === "push" ? .3 : -.34; A.lv += v === "pull" ? .1 : 0; shove_(id, v); await wait(330); } }
