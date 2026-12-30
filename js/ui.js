// Peças de interface: ícones, textos, formulários, gráficos e avisos.
import { ymd, addDays, diffDays, dow } from './calc.js';
import { addPhoto, getPhoto, dropPhotos } from './db.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const today = () => ymd(new Date());
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Ícones (traço único, desenhados para o app) ---------- */
const P = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>',
  drop: '<path d="M12 3c4 4.6 6.5 7.7 6.5 11a6.5 6.5 0 0 1-13 0C5.500 10.700 8 7.600 12 3Z"/>',
  face: '<path d="M12 3c1 3.500 2.500 5 6 6-3.500 1-5 2.500-6 6-1-3.500-2.500-5-6-6 3.500-1 5-2.500 6-6ZM18.500 15.500c.4 1.500 1 2.100 2.500 2.500-1.500.4-2.100 1-2.500 2.500-.4-1.500-1-2.100-2.500-2.500 1.500-.4 2.100-1 2.500-2.500Z"/>',
  pill: '<rect x="2.500" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9.200 9.200 5.600 5.600"/>',
  book: '<path d="M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2ZM12 6v14"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.7.600 1 1.200 1 2.100h5c0-.9.3-1.500 1-2.100A6 6 0 0 0 12 3Z"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.500 6 .8.800L6 5M3.500 12l.8.800L6 11M3.500 18l.8.800L6 17"/>',
  cal: '<rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17M8 3v4M16 3v4"/>',
  grid: '<rect x="4" y="4" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="2"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="2"/>',
  chart: '<path d="M5 20v-7M12 20V4M19 20v-11"/>', pulse: '<path d="M2.500 12h4l2.500-7 5 14 2.500-7h5"/>',
  run: '<path d="M4 9.500v5M7 7v10M17 7v10M20 9.500v5M7 12h10"/>', flag: '<path d="M5 21V4M5 5c5-3 8 3 14 0v9c-6 3-9-3-14 0"/>',
  bell: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15L6 16.500ZM10 21h4"/>', star: '<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8L12 3.500Z"/>',
  medal: '<circle cx="12" cy="15" r="5.500"/><path d="M8.500 10.500 5.500 3h4L12 8l2.500-5h4l-3 7.500"/>', spark: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
  leaf: '<path d="M5 19C4 10 9 4.500 20 4c.5 11-5 16-12 14M5 20c1-5 4-8 8-10"/>', scale: '<path d="M12 4v16M7 20h10M4.500 7h15M4.500 7 2 13h5L4.500 7ZM19.500 7 17 13h5l-2.500-6Z"/>',
  journey: '<circle cx="5.500" cy="18.500" r="2"/><circle cx="18.500" cy="5.500" r="2"/><path d="M7.500 18.500H16a3.300 3.300 0 0 0 0-6.500H8a3.300 3.300 0 0 1 0-6.500h8.500"/>',
  cycle: '<path d="M19.500 12a7.500 7.500 0 1 1-2.600-5.700M17.500 3v3.800h-3.800"/><circle cx="12" cy="12" r="1.500"/>',
  quote: '<path d="M4 6h16v11h-8l-4 3.500V17H4zM8 10h8M8 13h5"/>', word: '<path d="M4 18 8.500 6 13 18M5.500 14h6M20 11v7"/><circle cx="17.500" cy="14.500" r="2.800"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3M9 21h6"/>',
  money: '<rect x="3" y="6" width="18" height="12.500" rx="3"/><path d="M3 10h18M7 15h3"/>', minus: '<path d="M5 12h14"/>', dice: '<rect x="4.500" y="4.500" width="15" height="15" rx="3"/><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01" stroke-width="2.500"/>',
  edit: '<path d="M4 20h4L19.500 8.500l-4-4L4 16v4Z"/>', dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', share: '<path d="M12 15V3.500M8 7l4-4 4 4M6 11H4.500v9.500h15V11H18"/>',
  note: '<path d="M5 3.500h14v12L14 20.500H5v-17ZM14 20.500v-5h5M8.500 8h7M8.500 12h4"/>', mood: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 14c1.800 2.300 5.200 2.300 7 0M9 9.500h.01M15 9.500h.01"/>',
};
export const icon = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.spark}</svg>`;

/* ---------- Formatação ---------- */
const nf = (v, d) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: d }).format(v);
export const num = (v, d = 0) => (v === null || v === undefined || v === '' || Number.isNaN(+v) ? '–' : nf(+v, d));
export const pct = v => (v === null || v === undefined ? 'sem dados' : Math.round(v * 100) + '%');
export const dur = m => { if (m === null || m === undefined) return 'sem dados'; m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ' ' + String(r).padStart(2, '0') : ''}` : `${r} min`; };
const dt = (s, o) => new Intl.DateTimeFormat('pt-BR', { ...o, timeZone: 'UTC' }).format(new Date(s + 'T00:00:00Z'));
export const fDate = s => (s ? dt(s, { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
export const fShort = s => dt(s, { day: '2-digit', month: '2-digit' });
export const fLong = s => dt(s, { weekday: 'long', day: 'numeric', month: 'long' });
export const fMonth = s => dt(s, { month: 'long', year: 'numeric' });
export const fMon = s => dt(s, { month: 'short' }).replace('.', '');
export const DOW = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
export const DOW3 = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export function fRel(s) {
  const n = diffDays(today(), s);
  return n === 0 ? 'Hoje' : n === -1 ? 'Ontem' : n === 1 ? 'Amanhã' : fDate(s);
}
export const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;

/* ---------- Avisos e janelas ---------- */
const host = () => $$('dialog[open]').pop() || document.body;
export function toast(msg, label, fn, ms) {
  $$('.toast').forEach(t => t.remove());
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span>${label ? `<button>${esc(label)}</button>` : ''}`;
  if (label) $('button', el).onclick = () => { el.remove(); fn(); };
  host().append(el);
  setTimeout(() => el.remove(), ms || (label ? 7000 : 2600));
}
export const fail = e => { console.error(e); toast(e?.name === 'QuotaExceededError' ? 'Sem espaço no aparelho. Faça um backup e remova fotos.' : 'Não foi possível concluir: ' + (e?.message || e), null, null, 6000); };

export function sheet(title, body, { onClose, cls = '' } = {}) {
  const d = document.createElement('dialog');
  d.className = 'sheet ' + cls; d.setAttribute('aria-label', title);
  d.innerHTML = `<header><h2>${esc(title)}</h2><button type="button" class="ib" data-close aria-label="Fechar">${icon('x')}</button></header><div class="sheet-b">${body}</div>`;
  document.body.append(d);
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  d.addEventListener('close', () => { onClose?.(); $$('.toast', d).forEach(t => host().append(t)); d.remove(); }); // o aviso sobrevive à janela que o abriu
  d.showModal();
  return d;
}
export function ask(title, text, yes = 'Confirmar', danger = false) {
  return new Promise(ok => {
    let answer = false;
    const d = sheet(title, `<p class="ask">${esc(text)}</p><div class="row2"><button class="btn ghost" data-close>Cancelar</button><button class="btn ${danger ? 'danger' : ''}" data-yes>${esc(yes)}</button></div>`, { onClose: () => ok(answer) });
    $('[data-yes]', d).onclick = () => { answer = true; d.close(); };
  });
}

/* ---------- Formulários ---------- */
export function parseNum(s) {
  s = String(s ?? '').trim();
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); // 2.000 é dois mil
  return /^-?\d*\.?\d+$/.test(s) ? +s : NaN;
}
const optList = f => (typeof f.options === 'function' ? f.options() : f.options).map(o => (Array.isArray(o) ? o : [o, o]));
function control(f, v, i) {
  const id = 'f' + i, a = `id="${id}" name="${f.k}"`;
  const val = v ?? '';
  switch (f.type) {
    case 'textarea': return `<textarea ${a} rows="${f.rows || 3}" placeholder="${esc(f.ph)}" maxlength="5000">${esc(val)}</textarea>`;
    case 'number': return `<div class="unit"><input ${a} inputmode="${f.int ? 'numeric' : 'decimal'}" autocomplete="off" placeholder="${esc(f.ph)}" value="${esc(val === '' ? '' : String(val).replace('.', ','))}">${f.unit ? `<span>${esc(f.unit)}</span>` : ''}</div>`;
    case 'date': case 'time': return `<input ${a} type="${f.type}" value="${esc(val)}">`;
    case 'select': { const o = optList(f); return `<select ${a}>${f.required && o.some(x => x[0] === val) ? '' : `<option value="">${esc(f.none || 'Escolha')}</option>`}${o.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`; }
    case 'chips': return `<div class="chips" role="radiogroup" aria-label="${esc(f.label)}">${optList(f).map(([k, l]) => `<label class="chip"><input type="radio" name="${f.k}" value="${esc(k)}" ${String(k) === String(val) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
    case 'days': return `<div class="chips days">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="chip"><input type="checkbox" name="${f.k}" value="${d}" ${(v || []).includes(d) ? 'checked' : ''}><span aria-label="${DOW3[d]}">${DOW3[d][0].toUpperCase()}</span></label>`).join('')}</div>`;
    case 'multi': return `<div class="chips" role="group" aria-label="${esc(f.label)}">${optList(f).map(([k, l]) => `<label class="chip"><input type="checkbox" name="${f.k}" value="${esc(k)}" ${(v || []).includes(k) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
    case 'toggle': return `<label class="switch"><input ${a} type="checkbox" ${v ? 'checked' : ''}><i></i><span>${esc(f.text || f.label)}</span></label>`;
    case 'times': return `<div class="times" data-times="${f.k}">${(v?.length ? v : ['']).map(t => timeRow(t)).join('')}</div><button type="button" class="link" data-addtime="${f.k}">+ Outro horário</button>`;
    case 'photos': return `<div class="photos" data-photos="${f.k}"></div><label class="btn ghost file">Adicionar foto<input type="file" accept="image/*" data-pick="${f.k}"></label>`;
    case 'combo': return `<input ${a} list="${id}l" autocomplete="off" placeholder="${esc(f.ph)}" value="${esc(val)}" maxlength="60"><div class="quick">${optList(f).map(([k]) => `<button type="button" data-fill="${id}">${esc(k)}</button>`).join('')}</div>`;
    default: return `<input ${a} type="text" autocomplete="off" placeholder="${esc(f.ph)}" value="${esc(val)}" maxlength="200">`;
  }
}
const timeRow = t => `<div><input type="time" value="${esc(t)}" aria-label="Horário"><button type="button" class="ib" data-deltime aria-label="Remover horário">${icon('x')}</button></div>`;

export function form({ title, fields, values = {}, onSave, onDelete, saveLabel = 'Salvar', intro = '' }) {
  const v0 = { ...values };
  for (const f of fields) if (v0[f.k] === undefined && f.def !== undefined) v0[f.k] = typeof f.def === 'function' ? f.def() : f.def;
  const photos = {}, added = [];
  let saved = false;
  const d = sheet(title, `<form novalidate>${intro}${fields.map((f, i) => (f.type === 'action' ? `<div class="fld" data-f="${i}"><button type="button" class="btn ghost" data-act="${i}">${esc(f.label)}</button><div class="found" aria-live="polite"></div></div>` : f.type === 'head' ? `<h3>${esc(f.label)}</h3>${f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ''}` : `<div class="fld" data-f="${i}">${f.type === 'toggle' ? '' : `<label ${['chips', 'days', 'multi', 'times', 'photos'].includes(f.type) ? '' : `for="f${i}"`}>${esc(f.label)}${f.required ? '' : ' <em>opcional</em>'}</label>`}${control(f, v0[f.k], i)}${f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ''}<p class="err" hidden></p></div>`)).join('')}
    <div class="formbar">${onDelete ? '<button type="button" class="btn danger ghost" data-del>Excluir</button>' : ''}<button class="btn" type="submit">${esc(saveLabel)}</button></div></form>`,
  { onClose: () => { if (!saved) dropPhotos(added).catch(() => {}); } });
  const F = $('form', d);
  const read = () => {
    const out = {};
    for (const f of fields) {
      if (f.type === 'head' || f.type === 'action') continue;
      const el = F.elements[f.k];
      out[f.k] = f.type === 'number' ? parseNum(el.value) : f.type === 'toggle' ? el.checked
        : f.type === 'days' ? $$(`input[name="${f.k}"]:checked`, F).map(x => +x.value)
          : f.type === 'multi' ? $$(`input[name="${f.k}"]:checked`, F).map(x => x.value)
          : f.type === 'chips' ? ($(`input[name="${f.k}"]:checked`, F)?.value ?? null)
            : f.type === 'times' ? [...new Set($$(`[data-times="${f.k}"] input`, F).map(x => x.value).filter(Boolean))].sort()
              : f.type === 'photos' ? photos[f.k] : (el.value.trim() || null);
    }
    return out;
  };
  const sync = () => { const v = read(); fields.forEach((f, i) => { if (f.show) $(`[data-f="${i}"]`, F).hidden = !f.show(v); }); };
  const drawPhotos = async k => {
    const box = $(`[data-photos="${k}"]`, F);
    const list = await Promise.all(photos[k].map(getPhoto));
    box.innerHTML = list.filter(Boolean).map(p => `<figure><img src="${esc(p.data)}" alt="Foto da avaliação"><button type="button" class="ib" data-unphoto="${esc(p.id)}" aria-label="Remover foto">${icon('x')}</button></figure>`).join('');
  };
  for (const f of fields) if (f.type === 'photos') { photos[f.k] = [...(v0[f.k] || [])]; drawPhotos(f.k); }
  F.addEventListener('input', sync);
  F.addEventListener('change', async e => {
    const k = e.target.dataset?.pick;
    if (k && e.target.files[0]) {
      try { const id = await addPhoto(await shrink(e.target.files[0])); added.push(id); photos[k].push(id); await drawPhotos(k); } catch (x) { fail(x); }
      e.target.value = '';
    }
    sync();
  });
  F.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.addtime) $(`[data-times="${b.dataset.addtime}"]`, F).insertAdjacentHTML('beforeend', timeRow(''));
    if ('deltime' in b.dataset) b.parentElement.remove();
    if (b.dataset.set) { F.elements[b.dataset.set].value = b.dataset.v; sync(); }
    if (b.dataset.act) act(fields[b.dataset.act], b);
    if (b.dataset.fill) { $('#' + b.dataset.fill, F).value = b.textContent; sync(); }
    if (b.dataset.unphoto) for (const k in photos) { photos[k] = photos[k].filter(x => x !== b.dataset.unphoto); drawPhotos(k); }
  });
  // Botão que consulta algo e preenche outros campos (tradução, dicionário).
  const act = async (f, b) => {
    const box = b.nextElementSibling; b.disabled = true; b.textContent = f.wait || 'Buscando…'; box.innerHTML = '';
    try { await f.run({ v: read(), set: (k, x) => { if (d.isConnected) F.elements[k].value = x; }, out: h => { box.innerHTML = h; } }); } catch (x) { box.innerHTML = `<p class="err">${esc(x.message)}</p>`; }
    b.disabled = false; b.textContent = f.label;
  };
  let busy = false;
  F.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    const v = read(); let bad = null;
    fields.forEach((f, i) => {
      if (f.type === 'head' || f.type === 'action') return;
      const box = $(`[data-f="${i}"]`, F), err = $('.err', box), hid = f.show && !f.show(v);
      let m = '';
      if (hid) v[f.k] = null;
      else if (f.type === 'number' && Number.isNaN(v[f.k])) m = 'Digite só números.';
      else if (f.required && (v[f.k] === null || v[f.k] === '' || (Array.isArray(v[f.k]) && !v[f.k].length))) m = 'Preencha este campo.';
      else if (f.type === 'number' && v[f.k] !== null && (v[f.k] < (f.min ?? 0) || v[f.k] > (f.max ?? 1e6))) m = `Use um valor entre ${num(f.min ?? 0, 2)} e ${num(f.max ?? 1e6, 2)}.`;
      else if (f.int && v[f.k] !== null && !Number.isInteger(v[f.k])) m = 'Use um número inteiro.';
      else if (f.check) m = f.check(v[f.k], v) || '';
      err.textContent = m; err.hidden = !m;
      if (m && !bad) bad = box;
    });
    if (bad) { bad.scrollIntoView({ block: 'center' }); $('input,select,textarea', bad)?.focus(); return; }
    busy = true;
    try {
      if ((await onSave(v)) === false) { busy = false; return; }
      saved = true;
      const gone = fields.filter(f => f.type === 'photos').flatMap(f => [...(v0[f.k] || []), ...added].filter(id => !photos[f.k].includes(id)));
      await dropPhotos(gone);
      d.close();
    } catch (x) { busy = false; fail(x); }
  });
  if (onDelete) $('[data-del]', d).onclick = async () => { if (await onDelete()) { saved = true; d.close(); } };
  sync();
  return d;
}
// Reduz a foto (lado maior de 1280 px) e, ao redesenhar, elimina a localização gravada no arquivo original.
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url;
    await img.decode().catch(() => { throw new Error('formato de foto não reconhecido'); });
    const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Gráficos: tocar numa coluna mostra o valor ---------- */
// data: [{label, value|null, tip}] ; null = sem dados (marca vazada), 0 = registrado como zero.
export function bars(data, { goal, max, fmt = v => num(v), title = '', every, hi } = {}) {
  const vals = data.map(d => d.value).filter(v => v !== null);
  if (!vals.length) return `<p class="nodata">${title ? esc(title) + ': ' : ''}sem dados neste período.</p>`;
  const top = max || Math.max(...vals, goal || 0) || 1;
  const step = every || (data.length > 14 ? 5 : 1);
  const last = data.map(d => d.value !== null).lastIndexOf(true), sel = hi ?? last;
  return `<figure class="chart" aria-label="${esc(title)}"><figcaption><span>${esc(title)}</span><b data-read>${esc(data[sel].tip || data[sel].label)}: ${data[sel].value === null ? 'sem dados' : esc(fmt(data[sel].value))}</b></figcaption>
  <div class="plot">${goal ? `<i class="goal" style="bottom:${(Math.min(1, goal / top) * 100).toFixed(1)}%"></i>` : ''}
  ${data.map((d, i) => { const t = `${d.tip || d.label}: ${d.value === null ? 'sem dados' : fmt(d.value)}`; return `<button type="button" class="col ${i === sel ? 'sel' : ''}" data-bar="${esc(t)}" aria-label="${esc(t)}">${d.value === null ? '<i class="nd"></i>' : `<i class="bar" style="height:${Math.max(1.5, (d.value / top) * 100).toFixed(1)}%"></i>`}</button>`; }).join('')}</div>
  <div class="xax">${data.map((d, i) => `<span>${i % step === 0 ? esc(d.label) : ''}</span>`).join('')}</div>${goal ? `<p class="key"><i></i>meta: ${esc(fmt(goal))}</p>` : ''}</figure>`;
}
// Linha para valores que não partem do zero (peso, medidas, carga). A escala vai do menor ao maior valor mostrado.
export function line(points, { fmt = v => num(v), title = '' } = {}) {
  const data = points.slice(-20), v = data.map(d => d.value), lo = Math.min(...v), hi = Math.max(...v), n = data.length, last = n - 1;
  const y = x => (hi === lo ? 50 : 8 + (x - lo) / (hi - lo) * 84), x = i => (i + 0.5) / n * 100, step = Math.ceil(n / 6);
  return `<figure class="chart" aria-label="${esc(title)}"><figcaption><span>${esc(title)}</span><b data-read>${esc(data[last].tip)}: ${esc(fmt(v[last]))}</b></figcaption>
  <div class="plot line"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${v.map((d, i) => `${x(i).toFixed(2)},${(100 - y(d)).toFixed(2)}`).join(' ')}"/></svg>
  ${data.map((d, i) => { const t = `${d.tip}: ${fmt(d.value)}`; return `<button type="button" class="col ${i === last ? 'sel' : ''}" data-bar="${esc(t)}" aria-label="${esc(t)}"><i class="dot" style="bottom:${y(d.value).toFixed(1)}%"></i></button>`; }).join('')}</div>
  <div class="xax">${data.map((d, i) => `<span>${(last - i) % step === 0 ? esc(d.label) : ''}</span>`).join('')}</div>${hi > lo ? `<p class="key">de ${esc(fmt(lo))} a ${esc(fmt(hi))}</p>` : ''}</figure>`;
}
// Faixas de sono: cada coluna vai da hora de dormir à de acordar, numa escala que começa às 18h.
export function sleepBands(data) {
  const pos = t => (t - 1080 + 1440) % 1440, have = data.filter(d => d.bed !== null);
  if (!have.length) return '';
  const lo = Math.min(...have.map(d => pos(d.bed))), hi = Math.max(...have.map(d => pos(d.bed) + d.len)), span = hi - lo || 1;
  const l = data.lastIndexOf(have[have.length - 1]);
  return `<figure class="chart" aria-label="Horários de sono"><figcaption><span>Horários: dormiu em cima, acordou embaixo</span><b data-read>${esc(data[l].tip)}</b></figcaption><div class="plot">${data.map((d, i) => `<button type="button" class="col ${i === l ? 'sel' : ''}" data-bar="${esc(d.tip)}" aria-label="${esc(d.tip)}">${d.bed === null ? '<i class="nd"></i>' : `<i class="bar float" style="top:${((pos(d.bed) - lo) / span * 100).toFixed(1)}%;height:${(d.len / span * 100).toFixed(1)}%"></i>`}</button>`).join('')}</div><div class="xax">${data.map((d, i) => `<span>${i % (data.length > 14 ? 5 : 1) === 0 ? esc(d.label) : ''}</span>`).join('')}</div></figure>`;
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-bar]'); if (!c) return;
  const f = c.closest('.chart'); $$('.col.sel', f).forEach(x => x.classList.remove('sel')); c.classList.add('sel'); $('[data-read]', f).textContent = c.dataset.bar;
});
export const meter = (v, label = '') => `<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((v || 0) * 100)}" aria-label="${esc(label)}"><i style="width:${(Math.min(1, v || 0) * 100).toFixed(1)}%"></i></div>`;
export function ring(v, big, small) {
  const c = 2 * Math.PI * 52;
  return `<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="on" cx="60" cy="60" r="52" style="stroke-dasharray:${c};stroke-dashoffset:${c * (1 - Math.min(1, v || 0))}" ${v ? '' : 'opacity="0"'}/></svg><div><b>${big}</b><span>${small}</span></div></div>`;
}
export const level = r => (r === null ? 'none' : r >= 0.9 ? 4 : r >= 0.65 ? 3 : r >= 0.35 ? 2 : r > 0 ? 1 : 0);
export function heatMonth(first, last, cell) {
  let h = `<div class="heat"><div class="dows">${[1, 2, 3, 4, 5, 6, 0].map(d => `<span>${DOW[d]}</span>`).join('')}</div><div class="cells">${'<i></i>'.repeat((dow(first) + 6) % 7)}`;
  for (let d = first; d <= last; d = addDays(d, 1)) { const c = cell(d); h += `<button type="button" class="l${c.level} ${c.partial ? 'part' : ''} ${d === today() ? 'now' : ''}" data-a="heat:${d}" aria-label="${esc(fDate(d) + ': ' + c.text)}" ${c.off ? 'disabled' : ''}>${+d.slice(8)}</button>`; }
  return h + '</div><div class="legend"><span><i class="lnone"></i>sem dados</span><span><i class="l0"></i>0%</span><span><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>até 100%</span></div></div>';
}
