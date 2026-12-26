import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FastForward,
  Play,
  X,
} from 'lucide-react';

interface ComicPanelData {
  id: number;
  accentColor: string;
  chapterRu: string;
  chapterEn: string;
  titleRu: string;
  titleEn: string;
  questionRu: string;
  questionEn: string;
  narrationRu: string;
  narrationEn: string;
  speakerRu?: string;
  speakerEn?: string;
  speechRu?: string;
  speechEn?: string;
  speechSide?: 'left' | 'right';
}

const COMIC_PANELS: ComicPanelData[] = [
  {
    id: 1,
    accentColor: '#38bdf8',
    chapterRu: 'Глава 1',
    chapterEn: 'Chapter 1',
    titleRu: 'Портал в небе',
    titleEn: 'Rift in the Sky',
    questionRu: 'Почему мы на острове',
    questionEn: 'Why we are here',
    narrationRu:
      'Соник и Тейлз летели к таинственному архипелагу Звездопада. Над облаками внезапно вспыхнул древний кибер-портал — вихрь затянул самолёт и разлучил друзей.',
    narrationEn:
      'Sonic and Tails flew toward the mysterious Starfall Islands. Suddenly an ancient cyber-portal tore open across the sky, pulling their plane inside and splitting them apart.',
    speakerRu: 'Тейлз',
    speakerEn: 'Tails',
    speechRu: 'Соник, приборы сходят с ума! Нас тянет прямо в портал!',
    speechEn: 'Sonic, the instruments are going crazy! It is pulling us right in!',
    speechSide: 'right',
  },
  {
    id: 2,
    accentColor: '#f59e0b',
    chapterRu: 'Глава 2',
    chapterEn: 'Chapter 2',
    titleRu: 'Раскол Изумрудов',
    titleEn: 'The Emeralds Scatter',
    questionRu: 'Где Изумруды Хаоса',
    questionEn: 'Where the Emeralds went',
    narrationRu:
      'Вспышка расколола энергетический щит острова Кронос. Все семь Изумрудов Хаоса вырвались из вихря и разлетелись кометами — к древним башням, руинам и запечатанным кибер-порталам.',
    narrationEn:
      'The blast shattered the shield above Kronos Island. All seven Chaos Emeralds burst out like meteors, scattering across ancient towers, ruins, and sealed cyberspace portals.',
    speakerRu: 'Соник',
    speakerEn: 'Sonic',
    speechRu: 'Семь вспышек... Изумруды разбросало по всему острову!',
    speechEn: 'Seven flashes... The Emeralds scattered all over the island!',
    speechSide: 'left',
  },
  {
    id: 3,
    accentColor: '#22d3ee',
    chapterRu: 'Глава 3',
    chapterEn: 'Chapter 3',
    titleRu: 'Голос Сейдж',
    titleEn: 'Warning from Sage',
    questionRu: 'Что мы здесь делаем',
    questionEn: 'What we must do',
    narrationRu:
      'Очнувшись среди зелёных холмов Кроноса, Соник встречает Сейдж — кибер-стража древней системы. Сеть острова вышла из-под контроля и удерживает Тейлза внутри цифрового пространства.',
    narrationEn:
      'Waking up on the green hills of Kronos, Sonic meets Sage, the cyber guardian of the ancient network. The system is destabilizing and has trapped Tails inside cyberspace.',
    speakerRu: 'Сейдж',
    speakerEn: 'Sage',
    speechRu: 'Остров в ловушке сбоя. Найди семь Изумрудов — только так ты освободишь Тейлза.',
    speechEn: 'The island is locked in a glitch. Gather all seven Emeralds to free Tails.',
    speechSide: 'right',
  },
  {
    id: 4,
    accentColor: '#f87171',
    chapterRu: 'Глава 4',
    chapterEn: 'Chapter 4',
    titleRu: 'Колосс «Гиганто»',
    titleEn: 'Titan Giganto',
    questionRu: 'Зачем нужен этот босс',
    questionEn: 'Why this boss stands in our way',
    narrationRu:
      'Над северной Цитаделью просыпается древний Титан «Гиганто». Когда-то он защищал остров, но теперь подпитывает барьер и никого не выпускает. Обычные удары его броню не пробьют.',
    narrationEn:
      'Above the northern Citadel, the ancient Titan Giganto awakens. Once a protector, it now fuels the barrier trapping everyone inside. Normal attacks cannot pierce its armor.',
    speakerRu: 'Сейдж',
    speakerEn: 'Sage',
    speechRu: 'Пока «Гиганто» активен, путь с острова закрыт. Тебе нужна сила Супер-Формы.',
    speechEn: 'As long as Giganto stands, the island stays sealed. You will need Super Form.',
    speechSide: 'left',
  },
  {
    id: 5,
    accentColor: '#facc15',
    chapterRu: 'Глава 5',
    chapterEn: 'Chapter 5',
    titleRu: 'Путь к Супер-Форме',
    titleEn: 'Road to Super Form',
    questionRu: 'Главная цель',
    questionEn: 'Our mission',
    narrationRu:
      'Время выжать полную скорость! Исследуй Кронос и Город Арес, открывай порталы и проходи петли, собери все 7 Изумрудов Хаоса, пробуди золотую Супер-Форму и сокруши «Гиганто».',
    narrationEn:
      'Time to hit top speed! Race across Kronos and Ares City, clear portals and sky loops, gather all 7 Chaos Emeralds, awaken golden Super Form, and bring Giganto down.',
    speakerRu: 'Соник',
    speakerEn: 'Sonic',
    speechRu: 'Семь Изумрудов, гигантский босс и спасение Тейлза? Погнали!',
    speechEn: 'Seven Emeralds, a giant boss, and saving Tails? Let us roll!',
    speechSide: 'right',
  },
];

