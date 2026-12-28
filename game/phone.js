// Phones and tablets: the picture fills the screen, held sideways. If the phone itself will not turn the page
// (rotation lock), the whole page is drawn turned a quarter, and every finger position is turned to match.
"use strict";
let turned = false, viewPref = null, verbsOn = true; try { viewPref = localStorage.getItem("leftovers-view"); verbsOn = localStorage.getItem("leftovers-words") !== "0"; } catch (e) { /* storage may be blocked */ }
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* only for this visit then */ } };
const VP = () => turned ? [innerHeight, innerWidth] : [innerWidth, innerHeight]; // width and height as the game sees them
{ const X = Object.getOwnPropertyDescriptor(MouseEvent.prototype, "clientX").get, Y = Object.getOwnPropertyDescriptor(MouseEvent.prototype, "clientY").get, box = Element.prototype.getBoundingClientRect, under = Document.prototype.elementFromPoint;
  Object.defineProperty(MouseEvent.prototype, "clientX", { configurable: true, get() { return turned ? Y.call(this) : X.call(this); } });
  Object.defineProperty(MouseEvent.prototype, "clientY", { configurable: true, get() { return turned ? innerWidth - X.call(this) : Y.call(this); } });
  Element.prototype.getBoundingClientRect = function () { const b = box.call(this); return turned ? new DOMRect(b.top, innerWidth - b.right, b.height, b.width) : b; };
  Document.prototype.elementFromPoint = function (x, y) { return turned ? under.call(this, innerWidth - y, x) : under.call(this, x, y); }; }
function layout() { // decides how the page is laid out; called first thing in resize()
  const w = innerWidth, h = innerHeight, phone = Math.min(w, h) <= 520, touch = phone || matchMedia("(pointer: coarse)").matches, c = document.body.classList; turned = phone && viewPref === "side" && h > w; const [W, H] = VP(), wide = touch && W > H * 1.05;
  c.toggle("touch", touch); c.toggle("turned", turned); c.toggle("tall", touch && !wide); c.toggle("wide", wide); c.toggle("short", H <= 520); c.toggle("words", verbsOn || !touch); c.toggle("rails", wide && verbsOn); c.toggle("over", wide && !verbsOn); if (!wide || verbsOn) c.remove("bagopen");
  document.getElementById("turn").hidden = !(phone && h > w && !viewPref); document.getElementById("viewBtn").hidden = !(phone && h > w); document.getElementById("viewBtn").textContent = turned ? "Play upright" : "Play sideways"; document.getElementById("classicBtn").hidden = !touch; document.getElementById("classicBtn").textContent = verbsOn ? "Hide the verbs (icon ring)" : "Show the nine verbs";
}
function setView(v) { viewPref = v; keep("leftovers-view", v); if (v === "side") try { document.documentElement.requestFullscreen?.()?.then(() => screen.orientation?.lock?.("landscape"))?.catch(() => {}); } catch (e) { /* iPhones do not offer this; the page turns itself instead */ } resize(); if (playing) { snap = true; draw(); } }

// ---------- pockets in the corner
const bagOpen = on => { document.body.classList.toggle("bagopen", on); $("bag").setAttribute("aria-expanded", on); };
function bagFace() { const h = held && ITEM[held]; put("bag", h ? `<svg viewBox="0 0 64 64">${ICON[held]}</svg><b>×</b>` : `<svg viewBox="0 0 64 64"><path d="M22 18c0-14 20-14 20 0" fill="none" stroke="#1d1030" stroke-width="5"/><path d="M13 18h38l6 34c1 5-3 8-8 8H15c-5 0-9-3-8-8z" fill="#d8274a" stroke="#1d1030" stroke-width="4" stroke-linejoin="round"/><path d="M20 34h24v13H20z" fill="#ffe45e" stroke="#1d1030" stroke-width="3"/></svg>${S.inv[S.hero].length ? `<b>${S.inv[S.hero].length}</b>` : ""}`); $("bag").setAttribute("aria-label", h ? `Put away the ${h[0]}` : "Pockets"); }
// ---------- the ring of icons
const VICON = {
  look: `<path d="M5 32c14-23 40-23 54 0-14 23-40 23-54 0z" fill="#fff"/><circle cx="32" cy="32" r="11" fill="#19a5a0"/><circle cx="32" cy="32" r="5" fill="#1d1030"/>`,
  talk: `<path d="M8 10h48v32H34L20 56V42H8z" fill="#fff"/><path d="M18 21h28M18 31h19"/>`,
  take: `<path d="M20 34V16c0-6 8-6 8 0v-4c0-6 8-6 8 0v4c0-6 8-5 8 1v6c0-5 7-4 7 1v15c0 13-6 19-17 19-10 0-14-5-19-15l-5-9c-2-5 4-8 7-4z" fill="#ffd9b0"/>`,
  use: `<path d="M27 5h10l2 8 6 3 8-3 5 9-6 6v7l6 6-5 9-8-3-6 3-2 8H27l-2-8-6-3-8 3-5-9 6-6v-7l-6-6 5-9 8 3 6-3z" fill="#ffc53e"/><circle cx="32" cy="32" r="8" fill="#1d1030"/>`,
  open: `<path d="M12 58V8h26v50z" fill="#49c9c0"/><path d="M38 8l16 8v46l-16-4z" fill="#fff"/><circle cx="43" cy="36" r="2" fill="#1d1030"/>`, close: `<path d="M14 58V8h36v50z" fill="#ff7a8f"/><circle cx="42" cy="34" r="3" fill="#1d1030"/>`,
  push: `<path d="M50 8v48" stroke-width="8"/><path d="M6 24h18V12l18 20-18 20V40H6z" fill="#ffe45e"/>`, pull: `<path d="M52 8v48" stroke-width="8"/><path d="M44 24H26V12L8 32l18 20V40h18z" fill="#7dffea"/>`,
  go: `<path d="M8 24h26V10l24 22-24 22V40H8z" fill="#7dff8a"/>`, self: `<circle cx="32" cy="20" r="13" fill="#ffd9b0"/><path d="M9 58c0-28 46-28 46 0z" fill="#ff4f9a"/>` };
