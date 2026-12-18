import { useState } from 'react';
import { Globe, Play, RotateCcw, Users, Sliders, Volume2, VolumeX, X, User, Cloud, Trophy, BookmarkPlus } from 'lucide-react';
import { GraphicsQuality } from '../game/types';
import { YandexProfile } from '../game/yandex';

interface TitleOverlayProps {
  hasSave: boolean;
  quality: GraphicsQuality;
  muted: boolean;
  touchMode: boolean;
  lang?: 'ru' | 'en';
  yandexProfile?: YandexProfile;
  canShortcut?: boolean;
  onAddShortcut?: () => void;
  onOpenLeaderboard?: () => void;
  onYandexLogin?: () => void;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenMultiplayer: () => void;
  onChangeQuality: (q: GraphicsQuality) => void;
  onToggleMute: () => void;
}

const CHARACTERS = [
  {
    name: 'Соник',
    nameEn: 'Sonic',
    role: 'Сверхзвуковой Герой',
    roleEn: 'Supersonic Hero',
    image: './src/assets/images/portrait_hero_sonic_1797257659055.jpg',
    bio: 'Обладает физикой инерционного разгона, воздушным рывком (Air Boost) и способностью бегать по вертикальным монолитам 90°. Может пробудить Супер-Форму, собрав 7 Изумрудов Хаоса.',
    bioEn: 'Masters momentum acceleration, Air Boost, and 90-degree vertical wall runs. Can awaken Super Form with all 7 Chaos Emeralds.',
  },
  {
    name: 'Сейдж',
    nameEn: 'Sage',
    role: 'Кибер-Страж Рубежа',
    roleEn: 'Cyber Guardian',
    image: './src/assets/images/portrait_cyber_sage_1797257659068.jpg',
    bio: 'Загадочный искусственный интеллект островов Звездопада. Управляет защитными системами и предостерегает Соника перед пробуждением Колосса «Гиганто».',
    bioEn: 'Mysterious guardian system of the Starfall Islands. Controls ancient defenses and warns heroes before Giganto awakens.',
  },
  {
    name: 'Тейлз',
    nameEn: 'Tails',
    role: 'Механик и Изобретатель',
    roleEn: 'Mechanic & Inventor',
    image: './src/assets/images/portrait_fox_tails_1797257660247.jpg',
    bio: 'Верный напарник Соника с двумя вращающимися хвостами. Расшифровывает технологию древних башен и помогает калибровать энергополе Циклопа.',
    bioEn: 'Loyal companion with twin spinning tails. Deciphers ancient tower tech and calibrates the Cyloop energy field.',
  },
];

