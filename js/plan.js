// Cronograma: o que fazer em cada dia (corrida, musculação, blocos curtos e mobilidade) e a evolução da corrida até os 10 km.
import * as C from './calc.js';
import { D, saveSettings } from './db.js';
import { esc, icon, today, num, fDate, fShort, plural, toast, sheet, form, bars, meter } from './ui.js';
import { S, page, card, seg, segv, btn, render, go, markLinked } from './app.js';
import { day, plan, saveDay, liftDone, newCard } from './fitness.js';
import { CHANGES } from './fitness-data.js';
import * as P from './train-plan.js';

const weeks = () => D.settings.run || [];
const weekOf = d => P.weekAt(weeks(), d);
const km = v => num(v, 1) + ' km';
const lifts = () => ({ ...P.DEFAULT_WEEK, ...D.settings.fitWeek });
export const liftOf = d => { const id = lifts()[C.dow(d)]; return (id && plan().find(w => w.id === id)) || null; };
const runOn = d => { const w = weekOf(d); return w ? P.runOf(w, C.dow(d)) : null; };
const isDone = (id, d) => !!day(d).done?.includes(id);
const runDone = (d, r = runOn(d)) => isDone('run', d) || !!(r && (day(d).km || 0) >= r.km * 0.95);
const short = w => w.name.split(' · ')[0];

/* ================= CARTÃO DO DIA ================= */
const tick = (act, on, label, off) => `<button class="tick ${on ? 'done' : ''}" data-a="${act}" aria-pressed="${on}" ${off ? 'disabled' : ''} aria-label="${esc(label)}">${icon('check')}</button>`;
const runRow = (d, r) => { const on = runDone(d, r), did = day(d).km; return `<li class="row hab ${on ? 'done' : ''}">${tick('planrun:' + d, on, 'Concluir corrida', d > today())}<div class="grow"><b>${esc(r.name)} · ${km(r.km)}</b><span>${esc(r.how)}</span>${did && did !== r.km ? `<span>Você correu ${km(did)}.</span>` : ''}</div></li>`; };
const blockRow = (d, [id, name, min, ex]) => { const on = isDone(id, d); return `<li class="row hab ${on ? 'done' : ''}">${tick(`plandone:${id}~${d}`, on, 'Concluir ' + name, d > today())}<button class="grow" data-a="planblock:${id}~${d}"><b>${esc(name)}</b><span>${min} min · ${plural(ex.length, 'exercício', 'exercícios')}</span></button><span class="end">${icon('right')}</span></li>`; };
const liftRow = (d, w) => { const n = liftDone(w, d), on = n > 0 && n >= w.ex.length; return `<li class="row hab ${on ? 'done' : ''}"><button class="grow" data-a="planlift:${esc(w.id)}~${d}"><b>Treino ${esc(w.name)}</b><span>${n ? `${n} de ${w.ex.length} exercícios concluídos` : plural(w.ex.length, 'exercício', 'exercícios')}</span></button><span class="end">${icon(on ? 'check' : 'right')}</span></li>`; };
export function planCard(d) {
  const r = runOn(d), w = liftOf(d), bl = P.blocksOf(C.dow(d), weekOf(d)), jump = bl.filter(b => b[0] === 'saltos'), rest = bl.filter(b => b[0] !== 'saltos');
  return card(d === today() ? 'Plano de hoje' : 'Plano do dia', `<ul class="list">${r ? runRow(d, r) : `<li class="row"><button class="grow" data-a="planopen:corrida"><b>Corrida até 10 km</b><span>${weeks().length && weeks()[0][0] > d ? `Começa em ${fDate(weeks()[0][0])}` : 'Toque para começar o plano de 16 semanas'}</span></button><span class="end">${icon('right')}</span></li>`}${jump.map(b => blockRow(d, b)).join('')}${w ? liftRow(d, w) : ''}${rest.map(b => blockRow(d, b)).join('')}</ul>${w && r ? '<p class="hint">Corra primeiro e, se der, deixe a musculação para algumas horas depois.</p>' : ''}`, '<button class="link" data-a="planopen:semana">Semana</button>');
}
// Resumos para a tela Hoje.
export const planShort = d => { const r = runOn(d); return r ? `${r.name} · ${km(r.km)}` : ''; };
export const planLine = d => { const r = runOn(d), w = liftOf(d), t = [r ? `${r.name} de ${km(r.km)}`.replace(/^(Teste de .*) de .*$/, '$1') : '', w ? `treino ${short(w)}` : ''].filter(Boolean).join(' e '); return t ? `<p><b>${d === today() ? 'Para hoje' : 'Para o dia'}:</b> ${esc(t)}.</p>` : ''; };

