// Conteúdo que veio do maromba: treinos A a E, alimentos, cardápio da semana e receitas.
// Cada exercício: nome, número, séries×repetições e se é bi-set com o próximo.
// O número depois do nome mantém o histórico de cargas de quem já usava os treinos anteriores.
const W = [
  ['mw1', 'A · Posteriores e glúteos', [['Elevação pélvica (pico 1s)', 1, '4×6–8'], ['Stiff/RDL', 3, '3×6–8'], ['Flexora sentada', 5, '3×8–10'], ['Abdução na polia', 6, '3×10–12'], ['Panturrilha em pé', 4, '3×12–15'], ['Abdominal na polia ajoelhada', 2, '3×12–15']]],
  ['mw2', 'B · Superiores', [['Barra fixa (progressão)', 1, '4×3–8', 1], ['Supino inclinado halteres 30°', 2, '4×6–8'], ['Remada com peito apoiado', 12, '3×8–10', 1], ['Crossover polia baixa', 4, '3×8–12'], ['Elevação lateral', 5, '3×10–15', 1], ['Crucifixo inverso', 7, '3×10–15'], ['Rosca direta barra', 8, '3×8–10', 1], ['Tríceps francês', 9, '3×8–10']]],
  ['mw3', 'C · Quadríceps e core', [['Agachamento livre', 1, '4×6–10'], ['Leg press', 2, '3×8–10'], ['Cadeira extensora (negativa 2s)', 5, '3×10–12'], ['Mesa flexora', 6, '3×8–12'], ['Panturrilha sentada', 7, '3×15–20'], ['Ab rollout / prancha dinâmica', 3, '3×8–12']]],
  ['mw5', 'D · Força para correr', [['Agachamento búlgaro', 9, '3×8–10/perna'], ['Stiff unilateral', 8, '3×8–10/perna'], ['Extensão de quadril na polia', 5, '3×10–12/perna'], ['Step-down lateral', 10, '2×10/perna'], ['Flexão de quadril na barra', 2, '3×6–12'], ['Panturrilha unilateral em pé', 11, '3×12–15/perna'], ['Elevação da ponta do pé (tibial)', 12, '2×15–20'], ['Prancha Copenhagen', 13, '2×15–25 s/lado']]],
  ['mw4', 'E · Superiores', [['Supino reto halteres', 1, '3×8–12', 1], ['Remada unilateral', 2, '3×8–12'], ['Puxada pronada', 4, '3×8–12', 1], ['Desenvolvimento halteres', 5, '3×8–12'], ['Face pull', 6, '3×12–15', 1], ['Elevação lateral', 7, '3×10–15'], ['Tríceps testa', 8, '3×8–12', 1], ['Rosca martelo', 9, '3×8–12']]],
];
export const WORKOUTS = W.map(([id, name, ex], i) => ({ id, name, order: i, v: 2, ex: ex.map(([n, k, r, bi]) => ({ id: `${id}e${k}`, n, r, bi: !!bi })) }));
// Treinos da versão anterior: servem para reconhecer exercícios e cargas que vêm do maromba.
export const OLD = {
  'A · Posteriores e glúteos': ['mw1', ['Elevação pélvica (pico 1s)', 'Abdominal na polia ajoelhada', 'Stiff/RDL', 'Panturrilha em pé', 'Flexora sentada', 'Abdução na polia']],
  'B · Superiores': ['mw2', ['Barra fixa (progressão)', 'Supino inclinado halteres 30°', 'Remada curvada pronada', 'Crossover polia baixa', 'Elevação lateral', 'Desenvolvimento halteres', 'Crucifixo inverso', 'Rosca direta barra', 'Tríceps francês', 'Rosca Scott', 'Tríceps pulley']],
  'C · Quadríceps e posteriores': ['mw3', ['Agachamento livre', 'Leg press', 'Ab rollout / prancha dinâmica', 'Panturrilha em pé', 'Cadeira extensora (negativa 2s)', 'Mesa flexora']],
  'D · Superiores': ['mw4', ['Supino reto halteres', 'Remada unilateral', 'Voador', 'Puxada pronada', 'Desenvolvimento halteres', 'Face pull', 'Elevação lateral', 'Tríceps testa', 'Rosca martelo']],
  'E · Inferiores e abdômen': ['mw5', ['Afundo (apoio de trás)', 'Flexão de quadril na barra', 'Elevação de quadril', 'Panturrilha em pé', 'Extensão de quadril cruzando', 'Cadeira extensora', 'Abdução sentada', 'Stiff unilateral']],
};
export const CHANGES = [
  ['Corrida forte e perna pesada no mesmo dia', 'Segunda e quarta puxam; os outros dias aliviam. Quinta tem perna, mas leve e com foco em firmeza. Assim o corpo recupera entre um dia duro e outro.'],
  ['Sexta sem perna', 'Os superiores ficaram na sexta para você chegar com as pernas descansadas ao longão de sábado.'],
  ['O antigo E virou o D, Força para correr', 'Juntou o que protege joelho, canela e quadril: búlgaro, stiff unilateral, step-down, tibial, panturrilha unilateral e prancha Copenhagen. Afundo, abdução sentada e a segunda elevação pélvica repetiam o que já está nos outros dias.'],
  ['Remada curvada virou remada com peito apoiado', 'Poupa a lombar, que já trabalha no stiff e no agachamento.'],
  ['Menos séries repetidas', 'Saíram voador, rosca Scott, tríceps pulley e um dos desenvolvimentos de ombro. Cada músculo continua sendo treinado duas vezes na semana.'],
  ['Panturrilha dividida em três tipos', 'Em pé, sentada e unilateral. A sentada treina o sóleo, o que mais segura a passada.'],
  ['Saltos aos poucos', 'Um bloco curto na quarta. Os saltinhos só entram na 5ª semana. Salto alternado em afundo e deslocamento entre cones ficaram de fora: exigem muito e ajudam pouco na esteira.'],
];

