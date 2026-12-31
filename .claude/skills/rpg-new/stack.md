# Shared setup and rules for the rpg-* commands

## Stack
Phaser 4, TypeScript and Vite. Setup checked with Phaser 4.3.0, Vite 8.4.6 and TypeScript 7.1.2.

```bash
npm init -y && npm pkg set type=module
npm i phaser@4
npm i -D vite typescript vitest
```

Add `dev`, `build`, `typecheck` (`tsc`) and `test` (`vitest run`) scripts. Git-ignore `node_modules` and `dist`.

Phaser 4 differs from Phaser 3, and most online examples are for 3. Before using a Phaser feature, read the matching official guide in `node_modules/phaser/skills/<topic>/`: `phaser4-core`, `scenes`, `tilemaps`, `physics-arcade`, `input-keyboard-mouse-touch`, `animations`, `audio-and-sound`, `text-and-bitmaptext`, `scale-and-responsive`.

### 3D option
For real-time 3D (an action RPG seen from above, for example) use `three` in place of `phaser`, with the same layout and rules. `games/hollow-orbit/` is a complete worked example: a graphics-free simulation in `src/systems/sim.ts`, a three.js view in `src/scenes/`, and a bot in `tests/bot.ts` that plays the campaign to check balance.

## Layout (inside `games/<name>/`)
- `DESIGN.md`: what the game is; update it when the design changes
- `src/scenes/`: display and input only
- `src/systems/`: rules (combat, quests, inventory, saves) with no Phaser imports, so tests are fast
- `src/data/`: maps, characters, dialogue, quests, items, enemies
- `tests/`

If a game already has a different layout, follow that one.

## Rules
- Add content as data, not as special cases in scenes.
- Keep one serialisable game state. Save it to `localStorage` with a version number, and handle missing or damaged saves.
- Controls: arrows or WASD to move, E or Space to interact, Esc for the menu, plus touch support.
- Start with generated placeholder art. Only add outside art or sound with a licence that allows it, and list the source in `CREDITS.md`.
- Use original names, characters and worlds.

## Working starter
`tsconfig.json`:
```json
{"compilerOptions":{"target":"ES2022","module":"ESNext","moduleResolution":"bundler","strict":true,"noEmit":true,"skipLibCheck":true,"types":["vite/client"],"lib":["ES2022","DOM"]},"include":["src"]}
```

`index.html`:
```html
<!doctype html><html><body><div id="game"></div><script type="module" src="/src/main.ts"></script></body></html>
```

`src/main.ts` (map, walls, movement):
```ts
import * as Phaser from 'phaser';
class World extends Phaser.Scene {
  p!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody; k!: Phaser.Types.Input.Keyboard.CursorKeys;
  constructor(){super('World')}
  create(){
    const g=this.add.graphics(); g.fillStyle(0x3a7d44).fillRect(0,0,16,16).fillStyle(0x555555).fillRect(16,0,16,16); g.generateTexture('tiles',32,16); g.clear().fillStyle(0xffcc00).fillRect(0,0,12,12).generateTexture('hero',12,12); g.destroy();
    const data=Array.from({length:12},(_,y)=>Array.from({length:20},(_,x)=>x===0||y===0||x===19||y===11?1:0));
    const m=this.make.tilemap({data,tileWidth:16,tileHeight:16}); const t=m.addTilesetImage('tiles')!; const l=m.createLayer(0,t,0,0)!; l.setCollision(1);
    this.p=this.physics.add.sprite(40,40,'hero'); this.physics.add.collider(this.p,l as any); this.k=this.input.keyboard!.createCursorKeys();
  }
  update(){this.p.setVelocity((+this.k.right.isDown - +this.k.left.isDown)*100,(+this.k.down.isDown - +this.k.up.isDown)*100)}
}
const game=new Phaser.Game({type:Phaser.AUTO,parent:'game',width:320,height:192,pixelArt:true,scale:{mode:Phaser.Scale.FIT},physics:{default:'arcade'},scene:[World]});
if(import.meta.env.DEV)(window as any).__game=game;
```

## Browser check
`window.__game` exists only in dev. Wait for the scene, then use real keys:
```js
await page.waitForFunction(() => window.__game?.scene.getScene('World')?.p);
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(500);
await page.keyboard.up('ArrowRight');
```
Compare the hero's position before and after, collect `pageerror` and console errors, and take a screenshot.
