// Navegação, ações e telas principais.
import * as C from './calc.js';
import { D, open, get, save, saveMany, saveSettings, remove, onChange, exportAll, checkBackup, restore, wipe, TYPES } from './db.js';
import { SCH, edit, del, habitFreq, CATS, MOOD, AUTO, LINKS, linkOf, lab } from './schemas.js';
import { $, $$, esc, icon, today, num, pct, dur, fDate, fShort, fLong, fMonth, fMon, fRel, plural, DOW3, toast, fail, sheet, ask, form, bars, meter, ring, level, heatMonth } from './ui.js';
import { PHRASES } from './phrases.js';
import { reminders, buildIcs, startWatch } from './reminders.js';
import { AREAS_SCREENS, AREA_ACTIONS } from './areas.js';
import { EVOLUTION, EVO_ACTIONS, loadPhotos } from './evolution.js';
import { PERIOD_SCREENS, PERIOD_ACTIONS, periodStats, periodCard } from './period.js';
import { PLAN_SCREENS, PLAN_ACTIONS } from './plan.js';
import { FIT_SCREENS, FIT_ACTIONS, fitCard, fitArea } from './fitness.js';
import { READ_SCREENS, READ_ACTIONS, READ_EDITORS, readArea, readShort, openReading, bookPreset, migrateBooks } from './reading.js';
import { SPEECH_SCREENS, SPEECH_ACTIONS, speechArea, speechShort, wipeTakes } from './speech.js';
import { MONEY_SCREENS, MONEY_ACTIONS, MONEY_EDITORS, moneyCard, moneyArea } from './money.js';

export const S = { date: today(), agenda: today(), seg: {}, filter: {}, q: {}, offset: {} };
export const go = r => { if (location.hash === '#/' + r) render(); else location.hash = '#/' + r; };
export const seg = (key, opts, def = opts[0][0]) => { const v = S.seg[key] || def; return `<div class="seg" role="tablist">${opts.map(([k, l]) => `<button role="tab" aria-selected="${k === v}" data-a="seg:${key}~${k}">${esc(l)}</button>`).join('')}</div>`; };
export const segv = (key, def) => S.seg[key] || def;
export const filterChips = (key, list, all = 'Todas') => (list.length < 2 && !S.filter[key] ? '' : `<div class="filters">${['', ...list].map(c => `<button data-a="filter:${key}~${esc(c)}" aria-pressed="${(S.filter[key] || '') === c}">${esc(c || all)}</button>`).join('')}</div>`);
export const card = (title, body, action = '', cls = '') => `<section class="card ${cls}">${title || action ? `<header><h2>${esc(title)}</h2>${action}</header>` : ''}${body}</section>`;
export const add = (type, label = 'Adicionar', preset = '') => `<button class="link" data-a="new:${type}~${preset}">${icon('plus')}${esc(label)}</button>`;
export const empty = (text, btn = '') => `<div class="empty"><p>${esc(text)}</p>${btn}</div>`;
export const btn = (label, act, cls = '') => `<button class="btn ${cls}" data-a="${act}">${esc(label)}</button>`;
export const stat = (v, l, s = '') => `<div class="stat"><b>${v}</b><span>${esc(l)}</span>${s ? `<small>${esc(s)}</small>` : ''}</div>`;
export const rowOf = (type, r, extra = '') => `<li class="row"><button class="grow" data-a="edit:${type}~${esc(r.id)}"><b>${esc(SCH[type].title(r))}</b><span>${esc(SCH[type].sub(r))}</span></button>${extra}</li>`;
export const recent = type => [...D[type]].sort((a, b) => ((b.date || b.start || '') + (b.time || '')).localeCompare((a.date || a.start || '') + (a.time || '')) || b.createdAt - a.createdAt);
export function listOf(type, rows, { max = 5, none = 'Nenhum registro ainda.' } = {}) {
  if (!rows.length) return empty(none);
  return `<ul class="list">${rows.slice(0, max).map(r => rowOf(type, r)).join('')}</ul>${rows.length > max ? `<button class="link" data-a="go:lista/${type}">Ver todos (${num(rows.length)})</button>` : ''}`;
}
const top = (title, sub = '', back = '') => `<div class="top">${back ? `<button class="ib" data-a="back:${back}" aria-label="Voltar">${icon('left')}</button>` : ''}<div class="grow"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div><button class="ib" data-a="search" aria-label="Pesquisar">${icon('search')}</button><button class="ib accent" data-a="quick" aria-label="Novo registro">${icon('plus')}</button></div>`;
export const page = (title, sub, body, back) => top(title, sub, back) + body;

