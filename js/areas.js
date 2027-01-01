// Telas das áreas: agenda, água, sono, autocuidado, medicações, exercícios, leitura, conhecimento, metas e conquistas.
import * as C from './calc.js';
import { D, get, save, saveMany, saveSettings, remove } from './db.js';
import { SCH, edit, HAIR, lab, QUALITY, METRICS, MOOD } from './schemas.js';
import { esc, icon, today, num, pct, dur, fDate, fShort, fLong, fMonth, fMon, fRel, plural, DOW3, toast, form, ask, bars, sleepBands, meter } from './ui.js';
import { S, page, card, seg, segv, filterChips, add, empty, btn, stat, listOf, recent, rowOf, fmtW, waterButtons, moodPick, slotRow, taskRow, top3, render, go } from './app.js';

const dayBars = (from, to, f) => C.range(from, to).map(d => ({ label: C.diffDays(from, to) > 7 ? String(+d.slice(8)) : DOW3[C.dow(d)], tip: fShort(d), value: d > today() ? null : f(d) }));
const per = (key, def = 'semana') => seg(key, [['semana', 'Semana'], ['mes', 'Mês']], def);
const span = key => (segv(key, 'semana') === 'mes' ? [C.monthStart(today()), C.monthEnd(today())] : [C.weekStart(today()), C.addDays(C.weekStart(today()), 6)]);
const diffText = (a, b, f) => { if (a === null || b === null) return 'sem dados para comparar'; const x = a - b; return Math.abs(x) < 1e-9 ? 'igual' : `${x > 0 ? '+' : '−'}${f(Math.abs(x))}`; };

/* ---------- Agenda ---------- */
function agenda() {
  const d = S.agenda, t = today(), mode = segv('agenda', 'dia'), f = S.filter.tasks, cats = [...new Set(D.tasks.map(x => x.category).filter(Boolean))];
  const ok = x => !f || x.category === f, prio = { alta: 0, normal: 1, baixa: 2 };
  const sort = (a, b) => !!a.done - !!b.done || prio[a.priority] - prio[b.priority] || (a.time || '99').localeCompare(b.time || '99');
  let body = '';
  if (mode === 'dia') {
    const w = C.weekStart(d), rows = D.tasks.filter(x => x.date === d && !x.top && ok(x)).sort(sort), late = d === t ? D.tasks.filter(x => !x.done && x.date < t && ok(x)) : [];
    const due = D.tasks.filter(x => x.due === d && x.date !== d && !x.done && ok(x)), hair = D.hairPlan.filter(h => h.date === d);
    const hs = D.habits.filter(h => h.time && C.habitScheduled(h, d));
    const redo = D.habits.filter(h => h.freq === 'months' && C.habitActive(h, d) && d >= t && C.monthsDue(D, h, t) === d);
    body = `<div class="week"><button class="ib" data-a="agd:${C.addDays(d, -7)}" aria-label="Semana anterior">${icon('left')}</button>${C.range(w, C.addDays(w, 6)).map(x => { const n = D.tasks.filter(k => k.date === x && !k.done).length; return `<button data-a="agd:${x}" class="${x === d ? 'on' : ''} ${x === t ? 'now' : ''}" aria-label="${esc(fLong(x))}, ${plural(n, 'tarefa aberta', 'tarefas abertas')}"><span>${DOW3[C.dow(x)]}</span><b>${+x.slice(8)}</b><i>${'<u></u>'.repeat(Math.min(3, n))}</i></button>`; }).join('')}<button class="ib" data-a="agd:${C.addDays(d, 7)}" aria-label="Próxima semana">${icon('right')}</button></div>
    ${filterChips('tasks', cats)}
    ${card('Top 3 do dia', top3(d))}
    ${card('Tarefas', rows.length ? `<ul class="list">${rows.map(taskRow).join('')}</ul>` : empty('Nenhuma outra tarefa neste dia.'), add('tasks', 'Nova', d))}
    ${late.length ? card('De dias anteriores', `<ul class="list">${late.map(taskRow).join('')}</ul><button class="link" data-a="bring:${t}">Trazer todas para hoje</button>`) : ''}
    ${due.length ? card('Prazos deste dia', `<ul class="list">${due.map(taskRow).join('')}</ul>`) : ''}
    ${hs.length || hair.length ? card('Também neste dia', `<ul class="list">${hs.sort((a, b) => a.time.localeCompare(b.time)).map(h => `<li class="row"><button class="grow" data-a="habit:${esc(h.id)}~${d}"><b>${esc(h.time)} · ${esc(h.name)}</b><span>Hábito</span></button></li>`).join('')}${hair.map(h => rowOf('hairPlan', h)).join('')}</ul>`) : ''}
    ${redo.length ? card('Para refazer neste dia', `<ul class="list">${redo.map(h => rowOf('habits', h)).join('')}</ul>`) : ''}
    ${d <= t ? btn('Planejar amanhã', 'tomorrow', 'ghost wide') : d === C.addDays(t, 1) && D.tasks.some(x => !x.done && x.date <= t) ? btn('Trazer pendências para este dia', 'bring:' + d, 'ghost wide') : ''}`;
  } else if (mode === 'tarefas') {
    const st = segv('tst', 'abertas'), rows = D.tasks.filter(x => ok(x) && (st === 'abertas' ? !x.done : x.done)).sort(st === 'abertas' ? (a, b) => a.date.localeCompare(b.date) || sort(a, b) : (a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));
    body = `${seg('tst', [['abertas', 'Abertas'], ['feitas', 'Concluídas']])}${filterChips('tasks', cats)}${rows.length ? card('', `<ul class="list">${rows.slice(0, 80).map(taskRow).join('')}</ul>${rows.length > 80 ? '<button class="link" data-a="go:lista/tasks">Pesquisar em todas</button>' : ''}`) : empty('Nada por aqui.')}`;
  } else body = card('Anotações e ideias', listOf('notes', recent('notes'), { max: 15, none: 'Guarde aqui o que não quer esquecer.' }), add('notes', 'Nova'));
  return page('Agenda', mode === 'dia' ? fLong(d) : '', seg('agenda', [['dia', 'Semana'], ['tarefas', 'Tarefas'], ['notas', 'Notas']]) + body);
}

