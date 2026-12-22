/* Dados puros extraidos do src/main.js */
  export const MOOD_MESSAGES = {
    otimo: {
      amigavel: "Que maravilha! Fico muito feliz por você estar se sentindo ótimo(a). Aproveite essa energia para fazer algo que te deixe orgulhoso(a) hoje.",
      direta: "Ótimo. Aproveite essa energia para avançar na sua prioridade do dia.",
      motivacional: "Que energia boa! Use esse momento para dar um passo a mais em direção ao que você quer."
    },
    bem: {
      amigavel: "Muito bom saber que você está bem. Que tal aproveitar esse equilíbrio para cuidar de algo importante para você?",
      direta: "Bom. Mantenha o ritmo e foque no que importa hoje.",
      motivacional: "Estar bem já é uma ótima base. Continue construindo seu dia com intenção."
    },
    ok: {
      amigavel: "Dias 'mais ou menos' acontecem. Seja gentil com você e tente fazer só o essencial hoje, sem pressão.",
      direta: "Tudo bem ter um dia médio. Escolha uma prioridade e siga com calma.",
      motivacional: "Nem todo dia precisa ser incrível. O importante é não desistir de você."
    },
    triste: {
      amigavel: "Sinto muito que você esteja triste. Tudo bem sentir isso. Se puder, faça algo pequeno que te traga conforto e converse com alguém de confiança.",
      direta: "Entendo que você está triste. Tente identificar uma pequena ação que possa aliviar isso agora.",
      motivacional: "Mesmo na tristeza, você não precisa passar por isso sem apoio. Um passo pequeno de cuidado já é um ato de coragem."
    },
    ansioso: {
      amigavel: "Entendo como a ansiedade pode pesar. Tente respirar devagar por um minuto e focar só no próximo passo, um de cada vez.",
      direta: "Ansiedade alta pede pausa. Respire fundo, liste o que é urgente e faça só o próximo passo.",
      motivacional: "Você já passou por momentos difíceis antes. Respire, desacelere e confie na sua capacidade de lidar com isso."
    },
    cansado: {
      amigavel: "Você parece precisar de descanso. Se possível, faça uma pausa, beba água e respeite seus limites hoje.",
      direta: "Cansaço é sinal para reduzir o ritmo. Descanse e priorize o essencial.",
      motivacional: "Descansar também é progresso. Cuide da sua energia para voltar mais forte."
    }
  };

  export const TODAY_MOOD_OPTIONS = [
    { mood: 'otimo', label: 'Ótimo', emoji: '😄' },
    { mood: 'bem', label: 'Bem', emoji: '🙂' },
    { mood: 'ok', label: 'Mais ou menos', emoji: '😐' },
    { mood: 'triste', label: 'Triste', emoji: '😔' },
    { mood: 'ansioso', label: 'Ansioso(a)', emoji: '😰' },
    { mood: 'cansado', label: 'Cansado(a)', emoji: '😴' }
  ];