interface StoryComicOverlayProps {
  lang?: 'ru' | 'en';
  isReplay?: boolean;
  onSelectPanel?: (idx: number) => void;
  onFinish: () => void;
  onClose?: () => void;
}

export function StoryComicOverlay({
  lang = 'ru',
  isReplay = false,
  onSelectPanel,
  onFinish,
  onClose,
}: StoryComicOverlayProps) {
  const en = lang === 'en';
  const [activeIdx, setActiveIdx] = useState(0);
  const [hudHidden, setHudHidden] = useState(false);
  const [flashKey, setFlashKey] = useState(0);

  const panel = COMIC_PANELS[activeIdx];
  const isLast = activeIdx === COMIC_PANELS.length - 1;

  const goToPanel = (idx: number) => {
    const next = Math.max(0, Math.min(COMIC_PANELS.length - 1, idx));
    setActiveIdx(next);
    setFlashKey((k) => k + 1);
    onSelectPanel?.(next);
  };

  const handleNext = () => {
    if (isLast) {
      if (isReplay && onClose) {
        onClose();
      } else {
        onFinish();
      }
      return;
    }
    goToPanel(activeIdx + 1);
  };

  const handlePrev = () => {
    if (activeIdx > 0) goToPanel(activeIdx - 1);
  };

  const handleSkipOrClose = () => {
    if (isReplay && onClose) {
      onClose();
    } else {
      onFinish();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleNext();
      } else if (e.code === 'ArrowLeft') {
        if (activeIdx > 0) {
          e.preventDefault();
          goToPanel(activeIdx - 1);
        }
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        setHudHidden((v) => !v);
      } else if (e.code === 'Escape') {
        e.preventDefault();
        handleSkipOrClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-between pointer-events-none text-slate-100 overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label={en ? 'Story Comic Prologue' : 'Сюжетный комикс'}
    >
      {/* Crisp graphic-novel ink vignette & halftone frame strictly on the outer edges */}
      <div
        className="fixed inset-0 pointer-events-none transition-all duration-500"
        style={{
          boxShadow: `inset 0 0 0 6px rgba(2, 6, 23, 0.92), inset 0 0 0 9px rgba(254, 243, 199, 0.9), inset 0 0 90px rgba(2, 6, 23, 0.62)`,
        }}
      />
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.18]"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 248, 230, 0.65) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
          maskImage: 'radial-gradient(ellipse 68% 64% at 50% 50%, transparent 58%, black 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 68% 64% at 50% 50%, transparent 58%, black 100%)',
        }}
      />
      <div
        key={flashKey}
        className="fixed inset-0 pointer-events-none animate-pulse"
        style={{
          background: `radial-gradient(circle at 50% 50%, transparent 45%, ${panel.accentColor}22 100%)`,
          animationDuration: '1.2s',
          animationIterationCount: 1,
        }}
      />

      {/* Top Comic Header Bar */}
      <header
        className="relative z-20 pointer-events-auto flex items-center justify-between gap-3 px-4 sm:px-7 py-3 shrink-0"
        style={{ paddingTop: 'max(0.95rem, env(safe-area-inset-top, 0px))' }}
      >
        <div className="flex items-center gap-3 min-w-0 bg-slate-950/72 backdrop-blur-md border-2 border-amber-100/85 shadow-[3px_3px_0_rgba(2,6,23,0.92)] px-3 py-1.5 rounded-sm">
          <div
            className="w-7 h-7 rounded-sm text-slate-950 flex items-center justify-center shrink-0"
            style={{ backgroundColor: panel.accentColor }}
          >
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-xs sm:text-sm font-bold tracking-wide text-white truncate">
              {en ? 'Starfall Frontiers · Prologue' : 'Starfall Frontiers · Пролог'}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-amber-100/90 tabular-nums whitespace-nowrap">
              <span>{en ? panel.chapterEn : panel.chapterRu}</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeIdx + 1} / {COMIC_PANELS.length}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setHudHidden((v) => !v)}
            className="min-h-[40px] px-3 py-2 flex items-center gap-1.5 rounded-sm bg-slate-950/72 hover:bg-slate-900/90 backdrop-blur-md text-white border-2 border-amber-100/80 shadow-[3px_3px_0_rgba(2,6,23,0.92)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            {hudHidden ? (
              <>
                <Eye className="w-4 h-4 text-amber-200" />
                <span className="hidden sm:inline">{en ? 'Show text' : 'Показать текст'}</span>
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4 text-sky-200" />
                <span className="hidden sm:inline">{en ? 'Clean view' : 'Скрыть текст'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSkipOrClose}
            className="min-h-[40px] px-3.5 py-2 flex items-center gap-1.5 rounded-sm bg-slate-950/72 hover:bg-slate-900/90 backdrop-blur-md text-white border-2 border-amber-100/80 shadow-[3px_3px_0_rgba(2,6,23,0.92)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            {isReplay ? (
              <>
                <X className="w-4 h-4 text-slate-200" />
                <span>{en ? 'Close' : 'Закрыть'}</span>
              </>
            ) : (
              <>
                <span>{en ? 'Skip' : 'Пропустить'}</span>
                <FastForward className="w-4 h-4 text-amber-200" />
              </>
            )}
          </button>
        </div>
      </header>

      {/* Open Live 3D Center Stage — Narration & Speech Balloons tucked neatly to corners */}
      <main className="relative z-10 flex-1 flex flex-col justify-between px-4 sm:px-7 py-2 min-h-0">
        {/* Desktop Narrator Caption Box (Top Left) */}
        {!hudHidden && (
          <div className="hidden sm:block pointer-events-auto max-w-[440px] bg-[#fff8e6] text-slate-950 border-[2.5px] border-slate-950 shadow-[5px_5px_0_rgba(2,6,23,0.9)] px-4 py-2.5 rounded-sm">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-slate-700 mb-0.5">
              <span
                className="inline-block w-2 h-2 rounded-full border border-slate-950 shrink-0"
                style={{ backgroundColor: panel.accentColor }}
              />
              <span>{en ? panel.chapterEn : panel.chapterRu}</span>
              <span aria-hidden="true">·</span>
              <span>{en ? panel.questionEn : panel.questionRu}</span>
            </div>
            <div className="font-display text-base font-bold text-slate-950 leading-tight mb-1">
              {en ? panel.titleEn : panel.titleRu}
            </div>
            <p className="text-[13px] font-medium text-slate-800 leading-snug">
              {en ? panel.narrationEn : panel.narrationRu}
            </p>
          </div>
        )}

        <div className="flex-1" />

        {/* Desktop Speech Balloon (Bottom Left or Right) */}
        {!hudHidden && panel.speechRu && panel.speechEn && (
          <div
            className={`hidden sm:flex ${
              panel.speechSide === 'right' ? 'justify-end' : 'justify-start'
            } pb-2`}
          >
            <div className="pointer-events-auto max-w-[390px] bg-white text-slate-950 border-[2.5px] border-slate-950 rounded-2xl shadow-[5px_5px_0_rgba(2,6,23,0.9)] px-4 py-2.5">
              <div className="text-[11px] font-bold tracking-wide text-slate-700 mb-0.5">
                {en ? panel.speakerEn : panel.speakerRu}:
              </div>
              <p className="text-[14px] font-semibold leading-snug text-slate-950">
                «{en ? panel.speechEn : panel.speechRu}»
              </p>
            </div>
          </div>
        )}

        {/* Mobile Compact Story Box (Bottom — keeps upper 3D frame totally clear) */}
        {!hudHidden && (
          <div className="sm:hidden pointer-events-auto bg-[#fff8e6]/96 text-slate-950 border-[2.5px] border-slate-950 shadow-[4px_4px_0_rgba(2,6,23,0.9)] p-3 space-y-1.5 rounded-sm mb-1">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-700">
              <span
                className="inline-block w-2 h-2 rounded-full border border-slate-950 shrink-0"
                style={{ backgroundColor: panel.accentColor }}
              />
              <span>
                {en ? panel.chapterEn : panel.chapterRu} · {en ? panel.questionEn : panel.questionRu}
              </span>
            </div>
            <div className="font-display text-sm font-bold text-slate-950 leading-tight">
              {en ? panel.titleEn : panel.titleRu}
            </div>
            <p className="text-xs font-medium text-slate-800 leading-snug">
              {en ? panel.narrationEn : panel.narrationRu}
            </p>
            {panel.speechRu && panel.speechEn && (
              <div className="pt-1.5 border-t border-slate-950/15 text-xs font-semibold text-slate-950">
                <span className="font-bold">{en ? panel.speakerEn : panel.speakerRu}:</span>{' '}
                «{en ? panel.speechEn : panel.speechRu}»
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom Controls & Live Panel Selector */}
      <footer
        className="relative z-20 pointer-events-auto px-4 sm:px-7 py-3 flex items-center justify-between gap-3 shrink-0"
        style={{ paddingBottom: 'max(0.95rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <button
          type="button"
          onClick={handlePrev}
          disabled={activeIdx === 0}
          className="min-h-[44px] px-4 py-2 flex items-center gap-1.5 rounded-sm bg-slate-950/80 hover:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed backdrop-blur-md text-white border-2 border-amber-100/80 shadow-[3px_3px_0_rgba(2,6,23,0.92)] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{en ? 'Back' : 'Назад'}</span>
        </button>

        {/* Chapter Panel Tabs (Desktop) */}
        <div className="hidden md:flex items-center gap-2 bg-slate-950/72 backdrop-blur-md border-2 border-amber-100/75 shadow-[3px_3px_0_rgba(2,6,23,0.9)] px-2.5 py-1.5 rounded-sm">
          {COMIC_PANELS.map((item, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToPanel(idx)}
                title={en ? item.titleEn : item.titleRu}
                aria-label={`${en ? 'Panel' : 'Кадр'} ${idx + 1}: ${en ? item.titleEn : item.titleRu}`}
                className={`min-h-[32px] px-3 py-1 rounded-sm font-display text-xs font-bold tabular-nums transition-all cursor-pointer flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  active
                    ? 'text-slate-950 shadow-[2px_2px_0_rgba(2,6,23,0.9)]'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
                style={active ? { backgroundColor: item.accentColor } : undefined}
              >
                <span>{String(item.id).padStart(2, '0')}</span>
                <span className="hidden lg:inline font-sans font-semibold text-[11px] max-w-[118px] truncate">
                  {en ? item.titleEn : item.titleRu}
                </span>
              </button>
            );
          })}
        </div>

        {/* Compact Mobile Dots */}
        <div className="flex md:hidden items-center gap-1.5 bg-slate-950/70 backdrop-blur-md px-2.5 py-2 rounded-sm border border-amber-100/50">
          {COMIC_PANELS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goToPanel(idx)}
              aria-label={`${en ? 'Panel' : 'Кадр'} ${idx + 1}`}
              className="h-2 rounded-full transition-all cursor-pointer"
              style={{
                width: idx === activeIdx ? '24px' : '8px',
                backgroundColor: idx === activeIdx ? item.accentColor : 'rgba(255,255,255,0.35)',
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleNext}
          className={`min-h-[44px] px-5 py-2 flex items-center gap-2 rounded-sm text-xs sm:text-sm font-bold transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white border-2 border-slate-950 shadow-[4px_4px_0_rgba(2,6,23,0.95)] ${
            isLast
              ? 'bg-amber-300 hover:bg-amber-200 text-slate-950'
              : 'bg-white hover:bg-sky-50 text-slate-950'
          }`}
        >
          {isLast ? (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>
                {isReplay
                  ? en
                    ? 'Done'
                    : 'Готово'
                  : en
                  ? 'Start Adventure'
                  : 'Начать приключение'}
              </span>
            </>
          ) : (
            <>
              <span>{en ? 'Next' : 'Далее'}</span>
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </button>
      </footer>
    </div>
  );
}
