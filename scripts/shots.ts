// Screenshot helper for visual review.
//   npx tsx scripts/shots.ts dev            jet at every stage via dev.html
//   npx tsx scripts/shots.ts page [w] [h]   the full page at several scroll points
// Expects a server on http://localhost:5173 (npm run dev) unless BASE is set.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://localhost:5173';
const mode = process.argv[2] ?? 'dev';
const w = Number(process.argv[3] ?? 1440);
const h = Number(process.argv[4] ?? 900);
mkdirSync('shots', { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
page.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
page.on('pageerror', (e) => console.log('pageerror:', e.message));

if (mode === 'dev') {
  const stages = (process.env.STAGES ?? '0,1,2,3,4,5,6').split(',');
  for (const s of stages) {
    await page.goto(`${base}/dev.html?s=${s}&nointro&nogui${process.env.FOCUS ? `&focus=${process.env.FOCUS}` : ''}`);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `shots/dev-${s}.png` });
    console.log(`shots/dev-${s}.png`);
  }
} else {
  await page.goto(base);
  await page.waitForTimeout(2500);
  const points = (process.env.POINTS ?? 'top,about,experience,projects,education,skills,contact').split(',');
  for (const p of points) {
    if (p === 'top') await page.evaluate(() => scrollTo(0, 0));
    else if (p.startsWith('y')) await page.evaluate((y) => scrollTo(0, y), Number(p.slice(1)));
    else await page.evaluate((id) => {
      const el = document.getElementById(id)!;
      el.querySelector('details')?.setAttribute('open', '');
      document.documentElement.style.scrollBehavior = 'auto';
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 60;
      scrollTo(0, el.getBoundingClientRect().top + scrollY - pad);
    }, p);
    await page.waitForTimeout(1800);
    const file = `shots/page-${w}-${p}.png`;
    await page.screenshot({ path: file });
    console.log(file);
  }
}
await browser.close();
