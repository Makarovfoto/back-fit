// Drift-free timer engine, Wake Lock manager, and step queue builder

import {
  EXERCISES,
  ROUTINE_PRESETS,
  WARMUP_ORDER,
  MAIN_ORDER,
  COOLDOWN_ORDER,
} from './exercises.js';
import {
  playTick,
  playWarn10,
  playStart,
  playRest,
  playSwitch,
  playHalfway,
  playComplete,
  playMetronomeBeat,
  speak,
  stopSpeech,
} from './audio.js';
import { getState } from './storage.js';

/**
 * Resolve effective work duration for a single exercise (or single side of bilateral exercise)
 */
export function getExerciseDuration(exId, settings) {
  const ex = EXERCISES[exId];
  if (!ex) return 30;
  const override = settings.durationOverrides?.[exId];
  if (typeof override === 'number' && override >= 10) return override;
  if (exId === 'side-plank') {
    const preset = ROUTINE_PRESETS[settings.presetId] || ROUTINE_PRESETS.standard;
    return preset.sidePlankSec;
  }
  return ex.defaultDuration;
}

/**
 * Build flat playable step queue for the main back/core complex
 */
export function buildComplexQueue(settings) {
  const preset = ROUTINE_PRESETS[settings.presetId] || ROUTINE_PRESETS.standard;
  const restSec = typeof settings.restOverride === 'number' ? settings.restOverride : preset.restSec;
  const roundRestSec = Math.max(restSec, preset.roundRestSec);
  const steps = [];

  const pushExercise = (exId, roundIdx, totalRounds) => {
    const ex = EXERCISES[exId];
    const dur = getExerciseDuration(exId, settings);
    const cue =
      exId === 'side-plank'
        ? settings.sidePlankMode === 'full'
          ? ex.cueFull
          : ex.cueKnees
        : ex.cue;

    if (ex.bilateral) {
      steps.push({
        type: 'work',
        exerciseId: ex.id,
        title: ex.name,
        sideLabel: 'Левая сторона',
        block: ex.block,
        roundInfo: totalRounds > 1 ? `Круг ${roundIdx}/${totalRounds}` : null,
        duration: dur,
        image: ex.image,
        cue,
        voiceText: ex.voiceCue + ' Левая сторона.',
      });
      steps.push({
        type: 'switch',
        exerciseId: ex.id,
        title: 'Смена стороны',
        sideLabel: 'Перейдите на правую сторону',
        block: ex.block,
        roundInfo: totalRounds > 1 ? `Круг ${roundIdx}/${totalRounds}` : null,
        duration: ex.switchSec || 5,
        image: ex.image,
        cue: `Готовим правую сторону · ${ex.name}`,
        voiceText: 'Смена стороны. Правая сторона.',
      });
      steps.push({
        type: 'work',
        exerciseId: ex.id,
        title: ex.name,
        sideLabel: 'Правая сторона',
        block: ex.block,
        roundInfo: totalRounds > 1 ? `Круг ${roundIdx}/${totalRounds}` : null,
        duration: dur,
        image: ex.image,
        cue,
        voiceText: `${ex.name}. Правая сторона.`,
      });
    } else {
      steps.push({
        type: 'work',
        exerciseId: ex.id,
        title: ex.name,
        sideLabel: ex.repsHint,
        block: ex.block,
        roundInfo: totalRounds > 1 ? `Круг ${roundIdx}/${totalRounds}` : null,
        duration: dur,
        image: ex.image,
        cue,
        voiceText: ex.voiceCue,
      });
    }
  };

  // Initial 5s prepare
  const firstEx = EXERCISES[WARMUP_ORDER[0]];
  steps.push({
    type: 'prepare',
    exerciseId: firstEx.id,
    title: 'Приготовьтесь',
    sideLabel: `Старт: ${firstEx.name}`,
    block: 'warmup',
    roundInfo: null,
    duration: 5,
    image: firstEx.image,
    cue: 'Займите место на коврике · телефон положите перед собой',
    voiceText: `Приготовьтесь. Первое упражнение: ${firstEx.name}.`,
  });

  // Warmup
  WARMUP_ORDER.forEach((exId, idx) => {
    pushExercise(exId, 1, 1);
    const nextId = idx < WARMUP_ORDER.length - 1 ? WARMUP_ORDER[idx + 1] : MAIN_ORDER[0];
    const nextEx = EXERCISES[nextId];
    steps.push({
      type: 'rest',
      exerciseId: nextEx.id,
      title: 'Пауза и переход',
      sideLabel: `Дальше: ${nextEx.name}`,
      block: nextEx.block,
      roundInfo: null,
      duration: idx === WARMUP_ORDER.length - 1 ? 15 : 10,
      image: nextEx.image,
      cue: nextEx.cue,
      voiceText: `Переход. Дальше: ${nextEx.name}.`,
    });
  });

  // Main rounds
  for (let r = 1; r <= preset.rounds; r += 1) {
    MAIN_ORDER.forEach((exId, idx) => {
      pushExercise(exId, r, preset.rounds);
      const isLastInRound = idx === MAIN_ORDER.length - 1;
      if (!isLastInRound) {
        const nextEx = EXERCISES[MAIN_ORDER[idx + 1]];
        steps.push({
          type: 'rest',
          exerciseId: nextEx.id,
          title: 'Отдых',
          sideLabel: `Дальше: ${nextEx.name}`,
          block: 'main',
          roundInfo: preset.rounds > 1 ? `Круг ${r}/${preset.rounds}` : null,
          duration: restSec,
          image: nextEx.image,
          cue: nextEx.cue,
          voiceText: `Отдых ${restSec} секунд. Дальше: ${nextEx.name}.`,
        });
      } else if (r < preset.rounds) {
        const nextEx = EXERCISES[MAIN_ORDER[0]];
        steps.push({
          type: 'rest',
          exerciseId: nextEx.id,
          title: `Отдых после круга ${r}`,
          sideLabel: `Дальше: круг ${r + 1} · ${nextEx.name}`,
          block: 'main',
          roundInfo: `Круг ${r + 1}/${preset.rounds}`,
          duration: roundRestSec,
          image: nextEx.image,
          cue: 'Сделайте 3–4 спокойных вдоха и глоток воды',
          voiceText: `Круг ${r} завершён. Отдых ${roundRestSec} секунд.`,
        });
      } else {
        const nextEx = EXERCISES[COOLDOWN_ORDER[0]];
        steps.push({
          type: 'rest',
          exerciseId: nextEx.id,
          title: 'Переход к заминке',
          sideLabel: `Дальше: ${nextEx.name}`,
          block: 'cooldown',
          roundInfo: null,
          duration: restSec,
          image: nextEx.image,
          cue: nextEx.cue,
          voiceText: `Основной блок завершён. Переходим к заминке: ${nextEx.name}.`,
        });
      }
    });
  }

  // Cooldown
  COOLDOWN_ORDER.forEach((exId, idx) => {
    pushExercise(exId, 1, 1);
    if (idx < COOLDOWN_ORDER.length - 1) {
      const nextEx = EXERCISES[COOLDOWN_ORDER[idx + 1]];
      steps.push({
        type: 'rest',
        exerciseId: nextEx.id,
        title: 'Переход',
        sideLabel: `Дальше: ${nextEx.name}`,
        block: 'cooldown',
        roundInfo: null,
        duration: 10,
        image: nextEx.image,
        cue: nextEx.cue,
        voiceText: `Дальше: ${nextEx.name}.`,
      });
    }
  });

  return steps;
}

