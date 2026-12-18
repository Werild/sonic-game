import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Globe,
  Palette,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  BackGear,
  CharacterCustomization,
  HatAccessory,
  PlayableCharacterId,
} from '../game/types';
import {
  createDefaultCustomization,
  getCharacterAbilityMeta,
  getCharacterPreset,
  PLAYABLE_CHARACTER_PRESETS,
} from '../game/characters';
import { DEFAULT_GAMEPUSH_ROOMS, fetchGamePushRooms, isGamePushConfigured } from '../game/gamepush';
import { shouldUseGamePushTransport } from '../game/multiplayer';

interface RoomSummary {
  id: string;
  title?: string;
  players: number;
}

interface MultiplayerLobbyOverlayProps {
  characterId: PlayableCharacterId;
  custom: CharacterCustomization;
  roomId: string;
  inSession?: boolean;
  isYandexGames?: boolean;
  onChangeCharacter: (id: PlayableCharacterId, nextCustom: CharacterCustomization) => void;
  onChangeRoomId: (roomId: string) => void;
  onRotatePreview: (dx: number) => void;
  onLaunchMultiplayer: () => void;
  onBack: () => void;
}

const COLOR_SWATCHES = [
  '#1d6cf0',
  '#14161f',
  '#f59e0b',
  '#dc2626',
  '#cbd5e1',
  '#9333ea',
  '#06b6d4',
  '#10b981',
  '#f43f5e',
  '#facc15',
  '#f8fafc',
];

const HAT_OPTIONS: Array<{ id: HatAccessory; label: string }> = [
  { id: 'none', label: 'Без головного убора' },
  { id: 'goggles', label: 'Очки-авиаторы' },
  { id: 'visor', label: 'Кибер-визор' },
  { id: 'crown', label: 'Корона Хаоса' },
  { id: 'headphones', label: 'DJ-Наушники' },
];

const GEAR_OPTIONS: Array<{ id: BackGear; label: string }> = [
  { id: 'none', label: 'Без экипировки' },
  { id: 'jetpack', label: 'Реактивный ранец' },
  { id: 'wings', label: 'Энерго-крылья' },
  { id: 'scarf', label: 'Шарф героя' },
];

const SUGGESTED_ROOMS = DEFAULT_GAMEPUSH_ROOMS.map((r) => r.id);

