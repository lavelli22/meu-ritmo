// Lembretes: aviso dentro do app enquanto ele está aberto e arquivo de Calendário (.ics) para avisar com o app fechado.
import { D } from './db.js';
import { addDays, dow, diffDays, monthsDue } from './calc.js';
import { today, toast } from './ui.js';
import { daysText } from './schemas.js';

const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
// Lista única de tudo o que tem lembrete ligado e ainda está valendo.
export function reminders() {
  const t = today(), s = D.settings, out = [];
  const live = r => !(r.end && r.end < t);
  for (const h of D.habits) if (h.remind && h.time && live(h)) {
    if (h.freq === 'months') { const due = monthsDue(D, h, t), d = due > t ? due : t; out.push({ id: h.id, title: h.name, time: h.time, once: true, start: d, when: d.split('-').reverse().join('/') }); }
    else out.push({ id: h.id, title: h.name, time: h.time, days: h.freq === 'days' ? h.days : [], start: h.start, end: h.end, when: h.freq === 'days' ? daysText(h.days) : 'todos os dias' });
  }
  for (const m of D.meds) if (m.remind && live(m) && m.freq !== 'demanda') for (const time of m.times || []) out.push({ id: `${m.id}-${time.replace(':', '')}`, title: `${m.name} · ${m.dose}`, private: true, time, days: m.freq === 'dias' ? m.days : [], interval: m.freq === 'intervalo' ? m.interval : 1, start: m.start, end: m.end, when: m.freq === 'dias' ? daysText(m.days) : m.freq === 'intervalo' ? `a cada ${m.interval} dias` : 'todos os dias' });
  for (const k of D.tasks) if (k.remind && k.time && !k.done && k.date >= t) out.push({ id: k.id, title: k.title, time: k.time, once: true, start: k.date, when: k.date });
  const fixed = (id, title, time) => time && out.push({ id, title, time, days: [], start: '2020-01-01', when: 'todos os dias' });
  fixed('care-m', 'Rotina da manhã', s.careM); fixed('care-n', 'Rotina da noite', s.careN); fixed('bed', 'Hora de desacelerar', s.bedTime);
  (s.waterTimes || []).forEach(x => fixed('water-' + x.replace(':', ''), 'Pausa para água', x));
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
export function dueOn(r, d) {
  if (r.once) return d === r.start;
  return d >= r.start && !(r.end && d > r.end) && (!r.days?.length || r.days.includes(dow(d))) && !(r.interval > 1 && diffDays(r.start, d) % r.interval);
}
const text = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([;,])/g, '\\$1');
// O padrão iCalendar limita cada linha a 75 bytes.
function fold(line) {
  const enc = new TextEncoder(); let out = '', n = 0;
  for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += ch; n += b; }
  return out;
}
export function buildIcs(list, discreet) {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meu Ritmo//PT-BR', 'CALSCALE:GREGORIAN'];
  for (const r of list) {
    let first = r.start > today() ? r.start : today(), guard = 0;
    while (!dueOn(r, first) && guard++ < 400) first = addDays(first, 1);
    if (!dueOn(r, first)) continue;
    const d = first.replace(/-/g, ''), h = r.time.replace(':', '') + '00', title = text(discreet && r.private ? 'Meu Ritmo: lembrete' : r.title);
    L.push('BEGIN:VEVENT', `UID:${r.id}@meu-ritmo`, `DTSTAMP:${stamp}`, `DTSTART:${d}T${h}`, 'DURATION:PT5M', `SUMMARY:${title}`, 'TRANSP:TRANSPARENT');
    if (!r.once) L.push('RRULE:' + (r.days?.length ? `FREQ=WEEKLY;BYDAY=${r.days.map(x => BY[x]).join(',')}` : `FREQ=DAILY${r.interval > 1 ? ';INTERVAL=' + r.interval : ''}`) + (r.end ? `;UNTIL=${r.end.replace(/-/g, '')}T235959` : ''));
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  return [...L, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
const fired = new Set();
export function startWatch() {
  setInterval(() => {
    const n = new Date(), hm = `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`, t = today();
    for (const r of reminders()) {
      const key = r.id + t + hm;
      if (r.time !== hm || fired.has(key) || !dueOn(r, t)) continue;
      fired.add(key); toast(`${r.time} · ${r.title}`, 'Ok', () => {}, 30000);
      if ('Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then(s => s.showNotification('Meu Ritmo', { body: r.private ? 'Você tem um lembrete.' : r.title, tag: key, icon: 'icons/icon-192.png' })).catch(() => {});
    }
  }, 15000);
}
