export type PhaseKind = 'info' | 'objetivos' | 'conceito' | 'pesquisa' | 'regras' | 'debrief' | 'premiacao' | 'single' | 'multi' | 'order'

export interface Option {
  id: string
  label: string
}

export interface Objective {
  text: string
  cell: string
}

export interface ConceptStep {
  label: string
  detail?: string
}

export interface Research {
  intro?: string
  prompt: string
  scaffold?: string[]
  example?: { label: string; value: string }[]
  exampleNote?: string
  excerpt?: string
  template?: string
  hint?: string
  sourceLabel?: string
  sourceUrl?: string
  minutes: number
}

export interface TlBlock {
  start: number // hora decimal (14.5 = 14h30)
  end: number
  label?: string
  kind: 'existing' | 'request' | 'invalid'
}

export interface TlLane {
  name: string
  blocks: TlBlock[]
}

export interface TimelineSpec {
  day: string
  window: [number, number]
  lanes: TlLane[]
}

export interface Phase {
  id: string
  act: string
  activity: number // 1..5
  title: string
  prompt: string
  kind: PhaseKind
  options?: Option[]
  correctIds?: string[] // single: 1 item · multi: vários
  correctOrder?: string[] // order
  explain?: string
  timeline?: TimelineSpec
  objectives?: Objective[] // kind 'objetivos'
  objectivesText?: string // kind 'objetivos' (texto único, com **negrito**)
  flow?: { icon?: string; label: string; sub?: string }[] // kind 'objetivos' (fluxograma)
  contrast?: {
    leftTitle: string
    leftText: string
    leftNote?: string
    rightTitle: string
    rightText: string
    rightNote?: string
  } // kind 'conceito' (diagrama de contraste)
  analogies?: { icon: string; title: string; detail: string }[] // kind 'conceito'
  art?: 'sandwich' | 'map' | 'goal' | 'airport' | 'delivery' // kind 'conceito' (ilustração)
  artList?: ('goal' | 'airport' | 'delivery' | 'checklist' | 'levels' | 'sandwich' | 'map')[] // ilustrações de analogia (qualquer fase)
  analogyDelta?: ('sandwich' | 'map')[] // analogias da Aula 1 estendidas (v1 → e se…)
  recap?: { name: string; detail?: string }[] // retomada: conceitos da aula anterior
  table?: { head: string[]; rows: string[][] } // tabela genérica de apoio
  bullets?: string[] // kind 'conceito' (etiquetas curtas)
  questions?: string[] // kind 'conceito' (perguntas orientadoras)
  filter?: { ok: boolean; text: string }[] // kind 'conceito' (o que importa × o que não importa)
  algorithm?: string[] // kind 'conceito' (instruções resultantes)
  concept?: ConceptStep[] // kind 'conceito'
  definition?: string // conceito: definição destacada
  strategies?: { name: string; detail?: string }[] // estratégias (ex.: de abstração)
  journey?: { name: string; detail?: string }[] // kind 'conceito' (passo a passo com visão visual)
  dialogue?: {
    doc: string
    pergunta: string
    resposta: string
    razao: string
    suposicao: string
  } // kind 'conceito' (conversa de requisitos)
  note?: string // observação final da fase
  pillars?: { name: string; detail?: string }[] // kind 'debrief'
  quote?: string // kind 'debrief'
  question?: string // kind 'debrief' (reflexão)
  sources?: string[] // referências mostradas na fase
  research?: Research // kind 'pesquisa'
  rules?: string[] // kind 'regras'
  robotThinking: string
  robotCorrect: string
  robotWrong: string
}

/** Nome de cada uma das 5 atividades (3 min cada). */
export const ACTIVITIES: Record<number, string> = {
  1: 'Fundamentos',
  2: 'Pesquisa e abstração',
  3: 'Jogo',
  4: 'Simulação',
  5: 'Transferência',
}

export function isInteractive(kind: PhaseKind) {
  return kind === 'single' || kind === 'multi' || kind === 'order'
}

/** Codifica a escolha do jogador numa string (guardada no store). */
export function encodeChoice(kind: PhaseKind, value: string | string[]): string {
  if (Array.isArray(value)) return value.join(kind === 'order' ? '>' : ',')
  return value
}

export function isCorrect(phase: Phase | undefined, choice: string | null): boolean {
  if (!phase || !choice) return false
  if (phase.kind === 'single') return choice === phase.correctIds?.[0]
  if (phase.kind === 'multi') {
    const a = choice.split(',').filter(Boolean).sort().join(',')
    const b = (phase.correctIds || []).slice().sort().join(',')
    return a === b
  }
  if (phase.kind === 'order') return choice === (phase.correctOrder || []).join('>')
  return false
}

