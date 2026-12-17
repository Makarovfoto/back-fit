// Tabata timer configurator, presets & step builder

import { EXERCISES, TABATA_EXERCISES } from './exercises.js';

export const TABATA_PRESETS = [
  {
    id: 'classic',
    name: 'Классика 20/10 × 8',
    desc: '4 минуты интенсивного тонуса',
    workSec: 20,
    restSec: 10,
    rounds: 8,
    sets: 1,
    setRestSec: 45,
  },
  {
    id: 'core-safe',
    name: 'Безопасный кор 30/15 × 8',
    desc: '6 минут подконтрольной работы на пресс и спину',
    workSec: 30,
    restSec: 15,
    rounds: 8,
    sets: 1,
    setRestSec: 45,
  },
  {
    id: 'sides-12',
    name: 'Кор и бока 25/10 × 12',
    desc: '7 минут · акцент на глубокий пресс и талию',
    workSec: 25,
    restSec: 10,
    rounds: 12,
    sets: 1,
    setRestSec: 45,
  },
];

export function calcTabataDurationSec(cfg) {
  const work = cfg.workSec * cfg.rounds * cfg.sets;
  const roundRests = cfg.restSec * Math.max(0, cfg.rounds - 1) * cfg.sets;
  const setRests = cfg.setRestSec * Math.max(0, cfg.sets - 1);
  return 5 + work + roundRests + setRests;
}

function buildRotationList(sidePlankMode) {
  // 5-slot rotation so left & right side plank get equal turns
  const items = [];
  TABATA_EXERCISES.forEach((id) => {
    const ex = EXERCISES[id];
    if (id === 'side-plank') {
      const cue = sidePlankMode === 'full' ? ex.cueFull : ex.cueKnees;
      items.push({ ...ex, sideTag: 'Левая сторона', cue });
      items.push({ ...ex, sideTag: 'Правая сторона', cue });
    } else {
      items.push({ ...ex, sideTag: null });
    }
  });
  return items;
}

export function buildTabataQueue(cfg, sidePlankMode = 'knees') {
  const steps = [];
  const rotation = buildRotationList(sidePlankMode);
  const pickExercise = (globalRoundIdx) =>
    rotation[globalRoundIdx % rotation.length];

  const firstItem = cfg.withExercises ? pickExercise(0) : null;
  steps.push({
    type: 'prepare',
    exerciseId: firstItem ? firstItem.id : 'dead-bug',
    title: 'Табата · Старт',
    sideLabel: firstItem ? `Первое: ${firstItem.name}` : `${cfg.workSec}/${cfg.restSec} × ${cfg.rounds}`,
    block: 'main',
    roundInfo: `Раунд 1/${cfg.rounds}`,
    duration: 5,
    image: firstItem ? firstItem.image : './assets/dead-bug.webp',
    cue: firstItem ? firstItem.cue : 'Приготовьтесь к первому интервалу работы',
    voiceCueId: firstItem ? 'tabata-prep-ex' : 'tabata-prep-pure',
    voiceText: firstItem
      ? `Табата. Приготовьтесь. Первое упражнение: ${firstItem.name}.`
      : 'Табата. Приготовьтесь к первому раунду.',
  });

  let globalIdx = 0;
  for (let s = 1; s <= cfg.sets; s += 1) {
    for (let r = 1; r <= cfg.rounds; r += 1) {
      const exItem = cfg.withExercises ? pickExercise(globalIdx) : null;
      const setTag = cfg.sets > 1 ? `Сет ${s}/${cfg.sets} · ` : '';
      const roundLabel = `${setTag}Раунд ${r}/${cfg.rounds}`;
      const workCueId = !exItem
        ? 'tabata-work-pure'
        : exItem.id === 'side-plank'
          ? exItem.sideTag === 'Правая сторона'
            ? 'tabata-work-side-plank-right'
            : 'tabata-work-side-plank-left'
          : `tabata-work-${exItem.id}`;

      steps.push({
        type: 'work',
        exerciseId: exItem ? exItem.id : 'glute-bridge',
        title: exItem ? exItem.name : `Раунд ${r}`,
        sideLabel: exItem?.sideTag || `Работа ${cfg.workSec} сек`,
        block: 'main',
        roundInfo: roundLabel,
        duration: cfg.workSec,
        image: exItem ? exItem.image : './assets/glute-bridge.webp',
        cue: exItem ? exItem.cue : 'Работайте в ровном подконтрольном темпе',
        voiceCueId: workCueId,
        voiceText: exItem
          ? `${exItem.name}${exItem.sideTag ? ', ' + exItem.sideTag : ''}.`
          : `Раунд ${r}. Работаем!`,
      });

      const isLastRoundInSet = r === cfg.rounds;
      if (!isLastRoundInSet) {
        const nextItem = cfg.withExercises ? pickExercise(globalIdx + 1) : null;
        steps.push({
          type: 'rest',
          exerciseId: nextItem ? nextItem.id : 'child-pose',
          title: 'Отдых',
          sideLabel: nextItem
            ? `Дальше: ${nextItem.name}${nextItem.sideTag ? ' (' + nextItem.sideTag + ')' : ''}`
            : `Дальше: Раунд ${r + 1}/${cfg.rounds}`,
          block: 'main',
          roundInfo: roundLabel,
          duration: cfg.restSec,
          image: nextItem ? nextItem.image : './assets/child-pose.webp',
          cue: nextItem ? nextItem.cue : 'Восстановите дыхание перед следующим интервалом',
          voiceCueId: nextItem ? `rest-${nextItem.id}` : 'tabata-rest-pure',
          voiceText: nextItem ? `Отдых. Дальше: ${nextItem.name}.` : 'Отдых.',
        });
      } else if (s < cfg.sets) {
        const nextSetItem = cfg.withExercises ? pickExercise(globalIdx + 1) : null;
        steps.push({
          type: 'rest',
          exerciseId: nextSetItem ? nextSetItem.id : 'child-pose',
          title: `Отдых после сета ${s}`,
          sideLabel: `Дальше: Сет ${s + 1}/${cfg.sets}`,
          block: 'main',
          roundInfo: `Сет ${s + 1}/${cfg.sets}`,
          duration: cfg.setRestSec,
          image: nextSetItem ? nextSetItem.image : './assets/child-pose.webp',
          cue: 'Сделайте несколько спокойных вдохов',
          voiceCueId: 'tabata-set-done',
          voiceText: `Сет ${s} завершён. Отдых ${cfg.setRestSec} секунд.`,
        });
      }

      globalIdx += 1;
    }
  }

  return steps;
}
