// Cálculos puros do app: não acessam a tela nem o banco, por isso podem ser testados no Node.
// Regra central: "sem dados" (none) nunca é tratado como "não concluído" (missed).

const pad = n => String(n).padStart(2, '0');

/* ---------- Datas (sempre texto AAAA-MM-DD no fuso local) ---------- */
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const utc = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const fromUtc = t => new Date(t).toISOString().slice(0, 10);
export const addDays = (s, n) => fromUtc(utc(s) + n * 864e5);
export const diffDays = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const dow = s => new Date(utc(s)).getUTCDay(); // 0 = domingo
export const weekStart = s => addDays(s, -((dow(s) + 6) % 7)); // semana de segunda a domingo
export const monthStart = s => s.slice(0, 8) + '01';
export const addMonths = (s, n) => {
  const [y, m] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 10);
};
export const monthEnd = s => addDays(addMonths(s, 1), -1);
export function range(from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}
export const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const clock = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };

/* ---------- Estatística básica ---------- */
export const sum = a => a.reduce((x, y) => x + y, 0);
export const avg = a => (a.length ? sum(a) / a.length : null);

/* ---------- Índice por data (refeito a cada alteração) ---------- */
const EMPTY = Object.freeze([]);
function groupBy(list, key) {
  const m = new Map();
  for (const r of list || EMPTY) { const k = key(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
  return m;
}
export function buildIndex(D) {
  const byDate = {};
  for (const t of ['water', 'sleep', 'mood', 'exercises', 'readings', 'knowledge', 'measures', 'medLogs', 'careLogs', 'goalLogs', 'periodDays', 'fitDays', 'liftLogs', 'mealLogs', 'speechDays']) byDate[t] = groupBy(D[t], r => r.date);
  return {
    byDate,
    habitLog: new Map((D.habitLogs || []).map(l => [l.habitId + '|' + l.date, l])),
    logsOfHabit: groupBy(D.habitLogs, l => l.habitId),
    careLog: new Map((D.careLogs || []).map(l => [l.stepId + '|' + l.date, l])),
  };
}
const idx = D => (D.idx ||= buildIndex(D));
export const on = (D, type, date) => idx(D).byDate[type].get(date) || EMPTY;

/* ---------- Treino ---------- */
export const trained = (D, date) => on(D, 'fitDays', date).some(r => (r.mod || []).some(m => m !== 'Descanso')) || on(D, 'exercises', date).length > 0;

/* ---------- Oratória ---------- */
export const spoke = (D, date) => on(D, 'speechDays', date).some(r => r.n > 0);

/* ---------- Hidratação ---------- */
export const waterTotal = (D, date) => sum(on(D, 'water', date).map(r => r.ml));
// A meta tem histórico: mudar a meta hoje não altera a avaliação dos dias passados.
export function goalAt(history, date) {
  const past = (history || []).filter(g => g.from <= date).sort((a, b) => a.from.localeCompare(b.from));
  return past.length ? past[past.length - 1].value : null;
}
export const waterGoal = (D, date) => goalAt(D.settings?.waterGoals, date);
export function setGoal(history, date, value) {
  return [...(history || []).filter(g => g.from !== date), { from: date, value }].sort((a, b) => a.from.localeCompare(b.from));
}
export function waterAverage(D, from, to) {
  const days = range(from, to).filter(d => on(D, 'water', d).length);
  return { days: days.length, avg: avg(days.map(d => waterTotal(D, d))), met: days.filter(d => { const g = waterGoal(D, d); return g && waterTotal(D, d) >= g; }).length };
}

/* ---------- Sono ---------- */
// O registro pertence ao dia em que a pessoa acordou; dormir depois de acordar no relógio = cruzou a meia-noite.
export function sleepMinutes(bed, wake) {
  if (!bed || !wake) return 0;
  return (mins(wake) - mins(bed) + 1440) % 1440;
}
export const sleepOn = (D, date) => {
  const r = on(D, 'sleep', date);
  return r.length ? sum(r.map(s => sleepMinutes(s.bed, s.wake))) : null;
};
// Média circular: a média entre 23:30 e 00:30 é 00:00, e não 12:00.
export function circularMean(list) {
  if (!list.length) return null;
  const a = list.map(m => (m / 1440) * 2 * Math.PI);
  const t = Math.atan2(avg(a.map(Math.sin)), avg(a.map(Math.cos)));
  return ((t / (2 * Math.PI)) * 1440 + 1440) % 1440;
}
export function clockDeviation(list) {
  const c = circularMean(list);
  if (c === null) return null;
  return avg(list.map(m => { const d = Math.abs(m - c); return Math.min(d, 1440 - d); }));
}
export function sleepStats(D, from, to) {
  const rows = range(from, to).flatMap(d => on(D, 'sleep', d));
  const nights = rows.filter(r => r.kind !== 'cochilo');
  const days = range(from, to).map(d => sleepOn(D, d)).filter(v => v !== null);
  const bed = nights.map(r => mins(r.bed)), wake = nights.map(r => mins(r.wake));
  const deviation = nights.length >= 3 ? (clockDeviation(bed) + clockDeviation(wake)) / 2 : null;
  return {
    nights: nights.length, days: days.length, avg: avg(days),
    quality: avg(nights.filter(r => r.quality).map(r => +r.quality)),
    bed: circularMean(bed), wake: circularMean(wake), deviation,
    regularity: deviation === null ? null : deviation <= 30 ? 'muito regular' : deviation <= 60 ? 'regular' : 'variável',
  };
}
export const moodOn = (D, date) => avg(on(D, 'mood', date).map(m => +m.level));
export function sleepMood(D, from, to) {
  const pairs = range(from, to).map(d => ({ d, s: sleepOn(D, d), m: moodOn(D, d) })).filter(p => p.s !== null && p.m !== null);
  const defs = [['< 6 h', 0, 360], ['6–7 h', 360, 420], ['7–8 h', 420, 480], ['8 h ou +', 480, 9999]];
  return { count: pairs.length, buckets: defs.map(([label, a, b]) => { const g = pairs.filter(p => p.s >= a && p.s < b); return { label, n: g.length, avg: avg(g.map(p => p.m)) }; }) };
}

/* ---------- Rotinas de autocuidado ---------- */
export function stepOn(step, date) {
  return !(step.start && date < step.start) && !(step.end && date > step.end) && (!step.days?.length || step.days.includes(dow(date)));
}
export const careSteps = (D, period, date) => (D.careSteps || []).filter(s => s.period === period && stepOn(s, date)).sort((a, b) => (a.order || 0) - (b.order || 0));
export const careState = (D, stepId, date) => idx(D).careLog.get(stepId + '|' + date)?.status || 'none';
export function careRoutine(D, period, date) {
  const steps = careSteps(D, period, date).filter(s => !s.optional);
  const st = steps.map(s => careState(D, s.id, date));
  const done = st.filter(s => s === 'done').length, missed = st.filter(s => s === 'missed').length;
  const state = !steps.length || !(done + missed) ? 'none' : done === steps.length ? 'done' : done ? 'partial' : missed === steps.length ? 'missed' : 'none';
  return { total: steps.length, done, missed, state };
}
export const careDays = (D, from, to) => range(from, to).filter(d => on(D, 'careLogs', d).some(l => l.status === 'done')).length;

/* ---------- Medicações e suplementos ---------- */
export function medOn(med, date) {
  if (med.start && date < med.start) return false;
  if (med.end && date > med.end) return false;
  if (med.freq === 'demanda') return false;
  if (med.freq === 'dias') return (med.days || []).includes(dow(date));
  if (med.freq === 'intervalo') return diffDays(med.start, date) % Math.max(1, med.interval || 1) === 0;
  return true;
}
export function medSlots(D, date) {
  const out = [];
  for (const med of D.meds || []) if (medOn(med, date)) for (const time of med.times?.length ? med.times : ['']) {
    out.push({ med, time, log: on(D, 'medLogs', date).find(l => l.medId === med.id && l.slot === time) || null });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
// O estoque é sempre derivado: última contagem menos o que foi tomado depois dela. Editar ou excluir um registro corrige o saldo sozinho.
export function medStock(D, med) {
  if (med.stock === null || med.stock === undefined || med.stock === '') return null;
  const used = sum((D.medLogs || []).filter(l => l.medId === med.id && l.status === 'taken' && l.createdAt >= (med.stockAt || 0)).map(l => +l.units || 0));
  return Math.round((med.stock - used) * 100) / 100;
}
export function medDaily(med) {
  const per = (+med.units || 1) * Math.max(1, med.times?.length || 1);
  if (med.freq === 'demanda') return 0;
  if (med.freq === 'dias') return per * (med.days?.length || 0) / 7;
  if (med.freq === 'intervalo') return per / Math.max(1, med.interval || 1);
  return per;
}
export function medLow(D, med, today) {
  if (med.end && med.end < today) return null;
  const stock = medStock(D, med);
  if (stock === null) return null;
  const daily = medDaily(med), daysLeft = daily ? Math.max(0, Math.floor(stock / daily + 1e-9)) : null;
  const limit = med.lowDays ?? 7;
  return { stock, daysLeft, low: stock <= 0 || (daysLeft !== null && daysLeft <= limit) };
}

/* ---------- Leitura ---------- */
export const readingSum = (D, date) => { const r = on(D, 'readings', date); return { n: r.length, pages: sum(r.map(x => +x.pages || 0)), minutes: sum(r.map(x => +x.minutes || 0)) }; };

/* ---------- Finanças ---------- */
// As contas são feitas em centavos, para 0,10 + 0,20 dar 0,30. month = AAAA-MM; carry soma o que sobrou (ou faltou) nos meses anteriores.
const cents = l => sum(l.map(r => Math.round((+r.value || 0) * 100)));
export function moneyMonth(D, month, carry = true) {
  const rows = (D.money || []).filter(r => r.date.slice(0, 7) === month), of = (l, k) => cents(l.filter(r => r.kind === k));
  const past = (D.money || []).filter(r => r.date.slice(0, 7) < month), before = of(past, 'in') - of(past, 'out');
  const i = of(rows, 'in'), o = of(rows, 'out'), cats = new Map();
  for (const r of rows) if (r.kind === 'out') cats.set(r.category || 'Outros', (cats.get(r.category || 'Outros') || 0) + cents([r]));
  return { rows, in: i / 100, out: o / 100, before: before / 100, left: (i - o + (carry ? before : 0)) / 100, cats: [...cats].map(([name, v]) => ({ name, value: v / 100 })).sort((a, b) => b.value - a.value) };
}
// Lançamentos marcados para repetir que ainda não foram copiados para este mês.
export function moneyFixed(D, month) {
  const last = new Map(), has = new Set();
  for (const r of D.money || []) {
    const root = r.root || r.id, m = r.date.slice(0, 7);
    if (m === month) has.add(root); else if (m < month && (!last.has(root) || r.date > last.get(root).date)) last.set(root, r);
  }
  const end = +monthEnd(month + '-01').slice(8);
  return [...last].filter(([root, r]) => r.repeat && !has.has(root)).map(([root, r]) => ({ kind: r.kind, value: r.value, category: r.category, title: r.title, notes: r.notes, repeat: true, root, day: r.day || +r.date.slice(8), date: `${month}-${pad(Math.min(r.day || +r.date.slice(8), end))}` }));
}

/* ---------- Hábitos ---------- */
export const habitActive = (h, date) => date >= h.start && !(h.end && date > h.end);
// Repetição em meses: conta a partir da última vez feita (31/01 + 1 mês = 28/02).
export const plusMonths = (s, n) => {
  const d = +s.slice(8), first = addMonths(s, n), last = +monthEnd(first).slice(8);
  return first.slice(0, 8) + pad(Math.min(d, last));
};
export function monthsDue(D, h, date) {
  let last = h.last && h.last <= date ? h.last : '';
  for (const l of idx(D).logsOfHabit.get(h.id) || EMPTY) if (l.status === 'done' && l.date <= date && l.date > last) last = l.date;
  return last ? plusMonths(last, +h.every || 1) : h.start;
}
export const habitScheduled = (h, date) => habitActive(h, date) && (h.freq === 'daily' || (h.freq === 'days' && (h.days || []).includes(dow(date))));

export function habitDay(D, h, date) {
  const log = idx(D).habitLog.get(h.id + '|' + date);
  const target = h.freq === 'weekly' ? 1 : (+h.target || 1);
  const res = (state, value = 0, score = state === 'done' ? 1 : 0) => ({ state, value, target, score, auto: !!h.auto });
  if (h.auto && habitActive(h, date)) {
    const a = autoValue(D, h, date);
    if (a) return a.value >= a.target ? { ...res('done', a.value), target: a.target } : { ...res('partial', a.value, a.value / a.target), target: a.target };
    return log?.status === 'missed' ? res('missed') : res('none');
  }
  if (!log) return res('none');
  if (h.kind === 'reduce') {
    if (log.status === 'missed') return res('missed', log.value || 0);
    if (h.limit !== null && h.limit !== undefined && h.limit !== '') return { ...res((log.value || 0) <= h.limit ? 'done' : 'missed', log.value || 0), target: +h.limit };
    return res('done');
  }
  if (log.status === 'missed') return res('missed');
  if (h.freq === 'weekly') return res('done', log.value || 1);
  const value = log.value ?? target;
  return value >= target ? res('done', value) : value > 0 ? res('partial', value, value / target) : res('missed');
}
function autoValue(D, h, date) {
  if (h.auto === 'water') { const t = waterTotal(D, date); return t ? { value: t, target: waterGoal(D, date) || t } : null; }
  if (h.auto === 'train') return trained(D, date) ? { value: 1, target: 1 } : null;
  if (h.auto === 'read') return on(D, 'readings', date).length ? { value: 1, target: 1 } : null;
  if (h.auto === 'speech') return spoke(D, date) ? { value: 1, target: 1 } : null;
  if (h.auto === 'sleep') return on(D, 'sleep', date).length ? { value: 1, target: 1 } : null;
  if (h.auto === 'careM' || h.auto === 'careN') { const c = careRoutine(D, h.auto === 'careM' ? 'manha' : 'noite', date); return c.done ? { value: c.done, target: c.total } : null; }
  return null;
}
// Hábito "x por semana": soma o que foi feito na semana.
export function habitWeek(D, h, date) {
  const s = weekStart(date), days = range(s, addDays(s, 6));
  const st = days.map(d => habitDay(D, h, d));
  const value = sum(st.map(x => (x.state === 'done' ? (h.auto ? 1 : x.value) : 0)));
  const target = +h.target || 1;
  return { value, target, met: value >= target, recorded: st.some(x => x.state !== 'none') };
}

export function dayStats(D, date, habits = D.habits || []) {
  const r = { scheduled: 0, done: 0, partial: 0, missed: 0, none: 0, score: 0 };
  for (const h of habits) {
    const s = habitDay(D, h, date), sch = habitScheduled(h, date);
    if (!sch && s.state === 'none') continue;
    if ((h.freq === 'weekly' || h.freq === 'months') && s.state !== 'done') continue; // semana flexível não vira pendência diária
    r.scheduled++; r[s.state]++; r.score += s.score;
  }
  r.recorded = r.scheduled - r.none;
  r.rate = r.recorded ? r.score / r.recorded : null; // null = sem dados
  r.progress = r.scheduled ? r.score / r.scheduled : null; // andamento do dia
  return r;
}

export function habitPeriod(D, h, from, to, today) {
  const out = { score: 0, recorded: 0, scheduled: 0, done: 0, missed: 0 };
  const end = to < today ? to : today;
  if (h.freq === 'weekly') {
    for (let w = weekStart(from); w <= to; w = addDays(w, 7)) {
      const e = addDays(w, 6);
      if (e < from || e > to || !habitActive(h, e < today ? e : today) && !habitActive(h, w)) continue;
      const k = habitWeek(D, h, w);
      if (e >= today && !k.met) continue; // semana em andamento ainda não é avaliada
      if (w > today) continue;
      out.scheduled++;
      if (k.recorded) { out.recorded++; out.score += Math.min(1, k.value / k.target); k.met ? out.done++ : out.missed++; }
    }
  } else for (const d of range(from > h.start ? from : h.start, end)) {
    const s = habitDay(D, h, d), sch = habitScheduled(h, d);
    if (!sch && s.state === 'none') continue;
    if (d === today && (s.state === 'none' || s.state === 'partial')) continue; // hoje ainda está em andamento
    out.scheduled++;
    if (s.state === 'none') continue;
    out.recorded++; out.score += s.score;
    if (s.state === 'done') out.done++; if (s.state === 'missed') out.missed++;
  }
  out.rate = out.recorded ? out.score / out.recorded : null;
  return out;
}
export function periodStats(D, from, to, today, habits = D.habits || []) {
  const t = { score: 0, recorded: 0, scheduled: 0, done: 0, missed: 0 };
  for (const h of habits) { const p = habitPeriod(D, h, from, to, today); for (const k in t) t[k] += p[k]; }
  t.rate = t.recorded ? t.score / t.recorded : null;
  t.coverage = t.scheduled ? t.recorded / t.scheduled : null;
  t.days = range(from, to < today ? to : today).filter(d => dayStats(D, d, habits).recorded).length;
  return t;
}
export function ranking(D, from, to, today, habits = D.habits || []) {
  const rows = habits.map(h => ({ h, ...habitPeriod(D, h, from, to, today) }));
  const min = r => (r.h.freq === 'weekly' ? 1 : 3); // poucos registros não sustentam conclusão
  const ok = rows.filter(r => r.recorded >= min(r));
  return {
    consistent: ok.filter(r => r.rate >= 0.6).sort((a, b) => b.rate - a.rate || b.recorded - a.recorded),
    attention: ok.filter(r => r.rate < 0.6).sort((a, b) => a.rate - b.rate),
    noData: rows.filter(r => r.scheduled >= min(r) && !r.recorded),
    few: rows.filter(r => r.recorded && r.recorded < min(r)),
  };
}

// Sequência geral: dias seguidos com ao menos um hábito concluído. Dia sem hábito previsto é pulado; hoje pendente não quebra.
export function streak(D, today) {
  const habits = D.habits || [];
  if (!habits.length) return { current: 0, best: 0, brokenBy: null };
  const first = habits.reduce((m, h) => (h.start < m ? h.start : m), today);
  let run = 0, best = 0, current = 0, brokenBy = null;
  for (const d of range(first, today)) {
    const s = dayStats(D, d);
    if (s.done) { run++; best = Math.max(best, run); }
    else if (s.scheduled && d !== today) { if (run) brokenBy = { date: d, noData: !s.recorded }; run = 0; }
    current = run;
  }
  return { current, best, brokenBy: current ? null : brokenBy };
}
export function habitStreak(D, h, today) {
  let run = 0, best = 0;
  if (h.start > today) return { current: 0, best: 0, unit: h.freq === 'weekly' ? 'sem.' : 'dias' };
  const end = h.end && h.end < today ? h.end : today;
  if (h.freq === 'weekly') {
    for (let w = weekStart(h.start); w <= end; w = addDays(w, 7)) {
      if (habitWeek(D, h, w).met) best = Math.max(best, ++run); else if (addDays(w, 6) < today) run = 0;
    }
    return { current: run, best, unit: 'sem.' };
  }
  if (h.freq === 'months') {
    const n = (idx(D).logsOfHabit.get(h.id) || EMPTY).filter(l => l.status === 'done').length;
    return { current: n, best: n, unit: n === 1 ? 'vez' : 'vezes' };
  }
  for (const d of range(h.start, end)) {
    const s = habitDay(D, h, d).state;
    if (s === 'done') best = Math.max(best, ++run); else if (habitScheduled(h, d) && d !== today) run = 0;
  }
  return { current: run, best, unit: 'dias' };
}
export function bestWeek(D, today) {
  if (!D.habits?.length) return null;
  const first = D.habits.reduce((m, h) => (h.start < m ? h.start : m), today);
  let best = null;
  for (let w = weekStart(first); addDays(w, 6) < today; w = addDays(w, 7)) {
    const p = periodStats(D, w, addDays(w, 6), today);
    if (p.days < 3 || p.recorded < 3) continue;
    if (!best || p.rate > best.rate + 1e-9 || (Math.abs(p.rate - best.rate) < 1e-9 && p.recorded > best.recorded)) best = { start: w, ...p };
  }
  return best;
}
// Disposição média nos dias em que o hábito foi feito × dias em que foi marcado como não feito.
export function habitMood(D, from, to, minDays = 4) {
  return (D.habits || []).map(h => {
    const a = [], b = [];
    for (const d of range(from, to)) { const m = moodOn(D, d); if (m === null) continue; const s = habitDay(D, h, d).state; if (s === 'done') a.push(m); if (s === 'missed') b.push(m); }
    return { h, done: avg(a), missed: avg(b), nDone: a.length, nMissed: b.length };
  }).filter(r => r.nDone >= minDays && r.nMissed >= minDays).map(r => ({ ...r, diff: r.done - r.missed })).sort((x, y) => y.diff - x.diff);
}

/* ---------- Resumo de um período (relatórios e ciclo de 90 dias) ---------- */
export function summary(D, from, to, today) {
  const end = to < today ? to : today, days = from <= end ? range(from, end) : [];
  const w = waterAverage(D, from, end), s = sleepStats(D, from, end), p = periodStats(D, from, to, today);
  const mood = days.map(d => moodOn(D, d)).filter(v => v !== null);
  const ex = days.flatMap(d => on(D, 'exercises', d)), rd = days.flatMap(d => on(D, 'readings', d));
  const inR = d => d && d >= from && d <= end;
  const tasks = (D.tasks || []).filter(t => inR(t.date));
  return {
    from, to, elapsed: days.length,
    water: w.avg, waterDays: w.days, waterMet: w.met,
    sleep: s.avg, sleepDays: s.days, sleepDeviation: s.deviation,
    mood: avg(mood), moodDays: mood.length,
    exercises: ex.length, exerciseMinutes: sum(ex.map(e => +e.minutes || 0)), exerciseDays: new Set(ex.map(e => e.date)).size,
    trainDays: days.filter(d => trained(D, d)).length, speechDays: days.filter(d => spoke(D, d)).length,
    care: careDays(D, from, end),
    routinesM: days.filter(d => careRoutine(D, 'manha', d).state === 'done').length,
    routinesN: days.filter(d => careRoutine(D, 'noite', d).state === 'done').length,
    hair: (D.hairPlan || []).filter(h => h.done && inR(h.date)).length + (D.hairEvents || []).filter(h => inR(h.date)).length,
    pages: sum(rd.map(r => +r.pages || 0)), readMinutes: sum(rd.map(r => +r.minutes || 0)), readDays: new Set(rd.map(r => r.date)).size,
    books: (D.books || []).filter(b => b.status === 'lido' && inR(b.end)).length,
    knowledge: days.flatMap(d => on(D, 'knowledge', d)).length,
    tasksDone: (D.tasks || []).filter(t => t.done && inR(t.doneAt)).length, tasksPlanned: tasks.length,
    rate: p.rate, recorded: p.recorded, scheduled: p.scheduled, habitDays: p.days, coverage: p.coverage,
  };
}

/* ---------- Metas de 7, 21, 30, 90 dias ---------- */
export function goalProgress(D, g, today) {
  const end = addDays(g.start, g.days - 1), last = end < today ? end : today;
  const days = g.start <= last ? range(g.start, last) : [];
  const habit = g.metric === 'habit' ? (D.habits || []).find(h => h.id === g.habitId) : null;
  const amount = d => {
    switch (g.metric) {
      case 'habit': return habit && habitDay(D, habit, d).state === 'done' ? 1 : 0;
      case 'water': { const w = waterGoal(D, d); return w && waterTotal(D, d) >= w ? 1 : 0; }
      case 'train': return trained(D, d) ? 1 : 0;
      case 'speech': return spoke(D, d) ? 1 : 0;
      case 'sleep': return on(D, 'sleep', d).length ? 1 : 0;
      case 'exercise': return on(D, 'exercises', d).length;
      case 'pages': return readingSum(D, d).pages;
      case 'minutes': return readingSum(D, d).minutes;
      case 'care': return ['manha', 'noite'].some(p => careRoutine(D, p, d).state === 'done') ? 1 : 0;
      default: return on(D, 'goalLogs', d).some(l => l.goalId === g.id) ? 1 : 0;
    }
  };
  let value = 0, reachedAt = null;
  for (const d of days) { value += amount(d); if (!reachedAt && value >= g.target) reachedAt = d; }
  const status = reachedAt ? 'alcancada' : g.closedAt || today > end ? 'encerrada' : g.start > today ? 'futura' : 'ativa';
  return { value, end, reachedAt, status, pct: Math.min(1, value / (g.target || 1)), day: Math.max(0, Math.min(g.days, diffDays(g.start, today) + 1)) };
}

/* ---------- Ciclo de 90 dias ---------- */
export function cycleInfo(c, today) {
  const at = n => addDays(c.start, n - 1);
  const day = diffDays(c.start, today) + 1;
  return {
    day: Math.max(0, Math.min(90, day)), end: at(90), complete: day >= 90,
    stages: [{ n: 0, date: c.start }, { n: 30, date: at(30) }, { n: 60, date: at(60) }, { n: 90, date: at(90) }].map(s => ({ ...s, open: today >= s.date })),
    months: [[1, 30], [31, 60], [61, 90]].map(([a, b]) => ({ from: at(a), to: at(b), label: `Dias ${a}–${b}` })),
    weeks: Array.from({ length: 13 }, (_, i) => ({ from: at(i * 7 + 1), to: at(Math.min(90, i * 7 + 7)) })),
  };
}
// Só compara quando os dois períodos têm registros suficientes; do contrário devolve null (sem dados).
export function compare(a, b, daysA, daysB, min = 3) {
  if (a === null || b === null || daysA < min || daysB < min) return null;
  return b - a;
}
// Incorporado: no último mês, 80% ou mais de conclusão e registro em pelo menos metade dos dias previstos.
export function incorporated(D, from, to, today) {
  return (D.habits || []).map(h => ({ h, ...habitPeriod(D, h, from, to, today) }))
    .filter(r => r.recorded >= (r.h.freq === 'weekly' ? 3 : 8) && r.rate >= 0.8 && r.recorded / r.scheduled >= 0.5).sort((a, b) => b.rate - a.rate);
}

/* ---------- Conquistas (simbólicas e com teto, para não estimular excesso) ---------- */
export function achievements(D, today) {
  const dated = ['water', 'sleep', 'mood', 'knowledge', 'careLogs', 'medLogs', 'habitLogs', 'fitDays', 'readings', 'speechDays'];
  const area = { fitDays: 'c', water: 'a', sleep: 'b', mood: 'b', exercises: 'c', readings: 'd', knowledge: 'd', speechDays: 'd', careLogs: 'e', medLogs: 'f' };
  const days = new Set(), weekAreas = new Map();
  for (const t of dated) for (const r of D[t] || []) {
    if (r.date > today) continue;
    days.add(r.date);
    if (area[t]) { const w = weekStart(r.date); if (!weekAreas.has(w)) weekAreas.set(w, new Set()); weekAreas.get(w).add(area[t]); }
  }
  const best = streak(D, today).best, n = days.size;
  const goals = (D.goals || []).filter(g => goalProgress(D, g, today).status === 'alcancada').length;
  const nights = (D.sleep || []).filter(s => s.kind !== 'cochilo').length;
  const balanced = [...weekAreas.values()].some(s => s.size >= 4) ? 1 : 0;
  const mk = (icon, title, text, value, target) => ({ icon, title, text, value: Math.min(value, target), target, won: value >= target });
  return [
    mk('spark', 'Primeiro passo', 'Primeiro dia com registro', n, 1),
    mk('leaf', 'Raiz', '7 dias com registros, mesmo não seguidos', n, 7),
    mk('leaf', 'Tronco', '30 dias com registros', n, 30),
    mk('leaf', 'Copa', '90 dias com registros', n, 90),
    mk('pulse', 'No compasso', 'Sequência de 7 dias', best, 7),
    mk('pulse', 'Ritmo próprio', 'Sequência de 21 dias', best, 21),
    mk('scale', 'Semana equilibrada', 'Registros em 4 áreas na mesma semana', balanced, 1),
    mk('moon', 'Descanso conta', '7 noites de sono registradas', nights, 7),
    mk('bulb', 'Curiosidade viva', '10 conhecimentos guardados', (D.knowledge || []).length, 10),
    mk('flag', 'Combinado cumprido', 'Primeira meta alcançada', goals, 1),
    mk('medal', 'Volta completa', 'Um ciclo de 90 dias com avaliação final', (D.assessments || []).some(a => +a.stage === 90) ? 1 : 0, 1),
  ];
}
