# Godot 4 runtime

The single Godot project lives at the repository root in `project.godot`. Open the repository root in Godot 4.8 stable.

## Runtime files
- Main scene: `godot/scenes/main.tscn`
- Player scene: `godot/scenes/player.tscn`
- Main scene composition: `godot/scripts/main.gd`
- Character controller: `godot/scripts/player_controller.gd`

This directory contains scenes and scripts only; it is not a second nested Godot project.

## Current migration state
The main scene, collision floor, CharacterBody3D player controller, WASD movement and camera follow are in place. The player currently has physics/collision but no visible final character until the licensed GLB asset pipeline is connected. Combat, monsters, NPCs, maps, quests, inventory, persistence and network account integration are still to be ported.
