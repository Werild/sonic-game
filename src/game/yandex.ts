export interface YandexProfile {
  available: boolean;
  authorized: boolean;
  name: string;
  avatarUrl: string;
  uniqueId: string;
}

export interface GhostSessionEntry {
  id: string;
  name: string;
  timeSec: number;
  redRings: number;
  isSelf?: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  score: number;
  avatarUrl: string;
  isSelf: boolean;
}

export type YandexDeviceType = 'mobile' | 'tablet' | 'desktop' | 'tv';

interface YandexMultiplayerSession {
  id?: string;
  meta?: {
    meta1?: number;
    meta2?: number;
    meta3?: number;
  };
  data?: unknown;
  transactions?: Array<{
    payload?: Record<string, unknown>;
    time?: number;
  }>;
}

interface YandexLeaderboardResponse {
  entries?: Array<{
    rank: number;
    score: number;
    player?: {
      publicName?: string;
      uniqueID?: string;
      getAvatarSrc?: (size: 'small' | 'medium' | 'large') => string;
    };
  }>;
  userRank?: number;
}

interface YandexPlayer {
  getMode?: () => string;
  isAuthorized?: () => boolean;
  getName?: () => string;
  getPhoto?: (size: 'small' | 'medium' | 'large') => string;
  getUniqueID?: () => string;
  getData: (keys?: string[]) => Promise<Record<string, unknown>>;
  setData: (data: Record<string, unknown>, flush?: boolean) => Promise<void>;
  getStats?: (keys?: string[]) => Promise<Record<string, number>>;
  setStats?: (stats: Record<string, number>) => Promise<void>;
}

interface YandexSDK {
  environment?: {
    i18n?: {
      lang?: string;
    };
  };
  deviceInfo?: {
    type?: string;
    isMobile?: () => boolean;
    isTablet?: () => boolean;
    isDesktop?: () => boolean;
    isTV?: () => boolean;
  };
  screen?: {
    fullscreen?: {
      status?: string;
      request?: () => Promise<void>;
    };
  };
  features?: {
    LoadingAPI?: {
      ready?: () => void;
    };
    GameplayAPI?: {
      start?: () => void;
      stop?: () => void;
    };
  };
  feedback?: {
    canReview: () => Promise<{ value: boolean; reason?: string }>;
    requestReview: () => Promise<{ feedbackSent: boolean }>;
  };
  shortcut?: {
    canShowPrompt: () => Promise<{ canShow: boolean }>;
    showPrompt: () => Promise<{ outcome: string }>;
  };
  on?: (event: string, listener: () => void) => void;
  off?: (event: string, listener: () => void) => void;
  getPlayer: (options?: { scopes?: boolean }) => Promise<YandexPlayer>;
  auth: {
    openAuthDialog: () => Promise<void>;
  };
  isAvailableMethod?: (name: string) => Promise<boolean>;
  getLeaderboards?: () => Promise<{
    setLeaderboardScore: (name: string, score: number) => Promise<void>;
    getLeaderboardEntries?: (
      name: string,
      opts?: { quantityTop?: number; includeUser?: boolean; quantityAround?: number }
    ) => Promise<YandexLeaderboardResponse>;
  }>;
  leaderboards?: {
    setScore: (name: string, score: number) => Promise<void>;
    getEntries?: (
      name: string,
      opts?: { quantityTop?: number; includeUser?: boolean; quantityAround?: number }
    ) => Promise<YandexLeaderboardResponse>;
  };
  multiplayer?: {
    sessions?: {
      init: (options?: {
        count?: number;
        isEventBased?: boolean;
        maxOpponentTurnTime?: number;
        meta?: {
          meta1?: { min: number; max: number };
          meta2?: { min: number; max: number };
          meta3?: { min: number; max: number };
        };
      }) => Promise<YandexMultiplayerSession[]>;
      commit: (payload: Record<string, unknown>) => void;
      push: (meta: { meta1: number; meta2?: number; meta3?: number }) => Promise<void> | void;
    };
  };
  adv?: {
    showFullscreenAdv: (opts: {
      callbacks?: {
        onOpen?: () => void;
        onClose?: (wasShown: boolean) => void;
        onError?: (err: unknown) => void;
      };
    }) => void;
    showRewardedVideo: (opts: {
      callbacks?: {
        onOpen?: () => void;
        onRewarded?: () => void;
        onClose?: () => void;
        onError?: (err: unknown) => void;
      };
    }) => void;
    getBannerAdvStatus?: () => Promise<{ stickyAdvIsShowing: boolean; reason?: string }>;
    showBannerAdv?: () => Promise<{ stickyAdvIsShowing: boolean; reason?: string }>;
    hideBannerAdv?: () => Promise<{ stickyAdvIsShowing: boolean }>;
  };
}

