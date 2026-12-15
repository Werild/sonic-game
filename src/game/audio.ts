// Full Symphonic Orchestra & Live Hybrid Web Audio Synthesizer + Original Sonic SFX
import { WeatherType } from './types';

export type MusicMode = 'title' | 'kronos' | 'cyberspace' | 'titan' | 'super';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 256;
  const buf = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buf);
  const deg = Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

function buildConcertHallImpulse(ctx: AudioContext, durationSec = 2.6, decay = 2.9): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const impulse = ctx.createBuffer(2, length, rate);
  const chL = impulse.getChannelData(0);
  const chR = impulse.getChannelData(1);

  // Early reflections (rich wooden concert hall geometry)
  const earlyTapSamples = [0.014, 0.023, 0.037, 0.052, 0.071, 0.094];
  for (let k = 0; k < earlyTapSamples.length; k++) {
    const idx = Math.floor(earlyTapSamples[k] * rate);
    if (idx < length) {
      const amp = 0.45 * Math.pow(0.76, k);
      chL[idx] += k % 2 === 0 ? amp : amp * 0.55;
      chR[idx] += k % 2 === 1 ? amp : amp * 0.55;
    }
  }

  // Smooth warm diffused stereo tail
  let lpL = 0;
  let lpR = 0;
  const damp = 0.28;
  for (let i = 0; i < length; i++) {
    const env = Math.pow(1 - i / length, decay);
    const nL = (Math.random() * 2 - 1) * env;
    const nR = (Math.random() * 2 - 1) * env;
    lpL += (nL - lpL) * damp;
    lpR += (nR - lpR) * damp;
    chL[i] += lpL * 0.48;
    chR[i] += lpR * 0.48;
  }
  return impulse;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicToneFilter: BiquadFilterNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private hallConvolver: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private distCurve: Float32Array<ArrayBuffer> = makeDistortionCurve(26);

  // Continuous Atmospheric Rain Ambience
  private rainGain: GainNode | null = null;
  private rainIntensity = 0;

  private muted = false;
  private initialized = false;

  // Living 256-Step (16-Bar) Symphonic Sequencer State
  private mode: MusicMode = 'title';
  private cyberStageId = 'portal_1_1';
  private weather: WeatherType = 'clear';
  private intensity = 0.2;
  private step = 0;
  private nextNoteTime = 0;
  private schedulerId: number | null = null;

  public init(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Symphonic Mastering Chain: Music/SFX -> Warm Bus Compressor -> Master Gain -> Output
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.5;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.22;

      const masterGain = ctx.createGain();
      masterGain.gain.value = this.muted ? 0 : 0.62;
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      const musicToneFilter = ctx.createBiquadFilter();
      musicToneFilter.type = 'lowpass';
      musicToneFilter.frequency.value = 17500;
      musicToneFilter.connect(compressor);

      const musicBus = ctx.createGain();
      musicBus.gain.value = 0.52;
      musicBus.connect(musicToneFilter);

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.82;
      sfxBus.connect(compressor);

      // True Concert Hall Stereo Convolution Reverb Bus
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.44;
      const hallConvolver = ctx.createConvolver();
      hallConvolver.buffer = buildConcertHallImpulse(ctx, 2.6, 2.8);
      const reverbTone = ctx.createBiquadFilter();
      reverbTone.type = 'lowpass';
      reverbTone.frequency.value = 4600;
      const reverbWet = ctx.createGain();
      reverbWet.gain.value = 0.68;

      reverbSend.connect(hallConvolver);
      hallConvolver.connect(reverbTone);
      reverbTone.connect(reverbWet);
      reverbWet.connect(musicToneFilter);

      const noiseLen = Math.floor(ctx.sampleRate * 2.0);
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        ch[i] = Math.random() * 2 - 1;
      }

      // Looping atmospheric rain noise chain
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      const rainBand = ctx.createBiquadFilter();
      rainBand.type = 'bandpass';
      rainBand.frequency.value = 1150;
      rainBand.Q.value = 0.55;
      const rainLp = ctx.createBiquadFilter();
      rainLp.type = 'lowpass';
      rainLp.frequency.value = 2900;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainBand);
      rainBand.connect(rainLp);
      rainLp.connect(rainGain);
      rainGain.connect(compressor);
      rainSrc.start();

      this.compressor = compressor;
      this.masterGain = masterGain;
      this.musicBus = musicBus;
      this.musicToneFilter = musicToneFilter;
      this.sfxBus = sfxBus;
      this.reverbSend = reverbSend;
      this.hallConvolver = hallConvolver;
      this.noiseBuffer = noiseBuf;
      this.rainGain = rainGain;
      this.initialized = true;

      this.nextNoteTime = ctx.currentTime + 0.08;
      this.startSequencer();
    } catch {
      // AudioContext unavailable
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.62, this.ctx.currentTime, 0.05);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setWeather(weather: WeatherType, rainLevel: number, mutedByStage = false): void {
    this.weather = weather;
    const targetRain = mutedByStage || this.muted ? 0 : Math.max(0, Math.min(1, rainLevel));
    this.rainIntensity = targetRain;
    if (this.ctx && this.rainGain) {
      this.rainGain.gain.setTargetAtTime(targetRain * 0.085, this.ctx.currentTime, 0.35);
    }
    if (this.ctx && this.musicToneFilter) {
      const targetCutoff =
        this.mode === 'kronos' && weather === 'rain'
          ? 6400
          : this.mode === 'kronos' && weather === 'cloudy'
          ? 10500
          : 17500;
      this.musicToneFilter.frequency.setTargetAtTime(targetCutoff, this.ctx.currentTime, 0.45);
    }
  }

  public setMusicMode(mode: MusicMode, intensity = 0.4, cyberStageId?: string): void {
    const nextStageId = cyberStageId ?? this.cyberStageId;
    if (this.mode !== mode || (mode === 'cyberspace' && this.cyberStageId !== nextStageId)) {
      this.mode = mode;
      this.cyberStageId = nextStageId;
      this.step = 0;
    }
    this.intensity = Math.max(0, Math.min(1, intensity));
  }

  private startSequencer(): void {
    if (this.schedulerId !== null) window.clearInterval(this.schedulerId);
    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      if (this.nextNoteTime < this.ctx.currentTime - 0.14) {
        this.nextNoteTime = this.ctx.currentTime + 0.04;
      }
      const scheduleAhead = 0.15;
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAhead) {
        const bpm =
          this.mode === 'title'
            ? 78
            : this.mode === 'kronos'
            ? 92
            : this.mode === 'cyberspace'
            ? this.cyberStageId === 'portal_1_1'
              ? 144
              : this.cyberStageId === 'portal_1_2'
              ? 136
              : this.cyberStageId === 'portal_1_3'
              ? 152
              : this.cyberStageId === 'portal_1_4'
              ? 132
              : this.cyberStageId === 'portal_1_5'
              ? 148
              : 156
            : this.mode === 'titan'
            ? 154
            : 158;
        const secPer16th = 60 / bpm / 4;
        const swing =
          this.step % 2 === 1 && (this.mode === 'cyberspace' || this.mode === 'kronos')
            ? secPer16th * 0.055
            : 0;
        this.scheduleStep(this.step, this.nextNoteTime + swing);
        this.nextNoteTime += secPer16th;
        this.step = (this.step + 1) % 256; // Full 16-bar symphonic form (A + B crescendo)
      }
    }, 35);
  }

  private scheduleStep(step: number, t: number): void {
    const bar16 = Math.floor(step / 16); // 0..15
    const bar = bar16 % 8; // 0..7
    const isSecondCycle = bar16 >= 8; // Grand symphonic tutti variation in bars 8..15
    const beat16 = step % 16;
    const isBSection = bar >= 4;

    if (this.mode === 'title') {
      // SYMPHONY NO. 1 — "Aria of the Starfall" (78 BPM, 16-bar Orchestral Overture)
      // Em9 -> Cmaj7 -> G6 -> Dsus4 | Am9 -> Fmaj7 -> Cadd9 -> B7sus4
      const roots = [40, 36, 43, 38, 33, 41, 36, 35];
      const chords = [
        [52, 59, 62, 66],
        [48, 55, 59, 64],
        [55, 59, 62, 67],
        [50, 57, 62, 67],
        [57, 60, 64, 67],
        [53, 57, 60, 64],
        [48, 55, 60, 64],
        [47, 54, 57, 64],
      ];
      const pianoMel = [
        [71, 0, 0, 74, 76, 0, 0, 74, 71, 0, 67, 0, 0, 0, 0, 0],
        [72, 0, 0, 71, 67, 0, 0, 64, 67, 0, 71, 0, 0, 0, 0, 0],
        [74, 0, 0, 79, 78, 0, 74, 0, 71, 0, 69, 0, 0, 0, 0, 0],
        [69, 0, 71, 0, 74, 0, 76, 0, 74, 0, 0, 0, 71, 0, 0, 0],
        [76, 0, 0, 79, 81, 0, 79, 0, 76, 0, 72, 0, 0, 0, 0, 0],
        [77, 0, 0, 76, 72, 0, 69, 0, 72, 0, 76, 0, 0, 0, 0, 0],
        [79, 0, 0, 76, 74, 0, 72, 0, 74, 0, 76, 0, 0, 0, 0, 0],
        [78, 0, 76, 0, 74, 0, 71, 0, 74, 0, 0, 0, 0, 0, 0, 0],
      ];

      if (beat16 === 0) {
        // Warm Cello & Contrabass foundation + Lush String Orchestra pad
        this.playCelloContrabass(midiToFreq(roots[bar]), t, 2.9, isSecondCycle ? 0.14 : 0.105);
        chords[bar].forEach((m) =>
          this.playStringSection(midiToFreq(m), t, 3.05, isSecondCycle ? 0.044 : 0.032, true)
        );
        // Noble French Horn harmony in B section & 2nd cycle
        if (isBSection || isSecondCycle) {
          this.playFrenchHornBrass(midiToFreq(chords[bar][1]), t, 2.4, isSecondCycle ? 0.048 : 0.034);
          this.playSymphonicChoir(midiToFreq(chords[bar][2]), t, 2.8, isSecondCycle ? 0.042 : 0.026);
        }
        if (isSecondCycle && (bar === 0 || bar === 4)) {
          this.playTimpaniHit(midiToFreq(roots[bar]), t, 0.24);
          this.playCrashCymbal(t, 0.06);
        }
      }
      // Flowing Concert Harp arpeggios every 8th note
      if (beat16 % 2 === 0) {
        const harpIdx = Math.floor(beat16 / 2) % 4;
        const octave = beat16 >= 8 ? 12 : 0;
        this.playConcertHarp(midiToFreq(chords[bar][harpIdx] + octave), t, 1.45, 0.048);
      }
      const mel = pianoMel[bar][beat16];
      if (mel > 0) {
        this.playPianoVoice(midiToFreq(mel), t, 2.1, 0.095);
        if ((isBSection || isSecondCycle) && (beat16 === 0 || beat16 === 4 || beat16 === 8)) {
          // Solo Violin soaring octave melody
          this.playStringSection(midiToFreq(mel + (isSecondCycle ? 12 : 0)), t, 1.45, 0.055, true);
        }
      }
      return;
    }

    if (this.mode === 'kronos') {
      // KRONOS ISLAND PASTORAL SYMPHONY (92 BPM, 16-bar Open-World Score)
      // Fmaj9 -> G6 -> Em7 -> Am9 | Dm9 -> G13 -> Cmaj9 -> E7sus4
      const roots = [41, 43, 40, 45, 38, 43, 36, 40];
      const chords = [
        [53, 57, 60, 67],
        [55, 59, 62, 67],
        [52, 55, 59, 62],
        [57, 60, 64, 71],
        [50, 53, 57, 64],
        [55, 59, 64, 69],
        [48, 55, 59, 62],
        [52, 57, 59, 64],
      ];
      const melody8 = [
        [72, 0, 0, 76, 79, 0, 0, 76, 72, 0, 69, 0, 67, 0, 0, 0],
        [71, 0, 0, 74, 79, 0, 0, 74, 71, 0, 67, 0, 69, 0, 0, 0],
        [71, 0, 0, 76, 74, 0, 71, 0, 67, 0, 69, 0, 71, 0, 0, 0],
        [72, 0, 0, 74, 76, 0, 79, 0, 76, 0, 0, 0, 72, 0, 0, 0],
        [77, 0, 0, 76, 74, 0, 72, 0, 69, 0, 72, 0, 74, 0, 0, 0],
        [79, 0, 0, 76, 74, 0, 71, 0, 74, 0, 76, 0, 79, 0, 0, 0],
        [81, 0, 0, 79, 76, 0, 74, 0, 72, 0, 74, 0, 76, 0, 0, 0],
        [76, 0, 0, 74, 71, 0, 69, 0, 71, 0, 74, 0, 76, 0, 0, 0],
      ];

      if (beat16 === 0) {
        this.playCelloContrabass(midiToFreq(roots[bar]), t, 2.4, 0.125 + this.intensity * 0.045);
        chords[bar].forEach((m) =>
          this.playStringSection(midiToFreq(m), t, 2.5, isBSection || isSecondCycle ? 0.046 : 0.032, true)
        );
        if (isBSection || this.intensity > 0.45) {
          this.playFrenchHornBrass(midiToFreq(chords[bar][0]), t, 2.1, 0.038 + this.intensity * 0.025);
        }
        if (isSecondCycle) {
          this.playSymphonicChoir(midiToFreq(chords[bar][2]), t, 2.4, 0.038);
        }
        if ((bar === 4 || (isSecondCycle && bar === 0)) && this.intensity > 0.3) {
          this.playTimpaniHit(midiToFreq(roots[bar]), t, 0.22);
          this.playCrashCymbal(t, 0.055);
        }
      }

      // Harp & Acoustic Guitar interwoven ostinato
      if (beat16 % 2 === 0) {
        const pattern = [0, 1, 2, 3, 2, 3, 1, 2];
        const note = chords[bar][pattern[beat16 / 2]] + (beat16 >= 8 ? 12 : 0);
        if (beat16 % 4 === 0) {
          this.playConcertHarp(midiToFreq(note + 12), t, 1.1, 0.042);
        }
        this.playGuitarVoice(midiToFreq(note), t, 0.72, 0.042, false);
      }

      const mel = melody8[bar][beat16];
      if (mel > 0) {
        this.playPianoVoice(midiToFreq(mel), t, 1.65, 0.105);
        if (isBSection || isSecondCycle) {
          this.playStringSection(midiToFreq(mel), t, 0.95, 0.052, true);
        }
        if (isSecondCycle && (beat16 === 0 || beat16 === 8)) {
          this.playFrenchHornBrass(midiToFreq(mel - 12), t, 0.85, 0.042);
        }
      }

      // Celesta starlight chimes during Starfall or high hills
      if ((this.weather === 'starfall' || isSecondCycle) && (beat16 === 3 || beat16 === 11)) {
        const starM = chords[bar][beat16 === 3 ? 3 : 1] + 24;
        this.playCelestaChime(midiToFreq(starM), t, 1.1, 0.036);
      }

      // Dynamic Orchestral Percussion & Timpani as Sonic accelerates
      const drive = this.intensity;
      if (drive > 0.2 && (beat16 === 0 || beat16 === 10 || (isBSection && beat16 === 6))) {
        this.playLiveKick(t, 0.13 + drive * 0.14);
        if (beat16 === 0 || (isSecondCycle && beat16 === 10)) {
          this.playTimpaniHit(midiToFreq(roots[bar]), t, 0.12 + drive * 0.12);
        }
      }
      if (drive > 0.35 && (beat16 === 4 || beat16 === 12)) {
        this.playLiveSnare(t, 0.055 + drive * 0.075);
      }
      if (drive > 0.45 && beat16 % 2 === 0) {
        this.playLiveHat(t, beat16 % 4 === 2 ? 0.038 : 0.02, false);
      }
      return;
    }

    if (this.mode === 'cyberspace') {
      if (this.cyberStageId === 'portal_1_1') {
        // 1-1 Green Hill Symphonic Rock Overture (144 BPM)
        const roots = [36, 35, 33, 41, 38, 43, 40, 45];
        const chords = [
          [60, 64, 67, 72],
          [59, 62, 67, 71],
          [57, 60, 64, 67],
          [53, 57, 60, 65],
          [50, 53, 57, 60],
          [55, 59, 62, 67],
          [52, 55, 59, 62],
          [57, 62, 64, 69],
        ];
        const lead8 = [
          [72, 0, 76, 79, 0, 76, 74, 0, 72, 0, 74, 76, 0, 79, 0, 0],
          [74, 0, 79, 78, 0, 74, 71, 0, 74, 0, 76, 74, 0, 71, 0, 0],
          [72, 0, 76, 81, 0, 79, 76, 0, 72, 0, 74, 76, 0, 72, 0, 0],
          [77, 0, 76, 74, 0, 72, 69, 0, 72, 0, 74, 76, 0, 79, 0, 0],
          [74, 0, 77, 81, 0, 79, 77, 0, 74, 0, 76, 77, 0, 74, 0, 0],
          [79, 0, 76, 74, 0, 79, 81, 0, 83, 0, 81, 79, 0, 74, 0, 0],
          [76, 0, 79, 83, 0, 81, 79, 0, 76, 0, 74, 71, 0, 74, 0, 0],
          [81, 0, 79, 76, 0, 79, 81, 0, 84, 0, 83, 81, 0, 79, 0, 0],
        ];
        this.scheduleCyberSymphonyLayer(roots, chords, lead8, bar, beat16, isBSection, isSecondCycle, t, 'rock');
        return;
      }

      if (this.cyberStageId === 'portal_1_2') {
        // 1-2 Chemical Plant Symphonic Brass-Funk (136 BPM)
        const roots = [33, 41, 38, 40, 33, 41, 38, 40];
        const chords = [
          [57, 60, 64, 67],
          [53, 57, 60, 64],
          [50, 53, 57, 64],
          [52, 56, 59, 62],
          [57, 60, 64, 71],
          [53, 57, 60, 69],
          [50, 53, 57, 64],
          [52, 56, 59, 64],
        ];
        const lead8 = [
          [69, 0, 72, 0, 76, 0, 75, 76, 0, 72, 69, 0, 67, 0, 69, 0],
          [65, 0, 69, 0, 72, 0, 74, 0, 72, 0, 69, 0, 65, 0, 67, 0],
          [62, 0, 65, 0, 69, 0, 72, 0, 74, 0, 72, 69, 0, 65, 64, 0],
          [64, 0, 68, 0, 71, 0, 76, 0, 74, 0, 72, 0, 71, 0, 68, 0],
          [81, 0, 79, 76, 0, 74, 72, 0, 76, 0, 74, 72, 0, 69, 72, 0],
          [77, 0, 76, 72, 0, 69, 72, 0, 76, 0, 79, 76, 0, 72, 0, 0],
          [74, 0, 76, 77, 0, 76, 74, 0, 72, 0, 69, 0, 72, 0, 74, 0],
          [76, 0, 79, 80, 0, 79, 76, 0, 74, 0, 72, 0, 71, 0, 68, 0],
        ];
        this.scheduleCyberSymphonyLayer(roots, chords, lead8, bar, beat16, isBSection, isSecondCycle, t, 'brass_funk');
        return;
      }

      if (this.cyberStageId === 'portal_1_3') {
        // 1-3 Speed Highway Big-Band Symphonic Jazz-Fusion (152 BPM)
        const roots = [40, 36, 38, 35, 40, 36, 38, 47];
        const chords = [
          [52, 55, 59, 66],
          [48, 52, 55, 59],
          [50, 54, 57, 62],
          [47, 50, 54, 59],
          [52, 55, 59, 64],
          [48, 52, 55, 60],
          [50, 54, 57, 62],
          [47, 51, 54, 59],
        ];
        const lead8 = [
          [76, 0, 79, 83, 0, 79, 76, 0, 74, 0, 76, 0, 71, 0, 74, 0],
          [72, 0, 76, 79, 0, 76, 72, 0, 71, 0, 72, 0, 74, 0, 76, 0],
          [74, 0, 78, 81, 0, 78, 74, 0, 76, 0, 78, 0, 79, 0, 81, 0],
          [83, 0, 81, 0, 79, 0, 78, 0, 76, 0, 74, 0, 71, 0, 74, 0],
          [83, 0, 86, 88, 0, 86, 83, 0, 79, 0, 81, 83, 0, 79, 0, 0],
          [84, 0, 83, 79, 0, 76, 79, 0, 84, 0, 83, 79, 0, 76, 0, 0],
          [81, 0, 83, 86, 0, 83, 81, 0, 78, 0, 79, 81, 0, 83, 0, 0],
          [83, 0, 81, 79, 0, 78, 76, 0, 78, 0, 79, 81, 0, 83, 0, 0],
        ];
        this.scheduleCyberSymphonyLayer(roots, chords, lead8, bar, beat16, isBSection, isSecondCycle, t, 'jazz');
        return;
      }

      if (this.cyberStageId === 'portal_1_4') {
        // 1-4 Sky Sanctuary 2D Celestial Baroque Symphony (132 BPM): Harp + Celesta + Strings + Choir
        const roots = [45, 43, 41, 40, 45, 43, 41, 40];
        const chords = [
          [57, 60, 64, 69],
          [55, 59, 62, 67],
          [53, 57, 60, 65],
          [52, 56, 59, 64],
          [57, 60, 64, 72],
          [55, 59, 62, 71],
          [53, 57, 60, 69],
          [52, 56, 59, 68],
        ];
        const lead8 = [
          [81, 0, 84, 83, 81, 0, 79, 0, 76, 0, 79, 81, 0, 84, 0, 0],
          [79, 0, 83, 81, 79, 0, 76, 0, 74, 0, 76, 79, 0, 83, 0, 0],
          [77, 0, 81, 79, 77, 0, 76, 0, 72, 0, 74, 77, 0, 81, 0, 0],
          [76, 0, 79, 76, 74, 0, 71, 0, 74, 0, 76, 79, 0, 83, 0, 0],
          [84, 0, 88, 86, 84, 0, 83, 0, 81, 0, 83, 84, 0, 88, 0, 0],
          [83, 0, 86, 84, 83, 0, 81, 0, 79, 0, 81, 83, 0, 86, 0, 0],
          [81, 0, 84, 83, 81, 0, 79, 0, 77, 0, 79, 81, 0, 84, 0, 0],
          [83, 0, 84, 83, 80, 0, 76, 0, 79, 0, 80, 83, 0, 88, 0, 0],
        ];
        this.scheduleCyberSymphonyLayer(roots, chords, lead8, bar, beat16, isBSection, isSecondCycle, t, 'celestial');
        return;
      }

      if (this.cyberStageId === 'portal_1_5') {
        // 1-5 Rooftop Run European Romantic Symphony (148 BPM): Grand Piano + Strings + Brass + Waltz/Sprint
        const roots = [38, 45, 43, 41, 38, 43, 45, 40];
        const chords = [
          [50, 54, 57, 62],
          [57, 61, 64, 69],
          [55, 59, 62, 67],
          [53, 57, 60, 65],
          [50, 53, 57, 62],
          [55, 58, 62, 67],
          [57, 60, 64, 69],
          [52, 56, 59, 64],
        ];
        const lead8 = [
          [74, 0, 78, 81, 0, 78, 74, 0, 76, 0, 78, 81, 0, 86, 0, 0],
          [81, 0, 85, 88, 0, 85, 81, 0, 79, 0, 81, 83, 0, 81, 0, 0],
          [79, 0, 83, 86, 0, 83, 79, 0, 78, 0, 79, 81, 0, 79, 0, 0],
          [77, 0, 81, 84, 0, 81, 77, 0, 76, 0, 77, 79, 0, 76, 0, 0],
          [74, 0, 77, 81, 0, 84, 81, 0, 79, 0, 77, 74, 0, 77, 0, 0],
          [79, 0, 82, 86, 0, 82, 79, 0, 77, 0, 79, 82, 0, 86, 0, 0],
          [81, 0, 84, 88, 0, 84, 81, 0, 83, 0, 84, 86, 0, 88, 0, 0],
          [88, 0, 86, 83, 0, 80, 76, 0, 79, 0, 83, 86, 0, 88, 0, 0],
        ];
        this.scheduleCyberSymphonyLayer(roots, chords, lead8, bar, beat16, isBSection, isSecondCycle, t, 'romantic');
        return;
      }

      // 1-6 Crisis City Apocalyptic Choir & Brass Symphony (156 BPM)
      const roots = [36, 32, 34, 31, 36, 39, 34, 31];
      const chords = [
        [48, 51, 55, 60],
        [44, 48, 51, 56],
        [46, 50, 53, 58],
        [43, 47, 50, 55],
        [48, 51, 55, 63],
        [51, 55, 58, 63],
        [46, 50, 53, 62],
        [43, 47, 50, 59],
      ];
      const lead8 = [
        [72, 0, 75, 79, 0, 75, 74, 0, 72, 0, 74, 75, 0, 79, 0, 0],
        [68, 0, 72, 75, 0, 79, 75, 0, 72, 0, 74, 75, 0, 72, 0, 0],
        [70, 0, 74, 77, 0, 82, 77, 0, 74, 0, 75, 77, 0, 74, 0, 0],
        [71, 0, 74, 79, 0, 77, 74, 0, 71, 0, 72, 74, 0, 79, 0, 0],
        [84, 0, 82, 79, 0, 75, 79, 0, 84, 0, 86, 87, 0, 84, 0, 0],
        [87, 0, 86, 82, 0, 79, 82, 0, 86, 0, 84, 82, 0, 79, 0, 0],
        [82, 0, 84, 86, 0, 82, 79, 0, 77, 0, 79, 82, 0, 86, 0, 0],
        [83, 0, 86, 87, 0, 86, 83, 0, 79, 0, 83, 86, 0, 91, 0, 0],
      ];
      this.scheduleCyberSymphonyLayer(roots, chords, lead8, bar, beat16, isBSection, isSecondCycle, t, 'apocalyptic');
      return;
    }

    if (this.mode === 'titan') {
      // GIGANTO BOSS — FULL SYMPHONIC METAL REQUIEM (154 BPM, 16-bar Choir + Brass + Metal + Timpani)
      const roots = [38, 34, 36, 33, 31, 34, 36, 33];
      const chords = [
        [50, 53, 57, 62],
        [46, 50, 53, 58],
        [48, 52, 55, 60],
        [45, 49, 52, 57],
        [43, 46, 50, 55],
        [46, 50, 53, 58],
        [48, 52, 55, 60],
        [45, 49, 52, 57],
      ];
      const lead8 = [
        [74, 0, 77, 0, 81, 0, 79, 0, 77, 0, 74, 0, 72, 0, 74, 0],
        [74, 0, 77, 0, 82, 0, 81, 0, 77, 0, 74, 0, 72, 0, 0, 0],
        [76, 0, 79, 0, 84, 0, 83, 0, 79, 0, 76, 0, 74, 0, 72, 0],
        [73, 0, 76, 0, 81, 0, 85, 0, 81, 0, 79, 0, 76, 0, 73, 0],
        [79, 0, 82, 0, 86, 0, 84, 0, 82, 0, 79, 0, 77, 0, 79, 0],
        [82, 0, 81, 0, 79, 0, 77, 0, 74, 0, 77, 0, 82, 0, 81, 0],
        [84, 0, 83, 0, 81, 0, 79, 0, 76, 0, 79, 0, 84, 0, 83, 0],
        [81, 0, 0, 0, 85, 0, 0, 0, 86, 0, 85, 0, 81, 0, 79, 0],
      ];

      if (beat16 === 0) {
        this.playCelloContrabass(midiToFreq(roots[bar]), t, 0.95, 0.14);
        chords[bar].forEach((m) => this.playStringSection(midiToFreq(m), t, 0.95, 0.038, true));
        this.playSymphonicChoir(midiToFreq(chords[bar][2] + 12), t, 0.95, isSecondCycle ? 0.068 : 0.048);
        this.playFrenchHornBrass(midiToFreq(chords[bar][0]), t, 0.72, 0.072);
        this.playTimpaniHit(midiToFreq(roots[bar]), t, 0.25);
        if (bar === 0 || bar === 4) this.playCrashCymbal(t, 0.11);
      }
      if (beat16 === 0 || beat16 === 2 || beat16 === 3 || beat16 === 6 || beat16 === 8 || beat16 === 10 || beat16 === 11) {
        this.playLiveKick(t, 0.38);
      }
      if (beat16 === 4 || beat16 === 12) this.playLiveSnare(t, 0.28);
      else if (bar === 7 && beat16 >= 12) this.playLiveSnare(t, 0.2);
      if (beat16 % 2 === 0) this.playLiveHat(t, 0.06, beat16 === 14);

      const chug = beat16 === 0 || beat16 === 2 || beat16 === 3 || beat16 === 6 || beat16 === 8 || beat16 === 10 || beat16 === 14;
      if (chug) {
        this.playLiveBass(midiToFreq(roots[bar]), t, 0.14, 0.22);
        this.playDistortedGuitar(midiToFreq(roots[bar] + 12), t, 0.16, 0.095);
        this.playDistortedGuitar(midiToFreq(roots[bar] + 19), t, 0.16, 0.075);
      }
      const mel = lead8[bar][beat16];
      if (mel > 0) {
        this.playExpressiveLead(midiToFreq(mel), t, 0.3, 0.11, true);
        if (isSecondCycle && beat16 % 4 === 0) {
          this.playStringSection(midiToFreq(mel + 12), t, 0.45, 0.045, true);
        }
      }
      return;
    }

    // SUPER SONIC — GOLDEN HEROIC FANFARE SYMPHONY (158 BPM, 16-bar Choir + Brass + Strings + Rock)
    const roots = [40, 36, 38, 35, 36, 38, 40, 35];
    const chords = [
      [64, 67, 71, 76],
      [60, 64, 67, 72],
      [62, 66, 69, 74],
      [59, 62, 66, 71],
      [60, 64, 67, 72],
      [62, 66, 69, 74],
      [64, 67, 71, 76],
      [59, 63, 66, 71],
    ];
    if (beat16 === 0) {
      if (bar === 0 || bar === 4) {
        this.playCrashCymbal(t, 0.1);
        this.playTimpaniHit(midiToFreq(roots[bar]), t, 0.24);
      }
      this.playCelloContrabass(midiToFreq(roots[bar]), t, 0.9, 0.14);
      chords[bar].forEach((m) => this.playStringSection(midiToFreq(m), t, 0.92, 0.044, true));
      this.playFrenchHornBrass(midiToFreq(chords[bar][0] - 12), t, 0.78, 0.075);
      this.playSymphonicChoir(midiToFreq(chords[bar][2]), t, 0.88, 0.052);
    }
    if (beat16 % 4 === 0 || beat16 === 10) this.playLiveKick(t, 0.35);
    if (beat16 === 4 || beat16 === 12) this.playLiveSnare(t, 0.24);
    if (beat16 % 2 === 1) this.playLiveHat(t, 0.062, false);
    if (beat16 % 2 === 0) {
      this.playLiveBass(midiToFreq(roots[bar]), t, 0.14, 0.2);
      this.playDistortedGuitar(midiToFreq(roots[bar] + 12), t, 0.15, 0.08);
      this.playConcertHarp(midiToFreq(chords[bar][beat16 % 4] + 12), t, 0.35, 0.042);
    }
    const supArp = chords[bar][beat16 % 4] + (isBSection || isSecondCycle ? 12 : 0);
    this.playExpressiveLead(midiToFreq(supArp), t, 0.16, 0.078, isBSection);
  }

  private scheduleCyberSymphonyLayer(
    roots: number[],
    chords: number[][],
    lead8: number[][],
    bar: number,
    beat16: number,
    isBSection: boolean,
    isSecondCycle: boolean,
    t: number,
    style: 'rock' | 'brass_funk' | 'jazz' | 'celestial' | 'romantic' | 'apocalyptic'
  ): void {
    if (beat16 === 0) {
      this.playCelloContrabass(midiToFreq(roots[bar]), t, 0.92, 0.12);
      chords[bar].forEach((m) =>
        this.playStringSection(midiToFreq(m), t, 0.95, isSecondCycle ? 0.042 : 0.03, true)
      );
      if (isBSection || isSecondCycle) {
        this.playFrenchHornBrass(midiToFreq(chords[bar][0]), t, 0.72, 0.056);
      }
      if (style === 'celestial' || style === 'apocalyptic' || isSecondCycle) {
        this.playSymphonicChoir(midiToFreq(chords[bar][2]), t, 0.88, style === 'apocalyptic' ? 0.058 : 0.042);
      }
      if (bar === 0 || bar === 4) {
        this.playCrashCymbal(t, 0.082);
        this.playTimpaniHit(midiToFreq(roots[bar]), t, 0.2);
      }
    }

    if (beat16 === 0 || beat16 === 6 || beat16 === 8 || (beat16 === 14 && bar % 2 === 1)) {
      this.playLiveKick(t, 0.34);
    }
    if (beat16 === 4 || beat16 === 12) {
      this.playLiveSnare(t, 0.23);
    } else if ((beat16 === 7 || beat16 === 15) && (bar === 3 || bar === 7 || style === 'brass_funk')) {
      this.playLiveSnare(t, 0.11);
    }
    if (beat16 % 2 === 0) {
      this.playLiveHat(t, beat16 % 4 === 2 ? 0.058 : 0.032, beat16 === 14);
    }

    if (beat16 % 2 === 0) {
      const bMidi = beat16 % 4 === 2 ? roots[bar] + 12 : roots[bar];
      this.playLiveBass(midiToFreq(bMidi), t, 0.15, 0.21);
    }

    if (style === 'celestial') {
      if (beat16 % 2 === 0) {
        this.playConcertHarp(midiToFreq(chords[bar][beat16 % 4] + 12), t, 0.65, 0.048);
      }
      if (beat16 === 3 || beat16 === 11) {
        this.playCelestaChime(midiToFreq(chords[bar][3] + 24), t, 0.75, 0.042);
      }
    } else if (style === 'romantic' || style === 'jazz') {
      this.playPianoVoice(midiToFreq(chords[bar][beat16 % 4] + 12), t, 0.22, 0.056);
    } else if (style === 'apocalyptic') {
      if (beat16 % 2 === 0) {
        this.playDistortedGuitar(midiToFreq(roots[bar] + 12), t, 0.15, 0.085);
      }
    } else if (beat16 === 0 || beat16 === 3 || beat16 === 6 || beat16 === 10 || beat16 === 12) {
      chords[bar].slice(0, 3).forEach((m) => this.playGuitarVoice(midiToFreq(m), t, 0.19, 0.035, beat16 === 3));
    }

    const lead = lead8[bar][beat16];
    if (lead > 0) {
      this.playExpressiveLead(midiToFreq(lead), t, 0.26, 0.092, isBSection || style === 'romantic');
      if (isSecondCycle && beat16 % 4 === 0) {
        this.playStringSection(midiToFreq(lead), t, 0.35, 0.046, true);
      }
    }
  }

  // ---- FULL SYMPHONIC ORCHESTRA INSTRUMENTS ----

  private playStringSection(freq: number, t: number, dur: number, vol: number, withVibrato = true): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || !Number.isFinite(dur) || dur <= 0) return;

    const safeT = Math.max(t, this.ctx.currentTime + 0.001);
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    const osc4 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    // 4-voice lush string ensemble detune
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc3.type = 'sawtooth';
    osc4.type = 'triangle';
    osc1.frequency.setValueAtTime(freq * 0.994, safeT);
    osc2.frequency.setValueAtTime(freq * 1.006, safeT);
    osc3.frequency.setValueAtTime(freq * 0.9985, safeT);
    osc4.frequency.setValueAtTime(freq * 2, safeT);

    if (withVibrato && dur >= 0.45) {
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(5.2, safeT);
      lfoGain.gain.setValueAtTime(0, safeT);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.0045, safeT + Math.min(0.35, dur * 0.4));
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);
      lfo.start(safeT);
      lfo.stop(safeT + dur + 0.04);
    }

    const octGain = this.ctx.createGain();
    octGain.gain.value = 0.24;

    filter.type = 'lowpass';
    filter.Q.value = 0.7;
    filter.frequency.setValueAtTime(950, safeT);
    filter.frequency.linearRampToValueAtTime(2200, safeT + Math.min(0.42, dur * 0.38));
    filter.frequency.exponentialRampToValueAtTime(950, safeT + dur);

    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + Math.min(0.28, dur * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(filter);
    osc4.connect(octGain);
    octGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);

    [osc1, osc2, osc3, osc4].forEach((o) => {
      o.start(safeT);
      o.stop(safeT + dur + 0.04);
    });
  }

  private playCelloContrabass(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.001);

    const sub = this.ctx.createOscillator();
    const bow = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const bowGain = this.ctx.createGain();

    sub.type = 'triangle';
    bow.type = 'sawtooth';
    sub.frequency.setValueAtTime(freq, safeT);
    bow.frequency.setValueAtTime(freq * 2, safeT);
    bowGain.gain.value = 0.34;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, safeT);
    filter.frequency.linearRampToValueAtTime(940, safeT + Math.min(0.35, dur * 0.3));
    filter.frequency.exponentialRampToValueAtTime(320, safeT + dur);

    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    sub.connect(filter);
    bow.connect(bowGain);
    bowGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);

    sub.start(safeT);
    bow.start(safeT);
    sub.stop(safeT + dur + 0.04);
    bow.stop(safeT + dur + 0.04);
  }

  private playFrenchHornBrass(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.001);

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.996, safeT);
    osc2.frequency.setValueAtTime(freq * 1.004, safeT);

    // Classic brass flare envelope: dark muted attack opening into golden warmth
    filter.type = 'lowpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(360, safeT);
    filter.frequency.exponentialRampToValueAtTime(1950, safeT + Math.min(0.24, dur * 0.32));
    filter.frequency.exponentialRampToValueAtTime(680, safeT + dur);

    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + Math.min(0.16, dur * 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);

    osc1.start(safeT);
    osc2.start(safeT);
    osc1.stop(safeT + dur + 0.03);
    osc2.stop(safeT + dur + 0.03);
  }

  private playSymphonicChoir(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.001);

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const f1 = this.ctx.createBiquadFilter();
    const f2 = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.994, safeT);
    osc2.frequency.setValueAtTime(freq * 1.006, safeT);

    // Dual vocal formant filters ("Aah" vowel resonance)
    f1.type = 'bandpass';
    f1.frequency.value = 680;
    f1.Q.value = 3.2;

    f2.type = 'bandpass';
    f2.frequency.value = 1220;
    f2.Q.value = 4.2;

    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + Math.min(0.36, dur * 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc1.connect(f1);
    osc2.connect(f1);
    osc1.connect(f2);
    osc2.connect(f2);
    f1.connect(gain);
    f2.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);

    osc1.start(safeT);
    osc2.start(safeT);
    osc1.stop(safeT + dur + 0.04);
    osc2.stop(safeT + dur + 0.04);
  }

  private playConcertHarp(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.001);

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const harmGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    harmonic.type = 'sine';
    osc.frequency.setValueAtTime(freq, safeT);
    harmonic.frequency.setValueAtTime(freq * 2, safeT);
    harmGain.gain.value = 0.25;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, safeT);
    filter.frequency.exponentialRampToValueAtTime(750, safeT + dur);

    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);

    osc.start(safeT);
    harmonic.start(safeT);
    osc.stop(safeT + dur + 0.02);
    harmonic.stop(safeT + dur + 0.02);
  }

  private playCelestaChime(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.001);

    const osc = this.ctx.createOscillator();
    const chime = this.ctx.createOscillator();
    const chimeGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    chime.type = 'sine';
    osc.frequency.setValueAtTime(freq, safeT);
    chime.frequency.setValueAtTime(freq * 4, safeT);
    chimeGain.gain.setValueAtTime(0.16, safeT);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, safeT + 0.22);

    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc.connect(gain);
    chime.connect(chimeGain);
    chimeGain.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);

    osc.start(safeT);
    chime.start(safeT);
    osc.stop(safeT + dur + 0.02);
    chime.stop(safeT + dur + 0.02);
  }

  private playTimpaniHit(freq: number, t: number, vol: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.001);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.18, safeT);
    osc.frequency.exponentialRampToValueAtTime(freq, safeT + 0.08);
    gain.gain.setValueAtTime(0.001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.65);

    osc.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);
    osc.start(safeT);
    osc.stop(safeT + 0.68);
  }

  private playPianoVoice(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || !Number.isFinite(dur) || dur <= 0 || !Number.isFinite(vol) || vol <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.001);
    const safeDur = Math.max(0.05, dur);

    const oscFund = this.ctx.createOscillator();
    const oscHarm = this.ctx.createOscillator();
    const oscThird = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const harmGain = this.ctx.createGain();
    const thirdGain = this.ctx.createGain();

    oscFund.type = 'triangle';
    oscHarm.type = 'sine';
    oscThird.type = 'sine';
    oscFund.frequency.setValueAtTime(freq, safeT);
    oscHarm.frequency.setValueAtTime(freq * 2, safeT);
    oscThird.frequency.setValueAtTime(freq * 3, safeT);

    harmGain.gain.setValueAtTime(0.32, safeT);
    harmGain.gain.exponentialRampToValueAtTime(0.04, safeT + safeDur * 0.45);
    thirdGain.gain.setValueAtTime(0.11, safeT);
    thirdGain.gain.exponentialRampToValueAtTime(0.005, safeT + safeDur * 0.25);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, safeT);
    filter.frequency.exponentialRampToValueAtTime(720, safeT + safeDur);

    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.008);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.46), safeT + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + safeDur);

    oscFund.connect(filter);
    oscHarm.connect(harmGain);
    oscThird.connect(thirdGain);
    harmGain.connect(filter);
    thirdGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);

    oscFund.start(safeT);
    oscHarm.start(safeT);
    oscThird.start(safeT);
    oscFund.stop(safeT + safeDur + 0.03);
    oscHarm.stop(safeT + safeDur + 0.03);
    oscThird.stop(safeT + safeDur + 0.03);
  }

  private playGuitarVoice(freq: number, t: number, dur: number, vol: number, palmMute: boolean): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);

    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.24;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(palmMute ? 1300 : 2800, t);
    filter.frequency.exponentialRampToValueAtTime(420, t + (palmMute ? dur * 0.45 : dur));

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (palmMute ? dur * 0.5 : dur));

    osc1.connect(filter);
    osc2.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    if (!palmMute) gain.connect(this.reverbSend);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);
  }

  private playExpressiveLead(freq: number, t: number, dur: number, vol: number, withVibrato: boolean): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq * 0.996, t);
    osc2.frequency.setValueAtTime(freq * 1.004, t);

    if (withVibrato && dur >= 0.22) {
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(5.6, t);
      lfoGain.gain.setValueAtTime(0, t);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.008, t + Math.min(0.14, dur * 0.5));
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.03);
    }

    filter.type = 'lowpass';
    filter.Q.value = 1.5;
    filter.frequency.setValueAtTime(4200, t);
    filter.frequency.exponentialRampToValueAtTime(1450, t + dur);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.03);
    osc2.stop(t + dur + 0.03);
  }

  private playDistortedGuitar(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicBus) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;

    const osc = this.ctx.createOscillator();
    const shaper = this.ctx.createWaveShaper();
    const cab = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    shaper.curve = this.distCurve;
    shaper.oversample = '2x';

    cab.type = 'lowpass';
    cab.frequency.setValueAtTime(2450, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(shaper);
    shaper.connect(cab);
    cab.connect(gain);
    gain.connect(this.musicBus);

    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playLiveBass(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicBus) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;
    const sub = this.ctx.createOscillator();
    const body = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const bodyGain = this.ctx.createGain();

    sub.type = 'sine';
    body.type = 'triangle';
    sub.frequency.setValueAtTime(freq, t);
    body.frequency.setValueAtTime(freq * 2, t);
    bodyGain.gain.value = 0.36;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, t);
    filter.frequency.exponentialRampToValueAtTime(220, t + dur);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    sub.connect(filter);
    body.connect(bodyGain);
    bodyGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    sub.start(t);
    body.start(t);
    sub.stop(t + dur + 0.02);
    body.stop(t + dur + 0.02);
  }

  private playLiveKick(t: number, vol: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const click = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const clickGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);

    click.type = 'triangle';
    click.frequency.setValueAtTime(920, t);
    click.frequency.exponentialRampToValueAtTime(180, t + 0.018);
    clickGain.gain.setValueAtTime(vol * 0.25, t);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);

    osc.connect(gain);
    click.connect(clickGain);
    clickGain.connect(this.musicBus);
    gain.connect(this.musicBus);
    osc.start(t);
    click.start(t);
    osc.stop(t + 0.18);
    click.stop(t + 0.025);
  }

  private playLiveSnare(t: number, vol: number): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2200;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    const body = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, t);
    body.frequency.exponentialRampToValueAtTime(115, t + 0.08);
    bodyGain.gain.setValueAtTime(vol * 0.55, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    body.connect(bodyGain);
    bodyGain.connect(this.musicBus);
    if (this.reverbSend) gain.connect(this.reverbSend);

    src.start(t);
    body.start(t);
    src.stop(t + 0.15);
    body.stop(t + 0.1);
  }

  private playLiveHat(t: number, vol: number, open: boolean): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7200;
    const gain = this.ctx.createGain();
    const dur = open ? 0.16 : 0.048;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  private playCrashCymbal(t: number, vol: number): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer || !this.reverbSend) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 4800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);
    src.start(t);
    src.stop(t + 1.28);
  }

  // ---- WATER & WEATHER SFX ----
  public playSplash(heavy = false): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(heavy ? 650 : 950, now);
    bp.frequency.exponentialRampToValueAtTime(240, now + 0.42);
    bp.Q.value = 0.85;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.34 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.48 : 0.28));
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxBus);
    src.start(now);
    src.stop(now + 0.5);
  }

  public playBubble(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playDrownWarning(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 493.88].forEach((f, idx) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.11;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playDrown(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    this.playSplash(true);
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.55);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  public playThunder(): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, now);
    lp.frequency.exponentialRampToValueAtTime(65, now + 1.6);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxBus);
    src.start(now);
    src.stop(now + 1.9);
  }

  // ---- ORIGINAL SONIC GAMEPLAY SFX ----

  public playRing(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;

    const oscMain = this.ctx.createOscillator();
    const oscBell = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const bellGain = this.ctx.createGain();

    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(987.77, now);
    oscMain.frequency.setValueAtTime(1318.51, now + 0.055);

    oscBell.type = 'triangle';
    oscBell.frequency.setValueAtTime(1975.53, now);
    oscBell.frequency.setValueAtTime(2637.02, now + 0.055);

    filter.type = 'lowpass';
    filter.frequency.value = 6200;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.006);
    gain.gain.setValueAtTime(0.22, now + 0.055);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.44);

    bellGain.gain.setValueAtTime(0.065, now);
    bellGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);

    oscMain.connect(gain);
    oscBell.connect(bellGain);
    bellGain.connect(gain);
    gain.connect(filter);
    filter.connect(this.sfxBus);
    if (this.reverbSend) filter.connect(this.reverbSend);

    oscMain.start(now);
    oscBell.start(now);
    oscMain.stop(now + 0.45);
    oscBell.stop(now + 0.45);
  }

  public playRedRing(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 880, 1174.66, 1760].forEach((f, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playJump(isWallJump = false): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;

    const oscSq = this.ctx.createOscillator();
    const oscTri = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscSq.type = 'square';
    oscTri.type = 'triangle';

    const fStart = isWallJump ? 290 : 210;
    const fMid = isWallJump ? 760 : 590;
    const fEnd = isWallJump ? 980 : 780;

    oscSq.frequency.setValueAtTime(fStart, now);
    oscSq.frequency.exponentialRampToValueAtTime(fMid, now + 0.085);
    oscSq.frequency.exponentialRampToValueAtTime(fEnd, now + 0.14);

    oscTri.frequency.setValueAtTime(fStart, now);
    oscTri.frequency.exponentialRampToValueAtTime(fMid, now + 0.085);
    oscTri.frequency.exponentialRampToValueAtTime(fEnd, now + 0.14);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);

    const sqMix = this.ctx.createGain();
    sqMix.gain.value = 0.42;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.165);

    oscSq.connect(sqMix);
    sqMix.connect(filter);
    oscTri.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);

    oscSq.start(now);
    oscTri.start(now);
    oscSq.stop(now + 0.175);
    oscTri.stop(now + 0.175);
  }

  public playBoost(isAir = false): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isAir ? 185 : 155, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.24);
    subGain.gain.setValueAtTime(0.36, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    sub.connect(subGain);
    subGain.connect(this.sfxBus);
    sub.start(now);
    sub.stop(now + 0.27);

    if (this.noiseBuffer) {
      const wind = this.ctx.createBufferSource();
      wind.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.4;
      bp.frequency.setValueAtTime(480, now);
      bp.frequency.exponentialRampToValueAtTime(3600, now + 0.09);
      bp.frequency.exponentialRampToValueAtTime(820, now + 0.42);
      const windGain = this.ctx.createGain();
      windGain.gain.setValueAtTime(0.001, now);
      windGain.gain.linearRampToValueAtTime(0.32, now + 0.03);
      windGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      wind.connect(bp);
      bp.connect(windGain);
      windGain.connect(this.sfxBus);
      wind.start(now);
      wind.stop(now + 0.45);
    }

    const eng1 = this.ctx.createOscillator();
    const eng2 = this.ctx.createOscillator();
    const engFilter = this.ctx.createBiquadFilter();
    const engGain = this.ctx.createGain();
    eng1.type = 'sawtooth';
    eng2.type = 'triangle';
    eng1.frequency.setValueAtTime(isAir ? 659.25 : 523.25, now);
    eng1.frequency.exponentialRampToValueAtTime(isAir ? 1318.5 : 1046.5, now + 0.14);
    eng2.frequency.setValueAtTime(isAir ? 987.77 : 783.99, now);
    eng2.frequency.exponentialRampToValueAtTime(isAir ? 1975.5 : 1567.98, now + 0.14);

    engFilter.type = 'lowpass';
    engFilter.frequency.setValueAtTime(3800, now);
    engFilter.frequency.exponentialRampToValueAtTime(750, now + 0.36);

    engGain.gain.setValueAtTime(0.001, now);
    engGain.gain.linearRampToValueAtTime(0.15, now + 0.02);
    engGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    eng1.connect(engFilter);
    eng2.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(this.sfxBus);
    eng1.start(now);
    eng2.start(now);
    eng1.stop(now + 0.37);
    eng2.stop(now + 0.37);
  }

  public playBoostPad(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.15);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 3200;
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playHomingHit(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playCyloopSuccess(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playEmerald(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.56);
    });
  }

  public playPortalEnter(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.45);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playStageClear(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.66);
    });
  }

  public playSpring(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.24);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playDamage(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(65, now + 0.28);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  public getRainIntensity(): number {
    return this.rainIntensity;
  }
}

export const soundEngine = new SoundEngine();
