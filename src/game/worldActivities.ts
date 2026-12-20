import { BackGear, HatAccessory, ShoeStyle, WorldEventKind } from './types';

export interface WorldActivityReward {
  rings: number;
  score: number;
  hat?: HatAccessory;
  hatLabel?: string;
  backGear?: BackGear;
  backGearLabel?: string;
  auraId?: string;
  auraLabel?: string;
  badge?: string;
  summary: string;
}

export interface WorldActivityDef {
  id: WorldEventKind;
  region: 'kronos' | 'bridge' | 'ares';
  title: string;
  shortTitle: string;
  description: string;
  mode: 'rings' | 'crystals' | 'drones' | 'capture';
  x: number;
  z: number; // world Z in combined multiplayer world
  radius: number;
  target: number;
  timeLeft: number;
  color: string;
  colorHex: number;
  reward: WorldActivityReward;
}

const ARES_Z = -2750;

export const WORLD_ACTIVITY_DEFS: WorldActivityDef[] = [
  // ---- Outer Kronos Island (fills West, East, SW, SE empty expanses!) ----
  {
    id: 'west_kronos_trial',
    region: 'kronos',
    title: 'Каньон Скорости: Аэро-Триал',
    shortTitle: 'Аэро-Триал',
    description: 'Пролети через 8 скоростных арок на западе Кроноса',
    mode: 'rings',
    x: -430,
    z: -120,
    radius: 54,
    target: 8,
    timeLeft: 95,
    color: '#22d3ee',
    colorHex: 0x22d3ee,
    reward: {
      rings: 60,
      score: 3000,
      hat: 'halo',
      hatLabel: 'Нимб Скорости',
      auraId: 'kronos_cyclone',
      auraLabel: 'Циклон Кроноса',
      badge: 'Покоритель Запада',
      summary: 'Нимб Скорости + аура «Циклон Кроноса»',
    },
  },
  {
    id: 'east_kronos_hunt',
    region: 'kronos',
    title: 'Восточный Алтарь: Кристаллы',
    shortTitle: 'Охота Кристаллов',
    description: 'Собери 7 энергетических кристаллов на востоке острова',
    mode: 'crystals',
    x: 340,
    z: -140,
    radius: 50,
    target: 7,
    timeLeft: 100,
    color: '#34d399',
    colorHex: 0x34d399,
    reward: {
      rings: 60,
      score: 3000,
      backGear: 'emerald_ring',
      backGearLabel: 'Кольцо Изумрудов',
      auraId: 'emerald_storm',
      auraLabel: 'Изумрудный шторм',
      badge: 'Хранитель Алтаря',
      summary: 'Кольцо Изумрудов + аура «Изумрудный шторм»',
    },
  },
  {
    id: 'sw_kronos_blitz',
    region: 'kronos',
    title: 'Юго-Западный Спринт: Врата',
    shortTitle: 'Морской Спринт',
    description: 'Пройди 7 золотых морских врат на юго-западном берегу',
    mode: 'rings',
    x: -380,
    z: 360,
    radius: 48,
    target: 7,
    timeLeft: 90,
    color: '#fbbf24',
    colorHex: 0xfbbf24,
    reward: {
      rings: 50,
      score: 2500,
      hat: 'aura_crown',
      hatLabel: 'Звёздная Тиара',
      auraId: 'solar_breeze',
      auraLabel: 'Солнечный бриз',
      badge: 'Капитан Лагун',
      summary: 'Звёздная Тиара + аура «Солнечный бриз»',
    },
  },
  {
    id: 'se_kronos_siege',
    region: 'kronos',
    title: 'Юго-Восточный Рубеж: Осада',
    shortTitle: 'Осада Дронов',
    description: 'Уничтожь 6 штурмовых дронов на юго-востоке [F / Shift]',
    mode: 'drones',
    x: 390,
    z: 350,
    radius: 42,
    target: 6,
    timeLeft: 105,
    color: '#fb7185',
    colorHex: 0xfb7185,
    reward: {
      rings: 65,
      score: 3200,
      backGear: 'chaos_cape',
      backGearLabel: 'Плащ Хаоса',
      badge: 'Страж Долины',
      summary: 'Плащ Хаоса + 65 колец',
    },
  },

  // ---- Hyper-Bridge Mode ----
  {
    id: 'bridge_express',
    region: 'bridge',
    title: 'Экспресс через Гипер-Мост',
    shortTitle: 'Мост-Экспресс',
    description: 'Прорвись сквозь 8 турбо-врат по всему Гипер-Мосту!',
    mode: 'rings',
    x: 0,
    z: -1395,
    radius: 26,
    target: 8,
    timeLeft: 80,
    color: '#38bdf8',
    colorHex: 0x38bdf8,
    reward: {
      rings: 65,
      score: 3000,
      backGear: 'chaos_cape',
      backGearLabel: 'Плащ Хаоса',
      auraId: 'kronos_cyclone',
      auraLabel: 'Циклон Кроноса',
      badge: 'Гипер-Курьер',
      summary: 'Плащ Хаоса + аура «Циклон Кроноса»',
    },
  },

  // ---- Far Side of Bridge: Ares Ruined City Modes ----
  {
    id: 'ares_neon_raid',
    region: 'ares',
    title: 'Арес: Неоновый Дрифт-Рейд',
    shortTitle: 'Неоновый Рейд',
    description: 'Пронесись сквозь 8 неоновых колец среди руин запада Ареса',
    mode: 'rings',
    x: -260,
    z: ARES_Z + 30,
    radius: 54,
    target: 8,
    timeLeft: 95,
    color: '#f472b6',
    colorHex: 0xf472b6,
    reward: {
      rings: 70,
      score: 3500,
      hat: 'horns',
      hatLabel: 'Рога Хаоса',
      auraId: 'neon_sakura',
      auraLabel: 'Неоновая сакура',
      badge: 'Призрак Неона',
      summary: 'Рога Хаоса + аура «Неоновая сакура»',
    },
  },
  {
    id: 'ares_core_hack',
    region: 'ares',
    title: 'Арес: Взлом Энергоядер',
    shortTitle: 'Взлом Ядер',
    description: 'Захвати 4 плазменных ядра на востоке Ареса (быстрее с друзьями!)',
    mode: 'capture',
    x: 220,
    z: ARES_Z + 80,
    radius: 46,
    target: 4,
    timeLeft: 145,
    color: '#a855f7',
    colorHex: 0xa855f7,
    reward: {
      rings: 80,
      score: 4000,
      backGear: 'twin_blades',
      backGearLabel: 'Энерго-Клинки',
      auraId: 'ares_plasma',
      auraLabel: 'Плазма Ареса',
      badge: 'Кибер-Взломщик',
      summary: 'Энерго-Клинки + аура «Плазма Ареса»',
    },
  },
  {
    id: 'ares_boss_rush',
    region: 'ares',
    title: 'Арес: Орбитальная Зачистка',
    shortTitle: 'Орбит. Зачистка',
    description: 'Сбей 6 элитных щитовых дронов под северным шпилем Ареса',
    mode: 'drones',
    x: 0,
    z: ARES_Z - 300,
    radius: 44,
    target: 6,
    timeLeft: 115,
    color: '#f97316',
    colorHex: 0xf97316,
    reward: {
      rings: 90,
      score: 4500,
      auraId: 'absolute_chaos',
      auraLabel: 'Абсолютный Хаос',
      badge: 'Чемпион Ареса',
      summary: 'Легендарная аура «Абсолютный Хаос»',
    },
  },
];

