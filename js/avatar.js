// Virtual Athlete companion with 24 strictly secret upgrades across 4 tiers

export const AVATAR_TIERS = {
  common: {
    id: 'common',
    label: 'Тир 1 · База зала',
    short: 'БАЗА',
    color: '#38BDF8',
  },
  rare: {
    id: 'rare',
    label: 'Тир 2 · Стиль и тонус',
    short: 'РЕДКИЙ',
    color: '#2DD4BF',
  },
  epic: {
    id: 'epic',
    label: 'Тир 3 · Эпик',
    short: 'ЭПИК',
    color: '#A78BFA',
  },
  legendary: {
    id: 'legendary',
    label: 'Тир 4 · Легенда',
    short: 'ЛЕГЕНДА',
    color: '#FBBF24',
  },
};

export const AVATAR_UPGRADES = [
  // Tier 1: Common (6 items)
  {
    id: 'av_01',
    num: 1,
    tier: 'common',
    price: 120,
    icon: '🟩',
    name: 'Про-коврик',
    desc: 'Тёмный коврик меняется на толстый тактический коврик с разметкой',
  },
  {
    id: 'av_02',
    num: 2,
    tier: 'common',
    price: 150,
    icon: '👟',
    name: 'Спорт-кроссовки',
    desc: 'Лёгкие беговые кроссовки с яркой подошвой',
  },
  {
    id: 'av_03',
    num: 3,
    tier: 'common',
    price: 180,
    icon: '🎗️',
    name: 'Повязка на лоб',
    desc: 'Спортивная повязка для полной концентрации на подходе',
  },
  {
    id: 'av_04',
    num: 4,
    tier: 'common',
    price: 210,
    icon: '🥤',
    name: 'Фляга-шейкер',
    desc: 'Тактический шейкер с водой всегда под рукой у коврика',
  },
  {
    id: 'av_05',
    num: 5,
    tier: 'common',
    price: 240,
    icon: '💪',
    name: 'Напульсники',
    desc: 'Пара плотных напульсников для жёсткой планки',
  },
  {
    id: 'av_06',
    num: 6,
    tier: 'common',
    price: 280,
    icon: '⌚',
    name: 'Смарт-часы',
    desc: 'Трекер пульса и интервалов с неоновым циферблатом',
  },

  // Tier 2: Rare (6 items)
  {
    id: 'av_07',
    num: 7,
    tier: 'rare',
    price: 320,
    icon: '👕',
    name: 'Рельефный пресс и майка',
    desc: 'Спортивная компрессионная майка и прорисованный рельеф пресса',
  },
  {
    id: 'av_08',
    num: 8,
    tier: 'rare',
    price: 360,
    icon: '🕶️',
    name: 'Спорт-очки',
    desc: 'Визор-очки в кибер-стиле для уверенного взгляда',
  },
  {
    id: 'av_09',
    num: 9,
    tier: 'rare',
    price: 400,
    icon: '🎧',
    name: 'Беспроводные наушники',
    desc: 'Полноразмерные наушники с зарядом под ритм Табаты',
  },
  {
    id: 'av_10',
    num: 10,
    tier: 'rare',
    price: 450,
    icon: '🔩',
    name: 'Пара гантелей',
    desc: 'Набор разборных гантелей у левого края коврика',
  },
  {
    id: 'av_11',
    num: 11,
    tier: 'rare',
    price: 500,
    icon: '🌀',
    name: 'Массажный ролик',
    desc: 'МФР-ролик для расслабления спины и ягодиц после подхода',
  },
  {
    id: 'av_12',
    num: 12,
    tier: 'rare',
    price: 550,
    icon: '💡',
    name: 'Неон-вывеска «CORE»',
    desc: 'Неоновая вывеска на стене твоей домашней студии',
  },

  // Tier 3: Epic (6 items)
  {
    id: 'av_13',
    num: 13,
    tier: 'epic',
    price: 620,
    icon: '🐈‍⬛',
    name: 'Кот-тренер',
    desc: 'Личный пушистый инспектор техники на углу коврика',
  },
  {
    id: 'av_14',
    num: 14,
    tier: 'epic',
    price: 700,
    icon: '⚫',
    name: 'Чугунная гиря 16 кг',
    desc: 'Серьёзный снаряд для настоящей силы кора',
  },
  {
    id: 'av_15',
    num: 15,
    tier: 'epic',
    price: 780,
    icon: '🌃',
    name: 'Окно ночного города',
    desc: 'Панорамное окно на ночной мегаполис за спиной атлета',
  },
  {
    id: 'av_16',
    num: 16,
    tier: 'epic',
    price: 860,
    icon: '⚡',
    name: 'Геометрическое тату',
    desc: 'Тёмный минималистичный орнамент на открытом плече',
  },
  {
    id: 'av_17',
    num: 17,
    tier: 'epic',
    price: 950,
    icon: '🥋',
    name: 'Чемпионский пояс',
    desc: 'Атлетический пояс с массивной металлической пряжкой',
  },
  {
    id: 'av_18',
    num: 18,
    tier: 'epic',
    price: 1050,
    icon: '🥊',
    name: 'Боксёрская груша',
    desc: 'Подвесной мешок для разрядки и мощного корпуса',
  },

  // Tier 4: Legendary (6 items)
  {
    id: 'av_19',
    num: 19,
    tier: 'legendary',
    price: 1200,
    icon: '🛸',
    name: 'Дрон-таймер',
    desc: 'Парящий мини-дрон с голографическим прицелом секундомера',
  },
  {
    id: 'av_20',
    num: 20,
    tier: 'legendary',
    price: 1350,
    icon: '🩻',
    name: 'Стальной кор',
    desc: 'Светящееся энергетическое ядро пресса и позвоночника',
  },
  {
    id: 'av_21',
    num: 21,
    tier: 'legendary',
    price: 1500,
    icon: '🦅',
    name: 'Плащ героя',
    desc: 'Развевающийся тёмный плащ с акцентной окантовкой',
  },
  {
    id: 'av_22',
    num: 22,
    tier: 'legendary',
    price: 1700,
    icon: '✨',
    name: 'Энергетическая аура',
    desc: 'Пульсирующее силовое поле вокруг всего атлета',
  },
  {
    id: 'av_23',
    num: 23,
    tier: 'legendary',
    price: 1950,
    icon: '👑',
    name: 'Золотая корона',
    desc: 'Корона дисциплины для тех, кто не пропускает коврик',
  },
  {
    id: 'av_24',
    num: 24,
    tier: 'legendary',
    price: 2300,
    icon: '🏆',
    name: 'Кубок «Железная спина»',
    desc: 'Главный трофей и поток победных искр на всю студию',
  },
];