/* ================= HOJE ================= */
const hello = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite'; };
// Assinatura visual: a semana como compasso. A altura mostra a conclusão; contorno tracejado é dia sem dados.
function rhythm(sel) {
  const w = C.weekStart(sel);
  return `<div class="rhythm"><button class="ib" data-a="day:${C.addDays(sel, -7)}" aria-label="Semana anterior">${icon('left')}</button>${C.range(w, C.addDays(w, 6)).map(d => { const s = C.dayStats(D, d), v = d === today() ? (s.recorded ? s.progress : null) : s.rate; return `<button class="beat ${d === sel ? 'on' : ''}" data-a="day:${d}" ${d > today() ? 'disabled' : ''} aria-label="${esc(fLong(d))}: ${v === null ? 'sem dados' : pct(v)}"><i class="${v === null ? 'nd' : ''}" style="--v:${v ?? 0}"><u></u></i><span>${DOW3[C.dow(d)]}</span><b>${+d.slice(8)}</b></button>`; }).join('')}<button class="ib" data-a="day:${C.addDays(sel, 7) > today() ? today() : C.addDays(sel, 7)}" aria-label="Próxima semana" ${C.weekStart(today()) === w ? 'disabled' : ''}>${icon('right')}</button></div>`;
}
const stateText = (h, s) => {
  const u = h.unit ? ' ' + h.unit : '';
  if (h.kind === 'reduce') return s.state === 'none' ? (h.limit !== null && h.limit !== undefined ? `Limite: ${num(h.limit, 1)}${u}` : 'Reduzir ou evitar') : (h.limit !== null && h.limit !== undefined ? `${num(s.value, 1)} de até ${num(h.limit, 1)}${u}` : s.state === 'done' ? 'Evitado' : 'Aconteceu');
  if (s.state === 'missed') return 'Não feito';
  if (h.auto === 'water' && s.state !== 'none') return `${num(s.value)} de ${num(s.target)} ml`;
  if (h.auto && s.state === 'partial') return `${num(s.value)} de ${num(s.target)}`;
  if (h.auto) return s.state === 'none' ? 'Marca sozinho quando você registrar' : lab(AUTO, h.auto);
  if (h.freq === 'months') return s.state === 'done' ? 'Feito' : habitFreq(h);
  if (h.target && h.freq !== 'weekly') return `${num(s.value, 1)} de ${num(h.target, 1)}${u}`;
  return h.time ? h.time : h.category;
};
export function habitRow(h, date) {
  const s = C.habitDay(D, h, date), wk = h.freq === 'weekly' ? C.habitWeek(D, h, date) : null;
  return `<li class="row hab ${s.state}"><button class="tick ${s.state}" data-a="tick:${esc(h.id)}~${date}" aria-pressed="${s.state === 'done'}" aria-label="${s.state === 'done' ? 'Desmarcar' : 'Concluir'} ${esc(h.name)}">${icon(s.state === 'missed' ? 'x' : 'check')}</button><button class="grow" data-a="habit:${esc(h.id)}~${date}"><b>${esc(h.name)}</b><span>${wk ? `${num(wk.value, 1)} de ${num(wk.target, 1)}${h.unit ? ' ' + esc(h.unit) : ''} na semana` : esc(stateText(h, s))}${h.time && !wk && stateText(h, s) !== h.time ? ' · ' + esc(h.time) : ''}</span></button>${linkOf(h) ? `<button class="ib" data-a="openlink:${linkOf(h)}~${date}" aria-label="Abrir ${esc(lab(LINKS, linkOf(h)))}">${icon(LINKICON[linkOf(h)])}</button>` : icon('dots', 'dim')}</li>`;
}
/* ---------- Hábito ligado a uma área ---------- */
const LINKICON = { leitura: 'book', treinos: 'run', oratoria: 'mic', financas: 'money', agua: 'drop', sono: 'moon', cuidado: 'face', conhecimento: 'bulb' };
function openLink(area, date) {
  if (area === 'leitura') return openReading(date);
  if (area === 'treinos') return A.fitopen('dia', date);
  if (area === 'financas') return A.moneyopen(date.slice(0, 7));
  if (area === 'oratoria') S.seg.fala = 'trilha';
  go(area);
}
// Caminho inverso: registrar na área conclui o hábito ligado a ela, se for um só e ainda estiver sem marcação. Devolve o nome dele.
export async function markLinked(area, date) {
  const l = D.habits.filter(h => !h.auto && !h.counter && linkOf(h) === area && C.habitActive(h, date));
  const h = l[0]; if (l.length !== 1 || h.target && h.freq !== 'weekly' || h.freq === 'weekly' && h.unit || D.idx.habitLog.get(h.id + '|' + date)) return '';
  await setLog(h, date, 'done', 1); return h.name;
}
const SHORTCUTS = [['treinos', 'Treino e dieta', 'run', fitArea], ['leitura', 'Biblioteca', 'book', readShort], ['oratoria', 'Oratória', 'mic', speechShort]];
const shortcuts = d => `<nav class="shorts" aria-label="Atalhos">${SHORTCUTS.map(([r, l, i, f]) => `<button data-a="${r === 'treinos' ? 'fitopen:dia~' + d : 'go:' + r}">${icon(i)}<b>${l}</b><span>${esc(f(d))}</span></button>`).join('')}</nav>`;
export const slotRow = (x, date) => { const st = x.log?.status, low = C.medLow(D, x.med, today()); return `<li class="row hab ${st === 'taken' ? 'done' : ''}"><button class="tick ${st === 'taken' ? 'done' : st === 'skipped' ? 'missed' : ''}" data-a="dose:${esc(x.med.id)}~${date}~${esc(x.time)}" aria-pressed="${st === 'taken'}" aria-label="Registrar ${esc(x.med.name)} ${esc(x.time)}">${icon(st === 'skipped' ? 'x' : 'check')}</button><button class="grow" data-a="slot:${esc(x.med.id)}~${date}~${esc(x.time)}"><b>${esc(x.med.name)}</b><span>${esc([x.time, x.med.dose, st === 'taken' && x.log.takenAt ? 'tomado às ' + x.log.takenAt : st === 'skipped' ? 'não tomado' : ''].filter(Boolean).join(' · '))}</span></button>${low?.low ? '<em class="tag warn">acabando</em>' : ''}</li>`; };
export const taskRow = t => `<li class="row hab ${t.done ? 'done' : ''}"><button class="tick ${t.done ? 'done' : ''}" data-a="task:${esc(t.id)}" aria-pressed="${!!t.done}" aria-label="${t.done ? 'Reabrir' : 'Concluir'} ${esc(t.title)}">${icon('check')}</button><button class="grow" data-a="edit:tasks~${esc(t.id)}"><b>${esc(t.title)}</b><span>${esc(SCH.tasks.sub(t))}</span></button>${t.priority === 'alta' && !t.done ? '<em class="tag warn">alta</em>' : ''}</li>`;
export const top3 = date => { const t = D.tasks.filter(x => x.top && x.date === date); return `<ul class="list top3">${t.map(taskRow).join('')}${t.length < 3 ? `<li class="row"><button class="slot" data-a="new:tasks~top:${date}">${icon('plus')}Escolher a ${t.length + 1}ª tarefa importante</button></li>` : ''}</ul>`; };
export const waterButtons = date => `<div class="quickwater">${[150, 200, 300, 500].map(m => `<button data-a="water:${m}~${date}">+${m}<small>ml</small></button>`).join('')}</div>`;
export const moodPick = date => { const m = C.on(D, 'mood', date)[0]; return `<div class="moods">${MOOD.map(([k, l]) => `<button data-a="mood:${k}~${date}" aria-pressed="${String(m?.level) === k}"><i style="--n:${k}"></i>${l}</button>`).join('')}</div>`; };
function notices() {
  const out = [], t = today();
  if (isIOS() && !standalone()) out.push(['Adicione o app à Tela de Início antes de registrar', 'No Safari: Compartilhar, depois “Adicionar à Tela de Início”. Os dados do Safari não passam para o app instalado.', '']);
  const last = D.settings.lastBackup, first = Math.min(...TYPES.flatMap(k => D[k].map(r => r.createdAt || Date.now())), Date.now());
  if (Date.now() - (last || first) > 30 * 864e5) out.push(['Faça uma cópia de segurança', last ? 'O último backup tem mais de 30 dias.' : 'Seus dados estão só neste aparelho.', 'go:ajustes']);
  for (const m of D.meds) { const l = C.medLow(D, m, t); if (l?.low) out.push([`${m.name} está acabando`, l.stock <= 0 ? 'O estoque cadastrado chegou ao fim.' : `Restam ${num(l.stock, 1)}${l.daysLeft !== null ? `, cerca de ${plural(l.daysLeft, 'dia', 'dias')}` : ''}.`, 'go:medicacoes']); }
  for (const c of D.cycles) for (const s of C.cycleInfo(c, t).stages) if (s.open && C.diffDays(s.date, t) <= 10 && !D.assessments.some(a => a.cycleId === c.id && +a.stage === s.n)) out.push([s.n ? `Avaliação de ${s.n} dias disponível` : 'Faça sua avaliação inicial', 'Leva poucos minutos.', 'go:jornada']);
  return out.map(([a, b, act]) => `<${act ? `button data-a="${act}"` : 'div'} class="notice">${icon('bell')}<span><b>${esc(a)}</b>${esc(b)}</span></${act ? 'button' : 'div'}>`).join('');
}
function hoje() {
  const d = S.date, isT = d === today(), st = C.dayStats(D, d), sk = C.streak(D, today());
  const hs = D.habits.filter(h => C.habitScheduled(h, d) || C.habitDay(D, h, d).state !== 'none' || (h.freq === 'weekly' && C.habitActive(h, d) && !C.habitWeek(D, h, d).met) || (h.freq === 'months' && C.habitActive(h, d) && C.monthsDue(D, h, d) <= d));
  const byTime = (a, b) => (a.time || '99').localeCompare(b.time || '99') || a.name.localeCompare(b.name);
  const pend = hs.filter(h => ['none', 'partial'].includes(C.habitDay(D, h, d).state)).sort(byTime), closed = hs.filter(h => !pend.includes(h)).sort(byTime);
  const w = C.waterTotal(D, d), g = C.waterGoal(D, d), slots = C.medSlots(D, d), sl = C.sleepOn(D, d);
  const ws = C.weekStart(d), wk = C.summary(D, ws, C.addDays(ws, 6), today());
  const cM = C.careRoutine(D, 'manha', d), cN = C.careRoutine(D, 'noite', d);
  const [, m, dd] = d.split('-').map(Number), phrase = PHRASES[(m * 31 + dd) % PHRASES.length];
  return `<div class="top"><div class="grow"><p class="date">${esc(fLong(d))}</p><h1>${isT ? `${hello()}${D.settings.name ? ', ' + esc(D.settings.name) : ''}` : esc(fRel(d))}</h1></div><button class="ib" data-a="search" aria-label="Pesquisar">${icon('search')}</button><button class="ib" data-a="go:ajustes" aria-label="Ajustes">${icon('gear')}</button><button class="ib accent" data-a="quick" aria-label="Novo registro">${icon('plus')}</button></div>
  ${shortcuts(d)}
  ${rhythm(d)}${isT ? notices() : `<button class="notice" data-a="day:${today()}">${icon('cal')}<span><b>Você está vendo outro dia</b>O que marcar aqui fica em ${esc(fDate(d))}. Toque para voltar a hoje.</span></button>`}
  <section class="hero">${ring(st.progress, st.scheduled ? Math.round((st.progress || 0) * 100) + '%' : '–', st.scheduled ? 'do dia' : 'sem hábitos')}<div class="herot"><p><b>${st.done}</b> de ${plural(st.scheduled, 'hábito concluído', 'hábitos concluídos')}</p><p><b>${st.none + st.partial}</b> ${isT ? (st.none + st.partial === 1 ? 'pendente' : 'pendentes') : 'sem registro completo'}</p><p><b>${num(sk.current)}</b> ${sk.current === 1 ? 'dia seguido' : 'dias seguidos'}</p></div><blockquote>${esc(phrase)}</blockquote></section>
  ${moneyCard(d)}
  ${card('Hábitos', hs.length ? `<ul class="list">${pend.map(h => habitRow(h, d)).join('')}${closed.map(h => habitRow(h, d)).join('')}</ul>${st.none ? `<button class="link" data-a="closeday:${d}">Encerrar o dia: marcar os sem registro como não feitos</button>` : ''}` : empty(D.habits.length ? 'Nenhum hábito previsto para este dia.' : 'Crie o primeiro hábito e acompanhe no seu ritmo.', btn('Criar hábito', 'new:habits')), add('habits', 'Novo'))}
  ${card('Top 3 do dia', top3(d), '<button class="link" data-a="go:agenda">Agenda</button>')}
  ${card('Água', `<div class="big"><b>${fmtW(w)}</b><span>${g ? `de ${fmtW(g)}` : 'sem meta definida'}</span></div>${g ? meter(w / g, 'Hidratação') : ''}${waterButtons(d)}`, `<button class="link" data-a="go:agua">Detalhes</button>`)}
  ${fitCard(d)}
  ${isT ? periodCard() : ''}
  ${slots.length ? card('Suplementos e medicações', `<ul class="list">${slots.map(x => slotRow(x, d)).join('')}</ul>`, '<button class="link" data-a="go:medicacoes">Detalhes</button>') : ''}
  ${card('Autocuidado', `<div class="pair">${[['manha', 'Manhã', cM, 'sun'], ['noite', 'Noite', cN, 'moon']].map(([k, l, c, i]) => `<button data-a="care:${k}~${d}">${icon(i)}<b>${l}</b><span>${c.total ? `${c.done} de ${c.total}` : 'sem etapas'}</span></button>`).join('')}</div>`)}
  ${card('Sono e disposição', `${sl === null ? `<button class="slot" data-a="new:sleep~${d}">${icon('plus')}Registrar como dormiu</button>` : `<ul class="list">${C.on(D, 'sleep', d).map(r => rowOf('sleep', r)).join('')}</ul>`}<p class="lbl">Disposição durante o dia</p>${moodPick(d)}`, '<button class="link" data-a="go:sono">Detalhes</button>')}
  ${card(ws === C.weekStart(today()) ? 'Resumo da semana' : 'Resumo daquela semana', `<div class="stats">${stat(pct(wk.rate), 'hábitos', wk.recorded ? `${wk.recorded} registros` : '')}${stat(wk.water === null ? 'sem dados' : fmtW(wk.water), 'água por dia')}${stat(dur(wk.sleep), 'sono por noite')}</div>`, '<button class="link" data-a="report">Relatório</button>')}`;
}
export const fmtW = ml => (D.settings.waterUnit === 'L' ? num(ml / 1000, 2) + ' L' : num(ml) + ' ml');

