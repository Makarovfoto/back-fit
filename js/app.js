// Main UI controller for Спина и Кор PWA

import {
  BLOCK_META,
  EXERCISES,
  ROUTINE_PRESETS,
  WARMUP_ORDER,
  MAIN_ORDER,
  COOLDOWN_ORDER,
  TABATA_EXERCISES,
} from './exercises.js';
import {
  getState,
  updateSettings,
  updateAudioSettings,
  updateTabataSettings,
  updateFactsSettings,
  toggleFactRepeat,
  resetSeenFacts,
  setExerciseDuration,
  resetDurations,
  addWorkoutEntry,
  setWorkoutFeeling,
  clearAllData,
  computeStats,
  applyStreakFreezesIfNeeded,
  grantWorkoutRewards,
  grantCheckinReward,
  buyStreakFreeze,
  buyOrEquipTheme,
  buyOrEquipSoundPack,
  buyNextSecretUpgrade,
  toggleAvatarItemVisibility,
} from './storage.js';
import {
  BADGES,
  FREEZE_ITEM,
  SOUND_PACKS,
  THEMES,
  getRankInfo,
  getSoundPackById,
  getThemeById,
} from './rewards.js';
import {
  AVATAR_TIERS,
  AVATAR_TOTAL,
  AVATAR_UPGRADES,
  getAvatarStage,
  getNextLockedUpgrade,
  renderAvatarSceneSVG,
} from './avatar.js';
import {
  unlockAudio,
  testAudioAndVoice,
  previewSoundPack,
  getRussianVoices,
  onVoicesUpdated,
  playComplete,
  stopSpeech,
} from './audio.js';
import { VOICE_CUES } from './voice-cues.js';
import { FACTS, FACT_CATEGORIES, getSeenFactsCount } from './facts.js';
import {
  getExerciseDuration,
  buildComplexQueue,
  sumStepsDuration,
  formatClock,
  formatMinutesText,
  wakeLock,
  WorkoutPlayer,
} from './timer.js';
import {
  TABATA_PRESETS,
  calcTabataDurationSec,
  buildTabataQueue,
} from './tabata.js';

const RING_CIRCUMFERENCE = 2 * Math.PI * 78; // ~490.088

const PHASE_LABELS = {
  prepare: 'ПРИГОТОВЬСЯ',
  work: 'РАБОТА',
  rest: 'ОТДЫХ',
  switch: 'СМЕНА СТОРОНЫ',
};

const FEELING_LABELS = {
  better: '😌 Легче',
  ok: '👌 Норм',
  tight: '⚠️ Тянет',
};

let activeTab = 'home';
let activeShopPane = 'avatar';
let activeSheetExerciseId = null;
let activePlayer = null;
let lastCompletedEntryId = null;
let confettiRaf = null;
let toastTimer = null;

// DOM refs
const $ = (id) => document.getElementById(id);

async function warmCueCache() {
  if (!navigator.onLine || !('caches' in window)) return;
  if (getState().audio?.voiceMode === 'system') return;
  try {
    const cache = await caches.open('backfit-pwa-v5');
    const urls = Object.values(VOICE_CUES).map((c) => c.file);
    for (const url of urls) {
      const hit = await cache.match(url);
      if (hit) continue;
      const res = await fetch(url);
      if (res.ok) await cache.put(url, res);
    }
  } catch {
    // Non-critical background precache
  }
}

