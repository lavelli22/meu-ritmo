// Treino e dieta: treinos com cargas, cardio, corrida, cardápio, medidas e evolução. Conteúdo trazido do maromba.
import * as C from './calc.js';
import { D, get, saveMany, saveSettings, remove } from './db.js';
import { SCH, edit, MODS } from './schemas.js';
import { $, $$, esc, icon, today, num, dur, fDate, fShort, fRel, fMonth, plural, parseNum, toast, fail, sheet, ask, form, bars, line, meter, ring } from './ui.js';
import { S, page, card, seg, segv, add, empty, btn, stat, listOf, recent, fmtW, waterButtons, render, go, markLinked } from './app.js';
import { how } from './guide.js';
import { liftOf, planCard, planLine, planShort } from './plan.js';
import { WORKOUTS, OLD, FOODS, MEALS, MENU, WEEKEND, RECIPES } from './fitness-data.js';

/* ================= DADOS ================= */
const GOALS = { cardio: 45, sleep: 8, prot: 120, kcal: 1700, carb: 180, gord: 55, week: 5 };
const goalsOf = () => ({ ...GOALS, ...D.settings.fit });
export const date = () => S.fit || today();
const dayRec = d => C.on(D, 'fitDays', d)[0];
export const day = d => dayRec(d) || {};
const log = (d, ex) => C.on(D, 'liftLogs', d).find(l => l.exId === ex);
const mealsOn = d => C.on(D, 'mealLogs', d);
export const plan = () => (D.workouts.length ? [...D.workouts].sort((a, b) => a.order - b.order) : WORKOUTS);
const okSets = l => (l?.sets || []).filter(s => s?.ok);
const setCount = e => parseInt(e.r, 10) || 3;
const volume = d => C.sum(C.on(D, 'liftLogs', d).flatMap(okSets).map(s => (s.kg || 0) * (s.rep || 0)));
const setText = s => `${num(s.kg || 0, 2)}×${num(s.rep || 0)}`;
const top = l => Math.max(0, ...okSets(l).map(s => s.kg || 0));
const history = ex => D.liftLogs.filter(l => l.exId === ex && okSets(l).length).sort((a, b) => a.date.localeCompare(b.date));
const bump = v => Math.round(v * 100) / 100;
const round5 = v => Math.round(v / 5) * 5;

const total = items => items.reduce((t, [n, g]) => t.map((v, i) => v + (FOODS[n]?.[i] || 0) * g / 100), [0, 0, 0, 0]);
const macros = t => `${num(t[0])} kcal · P ${num(t[1])} · C ${num(t[2])} · G ${num(t[3])} g`;
const eaten = d => mealsOn(d).reduce((t, m) => [t[0] + m.kcal, t[1] + m.prot, t[2] + m.carb, t[3] + m.gord], [0, 0, 0, 0]);
const protein = d => eaten(d)[1] + (day(d).prot || 0);
const sleepHours = d => { const m = C.sleepOn(D, d); return m === null ? day(d).sleepH ?? null : m / 60; };

// Metas do dia; a de água é a mesma da área Água e só entra se estiver definida.
function parts(d) {
  const g = goalsOf(), r = day(d), w = C.waterGoal(D, d), cap = (v, t) => Math.min(1, (v || 0) / t);
  return [cap(r.cardio, g.cardio), ...(w ? [cap(C.waterTotal(D, d), w)] : []), cap(sleepHours(d), g.sleep), cap(protein(d), g.prot), C.trained(D, d) || r.mod?.includes('Descanso') ? 1 : 0];
}
const score = d => C.avg(parts(d));
const cardioMet = d => (day(d).cardio || 0) >= goalsOf().cardio;

/* As gravações entram em fila: cada uma parte do que a anterior deixou, mesmo com toques rápidos. */
let queue = Promise.resolve();
const run = f => { const p = queue.then(f); queue = p.catch(() => {}); return p; };
export const saveDay = (d, patch, quiet) => run(() => { const r = dayRec(d) || { date: d, mod: [] }; return saveMany('fitDays', [{ ...r, ...(typeof patch === 'function' ? patch(r) : patch) }], quiet); });
const saveLog = (d, ex, change, quiet) => run(async () => {
  const old = log(d, ex.id), l = { date: d, exId: ex.id, workoutId: current().id, ...old, name: ex.n, sets: (old?.sets || []).map(s => ({ ...s })) };
  change(l);
  const used = l.sets.some(s => s && (s.ok || s.kg || s.rep)) || ['rir', 'rpe', 'pain', 'obs'].some(k => l[k]);
  if (!used && old && !quiet) return remove('liftLogs', old.id);
  await saveMany('liftLogs', [l], quiet);
  if (d === today() && !day(d).t0) await saveMany('fitDays', [{ date: d, mod: [], ...dayRec(d), t0: Date.now() }], true);
});
// Quantos exercícios do treino foram concluídos no dia.
export const liftDone = (w, d) => w.ex.filter(e => okSets(log(d, e.id)).length >= setCount(e)).length;
// Quem já tinha mudado os treinos escolhe se quer os novos; nada é trocado sem pedir.
export const hasNew = () => D.settings.fitPlan !== 'own' && D.workouts.length > 0 && WORKOUTS.some(w => D.workouts.find(x => x.id === w.id)?.v !== w.v);
export const newCard = () => (hasNew() ? card('Treinos revisados', `<p>Há uma versão nova dos treinos A a E, sem exercícios repetidos e combinada com a corrida. Os seus treinos personalizados continuam como estão até você trocar.</p><div class="row2">${btn('Usar os novos', 'fitnew')}${btn('Manter os meus', 'fitown', 'ghost')}</div>`) : '');
const savePlan = change => run(async () => {
  const p = structuredClone(plan()); if (change(p) === false) return;
  await saveMany('workouts', p.map((w, i) => ({ ...w, order: i })));
});

