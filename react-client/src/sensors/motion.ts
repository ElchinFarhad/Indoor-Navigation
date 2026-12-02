/**
 * Orientation and motion sensors of the phone, through the standard
 * DeviceOrientation / DeviceMotion browser events.
 */
import { Mat3 } from '../nav/geometry';
import { cameraToSensorWorld, headingOf } from '../nav/orientation';
import { StepDetector } from '../nav/stepDetector';
import { WalkGate } from '../nav/walkGate';

export interface MotionCallbacks {
  /** Camera orientation in the sensor's own world frame, and the heading derived from it. */
  onOrientation: (cameraToSensorWorld: Mat3, sensorHeading: number) => void;
  /** A step, with its length relative to an average step. */
  onStep: (lengthFactor: number) => void;
}

export interface MotionPermission {
  orientation: boolean;
  motion: boolean;
}

/**
 * Where turns of the phone come from:
 * - `orientation`: the browser's relative orientation (gyroscope based), used as it is;
 * - `gyroscope`: the browser reports compass-based (absolute) orientation, so turns
 *   are taken from the raw gyroscope instead, immune to magnetic disturbance;
 * - `compass`: absolute orientation and no gyroscope readings: turns follow the
 *   compass, and can jump near steel shelving and fridges.
 */
export type HeadingSource = 'orientation' | 'gyroscope' | 'compass';

export interface SensorStatus {
  /** `event.absolute` of the last orientation event; `null` before the first one or if the browser omits it. */
  absolute: boolean | null;
  headingSource: HeadingSource | null;
  /** True once `devicemotion` has delivered a rotation rate. */
  hasRotationRate: boolean;
  /** Bounces that looked like steps but were rejected as shaking or not walking. */
  rejectedSteps: number;
}

/** The fields of a `deviceorientation` event the app reads. */
export interface OrientationReading {
  alpha: number | null;
  beta: number | null;
  gamma: number | null;
  absolute?: boolean;
}

interface Triple {
  x?: number | null;
  y?: number | null;
  z?: number | null;
}

/** The fields of a `devicemotion` event the app reads. */
export interface MotionReading {
  accelerationIncludingGravity?: Triple | null;
  acceleration?: Triple | null;
  rotationRate?: { alpha: number | null; beta: number | null; gamma: number | null } | null;
  timeStamp?: number;
}

/**
 * Asks for access to the motion sensors. iOS Safari only grants it from inside
 * a user gesture (a tap), so call this from a click handler.
 */
export async function requestMotionPermission(): Promise<MotionPermission> {
  const ask = async (ctor: any): Promise<boolean> => {
    if (typeof ctor === 'undefined') return false;
    if (typeof ctor.requestPermission !== 'function') return true;
    try {
      return (await ctor.requestPermission()) === 'granted';
    } catch (e) {
      return false;
    }
  };
  const w = window as any;
  const orientation = await ask(w.DeviceOrientationEvent);
  const motion = await ask(w.DeviceMotionEvent);
  return { orientation, motion };
}

function screenAngle(): number {
  const s: any = window.screen;
  if (s && s.orientation && typeof s.orientation.angle === 'number') return s.orientation.angle;
  const legacy = (window as any).orientation;
  return typeof legacy === 'number' ? legacy : 0;
}

const AVERAGE_STEP = 0.7;
const DEG = Math.PI / 180;
/** Rotation-rate readings older than this (ms) no longer count as a working gyroscope. */
const GYRO_STALE = 500;
/** A gap between motion events longer than this (ms) is not integrated (tab in background, ...). */
const MAX_GAP = 200;

/** Earth "up" in device coordinates: the third row of the W3C rotation matrix (independent of alpha). */
function upInDevice(beta: number, gamma: number): [number, number, number] {
  const cB = Math.cos(beta * DEG), sB = Math.sin(beta * DEG);
  const cG = Math.cos(gamma * DEG), sG = Math.sin(gamma * DEG);
  return [-cB * sG, sB, cB * cG];
}

