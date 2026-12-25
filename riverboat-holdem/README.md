# Riverboat Hold'em

Free-chip Texas Hold'em in one web page: 9-seat cash tables, Spin & Win and Sit & Go
tournaments, private tables with invite codes, bots with playing styles, daily wheel,
achievements, weekly leaderboard and a chip shop (payments not switched on).

- `src/part1.html` page markup, styles and constants
- `src/data.js` painted art (portraits, cards, chips, textures) as data URLs
- `src/engine.js` poker rules, hand evaluation, bots
- `src/part3.js` table hosting, online play, lobby and every screen
- `build.sh` joins the parts into `index.html`

Tests: `node tests/sim.cjs src` plays thousands of bot hands with the real engine and checks chips are conserved;
`node tests/ui.mjs index.html 390` (and `1100`) drives the page in Chromium with Playwright.
