/* The guides: the way up in each part of life, step by step, with the sign that it is time for the next one. */
import { templateOf } from '../logic/goalbook.ts';
import { openGoals } from '../logic/goals.ts';
import { GUIDES, guideOf, type Guide } from '../logic/guides.ts';
import { state } from './core.ts';
import { esc } from './dom.ts';
import { head, ICON, source } from './parts.ts';
import { openSheet } from './sheet.ts';

export const shownGuides = () => GUIDES.filter((g) => state.shiftWork || !g.duty);
const card = (g: Guide) => `<li data-key="gd:${g.id}"><button class="guide-card" data-act="guide" data-id="${g.id}" style="--c:var(--a${g.area})"><span class="ic">${ICON.guides}</span><span><b>${esc(g.title)}</b><small>${esc(g.line)}</small><em>${g.stages.length} trepte</em></span></button></li>`;

export function guidesHtml(): string {
  return `${head('Ghiduri', 'Drumul în sus, pe trepte, cu semnul că e timpul pentru următoarea')}
<ul class="guide-grid">${shownGuides().map(card).join('')}</ul>
<p class="hint">Ce au găsit studiile e spus ca atare; unde e doar o regulă des folosită, scrie că e. Lucrările sunt în fiecare ghid și în Setări.</p>`;
}

export function guideSheet(id: string): void { openSheet(() => guideHtml(id)); }
function guideHtml(id: string): string {
  const g = guideOf(id);
  if (!g) return '';
  const goals = g.goals.flatMap((x) => { const t = templateOf(x); return t && (state.shiftWork || !t.duty) ? [t] : []; }), mine = openGoals(state);
  return `<header class="title"><div><h2>${esc(g.title)}</h2><p>${esc(g.line)}</p></div></header>
<ol class="ladder" style="--c:var(--a${g.area})">${g.stages.map((s, i) => `<li><i>${i + 1}</i><div><b>${esc(s.name)}</b><ul class="notes">${s.what.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>${s.next ? `<p class="hint next">${esc(s.next)}</p>` : ''}</div></li>`).join('')}</ol>
${g.notes?.length ? `<ul class="notes">${g.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
${goals.length ? `<section class="part"><h3>Obiective care urmează ghidul</h3><ul class="rows">${goals.map((t) => `<li class="seed" data-key="gg:${t.id}"><div class="line"><span><b>${esc(t.name)}</b><small>${esc(t.line)}</small></span></div>${mine.some((x) => x.seed === t.id) ? '<small class="have">Îl ai</small>' : `<button class="pill" data-act="template" data-id="${t.id}">Adaugă</button>`}</li>`).join('')}</ul></section>` : ''}
<section class="part"><h3>De unde știm</h3><p class="sources">${g.sources.map(([name, link]) => source(name, link)).join('')}</p></section>`;
}
