extends Node3D
class_name EternalRealmMain

@export var camera_follow_speed: float = 8.0
@onready var actors_root: Node3D = $Actors
@onready var camera_rig: Node3D = $CameraRig
@onready var camera: Camera3D = $CameraRig/Camera3D
@onready var player: RealmPlayerController = $Actors/Player
@onready var status_label: Label = $UI/Status

var _boss_unlocked := false
var mobile_controls: Control

func _ready() -> void:
	assert(actors_root != null)
	assert(camera_rig != null)
	assert(camera != null)
	assert(player != null)
	assert(player.character_visual.character_job == "archer", "The only playable profession must be archer.")
	assert(player.character_visual.model_instance != null, "Archer CC0 character GLB failed to load.")
	assert(player.character_visual.animation_player != null, "Player GLB has no imported AnimationPlayer.")
	assert(player.character_visual.play_state("idle"), "Player idle animation is missing.")
	var monsters := get_tree().get_nodes_in_group("monsters")
	assert(monsters.size() >= 3, "Expected wolf, orc and forest boss scenes.")
	for monster in monsters:
		assert(monster.visual.model_instance != null, "A monster CC0 GLB failed to load.")
		assert(monster.visual.animation_player != null, "A monster GLB has no AnimationPlayer.")
		assert(monster.visual.play_state("idle"), "A monster idle animation is missing.")
	player.health_changed.connect(_on_player_health_changed)
	player.resources_changed.connect(_on_resources_changed)
	var controls := Control.new()
	controls.name = "MobileControls"
	controls.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	controls.set_script(load("res://godot/scripts/mobile_controls.gd"))
	$UI.add_child(controls)
	mobile_controls = controls
	player.progression_changed.connect(_on_progression_changed)
	player.kills_changed.connect(_on_kills_changed)
	for boss in get_tree().get_nodes_in_group("bosses"):
		boss.set_boss_locked(true)
	_update_status(player.health, player.max_health)
	print("Eternal Realm — Godot 4 runtime initialized.")

func _process(delta: float) -> void:
	var viewport_size: Vector2 = get_viewport().get_visible_rect().size
	var portrait := viewport_size.y > viewport_size.x
	$UI/OrientationOverlay.visible = portrait
	if mobile_controls:
		mobile_controls.visible = not portrait
	var target_position := player.global_position + Vector3(0.0, 22.0, 36.0)
	camera_rig.global_position = camera_rig.global_position.lerp(
		target_position,
		1.0 - exp(-camera_follow_speed * 1.8 * delta)
	)
	camera.look_at(player.global_position + Vector3.UP * 0.9, Vector3.UP)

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
		if hit.collider is RealmMonster:
			player.set_attack_target(hit.collider)
		else:
			player.set_move_target(hit.position)

func _on_player_health_changed(current: float, maximum: float) -> void:
	_update_status(current, maximum)

func _on_resources_changed(current: float, maximum: float, current_mp: float, maximum_mp: float) -> void:
	_update_status(current, maximum)

func _on_kills_changed(total_kills: int) -> void:
	if total_kills >= 5 and not _boss_unlocked:
		_boss_unlocked = true
		for boss in get_tree().get_nodes_in_group("bosses"):
			boss.set_boss_locked(false)
	_update_status(player.health, player.max_health)

func _on_progression_changed(_level: int, _experience: int, _gold: int) -> void:
	_update_status(player.health, player.max_health)

func _update_status(current: float, maximum: float) -> void:
	status_label.text = "永恆領域  ·  弓箭手 Lv.%d  ·  EXP %d/%d  ·  金幣 %d  ·  擊殺 %d/5\nHP %.0f/%.0f  ·  MP %.0f/%.0f  ·  強力箭 Q %.1fs  ·  多重箭 E %.1fs" % [player.level, player.experience, player.level * 100, player.gold, player.kill_count, current, maximum, player.mp, player.max_mp, player.rapid_shot_cooldown, player.multishot_cooldown]
