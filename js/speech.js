// Oratória: trilha de 8 semanas, treinos avulsos, gravador e saúde da voz. Trazida do app Comunicação e Oratória.
import * as C from './calc.js';
import { D, saveMany, saveSettings } from './db.js';
import { $, esc, icon, today, num, fDate, fShort, plural, toast, fail, sheet, ask, meter } from './ui.js';
import { S, page, card, seg, segv, btn, stat, render, go, markLinked } from './app.js';
import { SOURCES, BOOKS, MODULES, EX, WEEKS, CARE, SIGNS, COMPARE_TEXT } from './speech-content.js';

/* ================= DADOS ================= */
// Um registro por dia: n = exercícios feitos, done = sessões da trilha, reads = leituras cronometradas, counts = contagens num fôlego.
const dayRec = d => C.on(D, 'speechDays', d)[0];
let queue = Promise.resolve();
const change = f => { const p = queue.then(() => { const d = today(), r = { n: 0, done: [], reads: [], counts: [], ex: {}, ...structuredClone(dayRec(d) || {}), date: d }; f(r); return saveMany('speechDays', [r], true); }); queue = p.catch(() => {}); return p; };
const sorted = () => [...D.speechDays].sort((a, b) => a.date.localeCompare(b.date));
const doneMap = () => new Map(sorted().flatMap(r => (r.done || []).map(k => [k, r.date])));
const reads = () => sorted().flatMap(r => (r.reads || []).filter(x => EX.t1.items[x.t]).map(x => ({ ...x, d: r.date })));
const counts = () => sorted().flatMap(r => r.counts || []);
const times = id => C.sum(D.speechDays.map(r => r.ex?.[id] || 0));
const sessions = WEEKS.flatMap((w, i) => w.p.map((p, j) => ({ key: `${i + 1}-${j + 1}`, w: i, j, ex: p })));
const next = done => sessions.find(s => !done.has(s.key));
const minutes = ex => Math.ceil(ex.reduce((t, e) => t + EX[e].s, 0) / 60);
const words = t => t.trim().split(/\s+/).length;
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const srcLinks = ids => ids.map(i => `<a href="${SOURCES[i].u}" target="_blank" rel="noopener">${SOURCES[i].n}</a>`).join(', ');
const marked = t => esc(t).replace(/\*(.+?)\*/g, '<mark>$1</mark>').replace(/\s*\/\/\s*/g, ' <i class="p2" role="img" aria-label="pausa longa"></i> ').replace(/(\s)\/(\s)/g, '$1<i class="p1" role="img" aria-label="pausa curta"></i>$2');
const link = (r, b, s, before = '') => `<li class="row">${before}<button class="grow" data-a="go:${r}"><b>${b}</b><span>${s}</span></button>${icon('right', 'dim')}</li>`;

