// Generates public/jet-fallback.svg: the exploded BTM-12 drawn from the same
// procedural geometry as the WebGL view. It's used for no-WebGL and
// reduced-motion visitors, and as the image shown before the 3D view loads.
//
// Hidden lines are removed with a painter's algorithm: parts are drawn
// back-to-front, each with its front faces filled and only the edges that
// border a front face.

import { writeFileSync } from 'node:fs';
import { Euler, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { buildJet } from '../src/jet/geometry';
import { PARTS, cameraAt, poseAt, type Vec3 } from '../src/jet/parts';

const STAGE = 5;
const W = 1200;
const H = 1000;
const D2R = Math.PI / 180;

const cam = cameraAt(STAGE);
const camera = new PerspectiveCamera(30, W / H, 0.1, 200);
const az = (cam.az + 4) * D2R;
const el = cam.el * D2R;
const dist = cam.dist * 1.08;
const [tx, ty, tz] = cam.target;
camera.position.set(tx + dist * Math.cos(el) * Math.cos(az), ty + dist * Math.sin(el), tz + dist * Math.cos(el) * Math.sin(az));
camera.lookAt(tx, ty, tz);
camera.updateMatrixWorld();
camera.updateProjectionMatrix();

const light = new Vector3(4, 10, 6).normalize();
const shades = ['#0b1420', '#0e1928', '#111f31', '#15263a'];

const project = (v: Vector3): [number, number] => {
  const p = v.clone().project(camera);
  return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H];
};
const fmt = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

interface Face {
  pts: Vector3[];
  normal: Vector3;
  front: boolean;
  depth: number;
}

const geo = buildJet();
const pose = { pos: [0, 0, 0] as Vec3, rot: [0, 0, 0] as Vec3 };
const drawn: { depth: number; svg: string }[] = [];

for (const info of PARTS) {
  const g = geo.get(info.id)!;
  poseAt(info, STAGE, pose);
  const m = new Matrix4().compose(
    new Vector3(g.pivot.x + pose.pos[0], g.pivot.y + pose.pos[1], g.pivot.z + pose.pos[2]),
    new Quaternion().setFromEuler(new Euler(...pose.rot)),
    new Vector3(1, 1, 1),
  );
  const pos = g.geometry.getAttribute('position');
  const faces: Face[] = [];
  for (let i = 0; i < pos.count; i += 3) {
    const pts = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(pos, i + k).applyMatrix4(m));
    const normal = new Vector3().subVectors(pts[1], pts[0]).cross(new Vector3().subVectors(pts[2], pts[0]));
    if (normal.lengthSq() < 1e-12) continue;
    normal.normalize();
    const c = pts[0].clone().add(pts[1]).add(pts[2]).divideScalar(3);
    const toCam = camera.position.clone().sub(c);
    faces.push({ pts, normal, front: normal.dot(toCam) > 0, depth: toCam.length() });
  }

  // Edge adjacency keyed by quantized endpoints.
  const key = (v: Vector3) => `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
  const edges = new Map<string, { a: Vector3; b: Vector3; faces: Face[] }>();
  for (const f of faces) {
    for (let k = 0; k < 3; k++) {
      const a = f.pts[k];
      const b = f.pts[(k + 1) % 3];
      const ka = key(a);
      const kb = key(b);
      const id = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      const e = edges.get(id) ?? { a, b, faces: [] };
      e.faces.push(f);
      edges.set(id, e);
    }
  }
  const cosT = Math.cos(g.threshold * D2R);
  let lines = '';
  for (const e of edges.values()) {
    if (!e.faces.some((f) => f.front)) continue;
    const sharp = e.faces.length !== 2 || e.faces[0].normal.dot(e.faces[1].normal) < cosT;
    const silhouette = e.faces.length === 2 && e.faces[0].front !== e.faces[1].front;
    if (sharp || silhouette) lines += `M${fmt(project(e.a))}L${fmt(project(e.b))}`;
  }

  const byShade = shades.map(() => '');
  for (const f of faces.filter((f) => f.front).sort((a, b) => b.depth - a.depth)) {
    const lambert = Math.max(0, f.normal.dot(light));
    const s = Math.min(shades.length - 1, Math.floor(lambert * shades.length));
    byShade[s] += `M${f.pts.map((p) => fmt(project(p))).join('L')}Z`;
  }
  const fills = byShade
    .map((d, i) => (d ? `<path d="${d}" fill="${shades[i]}" stroke="${shades[i]}" stroke-width="0.8"/>` : ''))
    .join('');
  const center = new Vector3().setFromMatrixPosition(m);
  drawn.push({
    depth: camera.position.distanceTo(center),
    svg: `<g>${fills}<path d="${lines}" class="e"/></g>`,
  });
}

drawn.sort((a, b) => b.depth - a.depth);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<style>.e{fill:none;stroke:#5ce1ff;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}</style>
${drawn.map((d) => d.svg).join('\n')}
</svg>
`;
writeFileSync('public/jet-fallback.svg', svg);
console.log(`public/jet-fallback.svg ${(svg.length / 1024).toFixed(1)} KiB`);
