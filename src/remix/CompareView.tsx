import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import {
  clampView,
  dividerInImage,
  fitZoom,
  imageBox,
  panBy,
  zoomAt,
  type Size,
  type View,
} from '../core/compare';
import { clamp } from '../core/pixels';
import { useElementSize } from '../lib/useElementSize';

export interface CompareSide {
  label: string;
  canvas: HTMLCanvasElement;
}

/** Both sides are laid out as if they had this many pixels, so 100% means the same for each. */
export const FRAME: Size = { width: 1280, height: 720 };

function Mirror({ source }: { source: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    if (el.width !== source.width) el.width = source.width;
    if (el.height !== source.height) el.height = source.height;
    el.getContext('2d')!.drawImage(source, 0, 0);
  }, [source]);
  return <canvas ref={ref} />;
}

export function CompareView({ left, right }: { left: CompareSide; right: CompareSide }) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useElementSize(ref);
  const stage: Size = { width: Math.max(1, size.width), height: Math.max(1, size.height) };
  const fit = fitZoom(stage, FRAME);
  /** Null follows the stage size. */
  const [picked, setPicked] = useState<View | null>(null);
  const resolve = (v: View | null) => clampView(v ?? { zoom: fit, cx: 0.5, cy: 0.5 }, stage, FRAME);
  const view = resolve(picked);
  const [divider, setDivider] = useState(0.3);
  const drag = useRef<{ kind: 'divider' | 'pan'; x: number; y: number } | null>(null);

  // React attaches wheel handlers as passive, which cannot stop the page from scrolling.
  const latest = useRef({ resolve, stage });
  latest.current = { resolve, stage };
  useEffect(() => {
    const el = ref.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { resolve: current, stage: s } = latest.current;
      const rect = el.getBoundingClientRect();
      const point = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      setPicked((picked) => {
        const v = current(picked);
        const next = Math.max(fitZoom(s, FRAME), v.zoom * Math.exp(-e.deltaY * 0.0015));
        return zoomAt(v, s, FRAME, point, next);
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const box = imageBox(view, stage, FRAME);
  const split = dividerInImage(divider, stage, box);
  const canPan = view.zoom > fit * 1.001;

  function begin(e: PointerEvent, kind: 'divider' | 'pan') {
    e.stopPropagation();
    ref.current!.setPointerCapture(e.pointerId);
    drag.current = { kind, x: e.clientX, y: e.clientY };
  }

  function move(e: PointerEvent) {
    const d = drag.current;
    if (!d) return;
    if (d.kind === 'pan') {
      const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
      // Several moves can arrive before a render, so build on the queued view, not the drawn one.
      setPicked((v) => panBy(resolve(v), stage, FRAME, dx, dy));
      drag.current = { ...d, x: e.clientX, y: e.clientY };
    } else {
      const rect = ref.current!.getBoundingClientRect();
      setDivider(clamp((e.clientX - rect.left) / rect.width, 0, 1));
    }
  }

  const place = { left: box.x, top: box.y, width: box.w, height: box.h };
  const preset = (zoom: number) => setPicked({ ...view, zoom });
  const at = (zoom: number) => Math.abs(view.zoom - zoom) < 0.005;

  return (
    <div className="compare">
      <div
        ref={ref}
        className="compare-stage"
        data-pan={canPan || undefined}
        onPointerDown={(e) => begin(e, canPan ? 'pan' : 'divider')}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <div className="compare-side" style={place}>
          <Mirror source={left.canvas} />
        </div>
        <div className="compare-side" style={{ ...place, clipPath: `inset(0 0 0 ${split * 100}%)` }}>
          <Mirror source={right.canvas} />
        </div>
        <span className="compare-label" data-side="left">
          {left.label}
        </span>
        <span className="compare-label" data-side="right">
          {right.label}
        </span>
        <div
          className="divider"
          style={{ left: `${divider * 100}%` }}
          role="slider"
          tabIndex={0}
          aria-label={`Divider between ${left.label} and ${right.label}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(divider * 100)}
          onPointerDown={(e) => begin(e, 'divider')}
          onKeyDown={(e) => {
            const step = e.key === 'ArrowLeft' ? -0.02 : e.key === 'ArrowRight' ? 0.02 : 0;
            if (step) {
              e.preventDefault();
              setDivider(clamp(divider + step, 0, 1));
            }
          }}
        >
          <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
            <path d="M11 9l-5 5 5 5M17 9l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.4" />
          </svg>
        </div>
      </div>
      <div className="zoom-bar">
        <button className="button" aria-pressed={!picked} onClick={() => setPicked(null)}>
          Fit
        </button>
        <button className="button" aria-pressed={at(1)} onClick={() => preset(1)}>
          100%
        </button>
        <button className="button" aria-pressed={at(2)} onClick={() => preset(2)}>
          200%
        </button>
        <span className="note">
          {Math.round(view.zoom * 100)}% · {canPan ? 'drag to pan, scroll to zoom' : 'drag to compare, scroll to zoom'}
        </span>
      </div>
    </div>
  );
}