export const PHASES: Phase[] = [
  {
    id: 'boot',
    act: 'BOOT',
    activity: 1,
    title: 'Você é o robô',
    prompt:
      'Bem-vindo(a)! Você é o robô e vai receber situações onde precisará decidir.\nEntre pela sua tela e escolha um personagem: é por ele que você joga.',
    kind: 'info',
    robotThinking: 'Sistema iniciado. Aguardando a equipe entrar.',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'objetivos',
    act: 'OBJETIVOS',
    activity: 1,
    title: 'Introdução ao Pensamento Computacional',
    prompt: '',
    kind: 'objetivos',
    flow: [
      { icon: 'understand', label: 'Entender' },
      { icon: 'analyze', label: 'Analisar' },
      { icon: 'decompose', label: 'Decompor' },
      { icon: 'plan', label: 'Planejar' },
      { icon: 'transfer', label: 'Transferir' },
    ],
    objectivesText:
      'Ao final desta aula, você vai **entender** o que é decidir, **analisar** o que realmente importa, **decompor** o problema em partes, **planejar** a solução passo a passo e **transferir** o que aprendeu para uma situação nova.',
    robotThinking: 'Objetivos carregados.',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'conceito',
    act: 'CONCEITO',
    activity: 1,
    title: 'Da intenção às instruções',
    prompt: '“Prepare um sanduíche” expressa um objetivo — mas ainda deixa decisões em aberto.',
    kind: 'conceito',
    art: 'sandwich',
    filter: [
      { ok: true, text: 'quantidade de pão' },
      { ok: true, text: 'restrição alimentar' },
      { ok: false, text: 'cor do prato' },
    ],
    algorithm: [
      'Separe duas fatias de pão.',
      'Coloque o recheio entre elas.',
      'Se houver restrição alimentar, escolha um ingrediente permitido.',
    ],
    sources: [
      'Wing (2006): pensar computacionalmente é mais do que programar.',
      'Exemplo didático autoral (analogia do sanduíche).',
    ],
    robotThinking: 'Abstraindo a decisão humana…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'pesquisa',
    act: 'PESQUISA',
    activity: 2,
    title: 'Pesquisa (3 minutos)',
    prompt: '',
    kind: 'pesquisa',
    research: {
      intro: 'Pesquise nas fontes e depois resuma com as suas palavras.',
      prompt: 'Após a leitura das fontes, responda brevemente **o que é abstração**.',
      sourceLabel: 'Abrir as fontes e responder',
      sourceUrl: '/fonte',
      minutes: 2,
    },
    robotThinking: 'Enquanto vocês pesquisam, eu espero.',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'abstracao',
    act: 'ABSTRAÇÃO',
    activity: 2,
    title: 'Abstração — da situação à representação',
    prompt: 'Objetivo: descobrir se existe um caminho entre a escola e o hospital.',
    kind: 'conceito',
    definition:
      'Abstrair é construir uma representação que preserve o necessário para resolver um problema.',
    journey: [
      {
        name: 'Situação',
        detail:
          'A cidade inteira: ruas, prédios, árvores, fachadas e cruzamentos. Tudo ao mesmo tempo — e nada disso responde à pergunta.',
      },
      {
        name: 'Escolhas',
        detail:
          'Preservamos os locais de interesse, os cruzamentos e suas conexões. Deixamos de fora as cores, as fachadas e as árvores — e sabemos dizer por quê.',
      },
      {
        name: 'Representação',
        detail:
          'Locais viram pontos; passagens possíveis viram conexões. (Escola · Praça · Hospital · Mercado)',
      },
      {
        name: 'Operação',
        detail:
          'Sobre essa representação já podemos agir: partindo da escola, percorremos as conexões e verificamos se dá para chegar ao hospital. É o que torna o exemplo computacional.',
      },
      {
        name: 'Limite',
        detail:
          'Muda a pergunta: “qual o caminho mais rápido?”. Só pontos e conexões não bastam — faltam os tempos. A representação anterior não estava errada: ela atendia a outra pergunta.',
      },
    ],
    sources: [
      'Kramer (2007): abstrair é remover o detalhe desnecessário e generalizar; o valor depende do propósito.',
      'Wing (2006): escolher uma representação adequada — formular o problema e a solução de modo executável.',
      'Armoni (2013): explicitar os níveis de abstração em uso e as passagens entre eles (problema → algoritmo → programa → execução).',
    ],
    robotThinking: 'Nomeando as estratégias de abstração…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'regras',
    act: 'REGRAS',
    activity: 3,
    title: 'As regras do caso',
    prompt:
      'O robô é o agendador de um laboratório: ele recebe pedidos de reserva de horário e decide se aceita ou recusa. Estas são as regras do caso:',
    kind: 'regras',
    rules: [
      'Há um único laboratório.',
      'Toda reserva começa e termina no mesmo dia.',
      'O início deve anteceder o fim.',
      'Reservas aceitas não podem se sobrepor.',
      'Uma reserva pode começar exatamente quando outra termina.',
    ],
    robotThinking: 'Regras carregadas. Quando quiserem, decidam.',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'sensores',
    act: 'SENSORES',
    activity: 3,
    title: 'Quais dados você enxerga?',
    prompt:
      'Você acaba de receber um formulário com diversos dados de uma reserva. Selecione TODOS os dados que são necessários para decidir se ela conflita com alguma já existente.',
    kind: 'multi',
    options: [
      { id: 'data', label: 'Data da reserva' },
      { id: 'inicio', label: 'Horário inicial' },
      { id: 'fim', label: 'Horário final' },
      { id: 'existentes', label: 'Reservas já existentes' },
      { id: 'nome', label: 'Nome do solicitante' },
      { id: 'celular', label: 'Modelo do celular' },
    ],
    correctIds: ['data', 'inicio', 'fim', 'existentes'],
    explain:
      'Abstrair é acertar o conjunto: se faltar um dado essencial, você não consegue decidir; se incluir demais, fica lento e se confunde. Data + início + fim + reservas existentes alimentam a decisão. O nome identifica o responsável (mas não decide conflito) e o celular é irrelevante.',
    robotThinking: 'Processando 6 tipos de dados…',
    robotCorrect: 'Sensores calibrados: só o essencial.',
    robotWrong: 'Fiquei com dados inúteis entupindo meu processamento.',
  },
  {
    id: 'cerebro',
    act: 'CÉREBRO',
    activity: 3,
    title: 'O que NÃO é sua responsabilidade?',
    prompt:
      'Para decidir conflito, você segue alguns passos. Um destes NÃO é sua responsabilidade AGORA. Qual?',
    kind: 'single',
    options: [
      { id: 'validar', label: 'Validar o intervalo (início antes do fim)' },
      { id: 'selecionar', label: 'Consultar reservas na mesma data' },
      { id: 'autenticar', label: 'Autenticar quem está pedindo a reserva' },
      { id: 'comparar', label: 'Comparar sobreposição entre intervalos' },
    ],
    correctIds: ['autenticar'],
    explain:
      'Decompor é separar responsabilidades. Autenticar existe, mas não neste nível. Guarde esta carta: ela volta na Temporada 2.',
    robotThinking: 'Dividindo a decisão em responsabilidades…',
    robotCorrect: 'Etapa removida. Fluxo enxuto.',
    robotWrong: 'Erro: assumi uma tarefa que não era minha agora.',
  },
  {
    id: 'plano',
    act: 'ALGORITMO',
    activity: 4,
    title: 'Monte o plano',
    prompt: 'Ordene as etapas para decidir se uma reserva é aceita.',
    definition:
      'Algoritmo: uma sequência FINITA de passos que transforma uma ENTRADA numa SAÍDA. Aqui: entrada = dados da reserva; saída = aceitar ou recusar.',
    sources: ['Wing (2008): “um algoritmo é uma abstração de um procedimento passo a passo”.'],
    kind: 'order',
    options: [
      { id: 'selecionar', label: 'Consultar outras reservas na mesma data' },
      { id: 'receber', label: 'Receber dados iniciais (data, início e fim)' },
      { id: 'sobrepor', label: 'Verificar se existe sobreposição com alguma reserva já feita na data' },
      { id: 'validar', label: 'Verificar se o início antecede o fim' },
      { id: 'decidir', label: 'Rejeitar se houver conflito; senão aceitar' },
      { id: 'obrigatorios', label: 'Verificar se os dados foram preenchidos corretamente' },
    ],
    correctOrder: ['receber', 'obrigatorios', 'validar', 'selecionar', 'sobrepor', 'decidir'],
    explain:
      'Esta é uma sequência de referência (uma ordem possível), não a única implementação. Primeiro receber e checar os dados; validar o intervalo; só então buscar reservas do mesmo dia e comparar sobreposição; por fim decidir.',
    robotThinking: 'Montando o fluxo de decisão…',
    robotCorrect: 'Fluxo na ordem certa. Nada de conflito.',
    robotWrong: 'Meu fluxo ficou embaralhado — vou errar feio.',
  },
  {
    id: 'd1',
    act: 'DECISÃO 1/4',
    activity: 4,
    title: 'Pedido: 14h30 – 15h30',
    prompt:
      'Já existe aula aprovada das 14h às 15h. Chegou um pedido das 14h30 às 15h30. Aceitar ou recusar?',
    kind: 'single',
    options: [
      { id: 'aceitar', label: 'Aceitar' },
      { id: 'recusar', label: 'Recusar' },
    ],
    correctIds: ['recusar'],
    timeline: {
      day: 'hoje',
      window: [13, 17],
      lanes: [
        {
          name: 'Laboratório',
          blocks: [
            { start: 14, end: 15, label: 'aprovada 14–15', kind: 'existing' },
            { start: 14.5, end: 15.5, label: 'pedido', kind: 'request' },
          ],
        },
      ],
    },
    explain: 'Há sobreposição: 14h30–15h30 invade o intervalo 14h–15h. Recusar.',
    robotThinking: 'Comparando intervalos…',
    robotCorrect: 'Recusei. Duas aulas não cabem na mesma sala.',
    robotWrong: 'PERIGO: deixei duas turmas na mesma sala!',
  },
  {
    id: 'd2',
    act: 'DECISÃO 2/4',
    activity: 4,
    title: 'Pedido: 15h - 16h',
    prompt:
      'A aula existente termina às 15h. Chegou um pedido começando exatamente às 15h. Aceitar ou recusar?',
    kind: 'single',
    options: [
      { id: 'aceitar', label: 'Aceitar' },
      { id: 'recusar', label: 'Recusar' },
    ],
    correctIds: ['aceitar'],
    timeline: {
      day: 'hoje',
      window: [13, 17],
      lanes: [
        {
          name: 'Laboratório',
          blocks: [
            { start: 14, end: 15, label: 'aprovada 14–15', kind: 'existing' },
            { start: 15, end: 16, label: 'pedido', kind: 'request' },
          ],
        },
      ],
    },
    explain:
      'O instante final não pertence ao período ocupado. 15h começa quando a outra termina: NÃO há conflito. A fronteira engana a intuição.',
    robotThinking: 'Verificando a fronteira…',
    robotCorrect: 'Aceitei. Encaixou certinho, sem sobreposição.',
    robotWrong: 'Recusei uma aula válida! Corredor vazio à toa.',
  },
  {
    id: 'd3',
    act: 'DECISÃO 3/4',
    activity: 4,
    title: 'Pedido: 16h – 15h',
    prompt: 'Chegou um pedido das 16h às 15h. Aceitar ou recusar?',
    kind: 'single',
    options: [
      { id: 'aceitar', label: 'Aceitar' },
      { id: 'recusar', label: 'Recusar' },
    ],
    correctIds: ['recusar'],
    explain:
      'Intervalo inválido: o início precisa ser anterior ao fim. Antes de comparar conflito, valide o intervalo.',
    robotThinking: 'Validando o intervalo…',
    robotCorrect: 'Recusei. Um horário que termina antes de começar não existe.',
    robotWrong: 'Erro fatal: aceitei uma reserva impossível.',
  },
  {
    id: 'd4',
    act: 'DECISÃO 4/4',
    activity: 5,
    title: 'Pedido: 15h – 15h30  (encaixe entre duas)',
    prompt:
      'Existem DUAS aulas aprovadas: 14h–15h e 15h30–16h30, na mesma sala. Chegou um pedido das 15h às 15h30. Aceitar ou recusar?',
    kind: 'single',
    options: [
      { id: 'aceitar', label: 'Aceitar' },
      { id: 'recusar', label: 'Recusar' },
    ],
    correctIds: ['aceitar'],
    timeline: {
      day: 'hoje',
      window: [13, 17],
      lanes: [
        {
          name: 'Laboratório',
          blocks: [
            { start: 14, end: 15, label: '14–15', kind: 'existing' },
            { start: 15.5, end: 16.5, label: '15h30–16h30', kind: 'existing' },
            { start: 15, end: 15.5, label: 'pedido', kind: 'request' },
          ],
        },
      ],
    },
    explain:
      'O pedido encosta no FIM da primeira (15h) e no INÍCIO da segunda (15h30). Encostar é permitido — não há sobreposição. Compare com todas e aceite: é um encaixe perfeito.',
    robotThinking: 'Verificando as duas pontas…',
    robotCorrect: 'Aceitei: encostou nas duas e ainda sobrou espaço.',
    robotWrong: 'Recusei um encaixe perfeito!',
  },
  {
    id: 'boss',
    act: 'CHEFÃO',
    activity: 5,
    title: 'Agora há DOIS laboratórios',
    prompt:
      'A escola abriu o laboratório B. Reservas no mesmo horário podem existir se forem em salas diferentes. O que muda em você, robô?',
    kind: 'single',
    options: [
      { id: 'nada', label: 'Nada — continuo com a regra antiga' },
      { id: 'labdata', label: 'Adicionar o laboratório e comparar por data + laboratório' },
      { id: 'recusar', label: 'Recusar tudo que tiver o mesmo horário' },
      { id: 'duplicar', label: 'Virar dois robôs, um para cada sala' },
    ],
    correctIds: ['labdata'],
    timeline: {
      day: 'hoje',
      window: [13, 17],
      lanes: [
        { name: 'Lab A', blocks: [{ start: 14, end: 15, label: 'aula', kind: 'existing' }] },
        { name: 'Lab B', blocks: [{ start: 14, end: 15, label: 'pedido (ok!)', kind: 'request' }] },
      ],
    },
    explain:
      'Um dado novo entra (o laboratório) e a comparação passa a filtrar por data E laboratório. Escalar não é só “criar outra lista”.',
    robotThinking: 'Detectei um recurso novo…',
    robotCorrect: 'Atualizado: agora comparo data + laboratório.',
    robotWrong: 'Confusão: tratei salas diferentes como se fossem a mesma.',
  },
  {
    id: 'debrief',
    act: 'DEBRIEF',
    activity: 5,
    title: 'O que vocês acabaram de fazer',
    prompt:
      'Mais do que “usar um app”: vocês exercitaram os pilares do pensamento computacional.',
    kind: 'debrief',
    pillars: [
      { name: 'Abstração', detail: 'Escolher o que representar (os dados) para um propósito.' },
      { name: 'Decomposição', detail: 'Separar responsabilidades — validar não é comparar.' },
      { name: 'Reconhecimento de padrões', detail: 'Generalizar: a mesma regra serve para sala, fila, agenda.' },
      { name: 'Projeto de algoritmo', detail: 'Ordenar as etapas que resolvem o problema.' },
      { name: 'Avaliação', detail: 'Julgar a decisão — e onde a abstração falha (a borda).' },
    ],
    quote: 'Computação é a automação das nossas abstrações. (Wing, 2006)',
    question:
      'Qual suposição você fez hoje e precisou revisar? Que estratégia de abstração ajudou?',
    sources: ['Wing (2006; 2008) — abstração, camadas e automação'],
    robotThinking: 'Consolidando o que aprendemos…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'outro',
    act: 'ENCERRAMENTO',
    activity: 5,
    title: 'Fim da missão',
    prompt:
      'Aguardo vocês para a nossa próxima missão: quando as regras que nos deram não bastarem, vamos descobrir quem realmente decide. Guardem a carta AUTENTICAR — ela volta lá.',
    kind: 'premiacao',
    sources: ['Wing (2006; 2008)', 'Kramer (2007)', 'Armoni (2013)'],
    robotThinking: 'Missão cumprida.',
    robotCorrect: '',
    robotWrong: '',
  },

  // ===================== AULA 2 — REQUISITOS =====================

  {
    id: 'a2_retomada',
    act: 'RETOMADA',
    activity: 1,
    title: 'O que vocês aprenderam na Aula 1',
    prompt:
      'Na Aula 1, vocês aprenderam a representar e organizar o problema.\n\nE deixamos uma etapa de fora, de propósito: AUTENTICAR QUEM PEDE. Hoje ela volta — porque quem pede não é quem aprova.\n\nA pergunta de hoje é outra: essa representação corresponde ao que as pessoas realmente precisam?',
    kind: 'info',
    recap: [
      { name: 'Abstração', detail: 'Escolher o que representar: só os dados que mudam a decisão.' },
      { name: 'Decomposição', detail: 'Separar responsabilidades: validar não é comparar.' },
      { name: 'Algoritmo', detail: 'Ordenar as etapas que resolvem o problema.' },
      { name: 'Avaliação', detail: 'Julgar a decisão e reconhecer onde a abstração falha.' },
    ],
    robotThinking: 'Retomando a missão anterior…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a2_objetivos',
    act: 'OBJETIVOS',
    activity: 1,
    title: 'Requisitos verificáveis',
    prompt: '',
    kind: 'objetivos',
    flow: [
      { icon: 'understand', label: 'Entender' },
      { icon: 'analyze', label: 'Analisar' },
      { icon: 'apply', label: 'Aplicar' },
      { icon: 'create', label: 'Criar' },
      { icon: 'evaluate', label: 'Avaliar' },
    ],
    robotThinking: 'Carregando objetivos…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a2_conceito',
    act: 'CONCEITO',
    activity: 1,
    title: 'A conversa de requisitos',
    prompt:
      'Um requisito não é uma frase solta. Primeiro ele é escrito; depois vem a conversa: alguém pergunta, outro responde e a resposta é justificada.',
    kind: 'conceito',
    dialogue: {
      doc: 'Só a coordenação aprova.',
      pergunta: 'Uma solicitação pendente já bloqueia o horário?',
      resposta: 'Não. Só a reserva aprovada bloqueia.',
      razao: 'Porque duas pessoas podem pedir o mesmo horário — e uma pode desistir.',
      suposicao: 'O sistema avisa por e-mail.',
    },
    definition:
      'Um requisito não nasce pronto: ele é escrito, contestado e revisado — e a razão de cada mudança fica registrada.',
    sources: [
      'Potts et al. (1994): pergunta → resposta → razão.',
      'Arora et al. (2015): o template que permite verificar.',
    ],
    robotThinking: 'Armando a conversa…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a2_pesquisa',
    act: 'PESQUISA',
    activity: 2,
    title: 'Pesquisa (3 minutos)',
    prompt: '',
    kind: 'pesquisa',
    research: {
      intro: 'Leia os dois trechos e responda com as suas palavras.',
      prompt:
        'Segundo Potts, o que é o processo de análise? E, segundo Arora, o que os templates aumentam?',
      sourceLabel: 'Abrir as fontes (Potts + Arora)',
      sourceUrl: '/fonte2',
      minutes: 3,
      hint: 'Procure no trecho de Potts a expressão “perguntas e respostas”; no de Arora, a palavra “precisão”.',
    },
    robotThinking: 'Aguardando a pesquisa…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a2_jogo1',
    act: 'JOGO 1/3',
    activity: 3,
    title: 'O que é essa fala?',
    prompt: '“E se o professor pedir a sala e o aluno já tiver reservado?”',
    kind: 'single',
    options: [
      { id: 'pergunta', label: 'Pergunta' },
      { id: 'resposta', label: 'Resposta' },
      { id: 'razao', label: 'Razão' },
      { id: 'suposicao', label: 'Suposição' },
    ],
    correctIds: ['pergunta'],
    explain: 'É uma pergunta “what-if”: testa um caso em que a ação pode dar errado.',
    robotThinking: 'Classificando a fala…',
    robotCorrect: 'Certeiro: é uma pergunta.',
    robotWrong: 'Hmm, não é isso…',
  },
  {
    id: 'a2_jogo2',
    act: 'JOGO 2/3',
    activity: 3,
    title: 'O que é essa fala?',
    prompt: '“Porque a reserva aprovada vale mais do que a solicitação.”',
    kind: 'single',
    options: [
      { id: 'pergunta', label: 'Pergunta' },
      { id: 'resposta', label: 'Resposta' },
      { id: 'razao', label: 'Razão' },
      { id: 'suposicao', label: 'Suposição' },
    ],
    correctIds: ['razao'],
    explain: 'É uma razão: justifica uma resposta — e é a justificativa que fica registrada.',
    robotThinking: 'Classificando a fala…',
    robotCorrect: 'Justificativa registrada.',
    robotWrong: 'Essa é uma justificativa…',
  },
  {
    id: 'a2_jogo3',
    act: 'JOGO 3/3',
    activity: 3,
    title: 'O que é essa fala?',
    prompt: '“O sistema usa e-mail para avisar.”',
    kind: 'single',
    options: [
      { id: 'pergunta', label: 'Pergunta' },
      { id: 'resposta', label: 'Resposta' },
      { id: 'razao', label: 'Razão' },
      { id: 'suposicao', label: 'Suposição' },
    ],
    correctIds: ['suposicao'],
    explain: 'É uma suposição: responde uma pergunta que ninguém fez — e entra como requisito sem discussão.',
    robotThinking: 'Classificando a fala…',
    robotCorrect: 'Peguei a suposição!',
    robotWrong: 'Essa entrou sem ninguém perguntar…',
  },
  {
    id: 'a2_entrevista',
    act: 'ENTREVISTA',
    activity: 3,
    title: 'Qual pergunta você faria?',
    prompt: 'A coordenação está na sala. Qual destas perguntas você faria primeiro?',
    kind: 'single',
    options: [
      { id: 'bom', label: '“Vocês querem um sistema bom?”' },
      { id: 'pendente', label: '“Quando uma solicitação está pendente, ela bloqueia o horário?”' },
      { id: 'rapido', label: '“O sistema deve ser rápido?”' },
      { id: 'cor', label: '“Qual a cor do botão de aprovar?”' },
    ],
    correctIds: ['pendente'],
    explain:
      'Pergunta boa pede uma CONDIÇÃO ou um EXEMPLO. “Bom”, “rápido” e “cor” não definem nada verificável. Agora escrevam as suas três no chat — eu respondo pelo cartão da coordenação.',
    robotThinking: 'Escolhendo a pergunta…',
    robotCorrect: 'Essa pergunta rende requisito!',
    robotWrong: 'Essa pergunta não leva a nada verificável.',
  },
  {
    id: 'a2_diagnostico',
    act: 'DIAGNÓSTICO',
    activity: 4,
    title: 'O que a versão 1 não sabe?',
    prompt: 'Agora que solicitar não é aprovar, marque o que o plano da Aula 1 não consegue fazer.',
    kind: 'multi',
    analogyDelta: ['map'],
    options: [
      { id: 'estado', label: 'Não tem estado (pendente/aprovada)' },
      { id: 'quem_aprova', label: 'Não sabe quem aprova' },
      { id: 'reverifica', label: 'Não reverifica o conflito na aprovação' },
      { id: 'cancelamento', label: 'Não trata cancelamento' },
      { id: 'laboratorio', label: 'Não distingue os dois laboratórios' },
      { id: 'valida', label: 'Não valida se o início vem antes do fim' },
      { id: 'sobreposicao', label: 'Não compara sobreposição' },
    ],
    correctIds: ['estado', 'quem_aprova', 'reverifica', 'cancelamento', 'laboratorio'],
    explain:
      'Falta um campo (estado) e falta uma etapa (aprovar com re-verificação). Validar e comparar a versão 1 já fazia.',
    robotThinking: 'Vasculhando o plano v1…',
    robotCorrect: 'Achei as lacunas.',
    robotWrong: 'Você deixou passar alguma.',
  },
  {
    id: 'a2_estados',
    act: 'ESTADOS',
    activity: 4,
    title: 'A sequência da aprovação',
    prompt:
      'Ordene as etapas para APROVAR uma solicitação.\n\nAnalogia: como um pedido de delivery — “no carrinho” não reserva o estoque; “pago” reserva. Pendente não bloqueia; aprovada bloqueia.',
    kind: 'order',
    artList: ['delivery'],
    options: [
      { id: 'receber', label: 'Receber o pedido de aprovação' },
      { id: 'consultar', label: 'Consultar reservas aprovadas da mesma data e laboratório' },
      { id: 'comparar', label: 'Comparar sobreposição' },
      { id: 'conflito', label: 'Se houver conflito, manter pendente e avisar' },
      { id: 'aprovar', label: 'Senão, aprovar' },
    ],
    correctOrder: ['receber', 'consultar', 'comparar', 'conflito', 'aprovar'],
    explain:
      'Aprovar é uma transição: primeiro confere, depois muda o estado. Pendente não bloqueia; aprovada bloqueia.',
    robotThinking: 'Montando a aprovação…',
    robotCorrect: 'Transição correta.',
    robotWrong: 'Aprovei na ordem errada!',
  },
  {
    id: 'a2_requisito',
    act: 'REQUISITO',
    activity: 4,
    title: 'Qual é o requisito verificável?',
    prompt:
      'Qual destas frases dá para testar (verificar sim/não)?\n\nAnalogia: “arruma o quarto” não dá para conferir; “põe a roupa no armário, o lixo na lixeira e a cama esticada” dá.',
    kind: 'single',
    artList: ['checklist'],
    options: [
      {
        id: 'bom',
        label:
          'O sistema deve impedir a aprovação quando o intervalo se sobrepuser ao de uma reserva aprovada no mesmo laboratório e na mesma data.',
      },
      { id: 'rapido', label: 'O sistema deve aprovar rapidamente.' },
      { id: 'amigavel', label: 'O sistema deve ser amigável.' },
      { id: 'possivel', label: 'O sistema deve, na medida do possível, evitar conflitos.' },
    ],
    correctIds: ['bom'],
    explain:
      'Só a primeira tem condição mensurável (mesmo lab, mesma data, sobreposição). “Rapidamente”, “amigável” e “na medida do possível” não são verificáveis.',
    robotThinking: 'Testando a verificabilidade…',
    robotCorrect: 'Essa eu consigo testar!',
    robotWrong: 'Essa não dá para testar.',
  },
  {
    id: 'a2_chefao',
    act: 'CHEFÃO',
    activity: 5,
    title: 'Aprovada × novo pedido',
    prompt:
      'Reserva APROVADA 14h–15h no Lab A. Chega um pedido de um professor para 14h30–15h30 no mesmo Lab A.\n\nPela regra que você tem hoje, o que o sistema faz?',
    kind: 'single',
    timeline: {
      day: '20/10 · Lab A',
      window: [14, 16.5],
      lanes: [
        { name: 'Aprovada', blocks: [{ start: 14, end: 15, kind: 'existing' }] },
        { name: 'Novo pedido', blocks: [{ start: 14.5, end: 15.5, kind: 'request' }] },
      ],
    },
    options: [
      { id: 'aceitar', label: 'Aceita, porque é um professor (mais importante)' },
      { id: 'recusar', label: 'Recusa, porque a reserva aprovada bloqueia' },
      { id: 'cancelar', label: 'Cancela a aprovada e aceita a nova' },
      { id: 'duas', label: 'Aceita as duas no mesmo horário' },
    ],
    correctIds: ['recusar'],
    explain:
      'A regra que temos é: aprovada bloqueia. “Prioridade” e “cancelamento” NÃO foram definidos — se o sistema decidir sozinho, vira suposição. O certo é recusar e registrar a pergunta para a coordenação.',
    robotThinking: 'Decisão difícil…',
    robotCorrect: 'Apliquei a regra que existe.',
    robotWrong: 'Agi por suposição!',
  },
  {
    id: 'a2_debrief',
    act: 'DEBRIEF',
    activity: 5,
    title: 'O que vocês acabaram de fazer',
    prompt: 'Da versão 1 à versão 2: requisito nasce de pergunta, não de suposição.',
    kind: 'debrief',
    pillars: [
      { name: 'Requisito tem razão', detail: 'Sem rastro, não dá para revisar.' },
      { name: 'Suposição sem pergunta = defeito', detail: 'É o defeito mais caro: entra sem discussão.' },
      { name: 'Abstração adequada ≠ definitiva', detail: 'O contrato mudou — a representação acompanha.' },
      { name: 'Verificável = dá para escrever um teste', detail: 'Se não dá para testar, é opinião, não critério.' },
    ],
    quote: 'Requirements analysis is essentially inquiry-based — a series of questions and answers. (Potts, Takahashi & Antón, 1994)',
    question: 'Qual suposição você fez hoje e precisou transformar em pergunta?',
    sources: ['Potts et al. (1994)', 'Arora et al. (2015)', 'Sommerville (2016)'],
    robotThinking: 'Consolidando…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a2_outro',
    act: 'ENCERRAMENTO',
    activity: 5,
    title: 'Fim da missão',
    prompt: 'A versão 2 está melhor — mas ainda tem uma suposição em aberto. Na próxima, quem valida é quem usa.',
    kind: 'premiacao',
    sources: ['Potts et al. (1994)', 'Arora et al. (2015)', 'Sommerville (2016)'],
    robotThinking: 'Missão cumprida.',
    robotCorrect: '',
    robotWrong: '',
  },

  // ===================== AULA 3 — NÍVEIS DE ABSTRAÇÃO =====================

  {
    id: 'a3_retomada',
    act: 'RETOMADA',
    activity: 1,
    title: 'Onde a Aula 1 parou',
    prompt:
      'Na Aula 1, vocês pararam no PLANO: receber → validar → selecionar → comparar → decidir.\n\nNunca escreveram o código nem rodaram um caso real. E a carta "autenticar" ficou de fora porque — nas palavras daquela fase — "não era deste nível".\n\nHoje: em que nível vocês estavam? E para onde podem descer?',
    kind: 'info',
    robotThinking: 'Localizando o plano…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a3_objetivos',
    act: 'OBJETIVOS',
    activity: 1,
    title: 'Níveis de abstração',
    prompt: '',
    kind: 'objetivos',
    flow: [
      { icon: 'understand', label: 'Entender' },
      { icon: 'analyze', label: 'Distinguir' },
      { icon: 'transfer', label: 'Transitar' },
      { icon: 'plan', label: 'Escolher' },
      { icon: 'evaluate', label: 'Avaliar' },
    ],
    robotThinking: 'Carregando objetivos…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a3_conceito',
    act: 'CONCEITO',
    activity: 1,
    title: 'Camadas e níveis',
    prompt:
      'Toda abstração introduz camadas. Entre elas, uma interface: o que uma camada precisa saber da outra.',
    kind: 'conceito',
    artList: ['levels'],
    definition:
      'Nível de abstração = o que você decide em cada camada e o que esconde atrás da interface.',
    note: 'A interface é o que uma camada precisa saber da outra. O resto fica escondido.',
    sources: [
      'Wing (2008): o processo de abstração introduz camadas; interfaces bem definidas permitem construir sistemas complexos.',
      'Armoni (2013): hierarquia PGK — problema → algoritmo → programa → execução.',
      'Perrenet, Groote & Kaasenbrood (2005): a hierarquia original.',
    ],
    robotThinking: 'Subindo e descendo níveis…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a3_exemplos',
    act: 'EXEMPLOS',
    activity: 1,
    title: 'Os mesmos exemplos, com tudo completo',
    prompt:
      'A ideia completa: toda abstração introduz camadas (Wing). No algoritmo, são quatro — problema → algoritmo → programa → execução (Armoni). Agora, os MESMOS exemplos da Aula 1.',
    kind: 'conceito',
    artList: ['sandwich', 'map'],
    table: {
      head: ['Nível', 'Sanduíche (Aula 1)', 'Rota (Aula 1)'],
      rows: [
        ['Problema', '“preciso matar a fome”', '“preciso chegar ao hospital”'],
        ['Algoritmo', '“pão → recheio → fechar”', '“pegar a linha A, descer na praça, pegar a B”'],
        ['Programa', '“receita escrita: forno a 180 °C por 5 min”', '“app de navegação com o mapa e os tempos”'],
        ['Execução', '“fiz hoje: ficou bom”', '“hoje, às 8h, o trajeto levou 20 min”'],
      ],
    },
    concept: [
      { label: 'No agendador: problema', detail: 'evitar duas aulas na mesma sala; a coordenação precisa saber quem pediu.' },
      { label: 'No agendador: algoritmo', detail: 'receber → validar → selecionar → comparar → decidir.' },
      { label: 'No agendador: programa', detail: 'a função que recebe duas datas e devolve verdadeiro/falso.' },
      {
        label: 'No agendador: execução',
        detail:
          'já existe reserva das 14h às 15h; chega um pedido das 14h30 às 15h30; o sistema responde “recusado”.',
      },
    ],
    definition:
      'Nível de abstração = o que você decide em cada camada e o que esconde atrás da interface.',
    note: 'Na Aula 1, vocês pararam na linha do ALGORITMO. Hoje: as outras três.',
    sources: [
      'Wing (2008): camadas e interfaces.',
      'Armoni (2013): os quatro níveis.',
    ],
    robotThinking: 'Aplicando aos exemplos…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a3_pesquisa',
    act: 'PESQUISA',
    activity: 2,
    title: 'Pesquisa (3 minutos)',
    prompt: '',
    kind: 'pesquisa',
    research: {
      intro: 'Leia as três fontes e responda com as suas palavras.',
      prompt: 'Com base nas três fontes, por que vale a pena descrever um problema em níveis?',
      sourceLabel: 'Abrir as fontes (3)',
      sourceUrl: '/fonte3',
      minutes: 3,
      hint: 'Procure: o que a abstração introduz (Wing); e quais são os quatro níveis (Armoni/Perrenet).',
    },
    robotThinking: 'Aguardando a pesquisa…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a3_jogo1',
    act: 'JOGO 1/4',
    activity: 3,
    title: 'Em que nível está?',
    prompt: '“Precisamos evitar duas aulas na mesma sala.”',
    kind: 'single',
    options: [
      { id: 'problema', label: 'Problema' },
      { id: 'algoritmo', label: 'Algoritmo' },
      { id: 'programa', label: 'Programa' },
      { id: 'execucao', label: 'Execução' },
    ],
    correctIds: ['problema'],
    explain: 'É o nível do PROBLEMA: diz o que é necessário, sem dizer como.',
    robotThinking: 'Classificando o nível…',
    robotCorrect: 'Nível identificado.',
    robotWrong: 'Esse não é o nível certo.',
  },
  {
    id: 'a3_jogo2',
    act: 'JOGO 2/4',
    activity: 3,
    title: 'Em que nível está?',
    prompt: '“Receber → validar → selecionar → comparar → decidir.”',
    kind: 'single',
    options: [
      { id: 'problema', label: 'Problema' },
      { id: 'algoritmo', label: 'Algoritmo' },
      { id: 'programa', label: 'Programa' },
      { id: 'execucao', label: 'Execução' },
    ],
    correctIds: ['algoritmo'],
    explain: 'É o nível do ALGORITMO: os passos, sem linguagem específica.',
    robotThinking: 'Classificando o nível…',
    robotCorrect: 'Passos, sem código.',
    robotWrong: 'Olhe de novo: há código aqui?',
  },
  {
    id: 'a3_jogo3',
    act: 'JOGO 3/4',
    activity: 3,
    title: 'Em que nível está?',
    prompt: '“if (novoInicio < fimExistente && novoFim > inicioExistente) return CONFLITO”',
    kind: 'single',
    options: [
      { id: 'problema', label: 'Problema' },
      { id: 'algoritmo', label: 'Algoritmo' },
      { id: 'programa', label: 'Programa' },
      { id: 'execucao', label: 'Execução' },
    ],
    correctIds: ['programa'],
    explain: 'É o nível do PROGRAMA: a lógica já escrita numa linguagem.',
    robotThinking: 'Classificando o nível…',
    robotCorrect: 'Isso é código.',
    robotWrong: 'Tem sintaxe aqui…',
  },
  {
    id: 'a3_jogo4',
    act: 'JOGO 4/4',
    activity: 3,
    title: 'Em que nível está?',
    prompt: '“Rodei o sistema com 14h–15h e 14h30–15h30: ele recusou e mostrou ‘conflito’.”',
    kind: 'single',
    options: [
      { id: 'problema', label: 'Problema' },
      { id: 'algoritmo', label: 'Algoritmo' },
      { id: 'programa', label: 'Programa' },
      { id: 'execucao', label: 'Execução' },
    ],
    correctIds: ['execucao'],
    explain: 'É o nível da EXECUÇÃO: um caso concreto rodado, com entrada e saída.',
    robotThinking: 'Classificando o nível…',
    robotCorrect: 'Um caso concreto.',
    robotWrong: 'Isso é um caso rodado…',
  },
  {
    id: 'a3_simulacao',
    act: 'SIMULAÇÃO',
    activity: 3,
    title: 'Qual nível usar?',
    prompt:
      'Você precisa EXPLICAR à coordenação como o sistema decide, sem falar de código. Qual nível usar?',
    kind: 'single',
    options: [
      { id: 'problema', label: 'Problema' },
      { id: 'algoritmo', label: 'Algoritmo' },
      { id: 'programa', label: 'Programa' },
      { id: 'execucao', label: 'Execução' },
    ],
    correctIds: ['algoritmo'],
    explain:
      'Para explicar a lógica sem código, use o ALGORITMO. Programa seria detalhe demais; problema, de menos.',
    robotThinking: 'Escolhendo o nível…',
    robotCorrect: 'Nível adequado ao público.',
    robotWrong: 'Nível errado para a tarefa.',
  },
  {
    id: 'a3_producao',
    act: 'PRODUÇÃO',
    activity: 4,
    title: 'Desça um nível',
    prompt:
      'O programador escreveu: “if (inicio < fim) return false”. Qual é a versão disso no nível ALGORITMO?',
    kind: 'single',
    options: [
      { id: 'alg', label: 'Se o início for menor que o fim, o intervalo é inválido.' },
      { id: 'prog', label: 'if (inicio < fim) return false' },
      { id: 'prob', label: 'O sistema não deve aceitar intervalos inválidos.' },
      { id: 'exec', label: 'Rodei o programa e ele retornou false.' },
    ],
    correctIds: ['alg'],
    explain:
      'No algoritmo, a mesma lógica é dita sem sintaxe: “se o início for menor que o fim, o intervalo é inválido”. O “if/return” é programa; “não deve aceitar” é problema.',
    robotThinking: 'Traduzindo entre níveis…',
    robotCorrect: 'Mesma lógica, outro nível.',
    robotWrong: 'Isso ainda é outro nível.',
  },
  {
    id: 'a3_diagnostico',
    act: 'DIAGNÓSTICO',
    activity: 4,
    title: 'O que é específico do programa?',
    prompt: 'Do algoritmo para o programa, o que é ACRESCENTADO?',
    kind: 'multi',
    options: [
      { id: 'sintaxe', label: 'Sintaxe da linguagem' },
      { id: 'tipos', label: 'Tipos de dados' },
      { id: 'logica', label: 'A lógica de sobreposição' },
      { id: 'condicoes', label: 'As condições (início antes do fim)' },
      { id: 'bibliotecas', label: 'Bibliotecas e funções da linguagem' },
    ],
    correctIds: ['sintaxe', 'tipos', 'bibliotecas'],
    explain:
      'Sintaxe, tipos e bibliotecas são do PROGRAMA. A lógica e as condições vêm do algoritmo — e permanecem.',
    robotThinking: 'Comparando os níveis…',
    robotCorrect: 'Só o que é de programação.',
    robotWrong: 'Isso também está no algoritmo.',
  },
  {
    id: 'a3_chefao',
    act: 'CHEFÃO',
    activity: 5,
    title: 'O erro de nível',
    prompt:
      'A especificação diz: “O sistema deve usar um if em JavaScript para comparar os horários.”\n\nQual é o problema?',
    kind: 'single',
    options: [
      { id: 'ok', label: 'Nenhum: está bem específico' },
      { id: 'nivel', label: 'Misturou o nível do PROGRAMA no nível do PROBLEMA' },
      { id: 'falta', label: 'Faltou dizer a cor do botão' },
      { id: 'exec', label: 'Está no nível da execução' },
    ],
    correctIds: ['nivel'],
    explain:
      'A especificação deve dizer O QUE é necessário, não COMO implementar. “if em JavaScript” é decisão de programa — e cedo demais.',
    robotThinking: 'Analisando a especificação…',
    robotCorrect: 'Nível detectado: misturado.',
    robotWrong: 'Não é esse o problema.',
  },
  {
    id: 'a3_debrief',
    act: 'DEBRIEF',
    activity: 5,
    title: 'O que vocês acabaram de fazer',
    prompt: 'O mesmo problema em quatro níveis: problema → algoritmo → programa → execução.',
    kind: 'debrief',
    pillars: [
      { name: 'Problema', detail: 'O que é necessário.' },
      { name: 'Algoritmo', detail: 'O que deve fazer (passos, sem linguagem).' },
      { name: 'Programa', detail: 'Como é feito (linguagem, tipos, sintaxe).' },
      { name: 'Execução', detail: 'O que faz (rodar com dados reais).' },
    ],
    quote:
      '“O processo de abstração introduz camadas… Interfaces bem definidas entre as camadas nos permitem construir sistemas grandes e complexos.” (Wing, 2008)',
    question: 'Em que nível você costuma parar? E qual nível você pula?',
    sources: ['Wing (2008)', 'Armoni (2013)', 'Perrenet et al. (2005)'],
    robotThinking: 'Consolidando…',
    robotCorrect: '',
    robotWrong: '',
  },
  {
    id: 'a3_outro',
    act: 'ENCERRAMENTO',
    activity: 5,
    title: 'Fim da missão',
    prompt:
      'Saber em que nível você está — e por quê — é o que separa quem programa de quem projeta.',
    kind: 'premiacao',
    sources: ['Armoni (2013)'],
    robotThinking: 'Missão cumprida.',
    robotCorrect: '',
    robotWrong: '',
  },
]