/* ================= ABAS ================= */
const altered = () => { const a = D.settings.speech?.altered; return a && a <= today() ? C.diffDays(a, today()) : null; };
function voiceWarning() {
  const n = altered(); if (n === null) return '';
  return `<button class="notice" data-a="seg:fala~voz">${icon('bell')}<span>${n > 15 ? `<b>Procure avaliação da voz</b>Sua voz está alterada há ${n} dias. Depois de 15 dias, a orientação é consultar um fonoaudiólogo especialista em voz e um médico otorrinolaringologista. Deixe os treinos para depois da consulta.` : `<b>Poupe a voz por enquanto</b>Você marcou a voz como alterada ${n ? `há ${plural(n, 'dia', 'dias')}` : 'hoje'}. Descanse e volte ao treino quando ela melhorar.`}</span></button>`;
}
function trilha() {
  const done = doneMap(), nx = next(done), n = done.size;
  const wave = sessions.map((s, i) => `<i class="${done.has(s.key) ? 'on' : s === nx ? 'next' : ''}" style="height:${Math.round(22 + 70 * Math.abs(Math.sin(i * 1.9) * 0.6 + Math.sin(i * 0.43) * 0.4))}%"></i>`).join('');
  return `${voiceWarning()}${card(nx ? `Semana ${nx.w + 1}, sessão ${nx.j + 1}: ${WEEKS[nx.w].n}` : 'Você completou as 40 sessões', `<div class="wave" role="img" aria-label="${n} de 40 sessões feitas">${wave}</div>${nx ? `<p>${nx.ex.map(e => EX[e].n).join(', ')}. Cerca de ${minutes(nx.ex)} minutos.</p>${btn(n ? 'Continuar a trilha' : 'Começar a trilha', `go:fala/${nx.key}.0`, 'wide')}` : `<p>Repita as semanas de que mais gostou ou escolha um treino avulso.</p>${btn('Escolher um treino', 'seg:fala~treinos', 'wide')}`}`)}
  ${card('Trilha de 8 semanas', `<div>${WEEKS.map((w, i) => { const l = sessions.filter(s => s.w === i), d = l.filter(s => done.has(s.key)).length; return `<details ${i === nx?.w ? 'open' : ''}><summary><span><b>Semana ${i + 1}: ${w.n}</b><small>${w.d} ${d} de 5.</small></span></summary><ul class="list">${l.map(s => link(`fala/${s.key}.0`, `Sessão ${s.j + 1}`, s.ex.map(e => EX[e].n).join(', '), `<i class="mark ${done.has(s.key) ? 'on' : ''}" role="img" aria-label="${done.has(s.key) ? 'feita' : 'a fazer'}">${icon('check')}</i>`)).join('')}</ul></details>`; }).join('')}</div><p class="hint">Cinco sessões curtas por semana, no seu ritmo. Se a voz cansar ou doer, pare.</p>`)}
  <button class="link" data-a="oldspeech">Trazer dados do app Oratória</button>`;
}
const treinosFala = () => MODULES.map(m => card(m.n, `<p class="sub">${m.d}</p><ul class="list">${m.ex.map(e => link('fala/' + e, EX[e].n, EX[e].why)).join('')}</ul>`)).join('') + btn('Fontes e livros', 'go:fala/fontes', 'ghost wide');
function progresso() {
  const r = reads(), a3 = r.slice(-3), c = counts(), days = D.speechDays.filter(x => x.n > 0).length;
  return `${card('', `<div class="stats">${stat(num(doneMap().size), 'de 40 sessões')}${stat(num(days), days === 1 ? 'dia de treino' : 'dias de treino')}${c.length ? stat(num(Math.max(...c)), 'maior contagem em um fôlego') : ''}${r.length ? stat(num(Math.round(C.avg(a3.map(x => x.ppm)))), r.length > 1 ? 'palavras por minuto, média das últimas leituras' : 'palavras por minuto na primeira leitura') : ''}</div>`)}
  ${card('Antes e agora', `<p>Grave este texto hoje e de novo daqui a algumas semanas. Depois ouça as duas gravações em seguida.</p><p class="read">${COMPARE_TEXT}</p><div id="takes"><p class="hint">Procurando gravações…</p></div><p class="hint">As gravações ficam só neste aparelho e não entram na cópia de segurança.</p>`)}
  ${card('Leituras cronometradas', `${r.length ? `<ul class="plainlist">${r.slice(-10).reverse().map(x => `<li><span>${fShort(x.d)} · ${EX.t1.items[x.t][0]}</span><b>${num(x.ppm)}</b></li>`).join('')}</ul><p class="hint">Palavras por minuto.${r.length > 1 ? ` Na primeira leitura foram ${r[0].ppm}. Mais rápido não é melhor: busque um ritmo em que todas as palavras saiam claras.` : ''}</p>` : '<p>Nenhuma leitura ainda. Faça a primeira para ter com o que comparar.</p>'}${btn('Fazer uma leitura', 'go:fala/t1', 'wide')}`)}`;
}
function voz() {
  const n = altered();
  return `${n === null ? '' : voiceWarning().replace('data-a="seg:fala~voz"', '')}${card('Como está a sua voz?', n === null ? `<p>Se ela estiver rouca, fraca ou cansada, registre. O app conta os dias e avisa quando passar de 15.</p>${btn('Minha voz está alterada', 'voicebad', 'ghost wide')}` : `<div class="fld"><label for="vs">Alterada desde</label><input type="date" id="vs" data-voice max="${today()}" value="${esc(D.settings.speech.altered)}"></div>${btn('Minha voz voltou ao normal', 'voiceok', 'wide')}`)}
  ${card('Quando procurar ajuda', `<p>Alteração na voz por mais de 15 dias pede avaliação de um fonoaudiólogo especialista em voz e de um médico otorrinolaringologista. Observe:</p><ul class="tips">${SIGNS.map(s => `<li>${s}</li>`).join('')}</ul><p class="hint">Este é um treino de comunicação e não substitui tratamento. Se já tem um problema de voz, converse com o fonoaudiólogo antes de fazer os exercícios.</p>`)}
  ${card('Cuidados de todo dia', `<ul class="tips">${CARE.map(c => `<li><b>${c[0]}</b><br><span class="sub">${c[1]}</span></li>`).join('')}</ul><p class="hint">Referência: ${srcLinks(['sb'])}</p>`)}`;
}
function oratoria() {
  stopAll();
  const m = segv('fala', 'trilha'); if (m === 'progresso') setTimeout(takes);
  return page('Oratória', '', seg('fala', [['trilha', 'Trilha'], ['treinos', 'Treinos'], ['progresso', 'Progresso'], ['voz', 'Voz']]) + { trilha, treinos: treinosFala, progresso, voz }[m](), 'areas');
}