export function MultiplayerLobbyOverlay({
  characterId,
  custom,
  roomId,
  inSession = false,
  isYandexGames = false,
  onChangeCharacter,
  onChangeRoomId,
  onRotatePreview,
  onLaunchMultiplayer,
  onBack,
}: MultiplayerLobbyOverlayProps) {
  const [tab, setTab] = useState<'characters' | 'customize' | 'world'>('characters');
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  const preset = getCharacterPreset(characterId);
  const abilityMeta = getCharacterAbilityMeta(characterId);

  const gpConfigured = isGamePushConfigured();

  const fetchRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      if (shouldUseGamePushTransport()) {
        const gpRooms = await fetchGamePushRooms();
        setRooms(gpRooms);
      } else if (!isYandexGames) {
        const res = await fetch('/api/multiplayer/rooms');
        if (res.ok) {
          const data = (await res.json()) as { rooms?: RoomSummary[] };
          setRooms(Array.isArray(data.rooms) ? data.rooms : []);
        }
      } else {
        setRooms([]);
      }
    } catch {
      // Ignore transient network failures
    } finally {
      setLoadingRooms(false);
    }
  }, [isYandexGames]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    if (inSession || tab !== 'world') return;
    const timer = window.setInterval(() => {
      void fetchRooms();
    }, 6000);
    return () => window.clearInterval(timer);
  }, [fetchRooms, inSession, tab]);

  const handleSelectCharacter = (id: PlayableCharacterId) => {
    const defaults = createDefaultCustomization(id, custom.playerName || 'Игрок');
    onChangeCharacter(id, defaults);
  };

  const updateCustomField = <K extends keyof CharacterCustomization>(
    key: K,
    value: CharacterCustomization[K]
  ) => {
    onChangeCharacter(characterId, { ...custom, [key]: value });
  };

  const handleResetAppearance = () => {
    onChangeCharacter(characterId, createDefaultCustomization(characterId, custom.playerName || 'Игрок'));
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col md:flex-row pointer-events-none">
      {/* Left / Top Live 3D Showcase Drag Area */}
      <div
        className="relative flex-1 min-h-[34dvh] md:min-h-0 pointer-events-auto cursor-grab active:cursor-grabbing select-none"
        onPointerDown={(e) => {
          draggingRef.current = true;
          lastXRef.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const dx = e.clientX - lastXRef.current;
          lastXRef.current = e.clientX;
          onRotatePreview(dx);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        {/* Top Bar over Showcase */}
        <div
          className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4"
          style={{ paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))' }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBack();
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950/85 hover:bg-slate-900 text-slate-100 border border-white/15 text-xs sm:text-sm font-semibold backdrop-blur-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{inSession ? 'Вернуться в игру' : 'В меню'}</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/12 text-xs text-slate-300 backdrop-blur-md">
            <span>Кронос + Город Арес</span>
            <span aria-hidden="true">·</span>
            <span className="text-cyan-300 font-semibold">Перетащи модель для обзора</span>
          </div>
        </div>

        {/* Bottom-left Character Bio Banner */}
        <div className="hidden md:block absolute bottom-6 left-6 max-w-sm bg-slate-950/82 backdrop-blur-md border border-white/12 rounded-2xl p-4 space-y-1.5 pointer-events-none">
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: preset.badgeColor }}>
            <span>{preset.tag}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-300">{preset.title}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-white leading-tight">
            {custom.playerName || preset.name}
            <span className="text-slate-400 text-base font-medium ml-2">({preset.name})</span>
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">{preset.description}</p>
          <div className="pt-1.5 border-t border-white/10 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold">
            <span style={{ color: abilityMeta.color }}>{abilityMeta.skillHint}</span>
            <span className="text-slate-300">{abilityMeta.airHint}</span>
          </div>
        </div>
      </div>

      {/* Right / Bottom Customization & Lobby Panel */}
      <aside className="pointer-events-auto w-full md:w-[440px] lg:w-[470px] max-h-[66dvh] md:max-h-full flex flex-col bg-[#070b18]/92 backdrop-blur-xl border-t md:border-t-0 md:border-l border-white/12">
        {/* Panel Header + Tabs */}
        <div className="p-4 sm:p-5 border-b border-white/10 space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-white">
                {inSession ? 'Гараж персонализации' : 'Мультиплеер · Объединённый мир'}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                {inSession
                  ? 'Изменения сразу видны другим игрокам'
                  : '7 героев · Кастомизация · Кронос + Арес'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950/90 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setTab('characters')}
              className={`min-h-[40px] flex items-center justify-center gap-1.5 px-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                tab === 'characters'
                  ? 'bg-gradient-to-b from-cyan-300 to-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Герои (7)</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('customize')}
              className={`min-h-[40px] flex items-center justify-center gap-1.5 px-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                tab === 'customize'
                  ? 'bg-gradient-to-b from-cyan-300 to-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Внешность</span>
            </button>

            {!inSession && (
              <button
                type="button"
                onClick={() => setTab('world')}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 px-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  tab === 'world'
                    ? 'bg-gradient-to-b from-cyan-300 to-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Комната</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {tab === 'characters' && (
            <div className="space-y-2.5">
              {PLAYABLE_CHARACTER_PRESETS.map((char) => {
                const selected = char.id === characterId;
                const charAbility = getCharacterAbilityMeta(char.id);
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => handleSelectCharacter(char.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-cyan-500/12 border-cyan-400/70 shadow-[0_0_20px_rgba(34,211,238,0.16)]'
                        : 'bg-slate-950/75 border-white/10 hover:border-white/25 hover:bg-slate-900/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0"
                          style={{ backgroundColor: char.defaultPrimary }}
                        />
                        <span className="font-display text-sm sm:text-base font-bold text-white truncate">
                          {char.name}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400 truncate">
                          · {char.title}
                        </span>
                      </div>
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider shrink-0"
                        style={{ color: char.badgeColor }}
                      >
                        {char.tag}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-snug mt-1.5">{char.description}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                      <span style={{ color: charAbility.color }}>{charAbility.skillHint}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-300">{charAbility.airHint}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'customize' && (
            <div className="space-y-4">
              {/* Nickname */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300" htmlFor="mp-nickname">
                  Имя игрока над персонажем
                </label>
                <input
                  id="mp-nickname"
                  type="text"
                  maxLength={18}
                  value={custom.playerName}
                  onChange={(e) => updateCustomField('playerName', e.target.value)}
                  placeholder="Введите никнейм..."
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-white/15 focus:border-cyan-400 focus:outline-none text-sm text-white"
                />
              </div>

              {/* Colors */}
              {(
                [
                  { key: 'primaryColor', label: 'Основной цвет' },
                  { key: 'accentColor', label: 'Обувь и акценты' },
                  { key: 'auraColor', label: 'Цвет ауры и рывка' },
                  { key: 'eyeColor', label: 'Цвет глаз' },
                ] as const
              ).map((item) => (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">{item.label}</span>
                    <span className="font-mono text-[11px] text-slate-400 uppercase">
                      {custom[item.key]}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COLOR_SWATCHES.map((hex) => {
                      const active = custom[item.key].toLowerCase() === hex.toLowerCase();
                      return (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => updateCustomField(item.key, hex)}
                          className={`w-7 h-7 rounded-lg border transition-transform cursor-pointer ${
                            active
                              ? 'border-white scale-110 ring-2 ring-cyan-400'
                              : 'border-white/20 hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`${item.label} ${hex}`}
                        />
                      );
                    })}
                    <label className="w-7 h-7 rounded-lg border border-dashed border-white/35 flex items-center justify-center text-[10px] text-slate-300 cursor-pointer hover:border-cyan-400 overflow-hidden relative">
                      <input
                        type="color"
                        value={custom[item.key]}
                        onChange={(e) => updateCustomField(item.key, e.target.value)}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        aria-label={`Выбрать произвольный ${item.label}`}
                      />
                      <span>+</span>
                    </label>
                  </div>
                </div>
              ))}

              {/* Hat Accessory */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-300">Аксессуар на голову</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {HAT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateCustomField('hat', opt.id)}
                      className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all text-left cursor-pointer ${
                        custom.hat === opt.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950/80 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Back Gear */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-300">Экипировка на спину</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {GEAR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateCustomField('backGear', opt.id)}
                      className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all text-left cursor-pointer ${
                        custom.backGear === opt.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950/80 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scale Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">Рост персонажа</span>
                  <span className="font-display font-bold text-cyan-300 tabular-nums">
                    {Math.round((custom.scale || 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.85}
                  max={1.15}
                  step={0.02}
                  value={custom.scale}
                  onChange={(e) => updateCustomField('scale', Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={handleResetAppearance}
                className="min-h-[42px] w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-950 border border-white/12 rounded-xl transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Сбросить цвета для {preset.name}</span>
              </button>
            </div>
          )}

          {tab === 'world' && !inSession && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-400/35 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                  <Sparkles className="w-4 h-4" />
                  <span>Объединённый мир: Акт I + Акт II</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  Остров Кронос и Заросший Город Арес объединены на одной карте! Пересеки северный пролив по
                  Трансокеанскому Гипер-Мосту с рельсами и ускорителями или телепортируйся между зонами и друзьями.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300" htmlFor="mp-room-id">
                  Код комнаты / сервера
                </label>
                <input
                  id="mp-room-id"
                  type="text"
                  maxLength={20}
                  value={roomId}
                  onChange={(e) => onChangeRoomId(e.target.value.toUpperCase())}
                  placeholder="OPEN-WORLD-1"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-white/15 focus:border-cyan-400 focus:outline-none text-sm font-mono text-white"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {SUGGESTED_ROOMS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onChangeRoomId(r)}
                      className={`px-2.5 py-1.5 text-[11px] font-mono rounded-lg border transition-colors cursor-pointer ${
                        roomId === r
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-white/12 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {isYandexGames ? (
                <div
                  className={`p-3.5 rounded-xl border space-y-1.5 text-xs leading-relaxed ${
                    gpConfigured
                      ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-100'
                      : 'bg-amber-500/10 border-amber-400/35 text-amber-100'
                  }`}
                >
                  <div
                    className={`font-bold flex items-center gap-1.5 ${
                      gpConfigured ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    <Globe className="w-4 h-4 shrink-0" />
                    <span>
                      {gpConfigured
                        ? 'Мультиплеер GamePush + гонки-призраки'
                        : 'Онлайн-комнаты ожидают подключения'}
                    </span>
                  </div>
                  <p className="text-slate-200">
                    {gpConfigured
                      ? 'Живые комнаты работают через GamePush. Забеги в Кибер-Пространстве дополнительно сохраняются как асинхронные рекорды.'
                      : 'Живые комнаты скоро будут доступны. Сейчас уже работают асинхронные гонки-призраки и таблица лидеров Яндекс Игр.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300" htmlFor="radmin-ip-input">
                    IP-адрес друга по Radmin VPN (оставьте пустым, если хост вы)
                  </label>
                  <input
                    id="radmin-ip-input"
                    type="text"
                    maxLength={40}
                    defaultValue={typeof window !== 'undefined' ? localStorage.getItem('starfall_radmin_ip') || '' : ''}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      if (val) {
                        localStorage.setItem('starfall_radmin_ip', val);
                      } else {
                        localStorage.removeItem('starfall_radmin_ip');
                      }
                    }}
                    placeholder="Например: 26.54.12.88"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-white/15 focus:border-cyan-400 focus:outline-none text-sm font-mono text-white"
                  />
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Активные комнаты онлайн</span>
                  <button
                    type="button"
                    onClick={fetchRooms}
                    className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingRooms ? 'animate-spin' : ''}`} />
                    <span>Обновить</span>
                  </button>
                </div>

                {rooms.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-950/75 border border-white/10 text-xs text-slate-400">
                    Сейчас нет активных комнат — создайте комнату, войдя в «{roomId || 'OPEN-WORLD-1'}»!
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {rooms.map((rm) => (
                      <button
                        key={rm.id}
                        type="button"
                        onClick={() => onChangeRoomId(rm.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                          roomId === rm.id
                            ? 'bg-cyan-500/15 border-cyan-400 text-white'
                            : 'bg-slate-950/80 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-left min-w-0">
                          <div className="font-mono font-bold truncate">{rm.id}</div>
                          {rm.title && (
                            <div className="text-[10px] text-slate-400 truncate">{rm.title}</div>
                          )}
                        </div>
                        <span className="text-emerald-300 font-semibold tabular-nums shrink-0">
                          {rm.players} игрок(ов)
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div
          className="p-4 sm:p-5 border-t border-white/10 bg-slate-950/60 shrink-0"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            onClick={onLaunchMultiplayer}
            className="min-h-[48px] w-full flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-bold text-slate-950 bg-gradient-to-b from-cyan-300 to-cyan-500 hover:from-cyan-200 hover:to-cyan-400 border border-cyan-200/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_24px_rgba(6,182,212,0.36)] rounded-xl active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
          >
            {inSession ? (
              <>
                <UserCheck className="w-4 h-4" />
                <span>Применить и вернуться в мир</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Войти в объединённый мир</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </div>
  );
}
