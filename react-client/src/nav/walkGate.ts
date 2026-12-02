/**
 * Tells walking from shaking.
 *
 * The step detector reports every bounce of the phone that looks like a step.
 * Shaking the phone in the hand, or a bump, produces such bounces too, and
 * each one would move the position by a step. This gate sits between the
 * detector and the tracker and lets steps through only when they look like
 * walking:
 *
 * - Rhythm: steps come every 0.38-1.2 s (about 0.8-2.6 per second) and regularly. A new walk is only
 *   accepted after a few steps in such a rhythm; those first steps are then
 *   released together, so no distance is lost - the position just starts
 *   moving a second later.
 * - Strength: a bounce much stronger than walking (a shake) is rejected. Walking
 *   with the phone in the hand measures about 3-6 m/s^2 here, shakes 9 and more.
 * - Rotation: walking keeps the phone fairly steady; a shake swings it. A
 *   bounce while the gyroscope reports fast rotation is rejected.
 *
 * Any rejection ends the current walk: the next steps must prove walking again.
 *
 * Limit: a gentle shake at walking pace, without turning the phone, looks
 * exactly like walking and still counts.
 */
import { StepEvent } from './stepDetector';

export interface WalkGateOptions {
  /** Steps in a walking rhythm needed before a walk is accepted. */
  confirmSteps?: number;
  /** Shortest and longest time between walking steps, ms. */
  minInterval?: number;
  maxInterval?: number;
  /** Largest relative difference between step intervals of one walk. */
  rhythmTolerance?: number;
  /** Bounces stronger than this (m/s^2, peak to valley of the filtered magnitude) are shakes. */
  maxSwing?: number;
  /** Rotation faster than this (deg/s) during a step means the phone is being swung. */
  maxRotation?: number;
}

export type GateVerdict = 'pending' | 'walking' | 'rejected';

export class WalkGate {
  private confirm: number;
  private minInterval: number;
  private maxInterval: number;
  private tolerance: number;
  private maxSwing: number;
  private maxRotation: number;

  private walking = false;
  private pending: StepEvent[] = [];
  private lastTime: number | null = null;
  private lastInterval: number | null = null;
  /** Steps rejected so far (for tests and the field test). */
  rejected = 0;

  constructor(options: WalkGateOptions = {}) {
    this.confirm = options.confirmSteps || 3;
    this.minInterval = options.minInterval || 380;
    this.maxInterval = options.maxInterval || 1200;
    this.tolerance = options.rhythmTolerance || 0.4;
    this.maxSwing = options.maxSwing || 9;
    this.maxRotation = options.maxRotation || 250;
  }

  /** True while a walk is accepted (steps pass straight through). */
  get isWalking(): boolean {
    return this.walking;
  }

  private reset() {
    this.walking = false;
    this.pending = [];
    this.lastInterval = null;
  }

  /**
   * One step candidate from the detector, with the fastest rotation (deg/s)
   * seen since the previous candidate, or null if unknown. Returns the steps
   * to apply now (none, this one, or the ones held back until the walk was
   * confirmed) and what the gate made of it.
   */
  push(step: StepEvent, rotation: number | null = null): { steps: StepEvent[]; verdict: GateVerdict } {
    const interval = this.lastTime === null ? null : step.time - this.lastTime;
    this.lastTime = step.time;

    const tooStrong = step.swing > this.maxSwing;
    const swung = rotation !== null && rotation > this.maxRotation;
    const tooFast = interval !== null && interval < this.minInterval;
    if (tooStrong || swung || tooFast) {
      this.rejected += 1 + this.pending.length;
      this.reset();
      return { steps: [], verdict: 'rejected' };
    }

    // A long pause ends a walk; this step may start a new one.
    if (interval === null || interval > this.maxInterval) {
      this.reset();
      this.pending = [step];
      return this.confirm <= 1 ? this.accept() : { steps: [], verdict: 'pending' };
    }

    const regular =
      this.lastInterval === null || Math.abs(interval - this.lastInterval) <= this.tolerance * Math.max(interval, this.lastInterval);
    this.lastInterval = interval;

    if (this.walking) {
      // An irregular step inside a walk still counts (people slow down, turn,
      // stop to look); only shakes and long pauses end a walk.
      return { steps: [step], verdict: 'walking' };
    }
    if (!regular) {
      // Not a walking rhythm (yet): start over from this step.
      this.rejected += this.pending.length;
      this.pending = [step];
      return { steps: [], verdict: 'pending' };
    }
    this.pending.push(step);
    if (this.pending.length >= this.confirm) return this.accept();
    return { steps: [], verdict: 'pending' };
  }

  private accept(): { steps: StepEvent[]; verdict: GateVerdict } {
    this.walking = true;
    const steps = this.pending;
    this.pending = [];
    return { steps, verdict: 'walking' };
  }
}
