extends CharacterBody3D
class_name RealmPlayerController

@export var move_speed: float = 5.0
@export var acceleration: float = 18.0
@export var rotation_speed: float = 12.0
@export var max_health: float = 120.0
@export var attack_damage: float = 20.0
@export var attack_range: float = 2.0
@export var attack_cooldown: float = 0.85

signal health_changed(current: float, maximum: float)
signal progression_changed(level: int, experience: int, gold: int)
signal kills_changed(total_kills: int)

@onready var character_visual: RealmCharacterVisual = $VisualRoot

var health: float = 120.0
var level: int = 1
var experience: int = 0
var gold: int = 0
var kill_count: int = 0
var _gravity: float = float(ProjectSettings.get_setting("physics/3d/default_gravity"))
var _move_target: Vector3 = Vector3.ZERO
var _has_move_target: bool = false
var _attack_target: RealmMonster
var _attack_timer: float = 0.0
var _attack_animation_timer: float = 0.0

func _ready() -> void:
	health = max_health

func register_kill() -> void:
	kill_count += 1
	kills_changed.emit(kill_count)

func grant_reward(experience_amount: int, gold_amount: int) -> void:
	experience += maxi(0, experience_amount)
	gold += maxi(0, gold_amount)
	var required := level * 100
	while experience >= required:
		experience -= required
		level += 1
		max_health += 12.0
		health = minf(max_health, health + 12.0)
		required = level * 100
	progression_changed.emit(level, experience, gold)

func take_damage(amount: float) -> void:
	if amount <= 0.0:
		return
	health = maxf(0.0, health - amount)
	health_changed.emit(health, max_health)
	if character_visual:
		character_visual.play_state("hit")

func set_move_target(world_position: Vector3) -> void:
	_attack_target = null
	_move_target = Vector3(world_position.x, global_position.y, world_position.z)
	_has_move_target = true

func set_attack_target(monster: RealmMonster) -> void:
	if monster == null or not is_instance_valid(monster):
		return
	_attack_target = monster
	_has_move_target = false

func clear_move_target() -> void:
	_has_move_target = false
	_attack_target = null

func request_nearest_attack() -> void:
	var nearest: RealmMonster
	var nearest_distance := 4.0
	for node in get_tree().get_nodes_in_group("monsters"):
		if not node is RealmMonster:
			continue
		var distance := global_position.distance_to(node.global_position)
		if distance < nearest_distance:
			nearest = node
			nearest_distance = distance
	if nearest:
		set_attack_target(nearest)

func _physics_process(delta: float) -> void:
	_attack_timer = maxf(0.0, _attack_timer - delta)
	_attack_animation_timer = maxf(0.0, _attack_animation_timer - delta)
	if Input.is_action_just_pressed("attack"):
		request_nearest_attack()

	var input_vector := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var move_direction := Vector3(input_vector.x, 0.0, input_vector.y)
	if move_direction.length_squared() > 0.0001:
		_attack_target = null
		_has_move_target = false
		move_direction = move_direction.normalized()
	elif _attack_target != null:
		if not is_instance_valid(_attack_target) or _attack_target.health <= 0.0:
			_attack_target = null
		else:
			var to_target := _attack_target.global_position - global_position
			to_target.y = 0.0
			if to_target.length() > attack_range:
				move_direction = to_target.normalized()
			else:
				move_direction = Vector3.ZERO
				if _attack_timer <= 0.0:
					_perform_attack()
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
		if character_visual:
			character_visual.play_state("walk")
	else:
		velocity.x = move_toward(velocity.x, 0.0, acceleration * delta)
		velocity.z = move_toward(velocity.z, 0.0, acceleration * delta)
		if (_attack_target == null or _attack_animation_timer <= 0.0) and character_visual:
			character_visual.play_state("idle")

	if not is_on_floor():
		velocity.y -= _gravity * delta
	else:
		velocity.y = 0.0
	move_and_slide()

func _perform_attack() -> void:
	if _attack_target == null or not is_instance_valid(_attack_target):
		return
	_attack_timer = attack_cooldown
	_attack_animation_timer = 0.55
	if character_visual:
		character_visual.play_state("attack")
	_attack_target.take_damage(attack_damage)