/* ================= HÁBITOS ================= */
function habitos() {
  const cats = [...new Set(D.habits.map(h => h.category))], f = S.filter.habits, mode = segv('habits', 'ativos'), t = today();
  const rows = D.habits.filter(h => (!f || h.category === f) && (mode === 'ativos' ? !(h.end && h.end < t) && h.kind !== 'reduce' : mode === 'reduzir' ? !(h.end && h.end < t) && h.kind === 'reduce' : h.end && h.end < t));
  return page('Hábitos', plural(D.habits.filter(h => !(h.end && h.end < t)).length, 'ativo', 'ativos'), `${seg('habits', [['ativos', 'Criar'], ['reduzir', 'Reduzir'], ['arquivo', 'Pausados']])}${filterChips('habits', cats)}
  ${rows.length ? rows.map(h => { const sk = C.habitStreak(D, h, t), p = C.habitPeriod(D, h, C.addDays(t, -29), t, t); return `<button class="card habc" data-a="habit:${esc(h.id)}~${t}"><b>${esc(h.name)}</b><span>${esc(h.category)} · ${esc(habitFreq(h))}${h.time ? ' · ' + esc(h.time) : ''}</span><div class="mini" ${h.freq === 'months' ? 'hidden' : ''}>${C.range(C.addDays(t, -20), t).map(d => { const s = C.habitDay(D, h, d); return `<i class="${s.state}"></i>`; }).join('')}</div><small>${h.freq === 'months' ? `próxima: ${fDate(C.monthsDue(D, h, t))}` : `${sk.current ? `sequência de ${num(sk.current)} ${sk.unit}` : 'sem sequência em curso'} · 30 dias: ${pct(p.rate)}`}</small></button>`; }).join('') : empty(mode === 'arquivo' ? 'Nenhum hábito pausado.' : mode === 'reduzir' ? 'Nenhum hábito a reduzir ou abandonar.' : 'Nenhum hábito por aqui ainda.')}
  ${mode === 'arquivo' ? '' : btn('Novo hábito', 'new:habits' + (mode === 'reduzir' ? '~reduce' : ''), 'wide')}`);
}
function habitSheet(id, date) {
  const h = get('habits', id); if (!h) return;
  const t = today(), log = D.idx.habitLog.get(id + '|' + date), s = C.habitDay(D, h, date), sk = C.habitStreak(D, h, t), red = h.kind === 'reduce';
  const p = C.habitPeriod(D, h, h.start, t, t), qty = !h.auto && (h.target && h.freq !== 'weekly' || (h.freq === 'weekly' && h.unit) || (red && h.limit !== null && h.limit !== undefined)), ended = h.end && h.end < t;
  const m0 = C.monthStart(date);
  const d = sheet(h.name, `<p class="sub">${esc(h.category)} · ${esc(habitFreq(h))}</p>${h.notes ? `<p class="hint box">${esc(h.notes)}</p>` : ''}
    ${h.freq === 'months' ? `<p class="hint box">Próxima vez: <b>${esc(fDate(C.monthsDue(D, h, t)))}</b></p>` : ''}<p class="lbl">${esc(fRel(date))}</p>${h.auto ? `<p class="hint">Marcado sozinho com: ${esc(lab(AUTO, h.auto).toLowerCase())}.</p>` : ''}
    ${qty ? `<div class="qty"><label for="qv">Quantidade${h.unit ? ' em ' + esc(h.unit) : ''}</label><input id="qv" inputmode="decimal" value="${log && log.value !== undefined && log.value !== null ? esc(String(log.value).replace('.', ',')) : ''}"><button class="btn" data-q>Registrar</button></div>` : ''}
    <div class="row3"><button class="btn ghost ${s.state === 'done' ? 'on' : ''}" data-s="done" ${h.auto ? 'hidden' : ''}>${red ? 'Evitei' : 'Feito'}</button><button class="btn ghost ${s.state === 'missed' ? 'on' : ''}" data-s="missed" ${h.auto && !['none', 'missed'].includes(s.state) ? 'hidden' : ''}>${red ? 'Aconteceu' : 'Não feito'}</button><button class="btn ghost" data-s="none" ${log ? '' : 'disabled'}>Limpar</button></div>
    <div class="stats">${stat(num(sk.current), h.freq === 'months' ? `${sk.unit} registradas` : `${sk.unit} seguidos`)}${stat(num(sk.best), 'melhor')}${stat(pct(p.rate), 'conclusão', plural(p.recorded, 'registro', 'registros'))}</div>
    <p class="lbl">${esc(fMonth(m0))}</p>${heatMonth(m0, C.monthEnd(m0), x => { const y = C.habitDay(D, h, x); return { level: y.state === 'none' ? 'none' : level(y.score), text: { done: 'feito', partial: 'em parte', missed: 'não feito', none: 'sem dados' }[y.state], off: true }; })}
    ${linkOf(h) ? `<button class="btn ghost wide" data-open>Abrir ${esc(lab(LINKS, linkOf(h)))}</button>` : ''}<div class="row2"><button class="btn ghost" data-pause>${ended ? 'Retomar' : 'Pausar'}</button><button class="btn" data-edit>Editar hábito</button></div>`);
  const put = async (status, value) => { try { if (status === 'none') { if (log) await remove('habitLogs', log.id); } else await setLog(h, date, status, value); d.close(); if (status === 'done') after(h, date); } catch (e) { fail(e); } };
  const can = () => { if (date > today()) { toast('Ainda não dá para marcar um dia futuro.'); return false; } return true; };
  $$('[data-s]', d).forEach(b => (b.onclick = () => can() && put(b.dataset.s, b.dataset.s === 'done' ? (red ? 0 : h.freq === 'weekly' ? 1 : h.target || 1) : null)));
  if (qty) $('[data-q]', d).onclick = async () => { const { parseNum } = await import('./ui.js'); const v = parseNum($('#qv', d).value); if (v === null || Number.isNaN(v) || v < 0) return toast('Digite uma quantidade válida.'); if (can()) put(red ? 'done' : v > 0 ? 'done' : 'missed', v); };
  if (linkOf(h)) $('[data-open]', d).onclick = () => { d.close(); openLink(linkOf(h), date); };
  $('[data-edit]', d).onclick = () => { d.close(); edit('habits', id); };
  $('[data-pause]', d).onclick = async () => { try { await save('habits', { ...h, end: ended ? null : C.addDays(t, -1) < h.start ? h.start : C.addDays(t, -1) }); d.close(); toast(ended ? 'Hábito retomado' : 'Hábito pausado. O histórico foi mantido.'); } catch (e) { fail(e); } };
}
async function setLog(h, date, status, value) {
  const old = D.idx.habitLog.get(h.id + '|' + date);
  return save('habitLogs', { ...old, habitId: h.id, date, status, value });
}
export const cheer = () => { const s = C.dayStats(D, today()); if (s.scheduled && s.done === s.scheduled) toast('Tudo concluído por hoje. Aproveite o descanso.'); };
// Hábito concluído: se ele é ligado a uma área, abre a área para anotar o que foi feito.
function after(h, date) { const l = linkOf(h); if (l && date <= today()) { openLink(l, date); toast(`“${h.name}” concluído. Anote aqui, se quiser.`); } else cheer(); }

