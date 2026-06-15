import { useEffect, useState } from 'react';
import { Segmented } from './components/ui';
import { firstSample, loadHeadlineFonts, sampleArtwork } from './lib/artwork';

type Mode = 'feed' | 'remix';

export function App() {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>('feed');

  useEffect(() => {
    // Paint with a fallback font rather than not at all if the web font fails.
    loadHeadlineFonts().finally(() => setReady(true));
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
      {ready && <img src={sampleArtwork(firstSample).wide.url} alt={firstSample.title} />}
    </div>
  );
}
