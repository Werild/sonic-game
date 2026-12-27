import * as THREE from 'three';

export type GraphicsQuality = 'extreme' | 'high' | 'medium' | 'low';
export type LegacyGraphicsQuality = GraphicsQuality | 'ultra4k' | 'performance';
export type AntiAliasingMode = 'off' | 'fxaa' | 'smaa';

export interface GraphicsSettings {
  quality: GraphicsQuality;
  rtxEnabled: boolean;
  aaMode: AntiAliasingMode;
}

export function normalizeGraphicsQuality(q?: string | null): GraphicsQuality {
  if (q === 'extreme' || q === 'ultra4k') return 'extreme';
  if (q === 'high') return 'high';
  if (q === 'medium') return 'medium';
  if (q === 'low' || q === 'performance') return 'low';
  return 'high';
}

export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'starfall';

export type GameScreen = 'title' | 'story_comic' | 'multiplayer_lobby' | 'cutscene' | 'playing' | 'paused' | 'victory';

export type PlayableCharacterId =
  | 'sonic'
  | 'shadow'
  | 'tails'
  | 'knuckles'
  | 'silver'
  | 'blaze'
  | 'sage';

export type HatAccessory =
  | 'none'
  | 'goggles'
  | 'visor'
  | 'crown'
  | 'headphones'
  | 'halo'
  | 'horns'
  | 'aura_crown';
export type BackGear =
  | 'none'
  | 'jetpack'
  | 'wings'
  | 'scarf'
  | 'chaos_cape'
  | 'twin_blades'
  | 'emerald_ring';

export type ShoeStyle =
  | 'classic'
  | 'soap'
  | 'cyber'
  | 'royal'
  | 'flame'
  | 'ice'
  | 'gold';

export interface CharacterCustomization {
  playerName: string;
  primaryColor: string;
  accentColor: string;
  auraColor: string;
  eyeColor: string;
  hat: HatAccessory;
  backGear: BackGear;
  shoeStyle?: ShoeStyle;
  scale: number;
}

export interface RemotePlayerStatePayload {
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

export interface RemotePlayerInfo {
  id: string;
  characterId: PlayableCharacterId;
  custom: CharacterCustomization;
  state: RemotePlayerStatePayload;
}

export interface MultiplayerChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  characterId: PlayableCharacterId;
  text: string;
  ts: number;
}

export interface CutsceneSnapshot {
  active: boolean;
  sceneTitle: string;
  locationLabel: string;
  speaker: string;
  subtitle: string;
  progress: number; // 0..1
}

export type MovementState =
  | 'idle'
  | 'run'
  | 'boost'
  | 'air'
  | 'air_boost'
  | 'wall_run'
  | 'rail_grind'
  | 'homing'
  | 'cyloop'
  | 'super';

export interface StoryChapter {
  id: number;
  title: string;
  objective: string;
  targetType: 'reach_monolith' | 'gather_emeralds' | 'awaken_super' | 'defeat_titan';
  completed: boolean;
}

export interface DialogueEntry {
  speaker: 'Соник' | 'Тейлз' | 'Сейдж' | 'Система';
  portrait: 'hero' | 'tails' | 'sage' | 'system';
  text: string;
}

export interface EmeraldMission {
  id: string;
  index: number; // 0..6
  name: string;
  emeraldColor: string;
  emeraldHex: number;
  emeraldName: string;
  objective: string;
  hint: string;
  completed: boolean;
  position: { x: number; y: number; z: number };
}

export interface WorldQuestProgress {
  id: string;
  kind: 'race' | 'koco' | 'patrol' | 'cyloop';
  title: string;
  description: string;
  current: number;
  target: number;
  completed: boolean;
  reward: string;
}

export type MinimapMarkerKind =
  | 'emerald'
  | 'portal'
  | 'npc'
  | 'titan'
  | 'world_boss'
  | 'arena'
  | 'event'
  | 'activity'
  | 'player'
  | 'bridge';

export interface MinimapMarker {
  id: string;
  kind: MinimapMarkerKind;
  x: number;
  z: number;
  label: string;
  color: string;
}

export type WorldEventKind =
  | 'meteor_shower'
  | 'drone_surge'
  | 'ring_blitz'
  | 'arena_bounty'
  | 'ares_capture'
  | 'west_kronos_trial'
  | 'east_kronos_hunt'
  | 'sw_kronos_blitz'
  | 'se_kronos_siege'
  | 'ares_neon_raid'
  | 'ares_core_hack'
  | 'ares_boss_rush'
  | 'bridge_express';

export type WorldBossArchetypeId = 'chrono_colossus' | 'neon_leviathan' | 'chaos_behemoth';

export interface WorldBossSnapshot {
  id: string;
  archetypeId: WorldBossArchetypeId;
  name: string;
  title: string;
  spotLabel: string;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  rewardSummary: string;
  lastHitterName?: string;
  winnerId?: string | null;
  winnerName?: string | null;
  distance?: number;
  attackState?: string;
}

