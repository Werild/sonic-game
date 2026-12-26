// Full Multi-Section Procedural Soundtrack Engine (Web Audio API)
// Original compositions crafted with full song structure: Intro -> Build -> Drop/Riff -> Breakdown -> Bridge -> Climax -> Seamless Loop.
// 100% procedural synthesis — zero external/copyrighted audio assets.

import type { WeatherType } from './types';

export type SoundtrackMode = 'title' | 'kronos' | 'ares' | 'cyberspace' | 'titan' | 'super';

export interface SoundtrackWaves {
  piano: PeriodicWave;
  violin: PeriodicWave;
  cello: PeriodicWave;
  horn: PeriodicWave;
  rhodes: PeriodicWave;
  nylonGuitar: PeriodicWave;
  electricGuitar: PeriodicWave;
  flute: PeriodicWave;
  choir: PeriodicWave;
  warmBass: PeriodicWave;
}

export interface SoundtrackHost {
  ctx: AudioContext;
  waves: SoundtrackWaves;
  guitarCurve: Float32Array<ArrayBuffer>;
  noiseBuffer: AudioBuffer;
  hatClosedBuf: AudioBuffer | null;
  hatOpenBuf: AudioBuffer | null;
  rideBuf: AudioBuffer | null;
  crashBuf: AudioBuffer | null;
  isCompactAudio: boolean;
  routeToStage: (node: AudioNode, pan?: number, reverbAmt?: number, delayAmt?: number) => void;
  // Shared acoustic / orchestral instruments from SoundEngine
  playGrandPiano: (freq: number, t: number, dur: number, vol: number, pan?: number) => void;
  playGrandPianoChord: (freqs: number[], t: number, dur: number, vol: number) => void;
  playRhodesChord: (freqs: number[], t: number, dur: number, vol: number, pan?: number) => void;
  playAcousticGuitar: (freq: number, t: number, dur: number, vol: number, pan?: number, muted?: boolean) => void;
  playAcousticGuitarChord: (freqs: number[], t: number, dur: number, vol: number, pan?: number) => void;
  playCleanElectricGuitar: (freq: number, t: number, dur: number, vol: number, pan?: number) => void;
  playOverdriveGuitar: (freq: number, t: number, dur: number, vol: number, pan?: number) => void;
  playLeadGuitar: (freq: number, t: number, dur: number, vol: number, pan?: number) => void;
  playStringEnsemble: (freqs: number[], t: number, dur: number, vol: number) => void;
  playSoloViolin: (freq: number, t: number, dur: number, vol: number, pan?: number) => void;
  playWarmCello: (freq: number, t: number, dur: number, vol: number) => void;
  playConcertFlute: (freq: number, t: number, dur: number, vol: number, withVibrato?: boolean) => void;
  playFrenchHorn: (freq: number, t: number, dur: number, vol: number) => void;
  playSymphonicChoir: (freq: number, t: number, dur: number, vol: number) => void;
  playConcertHarp: (freq: number, t: number, dur: number, vol: number) => void;
  playFretlessBass: (freq: number, t: number, dur: number, vol: number) => void;
  playTimpaniRoll: (freq: number, t: number, vol: number) => void;
  playAcousticKick: (t: number, vol: number) => void;
  playAcousticSnare: (t: number, vol: number, ghost?: boolean) => void;
  playSoftBrushSnare: (t: number, vol: number) => void;
  playAcousticHat: (t: number, vol: number, open: boolean) => void;
  playAcousticRide: (t: number, vol: number) => void;
  playAcousticCrash: (t: number, vol: number, pan?: number) => void;
}

export interface TrackSpec {
  bpm: number;
  totalBars: number;
  loopStartBar: number;
  swingRatio: number;
}

