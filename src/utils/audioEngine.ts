import { EQ_BANDS, clampGain, clampVolume } from './musicLogic';

class AudioEngine {
  private audio: HTMLAudioElement;
  private context: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private eqEnabled = true;
  private eqGains: number[] = [0, 0, 0, 0, 0];
  private volume = 0.8;
  private muted = false;

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.audio.crossOrigin = 'anonymous';
    this.audio.volume = this.volume;
    this.audio.muted = this.muted;
  }

  get element(): HTMLAudioElement {
    return this.audio;
  }

  private ensureGraph(): void {
    if (this.context) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(this.audio);
      const filters = EQ_BANDS.map((band) => {
        const filter = ctx.createBiquadFilter();
        filter.type = band.type;
        filter.frequency.value = band.frequency;
        filter.Q.value = band.type === 'peaking' ? 1.15 : 0.7;
        filter.gain.value = 0;
        return filter;
      });

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.78;

      const gainNode = ctx.createGain();
      gainNode.gain.value = this.muted ? 0 : this.volume;

      // Chain: source -> filters[0..4] -> analyser -> gainNode -> destination
      let node: AudioNode = source;
      for (const filter of filters) {
        node.connect(filter);
        node = filter;
      }
      node.connect(analyser);
      analyser.connect(gainNode);
      gainNode.connect(ctx.destination);

      this.context = ctx;
      this.source = source;
      this.filters = filters;
      this.analyser = analyser;
      this.gainNode = gainNode;
      this.freqData = new Uint8Array(analyser.frequencyBinCount) as Uint8Array<ArrayBuffer>;

      // Control volume purely via gainNode once connected (keep element at 1.0)
      this.audio.volume = 1;
      this.audio.muted = false;
      this.applyEqState();
    } catch {
      // Fallback: plain <audio> playback continues if Web Audio API fails
    }
  }

  async resumeContext(): Promise<void> {
    this.ensureGraph();
    if (this.context && this.context.state === 'suspended') {
      try {
        await this.context.resume();
      } catch {
        // Ignore resume errors (will retry on next gesture)
      }
    }
  }

  async loadAndPlay(url: string): Promise<void> {
    await this.resumeContext();
    if (this.audio.src !== url) {
      this.audio.src = url;
      this.audio.load();
    }
    await this.audio.play();
  }

  async play(): Promise<void> {
    await this.resumeContext();
    await this.audio.play();
  }

  pause(): void {
    this.audio.pause();
  }

  seek(time: number): void {
    if (Number.isFinite(time)) {
      this.audio.currentTime = Math.max(0, Math.min(this.audio.duration || time, time));
    }
  }

  setVolume(volume: number, muted: boolean): void {
    this.volume = clampVolume(volume);
    this.muted = muted;
    if (this.gainNode && this.context) {
      const target = muted ? 0 : this.volume;
      this.gainNode.gain.setTargetAtTime(target, this.context.currentTime, 0.02);
    } else {
      this.audio.volume = this.volume;
      this.audio.muted = muted;
    }
  }

  setEq(enabled: boolean, gains: number[]): void {
    this.eqEnabled = enabled;
    this.eqGains = EQ_BANDS.map((_, i) => clampGain(gains[i] ?? 0));
    this.applyEqState();
  }

  private applyEqState(): void {
    if (!this.context || this.filters.length === 0) return;
    const now = this.context.currentTime;
    this.filters.forEach((filter, idx) => {
      const target = this.eqEnabled ? this.eqGains[idx] ?? 0 : 0;
      filter.gain.setTargetAtTime(target, now, 0.025);
    });
  }

  getFrequencyData(): Uint8Array | null {
    if (!this.analyser || !this.freqData) return null;
    this.analyser.getByteFrequencyData(this.freqData);
    return this.freqData;
  }

  get isGraphReady(): boolean {
    return this.context !== null && this.analyser !== null;
  }
}

export const audioEngine = new AudioEngine();
