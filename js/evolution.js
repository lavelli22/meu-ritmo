// Evolução: estatísticas, relatório semanal e ciclo de 90 dias.
import * as C from './calc.js';
import { D, get, getPhoto } from './db.js';
import { AREAS, CGST, DIARY, edit, lab } from './schemas.js';
import { $$, esc, icon, today, num, pct, dur, fDate, fShort, fMonth, fMon, plural, DOW3, bars, meter, ring, level, heatMonth } from './ui.js';
import { S, page, card, seg, segv, filterChips, add, empty, btn, stat, listOf, recent, rowOf, fmtW, render, go, shareText } from './app.js';

const cats = () => [...new Set(D.habits.map(h => h.category))];
const chosen = () => D.habits.filter(h => !S.filter.stats || h.category === S.filter.stats);
const signed = (x, f) => (x === null ? 'sem dados suficientes' : Math.abs(x) < 1e-9 ? 'igual' : (x > 0 ? '+' : '−') + f(Math.abs(x)));
const pp = x => num(x * 100) + ' pontos';

function evolucao() {
  const m = segv('evo', 'stats');
  return page('Evolução', '', seg('evo', [['stats', 'Estatísticas'], ['semana', 'Relatório'], ['ciclo', '90 dias']]) + (m === 'semana' ? weekly() : m === 'ciclo' ? journey() : stats()));
}

