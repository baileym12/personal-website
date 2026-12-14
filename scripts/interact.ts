// Checks the intro draw-on and hover inspection. Writes shots/intro-*.png and shots/hover.png.
import { chromium } from 'playwright';
const base = process.env.BASE ?? 'http://localhost:5173';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(base);
for (const t of [350, 800]) {
  await page.waitForTimeout(t === 350 ? 350 : 450);
  await page.screenshot({ path: `shots/intro-${t}.png`, clip: { x: 634, y: 56, width: 806, height: 844 } });
}
await page.evaluate(() => {
  document.documentElement.style.scrollBehavior = 'auto';
  const el = document.getElementById('skills')!;
  scrollTo(0, el.getBoundingClientRect().top + scrollY - 60);
});
await page.waitForTimeout(2500);
// Sweep the pane until hovering hits a part.
let hit = '';
for (let y = 300; y < 700 && !hit; y += 25) {
  for (let x = 800; x < 1300 && !hit; x += 25) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(16);
    hit = await page.evaluate(() => (document.querySelector('.callout') as HTMLElement).hidden ? '' : document.querySelector('.callout')!.textContent!);
  }
}
console.log('hover:', hit);
await page.waitForTimeout(500);
await page.screenshot({ path: 'shots/hover.png' });
await browser.close();
