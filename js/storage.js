// Persistent storage in localStorage for settings, durations, history, and economy

import {
  BADGES,
  FREEZE_ITEM,
  STREAK_MILESTONES,
  getRankInfo,
  getSoundPackById,
  getThemeById,
  getWorkoutBaseSparks,
} from './rewards.js';
import {
  AVATAR_TOTAL,
  AVATAR_UPGRADES,
  getAvatarUpgradeById,
  getNextLockedUpgrade,
} from './avatar.js';

const STORAGE_KEY = 'backfit_v1_state';

const DEFAULT_ECONOMY = {
  sparks: 0,
  lifetimeSparks: 0,
  freezes: 0,
  frozenDates: [],
  ownedThemes: ['sprint'],
  activeTheme: 'sprint',
  ownedSounds: ['default'],
  activeSoundPack: 'default',
  unlockedBadges: [],
  claimedStreakMilestones: [],
  unlockedAvatarItems: [],
  hiddenAvatarItems: [],
  purchasesCount: 0,
};

const DEFAULT_STATE = {
  presetId: 'standard',
  sidePlankMode: 'knees', // 'knees' | 'full'
  restOverride: null, // null = use preset rest, or number in seconds
  durationOverrides: {}, // { [exerciseId]: seconds }
  audio: {
    sound: true,
    voice: true,
    voiceMode: 'neural', // 'neural' | 'system'
    voiceName: 'auto',
    metronome: false,
    warn10: true,
  },
  facts: {
    enabled: true,
    category: 'all', // 'all' | 'science' | 'history' | 'why'
    seenMap: {}, // { [factId]: { count, lastSeenTs } }
    repeatIds: [], // string[]
  },
  tabata: {
    workSec: 20,
    restSec: 10,
    rounds: 8,
    sets: 1,
    setRestSec: 45,
    withExercises: true,
  },
  economy: structuredClone(DEFAULT_ECONOMY),
  history: [], // [{ id, date: 'YYYY-MM-DD', ts, mode, presetId, presetName, durationSec, feeling, feelingRewarded }]
};

function mergeEconomy(rawEco = {}) {
  const eco = { ...structuredClone(DEFAULT_ECONOMY), ...rawEco };
  eco.sparks = Math.max(0, Number(eco.sparks) || 0);
  eco.lifetimeSparks = Math.max(0, Number(eco.lifetimeSparks) || 0);
  eco.freezes = Math.min(FREEZE_ITEM.maxStock, Math.max(0, Number(eco.freezes) || 0));
  eco.frozenDates = Array.isArray(eco.frozenDates) ? [...new Set(eco.frozenDates)] : [];
  eco.ownedThemes = Array.isArray(eco.ownedThemes)
    ? [...new Set(['sprint', ...eco.ownedThemes])]
    : ['sprint'];
  eco.activeTheme = eco.ownedThemes.includes(eco.activeTheme) ? eco.activeTheme : 'sprint';
  eco.ownedSounds = Array.isArray(eco.ownedSounds)
    ? [...new Set(['default', ...eco.ownedSounds])]
    : ['default'];
  eco.activeSoundPack = eco.ownedSounds.includes(eco.activeSoundPack)
    ? eco.activeSoundPack
    : 'default';
  eco.unlockedBadges = Array.isArray(eco.unlockedBadges) ? [...new Set(eco.unlockedBadges)] : [];
  eco.claimedStreakMilestones = Array.isArray(eco.claimedStreakMilestones)
    ? [...new Set(eco.claimedStreakMilestones)]
    : [];
  const validIds = new Set(AVATAR_UPGRADES.map((u) => u.id));
  eco.unlockedAvatarItems = Array.isArray(eco.unlockedAvatarItems)
    ? [...new Set(eco.unlockedAvatarItems)].filter((id) => validIds.has(id))
    : [];
  eco.hiddenAvatarItems = Array.isArray(eco.hiddenAvatarItems)
    ? [...new Set(eco.hiddenAvatarItems)].filter((id) => eco.unlockedAvatarItems.includes(id))
    : [];
  eco.purchasesCount = Math.max(0, Number(eco.purchasesCount) || 0);
  return eco;
}