function registerSW() {
  if ('serviceWorker' in navigator) {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing || activePlayer) return;
      refreshing = true;
      window.location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
      setTimeout(warmCueCache, 2500);
    });
  }
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pluralDays(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} дня`;
  return `${n} дней`;
}

function showToast(message) {
  const el = $('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, 3200);
}

function applyTheme(themeId) {
  const theme = getThemeById(themeId);
  document.documentElement.dataset.theme = theme.id;
  const meta = $('meta-theme-color');
  if (meta) meta.setAttribute('content', theme.themeColor);
}

function syncHeaderEconomy() {
  const state = getState();
  const eco = state.economy;
  const rank = getRankInfo(eco.lifetimeSparks);
  $('header-sparks').textContent = String(eco.sparks);
  $('header-subtitle').textContent = `${rank.current.tag} · ${rank.current.name.toUpperCase()}`;
}

// ---------- Tabs ----------
function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.view').forEach((v) => {
    const isMatch = v.id === `tab-${tab}`;
    v.hidden = !isMatch;
    v.classList.toggle('active', isMatch);
  });
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  if (tab === 'progress') renderProgressTab();
  if (tab === 'shop') renderShopTab();
  if (tab === 'tabata') renderTabataTab();
  if (tab === 'home') renderHomeTab();
}

// ---------- Audio Toggles ----------
function syncAudioUI() {
  const state = getState();
  const { audio } = state;
  const facts = state.facts || { enabled: true, category: 'all' };
  const voiceMode = audio.voiceMode || 'neural';

  const quickBtn = $('btn-quick-sound');
  const quickLabel = $('quick-sound-label');
  quickBtn.classList.toggle('muted', !audio.sound && !audio.voice);
  quickLabel.textContent = audio.sound || audio.voice ? 'Звук' : 'Тихо';

  $('toggle-sound').classList.toggle('active', audio.sound);
  $('toggle-voice').classList.toggle('active', audio.voice);
  $('toggle-warn10').classList.toggle('active', audio.warn10 !== false);
  $('toggle-metronome').classList.toggle('active', audio.metronome);

  const toggleFactsBtn = $('toggle-facts');
  if (toggleFactsBtn) {
    toggleFactsBtn.classList.toggle('active', Boolean(facts.enabled));
    toggleFactsBtn.classList.toggle('dimmed', Boolean(facts.enabled && !audio.voice));
  }

  $('player-sound-btn').classList.toggle('active', audio.sound);
  $('player-voice-btn').classList.toggle('active', audio.voice);
  const playerFactsBtn = $('player-facts-btn');
  if (playerFactsBtn) {
    playerFactsBtn.classList.toggle('active', Boolean(facts.enabled && audio.voice));
  }
  $('player-metro-btn').classList.toggle('active', audio.metronome);

  const warnSettingBtn = $('toggle-warn10-setting');
  if (warnSettingBtn) {
    const enabled = audio.warn10 !== false;
    warnSettingBtn.textContent = enabled ? 'Вкл' : 'Выкл';
    warnSettingBtn.classList.toggle('active', enabled);
  }

  const factsSettingBtn = $('toggle-facts-setting');
  if (factsSettingBtn) {
    const enabled = facts.enabled !== false;
    factsSettingBtn.textContent = enabled ? 'Вкл' : 'Выкл';
    factsSettingBtn.classList.toggle('active', enabled);
  }

  const homeCat = $('home-facts-category');
  if (homeCat) homeCat.value = facts.category || 'all';
  const settingsCat = $('settings-facts-category');
  if (settingsCat) settingsCat.value = facts.category || 'all';

  const modeSwitch = $('voice-mode-switch');
  if (modeSwitch) {
    modeSwitch.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.vmode === voiceMode);
    });
  }
  const voiceSelectRow = $('voice-select-row');
  if (voiceSelectRow) {
    voiceSelectRow.hidden = voiceMode !== 'system';
  }
}

function syncFactsProgressUI() {
  const hint = $('facts-progress-hint');
  if (!hint) return;
  const facts = getState().facts || {};
  const seenCount = getSeenFactsCount(facts.seenMap);
  const repeatCount = (facts.repeatIds || []).length;
  hint.textContent = repeatCount
    ? `Изучено: ${seenCount} из ${FACTS.length} · На повтор: ${repeatCount}`
    : `Изучено: ${seenCount} из ${FACTS.length}`;
}

// ---------- Home Tab ----------
function renderHomeTab() {
  const state = getState();
  const stats = computeStats();
  const eco = state.economy;
  const rank = getRankInfo(eco.lifetimeSparks);
  const soundPack = getSoundPackById(eco.activeSoundPack);
  const preset = ROUTINE_PRESETS[state.presetId] || ROUTINE_PRESETS.standard;
  const queue = buildComplexQueue(state);
  const totalSec = sumStepsDuration(queue);

  syncHeaderEconomy();

  $('hero-streak').textContent = `${pluralDays(stats.currentStreak)} подряд`;
  const freezeChip = $('hero-freeze-chip');
  if (eco.freezes > 0) {
    freezeChip.hidden = false;
    freezeChip.textContent = `❄️ ${eco.freezes}`;
  } else {
    freezeChip.hidden = true;
  }

  const totalExercises = WARMUP_ORDER.length + MAIN_ORDER.length + COOLDOWN_ORDER.length;
  $('hero-total-time').textContent = `~${formatMinutesText(totalSec)}`;
  $('hero-meta-text').textContent = `${totalExercises} упражнений · ${preset.rounds} ${
    preset.rounds === 1 ? 'круг' : 'круга'
  } основного блока · отдых ${preset.restSec}с`;

  $('hero-rank-inline').textContent = `${rank.current.tag} · 14 ДНЕЙ`;
  $('hero-sound-inline').textContent = `ЗВУК: ${soundPack.tag}`;

  $('hero-seg-bar').innerHTML = stats.calendar14
    .map((day) => {
      const classes = ['seg'];
      if (day.done) classes.push('done');
      else if (day.frozen) classes.push('frozen');
      if (day.isToday) classes.push('today');
      return `<span class="${classes.join(' ')}" title="${day.dateKey}"></span>`;
    })
    .join('');

  // Preset chips
  const chipsEl = $('preset-chips');
  chipsEl.innerHTML = Object.values(ROUTINE_PRESETS)
    .map((p) => {
      const active = p.id === state.presetId ? 'active' : '';
      return `
        <button type="button" class="preset-chip ${active}" data-preset="${p.id}">
          <span class="preset-chip-title">${p.name.split(' · ')[0]}</span>
          <span class="preset-chip-badge">${p.rounds} ${p.rounds === 1 ? 'круг' : 'круга'} · ${p.badge}</span>
        </button>
      `;
    })
    .join('');

  chipsEl.querySelectorAll('.preset-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateSettings({ presetId: btn.dataset.preset });
      renderHomeTab();
    });
  });

  // Exercise blocks
  const blocks = [
    { meta: BLOCK_META.warmup, ids: WARMUP_ORDER, note: '1 круг · разогрев' },
    {
      meta: BLOCK_META.main,
      ids: MAIN_ORDER,
      note: `${preset.rounds} ${preset.rounds === 1 ? 'круг' : 'круга'} · отдых ${preset.restSec}с`,
    },
    { meta: BLOCK_META.cooldown, ids: COOLDOWN_ORDER, note: '1 круг · заминка' },
  ];

  const blocksEl = $('routine-blocks');
  blocksEl.innerHTML = blocks
    .map((blk) => {
      const cards = blk.ids
        .map((id) => {
          const ex = EXERCISES[id];
          const dur = getExerciseDuration(id, state);
          const cue =
            id === 'side-plank'
              ? state.sidePlankMode === 'full'
                ? ex.cueFull
                : ex.cueKnees
              : ex.cue;
          const durText = ex.bilateral ? `${dur}с × 2` : `${dur}с`;
          return `
            <button type="button" class="ex-card" data-ex="${ex.id}">
              <img class="ex-thumb" src="${ex.image}" alt="${ex.name}" loading="lazy" />
              <div class="ex-card-body">
                <div class="ex-card-name">${ex.name}</div>
                <div class="ex-card-cue">${cue}</div>
              </div>
              <div class="ex-card-right">
                <span class="ex-dur-badge">${durText}</span>
                ${ex.bilateral ? '<span class="ex-side-hint">обе стороны</span>' : ''}
              </div>
            </button>
          `;
        })
        .join('');

      return `
        <section class="block-group">
          <div class="block-header">
            <div class="block-title-wrap">
              <span class="block-dot ${blk.meta.color}"></span>
              <h2 class="block-title">${blk.meta.label}</h2>
            </div>
            <span class="block-sub">${blk.note}</span>
          </div>
          <div class="exercise-list">${cards}</div>
        </section>
      `;
    })
    .join('');

  blocksEl.querySelectorAll('.ex-card').forEach((btn) => {
    btn.addEventListener('click', () => openExerciseSheet(btn.dataset.ex));
  });

  syncAudioUI();
}

// ---------- Exercise Detail Sheet ----------
function openExerciseSheet(exId) {
  const ex = EXERCISES[exId];
  if (!ex) return;
  activeSheetExerciseId = exId;
  const state = getState();
  const blk = BLOCK_META[ex.block];
  const dur = getExerciseDuration(exId, state);

  const tagEl = $('sheet-block-tag');
  tagEl.textContent = blk.label;
  tagEl.dataset.block = ex.block;

  $('sheet-title').textContent = ex.name;
  const img = $('sheet-img');
  img.src = ex.image;
  img.alt = ex.name;

  $('sheet-muscles').innerHTML = ex.muscles
    .map((m) => `<span class="mini-pill">${m}</span>`)
    .join('');

  $('sheet-dur-label').textContent = ex.bilateral
    ? 'Время на каждую сторону'
    : 'Длительность';
  $('sheet-dur-hint').textContent = ex.repsHint;
  $('sheet-dur-val').textContent = `${dur}с`;

  $('sheet-technique').innerHTML = ex.technique
    .map((step) => `<li>${step}</li>`)
    .join('');
  $('sheet-avoid').textContent = `⚠️ ${ex.avoid}`;

  $('exercise-sheet').hidden = false;
}

function closeExerciseSheet() {
  $('exercise-sheet').hidden = true;
  activeSheetExerciseId = null;
}

// ---------- Tabata Tab ----------
function renderTabataTab() {
  const state = getState();
  const cfg = state.tabata;

  $('tabata-total-time').textContent = formatClock(calcTabataDurationSec(cfg));

  // Presets
  const presetsEl = $('tabata-presets');
  presetsEl.innerHTML = TABATA_PRESETS.map((p) => {
    const isMatch =
      cfg.workSec === p.workSec &&
      cfg.restSec === p.restSec &&
      cfg.rounds === p.rounds &&
      cfg.sets === p.sets;
    return `
      <button type="button" class="tabata-preset-btn ${isMatch ? 'active' : ''}" data-tpreset="${p.id}">
        <div>
          <div class="tabata-preset-name">${p.name}</div>
          <div class="tabata-preset-desc">${p.desc}</div>
        </div>
        <span>→</span>
      </button>
    `;
  }).join('');

  presetsEl.querySelectorAll('.tabata-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = TABATA_PRESETS.find((x) => x.id === btn.dataset.tpreset);
      if (!p) return;
      updateTabataSettings({
        workSec: p.workSec,
        restSec: p.restSec,
        rounds: p.rounds,
        sets: p.sets,
        setRestSec: p.setRestSec,
      });
      renderTabataTab();
    });
  });

  // Steppers
  const steppers = [
    { key: 'workSec', label: 'Работа', step: 5, min: 10, max: 90, suffix: 'с' },
    { key: 'restSec', label: 'Отдых', step: 5, min: 5, max: 60, suffix: 'с' },
    { key: 'rounds', label: 'Раундов в сете', step: 1, min: 2, max: 20, suffix: '' },
    { key: 'sets', label: 'Количество сетов', step: 1, min: 1, max: 4, suffix: '' },
    ...(cfg.sets > 1
      ? [{ key: 'setRestSec', label: 'Отдых между сетами', step: 5, min: 20, max: 120, suffix: 'с' }]
      : []),
  ];

  const steppersEl = $('tabata-steppers');
  steppersEl.innerHTML = steppers
    .map(
      (s) => `
      <div class="stepper-row">
        <span class="stepper-label">${s.label}</span>
        <div class="stepper">
          <button type="button" class="step-btn" data-key="${s.key}" data-delta="-${s.step}" data-min="${s.min}" data-max="${s.max}">−</button>
          <span class="step-val">${cfg[s.key]}${s.suffix}</span>
          <button type="button" class="step-btn" data-key="${s.key}" data-delta="${s.step}" data-min="${s.min}" data-max="${s.max}">+</button>
        </div>
      </div>
    `
    )
    .join('');

  steppersEl.querySelectorAll('.step-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const { key, delta, min, max } = btn.dataset;
      const curr = getState().tabata[key];
      const next = Math.min(Number(max), Math.max(Number(min), curr + Number(delta)));
      updateTabataSettings({ [key]: next });
      renderTabataTab();
    });
  });

  // Mode toggle
  $('tabata-mode-switch').querySelectorAll('.seg-btn').forEach((btn) => {
    const isEx = btn.dataset.mode === 'exercises';
    btn.classList.toggle('active', cfg.withExercises === isEx);
  });

  const previewEl = $('tabata-exercise-preview');
  if (cfg.withExercises) {
    previewEl.innerHTML = TABATA_EXERCISES.map(
      (id) => `<span class="mini-pill">${EXERCISES[id].name}</span>`
    ).join('');
  } else {
    previewEl.innerHTML = '<span class="mini-pill">Универсальный интервальный таймер без привязки к позам</span>';
  }
}

// ---------- Shop Tab (Лавка) ----------
function notifyNewUnlocks(result) {
  if (result.newBadges?.length) {
    const names = result.newBadges.map((b) => `${b.icon} ${b.name} (+${b.bonusSparks} ⚡)`).join(', ');
    showToast(`Медаль открыта: ${names}`);
  } else if (result.rankUp) {
    showToast(`Новое звание: ${result.rankUp.tag} · ${result.rankUp.name}!`);
  }
}

function openSecretRevealModal(item) {
  const tierMeta = AVATAR_TIERS[item.tier] || AVATAR_TIERS.common;
  $('secret-reveal-tier').textContent = `${tierMeta.short} · СЕКРЕТ #${String(item.num).padStart(2, '0')}`;
  $('secret-reveal-icon').textContent = item.icon;
  $('secret-reveal-title').textContent = item.name;
  $('secret-reveal-desc').textContent = item.desc;
  $('secret-reveal-modal').hidden = false;
}

