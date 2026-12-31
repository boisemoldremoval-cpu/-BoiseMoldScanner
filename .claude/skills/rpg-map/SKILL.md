---
name: rpg-map
description: Add an area to a browser RPG, such as a town, dungeon, forest or building interior, with collisions and exits. Use when adding or changing RPG maps.
argument-hint: [area description]
---
Add this area to the RPG: $ARGUMENTS

Read [the shared rules](../rpg-new/stack.md), the game's `DESIGN.md`, and Phaser's `tilemaps` guide.

1. Define the map in `src/data/maps/`: tile layers, collision, spawn points, NPCs, chests, enemies and exits.
2. Load it through the shared world scene. Do not create a new scene class per map.
3. Connect it both ways to an existing area. Arriving must never place the hero on an exit or inside a wall.
4. Give it one landmark, one optional secret and one reason to visit.
5. Add a test that every spawn, NPC, chest and exit can be reached from the entrance (flood fill over walkable tiles).
6. Walk in and out in the browser and look at a screenshot.
