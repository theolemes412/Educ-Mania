import { AreaId, GameModeId, StageKind, TrailStage, TrailUnit } from '../types/game';
import { GAME_MODES } from './meta';

interface UnitSeed {
  title: string;
  description: string;
  subtopics: string[];
  stages: { mode: GameModeId; kind?: StageKind; title?: string }[];
}

// Carefully interleaved progression: never repeats the same mode nearby,
// puts special retro arcade modes as exciting mid-unit milestones, includes a chest, and ends units with bosses or grand specials!
const UNIT_TEMPLATES: Record<AreaId, UnitSeed[]> = {
  tecnologia: [
    {
      title: 'Hardware, Software e SO',
      description: 'Conheça os componentes físicos, a memória e o papel do sistema operacional.',
      subtopics: ['CPU e Memórias', 'Periféricos', 'Sistemas Operacionais', 'Compiladores'],
      stages: [
        { mode: 'questionario', title: 'Base da Computação' },
        { mode: 'classificacao', title: 'Hardware ou Software?' },
        { mode: 'arkanoid-edu', kind: 'special', title: 'Pong dos Bits' },
        { mode: 'questionario', kind: 'chest', title: 'Baú da Unidade 1' },
        { mode: 'combine-pares', title: 'Memória de Componentes' },
        { mode: 'imagem-legenda', title: 'Arquitetura Von Neumann' },
        { mode: 'space-invaders', kind: 'special', title: 'Invasão de Bugs' },
        { mode: 'boss-battle', kind: 'boss', title: 'Chefe: Kernel Sombrio' },
      ],
    },
    {
      title: 'Lógica e Programação',
      description: 'Domine variáveis, estruturas de dados, POO, Git e fundamentos da web.',
      subtopics: ['Lógica Booleana', 'Pilhas e Filas', 'POO', 'Git e Web'],
      stages: [
        { mode: 'verdadeiro-falso', title: 'Circuito Booleano' },
        { mode: 'anagrama', title: 'Código Embaralhado' },
        { mode: 'tetris-quiz', kind: 'special', title: 'Tetris de Pilhas' },
        { mode: 'questionario', kind: 'chest', title: 'Baú do Algoritmo' },
        { mode: 'forca', title: 'Sintaxe Secreta' },
        { mode: 'desembaralhe', title: 'Ordem do Código' },
        { mode: 'platformer', kind: 'special', title: 'Salto Lógico 2D' },
        { mode: 'game-show', kind: 'review', title: 'Show da Programação' },
      ],
    },
    {
      title: 'Redes e Internet',
      description: 'Entenda DNS, protocolos TCP/UDP, IPv6, HTTP e infraestrutura de rede.',
      subtopics: ['DNS e IP', 'TCP vs UDP', 'Modelo OSI', 'HTTP e VPN'],
      stages: [
        { mode: 'associacao', title: 'Mapa de Protocolos' },
        { mode: 'estoura-baloes', title: 'Pacotes no Ar' },
        { mode: 'pac-mania', kind: 'special', title: 'Labirinto de Roteadores' },
        { mode: 'questionario', kind: 'chest', title: 'Baú da Fibra' },
        { mode: 'ordem-classificacao', title: 'Rota da Requisição' },
        { mode: 'complete-frase', title: 'Conexão Completa' },
        { mode: 'tower-defense', kind: 'special', title: 'Defesa Contra DDoS' },
        { mode: 'roleta', kind: 'review', title: 'Roleta de Redes' },
      ],
    },
    {
      title: 'Segurança e LGPD',
      description: 'Proteja sistemas contra ataques digitais e conheça a legislação de dados.',
      subtopics: ['Tríade CIA', 'Phishing & Ransomware', 'Criptografia', 'LGPD e ANPD'],
      stages: [
        { mode: 'classificacao-rapida', title: 'Defesa ou Ameaça?' },
        { mode: 'par-sem-par', title: 'Auditoria de Pares' },
        { mode: 'investigacao-digital', kind: 'special', title: 'La Rata Alada: Atlas' },
        { mode: 'questionario', kind: 'chest', title: 'Baú Criptografado' },
        { mode: 'caca-palavras', title: 'Radar Cibernético' },
        { mode: 'risco-recompensa', title: 'Aposta Segura' },
        { mode: 'simon-edu', kind: 'special', title: 'Sequência 2FA' },
        { mode: 'abra-caixa', kind: 'review', title: 'Cofres da LGPD' },
      ],
    },
    {
      title: 'Banco de Dados e Nuvem',
      description: 'Explore SQL, NoSQL, ACID, contêineres e arquiteturas em nuvem.',
      subtopics: ['SQL e Chaves', 'ACID', 'NoSQL', 'IaaS / PaaS / SaaS'],
      stages: [
        { mode: 'digite-resposta', title: 'Consulta Direta' },
        { mode: 'flashcards', title: 'Cartões SQL' },
        { mode: 'mina-edu', kind: 'special', title: 'Mineração de Dados' },
        { mode: 'questionario', kind: 'chest', title: 'Baú da Nuvem' },
        { mode: 'palavras-cruzadas', title: 'Cruzadas de Tabelas' },
        { mode: 'aviao', title: 'Voo nas Nuvens' },
        { mode: 'knowledge-racing', kind: 'special', title: 'Pista da Nuvem' },
        { mode: 'cartas-aleatorias', kind: 'review', title: 'Baralho Cloud' },
      ],
    },
    {
      title: 'IA, Ética e Tendências',
      description: 'Aprendizado de máquina, LLMs, viés algorítmico, IoT e computação quântica.',
      subtopics: ['Machine Learning', 'LLMs e Ética', 'IoT e Edge', 'Quântica'],
      stages: [
        { mode: 'toupeiras', title: 'Caça ao Overfitting' },
        { mode: 'assista-memorize', title: 'Rede Neural Viva' },
        { mode: 'mystery-quest', kind: 'special', title: 'Mistério no Lab' },
        { mode: 'questionario', kind: 'chest', title: 'Baú do Futuro' },
        { mode: 'soletrando', title: 'Vocabulário IA' },
        { mode: 'vire-pecas', title: 'Matriz de Sensores' },
        { mode: 'labirinto-rapido', title: 'Fuga do Algoritmo' },
        { mode: 'boss-battle', kind: 'boss', title: 'Chefe Final: Mainframe' },
      ],
    },
  ],
  'conhecimentos-gerais': [
    {
      title: 'História do Brasil',
      description: 'Da Colônia à Constituição de 1988: marcos, revoltas e transformações.',
      subtopics: ['Independência', 'Abolição', 'República', 'Redemocratização'],
      stages: [
        { mode: 'questionario', title: 'Raízes do Brasil' },
        { mode: 'ordem-classificacao', title: 'Linha do Tempo' },
        { mode: 'platformer', kind: 'special', title: 'Salto na História' },
        { mode: 'questionario', kind: 'chest', title: 'Baú Imperial' },
        { mode: 'forca', title: 'Palavra da Época' },
        { mode: 'verdadeiro-falso', title: 'Mito ou Fato?' },
        { mode: 'mystery-quest', kind: 'special', title: 'Vila de 1822' },
        { mode: 'boss-battle', kind: 'boss', title: 'Chefe: Cronista de Bronze' },
      ],
    },
    {
      title: 'História Mundial',
      description: 'Revoluções, Renascimento, guerras mundiais e geopolítica contemporânea.',
      subtopics: ['Renascimento', 'Rev. Francesa', 'Guerras Mundiais', 'Guerra Fria'],
      stages: [
        { mode: 'associacao', title: 'Épocas e Marcos' },
        { mode: 'anagrama', title: 'Crônicas Trocadas' },
        { mode: 'tower-defense', kind: 'special', title: 'Fortaleza das Eras' },
        { mode: 'questionario', kind: 'chest', title: 'Baú dos Séculos' },
        { mode: 'combine-pares', title: 'Memória Histórica' },
        { mode: 'frutas-voadoras', title: 'Alvos da História' },
        { mode: 'arkanoid-edu', kind: 'special', title: 'Rebote das Eras' },
        { mode: 'game-show', kind: 'review', title: 'Grande Quiz Global' },
      ],
    },
    {
      title: 'Geografia e Meio Ambiente',
      description: 'Biomas brasileiros, clima, cartografia, energia e sustentabilidade.',
      subtopics: ['Biomas', 'Clima e El Niño', 'Cartografia', 'Sustentabilidade'],
      stages: [
        { mode: 'classificacao', title: 'Fontes de Energia' },
        { mode: 'imagem-legenda', title: 'Camadas da Terra' },
        { mode: 'mina-edu', kind: 'special', title: 'Escavação Geológica' },
        { mode: 'questionario', kind: 'chest', title: 'Baú da Amazônia' },
        { mode: 'caca-palavras', title: 'Atlas Oculto' },
        { mode: 'aviao', title: 'Sobrevoo dos Biomas' },
        { mode: 'pac-mania', kind: 'special', title: 'Rota dos Rios' },
        { mode: 'quiz-revelacao', title: 'Planeta Revelado' },
      ],
    },
    {
      title: 'Política, Cidadania e Economia',
      description: 'Três poderes, direitos humanos, PIB, inflação, Selic e desigualdade.',
      subtopics: ['Três Poderes', 'Direitos Humanos', 'Inflação e PIB', 'IDH e Gini'],
      stages: [
        { mode: 'complete-frase', title: 'Carta Cidadã' },
        { mode: 'classificacao-rapida', title: 'Poderes em Ação' },
        { mode: 'investigacao-digital', kind: 'special', title: 'Arquivo Nacional' },
        { mode: 'questionario', kind: 'chest', title: 'Baú da República' },
        { mode: 'risco-recompensa', title: 'Mercado e Risco' },
        { mode: 'digite-resposta', title: 'Indicadores Diretos' },
        { mode: 'tetris-quiz', kind: 'special', title: 'Blocos da Economia' },
        { mode: 'roleta', kind: 'review', title: 'Roleta Cidadã' },
      ],
    },
    {
      title: 'Filosofia e Sociologia',
      description: 'Pensadores clássicos, ética, cultura, modernidade e sociedade.',
      subtopics: ['Filosofia Grega', 'Modernidade', 'Cultura', 'Sociologia'],
      stages: [
        { mode: 'flashcards', title: 'Cartões Filosóficos' },
        { mode: 'desembaralhe', title: 'Frases de Pensadores' },
        { mode: 'simon-edu', kind: 'special', title: 'Ecos da Ágora' },
        { mode: 'questionario', kind: 'chest', title: 'Baú de Atenas' },
        { mode: 'par-sem-par', title: 'Teoria e Autor' },
        { mode: 'palavras-cruzadas', title: 'Cruzadas Críticas' },
        { mode: 'knowledge-racing', kind: 'special', title: 'Corrida das Ideias' },
        { mode: 'abra-caixa', kind: 'review', title: 'Caixas da Razão' },
      ],
    },
    {
      title: 'Ciência, Cultura e Atualidades',
      description: 'Descobertas científicas, literatura, patrimônio brasileiro e clima global.',
      subtopics: ['Astronomia', 'Evolução', 'Literatura', 'Acordos Globais'],
      stages: [
        { mode: 'estoura-baloes', title: 'Saberes no Céu' },
        { mode: 'assista-memorize', title: 'Galeria Viva' },
        { mode: 'space-invaders', kind: 'special', title: 'Fronteira Cósmica' },
        { mode: 'questionario', kind: 'chest', title: 'Baú Cultural' },
        { mode: 'soletrando', title: 'Acervo Nacional' },
        { mode: 'toupeiras', title: 'Fatos em Movimento' },
        { mode: 'cartas-aleatorias', title: 'Baralho Atual' },
        { mode: 'boss-battle', kind: 'boss', title: 'Chefe Final: Oráculo' },
      ],
    },
  ],
  matematica: [
    {
      title: 'Fundamentos e Frações',
      description: 'Operações, potências, números primos, MMC, MDC e conjuntos numéricos.',
      subtopics: ['Operações', 'Primos', 'MMC e MDC', 'Frações'],
      stages: [
        { mode: 'gerador-matematico', title: 'Aquecimento Numérico' },
        { mode: 'ordem-classificacao', title: 'Precedência Exata' },
        { mode: 'space-invaders', kind: 'special', title: 'Invasores da Aritmética' },
        { mode: 'questionario', kind: 'chest', title: 'Baú dos Primos' },
        { mode: 'classificacao', title: 'Racional ou Irracional?' },
        { mode: 'digite-resposta', title: 'Cálculo na Ponta' },
        { mode: 'tetris-quiz', kind: 'special', title: 'Tetris das Frações' },
        { mode: 'boss-battle', kind: 'boss', title: 'Chefe: Arquiteto Delta' },
      ],
    },
    {
      title: 'Porcentagem e Proporções',
      description: 'Descontos, variações sucessivas, regra de três simples e composta e escalas.',
      subtopics: ['Porcentagem', 'Regra de Três', 'Escalas', 'Velocidade Média'],
      stages: [
        { mode: 'questionario', title: 'Descontos e Taxas' },
        { mode: 'estoura-baloes', title: 'Balões Percentuais' },
        { mode: 'mina-edu', kind: 'special', title: 'Mina das Proporções' },
        { mode: 'questionario', kind: 'chest', title: 'Baú da Escala' },
        { mode: 'verdadeiro-falso', title: 'Proporção Certa?' },
        { mode: 'risco-recompensa', title: 'Aposta Percentual' },
        { mode: 'tower-defense', kind: 'special', title: 'Torres da Razão' },
        { mode: 'game-show', kind: 'review', title: 'Desafio da Taxa' },
      ],
    },
    {
      title: 'Álgebra e Funções',
      description: 'Equações de 1º e 2º grau, funções afim e quadrática, PA, PG e logaritmos.',
      subtopics: ['Equações', 'Parábolas', 'PA e PG', 'Logaritmos'],
      stages: [
        { mode: 'anagrama', title: 'Termos Algébricos' },
        { mode: 'associacao', title: 'Fórmulas e Nomes' },
        { mode: 'platformer', kind: 'special', title: 'Salto Parabólico' },
        { mode: 'questionario', kind: 'chest', title: 'Baú de Bhaskara' },
        { mode: 'forca', title: 'Incógnita Oculta' },
        { mode: 'toupeiras', title: 'Caça às Raízes' },
        { mode: 'pac-mania', kind: 'special', title: 'Labirinto Linear' },
        { mode: 'roleta', kind: 'review', title: 'Roleta Algébrica' },
      ],
    },
    {
      title: 'Geometria Plana e Espacial',
      description: 'Áreas, perímetros, Pitágoras, círculos, volumes e trigonometria.',
      subtopics: ['Áreas', 'Pitágoras', 'Volumes', 'Trigonometria'],
      stages: [
        { mode: 'imagem-legenda', title: 'Triângulo Retângulo' },
        { mode: 'quiz-revelacao', title: 'Forma Revelada' },
        { mode: 'arkanoid-edu', kind: 'special', title: 'Ângulos e Rebotes' },
        { mode: 'questionario', kind: 'chest', title: 'Baú de Euclides' },
        { mode: 'classificacao-rapida', title: '2D ou 3D?' },
        { mode: 'combine-pares', title: 'Memória Geométrica' },
        { mode: 'mystery-quest', kind: 'special', title: 'Templo de Pitágoras' },
        { mode: 'abra-caixa', kind: 'review', title: 'Sólidos Secretos' },
      ],
    },
    {
      title: 'Estatística e Probabilidade',
      description: 'Média, moda, mediana, desvio padrão, combinatória e análise de chances.',
      subtopics: ['Média e Mediana', 'Probabilidade', 'Combinatória', 'Gráficos'],
      stages: [
        { mode: 'cartas-aleatorias', title: 'Baralho do Acaso' },
        { mode: 'caca-palavras', title: 'Grade Estatística' },
        { mode: 'simon-edu', kind: 'special', title: 'Sequência Provável' },
        { mode: 'questionario', kind: 'chest', title: 'Baú das Chances' },
        { mode: 'complete-frase', title: 'Dados Completos' },
        { mode: 'frutas-voadoras', title: 'Amostra no Ar' },
        { mode: 'knowledge-racing', kind: 'special', title: 'GP da Probabilidade' },
        { mode: 'flashcards', kind: 'review', title: 'Revisão Estatística' },
      ],
    },
    {
      title: 'Financeira e Lógica',
      description: 'Juros simples e compostos, amortização, proposições e equivalências lógicas.',
      subtopics: ['Juros Simples', 'Juros Compostos', 'Negações', 'Equivalências'],
      stages: [
        { mode: 'par-sem-par', title: 'Equivalência Lógica' },
        { mode: 'palavras-cruzadas', title: 'Cruzadas Financeiras' },
        { mode: 'investigacao-digital', kind: 'special', title: 'Auditoria do Cofre' },
        { mode: 'questionario', kind: 'chest', title: 'Baú dos Juros' },
        { mode: 'assista-memorize', title: 'Padrões e Séries' },
        { mode: 'vire-pecas', title: 'Tabela-Verdade' },
        { mode: 'labirinto-rapido', title: 'Rota do Montante' },
        { mode: 'boss-battle', kind: 'boss', title: 'Chefe Final: Teorema' },
      ],
    },
  ],
  saude: [
    {
      title: 'Anatomia e Fisiologia',
      description: 'Sistemas cardiovascular, respiratório, nervoso, renal e digestório.',
      subtopics: ['Coração', 'Pulmões', 'Sistema Nervoso', 'Rins'],
      stages: [
        { mode: 'questionario', title: 'Corpo em Equilíbrio' },
        { mode: 'combine-pares', title: 'Órgãos e Funções' },
        { mode: 'tower-defense', kind: 'special', title: 'Defesa Celular' },
        { mode: 'questionario', kind: 'chest', title: 'Baú Vital' },
        { mode: 'ordem-classificacao', title: 'Rota da Digestão' },
        { mode: 'anagrama', title: 'Anatomia Oculta' },
        { mode: 'pac-mania', kind: 'special', title: 'Circulação Rápida' },
        { mode: 'boss-battle', kind: 'boss', title: 'Chefe: Patógeno Alfa' },
      ],
    },
    {
      title: 'Nutrição e Alimentação',
      description: 'Macronutrientes, vitaminas, fibras, hidratação e o Guia Alimentar brasileiro.',
      subtopics: ['Macronutrientes', 'Vitaminas', 'In Natura', 'Metabolismo'],
      stages: [
        { mode: 'classificacao', title: 'Guia Alimentar' },
        { mode: 'imagem-legenda', title: 'Pirâmide Equilibrada' },
        { mode: 'frutas-voadoras', title: 'Colheita Nutritiva' },
        { mode: 'questionario', kind: 'chest', title: 'Baú da Energia' },
        { mode: 'platformer', kind: 'special', title: 'Trilha das Vitaminas' },
        { mode: 'forca', title: 'Nutriente Secreto' },
        { mode: 'verdadeiro-falso', title: 'Mitos da Dieta' },
        { mode: 'game-show', kind: 'review', title: 'Show da Nutrição' },
      ],
    },
    {
      title: 'Imunidade e Saúde Pública',
      description: 'Vacinas, soros, antibióticos, prevenção de epidemias e os princípios do SUS.',
      subtopics: ['Vacinas e Soros', 'SUS', 'Prevenção', 'Epidemiologia'],
      stages: [
        { mode: 'classificacao-rapida', title: 'Vírus ou Bactéria?' },
        { mode: 'associacao', title: 'Defesa e Ação' },
        { mode: 'investigacao-digital', kind: 'special', title: 'Alerta Bio-Lab' },
        { mode: 'questionario', kind: 'chest', title: 'Baú do SUS' },
        { mode: 'caca-palavras', title: 'Painel Imune' },
        { mode: 'estoura-baloes', title: 'Anticorpos no Ar' },
        { mode: 'space-invaders', kind: 'special', title: 'Guardiões da Imunidade' },
        { mode: 'roleta', kind: 'review', title: 'Roleta Preventiva' },
      ],
    },
    {
      title: 'Saúde Mental e Sono',
      description: 'Bem-estar emocional, estresse, higiene do sono, ciclo circadiano e apoio.',
      subtopics: ['Bem-Estar', 'Sono REM', 'Burnout', 'Autocuidado'],
      stages: [
        { mode: 'flashcards', title: 'Cartões da Mente' },
        { mode: 'desembaralhe', title: 'Frases de Cuidado' },
        { mode: 'simon-edu', kind: 'special', title: 'Ritmo Circadiano' },
        { mode: 'questionario', kind: 'chest', title: 'Baú da Calma' },
        { mode: 'par-sem-par', title: 'Hormônio e Função' },
        { mode: 'assista-memorize', title: 'Foco e Memória' },
        { mode: 'mystery-quest', kind: 'special', title: 'Clínica do Equilíbrio' },
        { mode: 'abra-caixa', kind: 'review', title: 'Caixas do Sono' },
      ],
    },
    {
      title: 'Atividade Física e Ergonomia',
      description: 'Recomendações da OMS, treino de força, postura, pausas e prevenção de lesões.',
      subtopics: ['Aeróbico', 'Força', 'Postura', 'Regra 20-20-20'],
      stages: [
        { mode: 'complete-frase', title: 'Corpo Ativo' },
        { mode: 'aviao', title: 'Fôlego nas Alturas' },
        { mode: 'knowledge-racing', kind: 'special', title: 'Maratona do Saber' },
        { mode: 'questionario', kind: 'chest', title: 'Baú do Atleta' },
        { mode: 'palavras-cruzadas', title: 'Cruzadas Ergonômicas' },
        { mode: 'toupeiras', title: 'Reflexo Saudável' },
        { mode: 'arkanoid-edu', kind: 'special', title: 'Ritmo e Impacto' },
        { mode: 'cartas-aleatorias', kind: 'review', title: 'Baralho do Movimento' },
      ],
    },
    {
      title: 'Primeiros Socorros',
      description: 'Condutas seguras em emergências, RCP, engasgo, queimaduras e prevenção.',
      subtopics: ['Segurança da Cena', 'RCP e DEA', 'Queimaduras', 'Prevenção'],
      stages: [
        { mode: 'digite-resposta', title: 'Protocolo Direto' },
        { mode: 'risco-recompensa', title: 'Decisão Rápida' },
        { mode: 'tetris-quiz', kind: 'special', title: 'Triagem em Blocos' },
        { mode: 'questionario', kind: 'chest', title: 'Baú de Resgate' },
        { mode: 'soletrando', title: 'Termos Clínicos' },
        { mode: 'vire-pecas', title: 'Kit de Emergência' },
        { mode: 'mina-edu', kind: 'special', title: 'Resgate Subterrâneo' },
        { mode: 'boss-battle', kind: 'boss', title: 'Chefe Final: Emergência' },
      ],
    },
  ],
};

