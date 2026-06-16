import { type RefObject } from 'react';
import { SHELF_TITLE_H, SHELVES, type Device, type FeedLayout, type FeedSequence, type Surface } from '../core/layout';
import { NICHE_LABEL, RIVALS } from '../data/rivals';
import { rivalArtwork, rivalAvatar } from '../lib/artwork';
import { sourceFor, type TestCard } from './card';
import { FeedCard, type CardView } from './FeedCard';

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
  scrollRef: RefObject<HTMLDivElement | null>;
}

function rivalView(index: number, vertical: boolean): CardView {
  const r = RIVALS[index];
  return { ...r, image: rivalArtwork(index, vertical).url, avatar: rivalAvatar(index), focus: 0.5 };
}

function testedView(card: TestCard, vertical: boolean): CardView {
  return {
    image: sourceFor(card, vertical).url,
    focus: card.focus,
    title: card.title || 'Untitled video',
    channel: card.channel || 'Your channel',
    avatar: card.avatar,
    views: '1.1K',
    age: '2 hours ago',
    duration: '12:34',
  };
}

export function FeedStage(props: Props) {
  const { card, surface, device, theme, layout, sequence, width, height, marked, scrollRef } = props;
  const vertical = surface === 'vertical';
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
      <div className="feed-scroll" ref={scrollRef} tabIndex={0} role="region" aria-label="Simulated feed">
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
                view={tested ? testedView(card, vertical) : rivalView(rival, vertical)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