/* ---------- Estatísticas ---------- */
function stats() {
  const t = today(), hs = chosen(), ms = S.month || C.monthStart(t), me = C.monthEnd(ms), prev = C.addMonths(ms, -1);
  if (!D.habits.length) return empty('As estatísticas aparecem quando você criar e registrar hábitos.', btn('Criar hábito', 'new:habits'));
  const now = C.periodStats(D, ms, me, t, hs), before = C.periodStats(D, prev, C.monthEnd(prev), t, hs), rk = C.ranking(D, ms, me, t, hs), sk = C.streak(D, t), bw = C.bestWeek(D, t);
  const a = C.summary(D, ms, me, t), b = C.summary(D, prev, C.monthEnd(prev), t), ws = C.weekStart(t);
  const weekBars = C.range(ws, C.addDays(ws, 6)).map(d => { const s = C.dayStats(D, d, hs); return { label: DOW3[C.dow(d)], tip: fShort(d), value: d > t || s.rate === null ? null : s.rate * 100 }; });
  const wk8 = [7, 6, 5, 4, 3, 2, 1, 0].map(i => { const w = C.addDays(ws, -7 * i), p = C.periodStats(D, w, C.addDays(w, 6), t, hs); return { label: fShort(w), tip: 'Semana de ' + fShort(w), value: p.rate === null ? null : p.rate * 100 }; });
  const mo6 = [5, 4, 3, 2, 1, 0].map(i => { const x = C.addMonths(ms, -i), p = C.periodStats(D, x, C.monthEnd(x), t, hs); return { label: fMon(x), tip: fMonth(x), value: p.rate === null ? null : p.rate * 100 }; });
  const P = { max: 100, fmt: v => Math.round(v) + '%' };
  const rk1 = (l, none) => (l.length ? `<ul class="list">${l.slice(0, 5).map(r => `<li class="row"><button class="grow" data-a="habit:${esc(r.h.id)}~${t}"><b>${esc(r.h.name)}</b><span>${plural(r.recorded, r.h.freq === 'weekly' ? 'semana registrada' : 'dia registrado', r.h.freq === 'weekly' ? 'semanas registradas' : 'dias registrados')}</span>${r.rate === null ? '' : meter(r.rate, r.h.name)}</button><b class="end">${r.rate === null ? '–' : pct(r.rate)}</b></li>`).join('')}</ul>` : `<p class="hint">${none}</p>`);
  const byCat = cats().map(c => ({ c, p: C.periodStats(D, ms, me, t, D.habits.filter(h => h.category === c)) }));
  const hm = C.habitMood(D, C.addDays(t, -89), t);
  const line = (l, x, y, f, dx, dy, min) => `<tr><th>${l}</th><td>${y === null || !dy ? 'sem dados' : f(y)}</td><td>${x === null || !dx ? 'sem dados' : f(x)}</td><td>${signed(C.compare(y, x, dy, dx, min), f === pct ? pp : f)}</td></tr>`;
  return `${filterChips('stats', cats())}
  <div class="daynav"><button class="ib" data-a="month:${prev}" aria-label="Mês anterior">${icon('left')}</button><b>${esc(fMonth(ms))}</b><button class="ib" data-a="month:${C.addMonths(ms, 1)}" ${me >= t ? 'disabled' : ''} aria-label="Próximo mês">${icon('right')}</button></div>
  ${card('Consistência do mês', `<div class="stats">${stat(pct(now.rate), 'conclusão', 'do que foi registrado')}${stat(now.coverage === null ? 'sem dados' : pct(now.coverage), 'com registro', `${num(now.recorded)} de ${num(now.scheduled)} previstos`)}${stat(num(sk.current), 'dias seguidos', `melhor: ${num(sk.best)}`)}${stat(bw ? pct(bw.rate) : 'sem dados', 'melhor semana', bw ? 'de ' + fShort(bw.start) : '')}</div>${!sk.current && sk.brokenBy?.noData ? `<p class="hint">A contagem parou em ${fShort(sk.brokenBy.date)} por falta de registro, não por falha. Se você fez, abra o dia no calendário e registre.</p>` : ''}
  ${heatMonth(ms, me, d => { const s = C.dayStats(D, d, hs); return { level: level(s.rate), partial: s.rate !== null && s.none > 0 && d !== t, text: s.rate === null ? 'sem dados' : pct(s.rate), off: d > t }; })}<p class="hint">Toque num dia para ver os detalhes. O ponto indica dia com registro incompleto. Dia sem dados não conta como falha.</p>`)}
  ${card('Desempenho', `${bars(weekBars, { ...P, title: 'Esta semana, por dia' })}${bars(wk8, { ...P, every: 2, title: 'Últimas 8 semanas' })}${bars(mo6, { ...P, title: 'Por mês' })}`)}
  ${card('Por categoria', byCat.map(({ c, p }) => `<div class="catrow"><span>${esc(c)}</span><b>${pct(p.rate)}</b>${p.rate === null ? '' : meter(p.rate, c)}</div>`).join(''))}
  ${card('Mais consistentes', rk1(rk.consistent, 'Ainda não há registros suficientes neste mês.'))}
  ${card('Pedem mais atenção', `${rk1(rk.attention, 'Nenhum hábito abaixo de 60% neste mês.')}${rk.noData.length ? `<p class="lbl">Sem nenhum registro</p><p class="hint">${rk.noData.map(r => esc(r.h.name)).join(', ')}. Sem dados não dá para dizer se foram feitos.</p>` : ''}`)}
  ${card('Comparação entre meses', `<table><thead><tr><th></th><th>${esc(fMon(prev))}</th><th>${esc(fMon(ms))}</th><th>Diferença</th></tr></thead><tbody>${line('Hábitos', now.rate, before.rate, pct, now.days, before.days)}${line('Água por dia', a.water, b.water, fmtW, a.waterDays, b.waterDays)}${line('Sono', a.sleep, b.sleep, dur, a.sleepDays, b.sleepDays)}${line('Disposição', a.mood, b.mood, v => num(v, 1), a.moodDays, b.moodDays)}${line('Exercícios', a.exercises, b.exercises, num, a.exerciseDays, b.exerciseDays, 1)}${line('Leitura', a.readMinutes, b.readMinutes, dur, a.readDays, b.readDays, 1)}${line('Tarefas feitas', a.tasksDone, b.tasksDone, num, a.tasksDone, b.tasksDone, 1)}</tbody></table>${me >= t ? '<p class="hint">O mês atual ainda está em andamento.</p>' : ''}`)}
  ${card('O que acompanha seus melhores dias', hm.length ? `<ul class="list">${hm.slice(0, 6).map(r => `<li class="row"><div class="grow"><b>${esc(r.h.name)}</b><span>Disposição média de ${num(r.done, 1)} nos dias feitos (${r.nDone}) e ${num(r.missed, 1)} nos não feitos (${r.nMissed})</span></div><b class="end">${signed(r.diff, v => num(v, 1))}</b></li>`).join('')}</ul><p class="hint">Últimos 90 dias. É uma associação nos seus registros, não prova de causa.</p>` : empty('Registre a disposição do dia e marque hábitos feitos e não feitos. Com 4 dias de cada, a comparação aparece aqui.'))}`;
}

