// Live Acoustic, Orchestral & Modern Band Web Audio Synthesizer + Sonic Gameplay SFX
import { WeatherType } from './types';

export type MusicMode = 'title' | 'kronos' | 'ares' | 'cyberspace' | 'titan' | 'super';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function makeWarmSaturationCurve(drive = 14): Float32Array<ArrayBuffer> {
  const n = 512;
  const buf = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buf);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    // Smooth tube-like asymmetric soft clipping (warm odd + subtle even harmonics, no harsh fizz)
    curve[i] = Math.tanh(x * (1 + drive * 0.16)) * 0.92 + 0.06 * Math.tanh(x * x * 2.2);
  }
  return curve;
}

function buildLiveRoomImpulse(ctx: AudioContext, durationSec = 2.4, decay = 2.75): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const impulse = ctx.createBuffer(2, length, rate);
  const chL = impulse.getChannelData(0);
  const chR = impulse.getChannelData(1);

  // Warm studio/scoring-stage early reflections
  const taps = [0.011, 0.019, 0.029, 0.043, 0.061, 0.083, 0.109];
  for (let k = 0; k < taps.length; k++) {
    const idx = Math.floor(taps[k] * rate);
    if (idx < length) {
      const amp = 0.42 * Math.pow(0.75, k);
      chL[idx] += k % 2 === 0 ? amp : amp * 0.58;
      chR[idx] += k % 2 === 1 ? amp : amp * 0.58;
    }
  }

  // Smooth air-damped stereo tail (warm lowpass decay like real wood & air)
  let lpL = 0;
  let lpR = 0;
  let lp2L = 0;
  let lp2R = 0;
  const damp = 0.22;
  for (let i = 0; i < length; i++) {
    const env = Math.pow(1 - i / length, decay);
    const nL = (Math.random() * 2 - 1) * env;
    const nR = (Math.random() * 2 - 1) * env;
    lpL += (nL - lpL) * damp;
    lpR += (nR - lpR) * damp;
    lp2L += (lpL - lp2L) * 0.35;
    lp2R += (lpR - lp2R) * 0.35;
    chL[i] += lp2L * 0.52;
    chR[i] += lp2R * 0.52;
  }
  return impulse;
}

