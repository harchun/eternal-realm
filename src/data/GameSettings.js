export const DEFAULT_GAME_SETTINGS = Object.freeze({
  joystickSensitivity: 1,
  cameraZoom: 1,
  tapToMove: true
});

function finiteNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

export function normalizeGameSettings(value = {}) {
  const source = value && typeof value === "object" ? value : {};
  return {
    joystickSensitivity: clamp(finiteNumber(source.joystickSensitivity, DEFAULT_GAME_SETTINGS.joystickSensitivity), 0.7, 1.5),
    cameraZoom: clamp(finiteNumber(source.cameraZoom, DEFAULT_GAME_SETTINGS.cameraZoom), 0.8, 1.2),
    tapToMove: source.tapToMove !== false
  };
}