function handleBuyNextSecret() {
  unlockAudio();
  const res = buyNextSecretUpgrade();
  if (!res.ok) {
    showToast(res.reason);
    return;
  }
  playComplete(null, true);
  openSecretRevealModal(res.item);
  notifyNewUnlocks(res);
  renderShopTab();
  renderHomeTab();
}

function renderAvatarSection(eco) {
  const unlockedIds = eco.unlockedAvatarItems || [];
  const unlockedSet = new Set(unlockedIds);
  const hiddenSet = new Set(eco.hiddenAvatarItems || []);
  const visibleIds = unlockedIds.filter((id) => !hiddenSet.has(id));
  const stage = getAvatarStage(unlockedIds.length);
  const nextItem = getNextLockedUpgrade(unlockedIds);

  $('avatar-stage-title').textContent = stage.title;
  $('avatar-count-pill').textContent = `${unlockedIds.length} / ${AVATAR_TOTAL}`;
  $('avatar-svg-box').innerHTML = renderAvatarSceneSVG(visibleIds);

  const ctaWrap = $('avatar-next-cta-wrap');
  if (!nextItem) {
    ctaWrap.innerHTML = `
      <div class="avatar-next-box">
        <div class="avatar-next-info">
          <div class="avatar-next-title">Коллекция собрана!</div>
          <div class="avatar-next-sub">Нажимай на любой предмет ниже, чтобы снимать или надевать его на атлета.</div>
        </div>
      </div>
    `;
  } else {
    const tierMeta = AVATAR_TIERS[nextItem.tier];
    const canAfford = eco.sparks >= nextItem.price;
    ctaWrap.innerHTML = `
      <div class="avatar-next-box">
        <div class="avatar-next-info">
          <div class="avatar-next-title">Секрет #${String(nextItem.num).padStart(2, '0')} · ${tierMeta.short}</div>
          <div class="avatar-next-sub">Что внутри — тайна до покупки</div>
        </div>
        <button type="button" class="btn-buy" id="btn-buy-next-secret" ${canAfford ? '' : 'disabled'}>
          Открыть · ${nextItem.price} ⚡
        </button>
      </div>
    `;
    $('btn-buy-next-secret')?.addEventListener('click', handleBuyNextSecret);
  }

  // Strictly NO secret names, icons, or descriptions rendered for locked slots
  const tiersEl = $('avatar-tiers-list');
  const tierOrder = ['common', 'rare', 'epic', 'legendary'];
  tiersEl.innerHTML = tierOrder
    .map((tierKey) => {
      const tier = AVATAR_TIERS[tierKey];
      const items = AVATAR_UPGRADES.filter((u) => u.tier === tierKey);
      const unlockedInTier = items.filter((u) => unlockedSet.has(u.id)).length;
      const slotsHtml = items
        .map((item) => {
          const isUnlocked = unlockedSet.has(item.id);
          if (!isUnlocked) {
            const isNext = nextItem && nextItem.id === item.id;
            const canBuy = isNext && eco.sparks >= item.price;
            return `
              <button
                type="button"
                class="secret-slot locked ${isNext ? 'next-up' : ''}"
                ${isNext && canBuy ? 'data-buy-secret="1"' : 'disabled'}
                aria-label="Секретный апгрейд номер ${item.num}"
              >
                <span class="secret-num">СЕКРЕТ #${String(item.num).padStart(2, '0')}</span>
                <span class="secret-qmark">?</span>
                <span class="secret-price">${item.price} ⚡</span>
              </button>
            `;
          }
          const isHidden = hiddenSet.has(item.id);
          return `
            <button
              type="button"
              class="secret-slot unlocked ${isHidden ? 'is-hidden' : ''}"
              data-toggle-avatar="${item.id}"
              title="Нажми, чтобы ${isHidden ? 'надеть' : 'снять'}"
            >
              <span class="secret-icon">${item.icon}</span>
              <span class="secret-name">${item.name}</span>
              <span class="secret-vis-tag">${isHidden ? 'СКРЫТО' : 'НАДЕТО'}</span>
            </button>
          `;
        })
        .join('');

      return `
        <div class="card secret-tier-card">
          <div class="secret-tier-head">
            <span class="card-title">${tier.label}</span>
            <span class="secret-tier-badge" style="color:${tier.color}">${unlockedInTier} / ${items.length}</span>
          </div>
          <div class="secret-grid">${slotsHtml}</div>
        </div>
      `;
    })
    .join('');

  tiersEl.querySelectorAll('[data-buy-secret]').forEach((btn) => {
    btn.addEventListener('click', handleBuyNextSecret);
  });

  tiersEl.querySelectorAll('[data-toggle-avatar]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = toggleAvatarItemVisibility(btn.dataset.toggleAvatar);
      if (res.ok) {
        renderShopTab();
      }
    });
  });
}