/**
 * Rotation about the vertical between two orientations, radians, positive
 * counter-clockwise seen from above. Exact for a pure turn; for the small
 * steps between two events, tilt changes only add second-order terms.
 */
function verticalTurn(prev: OrientationReading, next: OrientationReading): number {
  const d = DEG;
  // Full matrices are needed for the product R_next * R_prev^T; rows of each.
  const rot = (a: number, b: number, g: number): number[] => {
    const cA = Math.cos(a * d), sA = Math.sin(a * d);
    const cB = Math.cos(b * d), sB = Math.sin(b * d);
    const cG = Math.cos(g * d), sG = Math.sin(g * d);
    return [
      cA * cG - sA * sB * sG, -cB * sA, cG * sA * sB + cA * sG,
      cG * sA + cA * sB * sG, cA * cB, sA * sG - cA * cG * sB,
      -cB * sG, sB, cB * cG,
    ];
  };
  const p = rot(prev.alpha!, prev.beta!, prev.gamma!);
  const n = rot(next.alpha!, next.beta!, next.gamma!);
  // delta = n * p^T; entries (0,0), (0,1), (1,0), (1,1).
  const row = (m: number[], i: number) => [m[3 * i], m[3 * i + 1], m[3 * i + 2]];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const d00 = dot(row(n, 0), row(p, 0));
  const d01 = dot(row(n, 0), row(p, 1));
  const d10 = dot(row(n, 1), row(p, 0));
  const d11 = dot(row(n, 1), row(p, 1));
  return Math.atan2(d10 - d01, d00 + d11);
}

export class MotionSensors {
  /** True once an orientation event with real data has arrived. */
  hasOrientation = false;
  /** True once an accelerometer event with real data has arrived. */
  hasMotion = false;

  private callbacks: MotionCallbacks;
  private detector = new StepDetector();
  /** Lets steps through only when they look like walking, not shaking. */
  private gate = new WalkGate();
  /** Fastest rotation (deg/s) since the last step candidate, or null without a gyroscope. */
  private rotationPeak: number | null = null;
  private running = false;

  private absolute: boolean | null = null;
  private lastReading: OrientationReading | null = null;
  /** Correction added to alpha (degrees) so that absolute readings turn only as the gyroscope says. */
  private yawCorrection = 0;
  /** Turn measured by the gyroscope since the last orientation event, radians. */
  private gyroTurn = 0;
  private lastMotionAt: number | null = null;
  private lastRateAt: number | null = null;
  private rateSeen = false;
  private source: HeadingSource | null = null;
  private clock: () => number;

  constructor(callbacks: MotionCallbacks, options: { now?: () => number } = {}) {
    this.callbacks = callbacks;
    this.clock = options.now || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  }

  /** What the sensors deliver on this phone; recorded by the field test. */
  get status(): SensorStatus {
    return { absolute: this.absolute, headingSource: this.source, hasRotationRate: this.rateSeen, rejectedSteps: this.gate.rejected };
  }

  start() {
    if (this.running) return;
    this.running = true;
    // The plain `deviceorientation` event is preferred over
    // `deviceorientationabsolute` because browsers normally fill it from the
    // gyroscope, relative to an arbitrary start direction; the QR markers give
    // the missing absolute reference. The specification also allows it to be
    // compass based, though (`event.absolute === true`). Then the compass,
    // disturbed by steel shelving and fridges, would show up as false turns,
    // so turns are taken from the raw gyroscope instead (see handleOrientation).
    window.addEventListener('deviceorientation', this.onOrientation as any, true);
    window.addEventListener('devicemotion', this.onMotion as any, true);
  }

  stop() {
    this.running = false;
    window.removeEventListener('deviceorientation', this.onOrientation as any, true);
    window.removeEventListener('devicemotion', this.onMotion as any, true);
  }