/* ================= DIA ================= */
const hero = d => {
  const s = score(d), g = goalsOf(), w = C.range(C.weekStart(d), C.addDays(C.weekStart(d), 6)), n = w.filter(x => C.trained(D, x)).length;
  return `${ring(s, Math.round(s * 100) + '%', 'do dia')}<div class="herot"><p><b>${n}</b> de ${plural(g.week, 'treino na semana', 'treinos na semana')}</p><p><b>${w.filter(cardioMet).length}</b> de 7 dias com o cardio cumprido</p></div>`;
};
const cellClass = d => (cardioMet(d) ? 'l4' : C.trained(D, d) ? 'l2' : 'lnone');
const cellText = d => (cardioMet(d) ? 'cardio cumprido' : C.trained(D, d) ? 'treinou' : 'sem treino registrado');
const cell = (d, label, on) => `<button class="${cellClass(d)} ${on ? 'now' : ''}" data-a="fitday:${d}" ${d > today() ? 'disabled' : ''} aria-label="${esc(fDate(d))}: ${cellText(d)}">${label}</button>`;
const legend = '<div class="legend"><span><i class="l2"></i>treinou</span><span><i class="l4"></i>cumpriu o cardio</span></div>';
const field = (d, k, label, unit) => `<label class="fitfld">${label}<div class="unit"><input inputmode="decimal" autocomplete="off" data-fd="${k}" data-d="${d}" value="${esc(String(day(d)[k] ?? '').replace('.', ','))}"><span>${unit}</span></div></label>`;
const rate = (d, k, label) => `<p class="lbl">${label}</p><div class="rate">${[1, 2, 3, 4, 5].map(n => `<button data-a="fitrate:${k}~${n}" aria-pressed="${+day(d)[k] === n}" aria-label="${label}: ${n} de 5">${n}</button>`).join('')}</div>`;
function pace(d) {
  const { km, min } = day(d); if (!(km > 0 && min > 0)) return '<span class="hint">Preencha distância e tempo para ver o ritmo da corrida.</span>';
  const s = Math.round(min / km * 60);
  return `<b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} por km</b> · ${num(60 * km / min, 1)} km/h`;
}
const protLine = d => { const v = protein(d), g = goalsOf().prot; return `<div class="goalrow"><span>Proteína</span><b>${num(v)} de ${num(g)} g</b></div>${meter(v / g, 'Proteína')}`; };
function dia(d) {
  const g = goalsOf(), r = day(d), ws = C.weekStart(d), w = C.waterTotal(D, d), wg = C.waterGoal(D, d), sl = sleepHours(d);
  return `<section class="hero" id="fithero">${hero(d)}</section>
  ${planCard(d)}
  ${card('Semana', `<div class="cells">${C.range(ws, C.addDays(ws, 6)).map((x, i) => cell(x, 'STQQSSD'[i], x === d)).join('')}</div>${legend}`)}
  ${card('Treinei', `<div class="togs">${MODS.map(m => `<button data-a="fitmod:${m}" aria-pressed="${!!r.mod?.includes(m)}">${m}</button>`).join('')}</div>${btn('Abrir treino de musculação', 'seg:fit~treino', 'ghost wide')}`)}
  ${card('Cardio', `<div class="big"><b>${num(r.cardio || 0)} min</b><span>de ${num(g.cardio)} min</span></div>${meter((r.cardio || 0) / g.cardio, 'Cardio')}<div class="quickwater five">${[5, 10, 15, 30, -5].map(n => `<button data-a="fitcardio:${n}" aria-label="${n > 0 ? 'Somar' : 'Tirar'} ${Math.abs(n)} minutos">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`).join('')}</div>`)}
  ${card('Corrida', `<div class="fitgrid">${field(d, 'km', 'Distância', 'km')}${field(d, 'min', 'Tempo', 'min')}</div><p id="fitpace">${pace(d)}</p>`)}
  ${card('Cuidados', `<div class="goalrow"><span>Água</span><b>${fmtW(w)}${wg ? ' de ' + fmtW(wg) : ''}</b></div>${wg ? meter(w / wg, 'Água') : '<button class="link" data-a="watergoal">Definir meta de água</button>'}${waterButtons(d)}
    <div class="goalrow"><span>Sono</span><b>${sl === null ? 'sem registro' : `${dur(sl * 60)} de ${num(g.sleep, 1)} h`}</b></div>${sl === null ? `<button class="slot" data-a="new:sleep~${d}">${icon('plus')}Registrar como dormiu</button>` : meter(sl / g.sleep, 'Sono')}
    <div id="fitprot">${protLine(d)}</div>${field(d, 'prot', 'Proteína fora do cardápio', 'g')}
    ${rate(d, 'food', 'Alimentação')}${rate(d, 'rec', 'Recuperação muscular')}<p class="hint">1 = ruim · 5 = ótima. Toque de novo para limpar.</p>`)}`;
}

