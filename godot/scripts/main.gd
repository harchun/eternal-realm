extends Node3D
class_name EternalRealmMain

## Godot 4 migration entry point.
## Gameplay systems are ported into dedicated nodes/resources; this script only
## owns high-level scene composition and must not contain gameplay rules.

@onready var world_root: Node3D = $WorldRoot
@onready var actors_root: Node3D = $Actors
@onready var effects_root: Node3D = $Effects
@onready var camera_rig: Node3D = $CameraRig

func _ready() -> void:
	assert(world_root != null)
	assert(actors_root != null)
	assert(effects_root != null)
	assert(camera_rig != null)
	print("Eternal Realm Godot migration workspace initialized.")
