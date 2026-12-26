import { X, Zap, Magnet, Gauge, Swords, Sparkles, BatteryCharging, Check } from 'lucide-react';
import { RingShopUpgrades } from '../game/types';

export const DEFAULT_RING_UPGRADES: RingShopUpgrades = {
  boostCapLevel: 0,
  magnetLevel: 0,
  speedLevel: 0,
  damageLevel: 0,
  unlockedAuras: [],
  activeAura: null,
  unlockedHats: [],
  unlockedGear: [],
  completedActivities: [],
  badges: [],
};

export interface UpgradeDef {
  key: 'boostCapLevel' | 'magnetLevel' | 'speedLevel' | 'damageLevel';
  title: string;
  desc: string;
  costs: [number, number, number];
  statPerLevel: string;
  accent: string;
}

export const REFILL_RING_COST = 75;

export const RING_UPGRADE_DEFS: UpgradeDef[] = [
  {
    key: 'boostCapLevel',
    title: 'Энерго-ядро',
    desc: 'Больше запаса энергии ускорения на Shift',
    costs: [150, 350, 650],
    statPerLevel: '+25 макс. буст',
    accent: 'text-sky-200',
  },
  {
    key: 'magnetLevel',
    title: 'Магнит колец',
    desc: 'Притягивает кольца с большего расстояния',
    costs: [120, 280, 520],
    statPerLevel: '+45% радиус',
    accent: 'text-amber-200',
  },
  {
    key: 'speedLevel',
    title: 'Турбо-привод',
    desc: 'Выше скорость и разгон при ускорении',
    costs: [180, 420, 780],
    statPerLevel: '+8% скорость',
    accent: 'text-cyan-200',
  },
  {
    key: 'damageLevel',
    title: 'Боевая мощь',
    desc: 'Сильнее удары в Колизее, по ботам и дронам',
    costs: [160, 380, 700],
    statPerLevel: '+25% урон',
    accent: 'text-rose-200',
  },
];

export interface AuraDef {
  id: string;
  name: string;
  color: string;
  cost: number;
  desc: string;
  eventHint?: string;
}

export const RING_AURA_DEFS: AuraDef[] = [
  {
    id: 'supernova',
    name: 'Сверхновая',
    color: '#fb923c',
    cost: 240,
    desc: 'Огненно-золотой след при беге',
  },
  {
    id: 'emerald_storm',
    name: 'Изумрудный шторм',
    color: '#34d399',
    cost: 260,
    desc: 'Мятно-изумрудная аура (или награда Востока)',
  },
  {
    id: 'neon_sakura',
    name: 'Неоновая сакура',
    color: '#f472b6',
    cost: 320,
    desc: 'Розовое сияние (или награда Ареса)',
  },
  {
    id: 'kronos_cyclone',
    name: 'Циклон Кроноса',
    color: '#22d3ee',
    cost: 0,
    desc: 'Электрический бирюзовый шлейф ветра',
    eventHint: 'Запад Кроноса / Мост',
  },
  {
    id: 'solar_breeze',
    name: 'Солнечный бриз',
    color: '#fbbf24',
    cost: 0,
    desc: 'Золотой блеск прибрежных волн',
    eventHint: 'Юго-Запад Кроноса',
  },
  {
    id: 'ares_plasma',
    name: 'Плазма Ареса',
    color: '#a855f7',
    cost: 0,
    desc: 'Фиолетовая кибер-энергия руин',
    eventHint: 'Арес: Взлом Ядер',
  },
  {
    id: 'absolute_chaos',
    name: 'Абсолютный Хаос',
    color: '#f97316',
    cost: 0,
    desc: 'Легендарная вспышка орбиты Ареса',
    eventHint: 'Арес: Орбит. Зачистка',
  },
];

interface RingShopModalProps {
  open: boolean;
  rings: number;
  upgrades: RingShopUpgrades;
  onClose: () => void;
  onBuyUpgrade: (key: UpgradeDef['key']) => void;
  onRefill: () => void;
  onBuyOrToggleAura: (aura: AuraDef) => void;
}

const ICONS = {
  boostCapLevel: Zap,
  magnetLevel: Magnet,
  speedLevel: Gauge,
  damageLevel: Swords,
};

