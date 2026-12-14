import './styles/main.css';
import { ScrollDriver, type ScrollState } from './scroll/driver';

const root = document.documentElement;
const narrow = matchMedia('(max-width: 1023px)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

// Nav highlight for the section being read.
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.bar nav a[href^="#"]')];
let lastSection: string | null = null;
function syncNav(section: string | null): void {
  if (section === lastSection) return;
  lastSection = section;
  navLinks.forEach((a) => a.classList.toggle('active', a.hash === `#${section}`));
}

// Content-only scroll handling: nav highlight and the active item's tag.
function markActive(s: ScrollState): void {
  syncNav(s.section);
  document.querySelectorAll('.is-active').forEach((n) => n !== s.active && n.classList.remove('is-active'));
  s.active?.classList.add('is-active');
}

let onScroll = markActive;
const driver = new ScrollDriver((s) => onScroll(s));

type Stage = import('./scene/stage').JetStage;
let stage: Stage | null = null;

async function start3d(): Promise<void> {
  const [{ JetStage }, { Hud }] = await Promise.all([import('./scene/stage'), import('./hud/hud')]);
  const canvas = document.querySelector<HTMLCanvasElement>('.pane__canvas')!;
  const jet = new JetStage(canvas, { lite: narrow || coarse, intro: true });
  const hud = new Hud(jet);
  jet.onFrame = () => hud.update();
  stage = jet;

  run3d = (s) => {
    syncNav(s.section);
    jet.setTarget(s.stage);
    hud.setProgress(s.progress);
    hud.setSource(s.active);
    hud.update();
  };

  if (!coarse) {
    addEventListener(
      'pointermove',
      (e) => animating && jet.setParallax((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1),
      { passive: true },
    );
  }
}

let run3d: (s: ScrollState) => void = markActive;

// The animation runs by default. The motion control turns it off (and back on);
// the choice is remembered. ?static in the URL also starts with it off.
const PREF = 'btm12-motion';
const motion = document.querySelector<HTMLElement>('.motion')!;
const motionText = motion.querySelector('span')!;
const motionButton = motion.querySelector('button')!;
let animating = false;

function setMotionUi(on: boolean, message = ''): void {
  motionText.textContent = message;
  motionText.hidden = !message;
  motionButton.textContent = on ? 'Disable animation' : 'Enable animation';
  motionButton.setAttribute('aria-pressed', String(!on));
  motion.hidden = false;
}

async function enable(): Promise<void> {
  animating = true;
  setMotionUi(true);
  try {
    if (!stage) await start3d();
    else stage.resume();
    if (!animating) {
      stage?.pause(); // disabled while loading
      return;
    }
    root.classList.add('js-3d');
    onScroll = run3d;
    onScroll(driver.state);
  } catch (err) {
    console.error(err);
    animating = false;
    root.classList.remove('js-3d');
    onScroll = markActive;
    setMotionUi(false, 'The 3D model failed to load.');
    motionButton.hidden = true;
  }
}

function disable(): void {
  animating = false;
  stage?.pause();
  root.classList.remove('js-3d');
  document.querySelector('.leader')!.classList.remove('on');
  (document.querySelector('.callout') as HTMLElement).hidden = true;
  onScroll = markActive;
  onScroll(driver.state);
  setMotionUi(false);
}

motionButton.addEventListener('click', () => {
  if (animating) {
    localStorage.setItem(PREF, 'off');
    disable();
  } else {
    localStorage.setItem(PREF, 'on');
    void enable();
  }
});

if (!webglAvailable()) {
  setMotionUi(false, 'Static view: WebGL is unavailable in this browser.');
  motionButton.hidden = true;
} else if (localStorage.getItem(PREF) === 'off' || new URLSearchParams(location.search).has('static')) {
  disable();
} else {
  void enable();
}