function renderShopTab() {
  const state = getState();
  const eco = state.economy;
  const rank = getRankInfo(eco.lifetimeSparks);

  syncHeaderEconomy();

  $('shop-balance').textContent = `⚡ ${eco.sparks}`;
  $('shop-freeze-pill').textContent = `❄️ ${eco.freezes} / ${FREEZE_ITEM.maxStock}`;
  $('shop-rank-label').textContent = `${rank.current.tag} · ${rank.current.name.toUpperCase()}`;
  $('shop-rank-next').textContent = rank.next
    ? `ДО ${rank.next.tag}: ${rank.sparksToNext} ⚡`
    : 'МАКСИМАЛЬНЫЙ УРОВЕНЬ';
  $('shop-rank-fill').style.width = `${rank.progressPct}%`;

  const unlockedCount = (eco.unlockedAvatarItems || []).length;
  $('shop-subtabs').querySelectorAll('.seg-btn').forEach((btn) => {
    const pane = btn.dataset.shopPane;
    btn.classList.toggle('active', pane === activeShopPane);
    if (pane === 'avatar') {
      btn.textContent = `Атлет (${unlockedCount}/${AVATAR_TOTAL})`;
    }
  });
  $('shop-pane-avatar').hidden = activeShopPane !== 'avatar';
  $('shop-pane-tuning').hidden = activeShopPane !== 'tuning';

  renderAvatarSection(eco);

  // Streak Freeze
  const canBuyFreeze = eco.freezes < FREEZE_ITEM.maxStock && eco.sparks >= FREEZE_ITEM.price;
  const isFreezeMax = eco.freezes >= FREEZE_ITEM.maxStock;
  $('shop-freeze-box').innerHTML = `
    <div class="shop-item">
      <div class="shop-item-main">
        <div class="shop-item-head">
          <span class="shop-item-title">❄️ ${FREEZE_ITEM.name}</span>
          <span class="shop-tag">В ЗАПАСЕ ${eco.freezes}/${FREEZE_ITEM.maxStock}</span>
        </div>
        <div class="shop-item-desc">${FREEZE_ITEM.desc}</div>
      </div>
      <div class="shop-actions">
        <button type="button" class="btn-buy" id="btn-buy-freeze" ${canBuyFreeze ? '' : 'disabled'}>
          ${isFreezeMax ? 'МАКС' : `${FREEZE_ITEM.price} ⚡`}
        </button>
      </div>
    </div>
  `;

  $('btn-buy-freeze')?.addEventListener('click', () => {
    const res = buyStreakFreeze();
    if (!res.ok) {
      showToast(res.reason);
      return;
    }
    showToast(`Заморозка добавлена (в запасе ${res.freezes}/${FREEZE_ITEM.maxStock})`);
    notifyNewUnlocks(res);
    renderShopTab();
    renderHomeTab();
  });

  // Sound Packs
  const soundsEl = $('shop-sounds-list');
  soundsEl.innerHTML = SOUND_PACKS.map((pack) => {
    const owned = eco.ownedSounds.includes(pack.id);
    const active = eco.activeSoundPack === pack.id;
    const canAfford = eco.sparks >= pack.price;
    const btnHtml = active
      ? `<button type="button" class="btn-equip active" data-sound="${pack.id}" disabled>Активен</button>`
      : owned
        ? `<button type="button" class="btn-equip" data-sound="${pack.id}">Включить</button>`
        : `<button type="button" class="btn-buy" data-sound="${pack.id}" ${canAfford ? '' : 'disabled'}>${pack.price} ⚡</button>`;

    return `
      <div class="shop-item ${active ? 'equipped' : ''}">
        <div class="shop-item-main">
          <div class="shop-item-head">
            <span class="shop-item-title">${pack.name}</span>
            <span class="shop-tag">${pack.tag}</span>
          </div>
          <div class="shop-item-desc">${pack.desc}</div>
        </div>
        <div class="shop-actions">
          <button type="button" class="btn-preview" data-preview-sound="${pack.id}" title="Прослушать">▶</button>
          ${btnHtml}
        </div>
      </div>
    `;
  }).join('');

  soundsEl.querySelectorAll('[data-preview-sound]').forEach((btn) => {
    btn.addEventListener('click', () => previewSoundPack(btn.dataset.previewSound));
  });

  soundsEl.querySelectorAll('[data-sound]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = buyOrEquipSoundPack(btn.dataset.sound);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      previewSoundPack(res.pack.id);
      showToast(
        res.action === 'bought'
          ? `Куплен звуковой пак «${res.pack.name}»`
          : `Включён звуковой пак «${res.pack.name}»`
      );
      notifyNewUnlocks(res);
      renderShopTab();
      renderHomeTab();
    });
  });

  // Themes
  const themesEl = $('shop-themes-list');
  themesEl.innerHTML = THEMES.map((theme) => {
    const owned = eco.ownedThemes.includes(theme.id);
    const active = eco.activeTheme === theme.id;
    const canAfford = eco.sparks >= theme.price;
    const swatches = theme.swatches
      .map((hex) => `<span class="swatch" style="background:${hex}"></span>`)
      .join('');
    const btnHtml = active
      ? `<button type="button" class="btn-equip active" data-theme-id="${theme.id}" disabled>Активна</button>`
      : owned
        ? `<button type="button" class="btn-equip" data-theme-id="${theme.id}">Применить</button>`
        : `<button type="button" class="btn-buy" data-theme-id="${theme.id}" ${canAfford ? '' : 'disabled'}>${theme.price} ⚡</button>`;

    return `
      <div class="shop-item ${active ? 'equipped' : ''}">
        <div class="shop-item-main">
          <div class="shop-item-head">
            <span class="swatches" aria-hidden="true">${swatches}</span>
            <span class="shop-item-title">${theme.name}</span>
          </div>
          <div class="shop-item-desc">${theme.desc}</div>
        </div>
        <div class="shop-actions">
          ${btnHtml}
        </div>
      </div>
    `;
  }).join('');

  themesEl.querySelectorAll('[data-theme-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = buyOrEquipTheme(btn.dataset.themeId);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      applyTheme(res.theme.id);
      showToast(
        res.action === 'bought'
          ? `Открыта и применена тема «${res.theme.name}»`
          : `Применена тема «${res.theme.name}»`
      );
      notifyNewUnlocks(res);
      renderShopTab();
    });
  });
}