/* ================= ÁREAS ================= */
const AREA_LIST = [['treinos', 'Treino e dieta', 'run', fitArea], ['leitura', 'Biblioteca', 'book', readArea], ['oratoria', 'Oratória', 'mic', speechArea], ['financas', 'Finanças', 'money', moneyArea],
  ['menstrual', 'Ciclo menstrual', 'cycle', () => { const l = periodStats().last; return l ? 'dia ' + (C.diffDays(l.start, today()) + 1) + ' do ciclo' : 'sem registro'; }],
  ['agua', 'Água', 'drop', () => { const w = C.waterTotal(D, today()); return w ? fmtW(w) + ' hoje' : 'sem registro hoje'; }], ['sono', 'Sono e disposição', 'moon', () => { const s = C.sleepOn(D, today()); return s === null ? 'sem registro hoje' : dur(s); }],
  ['cuidado', 'Autocuidado', 'face', () => `${C.on(D, 'careLogs', today()).filter(l => l.status === 'done').length} cuidados hoje`], ['medicacoes', 'Suplementos e medicações', 'pill', () => { const s = C.medSlots(D, today()); return s.length ? `${s.filter(x => x.log?.status === 'taken').length} de ${s.length} hoje` : 'nada previsto hoje'; }],
  ['conhecimento', 'Conhecimento do dia', 'bulb', () => plural(D.knowledge.length, 'guardado', 'guardados')], ['metas', 'Metas e desafios', 'flag', () => plural(D.goals.filter(g => g.metric !== 'exercise' && C.goalProgress(D, g, today()).status === 'ativa').length, 'ativa', 'ativas')],
  ['jornada', 'Meu antes e depois', 'journey', () => { const c = recent('cycles')[0]; return c ? `dia ${C.cycleInfo(c, today()).day} de 90` : 'comece quando quiser'; }], ['conquistas', 'Conquistas', 'medal', () => plural(C.achievements(D, today()).filter(a => a.won).length, 'recebida', 'recebidas')],
  ['lembretes', 'Lembretes', 'bell', () => plural(reminders().length, 'ligado', 'ligados')], ['ajustes', 'Ajustes e backup', 'gear', () => 'nome, tema, dados']];
const areas = () => page('Áreas', '', `<div class="areas">${AREA_LIST.map(([r, l, i, f]) => `<button data-a="go:${r}">${icon(i)}<b>${esc(l)}</b><span>${esc(f())}</span></button>`).join('')}</div>`);

