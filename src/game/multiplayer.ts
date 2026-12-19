import {
  CharacterCustomization,
  CyberRaceLobbyState,
  MultiplayerChatMessage,
  PlayableCharacterId,
  RemotePlayerInfo,
  RemotePlayerStatePayload,
} from './types';
import {
  GamePushCustomMessage,
  GamePushInstance,
  isGamePushConfigured,
  loadGamePushSdk,
  resolveOrCreateGamePushChannel,
} from './gamepush';

function isYandexGamesHost(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.YaGames && typeof window.YaGames.init === 'function') {
    return true;
  }
  const h = window.location.hostname.toLowerCase();
  return (
    h.endsWith('.yandex.net') ||
    h.endsWith('.yandex.ru') ||
    h.endsWith('.yandex.com') ||
    h.endsWith('.yandex.by') ||
    h.endsWith('.yandex.kz') ||
    h.endsWith('.yandex.uz')
  );
}

export function shouldUseGamePushTransport(): boolean {
  if (typeof window === 'undefined') return false;
  if (!isGamePushConfigured()) return false;
  const forceEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_FORCE_GAMEPUSH;
  if (forceEnv === 'true' || forceEnv === '1') return true;
  return isYandexGamesHost();
}

export function getMultiplayerWsUrl(isYandexGames = false): string {
  if (typeof window === 'undefined') return 'ws://localhost:3000/ws';
  const yandex = isYandexGames || isYandexGamesHost();
  if (!yandex) {
    const customHost = localStorage.getItem('starfall_radmin_ip')?.trim();
    if (customHost) {
      return `ws://${customHost}:3000/ws`;
    }
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

export interface BrawlHitEvent {
  fromId: string;
  fromName: string;
  damage: number;
  knockX: number;
  knockY: number;
  knockZ: number;
  kind: string;
}

export interface MultiplayerCallbacks {
  onConnectionChange: (connected: boolean, selfId: string | null) => void;
  onInitPlayers: (
    players: RemotePlayerInfo[],
    race?: CyberRaceLobbyState,
    brawlKills?: Record<string, number>
  ) => void;
  onPlayerJoined: (player: RemotePlayerInfo) => void;
  onPlayerUpdated: (player: RemotePlayerInfo) => void;
  onPlayerState: (id: string, state: RemotePlayerStatePayload, senderTs?: number) => void;
  onPlayerLeft: (id: string) => void;
  onChat: (msg: MultiplayerChatMessage) => void;
  onRaceState?: (race: CyberRaceLobbyState) => void;
  onRaceGo?: (stageId: string, readyIds: string[]) => void;
  onRaceError?: (message: string) => void;
  onBrawlHit?: (hit: BrawlHitEvent) => void;
  onBrawlScores?: (data: {
    kills: Record<string, number>;
    attackerId: string;
    attackerName: string;
    victimName: string;
  }) => void;
  onError?: (message: string) => void;
}

function createEmptyRaceState(): CyberRaceLobbyState {
  return {
    status: 'idle',
    stageId: 'portal_1_1',
    stageCode: '1-1',
    stageTitle: 'Green Hill · 3D',
    hostId: null,
    countdown: 0,
    participants: [],
  };
}

function encodeCompactGpState(s: RemotePlayerStatePayload): Record<string, unknown> {
  const r2 = (n: number) => Math.round(n * 50) / 50;
  const rYaw = (n: number) => Math.round(n * 100) / 100;
  const rVel = (n: number) => Math.round(n * 10) / 10;
  let f = 0;
  if (s.isBoosting) f |= 1;
  if (s.isSuperForm) f |= 2;
  if (s.abilityActive) f |= 4;
  if (s.inSkyArena) f |= 8;
  if (s.inCyberRace) f |= 16;
  const out: Record<string, unknown> = {
    x: r2(s.x),
    y: r2(s.y),
    z: r2(s.z),
    yw: rYaw(s.yaw),
    sp: Math.round(s.speed),
    m: s.movementState.slice(0, 16),
    f,
  };
  const vx = rVel(s.vx);
  const vy = rVel(s.vy);
  const vz = rVel(s.vz);
  if (vx !== 0) out.vx = vx;
  if (vy !== 0) out.vy = vy;
  if (vz !== 0) out.vz = vz;
  if (s.abilityKind) out.k = s.abilityKind.slice(0, 16);
  const hp = Math.round(s.brawlHp ?? 100);
  if (hp !== 100) out.h = hp;
  return out;
}

function parseRemoteState(raw: Record<string, unknown>, fallback?: RemotePlayerStatePayload): RemotePlayerStatePayload {
  const base: RemotePlayerStatePayload = fallback ?? {
    x: 0,
    y: 5.5,
    z: 48,
    yaw: Math.PI,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    movementState: 'idle',
    isBoosting: false,
    isSuperForm: false,
    abilityActive: false,
    abilityKind: '',
    brawlHp: 100,
    inSkyArena: false,
    inCyberRace: false,
  };
  const num = (v: unknown, fb: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
  const isCompact = typeof raw.f === 'number';
  const flags = isCompact ? (raw.f as number) : 0;

  return {
    x: num(raw.x, base.x),
    y: num(raw.y, base.y),
    z: num(raw.z, base.z),
    yaw: num(raw.yw ?? raw.yaw, base.yaw),
    vx: isCompact ? num(raw.vx, 0) : num(raw.vx, base.vx),
    vy: isCompact ? num(raw.vy, 0) : num(raw.vy, base.vy),
    vz: isCompact ? num(raw.vz, 0) : num(raw.vz, base.vz),
    speed: num(raw.sp ?? raw.speed, base.speed),
    movementState:
      typeof raw.m === 'string'
        ? raw.m.slice(0, 24)
        : typeof raw.movementState === 'string'
          ? raw.movementState.slice(0, 24)
          : base.movementState,
    isBoosting: isCompact
      ? Boolean(flags & 1)
      : typeof raw.isBoosting === 'boolean'
        ? raw.isBoosting
        : base.isBoosting,
    isSuperForm: isCompact
      ? Boolean(flags & 2)
      : typeof raw.isSuperForm === 'boolean'
        ? raw.isSuperForm
        : base.isSuperForm,
    abilityActive: isCompact
      ? Boolean(flags & 4)
      : typeof raw.abilityActive === 'boolean'
        ? raw.abilityActive
        : Boolean(base.abilityActive),
    abilityKind: isCompact
      ? typeof raw.k === 'string'
        ? raw.k.slice(0, 20)
        : ''
      : typeof raw.abilityKind === 'string'
        ? raw.abilityKind.slice(0, 20)
        : base.abilityKind || '',
    brawlHp: isCompact ? num(raw.h, 100) : num(raw.brawlHp, base.brawlHp ?? 100),
    inSkyArena: isCompact
      ? Boolean(flags & 8)
      : typeof raw.inSkyArena === 'boolean'
        ? raw.inSkyArena
        : Boolean(base.inSkyArena),
    inCyberRace: isCompact
      ? Boolean(flags & 16)
      : typeof raw.inCyberRace === 'boolean'
        ? raw.inCyberRace
        : Boolean(base.inCyberRace),
  };
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private gp: GamePushInstance | null = null;
  private mode: 'ws' | 'gamepush' = 'ws';
  private active = false;
  private connected = false;
  private selfId: string | null = null;
  private roomId = 'OPEN-WORLD-1';
  private characterId: PlayableCharacterId = 'sonic';
  private custom!: CharacterCustomization;
  private latestState: RemotePlayerStatePayload = {
    x: 0,
    y: 5.5,
    z: 48,
    yaw: Math.PI,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    movementState: 'idle',
    isBoosting: false,
    isSuperForm: false,
    abilityActive: false,
    abilityKind: '',
    brawlHp: 100,
    inSkyArena: false,
    inCyberRace: false,
  };

  private lastSentAt = 0;
  private lastSentMoveState = '';
  private lastSentBoost = false;
  private lastSentSuper = false;
  private lastSentAbilityActive = false;
  private lastSentAbilityKind = '';
  private lastSentBrawlHp = 100;
  private lastSentArena = false;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private callbacks: MultiplayerCallbacks;

  // GamePush peer state cache & host-side race/brawl coordinator
  private gpModeConfigured = false;
  private gpChannelId: number | null = null;
  private gpPlayers = new Map<string, RemotePlayerInfo>();
  private gpProfileLoaded = new Set<string>();
  private gpPendingLeaves = new Map<string, number>();
  private gpLastSeenAt = new Map<string, number>();
  private gpLastStateTs = new Map<string, number>();
  private gpProfileAskAt = new Map<string, number>();
  private gpKeepAliveTimer: number | null = null;
  private gpLastSentAtEpoch = 0;
  private gpLastSentX = Number.NaN;
  private gpLastSentY = Number.NaN;
  private gpLastSentZ = Number.NaN;
  private gpLastSentYaw = Number.NaN;
  private gpBrawlKills: Record<string, number> = {};
  private gpRace: CyberRaceLobbyState = createEmptyRaceState();
  private gpCountdownTimer: number | null = null;
  private gpListenersBound = false;
  private gpVisibilityBound = false;
  private gpConnectInFlight = false;
  private gpSessionToken = 0;
  private gpDisconnectPromise: Promise<void> | null = null;
  private gpStatePublishingBlocked = false;
  private gpStateRetryTimer: number | null = null;
  private gpIntentionalDisconnect = false;
  private lastErrorNotified = '';
  private gpStateSendInFlight = false;
  private gpStateInFlightTimer: number | null = null;
  private gpBackoffUntil = 0;
  private gpAdaptiveSendInterval = 220;
  private gpConsecutiveTimeouts = 0;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public getSelfId(): string | null {
    return this.selfId;
  }

  public getRoomId(): string {
    return this.roomId;
  }

  public connect(
    roomId: string,
    characterId: PlayableCharacterId,
    custom: CharacterCustomization,
    initialState: RemotePlayerStatePayload
  ): void {
    this.disconnect(false);
    this.active = true;
    this.roomId = roomId;
    this.characterId = characterId;
    this.custom = { ...custom };
    this.latestState = { ...initialState };
    this.reconnectAttempts = 0;
    this.gpStatePublishingBlocked = false;

    if (shouldUseGamePushTransport()) {
      this.mode = 'gamepush';
      this.lastErrorNotified = '';
      void this.openGamePush();
    } else {
      this.mode = 'ws';
      this.openSocket();
    }
  }

  // --- GamePush Multiplayer Transport (allowed in Yandex Games CSP) ---

  private gpOnMessage = (msg: GamePushCustomMessage) => {
    if (!this.active || this.mode !== 'gamepush') return;
    const senderId = String(msg.senderId);
    if (senderId !== this.selfId) {
      this.gpLastSeenAt.set(senderId, Date.now());
      this.cancelGpPendingLeave(senderId);
    }
    const data = msg.data && typeof msg.data === 'object' ? (msg.data as Record<string, unknown>) : {};

    switch (msg.eventName) {
      case 's':
      case 'state': {
        if (senderId === this.selfId) return;
        const msgTs = typeof msg.timestamp === 'number' && msg.timestamp > 0 ? msg.timestamp : 0;
        if (msgTs > 0) {
          const prevTs = this.gpLastStateTs.get(senderId) ?? 0;
          // Drop only genuine short out-of-order packets; accept clock skew / session resets.
          if (prevTs > msgTs && prevTs - msgTs < 5000) return;
          this.gpLastStateTs.set(senderId, msgTs);
        }
        const existing = this.gpPlayers.get(senderId);
        const nextState = parseRemoteState(data, existing?.state);
        if (existing) {
          existing.state = nextState;
          this.callbacks.onPlayerState(senderId, nextState, msgTs > 0 ? msgTs : undefined);
          if (!this.gpProfileLoaded.has(senderId)) {
            this.askGpProfileIfNeeded(senderId);
          }
        } else {
          const peerMeta = this.gp?.multiplayer.connectedPlayers?.find(
            (p) => String(p.playerId) === senderId
          );
          const placeholder: RemotePlayerInfo = {
            id: senderId,
            characterId: 'sonic',
            custom: {
              ...this.custom,
              playerName: (peerMeta?.name || `Игрок ${senderId.slice(-4)}`).slice(0, 18),
            },
            state: nextState,
          };
          this.gpPlayers.set(senderId, placeholder);
          console.info(`[GamePush] Peer discovered via state message: ${senderId}`);
          this.callbacks.onPlayerJoined(placeholder);
          // Single profile reply includes full state and prompts the peer to respond with its profile.
          this.sendGpProfile(senderId);
        }
        break;
      }

      case 'profile:ask': {
        if (senderId === this.selfId) return;
        this.sendGpProfile(senderId);
        break;
      }

      case 'profile': {
        if (senderId === this.selfId) return;
        const incoming: RemotePlayerInfo = {
          id: senderId,
          characterId: (data.characterId as PlayableCharacterId) || 'sonic',
          custom: (data.custom as CharacterCustomization) || this.custom,
          state: parseRemoteState(
            (data.state as Record<string, unknown>) || {},
            this.gpPlayers.get(senderId)?.state
          ),
        };
        const existed = this.gpPlayers.has(senderId);
        const hadProfile = this.gpProfileLoaded.has(senderId);
        this.gpProfileLoaded.add(senderId);
        this.gpPlayers.set(senderId, incoming);
        if (existed) {
          this.callbacks.onPlayerUpdated(incoming);
          if (!hadProfile) {
            this.sendGpProfile(senderId);
          }
        } else {
          console.info(
            `[GamePush] Peer profile received: ${senderId} ("${incoming.custom.playerName}", ${incoming.characterId})`
          );
          this.callbacks.onPlayerJoined(incoming);
          this.sendGpProfile(senderId);
        }
        break;
      }

      case 'chat': {
        const text = typeof data.text === 'string' ? data.text.trim() : '';
        if (!text) return;
        this.callbacks.onChat({
          id: `${msg.timestamp || Date.now()}_${senderId}`,
          playerId: senderId,
          playerName: String(data.playerName || 'Игрок'),
          characterId: (data.characterId as PlayableCharacterId) || 'sonic',
          text,
          ts: msg.timestamp || Date.now(),
        });
        break;
      }

      case 'brawl:hit': {
        this.callbacks.onBrawlHit?.({
          fromId: String(data.fromId || senderId),
          fromName: String(data.fromName || 'Соперник'),
          damage: Number(data.damage ?? 18),
          knockX: Number(data.knockX ?? 0),
          knockY: Number(data.knockY ?? 12),
          knockZ: Number(data.knockZ ?? 0),
          kind: String(data.kind ?? 'melee'),
        });
        break;
      }

      case 'brawl:ko': {
        const attackerId = typeof data.attackerId === 'string' ? data.attackerId : '';
        const victimName =
          senderId === this.selfId
            ? this.custom.playerName
            : this.gpPlayers.get(senderId)?.custom.playerName || 'Игрок';
        let attackerName = 'Арена';
        if (attackerId && attackerId !== senderId) {
          this.gpBrawlKills[attackerId] = (this.gpBrawlKills[attackerId] ?? 0) + 1;
          attackerName =
            attackerId === this.selfId
              ? this.custom.playerName
              : this.gpPlayers.get(attackerId)?.custom.playerName || 'Соперник';
        }
        this.callbacks.onBrawlScores?.({
          kills: { ...this.gpBrawlKills },
          attackerId,
          attackerName,
          victimName,
        });
        break;
      }

      case 'race:propose': {
        this.stopGpCountdown();
        this.gpRace = {
          status: 'lobby',
          stageId: String(data.stageId || 'portal_1_1'),
          stageCode: String(data.stageCode || '1-1'),
          stageTitle: String(data.stageTitle || 'Green Hill · 3D'),
          hostId: senderId,
          countdown: 0,
          participants: this.buildGpParticipants([senderId], {}),
        };
        this.callbacks.onRaceState?.({ ...this.gpRace });
        break;
      }

      case 'race:ready': {
        const readySet = new Set(this.gpRace.participants.filter((p) => p.ready).map((p) => p.id));
        if (data.ready) readySet.add(senderId);
        else readySet.delete(senderId);
        if (this.gpRace.status === 'idle') {
          this.gpRace.status = 'lobby';
          this.gpRace.hostId = this.gpRace.hostId || senderId;
        }
        const finished: Record<string, number | null> = {};
        for (const p of this.gpRace.participants) finished[p.id] = p.finishedTime;
        this.gpRace = {
          ...this.gpRace,
          participants: this.buildGpParticipants(Array.from(readySet), finished),
        };
        this.callbacks.onRaceState?.({ ...this.gpRace });
        break;
      }

      case 'race:start': {
        if (!this.gp?.multiplayer.isHost) return;
        const readyIds = this.gpRace.participants.filter((p) => p.ready).map((p) => p.id);
        if (readyIds.length < 2) {
          this.callbacks.onRaceError?.(
            'Для запуска классического уровня нужно минимум 2 готовых игрока в лобби!'
          );
          return;
        }
        this.startGpRaceCountdown(readyIds);
        break;
      }

      case 'race:state': {
        if (data.race && typeof data.race === 'object') {
          this.gpRace = data.race as CyberRaceLobbyState;
          this.callbacks.onRaceState?.({ ...this.gpRace });
        }
        break;
      }

      case 'race:go': {
        if (typeof data.stageId === 'string') {
          const readyIds = Array.isArray(data.readyIds) ? (data.readyIds as string[]) : [];
          this.callbacks.onRaceGo?.(data.stageId, readyIds);
        }
        break;
      }

      case 'race:finish': {
        const time = typeof data.time === 'number' && Number.isFinite(data.time) ? data.time : 999;
        const readyIds = this.gpRace.participants.filter((p) => p.ready).map((p) => p.id);
        const finished: Record<string, number | null> = {};
        for (const p of this.gpRace.participants) finished[p.id] = p.finishedTime;
        if (finished[senderId] == null) {
          finished[senderId] = time;
          const place = Object.values(finished).filter((v) => v != null).length;
          const finisherName =
            senderId === this.selfId
              ? this.custom.playerName
              : this.gpPlayers.get(senderId)?.custom.playerName || 'Игрок';
          this.callbacks.onChat({
            id: `${Date.now()}_race_${senderId}`,
            playerId: senderId,
            playerName: 'СИСТЕМА ГОНКИ',
            characterId: this.characterId,
            text: `${finisherName} финишировал #${place} (${time.toFixed(2)}с)!`,
            ts: Date.now(),
          });
        }
        const finishedCount = Object.values(finished).filter((v) => v != null).length;
        this.gpRace = {
          ...this.gpRace,
          status: finishedCount >= Math.max(2, readyIds.length) ? 'finished' : this.gpRace.status,
          participants: this.buildGpParticipants(readyIds, finished),
        };
        this.callbacks.onRaceState?.({ ...this.gpRace });
        break;
      }

      case 'race:cancel': {
        this.stopGpCountdown();
        this.gpRace = createEmptyRaceState();
        this.callbacks.onRaceState?.({ ...this.gpRace });
        break;
      }
    }
  };

  private cancelGpPendingLeave(id: string): void {
    const timer = this.gpPendingLeaves.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      this.gpPendingLeaves.delete(id);
    }
  }

  private clearAllGpPendingLeaves(): void {
    for (const timer of this.gpPendingLeaves.values()) {
      window.clearTimeout(timer);
    }
    this.gpPendingLeaves.clear();
  }

  private askGpProfileIfNeeded(id: string): void {
    if (!this.gp || !this.gp.multiplayer.isConnected) return;
    const now = Date.now();
    const lastAsk = this.gpProfileAskAt.get(id) ?? 0;
    if (now - lastAsk < 3000) return;
    this.gpProfileAskAt.set(id, now);
    const numId = Number(id);
    const opts = Number.isFinite(numId) ? { target: numId } : undefined;
    this.safeGpSendMessage('profile:ask', {}, opts);
  }

  private gpOnPlayerJoined = (payload: unknown) => {
    if (!this.active || this.mode !== 'gamepush' || !this.gp) return;
    const obj = payload as { player?: { playerId?: number; name?: string }; isSelf?: boolean };
    if (obj?.isSelf) return;
    const joinedId = obj?.player?.playerId != null ? String(obj.player.playerId) : '';
    if (joinedId) {
      console.info(
        `[GamePush] Event playerJoined: ${joinedId} (name="${obj?.player?.name || ''}")`
      );
      this.gpLastSeenAt.set(joinedId, Date.now());
      this.gpLastStateTs.delete(joinedId);
      this.cancelGpPendingLeave(joinedId);
      // Single profile reply avoids firing profile:ask + profile back-to-back in one tick.
      this.sendGpProfile(joinedId);
    } else {
      this.sendGpProfile();
    }
  };

  private scheduleGpLeaveCheck(id: string, delayMs: number): void {
    this.cancelGpPendingLeave(id);
    const GRACE_MS = 45000;
    const timer = window.setTimeout(() => {
      this.gpPendingLeaves.delete(id);
      if (!this.active || this.mode !== 'gamepush') return;
      const stillInConnected = this.gp?.multiplayer.connectedPlayers?.some(
        (p) => String(p.playerId) === id
      );
      if (stillInConnected) {
        this.scheduleGpLeaveCheck(id, 5000);
        return;
      }

      const sinceLastSeen = Date.now() - (this.gpLastSeenAt.get(id) ?? 0);
      if (sinceLastSeen < GRACE_MS) {
        this.scheduleGpLeaveCheck(id, Math.max(2000, GRACE_MS - sinceLastSeen));
        return;
      }

      console.info(`[GamePush] Peer left after ${GRACE_MS / 1000}s silence: ${id}`);
      this.gpPlayers.delete(id);
      this.gpProfileLoaded.delete(id);
      this.gpLastSeenAt.delete(id);
      this.gpLastStateTs.delete(id);
      this.gpProfileAskAt.delete(id);
      delete this.gpBrawlKills[id];
      this.callbacks.onPlayerLeft(id);
    }, delayMs);
    this.gpPendingLeaves.set(id, timer);
  }

  private gpOnPlayerLeft = (payload: unknown) => {
    if (!this.active || this.mode !== 'gamepush') return;
    const obj = payload as { playerId?: number };
    if (obj?.playerId == null) return;
    const id = String(obj.playerId);
    if (id === this.selfId || this.gpPendingLeaves.has(id)) return;

    // GamePush SDK emits playerLeft after only 1.5s (host) / 3s (peer) without a heartbeat.
    // Keep the peer in the world for 45s and nudge them once to respond if they are still here.
    console.info(`[GamePush] Ignoring premature SDK timeout for ${id}; keeping alive for 45s`);
    if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
      this.askGpProfileIfNeeded(id);
    }
    this.scheduleGpLeaveCheck(id, 45000);
  };

  private gpOnHostChange = () => {
    if (!this.active || this.mode !== 'gamepush' || !this.gp) return;
    console.info(
      `[GamePush] Host role update: isHost=${this.gp.multiplayer.isHost}, connected=${this.gp.multiplayer.connectedPlayers?.length ?? 0}`
    );
    // Re-broadcast full profile (includes compact state) so peers recover after silent reconnects.
    this.sendGpProfile();
  };

  private gpOnDisconnected = () => {
    if (this.mode !== 'gamepush' || this.gpIntentionalDisconnect) return;
    if (this.connected) {
      this.connected = false;
      this.selfId = null;
      this.callbacks.onConnectionChange(false, null);
    }
    if (this.active) {
      this.scheduleReconnect();
    }
  };

  private buildGpParticipants(
    readyIds: string[],
    finishedTimes: Record<string, number | null>
  ): CyberRaceLobbyState['participants'] {
    const readySet = new Set(readyIds);
    const list: CyberRaceLobbyState['participants'] = [];
    if (this.selfId) {
      list.push({
        id: this.selfId,
        name: this.custom.playerName,
        characterId: this.characterId,
        ready: readySet.has(this.selfId),
        finishedTime: finishedTimes[this.selfId] ?? null,
      });
    }
    for (const [id, peer] of this.gpPlayers.entries()) {
      list.push({
        id,
        name: peer.custom.playerName,
        characterId: peer.characterId,
        ready: readySet.has(id),
        finishedTime: finishedTimes[id] ?? null,
      });
    }
    return list;
  }

  private stopGpCountdown(): void {
    if (this.gpCountdownTimer !== null) {
      window.clearInterval(this.gpCountdownTimer);
      this.gpCountdownTimer = null;
    }
  }

  private startGpRaceCountdown(readyIds: string[]): void {
    if (!this.gp) return;
    this.stopGpCountdown();
    this.gpRace = {
      ...this.gpRace,
      status: 'countdown',
      countdown: 3,
      participants: this.buildGpParticipants(readyIds, {}),
    };
    this.safeGpSendMessage('race:state', { race: this.gpRace }, { echo: true });

    this.gpCountdownTimer = window.setInterval(() => {
      if (!this.active || !this.gp || !this.gp.multiplayer.isConnected) {
        this.stopGpCountdown();
        return;
      }
      const nextCountdown = this.gpRace.countdown - 1;
      if (nextCountdown <= 0) {
        this.stopGpCountdown();
        this.gpRace = {
          ...this.gpRace,
          status: 'racing',
          countdown: 0,
        };
        this.safeGpSendMessage(
          'race:go',
          { stageId: this.gpRace.stageId, readyIds },
          { echo: true }
        );
      } else {
        this.gpRace = {
          ...this.gpRace,
          countdown: nextCountdown,
        };
      }
      this.safeGpSendMessage('race:state', { race: this.gpRace }, { echo: true });
    }, 1000);
  }

  private clearGpSendInFlightWatchdog(): void {
    if (this.gpStateInFlightTimer !== null) {
      window.clearTimeout(this.gpStateInFlightTimer);
      this.gpStateInFlightTimer = null;
    }
  }

  private handleGpPublishError(err: unknown): void {
    const code = (err as { code?: number })?.code;
    const msg = String((err as { message?: string })?.message || '');
    const isClosed = code === 11 || msg.includes('connection closed') || msg.includes('closed');
    const isTimeout = code === 1 || msg.includes('timeout');

    if (isClosed) {
      this.gpStatePublishingBlocked = true;
      this.gpStateSendInFlight = false;
      this.clearGpSendInFlightWatchdog();
      if (this.gpStateRetryTimer !== null) {
        window.clearTimeout(this.gpStateRetryTimer);
        this.gpStateRetryTimer = null;
      }
      console.warn('[GamePush] Centrifugo connection closed; pausing state publishing.');
      return;
    }

    if (isTimeout) {
      this.gpConsecutiveTimeouts++;
      const backoffMs = Math.min(3000, 750 * Math.pow(1.5, Math.min(3, this.gpConsecutiveTimeouts)));
      this.gpBackoffUntil = Date.now() + backoffMs;
      this.gpAdaptiveSendInterval = Math.min(360, 220 + this.gpConsecutiveTimeouts * 40);
      console.warn(
        `[GamePush] Centrifugo publish timeout #${this.gpConsecutiveTimeouts}. Cooling down for ${backoffMs}ms, adaptive interval ${this.gpAdaptiveSendInterval}ms.`
      );
      return;
    }

    console.warn('[GamePush] Centrifugo publish error:', err);
  }

  private safeGpSendMessage(
    eventName: string,
    data: unknown,
    opts?: { target?: number; echo?: boolean }
  ): void {
    if (!this.gp || !this.gp.multiplayer.isConnected) return;
    try {
      const res = this.gp.multiplayer.sendMessage(eventName, data, opts) as unknown;
      if (res && typeof (res as Promise<unknown>).catch === 'function') {
        (res as Promise<unknown>).catch((err) => {
          this.handleGpPublishError(err);
        });
      }
    } catch (err) {
      this.handleGpPublishError(err);
    }
  }

  private sendGpState(targetId?: string): void {
    if (!this.gp || !this.gp.multiplayer.isConnected || !this.selfId || this.gpStatePublishingBlocked) return;
    if (Date.now() < this.gpBackoffUntil) return;
    if (this.gpStateSendInFlight) {
      // Prior state update is still in flight in Centrifugo.
      // Drop ephemeral intermediate updates to prevent queue bufferbloat and timeout cascades.
      return;
    }

    const s = this.latestState;
    const compact = encodeCompactGpState(s);
    this.gpLastSentAtEpoch = Date.now();
    this.gpLastSentX = s.x;
    this.gpLastSentY = s.y;
    this.gpLastSentZ = s.z;
    this.gpLastSentYaw = s.yaw;
    const numTarget = targetId ? Number(targetId) : NaN;
    const opts = Number.isFinite(numTarget) ? { target: numTarget } : undefined;

    this.gpStateSendInFlight = true;
    this.clearGpSendInFlightWatchdog();
    this.gpStateInFlightTimer = window.setTimeout(() => {
      this.gpStateInFlightTimer = null;
      if (this.gpStateSendInFlight) {
        this.gpStateSendInFlight = false;
        this.handleGpPublishError({ code: 1, message: 'timeout' });
      }
    }, 1600);

    let res: unknown;
    try {
      res = this.gp.multiplayer.sendMessage('s', compact, opts) as unknown;
    } catch (err) {
      this.clearGpSendInFlightWatchdog();
      this.gpStateSendInFlight = false;
      this.handleGpPublishError(err);
      return;
    }

    if (res && typeof (res as Promise<unknown>).then === 'function') {
      (res as Promise<unknown>)
        .then(() => {
          this.clearGpSendInFlightWatchdog();
          this.gpStateSendInFlight = false;
          this.gpConsecutiveTimeouts = 0;
          if (this.gpAdaptiveSendInterval > 220) {
            this.gpAdaptiveSendInterval = Math.max(220, this.gpAdaptiveSendInterval - 10);
          }
        })
        .catch((err) => {
          this.clearGpSendInFlightWatchdog();
          this.gpStateSendInFlight = false;
          this.handleGpPublishError(err);
        });
    } else {
      this.clearGpSendInFlightWatchdog();
      this.gpStateSendInFlight = false;
    }
  }

  private sendGpProfile(targetId?: string): void {
    if (!this.gp || !this.gp.multiplayer.isConnected || !this.selfId || this.gpStatePublishingBlocked) return;
    const s = this.latestState;
    const payload = {
      id: this.selfId,
      characterId: this.characterId,
      custom: this.custom,
      state: encodeCompactGpState(s),
    };
    this.gpLastSentAtEpoch = Date.now();
    this.lastSentAt = performance.now();
    this.gpLastSentX = s.x;
    this.gpLastSentY = s.y;
    this.gpLastSentZ = s.z;
    this.gpLastSentYaw = s.yaw;
    const numTarget = targetId ? Number(targetId) : NaN;
    const opts = Number.isFinite(numTarget) ? { target: numTarget } : undefined;
    this.safeGpSendMessage('profile', payload, opts);
  }

  private gpOnConnect = () => {
    if (!this.active || this.mode !== 'gamepush' || !this.gp) return;
    this.gpStatePublishingBlocked = false;
    this.gpStateSendInFlight = false;
    this.gpBackoffUntil = 0;
    this.gpConsecutiveTimeouts = 0;
    this.gpAdaptiveSendInterval = 220;
    this.clearGpSendInFlightWatchdog();
    if (this.gpStateRetryTimer !== null) {
      window.clearTimeout(this.gpStateRetryTimer);
      this.gpStateRetryTimer = null;
    }
    console.info(
      `[GamePush] Connect event: isConnected=${this.gp.multiplayer.isConnected}, isHost=${this.gp.multiplayer.isHost}, players=${this.gp.multiplayer.connectedPlayers?.length ?? 0}`
    );
  };

  private gpOnErrorSendState = (err: unknown) => {
    this.handleGpPublishError(err);
  };

  private gpOnErrorDisconnect = (err: unknown) => {
    console.warn('[GamePush] error:disconnect:', err);
  };

  private gpOnErrorConnect = (err: unknown) => {
    const msg = String((err as { message?: string })?.message || err || 'connect_error');
    console.warn('[GamePush] error:connect:', err);
    if (this.active && this.mode === 'gamepush' && !this.connected) {
      this.callbacks.onError?.(`GamePush: ошибка подключения (${msg})`);
    }
  };

  private gpOnPageUnfrozen = () => {
    if (
      !this.active ||
      this.mode !== 'gamepush' ||
      !this.gp?.multiplayer.isConnected
    ) {
      return;
    }
    this.gpStatePublishingBlocked = false;
    this.gpStateSendInFlight = false;
    this.gpBackoffUntil = 0;
    this.clearGpSendInFlightWatchdog();
    this.sendGpProfile();
  };

  private gpOnVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') {
      console.warn('[GamePush] Tab hidden — multiplayer state publishing paused');
      this.gpStateSendInFlight = false;
      this.clearGpSendInFlightWatchdog();
      return;
    }
    if (
      document.visibilityState === 'visible' &&
      this.active &&
      this.mode === 'gamepush' &&
      this.gp?.multiplayer.isConnected
    ) {
      this.gpStatePublishingBlocked = false;
      this.gpStateSendInFlight = false;
      this.gpBackoffUntil = 0;
      this.clearGpSendInFlightWatchdog();
      // Single profile broadcast includes the latest compact transform.
      this.sendGpProfile();
    }
  };

  private bindGamePushListeners(gp: GamePushInstance): void {
    if (!this.gpVisibilityBound && typeof document !== 'undefined') {
      this.gpVisibilityBound = true;
      document.addEventListener('visibilitychange', this.gpOnVisibilityChange);
    }
    if (this.gpListenersBound) return;
    this.gpListenersBound = true;
    gp.multiplayer.onMessage(this.gpOnMessage);
    gp.multiplayer.on('playerJoined', this.gpOnPlayerJoined);
    gp.multiplayer.on('playerLeft', this.gpOnPlayerLeft);
    gp.multiplayer.on('becameHost', this.gpOnHostChange);
    gp.multiplayer.on('hostMigrated', this.gpOnHostChange);
    gp.multiplayer.on('pageUnfrozen', this.gpOnPageUnfrozen);
    gp.multiplayer.on('connect', this.gpOnConnect);
    gp.multiplayer.on('disconnect', this.gpOnDisconnected);
    gp.multiplayer.on('error:connect', this.gpOnErrorConnect);
    gp.multiplayer.on('error:sendState', this.gpOnErrorSendState);
    gp.multiplayer.on('error:disconnect', this.gpOnErrorDisconnect);
  }

  private unbindGamePushListeners(gp: GamePushInstance): void {
    if (this.gpVisibilityBound && typeof document !== 'undefined') {
      this.gpVisibilityBound = false;
      document.removeEventListener('visibilitychange', this.gpOnVisibilityChange);
    }
    if (!this.gpListenersBound) return;
    this.gpListenersBound = false;
    gp.multiplayer.offMessage(this.gpOnMessage);
    gp.multiplayer.off('playerJoined', this.gpOnPlayerJoined);
    gp.multiplayer.off('playerLeft', this.gpOnPlayerLeft);
    gp.multiplayer.off('becameHost', this.gpOnHostChange);
    gp.multiplayer.off('hostMigrated', this.gpOnHostChange);
    gp.multiplayer.off('pageUnfrozen', this.gpOnPageUnfrozen);
    gp.multiplayer.off('connect', this.gpOnConnect);
    gp.multiplayer.off('disconnect', this.gpOnDisconnected);
    gp.multiplayer.off('error:connect', this.gpOnErrorConnect);
    gp.multiplayer.off('error:sendState', this.gpOnErrorSendState);
    gp.multiplayer.off('error:disconnect', this.gpOnErrorDisconnect);
  }

  private async openGamePush(): Promise<void> {
    if (!this.active || this.gpConnectInFlight) return;
    const sessionToken = ++this.gpSessionToken;
    const isStale = () => !this.active || this.mode !== 'gamepush' || sessionToken !== this.gpSessionToken;
    this.gpConnectInFlight = true;
    try {
      if (this.gpDisconnectPromise) {
        await this.gpDisconnectPromise.catch(() => {
          // ignore
        });
      }
      if (isStale()) return;

      const gp = await loadGamePushSdk();
      if (isStale()) return;

      if (!gp) {
        this.scheduleReconnect();
        return;
      }

      this.gp = gp;
      if (!this.gpModeConfigured) {
        this.gpModeConfigured = true;
        // Keep SDK internal tick rate low (20Hz no-op while playersMap stays empty).
        gp.multiplayer.setMode?.('smooth');
      }

      try {
        const prevChannelId = this.gpChannelId;
        const channel = await resolveOrCreateGamePushChannel(gp, this.roomId);
        if (isStale()) return;

        // Reuse live room after temporary WebSocket drops instead of racing a disconnect/connect.
        const alreadyInRoom = gp.multiplayer.isConnected && prevChannelId === channel.id;
        if (gp.multiplayer.isConnected && !alreadyInRoom) {
          this.gpIntentionalDisconnect = true;
          try {
            await gp.multiplayer.disconnect();
          } finally {
            this.gpIntentionalDisconnect = false;
          }
        }
        if (prevChannelId && prevChannelId !== channel.id) {
          void gp.channels.leave?.({ channelId: prevChannelId })?.catch?.(() => {
            // ignore if already left
          });
        }
        if (isStale()) return;
        this.bindGamePushListeners(gp);
        if (!alreadyInRoom) {
          await gp.multiplayer.connect({ channelId: channel.id });
        }
        if (isStale()) {
          if (!alreadyInRoom && gp.multiplayer.isConnected) {
            this.gpIntentionalDisconnect = true;
            void gp.multiplayer
              .disconnect()
              .catch(() => {
                // ignore
              })
              .finally(() => {
                this.gpIntentionalDisconnect = false;
              });
          }
          return;
        }

        const isSameChannelReconnect = prevChannelId === channel.id && this.gpPlayers.size > 0;
        this.gpChannelId = channel.id;
        this.gpStatePublishingBlocked = false;
        this.reconnectAttempts = 0;
        const rawPlayerId = gp.player?.id;
        const validId = rawPlayerId != null && rawPlayerId !== 0 && !Number.isNaN(Number(rawPlayerId));
        if (!validId) {
          let localUid = '';
          try {
            localUid = sessionStorage.getItem('sf_peer_uid') || '';
            if (!localUid) {
              localUid = 'guest_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
              sessionStorage.setItem('sf_peer_uid', localUid);
            }
          } catch {
            localUid = 'guest_' + Date.now().toString(36);
          }
          this.selfId = localUid;
        } else {
          this.selfId = String(rawPlayerId);
        }
        this.connected = true;
        this.clearAllGpPendingLeaves();
        if (!isSameChannelReconnect) {
          this.gpPlayers.clear();
          this.gpProfileLoaded.clear();
          this.gpLastSeenAt.clear();
          this.gpLastStateTs.clear();
          this.gpProfileAskAt.clear();
          this.gpBrawlKills = {};
          this.gpRace = createEmptyRaceState();
        } else {
          // Keep existing peers visible across temporary socket drops; expire them only if truly silent.
          for (const existingPeerId of this.gpPlayers.keys()) {
            this.scheduleGpLeaveCheck(existingPeerId, 45000);
          }
        }
        this.gpLastSentX = Number.NaN;
        this.gpLastSentY = Number.NaN;
        this.gpLastSentZ = Number.NaN;
        this.gpLastSentYaw = Number.NaN;
        this.gpLastSentAtEpoch = 0;

        console.info(
          `[GamePush] Connected: room="${this.roomId}", channelId=${channel.id}, selfId=${this.selfId}, isHost=${gp.multiplayer.isHost}, connectedPlayers=${gp.multiplayer.connectedPlayers?.length ?? 0}, preservedPeers=${isSameChannelReconnect ? this.gpPlayers.size : 0}`
        );

        this.callbacks.onConnectionChange(true, this.selfId);
        if (!isSameChannelReconnect) {
          this.callbacks.onInitPlayers([], this.gpRace, this.gpBrawlKills);
        }

        // Profile packet already includes the full compact transform snapshot.
        this.sendGpProfile();

        if (this.gpKeepAliveTimer !== null) {
          window.clearInterval(this.gpKeepAliveTimer);
        }
        this.gpKeepAliveTimer = window.setInterval(() => {
          if (!this.active || this.mode !== 'gamepush' || !this.gp?.multiplayer.isConnected) return;
          const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
          const idleMs = Date.now() - this.gpLastSentAtEpoch;

          if (isHidden) {
            // Send one lightweight keepalive every 10s so backgrounded tabs do not disappear from peers.
            if (idleMs >= 10000) {
              this.sendGpState();
            }
            return;
          }

          const peers = this.gp.multiplayer.connectedPlayers || [];
          let missingProfilePeer = false;
          for (const p of peers) {
            const pid = String(p.playerId);
            if (pid === this.selfId) continue;
            this.gpLastSeenAt.set(pid, Date.now());
            this.cancelGpPendingLeave(pid);
            if (!this.gpProfileLoaded.has(pid)) {
              missingProfilePeer = true;
            }
          }

          // Self-heal discovery if initial profile packets timed out on Centrifugo.
          if ((this.gpPlayers.size === 0 || missingProfilePeer) && idleMs >= 6000) {
            this.sendGpProfile();
          } else if (idleMs >= 4000) {
            this.sendGpState();
          }
        }, 3000);
      } catch (err) {
        const msg = String((err as { message?: string })?.message || err || 'unknown_error');
        console.error('[GamePush] connect failed:', err);
        if (this.lastErrorNotified !== msg) {
          this.lastErrorNotified = msg;
          if (msg.includes('origin_not_allowed')) {
            this.callbacks.onError?.(
              'GamePush: домен не разрешён в настройках проекта (origin_not_allowed)'
            );
          } else if (msg.includes('channel_capacity_reached')) {
            this.callbacks.onError?.(
              'Комната заполнена — выберите другую комнату или создайте свою!'
            );
          } else {
            this.callbacks.onError?.(`GamePush ошибка подключения: ${msg}`);
          }
        }
        if (this.reconnectAttempts >= 2 && !isYandexGamesHost()) {
          console.warn('[Multiplayer] GamePush failed on non-Yandex host; falling back to direct WebSocket transport');
          this.mode = 'ws';
          this.openSocket();
          return;
        }
        this.scheduleReconnect();
      }
    } finally {
      this.gpConnectInFlight = false;
    }
  }

  // --- Local / Radmin VPN WebSocket Transport ---

  private openSocket(): void {
    if (!this.active || typeof window === 'undefined') return;
    const url = getMultiplayerWsUrl();
    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws || !this.active) {
        ws.close();
        return;
      }
      this.reconnectAttempts = 0;
      ws.send(
        JSON.stringify({
          type: 'join',
          roomId: this.roomId,
          characterId: this.characterId,
          custom: this.custom,
          state: this.latestState,
        })
      );
    };

    ws.onmessage = (ev) => {
      if (this.ws !== ws || !this.active) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = msg.type;
      if (type === 'init') {
        this.connected = true;
        this.selfId = typeof msg.selfId === 'string' ? msg.selfId : null;
        if (typeof msg.roomId === 'string') this.roomId = msg.roomId;
        this.callbacks.onConnectionChange(true, this.selfId);
        const list = Array.isArray(msg.players) ? (msg.players as RemotePlayerInfo[]) : [];
        this.callbacks.onInitPlayers(
          list,
          msg.race as CyberRaceLobbyState | undefined,
          msg.brawlKills as Record<string, number> | undefined
        );
      } else if (type === 'player:joined' && msg.player) {
        this.callbacks.onPlayerJoined(msg.player as RemotePlayerInfo);
      } else if (type === 'player:updated' && msg.player) {
        this.callbacks.onPlayerUpdated(msg.player as RemotePlayerInfo);
      } else if (type === 'player:state' && typeof msg.id === 'string' && msg.state) {
        this.callbacks.onPlayerState(msg.id, msg.state as RemotePlayerStatePayload);
      } else if (type === 'player:left' && typeof msg.id === 'string') {
        this.callbacks.onPlayerLeft(msg.id);
      } else if (type === 'player:chat' && typeof msg.text === 'string') {
        this.callbacks.onChat({
          id: `${msg.ts ?? Date.now()}_${msg.id ?? 'x'}`,
          playerId: String(msg.id ?? ''),
          playerName: String(msg.playerName ?? 'Игрок'),
          characterId: (msg.characterId as PlayableCharacterId) || 'sonic',
          text: msg.text,
          ts: typeof msg.ts === 'number' ? msg.ts : Date.now(),
        });
      } else if (type === 'race:state' && msg.race) {
        this.callbacks.onRaceState?.(msg.race as CyberRaceLobbyState);
      } else if (type === 'race:go' && typeof msg.stageId === 'string') {
        const readyIds = Array.isArray(msg.readyIds) ? (msg.readyIds as string[]) : [];
        this.callbacks.onRaceGo?.(msg.stageId, readyIds);
      } else if (type === 'race:error' && typeof msg.message === 'string') {
        this.callbacks.onRaceError?.(msg.message);
      } else if (type === 'brawl:hit' && typeof msg.fromId === 'string') {
        this.callbacks.onBrawlHit?.({
          fromId: msg.fromId,
          fromName: String(msg.fromName ?? 'Соперник'),
          damage: Number(msg.damage ?? 18),
          knockX: Number(msg.knockX ?? 0),
          knockY: Number(msg.knockY ?? 12),
          knockZ: Number(msg.knockZ ?? 0),
          kind: String(msg.kind ?? 'melee'),
        });
      } else if (type === 'brawl:scores' && msg.kills) {
        this.callbacks.onBrawlScores?.({
          kills: msg.kills as Record<string, number>,
          attackerId: String(msg.attackerId ?? ''),
          attackerName: String(msg.attackerName ?? ''),
          victimName: String(msg.victimName ?? ''),
        });
      }
    };

    ws.onclose = () => {
      if (this.ws === ws) {
        this.ws = null;
      }
      if (this.connected) {
        this.connected = false;
        this.selfId = null;
        this.callbacks.onConnectionChange(false, null);
      }
      if (this.active) {
        this.scheduleReconnect();
      }
    };

    ws.onerror = () => {
      // Handled by onclose
    };
  }

  private scheduleReconnect(): void {
    if (!this.active || this.reconnectTimer !== null) return;
    const delay = Math.min(8000, 1500 + this.reconnectAttempts * 1500);
    this.reconnectAttempts++;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (this.mode === 'gamepush') {
        void this.openGamePush();
      } else {
        this.openSocket();
      }
    }, delay);
  }

  private sendJson(payload: unknown): void {
    if (!this.active || !this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  public sendState(state: RemotePlayerStatePayload): void {
    this.latestState = state;
    if (!this.active || !this.connected) return;

    const now = performance.now();
    const nextAbilityActive = Boolean(state.abilityActive);
    const nextAbilityKind = state.abilityKind || '';
    const nextBrawlHp = state.brawlHp ?? 100;
    const nextArena = Boolean(state.inSkyArena);
    const importantChange =
      state.movementState !== this.lastSentMoveState ||
      state.isBoosting !== this.lastSentBoost ||
      state.isSuperForm !== this.lastSentSuper ||
      nextAbilityActive !== this.lastSentAbilityActive ||
      nextAbilityKind !== this.lastSentAbilityKind ||
      nextBrawlHp !== this.lastSentBrawlHp ||
      nextArena !== this.lastSentArena;

    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (Date.now() < this.gpBackoffUntil || this.gpStateSendInFlight) return;
      const moved =
        !Number.isFinite(this.gpLastSentX) ||
        Math.abs(state.x - this.gpLastSentX) > 0.06 ||
        Math.abs(state.y - this.gpLastSentY) > 0.06 ||
        Math.abs(state.z - this.gpLastSentZ) > 0.06 ||
        Math.abs(state.yaw - this.gpLastSentYaw) > 0.03;
      // Adaptive send interval balances low Centrifugo load with smooth remote dead-reckoning.
      const interval = this.gpAdaptiveSendInterval;
      if (!importantChange) {
        if (!moved && now - this.lastSentAt < 3500) return;
        if (moved && now - this.lastSentAt < interval) return;
      } else if (now - this.lastSentAt < Math.min(120, interval)) {
        return;
      }
      this.lastSentAt = now;
      this.lastSentMoveState = state.movementState;
      this.lastSentBoost = state.isBoosting;
      this.lastSentSuper = state.isSuperForm;
      this.lastSentAbilityActive = nextAbilityActive;
      this.lastSentAbilityKind = nextAbilityKind;
      this.lastSentBrawlHp = nextBrawlHp;
      this.lastSentArena = nextArena;
      this.sendGpState();
      return;
    }

    if (!importantChange && now - this.lastSentAt < 50) return;

    this.lastSentAt = now;
    this.lastSentMoveState = state.movementState;
    this.lastSentBoost = state.isBoosting;
    this.lastSentSuper = state.isSuperForm;
    this.lastSentAbilityActive = nextAbilityActive;
    this.lastSentAbilityKind = nextAbilityKind;
    this.lastSentBrawlHp = nextBrawlHp;
    this.lastSentArena = nextArena;

    this.sendJson({ type: 'state', state });
  }

  public sendProfile(characterId: PlayableCharacterId, custom: CharacterCustomization): void {
    this.characterId = characterId;
    this.custom = { ...custom };
    if (this.mode === 'gamepush') {
      this.sendGpProfile();
      return;
    }
    this.sendJson({
      type: 'profile',
      characterId: this.characterId,
      custom: this.custom,
    });
  }

  public sendChat(text: string): void {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      this.safeGpSendMessage(
        'chat',
        {
          text: trimmed.slice(0, 120),
          playerName: this.custom.playerName,
          characterId: this.characterId,
        },
        { echo: true }
      );
      return;
    }
    this.sendJson({ type: 'chat', text: trimmed });
  }

  public proposeCyberRace(stageId: string, stageCode: string, stageTitle: string): void {
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      this.safeGpSendMessage(
        'race:propose',
        { stageId, stageCode, stageTitle },
        { echo: true }
      );
      return;
    }
    this.sendJson({ type: 'race:propose', stageId, stageCode, stageTitle });
  }

  public setCyberRaceReady(ready: boolean): void {
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      this.safeGpSendMessage('race:ready', { ready }, { echo: true });
      return;
    }
    this.sendJson({ type: 'race:ready', ready });
  }

  public startCyberRace(): void {
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      if (this.gp.multiplayer.isHost) {
        const readyIds = this.gpRace.participants.filter((p) => p.ready).map((p) => p.id);
        if (readyIds.length < 2) {
          this.callbacks.onRaceError?.(
            'Для запуска классического уровня нужно минимум 2 готовых игрока в лобби!'
          );
          return;
        }
        this.startGpRaceCountdown(readyIds);
      } else {
        this.safeGpSendMessage('race:start', {});
      }
      return;
    }
    this.sendJson({ type: 'race:start' });
  }

  public finishCyberRace(time: number): void {
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      this.safeGpSendMessage('race:finish', { time }, { echo: true });
      return;
    }
    this.sendJson({ type: 'race:finish', time });
  }

  public cancelCyberRace(): void {
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      this.safeGpSendMessage('race:cancel', {}, { echo: true });
      return;
    }
    this.sendJson({ type: 'race:cancel' });
  }

  public sendBrawlHit(
    targetId: string,
    damage: number,
    knockX: number,
    knockY: number,
    knockZ: number,
    kind: string
  ): void {
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      const targetNum = Number(targetId);
      const opts = Number.isFinite(targetNum) ? { target: targetNum } : undefined;
      this.safeGpSendMessage(
        'brawl:hit',
        {
          fromId: this.selfId,
          fromName: this.custom.playerName,
          damage,
          knockX,
          knockY,
          knockZ,
          kind,
        },
        opts
      );
      return;
    }
    this.sendJson({ type: 'brawl:hit', targetId, damage, knockX, knockY, knockZ, kind });
  }

  public sendBrawlKo(attackerId: string): void {
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      this.safeGpSendMessage('brawl:ko', { attackerId }, { echo: true });
      return;
    }
    this.sendJson({ type: 'brawl:ko', attackerId });
  }

  public disconnect(notify = true): void {
    this.active = false;
    this.gpSessionToken++;
    this.clearGpSendInFlightWatchdog();
    this.gpStateSendInFlight = false;
    this.gpBackoffUntil = 0;
    if (this.gpStateRetryTimer !== null) {
      window.clearTimeout(this.gpStateRetryTimer);
      this.gpStateRetryTimer = null;
    }
    this.gpStatePublishingBlocked = false;
    this.stopGpCountdown();
    this.clearAllGpPendingLeaves();
    if (this.gpKeepAliveTimer !== null) {
      window.clearInterval(this.gpKeepAliveTimer);
      this.gpKeepAliveTimer = null;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      try {
        old.close();
      } catch {
        // ignore
      }
    }
    if (this.gp) {
      const oldGp = this.gp;
      const oldChannelId = this.gpChannelId;
      this.gpChannelId = null;
      this.unbindGamePushListeners(oldGp);
      this.gpPlayers.clear();
      this.gpProfileLoaded.clear();
      this.gpLastSeenAt.clear();
      this.gpLastStateTs.clear();
      this.gpProfileAskAt.clear();
      if (oldGp.multiplayer.isConnected) {
        this.gpIntentionalDisconnect = true;
        const p = oldGp.multiplayer
          .disconnect()
          .catch(() => {
            // ignore disconnect errors during teardown
          })
          .finally(() => {
            this.gpIntentionalDisconnect = false;
            if (this.gpDisconnectPromise === p) {
              this.gpDisconnectPromise = null;
            }
          });
        this.gpDisconnectPromise = p;
      }
      if (notify && oldChannelId) {
        void oldGp.channels.leave?.({ channelId: oldChannelId })?.catch?.(() => {
          // ignore channel leave errors during teardown
        });
      }
      this.gp = null;
    }
    if (this.connected || this.selfId) {
      this.connected = false;
      this.selfId = null;
      if (notify) this.callbacks.onConnectionChange(false, null);
    }
  }
}
