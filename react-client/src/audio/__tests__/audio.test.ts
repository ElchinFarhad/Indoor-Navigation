import { Cue } from '../../nav/announcer';
import { AudioGuide } from '../guide';
import { effectDuration, effectLead } from '../sounds';
import { scoreVoice, VoiceEngine } from '../voice';

describe('voice ranking', () => {
  const rank = (names: Array<{ name: string; lang?: string; default?: boolean; localService?: boolean }>) =>
    names
      .map((v) => ({ lang: 'en-US', ...v }))
      .sort((a, b) => scoreVoice(b) - scoreVoice(a))
      .map((v) => v.name);

  it('prefers natural voices over the browser default on a desktop', () => {
    const order = rank([
      { name: 'Microsoft David - English (United States)', default: true },
      { name: 'Microsoft Aria Online (Natural) - English (United States)', localService: false },
      { name: 'Google US English', localService: false },
    ]);
    expect(order[0]).toMatch(/Aria Online \(Natural\)/);
    // Chrome's online "Google" voices come after the computer's own voices: they often stay silent on a Mac.
    expect(order[2]).toBe('Google US English');
  });

  it("on Chrome for Mac, prefers the Mac's own voices over the online Google ones", () => {
    const order = rank([
      { name: 'Google US English', localService: false },
      { name: 'Samantha', default: true },
      { name: 'Fred' },
    ]);
    expect(order[0]).toBe('Samantha');
  });

  it('avoids the novelty and first-generation voices of Apple devices', () => {
    const order = rank([
      { name: 'Albert' },
      { name: 'Fred', default: true },
      { name: 'Zarvox' },
      { name: 'Eddy (English (US))' },
      { name: 'Samantha' },
      { name: 'Ava (Premium)' },
    ]);
    expect(order.slice(0, 2)).toEqual(['Ava (Premium)', 'Samantha']);
    expect(scoreVoice({ name: 'Zarvox', lang: 'en-US' })).toBeLessThan(0);
  });

  it('never picks a voice of another language', () => {
    expect(scoreVoice({ name: 'Google italiano', lang: 'it-IT' })).toBeLessThan(scoreVoice({ name: 'Fred', lang: 'en-US' }));
    expect(scoreVoice({ name: 'Alice', lang: 'it_IT' })).toBe(-100);
    expect(scoreVoice({ name: 'Karen', lang: 'en-AU' })).toBeGreaterThan(0);
  });
});

describe('sound effects', () => {
  it('are short', () => {
    for (const name of ['start', 'turn', 'checkpoint', 'reroute', 'warning', 'floor'] as const) {
      expect(effectDuration(name)).toBeLessThan(1);
      expect(effectLead(name)).toBeLessThan(0.6);
    }
    expect(effectDuration('arrive')).toBeLessThan(2);
    expect(effectDuration('checkpoint')).toBeLessThan(0.25);
  });
});

describe('audio queue', () => {
  let spoken: string[];
  let finishSpeech: () => void;
  let guide: AudioGuide;

  let clock = 0;

  beforeEach(() => {
    vi.useFakeTimers();
    clock = 1000000;
    vi.spyOn(Date, 'now').mockImplementation(() => clock);
    window.localStorage.clear();
    spoken = [];
    finishSpeech = () => undefined;
    let current: any = null;
    (window as any).SpeechSynthesisUtterance = function (this: any, text: string) {
      this.text = text;
    };
    (window as any).speechSynthesis = {
      getVoices: () => [],
      speak: (u: any) => {
        if (u.volume === 0) return;
        current = u;
        spoken.push(u.text);
        finishSpeech = () => {
          const done = current;
          current = null;
          if (done && done.onend) done.onend();
        };
      },
      cancel: () => {
        current = null;
      },
    };
    guide = new AudioGuide();
  });

  afterEach(() => {
    guide.dispose();
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete (window as any).speechSynthesis;
  });

  const cue = (key: string, priority: number, text?: string, extra: Partial<Cue> = {}): Cue => ({ key, priority, text, ...extra });
  /** Lets timers and promise callbacks run for `ms` of fake time. */
  const pass = async (ms: number) => {
    for (let t = 0; t < ms; t += 50) {
      clock += 50;
      vi.advanceTimersByTime(50);
      await Promise.resolve();
      await Promise.resolve();
    }
  };
  const settle = () => pass(50);
  const endSentence = async () => {
    finishSpeech();
    await pass(400);
  };

  it('says one thing at a time and lets a sentence finish before the next of equal priority', async () => {
    guide.push(cue('a', 1, 'First sentence.'));
    guide.push(cue('b', 1, 'Second sentence.'));
    await settle();
    expect(spoken).toEqual(['First sentence.']);
    await endSentence();
    expect(spoken).toEqual(['First sentence.', 'Second sentence.']);
  });

  it('lets something more important interrupt', async () => {
    guide.push(cue('preview', 1, 'In about 10 metres, turn left.'));
    await settle();
    guide.push(cue('wrong', 3, 'Please turn around.'));
    await settle();
    expect(spoken).toEqual(['In about 10 metres, turn left.', 'Please turn around.']);
  });

  it('never plays the same cue twice and drops what has gone stale while waiting', async () => {
    guide.push(cue('a', 1, 'One.'));
    guide.push(cue('a', 1, 'One.'));
    guide.push(cue('late', 1, 'Too late.', { ttl: 1000 }));
    await settle();
    await pass(1500); // the first sentence takes a while
    await endSentence();
    guide.push(cue('a', 1, 'One.'));
    await pass(500);
    expect(spoken).toEqual(['One.']);
  });

  it('skips background ticks while speaking and keeps the queue short', async () => {
    guide.push(cue('a', 1, 'Talking.'));
    await settle();
    guide.push(cue('tick', 0, undefined, { sound: 'checkpoint' }));
    for (let i = 0; i < 6; i++) guide.push(cue(`q${i}`, 1, `Queued ${i}.`));
    for (let i = 0; i < 10; i++) await endSentence();
    expect(guide.played.some((p) => p.key === 'tick')).toBe(false);
    expect(spoken.length).toBe(4); // the one playing + three queued
  });

  it('respects the mode: sounds only, or nothing', async () => {
    guide.setMode('sounds');
    guide.push(cue('a', 2, 'Not spoken.', { sound: 'turn' }));
    await pass(1000);
    expect(spoken).toEqual([]);
    expect(guide.played[0].text).toBeNull();
    guide.setMode('off');
    guide.push(cue('b', 3, 'Nothing.'));
    await pass(1000);
    expect(guide.played.length).toBe(1);
    expect(window.localStorage.getItem('indoor-nav.audio')).toBe('off');
  });
});