function populateVoiceSelect() {
  const selectEl = $('voice-select');
  if (!selectEl) return;
  const current = getState().audio?.voiceName || 'auto';
  const voices = getRussianVoices();

  const options = ['<option value="auto">Авто (мужской приоритет)</option>'];
  voices.forEach((v) => {
    const tag = v.isMale ? '♂ мужской' : v.isFemale ? '♀ женский' : 'голос';
    const selected = v.name === current ? 'selected' : '';
    const safeName = v.name.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    options.push(`<option value="${safeName}" ${selected}>${safeName} (${tag})</option>`);
  });

  selectEl.innerHTML = options.join('');
  if (current !== 'auto' && !voices.some((v) => v.name === current)) {
    selectEl.value = 'auto';
  } else {
    selectEl.value = current;
  }
}

// ---------- Progress Tab ----------
function renderProgressTab() {
  const state = getState();
  const stats = computeStats();
  const eco = state.economy;
  const rank = getRankInfo(eco.lifetimeSparks);

  syncHeaderEconomy();
  syncAudioUI();
  syncFactsProgressUI();
  populateVoiceSelect();

  $('rank-card').innerHTML = `
    <div class="rank-head">
      <div>
        <span class="label-mono">ТЕКУЩЕЕ ЗВАНИЕ</span>
        <div class="rank-name">${rank.current.name}</div>
      </div>
      <span class="rank-lvl-pill">${rank.current.tag}</span>
    </div>
    <div class="shop-rank-row">
      <span class="label-mono">ВСЕГО ЗАРАБОТАНО: ${eco.lifetimeSparks} ⚡</span>
      <span class="label-mono">${rank.next ? `ДО ${rank.next.tag}: ${rank.sparksToNext} ⚡` : 'ТОП-УРОВЕНЬ'}</span>
    </div>
    <div class="rank-track">
      <div class="rank-fill" style="width: ${rank.progressPct}%;"></div>
    </div>
  `;

  $('stats-grid').innerHTML = `
    <div class="stat-card">
      <div class="stat-lbl">ДНЕЙ ПОДРЯД</div>
      <div class="stat-val" style="color: var(--accent)">${stats.currentStreak}</div>
    </div>
    <div class="stat-card">
      <div class="stat-lbl">ЛУЧШАЯ СЕРИЯ</div>
      <div class="stat-val" style="color: var(--sky)">${stats.bestStreak}</div>
    </div>
    <div class="stat-card">
      <div class="stat-lbl">ТРЕНИРОВОК</div>
      <div class="stat-val">${stats.totalWorkouts}</div>
    </div>
    <div class="stat-card">
      <div class="stat-lbl">МИНУТ НА КОВРИКЕ</div>
      <div class="stat-val">${stats.totalMinutes}</div>
    </div>
  `;

  const unlockedSet = new Set(eco.unlockedBadges);
  $('badges-counter').textContent = `${unlockedSet.size} / ${BADGES.length}`;
  $('badges-grid').innerHTML = BADGES.map((badge) => {
    const unlocked = unlockedSet.has(badge.id);
    return `
      <div class="badge-card ${unlocked ? 'unlocked' : ''}">
        <div class="badge-top">
          <span class="badge-icon">${badge.icon}</span>
          <span class="badge-bonus">${unlocked ? '✓ ПОЛУЧЕНО' : `+${badge.bonusSparks} ⚡`}</span>
        </div>
        <div class="badge-name">${badge.name}</div>
        <div class="badge-desc">${badge.desc}</div>
      </div>
    `;
  }).join('');

  $('calendar-grid').innerHTML = stats.calendar28
    .map((day) => {
      const classes = ['cal-day'];
      if (day.isToday) classes.push('today');
      if (day.done) classes.push('done');
      else if (day.frozen) classes.push('frozen');
      const label = day.frozen ? '❄️' : String(day.dayNum);
      return `<div class="${classes.join(' ')}" title="${day.dateKey}">${label}</div>`;
    })
    .join('');

  const logsEl = $('recent-logs');
  if (!stats.recentLogs.length) {
    logsEl.innerHTML =
      '<div class="card-sub">Пока нет завершённых тренировок. Запустите первый круг на вкладке «Комплекс»!</div>';
  } else {
    logsEl.innerHTML = stats.recentLogs
      .map((item) => {
        const min = Math.max(1, Math.round((item.durationSec || 60) / 60));
        const feeling = item.feeling ? FEELING_LABELS[item.feeling] : 'Без отметки';
        return `
          <div class="log-item">
            <div>
              <div class="log-title">${item.presetName}</div>
              <div class="log-sub">${item.date} · ${min} мин</div>
            </div>
            <span class="log-feeling">${feeling}</span>
          </div>
        `;
      })
      .join('');
  }

  $('sideplank-mode-switch').querySelectorAll('.seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.sp === state.sidePlankMode);
  });
}

