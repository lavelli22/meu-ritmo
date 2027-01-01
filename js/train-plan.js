// Cronograma: semana de treinos, blocos curtos, mobilidade e evolução da corrida até os 10 km. Só dados e contas, sem tela.
import { weekStart, addDays, diffDays, dow } from './calc.js';

/* ================= CORRIDA =================
   Sete dias por semana. Três dias puxam (intervalado, ritmo e longão) e quatro são leves e curtos: eles fazem o papel do descanso.
   O longão nunca cresce mais de 10% sobre o maior das semanas anteriores, e a cada quatro semanas há uma de alívio.
   Cada linha: fase, intervalado, ritmo e os km de segunda a domingo. */
const INT = { easy: 'leve', test: 'teste' };
const R = [
  ['Base', '6× (1 min rápido + 2 min leve)', '15 min moderado', [5, 4, 5, 3, 2.5, 5.5, 2]],
  ['Base', '7× (1 min rápido + 2 min leve)', '15 min moderado', [5, 4, 5, 3.5, 2.5, 6, 2]],
  ['Base', '6× (1 min 30 rápido + 2 min leve)', '18 min moderado', [5, 4.5, 5, 3.5, 2.5, 6.5, 2.5]],
  ['Alívio', '4× (1 min rápido + 2 min leve)', '10 min moderado', [4, 3.5, 4, 3, 2, 5, 2]],
  ['Construção', '5× (2 min rápido + 2 min leve)', '2× 10 min moderado, com 2 min leves no meio', [5.5, 4.5, 5, 4, 2.5, 7, 2.5]],
  ['Construção', '6× (2 min rápido + 2 min leve)', '20 min moderado', [5.5, 5, 5, 4, 2.5, 7.5, 2.5]],
  ['Construção', '4× (3 min rápido + 2 min leve)', '20 min moderado', [5.5, 5, 5.5, 4, 3, 8, 2.5]],
  ['Alívio e teste', INT.easy, INT.easy, [4, 3.5, 4, 3, 2, 6, 2], 5],
  ['Rumo aos 10', '5× (3 min rápido + 2 min leve)', '22 min moderado', [6, 5, 5.5, 4, 3, 8.5, 2.5]],
  ['Rumo aos 10', '4× (4 min rápido + 2 min leve)', '2× 12 min moderado, com 2 min leves no meio', [6, 5, 5.5, 4.5, 3, 9, 2.5]],
  ['Rumo aos 10', '5× (3 min rápido + 1 min 30 leve)', '25 min moderado', [6, 5, 6, 4.5, 3, 9.5, 2.5]],
  ['Alívio', '4× (1 min rápido + 2 min leve)', '10 min moderado', [4.5, 4, 4.5, 3, 2, 7, 2]],
  ['Seus 10 km', '4× (4 min rápido + 2 min leve)', '20 min moderado', [6, 5, 5.5, 4, 2.5, 10, 2]],
  ['Firmar os 10', '5× (4 min rápido + 2 min leve)', '25 min moderado', [6.5, 5, 6, 4.5, 3, 10, 2.5]],
  ['Firmar os 10', '4× (5 min rápido + 2 min leve)', '2× 15 min moderado, com 2 min leves no meio', [6.5, 5.5, 6, 4.5, 3, 10, 2.5]],
  ['Alívio e teste', '4× (1 min rápido + 2 min leve)', INT.easy, [4, 4, 4, 3, 2, 10, 2], 10],
];
export const WEEKS = R.length;
const EASY = ['Corrida leve', 'Ritmo de conversa: dá para falar frases inteiras. Sem tentar recorde.'];
const REGEN = ['Regenerativa', 'Bem devagar e curta. Pode alternar 2 min de trote com 1 min de caminhada. É o seu dia de recuperar.'];
// Corrida de um dia da semana (1 = segunda … 0 = domingo) numa semana do plano.
export function runOf(week, d) {
  const r = R[week - 1]; if (!r) return null;
  const [, int, tempo, km, test] = r, i = (d + 6) % 7, out = { km: km[i], kind: 'leve' };
  if (i === 0) return int === INT.easy ? { ...out, name: EASY[0], how: EASY[1] } : { ...out, kind: 'forte', name: 'Intervalado', how: `10 min leves, ${int}, 5 min bem leves. No rápido, só saem palavras soltas. Complete os km em trote leve.` };
  if (i === 2) return tempo === INT.easy ? { ...out, name: EASY[0], how: EASY[1] } : { ...out, kind: 'forte', name: 'Ritmo controlado', how: `10 min leves, ${tempo}, e o resto leve. No moderado, dá para dizer frases curtas.` };
  if (i === 5) return test ? { ...out, kind: 'longo', name: `Teste de ${test} km`, how: `${test === 5 ? '1 km leve para aquecer e 5 km' : 'Comece leve e faça os 10 km'} no melhor ritmo que conseguir manter igual até o fim.` } : { ...out, kind: 'longo', name: 'Longão', how: `Confortável do começo ao fim. O que vale é completar a distância, não a velocidade.${week === 13 ? ' Hoje são os seus primeiros 10 km!' : ''}` };
  return i === 4 || i === 6 ? { ...out, name: REGEN[0], how: REGEN[1] } : { ...out, name: EASY[0], how: EASY[1] };
}
export const phase = week => R[week - 1]?.[0] || '';
export const weekKm = week => R[week - 1][3].reduce((a, b) => a + b, 0);
export const longRun = week => R[week - 1][3][5];

