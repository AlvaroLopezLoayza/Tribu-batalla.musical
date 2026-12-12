import type { Song } from '../domain/types';
import { bandCount } from './spectrum';
import { getAudio } from './db';
export function demoWav(seed: number): Blob {
  const rate = 22050, seconds = 24, count = rate * seconds;
  const buffer = new ArrayBuffer(44 + count * 2), data = new DataView(buffer);
  const str = (pos: number, text: string) => [...text].forEach((c, i) => data.setUint8(pos + i, c.charCodeAt(0)));
  str(0, 'RIFF'); data.setUint32(4, 36 + count * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
  data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, 1, true);
  data.setUint32(24, rate, true); data.setUint32(28, rate * 2, true); data.setUint16(32, 2, true); data.setUint16(34, 16, true);
  str(36, 'data'); data.setUint32(40, count * 2, true);
  const notes = [261.63, 329.63, 392, 523.25, 440, 349.23, 293.66, 392];
  for (let i = 0; i < count; i++) {
    const t = i / rate, beat = t * (2 + seed * 0.035), phase = beat % 1;
    const f = notes[(Math.floor(beat) + seed) % notes.length];
    const envelope = Math.min(1, phase * 35) * Math.exp(-phase * 4);
    const value = (Math.sin(2 * Math.PI * f * t) + 0.22 * Math.sin(4 * Math.PI * f * t)) * envelope * 0.22;
    data.setInt16(44 + i * 2, value * 32767, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}
export class ClipPlayer {
  audio = new Audio();
  private url = ''; private end = 0; private generation = 0; private frame = 0;
  private pausedSong = ''; private currentSong = ''; private tick?: () => void;
  private context?: AudioContext;
  private analyser?: AnalyserNode;
  private meter?: number;
  onSpectrum?: (levels: Uint8Array | null) => void;

  private async enableAnalysis() {
    if (!this.onSpectrum || typeof AudioContext === 'undefined') return;
    try {
      const context = this.context ??= new AudioContext();
      if (context.state !== 'running') await context.resume();
      if (this.analyser) return;
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.55;
      const source = context.createMediaElementSource(this.audio);
      source.connect(analyser);
      analyser.connect(context.destination);
      this.analyser = analyser;
    } catch { /* Keep native playback available when analysis is unavailable. */ }
  }
  private startMeter() {
    const analyser = this.analyser;
    if (!analyser || !this.context || this.meter !== undefined) return;
    const bins = new Uint8Array(analyser.frequencyBinCount);
    const binWidth = this.context.sampleRate / analyser.fftSize;
    const upperHz = Math.min(16000, this.context.sampleRate / 2);
    const edges = Array.from({ length: bandCount + 1 }, (_, i) =>
      Math.min(bins.length, Math.floor(40 * (upperHz / 40) ** (i / bandCount) / binWidth)));
    this.meter = window.setInterval(() => {
      analyser.getByteFrequencyData(bins);
      const levels = new Uint8Array(bandCount);
      for (let band = 0; band < bandCount; band++) {
        const end = Math.max(edges[band] + 1, edges[band + 1]);
        for (let bin = edges[band]; bin < end; bin++) levels[band] = Math.max(levels[band], bins[bin]);
      }
      this.onSpectrum?.(levels);
    }, 40);
  }
  private clearMeter() {
    clearInterval(this.meter);
    this.meter = undefined;
    this.onSpectrum?.(null);
  }
  dispose() { this.stop(); void this.context?.close().catch(() => {}); }
  async resume(song: Song) {
    if (this.pausedSong !== song.id || !this.url) return false;
    this.pausedSong = ''; await this.enableAnalysis(); await this.audio.play(); this.startMeter(); this.tick?.(); return true;
  }
  onChange: (playing: boolean, progress: number) => void = () => {};
  constructor() {
    this.audio.preload = 'auto';
    this.audio.onended = () => this.stop();
    this.audio.ontimeupdate = () => { if (this.end > 0 && !this.audio.paused && this.audio.currentTime >= this.end) this.stop(); };
    this.audio.onerror = () => this.stop();
  }
  async play(song: Song, volume: number) {
    this.stop(); const generation = this.generation;
    await this.enableAnalysis();
    if (generation !== this.generation) return;
    const blob = song.demo ? demoWav(Number(song.id.split('-').at(-1)) || 0) : await getAudio(song.audioId);
    if (generation !== this.generation) return;
    if (!blob) throw new Error('No se encontró el archivo. Vuelve a cargar el audio de esta canción.');
    this.url = URL.createObjectURL(blob); this.audio.src = this.url; this.audio.volume = volume;
    await new Promise<void>((resolve, reject) => {
      this.audio.onloadedmetadata = () => resolve();
      this.audio.onerror = () => reject(new Error('Formato de audio no compatible. Usa MP3, WAV u OGG.'));
    });
    if (generation !== this.generation) return;
    if (song.start >= this.audio.duration) throw new Error('El inicio del fragmento supera la duración del archivo.');
    this.audio.currentTime = song.start; this.end = Math.min(song.start + song.duration, this.audio.duration);
    await this.audio.play();
    if (generation !== this.generation) return;
    this.startMeter();
    const tick = () => {
      if (this.audio.currentTime >= this.end || this.audio.ended) { this.stop(); return; }
      this.onChange(!this.audio.paused, (this.audio.currentTime - song.start) / (this.end - song.start));
      if (!this.audio.paused) this.frame = requestAnimationFrame(tick);
    }; this.currentSong = song.id; this.tick = tick; tick();
  }
  pause() { this.clearMeter(); this.pausedSong = this.currentSong; this.audio.pause(); cancelAnimationFrame(this.frame); this.onChange(false, -1); }
  stop() {
    this.clearMeter();
    this.currentSong = ''; this.pausedSong = ''; this.tick = undefined; this.end = 0;
    this.generation++; this.audio.pause(); cancelAnimationFrame(this.frame);
    this.audio.removeAttribute('src'); this.audio.load();
    if (this.url) { URL.revokeObjectURL(this.url); this.url = ''; }
    this.onChange(false, 0);
  }
  setVolume(volume: number) { this.audio.volume = volume; }
}
let fxContext: AudioContext | undefined;
export function playFx(kind: 'correct' | 'incorrect' | 'round' | 'scoreboard' | 'victory', volume: number) {
  try {
    const ctx = fxContext ??= new AudioContext(); void ctx.resume();
    const notes = kind === 'incorrect' ? [180, 130] : kind === 'victory' ? [392, 494, 587, 784, 988] : kind === 'correct' ? [523, 659, 784] : [330, 440, 660];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), start = ctx.currentTime + i * 0.13;
      osc.type = kind === 'incorrect' ? 'triangle' : 'sine'; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(volume * 0.3, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain).connect(ctx.destination); osc.start(start); osc.stop(start + 0.4);
    });
  } catch { /* FX are optional. */ }
}
