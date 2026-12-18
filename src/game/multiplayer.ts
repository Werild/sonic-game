import {
  CharacterCustomization,
  CyberRaceLobbyState,
  MultiplayerChatMessage,
  PlayableCharacterId,
  RemotePlayerInfo,
  RemotePlayerStatePayload,
} from './types';

export const DEFAULT_ONLINE_SERVER_URL = 'https://sonic-game-s3x1.onrender.com';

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

function getConfiguredServerUrl(): string {
  const envUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_MULTIPLAYER_SERVER_URL;
  return typeof envUrl === 'string' ? envUrl.trim().replace(/\/+$/, '') : '';
}

export function getMultiplayerApiBaseUrl(isYandexGames = false): string {
  const envUrl = getConfiguredServerUrl();
  if (envUrl) return envUrl;
  if (isYandexGames || isYandexGamesHost()) {
    return DEFAULT_ONLINE_SERVER_URL;
  }
  return '';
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
  const envUrl = getConfiguredServerUrl();
  if (envUrl) {
    return `${envUrl.replace(/^http/i, 'ws')}/ws`;
  }
  if (yandex) {
    return `${DEFAULT_ONLINE_SERVER_URL.replace(/^http/i, 'ws')}/ws`;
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
  onPlayerState: (id: string, state: RemotePlayerStatePayload) => void;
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
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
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
    this.openSocket();
  }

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
    const delay = Math.min(6000, 1000 + this.reconnectAttempts * 1000);
    this.reconnectAttempts++;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.openSocket();
    }, delay);
  }

  private sendJson(payload: unknown): void {
    if (!this.active || !this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  public sendState(state: RemotePlayerStatePayload): void {
    this.latestState = state;
    if (!this.active || !this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;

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
    this.sendJson({
      type: 'profile',
      characterId: this.characterId,
      custom: this.custom,
    });
  }

  public sendChat(text: string): void {
    const trimmed = text.trim();
    if (!trimmed) return;
    this.sendJson({ type: 'chat', text: trimmed });
  }

  public proposeCyberRace(stageId: string, stageCode: string, stageTitle: string): void {
    this.sendJson({ type: 'race:propose', stageId, stageCode, stageTitle });
  }

  public setCyberRaceReady(ready: boolean): void {
    this.sendJson({ type: 'race:ready', ready });
  }

  public startCyberRace(): void {
    this.sendJson({ type: 'race:start' });
  }

  public finishCyberRace(time: number): void {
    this.sendJson({ type: 'race:finish', time });
  }

  public cancelCyberRace(): void {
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
    this.sendJson({ type: 'brawl:hit', targetId, damage, knockX, knockY, knockZ, kind });
  }

  public sendBrawlKo(attackerId: string): void {
    this.sendJson({ type: 'brawl:ko', attackerId });
  }

  public disconnect(notify = true): void {
    this.active = false;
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
    if (this.connected || this.selfId) {
      this.connected = false;
      this.selfId = null;
      if (notify) this.callbacks.onConnectionChange(false, null);
    }
  }
}
