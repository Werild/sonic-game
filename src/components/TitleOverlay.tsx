import { useState } from 'react';
import { Globe, Play, RotateCcw, Users, Sliders, Volume2, VolumeX, X } from 'lucide-react';
import { GraphicsQuality } from '../game/types';

interface TitleOverlayProps {
  hasSave: boolean;
  quality: GraphicsQuality;
  muted: boolean;
  touchMode: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenMultiplayer: () => void;
  onChangeQuality: (q: GraphicsQuality) => void;
  onToggleMute: () => void;
}

const CHARACTERS = [
  {
    name: 'Соник',
    role: 'Сверхзвуковой Герой',
    image: '/src/assets/images/portrait_hero_sonic_1797257659055.jpg',
    bio: 'Обладает физикой инерционного разгона, воздушным рывком (Air Boost) и способностью бегать по вертикальным монолитам 90°. Может пробудить Супер-Форму, собрав 7 Изумрудов Хаоса.',
  },
  {
    name: 'Сейдж',
    role: 'Кибер-Страж Рубежа',
    image: '/src/assets/images/portrait_cyber_sage_1797257659068.jpg',
    bio: 'Загадочный искусственный интеллект островов Звездопада. Управляет защитными системами и предостерегает Соника перед пробуждением Колосса «Гиганто».',
  },
  {
    name: 'Тейлз',
    role: 'Механик и Изобретатель',
    image: '/src/assets/images/portrait_fox_tails_1797257660247.jpg',
    bio: 'Верный напарник Соника с двумя вращающимися хвостами. Расшифровывает технологию древних башен и помогает калибровать энергополе Циклопа.',
  },
];

