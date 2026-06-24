import { useMemo } from 'react';
import { coverCrop, RATIO } from '../core/safeZones';
import { readPixels, toCanvas } from '../lib/canvas';
import type { Artwork } from '../lib/artwork';
import { CompareView, FRAME } from './CompareView';
import type { RemixSettings } from './settings';
import { SourcePanel } from './SourcePanel';
import type { RemixState, SideId } from './state';
import { StylePanel } from './StylePanel';
import { useRemix } from './useRemix';
import './remix.css';

/** Fill a 16:9 frame with an image of any shape, the way the platform would. */
function framed(art: Artwork): HTMLCanvasElement {
  return toCanvas(readPixels(art.canvas, FRAME.width, FRAME.height, coverCrop(art.aspect, RATIO.wide)));
}

const SIDE_LABEL: Record<SideId, string> = {
  photo: 'Original photo',
  reference: 'Reference',
  remix: 'Remix',
};

interface Props {
  state: RemixState;
  onChange: (update: (state: RemixState) => RemixState) => void;
}

export function RemixMode({ state, onChange }: Props) {
  const remix = useRemix(state);
  const photo = useMemo(() => framed(state.subject.art), [state.subject.art]);
  const reference = useMemo(() => framed(state.reference.art), [state.reference.art]);

  const patch = (p: Partial<RemixState>) => onChange((s) => ({ ...s, ...p }));
  const patchSettings = (p: Partial<RemixSettings>) =>
    onChange((s) => ({ ...s, settings: { ...s.settings, ...p } }));

  const canvases: Record<SideId, HTMLCanvasElement | null> = { photo, reference, remix: remix.frame };
  const side = (id: SideId) => {
    const canvas = canvases[id];
    return canvas ? { label: SIDE_LABEL[id], canvas } : { label: SIDE_LABEL.photo, canvas: photo };
  };

  const picker = (label: string, value: SideId, apply: (id: SideId) => void) => (
    <label className="side-pick">
      <span>{label}</span>
      <select value={value} onChange={(e) => apply(e.target.value as SideId)}>
        {(Object.keys(canvases) as SideId[]).map((id) => (
          <option key={id} value={id}>
            {SIDE_LABEL[id]}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <main className="bench">
      <SourcePanel state={state} remix={remix} onChange={patch} onSettings={patchSettings} />
      <div className="centre">
        <div className="toolbar">
          {picker('Compare', state.left, (left) => patch({ left }))}
          {picker('with', state.right, (right) => patch({ right }))}
        </div>
        <CompareView left={side(state.left)} right={side(state.right)} />
      </div>
      <StylePanel state={state} remix={remix} onChange={patch} onSettings={patchSettings} />
    </main>
  );
}
