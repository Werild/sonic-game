import { useState } from 'react';
import {
  Globe,
  Play,
  RotateCcw,
  Users,
  Sliders,
  Volume2,
  VolumeX,
  X,
  User,
  Cloud,
  Trophy,
  BookmarkPlus,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { AntiAliasingMode, GraphicsQuality } from '../game/types';
import { YandexProfile } from '../game/yandex';

interface TitleOverlayProps {
  hasSave: boolean;
  quality: GraphicsQuality;
  rtxEnabled: boolean;
  aaMode: AntiAliasingMode;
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
  onOpenStory?: () => void;
  onOpenMultiplayer: () => void;
  onChangeQuality: (q: GraphicsQuality) => void;
  onToggleRtx: () => void;
  onChangeAaMode: (mode: AntiAliasingMode) => void;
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

const AIRY_GLASS =
  'bg-slate-900/24 backdrop-blur-2xl border border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_64px_rgba(8,22,44,0.34)]';
const AIRY_MODAL =
  'bg-slate-900/38 backdrop-blur-2xl border border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_72px_rgba(8,22,44,0.45)]';
const AIRY_MIST =
  'bg-white/10 hover:bg-white/18 border border-white/16 hover:border-white/30 text-white/90 hover:text-white transition-all';
const TX = '[text-shadow:0_1px_3px_rgba(8,20,40,0.52)]';

export function TitleOverlay({
  hasSave,
  quality,
  rtxEnabled,
  aaMode,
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
  onOpenStory,
  onOpenMultiplayer,
  onChangeQuality,
  onToggleRtx,
  onChangeAaMode,
  onToggleMute,
}: TitleOverlayProps) {
  const [codexOpen, setCodexOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const en = lang === 'en';

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto">
      {/* Subtle atmospheric sky-mist veil over live 3D Kronos scene (keeps hero & sunlit ruins crisp) */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 82% 24%, rgba(186,230,253,0.14) 0%, transparent 44%), linear-gradient(106deg, rgba(10,28,54,0.62) 0%, rgba(14,38,70,0.28) 46%, rgba(12,34,62,0.06) 100%)',
        }}
      />

      {/* Airy Sky-Glass Top Navigation Bar */}
      <header
        className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-8 py-3.5 bg-slate-900/18 backdrop-blur-xl border-b border-white/15 shrink-0"
        style={{ paddingTop: 'max(0.875rem, env(safe-area-inset-top, 0px))' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-sky-200/18 border border-sky-100/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-sky-100" />
          </div>
          <span className={`font-display text-xs sm:text-lg font-bold tracking-wider text-white whitespace-nowrap shrink-0 ${TX}`}>
            STARFALL FRONTIERS
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {yandexProfile?.available &&
            (yandexProfile.authorized ? (
              <div className="min-h-[42px] flex items-center gap-2 px-2.5 sm:px-3 rounded-xl bg-white/12 border border-amber-200/35 shrink-0">
                {yandexProfile.avatarUrl ? (
                  <img
                    src={yandexProfile.avatarUrl}
                    alt={yandexProfile.name || (en ? 'Yandex Profile' : 'Профиль Яндекс')}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-amber-200/60"
                  />
                ) : (
                  <User className="w-4 h-4 text-amber-200" />
                )}
                <span className="hidden md:inline text-xs font-semibold text-white max-w-[120px] truncate">
                  {yandexProfile.name || (en ? 'Player' : 'Яндекс Игрок')}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="min-h-[42px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-50 bg-amber-200/20 hover:bg-amber-200/30 border border-amber-100/35 rounded-xl active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4 text-amber-200" />
                <span className="hidden sm:inline">{en ? 'Sign in · Cloud' : 'Войти в Яндекс'}</span>
                <span className="sm:hidden">{en ? 'Sign in' : 'Яндекс'}</span>
              </button>
            ))}

          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className={`min-h-[42px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${AIRY_MIST}`}
              aria-label={en ? 'Leaderboard' : 'Таблица лидеров'}
            >
              <Trophy className="w-4 h-4 text-amber-200" />
              <span className="hidden sm:inline">{en ? 'Leaders' : 'Лидеры'}</span>
            </button>
          )}

          {onOpenStory && (
            <button
              type="button"
              onClick={onOpenStory}
              className={`min-h-[42px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${AIRY_MIST}`}
              aria-label={en ? 'Story Comic' : 'Сюжет (комикс)'}
            >
              <BookOpen className="w-4 h-4 text-amber-200" />
              <span className="hidden sm:inline">{en ? 'Story' : 'Сюжет'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCodexOpen(true)}
            className={`min-h-[42px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${AIRY_MIST}`}
          >
            <Users className="w-4 h-4 text-sky-200" />
            <span className="hidden sm:inline">{en ? 'Heroes' : 'Персонажи'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[42px] min-w-[42px] flex items-center justify-center gap-1.5 px-2.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${AIRY_MIST}`}
            aria-label={muted ? (en ? 'Unmute' : 'Включить звук') : en ? 'Mute' : 'Выключить звук'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-white/75" /> : <Volume2 className="w-4 h-4 text-sky-100" />}
            <span className="hidden md:inline">
              {muted ? (en ? 'Muted' : 'Звук выкл.') : en ? 'Sound' : 'Звук'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Hero Airy Frosted Card (leaves right side clear for live animated 3D hero!) */}
      <main className="relative z-10 flex-1 flex items-end md:items-center px-4 sm:px-8 md:px-12 py-5 sm:py-8">
        <div className={`w-full max-w-[540px] rounded-3xl p-5 sm:p-7 space-y-5 ${AIRY_GLASS}`}>
          <div className="space-y-3">
            <div className={`flex flex-wrap items-center gap-2 text-xs font-medium text-sky-100/90 tracking-wide ${TX}`}>
              <span>{en ? 'Kronos Island' : 'Остров Кронос'}</span>
              <span className="text-white/45" aria-hidden="true">·</span>
              <span>{en ? 'Ares City' : 'Город Арес'}</span>
              <span className="text-white/45" aria-hidden="true">·</span>
              <span>{touchMode ? (en ? 'Touch + 60 FPS' : 'Сенсор + 60 FPS') : en ? 'Open 3D World' : 'Открытый 3D Мир'}</span>
            </div>

            <h1
              className="font-display text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight text-white leading-[1.08] [text-shadow:0_2px_18px_rgba(8,22,48,0.45)]"
              style={{ textWrap: 'balance' }}
            >
              {en ? 'Supersonic Open-World Frontier' : 'Сверхзвуковой рубеж открытого мира'}
            </h1>

            <p className={`text-sm sm:text-[15px] text-sky-50/88 leading-relaxed ${TX}`}>
              {en
                ? 'Explore Kronos Island and Ares City, build momentum with Air Boost, scale 90° monoliths, and challenge Guardians and rivals.'
                : 'Исследуй остров Кронос и Город Арес, разгоняйся с физикой инерции, бегай по башням 90°, сражайся в Колизее и сокрушай Стражей.'}
            </p>
          </div>

          {/* Primary Actions (>= 44px touch targets) */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {hasSave ? (
                <>
                  <button
                    type="button"
                    onClick={onContinue}
                    className="min-h-[48px] flex-1 flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-bold text-slate-900 bg-white/92 hover:bg-white border border-white shadow-[0_10px_28px_rgba(186,230,253,0.34)] rounded-2xl active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{en ? 'Continue' : 'Продолжить игру'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStartNew}
                    className={`min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-2xl active:scale-[0.98] whitespace-nowrap cursor-pointer ${AIRY_MIST}`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{en ? 'New Game' : 'Новая игра'}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onStartNew}
                  className="min-h-[48px] flex-1 flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-bold text-slate-900 bg-white/92 hover:bg-white border border-white shadow-[0_10px_28px_rgba(186,230,253,0.34)] rounded-2xl active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{en ? 'Start Adventure' : 'Начать приключение'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenMultiplayer}
                className="min-h-[46px] flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-emerald-50 bg-emerald-200/18 hover:bg-emerald-200/28 border border-emerald-100/35 rounded-2xl active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                <Globe className="w-4 h-4 text-emerald-200 shrink-0" />
                <span className="truncate">
                  {yandexProfile?.available
                    ? en
                      ? 'Heroes & Ghost Races'
                      : 'Герои и Гонки-призраки'
                    : en
                    ? 'Multiplayer · Kronos + Ares'
                    : 'Мультиплеер · Кронос + Арес'}
                </span>
              </button>

              {canShortcut && onAddShortcut && (
                <button
                  type="button"
                  onClick={onAddShortcut}
                  className="min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-amber-50 bg-amber-200/18 hover:bg-amber-200/28 border border-amber-100/35 rounded-2xl active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                >
                  <BookmarkPlus className="w-4 h-4 text-amber-200" />
                  <span>{en ? '+25 Rings' : 'Ярлык (+25 колец)'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Airy Graphics Quality, RTX & Anti-Aliasing Panel */}
          <div className="pt-2.5 border-t border-white/14 space-y-2.5">
            <div className="space-y-1.5">
              <div className={`flex items-center gap-2 text-[11px] font-medium text-sky-100/80 ${TX}`}>
                <Sliders className="w-3.5 h-3.5 text-sky-200" />
                <span>{en ? 'Graphics Quality' : 'Качество графики'}</span>
              </div>
              <div className="grid grid-cols-4 gap-1 p-1 bg-white/8 border border-white/15 rounded-2xl">
                {(
                  [
                    { id: 'extreme', label: en ? 'Extreme' : 'Экстрим' },
                    { id: 'high', label: en ? 'High' : 'Высокие' },
                    { id: 'medium', label: en ? 'Medium' : 'Средние' },
                    { id: 'low', label: en ? 'Low' : 'Низкие' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeQuality(opt.id)}
                    className={`min-h-[36px] px-1.5 py-1.5 text-[11px] font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                      quality === opt.id
                        ? 'bg-sky-100/92 text-slate-900 shadow-[0_4px_14px_rgba(186,230,253,0.28)]'
                        : 'text-white/80 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-[auto_1fr] gap-2 items-center">
              <button
                type="button"
                onClick={onToggleRtx}
                className={`min-h-[36px] min-w-[104px] px-3 py-1.5 text-[11px] font-semibold rounded-xl border transition-all whitespace-nowrap cursor-pointer ${
                  rtxEnabled
                    ? 'bg-sky-100/92 text-slate-900 border-white shadow-[0_4px_14px_rgba(186,230,253,0.32)]'
                    : 'bg-white/8 text-white/80 border-white/15 hover:bg-white/14 hover:text-white'
                }`}
              >
                {rtxEnabled ? (en ? 'RTX: On' : 'RTX: Вкл') : en ? 'RTX: Off' : 'RTX: Выкл'}
              </button>

              <div className="flex items-center gap-1 p-1 bg-white/8 border border-white/15 rounded-xl">
                <span className={`hidden sm:inline text-[10px] font-medium text-sky-100/70 pl-1.5 pr-1 ${TX}`}>
                  {en ? 'AA' : 'Сглаж.'}
                </span>
                {(
                  [
                    { id: 'off', label: en ? 'Off' : 'Выкл' },
                    { id: 'fxaa', label: 'FXAA' },
                    { id: 'smaa', label: 'SMAA' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeAaMode(opt.id)}
                    className={`flex-1 min-h-[28px] px-2 py-1 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                      aaMode === opt.id
                        ? 'bg-sky-100/92 text-slate-900 shadow-[0_3px_10px_rgba(186,230,253,0.24)]'
                        : 'text-white/75 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Quiet Airy Sky Footer */}
      <footer
        className="relative z-10 px-5 sm:px-8 py-3 bg-slate-900/14 backdrop-blur-md border-t border-white/12 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/78 shrink-0"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
      >
        {touchMode ? (
          <span className={TX}>
            {en
              ? 'Left: Joystick · Swipe: Camera · Right: Jump, Boost, Cyloop, Attack'
              : 'Слева: джойстик бега · Свайп: камера · Справа: Прыжок, Рывок, Циклоп и Удар'}
          </span>
        ) : (
          <div className={`flex flex-wrap items-center gap-x-3.5 gap-y-1 ${TX}`}>
            <span>{en ? 'WASD — Move' : 'WASD — Бег'}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span>{en ? 'Shift / RMB — Boost' : 'Shift / ПКМ — Рывок'}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span>{en ? 'Space — Jump' : 'Пробел — Прыжок'}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span>{en ? 'E — Cyloop' : 'E — Циклоп'}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span>{en ? 'F / LMB — Strike' : 'F / ЛКМ — Удары'}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span>{en ? 'M — Map' : 'M — Карта'}</span>
          </div>
        )}
      </footer>

      {/* Yandex Auth Benefits Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/38 backdrop-blur-md p-4">
          <div className={`w-full max-w-md rounded-3xl p-6 space-y-5 ${AIRY_MODAL}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  {en ? 'Sign in with Yandex ID' : 'Вход через Яндекс ID'}
                </h2>
                <p className="text-xs text-sky-100/75 mt-1">
                  {en
                    ? 'You can keep playing as a guest with local saves, or sign in for:'
                    : 'Можно играть без входа (прогресс сохранится в браузере), а авторизация даёт:'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-white/75 hover:text-white bg-white/8 hover:bg-white/15 border border-white/15 rounded-xl cursor-pointer"
                aria-label={en ? 'Close' : 'Закрыть'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm text-white/90">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/8 border border-white/15">
                <Cloud className="w-5 h-5 text-sky-200 shrink-0" />
                <span>
                  {en
                    ? 'Cloud saves — continue your progress on any device'
                    : 'Облачные сохранения — перенос прогресса между устройствами'}
                </span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/8 border border-white/15">
                <Trophy className="w-5 h-5 text-amber-200 shrink-0" />
                <span>
                  {en
                    ? 'Leaderboards — compete for the top score'
                    : 'Таблица рекордов — участие в общем рейтинге игроков'}
                </span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/8 border border-white/15">
                <User className="w-5 h-5 text-emerald-200 shrink-0" />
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
                className="min-h-[48px] w-full py-3 text-sm font-bold text-slate-900 bg-white/92 hover:bg-white border border-white rounded-2xl shadow-[0_10px_24px_rgba(186,230,253,0.3)] active:scale-[0.98] transition-all cursor-pointer"
              >
                {en ? 'Sign in with Yandex ID' : 'Войти через Яндекс ID'}
              </button>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className={`min-h-[44px] w-full py-2.5 text-sm font-semibold rounded-2xl cursor-pointer ${AIRY_MIST}`}
              >
                {en ? 'Continue as Guest' : 'Продолжить без входа'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Character Codex Modal (Airy Sky-Glass) */}
      {codexOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/38 backdrop-blur-md p-4 sm:p-6">
          <div className={`w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-3xl overflow-hidden ${AIRY_MODAL}`}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/14 bg-white/5 shrink-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {en ? 'Heroes of Kronos Island' : 'Персонажи Острова Кронос'}
              </h2>
              <button
                type="button"
                onClick={() => setCodexOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-white/75 hover:text-white bg-white/8 hover:bg-white/16 border border-white/15 rounded-xl cursor-pointer"
                aria-label={en ? 'Close codex' : 'Закрыть кодекс'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 p-4 sm:p-6 overflow-y-auto">
              {CHARACTERS.map((char) => (
                <div
                  key={char.name}
                  className="bg-white/8 border border-white/15 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-square bg-slate-900/40 overflow-hidden">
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
                    <p className="text-xs font-medium text-sky-200">{en ? char.roleEn : char.role}</p>
                    <p className="text-xs text-white/80 leading-relaxed">{en ? char.bioEn : char.bio}</p>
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