function buildAreaTrail(area: AreaId): TrailUnit[] {
  const seeds = UNIT_TEMPLATES[area];
  let globalIndex = 0;
  return seeds.map((seed, uIdx) => {
    const unitNumber = uIdx + 1;
    const stages: TrailStage[] = seed.stages.map((st, sIdx) => {
      const kind: StageKind = st.kind ?? (GAME_MODES[st.mode].isSpecial ? 'special' : 'normal');
      const stage: TrailStage = {
        id: `${area}-u${unitNumber}-s${sIdx + 1}`,
        area,
        unitNumber,
        orderInUnit: sIdx + 1,
        globalIndex,
        title: st.title ?? GAME_MODES[st.mode].shortName,
        subtitle: kind === 'chest' ? 'Recompensa de moedas' : GAME_MODES[st.mode].name,
        kind,
        mode: st.mode,
        chestCoins: kind === 'chest' ? 70 + unitNumber * 20 : undefined,
      };
      globalIndex += 1;
      return stage;
    });
    return {
      id: `${area}-unit-${unitNumber}`,
      area,
      number: unitNumber,
      title: seed.title,
      description: seed.description,
      subtopics: seed.subtopics,
      stages,
    };
  });
}

export const TRAILS_BY_AREA: Record<AreaId, TrailUnit[]> = {
  tecnologia: buildAreaTrail('tecnologia'),
  'conhecimentos-gerais': buildAreaTrail('conhecimentos-gerais'),
  matematica: buildAreaTrail('matematica'),
  saude: buildAreaTrail('saude'),
};

export function getAllStagesInArea(area: AreaId): TrailStage[] {
  return TRAILS_BY_AREA[area].flatMap((u) => u.stages);
}

export function findNextPlayableStage(area: AreaId, completedIds: Set<string>, openedChests: Set<string>): TrailStage {
  const all = getAllStagesInArea(area);
  for (const s of all) {
    if (s.kind === 'chest') {
      if (!openedChests.has(s.id)) return s;
    } else if (!completedIds.has(s.id)) {
      return s;
    }
  }
  return all[all.length - 1];
}
