extends CharacterBody3D
class_name RealmPlayerController

@export var move_speed: float = 5.0
@export var acceleration: float = 18.0
@export var rotation_speed: float = 12.0
@export var max_health: float = 120.0

signal health_changed(current: float, maximum: float)

var health: float = 120.0

@onready var character_visual: RealmCharacterVisual = $VisualRoot

var _gravity: float = float(ProjectSettings.get_setting("physics/3d/default_gravity"))
var _move_target: Vector3 = Vector3.ZERO
var _has_move_target: bool = false

func _ready() -> void:
	health = max_health

func take_damage(amount: float) -> void:
	if amount <= 0.0:
		return
	health = maxf(0.0, health - amount)
	health_changed.emit(health, max_health)

func set_move_target(world_position: Vector3) -> void:
	_move_target = Vector3(world_position.x, global_position.y, world_position.z)
	_has_move_target = true

func clear_move_target() -> void:
	_has_move_target = false

func _physics_process(delta: float) -> void:
	var input_vector := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var move_direction := Vector3(input_vector.x, 0.0, input_vector.y)

	if move_direction.length_squared() > 0.0001:
		_has_move_target = false
		move_direction = move_direction.normalized()
	elif _has_move_target:
		var remaining := _move_target - global_position
		remaining.y = 0.0
		if remaining.length() <= 0.2:
			_has_move_target = false
		else:
			move_direction = remaining.normalized()

	if move_direction.length_squared() > 0.0001:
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
	if character_visual != null:
		character_visual.play_state("walk" if Vector2(velocity.x, velocity.z).length() > 0.15 else "idle")
