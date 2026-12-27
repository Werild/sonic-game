export interface VoiceLineSpec {
  speaker: string;
  text: string;
  file: string;
}

export type CutsceneVoiceGroup =
  | 'intro'
  | 'city'
  | 'ending'
  | 'comic_prologue'
  | 'comic_epilogue'
  | 'npc_dialogues';

/**
 * Exact 1-to-1 line list matching the cutscene subtitles in src/game/engine.ts
 * and comic panels in src/components/StoryComicOverlay.tsx, backed by static
 * pre-generated MP3s in public/audio/voice/ (works offline / on Yandex Games S3).
 */
export const CUTSCENE_VOICE_LINES: Record<CutsceneVoiceGroup, VoiceLineSpec[]> = {
  intro: [
    {
      speaker: 'Хроника Звездопада',
      text: 'Веками архипелаг Звёздного Рубежа хранил руины Древних, пока сияние семи Изумрудов Хаоса не пробудило остров Кронос...',
      file: 'intro_0.mp3',
    },
    {
      speaker: 'Тейлз (Сигнал SOS)',
      text: 'Соник! Меня заперло в цифровом пространстве острова! Собери 7 Изумрудов Хаоса и победи «Гиганто», чтобы пробить портал и спасти меня!',
      file: 'intro_1.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Предупреждение. Колосс «Гиганто» активирован. Ни одна обычная атака не пробьёт его барьер — требуется сила Супер-Формы.',
      file: 'intro_2.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Колоссальный Титан и семь Изумрудов по всему острову? Значит, пора выжать полную скорость!',
      file: 'intro_3.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Погнали! Первый Монолит ждёт!',
      file: 'intro_4.mp3',
    },
  ],
  city: [
    {
      speaker: 'Тейлз',
      text: 'Спасибо, что вытащил меня из Кибер-Тюрьмы! Но сбой не утих — Главное Ядро сети ждёт за северным морем!',
      file: 'city_0.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Полный форсаж над волнами! Летим в Заросший Город Арес — не дадим сбою перезаписать этот мир!',
      file: 'city_1.mp3',
    },
    {
      speaker: 'Тейлз',
      text: 'Мы на месте! Вот он — древний мегаполис, где скрыто Главное Ядро сбоя!',
      file: 'city_2.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Я больше не ваш враг. «Виверн» вышел из-под контроля и запускает цифровую перезапись архипелага — остановите его!',
      file: 'city_3.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Зафиксирован критический тепловой выброс! Виверн нацелил плазменный луч прямо на ваш биплан!',
      file: 'city_4.mp3',
    },
    {
      speaker: 'Тейлз',
      text: 'ТРЕВОГА! Уклониться не выйдет — держись, Соник!',
      file: 'city_5.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Правое крыло подбито! Уводи «Торнадо», Тейлз — я прыгаю прямо на площадь!',
      file: 'city_6.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Соберу все 7 Эхо-Изумрудов, разрушу Главное Ядро и закрою эту историю раз и навсегда!',
      file: 'city_7.mp3',
    },
  ],
  ending: [
    {
      speaker: 'Соник',
      text: 'Виверн повержен! Главное Ядро распадается — цифровой шторм над обоими островами наконец рассеивается!',
      file: 'ending_0.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Сеть Древних исцелена. Спасибо, Соник и Тейлз — вы остановили цифровую перезапись и спасли мой мир.',
      file: 'ending_1.mp3',
    },
    {
      speaker: 'Тейлз',
      text: 'Смотри, Соник! Я подвожу «Торнадо» к плазе — залезай на крыло, летим к Зелёным Холмам!',
      file: 'ending_2.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Семь Изумрудов, два титана и спасённый мир... До встречи, Арес! Полный ход — в сторону Зелёных Холмов!',
      file: 'ending_3.mp3',
    },
  ],
  comic_prologue: [
    {
      speaker: 'Хроника Звездопада',
      text: 'Соник и Тейлз летели к таинственному архипелагу Звездопада. Над облаками внезапно вспыхнул древний кибер-портал — вихрь затянул самолёт и разлучил друзей.',
      file: 'comic_p0_nar.mp3',
    },
    {
      speaker: 'Тейлз',
      text: 'Соник, приборы сходят с ума! Нас тянет прямо в портал!',
      file: 'comic_p0_spc.mp3',
    },
    {
      speaker: 'Хроника Звездопада',
      text: 'Вспышка расколола энергетический щит острова Кронос. Все семь Изумрудов Хаоса вырвались из вихря и разлетелись кометами — к древним башням, руинам и запечатанным кибер-порталам.',
      file: 'comic_p1_nar.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Семь вспышек... Изумруды разбросало по всему острову!',
      file: 'comic_p1_spc.mp3',
    },
    {
      speaker: 'Хроника Звездопада',
      text: 'Очнувшись среди зелёных холмов Кроноса, Соник встречает Сейдж — кибер-стража древней системы. Сеть острова вышла из-под контроля и удерживает Тейлза внутри цифрового пространства.',
      file: 'comic_p2_nar.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Остров в ловушке сбоя. Найди семь Изумрудов — только так ты освободишь Тейлза.',
      file: 'comic_p2_spc.mp3',
    },
    {
      speaker: 'Хроника Звездопада',
      text: 'Над северной Цитаделью просыпается древний Титан «Гиганто». Когда-то он защищал остров, но теперь подпитывает барьер и никого не выпускает. Обычные удары его броню не пробьют.',
      file: 'comic_p3_nar.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Пока «Гиганто» активен, путь с острова закрыт. Тебе нужна сила Супер-Формы.',
      file: 'comic_p3_spc.mp3',
    },
    {
      speaker: 'Хроника Звездопада',
      text: 'Время выжать полную скорость! Исследуй Кронос и Город Арес, открывай порталы и проходи петли, собери все 7 Изумрудов Хаоса, пробуди золотую Супер-Форму и сокруши «Гиганто».',
      file: 'comic_p4_nar.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Семь Изумрудов, гигантский босс и спасение Тейлза? Погнали!',
      file: 'comic_p4_spc.mp3',
    },
  ],
  comic_epilogue: [
    {
      speaker: 'Хроника Звездопада',
      text: 'Главное Ядро распалось, и цифровой шторм над архипелагом наконец стих. Древний мегаполис Арес впервые за века увидел чистый рассвет.',
      file: 'epilogue_p0_nar.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Сеть исцелена, Соник. Спасибо тебе и Тейлзу — этот мир теперь в надёжных руках.',
      file: 'epilogue_p0_spc.mp3',
    },
    {
      speaker: 'Хроника Звездопада',
      text: 'Соник запрыгнул на крыло «Торнадо», и друзья взяли курс над бирюзовым океаном — туда, где среди золотых облаков сияют знакомые Зелёные Холмы.',
      file: 'epilogue_p1_nar.mp3',
    },
    {
      speaker: 'Тейлз',
      text: 'Держись крепче, Соник! Впереди наша любимая долина и новые приключения!',
      file: 'epilogue_p1_spc.mp3',
    },
    {
      speaker: 'Хроника Звездопада',
      text: 'Биплан пронёсся сквозь огромную мёртвую петлю классических Зелёных Холмов, мимо пальм, водопадов и парящих в небе островов.',
      file: 'epilogue_p2_nar.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Вот это вид! Нет места круче родных Зелёных Холмов на полной скорости!',
      file: 'epilogue_p2_spc.mp3',
    },
    {
      speaker: 'Хроника Звездопада',
      text: 'Семь Изумрудов Хаоса вернулись на покой, а титаны больше не угрожают островам. Но для Соника и Тейлза дорога всегда зовёт вперёд!',
      file: 'epilogue_p3_nar.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Отличная вышла пробежка! Погнали дальше — к следующему горизонту!',
      file: 'epilogue_p3_spc.mp3',
    },
  ],
  npc_dialogues: [
    // Kronos Tails NPC
    {
      speaker: 'Тейлз',
      text: 'Соник! Ты слышишь меня?! Кибер-портал запер меня внутри цифрового пространства острова — эта голограмма лишь слабый сигнал SOS!',
      file: 'npc_k_tails_0.mp3',
    },
    {
      speaker: 'Тейлз',
      text: 'Вход в Кибер-Тюрьму запечатал Титан «Гиганто». Беги вверх по Первому Монолиту [Shift], собери все 7 Изумрудов Хаоса и сокруши колосса — тогда откроется портал спасения!',
      file: 'npc_k_tails_1.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Держись, Тейлз! Я соберу все Изумруды, разберусь с «Гиганто» и обязательно вытащу тебя оттуда!',
      file: 'npc_k_tails_2.mp3',
    },
    // Kronos Sage NPC
    {
      speaker: 'Сейдж',
      text: 'Предупреждение. Ты вторгся в закрытый сектор Звёздного Рубежа. Твоя кинетическая сигнатура нестабильна.',
      file: 'npc_k_sage_0.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Бронированные Стражи невосприимчивы к прямым ударам. Зажми [E], чтобы очертить вокруг них кольцо Циклопа (Cyloop) и разрушить их силовой барьер.',
      file: 'npc_k_sage_1.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Ценю подсказку, Сейдж. Кто бы ты ни была — я соберу все 7 Изумрудов Хаоса и остановлю Колосса «Гиганто» на северной цитадели.',
      file: 'npc_k_sage_2.mp3',
    },
    // Ares City Tails NPC
    {
      speaker: 'Тейлз',
      text: 'Спасибо, что вытащил меня из Кибер-Тюрьмы, Соник! Но после падения «Гиганто» радар засёк Главное Ядро сбоя прямо под этим заросшим мегаполисом!',
      file: 'npc_a_tails_0.mp3',
    },
    {
      speaker: 'Тейлз',
      text: 'Крылатый «Виверн» подбил «Торнадо», пока я пытался заглушить сигнал! Собери 7 Эхо-Изумрудов по небоскрёбам [Shift] и джунглям — я подготовлю стабилизатор!',
      file: 'npc_a_tails_1.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Раз ты снова на свободе, этот шторм нам не страшен! Заберу Изумруды и поставлю точку в истории с «Виверном»!',
      file: 'npc_a_tails_2.mp3',
    },
    // Ares City Sage NPC
    {
      speaker: 'Сейдж',
      text: 'Я ошибалась, считая вас угрозой. «Виверн» вышел из-под контроля и готовит полную цифровую перезапись всего архипелага.',
      file: 'npc_a_sage_0.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Собери 7 Эхо-Изумрудов, пробуди Супер-Форму [T] и уничтожь барьер «Виверна» — тогда я навсегда стабилизирую сеть Древних и открою вам путь домой.',
      file: 'npc_a_sage_1.mp3',
    },
    // Relocated Kronos Sage NPC
    {
      speaker: 'Сейдж',
      text: 'Невероятно... 4 из 7 Изумрудов Хаоса уже у тебя. Я перенаправила защитные протоколы Цитадели, чтобы ты мог пройти.',
      file: 'npc_rk_sage_0.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Доктор Эггман не хотел бы разрушения этих островов. Собери оставшиеся Изумруды и останови Гиганто!',
      file: 'npc_rk_sage_1.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Понял тебя, Сейдж. Осталось совсем немного — я освобожу этот остров!',
      file: 'npc_rk_sage_2.mp3',
    },
    // Relocated Ares Sage NPC
    {
      speaker: 'Сейдж',
      text: 'Соник, ты собрал уже 4 из 7 Изумрудов Хаоса в секторе Арес. Мои прогнозы твоей выживаемости растут.',
      file: 'npc_ra_sage_0.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Виверн реагирует на резонанс Изумрудов. Как только соберёшь все семь и примешь Супер-Форму [T] — бей в голову и пробивай щит.',
      file: 'npc_ra_sage_1.mp3',
    },
    {
      speaker: 'Соник',
      text: 'Ты уже звучишь почти как союзник, Сейдж. Скоро увидимся на финальной дуэли!',
      file: 'npc_ra_sage_2.mp3',
    },
    // Proximity greetings when approaching Tails or Sage in-game
    {
      speaker: 'Тейлз',
      text: 'Эй, Соник! Сюда! Мне нужна твоя помощь!',
      file: 'greet_k_tails.mp3',
    },
    {
      speaker: 'Тейлз',
      text: 'Хей, Соник! Радар уже работает — подойди!',
      file: 'greet_a_tails.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Стой, Соник. У меня есть важные данные об острове.',
      file: 'greet_k_sage.mp3',
    },
    {
      speaker: 'Сейдж',
      text: 'Соник... рада видеть тебя. Я готова помочь.',
      file: 'greet_a_sage.mp3',
    },
  ],
};

