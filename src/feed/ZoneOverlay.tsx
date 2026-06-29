import { project, type Rect } from '../core/geometry';
import type { Zone } from '../core/safeZones';

interface Props {
  zones: readonly Zone[];
  /** Part of the source image that is on show. Zones outside it are left out. */
  visible: Rect;
  labels?: boolean;
}

export function rectStyle(r: Rect) {
  return { left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` };
}

// Dimmed strips go underneath so they never hide the UI zones.
const ORDER = { cropped: 0, covered: 1, keep: 2 };

export function ZoneOverlay({ zones, visible, labels }: Props) {
  const sorted = [...zones].sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
  return (
    <div className="zones" aria-hidden="true">
      {sorted.map((zone, i) => {
        const rect = project(zone.rect, visible);
        return (
          rect && (
            <div key={i} className="zone" data-kind={zone.kind} style={rectStyle(rect)}>
              {labels && zone.kind !== 'cropped' && rect.w > 0.25 && rect.h > 0.15 && <span>{zone.label}</span>}
            </div>
          )
        );
      })}
    </div>
  );
}
