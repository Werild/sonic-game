import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  RotateCcw,
  X,
  Sun,
  Cloud,
  CloudRain,
  Sparkles,
} from 'lucide-react';
import { WeatherType } from '../game/types';

export interface PhotoCameraValues {
  fov: number;
  roll: number;
  dist: number;
  panY: number;
}

interface PhotoModeOverlayProps {
  values: PhotoCameraValues;
  uiHidden: boolean;
  weather: WeatherType;
  showWeatherButton: boolean;
  flashActive: boolean;
  onToggleUi: () => void;
  onChange: (patch: Partial<PhotoCameraValues>) => void;
  onReset: () => void;
  onCapture: () => void;
  onCycleWeather?: () => void;
  onExit: () => void;
}

const WEATHER_META: Record<WeatherType, { label: string; Icon: typeof Sun }> = {
  clear: { label: 'Закат', Icon: Sun },
  cloudy: { label: 'Облака', Icon: Cloud },
  rain: { label: 'Гроза', Icon: CloudRain },
  starfall: { label: 'Звезды', Icon: Sparkles },
};

export function PhotoModeOverlay({
  values,
  uiHidden,
  weather,
  showWeatherButton,
  flashActive,
  onToggleUi,
  onChange,
  onReset,
  onCapture,
  onCycleWeather,
  onExit,
}: PhotoModeOverlayProps) {
  const lastTapRef = useRef<number>(0);
  const [showRestoreHint, setShowRestoreHint] = useState(false);

  useEffect(() => {
    if (!uiHidden) {
      setShowRestoreHint(false);
      return;
    }
    setShowRestoreHint(true);
    const id = window.setTimeout(() => setShowRestoreHint(false), 2200);
    return () => window.clearTimeout(id);
  }, [uiHidden]);

  useEffect(() => {
    const onDblClick = (e: MouseEvent) => {
      if (!uiHidden) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, input')) return;
      onToggleUi();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!uiHidden) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, input')) return;
      const now = performance.now();
      if (now - lastTapRef.current < 320) {
        onToggleUi();
        lastTapRef.current = 0;
      } else {
        lastTapRef.current = now;
      }
    };
    window.addEventListener('dblclick', onDblClick);
    window.addEventListener('touchend', onTouchEnd);
    return () => {
      window.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [uiHidden, onToggleUi]);

  const WIcon = WEATHER_META[weather].Icon;

  return (
    <>
      {/* Subtle shutter flash on PNG capture */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-50 bg-white pointer-events-none transition-opacity duration-200 ${
          flashActive ? 'opacity-75' : 'opacity-0'
        }`}
      />

      {uiHidden ? (
        <>
          {showRestoreHint && (
            <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-slate-900/55 backdrop-blur-md border border-white/20 text-[11px] font-medium text-sky-50 pointer-events-none whitespace-nowrap">
              Нажмите H или коснитесь 2 раза, чтобы вернуть панель
            </div>
          )}
          <div className="fixed bottom-3 right-3 z-40 pointer-events-auto">
            <button
              type="button"
              onClick={onToggleUi}
              title="Показать панель [H]"
              aria-label="Показать панель фоторежима"
              className="w-9 h-9 rounded-full bg-slate-900/20 hover:bg-slate-900/55 border border-white/15 hover:border-white/40 backdrop-blur-md flex items-center justify-center text-white/40 hover:text-white opacity-35 hover:opacity-100 transition-all cursor-pointer"
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>
        </>
      ) : (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-5 flex justify-center pointer-events-none">
          <div
            className="w-full max-w-2xl rounded-3xl bg-slate-900/32 backdrop-blur-2xl border border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_20px_54px_rgba(8,22,44,0.42)] px-4 py-3.5 space-y-3 pointer-events-auto text-white"
            style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            {/* Header & main actions */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-sky-200/18 border border-sky-100/30 flex items-center justify-center shrink-0">
                  <Camera className="w-4 h-4 text-sky-100" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-none text-white">Фоторежим · 1920×1080</div>
                  <div className="hidden sm:block text-[10px] text-sky-100/70 mt-1 whitespace-nowrap">
                    Мышь: вращать · Колёсико: зум · WASD / Q / E: камера
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {showWeatherButton && onCycleWeather && (
                  <button
                    type="button"
                    onClick={onCycleWeather}
                    title="Сменить погоду и освещение"
                    className="min-h-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 flex items-center gap-1.5 text-[11px] font-medium text-sky-100 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <WIcon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{WEATHER_META[weather].label}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onReset}
                  title="Сбросить камеру"
                  aria-label="Сбросить камеру"
                  className="min-h-[38px] min-w-[38px] px-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 flex items-center justify-center text-white/85 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={onToggleUi}
                  title="Скрыть панель для скриншота [H]"
                  className="min-h-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 flex items-center gap-1.5 text-[11px] font-medium text-white/90 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Скрыть [H]</span>
                </button>

                <button
                  type="button"
                  onClick={onCapture}
                  title="Сохранить скриншот PNG 1920×1080"
                  className="min-h-[38px] px-3.5 rounded-xl bg-sky-100/95 hover:bg-white text-slate-900 font-semibold text-xs flex items-center gap-1.5 shadow-[0_6px_18px_rgba(186,230,253,0.34)] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Снимок HD</span>
                </button>

                <button
                  type="button"
                  onClick={onExit}
                  title="Выйти из фоторежима [P / Esc]"
                  aria-label="Выйти из фоторежима"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-rose-300/18 hover:bg-rose-300/30 border border-rose-200/30 flex items-center justify-center text-rose-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Sliders */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2.5 pt-1 border-t border-white/12">
              <label className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-sky-100/80">
                  <span>FOV</span>
                  <span className="tabular-nums font-medium text-white">{Math.round(values.fov)}°</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={95}
                  step={1}
                  value={values.fov}
                  onChange={(e) => onChange({ fov: Number(e.target.value) })}
                  className="w-full h-1.5 rounded-full appearance-none bg-white/18 accent-sky-200 cursor-pointer"
                />
              </label>

              <label className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-sky-100/80">
                  <span>Наклон</span>
                  <span className="tabular-nums font-medium text-white">{Math.round(values.roll)}°</span>
                </div>
                <input
                  type="range"
                  min={-25}
                  max={25}
                  step={1}
                  value={values.roll}
                  onChange={(e) => onChange({ roll: Number(e.target.value) })}
                  className="w-full h-1.5 rounded-full appearance-none bg-white/18 accent-sky-200 cursor-pointer"
                />
              </label>

              <label className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-sky-100/80">
                  <span>Дистанция</span>
                  <span className="tabular-nums font-medium text-white">{values.dist.toFixed(1)}м</span>
                </div>
                <input
                  type="range"
                  min={2.8}
                  max={26}
                  step={0.2}
                  value={values.dist}
                  onChange={(e) => onChange({ dist: Number(e.target.value) })}
                  className="w-full h-1.5 rounded-full appearance-none bg-white/18 accent-sky-200 cursor-pointer"
                />
              </label>

              <label className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-sky-100/80">
                  <span>Высота</span>
                  <span className="tabular-nums font-medium text-white">
                    {values.panY >= 0 ? '+' : ''}
                    {values.panY.toFixed(1)}м
                  </span>
                </div>
                <input
                  type="range"
                  min={-2}
                  max={6}
                  step={0.1}
                  value={values.panY}
                  onChange={(e) => onChange({ panY: Number(e.target.value) })}
                  className="w-full h-1.5 rounded-full appearance-none bg-white/18 accent-sky-200 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
