// Gamification catalog: currency (Sparks), themes, sound packs, ranks, and badges

export const FREEZE_ITEM = {
  id: 'streak-freeze',
  name: 'Заморозка серии',
  desc: 'Автоматически спасёт серию, если пропустишь 1 день',
  price: 350,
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
    price: 450,
    desc: 'Электрический циан и ночной неон',
    swatches: ['#060B14', '#00F0FF', '#FF2E88'],
    themeColor: '#060B14',
  },
  {
    id: 'gold',
    name: 'Японское золото',
    price: 700,
    desc: 'Обсидиан и матовая латунь',
    swatches: ['#0B0A08', '#F5C451', '#52B788'],
    themeColor: '#0B0A08',
  },
  {
    id: 'aurora',
    name: 'Северное сияние',
    price: 1000,
    desc: 'Арктический сланец и изумруд',
    swatches: ['#070E13', '#2EE59D', '#8B7CFF'],
    themeColor: '#070E13',
  },
  {
    id: 'carbon',
    name: 'Карбон-огонь',
    price: 1400,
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
    price: 400,
    tag: 'DENDY',
    desc: 'Восьмибитные пики на отсчёт и фанфара прохождения уровня',
  },
  {
    id: 'boxing',
    name: 'Боксёрский ринг',
    price: 650,
    tag: 'РИНГ',
    desc: 'Металлический гонг раунда + деревянная колотушка за 10 сек',
  },
  {
    id: 'zen',
    name: 'Тибетская чаша',
    price: 900,
    tag: 'ДЗЕН',
    desc: 'Глубокие поющие колокола и мягкий бамбуковый ритм',
  },
];

export const RANKS = [
  { level: 1, tag: 'LVL 01', name: 'Встал со стула', minSparks: 0 },
  { level: 2, tag: 'LVL 02', name: 'Размял крестец', minSparks: 150 },
  { level: 3, tag: 'LVL 03', name: 'Боец коврика', minSparks: 450 },
  { level: 4, tag: 'LVL 04', name: 'Стальной кор', minSparks: 1000 },
  { level: 5, tag: 'LVL 05', name: 'Атлет дисциплины', minSparks: 1800 },
  { level: 6, tag: 'LVL 06', name: 'Железная спина', minSparks: 3000 },
];

export const STREAK_MILESTONES = {
  3: 30,
  7: 75,
  14: 150,
  21: 250,
  30: 400,
};

export const BADGES = [
  {
    id: 'first_step',
    icon: '⚡',
    name: 'Первый старт',
    desc: 'Завершить 1 тренировку',
    bonusSparks: 15,
    check: (stats) => stats.totalWorkouts >= 1,
  },
  {
    id: 'streak_3',
    icon: '🔥',
    name: '3 дня в строю',
    desc: 'Серия от 3 дней подряд',
    bonusSparks: 25,
    check: (stats) => stats.bestStreak >= 3 || stats.currentStreak >= 3,
  },
  {
    id: 'streak_7',
    icon: '🛡️',
    name: 'Неделя дисциплины',
    desc: 'Серия от 7 дней подряд',
    bonusSparks: 45,
    check: (stats) => stats.bestStreak >= 7 || stats.currentStreak >= 7,
  },
  {
    id: 'streak_21',
    icon: '🏆',
    name: 'Привычка 21 день',
    desc: 'Серия от 21 дня подряд',
    bonusSparks: 100,
    check: (stats) => stats.bestStreak >= 21 || stats.currentStreak >= 21,
  },
  {
    id: 'mins_60',
    icon: '⏱️',
    name: 'Первый час',
    desc: '60+ минут на коврике',
    bonusSparks: 25,
    check: (stats) => stats.totalMinutes >= 60,
  },
  {
    id: 'mins_150',
    icon: '💪',
    name: '150 минут силы',
    desc: '150+ минут на коврике',
    bonusSparks: 50,
    check: (stats) => stats.totalMinutes >= 150,
  },
  {
    id: 'tabata_3',
    icon: '🥊',
    name: 'Интервальный ритм',
    desc: 'Завершить 3+ Табаты',
    bonusSparks: 25,
    check: (stats) => stats.tabataCount >= 3,
  },
  {
    id: 'intense_1',
    icon: '🌋',
    name: 'Три круга огня',
    desc: 'Пройти пресет «Интенсив · 3 круга»',
    bonusSparks: 35,
    check: (stats) => stats.intenseCount >= 1,
  },
  {
    id: 'checkin_5',
    icon: '🩺',
    name: 'Слушаю тело',
    desc: 'Отметить самочувствие крестца 5 раз',
    bonusSparks: 20,
    check: (stats) => stats.checkinCount >= 5,
  },
  {
    id: 'shop_first',
    icon: '🛒',
    name: 'Апгрейд арсенала',
    desc: 'Совершить первую покупку в Лавке',
    bonusSparks: 15,
    check: (_stats, state) => (state.economy?.purchasesCount || 0) >= 1,
  },
  {
    id: 'avatar_5',
    icon: '🎁',
    name: 'Тайный арсенал',
    desc: 'Открыть 5 секретных апгрейдов Атлета',
    bonusSparks: 40,
    check: (_stats, state) => (state.economy?.unlockedAvatarItems?.length || 0) >= 5,
  },
  {
    id: 'avatar_15',
    icon: '👑',
    name: 'Коллекционер легенд',
    desc: 'Открыть 15 секретных апгрейдов Атлета',
    bonusSparks: 90,
    check: (_stats, state) => (state.economy?.unlockedAvatarItems?.length || 0) >= 15,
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
  if (mode === 'tabata') return 20;
  if (presetId === 'week1') return 30;
  if (presetId === 'intense') return 70;
  return 50; // standard
}

export function getThemeById(themeId) {
  return THEMES.find((t) => t.id === themeId) || THEMES[0];
}

export function getSoundPackById(packId) {
  return SOUND_PACKS.find((p) => p.id === packId) || SOUND_PACKS[0];
}
