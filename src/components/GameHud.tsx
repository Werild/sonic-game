import { useEffect, useState } from 'react';
import {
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
} from 'lucide-react';
import { DialogueEntry, GraphicsQuality, HudSnapshot, WeatherType } from '../game/types';
import { MobileControls } from './MobileControls';

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec * 100) % 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

interface GameHudProps {
  hud: HudSnapshot;
  quality: GraphicsQuality;
  muted: boolean;
  touchMode: boolean;
  toast: string | null;
  dialogue: DialogueEntry[] | null;
  dialogueIdx: number;
  onAdvanceDialogue: () => void;
  onPause: () => void;
  onChangeQuality: (q: GraphicsQuality) => void;
  onToggleMute: () => void;
  onToggleTouchMode: () => void;
  onCycleWeather: () => void;
  onTriggerSuper: () => void;
  onResetPosition: () => void;
  onRestartCyberStage: () => void;
  onExitCyberStage: () => void;
  onTouchAnalog: (x: number, y: number) => void;
  onTouchButton: (
    action: 'jump' | 'boost' | 'attack' | 'cyloop' | 'stomp' | 'interact' | 'super',
    pressed: boolean
  ) => void;
  onTouchCameraSwipe: (dx: number, dy: number) => void;
}

const PORTRAIT_MAP: Record<string, string> = {
  hero: '/src/assets/images/portrait_hero_sonic_1797257659055.jpg',
  tails: '/src/assets/images/portrait_fox_tails_1797257660247.jpg',
  sage: '/src/assets/images/portrait_cyber_sage_1797257659068.jpg',
};

const STATE_LABELS: Record<HudSnapshot['movementState'], string> = {
  idle: 'ПОКОЙ',
  run: 'БЕГ',
  boost: 'УСКОРЕНИЕ',
  air: 'ПОЛЁТ',
  air_boost: 'ВОЗДУШНЫЙ РЫВОК',
  wall_run: 'БЕГ ПО СТЕНЕ 90°',
  rail_grind: 'РЕЛЬС',
  homing: 'АТАКА',
  cyloop: 'ЦИКЛОП',
  super: 'СУПЕР-ФОРМА',
};

const WEATHER_LABELS: Record<WeatherType, string> = {
  clear: 'Закат',
  cloudy: 'Облака',
  rain: 'Гроза',
  starfall: 'Звездопад',
};