/* ================= EXERCÍCIO ================= */
// O endereço diz o que abrir: fala/d4 é um treino avulso; fala/2-1.0 é o primeiro exercício da semana 2, sessão 1.
function where(a = '') {
  const [k, p] = a.split('.'), s = sessions.find(x => x.key === k);
  if (s) return p === 'fim' ? { s, end: true } : s.ex[+p] ? { s, pos: +p, id: s.ex[+p] } : {};
  return Object.hasOwn(EX, a) ? { id: a } : {};
}
const here = () => where(location.hash.split('/')[2]);
let item = {}, stressAt = 0, run = null, rec = null, cleanup = [];
function stopAll() { cleanup.splice(0).forEach(f => f()); run = null; }
// O item muda conforme a quantidade de vezes que o exercício foi feito, para variar as frases.
const pick = id => item[id] ?? times(id) % (EX[id].items?.length || 1);
function stressHtml(id) {
  const [f, v] = EX[id].items[pick(id)], [w, m] = v[stressAt % v.length];
  return `<p class="say">${f.split(' ').map((x, i) => (i === w ? `<mark>${x}</mark>` : x)).join(' ')}</p><p>Sentido: ${m}</p>`;
}
const best = () => { const c = counts(); return c.length ? `Sua maior contagem é ${Math.max(...c)}.` : 'Um número por segundo.'; };
function fala(a) {
  stopAll();
  if (a === 'fontes') return page('Fontes e livros', '', `<p class="hint">Os exercícios e os textos foram escritos com base nas técnicas destas fontes. Alguns trava-línguas são da tradição popular.</p>${Object.values(SOURCES).map(s => card(s.n, `<p><a href="${s.u}" target="_blank" rel="noopener">${s.t}</a></p><p class="hint">${s.d}</p>`)).join('')}${card('Livros para aprofundar', `<p class="hint">São sugestões de leitura. O conteúdo deles não foi usado aqui.</p><ul class="plainlist">${BOOKS.map(b => `<li><span><a href="${b[2]}" target="_blank" rel="noopener">${b[0]}</a><br><small>${b[1]}</small></span></li>`).join('')}</ul>`)}`, 'oratoria');
  const { s, pos, end, id } = where(a);
  if (end) { const done = doneMap(), nx = next(done); return page('Sessão concluída', `${plural(done.size, 'sessão feita', 'sessões feitas')} de 40`, `${card('Como ficou a voz?', `<p>Ela deve sair do treino igual ou melhor. Se ficou rouca, cansada ou dolorida, descanse e registre.</p>${btn('Registrar voz alterada', 'voicebad', 'ghost wide')}`)}${nx ? `<p class="hint">A próxima é a semana ${nx.w + 1}, sessão ${nx.j + 1}. Espace os treinos: blocos curtos em horários diferentes cansam menos.</p>` : ''}${btn('Voltar à trilha', 'go:oratoria', 'wide')}${btn('Ir para Hoje', 'go:hoje', 'ghost wide')}`, 'oratoria'); }
  if (!id) return oratoria();
  const e = EX[id], it = e.items?.[pick(id)], text = e.k === 'read' || e.k === 'perform';
  const more = e.items ? btn(`Trocar ${text ? 'texto' : id === 'c3' || id[0] === 'x' ? 'tema' : 'frase'}`, 'spother', 'ghost wide') : '';
  const bar = '<div class="meter"><i id="spf" style="width:0"></i></div>', timer = card('', `<p class="clock" id="spc">${clock(e.s)}</p>${bar}${btn('Iniciar tempo', 'sptimer', 'wide spgo')}`), lbl = `<p class="hint">${e.label || ''}</p>`;
  const body = e.k === 'breath' ? card('', `<div class="breath"><div id="spb"><span id="spp">Pronto</span></div></div>${bar}${btn('Iniciar respiração', 'sptimer', 'wide spgo')}`)
    : e.k === 'count' ? card('', `<p class="clock" id="spc">0</p><p class="hint center" id="spm" role="status">${best()}</p>${btn('Começar a contar', 'spcount', 'wide spgo')}`)
    : e.k === 'read' ? card(it[0], `<p class="read">${it[1]}</p><p class="hint">${words(it[1])} palavras</p>${btn('Começar a ler', 'spread', 'wide spgo')}<div id="spm" role="status"></div>${more}`)
    : e.k === 'perform' ? card(it[0], `<p class="read">${marked(it[1])}</p><p class="hint"><i class="p1"></i> pausa curta &nbsp; <i class="p2"></i> pausa longa &nbsp; <mark>destaque</mark></p>${more}`) + timer
    : e.k === 'split' ? card('', `${lbl}<p class="say">${it[0]}</p><div id="spa" hidden><p class="hint">Um jeito possível</p><p class="read">${it[1]}</p></div>${btn('Ver um jeito possível', 'spreveal', 'ghost wide')}${more}`) + timer
    : e.k === 'stress' ? card('', `${lbl}<div id="sps" role="status">${stressHtml(id)}</div>${btn('Próximo destaque', 'spstress', 'ghost wide')}${more}`) + timer
    : (it ? card('', `${lbl}<p class="say">${e.marks ? marked(it) : it}</p>${more}`) : '') + timer;
  return page(e.n, s ? `Semana ${s.w + 1}, sessão ${s.j + 1}: exercício ${pos + 1} de ${s.ex.length}` : MODULES.find(m => m.ex.includes(id)).n, `${s && !pos ? voiceWarning() : ''}${card('Como fazer', `<ol class="steps">${e.steps.map(x => `<li>${x}</li>`).join('')}</ol>`)}${body}
  ${e.rec ? card('Ouvir a própria voz', `<p class="hint">A gravação some ao sair desta tela e não vai para a internet.</p>${btn('Gravar', 'sprec:temp', 'ghost wide')}<div id="spt"></div>`) : ''}
  <p class="hint">${e.why} Referência: ${srcLinks(e.src)}</p>${btn(s ? (pos === s.ex.length - 1 ? 'Terminar a sessão' : 'Concluir e seguir') : 'Marcar como feito', 'spdone', 'wide')}`, 'oratoria');
}

