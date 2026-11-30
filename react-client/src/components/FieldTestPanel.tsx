import React from 'react';
import { t } from '../i18n';
import { FieldLog } from '../nav/fieldTest';
import { SensorStatus } from '../sensors/motion';
import { Panel } from './NavPanels';

interface Props {
  log: FieldLog;
  sensors: SensorStatus | null;
  onCheckpoint: () => void;
  onExport: (format: 'csv' | 'json') => void;
  onClear: () => void;
  onClose: () => void;
}

const m = (v: number | null) => (v === null ? '–' : `${v.toFixed(1)} m`);

/**
 * Field-test controls (`?fieldtest=1`): mark checkpoints, see the error so
 * far, download the report. For testers, so kept plain.
 */
const FieldTestPanel = ({ log, sensors, onCheckpoint, onExport, onClear, onClose }: Props) => {
  const s = log.summary();
  const source = sensors && sensors.headingSource;
  const sourceText =
    source === 'gyroscope'
      ? t('compass readings, turns taken from the gyroscope')
      : source === 'compass'
        ? t('compass readings, no gyroscope: turns may jump near metal')
        : source === 'orientation'
          ? t('relative (gyroscope) readings')
          : t('no readings yet');
  return (
    <Panel title={t('Field test')} onClose={onClose}>
      <p className="panel__lead">{t('Stop at a marker without scanning it, tap Checkpoint and choose that marker on the map. Scans are recorded by themselves.')}</p>
      <dl className="fieldtest-stats">
        <div>
          <dt>{t('Checkpoints')}</dt>
          <dd>{s.checkpoints}</dd>
        </div>
        <div>
          <dt>{t('Marker scans')}</dt>
          <dd>{s.markers}</dd>
        </div>
        <div>
          <dt>{t('Error (median / max)')}</dt>
          <dd>
            {m(s.medianErrorM)} / {m(s.maxErrorM)}
          </dd>
        </div>
        <div>
          <dt>{t('Drift per 10 m')}</dt>
          <dd>{m(s.errorPer10mM)}</dd>
        </div>
        <div>
          <dt>{t('Heading error at markers')}</dt>
          <dd>{s.meanHeadingErrorDeg === null ? '–' : `${s.meanHeadingErrorDeg.toFixed(0)}°`}</dd>
        </div>
        <div>
          <dt>{t('Orientation sensor')}</dt>
          <dd>{sourceText}</dd>
        </div>
      </dl>
      <div className="fieldtest-actions">
        <button type="button" className="btn-nav btn-nav--primary" onClick={onCheckpoint}>
          {t('Checkpoint')}
        </button>
        <button type="button" className="btn-nav btn-nav--soft" onClick={() => onExport('csv')} disabled={log.entries.length === 0}>
          {t('Download CSV')}
        </button>
        <button type="button" className="btn-nav btn-nav--soft" onClick={() => onExport('json')} disabled={log.entries.length === 0}>
          {t('Download report')}
        </button>
        <button type="button" className="btn-nav btn-nav--ghost" onClick={onClear} disabled={log.entries.length === 0}>
          {t('Clear')}
        </button>
      </div>
    </Panel>
  );
};

export default FieldTestPanel;
