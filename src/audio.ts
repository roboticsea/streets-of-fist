export class TechnoSoundtrack {
  private context?: AudioContext;
  private master?: GainNode;
  private noise?: AudioBuffer;
  private timer?: number;
  private nextStepTime = 0;
  private step = 0;
  private active = false;
  private paused = false;

  get isPlaying(): boolean {
    return this.active;
  }

  async start(): Promise<void> {
    this.paused = false;
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.18;
      this.master.connect(this.context.destination);
      this.noise = this.makeNoise();
    }
    await this.context.resume();
    if (this.paused || this.active) return;
    this.master!.gain.setValueAtTime(0.18, this.context.currentTime);
    this.active = true;
    this.nextStepTime = this.context.currentTime + 0.05;
    this.schedule();
    this.timer = window.setInterval(() => this.schedule(), 40);
  }

  pause(): void {
    this.paused = true;
    this.active = false;
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
    if (this.context && this.master) this.master.gain.setValueAtTime(0, this.context.currentTime);
  }

  private makeNoise(): AudioBuffer {
    const context = this.context!;
    const buffer = context.createBuffer(1, context.sampleRate * 0.1, context.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 9137;
    for (let i = 0; i < data.length; i += 1) {
      seed = (seed * 16807) % 2147483647;
      data[i] = (seed / 1073741823.5 - 1) * (1 - i / data.length);
    }
    return buffer;
  }

  private schedule(): void {
    if (!this.context || !this.active) return;
    const secondsPerStep = 60 / 128 / 4;
    while (this.nextStepTime < this.context.currentTime + 0.12) {
      this.scheduleStep(this.step, this.nextStepTime, secondsPerStep);
      this.nextStepTime += secondsPerStep;
      this.step = (this.step + 1) % 64;
    }
  }

  private scheduleStep(step: number, time: number, duration: number): void {
    const beat = step % 16;
    if (beat % 4 === 0) this.kick(time);
    if (beat === 4 || beat === 12) this.snare(time);
    if (beat % 2 === 1) this.hat(time, beat % 4 === 3 ? 0.07 : 0.035);
    const bassNotes = [55, 55, 65.41, 55, 82.41, 55, 73.42, 65.41];
    if (beat % 2 === 0) this.tone(bassNotes[(beat / 2) % bassNotes.length], time, duration * 1.65, 'sawtooth', 0.12, 380);
    if (step >= 16 && [2, 6, 10, 14].includes(beat)) {
      const lead = [220, 261.63, 329.63, 293.66][Math.floor(step / 16) % 4];
      this.tone(lead * (beat === 14 ? 1.5 : 1), time, duration * 2.8, 'square', 0.035, 1400);
    }
  }

  private kick(time: number): void {
    const context = this.context!;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.setValueAtTime(145, time);
    oscillator.frequency.exponentialRampToValueAtTime(43, time + 0.11);
    gain.gain.setValueAtTime(0.75, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    oscillator.connect(gain).connect(this.master!);
    oscillator.start(time);
    oscillator.stop(time + 0.21);
  }

  private snare(time: number): void {
    const context = this.context!;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noise!;
    filter.type = 'bandpass';
    filter.frequency.value = 1700;
    gain.gain.setValueAtTime(0.32, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    source.connect(filter).connect(gain).connect(this.master!);
    source.start(time);
  }

  private hat(time: number, volume: number): void {
    const context = this.context!;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noise!;
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    source.connect(filter).connect(gain).connect(this.master!);
    source.start(time);
  }

  private tone(frequency: number, time: number, duration: number, type: OscillatorType, volume: number, cutoff: number): void {
    const context = this.context!;
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + duration);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    oscillator.connect(filter).connect(gain).connect(this.master!);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.01);
  }

  hit(heavy = false): void {
    if (!this.context || !this.active) return;
    const time = this.context.currentTime;
    this.tone(heavy ? 65 : 95, time, 0.08, 'square', 0.16, 500);
  }
}
