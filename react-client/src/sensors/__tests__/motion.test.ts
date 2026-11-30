import { MotionSensors, _internals } from '../motion';
import { angleDiff } from '../../nav/geometry';
import { cameraToSensorWorld, headingOf } from '../../nav/orientation';

const DEG = Math.PI / 180;

/** W3C rotation matrix (row-major) for alpha, beta, gamma in degrees. */
function rot(a: number, b: number, g: number): number[] {
  const cA = Math.cos(a * DEG), sA = Math.sin(a * DEG);
  const cB = Math.cos(b * DEG), sB = Math.sin(b * DEG);
  const cG = Math.cos(g * DEG), sG = Math.sin(g * DEG);
  return [
    cA * cG - sA * sB * sG, -cB * sA, cG * sA * sB + cA * sG,
    cG * sA + cA * sB * sG, cA * cB, sA * sG - cA * cG * sB,
    -cB * sG, sB, cB * cG,
  ];
}

/** Body-frame rotation rate (deg/s) between two orientations dt seconds apart, as `devicemotion` reports it. */
function rotationRate(p: number[], n: number[], dt: number) {
  // delta = p^T n (body frame); omega = vee(delta - delta^T) / 2 / dt
  const m = (i: number, j: number) => p[i] * n[j] + p[3 + i] * n[3 + j] + p[6 + i] * n[6 + j];
  const wx = (m(2, 1) - m(1, 2)) / 2 / dt;
  const wy = (m(0, 2) - m(2, 0)) / 2 / dt;
  const wz = (m(1, 0) - m(0, 1)) / 2 / dt;
  return { alpha: wz / DEG, beta: wx / DEG, gamma: wy / DEG };
}

interface Pose { alpha: number; beta: number; gamma: number }

/**
 * A walk of `seconds` at 60 Hz: the true pose follows `truth(t)`, the browser
 * reports `reported(t)` in its orientation event. Returns the headings the
 * app received and the true ones.
 */
function run(opts: {
  seconds: number;
  truth: (t: number) => Pose;
  reported?: (t: number, pose: Pose) => Pose;
  absolute?: boolean;
  rates?: boolean;
}) {
  let clock = 0;
  const headings: number[] = [];
  const sensors = new MotionSensors(
    { onOrientation: (_m, h) => headings.push(h), onStep: () => undefined },
    { now: () => clock }
  );
  const truths: number[] = [];
  const dt = 1 / 60;
  let prev = opts.truth(0);
  for (let i = 0; i <= opts.seconds * 60; i++) {
    const t = i * dt;
    clock = t * 1000;
    const pose = opts.truth(t);
    if (opts.rates !== false) {
      const r = rotationRate(rot(prev.alpha, prev.beta, prev.gamma), rot(pose.alpha, pose.beta, pose.gamma), dt);
      sensors.handleMotion({ rotationRate: i === 0 ? { alpha: 0, beta: 0, gamma: 0 } : r, accelerationIncludingGravity: { x: 0, y: 0, z: 9.81 }, timeStamp: clock });
    }
    const shown = opts.reported ? opts.reported(t, pose) : pose;
    sensors.handleOrientation({ ...shown, absolute: opts.absolute });
    truths.push(headingOf(cameraToSensorWorld(pose.alpha, pose.beta, pose.gamma)));
    prev = pose;
  }
  return { sensors, headings, truths };
}

/** Largest error of the received headings against the truth, after removing the constant start offset. */
function worstError(headings: number[], truths: number[]): number {
  const offset = angleDiff(headings[0], truths[0]);
  let worst = 0;
  for (let i = 0; i < headings.length; i++) worst = Math.max(worst, Math.abs(angleDiff(headings[i], truths[i] + offset)));
  return worst / DEG;
}

// A shopper holding the phone up in front of them, turning 90 degrees left,
// walking on, then turning 180 degrees, with the phone tilting a little.
const walk = (t: number): Pose => {
  let alpha = 30;
  if (t > 2) alpha += 90 * Math.min(1, (t - 2) / 1.5);
  if (t > 6) alpha -= 180 * Math.min(1, (t - 6) / 2.5);
  return { alpha, beta: 65 + 8 * Math.sin(t * 1.7), gamma: 6 * Math.sin(t * 2.3) };
};

// Passing a fridge: the compass swings 40 degrees for two seconds and comes back.
const fridge = (t: number, pose: Pose): Pose => {
  const bump = t > 4 && t < 6 ? 40 * Math.sin(((t - 4) / 2) * Math.PI) : 0;
  return { ...pose, alpha: pose.alpha + bump + 25 }; // + 25: absolute readings start at magnetic north, not at 0
};

describe('motion sensors: relative and absolute orientation', () => {
  it('measures turns about the vertical from two orientations', () => {
    const a = { alpha: 10, beta: 70, gamma: 5 };
    const b = { alpha: 55, beta: 70, gamma: 5 };
    expect(_internals.verticalTurn(a, b) / DEG).toBeCloseTo(45, 6);
    expect(_internals.upInDevice(0, 0)).toEqual([-0, 0, 1]);
  });

  it('uses relative (gyroscope based) readings as they are', () => {
    const { sensors, headings, truths } = run({ seconds: 10, truth: walk, absolute: false });
    expect(worstError(headings, truths)).toBeLessThan(0.01);
    expect(sensors.status).toEqual({ absolute: false, headingSource: 'orientation', hasRotationRate: true, rejectedSteps: 0 });
  });

  it('treats a browser that leaves out event.absolute as relative', () => {
    const { sensors } = run({ seconds: 1, truth: walk });
    expect(sensors.status.absolute).toBeNull();
    expect(sensors.status.headingSource).toBe('orientation');
  });

  it('ignores magnetic disturbance when the browser reports absolute (compass) readings', () => {
    // Without the gyroscope path the fridge would show up as a 40 degree false turn.
    const raw = run({ seconds: 10, truth: walk, reported: fridge, absolute: true, rates: false });
    expect(worstError(raw.headings, raw.truths)).toBeGreaterThan(35);
    expect(raw.sensors.status.headingSource).toBe('compass');

    const fixed = run({ seconds: 10, truth: walk, reported: fridge, absolute: true });
    expect(fixed.sensors.status).toEqual({ absolute: true, headingSource: 'gyroscope', hasRotationRate: true, rejectedSteps: 0 });
    // Real turns of 90 and 180 degrees are still followed, the fridge is not.
    expect(worstError(fixed.headings, fixed.truths)).toBeLessThan(1.5);
  });

  it('keeps the tilt from the orientation event, for the AR view', () => {
    let last: number[] = [];
    const sensors = new MotionSensors({ onOrientation: (m) => (last = m as unknown as number[]), onStep: () => undefined }, { now: () => 0 });
    sensors.handleMotion({ rotationRate: { alpha: 0, beta: 0, gamma: 0 }, timeStamp: 1 });
    sensors.handleOrientation({ alpha: 100, beta: 80, gamma: 0, absolute: true });
    // Camera forward axis (third column) points almost horizontally: beta 80 = phone nearly upright.
    expect(Math.abs(last[8])).toBeLessThan(Math.sin(15 * DEG));
  });
});