function mergeFacts(rawFacts = {}) {
  const seenMap = {};
  if (rawFacts?.seenMap && typeof rawFacts.seenMap === 'object') {
    Object.entries(rawFacts.seenMap).forEach(([id, entry]) => {
      if (entry && typeof entry === 'object') {
        seenMap[id] = {
          count: Math.max(1, Number(entry.count) || 1),
          lastSeenTs: Number(entry.lastSeenTs) || 0,
        };
      }
    });
  }
  const allowedCats = new Set(['all', 'science', 'history', 'why']);
  return {
    enabled: rawFacts?.enabled !== false,
    category: allowedCats.has(rawFacts?.category) ? rawFacts.category : 'all',
    seenMap,
    repeatIds: Array.isArray(rawFacts?.repeatIds) ? [...new Set(rawFacts.repeatIds)] : [],
  };
}

function loadRaw() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      audio: { ...DEFAULT_STATE.audio, ...(parsed.audio || {}) },
      facts: mergeFacts(parsed.facts),
      tabata: { ...DEFAULT_STATE.tabata, ...(parsed.tabata || {}) },
      durationOverrides: { ...(parsed.durationOverrides || {}) },
      economy: mergeEconomy(parsed.economy),
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadRaw();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in private mode
  }
}

export function getState() {
  return state;
}

export function updateSettings(patch) {
  state = { ...state, ...patch };
  save();
  return state;
}

export function updateAudioSettings(patch) {
  state = { ...state, audio: { ...state.audio, ...patch } };
  save();
  return state.audio;
}

export function updateTabataSettings(patch) {
  state = { ...state, tabata: { ...state.tabata, ...patch } };
  save();
  return state.tabata;
}

export function updateFactsSettings(patch) {
  state = { ...state, facts: { ...state.facts, ...patch } };
  save();
  return state.facts;
}

export function markFactSeen(factId) {
  if (!factId) return;
  const prevMap = state.facts?.seenMap || {};
  const prev = prevMap[factId];
  const nextMap = {
    ...prevMap,
    [factId]: {
      count: (prev?.count || 0) + 1,
      lastSeenTs: Date.now(),
    },
  };
  const nextRepeats = (state.facts?.repeatIds || []).filter((id) => id !== factId);
  state = {
    ...state,
    facts: {
      ...state.facts,
      seenMap: nextMap,
      repeatIds: nextRepeats,
    },
  };
  save();
}

export function toggleFactRepeat(factId) {
  if (!factId) return false;
  const curr = state.facts?.repeatIds || [];
  const exists = curr.includes(factId);
  const next = exists ? curr.filter((id) => id !== factId) : [...curr, factId];
  state = {
    ...state,
    facts: {
      ...state.facts,
      repeatIds: next,
    },
  };
  save();
  return !exists;
}

export function resetSeenFacts() {
  state = {
    ...state,
    facts: {
      ...state.facts,
      seenMap: {},
      repeatIds: [],
    },
  };
  save();
  return state.facts;
}

export function setExerciseDuration(exerciseId, seconds) {
  state = {
    ...state,
    durationOverrides: {
      ...state.durationOverrides,
      [exerciseId]: seconds,
    },
  };
  save();
}

export function resetDurations() {
  state = { ...state, durationOverrides: {}, restOverride: null };
  save();
}

export function toLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addWorkoutEntry({ mode, presetId, presetName, durationSec }) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: toLocalDateKey(),
    ts: Date.now(),
    mode,
    presetId: presetId || null,
    presetName,
    durationSec: Math.max(10, Math.round(durationSec)),
    feeling: null,
    feelingRewarded: false,
  };
  state = {
    ...state,
    history: [entry, ...state.history].slice(0, 365),
  };
  save();
  return entry;
}

export function setWorkoutFeeling(entryId, feeling) {
  state = {
    ...state,
    history: state.history.map((item) =>
      item.id === entryId ? { ...item, feeling } : item
    ),
  };
  save();
}

export function clearAllData() {
  state = structuredClone(DEFAULT_STATE);
  save();
  return state;
}

