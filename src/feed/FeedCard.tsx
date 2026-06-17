import { memo, type ReactNode } from 'react';
import type { CardBox, Surface } from '../core/layout';

export interface CardView {
  image: string;
  /** Where the crop sits along whichever axis is cut, 0..1. */
  focus: number;
  title: string;
  channel: string;
  avatar: string;
  views: string;
  age: string;
  duration: string;
  /** Heatmap drawn over the image. */
  heat: string | null;
}

interface Props {
  box: CardBox;
  view: CardView;
  surface: Surface;
  tested: boolean;
  marked: boolean;
  children?: ReactNode;
}

export const FeedCard = memo(function FeedCard({ box, view, surface, tested, marked, children }: Props) {
  const vertical = surface === 'vertical';
  return (
    <article
      className="card"
      data-surface={surface}
      data-tested={tested || undefined}
      data-marked={(tested && marked) || undefined}
      style={{ transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h }}
    >
      <div className="card-image" style={{ height: box.imageH }}>
        <img src={view.image} alt="" draggable={false} style={{ objectPosition: `${view.focus * 100}% ${view.focus * 100}%` }} />
        {view.heat && <img className="heat" src={view.heat} alt="" draggable={false} />}
        {children}
        {vertical ? (
          <span className="card-plays">
            <svg viewBox="0 0 10 10" aria-hidden="true">
              <path d="M2 1l7 4-7 4z" fill="currentColor" />
            </svg>
            {view.views}
          </span>
        ) : (
          <span className="card-time">{view.duration}</span>
        )}
      </div>
      {!vertical && (
        <div className="card-meta">
          {surface === 'home' && <img className="card-avatar" src={view.avatar} alt="" draggable={false} />}
          <div>
            <h3>{view.title}</h3>
            <p>{view.channel}</p>
            {surface === 'home' && (
              <p>
                {view.views} views · {view.age}
              </p>
            )}
          </div>
        </div>
      )}
    </article>
  );
});
