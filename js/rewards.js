// Gamification catalog: currency (Sparks), themes, sound packs, ranks, and badges

export const FREEZE_ITEM = {
  id: 'streak-freeze',
  name: 'Заморозка серии',
  desc: 'Автоматически спасёт серию, если пропустишь 1 день',
  price: 200,
  maxStock: 3,
};

export const THEMES = [
  {
    id: 'sprint',
    name: 'Спринт Лайм',
    price: 0,
    desc: 'Тактический карбон и вольт-лайм',
    swatches: ['#080A0D', '#C8FF2E', '#38BDF8'],
    themeColor: '#080A0D',
  },
  {
    id: 'cyber',
    name: 'Кибер-неон',
    price: 150,
    desc: 'Электрический циан и ночной неон',
    swatches: ['#060B14', '#00F0FF', '#FF2E88'],
    themeColor: '#060B14',
  },
  {
    id: 'gold',
    name: 'Японское золото',
    price: 250,
    desc: 'Обсидиан и матовая латунь',
    swatches: ['#0B0A08', '#F5C451', '#52B788'],
    themeColor: '#0B0A08',
  },
  {
    id: 'aurora',
    name: 'Северное сияние',
    price: 350,
    desc: 'Арктический сланец и изумруд',
    swatches: ['#070E13', '#2EE59D', '#8B7CFF'],
    themeColor: '#070E13',
  },
  {
    id: 'carbon',
    name: 'Карбон-огонь',
    price: 500,
    desc: 'Автоспорт: тёмный карбон и пламя',
    swatches: ['#09090B', '#FF4D2E', '#FF9F1C'],
    themeColor: '#09090B',
  },
];

export const SOUND_PACKS = [
  {
    id: 'default',
    name: 'Спорт · База',
    price: 0,
    tag: 'БАЗА',
    desc: 'Чистые спортивные сигналы и чёткий отсчёт 3-2-1',
  },
  {
    id: 'retro',
    name: 'Ретро 8-bit',
    price: 150,
    tag: 'DENDY',
    desc: 'Восьмибитные пики на отсчёт и фанфара прохождения уровня',
  },
  {
    id: 'boxing',
    name: 'Боксёрский ринг',
    price: 250,
    tag: 'РИНГ',
    desc: 'Металлический гонг раунда + деревянная колотушка за 10 сек',
  },
  {
    id: 'zen',
    name: 'Тибетская чаша',
    price: 300,
    tag: 'ДЗЕН',
    desc: 'Глубокие поющие колокола и мягкий бамбуковый ритм',
  },
];

export const RANKS = [
  { level: 1, tag: 'LVL 01', name: 'Встал со стула', minSparks: 0 },
  { level: 2, tag: 'LVL 02', name: 'Размял крестец', minSparks: 180 },
  { level: 3, tag: 'LVL 03', name: 'Боец коврика', minSparks: 500 },
  { level: 4, tag: 'LVL 04', name: 'Стальной кор', minSparks: 1100 },
  { level: 5, tag: 'LVL 05', name: 'Атлет дисциплины', minSparks: 2000 },
  { level: 6, tag: 'LVL 06', name: 'Железная спина', minSparks: 3500 },
];

export const STREAK_MILESTONES = {
  3: 50,
  7: 120,
  14: 250,
  21: 400,
  30: 600,
};

export const BADGES = [
  {
    id: 'first_step',
    icon: '⚡',
    name: 'Первый старт',
    desc: 'Завершить 1 тренировку',
    bonusSparks: 25,
    check: (stats) => stats.totalWorkouts >= 1,
  },
  {
    id: 'streak_3',
    icon: '🔥',
    name: '3 дня в строю',
    desc: 'Серия от 3 дней подряд',
    bonusSparks: 30,
    check: (stats) => stats.bestStreak >= 3 || stats.currentStreak >= 3,
  },
  {
    id: 'streak_7',
    icon: '🛡️',
    name: 'Неделя дисциплины',
    desc: 'Серия от 7 дней подряд',
    bonusSparks: 60,
    check: (stats) => stats.bestStreak >= 7 || stats.currentStreak >= 7,
  },
  {
    id: 'streak_21',
    icon: '🏆',
    name: 'Привычка 21 день',
    desc: 'Серия от 21 дня подряд',
    bonusSparks: 150,
    check: (stats) => stats.bestStreak >= 21 || stats.currentStreak >= 21,
  },
  {
    id: 'mins_60',
    icon: '⏱️',
    name: 'Первый час',
    desc: '60+ минут на коврике',
    bonusSparks: 40,
    check: (stats) => stats.totalMinutes >= 60,
  },
  {
    id: 'mins_150',
    icon: '💪',
    name: '150 минут силы',
    desc: '150+ минут на коврике',
    bonusSparks: 80,
    check: (stats) => stats.totalMinutes >= 150,
  },
  {
    id: 'tabata_3',
    icon: '🥊',
    name: 'Интервальный ритм',
    desc: 'Завершить 3+ Табаты',
    bonusSparks: 40,
    check: (stats) => stats.tabataCount >= 3,
  },
  {
    id: 'intense_1',
    icon: '🌋',
    name: 'Три круга огня',
    desc: 'Пройти пресет «Интенсив · 3 круга»',
    bonusSparks: 50,
    check: (stats) => stats.intenseCount >= 1,
  },
  {
    id: 'checkin_5',
    icon: '🩺',
    name: 'Слушаю тело',
    desc: 'Отметить самочувствие крестца 5 раз',
    bonusSparks: 35,
    check: (stats) => stats.checkinCount >= 5,
  },
  {
    id: 'shop_first',
    icon: '🛒',
    name: 'Апгрейд арсенала',
    desc: 'Совершить первую покупку в Лавке',
    bonusSparks: 25,
    check: (_stats, state) => (state.economy?.purchasesCount || 0) >= 1,
  },
];

export function getRankInfo(lifetimeSparks = 0) {
  let current = RANKS[0];
  let next = null;
  for (let i = 0; i < RANKS.length; i += 1) {
    if (lifetimeSparks >= RANKS[i].minSparks) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  if (!next) {
    return {
      current,
      next: null,
      progressPct: 100,
      sparksToNext: 0,
    };
  }
  const span = next.minSparks - current.minSparks;
  const gained = lifetimeSparks - current.minSparks;
  const progressPct = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
  return {
    current,
    next,
    progressPct,
    sparksToNext: Math.max(0, next.minSparks - lifetimeSparks),
  };
}

export function getWorkoutBaseSparks(mode, presetId) {
  if (mode === 'tabata') return 35;
  if (presetId === 'week1') return 50;
  if (presetId === 'intense') return 110;
  return 80; // standard
}

export function getThemeById(themeId) {
  return THEMES.find((t) => t.id === themeId) || THEMES[0];
}

export function getSoundPackById(packId) {
  return SOUND_PACKS.find((p) => p.id === packId) || SOUND_PACKS[0];
}
