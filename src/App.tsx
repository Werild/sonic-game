import { useCallback, useEffect, useRef, useState } from 'react';
import {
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
} from './game/types';
import { StarfallGameEngine, STORY_CHAPTERS } from './game/engine';
import { createDefaultCustomization } from './game/characters';
import { CYBER_STAGES } from './game/cyberspace';
import { soundEngine } from './game/audio';
import { yandexGames, YandexProfile, GhostSessionEntry, LeaderboardEntry, YandexDeviceType } from './game/yandex';
import { TitleOverlay } from './components/TitleOverlay';
import { MultiplayerLobbyOverlay } from './components/MultiplayerLobbyOverlay';
import { GameHud } from './components/GameHud';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { WorldMapModal } from './components/WorldMapModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import {
  AuraDef,
  DEFAULT_RING_UPGRADES,
  RING_UPGRADE_DEFS,
  RingShopModal,
  UpgradeDef,
} from './components/RingShopModal';
import { Play, RotateCcw, Home, Trophy, Gamepad2, Volume2, VolumeX, Zap, Star, ArrowRight, Plane, Palette, LogOut, Tv, BookmarkPlus } from 'lucide-react';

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
    (save.score || 0)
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
  }));
  const upgradesRef = useRef<RingShopUpgrades>({
    ...DEFAULT_RING_UPGRADES,
    ...(initialSave.current?.upgrades || {}),
    unlockedAuras: initialSave.current?.upgrades?.unlockedAuras || [],
  });
  const [shopOpen, setShopOpen] = useState<boolean>(false);
  const [cyberRewardDoubled, setCyberRewardDoubled] = useState<boolean>(false);
  const [screen, setScreen] = useState<GameScreen>('title');
  const [mpCharacterId, setMpCharacterId] = useState<PlayableCharacterId>(initialMp.current.characterId);
  const [mpCustom, setMpCustom] = useState<CharacterCustomization>(initialMp.current.custom);
  const [mpRoomId, setMpRoomId] = useState<string>(initialMp.current.roomId);
  const [mpLobbyInSession, setMpLobbyInSession] = useState<boolean>(false);
  const [touchMode, setTouchMode] = useState<boolean>(isTouchInitially.current);
  const [quality, setQuality] = useState<GraphicsQuality>(
    initialSave.current?.quality ?? (isTouchInitially.current ? 'performance' : 'high')
  );
  const [muted, setMuted] = useState<boolean>(initialSave.current?.muted ?? false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [cutscene, setCutscene] = useState<CutsceneSnapshot>(INITIAL_CUTSCENE);
  const [toast, setToast] = useState<string | null>(null);
  const [dialogue, setDialogue] = useState<DialogueEntry[] | null>(null);
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [cyberClearResult, setCyberClearResult] = useState<CyberClearResult | null>(null);
  const [worldMapOpen, setWorldMapOpen] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState(false);

  const screenRef = useRef<GameScreen>(screen);
  const dialogueRef = useRef<DialogueEntry[] | null>(dialogue);
  const cyberClearRef = useRef<CyberClearResult | null>(cyberClearResult);
  const worldMapRef = useRef<boolean>(worldMapOpen);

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
  const mpProfileRef = useRef<SavedMpProfile>({
    characterId: mpCharacterId,
    custom: mpCustom,
    roomId: mpRoomId,
  });
  const yandexInitializedRef = useRef<boolean>(false);
  const lastCloudSaveAtRef = useRef<number>(0);
  const lastCloudPayloadRef = useRef<string>('');

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);
  useEffect(() => {
    qualityRef.current = quality;
  }, [quality]);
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
    const data: SavedProgress = {
      rings: eng.rings,
      emeralds: eng.emeralds,
      memoryTokens: eng.memoryTokens,
      chapterIndex: eng.chapterIndex,
      score: eng.score,
      quality: qualityRef.current,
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
      // Yandex Player.setData rejects identical payloads; even a forced flush
      // must not resend data that has not changed since the previous save.
      if (serialized !== lastCloudPayloadRef.current && (flush || now - lastCloudSaveAtRef.current >= 10000)) {
        lastCloudSaveAtRef.current = now;
        lastCloudPayloadRef.current = serialized;
        void yandexGames.saveData(payload, flush);
      }
      void yandexGames.submitScore(eng.score, 'score', flush);
    }
  }, []);

  const applyCloudBundle = useCallback((cloud: Partial<CloudSaveBundle> | null, profile?: YandexProfile) => {
    if (cloud?.progress) {
      const cloudSave = cloud.progress;
      const localSave = latestSaveRef.current ?? loadSave();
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
      };
      upgradesRef.current = mergedUpgrades;
      setUpgrades(mergedUpgrades);
      engineRef.current?.applyShopUpgrades(mergedUpgrades);

      if (!localSave || getProgressRank(cloudSave) > getProgressRank(localSave)) {
        const mergedSave: SavedProgress = { ...cloudSave, cyberRecords: mergedRecs, upgrades: mergedUpgrades };
        latestSaveRef.current = mergedSave;
        setHasSave(true);
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(mergedSave));
        } catch {
          // ignore storage quota errors
        }
        if (cloudSave.quality) {
          setQuality(cloudSave.quality);
          engineRef.current?.applyQuality(cloudSave.quality);
        }
        if (typeof cloudSave.muted === 'boolean') {
          setMuted(cloudSave.muted);
          if (!document.hidden) soundEngine.setMuted(cloudSave.muted);
        }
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
      engine = new StarfallGameEngine(el, quality, {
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
          setScreen('victory');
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
            showToast('Город Арес (4K): Собери 7 Изумрудов Хаоса среди руин и джунглей!');
          } else {
            showToast('Беги вперёд к Первому Монолиту [Shift] или поговори с Тейлзом [G]!');
          }
        },
      });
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
      persistProgress(true);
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
      persistProgress(true);
    };
    const onFocus = () => {
      if (!document.hidden) {
        soundEngine.setMuted(mutedRef.current);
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
    document.addEventListener('contextmenu', onContextMenu);
    return () => {
      active = false;
      unsubSdkPause?.();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('contextmenu', onContextMenu);
    };
  }, [applyCloudBundle, persistProgress]);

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
      if (e.code === 'KeyM') {
        if (screen === 'playing' && !dialogue && !cyberClearResult) {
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
  }, [screen, dialogue, cyberClearResult, mpLobbyInSession, worldMapOpen]);

  const handleChangeQuality = (q: GraphicsQuality) => {
    setQuality(q);
    engineRef.current?.applyQuality(q);
  };

  const handleToggleMute = () => {
    soundEngine.init();
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleStartNew = () => {
    soundEngine.init();
    if (deviceType === 'mobile' || deviceType === 'tablet') {
      void yandexGames.requestFullscreen();
    }
    setCyberClearResult(null);
    setDialogue(null);
    engineRef.current?.exitMultiplayerMode();
    engineRef.current?.resetWorldRun(true);
    setScreen('cutscene');
    engineRef.current?.startIntroCutscene();
  };

  const handleOpenLeaderboard = useCallback(async () => {
    setLeaderboardOpen(true);
    setLeaderboardLoading(true);
    const localBest = Math.max(engineRef.current?.score ?? 0, latestSaveRef.current?.score ?? 0);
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
      const reviewOk = await yandexGames.checkCanReview();
      setCanReview(reviewOk);
      showToast(
        lang === 'en'
          ? `Yandex profile connected: ${profile.name || 'Player'}`
          : `Профиль Яндекс подключён: ${profile.name || 'Игрок'}`
      );
    }
  }, [applyCloudBundle, lang, showToast]);

  const handleContinue = () => {
    soundEngine.init();
    if (deviceType === 'mobile' || deviceType === 'tablet') {
      void yandexGames.requestFullscreen();
    }
    setCyberClearResult(null);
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
    if (!eng.spendRings(15)) {
      showToast('Недостаточно колец (нужно 15)!');
      return;
    }
    eng.refillBoostAndHp();
    persistProgress(true);
    showToast('Буст и HP полностью восстановлены!');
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
      setDialogue(null);
      engineRef.current?.setPaused(false, false);
    }
  };

  return (
    <div className="relative w-full h-[100dvh] bg-slate-950 overflow-hidden touch-none-canvas">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center">
          <div className="max-w-md space-y-3">
            <h2 className="font-display text-xl font-bold text-white">
              {lang === 'en' ? 'Restoring WebGL' : 'Восстановление WebGL'}
            </h2>
            <p className="text-sm text-slate-300">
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
          onOpenMultiplayer={() => handleOpenMultiplayerLobby(false)}
          onChangeQuality={handleChangeQuality}
          onToggleMute={handleToggleMute}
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
          onSkip={() => engineRef.current?.skipIntroCutscene()}
        />
      )}

      {screen === 'playing' && (
        <GameHud
          hud={hud}
          quality={quality}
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
          onChangeQuality={handleChangeQuality}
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4 sm:p-6">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-slate-900 border border-white/15 rounded-2xl p-5 sm:p-6 space-y-4 sm:space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Пауза</h2>
              <p className="text-xs text-slate-400 mt-1">
                {hud.chapterTitle} · {hud.biomeName}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-400">Графика 4K RTX</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'ultra4k', label: '4K RTX' },
                    { id: 'high', label: 'Высокое' },
                    { id: 'performance', label: '60 FPS' },
                  ] as const
                ).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleChangeQuality(q.id)}
                    className={`min-h-[44px] py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                      quality === q.id
                        ? 'bg-gradient-to-b from-cyan-300 to-cyan-500 text-slate-950 border-cyan-200/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_4px_14px_rgba(6,182,212,0.3)]'
                        : 'bg-gradient-to-b from-slate-800 to-slate-900 text-slate-300 border-white/12 hover:text-white hover:border-cyan-400/40'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Touch & Sound Quick Toggles */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTouchMode((v) => !v)}
                className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  touchMode
                    ? 'bg-cyan-400/20 text-cyan-200 border-cyan-400/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]'
                    : 'bg-gradient-to-b from-slate-800 to-slate-900 text-slate-300 border-white/12 hover:text-white'
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
                <span>{touchMode ? 'Сенсор: Вкл' : 'Сенсор: Выкл'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-slate-200 border-white/12 transition-all cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{muted ? 'Звук: Выкл' : 'Звук: Вкл'}</span>
              </button>
            </div>

            {/* Weather Selector on Current Island / City */}
            {!hud.cyberStage && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-400">
                  {engineRef.current?.currentWorldZone === 'ares_city'
                    ? 'Погода в Городе Арес'
                    : 'Погода на острове Кронос'}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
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
                      className={`min-h-[40px] py-1.5 text-[11px] font-semibold rounded-xl border transition-all cursor-pointer ${
                        hud.weather === w.id
                          ? 'bg-gradient-to-b from-cyan-300 to-cyan-500 text-slate-950 border-cyan-200/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]'
                          : 'bg-gradient-to-b from-slate-800 to-slate-900 text-slate-300 border-white/12 hover:text-white'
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
                <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto pr-1">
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
                        className="min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-white/12 hover:border-cyan-400/50 text-left transition-all cursor-pointer"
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
                className="min-h-[48px] flex items-center justify-center gap-2 w-full py-3 bg-gradient-to-b from-cyan-300 to-cyan-500 hover:from-cyan-200 hover:to-cyan-400 text-slate-950 font-bold text-sm rounded-xl border border-cyan-200/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_22px_rgba(6,182,212,0.35)] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{lang === 'en' ? 'Resume Game' : 'Продолжить игру'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleOpenLeaderboard}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-950 hover:bg-slate-800 text-amber-200 font-semibold text-xs rounded-xl border border-amber-400/35 cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-amber-300" />
                  <span>{lang === 'en' ? 'Leaders' : 'Лидеры'}</span>
                </button>
                {canReview ? (
                  <button
                    type="button"
                    onClick={handleRequestReview}
                    className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-950 hover:bg-slate-800 text-cyan-200 font-semibold text-xs rounded-xl border border-cyan-400/35 cursor-pointer"
                  >
                    <Star className="w-4 h-4 text-cyan-300" />
                    <span>{lang === 'en' ? 'Rate game' : 'Оценить'}</span>
                  </button>
                ) : canShortcut ? (
                  <button
                    type="button"
                    onClick={handleAddShortcut}
                    className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-950 hover:bg-slate-800 text-emerald-200 font-semibold text-xs rounded-xl border border-emerald-400/35 cursor-pointer"
                  >
                    <BookmarkPlus className="w-4 h-4 text-emerald-300" />
                    <span>{lang === 'en' ? 'Shortcut +25' : 'Ярлык +25'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-950 hover:bg-slate-800 text-slate-200 font-semibold text-xs rounded-xl border border-white/12 cursor-pointer"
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
                    className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-gradient-to-b from-emerald-400/25 to-teal-600/25 hover:from-emerald-400/35 hover:to-teal-500/35 text-emerald-200 font-semibold text-sm rounded-xl border border-emerald-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Palette className="w-4 h-4" />
                    <span>Сменить героя и внешность</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.exitMultiplayerMode();
                      setScreen('title');
                      engineRef.current?.setPaused(true, true);
                    }}
                    className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-slate-950 hover:bg-rose-950/60 text-rose-200 font-semibold text-sm rounded-xl border border-rose-400/30 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Выйти из мультиплеера</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.init();
                      setCyberClearResult(null);
                      setDialogue(null);
                      setScreen('cutscene');
                      engineRef.current?.jumpToAresCityCutscene();
                    }}
                    className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-gradient-to-b from-emerald-400/25 to-teal-600/25 hover:from-emerald-400/35 hover:to-teal-500/35 text-emerald-200 font-semibold text-sm rounded-xl border border-emerald-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-[0.98] transition-all cursor-pointer"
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
                      className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-white font-semibold text-sm rounded-xl border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-[0.98] transition-all cursor-pointer"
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
                      className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-white font-semibold text-sm rounded-xl border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-[0.98] transition-all cursor-pointer"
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
                    className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-300 font-semibold text-sm rounded-xl border border-white/12 active:scale-[0.98] transition-all cursor-pointer"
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-4 sm:p-6">
          <div className="w-full max-w-md bg-slate-900 border border-cyan-400/45 rounded-2xl p-6 space-y-5 text-center shadow-2xl">
            <div className="space-y-1">
              <div className="text-xs font-bold text-cyan-300 tracking-wider uppercase">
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
              <div className="rounded-xl bg-slate-950/90 border border-amber-400/35 p-3 text-left space-y-1.5">
                <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Зачёт Кибер-Гонки ({hud.cyberRace.stageCode})</span>
                </div>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {[...hud.cyberRace.participants]
                    .sort((a, b) => (a.finishedTime ?? 99999) - (b.finishedTime ?? 99999))
                    .map((p, idx) => (
                      <div key={p.id} className="flex items-center justify-between text-xs">
                        <span className="text-slate-100 truncate">
                          {idx + 1}. {p.name}
                        </span>
                        <span className="font-mono font-bold text-cyan-300 tabular-nums shrink-0">
                          {p.finishedTime !== null ? `${p.finishedTime.toFixed(2)}с` : 'В пути...'}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {ghostBoard.length > 0 && (
              <div className="rounded-xl bg-slate-950/90 border border-emerald-400/35 p-3 text-left space-y-1.5">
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
                  className="min-h-[48px] flex items-center justify-center gap-2 w-full py-3 bg-gradient-to-b from-cyan-300 to-cyan-500 hover:from-cyan-200 hover:to-cyan-400 text-slate-950 font-bold text-sm rounded-xl border border-cyan-200/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_22px_rgba(6,182,212,0.35)] active:scale-[0.98] transition-all cursor-pointer"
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
                className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-white font-semibold text-sm rounded-xl border border-white/15 active:scale-[0.98] transition-all cursor-pointer"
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
                className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-300 font-semibold text-sm rounded-xl border border-white/12 active:scale-[0.98] transition-all cursor-pointer"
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-4 sm:p-6">
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-slate-900 border border-amber-400/40 rounded-2xl p-6 sm:p-8 text-center space-y-5">
            <div className="mx-auto w-14 h-14 rounded-full bg-amber-400/15 border border-amber-400/40 flex items-center justify-center">
              <Trophy className="w-7 h-7 text-amber-300" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {engineRef.current?.currentWorldZone === 'ares_city'
                ? 'Город Арес освобождён!'
                : 'Остров Кронос спасён!'}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {engineRef.current?.currentWorldZone === 'ares_city'
                ? 'Ты сокрушил крылатого Титана «Виверн», исследовал 4K-небоскрёбы и густые джунгли и обуздал силу всех 7 Изумрудов Хаоса! Свободный полёт в Супер-Форме над мегаполисом открыт.'
                : 'Ты сокрушил Колосса «Гиганто», раскрыл тайны Древних и обуздал силу всех 7 Изумрудов Хаоса! Свободный полёт в Супер-Форме по всему острову Кронос открыт.'}
            </p>
            <div className="flex justify-center gap-6 py-3 border-y border-white/10 text-sm">
              <div>
                <div className="text-xs text-slate-400">Счёт</div>
                <div className="font-display text-xl font-bold text-cyan-300 tabular-nums">
                  {hud.score}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Токены Памяти</div>
                <div className="font-display text-xl font-bold text-pink-300 tabular-nums">
                  {hud.memoryTokens}/{hud.totalTokens}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Кольца</div>
                <div className="font-display text-xl font-bold text-amber-300 tabular-nums">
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
                className="min-h-[48px] px-5 py-3 bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-bold text-sm rounded-xl border border-amber-200/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_22px_rgba(245,158,11,0.35)] active:scale-[0.98] transition-all cursor-pointer"
              >
                {lang === 'en' ? 'Free Flight (Super Form)' : 'Свободный полёт (Супер-Форма)'}
              </button>
              {canReview && (
                <button
                  type="button"
                  onClick={handleRequestReview}
                  className="min-h-[48px] px-5 py-3 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 font-semibold text-sm rounded-xl border border-cyan-400/50 flex items-center gap-2 cursor-pointer"
                >
                  <Star className="w-4 h-4" />
                  <span>{lang === 'en' ? 'Rate game' : 'Оценить игру'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenLeaderboard}
                className="min-h-[48px] px-5 py-3 bg-slate-800 hover:bg-slate-700 text-amber-200 font-semibold text-sm rounded-xl border border-amber-400/40 flex items-center gap-2 cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>{lang === 'en' ? 'Leaderboard' : 'Таблица лидеров'}</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen('title')}
                className="min-h-[48px] px-5 py-3 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-white font-semibold text-sm rounded-xl border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-[0.98] transition-all cursor-pointer"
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
