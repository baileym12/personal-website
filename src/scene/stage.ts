// Renders the BTM-12 in the viewport pane: dark faceted fills with cyan edge
// lines, a scroll-driven teardown, focus highlighting, drag-to-rotate, and
// hover inspection. Renders only when something changed.

import {
  AmbientLight,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  DoubleSide,
} from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { InstancedInterleavedBuffer, InterleavedBufferAttribute } from 'three';
import { buildJet } from '../jet/geometry';
import { CAMERA, FINAL_STAGE, PARTS, cameraAt, poseAt, type PartInfo, type Vec3 } from '../jet/parts';

const CYAN = new Color('#5ce1ff');
const CYAN_DIM = new Color('#2b6f86');
const AMBER = new Color('#ffb547');
const FILL = new Color('#0f1b2b');
const FILL_HOT = new Color('#2a2214');

interface PartRuntime {
  info: PartInfo;
  obj: Group;
  fill: Mesh;
  fillMat: MeshLambertMaterial;
  lineMat: LineMaterial;
  home: Vector3;
  maxSeg: number;
  delay: number;
  hl: number;
  dim: number;
}

export interface StageOptions {
  lite: boolean;
  intro: boolean;
}

export interface Projected {
  x: number;
  y: number;
  inView: boolean;
}

const D2R = Math.PI / 180;

export class JetStage {
  readonly canvas: HTMLCanvasElement;
  readonly camera = new PerspectiveCamera(30, 1, 0.1, 200);
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private root = new Group();
  private parts = new Map<string, PartRuntime>();
  private pose = { pos: [0, 0, 0] as Vec3, rot: [0, 0, 0] as Vec3 };

