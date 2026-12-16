extends Node3D
class_name RealmCharacterVisual

## Loads the existing CC0 rigged GLB assets. No generated or placeholder meshes.
@export_enum("knight", "archer", "mage", "prince", "wolf", "orc", "boss") var character_job: String = "knight"
@export var target_height: float = 1.9
@export var animation_fade: float = 0.16

const MODEL_PATHS := {
	"knight": "res://assets/characters/knight/knight.glb",
	"archer": "res://assets/characters/archer/archer.glb",
	"mage": "res://assets/characters/mage/mage.glb",
	"prince": "res://assets/characters/prince/prince.glb",
	"wolf": "res://assets/monsters/wolf.glb",
	"orc": "res://assets/monsters/orc.glb",
	"boss": "res://assets/monsters/boss.glb"
}
const ANIMATION_ALIASES := {
	"idle": ["idle"],
	"walk": ["walk", "run"],
	"attack": ["attack"],
	"hit": ["hit"],
	"death": ["death"],
	"special": ["special"],
	"dead": ["dead", "death"]
}

var model_instance: Node3D
var animation_player: AnimationPlayer
var _animation_names: Dictionary = {}
var _active_animation := ""

func _ready() -> void:
	_load_character()

func _load_character() -> void:
	var model_path: String = MODEL_PATHS.get(character_job, MODEL_PATHS["knight"])
	if not ResourceLoader.exists(model_path):
		push_error("Character GLB is missing: %s. Run the Godot asset preparation step." % model_path)
		return
	var packed := load(model_path) as PackedScene
	if packed == null:
		push_error("Godot could not import character GLB: %s" % model_path)
		return
	model_instance = packed.instantiate() as Node3D
	if model_instance == null:
		push_error("Character GLB root must be Node3D: %s" % model_path)
		return
	add_child(model_instance)
	_fit_model_to_height()
	animation_player = _find_animation_player(model_instance)
	if animation_player == null:
		push_warning("No AnimationPlayer found in character GLB: %s" % model_path)
		return
	_build_animation_lookup()
	play_state("idle")

func _fit_model_to_height() -> void:
	var meshes: Array[MeshInstance3D] = []
	_collect_meshes(model_instance, meshes)
	var combined_bounds := AABB()
	var has_bounds := false
	var inverse_root := model_instance.global_transform.affine_inverse()
	for mesh_instance in meshes:
		if mesh_instance.mesh == null:
			continue
		var relative_transform := inverse_root * mesh_instance.global_transform
		var transformed_bounds: AABB = mesh_instance.get_aabb() * relative_transform
		if not has_bounds:
			combined_bounds = transformed_bounds
			has_bounds = true
		else:
			combined_bounds = combined_bounds.merge(transformed_bounds)
	if not has_bounds or combined_bounds.size.y <= 0.001:
		push_warning("Could not determine character mesh height; using source scale.")
		return
	var factor := target_height / combined_bounds.size.y
	model_instance.scale = Vector3.ONE * factor
	model_instance.position.y = -combined_bounds.position.y * factor

func _collect_meshes(node: Node, output: Array[MeshInstance3D]) -> void:
	if node is MeshInstance3D:
		output.append(node)
	for child in node.get_children():
		_collect_meshes(child, output)

func _find_animation_player(node: Node) -> AnimationPlayer:
	if node is AnimationPlayer:
		return node
	for child in node.get_children():
		var found := _find_animation_player(child)
		if found != null:
			return found
	return null

func _build_animation_lookup() -> void:
	_animation_names.clear()
	for animation_name in animation_player.get_animation_list():
		_animation_names[String(animation_name).to_lower()] = String(animation_name)

func play_state(state: String) -> bool:
	if animation_player == null:
		return false
	var aliases: Array = ANIMATION_ALIASES.get(state, [state.to_lower()])
	for alias in aliases:
		var resolved: String = _animation_names.get(String(alias).to_lower(), "")
		if resolved.is_empty():
			continue
		var animation := animation_player.get_animation(resolved)
		if animation == null:
			continue
		if resolved == _active_animation and animation_player.is_playing():
			return true
		var loop_mode := Animation.LOOP_LINEAR if state in ["idle", "walk"] else Animation.LOOP_NONE
		animation.loop_mode = loop_mode
		animation_player.play(resolved, animation_fade)
		_active_animation = resolved
		return true
	return false
