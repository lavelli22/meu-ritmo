// Biblioteca: estante, diário de leitura, frases, palavras, ranking e desafio de gêneros. Trazida do app Biblioteca de leitura.
import * as C from './calc.js';
import * as L from './reading-logic.js';
import { findBooks, translate, DAILY } from './reading-api.js';
import { BOOKS, EXTRA, SOURCE } from './reading-lists.js';
import { D, get, save, saveAll, saveMany, saveSettings, remove } from './db.js';
import { SCH, edit, addGenre, RATE, count, used } from './schemas.js';
import { $, $$, esc, icon, today, num, dur, fDate, fShort, fRel, plural, DOW, toast, fail, sheet, ask, form, bars, meter } from './ui.js';
import { S, page, card, seg, segv, filterChips, add, empty, btn, stat, listOf, recent, render, go, markLinked } from './app.js';

/* ================= DADOS E PEDAÇOS ================= */
const NAME = { k: 'name', label: 'Nome', required: true, ph: 'Ex.: Dark romance', check: (x, id) => (x?.length > 40 ? 'Use até 40 letras.' : x && L.sameGenre(x, id) ? 'Já existe uma categoria com esse nome.' : '') };
const conf = () => ({ year: 12, day: 20, genres: L.allGenres().map(g => g.id), ...D.settings.reading });
const by = b => L.authors(b).join(', ');
const byTitle = (a, b) => a.title.localeCompare(b.title);
const withStatus = s => D.books.filter(b => b.status === s);
const reading = () => withStatus('lendo').sort((a, b) => b.updatedAt - a.updatedAt);
const color = b => (L.genre(b.genre) || L.OTHER).color;
const bookTitle = id => get('books', id)?.title || '';
const where = x => [bookTitle(x.bookId), x.page && 'p. ' + x.page].filter(Boolean).join(', ');
const cover = (b, big) => `<span aria-hidden="true" class="cover ${big ? 'big' : ''}" style="background:${color(b)}"><b>${esc(b.title)}</b>${b.cover ? `<img src="https://covers.openlibrary.org/b/id/${+b.cover}-M.jpg?default=false" alt="" loading="lazy">` : ''}</span>`;
const stars = n => `<span class="stars" role="img" aria-label="Nota ${n} de 5">${'★'.repeat(n)}<s>${'★'.repeat(5 - n)}</s></span>`;
const steps = n => `<span class="diff" role="img" aria-label="Dificuldade ${n} de 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const pageText = b => `Página ${num(b.page || 0)}${b.pages ? ` de ${num(b.pages)}` : ''}`;
const progress = b => `${b.pages ? meter((b.page || 0) / b.pages, 'Progresso de ' + b.title) : ''}<div class="goalrow"><span>${pageText(b)}</span>${b.pages ? `<b>${L.percent(b)}%</b>` : ''}</div>`;
const bookRow = (b, end = '', pos = 0) => `<li class="row">${pos ? `<b class="pos">${pos}</b>` : ''}<button class="grow bk" data-a="go:livro/${esc(b.id)}">${cover(b)}<span class="grow"><b>${esc(b.title)}</b><span>${esc(by(b)) || 'Sem autor'}</span></span></button>${end}</li>`;
const marks = b => `<span class="marks">${b.rating ? stars(b.rating) : ''}${b.diff ? steps(b.diff) : ''}</span>`;
const quoteRow = q => `<li class="row quo"><button class="grow" data-a="edit:quotes~${esc(q.id)}"><p class="q">${q.fav ? `<mark>${esc(q.text)}</mark>` : esc(q.text)}</p>${q.tr ? `<p class="tr">${esc(q.tr)}</p>` : ''}<span>${esc([where(q) || 'Sem livro', q.tag].filter(Boolean).join(' · '))}</span></button><button class="ib ${q.fav ? 'fav' : ''}" data-a="fav:${esc(q.id)}" aria-pressed="${!!q.fav}" aria-label="Favorita">${icon('star')}</button></li>`;
// Marca a palavra dentro da frase em que ela apareceu.
function inSentence(w) {
  const s = w.sentence || '', i = s.toLowerCase().indexOf(w.word.toLowerCase());
  return i < 0 ? esc(s) : `${esc(s.slice(0, i))}<mark>${esc(s.slice(i, i + w.word.length))}</mark>${esc(s.slice(i + w.word.length))}`;
}
const wordRow = w => `<li class="row"><button class="grow" data-a="edit:words~${esc(w.id)}"><b>${esc(w.word)}</b><span>${esc(w.meaning || 'Sem significado ainda')}</span>${w.sentence ? `<span class="q small">${inSentence(w)}</span>` : ''}<span>${esc([bookTitle(w.bookId), w.lang === 'en' && 'inglês', w.meaning && (!w.due || w.due <= today() ? 'revisar hoje' : 'volta em ' + fShort(w.due))].filter(Boolean).join(' · '))}</span></button></li>`;
const logRow = (r, book = true) => `<li class="row"><button class="grow" data-a="edit:readings~${esc(r.id)}"><b>${esc(book ? bookTitle(r.bookId) || 'Livro excluído' : fRel(r.date))}</b><span>${esc([book && fRel(r.date), r.pages ? plural(r.pages, 'página', 'páginas') : '', r.minutes ? dur(r.minutes) : '', r.page ? 'parou na ' + num(r.page) : ''].filter(Boolean).join(' · '))}</span>${r.notes ? `<p class="note">${esc(r.notes)}</p>` : ''}</button></li>`;
const list = rows => `<ul class="list">${rows.join('')}</ul>`;
const find = (key, ph) => `<label class="searchbar">${icon('search')}<input type="search" data-q="${key}" value="${esc(S.q[key] || '')}" placeholder="${ph}" aria-label="${ph}"></label>`;
const query = key => L.fold(S.q[key] || '');

/* ================= AGORA ================= */
function dailyQuote() {
  if (!D.quotes.length) return null;
  const t = today(), k = D.settings.dayQuote, kept = k?.d === t && get('quotes', k.id); if (kept) return kept;
  const q = L.recallOrder(D.quotes, t)[0];
  Promise.resolve().then(async () => { await saveSettings({ dayQuote: { d: t, id: q.id } }, true); await saveMany('quotes', [{ ...q, seen: t }], true); }).catch(fail);
  return q;
}
function agora() {
  const t = today(), y = t.slice(0, 4), g = conf(), now = reading(), pg = C.readingSum(D, t).pages, done = L.readIn(D.books, y).length, st = L.streak(D.readings, t), q = dailyQuote();
  const due = L.dueWords(D.words, t).length, ch = L.challenge(D.books, g.genres, 'all'), days = C.range(C.addDays(t, -6), t);
  return `${now.length ? now.map(b => card('', `<button class="nowbook" data-a="go:livro/${esc(b.id)}">${cover(b, true)}<span class="grow"><small>Lendo agora</small><b>${esc(b.title)}</b><span>${esc(by(b))}</span></span></button>${progress(b)}<div class="row2">${btn('Registrar leitura', 'read:' + esc(b.id))}${btn('Terminei', 'finish:' + esc(b.id), 'ghost')}</div>`)).join('')
    : card(D.books.length ? 'Nenhum livro em leitura' : 'Sua estante está vazia', `<p>${D.books.length ? 'Abra um livro da estante e toque em “Começar a ler”, ou adicione outro.' : 'Comece pelo livro que você está lendo agora.'}</p>${btn('Adicionar livro', 'addbook', 'wide')}`)}
  ${D.books.length ? card('Metas de leitura', `<div class="goalrow"><span>Hoje</span><b>${num(pg)}${g.day ? ` de ${num(g.day)}` : ''} páginas</b></div>${g.day ? meter(pg / g.day, 'Meta do dia') : ''}<div class="goalrow"><span>Em ${y}</span><b>${num(done)}${g.year ? ` de ${num(g.year)}` : ''} ${g.year !== 1 ? 'livros' : 'livro'}</b></div>${g.year ? meter(done / g.year, 'Meta do ano') : ''}
    ${bars(days.map(d => ({ label: DOW[C.dow(d)], tip: fShort(d), value: C.on(D, 'readings', d).length ? C.readingSum(D, d).pages : null })), { title: 'Páginas nos últimos 7 dias', goal: g.day || 0 })}<p class="hint">${st ? `${plural(st, 'dia seguido', 'dias seguidos')} de leitura.` : 'Registre uma leitura hoje para começar uma sequência.'}</p>`, '<button class="link" data-a="readgoals">Mudar</button>') : ''}
  ${D.readings.length ? card('Diário de leitura', list(recent('readings').slice(0, 4).map(r => logRow(r))) + (D.readings.length > 4 ? '<button class="link" data-a="go:lista/readings">Ver tudo</button>' : '')) : ''}
  ${q ? card('Para relembrar', `<p class="q"><mark>${esc(q.text)}</mark></p>${q.tr ? `<p class="tr">${esc(q.tr)}</p>` : ''}<small>${esc(where(q))}</small>`, D.quotes.length > 1 ? '<button class="link" data-a="recall">Outras</button>' : '') : ''}
  ${D.words.length || D.books.length ? card('', `<div class="pair"><button data-a="${due ? 'review' : 'seg:ler~palavras'}">${icon('word')}<b>${num(due)}</b><span>${due === 1 ? 'palavra para revisar' : 'palavras para revisar'}</span></button><button data-a="genres">${icon('dice')}<b>${ch.filter(x => x.count).length} de ${ch.length}</b><span>gêneros explorados</span></button></div>`) : ''}
  ${btn('Marcar livros que já li', 'go:listas', 'ghost wide')}
  <button class="link" data-a="oldbooks">Trazer dados do app Biblioteca</button>`;
}

/* ================= ESTANTE E LIVRO ================= */
function spine(b) { // largura pelo número de páginas, altura variada para parecer uma estante de verdade
  const w = Math.round(Math.max(30, Math.min(54, 22 + (b.pages || 200) / 18))), n = [...b.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  return `<button class="spine" data-a="go:livro/${esc(b.id)}" style="width:${w}px;height:${140 + n * 9}px;background:${color(b)}" aria-label="${esc(b.title)}"><span>${esc(b.title)}</span></button>`;
}
function estante() {
  if (!D.books.length) return empty('Nenhum livro ainda. Busque pela internet ou preencha à mão.', `<div class="row2">${btn('Adicionar livro', 'addbook')}${btn('Listas prontas', 'go:listas', 'ghost')}</div>`);
  const q = query('shelf'), l = D.books.filter(b => !q || L.fold([b.title, b.author, L.genre(b.genre)?.name].join(' ')).includes(q)), of = s => l.filter(b => b.status === s), mode = segv('shelf', 'lombadas');
  const read = of('lido').sort((a, b) => (b.end || '').localeCompare(a.end || '') || byTitle(a, b)), sec = (t, rows, end) => (rows.length ? card(`${t} (${rows.length})`, list(rows.map(b => bookRow(b, end?.(b))))) : '');
  return `${D.books.length > 4 ? find('shelf', 'Título, autor ou gênero') : ''}<div class="row2">${btn('Adicionar livro', 'addbook')}${btn('Listas prontas', 'go:listas', 'ghost')}</div>${btn('Minhas categorias', 'mygenres', 'ghost wide')}${l.length ? '' : empty('Nada encontrado na sua estante.')}
  ${sec('Lendo', of('lendo'), b => (b.pages ? `<b class="end">${L.percent(b)}%</b>` : ''))}
  ${read.length ? card(`Lidos (${read.length})`, `${seg('shelf', [['lombadas', 'Lombadas'], ['lista', 'Lista']])}${mode === 'lombadas' ? `<div class="shelf">${read.map(spine).join('')}</div>` : list(read.map(b => bookRow(b, marks(b))))}`) : ''}
  ${sec('Quero ler', of('quero').sort(byTitle))}${sec('Parei', of('parei').sort(byTitle))}`;
}
function livro(id) {
  const b = get('books', id); if (!b) return page('Livro', '', empty('Este livro não está mais na estante.', btn('Ver a estante', 'shelf')), 'leitura');
  const of = t => D[t].filter(x => x.bookId === id), qs = of('quotes').sort((a, c) => (parseInt(a.page) || 0) - (parseInt(c.page) || 0)), ws = of('words').sort((a, c) => a.word.localeCompare(c.word)), rs = recent('readings').filter(r => r.bookId === id);
  const info = [['Nota', b.rating ? stars(b.rating) : 'sem nota'], ['Dificuldade', b.diff ? steps(b.diff) : 'sem nota'], ...(b.why?.length ? [['Motivo', esc(b.why.join(', ').toLowerCase())]] : []), ...(b.start ? [['Início', fDate(b.start)]] : []), ...(b.end ? [['Fim', fDate(b.end)]] : [])];
  return page('Livro', '', `<section class="card"><div class="nowbook">${cover(b, true)}<div class="grow"><small>${esc([L.STATUS[b.status], L.genre(b.genre)?.name].filter(Boolean).join(' · '))}</small><b>${esc(b.title)}</b><span>${esc(by(b))}</span></div></div>
    ${b.status === 'lendo' ? `${progress(b)}<div class="row2">${btn('Registrar leitura', 'read:' + esc(id))}${btn('Terminei', 'finish:' + esc(id), 'ghost')}</div>` : b.status === 'lido' ? '' : btn(b.status === 'parei' ? 'Voltar a ler' : 'Começar a ler', 'startbook:' + esc(id), 'wide')}<button class="link" data-a="edit:books~${esc(id)}">${icon('edit')}Editar livro</button></section>
  ${b.status === 'quero' ? '' : card('Avaliação', `<ul class="plainlist">${info.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul>${b.diffNote ? `<p class="pre">${esc(b.diffNote)}</p>` : ''}`, `<button class="link" data-a="rate:${esc(id)}">${b.rating || b.diff ? 'Mudar' : 'Avaliar'}</button>`)}
  ${b.notes ? card('Anotações', `<p class="pre">${esc(b.notes)}</p>`) : ''}
  ${rs.length ? card('O que fui achando', list(rs.map(r => logRow(r, false)))) : ''}
  ${card('Frases', qs.length ? list(qs.map(quoteRow)) : empty('Guarde aqui as frases que você marcaria no papel.'), add('quotes', 'Frase', 'book:' + esc(id)))}
  ${card('Palavras', ws.length ? list(ws.map(wordRow)) : empty('Anote as palavras que você não conhecia.'), add('words', 'Palavra', 'book:' + esc(id)))}`, 'leitura');
}

/* ================= FRASES E PALAVRAS ================= */
function frases() {
  if (!D.quotes.length) return empty('Guarde aqui as frases que você marcaria no papel. As favoritas voltam mais vezes para você relembrar.', btn('Adicionar frase', 'new:quotes'));
  const q = query('quote'), f = S.filter.quotes, tags = [...new Set(D.quotes.map(x => x.tag).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const rows = recent('quotes').filter(x => (!f || (f === 'Favoritas' ? x.fav : x.tag === f)) && (!q || L.fold([x.text, x.tr, x.tag, bookTitle(x.bookId)].join(' ')).includes(q)));
  return `<div class="row2">${btn('Relembrar', 'recall')}${btn('Nova frase', 'new:quotes', 'ghost')}</div>${D.quotes.length > 4 ? find('quote', 'Procurar nas frases') : ''}${filterChips('quotes', ['Favoritas', ...tags])}${rows.length ? card('', list(rows.map(quoteRow))) : empty('Nenhuma frase com esse filtro.')}`;
}
const letters = () => Math.max(0, DAILY - used());
const T = { src: '', out: '' };
function palavras() {
  const due = L.dueWords(D.words, today()).length, ready = D.words.some(w => w.meaning), q = query('word'), mode = segv('words', 'lista');
  const top = seg('words', [['lista', 'Minhas palavras'], ['tradutor', 'Tradutor']]);
  if (mode === 'tradutor') return `${top}${card('', `<div class="fld"><label for="trs">Texto em inglês</label><textarea id="trs" rows="5" maxlength="2000" lang="en" data-tr="src">${esc(T.src)}</textarea></div>${btn('Traduzir para o português', 'translate', 'wide')}<div class="fld"><label for="tro">Tradução (pode corrigir)</label><textarea id="tro" rows="5" maxlength="5000" data-tr="out">${esc(T.out)}</textarea></div><div class="row2">${btn('Guardar frase', 'trsave:quotes', 'ghost')}${btn('Guardar palavra', 'trsave:words', 'ghost')}</div><p class="hint">Serviço gratuito MyMemory: precisa de internet e pode errar, então confira. Restam cerca de <b id="trleft">${num(letters())}</b> letras hoje. O texto é enviado ao serviço; não coloque dados pessoais.</p>`)}`;
  if (!D.words.length) return top + empty('Anote as palavras que você não conhecia e a frase em que apareceram. Elas voltam em cartões até ficarem na memória.', btn('Adicionar palavra', 'new:words'));
  const rows = recent('words').filter(w => !q || L.fold([w.word, w.meaning, w.sentence, bookTitle(w.bookId)].join(' ')).includes(q));
  return `${top}<div class="row2">${btn(due ? `Revisar ${num(due)}` : 'Treinar', 'review', ready ? '' : 'ghost')}${btn('Nova palavra', 'new:words', 'ghost')}</div>${D.words.length > 4 ? find('word', 'Procurar palavra') : ''}${rows.length ? card('', list(rows.map(wordRow))) : empty('Nenhuma palavra com esse filtro.')}`;
}

/* ================= RANKING E GÊNEROS ================= */
function ranking() {
  const ys = L.years(D.books), per = ys.includes(S.filter.rank) ? S.filter.rank : 'all', mode = segv('rank', 'ranking');
  const top = `${seg('rank', [['ranking', 'Ranking'], ['generos', 'Desafio de gêneros']])}${ys.length ? filterChips('rank', ys, 'Sempre') : ''}`;
  if (mode === 'generos') return top + generos(per);
  const r = L.ranking(D.books, D.readings, per), k = r.records;
  if (!r.read.length && !r.hard.length) return top + empty('O ranking aparece quando você marcar livros como lidos e der notas.');
  const more = (id, rows, f) => (rows.length ? list(rows.slice(0, S.offset['rk' + id] ? 60 : 5).map(f)) + (rows.length > 5 && !S.offset['rk' + id] ? `<button class="link" data-a="more:rk${id}">Ver todos (${rows.length})</button>` : '') : '<p class="hint">Ainda não há avaliações.</p>');
  const fav = (e, i) => `<li class="row"><b class="pos">${i + 1}</b><div class="grow"><b>${esc(e.name)}</b><span>${plural(e.count, 'livro', 'livros')}</span></div><b class="end">${e.avg ? num(e.avg, 1) + ' ★' : 'sem nota'}</b></li>`;
  const recs = [k.longest && ['Livro mais longo', plural(k.longest.pages, 'página', 'páginas'), k.longest.title], k.fastest && ['Leitura mais rápida', `${num(Math.round(k.fastest.speed))} páginas por dia`, `${k.fastest.book.title}, em ${plural(k.fastest.days, 'dia', 'dias')}`], k.day && ['Melhor dia', plural(k.day[1], 'página', 'páginas'), fDate(k.day[0])], k.streak && ['Maior sequência', plural(k.streak, 'dia seguido', 'dias seguidos'), 'com leitura registrada'], k.month && ['Melhor mês', plural(k.month[1], 'livro', 'livros'), `${k.month[0].slice(5)}/${k.month[0].slice(0, 4)}`]].filter(Boolean);
  return `${top}${card('', `<div class="stats">${stat(num(r.read.length), r.read.length === 1 ? 'livro lido' : 'livros lidos')}${stat(num(r.pages), 'páginas nos lidos')}</div>`)}
  ${card('Melhores livros', more('best', r.best, (b, i) => bookRow(b, stars(b.rating), i + 1)))}
  ${card('Mais difíceis', more('hard', r.hard, (b, i) => bookRow(b, steps(b.diff), i + 1)) + (r.why.length ? `<p class="hint">O que mais pesou: ${esc(r.why.map(([w, n]) => `${w.toLowerCase()} (${n})`).join(', '))}.</p>` : ''))}
  ${card('Gêneros favoritos', more('genres', r.genres, fav))}${card('Autores favoritos', more('authors', r.authors, fav) + '<p class="hint">Favoritos usam a média das suas notas, com peso maior para quem tem mais livros lidos.</p>')}
  ${recs.length ? card('Recordes', list(recs.map(([a, b, c]) => `<li class="row"><div class="grow"><span>${a}</span><b>${b}</b><span>${esc(c)}</span></div></li>`))) : ''}`;
}
function generos(per) {
  const c = L.challenge(D.books, conf().genres, per), miss = c.filter(g => !g.count);
  return card(`${c.length - miss.length} de ${c.length} gêneros explorados`, `${meter(c.length ? (c.length - miss.length) / c.length : 0, 'Gêneros explorados')}<div class="genres">${c.map(g => `<button class="${g.count ? 'on' : ''}" data-a="genre:${g.id}" ${g.count ? `style="background:${g.color}"` : ''}><b>${esc(g.name)}</b><small>${g.count ? plural(g.count, 'livro', 'livros') : 'falta'}</small></button>`).join('')}</div>${miss.length ? btn('Sortear um que falta', 'draw', 'wide') : c.length ? '<p><b>Cartela completa.</b> Você passou por todos os gêneros escolhidos.</p>' : ''}`, '<button class="link" data-a="genrecard">Escolher</button>') + btn('Minhas categorias', 'mygenres', 'ghost wide');
}

/* ================= REGISTRAR LEITURA ================= */
// Cada leitura guarda até onde a pessoa chegou, quanto leu e o que achou. A página do livro anda junto.
function logReading(bookId, date = today()) {
  const books = [...reading(), ...withStatus('quero').sort(byTitle), ...withStatus('parei').sort(byTitle)];
  if (!books.length) { toast('Adicione primeiro o livro que está lendo.', null, null, 4000); return addBook(); }
  form({
    title: 'Registrar leitura', values: { bookId: bookId || books[0].id, date },
    fields: [
      { k: 'bookId', label: 'Livro', type: 'select', required: true, options: books.map(b => [b.id, `${b.title}${b.page ? ` (página ${num(b.page)})` : ''}`]) },
      { k: 'page', label: 'Em que página parou?', type: 'number', int: true, min: 0, max: 20000, check: (x, v) => { const b = get('books', v.bookId); return x === null ? (v.minutes || v.notes || v.done ? '' : 'Informe a página, o tempo ou o que achou.') : b.pages && x > b.pages ? `Este livro tem ${num(b.pages)} páginas.` : x < (b.page || 0) ? `Você já estava na página ${num(b.page)}. Para corrigir, edite o livro.` : ''; } },
      { k: 'notes', label: 'O que está achando?', type: 'textarea', rows: 4, ph: 'Uma ideia, uma dúvida, o que sentiu' },
      { k: 'minutes', label: 'Tempo de leitura', type: 'number', int: true, min: 1, max: 1440, unit: 'min' },
      { k: 'date', label: 'Data', type: 'date', required: true, check: v => (v && v > today() ? 'Use hoje ou uma data passada.' : '') },
      { k: 'done', type: 'toggle', label: 'Terminei', text: 'Terminei este livro' },
    ],
    onSave: async v => {
      const b = get('books', v.bookId), end = v.done || (b.pages && v.page === b.pages), to = end && b.pages ? b.pages : v.page ?? b.page ?? 0, pages = to - (b.page || 0);
      await saveAll([['readings', { bookId: b.id, date: v.date, pages, page: to, minutes: v.minutes, notes: v.notes }],
        ['books', { ...b, page: to, start: b.start || v.date, status: end ? 'lido' : 'lendo', end: end ? v.date : null }]]);
      const h = await markLinked('leitura', v.date);
      toast(`${pages ? plural(pages, 'página registrada', 'páginas registradas') : 'Leitura registrada'}${h ? ` e “${h}” concluído` : ''}`);
      if (end) setTimeout(() => rate(b.id, true), 60);
    },
  });
}
// Ao corrigir ou excluir a última leitura, a página do livro acompanha.
const follow = (r, delta) => { const b = get('books', r.bookId); return b && b.status === 'lendo' && r.page && b.page === r.page ? [['books', { ...b, page: Math.max(0, b.page + delta) }]] : []; };
function editReading(id) {
  const r = get('readings', id); if (!r) return;
  form({
    title: 'Editar: leitura', values: r, intro: `<p class="sub">${esc(bookTitle(r.bookId) || 'Livro excluído')}</p>`,
    fields: SCH.readings.fields.filter(f => f.k !== 'bookId'),
    onSave: async v => { const d = (v.pages || 0) - (r.pages || 0), b = follow(r, d); await saveAll([['readings', { ...r, ...v, page: b.length ? b[0][1].page : r.page }], ...b]); toast('Alteração salva'); },
    onDelete: async () => {
      if (!(await ask('Excluir?', 'Esta leitura será excluída.', 'Excluir', true))) return false;
      const b = follow(r, -(r.pages || 0)), old = get('books', r.bookId), undo = await remove('readings', id);
      if (b.length) await saveAll(b);
      toast('Excluída', 'Desfazer', async () => { try { await undo(); if (b.length) await saveAll([['books', old]]); } catch (e) { fail(e); } }); return true;
    },
  });
}
function rate(id, first) {
  const b = get('books', id); if (!b) return;
  form({ title: first ? 'Terminou! Como foi?' : 'Avaliação', values: { ...b, rating: b.rating || 0, diff: b.diff || 0 }, intro: `<p class="sub">${esc(b.title)}</p>`, fields: RATE, onSave: async v => { await save('books', { ...get('books', id), ...v, rating: +v.rating || 0, diff: +v.diff || 0 }); toast('Avaliação salva'); } });
}

/* ================= ADICIONAR LIVRO ================= */
const newBook = (b = {}) => edit('books', null, { cover: 0, ...b }, r => go('livro/' + r.id));
function addBook(genre = '') {
  const g = L.genre(genre);
  const d = sheet(g ? 'Ideias de ' + g.name.toLowerCase() : 'Adicionar livro', `${g ? '<p class="hint">Sugestões da Open Library. O gênero vem de lá e pode não bater.</p>' : `<form novalidate><div class="fld"><label for="bq">Título, autor ou ISBN</label><input id="bq" type="search" maxlength="200" enterkeyhint="search" autocomplete="off"><p class="hint">O ISBN é o número do código de barras; costuma achar a edição brasileira certa.</p></div><button class="btn">Buscar na internet</button></form>`}<button class="link" data-manual>${icon('edit')}Preencher à mão</button><div data-res aria-live="polite"></div>`, { cls: 'tall' });
  const box = $('[data-res]', d); let found = [], turn = 0;
  const search = async (q, subject) => {
    const mine = ++turn; box.innerHTML = '<p class="hint">Buscando…</p>';
    try {
      found = await findBooks(q, subject); if (!d.isConnected || mine !== turn) return;
      box.innerHTML = found.length ? list(found.map((b, i) => `<li class="row"><button class="grow bk" data-pick="${i}">${cover(b)}<span class="grow"><b>${esc(b.title)}</b><span>${esc(by(b))}</span><span>${esc([b.year && 'de ' + b.year, b.pages && `cerca de ${num(b.pages)} páginas`].filter(Boolean).join(' · '))}</span></span></button></li>`)) : '<p class="hint">Nada encontrado. Tente só o título ou preencha à mão.</p>';
    } catch (e) { if (d.isConnected && mine === turn) box.innerHTML = `<p class="hint">${esc(e.message)}</p>`; }
  };
  const text = () => $('#bq', d)?.value.trim() || '';
  if (g) search('', g.subject); else { $('form', d).onsubmit = e => { e.preventDefault(); if (text()) { $('#bq', d).blur(); search(text()); } }; $('#bq', d).focus(); }
  d.addEventListener('click', e => {
    if (e.target.closest('[data-manual]')) { const t = text(); d.close(); newBook({ title: /^[\d\s-]+$/.test(t) ? '' : t, genre }); }
    const b = found[e.target.closest('[data-pick]')?.dataset.pick]; if (!b) return;
    d.close();
    const twin = D.books.find(x => L.fold(x.title) === L.fold(b.title) && L.fold(x.author) === L.fold(b.author));
    if (twin) { go('livro/' + twin.id); return toast('Esse livro já está na sua estante.'); }
    const { year, ...rest } = b; newBook({ ...rest, genre: genre || b.genre });
  });
}

/* ================= LISTAS PRONTAS ================= */
// A pessoa marca o que já leu e tudo entra de uma vez. Só o que foi marcado vai para a estante.
const picks = new Map();
const LISTS = [...L.GENRES.map(g => ({ id: g.id, name: g.name, source: SOURCE })), EXTRA];
const plainTitle = s => L.fold(String(s).replace(/\(.*?\)/g, ' ')).replace(/[^a-z0-9]+/g, ' ').trim();
const nameParts = b => plainTitle(b.author || '').split(' ').filter(x => x.length > 2);
// Título com subtítulo também vale sem ele. O autor desempata títulos iguais de livros diferentes.
const namesOf = b => [b.title, ...(b.title.includes(': ') ? b.title.split(': ') : []), ...b.alt].map(plainTitle);
function shelfTitles() {
  const m = new Map(), put = (t, b) => { t = plainTitle(t); if (t) m.set(t, [...(m.get(t) || []), b]); };
  for (const b of D.books) { put(b.title, b); if (b.title.includes(': ')) put(b.title.split(': ').pop(), b); }
  return m;
}
const onShelf = (b, m) => { const who = nameParts(b); return namesOf(b).flatMap(t => m.get(t) || []).find(x => { const w = nameParts(x); return !w.length || w.some(p => who.includes(p)); }); };
const freeList = () => { const m = shelfTitles(); return BOOKS.map((b, i) => [b, i]).filter(([b]) => !onShelf(b, m)); };
const pickLabel = () => { const v = [...picks.values()], r = v.filter(x => x === 'lido').length, q = v.length - r; return v.length ? `Adicionar ${[r && plural(r, 'lido', 'lidos'), q && `${num(q)} para ler`].filter(Boolean).join(' e ')}` : 'Marque os livros da lista'; };
const pickBar = () => `<div class="pickbar"><button class="btn wide" data-a="pickadd" ${picks.size ? '' : 'disabled'}>${pickLabel()}</button></div>`;
const pickBtn = (i, v, label, full) => `<button class="pick" data-a="pick:${i}~${v}" aria-pressed="${picks.get(i) === v}" aria-label="${full}: ${esc(BOOKS[i].title)}">${label}</button>`;
function pickRow(b, i, m, showAuthor) {
  const x = onShelf(b, m), who = showAuthor ? `<span>${esc(b.author)}</span>` : '';
  return x ? `<li class="row"><button class="grow" data-a="go:livro/${esc(x.id)}"><b>${esc(b.title)}</b>${who}<span>Na estante: ${L.STATUS[x.status].toLowerCase()}</span></button></li>`
    : `<li class="row"><div class="grow"><b>${esc(b.title)}</b>${who}</div><div class="picks">${pickBtn(i, 'lido', 'Li', 'Já li')}${pickBtn(i, 'quero', 'Quero', 'Quero ler')}</div></li>`;
}
const dropTaken = free => { for (const i of [...picks.keys()]) if (!free.has(i)) picks.delete(i); };
function pickCards(rows, m, free, all) {
  const groups = new Map(); for (const r of rows) { const k = r[0].list + '~' + r[0].group; groups.set(k, [...(groups.get(k) || []), r]); }
  return [...groups].sort((a, b) => !a[1][0][0].group - !b[1][0][0].group).map(([, l]) => {
    const b = l[0][0], name = b.group || (groups.size > 1 ? 'Outros livros' : ''), one = b.group && l.every(([x]) => x.author === b.author), sub = one && b.author !== b.group;
    return card(name, `${sub ? `<p class="sub">${esc(b.author)}</p>` : ''}${list(l.map(([x, i]) => pickRow(x, i, m, !one)))}`, all && b.group && l.some(([, i]) => free.has(i)) ? `<button class="link" data-a="pickgroup:${l[0][1]}" aria-label="Li todos de ${esc(name)}">Li todos</button>` : '');
  }).join('');
}
function listas() {
  const m = shelfTitles(), free = new Set(freeList().map(f => f[1])), q = query('lists'); dropTaken(free);
  const found = q ? BOOKS.map((b, i) => [b, i]).filter(([b]) => L.fold(`${b.title} ${b.alt.join(' ')} ${b.author} ${b.group}`).includes(q)) : [];
  const rows = LISTS.map(l => { const n = BOOKS.filter(b => b.list === l.id).length, mine = BOOKS.filter((b, i) => b.list === l.id && !free.has(i)).length; return `<li class="row"><button class="grow" data-a="go:marcar/${l.id}"><b>${esc(l.name)}</b><span>${num(n)} livros${mine ? `, ${num(mine)} na estante` : ''}</span></button>${icon('right')}</li>`; });
  return page('Listas prontas', 'Marque rápido o que já leu', `${find('lists', 'Procurar em todas as listas')}${q ? pickCards(found.slice(0, 60), m, free) || empty('Não está nas listas.', btn('Adicionar livro', 'addbook')) : card('', list(rows)) + `<p class="hint">${esc(SOURCE)}.</p>`}${picks.size || q ? pickBar() : ''}`, 'leitura');
}
function marcar(id) {
  const l = LISTS.find(x => x.id === id); if (!l) return listas();
  const m = shelfTitles(), free = new Set(freeList().map(f => f[1])), q = query('list'); dropTaken(free);
  const all = BOOKS.map((b, i) => [b, i]).filter(([b]) => b.list === id), rows = all.filter(([b]) => !q || L.fold(`${b.title} ${b.alt.join(' ')} ${b.author} ${b.group}`).includes(q)), left = all.some(([, i]) => free.has(i));
  return page(l.name, `${num(all.length)} livros para marcar`, `${card('', `<p>Toque em <b>Li</b> ou <b>Quero</b>. O que ficar sem marca não entra na estante.</p>${left ? '' : '<p><b>Todos os livros desta lista já estão na sua estante.</b></p>'}<p class="hint">${esc(l.source)}.</p>`)}
  ${find('list', 'Título, autor ou série')}${pickCards(rows, m, free, !q) || empty('Não está nesta lista.', btn('Adicionar livro', 'addbook'))}${left || picks.size ? pickBar() : ''}`, 'listas');
}
// Atualiza só os botões, sem redesenhar a lista inteira a cada toque.
function pickShow() {
  $$('.pick').forEach(b => { const [n, s] = b.dataset.a.slice(5).split('~'); b.setAttribute('aria-pressed', picks.get(+n) === s); });
  const b = $('[data-a=pickadd]'); if (b) { b.disabled = !picks.size; b.textContent = pickLabel(); }
}
function pick(i, v) { i = +i; if (picks.get(i) === v) picks.delete(i); else picks.set(i, v); pickShow(); }
function pickGroup(first) {
  const g = BOOKS[+first], l = freeList().filter(([b]) => b.list === g.list && b.group === g.group).map(f => f[1]), all = l.every(i => picks.get(i) === 'lido');
  l.forEach(i => (all ? picks.delete(i) : picks.set(i, 'lido'))); pickShow();
}
async function pickAdd() {
  const rows = freeList().filter(([, i]) => picks.has(i)).map(([b, i]) => ({ title: b.title, author: b.author.replace(/ e /g, '; '), genre: b.genre, status: picks.get(i), pages: 0, page: 0, start: null, end: null, rating: 0, diff: 0, cover: 0, notes: null }));
  if (!rows.length) return;
  const before = new Map(picks), back = location.hash.slice(2), saved = await saveMany('books', rows, true); picks.clear(); S.q.list = S.q.lists = ''; render();
  toast(`${plural(saved.length, 'livro adicionado', 'livros adicionados')} à estante`, 'Desfazer', async () => { try { for (const r of saved) await remove('books', r.id); before.forEach((v, k) => picks.set(k, v)); go(back); render(); } catch (e) { fail(e); } }, 7000);
}

/* ================= CARTÕES E FRASES PARA RELEMBRAR ================= */
function review() {
  const t = today(), due = L.dueWords(D.words, t), practice = !due.length, queue = (practice ? D.words.filter(w => w.meaning).sort(() => Math.random() - 0.5) : due).slice(0, 30).map(w => w.id);
  if (!queue.length) return toast('Nenhuma palavra com significado ainda.');
  const total = queue.length, again = new Set(); let done = 0, open = false;
  const d = sheet(practice ? 'Treino de palavras' : 'Revisão', '', { cls: 'tall', onClose: render }), body = $('.sheet-b', d);
  const draw = () => {
    const w = get('words', queue[0]);
    if (!w) { body.innerHTML = `<div class="flash"><p class="word">${plural(total, 'palavra', 'palavras')}</p><p>${practice ? 'Treino feito. Ele não muda a data das próximas revisões.' : 'Revisão de hoje concluída.'}</p></div><button class="btn wide" data-close>Fechar</button>`; return; }
    body.innerHTML = `${meter(done / total, 'Andamento')}<div class="flash"><p class="word">${esc(w.word)}</p>${w.sentence ? `<p class="q">${inSentence(w)}</p>` : ''}<small>${esc(bookTitle(w.bookId))}</small>${open ? `<p class="pre">${esc(w.meaning)}</p>${w.sentenceTr ? `<p class="tr">${esc(w.sentenceTr)}</p>` : ''}` : ''}</div>${open ? '<div class="row3"><button class="btn ghost" data-g="errei">Errei</button><button class="btn ghost" data-g="dificil">Foi difícil</button><button class="btn" data-g="lembrei">Lembrei</button></div>' : '<button class="btn wide" data-show>Mostrar significado</button>'}`;
  };
  body.addEventListener('click', async e => {
    if (e.target.closest('[data-show]')) { open = true; return draw(); }
    const g = e.target.closest('[data-g]')?.dataset.g; if (!g || !open) return;
    open = false; const id = queue.shift(), w = get('words', id);
    try { if (!practice && w && !again.has(id)) await saveMany('words', [L.grade(w, g, t)], true); } catch (x) { fail(x); }
    if (g === 'errei') { again.add(id); queue.push(id); } else done++;
    draw();
  });
  draw();
}
function recall() {
  const l = L.recallOrder(D.quotes, today()).slice(0, 10); if (!l.length) return; let i = 0;
  const d = sheet('Relembrar', '', { cls: 'tall', onClose: render }), body = $('.sheet-b', d);
  const draw = () => {
    const q = get('quotes', l[i]?.id);
    if (!q) { body.innerHTML = '<div class="flash"><p>Por hoje é isso. As frases que você acabou de ver vão para o fim da fila.</p></div><button class="btn wide" data-close>Fechar</button>'; return; }
    body.innerHTML = `<p class="hint">${i + 1} de ${l.length}</p><div class="flash"><p class="q"><mark>${esc(q.text)}</mark></p>${q.tr ? `<p class="tr">${esc(q.tr)}</p>` : ''}<small>${esc([where(q), q.tag].filter(Boolean).join(' · '))}</small></div><button class="btn wide" data-next>${i + 1 < l.length ? 'Próxima' : 'Terminar'}</button>`;
    saveMany('quotes', [{ ...q, seen: today() }], true).catch(fail);
  };
  body.addEventListener('click', e => { if (e.target.closest('[data-next]')) { i++; draw(); } });
  draw();
}

/* ================= DADOS DO APP BIBLIOTECA ================= */
// Converte a cópia do app antigo. Quem já existe aqui não é sobrescrito, então importar de novo não duplica.
async function importBooks(text) {
  const b = L.parseBackup(text), rows = [], id = x => String(x).slice(0, 60);
  const put = (type, o, extra) => { const { created, upd, book, ...r } = o; if (!get(type, id(o.id))) rows.push([type, { ...r, ...extra, id: id(o.id), createdAt: created || upd || undefined }]); };
  for (const o of b.books) { const { note, ...r } = o; put('books', r, { notes: note || null, start: o.start || null, end: o.end || null }); }
  for (const o of b.logs) put('readings', o, { bookId: id(o.book) });
  for (const o of b.quotes) put('quotes', o, { bookId: id(o.book) || null });
  for (const o of b.words) put('words', o, { bookId: id(o.book) || null });
  if (rows.length) await saveAll(rows, true);
  await saveSettings({ reading: { year: b.goals.year, day: b.goals.day, ...(b.card.length ? { genres: b.card } : {}), ...D.settings.reading } });
  const n = t => rows.filter(r => r[0] === t).length;
  toast(rows.length ? `Trazidos ${plural(n('books'), 'livro', 'livros')}, ${plural(n('quotes'), 'frase', 'frases')} e ${plural(n('words'), 'palavra', 'palavras')}` : 'Tudo o que está nesta cópia já estava aqui', null, null, 5000);
}
// No mesmo navegador, o banco do outro app pode ser lido direto. Em ícones separados do iPhone, não: aí vale o arquivo.
async function oldDb() {
  if (!(await indexedDB.databases?.().catch(() => []))?.some(x => x.name === 'biblioteca-leitura')) return null;
  const db = await new Promise((ok, no) => { const r = indexedDB.open('biblioteca-leitura'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  try {
    const all = k => new Promise((ok, no) => { const r = db.transaction(k).objectStore(k).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    const [books, quotes, words, logs] = await Promise.all(['books', 'quotes', 'words', 'logs'].map(all));
    return books.length + quotes.length + words.length ? JSON.stringify({ app: 'biblioteca-leitura', version: 1, data: { books, quotes, words, logs, goals: { year: conf().year, day: conf().day } } }) : null;
  } catch { return null; } finally { db.close(); }
}
async function oldBooks() {
  const here = await oldDb().catch(() => null);
  const d = sheet('Trazer dados do app Biblioteca', `${here ? '<p>Encontrei registros do app Biblioteca neste navegador.</p><button class="btn wide" data-here>Trazer agora</button>' : ''}<p>No app Biblioteca, toque na engrenagem e em <b>Exportar backup</b>. Depois escolha aqui o arquivo que ele gerou.</p><label class="btn ${here ? 'ghost' : ''} wide file">Escolher o arquivo<input type="file" accept=".json,application/json" data-file></label><p class="hint">Nada é apagado: só entra o que ainda não existe aqui. O app antigo continua como está.</p>`);
  const load = async text => { try { await importBooks(text); d.close(); } catch (e) { fail(e); } };
  if (here) $('[data-here]', d).onclick = () => load(here);
  $('[data-file]', d).onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) await load(await f.text()); };
}

/* ================= TELA E AÇÕES ================= */
function leitura() {
  const m = segv('ler', 'agora');
  return page('Biblioteca', '', seg('ler', [['agora', 'Agora'], ['estante', 'Estante'], ['frases', 'Frases'], ['palavras', 'Palavras'], ['ranking', 'Ranking']]) + { agora, estante, frases, palavras, ranking }[m](), 'areas');
}
export const readArea = () => { const b = reading()[0]; return b ? `${b.title}${b.pages ? `, ${L.percent(b)}%` : ''}` : D.books.length ? plural(D.books.length, 'livro', 'livros') : 'adicione um livro'; };
export const readShort = d => { const n = C.readingSum(D, d); return n.pages ? plural(n.pages, 'página', 'páginas') : n.n ? 'leitura registrada' : reading().length ? 'registrar leitura' : 'adicionar livro'; };
export const openReading = d => { S.seg.ler = 'agora'; go('leitura'); if (D.books.length) logReading('', d); else toast('Adicione o livro que está lendo.', null, null, 4000); };

export const READ_SCREENS = { leitura, livro, listas, marcar, fantasia: () => marcar(EXTRA.id) };
export const READ_EDITORS = { readings: editReading };
export const READ_ACTIONS = {
  read: (id, d) => logReading(id, d || today()), addbook: () => addBook(), rate: id => rate(id), review, recall, oldbooks: oldBooks,
  pick, pickgroup: pickGroup, pickadd: pickAdd,
  shelf: () => { S.seg.ler = 'estante'; go('leitura'); }, genres: () => { S.seg.ler = 'ranking'; S.seg.rank = 'generos'; render(); scrollTo(0, 0); },
  startbook: async id => { const b = get('books', id); await save('books', { ...b, status: 'lendo', start: b.start || today(), end: null }); toast('Boa leitura!'); },
  finish: async id => {
    const b = get('books', id), left = b.pages ? b.pages - (b.page || 0) : 0;
    if (!(await ask('Terminou o livro?', left > 0 ? `Faltam ${plural(left, 'página', 'páginas')}, que serão contadas como lidas hoje.` : 'Ele vai para os lidos, com a data de hoje.', 'Terminei'))) return;
    await saveAll([['books', { ...b, page: b.pages || b.page || 0, status: 'lido', end: today() }], ...(left > 0 ? [['readings', { bookId: id, date: today(), pages: left, page: b.pages, minutes: null, notes: null }]] : [])]);
    await markLinked('leitura', today()); rate(id, true);
  },
  fav: async id => { const q = get('quotes', id); await save('quotes', { ...q, fav: !q.fav }); },
  readgoals: () => form({ title: 'Metas de leitura', values: conf(), fields: [{ k: 'day', label: 'Páginas por dia', type: 'number', int: true, min: 0, max: 2000 }, { k: 'year', label: 'Livros por ano', type: 'number', int: true, min: 0, max: 999 }], onSave: async v => { await saveSettings({ reading: { ...D.settings.reading, day: v.day || 0, year: v.year || 0 } }); toast('Metas salvas'); } }),
  genrecard: () => form({ title: 'Gêneros da cartela', values: { g: conf().genres }, fields: [{ k: 'g', label: 'Gêneros', type: 'multi', required: true, options: L.allGenres().map(g => [g.id, g.name]) }], onSave: v => saveSettings({ reading: { ...D.settings.reading, genres: v.g } }) }),
  mygenres: () => {
    const l = L.custom(), n = id => D.books.filter(b => b.genre === id).length;
    const d = sheet('Minhas categorias', `${l.length ? list(l.map(g => `<li class="row"><button class="grow" data-a="genre:${esc(g.id)}"><b>${esc(g.name)}</b><span>${plural(n(g.id), 'livro', 'livros')}</span></button><button class="link" data-a="genreedit:${esc(g.id)}" aria-label="Editar ${esc(g.name)}">Editar</button></li>`)) : '<p>Crie as categorias que quiser, como “Dark romance” ou “Livros da faculdade”. Elas aparecem na estante, no ranking e na cartela de gêneros.</p>'}${btn('Criar categoria', 'genrenew', 'wide')}`);
    d.addEventListener('click', e => e.target.closest('[data-a]') && d.close());
  },
  genrenew: () => form({ title: 'Nova categoria', fields: [{ ...NAME, check: x => NAME.check(x) }], onSave: async v => { const id = await addGenre(v.name); render(); toast('Categoria criada'); setTimeout(() => READ_ACTIONS.genre(id)); } }),
  genreedit: id => {
    const g = L.genre(id), set = (f, genres) => { const r = D.settings.reading; return saveSettings({ reading: { ...r, custom: f(r.custom || []), ...(genres && r.genres ? { genres: genres(r.genres) } : {}) } }); };
    form({
      title: 'Editar categoria', values: { name: g.name }, fields: [{ ...NAME, check: x => NAME.check(x, id) }],
      onSave: v => set(l => l.map(x => (x.id === id ? { ...x, name: v.name } : x))),
      onDelete: async () => {
        const mine = D.books.filter(b => b.genre === id), before = structuredClone(D.settings.reading);
        if (!(await ask('Excluir categoria?', mine.length ? `Nenhum livro é apagado: ${plural(mine.length, 'livro passa', 'livros passam')} para “Outro”.` : 'Nenhum livro usa esta categoria.', 'Excluir', true))) return false;
        if (mine.length) await saveMany('books', mine.map(b => ({ ...b, genre: 'outro' })), true);
        await set(l => l.filter(x => x.id !== id), l => l.filter(x => x !== id));
        toast('Categoria excluída', 'Desfazer', async () => { try { if (mine.length) await saveMany('books', mine, true); await saveSettings({ reading: { ...D.settings.reading, custom: before.custom, ...(before.genres ? { genres: before.genres } : {}) } }); } catch (e) { fail(e); } }, 8000);
        return true;
      },
    });
  },
  // Põe na categoria livros que já estão na estante.
  genrefill: id => {
    const g = L.genre(id), l = [...D.books].filter(b => b.genre !== id).sort(byTitle);
    if (!l.length) return toast('Não há outros livros na estante.');
    form({ title: `Pôr em ${g.name}`, saveLabel: 'Mover', intro: '<p class="hint box">Cada livro fica em uma categoria só.</p>', fields: [{ k: 'b', label: 'Livros', type: 'multi', required: true, options: l.map(b => [b.id, b.title]) }], onSave: async v => { const old = l.filter(b => v.b.includes(b.id)); await saveMany('books', old.map(b => ({ ...b, genre: id }))); toast(plural(old.length, 'livro movido', 'livros movidos'), 'Desfazer', () => saveMany('books', old).catch(fail)); } });
  },
  genre: id => {
    const g = L.genre(id), mine = D.books.filter(b => b.genre === id).sort(byTitle), d = sheet(g.name, `${mine.length ? list(mine.map(b => bookRow(b, `<span class="end sub">${L.STATUS[b.status]}</span>`))) : `<p>Nenhum livro de ${esc(g.name.toLowerCase())} na estante ainda.</p>`}${L.GENRES.some(x => x.id === id) ? btn('Marcar os que já li', 'go:marcar/' + id, 'wide') : ''}${L.custom().some(x => x.id === id) ? `${D.books.some(b => b.genre !== id) ? btn('Pôr livros da estante aqui', 'genrefill:' + id, 'wide') : ''}<button class="btn ghost wide" data-add>Adicionar livro novo</button>${btn('Renomear ou excluir', 'genreedit:' + id, 'ghost wide')}` : '<button class="btn ghost wide" data-ideas>Ver ideias na internet</button>'}`);
    d.addEventListener('click', e => { if (e.target.closest('[data-ideas]')) { d.close(); addBook(id); } else if (e.target.closest('[data-add]')) { d.close(); newBook({ genre: id }); } else if (e.target.closest('[data-a]')) d.close(); });
  },
  draw: () => { const l = L.challenge(D.books, conf().genres, S.filter.rank || 'all').filter(g => !g.count); if (l.length) READ_ACTIONS.genre(l[Math.floor(Math.random() * l.length)].id); },
  translate: async () => {
    if (!T.src.trim()) return toast('Escreva um texto primeiro.');
    const b = $('[data-a=translate]'); b.disabled = true; b.textContent = 'Traduzindo…';
    try { T.out = (await translate(T.src, count)).text; } catch (e) { toast(e.message, null, null, 6000); }
    if (b.isConnected) { b.disabled = false; b.textContent = 'Traduzir para o português'; $('#tro').value = T.out; $('#trleft').textContent = num(letters()); }
  },
  trsave: type => {
    const src = T.src.trim(), one = reading(), bookId = one.length === 1 ? one[0].id : null; if (!src) return toast('Escreva um texto primeiro.');
    if (type === 'quotes') return edit('quotes', null, { text: src, tr: T.out, bookId });
    if (src.length > 120) return toast('Para guardar como palavra, traduza só a palavra ou expressão.', null, null, 5000);
    edit('words', null, { word: src, meaning: T.out, lang: 'en', bookId });
  },
};
// Frase e palavra novas já vêm com o livro que está sendo lido.
export const bookPreset = p => { if (p.startsWith('book:')) return { bookId: p.slice(5) }; const l = reading(); return l.length === 1 ? { bookId: l[0].id } : {}; };
// Livros cadastrados antes, quando a leitura tinha outro formato.
export async function migrateBooks() {
  const r = D.settings.reading;
  if (r?.genres && !r.myth) await saveSettings({ reading: { ...r, genres: [...new Set([...r.genres.filter(g => L.GENRES.some(x => x.id === g)), 'mitologia'])], myth: true } }, true);
  const map = { concluido: 'lido', abandonado: 'parei' }, old = D.books.filter(b => map[b.status] || 'startPage' in b);
  if (!old.length) return;
  await saveMany('books', old.map(({ startPage, started, finished, left, category, ...b }) => {
    const read = C.sum(D.readings.filter(r => r.bookId === b.id).map(r => +r.pages || 0)), status = map[b.status] || b.status;
    return { ...b, status, page: status === 'lido' && b.pages ? b.pages : Math.min(b.pages || Infinity, (+startPage || 0) + read), start: b.start || started || null, end: b.end || finished || left || null };
  }));
}
document.addEventListener('input', e => { const k = e.target.dataset?.tr; if (k) T[k] = e.target.value; });
// Capa que não carrega some e deixa à mostra a capa colorida com o título.
document.addEventListener('error', e => { if (e.target.matches?.('.cover img')) e.target.remove(); }, true);
