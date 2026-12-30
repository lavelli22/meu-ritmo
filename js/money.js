// Finanças: entradas, saídas e o que está disponível em cada mês, com lançamento rápido na tela Hoje.
import * as C from './calc.js';
import { D, get, save, saveMany, saveSettings } from './db.js';
import { SCH, del, moneyCats } from './schemas.js';
import { esc, icon, today, num, fMonth, plural, toast, fail, form, meter } from './ui.js';
import { S, page, card, empty, btn, render } from './app.js';

const cash = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brl = v => cash.format(v || 0);
const thisMonth = () => today().slice(0, 7);
const carry = () => D.settings.moneyCarry !== false;
const month = m => C.moneyMonth(D, m, carry());
const monthName = m => fMonth(m + '-01');
const only = m => monthName(m).split(' ')[0];
const shift = (m, n) => C.addMonths(m + '-01', n).slice(0, 7);
const row = r => `<li class="row"><button class="grow" data-a="edit:money~${esc(r.id)}"><b>${esc(SCH.money.title(r))}</b><span>${esc(SCH.money.sub(r))}</span></button><b class="end ${r.kind}">${r.kind === 'in' ? '+' : '−'} ${brl(r.value)}</b></li>`;
const newest = l => [...l].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
const addButtons = m => `<div class="row2"><button class="btn ghost" data-a="money:in~${m}">${icon('plus')}Entrada</button><button class="btn ghost" data-a="money:out~${m}">${icon('minus')}Saída</button></div>`;
const before = (x, m) => (carry() && x.before ? `<p class="hint">Inclui ${brl(x.before)} ${x.before > 0 ? 'que sobraram' : 'que faltaram'} até ${only(shift(m, -1))}.</p>` : '');
const fixed = m => { const l = C.moneyFixed(D, m); return l.length ? `<button class="notice flat" data-a="moneyfixed:${m}">${icon('cycle')}<span><b>Lançar ${plural(l.length, 'fixo', 'fixos')} de ${only(m)}</b>${esc(l.map(r => SCH.money.title(r)).join(', '))}</span></button>` : ''; };
const total = x => `<div class="big money ${x.left < 0 ? 'neg' : ''}"><b>${brl(x.left)}</b><span>${x.left < 0 ? 'a menos' : 'disponível'}</span></div>`;
const inOut = x => `<div class="stats"><div class="stat"><b>${brl(x.in)}</b><span>entradas</span></div><div class="stat"><b>${brl(x.out)}</b><span>saídas</span></div></div>`;

// Cartão da tela Hoje: sempre o mês do dia que está aberto.
export function moneyCard(d) {
  const m = d.slice(0, 7), x = month(m), last = newest(x.rows).slice(0, 2);
  return card('Finanças de ' + only(m), `${total(x)}${before(x, m)}${inOut(x)}${addButtons(m)}${fixed(m)}${last.length ? `<ul class="list">${last.map(row).join('')}</ul>` : '<p class="hint">Nenhum lançamento neste mês. Comece pelo que você tem ou recebeu.</p>'}`, `<button class="link" data-a="moneyopen:${m}">Ver o mês</button>`);
}
function financas() {
  const m = S.money || thisMonth(), x = month(m), top = x.cats[0]?.value || 1, six = Array.from({ length: 6 }, (_, i) => shift(m, -i)).filter(k => D.money.some(r => r.date.slice(0, 7) <= k)).map(k => [k, month(k)]);
  const money0 = v => num(Math.round(v));
  return page('Finanças', '', `<div class="daynav"><button class="ib" data-a="moneygo:${shift(m, -1)}" aria-label="Mês anterior">${icon('left')}</button><b>${esc(monthName(m))}</b><button class="ib" data-a="moneygo:${shift(m, 1)}" ${m >= shift(thisMonth(), 1) ? 'disabled' : ''} aria-label="Próximo mês">${icon('right')}</button></div>
  ${card('', `${total(x)}${before(x, m)}${inOut(x)}${addButtons(m)}${fixed(m)}`)}
  ${x.cats.length ? card('Para onde foi', x.cats.map(c => `<div class="catrow"><span>${esc(c.name)}</span><b>${brl(c.value)}</b>${meter(c.value / top, c.name)}</div>`).join('')) : ''}
  ${card('Lançamentos', x.rows.length ? `<ul class="list">${newest(x.rows).map(row).join('')}</ul>` : empty('Nenhum lançamento neste mês.'))}
  ${six.length > 1 ? card('Mês a mês', `<table><thead><tr><th></th><th>Entrou</th><th>Saiu</th><th>Ficou</th></tr></thead><tbody>${six.map(([k, y]) => `<tr><th>${esc(only(k).slice(0, 3))}/${k.slice(2, 4)}</th><td>${money0(y.in)}</td><td>${money0(y.out)}</td><td>${money0(y.left)}</td></tr>`).join('')}</tbody></table><p class="hint">Em reais, sem os centavos.</p>`) : ''}
  ${card('Mês seguinte', `<label class="switch"><input type="checkbox" data-carry ${carry() ? 'checked' : ''}><i></i><span>Somar o que sobrou do mês anterior</span></label><p class="hint">Desligado, cada mês começa do zero.</p>`)}`, 'areas');
}

function moneyForm(kind, m, id) {
  const old = id ? get('money', id) : null, t = today(), date = old?.date || (m && m !== t.slice(0, 7) ? (m < t.slice(0, 7) ? C.monthEnd(m + '-01') : m + '-01') : t), k = old?.kind || kind;
  const fields = SCH.money.fields.filter(f => old || f.k !== 'kind').map(f => (f.k === 'category' ? { ...f, options: moneyCats(k) } : f));
  const d = form({
    title: old ? 'Editar: lançamento' : k === 'in' ? 'Nova entrada' : 'Nova saída', fields, values: old || { date },
    onSave: async v => { const r = await save('money', { ...old, ...SCH.money.from({ kind: k, ...v }) }); toast(old ? 'Alteração salva' : `${r.kind === 'in' ? 'Entrada' : 'Saída'} de ${brl(r.value)} registrada`); },
    onDelete: old ? () => del('money', id) : null,
  });
  if (!old) d.querySelector('[name=value]').focus();
}

export const moneyArea = () => { const x = month(thisMonth()); return D.money.length ? `${brl(x.left)} em ${only(thisMonth())}` : 'sem lançamentos'; };
export const MONEY_SCREENS = { financas };
export const MONEY_EDITORS = { money: id => moneyForm('', '', id) };
export const MONEY_ACTIONS = {
  money: (kind, m) => moneyForm(kind, m), moneygo: m => { S.money = m; render(); }, moneyopen: m => { S.money = m; location.hash = '#/financas'; },
  moneyfixed: async m => { const l = C.moneyFixed(D, m); if (l.length) { await saveMany('money', l); toast(`${plural(l.length, 'lançamento fixo registrado', 'lançamentos fixos registrados')}. Toque em um para mudar o valor.`, null, null, 4500); } },
};
document.addEventListener('change', e => { if (e.target.dataset && 'carry' in e.target.dataset) saveSettings({ moneyCarry: e.target.checked }).catch(fail); });