// ---------- Workout Player ----------
function startWorkout({ steps, mode, presetId = null, presetName }) {
  unlockAudio();
  if (activePlayer) {
    activePlayer.destroy();
    activePlayer = null;
  }

  $('player-overlay').hidden = false;
  syncAudioUI();

  activePlayer = new WorkoutPlayer({
    steps,
    mode,
    presetId,
    presetName,
    onRender: renderPlayerFrame,
    onFinish: handleWorkoutFinish,
  });

  wakeLock.onChange = (active) => {
    const pill = $('player-wakelock-pill');
    pill.classList.toggle('active', active);
    pill.textContent = active ? '☀️ Экран активен' : '🌙 Таймер';
  };

  activePlayer.start();
}

function renderPlayerFrame(frame) {
  const { step, nextStep, index, totalSteps, secLeft, stepProgress, overallProgress, totalRemainingSec, paused } = frame;

  const overlay = $('player-overlay');
  overlay.dataset.phase = step.type;

  $('player-overall-fill').style.width = `${(overallProgress * 100).toFixed(1)}%`;
  $('player-step-counter').textContent = `Шаг ${index + 1} / ${totalSteps}`;
  $('player-total-left').textContent = formatClock(totalRemainingSec);

  $('player-phase-pill').textContent = PHASE_LABELS[step.type] || 'РАБОТА';

  const roundPill = $('player-round-pill');
  if (step.roundInfo) {
    roundPill.hidden = false;
    roundPill.textContent = step.roundInfo;
  } else {
    roundPill.hidden = true;
  }

  const img = $('player-img');
  if (img.getAttribute('src') !== step.image) {
    img.src = step.image;
    img.alt = step.title;
  }

  const sideBadge = $('player-side-badge');
  if (step.sideLabel) {
    sideBadge.hidden = false;
    sideBadge.textContent = step.sideLabel;
  } else {
    sideBadge.hidden = true;
  }

  $('player-title').textContent = step.title;

  const cueEl = $('player-cue');
  const factCard = $('player-fact-card');
  const liveState = getState();
  const showFact = Boolean(
    frame.activeFact && liveState.facts?.enabled !== false && liveState.audio?.voice
  );

  if (showFact && factCard) {
    const { fact, stage } = frame.activeFact;
    const catMeta = FACT_CATEGORIES[fact.category] || FACT_CATEGORIES.science;
    const stageText =
      stage === 'question' ? 'ВОПРОС' : stage === 'answer' ? 'ОТВЕТ' : 'ФАКТ';
    const bodyText =
      stage === 'question' ? fact.q : stage === 'answer' ? fact.a : fact.text;

    cueEl.hidden = true;
    factCard.hidden = false;
    factCard.dataset.stage = stage;
    $('player-fact-badge').textContent = `${catMeta.icon} ${catMeta.shortLabel.toUpperCase()} · ${stageText}`;
    $('player-fact-text').textContent = bodyText || '';
  } else {
    cueEl.hidden = false;
    cueEl.textContent = step.cue || '';
    if (factCard) factCard.hidden = true;
  }

  $('player-digits').textContent = formatClock(secLeft);
  $('player-paused-label').hidden = !paused;

  $('icon-pause').hidden = paused;
  $('icon-play').hidden = !paused;

  const ring = $('player-ring-circle');
  const offset = RING_CIRCUMFERENCE * stepProgress;
  ring.style.strokeDashoffset = offset.toFixed(2);

  const nextBox = $('player-next-box');
  if (nextStep) {
    nextBox.hidden = false;
    $('player-next-name').textContent = `${nextStep.title} · ${nextStep.duration}с`;
  } else {
    nextBox.hidden = false;
    $('player-next-name').textContent = 'Финиш тренировки';
  }
}