/* ================= LISTA COMPLETA, PESQUISA ================= */
const facet = r => r.category || (typeof r.kind === 'string' && !['noite', 'build', 'reduce', 'cochilo'].includes(r.kind) ? r.kind : '');
function lista(type) {
  if (!SCH[type]) return hoje();
  const all = recent(type), q = norm(S.q[type] || ''), f = S.filter['l' + type], facets = [...new Set(all.map(facet).filter(Boolean))];
  const rows = all.filter(r => (!f || facet(r) === f) && (!q || norm(searchText(type, r)).includes(q))), lim = S.offset[type] || 60;
  return page(SCH[type].many, plural(all.length, 'registro', 'registros'), `<label class="searchbar">${icon('search')}<input type="search" data-q="${type}" value="${esc(S.q[type] || '')}" placeholder="Pesquisar" aria-label="Pesquisar em ${esc(SCH[type].many)}"></label>${filterChips('l' + type, facets)}${rows.length ? card('', `<ul class="list">${rows.slice(0, lim).map(r => rowOf(type, r)).join('')}</ul>${rows.length > lim ? `<button class="link" data-a="more:${type}">Mostrar mais</button>` : ''}`) : empty(all.length ? 'Nada encontrado com esse filtro.' : 'Nenhum registro ainda.')}`, SCH[type].route);
}
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const searchText = (type, r) => [SCH[type].title(r), SCH[type].sub(r), r.notes, r.text, r.tr, r.sentence, r.author, r.brand, r.source, r.result, r.who, r.achieved, r.hard, r.changed, r.q1, r.q2, r.q3, r.q4, r.q5, r.q6].filter(Boolean).join(' ');
function searchSheet() {
  const types = ['habits', 'tasks', 'notes', 'knowledge', 'books', 'readings', 'quotes', 'words', 'money', 'products', 'skinNotes', 'hairEvents', 'hairPlan', 'meds', 'goals', 'cycleGoals', 'wins', 'diary', 'assessments', 'careSteps', 'sleep', 'mood', 'measures', 'periodDays'];
  const d = sheet('Pesquisar', `<label class="searchbar">${icon('search')}<input type="search" id="gs" placeholder="Hábito, tarefa, anotação" aria-label="Pesquisar em tudo"></label><div id="gr"><p class="hint">Digite ao menos 2 letras.</p></div>`, { cls: 'tall' });
  const inp = $('#gs', d); inp.focus();
  inp.oninput = () => {
    const q = norm(inp.value.trim()); if (q.length < 2) { $('#gr', d).innerHTML = '<p class="hint">Digite ao menos 2 letras.</p>'; return; }
    const res = types.map(t => [t, recent(t).filter(r => norm(searchText(t, r)).includes(q))]).filter(x => x[1].length);
    $('#gr', d).innerHTML = res.length ? res.map(([t, rows]) => `<h3>${esc(SCH[t].many)}</h3><ul class="list">${rows.slice(0, 8).map(r => rowOf(t, r)).join('')}</ul>${rows.length > 8 ? `<p class="hint">e mais ${rows.length - 8}</p>` : ''}`).join('') : '<p class="hint">Nada encontrado.</p>';
  };
  d.addEventListener('click', e => { if (e.target.closest('[data-a]')) d.close(); });
}

