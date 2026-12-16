extends CharacterBody3D
class_name RealmPlayerController

## Gameplay controller only. Final character appearance and animation must come
## from a licensed imported GLB scene assigned to visual_scene.

@export var move_speed: float = 5.0
@export var acceleration: float = 18.0
@export var rotation_speed: float = 12.0
@export var visual_scene: PackedScene

@onready var visual_root: Node3D = $VisualRoot

var _gravity: float = float(ProjectSettings.get_setting("physics/3d/default_gravity"))

func _ready() -> void:
	if visual_scene:
		var character_visual := visual_scene.instantiate()
		visual_root.add_child(character_visual)

func _physics_process(delta: float) -> void:
	var input_vector := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var move_direction := Vector3(input_vector.x, 0.0, input_vector.y)

	if move_direction.length_squared() > 0.0001:
		move_direction = move_direction.normalized()
		velocity.x = move_toward(velocity.x, move_direction.x * move_speed, acceleration * delta)
		velocity.z = move_toward(velocity.z, move_direction.z * move_speed, acceleration * delta)
		var target_yaw := atan2(-move_direction.x, -move_direction.z)
		rotation.y = lerp_angle(rotation.y, target_yaw, minf(rotation_speed * delta, 1.0))
	else:
		velocity.x = move_toward(velocity.x, 0.0, acceleration * delta)
		velocity.z = move_toward(velocity.z, 0.0, acceleration * delta)

	if not is_on_floor():
		velocity.y -= _gravity * delta
	else:
		velocity.y = 0.0

	move_and_slide()