function handleWorkoutFinish(summary) {
  $('player-overlay').hidden = true;
  if (activePlayer) {
    activePlayer = null;
  }

  const entry = addWorkoutEntry(summary);
  lastCompletedEntryId = entry.id;
  const rewardResult = grantWorkoutRewards({
    entryId: entry.id,
    mode: summary.mode,
    presetId: summary.presetId,
  });

  const stats = computeStats();
  syncHeaderEconomy();

  const min = Math.max(1, Math.round(summary.durationSec / 60));
  $('complete-summary').textContent = `${summary.presetName} · ${min} мин`;

  const breakdownHtml = rewardResult.breakdown
    .map((b) => `<span class="reward-chip">${b.label}: +${b.amount} ⚡</span>`)
    .join('');

  $('complete-rewards').innerHTML = `
    <div class="reward-main">+${rewardResult.earnedTotal} ⚡ Искр</div>
    <div class="reward-breakdown">${breakdownHtml}</div>
  `;

  const unlockLines = [];
  if (rewardResult.rankUp) {
    unlockLines.push(`🏅 Новое звание: ${rewardResult.rankUp.tag} · ${rewardResult.rankUp.name}`);
  }
  rewardResult.newBadges.forEach((b) => {
    unlockLines.push(`${b.icon} Медаль «${b.name}» (+${b.bonusSparks} ⚡)`);
  });

  const unlocksEl = $('complete-unlocks');
  if (unlockLines.length) {
    unlocksEl.hidden = false;
    unlocksEl.innerHTML = unlockLines
      .map((line) => `<div class="unlock-pill">${line}</div>`)
      .join('');
  } else {
    unlocksEl.hidden = true;
    unlocksEl.innerHTML = '';
  }

  $('complete-stats').innerHTML = `
    <div class="stat-card">
      <div class="stat-lbl">ДНЕЙ ПОДРЯД</div>
      <div class="stat-val" style="color: var(--accent)">${stats.currentStreak}</div>
    </div>
    <div class="stat-card">
      <div class="stat-lbl">ВСЕГО ЗАНЯТИЙ</div>
      <div class="stat-val" style="color: var(--sky)">${stats.totalWorkouts}</div>
    </div>
  `;

  $('checkin-reward-hint').textContent = '+5 ⚡';
  document.querySelectorAll('.checkin-btn').forEach((b) => b.classList.remove('active'));

  const factsBox = $('complete-facts-box');
  const factsList = $('complete-facts-list');
  const heard = Array.isArray(summary.factsHeard) ? summary.factsHeard : [];
  if (factsBox && factsList) {
    if (heard.length) {
      factsBox.hidden = false;
      $('complete-facts-count').textContent = `${heard.length} шт`;
      const repeatSet = new Set(getState().facts?.repeatIds || []);
      factsList.innerHTML = heard
        .map((item) => {
          const catMeta = FACT_CATEGORIES[item.category] || FACT_CATEGORIES.science;
          const isRepeat = repeatSet.has(item.id);
          const body =
            item.kind === 'quiz'
              ? `<strong>${escapeHtml(item.q)}</strong><br>${escapeHtml(item.a)}`
              : `<strong>${escapeHtml(item.title || catMeta.label)}:</strong> ${escapeHtml(item.text)}`;
          return `
            <div class="complete-fact-item">
              <div class="complete-fact-body">
                <div class="complete-fact-cat">${catMeta.icon} ${catMeta.shortLabel.toUpperCase()}</div>
                <div class="complete-fact-text">${body}</div>
              </div>
              <button type="button" class="fact-repeat-btn ${isRepeat ? 'active' : ''}" data-fact-id="${escapeHtml(item.id)}">
                ${isRepeat ? '✓ Повторю' : '↻ Повтор'}
              </button>
            </div>
          `;
        })
        .join('');

      factsList.querySelectorAll('.fact-repeat-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const on = toggleFactRepeat(btn.dataset.factId);
          btn.classList.toggle('active', on);
          btn.textContent = on ? '✓ Повторю' : '↻ Повтор';
        });
      });
    } else {
      factsBox.hidden = true;
      factsList.innerHTML = '';
    }
  }

  $('complete-overlay').hidden = false;
  launchConfetti();
}

