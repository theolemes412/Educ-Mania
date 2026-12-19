import {
  AreaId,
  ClassificationSet,
  DiagramSet,
  InvestigationCase,
  SequenceSet,
} from '../types/game';

export const CLASSIFICATION_SETS: Record<AreaId, ClassificationSet[]> = {
  tecnologia: [
    {
      id: 'cls-tec-1',
      area: 'tecnologia',
      titulo: 'Hardware ou Software?',
      categorias: ['Hardware (físico)', 'Software (lógico)'],
      itens: [
        { texto: 'Processador (CPU)', categoria: 0, explicacao: 'Componente eletrônico físico.' },
        { texto: 'Memória RAM', categoria: 0, explicacao: 'Módulo físico de memória volátil.' },
        { texto: 'Sistema Linux', categoria: 1, explicacao: 'Sistema operacional lógico.' },
        { texto: 'Navegador Web', categoria: 1, explicacao: 'Aplicativo executado pelo SO.' },
        { texto: 'SSD NVMe', categoria: 0, explicacao: 'Unidade física de armazenamento.' },
        { texto: 'Compilador C++', categoria: 1, explicacao: 'Programa que traduz código-fonte.' },
        { texto: 'Placa-mãe', categoria: 0, explicacao: 'Circuito físico principal.' },
        { texto: 'Banco PostgreSQL', categoria: 1, explicacao: 'Sistema gerenciador de banco de dados.' },
      ],
    },
    {
      id: 'cls-tec-2',
      area: 'tecnologia',
      titulo: 'Proteção ou Ameaça?',
      categorias: ['Defesa / Segurança', 'Ameaça / Ataque'],
      itens: [
        { texto: 'Firewall', categoria: 0, explicacao: 'Filtra tráfego suspeito.' },
        { texto: 'Ransomware', categoria: 1, explicacao: 'Sequestra arquivos com criptografia.' },
        { texto: 'Phishing', categoria: 1, explicacao: 'Golpe de engenharia social.' },
        { texto: 'Autenticação 2FA', categoria: 0, explicacao: 'Segunda camada de verificação.' },
        { texto: 'SQL Injection', categoria: 1, explicacao: 'Explora falhas em consultas.' },
        { texto: 'Backup 3-2-1', categoria: 0, explicacao: 'Redundância contra perda de dados.' },
        { texto: 'DDoS', categoria: 1, explicacao: 'Sobrecarga distribuída de servidor.' },
        { texto: 'Criptografia TLS', categoria: 0, explicacao: 'Protege dados em trânsito.' },
      ],
    },
  ],
  'conhecimentos-gerais': [
    {
      id: 'cls-cg-1',
      area: 'conhecimentos-gerais',
      titulo: 'Fontes de Energia',
      categorias: ['Renovável', 'Não renovável'],
      itens: [
        { texto: 'Energia solar', categoria: 0, explicacao: 'Abundante e continuamente renovada.' },
        { texto: 'Petróleo', categoria: 1, explicacao: 'Combustível fóssil finito.' },
        { texto: 'Energia eólica', categoria: 0, explicacao: 'Gerada pela força dos ventos.' },
        { texto: 'Carvão mineral', categoria: 1, explicacao: 'Fóssil altamente emissor de CO₂.' },
        { texto: 'Biomassa', categoria: 0, explicacao: 'Matéria orgânica regenerável.' },
        { texto: 'Gás natural', categoria: 1, explicacao: 'Fóssil de reservas limitadas.' },
        { texto: 'Hidrelétrica', categoria: 0, explicacao: 'Usa o ciclo contínuo da água.' },
        { texto: 'Urânio nuclear', categoria: 1, explicacao: 'Mineral finito extraído do solo.' },
      ],
    },
    {
      id: 'cls-cg-2',
      area: 'conhecimentos-gerais',
      titulo: 'Os Três Poderes no Brasil',
      categorias: ['Executivo', 'Legislativo', 'Judiciário'],
      itens: [
        { texto: 'Presidente da República', categoria: 0, explicacao: 'Chefia o Executivo federal.' },
        { texto: 'Câmara dos Deputados', categoria: 1, explicacao: 'Elabora leis federais.' },
        { texto: 'STF', categoria: 2, explicacao: 'Guardião da Constituição.' },
        { texto: 'Prefeito', categoria: 0, explicacao: 'Administra o município.' },
        { texto: 'Senado Federal', categoria: 1, explicacao: 'Representa estados e DF.' },
        { texto: 'Juiz de Direito', categoria: 2, explicacao: 'Julga conflitos segundo a lei.' },
      ],
    },
  ],
  matematica: [
    {
      id: 'cls-mat-1',
      area: 'matematica',
      titulo: 'Racional ou Irracional?',
      categorias: ['Racional', 'Irracional'],
      itens: [
        { texto: '3/4', categoria: 0, explicacao: 'Fração de inteiros.' },
        { texto: '√2', categoria: 1, explicacao: 'Decimal infinito não periódico.' },
        { texto: '0,333...', categoria: 0, explicacao: 'Equivale a 1/3.' },
        { texto: 'π (Pi)', categoria: 1, explicacao: '3,14159... não periódico.' },
        { texto: '−12', categoria: 0, explicacao: 'Todo inteiro é racional.' },
        { texto: '√5', categoria: 1, explicacao: 'Raiz de primo é irracional.' },
        { texto: '√9', categoria: 0, explicacao: 'Vale exatamente 3.' },
        { texto: 'Número e (Euler)', categoria: 1, explicacao: 'Constante irracional ≈ 2,718.' },
      ],
    },
    {
      id: 'cls-mat-2',
      area: 'matematica',
      titulo: 'Plano (2D) ou Espacial (3D)?',
      categorias: ['Figura Plana', 'Sólido Espacial'],
      itens: [
        { texto: 'Trapézio', categoria: 0, explicacao: 'Quadrilátero bidimensional.' },
        { texto: 'Cilindro', categoria: 1, explicacao: 'Possui volume tridimensional.' },
        { texto: 'Hexágono', categoria: 0, explicacao: 'Polígono de 6 lados no plano.' },
        { texto: 'Pirâmide', categoria: 1, explicacao: 'Poliedro com altura e volume.' },
        { texto: 'Losango', categoria: 0, explicacao: 'Figura plana de 4 lados iguais.' },
        { texto: 'Esfera', categoria: 1, explicacao: 'Corpo redondo 3D.' },
      ],
    },
  ],
  saude: [
    {
      id: 'cls-sau-1',
      area: 'saude',
      titulo: 'In Natura ou Ultraprocessado?',
      categorias: ['In natura / mínimo', 'Ultraprocessado'],
      itens: [
        { texto: 'Feijão preto', categoria: 0, explicacao: 'Alimento minimamente processado.' },
        { texto: 'Refrigerante', categoria: 1, explicacao: 'Rico em açúcar/aditivos industriais.' },
        { texto: 'Banana prata', categoria: 0, explicacao: 'Fruta fresca in natura.' },
        { texto: 'Biscoito recheado', categoria: 1, explicacao: 'Formulação industrial ultraprocessada.' },
        { texto: 'Ovo cozido', categoria: 0, explicacao: 'Fonte proteica in natura.' },
        { texto: 'Macarrão instantâneo', categoria: 1, explicacao: 'Frito industrialmente com alto sódio.' },
        { texto: 'Aveia em flocos', categoria: 0, explicacao: 'Cereal minimamente processado.' },
        { texto: 'Salsicha embutida', categoria: 1, explicacao: 'Carne ultraprocessada com conservantes.' },
      ],
    },
    {
      id: 'cls-sau-2',
      area: 'saude',
      titulo: 'Vírus ou Bactéria?',
      categorias: ['Viral', 'Bacteriana'],
      itens: [
        { texto: 'Dengue', categoria: 0, explicacao: 'Causada pelo vírus DENV.' },
        { texto: 'Tuberculose', categoria: 1, explicacao: 'Causada pelo bacilo de Koch.' },
        { texto: 'Gripe (Influenza)', categoria: 0, explicacao: 'Infecção viral respiratória.' },
        { texto: 'Tétano', categoria: 1, explicacao: 'Causado por Clostridium tetani.' },
        { texto: 'Sarampo', categoria: 0, explicacao: 'Doença viral evitável por vacina.' },
        { texto: 'Leptospirose', categoria: 1, explicacao: 'Causada pela bactéria Leptospira.' },
      ],
    },
  ],
};

