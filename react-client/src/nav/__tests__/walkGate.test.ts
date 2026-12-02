import { MotionSensors } from '../../sensors/motion';
import { WalkGate } from '../walkGate';

/**
 * Feeds `seconds` of accelerometer (and optionally gyroscope) samples at 60 Hz
 * into the real sensor pipeline (step detector + walk gate) and counts the
 * steps that reach the tracker.
 */
function feed(
  sensors: MotionSensors,
  seconds: number,
  signal: (t: number) => { a: number; rotation?: number },
  start: number
): number {
  for (let i = 0; i < seconds * 60; i++) {
    const t = i / 60;
    const { a, rotation } = signal(t);
    sensors.handleMotion({
      accelerationIncludingGravity: { x: 0.3, y: a * 0.6, z: a * 0.8 },
      rotationRate: rotation === undefined ? null : { alpha: rotation, beta: 0, gamma: 0 },
      timeStamp: (start + t) * 1000,
    });
  }
  return start + seconds;
}

function pipeline() {
  let steps = 0;
  const sensors = new MotionSensors({ onOrientation: () => undefined, onStep: () => steps++ });
  return { sensors, count: () => steps };
}

const G = 9.81;
/** Walking with the phone in the hand: a bounce of a few m/s^2 per step. */
const walking = (hz: number, amp = 2.5) => (t: number) => ({ a: G + amp * Math.sin(2 * Math.PI * hz * t), rotation: 20 * Math.sin(t) });
const still = () => ({ a: G, rotation: 2 });

describe('walk gate: walking moves the position, shaking does not', () => {
  it('lets a normal walk through, with no steps lost', () => {
    const p = pipeline();
    const t = feed(p.sensors, 1, still, 0);
    feed(p.sensors, 10, walking(1.8), t);
    // 18 steps walked; the first ones are held back until the rhythm is clear, then released.
    expect(p.count()).toBeGreaterThanOrEqual(16);
    expect(p.count()).toBeLessThanOrEqual(19);
    expect(p.sensors.status.rejectedSteps).toBeLessThanOrEqual(1);
  });

  it('accepts slow and brisk walking', () => {
    for (const hz of [1.2, 2.3]) {
      const p = pipeline();
      feed(p.sensors, 10, walking(hz), feed(p.sensors, 1, still, 0));
      expect(p.count()).toBeGreaterThanOrEqual(Math.floor(10 * hz) - 3);
    }
  });

  it('ignores a phone shaken hard in the hand', () => {
    const p = pipeline();
    const t = feed(p.sensors, 1, still, 0);
    // A few seconds of shaking: strong, fast and swinging the phone around.
    feed(p.sensors, 3, (s) => ({ a: G + 18 * Math.sin(2 * Math.PI * 4 * s), rotation: 400 }), t);
    expect(p.count()).toBe(0);
    expect(p.sensors.status.rejectedSteps).toBeGreaterThan(0);
  });

  it('ignores shaking at a walking pace when it is much stronger than walking', () => {
    const p = pipeline();
    const t = feed(p.sensors, 1, still, 0);
    // No gyroscope on this phone: only the strength gives the shake away.
    feed(p.sensors, 3, (s) => ({ a: G + 20 * Math.sin(2 * Math.PI * 2 * s) }), t);
    expect(p.count()).toBe(0);
  });

  it('ignores a medium shake at three bounces per second, without a gyroscope', () => {
    const p = pipeline();
    const t = feed(p.sensors, 1, still, 0);
    feed(p.sensors, 4, (s) => ({ a: G + 8 * Math.sin(2 * Math.PI * 3 * s) }), t);
    expect(p.count()).toBe(0);
  });

  it('accepts vigorous walking', () => {
    const p = pipeline();
    feed(p.sensors, 10, walking(2, 4), feed(p.sensors, 1, still, 0));
    expect(p.count()).toBeGreaterThanOrEqual(17);
  });

  it('ignores a single bump or two, while standing', () => {
    const p = pipeline();
    let t = feed(p.sensors, 1, still, 0);
    for (let k = 0; k < 2; k++) {
      t = feed(p.sensors, 0.4, (s) => ({ a: G + 4 * Math.sin(2 * Math.PI * 2.5 * s), rotation: 30 }), t);
      t = feed(p.sensors, 2, still, t);
    }
    expect(p.count()).toBe(0);
  });

  it('walks again normally after a shake and after a pause', () => {
    const p = pipeline();
    let t = feed(p.sensors, 1, still, 0);
    t = feed(p.sensors, 5, walking(1.8), t);
    const first = p.count();
    expect(first).toBeGreaterThanOrEqual(7);
    t = feed(p.sensors, 2, (s) => ({ a: G + 18 * Math.sin(2 * Math.PI * 4 * s), rotation: 400 }), t);
    expect(p.count()).toBe(first);
    t = feed(p.sensors, 3, still, t);
    feed(p.sensors, 5, walking(1.8), t);
    expect(p.count() - first).toBeGreaterThanOrEqual(7);
  });
});

describe('walk gate rules', () => {
  const step = (time: number, swing = 4) => ({ time, length: 0.7, swing });

  it('holds the first steps back, then releases them together', () => {
    const gate = new WalkGate();
    expect(gate.push(step(0)).steps).toHaveLength(0);
    expect(gate.push(step(550)).steps).toHaveLength(0);
    const third = gate.push(step(1100));
    expect(third.verdict).toBe('walking');
    expect(third.steps.map((s) => s.time)).toEqual([0, 550, 1100]);
    expect(gate.push(step(1650)).steps).toHaveLength(1);
    expect(gate.isWalking).toBe(true);
  });

  it('a long pause ends the walk; the next steps must prove walking again', () => {
    const gate = new WalkGate();
    [0, 550, 1100].forEach((t) => gate.push(step(t)));
    expect(gate.push(step(4000)).verdict).toBe('pending');
    expect(gate.isWalking).toBe(false);
  });

  it('an irregular rhythm does not start a walk', () => {
    const gate = new WalkGate();
    const out = [0, 400, 1150, 1500, 2400].map((t) => gate.push(step(t)).steps.length);
    expect(out.reduce((a, b) => a + b, 0)).toBe(0);
  });

  it('a strong bounce or a fast rotation is rejected, even mid-walk', () => {
    const gate = new WalkGate();
    [0, 550, 1100].forEach((t) => gate.push(step(t)));
    expect(gate.push(step(1650, 20)).verdict).toBe('rejected');
    expect(gate.isWalking).toBe(false);
    [2200, 2750, 3300].forEach((t) => gate.push(step(t)));
    expect(gate.push(step(3850), 600).verdict).toBe('rejected');
  });
});
