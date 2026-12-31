---
name: rpg-playtest
description: Play a browser RPG in a real browser, find bugs and dull or confusing parts, and fix the bugs. Use to test, check or polish an RPG.
argument-hint: [area or feature to focus on]
---
Playtest the RPG. Focus: $ARGUMENTS (if empty, play from the title screen as a new player).

Read [the shared rules](../rpg-new/stack.md) for how to drive the game.

1. Run the type check, unit tests and build.
2. Start the dev server and play with real key presses in Playwright. Use `window.__game` to read state, not to skip the thing being tested.
3. Cover moving, walls, talking, items, map changes, combat, and save and reload, where they exist.
4. Try to break it: mash keys in dialogue, leave a map mid-action, reload mid-battle, resize to phone size.
5. Look at the screenshots for unreadable text, overlaps and missing art. Any console error is a failure.
6. Fix bugs and retest. List design suggestions separately without building them.
7. Stop the server you started. Report what you played, what you fixed, what is still broken and the top 3 ways to make it more fun.