describe('voice engine: a voice that stays silent', () => {
  /** A speech synthesiser like Chrome's on a Mac: the online Google voice never starts. */
  function install(silent: string[]) {
    const spoken: { text: string; voice: string | null }[] = [];
    const voices = [
      { name: 'Google US English', lang: 'en-US', voiceURI: 'google', localService: false },
      { name: 'Samantha', lang: 'en-US', voiceURI: 'samantha', localService: true, default: true },
      { name: 'Daniel', lang: 'en-GB', voiceURI: 'daniel', localService: true },
    ];
    (window as any).SpeechSynthesisUtterance = function (this: any, text: string) {
      this.text = text;
    };
    const synth = {
      paused: false,
      getVoices: () => voices,
      speak(u: any) {
        const name = u.voice ? u.voice.voiceURI : null;
        if (name && silent.includes(name)) return; // no events at all
        spoken.push({ text: u.text, voice: name });
        setTimeout(() => u.onstart && u.onstart(), 10);
        setTimeout(() => u.onend && u.onend(), 300);
      },
      cancel() {},
      resume() {},
    };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
    return spoken;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.removeItem('indoor-nav.voice');
  });
  afterEach(() => vi.useRealTimers());

  it("uses the Mac's own voice by default", async () => {
    const spoken = install(['google']);
    const engine = new VoiceEngine();
    const done = engine.speak('Turn left');
    await vi.advanceTimersByTimeAsync(400);
    await done;
    expect(spoken).toEqual([{ text: 'Turn left', voice: 'samantha' }]);
  });

  it('says the sentence again with another voice when the chosen one stays silent, and then avoids it', async () => {
    const spoken = install(['google']);
    const engine = new VoiceEngine();
    engine.select('google'); // chosen by the user in the voice list
    const first = engine.speak('Turn left');
    await vi.advanceTimersByTimeAsync(3000);
    await first;
    expect(spoken).toEqual([{ text: 'Turn left', voice: 'samantha' }]);

    // The next sentence goes straight to the working voice, without waiting.
    const second = engine.speak('Turn right');
    await vi.advanceTimersByTimeAsync(400);
    await second;
    expect(spoken[1]).toEqual({ text: 'Turn right', voice: 'samantha' });
  });

  it('falls back to the default voice of the language when no listed voice works', async () => {
    const spoken = install(['google', 'samantha', 'daniel']);
    const engine = new VoiceEngine();
    // Samantha stays silent, the retry with Daniel too: this sentence is lost.
    const first = engine.speak('Arriving');
    await vi.advanceTimersByTimeAsync(5500);
    await first;
    expect(spoken).toEqual([]);
    // Then the online voice fails as well, and the retry leaves the choice to the browser.
    const second = engine.speak('Here');
    await vi.advanceTimersByTimeAsync(3000);
    await second;
    expect(spoken).toEqual([{ text: 'Here', voice: null }]);
  });
});
