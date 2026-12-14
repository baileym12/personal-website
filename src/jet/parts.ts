// Part catalog and teardown choreography for the BTM-12.
//
// Stages (one per page section):
//   0 hero · 1 about · 2 experience · 3 projects · 4 education · 5 skills · 6 contact
//
// Each part has keyframes [stage, offset, rotation]. A part holds its previous
// key until one stage before the next key, then eases into it, so motion happens
// while a section scrolls in and holds while it is being read. Every part
// returns home at stage 6.

export type Vec3 = [number, number, number];

export interface PartKey {
  stage: number;
  pos: Vec3;
  rot?: Vec3;
}

export interface PartInfo {
  id: string;
  pn: string;
  name: string;
  spec: string;
  group: string;
  keys: PartKey[];
}

const L = 1;
const R = -1;

function side(s: number, k: PartKey[]): PartKey[] {
  return k.map((key) => ({
    stage: key.stage,
    pos: [key.pos[0], key.pos[1], key.pos[2] * s],
    rot: key.rot ? [key.rot[0] * s, key.rot[1] * s, key.rot[2]] : undefined,
  }));
}

const HOME: [number, number, number] = [0, 0, 0];

const engine: PartKey[] = [
  { stage: 2, pos: [-1.5, -0.15, 0.55] },
  { stage: 3, pos: HOME },
  { stage: 5, pos: [-1.9, -0.25, 0.8] },
];
const nozzle: PartKey[] = [
  { stage: 2, pos: [-2.9, -0.15, 0.55] },
  { stage: 3, pos: HOME },
  { stage: 5, pos: [-3.5, -0.25, 0.8] },
];
const intake: PartKey[] = [
  { stage: 2, pos: [0.35, 0, 0.85] },
  { stage: 3, pos: HOME },
  { stage: 5, pos: [0.5, 0, 1.1] },
];
const door: PartKey[] = [
  { stage: 3, pos: [0, -0.05, 0.08], rot: [-1.85, 0, 0] },
  { stage: 4, pos: HOME },
  { stage: 5, pos: [0, -0.35, 0.35], rot: [-1.85, 0, 0] },
];
const wing: PartKey[] = [
  { stage: 4, pos: [-0.15, 0.05, 1.5] },
  { stage: 5, pos: [-0.3, 0.1, 1.9] },
];
const tail: PartKey[] = [
  { stage: 4, pos: [-0.35, 0.75, 0.55] },
  { stage: 5, pos: [-0.5, 1.0, 0.75] },
];
const stab: PartKey[] = [
  { stage: 4, pos: [-0.9, -0.05, 1.05] },
  { stage: 5, pos: [-1.3, -0.1, 1.4] },
];

function payload(i: number): PartKey[] {
  const z = [0.55, 1.35, -0.55, -1.35][i];
  const x = [0.35, -0.35, 0.35, -0.35][i];
  return [
    { stage: 3, pos: [x, -1.35 - (i % 2) * 0.3, z - [0.15, 0.4, -0.15, -0.4][i]] },
    { stage: 4, pos: HOME },
    { stage: 5, pos: [x, -1.5 - (i % 2) * 0.3, z * 1.1 - [0.15, 0.4, -0.15, -0.4][i]] },
  ];
}

