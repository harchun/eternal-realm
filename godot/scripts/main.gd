extends Node3D
class_name EternalRealmMain

@export var camera_follow_speed: float = 8.0
@onready var actors_root: Node3D = $Actors
@onready var camera_rig: Node3D = $CameraRig
@onready var player: CharacterBody3D = $Actors/Player

func _ready() -> void:
	assert(actors_root != null)
	assert(camera_rig != null)
	assert(player != null)
	print("Eternal Realm — Godot 4 runtime initialized.")

func _process(delta: float) -> void:
	var target_position := player.global_position + Vector3(0.0, 7.5, 11.0)
	camera_rig.global_position = camera_rig.global_position.lerp(
		target_position,
		1.0 - exp(-camera_follow_speed * delta)
	)
