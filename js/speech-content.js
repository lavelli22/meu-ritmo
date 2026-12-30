// Conteúdo da área Oratória. Exercícios e textos próprios, baseados nas técnicas das fontes citadas.
// Não troque os ids (r1, d4…): o progresso guardado no aparelho depende deles.
// Marcas nos textos: *palavra* = destaque, / = pausa curta, // = pausa longa.
export const SOURCES = {
  tm: { n: 'Toastmasters', t: 'Your Speaking Voice (manual 199, em inglês)', u: 'https://ccdn.toastmasters.org/medias/files/department-documents/education-documents/199-your-speaking-voice.pdf', d: 'Base dos treinos de respiração, volume, dicção, entonação e ritmo. Recomenda blocos de cinco minutos ou menos, espaçados.' },
  bb: { n: 'Borrego e Behlau (2025)', t: 'Resultados de programas de aprimoramento vocal para estudantes de comunicação', u: 'https://www.scielo.br/j/acr/a/6TPckGcYMqQ5NfJ7qnHC9NC/?lang=en', d: '103 estudantes treinaram voz ou expressividade em 8 encontros semanais de 2 horas. Os dois grupos se avaliaram melhor depois. As 8 semanas daqui se inspiram nesse formato, mas as sessões são bem mais curtas e não foram testadas em estudo.' },
  sb: { n: 'SBFa', t: 'Campanha Amigos da Voz 2025, Sociedade Brasileira de Fonoaudiologia', u: 'https://assecom.ufersa.edu.br/wp-content/uploads/sites/24/2025/04/Campanha-da-Voz_-2025_-SBFA.pdf', d: 'Base dos cuidados com a voz e do aviso dos 15 dias.' }
};
export const BOOKS = [
  ['Como falar corretamente e sem inibições', 'Reinaldo Polito', 'https://www.estantevirtual.com.br/livro/como-falar-corretamente-e-sem-inibicoes-K91-8691-000-BK'],
  ['Higiene vocal: cuidando da voz', 'Behlau, Pontes e Moreti', 'https://ebooksdepository.com/en/publications/higiene-vocal'],
  ['Escute, expresse e fale!', 'Leny Kyrillos e outros autores', 'https://www.martinsfontespaulista.com.br/escute--expresse-e-fale--%E2%80%93-edicao-revista-e-ampliada-1124598/p']
];

// "wave" desenha a pequena onda que identifica cada módulo.
export const MODULES = [
  { id: 'resp', n: 'Respiração e volume', d: 'Ar suficiente para chegar ao fim da frase sem apertar a garganta.', wave: [2, 4, 7, 10, 7, 4, 2], ex: ['r1', 'r2', 'r3', 'r4'] },
  { id: 'dic', n: 'Dicção', d: 'Lábios, língua e mandíbula trabalhando para cada som sair inteiro.', wave: [9, 3, 10, 3, 9, 3, 10], ex: ['d1', 'd2', 'd3', 'd4'] },
  { id: 'cla', n: 'Clareza', d: 'Palavras terminadas e frases que cabem no ouvido de quem escuta.', wave: [6, 6, 6, 6, 6, 6, 6], ex: ['c1', 'c2', 'c3'] },
  { id: 'ent', n: 'Entonação', d: 'A palavra que você destaca muda o que a frase quer dizer.', wave: [3, 4, 5, 10, 5, 4, 3], ex: ['e1', 'e2', 'e3'] },
  { id: 'rit', n: 'Ritmo e pausas', d: 'Velocidade sob controle e silêncio usado de propósito.', wave: [8, 8, 0, 8, 8, 0, 8], ex: ['t1', 't2', 't3'] },
  { id: 'exp', n: 'Expressividade', d: 'Dar vida ao texto e fazer a intenção chegar ao outro.', wave: [4, 9, 6, 10, 3, 7, 5], ex: ['x1', 'x2', 'x3'] },
  { id: 'sau', n: 'Saúde da voz', d: 'Soltar a tensão antes de falar e cuidar da voz todo dia.', wave: [2, 3, 2, 3, 2, 3, 2], ex: ['s1', 's2'] }
];

