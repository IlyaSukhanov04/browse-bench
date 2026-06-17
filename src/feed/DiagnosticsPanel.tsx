import type { ReactNode } from 'react';
import { Section, Segmented, Slider, Toggle } from '../components/ui';
import type { Rect } from '../core/geometry';
import type { OverlayId, Zone } from '../core/safeZones';
import type { Artwork } from '../lib/artwork';
import { Inspector } from './Inspector';
import type { Lenses } from './lenses';
import type { Readings } from './useReadings';

type Tone = 'good' | 'warn' | 'bad';

function Reading({ label, value, tone, children }: { label: string; value: string; tone: Tone; children: ReactNode }) {
  return (
    <div className="reading" data-tone={tone}>
      <dt>{label}</dt>
      <dd className="reading-value">{value}</dd>
      <dd className="reading-note">{children}</dd>
    </div>
  );
}

const rate = (value: number, good: number, warn: number): Tone => (value >= good ? 'good' : value >= warn ? 'warn' : 'bad');

const PLACEMENTS: readonly [OverlayId, string][] = [
  ['timestamp', 'Video timestamp'],
  ['reels', '3:4 Reels cover'],
  ['shorts', '9:16 Shorts player'],
];

interface Props {
  source: Artwork;
  zones: readonly Zone[];
  lenses: Lenses;
  readings: Readings;
  manualText: Rect | null;
  onLensesChange: (lenses: Lenses) => void;
  onTextChange: (rect: Rect | null) => void;
}

export function DiagnosticsPanel(props: Props) {
  const { source, zones, lenses, readings, manualText, onLensesChange, onTextChange } = props;
  const { standOut, textContrast, squint, range, hidden } = readings;
  const setOverlay = (id: OverlayId, on: boolean) =>
    onLensesChange({ ...lenses, overlays: { ...lenses.overlays, [id]: on } });

  return (
    <aside className="panel" aria-label="Diagnostics">
      <Section title="Lenses">
        <Slider
          label="Squint blur"
          value={lenses.squint}
          min={0}
          max={16}
          step={0.5}
          format={(v) => (v === 0 ? 'Off' : `${v}px`)}
          onChange={(v) => onLensesChange({ ...lenses, squint: v })}
        />
        <Segmented
          label="Heatmap"
          value={lenses.map}
          onChange={(map) => onLensesChange({ ...lenses, map })}
          options={[
            { value: 'off', label: 'Colour' },
            { value: 'luminance', label: 'Luminance' },
            { value: 'contrast', label: 'Contrast' },
          ]}
        />
        <Toggle
          label="Timestamp zone"
          checked={lenses.overlays.timestamp}
          onChange={(on) => setOverlay('timestamp', on)}
        />
        <Toggle label="3:4 Reels cover crop" checked={lenses.overlays.reels} onChange={(on) => setOverlay('reels', on)} />
        <Toggle
          label="9:16 Shorts dead zones"
          checked={lenses.overlays.shorts}
          onChange={(on) => setOverlay('shorts', on)}
        />
      </Section>

      <Section
        title="Headline area"
        action={
          manualText && (
            <button className="link" onClick={() => onTextChange(null)}>
              Detect again
            </button>
          )
        }
      >
        <Inspector source={source} zones={zones} text={readings.text} onTextChange={onTextChange} />
        <p className="note">
          {readings.text
            ? 'The dashed box is measured as your headline. Drag on the image to move it.'
            : 'No headline found. Drag a box over your text to measure it.'}
        </p>
      </Section>

      <Section title="Readings">
        <dl className="readings">
          <Reading label="Stand-out score" value={`${standOut.score}`} tone={rate(standOut.score, 55, 38)}>
            {standOut.score >= 55
              ? 'Looks clearly different from the cards around it.'
              : standOut.parts.color < 0.4
                ? 'A neighbour has similar colours. Try a different background.'
                : 'Flatter or duller than the cards around it.'}
          </Reading>
          {textContrast ? (
            <Reading
              label="Headline contrast"
              value={`${textContrast.ratio.toFixed(1)}:1 ${textContrast.grade}`}
              tone={textContrast.grade === 'AAA' ? 'good' : textContrast.grade === 'AA' ? 'warn' : 'bad'}
            >
              {textContrast.grade === 'Fail'
                ? 'Below 3:1, the WCAG minimum for large text.'
                : 'WCAG large text: AA from 3:1, AAA from 4.5:1.'}
            </Reading>
          ) : (
            <Reading label="Headline contrast" value="None" tone="warn">
              {readings.text ? 'This surface crops your headline away.' : 'No headline to measure.'}
            </Reading>
          )}
          <Reading label="Survives a squint" value={`${Math.round(squint * 100)}%`} tone={rate(squint, 0.62, 0.5)}>
            {squint >= 0.62 ? 'The big shapes hold up when blurred.' : 'Relies on small detail. Use bigger shapes.'}
          </Reading>
          <Reading label="Light to dark range" value={`${range.toFixed(1)}:1`} tone={rate(range, 7, 4)}>
            {range >= 7 ? 'Uses deep shadows and bright highlights.' : 'Mostly mid-tones. Push the lights and darks apart.'}
          </Reading>
        </dl>
        {hidden && (
          <table className="placements">
            <caption>Headline hidden by</caption>
            <tbody>
              {PLACEMENTS.map(([id, label]) => (
                <tr key={id} data-tone={hidden[id] < 0.03 ? 'good' : hidden[id] < 0.2 ? 'warn' : 'bad'}>
                  <th scope="row">{label}</th>
                  <td>{hidden[id] < 0.03 ? 'Clear' : `${Math.round(hidden[id] * 100)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </aside>
  );
}
