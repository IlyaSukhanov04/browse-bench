import { useState } from 'react';
import { Segmented, Toggle } from '../components/ui';
import { summarise } from '../core/scroll';
import type { Result, StressTest } from './useStressTest';

const seconds = (s: number) => `${s.toFixed(2)}s`;

function verdict(result: Result): { headline: string; detail: string } {
  const shown = `It was on screen for ${seconds(result.exposure)}.`;
  switch (result.verdict) {
    case 'caught':
      return { headline: `Caught it in ${seconds(result.reaction!)}`, detail: shown };
    case 'late':
      return { headline: 'Too late', detail: `Your card had already scrolled off. ${shown}` };
    case 'early':
      return { headline: 'Too early', detail: 'Your card had not appeared yet, so another one caught your eye.' };
    case 'missed':
      return { headline: 'Scrolled right past it', detail: shown };
  }
}

export function StressBar({ test }: { test: StressTest }) {
  const { phase, result, attempts, speed, setSpeed, start, reset, tap, clear, progressRef } = test;
  const [blind, setBlind] = useState(true);
  const busy = phase === 'ready' || phase === 'running';
  const summary = summarise(attempts);

  let headline = 'Does it stop the scroll?';
  let detail = 'Your card hides somewhere down the feed. Press Space or tap it the moment you see it.';
  if (phase === 'ready') {
    headline = 'Get ready';
    detail = 'Watch the feed. Press Space or tap it when you see your card.';
  } else if (phase === 'running') {
    headline = 'Did your eye catch it?';
    detail = 'Press Space or tap the feed when you see your card.';
  } else if (result) {
    ({ headline, detail } = verdict(result));
  }

  const percent = (t: number) => `${(Math.min(t, result!.total) / result!.total) * 100}%`;

  return (
    <section className="stress" aria-label="Scroll stress test">
      <div className="stress-controls">
        {phase === 'running' ? (
          <button className="button button-main" onClick={tap}>
            I saw it
          </button>
        ) : (
          <button className="button button-main" disabled={busy} onClick={() => start(blind)}>
            {phase === 'done' ? 'Scroll again' : 'Start scrolling'}
          </button>
        )}
        <Segmented
          label="Scroll speed"
          value={speed}
          disabled={busy}
          onChange={setSpeed}
          options={[
            { value: 'slow', label: 'Slow' },
            { value: 'medium', label: 'Medium' },
            { value: 'fast', label: 'Fast' },
          ]}
        />
        <Toggle label="Hide marker" checked={blind} disabled={busy} onChange={setBlind} />
      </div>

      <div className="stress-status">
        <p role="status">
          <strong data-verdict={phase === 'done' ? result?.verdict : undefined}>{headline}</strong> {detail}
        </p>
        <div className="track" aria-hidden="true">
          {busy && <div className="track-progress" ref={progressRef} />}
          {phase === 'done' && result && (
            <>
              <div
                className="track-window"
                style={{ left: percent(result.window.enter), right: `calc(100% - ${percent(result.window.leave)})` }}
              />
              {result.tap !== null && <div className="track-tap" style={{ left: percent(result.tap) }} />}
            </>
          )}
        </div>
      </div>

      <div className="stress-score">
        {summary.runs > 0 ? (
          <>
            <p>
              <strong>
                {summary.caught} of {summary.runs}
              </strong>{' '}
              caught
            </p>
            <p className="note">{summary.reaction === null ? 'No catches yet' : `Median ${seconds(summary.reaction)}`}</p>
          </>
        ) : (
          <p className="note">No runs yet</p>
        )}
        <p>
          {phase === 'done' && (
            <button className="link" onClick={reset}>
              Back to browsing
            </button>
          )}
          {phase !== 'done' && summary.runs > 0 && !busy && (
            <button className="link" onClick={clear}>
              Clear runs
            </button>
          )}
        </p>
      </div>
    </section>
  );
}