export function GameHud({
  hud,
  quality,
  muted,
  touchMode,
  toast,
  dialogue,
  dialogueIdx,
  onAdvanceDialogue,
  onPause,
  onChangeQuality,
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
}: GameHudProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [questsExpanded, setQuestsExpanded] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') setDockCollapsed((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const speedPct = Math.min(100, Math.round((hud.speedKmh / hud.maxSpeedKmh) * 100));
  const emeraldColors = ['#10ff68', '#00e5ff', '#ffd700', '#c04dff', '#2955ff', '#f0f4ff', '#ff2a4a'];
  const boostLevel = Math.max(0, Math.min(1, hud.boostIntensity));
  const boostTint = hud.isSuperForm ? 'rgba(251, 191, 36, 0.34)' : 'rgba(34, 211, 238, 0.32)';
  const boostEdge = hud.isSuperForm ? 'rgba(245, 158, 11, 0.24)' : 'rgba(14, 165, 233, 0.22)';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none">
      {/* Hypersonic Speed-Lines & Mach Distortion Vignette */}
      {boostLevel > 0.08 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none overflow-hidden transition-opacity duration-100"
          style={{ opacity: Math.min(1, (boostLevel - 0.08) * 1.15) }}
        >
          <div
            className="absolute inset-[-12%] animate-[spin_2.2s_linear_infinite]"
            style={{
              backgroundImage: `repeating-conic-gradient(from 0deg at 50% 50%, ${boostTint} 0deg 1.1deg, transparent 1.1deg 5.2deg)`,
              WebkitMaskImage:
                'radial-gradient(circle at 50% 50%, transparent 0%, transparent 40%, rgba(0,0,0,0.45) 66%, rgba(0,0,0,1) 92%)',
              maskImage:
                'radial-gradient(circle at 50% 50%, transparent 0%, transparent 40%, rgba(0,0,0,0.45) 66%, rgba(0,0,0,1) 92%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 50%, transparent 48%, ${boostEdge} 86%, rgba(4, 10, 24, 0.42) 100%)`,
            }}
          />
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-transform duration-75"
            style={{
              width: `${56 + boostLevel * 22}vmin`,
              height: `${56 + boostLevel * 22}vmin`,
              borderColor: hud.isSuperForm ? 'rgba(253, 224, 71, 0.28)' : 'rgba(103, 232, 249, 0.26)',
              boxShadow: hud.isSuperForm
                ? '0 0 36px rgba(251, 191, 36, 0.16), inset 0 0 28px rgba(251, 191, 36, 0.12)'
                : '0 0 36px rgba(34, 211, 238, 0.16), inset 0 0 28px rgba(34, 211, 238, 0.12)',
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
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-cyan-300 flex items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.8)]">
            <div className="w-2.5 h-2.5 bg-amber-400 rotate-45" />
          </div>
          <span className="px-2 py-0.5 text-[10px] sm:text-[11px] font-bold bg-slate-950/90 text-cyan-200 rounded border border-cyan-400/40 whitespace-nowrap">
            {hud.homingScreenPos.label}
          </span>
        </div>
      )}

      {/* Compact Top HUD Row (Respects 15% mobile height cap) */}
      <div
        className="relative z-20 flex items-start justify-between p-2.5 sm:p-4 md:p-5 gap-2 sm:gap-4"
        style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top, 0px))' }}
      >
        {/* Top-Left: Rings, Emeralds & Compact Quest */}
        <div className="space-y-1.5 sm:space-y-2.5 max-w-[54vw] sm:max-w-sm pointer-events-auto">
          <div className="flex items-center gap-2.5 sm:gap-5 px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-lg bg-[#080d1a]/88 border border-white/12">
            <div>
              <div className="text-[10px] sm:text-[11px] text-slate-400 font-medium">Кольца</div>
              <div className="font-display text-lg sm:text-2xl font-bold text-amber-400 tabular-nums leading-none">
                {hud.rings}
              </div>
            </div>
            <div className="h-5 sm:h-7 w-px bg-white/10" />
            <div className="hidden xs:block sm:block">
              <div className="text-[10px] sm:text-[11px] text-slate-400 font-medium">Токены</div>
              <div className="font-display text-base sm:text-xl font-bold text-pink-300 tabular-nums leading-none">
                {hud.memoryTokens}/{hud.totalTokens}
              </div>
            </div>
            <div className="hidden sm:block h-7 w-px bg-white/10" />
            <div>
              <div className="text-[10px] sm:text-[11px] text-slate-400 font-medium mb-1">Изумруды</div>
              <div className="flex items-center gap-1">
                {emeraldColors.map((col, idx) => (
                  <div
                    key={col}
                    className="w-2.5 h-2.5 sm:w-3 sm:h-3 rotate-45 border border-white/30"
                    style={{
                      backgroundColor: idx < hud.emeralds ? col : 'rgba(255,255,255,0.08)',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Story Quest Banner OR Cyber Space Red Star Rings */}
          {hud.cyberStage ? (
            <div className="px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-lg bg-[#080d1a]/92 border border-cyan-400/35 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/45 text-[10px] font-bold text-cyan-200 shrink-0">
                    {hud.cyberStage.in2DMode ? '2D' : hud.cyberStage.projection === 'hybrid' ? '3D+2D' : '3D'}
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold text-cyan-300 truncate">
                    {hud.cyberStage.code}: {hud.cyberStage.title}
                  </span>
                </div>
                <span className="text-[10px] sm:text-xs font-bold text-rose-300 tabular-nums whitespace-nowrap">
                  {hud.cyberStage.redRings}/{hud.cyberStage.totalRedRings}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: hud.cyberStage.totalRedRings }).map((_, idx) => (
                  <Star
                    key={idx}
                    className={`w-3.5 h-3.5 ${
                      idx < (hud.cyberStage?.redRings ?? 0)
                        ? 'text-rose-400 fill-rose-500'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
                <span className="hidden sm:inline text-[11px] text-slate-400 ml-1 whitespace-nowrap">
                  S: &ge;{hud.cyberStage.sRankMinRedRings} · [R] Рестарт
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="hidden sm:block px-4 py-2.5 rounded-lg bg-[#080d1a]/88 border border-white/12 space-y-1.5">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-cyan-300">{hud.chapterTitle}</div>
                  <div className="text-xs text-slate-200 leading-snug">{hud.chapterObjective}</div>
                </div>
                {(() => {
                  const nextMission = hud.emeraldMissions.find((m) => !m.completed);
                  if (!nextMission) return null;
                  return (
                    <div className="pt-1.5 border-t border-white/10 flex items-start gap-2">
                      <span
                        className="mt-1 w-2.5 h-2.5 rotate-45 border border-white/40 shrink-0"
                        style={{ backgroundColor: nextMission.emeraldColor }}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-amber-200 truncate">
                          Миссия Изумруда ({hud.emeralds}/7): {nextMission.name}
                        </div>
                        <div className="text-[11px] text-slate-300 leading-snug">
                          {nextMission.hint}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
              <div className="sm:hidden px-2.5 py-1 rounded bg-[#080d1a]/88 border border-white/12 text-[10px] text-cyan-200 truncate">
                {hud.chapterObjective}
              </div>

              {hud.worldQuests.length > 0 && (
                <div className="hidden sm:block rounded-lg bg-[#080d1a]/88 border border-white/12 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuestsExpanded((v) => !v)}
                    className="w-full px-4 py-2 flex items-center justify-between gap-2 text-left hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 uppercase tracking-wider">
                      <Flag className="w-3.5 h-3.5" />
                      <span>Задания мира</span>
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                      {hud.worldQuests.filter((q) => q.completed).length}/{hud.worldQuests.length}
                    </span>
                  </button>
                  {questsExpanded && (
                    <div className="px-4 pb-2.5 pt-1 border-t border-white/10 space-y-1.5">
                      {hud.worldQuests.map((q) => (
                        <div key={q.id} className="flex items-start justify-between gap-2 text-[11px]">
                          <div className="flex items-start gap-2 min-w-0">
                            <span
                              className={`mt-0.5 w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center shrink-0 ${
                                q.completed
                                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                                  : 'bg-slate-900 border-white/25 text-transparent'
                              }`}
                            >
                              <Check className="w-2.5 h-2.5" />
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`font-semibold truncate ${
                                  q.completed ? 'text-emerald-300 line-through' : 'text-slate-200'
                                }`}
                              >
                                {q.title}
                              </div>
                              {!q.completed && (
                                <div className="text-[10px] text-slate-400 leading-tight">{q.description}</div>
                              )}
                            </div>
                          </div>
                          <span
                            className={`font-display font-bold tabular-nums shrink-0 ${
                              q.completed ? 'text-emerald-300' : 'text-cyan-300'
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
        </div>

        {/* Top-Center: Cyber Space Speedrun Timer OR Titan Boss Bar */}
        {hud.cyberStage ? (
          <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-[#080d1a]/92 border border-cyan-400/40">
            <div className="text-center">
              <div className="font-display text-lg sm:text-2xl font-bold text-white tabular-nums leading-none">
                {formatTimer(hud.cyberStage.time)}
              </div>
              <div className="text-[10px] text-amber-300 font-semibold tabular-nums mt-0.5 whitespace-nowrap">
                Ранг S &lt; {formatTimer(hud.cyberStage.sRankTime)} · ☆&ge;{hud.cyberStage.sRankMinRedRings}
              </div>
            </div>
            <button
              type="button"
              onClick={onRestartCyberStage}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/15 cursor-pointer"
              title="Начать уровень заново [R]"
              aria-label="Заново"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onExitCyberStage}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-rose-900/70 text-slate-200 border border-white/15 cursor-pointer"
              title="Вернуться на остров Кронос"
              aria-label="Выйти"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : hud.bossActive ? (
          <div className="hidden lg:flex flex-col items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#080d1a]/92 border border-red-500/40 min-w-[380px]">
            <div className="flex w-full items-center justify-between gap-3 text-xs font-bold text-red-300">
              <span>{hud.bossName}</span>
              <span className="tabular-nums">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-transform origin-left ${
                  hud.bossShielded ? 'bg-purple-500' : 'bg-red-500'
                }`}
                style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
              />
            </div>
            <div className="w-full flex items-center justify-between text-[11px] font-medium">
              <span className={hud.bossShielded ? 'text-purple-300' : 'text-amber-300'}>
                {hud.bossShielded
                  ? 'Барьер активен: атакуй в Супер-Форме [T]!'
                  : 'Щит разрушен — уязвим для Супер-ударов!'}
              </span>
              <span className="text-slate-400">Фаза {hud.bossPhase}</span>
            </div>
          </div>
        ) : hud.activeRace ? (
          <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-[#080d1a]/92 border border-amber-400/50">
            <Flag className="w-4 h-4 text-amber-300 shrink-0" />
            <div className="text-center">
              <div className="text-[11px] font-bold text-amber-200 whitespace-nowrap">
                {hud.activeRace.title} · Врата {hud.activeRace.checkpoint}/{hud.activeRace.total}
              </div>
              <div className="font-display text-lg sm:text-xl font-bold text-white tabular-nums leading-tight">
                {hud.activeRace.timeLeft.toFixed(1)}с
              </div>
            </div>
          </div>
        ) : (hud.isInWater || hud.waterBreath < hud.maxWaterBreath - 0.15) ? (
          <div className="flex flex-col items-center gap-1.5 px-4 py-2 rounded-lg bg-[#080d1a]/94 border border-sky-400/50 min-w-[200px] sm:min-w-[250px]">
            <div className="flex w-full items-center justify-between gap-2 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-sky-300">
                <Droplets className="w-3.5 h-3.5" />
                <span>{hud.waterBreath < 4.5 ? 'ВОЗДУХ КОНЧАЕТСЯ!' : 'Кислород под водой'}</span>
              </span>
              <span className={`tabular-nums ${hud.waterBreath < 4.5 ? 'text-rose-400' : 'text-sky-200'}`}>
                {hud.waterBreath.toFixed(1)}с
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  hud.waterBreath < 4.5 ? 'bg-rose-500' : 'bg-sky-400'
                }`}
                style={{ width: `${Math.max(0, (hud.waterBreath / hud.maxWaterBreath) * 100)}%` }}
              />
            </div>
          </div>
        ) : null}

        {/* Top-Right: Speedometer, Boost Bar & Pause */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2 pointer-events-auto">
          <div className="flex items-center gap-2 sm:gap-4 px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-lg bg-[#080d1a]/88 border border-white/12">
            <div className="text-right">
              <div className="hidden sm:block text-[11px] font-medium text-slate-400">
                {hud.biomeName} · {!hud.cyberStage ? `${WEATHER_LABELS[hud.weather]} · ` : ''}
                {hud.fps} FPS
              </div>
              <div className="flex items-baseline justify-end gap-1">
                <span
                  className={`font-display text-xl sm:text-3xl font-bold tabular-nums leading-none ${
                    hud.isSuperForm
                      ? 'text-amber-300'
                      : hud.isWallRunning
                      ? 'text-emerald-300'
                      : hud.isBoosting
                      ? 'text-cyan-300'
                      : 'text-white'
                  }`}
                >
                  {hud.speedKmh}
                </span>
                <span className="text-[10px] sm:text-xs text-slate-400 font-semibold">км/ч</span>
              </div>
              <div className="text-[10px] font-semibold text-cyan-300 mt-0.5 whitespace-nowrap">
                {STATE_LABELS[hud.movementState]}
              </div>
            </div>

            <button
              type="button"
              onClick={onPause}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-white border border-white/15 hover:border-cyan-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_4px_12px_rgba(0,0,0,0.45)] active:scale-95 transition-all cursor-pointer"
              aria-label="Пауза"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Speed & Boost Gauges */}
          <div className="w-36 sm:w-56 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg bg-[#080d1a]/88 border border-white/12 space-y-1">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-300">
              <span className="flex items-center gap-1">
                <Zap className="w-3 h-3 text-cyan-300" />
                <span className="hidden sm:inline">Энергия рывка</span>
                <span className="sm:hidden">Рывок</span>
              </span>
              <span className="tabular-nums font-semibold">{hud.boostEnergy}%</span>
            </div>
            <div className="w-full h-1.5 sm:h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  hud.isSuperForm ? 'bg-amber-400' : 'bg-cyan-400'
                }`}
                style={{ width: `${hud.boostEnergy}%` }}
              />
            </div>
            <div className="hidden sm:block w-full h-1 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-75"
                style={{ width: `${speedPct}%` }}
              />
            </div>
          </div>

          {hud.comboCount > 1 && (
            <div className="px-2.5 py-0.5 rounded bg-amber-500/90 text-slate-950 font-display text-xs font-bold tabular-nums">
              КОМБО x{hud.comboCount}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Boss Bar */}
      {hud.bossActive && (
        <div className="lg:hidden mx-auto mt-1 w-[86vw] max-w-sm px-3 py-1.5 rounded-lg bg-[#080d1a]/92 border border-red-500/40">
          <div className="flex items-center justify-between text-[11px] font-bold text-red-300 mb-1">
            <span className="truncate">{hud.bossName}</span>
            <span className="tabular-nums shrink-0 ml-2">{hud.bossHp}/{hud.bossMaxHp}</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full ${hud.bossShielded ? 'bg-purple-500' : 'bg-red-500'}`}
              style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
            />
          </div>
          <div className="mt-1 text-[10px] font-medium text-amber-200 truncate">
            {hud.bossShielded ? 'Щит: пробей в Супер-Форме [T]' : `Фаза ${hud.bossPhase} · Щит пробит!`}
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-28 sm:top-24 left-1/2 -translate-x-1/2 z-30 max-w-[90vw] px-4 py-2 rounded-lg bg-[#080d1a]/95 border border-cyan-400/50 text-xs sm:text-sm font-semibold text-cyan-200 shadow-lg text-center">
          {toast}
        </div>
      )}

      {/* Live Holographic Sage Story Comm */}
      {hud.sageComm && !dialogue && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 sm:translate-x-0 sm:left-6 z-30 pointer-events-none w-[min(360px,90vw)] rounded-xl p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3 backdrop-blur-md shadow-2xl border ${
            toast ? 'top-40 sm:top-auto sm:bottom-28' : 'top-24 sm:top-auto sm:bottom-28'
          } ${
            hud.sageComm.tone === 'alert'
              ? 'bg-[#170914]/90 border-rose-400/60 shadow-[0_0_24px_rgba(244,63,94,0.28)]'
              : hud.sageComm.tone === 'warn'
              ? 'bg-[#140d1a]/90 border-amber-400/55 shadow-[0_0_24px_rgba(245,158,11,0.22)]'
              : 'bg-[#071122]/90 border-cyan-400/55 shadow-[0_0_24px_rgba(34,211,238,0.24)]'
          }`}
        >
          <div className="relative shrink-0">
            <img
              src={PORTRAIT_MAP[hud.sageComm.portrait] ?? PORTRAIT_MAP.sage}
              alt={hud.sageComm.speaker}
              referrerPolicy="no-referrer"
              className={`w-11 h-11 sm:w-14 sm:h-14 rounded-lg object-cover border ${
                hud.sageComm.tone === 'alert'
                  ? 'border-rose-400/70'
                  : hud.sageComm.tone === 'warn'
                  ? 'border-amber-400/70'
                  : 'border-cyan-400/70'
              }`}
            />
            <span
              className={`absolute -bottom-1 -right-1 w-2.5 h-2.5 rounded-full border border-slate-950 ${
                hud.sageComm.tone === 'alert'
                  ? 'bg-rose-400'
                  : hud.sageComm.tone === 'warn'
                  ? 'bg-amber-400'
                  : 'bg-cyan-400'
              }`}
            />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-display text-xs sm:text-sm font-bold tracking-wide ${
                  hud.sageComm.tone === 'alert'
                    ? 'text-rose-300'
                    : hud.sageComm.tone === 'warn'
                    ? 'text-amber-300'
                    : 'text-cyan-300'
                }`}
              >
                {hud.sageComm.speaker}
              </span>
              <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Голограмма · Связь
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-100 leading-snug">
              {hud.sageComm.text}
            </p>
          </div>
        </div>
      )}

      {/* Desktop Interaction Prompt (touch mode renders tap button inside MobileControls) */}
      {!touchMode && hud.interactPrompt && !dialogue && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 px-5 py-2 rounded-lg bg-[#080d1a]/92 border border-amber-400/50 text-sm font-semibold text-amber-200">
          {hud.interactPrompt}
        </div>
      )}

      {/* Story Dialogue Overlay (Mobile & Desktop Responsive) */}
      {dialogue && dialogue[dialogueIdx] && (
        <div className="fixed bottom-4 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 w-[min(760px,94vw)] pointer-events-auto bg-[#080d1a]/96 border border-cyan-400/40 rounded-xl p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4 shadow-2xl">
          {PORTRAIT_MAP[dialogue[dialogueIdx].portrait] ? (
            <img
              src={PORTRAIT_MAP[dialogue[dialogueIdx].portrait]}
              alt={dialogue[dialogueIdx].speaker}
              referrerPolicy="no-referrer"
              className="w-14 h-14 sm:w-20 sm:h-20 rounded-lg object-cover border border-white/15 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-lg bg-slate-800 border border-cyan-400/30 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-cyan-300" />
            </div>
          )}
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm sm:text-base font-bold text-cyan-300">
                {dialogue[dialogueIdx].speaker}
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {dialogueIdx + 1} / {dialogue.length}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-100 leading-snug sm:leading-relaxed">
              {dialogue[dialogueIdx].text}
            </p>
          </div>
          <button
            type="button"
            onClick={onAdvanceDialogue}
            className="min-h-[44px] px-5 py-2 text-xs font-bold text-slate-950 bg-gradient-to-b from-cyan-300 to-cyan-500 hover:from-cyan-200 hover:to-cyan-400 border border-cyan-200/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_6px_18px_rgba(6,182,212,0.35)] rounded-xl active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {dialogueIdx + 1 < dialogue.length ? 'Далее' : 'Понятно'}
          </button>
        </div>
      )}

      {/* Desktop Collapsible Bottom Control Dock (hidden when Touch Mode is active) */}
      {!touchMode && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto max-w-[94vw] z-20">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold text-slate-300 bg-[#080d1a]/92 border border-b-0 border-white/15 rounded-t-lg hover:text-white cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Показать панель [H]' : 'Скрыть панель [H]'}</span>
          </button>

          {!dockCollapsed && (
            <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 bg-[#080d1a]/92 border border-white/15 rounded-xl text-xs text-slate-300">
              <div className="flex items-center gap-2.5 whitespace-nowrap">
                <span>{hud.cyberStage?.in2DMode ? 'A/D или ←/→: Бег (2D)' : 'WASD: Бег'}</span>
                <span aria-hidden="true">·</span>
                <span>Shift/ПКМ: Рывок</span>
                <span aria-hidden="true">·</span>
                <span>Пробел: Прыжок</span>
                <span aria-hidden="true">·</span>
                <span>E: Циклоп</span>
                <span aria-hidden="true">·</span>
                <span>F/ЛКМ: Атака</span>
              </div>

              <div className="h-4 w-px bg-white/15 hidden sm:block" />

              {/* Graphics Preset Switcher */}
              <div className="flex items-center gap-1 bg-slate-950/90 p-1 rounded-lg border border-white/10">
                {(
                  [
                    { id: 'ultra4k', label: '4K RTX' },
                    { id: 'high', label: 'Выс.' },
                    { id: 'performance', label: '60 FPS' },
                  ] as const
                ).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onChangeQuality(q.id)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all cursor-pointer whitespace-nowrap ${
                      quality === q.id
                        ? 'bg-gradient-to-b from-cyan-300 to-cyan-500 text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              {hud.canTransformSuper && (
                <button
                  type="button"
                  onClick={onTriggerSuper}
                  className="px-3 py-1 bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-bold rounded-lg border border-amber-200/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_4px_14px_rgba(245,158,11,0.35)] text-[11px] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  Супер-Форма [T]
                </button>
              )}

              {!hud.cyberStage && (
                <button
                  type="button"
                  onClick={onCycleWeather}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:text-white rounded-lg bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 border border-white/15 hover:border-cyan-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                  title="Сменить погоду [V]"
                >
                  {hud.weather === 'rain' ? (
                    <CloudRain className="w-3.5 h-3.5 text-sky-300" />
                  ) : hud.weather === 'cloudy' ? (
                    <Cloud className="w-3.5 h-3.5 text-slate-300" />
                  ) : hud.weather === 'starfall' ? (
                    <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span>{WEATHER_LABELS[hud.weather]} [V]</span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleTouchMode}
                className="p-2 text-slate-200 hover:text-white rounded-lg bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 border border-white/15 hover:border-cyan-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-95 transition-all cursor-pointer"
                title="Включить сенсорное управление"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onResetPosition}
                className="p-2 text-slate-200 hover:text-white rounded-lg bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 border border-white/15 hover:border-cyan-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-95 transition-all cursor-pointer"
                title="Вернуться в лагерь"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="p-2 text-slate-200 hover:text-white rounded-lg bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 border border-white/15 hover:border-cyan-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-95 transition-all cursor-pointer"
                title={muted ? 'Включить звук' : 'Выключить звук'}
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