  private onOrientation = (e: DeviceOrientationEvent) => this.handleOrientation(e);

  private onMotion = (e: DeviceMotionEvent) => this.handleMotion(e);

  /** One `deviceorientation` reading (public for tests). */
  handleOrientation(e: OrientationReading) {
    if (e.alpha === null || e.beta === null || e.gamma === null) return;
    if (e.alpha === undefined || e.beta === undefined || e.gamma === undefined) return;
    this.hasOrientation = true;
    const absolute = e.absolute === true;
    if (typeof e.absolute === 'boolean') this.absolute = e.absolute;

    const now = this.clock();
    const gyroLive = this.lastRateAt !== null && now - this.lastRateAt < GYRO_STALE;
    let alpha = e.alpha;
    if (!absolute) {
      this.source = 'orientation';
      this.yawCorrection = 0;
    } else if (!gyroLive) {
      this.source = 'compass';
      this.yawCorrection = 0;
    } else {
      // Compass-based reading with a working gyroscope: keep the reading's tilt,
      // but let it turn about the vertical only as much as the gyroscope turned.
      // Correction rate = gyroscope turn - reading turn (the left rotation about
      // the vertical adds directly to the reading's own turn).
      if (this.source === 'gyroscope' && this.lastReading) {
        const readingTurn = verticalTurn(this.lastReading, e);
        let diff = this.gyroTurn - readingTurn;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        this.yawCorrection += diff / DEG;
        this.yawCorrection = ((this.yawCorrection % 360) + 540) % 360 - 180;
      } else {
        this.yawCorrection = 0;
      }
      this.source = 'gyroscope';
      alpha = e.alpha + this.yawCorrection;
    }
    this.gyroTurn = 0;
    this.lastReading = { alpha: e.alpha, beta: e.beta, gamma: e.gamma };

    const m = cameraToSensorWorld(alpha, e.beta, e.gamma, screenAngle());
    this.callbacks.onOrientation(m, headingOf(m));
  }

  /** One `devicemotion` reading (public for tests). */
  handleMotion(e: MotionReading) {
    const now = typeof e.timeStamp === 'number' && e.timeStamp > 0 ? e.timeStamp : this.clock();

    const r = e.rotationRate;
    if (r && r.alpha !== null && r.beta !== null && r.gamma !== null && r.alpha !== undefined) {
      const at = this.clock();
      this.rateSeen = true;
      if (this.lastMotionAt !== null && this.lastReading) {
        const dt = now - this.lastMotionAt;
        if (dt > 0 && dt < MAX_GAP) {
          // rotationRate: alpha about the device z axis, beta about x, gamma about y (deg/s).
          // Its component about earth "up" is the rate of turn about the vertical.
          const up = upInDevice(this.lastReading.beta!, this.lastReading.gamma!);
          const rate = (r.beta as number) * up[0] + (r.gamma as number) * up[1] + (r.alpha as number) * up[2];
          this.gyroTurn += rate * DEG * (dt / 1000);
        }
      }
      this.lastRateAt = at;
      const speed = Math.hypot(r.alpha as number, r.beta as number, r.gamma as number);
      this.rotationPeak = this.rotationPeak === null ? speed : Math.max(this.rotationPeak, speed);
    }
    this.lastMotionAt = now;

    const a = e.accelerationIncludingGravity || e.acceleration;
    if (!a || a.x === null || a.y === null || a.z === null || a.x === undefined) return;
    this.hasMotion = true;
    const candidate = this.detector.push(a.x as number, a.y as number, a.z as number, now);
    if (!candidate) return;
    const { steps } = this.gate.push(candidate, this.rotationPeak);
    this.rotationPeak = null;
    for (const step of steps) this.callbacks.onStep(step.length / AVERAGE_STEP);
  }
}

/** Exposed for tests. */
export const _internals = { upInDevice, verticalTurn };
