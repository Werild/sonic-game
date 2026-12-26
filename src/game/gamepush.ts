export interface GamePushChannel {
  id: number;
  name?: string;
  description?: string;
  tags?: string[];
  capacity?: number;
  membersCount?: number;
  membersOnlineCount?: number;
  isJoined?: boolean;
}

export interface GamePushConnectedPlayer {
  playerId: number;
  name?: string;
  avatar?: string;
}

export interface GamePushCustomMessage {
  eventName: string;
  senderId: number;
  data: unknown;
  timestamp: number;
}

export interface GamePushMultiplayerAPI {
  isConnected: boolean;
  isHost: boolean;
  connectedPlayers?: GamePushConnectedPlayer[];
  playersState?: Map<number, Record<string, unknown>>;
  /** Null until the host has initialized this player's state. */
  myState?: Record<string, unknown> | null;
  networkStats?: {
    ping: number;
    bufferSize: number;
    bufferDelay: number;
  };
  connect: (options: { channelId: number }) => Promise<{ success?: boolean }>;
  disconnect: () => Promise<void>;
  definePlayerSchema: (schema: Record<string, { interpolate?: boolean; readonly?: boolean }>) => void;
  setPlayerInitializer?: (
    cb: (playerId: number, player: GamePushConnectedPlayer) => object | Promise<object>
  ) => Promise<void>;
  setMode?: (mode: 'fast' | 'smooth') => void;
  setPlayerState: (state: object) => void;
  sendMessage: (
    eventName: string,
    data: unknown,
    options?: number | 'all' | { target?: number | 'all'; echo?: boolean }
  ) => void;
  onMessage: (cb: (msg: GamePushCustomMessage) => void) => void;
  offMessage: (cb: (msg: GamePushCustomMessage) => void) => void;
  on: (event: string, cb: (...args: unknown[]) => void) => void;
  off: (event: string, cb: (...args: unknown[]) => void) => void;
}

export interface GamePushChannelsAPI {
  fetchChannel: (params: { channelId: number }) => Promise<GamePushChannel>;
  fetchChannels: (params: {
    ids?: number[];
    location?: string;
    onlyJoined?: boolean;
    onlyOwned?: boolean;
    tags?: string[];
    search?: string;
    limit?: number;
    offset?: number;
  }) => Promise<{ items: GamePushChannel[] }>;
  join: (params: { channelId: number; password?: string }) => Promise<unknown>;
  leave?: (params: { channelId: number }) => Promise<unknown>;
  createChannel: (params: {
    template?: string;
    tags?: string[];
    capacity?: number;
    name?: string;
    description?: string;
    visible?: boolean;
    private?: boolean;
  }) => Promise<GamePushChannel>;
}

export interface GamePushInstance {
  player: {
    id: number;
    ready?: Promise<unknown>;
    name?: string;
    location?: string;
  };
  channels: GamePushChannelsAPI;
  multiplayer: GamePushMultiplayerAPI;
}

declare global {
  interface Window {
    onGPInit?: (gp: GamePushInstance) => void;
    gp?: GamePushInstance;
  }
}

export const GAMEPUSH_ROOM_TAG = 'starfall_room';

export const DEFAULT_GAMEPUSH_ROOMS: Array<{ id: string; title: string }> = [
  { id: 'OPEN-WORLD-1', title: 'Открытый мир · Кронос + Арес #1' },
  { id: 'OPEN-WORLD-2', title: 'Скоростная трасса · Кронос + Арес #2' },
  { id: 'ARES-CITY-VIP', title: 'Мегаполис Арес · Ночная встреча' },
];

function readEnv(key: string): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return typeof env?.[key] === 'string' ? env[key]!.trim() : '';
}

export const DEFAULT_GAMEPUSH_PROJECT_ID = 35635;
export const DEFAULT_GAMEPUSH_PUBLIC_TOKEN = 'onyZ3L2sA1vtVDnDzldtACWso1qSduQW';

