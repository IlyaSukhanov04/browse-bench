import { useEffect, useState } from 'react';
import { Segmented } from './components/ui';
import { cardFromSample, type TestCard } from './feed/card';
import { FeedMode } from './feed/FeedMode';
import { firstSample, loadHeadlineFonts } from './lib/artwork';

type Mode = 'feed' | 'remix';

export function App() {
  const [card, setCard] = useState<TestCard | null>(null);
  const [mode, setMode] = useState<Mode>('feed');

  useEffect(() => {
    // Paint with a fallback font rather than not at all if the web font fails.
    loadHeadlineFonts().finally(() => setCard(cardFromSample(firstSample)));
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
    </div>
  );
}
