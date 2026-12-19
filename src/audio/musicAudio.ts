/**
 * Web Audio synthesizer tuned for 5-string electric bass (B0–G2+), warm piano chords,
 * and subtle rhythmic click/kick backing for interactive groove practice.
 */

export type SoundTimbre = 'bass' | 'piano';

class MusicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timers: number[] = [];
  private loopTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.42;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  public stopScheduled(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  public playNote(midi: number, duration = 0.9, timbre: SoundTimbre = 'bass', volume = 0.78): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const freq = this.midiToFreq(midi);

    const env = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    if (timbre === 'bass') {
      // Punchy electric bass synthesis with harmonic lift so low B0 (~30.87 Hz) is clearly audible
      // on both laptop speakers and headphones while preserving deep round fundamental warmth.
      const isVeryLow = midi <= 33; // B0 .. A1
      const fund = ctx.createOscillator();
      const oct2 = ctx.createOscillator();
      const harm3 = ctx.createOscillator();

      fund.type = 'sine';
      oct2.type = 'triangle';
      harm3.type = 'sawtooth';

      fund.frequency.setValueAtTime(freq, now);
      oct2.frequency.setValueAtTime(freq * 2, now);
      harm3.frequency.setValueAtTime(freq * 3, now);

      const gFund = ctx.createGain();
      const gOct2 = ctx.createGain();
      const gHarm3 = ctx.createGain();

      gFund.gain.value = isVeryLow ? 0.65 : 0.78;
      gOct2.gain.value = isVeryLow ? 0.42 : 0.24;
      gHarm3.gain.value = isVeryLow ? 0.14 : 0.08;

      fund.connect(gFund).connect(filter);
      oct2.connect(gOct2).connect(filter);
      harm3.connect(gHarm3).connect(filter);

      filter.frequency.setValueAtTime(Math.min(freq * 8, 1800), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.2, 260), now + Math.min(duration, 0.45));
      filter.Q.value = 1.4;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(volume, now + 0.009);
      env.gain.exponentialRampToValueAtTime(volume * 0.45, now + 0.14);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      filter.connect(env).connect(this.masterGain);

      fund.start(now);
      oct2.start(now);
      harm3.start(now);
      fund.stop(now + duration + 0.05);
      oct2.stop(now + duration + 0.05);
      harm3.stop(now + duration + 0.05);
      return;
    }

    // Soft electric piano chord timbre for accompaniment
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const mix2 = ctx.createGain();
    mix2.gain.value = 0.12;
    osc2.connect(mix2).connect(filter);
    osc1.connect(filter);

    filter.frequency.setValueAtTime(Math.min(freq * 4.5, 3200), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.8, 450), now + duration);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume * 0.55, now + 0.018);
    env.gain.exponentialRampToValueAtTime(volume * 0.25, now + 0.2);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    filter.connect(env).connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  public playClick(accent = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 185 : 880, now);
    osc.frequency.exponentialRampToValueAtTime(accent ? 62 : 420, now + 0.055);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(accent ? 0.35 : 0.09, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(env).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playChord(
    midis: number[],
    duration = 1.4,
    options?: { arpeggiated?: boolean; timbre?: SoundTimbre; volume?: number; bassRootMidi?: number },
  ): void {
    const arpeggiated = options?.arpeggiated ?? false;
    const timbre = options?.timbre ?? 'piano';
    const volume = options?.volume ?? Math.min(0.6, 1.45 / Math.max(midis.length, 2));

    if (options?.bassRootMidi !== undefined) {
      this.playNote(options.bassRootMidi, duration * 1.1, 'bass', 0.72);
    }

    if (!arpeggiated) {
      midis.forEach((m) => this.playNote(m, duration, timbre, volume));
      return;
    }

    midis.forEach((m, idx) => {
      const id = window.setTimeout(() => {
        this.playNote(m, duration, timbre, volume * 1.05);
      }, idx * 80);
      this.timers.push(id);
    });
  }

  public playSequence(
    steps: Array<{
      midis: number[];
      duration: number;
      timbre?: SoundTimbre;
      bassRootMidi?: number;
      click?: 'accent' | 'tick' | false;
    }>,
    stepIntervalMs: number,
    onStep?: (index: number) => void,
    onComplete?: () => void,
  ): void {
    this.stopScheduled();
    steps.forEach((step, idx) => {
      const id = window.setTimeout(() => {
        onStep?.(idx);
        if (step.click === 'accent') this.playClick(true);
        if (step.click === 'tick') this.playClick(false);
        if (step.midis.length === 1) {
          this.playNote(step.midis[0], Math.max(step.duration, 0.35), step.timbre ?? 'bass', 0.8);
        } else {
          this.playChord(step.midis, Math.max(step.duration, 0.45), {
            timbre: step.timbre ?? 'piano',
            bassRootMidi: step.bassRootMidi,
          });
        }
      }, idx * stepIntervalMs);
      this.timers.push(id);
    });

    const endId = window.setTimeout(() => {
      onComplete?.();
    }, steps.length * stepIntervalMs + 160);
    this.timers.push(endId);
  }

  /**
   * Starts a continuous looping backing groove so the user can improvise on the 5-string bass fretboard.
   */
  public startGrooveLoop(
    bars: Array<{ chordMidis: number[]; bassRootMidi: number; degreeIndex: number }>,
    bpm: number,
    onBeat: (barIdx: number, beatInBar: number, degreeIndex: number, activeBassMidi: number | null) => void,
  ): void {
    this.stopScheduled();
    const beatMs = Math.round((60 / bpm) * 1000);
    let totalBeats = 0;

    const triggerBeat = () => {
      const barIdx = Math.floor(totalBeats / 4) % bars.length;
      const beatInBar = totalBeats % 4;
      const bar = bars[barIdx];

      if (beatInBar === 0) {
        this.playClick(true);
        this.playChord(bar.chordMidis, (beatMs / 1000) * 3.6, { timbre: 'piano', volume: 0.28 });
        this.playNote(bar.bassRootMidi, (beatMs / 1000) * 1.4, 'bass', 0.72);
        onBeat(barIdx, beatInBar, bar.degreeIndex, bar.bassRootMidi);
      } else if (beatInBar === 2) {
        this.playClick(true);
        // Classic root-fifth feel on beat 3
        this.playNote(bar.bassRootMidi, (beatMs / 1000) * 0.9, 'bass', 0.56);
        onBeat(barIdx, beatInBar, bar.degreeIndex, bar.bassRootMidi);
      } else {
        this.playClick(false);
        onBeat(barIdx, beatInBar, bar.degreeIndex, null);
      }

      totalBeats++;
    };

    triggerBeat();
    this.loopTimer = window.setInterval(triggerBeat, beatMs);
  }
}

export const musicAudio = new MusicAudioEngine();
