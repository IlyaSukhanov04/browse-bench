import { useState } from 'react';
import { FilePick, Section, Segmented, Slider, Toggle } from '../components/ui';
import { deltaE, rgbToLab, type RGB } from '../core/color';
import { artwork } from '../lib/artwork';
import { decodeImage } from '../lib/canvas';
import { matchReference, type HeadlineSettings, type RemixSettings } from './settings';
import type { RemixState } from './state';
import { SwatchPicker } from './Swatches';
import type { Remix } from './useRemix';

interface Props {
  state: RemixState;
  remix: Remix;
  onChange: (patch: Partial<RemixState>) => void;
  onSettings: (patch: Partial<RemixSettings>) => void;
}

const percent = (v: number) => `${Math.round(v * 100)}%`;
const BLACK: RGB = [15, 15, 15];
const WHITE: RGB = [255, 255, 255];

export function StylePanel({ state, remix, onChange, onSettings }: Props) {
  const { settings } = state;
  const { placement, headline } = settings;
  const [error, setError] = useState<string | null>(null);
  const isNew = (rgb: RGB) => [WHITE, BLACK].every((c) => deltaE(rgbToLab(c), rgbToLab(rgb)) > 10);
  const colors = [WHITE, BLACK, ...remix.palette.map((s) => s.rgb).filter(isNew)];
  const setHeadline = (patch: Partial<HeadlineSettings>) => onSettings({ headline: { ...headline, ...patch } });
  const place = (patch: Partial<typeof placement>) => onSettings({ placement: { ...placement, ...patch } });

  async function loadBackdrop(file: File) {
    try {
      const backdropPhoto = artwork(await decodeImage(file));
      setError(null);
      onChange({ backdropPhoto, settings: { ...settings, backdrop: 'photo' } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That image could not be loaded.');
    }
  }

  const contrast = remix.headlineContrast;
  return (
    <aside className="panel" aria-label="Style">
      <Section title="Look">
        <button className="button button-main" onClick={() => onSettings(matchReference(settings))}>
          Match the reference
        </button>
        <Slider
          label="Colour and lighting match"
          value={settings.harmonize}
          min={0}
          max={1}
          step={0.05}
          format={percent}
          onChange={(harmonize) => onSettings({ harmonize })}
        />
        <Slider
          label="Sharpness"
          value={settings.sharpness}
          min={0}
          max={2}
          step={0.1}
          format={(v) => v.toFixed(1)}
          onChange={(sharpness) => onSettings({ sharpness })}
        />
        <Slider
          label="Rim light"
          value={settings.rim}
          min={0}
          max={1}
          step={0.05}
          format={percent}
          onChange={(rim) => onSettings({ rim })}
        />
        {settings.rim > 0 && (
          <SwatchPicker
            label="Rim colour"
            colors={colors}
            value={settings.rimColor}
            onChange={(rimColor) => onSettings({ rimColor })}
          />
        )}
        <Slider
          label="Drop shadow"
          value={settings.shadow}
          min={0}
          max={1}
          step={0.05}
          format={percent}
          onChange={(shadow) => onSettings({ shadow })}
        />
      </Section>

      <Section title="Headline">
        <label className="field">
          <span>Text, one line per row</span>
          <textarea rows={2} maxLength={60} value={headline.text} onChange={(e) => setHeadline({ text: e.target.value })} />
        </label>
        {contrast && (
          <p className="headline-contrast" data-tone={contrast.grade === 'Fail' ? 'bad' : contrast.grade === 'AA' ? 'warn' : 'good'}>
            Contrast{' '}
            <strong>
              {contrast.ratio.toFixed(1)}:1 {contrast.grade}
            </strong>
          </p>
        )}
        <Segmented
          label="Headline style"
          value={headline.style}
          onChange={(style) => setHeadline({ style })}
          options={[
            { value: 'outline', label: 'Outline' },
            { value: 'plate', label: 'Plate' },
            { value: 'plain', label: 'Plain' },
          ]}
        />
        <Segmented
          label="Headline font"
          value={headline.font}
          onChange={(font) => setHeadline({ font })}
          options={[
            { value: 'condensed', label: 'Condensed' },
            { value: 'wide', label: 'Wide' },
          ]}
        />
        <SwatchPicker
          label={headline.style === 'plate' ? 'Plate colour' : 'Text colour'}
          colors={colors}
          value={headline.color}
          onChange={(color) => setHeadline({ color })}
        />
        <Slider label="Size" value={headline.size} min={0.08} max={0.5} step={0.01} format={percent} onChange={(size) => setHeadline({ size })} />
        <Slider label="Left to right" value={headline.x} min={0} max={1} step={0.01} format={percent} onChange={(x) => setHeadline({ x })} />
        <Slider label="Top to bottom" value={headline.y} min={0} max={1} step={0.01} format={percent} onChange={(y) => setHeadline({ y })} />
        <Slider label="Tilt" value={headline.tilt} min={-15} max={15} format={(v) => `${v}°`} onChange={(tilt) => setHeadline({ tilt })} />
        <Toggle label="Put text behind the subject" checked={headline.behind} onChange={(behind) => setHeadline({ behind })} />
      </Section>

      <Section title="Subject position">
        <Slider label="Size" value={placement.scale} min={0.3} max={1.8} step={0.01} format={percent} onChange={(scale) => place({ scale })} />
        <Slider label="Left to right" value={placement.x} min={0} max={1} step={0.01} format={percent} onChange={(x) => place({ x })} />
        <Slider label="Top to bottom" value={placement.y} min={0.4} max={1.6} step={0.01} format={percent} onChange={(y) => place({ y })} />
        <Toggle label="Mirror" checked={!!placement.flip} onChange={(flip) => place({ flip })} />
      </Section>

      <Section title="Backdrop">
        <Segmented
          label="Backdrop style"
          value={settings.backdrop}
          onChange={(backdrop) => onSettings({ backdrop })}
          options={[
            { value: 'burst', label: 'Burst' },
            { value: 'glow', label: 'Glow' },
            { value: 'split', label: 'Split' },
            { value: 'fade', label: 'Fade' },
            ...(state.backdropPhoto ? [{ value: 'photo' as const, label: 'Photo' }] : []),
          ]}
        />
        <FilePick compact label="Use your own photo" onFile={loadBackdrop} />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </Section>
    </aside>
  );
}
