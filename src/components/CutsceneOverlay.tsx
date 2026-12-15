import { FastForward, Film } from 'lucide-react';
import { CutsceneSnapshot } from '../game/types';

interface CutsceneOverlayProps {
  cutscene: CutsceneSnapshot;
  onSkip: () => void;
}

export function CutsceneOverlay({ cutscene, onSkip }: CutsceneOverlayProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none select-none">
      {/* Top 2.39:1 Cinema Letterbox Bar */}
      <header
        className="w-full min-h-[60px] h-[10dvh] bg-[#04060d] border-b border-white/10 px-4 sm:px-8 flex items-center justify-between gap-4 pointer-events-auto"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/35 items-center justify-center shrink-0">
            <Film className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase text-cyan-300 truncate">
              {cutscene.sceneTitle}
            </div>
            <div className="text-xs sm:text-sm font-medium text-slate-300 truncate">
              {cutscene.locationLabel}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onSkip}
          className="min-h-[44px] px-4 py-2 flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-100 border border-white/20 hover:border-cyan-400/50 text-xs sm:text-sm font-semibold active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Пропустить</span>
          <FastForward className="w-4 h-4 text-cyan-300" />
        </button>
      </header>

      {/* Subtle Cinema Vignette Gradients (keeps 3D world sharp in center) */}
      <div
        className="flex-1 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(4,6,13,0.45) 0%, rgba(4,6,13,0) 18%, rgba(4,6,13,0) 78%, rgba(4,6,13,0.58) 100%)',
        }}
      />

      {/* Bottom 2.39:1 Cinema Letterbox Bar with Subtitles & Progress Line */}
      <footer
        className="relative w-full min-h-[96px] sm:min-h-[112px] bg-[#04060d] border-t border-white/10 px-4 sm:px-10 py-3 sm:py-4 flex flex-col items-center justify-center text-center pointer-events-auto"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div
          className="absolute top-0 left-0 h-[2px] bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 transition-[width] duration-150"
          style={{ width: `${Math.round(Math.min(1, Math.max(0, cutscene.progress)) * 100)}%` }}
        />

        <div className="max-w-3xl space-y-1 sm:space-y-1.5">
          {cutscene.speaker && (
            <div className="font-display text-xs sm:text-sm font-bold tracking-wider uppercase text-amber-300">
              {cutscene.speaker}
            </div>
          )}
          <p className="text-sm sm:text-base md:text-lg font-medium text-slate-100 leading-snug sm:leading-relaxed">
            «{cutscene.subtitle}»
          </p>
        </div>

        <div className="mt-1.5 text-[10px] sm:text-[11px] text-slate-500 tracking-wide">
          Нажмите [Пробел] или кнопку «Пропустить», чтобы начать игру сразу
        </div>
      </footer>
    </div>
  );
}
