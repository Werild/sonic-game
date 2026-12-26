import { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Pause,
  Volume2,
  VolumeX,
  Zap,
  Sparkles,
  RotateCcw,
  Gamepad2,
  LogOut,
  Star,
  Sun,
  Cloud,
  CloudRain,
  Flag,
  Check,
  Droplets,
  Globe,
  MessageSquare,
  Navigation,
  Palette,
  Send,
  Shield,
  ShoppingBag,
  Swords,
  Trophy,
  Users,
  Video,
  Square,
  X,
} from 'lucide-react';
import { AntiAliasingMode, DialogueEntry, GraphicsQuality, HudSnapshot, WeatherType } from '../game/types';
import { getCharacterAbilityMeta, getCharacterPreset } from '../game/characters';
import { CYBER_STAGES } from '../game/cyberspace';
import { WORLD_ACTIVITY_DEFS } from '../game/worldActivities';
import { Minimap } from './Minimap';
import { MobileControls } from './MobileControls';

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec * 100) % 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function formatShortClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface GameHudProps {
  hud: HudSnapshot;
  quality: GraphicsQuality;
  rtxEnabled: boolean;
  aaMode: AntiAliasingMode;
  muted: boolean;
  touchMode: boolean;
  toast: string | null;
  dialogue: DialogueEntry[] | null;
  dialogueIdx: number;
  onAdvanceDialogue: () => void;
  onPause: () => void;
  onEnterPhotoMode?: () => void;
  isRecording?: boolean;
  recordingSeconds?: number;
  onToggleRecording?: () => void;
  onChangeQuality: (q: GraphicsQuality) => void;
  onToggleRtx: () => void;
  onChangeAaMode: (mode: AntiAliasingMode) => void;
  onToggleMute: () => void;
  onToggleTouchMode: () => void;
  onCycleWeather: () => void;
  onTriggerSuper: () => void;
  onResetPosition: () => void;
  onRestartCyberStage: () => void;
  onExitCyberStage: () => void;
  onTouchAnalog: (x: number, y: number) => void;
  onTouchButton: (
    action: 'jump' | 'boost' | 'attack' | 'cyloop' | 'stomp' | 'interact' | 'super' | 'ability',
    pressed: boolean
  ) => void;
  onTouchCameraSwipe: (dx: number, dy: number) => void;
  onTeleportZone?: (zone: 'kronos' | 'bridge' | 'ares_city') => void;
  onTeleportPlayer?: (playerId: string) => void;
  onSendChat?: (text: string) => void;
  onOpenCustomize?: () => void;
  onTeleportArena?: (withBots?: boolean) => void;
  onExitArena?: () => void;
  onProposeRace?: (stageId: string) => void;
  onToggleRaceReady?: () => void;
  onStartRace?: () => void;
  onCancelRace?: () => void;
  onTeleportWorldEvent?: (eventId: string) => void;
  onOpenShop?: () => void;
  onLaunchAresEvent?: (kind: 'ares_capture' | 'drone_surge' | 'ring_blitz') => void;
  onLaunchActivity?: (kind: string) => void;
  completedActivities?: string[];
}

const PORTRAIT_MAP: Record<string, string> = {
  hero: './src/assets/images/portrait_hero_sonic_1797257659055.jpg',
  tails: './src/assets/images/portrait_fox_tails_1797257660247.jpg',
  sage: './src/assets/images/portrait_cyber_sage_1797257659068.jpg',
};

const STATE_LABELS: Record<HudSnapshot['movementState'], string> = {
  idle: 'Покой',
  run: 'Бег',
  boost: 'Ускорение',
  air: 'Полёт',
  air_boost: 'Воздушный рывок',
  wall_run: 'Бег по стене',
  rail_grind: 'Рельс',
  homing: 'Атака',
  cyloop: 'Циклоп',
  super: 'Супер-форма',
};

const WEATHER_LABELS: Record<WeatherType, string> = {
  clear: 'Закат',
  cloudy: 'Облака',
  rain: 'Гроза',
  starfall: 'Звездопад',
};

const GLASS = 'bg-slate-900/20 backdrop-blur-md border border-white/15';
const GLASS_SOFT = 'bg-slate-950/38 backdrop-blur-lg border border-white/18';
const BTN_MIST = 'bg-white/8 hover:bg-white/16 border border-white/10 hover:border-white/25 text-white/85 hover:text-white transition-colors';
const TX = '[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]';