export const SEQUENCE_SETS: Record<AreaId, SequenceSet[]> = {
  tecnologia: [
    {
      id: 'seq-tec-1',
      area: 'tecnologia',
      titulo: 'Hierarquia de Memória (mais rápida → mais lenta)',
      instrucao: 'Ordene da memória de acesso mais rápido para a mais lenta.',
      itensOrdenados: ['Registradores da CPU', 'Memória Cache (L1/L2)', 'Memória RAM', 'SSD NVMe', 'HD Mecânico'],
      explicacao: 'Quanto mais próxima da CPU, menor a latência e menor a capacidade típica.',
    },
    {
      id: 'seq-tec-2',
      area: 'tecnologia',
      titulo: 'Fluxo de uma Requisição Web',
      instrucao: 'Coloque as etapas na ordem em que acontecem ao abrir um site.',
      itensOrdenados: [
        'Usuário digita o endereço',
        'DNS traduz domínio para IP',
        'Handshake TCP/TLS',
        'Envio do pedido HTTPS',
        'Navegador renderiza o HTML',
      ],
      explicacao: 'Primeiro descobre-se o IP, depois estabelece-se a conexão segura e só então o conteúdo é baixado e exibido.',
    },
  ],
  'conhecimentos-gerais': [
    {
      id: 'seq-cg-1',
      area: 'conhecimentos-gerais',
      titulo: 'Linha do Tempo do Brasil',
      instrucao: 'Ordene do evento mais antigo para o mais recente.',
      itensOrdenados: [
        'Chegada da Família Real (1808)',
        'Independência do Brasil (1822)',
        'Abolição da Escravidão (1888)',
        'Proclamação da República (1889)',
        'Constituição Cidadã (1988)',
      ],
      explicacao: 'Esses marcos estruturam a passagem de Colônia para Império e República democrática.',
    },
    {
      id: 'seq-cg-2',
      area: 'conhecimentos-gerais',
      titulo: 'Etapas do Método Científico',
      instrucao: 'Ordene do primeiro passo até a conclusão.',
      itensOrdenados: [
        'Observação do fenômeno',
        'Formulação da hipótese',
        'Experimentação controlada',
        'Análise dos resultados',
        'Conclusão e divulgação',
      ],
      explicacao: 'A ciência testa hipóteses com evidências reproduzíveis antes de consolidar conclusões.',
    },
  ],
  matematica: [
    {
      id: 'seq-mat-1',
      area: 'matematica',
      titulo: 'Ordem de Precedência das Operações',
      instrucao: 'Ordene do que se resolve primeiro ao que se resolve por último.',
      itensOrdenados: [
        'Parênteses e colchetes',
        'Potências e raízes',
        'Multiplicações e divisões',
        'Adições e subtrações',
      ],
      explicacao: 'Seguir a precedência (PEMDAS) garante um único resultado correto em expressões numéricas.',
    },
    {
      id: 'seq-mat-2',
      area: 'matematica',
      titulo: 'Ordem Crescente de Valores',
      instrucao: 'Ordene do menor número para o maior.',
      itensOrdenados: ['1/4 (0,25)', '0,5', '3/4 (0,75)', '1,2', '√4 (2)'],
      explicacao: 'Converter todos para a forma decimal facilita a comparação exata.',
    },
  ],
  saude: [
    {
      id: 'seq-sau-1',
      area: 'saude',
      titulo: 'Caminho do Alimento na Digestão',
      instrucao: 'Ordene os órgãos pela passagem do alimento.',
      itensOrdenados: ['Boca', 'Esôfago', 'Estômago', 'Intestino delgado', 'Intestino grosso'],
      explicacao: 'A absorção principal de nutrientes ocorre no intestino delgado; a de água, no grosso.',
    },
    {
      id: 'seq-sau-2',
      area: 'saude',
      titulo: 'Caminho do Ar na Inspiração',
      instrucao: 'Ordene da entrada até a troca gasosa.',
      itensOrdenados: ['Cavidade nasal', 'Faringe e laringe', 'Traqueia', 'Brônquios', 'Alvéolos pulmonares'],
      explicacao: 'O ar é filtrado, aquecido e conduzido até os alvéolos, onde ocorre a hematose.',
    },
  ],
};