export const WORLD_ACTIVITY_BY_ID = new Map<WorldEventKind, WorldActivityDef>(
  WORLD_ACTIVITY_DEFS.map((d) => [d.id, d])
);

export const UNLOCKABLE_HATS: ReadonlyArray<{ id: HatAccessory; label: string; unlockHint?: string }> = [
  { id: 'none', label: 'Без головного убора' },
  { id: 'goggles', label: 'Очки-авиаторы' },
  { id: 'visor', label: 'Кибер-визор' },
  { id: 'crown', label: 'Корона Хаоса' },
  { id: 'headphones', label: 'DJ-Наушники' },
  { id: 'halo', label: 'Нимб Скорости', unlockHint: 'Запад Кроноса: Аэро-Триал' },
  { id: 'aura_crown', label: 'Звёздная Тиара', unlockHint: 'Юго-Запад Кроноса: Морской Спринт' },
  { id: 'horns', label: 'Рога Хаоса', unlockHint: 'Арес: Неоновый Рейд' },
];

export const UNLOCKABLE_BACK_GEAR: ReadonlyArray<{ id: BackGear; label: string; unlockHint?: string }> = [
  { id: 'none', label: 'Без экипировки' },
  { id: 'jetpack', label: 'Реактивный ранец' },
  { id: 'wings', label: 'Энерго-крылья' },
  { id: 'scarf', label: 'Шарф героя' },
  { id: 'chaos_cape', label: 'Плащ Хаоса', unlockHint: 'Юго-Восток Кроноса / Мост-Экспресс' },
  { id: 'emerald_ring', label: 'Кольцо Изумрудов', unlockHint: 'Восток Кроноса: Охота Кристаллов' },
  { id: 'twin_blades', label: 'Энерго-Клинки', unlockHint: 'Арес: Взлом Ядер' },
];

export function isHatRewardLocked(hat: HatAccessory): boolean {
  return hat === 'halo' || hat === 'horns' || hat === 'aura_crown';
}

export function isGearRewardLocked(gear: BackGear): boolean {
  return gear === 'chaos_cape' || gear === 'twin_blades' || gear === 'emerald_ring';
}

export const SHOE_STYLE_OPTIONS: ReadonlyArray<{
  id: ShoeStyle;
  label: string;
  swatch: string;
}> = [
  { id: 'classic', label: 'Классика', swatch: '#ef4444' },
  { id: 'soap', label: 'Soap-бутсы', swatch: '#f8fafc' },
  { id: 'cyber', label: 'Кибер-неон', swatch: '#06b6d4' },
  { id: 'royal', label: 'Королевские', swatch: '#6366f1' },
  { id: 'flame', label: 'Огненные', swatch: '#f97316' },
  { id: 'ice', label: 'Ледяные', swatch: '#7dd3fc' },
  { id: 'gold', label: 'Золотые', swatch: '#facc15' },
];

export const SHADOW_SHOE_STYLE_OPTIONS: ReadonlyArray<{
  id: ShoeStyle;
  label: string;
  swatch: string;
}> = [
  { id: 'classic', label: 'Аэро-Джеты (SA2)', swatch: '#dc2626' },
  { id: 'soap', label: 'Аэро-Грайнд', swatch: '#f8fafc' },
  { id: 'cyber', label: 'Неон-Турбина', swatch: '#06b6d4' },
  { id: 'royal', label: 'Тёмный Импульс', swatch: '#7c3aed' },
  { id: 'flame', label: 'Форсаж Хаоса', swatch: '#f97316' },
  { id: 'ice', label: 'Крио-Коньки', swatch: '#7dd3fc' },
  { id: 'gold', label: 'Золотые Форсаж', swatch: '#facc15' },
];

export function getShoeOptionsForCharacter(
  characterId: string
): ReadonlyArray<{ id: ShoeStyle; label: string; swatch: string }> {
  return characterId === 'shadow' ? SHADOW_SHOE_STYLE_OPTIONS : SHOE_STYLE_OPTIONS;
}
