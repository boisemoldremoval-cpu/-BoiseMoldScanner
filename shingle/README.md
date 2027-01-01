# Hang Your Shingle

A 3D browser game that teaches people how to start a company. You start at a desk job. Quit on the spot, give two weeks’ notice, or keep the paycheck and start on weekends. Then pick up clients however you like: talk to people on the street, knock on doors, sit with the regulars at the café, or advertise. Pick one of six careers, set the company up, advertise, quote jobs, drive to the job, do the work by hand, and handle a year of problems. You walk and drive around an open city in third person, with traffic, people on the sidewalks, GPS, and police who notice bad driving.

**Run it:** `python3 -m http.server 8000` in this folder, then open http://localhost:8000. No build step. It needs WebGL.

| File | What it holds |
|---|---|
| `data.js` | Careers, jobs, prices, story events, goals, and the playbook lessons with their sources |
| `states.js` | LLC fees, contractor rules, wages and payroll tax for 50 states and DC. Made by `tools/states.py` |
| `sim.js` | The rules: calls, quotes, bills, taxes, reputation, events. No drawing |
| `town.js` | Puts the 3D world together: characters, light, seasons, trips and cameras |
| `city.js` | The city: 36 blocks, streets, addresses, and what you can bump into |
| `roam.js` | Walking, driving, traffic, people, police, the route and the round map |
| `site.js` | The job site: the hands-on 3D version of each kind of task |
| `build.js` | Builds the houses, shops, trees and vehicles |
| `ui.js`, `style.css` | Screens and game flow |
| `noise.js` | Procedural noise: weathered walls and roads, patchy grass, wind in the trees, drifting clouds |
| `desk.js` | Computer work for the web design career: fixing code, checking links, building pages |
| `mini.js` | Small drawings, and the on-screen puzzles the web design career still uses |
| `work.js` | What each job involves: 85 tasks across six careers, and which jobs use them |
| `sound.js` | Sound effects and the generated tune |
| `assets/`, `assets.json`, `assets.js` | The art and sounds, the one-file bundle the game loads, and its loader. Rebuild with `node tools/pack.mjs` |
| `tools/tasks.html` | Developer page: play any single task on its own |
| `tools/test.mjs` | Plays about 8,500 full years with bots, across every state, to check balance: `node tools/test.mjs` |

## Controls

| | Keyboard | Phone |
|---|---|---|
| Walk, drive | W A S D or arrows, Shift to run | Left stick |
| Get in or out, go in | E | Yellow button |
| Look around | Drag | Drag |
| Handbrake, horn, map | Space, H, M | P button, horn button, tap the round map |

Every trip has a **Skip the drive** button, and every work step can be skipped for an average result.

## How it stays realistic

- Reckless driving brings police stars. Get stopped and you pay a ticket and the damage, and your reputation can drop, since your name is on the truck. Ticket prices are game estimates.
- Days run from 8 AM to midnight, with real night. Working and errands tire you out. Food and sleep bring you back, and tired work is worse work.
- Graphics (in the menu) can be Auto, Full or Light. Light skips weathering and normal maps, simplifies shadows and clouds, and shortens the view. Auto steps down to it when the game runs slow.
- Every trade has four skills with five levels. Doing the work or taking a class at the trade school raises them. Higher skills bring more calls and unlock four bigger jobs in each trade (`SKILLS` and `NEEDS` in `data.js`).
- A job's steps come in the order you would really do them, spread over its days.

- A phone call only gives rough numbers. Seeing the job takes one of three evenings a week, and it usually catches hidden problems.
- Jobs worth about $1,500 or more get an answer at the end of the week. Customers may haggle.
- Problems nobody mentioned need a change order, and a written contract makes a yes more likely.
- Poor work means a free return trip. Weather costs days. Some customers pay by card, which costs 2.9%.
- Every job ends with guess against actual and dollars per hour. Every month ends with a profit and loss.

The odds behind these (how often customers haggle, find a problem or pay late) are game estimates, not from a dataset.

## Where the data comes from

State figures come from these open datasets, adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/):

| Data | Source |
|---|---|
| LLC fees | [StateOwl](https://www.stateowl.com), [BaseAcross](https://baseacross.com/tools/llc-fees-by-state) and [FoundIt](https://founditbusiness.com/data/). The game uses the figure at least two agree on. California, Indiana and Kentucky use BaseAcross for the yearly cost |
| Minimum wage, unemployment tax, workers' comp index | [LeadChange Group, Hiring Cost Atlas](https://leadchangegroup.com/research/hiring-cost-atlas/) |
| Contractor licensing | [TradesJobs.Now](https://tradesjobs.now/datasets/us-trade-wages). Its rules are sentences, so the dollar limits were read and entered by hand in `tools/states.py` |

- Where the licensing source lists no fee, the game charges a stand-in $200 and says so.
- Workers' comp prices are a game estimate, scaled by each state's index.
- Some lessons (mold, food trucks, weed spraying, liens) still use Idaho as the example. They were looked up in December 2026 through search results, not on the source pages themselves.

**Credits:** people and most of their movements are from the [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox) (MIT, © 2020 Microsoft, see `assets/people/LICENSE.txt`), using the GLB conversions by [codepawl](https://huggingface.co/datasets/codepawl/rocketbox-avatars-glb), made smaller for phones. Walt (`walt.glb`) was made in Blender with [MPFB](https://github.com/makehumancommunity/mpfb2) from the [MakeHuman CC0 asset pack](https://github.com/Makehuman-2/MH2_Asset_Repository_CCO/releases/tag/CC0), then fitted to the Rocketbox skeleton so he can use the same movements. Brick, roof, road, plaster, grass and leaf textures, and their normal maps, are from [Poly Haven](https://polyhaven.com) (CC0). Houses, shops, trees and vehicles are built in code by `build.js`. Food and object pictures and sound effects are by [Kenney](https://kenney.nl) (CC0). [three.js](https://threejs.org) (MIT, see `vendor/THREE-LICENSE`). Fonts: Lilita One and Nunito, from Google Fonts.