export interface WorldEventSnapshot {
  id: string;
  kind: WorldEventKind;
  title: string;
  description: string;
  x: number;
  y: number;
  z: number;
  timeLeft: number;
  progress: number;
  target: number;
  completed: boolean;
  rewardLabel?: string;
}

export interface CyberRaceParticipant {
  id: string;
  name: string;
  characterId: PlayableCharacterId;
  ready: boolean;
  finishedTime: number | null;
}

export interface CyberRaceLobbyState {
  status: 'idle' | 'lobby' | 'countdown' | 'racing' | 'finished';
  stageId: string;
  stageCode: string;
  stageTitle: string;
  hostId: string | null;
  countdown: number;
  participants: CyberRaceParticipant[];
}

export interface SkyBrawlState {
  active: boolean;
  mode: 'pvp' | 'bot';
  roundTimeLeft: number;
  selfHp: number;
  selfMaxHp: number;
  kills: number;
  deaths: number;
  botsRemaining: number;
  leaderboard: Array<{
    id: string;
    name: string;
    characterId: PlayableCharacterId;
    kills: number;
    hp: number;
  }>;
  lastKoText: string | null;
}

export interface HudSnapshot {
  speedKmh: number;
  maxSpeedKmh: number;
  rings: number;
  boostEnergy: number; // 0..100
  hp: number;
  maxHp: number;
  emeralds: number; // 0..7
  totalEmeralds: number;
  emeraldMissions: EmeraldMission[];
  worldQuests: WorldQuestProgress[];
  activeRace: {
    title: string;
    checkpoint: number;
    total: number;
    timeLeft: number;
  } | null;
  memoryTokens: number; // 0..8
  totalTokens: number;
  movementState: MovementState;
  isBoosting: boolean;
  boostIntensity: number; // 0..1 hypersonic visual & audio intensity
  isWallRunning: boolean;
  isGrinding: boolean;
  isSuperForm: boolean;
  canTransformSuper: boolean;
  isInWater: boolean;
  waterBreath: number;
  maxWaterBreath: number;
  hasHomingTarget: boolean;
  homingScreenPos: { x: number; y: number; visible: boolean; label: string };
  interactPrompt: string | null;
  sageComm: {
    speaker: 'Сейдж' | 'Тейлз' | 'Соник';
    portrait: 'sage' | 'tails' | 'hero';
    text: string;
    tone?: 'warn' | 'info' | 'alert';
  } | null;
  chapterIndex: number;
  chapterTitle: string;
  chapterObjective: string;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossShielded: boolean;
  bossPhase: number;
  bossAttackState: string;
  superFlightActive: boolean;
  comboCount: number;
  cyloopReady: boolean;
  characterId: PlayableCharacterId;
  abilityStamina: number;
  abilityMaxStamina: number;
  abilityFatigued: boolean;
  abilityActive: boolean;
  parryActive: boolean;
  abilityCooldown: number;
  abilityLabel: string;
  abilityHint: string;
  playerPos: { x: number; y: number; z: number };
  playerYaw: number;
  biomeName: string;
  weather: WeatherType;
  fps: number;
  score: number;
  minimapMarkers: MinimapMarker[];
  worldEvents: WorldEventSnapshot[];
  worldBoss: WorldBossSnapshot | null;
  playerDeath: {
    active: boolean;
    reason: string;
    countdown: number;
  } | null;
  skyBrawl: SkyBrawlState;
  cyberRace: CyberRaceLobbyState;
  cyberStage: {
    id: string;
    code: string;
    title: string;
    projection: '3d' | '2d' | 'hybrid';
    in2DMode: boolean;
    time: number;
    sRankTime: number;
    aRankTime: number;
    bRankTime: number;
    sRankMinRedRings: number;
    redRings: number;
    totalRedRings: number;
    progressPct: number;
    remainingDist: number;
    paceRank: 'S' | 'A' | 'B' | 'C';
  } | null;
  multiplayer: {
    active: boolean;
    connected: boolean;
    roomId: string;
    selfId: string | null;
    characterId: PlayableCharacterId;
    players: Array<{
      id: string;
      name: string;
      characterId: PlayableCharacterId;
      x: number;
      y: number;
      z: number;
      primaryColor: string;
      zone: 'kronos' | 'bridge' | 'ares_city' | 'sky_arena';
      brawlHp?: number;
    }>;
    chat: MultiplayerChatMessage[];
  };
}

export interface VerticalSurface {
  id: string;
  kind: 'box_wall' | 'cylinder_tower' | 'curved_ramp';
  position: THREE.Vector3;
  // For box_wall: half extents & yaw rotation
  halfSize?: THREE.Vector3;
  rotationY?: number;
  // For cylinder_tower: radius and height
  radius?: number;
  height?: number;
  // For curved_ramp: start pos, forward dir, width, radius, angleSpan
  rampDir?: THREE.Vector3;
  rampWidth?: number;
  rampRadius?: number;
}