export const DIAGRAM_SETS: Record<AreaId, DiagramSet[]> = {
  tecnologia: [
    {
      id: 'diag-tec-1',
      area: 'tecnologia',
      titulo: 'Arquitetura Básica de um Computador',
      subtitulo: 'Identifique cada bloco essencial do modelo de Von Neumann.',
      svgKey: 'cpu-arch',
      pins: [
        { id: 'p1', x: 50, y: 24, label: 'CPU (Processador)', dica: 'Executa cálculos e controla instruções.' },
        { id: 'p2', x: 50, y: 58, label: 'Memória RAM', dica: 'Guarda dados em uso de forma volátil.' },
        { id: 'p3', x: 16, y: 50, label: 'Entrada', dica: 'Teclado, mouse e microfone.' },
        { id: 'p4', x: 84, y: 50, label: 'Saída', dica: 'Monitor e caixas de som.' },
      ],
      explicacao: 'A arquitetura de Von Neumann organiza o computador em entrada, saída, CPU e memória principal conectadas por barramentos.',
    },
  ],
  'conhecimentos-gerais': [
    {
      id: 'diag-cg-1',
      area: 'conhecimentos-gerais',
      titulo: 'Camadas Internas da Terra',
      subtitulo: 'Associe cada marcador à respectiva camada do planeta.',
      svgKey: 'earth-layers',
      pins: [
        { id: 'p1', x: 50, y: 12, label: 'Crosta', dica: 'Camada sólida e fina mais externa.' },
        { id: 'p2', x: 50, y: 28, label: 'Manto', dica: 'Camada intermediária com magma e convecção.' },
        { id: 'p3', x: 50, y: 42, label: 'Núcleo Externo', dica: 'Camada metálica líquida (ferro e níquel).' },
        { id: 'p4', x: 50, y: 54, label: 'Núcleo Interno', dica: 'Centro sólido sob altíssima pressão.' },
      ],
      explicacao: 'A temperatura e a pressão crescem da crosta até o núcleo interno metálico sólido.',
    },
  ],
  matematica: [
    {
      id: 'diag-mat-1',
      area: 'matematica',
      titulo: 'Triângulo Retângulo',
      subtitulo: 'Identifique os elementos fundamentais em relação ao ângulo θ.',
      svgKey: 'right-triangle',
      pins: [
        { id: 'p1', x: 54, y: 38, label: 'Hipotenusa', dica: 'Maior lado, oposto ao ângulo de 90°.' },
        { id: 'p2', x: 24, y: 52, label: 'Cateto Oposto', dica: 'Fica em frente ao ângulo θ.' },
        { id: 'p3', x: 52, y: 80, label: 'Cateto Adjacente', dica: 'Forma o ângulo θ junto da hipotenusa.' },
        { id: 'p4', x: 31, y: 72, label: 'Ângulo Reto (90°)', dica: 'Quina perpendicular do triângulo.' },
      ],
      explicacao: 'Esses quatro elementos fundamentam o Teorema de Pitágoras e as razões trigonométricas seno, cosseno e tangente.',
    },
  ],
  saude: [
    {
      id: 'diag-sau-1',
      area: 'saude',
      titulo: 'Pirâmide Alimentar Equilibrada',
      subtitulo: 'Posicione cada grupo do topo (consumo moderado) à base.',
      svgKey: 'food-pyramid',
      pins: [
        { id: 'p1', x: 50, y: 20, label: 'Açúcares e Óleos', dica: 'Topo: consumo bem reduzido.' },
        { id: 'p2', x: 50, y: 40, label: 'Proteínas e Laticínios', dica: 'Carnes, ovos, leite e feijões.' },
        { id: 'p3', x: 50, y: 60, label: 'Frutas e Hortaliças', dica: 'Fontes ricas de vitaminas e fibras.' },
        { id: 'p4', x: 50, y: 80, label: 'Água e Carboidratos Integrais', dica: 'Base energética e hidratação diária.' },
      ],
      explicacao: 'A base concentra alimentos de maior consumo diário e o topo reúne itens que exigem moderação.',
    },
  ],
};