export const AVATAR_TOTAL = AVATAR_UPGRADES.length;

export function getAvatarUpgradeById(id) {
  return AVATAR_UPGRADES.find((item) => item.id === id) || null;
}

export function getNextLockedUpgrade(unlockedIds = []) {
  const set = new Set(unlockedIds);
  return AVATAR_UPGRADES.find((item) => !set.has(item.id)) || null;
}

export function getAvatarStage(unlockedCount = 0) {
  if (unlockedCount >= 24) return { title: 'Легенда коврика', badge: '24/24 МАКС' };
  if (unlockedCount >= 18) return { title: 'Машина дисциплины', badge: `${unlockedCount}/24` };
  if (unlockedCount >= 12) return { title: 'Атлет пресса', badge: `${unlockedCount}/24` };
  if (unlockedCount >= 6) return { title: 'Заряженный любитель', badge: `${unlockedCount}/24` };
  return { title: 'Новичок на коврике', badge: `${unlockedCount}/24` };
}

export function renderAvatarSceneSVG(visibleIds = []) {
  const has = (id) => visibleIds.includes(id);

  const windowLayer = has('av_15')
    ? `
      <g class="av-layer">
        <rect x="64" y="24" width="192" height="118" rx="8" fill="#09111d" stroke="#283548" stroke-width="2.5"/>
        <circle cx="88" cy="44" r="1.4" fill="#e2e8f0" opacity="0.8"/>
        <circle cx="118" cy="36" r="1.2" fill="#e2e8f0" opacity="0.6"/>
        <circle cx="215" cy="42" r="1.5" fill="#e2e8f0" opacity="0.75"/>
        <circle cx="235" cy="58" r="1.1" fill="#e2e8f0" opacity="0.5"/>
        <circle cx="232" cy="40" r="8" fill="#fef08a" opacity="0.85"/>
        <!-- City skyline -->
        <rect x="70" y="92" width="18" height="48" fill="#131f33"/>
        <rect x="92" y="74" width="22" height="66" fill="#17263d"/>
        <rect x="118" y="98" width="16" height="42" fill="#131f33"/>
        <rect x="184" y="84" width="20" height="56" fill="#17263d"/>
        <rect x="208" y="68" width="24" height="72" fill="#131f33"/>
        <rect x="234" y="95" width="18" height="45" fill="#17263d"/>
        <rect x="97" y="82" width="3" height="3" fill="#fbbf24" opacity="0.7"/>
        <rect x="104" y="90" width="3" height="3" fill="#38bdf8" opacity="0.7"/>
        <rect x="214" y="78" width="3" height="3" fill="#fbbf24" opacity="0.7"/>
        <rect x="222" y="92" width="3" height="3" fill="#38bdf8" opacity="0.7"/>
        <line x1="160" y1="24" x2="160" y2="142" stroke="#283548" stroke-width="2"/>
      </g>
    `
    : '';

  const neonLayer = has('av_12')
    ? `
      <g class="av-layer">
        <rect x="206" y="30" width="84" height="28" rx="6" fill="#0d131a" stroke="var(--accent)" stroke-width="2"/>
        <text x="248" y="49" text-anchor="middle" fill="var(--accent)" font-family="JetBrains Mono, monospace" font-weight="800" font-size="13" letter-spacing="2">CORE</text>
      </g>
    `
    : '';

  const bagLayer = has('av_18')
    ? `
      <g class="av-layer">
        <line x1="46" y1="0" x2="46" y2="66" stroke="#64748b" stroke-width="2.5"/>
        <line x1="46" y1="66" x2="36" y2="82" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="46" y1="66" x2="56" y2="82" stroke="#94a3b8" stroke-width="1.5"/>
        <rect x="30" y="80" width="32" height="78" rx="10" fill="#7f1d1d" stroke="#b91c1c" stroke-width="1.5"/>
        <rect x="30" y="96" width="32" height="10" fill="#1e293b"/>
      </g>
    `
    : '';

  const matLayer = has('av_01')
    ? `
      <g>
        <polygon points="48,208 272,208 294,234 26,234" fill="#134e4a" stroke="var(--accent)" stroke-width="1.8"/>
        <line x1="60" y1="221" x2="260" y2="221" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.65"/>
        <rect x="26" y="234" width="268" height="5" rx="2" fill="#0f3d39"/>
      </g>
    `
    : `
      <g>
        <polygon points="56,210 264,210 282,232 38,232" fill="#242c38" stroke="#334155" stroke-width="1"/>
        <rect x="38" y="232" width="244" height="4" rx="2" fill="#19202a"/>
      </g>
    `;

  const auraLayer = has('av_22')
    ? `
      <g class="av-aura">
        <ellipse cx="160" cy="142" rx="58" ry="84" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="8 6" opacity="0.55"/>
        <ellipse cx="160" cy="142" rx="46" ry="72" fill="var(--accent)" opacity="0.1"/>
      </g>
    `
    : '';

  const capeLayer = has('av_21')
    ? `
      <g class="av-layer">
        <path d="M 136,88 L 106,204 L 214,204 L 184,88 Z" fill="#1e1b4b" stroke="var(--accent)" stroke-width="1.8"/>
      </g>
    `
    : '';

  const shirtAndAbs = has('av_07')
    ? `
      <!-- Athletic compression tank + defined abs -->
      <path d="M 134,88 L 186,88 L 181,148 L 139,148 Z" fill="#1e293b" stroke="var(--accent)" stroke-width="1.4"/>
      <path d="M 143,88 C 149,100 171,100 177,88" fill="none" stroke="#334155" stroke-width="1.5"/>
      <!-- 6-pack lines -->
      <line x1="160" y1="106" x2="160" y2="142" stroke="#475569" stroke-width="1.4" stroke-linecap="round"/>
      <line x1="150" y1="114" x2="170" y2="114" stroke="#475569" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="150" y1="125" x2="170" y2="125" stroke="#475569" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="151" y1="136" x2="169" y2="136" stroke="#475569" stroke-width="1.3" stroke-linecap="round"/>
    `
    : `
      <!-- Basic t-shirt -->
      <path d="M 124,88 L 196,88 L 200,112 L 184,113 L 182,149 L 138,149 L 136,113 L 120,112 Z" fill="#3a4452" stroke="#242b35" stroke-width="1.2"/>
    `;

  const coreGlowLayer = has('av_20')
    ? `
      <g class="av-core-glow">
        <circle cx="160" cy="124" r="14" fill="var(--accent)" opacity="0.28"/>
        <polygon points="160,111 167,124 160,137 153,124" fill="var(--accent)" opacity="0.9"/>
      </g>
    `
    : '';

  const tattooLayer = has('av_16')
    ? `
      <g>
        <path d="M 122,102 L 131,108 L 122,114 L 130,120" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="126" cy="108" r="2.2" fill="#1e293b"/>
      </g>
    `
    : '';

  const beltLayer = has('av_17')
    ? `
      <g>
        <rect x="137" y="144" width="46" height="8" rx="2" fill="#0f172a" stroke="#fbbf24" stroke-width="1.2"/>
        <rect x="152" y="142" width="16" height="12" rx="3" fill="#fbbf24"/>
        <circle cx="160" cy="148" r="2.5" fill="#78350f"/>
      </g>
    `
    : '';

  const wristbandsLayer = has('av_05')
    ? `
      <g>
        <rect x="115" y="137" width="12" height="7" rx="2" fill="var(--accent)"/>
        <rect x="193" y="137" width="12" height="7" rx="2" fill="var(--accent)"/>
      </g>
    `
    : '';

  const watchLayer = has('av_06')
    ? `
      <g>
        <rect x="114" y="132" width="14" height="8" rx="2" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
        <rect x="118" y="134" width="6" height="4" rx="1" fill="#38bdf8"/>
      </g>
    `
    : '';

  const shoesLayer = has('av_02')
    ? `
      <g>
        <!-- Left sneaker -->
        <path d="M 134,210 L 152,210 L 153,220 L 128,220 C 127,215 130,212 134,210 Z" fill="#1e293b" stroke="#0f172a" stroke-width="1"/>
        <rect x="128" y="218" width="25" height="3.5" rx="1.5" fill="var(--accent)"/>
        <!-- Right sneaker -->
        <path d="M 168,210 L 186,210 C 190,212 193,215 192,220 L 167,220 Z" fill="#1e293b" stroke="#0f172a" stroke-width="1"/>
        <rect x="167" y="218" width="25" height="3.5" rx="1.5" fill="var(--accent)"/>
      </g>
    `
    : `
      <g>
        <ellipse cx="141" cy="217" rx="10" ry="4.5" fill="#e5a87e"/>
        <ellipse cx="179" cy="217" rx="10" ry="4.5" fill="#e5a87e"/>
      </g>
    `;

  const headbandLayer = has('av_03')
    ? `<rect x="142" y="54" width="36" height="6.5" rx="2.5" fill="var(--accent)"/>`
    : '';

  const glassesLayer = has('av_08')
    ? `
      <g>
        <path d="M 143,64 L 177,64 L 174,73 C 169,75 164,73 162,69 L 158,69 C 156,73 151,75 146,73 Z" fill="#090d16" stroke="var(--sky)" stroke-width="1.3"/>
        <line x1="147" y1="67" x2="154" y2="67" stroke="#ffffff" stroke-width="1" opacity="0.45"/>
      </g>
    `
    : '';

  const headphonesLayer = has('av_09')
    ? `
      <g>
        <path d="M 139,67 C 139,41 181,41 181,67" fill="none" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"/>
        <rect x="135" y="61" width="7" height="15" rx="3" fill="#1e293b" stroke="var(--accent)" stroke-width="1.3"/>
        <rect x="178" y="61" width="7" height="15" rx="3" fill="#1e293b" stroke="var(--accent)" stroke-width="1.3"/>
      </g>
    `
    : '';

  const crownLayer = has('av_23')
    ? `
      <g class="av-layer">
        <polygon points="145,45 148,30 155,38 160,26 165,38 172,30 175,45" fill="#fbbf24" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round"/>
      </g>
    `
    : '';

  const bottleLayer = has('av_04')
    ? `
      <g>
        <rect x="64" y="196" width="14" height="24" rx="3" fill="#0284c7" stroke="#38bdf8" stroke-width="1"/>
        <rect x="66" y="191" width="10" height="5" rx="1.5" fill="#0f172a"/>
        <rect x="68" y="187" width="6" height="4" rx="1" fill="#38bdf8"/>
      </g>
    `
    : '';

  const dumbbellsLayer = has('av_10')
    ? `
      <g>
        <rect x="30" y="218" width="26" height="4" rx="2" fill="#94a3b8"/>
        <rect x="27" y="212" width="6" height="16" rx="2" fill="#334155" stroke="#64748b" stroke-width="1"/>
        <rect x="53" y="212" width="6" height="16" rx="2" fill="#334155" stroke="#64748b" stroke-width="1"/>
      </g>
    `
    : '';

  const rollerLayer = has('av_11')
    ? `
      <g>
        <rect x="252" y="211" width="38" height="15" rx="7" fill="#0f766e" stroke="#2dd4bf" stroke-width="1.3"/>
        <ellipse cx="258" cy="218.5" rx="3.5" ry="7" fill="#134e4a"/>
      </g>
    `
    : '';

  const kettlebellLayer = has('av_14')
    ? `
      <g>
        <path d="M 225,204 C 225,196 239,196 239,204" fill="none" stroke="#64748b" stroke-width="3.5"/>
        <circle cx="232" cy="215" r="11" fill="#1e293b" stroke="#475569" stroke-width="1.3"/>
        <text x="232" y="218" text-anchor="middle" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="7" font-weight="700">16</text>
      </g>
    `
    : '';

  const catLayer = has('av_13')
    ? `
      <g>
        <!-- Coach cat sitting on corner of mat -->
        <ellipse cx="268" cy="204" rx="10" ry="12" fill="#1e293b" stroke="#334155" stroke-width="1"/>
        <circle cx="268" cy="188" r="8" fill="#1e293b" stroke="#334155" stroke-width="1"/>
        <polygon points="261,183 262,174 267,181" fill="#1e293b"/>
        <polygon points="275,183 274,174 269,181" fill="#1e293b"/>
        <circle cx="265" cy="187" r="1.4" fill="var(--accent)"/>
        <circle cx="271" cy="187" r="1.4" fill="var(--accent)"/>
        <path d="M 277,210 Q 290,206 286,193" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
      </g>
    `
    : '';

  const droneLayer = has('av_19')
    ? `
      <g class="av-drone">
        <line x1="252" y1="78" x2="274" y2="78" stroke="#64748b" stroke-width="2"/>
        <line x1="246" y1="74" x2="256" y2="74" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <line x1="270" y1="74" x2="280" y2="74" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <rect x="255" y="76" width="16" height="10" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
        <circle cx="263" cy="81" r="2.5" fill="var(--accent)"/>
      </g>
    `
    : '';

  const trophyLayer = has('av_24')
    ? `
      <g class="av-layer">
        <!-- Trophy on small podium -->
        <rect x="78" y="210" width="22" height="14" rx="2" fill="#1e293b" stroke="#475569" stroke-width="1"/>
        <path d="M 82,190 L 96,190 L 94,202 C 93,206 85,206 84,202 Z" fill="#fbbf24"/>
        <rect x="87" y="204" width="4" height="6" fill="#d97706"/>
        <path d="M 82,192 C 77,192 77,199 82,199" fill="none" stroke="#fbbf24" stroke-width="1.5"/>
        <path d="M 96,192 C 101,192 101,199 96,199" fill="none" stroke="#fbbf24" stroke-width="1.5"/>
        <!-- Victory sparks -->
        <circle cx="42" cy="40" r="2" fill="#fbbf24" class="av-spark"/>
        <circle cx="288" cy="52" r="2.2" fill="var(--accent)" class="av-spark"/>
        <circle cx="108" cy="24" r="1.8" fill="#38bdf8" class="av-spark"/>
        <circle cx="218" cy="20" r="2" fill="#fbbf24" class="av-spark"/>
      </g>
    `
    : '';

  return `
    <svg viewBox="0 0 320 245" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Виртуальный атлет">
      <!-- Studio wall & floor -->
      <rect width="320" height="245" rx="12" fill="#0d1218"/>
      <rect x="0" y="198" width="320" height="47" fill="#111822"/>
      <line x1="0" y1="198" x2="320" y2="198" stroke="#1e293b" stroke-width="1"/>

      ${windowLayer}
      ${neonLayer}
      ${bagLayer}
      ${matLayer}
      ${auraLayer}
      ${capeLayer}

      <!-- Athlete character -->
      <g class="av-athlete">
        <!-- Legs & Shorts -->
        <rect x="135" y="168" width="12" height="44" rx="5" fill="#e5a87e"/>
        <rect x="173" y="168" width="12" height="44" rx="5" fill="#e5a87e"/>
        <path d="M 137,147 L 183,147 L 188,180 L 166,180 L 160,164 L 154,180 L 132,180 Z" fill="#1b222c" stroke="#0f141b" stroke-width="1"/>

        ${shoesLayer}

        <!-- Arms -->
        <path d="M 129,96 L 120,142" stroke="#e5a87e" stroke-width="11" stroke-linecap="round"/>
        <path d="M 191,96 L 200,142" stroke="#e5a87e" stroke-width="11" stroke-linecap="round"/>
        <circle cx="120" cy="145" r="5.5" fill="#e5a87e"/>
        <circle cx="200" cy="145" r="5.5" fill="#e5a87e"/>

        ${tattooLayer}
        ${shirtAndAbs}
        ${coreGlowLayer}
        ${beltLayer}
        ${wristbandsLayer}
        ${watchLayer}

        <!-- Neck & Head -->
        <rect x="153" y="79" width="14" height="12" rx="4" fill="#dda076"/>
        <circle cx="160" cy="64" r="18" fill="#e5a87e"/>
        <!-- Hair -->
        <path d="M 142,61 C 142,46 154,43 163,44 C 174,45 178,53 178,61 C 172,54 152,54 142,61 Z" fill="#5c3c24"/>
        <!-- Eyes & confident smile -->
        <circle cx="154" cy="66" r="1.8" fill="#1e293b"/>
        <circle cx="166" cy="66" r="1.8" fill="#1e293b"/>
        <path d="M 155,73 Q 160,76 165,73" fill="none" stroke="#9b6043" stroke-width="1.6" stroke-linecap="round"/>

        ${headbandLayer}
        ${glassesLayer}
        ${headphonesLayer}
        ${crownLayer}
      </g>

      ${bottleLayer}
      ${dumbbellsLayer}
      ${rollerLayer}
      ${kettlebellLayer}
      ${catLayer}
      ${droneLayer}
      ${trophyLayer}
    </svg>
  `;
}