/* ================= TREINO ================= */
// Abre no treino já iniciado no dia ou, se não houver, no seguinte ao último feito.
function current() {
  const p = plan(), d = date(), id = S.wk || C.on(D, 'liftLogs', d)[0]?.workoutId;
  if (id && p.some(w => w.id === id)) return p.find(w => w.id === id);
  const due = liftOf(d); if (due) return due;
  const last = D.liftLogs.filter(l => l.date < d && okSets(l).length).sort((a, b) => b.date.localeCompare(a.date))[0], i = p.findIndex(w => w.id === last?.workoutId);
  return p[(i + 1) % p.length];
}
function exHead(e, i, w, d) {
  const h = history(e.id), prev = h.filter(l => l.date < d), best = Math.max(0, ...prev.map(top)), now = top(log(d, e.id)), last = prev[prev.length - 1];
  const stall = prev.length >= 3 && best > 0 && new Set(prev.slice(-3).map(top)).size === 1;
  return `<b>${esc(e.n)}</b>${best && now > best ? `<em class="tag good">${icon('medal')}recorde</em>` : ''}<span>${esc(e.r)}${e.bi && i < w.ex.length - 1 ? ' · bi-set com o próximo, sem descanso' : ''}${w.ex[i - 1]?.bi ? ' · fecha o bi-set, descanse' : ''}</span>
    <span>${last ? `Última (${fShort(last.date)}): ${okSets(last).map(setText).join(', ')}${best ? ` · maior carga: ${num(best, 2)} kg` : ''}` : 'Primeiro registro'}</span>${stall ? '<span>Carga estável há 3 treinos: tente mais uma repetição ou um pouco de peso.</span>' : ''}`;
}
const inField = v => esc(v === null || v === undefined ? '' : String(v).replace('.', ','));
function treino(d) {
  const w = current(), done = liftDone(w, d), ed = S.fitEdit;
  return `${newCard()}<div class="filters">${plan().map(x => `<button data-a="fitwk:${esc(x.id)}" aria-pressed="${x.id === w.id}" aria-label="${esc(x.name)}">${esc(x.name.split(' · ')[0])}</button>`).join('')}</div>
  ${card(w.name, `<div class="goalrow"><span>Exercícios concluídos</span><b>${done} de ${w.ex.length}</b></div>${meter(done / (w.ex.length || 1), 'Exercícios')}<p class="lbl">Descanso</p><div class="quickwater three">${[60, 90, 120].map(s => `<button data-a="fitrest:${s}">${s} s</button>`).join('')}</div>${ed ? `<div class="linkrow"><button class="link" data-a="fitwname">Renomear</button><button class="link" data-a="fitwcopy">Duplicar</button><button class="link" data-a="fitex:">${icon('plus')}Exercício</button>${plan().length > 1 ? '<button class="link" data-a="fitwdel">Excluir treino</button>' : ''}</div>` : ''}`, `<button class="link" data-a="fitedit">${ed ? 'Concluir edição' : 'Editar'}</button>`)}
  ${w.ex.map((e, i) => {
    const l = log(d, e.id), n = Math.max(setCount(e), l?.sets?.length || 0);
    return `<section class="card ex"><div class="exh" data-head="${esc(e.id)}">${exHead(e, i, w, d)}</div>
    <button class="link howto" data-a="how:${esc(e.n)}~${esc(e.r)}" aria-label="Como fazer ${esc(e.n)}">${icon('search')}Como fazer</button>
    ${ed ? `<div class="linkrow"><button class="link" data-a="fitex:${esc(e.id)}">Editar exercício</button>${i ? `<button class="link" data-a="fitup:${esc(e.id)}">Subir</button>` : ''}</div>` : ''}
    <div class="sets">${Array.from({ length: n }, (_, j) => { const s = l?.sets?.[j] || {}, k = `${esc(e.id)}~${j}`; return `<div><span>${j + 1}ª</span><input inputmode="decimal" autocomplete="off" placeholder="kg" aria-label="${esc(e.n)}, ${j + 1}ª série, carga em kg" data-set="${k}~kg" value="${inField(s.kg)}"><input inputmode="numeric" autocomplete="off" placeholder="${/\d s\b/.test(e.r) ? 'seg' : 'reps'}" aria-label="${esc(e.n)}, ${j + 1}ª série, ${/\d s\b/.test(e.r) ? 'segundos' : 'repetições'}" data-set="${k}~rep" value="${inField(s.rep)}"><button class="tick ${s.ok ? 'done' : ''}" data-a="fitset:${k}" aria-pressed="${!!s.ok}" aria-label="Concluir ${j + 1}ª série de ${esc(e.n)}">${icon('check')}</button></div>`; }).join('')}</div>
    <details ${['rir', 'rpe', 'pain', 'obs'].some(k => l?.[k]) || S.fitOpen === e.id ? 'open' : ''}><summary>Esforço, dor e observações</summary><div class="fitgrid">${[['rir', 'RIR (reps na reserva)'], ['rpe', 'RPE (esforço 0–10)'], ['pain', 'Dor ou desconforto'], ['obs', 'Observações']].map(([k, t]) => `<label class="fitfld">${t}<input autocomplete="off" maxlength="300" data-lx="${esc(e.id)}~${k}" value="${esc(l?.[k])}"></label>`).join('')}</div></details>
    ${e.bi && i < w.ex.length - 1 ? '' : `<button class="link" data-a="fitrest:${S.restSec || 60}">Descansar ${S.restSec || 60} s</button>`}</section>`;
  }).join('') || empty('Este treino está vazio. Toque em Editar para incluir exercícios.')}
  ${w.ex.length ? btn('Finalizar treino', 'fitend', 'wide') : ''}`;
}
function finish() {
  const w = current(), d = date(), done = w.ex.filter(e => okSets(log(d, e.id)).length >= setCount(e)).length, r = day(d);
  if (!w.ex.some(e => okSets(log(d, e.id)).length)) return toast('Marque ao menos uma série como concluída.');
  const recs = w.ex.filter(e => { const b = Math.max(0, ...history(e.id).filter(l => l.date < d).map(top)); return b && top(log(d, e.id)) > b; });
  stopRest();
  sheet('Treino concluído', `<div class="stats">${stat(`${done} de ${w.ex.length}`, 'exercícios')}${stat(num(volume(d)) + ' kg', 'volume do dia', 'carga × repetições')}${d === today() && r.t0 ? stat(dur(Math.max(1, (Date.now() - r.t0) / 6e4)), 'desde a primeira série') : ''}${stat(num(recs.length), recs.length === 1 ? 'recorde' : 'recordes')}</div>${recs.length ? `<p class="hint box">Recorde em: ${recs.map(e => esc(e.n)).join(', ')}.</p>` : ''}<button class="btn wide" data-close>Fechar</button>`);
}
/* Cronômetro de descanso: fica visível em qualquer ponto da lista. */
let restTimer;
function stopRest() { clearInterval(restTimer); S.restEnd = 0; $('#rest')?.remove(); }
function startRest(sec) {
  stopRest(); S.restSec = sec; S.restEnd = Date.now() + sec * 1000;
  document.body.insertAdjacentHTML('beforeend', '<button id="rest" data-a="fitreststop" aria-label="Parar o descanso"></button>');
  const tick = () => { const s = Math.ceil((S.restEnd - Date.now()) / 1000), el = $('#rest'); if (!el || s < -5) return stopRest(); if (s <= 0 && !el.classList.contains('go')) { el.classList.add('go'); navigator.vibrate?.(200); } el.textContent = s > 0 ? `Descanso ${s} s` : 'Pode ir!'; };
  tick(); restTimer = setInterval(tick, 250);
}