export const PARTS: PartInfo[] = [
  {
    id: 'radome', pn: '100-01', name: 'Radome', group: 'Forward fuselage',
    spec: 'Faceted dielectric nose cone. Houses the forward sensor aperture.',
    keys: [{ stage: 5, pos: [1.9, 0, 0] }],
  },
  {
    id: 'fwdFuselage', pn: '110-01', name: 'Forward fuselage', group: 'Forward fuselage',
    spec: 'Cockpit section with diamond-chine cross-section.',
    keys: [{ stage: 5, pos: [0.85, 0, 0] }],
  },
  {
    id: 'canopy', pn: '120-01', name: 'Canopy', group: 'Crew station',
    spec: 'Single-piece faceted canopy. Lifts clear for crew access.',
    keys: [
      { stage: 1, pos: [0.25, 1.15, 0], rot: [0, 0, 0.22] },
      { stage: 2, pos: HOME },
      { stage: 5, pos: [1.1, 1.5, 0], rot: [0, 0, 0.22] },
    ],
  },
  {
    id: 'seat', pn: '130-01', name: 'Crew seat', group: 'Crew station',
    spec: 'Operator station. The person behind the work.',
    keys: [
      { stage: 1, pos: [0, 0.5, 0] },
      { stage: 2, pos: HOME },
      { stage: 5, pos: [0.95, 0.75, 0] },
    ],
  },
  {
    id: 'ctrFuselage', pn: '200-01', name: 'Center fuselage', group: 'Center fuselage',
    spec: 'Primary structure. Carries the wings, intakes, and internal bay.',
    keys: [],
  },
  {
    id: 'intakeL', pn: '210-01', name: 'Intake, left', group: 'Propulsion',
    spec: 'Caret inlet. Shields the compressor face from direct view.',
    keys: side(L, intake),
  },
  {
    id: 'intakeR', pn: '210-02', name: 'Intake, right', group: 'Propulsion',
    spec: 'Caret inlet. Shields the compressor face from direct view.',
    keys: side(R, intake),
  },
  {
    id: 'doorL', pn: '220-01', name: 'Bay door, left', group: 'Internal bay',
    spec: 'Hinged bay door, outboard hinge line.',
    keys: side(L, door),
  },
  {
    id: 'doorR', pn: '220-02', name: 'Bay door, right', group: 'Internal bay',
    spec: 'Hinged bay door, outboard hinge line.',
    keys: side(R, door),
  },
  {
    id: 'payload0', pn: '230-01', name: 'Payload 01', group: 'Internal bay',
    spec: 'Threat Detection Lab.', keys: payload(0),
  },
  {
    id: 'payload1', pn: '230-02', name: 'Payload 02', group: 'Internal bay',
    spec: 'Corporate Attack Lab.', keys: payload(1),
  },
  {
    id: 'payload2', pn: '230-03', name: 'Payload 03', group: 'Internal bay',
    spec: 'Python Credential Manager.', keys: payload(2),
  },
  {
    id: 'payload3', pn: '230-04', name: 'Payload 04', group: 'Internal bay',
    spec: 'COBOL-to-Java Migration.', keys: payload(3),
  },
  {
    id: 'aftFuselage', pn: '300-01', name: 'Aft fuselage', group: 'Aft fuselage',
    spec: 'Engine bay cover and tail structure attach points.',
    keys: [
      { stage: 2, pos: [-0.25, 0.8, 0] },
      { stage: 3, pos: HOME },
      { stage: 5, pos: [-0.7, 1.05, 0] },
    ],
  },
  {
    id: 'engineL', pn: '310-01', name: 'Engine, left', group: 'Propulsion',
    spec: 'Low-bypass turbofan. Compressor, combustor, turbine.',
    keys: side(L, engine),
  },
  {
    id: 'engineR', pn: '310-02', name: 'Engine, right', group: 'Propulsion',
    spec: 'Low-bypass turbofan. Compressor, combustor, turbine.',
    keys: side(R, engine),
  },
  {
    id: 'nozzleL', pn: '320-01', name: 'Nozzle, left', group: 'Propulsion',
    spec: 'Two-dimensional vectoring nozzle.',
    keys: side(L, nozzle),
  },
  {
    id: 'nozzleR', pn: '320-02', name: 'Nozzle, right', group: 'Propulsion',
    spec: 'Two-dimensional vectoring nozzle.',
    keys: side(R, nozzle),
  },
  {
    id: 'wingL', pn: '400-01', name: 'Wing, left', group: 'Lifting surfaces',
    spec: 'Swept trapezoidal wing, diamond airfoil.',
    keys: side(L, wing),
  },
  {
    id: 'wingR', pn: '400-02', name: 'Wing, right', group: 'Lifting surfaces',
    spec: 'Swept trapezoidal wing, diamond airfoil.',
    keys: side(R, wing),
  },
  {
    id: 'tailL', pn: '410-01', name: 'Vertical tail, left', group: 'Lifting surfaces',
    spec: 'Canted 27° outboard for reduced side signature.',
    keys: side(L, tail),
  },
  {
    id: 'tailR', pn: '410-02', name: 'Vertical tail, right', group: 'Lifting surfaces',
    spec: 'Canted 27° outboard for reduced side signature.',
    keys: side(R, tail),
  },
  {
    id: 'stabL', pn: '420-01', name: 'Stabilator, left', group: 'Lifting surfaces',
    spec: 'All-moving horizontal tail.',
    keys: side(L, stab),
  },
  {
    id: 'stabR', pn: '420-02', name: 'Stabilator, right', group: 'Lifting surfaces',
    spec: 'All-moving horizontal tail.',
    keys: side(R, stab),
  },
];

