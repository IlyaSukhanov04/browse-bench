import { useState } from 'react';
import { FilePick, Section, Segmented, Slider } from '../components/ui';
import { parseHex, toHex } from '../core/color';
import { artwork } from '../lib/artwork';
import { decodeImage } from '../lib/canvas';
import type { RemixSettings } from './settings';
import { subjectSamples, type NamedArt } from './sources';
import { referenceSamples, type RemixState } from './state';
import type { Remix } from './useRemix';

interface Props {
  state: RemixState;
  remix: Remix;
  onChange: (patch: Partial<RemixState>) => void;
  onSettings: (patch: Partial<RemixSettings>) => void;
}

function Samples({ items, current, onPick }: { items: NamedArt[]; current: string; onPick: (item: NamedArt) => void }) {
  return (
    <div className="strip">
      {items.map((item) => (
        <button
          key={item.id}
          className="strip-item"
          aria-pressed={item.id === current}
          title={item.name}
          onClick={() => onPick(item)}
        >
          <img src={item.art.url} alt={item.name} />
        </button>
      ))}
    </div>
  );
}

const REACH_NOTE: Record<RemixSettings['cutout'], string> = {
  auto: 'Picks the best method for a coloured screen or a plain wall.',
  connected: 'Clears background that touches the edge of the photo.',
  everywhere: 'Clears every match, including gaps between arms and hair.',
  off: 'Uses the picture as it is.',
};

const percent = (v: number) => `${Math.round(v * 100)}%`;

export function SourcePanel({ state, remix, onChange, onSettings }: Props) {
  const { settings } = state;
  const [error, setError] = useState<{ slot: 'reference' | 'subject'; text: string } | null>(null);

  async function load(slot: 'reference' | 'subject', file: File) {
    try {
      const art = artwork(await decodeImage(file));
      setError(null);
      const named: NamedArt = { id: 'upload', name: file.name, art };
      if (slot === 'reference') onChange({ reference: named });
      // A new photo needs a fresh guess at its background colour.
      else onChange({ subject: named, settings: { ...settings, keyColor: null } });
    } catch (e) {
      setError({ slot, text: e instanceof Error ? e.message : 'That image could not be loaded.' });
    }
  }

  const problem = (slot: 'reference' | 'subject') =>
    error?.slot === slot && (
      <p className="error" role="alert">
        {error.text}
      </p>
    );

  const total = remix.palette.reduce((sum, s) => sum + s.share, 0) || 1;
  const keying = settings.cutout !== 'off' && remix.keyColor !== null;

  return (
    <aside className="panel" aria-label="Sources">
      <Section title="Winning reference">
        <img className="source" src={state.reference.art.url} alt={`Reference: ${state.reference.name}`} />
        <div className="palette" aria-label="Palette from the reference">
          {remix.palette.map((s) => (
            <span
              key={toHex(s.rgb)}
              style={{ background: toHex(s.rgb), flexGrow: Math.max(s.share / total, 0.08) }}
              title={`${toHex(s.rgb)}, ${percent(s.share)} of the image`}
            />
          ))}
        </div>
        <p className="note">
          Main colours reach {remix.referenceContrast.toFixed(1)}:1 contrast. Only the palette and lighting are reused, not
          the picture.
        </p>
        <FilePick compact label="Upload a reference" onFile={(f) => load('reference', f)} />
        {problem('reference')}
        <Samples items={referenceSamples()} current={state.reference.id} onPick={(reference) => onChange({ reference })} />
      </Section>

      <Section title="Your subject">
        <FilePick label="Upload your photo or cut-out" hint="A plain background keys best." onFile={(f) => load('subject', f)} />
        {problem('subject')}
        <Samples
          items={subjectSamples()}
          current={state.subject.id}
          onPick={(subject) => onChange({ subject, settings: { ...settings, keyColor: null } })}
        />
      </Section>

      <Section title="Remove background">
        <Segmented
          label="What to remove"
          value={settings.cutout}
          onChange={(cutout) => onSettings({ cutout })}
          options={[
            { value: 'auto', label: 'Auto' },
            { value: 'connected', label: 'Outer' },
            { value: 'everywhere', label: 'All' },
            { value: 'off', label: 'Off' },
          ]}
        />
        <p className="note">{REACH_NOTE[settings.cutout]}</p>
        {settings.cutout !== 'off' && !remix.keyColor && <p className="note">This image is already transparent.</p>}
        {keying && (
          <>
            <div className="key-row">
              <label>
                <input
                  type="color"
                  value={toHex(remix.keyColor!)}
                  onChange={(e) => onSettings({ keyColor: parseHex(e.target.value) })}
                />
                Background colour
              </label>
              {settings.keyColor && (
                <button className="link" onClick={() => onSettings({ keyColor: null })}>
                  Detect
                </button>
              )}
            </div>
            <Slider label="Tolerance" value={settings.tolerance} min={2} max={90} onChange={(tolerance) => onSettings({ tolerance })} />
            <Slider label="Edge softness" value={settings.softness} min={1} max={50} onChange={(softness) => onSettings({ softness })} />
            <Slider
              label="Feather"
              value={settings.feather}
              min={0}
              max={20}
              format={(v) => `${v}px`}
              onChange={(feather) => onSettings({ feather })}
            />
            <Slider
              label="Remove colour spill"
              value={settings.despill}
              min={0}
              max={1}
              step={0.05}
              format={percent}
              onChange={(despill) => onSettings({ despill })}
            />
          </>
        )}
      </Section>
    </aside>
  );
}
