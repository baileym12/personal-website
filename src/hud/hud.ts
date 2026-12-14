// Overlay instruments for the jet: the leader line from the item being read to
// its part, the corner readouts, and the hover-inspect callout.

import type { JetStage } from '../scene/stage';

const $ = <T extends Element>(sel: string) => document.querySelector<T>(sel)!;

export class Hud {
  private svg = $<SVGSVGElement>('.leader');
  private path = $<SVGPathElement>('.leader__path');
  private ring = $<SVGCircleElement>('.leader__ring');
  private dot = $<SVGCircleElement>('.leader__dot');
  private label = $<SVGTextElement>('.leader__label');
  private callout = $<HTMLElement>('.callout');
  private pane = $<HTMLElement>('.pane');
  private readouts = new Map<string, HTMLElement>();
  private source: HTMLElement | null = null;
  private parts: string[] = [];
  private lastReadout = 0;
  private progress = 0;

  constructor(private stage: JetStage) {
    document.querySelectorAll<HTMLElement>('[data-hud]').forEach((el) => this.readouts.set(el.dataset.hud!, el));
    stage.onHover = (id) => this.showCallout(id);
  }

  setProgress(p: number): void {
    this.progress = p;
  }

  /** Point the leader at the parts of `el` (or hide it when null). */
  setSource(el: HTMLElement | null): void {
    if (el === this.source) return;
    this.source = el;
    this.parts = el?.dataset.part?.split(',').filter(Boolean) ?? [];
    this.stage.setFocus(this.parts);
    document.querySelectorAll('.is-active').forEach((n) => n.classList.remove('is-active'));
    el?.classList.add('is-active');
    // Restart the draw-on animation for the new target.
    this.svg.classList.add('draw');
    void this.svg.getBoundingClientRect();
    this.svg.classList.remove('draw');
    this.update();
  }

  /** Called every rendered frame and on scroll. */
  update(): void {
    this.updateLeader();
    this.updateCallout();
    const now = performance.now();
    if (now - this.lastReadout > 120) {
      this.lastReadout = now;
      this.updateReadouts();
    }
  }

  private updateLeader(): void {
    const id = this.parts[0];
    const target = id && !this.stage.hover ? this.stage.project(id) : null;
    const el = this.source;
    if (!target || !el || !target.inView || innerWidth < 1024) {
      this.svg.classList.remove('on');
      return;
    }
    const tag = el.querySelector<HTMLElement>('.tag') ?? el;
    const tr = tag.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const pr = this.pane.getBoundingClientRect();
    const topLimit = pr.top + 24;
    const bottomLimit = Math.min(innerHeight - 24, er.bottom - 8);
    const tagVisible = tr.top > topLimit && tr.bottom < innerHeight - 24;
    let sx: number;
    let sy: number;
    if (tagVisible) {
      sx = tr.right + 8;
      sy = tr.top + tr.height / 2;
    } else {
      sx = pr.left;
      sy = Math.max(topLimit, Math.min(bottomLimit, tr.top + tr.height / 2));
      if (er.bottom < topLimit + 40) {
        this.svg.classList.remove('on');
        return;
      }
    }
    const kx = pr.left + 36;
    const d = `M${sx.toFixed(1)} ${sy.toFixed(1)} H${Math.max(sx, kx).toFixed(1)} L${target.x.toFixed(1)} ${target.y.toFixed(1)}`;
    this.path.setAttribute('d', d);
    this.ring.setAttribute('cx', target.x.toFixed(1));
    this.ring.setAttribute('cy', target.y.toFixed(1));
    this.dot.setAttribute('cx', target.x.toFixed(1));
    this.dot.setAttribute('cy', target.y.toFixed(1));

    const info = this.stage.partInfo(id)!;
    const extra = this.parts.length > 1 ? ` +${this.parts.length - 1}` : '';
    this.label.textContent = `${info.pn} ${info.name.toUpperCase()}${extra}`;
    const right = target.x > pr.right - 220;
    this.label.setAttribute('x', (target.x + (right ? -14 : 14)).toFixed(1));
    this.label.setAttribute('y', (target.y - 12).toFixed(1));
    this.label.setAttribute('text-anchor', right ? 'end' : 'start');
    this.svg.classList.add('on');
  }

  private showCallout(id: string | null): void {
    const info = id ? this.stage.partInfo(id) : null;
    if (!info) {
      this.callout.hidden = true;
      return;
    }
    this.callout.innerHTML = '';
    const b = document.createElement('b');
    b.textContent = `P/N ${info.pn} · ${info.group}`;
    const strong = document.createElement('strong');
    strong.textContent = info.name;
    const p = document.createElement('p');
    p.textContent = info.spec;
    this.callout.append(b, strong, p);
    this.callout.hidden = false;
    this.updateCallout();
  }

  private updateCallout(): void {
    const id = this.stage.hover;
    if (!id || this.callout.hidden) return;
    const pt = this.stage.project(id);
    if (!pt) return;
    const pr = this.pane.getBoundingClientRect();
    let x = pt.x - pr.left;
    const flip = x > pr.width - 280;
    if (flip) x -= 290;
    this.callout.style.left = `${Math.max(12, x)}px`;
    this.callout.style.top = `${Math.max(60, Math.min(pr.height - 60, pt.y - pr.top))}px`;
  }

  private updateReadouts(): void {
    const set = (k: string, v: string) => {
      const el = this.readouts.get(k);
      if (el && el.textContent !== v) el.textContent = v;
    };
    const az = ((Math.round(this.stage.azimuth) % 360) + 360) % 360;
    const el = Math.round(this.stage.elevation);
    set('az', String(az).padStart(3, '0'));
    set('el', `${el >= 0 ? '+' : '-'}${String(Math.abs(el)).padStart(2, '0')}`);
    set('stage', this.stage.s.toFixed(2));
    set('scroll', String(Math.round(this.progress * 100)).padStart(3, '0'));
    set('frame', this.stage.frameMs.toFixed(1));
    set('view', this.stage.view);
    const id = this.stage.hover ?? this.parts[0];
    const info = id ? this.stage.partInfo(id) : null;
    set('pn', info ? `P/N ${info.pn}` : 'P/N ---');
  }
}
