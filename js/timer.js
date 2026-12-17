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
  playVoiceClip,
  prefetchAudioClip,
  speak,
  stopSpeech,
} from './audio.js';
import { getState, markFactSeen } from './storage.js';
import { getFactDuration, pickFactForStep } from './facts.js';

/**
 * Resolve effective work duration for a single exercise (or single side of bilateral exercise)
 */
export function getExerciseDuration(exId, settings) {
  const ex = EXERCISES[exId];
  if (!ex) return 30;
  const override = settings.durationOverrides?.[exId];
  if (typeof override === 'number' && override >= 10) return override;
  const preset = ROUTINE_PRESETS[settings.presetId] || ROUTINE_PRESETS.standard;
  if (exId === 'side-plank') {
    return preset.sidePlankSec;
  }
  if (exId === 'forearm-plank' && typeof preset.plankSec === 'number') {
    return preset.plankSec;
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
    const baseCue =
      exId === 'side-plank'
        ? settings.sidePlankMode === 'full'
          ? ex.cueFull
          : ex.cueKnees
        : ex.cue;

    if (ex.bilateral) {
      const leftCue = ex.sideCueLeft || baseCue;
      const rightCue = ex.sideCueRight || baseCue;
      const leftLabel = ex.sideLabelLeft || 'Левая сторона';
      const rightLabel = ex.sideLabelRight || 'Правая сторона';
      const leftVoice = ex.voiceLeft || `${ex.voiceCue} Левая сторона.`;
      const rightVoice = ex.voiceRight || `${ex.name}. Правая сторона.`;

      steps.push({
        type: 'work',
        exerciseId: ex.id,
        title: ex.name,
        sideLabel: leftLabel,
        block: ex.block,
        roundInfo: totalRounds > 1 ? `Круг ${roundIdx}/${totalRounds}` : null,
        duration: dur,
        image: ex.image,
        cue: leftCue,
        voiceCueId: `ex-${ex.id}-left`,
        voiceText: leftVoice,
      });
      steps.push({
        type: 'switch',
        exerciseId: ex.id,
        title: 'Смена стороны',
        sideLabel: `Переход: ${rightLabel.toLowerCase()}`,
        block: ex.block,
        roundInfo: totalRounds > 1 ? `Круг ${roundIdx}/${totalRounds}` : null,
        duration: ex.switchSec || 5,
        image: ex.image,
        cue: rightCue,
        voiceCueId: 'switch-side',
        voiceText: 'Смена стороны.',
      });
      steps.push({
        type: 'work',
        exerciseId: ex.id,
        title: ex.name,
        sideLabel: rightLabel,
        block: ex.block,
        roundInfo: totalRounds > 1 ? `Круг ${roundIdx}/${totalRounds}` : null,
        duration: dur,
        image: ex.image,
        cue: rightCue,
        voiceCueId: `ex-${ex.id}-right`,
        voiceText: rightVoice,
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
        cue: baseCue,
        voiceCueId: `ex-${ex.id}`,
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
    voiceCueId: 'prepare-cat-cow',
    voiceText: `Приготовьтесь. Первое упражнение: ${firstEx.name}.`,
  });

  // Warmup (short 8s transitions so flow stays brisk)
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
      duration: 8,
      image: nextEx.image,
      cue: nextEx.cue,
      voiceCueId: `next-${nextEx.id}`,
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
          voiceCueId: `rest-${nextEx.id}`,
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
          voiceCueId: r === 1 ? 'round-1-done' : 'round-2-done',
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
          voiceCueId: 'to-cooldown',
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
        duration: 8,
        image: nextEx.image,
        cue: nextEx.cue,
        voiceCueId: 'next-child-pose',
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

    // Facts state for this workout session
    this.usedFactIds = new Set();
    this.sessionFacts = [];
    this.pendingStepFact = null;
    this.activeFact = null;
    this.factQuestionTimer = null;
    this.factAnswerPlayed = false;
    this.factAnswerTriggerMs = 0;
  }

  _clearStepFactTimers() {
    if (this.factQuestionTimer) {
      clearTimeout(this.factQuestionTimer);
      this.factQuestionTimer = null;
    }
    this.pendingStepFact = null;
    this.activeFact = null;
    this.factAnswerPlayed = false;
    this.factAnswerTriggerMs = 0;
  }

  _recordSessionFact(fact) {
    if (!fact) return;
    if (!this.sessionFacts.some((f) => f.id === fact.id)) {
      this.sessionFacts.push({
        id: fact.id,
        category: fact.category,
        kind: fact.kind,
        title: fact.title || null,
        q: fact.q || null,
        a: fact.a || null,
        text: fact.text || null,
      });
    }
    markFactSeen(fact.id);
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
    this._clearStepFactTimers();
    this.index = Math.max(0, idx);
    const step = this.steps[this.index];
    this.stepDurationMs = step.duration * 1000;
    this.remainingMs = this.stepDurationMs;
    this.endTime = Date.now() + this.remainingMs;
    this.lastAnnouncedSec = null;
    this.halfwayPlayed = false;
    this.warn10Played = false;
    this.lastBeatSec = null;

    // Prefetch next step's cue so transitions are instant
    const nextStep = this.steps[this.index + 1];
    if (nextStep?.voiceCueId) {
      prefetchAudioClip({ cueId: nextStep.voiceCueId });
    }

    const state = getState();
    const shouldPickFact =
      step.type === 'work' &&
      step.duration >= 25 &&
      state.audio?.voice &&
      state.facts?.enabled;

    if (shouldPickFact) {
      const fact = pickFactForStep({
        category: state.facts.category || 'all',
        allowQuiz: step.duration >= 33,
        seenMap: state.facts.seenMap,
        repeatIds: state.facts.repeatIds,
        usedInSession: this.usedFactIds,
      });
      if (fact) {
        this.pendingStepFact = { stepIdx: this.index, fact };
        if (fact.kind === 'quiz') {
          prefetchAudioClip(fact.audioQ);
          prefetchAudioClip(fact.audioA);
        } else {
          prefetchAudioClip(fact.audio);
        }
      }
    }

    const cuePayload =
      step.voiceCueId || step.voiceText
        ? { cueId: step.voiceCueId, text: step.voiceText }
        : null;
    const cueOpts =
      step.type === 'work' && this.pendingStepFact
        ? { onEnded: () => this._onStepCueEnded(this.index) }
        : {};

    // Audio & Voice triggers
    if (step.type === 'work') {
      playStart();
      if (cuePayload) speak(cuePayload, cueOpts);
    } else if (step.type === 'switch') {
      playSwitch();
      if (cuePayload) speak(cuePayload);
    } else if (step.type === 'rest') {
      playRest();
      if (cuePayload) speak(cuePayload);
    } else if (step.type === 'prepare') {
      playTick(3);
      if (cuePayload) speak(cuePayload);
    }

    this._emitRender();
  }

  _onStepCueEnded(stepIdx) {
    const state = getState();
    if (
      this.index !== stepIdx ||
      this.paused ||
      !this.pendingStepFact ||
      this.pendingStepFact.stepIdx !== stepIdx ||
      !state.audio?.voice ||
      !state.facts?.enabled
    ) {
      return;
    }

    const { fact } = this.pendingStepFact;
    this.factQuestionTimer = setTimeout(() => {
      this.factQuestionTimer = null;
      const latest = getState();
      if (
        this.index !== stepIdx ||
        this.paused ||
        !latest.audio?.voice ||
        !latest.facts?.enabled
      ) {
        return;
      }

      if (fact.kind === 'quiz') {
        const qDur = getFactDuration(fact.id, 'q');
        const aDur = getFactDuration(fact.id, 'a');
        if (this.remainingMs < (qDur + aDur + 5.0) * 1000) return;

        this.activeFact = { fact, stage: 'question' };
        this.factAnswerPlayed = false;
        this.factAnswerTriggerMs = Math.max(11500, Math.round((aDur + 4.2) * 1000));
        this.usedFactIds.add(fact.id);
        playVoiceClip(fact.audioQ, fact.q);
        this._emitRender();
      } else {
        const dur = getFactDuration(fact.id, 'text');
        if (this.remainingMs < (dur + 4.0) * 1000) return;

        this.activeFact = { fact, stage: 'fact' };
        this.usedFactIds.add(fact.id);
        this._recordSessionFact(fact);
        playVoiceClip(fact.audio, fact.text);
        this._emitRender();
      }
    }, 900);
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

    // Quiz fact answer reveal before 3-2-1 countdown
    if (
      this.activeFact?.fact.kind === 'quiz' &&
      !this.factAnswerPlayed &&
      this.remainingMs <= this.factAnswerTriggerMs &&
      this.remainingMs > 4500
    ) {
      const fact = this.activeFact.fact;
      this.factAnswerPlayed = true;
      this.activeFact = { fact, stage: 'answer' };
      this._recordSessionFact(fact);
      const latest = getState();
      if (latest.audio?.voice && latest.facts?.enabled) {
        playVoiceClip(fact.audioA, fact.a);
      }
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
      if (this.factQuestionTimer) {
        clearTimeout(this.factQuestionTimer);
        this.factQuestionTimer = null;
      }
      stopSpeech();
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
    const spent = Math.max(0, Math.round((this.stepDurationMs - this.remainingMs) / 1000));
    this.activeElapsedSec += spent;
    if (this.index + 1 >= this.steps.length) {
      this._finish();
    } else {
      this._enterStep(this.index + 1);
    }
  }

  prev() {
    if (this.index > 0) {
      this._enterStep(this.index - 1);
    } else {
      this._enterStep(0);
    }
  }

  _emitRender() {
    const step = this.steps[this.index];
    const nextStep = this.steps[this.index + 1] || null;
    const secLeft = Math.ceil(this.remainingMs / 1000);
    const stepProgress = 1 - this.remainingMs / Math.max(1, this.stepDurationMs);

    const remainingTotalSec =
      this.remainingMs / 1000 +
      this.steps.slice(this.index + 1).reduce((sum, s) => sum + s.duration, 0);
    const totalSec = sumStepsDuration(this.steps);
    const overallProgress = Math.min(1, Math.max(0, 1 - remainingTotalSec / Math.max(1, totalSec)));

    this.onRender?.({
      step,
      nextStep,
      index: this.index,
      totalSteps: this.steps.length,
      secLeft,
      stepProgress: Math.min(1, Math.max(0, stepProgress)),
      overallProgress,
      totalRemainingSec: remainingTotalSec,
      paused: this.paused,
      activeFact: this.activeFact,
    });
  }

  _finish() {
    this._stopLoop();
    this._clearStepFactTimers();
    wakeLock.release();
    stopSpeech();
    playComplete();

    const durationSec = Math.max(60, this.activeElapsedSec);
    this.onFinish?.({
      mode: this.mode,
      presetId: this.presetId,
      presetName: this.presetName,
      durationSec,
      factsHeard: [...this.sessionFacts],
    });
  }

  destroy() {
    this._stopLoop();
    this._clearStepFactTimers();
    wakeLock.release();
    stopSpeech();
  }
}
