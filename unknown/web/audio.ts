/**
 * Sound is information.
 *
 * Every verb has its own pitch, and — because the pitches are laid out
 * symmetrically around verb 5 — a verb and its opposite are the same interval
 * either side of the same centre. Two actions that cancel sound like a
 * question and its answer. That is deliberate: the design promises that some
 * things can be worked out by ear, and this is the promise being kept.
 *
 * Nothing is loaded from disk. The whole soundtrack is four oscillators.
 */

import type { Verb } from '../engine/verbs';

export class Sound {
  private ctx: AudioContext | null = null;
  private bellSpent = false;

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor =
      (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    return this.ctx;
  }

  private tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine'): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(gain, t + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** Verbs 0..9, symmetric about 5 — so opposites are mirror intervals. */
  private pitch(v: Verb): number {
    return 196 * Math.pow(2, (v - 5) / 7);
  }

  verb(v: Verb): void {
    if (v === 0) {
      this.tone(120, 0.1, 0.03, 'triangle');
      return;
    }
    this.tone(this.pitch(v), 0.16, 0.06, 'sine');
  }

  /** Two opposites meeting: the second one falls back into the first. */
  cancel(v: Verb): void {
    this.tone(this.pitch(v), 0.1, 0.05);
    window.setTimeout(() => this.tone(this.pitch(v) / 2, 0.22, 0.045), 70);
  }

  refuse(): void {
    this.tone(88, 0.07, 0.05, 'square');
    window.setTimeout(() => this.tone(78, 0.09, 0.045, 'square'), 90);
  }

  listening(): void {
    this.tone(294, 0.9, 0.05, 'sine');
    window.setTimeout(() => this.tone(392, 0.9, 0.035, 'sine'), 60);
  }

  fail(): void {
    this.tone(70, 0.7, 0.06, 'sawtooth');
  }

  leave(): void {
    this.tone(392, 0.35, 0.04);
    window.setTimeout(() => this.tone(523, 0.5, 0.03), 110);
  }

  /**
   * Used exactly once in the whole game: the moment the ground first shows
   * the player what they have been saying. If it is ever heard twice it stops
   * meaning anything.
   */
  firstTrace(): void {
    if (this.bellSpent) return;
    this.bellSpent = true;
    this.tone(1046, 1.6, 0.05, 'sine');
    window.setTimeout(() => this.tone(1568, 1.4, 0.025, 'sine'), 40);
  }

  markBellSpent(): void {
    this.bellSpent = true;
  }

  resume(): void {
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  }
}