declare global {
  interface Window {
    YaGames?: {
      init: () => Promise<YandexSDK>;
    };
    __ysdkInitPromise?: Promise<YandexSDK | null>;
  }
}

const DEFAULT_PROFILE: YandexProfile = {
  available: false,
  authorized: false,
  name: '',
  avatarUrl: '',
  uniqueId: '',
};

const LOCAL_GHOSTS_KEY = 'starfall_local_ghosts_v1';

class YandexGamesService {
  private ysdk: YandexSDK | null = null;
  private player: YandexPlayer | null = null;
  private profile: YandexProfile = { ...DEFAULT_PROFILE };
  private initPromise: Promise<YandexProfile> | null = null;
  private readySent = false;
  private gameplayActive = false;
  private bannerShowing = false;
  private lastScoreSentAt = 0;
  private lastSubmittedScore = 0;
  private lastFullscreenAdAt = 0;
  private cachedGhostsByStage = new Map<number, GhostSessionEntry[]>();
  private activeGhostStage = -1;

  private isPlayerAuthorized(player: YandexPlayer): boolean {
    if (typeof player.isAuthorized === 'function') {
      try {
        return Boolean(player.isAuthorized());
      } catch {
        return false;
      }
    }
    if (typeof player.getMode === 'function') {
      try {
        return player.getMode() !== 'lite';
      } catch {
        return false;
      }
    }
    return false;
  }

  private buildProfile(player: YandexPlayer | null): YandexProfile {
    if (!this.ysdk) return { ...DEFAULT_PROFILE };
    if (!player) {
      return {
        available: true,
        authorized: false,
        name: '',
        avatarUrl: '',
        uniqueId: '',
      };
    }

    const authorized = this.isPlayerAuthorized(player);
    let name = '';
    let avatarUrl = '';
    let uniqueId = '';

    try {
      name = authorized ? player.getName?.() || '' : '';
    } catch {
      name = '';
    }
    try {
      avatarUrl = authorized ? player.getPhoto?.('medium') || '' : '';
    } catch {
      avatarUrl = '';
    }
    try {
      uniqueId = player.getUniqueID?.() || '';
    } catch {
      uniqueId = '';
    }

    return {
      available: true,
      authorized,
      name,
      avatarUrl,
      uniqueId,
    };
  }

