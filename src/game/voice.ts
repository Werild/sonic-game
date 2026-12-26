export interface VoiceLineSpec {
  speaker: string;
  text: string;
}

export type CutsceneVoiceGroup = 'intro' | 'city' | 'ending';

/**
 * Exact 1-to-1 line list matching the cutscene subtitles in src/game/engine.ts
 * so every cutscene can prefetch its audio buffers before the line appears.
 */
export const CUTSCENE_VOICE_LINES: Record<CutsceneVoiceGroup, VoiceLineSpec[]> = {
  intro: [
    {
      speaker: 'Хроника Звездопада',
      text: 'Веками архипелаг Звёздного Рубежа хранил руины Древних, пока сияние семи Изумрудов Хаоса не пробудило остров Кронос...',
    },
    {
      speaker: 'Тейлз (Сигнал SOS)',
      text: 'Соник! Меня заперло в цифровом пространстве острова! Собери 7 Изумрудов Хаоса и победи «Гиганто», чтобы пробить портал и спасти меня!',
    },
    {
      speaker: 'Сейдж',
      text: 'Предупреждение. Колосс «Гиганто» активирован. Ни одна обычная атака не пробьёт его барьер — требуется сила Супер-Формы.',
    },
    {
      speaker: 'Соник',
      text: 'Колоссальный Титан и семь Изумрудов по всему острову? Значит, пора выжать полную скорость!',
    },
    {
      speaker: 'Соник',
      text: 'Погнали! Первый Монолит ждёт!',
    },
  ],
  city: [
    {
      speaker: 'Тейлз',
      text: 'Спасибо, что вытащил меня из Кибер-Тюрьмы! Но сбой не утих — Главное Ядро сети ждёт за северным морем!',
    },
    {
      speaker: 'Соник',
      text: 'Полный форсаж над волнами! Летим в Заросший Город Арес — не дадим сбою перезаписать этот мир!',
    },
    {
      speaker: 'Тейлз',
      text: 'Мы на месте! Вот он — древний мегаполис, где скрыто Главное Ядро сбоя!',
    },
    {
      speaker: 'Сейдж',
      text: 'Я больше не ваш враг. «Виверн» вышел из-под контроля и запускает цифровую перезапись архипелага — остановите его!',
    },
    {
      speaker: 'Сейдж',
      text: 'Зафиксирован критический тепловой выброс! Виверн нацелил плазменный луч прямо на ваш биплан!',
    },
    {
      speaker: 'Тейлз',
      text: 'ТРЕВОГА! Уклониться не выйдет — держись, Соник!',
    },
    {
      speaker: 'Соник',
      text: 'Правое крыло подбито! Уводи «Торнадо», Тейлз — я прыгаю прямо на площадь!',
    },
    {
      speaker: 'Соник',
      text: 'Соберу все 7 Эхо-Изумрудов, разрушу Главное Ядро и закрою эту историю раз и навсегда!',
    },
  ],
  ending: [
    {
      speaker: 'Соник',
      text: 'Виверн повержен! Главное Ядро распадается — цифровой шторм над обоими островами наконец рассеивается!',
    },
    {
      speaker: 'Сейдж',
      text: 'Сеть Древних исцелена. Спасибо, Соник и Тейлз — вы остановили цифровую перезапись и спасли мой мир.',
    },
    {
      speaker: 'Тейлз',
      text: 'Смотри, Соник! Я подвожу «Торнадо» к плазе — залезай на крыло, летим к Зелёным Холмам!',
    },
    {
      speaker: 'Соник',
      text: 'Семь Изумрудов, два титана и спасённый мир... До встречи, Арес! Полный ход — в сторону Зелёных Холмов!',
    },
  ],
};

export function detectCutsceneVoiceGroup(sceneTitle: string, subtitle: string): CutsceneVoiceGroup {
  const title = sceneTitle.toUpperCase();
  if (
    title.includes('ФИНАЛ') ||
    title.includes('РАЗРУШЕНИЕ ГЛАВНОГО ЯДРА') ||
    title.includes('СПАСЁННЫЙ МИР') ||
    title.includes('ЗЕЛЁНЫЕ ХОЛМЫ') ||
    subtitle.includes('Виверн повержен!')
  ) {
    return 'ending';
  }
  if (
    title.includes('ГОРОДУ АРЕС') ||
    title.includes('ПОБЕГ С КРОНОСА') ||
    title.includes('ПЕРЕЛЁТ К ГЛАВНОМУ') ||
    title.includes('ЗАСАДА КОЛОССА') ||
    title.includes('ГОРОД АРЕС')
  ) {
    return 'city';
  }
  return 'intro';
}

const VOICE_PREF_KEY = 'starfall_voice_enabled_v1';

