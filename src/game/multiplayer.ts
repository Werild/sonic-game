import {
  CharacterCustomization,
  CyberRaceLobbyState,
  MultiplayerChatMessage,
  PlayableCharacterId,
  RemotePlayerInfo,
  RemotePlayerStatePayload,
  WorldBossArchetypeId,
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
  onRingCollected?: (ringIndex: number) => void;
  onWorldBossState?: (boss: WorldBossSyncPayload | null) => void;
  onWorldBossKilled?: (data: {
    boss: WorldBossSyncPayload;
    winnerId: string;
    winnerName: string;
    rewardIndex: number;
  }) => void;
  onWorldBossHitRequest?: (fromId: string, fromName: string, bossId: string, damage: number) => void;
  onError?: (message: string) => void;
}

export interface WorldBossSyncPayload {
  id: string;
  archetypeId: WorldBossArchetypeId;
  name: string;
  title: string;
  spotLabel: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  rewardIndex: number;
  rewardSummary: string;
  lastHitterName?: string;
  winnerId?: string | null;
  winnerName?: string | null;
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
  const rVel = (n: number) => Math.round(n * 20) / 20;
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
    // Keep fractional speed: integer quantization makes remote gait cadence visibly step.
    sp: Math.round(s.speed * 10) / 10,
    m: s.movementState.slice(0, 16),
    f,
  };
  const vx = rVel(s.vx);
  // Grounded states must not extrapolate a residual downward velocity on remote clients.
  const airborne = s.movementState === 'air' || s.movementState === 'air_boost' || s.movementState === 'homing' ||
    (s.abilityActive && (s.abilityKind === 'flight' || s.abilityKind === 'glide'));
  const vy = airborne ? rVel(s.vy) : 0;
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
  private gpLastNetworkStatsLogAt = 0;
  private gpStateErrorCount = 0;
  private gpRecoveryInFlight = false;
  private gpInitializerConfigured = false;
  private gpInitializerSetupInFlight = false;
  private gpBrawlKills: Record<string, number> = {};
  private gpRace: CyberRaceLobbyState = createEmptyRaceState();
  private gpCountdownTimer: number | null = null;
  private gpListenersBound = false;
  private gpVisibilityBound = false;
  private gpConnectInFlight = false;
  private gpSessionToken = 0;
  private gpDisconnectPromise: Promise<void> | null = null;
  private gpIntentionalDisconnect = false;
  private lastErrorNotified = '';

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
          // A profile response can arrive after Player State; never rewind a newer transform.
          state:
            this.gpPlayers.get(senderId)?.state ||
            parseRemoteState((data.state as Record<string, unknown>) || {}),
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

      case 'ring:pick': {
        if (senderId === this.selfId) return;
        const idx = Number(data.i);
        if (Number.isInteger(idx) && idx >= 0) {
          this.callbacks.onRingCollected?.(idx);
        }
        break;
      }

      case 'boss:state': {
        if (data.boss && typeof data.boss === 'object') {
          this.callbacks.onWorldBossState?.(data.boss as WorldBossSyncPayload);
        }
        break;
      }

      case 'boss:hit': {
        if (typeof data.bossId === 'string') {
          this.callbacks.onWorldBossHitRequest?.(
            senderId,
            String(data.fromName || 'Игрок'),
            data.bossId,
            Number(data.damage ?? 45)
          );
        }
        break;
      }

      case 'boss:killed': {
        if (data.boss && typeof data.boss === 'object') {
          this.callbacks.onWorldBossKilled?.({
            boss: data.boss as WorldBossSyncPayload,
            winnerId: String(data.winnerId || ''),
            winnerName: String(data.winnerName || 'Игрок'),
            rewardIndex: Number(data.rewardIndex ?? 0),
          });
        }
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
    if (this.gp.multiplayer.isHost) {
      void this.configureGpPlayerInitializer();
    } else {
      this.gpInitializerConfigured = false;
    }
    // Profile packets bootstrap identity/customization; transforms use Player State.
    this.sendGpProfile();
  };

  private gpOnPeerChange = () => {
    this.gpInitializerConfigured = false;
  };

  private async configureGpPlayerInitializer(): Promise<void> {
    const gp = this.gp;
    if (
      !gp?.multiplayer.isConnected ||
      !gp.multiplayer.isHost ||
      !gp.multiplayer.setPlayerInitializer ||
      this.gpInitializerConfigured ||
      this.gpInitializerSetupInFlight
    ) {
      return;
    }

    this.gpInitializerSetupInFlight = true;
    try {
      await gp.multiplayer.setPlayerInitializer(() => ({
        x: 0,
        y: 5.5,
        z: 48,
        yw: Math.PI,
        sp: 0,
        m: 'idle',
        f: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        k: '',
        h: 100,
      }));
      this.gpInitializerConfigured = true;
      console.info('[GamePush] Host player-state initializer configured.');
    } catch (err) {
      console.warn('[GamePush] Failed to configure player initializer:', err);
    } finally {
      this.gpInitializerSetupInFlight = false;
    }
  }

  private gpOnPlayersUpdated = (playersMap: unknown) => {
    if (!this.active || this.mode !== 'gamepush' || !this.gp || !this.selfId) return;
    const source =
      playersMap instanceof Map
        ? playersMap
        : this.gp.multiplayer.playersState;
    if (!(source instanceof Map)) return;

    for (const [rawId, rawState] of source.entries()) {
      const id = String(rawId);
      if (id === this.selfId || !rawState || typeof rawState !== 'object') continue;

      this.gpLastSeenAt.set(id, Date.now());
      this.cancelGpPendingLeave(id);
      const existing = this.gpPlayers.get(id);
      const nextState = parseRemoteState(rawState as Record<string, unknown>, existing?.state);

      if (existing) {
        existing.state = nextState;
        this.callbacks.onPlayerState(id, nextState);
      } else {
        const peerMeta = this.gp.multiplayer.connectedPlayers?.find(
          (player) => String(player.playerId) === id
        );
        const placeholder: RemotePlayerInfo = {
          id,
          characterId: 'sonic',
          custom: {
            ...this.custom,
            playerName: (peerMeta?.name || `Игрок ${id.slice(-4)}`).slice(0, 18),
          },
          state: nextState,
        };
        this.gpPlayers.set(id, placeholder);
        console.info(`[GamePush] Peer discovered via Player State: ${id}`);
        this.callbacks.onPlayerJoined(placeholder);
      }

      if (!this.gpProfileLoaded.has(id)) {
        this.askGpProfileIfNeeded(id);
      }
    }
  };

  private gpOnDisconnected = (reason?: unknown) => {
    console.warn('[GamePush] Multiplayer disconnected:', reason ?? 'no reason supplied');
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

  private handleGpPublishError(err: unknown): void {
    // Message publication failures (chat/race/combat events) must never throttle player transforms.
    console.warn('[GamePush] Custom message publish error:', err);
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

  private sendGpState(): void {
    const gp = this.gp;
    if (!gp?.multiplayer.isConnected || !this.selfId) return;

    // Player transforms belong in the SDK state stream, not custom Centrifugo messages.
    // The SDK batches peer updates on its own tick; the Three.js engine interpolates received snapshots.
    try {
      // Wait until the host has initialized this player's state (myState may be null or undefined).
      if (!gp.multiplayer.myState) return;
      gp.multiplayer.setPlayerState(encodeCompactGpState(this.latestState));
      this.gpLastSentAtEpoch = Date.now();
    } catch (err) {
      console.warn('[GamePush] setPlayerState failed:', err);
    }
  }

  private sendGpProfile(targetId?: string): void {
    if (!this.gp || !this.gp.multiplayer.isConnected || !this.selfId) return;
    const s = this.latestState;
    const payload = {
      id: this.selfId,
      characterId: this.characterId,
      custom: this.custom,
      state: encodeCompactGpState(s),
    };
    this.lastSentAt = performance.now();
    const numTarget = targetId ? Number(targetId) : NaN;
    const opts = Number.isFinite(numTarget) ? { target: numTarget } : undefined;
    this.safeGpSendMessage('profile', payload, opts);
  }

  private gpOnConnect = () => {
    if (!this.active || this.mode !== 'gamepush' || !this.gp) return;
    this.gpStateErrorCount = 0;
    void this.configureGpPlayerInitializer();
    console.info(
      `[GamePush] Connect event: isConnected=${this.gp.multiplayer.isConnected}, isHost=${this.gp.multiplayer.isHost}, players=${this.gp.multiplayer.connectedPlayers?.length ?? 0}`
    );
  };

  private gpOnErrorSendState = (err: unknown) => {
    console.warn('[GamePush] Player State synchronization error:', err);
    if (!this.active || this.mode !== 'gamepush' || this.gpRecoveryInFlight) return;

    // A connected flag can remain true while the realtime publish path is stalled.
    // Recover after repeated SDK state-publish errors during the current connection.
    this.gpStateErrorCount += 1;
    if (this.gpStateErrorCount < 3) return;
    void this.recoverGamePushConnection('three consecutive Player State publish errors');
  };

  private async recoverGamePushConnection(reason: string): Promise<void> {
    const gp = this.gp;
    if (!gp || !this.active || this.mode !== 'gamepush' || this.gpRecoveryInFlight) return;
    this.gpRecoveryInFlight = true;
    console.warn(`[GamePush] Reconnecting stalled transport: ${reason}`);
    this.gpIntentionalDisconnect = true;
    // Defer execution one microtask so disconnectTask is assigned before finally can inspect it.
    const disconnectTask = Promise.resolve().then(async () => {
      try {
        if (gp.multiplayer.isConnected) {
          await gp.multiplayer.disconnect();
        }
      } catch (err) {
        console.warn('[GamePush] Recovery disconnect warning:', err);
      } finally {
        this.gpIntentionalDisconnect = false;
        this.gpRecoveryInFlight = false;
        if (this.gp === gp && this.active && this.mode === 'gamepush') {
          if (this.connected) {
            this.connected = false;
            this.selfId = null;
            this.callbacks.onConnectionChange(false, null);
          }
          this.gpStateErrorCount = 0;
          this.scheduleReconnect();
        }
        if (this.gpDisconnectPromise === disconnectTask) {
          this.gpDisconnectPromise = null;
        }
      }
    });
    this.gpDisconnectPromise = disconnectTask;
    await disconnectTask;
  }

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
    void this.configureGpPlayerInitializer();
    this.sendGpProfile();
    this.sendGpState();
  };

  private gpOnVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') {
      console.warn('[GamePush] Tab hidden — browser may throttle background updates.');
      return;
    }
    if (
      document.visibilityState === 'visible' &&
      this.active &&
      this.mode === 'gamepush' &&
      this.gp?.multiplayer.isConnected
    ) {
      // Refresh metadata after returning; the next game tick publishes the latest Player State.
      this.sendGpProfile();
      this.sendGpState();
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
    gp.multiplayer.on('playersUpdated', this.gpOnPlayersUpdated);
    gp.multiplayer.on('playerJoined', this.gpOnPlayerJoined);
    gp.multiplayer.on('playerLeft', this.gpOnPlayerLeft);
    gp.multiplayer.on('becameHost', this.gpOnHostChange);
    gp.multiplayer.on('becamePeer', this.gpOnPeerChange);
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
    gp.multiplayer.off('playersUpdated', this.gpOnPlayersUpdated);
    gp.multiplayer.off('playerJoined', this.gpOnPlayerJoined);
    gp.multiplayer.off('playerLeft', this.gpOnPlayerLeft);
    gp.multiplayer.off('becameHost', this.gpOnHostChange);
    gp.multiplayer.off('becamePeer', this.gpOnPeerChange);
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
        // Sonic movement and racing need the low-latency 60Hz state stream.
        gp.multiplayer.definePlayerSchema({
          // The Three.js engine already buffers/interpolates remote snapshots.
          // Keep SDK interpolation off to avoid stacking two smoothing buffers.
          x: { interpolate: false },
          y: { interpolate: false },
          z: { interpolate: false },
          yw: { interpolate: false },
          sp: { interpolate: false },
          vx: { interpolate: false },
          vy: { interpolate: false },
          vz: { interpolate: false },
          m: { interpolate: false },
          f: { interpolate: false },
          k: { interpolate: false },
          h: { interpolate: false },
        });
        gp.multiplayer.setMode?.('fast');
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
          this.gpInitializerConfigured = false;
          const connectResult = await gp.multiplayer.connect({ channelId: channel.id });
          if (connectResult?.success === false) {
            throw new Error('GamePush multiplayer.connect returned success=false');
          }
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
        this.gpLastSentAtEpoch = 0;

        console.info(
          `[GamePush] Connected: room="${this.roomId}", channelId=${channel.id}, selfId=${this.selfId}, isHost=${gp.multiplayer.isHost}, connectedPlayers=${gp.multiplayer.connectedPlayers?.length ?? 0}, preservedPeers=${isSameChannelReconnect ? this.gpPlayers.size : 0}`
        );

        this.callbacks.onConnectionChange(true, this.selfId);
        // Host selection is asynchronous; configure now as well as on becameHost.
        void this.configureGpPlayerInitializer();
        this.gpOnPlayersUpdated(gp.multiplayer.playersState);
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

          const stats = this.gp.multiplayer.networkStats;
          const statsNow = Date.now();
          if (stats && statsNow - this.gpLastNetworkStatsLogAt >= 15000) {
            this.gpLastNetworkStatsLogAt = statsNow;
            console.info(
              `[GamePush] Network stats: ping=${stats.ping}ms, bufferSize=${stats.bufferSize}, bufferDelay=${stats.bufferDelay}ms`
            );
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
          const oldGp = this.gp;
          this.mode = 'ws';
          if (oldGp) {
            this.unbindGamePushListeners(oldGp);
            if (this.gpKeepAliveTimer !== null) {
              window.clearInterval(this.gpKeepAliveTimer);
              this.gpKeepAliveTimer = null;
            }
            this.gpIntentionalDisconnect = true;
            try {
              if (oldGp.multiplayer.isConnected) {
                await oldGp.multiplayer.disconnect();
              }
              if (this.gpChannelId) {
                await oldGp.channels.leave?.({ channelId: this.gpChannelId }).catch(() => {
                  // Ignore a channel that is already left.
                });
              }
            } catch (cleanupErr) {
              console.warn('[GamePush] Cleanup before WebSocket fallback failed:', cleanupErr);
            } finally {
              this.gpIntentionalDisconnect = false;
              this.gp = null;
              this.gpChannelId = null;
              this.gpInitializerConfigured = false;
              this.gpStateErrorCount = 0;
            }
          }
          this.connected = false;
          this.selfId = null;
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
        if (msg.worldBoss) {
          this.callbacks.onWorldBossState?.(msg.worldBoss as WorldBossSyncPayload);
        }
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
      } else if (type === 'ring:pick') {
        const idx = Number(msg.i);
        if (Number.isInteger(idx) && idx >= 0) {
          this.callbacks.onRingCollected?.(idx);
        }
      } else if (type === 'boss:state') {
        this.callbacks.onWorldBossState?.((msg.boss as WorldBossSyncPayload) ?? null);
      } else if (type === 'boss:killed' && msg.boss) {
        this.callbacks.onWorldBossKilled?.({
          boss: msg.boss as WorldBossSyncPayload,
          winnerId: String(msg.winnerId ?? ''),
          winnerName: String(msg.winnerName ?? 'Игрок'),
          rewardIndex: Number(msg.rewardIndex ?? 0),
        });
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
      // sendState is called from the engine's frame loop. setPlayerState is intentionally
      // fed each frame; GamePush batches it at the selected SDK tick rate and skips unchanged data.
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

  public sendRingCollected(ringIndex: number): void {
    if (!Number.isInteger(ringIndex) || ringIndex < 0) return;
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      this.safeGpSendMessage('ring:pick', { i: ringIndex });
      return;
    }
    this.sendJson({ type: 'ring:pick', i: ringIndex });
  }

  public isGamePushHost(): boolean {
    if (this.mode === 'gamepush') {
      return Boolean(this.gp?.multiplayer.isHost);
    }
    return false;
  }

  public sendBossHit(bossId: string, damage: number): void {
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      this.safeGpSendMessage(
        'boss:hit',
        { bossId, damage: Math.round(damage), fromName: this.custom.playerName },
        { echo: true }
      );
      return;
    }
    this.sendJson({ type: 'boss:hit', bossId, damage: Math.round(damage) });
  }

  public broadcastGpBossState(boss: WorldBossSyncPayload): void {
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      this.safeGpSendMessage('boss:state', { boss }, { echo: true });
    }
  }

  public broadcastGpBossKilled(
    boss: WorldBossSyncPayload,
    winnerId: string,
    winnerName: string,
    rewardIndex: number
  ): void {
    if (this.mode === 'gamepush' && this.gp?.multiplayer.isConnected) {
      this.safeGpSendMessage('boss:killed', { boss, winnerId, winnerName, rewardIndex }, { echo: true });
    }
  }

  public requestBossSpawn(): void {
    if (this.mode === 'gamepush') return;
    this.sendJson({ type: 'boss:request_spawn' });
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
