---
name: rpg-combat
description: Add or change combat, enemies, bosses, abilities, levelling or difficulty in a browser RPG. Use for RPG battle systems and balance.
argument-hint: [system, enemy, boss or balance change]
---
Work on RPG combat: $ARGUMENTS

Read [the shared rules](../rpg-new/stack.md) and `DESIGN.md`. Keep the combat style the design names.

1. Keep the rules in `src/systems/combat.ts` as pure functions with a seeded random number generator. The scene only displays results.
2. Put enemies and abilities in `src/data/`. Each enemy needs a behaviour the player can learn and counter, not just bigger numbers.
3. Bosses need a visible warning before big attacks and a change of pattern partway through.
4. Losing returns the player to their last save or a safe place.
5. Test damage limits, death, victory, rewards and level-ups.
6. Simulate 1,000 seeded battles at the expected level and report win rate and average turns. Aim for about 90% wins for normal enemies and 60% for bosses with simple play, unless the design says otherwise.
7. Fight one battle in the browser.