export function sumStepsDuration(steps) {
  return steps.reduce((sum, s) => sum + s.duration, 0);
}

export function formatClock(totalSec) {
  const s = Math.max(0, Math.ceil(totalSec));
  const min = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(min).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatMinutesText(totalSec) {
  const min = Math.round(totalSec / 60);
  return `${min} мин`;
}

// Wake Lock wrapper
class WakeLockController {
  constructor() {
    this.sentinel = null;
    this.wanted = false;
    this.onChange = null;
    this._onVisibility = () => {
      if (document.visibilityState === 'visible' && this.wanted) {
        this.acquire();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._onVisibility);
    }
  }

  async acquire() {
    this.wanted = true;
    if (!('wakeLock' in navigator)) {
      this.onChange?.(false);
      return false;
    }
    try {
      if (this.sentinel && !this.sentinel.released) {
        this.onChange?.(true);
        return true;
      }
      this.sentinel = await navigator.wakeLock.request('screen');
      this.sentinel.addEventListener('release', () => {
        this.onChange?.(false);
      });
      this.onChange?.(true);
      return true;
    } catch {
      this.onChange?.(false);
      return false;
    }
  }

  async release() {
    this.wanted = false;
    if (this.sentinel) {
      try {
        await this.sentinel.release();
      } catch {
        // Ignore
      }
      this.sentinel = null;
    }
    this.onChange?.(false);
  }
}

export const wakeLock = new WakeLockController();

// Drift-free workout player controller
export class WorkoutPlayer {
  constructor({ steps, mode, presetId = null, presetName, onRender, onFinish }) {
    this.steps = steps;
    this.mode = mode;
    this.presetId = presetId;
    this.presetName = presetName;
    this.onRender = onRender;
    this.onFinish = onFinish;

    this.index = 0;
    this.paused = false;
    this.stepDurationMs = (steps[0]?.duration || 10) * 1000;
    this.remainingMs = this.stepDurationMs;
    this.endTime = 0;
    this.rafId = null;
    this.intervalId = null;

    this.lastAnnouncedSec = null;
    this.halfwayPlayed = false;
    this.warn10Played = false;
    this.lastBeatSec = null;
    this.startedAt = Date.now();
    this.activeElapsedSec = 0;
  }

  start() {
    this.startedAt = Date.now();
    this._enterStep(0);
    wakeLock.acquire();
    this._startLoop();
  }

  _enterStep(idx) {
    if (idx >= this.steps.length) {
      this._finish();
      return;
    }
    this.index = Math.max(0, idx);
    const step = this.steps[this.index];
    this.stepDurationMs = step.duration * 1000;
    this.remainingMs = this.stepDurationMs;
    this.endTime = Date.now() + this.remainingMs;
    this.lastAnnouncedSec = null;
    this.halfwayPlayed = false;
    this.warn10Played = false;
    this.lastBeatSec = null;

    // Audio & Voice triggers
    if (step.type === 'work') {
      playStart();
      if (step.voiceText) speak(step.voiceText);
    } else if (step.type === 'switch') {
      playSwitch();
      if (step.voiceText) speak(step.voiceText);
    } else if (step.type === 'rest') {
      playRest();
      if (step.voiceText) speak(step.voiceText);
    } else if (step.type === 'prepare') {
      playTick(3);
      if (step.voiceText) speak(step.voiceText);
    }

    this._emitRender();
  }

  _startLoop() {
    this._stopLoop();
    this.intervalId = setInterval(() => this._tick(), 100);
  }

  _stopLoop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  _tick() {
    if (this.paused) return;
    const now = Date.now();
    this.remainingMs = Math.max(0, this.endTime - now);
    const secLeft = Math.ceil(this.remainingMs / 1000);
    const step = this.steps[this.index];

    // 10s warning cue for work steps >= 20s
    if (
      step.type === 'work' &&
      step.duration >= 20 &&
      secLeft === 10 &&
      !this.warn10Played &&
      getState().audio?.warn10 !== false
    ) {
      this.warn10Played = true;
      playWarn10();
    }

    // 3-2-1 countdown beeps
    if (secLeft <= 3 && secLeft >= 1 && this.lastAnnouncedSec !== secLeft) {
      this.lastAnnouncedSec = secLeft;
      playTick(secLeft);
    }

    // Halfway gentle chime for work intervals >= 30s
    if (
      step.type === 'work' &&
      step.duration >= 30 &&
      !this.halfwayPlayed &&
      this.remainingMs <= this.stepDurationMs / 2 &&
      this.remainingMs > 4000
    ) {
      this.halfwayPlayed = true;
      playHalfway();
    }

    // Metronome beat once per second on work steps (except last 3 countdown seconds)
    if (step.type === 'work' && secLeft > 3 && this.lastBeatSec !== secLeft) {
      this.lastBeatSec = secLeft;
      const elapsedSec = step.duration - secLeft;
      playMetronomeBeat(elapsedSec % 4 === 0);
    }

    this._emitRender();

    if (this.remainingMs <= 0) {
      this.activeElapsedSec += step.duration;
      this._enterStep(this.index + 1);
    }
  }

  togglePause() {
    if (this.paused) {
      this.paused = false;
      this.endTime = Date.now() + this.remainingMs;
      wakeLock.acquire();
      this._startLoop();
    } else {
      this.paused = true;
      this.remainingMs = Math.max(0, this.endTime - Date.now());
      this._stopLoop();
      wakeLock.release();
    }
    this._emitRender();
  }

  addSeconds(extra = 15) {
    const deltaMs = extra * 1000;
    this.stepDurationMs += deltaMs;
    this.remainingMs += deltaMs;
    if (!this.paused) {
      this.endTime = Date.now() + this.remainingMs;
    }
    this._emitRender();
  }

  next() {
    const curr = this.steps[this.index];
    const spent = Math.max(0, Math.round((this.stepDurationMs - this.remainingMs) / 1000));
    this.activeElapsedSec += spent;
    if (this.index + 1 >= this.steps.length) {
      this._finish();
    } else {
      this._enterStep(this.index + 1);
      if (this.paused) {
        this.paused = false;
        wakeLock.acquire();
        this._startLoop();
      }
    }
    return curr;
  }

  prev() {
    const elapsedInStep = this.stepDurationMs - this.remainingMs;
    if (elapsedInStep > 3000 || this.index === 0) {
      this._enterStep(this.index);
    } else {
      this._enterStep(this.index - 1);
    }
    if (this.paused) {
      this.paused = false;
      wakeLock.acquire();
      this._startLoop();
    }
  }

  destroy() {
    this._stopLoop();
    stopSpeech();
    wakeLock.release();
  }

  _finish() {
    this._stopLoop();
    wakeLock.release();
    playComplete();
    speak('Тренировка завершена! Отличная работа, крестец и спина скажут спасибо.');
    const durationSec = Math.max(this.activeElapsedSec, Math.round((Date.now() - this.startedAt) / 1000));
    this.onFinish?.({
      mode: this.mode,
      presetId: this.presetId,
      presetName: this.presetName,
      durationSec,
      stepsCount: this.steps.length,
    });
  }

  _emitRender() {
    const step = this.steps[this.index];
    const nextStep = this.steps[this.index + 1] || null;
    const futureRemaining = this.steps
      .slice(this.index + 1)
      .reduce((acc, s) => acc + s.duration, 0);
    const totalRemainingSec = Math.ceil(this.remainingMs / 1000) + futureRemaining;
    const totalDurationSec = sumStepsDuration(this.steps);
    const overallProgress =
      totalDurationSec > 0
        ? Math.min(1, Math.max(0, (totalDurationSec - totalRemainingSec) / totalDurationSec))
        : 0;
    const stepProgress =
      this.stepDurationMs > 0
        ? Math.min(1, Math.max(0, 1 - this.remainingMs / this.stepDurationMs))
        : 1;

    this.onRender?.({
      step,
      nextStep,
      index: this.index,
      totalSteps: this.steps.length,
      secLeft: Math.ceil(this.remainingMs / 1000),
      stepProgress,
      overallProgress,
      totalRemainingSec,
      paused: this.paused,
    });
  }
}
