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

function isStarfallChannel(ch: GamePushChannel): boolean {
  const code = normalizeRoomCode(ch.name || '');
  const isDefault = DEFAULT_GAMEPUSH_ROOMS.some((d) => d.id === code);
  return (
    isDefault ||
    (Array.isArray(ch.tags) && ch.tags.includes(GAMEPUSH_ROOM_TAG)) ||
    Boolean(ch.description && ch.description.includes('Starfall Frontiers'))
  );
}

function extractRoomCode(ch: GamePushChannel): string {
  const fromName = ch.name ? normalizeRoomCode(ch.name) : '';
  if (fromName && DEFAULT_GAMEPUSH_ROOMS.some((d) => d.id === fromName)) {
    return fromName;
  }
  if (Array.isArray(ch.tags)) {
    for (const tag of ch.tags) {
      if (tag !== GAMEPUSH_ROOM_TAG) {
        const norm = normalizeRoomCode(tag);
        if (norm) return norm;
      }
    }
  }
  return fromName || 'OPEN-WORLD-1';
}

function matchesRoomCode(ch: GamePushChannel, roomCode: string): boolean {
  if (ch.name && normalizeRoomCode(ch.name) === roomCode) return true;
  if (Array.isArray(ch.tags) && ch.tags.some((t) => normalizeRoomCode(t) === roomCode)) {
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

export async function fetchGamePushRooms(): Promise<
  Array<{ id: string; title?: string; players: number }>
> {
  const gp = await loadGamePushSdk();
  if (!gp) return [];

  const counts = new Map<string, number>();
  const customTitles = new Map<string, string>();
  // Keep the room directory in the same region the SDK recommends for this player.
  const location = gp.player.location || 'AUTO';

  try {
    const byId = new Map<number, GamePushChannel>();
    const [taggedRes, joinedRes, allRes] = await Promise.allSettled([
      gp.channels.fetchChannels({
        tags: [GAMEPUSH_ROOM_TAG],
        location,
        limit: 50,
        offset: 0,
      }),
      gp.channels.fetchChannels({
        onlyJoined: true,
        location,
        limit: 50,
        offset: 0,
      }),
      gp.channels.fetchChannels({
        location,
        limit: 50,
        offset: 0,
      }),
    ]);

    for (const res of [taggedRes, joinedRes, allRes]) {
      if (res.status === 'fulfilled') {
        for (const ch of res.value.items || []) {
          if (!byId.has(ch.id)) {
            byId.set(ch.id, ch);
          }
        }
      }
    }

    const starfallCandidates = Array.from(byId.values()).filter(isStarfallChannel).slice(0, 25);
    const detailed = await Promise.allSettled(
      starfallCandidates.map((ch) => gp.channels.fetchChannel({ channelId: ch.id }))
    );

    detailed.forEach((result, idx) => {
      const ch = result.status === 'fulfilled' && result.value ? result.value : starfallCandidates[idx];
      const code = extractRoomCode(ch);
      const isDefault = DEFAULT_GAMEPUSH_ROOMS.some((d) => d.id === code);

      const online =
        typeof ch.membersOnlineCount === 'number' && ch.membersOnlineCount > 0
          ? ch.membersOnlineCount
          : ch.isJoined
            ? 1
            : 0;
      counts.set(code, Math.max(counts.get(code) ?? 0, online));
      if (!isDefault) {
        customTitles.set(code, `Комната ${code}`);
      }
    });
  } catch (err) {
    console.warn('[GamePush] fetchChannels failed:', err);
  }

  const list = DEFAULT_GAMEPUSH_ROOMS.map((d) => ({
    id: d.id,
    title: d.title,
    players: counts.get(d.id) ?? 0,
  }));

  for (const [code, title] of customTitles.entries()) {
    list.push({
      id: code,
      title,
      players: counts.get(code) ?? 0,
    });
  }

  return list;
}

export async function resolveOrCreateGamePushChannel(
  gp: GamePushInstance,
  rawRoomId: string
): Promise<GamePushChannel> {
  const roomCode = normalizeRoomCode(rawRoomId);
  const template = readEnv('VITE_GAMEPUSH_CHANNEL_TEMPLATE') || GAMEPUSH_ROOM_TAG;

  const byId = new Map<number, GamePushChannel>();
  // Avoid selecting a same-named room from a distant regional hub.
  const location = gp.player.location || 'AUTO';
  const [taggedRes, joinedRes] = await Promise.allSettled([
    gp.channels.fetchChannels({
      tags: [GAMEPUSH_ROOM_TAG],
      location,
      limit: 50,
      offset: 0,
    }),
    gp.channels.fetchChannels({
      onlyJoined: true,
      location,
      limit: 50,
      offset: 0,
    }),
  ]);

  for (const res of [taggedRes, joinedRes]) {
    if (res.status === 'fulfilled') {
      for (const ch of res.value.items || []) {
        byId.set(ch.id, ch);
      }
    }
  }

  let matches = Array.from(byId.values()).filter((ch) => matchesRoomCode(ch, roomCode));

  if (matches.length === 0) {
    const all = await gp.channels.fetchChannels({
      location,
      limit: 50,
      offset: 0,
    });
    matches = (all.items || []).filter((ch) => matchesRoomCode(ch, roomCode));
  }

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
      `[GamePush] Resolved room "${roomCode}" -> channelId=${canonical.id} (name="${canonical.name || ''}", joined=${Boolean(canonical.isJoined)})`
    );
    return canonical;
  }

  const defaultMeta = DEFAULT_GAMEPUSH_ROOMS.find((d) => d.id === roomCode);
  const created = await gp.channels.createChannel({
    template,
    name: roomCode,
    description: defaultMeta?.title || `Starfall Frontiers · ${roomCode}`,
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

  console.info(`[GamePush] Created room "${roomCode}" -> channelId=${created.id}`);
  return created;
}
