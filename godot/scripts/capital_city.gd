extends Node3D
class_name RealmCapitalCity

## Uses only existing CC0 KayKit GLTF models for buildings, walls, props and trees.
## Ground and road planes remain gameplay surfaces, not replacement architecture.

const ASSET_ROOT := "res://assets/vendor/kaykit-medieval/Assets/gltf/"

func _ready() -> void:
	_spawn_ground_surfaces()
	_spawn("buildings/green", "building_castle_green", [{"x": -19.0, "z": -19.0, "height": 12.0}])
	_spawn("buildings/green", "building_blacksmith_green", [{"x": 20.0, "z": -17.0, "height": 6.0}])
	_spawn("buildings/green", "building_market_green", [{"x": 20.0, "z": 17.0, "height": 6.0}])
	_spawn("buildings/green", "building_tavern_green", [{"x": 0.0, "z": 23.0, "height": 7.0}])
	_spawn("buildings/green", "building_church_green", [{"x": -22.0, "z": 12.0, "height": 8.0}])
	_spawn("buildings/green", "building_home_A_green", [
		{"x": -27.0, "z": -5.0, "height": 5.5},
		{"x": 27.0, "z": 24.0, "height": 5.5}
	])
	_spawn("buildings/green", "building_home_B_green", [
		{"x": 27.0, "z": -5.0, "height": 6.0},
		{"x": -27.0, "z": 24.0, "height": 6.0}
	])
	_spawn("buildings/green", "building_tower_A_green", [
		{"x": -33.0, "z": -33.0, "height": 8.5},
		{"x": -33.0, "z": 33.0, "height": 8.5},
		{"x": 33.0, "z": -33.0, "height": 8.5},
		{"x": 33.0, "z": 33.0, "height": 8.5}
	])
	_spawn("buildings/green", "building_barracks_green", [{"x": 20.0, "z": -27.0, "height": 7.2}])
	_spawn("buildings/green", "building_archeryrange_green", [{"x": -20.0, "z": 27.0, "height": 7.2}])
	_spawn("buildings/green", "building_well_green", [{"x": 0.0, "z": 14.0, "height": 2.5}])
	_spawn_walls()
	_spawn("buildings/neutral", "building_bridge_A", [
		{"x": 0.0, "z": -38.5, "height": 4.0},
		{"x": 0.0, "z": 38.5, "height": 4.0},
		{"x": -38.5, "z": 0.0, "height": 4.0, "rotation": PI / 2.0},
		{"x": 38.5, "z": 0.0, "height": 4.0, "rotation": PI / 2.0}
	])
	_spawn("buildings/neutral", "wall_straight_gate", [
		{"x": 0.0, "z": -33.0, "height": 3.2},
		{"x": 0.0, "z": 33.0, "height": 3.2},
		{"x": -33.0, "z": 0.0, "height": 3.2, "rotation": PI / 2.0},
		{"x": 33.0, "z": 0.0, "height": 3.2, "rotation": PI / 2.0}
	])
	_spawn_props()
	_spawn("decoration/nature", "tree_single_A", [
		{"x": -15.0, "z": -15.0, "height": 4.2},
		{"x": 15.0, "z": -15.0, "height": 4.2},
		{"x": -15.0, "z": 15.0, "height": 4.2},
		{"x": 15.0, "z": 15.0, "height": 4.2},
		{"x": -43.0, "z": -42.0, "height": 4.8},
		{"x": 43.0, "z": -42.0, "height": 4.8}
	])
	_spawn("decoration/nature", "tree_single_B", [
		{"x": -43.0, "z": 42.0, "height": 4.8},
		{"x": 43.0, "z": 42.0, "height": 4.8},
		{"x": 0.0, "z": -44.0, "height": 4.8},
		{"x": 0.0, "z": 44.0, "height": 4.8}
	])

func _spawn_ground_surfaces() -> void:
	var ground := MeshInstance3D.new()
	ground.name = "GroundSurface"
	var ground_mesh := PlaneMesh.new()
	ground_mesh.size = Vector2(110.0, 110.0)
	ground.mesh = ground_mesh
	var ground_material := StandardMaterial3D.new()
	ground_material.albedo_color = Color(0.22, 0.31, 0.20)
	ground_material.roughness = 1.0
	ground.material_override = ground_material
	ground.position.y = -0.035
	ground.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(ground)

	var road_material := StandardMaterial3D.new()
	road_material.albedo_color = Color(0.43, 0.39, 0.30)
	road_material.roughness = 1.0
	_add_road(Vector2(5.0, 72.0), Vector3(0.0, 0.0, 0.0), road_material)
	_add_road(Vector2(72.0, 5.0), Vector3(0.0, 0.005, 0.0), road_material)
	_add_road(Vector2(4.0, 36.0), Vector3(-19.0, 0.01, 0.0), road_material)
	_add_road(Vector2(4.0, 36.0), Vector3(19.0, 0.01, 0.0), road_material)

func _add_road(size: Vector2, at: Vector3, material: Material) -> void:
	var road := MeshInstance3D.new()
	var mesh := PlaneMesh.new()
	mesh.size = size
	road.mesh = mesh
	road.material_override = material
	road.position = at
	road.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(road)

