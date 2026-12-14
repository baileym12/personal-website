// Maps page scroll to a continuous teardown stage and finds the content item
// currently being read. Section k's transition runs while its top travels from
// just below the reading line up to it, so parts move as a section arrives and
// hold still while it is read.

export interface ScrollState {
  /** Continuous stage, 0..6. */
  stage: number;
  /** 0..1 page progress. */
  progress: number;
  /** Deepest [data-part] element under the reading line. */
  active: HTMLElement | null;
  /** Section id under the reading line. */
  section: string | null;
}

interface Span {
  start: number;
  end: number;
}

export class ScrollDriver {
  private spans: Span[] = [];
  private sections: HTMLElement[];
  private content: HTMLElement;
  private frame = 0;
  state: ScrollState = { stage: 0, progress: 0, active: null, section: null };

  constructor(private onChange: (s: ScrollState) => void) {
    this.sections = [...document.querySelectorAll<HTMLElement>('[data-stage]')];
    this.content = document.querySelector<HTMLElement>('.content')!;
    this.measure();
    const schedule = () => {
      if (!this.frame) this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.update();
      });
    };
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', () => {
      this.measure();
      schedule();
    });
    new ResizeObserver(() => {
      this.measure();
      schedule();
    }).observe(this.content);
    this.update();
  }

  /** Y (viewport px) of the line the reader is looking at. */
  readingLine(): number {
    const css = getComputedStyle(document.documentElement);
    const bar = parseFloat(css.getPropertyValue('--bar-h')) || 56;
    const band = document.querySelector<HTMLElement>('.pane')!.getBoundingClientRect();
    const top = innerWidth < 1024 ? band.bottom : bar;
    return top + (innerHeight - top) * 0.32;
  }

  measure(): void {
    const line = this.readingLine();
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    const travel = innerHeight * 0.55;
    this.spans = this.sections.slice(1).map((el) => {
      const top = el.getBoundingClientRect().top + scrollY;
      const end = Math.min(top - line, maxScroll);
      return { start: end - travel, end };
    });
  }

  private update(): void {
    const y = scrollY;
    let stage = 0;
    for (const s of this.spans) stage += Math.min(1, Math.max(0, (y - s.start) / (s.end - s.start)));

    const line = this.readingLine();
    const cr = this.content.getBoundingClientRect();
    const x = cr.left + Math.min(cr.width * 0.5, 240);
    const hit = document.elementFromPoint(x, line);
    const active = (hit?.closest('[data-part]') as HTMLElement | null) ?? null;
    const section = (hit?.closest('[data-stage]') as HTMLElement | null)?.id ?? null;
    const max = document.documentElement.scrollHeight - innerHeight;

    this.state = { stage, progress: max > 0 ? y / max : 0, active, section };
    this.onChange(this.state);
  }
}
