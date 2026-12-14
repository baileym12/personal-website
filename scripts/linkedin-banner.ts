// Renders branding/linkedin-banner.png: a LinkedIn background image in the
// same style as the social card. LinkedIn's size is 1584x396; this renders at
// 2x (3168x792), which LinkedIn accepts and which stays sharp after compression.
// The lower-left corner is left empty because the profile photo covers it.
// Run after `npm run fallback`.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';

const svg = readFileSync('public/jet-fallback.svg', 'utf8');
const html = `<!DOCTYPE html><html><head>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+Condensed:wght@600&family=IBM+Plex+Sans:wght@400&display=swap" rel="stylesheet">
<style>
  body { margin: 0; width: 1584px; height: 396px; overflow: hidden; position: relative;
    background: radial-gradient(70% 140% at 50% 50%, #0b1522, #070b12 75%); font-family: 'IBM Plex Sans', sans-serif; }
  .grid { position: absolute; inset: 0; background-image:
    linear-gradient(rgba(92,225,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(92,225,255,.07) 1px, transparent 1px),
    linear-gradient(rgba(92,225,255,.03) 1px, transparent 1px), linear-gradient(90deg, rgba(92,225,255,.03) 1px, transparent 1px);
    background-size: 96px 96px, 96px 96px, 24px 24px, 24px 24px; background-position: center; }
  .frame { position: absolute; inset: 16px; border: 1px solid #24334a; }
  .tick { position: absolute; width: 16px; height: 16px; border: 0 solid #2e9ec0; }
  .tl { top: 15px; left: 15px; border-top-width: 1px; border-left-width: 1px; }
  .tr { top: 15px; right: 15px; border-top-width: 1px; border-right-width: 1px; }
  .bl { bottom: 15px; left: 15px; border-bottom-width: 1px; border-left-width: 1px; }
  .br { bottom: 15px; right: 15px; border-bottom-width: 1px; border-right-width: 1px; }
  .jet { position: absolute; left: 345px; top: -68px; width: 590px; }
  .jet svg { width: 100%; height: auto; display: block; }
  .txt { position: absolute; right: 72px; top: 92px; width: 600px; }
  .k { font: 500 13px 'IBM Plex Mono'; letter-spacing: .12em; color: #5ce1ff; text-transform: uppercase; }
  .k span { color: #62748a; margin: 0 8px; }
  h1 { margin: 16px 0 14px; font: 600 50px/1.02 'IBM Plex Sans Condensed'; color: #e6eef7; text-transform: uppercase; letter-spacing: .005em; }
  p { margin: 0; font-size: 19px; line-height: 1.45; color: #a3b3c6; }
  .foot { position: absolute; right: 72px; bottom: 44px; font: 400 12px 'IBM Plex Mono'; letter-spacing: .12em; color: #7486a0; text-transform: uppercase; }
  .foot b { color: #5ce1ff; font-weight: 500; }
  .hud { position: absolute; left: 40px; top: 34px; font: 400 11px/1.7 'IBM Plex Mono'; letter-spacing: .1em; color: #7486a0; text-transform: uppercase; }
  .hud b { color: #5ce1ff; font-weight: 500; margin-right: 8px; }
</style></head><body>
<div class="grid"></div><div class="frame"></div>
<span class="tick tl"></span><span class="tick tr"></span><span class="tick bl"></span><span class="tick br"></span>
<div class="hud"><b>BTM-12</b>Exploded ISO<br>DWG 001 · Rev C</div>
<div class="jet">${svg}</div>
<div class="txt">
  <div class="k">Software Developer <span>/</span> Charleston, SC</div>
  <h1>Secure software,<br>engineered to spec.</h1>
  <p>Embedded protocol stacks, detection tooling, and LLM-driven code modernization.</p>
</div>
<div class="foot"><b>btm12.com</b> &nbsp;·&nbsp; NIWC Atlantic &nbsp;·&nbsp; Georgia Tech M.S. CS</div>
</body></html>`;

mkdirSync('branding', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1584, height: 396 }, deviceScaleFactor: 2 });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.screenshot({ path: 'branding/linkedin-banner.png' });
await browser.close();
console.log('branding/linkedin-banner.png');