/* ================= SEMANA ================= */
const exList = ex => `<ul class="list">${ex.map(([n, r]) => `<li class="row"><button class="grow" data-a="how:${esc(n)}~${esc(r)}"><b>${esc(n)}</b><span>${esc(r)}</span></button><span class="end sub">como fazer</span></li>`).join('')}</ul>`;
function semana() {
  const ws = C.weekStart(today()), n = weekOf(ws);
  return `${newCard()}${n ? '' : card('', `<p>A corrida aparece aqui quando você começar o plano.</p>${btn('Começar a corrida até 10 km', 'planopen:corrida', 'wide')}`)}
  ${C.range(ws, C.addDays(ws, 6)).map(d => { const r = runOn(d), w = liftOf(d), x = C.dow(d); return card(`${P.dayName(x)}, ${fShort(d)}`, `<ul class="list">${r ? runRow(d, r) : ''}${w ? liftRow(d, w) : ''}${P.blocksOf(x, n).map(b => blockRow(d, b)).join('')}</ul>`, d === today() ? '<em class="tag good">hoje</em>' : '', d === today() ? 'isnow' : ''); }).join('')}
  ${btn('Mudar os dias da musculação', 'plandays', 'ghost wide')}
  ${card('O que mudou nos treinos e por quê', CHANGES.map(([a, b]) => `<details><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join(''))}`;
}

/* ================= CORRIDA ================= */
const weekText = n => `${P.phase(n)} · ${km(P.weekKm(n))} na semana, longão de ${km(P.longRun(n))}`;
const nextMonday = () => C.addDays(C.weekStart(today()), 7);
function corrida() {
  const t = today(), ws = C.weekStart(t), n = weekOf(t), future = !n && weeks().length, days = C.range(ws, C.addDays(ws, 6)), target = n ? P.weekKm(n) : 0, ran = C.sum(days.map(d => day(d).km || 0)), again = weekOf(C.addDays(ws, 7)) === n;
  const head = n ? `${card(`Semana ${n} de ${P.WEEKS}`, `<p class="sub">${esc(weekText(n))}</p><div class="goalrow"><span>Corrido nesta semana</span><b>${num(ran, 1)} de ${km(target)}</b></div>${meter(ran / target, 'Quilômetros da semana')}<ul class="list">${days.map(d => runRow(d, P.runOf(n, C.dow(d))).replace('<b>', `<b>${P.dayName(C.dow(d))}: `)).join('')}</ul>
      ${again ? `<p class="hint box">Você vai repetir esta semana a partir de ${fShort(C.addDays(ws, 7))}.</p>` : ''}<div class="linkrow"><button class="link" data-a="planrepeat">${again ? 'Não repetir' : 'Repetir esta semana'}</button><button class="link" data-a="planset">Estou em outra semana</button></div>`)}`
    : card(future ? 'Plano marcado' : 'Comece quando quiser', `<p>${future ? `A primeira semana começa em ${fDate(weeks()[0][0])}.` : 'São 16 semanas, correndo todos os dias. Você chega aos 10 km na 13ª e firma a distância nas três últimas.'}</p>${future ? '' : btn(`Começar na segunda, ${fShort(nextMonday())}`, 'planstart:' + nextMonday(), 'wide')}${btn('Começar nesta semana', 'planstart:' + ws, 'ghost wide')}<button class="link" data-a="planset">Já estou mais à frente</button>`);
  return `${head}
  ${card('Seu longão, semana a semana', bars(Array.from({ length: P.WEEKS }, (_, i) => ({ label: String(i + 1), tip: `Semana ${i + 1}`, value: P.longRun(i + 1) })), { goal: 10, fmt: km, title: 'Maior corrida de cada semana', every: 3, hi: n ? n - 1 : 0 }) + '<p class="hint">As quedas são de propósito: são as semanas de alívio, em que o corpo se fortalece.</p>')}
  ${card('Todas as semanas', Array.from({ length: P.WEEKS }, (_, i) => i + 1).map(w => `<details ${w === n ? 'open' : ''}><summary>Semana ${w} · ${esc(P.phase(w))} · longão ${km(P.longRun(w))}</summary><ul class="plainlist">${[1, 2, 3, 4, 5, 6, 0].map(x => { const r = P.runOf(w, x); return `<li><span>${P.dayName(x)}: ${esc(r.name.toLowerCase())}</span><b>${km(r.km)}</b></li>`; }).join('')}<li><span>Total</span><b>${km(P.weekKm(w))}</b></li></ul></details>`).join(''))}
  ${card('Correr todo dia, com segurança', `<ul class="tips"><li>Não há dia sem corrida, mas quatro dias são leves e curtos. Eles são o seu descanso: se acelerar neles, o plano deixa de funcionar.</li><li>Dor de até 3 em 10 que some até o dia seguinte é aceitável. Se passar disso, ou se mudar o seu jeito de pisar, troque a corrida do dia por caminhada.</li><li><b>Pare e procure um médico</b> se a dor for em um ponto só do osso (canela ou pé), doer parado, à noite ou ao saltar numa perna só. Pode ser lesão por estresse no osso, e correr por cima piora.</li><li>Cansaço que não passa, sono ruim ou ritmo caindo por uma semana: repita a semana ou faça uma de alívio.</li><li>Coma e durma bem. Correr todo dia e treinar pesado gasta muito, e comer pouco aumenta o risco de lesão.</li></ul>`)}
  ${card('Na esteira', `<ul class="tips"><li>Comece andando 3 minutos e faça os balanços de perna antes.</li><li>Inclinação entre 0 e 1%. Varie um pouco durante a semana.</li><li>Não segure na barra: se precisar segurar, a velocidade está alta.</li><li>No intervalado, mude a velocidade alguns segundos antes, porque a esteira demora a responder.</li><li>Passos curtos e rápidos, com o pé caindo embaixo do corpo.</li></ul>${exList(P.WARMUP)}`)}
  ${card('De onde veio', '<p>O plano parte do seu, de 8 semanas, e vai até os 10 km. O longão nunca sobe mais de 10% em relação ao maior das últimas semanas, porque um estudo com 5.205 corredores viu mais lesões quando uma única corrida passa disso. Os exercícios de quadril e core entraram porque reduziram lesões em outro estudo, com 325 iniciantes.</p><p class="hint">Não substitui a orientação de quem acompanha você. Fontes: British Journal of Sports Medicine, 2025 e 2024.</p>')}`;
}
function plano() {
  const mode = segv('plano', 'semana');
  return page('Cronograma', '', seg('plano', [['semana', 'Semana'], ['corrida', 'Corrida até 10 km']]) + (mode === 'corrida' ? corrida() : semana()), 'treinos');
}

/* ================= AÇÕES ================= */
export const PLAN_SCREENS = { plano };
export const PLAN_ACTIONS = {
  planopen: tab => { S.seg.plano = tab; go('plano'); scrollTo(0, 0); },
  planlift: (id, d) => { S.fit = d >= today() ? null : d; S.wk = id; S.seg.fit = 'treino'; go('treinos'); render(); scrollTo(0, 0); },
  // Marcar a corrida preenche a distância do plano; desmarcar só apaga o que foi preenchido assim.
  planrun: async d => {
    const r = runOn(d), on = !runDone(d, r);
    await saveDay(d, x => {
      const done = (x.done || []).filter(k => k !== 'run');
      if (on) return { done: [...done, 'run'], ...(x.km ? {} : { km: r.km, auto: true }), mod: [...new Set([...(x.mod || []), 'Corrida'])] };
      return { done, auto: null, ...(x.auto && x.km === r.km ? { km: null, mod: (x.mod || []).filter(m => m !== 'Corrida') } : {}) };
    });
    if (!on) { if (runDone(d, r)) toast('A distância anotada já cumpre o plano. Mude os km em Corrida, no dia.', null, null, 5000); return; }
    const h = await markLinked('treinos', d); toast(h ? `Corrida feita. Hábito “${h}” concluído` : 'Corrida feita. Se correu outra distância, ajuste em Corrida, no dia.', null, null, 4500);
  },
  plandone: (id, d) => saveDay(d, x => ({ done: x.done?.includes(id) ? x.done.filter(k => k !== id) : [...(x.done || []), id] })),
  planblock: (id, d) => { const b = P.blocksOf(C.dow(d), weekOf(d)).find(x => x[0] === id); if (b) sheet(b[1], `${b[4] ? `<p class="hint box">${esc(b[4])}</p>` : ''}${exList(b[3])}<button class="btn wide" data-close>Fechar</button>`); },
  planstart: async m => { await saveSettings({ run: P.setWeek(m > today() ? [] : weeks(), m, 1) }); toast(m > today() ? `Plano marcado para ${fDate(m)}` : 'Plano começado'); scrollTo(0, 0); },
  planrepeat: async () => { const t = today(), next = C.addDays(C.weekStart(t), 7), n = weekOf(t); await saveSettings({ run: weekOf(next) === n ? weeks().filter(x => x[0] !== next) : P.setWeek(weeks(), next, n) }); },
  planset: () => form({
    title: 'Em que semana você está?', values: { n: String(weekOf(today()) || 1) }, saveLabel: 'Usar esta semana', intro: '<p class="hint box">Escolha a semana cujo longão é parecido com a sua maior corrida dos últimos dias, no máximo um pouco acima.</p>',
    fields: [{ k: 'n', label: 'Nesta semana, seguir', type: 'select', required: true, options: Array.from({ length: P.WEEKS }, (_, i) => [String(i + 1), `Semana ${i + 1}: longão de ${km(P.longRun(i + 1))}`]) }],
    onSave: async v => { await saveSettings({ run: P.setWeek(weeks(), C.weekStart(today()), +v.n) }); toast('Plano ajustado'); },
  }),
  plandays: () => {
    const now = lifts(), list = plan(), ok = id => (list.some(w => w.id === id) ? id : '');
    form({
      title: 'Dias da musculação', values: Object.fromEntries([1, 2, 3, 4, 5, 6, 0].map(x => ['d' + x, ok(now[x]) || null])), intro: '<p class="hint box">O melhor é deixar os treinos de perna nos dias de corrida forte (segunda e quarta) e a véspera do longão sem perna.</p>',
      fields: [1, 2, 3, 4, 5, 6, 0].map(x => ({ k: 'd' + x, label: P.dayName(x), type: 'select', none: 'Sem musculação', options: list.map(w => [w.id, w.name]) })),
      onSave: async v => { await saveSettings({ fitWeek: Object.fromEntries([1, 2, 3, 4, 5, 6, 0].map(x => [x, v['d' + x] || ''])) }); S.wk = null; toast('Dias atualizados'); },
    });
  },
};