/* ================= CRONÔMETROS ================= */
function ticker(fn, ms = 100) {
  let off = false, lock; const t = setInterval(fn, ms);
  navigator.wakeLock?.request('screen').then(l => { lock = l; if (off) l.release(); }).catch(() => {});
  const stop = () => { if (off) return; off = true; clearInterval(t); lock?.release().catch(() => {}); };
  cleanup.push(stop); return { stop, t0: Date.now() };
}
const endRun = () => { run?.stop(); run = null; };
const goBtn = t => { const b = $('.spgo'); if (b) b.textContent = t; };
function timer() {
  const { id } = here(), total = EX[id].s, breath = EX[id].k === 'breath', label = breath ? 'respiração' : 'tempo';
  const rest = () => { if (breath) { $('#spp').textContent = 'Pronto'; $('#spb').style.transform = ''; } };
  if (run) { endRun(); goBtn('Iniciar ' + label); $('#spf').style.width = 0; rest(); if (!breath) $('#spc').textContent = clock(total); return; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  goBtn('Parar');
  run = ticker(() => {
    if (!run || !$('#spf')) return;
    const el = (Date.now() - run.t0) / 1000; $('#spf').style.width = Math.min(100, el / total * 100) + '%';
    if (breath) { const c = el % 10, inn = c < 4, f = inn ? c / 4 : 1 - (c - 4) / 6; $('#spp').textContent = inn ? 'Puxe o ar' : 'Solte o ar'; if (!still) $('#spb').style.transform = `scale(${0.55 + 0.45 * (1 - Math.cos(Math.PI * f)) / 2})`; }
    else $('#spc').textContent = clock(Math.max(0, Math.ceil(total - el)));
    if (el >= total) { endRun(); goBtn('Repetir ' + label); rest(); toast('Tempo concluído'); }
  });
}
async function count() {
  if (run) {
    const n = Math.min(300, Math.floor((Date.now() - run.t0) / 1000)), old = Math.max(0, ...counts()); endRun(); goBtn('Contar de novo'); if (!n) return;
    $('#spm').textContent = `Você chegou a ${n}. ${old && n > old ? 'É a sua maior contagem.' : old ? `Sua maior contagem é ${old}.` : 'Esta é a sua referência.'}`;
    return change(r => r.counts.push(n));
  }
  goBtn('Acabou o ar'); $('#spc').textContent = 0; $('#spm').textContent = 'Conte em voz alta, sem forçar.';
  run = ticker(() => { if (run && $('#spc')) $('#spc').textContent = Math.min(300, Math.floor((Date.now() - run.t0) / 1000)); });
}
async function read() {
  const t = pick('t1');
  if (!run) { goBtn('Terminei de ler'); $('#spm').innerHTML = ''; run = ticker(() => {}, 1000); return; }
  const sec = (Date.now() - run.t0) / 1000, ppm = Math.round(words(EX.t1.items[t][1]) / sec * 60), old = reads(); endRun(); goBtn('Ler de novo');
  if (ppm > 400 || ppm < 30) { $('#spm').innerHTML = '<p>O tempo não combina com a leitura do texto inteiro. Não guardei este resultado.</p>'; return; }
  $('#spm').innerHTML = `<p class="clock">${ppm}</p><p class="center">palavras por minuto, em ${clock(Math.round(sec))}</p><p class="hint">${old.length ? `Na leitura anterior foram ${old.at(-1).ppm}. Na primeira, ${old[0].ppm}.` : 'Esta é a sua referência para as próximas leituras.'}</p>`;
  return change(r => r.reads.push({ t, ppm }));
}
async function finish() {
  const { s, pos, id } = here(), last = s && pos === s.ex.length - 1;
  await change(r => { r.n++; r.ex[id] = (r.ex[id] || 0) + 1; if (last && !doneMap().has(s.key)) r.done.push(s.key); });
  const h = !s || last ? await markLinked('oratoria', today()) : '';
  if (!s || h) toast(h ? `Treino registrado e “${h}” concluído` : 'Treino registrado');
  if (!s) { S.seg.fala = 'treinos'; go('oratoria'); } else go(`fala/${s.key}.${last ? 'fim' : pos + 1}`);
}

/* ================= GRAVAÇÃO: o áudio nunca sai do aparelho ================= */
const store = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open('meu-ritmo-voz', 1); o.onupgradeneeded = () => o.result.createObjectStore('takes'); o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction('takes', mode), q = fn(t.objectStore('takes')); t.oncomplete = () => { ok(q.result); o.result.close(); }; t.onerror = t.onabort = () => { no(t.error); o.result.close(); }; }; });
const player = (blob, label) => { const u = URL.createObjectURL(blob); cleanup.push(() => URL.revokeObjectURL(u)); return `<audio controls src="${u}" aria-label="${label}"></audio>`; };
async function record(to) {
  if (rec) { if (rec.state === 'recording') rec.stop(); return; }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Este navegador não permite gravar.');
  const b = $(`[data-a="sprec:${to}"]`), label = b.textContent; let stream, off = false; b.disabled = true;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { b.disabled = false; return toast('Sem acesso ao microfone. Libere a permissão nos ajustes do aparelho.', null, null, 5000); }
  const free = () => stream.getTracks().forEach(t => t.stop());
  if (!b.isConnected) return free();
  const r = new MediaRecorder(stream), parts = [], t0 = Date.now(); rec = r; b.disabled = false; b.textContent = 'Parar gravação'; b.classList.add('on');
  r.ondataavailable = e => e.data.size && parts.push(e.data);
  const limit = setTimeout(() => r.state === 'recording' && r.stop(), 180000);
  r.onstop = async () => {
    clearTimeout(limit); free(); rec = null; if (off) return;
    b.textContent = to === 'temp' ? 'Gravar de novo' : label; b.classList.remove('on');
    const blob = new Blob(parts, { type: r.mimeType || 'audio/mp4' }); if (!blob.size || Date.now() - t0 < 500) return toast('Gravação curta demais. Tente de novo.');
    if (to === 'temp') { $('#spt').innerHTML = player(blob, 'Sua gravação'); return; }
    try { const buf = await blob.arrayBuffer(); await store('readwrite', s => s.put({ d: today(), type: blob.type, buf }, to)); toast('Gravação guardada neste aparelho'); } catch (e) { fail(e); }
    takes();
  };
  cleanup.push(() => { off = true; if (r.state === 'recording') r.stop(); }); r.start();
}
async function takes() {
  let a, b; try { a = await store('readonly', s => s.get('first')); b = await store('readonly', s => s.get('last')); } catch { /* sem gravações guardadas */ }
  const box = $('#takes'); if (!box) return;
  const show = (x, t) => (x ? `<p class="lbl">${t}, ${fDate(x.d)}</p>${player(new Blob([x.buf], { type: x.type }), t)}` : '');
  box.innerHTML = `${show(a, 'Antes')}${show(b, 'Agora')}${btn(!a ? 'Gravar a primeira' : b ? 'Regravar “Agora”' : 'Gravar como estou agora', 'sprec:' + (a ? 'last' : 'first'), 'ghost wide')}${a ? '<button class="link" data-a="spwipe">Apagar gravações</button>' : ''}`;
}
export const wipeTakes = () => store('readwrite', s => s.clear()).catch(() => {});

