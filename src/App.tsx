import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AntiAliasingMode,
  CharacterCustomization,
  CutsceneSnapshot,
  CyberClearResult,
  CyberStageRecord,
  DialogueEntry,
  GameScreen,
  GraphicsQuality,
  HudSnapshot,
  PlayableCharacterId,
  RingShopUpgrades,
  SavedProgress,
  WeatherType,
  normalizeGraphicsQuality,
} from './game/types';
import { StarfallGameEngine, STORY_CHAPTERS } from './game/engine';
import { createDefaultCustomization } from './game/characters';
import { CYBER_STAGES } from './game/cyberspace';
import { soundEngine } from './game/audio';
import { voiceEngine, detectCutsceneVoiceGroup } from './game/voice';
import { yandexGames, YandexProfile, GhostSessionEntry, LeaderboardEntry, YandexDeviceType } from './game/yandex';
import { TitleOverlay } from './components/TitleOverlay';
import { MultiplayerLobbyOverlay } from './components/MultiplayerLobbyOverlay';
import { GameHud } from './components/GameHud';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { ComicStoryMode, StoryComicOverlay } from './components/StoryComicOverlay';
import { WorldMapModal } from './components/WorldMapModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { PhotoCameraValues, PhotoModeOverlay } from './components/PhotoModeOverlay';
import {
  AuraDef,
  DEFAULT_RING_UPGRADES,
  REFILL_RING_COST,
  RING_UPGRADE_DEFS,
  RingShopModal,
  UpgradeDef,
} from './components/RingShopModal';
import { Play, RotateCcw, Home, Trophy, Gamepad2, Volume2, VolumeX, Zap, Star, ArrowRight, Plane, Palette, LogOut, Tv, BookmarkPlus, Camera, Video, Square, BookOpen } from 'lucide-react';

const SAVE_KEY = 'starfall_frontiers_save_v1';
const CUSTOM_SAVE_KEY = 'starfall_mp_custom_v1';

const INITIAL_HUD: HudSnapshot = {
  speedKmh: 0,
  maxSpeedKmh: 365,
  rings: 15,
  boostEnergy: 100,
  hp: 100,
  maxHp: 100,
  emeralds: 0,
  totalEmeralds: 7,
  emeraldMissions: [],
  worldQuests: [],
  activeRace: null,
  memoryTokens: 0,
  totalTokens: 8,
  movementState: 'idle',
  isBoosting: false,
  isWallRunning: false,
  isGrinding: false,
  isSuperForm: false,
  canTransformSuper: false,
  hasHomingTarget: false,
  homingScreenPos: { x: 0, y: 0, visible: false, label: '' },
  interactPrompt: null,
  chapterIndex: 0,
  chapterTitle: STORY_CHAPTERS[0].title,
  chapterObjective: STORY_CHAPTERS[0].objective,
  bossActive: false,
  bossName: '',
  bossHp: 500,
  bossMaxHp: 500,
  bossShielded: true,
  bossPhase: 1,
  bossAttackState: 'idle',
  superFlightActive: false,
  comboCount: 0,
  cyloopReady: true,
  playerPos: { x: 0, y: 4, z: 48 },
  playerYaw: Math.PI,
  biomeName: 'Лагерь Пробуждения',
  weather: 'clear',
  fps: 60,
  score: 0,
  isInWater: false,
  waterBreath: 10,
  maxWaterBreath: 10,
  minimapMarkers: [],
  worldEvents: [],
  worldBoss: null,
  playerDeath: null,
  skyBrawl: {
    active: false,
    mode: 'pvp',
    roundTimeLeft: 180,
    selfHp: 100,
    selfMaxHp: 100,
    kills: 0,
    deaths: 0,
    botsRemaining: 0,
    leaderboard: [],
    lastKoText: null,
  },
  cyberRace: {
    status: 'idle',
    stageId: 'portal_1_1',
    stageCode: '1-1',
    stageTitle: 'Green Hill · 3D',
    hostId: null,
    countdown: 0,
    participants: [],
  },
  cyberStage: null,
  boostIntensity: 0,
  sageComm: null,
  characterId: 'sonic',
  abilityStamina: 100,
  abilityMaxStamina: 100,
  abilityFatigued: false,
  abilityActive: false,
  parryActive: false,
  abilityCooldown: 0,
  abilityLabel: 'Звуковая Волна [Q]',
  abilityHint: 'Пробел в воздухе: Drop-Dash',
  multiplayer: {
    active: false,
    connected: false,
    roomId: 'OPEN-WORLD-1',
    selfId: null,
    characterId: 'sonic',
    players: [],
    chat: [],
  },
};

const INITIAL_CUTSCENE: CutsceneSnapshot = {
  active: false,
  sceneTitle: 'ПРОЛОГ · ОСТРОВ КРОНОС',
  locationLabel: 'Изумрудные долины',
  speaker: '',
  subtitle: '',
  progress: 0,
};

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

function loadSave(): SavedProgress | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedProgress;
  } catch {
    return null;
  }
}

interface SavedMpProfile {
  characterId: PlayableCharacterId;
  custom: CharacterCustomization;
  roomId: string;
}

interface CloudSaveBundle extends Record<string, unknown> {
  progress?: SavedProgress;
  mpProfile?: SavedMpProfile;
}

const RANK_WEIGHT: Record<'S' | 'A' | 'B' | 'C', number> = { S: 4, A: 3, B: 2, C: 1 };

function mergeCyberRecords(
  a?: Record<string, CyberStageRecord>,
  b?: Record<string, CyberStageRecord>
): Record<string, CyberStageRecord> {
  const out: Record<string, CyberStageRecord> = { ...(a || {}) };
  if (!b) return out;
  for (const [id, rec] of Object.entries(b)) {
    const prev = out[id];
    if (!prev) {
      out[id] = rec;
      continue;
    }
    const betterRank = RANK_WEIGHT[rec.rank] > RANK_WEIGHT[prev.rank] ? rec.rank : prev.rank;
    out[id] = {
      bestTime: Math.min(prev.bestTime, rec.bestTime),
      rank: betterRank,
      redRings: Math.max(prev.redRings, rec.redRings),
    };
  }
  return out;
}

function getProgressRank(save: SavedProgress | null | undefined): number {
  if (!save) return -1;
  const stageBonus = Object.keys(save.cyberRecords || {}).length * 250;
  return (
    (save.emeralds || 0) * 10000 +
    (save.memoryTokens || 0) * 1000 +
    (save.chapterIndex || 0) * 500 +
    stageBonus +
    (save.score || 0) +
    (save.rings || 0)
  );
}