export const INVESTIGATION_CASES: Record<AreaId, InvestigationCase> = {
  tecnologia: {
    id: 'inv-tec-1',
    area: 'tecnologia',
    codinome: 'OPERAÇÃO CHAVE QUEBRADA',
    titulo: 'O Vazamento no Servidor Atlas',
    briefing:
      'Um lote de registros criptografados do laboratório Atlas desapareceu às 02h14. Explore os arquivos no terminal, decodifique os registros bloqueados respondendo corretamente e identifique o responsável.',
    suspeitos: [
      { nome: 'Helena Costa', papel: 'Analista de Backup', pista: 'Executou rotina automática às 23h00 com hash válido.' },
      { nome: 'Bruno Teles', papel: 'Administrador de Rede', pista: 'Criou túnel SSH na porta 22 às 02h14 usando conta sem 2FA.' },
      { nome: 'Lívia Prado', papel: 'Desenvolvedora Front-end', pista: 'Sem permissão de leitura no servidor Atlas.' },
    ],
    culpadoIndex: 1,
    arquivos: [
      {
        nome: 'relatorio.txt',
        bloqueado: false,
        conteudo: 'INCIDENTE: 02h14. Transferência incomum de 4,2 GB para IP externo. Consulte auth.log e firewall.enc.',
        pistaRevelada: 'Horário exato do ataque: 02h14.',
      },
      {
        nome: 'auth.log',
        bloqueado: true,
        conteudo: '[02:13:52] LOGIN OK user=bteles auth=password_only (2FA desativado)\n[02:14:05] OPEN TUNNEL port=22 -> 198.51.100.77',
        pistaRevelada: 'O usuário bteles entrou sem 2FA exatamente às 02h13.',
      },
      {
        nome: 'firewall.enc',
        bloqueado: true,
        conteudo: 'REGRA #09 ALTERADA: saída liberada temporariamente pelo grupo NET_ADMIN às 02h12. Hashes de Helena e Lívia intactos.',
        pistaRevelada: 'A regra foi aberta por alguém do grupo NET_ADMIN (Rede).',
      },
    ],
    conclusao:
      'Caso encerrado! Bruno Teles desativou o 2FA e abriu uma exceção no firewall para copiar os dados via SSH. A auditoria restaurou as políticas de acesso mínimo.',
  },
  'conhecimentos-gerais': {
    id: 'inv-cg-1',
    area: 'conhecimentos-gerais',
    codinome: 'ARQUIVO CIDADE HISTÓRICA',
    titulo: 'O Manuscrito de 1822',
    briefing:
      'Uma carta rara do Arquivo Nacional foi trocada por uma réplica moderna. Inspecione os registros digitais do museu e descubra quem adulterou a vitrine.',
    suspeitos: [
      { nome: 'Prof. Henrique', papel: 'Curador de História', pista: 'Estava em palestra gravada em Ouro Preto.' },
      { nome: 'Camila Moura', papel: 'Restauradora de Papel', pista: 'Retirou tinta anacrônica e desligou o sensor da sala Imperial.' },
      { nome: 'Rafael Dias', papel: 'Segurança Noturno', pista: 'Ronda confirmada apenas na ala de Geografia.' },
    ],
    culpadoIndex: 1,
    arquivos: [
      {
        nome: 'ocorrencia.txt',
        bloqueado: false,
        conteudo: 'SALA IMPERIAL: réplica detectada por análise de fibras de papel. Decifre sensor.log e laudo.enc.',
        pistaRevelada: 'A troca envolveu substituição técnica com papel falso.',
      },
      {
        nome: 'sensor.log',
        bloqueado: true,
        conteudo: 'VITRINE_1822 pausada por 11 minutos usando crachá do setor RESTAURAÇÃO às 19h40.',
        pistaRevelada: 'Apenas o setor de Restauração pausou a vitrine.',
      },
      {
        nome: 'laudo.enc',
        bloqueado: true,
        conteudo: 'Amostra de verniz coincide com frasco assinado por C. Moura. Prof. Henrique tem álibi confirmado em MG.',
        pistaRevelada: 'O verniz pertence ao estoque de Camila Moura.',
      },
    ],
    conclusao:
      'Mistério solucionado! Camila Moura usou acesso técnico de restauração para trocar o documento. O manuscrito original foi recuperado intacto.',
  },
  matematica: {
    id: 'inv-mat-1',
    area: 'matematica',
    codinome: 'PROTOCOLO COFRE PRIMO',
    titulo: 'O Desvio na Planilha Financeira',
    briefing:
      'Uma auditoria apontou uma diferença exata de R$ 12.000 em um fundo de bolsas de estudo. Decifre os extratos no terminal para identificar o autor do ajuste irregular.',
    suspeitos: [
      { nome: 'Diego Farias', papel: 'Auditor Externo', pista: 'Assinou o alerta inicial que revelou o erro.' },
      { nome: 'Marina Lemos', papel: 'Estagiária de Estatística', pista: 'Acesso somente leitura aos gráficos.' },
      { nome: 'Sérgio Nogueira', papel: 'Tesoureiro Chefe', pista: 'Alterou a taxa de juros compostos na fórmula e transferiu o saldo.' },
    ],
    culpadoIndex: 2,
    arquivos: [
      {
        nome: 'resumo.txt',
        bloqueado: false,
        conteudo: 'DIFERENÇA: R$ 12.000 não contabilizados após fechamento trimestral. Analise formula.log e extrato.enc.',
        pistaRevelada: 'O desvio ocorreu na fórmula de juros do fechamento.',
      },
      {
        nome: 'formula.log',
        bloqueado: true,
        conteudo: 'Célula B14 alterada de composto para simples por perfil TESOURARIA_MASTER. Diferença redirecionada.',
        pistaRevelada: 'O perfil TESOURARIA_MASTER modificou o cálculo.',
      },
      {
        nome: 'extrato.enc',
        bloqueado: true,
        conteudo: 'Aprovação eletrônica vinculada ao token #409 (Sérgio Nogueira). Diego e Marina sem permissões de edição.',
        pistaRevelada: 'Token #409 confirma assinatura de Sérgio Nogueira.',
      },
    ],
    conclusao:
      'Auditoria concluída! Sérgio Nogueira alterou a fórmula de juros para ocultar a diferença. Os R$ 12.000 foram devolvidos ao fundo de bolsas.',
  },
  saude: {
    id: 'inv-sau-1',
    area: 'saude',
    codinome: 'ALERTA BIO-LAB',
    titulo: 'O Surto no Refeitório Central',
    briefing:
      'Dezenove funcionários apresentaram mal-estar após o almoço. Investigue os registros sanitários do laboratório e descubra a fonte exata da contaminação.',
    suspeitos: [
      { nome: 'Lote de Arroz Cozido', papel: 'Prato quente (82 °C)', pista: 'Mantido acima de 65 °C, sem contaminação.' },
      { nome: 'Molho de Maionese Caseira', papel: 'Buffet frio', pista: 'Ficou 4 horas sem refrigeração; presença de Salmonella.' },
      { nome: 'Água Mineral Lacrada', papel: 'Bebida', pista: 'Laudo microbiológico totalmente negativo.' },
    ],
    culpadoIndex: 1,
    arquivos: [
      {
        nome: 'boletim.txt',
        bloqueado: false,
        conteudo: '19 casos com início entre 12h e 24h após o almoço. Desbloqueie temp.log e cultura.enc para rastrear.',
        pistaRevelada: 'Sintomas compatíveis com infecção alimentar.',
      },
      {
        nome: 'temp.log',
        bloqueado: true,
        conteudo: 'Buffet quente: 82 °C (OK). Pista fria da maionese: refrigerador desligado por 4h (24 °C — zona de risco!).',
        pistaRevelada: 'A maionese ficou 4 horas na zona de risco térmico.',
      },
      {
        nome: 'cultura.enc',
        bloqueado: true,
        conteudo: 'Amostra MAIONESE-02: positivo para Salmonella enterica. Arroz e água: negativos.',
        pistaRevelada: 'Cultura confirma Salmonella no molho de maionese.',
      },
    ],
    conclusao:
      'Investigação epidemiológica encerrada! A falha na refrigeração da maionese caseira causou o surto de Salmonella. Os protocolos de cadeia fria foram corrigidos.',
  },
};
