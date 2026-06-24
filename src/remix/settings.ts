import type { RGB } from '../core/color';
import type { KeyOptions } from '../core/keying';
import type { BackdropStyle, Placement } from '../core/remix';

export type HeadlineFont = 'condensed' | 'wide';
export type HeadlineStyle = 'outline' | 'plate' | 'plain';

export interface HeadlineSettings {
  text: string;
  font: HeadlineFont;
  style: HeadlineStyle;
  /** Letter height as a share of the frame height. */
  size: number;
  /** Centre of the block, 0..1 of the frame. */
  x: number;
  y: number;
  /** Degrees. */
  tilt: number;
  /** Null picks a colour that reads well on the backdrop. */
  color: RGB | null;
  behind: boolean;
}

export interface RemixSettings {
  /**
   * `auto` clears every match on a coloured screen but only the outside on a plain wall.
   * `off` keeps the picture as it is.
   */
  cutout: 'auto' | 'off' | KeyOptions['reach'];
  /** Null uses the colour found around the border. */
  keyColor: RGB | null;
  tolerance: number;
  softness: number;
  feather: number;
  despill: number;
  backdrop: BackdropStyle | 'photo';
  placement: Placement;
  /** 0..1 */
  harmonize: number;
  shadow: number;
  rim: number;
  /** Null uses the reference's accent. */
  rimColor: RGB | null;
  sharpness: number;
  headline: HeadlineSettings;
}

export const START: RemixSettings = {
  cutout: 'auto',
  keyColor: null,
  tolerance: 34,
  softness: 14,
  feather: 3,
  despill: 0.8,
  backdrop: 'burst',
  placement: { x: 0.3, y: 1, scale: 0.94, flip: false },
  harmonize: 0,
  shadow: 0.35,
  rim: 0,
  rimColor: null,
  sharpness: 0,
  headline: {
    text: 'One\ntake',
    font: 'condensed',
    style: 'outline',
    size: 0.3,
    x: 0.75,
    y: 0.42,
    tilt: -4,
    color: null,
    behind: false,
  },
};

/** Everything the one-click match sets. Placement and wording are left as they are. */
export function matchReference(settings: RemixSettings): RemixSettings {
  return {
    ...settings,
    harmonize: 0.5,
    shadow: 0.55,
    rim: 0.6,
    rimColor: null,
    sharpness: 0.5,
    headline: { ...settings.headline, color: null },
  };
}