export const EX = {
  r1: { n: 'Respirar com a barriga', k: 'breath', s: 60, src: ['tm'], why: 'Ombros que sobem indicam respiração curta. O movimento deve acontecer abaixo das costelas.',
    steps: ['Fique em pé ou sente-se com as costas apoiadas. Ponha uma mão na barriga.', 'Puxe o ar enquanto o círculo cresce: a mão vai para a frente e os ombros ficam parados.', 'Solte o ar devagar enquanto ele diminui.', 'Se sentir tontura, pare e respire normalmente.'] },
  r2: { n: 'Contar em um só fôlego', k: 'count', s: 40, src: ['tm'], why: 'Mostra quanto ar você controla sem esforço. Compare só com as suas próprias contagens.',
    steps: ['Puxe o ar com calma, sem encher até o limite.', 'Toque em começar e conte em voz alta junto com o número da tela.', 'Pare antes de apertar a garganta. Não é prova de resistência.'] },
  r3: { n: 'Uma frase, um fôlego', s: 45, src: ['tm'], why: 'Treina guardar ar para a última palavra, que costuma sumir.', label: 'Leia sem parar no meio',
    steps: ['Puxe o ar antes de começar.', 'Leia a frase inteira em uma só respiração.', 'Repita três vezes. A última palavra deve sair tão firme quanto a primeira.'],
    items: ['O ônibus chegou cedo e quase ninguém percebeu.', 'Deixei a chave na mesa da cozinha, ao lado do vaso azul que ganhei da minha avó.', 'Quando a chuva parou, as crianças voltaram para o quintal e continuaram a brincadeira do ponto exato em que tinham parado.', 'Antes de responder, respirei fundo, olhei para as pessoas da primeira fila e falei com calma tudo o que tinha preparado.', 'Quem organiza bem o começo da conversa ganha tempo no meio e chega ao final sem precisar correr.'] },
  r4: { n: 'Três distâncias', s: 60, src: ['tm', 'sb'], why: 'Volume vem do apoio do ar. Gritar cansa e machuca a voz.', label: 'Diga esta frase',
    steps: ['Diga a frase para alguém a um passo de você.', 'Agora para alguém do outro lado da mesa.', 'Agora para o fundo da sala: use mais ar e abra mais a boca, sem gritar.', 'Volte à primeira distância. Garganta apertada é sinal de reduzir.'],
    items: ['Bom dia, podemos começar?', 'A reunião vai ser na sala ao lado.', 'Por favor, sentem-se mais perto.', 'Obrigado pela presença de todos.'] },
  d1: { n: 'Lábios: sorriso e bico', s: 45, src: ['tm'], why: 'Lábios parados embolam P, B, M, F e V.',
    steps: ['Abra um sorriso largo e segure dois segundos.', 'Faça um bico para a frente e segure dois segundos.', 'Alterne dizendo “i, u, i, u”, exagerando o movimento.', 'Termine com “pa, ba, ma, fa, va”, bem devagar.'] },
  d2: { n: 'Língua solta', s: 45, src: ['tm'], why: 'A língua dá forma a T, D, N, L e R.',
    steps: ['Encoste a ponta da língua numa bochecha e depois na outra, cinco vezes.', 'Leve a ponta ao lábio de cima e ao lábio de baixo, cinco vezes.', 'Diga “ta, da, na, la, ra”, primeiro devagar e depois um pouco mais rápido.', 'Se perder a nitidez, volte ao ritmo anterior.'] },
  d3: { n: 'Boca bem aberta', s: 45, src: ['tm', 'sb'], why: 'Abrir a boca projeta o som sem precisar de mais força.', label: 'Leia exagerando as vogais',
    steps: ['Diga “a, é, ê, i, ó, ô, u”, mudando bem o formato da boca.', 'Leia a frase abaixo exagerando cada vogal.', 'Leia de novo em tamanho normal e perceba se o som ficou mais claro.'],
    items: ['A arara alada andava lá na praça.', 'O avô colocou o bolo no forno logo cedo.', 'Ela trouxe a caneta amarela e a pasta preta.', 'Uma única pergunta mudou o rumo de tudo.'] },
  d4: { n: 'Trava-línguas', s: 60, src: ['tm', 'sb'], why: 'O ganho está na nitidez. Velocidade só depois.', label: 'Trava-língua',
    steps: ['Leia bem devagar, sílaba por sílaba.', 'Leia em velocidade normal, três vezes.', 'Acelere só enquanto todos os sons continuarem claros.'],
    items: ['Três pratos de trigo para três tigres tristes.', 'O rato roeu a roupa do rei de Roma.', 'O peito do pé de Pedro é preto.', 'A aranha arranha a rã. A rã arranha a aranha.', 'Fia, fio a fio, fino fio, frio a frio.', 'A placa da praça está presa à grade da creche.', 'Bruna trouxe a broa, Breno trouxe o brigadeiro.', 'Se cedo sirvo a sopa, só cedo se senta a Sônia.', 'O gerente gentil já ajeitou a jarra e o girassol.', 'Clara colou a flor no globo e o bloco na placa.', 'Vovó Valéria viu a uva verde virar vinho.', 'O livreiro Lauro lê livros largos ao luar.'] },
  c1: { n: 'Terminar as palavras', s: 60, src: ['tm'], why: 'Os finais somem quando falta ar ou sobra pressa, e quem ouve completa sozinho.', label: 'Cuide dos finais destacados', marks: true,
    steps: ['Leia devagar, caprichando nos finais em destaque.', 'Leia de novo em velocidade normal, sem perder nenhum.', 'Não force: o final deve ser claro, não gritado.'],
    items: ['Vamo*s* começa*r* pelo*s* ponto*s* mai*s* simple*s*.', 'Ela*s* querem conversa*r* ante*s* de decidi*r*.', 'Estamos fala*ndo*, ouvi*ndo* e aprende*ndo*.', 'O*s* primeiro*s* resultado*s* devem chega*r* depoi*s* da*s* dez.', 'É preciso le*r*, entende*r* e só então responde*r*.'] },
  c2: { n: 'Frases curtas', k: 'split', s: 60, src: ['tm'], why: 'Uma ideia por frase facilita para quem fala e para quem escuta.', label: 'Divida esta frase',
    steps: ['Leia a frase longa em voz alta.', 'Diga a mesma coisa em duas ou três frases curtas, com as suas palavras.', 'Só então veja um jeito possível. O seu pode ser melhor.'],
    items: [
      ['Como o prazo mudou e ainda faltam informações de duas pessoas que estão viajando, talvez seja melhor a gente deixar a reunião para a semana que vem.', 'O prazo mudou. Ainda faltam informações de duas pessoas. Sugiro fazer a reunião na semana que vem.'],
      ['Eu queria falar um pouco sobre uma ideia que tive ontem, que na verdade é simples, mas que pode ajudar bastante quem está começando agora.', 'Tive uma ideia ontem. Ela é simples. E pode ajudar quem está começando.'],
      ['O remédio deve ser tomado de manhã, sendo que é importante que seja depois do café e sempre no mesmo horário para não esquecer.', 'Tome o remédio de manhã, depois do café. Use sempre o mesmo horário. Assim fica mais fácil lembrar.'],
      ['A viagem foi boa apesar de o voo ter atrasado, o que fez a gente perder o jantar, mas no dia seguinte deu tudo certo e o passeio valeu a pena.', 'O voo atrasou e perdemos o jantar. No dia seguinte, deu tudo certo. O passeio valeu a pena.'],
      ['Este trabalho, que levou três meses e envolveu várias etapas, mostrou que ouvir as pessoas antes de propor uma solução evita muito retrabalho.', 'Este trabalho levou três meses. A conclusão é simples: ouça as pessoas antes de propor uma solução. Isso evita retrabalho.']
    ] },
  c3: { n: 'Uma ideia em 30 segundos', s: 60, rec: true, src: ['tm'], why: 'Quem sabe o ponto principal antes de abrir a boca se enrola menos.', label: 'Seu tema',
    steps: ['Pense no tema por alguns segundos e escolha uma única ideia.', 'Diga a ideia em uma frase.', 'Dê um motivo e um exemplo.', 'Repita a ideia com outras palavras e pare.'],
    items: ['Um hábito que vale a pena manter.', 'Um lugar que todo mundo deveria conhecer.', 'Algo que você aprendeu errando.', 'Um objeto que facilita a sua rotina.', 'Uma mudança que faria bem à sua cidade.', 'O melhor conselho que você já recebeu.'] },
  e1: { n: 'A palavra em destaque', k: 'stress', s: 60, rec: true, src: ['tm'], why: 'Mesma frase, outro sentido. Destacar tudo é o mesmo que não destacar nada.', label: 'Destaque a palavra marcada',
    steps: ['Leia a frase dando destaque à palavra marcada.', 'Confira o sentido que ela ganha.', 'Passe para o próximo destaque e perceba a diferença.'],
    items: [
      ['Eu não disse que ele errou.', [[0, 'Quem disse foi outra pessoa.'], [1, 'Nego ter dito isso.'], [2, 'Posso ter pensado, mas não falei.'], [4, 'Quem errou foi outra pessoa.'], [5, 'Ele fez alguma coisa, mas não foi um erro.']]],
      ['Preciso do relatório pronto hoje.', [[0, 'Não é preferência, é necessidade.'], [2, 'O relatório, não outro documento.'], [3, 'Não serve um rascunho.'], [4, 'Amanhã será tarde.']]],
      ['A Ana viaja amanhã cedo.', [[1, 'A Ana, não outra pessoa.'], [2, 'Ela viaja, não fica.'], [3, 'Não é hoje nem depois.'], [4, 'Logo no começo do dia, não à tarde.']]],
      ['Você pode me explicar isso agora?', [[0, 'Quero ouvir de você.'], [1, 'Pergunto se é possível.'], [2, 'Explique para mim, não para os outros.'], [4, 'Este ponto, não o resto.'], [5, 'Não quero deixar para depois.']]],
      ['Nós vamos apresentar juntos na sexta.', [[0, 'Nós, não outro grupo.'], [2, 'Vamos apresentar, não só assistir.'], [3, 'Ninguém apresenta sozinho.'], [5, 'Não é em outro dia.']]]
    ] },
  e2: { n: 'Sobe e desce', s: 45, src: ['tm'], why: 'Voz que nunca muda de altura cansa quem ouve.', label: 'Diga de três jeitos',
    steps: ['Diga como afirmação: a voz desce no fim.', 'Diga como pergunta: a voz sobe no fim.', 'Diga com surpresa: a voz varia mais e fica mais viva.', 'Fique na sua faixa confortável, sem forçar grave nem agudo.'],
    items: ['Ele já chegou', 'A prova é hoje', 'Você fez tudo sozinha', 'Acabou o café', 'O resultado saiu'] },
  e3: { n: 'Quatro intenções', s: 60, rec: true, src: ['tm', 'bb'], why: 'As palavras são as mesmas. A intenção está na voz.', label: 'Diga esta frase',
    steps: ['Diga com alegria.', 'Diga com preocupação.', 'Diga com firmeza, sem aumentar o volume.', 'Diga acolhendo alguém que está nervoso.'],
    items: ['Vai ficar tudo bem.', 'Eu preciso falar com você.', 'Agora é a sua vez.', 'Pode contar comigo.'] },
  t1: { n: 'Leitura cronometrada', k: 'read', s: 75, rec: true, src: ['tm'], why: 'O número serve para comparar você com você mesmo. A faixa de 120 a 160 palavras por minuto vale para o inglês. Não encontramos um padrão único em português.',
    steps: ['Toque em começar e leia em voz alta, como se alguém estivesse ouvindo.', 'Ao dizer a última palavra, toque em terminei.'],
    items: [
      ['A feira de sábado', 'Todo sábado, antes das oito, a rua muda de som. Primeiro chegam os caminhões, depois as barracas, e logo aparecem as vozes. Cada vendedor tem um jeito próprio de chamar quem passa. Há quem cante o preço da banana, há quem faça piada e há quem fale baixo, certo de que a fruta se vende sozinha. Minha vizinha para sempre na mesma banca. Ela conta que não é pelo preço, é pela conversa. O feirante olha nos olhos, pergunta da família e espera a resposta. Só então pesa o tomate. Quando a feira termina, a rua volta ao silêncio de costume. Ficam algumas folhas no chão e a impressão de que falar bem, muitas vezes, começa por prestar atenção em quem está na nossa frente.'],
      ['O elevador parado', 'O elevador parou entre o quarto e o quinto andar com cinco pessoas dentro. No primeiro minuto, ninguém disse nada. Todos olharam para o painel, como se ele fosse pedir desculpas. No segundo minuto, uma senhora riu e comentou que pelo menos não estava com fome. Foi o bastante. Um rapaz ofereceu balas, uma moça contou que ia para uma entrevista e o senhor de chapéu começou a fazer perguntas, para ela treinar as respostas. Quando a porta finalmente se abriu, vinte minutos depois, a moça já tinha ensaiado três vezes a própria apresentação. Saiu dali com o passo firme e um conselho repetido por todos: fale devagar, respire e lembre que do outro lado também existe gente.'],
      ['A carta guardada', 'Encontrei a carta dentro de um livro que não abria havia anos. O papel estava amarelado, mas a letra continuava firme. Era do meu avô, que escrevia pouco e falava menos ainda. Ele contava sobre a colheita, o conserto do telhado e um cachorro novo que tinha medo de trovão. Nada parecia importante. Mesmo assim, li três vezes, a última em voz alta. Foi quando percebi as pausas. Entre uma notícia e outra, ele deixava espaço, como quem espera a gente chegar mais perto. No fim, havia só uma frase curta: venha quando puder, a porta fica aberta. Guardei a carta no mesmo lugar. Desde então, quando quero dizer algo que importa, procuro usar poucas palavras e um pouco mais de silêncio.'],
      ['Aprender a nadar tarde', 'Aprendi a nadar aos quarenta e dois anos, numa turma em que os outros alunos tinham sete. Eles pulavam na água sem pensar. Eu descia a escada contando os degraus. A professora nunca me apressou. Pedia uma coisa de cada vez: hoje, só molhar o rosto; amanhã, soltar o ar debaixo da água; depois, boiar por cinco segundos. No começo, achei pouco. Com o tempo, entendi que o corpo aprende em pedaços pequenos e que a coragem também. No último dia do curso, atravessei a piscina inteira. Fui devagar, engoli água duas vezes e cheguei por último. As crianças bateram palmas com as mãos molhadas. Até hoje, quando começo alguma coisa difícil, lembro da escada e desço um degrau.'],
      ['A luz que acabou', 'Naquela noite, a luz acabou no bairro inteiro, e a casa ficou escura de repente. Meu filho perguntou o que a gente ia fazer sem televisão. Acendi duas velas, pus uma cadeira no meio da sala e disse que cada um teria três minutos para contar uma história. Ele contou a de um dragão que tinha vergonha de soltar fogo. Minha mãe lembrou o dia em que perdeu o trem e conheceu meu pai. Eu inventei um final para um filme que nunca terminei de ver. Quando a luz voltou, ninguém se levantou para ligar nada. Faltava ainda a segunda rodada. Agora, uma vez por mês, apagamos tudo de propósito e deixamos que a voz ilumine a sala.'],
      ['O primeiro minuto', 'O primeiro minuto de uma apresentação costuma parecer o mais longo. As mãos não sabem onde ficar, a boca seca e a sala parece maior do que era no ensaio. Com o tempo, criei um pequeno ritual. Chego antes, escolho um lugar para pôr a água e caminho até o fundo, para ver a sala como o público vai ver. Na hora de começar, não falo logo. Olho para três pessoas, solto o ar e só então digo a primeira frase, que sei de cor. O resto eu não decoro. Tenho os pontos principais anotados e confio neles. O nervosismo não some, mas muda de lugar: deixa de falar por mim e passa a andar ao meu lado, bem mais quieto.']
    ] },
  t2: { n: 'Pausas marcadas', k: 'perform', s: 60, rec: true, src: ['tm'], why: 'A pausa dá tempo para você respirar e para o outro entender. Quem fala sente a pausa mais longa do que ela é.',
    steps: ['Leia respeitando cada marca de pausa.', 'Na pausa longa, conte “um, dois” em silêncio.', 'Resista à vontade de preencher com “é” ou “né”.'],
    items: [
      ['Abertura', 'Bom dia. // Hoje eu quero falar de *tempo*. // Não do tempo que falta, / mas do tempo que a gente *não percebe* que tem. //'],
      ['Notícia', 'Tenho duas notícias. // A primeira / é que o projeto foi *aprovado*. // A segunda / é que começamos *amanhã*. //'],
      ['Pergunta', 'Quando foi a última vez / que alguém ouviu você / *até o fim*? // Pense um instante. // É sobre isso / que vamos conversar. //'],
      ['Encerramento', 'Se você esquecer tudo o que eu disse, / guarde *uma* coisa: // comece pequeno, / comece simples, / mas *comece*. // Obrigado. //']
    ] },
  t3: { n: 'Três velocidades', s: 60, src: ['tm'], why: 'Variar a velocidade mantém a atenção. O importante você diz mais devagar.', label: 'Leia três vezes',
    steps: ['Leia bem devagar, quase esticando as vogais.', 'Leia um pouco mais rápido do que você costuma falar, sem embolar.', 'Leia no seu ritmo e desacelere só na parte mais importante.'],
    items: ['Cheguei à estação, comprei a passagem, corri pela plataforma e vi o trem ir embora.', 'Misture tudo, leve ao forno e não abra a porta antes de trinta minutos.', 'Procurei nos bolsos, na mochila e no carro, e os óculos estavam na minha cabeça.', 'Todos falavam ao mesmo tempo, até que ela levantou a mão e pediu silêncio.'] },
  x1: { n: 'Interpretar em voz alta', k: 'perform', s: 75, rec: true, src: ['bb'], why: 'Antes de ler, decida o que quem ouve deve sentir. A voz vai atrás da intenção.',
    steps: ['Leia em silêncio e entenda o que acontece.', 'Leia em voz alta com a intenção indicada, usando pausas e destaques.', 'Mude uma escolha e leia outra vez.'],
    items: [
      ['Intenção: suspense', 'A casa estava *quieta*. // Quieta demais. // Subi um degrau, / depois outro. // No terceiro, / a madeira rangeu. // E alguém, / lá em cima, / *rangeu de volta*. //'],
      ['Intenção: ternura', 'Ela dobrava as roupas do neto / como quem guarda *segredos*. // Uma camisa, / uma meia sem par, / um bolso com areia. // “Ele foi à praia”, / disse baixinho. // E deixou a areia *onde estava*. //'],
      ['Intenção: entusiasmo', 'Vocês não vão acreditar! // A bola bateu na trave, / voltou, / bateu *no goleiro* / e entrou. // Entrou! // Meu tio, / que odeia futebol, / abraçou *um desconhecido*. //'],
      ['Intenção: indignação contida', 'Eu esperei. // Esperei na segunda, / esperei na terça, / e na quarta me pediram / *paciência*. // Paciência eu tenho. // O que eu *não tenho* / é uma resposta. //'],
      ['Intenção: humor', 'Meu gato tem um emprego. // Ele supervisiona. // Senta na mesa às *nove em ponto*, / avalia o meu trabalho, / boceja / e derruba *uma caneta*. // Só uma. // É o jeito dele de dar retorno. //'],
      ['Intenção: esperança', 'Plantamos a árvore num dia de vento. // Era um galho fino, / com *quatro folhas*. // Disseram que não ia pegar. // Ontem, / sentei na sombra dela / e contei as folhas / até *desistir*. //']
    ] },
  x2: { n: 'Conte uma história', s: 90, rec: true, src: ['bb'], why: 'História real sai com voz natural. Leve essa naturalidade para as apresentações.', label: 'Seu assunto',
    steps: ['Diga onde e quando aconteceu.', 'Conte o que deu errado ou surpreendeu.', 'Conte como terminou e pare. Não explique a moral.'],
    items: ['Um dia em que você se perdeu.', 'Uma compra que não deu certo.', 'A pessoa mais engraçada da família.', 'Uma coincidência difícil de acreditar.', 'O seu primeiro dia em um lugar novo.'] },
  x3: { n: 'Mesmo assunto, outro público', s: 90, rec: true, src: ['bb'], why: 'Falar bem é ajustar palavra, ritmo e tom a quem está ouvindo.', label: 'Explique',
    steps: ['Explique para uma criança de oito anos.', 'Explique para um colega que está com pressa.', 'Explique para uma plateia que não conhece o assunto.'],
    items: ['Como se faz um bom café.', 'Por que dormir é importante.', 'O que você faz no seu dia a dia.', 'Como chegar da sua casa ao centro.'] },
  s1: { n: 'Soltar pescoço e ombros', s: 45, src: ['tm'], why: 'Tensão no pescoço chega à garganta e deixa a voz apertada.',
    steps: ['Suba os ombros até perto das orelhas e solte. Repita três vezes.', 'Incline a cabeça devagar para um lado e depois para o outro.', 'Deixe a mandíbula cair, sem forçar, e mexa de leve para os lados.', 'Não faça se sentir dor.'] },
  s2: { n: 'Bocejo com suspiro', s: 30, src: ['tm'], why: 'O bocejo abre e relaxa a garganta antes de falar.',
    steps: ['Boceje de verdade, com a boca aberta.', 'Solte o ar com um “ah” suave, como um suspiro.', 'Repita quatro vezes e perceba a garganta solta.'] }
};