/* ---------- Água ---------- */
function agua() {
  const t = today(), w = C.waterTotal(D, t), g = C.waterGoal(D, t), y = C.addDays(t, -1), ws = C.weekStart(t), [a, b] = span('agua');
  const has = d => (C.on(D, 'water', d).length ? C.waterTotal(D, d) : null), wk = C.waterAverage(D, ws, t).avg, lw = C.waterAverage(D, C.addDays(ws, -7), C.addDays(ws, -1)).avg;
  return page('Água', '', `${card('Hoje', `<div class="big"><b>${fmtW(w)}</b><span>${g ? `de ${fmtW(g)} · ${pct(w / g)}` : 'sem meta definida'}</span></div>${g ? meter(w / g, 'Hidratação') : ''}${waterButtons(t)}<button class="link" data-a="new:water">${icon('plus')}Outra quantidade ou horário</button>`, `<button class="link" data-a="watergoal">${g ? 'Mudar meta' : 'Definir meta'}</button>`)}
  ${card('Evolução', `${per('agua')}${bars(dayBars(a, b, has), { goal: g, fmt: fmtW, title: 'Água por dia' })}<div class="stats">${stat(diffText(has(t), has(y), fmtW), 'hoje e ontem')}${stat(diffText(wk, lw, fmtW), 'média diária, esta semana e a passada')}</div>`)}
  ${card('Registros', listOf('water', recent('water'), { max: 8 }), add('water'))}`, 'areas');
}

