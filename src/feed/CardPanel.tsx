import { useState } from 'react';
import { FilePick, Section, Slider } from '../components/ui';
import { NICHE_LABEL, NICHES, type Niche } from '../data/rivals';
import { SAMPLES } from '../data/samples';
import { artwork, sampleArtwork } from '../lib/artwork';
import { decodeImage } from '../lib/canvas';
import { cardFromSample, type TestCard } from './card';

interface Props {
  card: TestCard;
  onChange: (card: TestCard) => void;
}

export function CardPanel({ card, onChange }: Props) {
  const [error, setError] = useState<string | null>(null);

  async function load(file: File, apply: (canvas: HTMLCanvasElement) => Partial<TestCard>, maxSide?: number) {
    try {
      const canvas = await decodeImage(file, maxSide);
      setError(null);
      onChange({ ...card, ...apply(canvas) });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That image could not be loaded.');
    }
  }

  return (
    <aside className="panel" aria-label="Your card">
      <Section title="Your thumbnail">
        <FilePick
          label="Upload thumbnail"
          hint="16:9 works best. Drop a file here."
          onFile={(f) => load(f, (c) => ({ wide: artwork(c), tall: null, headline: null, sampleId: null }))}
        />
        <FilePick
          compact
          label={card.tall && !card.sampleId ? 'Replace vertical cover' : 'Add a vertical cover (optional)'}
          onFile={(f) => load(f, (c) => ({ tall: artwork(c), sampleId: null }))}
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {!card.tall && (
          <Slider
            label="Vertical crop position"
            value={card.focus}
            min={0}
            max={1}
            step={0.01}
            format={(v) => `${Math.round(v * 100)}%`}
            onChange={(focus) => onChange({ ...card, focus })}
          />
        )}
        <p className="note">Or start from a sample:</p>
        <div className="samples">
          {SAMPLES.map((sample) => (
            <button
              key={sample.id}
              className="sample"
              aria-pressed={card.sampleId === sample.id}
              title={sample.note}
              onClick={() => onChange(cardFromSample(sample))}
            >
              <img src={sampleArtwork(sample).wide.url} alt="" />
              <span>{sample.name}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Details">
        <label className="field">
          <span>Title</span>
          <textarea
            rows={2}
            maxLength={100}
            value={card.title}
            onChange={(e) => onChange({ ...card, title: e.target.value })}
          />
        </label>
        <label className="field">
          <span>Channel name</span>
          <input maxLength={40} value={card.channel} onChange={(e) => onChange({ ...card, channel: e.target.value })} />
        </label>
        <div className="avatar-row">
          <img src={card.avatar} alt="Channel picture" />
          <FilePick compact label="Change channel picture" onFile={(f) => load(f, (c) => ({ avatar: artwork(c).url }), 192)} />
        </div>
      </Section>
      <Section title="Competition">
        <label className="field">
          <span>Niche</span>
          <select value={card.niche} onChange={(e) => onChange({ ...card, niche: e.target.value as Niche })}>
            {NICHES.map((n) => (
              <option key={n} value={n}>
                {NICHE_LABEL[n]}
              </option>
            ))}
          </select>
        </label>
        <p className="note">About 60% of the feed comes from this niche. The rest is mixed in, like a real home feed.</p>
      </Section>
    </aside>
  );
}