function createFourierWave(ctx: AudioContext, harmonics: number[]): PeriodicWave {
  const real = new Float32Array(harmonics.length + 1);
  const imag = new Float32Array(harmonics.length + 1);
  for (let i = 0; i < harmonics.length; i++) {
    imag[i + 1] = harmonics[i];
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

interface AcousticWaveBank {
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

class SoundEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicWarmEq: BiquadFilterNode | null = null;
  private musicToneFilter: BiquadFilterNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private hallConvolver: ConvolverNode | null = null;
  private stageLeftDry: GainNode | null = null;
  private stageCenterDry: GainNode | null = null;
  private stageRightDry: GainNode | null = null;
  private stageLeftAmb: GainNode | null = null;
  private stageCenterAmb: GainNode | null = null;
  private stageRightAmb: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private hatClosedBuf: AudioBuffer | null = null;
  private hatOpenBuf: AudioBuffer | null = null;
  private rideBuf: AudioBuffer | null = null;
  private crashBuf: AudioBuffer | null = null;
  private waves: AcousticWaveBank | null = null;
  private guitarCurve: Float32Array<ArrayBuffer> = makeWarmSaturationCurve(18);
  private canPan = false;
  private isCompactAudio = false;

  // Continuous Atmospheric Rain & Supersonic Slipstream Ambience
  private rainGain: GainNode | null = null;
  private rainIntensity = 0;
  private hypersonicFilter: BiquadFilterNode | null = null;
  private supersonicWindGain: GainNode | null = null;

  private muted = false;
  private initialized = false;

  // Living 256-Step (16-Bar) Studio Sequencer State
  private mode: MusicMode = 'title';
  private cyberStageId = 'portal_1_1';
  private weather: WeatherType = 'clear';
  private intensity = 0.25;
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
      this.canPan = typeof ctx.createStereoPanner === 'function';
      this.isCompactAudio =
        typeof window !== 'undefined' &&
        (window.matchMedia?.('(pointer: coarse)').matches ||
          'ontouchstart' in window ||
          (navigator.hardwareConcurrency || 8) <= 4);

      // Build Fourier-sculpted acoustic instrument waves (zero harsh raw sawtooth/square buzz)
      this.waves = {
        piano: createFourierWave(ctx, [1.0, 0.54, 0.26, 0.14, 0.08, 0.045, 0.025, 0.014, 0.008]),
        violin: createFourierWave(ctx, [0.95, 0.88, 0.64, 0.42, 0.28, 0.17, 0.1, 0.055, 0.03, 0.015]),
        cello: createFourierWave(ctx, [1.0, 0.78, 0.44, 0.24, 0.13, 0.06, 0.025]),
        horn: createFourierWave(ctx, [0.76, 1.0, 0.62, 0.34, 0.17, 0.08, 0.035]),
        rhodes: createFourierWave(ctx, [1.0, 0.24, 0.08, 0.035, 0.014, 0.006]),
        nylonGuitar: createFourierWave(ctx, [1.0, 0.72, 0.38, 0.18, 0.085, 0.038, 0.015]),
        electricGuitar: createFourierWave(ctx, [0.9, 0.85, 0.68, 0.48, 0.34, 0.22, 0.14, 0.08, 0.04]),
        flute: createFourierWave(ctx, [1.0, 0.22, 0.09, 0.03, 0.01]),
        choir: createFourierWave(ctx, [1.0, 0.58, 0.36, 0.16, 0.065, 0.02]),
        warmBass: createFourierWave(ctx, [1.0, 0.62, 0.22, 0.075, 0.02]),
      };

      // Mastering Studio Chain: Glue Compressor -> Hypersonic Doppler Lowpass -> Master Gain -> Out
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -15;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.2;
      compressor.attack.value = 0.012;
      compressor.release.value = 0.24;

      const masterGain = ctx.createGain();
      masterGain.gain.value = this.muted ? 0 : 0.64;

      // Hypersonic Doppler Lowpass Filter: muffles music & world SFX when breaking sound barrier
      const hypersonicFilter = ctx.createBiquadFilter();
      hypersonicFilter.type = 'lowpass';
      hypersonicFilter.frequency.value = 19500;
      hypersonicFilter.Q.value = 1.05;

      compressor.connect(hypersonicFilter);
      hypersonicFilter.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Warm console low-mid shelf & tone filter on music bus so music sits organically
      const musicToneFilter = ctx.createBiquadFilter();
      musicToneFilter.type = 'lowpass';
      musicToneFilter.frequency.value = 16500;
      musicToneFilter.connect(compressor);

      const musicWarmEq = ctx.createBiquadFilter();
      musicWarmEq.type = 'lowshelf';
      musicWarmEq.frequency.value = 190;
      musicWarmEq.gain.value = 2.4;
      musicWarmEq.connect(musicToneFilter);

      const musicBus = ctx.createGain();
      musicBus.gain.value = 0.54;
      musicBus.connect(musicWarmEq);

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.82;
      sfxBus.connect(compressor);

      // Concert Hall Reverb: lightweight 4-delay Schroeder room on mobile, convolution on desktop
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.44;
      const reverbTone = ctx.createBiquadFilter();
      reverbTone.type = 'lowpass';
      reverbTone.frequency.value = 3800;
      const reverbWet = ctx.createGain();
      reverbWet.gain.value = this.isCompactAudio ? 0.42 : 0.7;

      let hallConvolver: ConvolverNode | null = null;
      if (this.isCompactAudio) {
        const roomTimes = [0.031, 0.047, 0.068, 0.097];
        roomTimes.forEach((dt, idx) => {
          const dl = ctx.createDelay(0.2);
          const fb = ctx.createGain();
          dl.delayTime.value = dt;
          fb.gain.value = 0.48 - idx * 0.04;
          reverbSend.connect(dl);
          dl.connect(fb);
          fb.connect(dl);
          dl.connect(reverbTone);
        });
      } else {
        hallConvolver = ctx.createConvolver();
        hallConvolver.buffer = buildLiveRoomImpulse(ctx, 1.85, 2.8);
        reverbSend.connect(hallConvolver);
        hallConvolver.connect(reverbTone);
      }
      reverbTone.connect(reverbWet);
      reverbWet.connect(musicToneFilter);

      // Warm Stereo Studio Tape Echo (gives live depth to piano, acoustic guitar, flute & solos)
      const delaySend = ctx.createGain();
      delaySend.gain.value = 0.24;
      const dlyL = ctx.createDelay(1.0);
      const dlyR = ctx.createDelay(1.0);
      dlyL.delayTime.value = 0.265;
      dlyR.delayTime.value = 0.395;
      const dlyFbL = ctx.createGain();
      const dlyFbR = ctx.createGain();
      dlyFbL.gain.value = 0.26;
      dlyFbR.gain.value = 0.22;
      const dlyFilter = ctx.createBiquadFilter();
      dlyFilter.type = 'lowpass';
      dlyFilter.frequency.value = 2300;
      const dlyWet = ctx.createGain();
      dlyWet.gain.value = 0.4;

      delaySend.connect(dlyFilter);
      dlyFilter.connect(dlyL);
      dlyL.connect(dlyFbL);
      dlyFbL.connect(dlyR);
      dlyR.connect(dlyFbR);
      dlyFbR.connect(dlyL);
      if (this.canPan) {
        const panL = ctx.createStereoPanner();
        const panR = ctx.createStereoPanner();
        panL.pan.value = -0.58;
        panR.pan.value = 0.58;
        dlyL.connect(panL);
        dlyR.connect(panR);
        panL.connect(dlyWet);
        panR.connect(dlyWet);
      } else {
        dlyL.connect(dlyWet);
        dlyR.connect(dlyWet);
      }
      dlyWet.connect(musicToneFilter);
      dlyWet.connect(reverbSend);

      // Persistent Stereo Stage Sub-Buses (zero per-note StereoPanner/Gain allocation)
      const makeStageBus = (panVal: number, revMul: number, dlyMul: number) => {
        const g = ctx.createGain();
        g.gain.value = 1;
        let out: AudioNode = g;
        if (this.canPan && Math.abs(panVal) > 0.01) {
          const p = ctx.createStereoPanner();
          p.pan.value = panVal;
          g.connect(p);
          out = p;
        }
        out.connect(musicBus);
        if (revMul > 0.01) {
          const rg = ctx.createGain();
          rg.gain.value = revMul;
          out.connect(rg);
          rg.connect(reverbSend);
        }
        if (dlyMul > 0.01) {
          const dg = ctx.createGain();
          dg.gain.value = dlyMul;
          out.connect(dg);
          dg.connect(delaySend);
        }
        return g;
      };

      this.stageLeftDry = makeStageBus(-0.36, 0.22, 0.04);
      this.stageCenterDry = makeStageBus(0, 0.16, 0);
      this.stageRightDry = makeStageBus(0.36, 0.22, 0.04);
      this.stageLeftAmb = makeStageBus(-0.36, 0.58, 0.24);
      this.stageCenterAmb = makeStageBus(0, 0.54, 0.16);
      this.stageRightAmb = makeStageBus(0.36, 0.58, 0.24);

      const noiseLen = Math.floor(ctx.sampleRate * 2.0);
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        ch[i] = Math.random() * 2 - 1;
      }

      // Pre-render bronze cymbal & hi-hat sample buffers once (eliminates 6-8 oscillators per drum hit)
      const makeCymbalBuf = (durSec: number, baseHz: number, ratios: number[], hpAmt: number, decayPow: number) => {
        const len = Math.floor(ctx.sampleRate * durSec);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let prev = 0;
        let hpPrev = 0;
        const sr = ctx.sampleRate;
        for (let i = 0; i < len; i++) {
          const tSec = i / sr;
          const env = Math.pow(Math.max(0, 1 - i / len), decayPow);
          let metallic = 0;
          for (let r = 0; r < ratios.length; r++) {
            metallic += Math.sin(2 * Math.PI * baseHz * ratios[r] * tSec) * (1 - r * 0.12);
          }
          const raw = metallic * 0.18 + (Math.random() * 2 - 1) * 0.42;
          // Simple 1-pole highpass for crisp bronze sheen
          hpPrev = hpAmt * (hpPrev + raw - prev);
          prev = raw;
          data[i] = hpPrev * env;
        }
        return buf;
      };
      this.hatClosedBuf = makeCymbalBuf(0.06, 420, [1.0, 1.38, 1.84, 2.39, 3.12], 0.88, 2.6);
      this.hatOpenBuf = makeCymbalBuf(0.24, 420, [1.0, 1.38, 1.84, 2.39, 3.12], 0.86, 2.1);
      this.rideBuf = makeCymbalBuf(0.36, 590, [1.0, 1.54, 2.18, 2.86], 0.82, 2.4);
      this.crashBuf = makeCymbalBuf(1.35, 380, [1.0, 1.31, 1.77, 2.42, 3.19], 0.85, 2.2);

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

      // Looping supersonic slipstream air rush (directly into masterGain so rushing air contrasts muffled world)
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      const windBp = ctx.createBiquadFilter();
      windBp.type = 'bandpass';
      windBp.frequency.value = 380;
      windBp.Q.value = 0.85;
      const windLp = ctx.createBiquadFilter();
      windLp.type = 'lowpass';
      windLp.frequency.value = 1050;
      const supersonicWindGain = ctx.createGain();
      supersonicWindGain.gain.value = 0;
      windSrc.connect(windBp);
      windBp.connect(windLp);
      windLp.connect(supersonicWindGain);
      supersonicWindGain.connect(masterGain);
      windSrc.start();

      this.compressor = compressor;
      this.masterGain = masterGain;
      this.hypersonicFilter = hypersonicFilter;
      this.supersonicWindGain = supersonicWindGain;
      this.musicBus = musicBus;
      this.musicWarmEq = musicWarmEq;
      this.musicToneFilter = musicToneFilter;
      this.sfxBus = sfxBus;
      this.reverbSend = reverbSend;
      this.delaySend = delaySend;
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
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.64, this.ctx.currentTime, 0.05);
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
        (this.mode === 'kronos' || this.mode === 'ares') && weather === 'rain'
          ? 6400
          : (this.mode === 'kronos' || this.mode === 'ares') && weather === 'cloudy'
          ? 10500
          : 16500;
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

  private routeToStage(node: AudioNode, pan = 0, reverbAmt = 0.45, delayAmt = 0): void {
    if (!this.ctx || !this.stageCenterDry) return;
    const ambient = reverbAmt >= 0.38 || delayAmt >= 0.14;
    if (pan < -0.14) {
      const target = ambient ? this.stageLeftAmb : this.stageLeftDry;
      if (target) node.connect(target);
    } else if (pan > 0.14) {
      const target = ambient ? this.stageRightAmb : this.stageRightDry;
      if (target) node.connect(target);
    } else {
      const target = ambient ? this.stageCenterAmb : this.stageCenterDry;
      if (target) node.connect(target);
    }
  }

  private startSequencer(): void {
    if (this.schedulerId !== null) window.clearInterval(this.schedulerId);
    const intervalMs = this.isCompactAudio ? 55 : 42;
    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      if (this.nextNoteTime < this.ctx.currentTime - 0.18) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
      const scheduleAhead = this.isCompactAudio ? 0.24 : 0.18;
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAhead) {
        const bpm =
          this.mode === 'title'
            ? 80
            : this.mode === 'kronos'
            ? 94
            : this.mode === 'ares'
            ? 104
            : this.mode === 'cyberspace'
            ? this.cyberStageId === 'portal_1_1'
              ? 138
              : this.cyberStageId === 'portal_1_2'
              ? 162
              : this.cyberStageId === 'portal_1_3'
              ? 144
              : this.cyberStageId === 'portal_1_4'
              ? 126
              : this.cyberStageId === 'portal_1_5'
              ? 142
              : 148
            : this.mode === 'titan'
            ? 150
            : 154;
        const secPer16th = 60 / bpm / 4;
        // Organic live drummer swing & pocket
        const swingRatio =
          this.mode === 'kronos'
            ? 0.075
            : this.mode === 'ares'
            ? 0.11
            : this.mode === 'cyberspace' && (this.cyberStageId === 'portal_1_2' || this.cyberStageId === 'portal_1_3')
            ? 0.085
            : 0.03;
        const swing = this.step % 2 === 1 ? secPer16th * swingRatio : 0;
        this.scheduleStep(this.step, this.nextNoteTime + swing, secPer16th);
        this.nextNoteTime += secPer16th;
        this.step = (this.step + 1) % 256; // Full 16-bar live form (A + B + Dynamic Lift)
      }
    }, intervalMs);
  }

  private scheduleStep(step: number, t: number, stepDur: number): void {
    const bar16 = Math.floor(step / 16); // 0..15
    const bar = bar16 % 8; // 0..7
    const isSecondCycle = bar16 >= 8;
    const beat16 = step % 16;
    const isBSection = bar >= 4;
    // Gentle organic performer timing offset so acoustic instruments breathe naturally
    const human = (offsetMs: number) => t + (Math.sin(step * 2.17 + offsetMs) * 0.5 + 0.5) * (offsetMs / 1000);

    // =========================================================================
    // 1. TITLE — "Horizon of Starfall" (80 BPM)
    // Felt Grand Piano, Fingerpicked Nylon Guitar, Warm Strings, Cello & Flute
    // =========================================================================
    if (this.mode === 'title') {
      // Dmaj9 -> Bm11 -> Gmaj9 -> Asus4 | F#m7 -> Bm9 -> Gmaj7 -> A6/E
      const roots = [38, 35, 43, 45, 42, 35, 43, 40];
      const chords = [
        [54, 57, 61, 64],
        [50, 54, 57, 64],
        [55, 59, 62, 66],
        [52, 57, 59, 62],
        [54, 57, 61, 64],
        [50, 54, 57, 61],
        [55, 59, 62, 66],
        [52, 57, 61, 64],
      ];
      const melody = [
        [76, 0, 0, 74, 73, 0, 0, 71, 69, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 74, 0, 76, 0, 0, 78, 76, 0, 74, 0, 71, 0, 0, 0],
        [74, 0, 0, 78, 81, 0, 0, 78, 76, 0, 0, 0, 74, 0, 0, 0],
        [76, 0, 0, 74, 73, 0, 0, 71, 69, 0, 0, 0, 0, 0, 0, 0],
        [81, 0, 0, 79, 78, 0, 0, 76, 74, 0, 73, 0, 74, 0, 0, 0],
        [78, 0, 0, 76, 74, 0, 0, 71, 69, 0, 0, 0, 73, 0, 0, 0],
        [74, 0, 78, 0, 81, 0, 0, 83, 81, 0, 78, 0, 76, 0, 0, 0],
        [76, 0, 0, 74, 73, 0, 0, 71, 69, 0, 0, 0, 0, 0, 0, 0],
      ];

      if (beat16 === 0) {
        this.playWarmCello(midiToFreq(roots[bar]), t, stepDur * 15.5, isSecondCycle ? 0.145 : 0.11);
        this.playStringEnsemble(
          chords[bar].map(midiToFreq),
          t,
          stepDur * 16.2,
          isSecondCycle ? 0.042 : 0.028
        );
        if (isSecondCycle) {
          this.playFrenchHorn(midiToFreq(chords[bar][1]), t, stepDur * 13, 0.044);
        }
        if (isSecondCycle && (bar === 0 || bar === 4)) {
          this.playTimpaniRoll(midiToFreq(roots[bar]), t, 0.16);
        }
      }

      // Live fingerpicked acoustic nylon guitar pattern (0, 3, 6, 8, 10, 14)
      const pickSlots: Record<number, number> = { 0: 0, 3: 1, 6: 2, 8: 3, 10: 2, 14: 1 };
      if (beat16 in pickSlots) {
        const idx = pickSlots[beat16];
        const vel = beat16 === 0 || beat16 === 8 ? 0.072 : 0.052;
        this.playAcousticGuitar(midiToFreq(chords[bar][idx]), human(5), stepDur * 5.2, vel, -0.34, false);
      }

      // Soft grand piano chord swell on beat 3 (beat16 === 8)
      if (beat16 === 8 && isBSection) {
        this.playGrandPianoChord(chords[bar].slice(0, 3).map(midiToFreq), human(4), stepDur * 7.5, 0.045);
      }

      // Lyrical Piano & Concert Flute duet
      const m = melody[bar][beat16];
      if (m > 0) {
        this.playGrandPiano(midiToFreq(m), human(3), stepDur * 8.5, 0.108, (m - 68) * 0.02);
        if (isSecondCycle && (beat16 === 0 || beat16 === 4 || beat16 === 7)) {
          this.playConcertFlute(midiToFreq(m), human(6), stepDur * 6.2, 0.068, true);
        }
      }

      // Gentle brushed snare & soft pulse in second cycle
      if (isSecondCycle) {
        if (beat16 === 0 || beat16 === 10) this.playAcousticKick(t, 0.11);
        if (beat16 === 8) this.playSoftBrushSnare(t, 0.055);
        if (beat16 % 4 === 2) this.playAcousticRide(t, 0.024);
      }
      return;
    }

    // =========================================================================
    // 2. KRONOS ISLAND — "Wind Over Emerald Meadows" (94 BPM)
    // Acoustic Nylon Guitar, Grand Piano, Cello, Flute, Fretless Bass & Live Kit
    // =========================================================================
    if (this.mode === 'kronos') {
      // Cmaj9 -> G6/B -> Am11 -> Fmaj9 | Dm9 -> Em7 -> Fmaj7 -> G13sus4
      const roots = [36, 35, 33, 41, 38, 40, 41, 43];
      const chords = [
        [52, 55, 59, 62],
        [50, 55, 59, 64],
        [52, 55, 60, 64],
        [53, 57, 60, 64],
        [53, 57, 60, 64],
        [52, 55, 59, 62],
        [53, 57, 60, 64],
        [53, 55, 60, 62],
      ];
      const fluteOrPiano = [
        [76, 0, 0, 74, 72, 0, 74, 0, 76, 0, 79, 0, 0, 0, 0, 0],
        [74, 0, 0, 72, 71, 0, 72, 0, 74, 0, 79, 0, 76, 0, 0, 0],
        [72, 0, 74, 0, 76, 0, 0, 79, 76, 0, 74, 0, 72, 0, 0, 0],
        [72, 0, 0, 76, 77, 0, 0, 76, 74, 0, 72, 0, 0, 0, 0, 0],
        [77, 0, 0, 76, 74, 0, 72, 0, 74, 0, 76, 0, 0, 0, 0, 0],
        [79, 0, 0, 76, 74, 0, 71, 0, 72, 0, 74, 0, 76, 0, 0, 0],
        [81, 0, 0, 79, 77, 0, 76, 0, 72, 0, 74, 0, 76, 0, 0, 0],
        [79, 0, 0, 76, 74, 0, 0, 72, 74, 0, 0, 0, 0, 0, 0, 0],
      ];

      if (beat16 === 0) {
        this.playWarmCello(midiToFreq(roots[bar]), t, stepDur * 14.8, 0.125 + this.intensity * 0.04);
        this.playStringEnsemble(
          chords[bar].map(midiToFreq),
          t,
          stepDur * 15.5,
          isBSection || isSecondCycle ? 0.044 : 0.028
        );
        if (isSecondCycle || this.intensity > 0.55) {
          this.playFrenchHorn(midiToFreq(chords[bar][1]), t, stepDur * 12, 0.042);
        }
      }

      // Live acoustic guitar folk-groove picking
      const folkPick: Record<number, number> = { 0: 0, 2: 1, 4: 2, 6: 3, 8: 1, 10: 2, 12: 3, 14: 2 };
      if (beat16 in folkPick) {
        const note = chords[bar][folkPick[beat16]];
        const vel = beat16 % 4 === 0 ? 0.068 : 0.046;
        this.playAcousticGuitar(midiToFreq(note), human(5), stepDur * 4.4, vel, -0.35, false);
      }

      // Rhodes electric piano warm pad comping on beat 1 & 3
      if (beat16 === 0 || (beat16 === 10 && isBSection)) {
        this.playRhodesChord(chords[bar].slice(0, 3).map(midiToFreq), human(3), stepDur * 6.5, 0.045, 0.32);
      }

      // Warm Fretless Bass moving organically
      if (beat16 === 0 || beat16 === 6 || beat16 === 10 || (beat16 === 14 && bar % 2 === 1)) {
        const bNote = beat16 === 14 ? roots[(bar + 1) % 8] + 12 : beat16 === 10 ? roots[bar] + 7 : roots[bar];
        this.playFretlessBass(midiToFreq(bNote), human(2), stepDur * 4.5, 0.165 + this.intensity * 0.05);
      }

      // Expressive Grand Piano + Concert Flute solo
      const mel = fluteOrPiano[bar][beat16];
      if (mel > 0) {
        this.playGrandPiano(midiToFreq(mel), human(3), stepDur * 6.2, 0.1, (mel - 72) * 0.02);
        if (isBSection || isSecondCycle || this.intensity > 0.48) {
          this.playConcertFlute(midiToFreq(mel), human(5), stepDur * 5.2, 0.064, true);
        }
      }

      // Starlight Acoustic Harp shimmer under Starfall weather
      if ((this.weather === 'starfall' || isSecondCycle) && (beat16 === 3 || beat16 === 11)) {
        this.playConcertHarp(midiToFreq(chords[bar][beat16 === 3 ? 3 : 2] + 12), human(4), stepDur * 6, 0.045);
      }

      // Organic Live Drums scale smoothly with exploration speed
      const drive = this.intensity;
      if (drive > 0.18 && (beat16 === 0 || beat16 === 10 || (isBSection && beat16 === 6))) {
        this.playAcousticKick(t, 0.12 + drive * 0.16);
      }
      if (drive > 0.25) {
        if (beat16 === 4 || beat16 === 12) {
          if (drive < 0.55) {
            this.playSoftBrushSnare(t, 0.05 + drive * 0.05);
          } else {
            this.playAcousticSnare(t, 0.08 + drive * 0.11, false);
          }
        } else if (drive > 0.6 && (beat16 === 7 || beat16 === 15)) {
          this.playAcousticSnare(t, 0.05, true); // subtle live ghost note
        }
      }
      if (drive > 0.34 && beat16 % 2 === 0) {
        this.playAcousticHat(human(4), beat16 % 4 === 2 ? 0.036 : 0.02, beat16 === 14 && isBSection);
      }
      return;
    }

    // =========================================================================
    // 3. ARES RUINED CYBER CITY — "Neon Overgrowth" (104 BPM)
    // Velvet Rhodes Maj9, Clean Chorus Guitar, Live Breakbeat Kit, Analog Sub & Strings
    // =========================================================================
    if (this.mode === 'ares') {
      // Fm9 -> Dbmaj9 -> Bbm11 -> C7sus4 | Abmaj9 -> Bbm7 -> Cm7 -> DbMaj7/Eb
      const roots = [41, 37, 34, 36, 44, 34, 36, 39];
      const chords = [
        [53, 56, 60, 67],
        [53, 56, 60, 63],
        [53, 56, 60, 65],
        [53, 55, 58, 63],
        [56, 60, 63, 67],
        [53, 56, 60, 65],
        [55, 58, 62, 67],
        [53, 56, 60, 65],
      ];
      const cityMel = [
        [75, 0, 0, 77, 79, 0, 0, 75, 72, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 72, 0, 75, 0, 0, 77, 75, 0, 72, 0, 68, 0, 0, 0],
        [77, 0, 0, 75, 73, 0, 0, 72, 70, 0, 0, 0, 72, 0, 0, 0],
        [75, 0, 0, 72, 70, 0, 0, 67, 68, 0, 70, 0, 0, 0, 0, 0],
        [79, 0, 0, 80, 82, 0, 0, 79, 75, 0, 0, 0, 72, 0, 0, 0],
        [77, 0, 0, 75, 73, 0, 0, 72, 73, 0, 75, 0, 0, 0, 0, 0],
        [79, 0, 0, 77, 75, 0, 0, 74, 75, 0, 77, 0, 79, 0, 0, 0],
        [80, 0, 79, 0, 77, 0, 75, 0, 72, 0, 0, 0, 0, 0, 0, 0],
      ];

      if (beat16 === 0) {
        this.playRhodesChord(chords[bar].map(midiToFreq), t, stepDur * 15.2, 0.068, -0.18);
        this.playStringEnsemble(
          chords[bar].map(midiToFreq),
          t,
          stepDur * 15.8,
          isSecondCycle ? 0.044 : 0.028
        );
        if (isSecondCycle) {
          this.playSymphonicChoir(midiToFreq(chords[bar][2]), t, stepDur * 14, 0.036);
        }
      }

      // Clean Neo-Soul / Post-Rock Electric Guitar delayed arpeggio licks
      if (beat16 === 2 || beat16 === 6 || beat16 === 10 || beat16 === 13) {
        const gIdx = beat16 === 2 ? 0 : beat16 === 6 ? 2 : beat16 === 10 ? 3 : 1;
        this.playCleanElectricGuitar(midiToFreq(chords[bar][gIdx] + 12), human(4), stepDur * 4.2, 0.058, 0.36);
      }

      // Deep warm Fretless Bass groove
      if (beat16 === 0 || beat16 === 3 || beat16 === 6 || beat16 === 10 || beat16 === 14) {
        const bMidi = beat16 === 14 ? roots[bar] + 7 : roots[bar];
        this.playFretlessBass(midiToFreq(bMidi), t, stepDur * 3.8, 0.21);
      }

      // Expressive Grand Piano & Violin moody theme
      const m = cityMel[bar][beat16];
      if (m > 0) {
        this.playGrandPiano(midiToFreq(m), human(3), stepDur * 6.5, 0.095, 0.08);
        if (isBSection || isSecondCycle) {
          this.playSoloViolin(midiToFreq(m), human(6), stepDur * 5.8, 0.058, -0.24);
        }
      }

      // Live Pocket Breakbeat Kit
      if (beat16 === 0 || beat16 === 6 || beat16 === 10 || (beat16 === 14 && bar % 2 === 1)) {
        this.playAcousticKick(t, 0.26);
      }
      if (beat16 === 4 || beat16 === 12) {
        this.playAcousticSnare(t, 0.17, false);
      } else if (beat16 === 7 || beat16 === 9 || beat16 === 15) {
        this.playAcousticSnare(t, 0.055, true);
      }
      if (beat16 % 2 === 0 || (isBSection && beat16 % 4 === 3)) {
        this.playAcousticHat(human(4), beat16 % 4 === 2 ? 0.044 : 0.024, beat16 === 10 && bar % 2 === 1);
      }
      return;
    }

    // =========================================================================
    // 4. CYBER SPACE STAGES (Modern Live Band / Liquid DnB / Jazz-Fusion / Post-Rock)
    // =========================================================================
    if (this.mode === 'cyberspace') {
      if (this.cyberStageId === 'portal_1_1') {
        // 1-1: Uplifting Modern Pop-Rock & Acoustic Piano ("Emerald Coastline", 138 BPM)
        const roots = [40, 36, 43, 38, 33, 41, 36, 38];
        const chords = [
          [59, 64, 67, 71],
          [55, 60, 64, 67],
          [59, 62, 67, 71],
          [57, 62, 66, 69],
          [57, 60, 64, 69],
          [53, 57, 60, 65],
          [55, 60, 64, 67],
          [57, 62, 66, 69],
        ];
        const lead = [
          [76, 0, 79, 0, 83, 0, 0, 79, 76, 0, 74, 0, 76, 0, 0, 0],
          [72, 0, 76, 0, 79, 0, 0, 76, 74, 0, 72, 0, 74, 0, 0, 0],
          [74, 0, 79, 0, 83, 0, 0, 81, 79, 0, 76, 0, 74, 0, 0, 0],
          [78, 0, 76, 0, 74, 0, 71, 0, 74, 0, 76, 0, 78, 0, 0, 0],
          [81, 0, 79, 0, 76, 0, 0, 74, 72, 0, 74, 0, 76, 0, 0, 0],
          [77, 0, 76, 0, 72, 0, 0, 74, 76, 0, 79, 0, 76, 0, 0, 0],
          [79, 0, 83, 0, 84, 0, 0, 83, 79, 0, 76, 0, 74, 0, 0, 0],
          [81, 0, 78, 0, 74, 0, 78, 0, 81, 0, 83, 0, 86, 0, 0, 0],
        ];
        this.scheduleModernBandLayer(roots, chords, lead, bar, beat16, isBSection, isSecondCycle, t, stepDur, 'indie_rock');
        return;
      }

      if (this.cyberStageId === 'portal_1_2') {
        // 1-2: Liquid Drum'n'Bass with Rhodes & Warm Sub ("Neon Refinery", 162 BPM)
        const roots = [33, 41, 38, 40, 33, 41, 38, 40];
        const chords = [
          [57, 60, 64, 67],
          [53, 57, 60, 64],
          [50, 53, 57, 64],
          [52, 55, 59, 62],
          [57, 60, 64, 71],
          [53, 57, 60, 69],
          [50, 53, 57, 64],
          [52, 56, 59, 64],
        ];
        const lead = [
          [76, 0, 0, 79, 0, 0, 76, 0, 72, 0, 74, 0, 76, 0, 0, 0],
          [77, 0, 0, 76, 0, 0, 72, 0, 69, 0, 72, 0, 74, 0, 0, 0],
          [74, 0, 0, 76, 0, 0, 72, 0, 69, 0, 72, 0, 76, 0, 0, 0],
          [79, 0, 0, 76, 0, 0, 74, 0, 71, 0, 72, 0, 74, 0, 0, 0],
          [81, 0, 0, 79, 0, 0, 76, 0, 74, 0, 76, 0, 79, 0, 0, 0],
          [77, 0, 0, 76, 0, 0, 72, 0, 76, 0, 79, 0, 76, 0, 0, 0],
          [74, 0, 0, 77, 0, 0, 76, 0, 74, 0, 72, 0, 74, 0, 0, 0],
          [76, 0, 0, 79, 0, 0, 81, 0, 79, 0, 76, 0, 74, 0, 0, 0],
        ];
        this.scheduleModernBandLayer(roots, chords, lead, bar, beat16, isBSection, isSecondCycle, t, stepDur, 'liquid_dnb');
        return;
      }

      if (this.cyberStageId === 'portal_1_3') {
        // 1-3: Live Jazz-Fusion Brass, Rhodes & Slap Bass ("Midnight Expressway", 144 BPM)
        const roots = [40, 36, 38, 35, 40, 36, 38, 47];
        const chords = [
          [55, 59, 62, 66],
          [52, 55, 59, 62],
          [54, 57, 60, 64],
          [50, 54, 57, 62],
          [55, 59, 62, 64],
          [52, 55, 59, 60],
          [54, 57, 60, 64],
          [51, 54, 57, 63],
        ];
        const lead = [
          [76, 0, 79, 0, 83, 0, 79, 0, 76, 0, 74, 0, 76, 0, 0, 0],
          [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0, 74, 0, 0, 0],
          [74, 0, 78, 0, 81, 0, 78, 0, 76, 0, 78, 0, 81, 0, 0, 0],
          [83, 0, 81, 0, 79, 0, 78, 0, 76, 0, 74, 0, 71, 0, 0, 0],
          [83, 0, 86, 0, 88, 0, 86, 0, 83, 0, 79, 0, 81, 0, 0, 0],
          [84, 0, 83, 0, 79, 0, 76, 0, 79, 0, 81, 0, 79, 0, 0, 0],
          [81, 0, 83, 0, 86, 0, 83, 0, 81, 0, 78, 0, 79, 0, 0, 0],
          [83, 0, 81, 0, 79, 0, 78, 0, 76, 0, 79, 0, 83, 0, 0, 0],
        ];
        this.scheduleModernBandLayer(roots, chords, lead, bar, beat16, isBSection, isSecondCycle, t, stepDur, 'jazz_fusion');
        return;
      }

      if (this.cyberStageId === 'portal_1_4') {
        // 1-4: Ethereal Acoustic Piano, Nylon Guitar, Harp & Solo Violin ("Cloud Sanctuary", 126 BPM)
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
        const lead = [
          [81, 0, 84, 0, 83, 0, 79, 0, 76, 0, 79, 0, 81, 0, 0, 0],
          [79, 0, 83, 0, 81, 0, 76, 0, 74, 0, 76, 0, 79, 0, 0, 0],
          [77, 0, 81, 0, 79, 0, 76, 0, 72, 0, 74, 0, 77, 0, 0, 0],
          [76, 0, 79, 0, 76, 0, 74, 0, 71, 0, 74, 0, 76, 0, 0, 0],
          [84, 0, 88, 0, 86, 0, 83, 0, 81, 0, 83, 0, 84, 0, 0, 0],
          [83, 0, 86, 0, 84, 0, 81, 0, 79, 0, 81, 0, 83, 0, 0, 0],
          [81, 0, 84, 0, 83, 0, 79, 0, 77, 0, 79, 0, 81, 0, 0, 0],
          [83, 0, 84, 0, 80, 0, 76, 0, 79, 0, 80, 0, 83, 0, 0, 0],
        ];
        this.scheduleModernBandLayer(roots, chords, lead, bar, beat16, isBSection, isSecondCycle, t, stepDur, 'acoustic_sky');
        return;
      }

      if (this.cyberStageId === 'portal_1_5') {
        // 1-5: Cinematic Post-Rock Orchestra & Guitar ("Skyline Sprint", 142 BPM)
        const roots = [38, 45, 43, 41, 38, 43, 45, 40];
        const chords = [
          [57, 62, 66, 69],
          [57, 61, 64, 69],
          [55, 59, 62, 67],
          [53, 57, 60, 65],
          [53, 57, 62, 65],
          [55, 58, 62, 67],
          [57, 60, 64, 69],
          [56, 59, 64, 68],
        ];
        const lead = [
          [74, 0, 78, 0, 81, 0, 78, 0, 74, 0, 76, 0, 81, 0, 0, 0],
          [81, 0, 85, 0, 88, 0, 85, 0, 81, 0, 79, 0, 81, 0, 0, 0],
          [79, 0, 83, 0, 86, 0, 83, 0, 79, 0, 78, 0, 79, 0, 0, 0],
          [77, 0, 81, 0, 84, 0, 81, 0, 77, 0, 76, 0, 77, 0, 0, 0],
          [74, 0, 77, 0, 81, 0, 84, 0, 81, 0, 79, 0, 77, 0, 0, 0],
          [79, 0, 82, 0, 86, 0, 82, 0, 79, 0, 77, 0, 82, 0, 0, 0],
          [81, 0, 84, 0, 88, 0, 84, 0, 81, 0, 83, 0, 86, 0, 0, 0],
          [88, 0, 86, 0, 83, 0, 80, 0, 79, 0, 83, 0, 88, 0, 0, 0],
        ];
        this.scheduleModernBandLayer(roots, chords, lead, bar, beat16, isBSection, isSecondCycle, t, stepDur, 'post_rock');
        return;
      }

      // 1-6: Hybrid Modern Action Rock & Symphonic Choir ("Crimson Inferno", 148 BPM)
      const roots = [36, 32, 34, 31, 36, 39, 34, 31];
      const chords = [
        [55, 60, 63, 67],
        [56, 60, 63, 68],
        [53, 58, 62, 65],
        [55, 59, 62, 67],
        [55, 60, 63, 67],
        [55, 58, 63, 67],
        [53, 58, 62, 65],
        [55, 59, 62, 67],
      ];
      const lead = [
        [72, 0, 75, 0, 79, 0, 75, 0, 74, 0, 72, 0, 75, 0, 0, 0],
        [68, 0, 72, 0, 75, 0, 79, 0, 75, 0, 74, 0, 72, 0, 0, 0],
        [70, 0, 74, 0, 77, 0, 82, 0, 77, 0, 75, 0, 74, 0, 0, 0],
        [71, 0, 74, 0, 79, 0, 77, 0, 74, 0, 72, 0, 74, 0, 0, 0],
        [84, 0, 82, 0, 79, 0, 75, 0, 79, 0, 84, 0, 87, 0, 0, 0],
        [87, 0, 86, 0, 82, 0, 79, 0, 82, 0, 86, 0, 84, 0, 0, 0],
        [82, 0, 84, 0, 86, 0, 82, 0, 79, 0, 77, 0, 79, 0, 0, 0],
        [83, 0, 86, 0, 87, 0, 86, 0, 83, 0, 79, 0, 86, 0, 0, 0],
      ];
      this.scheduleModernBandLayer(roots, chords, lead, bar, beat16, isBSection, isSecondCycle, t, stepDur, 'hybrid_action');
      return;
    }

    // =========================================================================
    // 5. TITAN BOSS — Modern Symphonic Metal & Hybrid Trailer Score (150 BPM)
    // =========================================================================
    if (this.mode === 'titan') {
      const roots = [38, 34, 36, 33, 31, 34, 36, 33];
      const chords = [
        [53, 57, 62, 65],
        [50, 53, 58, 62],
        [52, 55, 60, 64],
        [49, 52, 57, 61],
        [50, 55, 58, 62],
        [53, 58, 62, 65],
        [52, 55, 60, 64],
        [52, 57, 61, 64],
      ];
      const lead = [
        [74, 0, 77, 0, 81, 0, 79, 0, 77, 0, 74, 0, 72, 0, 0, 0],
        [74, 0, 77, 0, 82, 0, 81, 0, 77, 0, 74, 0, 72, 0, 0, 0],
        [76, 0, 79, 0, 84, 0, 83, 0, 79, 0, 76, 0, 74, 0, 0, 0],
        [73, 0, 76, 0, 81, 0, 85, 0, 81, 0, 79, 0, 76, 0, 0, 0],
        [79, 0, 82, 0, 86, 0, 84, 0, 82, 0, 79, 0, 77, 0, 0, 0],
        [82, 0, 81, 0, 79, 0, 77, 0, 74, 0, 77, 0, 82, 0, 0, 0],
        [84, 0, 83, 0, 81, 0, 79, 0, 76, 0, 79, 0, 84, 0, 0, 0],
        [81, 0, 0, 0, 85, 0, 0, 0, 86, 0, 85, 0, 81, 0, 0, 0],
      ];

      if (beat16 === 0) {
        this.playWarmCello(midiToFreq(roots[bar]), t, stepDur * 15, 0.145);
        this.playStringEnsemble(chords[bar].map(midiToFreq), t, stepDur * 15.5, 0.044);
        this.playSymphonicChoir(midiToFreq(chords[bar][2] + 12), t, stepDur * 14, isSecondCycle ? 0.068 : 0.048);
        this.playFrenchHorn(midiToFreq(chords[bar][0]), t, stepDur * 12, 0.065);
        this.playTimpaniRoll(midiToFreq(roots[bar]), t, 0.24);
        if (bar === 0 || bar === 4) this.playAcousticCrash(t, 0.1, -0.35);
      }

      // Live Double-Kick Metal Groove
      if (beat16 === 0 || beat16 === 2 || beat16 === 3 || beat16 === 6 || beat16 === 8 || beat16 === 10 || beat16 === 11) {
        this.playAcousticKick(t, 0.34);
      }
      if (beat16 === 4 || beat16 === 12) {
        this.playAcousticSnare(t, 0.24, false);
      } else if (bar === 7 && beat16 >= 12) {
        this.playAcousticSnare(t, 0.17, false);
      }
      if (beat16 % 2 === 0) {
        this.playAcousticRide(t, 0.055);
      }

      // Dual-tracked stereo distorted rock rhythm guitars + tight electric bass
      const chug = beat16 === 0 || beat16 === 2 || beat16 === 3 || beat16 === 6 || beat16 === 8 || beat16 === 10 || beat16 === 14;
      if (chug) {
        this.playFretlessBass(midiToFreq(roots[bar]), t, stepDur * 2.2, 0.22);
        this.playOverdriveGuitar(midiToFreq(roots[bar] + 12), t, stepDur * 2.4, 0.082, -0.45);
        this.playOverdriveGuitar(midiToFreq(roots[bar] + 19), t, stepDur * 2.4, 0.072, 0.45);
      }
      const mel = lead[bar][beat16];
      if (mel > 0) {
        this.playLeadGuitar(midiToFreq(mel), t, stepDur * 4.5, 0.092, 0.12);
        this.playSoloViolin(midiToFreq(mel), t, stepDur * 4.8, 0.055, -0.15);
      }
      return;
    }

    // =========================================================================
    // 6. SUPER SONIC — Triumphant Post-Rock & Orchestral Anthem (154 BPM)
    // =========================================================================
    const roots = [40, 36, 38, 35, 36, 38, 40, 35];
    const chords = [
      [59, 64, 67, 71],
      [55, 60, 64, 67],
      [57, 62, 66, 69],
      [54, 59, 62, 66],
      [55, 60, 64, 67],
      [57, 62, 66, 69],
      [59, 64, 67, 71],
      [54, 59, 63, 66],
    ];
    const superMel = [
      [76, 0, 79, 0, 83, 0, 86, 0, 83, 0, 79, 0, 76, 0, 0, 0],
      [79, 0, 83, 0, 84, 0, 83, 0, 79, 0, 76, 0, 79, 0, 0, 0],
      [81, 0, 83, 0, 86, 0, 83, 0, 81, 0, 78, 0, 74, 0, 0, 0],
      [83, 0, 81, 0, 78, 0, 74, 0, 76, 0, 78, 0, 83, 0, 0, 0],
      [84, 0, 83, 0, 79, 0, 76, 0, 79, 0, 84, 0, 86, 0, 0, 0],
      [86, 0, 83, 0, 81, 0, 78, 0, 81, 0, 86, 0, 88, 0, 0, 0],
      [88, 0, 86, 0, 83, 0, 79, 0, 83, 0, 86, 0, 88, 0, 0, 0],
      [87, 0, 83, 0, 81, 0, 78, 0, 83, 0, 87, 0, 91, 0, 0, 0],
    ];
    if (beat16 === 0) {
      if (bar === 0 || bar === 4) {
        this.playAcousticCrash(t, 0.095, 0.36);
        this.playTimpaniRoll(midiToFreq(roots[bar]), t, 0.22);
      }
      this.playWarmCello(midiToFreq(roots[bar]), t, stepDur * 15, 0.14);
      this.playStringEnsemble(chords[bar].map(midiToFreq), t, stepDur * 15.2, 0.048);
      this.playFrenchHorn(midiToFreq(chords[bar][0]), t, stepDur * 12, 0.072);
      this.playSymphonicChoir(midiToFreq(chords[bar][2]), t, stepDur * 14, 0.052);
    }
    if (beat16 % 4 === 0 || beat16 === 10) this.playAcousticKick(t, 0.32);
    if (beat16 === 4 || beat16 === 12) this.playAcousticSnare(t, 0.22, false);
    if (beat16 % 2 === 1) this.playAcousticRide(t, 0.055);
    if (beat16 % 2 === 0) {
      this.playFretlessBass(midiToFreq(roots[bar]), t, stepDur * 2.2, 0.21);
      if (beat16 === 0 || beat16 === 4 || beat16 === 8 || beat16 === 12) {
        this.playOverdriveGuitar(midiToFreq(roots[bar] + 12), t, stepDur * 4.2, 0.078, -0.38);
        this.playOverdriveGuitar(midiToFreq(roots[bar] + 19), t, stepDur * 4.2, 0.07, 0.38);
      }
      if (beat16 % 4 === 2) {
        this.playGrandPianoChord(chords[bar].slice(0, 3).map(midiToFreq), t, stepDur * 3.2, 0.058);
      }
    }
    const sm = superMel[bar][beat16];
    if (sm > 0) {
      this.playLeadGuitar(midiToFreq(sm), t, stepDur * 4.2, 0.088, 0.1);
      this.playSoloViolin(midiToFreq(sm), t, stepDur * 4.5, 0.06, -0.15);
    }
  }

  private scheduleModernBandLayer(
    roots: number[],
    chords: number[][],
    lead8: number[][],
    bar: number,
    beat16: number,
    isBSection: boolean,
    isSecondCycle: boolean,
    t: number,
    stepDur: number,
    style: 'indie_rock' | 'liquid_dnb' | 'jazz_fusion' | 'acoustic_sky' | 'post_rock' | 'hybrid_action'
  ): void {
    const human = (ms: number) => t + (Math.sin(beat16 * 1.9 + ms) * 0.5 + 0.5) * (ms / 1000);

    // 1. Live Orchestral Cushion & Chord Instruments
    if (beat16 === 0) {
      this.playWarmCello(midiToFreq(roots[bar]), t, stepDur * 14.5, 0.125);
      this.playStringEnsemble(
        chords[bar].map(midiToFreq),
        t,
        stepDur * 15,
        isSecondCycle ? 0.044 : 0.03
      );
      if (style === 'liquid_dnb' || style === 'jazz_fusion') {
        this.playRhodesChord(chords[bar].map(midiToFreq), t, stepDur * 11, 0.072, -0.22);
      }
      if (isBSection || isSecondCycle) {
        if (style === 'post_rock' || style === 'hybrid_action' || style === 'jazz_fusion') {
          this.playFrenchHorn(midiToFreq(chords[bar][0]), t, stepDur * 10, 0.052);
        }
      }
      if (style === 'acoustic_sky' || style === 'hybrid_action' || isSecondCycle) {
        this.playSymphonicChoir(
          midiToFreq(chords[bar][2]),
          t,
          stepDur * 13,
          style === 'hybrid_action' ? 0.056 : 0.038
        );
      }
      if (bar === 0 || bar === 4) {
        this.playAcousticCrash(t, style === 'acoustic_sky' ? 0.055 : 0.088, bar === 0 ? -0.4 : 0.4);
      }
    }

    // 2. Live Acoustic Drum Groove per Genre
    if (style === 'liquid_dnb') {
      // Classic authentic Liquid DnB two-step breakbeat
      if (beat16 === 0 || beat16 === 10) this.playAcousticKick(t, 0.31);
      if (beat16 === 4 || beat16 === 12) this.playAcousticSnare(t, 0.22, false);
      else if (beat16 === 7 || beat16 === 9 || beat16 === 15) this.playAcousticSnare(t, 0.075, true);
      if (beat16 % 2 === 0) {
        this.playAcousticHat(human(4), beat16 % 4 === 2 ? 0.052 : 0.028, beat16 === 14);
      }
    } else if (style === 'acoustic_sky') {
      // Soft live acoustic percussion groove
      if (beat16 === 0 || beat16 === 10) this.playAcousticKick(t, 0.2);
      if (beat16 === 4 || beat16 === 12) this.playSoftBrushSnare(t, 0.095);
      if (beat16 % 2 === 0) this.playAcousticRide(human(4), 0.034);
    } else {
      // Punchy live rock / fusion stadium drums
      if (beat16 === 0 || beat16 === 6 || beat16 === 8 || (beat16 === 14 && bar % 2 === 1)) {
        this.playAcousticKick(t, 0.3);
      }
      if (beat16 === 4 || beat16 === 12) {
        this.playAcousticSnare(t, 0.21, false);
      } else if ((beat16 === 7 || beat16 === 15) && (bar === 3 || bar === 7 || style === 'jazz_fusion')) {
        this.playAcousticSnare(t, 0.085, true);
      }
      if (beat16 % 2 === 0) {
        this.playAcousticHat(human(3), beat16 % 4 === 2 ? 0.05 : 0.028, beat16 === 14);
      }
    }

    // 3. Live Electric / Fretless Bass (groove phrasing rather than robotic square wave)
    if (beat16 === 0 || beat16 === 4 || beat16 === 6 || beat16 === 10 || beat16 === 12 || beat16 === 14) {
      const bMidi = beat16 === 14 ? roots[bar] + 7 : beat16 === 10 && style === 'jazz_fusion' ? roots[bar] + 12 : roots[bar];
      this.playFretlessBass(midiToFreq(bMidi), t, stepDur * 2.5, 0.205);
    }

    // 4. Rhythm Guitar / Grand Piano / Harp Accompaniment
    if (style === 'indie_rock' || style === 'post_rock') {
      if (beat16 === 0 || beat16 === 6 || beat16 === 12) {
        this.playAcousticGuitarChord(chords[bar].slice(0, 3).map(midiToFreq), human(5), stepDur * 4.5, 0.058, -0.35);
      }
      if (beat16 % 4 === 0) {
        this.playGrandPiano(midiToFreq(chords[bar][beat16 / 4] + 12), human(3), stepDur * 4.2, 0.068, 0.25);
      }
      if ((isBSection || isSecondCycle) && (beat16 === 0 || beat16 === 6 || beat16 === 8)) {
        this.playOverdriveGuitar(midiToFreq(roots[bar] + 12), t, stepDur * 3.4, 0.064, 0.42);
      }
    } else if (style === 'liquid_dnb') {
      if (beat16 === 6 || beat16 === 14) {
        this.playRhodesChord(chords[bar].slice(0, 3).map(midiToFreq), human(4), stepDur * 4, 0.052, 0.34);
      }
      if (beat16 % 4 === 2) {
        this.playCleanElectricGuitar(midiToFreq(chords[bar][(beat16 - 2) / 4] + 12), human(4), stepDur * 3.5, 0.048, -0.36);
      }
    } else if (style === 'jazz_fusion') {
      if (beat16 === 3 || beat16 === 6 || beat16 === 10 || beat16 === 14) {
        this.playRhodesChord(chords[bar].map(midiToFreq), human(4), stepDur * 2.4, 0.056, 0.32);
      }
      if (beat16 === 0 || beat16 === 10) {
        this.playCleanElectricGuitar(midiToFreq(chords[bar][2]), human(3), stepDur * 3.5, 0.054, -0.34);
      }
    } else if (style === 'acoustic_sky') {
      if (beat16 % 2 === 0) {
        this.playAcousticGuitar(midiToFreq(chords[bar][beat16 % 4]), human(5), stepDur * 4.8, 0.056, -0.36, false);
      }
      if (beat16 % 4 === 0) {
        this.playConcertHarp(midiToFreq(chords[bar][beat16 / 4] + 12), human(4), stepDur * 5.2, 0.048);
      }
    } else if (style === 'hybrid_action') {
      if (beat16 === 0 || beat16 === 3 || beat16 === 6 || beat16 === 10 || beat16 === 12) {
        this.playOverdriveGuitar(midiToFreq(roots[bar] + 12), t, stepDur * 2.5, 0.072, -0.4);
        this.playOverdriveGuitar(midiToFreq(roots[bar] + 19), t, stepDur * 2.5, 0.062, 0.4);
      }
      if (beat16 % 4 === 0) {
        this.playGrandPiano(midiToFreq(chords[bar][beat16 / 4] + 12), t, stepDur * 3.2, 0.068, 0.1);
      }
    }

    // 5. Expressive Live Lead Melody (Piano / Flute / Violin / Lead Guitar)
    const lead = lead8[bar][beat16];
    if (lead > 0) {
      if (style === 'acoustic_sky') {
        this.playGrandPiano(midiToFreq(lead), human(3), stepDur * 5.2, 0.092, 0.12);
        this.playSoloViolin(midiToFreq(lead), human(6), stepDur * 5.4, 0.062, -0.2);
      } else if (style === 'liquid_dnb') {
        this.playConcertFlute(midiToFreq(lead), human(4), stepDur * 4.5, 0.078, true);
        this.playGrandPiano(midiToFreq(lead - 12), human(2), stepDur * 4.2, 0.064, 0.18);
      } else if (style === 'jazz_fusion') {
        this.playFrenchHorn(midiToFreq(lead - 12), t, stepDur * 3.8, 0.072);
        this.playCleanElectricGuitar(midiToFreq(lead), human(3), stepDur * 4.2, 0.074, 0.2);
      } else {
        this.playLeadGuitar(midiToFreq(lead), t, stepDur * 4.2, 0.082, 0.12);
        if (isBSection || isSecondCycle) {
          this.playSoloViolin(midiToFreq(lead), human(5), stepDur * 4.6, 0.052, -0.2);
        }
      }
    }
  }

  // ===========================================================================
  // PHYSICAL-MODELED & ACOUSTIC FOURIER INSTRUMENTS
  // ===========================================================================

  private playGrandPiano(freq: number, t: number, dur: number, vol: number, pan = 0): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    // Two slightly stretched unison strings (real grand piano choir tuning)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.setPeriodicWave(this.waves.piano);
    osc2.setPeriodicWave(this.waves.piano);
    osc1.frequency.setValueAtTime(freq * 0.9992, safeT);
    osc2.frequency.setValueAtTime(freq * 1.0008, safeT);

    // Subtle felt-hammer attack brightness sweep
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5800, freq * 7.5), safeT);
    filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.9), safeT + Math.min(dur, 1.4));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.009);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.42), safeT + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    // Subtle felt hammer thump (skipped in compact mobile audio mode to save noise/filter nodes)
    if (this.noiseBuffer && !this.isCompactAudio) {
      const thump = this.ctx.createBufferSource();
      thump.buffer = this.noiseBuffer;
      const thFilter = this.ctx.createBiquadFilter();
      thFilter.type = 'bandpass';
      thFilter.frequency.value = Math.min(1800, Math.max(350, freq * 2.2));
      thFilter.Q.value = 1.6;
      const thGain = this.ctx.createGain();
      thGain.gain.setValueAtTime(vol * 0.16, safeT);
      thGain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.022);
      thump.connect(thFilter);
      thFilter.connect(thGain);
      thGain.connect(gain);
      thump.start(safeT);
      thump.stop(safeT + 0.026);
    }

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    this.routeToStage(gain, pan, 0.52, 0.18);

    osc1.start(safeT);
    osc2.start(safeT);
    osc1.stop(safeT + dur + 0.04);
    osc2.stop(safeT + dur + 0.04);
  }

  private playGrandPianoChord(freqs: number[], t: number, dur: number, vol: number): void {
    freqs.forEach((f, idx) => {
      // Natural human pianist chord roll (10ms stagger)
      this.playGrandPiano(f, t + idx * 0.011, dur, vol * (idx === freqs.length - 1 ? 1.0 : 0.85), -0.2 + idx * 0.18);
    });
  }

  private playRhodesChord(freqs: number[], t: number, dur: number, vol: number, pan = 0): void {
    if (!this.ctx || !this.waves) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.waves || !Number.isFinite(freq) || freq <= 0) return;
      const noteT = safeT + idx * 0.009;
      const tine = this.ctx.createOscillator();
      const bell = this.ctx.createOscillator();
      tine.setPeriodicWave(this.waves.rhodes);
      bell.type = 'sine';
      tine.frequency.setValueAtTime(freq, noteT);
      bell.frequency.setValueAtTime(freq * 4, noteT);

      const bellGain = this.ctx.createGain();
      bellGain.gain.setValueAtTime(vol * 0.22, noteT);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, noteT + 0.14);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, noteT);
      gain.gain.linearRampToValueAtTime(vol * 0.72, noteT + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteT + dur);

      tine.connect(gain);
      bell.connect(bellGain);
      bellGain.connect(gain);
      this.routeToStage(gain, pan + (idx - 1.5) * 0.08, 0.56, 0.22);

      tine.start(noteT);
      bell.start(noteT);
      tine.stop(noteT + dur + 0.03);
      bell.stop(noteT + 0.16);
    });
  }

  private playAcousticGuitar(
    freq: number,
    t: number,
    dur: number,
    vol: number,
    pan = -0.32,
    muted = false
  ): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const osc = this.ctx.createOscillator();
    osc.setPeriodicWave(this.waves.nylonGuitar);
    osc.frequency.setValueAtTime(freq, safeT);

    // Wooden guitar body resonance at ~190Hz + warm pluck filter sweep
    const bodyFilter = this.ctx.createBiquadFilter();
    bodyFilter.type = 'peaking';
    bodyFilter.frequency.value = 195;
    bodyFilter.Q.value = 1.8;
    bodyFilter.gain.value = 3.5;

    const pluckFilter = this.ctx.createBiquadFilter();
    pluckFilter.type = 'lowpass';
    pluckFilter.frequency.setValueAtTime(muted ? 1100 : 3400, safeT);
    pluckFilter.frequency.exponentialRampToValueAtTime(420, safeT + (muted ? dur * 0.45 : dur));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + (muted ? dur * 0.5 : dur));

    // Finger/pick transient brush (lightweight skip on mobile compact mode)
    if (this.noiseBuffer && !this.isCompactAudio) {
      const pick = this.ctx.createBufferSource();
      pick.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2600;
      bp.Q.value = 1.4;
      const pGain = this.ctx.createGain();
      pGain.gain.setValueAtTime(vol * 0.22, safeT);
      pGain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.014);
      pick.connect(bp);
      bp.connect(pGain);
      pGain.connect(gain);
      pick.start(safeT);
      pick.stop(safeT + 0.018);
    }

    osc.connect(bodyFilter);
    bodyFilter.connect(pluckFilter);
    pluckFilter.connect(gain);
    this.routeToStage(gain, pan, muted ? 0.16 : 0.42, muted ? 0 : 0.14);

    osc.start(safeT);
    osc.stop(safeT + dur + 0.03);
  }

  private playAcousticGuitarChord(freqs: number[], t: number, dur: number, vol: number, pan = -0.35): void {
    freqs.forEach((f, idx) => {
      // Realistic downward strum timing (~16ms between strings)
      this.playAcousticGuitar(f, t + idx * 0.016, dur, vol * 0.85, pan + idx * 0.05, false);
    });
  }

  private playCleanElectricGuitar(freq: number, t: number, dur: number, vol: number, pan = 0.34): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    // Subtle stereo chorus pair
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.setPeriodicWave(this.waves.nylonGuitar);
    osc2.setPeriodicWave(this.waves.electricGuitar);
    osc1.frequency.setValueAtTime(freq * 0.9985, safeT);
    osc2.frequency.setValueAtTime(freq * 1.0015, safeT);

    const amp = this.ctx.createBiquadFilter();
    amp.type = 'lowpass';
    amp.frequency.setValueAtTime(3200, safeT);
    amp.frequency.exponentialRampToValueAtTime(920, safeT + dur);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.34;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc1.connect(amp);
    osc2.connect(g2);
    g2.connect(amp);
    amp.connect(gain);
    this.routeToStage(gain, pan, 0.55, 0.32);

    osc1.start(safeT);
    osc2.start(safeT);
    osc1.stop(safeT + dur + 0.03);
    osc2.stop(safeT + dur + 0.03);
  }

  private playOverdriveGuitar(freq: number, t: number, dur: number, vol: number, pan = 0): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.setPeriodicWave(this.waves.electricGuitar);
    osc2.setPeriodicWave(this.waves.electricGuitar);
    osc1.frequency.setValueAtTime(freq * 0.997, safeT);
    osc2.frequency.setValueAtTime(freq * 1.003, safeT);

    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.guitarCurve;
    shaper.oversample = this.isCompactAudio ? 'none' : '2x';

    // Real 4x12 guitar cabinet EQ curve (warm low resonance, mid focus, smooth roll-off above 2.6kHz)
    const cab = this.ctx.createBiquadFilter();
    cab.type = 'lowpass';
    cab.frequency.setValueAtTime(2500, safeT);
    cab.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc1.connect(shaper);
    osc2.connect(shaper);
    shaper.connect(cab);
    cab.connect(gain);
    this.routeToStage(gain, pan, 0.25, 0.06);

    osc1.start(safeT);
    osc2.start(safeT);
    osc1.stop(safeT + dur + 0.03);
    osc2.stop(safeT + dur + 0.03);
  }

  private playLeadGuitar(freq: number, t: number, dur: number, vol: number, pan = 0.12): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const osc = this.ctx.createOscillator();
    osc.setPeriodicWave(this.waves.electricGuitar);
    // Gentle expressive slide-in pitch inflection
    osc.frequency.setValueAtTime(freq * 0.988, safeT);
    osc.frequency.exponentialRampToValueAtTime(freq, safeT + 0.045);

    if (dur >= 0.24 && !this.isCompactAudio) {
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(5.4, safeT);
      lfoGain.gain.setValueAtTime(0, safeT);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.0065, safeT + Math.min(0.16, dur * 0.45));
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(safeT);
      lfo.stop(safeT + dur + 0.03);
    }

    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.guitarCurve;
    shaper.oversample = this.isCompactAudio ? 'none' : '2x';

    const cab = this.ctx.createBiquadFilter();
    cab.type = 'lowpass';
    cab.frequency.setValueAtTime(2800, safeT);
    cab.frequency.exponentialRampToValueAtTime(1450, safeT + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc.connect(shaper);
    shaper.connect(cab);
    cab.connect(gain);
    this.routeToStage(gain, pan, 0.52, 0.28);

    osc.start(safeT);
    osc.stop(safeT + dur + 0.03);
  }

  private playStringEnsemble(freqs: number[], t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.waves || freqs.length === 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);
    const activeFreqs = this.isCompactAudio ? freqs.slice(0, 3) : freqs;

    // Shared stereo filter + L/R ensemble gains (cuts node count by ~75% vs per-note filters/LFOs)
    const filterL = this.ctx.createBiquadFilter();
    const filterR = this.ctx.createBiquadFilter();
    [filterL, filterR].forEach((f) => {
      f.type = 'lowpass';
      f.frequency.setValueAtTime(980, safeT);
      f.frequency.linearRampToValueAtTime(2150, safeT + Math.min(0.55, dur * 0.4));
      f.frequency.exponentialRampToValueAtTime(1050, safeT + dur);
    });

    const gainL = this.ctx.createGain();
    const gainR = this.ctx.createGain();
    const amp = vol * (this.isCompactAudio ? 0.72 : 0.62);
    [gainL, gainR].forEach((g) => {
      g.gain.setValueAtTime(0.0001, safeT);
      g.gain.linearRampToValueAtTime(amp, safeT + Math.min(0.36, dur * 0.34));
      g.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);
    });

    filterL.connect(gainL);
    filterR.connect(gainR);
    this.routeToStage(gainL, -0.38, 0.65, 0);
    this.routeToStage(gainR, 0.38, 0.65, 0);

    for (let i = 0; i < activeFreqs.length; i++) {
      const freq = activeFreqs[i];
      if (!Number.isFinite(freq) || freq <= 0) continue;
      const oscL = this.ctx.createOscillator();
      oscL.setPeriodicWave(this.waves.violin);
      oscL.frequency.setValueAtTime(freq * 0.9968, safeT);
      oscL.connect(filterL);
      oscL.start(safeT);
      oscL.stop(safeT + dur + 0.05);

      if (!this.isCompactAudio || i < 2) {
        const oscR = this.ctx.createOscillator();
        oscR.setPeriodicWave(this.waves.violin);
        oscR.frequency.setValueAtTime(freq * 1.0032, safeT);
        oscR.connect(filterR);
        oscR.start(safeT);
        oscR.stop(safeT + dur + 0.05);
      } else {
        oscL.connect(filterR);
      }
    }
  }

  private playSoloViolin(freq: number, t: number, dur: number, vol: number, pan = -0.22): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const osc = this.ctx.createOscillator();
    osc.setPeriodicWave(this.waves.violin);
    osc.frequency.setValueAtTime(freq * 0.99, safeT);
    osc.frequency.linearRampToValueAtTime(freq, safeT + 0.055);

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.setValueAtTime(5.5, safeT);
    lfoGain.gain.setValueAtTime(0, safeT);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.0055, safeT + Math.min(0.22, dur * 0.4));
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start(safeT);
    lfo.stop(safeT + dur + 0.04);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, safeT);
    filter.frequency.exponentialRampToValueAtTime(1250, safeT + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + Math.min(0.11, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc.connect(filter);
    filter.connect(gain);
    this.routeToStage(gain, pan, 0.62, 0.16);

    osc.start(safeT);
    osc.stop(safeT + dur + 0.04);
  }

  private playWarmCello(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const sub = this.ctx.createOscillator();
    const bow = this.ctx.createOscillator();
    sub.setPeriodicWave(this.waves.cello);
    bow.setPeriodicWave(this.waves.violin);
    sub.frequency.setValueAtTime(freq, safeT);
    bow.frequency.setValueAtTime(freq * 2, safeT);

    const bowGain = this.ctx.createGain();
    bowGain.gain.value = 0.22;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, safeT);
    filter.frequency.linearRampToValueAtTime(840, safeT + Math.min(0.4, dur * 0.35));
    filter.frequency.exponentialRampToValueAtTime(310, safeT + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    sub.connect(filter);
    bow.connect(bowGain);
    bowGain.connect(filter);
    filter.connect(gain);
    this.routeToStage(gain, -0.14, 0.45, 0);

    sub.start(safeT);
    bow.start(safeT);
    sub.stop(safeT + dur + 0.04);
    bow.stop(safeT + dur + 0.04);
  }

  private playConcertFlute(freq: number, t: number, dur: number, vol: number, withVibrato = true): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const osc = this.ctx.createOscillator();
    osc.setPeriodicWave(this.waves.flute);
    osc.frequency.setValueAtTime(freq, safeT);

    if (withVibrato && dur >= 0.28) {
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(5.1, safeT);
      lfoGain.gain.setValueAtTime(0, safeT);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.0045, safeT + Math.min(0.24, dur * 0.45));
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(safeT);
      lfo.stop(safeT + dur + 0.04);
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.065);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    // Subtle breath air chiff at note onset (makes it feel like real woodwind air)
    if (this.noiseBuffer) {
      const air = this.ctx.createBufferSource();
      air.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(3400, freq * 2.1);
      bp.Q.value = 3.2;
      const aGain = this.ctx.createGain();
      aGain.gain.setValueAtTime(0.0001, safeT);
      aGain.gain.linearRampToValueAtTime(vol * 0.14, safeT + 0.04);
      aGain.gain.exponentialRampToValueAtTime(0.0001, safeT + Math.min(0.22, dur));
      air.connect(bp);
      bp.connect(aGain);
      aGain.connect(gain);
      air.start(safeT);
      air.stop(safeT + Math.min(0.24, dur));
    }

    osc.connect(gain);
    this.routeToStage(gain, 0.24, 0.62, 0.22);

    osc.start(safeT);
    osc.stop(safeT + dur + 0.04);
  }

  private playFrenchHorn(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.setPeriodicWave(this.waves.horn);
    osc2.setPeriodicWave(this.waves.horn);
    osc1.frequency.setValueAtTime(freq * 0.997, safeT);
    osc2.frequency.setValueAtTime(freq * 1.003, safeT);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(340, safeT);
    filter.frequency.exponentialRampToValueAtTime(1650, safeT + Math.min(0.26, dur * 0.34));
    filter.frequency.exponentialRampToValueAtTime(620, safeT + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + Math.min(0.15, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    this.routeToStage(gain, 0.16, 0.58, 0);

    osc1.start(safeT);
    osc2.start(safeT);
    osc1.stop(safeT + dur + 0.04);
    osc2.stop(safeT + dur + 0.04);
  }

  private playSymphonicChoir(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.setPeriodicWave(this.waves.choir);
    osc2.setPeriodicWave(this.waves.choir);
    osc1.frequency.setValueAtTime(freq * 0.995, safeT);
    osc2.frequency.setValueAtTime(freq * 1.005, safeT);

    // Warm "Ooh / Aah" blended vocal formants
    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = 540;
    f1.Q.value = 2.6;

    const f2 = this.ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.value = 1040;
    f2.Q.value = 3.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + Math.min(0.38, dur * 0.36));
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc1.connect(f1);
    osc2.connect(f1);
    osc1.connect(f2);
    osc2.connect(f2);
    f1.connect(gain);
    f2.connect(gain);
    this.routeToStage(gain, 0, 0.72, 0);

    osc1.start(safeT);
    osc2.start(safeT);
    osc1.stop(safeT + dur + 0.04);
    osc2.stop(safeT + dur + 0.04);
  }

  private playConcertHarp(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const osc = this.ctx.createOscillator();
    osc.setPeriodicWave(this.waves.nylonGuitar);
    osc.frequency.setValueAtTime(freq, safeT);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3800, safeT);
    filter.frequency.exponentialRampToValueAtTime(680, safeT + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc.connect(filter);
    filter.connect(gain);
    this.routeToStage(gain, -0.28, 0.65, 0.2);

    osc.start(safeT);
    osc.stop(safeT + dur + 0.03);
  }

  private playFretlessBass(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.waves) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || dur <= 0) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const osc = this.ctx.createOscillator();
    osc.setPeriodicWave(this.waves.warmBass);
    osc.frequency.setValueAtTime(freq, safeT);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, safeT);
    filter.frequency.exponentialRampToValueAtTime(240, safeT + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + dur);

    osc.connect(filter);
    filter.connect(gain);
    this.routeToStage(gain, 0, 0.14, 0);

    osc.start(safeT);
    osc.stop(safeT + dur + 0.03);
  }

  private playTimpaniRoll(freq: number, t: number, vol: number): void {
    if (!this.ctx) return;
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.15, safeT);
    osc.frequency.exponentialRampToValueAtTime(freq, safeT + 0.09);
    gain.gain.setValueAtTime(0.001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.72);

    osc.connect(gain);
    this.routeToStage(gain, -0.15, 0.58, 0);
    osc.start(safeT);
    osc.stop(safeT + 0.75);
  }

  // ---- LIVE STUDIO ACOUSTIC DRUM KIT ----

  private playAcousticKick(t: number, vol: number): void {
    if (!this.ctx) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);
    const body = this.ctx.createOscillator();
    const beater = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    const beaterGain = this.ctx.createGain();

    body.type = 'sine';
    body.frequency.setValueAtTime(118, safeT);
    body.frequency.exponentialRampToValueAtTime(44, safeT + 0.11);
    bodyGain.gain.setValueAtTime(vol, safeT);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.21);

    // Warm felt-beater drumhead transient (no synthetic zap)
    beater.type = 'triangle';
    beater.frequency.setValueAtTime(340, safeT);
    beater.frequency.exponentialRampToValueAtTime(95, safeT + 0.022);
    beaterGain.gain.setValueAtTime(vol * 0.22, safeT);
    beaterGain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.025);

    body.connect(bodyGain);
    beater.connect(beaterGain);
    this.routeToStage(bodyGain, 0, 0.12, 0);
    this.routeToStage(beaterGain, 0, 0.12, 0);

    body.start(safeT);
    beater.start(safeT);
    body.stop(safeT + 0.23);
    beater.stop(safeT + 0.03);
  }

  private playAcousticSnare(t: number, vol: number, ghost = false): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);

    // Dual resonant drum shell fundamentals
    const shell1 = this.ctx.createOscillator();
    const shell2 = this.ctx.createOscillator();
    shell1.type = 'triangle';
    shell2.type = 'sine';
    shell1.frequency.setValueAtTime(192, safeT);
    shell1.frequency.exponentialRampToValueAtTime(126, safeT + 0.085);
    shell2.frequency.setValueAtTime(318, safeT);
    shell2.frequency.exponentialRampToValueAtTime(215, safeT + 0.06);

    const shellGain = this.ctx.createGain();
    shellGain.gain.setValueAtTime(vol * (ghost ? 0.32 : 0.56), safeT);
    shellGain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.1);

    // Snare wire rattle
    const wires = this.ctx.createBufferSource();
    wires.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2500;
    bp.Q.value = 0.65;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 7800;

    const wireGain = this.ctx.createGain();
    wireGain.gain.setValueAtTime(vol * (ghost ? 0.65 : 1.0), safeT);
    wireGain.gain.exponentialRampToValueAtTime(0.0001, safeT + (ghost ? 0.075 : 0.16));

    shell1.connect(shellGain);
    shell2.connect(shellGain);
    wires.connect(bp);
    bp.connect(lp);
    lp.connect(wireGain);

    this.routeToStage(shellGain, -0.06, ghost ? 0.2 : 0.42, 0);
    this.routeToStage(wireGain, -0.06, ghost ? 0.24 : 0.48, 0);

    shell1.start(safeT);
    shell2.start(safeT);
    wires.start(safeT);
    shell1.stop(safeT + 0.11);
    shell2.stop(safeT + 0.08);
    wires.stop(safeT + 0.18);
  }

  private playSoftBrushSnare(t: number, vol: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3200;
    bp.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, safeT);
    gain.gain.linearRampToValueAtTime(vol, safeT + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeT + 0.15);
    src.connect(bp);
    bp.connect(gain);
    this.routeToStage(gain, -0.1, 0.45, 0);
    src.start(safeT);
    src.stop(safeT + 0.16);
  }

  private playAcousticHat(t: number, vol: number, open: boolean): void {
    if (!this.ctx) return;
    const buf = open ? this.hatOpenBuf : this.hatClosedBuf;
    if (!buf) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol * 2.2, safeT);
    src.connect(gain);
    this.routeToStage(gain, 0.3, open ? 0.38 : 0.18, 0);
    src.start(safeT);
  }

  private playAcousticRide(t: number, vol: number): void {
    if (!this.ctx || !this.rideBuf) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);
    const src = this.ctx.createBufferSource();
    src.buffer = this.rideBuf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol * 2.1, safeT);
    src.connect(gain);
    this.routeToStage(gain, 0.38, 0.42, 0);
    src.start(safeT);
  }

  private playAcousticCrash(t: number, vol: number, pan = -0.35): void {
    if (!this.ctx || !this.crashBuf) return;
    const safeT = Math.max(t, this.ctx.currentTime + 0.002);
    const src = this.ctx.createBufferSource();
    src.buffer = this.crashBuf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol * 1.45, safeT);
    src.connect(gain);
    this.routeToStage(gain, pan, 0.65, 0);
    src.start(safeT);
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

  // ---- SONIC GAMEPLAY & HYPERSONIC SFX ----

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

    const oscTri = this.ctx.createOscillator();
    const oscHarm = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscTri.type = 'triangle';
    oscHarm.type = 'sine';

    const fStart = isWallJump ? 290 : 210;
    const fMid = isWallJump ? 760 : 590;
    const fEnd = isWallJump ? 980 : 780;

    oscTri.frequency.setValueAtTime(fStart, now);
    oscTri.frequency.exponentialRampToValueAtTime(fMid, now + 0.085);
    oscTri.frequency.exponentialRampToValueAtTime(fEnd, now + 0.14);

    oscHarm.frequency.setValueAtTime(fStart * 2, now);
    oscHarm.frequency.exponentialRampToValueAtTime(fMid * 2, now + 0.085);
    oscHarm.frequency.exponentialRampToValueAtTime(fEnd * 2, now + 0.14);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);

    const harmMix = this.ctx.createGain();
    harmMix.gain.value = 0.25;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.165);

    oscTri.connect(filter);
    oscHarm.connect(harmMix);
    harmMix.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);

    oscTri.start(now);
    oscHarm.start(now);
    oscTri.stop(now + 0.175);
    oscHarm.stop(now + 0.175);
  }

  public setHypersonicState(level01: number): void {
    if (!this.ctx || !this.hypersonicFilter) return;
    const lvl = Math.max(0, Math.min(1, level01));
    const now = this.ctx.currentTime;
    // Exponential sweep from full-range 19.5kHz down to deep supersonic ~620Hz muffling
    const cutoff = 19500 * Math.pow(620 / 19500, Math.pow(lvl, 0.85));
    this.hypersonicFilter.frequency.setTargetAtTime(cutoff, now, 0.085);
    this.hypersonicFilter.Q.setTargetAtTime(0.85 + lvl * 1.15, now, 0.085);
    if (this.supersonicWindGain) {
      const targetWind = this.muted || lvl < 0.06 ? 0 : lvl * 0.13;
      this.supersonicWindGain.gain.setTargetAtTime(targetWind, now, 0.09);
    }
  }

  public playBoost(isAir = false): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;

    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(isAir ? 125 : 98, now);
    boom.frequency.exponentialRampToValueAtTime(30, now + 0.34);
    boomGain.gain.setValueAtTime(0.46, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    boom.connect(boomGain);
    boomGain.connect(this.sfxBus);
    boom.start(now);
    boom.stop(now + 0.37);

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
      windGain.gain.linearRampToValueAtTime(0.34, now + 0.03);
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
    eng1.type = 'triangle';
    eng2.type = 'sine';
    eng1.frequency.setValueAtTime(isAir ? 659.25 : 523.25, now);
    eng1.frequency.exponentialRampToValueAtTime(isAir ? 1318.5 : 1046.5, now + 0.14);
    eng2.frequency.setValueAtTime(isAir ? 987.77 : 783.99, now);
    eng2.frequency.exponentialRampToValueAtTime(isAir ? 1975.5 : 1567.98, now + 0.14);

    engFilter.type = 'lowpass';
    engFilter.frequency.setValueAtTime(3600, now);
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
    osc.type = 'triangle';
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
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    gain.gain.setValueAtTime(0.32, now);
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
      osc.type = 'sine';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.18, t);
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
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(65, now + 0.28);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  public playRingScatter(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [2093, 1760, 1568, 1319, 1175, 988, 880, 1046];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.032;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.78, t + 0.14);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playDeath(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const notes: Array<[number, number, number]> = [
      [587.33, 0.0, 0.16],
      [554.37, 0.16, 0.16],
      [523.25, 0.32, 0.16],
      [493.88, 0.48, 0.16],
      [440.0, 0.64, 0.18],
      [349.23, 0.84, 0.42],
    ];
    notes.forEach(([freq, delay, dur]) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, t);
      filter.frequency.exponentialRampToValueAtTime(320, t + dur);
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.94, t + dur);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.05);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + dur + 0.06);
    });
  }

  public getRainIntensity(): number {
    return this.rainIntensity;
  }
}

export const soundEngine = new SoundEngine();