// Por 100 g (ou ml), alimento pronto: kcal, proteína, carboidrato, gordura; a letra agrupa os que podem ser trocados entre si.
export const FOODS = {
  'Frango desfiado': [163, 31.5, 0, 3.2, 'p'],
  'Patinho moído': [219, 36, 0, 7.3, 'p'],
  'Tilápia grelhada': [128, 26, 0, 2.7, 'p'],
  'Atum em água': [116, 26, 0, 1, 'p'],
  'Arroz': [128, 2.5, 28, 0.2, 'c'],
  'Macarrão cozido': [158, 5.8, 31, 0.9, 'c'],
  'Batata cozida': [52, 1.2, 11.9, 0, 'c'],
  'Batata assada': [93, 2.5, 21, 0.1, 'c'],
  'Batata-doce': [77, 0.6, 18, 0.1, 'c'],
  'Mandioca': [125, 0.6, 30, 0.3, 'c'],
  'Milho': [98, 3.2, 17, 2.4, 'c'],
  'Pão francês': [300, 8, 59, 3.1, 'b'],
  'Pão de hambúrguer': [275, 8.5, 50, 4, 'b'],
  'Goma de tapioca': [330, 0, 81, 0, 'b'],
  'Aveia': [390, 14, 66, 8, 'b'],
  'Queijo muçarela': [330, 22.6, 3, 25, 'q'],
  'Requeijão light': [180, 11, 4, 13, 'q'],
  'Ovos (1 inteiro + 1 clara)': [107, 11.9, 0.7, 5.9, 'o'],
  'Leite integral (ml)': [61, 3.2, 4.7, 3.3, 'l'],
  'Iogurte proteico': [59, 8.8, 5.5, 0.3, 'i'],
  'Melancia': [33, 0.9, 8, 0, 'f'],
  'Banana': [89, 1.2, 23, 0.1, 'n'],
  'Pasta de amendoim': [590, 25, 20, 50, 'a'],
  'Legumes': [35, 2, 7, 0.2, 's'],
  'Salada': [18, 1, 3.5, 0.2, 's'],
  'Molho de tomate': [40, 1.4, 7, 0.9, 'm'],
  'Molho de iogurte': [60, 4, 5, 2.5, 'm'],
  'Manteiga': [720, 0.5, 0, 82, 'g'],
  'Creme de leite': [220, 2.5, 4, 22, 'g'],
  'Batata palha': [540, 5, 48, 36, 'x'],
  'Chocolate 70%': [540, 8, 40, 40, 'h'],
};
export const MEALS = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar'];
// Cardápio por dia da semana (0 = domingo), na ordem de MEALS.
export const MENU = {
  0: [
    [['Pão francês', 50], ['Ovos (1 inteiro + 1 clara)', 83], ['Leite integral (ml)', 150]],
    [['Arroz', 130], ['Frango desfiado', 130], ['Batata assada', 100], ['Salada', 100], ['Chocolate 70%', 15]],
    [['Ovos (1 inteiro + 1 clara)', 83], ['Aveia', 20], ['Banana', 80], ['Pasta de amendoim', 10]],
    [['Macarrão cozido', 130], ['Frango desfiado', 120], ['Molho de tomate', 60], ['Legumes', 100]],
  ],
  1: [
    [['Pão francês', 50], ['Ovos (1 inteiro + 1 clara)', 83], ['Leite integral (ml)', 150]],
    [['Arroz', 130], ['Frango desfiado', 120], ['Legumes', 150], ['Chocolate 70%', 15]],
    [['Iogurte proteico', 170], ['Melancia', 250], ['Aveia', 20], ['Pasta de amendoim', 15]],
    [['Macarrão cozido', 150], ['Frango desfiado', 100], ['Molho de tomate', 60], ['Legumes', 100], ['Manteiga', 5]],
  ],
  2: [
    [['Pão francês', 50], ['Frango desfiado', 60], ['Requeijão light', 20], ['Leite integral (ml)', 150]],
    [['Batata cozida', 200], ['Arroz', 80], ['Frango desfiado', 120], ['Legumes', 150], ['Chocolate 70%', 15]],
    [['Iogurte proteico', 170], ['Melancia', 250], ['Aveia', 20], ['Pasta de amendoim', 15]],
    [['Ovos (1 inteiro + 1 clara)', 83], ['Frango desfiado', 100], ['Goma de tapioca', 50], ['Salada', 80], ['Requeijão light', 20]],
  ],
  3: [
    [['Ovos (1 inteiro + 1 clara)', 83], ['Banana', 80], ['Aveia', 30], ['Pasta de amendoim', 10]],
    [['Arroz', 130], ['Frango desfiado', 120], ['Milho', 40], ['Legumes', 150], ['Chocolate 70%', 15]],
    [['Iogurte proteico', 170], ['Melancia', 250], ['Aveia', 20]],
    [['Batata-doce', 200], ['Frango desfiado', 130], ['Requeijão light', 30], ['Legumes', 100]],
  ],
  4: [
    [['Pão francês', 50], ['Ovos (1 inteiro + 1 clara)', 83], ['Requeijão light', 20], ['Leite integral (ml)', 100]],
    [['Arroz', 130], ['Frango desfiado', 120], ['Batata cozida', 100], ['Salada', 100], ['Chocolate 70%', 15]],
    [['Iogurte proteico', 170], ['Melancia', 250], ['Aveia', 20], ['Pasta de amendoim', 15]],
    [['Goma de tapioca', 50], ['Frango desfiado', 120], ['Salada', 60], ['Requeijão light', 30], ['Legumes', 80]],
  ],
  5: [
    [['Pão francês', 50], ['Frango desfiado', 60], ['Requeijão light', 20], ['Leite integral (ml)', 150]],
    [['Arroz', 130], ['Frango desfiado', 120], ['Legumes', 150], ['Chocolate 70%', 15]],
    [['Iogurte proteico', 170], ['Melancia', 250], ['Aveia', 20], ['Pasta de amendoim', 15]],
    [['Frango desfiado', 130], ['Pão de hambúrguer', 50], ['Batata assada', 150], ['Salada', 100], ['Molho de iogurte', 30]],
  ],
  6: [
    [['Pão francês', 50], ['Ovos (1 inteiro + 1 clara)', 83], ['Leite integral (ml)', 150]],
    [['Frango desfiado', 150], ['Creme de leite', 50], ['Molho de tomate', 50], ['Arroz', 130], ['Batata palha', 15], ['Chocolate 70%', 15]],
    [['Iogurte proteico', 170], ['Melancia', 250], ['Aveia', 20], ['Pasta de amendoim', 10]],
    [['Batata cozida', 200], ['Frango desfiado', 120], ['Requeijão light', 30], ['Legumes', 100]],
  ],
};
// Jantares alternativos de sábado e domingo.
export const WEEKEND = {
  'Estrogonofe fit': [['Batata cozida', 200], ['Frango desfiado', 130], ['Requeijão light', 20], ['Salada', 100], ['Chocolate 70%', 15]],
  'Hambúrguer': [['Frango desfiado', 130], ['Pão de hambúrguer', 50], ['Queijo muçarela', 20], ['Salada', 100], ['Chocolate 70%', 15]],
};
export const RECIPES = [
  ['Crepioca de frango', 340, '1 ovo, 1 clara, 30 g tapioca, 80 g frango, 20 g requeijão light', 'Misture ovo, clara e tapioca, doure os dois lados e recheie.'],
  ['Escondidinho de frango', 390, '180 g batata, 100 g frango, 30 g requeijão light, 20 ml leite', 'Amasse a batata com o leite, monte em camadas com o frango e gratine.'],
  ['Estrogonofe de frango', 370, '150 g frango, 50 g creme de leite, 50 g molho de tomate, cebola, alho, mostarda', 'Refogue, junte os ingredientes e aqueça sem ferver forte. Sem acompanhamentos.'],
  ['Hambúrguer de frango', 260, '130 g frango desfiado, 1 clara, 15 g aveia, temperos', 'Misture, modele e doure em antiaderente ou asse. Sem pão.'],
  ['Panqueca de banana', 340, '1 ovo, 1 clara, 80 g banana, 25 g aveia, 10 g pasta de amendoim', 'Misture e doure; finalize com a pasta.'],
  ['Macarrão cremoso', 430, '130 g macarrão cozido, 100 g frango, 40 g molho de tomate, 30 g requeijão light', 'Aqueça o molho com requeijão e frango e junte o macarrão.'],
];
