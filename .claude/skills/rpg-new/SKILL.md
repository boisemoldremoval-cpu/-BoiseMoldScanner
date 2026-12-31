---
name: rpg-new
description: Start a new browser RPG or adventure game from an idea. Use when the user wants to create, start or scaffold an RPG, adventure, quest or exploration game.
argument-hint: [game idea]
---
Create a new browser RPG. Idea: $ARGUMENTS

Read [stack.md](stack.md) first; it holds the setup and rules every rpg-* command shares.

1. If there is no idea, ask for one. Otherwise choose sensible defaults and say what you chose.
2. Pick a short folder name and work in `games/<name>/`. Never overwrite an existing game.
3. Write `DESIGN.md` (one page): premise, hero, goal, core loop, combat style (turn-based unless the idea suggests otherwise), 3 areas, 3 enemies, first quest, art style, and what is out of scope.
4. Scaffold the project as described in stack.md.
5. Build a small playable slice: title screen, one map with walls, a moving hero, one NPC who talks, one item to pick up, and saving. Combat and quests come later through their own commands.
6. Check it as `/rpg-playtest` does and fix what fails.
7. Finish with how to run it, the controls, and the best next command.
