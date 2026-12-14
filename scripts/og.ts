// Renders public/preview.png (1200x630 social card) from the generated
// exploded-view SVG. Run after `npm run fallback`.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const svg = readFileSync('public/jet-fallback.svg', 'utf8');
const html = `<!DOCTYPE html><html><head>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+Condensed:wght@600&family=IBM+Plex+Sans:wght@400&display=swap" rel="stylesheet">
<style>
  body { margin: 0; width: 1200px; height: 630px; background: radial-gradient(120% 100% at 70% 50%, #0b1522, #070b12 70%); overflow: hidden; position: relative; font-family: 'IBM Plex Sans', sans-serif; }
  .grid { position: absolute; inset: 0; background-image:
    linear-gradient(rgba(92,225,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(92,225,255,.07) 1px, transparent 1px),
    linear-gradient(rgba(92,225,255,.03) 1px, transparent 1px), linear-gradient(90deg, rgba(92,225,255,.03) 1px, transparent 1px);
    background-size: 120px 120px, 120px 120px, 24px 24px, 24px 24px; }
  .frame { position: absolute; inset: 22px; border: 1px solid #24334a; }
  .jet { position: absolute; right: -40px; top: 10px; width: 760px; }
  .jet svg { width: 100%; height: auto; }
  .txt { position: absolute; left: 64px; top: 150px; }
  .k { font: 500 15px 'IBM Plex Mono'; letter-spacing: .1em; color: #5ce1ff; text-transform: uppercase; }
  h1 { margin: 22px 0 16px; font: 600 92px/0.92 'IBM Plex Sans Condensed'; color: #e6eef7; text-transform: uppercase; }
  p { margin: 0; font-size: 26px; color: #a3b3c6; }
  .foot { position: absolute; left: 64px; bottom: 56px; font: 400 14px 'IBM Plex Mono'; letter-spacing: .1em; color: #62748a; text-transform: uppercase; }
  .foot b { color: #5ce1ff; font-weight: 500; }
</style></head><body>
<div class="grid"></div><div class="frame"></div>
<div class="jet">${svg}</div>
<div class="txt"><div class="k">DWG NO. BTM-12 / Software Developer</div><h1>Bailey<br>Masters</h1><p>Secure software, engineered to spec.</p></div>
<div class="foot"><b>btm12.com</b> &nbsp;·&nbsp; NIWC Atlantic &nbsp;·&nbsp; Georgia Tech M.S. CS</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.screenshot({ path: 'public/preview.png' });
await browser.close();
console.log('public/preview.png');
