extends CharacterBody3D
class_name RealmPlayerController

@export var move_speed: float = 5.0
@export var acceleration: float = 18.0
@export var rotation_speed: float = 12.0
@export var max_health: float = 120.0
@export var attack_damage: float = 16.0
@export var attack_range: float = 12.0
@export var attack_cooldown: float = 1.05
@export var max_mp: float = 100.0
@export var mp_regen: float = 5.0

signal health_changed(current: float, maximum: float)
signal progression_changed(level: int, experience: int, gold: int)
signal kills_changed(total_kills: int)
signal resources_changed(health: float, max_health: float, mp: float, max_mp: float)

@onready var character_visual: RealmCharacterVisual = $VisualRoot

var health: float = 120.0
var mp: float = 100.0
var rapid_shot_cooldown: float = 0.0
var multishot_cooldown: float = 0.0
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
var _spawn_transform: Transform3D
var _is_dead := false

func _ready() -> void:
	_spawn_transform = global_transform
	health = max_health
	mp = max_mp
	resources_changed.emit(health, max_health, mp, max_mp)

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
	resources_changed.emit(health, max_health, mp, max_mp)

func take_damage(amount: float) -> void:
	if _is_dead or amount <= 0.0:
		return
	health = maxf(0.0, health - amount)
	health_changed.emit(health, max_health)
	resources_changed.emit(health, max_health, mp, max_mp)
	if health <= 0.0:
		_begin_respawn()
	elif character_visual:
		character_visual.play_state("hit")

func _begin_respawn() -> void:
	if _is_dead:
		return
	_is_dead = true
	velocity = Vector3.ZERO
	_attack_target = null
	_has_move_target = false
	if character_visual:
		character_visual.play_state("dead")
	set_physics_process(false)
	await get_tree().create_timer(3.0).timeout
	if not is_inside_tree():
		return
	global_transform = _spawn_transform
	velocity = Vector3.ZERO
	health = max_health
	mp = max_mp
	_is_dead = false
	if character_visual:
		character_visual.play_state("idle")
	set_physics_process(true)
	health_changed.emit(health, max_health)
	resources_changed.emit(health, max_health, mp, max_mp)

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
	var nearest_distance := attack_range + 3.0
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
	rapid_shot_cooldown = maxf(0.0, rapid_shot_cooldown - delta)
	multishot_cooldown = maxf(0.0, multishot_cooldown - delta)
	mp = minf(max_mp, mp + mp_regen * delta)
	_attack_animation_timer = maxf(0.0, _attack_animation_timer - delta)
	if Input.is_action_just_pressed("attack"):
		request_nearest_attack()
	if Input.is_action_just_pressed("skill_rapid"):
		cast_rapid_shot()
	if Input.is_action_just_pressed("skill_multi"):
		cast_multishot()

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
	resources_changed.emit(health, max_health, mp, max_mp)

func cast_rapid_shot() -> bool:
	if mp < 20.0 or rapid_shot_cooldown > 0.0:
		return false
	if _attack_target == null or not is_instance_valid(_attack_target):
		request_nearest_attack()
	if _attack_target == null or not is_instance_valid(_attack_target) or global_position.distance_to(_attack_target.global_position) > attack_range:
		return false
	mp -= 20.0
	rapid_shot_cooldown = 5.0
	_attack_animation_timer = 0.65
	var aim := _attack_target.global_position - global_position
	aim.y = 0.0
	if aim.length_squared() > 0.001:
		rotation.y = atan2(-aim.x, -aim.z)
	if character_visual:
		character_visual.play_state("special")
	_fire_arrow(_attack_target, 2.0)
	resources_changed.emit(health, max_health, mp, max_mp)
	return true

func cast_multishot() -> bool:
	if mp < 35.0 or multishot_cooldown > 0.0:
		return false
	var targets: Array[RealmMonster] = []
	for node in get_tree().get_nodes_in_group("monsters"):
		if node is RealmMonster and node.health > 0.0 and global_position.distance_to(node.global_position) <= attack_range:
			targets.append(node)
	if targets.is_empty():
		return false
	mp -= 35.0
	multishot_cooldown = 10.0
	_attack_animation_timer = 0.7
	if character_visual:
		character_visual.play_state("special")
	for target in targets:
		_fire_arrow(target, 0.8)
	resources_changed.emit(health, max_health, mp, max_mp)
	return true

func _perform_attack() -> void:
	if _attack_target == null or not is_instance_valid(_attack_target):
		return
	_attack_timer = attack_cooldown
	_attack_animation_timer = 0.55
	var aim := _attack_target.global_position - global_position
	aim.y = 0.0
	if aim.length_squared() > 0.001:
		rotation.y = atan2(-aim.x, -aim.z)
	if character_visual:
		character_visual.play_state("attack")
	if character_visual and character_visual.character_job == "archer":
		_fire_arrow(_attack_target)
	else:
		_attack_target.take_damage(attack_damage)

func _fire_arrow(target: RealmMonster, damage_multiplier: float = 1.0) -> void:
	if target == null or not is_instance_valid(target):
		return
	var start := global_position + Vector3.UP * 1.15
	var finish := target.global_position + Vector3.UP * 0.9
	var tracer := MeshInstance3D.new()
	tracer.name = "ArrowShotEffect"
	var line := ImmediateMesh.new()
	line.surface_begin(Mesh.PRIMITIVE_LINES)
	line.surface_add_vertex(start)
	line.surface_add_vertex(finish)
	line.surface_end()
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.albedo_color = Color(1.0, 0.78, 0.28, 1.0)
	material.emission_enabled = true
	material.emission = Color(1.0, 0.48, 0.08)
	material.emission_energy_multiplier = 2.2
	tracer.mesh = line
	tracer.material_override = material
	get_tree().current_scene.add_child(tracer)
	get_tree().create_timer(0.12).timeout.connect(tracer.queue_free)
	if is_instance_valid(target) and global_position.distance_to(target.global_position) <= attack_range + 0.5:
		target.take_damage(attack_damage * damage_multiplier)
