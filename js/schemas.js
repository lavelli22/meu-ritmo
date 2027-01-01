// Descrição de cada tipo de registro: campos do formulário, título e detalhe nas listas, busca e CSV.
import { D, get, save, saveSettings, remove, related } from './db.js';
import { addDays, sleepMinutes, hm, medStock, goalAt, cycleInfo } from './calc.js';
import { allGenres, newGenre, sameGenre, ownFrom, RETIRED, OTHER, STATUS, TAGS, REASONS, genre, authors } from './reading-logic.js';
import { translate, define } from './reading-api.js';
import { esc, form, ask, toast, fail, today, fRel, fDate, fShort, num, dur, plural, DOW3 } from './ui.js';

export const CATS = ['Saúde', 'Autocuidado', 'Intelectual', 'Produtividade', 'Pessoal'];
export const TASKCATS = ['Estudos', 'Trabalho', 'Casa', 'Saúde', 'Finanças', 'Pessoal'];
const merged = (base, type) => () => [...new Set([...base, ...D[type].map(r => r.category).filter(Boolean)])];
export const QUALITY = [['1', 'Péssima'], ['2', 'Ruim'], ['3', 'Regular'], ['4', 'Boa'], ['5', 'Excelente']];
export const MOOD = [['1', 'Muito baixa'], ['2', 'Baixa'], ['3', 'Média'], ['4', 'Boa'], ['5', 'Muito boa']];
export const AREAS = [['saude', 'Saúde'], ['autocuidado', 'Autocuidado'], ['intelectual', 'Intelectual'], ['produtividade', 'Produtividade'], ['disciplina', 'Disciplina'], ['pessoal', 'Desenvolvimento pessoal']];
export const AREA_HINT = { saude: 'hidratação, sono, disposição', autocuidado: 'pele e cabelo', intelectual: 'estudos, aprendizados', produtividade: 'tarefas, organização', disciplina: 'consistência dos hábitos', pessoal: 'conquistas, dificuldades, mudanças' };
export const AUTO = [['water', 'Meta de água atingida'], ['sleep', 'Sono registrado'], ['careM', 'Rotina da manhã concluída'], ['careN', 'Rotina da noite concluída'], ['train', 'Treino registrado'], ['read', 'Leitura registrada'], ['speech', 'Treino de oratória registrado']];
export const MODS = ['Musculação', 'Jump', 'Hyrox', 'Corrida', 'Luta', 'Caminhada', 'Descanso'];
export const METRICS = [['habit', 'Dias em que concluí um hábito'], ['water', 'Dias com a meta de água atingida'], ['sleep', 'Dias com sono registrado'], ['train', 'Dias de treino'], ['pages', 'Páginas lidas'], ['minutes', 'Minutos de leitura'], ['speech', 'Dias de treino de oratória'], ['care', 'Dias com rotina de autocuidado'], ['manual', 'Marcar eu mesmo a cada dia']];
export const DIARY = [['q1', 'O que mudou na minha rotina?'], ['q2', 'Qual hábito consegui incorporar?'], ['q3', 'Do que mais me orgulho?'], ['q4', 'O que ainda preciso melhorar?'], ['q5', 'Como estou me sentindo em relação à minha evolução?'], ['q6', 'Quais são minhas próximas metas?']];
export const HAIR = ['Hidratação', 'Nutrição', 'Reconstrução'];
export const CGST = [['andamento', 'Em andamento'], ['alcancada', 'Alcançada'], ['parcial', 'Alcançada em parte'], ['ajustar', 'Precisa de ajuste']];
export const lab = (opts, k) => (opts.find(o => o[0] === String(k)) || [, ''])[1];
export const daysText = d => (!d?.length || d.length === 7 ? 'todos os dias' : [1, 2, 3, 4, 5, 6, 0].filter(x => d.includes(x)).map(x => DOW3[x]).join(', '));

const notFuture = v => (v && v > today() ? 'Use hoje ou uma data passada.' : '');
const date = (x = {}) => ({ k: 'date', label: 'Data', type: 'date', required: true, def: today, check: notFuture, ...x });
const notes = (x = {}) => ({ k: 'notes', label: 'Observações', type: 'textarea', ...x });
const products = area => () => D.products.filter(p => !area || p.area === area).map(p => [p.id, p.name]);
const bookOpts = () => [...D.books].sort((a, b) => (b.status === 'lendo') - (a.status === 'lendo') || a.title.localeCompare(b.title)).map(b => [b.id, b.title]);
const name = (type, id) => get(type, id)?.name || get(type, id)?.title || '';

/* ---------- Biblioteca: categorias criadas pela pessoa ---------- */
ownFrom(() => D.settings.reading?.custom || []);
// Cria a categoria (ou devolve a que já existe com esse nome) e a inclui na cartela de gêneros.
export async function addGenre(name) {
  const old = sameGenre(name); if (old) return old.id;
  const r = D.settings.reading || {}, g = newGenre(name);
  await saveSettings({ reading: { ...r, custom: [...(r.custom || []), g], ...(r.genres ? { genres: [...r.genres, g.id] } : {}) } }, true); return g.id;
}
const NEW = '+';

