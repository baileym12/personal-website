// Procedural geometry for the BTM-12, an original faceted stealth fighter.
// Axes: +x is the nose, +y is up, +z is the left side. Length is about 10 units.
// Every part is a closed, flat-shaded mesh built from lofted cross-sections,
// so EdgesGeometry draws clean facet lines and parts separate cleanly.

import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

type P = [number, number, number];

export interface PartGeometry {
  geometry: BufferGeometry;
  pivot: Vector3;
  /** Edge detection threshold in degrees. */
  threshold: number;
}

class Builder {
  pos: number[] = [];

  tri(a: P, b: P, c: P): void {
    this.pos.push(...a, ...b, ...c);
  }

  quad(a: P, b: P, c: P, d: P): void {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }

  /** Loft closed rings of equal length. Point rings (all points equal) become fans. */
  loft(rings: P[][], capStart = true, capEnd = true): this {
    for (let r = 0; r < rings.length - 1; r++) {
      const A = rings[r];
      const B = rings[r + 1];
      const n = A.length;
      const aPt = isPoint(A);
      const bPt = isPoint(B);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if (aPt) this.tri(A[0], B[j], B[i]);
        else if (bPt) this.tri(A[i], A[j], B[0]);
        else this.quad(A[i], A[j], B[j], B[i]);
      }
    }
    if (capStart && !isPoint(rings[0])) this.cap(rings[0], rings[1]);
    const last = rings[rings.length - 1];
    if (capEnd && !isPoint(last)) this.cap(last, rings[rings.length - 2]);
    return this;
  }

  /** Fan-fill a ring, wound to face away from `neighbour`. */
  cap(ring: P[], neighbour: P[]): void {
    const c = centroid(ring);
    const nb = centroid(neighbour);
    const out = sub(c, nb);
    const n = ring.length;
    const normal = cross(sub(ring[0], c), sub(ring[1], c));
    const flip = dot(normal, out) < 0;
    for (let i = 0; i < n; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % n];
      if (flip) this.tri(c, b, a);
      else this.tri(c, a, b);
    }
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(orient(this.pos), 3));
    g.computeVertexNormals();
    return g;
  }
}