function m2f(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// =============================================================================
// CHORD PROGRESSIONS (original harmonic palettes for every section)
// =============================================================================

interface BarHarmony {
  root: number;
  notes: number[];
}

function chord(root: number, offsets: number[], baseOctave = 48): BarHarmony {
  return {
    root,
    notes: offsets.map((o) => baseOctave + ((root % 12) + o)),
  };
}

// Minor-key Cyberspace palette (D minor / F major -> Bb -> C -> Dm / Eb lift)
const CYBER_1_1_PROG_A: BarHarmony[] = [
  { root: 38, notes: [50, 53, 57, 64] }, // Dm9
  { root: 34, notes: [46, 53, 57, 62] }, // Bbmaj7
  { root: 41, notes: [53, 57, 60, 64] }, // Fmaj7
  { root: 36, notes: [48, 55, 59, 64] }, // Cmaj7/add9 feel
  { root: 38, notes: [50, 53, 57, 62] }, // Dm
  { root: 34, notes: [46, 50, 53, 57] }, // Bbmaj7
  { root: 31, notes: [50, 53, 55, 58] }, // Gm7
  { root: 33, notes: [49, 52, 57, 64] }, // A7/sus -> A
];

const CYBER_1_1_PROG_B: BarHarmony[] = [
  { root: 34, notes: [50, 53, 57, 62] }, // Bbmaj7
  { root: 36, notes: [52, 55, 60, 62] }, // Cadd9
  { root: 38, notes: [53, 57, 60, 64] }, // Dm9
  { root: 41, notes: [53, 57, 60, 65] }, // F
  { root: 34, notes: [50, 53, 58, 62] }, // Bb
  { root: 36, notes: [52, 55, 60, 64] }, // C
  { root: 33, notes: [49, 52, 57, 61] }, // A
  { root: 33, notes: [52, 55, 58, 61] }, // A7(b9) tension
];

// High-energy soaring lead phrases (16 steps/bar, 8 bars per phrase)
const CYBER_1_1_LEAD_DROP1: number[][] = [
  [74, 0, 77, 0, 81, 0, 0, 79, 77, 0, 74, 0, 76, 0, 74, 0],
  [70, 0, 74, 0, 77, 0, 0, 81, 79, 0, 77, 0, 74, 0, 0, 0],
  [72, 0, 77, 0, 81, 0, 0, 84, 81, 0, 79, 0, 77, 0, 74, 0],
  [76, 0, 0, 79, 83, 0, 79, 0, 76, 0, 74, 0, 72, 0, 0, 0],
  [74, 0, 77, 0, 81, 0, 86, 0, 84, 0, 81, 0, 77, 0, 79, 0],
  [81, 0, 0, 77, 74, 0, 77, 0, 81, 0, 82, 0, 81, 0, 77, 0],
  [79, 0, 0, 74, 70, 0, 74, 0, 77, 0, 79, 0, 81, 0, 0, 0],
  [81, 0, 79, 0, 76, 0, 73, 0, 76, 0, 79, 0, 85, 0, 88, 0],
];

const CYBER_1_1_LEAD_DROP2: number[][] = [
  [86, 0, 84, 0, 81, 0, 77, 0, 81, 0, 84, 0, 86, 0, 0, 0],
  [82, 0, 81, 0, 77, 0, 74, 0, 77, 0, 81, 0, 82, 0, 81, 0],
  [84, 0, 81, 0, 77, 0, 81, 0, 84, 0, 88, 0, 86, 0, 84, 0],
  [83, 0, 79, 0, 76, 0, 79, 0, 84, 0, 83, 0, 79, 0, 76, 0],
  [86, 0, 81, 0, 77, 0, 81, 0, 86, 0, 89, 0, 88, 0, 86, 0],
  [82, 0, 84, 0, 86, 0, 84, 0, 82, 0, 81, 0, 77, 0, 0, 0],
  [81, 0, 79, 0, 77, 0, 74, 0, 79, 0, 81, 0, 82, 0, 84, 0],
  [85, 0, 81, 0, 79, 0, 76, 0, 81, 0, 85, 0, 88, 0, 86, 0],
];

// Secondary Cyberspace palettes for stages 1-2..1-6
const CYBER_STAGE_PROGS: Record<string, { bpm: number; swing: number; progA: BarHarmony[]; progB: BarHarmony[]; lead: number[][]; style: 'dnb' | 'electro' | 'trance_piano' | 'cyber_rock' | 'industrial' }> = {
  portal_1_2: {
    bpm: 166,
    swing: 0.045,
    style: 'dnb',
    progA: [
      { root: 33, notes: [52, 57, 60, 64] },
      { root: 41, notes: [53, 57, 60, 64] },
      { root: 38, notes: [50, 53, 57, 64] },
      { root: 40, notes: [52, 55, 59, 62] },
      { root: 33, notes: [52, 57, 60, 67] },
      { root: 41, notes: [53, 57, 60, 69] },
      { root: 38, notes: [50, 53, 57, 64] },
      { root: 40, notes: [52, 56, 59, 64] },
    ],
    progB: [
      { root: 41, notes: [53, 57, 60, 64] },
      { root: 43, notes: [55, 59, 62, 67] },
      { root: 40, notes: [52, 55, 59, 64] },
      { root: 33, notes: [52, 57, 60, 67] },
      { root: 38, notes: [50, 53, 57, 62] },
      { root: 43, notes: [55, 59, 62, 65] },
      { root: 40, notes: [52, 56, 59, 64] },
      { root: 40, notes: [52, 56, 59, 62] },
    ],
    lead: [
      [76, 0, 0, 79, 81, 0, 76, 0, 72, 0, 74, 0, 76, 0, 0, 0],
      [77, 0, 0, 76, 72, 0, 69, 0, 72, 0, 74, 0, 77, 0, 0, 0],
      [74, 0, 0, 77, 79, 0, 76, 0, 74, 0, 72, 0, 74, 0, 0, 0],
      [79, 0, 0, 76, 74, 0, 71, 0, 74, 0, 76, 0, 79, 0, 0, 0],
      [81, 0, 0, 79, 76, 0, 74, 0, 76, 0, 79, 0, 81, 0, 0, 0],
      [77, 0, 0, 81, 84, 0, 81, 0, 77, 0, 76, 0, 74, 0, 0, 0],
      [79, 0, 0, 77, 74, 0, 72, 0, 74, 0, 76, 0, 79, 0, 0, 0],
      [80, 0, 79, 0, 76, 0, 71, 0, 76, 0, 79, 0, 83, 0, 0, 0],
    ],
  },
  portal_1_3: {
    bpm: 148,
    swing: 0.05,
    style: 'electro',
    progA: [
      { root: 40, notes: [52, 55, 59, 66] },
      { root: 36, notes: [52, 55, 59, 64] },
      { root: 38, notes: [54, 57, 62, 64] },
      { root: 35, notes: [50, 54, 59, 62] },
      { root: 40, notes: [55, 59, 62, 64] },
      { root: 36, notes: [52, 55, 59, 60] },
      { root: 38, notes: [54, 57, 60, 64] },
      { root: 35, notes: [51, 54, 59, 63] },
    ],
    progB: [
      { root: 36, notes: [52, 55, 59, 64] },
      { root: 38, notes: [54, 57, 62, 66] },
      { root: 40, notes: [55, 59, 64, 66] },
      { root: 35, notes: [50, 54, 59, 62] },
      { root: 36, notes: [52, 55, 60, 64] },
      { root: 33, notes: [52, 55, 60, 64] },
      { root: 35, notes: [51, 54, 59, 63] },
      { root: 35, notes: [51, 54, 57, 63] },
    ],
    lead: [
      [76, 0, 79, 0, 83, 0, 79, 0, 76, 0, 74, 0, 76, 0, 0, 0],
      [79, 0, 76, 0, 72, 0, 76, 0, 79, 0, 83, 0, 79, 0, 0, 0],
      [78, 0, 81, 0, 86, 0, 81, 0, 78, 0, 76, 0, 78, 0, 0, 0],
      [83, 0, 81, 0, 78, 0, 74, 0, 76, 0, 78, 0, 83, 0, 0, 0],
      [83, 0, 86, 0, 88, 0, 86, 0, 83, 0, 79, 0, 81, 0, 0, 0],
      [84, 0, 83, 0, 79, 0, 76, 0, 79, 0, 81, 0, 84, 0, 0, 0],
      [81, 0, 83, 0, 86, 0, 83, 0, 81, 0, 78, 0, 79, 0, 0, 0],
      [87, 0, 83, 0, 81, 0, 78, 0, 83, 0, 87, 0, 91, 0, 0, 0],
    ],
  },
  portal_1_4: {
    bpm: 134,
    swing: 0.02,
    style: 'trance_piano',
    progA: [
      { root: 45, notes: [57, 60, 64, 69] },
      { root: 43, notes: [55, 59, 62, 67] },
      { root: 41, notes: [53, 57, 60, 65] },
      { root: 40, notes: [52, 56, 59, 64] },
      { root: 45, notes: [57, 60, 64, 72] },
      { root: 43, notes: [55, 59, 62, 71] },
      { root: 41, notes: [53, 57, 60, 69] },
      { root: 40, notes: [52, 56, 59, 68] },
    ],
    progB: [
      { root: 41, notes: [53, 57, 60, 64] },
      { root: 43, notes: [55, 59, 62, 67] },
      { root: 45, notes: [57, 60, 64, 71] },
      { root: 36, notes: [52, 55, 60, 64] },
      { root: 38, notes: [50, 53, 57, 64] },
      { root: 41, notes: [53, 57, 60, 65] },
      { root: 40, notes: [52, 56, 59, 64] },
      { root: 40, notes: [52, 56, 59, 62] },
    ],
    lead: [
      [81, 0, 84, 0, 83, 0, 79, 0, 76, 0, 79, 0, 81, 0, 0, 0],
      [79, 0, 83, 0, 81, 0, 76, 0, 74, 0, 76, 0, 79, 0, 0, 0],
      [77, 0, 81, 0, 79, 0, 76, 0, 72, 0, 74, 0, 77, 0, 0, 0],
      [76, 0, 79, 0, 76, 0, 74, 0, 71, 0, 74, 0, 76, 0, 0, 0],
      [84, 0, 88, 0, 86, 0, 83, 0, 81, 0, 83, 0, 84, 0, 0, 0],
      [83, 0, 86, 0, 84, 0, 81, 0, 79, 0, 81, 0, 83, 0, 0, 0],
      [81, 0, 84, 0, 83, 0, 79, 0, 77, 0, 79, 0, 81, 0, 0, 0],
      [83, 0, 84, 0, 80, 0, 76, 0, 79, 0, 80, 0, 83, 0, 0, 0],
    ],
  },
  portal_1_5: {
    bpm: 146,
    swing: 0.025,
    style: 'cyber_rock',
    progA: [
      { root: 38, notes: [57, 62, 65, 69] },
      { root: 34, notes: [53, 58, 62, 65] },
      { root: 41, notes: [53, 57, 60, 65] },
      { root: 36, notes: [52, 55, 60, 64] },
      { root: 38, notes: [53, 57, 62, 65] },
      { root: 34, notes: [53, 58, 62, 65] },
      { root: 31, notes: [55, 58, 62, 67] },
      { root: 33, notes: [52, 57, 61, 64] },
    ],
    progB: [
      { root: 34, notes: [53, 58, 62, 65] },
      { root: 36, notes: [55, 60, 64, 67] },
      { root: 38, notes: [53, 57, 62, 65] },
      { root: 41, notes: [53, 57, 60, 65] },
      { root: 31, notes: [55, 58, 62, 67] },
      { root: 36, notes: [52, 55, 60, 64] },
      { root: 33, notes: [52, 57, 61, 64] },
      { root: 33, notes: [52, 55, 61, 64] },
    ],
    lead: [
      [74, 0, 77, 0, 81, 0, 77, 0, 74, 0, 76, 0, 81, 0, 0, 0],
      [82, 0, 81, 0, 77, 0, 74, 0, 77, 0, 82, 0, 81, 0, 0, 0],
      [84, 0, 81, 0, 77, 0, 81, 0, 84, 0, 86, 0, 84, 0, 0, 0],
      [79, 0, 84, 0, 88, 0, 84, 0, 79, 0, 76, 0, 79, 0, 0, 0],
      [86, 0, 84, 0, 81, 0, 77, 0, 81, 0, 84, 0, 86, 0, 0, 0],
      [82, 0, 81, 0, 77, 0, 74, 0, 79, 0, 82, 0, 84, 0, 0, 0],
      [81, 0, 82, 0, 86, 0, 82, 0, 79, 0, 77, 0, 82, 0, 0, 0],
      [85, 0, 81, 0, 79, 0, 76, 0, 81, 0, 85, 0, 88, 0, 0, 0],
    ],
  },
  portal_1_6: {
    bpm: 154,
    swing: 0.015,
    style: 'industrial',
    progA: [
      { root: 36, notes: [55, 60, 63, 67] },
      { root: 32, notes: [56, 60, 63, 68] },
      { root: 34, notes: [53, 58, 62, 65] },
      { root: 31, notes: [55, 59, 62, 67] },
      { root: 36, notes: [55, 60, 63, 67] },
      { root: 39, notes: [55, 58, 63, 67] },
      { root: 34, notes: [53, 58, 62, 65] },
      { root: 31, notes: [55, 59, 62, 67] },
    ],
    progB: [
      { root: 32, notes: [56, 60, 63, 68] },
      { root: 34, notes: [53, 58, 62, 65] },
      { root: 36, notes: [55, 60, 63, 67] },
      { root: 39, notes: [55, 58, 63, 67] },
      { root: 32, notes: [56, 60, 63, 68] },
      { root: 34, notes: [53, 58, 62, 65] },
      { root: 31, notes: [55, 59, 62, 67] },
      { root: 31, notes: [53, 59, 62, 67] },
    ],
    lead: [
      [72, 0, 75, 0, 79, 0, 75, 0, 74, 0, 72, 0, 75, 0, 0, 0],
      [75, 0, 79, 0, 80, 0, 79, 0, 75, 0, 74, 0, 72, 0, 0, 0],
      [74, 0, 77, 0, 82, 0, 77, 0, 75, 0, 74, 0, 77, 0, 0, 0],
      [79, 0, 77, 0, 74, 0, 71, 0, 74, 0, 79, 0, 83, 0, 0, 0],
      [84, 0, 82, 0, 79, 0, 75, 0, 79, 0, 84, 0, 87, 0, 0, 0],
      [87, 0, 86, 0, 82, 0, 79, 0, 82, 0, 86, 0, 84, 0, 0, 0],
      [82, 0, 84, 0, 86, 0, 82, 0, 79, 0, 77, 0, 79, 0, 0, 0],
      [83, 0, 86, 0, 87, 0, 86, 0, 83, 0, 79, 0, 86, 0, 0, 0],
    ],
  },
};

// Heroic Anthem Chord Palettes ("I'm Here"-inspired emotional minor -> uplifting major chorus)
// E minor: Em -> C -> G -> D | C -> D -> Em -> B/D#
const ANTHEM_VERSE: BarHarmony[] = [
  { root: 40, notes: [52, 55, 59, 66] }, // Em(add9)
  { root: 36, notes: [48, 52, 55, 62] }, // Cmaj9
  { root: 43, notes: [55, 59, 62, 66] }, // Gmaj7
  { root: 38, notes: [50, 54, 57, 64] }, // Dadd9
  { root: 40, notes: [52, 55, 59, 64] }, // Em
  { root: 36, notes: [48, 52, 55, 59] }, // Cmaj7
  { root: 33, notes: [52, 55, 60, 64] }, // Am7
  { root: 35, notes: [51, 54, 59, 66] }, // Bsus/B7
];

const ANTHEM_CHORUS: BarHarmony[] = [
  { root: 36, notes: [52, 55, 60, 64] }, // C
  { root: 38, notes: [54, 57, 62, 64] }, // D
  { root: 40, notes: [55, 59, 64, 67] }, // Em
  { root: 43, notes: [55, 59, 62, 67] }, // G
  { root: 36, notes: [52, 55, 60, 67] }, // C
  { root: 38, notes: [54, 57, 62, 69] }, // D
  { root: 35, notes: [51, 54, 59, 63] }, // B
  { root: 40, notes: [55, 59, 64, 67] }, // Em resolve
];

// Emotional piano intro motif (arpeggiated 16ths in E minor)
const ANTHEM_PIANO_ARPS: number[][] = [
  [64, 0, 71, 0, 74, 0, 76, 0, 71, 0, 76, 0, 79, 0, 76, 0],
  [60, 0, 67, 0, 71, 0, 74, 0, 67, 0, 72, 0, 76, 0, 74, 0],
  [67, 0, 71, 0, 74, 0, 78, 0, 71, 0, 74, 0, 79, 0, 74, 0],
  [62, 0, 69, 0, 74, 0, 76, 0, 69, 0, 73, 0, 78, 0, 74, 0],
  [64, 0, 71, 0, 74, 0, 76, 0, 79, 0, 76, 0, 74, 0, 71, 0],
  [60, 0, 67, 0, 72, 0, 76, 0, 79, 0, 76, 0, 72, 0, 71, 0],
  [69, 0, 72, 0, 76, 0, 79, 0, 76, 0, 72, 0, 71, 0, 69, 0],
  [71, 0, 75, 0, 78, 0, 81, 0, 78, 0, 75, 0, 71, 0, 0, 0],
];

// Anthemic soaring lead melodies for Titan / Super / Title Climax
const ANTHEM_RIFF_LEAD: number[][] = [
  [76, 0, 76, 79, 83, 0, 81, 0, 79, 0, 76, 0, 74, 0, 76, 0],
  [72, 0, 76, 0, 79, 0, 83, 0, 81, 0, 79, 0, 76, 0, 0, 0],
  [74, 0, 79, 0, 83, 0, 86, 0, 83, 0, 81, 0, 79, 0, 78, 0],
  [78, 0, 0, 81, 86, 0, 83, 0, 81, 0, 78, 0, 74, 0, 0, 0],
  [76, 0, 79, 0, 83, 0, 88, 0, 86, 0, 83, 0, 79, 0, 76, 0],
  [84, 0, 83, 0, 79, 0, 76, 0, 79, 0, 83, 0, 84, 0, 0, 0],
  [81, 0, 79, 0, 76, 0, 72, 0, 76, 0, 79, 0, 81, 0, 83, 0],
  [83, 0, 0, 81, 78, 0, 75, 0, 78, 0, 83, 0, 87, 0, 83, 0],
];

const ANTHEM_CHORUS_LEAD: number[][] = [
  [84, 0, 0, 83, 81, 0, 79, 0, 76, 0, 79, 0, 84, 0, 0, 0],
  [86, 0, 0, 83, 81, 0, 78, 0, 74, 0, 78, 0, 81, 0, 0, 0],
  [88, 0, 0, 86, 83, 0, 79, 0, 76, 0, 79, 0, 83, 0, 86, 0],
  [83, 0, 0, 81, 79, 0, 78, 0, 74, 0, 79, 0, 83, 0, 0, 0],
  [84, 0, 88, 0, 91, 0, 88, 0, 86, 0, 84, 0, 83, 0, 79, 0],
  [86, 0, 83, 0, 81, 0, 78, 0, 81, 0, 86, 0, 88, 0, 0, 0],
  [87, 0, 83, 0, 81, 0, 78, 0, 75, 0, 78, 0, 83, 0, 87, 0],
  [88, 0, 0, 86, 83, 0, 81, 0, 79, 0, 83, 0, 88, 0, 0, 0],
];

const ANTHEM_CHORUS_LEAD_HIGH: number[][] = [
  [88, 0, 84, 0, 83, 0, 79, 0, 84, 0, 88, 0, 91, 0, 0, 0],
  [90, 0, 86, 0, 81, 0, 78, 0, 86, 0, 88, 0, 90, 0, 0, 0],
  [91, 0, 88, 0, 83, 0, 79, 0, 83, 0, 88, 0, 91, 0, 88, 0],
  [86, 0, 83, 0, 79, 0, 74, 0, 79, 0, 83, 0, 86, 0, 0, 0],
  [88, 0, 84, 0, 91, 0, 88, 0, 86, 0, 84, 0, 83, 0, 84, 0],
  [90, 0, 86, 0, 81, 0, 78, 0, 86, 0, 90, 0, 93, 0, 0, 0],
  [91, 0, 87, 0, 83, 0, 78, 0, 83, 0, 87, 0, 91, 0, 95, 0],
  [91, 0, 0, 88, 86, 0, 83, 0, 88, 0, 91, 0, 95, 0, 0, 0],
];

// Kronos Open World (48-bar uplifting cinematic journey, Cmaj9 / Am / F / G)
const KRONOS_PROG_A: BarHarmony[] = [
  chord(36, [4, 7, 11, 14], 48), // Cmaj9
  chord(35, [2, 7, 11, 16], 48), // G6/B
  chord(33, [4, 7, 12, 16], 48), // Am11
  chord(41, [0, 4, 7, 11], 53),  // Fmaj7
  chord(38, [0, 3, 7, 10], 50),  // Dm7
  chord(40, [0, 3, 7, 10], 52),  // Em7
  chord(41, [0, 4, 7, 11], 53),  // Fmaj7
  chord(43, [0, 5, 7, 10], 50),  // G9sus4
];

const KRONOS_PROG_B: BarHarmony[] = [
  { root: 41, notes: [53, 57, 60, 64] }, // Fmaj7
  { root: 43, notes: [55, 59, 62, 67] }, // G
  { root: 40, notes: [52, 55, 59, 64] }, // Em
  { root: 33, notes: [52, 57, 60, 64] }, // Am
  { root: 38, notes: [50, 53, 57, 64] }, // Dm9
  { root: 40, notes: [52, 55, 59, 62] }, // Em7
  { root: 41, notes: [53, 57, 60, 64] }, // Fmaj7
  { root: 43, notes: [55, 59, 62, 65] }, // G7
];

const KRONOS_MEL_A: number[][] = [
  [76, 0, 0, 74, 72, 0, 74, 0, 76, 0, 79, 0, 0, 0, 0, 0],
  [74, 0, 0, 72, 71, 0, 72, 0, 74, 0, 79, 0, 76, 0, 0, 0],
  [72, 0, 74, 0, 76, 0, 0, 79, 76, 0, 74, 0, 72, 0, 0, 0],
  [72, 0, 0, 76, 77, 0, 0, 76, 74, 0, 72, 0, 0, 0, 0, 0],
  [77, 0, 0, 76, 74, 0, 72, 0, 74, 0, 76, 0, 0, 0, 0, 0],
  [79, 0, 0, 76, 74, 0, 71, 0, 72, 0, 74, 0, 76, 0, 0, 0],
  [81, 0, 0, 79, 77, 0, 76, 0, 72, 0, 74, 0, 76, 0, 0, 0],
  [79, 0, 0, 76, 74, 0, 0, 72, 74, 0, 0, 0, 0, 0, 0, 0],
];

const KRONOS_MEL_CHORUS: number[][] = [
  [84, 0, 0, 81, 79, 0, 76, 0, 79, 0, 84, 0, 83, 0, 0, 0],
  [83, 0, 0, 79, 74, 0, 76, 0, 79, 0, 83, 0, 86, 0, 0, 0],
  [83, 0, 0, 79, 76, 0, 74, 0, 76, 0, 79, 0, 83, 0, 0, 0],
  [81, 0, 0, 79, 76, 0, 72, 0, 76, 0, 79, 0, 81, 0, 0, 0],
  [84, 0, 81, 0, 77, 0, 74, 0, 76, 0, 79, 0, 81, 0, 0, 0],
  [83, 0, 79, 0, 76, 0, 74, 0, 76, 0, 79, 0, 83, 0, 0, 0],
  [84, 0, 81, 0, 77, 0, 76, 0, 74, 0, 76, 0, 79, 0, 0, 0],
  [86, 0, 0, 83, 79, 0, 76, 0, 74, 0, 79, 0, 83, 0, 0, 0],
];

// Ares Ruined Cyber City (48-bar neon electronic/post-rock journey, F minor)
const ARES_PROG_A: BarHarmony[] = [
  { root: 41, notes: [53, 56, 60, 67] }, // Fm9
  { root: 37, notes: [53, 56, 60, 63] }, // Dbmaj7
  { root: 34, notes: [53, 56, 60, 65] }, // Bbm9
  { root: 36, notes: [53, 55, 58, 63] }, // C7sus4
  { root: 44, notes: [56, 60, 63, 67] }, // Abmaj7
  { root: 34, notes: [53, 56, 60, 65] }, // Bbm9
  { root: 36, notes: [55, 58, 62, 67] }, // Cm9
  { root: 39, notes: [53, 56, 60, 65] }, // Eb9sus
];

const ARES_PROG_B: BarHarmony[] = [
  { root: 37, notes: [53, 56, 60, 65] }, // Dbmaj7
  { root: 39, notes: [55, 58, 63, 67] }, // Eb
  { root: 41, notes: [53, 56, 60, 63] }, // Fm7
  { root: 44, notes: [56, 60, 63, 67] }, // Ab
  { root: 34, notes: [53, 56, 60, 65] }, // Bbm9
  { root: 36, notes: [55, 58, 60, 63] }, // Cm7
  { root: 37, notes: [53, 56, 60, 65] }, // Dbmaj7
  { root: 36, notes: [52, 55, 58, 64] }, // C7
];

const ARES_MEL_A: number[][] = [
  [75, 0, 0, 77, 79, 0, 0, 75, 72, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 72, 0, 75, 0, 0, 77, 75, 0, 72, 0, 68, 0, 0, 0],
  [77, 0, 0, 75, 73, 0, 0, 72, 70, 0, 0, 0, 72, 0, 0, 0],
  [75, 0, 0, 72, 70, 0, 0, 67, 68, 0, 70, 0, 0, 0, 0, 0],
  [79, 0, 0, 80, 82, 0, 0, 79, 75, 0, 0, 0, 72, 0, 0, 0],
  [77, 0, 0, 75, 73, 0, 0, 72, 73, 0, 75, 0, 0, 0, 0, 0],
  [79, 0, 0, 77, 75, 0, 0, 74, 75, 0, 77, 0, 79, 0, 0, 0],
  [80, 0, 79, 0, 77, 0, 75, 0, 72, 0, 0, 0, 0, 0, 0, 0],
];

const ARES_MEL_CHORUS: number[][] = [
  [80, 0, 0, 79, 77, 0, 75, 0, 77, 0, 80, 0, 84, 0, 0, 0],
  [82, 0, 0, 80, 79, 0, 75, 0, 79, 0, 82, 0, 84, 0, 0, 0],
  [84, 0, 0, 80, 77, 0, 75, 0, 72, 0, 75, 0, 77, 0, 0, 0],
  [87, 0, 0, 84, 80, 0, 79, 0, 75, 0, 79, 0, 80, 0, 0, 0],
  [85, 0, 82, 0, 77, 0, 75, 0, 77, 0, 80, 0, 82, 0, 0, 0],
  [84, 0, 79, 0, 77, 0, 75, 0, 79, 0, 80, 0, 82, 0, 0, 0],
  [85, 0, 82, 0, 80, 0, 77, 0, 75, 0, 77, 0, 80, 0, 0, 0],
  [84, 0, 82, 0, 79, 0, 76, 0, 79, 0, 84, 0, 88, 0, 0, 0],
];

// =============================================================================
// FULL MULTI-SECTION COMPOSER & SYNTHESIZER
// =============================================================================

export class SoundtrackComposer {
  public getTrackSpec(mode: SoundtrackMode, cyberStageId: string): TrackSpec {
    if (mode === 'title') {
      return { bpm: 124, totalBars: 48, loopStartBar: 0, swingRatio: 0.025 };
    }
    if (mode === 'kronos') {
      return { bpm: 112, totalBars: 48, loopStartBar: 8, swingRatio: 0.04 };
    }
    if (mode === 'ares') {
      return { bpm: 118, totalBars: 48, loopStartBar: 8, swingRatio: 0.05 };
    }
    if (mode === 'cyberspace') {
      if (cyberStageId === 'portal_1_1') {
        return { bpm: 156, totalBars: 64, loopStartBar: 16, swingRatio: 0.02 };
      }
      const cfg = CYBER_STAGE_PROGS[cyberStageId] ?? CYBER_STAGE_PROGS.portal_1_6;
      return { bpm: cfg.bpm, totalBars: 48, loopStartBar: 8, swingRatio: cfg.swing };
    }
    if (mode === 'titan') {
      return { bpm: 148, totalBars: 56, loopStartBar: 8, swingRatio: 0.0 };
    }
    // super — high-octane overdrive anthem!
    return { bpm: 168, totalBars: 48, loopStartBar: 8, swingRatio: 0.0 };
  }

  public scheduleStep(
    host: SoundtrackHost,
    mode: SoundtrackMode,
    cyberStageId: string,
    weather: WeatherType,
    intensity: number,
    step: number,
    t: number,
    stepDur: number
  ): void {
    const barIdx = Math.floor(step / 16);
    const beat16 = step % 16;
    const human = (ms: number) => t + (Math.sin(step * 2.17 + ms) * 0.5 + 0.5) * (ms / 1000);

    if (mode === 'cyberspace') {
      if (cyberStageId === 'portal_1_1') {
        this.scheduleCyber11Full(host, barIdx, beat16, t, stepDur, human);
      } else {
        this.scheduleCyberOtherFull(host, cyberStageId, barIdx, beat16, t, stepDur, human);
      }
      return;
    }

    if (mode === 'titan') {
      this.scheduleAnthemFull(host, barIdx, beat16, t, stepDur, 'titan', human);
      return;
    }

    if (mode === 'super') {
      this.scheduleAnthemFull(host, barIdx, beat16, t, stepDur, 'super', human);
      return;
    }

    if (mode === 'title') {
      this.scheduleTitleAnthem(host, barIdx, beat16, t, stepDur, human);
      return;
    }

    if (mode === 'ares') {
      this.scheduleAresFull(host, barIdx, beat16, intensity, t, stepDur, human);
      return;
    }

    this.scheduleKronosFull(host, barIdx, beat16, weather, intensity, t, stepDur, human);
  }

  // ===========================================================================
  // 1. CYBERSPACE 1-1 — Full 64-Bar High-Energy Electronic / DnB / Trance
  //    Inspired by the energy, structure & vocal-chop breakdown of reference #1
  //    0-7   Intro & Atmospheric Synth Riser
  //    8-15  Build-Up (accelerating snare roll + opening filter + arps)
  //    16-23 Drop 1 (Full Cyber Chorus: supersaws, DnB break, soaring lead)
  //    24-31 Stutter Breakdown Groove (rhythmic formant vocal-chop stabs + sub bounce)
  //    32-39 Percussive Bridge Drop (Reese bass bounce + rising build into Drop 2)
  //    40-47 Drop 2 (Climax Chorus: octave lead + high counter-arps + crashes)
  //    48-55 Euphoric Piano & Pad Breakdown
  //    56-63 Final Turnaround Escalation -> seamless loop into Bar 16 (Drop 1)
  // ===========================================================================
  private scheduleCyber11Full(
    host: SoundtrackHost,
    barIdx: number,
    beat16: number,
    t: number,
    stepDur: number,
    human: (ms: number) => number
  ): void {
    const bar = barIdx % 8;
    const isDrop2 = barIdx >= 40 && barIdx < 48;
    const prog = (barIdx >= 24 && barIdx < 32) || (barIdx >= 48 && barIdx < 56)
      ? CYBER_1_1_PROG_B
      : CYBER_1_1_PROG_A;
    const h = prog[bar];
    const chordFreqs = h.notes.map(m2f);

    // --- Section 0..7: Intro & Atmosphere ---
    if (barIdx < 8) {
      const openRatio = (barIdx + beat16 / 16) / 8;
      if (beat16 === 0) {
        this.playSupersawPad(host, chordFreqs, t, stepDur * 15.8, 0.042 + openRatio * 0.032, 650 + openRatio * 2400, false);
        if (barIdx >= 2) this.playSubPulseBass(host, m2f(h.root), t, stepDur * 15, 0.14 + openRatio * 0.06, 360 + openRatio * 340, false);
        if (barIdx === 4) this.playRiserSweep(host, t, stepDur * 64, 0.055);
      }
      // Sparkling rising cyber arpeggio
      if (beat16 % 2 === 0) {
        const arpNote = h.notes[(beat16 / 2 + bar) % h.notes.length] + (barIdx >= 4 ? 24 : 12);
        this.playCyberArp(host, m2f(arpNote), t, stepDur * 1.9, 0.042 + openRatio * 0.03, (beat16 % 4 === 0 ? -0.45 : 0.45), 1400 + openRatio * 3200);
      }
      if (barIdx >= 4 && beat16 % 4 === 0) {
        this.playElectronicKick(host, t, 0.18 + openRatio * 0.12);
      }
      if (barIdx >= 4 && beat16 % 2 === 1) {
        host.playAcousticHat(human(2), 0.025 + openRatio * 0.025, beat16 === 15);
      }
      return;
    }

    // --- Section 8..15: High-Tension Build-Up ---
    if (barIdx < 16) {
      const buildProg = (barIdx - 8 + beat16 / 16) / 8;
      if (beat16 === 0) {
        this.playSupersawPad(host, chordFreqs, t, stepDur * 15.8, 0.07 + buildProg * 0.035, 1600 + buildProg * 3600, true);
        if (barIdx === 12) this.playRiserSweep(host, t, stepDur * 64, 0.11);
      }
      // Pre-drop breath silence on final beat of bar 15
      const inPreDropCut = barIdx === 15 && beat16 >= 12;
      if (!inPreDropCut) {
        // Accelerating kick & snare roll
        if (barIdx < 12) {
          if (beat16 % 4 === 0) this.playElectronicKick(host, t, 0.28);
          if (beat16 === 4 || beat16 === 12) this.playElectronicSnare(host, t, 0.16);
        } else if (barIdx < 14) {
          if (beat16 % 2 === 0) this.playElectronicKick(host, t, 0.27);
          if (beat16 % 4 === 2) this.playElectronicSnare(host, t, 0.18);
        } else if (barIdx === 14) {
          if (beat16 % 2 === 0) this.playElectronicSnare(host, t, 0.16 + buildProg * 0.09);
        } else {
          this.playElectronicSnare(host, t, 0.22);
        }
        // Pulsing octave bass
        if (beat16 % 2 === 0) {
          const oct = beat16 % 4 === 2 ? 12 : 0;
          this.playSubPulseBass(host, m2f(h.root + oct), t, stepDur * 1.6, 0.18, 700 + buildProg * 1400, true);
        }
        // Fast 16th shimmering arp tension
        const arpIdx = beat16 % h.notes.length;
        this.playCyberArp(host, m2f(h.notes[arpIdx] + 24), t, stepDur * 1.15, 0.052 + buildProg * 0.028, beat16 % 2 === 0 ? -0.5 : 0.5, 2200 + buildProg * 3600);
      } else if (beat16 === 12) {
        this.playImpactDrop(host, t, 0.18, true);
      }
      return;
    }

    // --- Section 16..23 (Drop 1) & 40..47 (Drop 2 Climax) ---
    if ((barIdx >= 16 && barIdx < 24) || isDrop2) {
      if (beat16 === 0) {
        if (bar === 0) {
          this.playImpactDrop(host, t, isDrop2 ? 0.36 : 0.3, false);
          host.playAcousticCrash(t, isDrop2 ? 0.14 : 0.11, -0.4);
          host.playAcousticCrash(t, isDrop2 ? 0.14 : 0.11, 0.4);
        } else if (bar === 4) {
          host.playAcousticCrash(t, 0.1, 0.32);
        }
        this.playSupersawPad(host, chordFreqs, t, stepDur * 15.6, isDrop2 ? 0.095 : 0.082, isDrop2 ? 4600 : 3800, true);
      }
      // Driving DnB / Cyber-Trance Breakbeat
      if (beat16 === 0 || beat16 === 10 || (isDrop2 && beat16 === 6 && bar % 2 === 1)) {
        this.playElectronicKick(host, t, 0.38);
      }
      if (beat16 === 4 || beat16 === 12) {
        this.playElectronicSnare(host, t, 0.28);
      } else if (beat16 === 7 || beat16 === 9 || beat16 === 15) {
        host.playAcousticSnare(t, 0.075, true);
      }
      if (bar === 7 && beat16 >= 12) {
        this.playTomHit(host, 195 - (beat16 - 12) * 28, t, 0.2, (beat16 - 13.5) * 0.35);
      }
      host.playAcousticHat(human(2), beat16 % 4 === 2 ? 0.056 : 0.03, beat16 === 14 && bar % 2 === 1);
      if (isDrop2 && beat16 % 4 === 2) host.playAcousticRide(t, 0.042);

      // Pumping octave cyber bass
      if (beat16 % 2 === 0) {
        const oct = beat16 % 4 === 2 ? 12 : 0;
        const duck = beat16 === 0 || beat16 === 10;
        this.playSubPulseBass(host, m2f(h.root + oct), t, stepDur * 1.75, duck ? 0.15 : 0.24, isDrop2 ? 1850 : 1450, duck);
      }

      // Shimmering high stereo arpeggio underneath lead
      if (beat16 % 2 === 1) {
        const aNote = h.notes[(beat16 + bar) % h.notes.length] + 24;
        this.playCyberArp(host, m2f(aNote), t, stepDur * 1.4, isDrop2 ? 0.062 : 0.046, beat16 % 4 === 1 ? -0.58 : 0.58, 4200);
      }

      // Soaring Cyberspace synth lead melody
      const mel = (isDrop2 ? CYBER_1_1_LEAD_DROP2 : CYBER_1_1_LEAD_DROP1)[bar][beat16];
      if (mel > 0) {
        this.playTranceLead(host, m2f(mel), t, stepDur * 3.1, isDrop2 ? 0.108 : 0.095, 0.08);
        if (isDrop2) {
          this.playTranceLead(host, m2f(mel - 12), t, stepDur * 2.8, 0.052, -0.24);
        }
      }
      return;
    }

    // --- Section 24..31: Signature Stutter / Vocal-Chop Breakdown Groove ---
    if (barIdx >= 24 && barIdx < 32) {
      if (beat16 === 0) {
        this.playSupersawPad(host, chordFreqs, t, stepDur * 15.2, 0.054, 1300 + bar * 220, true);
        if (bar === 0) host.playAcousticCrash(t, 0.08, -0.2);
      }
      // Four-on-the-floor pulsing groove switching to syncopated break on bars 28..31
      if (beat16 % 4 === 0 || (bar >= 4 && beat16 === 10)) {
        this.playElectronicKick(host, t, 0.31);
      }
      if (beat16 === 4 || beat16 === 12) {
        this.playElectronicSnare(host, t, 0.21);
      }
      if (beat16 % 2 === 1) {
        host.playAcousticHat(human(2), 0.045, beat16 === 15 && bar % 2 === 1);
      }
      // Hypnotic sidechained sub bass bounce
      if (beat16 === 2 || beat16 === 6 || beat16 === 10 || beat16 === 14) {
        this.playSubPulseBass(host, m2f(h.root + (beat16 === 14 ? 7 : 0)), t, stepDur * 1.9, 0.23, 980, false);
      }
      // Signature Rhythmic Formant "Vocal-Chop" Stutter Stabs
      const chopPattern = bar % 2 === 0
        ? [0, 3, 6, 8, 11, 14]
        : [0, 2, 5, 8, 10, 13, 15];
      if (chopPattern.includes(beat16)) {
        const noteIdx = (beat16 + bar) % h.notes.length;
        const vowel = (beat16 + bar) % 3;
        this.playVocalChopStab(
          host,
          m2f(h.notes[noteIdx] + 12),
          t,
          stepDur * (beat16 % 4 === 0 ? 1.8 : 1.05),
          0.095,
          vowel,
          beat16 % 4 < 2 ? -0.35 : 0.35
        );
      }
      if (bar === 7 && beat16 === 0) {
        this.playRiserSweep(host, t, stepDur * 16, 0.085);
      }
      return;
    }

    // --- Section 32..39: Percussive Bridge Drop & Tension Lift ---
    if (barIdx >= 32 && barIdx < 40) {
      const lift = (bar + beat16 / 16) / 8;
      if (beat16 === 0) {
        if (bar === 0) this.playImpactDrop(host, t, 0.32, false);
        if (bar === 4) this.playRiserSweep(host, t, stepDur * 64, 0.11);
      }
      const bridgeDropCut = bar === 7 && beat16 >= 12;
      if (!bridgeDropCut) {
        // Hard-hitting minimal kick + growling Reese bass bounce
        if (beat16 === 0 || beat16 === 6 || (bar < 6 && beat16 === 10)) {
          this.playElectronicKick(host, t, 0.37);
        }
        if (beat16 === 4 || beat16 === 12 || (bar >= 5 && beat16 % 2 === 0)) {
          this.playElectronicSnare(host, t, 0.19 + lift * 0.07);
        }
        if (beat16 === 0 || beat16 === 3 || beat16 === 6 || beat16 === 11 || beat16 === 14) {
          this.playReeseBass(host, m2f(h.root + (beat16 === 14 ? 3 : 0)), t, stepDur * 2.2, 0.16, 520 + lift * 1200);
        }
        // Metallic synth pulse escalating to Drop 2
        if (beat16 % 2 === 0) {
          this.playCyberArp(host, m2f(h.notes[(beat16 / 2) % h.notes.length] + 24), t, stepDur * 1.1, 0.045 + lift * 0.035, beat16 % 4 === 0 ? -0.45 : 0.45, 1600 + lift * 3500);
        }
      } else if (beat16 === 12) {
        this.playTomHit(host, 180, t, 0.24, -0.35);
      } else if (beat16 === 14) {
        this.playTomHit(host, 118, t, 0.26, 0.35);
      }
      return;
    }

    // --- Section 48..55: Euphoric Piano + Pad Breakdown ---
    if (barIdx >= 48 && barIdx < 56) {
      if (beat16 === 0) {
        this.playSupersawPad(host, chordFreqs, t, stepDur * 16.0, 0.062, 2200, false);
        host.playStringEnsemble(chordFreqs, t, stepDur * 15.8, 0.042);
        host.playWarmCello(m2f(h.root), t, stepDur * 15.2, 0.12);
      }
      // Emotional piano arpeggio
      if (beat16 % 2 === 0) {
        const pNote = h.notes[(beat16 / 2) % h.notes.length] + (beat16 >= 8 ? 24 : 12);
        host.playGrandPiano(m2f(pNote), human(3), stepDur * 4.5, 0.075, -0.15 + (beat16 / 16) * 0.35);
      }
      if (bar >= 4 && (beat16 === 0 || beat16 === 8)) {
        this.playVocalChopStab(host, m2f(h.notes[2] + 12), t, stepDur * 2.5, 0.068, bar % 3, 0.22);
      }
      if (bar >= 4 && beat16 % 4 === 0) {
        this.playElectronicKick(host, t, 0.18 + (bar - 4) * 0.03);
      }
      if (bar === 6 && beat16 === 0) {
        this.playRiserSweep(host, t, stepDur * 32, 0.09);
      }
      return;
    }

    // --- Section 56..63: Final Turnaround Escalation -> back to Bar 16 (Drop 1) ---
    const turn = (bar + beat16 / 16) / 8;
    if (beat16 === 0) {
      this.playSupersawPad(host, chordFreqs, t, stepDur * 15.5, 0.088, 3200 + turn * 2000, true);
      if (bar === 0) host.playAcousticCrash(t, 0.1, 0);
      if (bar === 4) this.playRiserSweep(host, t, stepDur * 64, 0.1);
    }
    const turnCut = bar === 7 && beat16 >= 12;
    if (!turnCut) {
      if (beat16 === 0 || beat16 === 10) this.playElectronicKick(host, t, 0.35);
      if (beat16 === 4 || beat16 === 12 || (bar >= 6 && beat16 % 2 === 0)) {
        this.playElectronicSnare(host, t, 0.25);
      }
      host.playAcousticHat(t, 0.042, beat16 === 14);
      if (beat16 % 2 === 0) {
        this.playSubPulseBass(host, m2f(h.root + (beat16 % 4 === 2 ? 12 : 0)), t, stepDur * 1.7, 0.22, 1600, beat16 === 0);
      }
      const mel = CYBER_1_1_LEAD_DROP1[bar][beat16];
      if (mel > 0) {
        this.playTranceLead(host, m2f(mel + (bar >= 4 ? 12 : 0)), t, stepDur * 2.7, 0.092, 0.1);
      }
    } else if (beat16 === 12) {
      this.playImpactDrop(host, t, 0.22, true);
    }
  }

  // ===========================================================================
  // 2. CYBERSPACE 1-2 .. 1-6 — Full 48-Bar Multi-Section Electronic/DnB/Rock
  //    0-7 Intro | 8-15 Drop 1 | 16-23 Breakdown/Chop | 24-31 Build | 32-39 Drop 2 | 40-47 Turnaround
  // ===========================================================================
  private scheduleCyberOtherFull(
    host: SoundtrackHost,
    stageId: string,
    barIdx: number,
    beat16: number,
    t: number,
    stepDur: number,
    human: (ms: number) => number
  ): void {
    const cfg = CYBER_STAGE_PROGS[stageId] ?? CYBER_STAGE_PROGS.portal_1_6;
    const bar = barIdx % 8;
    const section = Math.floor(barIdx / 8); // 0..5
    const h = (section === 2 || section === 3 ? cfg.progB : cfg.progA)[bar];
    const chordFreqs = h.notes.map(m2f);

    if (section === 0) {
      // Intro & build into Drop 1
      const p = (bar + beat16 / 16) / 8;
      if (beat16 === 0) {
        this.playSupersawPad(host, chordFreqs, t, stepDur * 15.8, 0.052 + p * 0.032, 950 + p * 2600, bar >= 4);
        if (bar === 4) this.playRiserSweep(host, t, stepDur * 64, 0.085);
      }
      if (beat16 % 2 === 0) {
        this.playCyberArp(host, m2f(h.notes[(beat16 / 2) % h.notes.length] + 12), t, stepDur * 1.6, 0.05 + p * 0.025, beat16 % 4 === 0 ? -0.45 : 0.45, 1600 + p * 2600);
      }
      if (bar >= 4 && beat16 % 4 === 0) this.playElectronicKick(host, t, 0.25);
      if (bar >= 6 && beat16 % 2 === 0) this.playElectronicSnare(host, t, 0.14 + p * 0.08);
      return;
    }

    if (section === 1 || section === 4 || section === 5) {
      const isPeak = section === 4;
      if (beat16 === 0) {
        if (bar === 0) {
          this.playImpactDrop(host, t, isPeak ? 0.34 : 0.28, false);
          host.playAcousticCrash(t, 0.12, -0.35);
          host.playAcousticCrash(t, 0.12, 0.35);
        }
        this.playSupersawPad(host, chordFreqs, t, stepDur * 15.5, isPeak ? 0.09 : 0.075, isPeak ? 4200 : 3200, true);
        if (cfg.style === 'trance_piano') {
          host.playGrandPianoChord(chordFreqs, t, stepDur * 7.5, 0.068);
        }
      }
      // Beat by style
      if (cfg.style === 'dnb') {
        if (beat16 === 0 || beat16 === 10) this.playElectronicKick(host, t, 0.36);
        if (beat16 === 4 || beat16 === 12) this.playElectronicSnare(host, t, 0.27);
        else if (beat16 === 7 || beat16 === 9 || beat16 === 15) host.playAcousticSnare(t, 0.07, true);
      } else if (cfg.style === 'cyber_rock' || cfg.style === 'industrial') {
        if (beat16 === 0 || beat16 === 3 || beat16 === 6 || beat16 === 10) this.playElectronicKick(host, t, 0.35);
        if (beat16 === 4 || beat16 === 12) this.playElectronicSnare(host, t, 0.27);
        if (beat16 === 0 || beat16 === 2 || beat16 === 6 || beat16 === 8 || beat16 === 12) {
          this.playPowerChordStack(host, h.root + 12, t, stepDur * 2.2, 0.075, beat16 % 4 === 2);
        }
      } else {
        if (beat16 % 4 === 0 || (bar % 2 === 1 && beat16 === 10)) this.playElectronicKick(host, t, 0.34);
        if (beat16 === 4 || beat16 === 12) this.playElectronicSnare(host, t, 0.24);
      }
      host.playAcousticHat(human(2), beat16 % 4 === 2 ? 0.05 : 0.028, beat16 === 14);
      if (beat16 % 2 === 0) {
        this.playSubPulseBass(host, m2f(h.root + (beat16 % 4 === 2 ? 12 : 0)), t, stepDur * 1.7, 0.22, 1500, beat16 === 0);
      }
      if (beat16 % 2 === 1) {
        this.playCyberArp(host, m2f(h.notes[(beat16 + bar) % h.notes.length] + 24), t, stepDur * 1.3, 0.048, beat16 % 4 === 1 ? -0.52 : 0.52, 3400);
      }
      const mel = cfg.lead[bar][beat16];
      if (mel > 0) {
        if (cfg.style === 'cyber_rock' || cfg.style === 'industrial') {
          host.playLeadGuitar(m2f(mel), t, stepDur * 3.1, 0.088, 0.14);
          this.playTranceLead(host, m2f(mel), t, stepDur * 2.7, 0.068, -0.18);
        } else if (cfg.style === 'trance_piano') {
          host.playGrandPiano(m2f(mel), human(2), stepDur * 4.2, 0.092, -0.1);
          this.playTranceLead(host, m2f(mel), t, stepDur * 3.0, 0.072, 0.16);
        } else {
          this.playTranceLead(host, m2f(mel), t, stepDur * 3.0, 0.095, 0.08);
          if (isPeak) this.playTranceLead(host, m2f(mel - 12), t, stepDur * 2.5, 0.048, -0.2);
        }
      }
      if (section === 5 && bar === 7 && beat16 >= 12) {
        this.playTomHit(host, 185 - (beat16 - 12) * 28, t, 0.22, 0);
      }
      return;
    }

    if (section === 2) {
      // Breakdown groove with vocal chops
      if (beat16 === 0) {
        this.playSupersawPad(host, chordFreqs, t, stepDur * 15.2, 0.055, 1600, true);
        host.playRhodesChord(chordFreqs, t, stepDur * 12, 0.052, -0.2);
      }
      if (beat16 % 4 === 0) this.playElectronicKick(host, t, 0.27);
      if (beat16 === 4 || beat16 === 12) this.playElectronicSnare(host, t, 0.18);
      if (beat16 % 2 === 1) host.playAcousticHat(human(2), 0.038, false);
      if ([0, 3, 6, 8, 11, 14].includes(beat16)) {
        this.playVocalChopStab(host, m2f(h.notes[(beat16 + bar) % h.notes.length] + 12), t, stepDur * 1.4, 0.082, (beat16 + bar) % 3, beat16 % 4 < 2 ? -0.35 : 0.35);
      }
      if (beat16 === 2 || beat16 === 6 || beat16 === 10 || beat16 === 14) {
        this.playReeseBass(host, m2f(h.root), t, stepDur * 2.0, 0.12, 680);
      }
      return;
    }

    // Section 3: Build-up into Peak Drop 2
    const p = (bar + beat16 / 16) / 8;
    if (beat16 === 0) {
      this.playSupersawPad(host, chordFreqs, t, stepDur * 15.6, 0.068 + p * 0.035, 1500 + p * 3400, true);
      if (bar === 4) this.playRiserSweep(host, t, stepDur * 64, 0.105);
    }
    if (!(bar === 7 && beat16 >= 12)) {
      if (beat16 % (bar < 4 ? 4 : 2) === 0) this.playElectronicKick(host, t, 0.3);
      if (bar >= 4 && beat16 % (bar >= 6 ? 1 : 2) === 0) this.playElectronicSnare(host, t, 0.17 + p * 0.08);
      this.playCyberArp(host, m2f(h.notes[beat16 % h.notes.length] + 24), t, stepDur * 1.15, 0.048 + p * 0.025, beat16 % 2 === 0 ? -0.5 : 0.5, 2200 + p * 3200);
    } else if (beat16 === 12) {
      this.playImpactDrop(host, t, 0.22, true);
    }
  }

  // ===========================================================================
  // 3. HEROIC CYBER-ROCK / METAL ANTHEM — TITAN (56 bars) & SUPER (48 bars)
  //    Inspired by reference #2 ("I'm Here"): intimate piano/strings intro ->
  //    build -> explosive full-band riff -> chugging verse -> pre-chorus lift ->
  //    massive anthemic chorus -> emotional piano bridge -> peak final chorus -> turnaround
  // ===========================================================================
  private scheduleAnthemFull(
    host: SoundtrackHost,
    barIdx: number,
    beat16: number,
    t: number,
    stepDur: number,
    variant: 'titan' | 'super',
    human: (ms: number) => number
  ): void {
    const isSuper = variant === 'super';
    // Bar layout:
    // titan: 0..3 piano intro | 4..7 build | 8..15 riff | 16..23 verse | 24..27 pre-chorus | 28..35 chorus 1 | 36..43 piano bridge | 44..51 chorus 2 | 52..55 turnaround
    // super: 0..3 fast piano/horn intro | 4..7 build | 8..15 riff | 16..23 chorus 1 | 24..31 bridge | 32..39 chorus 2 | 40..47 peak outro/turnaround
    const inIntro = barIdx < 4;
    const inBuild = barIdx >= 4 && barIdx < 8;
    const inRiff = barIdx >= 8 && barIdx < 16;
    const inVerse = !isSuper && barIdx >= 16 && barIdx < 24;
    const inPre = !isSuper && barIdx >= 24 && barIdx < 28;
    const inChorus1 = isSuper ? barIdx >= 16 && barIdx < 24 : barIdx >= 28 && barIdx < 36;
    const inBridge = isSuper ? barIdx >= 24 && barIdx < 32 : barIdx >= 36 && barIdx < 44;
    const inChorus2 = isSuper ? barIdx >= 32 && barIdx < 40 : barIdx >= 44 && barIdx < 52;
    const inTurn = isSuper ? barIdx >= 40 : barIdx >= 52;

    const bar = barIdx % 8;
    const isChorusProg = inChorus1 || inChorus2 || inTurn;
    const h = (isChorusProg ? ANTHEM_CHORUS : ANTHEM_VERSE)[bar];
    const chordFreqs = h.notes.map(m2f);

    // --- Intimate Piano & Orchestral Intro (Bars 0..3) ---
    if (inIntro) {
      if (beat16 === 0) {
        host.playWarmCello(m2f(h.root), t, stepDur * 15.8, 0.14);
        host.playStringEnsemble(chordFreqs, t, stepDur * 16.0, 0.038 + bar * 0.01);
        if (isSuper) {
          host.playFrenchHorn(m2f(h.notes[1]), t, stepDur * 13, 0.068);
          host.playAcousticCrash(t, 0.08 + bar * 0.015, bar % 2 === 0 ? -0.35 : 0.35);
        }
      }
      if (isSuper) {
        if (beat16 % 4 === 0) this.playElectronicKick(host, t, 0.22 + bar * 0.025);
        if (beat16 % 2 === 1) host.playAcousticHat(human(1.5), 0.032 + bar * 0.008, beat16 === 15);
        if (beat16 % 2 === 0) {
          this.playCyberArp(host, m2f(h.notes[(beat16 / 2) % h.notes.length] + 24), t, stepDur * 1.4, 0.038 + bar * 0.008, beat16 % 4 === 0 ? -0.45 : 0.45, 3600);
        }
      }
      const pNote = ANTHEM_PIANO_ARPS[bar][beat16];
      if (pNote > 0) {
        host.playGrandPiano(m2f(pNote), human(3), stepDur * 6.5, isSuper ? 0.115 : 0.105, -0.18 + (beat16 / 16) * 0.36);
      }
      return;
    }

    // --- Rising Tension Build (Bars 4..7) ---
    if (inBuild) {
      const p = (barIdx - 4 + beat16 / 16) / 4;
      if (beat16 === 0) {
        host.playWarmCello(m2f(h.root), t, stepDur * 15.5, 0.15);
        host.playStringEnsemble(chordFreqs, t, stepDur * 15.8, 0.055 + p * 0.03);
        host.playFrenchHorn(m2f(h.notes[0]), t, stepDur * 14, 0.058 + p * 0.025);
        host.playSymphonicChoir(m2f(h.notes[2]), t, stepDur * 14, 0.048);
        if (barIdx === 4) {
          this.playRiserSweep(host, t, stepDur * 64, 0.11);
          host.playTimpaniRoll(m2f(h.root), t, 0.2);
        }
      }
      const pNote = ANTHEM_PIANO_ARPS[bar][beat16];
      if (pNote > 0) host.playGrandPiano(m2f(pNote), human(2), stepDur * 4.5, 0.09, 0.1);
      // Building snare/kick crescendo -> drum fill before explosion at bar 8
      if (barIdx === 7 && beat16 >= 12) {
        this.playTomHit(host, 210 - (beat16 - 12) * 32, t, 0.26, (beat16 - 13.5) * 0.35);
      } else {
        if (beat16 % 4 === 0) this.playElectronicKick(host, t, 0.24 + p * 0.12);
        if (barIdx >= 6 && beat16 % 2 === 0) host.playAcousticSnare(t, 0.13 + p * 0.12, false);
        else if (beat16 === 4 || beat16 === 12) host.playAcousticSnare(t, 0.15, false);
      }
      if (beat16 % 4 === 0 && barIdx >= 6) {
        this.playPowerChordStack(host, h.root + 12, t, stepDur * 3.2, 0.055 + p * 0.035, true);
      }
      return;
    }

    // --- Emotional Piano Breakdown Bridge ---
    if (inBridge) {
      const bLocal = isSuper ? barIdx - 24 : barIdx - 36;
      const p = (bLocal + beat16 / 16) / 8;
      if (beat16 === 0) {
        host.playWarmCello(m2f(h.root), t, stepDur * 15.8, 0.145);
        host.playStringEnsemble(chordFreqs, t, stepDur * 16.0, 0.044 + p * 0.028);
        if (bLocal >= 4) {
          host.playSymphonicChoir(m2f(h.notes[2] + 12), t, stepDur * 14, 0.058);
          host.playFrenchHorn(m2f(h.notes[0]), t, stepDur * 12, 0.068);
        }
        if (bLocal === 4) {
          this.playRiserSweep(host, t, stepDur * 64, 0.1);
          host.playTimpaniRoll(m2f(h.root), t, 0.24);
        }
      }
      const pNote = ANTHEM_PIANO_ARPS[bar][beat16];
      if (pNote > 0) host.playGrandPiano(m2f(pNote), human(3), stepDur * 6.0, 0.1, -0.15 + (beat16 / 16) * 0.3);
      if (beat16 === 2 || beat16 === 6 || beat16 === 10 || beat16 === 14) {
        host.playCleanElectricGuitar(m2f(h.notes[(beat16 - 2) / 4] + 12), human(4), stepDur * 4.0, 0.058, 0.34);
      }
      if (isSuper) {
        // Keep Super Sonic adrenaline pulsing through the bridge!
        if (beat16 === 0 || beat16 === 6 || beat16 === 8 || beat16 === 14) {
          this.playElectronicKick(host, t, 0.27 + p * 0.12);
        }
        if (beat16 === 4 || beat16 === 12) {
          host.playAcousticSnare(t, 0.18 + p * 0.08, false);
        }
        if (beat16 % 2 === 1) {
          host.playAcousticHat(human(1.5), 0.038 + p * 0.018, beat16 === 15);
          this.playCyberArp(host, m2f(h.notes[(beat16 + bLocal) % h.notes.length] + 24), t, stepDur * 1.4, 0.044 + p * 0.014, beat16 % 4 === 1 ? -0.52 : 0.52, 4100);
        }
        if (bLocal >= 2 && beat16 % 2 === 0) {
          const oct = beat16 % 4 === 2 ? 12 : 0;
          host.playFretlessBass(m2f(h.root + oct), t, stepDur * 1.75, 0.21 + p * 0.05);
        }
        if (bLocal === 7 && beat16 >= 10) {
          this.playTomHit(host, 230 - (beat16 - 10) * 24, t, 0.28, (beat16 - 12.5) * 0.34);
        }
      } else if (bLocal >= 4) {
        if (beat16 % 4 === 0) this.playElectronicKick(host, t, 0.24 + p * 0.12);
        if (bLocal >= 6 && beat16 % 2 === 0 && !(bLocal === 7 && beat16 >= 12)) {
          host.playAcousticSnare(t, 0.14 + p * 0.1, false);
        }
        if (bLocal === 7 && beat16 >= 12) {
          this.playTomHit(host, 200 - (beat16 - 12) * 30, t, 0.27, (beat16 - 13.5) * 0.38);
        }
      }
      return;
    }

    // --- Verse (Chugging tension) & Pre-Chorus Lift ---
    if (inVerse || inPre) {
      const palm = inVerse;
      if (beat16 === 0) {
        if (inVerse && bar === 0) host.playAcousticCrash(t, 0.1, -0.35);
        if (inPre && bar === 0) this.playRiserSweep(host, t, stepDur * 64, 0.09);
        host.playStringEnsemble(chordFreqs, t, stepDur * 15.2, inPre ? 0.055 : 0.036);
        host.playWarmCello(m2f(h.root), t, stepDur * 14.8, 0.13);
      }
      if (beat16 === 0 || beat16 === 3 || beat16 === 6 || beat16 === 8 || beat16 === 11) {
        this.playElectronicKick(host, t, inPre ? 0.35 : 0.31);
      }
      if (beat16 === 4 || beat16 === 12) {
        host.playAcousticSnare(t, 0.23, false);
      } else if (inPre && barIdx === 27 && beat16 >= 8) {
        host.playAcousticSnare(t, 0.18 + (beat16 - 8) * 0.015, false);
      }
      if (beat16 % 2 === 0) host.playAcousticHat(human(2), 0.038, beat16 === 14);
      // Tight palm-muted cyber-metal guitar chugs
      const chug = beat16 === 0 || beat16 === 2 || beat16 === 3 || beat16 === 6 || beat16 === 8 || beat16 === 10 || beat16 === 14;
      if (chug) {
        host.playFretlessBass(m2f(h.root), t, stepDur * 2.0, 0.24);
        this.playPowerChordStack(host, h.root + 12, t, stepDur * (palm ? 1.55 : 3.4), palm ? 0.072 : 0.088, palm);
      }
      if (beat16 % 4 === 0) {
        this.playCyberArp(host, m2f(h.notes[beat16 / 4] + 24), t, stepDur * 1.9, 0.038, beat16 % 8 === 0 ? -0.45 : 0.45, 2900);
      }
      const mel = ANTHEM_RIFF_LEAD[bar][beat16];
      if (mel > 0 && (inPre || beat16 < 10)) {
        host.playLeadGuitar(m2f(mel - (inVerse ? 12 : 0)), t, stepDur * 3.8, inPre ? 0.086 : 0.068, 0.1);
      }
      return;
    }

    // --- Explosive Full-Band Riff, Anthemic Chorus 1/2 & Turnaround ---
    const isPeak = inChorus2 || inTurn;
    const isChorus = inChorus1 || inChorus2;
    if (beat16 === 0) {
      if (bar === 0 || (isChorus && bar === 4)) {
        this.playImpactDrop(host, t, isPeak ? 0.34 : 0.28, false);
        host.playAcousticCrash(t, 0.14, -0.38);
        host.playAcousticCrash(t, 0.14, 0.38);
      }
      host.playWarmCello(m2f(h.root), t, stepDur * 15.5, 0.155);
      host.playStringEnsemble(chordFreqs, t, stepDur * 15.6, isPeak ? 0.062 : 0.048);
      host.playSymphonicChoir(m2f(h.notes[2] + (isPeak ? 12 : 0)), t, stepDur * 14.5, isPeak ? 0.072 : 0.052);
      host.playFrenchHorn(m2f(h.notes[0]), t, stepDur * 12, isPeak ? 0.078 : 0.062);
      this.playSupersawPad(host, chordFreqs, t, stepDur * 15.0, isPeak ? 0.068 : 0.052, isPeak ? 3600 : 2800, true);
      if (isChorus) {
        host.playGrandPianoChord(chordFreqs, t, stepDur * 7.5, 0.072);
      }
    }

    // Double-kick rock/metal drums (extra turbo breakbeat & hi-hats for Super Sonic!)
    const kickHit = isSuper
      ? beat16 === 0 || beat16 === 2 || beat16 === 3 || beat16 === 5 || beat16 === 6 || beat16 === 8 || beat16 === 10 || beat16 === 11 || beat16 === 13 || beat16 === 14
      : beat16 === 0 || beat16 === 2 || beat16 === 3 || beat16 === 6 || beat16 === 8 || beat16 === 10 || beat16 === 11;
    if (kickHit) {
      this.playElectronicKick(host, t, isSuper ? (isPeak ? 0.44 : 0.4) : isPeak ? 0.39 : 0.35);
    }
    if (beat16 === 4 || beat16 === 12) {
      host.playAcousticSnare(t, isSuper ? 0.3 : 0.26, false);
    } else if (isSuper && (beat16 === 15 || (bar % 4 === 3 && beat16 === 14))) {
      host.playAcousticSnare(t, 0.19, true);
    }
    if (bar === 7 && beat16 >= 12) {
      this.playTomHit(host, 210 - (beat16 - 12) * 28, t, isSuper ? 0.29 : 0.25, (beat16 - 13.5) * 0.38);
    }
    if (isSuper) {
      if (beat16 % 4 === 0 && (bar === 0 || bar === 2 || bar === 4 || bar === 6)) {
        host.playAcousticCrash(t, isPeak ? 0.12 : 0.095, bar % 4 === 0 ? -0.4 : 0.4);
      }
      host.playAcousticHat(human(1), beat16 % 2 === 1 ? 0.058 : 0.036, beat16 === 7 || beat16 === 15);
      if (beat16 % 2 === 0) host.playAcousticRide(t, isPeak ? 0.072 : 0.058);
    } else if (beat16 % 2 === 0) {
      host.playAcousticRide(t, isPeak ? 0.064 : 0.05);
    }

    // Wide dual-tracked power chords & driving octave bass
    if (isSuper && beat16 % 2 === 0) {
      // Pumping octave-jumping bassline every 8th note!
      const bassOct = beat16 % 4 === 2 ? 12 : 0;
      host.playFretlessBass(m2f(h.root + bassOct), t, stepDur * 1.75, isPeak ? 0.29 : 0.26);
    }
    const strike = isChorus
      ? isSuper
        ? beat16 === 0 || beat16 === 3 || beat16 === 6 || beat16 === 8 || beat16 === 10 || beat16 === 12 || beat16 === 14
        : beat16 === 0 || beat16 === 4 || beat16 === 8 || beat16 === 12 || beat16 === 14
      : beat16 === 0 || beat16 === 2 || beat16 === 3 || beat16 === 6 || beat16 === 8 || beat16 === 10 || beat16 === 14;
    if (strike) {
      if (!isSuper) {
        host.playFretlessBass(m2f(h.root), t, stepDur * (isChorus ? 3.2 : 2.1), 0.26);
      }
      this.playPowerChordStack(
        host,
        h.root + 12,
        t,
        stepDur * (isChorus ? 3.6 : 2.4),
        isSuper ? (isPeak ? 0.112 : 0.098) : isPeak ? 0.098 : 0.086,
        !isChorus && beat16 % 4 !== 0
      );
      if (isSuper && isChorus && (beat16 === 0 || beat16 === 6 || beat16 === 10 || beat16 === 14)) {
        this.playSupersawPad(host, chordFreqs, t, stepDur * 3.0, isPeak ? 0.068 : 0.056, 4400, true);
      }
    }

    // Sparkling high cyber counter-arpeggio (constant 16ths for Super Sonic!)
    if (isSuper || (isChorus && beat16 % 2 === 1)) {
      const arpVol = isSuper ? (isChorus ? (isPeak ? 0.066 : 0.056) : 0.048) : isPeak ? 0.055 : 0.042;
      const octUp = isSuper && beat16 % 4 === 3 ? 36 : 24;
      this.playCyberArp(
        host,
        m2f(h.notes[(beat16 + bar) % h.notes.length] + octUp),
        t,
        stepDur * 1.15,
        arpVol,
        beat16 % 2 === 0 ? -0.58 : 0.58,
        isSuper ? 4800 : 3900
      );
    }

    // Soaring octave-doubled anthem lead (Guitar + Bright Synth + Octave Trance + Solo Violin)
    const leadRow = inRiff
      ? ANTHEM_RIFF_LEAD[bar]
      : inChorus2
      ? ANTHEM_CHORUS_LEAD_HIGH[bar]
      : ANTHEM_CHORUS_LEAD[bar];
    const mel = leadRow[beat16];
    if (mel > 0) {
      host.playLeadGuitar(m2f(mel), t, stepDur * 4.5, isSuper ? (isPeak ? 0.118 : 0.104) : isPeak ? 0.105 : 0.092, 0.14);
      this.playTranceLead(host, m2f(mel), t, stepDur * 3.8, isSuper ? (isPeak ? 0.088 : 0.072) : isPeak ? 0.072 : 0.056, -0.18);
      if (isSuper && isChorus) {
        this.playTranceLead(host, m2f(mel + 12), human(2), stepDur * 2.8, isPeak ? 0.05 : 0.04, 0.28);
      }
      if (isChorus) {
        host.playSoloViolin(m2f(mel), human(4), stepDur * 4.8, isSuper ? 0.068 : 0.058, -0.24);
      }
    }
  }

  // ===========================================================================
  // 4. TITLE THEME — Full 48-Bar Cinematic Piano -> Heroic Rock Anthem
  //    Inspired by the emotional arc of reference #2:
  //    0-15  Intimate arpeggiated piano & warm evolving strings
  //    16-23 Rising duet (flute/violin/french horn + soft percussion pulse)
  //    24-31 Dramatic crescendo & snare/riser build
  //    32-47 Full heroic orchestral-rock climax before serene resolution
  // ===========================================================================
  private scheduleTitleAnthem(
    host: SoundtrackHost,
    barIdx: number,
    beat16: number,
    t: number,
    stepDur: number,
    human: (ms: number) => number
  ): void {
    const bar = barIdx % 8;
    const isClimax = barIdx >= 32;
    const h = (isClimax ? ANTHEM_CHORUS : ANTHEM_VERSE)[bar];
    const chordFreqs = h.notes.map(m2f);

    if (barIdx < 16) {
      // Quiet emotional piano & warm string swell
      const lift = barIdx / 16;
      if (beat16 === 0) {
        host.playWarmCello(m2f(h.root), t, stepDur * 15.8, 0.105 + lift * 0.03);
        host.playStringEnsemble(chordFreqs, t, stepDur * 16.0, 0.026 + lift * 0.024);
        if (barIdx >= 8) host.playFrenchHorn(m2f(h.notes[1]), t, stepDur * 13, 0.042);
      }
      const pNote = ANTHEM_PIANO_ARPS[bar][beat16];
      if (pNote > 0) {
        host.playGrandPiano(m2f(pNote), human(4), stepDur * 7.5, 0.095 + lift * 0.015, -0.2 + (beat16 / 16) * 0.4);
      }
      if (barIdx >= 8 && beat16 === 0) {
        host.playConcertFlute(m2f(h.notes[2] + 12), human(6), stepDur * 9.5, 0.055, true);
      }
      if (barIdx >= 8 && (beat16 === 0 || beat16 === 8)) {
        host.playConcertHarp(m2f(h.notes[3] + 12), human(5), stepDur * 8.0, 0.042);
      }
      return;
    }

    if (barIdx < 24) {
      // Rising acoustic/orchestral movement
      if (beat16 === 0) {
        host.playWarmCello(m2f(h.root), t, stepDur * 15.8, 0.14);
        host.playStringEnsemble(chordFreqs, t, stepDur * 16.0, 0.048);
        host.playFrenchHorn(m2f(h.notes[0]), t, stepDur * 13, 0.056);
        host.playSymphonicChoir(m2f(h.notes[2]), t, stepDur * 14, 0.042);
      }
      const pNote = ANTHEM_PIANO_ARPS[bar][beat16];
      if (pNote > 0) host.playGrandPiano(m2f(pNote), human(3), stepDur * 6.0, 0.095, 0.08);
      if (beat16 === 0 || beat16 === 10) host.playAcousticKick(t, 0.18);
      if (beat16 === 8) host.playSoftBrushSnare(t, 0.085);
      if (beat16 % 4 === 2) host.playAcousticRide(t, 0.032);
      const mel = ANTHEM_RIFF_LEAD[bar][beat16];
      if (mel > 0 && beat16 % 2 === 0) {
        host.playSoloViolin(m2f(mel), human(5), stepDur * 6.5, 0.068, -0.2);
      }
      return;
    }

    if (barIdx < 32) {
      // Building crescendo into the heroic climax
      const p = (barIdx - 24 + beat16 / 16) / 8;
      if (beat16 === 0) {
        host.playWarmCello(m2f(h.root), t, stepDur * 15.8, 0.15);
        host.playStringEnsemble(chordFreqs, t, stepDur * 16.0, 0.055 + p * 0.025);
        host.playSymphonicChoir(m2f(h.notes[2]), t, stepDur * 14, 0.055);
        if (barIdx === 28) {
          this.playRiserSweep(host, t, stepDur * 64, 0.095);
          host.playTimpaniRoll(m2f(h.root), t, 0.22);
        }
      }
      const pNote = ANTHEM_PIANO_ARPS[bar][beat16];
      if (pNote > 0) host.playGrandPiano(m2f(pNote), human(2), stepDur * 5.0, 0.095, 0);
      if (beat16 === 0 || beat16 === 6 || beat16 === 10) host.playAcousticKick(t, 0.22 + p * 0.1);
      if (beat16 === 4 || beat16 === 12 || (barIdx >= 30 && beat16 % 2 === 0 && !(barIdx === 31 && beat16 >= 12))) {
        host.playAcousticSnare(t, 0.12 + p * 0.1, false);
      }
      if (barIdx === 31 && beat16 >= 12) {
        this.playTomHit(host, 195 - (beat16 - 12) * 28, t, 0.22, (beat16 - 13.5) * 0.3);
      }
      if (barIdx >= 28 && (beat16 === 0 || beat16 === 8)) {
        this.playPowerChordStack(host, h.root + 12, t, stepDur * 6.0, 0.055 + p * 0.03, true);
      }
      return;
    }

    // Bars 32..47: Soaring Heroic Rock-Orchestral Climax
    const fadingOut = barIdx >= 44;
    const scale = fadingOut ? Math.max(0.35, 1 - (barIdx - 44 + beat16 / 16) / 4.5) : 1;
    if (beat16 === 0) {
      if (barIdx === 32 || barIdx === 40) {
        this.playImpactDrop(host, t, 0.3, false);
        host.playAcousticCrash(t, 0.13, -0.35);
        host.playAcousticCrash(t, 0.13, 0.35);
      }
      host.playWarmCello(m2f(h.root), t, stepDur * 15.5, 0.15 * scale);
      host.playStringEnsemble(chordFreqs, t, stepDur * 15.8, 0.058 * scale);
      host.playSymphonicChoir(m2f(h.notes[2] + 12), t, stepDur * 14, 0.062 * scale);
      host.playFrenchHorn(m2f(h.notes[0]), t, stepDur * 12, 0.068 * scale);
      this.playSupersawPad(host, chordFreqs, t, stepDur * 15.2, 0.054 * scale, 2900, true);
      host.playGrandPianoChord(chordFreqs, t, stepDur * 7.5, 0.068);
    }
    if (!fadingOut) {
      if (beat16 === 0 || beat16 === 6 || beat16 === 10) this.playElectronicKick(host, t, 0.31);
      if (beat16 === 4 || beat16 === 12) host.playAcousticSnare(t, 0.21, false);
      if (beat16 % 2 === 0) host.playAcousticRide(t, 0.044);
      if (beat16 === 0 || beat16 === 4 || beat16 === 8 || beat16 === 12) {
        this.playPowerChordStack(host, h.root + 12, t, stepDur * 4.2, 0.082 * scale, false);
        host.playFretlessBass(m2f(h.root), t, stepDur * 3.8, 0.22 * scale);
      }
    } else if (beat16 % 4 === 0) {
      const pNote = ANTHEM_PIANO_ARPS[bar][beat16];
      if (pNote > 0) host.playGrandPiano(m2f(pNote), human(4), stepDur * 8.0, 0.09, 0);
    }
    const mel = (barIdx >= 40 ? ANTHEM_CHORUS_LEAD_HIGH : ANTHEM_CHORUS_LEAD)[bar][beat16];
    if (mel > 0) {
      host.playLeadGuitar(m2f(mel), t, stepDur * 4.5, 0.084 * scale, 0.12);
      host.playSoloViolin(m2f(mel), human(4), stepDur * 4.8, 0.058 * scale, -0.2);
    }
  }

  // ===========================================================================
  // 5. KRONOS ISLAND — Full 48-Bar Open-World Cinematic Exploration Theme
  //    0-7 Intro | 8-15 Verse A | 16-23 Lifting Chorus | 24-31 Acoustic Bridge | 32-39 Full Horizon Chorus | 40-47 Outro/Return
  // ===========================================================================
  private scheduleKronosFull(
    host: SoundtrackHost,
    barIdx: number,
    beat16: number,
    weather: WeatherType,
    intensity: number,
    t: number,
    stepDur: number,
    human: (ms: number) => number
  ): void {
    const bar = barIdx % 8;
    const section = Math.floor(barIdx / 8); // 0..5
    const isChorus = section === 2 || section === 4;
    const isBridge = section === 3;
    const h = (isChorus ? KRONOS_PROG_B : KRONOS_PROG_A)[bar];
    const chordFreqs = h.notes.map(m2f);
    const drive = Math.max(intensity, isChorus ? 0.55 : 0.25);

    if (beat16 === 0) {
      host.playWarmCello(m2f(h.root), t, stepDur * 15.2, 0.12 + drive * 0.04);
      host.playStringEnsemble(chordFreqs, t, stepDur * 15.6, isChorus ? 0.054 : isBridge ? 0.04 : 0.03);
      if (isChorus || drive > 0.6) {
        host.playFrenchHorn(m2f(h.notes[1]), t, stepDur * 12, 0.05);
      }
      if (section === 4) {
        host.playSymphonicChoir(m2f(h.notes[2]), t, stepDur * 13, 0.045);
        if (bar === 0) host.playAcousticCrash(t, 0.09, -0.3);
      }
    }

    // Acoustic guitar picking
    const pick: Record<number, number> = { 0: 0, 2: 1, 4: 2, 6: 3, 8: 1, 10: 2, 12: 3, 14: 2 };
    if (beat16 in pick && (section !== 0 || beat16 % 4 === 0)) {
      host.playAcousticGuitar(m2f(h.notes[pick[beat16]]), human(5), stepDur * 4.4, beat16 % 4 === 0 ? 0.072 : 0.048, -0.35, false);
    }

    // Piano/Rhodes harmonic sparkle
    if (beat16 === 0 || (isChorus && beat16 === 8)) {
      host.playRhodesChord(chordFreqs.slice(0, 3), human(3), stepDur * 6.5, 0.048, 0.3);
    }
    if ((weather === 'starfall' || isBridge || isChorus) && (beat16 === 3 || beat16 === 11)) {
      host.playConcertHarp(m2f(h.notes[beat16 === 3 ? 3 : 2] + 12), human(4), stepDur * 6, 0.048);
    }

    // Subtle modern pulse underneath when running fast or in chorus
    if (section > 0 && !isBridge && (beat16 === 0 || beat16 === 6 || beat16 === 10 || (beat16 === 14 && bar % 2 === 1))) {
      host.playFretlessBass(m2f(beat16 === 14 ? h.root + 7 : h.root), human(2), stepDur * 4.2, 0.16 + drive * 0.06);
    }
    if (isChorus && beat16 % 2 === 1 && drive > 0.52) {
      this.playCyberArp(host, m2f(h.notes[(beat16 + bar) % h.notes.length] + 24), t, stepDur * 1.4, 0.032, beat16 % 4 === 1 ? -0.45 : 0.45, 2900);
    }

    // Melody
    const mel = (isChorus ? KRONOS_MEL_CHORUS : KRONOS_MEL_A)[bar][beat16];
    if (mel > 0 && section > 0) {
      host.playGrandPiano(m2f(mel), human(3), stepDur * 6.0, 0.1, (mel - 72) * 0.02);
      if (isChorus || drive > 0.48) {
        host.playConcertFlute(m2f(mel), human(5), stepDur * 5.2, 0.066, true);
      }
      if (section === 4) {
        host.playSoloViolin(m2f(mel), human(6), stepDur * 5.5, 0.052, -0.2);
      }
    }

    // Drums scale organically with speed + section
    if (!isBridge && section > 0) {
      if (drive > 0.2 && (beat16 === 0 || beat16 === 10 || (isChorus && beat16 === 6))) {
        host.playAcousticKick(t, 0.16 + drive * 0.15);
      }
      if (drive > 0.28 && (beat16 === 4 || beat16 === 12)) {
        if (drive < 0.5) host.playSoftBrushSnare(t, 0.075);
        else host.playAcousticSnare(t, 0.12 + drive * 0.09, false);
      }
      if (drive > 0.36 && beat16 % 2 === 0) {
        host.playAcousticHat(human(4), beat16 % 4 === 2 ? 0.038 : 0.022, beat16 === 14 && isChorus);
      }
    }
  }

  // ===========================================================================
  // 6. ARES RUINED CYBER CITY — Full 48-Bar Neon Cyber-Soul / Breakbeat Theme
  // ===========================================================================
  private scheduleAresFull(
    host: SoundtrackHost,
    barIdx: number,
    beat16: number,
    intensity: number,
    t: number,
    stepDur: number,
    human: (ms: number) => number
  ): void {
    const bar = barIdx % 8;
    const section = Math.floor(barIdx / 8); // 0..5
    const isChorus = section === 2 || section === 4;
    const isBreak = section === 3;
    const h = (isChorus ? ARES_PROG_B : ARES_PROG_A)[bar];
    const chordFreqs = h.notes.map(m2f);

    if (beat16 === 0) {
      host.playRhodesChord(chordFreqs, t, stepDur * 15.2, 0.068, -0.18);
      host.playStringEnsemble(chordFreqs, t, stepDur * 15.8, isChorus ? 0.05 : 0.032);
      if (isChorus) {
        this.playSupersawPad(host, chordFreqs, t, stepDur * 15.0, 0.052, 2200 + intensity * 1600, true);
        host.playSymphonicChoir(m2f(h.notes[2]), t, stepDur * 13, 0.044);
      }
      if (section === 4 && bar === 0) host.playAcousticCrash(t, 0.1, 0.3);
    }

    // Delayed clean electric guitar licks
    if (beat16 === 2 || beat16 === 6 || beat16 === 10 || beat16 === 13) {
      const idx = beat16 === 2 ? 0 : beat16 === 6 ? 2 : beat16 === 10 ? 3 : 1;
      host.playCleanElectricGuitar(m2f(h.notes[idx] + 12), human(4), stepDur * 4.2, 0.058, 0.36);
    }

    // Vocal chop groove during Ares breakdown
    if (isBreak && [0, 3, 6, 10, 14].includes(beat16)) {
      this.playVocalChopStab(host, m2f(h.notes[(beat16 + bar) % h.notes.length] + 12), t, stepDur * 1.4, 0.072, (beat16 + bar) % 3, beat16 % 4 < 2 ? -0.3 : 0.3);
    }

    // Warm sub/fretless groove
    if (beat16 === 0 || beat16 === 3 || beat16 === 6 || beat16 === 10 || beat16 === 14) {
      const bMidi = beat16 === 14 ? h.root + 7 : h.root;
      if (isChorus && intensity > 0.45) {
        this.playSubPulseBass(host, m2f(bMidi), t, stepDur * 2.1, 0.21, 1050, beat16 === 0);
      } else {
        host.playFretlessBass(m2f(bMidi), t, stepDur * 3.8, 0.2);
      }
    }

    const mel = (isChorus ? ARES_MEL_CHORUS : ARES_MEL_A)[bar][beat16];
    if (mel > 0 && section > 0) {
      host.playGrandPiano(m2f(mel), human(3), stepDur * 6.5, 0.095, 0.08);
      if (isChorus) {
        this.playTranceLead(host, m2f(mel), t, stepDur * 3.5, 0.068, 0.16);
        host.playSoloViolin(m2f(mel), human(6), stepDur * 5.6, 0.056, -0.24);
      }
    }

    if (!isBreak && section > 0) {
      if (beat16 === 0 || beat16 === 6 || beat16 === 10 || (beat16 === 14 && bar % 2 === 1)) {
        this.playElectronicKick(host, t, isChorus ? 0.3 : 0.24);
      }
      if (beat16 === 4 || beat16 === 12) this.playElectronicSnare(host, t, isChorus ? 0.22 : 0.17);
      else if (beat16 === 7 || beat16 === 9 || beat16 === 15) host.playAcousticSnare(t, 0.055, true);
      if (beat16 % 2 === 0 || (isChorus && beat16 % 4 === 3)) {
        host.playAcousticHat(human(4), beat16 % 4 === 2 ? 0.044 : 0.024, beat16 === 10 && bar % 2 === 1);
      }
    }
  }

  // ===========================================================================
  // MODERN ELECTRONIC, TRANCE, VOCAL-CHOP & CYBER-ROCK SYNTH VOICES
  // ===========================================================================

  private playSupersawPad(
    host: SoundtrackHost,
    freqs: number[],
    t: number,
    dur: number,
    vol: number,
    cutoff: number,
    sidechain: boolean
  ): void {
    const ctx = host.ctx;
    const safeT = Math.max(t, ctx.currentTime + 0.002);
    const active = host.isCompactAudio ? freqs.slice(0, 3) : freqs;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(Math.max(420, cutoff * 0.72), safeT);
    filter.frequency.linearRampToValueAtTime(cutoff, safeT + Math.min(0.18, dur * 0.2));
    filter.frequency.exponentialRampToValueAtTime(Math.max(360, cutoff * 0.65), safeT + dur);

    const gain = ctx.createGain();
    if (sidechain) {
      // Iconic pulsing sidechain ducking on quarter-note grid
      const beatLen = Math.max(0.14, dur / 4);
      gain.gain.setValueAtTime(Math.max(0.0001, vol * 0.18), safeT);
      for (let b = 0; b < 4; b++) {
        const bt = safeT + b * beatLen;
        if (bt >= safeT + dur) break;
        gain.gain.setValueAtTime(Math.max(0.0001, vol * 0.2), bt);
        gain.gain.linearRampToValueAtTime(vol, Math.min(bt + beatLen * 0.42, safeT + dur));
        gain.gain.linearRampToValueAtTime(vol * 0.78, Math.min(bt + beatLen * 0.94, safeT + dur));
      }
      gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);
    } else {
      gain.gain.setValueAtTime(0.0001, safeT);
      gain.gain.linearRampToValueAtTime(vol, safeT + Math.min(0.28, dur * 0.3));
      gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);
    }

    filter.connect(gain);
    host.routeToStage(gain, 0, 0.56, 0.12);

    const detunes = host.isCompactAudio ? [-9, 9] : [-14, 0, 14];
    for (let i = 0; i < active.length; i++) {
      const freq = active[i];
      if (!Number.isFinite(freq) || freq <= 0) continue;
      for (let d = 0; d < detunes.length; d++) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, safeT);
        osc.detune.setValueAtTime(detunes[d] + (i - 1.5) * 2.5, safeT);
        osc.connect(filter);
        osc.start(safeT);
        osc.stop(safeT + dur + 0.04);
      }
    }
  }

  private playTranceLead(
    host: SoundtrackHost,
    freq: number,
    t: number,
    dur: number,
    vol: number,
    pan = 0
  ): void {
    const ctx = host.ctx;
    if (!Number.isFinite(freq) || freq <= 0) return;
    const safeT = Math.max(t, ctx.currentTime + 0.002);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = host.isCompactAudio ? 'triangle' : 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.996, safeT);
    osc2.frequency.setValueAtTime(freq * 1.004, safeT);
    osc1.detune.setValueAtTime(-7, safeT);
    osc2.detune.setValueAtTime(7, safeT);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(Math.min(7200, freq * 6.5), safeT);
    filter.frequency.exponentialRampToValueAtTime(Math.max(850, freq * 2.2), safeT + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.012);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.65), safeT + Math.min(0.08, dur * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    host.routeToStage(gain, pan, 0.52, 0.28);

    osc1.start(safeT);
    osc2.start(safeT);
    osc1.stop(safeT + dur + 0.03);
    osc2.stop(safeT + dur + 0.03);
  }

  private playCyberArp(
    host: SoundtrackHost,
    freq: number,
    t: number,
    dur: number,
    vol: number,
    pan: number,
    cutoff: number
  ): void {
    const ctx = host.ctx;
    if (!Number.isFinite(freq) || freq <= 0) return;
    const safeT = Math.max(t, ctx.currentTime + 0.002);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, safeT);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2.4;
    filter.frequency.setValueAtTime(Math.min(8200, cutoff), safeT);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, cutoff * 0.24), safeT + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc.connect(filter);
    filter.connect(gain);
    host.routeToStage(gain, pan, 0.46, 0.24);

    osc.start(safeT);
    osc.stop(safeT + dur + 0.03);
  }

  // Rhythmic chopped-vocal style formant stab (no sample assets required!)
  private playVocalChopStab(
    host: SoundtrackHost,
    freq: number,
    t: number,
    dur: number,
    vol: number,
    vowelIdx: number,
    pan = 0
  ): void {
    const ctx = host.ctx;
    if (!Number.isFinite(freq) || freq <= 0) return;
    const safeT = Math.max(t, ctx.currentTime + 0.002);

    // Classic bright pop/EDM vocal formants: "Ah", "Eh", "Oh/Ee"
    const formants: Array<[number, number]> = [
      [780, 1260],
      [540, 1850],
      [440, 960],
    ];
    const [f1Hz, f2Hz] = formants[Math.abs(vowelIdx) % formants.length];

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.985, safeT);
    osc.frequency.exponentialRampToValueAtTime(freq, safeT + 0.022);

    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(f1Hz, safeT);
    f1.Q.value = 3.2;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(f2Hz, safeT);
    f2.Q.value = 4.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol * 1.45, safeT + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc.connect(f1);
    osc.connect(f2);
    f1.connect(gain);
    f2.connect(gain);
    host.routeToStage(gain, pan, 0.56, 0.26);

    osc.start(safeT);
    osc.stop(safeT + dur + 0.03);
  }

  private playSubPulseBass(
    host: SoundtrackHost,
    freq: number,
    t: number,
    dur: number,
    vol: number,
    cutoff: number,
    sidechain: boolean
  ): void {
    const ctx = host.ctx;
    if (!Number.isFinite(freq) || freq <= 0) return;
    const safeT = Math.max(t, ctx.currentTime + 0.002);

    const sub = ctx.createOscillator();
    const saw = ctx.createOscillator();
    sub.type = 'sine';
    saw.type = 'sawtooth';
    sub.frequency.setValueAtTime(freq, safeT);
    saw.frequency.setValueAtTime(freq, safeT);

    const sawGain = ctx.createGain();
    sawGain.gain.value = 0.42;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.8;
    filter.frequency.setValueAtTime(cutoff, safeT);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.28), safeT + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + (sidechain ? 0.045 : 0.008));
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    sub.connect(gain);
    saw.connect(sawGain);
    sawGain.connect(filter);
    filter.connect(gain);
    host.routeToStage(gain, 0, 0.06, 0);

    sub.start(safeT);
    saw.start(safeT);
    sub.stop(safeT + dur + 0.03);
    saw.stop(safeT + dur + 0.03);
  }

  private playReeseBass(
    host: SoundtrackHost,
    freq: number,
    t: number,
    dur: number,
    vol: number,
    cutoff: number
  ): void {
    const ctx = host.ctx;
    if (!Number.isFinite(freq) || freq <= 0) return;
    const safeT = Math.max(t, ctx.currentTime + 0.002);

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'sawtooth';
    o1.frequency.setValueAtTime(freq, safeT);
    o2.frequency.setValueAtTime(freq, safeT);
    o1.detune.setValueAtTime(-16, safeT);
    o2.detune.setValueAtTime(16, safeT);

    const shaper = ctx.createWaveShaper();
    shaper.curve = host.guitarCurve;
    shaper.oversample = 'none';

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(Math.max(240, cutoff * 1.4), safeT);
    filter.frequency.exponentialRampToValueAtTime(Math.max(140, cutoff * 0.45), safeT + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    o1.connect(shaper);
    o2.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    host.routeToStage(gain, 0, 0.14, 0);

    o1.start(safeT);
    o2.start(safeT);
    o1.stop(safeT + dur + 0.03);
    o2.stop(safeT + dur + 0.03);
  }

  private playElectronicKick(host: SoundtrackHost, t: number, vol: number): void {
    const ctx = host.ctx;
    const safeT = Math.max(t, ctx.currentTime + 0.002);
    const body = ctx.createOscillator();
    const click = ctx.createOscillator();
    const bGain = ctx.createGain();
    const cGain = ctx.createGain();

    body.type = 'sine';
    body.frequency.setValueAtTime(168, safeT);
    body.frequency.exponentialRampToValueAtTime(42, safeT + 0.105);
    bGain.gain.setValueAtTime(vol, safeT);
    bGain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.22);

    click.type = 'triangle';
    click.frequency.setValueAtTime(620, safeT);
    click.frequency.exponentialRampToValueAtTime(110, safeT + 0.018);
    cGain.gain.setValueAtTime(vol * 0.34, safeT);
    cGain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.022);

    body.connect(bGain);
    click.connect(cGain);
    host.routeToStage(bGain, 0, 0.06, 0);
    host.routeToStage(cGain, 0, 0.06, 0);

    body.start(safeT);
    click.start(safeT);
    body.stop(safeT + 0.24);
    click.stop(safeT + 0.03);
  }

  private playElectronicSnare(host: SoundtrackHost, t: number, vol: number): void {
    const ctx = host.ctx;
    const safeT = Math.max(t, ctx.currentTime + 0.002);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(215, safeT);
    body.frequency.exponentialRampToValueAtTime(135, safeT + 0.07);
    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(vol * 0.65, safeT);
    bGain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.095);

    const snap = ctx.createBufferSource();
    snap.buffer = host.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3200;
    bp.Q.value = 0.7;
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(vol * 0.95, safeT);
    sGain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.14);

    body.connect(bGain);
    snap.connect(bp);
    bp.connect(sGain);
    host.routeToStage(bGain, 0, 0.28, 0);
    host.routeToStage(sGain, 0, 0.42, 0);

    body.start(safeT);
    snap.start(safeT);
    body.stop(safeT + 0.11);
    snap.stop(safeT + 0.16);
  }

  private playTomHit(host: SoundtrackHost, freq: number, t: number, vol: number, pan = 0): void {
    const ctx = host.ctx;
    const safeT = Math.max(t, ctx.currentTime + 0.002);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.45, safeT);
    osc.frequency.exponentialRampToValueAtTime(freq, safeT + 0.085);
    gain.gain.setValueAtTime(vol, safeT);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.24);
    osc.connect(gain);
    host.routeToStage(gain, pan, 0.42, 0);
    osc.start(safeT);
    osc.stop(safeT + 0.26);
  }

  private playRiserSweep(host: SoundtrackHost, t: number, dur: number, vol: number): void {
    const ctx = host.ctx;
    const safeT = Math.max(t, ctx.currentTime + 0.002);
    const src = ctx.createBufferSource();
    src.buffer = host.noiseBuffer;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.9;
    bp.frequency.setValueAtTime(280, safeT);
    bp.frequency.exponentialRampToValueAtTime(5200, safeT + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.exponentialRampToValueAtTime(vol, safeT + Math.max(0.08, dur - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur + 0.02);

    src.connect(bp);
    bp.connect(gain);
    host.routeToStage(gain, 0, 0.56, 0);
    src.start(safeT);
    src.stop(safeT + dur + 0.04);
  }

  private playImpactDrop(host: SoundtrackHost, t: number, vol: number, reverse = false): void {
    const ctx = host.ctx;
    const safeT = Math.max(t, ctx.currentTime + 0.002);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (reverse) {
      osc.frequency.setValueAtTime(50, safeT);
      osc.frequency.exponentialRampToValueAtTime(160, safeT + 0.34);
      gain.gain.setValueAtTime(0.0001, safeT);
      gain.gain.exponentialRampToValueAtTime(vol, safeT + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.36);
      osc.connect(gain);
      host.routeToStage(gain, 0, 0.35, 0);
      osc.start(safeT);
      osc.stop(safeT + 0.38);
      return;
    }
    osc.frequency.setValueAtTime(132, safeT);
    osc.frequency.exponentialRampToValueAtTime(34, safeT + 0.62);
    gain.gain.setValueAtTime(vol, safeT);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.72);
    osc.connect(gain);
    host.routeToStage(gain, 0, 0.42, 0);
    osc.start(safeT);
    osc.stop(safeT + 0.75);
  }

  private playPowerChordStack(
    host: SoundtrackHost,
    rootMidi: number,
    t: number,
    dur: number,
    vol: number,
    palmMuted: boolean
  ): void {
    const d = palmMuted ? Math.min(dur, 0.16) : dur;
    const v = palmMuted ? vol * 0.85 : vol;
    host.playOverdriveGuitar(m2f(rootMidi), t, d, v, -0.44);
    host.playOverdriveGuitar(m2f(rootMidi + 7), t, d, v * 0.92, 0.44);
    if (!palmMuted && !host.isCompactAudio) {
      host.playOverdriveGuitar(m2f(rootMidi + 12), t, d * 0.94, v * 0.62, 0.08);
    }
  }
}

export const soundtrackComposer = new SoundtrackComposer();