export function RingShopModal({
  open,
  rings,
  upgrades,
  onClose,
  onBuyUpgrade,
  onRefill,
  onBuyOrToggleAura,
}: RingShopModalProps) {
  if (!open) return null;

  const canRefill = rings >= REFILL_RING_COST;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/38 backdrop-blur-md pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-white/22 bg-slate-900/38 backdrop-blur-2xl text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_72px_rgba(8,22,44,0.45)]">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-white/14 bg-slate-900/35 backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-300/15 border border-amber-200/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-amber-200" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold tracking-tight text-white">Магазин колец</h2>
              <p className="text-[11px] text-white/60">Улучшения и ауры сохраняются в прогрессе</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-300/15 border border-amber-200/30">
              <span className="w-3 h-3 rounded-full border-2 border-amber-200 inline-block" />
              <span className="text-sm font-semibold tabular-nums text-amber-100">{rings}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть магазин"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 text-white/85" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* Quick Refill */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-sky-300/10 border border-sky-200/20">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 shrink-0 rounded-lg bg-sky-300/15 border border-sky-200/25 flex items-center justify-center">
                <BatteryCharging className="w-5 h-5 text-sky-200" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-white">Мгновенный заряд</div>
                <div className="text-[11px] text-white/65">Полностью восстанавливает энергию ускорения и HP</div>
              </div>
            </div>
            <button
              type="button"
              disabled={!canRefill}
              onClick={onRefill}
              className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                canRefill
                  ? 'bg-sky-300/25 hover:bg-sky-300/35 border-sky-200/40 text-sky-50'
                  : 'bg-white/5 border-white/10 text-white/35 cursor-not-allowed'
              }`}
            >
              {REFILL_RING_COST} колец
            </button>
          </div>

          {/* Upgrades grid */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-medium uppercase tracking-wider text-white/55">Улучшения</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {RING_UPGRADE_DEFS.map((def) => {
                const Icon = ICONS[def.key];
                const level = upgrades[def.key] || 0;
                const maxed = level >= 3;
                const cost = maxed ? 0 : def.costs[level];
                const canBuy = !maxed && rings >= cost;
                return (
                  <div
                    key={def.key}
                    className="flex flex-col justify-between gap-3 p-3.5 rounded-xl bg-white/6 border border-white/12"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 shrink-0 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center">
                        <Icon className={`w-4 h-4 ${def.accent}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-white truncate">{def.title}</span>
                          <span className="text-[11px] font-medium text-white/60 shrink-0">{level}/3</span>
                        </div>
                        <p className="text-[11px] text-white/60 mt-0.5 leading-snug">{def.desc}</p>
                        <div className="flex items-center gap-1 mt-2">
                          {[0, 1, 2].map((i) => (
                            <span
                              key={i}
                              className={`h-1.5 flex-1 rounded-full ${
                                i < level ? 'bg-amber-200' : 'bg-white/15'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-white/70">{def.statPerLevel}</span>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuyUpgrade(def.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          maxed
                            ? 'bg-emerald-400/15 border-emerald-200/25 text-emerald-200 cursor-default'
                            : canBuy
                            ? 'bg-amber-300/25 hover:bg-amber-300/35 border-amber-200/40 text-amber-50'
                            : 'bg-white/5 border-white/10 text-white/35 cursor-not-allowed'
                        }`}
                      >
                        {maxed ? 'Макс.' : `${cost} колец`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Auras */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-medium uppercase tracking-wider text-white/55">Ауры скорости</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {RING_AURA_DEFS.map((aura) => {
                const unlocked = upgrades.unlockedAuras.includes(aura.id);
                const active = upgrades.activeAura === aura.id;
                const eventOnly = aura.cost === 0 && Boolean(aura.eventHint);
                const canBuy = unlocked || (!eventOnly && rings >= aura.cost);
                return (
                  <button
                    key={aura.id}
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onBuyOrToggleAura(aura)}
                    className={`flex flex-col items-start gap-2 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/16 border-white/40'
                        : unlocked
                        ? 'bg-white/8 hover:bg-white/14 border-white/15'
                        : canBuy
                        ? 'bg-white/6 hover:bg-white/12 border-white/12'
                        : 'bg-white/4 border-white/8 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className="w-4 h-4 rounded-full border border-white/40 shadow-sm"
                        style={{ backgroundColor: aura.color, boxShadow: `0 0 12px ${aura.color}` }}
                      />
                      {active ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-200">
                          <Check className="w-3 h-3" /> Вкл
                        </span>
                      ) : unlocked ? (
                        <span className="text-[10px] font-medium text-white/70">Надеть</span>
                      ) : eventOnly ? (
                        <span className="text-[9px] font-semibold text-sky-200 truncate max-w-[110px]">
                          Событие
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-amber-200">{aura.cost} к.</span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white">{aura.name}</div>
                      <div className="text-[10px] text-white/60 leading-snug mt-0.5">
                        {unlocked || !eventOnly ? aura.desc : `Открой: ${aura.eventHint}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unlocked Badges & Cosmetic Rewards Summary */}
          <div className="space-y-2">
            <h3 className="text-xs font-medium uppercase tracking-wider text-white/55">
              Награды за события ({(upgrades.badges?.length || 0)}/8)
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(upgrades.badges && upgrades.badges.length > 0) ? (
                upgrades.badges.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-300/16 border border-amber-200/35 text-[10px] font-semibold text-amber-100"
                  >
                    <Sparkles className="w-3 h-3 text-amber-200" />
                    {badge}
                  </span>
                ))
              ) : (
                <p className="text-[11px] text-white/55">
                  Выполняй испытания по краям Кроноса, на Гипер-Мосту и в Городе Арес — открывай шлемы, крылья, плащи, клинки и ауры!
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
