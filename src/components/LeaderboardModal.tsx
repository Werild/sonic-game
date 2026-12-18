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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4">
      <div className="w-full max-w-md max-h-[88dvh] flex flex-col bg-slate-900 border border-amber-400/40 rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-300" />
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              {en ? 'Leaderboard' : 'Таблица лидеров'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-white rounded-lg cursor-pointer"
            aria-label={en ? 'Close leaderboard' : 'Закрыть таблицу лидеров'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
          {showAuthHint && (
            <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/35 flex items-center justify-between gap-3">
              <p className="text-xs text-amber-100 leading-snug">
                {en
                  ? 'Sign in with Yandex ID to save your score to the global ranking.'
                  : 'Войдите через Яндекс ID, чтобы попасть в общий рейтинг.'}
              </p>
              {onRequestAuth && (
                <button
                  type="button"
                  onClick={onRequestAuth}
                  className="min-h-[40px] px-3 py-1.5 text-xs font-bold text-slate-950 bg-amber-300 hover:bg-amber-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {en ? 'Sign in' : 'Войти'}
                </button>
              )}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-400">
              {en ? 'Loading scores...' : 'Загрузка рекордов...'}
            </div>
          ) : entries.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400 space-y-1">
              <p>{en ? 'No records yet.' : 'Пока нет записей в рейтинге.'}</p>
              <p className="text-xs text-slate-500">
                {en ? 'Score points in Kronos Island to appear here!' : 'Набирайте очки на острове Кронос, чтобы стать первым!'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => (
                <div
                  key={`${entry.rank}-${entry.name}-${entry.score}`}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${
                    entry.isSelf
                      ? 'bg-cyan-500/15 border-cyan-400/55 text-white'
                      : 'bg-slate-950/75 border-white/10 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-display text-sm font-bold w-6 text-center tabular-nums shrink-0 ${
                        entry.rank === 1
                          ? 'text-amber-300'
                          : entry.rank === 2
                          ? 'text-slate-200'
                          : entry.rank === 3
                          ? 'text-orange-300'
                          : 'text-slate-400'
                      }`}
                    >
                      {entry.rank}
                    </span>
                    {entry.avatarUrl ? (
                      <img
                        src={entry.avatarUrl}
                        alt={entry.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4 text-slate-400" />
                      </div>
                    )}
                    <span className="text-sm font-semibold truncate">{entry.name}</span>
                  </div>
                  <span className="font-display text-sm font-bold text-cyan-300 tabular-nums shrink-0">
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
