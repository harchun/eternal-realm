extends Control
class_name RealmMobileControls

const UI_FONT: Font = preload("res://assets/fonts/NotoSansCJKtc-Regular.otf")

var _joystick_touch := -1
var _button_touches: Dictionary = {}
var _joystick_origin := Vector2.ZERO
var _joystick_vector := Vector2.ZERO
var _buttons := {
	"attack": Rect2(),
	"skill_rapid": Rect2(),
	"skill_multi": Rect2()
}

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_PASS
	set_process_input(true)
	_update_button_rects()
	queue_redraw()

func _notification(what: int) -> void:
	if what == NOTIFICATION_RESIZED:
		_update_button_rects()
		queue_redraw()

func _update_button_rects() -> void:
	var h := size.y
	var w := size.x
	_buttons["attack"] = Rect2(Vector2(w - 112.0, h - 112.0), Vector2(88.0, 88.0))
	_buttons["skill_rapid"] = Rect2(Vector2(w - 218.0, h - 104.0), Vector2(76.0, 76.0))
	_buttons["skill_multi"] = Rect2(Vector2(w - 310.0, h - 100.0), Vector2(70.0, 70.0))

func _draw() -> void:
	var h := size.y
	var base := Vector2(112.0, h - 112.0)
	draw_circle(base, 76.0, Color(0.05, 0.08, 0.1, 0.28))
	draw_arc(base, 76.0, 0.0, TAU, 48, Color(0.85, 0.9, 0.8, 0.6), 3.0, true)
	draw_circle(base + _joystick_vector * 42.0, 29.0, Color(0.85, 0.9, 0.8, 0.55))
	_draw_button("skill_multi", "多重箭", Color(0.2, 0.48, 0.72, 0.72))
	_draw_button("skill_rapid", "強力箭", Color(0.65, 0.38, 0.12, 0.78))
	_draw_button("attack", "普攻", Color(0.65, 0.16, 0.12, 0.82))

func _draw_button(action: String, label: String, fill: Color) -> void:
	var rect: Rect2 = _buttons[action]
	if rect.size == Vector2.ZERO:
		return
	var center := rect.position + rect.size * 0.5
	var radius := minf(rect.size.x, rect.size.y) * 0.5
	draw_circle(center, radius, fill)
	draw_arc(center, radius, 0.0, TAU, 40, Color(1, 1, 1, 0.75), 2.5, true)
	var font: Font = UI_FONT
	var font_size := 16 if action == "attack" else 13
	draw_string(font, center + Vector2(-radius * 0.55, 5.0), label, HORIZONTAL_ALIGNMENT_CENTER, radius * 1.1, font_size, Color.WHITE)

func _gui_input(event: InputEvent) -> void:
	_update_button_rects()
	if event is InputEventScreenTouch:
		var pos: Vector2 = event.position
		if event.pressed:
			if _joystick_touch == -1 and pos.x < 220.0 and pos.y > size.y - 220.0:
				_joystick_touch = event.index
				_joystick_origin = Vector2(112.0, size.y - 112.0)
				_update_joystick(pos)
				accept_event()
				return
			for action in _buttons:
				var button_rect: Rect2 = _buttons[action]
				if button_rect.has_point(pos):
					_button_touches[event.index] = action
					Input.action_press(action)
					accept_event()
					return
		else:
			if event.index == _joystick_touch:
				_joystick_touch = -1
				_joystick_vector = Vector2.ZERO
				_release_movement()
				queue_redraw()
				accept_event()
				return
			if _button_touches.has(event.index):
				Input.action_release(_button_touches[event.index])
				_button_touches.erase(event.index)
				accept_event()
	elif event is InputEventScreenDrag and event.index == _joystick_touch:
		_update_joystick(event.position)
		accept_event()

func _update_joystick(pos: Vector2) -> void:
	var offset := pos - _joystick_origin
	_joystick_vector = offset.limit_length(68.0) / 68.0
	_set_axis("move_left", "move_right", _joystick_vector.x)
	_set_axis("move_forward", "move_back", _joystick_vector.y)
	queue_redraw()

func _set_axis(negative: String, positive: String, value: float) -> void:
	if value < -0.22:
		Input.action_press(negative)
	else:
		Input.action_release(negative)
	if value > 0.22:
		Input.action_press(positive)
	else:
		Input.action_release(positive)

func _release_movement() -> void:
	for action in ["move_left", "move_right", "move_forward", "move_back"]:
		Input.action_release(action)