export function TitleOverlay({
  hasSave,
  quality,
  muted,
  touchMode,
  lang = 'ru',
  yandexProfile,
  canShortcut = false,
  onAddShortcut,
  onOpenLeaderboard,
  onYandexLogin,
  onStartNew,
  onContinue,
  onOpenMultiplayer,
  onChangeQuality,
  onToggleMute,
}: TitleOverlayProps) {
  const [codexOpen, setCodexOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const en = lang === 'en';

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between bg-slate-950 overflow-y-auto">
      {/* Full-bleed Key Art Backdrop */}
      <img
        src="./src/assets/images/title_key_art_1797257657945.jpg"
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

        <div className="flex items-center gap-2.5 sm:gap-4">
          {yandexProfile?.available &&
            (yandexProfile.authorized ? (
              <div className="min-h-[44px] flex items-center gap-2 px-2.5 sm:px-3 rounded-xl bg-slate-900/90 border border-amber-400/40 shrink-0">
                {yandexProfile.avatarUrl ? (
                  <img
                    src={yandexProfile.avatarUrl}
                    alt={yandexProfile.name || (en ? 'Yandex Profile' : 'Профиль Яндекс')}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover border border-amber-300/60"
                  />
                ) : (
                  <User className="w-4 h-4 text-amber-300" />
                )}
                <span className="hidden md:inline text-xs font-semibold text-white max-w-[120px] truncate">
                  {yandexProfile.name || (en ? 'Player' : 'Яндекс Игрок')}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="min-h-[44px] flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-950 bg-amber-300 hover:bg-amber-200 border border-amber-200/80 rounded-xl active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">{en ? 'Sign in · Cloud' : 'Войти в Яндекс'}</span>
                <span className="sm:hidden">{en ? 'Sign in' : 'Яндекс'}</span>
              </button>
            ))}
          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="min-h-[44px] flex items-center gap-1.5 px-2.5 text-xs sm:text-sm font-medium text-amber-200 hover:text-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={en ? 'Leaderboard' : 'Таблица лидеров'}
            >
              <Trophy className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">{en ? 'Leaders' : 'Лидеры'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCodexOpen(true)}
            className="min-h-[44px] px-2 text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {en ? 'Heroes' : 'Персонажи'}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={muted ? (en ? 'Unmute' : 'Включить звук') : (en ? 'Mute' : 'Выключить звук')}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="hidden sm:inline">
              {muted ? (en ? 'Sound off' : 'Звук выкл.') : en ? 'Sound on' : 'Звук вкл.'}
            </span>
          </button>
          <button
            type="button"
            onClick={hasSave ? onContinue : onStartNew}
            className="hidden sm:inline-flex min-h-[44px] items-center px-5 py-2 text-sm font-bold text-slate-950 bg-gradient-to-b from-cyan-300 to-cyan-500 hover:from-cyan-200 hover:to-cyan-400 border border-cyan-200/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_6px_18px_rgba(6,182,212,0.3)] rounded-xl active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {hasSave ? (en ? 'Continue' : 'Продолжить игру') : en ? 'Play now' : 'Играть сейчас'}
          </button>
        </div>
      </header>

      {/* Main Hero Split */}
      <main className="relative z-10 flex-1 flex items-center px-5 sm:px-8 md:px-14 py-6">
        <div className="max-w-2xl space-y-4 sm:space-y-6 w-full">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-medium text-cyan-300 tracking-wide">
            <span>{en ? 'Kronos Island' : 'Остров Кронос'}</span>
            <span aria-hidden="true">·</span>
            <span>{en ? 'Open 3D World' : 'Открытый 3D Мир'}</span>
            <span aria-hidden="true">·</span>
            <span>{touchMode ? (en ? 'Touch + 60 FPS' : 'Сенсор + 60 FPS') : en ? '4K RTX Shaders' : '4K RTX Шейдеры'}</span>
          </div>

          <h1
            className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {en ? 'Supersonic Open-World Frontier' : 'Сверхзвуковой рубеж открытого мира'}
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed max-w-xl">
            {en
              ? 'Explore the ancient ruins of Kronos Island, build momentum, break through with Air Boost, run up vertical 90° towers, and defeat Guardians with Cyloop.'
              : 'Исследуй древние руины острова Кронос, разгоняйся с физикой инерции, прорывайся в воздушном рывке, бегай по вертикальным башням 90° и сокрушай Стражей с помощью Циклопа.'}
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
                <span>{en ? 'Continue' : 'Продолжить'}</span>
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
              <span>{hasSave ? (en ? 'New Game' : 'Новая игра') : en ? 'Start Game' : 'Начать игру'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenMultiplayer}
              className="min-h-[48px] flex-1 sm:flex-none flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-bold text-emerald-100 bg-gradient-to-b from-emerald-500/35 to-teal-700/45 hover:from-emerald-400/45 hover:to-teal-600/55 border border-emerald-400/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_24px_rgba(16,185,129,0.25)] rounded-xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-4 h-4 text-emerald-300" />
              <span>
                {yandexProfile?.available
                  ? en
                    ? 'Heroes & Ghost Races'
                    : 'Герои и Гонки-призраки'
                  : en
                  ? 'Multiplayer · Kronos + Ares'
                  : 'Мультиплеер · Кронос + Арес'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCodexOpen(true)}
              className="min-h-[48px] w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-100 bg-gradient-to-b from-slate-800/95 to-slate-950/95 hover:from-slate-700/95 hover:to-slate-900/95 border border-white/15 hover:border-cyan-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_6px_16px_rgba(0,0,0,0.45)] rounded-xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>{en ? 'Hero Codex' : 'Кодекс героев'}</span>
            </button>

            {canShortcut && onAddShortcut && (
              <button
                type="button"
                onClick={onAddShortcut}
                className="min-h-[48px] w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 rounded-xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
                <span>{en ? 'Add shortcut (+25)' : 'На экран (+25 колец)'}</span>
              </button>
            )}
          </div>

          {/* Graphics Quality Selector */}
          <div className="pt-2 space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Sliders className="w-3.5 h-3.5" />
              <span>{en ? 'Graphics & Reflections' : 'Качество графики и отражений'}</span>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-950/90 border border-white/12 rounded-xl shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]">
              {(
                [
                  { id: 'ultra4k', label: en ? '4K RTX Ultra' : '4K RTX Ультра' },
                  { id: 'high', label: en ? 'High' : 'Высокое' },
                  { id: 'performance', label: en ? '60 FPS Mobile' : '60 FPS Мобильный' },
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
          <span>
            {en
              ? 'Left: Joystick · Swipe screen: Camera · Right: Jump, Boost, Cyloop, Attack'
              : 'Слева: джойстик бега · Свайп по экрану: камера · Справа: Прыжок, Рывок, Циклоп и Атака'}
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <span>{en ? 'WASD — Move' : 'WASD — Бег'}</span>
            <span aria-hidden="true">·</span>
            <span>{en ? 'Shift / RMB — Boost' : 'Shift / ПКМ — Рывок'}</span>
            <span aria-hidden="true">·</span>
            <span>{en ? 'Space — Jump' : 'Пробел — Прыжок'}</span>
            <span aria-hidden="true">·</span>
            <span>{en ? 'E — Cyloop' : 'E — Циклоп'}</span>
            <span aria-hidden="true">·</span>
            <span>{en ? 'F / LMB — Attack' : 'F / ЛКМ — Атака'}</span>
            <span aria-hidden="true">·</span>
            <span>{en ? 'M — Map' : 'M — Карта'}</span>
          </div>
        )}
      </footer>

      {/* Yandex Auth Benefits Modal (Requirement 1.2.1 & 1.2.2) */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4">
          <div className="w-full max-w-md bg-slate-900 border border-amber-400/40 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  {en ? 'Sign in with Yandex ID' : 'Вход через Яндекс ID'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {en
                    ? 'You can keep playing as a guest with local saves, or sign in for:'
                    : 'Можно играть без входа (прогресс сохранится в браузере), а авторизация даёт:'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-white rounded-lg cursor-pointer"
                aria-label={en ? 'Close' : 'Закрыть'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-200">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/80 border border-white/10">
                <Cloud className="w-5 h-5 text-cyan-300 shrink-0" />
                <span>
                  {en
                    ? 'Cloud saves — continue your progress on any device'
                    : 'Облачные сохранения — перенос прогресса между устройствами'}
                </span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/80 border border-white/10">
                <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
                <span>
                  {en
                    ? 'Leaderboards — compete for the top score'
                    : 'Таблица рекордов — участие в общем рейтинге игроков'}
                </span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/80 border border-white/10">
                <User className="w-5 h-5 text-emerald-300 shrink-0" />
                <span>
                  {en
                    ? 'Your nickname & avatar in ghost races'
                    : 'Ваш ник и аватар в асинхронных гонках-призраках'}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setAuthModalOpen(false);
                  onYandexLogin?.();
                }}
                className="min-h-[48px] w-full py-3 text-sm font-bold text-slate-950 bg-amber-300 hover:bg-amber-200 border border-amber-200/80 rounded-xl active:scale-[0.98] transition-all cursor-pointer"
              >
                {en ? 'Sign in with Yandex ID' : 'Войти через Яндекс ID'}
              </button>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="min-h-[44px] w-full py-2.5 text-sm font-semibold text-slate-300 bg-slate-950 hover:bg-slate-800 border border-white/12 rounded-xl cursor-pointer"
              >
                {en ? 'Continue as Guest' : 'Продолжить без входа'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Character Codex Modal (Mobile Scroll-Safe) */}
      {codexOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4 sm:p-6">
          <div className="w-full max-w-4xl max-h-[90dvh] flex flex-col bg-slate-900 border border-white/15 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {en ? 'Heroes of Kronos Island' : 'Персонажи Острова Кронос'}
              </h2>
              <button
                type="button"
                onClick={() => setCodexOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-white rounded-lg cursor-pointer"
                aria-label={en ? 'Close codex' : 'Закрыть кодекс'}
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
                      alt={en ? char.nameEn : char.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-1.5 flex-1">
                    <h3 className="font-display text-lg font-bold text-white">
                      {en ? char.nameEn : char.name}
                    </h3>
                    <p className="text-xs font-medium text-cyan-300">{en ? char.roleEn : char.role}</p>
                    <p className="text-xs text-slate-300 leading-relaxed">{en ? char.bioEn : char.bio}</p>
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