/* ================= DADOS DO APP ORATÓRIA ================= */
// Junta por dia, sem duplicar: importar de novo a mesma cópia não muda nada.
async function importSpeech(x) {
  const DAY = /^\d{4}-\d\d-\d\d$/, int = (n, max) => Number.isInteger(n) && n > 0 && n <= max;
  if (!x || x.v !== 1 || typeof x.done !== 'object') throw new Error('Este arquivo não é uma cópia do app Oratória.');
  const map = new Map(), at = d => { if (!map.has(d)) map.set(d, { n: 0, done: [], reads: [], counts: [], ex: {}, ...structuredClone(dayRec(d) || {}), date: d }); return map.get(d); }, done = doneMap(), days = new Set(D.speechDays.map(r => r.date)), had = done.size;
  for (const [d, n] of Object.entries(x.days || {})) if (DAY.test(d) && int(n, 9999)) { const r = at(d); r.n = Math.max(r.n, n); }
  for (const [k, d] of Object.entries(x.done || {})) if (sessions.some(s => s.key === k) && DAY.test(d) && !done.has(k)) { const r = at(d); r.done.push(k); r.n = Math.max(r.n, 1); done.set(k, d); }
  for (const r of Array.isArray(x.reads) ? x.reads : []) if (r && DAY.test(r.d) && EX.t1.items[r.t] && int(r.ppm, 400)) { const y = at(r.d); if (!y.reads.some(z => z.t === r.t && z.ppm === r.ppm)) y.reads.push({ t: r.t, ppm: r.ppm }); }
  for (const r of Array.isArray(x.counts) ? x.counts : []) if (r && DAY.test(r.d) && int(r.n, 300)) { const y = at(r.d); if (!y.counts.includes(r.n)) y.counts.push(r.n); }
  if (map.size) await saveMany('speechDays', [...map.values()], true);
  await saveSettings({ speech: { ...D.settings.speech, altered: D.settings.speech?.altered || (DAY.test(x.altered || '') ? x.altered : null) } });
  toast(`Trazidos ${plural([...map.keys()].filter(d => !days.has(d)).length, 'dia de treino', 'dias de treino')} e ${plural(done.size - had, 'sessão', 'sessões')}`, null, null, 5000);
}
function oldSpeech() {
  let near = null; try { near = JSON.parse(localStorage.getItem('oratoria-v1')); } catch { /* sem dados legíveis */ }
  const d = sheet('Trazer dados do app Oratória', `${near ? '<p>Encontrei registros do app Oratória neste navegador.</p><button class="btn wide" data-here>Trazer agora</button>' : ''}<p>No app Oratória, abra <b>Progresso</b> e toque em <b>Baixar cópia</b>. Depois escolha aqui o arquivo que ele gerou.</p><label class="btn ${near ? 'ghost' : ''} wide file">Escolher o arquivo<input type="file" accept=".json,application/json" data-file></label><p class="hint">Nada é apagado, e o app antigo continua como está. As gravações de voz não vêm no arquivo.</p>`);
  const load = async get => { try { let x; try { x = await get(); } catch { throw new Error('O arquivo não é uma cópia válida.'); } await importSpeech(x); d.close(); } catch (e) { fail(e); } };
  if (near) $('[data-here]', d).onclick = () => load(() => near);
  $('[data-file]', d).onchange = e => { const f = e.target.files[0]; if (f) load(async () => JSON.parse(await f.text())); e.target.value = ''; };
}