class VoiceEngine {
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private rawCache = new Map<string, ArrayBuffer>();
  private inFlight = new Map<string, Promise<ArrayBuffer | null>>();
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  private activeLineKey = '';
  private playToken = 0;
  private enabled = true;
  private muted = false;
  private prefetchedGroups = new Set<CutsceneVoiceGroup>();
  private onSpeakingChange: ((speaking: boolean) => void) | null = null;

  constructor() {
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(VOICE_PREF_KEY) : null;
      if (saved === '0') this.enabled = false;
    } catch {
      // ignore storage errors
    }
  }

  public setSpeakingListener(cb: ((speaking: boolean) => void) | null): void {
    this.onSpeakingChange = cb;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    try {
      localStorage.setItem(VOICE_PREF_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    if (!next) {
      this.stop();
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.activeGain && this.ctx) {
      this.activeGain.gain.setTargetAtTime(mute ? 0 : 1.0, this.ctx.currentTime, 0.04);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private keyOf(speaker: string, text: string): string {
    return `${speaker.trim()}::${text.trim()}`;
  }

  private fetchWav(speaker: string, text: string): Promise<ArrayBuffer | null> {
    const key = this.keyOf(speaker, text);
    const cached = this.rawCache.get(key);
    if (cached) return Promise.resolve(cached);

    const existing = this.inFlight.get(key);
    if (existing) return existing;

    const p = (async () => {
      try {
        const res = await fetch('/api/voice/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ speaker: speaker.trim(), text: text.trim() }),
        });
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        if (buf.byteLength <= 44) return null;
        this.rawCache.set(key, buf);
        return buf;
      } catch {
        return null;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, p);
    return p;
  }

  public prefetchGroup(group: CutsceneVoiceGroup): void {
    if (!this.enabled || this.prefetchedGroups.has(group)) return;
    this.prefetchedGroups.add(group);
    const lines = CUTSCENE_VOICE_LINES[group];
    void (async () => {
      // Gentle batch-of-2 prefetch so lines are ready immediately without flooding the API
      for (let i = 0; i < lines.length; i += 2) {
        const batch = lines.slice(i, i + 2);
        await Promise.all(batch.map((l) => this.fetchWav(l.speaker, l.text)));
      }
    })();
  }

  public stop(): void {
    this.playToken += 1;
    this.activeLineKey = '';
    if (this.activeSource) {
      const src = this.activeSource;
      const g = this.activeGain;
      this.activeSource = null;
      this.activeGain = null;
      try {
        if (g && this.ctx) {
          g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
        }
        window.setTimeout(() => {
          try {
            src.stop();
          } catch {
            // already stopped
          }
          src.disconnect();
        }, 45);
      } catch {
        // ignore stop errors
      }
    }
    this.onSpeakingChange?.(false);
  }

  public playLine(speaker: string, text: string): void {
    const cleanText = text.trim();
    if (!cleanText || !this.enabled) return;

    const key = this.keyOf(speaker, cleanText);
    if (key === this.activeLineKey) return;

    this.stop();
    this.activeLineKey = key;
    const token = this.playToken;
    const isSosRadio = speaker.includes('SOS');

    void (async () => {
      const ctx = this.ensureContext();
      if (!ctx) return;

      let decoded = this.bufferCache.get(key);
      if (!decoded) {
        const raw = await this.fetchWav(speaker, cleanText);
        if (!raw || token !== this.playToken || !this.enabled) return;
        try {
          decoded = await ctx.decodeAudioData(raw.slice(0));
          this.bufferCache.set(key, decoded);
        } catch {
          return;
        }
      }

      if (token !== this.playToken || !this.enabled) return;

      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // ignore autoplay block
        }
      }
      if (token !== this.playToken || !this.enabled) return;

      const source = ctx.createBufferSource();
      source.buffer = decoded;

      const gain = ctx.createGain();
      gain.gain.value = this.muted ? 0 : isSosRadio ? 0.92 : 1.0;

      // Subtle hologram / radio link coloration for Tails' SOS transmission
      if (isSosRadio) {
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 340;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3600;
        const peak = ctx.createBiquadFilter();
        peak.type = 'peaking';
        peak.frequency.value = 1450;
        peak.gain.value = 3.5;
        peak.Q.value = 1.6;
        source.connect(hp);
        hp.connect(lp);
        lp.connect(peak);
        peak.connect(gain);
      } else {
        source.connect(gain);
      }

      gain.connect(ctx.destination);
      this.activeSource = source;
      this.activeGain = gain;
      this.onSpeakingChange?.(true);

      source.onended = () => {
        if (this.playToken === token) {
          this.activeSource = null;
          this.activeGain = null;
          this.onSpeakingChange?.(false);
        }
      };

      source.start(0);
    })();
  }
}

export const voiceEngine = new VoiceEngine();