export function getGamePushConfig(): { projectId: number; publicToken: string } | null {
  const rawId = readEnv('VITE_GAMEPUSH_PROJECT_ID');
  const envToken = readEnv('VITE_GAMEPUSH_PUBLIC_TOKEN');
  const parsedId = Number(rawId);
  const projectId =
    Number.isFinite(parsedId) && parsedId > 0 ? parsedId : DEFAULT_GAMEPUSH_PROJECT_ID;
  const publicToken = envToken || DEFAULT_GAMEPUSH_PUBLIC_TOKEN;
  if (!projectId || !publicToken) {
    return null;
  }
  return { projectId, publicToken };
}

export function isGamePushConfigured(): boolean {
  return getGamePushConfig() !== null;
}

let cachedGp: GamePushInstance | null = null;
let loadPromise: Promise<GamePushInstance | null> | null = null;

export function getGamePushInstance(): GamePushInstance | null {
  if (cachedGp) return cachedGp;
  if (typeof window !== 'undefined' && window.gp) {
    cachedGp = window.gp;
    return cachedGp;
  }
  return null;
}

export function loadGamePushSdk(): Promise<GamePushInstance | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const existing = getGamePushInstance();
  if (existing) {
    return Promise.resolve(existing.player?.ready ?? null)
      .catch(() => null)
      .then(() => existing);
  }

  const cfg = getGamePushConfig();
  if (!cfg) return Promise.resolve(null);

  if (loadPromise) return loadPromise;

  loadPromise = new Promise<GamePushInstance | null>((resolve) => {
    let settled = false;
    const finish = (gp: GamePushInstance | null) => {
      if (settled) return;
      settled = true;
      if (gp) {
        cachedGp = gp;
        window.gp = gp;
      } else {
        loadPromise = null;
      }
      resolve(gp);
    };

    const timeout = window.setTimeout(() => {
      finish(null);
    }, 15000);

    const prevInit = window.onGPInit;
    window.onGPInit = async (gp: GamePushInstance) => {
      try {
        prevInit?.(gp);
      } catch {
        // ignore previous handler errors
      }
      try {
        if (gp?.player?.ready) {
          await gp.player.ready;
        }
      } catch (err) {
        console.warn('[GamePush] player.ready warning:', err);
      }
      console.info(
        `[GamePush] SDK ready: playerId=${gp?.player?.id}, name="${gp?.player?.name || ''}", location="${gp?.player?.location || ''}"`
      );
      window.clearTimeout(timeout);
      finish(gp);
    };

    const existingScript = document.querySelector<HTMLScriptElement>('script[data-gamepush-sdk="true"]');
    if (existingScript) {
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.dataset.gamepushSdk = 'true';
    script.src = `https://gs.eponesh.com/sdk/gamepush.js?projectId=${encodeURIComponent(
      String(cfg.projectId)
    )}&publicToken=${encodeURIComponent(cfg.publicToken)}&callback=onGPInit`;
    script.onerror = () => {
      window.clearTimeout(timeout);
      finish(null);
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}

function normalizeRoomCode(roomId: string): string {
  const cleaned = roomId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
  return cleaned || 'OPEN-WORLD-1';
}

function channelToRoomId(ch: GamePushChannel): string {
  const trimmed = (ch.name || '').trim();
  if (trimmed) return trimmed;
  return `CH-${ch.id}`;
}

function matchesRoomCode(ch: GamePushChannel, roomCode: string, rawRoomId: string): boolean {
  const rawTrimmed = rawRoomId.trim();
  const rawLower = rawTrimmed.toLowerCase();
  if (rawTrimmed === `CH-${ch.id}` || rawTrimmed === String(ch.id)) return true;
  if (ch.name && ch.name.trim().toLowerCase() === rawLower) return true;
  if (ch.name && normalizeRoomCode(ch.name) === roomCode) return true;
  if (Array.isArray(ch.tags) && ch.tags.some((t) => t.trim().toLowerCase() === rawLower || normalizeRoomCode(t) === roomCode)) {
    return true;
  }
  return false;
}

function pickCanonicalChannel(matches: GamePushChannel[]): GamePushChannel {
  return [...matches].sort((a, b) => {
    const aFull = typeof a.capacity === 'number' && a.capacity > 0 && (a.membersCount ?? 0) >= a.capacity ? 1 : 0;
    const bFull = typeof b.capacity === 'number' && b.capacity > 0 && (b.membersCount ?? 0) >= b.capacity ? 1 : 0;
    if (aFull !== bFull) return aFull - bFull;
    return a.id - b.id;
  })[0];
}

async function fetchAllGamePushChannels(gp: GamePushInstance): Promise<GamePushChannel[]> {
  const location = gp.player.location || 'AUTO';
  const byId = new Map<number, GamePushChannel>();

  const queries = await Promise.allSettled([
    gp.channels.fetchChannels({
      limit: 100,
      offset: 0,
    }),
    gp.channels.fetchChannels({
      location,
      limit: 100,
      offset: 0,
    }),
    gp.channels.fetchChannels({
      onlyJoined: true,
      limit: 100,
      offset: 0,
    }),
    gp.channels.fetchChannels({
      tags: [GAMEPUSH_ROOM_TAG],
      limit: 100,
      offset: 0,
    }),
  ]);

  for (const res of queries) {
    if (res.status === 'fulfilled') {
      for (const ch of res.value.items || []) {
        if (ch && typeof ch.id === 'number' && !byId.has(ch.id)) {
          byId.set(ch.id, ch);
        }
      }
    }
  }

  return Array.from(byId.values()).sort((a, b) => a.id - b.id);
}

export async function fetchGamePushRooms(): Promise<
  Array<{ id: string; channelId?: number; title?: string; players: number }>
> {
  const gp = await loadGamePushSdk();
  if (!gp) return [];

  try {
    const candidates = (await fetchAllGamePushChannels(gp)).slice(0, 50);
    if (candidates.length === 0) return [];

    const detailed = await Promise.allSettled(
      candidates.map((ch) => gp.channels.fetchChannel({ channelId: ch.id }))
    );

    const list: Array<{ id: string; channelId?: number; title?: string; players: number }> = [];
    const seenIds = new Set<string>();

    detailed.forEach((result, idx) => {
      const ch = result.status === 'fulfilled' && result.value ? result.value : candidates[idx];
      const roomId = channelToRoomId(ch);
      if (seenIds.has(roomId)) return;
      seenIds.add(roomId);

      const online =
        typeof ch.membersOnlineCount === 'number' && ch.membersOnlineCount > 0
          ? ch.membersOnlineCount
          : ch.isJoined
            ? 1
            : 0;
      const desc = (ch.description || '').trim();
      list.push({
        id: roomId,
        channelId: ch.id,
        title: desc || `Канал GamePush #${ch.id}`,
        players: online,
      });
    });

    return list;
  } catch (err) {
    console.warn('[GamePush] fetchChannels failed:', err);
    return [];
  }
}

export async function resolveOrCreateGamePushChannel(
  gp: GamePushInstance,
  rawRoomId: string
): Promise<GamePushChannel> {
  const roomCode = normalizeRoomCode(rawRoomId);
  const template = readEnv('VITE_GAMEPUSH_CHANNEL_TEMPLATE') || GAMEPUSH_ROOM_TAG;

  const allChannels = await fetchAllGamePushChannels(gp);
  const matches = allChannels.filter((ch) => matchesRoomCode(ch, roomCode, rawRoomId));

  if (matches.length > 0) {
    const canonical = pickCanonicalChannel(matches);
    if (!canonical.isJoined) {
      try {
        await gp.channels.join({ channelId: canonical.id });
      } catch (err) {
        console.warn('[GamePush] channels.join warning:', err);
      }
    }
    console.info(
      `[GamePush] Resolved room "${rawRoomId}" -> channelId=${canonical.id} (name="${canonical.name || ''}", joined=${Boolean(canonical.isJoined)})`
    );
    return canonical;
  }

  const created = await gp.channels.createChannel({
    template,
    name: rawRoomId.trim() || roomCode,
    description: `Starfall Frontiers · ${rawRoomId.trim() || roomCode}`,
    tags: [GAMEPUSH_ROOM_TAG, roomCode],
    capacity: 16,
    visible: true,
    private: false,
  });

  if (!created.isJoined) {
    try {
      await gp.channels.join({ channelId: created.id });
    } catch (err) {
      console.warn('[GamePush] channels.join after create warning:', err);
    }
  }

  console.info(`[GamePush] Created room "${rawRoomId}" -> channelId=${created.id}`);
  return created;
}