/* ---------- Relatório semanal ---------- */
export function weekReport(ws) {
  const t = today(), we = C.addDays(ws, 6), s = C.summary(D, ws, we, t), p = C.summary(D, C.addDays(ws, -7), C.addDays(ws, -1), t), rk = C.ranking(D, ws, we, t), tips = [], g = C.waterGoal(D, we < t ? we : t);
  const slp = C.sleepStats(D, ws, we < t ? we : t);
  if (rk.attention[0]) tips.push(`“${rk.attention[0].h.name}” ficou em ${pct(rk.attention[0].rate)}. Uma versão menor ou outro horário pode caber melhor.`);
  if (g && s.waterDays >= 3 && s.water < g * 0.9) tips.push(`A água ficou em média ${fmtW(g - s.water)} abaixo da sua meta. Se a meta não cabe na rotina, ajuste.`);
  if (slp.deviation !== null && slp.deviation > 60) tips.push(`Seus horários de sono variaram cerca de ${dur(slp.deviation)}. Tente deitar em horários mais próximos.`);
  if (s.scheduled && s.coverage !== null && s.coverage < 0.5) tips.push('Menos da metade dos hábitos previstos teve registro. Talvez acompanhar menos hábitos fique mais leve.');
  if (!tips.length && s.recorded) tips.push('A semana foi consistente. Não é preciso acrescentar nada: manter já é bastante.');
  return { t, ws, we, s, p, rk, g, tips: tips.slice(0, 3), partial: we >= t, any: s.recorded || s.waterDays || s.sleepDays || s.exercises || s.readDays || s.care || s.tasksDone };
}
function weekly() {
  const t = today(), ws = S.week || (C.dow(t) === 0 ? C.weekStart(t) : C.addDays(C.weekStart(t), -7)), r = weekReport(ws), { s, p, rk } = r;
  const days = C.range(ws, r.we), hab = (l, none) => (l.length ? `<ul class="plainlist">${l.slice(0, 4).map(x => `<li><span>${esc(x.h.name)}</span><b>${pct(x.rate)}</b></li>`).join('')}</ul>` : `<p class="hint">${none}</p>`);
  const cmp = (a, b, da, db, f, min = 3) => { const x = C.compare(b, a, db, da, min); return x === null ? 'sem comparação com a semana anterior' : signed(x, f) + ' sobre a semana anterior'; };
  return `<div class="daynav"><button class="ib" data-a="week:${C.addDays(ws, -7)}" aria-label="Semana anterior">${icon('left')}</button><b>${fShort(ws)} a ${fShort(r.we)}</b><button class="ib" data-a="week:${C.addDays(ws, 7)}" ${r.we >= t ? 'disabled' : ''} aria-label="Próxima semana">${icon('right')}</button></div>
  ${r.partial ? '<p class="hint center">Semana em andamento: os números ainda mudam.</p>' : ''}
  ${r.any ? `<section class="hero">${ring(s.rate, s.rate === null ? '–' : pct(s.rate), s.rate === null ? 'sem dados' : 'consistência')}<div class="herot"><p><b>${num(s.habitDays)}</b> ${s.habitDays === 1 ? 'dia' : 'dias'} com hábitos registrados</p><p>${esc(cmp(s.rate, p.rate, s.habitDays, p.habitDays, pp))}</p></div></section>
  ${card('Mais consistentes', hab(rk.consistent, 'Sem registros suficientes nesta semana.'))}${card('Precisam de atenção', hab(rk.attention, 'Nenhum hábito registrado ficou abaixo de 60%.') + (rk.noData.length ? `<p class="hint">Sem dados: ${rk.noData.map(x => esc(x.h.name)).join(', ')}.</p>` : ''))}
  ${card('Hidratação', `${bars(days.map(d => ({ label: DOW3[C.dow(d)], tip: fShort(d), value: C.on(D, 'water', d).length ? C.waterTotal(D, d) : null })), { goal: r.g, fmt: fmtW, title: 'Água por dia' })}<p class="sub">Média ${s.water === null ? 'sem dados' : fmtW(s.water)} · ${esc(cmp(s.water, p.water, s.waterDays, p.waterDays, fmtW))}</p>`)}
  ${card('Sono', `${bars(days.map(d => ({ label: DOW3[C.dow(d)], tip: fShort(d), value: d > t ? null : C.sleepOn(D, d) })), { fmt: dur, title: 'Horas de sono' })}<p class="sub">Média ${dur(s.sleep)} · ${esc(cmp(s.sleep, p.sleep, s.sleepDays, p.sleepDays, dur))}</p>`)}
  ${card('Movimento, leitura e cuidado', `<div class="stats">${stat(num(s.exercises), s.exercises === 1 ? 'exercício' : 'exercícios', plural(s.exerciseDays, 'dia', 'dias'))}${stat(s.readDays ? dur(s.readMinutes) : 'sem dados', 'de leitura', plural(s.pages, 'página', 'páginas'))}${stat(num(s.routinesM), s.routinesM === 1 ? 'manhã completa' : 'manhãs completas')}${stat(num(s.routinesN), s.routinesN === 1 ? 'noite completa' : 'noites completas')}</div><p class="sub">${plural(s.care, 'dia com algum autocuidado', 'dias com algum autocuidado')} · ${plural(s.hair, 'cuidado capilar', 'cuidados capilares')} · ${plural(s.tasksDone, 'tarefa concluída', 'tarefas concluídas')}</p>`)}
  ${r.tips.length ? card('Pequenas sugestões', `<ul class="tips">${r.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="hint">Baseadas só nos seus registros desta semana.</p>`) : ''}${btn('Compartilhar resumo', 'shareweek:' + ws, 'ghost wide')}` : empty('Sem registros nesta semana. Isso não conta como falha.')}`;
}

