---
name: rpg-character
description: Add a hero, NPC, companion, shopkeeper or villain with personality and branching dialogue to a browser RPG. Use when adding RPG characters or conversations.
argument-hint: [character description]
---
Add this character to the RPG: $ARGUMENTS

Read [the shared rules](../rpg-new/stack.md) and the game's `DESIGN.md`.

1. Decide what they want, what they hide and how they speak. Record it in one or two lines in `DESIGN.md`.
2. Put their data in `src/data/characters/` and their dialogue in `src/data/dialogue/`. Dialogue nodes have an id, text, choices, optional conditions on story flags, and optional effects.
3. Write different lines for the first meeting, later meetings, and after a relevant quest. Keep each box under about 120 characters.
4. Give the player at least one choice that changes something.
5. Place them on a map where the hero can reach them.
6. Test that every dialogue link exists, every node is reachable, and every conversation can end. Then hold the conversation in the browser.