/* ---------- Biblioteca: avaliação do livro e consultas na internet ---------- */
const five = [['0', '–'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']];
export const RATE = [{ k: 'rating', label: 'O quanto gostei', type: 'chips', def: '0', options: five, hint: '1 é pouco, 5 é muito.' }, { k: 'diff', label: 'Dificuldade', type: 'chips', def: '0', options: five, hint: '1 é muito fácil, 5 é muito difícil.' }, { k: 'why', label: 'Por que foi difícil', type: 'multi', options: REASONS }, { k: 'diffNote', label: 'Detalhe do motivo', type: 'textarea', rows: 2 }];
// O serviço gratuito de tradução tem limite diário de letras; aqui fica a contagem do dia.
export const used = () => { const u = D.settings.trUsage; return u?.d === today() ? u.n : 0; };
export const count = n => saveSettings({ trUsage: { d: today(), n: used() + n } }, true);
async function lookup({ v, set, out }) {
  if (!v.word) throw new Error('Escreva a palavra primeiro.');
  const fill = (k, t) => `<button type="button" data-set="${k}" data-v="${esc(t)}">${esc(t.length > 60 ? 'Usar o significado encontrado' : t)}</button>`;
  if (v.lang === 'pt') { const r = await define(v.word); if (!v.meaning) set('meaning', r.text); out(`<p class="hint">Fonte: ${esc(r.source)}. Confira se o sentido combina com a frase.</p>${v.meaning ? `<div class="quick">${fill('meaning', r.text)}</div>` : ''}`); return; }
  const r = await translate(v.word, count); if (!v.meaning) set('meaning', r.text);
  if (v.sentence && !v.sentenceTr) set('sentenceTr', (await translate(v.sentence, count)).text);
  out(`<p class="hint">Fonte: MyMemory. Pode errar: confira com a frase.</p><div class="quick">${r.alts.map(a => fill('meaning', a)).join('')}</div>`);
}

/* ---------- Finanças ---------- */
export const MONEY = [['out', 'Saída'], ['in', 'Entrada']];
const MCATS = { out: ['Mercado', 'Casa', 'Contas', 'Transporte', 'Saúde', 'Estudos', 'Lazer', 'Outros'], in: ['Salário', 'Bolsa', 'Mesada', 'Extra', 'Outros'] };
// As categorias mais usadas aparecem primeiro.
export const moneyCats = kind => { const n = {}; for (const r of D.money) if (r.kind === kind && r.category) n[r.category] = (n[r.category] || 0) + 1; return [...new Set([...Object.keys(n).sort((a, b) => n[b] - n[a]), ...MCATS[kind]])].slice(0, 9); };

/* ---------- Hábito ligado a uma área: ao concluir, o app abre a área para anotar ---------- */
export const LINKS = [['leitura', 'Biblioteca'], ['treinos', 'Treino e dieta'], ['oratoria', 'Oratória'], ['financas', 'Finanças'], ['agua', 'Água'], ['sono', 'Sono e disposição'], ['cuidado', 'Autocuidado'], ['conhecimento', 'Conhecimento do dia']];
const GUESS = [['leitura', /\b(ler|leitura|leituras|livro|livros)\b/], ['oratoria', /\b(oratoria|diccao|falar em publico|treinar a (fala|voz))\b/], ['treinos', /\b(exercicios?|treinos?|treinar|academia|musculacao|corrida|correr|caminhada|caminhar|cardio|jump|hyrox|luta|malhar)\b/], ['financas', /\b(financas|gastos|dinheiro|orcamento)\b/]];
const AUTOLINK = { water: 'agua', sleep: 'sono', careM: 'cuidado', careN: 'cuidado', train: 'treinos', read: 'leitura', speech: 'oratoria' };
export function linkOf(h) {
  if (h.auto) return AUTOLINK[h.auto] || '';
  if (h.kind === 'reduce' || h.link === 'nao') return '';
  if (h.link) return h.link;
  const n = h.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return GUESS.find(g => g[1].test(n))?.[0] || '';
}

export const SCH = {
  habits: {
    one: 'Hábito', many: 'Hábitos', icon: 'list', route: 'habitos', gender: 'o',
    fields: [
      { k: 'name', label: 'Nome', required: true, ph: 'Ex.: passar fio dental' },
      { k: 'kind', label: 'Tipo', type: 'chips', required: true, def: 'build', options: [['build', 'Criar'], ['reduce', 'Reduzir ou abandonar']] },
      { k: 'category', label: 'Categoria', type: 'combo', required: true, options: merged(CATS, 'habits'), ph: 'Escolha ou escreva' },
      { k: 'auto', label: 'Concluir sozinho com', type: 'select', none: 'Não, eu marco', options: AUTO, show: v => v.kind === 'build' && v.freq !== 'months', hint: 'O hábito é marcado a partir do que você registrar naquela área.' },
      { k: 'link', label: 'Ao concluir, abrir', type: 'select', none: 'Escolher pelo nome do hábito', options: [['nao', 'Não abrir nada'], ...LINKS], show: v => v.kind === 'build' && !v.auto, hint: 'Ex.: ao marcar “Ler”, o app abre a Biblioteca para você anotar.' },
      { k: 'freq', label: 'Frequência', type: 'chips', required: true, def: 'daily', options: [['daily', 'Todos os dias'], ['days', 'Dias escolhidos'], ['weekly', 'Vezes por semana'], ['months', 'A cada X meses']], check: (x, v) => (v.kind === 'reduce' && (x === 'weekly' || x === 'months') ? 'Para reduzir um hábito, use todos os dias ou dias escolhidos.' : '') },
      { k: 'every', label: 'Repetir a cada quantos meses', type: 'number', int: true, required: true, min: 1, max: 60, def: 2, show: v => v.freq === 'months' },
      { k: 'last', label: 'Última vez que fez', type: 'date', show: v => v.freq === 'months', check: notFuture, hint: 'A próxima data é contada a partir daqui. Em branco: fica pendente desde a data de início.' },
      { k: 'perDay', label: 'Vezes por dia', type: 'number', int: true, min: 1, max: 50, show: v => (v.freq === 'daily' || v.freq === 'days') && v.kind === 'build' && !v.auto, hint: 'Ex.: 5 para o fio dental após as refeições. Cada toque conta uma vez.' },
      { k: 'days', label: 'Dias da semana', type: 'days', required: true, def: [], show: v => v.freq === 'days' },
      { k: 'weekTarget', label: 'Meta semanal', type: 'number', required: true, min: 1, max: 100000, def: 3, show: v => v.freq === 'weekly', hint: 'Em quais dias, você decide durante a semana.' },
      { k: 'target', label: 'Meta diária', type: 'number', min: 0.1, max: 100000, show: v => (v.freq === 'daily' || v.freq === 'days') && v.kind === 'build' && !v.auto && !(v.perDay > 1), hint: 'Em branco: basta marcar como feito.' },
      { k: 'limit', label: 'Limite por dia', type: 'number', min: 0, max: 100000, show: v => v.kind === 'reduce', hint: 'Em branco: o objetivo é evitar. Com número: até esse valor conta como dentro do limite.' },
      { k: 'unit', label: 'Unidade', ph: 'Ex.: minutos, páginas, vezes', show: v => !v.auto && v.freq !== 'months' && !(v.perDay > 1) },
      { k: 'time', label: 'Horário desejado', type: 'time' },
      { k: 'remind', type: 'toggle', label: 'Lembrete', text: 'Incluir nos lembretes', show: v => !!v.time },
      { k: 'start', label: 'Data de início', type: 'date', required: true, def: today }, notes(),
    ],
    to: r => ({ ...r, weekTarget: r.freq === 'weekly' ? r.target : undefined, target: r.freq === 'weekly' ? null : r.target, perDay: r.counter ? r.target : undefined }),
    from: v => {
      const { weekTarget, perDay, ...r } = v, counter = perDay > 1;
      return { ...r, counter, unit: counter ? 'vezes' : v.unit, target: v.freq === 'weekly' ? weekTarget : counter ? perDay : v.target };
    },
    title: r => r.name, sub: r => `${r.category} · ${habitFreq(r)}`,
  },
  water: {
    one: 'Registro de água', many: 'Hidratação', icon: 'drop', route: 'agua',
    fields: [{ k: 'ml', label: 'Quantidade', type: 'number', int: true, required: true, min: 1, max: 5000, unit: 'ml' }, date(), { k: 'time', label: 'Horário', type: 'time', required: true, def: () => hm(new Date()) }],
    title: r => `${num(r.ml)} ml`, sub: r => `${fRel(r.date)} · ${r.time}`,
  },
  sleep: {
    one: 'Registro de sono', many: 'Sono', icon: 'moon', route: 'sono',
    fields: [
      date({ label: 'Dia em que você acordou' }),
      { k: 'kind', label: 'Tipo', type: 'chips', required: true, def: 'noite', options: [['noite', 'Sono principal'], ['cochilo', 'Cochilo']] },
      { k: 'bed', label: 'Dormiu às', type: 'time', required: true }, { k: 'wake', label: 'Acordou às', type: 'time', required: true, check: (x, v) => (x && x === v.bed ? 'Os dois horários são iguais.' : ''), hint: 'A duração é calculada sozinha, mesmo passando da meia-noite.' },
      { k: 'quality', label: 'Qualidade', type: 'chips', options: QUALITY }, notes(),
    ],
    title: r => dur(sleepMinutes(r.bed, r.wake)) + (r.kind === 'cochilo' ? ' (cochilo)' : ''), sub: r => `${fRel(r.date)} · ${r.bed} às ${r.wake}${r.quality ? ' · ' + lab(QUALITY, r.quality) : ''}`,
    check: (v, id) => (v.kind === 'noite' && D.sleep.some(s => s.id !== id && s.date === v.date && s.kind !== 'cochilo') ? 'Já existe um sono principal neste dia. Edite aquele registro ou marque este como cochilo.' : ''),
  },
  mood: {
    one: 'Disposição', many: 'Disposição', icon: 'mood', route: 'sono',
    fields: [date(), { k: 'level', label: 'Disposição durante o dia', type: 'chips', required: true, options: MOOD }, notes()],
    title: r => 'Disposição ' + lab(MOOD, r.level).toLowerCase(), sub: r => fRel(r.date) + (r.notes ? ' · ' + r.notes : ''),
    check: (v, id) => (D.mood.some(s => s.id !== id && s.date === v.date) ? 'Este dia já tem disposição registrada. Edite aquele registro.' : ''),
  },
  careSteps: {
    one: 'Etapa da rotina', many: 'Etapas da rotina', icon: 'face', route: 'cuidado',
    fields: [
      { k: 'name', label: 'Etapa', required: true, ph: 'Ex.: sérum' }, { k: 'period', label: 'Rotina', type: 'chips', required: true, def: 'manha', options: [['manha', 'Manhã'], ['noite', 'Noite']] },
      { k: 'productId', label: 'Produto usado', type: 'select', none: 'Nenhum', options: products() },
      { k: 'days', label: 'Dias', type: 'days', def: [], hint: 'Nenhum marcado: todos os dias.' },
      { k: 'optional', type: 'toggle', label: 'Quando aplicável', text: 'Só quando aplicável (não conta como pendente)' },
      { k: 'order', label: 'Posição na lista', type: 'number', int: true, min: 0, max: 99 }, { k: 'start', label: 'Vale a partir de', type: 'date', def: today }, { k: 'end', label: 'Vale até', type: 'date' },
    ],
    title: r => r.name, sub: r => `${r.period === 'manha' ? 'Manhã' : 'Noite'} · ${daysText(r.days)}${r.productId ? ' · ' + name('products', r.productId) : ''}`,
  },
  careLogs: {
    one: 'Cuidado', many: 'Histórico de cuidados', icon: 'face', route: 'cuidado',
    fields: [date(), { k: 'stepId', label: 'Etapa', type: 'select', required: true, options: () => D.careSteps.map(s => [s.id, `${s.name} (${s.period === 'manha' ? 'manhã' : 'noite'})`]) }, { k: 'status', label: 'Situação', type: 'chips', required: true, def: 'done', options: [['done', 'Feito'], ['missed', 'Não feito']] }, notes()],
    title: r => name('careSteps', r.stepId), sub: r => `${fRel(r.date)} · ${r.status === 'done' ? 'feito' : 'não feito'}`,
    check: (v, id) => (D.careLogs.some(s => s.id !== id && s.date === v.date && s.stepId === v.stepId) ? 'Esta etapa já tem registro neste dia.' : ''),
  },
  products: {
    one: 'Produto', many: 'Produtos', icon: 'face', route: 'cuidado',
    fields: [
      { k: 'name', label: 'Nome', required: true }, { k: 'brand', label: 'Marca' },
      { k: 'area', label: 'Uso', type: 'chips', required: true, def: 'pele', options: [['pele', 'Pele'], ['cabelo', 'Cabelo'], ['corpo', 'Corpo']] },
      { k: 'frequency', label: 'Frequência de uso', type: 'combo', options: ['Todos os dias', 'Manhã e noite', 'Dias alternados', '1x por semana'] },
      { k: 'level', label: 'Quanto resta', type: 'number', int: true, min: 0, max: 100, unit: '%', def: 100 }, { k: 'lowAt', label: 'Avisar quando chegar a', type: 'number', int: true, min: 0, max: 100, unit: '%', def: 20 },
      { k: 'opened', label: 'Aberto em', type: 'date' }, { k: 'expires', label: 'Validade', type: 'date' }, notes(),
    ],
    title: r => r.name, sub: r => [r.brand, r.frequency, r.level !== null ? `resta ${r.level}%` : ''].filter(Boolean).join(' · '),
  },
  skinNotes: { one: 'Observação da pele', many: 'Observações da pele', icon: 'note', route: 'cuidado', fields: [date(), { k: 'text', label: 'Como está a pele?', type: 'textarea', required: true, rows: 4 }], title: r => r.text, sub: r => fRel(r.date) },
  hairPlan: {
    one: 'Cuidado capilar', many: 'Cronograma capilar', icon: 'cal', route: 'cuidado', seg: 'cabelo',
    fields: [date({ check: null }), { k: 'kind', label: 'Etapa', type: 'chips', required: true, options: HAIR }, { k: 'productId', label: 'Produto', type: 'select', none: 'Nenhum', options: products('cabelo') }, { k: 'done', type: 'toggle', label: 'Feito', text: 'Já foi feito', check: (x, v) => (x && v.date > today() ? 'Uma data futura não pode estar feita.' : '') }, notes()],
    title: r => r.kind, sub: r => `${fRel(r.date)} · ${r.done ? 'feito' : r.date < today() ? 'sem registro' : 'planejado'}`,
  },
  hairEvents: {
    one: 'Procedimento capilar', many: 'Cortes, coloração e química', icon: 'face', route: 'cuidado', seg: 'cabelo',
    fields: [{ k: 'kind', label: 'Tipo', type: 'chips', required: true, options: ['Corte', 'Coloração', 'Química', 'Outro'] }, date(), { k: 'title', label: 'O que foi feito', required: true, ph: 'Ex.: corte em camadas, tom usado' }, { k: 'who', label: 'Profissional ou salão' }, notes()],
    title: r => `${r.kind}: ${r.title}`, sub: r => fDate(r.date) + (r.who ? ' · ' + r.who : ''),
  },
  meds: {
    one: 'Item', many: 'Suplementos e medicações', icon: 'pill', route: 'medicacoes',
    fields: [
      { k: 'name', label: 'Nome', required: true }, { k: 'kind', label: 'Tipo', type: 'chips', required: true, def: 'Suplemento', options: ['Suplemento', 'Medicamento'] },
      { k: 'dose', label: 'Dose, como foi orientada', required: true, ph: 'Copie da receita ou orientação' },
      { k: 'freq', label: 'Frequência', type: 'chips', required: true, def: 'diario', options: [['diario', 'Todos os dias'], ['dias', 'Dias escolhidos'], ['intervalo', 'A cada X dias'], ['demanda', 'Quando necessário']] },
      { k: 'days', label: 'Dias da semana', type: 'days', required: true, def: [], show: v => v.freq === 'dias' }, { k: 'interval', label: 'A cada quantos dias', type: 'number', int: true, required: true, min: 1, max: 365, show: v => v.freq === 'intervalo' },
      { k: 'times', label: 'Horários', type: 'times', show: v => v.freq !== 'demanda' }, { k: 'remind', type: 'toggle', label: 'Lembrete', text: 'Incluir nos lembretes', show: v => v.freq !== 'demanda' && v.times?.length > 0 },
      { k: 'units', label: 'Unidades por uso', type: 'number', required: true, min: 0.01, max: 1000, def: 1, hint: 'Quantas cápsulas, comprimidos ou ml saem do estoque a cada uso.' },
      { k: 'stock', label: 'Estoque atual', type: 'number', min: 0, max: 100000, hint: 'Em branco: sem controle de estoque.' }, { k: 'lowDays', label: 'Avisar quando restar para', type: 'number', int: true, min: 0, max: 90, unit: 'dias', def: 7 },
      { k: 'start', label: 'Início', type: 'date', required: true, def: today }, { k: 'end', label: 'Fim', type: 'date', check: (x, v) => (x && x < v.start ? 'O fim vem antes do início.' : '') }, { k: 'by', label: 'Profissional responsável' }, notes(),
    ],
    to: r => ({ ...r, stock: r.id ? medStock(D, r) : r.stock }),
    // Só recomeça a contagem se o estoque foi mesmo alterado no formulário.
    from: (v, old) => (old && v.stock === medStock(D, old) ? { ...v, stock: old.stock, stockAt: old.stockAt } : { ...v, stockAt: Date.now() }),
    title: r => r.name, sub: r => `${r.dose} · ${r.freq === 'demanda' ? 'quando necessário' : (r.freq === 'intervalo' ? `a cada ${plural(r.interval, 'dia', 'dias')}` : daysText(r.freq === 'dias' ? r.days : [])) + (r.times?.length ? ' · ' + r.times.join(', ') : '')}`,
  },
  medLogs: {
    one: 'Registro de uso', many: 'Histórico de uso', icon: 'pill', route: 'medicacoes',
    fields: [{ k: 'medId', label: 'Item', type: 'select', required: true, options: () => D.meds.map(m => [m.id, m.name]) }, date(), { k: 'takenAt', label: 'Horário real', type: 'time', def: () => hm(new Date()) }, { k: 'status', label: 'Situação', type: 'chips', required: true, def: 'taken', options: [['taken', 'Tomado'], ['skipped', 'Não tomado']] }, { k: 'units', label: 'Unidades usadas', type: 'number', min: 0, max: 1000, def: 1, show: v => v.status === 'taken' }, notes()],
    title: r => name('meds', r.medId), sub: r => `${fRel(r.date)} · ${r.status === 'taken' ? 'tomado' + (r.takenAt ? ' às ' + r.takenAt : '') : 'não tomado'}${r.slot ? ` · previsto ${r.slot}` : ''}`,
  },
  books: {
    one: 'Livro', many: 'Livros', icon: 'book', route: 'leitura',
    fields: [
      { k: 'title', label: 'Título', required: true }, { k: 'author', label: 'Autor', hint: 'Mais de um? Separe com ponto e vírgula.' },
      { k: 'status', label: 'Situação', type: 'chips', required: true, def: 'lendo', options: Object.entries(STATUS) },
      { k: 'pages', label: 'Total de páginas', type: 'number', int: true, min: 0, max: 20000 }, { k: 'page', label: 'Página atual', type: 'number', int: true, min: 0, max: 20000, check: (x, v) => (x && v.pages && x > v.pages ? 'É maior que o total de páginas.' : ''), hint: 'A página informada aqui não conta como leitura de hoje. Para contar, use “Registrar leitura”.' },
      { k: 'genre', label: 'Gênero ou categoria', type: 'select', none: 'Escolher', options: () => [...[...allGenres(), ...RETIRED.filter(g => D.books.some(b => b.genre === g.id)), OTHER].map(g => [g.id, g.name]), [NEW, '+ Criar categoria nova']] },
      { k: 'newGenre', label: 'Nome da categoria', required: true, ph: 'Ex.: Dark romance', show: v => v.genre === NEW, check: x => (x && x.length > 40 ? 'Use até 40 letras.' : '') },
      { k: 'start', label: 'Início', type: 'date', check: notFuture, show: v => v.status !== 'quero' }, { k: 'end', label: 'Fim', type: 'date', show: v => v.status === 'lido' || v.status === 'parei', check: (x, v) => (x && v.start && x < v.start ? 'O fim vem antes do início.' : notFuture(x)), hint: 'Sem a data do fim, o livro lido entra só no ranking “Sempre”.' },
      ...RATE.map(f => ({ ...f, show: v => v.status !== 'quero' })), notes({ label: 'Anotações' }),
    ],
    before: async ({ newGenre, ...v }) => ({ ...v, genre: v.genre === NEW ? await addGenre(newGenre) : v.genre }),
    from: v => ({ ...v, page: v.status === 'lido' && v.pages ? v.pages : v.page || 0, pages: v.pages || 0, rating: +v.rating || 0, diff: +v.diff || 0 }),
    title: r => r.title, sub: r => [authors(r).join(', '), STATUS[r.status], genre(r.genre)?.name].filter(Boolean).join(' · '),
  },
  readings: {
    one: 'Leitura', many: 'Diário de leitura', icon: 'book', route: 'leitura', gender: 'a',
    fields: [{ k: 'bookId', label: 'Livro', type: 'select', required: true, options: () => D.books.map(b => [b.id, b.title]) }, date(), { k: 'pages', label: 'Páginas lidas', type: 'number', int: true, min: 0, max: 20000 }, { k: 'minutes', label: 'Tempo de leitura', type: 'number', int: true, min: 0, max: 1440, unit: 'min' }, notes({ label: 'O que achou' })],
    title: r => name('books', r.bookId) || 'Livro excluído', sub: r => [fRel(r.date), r.pages ? plural(r.pages, 'página', 'páginas') : '', r.minutes ? dur(r.minutes) : '', r.notes].filter(Boolean).join(' · '),
  },
  quotes: {
    one: 'Frase', many: 'Frases', icon: 'quote', route: 'leitura', gender: 'a',
    fields: [
      { k: 'text', label: 'Frase', type: 'textarea', required: true, rows: 4 }, { k: 'bookId', label: 'Livro', type: 'select', none: 'Sem livro', options: bookOpts }, { k: 'page', label: 'Página' },
      { k: 'tag', label: 'Etiqueta', type: 'combo', options: () => [...new Set([...D.quotes.map(q => q.tag).filter(Boolean), ...TAGS])].slice(0, 10) }, { k: 'fav', type: 'toggle', label: 'Favorita', text: 'Favorita, com marca-texto' },
      { k: 'tr', label: 'Tradução', type: 'textarea', hint: 'Só se a frase estiver em inglês.' },
      { type: 'action', label: 'Traduzir do inglês', wait: 'Traduzindo…', run: async ({ v, set, out }) => { if (!v.text) throw new Error('Escreva a frase primeiro.'); set('tr', (await translate(v.text, count)).text); out('<p class="hint">Fonte: MyMemory. Confira: o serviço pode errar.</p>'); } },
    ],
    title: r => r.text, sub: r => [name('books', r.bookId), r.page && 'p. ' + r.page, r.tag].filter(Boolean).join(' · ') || 'Sem livro',
  },
  words: {
    one: 'Palavra', many: 'Palavras', icon: 'word', route: 'leitura', gender: 'a',
    fields: [
      { k: 'lang', label: 'Idioma', type: 'chips', required: true, def: 'pt', options: [['pt', 'Português'], ['en', 'Inglês']] }, { k: 'word', label: 'Palavra', required: true }, { k: 'sentence', label: 'Frase em que apareceu', type: 'textarea' }, { k: 'bookId', label: 'Livro', type: 'select', none: 'Sem livro', options: bookOpts },
      { type: 'action', label: 'Buscar o significado', run: lookup },
      { k: 'meaning', label: 'Significado', type: 'textarea', hint: 'Escreva ou corrija à vontade. Sem significado, a palavra não entra nos cartões.' }, { k: 'sentenceTr', label: 'Tradução da frase', type: 'textarea', show: v => v.lang === 'en' },
    ],
    from: v => ({ due: today(), box: 0, ...v }),
    title: r => r.word, sub: r => [r.meaning || 'sem significado ainda', name('books', r.bookId)].filter(Boolean).join(' · '),
  },
  speechDays: {
    one: 'Dia de oratória', many: 'Treinos de oratória', icon: 'mic', route: 'oratoria',
    fields: [date(), { k: 'n', label: 'Exercícios feitos', type: 'number', int: true, required: true, min: 1, max: 999 }],
    title: r => plural(r.n || 0, 'exercício', 'exercícios'), sub: r => [fRel(r.date), r.done?.length ? plural(r.done.length, 'sessão da trilha', 'sessões da trilha') : ''].filter(Boolean).join(' · '),
    check: (v, id) => (D.speechDays.some(s => s.id !== id && s.date === v.date) ? 'Este dia já tem registro de oratória.' : ''),
  },
  money: {
    one: 'Lançamento', many: 'Lançamentos', icon: 'money', route: 'financas',
    fields: [
      { k: 'value', label: 'Valor em reais', type: 'number', required: true, min: 0.01, max: 99999999, ph: '0,00' }, { k: 'kind', label: 'Tipo', type: 'chips', required: true, def: 'out', options: MONEY },
      { k: 'category', label: 'Categoria', type: 'combo', options: () => moneyCats('out') }, { k: 'title', label: 'Descrição', ph: 'Ex.: farmácia, bolsa de estudos' }, date({ check: null }),
      { k: 'repeat', type: 'toggle', label: 'Fixo', text: 'Repete todo mês', hint: 'No mês seguinte, um toque lança todos os fixos.' },
    ],
    from: v => ({ ...v, value: Math.round(v.value * 100) / 100, day: +v.date.slice(8) }),
    title: r => r.title || r.category || (r.kind === 'in' ? 'Entrada' : 'Saída'), sub: r => [fRel(r.date), r.title && r.category, r.repeat && 'fixo'].filter(Boolean).join(' · '),
  },
  knowledge: { one: 'Conhecimento', many: 'Conhecimento do dia', icon: 'bulb', route: 'conhecimento', fields: [{ k: 'kind', label: 'Tipo', type: 'chips', required: true, def: 'Aprendizado', options: ['Conceito', 'Curiosidade', 'Ideia', 'Aprendizado'] }, { k: 'title', label: 'Título', required: true }, { k: 'text', label: 'Detalhes', type: 'textarea', rows: 5 }, { k: 'source', label: 'Fonte' }, date()], title: r => r.title, sub: r => `${r.kind} · ${fRel(r.date)}` },
  tasks: {
    one: 'Tarefa', many: 'Tarefas', icon: 'check', route: 'agenda',
    fields: [
      { k: 'title', label: 'Tarefa', required: true }, date({ label: 'Dia', check: null }), { k: 'top', type: 'toggle', label: 'Top 3', text: 'Top 3 do dia', check: (x, v) => (x && D.tasks.filter(t => t.top && t.date === v.date && t.id !== editing).length >= 3 ? 'Este dia já tem três tarefas no Top 3.' : '') },
      { k: 'priority', label: 'Prioridade', type: 'chips', required: true, def: 'normal', options: [['alta', 'Alta'], ['normal', 'Normal'], ['baixa', 'Baixa']] }, { k: 'category', label: 'Categoria', type: 'combo', options: merged(TASKCATS, 'tasks') },
      { k: 'time', label: 'Horário', type: 'time' }, { k: 'remind', type: 'toggle', label: 'Lembrete', text: 'Incluir nos lembretes', show: v => !!v.time }, { k: 'due', label: 'Prazo final', type: 'date' }, notes(),
    ],
    title: r => r.title, sub: r => [fRel(r.date), r.time, r.category, r.priority === 'alta' ? 'prioridade alta' : '', r.due ? 'prazo ' + fShort(r.due) : ''].filter(Boolean).join(' · '),
  },
  notes: { one: 'Anotação', many: 'Anotações e ideias', icon: 'note', route: 'agenda', fields: [{ k: 'kind', label: 'Tipo', type: 'chips', required: true, def: 'Anotação', options: ['Anotação', 'Ideia'] }, { k: 'title', label: 'Título', required: true }, { k: 'text', label: 'Texto', type: 'textarea', rows: 6 }, date()], title: r => r.title, sub: r => `${r.kind} · ${fRel(r.date)}` },
  exercises: { one: 'Exercício', many: 'Exercícios', icon: 'run', route: 'treinos', fields: [{ k: 'kind', label: 'Atividade', type: 'combo', required: true, options: () => [...new Set([...D.exercises.map(e => e.kind), 'Caminhada', 'Musculação', 'Corrida', 'Alongamento', 'Dança', 'Bicicleta'])].slice(0, 8) }, date(), { k: 'minutes', label: 'Duração', type: 'number', int: true, min: 1, max: 1440, unit: 'min' }, { k: 'effort', label: 'Como foi o esforço', type: 'chips', options: ['Leve', 'Moderado', 'Intenso'] }, notes()], title: r => r.kind, sub: r => [fRel(r.date), r.minutes ? dur(r.minutes) : '', r.effort].filter(Boolean).join(' · ') },
  measures: { one: 'Evolução física', many: 'Evolução física', icon: 'scale', route: 'treinos', fields: [date(), { k: 'weight', label: 'Peso', type: 'number', min: 1, max: 500, unit: 'kg' }, { k: 'fat', label: 'Gordura', type: 'number', min: 1, max: 80, unit: '%' }, { k: 'muscle', label: 'Massa muscular', type: 'number', min: 1, max: 200, unit: 'kg' }, { k: 'waist', label: 'Cintura', type: 'number', min: 1, max: 400, unit: 'cm' }, { k: 'hip', label: 'Quadril', type: 'number', min: 1, max: 400, unit: 'cm' }, { k: 'arm', label: 'Braço', type: 'number', min: 1, max: 200, unit: 'cm' }, { k: 'thigh', label: 'Coxa', type: 'number', min: 1, max: 200, unit: 'cm' }, notes({ label: 'Força, fôlego, flexibilidade', hint: 'Ex.: subi a escada sem cansar. Medidas são opcionais e o app não define peso ideal.', check: (x, v) => (!x && ![v.weight, v.fat, v.muscle, v.waist, v.hip, v.arm, v.thigh].some(Boolean) ? 'Preencha ao menos um campo.' : '') })], title: r => [r.weight && `${num(r.weight, 1)} kg`, r.fat && `gordura ${num(r.fat, 1)}%`, r.muscle && `massa muscular ${num(r.muscle, 1)} kg`, r.waist && `cintura ${num(r.waist, 1)}`, r.hip && `quadril ${num(r.hip, 1)}`, r.arm && `braço ${num(r.arm, 1)}`, r.thigh && `coxa ${num(r.thigh, 1)}`].filter(Boolean).join(' · ') || r.notes, sub: r => fDate(r.date) },
  fitDays: {
    one: 'Dia de treino', many: 'Dias de treino', icon: 'run', route: 'treinos',
    fields: [date(), { k: 'mod', label: 'Treinei', type: 'multi', options: MODS }, { k: 'cardio', label: 'Cardio', type: 'number', min: 0, max: 1440, unit: 'min' }, { k: 'km', label: 'Corrida', type: 'number', min: 0, max: 500, unit: 'km' }, { k: 'min', label: 'Tempo da corrida', type: 'number', min: 0, max: 1440, unit: 'min' }, { k: 'prot', label: 'Proteína fora do cardápio', type: 'number', min: 0, max: 500, unit: 'g' }, { k: 'food', label: 'Alimentação (1 a 5)', type: 'chips', options: ['1', '2', '3', '4', '5'] }, { k: 'rec', label: 'Recuperação muscular (1 a 5)', type: 'chips', options: ['1', '2', '3', '4', '5'] }],
    title: r => fRel(r.date), sub: r => [(r.mod || []).join(', '), r.cardio ? `${num(r.cardio)} min de cardio` : '', r.km ? `${num(r.km, 1)} km` : ''].filter(Boolean).join(' · '),
    check: (v, id) => (D.fitDays.some(s => s.id !== id && s.date === v.date) ? 'Este dia já tem registro. Abra-o em Treino e dieta.' : ''),
  },
  liftLogs: { one: 'Carga', many: 'Cargas dos treinos', icon: 'run', route: 'treinos', fields: [date(), { k: 'name', label: 'Exercício' }, { k: 'text', label: 'Séries concluídas (kg×reps)' }, { k: 'rir', label: 'RIR' }, { k: 'rpe', label: 'RPE' }, { k: 'pain', label: 'Dor ou desconforto' }, { k: 'obs', label: 'Observações' }], to: r => ({ ...r, text: (r.sets || []).filter(s => s?.ok).map(s => `${num(s.kg || 0, 2)}×${num(s.rep || 0)}`).join(' | ') }), title: r => r.name, sub: r => fRel(r.date) },
  mealLogs: { one: 'Refeição', many: 'Refeições', icon: 'leaf', route: 'treinos', fields: [date(), { k: 'meal', label: 'Refeição', options: [['0', 'Café da manhã'], ['1', 'Almoço'], ['2', 'Lanche'], ['3', 'Jantar']] }, { k: 'kcal', label: 'Energia (kcal)' }, { k: 'prot', label: 'Proteína (g)' }, { k: 'carb', label: 'Carboidrato (g)' }, { k: 'gord', label: 'Gordura (g)' }], title: r => `${num(r.kcal)} kcal`, sub: r => fRel(r.date) },
  goals: {
    one: 'Meta', many: 'Metas e desafios', icon: 'flag', route: 'metas',
    fields: [
      { k: 'title', label: 'Meta', required: true, ph: 'Ex.: ler com calma' }, { k: 'length', label: 'Duração', type: 'chips', required: true, def: '21', options: [['7', '7 dias'], ['21', '21 dias'], ['30', '30 dias'], ['90', '90 dias'], ['x', 'Outra']] }, { k: 'custom', label: 'Quantos dias', type: 'number', int: true, required: true, min: 1, max: 366, show: v => v.length === 'x' },
      { k: 'metric', label: 'O que conta', type: 'select', required: true, options: METRICS, def: 'habit' }, { k: 'habitId', label: 'Hábito', type: 'select', required: true, options: () => D.habits.map(h => [h.id, h.name]), show: v => v.metric === 'habit' },
      { k: 'target', label: 'Quanto quer alcançar', type: 'number', required: true, min: 1, max: 100000, hint: 'Deixe folga: 17 de 21 dias já é um ritmo consistente.', check: (x, v) => (['habit', 'water', 'sleep', 'train', 'speech', 'care', 'manual'].includes(v.metric) && x > +(v.length === 'x' ? v.custom : v.length) ? 'É mais do que os dias da meta.' : '') },
      { k: 'start', label: 'Início', type: 'date', required: true, def: today }, { k: 'category', label: 'Categoria', type: 'combo', options: CATS }, { k: 'reward', label: 'Recompensa simbólica', ph: 'Ex.: um banho demorado' }, notes(),
    ],
    to: r => ({ ...r, length: r.days ? ([7, 21, 30, 90].includes(r.days) ? String(r.days) : 'x') : undefined, custom: r.days }),
    from: v => { const { length, custom, ...r } = v; return { ...r, days: length === 'x' ? custom : +length }; },
    title: r => r.title, sub: r => `${plural(r.days, 'dia', 'dias')} · início ${fShort(r.start)}`,
  },
  wins: { one: 'Marco', many: 'Conquistas e mudanças', icon: 'star', route: 'jornada', fields: [{ k: 'kind', label: 'Tipo', type: 'chips', required: true, def: 'Conquista', options: ['Conquista', 'Mudança percebida', 'Dificuldade'] }, { k: 'text', label: 'O que aconteceu?', type: 'textarea', required: true }, { k: 'area', label: 'Área', type: 'select', options: AREAS }, date()], title: r => r.text, sub: r => `${r.kind} · ${fRel(r.date)}` },
  diary: { one: 'Diário de evolução', many: 'Diário de evolução', icon: 'note', route: 'jornada', fields: [date(), ...DIARY.map(([k, label], i) => ({ k, label, type: 'textarea', ...(i ? {} : { check: (x, v) => (DIARY.some(q => v[q[0]]) ? '' : 'Responda ao menos uma pergunta.') }) }))], title: r => DIARY.map(q => r[q[0]]).find(Boolean) || 'Diário', sub: r => fRel(r.date) },
  cycles: { one: 'Ciclo de 90 dias', many: 'Ciclos de 90 dias', icon: 'journey', route: 'jornada', fields: [{ k: 'title', label: 'Nome do ciclo', required: true, def: 'Minha evolução' }, date({ k: 'start', label: 'Dia 1', hint: 'Avaliações no início e nos dias 30, 60 e 90.' }), notes({ label: 'Por que estou começando?' })], title: r => r.title, sub: r => `${fDate(r.start)} a ${fDate(cycleInfo(r, today()).end)}` },
  cycleGoals: { one: 'Meta do ciclo', many: 'Metas do ciclo', icon: 'flag', route: 'jornada', fields: [{ k: 'title', label: 'O que planejei', required: true }, { k: 'area', label: 'Área', type: 'select', options: AREAS }, { k: 'status', label: 'Situação', type: 'chips', required: true, def: 'andamento', options: CGST }, { k: 'result', label: 'Resultado alcançado', type: 'textarea' }], title: r => r.title, sub: r => [lab(AREAS, r.area), lab(CGST, r.status)].filter(Boolean).join(' · ') },
  assessments: {
    one: 'Avaliação', many: 'Avaliações', icon: 'journey', route: 'jornada',
    fields: [
      date(), { type: 'head', label: 'Como você avalia cada área hoje?', hint: '1 = precisa de muita atenção · 5 = muito bem. É a sua percepção, não uma nota do app.' },
      ...AREAS.map(([k, l]) => ({ k: 'r_' + k, label: l, type: 'chips', options: ['1', '2', '3', '4', '5'], hint: AREA_HINT[k] })),
      { type: 'head', label: 'Em palavras' }, { k: 'achieved', label: 'Conquistas', type: 'textarea' }, { k: 'hard', label: 'Dificuldades', type: 'textarea' }, { k: 'changed', label: 'Mudanças percebidas', type: 'textarea' },
      { k: 'photos', label: 'Fotos', type: 'photos', def: [], hint: 'Ficam só neste aparelho e no backup que você exportar.' },
    ],
    title: r => (+r.stage ? `Avaliação de ${r.stage} dias` : 'Avaliação inicial'), sub: r => fDate(r.date),
    check: (v, id) => (AREAS.some(a => v['r_' + a[0]]) || v.achieved || v.hard || v.changed || v.photos?.length ? '' : 'Preencha ao menos uma área, um texto ou uma foto.'),
  },
  periods: {
    one: 'Menstruação', many: 'Menstruações', icon: 'cycle', route: 'menstrual', gender: 'a',
    fields: [{ k: 'start', label: 'Primeiro dia', type: 'date', required: true, def: today, check: notFuture }, { k: 'end', label: 'Último dia', type: 'date', check: notFuture, hint: 'Deixe em branco se ainda não terminou.' }, notes()],
    title: r => fDate(r.start) + (r.end ? ' a ' + fDate(r.end) : ''), sub: r => (r.end ? plural(Math.round((new Date(r.end) - new Date(r.start)) / 864e5) + 1, 'dia', 'dias') : 'sem data de término'),
    check: (v, id) => (v.end && v.end < v.start ? 'O último dia não pode ser antes do primeiro.' : D.periods.some(p => p.id !== id && v.start <= (p.end || p.start) && (v.end || v.start) >= p.start) ? 'Já existe um registro nessas datas.' : ''),
  },
  periodDays: {
    one: 'Sintomas do dia', many: 'Sintomas do ciclo', icon: 'cycle', route: 'menstrual',
    fields: [{ k: 'date', label: 'Data', type: 'date', required: true, def: today, check: notFuture },
      { k: 'flow', label: 'Fluxo', type: 'chips', options: ['Escape', 'Leve', 'Moderado', 'Intenso'] },
      { k: 'cramp', label: 'Cólica', type: 'chips', options: ['Sem', 'Leve', 'Moderada', 'Forte'] },
      { k: 'tags', label: 'Sintomas', type: 'multi', options: ['Dor de cabeça', 'Inchaço', 'Acne', 'Seios doloridos', 'Dor lombar', 'Enjoo', 'Cansaço', 'Irritabilidade', 'Tristeza', 'Vontade de doce'] },
      { k: 'symptoms', label: 'Outros sintomas', ph: 'Escreva o que não está na lista' }, notes({ check: (x, v) => (!x && !v.flow && !v.cramp && !v.tags?.length && !v.symptoms ? 'Preencha ao menos um campo.' : '') })],
    check: (v, id) => (D.periodDays.some(p => p.id !== id && p.date === v.date) ? 'Este dia já tem anotação. Toque nele no calendário para editar.' : ''),
    title: r => fDate(r.date), sub: r => [r.flow && 'fluxo ' + r.flow.toLowerCase(), r.cramp && 'cólica: ' + r.cramp.toLowerCase(), (r.tags || []).join(', ').toLowerCase(), r.symptoms].filter(Boolean).join(' · '),
  },
  habitLogs: { one: 'Marcação', many: 'Marcações de hábitos', icon: 'check', route: 'habitos', fields: [], title: r => name('habits', r.habitId), sub: r => `${fRel(r.date)} · ${r.status === 'done' ? 'feito' : 'não feito'}` },
  goalLogs: { one: 'Marcação de meta', many: 'Marcações de metas', icon: 'flag', route: 'metas', fields: [], title: r => name('goals', r.goalId), sub: r => fRel(r.date) },
};
export function habitFreq(h) {
  const u = h.unit ? ' ' + h.unit : '';
  if (h.freq === 'weekly') return `${num(h.target, 1)}${u || 'x'} por semana`;
  if (h.freq === 'months') return `a cada ${plural(h.every, 'mês', 'meses')}`;
  if (h.counter) return `${h.freq === 'days' ? daysText(h.days) : 'todos os dias'} · ${num(h.target)} vezes por dia`;
  const f = h.freq === 'days' ? daysText(h.days) : 'todos os dias';
  return f + (h.kind === 'reduce' && h.limit !== null && h.limit !== undefined ? ` · até ${num(h.limit, 1)}${u}` : h.target ? ` · ${num(h.target, 1)}${u}` : '');
}

let editing = null;
// Abre o formulário de qualquer tipo, para criar ou editar.
export function edit(type, id, preset = {}, after) {
  const s = SCH[type], old = id ? get(type, id) : null;
  editing = id || null;
  const base = old || preset;
  return form({
    title: old ? `Editar: ${s.one.toLowerCase()}` : s.one, fields: s.fields, values: s.to ? s.to(base) : base,
    intro: type === 'meds' ? '<p class="hint box">O app só organiza o que você cadastrar. Dose, horário e mudança de tratamento são definidos com quem acompanha você.</p>' : '',
    onSave: async v => {
      const bad = s.check?.(v, id);
      if (bad) { toast(bad, null, null, 5000); return false; }
      if (s.before) v = await s.before(v);
      const rec = await save(type, { ...preset, ...old, ...(s.from ? s.from(v, old) : v) });
      toast(old ? 'Alteração salva' : 'Registro salvo'); after?.(rec);
    },
    onDelete: old ? () => del(type, id) : null,
  });
}
export async function del(type, id) {
  const n = related(type, id).length;
  if (!(await ask('Excluir?', n ? `Junto com este item serão excluídos ${plural(n, 'registro ligado', 'registros ligados')} a ele.` : 'Este registro será excluído.', 'Excluir', true))) return false;
  try { const undo = await remove(type, id); toast('Excluído', 'Desfazer', () => undo().catch(fail)); return true; } catch (e) { fail(e); return false; }
}