/* ================= LEMBRETES E AJUSTES ================= */
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function lembretes() {
  const list = reminders(), perm = 'Notification' in window ? Notification.permission : 'indisponível';
  return page('Lembretes', plural(list.length, 'ligado', 'ligados'), `${card('Como os avisos funcionam', `<p>Com o app <b>aberto</b>, o aviso aparece na tela. Com o app <b>fechado</b>, o iPhone não deixa um app web sem servidor avisar na hora marcada.</p><p>Para receber avisos com o app fechado, envie os lembretes para o Calendário. Se mudar um horário depois, apague o evento antigo e envie de novo.</p>${list.length ? btn('Enviar para o Calendário', 'ics', 'wide') : ''}${perm === 'default' ? btn('Permitir notificações com o app aberto', 'perm', 'ghost wide') : perm === 'granted' ? '<p class="hint">Notificações permitidas enquanto o app está aberto.</p>' : perm === 'denied' ? '<p class="hint">Notificações bloqueadas nos ajustes do aparelho.</p>' : ''}`)}
  ${card('Rotinas', `<p class="sub">${[D.settings.careM && 'manhã ' + D.settings.careM, D.settings.careN && 'noite ' + D.settings.careN, D.settings.bedTime && 'desacelerar ' + D.settings.bedTime, D.settings.waterTimes?.length && 'água ' + D.settings.waterTimes.join(', ')].filter(Boolean).join(' · ') || 'Nenhum horário definido.'}</p>`, '<button class="link" data-a="routinetimes">Definir</button>')}
  ${card('Todos os lembretes', list.length ? `<ul class="list">${list.map(r => `<li class="row"><div class="grow"><b>${esc(r.time)} · ${esc(r.title)}</b><span>${esc(r.once ? fRel(r.when) : r.when)}</span></div></li>`).join('')}</ul>` : empty('Ligue “Incluir nos lembretes” ao cadastrar hábitos, tarefas ou medicações com horário.'))}`, 'areas');
}
function ajustes() {
  const s = D.settings, n = TYPES.reduce((a, t) => a + D[t].length, 0);
  return page('Ajustes', '', `${card('Você', `<ul class="list"><li class="row"><button class="grow" data-a="profile"><b>${esc(s.name || 'Definir nome')}</b><span>Nome usado na saudação</span></button></li><li class="row"><button class="grow" data-a="watergoal"><b>${C.waterGoal(D, today()) ? fmtW(C.waterGoal(D, today())) : 'Definir meta'}</b><span>Meta diária de água</span></button></li></ul>`)}
  ${card('Aparência', `<div class="seg">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([k, l]) => `<button data-a="theme:${k}" aria-selected="${(s.theme || 'auto') === k}">${l}</button>`).join('')}</div>`)}
  ${card('Cópia de segurança', `<p>${plural(n, 'registro neste aparelho', 'registros neste aparelho')}. ${s.lastBackup ? 'Último backup em ' + fDate(C.ymd(new Date(s.lastBackup))) + '.' : 'Nenhum backup feito.'}</p><p class="hint">O arquivo contém dados de saúde e fotos, sem senha. Guarde em lugar seu.</p>${btn('Exportar backup', 'backup', 'wide')}<label class="btn ghost wide file">Restaurar backup<input type="file" accept=".json,application/json" data-restore></label>${btn('Exportar planilha (CSV)', 'csv', 'ghost wide')}`)}
  ${card('Privacidade', '<p>Tudo fica gravado neste aparelho. O app não tem conta, servidor nem rastreamento. Na Biblioteca, só saem para a internet o texto que você manda traduzir (MyMemory), a palavra procurada (Dicionário Aberto e Wikcionário) e a busca de livros com as capas (Open Library e BrasilAPI). Apagar o ícone da Tela de Início ou os dados de sites no iPhone apaga os registros: exporte um backup antes.</p>')}
  ${card('Instalação', `<p>${standalone() ? 'O app está instalado na Tela de Início.' : 'No iPhone, abra no Safari, toque em Compartilhar e em “Adicionar à Tela de Início”.'}</p><p class="hint" id="store"></p>`)}
  ${btn('Apagar todos os dados', 'wipe', 'danger ghost wide')}`, 'areas');
}
// O compartilhamento do iPhone exige um toque recente: por isso o arquivo é preparado antes e entregue num segundo toque.
export function deliver(name, content, type, note = '', done) {
  const file = new File([content], name, { type });
  const d = sheet('Arquivo pronto', `<p><b>${esc(name)}</b></p>${note ? `<p class="hint">${esc(note)}</p>` : ''}<button class="btn wide" data-go>Salvar ou enviar</button>`);
  $('[data-go]', d).onclick = async () => {
    try {
      if (isIOS() && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else { const u = URL.createObjectURL(file), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
      d.close(); await done?.();
    } catch (e) { if (e.name !== 'AbortError') fail(e); }
  };
}
export async function shareText(title, text) {
  const d = sheet(title, `<textarea class="copy" rows="12" readonly>${esc(text)}</textarea><div class="row2"><button class="btn ghost" data-copy>Copiar</button>${navigator.share ? '<button class="btn" data-sh>Compartilhar</button>' : ''}</div>`);
  $('[data-copy]', d).onclick = async () => { try { await navigator.clipboard.writeText(text); toast('Texto copiado'); } catch { $('.copy', d).select(); toast('Selecione e copie o texto.'); } };
  if (navigator.share) $('[data-sh]', d).onclick = () => navigator.share({ title, text }).catch(e => e.name !== 'AbortError' && fail(e));
}
export function toCsv(type) {
  const s = SCH[type], fs = type === 'habitLogs' ? [['habitId', 'Hábito'], ['date', 'Data'], ['status', 'Situação'], ['value', 'Quantidade']] : type === 'goalLogs' ? [['goalId', 'Meta'], ['date', 'Data']] : s.fields.filter(f => f.k && f.type !== 'photos').map(f => [f.k, f.label, f]);
  const cell = v => { v = v === null || v === undefined ? '' : typeof v === 'number' ? String(v).replace('.', ',') : typeof v === 'boolean' ? (v ? 'sim' : 'não') : String(v); if (/^[=+\-@\t]/.test(v) && !/^-?[\d,]+$/.test(v)) v = "'" + v; return /[;"\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  const val = (r, [k, , f]) => { const v = r[k]; if (k === 'date' || /^\d{4}-\d\d-\d\d$/.test(v)) return fDate(v); if (k === 'days' && Array.isArray(v)) return v.map(x => DOW3[x]).join(' '); if (Array.isArray(v)) return v.join(' '); if (k === 'habitId') return get('habits', v)?.name; if (k === 'goalId') return get('goals', v)?.title; if (k === 'status' && type === 'habitLogs') return v === 'done' ? 'feito' : 'não feito'; const o = f?.options && (typeof f.options === 'function' ? f.options() : f.options); const hit = Array.isArray(o) && o.find(x => Array.isArray(x) && String(x[0]) === String(v)); return hit ? hit[1] : v; };
  return '\ufeff' + [fs.map(f => cell(f[1])), ...recent(type).map(r => { const x = s.to ? s.to(r) : r; return fs.map(f => cell(val(x, f))); })].map(l => l.join(';')).join('\r\n');
}

/* ================= AÇÕES ================= */
const QUICK = [['water', 'Água'], ['sleep', 'Sono'], ['mood', 'Disposição'], ['tasks', 'Tarefa'], ['knowledge', 'Conhecimento'], ['notes', 'Anotação'], ['skinNotes', 'Pele'], ['wins', 'Conquista'], ['diary', 'Diário'], ['habits', 'Hábito'], ['measures', 'Medidas'], ['periodDays', 'Ciclo'], ['readings', 'Leitura'], ['money~out', 'Gasto'], ['money~in', 'Entrada']];
export const A = {
  go, back: r => (history.length > 1 && S.depth > 0 ? history.back() : go(r)), search: searchSheet,
  seg: (k, v) => { S.seg[k] = v; render(); }, filter: (k, v) => { S.filter[k] = v || ''; render(); }, more: t => { S.offset[t] = (S.offset[t] || 60) + 100; render(); },
  day: d => { S.date = d > today() ? today() : d; render(); },
  heat: d => { const s = C.dayStats(D, d), x = sheet(fLong(d), `<div class="stats">${stat(s.done, 'feitos')}${stat(s.partial, 'em parte')}${stat(s.missed, 'não feitos')}${stat(s.none, 'sem dados')}</div><p class="hint">${s.rate === null ? 'Sem registros neste dia. Isso não conta como falha.' : `Conclusão de ${pct(s.rate)} entre os hábitos registrados.`}</p><button class="btn wide" data-open>Abrir este dia</button>`); $('[data-open]', x).onclick = () => { x.close(); S.date = d; go('hoje'); }; },
  quick: () => { const d = sheet('Registrar', `<div class="quickgrid">${QUICK.map(([t, l]) => `<button data-a="new:${t}">${icon(SCH[t.split('~')[0]].icon)}${esc(l)}</button>`).join('')}</div>`); d.addEventListener('click', e => e.target.closest('[data-a]') && d.close()); },
  openlink: openLink,
  new: (type, p = '') => {
    const preset = {}, viewing = route()[0] === 'hoje' ? S.date : null;
    if (type === 'readings') return A.read('', viewing);
    if (type === 'money') return A.money(p || 'out', (viewing || today()).slice(0, 7));
    if (type === 'quotes' || type === 'words') return edit(type, null, bookPreset(p));
    if (p.startsWith('top:')) Object.assign(preset, { top: true, date: p.slice(4) }); else if (/^\d{4}-/.test(p)) preset.date = p; else if (p === 'reduce') preset.kind = 'reduce'; else if (p === 'pele' || p === 'cabelo') preset.area = p; else if (p === 'manha' || p === 'noite') preset.period = p;
    else if (p.startsWith('cycle:')) preset.cycleId = p.slice(6);
    else if (viewing && ['water', 'sleep', 'mood', 'tasks', 'knowledge', 'skinNotes', 'wins'].includes(type)) preset.date = viewing;
    else if (type === 'tasks' && route()[0] === 'agenda') preset.date = S.agenda;
    const mood = type === 'mood' && D.mood.find(m => m.date === (preset.date || today()));
    if (type === 'mood') preset.level = undefined;
    edit(type, mood ? mood.id : null, preset);
  },
  edit: (t, id) => (t === 'habitLogs' ? habitSheet(get(t, id).habitId, get(t, id).date) : t === 'goalLogs' ? del(t, id) : EDITORS[t] ? EDITORS[t](id) : edit(t, id)), del: (t, id) => del(t, id), habit: habitSheet,
  tick: async (id, date) => {
    const h = get('habits', id), s = C.habitDay(D, h, date);
    if (h.counter && date <= today()) {
      const log = D.idx.habitLog.get(id + '|' + date);
      if (s.state === 'done') return remove('habitLogs', log.id);
      const n = (s.state === 'partial' ? s.value : 0) + 1;
      await setLog(h, date, 'done', n);
      toast(`${h.name}: ${n} de ${s.target}`, 'Desfazer', () => (n > 1 ? setLog(h, date, 'done', n - 1) : remove('habitLogs', D.idx.habitLog.get(id + '|' + date).id)).catch(fail));
      return n >= s.target ? after(h, date) : null;
    }
    if (h.auto) { openLink(linkOf(h), date); return toast('Este hábito é marcado pelos registros desta área.'); }
    if (s.state === 'done') await remove('habitLogs', D.idx.habitLog.get(id + '|' + date).id);
    else if (h.freq === 'weekly' && h.unit || (h.kind === 'reduce' && h.limit !== null && h.limit !== undefined)) habitSheet(id, date);
    else { await setLog(h, date, 'done', h.kind === 'reduce' ? 0 : h.freq === 'weekly' ? 1 : h.target || 1); after(h, date); }
  },
  closeday: async date => {
    const rows = D.habits.filter(h => C.habitScheduled(h, date) && C.habitDay(D, h, date).state === 'none');
    if (rows.length && await ask('Encerrar o dia?', `${plural(rows.length, 'hábito sem registro será marcado', 'hábitos sem registro serão marcados')} como não feito. Se preferir, deixe em branco: o dia fica “sem dados”.`, 'Encerrar')) await saveMany('habitLogs', rows.map(h => ({ habitId: h.id, date, status: 'missed', value: null })));
  },
  water: async (ml, date) => { const r = await save('water', { ml: +ml, date, time: C.hm(new Date()) }); toast(`${ml} ml registrados`, 'Desfazer', () => remove('water', r.id).catch(fail)); },
  mood: async (level, date) => { const m = C.on(D, 'mood', date)[0]; if (m && String(m.level) === level) { await remove('mood', m.id); } else await save('mood', { ...m, date, level }); },
  dose: async (id, date, slot) => {
    if (date > today()) return toast('Ainda não dá para marcar um dia futuro.');
    const med = get('meds', id), log = C.on(D, 'medLogs', date).find(l => l.medId === id && l.slot === slot);
    if (log?.status === 'taken') await remove('medLogs', log.id); else await save('medLogs', { ...log, createdAt: null, medId: id, date, slot, status: 'taken', units: +med.units || 1, takenAt: date === today() ? C.hm(new Date()) : slot || null });
  },
  slot: (id, date, slot) => { const log = C.on(D, 'medLogs', date).find(l => l.medId === id && l.slot === slot); log ? edit('medLogs', log.id) : edit('medLogs', null, { medId: id, date, slot, units: get('meds', id).units || 1, takenAt: date === today() ? C.hm(new Date()) : slot }); },
  task: async id => { const t = get('tasks', id); await save('tasks', { ...t, done: !t.done, doneAt: t.done ? null : today() }); if (!t.done) toast('Tarefa concluída', 'Desfazer', () => save('tasks', t).catch(fail)); },
  report: () => { S.seg.evo = 'semana'; S.week = C.weekStart(S.date); go('evolucao'); },
  theme: async k => { await saveSettings({ theme: k }); theme(); },
  profile: () => form({ title: 'Seu nome', values: D.settings, fields: [{ k: 'name', label: 'Como quer ser chamado(a)?', required: true }], onSave: v => saveSettings(v) }),
  watergoal: () => form({
    title: 'Meta diária de água', values: { goal: C.waterGoal(D, today()) ? (D.settings.waterUnit === 'L' ? C.waterGoal(D, today()) / 1000 : C.waterGoal(D, today())) : null, unit: D.settings.waterUnit || 'ml' },
    intro: '<p class="hint box">Não existe quantidade igual para todos. Use a que faz sentido para você ou a orientação de um profissional.</p>',
    fields: [{ k: 'unit', label: 'Unidade', type: 'chips', required: true, options: [['ml', 'ml'], ['L', 'litros']] }, { k: 'goal', label: 'Meta por dia', type: 'number', required: true, min: 0.1, max: 10000, check: (x, v) => { const ml = v.unit === 'L' ? x * 1000 : x; return ml < 100 || ml > 10000 ? 'Confira a unidade: o valor fica fora de 100 ml a 10 litros.' : ''; } }],
    onSave: async v => { await saveSettings({ waterUnit: v.unit, waterGoals: C.setGoal(D.settings.waterGoals, today(), Math.round(v.unit === 'L' ? v.goal * 1000 : v.goal)) }); toast('Meta atualizada a partir de hoje'); },
  }),
  routinetimes: () => form({ title: 'Horários das rotinas', values: D.settings, fields: [{ k: 'careM', label: 'Rotina da manhã', type: 'time' }, { k: 'careN', label: 'Rotina da noite', type: 'time' }, { k: 'bedTime', label: 'Desacelerar para dormir', type: 'time' }, { k: 'waterTimes', label: 'Pausas para água', type: 'times' }], onSave: v => saveSettings(v) }),
  perm: async () => { const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Notificações permitidas' : 'Notificações não permitidas'); render(); },
  ics: () => form({ title: 'Enviar para o Calendário', saveLabel: 'Preparar arquivo', values: { discreet: true }, fields: [{ k: 'discreet', type: 'toggle', label: 'Discreto', text: 'Não mostrar o nome das medicações', hint: 'O Calendário costuma sincronizar com iCloud ou Google e pode aparecer na tela bloqueada.' }], onSave: v => { const ics = buildIcs(reminders(), v.discreet); setTimeout(() => deliver('meu-ritmo-lembretes.ics', ics, 'text/calendar', 'Escolha o Calendário ou salve em Arquivos e abra por lá para adicionar os eventos.'), 50); } }),
  backup: async () => { const o = await exportAll(); deliver(`meu-ritmo-backup-${today()}.json`, JSON.stringify(o), 'application/json', 'Sugestão: Salvar em Arquivos.', () => saveSettings({ lastBackup: Date.now() })); },
  csv: () => { const ts = TYPES.filter(t => D[t].length && !['workouts', 'menus'].includes(t)); if (!ts.length) return toast('Ainda não há registros para exportar.'); form({ title: 'Exportar planilha', saveLabel: 'Preparar arquivo', fields: [{ k: 't', label: 'O que exportar', type: 'select', required: true, options: ts.map(t => [t, SCH[t].many]) }], onSave: v => { const c = toCsv(v.t); setTimeout(() => deliver(`meu-ritmo-${v.t}-${today()}.csv`, c, 'text/csv'), 50); } }); },
  wipe: async () => { if (await ask('Apagar tudo?', 'Todos os registros, fotos e ajustes deste aparelho serão apagados. Sem um backup, não há como recuperar.', 'Continuar', true) && await ask('Tem certeza?', 'Esta é a última confirmação.', 'Apagar tudo', true)) { await wipe(); await wipeTakes(); toast('Dados apagados'); start(); } },
  onboard: () => onboard(),
};
Object.assign(A, AREA_ACTIONS, PERIOD_ACTIONS, FIT_ACTIONS, PLAN_ACTIONS, READ_ACTIONS, SPEECH_ACTIONS, MONEY_ACTIONS, EVO_ACTIONS);
const EDITORS = { ...READ_EDITORS, ...MONEY_EDITORS };
async function pickRestore(input) {
  const f = input.files[0]; input.value = ''; if (!f) return;
  try {
    let o; try { o = JSON.parse(await f.text()); } catch { throw new Error('o arquivo não é um backup válido.'); }
    const c = checkBackup(o);
    const d = sheet('Restaurar backup', `<p>Backup de <b>${esc(c.date ? fDate(C.ymd(new Date(c.date))) : 'data desconhecida')}</b> com ${plural(c.records, 'registro', 'registros')} e ${plural(c.photos, 'foto', 'fotos')}.</p><button class="btn wide" data-m="r">Substituir tudo pelo backup</button><button class="btn ghost wide" data-m="m">Juntar ao que já existe</button><p class="hint">Substituir apaga os dados atuais deste aparelho. Ao juntar, itens iguais ficam com a versão do backup.</p>`);
    $$('[data-m]', d).forEach(b => (b.onclick = async () => { try { if (b.dataset.m === 'r' && TYPES.some(t => D[t].length) && !(await ask('Substituir tudo?', 'Os registros atuais deste aparelho serão apagados.', 'Substituir', true))) return; await restore(o, b.dataset.m === 'r'); d.close(); theme(); start(); toast('Backup restaurado'); } catch (e) { fail(e); } }));
  } catch (e) { fail(e); }
}

/* ================= BOAS-VINDAS ================= */
const SUGGEST = [
  ['water', 'Beber água', { category: 'Saúde', auto: 'water', freq: 'daily' }], ['sleep', 'Registrar meu sono', { category: 'Saúde', auto: 'sleep', freq: 'daily' }],
  ['cm', 'Autocuidado da manhã', { category: 'Autocuidado', auto: 'careM', freq: 'daily' }], ['cn', 'Autocuidado da noite', { category: 'Autocuidado', auto: 'careN', freq: 'daily' }],
  ['plan', 'Planejar o dia seguinte', { category: 'Produtividade', freq: 'daily' }], ['screen', 'Menos tela antes de dormir', { category: 'Pessoal', kind: 'reduce', freq: 'daily' }],
];
const STEPS = [['manha', ['Limpeza facial', 'Hidratação', 'Protetor solar', 'Vacuum', 'Alongamento']], ['noite', ['Remoção de maquiagem', 'Limpeza facial', 'Tratamento dermatológico', 'Hidratação', 'Vacuum', 'Alongamento']]];
function onboard() {
  $('#nav').hidden = true;
  $('#main').innerHTML = `<div class="welcome"><img src="icons/icon-192.png" alt="" width="64" height="64"><h1>Meu Ritmo</h1><p>Hábitos, cuidado e evolução, sem pressa e sem cobrança. Tudo fica gravado só neste aparelho.</p>${isIOS() && !standalone() ? '<p class="hint box"><b>Antes de começar:</b> toque em Compartilhar e em “Adicionar à Tela de Início”. Depois abra pelo ícone. O que for registrado aqui no Safari não passa para o app instalado.</p>' : ''}
  <form id="wf"><div class="fld"><label for="wn">Como quer ser chamado(a)?</label><input id="wn" name="name" maxlength="40" autocomplete="off" required></div><p class="lbl">Quer começar com algum hábito? Dá para mudar tudo depois.</p><div class="chips col1">${SUGGEST.map(([k, l]) => `<label class="chip"><input type="checkbox" name="s" value="${k}"><span>${esc(l)}</span></label>`).join('')}</div><button class="btn wide">Começar</button></form><label class="link file">Já tenho um backup<input type="file" accept=".json,application/json" data-restore></label></div>`;
  $('#wf').onsubmit = async e => {
    e.preventDefault(); const name = $('#wn').value.trim(); if (!name) return $('#wn').focus();
    try {
      const pick = $$('input[name=s]:checked').map(x => x.value), t = today();
      if (!D.careSteps.length) await saveMany('careSteps', STEPS.flatMap(([period, l]) => l.map((n, i) => ({ name: n, period, days: [], order: i + 1, start: t, optional: ['Remoção de maquiagem', 'Tratamento dermatológico'].includes(n) }))));
      if (pick.length) await saveMany('habits', SUGGEST.filter(s => pick.includes(s[0])).map(([, l, h]) => ({ name: l, kind: 'build', start: t, ...h })));
      await saveSettings({ name }); $('#nav').hidden = false; go('hoje'); render();
      if (pick.includes('water')) A.watergoal();
    } catch (x) { fail(x); }
  };
}

/* ================= ROTEADOR ================= */
const ROUTES = { hoje, habitos, areas, lista, lembretes, ajustes, ...AREAS_SCREENS, ...PERIOD_SCREENS, ...FIT_SCREENS, ...PLAN_SCREENS, ...READ_SCREENS, ...SPEECH_SCREENS, ...MONEY_SCREENS, ...EVOLUTION };
const TABS = [['hoje', 'Hoje', 'sun'], ['agenda', 'Agenda', 'cal'], ['habitos', 'Hábitos', 'list'], ['areas', 'Áreas', 'grid'], ['evolucao', 'Evolução', 'chart']];
export const route = () => { const [r, a] = location.hash.replace(/^#\/?/, '').split('/'); return ROUTES[r] ? [r, a] : ['hoje']; };
export function render() {
  if (!D.settings.name) return;
  const [r, a] = route(), tab = TABS.some(t => t[0] === r) ? r : r === 'relatorio90' ? 'evolucao' : 'areas', y = scrollY;
  const f = document.activeElement?.dataset?.q ? [document.activeElement.dataset.q, document.activeElement.selectionStart] : null;
  $('#main').innerHTML = ROUTES[r](a);
  $('#nav').innerHTML = TABS.map(([k, l, i]) => `<button data-a="go:${k}" ${k === tab ? 'aria-current="page"' : ''}>${icon(i)}<span>${l}</span></button>`).join('');
  scrollTo(0, y);
  // Mantém a aba e o filtro escolhidos à vista quando a faixa é mais larga que a tela.
  $$('.seg [aria-selected=true], .filters [aria-pressed=true]').forEach(b => { const p = b.parentElement; p.scrollLeft = b.offsetLeft - p.offsetLeft - (p.clientWidth - b.offsetWidth) / 2; });
  if (f) { const i = $(`[data-q="${f[0]}"]`); i?.focus(); i?.setSelectionRange(f[1], f[1]); }
  if (r === 'ajustes') navigator.storage?.persisted?.().then(p => { const el = $('#store'); if (el) el.textContent = p ? 'Armazenamento protegido contra limpeza automática.' : 'O sistema ainda não garantiu armazenamento permanente. Mantenha backups.'; });
  if (r === 'relatorio90' || r === 'jornada') loadPhotos();
}
function theme() { const t = D.settings.theme || 'auto', dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; $('meta[name=theme-color]').content = dark ? '#0d1413' : '#eff3f2'; }
async function migrate() {
  const old = D.habits.filter(h => h.auto === 'exercise' || h.auto === 'reading');
  if (old.length) await saveMany('habits', old.map(h => ({ ...h, auto: null })));
  await migrateBooks();
}
function start() { migrate().catch(fail); if (!D.settings.name) onboard(); else { $('#nav').hidden = false; render(); } }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const i = b.dataset.a.indexOf(':'), n = i < 0 ? b.dataset.a : b.dataset.a.slice(0, i), args = i < 0 ? [] : b.dataset.a.slice(i + 1).split('~');
  Promise.resolve().then(() => A[n](...args)).catch(fail);
});
document.addEventListener('input', e => { const t = e.target.dataset?.q; if (t) { S.q[t] = e.target.value; render(); } });
document.addEventListener('change', e => { if (e.target.dataset && 'restore' in e.target.dataset) pickRestore(e.target); });
S.depth = 0;
addEventListener('hashchange', () => { S.depth++; render(); scrollTo(0, 0); });
let day = today();
const checkDay = () => { if (today() !== day) { if (S.date === day) S.date = today(); if (S.agenda === day) S.agenda = today(); day = today(); render(); } };
setInterval(checkDay, 30000); document.addEventListener('visibilitychange', () => document.hidden || checkDay());
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);

(async () => {
  try { await open(); onChange(render); theme(); start(); startWatch(); } catch (e) { $('#main').innerHTML = `<div class="welcome"><h1>Não foi possível abrir seus dados</h1><p>${esc(e.message)}</p><p>Se estiver em navegação privada, use uma janela normal. Seus registros não foram alterados.</p></div>`; console.error(e); }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    try {
      const reg = await navigator.serviceWorker.register('sw.js'), offer = w => toast('Nova versão disponível', 'Atualizar', () => w.postMessage('skip'), 60000);
      let had = !!navigator.serviceWorker.controller;
      if (reg.waiting && had) offer(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
    } catch (e) { console.warn('Modo offline indisponível', e); }
  }
})();