function loadMpProfile(): SavedMpProfile {
  try {
    const raw = localStorage.getItem(CUSTOM_SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedMpProfile>;
      const charId = parsed.characterId || 'sonic';
      return {
        characterId: charId,
        custom: { ...createDefaultCustomization(charId, 'Игрок'), ...(parsed.custom || {}) },
        roomId: parsed.roomId || 'OPEN-WORLD-1',
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    characterId: 'sonic',
    custom: createDefaultCustomization('sonic', 'Игрок'),
    roomId: 'OPEN-WORLD-1',
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StarfallGameEngine | null>(null);

  const initialSave = useRef<SavedProgress | null>(loadSave());
  const latestSaveRef = useRef<SavedProgress | null>(initialSave.current);
  const engineHydratedRef = useRef<boolean>(false);
  const bestScoreRef = useRef<number>(
    Math.max(initialSave.current?.bestScore ?? 0, initialSave.current?.score ?? 0)
  );
  const initialMp = useRef<SavedMpProfile>(loadMpProfile());
  const isTouchInitially = useRef<boolean>(detectTouchDevice());

  const [hasSave, setHasSave] = useState<boolean>(Boolean(initialSave.current));
  const [yandexProfile, setYandexProfile] = useState<YandexProfile>(() => yandexGames.getProfile());
  const [lang, setLang] = useState<'ru' | 'en'>(() => yandexGames.getLang());
  const [deviceType, setDeviceType] = useState<YandexDeviceType>(() => yandexGames.getDeviceType());
  const [canReview, setCanReview] = useState<boolean>(false);
  const [canShortcut, setCanShortcut] = useState<boolean>(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState<boolean>(false);
  const [leaderboardLoading, setLeaderboardLoading] = useState<boolean>(false);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);
  const [ghostBoard, setGhostBoard] = useState<GhostSessionEntry[]>([]);
  const [cyberRecords, setCyberRecords] = useState<Record<string, CyberStageRecord>>(
    () => initialSave.current?.cyberRecords || {}
  );
  const cyberRecordsRef = useRef<Record<string, CyberStageRecord>>(initialSave.current?.cyberRecords || {});
  const [upgrades, setUpgrades] = useState<RingShopUpgrades>(() => ({
    ...DEFAULT_RING_UPGRADES,
    ...(initialSave.current?.upgrades || {}),
    unlockedAuras: initialSave.current?.upgrades?.unlockedAuras || [],
    unlockedHats: initialSave.current?.upgrades?.unlockedHats || [],
    unlockedGear: initialSave.current?.upgrades?.unlockedGear || [],
    completedActivities: initialSave.current?.upgrades?.completedActivities || [],
    badges: initialSave.current?.upgrades?.badges || [],
  }));
  const upgradesRef = useRef<RingShopUpgrades>({
    ...DEFAULT_RING_UPGRADES,
    ...(initialSave.current?.upgrades || {}),
    unlockedAuras: initialSave.current?.upgrades?.unlockedAuras || [],
    unlockedHats: initialSave.current?.upgrades?.unlockedHats || [],
    unlockedGear: initialSave.current?.upgrades?.unlockedGear || [],
    completedActivities: initialSave.current?.upgrades?.completedActivities || [],
    badges: initialSave.current?.upgrades?.badges || [],
  });
  const [shopOpen, setShopOpen] = useState<boolean>(false);
  const [cyberRewardDoubled, setCyberRewardDoubled] = useState<boolean>(false);
  const [screen, setScreen] = useState<GameScreen>('title');
  const [comicMode, setComicMode] = useState<ComicStoryMode>('prologue');
  const [comicReplayReturn, setComicReplayReturn] = useState<'title' | 'paused' | 'victory' | null>(null);
  const [mpCharacterId, setMpCharacterId] = useState<PlayableCharacterId>(initialMp.current.characterId);
  const [mpCustom, setMpCustom] = useState<CharacterCustomization>(initialMp.current.custom);
  const [mpRoomId, setMpRoomId] = useState<string>(initialMp.current.roomId);
  const [mpLobbyInSession, setMpLobbyInSession] = useState<boolean>(false);
  const [touchMode, setTouchMode] = useState<boolean>(isTouchInitially.current);
  const [quality, setQuality] = useState<GraphicsQuality>(() =>
    normalizeGraphicsQuality(initialSave.current?.quality ?? (isTouchInitially.current ? 'medium' : 'high'))
  );
  const [rtxEnabled, setRtxEnabled] = useState<boolean>(
    () => initialSave.current?.rtxEnabled ?? !isTouchInitially.current
  );
  const [aaMode, setAaMode] = useState<AntiAliasingMode>(
    () => initialSave.current?.aaMode ?? 'fxaa'
  );
  const [muted, setMuted] = useState<boolean>(initialSave.current?.muted ?? false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => voiceEngine.isEnabled());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [cutscene, setCutscene] = useState<CutsceneSnapshot>(INITIAL_CUTSCENE);
  const [toast, setToast] = useState<string | null>(null);
  const [dialogue, setDialogue] = useState<DialogueEntry[] | null>(null);
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [cyberClearResult, setCyberClearResult] = useState<CyberClearResult | null>(null);
  const [worldMapOpen, setWorldMapOpen] = useState<boolean>(false);
  const [photoMode, setPhotoMode] = useState<boolean>(false);
  const [photoUiHidden, setPhotoUiHidden] = useState<boolean>(false);
  const [photoFlash, setPhotoFlash] = useState<boolean>(false);
  const [photoValues, setPhotoValues] = useState<PhotoCameraValues>({
    fov: 58,
    roll: 0,
    dist: 8.5,
    panY: 0,
  });
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [contextLost, setContextLost] = useState(false);

  const screenRef = useRef<GameScreen>(screen);
  const dialogueRef = useRef<DialogueEntry[] | null>(dialogue);
  const cyberClearRef = useRef<CyberClearResult | null>(cyberClearResult);
  const worldMapRef = useRef<boolean>(worldMapOpen);
  const photoModeRef = useRef<boolean>(photoMode);
  const isRecordingRef = useRef<boolean>(isRecording);
  const recordingStartRef = useRef<number>(0);

  useEffect(() => {
    photoModeRef.current = photoMode;
  }, [photoMode]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    recordingStartRef.current = performance.now();
    const id = window.setInterval(() => {
      setRecordingSeconds(Math.floor((performance.now() - recordingStartRef.current) / 1000));
    }, 250);
    return () => window.clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);
  useEffect(() => {
    dialogueRef.current = dialogue;
  }, [dialogue]);
  useEffect(() => {
    cyberClearRef.current = cyberClearResult;
  }, [cyberClearResult]);
  useEffect(() => {
    worldMapRef.current = worldMapOpen;
  }, [worldMapOpen]);

  const mutedRef = useRef<boolean>(muted);
  const qualityRef = useRef<GraphicsQuality>(quality);
  const rtxEnabledRef = useRef<boolean>(rtxEnabled);
  const aaModeRef = useRef<AntiAliasingMode>(aaMode);
  const mpProfileRef = useRef<SavedMpProfile>({
    characterId: mpCharacterId,
    custom: mpCustom,
    roomId: mpRoomId,
  });
  const yandexInitializedRef = useRef<boolean>(false);
  const lastCloudSaveAtRef = useRef<number>(0);
  const lastCloudPayloadRef = useRef<string>('');
  const cloudSaveInFlightRef = useRef<boolean>(false);
  const pendingCloudFlushRef = useRef<boolean>(false);
  const lastCloudStatsAtRef = useRef<number>(0);
  const lastCloudStatsPayloadRef = useRef<string>('');
  const statsSaveInFlightRef = useRef<boolean>(false);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);
  useEffect(() => {
    qualityRef.current = quality;
  }, [quality]);
  useEffect(() => {
    rtxEnabledRef.current = rtxEnabled;
  }, [rtxEnabled]);
  useEffect(() => {
    aaModeRef.current = aaMode;
  }, [aaMode]);
  useEffect(() => {
    mpProfileRef.current = { characterId: mpCharacterId, custom: mpCustom, roomId: mpRoomId };
  }, [mpCharacterId, mpCustom, mpRoomId]);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const persistProgress = useCallback((flush = false) => {
    const eng = engineRef.current;
    if (!eng) return;
    const prevSave = latestSaveRef.current ?? loadSave();
    const useLiveEngine = engineHydratedRef.current;
    // Never overwrite saved rings/emeralds/score with unstarted title-screen defaults.
    if (!useLiveEngine && !prevSave) {
      return;
    }
    const rings = useLiveEngine ? Math.max(0, Math.floor(eng.rings)) : Math.max(0, Math.floor(prevSave?.rings ?? 0));
    const emeralds = useLiveEngine ? Math.max(0, Math.floor(eng.emeralds)) : Math.max(0, Math.floor(prevSave?.emeralds ?? 0));
    const memoryTokens = useLiveEngine
      ? Math.max(0, Math.floor(eng.memoryTokens))
      : Math.max(0, Math.floor(prevSave?.memoryTokens ?? 0));
    const chapterIndex = useLiveEngine
      ? Math.max(0, Math.floor(eng.chapterIndex))
      : Math.max(0, Math.floor(prevSave?.chapterIndex ?? 0));
    const score = useLiveEngine ? Math.max(0, Math.floor(eng.score)) : Math.max(0, Math.floor(prevSave?.score ?? 0));
    const nextBestScore = Math.max(bestScoreRef.current, prevSave?.bestScore ?? 0, prevSave?.score ?? 0, score);
    bestScoreRef.current = nextBestScore;

    const data: SavedProgress = {
      rings,
      emeralds,
      memoryTokens,
      chapterIndex,
      score,
      bestScore: nextBestScore,
      quality: qualityRef.current,
      rtxEnabled: rtxEnabledRef.current,
      aaMode: aaModeRef.current,
      muted: mutedRef.current,
      cyberRecords: cyberRecordsRef.current,
      upgrades: upgradesRef.current,
    };
    latestSaveRef.current = data;
    setHasSave(true);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }

    if (yandexInitializedRef.current) {
      const payload = { progress: data, mpProfile: mpProfileRef.current };
      const serialized = JSON.stringify(payload);
      const now = Date.now();
      // Respect Yandex Games SDK rate limits (max 100 req / 5 min) and avoid
      // resending identical payloads. Only commit lastCloudPayloadRef after
      // player.setData resolves true so failed writes retry automatically.
      if (serialized !== lastCloudPayloadRef.current && (flush || now - lastCloudSaveAtRef.current >= 10000)) {
        if (cloudSaveInFlightRef.current) {
          if (flush) pendingCloudFlushRef.current = true;
        } else {
          cloudSaveInFlightRef.current = true;
          lastCloudSaveAtRef.current = now;
          void yandexGames.saveData(payload, flush).then((ok) => {
            cloudSaveInFlightRef.current = false;
            if (ok) {
              lastCloudPayloadRef.current = serialized;
            } else {
              // Allow retry on the next autosave or milestone flush.
              lastCloudSaveAtRef.current = 0;
            }
            if (pendingCloudFlushRef.current) {
              pendingCloudFlushRef.current = false;
              persistProgress(true);
            }
          });
        }
      }

      const statsPayload: Record<string, number> = {
        score: Math.max(0, Math.floor(nextBestScore)),
        rings: Math.max(0, Math.floor(data.rings || 0)),
        emeralds: Math.max(0, Math.floor(data.emeralds || 0)),
        memoryTokens: Math.max(0, Math.floor(data.memoryTokens || 0)),
        chapter: Math.max(0, Math.floor(data.chapterIndex || 0)),
      };
      const statsSerialized = JSON.stringify(statsPayload);
      if (
        !statsSaveInFlightRef.current &&
        statsSerialized !== lastCloudStatsPayloadRef.current &&
        (flush || now - lastCloudStatsAtRef.current >= 10000)
      ) {
        statsSaveInFlightRef.current = true;
        lastCloudStatsAtRef.current = now;
        void yandexGames.saveStats(statsPayload).then((ok) => {
          statsSaveInFlightRef.current = false;
          if (ok) {
            lastCloudStatsPayloadRef.current = statsSerialized;
          } else {
            lastCloudStatsAtRef.current = 0;
          }
        });
      }

      void yandexGames.submitScore(nextBestScore, 'score', flush);
    }
  }, []);

  const applyCloudBundle = useCallback((cloud: Partial<CloudSaveBundle> | null, profile?: YandexProfile) => {
    if (cloud?.progress) {
      const localSave = latestSaveRef.current ?? loadSave();
      const cloudSave = cloud.progress;

      const mergedRecs = mergeCyberRecords(localSave?.cyberRecords, cloudSave.cyberRecords);
      cyberRecordsRef.current = mergedRecs;
      setCyberRecords(mergedRecs);

      const localUp = localSave?.upgrades ?? DEFAULT_RING_UPGRADES;
      const cloudUp = cloudSave.upgrades ?? DEFAULT_RING_UPGRADES;
      const mergedUpgrades: RingShopUpgrades = {
        boostCapLevel: Math.max(localUp.boostCapLevel || 0, cloudUp.boostCapLevel || 0),
        magnetLevel: Math.max(localUp.magnetLevel || 0, cloudUp.magnetLevel || 0),
        speedLevel: Math.max(localUp.speedLevel || 0, cloudUp.speedLevel || 0),
        damageLevel: Math.max(localUp.damageLevel || 0, cloudUp.damageLevel || 0),
        unlockedAuras: Array.from(new Set([...(localUp.unlockedAuras || []), ...(cloudUp.unlockedAuras || [])])),
        activeAura: cloudUp.activeAura ?? localUp.activeAura ?? null,
        unlockedHats: Array.from(new Set([...(localUp.unlockedHats || []), ...(cloudUp.unlockedHats || [])])),
        unlockedGear: Array.from(new Set([...(localUp.unlockedGear || []), ...(cloudUp.unlockedGear || [])])),
        completedActivities: Array.from(
          new Set([...(localUp.completedActivities || []), ...(cloudUp.completedActivities || [])])
        ),
        badges: Array.from(new Set([...(localUp.badges || []), ...(cloudUp.badges || [])])),
      };
      upgradesRef.current = mergedUpgrades;
      setUpgrades(mergedUpgrades);
      engineRef.current?.applyShopUpgrades(mergedUpgrades);

      const mergedBestScore = Math.max(
        bestScoreRef.current,
        localSave?.bestScore ?? 0,
        localSave?.score ?? 0,
        cloudSave.bestScore ?? 0,
        cloudSave.score ?? 0
      );
      bestScoreRef.current = mergedBestScore;

      if (!localSave || getProgressRank(cloudSave) > getProgressRank(localSave)) {
        const mergedSave: SavedProgress = {
          ...cloudSave,
          bestScore: mergedBestScore,
          cyberRecords: mergedRecs,
          upgrades: mergedUpgrades,
        };
        latestSaveRef.current = mergedSave;
        setHasSave(true);
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(mergedSave));
        } catch {
          // ignore storage quota errors
        }
        if (cloudSave.quality || typeof cloudSave.rtxEnabled === 'boolean' || cloudSave.aaMode) {
          const nextQ = cloudSave.quality ? normalizeGraphicsQuality(cloudSave.quality) : qualityRef.current;
          const nextRtx = typeof cloudSave.rtxEnabled === 'boolean' ? cloudSave.rtxEnabled : rtxEnabledRef.current;
          const nextAa: AntiAliasingMode = cloudSave.aaMode ?? aaModeRef.current;
          setQuality(nextQ);
          setRtxEnabled(nextRtx);
          setAaMode(nextAa);
          engineRef.current?.applyGraphicsSettings({ quality: nextQ, rtxEnabled: nextRtx, aaMode: nextAa });
        }
        if (typeof cloudSave.muted === 'boolean') {
          setMuted(cloudSave.muted);
          if (!document.hidden) soundEngine.setMuted(cloudSave.muted);
        }
      } else if (localSave && mergedBestScore > (localSave.bestScore ?? 0)) {
        const updatedLocal: SavedProgress = {
          ...localSave,
          bestScore: mergedBestScore,
          cyberRecords: mergedRecs,
          upgrades: mergedUpgrades,
        };
        latestSaveRef.current = updatedLocal;
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(updatedLocal));
        } catch {
          // ignore storage quota errors
        }
      }
      if (mergedBestScore > 0 && profile?.authorized) {
        void yandexGames.submitScore(mergedBestScore, 'score', true);
      }
    }

    if (cloud?.mpProfile) {
      const charId = cloud.mpProfile.characterId || mpProfileRef.current.characterId;
      const mergedCustom = {
        ...createDefaultCustomization(charId, profile?.name || 'Игрок'),
        ...(cloud.mpProfile.custom || {}),
      };
      const roomId = cloud.mpProfile.roomId || mpProfileRef.current.roomId;
      setMpCharacterId(charId);
      setMpCustom(mergedCustom);
      setMpRoomId(roomId);
      try {
        localStorage.setItem(CUSTOM_SAVE_KEY, JSON.stringify({ characterId: charId, custom: mergedCustom, roomId }));
      } catch {
        // ignore storage quota errors
      }
    } else if (profile?.authorized && profile.name) {
      setMpCustom((prev) => {
        if (prev.playerName && prev.playerName !== 'Игрок') return prev;
        return { ...prev, playerName: profile.name.slice(0, 18) };
      });
    }
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    soundEngine.setMuted(muted);

    let engine: StarfallGameEngine | null = null;
    try {
      engine = new StarfallGameEngine(
        el,
        quality,
        {
        onHudUpdate: (snap) => setHud(snap),
        onDialogueTrigger: (lines) => {
          setDialogue(lines);
          setDialogueIdx(0);
          engine?.setPaused(true, false);
        },
        onToast: (msg) => showToast(msg),
        onVictory: () => {
          persistProgress(true);
          engine?.setPaused(true, false);
          if (engine?.currentWorldZone === 'ares_city') {
            setComicMode('epilogue');
            setComicReplayReturn(null);
            if (voiceEngine.isEnabled()) {
              voiceEngine.prefetchGroup('comic_epilogue');
            }
            engine.startComicStory(0, 'epilogue');
            setScreen('story_comic');
          } else {
            setScreen('victory');
          }
        },
        onCyberStageClear: (result) => {
          setCyberRewardDoubled(false);
          setGhostBoard([]);
          const updatedRecs = mergeCyberRecords(cyberRecordsRef.current, {
            [result.stageId]: {
              bestTime: result.time,
              rank: result.rank,
              redRings: result.redRings,
            },
          });
          cyberRecordsRef.current = updatedRecs;
          setCyberRecords(updatedRecs);
          persistProgress(true);
          setCyberClearResult(result);
          const stageIdx = Math.max(
            0,
            CYBER_STAGES.findIndex((s) => s.id === result.stageId)
          );
          void yandexGames
            .recordGhostFinish(
              stageIdx,
              result.time,
              result.scoreEarned,
              result.redRings,
              mpProfileRef.current.custom.playerName
            )
            .then((entries) => setGhostBoard(entries));
        },
        onCyberRaceLaunch: () => {
          setCyberClearResult(null);
          setDialogue(null);
          setScreen('playing');
        },
        onCutsceneUpdate: (snap) => {
          setCutscene(snap);
          if (snap.active) {
            setScreen((prev) => (prev === 'cutscene' ? prev : 'cutscene'));
          }
        },
        onCutsceneFinish: () => {
          setScreen('playing');
          engine?.setPaused(false, false);
          if (engine?.currentWorldZone === 'ares_city') {
            showToast('Акт II · Город Арес: Собери 7 Эхо-Изумрудов и останови перезапись мира!');
          } else {
            showToast('Прими сигнал SOS от Тейлза [G] или беги к Первому Монолиту [Shift]!');
          }
        },
        onActivityReward: (reward, activityId) => {
          const cur = upgradesRef.current;
          const nextAuras = reward.auraId
            ? Array.from(new Set([...(cur.unlockedAuras || []), reward.auraId]))
            : cur.unlockedAuras || [];
          const nextHats = reward.hat
            ? Array.from(new Set([...(cur.unlockedHats || []), reward.hat]))
            : cur.unlockedHats || [];
          const nextGear = reward.backGear
            ? Array.from(new Set([...(cur.unlockedGear || []), reward.backGear]))
            : cur.unlockedGear || [];
          const nextCompleted = Array.from(new Set([...(cur.completedActivities || []), activityId]));
          const nextBadges = reward.badge
            ? Array.from(new Set([...(cur.badges || []), reward.badge]))
            : cur.badges || [];
          const next: RingShopUpgrades = {
            ...cur,
            unlockedAuras: nextAuras,
            activeAura: reward.auraId ?? cur.activeAura,
            unlockedHats: nextHats,
            unlockedGear: nextGear,
            completedActivities: nextCompleted,
            badges: nextBadges,
          };
          upgradesRef.current = next;
          setUpgrades(next);
          engine?.applyShopUpgrades(next);
          persistProgress(true);
        },
        onProgressMilestone: () => {
          persistProgress(true);
        },
        },
        { quality, rtxEnabled, aaMode }
      );
      engineRef.current = engine;
    } catch (err) {
      console.error('[StarfallGameEngine] init failed:', err);
      setContextLost(true);
      return;
    }

    const canvas = el.querySelector('canvas');
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    canvas?.addEventListener('webglcontextlost', onLost);
    canvas?.addEventListener('webglcontextrestored', onRestored);

    return () => {
      canvas?.removeEventListener('webglcontextlost', onLost);
      canvas?.removeEventListener('webglcontextrestored', onRestored);
      engine?.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    let unsubSdkPause: (() => void) | null = null;
    let pausedByPlatform = false;

    const pauseForPlatform = () => {
      soundEngine.setMuted(true);
      if (screenRef.current === 'playing' || screenRef.current === 'paused') {
        persistProgress(true);
      }
      const isManuallyPaused =
        screenRef.current !== 'playing' ||
        Boolean(dialogueRef.current) ||
        Boolean(cyberClearRef.current) ||
        worldMapRef.current;
      if (!isManuallyPaused) {
        pausedByPlatform = true;
        engineRef.current?.setPaused(true, false);
        yandexGames.stopGameplay();
      }
    };

    const resumeFromPlatform = () => {
      if (!document.hidden && document.hasFocus()) {
        soundEngine.setMuted(mutedRef.current);
      }
      if (pausedByPlatform) {
        pausedByPlatform = false;
        const stillPlaying =
          screenRef.current === 'playing' &&
          !dialogueRef.current &&
          !cyberClearRef.current &&
          !worldMapRef.current;
        if (stillPlaying) {
          engineRef.current?.setPaused(false, false);
          yandexGames.startGameplay();
        }
      }
    };

    void (async () => {
      const profile = await yandexGames.init();
      if (!active) return;
      const detectedLang = yandexGames.getLang();
      const detectedDevice = yandexGames.getDeviceType();
      setLang(detectedLang);
      setDeviceType(detectedDevice);
      document.documentElement.lang = detectedLang;
      if (detectedDevice === 'mobile' || detectedDevice === 'tablet') {
        setTouchMode(true);
      }
      yandexInitializedRef.current = profile.available;
      setYandexProfile(profile);

      if (profile.available) {
        unsubSdkPause = yandexGames.subscribePauseResume(pauseForPlatform, resumeFromPlatform);
        // Signal Game Ready immediately after SDK init so the menu/game never hangs waiting on network saves.
        yandexGames.ready();
        const [cloud, reviewOk, shortcutOk] = await Promise.all([
          yandexGames.loadData<CloudSaveBundle>(['progress', 'mpProfile']),
          yandexGames.checkCanReview(),
          yandexGames.checkCanShortcut(),
        ]);
        if (!active) return;
        applyCloudBundle(cloud, profile);
        setCanReview(reviewOk);
        setCanShortcut(shortcutOk);
      }
    })();

    const onVisibility = () => {
      if (document.hidden) {
        pauseForPlatform();
      } else {
        resumeFromPlatform();
      }
    };
    const onBlur = () => {
      soundEngine.setMuted(true);
      if (screenRef.current === 'playing' || screenRef.current === 'paused') {
        persistProgress(true);
      }
    };
    const onFocus = () => {
      if (!document.hidden) {
        soundEngine.setMuted(mutedRef.current);
      }
    };
    const onPageHide = () => {
      if (screenRef.current === 'playing' || screenRef.current === 'paused') {
        persistProgress(true);
      }
    };
    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      e.preventDefault();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('contextmenu', onContextMenu);
    return () => {
      active = false;
      unsubSdkPause?.();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('contextmenu', onContextMenu);
    };
  }, [applyCloudBundle, persistProgress]);

  useEffect(() => {
    soundEngine.setMusicMode('title', 0.32);
    if (!mutedRef.current) {
      soundEngine.unlock();
    }

    const cleanup = () => {
      window.removeEventListener('pointerdown', tryUnlock);
      window.removeEventListener('touchstart', tryUnlock);
      window.removeEventListener('click', tryUnlock);
      window.removeEventListener('keydown', tryUnlock);
    };

    const tryUnlock = () => {
      if (mutedRef.current) return;
      soundEngine.unlock();
      if (soundEngine.isRunning()) {
        cleanup();
      }
    };

    if (!soundEngine.isRunning()) {
      window.addEventListener('pointerdown', tryUnlock, { passive: true });
      window.addEventListener('touchstart', tryUnlock, { passive: true });
      window.addEventListener('click', tryUnlock, { passive: true });
      window.addEventListener('keydown', tryUnlock, { passive: true });
    }
    return cleanup;
  }, []);

  useEffect(() => {
    const activeGameplay = screen === 'playing' && !dialogue && !cyberClearResult && !worldMapOpen;
    if (activeGameplay) {
      yandexGames.startGameplay();
      void yandexGames.hideBanner();
    } else {
      yandexGames.stopGameplay();
      if (screen === 'title' || screen === 'paused' || screen === 'victory') {
        void yandexGames.showBanner();
      } else {
        void yandexGames.hideBanner();
      }
    }
  }, [screen, dialogue, cyberClearResult, worldMapOpen]);

  useEffect(() => {
    if (screen !== 'playing') return;
    const id = window.setInterval(() => {
      persistProgress(false);
    }, 2500);
    return () => window.clearInterval(id);
  }, [screen, persistProgress]);

  useEffect(() => {
    const profile: SavedMpProfile = { characterId: mpCharacterId, custom: mpCustom, roomId: mpRoomId };
    try {
      localStorage.setItem(CUSTOM_SAVE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage quota errors
    }
    if (!yandexInitializedRef.current) return;
    const timer = window.setTimeout(() => {
      void yandexGames.saveData({ mpProfile: profile }, false);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [mpCharacterId, mpCustom, mpRoomId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyP') {
        if (photoModeRef.current) {
          engineRef.current?.setPhotoMode(false);
          setPhotoMode(false);
          setPhotoUiHidden(false);
          setScreen('playing');
          return;
        }
        if ((screen === 'playing' || screen === 'paused') && !dialogue && !cyberClearResult && !worldMapOpen && !shopOpen) {
          const initial = engineRef.current?.setPhotoMode(true, (d) =>
            setPhotoValues((prev) => ({ ...prev, dist: d }))
          );
          if (initial) setPhotoValues(initial);
          setPhotoUiHidden(false);
          setPhotoMode(true);
          setScreen('playing');
          return;
        }
      }
      if (e.code === 'KeyH' && photoModeRef.current) {
        setPhotoUiHidden((v) => !v);
        return;
      }
      if (e.code === 'F9') {
        if (e.repeat) return;
        e.preventDefault();
        const eng = engineRef.current;
        if (!eng) return;
        if (isRecordingRef.current || eng.isRecordingGameplay()) {
          eng.stopGameplayRecording();
          setIsRecording(false);
        } else if (screen === 'playing' || screen === 'paused') {
          const started = eng.startGameplayRecording(
            (blob, ext) => {
              setIsRecording(false);
              const url = URL.createObjectURL(blob);
              const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
              const a = document.createElement('a');
              a.href = url;
              a.download = `sonic-gameplay-1080p-${stamp}.${ext}`;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              window.setTimeout(() => URL.revokeObjectURL(url), 4000);
              showToast(`Видео 1080p сохранено (.${ext})!`);
            },
            (reason) => {
              setIsRecording(false);
              showToast(reason);
            }
          );
          if (started) {
            setIsRecording(true);
            showToast('Запись Full HD 1920×1080 началась (F9 — стоп)');
          } else {
            showToast('Браузер не поддерживает запись видео');
          }
        }
        return;
      }
      if (e.code === 'KeyM') {
        if (!photoModeRef.current && screen === 'playing' && !dialogue && !cyberClearResult) {
          setWorldMapOpen((v) => !v);
          return;
        }
      }
      if (screen === 'cutscene' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) {
        e.preventDefault();
        engineRef.current?.skipIntroCutscene();
        return;
      }
      if (e.code === 'Escape') {
        if (photoModeRef.current) {
          engineRef.current?.setPhotoMode(false);
          setPhotoMode(false);
          setPhotoUiHidden(false);
          setScreen('playing');
          return;
        }
        if (worldMapOpen) {
          setWorldMapOpen(false);
          return;
        }
        if (cyberClearResult) return;
        if (screen === 'multiplayer_lobby') {
          engineRef.current?.setCharacterPreviewMode(false);
          if (mpLobbyInSession) {
            setScreen('playing');
            engineRef.current?.setPaused(false, false);
          } else {
            setScreen('title');
            engineRef.current?.setPaused(true, true);
          }
          return;
        }
        if (dialogue) {
          voiceEngine.stop();
          setDialogue(null);
          engineRef.current?.setPaused(false, false);
        } else if (screen === 'playing') {
          setScreen('paused');
          engineRef.current?.setPaused(true, false);
        } else if (screen === 'paused') {
          setScreen('playing');
          engineRef.current?.setPaused(false, false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, dialogue, cyberClearResult, mpLobbyInSession, worldMapOpen, shopOpen]);

  const handleChangeQuality = (q: GraphicsQuality) => {
    setQuality(q);
    qualityRef.current = q;
    engineRef.current?.applyGraphicsSettings({ quality: q });
    persistProgress(false);
  };

  const handleToggleRtx = () => {
    const next = !rtxEnabledRef.current;
    setRtxEnabled(next);
    rtxEnabledRef.current = next;
    engineRef.current?.applyGraphicsSettings({ rtxEnabled: next });
    persistProgress(false);
  };

  const handleChangeAaMode = (mode: AntiAliasingMode) => {
    setAaMode(mode);
    aaModeRef.current = mode;
    engineRef.current?.applyGraphicsSettings({ aaMode: mode });
    persistProgress(false);
  };

  const handleToggleMute = () => {
    soundEngine.init();
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    voiceEngine.setMuted(next);
  };

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    voiceEngine.setEnabled(next);
    if (next) {
      if (dialogue && dialogue[dialogueIdx]) {
        voiceEngine.prefetchGroup('npc_dialogues');
        voiceEngine.playLine(dialogue[dialogueIdx].speaker, dialogue[dialogueIdx].text);
      } else if (screen === 'cutscene' && cutscene.active && cutscene.subtitle) {
        voiceEngine.playLine(cutscene.speaker, cutscene.subtitle);
      }
    }
  };

  useEffect(() => {
    voiceEngine.setSpeakingListener((speaking) => {
      soundEngine.setVoiceDuck(speaking);
    });
    return () => {
      voiceEngine.stop();
      voiceEngine.setSpeakingListener(null);
      soundEngine.setVoiceDuck(false);
    };
  }, []);

  useEffect(() => {
    voiceEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    if (screen === 'cutscene' && cutscene.active && cutscene.subtitle) {
      const group = detectCutsceneVoiceGroup(cutscene.sceneTitle, cutscene.subtitle);
      if (voiceEnabled) {
        voiceEngine.prefetchGroup(group);
        voiceEngine.playLine(cutscene.speaker, cutscene.subtitle);
      }
    } else if (screen === 'playing') {
      if (voiceEnabled) {
        voiceEngine.prefetchGroup('npc_dialogues');
      }
    } else if (screen !== 'story_comic') {
      voiceEngine.stop();
    }
  }, [screen, cutscene.active, cutscene.sceneTitle, cutscene.speaker, cutscene.subtitle, voiceEnabled]);

  useEffect(() => {
    if (!dialogue || !dialogue[dialogueIdx] || !voiceEnabled) return;
    if (screen !== 'playing') return;
    const entry = dialogue[dialogueIdx];
    voiceEngine.prefetchGroup('npc_dialogues');
    voiceEngine.playLine(entry.speaker, entry.text);
  }, [screen, dialogue, dialogueIdx, voiceEnabled]);

  const handleStartNew = () => {
    soundEngine.init();
    if (deviceType === 'mobile' || deviceType === 'tablet') {
      void yandexGames.requestFullscreen();
    }
    setCyberClearResult(null);
    setDialogue(null);
    setComicMode('prologue');
    setComicReplayReturn(null);
    soundEngine.setMusicMode('title', 0.55);
    if (voiceEnabled) {
      voiceEngine.prefetchGroup('intro');
    }
    engineRef.current?.startComicStory(0, 'prologue');
    setScreen('story_comic');
  };

  const handleComicFinish = () => {
    voiceEngine.stop();
    if (comicMode === 'epilogue') {
      engineRef.current?.stopComicStory();
      engineRef.current?.setPaused(true, false);
      setComicReplayReturn(null);
      setScreen('victory');
      return;
    }
    soundEngine.init();
    soundEngine.playBoost(false);
    setCyberClearResult(null);
    setDialogue(null);
    setComicReplayReturn(null);
    engineRef.current?.stopComicStory();
    if (engineRef.current?.isMultiplayerActive()) {
      persistProgress(true);
    }
    engineRef.current?.exitMultiplayerMode();
    engineRef.current?.resetWorldRun(true);
    engineHydratedRef.current = true;
    setScreen('cutscene');
    engineRef.current?.startIntroCutscene();
  };

  const handleOpenStoryReplay = (from: 'title' | 'paused' | 'victory', mode: ComicStoryMode = 'prologue') => {
    soundEngine.init();
    setComicMode(mode);
    setComicReplayReturn(from);
    engineRef.current?.startComicStory(0, mode);
    setScreen('story_comic');
  };

  const handleOpenLeaderboard = useCallback(async () => {
    setLeaderboardOpen(true);
    setLeaderboardLoading(true);
    const localBest = Math.max(
      bestScoreRef.current,
      engineRef.current?.score ?? 0,
      latestSaveRef.current?.bestScore ?? 0,
      latestSaveRef.current?.score ?? 0
    );
    const entries = await yandexGames.getLeaderboardEntries(
      'score',
      localBest,
      mpProfileRef.current.custom.playerName
    );
    setLeaderboardEntries(entries);
    setLeaderboardLoading(false);
  }, []);

  const handleRequestReview = useCallback(async () => {
    const sent = await yandexGames.requestReview();
    if (sent) {
      setCanReview(false);
      showToast(lang === 'en' ? 'Thank you for rating the game!' : 'Спасибо за оценку игры!');
    } else {
      const stillCan = await yandexGames.checkCanReview();
      setCanReview(stillCan);
    }
  }, [lang, showToast]);

  const handleAddShortcut = useCallback(async () => {
    const accepted = await yandexGames.promptShortcut();
    setCanShortcut(false);
    if (accepted) {
      engineRef.current?.grantBonusRings(25);
      persistProgress(true);
      showToast(
        lang === 'en' ? 'Shortcut added! +25 rings bonus!' : 'Ярлык добавлен! Бонус: +25 колец!'
      );
    }
  }, [lang, persistProgress, showToast]);

  const handleYandexLogin = useCallback(async () => {
    const profile = await yandexGames.requestAuth();
    setYandexProfile(profile);
    if (profile.authorized) {
      const cloud = await yandexGames.loadData<CloudSaveBundle>(['progress', 'mpProfile']);
      applyCloudBundle(cloud, profile);
      // Push merged local/guest progress immediately into the authorized cloud account.
      lastCloudPayloadRef.current = '';
      lastCloudStatsPayloadRef.current = '';
      persistProgress(true);
      const reviewOk = await yandexGames.checkCanReview();
      setCanReview(reviewOk);
      showToast(
        lang === 'en'
          ? `Yandex profile connected: ${profile.name || 'Player'}`
          : `Профиль Яндекс подключён: ${profile.name || 'Игрок'}`
      );
    }
  }, [applyCloudBundle, lang, persistProgress, showToast]);

  const handleContinue = () => {
    soundEngine.init();
    if (deviceType === 'mobile' || deviceType === 'tablet') {
      void yandexGames.requestFullscreen();
    }
    setCyberClearResult(null);
    if (engineRef.current?.isMultiplayerActive()) {
      persistProgress(true);
    }
    engineRef.current?.exitMultiplayerMode();
    const saved = latestSaveRef.current ?? loadSave();
    if (saved && engineRef.current) {
      engineRef.current.restoreState(
        saved.rings,
        saved.emeralds,
        saved.memoryTokens,
        saved.chapterIndex,
        saved.score,
        upgradesRef.current
      );
    }
    engineHydratedRef.current = true;
    setScreen('playing');
    engineRef.current?.setPaused(false, false);
  };

  const handleOpenMultiplayerLobby = (inSession = false) => {
    soundEngine.init();
    setCyberClearResult(null);
    setDialogue(null);
    setMpLobbyInSession(inSession);
    engineRef.current?.setCharacterPreviewMode(true, mpCharacterId, mpCustom);
    setScreen('multiplayer_lobby');
  };

  const handleChangeMpCharacter = (id: PlayableCharacterId, nextCustom: CharacterCustomization) => {
    setMpCharacterId(id);
    setMpCustom(nextCustom);
    engineRef.current?.applyPlayableCharacter(id, nextCustom);
  };

  const handleLaunchMultiplayer = () => {
    soundEngine.init();
    engineRef.current?.setCharacterPreviewMode(false);
    if (mpLobbyInSession) {
      engineRef.current?.applyPlayableCharacter(mpCharacterId, mpCustom);
      engineRef.current?.applyShopUpgrades(upgradesRef.current);
      setScreen('playing');
      engineRef.current?.setPaused(false, false);
    } else {
      const saved = latestSaveRef.current ?? loadSave();
      engineRef.current?.enterMultiplayerMode(mpRoomId, mpCharacterId, mpCustom);
      if (saved && engineRef.current) {
        engineRef.current.restoreState(
          saved.rings,
          saved.emeralds,
          saved.memoryTokens,
          saved.chapterIndex,
          saved.score,
          upgradesRef.current
        );
      } else {
        engineRef.current?.applyShopUpgrades(upgradesRef.current);
      }
      engineRef.current?.refillBoostAndHp();
      engineHydratedRef.current = true;
      setScreen('playing');
    }
  };

  const handleBuyUpgrade = (key: UpgradeDef['key']) => {
    const eng = engineRef.current;
    const def = RING_UPGRADE_DEFS.find((d) => d.key === key);
    if (!eng || !def) return;
    const curLevel = upgradesRef.current[key] || 0;
    if (curLevel >= 3) return;
    const cost = def.costs[curLevel];
    if (!eng.spendRings(cost)) {
      showToast('Недостаточно колец!');
      return;
    }
    const next: RingShopUpgrades = {
      ...upgradesRef.current,
      [key]: curLevel + 1,
    };
    upgradesRef.current = next;
    setUpgrades(next);
    eng.applyShopUpgrades(next);
    persistProgress(true);
    showToast(`${def.title}: уровень ${curLevel + 1}/3!`);
  };

  const handleRefillShop = () => {
    const eng = engineRef.current;
    if (!eng) return;
    if (!eng.spendRings(REFILL_RING_COST)) {
      showToast(`Недостаточно колец (нужно ${REFILL_RING_COST})!`);
      return;
    }
    eng.refillBoostAndHp();
    persistProgress(true);
    showToast('Буст и HP полностью восстановлены!');
  };

  const handleEnterPhotoMode = () => {
    const eng = engineRef.current;
    if (!eng) return;
    setWorldMapOpen(false);
    setShopOpen(false);
    const initial = eng.setPhotoMode(true, (d) =>
      setPhotoValues((prev) => ({ ...prev, dist: d }))
    );
    setPhotoValues(initial);
    setPhotoUiHidden(false);
    setPhotoMode(true);
    setScreen('playing');
  };

  const handleExitPhotoMode = () => {
    engineRef.current?.setPhotoMode(false);
    setPhotoMode(false);
    setPhotoUiHidden(false);
    setScreen('playing');
  };

  const handleUpdatePhotoCamera = (patch: Partial<PhotoCameraValues>) => {
    setPhotoValues((prev) => ({ ...prev, ...patch }));
    engineRef.current?.updatePhotoCamera(patch);
  };

  const handleResetPhotoCamera = () => {
    const reset = engineRef.current?.resetPhotoCamera();
    if (reset) setPhotoValues(reset);
  };

  const handleTogglePhotoUi = () => {
    setPhotoUiHidden((prev) => {
      const next = !prev;
      if (next) {
        showToast('Панель скрыта. Нажмите H или коснитесь 2 раза, чтобы вернуть.');
      }
      return next;
    });
  };

  const handleToggleRecording = () => {
    const eng = engineRef.current;
    if (!eng) return;
    if (isRecordingRef.current || eng.isRecordingGameplay()) {
      eng.stopGameplayRecording();
      setIsRecording(false);
      return;
    }
    const started = eng.startGameplayRecording(
      (blob, ext) => {
        setIsRecording(false);
        const url = URL.createObjectURL(blob);
        const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        const a = document.createElement('a');
        a.href = url;
        a.download = `sonic-gameplay-1080p-${stamp}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast(`Видео 1080p сохранено (.${ext})!`);
      },
      (reason) => {
        setIsRecording(false);
        showToast(reason);
      }
    );
    if (started) {
      setIsRecording(true);
      showToast('Запись Full HD 1920×1080 началась (F9 — стоп)');
    } else {
      showToast('Браузер не поддерживает запись видео');
    }
  };

  const handleCaptureScreenshot = () => {
    const eng = engineRef.current;
    if (!eng) return;
    setPhotoFlash(true);
    window.setTimeout(() => setPhotoFlash(false), 180);
    const dataUrl = eng.captureScreenshot(1920, 1080);
    if (!dataUrl) {
      showToast('Не удалось сохранить снимок');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `sonic-photo-1920x1080-${stamp}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('Снимок 1920×1080 сохранён!');
  };

  const handleBuyOrToggleAura = (aura: AuraDef) => {
    const eng = engineRef.current;
    if (!eng) return;
    const cur = upgradesRef.current;
    const unlocked = cur.unlockedAuras.includes(aura.id);
    if (!unlocked) {
      if (!eng.spendRings(aura.cost)) {
        showToast('Недостаточно колец!');
        return;
      }
      const next: RingShopUpgrades = {
        ...cur,
        unlockedAuras: [...cur.unlockedAuras, aura.id],
        activeAura: aura.id,
      };
      upgradesRef.current = next;
      setUpgrades(next);
      eng.applyShopUpgrades(next);
      persistProgress(true);
      showToast(`Аура «${aura.name}» открыта и надета!`);
      return;
    }
    const nextActive = cur.activeAura === aura.id ? null : aura.id;
    const next: RingShopUpgrades = { ...cur, activeAura: nextActive };
    upgradesRef.current = next;
    setUpgrades(next);
    eng.applyShopUpgrades(next);
    persistProgress(true);
    showToast(nextActive ? `Аура «${aura.name}» включена` : 'Аура снята');
  };

  const handleAdvanceDialogue = () => {
    if (!dialogue) return;
    if (dialogueIdx + 1 < dialogue.length) {
      setDialogueIdx((i) => i + 1);
    } else {
      voiceEngine.stop();
      setDialogue(null);
      engineRef.current?.setPaused(false, false);
    }
  };

  return (
    <div className="relative w-full h-[100dvh] bg-slate-950 overflow-hidden touch-none-canvas">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/42 backdrop-blur-md p-6 text-center">
          <div className="max-w-md rounded-3xl bg-slate-900/38 backdrop-blur-2xl border border-white/22 p-6 space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_72px_rgba(8,22,44,0.45)]">
            <h2 className="font-display text-xl font-bold text-white">
              {lang === 'en' ? 'Restoring WebGL' : 'Восстановление WebGL'}
            </h2>
            <p className="text-sm text-sky-100/85">
              {lang === 'en'
                ? 'The graphics context was paused by the browser. Please reload the page.'
                : 'Графический контекст был приостановлен браузером. Пожалуйста, обновите страницу.'}
            </p>
          </div>
        </div>
      )}

      {screen === 'title' && (
        <TitleOverlay
          hasSave={hasSave}
          quality={quality}
          rtxEnabled={rtxEnabled}
          aaMode={aaMode}
          muted={muted}
          touchMode={touchMode}
          lang={lang}
          yandexProfile={yandexProfile}
          canShortcut={canShortcut}
          onAddShortcut={handleAddShortcut}
          onOpenLeaderboard={handleOpenLeaderboard}
          onYandexLogin={handleYandexLogin}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          onOpenStory={() => handleOpenStoryReplay('title')}
          onOpenMultiplayer={() => handleOpenMultiplayerLobby(false)}
          onChangeQuality={handleChangeQuality}
          onToggleRtx={handleToggleRtx}
          onChangeAaMode={handleChangeAaMode}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'story_comic' && (
        <StoryComicOverlay
          mode={comicMode}
          lang={lang}
          isReplay={comicReplayReturn !== null}
          voiceEnabled={voiceEnabled}
          onToggleVoice={handleToggleVoice}
          onSelectPanel={(idx) => engineRef.current?.setComicPanel(idx)}
          onFinish={handleComicFinish}
          onClose={() => {
            voiceEngine.stop();
            engineRef.current?.stopComicStory();
            const ret = comicReplayReturn || 'title';
            setComicReplayReturn(null);
            setScreen(ret);
          }}
        />
      )}

      <LeaderboardModal
        isOpen={leaderboardOpen}
        loading={leaderboardLoading}
        entries={leaderboardEntries}
        lang={lang}
        showAuthHint={yandexProfile.available && !yandexProfile.authorized}
        onRequestAuth={() => {
          setLeaderboardOpen(false);
          void handleYandexLogin();
        }}
        onClose={() => setLeaderboardOpen(false)}
      />

      {screen === 'multiplayer_lobby' && (
        <MultiplayerLobbyOverlay
          characterId={mpCharacterId}
          custom={mpCustom}
          roomId={mpRoomId}
          inSession={mpLobbyInSession}
          isYandexGames={yandexProfile.available}
          unlockedHats={upgrades.unlockedHats}
          unlockedGear={upgrades.unlockedGear}
          onChangeCharacter={handleChangeMpCharacter}
          onChangeRoomId={setMpRoomId}
          onRotatePreview={(dx) => engineRef.current?.rotatePreviewCamera(dx)}
          onLaunchMultiplayer={handleLaunchMultiplayer}
          onBack={() => {
            engineRef.current?.setCharacterPreviewMode(false);
            if (mpLobbyInSession) {
              setScreen('playing');
              engineRef.current?.setPaused(false, false);
            } else {
              setScreen('title');
              engineRef.current?.setPaused(true, true);
            }
          }}
        />
      )}

      {screen === 'cutscene' && (
        <CutsceneOverlay
          cutscene={cutscene}
          onSkip={() => {
            voiceEngine.stop();
            engineRef.current?.skipIntroCutscene();
          }}
          voiceEnabled={voiceEnabled}
          onToggleVoice={handleToggleVoice}
        />
      )}

      {screen === 'playing' && !photoMode && hud.cyberStage?.id === 'portal_rescue_tails' && (() => {
        const rubyIntensity = Math.min(1, 0.38 + hud.cyberStage.progressPct / 160);
        return (
          <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden select-none" aria-hidden="true">
            {/* Sonic Forces Phantom Ruby prismatic outer edge vignette (center stays 100% clear) */}
            <div
              className="absolute inset-0 transition-opacity duration-500"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 48%, transparent 52%, rgba(190,18,60,0.22) 78%, rgba(88,28,135,0.48) 100%)',
                opacity: 0.72 + rubyIntensity * 0.28,
              }}
            />
            <div
              className="absolute inset-0 transition-shadow duration-500"
              style={{
                boxShadow: `inset 0 0 ${72 + Math.round(rubyIntensity * 58)}px rgba(225,29,72,0.52), inset 0 0 ${34 + Math.round(rubyIntensity * 28)}px rgba(192,38,211,0.36)`,
              }}
            />
            {/* Soft magenta-crimson chromatic corner glows */}
            <div
              className="absolute -top-16 -left-16 w-64 h-64 rounded-full blur-3xl animate-pulse"
              style={{ background: 'rgba(244,63,94,0.28)', animationDuration: '2.8s' }}
            />
            <div
              className="absolute -top-16 -right-16 w-64 h-64 rounded-full blur-3xl animate-pulse"
              style={{ background: 'rgba(168,85,247,0.26)', animationDuration: '3.2s' }}
            />
            <div
              className="absolute -bottom-20 -left-16 w-72 h-72 rounded-full blur-3xl animate-pulse"
              style={{ background: 'rgba(192,38,211,0.24)', animationDuration: '3.5s' }}
            />
            <div
              className="absolute -bottom-20 -right-16 w-72 h-72 rounded-full blur-3xl animate-pulse"
              style={{ background: 'rgba(225,29,72,0.28)', animationDuration: '2.6s' }}
            />
            {/* Phantom Ruby faceted prism shards strictly along the outer corners */}
            <div
              className="absolute top-[16%] left-[1.8%] w-3.5 h-3.5 rotate-45 bg-rose-500/70 border border-pink-200/80 shadow-[0_0_14px_rgba(244,63,94,0.9)] animate-pulse"
              style={{ animationDuration: '1.9s' }}
            />
            <div
              className="absolute top-[24%] left-[3.6%] w-2 h-2 rotate-45 bg-fuchsia-400/75 border border-white/70 shadow-[0_0_10px_rgba(217,70,239,0.85)] animate-pulse"
              style={{ animationDuration: '2.5s' }}
            />
            <div
              className="absolute top-[18%] right-[2.2%] w-3.5 h-3.5 rotate-45 bg-fuchsia-500/70 border border-pink-200/80 shadow-[0_0_14px_rgba(192,38,211,0.9)] animate-pulse"
              style={{ animationDuration: '2.2s' }}
            />
            <div
              className="absolute top-[29%] right-[3.8%] w-2.5 h-2.5 rotate-45 bg-rose-400/75 border border-white/70 shadow-[0_0_10px_rgba(244,63,94,0.85)] animate-pulse"
              style={{ animationDuration: '1.7s' }}
            />
            <div
              className="absolute bottom-[20%] left-[2.4%] w-3 h-3 rotate-45 bg-rose-500/65 border border-pink-200/70 shadow-[0_0_12px_rgba(244,63,94,0.8)] animate-pulse"
              style={{ animationDuration: '2.4s' }}
            />
            <div
              className="absolute bottom-[24%] right-[2.5%] w-3 h-3 rotate-45 bg-purple-500/65 border border-fuchsia-200/75 shadow-[0_0_12px_rgba(168,85,247,0.85)] animate-pulse"
              style={{ animationDuration: '2.1s' }}
            />
            {/* Tiny outer-edge reality glitch blocks (never crossing the viewport center) */}
            <div
              className="absolute top-[42%] left-0 w-3 h-5 bg-rose-500/45 border-r border-white/50 animate-pulse"
              style={{ animationDuration: '1.3s' }}
            />
            <div
              className="absolute top-[56%] left-0 w-2 h-8 bg-fuchsia-500/40 animate-pulse"
              style={{ animationDuration: '1.7s' }}
            />
            <div
              className="absolute top-[38%] right-0 w-2.5 h-7 bg-fuchsia-500/45 border-l border-white/50 animate-pulse"
              style={{ animationDuration: '1.5s' }}
            />
            <div
              className="absolute top-[60%] right-0 w-3 h-4 bg-rose-500/45 animate-pulse"
              style={{ animationDuration: '1.2s' }}
            />
            {/* Subtle faceted corner frame brackets in Phantom Ruby crimson/violet */}
            <div className="absolute top-2.5 left-2.5 w-7 h-7 border-t-2 border-l-2 border-rose-400/80 shadow-[-2px_-2px_10px_rgba(244,63,94,0.45)]" />
            <div className="absolute top-2.5 right-2.5 w-7 h-7 border-t-2 border-r-2 border-fuchsia-400/80 shadow-[2px_-2px_10px_rgba(192,38,211,0.45)]" />
            <div className="absolute bottom-2.5 left-2.5 w-7 h-7 border-b-2 border-l-2 border-fuchsia-400/80 shadow-[-2px_2px_10px_rgba(192,38,211,0.45)]" />
            <div className="absolute bottom-2.5 right-2.5 w-7 h-7 border-b-2 border-r-2 border-rose-400/80 shadow-[2px_2px_10px_rgba(244,63,94,0.45)]" />
            {/* Compact Phantom Ruby SOS pill neatly below the top-center stage timer (zero overlap) */}
            <div className="absolute top-[106px] left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1 bg-slate-950/70 border border-rose-400/65 rounded-sm backdrop-blur-sm shadow-[0_0_16px_rgba(225,29,72,0.4)] text-[10px] sm:text-[11px] font-display font-bold tracking-widest text-rose-200 uppercase whitespace-nowrap">
              <span className="w-2 h-2 rotate-45 bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.95)] animate-ping" />
              <span>{lang === 'en' ? 'PHANTOM RUBY · SOS SIGNAL' : 'ФАНТОМНЫЙ РУБИН · СИГНАЛ SOS'}</span>
            </div>
          </div>
        );
      })()}

      {screen === 'playing' && !photoMode && (
        <GameHud
          hud={hud}
          quality={quality}
          rtxEnabled={rtxEnabled}
          aaMode={aaMode}
          muted={muted}
          touchMode={touchMode}
          toast={toast}
          dialogue={dialogue}
          dialogueIdx={dialogueIdx}
          onAdvanceDialogue={handleAdvanceDialogue}
          onPause={() => {
            setScreen('paused');
            engineRef.current?.setPaused(true, false);
          }}
          onEnterPhotoMode={handleEnterPhotoMode}
          isRecording={isRecording}
          recordingSeconds={recordingSeconds}
          onToggleRecording={handleToggleRecording}
          onChangeQuality={handleChangeQuality}
          onToggleRtx={handleToggleRtx}
          onChangeAaMode={handleChangeAaMode}
          onToggleMute={handleToggleMute}
          onToggleTouchMode={() => setTouchMode((v) => !v)}
          onCycleWeather={() => engineRef.current?.cycleWeather()}
          onTriggerSuper={() => engineRef.current?.triggerSuperTransformation()}
          onResetPosition={() => engineRef.current?.resetWorldRun()}
          onRestartCyberStage={() => {
            setCyberClearResult(null);
            engineRef.current?.restartCyberStage();
            engineRef.current?.setPaused(false, false);
          }}
          onExitCyberStage={() => {
            setCyberClearResult(null);
            engineRef.current?.exitCyberStage(true);
            engineRef.current?.setPaused(false, false);
          }}
          onTouchAnalog={(x, y) => engineRef.current?.setTouchAnalog(x, y)}
          onTouchButton={(a, p) => engineRef.current?.setTouchButton(a, p)}
          onTouchCameraSwipe={(dx, dy) => engineRef.current?.rotateCameraByDelta(dx, dy)}
          onTeleportZone={(zone) => engineRef.current?.teleportToCombinedZone(zone)}
          onTeleportPlayer={(pid) => engineRef.current?.teleportToRemotePlayer(pid)}
          onSendChat={(text) => engineRef.current?.sendMultiplayerChat(text)}
          onOpenCustomize={() => handleOpenMultiplayerLobby(true)}
          onTeleportArena={(withBots) => engineRef.current?.teleportToSkyArena(Boolean(withBots))}
          onExitArena={() => engineRef.current?.exitSkyArenaBrawl()}
          onProposeRace={(stageId) => engineRef.current?.proposeCyberRace(stageId)}
          onToggleRaceReady={() => engineRef.current?.toggleCyberRaceReady()}
          onStartRace={() => engineRef.current?.startCyberRace()}
          onCancelRace={() => engineRef.current?.cancelCyberRace()}
          onTeleportWorldEvent={(eventId) => engineRef.current?.teleportToWorldEvent(eventId)}
          onOpenShop={() => setShopOpen(true)}
          onLaunchAresEvent={(kind) => engineRef.current?.launchAresEvent(kind)}
          onLaunchActivity={(kind) => engineRef.current?.launchWorldActivity(kind)}
          completedActivities={upgrades.completedActivities || []}
        />
      )}

      {photoMode && (
        <PhotoModeOverlay
          values={photoValues}
          uiHidden={photoUiHidden}
          weather={hud.weather}
          showWeatherButton={!hud.cyberStage}
          flashActive={photoFlash}
          onToggleUi={handleTogglePhotoUi}
          onChange={handleUpdatePhotoCamera}
          onReset={handleResetPhotoCamera}
          onCapture={handleCaptureScreenshot}
          onCycleWeather={() => engineRef.current?.cycleWeather()}
          onExit={handleExitPhotoMode}
        />
      )}

      <RingShopModal
        open={shopOpen}
        rings={hud.rings}
        upgrades={upgrades}
        onClose={() => setShopOpen(false)}
        onBuyUpgrade={handleBuyUpgrade}
        onRefill={handleRefillShop}
        onBuyOrToggleAura={handleBuyOrToggleAura}
      />

      <WorldMapModal
        isOpen={worldMapOpen}
        onClose={() => setWorldMapOpen(false)}
        playerPos={hud.playerPos}
        playerYaw={hud.playerYaw}
        biomeName={hud.biomeName}
        markers={hud.minimapMarkers}
        isCombinedWorld={hud.multiplayer.active}
        worldBoss={hud.worldBoss}
        onTeleportZone={(zone) => {
          engineRef.current?.teleportToCombinedZone(zone);
          setWorldMapOpen(false);
        }}
        onTeleportArena={(withBots) => {
          engineRef.current?.teleportToSkyArena(Boolean(withBots));
          setWorldMapOpen(false);
        }}
        onTeleportCoords={(x, z) => {
          engineRef.current?.teleportToCoords(x, z);
          setWorldMapOpen(false);
        }}
      />

      {screen === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/38 backdrop-blur-md p-4 sm:p-6">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-slate-900/38 backdrop-blur-2xl border border-white/22 rounded-3xl p-5 sm:p-6 space-y-4 sm:space-y-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_72px_rgba(8,22,44,0.45)]">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Пауза</h2>
              <p className="text-xs text-sky-100/75 mt-1">
                {hud.chapterTitle} · {hud.biomeName}
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-sky-100/80">
                  <span>Качество графики</span>
                  <span className="text-[11px] text-sky-200/75 tabular-nums">{hud.fps} FPS</span>
                </div>
                <div className="grid grid-cols-4 gap-1 p-1 bg-white/8 border border-white/15 rounded-2xl">
                  {(
                    [
                      { id: 'extreme', label: 'Экстрим' },
                      { id: 'high', label: 'Высокие' },
                      { id: 'medium', label: 'Средние' },
                      { id: 'low', label: 'Низкие' },
                    ] as const
                  ).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => handleChangeQuality(q.id)}
                      className={`min-h-[38px] py-1.5 px-1 text-[11px] font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                        quality === q.id
                          ? 'bg-sky-100/92 text-slate-900 shadow-[0_4px_12px_rgba(186,230,253,0.28)]'
                          : 'text-white/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-[auto_1fr] gap-2 items-end">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-sky-100/75">Лучи RTX</div>
                  <button
                    type="button"
                    onClick={handleToggleRtx}
                    className={`min-h-[40px] min-w-[108px] flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                      rtxEnabled
                        ? 'bg-sky-100/92 text-slate-900 border-white shadow-[0_4px_14px_rgba(186,230,253,0.35)]'
                        : 'bg-white/10 text-white/80 border-white/15 hover:bg-white/16 hover:text-white'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{rtxEnabled ? 'RTX: Вкл' : 'RTX: Выкл'}</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-sky-100/75">Сглаживание</div>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-white/8 border border-white/15 rounded-xl">
                    {(
                      [
                        { id: 'off', label: 'Выкл' },
                        { id: 'fxaa', label: 'FXAA' },
                        { id: 'smaa', label: 'SMAA' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleChangeAaMode(m.id)}
                        className={`min-h-[32px] py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                          aaMode === m.id
                            ? 'bg-sky-100/92 text-slate-900 shadow-[0_3px_10px_rgba(186,230,253,0.25)]'
                            : 'text-white/75 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Touch & Sound Quick Toggles */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTouchMode((v) => !v)}
                className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  touchMode
                    ? 'bg-sky-200/24 text-sky-50 border-sky-100/45'
                    : 'bg-white/10 text-white/85 border-white/15 hover:bg-white/16 hover:text-white'
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
                <span>{touchMode ? 'Сенсор: Вкл' : 'Сенсор: Выкл'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border bg-white/10 hover:bg-white/16 text-white/90 border-white/15 transition-all cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{muted ? 'Звук: Выкл' : 'Звук: Вкл'}</span>
              </button>
            </div>

            {/* Weather Selector on Current Island / City */}
            {!hud.cyberStage && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-sky-100/75">
                  {engineRef.current?.currentWorldZone === 'ares_city'
                    ? 'Погода в Городе Арес'
                    : 'Погода на острове Кронос'}
                </div>
                <div className="grid grid-cols-4 gap-1.5 p-1 bg-white/8 border border-white/15 rounded-2xl">
                  {(
                    [
                      { id: 'clear', label: 'Закат' },
                      { id: 'cloudy', label: 'Облака' },
                      { id: 'rain', label: 'Гроза' },
                      { id: 'starfall', label: 'Звезды' },
                    ] as const
                  ).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => engineRef.current?.setWeather(w.id as WeatherType, true)}
                      className={`min-h-[38px] py-1.5 text-[11px] font-semibold rounded-xl transition-all cursor-pointer ${
                        hud.weather === w.id
                          ? 'bg-sky-100/92 text-slate-900 shadow-[0_4px_12px_rgba(186,230,253,0.28)]'
                          : 'text-white/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Classic Cyber Space Levels Quick Launcher (Single-player) */}
            {!hud.multiplayer.active && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-cyan-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Классические уровни (3D и 2D проекции)</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {CYBER_STAGES.map((st) => {
                    const rec = cyberRecords[st.id];
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          soundEngine.init();
                          setCyberClearResult(null);
                          engineRef.current?.enterCyberStage(st.id);
                          setScreen('playing');
                          engineRef.current?.setPaused(false, false);
                        }}
                        className="min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/8 hover:bg-white/16 border border-white/14 hover:border-sky-100/40 text-left transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-bold text-cyan-200 shrink-0">
                            {st.projection === '2d' ? '2D' : st.projection === 'hybrid' ? '3D+2D' : '3D'}
                          </span>
                          <span className="text-xs font-bold text-cyan-300 shrink-0">{st.code}</span>
                          <span className="text-xs font-semibold text-white truncate">{st.title}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {rec && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                                rec.rank === 'S'
                                  ? 'bg-amber-300/25 text-amber-200 border border-amber-300/50'
                                  : rec.rank === 'A'
                                  ? 'bg-sky-300/20 text-sky-200 border border-sky-300/40'
                                  : 'bg-emerald-300/20 text-emerald-200 border border-emerald-300/35'
                              }`}
                            >
                              {rec.rank} · {rec.bestTime.toFixed(1)}с
                            </span>
                          )}
                          <span className="text-[10px] text-amber-300/85 font-semibold whitespace-nowrap">
                            S&lt;{st.sRankTime}с
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setScreen('playing');
                  engineRef.current?.setPaused(false, false);
                }}
                className="min-h-[48px] flex items-center justify-center gap-2 w-full py-3 bg-white/92 hover:bg-white text-slate-900 font-bold text-sm rounded-2xl border border-white shadow-[0_10px_24px_rgba(186,230,253,0.3)] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{lang === 'en' ? 'Resume Game' : 'Продолжить игру'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleEnterPhotoMode}
                  className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 bg-sky-200/18 hover:bg-sky-200/28 text-sky-50 font-semibold text-xs sm:text-sm rounded-xl border border-sky-100/35 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-sky-100 shrink-0" />
                  <span className="truncate">{lang === 'en' ? 'Photo [P]' : 'Фоторежим [P]'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleRecording}
                  className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 font-semibold text-xs sm:text-sm rounded-xl border active:scale-[0.98] transition-all cursor-pointer ${
                    isRecording
                      ? 'bg-rose-500/30 hover:bg-rose-500/42 text-rose-50 border-rose-300/55'
                      : 'bg-white/10 hover:bg-white/18 text-white/90 border-white/18'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current text-rose-200 shrink-0" />
                      <span className="truncate">
                        {lang === 'en' ? 'Stop' : 'Стоп'} ({Math.floor(recordingSeconds / 60)}:
                        {String(recordingSeconds % 60).padStart(2, '0')})
                      </span>
                    </>
                  ) : (
                    <>
                      <Video className="w-4 h-4 text-rose-200 shrink-0" />
                      <span className="truncate">{lang === 'en' ? 'Record [F9]' : 'Запись [F9]'}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleOpenLeaderboard}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/18 text-amber-100 font-semibold text-xs rounded-xl border border-amber-100/25 cursor-pointer transition-colors"
                >
                  <Trophy className="w-4 h-4 text-amber-200" />
                  <span>{lang === 'en' ? 'Leaders' : 'Лидеры'}</span>
                </button>
                {canReview ? (
                  <button
                    type="button"
                    onClick={handleRequestReview}
                    className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/18 text-sky-100 font-semibold text-xs rounded-xl border border-sky-100/25 cursor-pointer transition-colors"
                  >
                    <Star className="w-4 h-4 text-sky-200" />
                    <span>{lang === 'en' ? 'Rate game' : 'Оценить'}</span>
                  </button>
                ) : canShortcut ? (
                  <button
                    type="button"
                    onClick={handleAddShortcut}
                    className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/18 text-emerald-100 font-semibold text-xs rounded-xl border border-emerald-100/25 cursor-pointer transition-colors"
                  >
                    <BookmarkPlus className="w-4 h-4 text-emerald-200" />
                    <span>{lang === 'en' ? 'Shortcut +25' : 'Ярлык +25'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/18 text-white/90 font-semibold text-xs rounded-xl border border-white/15 cursor-pointer transition-colors"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    <span>{muted ? (lang === 'en' ? 'Muted' : 'Без звука') : lang === 'en' ? 'Sound' : 'Звук'}</span>
                  </button>
                )}
              </div>

              {yandexProfile.available && (
                <button
                  type="button"
                  onClick={() => {
                    yandexGames.showRewardedAdv(
                      () => {
                        engineRef.current?.grantBonusRings(50);
                        persistProgress(true);
                        showToast(
                          lang === 'en'
                            ? 'Video reward: +50 rings!'
                            : 'Бонус за просмотр видео: +50 колец!'
                        );
                      },
                      () => {
                        soundEngine.setMuted(true);
                        engineRef.current?.setPaused(true, false);
                      },
                      () => {
                        soundEngine.setMuted(mutedRef.current);
                      }
                    );
                  }}
                  className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-gradient-to-b from-amber-400/25 to-orange-500/25 hover:from-amber-400/35 hover:to-orange-500/35 text-amber-200 font-semibold text-sm rounded-xl border border-amber-400/50 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Tv className="w-4 h-4" />
                  <span>{lang === 'en' ? 'Watch video for +50 rings' : 'Смотреть видео за +50 колец'}</span>
                </button>
              )}

              {hud.multiplayer.active ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenMultiplayerLobby(true)}
                    className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-emerald-200/18 hover:bg-emerald-200/28 text-emerald-50 font-semibold text-sm rounded-xl border border-emerald-100/35 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Palette className="w-4 h-4" />
                    <span>Сменить героя и внешность</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (engineRef.current?.isMultiplayerActive()) {
                        persistProgress(true);
                      }
                      engineRef.current?.exitMultiplayerMode();
                      setScreen('title');
                      engineRef.current?.setPaused(true, true);
                    }}
                    className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-rose-200/16 hover:bg-rose-200/26 text-rose-50 font-semibold text-sm rounded-xl border border-rose-100/30 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Выйти из мультиплеера</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenStoryReplay('paused')}
                    className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-amber-200/18 hover:bg-amber-200/28 text-amber-50 font-semibold text-sm rounded-xl border border-amber-100/35 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-amber-200" />
                    <span>{lang === 'en' ? 'Story Comic (Prologue)' : 'Сюжетный комикс (Пролог)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.init();
                      setCyberClearResult(null);
                      setDialogue(null);
                      setScreen('cutscene');
                      engineRef.current?.jumpToAresCityCutscene();
                    }}
                    className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-emerald-200/18 hover:bg-emerald-200/28 text-emerald-50 font-semibold text-sm rounded-xl border border-emerald-100/35 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Plane className="w-4 h-4" />
                    <span>Акт II: Полёт в Город Арес (4K + Кат-сцена)</span>
                  </button>

                  {hud.cyberStage ? (
                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.exitCyberStage(true);
                        setScreen('playing');
                        engineRef.current?.setPaused(false, false);
                      }}
                      className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-white/12 hover:bg-white/20 text-white font-semibold text-sm rounded-xl border border-white/18 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>
                        {engineRef.current?.currentWorldZone === 'ares_city'
                          ? 'Вернуться в Город Арес'
                          : 'Вернуться на остров Кронос'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.resetWorldRun();
                        setScreen('playing');
                        engineRef.current?.setPaused(false, false);
                      }}
                      className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-white/12 hover:bg-white/20 text-white font-semibold text-sm rounded-xl border border-white/18 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Вернуться на старт</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setScreen('title');
                      engineRef.current?.setPaused(true, true);
                    }}
                    className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-white/10 hover:bg-white/18 text-white/90 font-semibold text-sm rounded-xl border border-white/15 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Home className="w-4 h-4" />
                    <span>Главное меню</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cyber Space Stage Clear Results Modal */}
      {cyberClearResult && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/38 backdrop-blur-md p-4 sm:p-6">
          <div className="w-full max-w-md bg-slate-900/38 backdrop-blur-2xl border border-white/22 rounded-3xl p-6 space-y-5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_72px_rgba(8,22,44,0.45)]">
            <div className="space-y-1">
              <div className="text-xs font-bold text-sky-200 tracking-wider uppercase">
                КИБЕР-ПРОСТРАНСТВО {cyberClearResult.code} ПРОЙДЕНО
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {cyberClearResult.title}
              </h2>
            </div>

            {/* Rank Display */}
            <div className="flex items-center justify-center gap-6 py-3 border-y border-white/10">
              <div className="text-center">
                <div className="text-[11px] text-slate-400">Ранг</div>
                <div
                  className={`font-display text-5xl font-black leading-none ${
                    cyberClearResult.rank === 'S'
                      ? 'text-amber-300'
                      : cyberClearResult.rank === 'A'
                      ? 'text-cyan-300'
                      : cyberClearResult.rank === 'B'
                      ? 'text-emerald-300'
                      : 'text-slate-300'
                  }`}
                >
                  {cyberClearResult.rank}
                </div>
              </div>
              <div className="h-12 w-px bg-white/10" />
              <div className="text-left space-y-1 text-xs">
                <div className="text-slate-300">
                  Время:{' '}
                  <span className="font-display font-bold text-white tabular-nums">
                    {cyberClearResult.time.toFixed(2)}с
                  </span>
                </div>
                <div className="text-amber-300 tabular-nums">
                  Цель S-Ранга: &lt; {cyberClearResult.sRankTime}с и ☆&ge;{cyberClearResult.sRankMinRedRings}
                </div>
                <div className="flex items-center gap-1 text-rose-300">
                  <Star className="w-3.5 h-3.5 fill-rose-500 text-rose-400" />
                  <span className="tabular-nums">
                    Красные кольца: {cyberClearResult.redRings}/{cyberClearResult.totalRedRings}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-center gap-6 text-xs text-slate-300">
              <div>
                Награда: <span className="font-bold text-amber-300">+{cyberClearResult.ringsEarned} Колец</span>
              </div>
              <div>
                Счёт: <span className="font-bold text-cyan-300">+{cyberClearResult.scoreEarned}</span>
              </div>
            </div>

            {hud.multiplayer.active && hud.cyberRace.participants.length > 0 && (
              <div className="rounded-2xl bg-amber-200/12 border border-amber-100/25 p-3 text-left space-y-1.5">
                <div className="text-[11px] font-bold text-amber-200 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Зачёт Кибер-Гонки ({hud.cyberRace.stageCode})</span>
                </div>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {[...hud.cyberRace.participants]
                    .sort((a, b) => (a.finishedTime ?? 99999) - (b.finishedTime ?? 99999))
                    .map((p, idx) => (
                      <div key={p.id} className="flex items-center justify-between text-xs">
                        <span className="text-white truncate">
                          {idx + 1}. {p.name}
                        </span>
                        <span className="font-mono font-bold text-sky-200 tabular-nums shrink-0">
                          {p.finishedTime !== null ? `${p.finishedTime.toFixed(2)}с` : 'В пути...'}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {ghostBoard.length > 0 && (
              <div className="rounded-2xl bg-emerald-200/12 border border-emerald-100/25 p-3 text-left space-y-1.5">
                <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Забеги соперников (Призраки · {cyberClearResult.code})</span>
                </div>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {ghostBoard.map((g, idx) => (
                    <div
                      key={g.id}
                      className={`flex items-center justify-between text-xs ${
                        g.isSelf ? 'text-amber-300 font-bold' : 'text-slate-200'
                      }`}
                    >
                      <span className="truncate">
                        {idx + 1}. {g.name}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {g.timeSec.toFixed(2)}с · ☆{g.redRings}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              {yandexProfile.available && !cyberRewardDoubled && (
                <button
                  type="button"
                  onClick={() => {
                    const bonus = cyberClearResult.ringsEarned;
                    yandexGames.showRewardedAdv(
                      () => {
                        setCyberRewardDoubled(true);
                        engineRef.current?.grantBonusRings(bonus);
                        persistProgress(true);
                        showToast(`Награда удвоена за видео: +${bonus} колец!`);
                      },
                      () => {
                        soundEngine.setMuted(true);
                        engineRef.current?.setPaused(true, false);
                      },
                      () => {
                        soundEngine.setMuted(mutedRef.current);
                      }
                    );
                  }}
                  className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-gradient-to-b from-amber-400/30 to-orange-500/30 hover:from-amber-400/40 hover:to-orange-500/40 text-amber-200 font-bold text-sm rounded-xl border border-amber-400/55 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Tv className="w-4 h-4" />
                  <span>Видео · удвоить (+{cyberClearResult.ringsEarned} колец)</span>
                </button>
              )}

              {cyberClearResult.nextStageId && (
                <button
                  type="button"
                  onClick={() => {
                    const nextId = cyberClearResult.nextStageId!;
                    const proceed = () => {
                      soundEngine.setMuted(mutedRef.current);
                      setCyberClearResult(null);
                      engineRef.current?.enterCyberStage(nextId);
                      engineRef.current?.setPaused(false, false);
                    };
                    yandexGames.showFullscreenAdv(
                      () => {
                        soundEngine.setMuted(true);
                        engineRef.current?.setPaused(true, false);
                      },
                      proceed
                    );
                  }}
                  className="min-h-[48px] flex items-center justify-center gap-2 w-full py-3 bg-white/92 hover:bg-white text-slate-900 font-bold text-sm rounded-2xl border border-white shadow-[0_10px_24px_rgba(186,230,253,0.3)] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>Следующий уровень</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const proceed = () => {
                    soundEngine.setMuted(mutedRef.current);
                    setCyberClearResult(null);
                    engineRef.current?.restartCyberStage();
                    engineRef.current?.setPaused(false, false);
                  };
                  yandexGames.showFullscreenAdv(
                    () => {
                      soundEngine.setMuted(true);
                      engineRef.current?.setPaused(true, false);
                    },
                    proceed
                  );
                }}
                className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-white/12 hover:bg-white/20 text-white font-semibold text-sm rounded-xl border border-white/18 active:scale-[0.98] transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Улучшить время</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const proceed = () => {
                    soundEngine.setMuted(mutedRef.current);
                    setCyberClearResult(null);
                    engineRef.current?.exitCyberStage(true);
                    engineRef.current?.setPaused(false, false);
                  };
                  yandexGames.showFullscreenAdv(
                    () => {
                      soundEngine.setMuted(true);
                      engineRef.current?.setPaused(true, false);
                    },
                    proceed
                  );
                }}
                className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-white/8 hover:bg-white/15 text-white/85 font-semibold text-sm rounded-xl border border-white/14 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>
                  {engineRef.current?.currentWorldZone === 'ares_city'
                    ? 'В Город Арес'
                    : 'На остров Кронос'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'victory' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/38 backdrop-blur-md p-4 sm:p-6">
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-slate-900/38 backdrop-blur-2xl border border-white/22 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_72px_rgba(8,22,44,0.45)]">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-200/20 border border-amber-100/35 flex items-center justify-center">
              <Trophy className="w-7 h-7 text-amber-200" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {engineRef.current?.currentWorldZone === 'ares_city'
                ? 'Финал: Мир Звездопада спасён!'
                : 'Остров Кронос спасён!'}
            </h2>
            <p className="text-sm text-sky-50/85 leading-relaxed">
              {engineRef.current?.currentWorldZone === 'ares_city'
                ? 'Вместе с освобождённым Тейлзом и союзницей Сейдж ты сокрушил крылатого Титана «Виверн», разрушил Главное Ядро сбоя и остановил цифровую перезапись! Цифровой шторм рассеялся — Кронос и Город Арес наконец свободны.'
                : 'Ты сокрушил Колосса «Гиганто», освободил Тейлза из Кибер-Тюрьмы и обуздал силу всех 7 Изумрудов Хаоса!'}
            </p>
            <div className="flex justify-center gap-6 py-3 border-y border-white/14 text-sm">
              <div>
                <div className="text-xs text-white/65">Счёт</div>
                <div className="font-display text-xl font-bold text-sky-200 tabular-nums">
                  {hud.score}
                </div>
              </div>
              <div>
                <div className="text-xs text-white/65">Токены Памяти</div>
                <div className="font-display text-xl font-bold text-pink-200 tabular-nums">
                  {hud.memoryTokens}/{hud.totalTokens}
                </div>
              </div>
              <div>
                <div className="text-xs text-white/65">Кольца</div>
                <div className="font-display text-xl font-bold text-amber-200 tabular-nums">
                  {hud.rings}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.triggerSuperTransformation();
                  setScreen('playing');
                  engineRef.current?.setPaused(false);
                }}
                className="min-h-[48px] px-5 py-3 bg-white/92 hover:bg-white text-slate-900 font-bold text-sm rounded-2xl border border-white shadow-[0_10px_24px_rgba(253,230,138,0.3)] active:scale-[0.98] transition-all cursor-pointer"
              >
                {lang === 'en' ? 'Free Flight (Super Form)' : 'Свободный полёт (Супер-Форма)'}
              </button>
              {engineRef.current?.currentWorldZone === 'ares_city' && (
                <button
                  type="button"
                  onClick={() => handleOpenStoryReplay('victory', 'epilogue')}
                  className="min-h-[48px] px-5 py-3 bg-emerald-200/20 hover:bg-emerald-200/30 text-emerald-50 font-semibold text-sm rounded-2xl border border-emerald-100/35 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-emerald-200" />
                  <span>{lang === 'en' ? 'Ending Comic' : 'Финальный комикс'}</span>
                </button>
              )}
              {canReview && (
                <button
                  type="button"
                  onClick={handleRequestReview}
                  className="min-h-[48px] px-5 py-3 bg-sky-200/20 hover:bg-sky-200/30 text-sky-50 font-semibold text-sm rounded-2xl border border-sky-100/35 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Star className="w-4 h-4" />
                  <span>{lang === 'en' ? 'Rate game' : 'Оценить игру'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenLeaderboard}
                className="min-h-[48px] px-5 py-3 bg-amber-200/20 hover:bg-amber-200/30 text-amber-50 font-semibold text-sm rounded-2xl border border-amber-100/35 flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Trophy className="w-4 h-4 text-amber-200" />
                <span>{lang === 'en' ? 'Leaderboard' : 'Таблица лидеров'}</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen('title')}
                className="min-h-[48px] px-5 py-3 bg-white/10 hover:bg-white/18 text-white font-semibold text-sm rounded-2xl border border-white/16 active:scale-[0.98] transition-all cursor-pointer"
              >
                {lang === 'en' ? 'Main Menu' : 'В главное меню'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
