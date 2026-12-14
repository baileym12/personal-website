// Rough web-vitals check: LCP element/time, CLS, and heading outline.
import { chromium } from 'playwright';
const base = process.env.BASE ?? 'http://localhost:4173';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.addInitScript(() => {
  (window as any).__lcp = 0; (window as any).__cls = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { (window as any).__lcp = e.startTime; (window as any).__lcpEl = (e as any).element?.tagName + '.' + (e as any).element?.className; } }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries() as any) if (!e.hadRecentInput) (window as any).__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
});
await page.goto(base, { waitUntil: 'load' });
await page.waitForTimeout(4000);
const r = await page.evaluate(() => ({
  lcp: Math.round((window as any).__lcp), lcpEl: (window as any).__lcpEl, cls: (window as any).__cls.toFixed(3),
  headings: [...document.querySelectorAll('h1,h2,h3')].map((h) => h.tagName).join(' '),
}));
console.log(JSON.stringify(r, null, 1));
await browser.close();
