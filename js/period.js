// Ciclo menstrual: registro, calendário e previsões. Tudo fica só no aparelho.
import * as C from './calc.js';
import { D } from './db.js';
import { SCH, edit } from './schemas.js';
import { esc, today, fDate, fMonth, plural, toast } from './ui.js';
import { S, page, card, add, empty, btn, stat, listOf, render } from './app.js';

const starts = () => [...D.periods].sort((a, b) => a.start.localeCompare(b.start));
const lenOf = p => (p.end ? C.diffDays(p.start, p.end) + 1 : null);

export function periodStats() {
  const all = starts(), last = all[all.length - 1];
  // Intervalos fora de 15 a 60 dias costumam ser registro faltando e não entram na média.
  const gaps = all.slice(1).map((p, i) => C.diffDays(all[i].start, p.start)).filter(n => n >= 15 && n <= 60).slice(-6);
  const durs = all.map(lenOf).filter(Boolean).slice(-6);
  const cycle = gaps.length ? Math.round(C.avg(gaps)) : 28, len = durs.length ? Math.round(C.avg(durs)) : 5;
  return { last, cycle, len, gaps, durs };
}

// Marca de cada dia: menstruação registrada, prevista ou período fértil estimado.
function mark(d, s) {
  if (D.periods.some(p => d >= p.start && d <= (p.end || C.addDays(p.start, s.len - 1)) && (p.end || d <= today()))) return 'per';
  if (!s.last || d <= today()) return '';
  const n = C.diffDays(s.last.start, d), pos = n % s.cycle;
  if (n >= s.cycle && pos < s.len) return 'pred';
  const ov = s.cycle - 14;
  return pos >= ov - 5 && pos <= ov + 1 ? 'fert' : '';
}

function calendar(s) {
  const first = C.addMonths(C.monthStart(today()), S.perMonth || 0), lastDay = C.monthEnd(first);
  let cells = '<i></i>'.repeat(C.dow(first));
  for (const d of C.range(first, lastDay)) {
    const has = C.on(D, 'periodDays', d).length;
    cells += `<button class="${mark(d, s)} ${d === today() ? 'now' : ''}" data-a="perday:${d}" ${d > today() ? 'disabled' : ''} aria-label="${fDate(d)}">${+d.slice(8)}${has ? '<small>•</small>' : ''}</button>`;
  }
  return `<div class="percal">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(x => `<span>${x}</span>`).join('')}${cells}</div>
    <p class="perleg"><span class="per">menstruação</span><span class="pred">prevista</span><span class="fert">fértil (estimado)</span></p>`;
}

function menstrual() {
  const s = periodStats(), t = today(), l = s.last;
  const open = l && !l.end && C.diffDays(l.start, t) < 12;
  let head;
  if (!l) head = card('', empty('Registre o primeiro dia da sua última menstruação para começar.'));
  else {
    const next = C.addDays(l.start, s.cycle), left = C.diffDays(t, next);
    head = card('Agora', `<div class="stats">${stat(C.diffDays(l.start, t) + 1, 'dia do ciclo')}${stat(fDate(next).slice(0, 5), 'próxima prevista', left > 0 ? 'em ' + plural(left, 'dia', 'dias') : left === 0 ? 'hoje' : plural(-left, 'dia', 'dias') + ' de atraso')}</div>`);
  }
  const month = C.addMonths(C.monthStart(t), S.perMonth || 0);
  return page('Ciclo menstrual', '', `${head}
    ${btn(open ? 'Terminou hoje' : 'Menstruação começou hoje', open ? 'perend' : 'perstart', 'wide')}
    ${card(fMonth(month), calendar(s), `<span><button class="link" data-a="permonth:-1" aria-label="Mês anterior">‹</button> <button class="link" data-a="permonth:1" aria-label="Próximo mês">›</button></span>`)}
    ${card('Médias', `<div class="stats">${stat(s.gaps.length ? s.cycle : '–', 'dias de ciclo')}${stat(s.durs.length ? s.len : '–', 'dias de menstruação')}</div><p class="hint">Sem histórico, o cálculo usa 28 e 5 dias. São estimativas: não servem como método contraceptivo.</p>`)}
    ${card('Histórico', listOf('periods', starts().reverse(), { max: 12 }), add('periods', 'Registrar'))}
    ${card('Sintomas', listOf('periodDays', [...D.periodDays].sort((a, b) => b.date.localeCompare(a.date))), add('periodDays', 'Anotar'))}`, 'areas');
}

export const PERIOD_SCREENS = { menstrual };
export const PERIOD_ACTIONS = {
  permonth: n => { S.perMonth = (S.perMonth || 0) + +n; render(); },
  perstart: () => (D.periods.some(p => p.start === today()) ? toast('O início de hoje já está registrado.') : edit('periods', null, { start: today() })),
  perend: () => { const l = periodStats().last; edit('periods', l.id, {}); const f = document.querySelector('[name="end"]'); if (f) f.value = today(); },
  perday: d => edit('periodDays', C.on(D, 'periodDays', d)[0]?.id || null, { date: d }),
};
