import { useRef, useState, type PointerEvent } from 'react';
import { FULL, type Rect } from '../core/geometry';
import { clamp } from '../core/pixels';
import type { Zone } from '../core/safeZones';
import type { Artwork } from '../lib/artwork';
import { rectStyle, ZoneOverlay } from './ZoneOverlay';

interface Props {
  source: Artwork;
  zones: readonly Zone[];
  text: Rect | null;
  onTextChange: (rect: Rect) => void;
}

/** The whole source image with its zones. Drag on it to say where the headline is. */
export function Inspector({ source, zones, text, onTextChange }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [draft, setDraft] = useState<Rect | null>(null);

  function point(e: PointerEvent) {
    const box = ref.current!.getBoundingClientRect();
    return {
      x: clamp((e.clientX - box.left) / box.width, 0, 1),
      y: clamp((e.clientY - box.top) / box.height, 0, 1),
    };
  }

  function stop() {
    setStart(null);
    setDraft(null);
  }

  const shown = draft ?? text;
  return (
    <div
      ref={ref}
      className="inspector"
      style={{ aspectRatio: source.aspect }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setStart(point(e));
      }}
      onPointerMove={(e) => {
        if (!start) return;
        const now = point(e);
        setDraft({
          x: Math.min(start.x, now.x),
          y: Math.min(start.y, now.y),
          w: Math.abs(now.x - start.x),
          h: Math.abs(now.y - start.y),
        });
      }}
      onPointerUp={() => {
        // Ignore a plain click, which would leave a box too small to measure.
        if (draft && draft.w > 0.04 && draft.h > 0.04) onTextChange(draft);
        stop();
      }}
      onPointerCancel={stop}
    >
      <img src={source.url} alt="Your thumbnail, uncropped" draggable={false} />
      <ZoneOverlay zones={zones} visible={FULL} labels />
      {shown && <div className="text-box" style={rectStyle(shown)} aria-hidden="true" />}
    </div>
  );
}