  init(): Promise<YandexProfile> {
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      if (typeof window === 'undefined') {
        return { ...DEFAULT_PROFILE };
      }

      try {
        if (window.__ysdkInitPromise) {
          this.ysdk = await window.__ysdkInitPromise;
        } else if (window.YaGames && typeof window.YaGames.init === 'function') {
          this.ysdk = await window.YaGames.init();
        } else {
          this.ysdk = null;
        }
      } catch {
        this.ysdk = null;
      }

      if (!this.ysdk) {
        return { ...DEFAULT_PROFILE };
      }

      // Immediately read i18n.lang so Yandex Debug Panel detects I18N usage right after init.
      try {
        const sdkLang = this.ysdk.environment?.i18n?.lang;
        if (sdkLang) {
          document.documentElement.lang = sdkLang.toLowerCase().startsWith('en') ? 'en' : 'ru';
        }
      } catch {
        // ignore i18n access errors
      }

      try {
        // Use scopes: false on startup so Yandex moderation never sees a forced auth popup.
        this.player = await this.ysdk.getPlayer({ scopes: false });
      } catch {
        this.player = null;
      }

      this.profile = this.buildProfile(this.player);

      if (this.profile.authorized && this.ysdk) {
        try {
          this.player = await this.ysdk.getPlayer({ scopes: true });
          this.profile = this.buildProfile(this.player);
        } catch {
          // Keep basic authorized player instance if scoped lookup is declined or unavailable.
        }
      }

      return { ...this.profile };
    })();

    return this.initPromise;
  }

  getProfile(): YandexProfile {
    return { ...this.profile };
  }

  isAvailable(): boolean {
    return Boolean(this.ysdk);
  }

  hasMultiplayerSessions(): boolean {
    return Boolean(this.ysdk?.multiplayer?.sessions);
  }

  getDeviceType(): YandexDeviceType {
    const info = this.ysdk?.deviceInfo;
    if (info) {
      try {
        if (info.isTV?.() || info.type === 'tv') return 'tv';
        if (info.isTablet?.() || info.type === 'tablet') return 'tablet';
        if (info.isMobile?.() || info.type === 'mobile') return 'mobile';
        if (info.isDesktop?.() || info.type === 'desktop') return 'desktop';
      } catch {
        // fallback below
      }
    }
    if (typeof window !== 'undefined') {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches;
      const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      if (coarse || touch) {
        return Math.min(window.innerWidth, window.innerHeight) >= 600 ? 'tablet' : 'mobile';
      }
    }
    return 'desktop';
  }

  async requestFullscreen(): Promise<void> {
    if (!this.ysdk?.screen?.fullscreen?.request) return;
    try {
      if (this.ysdk.screen.fullscreen.status !== 'on') {
        await this.ysdk.screen.fullscreen.request();
      }
    } catch {
      // Ignore fullscreen denial on browsers/environments that restrict it.
    }
  }

  getLang(): 'ru' | 'en' {
    const raw = (
      this.ysdk?.environment?.i18n?.lang ||
      (typeof navigator !== 'undefined' ? navigator.language : 'ru')
    ).toLowerCase();
    return raw.startsWith('en') ? 'en' : 'ru';
  }

  subscribePauseResume(onPause: () => void, onResume: () => void): () => void {
    const sdk = this.ysdk;
    if (!sdk?.on) return () => {};
    try {
      sdk.on('game_api_pause', onPause);
      sdk.on('game_api_resume', onResume);
      sdk.on('ACCOUNT_SELECTION_DIALOG_OPENED', onPause);
      sdk.on('ACCOUNT_SELECTION_DIALOG_CLOSED', onResume);
    } catch {
      return () => {};
    }
    return () => {
      try {
        sdk.off?.('game_api_pause', onPause);
        sdk.off?.('game_api_resume', onResume);
        sdk.off?.('ACCOUNT_SELECTION_DIALOG_OPENED', onPause);
        sdk.off?.('ACCOUNT_SELECTION_DIALOG_CLOSED', onResume);
      } catch {
        // ignore unsubscribe errors
      }
    };
  }

  async requestAuth(): Promise<YandexProfile> {
    if (!this.ysdk) return { ...this.profile };
    try {
      if (!this.profile.authorized) {
        await this.ysdk.auth.openAuthDialog();
      }
      this.player = await this.ysdk.getPlayer({ scopes: true });
      this.profile = this.buildProfile(this.player);
    } catch {
      // User dismissed auth dialog or authorization unavailable.
    }
    return { ...this.profile };
  }

  ready(): void {
    if (this.readySent || !this.ysdk) return;
    this.readySent = true;
    try {
      this.ysdk.features?.LoadingAPI?.ready?.();
    } catch {
      // ignore SDK feature errors
    }
  }

  startGameplay(): void {
    if (!this.ysdk || this.gameplayActive) return;
    this.gameplayActive = true;
    try {
      this.ysdk.features?.GameplayAPI?.start?.();
    } catch {
      // ignore SDK feature errors
    }
  }

  stopGameplay(): void {
    if (!this.ysdk || !this.gameplayActive) return;
    this.gameplayActive = false;
    try {
      this.ysdk.features?.GameplayAPI?.stop?.();
    } catch {
      // ignore SDK feature errors
    }
  }

  async loadData<T extends Record<string, unknown>>(keys?: string[]): Promise<Partial<T> | null> {
    if (!this.player) return null;
    try {
      const data = await this.player.getData(keys);
      if (data && typeof data === 'object' && Object.keys(data).length > 0) {
        return data as Partial<T>;
      }
      return null;
    } catch {
      return null;
    }
  }

  async saveData(data: Record<string, unknown>, flush = false): Promise<boolean> {
    if (!this.player || !data || typeof data !== 'object') return false;
    try {
      const serialized = JSON.stringify(data);
      const byteSize =
        typeof TextEncoder !== 'undefined'
          ? new TextEncoder().encode(serialized).length
          : serialized.length * 2;
      // Yandex Games SDK player.setData limit is 200 KB per player.
      if (byteSize > 200 * 1024) {
        return false;
      }
      await this.player.setData(data, flush);
      return true;
    } catch {
      return false;
    }
  }

  async loadStats(keys?: string[]): Promise<Record<string, number> | null> {
    if (!this.player || typeof this.player.getStats !== 'function') return null;
    try {
      const stats = await this.player.getStats(keys);
      if (stats && typeof stats === 'object' && Object.keys(stats).length > 0) {
        return stats;
      }
      return null;
    } catch {
      return null;
    }
  }

  async saveStats(stats: Record<string, number>): Promise<boolean> {
    if (!this.player || typeof this.player.setStats !== 'function' || !stats || typeof stats !== 'object') {
      return false;
    }
    try {
      const sanitized: Record<string, number> = {};
      for (const [key, value] of Object.entries(stats)) {
        if (typeof value === 'number' && Number.isFinite(value)) {
          sanitized[key] = Math.max(0, Math.floor(value));
        }
      }
      if (Object.keys(sanitized).length === 0) return false;
      const serialized = JSON.stringify(sanitized);
      const byteSize =
        typeof TextEncoder !== 'undefined'
          ? new TextEncoder().encode(serialized).length
          : serialized.length * 2;
      // Yandex Games SDK player.setStats limit is 10 KB per player.
      if (byteSize > 10 * 1024) return false;
      await this.player.setStats(sanitized);
      return true;
    } catch {
      return false;
    }
  }

  async submitScore(score: number, leaderboardName = 'score', force = false): Promise<boolean> {
    if (!this.ysdk || !this.profile.authorized) return false;
    const rounded = Math.max(0, Math.floor(score));
    if (rounded <= 0 || rounded <= this.lastSubmittedScore) return false;

    const now = Date.now();
    if (!force && now - this.lastScoreSentAt < 5000) return false;

    this.lastScoreSentAt = now;

    try {
      if (typeof this.ysdk.isAvailableMethod === 'function') {
        const available = await this.ysdk.isAvailableMethod('leaderboards.setScore');
        if (!available) {
          this.lastScoreSentAt = 0;
          return false;
        }
      }

      if (this.ysdk.leaderboards?.setScore) {
        await this.ysdk.leaderboards.setScore(leaderboardName, rounded);
        this.lastSubmittedScore = Math.max(this.lastSubmittedScore, rounded);
        return true;
      } else if (this.ysdk.getLeaderboards) {
        const lb = await this.ysdk.getLeaderboards();
        await lb.setLeaderboardScore(leaderboardName, rounded);
        this.lastSubmittedScore = Math.max(this.lastSubmittedScore, rounded);
        return true;
      }
      this.lastScoreSentAt = 0;
      return false;
    } catch {
      // Allow retry on the next save or milestone instead of permanently poisoning lastSubmittedScore.
      this.lastScoreSentAt = 0;
      return false;
    }
  }

  async getLeaderboardEntries(
    leaderboardName = 'score',
    localBestScore = 0,
    localPlayerName = ''
  ): Promise<LeaderboardEntry[]> {
    const fallbackEntries = (): LeaderboardEntry[] => {
      if (localBestScore <= 0) return [];
      return [
        {
          rank: 1,
          name: localPlayerName || this.profile.name || 'Игрок',
          score: Math.floor(localBestScore),
          avatarUrl: this.profile.avatarUrl,
          isSelf: true,
        },
      ];
    };

    if (!this.ysdk) return fallbackEntries();

    try {
      let resp: YandexLeaderboardResponse | undefined;
      const opts = { quantityTop: 10, includeUser: true, quantityAround: 2 };

      if (this.ysdk.leaderboards?.getEntries) {
        resp = await this.ysdk.leaderboards.getEntries(leaderboardName, opts);
      } else if (this.ysdk.getLeaderboards) {
        const lb = await this.ysdk.getLeaderboards();
        if (lb.getLeaderboardEntries) {
          resp = await lb.getLeaderboardEntries(leaderboardName, opts);
        }
      }

      if (!resp?.entries || resp.entries.length === 0) {
        return fallbackEntries();
      }

      const selfId = this.profile.uniqueId;
      return resp.entries.map((entry) => {
        const uid = entry.player?.uniqueID || '';
        let avatarUrl = '';
        try {
          avatarUrl = entry.player?.getAvatarSrc?.('small') || '';
        } catch {
          avatarUrl = '';
        }
        return {
          rank: entry.rank,
          name: entry.player?.publicName || 'Игрок',
          score: entry.score,
          avatarUrl,
          isSelf: Boolean(selfId && uid && uid === selfId),
        };
      });
    } catch {
      return fallbackEntries();
    }
  }

  async checkCanReview(): Promise<boolean> {
    if (!this.ysdk?.feedback?.canReview) return false;
    try {
      const res = await this.ysdk.feedback.canReview();
      return Boolean(res?.value);
    } catch {
      return false;
    }
  }

  async requestReview(): Promise<boolean> {
    if (!this.ysdk?.feedback?.requestReview) return false;
    try {
      const res = await this.ysdk.feedback.requestReview();
      return Boolean(res?.feedbackSent);
    } catch {
      return false;
    }
  }

  async checkCanShortcut(): Promise<boolean> {
    if (!this.ysdk?.shortcut?.canShowPrompt) return false;
    try {
      const res = await this.ysdk.shortcut.canShowPrompt();
      return Boolean(res?.canShow);
    } catch {
      return false;
    }
  }

  async promptShortcut(): Promise<boolean> {
    if (!this.ysdk?.shortcut?.showPrompt) return false;
    try {
      const res = await this.ysdk.shortcut.showPrompt();
      return res?.outcome === 'accepted';
    } catch {
      return false;
    }
  }

  async showBanner(): Promise<void> {
    if (!this.ysdk?.adv?.showBannerAdv || this.bannerShowing) return;
    try {
      const status = await this.ysdk.adv.getBannerAdvStatus?.();
      if (status?.stickyAdvIsShowing) {
        this.bannerShowing = true;
        return;
      }
      const res = await this.ysdk.adv.showBannerAdv();
      this.bannerShowing = Boolean(res?.stickyAdvIsShowing);
    } catch {
      // Sticky banners may be disabled in the console.
    }
  }

  async hideBanner(): Promise<void> {
    if (!this.ysdk?.adv?.hideBannerAdv || !this.bannerShowing) return;
    try {
      await this.ysdk.adv.hideBannerAdv();
      this.bannerShowing = false;
    } catch {
      this.bannerShowing = false;
    }
  }

  private loadLocalGhosts(stageIndex: number): GhostSessionEntry[] {
    try {
      const raw = localStorage.getItem(LOCAL_GHOSTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Record<string, GhostSessionEntry[]>;
      return Array.isArray(parsed[String(stageIndex)]) ? parsed[String(stageIndex)] : [];
    } catch {
      return [];
    }
  }

  private saveLocalGhost(stageIndex: number, entry: GhostSessionEntry): void {
    try {
      const raw = localStorage.getItem(LOCAL_GHOSTS_KEY);
      const parsed: Record<string, GhostSessionEntry[]> = raw ? JSON.parse(raw) : {};
      const key = String(stageIndex);
      const list = Array.isArray(parsed[key]) ? parsed[key] : [];
      list.push(entry);
      list.sort((a, b) => a.timeSec - b.timeSec);
      parsed[key] = list.slice(0, 8);
      localStorage.setItem(LOCAL_GHOSTS_KEY, JSON.stringify(parsed));
    } catch {
      // ignore storage quota errors
    }
  }

  async initGhostSessions(stageIndex: number, count = 6): Promise<GhostSessionEntry[]> {
    this.activeGhostStage = stageIndex;
    const localEntries = this.loadLocalGhosts(stageIndex);

    if (!this.ysdk?.multiplayer?.sessions) {
      this.cachedGhostsByStage.set(stageIndex, localEntries);
      return localEntries;
    }

    try {
      const sessions = await this.ysdk.multiplayer.sessions.init({
        count: Math.min(10, Math.max(1, count)),
        isEventBased: false,
        meta: {
          meta1: { min: stageIndex, max: stageIndex },
        },
      });

      const remoteEntries: GhostSessionEntry[] = [];
      if (Array.isArray(sessions)) {
        sessions.forEach((s, idx) => {
          const timeMs = typeof s.meta?.meta2 === 'number' ? s.meta.meta2 * 10 : 0;
          const timeSec = timeMs > 0 ? timeMs / 1000 : 0;
          if (timeSec <= 0) return;
          const redRings = typeof s.meta?.meta3 === 'number' ? s.meta.meta3 : 0;
          const lastPayload =
            Array.isArray(s.transactions) && s.transactions.length > 0
              ? s.transactions[s.transactions.length - 1]?.payload
              : undefined;
          const rawName = typeof lastPayload?.playerName === 'string' ? lastPayload.playerName : '';
          remoteEntries.push({
            id: s.id || `opponent-${stageIndex}-${idx}`,
            name: rawName || `Соперник #${idx + 1}`,
            timeSec,
            redRings,
          });
        });
      }

      const merged = [...remoteEntries, ...localEntries].sort((a, b) => a.timeSec - b.timeSec).slice(0, 8);
      this.cachedGhostsByStage.set(stageIndex, merged);
      return merged;
    } catch {
      this.cachedGhostsByStage.set(stageIndex, localEntries);
      return localEntries;
    }
  }

  async recordGhostFinish(
    stageIndex: number,
    timeSec: number,
    score: number,
    redRings: number,
    playerName: string
  ): Promise<GhostSessionEntry[]> {
    const safeName = (playerName || this.profile.name || 'Игрок').slice(0, 18);
    const selfEntry: GhostSessionEntry = {
      id: `self-${Date.now()}`,
      name: safeName,
      timeSec,
      redRings,
      isSelf: true,
    };

    this.saveLocalGhost(stageIndex, selfEntry);

    if (this.ysdk?.multiplayer?.sessions) {
      try {
        if (this.activeGhostStage !== stageIndex) {
          await this.initGhostSessions(stageIndex, 6);
        }
        this.ysdk.multiplayer.sessions.commit({
          stageIndex,
          timeMs: Math.round(timeSec * 1000),
          score: Math.round(score),
          redRings,
          playerName: safeName,
        });
        await this.ysdk.multiplayer.sessions.push({
          meta1: stageIndex,
          meta2: Math.max(1, Math.round(timeSec * 100)),
          meta3: Math.max(0, redRings),
        });
      } catch {
        // Ignore server errors if multiplayer sessions are not enabled yet in console.
      }
    }

    const existing = this.cachedGhostsByStage.get(stageIndex) || this.loadLocalGhosts(stageIndex);
    const combined = [...existing.filter((e) => !e.isSelf), selfEntry]
      .sort((a, b) => a.timeSec - b.timeSec)
      .slice(0, 8);
    this.cachedGhostsByStage.set(stageIndex, combined);
    return combined;
  }

  showFullscreenAdv(onPause?: () => void, onResume?: () => void, force = false): void {
    const now = Date.now();
    // Respect platform pacing so ads never interrupt gameplay back-to-back.
    if (!force && now - this.lastFullscreenAdAt < 65000) {
      onResume?.();
      return;
    }

    if (!this.ysdk?.adv?.showFullscreenAdv) {
      onResume?.();
      return;
    }

    this.lastFullscreenAdAt = now;
    try {
      this.ysdk.adv.showFullscreenAdv({
        callbacks: {
          onOpen: () => onPause?.(),
          onClose: () => onResume?.(),
          onError: () => onResume?.(),
        },
      });
    } catch {
      onResume?.();
    }
  }

  showRewardedAdv(onReward: () => void, onPause?: () => void, onResume?: () => void): void {
    if (!this.ysdk?.adv?.showRewardedVideo) {
      onResume?.();
      return;
    }
    try {
      this.ysdk.adv.showRewardedVideo({
        callbacks: {
          onOpen: () => onPause?.(),
          onRewarded: () => {
            onReward();
          },
          onClose: () => onResume?.(),
          onError: () => onResume?.(),
        },
      });
    } catch {
      onResume?.();
    }
  }
}

export const yandexGames = new YandexGamesService();