function coin(x, y, name, opts) { // opts: [icon, word, what it does]
  const c = $("coin"), b = $("stage").getBoundingClientRect(), n = opts.length, R = n > 4 ? 98 : n > 2 ? 86 : 78, angles = { 1: [-90], 2: [-138, -42], 3: [-160, -90, -20], 4: [-180, -120, -60, 0] }[n] || opts.map((o, i) => -90 + i * 360 / n);
  c.innerHTML = `<b></b>${opts.map((o, i) => `<button data-n="${i}" style="left:${Math.cos(angles[i] * Math.PI / 180) * R}px;top:${Math.sin(angles[i] * Math.PI / 180) * R}px"><svg viewBox="0 0 64 64">${VICON[o[0]]}</svg>${o[1]}</button>`).join("")}`; c.firstChild.textContent = name; c.hidden = false; $("nametag").hidden = true;
  c.style.left = clamp(x - b.left, R + 40, Math.max(R + 40, b.width - R - 40)) + "px"; c.style.top = clamp(y - b.top, R + 40, Math.max(R + 40, b.height - (n > 4 ? R + 40 : 46))) + "px"; coin.go = k => { shutCoin(); opts[k]?.[2](); }; coin.at = [x, y]; coin.t = performance.now(); sound("uiPick", .6) || sound("pop", .5); c.querySelector("button").focus({ preventScroll: true }); }
const shutCoin = () => { $("coin").hidden = true; coin.held = false; };
document.getElementById("coin").onclick = e => { const n = e.target.closest("button")?.dataset.n; if (n !== undefined && !$("coin").hidden) coin.go(+n); };
addEventListener("pointermove", e => { if ($("coin").hidden || !coin.held) return; const t = document.elementFromPoint(e.clientX, e.clientY)?.closest("#coin button"); for (const b of $("coin").querySelectorAll("button")) b.classList.toggle("near", b === t); });
addEventListener("pointerup", e => { if (!coin.held) return; coin.held = false; if ($("coin").hidden || performance.now() - coin.t < 120 || Math.hypot(e.clientX - coin.at[0], e.clientY - coin.at[1]) < 26) return; const n = document.elementFromPoint(e.clientX, e.clientY)?.closest("#coin button")?.dataset.n; if (n !== undefined) coin.go(+n); }); // slide onto an icon and let go
function wheel(x, y) { // only the things that make sense for this one
  if (!playing || busy || skip) return false; const q = pickNear(x, y), p = q?.id && find(q.id, q.r); if (!p) return false; const i = held, L = p.edge ? [["go", "Go", "use"], ["look", "Look", "look"]] : [["look", "Look", "look"], ["use", "Use", "use"], ["take", "Pick up", "take"], ["talk", "Talk", "talk"], ...["open", "close", "push", "pull"].map(v => [v, verbName(v), v]).filter(([v]) => v === "close" ? HINGE[p.id] && isOpen(p.id) : v !== "open" || !HINGE[p.id] || !isOpen(p.id))].filter(([, , v]) => v === "look" || suits(v, p.id)).slice(0, 7);
  coin(x, y, val(p.name), L.map(([k, n, v]) => [k, n, () => { held = null; verb = v; hit(p.id, false, q.r); }])); if (i) { held = null; ui(); } return true; }
function nameAt(x, y) { const q = playing && !busy && pickNear(x, y), p = q?.id && find(q.id, q.r), t = $("nametag"); if (!p) { t.hidden = true; return; } hover = p; line(); t.textContent = sentence(p); t.hidden = false; const b = $("stage").getBoundingClientRect(), w = t.offsetWidth / 2 + 6; t.style.left = clamp(x - b.left, w, Math.max(w, b.width - w)) + "px"; t.style.top = Math.max(8, y - b.top - 74) + "px"; clearTimeout(nameAt.t); nameAt.t = setTimeout(() => t.hidden = true, 1300); }