export function TitleOverlay({
  hasSave,
  quality,
  muted,
  touchMode,
  onStartNew,
  onContinue,
  onOpenMultiplayer,
  onChangeQuality,
  onToggleMute,
}: TitleOverlayProps) {
  const [codexOpen, setCodexOpen] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between bg-slate-950 overflow-y-auto">
      {/* Full-bleed Key Art Backdrop */}
      <img
        src="/src/assets/images/title_key_art_1797257657945.jpg"
        alt="Панорама Острова Кронос — Starfall Frontiers"
        referrerPolicy="no-referrer"
        className="fixed inset-0 h-full w-full object-cover opacity-80 pointer-events-none"
      />
      {/* Measured Contrast Scrim */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(105deg, rgba(5,8,20,0.95) 0%, rgba(5,8,20,0.78) 55%, rgba(5,8,20,0.38) 100%)',
        }}
      />

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-4 sm:px-8 py-4 sm:py-5 border-b border-white/10 shrink-0">
        <span className="font-display text-base sm:text-xl font-bold tracking-wider text-white whitespace-nowrap shrink-0">
          STARFALL FRONTIERS
        </span>

        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => setCodexOpen(true)}
            className="min-h-[44px] px-2 text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Персонажи
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{muted ? 'Звук выкл.' : 'Звук вкл.'}</span>
          </button>
          <button
            type="button"
            onClick={hasSave ? onContinue : onStartNew}
            className="hidden sm:inline-flex min-h-[44px] items-center px-5 py-2 text-sm font-bold text-slate-950 bg-gradient-to-b from-cyan-300 to-cyan-500 hover:from-cyan-200 hover:to-cyan-400 border border-cyan-200/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_6px_18px_rgba(6,182,212,0.3)] rounded-xl active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {hasSave ? 'Продолжить игру' : 'Играть сейчас'}
          </button>
        </div>
      </header>

      {/* Main Hero Split */}
      <main className="relative z-10 flex-1 flex items-center px-5 sm:px-8 md:px-14 py-6">
        <div className="max-w-2xl space-y-4 sm:space-y-6 w-full">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-medium text-cyan-300 tracking-wide">
            <span>Остров Кронос</span>
            <span aria-hidden="true">·</span>
            <span>Открытый 3D Мир</span>
            <span aria-hidden="true">·</span>
            <span>{touchMode ? 'Сенсор + 60 FPS' : '4K RTX Шейдеры'}</span>
          </div>

          <h1
            className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Сверхзвуковой рубеж открытого мира
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed max-w-xl">
            Исследуй древние руины острова Кронос, разгоняйся с физикой инерции, прорывайся в
            воздушном рывке, бегай по вертикальным башням 90° и сокрушай Стражей с помощью Циклопа.
          </p>

          {/* Primary Actions (>= 44px touch targets) */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {hasSave && (
              <button
                type="button"
                onClick={onContinue}
                className="min-h-[48px] flex-1 sm:flex-none flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-bold text-slate-950 bg-gradient-to-b from-cyan-300 to-cyan-500 hover:from-cyan-200 hover:to-cyan-400 border border-cyan-200/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_24px_rgba(6,182,212,0.36)] rounded-xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Продолжить</span>
              </button>
            )}

            <button
              type="button"
              onClick={onStartNew}
              className={`min-h-[48px] flex-1 sm:flex-none flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-bold rounded-xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                hasSave
                  ? 'text-white bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 border border-white/15 hover:border-cyan-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_6px_16px_rgba(0,0,0,0.45)]'
                  : 'text-slate-950 bg-gradient-to-b from-cyan-300 to-cyan-500 hover:from-cyan-200 hover:to-cyan-400 border border-cyan-200/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_24px_rgba(6,182,212,0.36)]'
              }`}
            >
              {hasSave ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{hasSave ? 'Новая игра' : 'Начать игру'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenMultiplayer}
              className="min-h-[48px] flex-1 sm:flex-none flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-bold text-emerald-100 bg-gradient-to-b from-emerald-500/35 to-teal-700/45 hover:from-emerald-400/45 hover:to-teal-600/55 border border-emerald-400/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_24px_rgba(16,185,129,0.25)] rounded-xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-4 h-4 text-emerald-300" />
              <span>Мультиплеер · Кронос + Арес</span>
            </button>

            <button
              type="button"
              onClick={() => setCodexOpen(true)}
              className="min-h-[48px] w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-100 bg-gradient-to-b from-slate-800/95 to-slate-950/95 hover:from-slate-700/95 hover:to-slate-900/95 border border-white/15 hover:border-cyan-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_6px_16px_rgba(0,0,0,0.45)] rounded-xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Кодекс героев</span>
            </button>
          </div>

          {/* Graphics Quality Selector */}
          <div className="pt-2 space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Sliders className="w-3.5 h-3.5" />
              <span>Качество графики и отражений</span>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-950/90 border border-white/12 rounded-xl shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]">
              {(
                [
                  { id: 'ultra4k', label: '4K RTX Ультра' },
                  { id: 'high', label: 'Высокое' },
                  { id: 'performance', label: '60 FPS Мобильный' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeQuality(opt.id)}
                  className={`min-h-[40px] px-3 sm:px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    quality === opt.id
                      ? 'bg-gradient-to-b from-cyan-300 to-cyan-500 text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_4px_12px_rgba(6,182,212,0.3)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 px-5 sm:px-8 py-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 shrink-0">
        {touchMode ? (
          <span>Слева: джойстик бега · Свайп по экрану: камера · Справа: Прыжок, Рывок, Циклоп и Атака</span>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <span>WASD — Бег</span>
            <span aria-hidden="true">·</span>
            <span>Shift / ПКМ — Рывок</span>
            <span aria-hidden="true">·</span>
            <span>Пробел — Прыжок</span>
            <span aria-hidden="true">·</span>
            <span>E — Циклоп</span>
            <span aria-hidden="true">·</span>
            <span>F / ЛКМ — Атака</span>
          </div>
        )}
      </footer>

      {/* Character Codex Modal (Mobile Scroll-Safe) */}
      {codexOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4 sm:p-6">
          <div className="w-full max-w-4xl max-h-[90dvh] flex flex-col bg-slate-900 border border-white/15 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Персонажи Острова Кронос
              </h2>
              <button
                type="button"
                onClick={() => setCodexOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-white rounded-lg cursor-pointer"
                aria-label="Закрыть кодекс"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 p-4 sm:p-6 overflow-y-auto">
              {CHARACTERS.map((char) => (
                <div
                  key={char.name}
                  className="bg-slate-950/75 border border-white/10 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-square bg-slate-800 overflow-hidden">
                    <img
                      src={char.image}
                      alt={char.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-1.5 flex-1">
                    <h3 className="font-display text-lg font-bold text-white">{char.name}</h3>
                    <p className="text-xs font-medium text-cyan-300">{char.role}</p>
                    <p className="text-xs text-slate-300 leading-relaxed">{char.bio}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
