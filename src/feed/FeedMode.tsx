import { useMemo, useRef, useState } from 'react';
import { Segmented, Toggle } from '../components/ui';
import type { Rect } from '../core/geometry';
import { buildSequence, layoutFeed, type Device, type Surface } from '../core/layout';
import { zonesFor } from '../core/safeZones';
import { RIVALS } from '../data/rivals';
import { useElementSize } from '../lib/useElementSize';
import { sourceFor, type TestCard } from './card';
import { CardPanel } from './CardPanel';
import { DiagnosticsPanel } from './DiagnosticsPanel';
import { CHROME_H, FeedStage, type Theme } from './FeedStage';
import { NO_LENSES, OVERLAY_IDS, type Lenses } from './lenses';
import { useReadings } from './useReadings';
import './feed.css';

const CARD_COUNT: Record<Surface, number> = { home: 40, vertical: 63, row: 42 };

/** Where the tested card sits while you look around: near the top, with cards on every side. */
function restingSlot(surface: Surface, device: Device, columns: number): number {
  if (surface === 'home' && device === 'mobile') return 1;
  return columns + 1;
}

interface Props {
  card: TestCard;
  onCardChange: (card: TestCard) => void;
}

export function FeedMode({ card, onCardChange }: Props) {
  const [surface, setSurface] = useState<Surface>('home');
  const [device, setDevice] = useState<Device>('desktop');
  const [theme, setTheme] = useState<Theme>('dark');
  const [marked, setMarked] = useState(true);

  const [lenses, setLenses] = useState<Lenses>(NO_LENSES);
  const [drawnText, setDrawnText] = useState<{ source: unknown; rect: Rect } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stage = useElementSize(stageRef);
  const width = device === 'mobile' ? Math.min(390, stage.width) : stage.width;
  const height = device === 'mobile' ? Math.min(800, stage.height) : stage.height;

  const count = CARD_COUNT[surface];
  const layout = useMemo(() => layoutFeed(surface, device, Math.max(width, 280), count), [surface, device, width, count]);
  const targetSlot = restingSlot(surface, device, layout.columns);

  const sequence = useMemo(() => {
    const all = RIVALS.map((_, i) => i);
    return buildSequence({
      count,
      targetSlot,
      seed: 7,
      niche: all.filter((i) => RIVALS[i].niche === card.niche),
      others: all.filter((i) => RIVALS[i].niche !== card.niche),
    });
  }, [count, targetSlot, card.niche]);

  const vertical = surface === 'vertical';
  const source = sourceFor(card, vertical);
  // A hand-drawn box only applies to the image it was drawn on.
  const manualText = drawnText?.source === source ? drawnText.rect : null;
  const readings = useReadings({
    card,
    vertical,
    layout,
    sequence,
    slot: targetSlot,
    manualText,
    squintPx: lenses.squint,
  });
  const zones = useMemo(
    () => OVERLAY_IDS.filter((id) => lenses.overlays[id]).flatMap((id) => zonesFor(id, source.aspect, card.focus)),
    [lenses.overlays, source, card.focus],
  );

  return (
    <main className="bench">
      <CardPanel card={card} onChange={onCardChange} />
      <div className="centre">
        <div className="toolbar">
          <Segmented
            label="Surface"
            value={surface}
            onChange={setSurface}
            options={[
              { value: 'home', label: 'YouTube Home' },
              { value: 'vertical', label: 'Shorts / Reels 3:4' },
              { value: 'row', label: 'Browse row' },
            ]}
          />
          <Segmented
            label="Device"
            value={device}
            onChange={setDevice}
            options={[
              { value: 'desktop', label: 'Desktop' },
              { value: 'mobile', label: 'Mobile' },
            ]}
          />
          <Segmented
            label="Theme"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          <Toggle label="Mark my card" checked={marked} onChange={setMarked} />
        </div>
        <div className="stage" ref={stageRef}>
          {stage.width > 0 && (
            <FeedStage
              {...{ card, surface, device, theme, layout, sequence, width, height, marked, scrollRef, lenses, zones }}
              visible={readings.visible}
              frame={readings.frame}
              height={Math.max(height, CHROME_H * 4)}
            />
          )}
        </div>
      </div>
      <DiagnosticsPanel
        source={source}
        zones={zones}
        lenses={lenses}
        readings={readings}
        manualText={manualText}
        onLensesChange={setLenses}
        onTextChange={(rect) => setDrawnText(rect && { source, rect })}
      />
    </main>
  );
}