/* ---------- Sono ---------- */
function sono() {
  const t = today(), [a, b] = span('sono'), s = C.sleepStats(D, a, t), p = C.sleepMood(D, C.addDays(t, -89), t);
  const bands = C.range(a, b).map(d => { const n = C.on(D, 'sleep', d).find(x => x.kind !== 'cochilo'); return { label: segv('sono', 'semana') === 'mes' ? String(+d.slice(8)) : DOW3[C.dow(d)], bed: n ? C.mins(n.bed) : null, len: n ? C.sleepMinutes(n.bed, n.wake) : 0, tip: `${fShort(d)}: ${n ? `${n.bed} às ${n.wake}` : 'sem dados'}` }; });
  const valid = p.buckets.filter(x => x.n >= 2), top = valid.length > 1 ? valid.reduce((x, y) => (y.avg > x.avg ? y : x)) : null;
  return page('Sono e disposição', '', `${card('Hoje', `${C.on(D, 'sleep', t).length ? `<ul class="list">${C.on(D, 'sleep', t).map(r => rowOf('sleep', r)).join('')}</ul>` : empty('Como foi a última noite?', btn('Registrar sono', 'new:sleep'))}<p class="lbl">Disposição durante o dia</p>${moodPick(t)}`, C.on(D, 'sleep', t).length ? add('sleep', 'Outro') : '')}
  ${card('Evolução', `${per('sono')}${bars(dayBars(a, b, d => C.sleepOn(D, d)), { fmt: dur, title: 'Horas de sono' })}${sleepBands(bands)}<div class="stats">${stat(dur(s.avg), 'média por dia', plural(s.days, 'dia com registro', 'dias com registro'))}${stat(s.quality === null ? 'sem dados' : lab(QUALITY, Math.round(s.quality)), 'qualidade média')}</div>`)}
  ${card('Regularidade', s.regularity ? `<div class="stats">${stat(C.clock(s.bed), 'costuma dormir')}${stat(C.clock(s.wake), 'costuma acordar')}</div><p>Horário <b>${s.regularity}</b>: varia cerca de ${dur(s.deviation)} em torno da média.</p>` : empty('São necessárias ao menos 3 noites registradas no período.'))}
  ${card('Sono e disposição', p.count >= 7 ? `${bars(p.buckets.map(x => ({ label: x.label, tip: `${x.label} (${plural(x.n, 'dia', 'dias')})`, value: x.avg })), { max: 5, fmt: v => num(v, 1) + ' de 5', title: 'Disposição por duração do sono' })}${top ? `<p>Nos últimos 90 dias, sua disposição foi maior nos dias com <b>${top.label}</b> de sono (média ${num(top.avg, 1)} de 5).</p>` : ''}<p class="hint">Mostra o que aparece junto nos seus registros. Não prova causa.</p>` : empty(`Registre sono e disposição no mesmo dia para ver o padrão. Já são ${p.count} de 7 dias.`))}
  ${card('Registros de sono', listOf('sleep', recent('sleep')), add('sleep'))}${card('Registros de disposição', listOf('mood', recent('mood')), add('mood'))}`, 'areas');
}

