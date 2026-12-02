/**
 * Field test: measures how well positioning works on a real phone in a real
 * place, so that tuning is based on numbers instead of impressions.
 *
 * Two kinds of measurement are recorded:
 *
 * - checkpoint: the tester stops at a known point (a marker position) without
 *   scanning, and taps where they really are. The distance between the app's
 *   estimate and that point is the position error after dead reckoning.
 * - marker: every QR fix shows how far off the estimate was just before it
 *   (position and heading), after how many steps and metres.
 *
 * Each entry also records what the sensors deliver on this phone, including
 * `event.absolute` of the orientation events. Nothing leaves the phone: the
 * tester downloads the report and shares it by hand.
 *
 * Turned on with `?fieldtest=1` (and off with `?fieldtest=0`); the setting and
 * the log are kept on the device until cleared.
 */
import { Building, NavNode } from './building';
import { DEG } from './geometry';
import type { HeadingSource, SensorStatus } from '../sensors/motion';

export interface FieldEntry {
  kind: 'checkpoint' | 'marker';
  /** Milliseconds since the epoch. */
  at: number;
  /** The known point: node id and readable name. */
  nodeId: number;
  place: string;
  floor: number;
  /** Position error, metres (`null` when the estimate was on another floor or missing). */
  errorM: number | null;
  /** Heading error found by a marker, degrees (markers only, `null` if unknown). */
  headingErrorDeg: number | null;
  /** Steps and metres since the previous fix. */
  steps: number;
  walkedM: number;
  /** The app's own accuracy estimate at that moment, metres. */
  accuracyM: number | null;
  /** Map heading at that moment, degrees, or null. */
  headingDeg: number | null;
  headingCalibrated: boolean;
  /** `event.absolute` of the orientation events, and how turns were measured. */
  absolute: boolean | null;
  headingSource: HeadingSource | null;
  /** Bounces rejected as shaking since the sensors started (cumulative). */
  rejectedSteps: number | null;
}

/** What the app knew just before or at the measurement. */
export interface EstimateState {
  position: { x: number; y: number; floor: number } | null;
  accuracy: number | null;
  heading: number | null;
  headingCalibrated: boolean;
  steps: number;
  walked: number;
}

export interface FieldSummary {
  checkpoints: number;
  markers: number;
  /** Position error at checkpoints, metres. */
  meanErrorM: number | null;
  medianErrorM: number | null;
  maxErrorM: number | null;
  /** Position error found by markers, per 10 m walked (drift rate). */
  errorPer10mM: number | null;
  /** Mean absolute heading error found by markers, degrees. */
  meanHeadingErrorDeg: number | null;
  absolute: boolean | null;
  headingSource: HeadingSource | null;
}

const STORE_LOG = 'indoor-nav.fieldlog';
const STORE_ON = 'indoor-nav.fieldtest';

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch (e) {
    return null;
  }
}

/** Reads `?fieldtest=1|0` and remembers it; returns whether the field test is on. */
export function fieldTestEnabled(search: string): boolean {
  const s = storage();
  const value = new URLSearchParams(search).get('fieldtest');
  try {
    if (value === '1' && s) s.setItem(STORE_ON, '1');
    if (value === '0' && s) s.removeItem(STORE_ON);
    return value === '1' || (value !== '0' && !!s && s.getItem(STORE_ON) === '1');
  } catch (e) {
    return value === '1';
  }
}

const round = (v: number | null, digits = 2) => (v === null || !isFinite(v) ? null : Math.round(v * 10 ** digits) / 10 ** digits);

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const v = values.slice().sort((a, b) => a - b);
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);

export class FieldLog {
  private building: Building;
  private list: FieldEntry[] = [];
  private persist: boolean;
  private key: string;

  /** `venue` keeps the logs of different stores apart on the device. */
  constructor(building: Building, options: { persist?: boolean; venue?: string } = {}) {
    this.building = building;
    this.persist = options.persist !== false;
    this.key = options.venue ? `${STORE_LOG}.${options.venue}` : STORE_LOG;
    if (this.persist) {
      try {
        const saved = storage()?.getItem(this.key);
        if (saved) this.list = JSON.parse(saved);
      } catch (e) {
        this.list = [];
      }
    }
  }

  get entries(): readonly FieldEntry[] {
    return this.list;
  }

