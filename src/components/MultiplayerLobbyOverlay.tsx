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
  CharacterCustomization,
  PlayableCharacterId,
} from '../game/types';
import {
  createDefaultCustomization,
  getCharacterAbilityMeta,
  getCharacterPreset,
  PLAYABLE_CHARACTER_PRESETS,
} from '../game/characters';
import { fetchGamePushRooms, isGamePushConfigured } from '../game/gamepush';
import { shouldUseGamePushTransport } from '../game/multiplayer';
import {
  getShoeOptionsForCharacter,
  isGearRewardLocked,
  isHatRewardLocked,
  UNLOCKABLE_BACK_GEAR,
  UNLOCKABLE_HATS,
} from '../game/worldActivities';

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
  unlockedHats?: string[];
  unlockedGear?: string[];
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

export function MultiplayerLobbyOverlay({
  characterId,
  custom,
  roomId,
  inSession = false,
  isYandexGames = false,
  unlockedHats = [],
  unlockedGear = [],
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
  const roomIdRef = useRef(roomId);
  roomIdRef.current = roomId;
  const onChangeRoomIdRef = useRef(onChangeRoomId);
  onChangeRoomIdRef.current = onChangeRoomId;
  const autoSelectedRef = useRef(false);

  const fetchRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      if (shouldUseGamePushTransport()) {
        const gpRooms = await fetchGamePushRooms();
        setRooms(gpRooms);
        if (
          !autoSelectedRef.current &&
          gpRooms.length > 0 &&
          !gpRooms.some((rm) => rm.id === roomIdRef.current)
        ) {
          autoSelectedRef.current = true;
          onChangeRoomIdRef.current(gpRooms[0].id);
        }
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
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900/28 hover:bg-slate-900/42 text-white border border-white/20 text-xs sm:text-sm font-semibold backdrop-blur-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{inSession ? 'Вернуться в игру' : 'В меню'}</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/24 border border-white/18 text-xs text-white/85 backdrop-blur-lg">
            <span>Кронос + Город Арес</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span className="text-sky-100 font-semibold">Перетащи модель для обзора</span>
          </div>
        </div>

        {/* Bottom-left Character Bio Banner */}
        <div className="hidden md:block absolute bottom-6 left-6 max-w-sm bg-slate-900/28 backdrop-blur-2xl border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_20px_50px_rgba(8,22,44,0.32)] rounded-3xl p-4 sm:p-5 space-y-1.5 pointer-events-none">
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: preset.badgeColor }}>
            <span>{preset.tag}</span>
            <span className="text-white/45" aria-hidden="true">·</span>
            <span className="text-sky-100/85">{preset.title}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-white leading-tight">
            {custom.playerName || preset.name}
            <span className="text-white/60 text-base font-medium ml-2">({preset.name})</span>
          </h2>
          <p className="text-xs text-white/80 leading-relaxed">{preset.description}</p>
          <div className="pt-1.5 border-t border-white/14 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold">
            <span style={{ color: abilityMeta.color }}>{abilityMeta.skillHint}</span>
            <span className="text-white/75">{abilityMeta.airHint}</span>
          </div>
        </div>
      </div>

      {/* Right / Bottom Customization & Lobby Panel */}
      <aside className="pointer-events-auto w-full md:w-[440px] lg:w-[470px] max-h-[66dvh] md:max-h-full flex flex-col bg-slate-900/34 backdrop-blur-2xl border-t md:border-t-0 md:border-l border-white/20 shadow-[-16px_0_48px_rgba(8,22,44,0.3)]">
        {/* Panel Header + Tabs */}
        <div className="p-4 sm:p-5 border-b border-white/14 bg-white/4 space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-white">
                {inSession ? 'Гараж персонализации' : 'Мультиплеер · Объединённый мир'}
              </h1>
              <p className="text-xs text-sky-100/75 mt-0.5">
                {inSession
                  ? 'Изменения сразу видны другим игрокам'
                  : '7 героев · Кастомизация · Кронос + Арес'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 bg-white/8 rounded-2xl border border-white/15">
            <button
              type="button"
              onClick={() => setTab('characters')}
              className={`min-h-[40px] flex items-center justify-center gap-1.5 px-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                tab === 'characters'
                  ? 'bg-sky-100/92 text-slate-900 shadow-[0_4px_12px_rgba(186,230,253,0.28)]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Герои (7)</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('customize')}
              className={`min-h-[40px] flex items-center justify-center gap-1.5 px-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                tab === 'customize'
                  ? 'bg-sky-100/92 text-slate-900 shadow-[0_4px_12px_rgba(186,230,253,0.28)]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Внешность</span>
            </button>

            {!inSession && (
              <button
                type="button"
                onClick={() => setTab('world')}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 px-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  tab === 'world'
                    ? 'bg-sky-100/92 text-slate-900 shadow-[0_4px_12px_rgba(186,230,253,0.28)]'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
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
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-sky-200/20 border-sky-100/55 shadow-[0_8px_24px_rgba(186,230,253,0.16)]'
                        : 'bg-white/8 border-white/14 hover:border-white/28 hover:bg-white/12'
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
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white/10 border border-white/18 focus:border-sky-200 focus:outline-none text-sm text-white placeholder:text-white/45"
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
                  {UNLOCKABLE_HATS.map((opt) => {
                    const locked = isHatRewardLocked(opt.id) && !unlockedHats.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={locked}
                        title={locked && opt.unlockHint ? `Награда: ${opt.unlockHint}` : undefined}
                        onClick={() => updateCustomField('hat', opt.id)}
                        className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all text-left ${
                          custom.hat === opt.id
                            ? 'bg-sky-200/24 border-sky-100/50 text-sky-50 cursor-pointer'
                            : locked
                            ? 'bg-white/4 border-white/10 text-white/45 cursor-not-allowed'
                            : 'bg-white/8 border-white/14 text-white/85 hover:border-white/28 hover:bg-white/12 cursor-pointer'
                        }`}
                      >
                        <div className="truncate">{opt.label}</div>
                        {locked && opt.unlockHint && (
                          <div className="text-[9px] font-medium text-amber-200/75 truncate">
                            🔒 {opt.unlockHint}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Back Gear */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-sky-100/85">Экипировка на спину</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {UNLOCKABLE_BACK_GEAR.map((opt) => {
                    const locked = isGearRewardLocked(opt.id) && !unlockedGear.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={locked}
                        title={locked && opt.unlockHint ? `Награда: ${opt.unlockHint}` : undefined}
                        onClick={() => updateCustomField('backGear', opt.id)}
                        className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all text-left ${
                          custom.backGear === opt.id
                            ? 'bg-sky-200/24 border-sky-100/50 text-sky-50 cursor-pointer'
                            : locked
                            ? 'bg-white/4 border-white/10 text-white/45 cursor-not-allowed'
                            : 'bg-white/8 border-white/14 text-white/85 hover:border-white/28 hover:bg-white/12 cursor-pointer'
                        }`}
                      >
                        <div className="truncate">{opt.label}</div>
                        {locked && opt.unlockHint && (
                          <div className="text-[9px] font-medium text-amber-200/75 truncate">
                            🔒 {opt.unlockHint}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Shoe Style */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-sky-100/85">
                  {characterId === 'shadow' ? 'Реактивные ботинки Шэдоу' : 'Ботинки'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {getShoeOptionsForCharacter(characterId).map((opt) => {
                    const selected = (custom.shoeStyle || 'classic') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateCustomField('shoeStyle', opt.id)}
                        className={`min-h-[38px] px-2.5 py-1.5 flex items-center gap-2 text-xs font-semibold rounded-xl border transition-all text-left cursor-pointer ${
                          selected
                            ? 'bg-sky-200/24 border-sky-100/50 text-sky-50'
                            : 'bg-white/8 border-white/14 text-white/85 hover:border-white/28 hover:bg-white/12'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scale Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-sky-100/85">Рост персонажа</span>
                  <span className="font-display font-bold text-sky-200 tabular-nums">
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
                  className="w-full accent-sky-200 cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={handleResetAppearance}
                className="min-h-[42px] w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white/85 hover:text-white bg-white/10 hover:bg-white/18 border border-white/15 rounded-xl transition-colors cursor-pointer"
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
                  Выбранный канал / сервер
                </label>
                <input
                  id="mp-room-id"
                  type="text"
                  maxLength={40}
                  value={roomId}
                  onChange={(e) => onChangeRoomId(e.target.value)}
                  placeholder="Выберите канал из списка ниже"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white/10 border border-white/18 focus:border-sky-200 focus:outline-none text-sm font-mono text-white placeholder:text-white/45"
                />
                {rooms.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {rooms.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onChangeRoomId(r.id)}
                        className={`px-2.5 py-1.5 text-[11px] font-mono rounded-lg border transition-colors cursor-pointer ${
                          roomId === r.id
                            ? 'bg-sky-200/24 border-sky-100/50 text-sky-50'
                            : 'bg-white/8 border-white/14 text-white/85 hover:border-white/30'
                        }`}
                      >
                        {r.id}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isYandexGames ? (
                <div
                  className={`p-3.5 rounded-2xl border space-y-1.5 text-xs leading-relaxed ${
                    gpConfigured
                      ? 'bg-emerald-200/15 border-emerald-100/35 text-emerald-50'
                      : 'bg-amber-200/15 border-amber-100/35 text-amber-50'
                  }`}
                >
                  <div
                    className={`font-bold flex items-center gap-1.5 ${
                      gpConfigured ? 'text-emerald-200' : 'text-amber-200'
                    }`}
                  >
                    <Globe className="w-4 h-4 shrink-0" />
                    <span>
                      {gpConfigured
                        ? 'Мультиплеер GamePush + гонки-призраки'
                        : 'Онлайн-комнаты ожидают подключения'}
                    </span>
                  </div>
                  <p className="text-white/85">
                    {gpConfigured
                      ? 'Живые комнаты работают через GamePush. Забеги в Кибер-Пространстве дополнительно сохраняются как асинхронные рекорды.'
                      : 'Живые комнаты скоро будут доступны. Сейчас уже работают асинхронные гонки-призраки и таблица лидеров Яндекс Игр.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-sky-100/85" htmlFor="radmin-ip-input">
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
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white/10 border border-white/18 focus:border-sky-200 focus:outline-none text-sm font-mono text-white placeholder:text-white/45"
                  />
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-sky-100/85">Активные комнаты онлайн</span>
                  <button
                    type="button"
                    onClick={fetchRooms}
                    className="inline-flex items-center gap-1 text-[11px] text-sky-200 hover:text-white cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingRooms ? 'animate-spin' : ''}`} />
                    <span>Обновить</span>
                  </button>
                </div>

                {rooms.length === 0 ? (
                  <div className="p-3 rounded-2xl bg-white/8 border border-white/14 text-xs text-white/75">
                    {loadingRooms
                      ? 'Загружаем список каналов из GamePush…'
                      : shouldUseGamePushTransport()
                        ? 'В GamePush пока не найдены доступные каналы. Проверьте раздел «Каналы» в панели GamePush или нажмите «Обновить».'
                        : 'Сейчас нет активных комнат — создайте комнату, войдя в выбранный канал!'}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {rooms.map((rm) => (
                      <button
                        key={rm.id}
                        type="button"
                        onClick={() => onChangeRoomId(rm.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border text-xs transition-colors cursor-pointer ${
                          roomId === rm.id
                            ? 'bg-sky-200/20 border-sky-100/50 text-white'
                            : 'bg-white/8 border-white/14 text-white/85 hover:border-white/28'
                        }`}
                      >
                        <div className="text-left min-w-0">
                          <div className="font-mono font-bold truncate">{rm.id}</div>
                          {rm.title && (
                            <div className="text-[10px] text-white/60 truncate">{rm.title}</div>
                          )}
                        </div>
                        <span className="text-emerald-200 font-semibold tabular-nums shrink-0">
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
          className="p-4 sm:p-5 border-t border-white/14 bg-white/5 shrink-0"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            onClick={onLaunchMultiplayer}
            className="min-h-[48px] w-full flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-bold text-slate-900 bg-white/92 hover:bg-white border border-white shadow-[0_10px_28px_rgba(186,230,253,0.34)] rounded-2xl active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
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
