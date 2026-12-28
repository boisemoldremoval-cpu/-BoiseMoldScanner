// The hands-on puzzles, the "I found out" pages and the quest map. Every puzzle can be left, comes with help,
// and cannot be lost: a child who only ever taps "Help me" still gets to the end.
"use strict";
function puzzle(o) { // resolves true when solved, false if the player steps back
  if (fast) { for (const l of o.lines || []) log.push(l); return Promise.resolve(true); }
  if (zip) return Promise.resolve(true);
  return new Promise(done => {
    const s = $("puz"); s.innerHTML = `<div class="pbox" role="dialog" aria-label="${o.title}"><h2>${o.title}</h2><p class="ptext" aria-live="polite">${o.text}</p><div class="pbody"></div><div class="pfoot"><button class="big alt" data-p="help">Help me</button><button class="big alt" data-p="back">Step back</button></div></div>`;
    s.hidden = false; const body = s.querySelector(".pbody"), text = s.querySelector(".ptext"); let over = false, off = () => {};
    const end = ok => { if (over) return; over = true; off(); if (ok) { s.firstChild.classList.add("won"); sfx("combine"); const A = heroA[S.hero]; if (A) burst(headOf(A), "#ffe45e", 40, 1.5); } setTimeout(() => { s.hidden = true; s.innerHTML = ""; done(ok); }, ok ? 1000 : 0); };
    const api = { win: () => end(true), over: () => over, note: (t, who) => { text.textContent = t; if (who) tell(who, t); } }, made = o.make(body, api); off = made.off || off;
    s.querySelector('[data-p="help"]').onclick = () => { if (!over) made.help(); }; s.querySelector('[data-p="back"]').onclick = () => { hush(); end(false); };
    if (o.who) tell(o.who, o.text); s.querySelector(".pbody button")?.focus({ preventScroll: true });
  });
}
const Q = { // everything said while a puzzle is open, so it can all be recorded
  scroll: ["poppy", "The words fell off! Tap them in the right order."], scrollNo: ["poppy", "Hmm. That bit goes somewhere else."], scrollBack: ["poppy", "I'll finish it in a minute."],
  net: ["theo", "Turn the ropes until they join up, all the way across."], netBack: ["theo", "I got a bit tangled. I'll try again soon."],
  picnic: ["theo", "Tap the hungry people to pass them some bread and fish!"], picnicMid: ["theo", "Wait. The basket's still full. I've been giving it away, and it's STILL full!"], picnicBack: ["theo", "Hang on. I need to wash my hands first."],
  seek: ["theo", "Listen! Tap a bush. The baa gets louder when I'm closer."], seekBack: ["theo", "I'm coming back, little sheep. I promise."],
  far: ["theo", "That baa sounds far away."], near: ["theo", "Ooh, that's close!"],
  pay: ["zac", "I took the coins on the left. Now I'll give back four times as many! Help me count!"], payNo: ["zac", "Not quite. Four times what I took!"], payNext: ["zac", "Look at their face! They're smiling at me! Who's next?"], payBack: ["zac", "I just need a minute. It's a lot of coins."],
  hosanna: ["nia", "Watch the palm branches, then wave them in the same order."], hosNo: ["nia", "Oops, that was my elbow. Let's watch again."], hosOk: ["nia", "Hosanna! That means: save us! One more time!"], hosannaBack: ["nia", "Everybody hold on. I'm just getting my wave ready."],
  clues: ["nia", "Which three clues tell us that Jesus is alive?"], cluesNo: ["nia", "That one's true, but it doesn't prove anything."], cluesBack: ["nia", "I'll check my notebook and come back."],
  who: ["gran", "Tap a name on the left, then the story that showed us."], whoNo: ["gran", "Nearly, dear. Think back to that day."]
};
const quips = (...k) => k.map(q => Q[q].join(": ")), shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const pieces = (t, n = 4) => { const L = [[]]; for (const w of t.split(" ")) { const q = L.at(-1); q.push(w); if (q.length >= n || (q.length > 1 && /[,;.:]$/.test(w))) L.push([]); } if (!L.at(-1).length) L.pop(); if (L.length > 1 && L.at(-1).length === 1) L.at(-2).push(...L.pop()); return L.map(q => q.join(" ")); }; // breaks where you would breathe
const wordy = k => puzzle({ title: "God's old promise", who: Q.scroll[0], text: Q.scroll[1], lines: quips("scroll", "scrollNo"), make(body, api) {
  const P = pieces(V(k)), mix = shuffle(P.map((_, i) => i)); let at = 0; body.innerHTML = `<div class="scrollp"><p class="done"></p><small>${refOf(k)}</small></div><div class="chips">${mix.map(i => `<button data-w="${i}">${P[i]}</button>`).join("")}</div>`;
  const put_ = i => { body.querySelector(".done").textContent += (at ? " " : "") + P[i]; body.querySelector(`[data-w="${i}"]`).disabled = true; at++; sound("paper", .8, 1 + at * .04); if (at === P.length) { tell("narr", V(k)); setTimeout(api.win, 900); } };
  body.onclick = e => { const b = e.target.closest("[data-w]"); if (!b || api.over()) return; const i = +b.dataset.w; if (P[i] === P[at]) return put_(at === i ? i : at); sfx("no"); b.animate([{ transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], 200); api.note(Q.scrollNo[1], Q.scrollNo[0]); };
  return { help() { if (at < P.length) put_(at); } }; } });

const knots = () => puzzle({ title: "Mend the net", who: Q.net[0], text: Q.net[1], lines: quips("net"), make(body, api) {
  const COLS = 4, KIND = "SCCSCCSCSCSC", GOOD = { 0: 1, 1: 2, 5: 0, 6: 1, 7: 2, 11: 0 }, rot = [...KIND].map((k, i) => { let r; do r = Math.floor(Math.random() * 4); while (i in GOOD && (k === "S" ? r % 2 === GOOD[i] % 2 : r === GOOD[i])); return r; }), turn = rot.slice();
  body.innerHTML = `<div class="wires rope"><i class="spark">🪢</i><div class="grid">${[...KIND].map((k, i) => `<button aria-label="rope ${i + 1}"><svg viewBox="0 0 60 60"><path d="${k === "S" ? "M30 0V60" : "M30 0V30H60"}"/></svg></button>`).join("")}</div><i class="spark">🐟</i></div>`;
  const b = [...body.querySelectorAll(".grid button")], ends = i => (KIND[i] === "S" ? [0, 2] : [0, 1]).map(e => (e + rot[i]) % 4);
  const flow = () => { const lit = new Set(); let i = 0, from = 3, won = false; while (true) { const e = ends(i); if (!e.includes(from) || lit.has(i)) break; lit.add(i); const to = e[0] === from ? e[1] : e[0]; if (i === 11 && to === 1) { won = true; break; } const c = i % COLS, r = Math.floor(i / COLS); if ((to === 0 && !r) || (to === 1 && c === 3) || (to === 2 && r === 2) || (to === 3 && !c)) break; i += [-COLS, 1, COLS, -1][to]; from = (to + 2) % 4; }
    b.forEach((e, n) => { e.classList.toggle("lit", lit.has(n)); e.firstChild.style.transform = `rotate(${turn[n] * 90}deg)`; }); if (won) { body.firstChild.classList.add("done"); sound("twang", 1); api.win(); } };
  const spin = n => { if (api.over()) return; rot[n] = (rot[n] + 1) % 4; turn[n]++; sound("cloth", .8, .9 + Math.random() * .3); flow(); }; b.forEach((e, n) => e.onclick = () => spin(n)); flow();
  return { help() { const n = Object.keys(GOOD).map(Number).find(n => KIND[n] === "S" ? rot[n] % 2 !== GOOD[n] % 2 : rot[n] !== GOOD[n]); if (n === undefined) return; const g = GOOD[n]; while (KIND[n] === "S" ? rot[n] % 2 !== g % 2 : rot[n] !== g) { rot[n] = (rot[n] + 1) % 4; turn[n]++; } flow(); } }; } });

const FACES = ["👵🏽", "👨🏾", "👧🏽", "👴🏼", "👩🏾", "👦🏻", "🧔🏽", "👩🏼", "👶🏽", "👨🏽", "👧🏿", "🧓🏾"];
const picnic = () => puzzle({ title: "Pass the bread!", who: Q.picnic[0], text: Q.picnic[1], lines: quips("picnic", "picnicMid"), make(body, api) {
  let n = 0; body.innerHTML = `<div class="crowdp">${FACES.map((f, i) => `<button data-f="${i}" aria-label="hungry person ${i + 1}"><b>${f}</b><i></i></button>`).join("")}</div><div class="basketp"><svg viewBox="0 0 64 64">${ICON.lunch}</svg><p>In the basket: <b>5 loaves and 2 fish</b></p></div>`;
  const feed = i => { const b = body.querySelector(`[data-f="${i}"]`); if (b.classList.contains("fed") || api.over()) return; b.classList.add("fed"); b.lastChild.textContent = i % 3 === 2 ? "🐟" : "🍞"; n++; sound("pop", .8, .8 + n * .05); body.querySelector(".basketp svg").animate([{ transform: "scale(1.15)" }, { transform: "none" }], 200); if (n === 6) api.note(Q.picnicMid[1], Q.picnicMid[0]); if (n === FACES.length) { body.querySelector(".basketp p").innerHTML = "Left over: <b>12 baskets full!</b>"; setTimeout(api.win, 700); } };
  body.onclick = e => { const b = e.target.closest("[data-f]"); if (b) feed(+b.dataset.f); }; return { help() { const b = body.querySelector("[data-f]:not(.fed)"); if (b) feed(+b.dataset.f); } }; } });

const seek = () => puzzle({ title: "Find the lost sheep", who: Q.seek[0], text: Q.seek[1], lines: quips("seek", "far", "near"), make(body, api) {
  const W = 4, at = 4 + Math.floor(Math.random() * 8), dist = i => Math.max(Math.abs(i % W - at % W), Math.abs(Math.floor(i / W) - Math.floor(at / W))); let tries = 0; seek.at = at;
  body.innerHTML = `<div class="bushp">${[...Array(12)].map((_, i) => `<button data-b="${i}" aria-label="bush ${i + 1}">🌿</button>`).join("")}</div>`;
  const look = i => { const b = body.querySelector(`[data-b="${i}"]`); if (b.disabled || api.over()) return; const d = dist(i); b.disabled = true; tries++; if (!d) { b.textContent = "🐑"; b.classList.add("got"); sound("sheep", 1.2); return setTimeout(api.win, 700); } b.textContent = d === 1 ? "BAA!" : d === 2 ? "baa" : "..."; b.classList.add("d" + d); sound("sheep", [0, 1, .45, .15][d], [0, 1.05, .95, .9][d]); const q = d === 1 ? Q.near : Q.far; api.note(q[1], tries < 4 ? q[0] : 0); };
  body.onclick = e => { const b = e.target.closest("[data-b]"); if (b) look(+b.dataset.b); }; return { help() { const L = [...body.querySelectorAll("[data-b]:not(:disabled)")].map(b => +b.dataset.b).filter(i => i !== at && dist(i) > 1); L.length > 1 ? L.slice(0, 3).forEach(i => { body.querySelector(`[data-b="${i}"]`).disabled = true; }) : look(at); } }; } });

const payback = () => puzzle({ title: "Four times back", who: Q.pay[0], text: Q.pay[1], lines: quips("pay", "payNo", "payNext"), make(body, api) {
  const L = [["🧑🏽‍🌾", "farmer", 1], ["👩🏾", "baker", 2], ["👴🏽", "fisherman", 3]]; let k = 0, n = 0;
  const show_ = () => { const [f, w, t] = L[k]; body.innerHTML = `<div class="payp"><div><big>${f}</big><p>He took <b>${"🪙".repeat(t)}</b> from the ${w}</p></div><div class="plate">${"🪙".repeat(n) || "<span>empty</span>"}</div><p class="count">${n}</p></div><div class="payb"><button class="big alt" data-m="-1" aria-label="take one coin away">−</button><button class="big alt" data-m="1" aria-label="add one coin">+</button><button class="big" data-give>Give it back</button></div>`; }; show_();
  body.onclick = e => { const b = e.target.closest("button"); if (!b || api.over()) return; if (b.dataset.m) { n = clamp(n + +b.dataset.m, 0, 14); sound("coin", .5, 1 + n * .03); show_(); body.querySelector(`[data-m="${b.dataset.m}"]`).focus({ preventScroll: true }); return; } if (n !== L[k][2] * 4) { sfx("no"); return api.note(Q.payNo[1], Q.payNo[0]); } sfx("coin"); n = 0; if (++k === L.length) { k = 2; return api.win(); } show_(); api.note(Q.payNext[1], Q.payNext[0]); };
  return { help() { n = L[k][2] * 4; show_(); api.note(`${L[k][2]} and ${L[k][2]} and ${L[k][2]} and ${L[k][2]} makes ${n}.`); } }; } });

const hosanna = () => puzzle({ title: "Hosanna!", who: Q.hosanna[0], text: Q.hosanna[1], lines: quips("hosanna", "hosNo", "hosOk"), make(body, api) {
  const NOTE = [392, 494, 587, 784], NAME = ["HO", "SAN", "NA", "HEY"], seq = []; let i = 0, busy_ = true, off = false; body.innerHTML = `<div class="pads">${NAME.map((n, k) => `<button class="pad p${k}"><i>🌿</i>${n}</button>`).join("")}</div><p class="clues"></p>`; const p = [...body.querySelectorAll(".pad")], info = body.querySelector(".clues");
  const lit = async (k, ms) => { p[k].classList.add("lit"); tone(NOTE[k], 0, .34, "triangle", .16); await new Promise(r => setTimeout(r, ms)); p[k].classList.remove("lit"); };
  const play = async wait_ => { busy_ = true; info.textContent = "Watch..."; await new Promise(r => setTimeout(r, wait_)); for (const k of seq) { if (off || api.over()) return; await lit(k, 460); await new Promise(r => setTimeout(r, 170)); } i = 0; busy_ = false; info.textContent = "Your turn!"; };
  const more = n => { while (seq.length < n) { const k = Math.floor(Math.random() * 4); if (k !== seq.at(-1)) seq.push(k); } }; seq.push(0, 1, 2); play(2600);
  p.forEach((b, k) => b.onclick = () => { if (busy_ || api.over()) return; lit(k, 200); if (k !== seq[i]) { sfx("no"); api.note(Q.hosNo[1], Q.hosNo[0]); play(2400); return; } if (++i < seq.length) return; if (seq.length >= 4) return api.win(); more(4); api.note(Q.hosOk[1], Q.hosOk[0]); play(2900); });
  hosanna.seq = seq; hosanna.ready = () => !busy_; return { off: () => { off = true; }, help() { if (busy_) return; const k = seq[i]; p[k].click(); } }; } });

const CLUE = [["The stone was rolled away", 1], ["A pigeon looked at me", 0], ["The cloths were there, but he wasn't", 1], ["My shoe is still a bit wet", 0], ["Mary saw him, and he said her name", 1], ["Theo is hungry", 0]];
const clues = () => puzzle({ title: "Nia's notebook", who: Q.clues[0], text: Q.clues[1], lines: quips("clues", "cluesNo"), make(body, api) {
  let n = 0; body.innerHTML = `<div class="notep">${CLUE.map(([t], i) => `<button data-c_="${i}"><i></i>${t}</button>`).join("")}</div>`;
  const tick = i => { const b = body.querySelector(`[data-c_="${i}"]`); if (b.disabled || api.over()) return; b.disabled = true; if (!CLUE[i][1]) { b.classList.add("no"); b.firstChild.textContent = "–"; sfx("no"); return api.note(Q.cluesNo[1], Q.cluesNo[0]); } b.classList.add("yes"); b.firstChild.textContent = "✓"; sound("clickpen", 1); if (++n === 3) setTimeout(api.win, 500); };
  body.onclick = e => { const b = e.target.closest("button"); if (b) tick(+b.dataset.c_); }; return { help() { const i = CLUE.findIndex((c, i) => c[1] && !body.querySelector(`[data-c_="${i}"]`).disabled); if (i >= 0) tick(i); } }; } });

const MATCH = [["Lord of the Storm", "He told the wind to be still"], ["Bread of Life", "He fed everybody with one lunch"], ["Good Shepherd", "He looked for one lost sheep"], ["Light of the World", "He helped Bartimaeus see"], ["Savior", "He gave his life, and he's alive again"]];
const who = () => puzzle({ title: "Who is Jesus?", who: Q.who[0], text: Q.who[1], lines: quips("who", "whoNo"), make(body, api) {
  let a = null, n = 0; const R = shuffle([0, 1, 2, 3, 4]); body.innerHTML = `<div class="matchp"><div>${MATCH.map(([t], i) => `<button data-l="${i}">${t}</button>`).join("")}</div><div>${R.map(i => `<button data-r="${i}">${MATCH[i][1]}</button>`).join("")}</div></div>`; const L = i => body.querySelector(`[data-l="${i}"]`), R_ = i => body.querySelector(`[data-r="${i}"]`);
  const join = i => { for (const e of [L(i), R_(i)]) { e.disabled = true; e.className = "m" + i; } a = null; n++; sound("sparkle", 1, .9 + n * .06); if (n === 5) setTimeout(api.win, 600); };
  body.onclick = e => { const b = e.target.closest("button"); if (!b || b.disabled || api.over()) return; if (b.dataset.l) { for (let i = 0; i < 5; i++) L(i).classList.remove("on"); a = +b.dataset.l; b.classList.add("on"); sound("ui3", .8); return; } if (a === null) return; if (+b.dataset.r === a) return join(a); sfx("no"); api.note(Q.whoNo[1], Q.whoNo[0]); };
  return { help() { const i = [0, 1, 2, 3, 4].find(i => !L(i).disabled); if (i !== undefined) join(i); } }; } });

// ---------- a page that opens when the children find something out about Jesus
async function found(id) {
  const [t, words_, k] = DISCO[id]; S.f["d_" + id] = true; save(); if (fast) { log.push(`narr: ${words_}`, `narr: ${V(k)}`); return; }
  zip = false; await new Promise(done => { const s = $("puz"), n = Object.keys(DISCO).filter(d => S.f["d_" + d]).length, soft_ = id === "gave";
    s.innerHTML = `<div class="pbox foundp${soft_ ? " soft" : ""}" role="dialog" aria-label="I found out"><small>I found out! ${n} of ${Object.keys(DISCO).length}</small><h2>${t}</h2><p class="kid">${words_}</p><blockquote>“${V(k)}”<cite>${refOf(k)}</cite></blockquote><button class="big" data-ok>${soft_ ? "Thank you, Jesus" : "Keep going"}</button></div>`;
    s.hidden = false; if (soft_) sound("chime", .4, .8); else { sfx("gong"); sound("sparkle", .8); } let over = false; (async () => { await wait(500); if (over) return; const ms = await tell("narr", words_); await wait(ms + 250); if (!over) await tell("narr", V(k)); })();
    const b = s.querySelector("[data-ok]"); b.focus({ preventScroll: true }); b.onclick = () => { over = true; hush(); s.hidden = true; s.innerHTML = ""; if (!soft_) anim(S.hero, "leap"); done(); }; });
}
const book = () => Object.keys(DISCO).map(d => S.f["d_" + d] ? `<li><b>${DISCO[d][0]}</b> ${DISCO[d][1]} <cite>${refOf(DISCO[d][2])}</cite></li>` : `<li class="hid"><b>?</b></li>`).join("");

async function skits() { for (const [k, on_, fn] of SKIT) if (!S.f["skit_" + k] && on_(S)) { S.f["skit_" + k] = true; save(); if (playing) await fn(); return; } }
function questMap() {
  const n = S.chap, road = Object.keys(CHAPTER).map(c => `<li class="${c < n ? "done" : c == n ? "now" : ""}"><i>${c < n ? "✓" : c}</i><span>${c <= n ? CHAPTER[c] : "?"}</span></li>`).join(""), row = ([t, ok], k) => `<li class="${ok(S) ? "done" : ""} ${k}">${val(t)}</li>`;
  $("road").innerHTML = road; $("goals").innerHTML = GOAL[n].map(g => row(g, "goal")).join("") + LEADS[n].map(g => row(g, "lead")).join(""); $("book").innerHTML = book(); journal();
}
const goalNow = () => { const g = GOAL[S.chap]?.find(([, ok]) => !ok(S)); return g ? `Quest: ${g[0]}` : "Tap anything to get going"; };