function isPoint(r: P[]): boolean {
  return r.every((p) => Math.abs(p[0] - r[0][0]) + Math.abs(p[1] - r[0][1]) + Math.abs(p[2] - r[0][2]) < 1e-6);
}
function centroid(r: P[]): P {
  const c: P = [0, 0, 0];
  for (const p of r) for (let i = 0; i < 3; i++) c[i] += p[i] / r.length;
  return c;
}
function sub(a: P, b: P): P {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a: P, b: P): P {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function dot(a: P, b: P): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function add(a: P, b: P, s = 1): P {
  return [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
}
function lerp(a: P, b: P, t: number): P {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function mirror(r: P[]): P[] {
  return r.map((p) => [p[0], p[1], -p[2]] as P);
}

/** Flip all triangles if the mesh has negative signed volume, so normals face out. */
function orient(pos: number[]): number[] {
  let vol = 0;
  for (let i = 0; i < pos.length; i += 9) {
    const a: P = [pos[i], pos[i + 1], pos[i + 2]];
    const b: P = [pos[i + 3], pos[i + 4], pos[i + 5]];
    const c: P = [pos[i + 6], pos[i + 7], pos[i + 8]];
    vol += dot(a, cross(b, c));
  }
  if (vol >= 0) return pos;
  const out = pos.slice();
  for (let i = 0; i < out.length; i += 9) {
    for (let k = 0; k < 3; k++) {
      out[i + 3 + k] = pos[i + 6 + k];
      out[i + 6 + k] = pos[i + 3 + k];
    }
  }
  return out;
}

// --- Fuselage -------------------------------------------------------------

// [x, half-width at chine, top y, bottom y, chine y]
const STATIONS: [number, number, number, number, number][] = [
  [5.0, 0, -0.02, -0.02, -0.02],
  [4.3, 0.26, 0.17, -0.12, -0.02],
  [3.4, 0.46, 0.3, -0.22, -0.03],
  [2.6, 0.6, 0.4, -0.3, -0.04],
  [1.6, 0.74, 0.47, -0.36, -0.04],
  [0.7, 1.02, 0.49, -0.4, -0.05],
  [-0.4, 1.22, 0.47, -0.42, -0.05],
  [-2.2, 1.26, 0.42, -0.41, -0.05],
  [-3.3, 1.12, 0.36, -0.36, -0.05],
  [-4.3, 0.94, 0.28, -0.29, -0.05],
];

function fuseRing([x, w, top, bot, c]: (typeof STATIONS)[number]): P[] {
  if (w === 0) return Array.from({ length: 12 }, () => [x, top, 0] as P);
  const half: [number, number][] = [
    [0.45 * w, top * 0.86],
    [0.85 * w, c + (top - c) * 0.3],
    [w, c],
    [0.8 * w, c + (bot - c) * 0.45],
    [0.4 * w, bot * 0.97],
  ];
  return [
    [x, top, 0],
    ...half.map(([z, y]) => [x, y, z] as P),
    [x, bot, 0],
    ...half.reverse().map(([z, y]) => [x, y, -z] as P),
  ];
}

function fuselage(from: number, to: number): BufferGeometry {
  return new Builder().loft(STATIONS.slice(from, to + 1).map(fuseRing)).build();
}

function topAt(x: number): number {
  for (let i = 0; i < STATIONS.length - 1; i++) {
    const [x0, , t0] = STATIONS[i];
    const [x1, , t1] = STATIONS[i + 1];
    if (x <= x0 && x >= x1) return t0 + ((x - x0) / (x1 - x0)) * (t1 - t0);
  }
  return 0;
}

// --- Canopy and seat --------------------------------------------------------

function canopy(): BufferGeometry {
  const st: [number, number, number][] = [
    [3.0, 0, 0],
    [2.4, 0.25, 0.3],
    [1.75, 0.32, 0.44],
    [1.15, 0.31, 0.4],
    [0.55, 0.17, 0.16],
  ];
  const rings = st.map(([x, w, h]) => {
    const base = topAt(x) * 0.94;
    if (w === 0) return Array.from({ length: 7 }, () => [x, base + 0.02, 0] as P);
    const prof: [number, number][] = [
      [-w, 0],
      [-0.85 * w, 0.5 * h],
      [-0.42 * w, 0.92 * h],
      [0, h],
      [0.42 * w, 0.92 * h],
      [0.85 * w, 0.5 * h],
      [w, 0],
    ];
    return prof.map(([z, y]) => [x, base + y, z] as P);
  });
  return new Builder().loft(rings).build();
}

function boxAt(sx: number, sy: number, sz: number, x: number, y: number, z: number, rz = 0): number[] {
  const g = new BoxGeometry(sx, sy, sz).toNonIndexed();
  g.rotateZ(rz);
  g.translate(x, y, z);
  return Array.from(g.getAttribute('position').array as Float32Array);
}

function seat(): BufferGeometry {
  const t = topAt(1.55);
  const b = new Builder();
  b.pos.push(
    ...boxAt(0.34, 0.06, 0.28, 1.62, t + 0.02, 0),
    ...boxAt(0.07, 0.28, 0.28, 1.42, t + 0.16, 0, 0.2),
    ...boxAt(0.09, 0.08, 0.18, 1.38, t + 0.33, 0, 0.2),
    ...boxAt(0.28, 0.04, 0.04, 1.6, t + 0.09, 0.12),
    ...boxAt(0.28, 0.04, 0.04, 1.6, t + 0.09, -0.12),
  );
  return b.build();
}

// --- Intakes -----------------------------------------------------------------

function intake(): BufferGeometry {
  // [x of upper lip, x of lower lip, inner z, outer z, top y, bottom y]
  const st: [number, number, number, number, number, number][] = [
    [1.78, 1.5, 0.74, 1.12, -0.06, -0.44],
    [0.6, 0.6, 0.8, 1.18, -0.06, -0.43],
    [-0.5, -0.5, 0.86, 1.24, -0.08, -0.4],
  ];
  const ring = ([xt, xb, zi, zo, yt, yb]: (typeof st)[number]): P[] => [
    [xt, yt, zi],
    [xt - 0.02, yt - 0.05, zo],
    [xb, yb, zo + 0.05],
    [xb, yb + 0.04, zi],
  ];
  const lip = ring(st[0]);
  const c = centroid(lip);
  const inset = lip.map((p) => add(lerp(c, p, 0.72), [-0.35, 0, 0]));
  return new Builder().loft([inset, lip, ...st.slice(1).map(ring)]).build();
}

// --- Lifting surfaces --------------------------------------------------------

/** Swept surface with diamond airfoil; `n` is the thickness direction. */
function surface(rootLE: P, rootTE: P, tipLE: P, tipTE: P, tRoot: number, tTip: number, n: P): BufferGeometry {
  const sec = (le: P, te: P, t: number): P[] => {
    const mid = lerp(le, te, 0.45);
    return [le, add(mid, n, t / 2), te, add(mid, n, -t / 2)];
  };
  return new Builder().loft([sec(rootLE, rootTE, tRoot), sec(tipLE, tipTE, tTip)]).build();
}

function wing(): BufferGeometry {
  return surface([0.55, -0.04, 0.9], [-3.3, -0.04, 0.9], [-2.45, -0.18, 4.35], [-3.3, -0.18, 4.35], 0.16, 0.05, [0, 1, 0]);
}

function stab(): BufferGeometry {
  return surface([-3.45, -0.08, 0.75], [-4.55, -0.08, 0.75], [-4.35, -0.1, 2.3], [-4.85, -0.1, 2.3], 0.07, 0.03, [0, 1, 0]);
}

function tail(): BufferGeometry {
  const cant = (27 * Math.PI) / 180;
  const d: P = [0, Math.cos(cant), Math.sin(cant)];
  const n: P = [0, -Math.sin(cant), Math.cos(cant)];
  const rootLE: P = [-2.55, 0.25, 0.75];
  const rootTE: P = [-3.95, 0.25, 0.75];
  const tipLE = add(add(rootLE, [-1.05, 0, 0]), d, 1.55);
  const tipTE = add(add(rootTE, [-0.25, 0, 0]), d, 1.55);
  return surface(rootLE, rootTE, tipLE, tipTE, 0.08, 0.03, n);
}

// --- Propulsion ----------------------------------------------------------------

const ENGINE_Z = 0.42;
const ENGINE_Y = -0.04;

function circle(x: number, r: number, seg = 14): P[] {
  return Array.from({ length: seg }, (_, i) => {
    const a = (i / seg) * Math.PI * 2;
    return [x, ENGINE_Y + Math.cos(a) * r, ENGINE_Z + Math.sin(a) * r] as P;
  });
}

function engine(): BufferGeometry {
  const st: [number, number][] = [
    [-0.95, 0.2],
    [-1.05, 0.29],
    [-1.25, 0.3],
    [-2.15, 0.3],
    [-2.35, 0.25],
    [-3.2, 0.25],
    [-3.4, 0.29],
    [-3.9, 0.29],
    [-4.05, 0.24],
  ];
  return new Builder().loft(st.map(([x, r]) => circle(x, r))).build();
}

function nozzle(): BufferGeometry {
  const st: [number, number, number][] = [
    [-4.02, 0.27, 0.26],
    [-4.45, 0.27, 0.22],
    [-4.88, 0.26, 0.13],
  ];
  const ring = ([x, w, h]: (typeof st)[number]): P[] => {
    const k = 0.06;
    const pts: [number, number][] = [
      [w - k, h], [w, h - k], [w, -h + k], [w - k, -h],
      [-w + k, -h], [-w, -h + k], [-w, h - k], [-w + k, h],
    ];
    return pts.map(([z, y]) => [x, ENGINE_Y + y, ENGINE_Z + z] as P);
  };
  const exit = ring(st[2]);
  const c = centroid(exit);
  const inner = exit.map((p) => add(lerp(c, p, 0.7), [0.3, 0, 0]));
  return new Builder().loft([...st.map(ring), inner]).build();
}

// --- Internal bay ----------------------------------------------------------------

const BAY_X = -0.7;
const BAY_Y = -0.435;
const HINGE_Z = 0.56;

function door(): BufferGeometry {
  const b = new Builder();
  b.pos.push(...boxAt(2.3, 0.02, 0.52, BAY_X, BAY_Y, HINGE_Z - 0.26));
  return b.build();
}

const PAYLOAD_Z = [0.15, 0.4, -0.15, -0.4];
const PAYLOAD_Y = -0.27;

function payload(z: number): BufferGeometry {
  const st: [number, number][] = [
    [0.95, 0],
    [0.72, 0.05],
    [0.45, 0.075],
    [-0.8, 0.075],
    [-0.95, 0.06],
  ];
  const ring = ([x, r]: [number, number]): P[] =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return [BAY_X + x, PAYLOAD_Y + Math.cos(a) * r, z + Math.sin(a) * r] as P;
    });
  const b = new Builder().loft(st.map(ring));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const g = new BoxGeometry(0.22, 0.008, 0.1).toNonIndexed();
    g.translate(0, 0, 0.11);
    g.rotateX(a);
    g.translate(BAY_X - 0.82, PAYLOAD_Y, z);
    b.pos.push(...(g.getAttribute('position').array as Float32Array));
  }
  return b.build();
}

