<p align="center">
  <img src="docs/banner.svg" alt="browse-bench: see if your thumbnail stops the scroll" width="100%" />
</p>

<h1 align="center">browse-bench</h1>

<p align="center">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-ffd21f?labelColor=242628" /></a>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?logo=react&labelColor=242628" />
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&labelColor=242628" />
  <img alt="HTML5 Canvas" src="https://img.shields.io/badge/HTML5-Canvas-e34f26?logo=html5&labelColor=242628" />
</p>

![browse-bench demo](docs/demo.gif)

A thumbnail that looks great in your editor can vanish in a feed. browse-bench puts it between competing cards, scrolls the feed at thumb speed, and asks you to spot it. If you can't, the Remixer helps you rework it using the palette and lighting of a thumbnail that already works.

It runs entirely in your browser. Your images are never uploaded.

## Features

**Feed test**

- Three surfaces: YouTube Home grid, Shorts / Reels 3:4 grid, and a browse row
- Desktop and mobile sizes, light and dark themes
- 36 competitor cards across six niches, plus four sample thumbnails, so it works before you upload anything
- A scroll test at three speeds that hides your card, times your reaction, and keeps score
- Lenses for squint blur, luminance, local contrast and safe zones

**Remixer**

- Background removal for coloured screens and plain walls, with feathering and colour spill removal
- Palette and contrast taken from a reference thumbnail, with one click to match its colour and lighting
- Headline with outline, plate or plain lettering, in front of or behind the subject
- Rim light, drop shadow, sharpness and four generated backdrops, or your own photo
- Draggable split divider with fit, 100% and 200% zoom
- PNG or JPG export at 720p or 1080p

## Quick start

Needs Node 22.12 or newer.

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`. Paths are relative, so it works from any folder, including a GitHub Pages project URL. To publish it there, set Pages to "GitHub Actions" in the repository settings and run the **Deploy to GitHub Pages** workflow.

## Workflow

1. **Load your card.** Upload a thumbnail, then set the title, channel and niche. Add a separate vertical cover if you have one. Otherwise the 3:4 grid crops your wide image, and you choose where.
2. **Look at it in place.** Switch surface, device and theme. The yellow crop marks show your card.
3. **Run the scroll test.** Your card moves to a random spot and the marks disappear. Press Space or tap the feed when you see it. The bar then shows when it was on screen and when you reacted.
4. **Check the lenses and readings.** Turn up the blur, switch on a heatmap, and see what the timestamp or a crop would hide.
5. **Remix it.** Pick a winning reference, drop in your subject, press **Match the reference**, then adjust. Save two versions as A and B and wipe between them.
6. **Send it back.** **Test in feed** puts the remix straight into the feed test.

The Remixer takes only colours and lighting statistics from the reference. It never copies the reference picture into your thumbnail.

## Diagnostic metrics

| Reading | What it measures | Good |
| --- | --- | --- |
| Stand-out score | Half is Lab colour distance to the three closest-looking neighbours. The rest is lightness contrast and colourfulness compared with all neighbours. | 55 or more |
| Headline contrast | WCAG contrast between the lettering and what is directly behind it, taken in tiles so a changing backdrop can't inflate it. | 4.5:1 (AAA, large text) |
| Survives a squint | Share of lightness contrast left after a blur. | 62% or more |
| Light to dark range | Contrast ratio between the 5th and 95th luminance percentiles. | 7:1 or more |
| Headline hidden by | Share of the headline under the timestamp, cut by the 3:4 crop, or lost in the 9:16 Shorts player. | Clear |

These readings help you compare drafts. They don't predict click-through rate, and the "good" thresholds are rules of thumb set against the built-in cards. Only the WCAG levels are a published standard.

Headline detection looks for dense vertical strokes, so faces and patterns can fool it. Drag a box on the preview to set the headline area yourself. Safe zones are approximate, because platforms change their layouts.

## Testing

```bash
npm test
npm run typecheck
```

The image processing in `src/core` has no DOM dependencies, so its tests run in plain Node. They cover contrast and luminance maths, palette extraction, safe-zone geometry, feed layouts, the scroll model, keying, colour matching, compositing and the compare view's zoom and pan. CI runs the tests and the build on every push and pull request.

```
src/core     colour, layout, keying and compositing (pure functions)
src/art      canvas illustrations for the built-in cards
src/feed     feed test
src/remix    Remixer
```

## License

[MIT](LICENSE) © 2026 Ilya Sukhanov
