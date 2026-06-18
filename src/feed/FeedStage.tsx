import { useMemo, type RefObject } from 'react';
import type { Rect } from '../core/geometry';
import { SHELF_TITLE_H, SHELVES, type Device, type FeedLayout, type FeedSequence, type Surface } from '../core/layout';
import type { Pixels } from '../core/pixels';
import type { Zone } from '../core/safeZones';
import { NICHE_LABEL, RIVALS } from '../data/rivals';
import { heatUrl, rivalArtwork, rivalAvatar, rivalHeatUrl } from '../lib/artwork';
import { sourceFor, type TestCard } from './card';
import { FeedCard, type CardView } from './FeedCard';
import type { Lenses } from './lenses';
import { ZoneOverlay } from './ZoneOverlay';

export type Theme = 'light' | 'dark';

export const CHROME_H = 52;

interface Props {
  card: TestCard;
  surface: Surface;
  device: Device;
  theme: Theme;
  layout: FeedLayout;
  sequence: FeedSequence;
  width: number;
  height: number;
  marked: boolean;
  lenses: Lenses;
  zones: readonly Zone[];
  /** What the surface shows of the tested image, and those pixels. */
  visible: Rect;
  frame: Pixels;
  scrollRef: RefObject<HTMLDivElement | null>;
  /** Set while a run is on, to catch taps on the feed. */
  onTap?: () => void;
}

const rivalViews = new Map<string, CardView>();

/** Cached so cards keep the same props and skip re-rendering while a lens or title changes. */
function rivalView(index: number, vertical: boolean, map: Lenses['map']): CardView {
  const key = `${index}/${vertical}/${map}`;
  let view = rivalViews.get(key);
  if (!view) {
    const { title, channel, views, age, duration } = RIVALS[index];
    view = {
      title,
      channel,
      views,
      age,
      duration,
      image: rivalArtwork(index, vertical).url,
      avatar: rivalAvatar(index),
      focus: 0.5,
      heat: map === 'off' ? null : rivalHeatUrl(index, vertical, map),
    };
    rivalViews.set(key, view);
  }
  return view;
}

function testedView(card: TestCard, vertical: boolean, heat: string | null): CardView {
  return {
    image: sourceFor(card, vertical).url,
    focus: card.focus,
    title: card.title || 'Untitled video',
    channel: card.channel || 'Your channel',
    avatar: card.avatar,
    views: '1.1K',
    age: '2 hours ago',
    duration: '12:34',
    heat,
  };
}

export function FeedStage(props: Props) {
  const { card, surface, device, theme, layout, sequence, width, height, marked, scrollRef } = props;
  const { lenses, zones, visible, frame, onTap } = props;
  const vertical = surface === 'vertical';
  const heat = useMemo(() => (lenses.map === 'off' ? null : heatUrl(frame, lenses.map)), [frame, lenses.map]);
  const shelfNames = [`More in ${NICHE_LABEL[card.niche]}`, 'Popular this week', 'New for you'];

  return (
    <div className="feed" data-theme={theme} data-device={device} style={{ width, height }}>
      <div className="feed-chrome" aria-hidden="true">
        <svg viewBox="0 0 20 20" width="20" height="20">
          <path d="M2 5h16M2 10h16M2 15h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span className="feed-search">{vertical ? 'Reels' : surface === 'row' ? 'Browse' : 'Search'}</span>
        <img src={card.avatar} alt="" />
      </div>
      <div
        className="feed-scroll"
        ref={scrollRef}
        tabIndex={0}
        role="region"
        aria-label="Simulated feed"
        data-running={onTap ? true : undefined}
        onPointerDown={onTap}
        style={lenses.squint > 0 ? { filter: `blur(${lenses.squint}px)` } : undefined}
      >
        <div className="feed-content" style={{ width: layout.width, height: layout.height }}>
          {surface === 'row' &&
            shelfNames.slice(0, SHELVES).map((name, i) => {
              const first = layout.boxes[i * layout.columns];
              return (
                first && (
                  <div key={name} className="shelf-title" style={{ top: first.y - SHELF_TITLE_H, height: SHELF_TITLE_H }}>
                    <span>{name}</span>
                  </div>
                )
              );
            })}
          {layout.boxes.map((box) => {
            const rival = sequence[box.slot];
            const tested = rival === null || rival === undefined;
            return (
              <FeedCard
                key={box.slot}
                box={box}
                surface={surface}
                tested={tested}
                marked={marked}
                view={tested ? testedView(card, vertical, heat) : rivalView(rival, vertical, lenses.map)}
              >
                {tested && zones.length > 0 && <ZoneOverlay zones={zones} visible={visible} />}
              </FeedCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}
