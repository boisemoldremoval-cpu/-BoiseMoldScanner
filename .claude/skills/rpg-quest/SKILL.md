---
name: rpg-quest
description: Add a main or side quest with objectives, choices and rewards to a browser RPG. Use when adding RPG quests, missions or story events.
argument-hint: [quest idea]
---
Add this quest to the RPG: $ARGUMENTS

Read [the shared rules](../rpg-new/stack.md), `DESIGN.md` and the existing quests.

1. Outline the hook, 2 to 4 objectives, a twist or choice, and the reward. Avoid plain "collect 10 of X" quests.
2. Define it in `src/data/quests/` as stages driven by events such as `talked`, `item-gained`, `enemy-defeated` and `area-entered`.
3. Add only the characters, items and enemies it needs, reusing existing ones first.
4. Show the current objective on screen and in the quest log.
5. Handle awkward orders: item found before the quest starts, target already defeated, quest item sold, save and reload mid-quest. The player must never get stuck.
6. Test every ending and those awkward orders, then play it through once in the browser.