/* ---------- Ciclo de 90 dias ---------- */
const cycle = () => get('cycles', S.cycle) || recent('cycles')[0];
const METR = [
  ['Água por dia', s => s.water, s => s.waterDays, fmtW2], ['Sono', s => s.sleep, s => s.sleepDays, dur], ['Disposição (1 a 5)', s => s.mood, s => s.moodDays, v => num(v, 1)],
  ['Exercícios', s => s.exercises, s => s.exerciseDays, num, 1], ['Tempo de exercício', s => s.exerciseMinutes, s => s.exerciseDays, dur, 1], ['Dias com autocuidado', s => s.care, s => s.care, num, 1], ['Cuidados capilares', s => s.hair, s => s.hair, num, 1],
  ['Tempo de leitura', s => s.readMinutes, s => s.readDays, dur, 1], ['Livros concluídos', s => s.books, s => s.books || s.readDays, num, 1], ['Aprendizados', s => s.knowledge, s => s.knowledge, num, 1], ['Tarefas concluídas', s => s.tasksDone, s => s.tasksDone, num, 1], ['Consistência', s => s.rate, s => s.habitDays, pct],
];
function fmtW2(v) { return fmtW(v); }
function compareTable(a, b, la, lb) {
  return `<table><thead><tr><th></th><th>${la}</th><th>${lb}</th><th>Diferença</th></tr></thead><tbody>${METR.map(([l, v, d, f, min = 3]) => { const da = d(a), db = d(b); return `<tr><th>${l}</th><td>${da ? f(v(a)) : 'sem dados'}</td><td>${db ? f(v(b)) : 'sem dados'}</td><td>${signed(C.compare(v(a), v(b), da, db, min), f === pct ? pp : f)}</td></tr>`; }).join('')}</tbody></table>`;
}
const assess = (c, n) => D.assessments.find(a => a.cycleId === c.id && +a.stage === n);
function journey() {
  const t = today(), c = cycle();
  if (!c) return `${card('Meu antes e depois', `<p>Faça uma avaliação hoje e outras aos 30, 60 e 90 dias. No fim, o app monta “Minha evolução em 90 dias” com os seus registros reais.</p>${btn('Começar meu ciclo', 'new:cycles', 'wide')}`)}${card('Diário de evolução', listOf('diary', recent('diary')), add('diary', 'Escrever'))}`;
  const i = C.cycleInfo(c, t), done = i.months.filter(m => m.from <= t), pick = k => (S[k] !== undefined && done[S[k]] ? S[k] : null), a = pick('ca') ?? 0, b = pick('cb') ?? Math.max(0, done.length - 1), sum = done.map(m => C.summary(D, m.from, m.to, t));
  const all = recent('cycles');
  return `${all.length > 1 ? `<div class="filters">${all.map(x => `<button data-a="cycle:${esc(x.id)}" aria-pressed="${x.id === c.id}">${esc(x.title)}, ${fShort(x.start)}</button>`).join('')}</div>` : ''}
  <section class="hero">${ring(i.day / 90, i.day, 'de 90 dias')}<div class="herot"><p><b>${esc(c.title)}</b></p><p>${fDate(c.start)} a ${fDate(i.end)}</p><button class="link" data-a="edit:cycles~${esc(c.id)}">Editar ciclo</button></div></section>
  ${i.complete ? btn('Ver “Minha evolução em 90 dias”', 'go:relatorio90/' + esc(c.id), 'wide') : ''}
  ${card('Avaliações', `<ol class="stages">${i.stages.map(s => { const x = assess(c, s.n); return `<li class="${x ? 'done' : s.open ? 'open' : ''}"><button data-a="assess:${esc(c.id)}~${s.n}" ${s.open || x ? '' : 'disabled'}><i>${x ? icon('check') : ''}</i><b>${s.n ? s.n + ' dias' : 'Início'}</b><span>${x ? 'feita em ' + fDate(x.date) : s.open ? 'disponível' : 'a partir de ' + fShort(s.date)}</span></button></li>`; }).join('')}</ol>`)}
  ${card('Comparar períodos', done.length < 2 ? empty(i.day ? 'A comparação começa no dia 31, quando houver dois períodos.' : 'O ciclo ainda não começou.') : `<div class="cmpick">${[['ca', a], ['cb', b]].map(([k, v]) => `<label>${k === 'ca' ? 'De' : 'Para'}<select data-cmp="${k}">${done.map((m, n) => `<option value="${n}" ${n === v ? 'selected' : ''}>${m.label}</option>`).join('')}</select></label>`).join('')}</div>${compareTable(sum[a], sum[b], done[a].label, done[b].label)}<p class="hint">${done[b].to >= t ? 'O segundo período ainda está em andamento. ' : ''}Sem dados não é avanço nem retrocesso.</p>`)}
  ${card('Metas do ciclo', listOf('cycleGoals', D.cycleGoals.filter(g => g.cycleId === c.id), { max: 20, none: 'O que você quer alcançar nestes 90 dias?' }), add('cycleGoals', 'Meta', 'cycle:' + esc(c.id)))}
  ${card('Conquistas e mudanças', listOf('wins', recent('wins')), add('wins'))}
  ${card('Diário de evolução', listOf('diary', recent('diary')), add('diary', 'Escrever'))}
  ${btn('Começar outro ciclo', 'new:cycles', 'ghost wide')}`;
}
const jornada = () => page('Meu antes e depois', 'Evolução de 90 dias', journey(), 'areas');