// Trilha: 8 semanas com 5 sessões. Cada sessão soma no máximo 5 minutos, como orienta o Toastmasters.
export const WEEKS = [
  { n: 'Ar e postura', d: 'Encontrar a respiração que sustenta a voz.', p: [['s1', 'r1', 'r2'], ['s2', 'r1', 'r3'], ['s1', 'r1', 't1'], ['s2', 'r2', 'r3'], ['s1', 'r1', 'r4']] },
  { n: 'Sons nítidos', d: 'Acordar lábios, língua e mandíbula.', p: [['s2', 'd1', 'd4'], ['r1', 'd2', 'd4'], ['s1', 'd3', 'd4'], ['d1', 'd2', 'd4'], ['s2', 'd3', 't1']] },
  { n: 'Até o fim da palavra', d: 'Não deixar os finais sumirem.', p: [['r1', 'c1', 'r3'], ['s2', 'd4', 'c1'], ['r2', 'c1', 'r4'], ['s1', 'd3', 'c1'], ['s2', 'c1', 't1']] },
  { n: 'Uma ideia por vez', d: 'Frases curtas e recado claro.', p: [['r1', 'c2', 'c3'], ['s1', 'c2', 'd4'], ['s2', 'c2', 'c3'], ['r3', 'c1', 'c3'], ['s1', 'c3', 't1']] },
  { n: 'Ritmo e silêncio', d: 'Controlar a velocidade e usar a pausa.', p: [['r1', 't2', 't3'], ['s2', 't3', 't1'], ['r2', 't2', 'c3'], ['s1', 'd4', 't2'], ['s2', 't2', 't1']] },
  { n: 'Melodia da fala', d: 'Destacar o que importa.', p: [['s1', 'e2', 'e1'], ['r1', 'e1', 't2'], ['s2', 'e3', 'e1'], ['r3', 'e2', 'e3'], ['s1', 'e1', 't1']] },
  { n: 'Dar vida ao texto', d: 'Interpretar com intenção.', p: [['s2', 'e3', 'x1'], ['r1', 't2', 'x1'], ['s1', 'e1', 'x1'], ['s2', 'x1', 'x2'], ['r2', 'x1', 't1']] },
  { n: 'Diante de gente', d: 'Juntar tudo e falar para alguém.', p: [['s1', 'c3', 'x2'], ['r1', 'x1', 'x3'], ['s2', 'c2', 'x2'], ['s1', 't2', 'x3'], ['r2', 'x2', 't1']] }
];

export const CARE = [
  ['Beba água durante o dia', 'Vá aos poucos, sem esperar a sede.'],
  ['Evite gritar e falar alto por muito tempo', 'Chegue mais perto ou use microfone.'],
  ['Evite pigarrear', 'Tente engolir ou tomar um gole de água.'],
  ['Não dispute com o barulho', 'Abaixe o som ou mude de lugar antes de falar.'],
  ['Fale sem fazer força', 'Abra bem a boca e articule em vez de apertar.'],
  ['Limite o álcool e não fume', 'Vale também para o cigarro eletrônico e para a fumaça dos outros.'],
  ['Descanse a voz depois de usar muito', 'Sussurrar não é descanso.']
];
export const SIGNS = ['Rouquidão. Ela não é normal, mesmo quando vai e volta.', 'Voz fraca, tensa ou cansada.', 'Precisar fazer força para a voz sair.', 'Voz que melhora com alguns dias de descanso e piora quando você usa mais.'];
export const COMPARE_TEXT = 'Meu nome não importa agora. O que importa é que eu decidi falar melhor. Vou respirar com calma, abrir bem a boca e terminar cada palavra. Quando chegar ao ponto principal, faço uma pausa. Depois sigo em frente, no meu ritmo.';