export function applyStreakFreezesIfNeeded() {
  const freezes = state.economy?.freezes || 0;
  if (!state.history.length || freezes <= 0) {
    return { usedCount: 0, savedDates: [] };
  }

  const activeKeys = [
    ...state.history.map((h) => h.date),
    ...(state.economy.frozenDates || []),
  ].filter(Boolean);

  if (!activeKeys.length) {
    return { usedCount: 0, savedDates: [] };
  }

  activeKeys.sort();
  const lastKey = activeKeys[activeKeys.length - 1];
  const todayKey = toLocalDateKey(new Date());

  if (lastKey >= todayKey) {
    return { usedCount: 0, savedDates: [] };
  }

  const missedDates = [];
  const cursor = parseDateKey(lastKey);
  cursor.setDate(cursor.getDate() + 1);
  let guard = 0;

  while (guard < 365) {
    const k = toLocalDateKey(cursor);
    if (k >= todayKey) break;
    missedDates.push(k);
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }

  if (missedDates.length >= 1 && missedDates.length <= freezes) {
    const nextFrozen = [...new Set([...(state.economy.frozenDates || []), ...missedDates])].sort();
    state = {
      ...state,
      economy: {
        ...state.economy,
        freezes: freezes - missedDates.length,
        frozenDates: nextFrozen,
      },
    };
    save();
    return { usedCount: missedDates.length, savedDates: missedDates };
  }

  return { usedCount: 0, savedDates: [] };
}

export function computeStats() {
  const history = state.history;
  const totalWorkouts = history.length;
  const totalMinutes = Math.round(
    history.reduce((sum, item) => sum + (item.durationSec || 0), 0) / 60
  );
  const tabataCount = history.filter((h) => h.mode === 'tabata').length;
  const intenseCount = history.filter(
    (h) => h.mode === 'complex' && (h.presetId === 'intense' || /Интенсив/i.test(h.presetName || ''))
  ).length;
  const checkinCount = history.filter((h) => Boolean(h.feeling)).length;

  const workoutDates = new Set(history.map((h) => h.date));
  const frozenSet = new Set(state.economy?.frozenDates || []);

  // Current streak: workout days ending today or yesterday, bridged by frozen dates
  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterday);

  let currentStreak = 0;
  let cursor = null;
  if (workoutDates.has(todayKey) || frozenSet.has(todayKey)) {
    cursor = new Date(today);
  } else if (workoutDates.has(yesterdayKey) || frozenSet.has(yesterdayKey)) {
    cursor = new Date(yesterday);
  }

  let streakGuard = 0;
  while (cursor && streakGuard < 400) {
    const key = toLocalDateKey(cursor);
    if (workoutDates.has(key)) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else if (frozenSet.has(key)) {
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
    streakGuard += 1;
  }

  // Best streak (including frozen bridge days)
  const allBridgeKeys = [...new Set([...workoutDates, ...frozenSet])].sort();
  let bestStreak = 0;
  let run = 0;
  let prevDate = null;
  for (const key of allBridgeKeys) {
    const dt = parseDateKey(key);
    const isWorkout = workoutDates.has(key);
    if (prevDate) {
      const diffDays = Math.round((dt - prevDate) / 86400000);
      if (diffDays === 1) {
        run = isWorkout ? run + 1 : run;
      } else {
        run = isWorkout ? 1 : 0;
      }
    } else {
      run = isWorkout ? 1 : 0;
    }
    if (run > bestStreak) bestStreak = run;
    prevDate = dt;
  }

  // Last 28 days grid (oldest -> today)
  const calendar28 = [];
  for (let i = 27; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = toLocalDateKey(d);
    const dayLogs = history.filter((h) => h.date === key);
    const done = dayLogs.length > 0;
    const frozen = !done && frozenSet.has(key);
    calendar28.push({
      dateKey: key,
      dayNum: d.getDate(),
      isToday: key === todayKey,
      done,
      frozen,
      count: dayLogs.length,
      feeling: dayLogs[0]?.feeling || null,
    });
  }

  return {
    totalWorkouts,
    totalMinutes,
    tabataCount,
    intenseCount,
    checkinCount,
    currentStreak,
    bestStreak,
    calendar28,
    calendar14: calendar28.slice(-14),
    recentLogs: history.slice(0, 7),
  };
}

function awardSparks(amount) {
  if (!amount) return;
  state = {
    ...state,
    economy: {
      ...state.economy,
      sparks: state.economy.sparks + amount,
      lifetimeSparks: state.economy.lifetimeSparks + amount,
    },
  };
}