function launchConfetti() {
  const canvas = $('confetti-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const cs = getComputedStyle(document.documentElement);
  const accent = cs.getPropertyValue('--accent').trim() || '#C8FF2E';
  const sky = cs.getPropertyValue('--sky').trim() || '#38BDF8';
  const coral = cs.getPropertyValue('--coral').trim() || '#FF6B4A';
  const mint = cs.getPropertyValue('--mint').trim() || '#2DD4BF';
  const amber = cs.getPropertyValue('--amber').trim() || '#FBBF24';

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = [accent, sky, coral, mint, amber];
  const pieces = Array.from({ length: 65 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 180,
    w: 6 + Math.random() * 6,
    h: 8 + Math.random() * 8,
    vx: (Math.random() - 0.5) * 3,
    vy: 2.5 + Math.random() * 4,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.2,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  let frames = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frames += 1;
    if (frames < 150) {
      confettiRaf = requestAnimationFrame(draw);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  if (confettiRaf) cancelAnimationFrame(confettiRaf);
  draw();
}

// ---------- Event Wiring ----------
function bindEvents() {
  // Bottom nav
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Header sparks pill -> Shop tab
  $('btn-sparks-pill').addEventListener('click', () => switchTab('shop'));

  // Shop subtabs (Атлет / Тюнинг)
  $('shop-subtabs').querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeShopPane = btn.dataset.shopPane;
      renderShopTab();
    });
  });

  // Secret reveal modal close
  $('btn-secret-reveal-ok').addEventListener('click', () => {
    $('secret-reveal-modal').hidden = true;
  });
  $('secret-reveal-modal').addEventListener('click', (e) => {
    if (e.target === $('secret-reveal-modal')) {
      $('secret-reveal-modal').hidden = true;
    }
  });

  // Audio quick toggles
  $('btn-quick-sound').addEventListener('click', () => {
    unlockAudio();
    const { audio } = getState();
    const next = !(audio.sound || audio.voice);
    updateAudioSettings({ sound: next, voice: next });
    syncAudioUI();
  });

  $('toggle-sound').addEventListener('click', () => {
    unlockAudio();
    updateAudioSettings({ sound: !getState().audio.sound });
    syncAudioUI();
  });

  $('toggle-voice').addEventListener('click', () => {
    unlockAudio();
    updateAudioSettings({ voice: !getState().audio.voice });
    syncAudioUI();
  });

  $('toggle-facts').addEventListener('click', () => {
    unlockAudio();
    const next = !(getState().facts?.enabled !== false);
    updateFactsSettings({ enabled: next });
    if (next && !getState().audio.voice) {
      updateAudioSettings({ voice: true });
    }
    syncAudioUI();
  });

  $('home-facts-category').addEventListener('change', (e) => {
    updateFactsSettings({ category: e.target.value });
    syncAudioUI();
  });

  $('toggle-warn10').addEventListener('click', () => {
    unlockAudio();
    updateAudioSettings({ warn10: getState().audio.warn10 === false });
    syncAudioUI();
  });

  $('toggle-metronome').addEventListener('click', () => {
    unlockAudio();
    updateAudioSettings({ metronome: !getState().audio.metronome });
    syncAudioUI();
  });

  // Start Complex
  $('btn-start-complex').addEventListener('click', () => {
    const state = getState();
    const preset = ROUTINE_PRESETS[state.presetId] || ROUTINE_PRESETS.standard;
    const steps = buildComplexQueue(state);
    startWorkout({
      steps,
      mode: 'complex',
      presetId: preset.id,
      presetName: `Комплекс · ${preset.name}`,
    });
  });

  // Start Tabata
  $('btn-start-tabata').addEventListener('click', () => {
    const state = getState();
    const cfg = state.tabata;
    const steps = buildTabataQueue(cfg, state.sidePlankMode);
    startWorkout({
      steps,
      mode: 'tabata',
      presetId: null,
      presetName: `Табата ${cfg.workSec}/${cfg.restSec} × ${cfg.rounds}`,
    });
  });

  // Tabata mode switch
  $('tabata-mode-switch').querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateTabataSettings({ withExercises: btn.dataset.mode === 'exercises' });
      renderTabataTab();
    });
  });

  // Sheet controls
  $('btn-close-sheet').addEventListener('click', closeExerciseSheet);
  $('exercise-sheet').addEventListener('click', (e) => {
    if (e.target === $('exercise-sheet')) closeExerciseSheet();
  });

  $('sheet-dur-minus').addEventListener('click', () => {
    if (!activeSheetExerciseId) return;
    const curr = getExerciseDuration(activeSheetExerciseId, getState());
    const next = Math.max(15, curr - 5);
    setExerciseDuration(activeSheetExerciseId, next);
    $('sheet-dur-val').textContent = `${next}с`;
    renderHomeTab();
  });

  $('sheet-dur-plus').addEventListener('click', () => {
    if (!activeSheetExerciseId) return;
    const curr = getExerciseDuration(activeSheetExerciseId, getState());
    const next = Math.min(120, curr + 5);
    setExerciseDuration(activeSheetExerciseId, next);
    $('sheet-dur-val').textContent = `${next}с`;
    renderHomeTab();
  });

  // Player controls
  $('btn-player-pause').addEventListener('click', () => {
    unlockAudio();
    activePlayer?.togglePause();
  });
  $('btn-player-next').addEventListener('click', () => activePlayer?.next());
  $('btn-player-prev').addEventListener('click', () => activePlayer?.prev());
  $('btn-player-plus15').addEventListener('click', () => activePlayer?.addSeconds(15));

  $('player-sound-btn').addEventListener('click', () => {
    unlockAudio();
    updateAudioSettings({ sound: !getState().audio.sound });
    syncAudioUI();
  });
  $('player-voice-btn').addEventListener('click', () => {
    unlockAudio();
    const next = !getState().audio.voice;
    updateAudioSettings({ voice: next });
    if (!next) stopSpeech();
    syncAudioUI();
    activePlayer?._emitRender();
  });
  $('player-facts-btn').addEventListener('click', () => {
    unlockAudio();
    const next = !(getState().facts?.enabled !== false);
    updateFactsSettings({ enabled: next });
    if (next && !getState().audio.voice) {
      updateAudioSettings({ voice: true });
    } else if (!next && activePlayer?.activeFact) {
      stopSpeech();
    }
    syncAudioUI();
    activePlayer?._emitRender();
  });
  $('player-metro-btn').addEventListener('click', () => {
    unlockAudio();
    updateAudioSettings({ metronome: !getState().audio.metronome });
    syncAudioUI();
  });

  // Player Exit Modal
  $('btn-player-exit').addEventListener('click', () => {
    if (activePlayer && !activePlayer.paused) {
      activePlayer.togglePause();
    }
    $('exit-modal').hidden = false;
  });

  $('btn-exit-cancel').addEventListener('click', () => {
    $('exit-modal').hidden = true;
    if (activePlayer && activePlayer.paused) {
      activePlayer.togglePause();
    }
  });

  $('btn-exit-confirm').addEventListener('click', () => {
    $('exit-modal').hidden = true;
    $('player-overlay').hidden = true;
    if (activePlayer) {
      activePlayer.destroy();
      activePlayer = null;
    }
  });

  // Complete / Check-in
  document.querySelectorAll('.checkin-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.checkin-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (lastCompletedEntryId) {
        setWorkoutFeeling(lastCompletedEntryId, btn.dataset.feeling);
        const reward = grantCheckinReward(lastCompletedEntryId);
        if (reward.awarded > 0) {
          $('checkin-reward-hint').textContent = '✓ +5 ⚡ начислено';
          syncHeaderEconomy();
          notifyNewUnlocks(reward);
        }
      }
    });
  });

  $('btn-complete-done').addEventListener('click', () => {
    $('complete-overlay').hidden = true;
    if (confettiRaf) cancelAnimationFrame(confettiRaf);
    renderHomeTab();
    if (activeTab === 'progress') renderProgressTab();
    if (activeTab === 'shop') renderShopTab();
  });

  // Progress settings
  $('sideplank-mode-switch').querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateSettings({ sidePlankMode: btn.dataset.sp });
      renderProgressTab();
      renderHomeTab();
    });
  });

  $('toggle-warn10-setting').addEventListener('click', () => {
    unlockAudio();
    updateAudioSettings({ warn10: getState().audio.warn10 === false });
    syncAudioUI();
  });

  $('btn-test-audio').addEventListener('click', () => {
    testAudioAndVoice();
  });

  $('voice-mode-switch').querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      unlockAudio();
      updateAudioSettings({ voiceMode: btn.dataset.vmode });
      syncAudioUI();
      testAudioAndVoice();
    });
  });

  $('voice-select').addEventListener('change', (e) => {
    unlockAudio();
    updateAudioSettings({ voiceName: e.target.value });
    testAudioAndVoice();
  });
  onVoicesUpdated(populateVoiceSelect);

  $('toggle-facts-setting').addEventListener('click', () => {
    unlockAudio();
    const next = !(getState().facts?.enabled !== false);
    updateFactsSettings({ enabled: next });
    if (next && !getState().audio.voice) {
      updateAudioSettings({ voice: true });
    }
    syncAudioUI();
  });

  $('settings-facts-category').addEventListener('change', (e) => {
    updateFactsSettings({ category: e.target.value });
    syncAudioUI();
  });

  $('btn-reset-facts').addEventListener('click', () => {
    resetSeenFacts();
    syncFactsProgressUI();
    showToast('История прослушанных фактов сброшена');
  });

  $('btn-reset-durations').addEventListener('click', () => {
    resetDurations();
    renderHomeTab();
    showToast('Тайминги упражнений сброшены');
  });

  $('btn-clear-history').addEventListener('click', () => {
    clearAllData();
    applyTheme(getState().economy.activeTheme);
    renderProgressTab();
    renderHomeTab();
    if (activeTab === 'shop') renderShopTab();
    syncAudioUI();
    showToast('Статистика и прогресс очищены');
  });
}

// Init
applyTheme(getState().economy.activeTheme);
const freezeCheck = applyStreakFreezesIfNeeded();
registerSW();
bindEvents();
renderHomeTab();
if (freezeCheck.usedCount > 0) {
  showToast(`❄️ Заморозка спасла серию (${pluralDays(freezeCheck.usedCount)})`);
}
