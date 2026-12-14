# btm12.com

Source for my personal site: a dark CAD-style portfolio where an original, procedurally
generated stealth fighter (the BTM-12) comes apart part by part as you scroll, with each
section of the page pulling off one subsystem.

**Live site:** [btm12.com](https://btm12.com)

## How it works

- **Content** lives in one file, [`src/data/site.ts`](src/data/site.ts). A small Vite plugin
  ([`src/build/render.ts`](src/build/render.ts)) renders it into static HTML at build time, so
  the page is complete and crawlable before any JavaScript runs.
- **The jet** is built from lofted cross-sections in [`src/jet/geometry.ts`](src/jet/geometry.ts).
  No model files are downloaded. Part numbers, specs, and the per-section teardown keyframes
  are in [`src/jet/parts.ts`](src/jet/parts.ts).
- **The renderer** ([`src/scene/stage.ts`](src/scene/stage.ts)) draws dark faceted fills with
  cyan edge lines, and renders only when something changes. Its other pieces:
  - [`src/scroll/driver.ts`](src/scroll/driver.ts) maps scroll position to the teardown stage.
  - [`src/hud/hud.ts`](src/hud/hud.ts) draws the leader line from the item you're reading to its part.
  - Hovering a part opens an inspect callout.
- **Motion control:** the animation runs by default. A **Disable animation** button at the bottom
  of the jet pane swaps in a static exploded drawing, and the choice is remembered. You can also
  start static by adding `?static` to the URL. Browsers without WebGL always get the static drawing.
  [`scripts/gen-fallback.ts`](scripts/gen-fallback.ts) generates that SVG at build time from the
  same geometry, using hidden-line removal.

## Tech stack

Vite, TypeScript, and three.js. It deploys to GitHub Pages through GitHub Actions
([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)) on every push to `main`.
JavaScript totals about 150 KB gzipped, almost all of it the lazily loaded three.js chunk.

## Development

```bash
npm install
npm run fallback   # generate public/jet-fallback.svg (needed once for dev)
npm run dev        # http://localhost:5173; jet tuning viewer at /dev.html
npm run build      # fallback SVG + typecheck + production build into dist/
```

`/dev.html` is a standalone viewer with a stage slider and part focus, for tuning geometry and
keyframes. It accepts `?s=<stage>&focus=<id>&nointro&nogui`.

### Checks (need `npx playwright install chromium`)

| Script | What it does |
| --- | --- |
| `npm run shots -- dev` / `npm run shots -- page 1440 900` | Screenshots each stage, or each section, into `shots/` |
| `npm run check:fallback` | Confirms the static view works without WebGL (run against `npm run preview`) |
| `npm run check:perf` | Measures LCP, CLS, and the heading outline on throttled mobile |
| `npm run check:interact` | Captures intro draw-on frames and tests hover inspection |
| `npm run og` | Regenerates the social preview card, `public/preview.png` |
| `npm run icon` | Regenerates the favicon and Apple touch icon from the jet's plan view |
| `npm run banner` | Renders the LinkedIn background image, `branding/linkedin-banner.png` |

To edit content, change `src/data/site.ts`. When you replace `public/resume.pdf`, update the
data file to match.