/* ---------- Autocuidado ---------- */
const lowProduct = p => p.level !== null && p.level !== undefined && p.level <= (p.lowAt ?? 20);
// Cronograma do dia na tela Hoje: cabelo, manhã e noite, para marcar ali mesmo. Rotina encerrada vira uma linha.
export function careCard(d) {
  const isT = d === today(), planned = D.hairPlan.filter(h => h.date === d), late = isT ? D.hairPlan.filter(h => !h.done && h.date < d && C.diffDays(h.date, d) <= 14).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const next = D.hairPlan.filter(h => !h.done && h.date > d).sort((a, b) => a.date.localeCompare(b.date))[0];
  const row = (act, on, missed, label, sub, open) => `<li class="row hab ${on ? 'done' : missed ? 'missed' : ''}"><button class="tick ${on ? 'done' : missed ? 'missed' : ''}" data-a="${act}" aria-pressed="${on}" aria-label="${on ? 'Desmarcar' : 'Concluir'} ${esc(label)}">${icon(missed ? 'x' : 'check')}</button><button class="grow" data-a="${open}"><b>${esc(label)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</button></li>`;
  const product = x => (x.productId && get('products', x.productId)?.name) || '';
  const hair = [...late.map(h => row(`hairlate:${esc(h.id)}`, false, false, h.kind, ['era para ' + fShort(h.date), product(h)].filter(Boolean).join(' · '), `edit:hairPlan~${esc(h.id)}`)), ...planned.map(h => row(`hair:${esc(h.id)}`, !!h.done, false, h.kind, product(h), `edit:hairPlan~${esc(h.id)}`))];
  const part = (p, label, time) => {
    const st = C.careSteps(D, p, d), r = C.careRoutine(D, p, d); if (!st.length) return '';
    if (r.total && r.done + r.missed === r.total) return `<button class="carefold" data-a="care:${p}~${d}">${icon('check')}<b>${label}</b><span>${r.done === r.total ? 'completa' : `${r.done} de ${r.total}`}</span></button>`;
    return `<div><p class="lbl">${label}${time ? ' · ' + esc(time) : ''}</p><ul class="list">${st.map(s => { const x = C.careState(D, s.id, d); return row(`step:${esc(s.id)}~${d}`, x === 'done', x === 'missed', s.name, [product(s), s.optional ? 'quando aplicável' : '', x === 'missed' ? 'não feito' : ''].filter(Boolean).join(' · '), `care:${p}~${d}`); }).join('')}</ul></div>`;
  };
  const day = part('manha', 'Manhã', D.settings.careM) + part('noite', 'Noite', D.settings.careN);
  const foot = next ? `<p class="sub">Próximo cuidado do cabelo: <b>${esc(next.kind)}</b>, ${esc(fRel(next.date).toLowerCase())}.</p>` : !isT || planned.length || late.length ? '' : '<button class="link" data-a="hairplan">Montar cronograma do cabelo</button>';
  return card(isT ? 'Autocuidado de hoje' : 'Autocuidado', `${hair.length ? `<div><p class="lbl">Cabelo</p><ul class="list">${hair.join('')}</ul></div>` : ''}${day || (D.careSteps.length ? '<p class="sub">Nenhuma etapa de rotina para este dia.</p>' : empty('Monte sua rotina da manhã e da noite. Ela aparece aqui todo dia.', btn('Montar rotina', `care:manha~${d}`)))}${foot}`, `<button class="link" data-a="care:manha~${d}">Editar</button>`);
}
function cuidado() {
  const mode = segv('cuidado', 'rotina'), t = today(), d = S.care || t;
  let body = '';
  if (mode === 'rotina') {
    const one = (p, label) => {
      const st = C.careSteps(D, p, d);
      return card(label, `${st.length ? `<ul class="list">${st.map(s => { const x = C.careState(D, s.id, d), pr = s.productId && get('products', s.productId); return `<li class="row hab ${x}"><button class="tick ${x}" data-a="step:${esc(s.id)}~${d}" aria-pressed="${x === 'done'}" aria-label="Concluir ${esc(s.name)}">${icon(x === 'missed' ? 'x' : 'check')}</button><button class="grow" data-a="edit:careSteps~${esc(s.id)}"><b>${esc(s.name)}</b><span>${esc([pr?.name, s.optional ? 'quando aplicável' : '', x === 'missed' ? 'não feito' : ''].filter(Boolean).join(' · ') || 'Toque para editar')}</span></button>${pr && lowProduct(pr) ? '<em class="tag warn">acabando</em>' : ''}</li>`; }).join('')}</ul><div class="linkrow"><button class="link" data-a="allsteps:${p}~${d}">Marcar tudo como feito</button><button class="link" data-a="nosteps:${p}~${d}">O resto não foi feito</button></div>` : empty('Nenhuma etapa para este dia.')}`, add('careSteps', 'Etapa', p));
    };
    body = `<div class="daynav"><button class="ib" data-a="cared:${C.addDays(d, -1)}" aria-label="Dia anterior">${icon('left')}</button><b>${esc(fRel(d))}</b><button class="ib" data-a="cared:${C.addDays(d, 1)}" ${d >= t ? 'disabled' : ''} aria-label="Próximo dia">${icon('right')}</button></div>${one('manha', 'Manhã')}${one('noite', 'Noite')}
    ${card('Últimas 4 semanas', bars([3, 2, 1, 0].map(i => { const w = C.addDays(C.weekStart(t), -7 * i), n = C.careDays(D, w, C.addDays(w, 6)); return { label: fShort(w), tip: 'Semana de ' + fShort(w), value: n || null }; }), { max: 7, fmt: v => plural(v, 'dia', 'dias'), title: 'Dias com autocuidado' }))}`;
  } else if (mode === 'produtos') {
    const f = S.filter.products, L = { pele: 'Pele', cabelo: 'Cabelo', corpo: 'Corpo' }, rows = D.products.filter(p => !f || L[p.area] === f).sort((a, b) => a.name.localeCompare(b.name));
    body = `${filterChips('products', [...new Set(D.products.map(p => L[p.area]))], 'Todos')}${rows.length ? rows.map(p => { const exp = p.expires && p.expires < t, soon = p.expires && !exp && C.diffDays(t, p.expires) <= 30; return `<section class="card"><button class="grow plain" data-a="edit:products~${esc(p.id)}"><b>${esc(p.name)}</b><span>${esc(SCH.products.sub(p))}</span></button>${p.level !== null && p.level !== undefined ? meter(p.level / 100, 'Quanto resta') : ''}<div class="tags">${lowProduct(p) ? '<em class="tag warn">acabando</em>' : ''}${exp ? '<em class="tag warn">vencido</em>' : soon ? `<em class="tag warn">vence em ${fDate(p.expires)}</em>` : ''}</div><div class="linkrow"><button class="link" data-a="use:${esc(p.id)}">Atualizar quanto resta</button></div></section>`; }).join('') : empty('Cadastre o que você usa para acompanhar o fim e a validade.')}${btn('Novo produto', 'new:products', 'wide')}`;
  } else if (mode === 'pele') body = card('Observações da pele', listOf('skinNotes', recent('skinNotes'), { max: 20, none: 'Anote mudanças, reações ou dias bons.' }), add('skinNotes', 'Nova'));
  else if (mode === 'cabelo') {
    const next = D.hairPlan.filter(h => !h.done && h.date >= t).sort((a, b) => a.date.localeCompare(b.date)), past = recent('hairPlan').filter(h => h.done || h.date < t);
    const item = h => rowOf('hairPlan', h, `<button class="tick ${h.done ? 'done' : ''}" data-a="hair:${esc(h.id)}" aria-pressed="${!!h.done}" aria-label="Concluir ${esc(h.kind)}">${icon('check')}</button>`);
    body = `${card('Cronograma capilar', `${next.length ? `<ul class="list">${next.slice(0, 8).map(item).join('')}</ul>` : empty('Nenhum cuidado planejado.')}${btn('Montar cronograma', 'hairplan', 'ghost wide')}`, add('hairPlan', 'Avulso'))}
    ${card('Cuidados anteriores', past.length ? `<ul class="list">${past.slice(0, 8).map(item).join('')}</ul>${past.length > 8 ? '<button class="link" data-a="go:lista/hairPlan">Ver todos</button>' : ''}` : empty('Nenhum registro ainda.'))}
    ${card('Cortes, coloração e química', listOf('hairEvents', recent('hairEvents'), { max: 8 }), add('hairEvents'))}`;
  } else body = card('Histórico de cuidados', listOf('careLogs', recent('careLogs'), { max: 30 }), add('careLogs'));
  return page('Autocuidado', '', seg('cuidado', [['rotina', 'Rotina'], ['produtos', 'Produtos'], ['pele', 'Pele'], ['cabelo', 'Cabelo'], ['historico', 'Histórico']]) + body, 'areas');
}