function checkAndAwardBadges(stats) {
  const newBadges = [];
  const unlocked = [...state.economy.unlockedBadges];
  let badgeSparks = 0;

  for (const badge of BADGES) {
    if (!unlocked.includes(badge.id) && badge.check(stats, state)) {
      unlocked.push(badge.id);
      badgeSparks += badge.bonusSparks;
      newBadges.push(badge);
    }
  }

  if (newBadges.length) {
    state = {
      ...state,
      economy: {
        ...state.economy,
        unlockedBadges: unlocked,
        sparks: state.economy.sparks + badgeSparks,
        lifetimeSparks: state.economy.lifetimeSparks + badgeSparks,
      },
    };
  }

  return { newBadges, badgeSparks };
}

export function grantWorkoutRewards({ entryId, mode, presetId }) {
  const stats = computeStats();
  const todayKey = toLocalDateKey();
  const todayCount = state.history.filter((h) => h.date === todayKey).length;
  const isFirstToday = todayCount === 1;

  const breakdown = [];
  const base = getWorkoutBaseSparks(mode, presetId);
  breakdown.push({
    label: mode === 'tabata' ? 'Табата' : 'Комплекс',
    amount: base,
  });

  if (isFirstToday && stats.currentStreak >= 1) {
    const streakBonus = Math.min(stats.currentStreak, 10) * 5;
    breakdown.push({
      label: `Серия · ${stats.currentStreak} дн.`,
      amount: streakBonus,
    });
  }

  const claimed = [...state.economy.claimedStreakMilestones];
  const milestoneKeys = Object.keys(STREAK_MILESTONES)
    .map(Number)
    .sort((a, b) => a - b);

  for (const m of milestoneKeys) {
    if (stats.currentStreak >= m && !claimed.includes(m)) {
      claimed.push(m);
      breakdown.push({
        label: `Веха ${m} дн.`,
        amount: STREAK_MILESTONES[m],
      });
    }
  }

  state = {
    ...state,
    economy: {
      ...state.economy,
      claimedStreakMilestones: claimed,
    },
  };

  const rankBefore = getRankInfo(state.economy.lifetimeSparks).current;
  const workoutSum = breakdown.reduce((sum, item) => sum + item.amount, 0);
  awardSparks(workoutSum);

  const { newBadges, badgeSparks } = checkAndAwardBadges(stats);
  const rankAfter = getRankInfo(state.economy.lifetimeSparks).current;
  const rankUp = rankAfter.level > rankBefore.level ? rankAfter : null;

  save();

  return {
    entryId,
    earnedTotal: workoutSum + badgeSparks,
    breakdown,
    newBadges,
    rankUp,
  };
}

export function grantCheckinReward(entryId) {
  const target = state.history.find((h) => h.id === entryId);
  if (!target || target.feelingRewarded) {
    return { awarded: 0, newBadges: [], rankUp: null };
  }

  const rankBefore = getRankInfo(state.economy.lifetimeSparks).current;
  state = {
    ...state,
    history: state.history.map((h) =>
      h.id === entryId ? { ...h, feelingRewarded: true } : h
    ),
  };

  const amount = 5;
  awardSparks(amount);
  const stats = computeStats();
  const { newBadges, badgeSparks } = checkAndAwardBadges(stats);
  const rankAfter = getRankInfo(state.economy.lifetimeSparks).current;
  const rankUp = rankAfter.level > rankBefore.level ? rankAfter : null;

  save();
  return {
    awarded: amount + badgeSparks,
    newBadges,
    rankUp,
  };
}

export function buyStreakFreeze() {
  const { freezes, sparks } = state.economy;
  if (freezes >= FREEZE_ITEM.maxStock) {
    return { ok: false, reason: 'Максимум заморозок в запасе (3 шт.)' };
  }
  if (sparks < FREEZE_ITEM.price) {
    return { ok: false, reason: `Нужно ${FREEZE_ITEM.price} ⚡` };
  }

  const rankBefore = getRankInfo(state.economy.lifetimeSparks).current;
  state = {
    ...state,
    economy: {
      ...state.economy,
      sparks: sparks - FREEZE_ITEM.price,
      freezes: freezes + 1,
      purchasesCount: (state.economy.purchasesCount || 0) + 1,
    },
  };

  const { newBadges } = checkAndAwardBadges(computeStats());
  const rankAfter = getRankInfo(state.economy.lifetimeSparks).current;
  const rankUp = rankAfter.level > rankBefore.level ? rankAfter : null;
  save();

  return { ok: true, freezes: state.economy.freezes, newBadges, rankUp };
}

