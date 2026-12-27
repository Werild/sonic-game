import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  AntiAliasingMode,
  CharacterCustomization,
  CutsceneSnapshot,
  CyberClearResult,
  CyberRaceLobbyState,
  DialogueEntry,
  EmeraldMission,
  EnemyEntity,
  GraphicsQuality,
  GraphicsSettings,
  HudSnapshot,
  MinimapMarker,
  normalizeGraphicsQuality,
  MultiplayerChatMessage,
  PlayableCharacterId,
  RemotePlayerInfo,
  RemotePlayerStatePayload,
  RingShopUpgrades,
  SkyBrawlState,
  StoryChapter,
  WeatherType,
  WorldEventKind,
  WorldEventSnapshot,
  WorldQuestProgress,
} from './types';
import {
  createIslandTerrainMaterial,
  createProceduralTextures,
  createRtxOceanMaterial,
  createSkyDomeMaterial,
  ProceduralTextures,
} from './shaders';
import {
  createDefaultCustomization,
  createHeroModel,
  createPlayableCharacterRig,
  createSageModel,
  createTornadoPlaneModel,
  createWyvernModel,
  getCharacterAbilityMeta,
  getCharacterPreset,
  HeroRig,
  TornadoPlaneRig,
} from './characters';
import {
  WORLD_ACTIVITY_BY_ID,
  WORLD_ACTIVITY_DEFS,
  WorldActivityReward,
} from './worldActivities';
import {
  ARES_COMBINED_OFFSET_Z,
  aresGroundHeightAt,
  aresGroundNormalAt,
  buildAresRuinedCityWorld,
  buildCombinedMultiplayerWorld,
  buildKronosWorld,
  combinedGroundHeightAt,
  combinedGroundNormalAt,
  getBiomeName,
  groundHeightAt,
  hyperBridgeCurveY,
  renderedGroundHeightAt,
  renderedGroundNormalAt,
  SKY_ARENA_COMBINED_Z,
  SKY_ARENA_KRONOS_Z,
  SKY_ARENA_RADIUS,
  SKY_ARENA_Y,
  skyArenaSurfaceHeightAt,
  WorldData,
} from './world';
import {
  buildClassicGreenHillBackdropGroup,
  buildCyberStage,
  CYBER_STAGES,
  CyberStageInstance,
  RESCUE_STAGE_META,
} from './cyberspace';
import { CharacterPhysics, CyloopEvent, InputState } from './physics';
import { MultiplayerClient, WorldBossSyncPayload } from './multiplayer';
import { soundEngine } from './audio';
import { voiceEngine } from './voice';
import {
  buildWorldBossModel,
  getBossArchetype,
  WORLD_BOSS_ARCHETYPES,
  WORLD_BOSS_REWARDS,
  WORLD_BOSS_SPAWN_SPOTS,
  WorldBossRig,
} from './worldBosses';

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 0,
    title: 'Глава I: Сигнал из Кибер-Ядра',
    objective: 'Прими сигнал SOS от Тейлза [G] или пробеги вверх по Первому Монолиту (справа спереди)',
    targetType: 'reach_monolith',
    completed: false,
  },
  {
    id: 1,
    title: 'Глава II: Сбор 7 Изумрудов Хаоса',
    objective: 'Исследуй открытый мир острова Кронос и собери все 7 Изумрудов Хаоса',
    targetType: 'gather_emeralds',
    completed: false,
  },
  {
    id: 2,
    title: 'Глава III: Пробуждение Супер Соника',
    objective: 'Собрав все 7 Изумрудов, нажми клавишу [T], чтобы активировать Супер-Форму',
    targetType: 'awaken_super',
    completed: false,
  },
  {
    id: 3,
    title: 'Глава IV: Гиганто и спасение Тейлза',
    objective: 'Победи Гиганто на Северной Цитадели, чтобы открыть портал в Кибер-Тюрьму Тейлза!',
    targetType: 'defeat_titan',
    completed: false,
  },
  {
    id: 4,
    title: 'Глава V: Акт II — Главное Ядро Ареса',
    objective: 'Вместе с освобождённым Тейлзом найди 7 Эхо-Изумрудов в Заросшем Городе Арес!',
    targetType: 'gather_emeralds',
    completed: false,
  },
  {
    id: 5,
    title: 'Глава VI: Финал — Битва с Виверном',
    objective: 'Сокруши Виверна в Супер-Форме, чтобы остановить цифровую перезапись мира!',
    targetType: 'defeat_titan',
    completed: false,
  },
];

export function createInitialEmeraldMissions(): EmeraldMission[] {
  return [
    {
      id: 'emerald_green',
      index: 0,
      name: 'Испытание Алтаря',
      emeraldColor: '#10ff68',
      emeraldHex: 0x10ff68,
      emeraldName: 'Зелёный Изумруд Хаоса',
      objective: 'Забери Изумруд в точке пробуждения у Древнего Алтаря',
      hint: 'Прямо на пути перед Алтарём пробуждения',
      completed: false,
      position: { x: 0, y: groundHeightAt(0, 32) + 2.5, z: 32 },
    },
    {
      id: 'emerald_cyan',
      index: 1,
      name: 'Хребет Монолита',
      emeraldColor: '#00e5ff',
      emeraldHex: 0x00e5ff,
      emeraldName: 'Голубой Изумруд Хаоса',
      objective: 'Взбеги с ускорением [Shift] по вертикальной башне Второго Плато',
      hint: 'Восточный хребет (X: 45, Z: -25) — вершина башни 90°',
      completed: false,
      position: { x: 45, y: groundHeightAt(45, -25) + 24.0, z: -25 },
    },
    {
      id: 'emerald_yellow',
      index: 2,
      name: 'Вершина Небесного Шпиля',
      emeraldColor: '#ffd700',
      emeraldHex: 0xffd700,
      emeraldName: 'Золотой Изумруд Хаоса',
      objective: 'Покори самую высокую Восточную Небесную Башню',
      hint: 'Северо-восточная башня (X: 56, Z: -86)',
      completed: false,
      position: { x: 56, y: groundHeightAt(56, -86) + 38.5, z: -86 },
    },
    {
      id: 'emerald_purple',
      index: 3,
      name: 'Западный Водопад',
      emeraldColor: '#c04dff',
      emeraldHex: 0xc04dff,
      emeraldName: 'Фиолетовый Изумруд Хаоса',
      objective: 'Доберись по рельсам или берегом до лагуны Западного Водопада',
      hint: 'Западный склон (X: -105, Z: 16)',
      completed: false,
      position: { x: -105, y: groundHeightAt(-105, 16) + 2.4, z: 16 },
    },
    {
      id: 'emerald_blue',
      index: 4,
      name: 'Небесная Арка Юга',
      emeraldColor: '#2955ff',
      emeraldHex: 0x2955ff,
      emeraldName: 'Синий Изумруд Хаоса',
      objective: 'Взлети через пружины и воздушные кольца к Южной Небесной Арке',
      hint: 'Южное побережье (X: 0, Z: 160)',
      completed: false,
      position: { x: 0, y: groundHeightAt(0, 160) + 18.0, z: 160 },
    },
    {
      id: 'emerald_white',
      index: 5,
      name: 'Кристальный Поток',
      emeraldColor: '#f0f4ff',
      emeraldHex: 0xf0f4ff,
      emeraldName: 'Алмазный Изумруд Хаоса',
      objective: 'Срежь путь через Изумрудную долину к восточному алтарю',
      hint: 'Восточная поляна (X: 62, Z: 10)',
      completed: false,
      position: { x: 62, y: groundHeightAt(62, 10) + 3.0, z: 10 },
    },
    {
      id: 'emerald_red',
      index: 6,
      name: 'Врата Цитадели',
      emeraldColor: '#ff2a4a',
      emeraldHex: 0xff2a4a,
      emeraldName: 'Алый Изумруд Хаоса',
      objective: 'Прорвись к подножию Северной Цитадели перед лицом Гиганто',
      hint: 'Вход на Северную Цитадель (X: 0, Z: -125)',
      completed: false,
      position: { x: 0, y: groundHeightAt(0, -125) + 3.4, z: -125 },
    },
  ];
}

const CUTSCENE_TOTAL_DURATION = 46.5;
const _cutCamPos = new THREE.Vector3();
const _cutCamLook = new THREE.Vector3();

interface ShockwaveRing {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface VfxParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  size: number;
  color: THREE.Color;
}

interface RemoteSnapshot {
  t: number;
  pos: THREE.Vector3;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
}

interface RemotePlayerVisual {
  id: string;
  characterId: PlayableCharacterId;
  custom: CharacterCustomization;
  rig: HeroRig;
  nameSprite: THREE.Sprite;
  nameTexture: THREE.CanvasTexture;
  chatText: string;
  chatUntil: number;
  targetPos: THREE.Vector3;
  previousTargetPos: THREE.Vector3;
  currentPos: THREE.Vector3;
  previousTargetAt: number;
  targetUpdatedAt: number;
  snapshots: RemoteSnapshot[];
  lastSenderTs: number;
  targetYaw: number;
  currentYaw: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  smoothSpeed: number;
  movementState: string;
  isBoosting: boolean;
  isSuperForm: boolean;
  abilityActive: boolean;
  abilityKind: string;
  brawlHp: number;
  inSkyArena: boolean;
  runPhase: number;
  meleeSwingTimer: number;
  meleeSwingKind: string;
  hitFlashTimer: number;
  lastSuperMode?: boolean;
  animFrame?: number;
}

const _projVec = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _vfxDummy = new THREE.Object3D();
const _vfxCol = new THREE.Color();
const _tornadoPos = new THREE.Vector3();
const _tornadoPrevPos = new THREE.Vector3();
const _wyvernCutPos = new THREE.Vector3();
const _worldSparkPos = new THREE.Vector3();
const _wingLPos = new THREE.Vector3();
const _wingRPos = new THREE.Vector3();
const _exhLPos = new THREE.Vector3();
const _exhRPos = new THREE.Vector3();
const _cutForward = new THREE.Vector3();
const _remotePredictedPos = new THREE.Vector3();
const _remoteVelocity = new THREE.Vector3();

export class StarfallGameEngine {
  private container: HTMLElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private smaaPass: SMAAPass | null = null;
  private outputPass: OutputPass | null = null;
  private fxaaPass: ShaderPass | null = null;
  private lastShadowMapSize = 0;
  private isSoftwareGl = false;
  private isMobile =
    typeof navigator !== 'undefined' &&
    (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
      (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches));
  private get compactMode(): boolean {
    return this.isMobile || this.quality === 'low';
  }

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private skyDome!: THREE.Mesh;
  private oceanMesh!: THREE.Mesh;
  private oceanMat!: THREE.ShaderMaterial;
  private oceanDepthTex: THREE.DataTexture | null = null;
  private skyMat!: THREE.ShaderMaterial;
  private terrainMat!: THREE.MeshStandardMaterial;
  private textures!: ProceduralTextures;

  // Dynamic Atmospheric Weather State
  private weather: WeatherType = 'clear';
  private weatherTimer = 0;
  private weatherBlend = { overcast: 0, night: 0, rain: 0, starfall: 0, wind: 1.0 };
  private lightningFlash = 0;
  private nextLightningIn = 7.0;
  private rainLines!: THREE.LineSegments;
  private rainPositions!: Float32Array;
  private starfallMeteors: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    maxLife: number;
  }> = [];
  private nextMeteorIn = 0.7;

  private world!: WorldData;
  private activeCyberStage: CyberStageInstance | null = null;
  private cyberTimer = 0;
  private cyberCheckpointIdx = 0;
  private returnKronosPos = new THREE.Vector3(0, groundHeightAt(0, 48), 48);
  private returnKronosYaw = Math.PI;
  private hero!: HeroRig;
  private contactShadow!: THREE.Mesh;
  private ambientParticles!: THREE.Points;
  private physics = new CharacterPhysics();

  // Visual trails, shockwaves & Zero-GC Instanced VFX Pool
  private cyloopLine!: THREE.Line;
  private boostTrailLine!: THREE.Line;
  private boostTrailBuffer = new Float32Array(22 * 3);
  private boostTrailLen = 0;
  private shockwaves: ShockwaveRing[] = [];
  private vfxPool: VfxParticle[] = [];
  private vfxMesh!: THREE.InstancedMesh;
  private vfxCursor = 0;
  private landingSquash = 0;
  private prevFootSign = 1;

  // Eye Expression & Blink Animation State
  private blinkTimer = 0;
  private nextBlinkIn = 3.2;
  private eyeLookX = 0;
  private eyeLookY = 0;

  // Water Drowning & 2D Projection State
  private waterBreath = 10.0;
  private readonly maxWaterBreath = 10.0;
  private wasInWater = false;
  private wasWaterSkimming = false;
  private lastDryPos = new THREE.Vector3(0, groundHeightAt(0, 48), 48);
  private drownWarnTimer = 0;
  private bubbleTimer = 0;
  private currentIn2D = false;

  // Camera & Input
  private cameraYaw = 0;
  private cameraPitch = 0.24;
  private cameraDist = 9.5;
  private cameraShake = 0;
  private currentFov = 64;
  private pointerLocked = false;
  private lastPointerLockExitAt = 0;
  private isDraggingCam = false;
  private keys = new Set<string>();
  private queuedJump = false;
  private queuedBoost = false;
  private queuedAttack = false;
  private queuedStomp = false;
  private queuedAbility = false;
  private queuedInteract = false;
  private queuedSuper = false;

  // Photo Mode State
  private photoMode = false;
  private photoYaw = 0;
  private photoPitch = 0.2;
  private photoDist = 8.5;
  private photoPanY = 0;
  private photoFov = 58;
  private photoRoll = 0;
  private photoSavedFov = 64;
  private photoTarget = new THREE.Vector3();
  private photoDragging = false;
  private photoLastPointerX = 0;
  private photoLastPointerY = 0;
  private photoPinchDist = 0;
  private photoKeys = new Set<string>();
  private photoDistCallback: ((dist: number) => void) | null = null;

  // Gameplay Video Recording State
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private recordingMimeType = 'video/webm';
  private recordingStream: MediaStream | null = null;
  private recordingCanvasTracks: MediaStreamTrack[] = [];
  private recordingStopCallback: ((blob: Blob, ext: string) => void) | null = null;
  private recordingErrorCallback: ((reason: string) => void) | null = null;
  private recordingStartedAt = 0;
  private recordingStopRequested = false;
  private recordingFailed = false;
  private recordingRetriedVideoOnly = false;
  private recordingActive = false;
  private recordingSavedDpr = 1;
  private recordingSavedObjectFit = '';
  private recordingSavedStyleW = '';
  private recordingSavedStyleH = '';

  // Mobile Touch Controls State
  private touchAnalogX = 0;
  private touchAnalogY = 0;
  private touchJumpHeld = false;
  private touchBoostHeld = false;
  private touchCyloopHeld = false;

  // Game Progression State
  public rings = 15;
  public hp = 100;
  public maxHp = 100;
  public emeralds = 0;
  public memoryTokens = 0;
  public score = 0;
  public comboCount = 0;
  public comboTimer = 0;
  public chapterIndex = 0;
  public currentWorldZone: 'kronos' | 'ares_city' | 'combined' = 'kronos';
  public chapters: StoryChapter[] = STORY_CHAPTERS.map((c) => ({ ...c }));
  public emeraldMissions: EmeraldMission[] = createInitialEmeraldMissions();
  private activatedBeacons = new Set<string>();
  private altarCyloopDone = false;
  private titanPhase2Announced = false;
  private raceActive = false;
  private raceGateIdx = 0;
  private raceTimeLeft = 0;
  private raceCompleted = false;
  private rescuedKocos = 0;
  private activatedObelisks = 0;
  private defeatedPatrolSet = new Set<string>();
  private quality: GraphicsQuality = 'high';
  private rtxEnabled = true;
  private aaMode: AntiAliasingMode = 'fxaa';
  private fogQualityMul = 1.0;
  private lastShadowsOn = true;
  private rtxRaysGroup: THREE.Group | null = null;
  private rtxRayMat: THREE.ShaderMaterial | null = null;
  private paused = true;
  private isTitleMusic = true;
  private boostIntensity = 0;
  private sageComm: HudSnapshot['sageComm'] = null;
  private sageCommTimer = 0;
  private triggeredComms = new Set<string>();
  private npcGreetCooldowns = new Map<string, number>();
  private sageRelocated = false;
  private cutsceneActive = false;
  private cutsceneElapsed = 0;
  private lastCutsceneEmit = -1;
  private cutsceneActorsGroup: THREE.Group | null = null;
  private tornadoRig: TornadoPlaneRig | null = null;
  private cutsceneWyvern: THREE.Group | null = null;
  private cutsceneSage: THREE.Group | null = null;
  private introSageMesh: THREE.Group | null = null;
  private cutsceneLaserTriggered = false;
  private cutsceneVfxAccum = 0;
  private cutsceneStreamAccum = 0;
  private cutsceneExplodeStage = 0;
  private cutsceneToAresCity = false;
  private cutsceneCitySwapped = false;
  private cutsceneEndingFinale = false;
  private endingCutsceneTriggered = false;
  private tailsRescued = false;
  private rescueTeleportQueued = false;
  private cutsceneVisualTime = 0;
  private cutsceneHoldElapsed = 0;
  private classicGreenHillBackdrop: { group: THREE.Group; dispose: () => void } | null = null;
  private cutsceneBurstLight: THREE.PointLight | null = null;
  private cutsceneChargeOrb: THREE.Mesh | null = null;
  private cutsceneHeroAura: THREE.Mesh | null = null;
  private cutsceneMissiles: THREE.Mesh[] = [];
  private cutsceneSpeedLines: THREE.Mesh[] = [];
  private comicActive = false;
  private comicMode: 'prologue' | 'epilogue' = 'prologue';
  private comicPanelIdx = 0;
  private comicPanelTime = 0;
  private comicGroup: THREE.Group | null = null;
  private comicPlaneRig: TornadoPlaneRig | null = null;
  private comicPortalGroup: THREE.Group | null = null;
  private comicBurstGroup: THREE.Group | null = null;
  private comicBurstShield: THREE.Mesh | null = null;
  private comicBurstEmeralds: THREE.Mesh[] = [];
  private comicBurstBeams: THREE.Mesh[] = [];
  private comicSageHolo: THREE.Group | null = null;
  private comicTitanGroup: THREE.Group | null = null;
  private comicTitanRings: THREE.Mesh[] = [];
  private comicSuperGroup: THREE.Group | null = null;
  private comicSuperAura: THREE.Mesh | null = null;
  private comicSuperEmeralds: THREE.Mesh[] = [];
  private comicSuperFloorRing: THREE.Mesh | null = null;
  private comicSpeedLines: THREE.Mesh[] = [];
  private comicSavedPos = new THREE.Vector3();
  private comicSavedYaw = 0;
  private comicSavedVisible = true;
  private comicSavedFov = 58;
  private comicSavedPaused = true;
  private comicSavedTitleMusic = true;
  private disposed = false;

  // Multiplayer & Character Customization State
  private mpClient!: MultiplayerClient;
  private multiplayerActive = false;
  private mpConnected = false;
  private mpRoomId = 'OPEN-WORLD-1';
  private mpSelfId: string | null = null;
  private activeCharacterId: PlayableCharacterId = 'sonic';
  private activeCustom: CharacterCustomization = createDefaultCustomization('sonic', 'Игрок');
  private previewLobbyMode = false;
  private previewYaw = 0.28;
  private prevPreviewYaw = 0.28;
  private prevHeroYaw = 0;
  private mpChatLog: MultiplayerChatMessage[] = [];
  private remotePlayers = new Map<string, RemotePlayerVisual>();

  // 2+ Player Classic Cyber Stage Speedrun Race State
  private cyberRaceState: CyberRaceLobbyState = {
    status: 'idle',
    stageId: 'portal_1_1',
    stageCode: '1-1',
    stageTitle: 'Green Hill · 3D',
    hostId: null,
    countdown: 0,
    participants: [],
  };

  // Floating Sky Fighting Arena ("Небесный Колизей") State
  private skyBrawlHp = 100;
  private readonly skyBrawlMaxHp = 100;
  private skyBrawlKills = 0;
  private skyBrawlDeaths = 0;
  private skyBrawlMode: 'pvp' | 'bot' = 'pvp';
  private skyBrawlRoundTime = 180;
  private skyBrawlKillsMap: Record<string, number> = {};
  private skyBrawlLastAttackerId: string | null = null;
  private skyBrawlLastAttackerAt = 0;
  private skyBrawlLastKoText: string | null = null;
  private skyBrawlLastKoUntil = 0;
  private skyBrawlHitCooldown = 0;
  private meleeAnimTimer = 0;
  private meleeAnimDuration = 0.54;
  private meleeAnimKind: 'punch_r' | 'punch_l' | 'kick' = 'punch_r';
  private meleeComboStep = 0;
  private meleeAnimSparkFired = false;
  private ringMagnetMult = 1;
  private attackDamageMult = 1;
  private skyBrawlBots: Array<{
    id: string;
    name: string;
    characterId: PlayableCharacterId;
    rig: HeroRig;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    yaw: number;
    hp: number;
    maxHp: number;
    stunTimer: number;
    attackCooldown: number;
    hitFlash: number;
    swingTimer: number;
    swingKind: 'punch_r' | 'punch_l' | 'kick';
    runPhase: number;
  }> = [];

  // Scattered Sonic Rings (authentic bouncing ring-loss physics!)
  private scatteredRings: Array<{
    mesh: THREE.Mesh;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
    pickupDelay: number;
    rotSpeed: number;
  }> = [];
  private scatteredRingGeo = new THREE.TorusGeometry(0.56, 0.14, 8, 18);
  private scatteredRingMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    metalness: 0.85,
    roughness: 0.18,
  });

  // Classic Sonic Zero-Ring Death Animation State
  private playerDeathState: {
    active: boolean;
    timer: number;
    reason: string;
    velY: number;
    hitStop: number;
  } | null = null;

  // Roaming Multiplayer World Boss State
  private worldBossSync: WorldBossSyncPayload | null = null;
  private worldBossRig: WorldBossRig | null = null;
  private worldBossTargetPos = new THREE.Vector3();
  private worldBossWalkPhase = 0;
  private worldBossStepSign = 1;
  private gpBossHome = { x: 0, z: 0 };
  private gpBossPatrolAngle = 0;
  private gpBossSyncTimer = 0;
  private worldBossAttackState: 'idle' | 'stomp' | 'laser' = 'idle';
  private worldBossAttackTimer = 0;
  private worldBossHitFlash = 0;
  private worldBossLocalHitCooldown = 0;
  private gpNextBossSpawnAt = 0;
  private bossShockwaveFired = false;
  private lastWinnerBannerUntil = 0;
  private lastWinnerBannerBoss: WorldBossSyncPayload | null = null;

  // Dynamic Open-World Events
  private activeWorldEvents: Array<{
    id: string;
    kind: WorldEventKind;
    title: string;
    description: string;
    center: THREE.Vector3;
    timeLeft: number;
    progress: number;
    target: number;
    completed: boolean;
    rewardLabel?: string;
    group: THREE.Group;
    beaconMesh: THREE.Mesh;
    nodes: Array<{
      id: string;
      pos: THREE.Vector3;
      mesh: THREE.Object3D;
      collected: boolean;
      hp: number;
      hitCooldown: number;
    }>;
  }> = [];
  private worldEventCounter = 0;
  private worldEventSpawnTimer = 1.2;

  // Callbacks to React
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onDialogueTrigger: (lines: DialogueEntry[]) => void;
  private onToast: (msg: string) => void;
  private onVictory: () => void;
  private onCyberStageClear?: (result: CyberClearResult) => void;
  private onCyberRaceLaunch?: () => void;
  private onCutsceneUpdate?: (snap: CutsceneSnapshot) => void;
  private onCutsceneFinish?: () => void;
  private onActivityReward?: (reward: WorldActivityReward, activityId: WorldEventKind, title: string) => void;
  private onProgressMilestone?: () => void;

  // Loop & timing
  private lastTime = 0;
  private frameId = 0;
  private elapsed = 0;
  private runPhase = 0;
  private hudTimer = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private adaptiveScale = 1.0;
  private cachedTitanWorldRef: WorldData | null = null;
  private cachedTitanEnemy: EnemyEntity | null = null;

  constructor(
    container: HTMLElement,
    initialQuality: GraphicsQuality,
    callbacks: {
      onHudUpdate: (hud: HudSnapshot) => void;
      onDialogueTrigger: (lines: DialogueEntry[]) => void;
      onToast: (msg: string) => void;
      onVictory: () => void;
      onCyberStageClear?: (result: CyberClearResult) => void;
      onCyberRaceLaunch?: () => void;
      onCutsceneUpdate?: (snap: CutsceneSnapshot) => void;
      onCutsceneFinish?: () => void;
      onActivityReward?: (reward: WorldActivityReward, activityId: WorldEventKind, title: string) => void;
      onProgressMilestone?: () => void;
    },
    initialGraphics?: Partial<GraphicsSettings>
  ) {
    this.container = container;
    this.quality = normalizeGraphicsQuality(initialGraphics?.quality ?? initialQuality);
    this.rtxEnabled = initialGraphics?.rtxEnabled ?? (this.isMobile ? false : true);
    this.aaMode = initialGraphics?.aaMode ?? 'fxaa';
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onDialogueTrigger = callbacks.onDialogueTrigger;
    this.onToast = callbacks.onToast;
    this.onVictory = callbacks.onVictory;
    this.onCyberStageClear = callbacks.onCyberStageClear;
    this.onCyberRaceLaunch = callbacks.onCyberRaceLaunch;
    this.onCutsceneUpdate = callbacks.onCutsceneUpdate;
    this.onCutsceneFinish = callbacks.onCutsceneFinish;
    this.onActivityReward = callbacks.onActivityReward;
    this.onProgressMilestone = callbacks.onProgressMilestone;

    this.initRendererAndScene();
    this.initMultiplayerClient();
    this.bindEvents();
    this.applyGraphicsSettings({
      quality: this.quality,
      rtxEnabled: this.rtxEnabled,
      aaMode: this.aaMode,
    });

    this.tick();
  }

  private checkSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private initRendererAndScene(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.compactMode,
      powerPreference: 'high-performance',
    });
    this.isSoftwareGl = this.checkSoftwareRenderer(this.renderer.getContext());
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.rtxEnabled ? 0.89 : 0.84;
    this.renderer.setPixelRatio(
      this.isSoftwareGl || this.quality === 'low'
        ? 0.78
        : Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.75)
    );
    const initShadows = !this.isSoftwareGl && this.quality !== 'low' && (!this.isMobile || this.rtxEnabled);
    this.renderer.shadowMap.enabled = initShadows;
    this.lastShadowsOn = initShadows;
    this.renderer.shadowMap.type = this.rtxEnabled ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x3b485c, 0.00028);

    this.camera = new THREE.PerspectiveCamera(64, w / h, 0.25, 7600);

    // Mandatory Studio PMREM Environment for crisp PBR metallic reflections without ambient washout
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = this.rtxEnabled ? 0.64 : 0.36;
    pmrem.dispose();

    if (!this.isSoftwareGl) {
      this.ensureComposer(w, h);
    }

    // 3-Point Balanced Daylight-Sunset Lighting Rig
    const sunDir = new THREE.Vector3(0.58, 0.36, -0.72).normalize();
    this.hemiLight = new THREE.HemisphereLight(0x8bc4ff, 0x264038, 0.48);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffcb94, 1.28);
    this.sunLight.position.copy(sunDir).multiplyScalar(140);
    this.sunLight.castShadow = !this.isSoftwareGl && this.quality !== 'low' && (!this.isMobile || this.rtxEnabled);
    const shadowSize = this.isMobile ? 512 : this.quality === 'extreme' ? 2048 : 1024;
    this.lastShadowMapSize = shadowSize;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.radius = this.rtxEnabled ? 3.2 : 1.5;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 280;
    const d = 68;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Cool sapphire/twilight rim light
    this.rimLight = new THREE.DirectionalLight(0x529bff, 0.42);
    this.rimLight.position.set(-70, 45, 80);
    this.scene.add(this.rimLight);

    // Sky Dome (expanded for wide across-the-sea horizon & 4.5km combined world)
    this.skyMat = createSkyDomeMaterial(sunDir);
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(5200, 32, 20), this.skyMat);
    this.scene.add(this.skyDome);

    // Subtle Volumetric RTX Sun Shafts (soft non-blinding diagonal light beams)
    this.rtxRayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.0 },
        uColor: { value: new THREE.Color(0xffd299) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float edge = sin(vUv.x * 3.14159265);
          edge = pow(max(edge, 0.0), 1.85);
          float lengthFade = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.58, vUv.y);
          float streaks = 0.62 + 0.38 * sin(vUv.x * 16.0 + uTime * 0.28) * cos(vUv.x * 9.0 - uTime * 0.19);
          float alpha = edge * lengthFade * streaks * uOpacity;
          if (alpha < 0.002) discard;
          gl_FragColor = vec4(uColor * alpha, alpha);
        }
      `,
    });
    this.rtxRaysGroup = new THREE.Group();
    const beamOffsets: Array<[number, number, number, number]> = [
      [-65, 22, -135, 34],
      [18, 28, -145, 42],
      [88, 20, -128, 30],
      [-26, 26, -155, 28],
      [54, 24, -150, 26],
    ];
    const upVec = new THREE.Vector3(0, 1, 0);
    const beamQuat = new THREE.Quaternion().setFromUnitVectors(upVec, sunDir.clone().normalize());
    beamOffsets.forEach(([bx, by, bz, bw], idx) => {
      const geo = new THREE.PlaneGeometry(bw, 175);
      const beam = new THREE.Mesh(geo, this.rtxRayMat!);
      beam.position.set(bx, by, bz);
      beam.quaternion.copy(beamQuat);
      beam.rotateY((idx % 2 === 0 ? 1 : -1) * 0.24);
      beam.frustumCulled = false;
      this.rtxRaysGroup!.add(beam);
    });
    this.rtxRaysGroup.visible = this.rtxEnabled;
    this.scene.add(this.rtxRaysGroup);

    // RTX Reflective Ocean (expanded horizon & subdued glare; lighter mesh grid on mobile)
    const oceanSegs = this.isMobile ? 48 : 96;
    this.oceanMat = createRtxOceanMaterial(sunDir);
    this.oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(9600, 9600, oceanSegs, oceanSegs), this.oceanMat);
    this.oceanMesh.rotation.x = -Math.PI / 2;
    this.oceanMesh.position.y = -0.35;
    this.scene.add(this.oceanMesh);

    // Procedural Textures & Island World (4K Ultra-HD capable, compact VRAM on mobile)
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const maxTexSize = Math.min(4096, this.renderer.capabilities.maxTextureSize || 2048);
    this.textures = createProceduralTextures(maxAniso, maxTexSize, this.isSoftwareGl, this.compactMode);
    this.terrainMat = createIslandTerrainMaterial(this.textures.grassAlbedo, this.textures.grassNormal);
    this.world = buildKronosWorld(this.scene, this.textures, this.terrainMat, this.compactMode);
    this.updateOceanDepthMap('kronos');
    this.physics.setTerrainSamplers(
      false,
      (x, z, curY, prevY) => this.sampleWorldGroundHeight(x, z, curY, prevY),
      (x, z, t) => this.sampleWorldGroundNormal(x, z, t)
    );
    this.physics.resetPosition(0, 48, Math.PI - 0.24);
    this.physics.position.y = renderedGroundHeightAt(0, 48) + 0.52;

    // Hero Articulated Model + Contact Shadow
    this.hero = createHeroModel(this.textures);
    this.hero.root.position.copy(this.physics.position);
    this.scene.add(this.hero.root);

    // Floating Golden Pollen / Starlight Atmospheric Particles across island
    const particleCount = this.isMobile ? 650 : 2200;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const a = i * 2.39996;
      const r = 14 + Math.sqrt((i * 193) % 1050000);
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;
      pPositions[i * 3] = px;
      pPositions[i * 3 + 1] = Math.max(2, groundHeightAt(px, pz)) + 1.5 + (i % 18);
      pPositions[i * 3 + 2] = pz;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xfde68a,
      size: 0.28,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.ambientParticles = new THREE.Points(pGeo, pMat);
    this.scene.add(this.ambientParticles);

    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.7),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.contactShadow);

    // Cyloop Ground Trail Line (preallocated buffer — zero per-frame GC/GPU allocations)
    const cyGeo = new THREE.BufferGeometry();
    const cyPos = new THREE.BufferAttribute(new Float32Array(256 * 3), 3);
    cyPos.setUsage(THREE.DynamicDrawUsage);
    cyGeo.setAttribute('position', cyPos);
    cyGeo.setDrawRange(0, 0);
    this.cyloopLine = new THREE.Line(
      cyGeo,
      new THREE.LineBasicMaterial({ color: 0x00f2ff, transparent: true, opacity: 0.95 })
    );
    this.cyloopLine.frustumCulled = false;
    this.scene.add(this.cyloopLine);

    // Boost Speed Ribbon Line (preallocated buffer — zero per-frame GC/GPU allocations)
    const boostGeo = new THREE.BufferGeometry();
    const boostPos = new THREE.BufferAttribute(new Float32Array(40 * 3), 3);
    boostPos.setUsage(THREE.DynamicDrawUsage);
    boostGeo.setAttribute('position', boostPos);
    boostGeo.setDrawRange(0, 0);
    this.boostTrailLine = new THREE.Line(
      boostGeo,
      new THREE.LineBasicMaterial({ color: 0x22e8ff, transparent: true, opacity: 0.8 })
    );
    this.boostTrailLine.frustumCulled = false;
    this.scene.add(this.boostTrailLine);

    this.initRainEmitters();
    this.initVfxPool();
  }

  private initRainEmitters(): void {
    const dropCount = this.isMobile ? 280 : 720;
    this.rainPositions = new Float32Array(dropCount * 6);
    for (let i = 0; i < dropCount; i++) {
      const rx = (Math.random() - 0.5) * 85;
      const ry = Math.random() * 44;
      const rz = (Math.random() - 0.5) * 85;
      this.rainPositions[i * 6] = rx;
      this.rainPositions[i * 6 + 1] = ry;
      this.rainPositions[i * 6 + 2] = rz;
      this.rainPositions[i * 6 + 3] = rx - 0.35;
      this.rainPositions[i * 6 + 4] = ry - 2.25;
      this.rainPositions[i * 6 + 5] = rz - 0.18;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xa5d8ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);
  }

  public setWeather(w: WeatherType, announce = true): void {
    this.weather = w;
    this.weatherTimer = 0;
    if (announce && !this.activeCyberStage) {
      const names: Record<WeatherType, string> = {
        clear: 'Погода: Золотой закат',
        cloudy: 'Погода: Туманные облака',
        rain: 'Погода: Штормовой дождь',
        starfall: 'Погода: Звездопад Starfall',
      };
      this.onToast(names[w]);
    }
  }

  public cycleWeather(): void {
    const order: WeatherType[] = ['clear', 'cloudy', 'rain', 'starfall'];
    const idx = (order.indexOf(this.weather) + 1) % order.length;
    this.setWeather(order[idx], true);
  }

  private updateWeatherSystem(dt: number): void {
    const inCyber = Boolean(this.activeCyberStage);
    const inClassicGreenHill = Boolean(this.classicGreenHillBackdrop);

    if (inCyber || inClassicGreenHill) {
      this.rainLines.visible = false;
      for (let i = this.starfallMeteors.length - 1; i >= 0; i--) {
        const m = this.starfallMeteors[i];
        this.scene.remove(m.mesh);
        m.mesh.geometry.dispose();
        (m.mesh.material as THREE.Material).dispose();
        this.starfallMeteors.splice(i, 1);
      }
      this.skyMat.uniforms.uOvercast.value = 0;
      this.skyMat.uniforms.uNight.value = 0;
      this.skyMat.uniforms.uLightning.value = 0;
      this.skyMat.uniforms.uCityMode.value = 0;
      this.oceanMat.uniforms.uOvercast.value = 0;
      this.oceanMat.uniforms.uNight.value = 0;
      this.oceanMat.uniforms.uStormChop.value = 0;
      if (inClassicGreenHill) {
        this.oceanMat.uniforms.uFogColor.value.setHex(0xf2c994);
        this.sunLight.color.setRGB(1.0, 0.88, 0.7);
        this.sunLight.intensity = 1.32;
        this.hemiLight.color.setRGB(0.68, 0.85, 1.0);
        this.hemiLight.groundColor.setRGB(0.24, 0.42, 0.22);
        this.hemiLight.intensity = 0.62;
        this.rimLight.color.setRGB(0.62, 0.84, 1.0);
        this.rimLight.intensity = 0.45;
        if (this.rtxRaysGroup) this.rtxRaysGroup.visible = false;
      }
      soundEngine.setWeather(this.weather, 0, true);
      return;
    }

    // Automatic atmospheric weather progression every ~48 seconds while exploring Kronos Island
    if (!this.paused) {
      this.weatherTimer += dt;
      if (this.weatherTimer >= 48) {
        this.weatherTimer = 0;
        const order: WeatherType[] = ['clear', 'cloudy', 'rain', 'starfall'];
        const next = order[(order.indexOf(this.weather) + 1) % order.length];
        this.setWeather(next, true);
      }
    }

    const targetOvercast = this.weather === 'rain' ? 1.0 : this.weather === 'cloudy' ? 0.72 : 0.0;
    const targetNight = this.weather === 'starfall' ? 1.0 : 0.0;
    const targetRain = this.weather === 'rain' ? 1.0 : 0.0;
    const targetStarfall = this.weather === 'starfall' ? 1.0 : 0.0;
    const targetWind = this.weather === 'rain' ? 2.25 : this.weather === 'cloudy' ? 1.45 : 1.0;

    const blendRate = 0.65;
    this.weatherBlend.overcast = THREE.MathUtils.damp(this.weatherBlend.overcast, targetOvercast, blendRate, dt);
    this.weatherBlend.night = THREE.MathUtils.damp(this.weatherBlend.night, targetNight, blendRate, dt);
    this.weatherBlend.rain = THREE.MathUtils.damp(this.weatherBlend.rain, targetRain, blendRate * 1.4, dt);
    this.weatherBlend.starfall = THREE.MathUtils.damp(this.weatherBlend.starfall, targetStarfall, blendRate, dt);
    this.weatherBlend.wind = THREE.MathUtils.damp(this.weatherBlend.wind, targetWind, blendRate, dt);

    // Distant storm lightning flashes during rain
    if (this.weather === 'rain' && !this.paused) {
      this.nextLightningIn -= dt;
      if (this.nextLightningIn <= 0) {
        this.lightningFlash = 1.0;
        this.nextLightningIn = 6.5 + Math.random() * 9.0;
        soundEngine.playThunder();
      }
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);

    const ov = this.weatherBlend.overcast;
    const nt = this.weatherBlend.night;
    const isCyberCity = this.getCityBlendFactor();

    // Sky & Ocean shader atmosphere
    this.skyMat.uniforms.uOvercast.value = ov;
    this.skyMat.uniforms.uNight.value = nt;
    this.skyMat.uniforms.uLightning.value = this.lightningFlash;
    this.skyMat.uniforms.uCityMode.value = isCyberCity;

    this.oceanMat.uniforms.uOvercast.value = ov;
    this.oceanMat.uniforms.uNight.value = Math.max(nt, isCyberCity * 0.55);
    this.oceanMat.uniforms.uStormChop.value = this.weatherBlend.rain;

    // Fog color & density calibrated in Linear space to blend naturally with ACES OutputPass
    const fogKronosR = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.15, 0.06, ov), 0.014, nt);
    const fogKronosG = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.19, 0.08, ov), 0.032, nt);
    const fogKronosB = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.28, 0.125, ov), 0.082, nt);
    const fogR = THREE.MathUtils.lerp(fogKronosR, 0.075, isCyberCity * (1.0 - nt * 0.5));
    const fogG = THREE.MathUtils.lerp(fogKronosG, 0.034, isCyberCity * (1.0 - nt * 0.5));
    const fogB = THREE.MathUtils.lerp(fogKronosB, 0.125, isCyberCity * (1.0 - nt * 0.5));
    const fogDensity =
      ((isCyberCity > 0.5 ? 0.00042 : 0.00028) + ov * 0.00075 + nt * 0.0002) * this.fogQualityMul;
    if (!(this.scene.fog instanceof THREE.FogExp2)) {
      this.scene.fog = new THREE.FogExp2(0x3b485c, fogDensity);
    }
    this.scene.fog.color.setRGB(
      fogR + this.lightningFlash * 0.18,
      fogG + this.lightningFlash * 0.22,
      fogB + this.lightningFlash * 0.28
    );
    this.scene.fog.density = fogDensity;
    this.oceanMat.uniforms.uFogColor.value.copy(this.scene.fog.color);

    // Subtle RTX volumetric rays in sky dome + diagonal sun shafts
    const rayQualityScale =
      this.quality === 'extreme' ? 1.0 : this.quality === 'high' ? 0.8 : this.quality === 'medium' ? 0.58 : 0.35;
    const sunVisForRays = (1.0 - ov * 0.86) * (1.0 - nt * 0.82) * (1.0 - isCyberCity * 0.42);
    this.skyMat.uniforms.uRtxRays.value = this.rtxEnabled ? rayQualityScale : 0.0;
    if (this.rtxRaysGroup && this.rtxRayMat) {
      const showRays = this.rtxEnabled && !inCyber && sunVisForRays > 0.06;
      this.rtxRaysGroup.visible = showRays;
      if (showRays) {
        this.rtxRayMat.uniforms.uTime.value = this.elapsed;
        this.rtxRayMat.uniforms.uOpacity.value = 0.095 * rayQualityScale * sunVisForRays;
        this.rtxRayMat.uniforms.uColor.value.setRGB(
          THREE.MathUtils.lerp(1.0, 0.86, isCyberCity),
          THREE.MathUtils.lerp(0.80, 0.48, isCyberCity),
          THREE.MathUtils.lerp(0.54, 0.78, isCyberCity)
        );
      }
    }

    // Directional Sun / Cyber-Twilight & Hemisphere Lights (balanced non-blinding RTX)
    const sunKronosR = THREE.MathUtils.lerp(THREE.MathUtils.lerp(1.0, 0.56, ov), 0.42, nt);
    const sunKronosG = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.80, 0.65, ov), 0.64, nt);
    const sunKronosB = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.58, 0.78, ov), 1.0, nt);
    this.sunLight.color.setRGB(
      THREE.MathUtils.lerp(sunKronosR, 0.58, isCyberCity),
      THREE.MathUtils.lerp(sunKronosG, 0.76, isCyberCity),
      THREE.MathUtils.lerp(sunKronosB, 1.0, isCyberCity)
    );
    const rtxMul = this.rtxEnabled ? 1.03 : 0.84;
    const kronosIntensity = THREE.MathUtils.lerp(THREE.MathUtils.lerp(1.18, 0.52, ov), 0.58, nt);
    this.sunLight.intensity =
      (THREE.MathUtils.lerp(kronosIntensity, 0.78, isCyberCity) + this.lightningFlash * 1.25) * rtxMul;

    this.hemiLight.color.setRGB(
      THREE.MathUtils.lerp(THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.55, 0.36, ov), 0.22, nt), 0.30, isCyberCity),
      THREE.MathUtils.lerp(THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.76, 0.46, ov), 0.38, nt), 0.24, isCyberCity),
      THREE.MathUtils.lerp(THREE.MathUtils.lerp(THREE.MathUtils.lerp(1.0, 0.60, ov), 0.72, nt), 0.66, isCyberCity)
    );
    this.hemiLight.groundColor.setRGB(
      THREE.MathUtils.lerp(0.14, 0.08, isCyberCity),
      THREE.MathUtils.lerp(0.24, 0.14, isCyberCity),
      THREE.MathUtils.lerp(0.21, 0.24, isCyberCity)
    );
    this.hemiLight.intensity =
      (THREE.MathUtils.lerp(THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.46, 0.36, ov), 0.32, nt), 0.38, isCyberCity) +
        this.lightningFlash * 0.35) * (this.rtxEnabled ? 0.90 : 0.88);

    this.rimLight.color.setRGB(
      THREE.MathUtils.lerp(0.32, 1.0, isCyberCity),
      THREE.MathUtils.lerp(0.60, 0.16, isCyberCity),
      THREE.MathUtils.lerp(1.0, 0.62, isCyberCity)
    );
    this.rimLight.intensity =
      THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.40, 0.68, nt), 0.84, isCyberCity) *
      (this.rtxEnabled ? 1.12 : 0.56);

    // Atmospheric particles (Golden pollen -> Starfall glow -> Cyberpunk neon embers)
    if (this.ambientParticles) {
      this.ambientParticles.visible = this.quality !== 'low';
      const pMat = this.ambientParticles.material as THREE.PointsMaterial;
      pMat.color.setRGB(
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.99, 0.38, nt), 0.15, isCyberCity),
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.90, 0.92, nt), 0.94, isCyberCity),
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.54, 1.0, nt), 1.0, isCyberCity)
      );
      const qParticle = this.quality === 'extreme' ? 1.0 : this.quality === 'high' ? 0.85 : 0.45;
      pMat.opacity =
        Math.max(0.06, (0.46 - this.weatherBlend.rain * 0.38) + Math.max(nt, isCyberCity * 0.65) * 0.32) * qParticle;
    }

    // Rain streak updates around camera/player
    if (this.weatherBlend.rain > 0.04) {
      this.rainLines.visible = true;
      (this.rainLines.material as THREE.LineBasicMaterial).opacity = this.weatherBlend.rain * 0.42;
      const cx = this.camera.position.x;
      const cy = this.camera.position.y;
      const cz = this.camera.position.z;
      const fallY = 44 * dt;
      const driftX = -7.5 * dt;
      const driftZ = -3.8 * dt;
      const posAttr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < this.rainPositions.length; i += 6) {
        let x = this.rainPositions[i] + driftX;
        let y = this.rainPositions[i + 1] - fallY;
        let z = this.rainPositions[i + 2] + driftZ;

        if (y < cy - 12) y += 44;
        if (x < cx - 42) x += 84;
        if (x > cx + 42) x -= 84;
        if (z < cz - 42) z += 84;
        if (z > cz + 42) z -= 84;

        this.rainPositions[i] = x;
        this.rainPositions[i + 1] = y;
        this.rainPositions[i + 2] = z;
        this.rainPositions[i + 3] = x - 0.38;
        this.rainPositions[i + 4] = y - 2.35;
        this.rainPositions[i + 5] = z - 0.18;
      }
      posAttr.needsUpdate = true;
    } else {
      this.rainLines.visible = false;
    }

    // Starfall Shooting Meteors streaking across the night sky
    if (this.weatherBlend.starfall > 0.25 && !this.paused) {
      this.nextMeteorIn -= dt;
      if (this.nextMeteorIn <= 0 && this.starfallMeteors.length < 10) {
        this.nextMeteorIn = 0.45 + Math.random() * 0.85;
        const isGold = Math.random() > 0.55;
        const mGeo = new THREE.ConeGeometry(0.32, 7.5, 5);
        mGeo.rotateX(Math.PI / 2);
        const mMat = new THREE.MeshBasicMaterial({
          color: isGold ? 0xfde047 : 0x38bdf8,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(mGeo, mMat);
        const startX = this.physics.position.x + (Math.random() - 0.5) * 420;
        const startY = 92 + Math.random() * 65;
        const startZ = this.physics.position.z + (Math.random() - 0.5) * 420;
        mesh.position.set(startX, startY, startZ);
        const vx = -38 - Math.random() * 26;
        const vy = -44 - Math.random() * 24;
        const vz = 22 + Math.random() * 22;
        mesh.lookAt(startX + vx, startY + vy, startZ + vz);
        this.scene.add(mesh);
        this.starfallMeteors.push({ mesh, vx, vy, vz, life: 0, maxLife: 1.55 });
      }
    }
    for (let i = this.starfallMeteors.length - 1; i >= 0; i--) {
      const m = this.starfallMeteors[i];
      m.life += dt;
      m.mesh.position.x += m.vx * dt;
      m.mesh.position.y += m.vy * dt;
      m.mesh.position.z += m.vz * dt;
      const t = m.life / m.maxLife;
      (m.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.95);
      if (m.life >= m.maxLife) {
        this.scene.remove(m.mesh);
        m.mesh.geometry.dispose();
        (m.mesh.material as THREE.Material).dispose();
        this.starfallMeteors.splice(i, 1);
      }
    }

    soundEngine.setWeather(this.weather, this.paused ? 0 : this.weatherBlend.rain, false);
  }

  private initVfxPool(): void {
    const capacity = 220;
    const vfxGeo = new THREE.OctahedronGeometry(0.14, 0);
    const vfxMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.vfxMesh = new THREE.InstancedMesh(vfxGeo, vfxMat, capacity);
    this.vfxMesh.frustumCulled = false;
    this.vfxMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    _vfxDummy.scale.setScalar(0);
    _vfxDummy.updateMatrix();
    _vfxCol.setHex(0x22e8ff);

    this.vfxPool = [];
    for (let i = 0; i < capacity; i++) {
      this.vfxPool.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        maxAge: 0.4,
        size: 1,
        color: new THREE.Color(0x22e8ff),
      });
      this.vfxMesh.setMatrixAt(i, _vfxDummy.matrix);
      this.vfxMesh.setColorAt(i, _vfxCol);
    }
    this.vfxMesh.instanceMatrix.needsUpdate = true;
    if (this.vfxMesh.instanceColor) this.vfxMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.vfxMesh);
  }

  private spawnVfx(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    size = 1.0,
    maxAge = 0.42
  ): void {
    const slot = this.vfxPool[this.vfxCursor];
    this.vfxCursor = (this.vfxCursor + 1) % this.vfxPool.length;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.size = size;
    slot.color.setHex(colorHex);
    this.vfxMesh.setColorAt((this.vfxCursor + this.vfxPool.length - 1) % this.vfxPool.length, slot.color);
    if (this.vfxMesh.instanceColor) this.vfxMesh.instanceColor.needsUpdate = true;
  }

  private spawnVfxBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    speed = 8,
    size = 1.15
  ): void {
    const budget = this.isMobile
      ? Math.max(2, Math.round(count * (this.quality === 'low' ? 0.35 : 0.55)))
      : this.quality === 'low'
      ? Math.max(3, Math.round(count * 0.55))
      : count;
    for (let i = 0; i < budget; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.spawnVfx(
        x + (Math.random() - 0.5) * 0.4,
        y + Math.random() * 0.4,
        z + (Math.random() - 0.5) * 0.4,
        Math.cos(a) * spd,
        2.5 + Math.random() * speed * 0.7,
        Math.sin(a) * spd,
        colorHex,
        size * (0.7 + Math.random() * 0.6),
        0.3 + Math.random() * 0.25
      );
    }
  }

  private updateVfxPool(dt: number): void {
    let anyUpdated = false;
    for (let i = 0; i < this.vfxPool.length; i++) {
      const p = this.vfxPool[i];
      if (!p.active) continue;
      anyUpdated = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        _vfxDummy.scale.setScalar(0);
        _vfxDummy.updateMatrix();
        this.vfxMesh.setMatrixAt(i, _vfxDummy.matrix);
        continue;
      }
      p.vy -= 11 * dt;
      const damp = Math.exp(-2.8 * dt);
      p.vx *= damp;
      p.vz *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const t = p.age / p.maxAge;
      const sc = p.size * (1 - t * t);
      _vfxDummy.position.set(p.x, p.y, p.z);
      _vfxDummy.rotation.set(p.age * 8, p.age * 6, 0);
      _vfxDummy.scale.setScalar(sc);
      _vfxDummy.updateMatrix();
      this.vfxMesh.setMatrixAt(i, _vfxDummy.matrix);
    }
    if (anyUpdated) {
      this.vfxMesh.instanceMatrix.needsUpdate = true;
    }
  }

  public setPaused(paused: boolean, isTitle = false): void {
    this.paused = paused;
    this.isTitleMusic = isTitle;
    if (paused) {
      this.isDraggingCam = false;
      this.keys.clear();
      this.boostIntensity = 0;
      soundEngine.setHypersonicState(0);
      if (document.pointerLockElement === this.renderer.domElement) {
        this.lastPointerLockExitAt = performance.now();
        document.exitPointerLock?.();
      }
    }
  }

  public setPhotoMode(active: boolean, onDistChange?: (dist: number) => void): { fov: number; roll: number; dist: number; panY: number } {
    this.photoDistCallback = active ? onDistChange ?? null : null;
    if (active) {
      if (!this.photoMode) {
        this.photoSavedFov = this.camera.fov;
      }
      this.photoMode = true;
      this.setPaused(true, false);
      this.photoDragging = false;
      this.photoPinchDist = 0;
      this.photoKeys.clear();
      this.photoTarget.set(this.physics.position.x, this.physics.position.y + 1.45, this.physics.position.z);
      this.photoYaw = this.cameraYaw;
      this.photoPitch = THREE.MathUtils.clamp(this.cameraPitch, -0.35, 1.15);
      this.photoDist = THREE.MathUtils.clamp(this.cameraDist, 2.8, 26);
      this.photoPanY = 0;
      this.photoFov = Math.round(THREE.MathUtils.clamp(this.camera.fov, 35, 95));
      this.photoRoll = 0;
      return { fov: this.photoFov, roll: this.photoRoll, dist: this.photoDist, panY: this.photoPanY };
    }
    this.photoMode = false;
    this.photoDragging = false;
    this.photoPinchDist = 0;
    this.photoKeys.clear();
    this.camera.fov = this.photoSavedFov;
    this.camera.rotation.z = 0;
    this.camera.updateProjectionMatrix();
    this.setPaused(false, false);
    return { fov: this.photoSavedFov, roll: 0, dist: this.cameraDist, panY: 0 };
  }

  public updatePhotoCamera(patch: Partial<{ fov: number; roll: number; dist: number; panY: number }>): void {
    if (patch.fov !== undefined) this.photoFov = THREE.MathUtils.clamp(patch.fov, 35, 95);
    if (patch.roll !== undefined) this.photoRoll = THREE.MathUtils.clamp(patch.roll, -25, 25);
    if (patch.dist !== undefined) this.photoDist = THREE.MathUtils.clamp(patch.dist, 2.8, 26);
    if (patch.panY !== undefined) this.photoPanY = THREE.MathUtils.clamp(patch.panY, -2, 6);
  }

  public resetPhotoCamera(): { fov: number; roll: number; dist: number; panY: number } {
    this.photoTarget.set(this.physics.position.x, this.physics.position.y + 1.45, this.physics.position.z);
    this.photoYaw = this.cameraYaw;
    this.photoPitch = 0.2;
    this.photoDist = 8.5;
    this.photoPanY = 0;
    this.photoFov = 58;
    this.photoRoll = 0;
    return { fov: this.photoFov, roll: this.photoRoll, dist: this.photoDist, panY: this.photoPanY };
  }

  public captureScreenshot(targetWidth = 1920, targetHeight = 1080): string | null {
    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);
    const prevDpr = this.renderer.getPixelRatio();
    const prevAspect = this.camera.aspect;

    const width = Math.max(320, Math.round(targetWidth));
    const height = Math.max(240, Math.round(targetHeight));

    const useComposer =
      !this.isSoftwareGl &&
      Boolean(this.composer) &&
      Boolean(this.bloomPass?.enabled || this.smaaPass?.enabled || this.fxaaPass?.enabled);

    try {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(width, height, false);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();

      if (this.composer) {
        this.composer.setPixelRatio(1);
        this.composer.setSize(width, height);
      }
      if (this.bloomPass) {
        this.bloomPass.resolution.set(width, height);
      }
      if (this.smaaPass) {
        this.smaaPass.setSize(width, height);
      }
      if (this.fxaaPass) {
        this.fxaaPass.material.uniforms['resolution'].value.set(1 / width, 1 / height);
      }

      if (useComposer && this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      return this.renderer.domElement.toDataURL('image/png');
    } catch {
      return null;
    } finally {
      this.renderer.setPixelRatio(prevDpr);
      this.renderer.setSize(prevSize.x, prevSize.y, false);
      this.camera.aspect = prevAspect;
      this.camera.updateProjectionMatrix();

      const rw = Math.max(1, Math.floor(prevSize.x * prevDpr));
      const rh = Math.max(1, Math.floor(prevSize.y * prevDpr));
      if (this.composer) {
        this.composer.setPixelRatio(prevDpr);
        this.composer.setSize(prevSize.x, prevSize.y);
      }
      if (this.bloomPass) {
        const bw = this.isMobile ? Math.max(1, Math.floor(prevSize.x * 0.5)) : prevSize.x;
        const bh = this.isMobile ? Math.max(1, Math.floor(prevSize.y * 0.5)) : prevSize.y;
        this.bloomPass.resolution.set(bw, bh);
      }
      if (this.smaaPass) {
        this.smaaPass.setSize(rw, rh);
      }
      if (this.fxaaPass) {
        this.fxaaPass.material.uniforms['resolution'].value.set(1 / rw, 1 / rh);
      }

      // Restore viewport frame immediately so the player sees no resize flicker
      if (useComposer && this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }
  }

  private enterFullHdRecordingBuffer(): void {
    if (this.recordingActive) return;
    const canvas = this.renderer.domElement;
    this.recordingSavedDpr = this.renderer.getPixelRatio();
    this.recordingSavedObjectFit = canvas.style.objectFit;
    this.recordingSavedStyleW = canvas.style.width;
    this.recordingSavedStyleH = canvas.style.height;
    this.recordingActive = true;

    const width = 1920;
    const height = 1080;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.objectFit = 'contain';

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    if (this.composer) {
      this.composer.setPixelRatio(1);
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
    if (this.smaaPass) {
      this.smaaPass.setSize(width, height);
    }
    if (this.fxaaPass) {
      this.fxaaPass.material.uniforms['resolution'].value.set(1 / width, 1 / height);
    }

    // Ensure the very first recorded frame is rendered at native 1920×1080
    const useComposer =
      !this.isSoftwareGl &&
      Boolean(this.composer) &&
      Boolean(this.bloomPass?.enabled || this.smaaPass?.enabled || this.fxaaPass?.enabled);
    if (useComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private exitFullHdRecordingBuffer(): void {
    if (!this.recordingActive) return;
    this.recordingActive = false;
    const canvas = this.renderer.domElement;
    canvas.style.objectFit = this.recordingSavedObjectFit;
    canvas.style.width = this.recordingSavedStyleW;
    canvas.style.height = this.recordingSavedStyleH;
    this.renderer.setPixelRatio(this.recordingSavedDpr);
    this.onResize();
  }

  public isRecordingGameplay(): boolean {
    return Boolean(this.mediaRecorder && this.mediaRecorder.state === 'recording');
  }

  public startGameplayRecording(
    onSaved: (blob: Blob, ext: string) => void,
    onError?: (reason: string) => void
  ): boolean {
    if (this.isRecordingGameplay()) return true;
    this.recordingRetriedVideoOnly = false;
    return this.beginRecorder(true, onSaved, onError);
  }

  private beginRecorder(
    includeAudio: boolean,
    onSaved: (blob: Blob, ext: string) => void,
    onError?: (reason: string) => void
  ): boolean {
    const canvas = this.renderer.domElement;
    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      return false;
    }

    const cleanupTracks = () => {
      this.recordingCanvasTracks.forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      this.recordingCanvasTracks = [];
      this.recordingStream = null;
      this.mediaRecorder = null;
    };

    try {
      this.enterFullHdRecordingBuffer();

      const targetFps = this.isMobile ? 30 : 60;
      const videoStream = canvas.captureStream(targetFps);
      const videoTracks = videoStream.getVideoTracks().filter((t) => t.readyState === 'live');
      if (videoTracks.length === 0) {
        this.exitFullHdRecordingBuffer();
        return false;
      }
      for (const vt of videoTracks) {
        try {
          if ('contentHint' in vt) vt.contentHint = 'motion';
        } catch {
          // ignore unsupported contentHint
        }
      }

      const combinedTracks: MediaStreamTrack[] = [...videoTracks];
      let hasAudio = false;
      if (includeAudio) {
        const audioStream = soundEngine.getRecordingAudioStream();
        if (audioStream) {
          const liveAudio = audioStream.getAudioTracks().filter((t) => t.readyState === 'live');
          if (liveAudio.length > 0) {
            for (const t of liveAudio) combinedTracks.push(t);
            hasAudio = true;
          }
        }
      }

      const stream = new MediaStream(combinedTracks);
      const mimeCandidates = hasAudio
        ? [
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm',
            'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
            'video/mp4',
          ]
        : [
            'video/webm;codecs=vp9',
            'video/webm;codecs=vp8',
            'video/webm',
            'video/mp4',
          ];

      let chosenMime = '';
      for (const m of mimeCandidates) {
        if (MediaRecorder.isTypeSupported(m)) {
          chosenMime = m;
          break;
        }
      }

      const isVp9OrMp4 = chosenMime.includes('vp9') || chosenMime.includes('mp4');
      const options: MediaRecorderOptions = {
        videoBitsPerSecond: this.isMobile
          ? 12_000_000
          : isVp9OrMp4
          ? 20_000_000
          : 14_000_000,
      };
      if (hasAudio) options.audioBitsPerSecond = 192_000;
      if (chosenMime) options.mimeType = chosenMime;

      const recorder = new MediaRecorder(stream, options);
      this.recordedChunks = [];
      this.recordingMimeType = chosenMime || recorder.mimeType || 'video/webm';
      this.recordingStream = stream;
      this.recordingCanvasTracks = videoTracks;
      this.recordingStopCallback = onSaved;
      this.recordingErrorCallback = onError ?? null;
      this.recordingStartedAt = performance.now();
      this.recordingStopRequested = false;
      this.recordingFailed = false;

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data && ev.data.size > 0) {
          this.recordedChunks.push(ev.data);
        }
      };

      recorder.onerror = () => {
        this.recordingFailed = true;
      };

      recorder.onstop = () => {
        const elapsedMs = performance.now() - this.recordingStartedAt;
        const failed = this.recordingFailed;
        const userStopped = this.recordingStopRequested;
        const mime = this.recordingMimeType || 'video/webm';
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(this.recordedChunks, { type: mime });
        const cb = this.recordingStopCallback;
        const errCb = this.recordingErrorCallback;

        this.recordedChunks = [];
        this.recordingStopCallback = null;
        this.recordingErrorCallback = null;
        cleanupTracks();

        // If Chrome stopped or errored almost immediately with audio attached, retry cleanly video-only at 1080p
        if (
          !userStopped &&
          hasAudio &&
          !this.recordingRetriedVideoOnly &&
          elapsedMs < 1500
        ) {
          this.recordingRetriedVideoOnly = true;
          const ok = this.beginRecorder(false, cb ?? onSaved, errCb ?? onError);
          if (ok) return;
        }

        this.exitFullHdRecordingBuffer();

        if (failed || (!userStopped && elapsedMs < 800)) {
          errCb?.('Браузер прервал запись видео — попробуйте ещё раз');
          return;
        }

        if (cb && blob.size > 0) {
          cb(blob, ext);
        } else {
          errCb?.('Запись получилась пустой');
        }
      };

      recorder.start(1000);
      this.mediaRecorder = recorder;
      return true;
    } catch {
      cleanupTracks();
      this.recordingStopCallback = null;
      this.recordingErrorCallback = null;
      if (includeAudio && !this.recordingRetriedVideoOnly) {
        this.recordingRetriedVideoOnly = true;
        return this.beginRecorder(false, onSaved, onError);
      }
      this.exitFullHdRecordingBuffer();
      return false;
    }
  }

  public stopGameplayRecording(): void {
    this.recordingStopRequested = true;
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        if (this.mediaRecorder.state === 'recording') {
          this.mediaRecorder.requestData();
        }
      } catch {
        // ignore requestData errors
      }
      try {
        this.mediaRecorder.stop();
      } catch {
        // ignore stop errors
      }
    }
  }

  private sampleWorldGroundHeight(x: number, z: number, curY?: number, prevY?: number): number {
    if (this.currentWorldZone === 'combined') return combinedGroundHeightAt(x, z, curY, prevY);
    if (this.currentWorldZone === 'ares_city') return aresGroundHeightAt(x, z);
    const kronosY = renderedGroundHeightAt(x, z);
    const arenaY = skyArenaSurfaceHeightAt(x, z, SKY_ARENA_KRONOS_Z, curY, prevY);
    return arenaY !== null && arenaY > kronosY ? arenaY : kronosY;
  }

  private sampleWorldGroundNormal(x: number, z: number, target = new THREE.Vector3(), curY?: number): THREE.Vector3 {
    if (this.currentWorldZone === 'combined') return combinedGroundNormalAt(x, z, target, curY);
    if (this.currentWorldZone === 'ares_city') return aresGroundNormalAt(x, z, target);
    return renderedGroundNormalAt(x, z, target);
  }

  private getCityBlendFactor(): number {
    if (this.activeCyberStage || this.classicGreenHillBackdrop) return 0;
    if (this.currentWorldZone === 'ares_city') return 1.0;
    if (this.currentWorldZone === 'combined') {
      return THREE.MathUtils.smoothstep(-this.physics.position.z, 1180, 1780);
    }
    return 0.0;
  }

  private disposeObject3D(root: THREE.Object3D): void {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints || (obj as THREE.Line).isLine) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });
  }

  private createNameplateTexture(
    name: string,
    characterId: PlayableCharacterId,
    badgeColor: string,
    chatText: string
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 176;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (chatText) {
      const bubbleText = chatText.length > 36 ? `${chatText.slice(0, 35)}…` : chatText;
      ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
      const tw = Math.min(460, Math.max(140, ctx.measureText(bubbleText).width + 38));
      const bx = (512 - tw) / 2;
      ctx.fillStyle = 'rgba(8, 13, 26, 0.92)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(bx, 10, tw, 52, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bubbleText, 256, 36);
    }

    const preset = getCharacterPreset(characterId);
    const label = `${name || 'Игрок'} · ${preset.name}`;
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    const nw = Math.min(440, Math.max(150, ctx.measureText(label).width + 44));
    const nx = (512 - nw) / 2;
    ctx.fillStyle = 'rgba(6, 10, 22, 0.84)';
    ctx.strokeStyle = badgeColor || '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(nx, 88, nw, 54, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 256, 115);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private refreshRemoteNameplate(rp: RemotePlayerVisual): void {
    const preset = getCharacterPreset(rp.characterId);
    const nextTex = this.createNameplateTexture(
      rp.custom.playerName,
      rp.characterId,
      preset.badgeColor,
      rp.chatText
    );
    const mat = rp.nameSprite.material as THREE.SpriteMaterial;
    mat.map = nextTex;
    mat.needsUpdate = true;
    rp.nameTexture.dispose();
    rp.nameTexture = nextTex;
  }

  private pushRemoteSnapshot(
    rp: RemotePlayerVisual,
    st: RemotePlayerInfo['state'],
    senderTs?: number
  ): void {
    const now = performance.now();
    const dx = st.x - rp.targetPos.x;
    const dy = st.y - rp.targetPos.y;
    const dz = st.z - rp.targetPos.z;
    const isTeleport = dx * dx + dy * dy + dz * dz > 900;

    rp.previousTargetPos.copy(rp.targetPos);
    rp.previousTargetAt = rp.targetUpdatedAt || now;
    rp.targetPos.set(st.x, st.y, st.z);
    rp.targetUpdatedAt = now;
    rp.targetYaw = st.yaw;
    rp.vx = st.vx;
    rp.vy = st.vy;
    rp.vz = st.vz;
    rp.speed = st.speed;
    rp.movementState = st.movementState;
    rp.isBoosting = st.isBoosting;
    rp.isSuperForm = st.isSuperForm;
    rp.abilityActive = Boolean(st.abilityActive);
    const previousAbilityKind = rp.abilityKind;
    const nextAbilityKind = st.abilityKind || '';
    const isMeleeAttack =
      nextAbilityKind === 'punch_r' ||
      nextAbilityKind === 'punch_l' ||
      nextAbilityKind === 'kick';

    // Player State is a continuous snapshot stream: the same attack can be present
    // in several consecutive snapshots. Trigger the animation only on the transition
    // into a new melee action, never because the previous visual timer is nearly done.
    if (st.abilityActive && isMeleeAttack && nextAbilityKind !== previousAbilityKind) {
      rp.meleeSwingKind = nextAbilityKind;
      rp.meleeSwingTimer = this.meleeAnimDuration;
    }
    rp.abilityKind = nextAbilityKind;
    rp.brawlHp = typeof st.brawlHp === 'number' ? st.brawlHp : rp.brawlHp;
    rp.inSkyArena = Boolean(st.inSkyArena);

    if (isTeleport) {
      rp.currentPos.set(st.x, st.y, st.z);
      rp.currentYaw = st.yaw;
      rp.smoothSpeed = st.speed;
      rp.lastSenderTs = senderTs ?? 0;
      rp.snapshots = [
        {
          t: now,
          pos: new THREE.Vector3(st.x, st.y, st.z),
          yaw: st.yaw,
          vx: st.vx,
          vy: st.vy,
          vz: st.vz,
        },
      ];
      return;
    }

    const lastSnap = rp.snapshots[rp.snapshots.length - 1];
    let snapTime = now;
    if (lastSnap) {
      if (senderTs && senderTs > 0 && rp.lastSenderTs > 0) {
        const senderDelta = senderTs - rp.lastSenderTs;
        if (senderDelta >= 15 && senderDelta <= 1800) {
          // Pace samples by the sender's actual clock delta to absorb network packet bursts.
          snapTime = lastSnap.t + senderDelta;
        }
      }
      // Keep buffered playback clock close to wall-clock time after stalls or tab resumes.
      if (snapTime < lastSnap.t + 10) snapTime = lastSnap.t + 10;
      if (now - snapTime > 650 || snapTime - now > 650) {
        snapTime = now;
        rp.snapshots = [
          {
            t: now - 140,
            pos: rp.currentPos.clone(),
            yaw: rp.currentYaw,
            vx: rp.vx,
            vy: rp.vy,
            vz: rp.vz,
          },
        ];
      }
    }
    if (senderTs && senderTs > 0) {
      rp.lastSenderTs = senderTs;
    }

    rp.snapshots.push({
      t: snapTime,
      pos: new THREE.Vector3(st.x, st.y, st.z),
      yaw: st.yaw,
      vx: st.vx,
      vy: st.vy,
      vz: st.vz,
    });
    if (rp.snapshots.length > 14) {
      rp.snapshots.splice(0, rp.snapshots.length - 14);
    }
  }

  private upsertRemotePlayer(info: RemotePlayerInfo): void {
    if (!this.multiplayerActive || info.id === this.mpSelfId) return;
    const existing = this.remotePlayers.get(info.id);
    const st = info.state;

    if (existing) {
      const charChanged = existing.characterId !== info.characterId;
      const customChanged = JSON.stringify(existing.custom) !== JSON.stringify(info.custom);
      if (charChanged || customChanged) {
        this.scene.remove(existing.rig.root);
        this.disposeObject3D(existing.rig.root);
        const newRig = createPlayableCharacterRig(info.characterId, info.custom, this.textures);
        newRig.root.position.copy(existing.currentPos);
        newRig.root.rotation.y = existing.currentYaw;
        newRig.root.add(existing.nameSprite);
        this.scene.add(newRig.root);
        existing.rig = newRig;
        existing.characterId = info.characterId;
        existing.custom = { ...info.custom };
        this.refreshRemoteNameplate(existing);
      }
      // Do not overwrite an active smooth movement buffer with an older profile echo.
      if (performance.now() - existing.targetUpdatedAt > 450 || existing.snapshots.length === 0) {
        this.pushRemoteSnapshot(existing, st);
      }
      return;
    }

    const rig = createPlayableCharacterRig(info.characterId, info.custom, this.textures);
    rig.root.position.set(st.x, st.y, st.z);
    rig.root.rotation.y = st.yaw;

    const preset = getCharacterPreset(info.characterId);
    const tex = this.createNameplateTexture(info.custom.playerName, info.characterId, preset.badgeColor, '');
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      })
    );
    sprite.position.set(0, 2.55, 0);
    sprite.scale.set(3.8, 1.32, 1);
    rig.root.add(sprite);
    this.scene.add(rig.root);

    const now = performance.now();
    this.remotePlayers.set(info.id, {
      id: info.id,
      characterId: info.characterId,
      custom: { ...info.custom },
      rig,
      nameSprite: sprite,
      nameTexture: tex,
      chatText: '',
      chatUntil: 0,
      targetPos: new THREE.Vector3(st.x, st.y, st.z),
      previousTargetPos: new THREE.Vector3(st.x, st.y, st.z),
      currentPos: new THREE.Vector3(st.x, st.y, st.z),
      previousTargetAt: now,
      targetUpdatedAt: now,
      snapshots: [
        {
          t: now,
          pos: new THREE.Vector3(st.x, st.y, st.z),
          yaw: st.yaw,
          vx: st.vx,
          vy: st.vy,
          vz: st.vz,
        },
      ],
      lastSenderTs: 0,
      targetYaw: st.yaw,
      currentYaw: st.yaw,
      vx: st.vx,
      vy: st.vy,
      vz: st.vz,
      speed: st.speed,
      smoothSpeed: st.speed,
      movementState: st.movementState,
      isBoosting: st.isBoosting,
      isSuperForm: st.isSuperForm,
      abilityActive: Boolean(st.abilityActive),
      abilityKind: st.abilityKind || '',
      brawlHp: typeof st.brawlHp === 'number' ? st.brawlHp : 100,
      inSkyArena: Boolean(st.inSkyArena),
      runPhase: 0,
      meleeSwingTimer: 0,
      meleeSwingKind: 'punch_r',
      hitFlashTimer: 0,
    });
  }

  private removeRemotePlayer(id: string): void {
    const rp = this.remotePlayers.get(id);
    if (!rp) return;
    this.scene.remove(rp.rig.root);
    this.disposeObject3D(rp.rig.root);
    rp.nameTexture.dispose();
    (rp.nameSprite.material as THREE.SpriteMaterial).dispose();
    this.remotePlayers.delete(id);
  }

  private clearAllRemotePlayers(): void {
    for (const id of Array.from(this.remotePlayers.keys())) {
      this.removeRemotePlayer(id);
    }
  }

  private initMultiplayerClient(): void {
    this.mpClient = new MultiplayerClient({
      onConnectionChange: (connected, selfId) => {
        this.mpConnected = connected;
        this.mpSelfId = selfId;
        if (!connected && this.multiplayerActive) {
          this.onToast('Соединение потеряно — переподключение...');
        }
      },
      onError: (message) => {
        if (this.multiplayerActive) {
          this.onToast(message);
        }
      },
      onInitPlayers: (players, race, brawlKills) => {
        const incomingIds = new Set(players.map((p) => p.id));
        for (const existingId of Array.from(this.remotePlayers.keys())) {
          if (!incomingIds.has(existingId)) this.removeRemotePlayer(existingId);
        }
        for (const pl of players) {
          this.upsertRemotePlayer(pl);
        }
        if (race) this.cyberRaceState = race;
        if (brawlKills) this.skyBrawlKillsMap = brawlKills;
      },
      onPlayerJoined: (player) => {
        this.upsertRemotePlayer(player);
        this.onToast(`${player.custom.playerName} (${getCharacterPreset(player.characterId).name}) вошёл в мир`);
      },
      onPlayerUpdated: (player) => {
        this.upsertRemotePlayer(player);
      },
      onPlayerState: (id, st, senderTs) => {
        const rp = this.remotePlayers.get(id);
        if (!rp) return;
        this.pushRemoteSnapshot(rp, st, senderTs);
      },
      onPlayerLeft: (id) => {
        this.removeRemotePlayer(id);
      },
      onChat: (msg) => {
        this.mpChatLog = [...this.mpChatLog.slice(-29), msg];
        if (msg.playerId !== this.mpSelfId) {
          const rp = this.remotePlayers.get(msg.playerId);
          if (rp) {
            rp.chatText = msg.text;
            rp.chatUntil = performance.now() + 5500;
            this.refreshRemoteNameplate(rp);
          }
        }
      },
      onRingCollected: (ringIndex) => {
        if (!this.multiplayerActive || this.activeCyberStage) return;
        const r = this.world.rings[ringIndex];
        if (!r || r.collected) return;
        r.collected = true;
        r.respawnTimer = 45;
        this.spawnVfxBurst(r.position.x, r.position.y, r.position.z, 5, 0xffd700, 5, 0.75);
      },
      onWorldBossState: (boss) => {
        this.syncWorldBossFromNetwork(boss);
      },
      onWorldBossKilled: (data) => {
        this.handleWorldBossKilledEvent(data.boss, data.winnerId, data.winnerName, data.rewardIndex);
      },
      onWorldBossHitRequest: (fromId, fromName, bossId, damage) => {
        // Used in GamePush transport where the host holds authoritative boss HP & kill lock
        if (!this.mpClient.isGamePushHost()) return;
        if (!this.worldBossSync || !this.worldBossSync.alive || this.worldBossSync.id !== bossId) return;
        const clamped = Math.max(5, Math.min(220, Math.round(damage)));
        this.worldBossSync.hp = Math.max(0, this.worldBossSync.hp - clamped);
        this.worldBossSync.lastHitterName = fromName;
        if (this.worldBossSync.hp <= 0) {
          this.worldBossSync.alive = false;
          this.worldBossSync.winnerId = fromId;
          this.worldBossSync.winnerName = fromName;
          this.gpNextBossSpawnAt = performance.now() + 50000 + Math.random() * 25000;
          this.mpClient.broadcastGpBossKilled(
            { ...this.worldBossSync },
            fromId,
            fromName,
            this.worldBossSync.rewardIndex
          );
        } else {
          this.mpClient.broadcastGpBossState({ ...this.worldBossSync });
        }
      },
      onRaceState: (race) => {
        this.cyberRaceState = race;
      },
      onRaceGo: (stageId, readyIds) => {
        if (!this.multiplayerActive) return;
        if (this.mpSelfId && !readyIds.includes(this.mpSelfId)) {
          this.onToast('Гонка участников началась! Вы можете наблюдать за временем.');
          return;
        }
        this.setPaused(false, false);
        this.onCyberRaceLaunch?.();
        this.enterCyberStage(stageId);
        this.onToast('ГОНКА СТАРТОВАЛА! Добеги до Финишного Кольца первым!');
      },
      onRaceError: (message) => {
        this.onToast(message);
      },
      onBrawlHit: (hit) => {
        if (!this.multiplayerActive) return;
        const p = this.physics;
        if (!this.isPointInSkyArena(p.position)) return;
        if (p.parryTimer > 0) {
          p.parryTimer = 0;
          p.invulnTimer = 0.6;
          this.spawnShockwave(p.position, 0xff2a55, 11);
          this.spawnVfxBurst(p.position.x, p.position.y + 1.0, p.position.z, 22, 0xfbbf24, 13, 1.4);
          soundEngine.playHomingHit();
          this.onToast(`ПАРИРОВАНИЕ против ${hit.fromName}! Удар отражён!`);
          this.mpClient.sendBrawlHit(
            hit.fromId,
            Math.round(hit.damage * 1.25),
            -hit.knockX * 1.35,
            Math.max(12, hit.knockY * 1.2),
            -hit.knockZ * 1.35,
            'parry_reflect'
          );
          return;
        }

        const attacker = this.remotePlayers.get(hit.fromId);
        if (attacker) {
          attacker.meleeSwingKind =
            attacker.meleeSwingKind === 'punch_r'
              ? 'punch_l'
              : attacker.meleeSwingKind === 'punch_l'
              ? 'kick'
              : 'punch_r';
          attacker.meleeSwingTimer = this.meleeAnimDuration;
        }
        this.skyBrawlHp = Math.max(0, this.skyBrawlHp - hit.damage);
        this.skyBrawlLastAttackerId = hit.fromId;
        this.skyBrawlLastAttackerAt = performance.now();
        p.grounded = false;
        p.velocity.set(hit.knockX, Math.max(9, hit.knockY), hit.knockZ);
        p.invulnTimer = 0.38;
        this.cameraShake = Math.max(this.cameraShake, 0.45);
        soundEngine.playDamage();
        this.spawnShockwave(p.position, 0xf43f5e, 7.5);
        this.spawnVfxBurst(p.position.x, p.position.y + 1.0, p.position.z, 16, 0xf43f5e, 11, 1.25);

        if (this.skyBrawlHp <= 0) {
          this.handleLocalSkyBrawlKo(hit.fromId, hit.fromName);
        }
      },
      onBrawlScores: (data) => {
        this.skyBrawlKillsMap = data.kills || {};
        if (data.attackerId && data.attackerId === this.mpSelfId) {
          this.skyBrawlKills += 1;
          this.score += 500;
          this.rings += 10;
        }
        if (data.attackerName && data.victimName) {
          this.skyBrawlLastKoText = `${data.attackerName} выбил ${data.victimName}!`;
          this.skyBrawlLastKoUntil = performance.now() + 4500;
          this.onToast(this.skyBrawlLastKoText);
        }
      },
    });
  }

  public applyPlayableCharacter(characterId: PlayableCharacterId, custom: CharacterCustomization): void {
    this.activeCharacterId = characterId;
    this.physics.characterId = characterId;
    this.activeCustom = { ...custom };
    const wasVisible = this.hero.root.visible;
    const prevPos = this.hero.root.position.clone();
    const prevQuat = this.hero.root.quaternion.clone();

    this.scene.remove(this.hero.root);
    this.disposeObject3D(this.hero.root);

    this.hero = createPlayableCharacterRig(characterId, custom, this.textures);
    this.hero.root.visible = wasVisible;
    this.hero.root.position.copy(prevPos);
    this.hero.root.quaternion.copy(prevQuat);
    if (this.physics.isSuperForm) {
      this.hero.setSuperMode(true);
    }
    this.scene.add(this.hero.root);

    if (this.multiplayerActive) {
      this.mpClient.sendProfile(characterId, custom);
    }
  }

  public setCharacterPreviewMode(
    enabled: boolean,
    characterId?: PlayableCharacterId,
    custom?: CharacterCustomization
  ): void {
    this.previewLobbyMode = enabled;
    if (enabled) {
      this.setPaused(true, false);
      this.previewYaw = 0.28;
      this.hero.root.visible = true;
      const gy = this.sampleWorldGroundHeight(0, 48) + 0.52;
      this.physics.resetPosition(0, 48, Math.PI);
      this.physics.position.y = gy;
      this.hero.root.position.set(0, gy, 48);
      this.hero.root.rotation.set(0, Math.PI, 0);
      if (characterId && custom) {
        this.applyPlayableCharacter(characterId, custom);
      }
    }
  }

  public rotatePreviewCamera(dx: number): void {
    if (!this.previewLobbyMode) return;
    this.previewYaw += dx * 0.0085;
  }

  public enterMultiplayerMode(
    roomId: string,
    characterId: PlayableCharacterId,
    custom: CharacterCustomization
  ): void {
    if (this.activeCyberStage) {
      this.exitCyberStage(false);
    }
    this.cleanupCityCutsceneActors();
    this.cutsceneActive = false;
    this.previewLobbyMode = false;
    this.clearAllRemotePlayers();

    this.multiplayerActive = true;
    this.mpRoomId = roomId.trim().toUpperCase() || 'OPEN-WORLD-1';
    this.mpChatLog = [];

    // Rebuild combined world (Kronos + Ares City + Trans-Oceanic Hyper-Bridge + Interactive Flanks)
    if (this.currentWorldZone !== 'combined') {
      this.scene.remove(this.world.kronosGroup);
      this.world = buildCombinedMultiplayerWorld(this.scene, this.textures, this.terrainMat, this.compactMode);
      this.currentWorldZone = 'combined';
      this.cachedTitanWorldRef = null;
      this.cachedTitanEnemy = null;
      // Pre-compile combined world shaders once to eliminate first-frame stutter when turning toward Ares or flanks
      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }
    }

    this.oceanMesh.scale.set(1.55, 1.55, 1);
    this.oceanMesh.position.set(0, -0.35, -1375);
    this.updateOceanDepthMap('combined');

    this.physics.setTerrainSamplers(
      false,
      (x, z, curY, prevY) => combinedGroundHeightAt(x, z, curY, prevY),
      (x, z, t) => combinedGroundNormalAt(x, z, t, this.physics.position.y)
    );

    const startY = combinedGroundHeightAt(0, 48) + 0.52;
    this.physics.resetPosition(0, 48, Math.PI);
    this.physics.position.y = startY;
    this.physics.isSuperForm = false;
    this.physics.boostEnergy = this.physics.maxBoostEnergy;
    this.physics.boostExhausted = false;
    this.rings = Math.max(this.rings, 25);
    this.hp = 100;
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;

    this.applyPlayableCharacter(characterId, custom);
    this.hero.root.visible = true;
    this.setPaused(false, false);

    this.mpClient.connect(this.mpRoomId, characterId, custom, {
      x: this.physics.position.x,
      y: this.physics.position.y,
      z: this.physics.position.z,
      yaw: this.physics.facingYaw,
      vx: 0,
      vy: 0,
      vz: 0,
      speed: 0,
      movementState: 'idle',
      isBoosting: false,
      isSuperForm: false,
      abilityActive: false,
      abilityKind: '',
    });

    this.onToast(`Мультиплеер (${this.mpRoomId}): Кронос + Город Арес объединены!`);
  }

  public isMultiplayerActive(): boolean {
    return this.multiplayerActive;
  }

  public exitMultiplayerMode(): void {
    this.mpClient.disconnect(true);
    this.multiplayerActive = false;
    this.mpConnected = false;
    this.mpSelfId = null;
    this.mpChatLog = [];
    this.cyberRaceState = {
      status: 'idle',
      stageId: 'portal_1_1',
      stageCode: '1-1',
      stageTitle: 'Green Hill · 3D',
      hostId: null,
      countdown: 0,
      participants: [],
    };
    this.clearSkyBrawlBots();
    this.clearWorldEvents();
    this.clearAllRemotePlayers();

    if (this.currentWorldZone === 'combined') {
      this.scene.remove(this.world.kronosGroup);
      this.oceanMesh.scale.set(1, 1, 1);
      this.oceanMesh.position.set(0, -0.35, 0);
      this.currentWorldZone = 'kronos';
      this.updateOceanDepthMap('kronos');
      this.world = buildKronosWorld(this.scene, this.textures, this.terrainMat, this.compactMode, true);
      this.cachedTitanWorldRef = null;
      this.cachedTitanEnemy = null;
      this.physics.setTerrainSamplers(
        false,
        (x, z, curY, prevY) => this.sampleWorldGroundHeight(x, z, curY, prevY),
        (x, z, t) => this.sampleWorldGroundNormal(x, z, t)
      );
      this.physics.characterId = 'sonic';
      this.activeCharacterId = 'sonic';
      this.physics.resetPosition(0, 48, Math.PI);
      this.physics.position.y = renderedGroundHeightAt(0, 48) + 0.52;

      // Restore iconic single-player Sonic model
      this.scene.remove(this.hero.root);
      this.disposeObject3D(this.hero.root);
      this.hero = createHeroModel(this.textures);
      this.hero.root.position.copy(this.physics.position);
      this.scene.add(this.hero.root);
    }
  }

  public sendMultiplayerChat(text: string): void {
    if (!this.multiplayerActive) return;
    this.mpClient.sendChat(text);
  }

  public proposeCyberRace(stageId: string): void {
    if (!this.multiplayerActive) return;
    const meta = CYBER_STAGES.find((s) => s.id === stageId) || CYBER_STAGES[0];
    this.mpClient.proposeCyberRace(meta.id, meta.code, meta.title);
  }

  public toggleCyberRaceReady(): void {
    if (!this.multiplayerActive || !this.mpSelfId) return;
    const self = this.cyberRaceState.participants.find((p) => p.id === this.mpSelfId);
    this.mpClient.setCyberRaceReady(!(self?.ready ?? false));
  }

  public startCyberRace(): void {
    if (!this.multiplayerActive) return;
    this.mpClient.startCyberRace();
  }

  public cancelCyberRace(): void {
    if (!this.multiplayerActive) return;
    this.mpClient.cancelCyberRace();
  }

  public getActiveSkyArenaZ(): number | null {
    if (this.activeCyberStage || this.currentWorldZone === 'ares_city') return null;
    return this.currentWorldZone === 'combined' ? SKY_ARENA_COMBINED_Z : SKY_ARENA_KRONOS_Z;
  }

  public isPointInSkyArena(pos: THREE.Vector3): boolean {
    const az = this.getActiveSkyArenaZ();
    if (az === null) return false;
    return Math.hypot(pos.x, pos.z - az) <= SKY_ARENA_RADIUS + 18 && pos.y >= SKY_ARENA_Y - 28;
  }

  private clearSkyBrawlBots(): void {
    for (const bot of this.skyBrawlBots) {
      this.scene.remove(bot.rig.root);
      this.disposeObject3D(bot.rig.root);
    }
    this.skyBrawlBots = [];
    this.skyBrawlMode = 'pvp';
  }

  public teleportToSkyArena(withBots = false): void {
    if (this.activeCyberStage) {
      this.exitCyberStage(false);
    }
    const az = this.getActiveSkyArenaZ();
    if (az === null) {
      this.onToast('Небесный Колизей доступен над Островом Кронос и в Мультиплеере!');
      return;
    }

    this.clearSkyBrawlBots();
    this.skyBrawlHp = this.skyBrawlMaxHp;
    this.skyBrawlRoundTime = 180;
    this.skyBrawlLastAttackerId = null;
    this.skyBrawlMode = withBots ? 'bot' : 'pvp';

    const spawnOffsetX = this.multiplayerActive ? ((Math.random() - 0.5) * 14) : 0;
    const spawnOffsetZ = this.multiplayerActive ? 10 : 12;
    this.physics.resetPosition(spawnOffsetX, az + spawnOffsetZ, Math.PI);
    this.physics.position.y = SKY_ARENA_Y + 2.2;
    this.physics.grounded = false;
    this.physics.boostEnergy = this.physics.maxBoostEnergy;
    this.cameraYaw = 0;
    this.cameraPitch = 0.28;
    this.boostTrailLen = 0;
    this.snapCameraImmediate();
    this.spawnShockwave(this.physics.position, 0x38bdf8, 12);
    soundEngine.playBoost(true);

    if (withBots) {
      const botDefs: Array<{ id: string; name: string; char: PlayableCharacterId; x: number; z: number; color: string }> = [
        { id: 'arena_bot_1', name: 'Кибер-Шэдоу AI', char: 'shadow', x: -12, z: az - 10, color: '#ef4444' },
        { id: 'arena_bot_2', name: 'Кибер-Наклз AI', char: 'knuckles', x: 12, z: az - 10, color: '#f97316' },
      ];
      for (const bd of botDefs) {
        const cust = createDefaultCustomization(bd.char, bd.name);
        const rig = createPlayableCharacterRig(bd.char, cust, this.textures);
        rig.root.position.set(bd.x, SKY_ARENA_Y + 0.5, bd.z);
        this.scene.add(rig.root);
        this.skyBrawlBots.push({
          id: bd.id,
          name: bd.name,
          characterId: bd.char,
          rig,
          pos: new THREE.Vector3(bd.x, SKY_ARENA_Y + 0.5, bd.z),
          vel: new THREE.Vector3(0, 0, 0),
          yaw: 0,
          hp: 100,
          maxHp: 100,
          stunTimer: 0.8,
          attackCooldown: 1.5,
          swingTimer: 0,
          swingKind: 'punch_r',
          hitFlash: 0,
          runPhase: 0,
        });
      }
      this.onToast('Небесный Колизей: Спарринг с AI-соперниками! Выбивай с арены [F / Shift / Q]!');
    } else {
      this.onToast('Небесный Колизей (148м над миром): внизу виден весь Кронос, Мост и Арес!');
    }
  }

  public exitSkyArenaBrawl(): void {
    this.clearSkyBrawlBots();
    this.skyBrawlHp = this.skyBrawlMaxHp;
    if (this.currentWorldZone === 'combined') {
      this.teleportToCombinedZone('bridge');
    } else {
      const tx = 0;
      const tz = 48;
      this.physics.resetPosition(tx, tz, Math.PI);
      this.physics.position.y = renderedGroundHeightAt(tx, tz) + 1.0;
      this.cameraYaw = 0;
      this.spawnShockwave(this.physics.position, 0x22e8ff, 8);
      this.onToast('Возврат с Небесного Колизея в Лагерь Пробуждения');
    }
  }

  private handleLocalSkyBrawlKo(attackerId: string | null, attackerName: string): void {
    const az = this.getActiveSkyArenaZ();
    if (az === null) return;
    this.skyBrawlDeaths += 1;
    this.skyBrawlHp = this.skyBrawlMaxHp;
    this.skyBrawlLastAttackerId = null;
    this.physics.resetPosition((Math.random() - 0.5) * 12, az + (Math.random() - 0.5) * 12, Math.PI);
    this.physics.position.y = SKY_ARENA_Y + 3.0;
    this.physics.grounded = false;
    this.physics.boostEnergy = 100;
    this.spawnShockwave(this.physics.position, 0x38bdf8, 10);
    soundEngine.playDamage();
    this.onToast(attackerName ? `Нокаут от ${attackerName}! Возрождение на Колизее` : 'Вылет с Небесного Колизея!');
    if (this.multiplayerActive && attackerId) {
      this.mpClient.sendBrawlKo(attackerId);
    }
  }

  public teleportToCombinedZone(zone: 'kronos' | 'bridge' | 'ares_city'): void {
    if (this.currentWorldZone !== 'combined') return;
    let tx = 0;
    let tz = 48;
    let ty = 8;
    let label = 'Остров Кронос';
    if (zone === 'kronos') {
      tx = 0;
      tz = 48;
      ty = combinedGroundHeightAt(tx, tz) + 0.8;
      label = 'Остров Кронос (Акт I)';
    } else if (zone === 'bridge') {
      tx = 0;
      tz = -1395;
      ty = combinedGroundHeightAt(tx, tz, 80) + 0.8;
      label = 'Трансокеанский Гипер-Мост';
    } else {
      tx = 0;
      tz = ARES_COMBINED_OFFSET_Z + 48;
      ty = combinedGroundHeightAt(tx, tz) + 0.8;
      label = 'Заросший Город Арес (Акт II)';
    }
    this.physics.resetPosition(tx, tz, Math.PI);
    this.physics.position.y = ty;
    this.cameraYaw = 0;
    this.boostTrailLen = 0;
    this.snapCameraImmediate();
    this.spawnShockwave(this.physics.position, 0x22e8ff, 9);
    soundEngine.playBoost(true);
    this.onToast(`Перемещение: ${label}`);
  }

  private snapCameraImmediate(): void {
    const p = this.physics;
    const tx = p.position.x;
    const ty = p.position.y + 1.65;
    const tz = p.position.z;
    const horizDist = Math.cos(this.cameraPitch) * this.cameraDist;
    const vertDist = Math.sin(this.cameraPitch) * this.cameraDist;
    this.camera.position.set(
      tx + Math.sin(this.cameraYaw) * horizDist,
      ty + vertDist,
      tz + Math.cos(this.cameraYaw) * horizDist
    );
    this.camera.lookAt(tx, ty, tz);
  }

  public sampleGroundHeightAtCoords(x: number, z: number): number {
    if (this.currentWorldZone === 'combined') {
      return combinedGroundHeightAt(x, z);
    }
    if (this.currentWorldZone === 'ares_city') {
      return aresGroundHeightAt(x, z);
    }
    return groundHeightAt(x, z);
  }

  public teleportToCoords(x: number, z: number): void {
    const gy = this.sampleGroundHeightAtCoords(x, z);
    this.physics.resetPosition(x, z, Math.PI);
    this.physics.position.y = Math.max(0, gy) + 1.2;
    this.cameraYaw = 0;
    this.boostTrailLen = 0;
    this.snapCameraImmediate();
    this.spawnShockwave(this.physics.position, 0x22e8ff, 9);
    soundEngine.playBoost(true);
    this.onToast(`Телепорт к точке (${Math.round(x)}, ${Math.round(z)})`);
  }

  public teleportToRemotePlayer(playerId: string): void {
    const rp = this.remotePlayers.get(playerId);
    if (!rp) return;
    const tx = rp.currentPos.x + 2.5;
    const tz = rp.currentPos.z + 2.5;
    this.physics.resetPosition(tx, tz, rp.currentYaw);
    this.physics.position.y = rp.currentPos.y + 0.8;
    this.boostTrailLen = 0;
    this.snapCameraImmediate();
    this.spawnShockwave(this.physics.position, 0x38bdf8, 8);
    soundEngine.playBoost(true);
    this.onToast(`Телепорт к игроку ${rp.custom.playerName}`);
  }

  public teleportToWorldEvent(eventId: string): void {
    const ev = this.activeWorldEvents.find((e) => e.id === eventId);
    if (!ev) return;
    if (ev.kind === 'arena_bounty') {
      this.teleportToSkyArena(false);
      return;
    }
    const tx = ev.center.x;
    const tz = ev.center.z + 12;
    const gy = this.sampleWorldGroundHeight(tx, tz, ev.center.y + 5);
    this.physics.resetPosition(tx, tz, Math.PI);
    this.physics.position.y = Math.max(ev.center.y, gy) + 1.4;
    this.cameraYaw = 0;
    this.boostTrailLen = 0;
    this.spawnShockwave(this.physics.position, 0x38bdf8, 9);
    soundEngine.playBoost(true);
    this.onToast(`Событие: ${ev.title}`);
  }

  private updateRemotePlayers(dt: number): void {
    if (!this.multiplayerActive || this.remotePlayers.size === 0) return;
    const now = performance.now();
    const yawBlend = 1 - Math.exp(-14 * dt);
    // Play slightly behind the latest ~140ms packet so jitter is absorbed inside the buffer.
    const interpolationDelayMs = 110; // fast GamePush mode already buffers packets; keep visual latency low.

    for (const rp of this.remotePlayers.values()) {
      if (rp.chatText && rp.chatUntil > 0 && now > rp.chatUntil) {
        rp.chatText = '';
        rp.chatUntil = 0;
        this.refreshRemoteNameplate(rp);
      }

      const renderTime = now - interpolationDelayMs;
      const snaps = rp.snapshots;
      let desiredYaw = rp.targetYaw;

      if (snaps.length === 0) {
        _remotePredictedPos.copy(rp.targetPos);
      } else if (renderTime <= snaps[0].t) {
        _remotePredictedPos.copy(snaps[0].pos);
        desiredYaw = snaps[0].yaw;
      } else {
        const lastIdx = snaps.length - 1;
        if (renderTime >= snaps[lastIdx].t) {
          const last = snaps[lastIdx];
          // Gently taper velocity extrapolation so late packets never cause sharp snap-backs.
          const rawExtra = (renderTime - last.t) / 1000;
          const clampedExtra = Math.min(0.32, Math.max(0, rawExtra));
          const dampedExtra = clampedExtra / (1 + clampedExtra * 1.4);
          const isAirborne =
            rp.movementState === 'air' ||
            rp.movementState === 'air_boost' ||
            rp.movementState === 'homing' ||
            (rp.characterId === 'tails' && rp.abilityActive && rp.abilityKind === 'flight') ||
            (rp.characterId === 'knuckles' && rp.abilityActive && rp.abilityKind === 'glide');
          _remotePredictedPos
            .copy(last.pos)
            .addScaledVector(_remoteVelocity.set(last.vx, isAirborne ? last.vy : 0, last.vz), dampedExtra);
          desiredYaw = last.yaw;
        } else {
          let found = false;
          for (let i = 0; i < lastIdx; i++) {
            const a = snaps[i];
            const b = snaps[i + 1];
            if (renderTime >= a.t && renderTime <= b.t) {
              const span = Math.max(1, b.t - a.t);
              const alpha = THREE.MathUtils.clamp((renderTime - a.t) / span, 0, 1);
              _remotePredictedPos.lerpVectors(a.pos, b.pos, alpha);
              const dYaw = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
              desiredYaw = a.yaw + dYaw * alpha;
              found = true;
              break;
            }
          }
          if (!found) {
            _remotePredictedPos.copy(snaps[lastIdx].pos);
            desiredYaw = snaps[lastIdx].yaw;
          }
        }
      }

      // Discard old snapshots no longer needed for interpolation.
      while (snaps.length > 2 && snaps[1].t < renderTime - 250) {
        snaps.shift();
      }

      const distSq = rp.currentPos.distanceToSquared(_remotePredictedPos);
      if (distSq > 900) {
        rp.currentPos.copy(_remotePredictedPos);
        rp.currentYaw = desiredYaw;
      } else {
        // Exponentially glide toward the sampled point instead of hard-overwriting on packet arrival.
        // Snapshot interpolation already removes packet jitter. Use a short correction tail
        // rather than stacking a second slow smoothing filter on top of the playback buffer.
        const followRate = distSq > 36 ? 34 : 28;
        rp.currentPos.lerp(_remotePredictedPos, 1 - Math.exp(-followRate * dt));
      }

      const yawDiff = Math.atan2(
        Math.sin(desiredYaw - rp.currentYaw),
        Math.cos(desiredYaw - rp.currentYaw)
      );
      rp.currentYaw += yawDiff * yawBlend;
      rp.smoothSpeed += (rp.speed - rp.smoothSpeed) * (1 - Math.exp(-13 * dt));

      rp.rig.root.position.copy(rp.currentPos);
      rp.rig.root.rotation.set(0, rp.currentYaw, 0);
      if (rp.lastSuperMode !== rp.isSuperForm) {
        rp.lastSuperMode = rp.isSuperForm;
        rp.rig.setSuperMode(rp.isSuperForm);
      }

      const camDistSq = rp.currentPos.distanceToSquared(this.camera.position);
      const isNear = camDistSq < 8100; // < 90m: full 60Hz animation & spring physics
      const isMid = camDistSq < 36100; // 90m..190m: throttled secondary updates
      rp.animFrame = (rp.animFrame ?? 0) + 1;

      const speedRatio = THREE.MathUtils.clamp(rp.smoothSpeed / 48, 0, 1);
      const isTailsFlight = rp.characterId === 'tails' && rp.abilityActive && rp.abilityKind === 'flight';
      const isKnucklesGlide = rp.characterId === 'knuckles' && rp.abilityActive && rp.abilityKind === 'glide';
      const isBall =
        !isTailsFlight &&
        !isKnucklesGlide &&
        (rp.movementState === 'homing' || (rp.movementState === 'air' && rp.vy > 3.5));
      const isAir = rp.movementState === 'air' || rp.movementState === 'air_boost';

      rp.rig.spinBall.visible = isBall;
      rp.rig.headGroup.visible = !isBall;
      rp.rig.leftArm.visible = !isBall;
      rp.rig.rightArm.visible = !isBall;
      rp.rig.leftLeg.visible = !isBall;
      rp.rig.rightLeg.visible = !isBall;

      let rBodyY = 1.03;
      let rBodyRotX = 0;
      let rBodyRotY = 0;
      let rBodyRotZ = 0;
      let rHeadRotX = 0;
      let rHeadRotY = 0;
      let rLLegX = 0;
      let rRLegX = 0;
      let rLLegY = 0;
      let rRLegY = 0;
      let rLLegZ = 0;
      let rRLegZ = 0;
      let rLShinX = 0.14;
      let rRShinX = 0.14;
      let rLShoeX = 0;
      let rRShoeX = 0;
      let rLArmX = 0.1;
      let rRArmX = 0.1;
      let rLArmZ = -0.14;
      let rRArmZ = 0.14;
      let rLForeX = -0.38;
      let rRForeX = -0.38;

      if (isBall) {
        rp.rig.spinBall.rotation.x += dt * 26;
        rp.rig.spinBall.rotation.y += dt * 7;
      } else if (isTailsFlight) {
        const dangle = Math.sin(this.elapsed * 11) * 0.1;
        rBodyY = 0.86 + Math.sin(this.elapsed * 9) * 0.04;
        rBodyRotX = 0.52;
        rHeadRotX = -0.4;
        rLArmX = -0.32;
        rRArmX = -0.32;
        rLArmZ = -0.74;
        rRArmZ = 0.74;
        rLForeX = -0.25;
        rRForeX = -0.25;
        rLLegX = 0.24 + dangle;
        rRLegX = 0.34 - dangle;
        rLShinX = 0.52;
        rRShinX = 0.58;
      } else if (isKnucklesGlide) {
        rBodyY = 1.02;
        rBodyRotX = 1.32;
        rHeadRotX = -1.06;
        rLArmX = -1.62;
        rRArmX = -1.62;
        rLArmZ = -0.22;
        rRArmZ = 0.22;
        rLForeX = -0.06;
        rRForeX = -0.06;
        rLLegX = 0.16;
        rRLegX = -0.08;
        rLShinX = 0.14;
        rRShinX = 0.2;
      } else if (rp.smoothSpeed > 1.35 && !isAir) {
        const gaitSpeed = THREE.MathUtils.clamp(rp.smoothSpeed / 48, 0, 1);
        const sprintBlend = THREE.MathUtils.smoothstep(rp.smoothSpeed, 7.5, 16.5);
        if (rp.characterId === 'shadow') {
          // Shadow's signature hover/ice-skating stride
          rp.runPhase += dt * THREE.MathUtils.lerp(4.8, 12.6, Math.sqrt(gaitSpeed));
          const s = Math.sin(rp.runPhase);
          const c = Math.cos(rp.runPhase);
          const skatePush = 0.48 + speedRatio * 0.34;
          rBodyY = 1.0 + Math.abs(c) * 0.025;
          rBodyRotX = 0.22 + speedRatio * 0.36;
          rBodyRotY = s * (0.2 + speedRatio * 0.1);
          rBodyRotZ = -s * (0.1 + speedRatio * 0.08);
          rHeadRotX = -rBodyRotX * 0.78;
          rHeadRotY = -rBodyRotY * 0.85;
          rLLegX = s * skatePush;
          rRLegX = -s * skatePush;
          rLLegZ = -0.14 - Math.max(0, s) * 0.2;
          rRLegZ = 0.14 + Math.max(0, -s) * 0.2;
          rLLegY = 0.18 + s * 0.12;
          rRLegY = -0.18 + s * 0.12;
          rLShinX = THREE.MathUtils.clamp(c * 0.25 + 0.4, 0.2, 0.75);
          rRShinX = THREE.MathUtils.clamp(-c * 0.25 + 0.4, 0.2, 0.75);
          rLShoeX = -s * 0.26 + 0.16;
          rRShoeX = s * 0.26 + 0.16;
          const aero = 1.08 + speedRatio * 0.24;
          rLArmX = THREE.MathUtils.lerp(-s * 0.62, aero, sprintBlend);
          rRArmX = THREE.MathUtils.lerp(s * 0.62, aero, sprintBlend);
          rLArmZ = THREE.MathUtils.lerp(-0.3, -0.38, sprintBlend);
          rRArmZ = THREE.MathUtils.lerp(0.3, 0.38, sprintBlend);
          rLForeX = THREE.MathUtils.lerp(-0.48, 0.14, sprintBlend);
          rRForeX = THREE.MathUtils.lerp(-0.48, 0.14, sprintBlend);
        } else {
          // Drive gait from smoothed, sub-frame-precision speed to avoid cadence popping.
          rp.runPhase += dt * THREE.MathUtils.lerp(6.5, 25.5, Math.sqrt(gaitSpeed));
          const s = Math.sin(rp.runPhase);
          const c = Math.cos(rp.runPhase);
          const stride = 0.42 + speedRatio * 0.78;
          rBodyY = 1.03 + Math.abs(c) * 0.06;
          rBodyRotX = 0.14 + speedRatio * 0.42;
          rHeadRotX = -rBodyRotX * 0.78;
          rLLegX = s * stride;
          rRLegX = -s * stride;
          rLShinX = THREE.MathUtils.clamp(-c * 1.1 + 0.35, 0.06, 1.55);
          rRShinX = THREE.MathUtils.clamp(c * 1.1 + 0.35, 0.06, 1.55);
          rLShoeX = c * 0.32;
          rRShoeX = -c * 0.32;
          const aero = 1.14 + speedRatio * 0.24;
          rLArmX = THREE.MathUtils.lerp(-s * 0.7, aero, sprintBlend);
          rRArmX = THREE.MathUtils.lerp(s * 0.7, aero, sprintBlend);
          rLArmZ = THREE.MathUtils.lerp(-0.18, -0.34, sprintBlend);
          rRArmZ = THREE.MathUtils.lerp(0.18, 0.34, sprintBlend);
          rLForeX = THREE.MathUtils.lerp(-0.92, 0.18, sprintBlend);
          rRForeX = THREE.MathUtils.lerp(-0.92, 0.18, sprintBlend);
        }
      } else if (isAir) {
        rBodyY = 1.03;
        rBodyRotX = rp.isBoosting ? 0.48 : 0.18;
        rHeadRotX = -0.2;
        rLLegX = -0.26;
        rRLegX = 0.22;
        rLShinX = 0.4;
        rRShinX = 0.3;
        rLArmX = rp.isBoosting ? 1.15 : -0.5;
        rRArmX = rp.isBoosting ? 1.15 : -0.5;
        rLArmZ = -0.45;
        rRArmZ = 0.45;
        rLForeX = rp.isBoosting ? 0.18 : -0.3;
        rRForeX = rp.isBoosting ? 0.18 : -0.3;
      } else {
        const breath = Math.sin(this.elapsed * 2.4 + rp.targetYaw);
        rBodyY = 1.03 + breath * 0.018;
        rBodyRotX = 0.03;
        rHeadRotX = breath * 0.025;
        rLLegX = -0.03;
        rRLegX = 0.03;
        rLShinX = 0.08;
        rRShinX = 0.06;
        rLShoeX = -(rBodyRotX + rLLegX + rLShinX);
        rRShoeX = -(rBodyRotX + rRLegX + rRShinX);
        rLArmX = 0.08 + breath * 0.03;
        rRArmX = 0.08 - breath * 0.03;
        rLArmZ = -0.14;
        rRArmZ = 0.14;
        rLForeX = -0.36;
        rRForeX = -0.36;
      }

      rp.rig.bodyGroup.position.y = THREE.MathUtils.damp(rp.rig.bodyGroup.position.y, rBodyY, 16, dt);
      rp.rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rp.rig.bodyGroup.rotation.x, rBodyRotX, 16, dt);
      rp.rig.bodyGroup.rotation.y = THREE.MathUtils.damp(rp.rig.bodyGroup.rotation.y, rBodyRotY, 16, dt);
      rp.rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rp.rig.bodyGroup.rotation.z, rBodyRotZ, 16, dt);
      rp.rig.headGroup.rotation.x = THREE.MathUtils.damp(rp.rig.headGroup.rotation.x, rHeadRotX, 14, dt);
      rp.rig.headGroup.rotation.y = THREE.MathUtils.damp(rp.rig.headGroup.rotation.y, rHeadRotY, 14, dt);
      rp.rig.headGroup.rotation.z = THREE.MathUtils.damp(rp.rig.headGroup.rotation.z, 0, 16, dt);

      rp.rig.leftArm.rotation.x = THREE.MathUtils.damp(rp.rig.leftArm.rotation.x, rLArmX, 18, dt);
      rp.rig.rightArm.rotation.x = THREE.MathUtils.damp(rp.rig.rightArm.rotation.x, rRArmX, 18, dt);
      rp.rig.leftArm.rotation.y = THREE.MathUtils.damp(rp.rig.leftArm.rotation.y, 0, 18, dt);
      rp.rig.rightArm.rotation.y = THREE.MathUtils.damp(rp.rig.rightArm.rotation.y, 0, 18, dt);
      rp.rig.leftArm.rotation.z = THREE.MathUtils.damp(rp.rig.leftArm.rotation.z, rLArmZ, 16, dt);
      rp.rig.rightArm.rotation.z = THREE.MathUtils.damp(rp.rig.rightArm.rotation.z, rRArmZ, 16, dt);
      rp.rig.leftForearm.rotation.x = THREE.MathUtils.damp(rp.rig.leftForearm.rotation.x, rLForeX, 18, dt);
      rp.rig.rightForearm.rotation.x = THREE.MathUtils.damp(rp.rig.rightForearm.rotation.x, rRForeX, 18, dt);
      rp.rig.leftForearm.rotation.z = THREE.MathUtils.damp(rp.rig.leftForearm.rotation.z, 0, 18, dt);
      rp.rig.rightForearm.rotation.z = THREE.MathUtils.damp(rp.rig.rightForearm.rotation.z, 0, 18, dt);

      rp.rig.leftLeg.rotation.x = THREE.MathUtils.damp(rp.rig.leftLeg.rotation.x, rLLegX, 20, dt);
      rp.rig.rightLeg.rotation.x = THREE.MathUtils.damp(rp.rig.rightLeg.rotation.x, rRLegX, 20, dt);
      rp.rig.leftLeg.rotation.y = THREE.MathUtils.damp(rp.rig.leftLeg.rotation.y, rLLegY, 16, dt);
      rp.rig.rightLeg.rotation.y = THREE.MathUtils.damp(rp.rig.rightLeg.rotation.y, rRLegY, 16, dt);
      rp.rig.leftLeg.rotation.z = THREE.MathUtils.damp(rp.rig.leftLeg.rotation.z, rLLegZ, 16, dt);
      rp.rig.rightLeg.rotation.z = THREE.MathUtils.damp(rp.rig.rightLeg.rotation.z, rRLegZ, 16, dt);
      rp.rig.leftShin.rotation.x = THREE.MathUtils.damp(rp.rig.leftShin.rotation.x, rLShinX, 20, dt);
      rp.rig.rightShin.rotation.x = THREE.MathUtils.damp(rp.rig.rightShin.rotation.x, rRShinX, 20, dt);
      rp.rig.leftShoe.rotation.x = THREE.MathUtils.damp(rp.rig.leftShoe.rotation.x, rLShoeX, 18, dt);
      rp.rig.rightShoe.rotation.x = THREE.MathUtils.damp(rp.rig.rightShoe.rotation.x, rRShoeX, 18, dt);

      if (rp.meleeSwingTimer > 0) {
        rp.meleeSwingTimer = Math.max(0, rp.meleeSwingTimer - dt);
        this.applyMeleePose(
          rp.rig,
          rp.meleeSwingKind,
          1 - rp.meleeSwingTimer / this.meleeAnimDuration,
          THREE.MathUtils.clamp(rp.speed / 22, 0, 1),
          !isAir
        );
      }
      if (rp.hitFlashTimer > 0) {
        rp.hitFlashTimer = Math.max(0, rp.hitFlashTimer - dt);
        rp.rig.bodyGroup.rotation.x -= Math.sin((rp.hitFlashTimer / 0.25) * Math.PI) * 0.42;
      }

      if (isNear || (isMid && (rp.animFrame & 1) === 0)) {
        rp.rig.updatePhysics(
          isNear ? dt : dt * 2,
          rp.speed,
          rp.currentPos.y > 0.2 && isAir ? 6 : 0,
          0,
          !isAir,
          this.elapsed,
          false
        );
      }

      if (rp.rig.twinTails) {
        if (rp.characterId === 'tails') {
          const wantY = isTailsFlight ? 0.38 : -0.14;
          const wantZ = isTailsFlight ? -0.18 : -0.22;
          const wantRotX = isTailsFlight ? 1.28 : 0.0;
          rp.rig.twinTails.position.y = THREE.MathUtils.damp(rp.rig.twinTails.position.y, wantY, 14, dt);
          rp.rig.twinTails.position.z = THREE.MathUtils.damp(rp.rig.twinTails.position.z, wantZ, 14, dt);
          rp.rig.twinTails.rotation.x = THREE.MathUtils.damp(rp.rig.twinTails.rotation.x, wantRotX, 14, dt);
          rp.rig.twinTails.rotation.z += dt * (isTailsFlight ? 40 : isAir || rp.isBoosting ? 18 : 2.8);
        } else if (isMid) {
          rp.rig.twinTails.rotation.y = Math.sin(this.elapsed * 3.6) * 0.24;
        }
      }
      if (rp.rig.jetFlames && rp.rig.jetFlames.length > 0) {
        const showJet =
          rp.isBoosting ||
          rp.abilityActive ||
          rp.speed > (rp.characterId === 'shadow' ? 1.35 : 13.5) ||
          rp.isSuperForm;
        for (let ji = 0; ji < rp.rig.jetFlames.length; ji++) {
          const jf = rp.rig.jetFlames[ji];
          jf.visible = showJet;
          if (showJet && isMid) {
            const flicker = 0.85 + Math.sin(this.elapsed * 52 + ji * 1.4) * 0.26 + speedRatio * 0.55;
            jf.scale.set(0.95, flicker, 0.95);
          }
        }
      }
      if (rp.rig.runeRings && isMid) {
        rp.rig.runeRings[0].rotation.z += dt * (rp.abilityActive ? 4.8 : 2.4);
        if (rp.rig.runeRings[1]) rp.rig.runeRings[1].rotation.x -= dt * (rp.abilityActive ? 4.2 : 1.9);
      }
      if (rp.rig.sageOrbs && isMid) {
        for (let oi = 0; oi < rp.rig.sageOrbs.length; oi++) {
          const orb = rp.rig.sageOrbs[oi];
          const ang = this.elapsed * (rp.abilityActive ? 3.2 : 1.8) + (oi / rp.rig.sageOrbs.length) * Math.PI * 2;
          orb.position.set(
            Math.cos(ang) * 0.78,
            0.16 + Math.sin(this.elapsed * 2.8 + oi) * 0.14,
            Math.sin(ang) * 0.78
          );
          orb.rotation.y = -ang;
        }
      }
      const showShield =
        rp.abilityActive &&
        (rp.abilityKind === 'parry' ||
          rp.abilityKind === 'aegis' ||
          rp.abilityKind === 'psycho' ||
          rp.abilityKind === 'flame' ||
          rp.abilityKind === 'chaos' ||
          rp.abilityKind === 'wave');
      if (rp.rig.abilityShieldMesh) {
        rp.rig.abilityShieldMesh.visible = showShield;
        if (showShield) {
          rp.rig.abilityShieldMesh.rotation.y += dt * 3.5;
          rp.rig.abilityShieldMesh.rotation.x += dt * 2.0;
        }
      }
      if (rp.rig.parryRingMesh) {
        rp.rig.parryRingMesh.visible = showShield;
        if (showShield) {
          rp.rig.parryRingMesh.rotation.z += dt * 5.0;
        }
      }

      rp.rig.boostCone.visible = rp.isBoosting;
      rp.rig.boostConeOuter.visible = rp.isBoosting;
      rp.rig.machRing.visible = rp.isBoosting && rp.speed > 26;
      if (rp.rig.machRing.visible) rp.rig.machRing.rotation.z += dt * 14;
      rp.rig.auraLight.intensity = rp.isBoosting || rp.isSuperForm ? 1.4 : 0;
    }
  }

  private getQualityScale(): number {
    if (this.isSoftwareGl) return 0.35;
    let base = 1.0;
    if (this.quality === 'low') base = this.isMobile ? 0.20 : 0.26;
    else if (this.quality === 'medium') base = this.isMobile ? 0.38 : 0.50;
    else if (this.quality === 'high') base = this.isMobile ? 0.60 : 0.80;
    else base = this.isMobile ? 0.82 : 1.0;
    return Math.max(0.18, base * this.adaptiveScale);
  }

  private getTitanEnemy(): EnemyEntity | null {
    if (this.currentWorldZone === 'combined') {
      let best: EnemyEntity | null = null;
      let bestDist = Infinity;
      for (const e of this.world.enemies) {
        if (e.kind !== 'titan') continue;
        const d = e.position.distanceToSquared(this.physics.position);
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      }
      return best;
    }
    if (this.cachedTitanWorldRef !== this.world) {
      this.cachedTitanWorldRef = this.world;
      this.cachedTitanEnemy = this.world.enemies.find((e) => e.kind === 'titan') ?? null;
    }
    return this.cachedTitanEnemy;
  }

  private ensureComposer(w: number, h: number): void {
    if (this.composer || this.isSoftwareGl) return;
    const dpr = this.renderer.getPixelRatio();
    const rw = Math.max(1, Math.floor(w * dpr));
    const rh = Math.max(1, Math.floor(h * dpr));
    const rt = new THREE.WebGLRenderTarget(rw, rh, {
      type: THREE.HalfFloatType,
      samples: !this.isMobile && this.renderer.capabilities.isWebGL2 ? 4 : 0,
    });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    const bw = this.isMobile ? Math.max(1, Math.floor(w * 0.5)) : w;
    const bh = this.isMobile ? Math.max(1, Math.floor(h * 0.5)) : h;
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(bw, bh), 0.2, 0.44, 0.98);
    this.composer.addPass(this.bloomPass);
    // SMAA runs in linear space before OutputPass per Three.js r187 spec
    this.smaaPass = new SMAAPass();
    this.smaaPass.enabled = false;
    this.smaaPass.setSize(rw, rh);
    this.composer.addPass(this.smaaPass);
    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
    // FXAA runs in sRGB/tone-mapped space after OutputPass for crisp edge smoothing
    this.fxaaPass = new ShaderPass(FXAAShader);
    this.fxaaPass.enabled = false;
    this.fxaaPass.material.uniforms['resolution'].value.set(1 / rw, 1 / rh);
    this.composer.addPass(this.fxaaPass);
  }

  public applyQuality(q: GraphicsQuality): void {
    this.applyGraphicsSettings({ quality: q });
  }

  public applyGraphicsSettings(settings: Partial<GraphicsSettings>): void {
    if (settings.quality !== undefined) {
      this.quality = normalizeGraphicsQuality(settings.quality);
    }
    if (typeof settings.rtxEnabled === 'boolean') {
      this.rtxEnabled = settings.rtxEnabled;
    }
    if (settings.aaMode !== undefined) {
      this.aaMode = settings.aaMode;
    }
    this.adaptiveScale = 1.0;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const rtx = this.rtxEnabled;
    const q = this.quality;

    // Terrain normal depth, fog clarity & studio reflection strength respond directly to quality + RTX
    if (this.terrainMat) {
      const nScale =
        q === 'low' ? 0.42 : q === 'medium' ? (rtx ? 0.92 : 0.72) : q === 'high' ? (rtx ? 1.18 : 0.86) : rtx ? 1.38 : 1.0;
      this.terrainMat.normalScale.set(nScale, nScale);
    }
    this.fogQualityMul = q === 'extreme' ? 0.76 : q === 'high' ? 1.0 : q === 'medium' ? 1.38 : 1.92;
    if (this.scene) {
      const envRtx = q === 'extreme' ? 0.72 : q === 'high' ? 0.62 : q === 'medium' ? 0.50 : 0.36;
      const envNoRtx = q === 'extreme' ? 0.42 : q === 'high' ? 0.36 : q === 'medium' ? 0.28 : 0.20;
      this.scene.environmentIntensity = rtx ? envRtx : envNoRtx;
    }
    if (this.renderer) {
      this.renderer.toneMappingExposure = rtx
        ? q === 'extreme' ? 0.90 : q === 'high' ? 0.88 : 0.85
        : q === 'low' ? 0.82 : 0.84;
    }
    if (this.ambientParticles) {
      this.ambientParticles.visible = q !== 'low';
    }
    if (this.skyMat?.uniforms?.uRtxRays) {
      const rayMul = q === 'extreme' ? 1.0 : q === 'high' ? 0.8 : q === 'medium' ? 0.58 : 0.35;
      this.skyMat.uniforms.uRtxRays.value = rtx ? rayMul : 0.0;
    }
    if (this.rtxRaysGroup) {
      this.rtxRaysGroup.visible = rtx && !this.activeCyberStage;
    }

    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(0.75);
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      if (this.bloomPass) this.bloomPass.enabled = false;
      if (this.smaaPass) this.smaaPass.enabled = false;
      if (this.fxaaPass) this.fxaaPass.enabled = false;
      this.oceanMat.uniforms.uRtxQuality.value = rtx ? 0.4 : 0.12;
      return;
    }

    const maxDpr = Math.min(window.devicePixelRatio || 1, 2);
    let targetDpr = 1;
    let shadowsOn = false;
    let shadowSize = 512;
    let shadowFrustum = 60;
    let farPlane = 7600;
    let rtxOcean = 0.2;
    let bloomStrength = 0.0;

    if (q === 'extreme') {
      targetDpr = Math.min(maxDpr, this.isMobile ? 1.45 : 2.0);
      shadowsOn = !this.isMobile || rtx;
      shadowSize = this.isMobile ? 1024 : 2048;
      shadowFrustum = 98;
      farPlane = 7600;
      rtxOcean = rtx ? 1.18 : 0.32;
      bloomStrength = rtx ? (this.isMobile ? 0.10 : 0.14) : 0.0;
    } else if (q === 'high') {
      targetDpr = Math.min(maxDpr, this.isMobile ? 1.18 : 1.5);
      shadowsOn = !this.isMobile || rtx;
      shadowSize = this.isMobile ? 512 : rtx ? 1536 : 1024;
      shadowFrustum = 74;
      farPlane = 7000;
      rtxOcean = rtx ? 0.92 : 0.24;
      bloomStrength = rtx ? (this.isMobile ? 0.08 : 0.11) : 0.0;
    } else if (q === 'medium') {
      targetDpr = Math.min(maxDpr, this.isMobile ? 0.92 : 0.95);
      shadowsOn = !this.isMobile && rtx;
      shadowSize = 1024;
      shadowFrustum = 52;
      farPlane = 6200;
      rtxOcean = rtx ? 0.62 : 0.14;
      bloomStrength = rtx && !this.isMobile ? 0.08 : 0.0;
    } else {
      targetDpr = this.isMobile ? 0.68 : 0.72;
      shadowsOn = false;
      shadowSize = 512;
      shadowFrustum = 40;
      farPlane = this.isMobile ? 5200 : 5600;
      rtxOcean = rtx ? 0.38 : 0.08;
      bloomStrength = 0.0;
    }

    const useBloom = bloomStrength > 0.01;
    const useSmaa = this.aaMode === 'smaa';
    const useFxaa = this.aaMode === 'fxaa';
    const needComposer = useBloom || useSmaa || useFxaa;

    if (needComposer) {
      this.ensureComposer(w, h);
    }

    this.renderer.setPixelRatio(targetDpr);
    this.camera.far = farPlane;
    this.camera.updateProjectionMatrix();
    if (this.skyDome) {
      // Guarantee the sky sphere always sits strictly inside camera.far (fixes black sky hole on Medium/Low!)
      const skyScale = Math.min(1.0, (farPlane * 0.76) / 5200);
      this.skyDome.scale.setScalar(skyScale);
    }

    const wantSoftShadow = shadowsOn && rtx;
    const nextShadowType = wantSoftShadow ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    const shadowTypeChanged = this.renderer.shadowMap.type !== nextShadowType;
    const shadowToggleChanged = this.lastShadowsOn !== shadowsOn;
    this.lastShadowsOn = shadowsOn;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.autoUpdate = true;
    this.renderer.shadowMap.type = nextShadowType;
    this.sunLight.castShadow = shadowsOn;
    this.sunLight.shadow.radius = rtx ? 3.2 : 1.3;
    if (shadowsOn && (this.lastShadowMapSize !== shadowSize || shadowTypeChanged || shadowToggleChanged)) {
      this.lastShadowMapSize = shadowSize;
      this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
      this.sunLight.shadow.camera.left = -shadowFrustum;
      this.sunLight.shadow.camera.right = shadowFrustum;
      this.sunLight.shadow.camera.top = shadowFrustum;
      this.sunLight.shadow.camera.bottom = -shadowFrustum;
      this.sunLight.shadow.camera.updateProjectionMatrix();
    }
    if (shadowToggleChanged || shadowTypeChanged) {
      // Force materials to recompile shadow receiver chunks immediately on live toggle
      this.scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          m.needsUpdate = true;
        }
      });
    }

    if (this.bloomPass) {
      this.bloomPass.enabled = useBloom;
      if (useBloom) {
        this.bloomPass.strength = bloomStrength;
        this.bloomPass.radius = rtx ? 0.36 : 0.28;
        // High threshold prevents white gloves, clouds, and sunlit terrain from blinding the screen
        this.bloomPass.threshold = rtx ? 1.18 : 1.28;
      }
    }
    if (this.smaaPass) {
      this.smaaPass.enabled = useSmaa;
    }
    if (this.fxaaPass) {
      this.fxaaPass.enabled = useFxaa;
    }

    this.oceanMat.uniforms.uRtxQuality.value = rtxOcean;
    this.onResize();
  }

  public triggerSuperTransformation(): void {
    this.physics.isSuperForm = !this.physics.isSuperForm;
    this.physics.boostEnergy = 100;
    this.hero.setSuperMode(this.physics.isSuperForm);
    this.spawnShockwave(this.physics.position, 0xffd700, 14);
    soundEngine.playEmerald();
    if (this.physics.isSuperForm) {
      this.triggerSageComm(
        'super_awakened',
        'Показатели кинетической энергии зашкаливают! Ты пробудил Супер-Форму — теперь барьер Титана уязвим!',
        'alert',
        5.8
      );
    }
    this.onToast(this.physics.isSuperForm ? 'ТЕСТОВЫЙ РЕЖИМ: СУПЕР-ФОРМА АКТИВИРОВАНА!' : 'Супер-форма выключена');
  }

  public restoreState(
    rings: number,
    emeralds: number,
    tokens: number,
    chapterIndex: number,
    score: number,
    upgrades?: RingShopUpgrades
  ): void {
    this.rings = Math.max(0, Math.floor(rings));
    this.score = score;
    this.chapterIndex = Math.min(chapterIndex, this.chapters.length - 1);
    for (let i = 0; i < this.chapterIndex; i++) {
      this.chapters[i].completed = true;
    }
    if (emeralds >= 7) {
      this.emeralds = 7;
    } else {
      this.emeralds = Math.min(emeralds, 7);
    }
    this.memoryTokens = tokens;
    const collectedIds = new Set<string>();
    for (let i = 0; i < this.emeralds && i < this.emeraldMissions.length; i++) {
      this.emeraldMissions[i].completed = true;
      collectedIds.add(this.emeraldMissions[i].id);
    }
    for (const item of this.world.collectibles) {
      if (item.kind === 'emerald' && collectedIds.has(item.id)) {
        item.collected = true;
        item.mesh.visible = false;
      }
    }
    if (upgrades) {
      this.applyShopUpgrades(upgrades);
    }
  }

  public applyShopUpgrades(upgrades: RingShopUpgrades): void {
    this.physics.maxBoostEnergy = 100 + Math.max(0, Math.min(3, upgrades.boostCapLevel)) * 25;
    this.physics.boostSpeedMult = 1 + Math.max(0, Math.min(3, upgrades.speedLevel)) * 0.08;
    this.ringMagnetMult = 1 + Math.max(0, Math.min(3, upgrades.magnetLevel)) * 0.45;
    this.attackDamageMult = 1 + Math.max(0, Math.min(3, upgrades.damageLevel)) * 0.25;
    this.physics.boostEnergy = Math.min(this.physics.boostEnergy, this.physics.maxBoostEnergy);
    const auraColorMap: Record<string, number> = {
      supernova: 0xfb923c,
      emerald_storm: 0x34d399,
      neon_sakura: 0xf472b6,
      kronos_cyclone: 0x22d3ee,
      solar_breeze: 0xfbbf24,
      ares_plasma: 0xa855f7,
      absolute_chaos: 0xf97316,
    };
    if (upgrades.activeAura) {
      const mapped = auraColorMap[upgrades.activeAura];
      if (mapped !== undefined) {
        this.hero.customAuraHex = mapped;
      } else {
        const hex = parseInt(upgrades.activeAura.replace('#', ''), 16);
        if (Number.isFinite(hex)) {
          this.hero.customAuraHex = hex;
        }
      }
    }
  }

  public spendRings(cost: number): boolean {
    const safeCost = Math.max(0, Math.floor(cost));
    if (this.rings < safeCost) return false;
    this.rings -= safeCost;
    soundEngine.playRing();
    return true;
  }

  public refillBoostAndHp(): void {
    this.physics.boostEnergy = this.physics.maxBoostEnergy;
    this.physics.boostExhausted = false;
    this.hp = this.maxHp;
    this.skyBrawlHp = this.skyBrawlMaxHp;
    this.spawnShockwave(this.physics.position, 0x38bdf8, 8);
    soundEngine.playCyloopSuccess();
  }

  public grantBonusRings(amount: number): void {
    const safeAmount = Math.max(0, Math.floor(amount));
    if (safeAmount <= 0) return;
    this.rings += safeAmount;
    this.score += safeAmount * 10;
    soundEngine.playRing();
  }

  public resetWorldRun(fullCampaign = false): void {
    this.unloadClassicGreenHillBackdrop();
    if (this.activeCyberStage) {
      this.exitCyberStage(false);
    }
    this.clearSkyBrawlBots();
    this.clearWorldEvents();
    this.cleanupCityCutsceneActors();

    if (fullCampaign && this.currentWorldZone !== 'kronos') {
      this.currentWorldZone = 'kronos';
      this.scene.remove(this.world.kronosGroup);
      this.oceanMesh.scale.set(1, 1, 1);
      this.oceanMesh.position.set(0, -0.35, 0);
      this.updateOceanDepthMap('kronos');
      this.world = buildKronosWorld(this.scene, this.textures, this.terrainMat, this.compactMode);
      this.physics.setTerrainSamplers(
        false,
        (x, z, curY, prevY) => this.sampleWorldGroundHeight(x, z, curY, prevY),
        (x, z, t) => this.sampleWorldGroundNormal(x, z, t)
      );
      if (this.terrainMat.userData.shader) {
        this.terrainMat.userData.shader.uniforms.uCityMode.value = 0.0;
      }
    }

    this.physics.resetPosition();
    this.physics.position.y = this.sampleWorldGroundHeight(0, 48) + 0.52;
    this.rings = fullCampaign ? 15 : Math.max(this.rings, 15);
    this.hp = 100;
    this.comboCount = 0;
    this.boostIntensity = 0;
    soundEngine.setHypersonicState(0);
    this.physics.isSuperForm = false;
    this.hero.setSuperMode(false);
    this.hero.root.visible = true;
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;

    if (fullCampaign) {
      this.tailsRescued = false;
      this.rescueTeleportQueued = false;
      this.endingCutsceneTriggered = false;
      this.emeralds = 0;
      this.memoryTokens = 0;
      this.score = 0;
      this.chapterIndex = 0;
      this.chapters = STORY_CHAPTERS.map((c) => ({ ...c }));
      this.emeraldMissions = createInitialEmeraldMissions();
      this.activatedBeacons.clear();
      this.altarCyloopDone = false;
      this.titanPhase2Announced = false;
      this.raceActive = false;
      this.raceGateIdx = 0;
      this.raceTimeLeft = 0;
      this.raceCompleted = false;
      this.rescuedKocos = 0;
      this.activatedObelisks = 0;
      this.defeatedPatrolSet.clear();
      this.triggeredComms.clear();
      this.npcGreetCooldowns.clear();
      this.sageComm = null;
      this.sageCommTimer = 0;
      this.sageRelocated = false;

      for (const item of this.world.collectibles) {
        item.collected = false;
        item.mesh.visible = true;
      }
      for (const k of this.world.lostKocos) {
        k.rescued = false;
        k.mesh.visible = true;
        k.beamMesh.visible = true;
      }
      for (const ob of this.world.cyloopObelisks) {
        ob.activated = false;
        const cMat = ob.crystalMesh.material as THREE.MeshStandardMaterial;
        cMat.color.setHex(0x00e5ff);
        cMat.emissive.setHex(0x00b8d4);
      }
      this.refreshSpeedGateVisuals();

      for (const enemy of this.world.enemies) {
        enemy.alive = true;
        enemy.mesh.visible = true;
        enemy.hp = enemy.maxHp;
        enemy.shielded = enemy.kind === 'shield_guardian' || enemy.kind === 'titan';
        enemy.phase = 1;
        enemy.attackState = 'idle';
        enemy.attackTimer = 0;
        enemy.stunTimer = 0;
        const shieldMesh = enemy.mesh.getObjectByName(enemy.kind === 'titan' ? 'titanShieldMesh' : 'shieldBubble');
        if (shieldMesh) shieldMesh.visible = enemy.shielded;
        const laser = enemy.mesh.getObjectByName('titanLaserBeam');
        if (laser) laser.visible = false;
      }
    }
  }

  private refreshSpeedGateVisuals(): void {
    const activeTargetIdx = this.raceActive ? this.raceGateIdx : this.raceCompleted ? -1 : 0;
    for (const sg of this.world.speedGates) {
      const mat = sg.ringMesh.material as THREE.MeshStandardMaterial;
      const beamMat = sg.beamMesh.material as THREE.MeshBasicMaterial;
      if (sg.index === activeTargetIdx) {
        mat.color.setHex(0xfbbf24);
        mat.emissive.setHex(0xf59e0b);
        mat.emissiveIntensity = 1.05;
        beamMat.color.setHex(0xfbbf24);
        beamMat.opacity = 0.24;
      } else if (this.raceActive && sg.index < this.raceGateIdx) {
        mat.color.setHex(0x34d399);
        mat.emissive.setHex(0x10b981);
        mat.emissiveIntensity = 0.7;
        beamMat.opacity = 0.0;
      } else {
        mat.color.setHex(0x22d3ee);
        mat.emissive.setHex(0x06b6d4);
        mat.emissiveIntensity = 0.45;
        beamMat.opacity = 0.0;
      }
    }
  }

  public isCutsceneActive(): boolean {
    return this.cutsceneActive;
  }

  private triggerSageComm(
    id: string,
    text: string,
    tone: 'warn' | 'info' | 'alert' = 'info',
    duration = 5.4,
    speaker: 'Сейдж' | 'Тейлз' | 'Соник' = 'Сейдж',
    portrait: 'sage' | 'tails' | 'hero' = 'sage'
  ): void {
    if (this.triggeredComms.has(id)) return;
    this.triggeredComms.add(id);
    this.sageComm = { speaker, portrait, text, tone };
    this.sageCommTimer = duration;
  }

  private relocateSageAndUpdateDialogue(zone: 'kronos' | 'ares_city' | 'combined', emeralds: number): void {
    const sageNpc = this.world.npcs.find((n) => n.id === 'npc_sage');
    if (!sageNpc) return;
    if (zone === 'combined') return;
    if (emeralds >= 4 && !this.sageRelocated) {
      this.sageRelocated = true;
      const nx = zone === 'ares_city' ? 12 : 8;
      const nz = zone === 'ares_city' ? -122 : -112;
      const ny = zone === 'ares_city' ? aresGroundHeightAt(nx, nz) : groundHeightAt(nx, nz);
      sageNpc.position.set(nx, ny, nz);
      sageNpc.mesh.position.set(nx, ny, nz);
      sageNpc.mesh.rotation.y = 0.28;
      const colId = zone === 'ares_city' ? 'ares_npc_sage_col' : 'npc_sage_col';
      const col = this.world.solidColliders.find((c) => c.id === colId);
      if (col && col.kind === 'cylinder') {
        col.x = nx;
        col.z = nz;
        col.minY = ny - 0.5;
        col.maxY = ny + 2.2;
      }
      sageNpc.dialogue = zone === 'ares_city'
        ? [
            {
              speaker: 'Сейдж',
              portrait: 'sage',
              text: `Соник, ты собрал уже ${emeralds} из 7 Изумрудов Хаоса в секторе Арес. Мои прогнозы твоей выживаемости растут.`,
            },
            {
              speaker: 'Сейдж',
              portrait: 'sage',
              text: 'Виверн реагирует на резонанс Изумрудов. Как только соберёшь все семь и примешь Супер-Форму [T] — бей в голову и пробивай щит.',
            },
            {
              speaker: 'Соник',
              portrait: 'hero',
              text: 'Ты уже звучишь почти как союзник, Сейдж. Скоро увидимся на финальной дуэли!',
            },
          ]
        : [
            {
              speaker: 'Сейдж',
              portrait: 'sage',
              text: `Невероятно... ${emeralds} из 7 Изумрудов Хаоса уже у тебя. Я перенаправила защитные протоколы Цитадели, чтобы ты мог пройти.`,
            },
            {
              speaker: 'Сейдж',
              portrait: 'sage',
              text: 'Доктор Эггман не хотел бы разрушения этих островов. Собери оставшиеся Изумруды и останови Гиганто!',
            },
            {
              speaker: 'Соник',
              portrait: 'hero',
              text: 'Понял тебя, Сейдж. Осталось совсем немного — я освобожу этот остров!',
            },
          ];
    }
  }

  public startIntroCutscene(): void {
    this.unloadClassicGreenHillBackdrop();
    if (this.comicActive) {
      this.stopComicStory();
    }
    if (this.activeCyberStage) {
      this.exitCyberStage(false);
    }
    this.cleanupCityCutsceneActors();
    this.cutsceneToAresCity = false;
    this.cutsceneCitySwapped = false;
    this.cutsceneActive = true;
    this.cutsceneElapsed = 0;
    this.cutsceneVisualTime = 0;
    this.cutsceneHoldElapsed = 0;
    this.lastCutsceneEmit = -1;
    this.paused = true;
    this.isTitleMusic = false;
    this.boostIntensity = 0;
    soundEngine.setHypersonicState(0);

    // Spawn holographic 3D Sage for Act II citadel warning in the intro cutscene
    const sageHolo = createSageModel(true);
    sageHolo.visible = false;
    this.scene.add(sageHolo);
    this.introSageMesh = sageHolo;

    this.camera.fov = 52;
    this.camera.updateProjectionMatrix();
    this.physics.resetPosition(0, 48, Math.PI);
    this.physics.position.y = renderedGroundHeightAt(0, 48) + 0.52;
    this.updateIntroCutscene(0);
  }

  public startComicStory(initialPanel = 0, mode: 'prologue' | 'epilogue' = 'prologue'): void {
    if (!this.comicActive) {
      this.comicSavedPos.copy(this.physics.position);
      this.comicSavedYaw = this.physics.facingYaw;
      this.comicSavedVisible = this.hero.root.visible;
      this.comicSavedFov = this.camera.fov;
      this.comicSavedPaused = this.paused;
      this.comicSavedTitleMusic = this.isTitleMusic;
    }

    this.comicMode = mode;
    this.comicActive = true;
    this.paused = true;
    this.isTitleMusic = true;
    this.isDraggingCam = false;
    this.keys.clear();
    this.boostIntensity = 0;
    soundEngine.setHypersonicState(0);
    if (document.pointerLockElement === this.renderer.domElement) {
      this.lastPointerLockExitAt = performance.now();
      document.exitPointerLock?.();
    }

    if (!this.comicGroup) {
      this.buildComicActors();
    }
    this.setComicPanel(initialPanel);
  }

  public setComicPanel(panelIdx: number): void {
    if (!this.comicActive) return;
    const maxPanel = this.comicMode === 'epilogue' ? 3 : 4;
    const clamped = Math.max(0, Math.min(maxPanel, Math.floor(panelIdx)));
    this.comicPanelIdx = clamped;
    this.comicPanelTime = 0;

    if (this.comicMode === 'epilogue') {
      if (this.comicPlaneRig) {
        this.comicPlaneRig.group.visible = true;
        this.comicPlaneRig.sonicRig.root.visible = clamped > 0;
      }
      if (this.comicPortalGroup) this.comicPortalGroup.visible = false;
      if (this.comicBurstGroup) this.comicBurstGroup.visible = false;
      if (this.comicSageHolo) this.comicSageHolo.visible = clamped === 0;
      if (this.comicTitanGroup) this.comicTitanGroup.visible = false;
      if (this.comicSuperGroup) this.comicSuperGroup.visible = clamped === 0 || clamped === 3;

      if (clamped === 0) {
        this.unloadClassicGreenHillBackdrop();
        const plazaY = aresGroundHeightAt(0, 48) + 0.52;
        this.hero.root.visible = true;
        this.physics.position.set(0, plazaY, 48);
        this.physics.facingYaw = Math.PI - 0.14;
        this.hero.root.position.set(0, plazaY, 48);
        this.hero.root.rotation.set(0, this.physics.facingYaw, 0);
      } else {
        this.loadClassicGreenHillBackdrop();
        this.hero.root.visible = false;
      }
      this.updateComicDirector(0);
      return;
    }

    this.unloadClassicGreenHillBackdrop();
    if (this.comicPlaneRig) {
      this.comicPlaneRig.group.visible = clamped === 0;
      this.comicPlaneRig.sonicRig.root.visible = true;
    }
    if (this.comicPortalGroup) this.comicPortalGroup.visible = clamped === 0;
    if (this.comicBurstGroup) this.comicBurstGroup.visible = clamped === 1;
    if (this.comicSageHolo) this.comicSageHolo.visible = clamped === 2;
    if (this.comicTitanGroup) this.comicTitanGroup.visible = clamped === 3;
    if (this.comicSuperGroup) this.comicSuperGroup.visible = clamped === 4;

    const cliffY = renderedGroundHeightAt(0, 48) + 0.52;
    if (clamped === 2) {
      this.hero.root.visible = true;
      this.physics.position.set(0, cliffY, 48);
      this.physics.facingYaw = Math.PI - 0.12;
      this.hero.root.position.set(0, cliffY, 48);
      this.hero.root.rotation.set(0, this.physics.facingYaw, 0);
    } else if (clamped === 4) {
      this.hero.root.visible = true;
      this.physics.position.set(0, cliffY, 48);
      this.physics.facingYaw = Math.PI + 0.18;
      this.hero.root.position.set(0, cliffY, 48);
      this.hero.root.rotation.set(0, this.physics.facingYaw, 0);
    } else {
      this.hero.root.visible = false;
    }

    this.updateComicDirector(0);
  }

  public stopComicStory(): void {
    this.unloadClassicGreenHillBackdrop();
    if (!this.comicActive && !this.comicGroup) return;

    if (this.comicGroup) {
      this.scene.remove(this.comicGroup);
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      this.comicGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const m = obj as THREE.Mesh;
          if (m.geometry && !disposedGeos.has(m.geometry)) {
            disposedGeos.add(m.geometry);
            m.geometry.dispose();
          }
          if (Array.isArray(m.material)) {
            for (const mat of m.material) {
              if (mat && !disposedMats.has(mat)) {
                disposedMats.add(mat);
                mat.dispose();
              }
            }
          } else if (m.material && !disposedMats.has(m.material)) {
            disposedMats.add(m.material);
            m.material.dispose();
          }
        }
      });
      this.comicGroup = null;
      this.comicPlaneRig = null;
      this.comicPortalGroup = null;
      this.comicBurstGroup = null;
      this.comicBurstShield = null;
      this.comicBurstEmeralds = [];
      this.comicBurstBeams = [];
      this.comicSageHolo = null;
      this.comicTitanGroup = null;
      this.comicTitanRings = [];
      this.comicSuperGroup = null;
      this.comicSuperAura = null;
      this.comicSuperEmeralds = [];
      this.comicSuperFloorRing = null;
      this.comicSpeedLines = [];
    }

    if (this.comicActive) {
      this.physics.position.copy(this.comicSavedPos);
      this.physics.facingYaw = this.comicSavedYaw;
      this.hero.root.position.copy(this.comicSavedPos);
      this.hero.root.rotation.set(0, this.comicSavedYaw, 0);
      this.hero.root.visible = this.comicSavedVisible;
      this.camera.fov = this.comicSavedFov;
      this.currentFov = this.comicSavedFov;
      this.camera.updateProjectionMatrix();
      this.paused = this.comicSavedPaused;
      this.isTitleMusic = this.comicSavedTitleMusic;
      this.comicActive = false;
    }
  }

  private buildComicActors(): void {
    const root = new THREE.Group();
    const emeraldColors = [0x22c55e, 0x06b6d4, 0x3b82f6, 0xfacc15, 0xef4444, 0xa855f7, 0xf8fafc];

    // Panel 0: Tornado Biplane + giant spinning cyber-portal vortex high over Kronos
    const tornado = createTornadoPlaneModel(this.textures);
    tornado.group.up.set(0, 1, 0);
    tornado.group.scale.setScalar(1.36);
    const lineGeo = new THREE.BoxGeometry(0.06, 0.06, 4.6);
    const lineMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 12; i++) {
      const streak = new THREE.Mesh(lineGeo, lineMat);
      const ang = (i / 12) * Math.PI * 2;
      const rad = 4.4 + (i % 3) * 1.9;
      streak.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.6 + 0.4, ((i * 2.9) % 12) - 6);
      tornado.group.add(streak);
      this.comicSpeedLines.push(streak);
    }
    root.add(tornado.group);
    this.comicPlaneRig = tornado;

    const portalGroup = new THREE.Group();
    portalGroup.position.set(2, 68, -28);
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(13.5, 0.72, 16, 64),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    outerRing.name = 'comicPortalOuter';
    portalGroup.add(outerRing);
    const midRing = new THREE.Mesh(
      new THREE.TorusGeometry(10.2, 0.46, 14, 56),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    midRing.name = 'comicPortalMid';
    portalGroup.add(midRing);
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.34, 12, 48),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    innerRing.name = 'comicPortalInner';
    portalGroup.add(innerRing);
    const coreDisk = new THREE.Mesh(
      new THREE.CircleGeometry(6.4, 48),
      new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    portalGroup.add(coreDisk);
    const shardGeo = new THREE.OctahedronGeometry(0.95, 0);
    for (let i = 0; i < 10; i++) {
      const shard = new THREE.Mesh(
        shardGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x7dd3fc : 0xfde68a,
          transparent: true,
          opacity: 0.86,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      shard.name = `comicPortalShard_${i}`;
      portalGroup.add(shard);
    }
    root.add(portalGroup);
    this.comicPortalGroup = portalGroup;

    // Panel 1: Shattering shield + 7 Chaos Emeralds spiraling outward across Kronos Island
    const burstGroup = new THREE.Group();
    burstGroup.position.set(0, 42, -10);
    const shieldSphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(7.2, 2),
      new THREE.MeshBasicMaterial({
        color: 0xfcd34d,
        wireframe: true,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    burstGroup.add(shieldSphere);
    this.comicBurstShield = shieldSphere;

    const emeraldGeo = new THREE.OctahedronGeometry(1.55, 0);
    const beamGeo = new THREE.CylinderGeometry(0.08, 0.36, 12, 8, 1, true);
    for (let i = 0; i < 7; i++) {
      const color = emeraldColors[i];
      const em = new THREE.Mesh(
        emeraldGeo,
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 1.5,
          roughness: 0.14,
          metalness: 0.35,
        })
      );
      burstGroup.add(em);
      this.comicBurstEmeralds.push(em);

      const beam = new THREE.Mesh(
        beamGeo,
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.44,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      burstGroup.add(beam);
      this.comicBurstBeams.push(beam);
    }
    root.add(burstGroup);
    this.comicBurstGroup = burstGroup;

    // Panel 2: Floating holographic Sage model
    const sageHolo = createSageModel(true);
    sageHolo.scale.setScalar(1.22);
    root.add(sageHolo);
    this.comicSageHolo = sageHolo;

    // Panel 3: Dramatic crimson energy rings framing Titan Giganto at northern Citadel
    const titanGroup = new THREE.Group();
    const ringGeoA = new THREE.TorusGeometry(24, 0.52, 12, 64);
    const ringGeoB = new THREE.TorusGeometry(17.5, 0.38, 12, 56);
    const ringGeoC = new THREE.TorusGeometry(12, 0.32, 12, 48);
    const ringColors = [0xef4444, 0xf97316, 0xfca5a5];
    const ringGeos = [ringGeoA, ringGeoB, ringGeoC];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        ringGeos[i],
        new THREE.MeshBasicMaterial({
          color: ringColors[i],
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = Math.PI * 0.5;
      titanGroup.add(ring);
      this.comicTitanRings.push(ring);
    }
    root.add(titanGroup);
    this.comicTitanGroup = titanGroup;

    // Panel 4: Heroic Super-aura shell + 7 orbiting Chaos Emeralds around Sonic
    const superGroup = new THREE.Group();
    const auraMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 24, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    superGroup.add(auraMesh);
    this.comicSuperAura = auraMesh;

    const floorRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.08, 10, 56),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    floorRing.rotation.x = Math.PI * 0.5;
    superGroup.add(floorRing);
    this.comicSuperFloorRing = floorRing;

    const smallEmGeo = new THREE.OctahedronGeometry(0.42, 0);
    for (let i = 0; i < 7; i++) {
      const color = emeraldColors[i];
      const em = new THREE.Mesh(
        smallEmGeo,
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 1.75,
          roughness: 0.12,
          metalness: 0.3,
        })
      );
      superGroup.add(em);
      this.comicSuperEmeralds.push(em);
    }
    root.add(superGroup);
    this.comicSuperGroup = superGroup;

    this.scene.add(root);
    this.comicGroup = root;
  }

  private updateComicDirector(dt: number): void {
    this.comicPanelTime += dt;
    const t = this.comicPanelTime;
    const idx = this.comicPanelIdx;
    let targetFov = 50;

    if (this.comicMode === 'epilogue') {
      const plane = this.comicPlaneRig;
      if (plane) {
        plane.propeller.rotation.z += dt * 46;
        const pulse = 0.9 + Math.sin(t * 28) * 0.25;
        plane.leftFlame.scale.set(1.05, pulse, 1.05);
        plane.rightFlame.scale.set(1.05, pulse, 1.05);
        for (let qi = 0; qi < plane.sonicRig.quills.length; qi++) {
          const q = plane.sonicRig.quills[qi];
          q.mesh.rotation.x = q.baseRotX - 0.36 + Math.sin(t * 22 + qi) * 0.08;
        }
        for (let si = 0; si < this.comicSpeedLines.length; si++) {
          const streak = this.comicSpeedLines[si];
          streak.visible = idx > 0;
          streak.position.z -= dt * 36;
          if (streak.position.z < -8) streak.position.z += 16;
        }
      }

      if (idx === 0) {
        // Epilogue Panel 1: Peaceful dawn over rescued Ares Central Plaza
        const plazaY = aresGroundHeightAt(0, 48) + 0.52;
        if (this.comicSageHolo) {
          this.comicSageHolo.position.set(-1.75, plazaY + 2.35 + Math.sin(t * 2.5) * 0.22, 44.8);
          this.comicSageHolo.lookAt(this.camera.position);
          const sr1 = this.comicSageHolo.getObjectByName('sageRing1');
          const sr2 = this.comicSageHolo.getObjectByName('sageRing2');
          if (sr1) sr1.rotation.z += dt * 2.6;
          if (sr2) sr2.rotation.y -= dt * 2.1;
        }
        if (plane) {
          const px = Math.sin(t * 0.45) * 9.5;
          const py = plazaY + 12.5 + Math.sin(t * 1.4) * 0.8;
          const pz = 18 + Math.cos(t * 0.45) * 5.0;
          plane.group.position.set(px, py, pz);
          plane.group.lookAt(Math.sin((t + 0.1) * 0.45) * 9.5, py, 18 + Math.cos((t + 0.1) * 0.45) * 5.0);
          plane.group.rotateZ(0.16);
        }
        if (this.comicSuperGroup) {
          this.comicSuperGroup.position.set(0, plazaY + 1.15, 48);
          if (this.comicSuperAura) {
            this.comicSuperAura.scale.setScalar(0.95 + Math.sin(t * 4.5) * 0.1);
          }
          if (this.comicSuperFloorRing) {
            this.comicSuperFloorRing.position.y = -0.95;
            this.comicSuperFloorRing.rotation.z += dt * 1.2;
          }
          for (let i = 0; i < this.comicSuperEmeralds.length; i++) {
            const em = this.comicSuperEmeralds[i];
            const ang = t * 1.2 + (i / 7) * Math.PI * 2;
            em.position.set(Math.cos(ang) * 2.8, Math.sin(t * 2.2 + i) * 0.45 + 0.25, Math.sin(ang) * 2.8);
            em.rotation.y += dt * 2.5;
          }
        }
        const pan = Math.sin(t * 0.32) * 1.4;
        _cutCamPos.set(3.4 + pan, plazaY + 2.4, 54.5);
        _cutCamLook.set(-0.6, plazaY + 2.8, 42.0);
        targetFov = 50;
      } else if (idx === 1) {
        // Epilogue Panel 2: Tornado & Sonic approaching Classic Stage 1-1 Green Hill over the turquoise sea
        const px = Math.sin(t * 0.55) * 2.6;
        const py = 26.5 + Math.sin(t * 1.6) * 0.85;
        const pz = 22 - ((t * 6.5) % 40);
        if (plane) {
          plane.group.position.set(px, py, pz);
          plane.group.lookAt(0, 25, -145);
          plane.group.rotateZ(Math.sin(t * 1.1) * 0.14 - 0.08);
        }
        const drift = Math.sin(t * 0.42) * 2.6;
        _cutCamPos.set(px + 12.0 + drift, py + 4.8, pz + 13.0);
        _cutCamLook.set(0, 22.0, -110);
        targetFov = 56;
      } else if (idx === 2) {
        // Epilogue Panel 3: Soaring straight through Classic Stage 1-1 Giant Checkerboard Loop!
        const loopProg = (t * 0.18) % 1;
        const px = Math.sin(loopProg * Math.PI) * 3.2;
        const py = 23.0 + Math.sin(loopProg * Math.PI) * 3.5;
        const pz = THREE.MathUtils.lerp(-88, -206, loopProg);
        if (plane) {
          plane.group.position.set(px, py, pz);
          plane.group.lookAt(0, 24.5, pz - 42);
          plane.group.rotateZ(-0.22 + Math.sin(t * 1.4) * 0.12);
        }
        _cutCamPos.set(px - 10.5, py + 5.2, pz + 15.5);
        _cutCamLook.set(0, 24.0, -145);
        targetFov = 60;
      } else {
        // Epilogue Panel 4: Golden Dawn flyby with all 7 Chaos Emeralds spiraling toward the horizon
        const flyProg = (t * 0.14) % 1;
        const px = Math.sin(flyProg * Math.PI * 1.2) * 6.0;
        const py = 31.0 + Math.sin(t * 1.4) * 1.0;
        const pz = THREE.MathUtils.lerp(-235, -370, flyProg);
        if (plane) {
          plane.group.position.set(px, py, pz);
          plane.group.lookAt(8, 34, -680);
          plane.group.rotateZ(Math.sin(t * 0.9) * 0.14);
        }
        if (this.comicSuperGroup) {
          this.comicSuperGroup.position.set(px, py + 0.4, pz);
          if (this.comicSuperAura) {
            this.comicSuperAura.scale.setScalar(1.35 + Math.sin(t * 4.5) * 0.14);
          }
          if (this.comicSuperFloorRing) {
            this.comicSuperFloorRing.position.y = -1.2;
            this.comicSuperFloorRing.rotation.z += dt * 1.6;
          }
          for (let i = 0; i < this.comicSuperEmeralds.length; i++) {
            const em = this.comicSuperEmeralds[i];
            const ang = t * 1.65 + (i / 7) * Math.PI * 2;
            em.position.set(Math.cos(ang) * 4.4, Math.sin(t * 2.4 + i) * 0.8 + 0.2, Math.sin(ang) * 4.4);
            em.rotation.y += dt * 3.0;
          }
        }
        _cutCamPos.set(px + 9.5, py + 3.4, pz + 14.5);
        _cutCamLook.set(12, 34, -620);
        targetFov = 54;
      }

      this.camera.position.copy(_cutCamPos);
      this.camera.lookAt(_cutCamLook);
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    if (idx === 0) {
      // Panel 1: Tornado biplane soaring straight toward the spinning sky cyber-portal
      const plane = this.comicPlaneRig;
      const portal = this.comicPortalGroup;
      const px = Math.sin(t * 0.55) * 1.4;
      const py = 65.5 + Math.sin(t * 1.4) * 0.85;
      const pz = 8 - ((t * 2.2) % 8);
      if (plane) {
        plane.group.position.set(px, py, pz);
        plane.group.lookAt(2, 68, -28);
        plane.group.rotateZ(Math.sin(t * 1.1) * 0.16 - 0.12);
        plane.propeller.rotation.z += dt * 46;
        const pulse = 0.9 + Math.sin(t * 28) * 0.25;
        plane.leftFlame.scale.set(1.05, pulse, 1.05);
        plane.rightFlame.scale.set(1.05, pulse, 1.05);
        for (let qi = 0; qi < plane.sonicRig.quills.length; qi++) {
          const q = plane.sonicRig.quills[qi];
          q.mesh.rotation.x = q.baseRotX - 0.36 + Math.sin(t * 22 + qi) * 0.08;
        }
        for (let si = 0; si < this.comicSpeedLines.length; si++) {
          const streak = this.comicSpeedLines[si];
          streak.visible = true;
          streak.position.z -= dt * 36;
          if (streak.position.z < -8) streak.position.z += 16;
        }
      }
      if (portal) {
        const oR = portal.getObjectByName('comicPortalOuter');
        const mR = portal.getObjectByName('comicPortalMid');
        const iR = portal.getObjectByName('comicPortalInner');
        if (oR) oR.rotation.z += dt * 0.7;
        if (mR) mR.rotation.z -= dt * 1.25;
        if (iR) iR.rotation.z += dt * 2.1;
        for (let i = 0; i < 10; i++) {
          const shard = portal.getObjectByName(`comicPortalShard_${i}`);
          if (shard) {
            const ang = t * 0.95 + (i / 10) * Math.PI * 2;
            const rad = 11.2 + Math.sin(t * 2.1 + i) * 2.4;
            shard.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, Math.sin(t * 1.5 + i) * 2.2);
            shard.rotation.x += dt * 2.1;
            shard.rotation.y += dt * 1.6;
          }
        }
        portal.lookAt(px, py, pz + 16);
      }
      const drift = Math.sin(t * 0.42) * 3.4;
      _cutCamPos.set(px + 13.5 + drift, py + 4.4, pz + 13.5);
      _cutCamLook.set(2, 67.5, -24);
      targetFov = 54;
    } else if (idx === 1) {
      // Panel 2: Shattering golden shield & 7 Chaos Emeralds bursting outward over Kronos
      const burst = this.comicBurstGroup;
      if (burst) {
        burst.rotation.y = t * 0.14;
      }
      if (this.comicBurstShield) {
        const pulse = 0.94 + Math.sin(t * 3.2) * 0.16;
        this.comicBurstShield.scale.setScalar(pulse);
        this.comicBurstShield.rotation.y += dt * 0.55;
        this.comicBurstShield.rotation.x += dt * 0.25;
      }
      const cycle = (t * 0.32) % 1;
      for (let i = 0; i < this.comicBurstEmeralds.length; i++) {
        const em = this.comicBurstEmeralds[i];
        const beam = this.comicBurstBeams[i];
        const angle = (i / 7) * Math.PI * 2 + 0.35;
        const spread = 8 + Math.sin(((cycle + i * 0.08) % 1) * Math.PI) * 22;
        const height = Math.sin(angle * 2 + t * 1.1) * 7 + (i % 3) * 2.6 - 2;
        em.position.set(Math.cos(angle) * spread, height, Math.sin(angle) * spread);
        em.rotation.y += dt * 2.6;
        em.rotation.x += dt * 1.4;
        em.scale.set(1.0, 1.32, 1.0);
        if (beam) {
          beam.position.copy(em.position).multiplyScalar(0.65);
          beam.lookAt(em.position);
          beam.rotateX(Math.PI * 0.5);
          beam.scale.set(1, 0.75 + (spread / 30) * 1.25, 1);
        }
      }
      const orb = t * 0.16;
      _cutCamPos.set(Math.sin(orb) * 44, 58 + Math.sin(t * 0.5) * 3, 28 + Math.cos(orb) * 18);
      _cutCamLook.set(0, 40, -10);
      targetFov = 54;
    } else if (idx === 2) {
      // Panel 3: Sonic facing floating holographic Sage on the emerald cliff
      const cliffY = renderedGroundHeightAt(0, 48) + 0.52;
      const sx = -1.65;
      const sy = cliffY + 2.35 + Math.sin(t * 2.6) * 0.22;
      const sz = 44.6;
      if (this.comicSageHolo) {
        this.comicSageHolo.position.set(sx, sy, sz);
        this.comicSageHolo.lookAt(this.camera.position);
        const sr1 = this.comicSageHolo.getObjectByName('sageRing1');
        const sr2 = this.comicSageHolo.getObjectByName('sageRing2');
        if (sr1) sr1.rotation.z += dt * 2.6;
        if (sr2) sr2.rotation.y -= dt * 2.1;
      }
      const pan = Math.sin(t * 0.35) * 0.65;
      _cutCamPos.set(2.85 + pan, cliffY + 2.05, 52.8);
      _cutCamLook.set(-0.65, cliffY + 1.65, 45.6);
      targetFov = 46;
    } else if (idx === 3) {
      // Panel 4: Dramatic low-angle look up at real Titan Giganto at the northern Citadel
      const titan = this.getTitanEnemy();
      const cY = renderedGroundHeightAt(0, -158);
      const tx = titan ? titan.position.x : 0;
      const ty = titan ? titan.position.y : cY;
      const tz = titan ? titan.position.z : -158;
      if (titan) {
        const lArm = titan.mesh.getObjectByName('leftTitanArm');
        const rArm = titan.mesh.getObjectByName('rightTitanArm');
        if (lArm) lArm.rotation.x = -0.58 + Math.sin(t * 2.0) * 0.24;
        if (rArm) rArm.rotation.x = -0.46 - Math.sin(t * 2.0) * 0.24;
      }
      if (this.comicTitanGroup) {
        this.comicTitanGroup.position.set(tx, ty, tz);
        for (let i = 0; i < this.comicTitanRings.length; i++) {
          const ring = this.comicTitanRings[i];
          const phase = ((t * 0.55 + i * 0.33) % 1);
          ring.position.y = 4 + phase * 36;
          const sc = 0.72 + Math.sin(phase * Math.PI) * 0.52;
          ring.scale.setScalar(sc);
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.opacity = 0.28 + Math.sin(phase * Math.PI) * 0.55;
        }
      }
      const sway = Math.sin(t * 0.34) * 6.5;
      _cutCamPos.set(tx + 18 + sway, ty + 8.5, tz + 54);
      _cutCamLook.set(tx, ty + 28, tz);
      targetFov = 48;
    } else {
      // Panel 5: Heroic Sonic surrounded by golden Super-aura & 7 orbiting Chaos Emeralds
      const cliffY = renderedGroundHeightAt(0, 48) + 0.52;
      if (this.comicSuperGroup) {
        this.comicSuperGroup.position.set(0, cliffY + 1.15, 48);
      }
      if (this.comicSuperAura) {
        const pulse = 1.0 + Math.sin(t * 5.2) * 0.12;
        this.comicSuperAura.scale.setScalar(pulse);
      }
      if (this.comicSuperFloorRing) {
        const rp = 0.92 + Math.sin(t * 3.8) * 0.16;
        this.comicSuperFloorRing.position.y = -0.95;
        this.comicSuperFloorRing.scale.setScalar(rp);
        this.comicSuperFloorRing.rotation.z += dt * 1.4;
      }
      for (let i = 0; i < this.comicSuperEmeralds.length; i++) {
        const em = this.comicSuperEmeralds[i];
        const ang = t * 1.45 + (i / 7) * Math.PI * 2;
        const rad = 2.6 + Math.sin(t * 2.1 + i) * 0.25;
        em.position.set(Math.cos(ang) * rad, Math.sin(t * 2.4 + i) * 0.55 + 0.25, Math.sin(ang) * rad);
        em.rotation.y += dt * 3.0;
        em.rotation.x += dt * 1.5;
      }
      const orb = Math.sin(t * 0.36) * 0.34;
      _cutCamPos.set(Math.sin(orb) * 6.2, cliffY + 2.1, 48 + Math.cos(orb) * 6.2);
      _cutCamLook.set(0, cliffY + 1.35, 48);
      targetFov = 46;
    }

    this.camera.position.copy(_cutCamPos);
    this.camera.lookAt(_cutCamLook);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private loadClassicGreenHillBackdrop(): void {
    if (this.classicGreenHillBackdrop) return;
    const built = buildClassicGreenHillBackdropGroup(this.compactMode);
    this.scene.add(built.group);
    this.classicGreenHillBackdrop = built;
    this.world.kronosGroup.visible = false;
    this.ambientParticles.visible = false;
    this.skyDome.visible = false;
    this.scene.background = new THREE.Color(0xf2c994);
    this.scene.fog = new THREE.FogExp2(0xf2c994, 0.00062);
    this.oceanMesh.visible = true;
    this.oceanMesh.position.set(0, -0.35, -380);
    if (this.oceanMat?.uniforms?.uHasDepthMap) {
      this.oceanMat.uniforms.uHasDepthMap.value = 0.0;
    }
    this.updateWeatherSystem(0.016);
  }

  private unloadClassicGreenHillBackdrop(): void {
    if (!this.classicGreenHillBackdrop) return;
    this.scene.remove(this.classicGreenHillBackdrop.group);
    this.classicGreenHillBackdrop.dispose();
    this.classicGreenHillBackdrop = null;
    if (!this.activeCyberStage) {
      this.world.kronosGroup.visible = true;
      this.ambientParticles.visible = this.quality !== 'low';
      this.skyDome.visible = true;
      this.scene.background = null;
      this.oceanMesh.visible = true;
      this.oceanMesh.position.set(0, -0.35, 0);
      this.updateOceanDepthMap(this.currentWorldZone);
      this.updateWeatherSystem(0.016);
    }
  }

  private cleanupCityCutsceneActors(): void {
    this.unloadClassicGreenHillBackdrop();
    if (this.introSageMesh) {
      this.scene.remove(this.introSageMesh);
      this.introSageMesh.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      this.introSageMesh = null;
    }
    if (this.cutsceneActorsGroup) {
      this.scene.remove(this.cutsceneActorsGroup);
      this.cutsceneActorsGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      this.cutsceneActorsGroup = null;
    }
    this.tornadoRig = null;
    this.cutsceneWyvern = null;
    this.cutsceneSage = null;
    this.cutsceneBurstLight = null;
    this.cutsceneChargeOrb = null;
    this.cutsceneHeroAura = null;
    this.cutsceneMissiles.length = 0;
    this.cutsceneSpeedLines.length = 0;
    this.cutsceneExplodeStage = 0;
    this.cutsceneStreamAccum = 0;
    this.cutsceneHoldElapsed = 0;
    this.cutsceneToAresCity = false;
    this.cutsceneCitySwapped = false;
    this.cutsceneEndingFinale = false;
    this.hero.root.visible = true;
  }

  public skipIntroCutscene(): void {
    if (!this.cutsceneActive) return;
    if (this.cutsceneEndingFinale) {
      this.cleanupCityCutsceneActors();
      this.cutsceneActive = false;
      this.paused = true;
      this.isTitleMusic = false;
      this.onCutsceneUpdate?.({
        active: false,
        sceneTitle: '',
        locationLabel: '',
        speaker: '',
        subtitle: '',
        progress: 1,
      });
      this.onVictory();
      return;
    }
    const wasCityTransition = this.cutsceneToAresCity;
    if (wasCityTransition && !this.cutsceneCitySwapped) {
      this.loadAresCityWorldAndState();
    }
    this.cleanupCityCutsceneActors();
    this.cutsceneActive = false;
    this.paused = false;
    this.isTitleMusic = false;
    this.queuedJump = false;
    this.queuedBoost = false;
    this.queuedAttack = false;
    this.queuedStomp = false;
    this.queuedInteract = false;
    this.queuedSuper = false;
    this.keys.clear();
    this.camera.fov = 64;
    this.currentFov = 64;
    this.camera.updateProjectionMatrix();
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    const gy = this.sampleWorldGroundHeight(0, 48) + 0.52;
    this.physics.resetPosition(0, 48, Math.PI);
    this.physics.position.y = gy;
    this.hero.root.position.copy(this.physics.position);
    this.camera.position.set(0, gy + 4.2, 48 + 9.2);
    this.camera.lookAt(0, gy + 1.65, 48);
    if (wasCityTransition || this.currentWorldZone === 'ares_city') {
      this.triggerSageComm(
        'ares_arrive',
        'Акт II · Главное Ядро Ареса. «Виверн» готовит цифровую перезапись архипелага. Найди 7 Эхо-Изумрудов — я на вашей стороне.',
        'warn',
        6.5
      );
    } else {
      this.triggerSageComm(
        'kronos_start',
        'Сигнал SOS Тейлза активен у лагеря. Впереди Первый Монолит — но открыть Кибер-Тюрьму можно лишь победив «Гиганто».',
        'info',
        5.8
      );
    }
    this.onCutsceneUpdate?.({
      active: false,
      sceneTitle: '',
      locationLabel: '',
      speaker: '',
      subtitle: '',
      progress: 1,
    });
    this.onCutsceneFinish?.();
  }

  public startVictoryEndingCutscene(): void {
    if (this.endingCutsceneTriggered) return;
    this.endingCutsceneTriggered = true;
    this.cleanupCityCutsceneActors();
    this.cutsceneToAresCity = false;
    this.cutsceneEndingFinale = true;
    this.cutsceneActive = true;
    this.cutsceneElapsed = 0;
    this.cutsceneVisualTime = 0;
    this.cutsceneHoldElapsed = 0;
    this.lastCutsceneEmit = -1;
    this.paused = true;
    this.isTitleMusic = true;
    this.boostIntensity = 0;
    soundEngine.setHypersonicState(0);

    const actors = new THREE.Group();
    const tornado = createTornadoPlaneModel(this.textures);
    tornado.group.up.set(0, 1, 0);
    tornado.group.scale.setScalar(1.3);
    tornado.sonicRig.root.visible = false; // Sonic stands on the plaza below during Beats 1-2
    actors.add(tornado.group);

    const sageHolo = createSageModel(true);
    sageHolo.scale.setScalar(1.22);
    actors.add(sageHolo);

    const heroAura = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 20, 20),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.25,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    actors.add(heroAura);

    this.scene.add(actors);
    this.cutsceneActorsGroup = actors;
    this.tornadoRig = tornado;
    this.cutsceneSage = sageHolo;
    this.cutsceneHeroAura = heroAura;

    const plazaY = aresGroundHeightAt(0, 48) + 0.52;
    this.physics.resetPosition(0, 48, Math.PI);
    this.physics.position.y = plazaY;
    this.hero.root.position.set(0, plazaY, 48);
    this.hero.root.rotation.set(0, Math.PI, 0);
    this.hero.root.visible = true;

    this.camera.fov = 52;
    this.camera.updateProjectionMatrix();
    this.updateIntroCutscene(0);
  }

  public jumpToAresCityCutscene(): void {
    if (this.activeCyberStage) {
      this.exitCyberStage(false);
    }
    this.startCityTransitionCutscene(true);
  }

  private loadAresCityWorldAndState(): void {
    if (this.cutsceneCitySwapped) return;
    this.cutsceneCitySwapped = true;
    this.currentWorldZone = 'ares_city';
    if (this.terrainMat.userData.shader) {
      this.terrainMat.userData.shader.uniforms.uCityMode.value = 1.0;
    }
    this.skyMat.uniforms.uCityMode.value = 1.0;

    this.oceanMesh.scale.set(1, 1, 1);
    this.oceanMesh.position.set(0, -0.35, 0);
    this.scene.remove(this.world.kronosGroup);
    this.world = buildAresRuinedCityWorld(this.scene, this.textures, this.terrainMat, this.compactMode);
    this.updateOceanDepthMap('ares_city');
    this.physics.setTerrainSamplers(
      false,
      (x, z) => aresGroundHeightAt(x, z),
      (x, z, t) => aresGroundNormalAt(x, z, t)
    );
    this.physics.isSuperForm = false;
    this.hero.setSuperMode(false);
    this.physics.resetPosition(0, 48, Math.PI);
    this.physics.position.y = aresGroundHeightAt(0, 48) + 0.52;
    this.titanPhase2Announced = false;
    this.raceActive = false;
    this.raceGateIdx = 0;
    this.raceTimeLeft = 0;
    this.raceCompleted = false;
    this.rescuedKocos = 0;
    this.activatedObelisks = 0;
    this.defeatedPatrolSet.clear();
    this.npcGreetCooldowns.clear();
    this.sageComm = null;
    this.sageCommTimer = 0;
    this.sageRelocated = false;
    this.boostTrailLen = 0;

    this.emeralds = 0;
    this.emeraldMissions = [
      {
        id: 'ares_em_1',
        index: 0,
        name: 'Изумруд Центральной Плазы',
        emeraldColor: '#10ff68',
        emeraldHex: 0x10ff68,
        emeraldName: 'Зелёный Изумруд Ареса',
        objective: 'Собери Изумруд в центре разрушенной плазы',
        hint: 'Центральный перекрёсток (X: 0, Z: 22)',
        completed: false,
        position: { x: 0, y: aresGroundHeightAt(0, 22) + 2.2, z: 22 },
      },
      {
        id: 'ares_em_2',
        index: 1,
        name: 'Изумруд Восточной Эстакады',
        emeraldColor: '#00e5ff',
        emeraldHex: 0x00e5ff,
        emeraldName: 'Голубой Изумруд Ареса',
        objective: 'Запрыгни или прокатись по рельсу на восточную эстакаду',
        hint: 'Восточная эстакада (X: 86, Z: 12)',
        completed: false,
        position: { x: 86, y: aresGroundHeightAt(86, 12) + 16.5, z: 12 },
      },
      {
        id: 'ares_em_3',
        index: 2,
        name: 'Изумруд Крыши Небоскрёба',
        emeraldColor: '#ffd700',
        emeraldHex: 0xffd700,
        emeraldName: 'Золотой Изумруд Ареса',
        objective: 'Взбеги с [Shift] по фасаду Западного Небоскрёба',
        hint: 'Крыша Западной башни (X: -100, Z: 65)',
        completed: false,
        position: { x: -100, y: aresGroundHeightAt(-100, 65) + 58.0, z: 65 },
      },
      {
        id: 'ares_em_4',
        index: 3,
        name: 'Изумруд Цитадели Виверна',
        emeraldColor: '#ff4500',
        emeraldHex: 0xff4500,
        emeraldName: 'Алый Изумруд Ареса',
        objective: 'Спустись в северную цитадель босса Виверна',
        hint: 'Логово Виверна (X: 0, Z: -138)',
        completed: false,
        position: { x: 0, y: aresGroundHeightAt(0, -138) + 2.5, z: -138 },
      },
      {
        id: 'ares_em_5',
        index: 4,
        name: 'Изумруд Финансовой Башни',
        emeraldColor: '#9370db',
        emeraldHex: 0x9370db,
        emeraldName: 'Фиолетовый Изумруд Ареса',
        objective: 'Покори 66-метровый небоскрёб Финансового Сектора',
        hint: 'Восточная башня (X: 140, Z: -60)',
        completed: false,
        position: { x: 140, y: aresGroundHeightAt(140, -60) + 68.0, z: -60 },
      },
      {
        id: 'ares_em_6',
        index: 5,
        name: 'Изумруд Западного Моста',
        emeraldColor: '#ff69b4',
        emeraldHex: 0xff69b4,
        emeraldName: 'Розовый Изумруд Ареса',
        objective: 'Доберись по западной разрушенной автостраде',
        hint: 'Западная эстакада (X: -88, Z: 18)',
        completed: false,
        position: { x: -88, y: aresGroundHeightAt(-88, 18) + 15.5, z: 18 },
      },
      {
        id: 'ares_em_7',
        index: 6,
        name: 'Изумруд Южного Перехода',
        emeraldColor: '#00ffff',
        emeraldHex: 0x00ffff,
        emeraldName: 'Бирюзовый Изумруд Ареса',
        objective: 'На разрушенном южном мосту над каналом',
        hint: 'Южный переход (X: 0, Z: 132)',
        completed: false,
        position: { x: 0, y: aresGroundHeightAt(0, 132) + 12.5, z: 132 },
      },
    ];
    this.advanceChapter(4, 'Глава V: Заросший Город Арес — Собери 7 Изумрудов!');
  }

  public startCityTransitionCutscene(forceRestart = false): void {
    if (!forceRestart && this.currentWorldZone !== 'kronos') return;
    this.clearSkyBrawlBots();
    this.clearWorldEvents();
    this.cleanupCityCutsceneActors();

    // Ensure we start Act II transition from Kronos Island so Tornado launches off Kronos and crosses the sea!
    if (this.currentWorldZone !== 'kronos') {
      this.currentWorldZone = 'kronos';
      if (this.terrainMat.userData.shader) {
        this.terrainMat.userData.shader.uniforms.uCityMode.value = 0.0;
      }
      this.scene.remove(this.world.kronosGroup);
      this.oceanMesh.scale.set(1, 1, 1);
      this.oceanMesh.position.set(0, -0.35, 0);
      this.world = buildKronosWorld(this.scene, this.textures, this.terrainMat, this.compactMode);
      this.updateOceanDepthMap('kronos');
      this.physics.setTerrainSamplers(
        true,
        (x, z, curY, prevY) => this.sampleWorldGroundHeight(x, z, curY, prevY),
        (x, z, t) => this.sampleWorldGroundNormal(x, z, t)
      );
    }

    this.cutsceneToAresCity = true;
    this.cutsceneCitySwapped = false;
    this.cutsceneActive = true;
    this.cutsceneElapsed = 0;
    this.cutsceneVisualTime = 0;
    this.cutsceneHoldElapsed = 0;
    this.lastCutsceneEmit = -1;
    this.cutsceneLaserTriggered = false;
    this.cutsceneVfxAccum = 0;
    this.cutsceneStreamAccum = 0;
    this.cutsceneExplodeStage = 0;
    this.paused = true;
    this.isTitleMusic = false;
    this.camera.fov = 58;
    this.currentFov = 58;
    this.camera.updateProjectionMatrix();

    // Build 3D Flight Cutscene Actors (Tornado Biplane + Sonic on Wing + Tails Pilot + Wyvern Ambush + Rich VFX)
    const actors = new THREE.Group();
    const tornado = createTornadoPlaneModel(this.textures);
    tornado.group.up.set(0, 1, 0);
    tornado.group.scale.setScalar(1.38);
    actors.add(tornado.group);

    // Speed-streak wind lines mounted relative to Tornado's flight envelope
    const speedLineGeo = new THREE.BoxGeometry(0.06, 0.06, 5.2);
    const speedLineMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 14; i++) {
      const streak = new THREE.Mesh(speedLineGeo, speedLineMat);
      const ang = (i / 14) * Math.PI * 2;
      const rad = 4.6 + (i % 3) * 2.1;
      streak.position.set(Math.cos(ang) * rad, Math.sin(ang) * (rad * 0.65) + 0.5, ((i * 3.7) % 14) - 7);
      tornado.group.add(streak);
      this.cutsceneSpeedLines.push(streak);
    }

    const wyvern = createWyvernModel();
    wyvern.up.set(0, 1, 0);
    wyvern.visible = false;
    const shield = wyvern.getObjectByName('titanShieldMesh');
    if (shield) shield.visible = false;
    wyvern.position.set(16, 62, -24);
    actors.add(wyvern);

    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.9,
      metalness: 0.0,
      transparent: true,
      opacity: 0.62,
    });
    const cloudGeo = new THREE.DodecahedronGeometry(11.0, 1);
    // Cloud bank #1: Coastal Sea-Mist Wall right at the sea-to-city border (z = -1700..-1920)
    for (let i = 0; i < 18; i++) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.position.set(Math.sin(i * 1.7) * 95, 22 + (i % 4) * 9, -1720 - i * 14);
      puff.scale.set(2.5, 0.85, 2.0);
      actors.add(puff);
    }
    // Cloud bank #2: Upper Sky Clouds above Ares City (z = 140..300)
    for (let i = 0; i < 18; i++) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.position.set(Math.sin(i * 2.1) * 85, 68 + (i % 4) * 8, 290 - i * 10);
      puff.scale.set(2.2, 0.78, 1.8);
      actors.add(puff);
    }

    // Dynamic Cutscene Burst PointLight (illuminates Tornado, Sonic & nearby towers during laser/explosions)
    const burstLight = new THREE.PointLight(0xff4422, 0, 180, 1.4);
    actors.add(burstLight);
    this.cutsceneBurstLight = burstLight;

    // Wyvern Plasma Charge Orb
    const chargeOrb = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 18, 18),
      new THREE.MeshBasicMaterial({
        color: 0xff2244,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    chargeOrb.visible = false;
    actors.add(chargeOrb);
    this.cutsceneChargeOrb = chargeOrb;

    // 4 Crimson Plasma Missiles streaking past Tornado in Act 3
    const missileGeo = new THREE.ConeGeometry(0.42, 3.2, 10);
    missileGeo.rotateX(Math.PI / 2);
    const missileMat = new THREE.MeshBasicMaterial({
      color: 0xff3b5c,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let m = 0; m < 4; m++) {
      const missile = new THREE.Mesh(missileGeo, missileMat);
      missile.visible = false;
      actors.add(missile);
      this.cutsceneMissiles.push(missile);
    }

    // Sonic Blazing Spin-Dash Aura Sphere during Act 4 Wing Leap
    const heroAura = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 20, 18),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    heroAura.visible = false;
    actors.add(heroAura);
    this.cutsceneHeroAura = heroAura;

    this.scene.add(actors);
    this.cutsceneActorsGroup = actors;
    this.tornadoRig = tornado;
    this.cutsceneWyvern = wyvern;

    // Holographic Sage intercepts Tornado mid-flight in Act II
    const csSage = createSageModel(true);
    csSage.visible = false;
    actors.add(csSage);
    this.cutsceneSage = csSage;

    this.hero.root.visible = false;
    this.updateIntroCutscene(0);
  }

  private getCutsceneLineAt(t: number): { speaker: string; subtitle: string; totalDur: number } {
    if (this.cutsceneEndingFinale) {
      const totalDur = 35.0;
      if (t < 8.4) {
        return {
          speaker: 'Соник',
          subtitle: 'Виверн повержен! Главное Ядро распадается — цифровой шторм над обоими островами наконец рассеивается!',
          totalDur,
        };
      }
      if (t < 16.4) {
        return {
          speaker: 'Сейдж',
          subtitle: 'Сеть Древних исцелена. Спасибо, Соник и Тейлз — вы остановили цифровую перезапись и спасли мой мир.',
          totalDur,
        };
      }
      if (t < 23.8) {
        return {
          speaker: 'Тейлз',
          subtitle: 'Смотри, Соник! Я подвожу «Торнадо» к плазе — залезай на крыло, летим к Зелёным Холмам!',
          totalDur,
        };
      }
      return {
        speaker: 'Соник',
        subtitle: 'Семь Изумрудов, два титана и спасённый мир... До встречи, Арес! Полный ход — в сторону Зелёных Холмов!',
        totalDur,
      };
    }

    if (this.cutsceneToAresCity) {
      const totalDur = 56.0;
      if (t < 8.5) {
        return {
          speaker: 'Тейлз',
          subtitle: 'Спасибо, что вытащил меня из Кибер-Тюрьмы! Но сбой не утих — Главное Ядро сети ждёт за северным морем!',
          totalDur,
        };
      }
      if (t < 15.8) {
        return {
          speaker: 'Соник',
          subtitle: 'Полный форсаж над волнами! Летим в Заросший Город Арес — не дадим сбою перезаписать этот мир!',
          totalDur,
        };
      }
      if (t < 22.4) {
        return {
          speaker: 'Тейлз',
          subtitle: 'Мы на месте! Вот он — древний мегаполис, где скрыто Главное Ядро сбоя!',
          totalDur,
        };
      }
      if (t < 31.2) {
        return {
          speaker: 'Сейдж',
          subtitle: 'Я больше не ваш враг. «Виверн» вышел из-под контроля и запускает цифровую перезапись архипелага — остановите его!',
          totalDur,
        };
      }
      if (t < 38.6) {
        return {
          speaker: 'Сейдж',
          subtitle: 'Зафиксирован критический тепловой выброс! Виверн нацелил плазменный луч прямо на ваш биплан!',
          totalDur,
        };
      }
      if (t < 42.6) {
        return {
          speaker: 'Тейлз',
          subtitle: 'ТРЕВОГА! Уклониться не выйдет — держись, Соник!',
          totalDur,
        };
      }
      if (t < 48.2) {
        return {
          speaker: 'Соник',
          subtitle: 'Правое крыло подбито! Уводи «Торнадо», Тейлз — я прыгаю прямо на площадь!',
          totalDur,
        };
      }
      return {
        speaker: 'Соник',
        subtitle: 'Соберу все 7 Эхо-Изумрудов, разрушу Главное Ядро и закрою эту историю раз и навсегда!',
        totalDur,
      };
    }

    const totalDur = CUTSCENE_TOTAL_DURATION;
    if (t < 14.0) {
      return {
        speaker: 'Хроника Звездопада',
        subtitle: 'Веками архипелаг Звёздного Рубежа хранил руины Древних, пока сияние семи Изумрудов Хаоса не пробудило остров Кронос...',
        totalDur,
      };
    }
    if (t < 24.8) {
      return {
        speaker: 'Тейлз (Сигнал SOS)',
        subtitle: 'Соник! Меня заперло в цифровом пространстве острова! Собери 7 Изумрудов Хаоса и победи «Гиганто», чтобы пробить портал и спасти меня!',
        totalDur,
      };
    }
    if (t < 35.0) {
      return {
        speaker: 'Сейдж',
        subtitle: 'Предупреждение. Колосс «Гиганто» активирован. Ни одна обычная атака не пробьёт его барьер — требуется сила Супер-Формы.',
        totalDur,
      };
    }
    if (t < 43.0) {
      return {
        speaker: 'Соник',
        subtitle: 'Колоссальный Титан и семь Изумрудов по всему острову? Значит, пора выжать полную скорость!',
        totalDur,
      };
    }
    return {
      speaker: 'Соник',
      subtitle: 'Погнали! Первый Монолит ждёт!',
      totalDur,
    };
  }

  private updateIntroCutscene(dt: number): void {
    this.cutsceneVisualTime += dt;
    if (dt > 0) {
      const curLine = this.getCutsceneLineAt(this.cutsceneElapsed);
      const nextElapsed = this.cutsceneElapsed + dt;
      const nextLine = this.getCutsceneLineAt(nextElapsed);
      const crossingBoundary =
        nextElapsed >= curLine.totalDur ||
        nextLine.speaker !== curLine.speaker ||
        nextLine.subtitle !== curLine.subtitle;
      if (
        crossingBoundary &&
        this.cutsceneHoldElapsed < 7.0 &&
        voiceEngine.isSpeakingLine(curLine.speaker, curLine.subtitle)
      ) {
        this.cutsceneHoldElapsed += dt;
      } else {
        this.cutsceneHoldElapsed = 0;
        this.cutsceneElapsed = nextElapsed;
      }
    }
    const t = this.cutsceneElapsed;
    const vt = this.cutsceneVisualTime;

    if (this.cutsceneEndingFinale) {
      const TOTAL_ENDING = 35.0;
      if (t >= TOTAL_ENDING) {
        this.skipIntroCutscene();
        return;
      }
      const plazaY = aresGroundHeightAt(0, 48) + 0.52;
      const coreY = aresGroundHeightAt(0, -165);
      const tornado = this.tornadoRig;
      const sage = this.cutsceneSage;
      const aura = this.cutsceneHeroAura;
      let sceneTitle = 'ФИНАЛ · РАССВЕТ НАД АРЕСОМ';
      let locationLabel = 'Заросший Город Арес · Главное Ядро';
      let speaker = 'Сейдж';
      let subtitle = '';
      let targetFov = 50;

      if (tornado) {
        tornado.propeller.rotation.z += dt * 42;
        const pulse = 0.86 + Math.sin(vt * 28) * 0.22;
        tornado.leftFlame.scale.set(1.0, pulse, 1.0);
        tornado.rightFlame.scale.set(1.0, pulse, 1.0);
      }
      if (sage) {
        const sr1 = sage.getObjectByName('sageRing1');
        const sr2 = sage.getObjectByName('sageRing2');
        if (sr1) sr1.rotation.z += dt * 2.4;
        if (sr2) sr2.rotation.y -= dt * 1.9;
      }
      if (aura) {
        aura.position.set(0, plazaY + 1.2, 48);
        aura.scale.setScalar(0.95 + Math.sin(vt * 4.5) * 0.14);
      }

      if (t < 8.4) {
        const k = THREE.MathUtils.smoothstep(t / 8.4, 0, 1);
        sceneTitle = 'РАЗРУШЕНИЕ ГЛАВНОГО ЯДРА';
        locationLabel = 'Северная Цитадель Ареса';
        speaker = 'Соник';
        subtitle = 'Виверн повержен! Главное Ядро распадается — цифровой шторм над обоими островами наконец рассеивается!';
        if (Math.random() < 0.45) {
          this.spawnVfxBurst(
            (Math.random() - 0.5) * 28,
            coreY + 14 + Math.random() * 22,
            -165 + (Math.random() - 0.5) * 18,
            4,
            Math.random() < 0.5 ? 0xfde047 : 0x38bdf8,
            14,
            1.6
          );
        }
        if (tornado) {
          tornado.group.visible = false;
          tornado.sonicRig.root.visible = false;
        }
        this.hero.root.visible = true;
        if (sage) sage.visible = false;
        if (aura) aura.visible = false;
        _cutCamPos.set(
          THREE.MathUtils.lerp(42, -26, k),
          THREE.MathUtils.lerp(coreY + 18, coreY + 46, k),
          THREE.MathUtils.lerp(-95, -82, k)
        );
        _cutCamLook.set(0, coreY + 22, -165);
        targetFov = THREE.MathUtils.lerp(56, 48, k);
      } else if (t < 23.8) {
        const k = THREE.MathUtils.smoothstep((t - 8.4) / 15.4, 0, 1);
        const isTailsLine = t >= 16.4;
        sceneTitle = 'СПАСЁННЫЙ МИР';
        locationLabel = 'Центральная Плаза · Союзники вместе';
        speaker = isTailsLine ? 'Тейлз' : 'Сейдж';
        subtitle = isTailsLine
          ? 'Смотри, Соник! Я подвожу «Торнадо» к плазе — залезай на крыло, летим к Зелёным Холмам!'
          : 'Сеть Древних исцелена. Спасибо, Соник и Тейлз — вы остановили цифровую перезапись и спасли мой мир.';
        if (tornado) {
          tornado.group.visible = true;
          tornado.sonicRig.root.visible = false;
          const px = THREE.MathUtils.lerp(-42, 11, k);
          const py = THREE.MathUtils.lerp(plazaY + 34, plazaY + 9.5, k) + Math.sin(vt * 2.2) * 0.5;
          const pz = THREE.MathUtils.lerp(-48, 36, k);
          tornado.group.position.set(px, py, pz);
          tornado.group.lookAt(px + 6, py - 1.5, pz + 24);
          tornado.group.rotateZ(Math.sin(vt * 1.4) * 0.08);
        }
        this.hero.root.visible = true;
        if (sage) {
          sage.visible = true;
          sage.position.set(-2.2, plazaY + 2.3 + Math.sin(vt * 2.8) * 0.25, 45.2);
          sage.lookAt(this.camera.position);
        }
        if (aura) aura.visible = true;
        _cutCamPos.set(
          THREE.MathUtils.lerp(7.5, -5.5, k),
          THREE.MathUtils.lerp(plazaY + 3.4, plazaY + 5.2, k),
          THREE.MathUtils.lerp(56.5, 58.0, k)
        );
        _cutCamLook.set(0.5, plazaY + 2.2, 42);
        targetFov = 48;
      } else {
        this.loadClassicGreenHillBackdrop();
        const k = THREE.MathUtils.smoothstep((t - 23.8) / (TOTAL_ENDING - 23.8), 0, 1);
        sceneTitle = 'ФИНАЛ · КУРС НА ЗЕЛЁНЫЕ ХОЛМЫ';
        locationLabel = 'Классика 1-1 · Зелёные Холмы';
        speaker = 'Соник';
        subtitle = 'Семь Изумрудов, два титана и спасённый мир... До встречи, Арес! Полный ход — в сторону Зелёных Холмов!';
        // Sonic hops onto Tornado's wing and soars through Classic Stage 1-1 Green Hill!
        this.hero.root.visible = false;
        if (aura) aura.visible = false;
        if (sage) sage.visible = false;
        if (tornado) {
          tornado.group.visible = true;
          tornado.sonicRig.root.visible = true;
          for (let qi = 0; qi < tornado.sonicRig.quills.length; qi++) {
            const q = tornado.sonicRig.quills[qi];
            q.mesh.rotation.x = q.baseRotX - 0.3 + Math.sin(vt * 20 + qi) * 0.08;
          }
          const tx = Math.sin(k * Math.PI * 1.4) * 5.2;
          const ty = THREE.MathUtils.lerp(18.5, 26.5, k) + Math.sin(vt * 2.0) * 0.65;
          const tz = THREE.MathUtils.lerp(14, -310, k);
          tornado.group.position.set(tx, ty, tz);
          tornado.group.lookAt(tx * 0.4, 26.0, tz - 80);
          tornado.group.rotateZ(THREE.MathUtils.lerp(-0.18, 0.1, k));

          this.cutsceneStreamAccum += dt;
          if (this.cutsceneStreamAccum >= 0.03) {
            this.cutsceneStreamAccum = 0;
            tornado.group.getWorldDirection(_cutForward);
            tornado.exhaustAnchorL.getWorldPosition(_exhLPos);
            tornado.exhaustAnchorR.getWorldPosition(_exhRPos);
            this.spawnVfx(_exhLPos.x, _exhLPos.y, _exhLPos.z, -_cutForward.x * 12, -_cutForward.y * 12, -_cutForward.z * 12, 0xfef08a, 1.0, 0.42);
            this.spawnVfx(_exhRPos.x, _exhRPos.y, _exhRPos.z, -_cutForward.x * 12, -_cutForward.y * 12, -_cutForward.z * 12, 0x38bdf8, 1.0, 0.42);
          }

          _cutCamPos.set(
            tx - 11.5 * (1 - k * 0.35),
            ty + 4.8,
            tz + 17.5
          );
          _cutCamLook.set(tx * 0.35, THREE.MathUtils.lerp(22, 30, k), tz - 120);
        }
        targetFov = THREE.MathUtils.lerp(52, 60, k);
      }

      this.camera.position.copy(_cutCamPos);
      this.camera.lookAt(_cutCamLook);
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }
      if (t - this.lastCutsceneEmit >= 0.06 || dt === 0) {
        this.lastCutsceneEmit = t;
        this.onCutsceneUpdate?.({
          active: true,
          sceneTitle,
          locationLabel,
          speaker,
          subtitle,
          progress: Math.min(1, t / TOTAL_ENDING),
        });
      }
      return;
    }

    if (this.cutsceneToAresCity) {
      const TOTAL_CITY_CUTSCENE = 56.0;
      if (t >= TOTAL_CITY_CUTSCENE) {
        this.skipIntroCutscene();
        return;
      }

      const tornado = this.tornadoRig;
      const wyvern = this.cutsceneWyvern;
      const plazaY = aresGroundHeightAt(0, 48) + 0.52;

      // Animate Tornado propeller, dual afterburners, speed streaks & Sonic's windblown quills
      if (tornado) {
        tornado.propeller.rotation.z += dt * 48;
        const pulse = 0.88 + Math.sin(vt * 32) * 0.28;
        tornado.leftFlame.scale.set(1.05, pulse, 1.05);
        tornado.rightFlame.scale.set(1.05, pulse, 1.05);
        for (let qi = 0; qi < tornado.sonicRig.quills.length; qi++) {
          const q = tornado.sonicRig.quills[qi];
          q.mesh.rotation.x = q.baseRotX - 0.34 + Math.sin(vt * 24 + qi) * 0.08;
        }
        for (let si = 0; si < this.cutsceneSpeedLines.length; si++) {
          const streak = this.cutsceneSpeedLines[si];
          streak.visible = t < 48.2;
          streak.position.z -= dt * 42;
          if (streak.position.z < -9) streak.position.z += 18;
        }
      }
      if (wyvern) {
        const lw = wyvern.getObjectByName('leftWyvernWing');
        const rw = wyvern.getObjectByName('rightWyvernWing');
        const tail = wyvern.getObjectByName('wyvernTail');
        const flap = Math.sin(vt * 4.8) * 0.4;
        if (lw) lw.rotation.z = flap;
        if (rw) rw.rotation.z = -flap;
        if (tail) tail.rotation.y = Math.sin(vt * 3.4) * 0.24;
      }

      let sceneTitle = 'ПОЛЁТ К ГОРОДУ АРЕС';
      let locationLabel = 'Северное побережье Острова Кронос';
      let speaker = 'Тейлз';
      let subtitle = '';
      let targetFov = 58;

      if (t < 8.5) {
        // BEAT 1: Departure off Kronos Island's northern hills looking out over the sea toward the distant Ruined City!
        const k = THREE.MathUtils.smoothstep(t / 8.5, 0, 1);
        sceneTitle = 'ПОБЕГ С КРОНОСА · ТЕЙЛЗ СВОБОДЕН';
        locationLabel = 'Северное побережье Кроноса · Курс на Акт II';
        speaker = 'Тейлз';
        subtitle = 'Спасибо, что вытащил меня из Кибер-Тюрьмы! Но сбой не утих — Главное Ядро сети ждёт за северным морем!';

        _tornadoPos.set(
          THREE.MathUtils.lerp(-18, 8, k),
          THREE.MathUtils.lerp(66, 36, k) + Math.sin(vt * 2.1) * 0.9,
          THREE.MathUtils.lerp(-220, -980, k)
        );
        if (tornado) {
          _tornadoPrevPos.copy(tornado.group.position);
          tornado.group.position.copy(_tornadoPos);
          tornado.group.lookAt(_tornadoPos.x + 4, _tornadoPos.y - 5, _tornadoPos.z - 60);
          tornado.group.rotateZ(Math.sin(vt * 1.5) * 0.12);
        }
        if (wyvern) wyvern.visible = false;
        if (this.cutsceneBurstLight) this.cutsceneBurstLight.intensity = 0;

        _cutCamPos.set(
          _tornadoPos.x + THREE.MathUtils.lerp(13, -10, k),
          _tornadoPos.y + THREE.MathUtils.lerp(4.2, 5.2, k),
          _tornadoPos.z + THREE.MathUtils.lerp(16, 17, k)
        );
        _cutCamLook.set(_tornadoPos.x * 0.5, _tornadoPos.y - 2.0, -2100);
        targetFov = 58;
      } else if (t < 15.8) {
        // BEAT 2: Supersonic Low-Altitude Ocean Crossing straight toward the ruined sea-bridge & skyscrapers across the sea!
        const k = THREE.MathUtils.smoothstep((t - 8.5) / 7.3, 0, 1);
        sceneTitle = 'ПЕРЕЛЁТ К ГЛАВНОМУ ЯДРУ';
        locationLabel = 'Северный пролив · Финальный Акт';
        speaker = 'Соник';
        subtitle = 'Полный форсаж над волнами! Летим в Заросший Город Арес — не дадим сбою перезаписать этот мир!';

        _tornadoPos.set(
          THREE.MathUtils.lerp(8, 0, k) + Math.sin(k * Math.PI * 2) * 14,
          THREE.MathUtils.lerp(24, 14, Math.sin(k * Math.PI * 0.7)) + THREE.MathUtils.lerp(0, 18, Math.pow(k, 2.2)),
          THREE.MathUtils.lerp(-980, -1860, k)
        );
        if (tornado) {
          tornado.group.position.copy(_tornadoPos);
          tornado.group.lookAt(0, _tornadoPos.y + (k > 0.7 ? 12 : -1), _tornadoPos.z - 75);
          tornado.group.rotateZ(-Math.cos(k * Math.PI * 2) * 0.22);
        }
        if (wyvern) wyvern.visible = false;

        if (_tornadoPos.z < -1200 && _tornadoPos.y < 32 && Math.random() < 0.85) {
          this.spawnVfx(
            _tornadoPos.x - 3.2,
            0.35,
            _tornadoPos.z + 6,
            -8 - Math.random() * 5,
            5 + Math.random() * 6,
            12,
            Math.random() < 0.65 ? 0xe0f2fe : 0x38bdf8,
            1.7,
            0.62
          );
          this.spawnVfx(
            _tornadoPos.x + 3.2,
            0.35,
            _tornadoPos.z + 6,
            8 + Math.random() * 5,
            5 + Math.random() * 6,
            12,
            Math.random() < 0.65 ? 0xe0f2fe : 0x38bdf8,
            1.7,
            0.62
          );
        }

        _cutCamPos.set(
          _tornadoPos.x - 9.5,
          Math.max(4.5, _tornadoPos.y + 3.2),
          _tornadoPos.z + 15.5
        );
        _cutCamLook.set(_tornadoPos.x * 0.4, _tornadoPos.y + 4, -2280);
        targetFov = 68;
      } else if (t < 31.2) {
        // Seamless world swap into Act II: Overgrown City Ares right as Tornado punches through the coastal mist wall!
        if (!this.cutsceneCitySwapped) {
          this.loadAresCityWorldAndState();
          this.spawnShockwave(new THREE.Vector3(0, 76, 280), 0xe0f2fe, 22);
          this.spawnVfxBurst(0, 76, 280, 32, 0xf1f5f9, 18, 1.9);
          soundEngine.playBoost(true);
        }

        // BEAT 3 (ACT II BEGINS): Swooping Canyon Dive right between the 4K mossy skyscrapers & jungle canopy!
        const k = THREE.MathUtils.smoothstep((t - 15.8) / 15.4, 0, 1);
        const isSageSpeaking = t >= 22.4;
        sceneTitle = 'АКТ II · ФИНАЛ · ГОРОД АРЕС';
        locationLabel = 'Пролёт между небоскрёбами и джунглями';
        speaker = isSageSpeaking ? 'Сейдж' : 'Тейлз';
        subtitle = isSageSpeaking
          ? 'Я больше не ваш враг. «Виверн» вышел из-под контроля и запускает цифровую перезапись архипелага — остановите его!'
          : 'Мы на месте! Вот он — древний мегаполис, где скрыто Главное Ядро сбоя!';

        const tx = Math.sin(k * Math.PI * 1.4) * 34;
        const ty = THREE.MathUtils.lerp(82, 44, k) + Math.sin(vt * 3.0) * 0.8;
        const tz = THREE.MathUtils.lerp(275, 74, k);
        _tornadoPos.set(tx, ty, tz);

        if (tornado) {
          tornado.group.position.copy(_tornadoPos);
          const nextX = Math.sin((k + 0.05) * Math.PI * 1.4) * 34;
          tornado.group.lookAt(nextX, ty - 2.2, tz - 28);
          tornado.group.rotateZ(-Math.cos(k * Math.PI * 1.4) * 0.42);
        }
        if (this.cutsceneSage) {
          this.cutsceneSage.visible = isSageSpeaking;
          this.cutsceneSage.position.set(tx - 4.4, ty + 1.5 + Math.sin(vt * 4) * 0.3, tz + 3.2);
          this.cutsceneSage.lookAt(tx - 11.5, ty + 4.8, tz + 15.5);
          const sr1 = this.cutsceneSage.getObjectByName('sageRing1');
          const sr2 = this.cutsceneSage.getObjectByName('sageRing2');
          if (sr1) sr1.rotation.z += dt * 3.2;
          if (sr2) sr2.rotation.y -= dt * 2.5;
        }
        if (wyvern) {
          wyvern.visible = k > 0.65;
          wyvern.position.set(14, 58, -16);
          wyvern.lookAt(_tornadoPos);
        }
        if (this.cutsceneBurstLight) this.cutsceneBurstLight.intensity = 0;

        _cutCamPos.set(tx - 11.5, ty + 4.8, tz + 15.5);
        _cutCamLook.set(tx * 0.6, ty - 3.5, tz - 36);
        targetFov = 70;
      } else if (t < 48.2) {
        // BEAT 4: Wyvern Ambush! Plasma Charge + Missile Barrage + Laser Strike + Multi-Stage Wing Explosions!
        if (!this.cutsceneCitySwapped) {
          this.loadAresCityWorldAndState();
        }
        const k = THREE.MathUtils.smoothstep((t - 31.2) / 17.0, 0, 1);
        sceneTitle = 'АКТ II · ЗАСАДА КОЛОССА ВИВЕРНА';
        locationLabel = 'Небо над Центральной Плазой Ареса';
        const isTailsPanic = t >= 38.6 && t < 42.6;
        const isSonicHit = t >= 42.6;
        speaker = isSonicHit ? 'Соник' : isTailsPanic ? 'Тейлз' : 'Сейдж';
        subtitle = isSonicHit
          ? 'Правое крыло подбито! Уводи «Торнадо», Тейлз — я прыгаю прямо на площадь!'
          : isTailsPanic
          ? 'ТРЕВОГА! Уклониться не выйдет — держись, Соник!'
          : 'Зафиксирован критический тепловой выброс! Виверн нацелил плазменный луч прямо на ваш биплан!';

        const tx = THREE.MathUtils.lerp(18, -14, k);
        const ty = THREE.MathUtils.lerp(44, 29, k) - Math.sin(k * Math.PI) * 3.5;
        const tz = THREE.MathUtils.lerp(74, 44, k);
        _tornadoPos.set(tx, ty, tz);
        if (this.cutsceneSage) {
          this.cutsceneSage.visible = t < 40.5;
          this.cutsceneSage.position.set(tx - 4.2, ty + 2.0 + Math.sin(vt * 4.5) * 0.28, tz + 3.0);
          this.cutsceneSage.lookAt(tx - 16, ty + 7.5, tz + 18);
          const sr1 = this.cutsceneSage.getObjectByName('sageRing1');
          const sr2 = this.cutsceneSage.getObjectByName('sageRing2');
          if (sr1) sr1.rotation.z += dt * 3.8;
          if (sr2) sr2.rotation.y -= dt * 3.0;
        }

        if (tornado) {
          tornado.group.position.copy(_tornadoPos);
          tornado.group.lookAt(tx - 14, ty - 4.5, tz - 16);
          const dmgBank = k > 0.43 ? 0.52 + Math.sin(vt * 15) * 0.14 : 0.14;
          tornado.group.rotateZ(dmgBank);
        }

        if (wyvern) {
          wyvern.visible = true;
          _wyvernCutPos.set(
            THREE.MathUtils.lerp(14, 18, k),
            THREE.MathUtils.lerp(58, 52, k) + Math.sin(vt * 2.5) * 1.4,
            THREE.MathUtils.lerp(-16, 4, k)
          );
          wyvern.position.copy(_wyvernCutPos);
          wyvern.lookAt(_tornadoPos);

          // Charge-up plasma orb before laser fires (k = 0.04..0.43)
          if (this.cutsceneChargeOrb) {
            const charging = k >= 0.04 && k < 0.43;
            this.cutsceneChargeOrb.visible = charging;
            if (charging) {
              const ck = (k - 0.04) / 0.39;
              this.cutsceneChargeOrb.position.set(_wyvernCutPos.x - 1.5, _wyvernCutPos.y + 4.5, _wyvernCutPos.z + 3.5);
              this.cutsceneChargeOrb.scale.setScalar(0.4 + ck * 1.4 + Math.sin(vt * 36) * 0.18);
              if (this.cutsceneBurstLight) {
                this.cutsceneBurstLight.color.setHex(0xff2244);
                this.cutsceneBurstLight.position.copy(this.cutsceneChargeOrb.position);
                this.cutsceneBurstLight.intensity = 18 + ck * 28;
              }
            }
          }

          // 4 Crimson Missiles streaking past Tornado
          for (let m = 0; m < this.cutsceneMissiles.length; m++) {
            const missile = this.cutsceneMissiles[m];
            const startK = 0.16 + m * 0.12;
            const localK = (k - startK) / 0.28;
            if (localK >= 0 && localK <= 1) {
              missile.visible = true;
              const offX = (m % 2 === 0 ? -1 : 1) * (4.5 + m * 1.6);
              const offY = m < 2 ? 2.2 : -2.5;
              missile.position.set(
                THREE.MathUtils.lerp(_wyvernCutPos.x, _tornadoPos.x + offX, localK),
                THREE.MathUtils.lerp(_wyvernCutPos.y + 4, _tornadoPos.y + offY, localK),
                THREE.MathUtils.lerp(_wyvernCutPos.z, _tornadoPos.z + 10, localK)
              );
              missile.lookAt(_tornadoPos.x + offX, _tornadoPos.y + offY, _tornadoPos.z + 14);
              this.spawnVfx(
                missile.position.x,
                missile.position.y,
                missile.position.z,
                (Math.random() - 0.5) * 3,
                (Math.random() - 0.5) * 3,
                (Math.random() - 0.5) * 3,
                0xff3355,
                1.3,
                0.35
              );
            } else {
              missile.visible = false;
            }
          }

          const laser = wyvern.getObjectByName('titanLaserBeam');
          const laserOn = k >= 0.43 && k <= 0.78;
          if (laser) laser.visible = laserOn;

          // Multi-stage shockwave explosions & flash lights synchronized with laser hit!
          if (k >= 0.43 && this.cutsceneExplodeStage < 1) {
            this.cutsceneExplodeStage = 1;
            this.cutsceneLaserTriggered = true;
            this.cameraShake = 1.05;
            this.lightningFlash = 0.95;
            soundEngine.playThunder();
            soundEngine.playDamage();
            this.spawnShockwave(_tornadoPos, 0xff2244, 15);
            this.spawnShockwave(_tornadoPos, 0xfacc15, 9);
            this.spawnVfxBurst(_tornadoPos.x, _tornadoPos.y + 1, _tornadoPos.z, 34, 0xff5500, 16, 1.8);
          } else if (k >= 0.58 && this.cutsceneExplodeStage < 2) {
            this.cutsceneExplodeStage = 2;
            this.cameraShake = 0.85;
            this.lightningFlash = 0.65;
            soundEngine.playHomingHit();
            this.spawnShockwave(_tornadoPos, 0xff7700, 13);
            this.spawnVfxBurst(_tornadoPos.x + 2, _tornadoPos.y + 1, _tornadoPos.z, 26, 0xfacc15, 14, 1.5);
          } else if (k >= 0.72 && this.cutsceneExplodeStage < 3) {
            this.cutsceneExplodeStage = 3;
            this.cameraShake = 0.7;
            soundEngine.playThunder();
            this.spawnShockwave(_tornadoPos, 0xff2244, 11);
            this.spawnVfxBurst(_tornadoPos.x - 1, _tornadoPos.y, _tornadoPos.z, 22, 0xff3300, 12, 1.4);
          }

          if (laserOn && this.cutsceneBurstLight) {
            this.cutsceneBurstLight.color.setHex(0xff5522);
            this.cutsceneBurstLight.position.copy(_tornadoPos);
            this.cutsceneBurstLight.intensity = 34 + Math.sin(vt * 48) * 12;
          }
        }

        // Continuous wing fire/embers/smoke VFX after laser strike
        if (k >= 0.43 && tornado) {
          this.cutsceneVfxAccum += dt;
          if (this.cutsceneVfxAccum >= 0.02) {
            this.cutsceneVfxAccum = 0;
            tornado.wingSparkAnchor.getWorldPosition(_worldSparkPos);
            this.spawnVfx(
              _worldSparkPos.x,
              _worldSparkPos.y,
              _worldSparkPos.z,
              (Math.random() - 0.5) * 9,
              2.5 + Math.random() * 5.5,
              (Math.random() - 0.5) * 9,
              Math.random() < 0.5 ? 0xff4500 : 0xfacc15,
              1.45,
              0.6
            );
            this.spawnVfx(
              _worldSparkPos.x,
              _worldSparkPos.y,
              _worldSparkPos.z,
              (Math.random() - 0.5) * 3.5,
              4.0 + Math.random() * 3.5,
              (Math.random() - 0.5) * 3.5,
              0x1e293b,
              1.9,
              1.1
            );
          }
        }

        const shakeX = k >= 0.43 && k <= 0.8 ? (Math.random() - 0.5) * 0.95 : 0;
        const shakeY = k >= 0.43 && k <= 0.8 ? (Math.random() - 0.5) * 0.95 : 0;
        _cutCamPos.set(tx - 16 + shakeX, ty + 7.5 + shakeY, tz + 18);
        _cutCamLook.set(tx * 0.5 + 4, ty + 5, tz - 18);
        targetFov = 66;
      } else {
        // BEAT 5: Sonic leaps off Tornado in a supersonic Spin-Dash aura and lands on Central Plaza -> Act II Gameplay!
        if (!this.cutsceneCitySwapped) {
          this.loadAresCityWorldAndState();
        }
        const k = THREE.MathUtils.smoothstep((t - 48.2) / 7.8, 0, 1);
        sceneTitle = 'АКТ II · ФИНАЛ · ГОРОД АРЕС';
        locationLabel = 'Центральная Плаза · Главное Ядро';
        speaker = 'Соник';
        subtitle = 'Соберу все 7 Эхо-Изумрудов, разрушу Главное Ядро и закрою эту историю раз и навсегда!';

        if (this.cutsceneSage) this.cutsceneSage.visible = false;
        if (this.cutsceneChargeOrb) this.cutsceneChargeOrb.visible = false;
        if (this.cutsceneBurstLight) this.cutsceneBurstLight.intensity = 0;
        for (let m = 0; m < this.cutsceneMissiles.length; m++) this.cutsceneMissiles[m].visible = false;

        if (wyvern) {
          const laser = wyvern.getObjectByName('titanLaserBeam');
          if (laser) laser.visible = false;
          wyvern.position.set(
            THREE.MathUtils.lerp(18, 0, k),
            THREE.MathUtils.lerp(52, 68, k),
            THREE.MathUtils.lerp(4, -145, k)
          );
          wyvern.lookAt(0, plazaY + 4, 48);
        }

        if (tornado) {
          tornado.sonicRig.root.visible = false;
          tornado.group.position.set(
            THREE.MathUtils.lerp(-14, -85, k),
            THREE.MathUtils.lerp(29, 24, k),
            THREE.MathUtils.lerp(44, -22, k)
          );
          tornado.group.lookAt(-120, 20, -60);
          tornado.group.rotateZ(0.35);
          if (k < 0.75) {
            tornado.wingSparkAnchor.getWorldPosition(_worldSparkPos);
            this.spawnVfx(_worldSparkPos.x, _worldSparkPos.y, _worldSparkPos.z, 0, 3, 0, 0x334155, 1.6, 0.85);
          }
        }

        this.hero.root.visible = true;
        const jumpK = Math.min(1, k / 0.55);
        const heroX = THREE.MathUtils.lerp(-14, 0, jumpK);
        const heroZ = THREE.MathUtils.lerp(44, 48, jumpK);
        const arcY =
          jumpK < 1
            ? THREE.MathUtils.lerp(31, plazaY, jumpK * jumpK) + Math.sin(jumpK * Math.PI) * 6.5
            : plazaY;
        this.physics.position.set(heroX, arcY, heroZ);
        this.physics.grounded = jumpK >= 1;
        this.physics.movementState = jumpK < 1 ? 'air' : 'idle';
        this.physics.velocity.set(0, jumpK < 1 ? 8 : 0, 0);
        this.physics.facingYaw = Math.PI;
        this.physics.orientation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);

        if (this.cutsceneHeroAura) {
          this.cutsceneHeroAura.visible = jumpK < 1;
          this.cutsceneHeroAura.position.set(heroX, arcY + 1.0, heroZ);
          this.cutsceneHeroAura.scale.setScalar(0.95 + Math.sin(vt * 36) * 0.16);
        }
        if (jumpK < 1) {
          this.spawnVfx(
            heroX + (Math.random() - 0.5) * 0.8,
            arcY + 0.9,
            heroZ + (Math.random() - 0.5) * 0.8,
            (Math.random() - 0.5) * 4,
            1.5,
            (Math.random() - 0.5) * 4,
            Math.random() < 0.7 ? 0x38bdf8 : 0xfacc15,
            1.25,
            0.42
          );
        }

        if (jumpK >= 1 && k - dt / 7.8 < 0.55) {
          this.spawnShockwave(this.physics.position, 0x22e8ff, 7.5);
          this.spawnShockwave(this.physics.position, 0x10ff68, 13.5);
          this.spawnVfxBurst(0, plazaY + 0.25, 48, 28, 0x86efac, 12, 1.4);
          this.spawnVfxBurst(0, plazaY + 0.35, 48, 18, 0x38bdf8, 10, 1.3);
          this.cameraShake = 0.45;
          soundEngine.playHomingHit();
        }

        const settleK = THREE.MathUtils.smoothstep((k - 0.45) / 0.55, 0, 1);
        _cutCamPos.set(
          THREE.MathUtils.lerp(-18, 0, settleK),
          THREE.MathUtils.lerp(plazaY + 12, plazaY + 4.2, settleK),
          THREE.MathUtils.lerp(66, 48 + 9.2, settleK)
        );
        _cutCamLook.set(heroX, arcY + 1.65, heroZ);
        targetFov = THREE.MathUtils.lerp(60, 64, settleK);
      }

      // Continuous supersonic exhaust + wingtip contrail particles throughout flight!
      if (tornado && t < 53.5) {
        this.cutsceneStreamAccum += dt;
        if (this.cutsceneStreamAccum >= 0.024) {
          this.cutsceneStreamAccum = 0;
          tornado.group.getWorldDirection(_cutForward);
          tornado.exhaustAnchorL.getWorldPosition(_exhLPos);
          tornado.exhaustAnchorR.getWorldPosition(_exhRPos);
          tornado.leftWingTipAnchor.getWorldPosition(_wingLPos);
          tornado.rightWingTipAnchor.getWorldPosition(_wingRPos);

          this.spawnVfx(
            _exhLPos.x,
            _exhLPos.y,
            _exhLPos.z,
            -_cutForward.x * 16 + (Math.random() - 0.5) * 2,
            -_cutForward.y * 16 + (Math.random() - 0.5) * 2,
            -_cutForward.z * 16 + (Math.random() - 0.5) * 2,
            Math.random() < 0.6 ? 0x38bdf8 : 0xe0f2fe,
            1.15,
            0.34
          );
          this.spawnVfx(
            _exhRPos.x,
            _exhRPos.y,
            _exhRPos.z,
            -_cutForward.x * 16 + (Math.random() - 0.5) * 2,
            -_cutForward.y * 16 + (Math.random() - 0.5) * 2,
            -_cutForward.z * 16 + (Math.random() - 0.5) * 2,
            Math.random() < 0.6 ? 0x38bdf8 : 0xe0f2fe,
            1.15,
            0.34
          );
          this.spawnVfx(
            _wingLPos.x,
            _wingLPos.y,
            _wingLPos.z,
            -_cutForward.x * 5,
            -_cutForward.y * 5 + 0.4,
            -_cutForward.z * 5,
            0xf1f5f9,
            0.85,
            0.55
          );
          this.spawnVfx(
            _wingRPos.x,
            _wingRPos.y,
            _wingRPos.z,
            -_cutForward.x * 5,
            -_cutForward.y * 5 + 0.4,
            -_cutForward.z * 5,
            0xf1f5f9,
            0.85,
            0.55
          );
        }
      }

      this.camera.position.copy(_cutCamPos);
      this.camera.lookAt(_cutCamLook);
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }

      if (t - this.lastCutsceneEmit >= 0.06 || dt === 0) {
        this.lastCutsceneEmit = t;
        this.onCutsceneUpdate?.({
          active: true,
          sceneTitle,
          locationLabel,
          speaker,
          subtitle,
          progress: t / TOTAL_CITY_CUTSCENE,
        });
      }
      return;
    }

    if (t >= CUTSCENE_TOTAL_DURATION) {
      this.skipIntroCutscene();
      return;
    }

    let sceneTitle = '';
    let locationLabel = '';
    let speaker = '';
    let subtitle = '';
    let targetFov = 52;

    if (t < 14.0) {
      const k = THREE.MathUtils.smoothstep(t / 14.0, 0, 1);
      sceneTitle = 'ПРОЛОГ · ОСТРОВ КРОНОС';
      locationLabel = 'Изумрудные долины и Древние леса';
      speaker = 'Хроника Звездопада';
      subtitle = 'Веками архипелаг Звёздного Рубежа хранил руины Древних, пока сияние семи Изумрудов Хаоса не пробудило остров Кронос...';
      _cutCamPos.set(
        THREE.MathUtils.lerp(135, -32, k),
        THREE.MathUtils.lerp(56, 26, k),
        THREE.MathUtils.lerp(195, 102, k)
      );
      _cutCamLook.set(0, 12, -25);
      targetFov = THREE.MathUtils.lerp(50, 56, k);
    } else if (t < 24.8) {
      const k = THREE.MathUtils.smoothstep((t - 14.0) / 10.8, 0, 1);
      sceneTitle = 'АКТ I · СИГНАЛ SOS ИЗ КИБЕР-ЯДРА';
      locationLabel = 'Голограмма Тейлза · Помехи портала';
      speaker = 'Тейлз (Сигнал SOS)';
      subtitle = 'Соник! Меня заперло в цифровом пространстве острова! Собери 7 Изумрудов Хаоса и победи «Гиганто», чтобы пробить портал и спасти меня!';
      const campY = groundHeightAt(-8, 40);
      _cutCamPos.set(
        THREE.MathUtils.lerp(-34, -2, k),
        THREE.MathUtils.lerp(campY + 12, campY + 4.5, k),
        THREE.MathUtils.lerp(66, 48, k)
      );
      _cutCamLook.set(-8, campY + 2.2, 34);
      targetFov = 48;
    } else if (t < 35.0) {
      const k = THREE.MathUtils.smoothstep((t - 24.8) / 10.2, 0, 1);
      sceneTitle = 'АКТ II · ТЕНЬ НАД ЦИТАДЕЛЬЮ';
      locationLabel = 'Северная Цитадель · Колосс «Гиганто»';
      speaker = 'Сейдж';
      subtitle = 'Предупреждение. Колосс «Гиганто» активирован. Ни одна обычная атака не пробьёт его барьер — требуется сила Супер-Формы.';
      const cY = groundHeightAt(0, -158);
      _cutCamPos.set(
        THREE.MathUtils.lerp(32, -24, k),
        THREE.MathUtils.lerp(cY + 10, cY + 34, k),
        THREE.MathUtils.lerp(-106, -118, k)
      );
      _cutCamLook.set(0, cY + THREE.MathUtils.lerp(18, 28, k), -158);
      targetFov = THREE.MathUtils.lerp(56, 46, k);

      if (this.introSageMesh) {
        this.introSageMesh.visible = true;
        this.introSageMesh.position.set(
          _cutCamPos.x * 0.72 + THREE.MathUtils.lerp(-4, 3, k),
          cY + THREE.MathUtils.lerp(11, 27, k) + Math.sin(vt * 3.2) * 0.35,
          _cutCamPos.z - 6.5
        );
        this.introSageMesh.lookAt(_cutCamPos);
        const sr1 = this.introSageMesh.getObjectByName('sageRing1');
        const sr2 = this.introSageMesh.getObjectByName('sageRing2');
        if (sr1) sr1.rotation.z += dt * 2.8;
        if (sr2) sr2.rotation.y -= dt * 2.2;
      }

      const titan = this.world.enemies.find((e) => e.kind === 'titan');
      if (titan) {
        const lArm = titan.mesh.getObjectByName('leftTitanArm');
        const rArm = titan.mesh.getObjectByName('rightTitanArm');
        if (lArm) lArm.rotation.x = -0.45 + Math.sin(vt * 2.2) * 0.28;
        if (rArm) rArm.rotation.x = -0.35 - Math.sin(vt * 2.2) * 0.28;
      }
    } else if (t < 43.0) {
      if (this.introSageMesh) this.introSageMesh.visible = false;
      const k = THREE.MathUtils.smoothstep((t - 35.0) / 8.0, 0, 1);
      sceneTitle = 'АКТ III · ПРОБУЖДЕНИЕ ГЕРОЯ';
      locationLabel = 'Алтарь Сверхзвука';
      speaker = 'Соник';
      subtitle = 'Колоссальный Титан и семь Изумрудов по всему острову? Значит, пора выжать полную скорость!';
      const sPos = this.physics.position;
      const angle = THREE.MathUtils.lerp(Math.PI + 0.85, Math.PI - 0.65, k);
      _cutCamPos.set(
        sPos.x + Math.sin(angle) * 3.8,
        sPos.y + THREE.MathUtils.lerp(1.15, 1.55, k),
        sPos.z + Math.cos(angle) * 3.8
      );
      _cutCamLook.set(sPos.x, sPos.y + 1.32, sPos.z);
      targetFov = 42;
    } else {
      if (this.introSageMesh) this.introSageMesh.visible = false;
      const k = THREE.MathUtils.smoothstep((t - 43.0) / (CUTSCENE_TOTAL_DURATION - 43.0), 0, 1);
      sceneTitle = 'НАЧАЛО ПУТЕШЕСТВИЯ';
      locationLabel = 'Первый Монолит впереди';
      speaker = 'Соник';
      subtitle = 'Погнали! Первый Монолит ждёт!';
      const sPos = this.physics.position;
      const startAng = Math.PI - 0.65;
      _cutCamPos.set(
        THREE.MathUtils.lerp(sPos.x + Math.sin(startAng) * 3.8, sPos.x, k),
        THREE.MathUtils.lerp(sPos.y + 1.55, sPos.y + 4.2, k),
        THREE.MathUtils.lerp(sPos.z + Math.cos(startAng) * 3.8, sPos.z + 9.2, k)
      );
      _cutCamLook.set(
        sPos.x,
        THREE.MathUtils.lerp(sPos.y + 1.32, sPos.y + 1.65, k),
        THREE.MathUtils.lerp(sPos.z, sPos.z - 2.0, k)
      );
      targetFov = THREE.MathUtils.lerp(42, 64, k);
    }

    this.camera.position.copy(_cutCamPos);
    this.camera.lookAt(_cutCamLook);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    if (t - this.lastCutsceneEmit >= 0.06 || dt === 0) {
      this.lastCutsceneEmit = t;
      this.onCutsceneUpdate?.({
        active: true,
        sceneTitle,
        locationLabel,
        speaker,
        subtitle,
        progress: t / CUTSCENE_TOTAL_DURATION,
      });
    }
  }

  public enterCyberStage(rawStageId: string): void {
    const stageId = rawStageId.replace(/^ares_/, '');
    if (!this.activeCyberStage) {
      this.returnKronosPos.copy(this.physics.position);
      this.returnKronosYaw = this.physics.facingYaw;
    } else {
      this.activeCyberStage.dispose();
      this.activeCyberStage = null;
    }

    const stage = buildCyberStage(this.scene, stageId, this.textures, this.compactMode);
    this.activeCyberStage = stage;
    this.cyberTimer = 0;
    this.cyberCheckpointIdx = 0;

    this.world.kronosGroup.visible = false;
    this.oceanMesh.visible = stage.meta.showOcean;
    if (this.oceanMat?.uniforms?.uHasDepthMap) {
      this.oceanMat.uniforms.uHasDepthMap.value = 0.0;
    }
    this.ambientParticles.visible = false;
    this.scene.fog = new THREE.FogExp2(stage.meta.fogHex, stage.meta.fogDensity);
    this.scene.background = new THREE.Color(stage.meta.fogHex);
    this.skyDome.visible =
      stageId === 'portal_1_2' || stageId === 'portal_1_6' || stageId === 'portal_1_8';

    const z2d = stage.is2DAt(stage.startPos.z);
    this.currentIn2D = z2d.active;
    this.waterBreath = this.maxWaterBreath;
    this.wasInWater = false;
    this.wasWaterSkimming = false;
    this.physics.setTerrainSamplers(true, stage.floorHeightAt, stage.floorNormalAt);
    this.physics.set2DMode(z2d.active, z2d.laneX);
    this.physics.resetPosition(stage.startPos.x, stage.startPos.z, stage.startYaw);
    this.physics.boostEnergy = 100;
    this.boostTrailLen = 0;
    this.cameraYaw = 0;
    this.cameraPitch = 0.22;

    if (z2d.active) {
      this.camera.position.set(stage.startPos.x + 19.5, stage.startPos.y + 3.4, stage.startPos.z - 2.6);
      this.camera.lookAt(stage.startPos.x, stage.startPos.y + 1.85, stage.startPos.z - 3.2);
    }

    soundEngine.playPortalEnter();
    this.spawnShockwave(this.physics.position, stage.meta.accentHex, 10);
    if (stageId === RESCUE_STAGE_META.id) {
      this.triggerSageComm(
        'cyber_rescue_enter',
        'Барьер Цитадели пал! Прорвись по цифровой магистрали к камере Тейлза и освободи его!',
        'alert',
        5.8
      );
      this.onToast('КИБЕР-ТЮРЬМА: Добеги до цифровой камеры и освободи Тейлза!');
    } else {
      this.triggerSageComm(
        `cyber_enter_${stage.meta.code}`,
        `Синхронизация Кибер-Пространства ${stage.meta.code}: беги вперёд на полной скорости и собери Красные Звёздные Кольца!`,
        'info',
        4.8
      );
      this.onToast(`Кибер-Пространство ${stage.meta.code}: ${stage.meta.title}`);
    }
  }

  public restartCyberStage(): void {
    if (!this.activeCyberStage) return;
    const id = this.activeCyberStage.meta.id;
    this.enterCyberStage(id);
  }

  public exitCyberStage(restorePos = true): void {
    if (!this.activeCyberStage) return;
    this.activeCyberStage.dispose();
    this.activeCyberStage = null;
    this.currentIn2D = false;
    this.physics.set2DMode(false, 0);
    this.waterBreath = this.maxWaterBreath;
    this.wasInWater = false;
    this.wasWaterSkimming = false;

    this.world.kronosGroup.visible = true;
    this.oceanMesh.visible = true;
    this.updateOceanDepthMap(this.currentWorldZone);
    this.ambientParticles.visible = true;
    this.skyDome.visible = true;
    this.scene.background = null;
    this.scene.fog = new THREE.FogExp2(0x3b485c, 0.00048 + this.weatherBlend.overcast * 0.0008);
    this.updateWeatherSystem(0.016);

    this.physics.setTerrainSamplers(
      false,
      (x, z, curY, prevY) => this.sampleWorldGroundHeight(x, z, curY, prevY),
      (x, z, t) => this.sampleWorldGroundNormal(x, z, t)
    );
    this.boostTrailLen = 0;

    if (restorePos) {
      this.physics.resetPosition(this.returnKronosPos.x, this.returnKronosPos.z, this.returnKronosYaw);
      this.cameraYaw = this.returnKronosYaw + Math.PI;
    }
  }

  private worldNormalFallback(x: number, z: number, target = new THREE.Vector3()): THREE.Vector3 {
    return this.sampleWorldGroundNormal(x, z, target);
  }

  private spawnShockwave(pos: THREE.Vector3, colorHex: number, maxScale = 7): void {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.9, 0.08, 8, 28),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    mesh.position.copy(pos);
    mesh.position.y += 0.9;
    mesh.lookAt(
      pos.x + Math.sin(this.physics.facingYaw),
      pos.y + 0.9,
      pos.z + Math.cos(this.physics.facingYaw)
    );
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, age: 0, maxAge: 0.42, maxScale });
  }

  private handleCyloop = (ev: CyloopEvent) => {
    this.spawnShockwave(ev.center, 0x00f2ff, ev.radius * 1.4);
    this.physics.boostEnergy = Math.min(100, this.physics.boostEnergy + 32);
    this.rings += 5;
    this.score += 250;

    const enemies = this.activeCyberStage ? this.activeCyberStage.enemies : this.world.enemies;
    let brokeShield = false;
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      if (enemy.position.distanceTo(ev.center) <= ev.radius + enemy.radius) {
        if (enemy.shielded) {
          enemy.shielded = false;
          brokeShield = true;
          const bubble = enemy.mesh.getObjectByName('shieldBubble');
          if (bubble) bubble.visible = false;
          this.onToast('Силовой щит Стража разрушен Циклопом!');
        }
        enemy.stunTimer = 4.0;
        enemy.hp -= 15;
        if (enemy.hp <= 0) {
          this.defeatEnemy(enemy);
        }
      }
    }

    if (!this.activeCyberStage) {
      // Awakening Altar Cyloop resonance
      if (!this.altarCyloopDone && Math.hypot(ev.center.x, ev.center.z - 48) <= ev.radius + 5.0) {
        this.altarCyloopDone = true;
        this.rings += 15;
        this.score += 500;
        this.physics.boostEnergy = 100;
        this.spawnShockwave(new THREE.Vector3(0, groundHeightAt(0, 48), 48), 0x10ff68, 12);
        this.onToast('Алтарь Пробуждения отозвался! +15 Колец и 100% Ускорения!');
      }

      // Citadel Resonance Beacons ([-12, -118], [0, -112], [12, -118])
      const beacons: Array<[string, number, number]> = [
        ['citadel_beacon_0', -12, -118],
        ['citadel_beacon_1', 0, -112],
        ['citadel_beacon_2', 12, -118],
      ];
      for (const [bId, bx, bz] of beacons) {
        if (!this.activatedBeacons.has(bId) && Math.hypot(ev.center.x - bx, ev.center.z - bz) <= ev.radius + 5.2) {
          this.activatedBeacons.add(bId);
          this.rings += 10;
          this.score += 450;
          this.spawnShockwave(new THREE.Vector3(bx, groundHeightAt(bx, bz), bz), 0xffd700, 9);
          this.onToast(`Маяк Цитадели активирован (${this.activatedBeacons.size}/3)! +10 Колец`);
        }
      }

      // Ancient Cyloop Obelisks Quest (0/4)
      for (const ob of this.world.cyloopObelisks) {
        if (!ob.activated && Math.hypot(ev.center.x - ob.position.x, ev.center.z - ob.position.z) <= ev.radius + 4.8) {
          ob.activated = true;
          this.activatedObelisks++;
          const cMat = ob.crystalMesh.material as THREE.MeshStandardMaterial;
          cMat.color.setHex(0xffd700);
          cMat.emissive.setHex(0xf59e0b);
          this.rings += 20;
          this.score += 600;
          this.physics.boostEnergy = 100;
          this.spawnShockwave(ob.position, 0xffd700, 10);
          soundEngine.playCyloopSuccess();
          if (this.activatedObelisks >= this.world.cyloopObelisks.length) {
            this.rings += 50;
            this.score += 2000;
            this.onToast('Все 4 Древних Обелиска активированы! Бонус: +50 Колец и +2000 очков!');
          } else {
            this.onToast(`${ob.name} активирован (${this.activatedObelisks}/4)! +20 Колец`);
          }
        }
      }
    }

    if (brokeShield) {
      this.score += 400;
    } else {
      this.onToast('Циклоп замкнут! +5 Колец и +32% Ускорения');
    }
  };

  private handleBoostTrigger = (isAir: boolean) => {
    const col = this.physics.isSuperForm ? 0xffd700 : 0x00e5ff;
    this.spawnShockwave(this.physics.position, col, isAir ? 5.5 : 4.2);
    this.spawnVfxBurst(
      this.physics.position.x,
      this.physics.position.y + 0.8,
      this.physics.position.z,
      isAir ? 14 : 10,
      col,
      9,
      1.15
    );
    if (isAir) {
      this.cameraShake = Math.max(this.cameraShake, 0.25);
    }
  };

  private handleHomingImpact = (enemy: EnemyEntity) => {
    this.cameraShake = 0.42;
    this.spawnShockwave(enemy.position, 0xff5522, 4.5);
    this.spawnVfxBurst(enemy.position.x, enemy.position.y + 1.0, enemy.position.z, 18, 0xff6b2b, 12, 1.35);

    if (enemy.kind === 'titan') {
      const bossLabel = this.currentWorldZone === 'ares_city' ? '«Виверна»' : '«Гиганто»';
      if (!this.physics.isSuperForm) {
        this.onToast(`Щит Колосса ${bossLabel} непробиваем! Собери 7 Изумрудов или нажми [T] для Супер-Формы!`);
        const away = this.physics.position.clone().sub(enemy.position).setY(0).normalize();
        this.physics.velocity.set(away.x * 22, 16, away.z * 22);
        return;
      }

      if (enemy.shielded) {
        enemy.shielded = false;
        const shieldMesh = enemy.mesh.getObjectByName('titanShieldMesh');
        if (shieldMesh) shieldMesh.visible = false;
        enemy.stunTimer = 1.6;
        enemy.hp -= 50;
        enemy.hitFlash = 0.3;
        this.cameraShake = 0.85;
        this.spawnShockwave(enemy.position, 0xffd700, 18);
        this.spawnVfxBurst(enemy.position.x, enemy.position.y + 14, enemy.position.z, 36, 0xffd700, 20, 1.8);
        this.score += 1000;
        this.onToast(`СУПЕР-УДАР! Рунический щит Колосса ${bossLabel} РАЗБИТ!`);
        if (enemy.hp <= 0) this.defeatEnemy(enemy);
        return;
      }

      const superDmg = 55;
      enemy.hp -= superDmg;
      enemy.hitFlash = 0.26;
      this.comboCount++;
      this.comboTimer = 3.5;
      this.score += 320 * this.comboCount;
      this.spawnShockwave(enemy.position, 0xffd700, 10);

      if (enemy.hp < 250 && !this.titanPhase2Announced && enemy.hp > 0) {
        this.titanPhase2Announced = true;
        enemy.phase = 2;
        this.triggerSageComm(
          `${this.currentWorldZone}_titan_p2`,
          this.currentWorldZone === 'ares_city'
            ? 'Виверн перешёл во вторую фазу! Его плазменная развёртка смертельна — уходи в воздух и добивай!'
            : 'Осторожно, Соник! Гиганто снял ограничители ядра — уклоняйся от лазерного луча!',
          'alert',
          5.8
        );
        this.onToast(`ФАЗА II: КОЛОСС ${bossLabel.toUpperCase()} В ЯРОСТИ! Берегись лазерной развёртки!`);
      }
      if (enemy.hp <= 0) {
        this.defeatEnemy(enemy);
      }
      return;
    }

    if (enemy.shielded) {
      this.onToast('Броня отразила удар! Очерти круг Циклопом [E] вокруг Стража!');
      this.physics.velocity.set(-Math.sin(this.physics.facingYaw) * 14, 14, -Math.cos(this.physics.facingYaw) * 14);
      return;
    }

    const dmg = this.physics.isSuperForm ? 45 : 20;
    enemy.hp -= dmg;
    enemy.hitFlash = 0.22;
    this.comboCount++;
    this.comboTimer = 3.5;
    this.score += 150 * this.comboCount;

    if (enemy.hp <= 0) {
      this.defeatEnemy(enemy);
    }
  };

  private defeatEnemy(enemy: EnemyEntity): void {
    enemy.alive = false;
    enemy.mesh.visible = false;
    this.spawnShockwave(enemy.position, 0xffaa00, enemy.kind === 'titan' ? 22 : 6);
    this.spawnVfxBurst(
      enemy.position.x,
      enemy.position.y + 1.4,
      enemy.position.z,
      enemy.kind === 'titan' ? 40 : 20,
      0xffaa00,
      enemy.kind === 'titan' ? 20 : 11,
      1.6
    );
    this.rings += enemy.kind === 'titan' ? 35 : 8;
    this.physics.boostEnergy = Math.min(100, this.physics.boostEnergy + 35);
    this.score += enemy.kind === 'titan' ? 5000 : 500;

    if (!this.activeCyberStage && this.world.patrolEnemyIds.includes(enemy.id) && !this.defeatedPatrolSet.has(enemy.id)) {
      this.defeatedPatrolSet.add(enemy.id);
      const count = this.defeatedPatrolSet.size;
      if (count >= this.world.patrolEnemyIds.length) {
        this.rings += 40;
        this.score += 2500;
        this.onToast('Патруль стражей зачищен (5/5)! Бонус: +40 Колец и +2500 очков!');
      } else {
        this.onToast(`Патрульный робот уничтожен (${count}/5)!`);
      }
    }

    if (enemy.kind === 'shield_guardian' && this.chapterIndex === 1) {
      this.advanceChapter(2, 'Бронированный Страж повержен! Собери оставшиеся Изумруды Хаоса.');
    } else if (enemy.kind === 'titan') {
      if (this.currentWorldZone === 'combined' || this.multiplayerActive) {
        const isAresTitan = enemy.position.z < ARES_COMBINED_OFFSET_Z * 0.5;
        this.onToast(
          isAresTitan
            ? 'Колосс «Виверн» повержен в объединённом мире! (+5000 очков)'
            : 'Колосс «Гиганто» повержен в объединённом мире! (+5000 очков)'
        );
        this.onProgressMilestone?.();
      } else if (this.currentWorldZone === 'kronos') {
        this.onProgressMilestone?.();
        this.triggerKronosBossCleared();
      } else {
        for (const ch of this.chapters) ch.completed = true;
        this.chapterIndex = this.chapters.length - 1;
        this.onProgressMilestone?.();
        this.onToast('КОЛОСС «ВИВЕРН» ПОВЕРЖЕН! Перезапись остановлена — мир спасён!');
        this.startVictoryEndingCutscene();
      }
    }
  }

  private triggerKronosBossCleared(): void {
    if (this.tailsRescued) {
      this.startCityTransitionCutscene();
      return;
    }
    if (this.rescueTeleportQueued) return;
    this.rescueTeleportQueued = true;
    this.onToast('ГИГАНТО ПОВЕРЖЕН! Телепортация в Кибер-Тюрьму — спаси Тейлза!');
    this.enterCyberStage(RESCUE_STAGE_META.id);
  }

  private advanceChapter(nextIdx: number, toastMsg: string): void {
    for (let i = 0; i < nextIdx; i++) {
      if (this.chapters[i]) this.chapters[i].completed = true;
    }
    if (nextIdx > this.chapterIndex && nextIdx < this.chapters.length) {
      this.chapterIndex = nextIdx;
      this.onToast(toastMsg);
    }
  }

  private updateInteractionsAndWorld(dt: number): { interactPrompt: string | null } {
    const pPos = this.physics.position;
    const cyber = this.activeCyberStage;

    const activeRings = cyber ? cyber.rings : this.world.rings;
    const activeProps = cyber ? cyber.dynamicProps : this.world.dynamicProps;
    const activeSprings = cyber ? cyber.springs : this.world.springs;
    const activeDashRings = cyber ? cyber.dashRings : this.world.dashRings;
    const activeBoostPads = cyber ? cyber.boostPads : this.world.boostPads;
    const activeEnemies = cyber ? cyber.enemies : this.world.enemies;

    // 1. Collect Golden Rings (larger magnet radius when Boosting, Super, or upgraded!)
    const baseMagnetRad = this.physics.isSuperForm ? 7.5 : this.physics.isBoosting ? 4.4 : 2.3;
    const magnetRad = baseMagnetRad * this.ringMagnetMult;
    for (let i = 0; i < activeRings.length; i++) {
      const r = activeRings[i];
      if (r.collected) continue;
      if (r.position.distanceToSquared(pPos) <= magnetRad * magnetRad) {
        r.collected = true;
        r.respawnTimer = cyber ? 9999 : 45;
        this.rings += 1;
        this.score += 25;
        this.physics.boostEnergy = Math.min(this.physics.maxBoostEnergy, this.physics.boostEnergy + 4.5);
        soundEngine.playRing();
        if (this.multiplayerActive && !cyber) {
          this.mpClient?.sendRingCollected(i);
        }
      }
    }

    // 1b. Cyber Space 2D/3D Switching, Red Star Rings, Checkpoints, Void Fall & Goal Ring
    if (cyber) {
      this.cyberTimer += dt;
      this.waterBreath = this.maxWaterBreath;
      this.wasInWater = false;

      const z2d = cyber.is2DAt(pPos.z);
      if (z2d.active !== this.currentIn2D) {
        this.currentIn2D = z2d.active;
        this.physics.set2DMode(z2d.active, z2d.laneX);
        if (cyber.meta.projection === 'hybrid') {
          this.onToast(z2d.active ? 'Переключение в 2D-проекцию!' : 'Переключение в 3D-проекцию!');
        }
      }

      // Advance checkpoint when Sonic passes checkpoint Z forward (-Z)
      for (let i = this.cyberCheckpointIdx + 1; i < cyber.checkpoints.length; i++) {
        if (pPos.z <= cyber.checkpoints[i].z + 4 && Math.abs(pPos.y - cyber.checkpoints[i].y) < 12) {
          this.cyberCheckpointIdx = i;
        }
      }

      // Red Star Rings
      let collectedCount = 0;
      for (const rr of cyber.redRings) {
        if (rr.collected) {
          collectedCount++;
          continue;
        }
        if (rr.position.distanceTo(pPos) < 2.8) {
          rr.collected = true;
          rr.mesh.visible = false;
          collectedCount++;
          this.score += 500;
          this.physics.boostEnergy = 100;
          soundEngine.playRedRing();
          this.spawnShockwave(rr.position, 0xff2244, 6.5);
          this.spawnVfxBurst(rr.position.x, rr.position.y, rr.position.z, 20, 0xff2244, 10, 1.3);
          this.onToast(`Красное Звёздное Кольцо ${collectedCount}/5!`);
        }
      }

      // Void fall respawn at latest checkpoint
      if (pPos.y < -20) {
        const cp = cyber.checkpoints[this.cyberCheckpointIdx] || cyber.startPos;
        const cp2d = cyber.is2DAt(cp.z);
        this.currentIn2D = cp2d.active;
        this.physics.set2DMode(cp2d.active, cp2d.laneX);
        this.physics.resetPosition(cp.x, cp.z, Math.PI);
        this.physics.position.y = cp.y + 0.5;
        this.cameraYaw = 0;
        soundEngine.playDamage();
        this.onToast('Возврат к контрольной точке!');
      }

      // Goal Portal Ring completion (extra-generous trigger on rescue stage so jumping/boosting never misses)
      const isRescueGoal = cyber.meta.id === RESCUE_STAGE_META.id;
      const goalTriggered = isRescueGoal
        ? (Math.hypot(pPos.x - cyber.goalPos.x, pPos.z - cyber.goalPos.z) < 8.0 && Math.abs(pPos.y - cyber.goalPos.y) < 12.0) ||
          (pPos.z <= cyber.goalPos.z + 4.5 && Math.abs(pPos.x - cyber.goalPos.x) < 22.0)
        : pPos.distanceTo(cyber.goalPos) < 4.6;
      if (goalTriggered) {
        const t = this.cyberTimer;
        const rank: 'S' | 'A' | 'B' | 'C' =
          t <= cyber.meta.sRankTime && collectedCount >= cyber.meta.sRankMinRedRings
            ? 'S'
            : t <= cyber.meta.aRankTime
            ? 'A'
            : t <= cyber.meta.bRankTime
            ? 'B'
            : 'C';
        const rankBonus = rank === 'S' ? 2500 : rank === 'A' ? 1600 : rank === 'B' ? 1000 : 600;
        const ringsReward = 15 + collectedCount * 5;
        const scoreEarned = rankBonus + collectedCount * 400;
        this.rings += ringsReward;
        this.score += scoreEarned;
        this.physics.boostEnergy = 100;

        const portalEntry = this.world.portals.find(
          (pt) => pt.id === cyber.meta.id || pt.id === `ares_${cyber.meta.id}`
        );
        if (portalEntry) portalEntry.cleared = true;

        soundEngine.playStageClear();
        this.spawnShockwave(cyber.goalPos, 0xffd700, 14);
        if (cyber.meta.id === RESCUE_STAGE_META.id) {
          this.tailsRescued = true;
          this.rescueTeleportQueued = false;
          this.rings += 30;
          this.score += 3000;
          this.spawnVfxBurst(cyber.goalPos.x, cyber.goalPos.y + 1.5, cyber.goalPos.z, 36, 0x38bdf8, 16, 1.8);
          this.onToast('ТЕЙЛЗ ОСВОБОЖДЁН! Пора в Акт II — Главное Ядро Ареса!');
          this.exitCyberStage(false);
          this.startCityTransitionCutscene(true);
          this.queuedInteract = false;
          return { interactPrompt: null };
        }
        if (this.multiplayerActive && this.cyberRaceState.status === 'racing') {
          this.mpClient.finishCyberRace(t);
        }
        this.triggerSageComm(
          'cyber_clear',
          `Данные уровня ${cyber.meta.code} извлечены. Возвращаю тебя в открытый мир — барьер между мирами ослаб.`,
          'info',
          5.2
        );
        this.setPaused(true, false);
        this.onCyberStageClear?.({
          stageId: cyber.meta.id,
          code: cyber.meta.code,
          title: cyber.meta.title,
          projection: cyber.meta.projection,
          time: t,
          sRankTime: cyber.meta.sRankTime,
          sRankMinRedRings: cyber.meta.sRankMinRedRings,
          rank,
          redRings: collectedCount,
          totalRedRings: cyber.redRings.length,
          ringsEarned: ringsReward,
          scoreEarned,
          nextStageId: cyber.meta.nextStageId,
        });
        this.queuedInteract = false;
        return { interactPrompt: null };
      }
    } else {
      // 1c. Water Hydroplaning (high speed), Drowning (slow walk/stop) & Dry Shoreline Tracking
      const sampleGroundY = this.sampleWorldGroundHeight(pPos.x, pPos.z);
      if (
        this.physics.grounded &&
        !this.physics.inWater &&
        !this.physics.waterSkimming &&
        sampleGroundY >= 0.35
      ) {
        this.lastDryPos.copy(pPos);
      }

      if (this.physics.waterSkimming && !this.wasWaterSkimming) {
        this.wasWaterSkimming = true;
        soundEngine.playSplash(false);
        this.spawnVfxBurst(pPos.x, -0.25, pPos.z, 12, 0xe0f2fe, 7, 1.1);
      } else if (!this.physics.waterSkimming) {
        this.wasWaterSkimming = false;
      }

      if (this.physics.inWater) {
        if (!this.wasInWater) {
          this.wasInWater = true;
          soundEngine.playSplash(true);
          this.spawnVfxBurst(pPos.x, -0.25, pPos.z, 18, 0xe0f2fe, 9, 1.35);
          this.onToast('Глубокая вода! Выбирайся на берег — воздух кончается!');
        }
        this.waterBreath = Math.max(0, this.waterBreath - dt);
        this.bubbleTimer -= dt;
        if (this.bubbleTimer <= 0) {
          this.bubbleTimer = this.waterBreath < 4.5 ? 0.25 : 0.52;
          soundEngine.playBubble();
          this.spawnVfx(
            pPos.x + (Math.random() - 0.5) * 0.4,
            pPos.y + 1.0,
            pPos.z + (Math.random() - 0.5) * 0.4,
            (Math.random() - 0.5) * 0.6,
            3.2 + Math.random() * 1.4,
            (Math.random() - 0.5) * 0.6,
            0xbae6fd,
            0.75,
            0.55
          );
        }
        if (this.waterBreath > 0 && this.waterBreath < 4.5) {
          this.drownWarnTimer -= dt;
          if (this.drownWarnTimer <= 0) {
            this.drownWarnTimer = 0.85;
            soundEngine.playDrownWarning();
          }
        }
        if (this.waterBreath <= 0) {
          soundEngine.playDrown();
          const lost = Math.min(this.rings, 15);
          this.rings = Math.max(0, this.rings - lost);
          this.waterBreath = this.maxWaterBreath;
          this.wasInWater = false;
          this.physics.inWater = false;
          this.physics.resetPosition(this.lastDryPos.x, this.lastDryPos.z, this.physics.facingYaw);
          this.physics.position.y = this.lastDryPos.y + 0.6;
          this.onToast(
            lost > 0 ? `Соник утонул! Потеряно ${lost} колец — возврат на берег.` : 'Соник утонул! Возврат на берег.'
          );
        }
      } else {
        if (this.wasInWater) {
          soundEngine.playSplash(false);
        }
        this.wasInWater = false;
        this.drownWarnTimer = 0;
        this.waterBreath = Math.min(this.maxWaterBreath, this.waterBreath + dt * 4.5);
      }

      // 2. Collect Chaos Emeralds & Memory Tokens (Kronos Island / Ares City)
      for (const item of this.world.collectibles) {
        if (item.collected) continue;
        if (item.position.distanceTo(pPos) < 2.95) {
          item.collected = true;
          item.mesh.visible = false;
          if (item.kind === 'emerald') {
            this.emeralds = Math.min(7, this.emeralds + 1);
            this.score += 1000;
            soundEngine.playEmerald();
            this.spawnShockwave(item.position, item.color, 9);
            const mission = this.emeraldMissions.find((m) => m.id === item.id);
            if (mission) mission.completed = true;

            this.relocateSageAndUpdateDialogue(this.currentWorldZone, this.emeralds);

            if (this.currentWorldZone === 'ares_city') {
              if (this.emeralds === 1) {
                this.triggerSageComm(
                  'ares_em_1',
                  'Первый Изумруд Ареса стабилизирован. Обыскивай разрушенные небоскрёбы и эстакады — остальные 6 там.',
                  'info',
                  5.2
                );
                this.onToast(`Получен ${item.label}! (1/7 Изумрудов Ареса)`);
              } else if (this.emeralds === 3) {
                this.triggerSageComm(
                  'ares_em_3',
                  'Три Изумруда собраны. Почему ты не бросаешь друзей даже среди этих руин?.. Продолжай двигаться на север.',
                  'info',
                  5.5
                );
                this.onToast(`Собрано 3/7 Изумрудов Ареса! Сейдж пересчитывает прогнозы...`);
              } else if (this.emeralds === 5) {
                this.triggerSageComm(
                  'ares_em_5',
                  'Пять Изумрудов у тебя! Я открыла доступ к Цитадели Виверна — осталось всего два.',
                  'warn',
                  5.5
                );
                this.onToast(`Собрано 5/7 Изумрудов Ареса! Поговори с Сейдж у северного прохода.`);
              } else if (this.emeralds >= 7) {
                this.advanceChapter(5, 'Глава VI: Битва с Колоссом Виверн! Нажми [T] для Супер-Формы!');
                this.triggerSageComm(
                  'ares_em_7',
                  'Все 7 Изумрудов Хаоса синхронизированы! Активируй Супер-Форму [T] и останови Виверна!',
                  'alert',
                  6.2
                );
                this.onToast('ВСЕ 7 ИЗУМРУДОВ АРЕСА СОБРАНЫ! Нажми [T] для Супер-Формы и победи Виверна!');
              } else {
                this.onToast(`Получен ${item.label}! (${this.emeralds}/7 Изумрудов Ареса)`);
              }
            } else {
              if (this.emeralds === 1) {
                this.triggerSageComm(
                  'kronos_em_1',
                  'Первый Изумруд Хаоса резонирует с твоей скоростью. На острове Кронос спрятано ещё шесть.',
                  'info',
                  5.0
                );
                this.onToast(`Получен ${item.label} (1/7)! Осталось ещё 6 на острове Кронос.`);
              } else if (this.emeralds === 3) {
                this.triggerSageComm(
                  'kronos_em_3',
                  'Три Изумруда собраны. Сигналы Кибер-Пространства усиливаются, но вероятность твоей победы над Титаном растёт.',
                  'info',
                  5.6
                );
                this.onToast(`Собрано 3/7 Изумрудов! Сейдж наблюдает за ростом твоей энергии...`);
              } else if (this.emeralds === 5) {
                this.triggerSageComm(
                  'kronos_em_5',
                  'Пять Изумрудов! Я переместилась к вратам Северной Цитадели — осталось найти последние два.',
                  'warn',
                  5.6
                );
                this.onToast(`Собрано 5/7 Изумрудов! Сигнал Тейлза: «Почти у цели, ещё два — и откроешь путь ко мне!»`);
              } else if (this.emeralds >= 7) {
                this.advanceChapter(2, 'ВСЕ 7 ИЗУМРУДОВ ХАОСА СОБРАНЫ! Нажми [T], чтобы стать Супер Соником!');
                this.triggerSageComm(
                  'kronos_em_7',
                  'Невероятно... Семь Изумрудов Хаоса объединились! Нажми [T] для Супер-Формы и лети к Гиганто!',
                  'alert',
                  6.2
                );
                this.onToast('ВСЕ 7 ИЗУМРУДОВ СОБРАНЫ! Нажми [T] для Супер-Формы и лети к Гиганто!');
                const titan = this.world.enemies.find((e) => e.kind === 'titan');
                if (titan && !titan.alive) {
                  this.triggerKronosBossCleared();
                }
              } else {
                this.onToast(`Получен ${item.label}! (${this.emeralds}/7)`);
              }
            }
          } else {
            this.memoryTokens += 1;
            this.score += 300;
            soundEngine.playCyloopSuccess();
            this.onToast(`${item.label} собран! (${this.memoryTokens}/8)`);
          }
          this.onProgressMilestone?.();
        }
      }

      // 3. Chapter progress checks & Titan proximity Sage comms
      if (this.chapterIndex === 0) {
        const mPos = new THREE.Vector3(24, groundHeightAt(24, -22) + 15.5, -22);
        if (pPos.distanceTo(mPos) < 9.5) {
          this.advanceChapter(1, 'Глава II: Собери все 7 Изумрудов Хаоса по острову Кронос!');
          this.triggerSageComm(
            'kronos_monolith',
            'Первый Монолит покорён! Теперь исследуй башни, водопады и порталы острова, чтобы собрать 7 Изумрудов Хаоса.',
            'info',
            5.6
          );
        }
      }
      if (this.chapterIndex === 2 && this.physics.isSuperForm) {
        this.advanceChapter(3, 'Глава IV: Лети к Северной Цитадели и сокруши Колосса «Гиганто»!');
      }
      const nearTitanCheck = this.world.enemies.find((e) => e.kind === 'titan' && e.alive);
      if (nearTitanCheck && nearTitanCheck.position.distanceTo(pPos) < 92) {
        this.triggerSageComm(
          `${this.currentWorldZone}_titan_near`,
          this.currentWorldZone === 'ares_city'
            ? 'Предупреждение: Колосс «Виверн» впереди! Без Супер-Формы [T] его щит отбросит тебя назад.'
            : 'Остановись, Соник! Гиганто охраняет Северную Цитадель — атакуй только в Супер-Форме [T]!',
          'warn',
          5.6
        );
      }

      // 3a. Lost Koco Rescue Quest (0/6)
      for (const k of this.world.lostKocos) {
        if (k.rescued) continue;
        if (k.position.distanceTo(pPos) < 3.6) {
          k.rescued = true;
          k.mesh.visible = false;
          k.beamMesh.visible = false;
          this.rescuedKocos++;
          this.rings += 15;
          this.score += 450;
          this.physics.boostEnergy = 100;
          soundEngine.playEmerald();
          this.spawnShockwave(k.position, 0x34d399, 7.5);
          if (this.rescuedKocos >= this.world.lostKocos.length) {
            this.rings += 60;
            this.score += 3000;
            this.onToast('Все 6 Коко спасены! Бонус: +60 Колец и +3000 очков!');
          } else {
            this.onToast(`${k.name} спасён (${this.rescuedKocos}/6)! +15 Колец`);
          }
        }
      }

      // 3b. Speed Gate Time Trial Quest (8 gates)
      const gates = this.world.speedGates;
      if (gates.length > 0) {
        if (!this.raceActive) {
          const startGate = gates[0];
          if (startGate.position.distanceTo(pPos) < 5.0) {
            this.raceActive = true;
            this.raceGateIdx = 1;
            this.raceTimeLeft = 34.0;
            this.refreshSpeedGateVisuals();
            soundEngine.playBoostPad();
            this.spawnShockwave(startGate.position, 0xfbbf24, 7.0);
            this.onToast('Гонка сквозь врата началась! Пройди 8 золотых ворот!');
          }
        } else {
          this.raceTimeLeft -= dt;
          if (this.raceTimeLeft <= 0) {
            this.raceActive = false;
            this.raceGateIdx = 0;
            this.raceTimeLeft = 0;
            this.refreshSpeedGateVisuals();
            soundEngine.playDamage();
            this.onToast('Время гонки вышло! Стартовые ворота ждут западнее лагеря.');
          } else {
            const targetGate = gates[this.raceGateIdx];
            if (targetGate && targetGate.position.distanceTo(pPos) < 5.2) {
              this.rings += 10;
              this.raceTimeLeft += 3.0;
              soundEngine.playRing();
              this.spawnShockwave(targetGate.position, 0x22d3ee, 6.5);
              this.raceGateIdx++;
              if (this.raceGateIdx >= gates.length) {
                this.raceActive = false;
                this.raceCompleted = true;
                this.rings += 50;
                this.score += 2000;
                this.physics.boostEnergy = 100;
                soundEngine.playStageClear();
                this.spawnShockwave(targetGate.position, 0xffd700, 12);
                this.onToast('Гонка пройдена! +50 Колец и +2000 очков!');
              }
              this.refreshSpeedGateVisuals();
            }
          }
        }
      }
    }

    // 3b. Dynamic Cyber Crates Physics (push slowly OR smash at speed!)
    for (let i = 0; i < activeProps.length; i++) {
      const crate = activeProps[i];
      if (crate.broken) {
        crate.respawnTimer -= dt;
        if (crate.respawnTimer <= 0) {
          crate.broken = false;
          crate.position.copy(crate.homePos);
          crate.velocity.set(0, 0, 0);
          crate.rotVel.set(0, 0, 0);
          crate.mesh.position.copy(crate.position);
          crate.mesh.rotation.set(0, 0, 0);
          crate.mesh.visible = true;
        }
        continue;
      }

      const dx = crate.position.x - pPos.x;
      const dz = crate.position.z - pPos.z;
      const distSq = dx * dx + dz * dz;
      const minDist = crate.radius + 0.72;
      const dy = Math.abs(crate.position.y - 0.65 - pPos.y);

      if (distSq < minDist * minDist && dy < 1.75) {
        const fastSmash =
          this.physics.isBoosting ||
          this.physics.airBoostTimer > 0 ||
          this.physics.homingTimer > 0 ||
          this.physics.isSuperForm ||
          this.physics.speed > 13;

        if (fastSmash) {
          crate.broken = true;
          crate.respawnTimer = cyber ? 9999 : 28;
          crate.mesh.visible = false;
          this.rings += 2;
          this.score += 75;
          this.physics.boostEnergy = Math.min(100, this.physics.boostEnergy + 8);
          soundEngine.playHomingHit();
          this.cameraShake = Math.max(this.cameraShake, 0.16);
          this.spawnShockwave(crate.position, 0x38bdf8, 3.2);
          this.spawnVfxBurst(crate.position.x, crate.position.y, crate.position.z, 18, 0x38bdf8, 11, 1.35);
          this.spawnVfxBurst(crate.position.x, crate.position.y, crate.position.z, 8, 0xfacc15, 9, 1.1);
          continue;
        } else {
          const d = Math.sqrt(distSq) || 0.001;
          const nx = dx / d;
          const nz = dz / d;
          const pushOut = minDist - d;
          crate.position.x += nx * pushOut * 0.65;
          crate.position.z += nz * pushOut * 0.65;
          this.physics.position.x -= nx * pushOut * 0.35;
          this.physics.position.z -= nz * pushOut * 0.35;
          crate.velocity.x += nx * (9 + this.physics.speed * 0.6);
          crate.velocity.z += nz * (9 + this.physics.speed * 0.6);
          crate.velocity.y = Math.max(crate.velocity.y, 4.2);
          crate.rotVel.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
        }
      }

      const crateFloorSampler = cyber
        ? cyber.floorHeightAt(crate.position.x, crate.position.z, crate.position.y)
        : groundHeightAt(crate.position.x, crate.position.z);
      if (crate.velocity.lengthSq() > 0.01 || crate.position.y > crateFloorSampler + 0.66) {
        crate.velocity.y -= 32 * dt;
        crate.position.addScaledVector(crate.velocity, dt);
        const floorY = (cyber
          ? cyber.floorHeightAt(crate.position.x, crate.position.z, crate.position.y)
          : groundHeightAt(crate.position.x, crate.position.z)) + 0.65;
        if (crate.position.y <= floorY) {
          crate.position.y = floorY;
          if (crate.velocity.y < -3) {
            crate.velocity.y = -crate.velocity.y * 0.32;
          } else {
            crate.velocity.y = 0;
          }
          const damp = Math.exp(-8 * dt);
          crate.velocity.x *= damp;
          crate.velocity.z *= damp;
          crate.rotVel.multiplyScalar(damp);
        }
        crate.mesh.position.copy(crate.position);
        crate.mesh.rotation.x += crate.rotVel.x * dt;
        crate.mesh.rotation.y += crate.rotVel.y * dt;
        crate.mesh.rotation.z += crate.rotVel.z * dt;
      }
    }

    // 4. Springs, Dash Rings & Boost Pads
    for (const sp of activeSprings) {
      const horizDist = Math.hypot(pPos.x - sp.position.x, pPos.z - sp.position.z);
      const dy = pPos.y - sp.position.y;
      if (sp.cooldown <= 0 && horizDist < 2.45 && dy > -1.4 && dy < 2.5) {
        sp.cooldown = 0.35;
        this.physics.triggerSpringLaunch(sp.impulse, sp.position);
        this.spawnShockwave(sp.position, 0xff2a3a, 4.5);
        this.spawnVfxBurst(sp.position.x, sp.position.y + 0.4, sp.position.z, 12, 0xff4455, 8, 1.0);
        soundEngine.playSpring();
      }
    }

    for (const dr of activeDashRings) {
      const hitRadius = dr.id.startsWith('dr_') ? 5.8 : 3.4;
      if (dr.cooldown <= 0 && dr.position.distanceTo(pPos) < hitRadius) {
        dr.cooldown = 0.4;
        this.physics.activeWall = null;
        this.physics.activeRail = null;
        this.physics.grounded = false;
        this.physics.canAirBoost = true;
        this.physics.springTimer = Math.max(this.physics.springTimer, 0.55);
        this.physics.velocity.copy(dr.direction).multiplyScalar(dr.speed);
        this.physics.facingYaw = Math.atan2(dr.direction.x, dr.direction.z);
        this.spawnShockwave(dr.position, 0xffaa00, 5.2);
        soundEngine.playBoost(true);
      }
    }

    for (const bp of activeBoostPads) {
      if (bp.cooldown <= 0 && bp.position.distanceTo(pPos) < 2.8) {
        bp.cooldown = 0.35;
        this.physics.activeWall = null;
        this.physics.activeRail = null;
        this.physics.velocity.x = bp.direction.x * bp.speed;
        this.physics.velocity.z = bp.direction.z * bp.speed;
        this.physics.facingYaw = Math.atan2(bp.direction.x, bp.direction.z);
        this.physics.boostEnergy = Math.min(100, this.physics.boostEnergy + 24);
        this.spawnShockwave(bp.position, 0x00f0ff, 4.6);
        this.spawnVfxBurst(bp.position.x, bp.position.y + 0.3, bp.position.z, 12, 0x00f0ff, 9, 1.0);
        soundEngine.playBoostPad();
      }
    }

    // 5. Cyber Space Portals & 6. NPCs Dialogue Interaction (Kronos only)
    let interactPrompt: string | null = null;
    if (!cyber) {
      for (const portal of this.world.portals) {
        if (portal.position.distanceTo(pPos) < 5.8) {
          interactPrompt = portal.cleared
            ? `[G] Переиграть ${portal.title}`
            : `[G] Войти в ${portal.title}`;
          if (this.queuedInteract) {
            this.queuedInteract = false;
            this.enterCyberStage(portal.id);
            return { interactPrompt: null };
          }
        }
      }

      for (const [key, rem] of this.npcGreetCooldowns) {
        if (rem <= dt) this.npcGreetCooldowns.delete(key);
        else this.npcGreetCooldowns.set(key, rem - dt);
      }

      for (const npc of this.world.npcs) {
        const npcDist = npc.position.distanceTo(pPos);
        if (npcDist < 5.2) {
          interactPrompt = `[G] Поговорить: ${npc.name}`;
          if (this.queuedInteract) {
            npc.talked = true;
            this.onDialogueTrigger(npc.dialogue);
            continue;
          }
        }
        if (
          (npc.id === 'npc_tails' || npc.id === 'npc_sage') &&
          npcDist < 10.5 &&
          !this.paused &&
          !this.cutsceneActive &&
          !this.comicActive &&
          !this.npcGreetCooldowns.has(npc.id)
        ) {
          const isAres = this.currentWorldZone === 'ares_city';
          const greetSpeaker: 'Тейлз' | 'Сейдж' = npc.id === 'npc_tails' ? 'Тейлз' : 'Сейдж';
          const greetText =
            npc.id === 'npc_tails'
              ? isAres
                ? 'Хей, Соник! Радар уже работает — подойди!'
                : 'Эй, Соник! Сюда! Мне нужна твоя помощь!'
              : isAres
              ? 'Соник... рада видеть тебя. Я готова помочь.'
              : 'Стой, Соник. У меня есть важные данные об острове.';
          const played = voiceEngine.playNpcGreeting(greetSpeaker, greetText);
          if (this.sageCommTimer <= 0) {
            this.sageComm = {
              speaker: greetSpeaker,
              portrait: npc.id === 'npc_tails' ? 'tails' : 'sage',
              text: greetText,
              tone: npc.id === 'npc_tails' ? 'info' : 'warn',
            };
            this.sageCommTimer = 4.5;
          }
          this.npcGreetCooldowns.set(npc.id, played ? 32 : 12);
        }
      }
    }

    // 7. Enemies AI & Contact Damage
    for (const e of activeEnemies) {
      if (!e.alive) continue;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        continue;
      }

      if (e.kind === 'soldier') {
        const sp = e.mesh.getObjectByName('spinner');
        if (sp) sp.rotation.z += dt * 3.5;
        e.mesh.position.y = e.position.y + Math.sin(this.elapsed * 3 + e.position.x) * 0.45;
      } else if (e.kind === 'shield_guardian') {
        const sb = e.mesh.getObjectByName('shieldBubble');
        if (sb) {
          sb.rotation.y += dt * 1.4;
          sb.visible = e.shielded;
        }
      } else if (e.kind === 'titan') {
        const isPhase2 = e.hp < e.maxHp * 0.55;
        e.phase = isPhase2 ? 2 : 1;
        const lArm = e.mesh.getObjectByName('leftTitanArm');
        const rArm = e.mesh.getObjectByName('rightTitanArm');
        const lLeg = e.mesh.getObjectByName('leftTitanLeg');
        const rLeg = e.mesh.getObjectByName('rightTitanLeg');
        const lWing = e.mesh.getObjectByName('leftWyvernWing');
        const rWing = e.mesh.getObjectByName('rightWyvernWing');
        const wTail = e.mesh.getObjectByName('wyvernTail');
        const head = e.mesh.getObjectByName('titanHead');
        const laser = e.mesh.getObjectByName('titanLaserBeam');
        const shieldMesh = e.mesh.getObjectByName('titanShieldMesh');
        if (shieldMesh) {
          shieldMesh.visible = e.shielded;
          shieldMesh.rotation.y += dt * (isPhase2 ? 0.85 : 0.48);
        }
        if (lWing && rWing) {
          const flap = Math.sin(this.elapsed * (isPhase2 ? 6.0 : 3.6)) * 0.38;
          lWing.rotation.z = flap;
          rWing.rotation.z = -flap;
          e.mesh.position.y = e.position.y + Math.sin(this.elapsed * 2.4) * 1.6;
        }
        if (wTail) {
          wTail.rotation.y = Math.sin(this.elapsed * 3.2) * 0.28;
        }
        for (let pi = 0; pi < 4; pi++) {
          const pylon = e.mesh.getObjectByName(`backPylon${pi}`);
          if (pylon) {
            pylon.position.y = (pi < 2 ? 34.2 : 24.5) + Math.sin(this.elapsed * (isPhase2 ? 4.8 : 2.3) + pi) * 0.95;
          }
        }

        const dx = pPos.x - e.position.x;
        const dz = pPos.z - e.position.z;
        const distHoriz = Math.hypot(dx, dz);

        if (distHoriz < 84) {
          const targetAngle = Math.atan2(dx, dz);
          const turnSpeed = e.attackState === 'sweep' ? 1.15 : e.attackState === 'laser' ? 0.72 : isPhase2 ? 2.8 : 2.0;
          e.mesh.rotation.y +=
            Math.atan2(Math.sin(targetAngle - e.mesh.rotation.y), Math.cos(targetAngle - e.mesh.rotation.y)) *
            dt *
            turnSpeed;

          e.attackTimer += dt;
          const stateDur = e.attackDuration || (isPhase2 ? 1.65 : 2.2);

          if (!e.attackState || e.attackState === 'idle') {
            if (laser) laser.visible = false;
            if (lArm) lArm.rotation.x = Math.sin(this.elapsed * 2.2) * 0.44;
            if (rArm) rArm.rotation.x = -Math.sin(this.elapsed * 2.2) * 0.44;
            if (lLeg) lLeg.rotation.x = THREE.MathUtils.damp(lLeg.rotation.x, 0, 8, dt);
            if (rLeg) rLeg.rotation.x = THREE.MathUtils.damp(rLeg.rotation.x, 0, 8, dt);
            if (head) head.rotation.y = THREE.MathUtils.damp(head.rotation.y, 0, 6, dt);

            if (e.attackTimer >= (isPhase2 ? 1.15 : 1.75)) {
              e.attackTimer = 0;
              const nextRoll = Math.random();
              if (distHoriz < 34 && nextRoll < 0.42) {
                e.attackState = 'stomp';
                e.attackDuration = 1.18;
              } else if (nextRoll < 0.68) {
                e.attackState = 'barrage';
                e.attackDuration = 1.85;
              } else {
                e.attackState = isPhase2 ? 'sweep' : 'laser';
                e.attackDuration = isPhase2 ? 2.5 : 2.1;
              }
            }
          } else if (e.attackState === 'stomp') {
            if (laser) laser.visible = false;
            const k = Math.min(1, e.attackTimer / 1.18);
            const lift = k < 0.52 ? Math.sin((k / 0.52) * Math.PI * 0.5) * 0.64 : (1 - (k - 0.52) / 0.48) * 0.64;
            if (rLeg) rLeg.rotation.x = -lift;
            if (lArm) lArm.rotation.x = -lift * 1.4;
            if (rArm) rArm.rotation.x = -lift * 1.4;

            if (k >= 0.56 && (e.attackDuration ?? 0) > 0) {
              e.attackDuration = -1; // impact once per stomp
              this.cameraShake = Math.max(this.cameraShake, 0.68);
              this.spawnShockwave(e.position, 0xff2244, 30);
              soundEngine.playThunder();
              if (distHoriz < 31 && pPos.y - e.position.y < 6.5 && this.physics.invulnTimer <= 0) {
                if (this.physics.parryTimer > 0) {
                  this.triggerParryCounter(e);
                } else {
                  this.applyPlayerDamage(
                    e.position,
                    this.currentWorldZone === 'ares_city' ? 'Ударная волна Виверна' : 'Ударная волна Гиганто',
                    25,
                    true,
                    12
                  );
                }
              }
            }
            if (e.attackTimer >= 1.18) {
              e.attackTimer = 0;
              e.attackState = 'idle';
              e.attackDuration = 1.6;
            }
          } else if (e.attackState === 'barrage') {
            if (laser) laser.visible = false;
            const k = Math.min(1, e.attackTimer / 1.85);
            if (lArm) lArm.rotation.x = -0.85 * Math.sin(k * Math.PI);
            if (rArm) rArm.rotation.x = -0.85 * Math.sin(k * Math.PI);
            if (
              (Math.abs(e.attackTimer - 0.45) < dt * 0.9 || Math.abs(e.attackTimer - 1.15) < dt * 0.9) &&
              distHoriz < 44
            ) {
              this.cameraShake = Math.max(this.cameraShake, 0.45);
              this.spawnShockwave(e.position, 0xff3b5c, 42);
              soundEngine.playThunder();
              if (distHoriz < 40 && Math.abs(pPos.y - e.position.y) < 18 && this.physics.invulnTimer <= 0) {
                if (this.physics.parryTimer > 0) {
                  this.triggerParryCounter(e);
                } else {
                  this.applyPlayerDamage(
                    e.position,
                    'Импульс Колосса',
                    22,
                    true,
                    10
                  );
                }
              }
            }
            if (e.attackTimer >= 1.85) {
              e.attackTimer = 0;
              e.attackState = 'idle';
              e.attackDuration = 1.5;
            }
          } else if (e.attackState === 'laser' || e.attackState === 'sweep') {
            const warmup = isPhase2 ? 0.48 : 0.58;
            const activeBeam = e.attackTimer >= warmup;
            if (laser) laser.visible = activeBeam;
            if (head) {
              head.rotation.y =
                e.attackState === 'sweep'
                  ? Math.sin((e.attackTimer - warmup) * 2.45) * 0.72
                  : 0;
              head.rotation.x = 0.28;
            }
            if (activeBeam && this.physics.invulnTimer <= 0) {
              const totalYaw = e.mesh.rotation.y + (head ? head.rotation.y : 0);
              const bx = Math.sin(totalYaw);
              const bz = Math.cos(totalYaw);
              const proj = dx * bx + dz * bz;
              const perp = Math.abs(dx * bz - dz * bx);
              if (proj > 4 && proj < 70 && perp < 3.6 && pPos.y < e.position.y + 38) {
                if (this.physics.parryTimer > 0) {
                  this.triggerParryCounter(e);
                } else {
                  this.applyPlayerDamage(e.position, 'Лазер Колосса', 24, true, 14);
                }
              }
            }
            if (e.attackTimer >= stateDur) {
              if (laser) laser.visible = false;
              if (head) head.rotation.x = 0;
              e.attackTimer = 0;
              e.attackState = 'idle';
              e.attackDuration = 1.6;
            }
          }
        } else {
          if (laser) laser.visible = false;
          e.attackState = 'idle';
        }
      }

      // Damage check if player collides without attacking/boosting/parry (boss slams also pierce Super Sonic!)
      const distToEnemy = e.position.distanceTo(pPos);
      const isTitanHit = e.kind === 'titan';
      if (
        distToEnemy < e.radius + 0.65 &&
        this.physics.invulnTimer <= 0 &&
        this.physics.homingTimer <= 0 &&
        !this.physics.isBoosting &&
        (!this.physics.isSuperForm || isTitanHit)
      ) {
        if (this.physics.parryTimer > 0) {
          this.triggerParryCounter(e);
        } else {
          this.applyPlayerDamage(
            e.position,
            isTitanHit ? 'Титан' : 'Враг',
            isTitanHit ? 22 : 20,
            isTitanHit,
            10
          );
        }
      }
    }

    if (!cyber && !this.multiplayerActive && this.currentWorldZone !== 'combined') {
      const boss = this.world.enemies.find((e) => e.kind === 'titan');
      if (boss && !boss.alive) {
        if (this.currentWorldZone === 'kronos') {
          this.triggerKronosBossCleared();
        } else if (!this.endingCutsceneTriggered) {
          this.startVictoryEndingCutscene();
        }
      }
    }

    this.queuedInteract = false;
    return { interactPrompt };
  }

  private triggerParryCounter(attacker?: EnemyEntity): void {
    const p = this.physics;
    p.parryTimer = 0;
    p.invulnTimer = 0.65;
    p.boostEnergy = Math.min(100, p.boostEnergy + 35);
    p.abilityStamina = Math.min(p.abilityMaxStamina, p.abilityStamina + 25);
    this.score += 250;
    this.comboCount += 1;
    this.comboTimer = 4.0;
    this.cameraShake = Math.max(this.cameraShake, 0.42);
    soundEngine.playHomingHit();
    this.spawnShockwave(p.position, 0xff2a55, 11);
    this.spawnVfxBurst(p.position.x, p.position.y + 1.0, p.position.z, 20, 0xfbbf24, 13, 1.4);

    if (attacker && attacker.kind !== 'titan') {
      if (attacker.shielded) attacker.shielded = false;
      attacker.stunTimer = 2.6;
      attacker.hp -= 18;
      if (attacker.hp <= 0) {
        this.handleHomingImpact(attacker);
      }
    }
    this.onToast('ПАРИРОВАНИЕ! +35 Boost · Контрудар!');
  }

  private handleCharacterAbilityPress(): void {
    const p = this.physics;
    if (p.abilityCooldown > 0) return;
    if (p.abilityFatigued || p.abilityStamina < 18) {
      this.onToast('Усталость: дайте шкале восстановиться!');
      return;
    }

    const activeEnemies = this.activeCyberStage ? this.activeCyberStage.enemies : this.world.enemies;
    const cid = p.characterId;
    const auraHex = this.hero.customAuraHex ?? 0x22e8ff;
    p.abilityStamina = Math.max(0, p.abilityStamina - 24);
    if (p.abilityStamina <= 0.1) {
      p.abilityFatigued = true;
    }

    const pulseEnemies = (radius: number, damage: number, stunSec: number, launchUp = false) => {
      for (const e of activeEnemies) {
        if (!e.alive || e.kind === 'titan') continue;
        if (e.position.distanceTo(p.position) <= radius) {
          if (e.shielded) e.shielded = false;
          e.stunTimer = Math.max(e.stunTimer, stunSec);
          e.hp -= damage;
          if (launchUp) {
            e.position.y += 2.2;
          }
          if (e.hp <= 0) {
            this.handleHomingImpact(e);
          }
        }
      }
    };

    if (cid === 'knuckles') {
      p.parryTimer = 0.95;
      p.abilityBurstTimer = 0.95;
      p.abilityCooldown = 2.4;
      this.spawnShockwave(p.position, 0xff2244, 7.5);
      soundEngine.playBoost(true);
      this.onToast('Багровое Парирование активно!');
    } else if (cid === 'sage') {
      p.parryTimer = 1.25;
      p.abilityBurstTimer = 1.25;
      p.abilityCooldown = 3.0;
      pulseEnemies(9.0, 20, 2.2);
      this.spawnShockwave(p.position, 0xff1e42, 9.5);
      soundEngine.playCyloopSuccess();
      this.onToast('Кибер-Эгида: щит отражения активен!');
    } else if (cid === 'shadow') {
      p.parryTimer = 0.55;
      p.abilityBurstTimer = 0.85;
      p.abilityCooldown = 2.6;
      const fwdX = Math.sin(p.facingYaw);
      const fwdZ = Math.cos(p.facingYaw);
      const targetX = p.position.x + fwdX * 14;
      const targetZ = p.position.z + fwdZ * 14;
      const targetGround = this.sampleWorldGroundHeight(targetX, targetZ, p.position.y + 3);
      p.position.set(targetX, Math.max(p.position.y, targetGround + 0.4), targetZ);
      p.velocity.x = fwdX * 42;
      p.velocity.z = fwdZ * 42;
      pulseEnemies(10.0, 32, 2.0);
      this.spawnShockwave(p.position, 0xef4444, 10.5);
      this.spawnVfxBurst(p.position.x, p.position.y + 0.8, p.position.z, 22, 0xf97316, 12, 1.3);
      soundEngine.playBoost(true);
      this.onToast('Хаос-Контроль!');
    } else if (cid === 'silver') {
      p.parryTimer = 0.7;
      p.abilityBurstTimer = 0.85;
      p.abilityCooldown = 2.6;
      pulseEnemies(11.0, 26, 2.4, true);
      this.spawnShockwave(p.position, 0x2dd4bf, 11.0);
      soundEngine.playCyloopSuccess();
      this.onToast('Психокинетическая Волна!');
    } else if (cid === 'blaze') {
      p.parryTimer = 0.65;
      p.abilityBurstTimer = 0.85;
      p.abilityCooldown = 2.4;
      pulseEnemies(9.0, 38, 1.8);
      this.spawnShockwave(p.position, 0xfb923c, 9.5);
      this.spawnVfxBurst(p.position.x, p.position.y + 0.8, p.position.z, 24, 0xf97316, 11, 1.4);
      soundEngine.playBoost(true);
      this.onToast('Взрыв Солнечного Пламени!');
    } else if (cid === 'tails') {
      p.abilityBurstTimer = 0.85;
      p.abilityCooldown = 2.2;
      p.grounded = false;
      p.velocity.y = 20.5;
      pulseEnemies(8.0, 22, 1.8);
      this.spawnShockwave(p.position, 0xfbbf24, 8.0);
      soundEngine.playJump(true);
      this.onToast('Винтовой Импульс!');
    } else {
      p.parryTimer = 0.42;
      p.abilityBurstTimer = 0.7;
      p.abilityCooldown = 2.2;
      const fwdX = Math.sin(p.facingYaw);
      const fwdZ = Math.cos(p.facingYaw);
      p.velocity.x = fwdX * 48;
      p.velocity.z = fwdZ * 48;
      if (!p.boostExhausted && p.boostEnergy > 4) {
        p.isBoosting = true;
      }
      pulseEnemies(7.5, Math.round(22 * this.attackDamageMult), 1.5);
      this.spawnShockwave(p.position, auraHex, 8.0);
      soundEngine.playBoost(true);
      this.onToast('Звуковая Волна!');
    }
  }

  private applyMeleePose(
    rig: HeroRig,
    kind: string,
    rawProgress: number,
    moveSpeedRatio = 0,
    isGrounded = true
  ): void {
    const p = THREE.MathUtils.clamp(rawProgress, 0, 1);
    const speedBlend = THREE.MathUtils.clamp(moveSpeedRatio, 0, 1);
    // Snappy entry -> crisp full-power strike with brief impact hold -> smooth recovery back to locomotion
    const envIn = THREE.MathUtils.smoothstep(p, 0.0, 0.10);
    const envOut = 1.0 - THREE.MathUtils.smoothstep(p, 0.68, 1.0);
    const w = envIn * envOut;
    if (w <= 0.001) return;

    const baseY = rig.bodyGroup.position.y;
    const baseBodyX = rig.bodyGroup.rotation.x;
    const baseBodyY = rig.bodyGroup.rotation.y;
    const baseBodyZ = rig.bodyGroup.rotation.z;
    // Keep torso torque strong & expressive even while running
    const yawScale = THREE.MathUtils.lerp(1.0, 0.90, speedBlend);

    let bodyY = baseY;
    let bodyRotX = baseBodyX;
    let bodyRotY = baseBodyY;
    let bodyRotZ = baseBodyZ;
    let headRotX = rig.headGroup.rotation.x;
    let headRotY = rig.headGroup.rotation.y;
    let headRotZ = rig.headGroup.rotation.z;

    let lArmX = rig.leftArm.rotation.x;
    let lArmY = rig.leftArm.rotation.y;
    let lArmZ = rig.leftArm.rotation.z;
    let rArmX = rig.rightArm.rotation.x;
    let rArmY = rig.rightArm.rotation.y;
    let rArmZ = rig.rightArm.rotation.z;
    let lForeX = rig.leftForearm.rotation.x;
    let lForeZ = rig.leftForearm.rotation.z;
    let rForeX = rig.rightForearm.rotation.x;
    let rForeZ = rig.rightForearm.rotation.z;

    let lLegX = rig.leftLeg.rotation.x;
    let lLegY = rig.leftLeg.rotation.y;
    let lLegZ = rig.leftLeg.rotation.z;
    let rLegX = rig.rightLeg.rotation.x;
    let rLegY = rig.rightLeg.rotation.y;
    let rLegZ = rig.rightLeg.rotation.z;
    let lShinX = rig.leftShin.rotation.x;
    let rShinX = rig.rightShin.rotation.x;
    let lShoeX = rig.leftShoe.rotation.x;
    let rShoeX = rig.rightShoe.rotation.x;

    // Keep strong martial-arts split stance while letting moving combos lunge naturally
    let lLegW = w * THREE.MathUtils.lerp(1.0, 0.56, speedBlend);
    let rLegW = w * THREE.MathUtils.lerp(1.0, 0.56, speedBlend);
    let bobKeep = THREE.MathUtils.lerp(1.0, 0.65, speedBlend);

    if (kind === 'punch_r') {
      const coil = THREE.MathUtils.smoothstep(p, 0.0, 0.18);
      const snap = THREE.MathUtils.smoothstep(p, 0.14, 0.34);
      const settle = THREE.MathUtils.smoothstep(p, 0.50, 0.84);
      const lungeLean = 0.14 * speedBlend * Math.sin(p * Math.PI);

      bodyY = baseY + (-0.07 * coil + 0.03 * settle) * bobKeep;
      bodyRotY = (0.44 * coil - 0.96 * snap + 0.28 * settle) * yawScale + baseBodyY * 0.25;
      bodyRotX = baseBodyX * 0.35 + 0.06 * coil + 0.22 * snap - 0.07 * settle + lungeLean;
      bodyRotZ = -0.07 * coil + 0.16 * snap - 0.06 * settle;

      headRotY = -bodyRotY * 0.88;
      headRotX = -bodyRotX * 0.74;
      headRotZ = -bodyRotZ * 0.74;

      // Striking arm (+X side): crisp chamber -> explosive straight cross through center-line
      rArmX = THREE.MathUtils.lerp(0.68 * coil, -1.72 + 0.18 * settle, snap);
      rArmZ = THREE.MathUtils.lerp(0.42 * coil, 0.44 - 0.14 * settle, snap);
      rArmY = THREE.MathUtils.lerp(0.18 * coil, -0.18, snap);
      rForeX = THREE.MathUtils.lerp(-1.86 * coil, -0.04 - 0.46 * settle, snap);
      rForeZ = 0;

      // Opposite arm (-X side): crisp tight jaw guard with athletic elbow tuck
      lArmX = THREE.MathUtils.lerp(-0.96 * coil, -0.84, snap);
      lArmZ = THREE.MathUtils.lerp(0.24 * coil, 0.30, snap);
      lArmY = 0.14 * snap;
      lForeX = THREE.MathUtils.lerp(-1.72 * coil, -2.02, snap);
      lForeZ = 0.42 * snap;

      // Punchy boxing split-stance lunge
      lLegX = THREE.MathUtils.lerp(-0.26 * coil, -0.50, snap);
      lLegY = -bodyRotY * 0.72;
      lLegZ = -bodyRotZ * 0.50;
      lShinX = THREE.MathUtils.lerp(0.38 * coil, 0.58, snap);
      lShoeX = -0.10 * snap;
      rLegX = THREE.MathUtils.lerp(0.22 * coil, 0.48, snap);
      rLegY = -bodyRotY * 0.72;
      rLegZ = -bodyRotZ * 0.50;
      rShinX = THREE.MathUtils.lerp(0.30 * coil, 0.18, snap);
      rShoeX = 0.24 * snap;
    } else if (kind === 'punch_l') {
      const coil = THREE.MathUtils.smoothstep(p, 0.0, 0.18);
      const snap = THREE.MathUtils.smoothstep(p, 0.14, 0.36);
      const settle = THREE.MathUtils.smoothstep(p, 0.52, 0.86);
      const lungeLean = 0.13 * speedBlend * Math.sin(p * Math.PI);

      bodyY = baseY + (-0.07 * coil + 0.03 * settle) * bobKeep;
      bodyRotY = (-0.44 * coil + 0.98 * snap - 0.28 * settle) * yawScale + baseBodyY * 0.25;
      bodyRotX = baseBodyX * 0.35 + 0.06 * coil + 0.20 * snap - 0.06 * settle + lungeLean;
      bodyRotZ = 0.09 * coil - 0.18 * snap + 0.06 * settle;

      headRotY = -bodyRotY * 0.88;
      headRotX = -bodyRotX * 0.74;
      headRotZ = -bodyRotZ * 0.74;

      // Hook arm (-X side): wide coil out -> explosive horizontal sweep across chin height
      lArmX = THREE.MathUtils.lerp(-0.64 * coil, -1.56 + 0.16 * settle, snap);
      lArmZ = THREE.MathUtils.lerp(-0.90 * coil, -0.06, snap);
      lArmY = THREE.MathUtils.lerp(-0.22 * coil, 0.24, snap);
      lForeX = THREE.MathUtils.lerp(-0.94 * coil, -0.20, snap);
      lForeZ = THREE.MathUtils.lerp(0.26 * coil, 1.34 - 0.24 * settle, snap);

      // Opposite arm (+X side): crisp tight jaw guard
      rArmX = THREE.MathUtils.lerp(-0.96 * coil, -0.84, snap);
      rArmZ = THREE.MathUtils.lerp(-0.24 * coil, -0.30, snap);
      rArmY = -0.14 * snap;
      rForeX = THREE.MathUtils.lerp(-1.72 * coil, -2.02, snap);
      rForeZ = -0.42 * snap;

      // Mirrored boxing split-stance lunge
      rLegX = THREE.MathUtils.lerp(-0.26 * coil, -0.48, snap);
      rLegY = -bodyRotY * 0.72;
      rLegZ = -bodyRotZ * 0.50;
      rShinX = THREE.MathUtils.lerp(0.38 * coil, 0.56, snap);
      rShoeX = -0.10 * snap;
      lLegX = THREE.MathUtils.lerp(0.22 * coil, 0.46, snap);
      lLegY = -bodyRotY * 0.72;
      lLegZ = -bodyRotZ * 0.50;
      lShinX = THREE.MathUtils.lerp(0.30 * coil, 0.20, snap);
      lShoeX = 0.22 * snap;
    } else if (kind === 'kick') {
      const chamber = THREE.MathUtils.smoothstep(p, 0.0, 0.18);
      const extend = THREE.MathUtils.smoothstep(p, 0.15, 0.36);
      const rechamber = THREE.MathUtils.smoothstep(p, 0.54, 0.80);
      const airKick = isGrounded ? 0 : 1;

      // Full iconic kick silhouette on both ground and mid-air!
      rLegW = w;
      lLegW = airKick ? w * 0.90 : w;
      bobKeep = airKick ? 0.6 : THREE.MathUtils.lerp(1.0, 0.7, speedBlend);

      bodyY = baseY + (-0.05 * chamber + 0.05 * extend) * bobKeep;
      bodyRotY = (0.34 * chamber - 1.02 * extend + 0.38 * rechamber) * yawScale;
      bodyRotZ = 0.20 * chamber + 0.32 * extend - 0.20 * rechamber;
      bodyRotX =
        0.04 * chamber -
        THREE.MathUtils.lerp(0.24, 0.12, speedBlend) * extend +
        0.12 * rechamber +
        0.18 * airKick * extend;

      headRotY = -bodyRotY * 0.84;
      headRotZ = -bodyRotZ * 0.82;
      headRotX = -bodyRotX * 0.78;

      // Kicking leg (+X side): high chamber -> snappy full-height roundhouse / side extension
      rLegX = THREE.MathUtils.lerp(-1.14 * chamber, -1.36 + 0.48 * rechamber, extend);
      rLegZ = THREE.MathUtils.lerp(0.46 * chamber, THREE.MathUtils.lerp(1.0, 0.72, airKick) - 0.38 * rechamber, extend);
      rLegY = THREE.MathUtils.lerp(0.12 * chamber, -0.28 + 0.18 * rechamber, extend);
      rShinX = THREE.MathUtils.lerp(1.84 * chamber, 0.03 + 1.26 * rechamber, extend);
      rShoeX = THREE.MathUtils.lerp(0.34 * chamber, 0.48 - 0.28 * rechamber, extend);

      // Support leg (-X side): planted cleanly on ground, tucked dynamically in mid-air
      if (airKick) {
        lLegX = THREE.MathUtils.lerp(-0.24 * chamber, -0.64 + 0.30 * rechamber, extend);
        lLegZ = -0.22 * extend;
        lLegY = -bodyRotY * 0.35;
        lShinX = THREE.MathUtils.lerp(1.02 * chamber, 1.32, extend);
        lShoeX = 0.30 * extend;
      } else {
        lLegX = -bodyRotX * 0.78 + 0.06 * chamber;
        lLegZ = -bodyRotZ * 0.90;
        lLegY = -bodyRotY * 0.68;
        lShinX = 0.24;
        lShoeX = -0.14 * extend;
      }

      // Athletic guard & rotational counterbalance
      lArmX = THREE.MathUtils.lerp(-0.96 * chamber, -0.82, extend);
      lArmZ = THREE.MathUtils.lerp(-0.20 * chamber, -0.46, extend);
      lForeX = -1.66;
      lForeZ = 0.38;
      rArmX = THREE.MathUtils.lerp(-0.80 * chamber, 0.40, extend);
      rArmZ = THREE.MathUtils.lerp(0.28 * chamber, 0.62, extend);
      rForeX = THREE.MathUtils.lerp(-1.58 * chamber, -0.84, extend);
      rForeZ = 0;
    }

    rig.bodyGroup.position.y = Math.max(0.92, THREE.MathUtils.lerp(rig.bodyGroup.position.y, bodyY, w));
    rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(rig.bodyGroup.rotation.x, bodyRotX, w);
    rig.bodyGroup.rotation.y = THREE.MathUtils.lerp(rig.bodyGroup.rotation.y, bodyRotY, w);
    rig.bodyGroup.rotation.z = THREE.MathUtils.lerp(rig.bodyGroup.rotation.z, bodyRotZ, w);

    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, headRotX, w);
    rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, headRotY, w);
    rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, headRotZ, w);

    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, lArmX, w);
    rig.leftArm.rotation.y = THREE.MathUtils.lerp(rig.leftArm.rotation.y, lArmY, w);
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, lArmZ, w);
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, rArmX, w);
    rig.rightArm.rotation.y = THREE.MathUtils.lerp(rig.rightArm.rotation.y, rArmY, w);
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, rArmZ, w);

    rig.leftForearm.rotation.x = THREE.MathUtils.lerp(rig.leftForearm.rotation.x, lForeX, w);
    rig.leftForearm.rotation.z = THREE.MathUtils.lerp(rig.leftForearm.rotation.z, lForeZ, w);
    rig.rightForearm.rotation.x = THREE.MathUtils.lerp(rig.rightForearm.rotation.x, rForeX, w);
    rig.rightForearm.rotation.z = THREE.MathUtils.lerp(rig.rightForearm.rotation.z, rForeZ, w);

    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, lLegX, lLegW);
    rig.leftLeg.rotation.y = THREE.MathUtils.lerp(rig.leftLeg.rotation.y, lLegY, lLegW);
    rig.leftLeg.rotation.z = THREE.MathUtils.lerp(rig.leftLeg.rotation.z, lLegZ, lLegW);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, rLegX, rLegW);
    rig.rightLeg.rotation.y = THREE.MathUtils.lerp(rig.rightLeg.rotation.y, rLegY, rLegW);
    rig.rightLeg.rotation.z = THREE.MathUtils.lerp(rig.rightLeg.rotation.z, rLegZ, rLegW);

    rig.leftShin.rotation.x = THREE.MathUtils.lerp(rig.leftShin.rotation.x, lShinX, lLegW);
    rig.rightShin.rotation.x = THREE.MathUtils.lerp(rig.rightShin.rotation.x, rShinX, rLegW);
    rig.leftShoe.rotation.x = THREE.MathUtils.lerp(rig.leftShoe.rotation.x, lShoeX, lLegW);
    rig.rightShoe.rotation.x = THREE.MathUtils.lerp(rig.rightShoe.rotation.x, rShoeX, rLegW);
  }

  private updateHeroVisualsAndTrails(dt: number): void {
    const p = this.physics;
    this.hero.root.position.copy(p.position);
    this.hero.root.quaternion.copy(p.orientation);

    // Consume hard-landing impact into squash animation + dust burst
    if (p.justLandedImpact > 0) {
      this.landingSquash = Math.min(1, p.justLandedImpact);
      this.spawnVfxBurst(
        p.position.x,
        p.position.y + 0.15,
        p.position.z,
        12,
        0xd6d3d1,
        5 + p.justLandedImpact * 4,
        0.95
      );
      if (p.justLandedImpact > 0.65) {
        this.spawnShockwave(p.position, p.isSuperForm ? 0xffd700 : 0xa5f3fc, 3.6);
      }
      p.justLandedImpact = 0;
    }
    if (this.landingSquash > 0) {
      this.landingSquash = Math.max(0, this.landingSquash - dt * 5.4);
    }

    const speedRatio = THREE.MathUtils.clamp(p.speed / 48, 0, 1);
    const isGrinding = p.movementState === 'rail_grind';
    const isTailsFlight =
      this.activeCharacterId === 'tails' && !p.grounded && !p.activeWall && !isGrinding && p.abilityActive;
    const isKnucklesGlide =
      this.activeCharacterId === 'knuckles' && !p.grounded && !p.activeWall && !isGrinding && p.abilityActive;
    const isBall =
      !isTailsFlight &&
      !isKnucklesGlide &&
      (p.movementState === 'homing' || (p.movementState === 'air' && p.velocity.y > 3.5));
    const isAirFalling =
      !isBall && !isGrinding && !isTailsFlight && !isKnucklesGlide && !p.grounded && !p.activeWall;

    this.hero.spinBall.visible = isBall;
    this.hero.headGroup.visible = !isBall;
    this.hero.leftArm.visible = !isBall;
    this.hero.rightArm.visible = !isBall;
    this.hero.leftLeg.visible = !isBall;
    this.hero.rightLeg.visible = !isBall;

    // Target bone rotations for smooth procedural blending (bodyY 1.03 keeps shoe soles cleanly above ground)
    let bodyY = 1.03;
    let bodyRotX = 0;
    let bodyRotY = 0;
    let bodyRotZ = 0;
    let headRotX = 0;
    let headRotY = 0;
    let lLegX = 0;
    let rLegX = 0;
    let lLegY = 0;
    let rLegY = 0;
    let lLegZ = 0;
    let rLegZ = 0;
    let lShinX = 0.14;
    let rShinX = 0.14;
    let lShoeX = 0;
    let rShoeX = 0;
    let lArmX = 0.1;
    let rArmX = 0.1;
    let lArmZ = -0.14;
    let rArmZ = 0.14;
    let lForeX = -0.38;
    let rForeX = -0.38;

    if (isBall) {
      this.hero.spinBall.rotation.x += dt * 28;
      this.hero.spinBall.rotation.y += dt * 7;
      const ringA = this.hero.spinBall.getObjectByName('spinRingA');
      const ringB = this.hero.spinBall.getObjectByName('spinRingB');
      if (ringA) ringA.rotation.z += dt * 18;
      if (ringB) ringB.rotation.x -= dt * 21;
    } else if (isTailsFlight) {
      // Helicopter-style twin-tail suspension: Tails hangs below spinning rotor blades with dangling legs
      const dangle = Math.sin(this.elapsed * 11) * 0.1;
      bodyY = 0.86 + Math.sin(this.elapsed * 9.5) * 0.04;
      bodyRotX = 0.52;
      bodyRotZ = Math.sin(this.elapsed * 5.2) * 0.06;
      headRotX = -0.4;
      lArmX = -0.32;
      rArmX = -0.32;
      lArmZ = -0.74;
      rArmZ = 0.74;
      lForeX = -0.25;
      rForeX = -0.25;
      lLegX = 0.24 + dangle;
      rLegX = 0.34 - dangle;
      lShinX = 0.52;
      rShinX = 0.58;
      if (Math.random() < 0.65) {
        this.spawnVfx(
          p.position.x + (Math.random() - 0.5) * 0.9,
          p.position.y + 1.5,
          p.position.z + (Math.random() - 0.5) * 0.9,
          (Math.random() - 0.5) * 2.8,
          -3.5 - Math.random() * 2.5,
          (Math.random() - 0.5) * 2.8,
          0xfef08a,
          0.65,
          0.26
        );
      }
    } else if (isKnucklesGlide) {
      // Iconic head-first horizontal echidna glide with spiked fists stretched straight ahead
      bodyY = 1.02;
      bodyRotX = 1.32;
      headRotX = -1.06;
      lArmX = -1.62;
      rArmX = -1.62;
      lArmZ = -0.22;
      rArmZ = 0.22;
      lForeX = -0.06;
      rForeX = -0.06;
      lLegX = 0.16;
      rLegX = -0.08;
      lShinX = 0.14;
      rShinX = 0.2;
    } else if (isGrinding) {
      // Realistic inline Soap-shoe rail grind: both boots planted inline, knees absorbing vibration, counterweight balance
      const grindVib = Math.sin(this.elapsed * 7.2) * 0.032 + Math.sin(this.elapsed * 18.5) * 0.01;
      const leanCarve = Math.sin(this.elapsed * 3.8);
      const armBalance = Math.sin(this.elapsed * 5.2);
      bodyY = (p.isBoosting ? 0.92 : 0.96) + grindVib * 0.45;
      bodyRotY = 0.4 + leanCarve * 0.05;
      bodyRotX = p.isBoosting ? 0.42 : 0.28;
      bodyRotZ = leanCarve * 0.055;
      headRotY = -bodyRotY * 0.88;
      headRotX = -bodyRotX * 0.72;

      lLegX = -0.62 - grindVib * 0.9;
      lShinX = 0.56 + grindVib * 1.4;
      lShoeX = -(lLegX + lShinX);
      rLegX = 0.32 - grindVib * 0.7;
      rShinX = 0.24 + grindVib * 1.2;
      rShoeX = -(rLegX + rShinX);

      if (p.isBoosting) {
        lArmX = 1.08 + armBalance * 0.08;
        rArmX = 1.08 - armBalance * 0.08;
        lArmZ = -0.38;
        rArmZ = 0.38;
        lForeX = 0.16;
        rForeX = 0.16;
      } else {
        lArmX = -0.26 + armBalance * 0.18;
        rArmX = 0.62 - armBalance * 0.18;
        lArmZ = -0.74 + leanCarve * 0.08;
        rArmZ = 0.66 - leanCarve * 0.08;
        lForeX = -0.44;
        rForeX = -0.22;
      }

      // Twin-boot friction sparks streaming behind front & rear shoes along the rail (extra cyan glow on 360° loop tubes!)
      const isLoopRail = Boolean(p.activeRail?.isLoopTube);
      const fwdX = Math.sin(p.facingYaw);
      const fwdZ = Math.cos(p.facingYaw);
      if (isLoopRail || Math.random() < 0.92) {
        const footOff = Math.random() < 0.5 ? 0.18 : -0.3;
        this.spawnVfx(
          p.position.x + fwdX * footOff + (Math.random() - 0.5) * 0.12,
          p.position.y + 0.05,
          p.position.z + fwdZ * footOff + (Math.random() - 0.5) * 0.12,
          -p.velocity.x * 0.25 + (Math.random() - 0.5) * 2.8,
          -p.velocity.y * 0.2 + 1.2 + Math.random() * 3.0,
          -p.velocity.z * 0.25 + (Math.random() - 0.5) * 2.8,
          isLoopRail
            ? Math.random() < 0.58 ? 0x38bdf8 : 0xfacc15
            : Math.random() < 0.74 ? 0xfbbf24 : 0x38bdf8,
          isLoopRail ? 1.15 : 0.95,
          isLoopRail ? 0.34 : 0.25
        );
      }
    } else if (isAirFalling) {
      // Dynamic mid-air fall / air-boost stretch
      bodyRotX = p.airBoostTimer > 0 ? 0.55 : 0.22;
      headRotX = -bodyRotX * 0.7;
      lLegX = -0.28 + Math.sin(this.elapsed * 10) * 0.12;
      rLegX = 0.22 - Math.sin(this.elapsed * 10) * 0.12;
      lShinX = 0.55;
      rShinX = 0.35;
      if (p.airBoostTimer > 0) {
        lArmX = 1.22;
        rArmX = 1.22;
        lArmZ = -0.36;
        rArmZ = 0.36;
        lForeX = 0.18;
        rForeX = 0.18;
      } else {
        lArmX = -0.65;
        rArmX = -0.65;
        lArmZ = -0.58;
        rArmZ = 0.58;
        lForeX = -0.3;
        rForeX = -0.3;
      }
    } else if (p.isSkidding) {
      // Sharp braking heel-plant skid pose + friction sparks
      bodyY = 0.96;
      bodyRotX = -0.26;
      bodyRotY = 0.22;
      headRotX = 0.18;
      lLegX = -0.68;
      lShinX = 0.25;
      rLegX = 0.44;
      rShinX = 0.72;
      lArmX = -0.2;
      rArmX = -0.2;
      lArmZ = -0.82;
      rArmZ = 0.82;
      lForeX = -0.35;
      rForeX = -0.35;

      if (Math.random() < 0.85) {
        this.spawnVfx(
          p.position.x + (Math.random() - 0.5) * 0.4,
          p.position.y + 0.1,
          p.position.z + (Math.random() - 0.5) * 0.4,
          (Math.random() - 0.5) * 5,
          2 + Math.random() * 3,
          (Math.random() - 0.5) * 5,
          Math.random() < 0.5 ? 0xfef08a : 0x38bdf8,
          0.95,
          0.28
        );
      }
    } else if (p.speed > 1.2) {
      const sprintBlend = THREE.MathUtils.smoothstep(p.speed, 7.5, 16.5);

      if (this.activeCharacterId === 'shadow') {
        // Shadow's iconic Rocket-Skate / Ice-Skating locomotion (long smooth carving glides + jet sparks)
        this.runPhase += dt * (4.8 + speedRatio * 7.8);
        const s = Math.sin(this.runPhase);
        const c = Math.cos(this.runPhase);
        const skatePush = 0.48 + speedRatio * 0.36;

        const skateSign = s >= 0 ? 1 : -1;
        if ((p.grounded || p.activeWall) && skateSign !== this.prevFootSign) {
          this.prevFootSign = skateSign;
          this.spawnVfx(
            p.position.x + (Math.random() - 0.5) * 0.35,
            p.position.y + (p.waterSkimming ? 0.06 : 0.1),
            p.position.z + (Math.random() - 0.5) * 0.35,
            (Math.random() - 0.5) * 3.4,
            1.6 + Math.random() * 1.8,
            (Math.random() - 0.5) * 3.4,
            p.waterSkimming ? 0xe0f2fe : 0xff7b29,
            0.85 + speedRatio * 0.4,
            0.3
          );
        }
        if ((p.grounded || p.waterSkimming) && Math.random() < 0.72) {
          this.spawnVfx(
            p.position.x + (Math.random() - 0.5) * 0.48,
            p.waterSkimming ? -0.22 : p.position.y + 0.08,
            p.position.z + (Math.random() - 0.5) * 0.48,
            -p.velocity.x * 0.14 + (Math.random() - 0.5) * 2.5,
            1.1 + Math.random() * 1.9,
            -p.velocity.z * 0.14 + (Math.random() - 0.5) * 2.5,
            p.waterSkimming ? 0xe0f2fe : Math.random() < 0.55 ? 0xff7b29 : 0xfbbf24,
            0.78 + speedRatio * 0.35,
            0.24
          );
        }

        // Low aerodynamic glide stance with graceful side-to-side carving roll & hip carve
        bodyY = 1.0 + Math.abs(c) * 0.024;
        bodyRotX = 0.22 + speedRatio * 0.36;
        bodyRotY = s * (0.2 + speedRatio * 0.11);
        bodyRotZ = -s * (0.1 + speedRatio * 0.09);
        headRotX = -bodyRotX * 0.78;
        headRotY = -bodyRotY * 0.85;

        // Sweeping diagonal skate push-offs + bent gliding knee
        lLegX = s * skatePush;
        rLegX = -s * skatePush;
        lLegZ = -0.14 - Math.max(0, s) * 0.22;
        rLegZ = 0.14 + Math.max(0, -s) * 0.22;
        lLegY = 0.18 + s * 0.13;
        rLegY = -0.18 + s * 0.13;
        lShinX = THREE.MathUtils.clamp(c * 0.26 + 0.42, 0.2, 0.76);
        rShinX = THREE.MathUtils.clamp(-c * 0.26 + 0.42, 0.2, 0.76);
        lShoeX = -s * 0.26 + 0.16;
        rShoeX = s * 0.26 + 0.16;

        // Speed-skater counter-swing smoothly blending into Shadow's cool swept-back sprint arms
        const skateArmL = -s * 0.64;
        const skateArmR = s * 0.64;
        const aeroBase = 1.08 + speedRatio * 0.24;
        lArmX = THREE.MathUtils.lerp(skateArmL, aeroBase + s * 0.06, sprintBlend);
        rArmX = THREE.MathUtils.lerp(skateArmR, aeroBase - s * 0.06, sprintBlend);
        lArmZ = THREE.MathUtils.lerp(-0.28, -0.38 - speedRatio * 0.06, sprintBlend);
        rArmZ = THREE.MathUtils.lerp(0.28, 0.38 + speedRatio * 0.06, sprintBlend);
        lForeX = THREE.MathUtils.lerp(-0.48, 0.14, sprintBlend);
        rForeX = THREE.MathUtils.lerp(-0.48, 0.14, sprintBlend);
      } else {
        // Fluid Run -> Full Supersonic Aero Sprint cycle (phase-integrated so speed changes never jitter!)
        this.runPhase += dt * (7.5 + speedRatio * 18.5);
        const s = Math.sin(this.runPhase);
        const c = Math.cos(this.runPhase);
        const stride = 0.58 + speedRatio * 0.66;

        // Footstep grass/dust puff OR water hydroplane spray when stride crosses peak
        const footSign = s >= 0 ? 1 : -1;
        if ((p.grounded || p.activeWall) && footSign !== this.prevFootSign) {
          this.prevFootSign = footSign;
          if (p.speed > 5) {
            this.spawnVfx(
              p.position.x + (Math.random() - 0.5) * 0.3,
              p.position.y + (p.waterSkimming ? 0.06 : 0.12),
              p.position.z + (Math.random() - 0.5) * 0.3,
              (Math.random() - 0.5) * (p.waterSkimming ? 4.2 : 2.2),
              (p.waterSkimming ? 2.4 : 1.4) + Math.random() * 1.8,
              (Math.random() - 0.5) * (p.waterSkimming ? 4.2 : 2.2),
              p.waterSkimming ? 0xe0f2fe : p.activeWall ? 0x22e8ff : p.isBoosting ? 0x38bdf8 : 0xbef264,
              (p.waterSkimming ? 0.95 : 0.72) + speedRatio * 0.4,
              0.34
            );
          }
        }
        if (p.waterSkimming && Math.random() < 0.78) {
          this.spawnVfx(
            p.position.x + (Math.random() - 0.5) * 0.55,
            -0.22,
            p.position.z + (Math.random() - 0.5) * 0.55,
            -p.velocity.x * 0.14 + (Math.random() - 0.5) * 3.8,
            1.8 + Math.random() * 2.8,
            -p.velocity.z * 0.14 + (Math.random() - 0.5) * 3.8,
            0xe0f2fe,
            0.9 + Math.random() * 0.45,
            0.32
          );
        }

        // Vertical bounce + athletic hip counter-twist synced to strides
        bodyY = 1.03 + Math.abs(c) * (0.06 + speedRatio * 0.05) - speedRatio * 0.04;
        bodyRotX = 0.14 + speedRatio * 0.44;
        bodyRotY = c * 0.14 * THREE.MathUtils.clamp(p.speed / 26, 0.35, 1);
        bodyRotZ = s * 0.045;
        headRotX = -bodyRotX * 0.78;
        headRotY = -bodyRotY * 0.65;

        // Athletic leg swing + crisp knee fold on back-kick recovery
        lLegX = s * stride;
        rLegX = -s * stride;
        lShinX = THREE.MathUtils.clamp(-c * (0.85 + speedRatio * 0.65) + 0.35, 0.06, 1.65);
        rShinX = THREE.MathUtils.clamp(c * (0.85 + speedRatio * 0.65) + 0.35, 0.06, 1.65);
        lShoeX = c * 0.32;
        rShoeX = -c * 0.32;

        // Smooth arm transition from slow jog pump -> iconic Sonic swept-back Aero Sprint (+X rotates arms behind -Z)
        const jogArmL = -s * 0.72;
        const jogArmR = s * 0.72;
        const aeroBase = 1.16 + speedRatio * 0.26;
        const lAeroArm = aeroBase + s * 0.09;
        const rAeroArm = aeroBase - s * 0.09;
        lArmX = THREE.MathUtils.lerp(jogArmL, lAeroArm, sprintBlend);
        rArmX = THREE.MathUtils.lerp(jogArmR, rAeroArm, sprintBlend);
        lArmZ = THREE.MathUtils.lerp(-0.18, -0.34 - speedRatio * 0.08, sprintBlend);
        rArmZ = THREE.MathUtils.lerp(0.18, 0.34 + speedRatio * 0.08, sprintBlend);
        lForeX = THREE.MathUtils.lerp(-0.92, 0.18, sprintBlend);
        rForeX = THREE.MathUtils.lerp(-0.92, 0.18, sprintBlend);
      }
    } else {
      // Idle relaxed breathing & subtle weight shift (shoes planted flat)
      const breath = Math.sin(this.elapsed * 2.4);
      bodyY = 1.03 + breath * 0.018;
      bodyRotX = 0.03;
      headRotY = Math.sin(this.elapsed * 0.9) * 0.1;
      headRotX = breath * 0.03;
      lLegX = -0.03;
      rLegX = 0.03;
      lShinX = 0.08;
      rShinX = 0.06;
      lShoeX = -(bodyRotX + lLegX + lShinX);
      rShoeX = -(bodyRotX + rLegX + rShinX);
      lArmX = 0.08 + breath * 0.04;
      rArmX = 0.08 - breath * 0.04;
      lForeX = -0.36;
      rForeX = -0.36;
    }

    // Apply landing crouch compression & clamp so shoe soles never clip beneath terrain
    if (this.landingSquash > 0 && !isBall) {
      bodyY -= this.landingSquash * 0.16;
      bodyRotX += this.landingSquash * 0.2;
      lShinX += this.landingSquash * 0.62;
      rShinX += this.landingSquash * 0.62;
      lLegX -= this.landingSquash * 0.28;
      rLegX -= this.landingSquash * 0.28;
    }
    bodyY = Math.max(isGrinding || isTailsFlight ? 0.84 : 0.95, bodyY);

    const dampRate = 16;
    this.hero.bodyGroup.position.y = THREE.MathUtils.damp(this.hero.bodyGroup.position.y, bodyY, dampRate, dt);
    this.hero.bodyGroup.rotation.x = THREE.MathUtils.damp(this.hero.bodyGroup.rotation.x, bodyRotX, dampRate, dt);
    this.hero.bodyGroup.rotation.y = THREE.MathUtils.damp(this.hero.bodyGroup.rotation.y, bodyRotY, dampRate, dt);
    this.hero.bodyGroup.rotation.z = THREE.MathUtils.damp(this.hero.bodyGroup.rotation.z, bodyRotZ, dampRate, dt);
    this.hero.headGroup.rotation.x = THREE.MathUtils.damp(this.hero.headGroup.rotation.x, headRotX, dampRate, dt);
    this.hero.headGroup.rotation.y = THREE.MathUtils.damp(this.hero.headGroup.rotation.y, headRotY, 10, dt);

    this.hero.leftLeg.rotation.x = THREE.MathUtils.damp(this.hero.leftLeg.rotation.x, lLegX, 20, dt);
    this.hero.rightLeg.rotation.x = THREE.MathUtils.damp(this.hero.rightLeg.rotation.x, rLegX, 20, dt);
    this.hero.leftShin.rotation.x = THREE.MathUtils.damp(this.hero.leftShin.rotation.x, lShinX, 20, dt);
    this.hero.rightShin.rotation.x = THREE.MathUtils.damp(this.hero.rightShin.rotation.x, rShinX, 20, dt);
    this.hero.leftShoe.rotation.x = THREE.MathUtils.damp(this.hero.leftShoe.rotation.x, lShoeX, 18, dt);
    this.hero.rightShoe.rotation.x = THREE.MathUtils.damp(this.hero.rightShoe.rotation.x, rShoeX, 18, dt);

    this.hero.leftArm.rotation.x = THREE.MathUtils.damp(this.hero.leftArm.rotation.x, lArmX, 18, dt);
    this.hero.rightArm.rotation.x = THREE.MathUtils.damp(this.hero.rightArm.rotation.x, rArmX, 18, dt);
    this.hero.leftArm.rotation.z = THREE.MathUtils.damp(this.hero.leftArm.rotation.z, lArmZ, 16, dt);
    this.hero.rightArm.rotation.z = THREE.MathUtils.damp(this.hero.rightArm.rotation.z, rArmZ, 16, dt);

    this.hero.headGroup.rotation.z = THREE.MathUtils.damp(this.hero.headGroup.rotation.z, 0, 14, dt);
    this.hero.leftArm.rotation.y = THREE.MathUtils.damp(this.hero.leftArm.rotation.y, 0, 16, dt);
    this.hero.rightArm.rotation.y = THREE.MathUtils.damp(this.hero.rightArm.rotation.y, 0, 16, dt);
    this.hero.leftForearm.rotation.x = THREE.MathUtils.damp(this.hero.leftForearm.rotation.x, lForeX, 18, dt);
    this.hero.rightForearm.rotation.x = THREE.MathUtils.damp(this.hero.rightForearm.rotation.x, rForeX, 18, dt);
    this.hero.leftForearm.rotation.z = THREE.MathUtils.damp(this.hero.leftForearm.rotation.z, 0, 16, dt);
    this.hero.rightForearm.rotation.z = THREE.MathUtils.damp(this.hero.rightForearm.rotation.z, 0, 16, dt);
    this.hero.leftLeg.rotation.y = THREE.MathUtils.damp(this.hero.leftLeg.rotation.y, lLegY, 16, dt);
    this.hero.rightLeg.rotation.y = THREE.MathUtils.damp(this.hero.rightLeg.rotation.y, rLegY, 16, dt);
    this.hero.leftLeg.rotation.z = THREE.MathUtils.damp(this.hero.leftLeg.rotation.z, lLegZ, 16, dt);
    this.hero.rightLeg.rotation.z = THREE.MathUtils.damp(this.hero.rightLeg.rotation.z, rLegZ, 16, dt);

    // Biomechanical melee punch / kick blend applied cleanly over locomotion pose
    if (this.meleeAnimTimer > 0 && !isBall) {
      this.meleeAnimTimer = Math.max(0, this.meleeAnimTimer - dt);
      const meleeProgress = 1 - this.meleeAnimTimer / this.meleeAnimDuration;
      this.applyMeleePose(
        this.hero,
        this.meleeAnimKind,
        meleeProgress,
        THREE.MathUtils.clamp(p.speed / 22, 0, 1),
        p.grounded
      );
      if (meleeProgress >= 0.18 && meleeProgress <= 0.48) {
        const fwdX = Math.sin(p.facingYaw);
        const fwdZ = Math.cos(p.facingYaw);
        const rightX = Math.cos(p.facingYaw);
        const rightZ = -Math.sin(p.facingYaw);
        const hitH = this.meleeAnimKind === 'kick' ? 1.24 : 1.08;
        const arcShift =
          this.meleeAnimKind === 'kick'
            ? (0.55 - (meleeProgress - 0.18) * 3.0)
            : this.meleeAnimKind === 'punch_l'
            ? (-0.45 + (meleeProgress - 0.18) * 2.8)
            : 0.18;
        const auraHex = this.hero.customAuraHex ?? (p.isSuperForm ? 0xfacc15 : 0x7dd3fc);
        this.spawnVfx(
          p.position.x + fwdX * 1.15 + rightX * arcShift,
          p.position.y + hitH,
          p.position.z + fwdZ * 1.15 + rightZ * arcShift,
          fwdX * 5.0 + rightX * (this.meleeAnimKind === 'punch_l' ? 3.5 : -2.5),
          0.6,
          fwdZ * 5.0 + rightZ * (this.meleeAnimKind === 'punch_l' ? 3.5 : -2.5),
          auraHex,
          0.85,
          0.22
        );
      }
      if (meleeProgress >= 0.28 && !this.meleeAnimSparkFired) {
        this.meleeAnimSparkFired = true;
        const fwdX = Math.sin(p.facingYaw);
        const fwdZ = Math.cos(p.facingYaw);
        const hitH = this.meleeAnimKind === 'kick' ? 1.28 : 1.12;
        const auraHex = this.hero.customAuraHex ?? (p.isSuperForm ? 0xfacc15 : 0x7dd3fc);
        this.spawnVfxBurst(
          p.position.x + fwdX * 1.15,
          p.position.y + hitH,
          p.position.z + fwdZ * 1.15,
          9,
          auraHex,
          8.2,
          0.82
        );
      }
    }

    // Secondary motion: live spring-damper physics for quills, dreadlocks, hair, ears & tail
    let heroYawDelta = p.facingYaw - this.prevHeroYaw;
    while (heroYawDelta > Math.PI) heroYawDelta -= Math.PI * 2;
    while (heroYawDelta < -Math.PI) heroYawDelta += Math.PI * 2;
    this.prevHeroYaw = p.facingYaw;
    const heroYawRate = dt > 0.0001 ? heroYawDelta / dt : 0;
    this.hero.updatePhysics(
      dt,
      p.speed,
      p.velocity.y,
      heroYawRate,
      p.grounded,
      this.elapsed,
      this.hero.spinBall.visible
    );

    if (this.hero.twinTails) {
      if (this.activeCharacterId === 'tails') {
        const wantY = isTailsFlight ? 0.38 : -0.14;
        const wantZ = isTailsFlight ? -0.18 : -0.22;
        const wantRotX = isTailsFlight ? 1.28 : 0.0;
        this.hero.twinTails.position.y = THREE.MathUtils.damp(this.hero.twinTails.position.y, wantY, 14, dt);
        this.hero.twinTails.position.z = THREE.MathUtils.damp(this.hero.twinTails.position.z, wantZ, 14, dt);
        this.hero.twinTails.rotation.x = THREE.MathUtils.damp(this.hero.twinTails.rotation.x, wantRotX, 14, dt);
        this.hero.twinTails.rotation.z += dt * (isTailsFlight ? 40 : !p.grounded || p.isBoosting ? 20 : 3.2);
      } else {
        this.hero.twinTails.rotation.y = Math.sin(this.elapsed * 3.8) * 0.25;
      }
    }
    if (this.hero.jetFlames && this.hero.jetFlames.length > 0) {
      const showJet =
        p.isBoosting ||
        p.airBoostTimer > 0 ||
        p.abilityActive ||
        p.speed > (this.activeCharacterId === 'shadow' ? 1.35 : 13.5) ||
        p.isSuperForm;
      for (let ji = 0; ji < this.hero.jetFlames.length; ji++) {
        const jf = this.hero.jetFlames[ji];
        jf.visible = showJet;
        if (showJet) {
          const flicker = 0.85 + Math.sin(this.elapsed * 55 + ji * 1.4) * 0.28 + speedRatio * 0.55;
          jf.scale.set(0.95, flicker, 0.95);
        }
      }
    }
    if (this.hero.runeRings) {
      this.hero.runeRings[0].rotation.z += dt * (p.parryTimer > 0 || p.abilityActive ? 5.2 : 2.5);
      if (this.hero.runeRings[1]) this.hero.runeRings[1].rotation.x -= dt * (p.parryTimer > 0 || p.abilityActive ? 4.4 : 1.9);
    }
    if (this.hero.sageOrbs) {
      for (let oi = 0; oi < this.hero.sageOrbs.length; oi++) {
        const orb = this.hero.sageOrbs[oi];
        const ang = this.elapsed * (p.parryTimer > 0 || p.abilityActive ? 3.5 : 1.8) + (oi / this.hero.sageOrbs.length) * Math.PI * 2;
        const rad = p.parryTimer > 0 ? 0.96 : 0.78;
        orb.position.set(
          Math.cos(ang) * rad,
          0.16 + Math.sin(this.elapsed * 2.8 + oi) * 0.14,
          Math.sin(ang) * rad
        );
        orb.rotation.y = -ang;
      }
    }

    const showHeroShield =
      p.parryTimer > 0 || p.abilityBurstTimer > 0 || (p.abilityActive && this.activeCharacterId === 'sage');
    if (this.hero.abilityShieldMesh) {
      this.hero.abilityShieldMesh.visible = showHeroShield;
      if (showHeroShield) {
        this.hero.abilityShieldMesh.rotation.y += dt * 3.8;
        this.hero.abilityShieldMesh.rotation.x += dt * 2.2;
        const sScale = p.parryTimer > 0 ? 1.05 + Math.sin(this.elapsed * 24) * 0.06 : 0.95;
        this.hero.abilityShieldMesh.scale.setScalar(sScale);
      }
    }
    if (this.hero.parryRingMesh) {
      this.hero.parryRingMesh.visible = p.parryTimer > 0 || p.abilityBurstTimer > 0;
      if (this.hero.parryRingMesh.visible) {
        this.hero.parryRingMesh.rotation.z += dt * 6.0;
      }
    }

    // Expressive Eye Animations: Blinking, Gaze Tracking, Boost Squint & Brow Furrow
    this.blinkTimer += dt;
    let isBlinking = false;
    if (this.blinkTimer >= this.nextBlinkIn) {
      if (this.blinkTimer < this.nextBlinkIn + 0.13) {
        isBlinking = true;
      } else {
        this.blinkTimer = 0;
        this.nextBlinkIn = 2.6 + Math.random() * 2.4;
      }
    }

    const isFocused = p.isBoosting || p.airBoostTimer > 0 || p.isSuperForm || p.homingTimer > 0;
    const isSurprised =
      p.invulnTimer > 0.9 ||
      (!p.grounded && p.velocity.y < -22) ||
      (p.inWater && this.waterBreath < 4.5);
    const targetLidScaleY = isBlinking ? 1.02 : isSurprised ? 0.01 : isFocused ? 0.18 : 0.03;
    this.hero.leftEyelid.scale.y = THREE.MathUtils.damp(this.hero.leftEyelid.scale.y, targetLidScaleY, 26, dt);
    this.hero.rightEyelid.scale.y = THREE.MathUtils.damp(this.hero.rightEyelid.scale.y, targetLidScaleY, 26, dt);

    const targetBrowTilt = isSurprised ? -0.06 : isFocused ? 0.22 : 0.07;
    const targetBrowY = isSurprised ? 0.285 : isFocused ? 0.238 : 0.262;
    this.hero.leftBrow.rotation.z = THREE.MathUtils.damp(this.hero.leftBrow.rotation.z, Math.PI / 2 - targetBrowTilt, 16, dt);
    this.hero.rightBrow.rotation.z = THREE.MathUtils.damp(this.hero.rightBrow.rotation.z, Math.PI / 2 + targetBrowTilt, 16, dt);
    this.hero.leftBrow.position.y = THREE.MathUtils.damp(this.hero.leftBrow.position.y, targetBrowY, 16, dt);
    this.hero.rightBrow.position.y = THREE.MathUtils.damp(this.hero.rightBrow.position.y, targetBrowY, 16, dt);

    // Iris gaze tracking inside eyeball sockets (rotation around eye pivot so pupils stay inside sockets)
    let wantLookX = THREE.MathUtils.clamp(-p.bankAngle * 0.34, -0.2, 0.2);
    let wantLookY = THREE.MathUtils.clamp(-p.velocity.y * 0.006, -0.14, 0.14);
    if (p.homingTarget) {
      const dx = p.homingTarget.pos.x - p.position.x;
      const dz = p.homingTarget.pos.z - p.position.z;
      const ang = Math.atan2(dx, dz) - p.facingYaw;
      wantLookX = THREE.MathUtils.clamp(Math.sin(ang) * 0.24, -0.22, 0.22);
      wantLookY = THREE.MathUtils.clamp(-(p.homingTarget.pos.y - p.position.y) * 0.025, -0.15, 0.15);
    }
    this.eyeLookX = THREE.MathUtils.damp(this.eyeLookX, wantLookX, 14, dt);
    this.eyeLookY = THREE.MathUtils.damp(this.eyeLookY, wantLookY, 14, dt);
    this.hero.leftIris.rotation.y = 0.06 + this.eyeLookX;
    this.hero.rightIris.rotation.y = -0.06 + this.eyeLookX;
    this.hero.leftIris.rotation.x = this.eyeLookY;
    this.hero.rightIris.rotation.x = this.eyeLookY;

    // Boost cone, hypersonic Mach shockwave rings, aura light & energy motes
    const boostVisual = p.isBoosting || p.airBoostTimer > 0 || p.isSuperForm;
    this.hero.boostCone.visible = p.isBoosting || p.airBoostTimer > 0;
    if (this.hero.boostCone.visible) {
      this.hero.boostCone.scale.set(
        0.92 + Math.sin(this.elapsed * 42) * 0.06,
        0.95 + this.boostIntensity * 0.25,
        0.92 + Math.cos(this.elapsed * 42) * 0.06
      );
      (this.hero.boostCone.material as THREE.MeshBasicMaterial).opacity = 0.26 + this.boostIntensity * 0.34;
    }
    this.hero.boostConeOuter.visible = this.boostIntensity > 0.24;
    if (this.hero.boostConeOuter.visible) {
      const outerPulse = 0.9 + Math.sin(this.elapsed * 34) * 0.1;
      this.hero.boostConeOuter.scale.set(
        outerPulse,
        0.85 + this.boostIntensity * 0.55,
        outerPulse
      );
      (this.hero.boostConeOuter.material as THREE.MeshBasicMaterial).opacity =
        THREE.MathUtils.clamp((this.boostIntensity - 0.2) * 0.42, 0, 0.35);
    }
    this.hero.machRing.visible = this.boostIntensity > 0.36;
    if (this.hero.machRing.visible) {
      const mScale = 0.85 + this.boostIntensity * 0.45 + Math.sin(this.elapsed * 30) * 0.08;
      this.hero.machRing.scale.set(mScale, mScale, 1 + this.boostIntensity * 0.6);
      this.hero.machRing.rotation.z += dt * 16;
      (this.hero.machRing.material as THREE.MeshBasicMaterial).opacity =
        THREE.MathUtils.clamp((this.boostIntensity - 0.32) * 0.95, 0, 0.72);
    }
    this.hero.auraLight.intensity = boostVisual ? (p.isSuperForm ? 2.1 : 1.35 + this.boostIntensity * 0.65) : 0;

    const customAura = this.hero.customAuraHex ?? 0x22e8ff;
    if ((boostVisual || p.movementState === 'wall_run') && Math.random() < (this.isMobile ? 0.48 : 0.78)) {
      this.spawnVfx(
        p.position.x + (Math.random() - 0.5) * 0.85,
        p.position.y + 0.35 + Math.random() * 1.1,
        p.position.z + (Math.random() - 0.5) * 0.85,
        -p.velocity.x * 0.12 + (Math.random() - 0.5) * 2.5,
        1.2 + Math.random() * 2.5,
        -p.velocity.z * 0.12 + (Math.random() - 0.5) * 2.5,
        p.isSuperForm ? 0xffd700 : customAura,
        0.75 + Math.random() * 0.45 + this.boostIntensity * 0.25,
        0.34
      );
    }

    // Contact shadow grounded right below player on terrain / cyber platform / bridge
    const gy = this.activeCyberStage
      ? this.activeCyberStage.floorHeightAt(p.position.x, p.position.z, p.position.y)
      : this.sampleWorldGroundHeight(p.position.x, p.position.z, p.position.y);
    const hasFloor = gy > -35;
    const heightAboveGround = hasFloor ? Math.max(0, p.position.y - gy) : 20;
    this.contactShadow.position.set(p.position.x, (hasFloor ? gy : p.position.y) + 0.04, p.position.z);
    const shScale = THREE.MathUtils.clamp(1.2 - heightAboveGround * 0.06, 0.35, 1.2);
    this.contactShadow.scale.setScalar(shScale);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = p.activeWall || !hasFloor ? 0 : 0.52 * shScale;

    // Update Cyloop Ribbon Line (Zero-GC buffer reuse)
    if (p.cyloopPoints.length >= 2) {
      this.cyloopLine.visible = true;
      const posAttr = this.cyloopLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      const count = Math.min(p.cyloopPoints.length, posAttr.count);
      for (let i = 0; i < count; i++) {
        const pt = p.cyloopPoints[i];
        posAttr.setXYZ(i, pt.x, pt.y, pt.z);
      }
      posAttr.needsUpdate = true;
      this.cyloopLine.geometry.setDrawRange(0, count);
    } else {
      this.cyloopLine.visible = false;
    }

    // Update Boost Ribbon Trail (Zero-GC fixed Float32 ring buffer)
    if (p.isBoosting || p.airBoostTimer > 0 || p.movementState === 'wall_run' || p.movementState === 'rail_grind') {
      if (this.boostTrailLen >= 22) {
        this.boostTrailBuffer.copyWithin(0, 3, 22 * 3);
        const base = 21 * 3;
        this.boostTrailBuffer[base] = p.position.x;
        this.boostTrailBuffer[base + 1] = p.position.y + 0.85;
        this.boostTrailBuffer[base + 2] = p.position.z;
      } else {
        const base = this.boostTrailLen * 3;
        this.boostTrailBuffer[base] = p.position.x;
        this.boostTrailBuffer[base + 1] = p.position.y + 0.85;
        this.boostTrailBuffer[base + 2] = p.position.z;
        this.boostTrailLen++;
      }
    } else if (this.boostTrailLen > 0) {
      this.boostTrailBuffer.copyWithin(0, 3, this.boostTrailLen * 3);
      this.boostTrailLen--;
    }
    if (this.boostTrailLen >= 2) {
      this.boostTrailLine.visible = true;
      (this.boostTrailLine.material as THREE.LineBasicMaterial).color.setHex(
        p.isSuperForm ? 0xffd700 : customAura
      );
      const posAttr = this.boostTrailLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      const count = Math.min(this.boostTrailLen, posAttr.count);
      const buf = this.boostTrailBuffer;
      for (let i = 0; i < count; i++) {
        const base = i * 3;
        posAttr.setXYZ(i, buf[base], buf[base + 1], buf[base + 2]);
      }
      posAttr.needsUpdate = true;
      this.boostTrailLine.geometry.setDrawRange(0, count);
    } else {
      this.boostTrailLine.visible = false;
    }

    // Update Shockwave Rings
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const t = sw.age / sw.maxAge;
      if (t >= 1) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const s = 1 + t * sw.maxScale;
        sw.mesh.scale.setScalar(s);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      }
    }

    this.updateVfxPool(dt);
  }

  private clearWorldEvents(): void {
    for (const ev of this.activeWorldEvents) {
      this.scene.remove(ev.group);
      this.disposeObject3D(ev.group);
    }
    this.activeWorldEvents = [];
  }

  public launchWorldActivity(kind: string): void {
    const activityKind = kind as WorldEventKind;
    const def = WORLD_ACTIVITY_BY_ID.get(activityKind);
    if (!def) return;
    if (this.activeCyberStage) {
      this.exitCyberStage(false);
    }
    const existing = this.activeWorldEvents.find((ev) => ev.kind === activityKind);
    if (existing) {
      this.teleportToWorldEvent(existing.id);
      return;
    }
    this.spawnWorldEvent(activityKind, def.region === 'ares');
    const created = this.activeWorldEvents[this.activeWorldEvents.length - 1];
    if (created) {
      this.teleportToWorldEvent(created.id);
      this.onToast(`${created.title} · Награда: ${def.reward.summary}`);
    }
  }

  public launchAresEvent(kind: 'ares_capture' | 'drone_surge' | 'ring_blitz'): void {
    if (this.activeCyberStage) {
      this.exitCyberStage(false);
    }
    const existing = this.activeWorldEvents.find(
      (ev) => ev.kind === kind && (this.currentWorldZone !== 'combined' || ev.center.z < ARES_COMBINED_OFFSET_Z * 0.5)
    );
    if (existing) {
      this.teleportToWorldEvent(existing.id);
      return;
    }
    this.spawnWorldEvent(kind, true);
    const created = this.activeWorldEvents[this.activeWorldEvents.length - 1];
    if (created) {
      this.teleportToWorldEvent(created.id);
      this.onToast(`Арес: начато событие «${created.title}»!`);
    }
  }

  private spawnWorldEvent(preferredKind?: WorldEventKind, forceAres = false): void {
    const zone = this.currentWorldZone;
    if (this.activeCyberStage || this.cutsceneActive || this.previewLobbyMode) return;

    const kinds: WorldEventKind[] =
      zone === 'combined' && !forceAres
        ? [
            'west_kronos_trial',
            'east_kronos_hunt',
            'sw_kronos_blitz',
            'se_kronos_siege',
            'bridge_express',
            'ares_neon_raid',
            'ares_core_hack',
            'ares_boss_rush',
            'ares_capture',
            'arena_bounty',
          ]
        : zone === 'ares_city' || forceAres
        ? ['ares_capture', 'ares_neon_raid', 'ares_core_hack', 'ares_boss_rush', 'drone_surge', 'ring_blitz']
        : ['meteor_shower', 'ring_blitz', 'drone_surge', 'arena_bounty'];
    const existingKinds = new Set(this.activeWorldEvents.map((e) => e.kind));
    const available = kinds.filter((k) => !existingKinds.has(k));
    const pool = available.length > 0 ? available : kinds;
    const kind: WorldEventKind = preferredKind || pool[Math.floor(Math.random() * pool.length)];

    const actDef = WORLD_ACTIVITY_BY_ID.get(kind);
    const useAresCoords =
      forceAres ||
      kind === 'ares_capture' ||
      zone === 'ares_city' ||
      actDef?.region === 'ares' ||
      (zone === 'combined' && !actDef && kind !== 'arena_bounty' && Math.random() < 0.55);
    const zBase = zone === 'combined' && useAresCoords ? ARES_COMBINED_OFFSET_Z : 0;

    let cx = 0;
    let cy = 10;
    let cz = 0;
    let title = '';
    let description = '';
    let target = 6;
    let timeLeft = 95;
    let colorHex = 0x38bdf8;
    let rewardLabel: string | undefined;

    const group = new THREE.Group();
    const nodes: Array<{
      id: string;
      pos: THREE.Vector3;
      mesh: THREE.Object3D;
      collected: boolean;
      hp: number;
      hitCooldown: number;
    }> = [];

    if (actDef) {
      cx = actDef.x;
      cz = actDef.region === 'ares' && zone !== 'combined' ? actDef.z - ARES_COMBINED_OFFSET_Z : actDef.z;
      cy =
        actDef.region === 'bridge'
          ? hyperBridgeCurveY(cz) + 3
          : this.sampleWorldGroundHeight(cx, cz) + 2.5;
      title = actDef.title;
      description = actDef.description;
      target = actDef.target;
      timeLeft = actDef.timeLeft;
      colorHex = actDef.colorHex;
      rewardLabel = actDef.reward.summary;

      if (actDef.mode === 'rings') {
        const ringGeo = new THREE.TorusGeometry(2.5, 0.28, 8, 24);
        const ringMat = new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 1.65,
          roughness: 0.2,
        });
        for (let i = 0; i < target; i++) {
          let nx = cx;
          let nz = cz;
          let ny = cy + 2.5;
          let ry = 0;
          if (actDef.region === 'bridge') {
            const t = (i + 0.5) / target;
            nz = THREE.MathUtils.lerp(-920, -1870, t);
            nx = (i % 2 === 0 ? -3.4 : 3.4);
            ny = hyperBridgeCurveY(nz) + 3.2;
            ry = 0;
          } else {
            const ang = (i / target) * Math.PI * 2;
            nx = cx + Math.cos(ang) * actDef.radius * 0.72;
            nz = cz + Math.sin(ang) * actDef.radius * 0.72;
            ny = this.sampleWorldGroundHeight(nx, nz) + 3.0 + (i % 2) * 1.6;
            ry = -ang;
          }
          const m = new THREE.Mesh(ringGeo, ringMat);
          m.position.set(nx, ny, nz);
          m.rotation.y = ry;
          group.add(m);
          nodes.push({ id: `act_ring_${i}`, pos: new THREE.Vector3(nx, ny, nz), mesh: m, collected: false, hp: 1, hitCooldown: 0 });
        }
      } else if (actDef.mode === 'crystals') {
        const shardGeo = new THREE.OctahedronGeometry(1.35, 0);
        const shardMat = new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 1.6,
          roughness: 0.18,
          metalness: 0.55,
        });
        for (let i = 0; i < target; i++) {
          const ang = (i / target) * Math.PI * 2;
          const rad = 16 + (i % 2) * (actDef.radius * 0.45);
          const nx = cx + Math.cos(ang) * rad;
          const nz = cz + Math.sin(ang) * rad;
          const ny = this.sampleWorldGroundHeight(nx, nz) + 2.2;
          const m = new THREE.Mesh(shardGeo, shardMat);
          m.position.set(nx, ny, nz);
          group.add(m);
          nodes.push({ id: `act_cry_${i}`, pos: new THREE.Vector3(nx, ny, nz), mesh: m, collected: false, hp: 1, hitCooldown: 0 });
        }
      } else if (actDef.mode === 'drones') {
        const bodyGeo = new THREE.SphereGeometry(1.35, 12, 10);
        const ringGeo = new THREE.TorusGeometry(1.8, 0.18, 6, 18);
        const bodyMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: colorHex,
          emissiveIntensity: 0.95,
          metalness: 0.72,
          roughness: 0.24,
        });
        const haloMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 });
        for (let i = 0; i < target; i++) {
          const ang = (i / target) * Math.PI * 2;
          const nx = cx + Math.cos(ang) * 20;
          const nz = cz + Math.sin(ang) * 20;
          const ny = this.sampleWorldGroundHeight(nx, nz) + 2.4;
          const drone = new THREE.Group();
          const core = new THREE.Mesh(bodyGeo, bodyMat);
          const halo = new THREE.Mesh(ringGeo, haloMat);
          halo.rotation.x = Math.PI / 2;
          drone.add(core, halo);
          drone.position.set(nx, ny, nz);
          group.add(drone);
          nodes.push({ id: `act_drone_${i}`, pos: new THREE.Vector3(nx, ny, nz), mesh: drone, collected: false, hp: 35, hitCooldown: 0 });
        }
      } else if (actDef.mode === 'capture') {
        const ringGeo = new THREE.TorusGeometry(8.5, 0.45, 10, 32);
        const pillarGeo = new THREE.CylinderGeometry(0.45, 0.95, 22, 12, 1, true);
        const orbGeo = new THREE.OctahedronGeometry(1.75, 0);
        for (let i = 0; i < target; i++) {
          const ang = (i / target) * Math.PI * 2;
          const sx = cx + Math.cos(ang) * (actDef.radius * 0.62);
          const sz = cz + Math.sin(ang) * (actDef.radius * 0.62);
          const sy = this.sampleWorldGroundHeight(sx, sz) + 0.35;
          const zg = new THREE.Group();
          const padRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 }));
          padRing.rotation.x = Math.PI / 2;
          const pillar = new THREE.Mesh(
            pillarGeo,
            new THREE.MeshBasicMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.32,
              side: THREE.DoubleSide,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
            })
          );
          pillar.position.y = 11;
          const orb = new THREE.Mesh(
            orbGeo,
            new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 1.5 })
          );
          orb.position.y = 6;
          zg.add(padRing, pillar, orb);
          zg.position.set(sx, sy, sz);
          group.add(zg);
          nodes.push({ id: `act_cap_${i}`, pos: new THREE.Vector3(sx, sy, sz), mesh: zg, collected: false, hp: 100, hitCooldown: 0 });
        }
      }
    } else if (kind === 'arena_bounty') {
      const az = this.getActiveSkyArenaZ() ?? SKY_ARENA_KRONOS_Z;
      cx = 0;
      cy = SKY_ARENA_Y + 2;
      cz = az;
      title = 'Турнир Небесного Колизея';
      description = 'Сразитесь на парящей арене 148м над миром!';
      target = 1;
      timeLeft = 110;
      colorHex = 0xf43f5e;
      const crown = new THREE.Mesh(
        new THREE.OctahedronGeometry(2.2, 0),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, wireframe: true })
      );
      crown.position.set(cx, cy + 5, cz);
      group.add(crown);
      nodes.push({ id: 'arena_pin', pos: new THREE.Vector3(cx, cy + 5, cz), mesh: crown, collected: false, hp: 1, hitCooldown: 0 });
    } else if (kind === 'meteor_shower') {
      const spots: Array<[number, number]> = [
        [82, -55],
        [-78, -42],
        [45, 92],
        [-95, 78],
      ];
      const sp = spots[Math.floor(Math.random() * spots.length)];
      cx = sp[0];
      cz = sp[1] + zBase;
      cy = this.sampleWorldGroundHeight(cx, cz) + 2;
      title = 'Звёздный Метеоритный Дождь';
      description = 'Собери 6 осколков звёздной руды';
      target = 6;
      timeLeft = 85;
      colorHex = 0xfbbf24;

      const shardGeo = new THREE.OctahedronGeometry(0.95, 0);
      const shardMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.7,
      });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const rad = 12 + (i % 2) * 9;
        const nx = cx + Math.cos(ang) * rad;
        const nz = cz + Math.sin(ang) * rad;
        const ny = this.sampleWorldGroundHeight(nx, nz) + 1.8;
        const m = new THREE.Mesh(shardGeo, shardMat);
        m.position.set(nx, ny, nz);
        group.add(m);
        nodes.push({ id: `shard_${i}`, pos: new THREE.Vector3(nx, ny, nz), mesh: m, collected: false, hp: 1, hitCooldown: 0 });
      }
    } else if (kind === 'ring_blitz') {
      const spots: Array<[number, number]> = [
        [-52, -75],
        [68, 35],
        [0, -90],
      ];
      const sp = spots[Math.floor(Math.random() * spots.length)];
      cx = sp[0];
      cz = sp[1] + zBase;
      cy = this.sampleWorldGroundHeight(cx, cz) + 3;
      title = 'Скоростной Блиц Колец';
      description = 'Пролети сквозь 7 золотых гипер-колец';
      target = 7;
      timeLeft = 75;
      colorHex = 0x22e8ff;

      const ringGeo = new THREE.TorusGeometry(2.1, 0.22, 8, 22);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x22e8ff,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.6,
      });
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 1.6;
        const rad = 18;
        const nx = cx + Math.cos(ang) * rad;
        const nz = cz + Math.sin(ang) * rad;
        const ny = this.sampleWorldGroundHeight(nx, nz) + 2.4 + (i % 3) * 1.2;
        const m = new THREE.Mesh(ringGeo, ringMat);
        m.position.set(nx, ny, nz);
        m.rotation.y = -ang;
        group.add(m);
        nodes.push({ id: `blitz_${i}`, pos: new THREE.Vector3(nx, ny, nz), mesh: m, collected: false, hp: 1, hitCooldown: 0 });
      }
    } else if (kind === 'drone_surge') {
      const spots: Array<[number, number]> = [
        [52, -28],
        [-62, 18],
        [28, -112],
      ];
      const sp = spots[Math.floor(Math.random() * spots.length)];
      cx = sp[0];
      cz = sp[1] + zBase;
      cy = this.sampleWorldGroundHeight(cx, cz) + 2.5;
      title = 'Прорыв Кибер-Дронов';
      description = 'Уничтожь 4 штурмовых дронов Эггмана [F / Shift / Q]';
      target = 4;
      timeLeft = 90;
      colorHex = 0xf97316;

      const bodyGeo = new THREE.SphereGeometry(1.15, 12, 10);
      const ringGeo = new THREE.TorusGeometry(1.5, 0.14, 6, 18);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const nx = cx + Math.cos(ang) * 14;
        const nz = cz + Math.sin(ang) * 14;
        const ny = this.sampleWorldGroundHeight(nx, nz) + 2.2;
        const drone = new THREE.Group();
        const core = new THREE.Mesh(
          bodyGeo,
          new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xef4444, emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.25 })
        );
        const halo = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
        );
        halo.rotation.x = Math.PI / 2;
        drone.add(core, halo);
        drone.position.set(nx, ny, nz);
        group.add(drone);
        nodes.push({ id: `drone_${i}`, pos: new THREE.Vector3(nx, ny, nz), mesh: drone, collected: false, hp: 30, hitCooldown: 0 });
      }
    } else if (kind === 'ares_capture') {
      const az = zone === 'combined' ? ARES_COMBINED_OFFSET_Z : 0;
      const zoneSpots: Array<[number, number]> = [
        [0, az + 48],
        [95, az + 58],
        [-100, az + 62],
      ];
      cx = zoneSpots[0][0];
      cz = zoneSpots[0][1];
      cy = this.sampleWorldGroundHeight(cx, cz) + 2;
      title = 'Захват районов Ареса';
      description = 'Удержи 3 неоновые точки в городе (+40 колец)';
      target = 3;
      timeLeft = 140;
      colorHex = 0xf472b6;

      zoneSpots.forEach(([sx, sz], idx) => {
        const sy = this.sampleWorldGroundHeight(sx, sz) + 0.35;
        const zoneGroup = new THREE.Group();
        const padRing = new THREE.Mesh(
          new THREE.TorusGeometry(8.5, 0.45, 10, 36),
          new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.9 })
        );
        padRing.rotation.x = Math.PI / 2;
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.9, 18, 12, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.32,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        pillar.position.y = 9;
        const orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.5, 0),
          new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 1.4 })
        );
        orb.position.y = 5.5;
        zoneGroup.add(padRing, pillar, orb);
        zoneGroup.position.set(sx, sy, sz);
        group.add(zoneGroup);
        nodes.push({ id: `cap_${idx}`, pos: new THREE.Vector3(sx, sy, sz), mesh: zoneGroup, collected: false, hp: 100, hitCooldown: 0 });
      });
    }

    const beaconMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beaconMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 2.2, 85, 14, 1, true), beaconMat);
    beaconMesh.position.set(cx, cy + 40, cz);
    group.add(beaconMesh);

    this.scene.add(group);
    this.worldEventCounter += 1;
    this.activeWorldEvents.push({
      id: `we_${this.worldEventCounter}_${kind}`,
      kind,
      title,
      description,
      center: new THREE.Vector3(cx, cy, cz),
      timeLeft,
      progress: 0,
      target,
      completed: false,
      rewardLabel,
      group,
      beaconMesh,
      nodes,
    });
  }

  private updateWorldEvents(dt: number, attackPressed: boolean): void {
    if (this.activeCyberStage || this.cutsceneActive || this.previewLobbyMode) return;

    const maxEvents = this.currentWorldZone === 'combined' ? 4 : 2;
    this.worldEventSpawnTimer -= dt;
    if (this.activeWorldEvents.length < maxEvents && this.worldEventSpawnTimer <= 0) {
      const hasAresEvent = this.activeWorldEvents.some((ev) => ev.center.z < ARES_COMBINED_OFFSET_Z * 0.5);
      const hasOuterKronosEvent = this.activeWorldEvents.some(
        (ev) => ev.center.z >= ARES_COMBINED_OFFSET_Z * 0.5 && Math.hypot(ev.center.x, ev.center.z) > 260
      );
      if (this.currentWorldZone === 'combined' && !hasAresEvent) {
        this.spawnWorldEvent('ares_neon_raid', true);
      } else if (this.currentWorldZone === 'combined' && !hasOuterKronosEvent) {
        this.spawnWorldEvent('west_kronos_trial', false);
      } else {
        this.spawnWorldEvent();
      }
      this.worldEventSpawnTimer = 5.0;
    }

    const p = this.physics;
    const isAttacking =
      attackPressed || p.isBoosting || p.airBoostTimer > 0 || p.homingTimer > 0 || p.abilityBurstTimer > 0 || p.isSuperForm;

    for (let ei = this.activeWorldEvents.length - 1; ei >= 0; ei--) {
      const ev = this.activeWorldEvents[ei];
      ev.timeLeft -= dt;
      ev.beaconMesh.rotation.y += dt * 1.4;
      const actDef = WORLD_ACTIVITY_BY_ID.get(ev.kind);
      const effectiveMode = actDef
        ? actDef.mode
        : ev.kind === 'meteor_shower'
        ? 'crystals'
        : ev.kind === 'ring_blitz'
        ? 'rings'
        : ev.kind === 'ares_capture'
        ? 'capture'
        : ev.kind === 'drone_surge'
        ? 'drones'
        : null;

      if (ev.kind === 'arena_bounty') {
        const node = ev.nodes[0];
        if (node) {
          node.mesh.rotation.y += dt * 2.2;
          if (!ev.completed && this.isPointInSkyArena(p.position) && (this.skyBrawlKills > 0 || this.skyBrawlBots.length > 0)) {
            ev.progress = 1;
          }
        }
      } else if (effectiveMode) {
        for (let ni = 0; ni < ev.nodes.length; ni++) {
          const n = ev.nodes[ni];
          if (n.collected) continue;
          if (n.hitCooldown > 0) n.hitCooldown -= dt;

          if (effectiveMode === 'crystals') {
            n.mesh.rotation.y += dt * 2.4;
            n.mesh.position.y = n.pos.y + Math.sin(this.elapsed * 3.2 + ni) * 0.45;
            if (n.pos.distanceTo(p.position) < 4.0) {
              n.collected = true;
              n.mesh.visible = false;
              ev.progress += 1;
              this.rings += 5;
              this.score += 240;
              soundEngine.playRing();
              this.spawnShockwave(n.pos, actDef?.colorHex ?? 0xfbbf24, 5.8);
              this.spawnVfxBurst(n.pos.x, n.pos.y, n.pos.z, 14, actDef?.colorHex ?? 0xfde047, 9, 1.1);
            }
          } else if (effectiveMode === 'rings') {
            n.mesh.rotation.z += dt * 2.2;
            if (n.pos.distanceTo(p.position) < 4.6) {
              n.collected = true;
              n.mesh.visible = false;
              ev.progress += 1;
              this.rings += 5;
              this.score += 260;
              p.boostEnergy = Math.min(p.maxBoostEnergy, p.boostEnergy + 24);
              soundEngine.playRing();
              this.spawnShockwave(n.pos, actDef?.colorHex ?? 0x22e8ff, 6.4);
            }
          } else if (effectiveMode === 'capture') {
            const padRing = n.mesh.children[0] as THREE.Mesh | undefined;
            const pillar = n.mesh.children[1] as THREE.Mesh | undefined;
            const orb = n.mesh.children[2] as THREE.Mesh | undefined;
            if (orb) {
              orb.rotation.y += dt * 2.2;
              orb.position.y = 5.5 + Math.sin(this.elapsed * 3.0 + ni) * 0.45;
            }
            let capturers = 0;
            const localDist = Math.hypot(p.position.x - n.pos.x, p.position.z - n.pos.z);
            if (localDist < 9.8 && Math.abs(p.position.y - n.pos.y) < 12) capturers += 1;
            if (this.multiplayerActive) {
              for (const rp of this.remotePlayers.values()) {
                const rd = Math.hypot(rp.currentPos.x - n.pos.x, rp.currentPos.z - n.pos.z);
                if (rd < 9.8 && Math.abs(rp.currentPos.y - n.pos.y) < 12) capturers += 1;
              }
            }
            if (capturers > 0) {
              n.hp = Math.max(0, n.hp - dt * 28 * capturers);
              const pct = 1 - n.hp / 100;
              if (padRing) {
                const mat = padRing.material as THREE.MeshBasicMaterial;
                mat.color.setHex(0x38bdf8);
                padRing.scale.setScalar(1 + Math.sin(this.elapsed * 10) * 0.04);
              }
              if (orb) {
                orb.scale.setScalar(1 + pct * 0.45);
                orb.rotation.y += dt * (4 + pct * 6);
              }
              if (pillar) {
                const mat = pillar.material as THREE.MeshBasicMaterial;
                mat.opacity = 0.35 + pct * 0.4;
              }
              if (n.hp <= 0) {
                n.collected = true;
                ev.progress += 1;
                this.rings += 15;
                this.score += 420;
                p.boostEnergy = Math.min(p.maxBoostEnergy, p.boostEnergy + 35);
                if (padRing) {
                  (padRing.material as THREE.MeshBasicMaterial).color.setHex(0x10b981);
                  padRing.scale.setScalar(1.0);
                }
                if (pillar) {
                  const pMat = pillar.material as THREE.MeshBasicMaterial;
                  pMat.color.setHex(0x10b981);
                  pMat.opacity = 0.48;
                }
                if (orb) {
                  const oMat = orb.material as THREE.MeshStandardMaterial;
                  oMat.color.setHex(0x34d399);
                  oMat.emissive.setHex(0x10b981);
                  orb.scale.setScalar(1.2);
                }
                soundEngine.playCyloopSuccess();
                this.spawnShockwave(n.pos, 0x10b981, 10.5);
                this.spawnVfxBurst(n.pos.x, n.pos.y + 4, n.pos.z, 20, 0x34d399, 12, 1.3);
                this.onToast(`Точка ${ev.progress}/${ev.target} захвачена! +15 Колец`);
              }
            } else {
              n.hp = Math.min(100, n.hp + dt * 6);
              if (padRing) {
                (padRing.material as THREE.MeshBasicMaterial).color.setHex(actDef?.colorHex ?? 0xf472b6);
                padRing.scale.setScalar(1.0);
              }
              if (orb) orb.scale.setScalar(1.0);
            }
          } else if (effectiveMode === 'drones') {
            const ang = this.elapsed * 1.1 + ni * ((Math.PI * 2) / Math.max(1, ev.nodes.length));
            const orbitR = actDef ? 20 : 14;
            const px = ev.center.x + Math.cos(ang) * orbitR;
            const pz = ev.center.z + Math.sin(ang) * orbitR;
            const py = this.sampleWorldGroundHeight(px, pz) + 2.2 + Math.sin(this.elapsed * 3 + ni) * 0.45;
            n.pos.set(px, py, pz);
            n.mesh.position.copy(n.pos);
            n.mesh.rotation.y += dt * 2.5;

            if (isAttacking && n.hitCooldown <= 0 && n.pos.distanceTo(p.position) < 4.9) {
              n.hitCooldown = 0.25;
              n.hp -= 35 * this.attackDamageMult;
              soundEngine.playHomingHit();
              this.spawnShockwave(n.pos, actDef?.colorHex ?? 0xf97316, 6.0);
              this.spawnVfxBurst(n.pos.x, n.pos.y, n.pos.z, 18, actDef?.colorHex ?? 0xf97316, 11, 1.25);
              if (n.hp <= 0) {
                n.collected = true;
                n.mesh.visible = false;
                ev.progress += 1;
                this.rings += 8;
                this.score += 380;
              }
            }
          }
        }
      }

      if (ev.progress >= ev.target && !ev.completed) {
        ev.completed = true;
        const ringReward = actDef ? actDef.reward.rings : ev.kind === 'ares_capture' ? 40 : 25;
        const scoreReward = actDef ? actDef.reward.score : ev.kind === 'ares_capture' ? 2000 : 1500;
        this.rings += ringReward;
        this.score += scoreReward;
        p.boostEnergy = p.maxBoostEnergy;
        p.boostExhausted = false;
        soundEngine.playCyloopSuccess();
        this.spawnShockwave(p.position, 0xffd700, 14);
        if (actDef) {
          this.onActivityReward?.(actDef.reward, actDef.id, actDef.title);
          this.onToast(`НАГРАДА: ${actDef.title}! +${ringReward} колец · ${actDef.reward.summary}`);
        } else {
          this.onToast(`СОБЫТИЕ ЗАВЕРШЕНО: ${ev.title}! +${ringReward} Колец и +${scoreReward} очков!`);
        }
        this.scene.remove(ev.group);
        this.disposeObject3D(ev.group);
        this.activeWorldEvents.splice(ei, 1);
        this.worldEventSpawnTimer = 6.0;
        continue;
      }

      if (ev.timeLeft <= 0) {
        this.scene.remove(ev.group);
        this.disposeObject3D(ev.group);
        this.activeWorldEvents.splice(ei, 1);
        this.worldEventSpawnTimer = 4.0;
      }
    }
  }

  // ================== AUTHENTIC SONIC RING SCATTER & ZERO-RING DEATH ==================
  private applyPlayerDamage(
    sourcePos: THREE.Vector3,
    sourceLabel: string,
    knockSpeed = 21,
    pierceSuper = false,
    superRingDrain = 12
  ): void {
    const p = this.physics;
    if (this.playerDeathState?.active || p.invulnTimer > 0) return;

    if (p.isSuperForm) {
      if (!pierceSuper) return;
      const drain = Math.min(this.rings, superRingDrain);
      this.rings = Math.max(0, this.rings - drain);
      p.invulnTimer = 1.25;
      this.cameraShake = Math.max(this.cameraShake, 0.62);
      soundEngine.playRingScatter();
      this.scatterRings(p.position, Math.min(12, Math.max(4, drain)));
      this.spawnShockwave(p.position, 0xff2244, 9);
      this.spawnVfxBurst(p.position.x, p.position.y + 1.0, p.position.z, 20, 0xfde047, 13, 1.2);
      if (this.rings <= 0) {
        p.isSuperForm = false;
        this.hero.setSuperMode(false);
        this.onToast(`${sourceLabel}! Кольца иссякли — Супер-форма снята! Берегись следующего удара!`);
      } else {
        this.onToast(`${sourceLabel}! Пробитие Супер-формы (−${drain} колец)!`);
      }

      const away = p.position.clone().sub(sourcePos).setY(0);
      if (away.lengthSq() < 0.001) {
        away.set(-Math.sin(p.facingYaw), 0, -Math.cos(p.facingYaw));
      } else {
        away.normalize();
      }
      p.velocity.set(away.x * knockSpeed, 13.0, away.z * knockSpeed);
      p.grounded = false;
      return;
    }

    if (this.rings > 0) {
      const lostCount = Math.max(1, Math.ceil(this.rings * 0.5));
      const visualBurst = Math.min(28, lostCount);
      this.rings = Math.max(0, this.rings - lostCount);
      p.invulnTimer = 2.15;
      this.cameraShake = Math.max(this.cameraShake, 0.55);
      soundEngine.playRingScatter();
      this.scatterRings(p.position, visualBurst);
      this.spawnVfxBurst(p.position.x, p.position.y + 1.0, p.position.z, 18, 0xffd700, 12, 1.1);
      this.onToast(`${sourceLabel}! Потеряна половина колец (−${lostCount}) — собери их обратно!`);

      const away = p.position.clone().sub(sourcePos).setY(0);
      if (away.lengthSq() < 0.001) {
        away.set(-Math.sin(p.facingYaw), 0, -Math.cos(p.facingYaw));
      } else {
        away.normalize();
      }
      p.velocity.set(away.x * knockSpeed, 14.5, away.z * knockSpeed);
      p.grounded = false;
    } else {
      this.triggerPlayerDeath(sourceLabel);
    }
  }

  private scatterRings(origin: THREE.Vector3, count: number): void {
    while (this.scatteredRings.length + count > 48 && this.scatteredRings.length > 0) {
      const old = this.scatteredRings.shift()!;
      this.scene.remove(old.mesh);
    }
    const layers = count > 16 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const layer = layers === 2 ? (i < 16 ? 0 : 1) : 0;
      const ringIdx = layer === 0 ? i : i - 16;
      const layerTotal = layer === 0 ? Math.min(16, count) : Math.max(1, count - 16);
      const angle = (ringIdx / layerTotal) * Math.PI * 2 + layer * 0.25;
      const speedH = layer === 0 ? 10.5 + (i % 3) * 1.6 : 16.5 + (i % 3) * 1.8;
      const speedV = layer === 0 ? 14.5 + (i % 2) * 2.2 : 18.0 + (i % 2) * 2.5;

      const mesh = new THREE.Mesh(this.scatteredRingGeo, this.scatteredRingMat);
      mesh.position.set(origin.x, origin.y + 1.35, origin.z);
      this.scene.add(mesh);

      this.scatteredRings.push({
        mesh,
        pos: mesh.position.clone(),
        vel: new THREE.Vector3(Math.cos(angle) * speedH, speedV, Math.sin(angle) * speedH),
        life: 7.6,
        maxLife: 7.6,
        pickupDelay: 0.65,
        rotSpeed: 8.5 + (i % 4) * 2.1,
      });
    }
  }

  private updateScatteredRings(dt: number): void {
    if (this.scatteredRings.length === 0) return;
    const pPos = this.physics.position;
    const canPickup = !this.playerDeathState?.active;

    for (let i = this.scatteredRings.length - 1; i >= 0; i--) {
      const sr = this.scatteredRings[i];
      sr.life -= dt;
      if (sr.pickupDelay > 0) sr.pickupDelay -= dt;

      sr.vel.y -= 31.0 * dt;
      sr.pos.addScaledVector(sr.vel, dt);

      const floorY = this.activeCyberStage
        ? this.activeCyberStage.floorHeightAt(sr.pos.x, sr.pos.z, sr.pos.y)
        : this.sampleWorldGroundHeight(sr.pos.x, sr.pos.z, sr.pos.y);

      if (Number.isFinite(floorY) && sr.pos.y < floorY + 0.56) {
        sr.pos.y = floorY + 0.56;
        if (Math.abs(sr.vel.y) > 2.2) {
          sr.vel.y = Math.abs(sr.vel.y) * 0.68;
          sr.vel.x *= 0.88;
          sr.vel.z *= 0.88;
        } else {
          sr.vel.y = 0;
          sr.vel.x *= 0.9;
          sr.vel.z *= 0.9;
        }
      }

      sr.mesh.position.copy(sr.pos);
      sr.mesh.rotation.y += sr.rotSpeed * dt;
      sr.mesh.rotation.x += sr.rotSpeed * 0.35 * dt;

      if (sr.life < 2.3) {
        sr.mesh.visible = Math.floor(sr.life * 14) % 2 === 0;
      } else {
        sr.mesh.visible = true;
      }

      if (canPickup && sr.pickupDelay <= 0) {
        const dx = sr.pos.x - pPos.x;
        const dy = sr.pos.y - (pPos.y + 0.9);
        const dz = sr.pos.z - pPos.z;
        if (dx * dx + dy * dy + dz * dz < 6.8) {
          this.rings += 1;
          this.score += 10;
          soundEngine.playRing();
          this.spawnVfxBurst(sr.pos.x, sr.pos.y, sr.pos.z, 4, 0xffd700, 4.5, 0.7);
          this.scene.remove(sr.mesh);
          this.scatteredRings.splice(i, 1);
          continue;
        }
      }

      if (sr.life <= 0) {
        this.scene.remove(sr.mesh);
        this.scatteredRings.splice(i, 1);
      }
    }
  }

  private triggerPlayerDeath(reason: string): void {
    if (this.playerDeathState?.active) return;
    this.playerDeathState = {
      active: true,
      timer: 2.25,
      reason,
      velY: 20.0,
      hitStop: 0.16,
    };
    this.physics.velocity.set(0, 0, 0);
    this.physics.grounded = false;
    this.physics.isBoosting = false;
    this.physics.isSuperForm = false;
    this.cameraShake = 0.75;
    soundEngine.playDeath();
    this.spawnShockwave(this.physics.position, 0xff2244, 12);
    this.onToast(`ГИБЕЛЬ (0 колец): ${reason}!`);
  }

  private updatePlayerDeath(dt: number): boolean {
    if (!this.playerDeathState || !this.playerDeathState.active) return false;
    const ds = this.playerDeathState;
    if (ds.hitStop > 0) {
      ds.hitStop -= dt;
      return true;
    }
    ds.timer -= dt;
    ds.velY -= 36 * dt;
    this.physics.position.y += ds.velY * dt;
    this.hero.root.visible = true;
    this.hero.root.position.copy(this.physics.position);
    const tElapsed = 2.25 - ds.timer;
    this.hero.root.rotation.set(0.18 + tElapsed * 1.4, this.cameraYaw, Math.sin(tElapsed * 12) * 0.2);

    if (ds.timer <= 0) {
      this.playerDeathState = null;
      this.hp = 100;
      this.physics.invulnTimer = 2.5;
      this.physics.velocity.set(0, 0, 0);
      this.physics.grounded = true;
      this.hero.root.rotation.set(0, this.physics.facingYaw, 0);
      this.hero.bodyGroup.rotation.set(0, 0, 0);
      if (this.activeCyberStage) {
        const cp =
          this.activeCyberStage.checkpoints[this.cyberCheckpointIdx] ??
          this.activeCyberStage.startPos;
        this.physics.resetPosition(cp.x, cp.z, this.activeCyberStage.startYaw);
        this.onToast('Возрождение на контрольной точке!');
      } else {
        const inAres =
          this.currentWorldZone === 'ares_city' ||
          (this.currentWorldZone === 'combined' && this.physics.position.z < -1375);
        const rx = 0;
        const rz = this.currentWorldZone === 'combined' && inAres ? ARES_COMBINED_OFFSET_Z + 48 : 48;
        this.physics.resetPosition(rx, rz, Math.PI);
        this.physics.position.y = this.sampleWorldGroundHeight(rx, rz) + 0.55;
        this.physics.grounded = true;
        this.onToast(inAres ? 'Возрождение на Плазе Ареса!' : 'Возрождение у Алтаря Кроноса!');
      }
    }
    return true;
  }

  // ================== ROAMING MULTIPLAYER WORLD BOSSES ==================
  public requestWorldBossSpawn(): void {
    if (!this.multiplayerActive) {
      this.onToast('Мировые боссы появляются в режиме мультиплеера!');
      return;
    }
    if (this.mpClient.isGamePushHost()) {
      this.spawnGpWorldBoss();
    } else {
      this.mpClient.requestBossSpawn();
    }
  }

  private spawnGpWorldBoss(): void {
    const arch = WORLD_BOSS_ARCHETYPES[Math.floor(Math.random() * WORLD_BOSS_ARCHETYPES.length)];
    const spot = WORLD_BOSS_SPAWN_SPOTS[Math.floor(Math.random() * WORLD_BOSS_SPAWN_SPOTS.length)];
    const rewardIndex = Math.floor(Math.random() * WORLD_BOSS_REWARDS.length);
    this.gpBossHome = { x: spot.x, z: spot.z };
    this.gpBossPatrolAngle = Math.random() * Math.PI * 2;
    this.gpBossSyncTimer = 0;
    const boss: WorldBossSyncPayload = {
      id: `wb_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`,
      archetypeId: arch.id,
      name: arch.name,
      title: arch.title,
      spotLabel: spot.label,
      x: spot.x,
      z: spot.z,
      hp: arch.maxHp,
      maxHp: arch.maxHp,
      alive: true,
      rewardIndex,
      rewardSummary: WORLD_BOSS_REWARDS[rewardIndex].summary,
      lastHitterName: '',
      winnerId: null,
      winnerName: null,
    };
    this.mpClient.broadcastGpBossState(boss);
  }

  private syncWorldBossFromNetwork(boss: WorldBossSyncPayload | null): void {
    if (!boss || !boss.alive) {
      if (this.worldBossRig) {
        this.scene.remove(this.worldBossRig.root);
        this.disposeObject3D(this.worldBossRig.root);
        this.worldBossRig = null;
      }
      this.worldBossSync = boss;
      return;
    }
    this.worldBossTargetPos.set(boss.x, 0, boss.z);
    const isNewSpawn = !this.worldBossSync || this.worldBossSync.id !== boss.id || !this.worldBossRig;
    if (isNewSpawn) {
      if (this.worldBossRig) {
        this.scene.remove(this.worldBossRig.root);
        this.disposeObject3D(this.worldBossRig.root);
      }
      const arch = getBossArchetype(boss.archetypeId);
      const rig = buildWorldBossModel(arch);
      const gy = this.sampleWorldGroundHeight(boss.x, boss.z);
      rig.root.position.set(boss.x, gy, boss.z);
      this.scene.add(rig.root);
      this.worldBossRig = rig;
      this.worldBossAttackState = 'idle';
      this.worldBossAttackTimer = 0;
      this.worldBossWalkPhase = 0;
      this.bossShockwaveFired = false;
      soundEngine.playThunder();
      this.onToast(`МИРОВОЙ БОСС «${boss.name}» появился: ${boss.spotLabel}! Найди его на карте [M]!`);
      this.triggerSageComm(
        `wb_${boss.id}`,
        `Внимание! Мировой босс «${boss.name}» замечен в районе «${boss.spotLabel}». Отследи его на карте [M] и победи первым!`,
        'alert',
        7.5,
        'Сейдж',
        'sage'
      );
    } else if (boss.hp < (this.worldBossSync?.hp ?? boss.hp)) {
      this.worldBossHitFlash = 0.14;
    }
    this.worldBossSync = boss;
  }

  private handleWorldBossKilledEvent(
    boss: WorldBossSyncPayload,
    winnerId: string,
    winnerName: string,
    rewardIndex: number
  ): void {
    if (this.worldBossRig) {
      const pos = this.worldBossRig.root.position.clone();
      this.spawnShockwave(pos, 0xfbbf24, 34);
      this.spawnVfxBurst(pos.x, pos.y + 12, pos.z, 40, 0xfbbf24, 24, 1.8);
      this.scene.remove(this.worldBossRig.root);
      this.disposeObject3D(this.worldBossRig.root);
      this.worldBossRig = null;
    }
    soundEngine.playThunder();
    this.worldBossSync = { ...boss, alive: false, winnerId, winnerName };
    this.lastWinnerBannerBoss = this.worldBossSync;
    this.lastWinnerBannerUntil = performance.now() + 7000;

    const reward = WORLD_BOSS_REWARDS[rewardIndex % WORLD_BOSS_REWARDS.length] ?? WORLD_BOSS_REWARDS[0];
    if (winnerId && winnerId === this.mpSelfId) {
      this.rings += reward.rings;
      this.score += reward.score;
      this.onActivityReward?.(
        {
          rings: reward.rings,
          score: reward.score,
          hat: reward.hat,
          hatLabel: reward.hatLabel,
          backGear: reward.backGear,
          backGearLabel: reward.backGearLabel,
          badge: `Убийца ${boss.name}`,
          summary: reward.summary,
        },
        'ares_boss_rush',
        `Победа: ${boss.name}`
      );
      this.onToast(`ТЫ ДОБИЛ «${boss.name}»! Награда твоя: ${reward.summary}`);
    } else {
      this.onToast(`«${boss.name}» повержен игроком ${winnerName}! Весь лут забрал он.`);
    }
  }

  private updateWorldBoss(dt: number, attackPressed: boolean, abilityBurst: boolean): void {
    if (!this.multiplayerActive || this.activeCyberStage) return;

    if (this.mpClient.isGamePushHost()) {
      if (this.gpNextBossSpawnAt === 0) {
        this.gpNextBossSpawnAt = performance.now() + 14000;
      }
      if ((!this.worldBossSync || !this.worldBossSync.alive) && performance.now() >= this.gpNextBossSpawnAt) {
        this.gpNextBossSpawnAt = performance.now() + 600000;
        this.spawnGpWorldBoss();
      } else if (this.worldBossSync && this.worldBossSync.alive) {
        // Host drives continuous roaming patrol & aggro pursuit around spawn spot
        this.gpBossPatrolAngle += dt * 0.28;
        const pPos = this.physics.position;
        const distSelf = Math.hypot(pPos.x - this.worldBossSync.x, pPos.z - this.worldBossSync.z);
        let targetX = this.gpBossHome.x + Math.cos(this.gpBossPatrolAngle) * 74;
        let targetZ = this.gpBossHome.z + Math.sin(this.gpBossPatrolAngle * 0.7) * 58;
        if (distSelf < 140 && !this.isPointInSkyArena(pPos)) {
          const d = distSelf || 1;
          if (d > 18) {
            targetX = pPos.x - ((pPos.x - this.worldBossSync.x) / d) * 16;
            targetZ = pPos.z - ((pPos.z - this.worldBossSync.z) / d) * 16;
          } else {
            targetX = pPos.x + Math.cos(this.gpBossPatrolAngle * 2.2) * 18;
            targetZ = pPos.z + Math.sin(this.gpBossPatrolAngle * 2.2) * 18;
          }
        }
        const sdx = targetX - this.worldBossSync.x;
        const sdz = targetZ - this.worldBossSync.z;
        const sdist = Math.hypot(sdx, sdz);
        if (sdist > 0.2) {
          const step = Math.min(sdist, (distSelf < 140 ? 14.5 : 11.5) * dt);
          this.worldBossSync.x += (sdx / sdist) * step;
          this.worldBossSync.z += (sdz / sdist) * step;
        }
        const ox = this.worldBossSync.x - this.gpBossHome.x;
        const oz = this.worldBossSync.z - this.gpBossHome.z;
        const od = Math.hypot(ox, oz);
        if (od > 135) {
          this.worldBossSync.x = this.gpBossHome.x + (ox / od) * 135;
          this.worldBossSync.z = this.gpBossHome.z + (oz / od) * 135;
        }
        this.worldBossTargetPos.set(this.worldBossSync.x, 0, this.worldBossSync.z);
        this.gpBossSyncTimer += dt;
        if (this.gpBossSyncTimer >= 0.55) {
          this.gpBossSyncTimer = 0;
          this.mpClient.broadcastGpBossState({ ...this.worldBossSync });
        }
      }
    }

    if (this.worldBossLocalHitCooldown > 0) this.worldBossLocalHitCooldown -= dt;

    const boss = this.worldBossSync;
    const rig = this.worldBossRig;
    if (!boss || !boss.alive || !rig) return;

    const arch = getBossArchetype(boss.archetypeId);
    const p = this.physics;
    const bPos = rig.root.position;

    // Smoothly walk rig toward authoritative synced position & ground height
    const moveDx = this.worldBossTargetPos.x - bPos.x;
    const moveDz = this.worldBossTargetPos.z - bPos.z;
    const moveDist = Math.hypot(moveDx, moveDz);
    let moveSpeed = 0;
    if (moveDist > 0.12) {
      const step = Math.min(moveDist, Math.max(15, moveDist * 3.5) * dt);
      bPos.x += (moveDx / moveDist) * step;
      bPos.z += (moveDz / moveDist) * step;
      moveSpeed = dt > 0.0001 ? step / dt : 0;
    }
    const targetGroundY = this.sampleWorldGroundHeight(bPos.x, bPos.z);
    bPos.y = THREE.MathUtils.damp(bPos.y, targetGroundY, 12, dt);

    const dx = p.position.x - bPos.x;
    const dz = p.position.z - bPos.z;
    const distHoriz = Math.hypot(dx, dz);

    const t = this.elapsed;
    rig.haloMesh.rotation.z += dt * 0.9;
    rig.coreMesh.rotation.y += dt * 2.2;
    rig.coreMesh.rotation.x += dt * 1.4;
    rig.wingsGroup.rotation.x = Math.sin(t * 2.8) * 0.14;

    // Heavy colossal walking stride & ground stomp sparks when moving
    if (moveSpeed > 1.2) {
      this.worldBossWalkPhase += dt * THREE.MathUtils.clamp(moveSpeed * 0.34, 2.2, 5.2);
      const ws = Math.sin(this.worldBossWalkPhase);
      const wc = Math.cos(this.worldBossWalkPhase);
      rig.leftLeg.rotation.x = ws * 0.48;
      rig.rightLeg.rotation.x = -ws * 0.48;
      rig.bodyGroup.position.y = Math.abs(wc) * 0.65;
      if (this.worldBossAttackState === 'idle') {
        rig.leftArm.rotation.x = -ws * 0.38;
        rig.rightArm.rotation.x = ws * 0.38;
      }
      const stepSign = ws >= 0 ? 1 : -1;
      if (stepSign !== this.worldBossStepSign) {
        this.worldBossStepSign = stepSign;
        if (distHoriz < 110) {
          this.spawnVfxBurst(bPos.x, bPos.y + 0.5, bPos.z, 8, arch.accentColor, 9, 1.3);
        }
      }
    } else {
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 10, dt);
      rig.bodyGroup.position.y = Math.sin(t * 2.0) * 0.45;
    }

    // Face player when in combat range, otherwise face walking direction
    if (distHoriz < 78 || moveDist > 0.5) {
      const targetYaw = distHoriz < 78 ? Math.atan2(dx, dz) : Math.atan2(moveDx, moveDz);
      let diff = targetYaw - rig.bodyGroup.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rig.bodyGroup.rotation.y += diff * Math.min(1, dt * 2.4);
    }

    if (this.worldBossHitFlash > 0) {
      this.worldBossHitFlash -= dt;
      rig.hitMats.forEach((m) => m.color.setHex(0xffffff));
    } else {
      rig.hitMats.forEach((m, idx) => m.color.setHex(rig.baseColors[idx]));
    }

    if (distHoriz < 78) {
      this.worldBossAttackTimer += dt;
      const teleMat = rig.telegraphRing.material as THREE.MeshBasicMaterial;

      if (this.worldBossAttackState === 'idle') {
        rig.laserMesh.visible = false;
        teleMat.opacity = 0;
        if (moveSpeed <= 1.2) {
          rig.leftArm.rotation.x = Math.sin(t * 1.8) * 0.15;
          rig.rightArm.rotation.x = -Math.sin(t * 1.8) * 0.15;
        }
        if (this.worldBossAttackTimer >= 2.6) {
          this.worldBossAttackTimer = 0;
          this.worldBossAttackState = Math.random() > 0.45 ? 'stomp' : 'laser';
          this.bossShockwaveFired = false;
        }
      } else if (this.worldBossAttackState === 'stomp') {
        const k = Math.min(1, this.worldBossAttackTimer / 1.5);
        rig.leftArm.rotation.x = -k * 1.9;
        rig.rightArm.rotation.x = -k * 1.9;
        teleMat.opacity = 0.25 + k * 0.45;
        rig.telegraphRing.scale.setScalar(0.5 + k * 0.55);

        if (k >= 0.78 && !this.bossShockwaveFired) {
          this.bossShockwaveFired = true;
          this.spawnShockwave(bPos, arch.emissiveColor, 29);
          soundEngine.playThunder();
          this.cameraShake = Math.max(this.cameraShake, 0.5);
          if (distHoriz < 28 && p.position.y - bPos.y < 3.6) {
            if (p.parryTimer > 0) {
              p.parryTimer = 0;
              p.invulnTimer = 0.7;
              this.spawnVfxBurst(p.position.x, p.position.y + 1.2, p.position.z, 22, 0xfbbf24, 14, 1.4);
              this.mpClient.sendBossHit(boss.id, 130);
              this.onToast(`ПАРИРОВАНИЕ! Критический контрудар по «${boss.name}»!`);
            } else {
              this.applyPlayerDamage(bPos, `Ударная волна: ${boss.name}`, 24);
            }
          }
        }
        if (this.worldBossAttackTimer >= 1.8) {
          this.worldBossAttackState = 'idle';
          this.worldBossAttackTimer = 0;
          teleMat.opacity = 0;
        }
      } else if (this.worldBossAttackState === 'laser') {
        const warmup = 0.75;
        const active = this.worldBossAttackTimer >= warmup;
        rig.laserMesh.visible = active;
        teleMat.opacity = 0;
        if (active) {
          const sweep = Math.sin((this.worldBossAttackTimer - warmup) * 1.9) * 0.72;
          rig.laserMesh.rotation.y = sweep;
          const totalYaw = rig.bodyGroup.rotation.y + sweep;
          const bx = Math.sin(totalYaw);
          const bz = Math.cos(totalYaw);
          const proj = dx * bx + dz * bz;
          const perp = Math.abs(dx * bz - dz * bx);
          if (proj > 4 && proj < 60 && perp < 3.2 && p.position.y < bPos.y + 22) {
            this.applyPlayerDamage(bPos, `Луч: ${boss.name}`, 22);
          }
        }
        if (this.worldBossAttackTimer >= 2.8) {
          rig.laserMesh.visible = false;
          rig.laserMesh.rotation.y = 0;
          this.worldBossAttackState = 'idle';
          this.worldBossAttackTimer = 0;
        }
      }

      const hitRadius = arch.radius + 5.8;
      const isAttacking =
        attackPressed ||
        abilityBurst ||
        p.homingTimer > 0 ||
        p.isBoosting ||
        p.airBoostTimer > 0 ||
        p.isSuperForm;
      if (
        isAttacking &&
        this.worldBossLocalHitCooldown <= 0 &&
        distHoriz < hitRadius &&
        p.position.y >= bPos.y - 2 &&
        p.position.y <= bPos.y + arch.height + 5
      ) {
        const baseDmg = p.isSuperForm ? 125 : abilityBurst ? 110 : p.homingTimer > 0 ? 85 : p.isBoosting ? 58 : 68;
        const dmg = Math.round(baseDmg * this.attackDamageMult);
        this.worldBossLocalHitCooldown = p.isSuperForm ? 0.24 : 0.34;
        this.worldBossHitFlash = 0.14;
        soundEngine.playHomingHit();
        this.cameraShake = Math.max(this.cameraShake, 0.28);
        this.spawnVfxBurst(p.position.x, p.position.y + 1.4, p.position.z, 16, arch.accentColor, 14, 1.35);
        this.mpClient.sendBossHit(boss.id, dmg);
        if (p.homingTimer > 0) {
          p.velocity.set((-dx / (distHoriz || 1)) * 14, 14, (-dz / (distHoriz || 1)) * 14);
          p.homingTimer = 0;
        }
      }
    } else {
      rig.laserMesh.visible = false;
      (rig.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }
  }

  private updateSkyBrawl(dt: number, attackPressed: boolean, abilityBurstPressed: boolean): void {
    const az = this.getActiveSkyArenaZ();
    if (az === null || this.activeCyberStage || this.cutsceneActive || this.previewLobbyMode) return;

    const p = this.physics;
    const inArena = this.isPointInSkyArena(p.position);
    if (this.skyBrawlHitCooldown > 0) this.skyBrawlHitCooldown -= dt;

    if (inArena) {
      this.skyBrawlRoundTime = Math.max(0, this.skyBrawlRoundTime - dt);
      if (this.skyBrawlRoundTime <= 0) {
        this.skyBrawlRoundTime = 180;
      }
      // Check ring-out fall from Sky Arena (148m -> below 122m)
      if (p.position.y < SKY_ARENA_Y - 26) {
        const recentAttacker =
          this.skyBrawlLastAttackerId && performance.now() - this.skyBrawlLastAttackerAt < 10000
            ? this.skyBrawlLastAttackerId
            : null;
        const attackerName = recentAttacker
          ? this.remotePlayers.get(recentAttacker)?.custom.playerName || ''
          : '';
        this.handleLocalSkyBrawlKo(recentAttacker, attackerName);
      }
    }

    const activeStrike =
      attackPressed || abilityBurstPressed || (p.airBoostTimer > 0 && p.speed > 26) || p.homingTimer > 0;

    // PvP melee/burst strikes against remote players on the Sky Arena
    if (this.multiplayerActive && inArena && activeStrike && this.skyBrawlHitCooldown <= 0) {
      const hitRadius = abilityBurstPressed ? 8.5 : 4.8;
      for (const rp of this.remotePlayers.values()) {
        if (!this.isPointInSkyArena(rp.currentPos)) continue;
        const dist = rp.currentPos.distanceTo(p.position);
        if (dist <= hitRadius) {
          this.skyBrawlHitCooldown = 0.42;
          const dx = rp.currentPos.x - p.position.x;
          const dz = rp.currentPos.z - p.position.z;
          const len = Math.hypot(dx, dz) || 1;
          const power = abilityBurstPressed ? 34 : p.isBoosting ? 28 : 22;
          const dmg = Math.round((abilityBurstPressed ? 24 : p.isBoosting ? 20 : 15) * this.attackDamageMult);
          rp.hitFlashTimer = 0.25;
          this.mpClient.sendBrawlHit(
            rp.id,
            dmg,
            (dx / len) * power,
            12 + (abilityBurstPressed ? 4 : 0),
            (dz / len) * power,
            abilityBurstPressed ? 'ability_burst' : 'melee'
          );
          soundEngine.playHomingHit();
          this.spawnShockwave(rp.currentPos, 0x38bdf8, 6.5);
          this.spawnVfxBurst(rp.currentPos.x, rp.currentPos.y + 1.0, rp.currentPos.z, 14, 0x38bdf8, 10, 1.2);
          break;
        }
      }
    }

    // Update AI Cyber-Rival Bots on the Sky Arena
    for (let bi = 0; bi < this.skyBrawlBots.length; bi++) {
      const bot = this.skyBrawlBots[bi];
      if (bot.stunTimer > 0) bot.stunTimer -= dt;
      if (bot.attackCooldown > 0) bot.attackCooldown -= dt;
      if (bot.swingTimer > 0) bot.swingTimer = Math.max(0, bot.swingTimer - dt);
      if (bot.hitFlash > 0) bot.hitFlash -= dt;

      const dx = p.position.x - bot.pos.x;
      const dz = p.position.z - bot.pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const dirX = dx / dist;
      const dirZ = dz / dist;

      // Stay on arena deck & chase player
      const distFromCenter = Math.hypot(bot.pos.x, bot.pos.z - az);
      if (bot.stunTimer <= 0 && inArena) {
        if (distFromCenter > SKY_ARENA_RADIUS - 5.5) {
          const toCenterX = -bot.pos.x / (distFromCenter || 1);
          const toCenterZ = (az - bot.pos.z) / (distFromCenter || 1);
          bot.vel.x = THREE.MathUtils.lerp(bot.vel.x, toCenterX * 18, Math.min(1, dt * 5));
          bot.vel.z = THREE.MathUtils.lerp(bot.vel.z, toCenterZ * 18, Math.min(1, dt * 5));
        } else if (dist > 2.2) {
          const moveSpd = dist > 12 ? 17 : 12.5;
          bot.vel.x = THREE.MathUtils.lerp(bot.vel.x, dirX * moveSpd, Math.min(1, dt * 4.5));
          bot.vel.z = THREE.MathUtils.lerp(bot.vel.z, dirZ * moveSpd, Math.min(1, dt * 4.5));
        }
        bot.yaw = Math.atan2(dirX, dirZ);

        // Bot attacks player when close
        if (dist < 3.6 && Math.abs(p.position.y - bot.pos.y) < 3.0 && bot.attackCooldown <= 0) {
          bot.attackCooldown = 2.0;
          bot.swingTimer = this.meleeAnimDuration;
          bot.swingKind =
            bot.swingKind === 'punch_r'
              ? 'punch_l'
              : bot.swingKind === 'punch_l'
              ? 'kick'
              : 'punch_r';
          if (p.parryTimer > 0) {
            p.parryTimer = 0;
            p.invulnTimer = 0.5;
            bot.stunTimer = 1.4;
            bot.hp -= Math.round(35 * this.attackDamageMult);
            bot.vel.set(dirX * -30, 14, dirZ * -30);
            soundEngine.playHomingHit();
            this.spawnShockwave(p.position, 0xff2a55, 9);
            this.onToast(`ПАРИРОВАНИЕ против ${bot.name}!`);
          } else if (p.invulnTimer <= 0 && !p.isSuperForm) {
            this.skyBrawlHp = Math.max(0, this.skyBrawlHp - 14);
            p.invulnTimer = 0.55;
            p.grounded = false;
            p.velocity.set(dirX * 22, 11, dirZ * 22);
            this.cameraShake = 0.35;
            soundEngine.playDamage();
            this.spawnShockwave(p.position, 0xf43f5e, 6);
            if (this.skyBrawlHp <= 0) {
              this.handleLocalSkyBrawlKo(null, bot.name);
            }
          }
        }
      }

      // Apply gravity & arena deck collision to bot
      bot.vel.y -= 38 * dt;
      bot.pos.addScaledVector(bot.vel, dt);
      const arenaSurf = skyArenaSurfaceHeightAt(bot.pos.x, bot.pos.z, az, bot.pos.y, bot.pos.y + 1.0);
      if (arenaSurf !== null && bot.pos.y <= arenaSurf && bot.vel.y <= 0) {
        bot.pos.y = arenaSurf;
        bot.vel.y = 0;
        const damp = Math.exp(-5.5 * dt);
        bot.vel.x *= damp;
        bot.vel.z *= damp;
      }

      // Player hits bot
      if (inArena && activeStrike && this.skyBrawlHitCooldown <= 0 && bot.pos.distanceTo(p.position) <= (abilityBurstPressed ? 8.5 : 4.2)) {
        this.skyBrawlHitCooldown = 0.34;
        const power = abilityBurstPressed ? 34 : p.isBoosting ? 28 : 22;
        const dmg = Math.round((abilityBurstPressed ? 35 : p.isBoosting ? 28 : 22) * this.attackDamageMult);
        bot.hp -= dmg;
        bot.stunTimer = 0.55;
        bot.hitFlash = 0.25;
        bot.vel.set(-dirX * power, 13, -dirZ * power);
        soundEngine.playHomingHit();
        this.spawnShockwave(bot.pos, 0x38bdf8, 6.5);
        this.spawnVfxBurst(bot.pos.x, bot.pos.y + 1.0, bot.pos.z, 16, 0x38bdf8, 10, 1.25);
        this.comboCount += 1;
        this.comboTimer = 3.5;
        this.score += 180;
      }

      // Bot KO (HP <= 0 or ring-out below arena)
      if (bot.hp <= 0 || bot.pos.y < SKY_ARENA_Y - 22) {
        this.skyBrawlKills += 1;
        this.score += 500;
        this.rings += 10;
        this.skyBrawlLastKoText = `Нокаут: ${bot.name}! (+500 очков, +10 Колец)`;
        this.skyBrawlLastKoUntil = performance.now() + 4000;
        this.onToast(this.skyBrawlLastKoText);
        soundEngine.playCyloopSuccess();
        bot.hp = bot.maxHp;
        bot.pos.set((bi === 0 ? -12 : 12), SKY_ARENA_Y + 2.5, az - 8);
        bot.vel.set(0, 0, 0);
        bot.stunTimer = 0.7;
        this.spawnShockwave(bot.pos, 0xffd700, 9);
      }

      // Animate bot rig cleanly across all joints
      const bSpeed = Math.hypot(bot.vel.x, bot.vel.z);
      bot.rig.root.position.copy(bot.pos);
      bot.rig.root.rotation.set(0, bot.yaw, 0);
      bot.rig.bodyGroup.position.y = 1.03;
      bot.rig.bodyGroup.rotation.y = THREE.MathUtils.damp(bot.rig.bodyGroup.rotation.y, 0, 16, dt);
      bot.rig.bodyGroup.rotation.z = THREE.MathUtils.damp(bot.rig.bodyGroup.rotation.z, 0, 16, dt);
      bot.rig.headGroup.rotation.set(0, 0, 0);
      bot.rig.leftArm.rotation.set(0.1, 0, -0.14);
      bot.rig.rightArm.rotation.set(0.1, 0, 0.14);
      bot.rig.leftForearm.rotation.set(-0.38, 0, 0);
      bot.rig.rightForearm.rotation.set(-0.38, 0, 0);
      bot.rig.leftLeg.rotation.set(0, 0, 0);
      bot.rig.rightLeg.rotation.set(0, 0, 0);
      bot.rig.leftShin.rotation.set(0.14, 0, 0);
      bot.rig.rightShin.rotation.set(0.14, 0, 0);
      bot.rig.leftShoe.rotation.set(0, 0, 0);
      bot.rig.rightShoe.rotation.set(0, 0, 0);
      if (bSpeed > 1.2) {
        bot.runPhase += dt * (8 + Math.min(1, bSpeed / 30) * 12);
        const s = Math.sin(bot.runPhase);
        const c = Math.cos(bot.runPhase);
        bot.rig.bodyGroup.position.y = 1.03 + Math.abs(c) * 0.04;
        bot.rig.leftLeg.rotation.x = s * 0.72;
        bot.rig.rightLeg.rotation.x = -s * 0.72;
        bot.rig.leftShin.rotation.x = THREE.MathUtils.clamp(-c * 0.8 + 0.35, 0.06, 1.5);
        bot.rig.rightShin.rotation.x = THREE.MathUtils.clamp(c * 0.8 + 0.35, 0.06, 1.5);
        bot.rig.leftArm.rotation.x = -s * 0.65;
        bot.rig.rightArm.rotation.x = s * 0.65;
        bot.rig.bodyGroup.rotation.x = 0.18;
      } else {
        bot.rig.bodyGroup.rotation.x = 0.03;
      }
      if (bot.swingTimer > 0) {
        this.applyMeleePose(
          bot.rig,
          bot.swingKind,
          1 - bot.swingTimer / this.meleeAnimDuration,
          THREE.MathUtils.clamp(bSpeed / 22, 0, 1),
          true
        );
      } else if (bot.hitFlash > 0) {
        bot.rig.bodyGroup.rotation.x = -0.32;
        bot.rig.bodyGroup.rotation.z = Math.sin(this.elapsed * 48) * 0.2;
      }
      if (bot.rig.jetFlames) {
        for (const jf of bot.rig.jetFlames) jf.visible = bSpeed > 8;
      }
    }
  }

  private buildMinimapMarkers(): MinimapMarker[] {
    if (this.activeCyberStage) return [];
    const markers: MinimapMarker[] = [];

    for (const m of this.emeraldMissions) {
      if (m.completed) continue;
      markers.push({
        id: m.id,
        kind: 'emerald',
        x: m.position.x,
        z: m.position.z,
        label: m.emeraldName,
        color: m.emeraldColor,
      });
    }

    for (const p of this.world.portals) {
      markers.push({
        id: p.id,
        kind: 'portal',
        x: p.position.x,
        z: p.position.z,
        label: p.title,
        color: p.cleared ? '#34d399' : '#38bdf8',
      });
    }

    for (const n of this.world.npcs) {
      markers.push({
        id: n.id,
        kind: 'npc',
        x: n.position.x,
        z: n.position.z,
        label: n.name,
        color: n.portrait === 'sage' ? '#fb7185' : '#fbbf24',
      });
    }

    for (const e of this.world.enemies) {
      if (!e.alive || e.kind !== 'titan') continue;
      markers.push({
        id: e.id,
        kind: 'titan',
        x: e.position.x,
        z: e.position.z,
        label: e.position.z < ARES_COMBINED_OFFSET_Z * 0.5 ? 'Колосс Виверн' : 'Колосс Гиганто',
        color: '#ef4444',
      });
    }

    if (this.worldBossSync && this.worldBossSync.alive) {
      markers.push({
        id: `wb_${this.worldBossSync.id}`,
        kind: 'world_boss',
        x: this.worldBossSync.x,
        z: this.worldBossSync.z,
        label: this.worldBossSync.name,
        color: '#fb7185',
      });
    }

    if (this.world.skyArenaCenter) {
      markers.push({
        id: 'sky_arena',
        kind: 'arena',
        x: this.world.skyArenaCenter.x,
        z: this.world.skyArenaCenter.z,
        label: 'Небесный Колизей (148м)',
        color: '#f43f5e',
      });
    }

    if (this.currentWorldZone === 'combined') {
      markers.push({
        id: 'hyper_bridge',
        kind: 'bridge',
        x: 0,
        z: -1395,
        label: 'Гипер-Мост',
        color: '#22e8ff',
      });
      for (let i = 0; i < WORLD_ACTIVITY_DEFS.length; i++) {
        const act = WORLD_ACTIVITY_DEFS[i];
        markers.push({
          id: `hub_${act.id}`,
          kind: 'activity',
          x: act.x,
          z: act.z,
          label: act.shortTitle,
          color: act.color,
        });
      }
    }

    for (const ev of this.activeWorldEvents) {
      markers.push({
        id: ev.id,
        kind: 'event',
        x: ev.center.x,
        z: ev.center.z,
        label: ev.title,
        color: '#facc15',
      });
    }

    if (this.multiplayerActive) {
      for (const rp of this.remotePlayers.values()) {
        markers.push({
          id: `pl_${rp.id}`,
          kind: 'player',
          x: rp.currentPos.x,
          z: rp.currentPos.z,
          label: rp.custom.playerName,
          color: rp.custom.primaryColor || '#34d399',
        });
      }
    }

    return markers;
  }

  private updateCamera(dt: number): void {
    const p = this.physics;
    // Dynamic FOV widening with speed & Hypersonic Boost!
    const targetFov =
      p.airBoostTimer > 0 || p.isBoosting
        ? 81 + this.boostIntensity * 5
        : 64 + THREE.MathUtils.clamp(p.speed / 32, 0, 1) * 10 + this.boostIntensity * 4;
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 7, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Smoothly track character with look-ahead offset (Side-Scrolling 2D OR Chase 3D)
    if (this.currentIn2D) {
      const lookZ = p.velocity.z > 2.5 ? 2.5 : -3.4;
      _camTarget.set(p.position.x, p.position.y + 1.85, p.position.z + lookZ);
      _camDesired.set(p.position.x + 19.5, p.position.y + 3.4, p.position.z + lookZ * 0.75);
    } else {
      _camTarget.copy(p.position);
      _camTarget.y += 1.65;

      // Gentle auto-align behind hero when moving fast & not manually rotating camera
      if (!this.pointerLocked && !this.isDraggingCam && p.speed > 18 && !p.activeWall) {
        const desiredYaw = p.facingYaw + Math.PI;
        const diff = Math.atan2(Math.sin(desiredYaw - this.cameraYaw), Math.cos(desiredYaw - this.cameraYaw));
        this.cameraYaw += diff * (1 - Math.exp(-1.5 * dt));
      }

      const horizDist = Math.cos(this.cameraPitch) * this.cameraDist;
      const vertDist = Math.sin(this.cameraPitch) * this.cameraDist;
      _camDesired.set(
        _camTarget.x + Math.sin(this.cameraYaw) * horizDist,
        _camTarget.y + vertDist,
        _camTarget.z + Math.cos(this.cameraYaw) * horizDist
      );

      // Prevent camera from dipping below terrain or Hyper-Bridge
      if (!this.activeCyberStage) {
        const camGround = this.sampleWorldGroundHeight(_camDesired.x, _camDesired.z, p.position.y) + 1.2;
        if (_camDesired.y < camGround) _camDesired.y = camGround;
      }
    }

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.8);
      _camDesired.x += (Math.random() - 0.5) * this.cameraShake;
      _camDesired.y += (Math.random() - 0.5) * this.cameraShake;
    } else if (this.boostIntensity > 0.65 && !this.paused) {
      const vib = (this.boostIntensity - 0.65) * 0.12;
      _camDesired.x += (Math.random() - 0.5) * vib;
      _camDesired.y += (Math.random() - 0.5) * vib;
    }

    this.camera.position.lerp(_camDesired, 1 - Math.exp(-12 * dt));
    this.camera.lookAt(_camTarget);

    // Keep DirectionalLight shadow frustum centered near player for razor-sharp shadows everywhere
    this.sunLight.position.set(p.position.x + 55, p.position.y + 72, p.position.z - 68);
    this.sunLight.target.position.copy(p.position);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = this.lastTime ? Math.min((now - this.lastTime) / 1000, 0.05) : 0.016;
    this.lastTime = now;
    this.elapsed += dt;

    // FPS measurement & smooth adaptive LOD scaling (never causes texture/buffer hitches)
    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      if (!this.paused && !this.isSoftwareGl && !this.recordingActive) {
        if (this.currentFps < (this.isMobile ? 38 : 30)) {
          // Smooth emergency throttling when frame time spikes (never overrides user's RTX/AA toggle permanently)
          if (this.bloomPass && this.bloomPass.enabled && this.currentFps < 28) {
            this.bloomPass.enabled = false;
          }
          if (this.renderer.getPixelRatio() > 1) {
            this.renderer.setPixelRatio(1);
            this.onResize();
          }
          if (this.sunLight.castShadow && this.currentFps < 24) {
            this.sunLight.castShadow = false;
          }
          this.adaptiveScale = Math.max(this.isMobile ? 0.38 : 0.44, this.adaptiveScale - 0.1);
        } else if (this.currentFps < 46) {
          this.adaptiveScale = Math.max(0.56, this.adaptiveScale - 0.06);
        } else if (this.currentFps >= 55 && this.adaptiveScale < 1.0) {
          this.adaptiveScale = Math.min(1.0, this.adaptiveScale + 0.04);
          if (
            this.adaptiveScale >= 0.96 &&
            this.rtxEnabled &&
            this.quality !== 'low' &&
            this.bloomPass &&
            !this.bloomPass.enabled &&
            !this.isMobile
          ) {
            this.bloomPass.enabled = true;
          }
        }
      }
    }

    // Update shader uniforms & atmospheric weather
    const cityBlend = this.getCityBlendFactor();
    this.oceanMat.uniforms.uTime.value = this.elapsed;
    this.skyMat.uniforms.uTime.value = this.elapsed;
    this.skyMat.uniforms.uCityMode.value = cityBlend;
    if (this.terrainMat.userData.shader) {
      this.terrainMat.userData.shader.uniforms.uTime.value = this.elapsed;
      this.terrainMat.userData.shader.uniforms.uCityMode.value = cityBlend;
    }
    if (this.ambientParticles) {
      this.ambientParticles.rotation.y = this.elapsed * 0.012;
    }
    this.updateWeatherSystem(dt);

    let interactPrompt: string | null = null;
    if (this.comicActive) {
      this.boostIntensity = 0;
      soundEngine.setHypersonicState(0);
      this.updateComicDirector(dt);
      if (
        (this.comicMode === 'prologue' && (this.comicPanelIdx === 2 || this.comicPanelIdx === 4)) ||
        (this.comicMode === 'epilogue' && this.comicPanelIdx === 0)
      ) {
        this.updateHeroVisualsAndTrails(dt);
      }
    } else if (this.cutsceneActive) {
      this.boostIntensity = 0;
      soundEngine.setHypersonicState(0);
      this.updateIntroCutscene(dt);
      this.updateHeroVisualsAndTrails(dt);
    } else if (!this.paused) {
      if (this.sageCommTimer > 0) {
        this.sageCommTimer -= dt;
        if (this.sageCommTimer <= 0) {
          this.sageComm = null;
        }
      }

      // Arrow keys orbit camera in 3D, or drive left/right in 2D Cyber stages
      if (!this.currentIn2D) {
        if (this.keys.has('ArrowLeft')) this.cameraYaw += 2.2 * dt;
        if (this.keys.has('ArrowRight')) this.cameraYaw -= 2.2 * dt;
      }

      if (this.queuedSuper) {
        this.queuedSuper = false;
        this.triggerSuperTransformation();
      }
      const abilityTriggered = this.queuedAbility;
      if (this.queuedAbility) {
        this.queuedAbility = false;
        this.handleCharacterAbilityPress();
      }

      const attackThisFrame = this.queuedAttack;
      if (attackThisFrame) {
        const comboKinds: Array<'punch_r' | 'punch_l' | 'kick'> = ['punch_r', 'punch_l', 'kick'];
        this.meleeAnimKind = comboKinds[this.meleeComboStep % comboKinds.length];
        this.meleeComboStep = (this.meleeComboStep + 1) % 3;
        this.meleeAnimTimer = this.meleeAnimDuration;
        this.meleeAnimSparkFired = false;
        if (this.physics.grounded && this.physics.speed < 12) {
          const fwdX = Math.sin(this.physics.facingYaw);
          const fwdZ = Math.cos(this.physics.facingYaw);
          const lungeBoost = this.meleeAnimKind === 'kick' ? 4.4 : 3.2;
          const nextSpeed = Math.min(13.5, Math.max(this.physics.speed + lungeBoost * 0.65, 5.8));
          this.physics.velocity.x = fwdX * nextSpeed;
          this.physics.velocity.z = fwdZ * nextSpeed;
        }
      }
      const input: InputState = {
        forward: this.keys.has('KeyW') || this.keys.has('ArrowUp'),
        backward: this.keys.has('KeyS') || this.keys.has('ArrowDown'),
        left: this.keys.has('KeyA') || (this.currentIn2D && this.keys.has('ArrowLeft')),
        right: this.keys.has('KeyD') || (this.currentIn2D && this.keys.has('ArrowRight')),
        analogX: this.touchAnalogX,
        analogY: this.touchAnalogY,
        jumpPressed: this.queuedJump,
        jumpHeld: this.keys.has('Space') || this.touchJumpHeld,
        boostHeld: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBoostHeld,
        boostPressed: this.queuedBoost,
        attackPressed: this.queuedAttack,
        cyloopHeld: this.keys.has('KeyE') || this.keys.has('KeyC') || this.touchCyloopHeld,
        stompPressed: this.queuedStomp,
        abilityPressed: abilityTriggered,
        superPressed: false,
        interactPressed: this.queuedInteract,
      };
      this.queuedJump = false;
      this.queuedBoost = false;
      this.queuedAttack = false;
      this.queuedStomp = false;

      if (this.updatePlayerDeath(dt)) {
        this.updateScatteredRings(dt);
        this.updateWorldBoss(dt, false, false);
        this.updateCamera(dt);
      } else {
        const activeVerts = this.activeCyberStage ? this.activeCyberStage.verticalSurfaces : this.world.verticalSurfaces;
        const activeSolids = this.activeCyberStage ? this.activeCyberStage.solidColliders : this.world.solidColliders;
        const activeRails = this.activeCyberStage ? this.activeCyberStage.grindRails : this.world.grindRails;
        const activeEnemies = this.activeCyberStage ? this.activeCyberStage.enemies : this.world.enemies;

        this.physics.update(
          dt,
          input,
          this.cameraYaw,
          activeVerts,
          activeSolids,
          activeRails,
          activeEnemies,
          this.handleCyloop,
          this.handleBoostTrigger,
          this.handleHomingImpact
        );

        if (this.comboTimer > 0) {
          this.comboTimer -= dt;
          if (this.comboTimer <= 0) this.comboCount = 0;
        }

        const p = this.physics;
        const boostingNow = p.isBoosting || p.airBoostTimer > 0 || p.speed > 34;
        const targetBoost = boostingNow
          ? THREE.MathUtils.clamp((p.speed - 24) / 26 + (p.isBoosting || p.airBoostTimer > 0 ? 0.45 : 0), 0.32, 1)
          : 0;
        this.boostIntensity = THREE.MathUtils.lerp(this.boostIntensity, targetBoost, Math.min(1, dt * 11));
        soundEngine.setHypersonicState(this.boostIntensity);

        const inter = this.updateInteractionsAndWorld(dt);
        interactPrompt = inter.interactPrompt;
        this.updateScatteredRings(dt);
        this.updateWorldEvents(dt, attackThisFrame);
        this.updateWorldBoss(dt, attackThisFrame, abilityTriggered);
        this.updateSkyBrawl(dt, attackThisFrame, abilityTriggered);
        this.updateHeroVisualsAndTrails(dt);
        // Classic Sonic invulnerability flicker after ring scatter or respawn
        if (p.invulnTimer > 0 && !this.playerDeathState?.active) {
          this.hero.root.visible = Math.floor(p.invulnTimer * 18) % 2 === 0;
        } else {
          this.hero.root.visible = true;
        }
        this.updateCamera(dt);

        if (this.multiplayerActive) {
          const meleeActive = this.meleeAnimTimer > 0;
          const remoteAbilityActive = meleeActive || p.abilityActive || p.parryTimer > 0 || p.abilityBurstTimer > 0;
          const remoteAbilityKind = meleeActive
            ? this.meleeAnimKind
            : p.parryTimer > 0
            ? this.activeCharacterId === 'sage'
              ? 'aegis'
              : 'parry'
            : p.abilityBurstTimer > 0
            ? this.activeCharacterId === 'shadow'
              ? 'chaos'
              : this.activeCharacterId === 'silver'
              ? 'psycho'
              : this.activeCharacterId === 'blaze'
              ? 'flame'
              : 'wave'
            : p.abilityActive
            ? this.activeCharacterId === 'tails'
              ? 'flight'
              : this.activeCharacterId === 'knuckles'
              ? 'glide'
              : 'hover'
            : '';
          this.mpClient.sendState({
            x: p.position.x,
            y: p.position.y,
            z: p.position.z,
            yaw: p.facingYaw,
            vx: p.velocity.x,
            vy: p.velocity.y,
            vz: p.velocity.z,
            speed: p.speed,
            movementState: p.movementState,
            isBoosting: p.isBoosting || p.airBoostTimer > 0,
            isSuperForm: p.isSuperForm,
            abilityActive: remoteAbilityActive,
            abilityKind: remoteAbilityKind,
            brawlHp: this.skyBrawlHp,
            inSkyArena: this.isPointInSkyArena(p.position),
            inCyberRace: Boolean(this.activeCyberStage && this.cyberRaceState.status === 'racing'),
          });
        }
      }
    } else if (this.previewLobbyMode) {
      this.boostIntensity = THREE.MathUtils.lerp(this.boostIntensity, 0, Math.min(1, dt * 10));
      soundEngine.setHypersonicState(0);
      const breath = Math.sin(this.elapsed * 2.4);
      this.hero.bodyGroup.position.y =
        (this.activeCharacterId === 'tails' ? 0.92 : 1.03) + breath * 0.018;
      this.hero.headGroup.rotation.y = Math.sin(this.elapsed * 0.9) * 0.14;
      // Relaxed confident hero preview stance showing seamless arms, elbows & plush gloves
      this.hero.leftArm.rotation.set(0.08 + breath * 0.02, 0, -0.22);
      this.hero.rightArm.rotation.set(0.08 - breath * 0.02, 0, 0.22);
      this.hero.leftForearm.rotation.set(-0.34, 0, 0);
      this.hero.rightForearm.rotation.set(-0.34, 0, 0);
      this.hero.leftLeg.rotation.set(-0.04, 0, -0.06);
      this.hero.rightLeg.rotation.set(0.04, 0, 0.06);
      this.hero.leftShin.rotation.set(0.06, 0, 0);
      this.hero.rightShin.rotation.set(0.06, 0, 0);
      const previewTurnRate = dt > 0.0001 ? (this.previewYaw - this.prevPreviewYaw) / dt : 0;
      this.prevPreviewYaw = this.previewYaw;
      this.hero.updatePhysics(dt, 0, breath * 0.4, previewTurnRate * 1.4, true, this.elapsed, false);
      if (this.hero.twinTails) {
        if (this.activeCharacterId === 'tails') {
          this.hero.twinTails.rotation.z += dt * 4.5;
        } else {
          this.hero.twinTails.rotation.y = Math.sin(this.elapsed * 3.0) * 0.25;
        }
      }
      if (this.hero.runeRings) {
        this.hero.runeRings[0].rotation.z += dt * 2.2;
        if (this.hero.runeRings[1]) this.hero.runeRings[1].rotation.x -= dt * 1.6;
      }

      const hp = this.hero.root.position;
      const dist = 3.65;
      const camAng = Math.PI + this.previewYaw;
      this.camera.position.set(
        hp.x + Math.sin(camAng) * dist,
        hp.y + 1.48,
        hp.z + Math.cos(camAng) * dist
      );
      // Offset look target along camera-right on desktop so hero sits centered in the open left showcase beside the right drawer
      const isNarrow = this.renderer.domElement.clientWidth < 768;
      const shift = isNarrow ? 0 : 0.86;
      const rightX = Math.cos(camAng) * shift;
      const rightZ = -Math.sin(camAng) * shift;
      this.camera.lookAt(hp.x + rightX, hp.y + (isNarrow ? 0.55 : 1.12), hp.z + rightZ);
    } else if (!this.comicActive) {
      this.boostIntensity = THREE.MathUtils.lerp(this.boostIntensity, 0, Math.min(1, dt * 10));
      soundEngine.setHypersonicState(0);
      if (this.isTitleMusic) {
        // Live scenic hero + Kronos vista framing behind the airy Title Menu
        this.updateHeroVisualsAndTrails(dt);
        const angle = 0.36 + Math.sin(this.elapsed * 0.14) * 0.12;
        const hp = this.physics.position;
        const isPortrait = this.camera.aspect < 1.0;
        const dist = isPortrait ? 6.8 : 5.4;
        const cx = hp.x + Math.sin(angle) * dist;
        const cz = hp.z - Math.cos(angle) * dist;
        this.camera.position.set(cx, hp.y + (isPortrait ? 2.1 : 1.92), cz);
        // Orient Sonic in a confident 3/4 stance facing toward the camera
        const faceYaw = Math.atan2(cx - hp.x, cz - hp.z) - 0.36;
        this.hero.root.rotation.set(0, faceYaw, 0);
        // Camera right vector is roughly (-cos(angle), 0, -sin(angle)); looking in (+cos, 0, +sin) places Sonic cleanly in the right third
        const sideShift = isPortrait ? 0.12 : 1.55;
        this.camera.lookAt(
          hp.x + Math.cos(angle) * sideShift,
          hp.y + (isPortrait ? -0.15 : 1.18),
          hp.z + Math.sin(angle) * sideShift + 0.6
        );
      } else if (this.photoMode) {
        // Free Photo Mode camera orbiting around target with WASD/Q/E pan, FOV, and Dutch roll
        if (this.photoKeys.has('ArrowLeft')) this.photoYaw += 1.65 * dt;
        if (this.photoKeys.has('ArrowRight')) this.photoYaw -= 1.65 * dt;
        if (this.photoKeys.has('ArrowUp')) this.photoPitch = THREE.MathUtils.clamp(this.photoPitch + 1.2 * dt, -0.45, 1.3);
        if (this.photoKeys.has('ArrowDown')) this.photoPitch = THREE.MathUtils.clamp(this.photoPitch - 1.2 * dt, -0.45, 1.3);

        const panSpeed = 10 * dt;
        const fwdX = -Math.sin(this.photoYaw);
        const fwdZ = -Math.cos(this.photoYaw);
        const rightX = Math.cos(this.photoYaw);
        const rightZ = -Math.sin(this.photoYaw);
        if (this.photoKeys.has('KeyW')) {
          this.photoTarget.x += fwdX * panSpeed;
          this.photoTarget.z += fwdZ * panSpeed;
        }
        if (this.photoKeys.has('KeyS')) {
          this.photoTarget.x -= fwdX * panSpeed;
          this.photoTarget.z -= fwdZ * panSpeed;
        }
        if (this.photoKeys.has('KeyA')) {
          this.photoTarget.x -= rightX * panSpeed;
          this.photoTarget.z -= rightZ * panSpeed;
        }
        if (this.photoKeys.has('KeyD')) {
          this.photoTarget.x += rightX * panSpeed;
          this.photoTarget.z += rightZ * panSpeed;
        }
        if (this.photoKeys.has('KeyE') || this.photoKeys.has('Space')) {
          this.photoPanY = THREE.MathUtils.clamp(this.photoPanY + 5 * dt, -2, 6);
        }
        if (this.photoKeys.has('KeyQ') || this.photoKeys.has('ControlLeft')) {
          this.photoPanY = THREE.MathUtils.clamp(this.photoPanY - 5 * dt, -2, 6);
        }

        if (Math.abs(this.camera.fov - this.photoFov) > 0.05) {
          this.camera.fov = this.photoFov;
          this.camera.updateProjectionMatrix();
        }
        const tx = this.photoTarget.x;
        const ty = this.photoTarget.y + this.photoPanY;
        const tz = this.photoTarget.z;
        const horizDist = Math.cos(this.photoPitch) * this.photoDist;
        const vertDist = Math.sin(this.photoPitch) * this.photoDist;
        let cx = tx + Math.sin(this.photoYaw) * horizDist;
        let cy = ty + vertDist;
        let cz = tz + Math.cos(this.photoYaw) * horizDist;
        if (!this.activeCyberStage) {
          const camGround = this.sampleWorldGroundHeight(cx, cz, this.physics.position.y) + 0.45;
          if (cy < camGround) cy = camGround;
        }
        this.camera.position.set(cx, cy, cz);
        this.camera.lookAt(tx, ty, tz);
        if (Math.abs(this.photoRoll) > 0.05) {
          this.camera.rotateZ(THREE.MathUtils.degToRad(this.photoRoll));
        }
      } else {
        // Gentle scenic orbit on Pause screen
        const angle = this.elapsed * 0.14;
        this.camera.position.set(
          this.physics.position.x + Math.sin(angle) * 14,
          this.physics.position.y + 6.5,
          this.physics.position.z + Math.cos(angle) * 14
        );
        this.camera.lookAt(this.physics.position.x, this.physics.position.y + 2, this.physics.position.z - 12);
      }
    }

    if (this.multiplayerActive) {
      this.updateRemotePlayers(dt);
    }

    // Center Sky Dome & subtle volumetric RTX sun shafts on camera
    if (this.skyDome) {
      this.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);
    }
    if (this.rtxRaysGroup && this.rtxRaysGroup.visible) {
      this.rtxRaysGroup.position.set(
        this.camera.position.x,
        this.camera.position.y + 18,
        this.camera.position.z
      );
    }

    // Adaptive HD Web Audio Soundtrack Selection
    const titan = this.getTitanEnemy();
    const nearTitan = Boolean(
      !this.activeCyberStage && titan && titan.alive && titan.position.distanceTo(this.physics.position) < 68
    );
    const speedIntensity = THREE.MathUtils.clamp(this.physics.speed / 44, 0.12, 1.0);
    if (this.isTitleMusic) {
      soundEngine.setMusicMode('title', 0.3);
    } else if (this.cutsceneActive) {
      if (this.cutsceneToAresCity && this.cutsceneElapsed >= 12.4) {
        soundEngine.setMusicMode('titan', 0.92);
      } else {
        soundEngine.setMusicMode('kronos', this.cutsceneToAresCity ? 0.78 : 0.48);
      }
    } else if (this.activeCyberStage) {
      soundEngine.setMusicMode(
        'cyberspace',
        this.paused ? 0.35 : Math.max(0.55, speedIntensity),
        this.activeCyberStage.meta.id
      );
    } else if (this.physics.isSuperForm) {
      soundEngine.setMusicMode('super', 1.0);
    } else if (nearTitan) {
      soundEngine.setMusicMode('titan', this.paused ? 0.45 : 0.92);
    } else {
      const musicZone =
        this.currentWorldZone === 'ares_city' ||
        (this.currentWorldZone === 'combined' && this.physics.position.z < -1375)
          ? 'ares'
          : 'kronos';
      soundEngine.setMusicMode(musicZone, this.paused ? 0.18 : speedIntensity);
    }

    if (this.activeCyberStage) {
      this.activeCyberStage.updateVisuals(this.elapsed, dt);
    } else {
      const focusPos =
        this.cutsceneActive && this.cutsceneToAresCity && this.cutsceneElapsed < 17.5
          ? _tornadoPos
          : this.physics.position;
      this.world.updateWorldVisuals(
        this.elapsed,
        dt,
        focusPos,
        this.weatherBlend.wind,
        this.camera.position,
        this.getQualityScale()
      );
    }

    // Emit HUD snapshot dynamically (15Hz on mobile, 28Hz on desktop, ~4.5Hz while paused)
    const hudInterval = this.paused ? 0.22 : this.isMobile ? 0.066 : 0.035;
    this.hudTimer += dt;
    if (this.hudTimer >= hudInterval) {
      this.hudTimer = 0;
      this.emitHud(interactPrompt);
    }

    const useComposer =
      !this.isSoftwareGl &&
      Boolean(this.composer) &&
      Boolean(this.bloomPass?.enabled || this.smaaPass?.enabled || this.fxaaPass?.enabled);
    if (useComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private buildWorldQuests(): WorldQuestProgress[] {
    const raceCurrent = this.raceCompleted ? 8 : this.raceActive ? this.raceGateIdx : 0;
    return [
      {
        id: 'quest_speed_race',
        kind: 'race',
        title: 'Скоростные врата Запада',
        description: 'Пройди 8 ворот на время (старт к западу от лагеря)',
        current: raceCurrent,
        target: this.world.speedGates.length || 8,
        completed: this.raceCompleted,
        reward: '+50 Колец',
      },
      {
        id: 'quest_lost_koco',
        kind: 'koco',
        title: 'Спасение духов Коко',
        description: 'Найди потерявшихся Коко под зелёными лучами',
        current: this.rescuedKocos,
        target: this.world.lostKocos.length || 6,
        completed: this.rescuedKocos >= (this.world.lostKocos.length || 6),
        reward: '+60 Колец',
      },
      {
        id: 'quest_cyloop_obelisks',
        kind: 'cyloop',
        title: 'Резонанс Обелисков',
        description: 'Очерти Циклопом [E] 4 древних каменных обелиска',
        current: this.activatedObelisks,
        target: this.world.cyloopObelisks.length || 4,
        completed: this.activatedObelisks >= (this.world.cyloopObelisks.length || 4),
        reward: '+50 Колец',
      },
      {
        id: 'quest_guardian_patrol',
        kind: 'patrol',
        title: 'Зачистка патрулей',
        description: 'Уничтожь 5 патрульных механизмов вокруг руин',
        current: this.defeatedPatrolSet.size,
        target: this.world.patrolEnemyIds.length || 5,
        completed: this.defeatedPatrolSet.size >= (this.world.patrolEnemyIds.length || 5),
        reward: '+40 Колец',
      },
    ];
  }

  private emitHud(interactPrompt: string | null): void {
    const p = this.physics;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    let homingScreenPos = { x: 0, y: 0, visible: false, label: '' };
    if (p.homingTarget) {
      _projVec.copy(p.homingTarget.pos).project(this.camera);
      if (_projVec.z < 1) {
        homingScreenPos = {
          x: (_projVec.x * 0.5 + 0.5) * w,
          y: (-_projVec.y * 0.5 + 0.5) * h,
          visible: true,
          label: p.homingTarget.label,
        };
      }
    }

    const titan = this.getTitanEnemy();
    const bossActive = Boolean(!this.activeCyberStage && titan && titan.alive && titan.position.distanceTo(p.position) < 65);
    const ch = this.chapters[this.chapterIndex] || this.chapters[0];
    const cyber = this.activeCyberStage;
    const redCollected = cyber ? cyber.redRings.filter((r) => r.collected).length : 0;

    this.onHudUpdate({
      speedKmh: Math.round(p.speed * 5.2),
      maxSpeedKmh: p.isSuperForm ? 320 : 250,
      rings: this.rings,
      boostEnergy: Math.round((p.boostEnergy / Math.max(1, p.maxBoostEnergy)) * 100),
      hp: this.hp,
      maxHp: this.maxHp,
      emeralds: this.emeralds,
      totalEmeralds: 7,
      emeraldMissions: this.emeraldMissions.map((m) => ({ ...m })),
      worldQuests: this.buildWorldQuests(),
      activeRace: this.raceActive
        ? {
            title: 'Скоростные врата Запада',
            checkpoint: this.raceGateIdx,
            total: this.world.speedGates.length || 8,
            timeLeft: Math.max(0, this.raceTimeLeft),
          }
        : null,
      memoryTokens: this.memoryTokens,
      totalTokens: 8,
      movementState: p.movementState,
      isBoosting: p.isBoosting || p.airBoostTimer > 0,
      isWallRunning: p.movementState === 'wall_run',
      isGrinding: p.movementState === 'rail_grind',
      isSuperForm: p.isSuperForm,
      canTransformSuper: !p.isSuperForm,
      hasHomingTarget: Boolean(p.homingTarget),
      homingScreenPos,
      interactPrompt,
      chapterIndex: this.chapterIndex,
      chapterTitle: ch.title,
      chapterObjective: ch.objective,
      bossActive,
      bossName:
        this.currentWorldZone === 'ares_city' ||
        (this.currentWorldZone === 'combined' && (titan?.position.z ?? 0) < ARES_COMBINED_OFFSET_Z * 0.5)
          ? titan && titan.hp < 250
            ? 'КОЛОСС «ВИВЕРН» · ФАЗА II (ЯРОСТЬ)'
            : 'КОЛОСС «ВИВЕРН» — КРЫЛАТЫЙ ТИТАН АРЕСА'
          : titan && titan.hp < 250
          ? 'КОЛОСС «ГИГАНТО» · ФАЗА II (ЯРОСТЬ)'
          : 'КОЛОСС «ГИГАНТО» — ТИТАН РУБЕЖА',
      bossHp: titan ? Math.max(0, titan.hp) : 0,
      bossMaxHp: titan ? titan.maxHp : 500,
      bossShielded: Boolean(titan && titan.shielded),
      bossPhase: titan && titan.hp < 250 ? 2 : 1,
      bossAttackState: titan ? (titan.attackState || 'idle') : 'idle',
      superFlightActive: p.isSuperForm,
      comboCount: this.comboCount,
      cyloopReady: p.grounded,
      playerPos: { x: p.position.x, y: p.position.y, z: p.position.z },
      playerYaw: p.facingYaw,
      biomeName: cyber
        ? `Кибер ${cyber.meta.code}`
        : this.isPointInSkyArena(p.position)
        ? 'Небесный Колизей (148м)'
        : getBiomeName(p.position.x, p.position.z, this.currentWorldZone),
      weather: this.weather,
      fps: this.currentFps,
      score: this.score,
      isInWater: p.inWater,
      waterBreath: this.waterBreath,
      maxWaterBreath: this.maxWaterBreath,
      boostIntensity: this.boostIntensity,
      characterId: this.activeCharacterId,
      abilityStamina: Math.round(p.abilityStamina),
      abilityMaxStamina: p.abilityMaxStamina,
      abilityFatigued: p.abilityFatigued,
      abilityActive: p.abilityActive,
      parryActive: p.parryTimer > 0,
      abilityCooldown: Number(p.abilityCooldown.toFixed(1)),
      abilityLabel: getCharacterAbilityMeta(this.activeCharacterId).label,
      abilityHint: getCharacterAbilityMeta(this.activeCharacterId).airHint,
      sageComm: this.sageComm,
      minimapMarkers: this.buildMinimapMarkers(),
      worldEvents: this.activeWorldEvents.map((ev) => ({
        id: ev.id,
        kind: ev.kind,
        title: ev.title,
        description: ev.description,
        x: ev.center.x,
        y: ev.center.y,
        z: ev.center.z,
        timeLeft: Math.max(0, Math.round(ev.timeLeft)),
        progress: ev.progress,
        target: ev.target,
        completed: ev.completed,
        rewardLabel: ev.rewardLabel,
      })),
      worldBoss: (() => {
        const b =
          this.worldBossSync && this.worldBossSync.alive
            ? this.worldBossSync
            : performance.now() < this.lastWinnerBannerUntil
            ? this.lastWinnerBannerBoss
            : null;
        if (!b) return null;
        const gy = this.sampleWorldGroundHeight(b.x, b.z);
        return {
          id: b.id,
          archetypeId: b.archetypeId,
          name: b.name,
          title: b.title,
          spotLabel: b.spotLabel,
          x: b.x,
          y: gy,
          z: b.z,
          hp: Math.round(b.hp),
          maxHp: b.maxHp,
          alive: b.alive,
          rewardSummary: b.rewardSummary,
          lastHitterName: b.lastHitterName,
          winnerId: b.winnerId,
          winnerName: b.winnerName,
          distance: Math.round(Math.hypot(p.position.x - b.x, p.position.z - b.z)),
          attackState: this.worldBossAttackState,
        };
      })(),
      playerDeath: this.playerDeathState?.active
        ? {
            active: true,
            reason: this.playerDeathState.reason,
            countdown: Math.max(0, this.playerDeathState.timer),
          }
        : null,
      skyBrawl: {
        active: this.isPointInSkyArena(p.position),
        mode: this.skyBrawlBots.length > 0 ? 'bot' : this.skyBrawlMode,
        roundTimeLeft: Math.round(this.skyBrawlRoundTime),
        selfHp: Math.round(this.skyBrawlHp),
        selfMaxHp: this.skyBrawlMaxHp,
        kills: this.skyBrawlKills,
        deaths: this.skyBrawlDeaths,
        botsRemaining: this.skyBrawlBots.length,
        leaderboard: [
          {
            id: this.mpSelfId || 'self',
            name: this.activeCustom.playerName || 'Вы',
            characterId: this.activeCharacterId,
            kills: this.mpSelfId ? (this.skyBrawlKillsMap[this.mpSelfId] ?? this.skyBrawlKills) : this.skyBrawlKills,
            hp: Math.round(this.skyBrawlHp),
          },
          ...Array.from(this.remotePlayers.values())
            .filter((rp) => rp.inSkyArena)
            .map((rp) => ({
              id: rp.id,
              name: rp.custom.playerName,
              characterId: rp.characterId,
              kills: this.skyBrawlKillsMap[rp.id] ?? 0,
              hp: Math.round(rp.brawlHp),
            })),
          ...this.skyBrawlBots.map((b) => ({
            id: b.id,
            name: b.name,
            characterId: b.characterId,
            kills: 0,
            hp: Math.max(0, Math.round(b.hp)),
          })),
        ].sort((a, b) => b.kills - a.kills),
        lastKoText:
          this.skyBrawlLastKoText && performance.now() < this.skyBrawlLastKoUntil
            ? this.skyBrawlLastKoText
            : null,
      },
      cyberRace: this.cyberRaceState,
      cyberStage: cyber
        ? (() => {
            const startZ = cyber.startPos.z;
            const goalZ = cyber.goalPos.z;
            const totalSpan = Math.max(1, Math.abs(startZ - goalZ));
            const rawProgress = (startZ - p.position.z) / totalSpan;
            const progressPct = Math.round(Math.max(0, Math.min(100, rawProgress * 100)));
            const remainingDist = Math.max(0, Math.round(p.position.z - goalZ));
            const paceRank: 'S' | 'A' | 'B' | 'C' =
              this.cyberTimer <= cyber.meta.sRankTime && redCollected >= cyber.meta.sRankMinRedRings
                ? 'S'
                : this.cyberTimer <= cyber.meta.aRankTime
                ? 'A'
                : this.cyberTimer <= cyber.meta.bRankTime
                ? 'B'
                : 'C';
            return {
              id: cyber.meta.id,
              code: cyber.meta.code,
              title: cyber.meta.title,
              projection: cyber.meta.projection,
              in2DMode: this.currentIn2D,
              time: this.cyberTimer,
              sRankTime: cyber.meta.sRankTime,
              aRankTime: cyber.meta.aRankTime,
              bRankTime: cyber.meta.bRankTime,
              sRankMinRedRings: cyber.meta.sRankMinRedRings,
              redRings: redCollected,
              totalRedRings: cyber.redRings.length,
              progressPct,
              remainingDist,
              paceRank,
            };
          })()
        : null,
      multiplayer: {
        active: this.multiplayerActive,
        connected: this.mpConnected,
        roomId: this.mpRoomId,
        selfId: this.mpSelfId,
        characterId: this.activeCharacterId,
        players: Array.from(this.remotePlayers.values()).map((rp) => {
          const zVal = rp.currentPos.z;
          const zone: 'kronos' | 'bridge' | 'ares_city' | 'sky_arena' = rp.inSkyArena
            ? 'sky_arena'
            : zVal < -1750
            ? 'ares_city'
            : zVal < -860
            ? 'bridge'
            : 'kronos';
          return {
            id: rp.id,
            name: rp.custom.playerName,
            characterId: rp.characterId,
            x: rp.currentPos.x,
            y: rp.currentPos.y,
            z: rp.currentPos.z,
            primaryColor: rp.custom.primaryColor,
            zone,
            brawlHp: rp.brawlHp,
          };
        }),
        chat: this.mpChatLog,
      },
    });
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
    ) {
      return;
    }
    soundEngine.init();
    if (this.photoMode) {
      this.photoKeys.add(e.code);
      return;
    }
    if (this.cutsceneActive || this.paused) {
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
    }
    if (!this.keys.has(e.code)) {
      if (e.code === 'Space') this.queuedJump = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.queuedBoost = true;
      if (e.code === 'KeyF') this.queuedAttack = true;
      if (e.code === 'ControlLeft') this.queuedStomp = true;
      if (e.code === 'KeyQ') this.queuedAbility = true;
      if (e.code === 'KeyG') this.queuedInteract = true;
      if (e.code === 'KeyT') this.queuedSuper = true;
      if (e.code === 'KeyV' && !this.activeCyberStage) {
        this.cycleWeather();
      }
      if (e.code === 'KeyR' && this.activeCyberStage) {
        this.restartCyberStage();
      }
    }
    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    this.photoKeys.delete(e.code);
  };

  private tryAcquirePointerLock(): void {
    if (this.pointerLocked || document.pointerLockElement === this.renderer.domElement) return;
    const now = performance.now();
    if (now - this.lastPointerLockExitAt < 1400) return;
    try {
      const result = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          this.lastPointerLockExitAt = performance.now();
        });
      }
    } catch {
      this.lastPointerLockExitAt = performance.now();
    }
  }

  private onMouseDown = (e: MouseEvent) => {
    if (this.photoMode && e.target === this.renderer.domElement) {
      this.photoDragging = true;
      this.photoLastPointerX = e.clientX;
      this.photoLastPointerY = e.clientY;
      return;
    }
    if (this.paused) return;
    soundEngine.init();
    if (e.target === this.renderer.domElement) {
      if (e.button === 0) {
        this.queuedAttack = true;
        this.tryAcquirePointerLock();
      } else if (e.button === 2) {
        this.queuedBoost = true;
        this.isDraggingCam = true;
      }
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 2) this.isDraggingCam = false;
    this.photoDragging = false;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.photoMode && this.photoDragging) {
      const dx = e.clientX - this.photoLastPointerX;
      const dy = e.clientY - this.photoLastPointerY;
      this.photoLastPointerX = e.clientX;
      this.photoLastPointerY = e.clientY;
      this.photoYaw -= dx * 0.0052;
      this.photoPitch = THREE.MathUtils.clamp(this.photoPitch + dy * 0.0044, -0.45, 1.3);
      return;
    }
    if (this.paused) return;
    if (this.pointerLocked || this.isDraggingCam) {
      this.cameraYaw -= e.movementX * 0.0028;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + e.movementY * 0.0022, -0.15, 1.05);
    }
  };

  private onPhotoTouchStart = (e: TouchEvent) => {
    if (!this.photoMode) return;
    if (e.touches.length === 1) {
      this.photoDragging = true;
      this.photoLastPointerX = e.touches[0].clientX;
      this.photoLastPointerY = e.touches[0].clientY;
      this.photoPinchDist = 0;
    } else if (e.touches.length === 2) {
      this.photoDragging = false;
      this.photoPinchDist = Math.hypot(
        e.touches[1].clientX - e.touches[0].clientX,
        e.touches[1].clientY - e.touches[0].clientY
      );
    }
  };

  private onPhotoTouchMove = (e: TouchEvent) => {
    if (!this.photoMode) return;
    e.preventDefault();
    if (e.touches.length === 1 && this.photoDragging) {
      const dx = e.touches[0].clientX - this.photoLastPointerX;
      const dy = e.touches[0].clientY - this.photoLastPointerY;
      this.photoLastPointerX = e.touches[0].clientX;
      this.photoLastPointerY = e.touches[0].clientY;
      this.photoYaw -= dx * 0.0062;
      this.photoPitch = THREE.MathUtils.clamp(this.photoPitch + dy * 0.0052, -0.45, 1.3);
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[1].clientX - e.touches[0].clientX,
        e.touches[1].clientY - e.touches[0].clientY
      );
      if (this.photoPinchDist > 0) {
        const delta = this.photoPinchDist - dist;
        this.photoDist = THREE.MathUtils.clamp(this.photoDist + delta * 0.035, 2.8, 26);
        this.photoDistCallback?.(this.photoDist);
      }
      this.photoPinchDist = dist;
    }
  };

  private onPhotoTouchEnd = () => {
    this.photoDragging = false;
    this.photoPinchDist = 0;
  };

  private onPointerLockChange = () => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    if (this.pointerLocked && !locked) {
      this.lastPointerLockExitAt = performance.now();
    }
    this.pointerLocked = locked;
  };

  private onPointerLockError = () => {
    this.lastPointerLockExitAt = performance.now();
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
  };

  public setTouchAnalog(x: number, y: number): void {
    this.touchAnalogX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchAnalogY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setTouchButton(
    action: 'jump' | 'boost' | 'attack' | 'cyloop' | 'stomp' | 'ability' | 'interact' | 'super',
    pressed: boolean
  ): void {
    soundEngine.init();
    if (action === 'jump') {
      if (pressed && !this.touchJumpHeld) this.queuedJump = true;
      this.touchJumpHeld = pressed;
    } else if (action === 'boost') {
      if (pressed && !this.touchBoostHeld) this.queuedBoost = true;
      this.touchBoostHeld = pressed;
    } else if (action === 'cyloop') {
      this.touchCyloopHeld = pressed;
    } else if (action === 'attack' && pressed) {
      this.queuedAttack = true;
    } else if (action === 'stomp' && pressed) {
      this.queuedStomp = true;
    } else if (action === 'ability' && pressed) {
      this.queuedAbility = true;
    } else if (action === 'interact' && pressed) {
      this.queuedInteract = true;
    } else if (action === 'super' && pressed) {
      this.queuedSuper = true;
    }
  }

  public rotateCameraByDelta(dx: number, dy: number): void {
    if (this.paused) return;
    this.cameraYaw -= dx * 0.0055;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.0042, -0.15, 1.05);
  }

  private onWheel = (e: WheelEvent) => {
    if (this.photoMode) {
      this.photoDist = THREE.MathUtils.clamp(this.photoDist + e.deltaY * 0.008, 2.8, 26);
      this.photoDistCallback?.(this.photoDist);
      return;
    }
    this.cameraDist = THREE.MathUtils.clamp(this.cameraDist + e.deltaY * 0.006, 5.5, 18);
  };

  private onResize = () => {
    if (this.disposed || this.recordingActive) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const dpr = this.renderer.getPixelRatio();
    const rw = Math.max(1, Math.floor(w * dpr));
    const rh = Math.max(1, Math.floor(h * dpr));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      const bw = this.isMobile ? Math.max(1, Math.floor(w * 0.5)) : w;
      const bh = this.isMobile ? Math.max(1, Math.floor(h * 0.5)) : h;
      this.bloomPass.resolution.set(bw, bh);
    }
    if (this.smaaPass) {
      this.smaaPass.setSize(rw, rh);
    }
    if (this.fxaaPass) {
      this.fxaaPass.material.uniforms['resolution'].value.set(1 / rw, 1 / rh);
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
    this.renderer.domElement.addEventListener('touchstart', this.onPhotoTouchStart, { passive: true });
    this.renderer.domElement.addEventListener('touchmove', this.onPhotoTouchMove, { passive: false });
    this.renderer.domElement.addEventListener('touchend', this.onPhotoTouchEnd, { passive: true });
    this.renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('resize', this.onResize);
  }

  public dispose(): void {
    this.disposed = true;
    this.lastTime = 0;
    this.stopComicStory();
    this.stopGameplayRecording();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.mpClient?.disconnect(false);
    this.clearSkyBrawlBots();
    this.clearWorldEvents();
    this.clearAllRemotePlayers();

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('touchstart', this.onPhotoTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.onPhotoTouchMove);
    this.unloadClassicGreenHillBackdrop();
    this.renderer.domElement.removeEventListener('touchend', this.onPhotoTouchEnd);
    window.removeEventListener('resize', this.onResize);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });
    if (this.oceanDepthTex) {
      this.oceanDepthTex.dispose();
      this.oceanDepthTex = null;
    }
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  private updateOceanDepthMap(zone: 'kronos' | 'ares_city' | 'combined'): void {
    if (!this.oceanMat?.uniforms?.uDepthMap) return;
    const size = this.compactMode ? 128 : 256;
    const minX = -1280;
    const maxX = 1280;
    const minZ = zone === 'combined' ? ARES_COMBINED_OFFSET_Z - 1280 : -1280;
    const maxZ = 1280;
    const data = new Uint8Array(size * size * 4);
    const waterY = -0.35;
    const maxDepth = 22.0;

    for (let row = 0; row < size; row++) {
      const z = minZ + (row / (size - 1)) * (maxZ - minZ);
      for (let col = 0; col < size; col++) {
        const x = minX + (col / (size - 1)) * (maxX - minX);
        let h: number;
        if (zone === 'ares_city') {
          h = aresGroundHeightAt(x, z);
        } else if (zone === 'combined') {
          h =
            z >= ARES_COMBINED_OFFSET_Z * 0.5
              ? groundHeightAt(x, z)
              : aresGroundHeightAt(x, z - ARES_COMBINED_OFFSET_Z);
        } else {
          h = groundHeightAt(x, z);
        }
        const depth = Math.max(0, Math.min(maxDepth, waterY - h));
        const byte = Math.round((depth / maxDepth) * 255);
        const idx = (row * size + col) * 4;
        data[idx] = byte;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 255;
      }
    }

    const prev = this.oceanDepthTex;
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    this.oceanDepthTex = tex;
    this.oceanMat.uniforms.uDepthMap.value = tex;
    this.oceanMat.uniforms.uDepthBounds.value.set(minX, maxX, minZ, maxZ);
    this.oceanMat.uniforms.uHasDepthMap.value = 1.0;
    if (prev && prev !== tex) prev.dispose();
  }
}
