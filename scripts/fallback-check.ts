// Verifies the 3D view runs by default (even with reduced motion set), that
// ?static shows the drawing, and that no-WebGL browsers fall back to it.
import { chromium } from 'playwright';
const base = process.env.BASE ?? 'http://localhost:4173';
const check = async (name: string, args: string[], reduced: boolean, query = '') => {
  const browser = await chromium.launch({ args });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + query);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => ({
    has3d: document.documentElement.classList.contains('js-3d'),
    fallbackVisible: getComputedStyle(document.querySelector('.pane__fallback')!).display !== 'none',
    fallbackLoaded: (document.querySelector('.pane__fallback') as HTMLImageElement).naturalWidth > 0,
  }));
  await page.screenshot({ path: `shots/fallback-${name}.png` });
  console.log(name, JSON.stringify(r), errors.length ? errors : 'no errors');
  await browser.close();
};
await check('reduced-motion', ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], true);
await check('static-param', ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], false, '?static');
await check('nowebgl', ['--disable-3d-apis', '--disable-webgl'], false);
await check('webgl', ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], false);
