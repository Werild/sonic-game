import { Trophy, User, X } from 'lucide-react';
import { LeaderboardEntry } from '../game/yandex';

interface LeaderboardModalProps {
  isOpen: boolean;
  loading: boolean;
  entries: LeaderboardEntry[];
  lang: 'ru' | 'en';
  showAuthHint: boolean;
  onRequestAuth?: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  isOpen,
  loading,
  entries,
  lang,
  showAuthHint,
  onRequestAuth,
  onClose,
}: LeaderboardModalProps) {
  if (!isOpen) return null;
  const en = lang === 'en';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/38 backdrop-blur-md p-4">
      <div className="w-full max-w-md max-h-[88dvh] flex flex-col bg-slate-900/38 backdrop-blur-2xl border border-white/22 rounded-3xl overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_72px_rgba(8,22,44,0.45)]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/14 bg-white/5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-200/18 border border-amber-100/30 flex items-center justify-center">
              <Trophy className="w-4 h-4 text-amber-200" />
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              {en ? 'Leaderboard' : 'Таблица лидеров'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-white/75 hover:text-white bg-white/8 hover:bg-white/16 border border-white/15 rounded-xl cursor-pointer transition-colors"
            aria-label={en ? 'Close leaderboard' : 'Закрыть таблицу лидеров'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
          {showAuthHint && (
            <div className="p-3.5 rounded-2xl bg-amber-200/15 border border-amber-100/30 flex items-center justify-between gap-3">
              <p className="text-xs text-amber-50/90 leading-snug">
                {en
                  ? 'Sign in with Yandex ID to save your score to the global ranking.'
                  : 'Войдите через Яндекс ID, чтобы попасть в общий рейтинг.'}
              </p>
              {onRequestAuth && (
                <button
                  type="button"
                  onClick={onRequestAuth}
                  className="min-h-[38px] px-3.5 py-1.5 text-xs font-bold text-slate-900 bg-white/90 hover:bg-white rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {en ? 'Sign in' : 'Войти'}
                </button>
              )}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-sm text-sky-100/75">
              {en ? 'Loading scores...' : 'Загрузка рекордов...'}
            </div>
          ) : entries.length === 0 ? (
            <div className="py-10 text-center text-sm text-sky-100/80 space-y-1">
              <p>{en ? 'No records yet.' : 'Пока нет записей в рейтинге.'}</p>
              <p className="text-xs text-white/55">
                {en
                  ? 'Score points in Kronos Island to appear here!'
                  : 'Набирайте очки на острове Кронос, чтобы стать первым!'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => (
                <div
                  key={`${entry.rank}-${entry.name}-${entry.score}`}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border ${
                    entry.isSelf
                      ? 'bg-sky-200/20 border-sky-100/45 text-white'
                      : 'bg-white/8 border-white/14 text-white/90'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-display text-sm font-bold w-6 text-center tabular-nums shrink-0 ${
                        entry.rank === 1
                          ? 'text-amber-200'
                          : entry.rank === 2
                          ? 'text-sky-100'
                          : entry.rank === 3
                          ? 'text-orange-200'
                          : 'text-white/55'
                      }`}
                    >
                      {entry.rank}
                    </span>
                    {entry.avatarUrl ? (
                      <img
                        src={entry.avatarUrl}
                        alt={entry.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover border border-white/25 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4 text-sky-100/75" />
                      </div>
                    )}
                    <span className="text-sm font-semibold truncate">{entry.name}</span>
                  </div>
                  <span className="font-display text-sm font-bold text-sky-100 tabular-nums shrink-0">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
