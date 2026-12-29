// The page for parents and church leaders: what each chapter teaches, where it is in the Bible, what to talk about,
// the good news just as the game tells it, the answers to the look-ups, and what is Scripture and what is made up.
// Questions, verses, answers and the prayer are read from the game itself, so this page can never disagree with it.
"use strict";
const GUIDE = { // chapter: [the stories, where to read them, the main thing]
  1: ["God promises a Savior, and Jesus is born in Bethlehem.", ["Micah 5:2", "Matthew 1:18-23", "Luke 2:1-20"], "Jesus is God, come to be with us, just as God promised."],
  2: ["Jesus and his friends cross the lake, and he stops a storm.", ["Mark 4:35-41"], "Jesus is in charge of everything, so we can trust him when we're scared."],
  3: ["Jesus feeds a huge crowd with one boy's lunch, and a shepherd goes looking for one lost sheep.", ["John 6:1-14", "John 6:35", "Luke 15:3-7", "John 10:11"], "Jesus gives us what we need most, and he looks for us when we're lost."],
  4: ["Bartimaeus is healed, and Zacchaeus comes down from his tree.", ["Mark 10:46-52", "John 8:12", "Luke 19:1-10"], "Jesus notices the people that others ignore, and he changes them."],
  5: ["Jesus rides into Jerusalem, washes his friends' feet, shares the last supper, and dies on the cross.", ["Mark 11:1-10", "John 13:1-17", "Luke 22:14-20", "Luke 23:32-49", "John 19:17-30"], "Jesus is the King who serves. He died for us, so we can be forgiven."],
  6: ["The tomb is empty. Mary Magdalene meets Jesus, and Thomas believes.", ["Matthew 28:1-10", "John 20:1-29"], "Jesus is alive, and we can believe in him without seeing him."],
  7: ["Water becomes wine, Peter walks on the water, a man who can't walk is forgiven and healed, and a lost son comes home.", ["John 2:1-11", "Matthew 14:22-33", "Mark 2:1-12", "Luke 15:11-32"], "Jesus can be trusted, he has the power to forgive, and God welcomes us home."],
  8: ["Mary Magdalene tells about the cross and the empty tomb, Jesus gives Peter another chance over breakfast, and the children share the good news.", ["1 Peter 2:24", "John 20:11-18", "John 21:1-19", "Matthew 28:18-20"], "Jesus took our place, he gives second chances, and the good news is for passing on."]
};
const guidePage = () => { const row = n => `<details><summary>Chapter ${n}: ${(n < 7 ? MAIN : FIRE).CHAPTER[n]}</summary><p>${GUIDE[n][0]}</p><p><b>What it teaches:</b> ${GUIDE[n][2]}</p><p><b>Read it together:</b> ${GUIDE[n][1].join("; ")}</p><p><b>Ask:</b> ${TALK[n]}</p></details>`;
  return `<header><h2>For parents</h2><button class="big alt" id="parentsShut">Close</button></header>
  <p>The Story Lantern is a point-and-click adventure about who Jesus is and what he did for us. Three children step into the stories, solve puzzles, and help the people they meet. You don't need to know the Bible well to enjoy it together.</p>
  <h3>Getting the most from it</h3>
  <ul><li>Sit with your child for the first chapter, then let them lead. Nothing they do can spoil the story, and there's always a hint in the menu.</li><li>Stop when a chapter ends. Each one finishes with a question to talk about, and stopping there gives it room.</li><li>Keep your own Bible close by. Sometimes a character forgets part of a story, and your child has to look it up. A Bible opens in the game at the right verse, but finding it in your own is even better.</li><li>If reading is hard, turn on “Bigger words”. The characters say their lines out loud, too.</li></ul>
  <h3>What each chapter teaches</h3><p>The main story:</p>${[1, 2, 3, 4, 5, 6].map(row).join("")}<p>Campfire stories:</p>${[7, 8].map(row).join("")}
  <h3>Before the sad part</h3><p>Chapter 5 and chapter 8 tell how Jesus died. The game says that he was put on a cross, and the sky goes dark. There are no jokes there, and it doesn't show or describe his wounds. A child who loves Jesus may still be upset, so it's a good part to play together. In chapter 5, try to carry on into chapter 6 the same day, so that they reach the good news.</p>
  <h3>How the game shares the gospel</h3><p>Each story ends with the good news in five parts:</p>
  <ol class="five">${BEAD.map(([c, t, v]) => `<li><i style="background:${c}"></i><span>${/[.!?]$/.test(t) ? t : t + "."} <cite>${refOf(v)}</cite></span></li>`).join("")}</ol>
  <p>Then it asks: “${HEART.invite[0]}” Your child can pick any of these: ${HEART.invite[1].map(t => `“${t}”`).join(", ")}. Every answer gets a kind reply, and nobody is pushed.</p>
  <p>A child who picks the first one sees this prayer, as an example of what they could say:</p><blockquote>${PRAYER}</blockquote>
  <h3>If your child wants to trust Jesus</h3>
  <ul><li>Be glad with them, and ask what made them want to. Their own words will tell you what they've understood.</li><li>Read ${refOf("grace")} and ${refOf("declare")} together. Being forgiven is a gift. We can't earn it.</li><li>Let them pray in their own words. The prayer is only there to help.</li><li>Tell your church, and keep reading and praying together.</li></ul>
  <p>If they aren't ready, or they have questions, that's fine too. Keep talking, and don't hurry them.</p>
  <h3>Bible look-ups</h3><details><summary>See the answers</summary><ul>${Object.values(LOST).map(q => `<li>${q.ask} <b>${q === LOST.lock ? "12, then 40" : q.a[0] + q.a.slice(1).toLowerCase()}</b> <cite>${placeOf(q)}</cite></li>`).join("")}</ul></details>
  <h3>What's Scripture, and what's made up</h3><p>Jesus and the angel only speak words from the Bible, and the game shows where each line comes from. Poppy, Theo, Nia, Gran June, the animals and the jokes are made up. So are the little jobs the children do. The other Bible characters mostly speak in simple words written for the game, so please read the real thing together too.</p>
  <details><summary>Every verse in the game</summary><p>${verseList().join("; ")}</p></details>
  <h3>Their journal is private</h3><p>Your child's answers are kept on this phone and aren't sent to anybody. There are no scores and no wrong answers. Ask if they'd like to show you, instead of reading it without them.</p>
  <p class="fine">${NOTICE[BIBLE]}</p><button class="big" id="parentsEnd">Back to the game</button>`; };
/* "child" is kept in the table but nobody says it */ const verseList = () => { const B = ["Ecclesiastes", "Isaiah", "Micah", "Matthew", "Mark", "Luke", "John", "Romans", "1 Corinthians", "Ephesians", "1 Peter", "1 John"], at = r => { const [, b, c, v] = r.match(/^(.+) (\d+):(\d+)/); return B.indexOf(b) * 1e6 + c * 1e3 + +v; }; return [...new Set(Object.keys(VERSE).filter(k => k !== "child").map(k => VERSE[k][0]))].sort((a, b) => at(a) - at(b)); };
{ const s = document.getElementById("parents"), box_ = s.firstElementChild; let from = null;
  const shut = () => { s.hidden = true; from?.focus({ preventScroll: true }); }, open_ = e => { from = e.currentTarget; box_.innerHTML = guidePage(); s.hidden = false; s.scrollTop = 0; for (const id of ["parentsShut", "parentsEnd"]) document.getElementById(id).onclick = shut; document.getElementById("parentsShut").focus({ preventScroll: true }); };
  for (const id of ["parentsBtn", "parents2"]) document.getElementById(id).onclick = open_; s.onkeydown = e => { e.stopPropagation(); if (e.key === "Escape") shut(); }; }