export function buyOrEquipTheme(themeId) {
  const theme = getThemeById(themeId);
  const eco = state.economy;

  if (eco.ownedThemes.includes(theme.id)) {
    state = {
      ...state,
      economy: { ...eco, activeTheme: theme.id },
    };
    save();
    return { ok: true, action: 'equipped', theme, newBadges: [], rankUp: null };
  }

  if (eco.sparks < theme.price) {
    return { ok: false, reason: `Нужно ${theme.price} ⚡` };
  }

  const rankBefore = getRankInfo(eco.lifetimeSparks).current;
  state = {
    ...state,
    economy: {
      ...eco,
      sparks: eco.sparks - theme.price,
      ownedThemes: [...eco.ownedThemes, theme.id],
      activeTheme: theme.id,
      purchasesCount: (eco.purchasesCount || 0) + 1,
    },
  };

  const { newBadges } = checkAndAwardBadges(computeStats());
  const rankAfter = getRankInfo(state.economy.lifetimeSparks).current;
  const rankUp = rankAfter.level > rankBefore.level ? rankAfter : null;
  save();

  return { ok: true, action: 'bought', theme, newBadges, rankUp };
}

export function buyOrEquipSoundPack(packId) {
  const pack = getSoundPackById(packId);
  const eco = state.economy;

  if (eco.ownedSounds.includes(pack.id)) {
    state = {
      ...state,
      economy: { ...eco, activeSoundPack: pack.id },
    };
    save();
    return { ok: true, action: 'equipped', pack, newBadges: [], rankUp: null };
  }

  if (eco.sparks < pack.price) {
    return { ok: false, reason: `Нужно ${pack.price} ⚡` };
  }

  const rankBefore = getRankInfo(eco.lifetimeSparks).current;
  state = {
    ...state,
    economy: {
      ...eco,
      sparks: eco.sparks - pack.price,
      ownedSounds: [...eco.ownedSounds, pack.id],
      activeSoundPack: pack.id,
      purchasesCount: (eco.purchasesCount || 0) + 1,
    },
  };

  const { newBadges } = checkAndAwardBadges(computeStats());
  const rankAfter = getRankInfo(state.economy.lifetimeSparks).current;
  const rankUp = rankAfter.level > rankBefore.level ? rankAfter : null;
  save();

  return { ok: true, action: 'bought', pack, newBadges, rankUp };
}

export function buyNextSecretUpgrade() {
  const eco = state.economy;
  const nextItem = getNextLockedUpgrade(eco.unlockedAvatarItems);
  if (!nextItem) {
    return { ok: false, reason: 'Все 24 секрета уже открыты!' };
  }
  if (eco.sparks < nextItem.price) {
    return { ok: false, reason: `Нужно ${nextItem.price} ⚡` };
  }

  const rankBefore = getRankInfo(eco.lifetimeSparks).current;
  const nextUnlocked = [...eco.unlockedAvatarItems, nextItem.id];

  state = {
    ...state,
    economy: {
      ...eco,
      sparks: eco.sparks - nextItem.price,
      unlockedAvatarItems: nextUnlocked,
      purchasesCount: (eco.purchasesCount || 0) + 1,
    },
  };

  const { newBadges } = checkAndAwardBadges(computeStats());
  const rankAfter = getRankInfo(state.economy.lifetimeSparks).current;
  const rankUp = rankAfter.level > rankBefore.level ? rankAfter : null;
  save();

  return {
    ok: true,
    item: nextItem,
    unlockedCount: nextUnlocked.length,
    totalCount: AVATAR_TOTAL,
    newBadges,
    rankUp,
  };
}

export function toggleAvatarItemVisibility(itemId) {
  const eco = state.economy;
  if (!eco.unlockedAvatarItems.includes(itemId) || !getAvatarUpgradeById(itemId)) {
    return { ok: false, visible: false };
  }
  const hiddenSet = new Set(eco.hiddenAvatarItems || []);
  let visible;
  if (hiddenSet.has(itemId)) {
    hiddenSet.delete(itemId);
    visible = true;
  } else {
    hiddenSet.add(itemId);
    visible = false;
  }
  state = {
    ...state,
    economy: {
      ...eco,
      hiddenAvatarItems: [...hiddenSet],
    },
  };
  save();
  return { ok: true, visible };
}
