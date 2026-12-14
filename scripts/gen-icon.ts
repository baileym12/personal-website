// Generates the site icons from the BTM-12 geometry: a top-down plan view of
// the assembled jet, nose up, in solid cyan with dark panel lines.
//   public/icon.png              512x512 favicon: just the jet on transparency,
//                                with a thin dark outline so it reads on light tab bars
//   public/apple-touch-icon.png  180x180: the jet on the dark background (iOS needs
//                                an opaque icon and rounds the corners itself)

import { chromium } from 'playwright';
import { Vector3 } from 'three';
import { buildJet } from '../src/jet/geometry';
import { PARTS } from '../src/jet/parts';

const S = 512;
// Plan view: world x (nose) maps to screen up, world z maps to screen left/right.
const scale = 45;
const cx = S / 2;
const cy = S / 2 - 2;
const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
const toScreen = (v: Vector3): [number, number] => {
  const x = cx - v.z * scale;
  const y = cy - (v.x + 0.1) * scale;
  box.x0 = Math.min(box.x0, x);
  box.x1 = Math.max(box.x1, x);
  box.y0 = Math.min(box.y0, y);
  box.y1 = Math.max(box.y1, y);
  return [x, y];
};
const fmt = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

const geo = buildJet();
const parts: { height: number; fill: string; lines: string; canopy: boolean }[] = [];
const cosT = Math.cos((20 * Math.PI) / 180);

for (const info of PARTS) {
  // Internal parts are hidden in the assembled jet.
  if (/^(payload|engine|seat)/.test(info.id)) continue;
  const g = geo.get(info.id)!;
  const pos = g.geometry.getAttribute('position');
  const faces: { pts: Vector3[]; n: Vector3; up: boolean }[] = [];
  let top = -Infinity;
  for (let i = 0; i < pos.count; i += 3) {
    const pts = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(pos, i + k).add(g.pivot));
    const n = new Vector3().subVectors(pts[1], pts[0]).cross(new Vector3().subVectors(pts[2], pts[0]));
    if (n.lengthSq() < 1e-12) continue;
    n.normalize();
    faces.push({ pts, n, up: n.y > 0.02 });
    for (const p of pts) top = Math.max(top, p.y);
  }
  let fill = '';
  for (const f of faces.filter((f) => f.up)) fill += `M${f.pts.map((p) => fmt(toScreen(p))).join('L')}Z`;

  // Panel lines: sharp edges between two upward faces (outlines come from the fill).
  const key = (v: Vector3) => `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
  const edges = new Map<string, { a: Vector3; b: Vector3; f: typeof faces }>();
  for (const f of faces) {
    for (let k = 0; k < 3; k++) {
      const a = f.pts[k];
      const b = f.pts[(k + 1) % 3];
      const id = [key(a), key(b)].sort().join('|');
      const e = edges.get(id) ?? { a, b, f: [] };
      e.f.push(f);
      edges.set(id, e);
    }
  }
  let lines = '';
  for (const e of edges.values()) {
    if (e.f.length === 2 && e.f.every((f) => f.up) && e.f[0].n.dot(e.f[1].n) < cosT) {
      lines += `M${fmt(toScreen(e.a))}L${fmt(toScreen(e.b))}`;
    }
  }
  const canopy = info.id === 'canopy';
  parts.push({ height: top, fill, lines: canopy ? '' : lines, canopy });
}
parts.sort((a, b) => a.height - b.height);

const outline = parts
  .map((p) => `<path d="${p.fill}" fill="#0b1522" stroke="#0b1522" stroke-width="16" stroke-linejoin="round"/>`)
  .join('');
const jet = parts
  .map(
    (p) =>
      (p.canopy
        ? `<path d="${p.fill}" fill="#0b1522" stroke="#0b1522" stroke-width="1.2" stroke-linejoin="round"/>`
        : `<path d="${p.fill}" fill="#5ce1ff" stroke="#5ce1ff" stroke-width="1.2" stroke-linejoin="round"/>`) +
      (p.lines ? `<path d="${p.lines}" fill="none" stroke="#0b1522" stroke-width="3" stroke-linecap="round"/>` : ''),
  )
  .join('');

/** Scale the jet about its centre so its longer side spans `size - 2 * margin`. */
function fit(margin: number): string {
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  const k = (S - 2 * margin) / Math.max(w, h);
  const tx = S / 2 - k * (box.x0 + w / 2);
  const ty = S / 2 - k * (box.y0 + h / 2);
  return `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})`;
}

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">${body}</svg>`;
const favicon = svg(`<g transform="${fit(10)}">${outline}${jet}</g>`);
const touch = svg(`<rect width="${S}" height="${S}" fill="#070b12"/><g transform="${fit(70)}">${jet}</g>`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: S, height: S } });
const render = async (svg: string, size: number, file: string) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${svg.replace(`width="${S}" height="${S}"`, `width="${size}" height="${size}"`)}</body></html>`,
  );
  await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  console.log(file);
};
await render(favicon, 512, 'public/icon.png');
await render(touch, 180, 'public/apple-touch-icon.png');
await browser.close();