/** Onde começa a Aula 2 (índice na lista combinada). */
export const SEASON2_START = PHASES.findIndex((p) => p.id === 'a2_retomada')
export const SEASON3_START = PHASES.findIndex((p) => p.id === 'a3_retomada')

/** Fases de uma temporada: '1' → Aula 1, '2' → Aula 2, '3' → Aula 3. */
export function phasesFor(season: '1' | '2' | '3' | string): Phase[] {
  if (season === '3') return PHASES.slice(SEASON3_START)
  if (season === '2') return PHASES.slice(SEASON2_START, SEASON3_START)
  return PHASES.slice(0, SEASON2_START)
}

/** Contagem por opção para os desafios de escolha. */
export function optionCounts(votes: Record<string, string> | undefined, phase: Phase) {
  const out: Record<string, number> = {}
  phase.options?.forEach((o) => (out[o.id] = 0))
  if (votes) {
    for (const raw of Object.values(votes)) {
      if (phase.kind === 'multi') {
        raw.split(',').filter(Boolean).forEach((id) => (out[id] = (out[id] || 0) + 1))
      } else {
        out[raw] = (out[raw] || 0) + 1
      }
    }
  }
  return out
}

/** Quantos jogadores acertaram exatamente (single/multi/order). */
export function correctSoFar(votes: Record<string, string> | undefined, phase: Phase) {
  if (!votes) return 0
  return Object.values(votes).filter((c) => isCorrect(phase, c)).length
}