/* ================= DIETA ================= */
const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const menuRec = w => D.menus.find(m => m.dow === w);
const menuOf = w => structuredClone(menuRec(w)?.meals || MENU[w]);
const menuDay = () => S.menuDay ?? C.dow(date());
const mealLog = (d, m) => mealsOn(d).find(l => l.meal === m);
const mealRow = (d, m, items) => { const t = total(items); return { date: d, meal: m, kcal: Math.round(t[0]), prot: bump(t[1]), carb: bump(t[2]), gord: bump(t[3]), items }; };
// Muda uma refeição do cardápio; se ela já foi marcada no dia aberto, o consumo acompanha.
const saveMenu = (w, m, change) => { const d = date(); return run(async () => {
  const meals = menuOf(w); meals[m] = change(meals[m]) || meals[m];
  await saveMany('menus', [{ ...menuRec(w), dow: w, meals }], true);
  const l = w === C.dow(d) && mealLog(d, m);
  if (l) await saveMany('mealLogs', [{ ...l, ...mealRow(d, m, meals[m]) }], true);
  render();
}); };
function dieta(d) {
  const w = menuDay(), meals = menuOf(w), g = goalsOf(), e = eaten(d), extra = day(d).prot || 0;
  return `${card('Consumido no dia', [['Energia', e[0], g.kcal, 'kcal'], ['Proteínas', e[1] + extra, g.prot, 'g'], ['Carboidratos', e[2], g.carb, 'g'], ['Gorduras', e[3], g.gord, 'g']].map(([l, v, t, u]) => `<div class="goalrow"><span>${l}</span><b>${num(v)} de ${num(t)} ${u}</b></div>${meter(v / t, l)}`).join(''), '<button class="link" data-a="fitgoals">Metas</button>')}
  <div class="filters">${[1, 2, 3, 4, 5, 6, 0].map(x => `<button data-a="fitmenu:${x}" aria-pressed="${x === w}">${DAYS[x]}</button>`).join('')}</div>
  <p class="hint center">Cardápio de ${DAYS[w].toLowerCase()}: ${macros(total(meals.flat()))}</p>
  ${meals.map((items, m) => { const on = mealLog(d, m); return card(MEALS[m], `<p class="sub">${macros(total(items))}</p>
    ${m === 3 && (w === 0 || w === 6) ? `<div class="togs">${['Do plano', ...Object.keys(WEEKEND)].map(n => `<button data-a="fitdinner:${n}">${n}</button>`).join('')}</div>` : ''}
    <div class="foods">${items.map(([n, q], i) => { const opt = Object.keys(FOODS).filter(x => FOODS[x][4] === FOODS[n][4]), k = `${w}~${m}~${i}`; return `<div>${opt.length > 1 ? `<select data-food="${k}" aria-label="Trocar ${esc(n)}">${opt.map(x => `<option ${x === n ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<span>${esc(n)}</span>`}<input inputmode="numeric" autocomplete="off" data-grams="${k}" value="${inField(q)}" aria-label="Quantidade de ${esc(n)}"></div>`; }).join('')}</div>
    <button class="btn wide ${on ? '' : 'ghost'}" data-a="fiteat:${m}" aria-pressed="${!!on}">${on ? 'Comi' : 'Marcar como comido'}</button>`); }).join('')}
  ${card('Receitas', RECIPES.map(([n, k, ing, how]) => `<details><summary>${esc(n)} · cerca de ${k} kcal</summary><p>${esc(ing)}.</p><p class="hint">${esc(how)}</p></details>`).join(''))}
  ${menuRec(w) ? btn('Restaurar o cardápio deste dia', 'fitmenureset', 'ghost wide') : ''}
  <p class="hint center">Quantidades em g (leite em ml), alimento pronto; aveia, tapioca e pasta antes do preparo. Ao trocar um alimento, a quantidade é ajustada para manter as calorias. Valores aproximados.</p>`;
}

/* ================= CORPO ================= */
const BODY = [['weight', 'Peso', 'kg'], ['fat', 'Gordura', '%'], ['muscle', 'Massa muscular', 'kg'], ['waist', 'Cintura', 'cm'], ['hip', 'Quadril', 'cm'], ['thigh', 'Coxa', 'cm'], ['arm', 'Braço', 'cm']];
function corpo() {
  const rows = [...D.measures].sort((a, b) => a.date.localeCompare(b.date)), charts = BODY.map(([k, l, u]) => [l, u, rows.filter(r => r[k])  .map(r => ({ label: fShort(r.date), tip: fDate(r.date), value: +r[k] }))]).filter(x => x[2].length);
  return `${btn('Registrar medidas', 'new:measures~' + date(), 'wide')}
  ${charts.map(([l, u, p]) => card(l, line(p, { fmt: v => `${num(v, 1)} ${u}`, title: p.length > 1 ? 'Últimos registros' : 'Primeiro registro' }))).join('')}
  ${card('Registros', listOf('measures', recent('measures'), { max: 8, none: 'Peso, gordura, massa muscular e medidas aparecem aqui em gráficos.' }))}`;
}

/* ================= EVOLUÇÃO ================= */
export function fitSummary(from, to) {
  const ds = C.range(from, to < today() ? to : today()), r = ds.map(day);
  return { train: ds.filter(d => C.trained(D, d)).length, cardio: C.sum(r.map(x => x.cardio || 0)), met: ds.filter(cardioMet).length, volume: C.sum(ds.map(volume)), km: C.sum(r.map(x => x.km || 0)) };
}
export const fitStats = s => `<div class="stats">${stat(num(s.train), s.train === 1 ? 'treino' : 'treinos')}${stat(num(s.cardio) + ' min', 'de cardio', plural(s.met, 'dia na meta', 'dias na meta'))}${stat(num(s.volume) + ' kg', 'de volume')}${stat(num(s.km, 1) + ' km', 'de corrida')}</div>`;
function evolucao() {
  const t = today(), ms = S.fitMonth || C.monthStart(date()), me = C.monthEnd(ms), ws = C.weekStart(t), g = goalsOf(), yr = S.fitYear || +t.slice(0, 4), year = String(yr);
  const days = [...new Set([...D.fitDays, ...D.exercises].map(r => r.date))], tr = days.filter(d => C.trained(D, d)), cg = days.filter(cardioMet).length;
  const wd = [...new Set(D.water.map(r => r.date))].filter(d => { const w = C.waterGoal(D, d); return w && C.waterTotal(D, d) >= w; }).length;
  const pts = tr.length * 10 + cg * 10 + wd * 5, p = plan();
  const known = new Set(p.flatMap(w => w.ex.map(e => e.id))), gone = [...new Map(D.liftLogs.filter(l => !known.has(l.exId)).map(l => [l.exId, l.name]))];
  const first = [...D.liftLogs].filter(l => okSets(l).length).sort((a, b) => b.date.localeCompare(a.date))[0], sel = S.fitEx || first?.exId || p[0]?.ex[0]?.id, h = history(sel), kg = h.filter(l => top(l) > 0);
  const opts = (l, items) => (items.length ? `<optgroup label="${esc(l)}">${items.map(([id, n]) => `<option value="${esc(id)}" ${id === sel ? 'selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>` : '');
  const hist = [...D.fitDays].filter(r => r.mod?.length || r.cardio || r.km).sort((a, b) => b.date.localeCompare(a.date)), lim = S.fitMore || 8;
  const daysIn = C.diffDays(ms, me) + 1, inMonth = C.range(ms, me).filter(d => C.trained(D, d)).length;
  return `<div class="daynav"><button class="ib" data-a="fitmonth:${C.addMonths(ms, -1)}" aria-label="Mês anterior">${icon('left')}</button><b>${esc(fMonth(ms))}</b><button class="ib" data-a="fitmonth:${C.addMonths(ms, 1)}" ${me >= t ? 'disabled' : ''} aria-label="Próximo mês">${icon('right')}</button></div>
  ${card('Calendário de treinos', `<div><div class="dows">${[...'STQQSSD'].map(x => `<span>${x}</span>`).join('')}</div><div class="cells">${'<i></i>'.repeat((C.dow(ms) + 6) % 7)}${C.range(ms, me).map(d => cell(d, +d.slice(8), d === t)).join('')}</div>${legend}</div><p class="hint">${plural(inMonth, 'treino', 'treinos')} no mês: ${Math.min(100, Math.round(inMonth / (daysIn * g.week / 7) * 100))}% da frequência planejada. Toque num dia para abrir.</p>`)}
  ${card('Esta semana', fitStats(fitSummary(ws, t)))}${card('Semana anterior', fitStats(fitSummary(C.addDays(ws, -7), C.addDays(ws, -1))))}${card('Mês do calendário', fitStats(fitSummary(ms, me)))}
  ${card('Força', `<select data-fitex aria-label="Exercício">${p.map(w => opts(w.name, w.ex.map(e => [e.id, e.n]))).join('')}${opts('Fora dos treinos atuais', gone)}</select>${kg.length ? line(kg.map(l => ({ label: fShort(l.date), tip: fDate(l.date), value: top(l) })), { fmt: v => num(v, 2) + ' kg', title: 'Maior carga por treino' }) : ''}${kg.length > 1 ? `<p>${((v => (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), 1) + '%'))((top(kg[kg.length - 1]) / top(kg[0]) - 1) * 100)} desde o primeiro registro.</p>` : ''}${h.length ? `<ul class="plainlist">${h.slice(-6).reverse().map(l => `<li><span>${fDate(l.date)}</span><b>${okSets(l).map(setText).join(', ')}</b></li>`).join('')}</ul>` : '<p class="nodata">Marque as séries concluídas na aba Treino para ver a evolução da carga.</p>'}`)}
  ${card(year, bars(Array.from({ length: 12 }, (_, i) => { const m = `${year}-${String(i + 1).padStart(2, '0')}`, n = tr.filter(d => d.startsWith(m)).length; return { label: 'JFMAMJJASOND'[i], tip: fMonth(m + '-01'), value: m > t.slice(0, 7) ? null : n }; }), { goal: g.week * 4, fmt: v => plural(v, 'treino', 'treinos'), title: 'Treinos por mês' }), `<span class="arrows"><button class="ib" data-a="fityear:${yr - 1}" aria-label="Ano anterior">${icon('left')}</button><button class="ib" data-a="fityear:${yr + 1}" aria-label="Próximo ano">${icon('right')}</button></span>`)}
  ${card(`Nível ${1 + Math.floor(pts / 200)}`, `<div class="goalrow"><span>Para o próximo nível</span><b>${pts % 200} de 200 pontos</b></div>${meter(pts % 200 / 200, 'Próximo nível')}${[['Primeiro treino', tr.length, 1], ['10 treinos', tr.length, 10], ['50 treinos', tr.length, 50], ['7 dias de cardio na meta', cg, 7], ['30 dias de cardio na meta', cg, 30], ['14 dias hidratada', wd, 14]].map(([n, v, k]) => `<div class="goalrow ${v >= k ? 'won' : ''}"><span>${v >= k ? icon('medal') : ''}${n}</span><b>${Math.min(v, k)} de ${k}</b></div>${v >= k ? '' : meter(v / k, n)}`).join('')}<p class="hint">Treino e cardio na meta valem 10 pontos por dia; água na meta vale 5.</p>`)}
  ${card('Metas', `<ul class="plainlist">${[['Cardio', g.cardio, 'min por dia'], ['Sono', g.sleep, 'h'], ['Treinos', g.week, 'por semana'], ['Proteína', g.prot, 'g'], ['Energia', g.kcal, 'kcal'], ['Carboidratos', g.carb, 'g'], ['Gorduras', g.gord, 'g']].map(([l, v, u]) => `<li><span>${l}</span><b>${num(v, 1)} ${u}</b></li>`).join('')}</ul>`, '<button class="link" data-a="fitgoals">Mudar</button>')}
  ${card('Histórico', hist.length ? `<ul class="list">${hist.slice(0, lim).map(r => `<li class="row"><button class="grow" data-a="fitday:${r.date}"><b>${fRel(r.date)}</b><span>${esc(SCH.fitDays.sub(r))}</span></button></li>`).join('')}</ul>${hist.length > lim ? '<button class="link" data-a="fitmore">Mostrar mais</button>' : ''}` : empty('Seus dias de treino aparecem aqui.'))}
  ${D.exercises.length ? card('Exercícios registrados antes', listOf('exercises', recent('exercises'))) : ''}
  ${card('Já usava o maromba?', `<p>Traga seus treinos, cargas, medidas e cardápio para cá, sem perder o que já está no Meu Ritmo.</p>${btn('Trazer dados do maromba', 'fitimport', 'ghost wide')}`)}`;
}

/* ================= TELA E AÇÕES ================= */
function treinos() {
  const mode = segv('fit', 'dia'), d = date(), nav = mode === 'evolucao' || mode === 'corpo' ? '' : `<div class="daynav"><button class="ib" data-a="fitgo:${C.addDays(d, -1)}" aria-label="Dia anterior">${icon('left')}</button><b>${esc(fRel(d))}</b><button class="ib" data-a="fitgo:${C.addDays(d, 1)}" ${d >= today() ? 'disabled' : ''} aria-label="Próximo dia">${icon('right')}</button></div>`;
  return page('Treino e dieta', '', seg('fit', [['dia', 'Dia'], ['treino', 'Treino'], ['dieta', 'Dieta'], ['corpo', 'Corpo'], ['evolucao', 'Evolução']]) + nav + { dia, treino, dieta, corpo, evolucao }[mode](d), 'areas');
}
// Resumo na tela Hoje.
export function fitCard(d) {
  const r = day(d), g = goalsOf(), e = eaten(d), done = r.mod?.join(', ');
  return card('Treino e dieta', `${planLine(d)}<div class="pair"><button data-a="fitopen:dia~${d}">${icon('run')}<b>Treino</b><span>${esc(done || 'sem registro')} · cardio ${num(r.cardio || 0)} de ${num(g.cardio)} min</span></button><button data-a="fitopen:dieta~${d}">${icon('leaf')}<b>Dieta</b><span>${num(e[0])} de ${num(g.kcal)} kcal · proteína ${num(protein(d))} g</span></button></div>`);
}
export const fitArea = (d = today()) => { const m = day(d).mod; return m?.length ? m.join(', ') : planShort(d) || 'registrar treino'; };
const setDate = d => { S.fit = d >= today() ? null : d; S.wk = null; S.menuDay = null; };
const findEx = id => current().ex.find(e => e.id === id);
const exFields = [{ k: 'n', label: 'Exercício', required: true }, { k: 'sets', label: 'Séries', type: 'number', int: true, required: true, min: 1, max: 12, def: 3 }, { k: 'reps', label: 'Repetições', required: true, def: '8–12', ph: 'Ex.: 8–12' }, { k: 'bi', type: 'toggle', label: 'Bi-set', text: 'Fazer em bi-set com o próximo' }];
const newId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const FIT_SCREENS = { treinos };
export const FIT_ACTIONS = {
  how: (name, dose) => how(name, dose),
  fitown: async () => { await saveSettings({ fitPlan: 'own' }); toast('Seus treinos continuam como estão'); },
  fitnew: async () => {
    if (!(await ask('Usar os treinos novos?', 'Os treinos A a E passam para a versão nova. Treinos que você criou ficam, e as cargas já registradas continuam no histórico.', 'Usar os novos'))) return;
    const old = structuredClone(D.workouts), ids = new Set(WORKOUTS.map(w => w.id)), rest = old.filter(w => !ids.has(w.id)).sort((a, b) => a.order - b.order);
    await run(() => saveMany('workouts', [...WORKOUTS.map(w => ({ ...old.find(x => x.id === w.id), ...w })), ...rest].map((w, i) => ({ ...w, order: i })))); S.wk = null; render();
    toast('Treinos atualizados', 'Desfazer', () => run(async () => { for (const w of WORKOUTS) if (!old.some(x => x.id === w.id)) await remove('workouts', w.id); await saveMany('workouts', old); }).catch(fail), 8000);
  },
  fitgo: d => { setDate(d); render(); }, fitday: d => { setDate(d); S.seg.fit = 'dia'; render(); scrollTo(0, 0); }, fitopen: (tab, d) => { setDate(d); S.seg.fit = tab; go('treinos'); },
  fitmod: async m => {
    const d = date(); await saveDay(d, r => ({ mod: r.mod?.includes(m) ? r.mod.filter(x => x !== m) : [...(r.mod || []), m] }));
    const h = m !== 'Descanso' && day(d).mod?.includes(m) && await markLinked('treinos', d); if (h) toast(`Hábito “${h}” concluído`);
  },
  fitcardio: n => saveDay(date(), r => ({ cardio: Math.max(0, (r.cardio || 0) + +n) })),
  fitrate: (k, n) => saveDay(date(), r => ({ [k]: +r[k] === +n ? null : +n })),
  fitwk: id => { S.wk = id; render(); }, fitedit: () => { S.fitEdit = !S.fitEdit; render(); },
  fitset: async (id, j) => {
    const d = date(), e = findEx(id); let on;
    await saveLog(d, e, l => { l.sets[j] = { ...l.sets[j], ok: !l.sets[j]?.ok }; on = l.sets[j].ok; l.sets = Array.from(l.sets, s => s || {}); });
    if (on && !day(d).mod?.includes('Musculação')) await saveDay(d, r => ({ mod: [...(r.mod || []), 'Musculação'] }));
  },
  fitrest: s => startRest(+s), fitreststop: stopRest, fitend: finish,
  fitup: id => { const wid = current().id; return savePlan(p => { const x = p.find(w => w.id === wid).ex, i = x.findIndex(e => e.id === id); [x[i - 1], x[i]] = [x[i], x[i - 1]]; }); },
  fitex: id => {
    const wid = current().id, e = id ? findEx(id) : null, inPlan = p => p.find(w => w.id === wid), [, reps] = (e?.r || '').split('×');
    form({
      title: e ? 'Editar exercício' : 'Novo exercício', fields: exFields, values: e ? { n: e.n, sets: setCount(e), reps: reps || e.r, bi: e.bi } : {},
      onSave: v => savePlan(p => { const x = inPlan(p).ex, next = { n: v.n, r: `${v.sets}×${v.reps}`, bi: v.bi }; if (e) Object.assign(x.find(y => y.id === id), next); else x.push({ id: newId(), ...next }); }),
      onDelete: e ? async () => { if (!(await ask('Excluir exercício?', 'As cargas já registradas continuam no histórico.', 'Excluir', true))) return false; await savePlan(p => { const w = inPlan(p); w.ex = w.ex.filter(y => y.id !== id); }); return true; } : null,
    });
  },
  fitwname: () => { const w = current(); form({ title: 'Nome do treino', values: w, fields: [{ k: 'name', label: 'Nome', required: true, hint: 'O que vem antes de “ · ” aparece no botão. Ex.: A · Glúteos.' }], onSave: v => savePlan(p => { p.find(x => x.id === w.id).name = v.name; }) }); },
  fitwcopy: async () => { const w = current(), id = 'w' + newId(); await savePlan(p => { p.push({ id, name: w.name.replace(' · ', ' (cópia) · '), ex: w.ex.map(e => ({ ...e })) }); }); S.wk = id; render(); toast('Treino duplicado'); },
  fitwdel: async () => {
    const w = current();
    if (plan().length < 2 || !(await ask('Excluir este treino?', `“${w.name}” sai da lista. As cargas já registradas continuam no histórico.`, 'Excluir', true))) return;
    S.wk = null; await savePlan(() => {}); const undo = await remove('workouts', w.id); toast('Excluído', 'Desfazer', () => undo().catch(fail));
  },
  fitmenu: w => { S.menuDay = +w; render(); },
  fitdinner: n => { const w = menuDay(); return saveMenu(w, 3, () => structuredClone(WEEKEND[n] || MENU[w][3])); },
  fiteat: m => { const d = date(), w = menuDay(); return run(async () => { const l = mealLog(d, +m); if (l) await remove('mealLogs', l.id); else await saveMany('mealLogs', [mealRow(d, +m, menuOf(w)[m])]); }); },
  fitmenureset: async () => { const w = menuDay(), r = menuRec(w); if (r && await ask('Restaurar o cardápio?', 'As trocas feitas neste dia da semana serão desfeitas.', 'Restaurar')) await run(() => remove('menus', r.id)); },
  fitgoals: () => form({
    title: 'Metas de treino e dieta', values: goalsOf(), intro: '<p class="hint box">Use os números combinados com quem acompanha você. A meta de água fica na área Água.</p>',
    fields: [['cardio', 'Cardio por dia', 'min', 600], ['week', 'Treinos por semana', 'treinos', 14], ['sleep', 'Sono', 'h', 14], ['prot', 'Proteína', 'g', 500], ['kcal', 'Energia', 'kcal', 8000], ['carb', 'Carboidratos', 'g', 1000], ['gord', 'Gorduras', 'g', 400]].map(([k, label, unit, max]) => ({ k, label, unit, max, min: 1, type: 'number', required: true })),
    onSave: async v => { await saveSettings({ fit: v }); toast('Metas atualizadas'); },
  }),
  fitmonth: m => { S.fitMonth = m; render(); }, fityear: y => { S.fitYear = +y; render(); }, fitmore: () => { S.fitMore = (S.fitMore || 8) + 20; render(); },
  fitimport: () => {
    const d = sheet('Trazer dados do maromba', `<ol class="steps"><li>Abra o maromba onde você o usava e vá em <b>Evolução</b>.</li><li>Em <b>Cópia de segurança</b>, toque em <b>Gerar e copiar</b>.</li><li>Volte aqui e cole o texto abaixo.</li></ol><textarea class="copy" rows="6" aria-label="Cópia do maromba" placeholder="Cole aqui"></textarea><button class="btn wide" data-go>Trazer dados</button><p class="hint">Nada do Meu Ritmo é apagado. Se um dia já tiver registro aqui, vale o que está aqui.</p>`);
    $('[data-go]', d).onclick = async () => {
      let o; try { o = JSON.parse($('textarea', d).value); if (!o.days || !Array.isArray(o.w) || !o.goal) throw 0; } catch { return toast('Cópia inválida. Cole o texto completo do maromba.', null, null, 5000); }
      try { const n = await run(() => importMaromba(o)); d.close(); S.wk = null; render(); toast(n ? `${plural(n, 'dia trazido', 'dias trazidos')} do maromba` : 'Não havia dias novos para trazer', null, null, 5000); } catch (e) { fail(e); }
    };
  },
};

/* ================= IMPORTAÇÃO ================= */
const pos = v => { const n = +String(v ?? '').replace(',', '.'); return Number.isFinite(n) && n > 0 ? n : null; };
const str = (v, n = 300) => (v === null || v === undefined || v === '' ? null : String(v).slice(0, n));
export async function importMaromba(o) {
  const t = today(), p = structuredClone(plan()), ids = new Map(), names = new Map(), isDate = d => /^\d{4}-\d\d-\d\d$/.test(d) && d <= t && !Number.isNaN(Date.parse(d));
  // Treinos: o que tem o mesmo nome é aproveitado; o que só existe no maromba é acrescentado.
  for (const w of o.w) {
    const name = str(w?.name, 200) || 'Treino', was = OLD[name]; let mine = p.find(x => (was ? x.id === was[0] : x.name === name));
    if (!mine) p.push(mine = { id: 'w' + newId(), name, ex: [] });
    for (const e of w?.ex || []) {
      const n = str(e.n, 200) || 'Exercício', same = mine.ex.find(x => x.n === n), known = ids.get(e.id), i = was ? was[1].indexOf(n) : -1;
      // Exercício padrão de antes: o treino daqui fica como está, só as cargas são ligadas a ele.
      if (i >= 0) { if (!known) ids.set(e.id, same?.id || `${was[0]}e${i + 1}`); names.set(e.id, n); continue; }
      if (!same) mine.ex.push({ id: known || newId(), n, r: str(e.r, 60) || '3×10', bi: !!e.bi }); else Object.assign(same, { r: str(e.r, 60) || same.r, bi: !!e.bi });
      if (!known) ids.set(e.id, (same || mine.ex[mine.ex.length - 1]).id);
      names.set(e.id, n);
    }
  }
  const days = [], lifts = [], meals = [], water = [], measures = []; let count = 0;
  for (const [d, x] of Object.entries(o.days)) {
    if (!isDate(d) || !x || typeof x !== 'object') continue;
    const size = days.length + lifts.length + meals.length + water.length + measures.length, mine = dayRec(d);
    const eat = Object.entries(x.eat || {}).filter(([m, v]) => MEALS.includes(m) && Array.isArray(v)), ate = C.sum(eat.map(([, v]) => +v[1] || 0)), extra = (pos(x.prot) || 0) - Math.round(ate);
    const rec = { mod: (Array.isArray(x.mod) ? x.mod : []).filter(m => MODS.includes(m)), cardio: pos(x.cardio), km: pos(x.km), min: pos(x.tmin), prot: extra > 0 ? extra : null, food: pos(x.com) && Math.min(5, Math.round(x.com)), rec: pos(x.rec) && Math.min(5, Math.round(x.rec)), sleepH: pos(x.sono) };
    const fresh = Object.entries(rec).filter(([k, v]) => (k === 'mod' ? v.length && !mine?.mod?.length : v !== null && (mine?.[k] === null || mine?.[k] === undefined)));
    if (fresh.length) days.push({ date: d, mod: [], ...mine, ...Object.fromEntries(fresh) });
    for (const [id, l] of Object.entries(x.lift || {})) {
      const ex = ids.get(id) || 'mb' + String(id).replace(/[^\w-]/g, '').slice(0, 40), sets = (Array.isArray(l?.s) ? l.s : []).map(s => ({ kg: pos(s?.kg), rep: pos(s?.rep), ok: !!s?.ok }));
      if (log(d, ex) || !(sets.some(s => s.ok || s.kg || s.rep) || l?.rir || l?.rpe || l?.dor || l?.obs)) continue;
      lifts.push({ date: d, exId: ex, name: names.get(id) || 'Exercício removido', workoutId: p.find(w => w.ex.some(e => e.id === ex))?.id, sets, rir: str(l.rir), rpe: str(l.rpe), pain: str(l.dor), obs: str(l.obs) });
    }
    for (const [m, v] of eat) if (!mealLog(d, MEALS.indexOf(m))) meals.push({ date: d, meal: MEALS.indexOf(m), kcal: Math.round(+v[0] || 0), prot: bump(+v[1] || 0), carb: bump(+v[2] || 0), gord: bump(+v[3] || 0), items: [] });
    if (pos(x.agua) && !C.on(D, 'water', d).length) water.push({ ml: Math.round(pos(x.agua)), date: d, time: '12:00' });
    const b = { weight: pos(x.peso), fat: pos(x.gord), muscle: pos(x.musc), waist: pos(x.cint), hip: pos(x.quad), thigh: pos(x.coxa), arm: pos(x.braco) };
    if (Object.values(b).some(Boolean) && !C.on(D, 'measures', d).length) measures.push({ date: d, ...b, notes: null });
    if (days.length + lifts.length + meals.length + water.length + measures.length > size) count++;
  }
  // Cardápio: só entra o dia da semana que ainda não foi alterado aqui.
  const menus = DAYS.flatMap((n, w) => { const m = o.diet?.m?.[n]; if (!m || menuRec(w)) return []; const meals = MEALS.map((x, i) => (Array.isArray(m[x]) ? m[x].filter(([f]) => FOODS[f]).map(([f, q]) => [f, Math.max(0, +q || 0)]) : MENU[w][i])); return JSON.stringify(meals) === JSON.stringify(MENU[w]) ? [] : [{ dow: w, meals }]; });
  if (JSON.stringify(p) !== JSON.stringify(plan())) await saveMany('workouts', p.map((w, i) => ({ ...w, order: i })), true);
  for (const [type, rows] of [['liftLogs', lifts], ['mealLogs', meals], ['menus', menus], ['water', water], ['measures', measures], ['fitDays', days]]) if (rows.length) await saveMany(type, rows, true);
  const g = Object.fromEntries([['cardio', 'cardio'], ['sleep', 'sono'], ['prot', 'prot'], ['kcal', 'kcal'], ['carb', 'carb'], ['gord', 'gord'], ['week', 'sem']].map(([a, b]) => [a, pos(o.goal[b])]).filter(x => x[1]));
  await saveSettings({ fit: { ...GOALS, ...g, ...D.settings.fit }, ...(!D.settings.waterGoals?.length && pos(o.goal.agua) ? { waterGoals: C.setGoal([], Object.keys(o.days).filter(isDate).sort()[0] || t, Math.round(pos(o.goal.agua))) } : {}) });
  return count;
}

/* ================= DIGITAÇÃO ================= */
// Grava enquanto a pessoa digita, sem redesenhar a tela, para o teclado do iPhone não fechar entre um campo e outro.
const LIMIT = { km: 500, min: 1440, prot: 500, kg: 1000, rep: 1000 };
document.addEventListener('input', e => {
  const x = e.target.dataset; if (!x || !(x.fd || x.set || x.lx)) return;
  const d = date();
  if (x.lx) { const [id, k] = x.lx.split('~'); S.fitOpen = id; saveLog(d, findEx(id), l => { l[k] = e.target.value || null; }, true).catch(fail); return; }
  const [id, j, k] = x.set ? x.set.split('~') : [], v = parseNum(e.target.value), bad = v !== null && (Number.isNaN(v) || v < 0 || v > LIMIT[k || x.fd]);
  e.target.toggleAttribute('aria-invalid', bad); if (bad) return;
  if (x.set) {
    const w = current(), i = w.ex.findIndex(y => y.id === id), ex = w.ex[i];
    saveLog(d, ex, l => { l.sets[j] = { ...l.sets[j], [k]: v }; l.sets = Array.from(l.sets, s => s || {}); }, true).then(() => { const h = $$('[data-head]').find(y => y.dataset.head === id); if (h) h.innerHTML = exHead(ex, i, w, d); }).catch(fail);
  } else saveDay(d, { [x.fd]: v }, true).then(() => { const put = (s, h) => { const el = $(s); if (el) el.innerHTML = h; }; put('#fitpace', pace(d)); put('#fitprot', protLine(d)); put('#fithero', hero(d)); }).catch(fail);
});
document.addEventListener('change', e => {
  const x = e.target.dataset; if (!x) return;
  if ('fitex' in x) { S.fitEx = e.target.value; render(); return; }
  if (!x.food && !x.grams) return;
  const [w, m, i] = (x.food || x.grams).split('~').map(Number), n = e.target.value, q = parseNum(n);
  if (x.grams && (q === null || Number.isNaN(q) || q < 0 || q > 5000)) { toast('Digite uma quantidade válida.'); render(); return; }
  saveMenu(w, m, items => { if (x.food) items[i] = [n, round5(items[i][1] * FOODS[items[i][0]][0] / FOODS[n][0])]; else items[i][1] = q; }).catch(fail);
});