// --- Assembly ------------------------------------------------------------------

function mirrorGeometry(g: BufferGeometry): BufferGeometry {
  const pos = g.getAttribute('position');
  const ring: P[] = [];
  for (let i = 0; i < pos.count; i++) ring.push([pos.getX(i), pos.getY(i), pos.getZ(i)]);
  const b = new Builder();
  for (const p of mirror(ring)) b.pos.push(...p);
  return b.build();
}

function part(geometry: BufferGeometry, threshold = 14, pivot?: Vector3): PartGeometry {
  if (!pivot) {
    geometry.computeBoundingBox();
    pivot = geometry.boundingBox!.getCenter(new Vector3());
  }
  geometry.translate(-pivot.x, -pivot.y, -pivot.z);
  return { geometry, pivot, threshold };
}

export function buildJet(): Map<string, PartGeometry> {
  const m = new Map<string, PartGeometry>();
  const pair = (id: string, g: () => BufferGeometry, threshold = 14, pivot?: (s: number) => Vector3) => {
    m.set(`${id}L`, part(g(), threshold, pivot?.(1)));
    m.set(`${id}R`, part(mirrorGeometry(g()), threshold, pivot?.(-1)));
  };

  m.set('radome', part(fuselage(0, 2), 10));
  m.set('fwdFuselage', part(fuselage(2, 5), 10));
  m.set('ctrFuselage', part(fuselage(5, 7), 10));
  m.set('aftFuselage', part(fuselage(7, 9), 10));
  m.set('canopy', part(canopy(), 12));
  m.set('seat', part(seat(), 20));
  pair('intake', intake, 12);
  pair('door', door, 20, (s) => new Vector3(BAY_X, BAY_Y, HINGE_Z * s));
  PAYLOAD_Z.forEach((z, i) => m.set(`payload${i}`, part(payload(z), 20, new Vector3(BAY_X, PAYLOAD_Y, z))));
  pair('engine', engine, 12);
  pair('nozzle', nozzle, 14);
  pair('wing', wing, 14);
  pair('tail', tail, 14);
  pair('stab', stab, 14);
  return m;
}
