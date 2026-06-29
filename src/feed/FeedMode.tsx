import { useEffect, useMemo, useRef, useState } from 'react';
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
import { StressBar } from './StressBar';
import { useReadings } from './useReadings';
import { useStressTest } from './useStressTest';
import './feed.css';

/** Long enough that a hidden card always has room to scroll in and out again. */
function cardCount(surface: Surface, device: Device, width: number): number {
  if (surface === 'row') return 54;
  const rows = surface === 'vertical' ? 18 : device === 'mobile' ? 26 : 14;
  return rows * layoutFeed(surface, device, width, 1).columns;
}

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
  const [device, setDevice] = useState<Device>(() => (innerWidth < 700 ? 'mobile' : 'desktop'));
  const [theme, setTheme] = useState<Theme>('dark');
  const [marked, setMarked] = useState(true);

  const [lenses, setLenses] = useState<Lenses>(NO_LENSES);
  const [drawnText, setDrawnText] = useState<{ source: unknown; rect: Rect } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stage = useElementSize(stageRef);
  const width = device === 'mobile' ? Math.min(390, stage.width) : stage.width;
  const height = device === 'mobile' ? Math.min(800, stage.height) : stage.height;

  const layout = useMemo(() => {
    const inner = Math.max(width, 280);
    return layoutFeed(surface, device, inner, cardCount(surface, device, inner));
  }, [surface, device, width]);
  const test = useStressTest({ layout, scrollRef });
  const count = layout.boxes.length;
  const targetSlot = test.run?.slot ?? restingSlot(surface, device, layout.columns);
  const seed = test.run?.seed ?? 7;
  const busy = test.phase === 'ready' || test.phase === 'running';
  const showMark = busy ? !test.run?.blind : test.phase === 'done' || marked;

  // A run belongs to one layout, so changing the layout ends it.
  const { reset } = test;
  useEffect(reset, [layout, reset]);

  const sequence = useMemo(() => {
    const all = RIVALS.map((_, i) => i);
    return buildSequence({
      count,
      targetSlot,
      seed,
      niche: all.filter((i) => RIVALS[i].niche === card.niche),
      others: all.filter((i) => RIVALS[i].niche !== card.niche),
    });
  }, [count, targetSlot, seed, card.niche]);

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
              {...{ card, surface, device, theme, layout, sequence, width, scrollRef, lenses, zones }}
              marked={showMark}
              onTap={test.phase === 'running' ? test.tap : undefined}
              visible={readings.visible}
              frame={readings.frame}
              height={Math.max(height, CHROME_H * 4)}
            />
          )}
        </div>
        <StressBar test={test} />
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
