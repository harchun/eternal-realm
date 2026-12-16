extends Node3D
class_name EternalRealmMain

@export var camera_follow_speed: float = 8.0
@onready var actors_root: Node3D = $Actors
@onready var camera_rig: Node3D = $CameraRig
@onready var camera: Camera3D = $CameraRig/Camera3D
@onready var player: RealmPlayerController = $Actors/Player

func _ready() -> void:
	assert(actors_root != null)
	assert(camera_rig != null)
	assert(camera != null)
	assert(player != null)
	print("Eternal Realm — Godot 4 runtime initialized.")

func _process(delta: float) -> void:
	var target_position := player.global_position + Vector3(0.0, 7.5, 11.0)
	camera_rig.global_position = camera_rig.global_position.lerp(
		target_position,
		1.0 - exp(-camera_follow_speed * delta)
	)

func _unhandled_input(event: InputEvent) -> void:
	var screen_position := Vector2.ZERO
	if event is InputEventMouseButton:
		if event.button_index != MOUSE_BUTTON_LEFT or not event.pressed:
			return
		screen_position = event.position
	elif event is InputEventScreenTouch:
		if not event.pressed:
			return
		screen_position = event.position
	else:
		return

	var ray_origin := camera.project_ray_origin(screen_position)
	var ray_direction := camera.project_ray_normal(screen_position)
	var query := PhysicsRayQueryParameters3D.create(
		ray_origin,
		ray_origin + ray_direction * 1000.0
	)
	query.exclude = [player.get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	if not hit.is_empty():
		player.set_move_target(hit.position)
