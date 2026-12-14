// Renders src/data/site.ts into static HTML at build time (via the Vite plugin
// in vite.config.ts). Everything a reader or crawler needs is in the HTML; the
// 3D jet is an enhancement on top.

import {
  about,
  education,
  hero,
  person,
  projects,
  roles,
  skills,
  type Diagram,
  type Project,
} from '../data/site';
import { PART_BY_ID } from '../jet/parts';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const pad = (n: number) => String(n).padStart(2, '0');

function tag(parts: string[]): string {
  const p = PART_BY_ID.get(parts[0]);
  if (!p) return '';
  return `<span class="tag mono" aria-hidden="true">P/N ${p.pn}</span>`;
}

function partAttr(parts: string[]): string {
  return parts.length ? ` data-part="${parts.join(',')}"` : '';
}

function head(num: number, title: string, parts: string[], extra = ''): string {
  return `<header class="sec__head">
      <span class="sec__num mono">${pad(num)}</span>
      <h2>${esc(title)}</h2>
      ${extra}${tag(parts)}
    </header>`;
}

function chips(items: string[]): string {
  return `<ul class="chips mono" aria-label="Stack">${items.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
}

const ext = 'target="_blank" rel="noopener"';

export function renderHero(): string {
  return `<section id="top" class="hero" data-stage="0">
    <p class="hero__kicker mono">DWG NO. BTM-12 <span>/</span> ${esc(person.role)} · ${esc(person.location)}</p>
    <h1><span class="hero__name">${esc(person.name)}</span><span class="hero__line">${esc(hero.headline)}</span></h1>
    <p class="hero__sub">${esc(hero.sub)}</p>
    <div class="hero__cta">
      <a class="btn" href="mailto:${person.email}">Get in touch <span aria-hidden="true">→</span></a>
      <a class="btn btn--ghost" href="${person.resume}" ${ext}>Résumé (PDF) <span aria-hidden="true">↗</span></a>
    </div>
    <dl class="titleblock">
      ${hero.facts
        .map(
          (f) => `<div><dt class="mono">${esc(f.k)}</dt><dd>${esc(f.v)}<small>${esc(f.s)}</small></dd></div>`,
        )
        .join('\n      ')}
    </dl>
    <p class="hero__scroll mono" aria-hidden="true">Scroll to disassemble <span>↓</span></p>
  </section>`;
}

export function renderAbout(): string {
  return `<section id="about" class="sec" data-stage="1"${partAttr(about.part)}>
    ${head(1, 'About', about.part)}
    <p class="lead">${esc(about.lead)}</p>
    ${about.body.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
  </section>`;
}

export function renderExperience(): string {
  const rows = roles
    .map(
      (r) => `<li class="row"${partAttr(r.part)}>
        <div class="row__meta mono"><span class="row__when"><b>${esc(r.start)}</b> – ${esc(r.end)}</span></div>
        <div class="row__body">
          <div class="row__head"><h3>${esc(r.title)}</h3>${tag(r.part)}</div>
          <p class="row__org">${esc(r.org)} <span>· ${esc(r.place)}</span></p>
          <ul class="row__list">${r.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
          ${chips(r.stack)}
        </div>
      </li>`,
    )
    .join('\n      ');
  const extra = `<a class="sec__aside mono" href="${person.resume}" ${ext}>PDF ↗</a>`;
  return `<section id="experience" class="sec" data-stage="2" data-part="engineL,engineR,nozzleL,nozzleR,intakeL,intakeR">
    ${head(2, 'Experience', ['engineL'], extra)}
    <ol class="sheet">
      ${rows}
    </ol>
  </section>`;
}

function diagram(d: Diagram, id: string): string {
  const H = 46;
  const byId = new Map(d.nodes.map((n) => [n.id, n]));
  const center = (n: (typeof d.nodes)[number]) => [n.x + n.w / 2, n.y + H / 2];
  const edgePoint = (n: (typeof d.nodes)[number], dx: number, dy: number) => {
    const [cx, cy] = center(n);
    const t = Math.min(n.w / 2 / Math.abs(dx || 1e-9), H / 2 / Math.abs(dy || 1e-9));
    return [cx + dx * t, cy + dy * t];
  };
  const edges = d.edges
    .map((e) => {
      const a = byId.get(e.from)!;
      const b = byId.get(e.to)!;
      const [ax, ay] = center(a);
      const [bx, by] = center(b);
      const len = Math.hypot(bx - ax, by - ay);
      const dx = (bx - ax) / len;
      const dy = (by - ay) / len;
      const [x1, y1] = edgePoint(a, dx, dy);
      const [x2, y2] = edgePoint(b, -dx, -dy);
      const label = e.label
        ? `<text class="d-elabel" x="${((x1 + x2) / 2).toFixed(1)}" y="${((y1 + y2) / 2 - 5).toFixed(1)}">${esc(e.label)}</text>`
        : '';
      return `<line class="d-edge${e.dashed ? ' d-edge--dash' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${(x2 - dx * 3).toFixed(1)}" y2="${(y2 - dy * 3).toFixed(1)}" marker-end="url(#arrow-${id})"/>${label}`;
    })
    .join('');
  const nodes = d.nodes
    .map(
      (n) => `<g class="d-node${n.accent ? ' d-node--accent' : ''}">
        <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${H}"/>
        <text class="d-label" x="${n.x + n.w / 2}" y="${n.y + 20}">${esc(n.label)}</text>
        ${n.sub ? `<text class="d-sub" x="${n.x + n.w / 2}" y="${n.y + 35}">${esc(n.sub)}</text>` : ''}
      </g>`,
    )
    .join('');
  return `<figure class="diagram">
          <svg viewBox="0 0 ${d.w} ${d.h}" role="img" aria-label="${esc(d.caption)}">
            <defs><marker id="arrow-${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z"/></marker></defs>
            ${edges}${nodes}
          </svg>
          <figcaption class="mono">${esc(d.caption)}</figcaption>
        </figure>`;
}

function project(p: Project, i: number): string {
  return `<li${partAttr(p.part)}>
        <details class="proj" id="${p.id}">
          <summary>
            <span class="proj__toggle" aria-hidden="true"></span>
            <h3><span class="proj__n mono">${pad(i + 1)}</span>${esc(p.title)}</h3>
            ${tag(p.part)}
            <span class="proj__sum">${esc(p.summary)}</span>
          </summary>
          <div class="proj__body">
            ${diagram(p.diagram, String(i))}
            <dl class="proj__spec">
              <div><dt class="mono">Problem</dt><dd>${esc(p.problem)}</dd></div>
              <div><dt class="mono">Approach</dt><dd><ul>${p.approach.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></dd></div>
              <div><dt class="mono">Outcome</dt><dd>${esc(p.outcome)}</dd></div>
            </dl>
            <div class="proj__foot">
              ${chips(p.stack)}
              <a class="u mono" href="${p.link.href}" ${ext}>${esc(p.link.label)} ↗</a>
            </div>
          </div>
        </details>
      </li>`;
}

export function renderProjects(): string {
  return `<section id="projects" class="sec" data-stage="3" data-part="doorL,doorR">
    ${head(3, 'Projects', ['doorL'])}
    <p class="sec__intro">Each project is a payload in the internal bay. Open one for the problem, approach, and architecture.</p>
    <ol class="projects">
      ${projects.map(project).join('\n      ')}
    </ol>
  </section>`;
}

export function renderEducation(): string {
  const rows = education
    .map(
      (e) => `<li class="row row--edu"${partAttr(e.part)}>
        <div class="row__meta mono"><span class="row__when">${esc(e.when)}</span><span class="row__gpa"><strong>${esc(e.gpa)}</strong> GPA</span></div>
        <div class="row__body">
          <div class="row__head"><h3>${esc(e.school)}</h3>${tag(e.part)}</div>
          <p class="row__org">${esc(e.degree)}</p>
        </div>
      </li>`,
    )
    .join('\n      ');
  return `<section id="education" class="sec" data-stage="4" data-part="wingL,wingR">
    ${head(4, 'Education', ['wingL'])}
    <ol class="sheet">
      ${rows}
    </ol>
  </section>`;
}

export function renderSkills(): string {
  let item = 0;
  const rows = skills
    .map(
      (g) => `<tr>
          <td class="mono">${pad(++item)}</td>
          <th scope="row">${esc(g.name)}</th>
          <td><ul class="bom__items">${g.items.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></td>
          <td class="mono bom__qty">${g.items.length}</td>
        </tr>`,
    )
    .join('\n        ');
  return `<section id="skills" class="sec" data-stage="5">
    ${head(5, 'Skills', [], '<span class="tag mono" aria-hidden="true">Bill of materials</span>')}
    <table class="bom">
      <thead class="mono"><tr><th scope="col">Item</th><th scope="col">Assembly</th><th scope="col">Components</th><th scope="col">Qty</th></tr></thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
    <aside class="package">
      <div>
        <p class="mono">Technical data package</p>
        <p>The full résumé as a one-page PDF.</p>
      </div>
      <a class="btn" href="${person.resume}" ${ext}>Download résumé <span aria-hidden="true">↗</span></a>
    </aside>
    <p class="inspect-hint mono" aria-hidden="true">Fully exploded. Drag the model to rotate it, or hover a part to inspect it.</p>
  </section>`;
}

export function renderContact(): string {
  const year = new Date().getFullYear();
  return `<section id="contact" class="sec contact" data-stage="6">
    ${head(6, 'Contact', [])}
    <p class="contact__line">Building something that has to hold up? <em>Let's talk.</em></p>
    <a class="contact__mail" href="mailto:${person.email}">${esc(person.email)}</a>
    <ul class="contact__links mono">
      <li><a class="u" href="${person.github}" ${ext}>GitHub ↗</a></li>
      <li><a class="u" href="${person.linkedin}" ${ext}>LinkedIn ↗</a></li>
      <li><a class="u" href="${person.resume}" ${ext}>Résumé ↗</a></li>
    </ul>
    <footer class="foot mono">
      <span>© ${year} ${esc(person.name)}</span>
      <span>BTM-12 is an original design, generated in code with three.js</span>
    </footer>
  </section>`;
}

export function renderMain(): string {
  return [renderHero(), renderAbout(), renderExperience(), renderProjects(), renderEducation(), renderSkills(), renderContact()].join('\n\n  ');
}

export function renderJsonLd(): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    url: person.url,
    email: `mailto:${person.email}`,
    jobTitle: person.role,
    worksFor: { '@type': 'Organization', name: 'Naval Information Warfare Center Atlantic' },
    alumniOf: education.map((e) => ({ '@type': 'CollegeOrUniversity', name: e.school.split(',')[0] })),
    sameAs: [person.github, person.linkedin],
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}
