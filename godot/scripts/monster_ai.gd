extends CharacterBody3D
class_name RealmMonster

signal health_changed(current: float, maximum: float)
signal defeated(monster: RealmMonster)

@export var max_health: float = 45.0
@export var move_speed: float = 2.1
@export var aggro_range: float = 9.0
@export var attack_range: float = 1.65
@export var attack_damage: float = 6.0
@export var attack_cooldown: float = 1.8
@export var patrol_radius: float = 4.0
@export var patrol_interval: float = 3.0
@export var reward_experience: int = 24
@export var reward_gold: int = 8
@export var is_boss: bool = false

@onready var visual: RealmCharacterVisual = $VisualRoot

var health: float
var target: Node3D
var _gravity := 24.0
var _cooldown := 0.0
var _attack_animation_timer := 0.0
var _patrol_timer := 0.0
var _patrol_target := Vector3.ZERO
var _dead := false
var _boss_locked := false

func _ready() -> void:
	health = max_health
	add_to_group("monsters")
	if is_boss:
		add_to_group("bosses")
	_patrol_target = global_position
	_patrol_timer = 0.5
	_find_player()

func _physics_process(delta: float) -> void:
	if _dead or _boss_locked:
		return
	if target == null or not is_instance_valid(target):
		_find_player()
	_cooldown = maxf(0.0, _cooldown - delta)
	_attack_animation_timer = maxf(0.0, _attack_animation_timer - delta)
	var direction := Vector3.ZERO
	var should_attack := false
	var distance := INF
	if target != null:
		var offset := target.global_position - global_position
		offset.y = 0.0
		distance = offset.length()
		if distance <= aggro_range:
			if distance > attack_range:
				direction = offset.normalized()
			elif _cooldown <= 0.0:
				should_attack = true
		else:
			target = null
	if target == null:
		direction = _get_patrol_direction(delta)
	_move(direction, delta)
	if should_attack:
		_attack_target()

func set_boss_locked(locked: bool) -> void:
	_boss_locked = locked
	visible = not locked
	set_physics_process(not locked)
	_set_collision_enabled(self, not locked)

func _set_collision_enabled(node: Node, enabled: bool) -> void:
	if node is CollisionShape3D or node is CollisionPolygon3D:
		node.set_deferred("disabled", not enabled)
	for child in node.get_children():
		_set_collision_enabled(child, enabled)

func _find_player() -> void:
	var players := get_tree().get_nodes_in_group("player")
	if not players.is_empty():
		target = players[0] as Node3D

func _get_patrol_direction(delta: float) -> Vector3:
	_patrol_timer -= delta
	var offset := _patrol_target - global_position
	offset.y = 0.0
	if _patrol_timer <= 0.0 or offset.length() < 0.35:
		var angle := randf() * TAU
		var radius := randf_range(0.8, patrol_radius)
		_patrol_target = global_position + Vector3(cos(angle), 0.0, sin(angle)) * radius
		_patrol_timer = patrol_interval
		return Vector3.ZERO
	return offset.normalized()

func _move(direction: Vector3, delta: float) -> void:
	if direction.length_squared() > 0.001:
		velocity.x = move_toward(velocity.x, direction.x * move_speed, 10.0 * delta)
		velocity.z = move_toward(velocity.z, direction.z * move_speed, 10.0 * delta)
		rotation.y = lerp_angle(rotation.y, atan2(-direction.x, -direction.z), 8.0 * delta)
		if visual:
			visual.play_state("walk")
	else:
		velocity.x = move_toward(velocity.x, 0.0, 10.0 * delta)
		velocity.z = move_toward(velocity.z, 0.0, 10.0 * delta)
		if visual and _attack_animation_timer <= 0.0:
			visual.play_state("idle")
	if not is_on_floor():
		velocity.y -= _gravity * delta
	else:
		velocity.y = 0.0
	move_and_slide()

func _attack_target() -> void:
	_cooldown = attack_cooldown
	_attack_animation_timer = 0.6
	if visual:
		visual.play_state("attack")
	if target.has_method("take_damage"):
		target.take_damage(attack_damage)

func take_damage(amount: float) -> void:
	if _dead or amount <= 0.0:
		return
	health = maxf(0.0, health - amount)
	health_changed.emit(health, max_health)
	if health <= 0.0:
		_die()
	elif visual:
		visual.play_state("hit")

func _die() -> void:
	_dead = true
	velocity = Vector3.ZERO
	defeated.emit(self)
	var reward_target := target
	if reward_target == null or not is_instance_valid(reward_target):
		var players := get_tree().get_nodes_in_group("player")
		if not players.is_empty():
			reward_target = players[0] as Node3D
	if reward_target != null:
		if reward_target.has_method("grant_reward"):
			reward_target.grant_reward(reward_experience, reward_gold)
		if reward_target.has_method("register_kill"):
			reward_target.register_kill()
	if visual and visual.play_state("dead"):
		await get_tree().create_timer(1.4).timeout
	queue_free()