func _spawn_walls() -> void:
	var placements: Array[Dictionary] = []
	for x in [-29.0, -23.0, -17.0, -11.0, -5.0, 5.0, 11.0, 17.0, 23.0, 29.0]:
		placements.append({"x": x, "z": -33.0, "height": 3.2})
		placements.append({"x": x, "z": 33.0, "height": 3.2})
	for z in [-29.0, -23.0, -17.0, -11.0, -5.0, 5.0, 11.0, 17.0, 23.0, 29.0]:
		placements.append({"x": -33.0, "z": z, "height": 3.2, "rotation": PI / 2.0})
		placements.append({"x": 33.0, "z": z, "height": 3.2, "rotation": PI / 2.0})
	_spawn("buildings/neutral", "wall_straight", placements)

func _spawn_props() -> void:
	_spawn("decoration/props", "barrel", [
		{"x": 16.2, "z": 12.2, "height": 0.9}, {"x": 23.8, "z": 12.2, "height": 0.9},
		{"x": 16.2, "z": 21.8, "height": 0.9}, {"x": 24.0, "z": 21.8, "height": 0.9}
	])
	_spawn("decoration/props", "crate_A_big", [
		{"x": 17.2, "z": 13.4, "height": 0.85}, {"x": 22.8, "z": 13.4, "height": 0.85},
		{"x": 17.2, "z": 23.0, "height": 0.85}, {"x": 24.8, "z": 23.0, "height": 0.85}
	])
	_spawn("decoration/props", "sack", [
		{"x": 18.2, "z": 12.4, "height": 0.65}, {"x": 22.0, "z": 12.4, "height": 0.65}
	])
	_spawn("decoration/props", "wheelbarrow", [{"x": 25.8, "z": 17.5, "height": 1.05, "rotation": -PI / 2.0}])
	_spawn("decoration/props", "resource_lumber", [{"x": 25.4, "z": -22.0, "height": 1.0}, {"x": 26.5, "z": -22.0, "height": 1.0}])
	_spawn("decoration/props", "resource_stone", [{"x": 14.0, "z": -22.0, "height": 0.9}, {"x": 15.0, "z": -22.0, "height": 0.9}])
	_spawn("decoration/props", "weaponrack", [{"x": 25.0, "z": -27.0, "height": 1.5}])
	_spawn("decoration/props", "target", [{"x": -13.5, "z": 26.0, "height": 1.6}, {"x": -13.5, "z": 29.0, "height": 1.6}])
	_spawn("decoration/props", "flag_green", [
		{"x": -12.5, "z": -24.5, "height": 2.8}, {"x": 12.5, "z": -24.5, "height": 2.8},
		{"x": -12.5, "z": 24.5, "height": 2.8}, {"x": 12.5, "z": 24.5, "height": 2.8}
	])

func _spawn(folder: String, asset_name: String, placements: Array[Dictionary]) -> void:
	var asset_path := ASSET_ROOT + folder + "/" + asset_name + ".gltf"
	if not ResourceLoader.exists(asset_path):
		push_warning("Capital city asset is not imported: %s" % asset_path)
		return
	var packed := load(asset_path) as PackedScene
	if packed == null:
		push_warning("Capital city asset could not be loaded: %s" % asset_path)
		return
	for placement in placements:
		var instance := packed.instantiate() as Node3D
		if instance == null:
			continue
		instance.name = "KayKit_" + asset_name
		add_child(instance)
		var bounds := _get_model_bounds(instance)
		var scale_factor: float = 1.0
		if bounds.size.y > 0.001:
			scale_factor = float(placement.get("height", 1.9)) / bounds.size.y
			instance.scale = Vector3.ONE * scale_factor
			instance.position = Vector3(
				float(placement.get("x", 0.0)),
				-bounds.position.y * scale_factor,
				float(placement.get("z", 0.0))
			)
		else:
			instance.position = Vector3(float(placement.get("x", 0.0)), 0.0, float(placement.get("z", 0.0)))
		instance.rotation.y = float(placement.get("rotation", 0.0))
		if folder.begins_with("buildings/") and asset_name != "wall_straight_gate":
			_add_building_collision(instance, bounds, scale_factor)
		_set_model_shadows(instance)

func _add_building_collision(model: Node3D, bounds: AABB, scale_factor: float) -> void:
	var body := StaticBody3D.new()
	body.name = model.name + "_Collision"
	body.position = model.position
	body.rotation = model.rotation
	var collision := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = bounds.size * scale_factor
	collision.shape = box
	collision.position = (bounds.position + bounds.size * 0.5) * scale_factor
	body.add_child(collision)
	add_child(body)

func _get_model_bounds(root: Node3D) -> AABB:
	var result := AABB()
	var has_bounds := false
	var inverse_root := root.global_transform.affine_inverse()
	var meshes: Array[MeshInstance3D] = []
	_collect_meshes(root, meshes)
	for mesh_instance in meshes:
		if mesh_instance.mesh == null:
			continue
		var relative_transform := inverse_root * mesh_instance.global_transform
		var transformed: AABB = mesh_instance.get_aabb() * relative_transform
		if not has_bounds:
			result = transformed
			has_bounds = true
		else:
			result = result.merge(transformed)
	return result

func _collect_meshes(node: Node, output: Array[MeshInstance3D]) -> void:
	if node is MeshInstance3D:
		output.append(node)
	for child in node.get_children():
		_collect_meshes(child, output)

func _set_model_shadows(node: Node) -> void:
	if node is GeometryInstance3D:
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		node.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	for child in node.get_children():
		_set_model_shadows(child)
