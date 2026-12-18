import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type PlayableCharacterId =
  | 'sonic'
  | 'shadow'
  | 'tails'
  | 'knuckles'
  | 'silver'
  | 'blaze'
  | 'sage';

type HatAccessory = 'none' | 'goggles' | 'visor' | 'crown' | 'headphones';
type BackGear = 'none' | 'jetpack' | 'wings' | 'scarf';

interface CharacterCustomization {
  playerName: string;
  primaryColor: string;
  accentColor: string;
  auraColor: string;
  eyeColor: string;
  hat: HatAccessory;
  backGear: BackGear;
  scale: number;
}

interface PlayerStatePayload {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  movementState: string;
  isBoosting: boolean;
  isSuperForm: boolean;
  abilityActive?: boolean;
  abilityKind?: string;
  brawlHp?: number;
  inSkyArena?: boolean;
  inCyberRace?: boolean;
}

interface ServerPlayer {
  id: string;
  roomId: string;
  characterId: PlayableCharacterId;
  custom: CharacterCustomization;
  state: PlayerStatePayload;
  updatedAt: number;
}

interface ClientSession {
  ws: WebSocket;
  player: ServerPlayer | null;
  alive: boolean;
}

interface RoomRaceState {
  status: 'idle' | 'lobby' | 'countdown' | 'racing' | 'finished';
  stageId: string;
  stageCode: string;
  stageTitle: string;
  hostId: string | null;
  countdown: number;
  readyIds: Set<string>;
  finishedTimes: Map<string, number>;
  countdownTimer: ReturnType<typeof setInterval> | null;
}

interface RoomRuntimeMeta {
  race: RoomRaceState;
  brawlKills: Map<string, number>;
}

const VALID_CHARACTERS = new Set<PlayableCharacterId>([
  'sonic',
  'shadow',
  'tails',
  'knuckles',
  'silver',
  'blaze',
  'sage',
]);

const VALID_HATS = new Set<HatAccessory>(['none', 'goggles', 'visor', 'crown', 'headphones']);
const VALID_BACK_GEAR = new Set<BackGear>(['none', 'jetpack', 'wings', 'scarf']);

function sanitizeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function sanitizeRoomId(val: unknown): string {
  if (typeof val !== 'string') return 'OPEN-WORLD-1';
  const cleaned = val.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
  return cleaned || 'OPEN-WORLD-1';
}

function sanitizeCharacterId(val: unknown): PlayableCharacterId {
  if (typeof val === 'string' && VALID_CHARACTERS.has(val as PlayableCharacterId)) {
    return val as PlayableCharacterId;
  }
  return 'sonic';
}

function sanitizeCustomization(raw: unknown): CharacterCustomization {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawName = typeof obj.playerName === 'string' ? obj.playerName.trim() : '';
  const playerName = rawName.replace(/[<>]/g, '').slice(0, 18) || 'Игрок';
  const hat =
    typeof obj.hat === 'string' && VALID_HATS.has(obj.hat as HatAccessory)
      ? (obj.hat as HatAccessory)
      : 'none';
  const backGear =
    typeof obj.backGear === 'string' && VALID_BACK_GEAR.has(obj.backGear as BackGear)
      ? (obj.backGear as BackGear)
      : 'none';
  const rawScale = typeof obj.scale === 'number' && Number.isFinite(obj.scale) ? obj.scale : 1.0;
  const scale = Math.min(1.18, Math.max(0.86, rawScale));

  return {
    playerName,
    primaryColor: sanitizeHex(obj.primaryColor, '#1d7cf2'),
    accentColor: sanitizeHex(obj.accentColor, '#ef4444'),
    auraColor: sanitizeHex(obj.auraColor, '#22e8ff'),
    eyeColor: sanitizeHex(obj.eyeColor, '#10b981'),
    hat,
    backGear,
    scale,
  };
}

