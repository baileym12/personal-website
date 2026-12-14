// Standalone jet viewer for tuning geometry and the teardown (dev only).
// Query params: ?s=<stage>&az=<deg>&el=<deg>&focus=<id,id>&nointro
import GUI from 'lil-gui';
import { JetStage } from './scene/stage';
import { PARTS } from './jet/parts';

const q = new URLSearchParams(location.search);
const stage = new JetStage(document.querySelector('canvas')!, { lite: false, intro: !q.has('nointro') });
const s = Number(q.get('s') ?? 0);
stage.s = s;
stage.setTarget(s);
if (q.get('focus')) stage.setFocus(q.get('focus')!.split(','));
(window as unknown as { stage: JetStage }).stage = stage;

if (!q.has('nogui')) {
  const gui = new GUI();
  const state = { stage: s, focus: '' };
  gui.add(state, 'stage', 0, 6, 0.01).onChange((v: number) => stage.setTarget(v));
  gui.add(state, 'focus', ['', ...PARTS.map((p) => p.id)]).onChange((v: string) => stage.setFocus(v ? [v] : []));
}
