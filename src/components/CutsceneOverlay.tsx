import { FastForward, Film, Mic, MicOff } from 'lucide-react';
import { CutsceneSnapshot } from '../game/types';

interface CutsceneOverlayProps {
  cutscene: CutsceneSnapshot;
  onSkip: () => void;
  voiceEnabled?: boolean;
  onToggleVoice?: () => void;
}

export function CutsceneOverlay({ cutscene, onSkip, voiceEnabled = true, onToggleVoice }: CutsceneOverlayProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none select-none">
      {/* Top Translucent Airy Cinema Bar */}
      <header
        className="w-full min-h-[60px] h-[10dvh] bg-slate-950/42 backdrop-blur-xl border-b border-white/15 px-4 sm:px-8 flex items-center justify-between gap-4 pointer-events-auto"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex w-8 h-8 rounded-xl bg-sky-200/18 border border-sky-100/30 items-center justify-center shrink-0">
            <Film className="w-4 h-4 text-sky-100" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase text-sky-200 truncate">
              {cutscene.sceneTitle}
            </div>
            <div className="text-xs sm:text-sm font-medium text-white/85 truncate">
              {cutscene.locationLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onToggleVoice && (
            <button
              type="button"
              onClick={onToggleVoice}
              title={voiceEnabled ? 'Выключить озвучку кат-сцен' : 'Включить озвучку кат-сцен'}
              aria-label={voiceEnabled ? 'Выключить озвучку кат-сцен' : 'Включить озвучку кат-сцен'}
              className={`min-h-[42px] px-3 py-2 flex items-center gap-1.5 rounded-xl border text-xs sm:text-sm font-semibold active:scale-95 transition-all whitespace-nowrap cursor-pointer ${
                voiceEnabled
                  ? 'bg-sky-400/20 hover:bg-sky-400/30 text-sky-100 border-sky-200/35'
                  : 'bg-white/8 hover:bg-white/16 text-white/60 border-white/15'
              }`}
            >
              {voiceEnabled ? <Mic className="w-4 h-4 text-sky-200" /> : <MicOff className="w-4 h-4 text-white/55" />}
              <span className="hidden sm:inline">{voiceEnabled ? 'Озвучка' : 'Без голоса'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[42px] px-4 py-2 flex items-center gap-2 rounded-xl bg-white/12 hover:bg-white/22 text-white border border-white/20 text-xs sm:text-sm font-semibold active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            <span>Пропустить</span>
            <FastForward className="w-4 h-4 text-sky-200" />
          </button>
        </div>
      </header>

      {/* Subtle Atmospheric Cinema Edge Vignette */}
      <div
        className="flex-1 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,22,42,0.28) 0%, rgba(10,22,42,0) 18%, rgba(10,22,42,0) 80%, rgba(10,22,42,0.36) 100%)',
        }}
      />

      {/* Bottom Translucent Airy Cinema Bar with Subtitles & Progress Line */}
      <footer
        className="relative w-full min-h-[96px] sm:min-h-[112px] bg-slate-950/46 backdrop-blur-xl border-t border-white/15 px-4 sm:px-10 py-3 sm:py-4 flex flex-col items-center justify-center text-center pointer-events-auto"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div
          className="absolute top-0 left-0 h-[2px] bg-gradient-to-r from-sky-200 via-white to-amber-200 transition-[width] duration-150"
          style={{ width: `${Math.round(Math.min(1, Math.max(0, cutscene.progress)) * 100)}%` }}
        />

        <div className="max-w-3xl space-y-1 sm:space-y-1.5">
          {cutscene.speaker && (
            <div className="font-display text-xs sm:text-sm font-bold tracking-wider uppercase text-amber-200">
              {cutscene.speaker}
            </div>
          )}
          <p className="text-sm sm:text-base md:text-lg font-medium text-white leading-snug sm:leading-relaxed [text-shadow:0_1px_3px_rgba(0,0,0,0.45)]">
            «{cutscene.subtitle}»
          </p>
        </div>

        <div className="mt-1.5 text-[10px] sm:text-[11px] text-white/55 tracking-wide">
          Нажмите [Пробел] или кнопку «Пропустить», чтобы начать игру сразу
        </div>
      </footer>
    </div>
  );
}