function relatorio90(id) {
  const c = get('cycles', id), t = today(); if (!c) return jornada();
  const i = C.cycleInfo(c, t); if (!i.complete) return page('Minha evolução em 90 dias', '', empty(`O relatório fica pronto no dia 90, em ${fDate(i.end)}.`), 'jornada');
  const [m1, , m3] = i.months.map(m => C.summary(D, m.from, m.to, t)), all = C.summary(D, c.start, i.end, t), inR = d => d >= c.start && d <= i.end;
  const wk = i.weeks.map(w => C.summary(D, w.from, w.to, t)), W = (f, has) => wk.map((s, n) => ({ label: String(n + 1), tip: `Semana ${n + 1}`, value: has(s) ? f(s) : null }));
  const inc = C.incorporated(D, i.months[2].from, i.months[2].to, t), goals = D.cycleGoals.filter(g => g.cycleId === c.id), ok = goals.filter(g => g.status === 'alcancada'), adj = goals.filter(g => g.status !== 'alcancada');
  const ch = D.goals.map(g => ({ g, p: C.goalProgress(D, g, t) })).filter(x => x.p.reachedAt && inR(x.p.reachedAt)), wins = recent('wins').filter(w => inR(w.date)), first = assess(c, 0), last = assess(c, 90) || assess(c, 60) || assess(c, 30), dia = recent('diary').filter(d => inR(d.date));
  const ph = [first, last].map(x => x?.photos?.[0]);
  const text = (l, x) => (x ? `<p class="lbl">${esc(l)}</p><p class="pre">${esc(x)}</p>` : '');
  return page('Minha evolução em 90 dias', `${fDate(c.start)} a ${fDate(i.end)}`, `
  <section class="hero">${ring(all.rate, all.rate === null ? '–' : pct(all.rate), all.rate === null ? 'sem dados' : 'consistência')}<div class="herot"><p><b>${num(all.habitDays)}</b> dias com hábitos registrados</p><p><b>${num(inc.length)}</b> ${inc.length === 1 ? 'hábito incorporado' : 'hábitos incorporados'}</p><p><b>${num(ok.length + ch.length)}</b> ${ok.length + ch.length === 1 ? 'meta alcançada' : 'metas alcançadas'}</p></div></section>
  ${card('Primeiro mês e terceiro mês', compareTable(m1, m3, 'Dias 1–30', 'Dias 61–90') + '<p class="hint">Sem dados não é avanço nem retrocesso: só falta registro para comparar.</p>')}
  ${card('Evolução por semana', `${bars(W(s => s.rate * 100, s => s.rate !== null), { max: 100, every: 2, fmt: v => Math.round(v) + '%', title: 'Consistência' })}${bars(W(s => s.water, s => s.waterDays), { every: 2, fmt: fmtW, title: 'Água por dia' })}${bars(W(s => s.sleep, s => s.sleepDays), { every: 2, fmt: dur, title: 'Sono' })}${bars(W(s => s.exercises, s => s.exercises), { every: 2, fmt: v => plural(v, 'sessão', 'sessões'), title: 'Exercícios' })}${bars(W(s => s.readMinutes, s => s.readDays), { every: 2, fmt: dur, title: 'Leitura' })}`)}
  ${ph[0] && ph[1] && first !== last ? card('Antes e depois', `<div class="ba">${ph.map((p, n) => `<figure><img data-photo="${esc(p)}" alt="${n ? 'Depois' : 'Antes'}"><figcaption>${n ? 'Depois' : 'Antes'} · ${fDate([first, last][n].date)}</figcaption></figure>`).join('')}</div>`) : ''}
  ${card('Sua percepção', first && last && first !== last ? `<table><thead><tr><th></th><th>Início</th><th>${last.stage} dias</th><th>Diferença</th></tr></thead><tbody>${AREAS.map(([k, l]) => { const x = first['r_' + k], y = last['r_' + k]; return `<tr><th>${l}</th><td>${x || 'sem dados'}</td><td>${y || 'sem dados'}</td><td>${x && y ? signed(y - x, num) : '–'}</td></tr>`; }).join('')}</tbody></table>` : empty('É preciso a avaliação inicial e ao menos mais uma para comparar.'))}
  ${card('Hábitos incorporados', inc.length ? `<ul class="plainlist">${inc.map(r => `<li><span>${esc(r.h.name)}</span><b>${pct(r.rate)}</b></li>`).join('')}</ul><p class="hint">No terceiro mês: 80% ou mais de conclusão, com registro em pelo menos metade das vezes previstas.</p>` : '<p class="hint">Nenhum hábito atingiu o critério: 80% no terceiro mês, com registro em pelo menos metade das vezes previstas.</p>')}
  ${card('Planejado e alcançado', `<p class="lbl">Alcançadas</p>${ok.length || ch.length ? `<ul class="list">${ok.map(g => rowOf('cycleGoals', g)).join('')}${ch.map(x => rowOf('goals', x.g)).join('')}</ul>` : '<p class="hint">Nenhuma marcada como alcançada.</p>'}<p class="lbl">A ajustar ou em andamento</p>${adj.length ? `<ul class="list">${adj.map(g => rowOf('cycleGoals', g)).join('')}</ul>` : '<p class="hint">Nenhuma.</p>'}`)}
  ${card('Principais conquistas e mudanças', wins.length ? `<ul class="list">${wins.map(w => rowOf('wins', w)).join('')}</ul>` : '<p class="hint">Nenhuma anotada no período.</p>')}
  ${card('Reflexões', [last && text('Conquistas', last.achieved), last && text('Dificuldades', last.hard), last && text('Mudanças percebidas', last.changed), dia[0] && DIARY.map(q => text(q[1], dia[0][q[0]])).join('')].filter(Boolean).join('') || '<p class="hint">Sem anotações no período. Você ainda pode escrever.</p>', add('diary', 'Escrever'))}
  ${btn('Compartilhar resumo', 'share90:' + esc(c.id), 'ghost wide')}`, 'jornada');
}
export async function loadPhotos() { for (const el of $$('img[data-photo]')) { const p = await getPhoto(el.dataset.photo); if (p) el.src = p.data; else el.closest('figure').remove(); } }
document.addEventListener('change', e => { const k = e.target.dataset?.cmp; if (k) { S[k] = +e.target.value; render(); } });

