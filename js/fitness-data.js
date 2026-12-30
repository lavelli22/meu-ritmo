// Conteúdo que veio do maromba: treinos A a E, alimentos, cardápio da semana e receitas.
// Cada exercício: nome, séries×repetições e se é bi-set com o próximo.
const W = [
  ['A · Posteriores e glúteos', [['Elevação pélvica (pico 1s)', '4×6–8'], ['Abdominal na polia ajoelhada', '3×15–20'], ['Stiff/RDL', '4×6–8'], ['Panturrilha em pé', '3×15–20'], ['Flexora sentada', '4×6–8'], ['Abdução na polia', '4×6–8']]],
  ['B · Superiores', [['Barra fixa (progressão)', '4×3–8', 1], ['Supino inclinado halteres 30°', '4×6–8'], ['Remada curvada pronada', '3×6–8', 1], ['Crossover polia baixa', '3×6–8'], ['Elevação lateral', '3×8–12', 1], ['Desenvolvimento halteres', '3×6–8'], ['Crucifixo inverso', '3×6–8', 1], ['Rosca direta barra', '3×8'], ['Tríceps francês', '3×8', 1], ['Rosca Scott', '3×8'], ['Tríceps pulley', '3×8']]],
  ['C · Quadríceps e posteriores', [['Agachamento livre', '4×8–12'], ['Leg press', '4×8'], ['Ab rollout / prancha dinâmica', '4×12'], ['Panturrilha em pé', '4×15–20'], ['Cadeira extensora (negativa 2s)', '4×8'], ['Mesa flexora', '4×8–12']]],
  ['D · Superiores', [['Supino reto halteres', '3×8–12', 1], ['Remada unilateral', '3×8–12'], ['Voador', '3×8–12', 1], ['Puxada pronada', '3×8–12'], ['Desenvolvimento halteres', '3×8–12', 1], ['Face pull', '3×8–12'], ['Elevação lateral', '3×8–12', 1], ['Tríceps testa', '3×8–12'], ['Rosca martelo', '3×8–12']]],
  ['E · Inferiores e abdômen', [['Afundo (apoio de trás)', '4×8'], ['Flexão de quadril na barra', '4×6–12'], ['Elevação de quadril', '4×8'], ['Panturrilha em pé', '3×15–20'], ['Extensão de quadril cruzando', '4×6–8'], ['Cadeira extensora', '3×8–12'], ['Abdução sentada', '3×8'], ['Stiff unilateral', '3×8']]],
];
export const WORKOUTS = W.map(([name, ex], i) => ({ id: `mw${i + 1}`, name, order: i, ex: ex.map(([n, r, bi], j) => ({ id: `mw${i + 1}e${j + 1}`, n, r, bi: !!bi })) }));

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
