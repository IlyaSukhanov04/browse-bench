import { toHex, type RGB } from '../core/color';

interface Props {
  label: string;
  colors: readonly RGB[];
  /** Null is the automatic choice. */
  value: RGB | null;
  onChange: (color: RGB | null) => void;
}

export function SwatchPicker({ label, colors, value, onChange }: Props) {
  const current = value && toHex(value);
  const unique = [...new Set(colors.map(toHex))];
  return (
    <div className="swatch-field" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="swatches">
        <button className="swatch-auto" aria-pressed={current === null} onClick={() => onChange(null)}>
          Auto
        </button>
        {unique.map((hex) => (
          <button
            key={hex}
            className="swatch"
            style={{ background: hex }}
            aria-label={hex}
            aria-pressed={current === hex}
            onClick={() => onChange(colors.find((c) => toHex(c) === hex)!)}
          />
        ))}
      </div>
    </div>
  );
}