/* ---------- Medicações ---------- */
function medicacoes() {
  const mode = segv('med', 'hoje'), d = S.med || today(), t = today(); let body = '';
  if (mode === 'hoje') {
    const s = C.medSlots(D, d), need = D.meds.filter(m => m.freq === 'demanda' && !(m.end && m.end < t)), extra = C.on(D, 'medLogs', d).filter(l => !s.some(x => x.log?.id === l.id));
    body = `<div class="daynav"><button class="ib" data-a="medd:${C.addDays(d, -1)}" aria-label="Dia anterior">${icon('left')}</button><b>${esc(fRel(d))}</b><button class="ib" data-a="medd:${C.addDays(d, 1)}" ${d >= t ? 'disabled' : ''} aria-label="Próximo dia">${icon('right')}</button></div>
    ${card('Previstos', s.length ? `<ul class="list">${s.map(x => slotRow(x, d)).join('')}</ul>` : empty(D.meds.length ? 'Nada previsto para este dia.' : 'Nenhum item cadastrado.', D.meds.length ? '' : btn('Cadastrar', 'new:meds')))}
    ${need.length ? card('Quando necessário', `<ul class="list">${need.map(m => `<li class="row"><div class="grow"><b>${esc(m.name)}</b><span>${esc(m.dose)}</span></div><button class="link" data-a="extra:${esc(m.id)}~${d}">Registrar uso</button></li>`).join('')}</ul>`) : ''}
    ${extra.length ? card('Outros usos neste dia', `<ul class="list">${extra.map(l => rowOf('medLogs', l)).join('')}</ul>`) : ''}`;
  } else if (mode === 'cadastro') {
    body = `${D.meds.map(m => { const l = C.medLow(D, m, t), st = C.medStock(D, m); return `<section class="card"><button class="grow plain" data-a="edit:meds~${esc(m.id)}"><b>${esc(m.name)}</b><span>${esc(SCH.meds.sub(m))}</span></button>${st !== null ? `<p class="sub">Estoque: ${num(st, 2)}${l?.daysLeft !== null && l?.daysLeft !== undefined ? ` · cerca de ${plural(l.daysLeft, 'dia', 'dias')}` : ''} ${l?.low ? '<em class="tag warn">acabando</em>' : ''}</p>` : ''}${m.end && m.end < t ? '<p class="sub">Encerrado</p>' : ''}<div class="linkrow"><button class="link" data-a="refill:${esc(m.id)}">Repor estoque</button></div></section>`; }).join('') || empty('Nenhum item cadastrado.')}${btn('Novo item', 'new:meds', 'wide')}`;
  } else body = card('Histórico de uso', listOf('medLogs', recent('medLogs'), { max: 30 }), D.meds.length ? add('medLogs') : '');
  return page('Suplementos e medicações', '', seg('med', [['hoje', 'Uso'], ['cadastro', 'Cadastro'], ['historico', 'Histórico']]) + body + '<p class="hint center">O app organiza o que você cadastra. Ele não recomenda medicamentos, doses nem mudanças de tratamento.</p>', 'areas');
}

