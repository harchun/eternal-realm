export const WORLD_BOSS_WINDOWS = Object.freeze([
  Object.freeze({ hour: 6, minute: 0, durationMinutes: 30 }),
  Object.freeze({ hour: 12, minute: 0, durationMinutes: 30 }),
  Object.freeze({ hour: 18, minute: 0, durationMinutes: 30 }),
  Object.freeze({ hour: 22, minute: 0, durationMinutes: 30 })
]);

export const WORLD_BOSS_REWARD = Object.freeze({
  gold: 500,
  exp: 650,
  itemId: "worldSigil"
});

function pad(value) {
  return String(value).padStart(2, "0");
}

function eventId(date, window) {
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + "-" + pad(window.hour) + pad(window.minute);
}

function atLocalTime(date, window, dayOffset = 0) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + dayOffset, window.hour, window.minute, 0, 0);
}

export function getWorldBossEventStatus(now = new Date(), defeatedEventIds = []) {
  const date = now instanceof Date ? new Date(now.getTime()) : new Date(now);
  if (!Number.isFinite(date.getTime())) return { active: false, defeated: false, eventId: null, nextStartAt: null, remainingSeconds: 0 };
  const minuteOfDay = date.getHours() * 60 + date.getMinutes();
  const activeWindow = WORLD_BOSS_WINDOWS.find((window) => {
    const start = window.hour * 60 + window.minute;
    return minuteOfDay >= start && minuteOfDay < start + window.durationMinutes;
  });
  const ids = Array.isArray(defeatedEventIds) ? defeatedEventIds : [];
  if (activeWindow) {
    const startAt = atLocalTime(date, activeWindow);
    const endAt = new Date(startAt.getTime() + activeWindow.durationMinutes * 60000);
    const id = eventId(date, activeWindow);
    const nextWindow = WORLD_BOSS_WINDOWS.find((window) => window.hour * 60 + window.minute > minuteOfDay);
    const nextStartAt = nextWindow ? atLocalTime(date, nextWindow) : atLocalTime(date, WORLD_BOSS_WINDOWS[0], 1);
    return {
      active: true,
      defeated: ids.includes(id),
      eventId: id,
      startAt,
      endAt,
      nextStartAt,
      remainingSeconds: Math.max(0, Math.floor((endAt.getTime() - date.getTime()) / 1000))
    };
  }
  const nextWindow = WORLD_BOSS_WINDOWS.find((window) => window.hour * 60 + window.minute > minuteOfDay);
  const nextStartAt = nextWindow ? atLocalTime(date, nextWindow) : atLocalTime(date, WORLD_BOSS_WINDOWS[0], 1);
  return {
    active: false,
    defeated: false,
    eventId: null,
    startAt: null,
    endAt: null,
    nextStartAt,
    remainingSeconds: Math.max(0, Math.floor((nextStartAt.getTime() - date.getTime()) / 1000))
  };
}

export function claimWorldBossReward(defeatedEventIds, id) {
  const ids = Array.isArray(defeatedEventIds)
    ? defeatedEventIds.filter((entry) => typeof entry === "string").slice(-30)
    : [];
  if (typeof id !== "string" || !/^\d{4}-\d{2}-\d{2}-\d{4}$/.test(id)) {
    return { ok: false, reason: "invalid_event", defeatedEventIds: ids, reward: null };
  }
  if (ids.includes(id)) return { ok: false, reason: "already_claimed", defeatedEventIds: ids, reward: null };
  return {
    ok: true,
    reason: "claimed",
    defeatedEventIds: [...ids, id].slice(-30),
    reward: { ...WORLD_BOSS_REWARD }
  };
}