export interface GrindRail {
  id: string;
  curve: THREE.CatmullRomCurve3;
  length: number;
  isLoopTube?: boolean;
  loopCenter?: THREE.Vector3;
  loopNormal?: THREE.Vector3;
  tubeRadius?: number;
}

export interface SpringPad {
  id: string;
  position: THREE.Vector3;
  impulse: THREE.Vector3;
  mesh: THREE.Group;
  cooldown: number;
}

export interface DashRing {
  id: string;
  position: THREE.Vector3;
  direction: THREE.Vector3;
  speed: number;
  mesh: THREE.Group;
  cooldown: number;
}

export interface CollectibleItem {
  id: string;
  kind: 'emerald' | 'token';
  position: THREE.Vector3;
  collected: boolean;
  color: number;
  mesh: THREE.Group;
  label: string;
}

export interface EnemyEntity {
  id: string;
  kind: 'soldier' | 'shield_guardian' | 'titan';
  position: THREE.Vector3;
  homePosition: THREE.Vector3;
  velocity: THREE.Vector3;
  hp: number;
  maxHp: number;
  shielded: boolean;
  alive: boolean;
  hitFlash: number;
  attackTimer: number;
  stunTimer: number;
  mesh: THREE.Group;
  radius: number;
  height: number;
  phase?: number;
  attackState?: 'idle' | 'stomp' | 'laser' | 'sweep' | 'barrage';
  attackDuration?: number;
}

export interface NpcEntity {
  id: string;
  name: 'Тейлз' | 'Сейдж' | 'Коко-Старейшина';
  portrait: 'tails' | 'sage' | 'system';
  position: THREE.Vector3;
  mesh: THREE.Group;
  dialogue: DialogueEntry[];
  talked: boolean;
}

export interface CyberPortal {
  id: string;
  title: string;
  position: THREE.Vector3;
  mesh: THREE.Group;
  cleared: boolean;
  rewardPosition: THREE.Vector3;
}

export interface CyberStageRecord {
  bestTime: number;
  rank: 'S' | 'A' | 'B' | 'C';
  redRings: number;
}

export interface RingShopUpgrades {
  boostCapLevel: number; // 0..3
  magnetLevel: number; // 0..3
  speedLevel: number; // 0..3
  damageLevel: number; // 0..3
  unlockedAuras: string[];
  activeAura: string | null;
  unlockedHats?: string[];
  unlockedGear?: string[];
  completedActivities?: string[];
  badges?: string[];
}

export interface SavedProgress {
  rings: number;
  emeralds: number;
  memoryTokens: number;
  chapterIndex: number;
  score: number;
  bestScore?: number;
  quality: GraphicsQuality | 'ultra4k' | 'performance';
  rtxEnabled?: boolean;
  aaMode?: AntiAliasingMode;
  muted: boolean;
  cyberRecords?: Record<string, CyberStageRecord>;
  upgrades?: RingShopUpgrades;
}

export interface SolidCollider {
  id: string;
  kind: 'cylinder' | 'box';
  x: number;
  z: number;
  minY: number;
  maxY: number;
  radius?: number;
  halfX?: number;
  halfZ?: number;
  rotY?: number;
  walkableTop?: boolean;
}

export interface DynamicProp {
  id: string;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotVel: THREE.Vector3;
  radius: number;
  broken: boolean;
  respawnTimer: number;
  homePos: THREE.Vector3;
  mesh: THREE.Mesh;
}

export interface BoostPad {
  id: string;
  position: THREE.Vector3;
  direction: THREE.Vector3;
  speed: number;
  mesh: THREE.Group;
  cooldown: number;
}

export interface CyberClearResult {
  stageId: string;
  code: string;
  title: string;
  projection: '3d' | '2d' | 'hybrid';
  time: number;
  sRankTime: number;
  sRankMinRedRings: number;
  rank: 'S' | 'A' | 'B' | 'C';
  redRings: number;
  totalRedRings: number;
  ringsEarned: number;
  scoreEarned: number;
  nextStageId: string | null;
}

export interface SpeedGate {
  id: string;
  index: number;
  position: THREE.Vector3;
  mesh: THREE.Group;
  ringMesh: THREE.Mesh;
  beamMesh: THREE.Mesh;
}

export interface LostKoco {
  id: string;
  name: string;
  position: THREE.Vector3;
  mesh: THREE.Group;
  beamMesh: THREE.Mesh;
  rescued: boolean;
}

export interface CyloopObelisk {
  id: string;
  name: string;
  position: THREE.Vector3;
  mesh: THREE.Group;
  crystalMesh: THREE.Mesh;
  activated: boolean;
}
