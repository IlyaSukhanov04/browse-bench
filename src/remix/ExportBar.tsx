import { useState } from 'react';
import { Segmented } from '../components/ui';
import { saveCanvas, type ExportFormat } from '../lib/canvas';
import type { Rendered } from './useRemix';

interface Props {
  render: (width: number) => Rendered;
  onSave: (slot: 'a' | 'b') => void;
  onSendToFeed: () => void;
}

/** YouTube rejects thumbnails over 2 MB. */
const UPLOAD_LIMIT = 2 * 1024 * 1024;

export function ExportBar({ render, onSave, onSendToFeed }: Props) {
  const [format, setFormat] = useState<ExportFormat>('png');
  const [size, setSize] = useState<'1280' | '1920'>('1280');
  const [status, setStatus] = useState<string | null>(null);

  async function download() {
    const { canvas } = render(Number(size));
    try {
      const name = `remix-${canvas.width}x${canvas.height}.${format}`;
      const bytes = await saveCanvas(canvas, name, format);
      const weight = bytes < 1e6 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
      setStatus(
        bytes > UPLOAD_LIMIT ? `Saved, but ${weight} is over YouTube’s 2 MB limit. Try JPG.` : `Saved ${name}, ${weight}`,
      );
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'The image could not be saved.');
    }
  }

  return (
    <section className="export" aria-label="Save and export">
      <div className="export-group">
        <button className="button" onClick={() => onSave('a')}>
          Save as A
        </button>
        <button className="button" onClick={() => onSave('b')}>
          Save as B
        </button>
        <button className="button" onClick={onSendToFeed}>
          Test in feed
        </button>
      </div>
      <p className="note" role="status">
        {status}
      </p>
      <div className="export-group">
        <Segmented
          label="File type"
          value={format}
          onChange={setFormat}
          options={[
            { value: 'png', label: 'PNG' },
            { value: 'jpg', label: 'JPG' },
          ]}
        />
        <Segmented
          label="Export size"
          value={size}
          onChange={setSize}
          options={[
            { value: '1280', label: '720p' },
            { value: '1920', label: '1080p' },
          ]}
        />
        <button className="button button-main" onClick={download}>
          Export
        </button>
      </div>
    </section>
  );
}