  /** Current (smoothed) and target stage. */
  s = 0;
  target = 0;
  private focus = new Set<string>();
  hover: string | null = null;
  private orbit = { az: 0, el: 0 };
  private parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  private introT: number;
  private lite: boolean;
  private dirty = true;
  private last = performance.now();
  private clock = 0;
  private width = 1;
  private height = 1;
  private raycaster = new Raycaster();
  private ndc = new Vector2();
  private tmp = new Vector3();
  frameMs = 0;
  onFrame: (() => void) | null = null;
  onHover: ((id: string | null) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, opts: StageOptions) {
    this.canvas = canvas;
    this.lite = opts.lite;
    this.introT = opts.intro ? 0 : 10;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.lite ? 1.5 : 2));
    this.renderer.setClearColor(0x000000, 0);

    this.scene.add(new AmbientLight(0xffffff, 1.1));
    const key = new DirectionalLight(0xbfe9ff, 2.2);
    key.position.set(4, 10, 6);
    this.scene.add(key);
    const rim = new DirectionalLight(0x5ce1ff, 0.7);
    rim.position.set(-6, -3, -5);
    this.scene.add(rim);

    this.scene.add(this.root);
    this.build();
    this.bindPointer();
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
    requestAnimationFrame(this.tick);
  }

  private build(): void {
    const geo = buildJet();
    for (const info of PARTS) {
      const g = geo.get(info.id);
      if (!g) throw new Error(`missing geometry for ${info.id}`);
      const fillMat = new MeshLambertMaterial({
        color: FILL.clone(),
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
        transparent: true,
        opacity: this.introT < 1 ? 0 : 1,
      });
      const fill = new Mesh(g.geometry, fillMat);
      fill.userData.part = info.id;

      const edges = new EdgesGeometry(g.geometry, g.threshold);
      const lineGeo = new LineSegmentsGeometry().fromEdgesGeometry(edges);
      const maxSeg = perSegmentDistances(lineGeo);
      const lineMat = new LineMaterial({
        color: CYAN.clone(),
        linewidth: this.lite ? 1 : 1.25,
        dashed: this.introT < 1,
        dashSize: 0,
        gapSize: 1e5,
        transparent: true,
      });
      const lines = new LineSegments2(lineGeo, lineMat);

      const obj = new Group();
      obj.position.copy(g.pivot);
      obj.add(fill, lines);
      this.root.add(obj);

      this.parts.set(info.id, {
        info,
        obj,
        fill,
        fillMat,
        lineMat,
        home: g.pivot.clone(),
        maxSeg,
        delay: ((5 - g.pivot.x) / 10) * 0.55,
        hl: 0,
        dim: 0,
      });
    }
  }

  setTarget(s: number): void {
    const t = Math.max(0, Math.min(FINAL_STAGE, s));
    if (t !== this.target) {
      this.target = t;
      this.dirty = true;
    }
  }

  setFocus(ids: string[]): void {
    const next = new Set(ids);
    if (next.size === this.focus.size && ids.every((i) => this.focus.has(i))) return;
    this.focus = next;
    this.dirty = true;
  }

  setParallax(x: number, y: number): void {
    this.parallax.tx = x;
    this.parallax.ty = y;
    this.dirty = true;
  }

  get view(): string {
    return CAMERA[Math.round(this.s)].view;
  }

  get azimuth(): number {
    return cameraAt(this.s).az + this.orbit.az;
  }

  get elevation(): number {
    return cameraAt(this.s).el + this.orbit.el;
  }

  /** Screen position (client px) of a part's centre. */
  project(id: string): Projected | null {
    const p = this.parts.get(id);
    if (!p) return null;
    p.fill.geometry.boundingSphere ?? p.fill.geometry.computeBoundingSphere();
    this.tmp.copy(p.fill.geometry.boundingSphere!.center);
    p.obj.localToWorld(this.tmp);
    this.tmp.project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    const x = r.left + (this.tmp.x * 0.5 + 0.5) * r.width;
    const y = r.top + (-this.tmp.y * 0.5 + 0.5) * r.height;
    const inView = this.tmp.z < 1 && x > r.left + 24 && x < r.right - 24 && y > r.top + 24 && y < r.bottom - 24;
    return { x, y, inView };
  }

  partInfo(id: string): PartInfo | undefined {
    return this.parts.get(id)?.info;
  }

  private resize(): void {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    for (const p of this.parts.values()) p.lineMat.resolution.set(w, h);
    this.dirty = true;
  }

  private bindPointer(): void {
    let drag: { x: number; y: number; az: number; el: number; moved: boolean } | null = null;
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      drag = { x: e.clientX, y: e.clientY, az: this.orbit.az, el: this.orbit.el, moved: false };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (drag) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
        this.orbit.az = drag.az - dx * 0.35;
        this.orbit.el = Math.max(-60, Math.min(60, drag.el + dy * 0.25));
        this.dirty = true;
        return;
      }
      if (e.pointerType === 'mouse') this.pick(e.clientX, e.clientY);
    });
    c.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved && e.pointerType !== 'mouse') this.pick(e.clientX, e.clientY);
      drag = null;
    });
    c.addEventListener('pointerleave', () => this.setHover(null));
    c.addEventListener('click', (e) => {
      if (e.pointerType === 'touch' || (e as PointerEvent).pointerType === 'pen') this.pick(e.clientX, e.clientY);
    });
  }

  private pick(cx: number, cy: number): void {
    const r = this.canvas.getBoundingClientRect();
    this.ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(
      [...this.parts.values()].map((p) => p.fill),
      false,
    );
    this.setHover(hits.length ? (hits[0].object.userData.part as string) : null);
  }

  private setHover(id: string | null): void {
    if (id === this.hover) return;
    this.hover = id;
    this.dirty = true;
    this.onHover?.(id);
  }

  private running = true;

  /** Stop rendering (the static drawing is shown instead). */
  pause(): void {
    this.running = false;
  }

  resume(): void {
    if (this.running) return;
    this.running = true;
    this.dirty = true;
    this.last = performance.now();
    requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    if (!this.running) return;
    requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.clock += dt;

    // Ease the stage toward the scroll target (critically damped feel).
    const ds = this.target - this.s;
    if (Math.abs(ds) > 1e-4) {
      this.s += ds * (1 - Math.exp(-dt * 6));
      this.dirty = true;
      // Drift any user rotation back while the stage changes.
      if (Math.abs(ds) > 0.02) {
        const k = Math.exp(-dt * 2.5);
        this.orbit.az *= k;
        this.orbit.el *= k;
      }
    } else if (this.s !== this.target) {
      this.s = this.target;
      this.dirty = true;
    }

    const p = this.parallax;
    if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 1e-4) {
      const k = 1 - Math.exp(-dt * 4);
      p.x += (p.tx - p.x) * k;
      p.y += (p.ty - p.y) * k;
      this.dirty = true;
    }

    const intro = this.introT < 2;
    if (intro) {
      this.introT += dt;
      this.dirty = true;
    }

    // Idle sway only when assembled (hero and contact).
    const idle = Math.max(0, 1 - this.s) + Math.max(0, this.s - (FINAL_STAGE - 1));
    if (idle > 0.001) this.dirty = true;

    // Highlight animation.
    for (const part of this.parts.values()) {
      const want = this.hover ? (part.info.id === this.hover ? 1 : 0) : this.focus.has(part.info.id) ? 1 : 0;
      const dimWant = (this.hover || this.focus.size) && !want ? 1 : 0;
      if (Math.abs(want - part.hl) > 0.002 || Math.abs(dimWant - part.dim) > 0.002) {
        const k = 1 - Math.exp(-dt * 9);
        part.hl += (want - part.hl) * k;
        part.dim += (dimWant - part.dim) * k;
        this.dirty = true;
      }
    }

    if (!this.dirty) return;
    this.dirty = false;

    const t0 = performance.now();
    this.update(idle);
    this.renderer.render(this.scene, this.camera);
    this.frameMs = performance.now() - t0;
    this.onFrame?.();
  };

  private update(idle: number): void {
    for (const part of this.parts.values()) {
      poseAt(part.info, this.s, this.pose);
      part.obj.position.set(
        part.home.x + this.pose.pos[0],
        part.home.y + this.pose.pos[1],
        part.home.z + this.pose.pos[2],
      );
      part.obj.rotation.set(this.pose.rot[0], this.pose.rot[1], this.pose.rot[2]);

      const base = CYAN.clone().lerp(CYAN_DIM, part.dim * 0.75);
      part.lineMat.color.copy(base.lerp(AMBER, part.hl));
      part.fillMat.color.copy(FILL).lerp(FILL_HOT, part.hl);

      if (this.introT < 2) {
        const k = Math.min(1, Math.max(0, (this.introT - part.delay) / 0.9));
        const e = 1 - Math.pow(1 - k, 3);
        part.lineMat.dashSize = e * part.maxSeg;
        part.fillMat.opacity = Math.max(0, (k - 0.35) / 0.65);
        part.lineMat.opacity = Math.min(1, k * 4);
      } else if (part.lineMat.dashed) {
        part.lineMat.dashed = false;
        part.lineMat.needsUpdate = true;
        part.fillMat.opacity = 1;
        part.fillMat.transparent = false;
        part.fillMat.needsUpdate = true;
        part.lineMat.opacity = 1;
      }
    }

    this.root.rotation.y = Math.sin(this.clock * 0.35) * 0.1 * Math.min(1, idle);

    const cam = cameraAt(this.s);
    const aspect = this.width / this.height;
    const fit = aspect < 1.2 ? 1.2 / aspect : 1;
    const az = (cam.az + this.orbit.az + this.parallax.x * 4) * D2R;
    const el = Math.max(-89, Math.min(89, cam.el + this.orbit.el + this.parallax.y * 3)) * D2R;
    const d = cam.dist * fit;
    const [tx, ty, tz] = cam.target;
    this.camera.position.set(tx + d * Math.cos(el) * Math.cos(az), ty + d * Math.sin(el), tz + d * Math.cos(el) * Math.sin(az));
    this.camera.lookAt(tx, ty, tz);
  }
}

/**
 * Give every segment its own 0..length distance so a dash that grows from 0
 * draws each edge outward from one end at the same time (the intro effect).
 * Returns the longest segment length.
 */
function perSegmentDistances(geo: LineSegmentsGeometry): number {
  const start = geo.attributes.instanceStart;
  const end = geo.attributes.instanceEnd;
  const d = new Float32Array(start.count * 2);
  const a = new Vector3();
  const b = new Vector3();
  let max = 0;
  for (let i = 0; i < start.count; i++) {
    a.fromBufferAttribute(start, i);
    b.fromBufferAttribute(end, i);
    const len = a.distanceTo(b);
    d[i * 2 + 1] = len;
    max = Math.max(max, len);
  }
  const buf = new InstancedInterleavedBuffer(d, 2, 1);
  geo.setAttribute('instanceDistanceStart', new InterleavedBufferAttribute(buf, 1, 0));
  geo.setAttribute('instanceDistanceEnd', new InterleavedBufferAttribute(buf, 1, 1));
  return max;
}
