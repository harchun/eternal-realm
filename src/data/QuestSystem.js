export const SIDE_QUESTS = Object.freeze([
  Object.freeze({ id: "slime_hunt", type: "slime", target: 3, title: "清理營地周邊", rewardGold: 45, rewardExp: 55 }),
  Object.freeze({ id: "wolf_hunt", type: "wolf", target: 2, title: "灰狼威脅", rewardGold: 70, rewardExp: 85 }),
  Object.freeze({ id: "orc_hunt", type: "orc", target: 2, title: "獸人戰團", rewardGold: 90, rewardExp: 110 })
]);

export const DAILY_QUEST = Object.freeze({
  id: "daily_hunt",
  title: "每日狩獵",
  target: 8,
  rewardGold: 120,
  rewardExp: 150
});

function safeCount(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0;
}

export function localQuestDay(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createQuestProgress(value = {}, dayKey = localQuestDay()) {
  const saved = value && typeof value === "object" ? value : {};
  const side = {};
  for (const quest of SIDE_QUESTS) side[quest.id] = safeCount(saved.side?.[quest.id]);
  const daily = saved.dayKey === dayKey ? safeCount(saved.daily?.kills) : 0;
  const claimed = Array.isArray(saved.claimed) ? saved.claimed.filter((id) =>
    SIDE_QUESTS.some((quest) => quest.id === id) || (id === DAILY_QUEST.id && saved.dayKey === dayKey)
  ) : [];
  const trackedIds = [...SIDE_QUESTS.map((quest) => quest.id), DAILY_QUEST.id];
  const trackedQuestId = trackedIds.includes(saved.trackedQuestId) ? saved.trackedQuestId : SIDE_QUESTS[0].id;
  return { dayKey, side, daily: { kills: daily }, claimed, trackedQuestId };
}

export function recordMonsterKill(value, monsterType, dayKey = localQuestDay()) {
  const progress = createQuestProgress(value, dayKey);
  const quest = SIDE_QUESTS.find((entry) => entry.type === monsterType);
  if (quest) progress.side[quest.id] += 1;
  progress.daily.kills += 1;
  return progress;
}

export function getNewlyCompletedQuests(value, dayKey = localQuestDay()) {
  const progress = createQuestProgress(value, dayKey);
  const completed = SIDE_QUESTS.filter((quest) =>
    progress.side[quest.id] >= quest.target && !progress.claimed.includes(quest.id)
  );
  if (progress.daily.kills >= DAILY_QUEST.target && !progress.claimed.includes(DAILY_QUEST.id)) {
    completed.push(DAILY_QUEST);
  }
  return completed;
}

export function claimQuestReward(value, questId, dayKey = localQuestDay()) {
  const progress = createQuestProgress(value, dayKey);
  const quest = [...SIDE_QUESTS, DAILY_QUEST].find((entry) => entry.id === questId);
  if (!quest || progress.claimed.includes(questId)) return { ok: false, progress, reward: null };
  const complete = quest.id === DAILY_QUEST.id
    ? progress.daily.kills >= quest.target
    : progress.side[quest.id] >= quest.target;
  if (!complete) return { ok: false, progress, reward: null };
  progress.claimed.push(questId);
  return {
    ok: true,
    progress,
    reward: { gold: quest.rewardGold, exp: quest.rewardExp, title: quest.title }
  };
}

export function cycleTrackedQuest(value, direction = 1, dayKey = localQuestDay()) {
  const progress = createQuestProgress(value, dayKey);
  const ids = [...SIDE_QUESTS.map((quest) => quest.id), DAILY_QUEST.id];
  const current = Math.max(0, ids.indexOf(progress.trackedQuestId));
  const step = direction < 0 ? -1 : 1;
  progress.trackedQuestId = ids[(current + step + ids.length) % ids.length];
  return progress;
}

export function getTrackedQuest(value, dayKey = localQuestDay()) {
  const progress = createQuestProgress(value, dayKey);
  const quest = [...SIDE_QUESTS, DAILY_QUEST].find((entry) => entry.id === progress.trackedQuestId) || SIDE_QUESTS[0];
  const current = quest.id === DAILY_QUEST.id ? progress.daily.kills : progress.side[quest.id];
  const claimed = progress.claimed.includes(quest.id);
  return {
    id: quest.id,
    title: quest.title,
    current: Math.min(current, quest.target),
    target: quest.target,
    complete: current >= quest.target,
    claimed,
    rewardGold: quest.rewardGold,
    rewardExp: quest.rewardExp
  };
}