const VOICE_FILE_MAP = new Map<string, string>();
for (const lines of Object.values(CUTSCENE_VOICE_LINES)) {
  for (const line of lines) {
    VOICE_FILE_MAP.set(`${line.speaker.trim()}::${line.text.trim()}`, line.file);
  }
}

const DYNAMIC_VOICE_PATTERNS: Array<{ speaker: string; pattern: RegExp; file: string }> = [
  {
    speaker: 'Сейдж',
    pattern: /^Невероятно\.\.\.\s*\d+\s*из\s*7\s*Изумрудов\s*Хаоса\s*уже\s*у\s*тебя\./i,
    file: 'npc_rk_sage_0.mp3',
  },
  {
    speaker: 'Сейдж',
    pattern: /^Соник,\s*ты\s*собрал\s*уже\s*\d+\s*из\s*7\s*Изумрудов\s*Хаоса\s*в\s*секторе\s*Арес\./i,
    file: 'npc_ra_sage_0.mp3',
  },
];

function resolveVoiceFile(speaker: string, text: string): string | null {
  const s = speaker.trim();
  const t = text.trim();
  const exact = VOICE_FILE_MAP.get(`${s}::${t}`);
  if (exact) return exact;
  for (const rule of DYNAMIC_VOICE_PATTERNS) {
    if (rule.speaker === s && rule.pattern.test(t)) return rule.file;
  }
  return null;
}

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
  private loadingLineKey = '';
  private playToken = 0;
  private seqGapTimer: number | null = null;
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

  public isSpeaking(): boolean {
    if (!this.enabled || this.muted) return false;
    return this.loadingLineKey !== '' || this.activeSource !== null;
  }

  public isSpeakingLine(speaker: string, text: string): boolean {
    if (!this.enabled || this.muted) return false;
    const key = this.keyOf(speaker, text);
    if (!key) return false;
    return (
      this.loadingLineKey === key ||
      (this.activeLineKey === key && this.activeSource !== null)
    );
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

  private fetchAudioFile(speaker: string, text: string): Promise<ArrayBuffer | null> {
    const key = this.keyOf(speaker, text);
    const cached = this.rawCache.get(key);
    if (cached) return Promise.resolve(cached);

    const file = resolveVoiceFile(speaker, text);
    if (!file) return Promise.resolve(null);

    const existing = this.inFlight.get(key);
    if (existing) return existing;

    const p = (async () => {
      try {
        const res = await fetch(`./audio/voice/${file}?v=2`);
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        if (buf.byteLength <= 128) return null;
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
      for (let i = 0; i < lines.length; i += 3) {
        const batch = lines.slice(i, i + 3);
        await Promise.all(batch.map((l) => this.fetchAudioFile(l.speaker, l.text)));
      }
    })();
  }

  public stop(): void {
    this.playToken += 1;
    this.activeLineKey = '';
    this.loadingLineKey = '';
    if (this.seqGapTimer !== null) {
      window.clearTimeout(this.seqGapTimer);
      this.seqGapTimer = null;
    }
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

  private async decodeAndStart(
    speaker: string,
    text: string,
    token: number,
    onDone?: () => void
  ): Promise<void> {
    const cleanText = text.trim();
    const key = this.keyOf(speaker, cleanText);
    const ctx = this.ensureContext();
    if (!ctx) {
      this.loadingLineKey = '';
      onDone?.();
      return;
    }

    this.loadingLineKey = key;
    let decoded = this.bufferCache.get(key);
    if (!decoded) {
      const raw = await this.fetchAudioFile(speaker, cleanText);
      if (!raw || token !== this.playToken || !this.enabled) {
        if (this.loadingLineKey === key) this.loadingLineKey = '';
        return;
      }
      try {
        decoded = await ctx.decodeAudioData(raw.slice(0));
        this.bufferCache.set(key, decoded);
      } catch {
        if (this.loadingLineKey === key) this.loadingLineKey = '';
        onDone?.();
        return;
      }
    }

    if (token !== this.playToken || !this.enabled) {
      if (this.loadingLineKey === key) this.loadingLineKey = '';
      return;
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // ignore autoplay block
      }
    }
    if (token !== this.playToken || !this.enabled) {
      if (this.loadingLineKey === key) this.loadingLineKey = '';
      return;
    }

    this.loadingLineKey = '';
    const source = ctx.createBufferSource();
    source.buffer = decoded;

    const gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : 1.0;

    // Clean, uncolored voice path (zero robotic bandpass filtering)
    source.connect(gain);
    gain.connect(ctx.destination);

    this.activeSource = source;
    this.activeGain = gain;
    this.onSpeakingChange?.(true);

    source.onended = () => {
      if (this.playToken === token) {
        this.activeSource = null;
        this.activeGain = null;
        if (onDone) {
          onDone();
        } else {
          this.onSpeakingChange?.(false);
        }
      }
    };

    source.start(0);
  }

  public playLine(speaker: string, text: string): void {
    const cleanText = text.trim();
    if (!cleanText || !this.enabled) return;
    if (!resolveVoiceFile(speaker, cleanText)) return;

    const key = this.keyOf(speaker, cleanText);
    if (key === this.activeLineKey) return;

    this.stop();
    this.activeLineKey = key;
    const token = this.playToken;
    void this.decodeAndStart(speaker, cleanText, token);
  }

  /**
   * Plays a short proximity greeting when walking near Tails or Sage without
   * interrupting any voice line currently playing.
   */
  public playNpcGreeting(speaker: string, text: string): boolean {
    const cleanText = text.trim();
    if (!cleanText || !this.enabled || this.muted) return false;
    if (this.isSpeaking()) return false;
    if (!resolveVoiceFile(speaker, cleanText)) return false;

    this.activeLineKey = this.keyOf(speaker, cleanText);
    const token = this.playToken;
    void this.decodeAndStart(speaker, cleanText, token, () => {
      if (this.playToken === token) {
        this.activeLineKey = '';
        this.onSpeakingChange?.(false);
      }
    });
    return true;
  }

  /**
   * Plays an ordered queue of lines (e.g. comic narration followed by character dialogue)
   * with a crisp 180ms pause between speakers, stopping immediately on user cancel/flip.
   */
  public playSequence(items: Array<{ speaker: string; text: string }>): void {
    const clean = items
      .map((it) => ({ speaker: it.speaker.trim(), text: it.text.trim() }))
      .filter((it) => it.text.length > 0 && resolveVoiceFile(it.speaker, it.text) !== null);
    if (clean.length === 0 || !this.enabled) return;

    this.stop();
    const token = this.playToken;

    const step = (idx: number) => {
      if (token !== this.playToken || !this.enabled || idx >= clean.length) {
        if (token === this.playToken) {
          this.activeLineKey = '';
          this.onSpeakingChange?.(false);
        }
        return;
      }
      const item = clean[idx];
      this.activeLineKey = this.keyOf(item.speaker, item.text);
      void this.decodeAndStart(item.speaker, item.text, token, () => {
        if (token !== this.playToken || !this.enabled) return;
        if (idx + 1 >= clean.length) {
          this.activeLineKey = '';
          this.onSpeakingChange?.(false);
          return;
        }
        this.seqGapTimer = window.setTimeout(() => {
          this.seqGapTimer = null;
          step(idx + 1);
        }, 180);
      });
    };

    step(0);
  }
}

export const voiceEngine = new VoiceEngine();