/* Em que semana do plano cai uma data. marks = [[segunda-feira, semana do plano], ...]; vale a marca mais recente.
   Repetir ou pular uma semana só acrescenta uma marca, então o que já passou não muda. Depois da última, repete o bloco final. */
export function weekAt(marks, d) {
  const m = weekStart(d), k = (marks || []).filter(x => x[0] <= m).sort((a, b) => a[0].localeCompare(b[0])).pop();
  if (!k) return null;
  const n = k[1] + Math.round(diffDays(k[0], m) / 7);
  return n <= WEEKS ? n : 13 + (n - 13) % 4;
}
export const setWeek = (marks, monday, n) => [...(marks || []).filter(x => x[0] < monday), [monday, n]];

/* ================= SEMANA =================
   Musculação pesada de perna nos dias de corrida forte; sexta sem perna, para chegar inteira ao longão. */
export const DEFAULT_WEEK = { 1: 'mw1', 2: 'mw2', 3: 'mw3', 4: 'mw5', 5: 'mw4', 6: '', 0: '' };
const EX = {
  pes: ['Pés e quadril', 8, [['Encurtar o pé (short foot)', '2×10, segurando 5 s'], ['Equilíbrio em uma perna', '2×30–45 s por perna'], ['Inversão e eversão com elástico', '2×15 para cada lado'], ['Caminhada lateral com elástico', '2×12 passos por lado']]],
  core: ['Core', 10, [['Prancha', '2×30–45 s'], ['Prancha lateral', '2×25–40 s por lado'], ['Bird dog', '2×8 por lado'], ['Dead bug', '2×8 por lado'], ['Pallof press', '2×12 por lado']]],
};
const JUMPS = [
  [1, [['Passo e para (step and stick)', '2×6 por perna']]],
  [5, [['Pogo (saltinhos de tornozelo)', '2×15'], ['Passo e para (step and stick)', '2×6 por perna']]],
  [9, [['Pogo (saltinhos de tornozelo)', '3×15'], ['Agachamento com salto', '2×5']]],
  [13, [['Pogo (saltinhos de tornozelo)', '3×15'], ['Agachamento com salto', '2×5'], ['Salto lateral (skater)', '2×5 por lado'], ['Salto à frente (broad jump)', '2×4']]],
];
const MOB_BASE = [['Respiração pela barriga', '1 min'], ['Inclinação da pelve', '1×10'], ['Gato e vaca', '1×8'], ['Livro aberto (open book)', '1×8 por lado']];
const MOB = {
  1: ['Espacate frontal', 15, [['Afundo para flexores do quadril', '2×30 s por lado'], ['Meio espacate', '2×30 s por perna'], ['Espacate frontal assistido', '2×15–20 s por lado']]],
  2: ['Lombar e tornozelo', 12, [['Ponte de glúteos', '2×10'], ['Joelho na parede (tornozelo)', '2×10 por lado'], ['Alongamento de panturrilha', '2×30 s por lado']]],
  3: ['Abertura lateral', 15, [['Agachamento cossaco', '1×8 por lado'], ['Borboleta', '2×30 s'], ['Sapinho', '2×30 s'], ['Abertura sentada', '2×30 s']]],
  4: ['Lombar e tornozelo', 12, [['Ponte de glúteos', '2×10'], ['Joelho na parede (tornozelo)', '2×10 por lado'], ['Alongamento de panturrilha', '2×30 s por lado']]],
  5: ['Espacate frontal e lateral', 15, [['Afundo para flexores do quadril', '2×30 s por lado'], ['Meio espacate', '2×30 s por perna'], ['Espacate frontal assistido', '2×15–20 s por lado'], ['Abertura sentada', '2×30 s']]],
  6: ['Soltar depois do longão', 12, [['Borboleta', '2×30 s'], ['Sapinho', '2×30 s'], ['Alongamento de panturrilha', '2×30 s por lado']]],
  0: ['Alongamento leve e relaxamento', 10, [['Borboleta', '2×30 s'], ['Alongamento de panturrilha', '1×30 s por lado']]],
};
export const WARMUP = [['Balanço de perna para a frente', '1×12 por perna'], ['Balanço de perna para o lado', '1×12 por perna']];
const BLOCKS = { 2: ['pes', 'core'], 3: ['saltos'], 5: ['pes', 'core'] };
// Blocos curtos do dia, na ordem: [id, nome, minutos, exercícios, observação].
export function blocksOf(d, week) {
  const out = (BLOCKS[d] || []).map(id => {
    if (id !== 'saltos') return [id, ...EX[id]];
    const relief = week && week % 4 === 0;
    return ['saltos', 'Saltos', 5, (JUMPS.filter(j => j[0] <= (week || 1)).pop())[1].slice(0, relief ? 1 : 9), 'Antes da musculação, com o corpo aquecido e sem cansaço. Caia macio e pare se sentir dor.'];
  });
  const [name, min, ex] = MOB[d];
  return [...out, ['mob', `Mobilidade · ${name}`, min, [...MOB_BASE, ...ex], 'Depois da corrida ou do treino, com o corpo quente. Alongue até sentir puxar, sem dor.']];
}
export const dayName = d => ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][d];
export { addDays, weekStart, dow };