export const EVOLUTION = { evolucao, jornada, relatorio90 };
export const EVO_ACTIONS = {
  month: m => { S.month = m; render(); }, week: w => { S.week = w; render(); }, cycle: id => { S.cycle = id; render(); },
  assess: (cycleId, n) => { const x = D.assessments.find(a => a.cycleId === cycleId && +a.stage === +n); edit('assessments', x?.id, { cycleId, stage: +n }); },
  shareweek: ws => { const { s, rk, tips, we } = weekReport(ws); shareText('Relatório da semana', [`Meu Ritmo: semana de ${fDate(ws)} a ${fDate(we)}`, `Consistência: ${pct(s.rate)}`, `Mais consistentes: ${rk.consistent.slice(0, 3).map(r => r.h.name).join(', ') || 'sem dados'}`, `Precisam de atenção: ${rk.attention.slice(0, 3).map(r => r.h.name).join(', ') || 'nenhum'}`, `Água por dia: ${s.water === null ? 'sem dados' : fmtW(s.water)}`, `Sono: ${dur(s.sleep)}`, `Exercícios: ${s.exercises}`, `Leitura: ${s.readDays ? dur(s.readMinutes) : 'sem dados'}`, `Dias com autocuidado: ${s.care}`, ...tips.map(x => '- ' + x)].join('\n')); },
  share90: id => { const c = get('cycles', id), t = today(), i = C.cycleInfo(c, t), [a, , b] = i.months.map(m => C.summary(D, m.from, m.to, t)); shareText('Minha evolução em 90 dias', [`Minha evolução em 90 dias: ${fDate(c.start)} a ${fDate(i.end)}`, 'Primeiro mês e terceiro mês', ...METR.map(([l, v, d, f]) => `${l}: ${d(a) ? f(v(a)) : 'sem dados'} e ${d(b) ? f(v(b)) : 'sem dados'}`), ...D.cycleGoals.filter(g => g.cycleId === id).map(g => `Meta: ${g.title} (${lab(CGST, g.status).toLowerCase()})`)].join('\n')); },
};
