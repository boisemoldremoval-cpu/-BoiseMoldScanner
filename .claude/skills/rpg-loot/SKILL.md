---
name: rpg-loot
description: Add items, equipment, shops, crafting, chests or inventory features to a browser RPG. Use for RPG loot and economy.
argument-hint: [items, shop or inventory feature]
---
Add this to the RPG: $ARGUMENTS

Read [the shared rules](../rpg-new/stack.md), `DESIGN.md` and the existing items.

1. Define items in `src/data/items/` with id, name, description, type, effect, price and stack limit.
2. Make each item change how the player plays, or give it a clear use. Skip filler.
3. Quest items cannot be sold or dropped. Selling must never pay more than buying.
4. The inventory must work with keyboard and pointer, and compare new gear with what is equipped.
5. Place items where the player can actually get them.
6. Test buying, selling, equipping, full stacks, not enough gold, and save and reload. Then use the feature in the browser.