function clampNum(v: unknown, fallback: number, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

function sanitizePlayerState(raw: unknown): PlayerStatePayload {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    x: clampNum(obj.x, 0, -4500, 4500),
    y: clampNum(obj.y, 6, -300, 1800),
    z: clampNum(obj.z, 48, -5000, 4500),
    yaw: clampNum(obj.yaw, Math.PI, -100, 100),
    vx: clampNum(obj.vx, 0, -300, 300),
    vy: clampNum(obj.vy, 0, -300, 300),
    vz: clampNum(obj.vz, 0, -300, 300),
    speed: clampNum(obj.speed, 0, 0, 260),
    movementState: typeof obj.movementState === 'string' ? obj.movementState.slice(0, 24) : 'idle',
    isBoosting: Boolean(obj.isBoosting),
    isSuperForm: Boolean(obj.isSuperForm),
    abilityActive: Boolean(obj.abilityActive),
    abilityKind: typeof obj.abilityKind === 'string' ? obj.abilityKind.slice(0, 20) : '',
    brawlHp: clampNum(obj.brawlHp, 100, 0, 100),
    inSkyArena: Boolean(obj.inSkyArena),
    inCyberRace: Boolean(obj.inCyberRace),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  const rooms = new Map<string, Map<string, ClientSession>>();
  const roomMeta = new Map<string, RoomRuntimeMeta>();
  let nextPlayerSeq = 1;

  const createDefaultRace = (): RoomRaceState => ({
    status: 'idle',
    stageId: 'portal_1_1',
    stageCode: '1-1',
    stageTitle: 'Green Hill · 3D',
    hostId: null,
    countdown: 0,
    readyIds: new Set(),
    finishedTimes: new Map(),
    countdownTimer: null,
  });

  const getOrCreateRoom = (roomId: string): Map<string, ClientSession> => {
    let room = rooms.get(roomId);
    if (!room) {
      room = new Map();
      rooms.set(roomId, room);
    }
    if (!roomMeta.has(roomId)) {
      roomMeta.set(roomId, {
        race: createDefaultRace(),
        brawlKills: new Map(),
      });
    }
    return room;
  };

  const serializeRaceState = (roomId: string) => {
    const room = rooms.get(roomId);
    const meta = roomMeta.get(roomId);
    const race = meta?.race ?? createDefaultRace();
    const participants: Array<{
      id: string;
      name: string;
      characterId: PlayableCharacterId;
      ready: boolean;
      finishedTime: number | null;
    }> = [];
    if (room) {
      for (const [pid, sess] of room.entries()) {
        if (!sess.player) continue;
        participants.push({
          id: pid,
          name: sess.player.custom.playerName,
          characterId: sess.player.characterId,
          ready: race.readyIds.has(pid),
          finishedTime: race.finishedTimes.get(pid) ?? null,
        });
      }
    }
    return {
      status: race.status,
      stageId: race.stageId,
      stageCode: race.stageCode,
      stageTitle: race.stageTitle,
      hostId: race.hostId,
      countdown: race.countdown,
      participants,
    };
  };

  const serializeBrawlKills = (roomId: string): Record<string, number> => {
    const meta = roomMeta.get(roomId);
    const out: Record<string, number> = {};
    if (meta) {
      for (const [k, v] of meta.brawlKills.entries()) {
        out[k] = v;
      }
    }
    return out;
  };

  const broadcastToRoom = (roomId: string, payload: unknown, exceptId?: string) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const msg = JSON.stringify(payload);
    for (const [id, sess] of room.entries()) {
      if (id === exceptId) continue;
      if (sess.ws.readyState === WebSocket.OPEN) {
        sess.ws.send(msg);
      }
    }
  };

  const removeSessionFromRoom = (session: ClientSession) => {
    const player = session.player;
    if (!player) return;
    const room = rooms.get(player.roomId);
    const meta = roomMeta.get(player.roomId);
    if (meta) {
      meta.race.readyIds.delete(player.id);
      meta.brawlKills.delete(player.id);
      if (meta.race.hostId === player.id) {
        meta.race.hostId = null;
      }
    }
    if (room) {
      room.delete(player.id);
      broadcastToRoom(player.roomId, {
        type: 'player:left',
        id: player.id,
      });
      if (room.size === 0) {
        if (meta?.race.countdownTimer) {
          clearInterval(meta.race.countdownTimer);
          meta.race.countdownTimer = null;
        }
        rooms.delete(player.roomId);
        roomMeta.delete(player.roomId);
      } else if (meta && meta.race.status !== 'idle') {
        if (meta.race.status === 'countdown' && meta.race.readyIds.size < 2) {
          if (meta.race.countdownTimer) {
            clearInterval(meta.race.countdownTimer);
            meta.race.countdownTimer = null;
          }
          meta.race.status = 'lobby';
          meta.race.countdown = 0;
        }
        broadcastToRoom(player.roomId, {
          type: 'race:state',
          race: serializeRaceState(player.roomId),
        });
      }
    }
    session.player = null;
  };

  // Lightweight health check for Render / uptime monitoring
  app.get('/health', (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json({ ok: true, rooms: rooms.size });
  });

  // REST API: Live public rooms directory (with CORS for Yandex Games origin)
  app.options('/api/multiplayer/rooms', (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.sendStatus(204);
  });
  app.get('/api/multiplayer/rooms', (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const defaults = [
      { id: 'OPEN-WORLD-1', title: 'Открытый мир · Кронос + Арес #1' },
      { id: 'OPEN-WORLD-2', title: 'Скоростная трасса · Кронос + Арес #2' },
      { id: 'ARES-CITY-VIP', title: 'Мегаполис Арес · Ночная встреча' },
    ];
    const list = defaults.map((d) => ({
      id: d.id,
      title: d.title,
      players: rooms.get(d.id)?.size ?? 0,
    }));
    for (const [roomId, members] of rooms.entries()) {
      if (!defaults.some((d) => d.id === roomId)) {
        list.push({
          id: roomId,
          title: `Комната ${roomId}`,
          players: members.size,
        });
      }
    }
    res.json({ rooms: list });
  });

  let viteServer: { close: () => Promise<void> } | null = null;
  if (process.env.NODE_ENV !== 'production') {
    app.get('/sdk.js', (_req, res) => {
      res.type('application/javascript').send('/* Yandex Games SDK is injected in production */\n');
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null, allowedHosts: true, cors: true },
      appType: 'spa',
    });
    viteServer = vite;
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const idxPath = path.join(distDir, 'index.html');
      if (fs.existsSync(idxPath)) {
        res.sendFile(idxPath);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const session: ClientSession = { ws, player: null, alive: true };

    ws.on('pong', () => {
      session.alive = true;
    });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;
      if (type === 'join') {
        // Leave previous room cleanly if re-joining
        removeSessionFromRoom(session);

        const roomId = sanitizeRoomId(msg.roomId);
        const characterId = sanitizeCharacterId(msg.characterId);
        const custom = sanitizeCustomization(msg.custom);
        const state = sanitizePlayerState(msg.state);
        const id = `p_${Date.now().toString(36)}_${nextPlayerSeq++}`;

        const player: ServerPlayer = {
          id,
          roomId,
          characterId,
          custom,
          state,
          updatedAt: Date.now(),
        };

        session.player = player;
        const room = getOrCreateRoom(roomId);
        room.set(id, session);

        const existingPlayers: ServerPlayer[] = [];
        for (const [peerId, peerSess] of room.entries()) {
          if (peerId !== id && peerSess.player) {
            existingPlayers.push(peerSess.player);
          }
        }

        ws.send(
          JSON.stringify({
            type: 'init',
            selfId: id,
            roomId,
            players: existingPlayers,
            race: serializeRaceState(roomId),
            brawlKills: serializeBrawlKills(roomId),
          })
        );

        broadcastToRoom(
          roomId,
          {
            type: 'player:joined',
            player,
          },
          id
        );
        if ((roomMeta.get(roomId)?.race.status ?? 'idle') !== 'idle') {
          broadcastToRoom(roomId, {
            type: 'race:state',
            race: serializeRaceState(roomId),
          });
        }
        return;
      }

      if (!session.player) return;

      if (type === 'state') {
        const nextState = sanitizePlayerState(msg.state);
        session.player.state = nextState;
        session.player.updatedAt = Date.now();
        broadcastToRoom(
          session.player.roomId,
          {
            type: 'player:state',
            id: session.player.id,
            state: nextState,
          },
          session.player.id
        );
        return;
      }

      if (type === 'profile') {
        session.player.characterId = sanitizeCharacterId(msg.characterId);
        session.player.custom = sanitizeCustomization(msg.custom);
        session.player.updatedAt = Date.now();
        broadcastToRoom(
          session.player.roomId,
          {
            type: 'player:updated',
            player: session.player,
          },
          session.player.id
        );
        return;
      }

      if (type === 'chat') {
        const rawText = typeof msg.text === 'string' ? msg.text.trim() : '';
        const text = rawText.replace(/[<>]/g, '').slice(0, 120);
        if (!text) return;
        const payload = {
          type: 'player:chat',
          id: session.player.id,
          playerName: session.player.custom.playerName,
          characterId: session.player.characterId,
          text,
          ts: Date.now(),
        };
        // Broadcast to everyone in the room including sender for authoritative confirmation
        broadcastToRoom(session.player.roomId, payload);
        return;
      }

      const roomId = session.player.roomId;
      const meta = roomMeta.get(roomId);
      const room = rooms.get(roomId);
      if (!meta || !room) return;

      if (type === 'race:propose') {
        const stageId = typeof msg.stageId === 'string' ? msg.stageId.slice(0, 32) : 'portal_1_1';
        const stageCode = typeof msg.stageCode === 'string' ? msg.stageCode.slice(0, 12) : '1-1';
        const stageTitle = typeof msg.stageTitle === 'string' ? msg.stageTitle.slice(0, 48) : 'Green Hill · 3D';
        if (meta.race.countdownTimer) {
          clearInterval(meta.race.countdownTimer);
          meta.race.countdownTimer = null;
        }
        meta.race.status = 'lobby';
        meta.race.stageId = stageId;
        meta.race.stageCode = stageCode;
        meta.race.stageTitle = stageTitle;
        meta.race.hostId = session.player.id;
        meta.race.countdown = 0;
        meta.race.readyIds.clear();
        meta.race.readyIds.add(session.player.id);
        meta.race.finishedTimes.clear();
        broadcastToRoom(roomId, {
          type: 'race:state',
          race: serializeRaceState(roomId),
        });
        return;
      }

      if (type === 'race:ready') {
        if (meta.race.status === 'idle') {
          meta.race.status = 'lobby';
          meta.race.hostId = meta.race.hostId ?? session.player.id;
        }
        if (meta.race.status === 'lobby') {
          if (msg.ready) {
            meta.race.readyIds.add(session.player.id);
          } else {
            meta.race.readyIds.delete(session.player.id);
          }
          broadcastToRoom(roomId, {
            type: 'race:state',
            race: serializeRaceState(roomId),
          });
        }
        return;
      }

      if (type === 'race:start') {
        if (meta.race.status !== 'lobby') return;
        if (room.size < 2 || meta.race.readyIds.size < 2) {
          ws.send(
            JSON.stringify({
              type: 'race:error',
              message: 'Для запуска классического уровня нужно минимум 2 готовых игрока в лобби!',
            })
          );
          return;
        }
        meta.race.status = 'countdown';
        meta.race.countdown = 3;
        meta.race.finishedTimes.clear();
        broadcastToRoom(roomId, {
          type: 'race:state',
          race: serializeRaceState(roomId),
        });

        if (meta.race.countdownTimer) clearInterval(meta.race.countdownTimer);
        meta.race.countdownTimer = setInterval(() => {
          if (!rooms.has(roomId) || meta.race.readyIds.size < 2) {
            if (meta.race.countdownTimer) clearInterval(meta.race.countdownTimer);
            meta.race.countdownTimer = null;
            meta.race.status = 'lobby';
            meta.race.countdown = 0;
            broadcastToRoom(roomId, { type: 'race:state', race: serializeRaceState(roomId) });
            return;
          }
          meta.race.countdown -= 1;
          if (meta.race.countdown <= 0) {
            if (meta.race.countdownTimer) clearInterval(meta.race.countdownTimer);
            meta.race.countdownTimer = null;
            meta.race.status = 'racing';
            meta.race.countdown = 0;
            broadcastToRoom(roomId, {
              type: 'race:go',
              stageId: meta.race.stageId,
              readyIds: Array.from(meta.race.readyIds),
            });
          }
          broadcastToRoom(roomId, {
            type: 'race:state',
            race: serializeRaceState(roomId),
          });
        }, 1000);
        return;
      }

      if (type === 'race:finish') {
        const time = clampNum(msg.time, 999, 1, 9999);
        if (meta.race.status === 'racing' && !meta.race.finishedTimes.has(session.player.id)) {
          meta.race.finishedTimes.set(session.player.id, time);
          const place = meta.race.finishedTimes.size;
          broadcastToRoom(roomId, {
            type: 'player:chat',
            id: session.player.id,
            playerName: 'СИСТЕМА ГОНКИ',
            characterId: session.player.characterId,
            text: `${session.player.custom.playerName} финишировал #${place} (${time.toFixed(2)}с)!`,
            ts: Date.now(),
          });
          if (meta.race.finishedTimes.size >= Math.max(2, meta.race.readyIds.size)) {
            meta.race.status = 'finished';
          }
          broadcastToRoom(roomId, {
            type: 'race:state',
            race: serializeRaceState(roomId),
          });
        }
        return;
      }

      if (type === 'race:cancel') {
        if (meta.race.countdownTimer) {
          clearInterval(meta.race.countdownTimer);
          meta.race.countdownTimer = null;
        }
        meta.race.status = 'idle';
        meta.race.countdown = 0;
        meta.race.readyIds.clear();
        meta.race.finishedTimes.clear();
        broadcastToRoom(roomId, {
          type: 'race:state',
          race: serializeRaceState(roomId),
        });
        return;
      }

      if (type === 'brawl:hit' && typeof msg.targetId === 'string') {
        const targetSess = room.get(msg.targetId);
        if (targetSess && targetSess.ws.readyState === WebSocket.OPEN) {
          targetSess.ws.send(
            JSON.stringify({
              type: 'brawl:hit',
              fromId: session.player.id,
              fromName: session.player.custom.playerName,
              damage: clampNum(msg.damage, 18, 4, 60),
              knockX: clampNum(msg.knockX, 0, -60, 60),
              knockY: clampNum(msg.knockY, 12, -30, 50),
              knockZ: clampNum(msg.knockZ, 0, -60, 60),
              kind: typeof msg.kind === 'string' ? msg.kind.slice(0, 20) : 'melee',
            })
          );
        }
        return;
      }

      if (type === 'brawl:ko') {
        const attackerId = typeof msg.attackerId === 'string' ? msg.attackerId : '';
        let attackerName = 'Арена';
        if (attackerId && attackerId !== session.player.id) {
          meta.brawlKills.set(attackerId, (meta.brawlKills.get(attackerId) ?? 0) + 1);
          attackerName = room.get(attackerId)?.player?.custom.playerName ?? 'Соперник';
        }
        broadcastToRoom(roomId, {
          type: 'brawl:scores',
          kills: serializeBrawlKills(roomId),
          attackerId,
          attackerName,
          victimName: session.player.custom.playerName,
        });
      }
    });

    ws.on('close', () => {
      removeSessionFromRoom(session);
    });

    ws.on('error', () => {
      removeSessionFromRoom(session);
    });
  });

  // Heartbeat sweep for stale mobile connections
  const heartbeat = setInterval(() => {
    for (const room of rooms.values()) {
      for (const sess of room.values()) {
        if (!sess.alive) {
          sess.ws.terminate();
          removeSessionFromRoom(sess);
          continue;
        }
        sess.alive = false;
        if (sess.ws.readyState === WebSocket.OPEN) {
          sess.ws.ping();
        }
      }
    }
  }, 15000);

  wss.on('close', () => clearInterval(heartbeat));
  wss.on('error', (err) => {
    console.error('[WSS] error:', err);
  });
  server.on('error', (err) => {
    console.error('[HTTP] server error:', err);
  });

  const portArgIdx = process.argv.indexOf('--port');
  const cliPort =
    portArgIdx !== -1 && process.argv[portArgIdx + 1] ? Number(process.argv[portArgIdx + 1]) : NaN;
  const hostArgIdx = process.argv.indexOf('--host');
  const cliHost =
    hostArgIdx !== -1 && process.argv[hostArgIdx + 1] ? process.argv[hostArgIdx + 1] : '';
  const port = Number.isFinite(cliPort) && cliPort > 0 ? cliPort : Number(process.env.PORT) || 3000;
  const host = cliHost || process.env.HOST || '0.0.0.0';

  const shutdown = () => {
    clearInterval(heartbeat);
    wss.close();
    server.close(() => {
      if (viteServer) {
        void viteServer.close().finally(() => process.exit(0));
      } else {
        process.exit(0);
      }
    });
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  server.listen(port, host, () => {
    console.log(`Starfall Frontiers server listening on http://${host}:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