export function GameHud({
  hud,
  quality,
  rtxEnabled,
  aaMode,
  muted,
  touchMode,
  toast,
  dialogue,
  dialogueIdx,
  onAdvanceDialogue,
  onPause,
  onEnterPhotoMode,
  isRecording = false,
  recordingSeconds = 0,
  onToggleRecording,
  onChangeQuality,
  onToggleRtx,
  onChangeAaMode,
  onToggleMute,
  onToggleTouchMode,
  onCycleWeather,
  onTriggerSuper,
  onResetPosition,
  onRestartCyberStage,
  onExitCyberStage,
  onTouchAnalog,
  onTouchButton,
  onTouchCameraSwipe,
  onTeleportZone,
  onTeleportPlayer,
  onSendChat,
  onOpenCustomize,
  onTeleportArena,
  onExitArena,
  onProposeRace,
  onToggleRaceReady,
  onStartRace,
  onCancelRace,
  onTeleportWorldEvent,
  onOpenShop,
  onLaunchAresEvent,
  onLaunchActivity,
  completedActivities = [],
}: GameHudProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [questsExpanded, setQuestsExpanded] = useState(false);
  const [mpTab, setMpTab] = useState<'none' | 'players' | 'race' | 'chat'>('none');
  const [feedTab, setFeedTab] = useState<'events' | 'missions'>('events');
  const [selectedRaceStage, setSelectedRaceStage] = useState<string>(CYBER_STAGES[0]?.id ?? 'portal_1_1');
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyH') setDockCollapsed((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submitChat = () => {
    const text = chatInput.trim();
    if (!text || !onSendChat) return;
    onSendChat(text);
    setChatInput('');
  };

  const speedPct = Math.min(100, Math.round((hud.speedKmh / hud.maxSpeedKmh) * 100));
  const abilityStaminaPct = Math.max(
    0,
    Math.min(100, Math.round((hud.abilityStamina / Math.max(1, hud.abilityMaxStamina)) * 100))
  );
  const abilityMeta = getCharacterAbilityMeta(hud.characterId);
  const emeraldColors = ['#6ee7b7', '#7dd3fc', '#fde68a', '#d8b4fe', '#93c5fd', '#f1f5f9', '#fda4af'];
  const boostLevel = Math.max(0, Math.min(1, hud.boostIntensity));
  const boostTint = hud.isSuperForm ? 'rgba(253, 230, 138, 0.24)' : 'rgba(186, 230, 253, 0.24)';
  const boostEdge = hud.isSuperForm ? 'rgba(251, 191, 36, 0.14)' : 'rgba(125, 211, 252, 0.14)';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none">
      {/* Airy Speed-Lines & Mach Atmosphere */}
      {boostLevel > 0.08 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none overflow-hidden transition-opacity duration-100"
          style={{ opacity: Math.min(0.85, (boostLevel - 0.08) * 1.05) }}
        >
          <div
            className="absolute inset-[-12%] animate-[spin_2.6s_linear_infinite]"
            style={{
              backgroundImage: `repeating-conic-gradient(from 0deg at 50% 50%, ${boostTint} 0deg 1deg, transparent 1deg 5.6deg)`,
              WebkitMaskImage:
                'radial-gradient(circle at 50% 50%, transparent 0%, transparent 44%, rgba(0,0,0,0.4) 70%, rgba(0,0,0,0.95) 94%)',
              maskImage:
                'radial-gradient(circle at 50% 50%, transparent 0%, transparent 44%, rgba(0,0,0,0.4) 70%, rgba(0,0,0,0.95) 94%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 50%, transparent 52%, ${boostEdge} 88%, rgba(15, 23, 42, 0.24) 100%)`,
            }}
          />
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-transform duration-75"
            style={{
              width: `${58 + boostLevel * 22}vmin`,
              height: `${58 + boostLevel * 22}vmin`,
              borderColor: hud.isSuperForm ? 'rgba(254, 240, 138, 0.22)' : 'rgba(224, 242, 254, 0.22)',
            }}
          />
        </div>
      )}

      {/* Multi-Touch Virtual Joystick & Action Buttons when Touch Mode is active */}
      {touchMode && !dialogue && (
        <MobileControls
          hud={hud}
          onAnalogMove={onTouchAnalog}
          onButtonState={onTouchButton}
          onCameraSwipe={onTouchCameraSwipe}
        />
      )}

      {/* Homing Attack Target Reticle */}
      {hud.homingScreenPos.visible && (
        <div
          className="fixed -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center gap-1 z-20"
          style={{ left: hud.homingScreenPos.x, top: hud.homingScreenPos.y }}
        >
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-[1.5px] border-sky-200/85 flex items-center justify-center bg-sky-200/8 backdrop-blur-[2px]">
            <div className="w-2 h-2 bg-amber-200 rotate-45" />
          </div>
          <span className={`px-2 py-0.5 text-[10px] font-medium bg-slate-900/35 backdrop-blur-sm text-sky-100 rounded-md border border-white/15 whitespace-nowrap ${TX}`}>
            {hud.homingScreenPos.label}
          </span>
        </div>
      )}

      {/* Compact Airy Top HUD Row */}
      <div
        className="relative z-20 flex items-start justify-between p-2.5 sm:p-4 gap-2 sm:gap-3"
        style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top, 0px))' }}
      >
        {/* Top-Left: Counters & Quiet Hub */}
        <div className="space-y-1.5 max-w-[56vw] sm:max-w-[340px] pointer-events-auto">
          <div className={`flex items-center gap-3 sm:gap-4 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl ${GLASS} ${TX}`}>
            <div className="flex items-center gap-2">
              <div>
                <div className="text-[10px] text-white/60 font-medium leading-none mb-0.5">Кольца</div>
                <div className="font-display text-lg sm:text-xl font-semibold text-amber-200 tabular-nums leading-none">
                  {hud.rings}
                </div>
              </div>
              {onOpenShop && (
                <button
                  type="button"
                  onClick={onOpenShop}
                  title="Магазин колец"
                  aria-label="Открыть магазин колец"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-300/18 hover:bg-amber-300/30 border border-amber-200/30 text-[10px] font-semibold text-amber-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3 h-3 shrink-0" />
                  <span className="hidden sm:inline">Магазин</span>
                </button>
              )}
            </div>
            <div className="h-5 w-px bg-white/15" />
            <div className="hidden xs:block sm:block">
              <div className="text-[10px] text-white/60 font-medium leading-none mb-0.5">Токены</div>
              <div className="font-display text-base sm:text-lg font-semibold text-sky-100/95 tabular-nums leading-none">
                {hud.memoryTokens}/{hud.totalTokens}
              </div>
            </div>
            <div className="hidden sm:block h-5 w-px bg-white/15" />
            <div>
              <div className="text-[10px] text-white/60 font-medium leading-none mb-1">Изумруды</div>
              <div className="flex items-center gap-1">
                {emeraldColors.map((col, idx) => (
                  <div
                    key={col}
                    className="w-2 h-2 sm:w-2.5 sm:h-2.5 rotate-45 border border-white/25 transition-colors"
                    style={{
                      backgroundColor: idx < hud.emeralds ? col : 'rgba(255,255,255,0.1)',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Story Quest Banner OR Cyber Space Red Star Rings OR Multiplayer Combined Hub */}
          {hud.multiplayer.active ? (
            <div className={`px-2.5 sm:px-3 py-2 rounded-2xl ${GLASS} space-y-1.5 ${TX}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      hud.multiplayer.connected ? 'bg-emerald-300' : 'bg-amber-200 animate-pulse'
                    }`}
                  />
                  <Globe className="w-3 h-3 text-sky-200/80 shrink-0" />
                  <span className="text-[11px] font-medium text-white/90 truncate">
                    {hud.multiplayer.roomId}
                  </span>
                </div>
                <span className="text-[10px] font-medium text-emerald-200/90 tabular-nums whitespace-nowrap">
                  {1 + hud.multiplayer.players.length} в мире
                </span>
              </div>

              {/* Zone Quick-Travel */}
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'kronos', label: 'Кронос' },
                    { id: 'bridge', label: 'Мост' },
                    { id: 'ares_city', label: 'Арес' },
                  ] as const
                ).map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => onTeleportZone?.(z.id)}
                    className={`min-h-[30px] px-1.5 py-0.5 rounded-lg text-[10px] font-medium whitespace-nowrap cursor-pointer ${BTN_MIST}`}
                  >
                    {z.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onTeleportArena?.(false)}
                  className={`min-h-[30px] px-1.5 py-0.5 rounded-lg border text-[10px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    hud.skyBrawl.active
                      ? 'bg-rose-300/22 border-rose-200/40 text-rose-100'
                      : 'bg-white/8 hover:bg-rose-300/18 border-white/10 hover:border-rose-200/35 text-rose-100/90'
                  }`}
                >
                  Арена
                </button>
              </div>

              {/* Ares City Event Triggers */}
              {onLaunchAresEvent && (
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => onLaunchAresEvent('ares_capture')}
                    className="min-h-[28px] px-1 py-0.5 rounded-lg bg-pink-300/14 hover:bg-pink-300/26 border border-pink-200/25 text-[10px] font-medium text-pink-100 whitespace-nowrap truncate cursor-pointer transition-colors"
                  >
                    <span className="sm:hidden">Захват</span>
                    <span className="hidden sm:inline">Захват Ареса</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchAresEvent('drone_surge')}
                    className="min-h-[28px] px-1 py-0.5 rounded-lg bg-orange-300/14 hover:bg-orange-300/26 border border-orange-200/25 text-[10px] font-medium text-orange-100 whitespace-nowrap truncate cursor-pointer transition-colors"
                  >
                    <span className="sm:hidden">Дроны</span>
                    <span className="hidden sm:inline">Дроны Ареса</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchAresEvent('ring_blitz')}
                    className="min-h-[28px] px-1 py-0.5 rounded-lg bg-cyan-300/14 hover:bg-cyan-300/26 border border-cyan-200/25 text-[10px] font-medium text-cyan-100 whitespace-nowrap truncate cursor-pointer transition-colors"
                  >
                    <span className="sm:hidden">Блиц</span>
                    <span className="hidden sm:inline">Блиц колец</span>
                  </button>
                </div>
              )}

              {/* Collapsible Controls: Players / Races / Chat / Customize */}
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => setMpTab((t) => (t === 'players' ? 'none' : 'players'))}
                  className={`min-h-[32px] flex items-center justify-center gap-1 px-1 rounded-lg border text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mpTab === 'players'
                      ? 'bg-sky-200/22 border-sky-200/40 text-sky-100'
                      : 'bg-white/6 border-white/10 text-white/75 hover:text-white hover:bg-white/14'
                  }`}
                >
                  <Users className="w-3 h-3 shrink-0" />
                  <span className="truncate">Игроки</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMpTab((t) => (t === 'race' ? 'none' : 'race'))}
                  className={`min-h-[32px] flex items-center justify-center gap-1 px-1 rounded-lg border text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mpTab === 'race' || hud.cyberRace.status !== 'idle'
                      ? 'bg-amber-200/22 border-amber-200/40 text-amber-100'
                      : 'bg-white/6 border-white/10 text-white/75 hover:text-white hover:bg-white/14'
                  }`}
                >
                  <Trophy className="w-3 h-3 shrink-0" />
                  <span className="truncate">Гонки</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMpTab((t) => (t === 'chat' ? 'none' : 'chat'))}
                  className={`min-h-[32px] flex items-center justify-center gap-1 px-1 rounded-lg border text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mpTab === 'chat'
                      ? 'bg-sky-200/22 border-sky-200/40 text-sky-100'
                      : 'bg-white/6 border-white/10 text-white/75 hover:text-white hover:bg-white/14'
                  }`}
                >
                  <MessageSquare className="w-3 h-3 shrink-0" />
                  <span className="truncate">Чат</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCustomize?.()}
                  className="min-h-[32px] flex items-center justify-center gap-1 px-1 rounded-lg bg-white/6 hover:bg-emerald-200/18 border border-white/10 hover:border-emerald-200/35 text-[10px] font-medium text-emerald-100/90 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-3 h-3 shrink-0" />
                  <span className="truncate">Стиль</span>
                </button>
              </div>

              {mpTab === 'players' && (
                <div className="pt-1.5 border-t border-white/12 space-y-1 max-h-36 overflow-y-auto">
                  {hud.multiplayer.players.length === 0 ? (
                    <div className="text-[11px] text-white/65 py-0.5 leading-snug">
                      Других игроков пока нет. Поделись кодом «{hud.multiplayer.roomId}» с другом (на Яндекс Играх во второй вкладке нужен режим инкогнито или другой аккаунт).
                    </div>
                  ) : (
                    hud.multiplayer.players.map((pl) => {
                      const zLabel =
                        pl.zone === 'sky_arena'
                          ? 'Арена'
                          : pl.zone === 'ares_city'
                          ? 'Арес'
                          : pl.zone === 'bridge'
                          ? 'Мост'
                          : 'Кронос';
                      return (
                        <div
                          key={pl.id}
                          className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-white/8 last:border-b-0"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: pl.primaryColor }}
                            />
                            <span className="font-medium text-white/95 truncate">{pl.name}</span>
                            <span className="text-white/55 truncate text-[10px]">
                              {getCharacterPreset(pl.characterId).name} · {zLabel}
                              {pl.zone === 'sky_arena' && typeof pl.brawlHp === 'number' ? ` · ${pl.brawlHp}HP` : ''}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onTeleportPlayer?.(pl.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-200/18 hover:bg-sky-200/28 border border-sky-200/30 text-[10px] font-medium text-sky-100 shrink-0 cursor-pointer whitespace-nowrap"
                            title="Телепортироваться к игроку"
                          >
                            <Navigation className="w-2.5 h-2.5" />
                            <span>К нему</span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {mpTab === 'race' && (
                <div className="pt-1.5 border-t border-white/12 space-y-2">
                  {hud.cyberRace.status === 'idle' ? (
                    <>
                      <div className="text-[11px] text-white/75">
                        Выбери уровень (старт при <span className="text-amber-200 font-semibold">2+ готовых</span>):
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={selectedRaceStage}
                          onChange={(e) => setSelectedRaceStage(e.target.value)}
                          className="flex-1 min-w-0 min-h-[34px] px-2 rounded-lg bg-slate-950/35 border border-white/15 text-[11px] text-white/95 focus:border-amber-200/60 focus:outline-none"
                        >
                          {CYBER_STAGES.map((st) => (
                            <option key={st.id} value={st.id} className="bg-slate-900 text-white">
                              {st.code} · {st.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => onProposeRace?.(selectedRaceStage)}
                          className="min-h-[34px] px-3 rounded-lg bg-amber-200/85 hover:bg-amber-200 text-slate-900 text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                        >
                          Собрать
                        </button>
                      </div>
                    </>
                  ) : (
                    (() => {
                      const selfParticipant = hud.cyberRace.participants.find(
                        (p) => p.id === hud.multiplayer.selfId
                      );
                      const readyCount = hud.cyberRace.participants.filter((p) => p.ready).length;
                      const isLobby = hud.cyberRace.status === 'lobby';
                      return (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-[11px] font-medium text-amber-200 truncate">
                              {hud.cyberRace.stageCode} · {hud.cyberRace.stageTitle}
                            </div>
                            <span className="text-[10px] font-medium text-amber-100/90 whitespace-nowrap tabular-nums">
                              {hud.cyberRace.status === 'countdown'
                                ? `Старт: ${hud.cyberRace.countdown}с`
                                : hud.cyberRace.status === 'racing'
                                ? 'Заезд идёт'
                                : hud.cyberRace.status === 'finished'
                                ? 'Финиш'
                                : `Готовы ${readyCount}/2+`}
                            </span>
                          </div>

                          <div className="max-h-24 overflow-y-auto divide-y divide-white/8">
                            {hud.cyberRace.participants.map((p, idx) => (
                              <div
                                key={p.id}
                                className="flex items-center justify-between gap-2 text-[11px] py-1"
                              >
                                <span className="truncate text-white/90 font-medium">
                                  {idx + 1}. {p.name}{' '}
                                  <span className="text-white/50 text-[10px]">
                                    {getCharacterPreset(p.characterId).name}
                                  </span>
                                </span>
                                <span
                                  className={`text-[10px] font-medium shrink-0 tabular-nums ${
                                    p.finishedTime !== null
                                      ? 'text-sky-200'
                                      : p.ready
                                      ? 'text-emerald-200'
                                      : 'text-white/50'
                                  }`}
                                >
                                  {p.finishedTime !== null
                                    ? formatTimer(p.finishedTime)
                                    : p.ready
                                    ? 'Готов'
                                    : 'Ждёт'}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-3 gap-1">
                            <button
                              type="button"
                              disabled={!isLobby}
                              onClick={() => onToggleRaceReady?.()}
                              className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                                selfParticipant?.ready
                                  ? 'bg-emerald-300/22 border-emerald-200/40 text-emerald-100'
                                  : 'bg-white/8 hover:bg-emerald-300/18 border-white/12 text-white/90'
                              }`}
                            >
                              {selfParticipant?.ready ? 'Не готов' : 'Готов'}
                            </button>
                            <button
                              type="button"
                              disabled={!isLobby || readyCount < 2}
                              onClick={() => onStartRace?.()}
                              className="min-h-[34px] px-2 rounded-lg bg-amber-200/85 hover:bg-amber-200 disabled:bg-white/10 disabled:text-white/35 text-slate-900 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              title={readyCount < 2 ? 'Нужно минимум 2 готовых игрока' : 'Запустить гонку'}
                            >
                              Старт ({readyCount}/2)
                            </button>
                            <button
                              type="button"
                              onClick={() => onCancelRace?.()}
                              className="min-h-[34px] px-2 rounded-lg bg-white/8 hover:bg-rose-300/20 border border-rose-200/25 text-rose-100 text-[11px] font-medium cursor-pointer whitespace-nowrap"
                            >
                              Отмена
                            </button>
                          </div>
                        </div>
                      );
                    })()
                  )}
                </div>
              )}

              {mpTab === 'chat' && (
                <div className="pt-1.5 border-t border-white/12 space-y-1.5">
                  <div className="max-h-28 overflow-y-auto space-y-1 text-[11px]">
                    {hud.multiplayer.chat.length === 0 ? (
                      <div className="text-white/60">Чат пуст. Напиши сообщение или выбери фразу.</div>
                    ) : (
                      hud.multiplayer.chat.slice(-8).map((m) => (
                        <div key={m.id} className="leading-snug break-words">
                          <span className="font-semibold text-sky-200">{m.playerName}: </span>
                          <span className="text-white/90">{m.text}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {['На Небесную Арену!', 'Го в гонку 1-1!', 'В Город Арес!'].map((phrase) => (
                      <button
                        key={phrase}
                        type="button"
                        onClick={() => onSendChat?.(phrase)}
                        className="px-2 py-0.5 rounded-lg bg-white/8 hover:bg-white/16 border border-white/10 text-[10px] text-white/80 cursor-pointer whitespace-nowrap"
                      >
                        {phrase}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      maxLength={140}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          submitChat();
                        }
                      }}
                      placeholder="Сообщение..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-950/30 border border-white/15 focus:border-sky-200/60 focus:outline-none text-xs text-white placeholder:text-white/45"
                    />
                    <button
                      type="button"
                      onClick={submitChat}
                      className="min-h-[30px] min-w-[32px] flex items-center justify-center rounded-lg bg-sky-200/85 hover:bg-sky-200 text-slate-900 cursor-pointer"
                      aria-label="Отправить"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : hud.cyberStage ? (
            <div className={`px-3 py-2 rounded-2xl ${GLASS} space-y-1 ${TX}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-medium text-sky-200 shrink-0">
                    {hud.cyberStage.in2DMode ? '2D' : hud.cyberStage.projection === 'hybrid' ? '3D+2D' : '3D'}
                  </span>
                  <span className="text-white/35 text-[10px]">·</span>
                  <span className="text-[11px] sm:text-xs font-medium text-white/95 truncate">
                    {hud.cyberStage.code}: {hud.cyberStage.title}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-rose-200 tabular-nums whitespace-nowrap">
                  {hud.cyberStage.redRings}/{hud.cyberStage.totalRedRings}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {Array.from({ length: hud.cyberStage.totalRedRings }).map((_, idx) => (
                  <Star
                    key={idx}
                    className={`w-3.5 h-3.5 ${
                      idx < (hud.cyberStage?.redRings ?? 0)
                        ? 'text-rose-200 fill-rose-300/85'
                        : 'text-white/25'
                    }`}
                  />
                ))}
                <span className="hidden sm:inline text-[10px] text-white/60 ml-1 whitespace-nowrap">
                  S: &ge;{hud.cyberStage.sRankMinRedRings} · [R] Рестарт
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className={`hidden sm:block px-3.5 py-2 rounded-2xl ${GLASS} space-y-1.5 ${TX}`}>
                <div className="space-y-0.5">
                  <div className="text-[11px] font-medium text-sky-100/95">{hud.chapterTitle}</div>
                  <div className="text-[11px] text-white/78 leading-snug">{hud.chapterObjective}</div>
                </div>
                {(() => {
                  const nextMission = hud.emeraldMissions.find((m) => !m.completed);
                  if (!nextMission) return null;
                  return (
                    <div className="pt-1.5 border-t border-white/12 flex items-start gap-2">
                      <span
                        className="mt-1 w-2 h-2 rotate-45 border border-white/35 shrink-0"
                        style={{ backgroundColor: nextMission.emeraldColor }}
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] font-medium text-amber-100/95 truncate">
                          Изумруд ({hud.emeralds}/7) · {nextMission.name}
                        </div>
                        <div className="text-[10px] text-white/65 leading-snug">
                          {nextMission.hint}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
              <div className={`sm:hidden px-2.5 py-1 rounded-xl ${GLASS} text-[10px] text-sky-100 truncate ${TX}`}>
                {hud.chapterObjective}
              </div>

              {hud.worldQuests.length > 0 && (
                <div className={`hidden sm:block rounded-2xl ${GLASS} overflow-hidden ${TX}`}>
                  <button
                    type="button"
                    onClick={() => setQuestsExpanded((v) => !v)}
                    className="w-full px-3.5 py-1.5 flex items-center justify-between gap-2 text-left hover:bg-white/8 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-100/90">
                      <Flag className="w-3 h-3" />
                      <span>Задания мира</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-[10px] font-medium text-white/65 tabular-nums">
                      <span>
                        {hud.worldQuests.filter((q) => q.completed).length}/{hud.worldQuests.length}
                      </span>
                      {questsExpanded ? (
                        <ChevronUp className="w-3 h-3 opacity-75" />
                      ) : (
                        <ChevronDown className="w-3 h-3 opacity-75" />
                      )}
                    </span>
                  </button>
                  {questsExpanded && (
                    <div className="px-3.5 pb-2 pt-1 border-t border-white/10 space-y-1.5">
                      {hud.worldQuests.map((q) => (
                        <div key={q.id} className="flex items-start justify-between gap-2 text-[11px]">
                          <div className="flex items-start gap-2 min-w-0">
                            <span
                              className={`mt-0.5 w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                                q.completed
                                  ? 'bg-emerald-300/25 border-emerald-200/45 text-emerald-100'
                                  : 'bg-white/6 border-white/25 text-transparent'
                              }`}
                            >
                              <Check className="w-2.5 h-2.5" />
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`font-medium truncate ${
                                  q.completed ? 'text-emerald-100/80 line-through' : 'text-white/90'
                                }`}
                              >
                                {q.title}
                              </div>
                              {!q.completed && (
                                <div className="text-[10px] text-white/60 leading-tight">{q.description}</div>
                              )}
                            </div>
                          </div>
                          <span
                            className={`font-display text-[11px] font-medium tabular-nums shrink-0 ${
                              q.completed ? 'text-emerald-200' : 'text-sky-200'
                            }`}
                          >
                            {q.current}/{q.target}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Tabbed Missions & Live World Events Menu */}
          {!hud.cyberStage && (hud.worldEvents.length > 0 || hud.multiplayer.active) && (
            <div className={`hidden sm:block pointer-events-auto px-3 py-2 rounded-2xl ${GLASS} space-y-1.5 ${TX}`}>
              <div className="flex items-center gap-1 bg-white/6 p-0.5 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setFeedTab('events')}
                  className={`flex-1 flex items-center justify-center gap-1 min-h-[24px] px-2 rounded-lg text-[10px] font-medium transition-colors cursor-pointer ${
                    feedTab === 'events'
                      ? 'bg-amber-200/24 text-amber-100 border border-amber-200/35'
                      : 'text-white/65 hover:text-white border border-transparent'
                  }`}
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>События</span>
                  {hud.worldEvents.length > 0 && (
                    <span className="text-[9px] opacity-80 tabular-nums">{hud.worldEvents.length}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFeedTab('missions')}
                  className={`flex-1 flex items-center justify-center gap-1 min-h-[24px] px-2 rounded-lg text-[10px] font-medium transition-colors cursor-pointer ${
                    feedTab === 'missions'
                      ? 'bg-sky-200/24 text-sky-100 border border-sky-200/35'
                      : 'text-white/65 hover:text-white border border-transparent'
                  }`}
                >
                  <Flag className="w-3 h-3 shrink-0" />
                  <span>Миссии</span>
                  <span className="text-[9px] opacity-80 tabular-nums">
                    {completedActivities.length}/{WORLD_ACTIVITY_DEFS.length}
                  </span>
                </button>
              </div>

              {feedTab === 'events' ? (
                <div className="divide-y divide-white/10 max-h-56 overflow-y-auto pr-0.5">
                  {hud.worldEvents.length === 0 ? (
                    <div className="text-[10.5px] text-white/60 py-1.5 leading-snug">
                      Сейчас нет активных событий — открой вкладку «Миссии», чтобы запустить любое задание вручную.
                    </div>
                  ) : (
                    hud.worldEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => onTeleportWorldEvent?.(ev.id)}
                        className="w-full flex items-center justify-between gap-2 py-1 hover:bg-white/8 rounded-lg px-1 -mx-1 text-left transition-colors cursor-pointer"
                        title={ev.description}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium text-white/92 truncate">{ev.title}</div>
                          <div className="text-[10px] text-white/60 truncate">{ev.description}</div>
                          {ev.rewardLabel && (
                            <div className="text-[9px] font-medium text-amber-200/85 truncate">
                              🎁 {ev.rewardLabel}
                            </div>
                          )}
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <div className="text-[10px] font-medium text-amber-200">
                            {ev.progress}/{ev.target}
                          </div>
                          <div className="text-[9px] text-white/55">
                            {Math.max(0, Math.ceil(ev.timeLeft))}с
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              ) : (
                <div className="divide-y divide-white/10 max-h-60 overflow-y-auto pr-0.5">
                  {WORLD_ACTIVITY_DEFS.map((mission) => {
                    const done = completedActivities.includes(mission.id);
                    const liveEv = hud.worldEvents.find((e) => e.kind === mission.id);
                    const regionTag =
                      mission.region === 'ares' ? 'Арес' : mission.region === 'bridge' ? 'Мост' : 'Кронос';
                    return (
                      <button
                        key={mission.id}
                        type="button"
                        onClick={() => onLaunchActivity?.(mission.id)}
                        className="w-full flex items-center justify-between gap-2 py-1.5 hover:bg-white/8 rounded-lg px-1 -mx-1 text-left transition-colors cursor-pointer"
                        title={mission.description}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: mission.color }}
                            />
                            <span className="text-[11px] font-medium text-white/92 truncate">
                              {mission.title}
                            </span>
                          </div>
                          <div className="text-[10px] text-white/60 truncate">{mission.description}</div>
                          <div className="text-[9px] font-medium text-amber-200/85 truncate">
                            🎁 {mission.reward.summary}
                          </div>
                        </div>
                        <div className="text-right shrink-0 tabular-nums space-y-0.5">
                          <div className="text-[9px] text-white/60 font-medium">{regionTag}</div>
                          {done ? (
                            <div className="inline-flex items-center gap-0.5 text-[9.5px] font-medium text-emerald-200">
                              <Check className="w-2.5 h-2.5" />
                              <span>Готово</span>
                            </div>
                          ) : liveEv ? (
                            <div className="text-[9.5px] font-medium text-amber-200">
                              {liveEv.progress}/{liveEv.target}
                            </div>
                          ) : (
                            <div className="text-[9.5px] font-medium text-sky-200">Старт →</div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Center: Cyber Space Timer / Race Countdown / Sky Brawl / Boss Bar / Oxygen */}
        {hud.cyberStage ? (
          <div className={`pointer-events-auto flex flex-col gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-2xl min-w-[210px] sm:min-w-[260px] ${GLASS} ${TX}`}>
            <div className="flex items-center justify-between gap-2 sm:gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-display text-sm font-bold border shrink-0 ${
                    hud.cyberStage.paceRank === 'S'
                      ? 'bg-amber-300/25 border-amber-200/60 text-amber-200'
                      : hud.cyberStage.paceRank === 'A'
                      ? 'bg-sky-300/22 border-sky-200/50 text-sky-100'
                      : hud.cyberStage.paceRank === 'B'
                      ? 'bg-emerald-300/20 border-emerald-200/45 text-emerald-100'
                      : 'bg-white/10 border-white/20 text-white/75'
                  }`}
                  title="Текущий темп на ранг"
                >
                  {hud.cyberStage.paceRank}
                </span>
                <div className="min-w-0">
                  <div className="font-display text-base sm:text-xl font-semibold text-white/95 tabular-nums leading-none">
                    {formatTimer(hud.cyberStage.time)}
                  </div>
                  <div className="text-[10px] text-amber-100/85 font-medium tabular-nums mt-0.5 whitespace-nowrap">
                    S &lt; {formatTimer(hud.cyberStage.sRankTime)} · ☆{hud.cyberStage.redRings}/{hud.cyberStage.totalRedRings}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onRestartCyberStage}
                  className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl cursor-pointer ${BTN_MIST}`}
                  title="Начать уровень заново [R]"
                  aria-label="Заново"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onExitCyberStage}
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-white/8 hover:bg-rose-300/22 border border-white/10 hover:border-rose-200/35 text-white/85 hover:text-rose-100 transition-colors cursor-pointer"
                  title="Вернуться на остров Кронос"
                  aria-label="Выйти"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Live Progress Bar to Goal Ring */}
            <div className="space-y-0.5">
              <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-200 transition-all duration-150"
                  style={{ width: `${hud.cyberStage.progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[9px] text-white/75 tabular-nums">
                <span>
                  {hud.cyberStage.code} · {hud.cyberStage.progressPct}%
                  {hud.cyberStage.in2DMode ? ' · 2D' : ' · 3D'}
                </span>
                <span>До финиша: {hud.cyberStage.remainingDist}м</span>
              </div>
            </div>

            {hud.multiplayer.active && hud.cyberRace.status === 'racing' && (
              <div className="text-[10px] text-emerald-200 font-medium text-center whitespace-nowrap tabular-nums pt-0.5 border-t border-white/10">
                Гонка {hud.cyberRace.stageCode} · Финиш:{' '}
                {hud.cyberRace.participants.filter((p) => p.finishedTime !== null).length}/
                {hud.cyberRace.participants.length}
              </div>
            )}
          </div>
        ) : hud.multiplayer.active && hud.cyberRace.status === 'countdown' ? (
          <div className={`pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-2xl ${GLASS_SOFT} ${TX}`}>
            <Trophy className="w-4 h-4 text-amber-200 shrink-0" />
            <div className="text-center">
              <div className="text-[11px] font-medium text-amber-100/90">
                Кибер-гонка {hud.cyberRace.stageCode} · {hud.cyberRace.stageTitle}
              </div>
              <div className="font-display text-lg sm:text-xl font-semibold text-white tabular-nums">
                Старт через {hud.cyberRace.countdown}…
              </div>
            </div>
          </div>
        ) : hud.skyBrawl.active ? (
          <div className={`pointer-events-auto flex flex-col gap-1.5 px-3.5 py-2 rounded-2xl ${GLASS} min-w-[220px] sm:min-w-[280px] ${TX}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-100">
                <Swords className="w-3.5 h-3.5 text-rose-200" />
                <span>Небесный Колизей</span>
              </span>
              <span className="text-[10px] font-medium text-white/80 tabular-nums">
                {formatShortClock(hud.skyBrawl.roundTimeLeft)} · K/D {hud.skyBrawl.kills}/{hud.skyBrawl.deaths}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-white/70">Здоровье</span>
                <span className="text-rose-100 font-medium tabular-nums">
                  {hud.skyBrawl.selfHp}/{hud.skyBrawl.selfMaxHp}
                </span>
              </div>
              <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-300 to-amber-200 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.skyBrawl.selfHp / Math.max(1, hud.skyBrawl.selfMaxHp)) * 100))}%`,
                  }}
                />
              </div>
            </div>

            {hud.skyBrawl.lastKoText && (
              <div className="text-[10px] font-medium text-amber-100 text-center truncate">
                {hud.skyBrawl.lastKoText}
              </div>
            )}

            {hud.skyBrawl.leaderboard.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-white/75 tabular-nums">
                {hud.skyBrawl.leaderboard.slice(0, 3).map((entry) => (
                  <span key={entry.id}>
                    {entry.name}: {entry.kills} KO
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => onTeleportArena?.(true)}
                className="min-h-[30px] px-2 py-0.5 rounded-lg bg-rose-300/18 hover:bg-rose-300/28 border border-rose-200/30 text-[10px] font-medium text-rose-100 cursor-pointer whitespace-nowrap"
              >
                Боты AI ({hud.skyBrawl.botsRemaining})
              </button>
              <button
                type="button"
                onClick={() => onExitArena?.()}
                className={`min-h-[30px] flex items-center justify-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-medium cursor-pointer whitespace-nowrap ${BTN_MIST}`}
              >
                <X className="w-3 h-3" />
                <span>Спуститься</span>
              </button>
            </div>
          </div>
        ) : hud.bossActive ? (
          <div className={`hidden lg:flex flex-col items-center gap-1.5 px-5 py-2 rounded-2xl ${GLASS} min-w-[360px] ${TX}`}>
            <div className="flex w-full items-center justify-between gap-3 text-xs font-medium text-rose-100">
              <span>{hud.bossName}</span>
              <span className="tabular-nums text-white/85">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all origin-left ${
                  hud.bossShielded ? 'bg-violet-300/90' : 'bg-rose-300/95'
                }`}
                style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
              />
            </div>
            <div className="w-full flex items-center justify-between text-[10px] font-medium">
              <span className={hud.bossShielded ? 'text-violet-100/90' : 'text-amber-100/90'}>
                {hud.bossShielded
                  ? 'Барьер активен: атакуй в Супер-Форме [T]'
                  : 'Щит разрушен — уязвим для Супер-ударов'}
              </span>
              <span className="text-white/60">Фаза {hud.bossPhase}</span>
            </div>
          </div>
        ) : hud.activeRace ? (
          <div className={`flex items-center gap-3 px-4 py-2 rounded-2xl ${GLASS} ${TX}`}>
            <Flag className="w-4 h-4 text-amber-200 shrink-0" />
            <div className="text-center">
              <div className="text-[10px] font-medium text-amber-100/90 whitespace-nowrap">
                {hud.activeRace.title} · Врата {hud.activeRace.checkpoint}/{hud.activeRace.total}
              </div>
              <div className="font-display text-lg sm:text-xl font-semibold text-white tabular-nums leading-tight">
                {hud.activeRace.timeLeft.toFixed(1)}с
              </div>
            </div>
          </div>
        ) : (hud.isInWater || hud.waterBreath < hud.maxWaterBreath - 0.15) ? (
          <div className={`flex flex-col items-center gap-1.5 px-4 py-2 rounded-2xl ${GLASS} min-w-[190px] sm:min-w-[240px] ${TX}`}>
            <div className="flex w-full items-center justify-between gap-2 text-[11px] font-medium">
              <span className="flex items-center gap-1.5 text-sky-100">
                <Droplets className="w-3.5 h-3.5 text-sky-200" />
                <span>{hud.waterBreath < 4.5 ? 'Мало воздуха' : 'Кислород'}</span>
              </span>
              <span className={`tabular-nums ${hud.waterBreath < 4.5 ? 'text-rose-200' : 'text-sky-100'}`}>
                {hud.waterBreath.toFixed(1)}с
              </span>
            </div>
            <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  hud.waterBreath < 4.5 ? 'bg-rose-300' : 'bg-sky-200'
                }`}
                style={{ width: `${Math.max(0, (hud.waterBreath / hud.maxWaterBreath) * 100)}%` }}
              />
            </div>
          </div>
        ) : null}

        {/* Top-Right: Speedometer, Boost Gauges & Pause */}
        <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
          <div className={`flex items-center gap-2.5 sm:gap-3.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl ${GLASS} ${TX}`}>
            <div className="text-right">
              <div className="hidden sm:block text-[10px] font-medium text-white/60 whitespace-nowrap">
                {hud.biomeName} · {!hud.cyberStage ? `${WEATHER_LABELS[hud.weather]} · ` : ''}
                {hud.fps} FPS
              </div>
              <div className="flex items-baseline justify-end gap-1">
                <span
                  className={`font-display text-xl sm:text-2xl font-semibold tabular-nums leading-none ${
                    hud.isSuperForm
                      ? 'text-amber-200'
                      : hud.isWallRunning
                      ? 'text-emerald-200'
                      : hud.isBoosting
                      ? 'text-sky-200'
                      : 'text-white/95'
                  }`}
                >
                  {hud.speedKmh}
                </span>
                <span className="text-[10px] text-white/60 font-medium">км/ч</span>
              </div>
              <div className="text-[10px] font-medium text-sky-100/80 mt-0.5 whitespace-nowrap leading-none">
                {STATE_LABELS[hud.movementState]}
              </div>
            </div>

            {onToggleRecording && (
              <button
                type="button"
                onClick={onToggleRecording}
                title={isRecording ? 'Остановить запись Full HD [F9]' : 'Запись геймплея Full HD 1920×1080 [F9]'}
                aria-label={isRecording ? 'Остановить запись' : 'Запись геймплея'}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl active:scale-95 transition-all cursor-pointer whitespace-nowrap ${
                  isRecording
                    ? 'px-2.5 bg-rose-500/28 hover:bg-rose-500/40 border border-rose-300/60 text-rose-50'
                    : `min-w-[40px] ${BTN_MIST}`
                }`}
              >
                {isRecording ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse shrink-0" />
                    <span className="text-[11px] font-semibold tabular-nums">
                      {formatShortClock(recordingSeconds)}
                    </span>
                    <Square className="w-3 h-3 fill-current shrink-0" />
                  </>
                ) : (
                  <Video className="w-4 h-4" />
                )}
              </button>
            )}

            {onEnterPhotoMode && (
              <button
                type="button"
                onClick={onEnterPhotoMode}
                title="Фоторежим 1920×1080 [P]"
                aria-label="Фоторежим"
                className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl active:scale-95 transition-all cursor-pointer ${BTN_MIST}`}
              >
                <Camera className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onPause}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl active:scale-95 transition-all cursor-pointer ${BTN_MIST}`}
              aria-label="Пауза"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Slim Frosted Boost & Ability Gauges */}
          <div className={`w-36 sm:w-52 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl ${GLASS} space-y-1.5 ${TX}`}>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-white/75">
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-sky-200/90" />
                  <span className="hidden sm:inline">Энергия рывка</span>
                  <span className="sm:hidden">Рывок</span>
                </span>
                <span className="tabular-nums font-medium text-white/90">{hud.boostEnergy}%</span>
              </div>
              <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.isSuperForm ? 'bg-amber-200' : 'bg-sky-200'
                  }`}
                  style={{ width: `${hud.boostEnergy}%` }}
                />
              </div>
              <div className="hidden sm:block w-full h-[3px] bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-200/85 transition-all duration-75"
                  style={{ width: `${speedPct}%` }}
                />
              </div>
            </div>

            <div className="pt-1 border-t border-white/10 space-y-1">
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="flex items-center gap-1 min-w-0 truncate font-medium text-white/80">
                  <Shield className="w-3 h-3 shrink-0 opacity-85" style={{ color: abilityMeta.color }} />
                  <span className="truncate">{hud.abilityLabel}</span>
                </span>
                <span
                  className={`tabular-nums font-medium shrink-0 ${
                    hud.parryActive
                      ? 'text-rose-200'
                      : hud.abilityFatigued
                      ? 'text-rose-200 animate-pulse'
                      : hud.abilityCooldown > 0.05
                      ? 'text-amber-200'
                      : 'text-emerald-200'
                  }`}
                >
                  {hud.parryActive
                    ? 'Щит'
                    : hud.abilityFatigued
                    ? 'Устал'
                    : hud.abilityCooldown > 0.05
                    ? `${hud.abilityCooldown.toFixed(1)}с`
                    : `${abilityStaminaPct}%`}
                </span>
              </div>
              <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.parryActive
                      ? 'bg-rose-200'
                      : hud.abilityFatigued
                      ? 'bg-rose-300'
                      : hud.abilityActive
                      ? 'bg-amber-200'
                      : 'bg-emerald-200/90'
                  }`}
                  style={{ width: `${abilityStaminaPct}%` }}
                />
              </div>
              <div className="hidden sm:block text-[9px] text-white/55 truncate">
                {hud.abilityHint}
              </div>
            </div>
          </div>

          {hud.parryActive && (
            <div className={`px-2.5 py-0.5 rounded-lg bg-rose-300/28 backdrop-blur-md border border-rose-200/40 text-rose-50 font-display text-[11px] font-semibold ${TX}`}>
              Парирование активно
            </div>
          )}

          {hud.comboCount > 1 && (
            <div className={`px-2.5 py-0.5 rounded-lg bg-amber-200/28 backdrop-blur-md border border-amber-100/40 text-amber-50 font-display text-[11px] font-semibold tabular-nums ${TX}`}>
              Комбо x{hud.comboCount}
            </div>
          )}

          {!hud.cyberStage && (
            <Minimap
              playerPos={hud.playerPos}
              playerYaw={hud.playerYaw}
              biomeName={hud.biomeName}
              markers={hud.minimapMarkers}
              isCombinedWorld={hud.multiplayer.active}
              inSkyArena={hud.skyBrawl.active}
              onTeleportArena={() => onTeleportArena?.(false)}
            />
          )}
        </div>
      </div>

      {/* Mobile Boss Bar */}
      {hud.bossActive && (
        <div className={`lg:hidden mx-auto mt-1 w-[86vw] max-w-sm px-3 py-1.5 rounded-2xl ${GLASS} ${TX}`}>
          <div className="flex items-center justify-between text-[11px] font-medium text-rose-100 mb-1">
            <span className="truncate">{hud.bossName}</span>
            <span className="tabular-nums shrink-0 ml-2 text-white/85">{hud.bossHp}/{hud.bossMaxHp}</span>
          </div>
          <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
            <div
              className={`h-full ${hud.bossShielded ? 'bg-violet-300/90' : 'bg-rose-300/95'}`}
              style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
            />
          </div>
          <div className="mt-1 text-[10px] font-medium text-amber-100/90 truncate">
            {hud.bossShielded ? 'Щит: пробей в Супер-Форме [T]' : `Фаза ${hud.bossPhase} · Щит пробит`}
          </div>
        </div>
      )}

      {/* Roaming Multiplayer World Boss Banner (visible anywhere in the world!) */}
      {hud.worldBoss && (
        <div
          className={`fixed top-14 sm:top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-auto w-[min(420px,92vw)] px-3.5 py-2 rounded-2xl border ${
            hud.worldBoss.alive
              ? 'bg-slate-950/78 border-rose-400/55 shadow-[0_12px_36px_rgba(225,29,72,0.28)]'
              : 'bg-slate-950/78 border-amber-300/60 shadow-[0_12px_36px_rgba(251,191,36,0.28)]'
          } ${TX}`}
        >
          {hud.worldBoss.alive ? (
            <>
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-semibold">
                <div className="min-w-0">
                  <span className="text-rose-300">⚔ {hud.worldBoss.name}</span>
                  <span className="text-white/65 font-normal ml-1.5">
                    · {hud.worldBoss.spotLabel} ({hud.worldBoss.distance ?? 0}м)
                  </span>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-lg bg-rose-500/20 border border-rose-300/35 text-[10px] font-medium text-rose-100">
                  Ищи на карте [M]
                </span>
              </div>
              <div className="mt-1.5 w-full h-2 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 transition-[width] duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.worldBoss.hp / Math.max(1, hud.worldBoss.maxHp)) * 100))}%`,
                  }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-amber-100/90">
                <span className="truncate">Первый добивший заберёт: {hud.worldBoss.rewardSummary}</span>
                <span className="tabular-nums shrink-0 font-mono text-white/90">
                  {hud.worldBoss.hp}/{hud.worldBoss.maxHp} HP
                </span>
              </div>
            </>
          ) : (
            <div className="text-center py-0.5">
              <div className="text-xs font-bold text-amber-200">
                «{hud.worldBoss.name}» повержен игроком {hud.worldBoss.winnerName || 'Игрок'}!
              </div>
              <div className="text-[10px] text-white/80 mt-0.5">
                Весь лут забрал победитель: {hud.worldBoss.rewardSummary}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Classic Sonic Zero-Ring Death Overlay */}
      {hud.playerDeath?.active && (
        <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center bg-rose-950/32">
          <div className="px-7 py-4 rounded-3xl bg-slate-950/86 border border-rose-400/60 text-center shadow-[0_20px_60px_rgba(225,29,72,0.42)]">
            <div className="font-display text-2xl sm:text-3xl font-extrabold tracking-wider text-rose-300">
              ПОРАЖЕНИЕ · 0 КОЛЕЦ
            </div>
            <div className="text-xs sm:text-sm text-white/85 mt-1">
              {hud.playerDeath.reason} · Возрождение через {hud.playerDeath.countdown.toFixed(1)}с
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-28 sm:top-20 left-1/2 -translate-x-1/2 z-30 max-w-[90vw] px-4 py-1.5 rounded-2xl ${GLASS_SOFT} text-xs sm:text-sm font-medium text-sky-100 text-center ${TX}`}>
          {toast}
        </div>
      )}

      {/* Live Holographic Sage Story Comm */}
      {hud.sageComm && !dialogue && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 sm:translate-x-0 sm:left-5 z-30 pointer-events-none w-[min(340px,90vw)] rounded-2xl p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3 backdrop-blur-lg border ${TX} ${
            toast ? 'top-40 sm:top-auto sm:bottom-24' : 'top-24 sm:top-auto sm:bottom-24'
          } ${
            hud.sageComm.tone === 'alert'
              ? 'bg-rose-950/38 border-rose-200/35'
              : hud.sageComm.tone === 'warn'
              ? 'bg-amber-950/35 border-amber-200/35'
              : 'bg-slate-950/35 border-sky-200/30'
          }`}
        >
          <div className="relative shrink-0">
            <img
              src={PORTRAIT_MAP[hud.sageComm.portrait] ?? PORTRAIT_MAP.sage}
              alt={hud.sageComm.speaker}
              referrerPolicy="no-referrer"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover border border-white/25"
            />
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-slate-900/60 ${
                hud.sageComm.tone === 'alert'
                  ? 'bg-rose-300'
                  : hud.sageComm.tone === 'warn'
                  ? 'bg-amber-200'
                  : 'bg-sky-200'
              }`}
            />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-display text-xs sm:text-sm font-semibold ${
                  hud.sageComm.tone === 'alert'
                    ? 'text-rose-100'
                    : hud.sageComm.tone === 'warn'
                    ? 'text-amber-100'
                    : 'text-sky-100'
                }`}
              >
                {hud.sageComm.speaker}
              </span>
              <span className="text-[9px] font-medium text-white/55">
                Голограмма · Связь
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-white/90 leading-snug">
              {hud.sageComm.text}
            </p>
          </div>
        </div>
      )}

      {/* Desktop Interaction Prompt */}
      {!touchMode && hud.interactPrompt && !dialogue && (
        <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-2xl ${GLASS_SOFT} text-xs sm:text-sm font-medium text-amber-100 whitespace-nowrap ${TX}`}>
          {hud.interactPrompt}
        </div>
      )}

      {/* Story Dialogue Overlay */}
      {dialogue && dialogue[dialogueIdx] && (
        <div className={`fixed bottom-4 sm:bottom-20 left-1/2 -translate-x-1/2 z-30 w-[min(720px,94vw)] pointer-events-auto ${GLASS_SOFT} rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4 ${TX}`}>
          {PORTRAIT_MAP[dialogue[dialogueIdx].portrait] ? (
            <img
              src={PORTRAIT_MAP[dialogue[dialogueIdx].portrait]}
              alt={dialogue[dialogueIdx].speaker}
              referrerPolicy="no-referrer"
              className="w-14 h-14 sm:w-18 sm:h-18 rounded-xl object-cover border border-white/20 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 sm:w-18 sm:h-18 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-sky-200" />
            </div>
          )}
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm sm:text-base font-semibold text-sky-100">
                {dialogue[dialogueIdx].speaker}
              </span>
              <span className="text-[11px] text-white/55 tabular-nums">
                {dialogueIdx + 1} / {dialogue.length}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-white/92 leading-snug sm:leading-relaxed">
              {dialogue[dialogueIdx].text}
            </p>
          </div>
          <button
            type="button"
            onClick={onAdvanceDialogue}
            className="min-h-[42px] px-5 py-2 text-xs font-semibold text-slate-900 bg-sky-100/90 hover:bg-white rounded-xl active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {dialogueIdx + 1 < dialogue.length ? 'Далее' : 'Понятно'}
          </button>
        </div>
      )}

      {/* Desktop Collapsible Airy Bottom Control Dock */}
      {!touchMode && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto max-w-[94vw] z-20">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className={`flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-medium text-white/70 hover:text-white bg-slate-900/20 backdrop-blur-md border border-b-0 border-white/15 rounded-t-xl cursor-pointer transition-colors ${TX}`}
          >
            {dockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            <span className="whitespace-nowrap">{dockCollapsed ? 'Панель [H]' : 'Скрыть [H]'}</span>
          </button>

          {!dockCollapsed && (
            <div className={`flex flex-wrap items-center justify-center gap-2.5 px-3.5 py-1.5 ${GLASS} rounded-2xl text-[11px] text-white/75 ${TX}`}>
              <div className="flex items-center gap-2 whitespace-nowrap">
                <span>{hud.cyberStage?.in2DMode ? 'A/D · ←/→' : 'WASD: Бег'}</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span>Shift: Рывок</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span>Пробел: Прыжок</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span className="text-sky-100 font-medium">Q: {abilityMeta.shortLabel}</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span>E: Циклоп</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span>F/ЛКМ: Атака</span>
              </div>

              <div className="h-3.5 w-px bg-white/15 hidden sm:block" />

              {/* Graphics Preset, RTX & AA Switcher */}
              <div className="flex items-center gap-0.5 bg-white/6 p-0.5 rounded-xl border border-white/10">
                {(
                  [
                    { id: 'extreme', label: 'Экстр.' },
                    { id: 'high', label: 'Выс.' },
                    { id: 'medium', label: 'Сред.' },
                    { id: 'low', label: 'Низ.' },
                  ] as const
                ).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onChangeQuality(q.id)}
                    className={`px-2 py-0.5 text-[10px] font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      quality === q.id
                        ? 'bg-sky-100/88 text-slate-900'
                        : 'text-white/70 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onToggleRtx}
                title="Переключить отражения и свет RTX"
                className={`px-2 py-0.5 text-[10px] font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                  rtxEnabled
                    ? 'bg-sky-100/88 text-slate-900 border-white/80'
                    : 'bg-white/6 text-white/70 border-white/12 hover:bg-white/14 hover:text-white'
                }`}
              >
                RTX
              </button>

              <button
                type="button"
                onClick={() => {
                  const next: AntiAliasingMode = aaMode === 'off' ? 'fxaa' : aaMode === 'fxaa' ? 'smaa' : 'off';
                  onChangeAaMode(next);
                }}
                title="Переключить сглаживание (Выкл / FXAA / SMAA)"
                className={`px-2 py-0.5 text-[10px] font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                  aaMode === 'off'
                    ? 'bg-white/6 text-white/65 border-white/12 hover:bg-white/14 hover:text-white'
                    : 'bg-sky-200/22 text-sky-100 border-sky-100/35 hover:bg-sky-200/32'
                }`}
              >
                {aaMode === 'off' ? 'Без АА' : aaMode.toUpperCase()}
              </button>

              {hud.canTransformSuper && (
                <button
                  type="button"
                  onClick={onTriggerSuper}
                  className="px-2.5 py-1 bg-amber-200/85 hover:bg-amber-200 text-slate-900 font-semibold rounded-xl text-[10px] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  Супер-Форма [T]
                </button>
              )}

              {!hud.cyberStage && (
                <button
                  type="button"
                  onClick={onCycleWeather}
                  className={`flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded-xl active:scale-95 transition-all cursor-pointer whitespace-nowrap ${BTN_MIST}`}
                  title="Сменить погоду [V]"
                >
                  {hud.weather === 'rain' ? (
                    <CloudRain className="w-3 h-3 text-sky-200" />
                  ) : hud.weather === 'cloudy' ? (
                    <Cloud className="w-3 h-3 text-white/80" />
                  ) : hud.weather === 'starfall' ? (
                    <Sparkles className="w-3 h-3 text-sky-100" />
                  ) : (
                    <Sun className="w-3 h-3 text-amber-200" />
                  )}
                  <span>{WEATHER_LABELS[hud.weather]} [V]</span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleTouchMode}
                className={`p-1.5 rounded-xl active:scale-95 cursor-pointer ${BTN_MIST}`}
                title="Включить сенсорное управление"
                aria-label="Сенсорное управление"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onResetPosition}
                className={`p-1.5 rounded-xl active:scale-95 cursor-pointer ${BTN_MIST}`}
                title="Вернуться в лагерь"
                aria-label="Вернуться в лагерь"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className={`p-1.5 rounded-xl active:scale-95 cursor-pointer ${BTN_MIST}`}
                title={muted ? 'Включить звук' : 'Выключить звук'}
                aria-label={muted ? 'Включить звук' : 'Выключить звук'}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