export const PART_BY_ID = new Map(PARTS.map((p) => [p.id, p]));

export const FINAL_STAGE = 6;

// Camera pose per stage: azimuth/elevation in degrees around `target`.
// Azimuth 0 looks at the nose head-on, 90 is the left side.
export interface CamKey {
  az: number;
  el: number;
  dist: number;
  target: Vec3;
  view: string;
}

export const CAMERA: CamKey[] = [
  { az: 38, el: 20, dist: 20, target: [-0.4, 0, 0], view: 'ISO 3/4 FWD' },
  { az: 42, el: 26, dist: 13, target: [1.2, 0.5, 0], view: 'DETAIL A: CREW STATION' },
  { az: 140, el: 18, dist: 19, target: [-3.2, 0.1, 0], view: 'ISO 3/4 AFT' },
  { az: 68, el: -32, dist: 18, target: [-0.7, -1.0, 0], view: 'VIEW B: LOWER' },
  { az: 90, el: 89, dist: 24, target: [-1.2, 0, 0], view: 'PLAN VIEW' },
  { az: 32, el: 28, dist: 23.5, target: [-0.6, -0.1, 0], view: 'EXPLODED ISO' },
  { az: 28, el: 14, dist: 20, target: [-0.4, 0, 0], view: 'ISO 3/4 FWD' },
];

function smooth(t: number): number {
  t = Math.min(1, Math.max(0, t));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Offset and rotation of a part at continuous stage `s`. */
export function poseAt(part: PartInfo, s: number, out: { pos: Vec3; rot: Vec3 }): void {
  const keys: PartKey[] = [...part.keys, { stage: FINAL_STAGE, pos: [0, 0, 0], rot: [0, 0, 0] }];
  let prevPos: Vec3 = [0, 0, 0];
  let prevRot: Vec3 = [0, 0, 0];
  for (const k of keys) {
    const rot = k.rot ?? [0, 0, 0];
    const t = smooth(s - (k.stage - 1));
    if (t < 1) {
      for (let i = 0; i < 3; i++) {
        out.pos[i] = prevPos[i] + (k.pos[i] - prevPos[i]) * t;
        out.rot[i] = prevRot[i] + (rot[i] - prevRot[i]) * t;
      }
      return;
    }
    prevPos = k.pos;
    prevRot = rot;
  }
  out.pos = [...prevPos];
  out.rot = [...prevRot];
}

/** Camera pose at continuous stage `s`, eased between neighbouring stages. */
export function cameraAt(s: number): Omit<CamKey, 'view'> {
  const i = Math.max(0, Math.min(CAMERA.length - 2, Math.floor(s)));
  const t = smooth(s - i);
  const a = CAMERA[i];
  const b = CAMERA[i + 1];
  const mix = (x: number, y: number) => x + (y - x) * t;
  return {
    az: mix(a.az, b.az),
    el: mix(a.el, b.el),
    dist: mix(a.dist, b.dist),
    target: [mix(a.target[0], b.target[0]), mix(a.target[1], b.target[1]), mix(a.target[2], b.target[2])],
  };
}