/* ================= AÇÕES ================= */
const setVoice = altered => saveSettings({ speech: { ...D.settings.speech, altered } });
export const speechArea = () => { const n = doneMap().size; return n ? `${n} de 40 sessões` : 'trilha de 8 semanas'; };
export const speechShort = d => { const r = dayRec(d), nx = next(doneMap()); return r?.n ? plural(r.n, 'exercício feito', 'exercícios feitos') : nx ? `semana ${nx.w + 1}, sessão ${nx.j + 1}` : 'treino livre'; };
export const SPEECH_SCREENS = { oratoria, fala };
export const SPEECH_ACTIONS = {
  sptimer: timer, spcount: count, spread: read, spdone: finish, sprec: record, oldspeech: oldSpeech,
  spother: () => { const { id } = here(); item[id] = (pick(id) + 1) % EX[id].items.length; stressAt = 0; render(); },
  spstress: () => { stressAt++; $('#sps').innerHTML = stressHtml(here().id); },
  spreveal: () => { const a = $('#spa'); a.hidden = !a.hidden; $('[data-a=spreveal]').textContent = a.hidden ? 'Ver um jeito possível' : 'Esconder'; },
  spwipe: async () => { if (await ask('Apagar as duas gravações?', 'Não dá para desfazer.', 'Apagar', true)) { await wipeTakes(); takes(); } },
  voicebad: async () => { await setVoice(D.settings.speech?.altered || today()); S.seg.fala = 'voz'; go('oratoria'); }, voiceok: async () => { await setVoice(null); toast('Que bom. Volte ao treino aos poucos.'); },
};
addEventListener('hashchange', () => { stopAll(); item = {}; stressAt = 0; });
document.addEventListener('change', e => { const v = e.target.value; if (e.target.dataset && 'voice' in e.target.dataset && v && v <= today()) setVoice(v).catch(fail); });