  private base(node: NavNode, state: EstimateState, sensors: SensorStatus | null) {
    const pos = state.position;
    const errorM =
      pos && pos.floor === node.floor ? Math.hypot(pos.x - node.x, pos.y - node.y) * this.building.metersPerUnit : null;
    return {
      at: Date.now(),
      nodeId: node.id,
      place: this.building.displayName(node),
      floor: node.floor,
      errorM: round(errorM),
      steps: state.steps,
      walkedM: round(state.walked) as number,
      accuracyM: round(state.accuracy),
      headingDeg: round(state.heading === null ? null : state.heading / DEG, 1),
      headingCalibrated: state.headingCalibrated,
      absolute: sensors ? sensors.absolute : null,
      headingSource: sensors ? sensors.headingSource : null,
      rejectedSteps: sensors ? sensors.rejectedSteps : null,
    };
  }

  /** The tester says they are at `node`; the estimate is compared with it. */
  checkpoint(node: NavNode, state: EstimateState, sensors: SensorStatus | null): FieldEntry {
    return this.add({ kind: 'checkpoint', headingErrorDeg: null, ...this.base(node, state, sensors) });
  }

  /**
   * A marker corrected the position. `correctionM` and `headingCorrection` are
   * what the fix found (see NavEvent 'fix'); `state` is the estimate before it.
   */
  marker(
    node: NavNode,
    fix: { correction: number | null; headingCorrection: number | null; steps: number; walked: number },
    state: Omit<EstimateState, 'position' | 'steps' | 'walked'>,
    sensors: SensorStatus | null
  ): FieldEntry {
    const entry = this.base(node, { ...state, position: null, steps: fix.steps, walked: fix.walked }, sensors);
    return this.add({
      ...entry,
      kind: 'marker',
      errorM: round(fix.correction),
      headingErrorDeg: round(fix.headingCorrection === null ? null : fix.headingCorrection / DEG, 1),
    });
  }

  clear() {
    this.list = [];
    this.save();
  }

  private add(entry: FieldEntry): FieldEntry {
    this.list.push(entry);
    this.save();
    return entry;
  }

  private save() {
    if (!this.persist) return;
    try {
      storage()?.setItem(this.key, JSON.stringify(this.list));
    } catch (e) {
      // storage full or blocked: the log still lives in memory until the page closes
    }
  }

  summary(): FieldSummary {
    const checkpoints = this.list.filter((e) => e.kind === 'checkpoint');
    const markers = this.list.filter((e) => e.kind === 'marker');
    const errors = checkpoints.map((e) => e.errorM).filter((v): v is number => v !== null);
    // Drift rate: only marker fixes after a real walk say something about it.
    const walked = markers.filter((e) => e.errorM !== null && e.walkedM >= 3);
    const totalWalk = walked.reduce((a, e) => a + e.walkedM, 0);
    const totalError = walked.reduce((a, e) => a + (e.errorM as number), 0);
    const headings = markers.map((e) => e.headingErrorDeg).filter((v): v is number => v !== null).map(Math.abs);
    const last = this.list[this.list.length - 1];
    return {
      checkpoints: checkpoints.length,
      markers: markers.length,
      meanErrorM: round(mean(errors)),
      medianErrorM: round(median(errors)),
      maxErrorM: errors.length ? round(Math.max(...errors)) : null,
      errorPer10mM: totalWalk > 0 ? round((totalError / totalWalk) * 10) : null,
      meanHeadingErrorDeg: round(mean(headings), 1),
      absolute: last ? last.absolute : null,
      headingSource: last ? last.headingSource : null,
    };
  }

  /** One row per measurement, for a spreadsheet. */
  toCsv(): string {
    const cols: (keyof FieldEntry)[] = [
      'kind', 'at', 'place', 'nodeId', 'floor', 'errorM', 'headingErrorDeg', 'steps', 'walkedM',
      'accuracyM', 'headingDeg', 'headingCalibrated', 'absolute', 'headingSource', 'rejectedSteps',
    ];
    const cell = (v: unknown) => {
      if (v === null || v === undefined) return '';
      const s = String(v);
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [cols.join(',')].concat(this.list.map((e) => cols.map((c) => cell(c === 'at' ? new Date(e.at).toISOString() : e[c])).join(','))).join('\n') + '\n';
  }

  /** Everything, with the summary and the device, for sending back after a test walk. */
  toJson(info: { venue: string; userAgent?: string }): string {
    return JSON.stringify({ venue: info.venue, device: info.userAgent || '', exported: new Date().toISOString(), summary: this.summary(), entries: this.list }, null, 1);
  }
}