/* ---------- Conhecimento, metas, conquistas ---------- */
function conhecimento() {
  const f = S.filter.knowledge, rows = recent('knowledge').filter(k => !f || k.kind === f), t = today();
  return page('Conhecimento do dia', 'O que você aprendeu hoje?', `${filterChips('knowledge', [...new Set(D.knowledge.map(k => k.kind))], 'Todos')}${card(C.on(D, 'knowledge', t).length ? 'Guardados' : 'Hoje ainda está em branco', rows.length ? `<ul class="list">${rows.slice(0, 40).map(r => `<li class="row"><button class="grow" data-a="edit:knowledge~${esc(r.id)}"><b>${esc(r.title)}</b>${r.text ? `<p class="clip">${esc(r.text)}</p>` : ''}<span>${esc(SCH.knowledge.sub(r))}</span></button></li>`).join('')}</ul>${rows.length > 40 ? '<button class="link" data-a="go:lista/knowledge">Ver todos</button>' : ''}` : empty('Conceitos, curiosidades, ideias e aprendizados ficam aqui.'), add('knowledge', 'Novo'))}`, 'areas');
}
function metas() {
  const t = today(), mode = segv('metas', 'ativas'), all = recent('goals').filter(g => METRICS.some(m => m[0] === g.metric)).map(g => ({ g, p: C.goalProgress(D, g, t) }));
  const rows = all.filter(({ p }) => (mode === 'ativas' ? ['ativa', 'futura'].includes(p.status) : !['ativa', 'futura'].includes(p.status)));
  return page('Metas e desafios', '', `${seg('metas', [['ativas', 'Em andamento'], ['historico', 'Histórico']])}${rows.map(({ g, p }) => { const mark = g.metric === 'manual' && p.status === 'ativa', did = D.goalLogs.some(l => l.goalId === g.id && l.date === t); return `<section class="card"><button class="grow plain" data-a="edit:goals~${esc(g.id)}"><b>${esc(g.title)}</b><span>${esc(g.metric === 'habit' ? 'Hábito: ' + (get('habits', g.habitId)?.name || '') : lab(METRICS, g.metric))}</span></button><div class="goalrow"><span>${num(p.value)} de ${num(g.target)}</span><b>${pct(p.pct)}</b></div>${meter(p.pct, 'Progresso da meta')}<p class="sub">${p.status === 'alcancada' ? `Alcançada em ${fDate(p.reachedAt)}` : p.status === 'encerrada' ? `Encerrada com ${pct(p.pct)}` : p.status === 'futura' ? `Começa em ${fDate(g.start)}` : `Dia ${p.day} de ${g.days} · até ${fShort(p.end)}`}</p>${p.status === 'alcancada' && g.reward ? `<p class="reward">${icon('medal')}Sua recompensa: ${esc(g.reward)}</p>` : ''}${p.status === 'ativa' ? `<div class="linkrow">${mark ? `<button class="link" data-a="goalmark:${esc(g.id)}">${did ? 'Desmarcar hoje' : 'Marcar hoje'}</button>` : ''}<button class="link" data-a="goalend:${esc(g.id)}">Encerrar</button></div>` : ''}</section>`; }).join('') || empty(mode === 'ativas' ? 'Escolha um desafio de 7, 21, 30 ou 90 dias.' : 'As metas alcançadas ou encerradas aparecem aqui.')}${mode === 'ativas' ? btn('Nova meta', 'new:goals', 'wide') : ''}`, 'areas');
}
const conquistas = () => page('Conquistas', 'Símbolos de constância. Sem pressa e sem ranking.', `<div class="medals">${C.achievements(D, today()).map(a => `<div class="${a.won ? 'won' : ''}">${icon(a.icon)}<b>${esc(a.title)}</b><span>${esc(a.text)}</span><small>${a.won ? 'Recebida' : `${num(a.value)} de ${num(a.target)}`}</small></div>`).join('')}</div>`, 'areas');

