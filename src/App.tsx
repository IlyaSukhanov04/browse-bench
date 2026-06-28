import { useEffect, useState } from 'react';
import { Segmented } from './components/ui';
import { cardFromSample, type TestCard } from './feed/card';
import { FeedMode } from './feed/FeedMode';
import { artwork, firstSample, loadHeadlineFonts } from './lib/artwork';
import { RemixMode } from './remix/RemixMode';
import { initialRemix, type RemixState } from './remix/state';

type Mode = 'feed' | 'remix';

export function App() {
  // Both live up here so switching modes keeps your work.
  const [card, setCard] = useState<TestCard | null>(null);
  const [remix, setRemix] = useState<RemixState | null>(null);
  const [mode, setMode] = useState<Mode>('feed');

  useEffect(() => {
    // Paint with a fallback font rather than not at all if the web font fails.
    loadHeadlineFonts().finally(() => {
      setCard(cardFromSample(firstSample));
      setRemix(initialRemix());
    });
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <h1 className="wordmark">browse-bench</h1>
        <Segmented
          label="Mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'feed', label: 'Feed test' },
            { value: 'remix', label: 'Remixer' },
          ]}
        />
        <p className="tagline">Everything stays in this browser tab.</p>
      </header>
      {card && mode === 'feed' && <FeedMode card={card} onCardChange={setCard} />}
      {remix && mode === 'remix' && (
        <RemixMode
          state={remix}
          onChange={(update) => setRemix((s) => s && update(s))}
          onSendToFeed={({ canvas, headline }) => {
            setCard((c) => c && { ...c, wide: artwork(canvas), tall: null, headline, sampleId: null });
            setMode('feed');
          }}
        />
      )}
    </div>
  );
}