export const AREAS_SCREENS = { agenda, agua, sono, cuidado, medicacoes, conhecimento, metas, conquistas };
const setSteps = async (p, d, status) => {
  const rows = C.careSteps(D, p, d).filter(s => !s.optional && C.careState(D, s.id, d) === 'none').map(s => ({ stepId: s.id, date: d, status }));
  if (rows.length) await saveMany('careLogs', rows);
};
export const AREA_ACTIONS = {
  agd: d => { S.agenda = d; render(); }, tomorrow: () => { S.agenda = C.addDays(today(), 1); render(); scrollTo(0, 0); },
  bring: async d => { const rows = D.tasks.filter(x => !x.done && (d === today() ? x.date < d : x.date <= today())); await saveMany('tasks', rows.map(x => ({ ...x, date: d, top: false }))); toast(plural(rows.length, 'tarefa movida', 'tarefas movidas')); },
  care: (p, d) => { S.care = d; S.seg.cuidado = 'rotina'; go('cuidado'); }, cared: d => { S.care = d > today() ? today() : d; render(); }, medd: d => { S.med = d > today() ? today() : d; render(); },
  step: async (id, d) => { const l = D.idx.careLog.get(id + '|' + d); if (l?.status === 'done') await remove('careLogs', l.id); else await save('careLogs', { ...l, stepId: id, date: d, status: 'done' }); },
  allsteps: (p, d) => setSteps(p, d, 'done'), nosteps: (p, d) => setSteps(p, d, 'missed'),
  use: id => { const p = get('products', id); form({ title: p.name, values: { level: p.level }, fields: [{ k: 'level', label: 'Quanto resta', type: 'chips', required: true, options: [['100', 'Cheio'], ['75', '75%'], ['50', '50%'], ['25', '25%'], ['10', '10%'], ['0', 'Acabou']] }], onSave: v => save('products', { ...p, level: +v.level }) }); },
  hair: async id => { const h = get('hairPlan', id); if (!h.done && h.date > today()) { if (await ask('Feito antes da data?', 'O cuidado será registrado com a data de hoje.', 'Registrar hoje')) await save('hairPlan', { ...h, done: true, date: today() }); } else await save('hairPlan', { ...h, done: !h.done }); },
  // Cuidado atrasado feito agora: fica registrado na data de hoje.
  hairlate: id => save('hairPlan', { ...get('hairPlan', id), done: true, date: today() }),
  hairplan: () => form({ title: 'Montar cronograma', saveLabel: 'Criar cronograma', intro: '<p class="hint box">Você escolhe a ordem e o intervalo. As datas podem ser editadas depois, uma a uma.</p>', fields: [{ k: 'start', label: 'Primeiro cuidado', type: 'date', required: true, def: today }, { k: 'every', label: 'Intervalo', type: 'number', int: true, required: true, min: 1, max: 60, def: 7, unit: 'dias' }, ...[1, 2, 3, 4].map(i => ({ k: 's' + i, label: `${i}º cuidado`, type: 'select', none: i === 1 ? 'Escolha' : 'Nenhum', required: i === 1, options: HAIR })), { k: 'times', label: 'Repetir a sequência', type: 'number', int: true, required: true, min: 1, max: 12, def: 1, unit: 'vezes' }], onSave: async v => { const s = [v.s1, v.s2, v.s3, v.s4].filter(Boolean), rows = []; for (let i = 0; i < s.length * v.times; i++) rows.push({ kind: s[i % s.length], date: C.addDays(v.start, i * v.every), done: false }); await saveMany('hairPlan', rows); toast(plural(rows.length, 'cuidado planejado', 'cuidados planejados')); } }),
  extra: (id, d) => edit('medLogs', null, { medId: id, date: d, units: get('meds', id).units || 1 }),
  refill: id => { const m = get('meds', id), st = C.medStock(D, m); form({ title: 'Repor estoque', intro: `<p class="sub">${esc(m.name)}${st !== null ? ` · hoje: ${num(st, 2)}` : ''}</p>`, fields: [{ k: 'n', label: 'Quantidade que entrou', type: 'number', required: true, min: 0.01, max: 100000 }], onSave: v => save('meds', { ...m, stock: (st === null ? 0 : m.stock) + v.n, stockAt: st === null ? Date.now() : m.stockAt }) }); },
  goalmark: async id => { const l = D.goalLogs.find(x => x.goalId === id && x.date === today()); if (l) await remove('goalLogs', l.id); else await save('goalLogs', { goalId: id, date: today() }); },
  goalend: async id => { if (await ask('Encerrar esta meta?', 'Ela vai para o histórico com o progresso alcançado até aqui.', 'Encerrar')) await save('goals', { ...get('goals', id), closedAt: today() }); },
};
