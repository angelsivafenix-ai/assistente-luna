/* Dados puros extraidos do src/main.js */
  export const COMFORT_RESPONSES = [
    {
      intro: `${name ? name + ', ' : ''}sinto muito que você esteja passando por isso. **Você não precisa carregar tudo sozinha.**`,
      next: "Se quiser, me conte o que mais pesa agora. Às vezes, colocar para fora já alivia um pouco."
    },
    {
      intro: `${name ? name + ', ' : ''}eu estou aqui com você. **Desanimar é humano, e não significa que você está errada ou fraca.**`,
      next: "Que tal escolher apenas uma coisa pequena para cuidar hoje? Pode ser beber água, respirar fundo por um minuto ou simplesmente descansar."
    },
    {
      intro: `${name ? name + ', ' : ''}eu ouvi você, e isso parece mesmo pesado. **Você não precisa resolver tudo agora.**`,
      next: "Se puder, nomeie uma coisa que te desanimou. Às vezes, nomear o peso ajuda a torná-lo um pouco mais leve."
    },
    {
      intro: `${name ? name + ', ' : ''}estou aqui para te ouvir, sem pressa. **Nem todo dia precisa ser produtivo — e tudo bem.**`,
      next: "Se quiser, conte o que aconteceu. Eu não vou julgar nem tentar dar uma solução pronta, só quero entender como você está se sentindo."
    },
    {
      intro: `${name ? name + ', ' : ''}o que você descreve parece mesmo difícil de carregar. **Você merece cuidado e acolhimento agora.**`,
      next: "Que tal fazer algo muito pequeno e gentil consigo mesma nos próximos minutos? Uma xícara de água, uma janela aberta, alguns respirar fundo."
    }
  ];

  export const ADVICE_OF_THE_DAY = [
    "Comece pequeno, mas comece. O progresso de hoje constrói a confiança de amanhã.",
    "Você não precisa fazer tudo de uma vez. Escolha uma coisa importante e dê o primeiro passo agora.",
    "Disciplina é cuidar do seu futuro mesmo nos dias em que a motivação falta.",
    "Quando bater a dúvida, lembre-se de quantas vezes você já superou momentos difíceis antes.",
    "Não espere se sentir pronto para agir. A ação é o que cria a prontidão.",
    "Errar faz parte do caminho. O importante é aprender rápido e continuar andando.",
    "Compare-se com quem você era ontem, não com o destaque dos outros.",
    "Um dia ruim não cancela o seu esforço. Descanse, ajuste a rota e siga.",
    "Nem tudo precisa ser resolvido hoje. Algumas respostas chegam com o tempo e com calma.",
    "Você pode recomeçar quantas vezes precisar. Recomeçar também é coragem.",
    "Fale com você mesmo com o mesmo respeito que usaria com alguém que você ama.",
    "Seu valor não depende de produtividade. Você merece cuidado até nos dias improdutivos.",
    "A vida não é uma corrida. Respeite seu ritmo e seu processo.",
    "Escolhas pequenas e consistentes moldam o seu futuro mais do que grandes decisões raras.",
    "Cuide do básico: sono, água, comida e movimento. O simples sustenta o complexo."
  ];

  export const CATEGORY_TIPS = {
    pt: {
      motivacao: 'Escolha uma ação que leve até 10 minutos e defina quando você vai fazê-la.',
    ansiedade: 'Faça três respirações lentas e nomeie uma coisa que está ao seu alcance agora.',
    relacionamentos: 'Descreva o ocorrido sem acusar e diga como você se sente e de qual limite precisa.',
    estudos: 'Reserve 25 minutos para um único assunto e termine explicando o que aprendeu com suas palavras.',
    trabalho: 'Defina a entrega mais importante agora e, se precisar, negocie prazo ou peça apoio.',
    vida: 'Escolha um cuidado básico para hoje e, se estiver pesado, procure alguém de confiança para conversar.',
    autoestima: 'Anote uma qualidade sua e uma situação em que ela apareceu, por menor que pareça.',
    organizacao: 'Escolha no máximo três prioridades e transforme a primeira em um passo pequeno e concreto.',
    amor: 'Observe se existe reciprocidade e, quando for seguro, converse com clareza sobre o que você precisa. Se alguém deu um vácuo, acredite no silêncio: não corra atrás de quem some.',
    familia: 'Escolha um momento calmo e explique o que você sente sem acusar, começando com “eu me sinto...”.',
    saude: 'Escolha um cuidado simples para hoje; se um sintoma persistir ou preocupar, procure um profissional de saúde.',
    financas: 'Anote os gastos recentes e separe o essencial do que pode esperar antes da próxima decisão.'
    },
    en: {
      motivacao: 'Choose one action that takes up to 10 minutes and decide when you will do it.',
      ansiedade: 'Take three slow breaths and name one thing within your reach right now.',
      relacionamentos: 'Describe what happened without accusing and say how you feel and what boundary you need.',
      estudos: 'Reserve 25 minutes for a single subject and finish by explaining what you learned in your own words.',
      trabalho: 'Define the most important delivery now and, if needed, negotiate deadline or ask for support.',
      vida: 'Choose one basic care for today and, if it feels heavy, talk to someone you trust.',
      autoestima: 'Write down one quality of yours and a situation where it appeared, however small.',
      organizacao: 'Choose at most three priorities and turn the first into a small and concrete step.',
      amor: 'Observe if there is reciprocity and, when safe, talk clearly about what you need. If someone gave you a vacuum, believe the silence: do not chase after those who disappear.',
      familia: 'Choose a calm moment and explain what you feel without accusing, starting with “I feel...”.',
      saude: 'Choose one simple care for today; if a symptom persists or worries you, seek a health professional.',
      financas: 'Write down recent expenses and separate the essential from what can wait until the next decision.'
    },
    es: {
      motivacao: 'Elegí una acción que lleve hasta 10 minutos y definí cuándo la vas a hacer.',
      ansiedade: 'Hacé tres respiraciones lentas y nombrá una cosa que está a tu alcance ahora.',
      relacionamentos: 'Describí lo ocurrido sin acusar y decí cómo te sentís y qué límite necesitás.',
      estudos: 'Reservá 25 minutos para un único tema y terminá explicando lo que aprendiste con tus propias palabras.',
      trabalho: 'Definí la entrega más importante ahora y, si precisás, negociá plazos o pedí apoyo.',
      vida: 'Elegí un cuidado básico para hoy y, si está pesado, buscá a alguien de confianza para hablar.',
      autoestima: 'Anotá una cualidad tuya y una situación en la que apareció, por menor que sea.',
      organizacao: 'Elegí máximo tres prioridades y convertí la primera en un paso pequeño y concreto.',
      amor: 'Observá si hay reciprocidad y, cuando sea seguro, hablá con claridad sobre lo que necesitás. Si alguien te dio un vacío, creé en el silencio: no corras atrás de quien desaparece.',
      familia: 'Elegí un momento tranquilo y explicá lo que sentís sin acusar, empezando con “yo siento...”.',
      saude: 'Elegí un cuidado simple para hoy; si un síntoma persiste o te preocupa, busque un profesional de la salud.',
      financas: 'Anotá los gastos recientes y separá lo esencial de lo que puede esperar hasta la próxima decisión.'
    }
  };

  export const ADVICE = {
    pt: {
      motivacao: [
        "Comece pequeno, mas comece. O progresso de hoje, por menor que pareça, constrói a confiança de amanhã.",
        "Você não precisa fazer tudo de uma vez. Escolha uma coisa importante e dê o primeiro passo agora.",
        "Disciplina é cuidar do seu futuro mesmo nos dias em que a motivação falta.",
        "Quando bater a dúvida, lembre-se de quantas vezes você já superou momentos difíceis antes.",
        "Não espere se sentir pronto para agir. A ação é o que cria a prontidão.",
        "Errar faz parte do caminho. O importante é aprender rápido e continuar andando.",
        "Compare-se com quem você era ontem, não com o destaque dos outros.",
        "Um dia ruim não cancela o seu esforço. Descanse, ajuste a rota e siga.",
        "Defina uma micro-tarefa de 5 minutos para começar agora: beber água, abrir o documento, colocar a roupa de academia.",
        "Se estiver travado, mude de lugar por 10 minutos. Uma nova posição física pode destravar sua mente.",
        "Não espere a inspiração chegar. Sentar e começar é o que chama a inspiração.",
        "Marque no calendário um horário fixo para a tarefa mais importante. Compromisso consigo mesmo conta.",
        "Quando parecer impossível, divida em partes tão pequenas que dar errado fica difícil."
      ],
      ansiedade: [
        "Respire devagar: inspire por 4 segundos, segure por 4 e solte por 6. Repita algumas vezes para acalmar o corpo.",
        "Quando a mente correr para o futuro, traga o foco para o que você pode fazer nos próximos 10 minutos.",
        "Nem todo pensamento é um fato. Pergunte a si mesmo: qual é a evidência real disso?",
        "Diminua o tamanho do problema: o que é urgente agora e o que pode esperar?",
        "Falar sobre o que sente com alguém de confiança pode aliviar mais do que guardar tudo.",
        "Se estiver sobrecarregado, faça uma pausa curta. Água, alongamento e um respiro já ajudam.",
        "Você não precisa controlar tudo. Concentre sua energia no que está ao seu alcance.",
        "Seja gentil com você. Ansiedade não é fraqueza; é um sinal de que você precisa de cuidado.",
        "Nomeie o que sente: 'estou ansioso porque...'. Dar nome ao sentimento reduz o poder dele.",
        "Liste 5 coisas que você vê, 4 que ouve, 3 que toca, 2 que cheira e 1 que prova. Isso te traz de volta ao presente.",
        "Não precisa resolver tudo hoje. Só precisa passar pelos próximos 30 minutos.",
        "Reduza o consumo de notícias e redes sociais por hoje. El costumam amplificar a preocupação."
      ],
      relacionamentos: [
        "Comunicação clara evita muitos mal-entendidos. Diga o que você sente com calma e respeito.",
        "Ouvir de verdade é tão importante quanto falar. Tente entender antes de responder.",
        "Limites saudáveis não afastam quem gosta de você; eles tornam a relação mais leve.",
        "Você não precisa ganhar todas as discussões. Às vezes, preservar a paz vale mais.",
        "Peça desculpas quando errar. Um pedido sincero fortalece a confiança.",
        "Valorize quem demonstra cuidado com atitudes, não só com palavras.",
        "Nem toda relação precisa ser mantida. Se faz mal constantemente, é ok se afastar.",
        "Elogie e agradeça mais. Pequenos gestos de carinho mantêm boas conexões vivas.",
        "Se alguém te machuca repetidamente, perdoar não significa aceitar de volta. Proteja seu espaço.",
        "Não espere que o outro adivinhe o que você precisa. Diga com palavras.",
        "Se estiver com raiva, espere 10 minutos antes de responder. Fale depois, não no impulso.",
        "Relações boas não exigem que você se anule para caber nelas."
      ],
    estudos: [
      "Estude em blocos curtos e focados (25 a 40 minutos) e faça pausas. Seu cérebro aprende melhor assim.",
      "Em vez de só reler, tente explicar o conteúdo com suas próprias palavras.",
      "Comece pelo assunto que mais cai ou pelo que você tem mais dificuldade, quando sua energia estiver alta.",
      "Organize um plano simples: o que estudar, por quanto tempo e qual meta cumprir hoje.",
      "Faça exercícios práticos. Errar nos treinos é o que prepara você para acertar na prova.",
      "Um lugar organizado e com menos distrações faz diferença real no rendimento.",
      "Dormir bem é parte do estudo. O descanso ajuda a fixar o que você aprendeu.",
      "Constância vale mais que maratona. Um pouco todo dia supera muito de vez em quando.",
        "Se não conseguiu estudar hoje, não abandone tudo. Volte amanhã com 15 minutos.",
        "Apague as notificações do celular enquanto estuda. Cada aviso custa tempo de foco."
    ],
    trabalho: [
      "Defina a tarefa mais importante do dia e faça ela primeiro. Isso dá direção e alívio.",
      "Se algo leva menos de 2 minutos, resolva na hora para evitar acúmulo.",
      "Pedir ajuda não é sinal de incapacidade; é sinal de maturidade e colaboração.",
      "Aprenda a dizer 'não' ou negociar prazos quando estiver no limite. Sustentabilidade também é produtividade.",
      "Documente o que você faz. Isso evita retrabalho e mostra seu progresso.",
      "Erros acontecem. Foque em entender a causa e melhorar o processo, não em se culpar.",
      "Faça pausas curtas ao longo do dia. Mente descansada trabalha melhor.",
      "Invista em aprender um pouco sempre. Pequenas melhorias de habilidade abrem grandes portas.",
        "No trabalho, foque em uma tarefa de cada vez. Multitarefa reduz a qualidade e aumenta o estresse.",
        "Se estiver sem energia para algo grande, faça apenas a parte mínima. Algo é melhor que nada."
    ],
    vida: [
      "Nem tudo precisa ser resolvido hoje. Algumas respostas chegam com o tempo e com calma.",
      "Cuide do básico: sono, água, comida e movimento. O simples sustenta o complexo.",
      "Agradeça por uma coisa boa do seu dia, mesmo que pequena. Isso muda o olhar.",
      "Você pode recomeçar quantas vezes precisar. Recomeçar também é coragem.",
      "Proteja seu tempo. Dizer sim para tudo pode significar dizer não para você.",
      "A vida não é uma corrida. Respeite seu ritmo e seu processo.",
      "Escolhas pequenas e consistentes moldam o seu futuro mais do que grandes decisões raras.",
      "Permita-se sentir. Emoções passam com mais facilidade quando são acolhidas, não ignoradas.",
        "Não espere o momento perfeito para começar algo. O momento perfeito é agora, mesmo que imperfeito.",
        "Cuidar de você não é egoísmo. É manutenção necessária para seguir em frente."
    ],
    autoestima: [
      "Fale com você mesmo com o mesmo respeito que usaria com alguém que você ama.",
      "Seu valor não depende de produtividade. Você merece cuidado até nos dias improdutivos.",
      "Celebre suas conquistas, inclusive as pequenas. Elas contam.",
      "Não se compare com o palco dos outros; você só vê os bastidores da sua vida.",
      "Você tem qualidades reais. Tente listar três coisas que você faz bem.",
      "Errar não te torna um erro. É só uma parte do aprendizado.",
      "Cuidar da aparência, do espaço e da saúde também é uma forma de carinho próprio.",
      "Você não precisa ser perfeito para ser digno de respeito e amor.",
        "Dizer 'não' para os outros às vezes é dizer 'sim' para si mesmo.",
        "Suas qualidades existem mesmo quando ninguém as reconhece."
    ],
    organizacao: [
      "Anote tudo que está na sua cabeça. Tirar da mente e colocar no papel já traz clareza.",
      "Planeje o dia com no máximo 3 prioridades. Menos lista, mais execução.",
      "Deixe pronto na noite anterior o que você vai precisar no dia seguinte.",
      "Divida tarefas grandes em passos pequenos e concretos. Fica mais fácil começar.",
      "Use um horário fixo para revisar suas tarefas e ajustar o plano.",
      "Organização não é rigidez. Um bom sistema é aquele que você consegue manter.",
      "Guarde cada coisa em um lugar definido. Isso economiza tempo e energia.",
      "Se estiver perdido, comece pelo básico: o que é mais importante e o que é mais urgente?",
        "Limpe uma gaveta ou uma mesa hoje. Um espaço externo organizado acalma a mente interna.",
        "Escreva suas tarefas em uma lista. Ver riscado dá satisfação e clareza."
    ],
    amor: [
      "Amor saudável começa com respeito. Observe como a pessoa te trata no dia a dia, não só nas palavras.",
      "Não tenha medo de demonstrar carinho, mas também não se esqueça de cuidar de você.",
      "Se existe dúvida constante, converse com sinceridade. O diálogo claro evita sofrimentos desnecessários.",
      "Você não precisa aceitar menos do que merece para não ficar sem companhia. Companhia boa soma, não diminui.",
      "O amor próprio é a base: quando você se valoriza, escolhe relações melhores.",
      "Ciúme em excesso desgasta. Confiança e combinados claros fortalecem a relação.",
      "Um término dói, mas também pode ser um recomeço. Dê tempo ao seu coração para curar.",
      "Gestos pequenos de cuidado mantêm o amor vivo: ouvir, apoiar e agradecer fazem diferença.",
      "Se alguém dizia te amar e deu um vácuo — sumiu, parou de responder, se afastou sem explicação — acredite no silêncio, não nas palavras antigas. Amor se mostra com presença, não com promessas do passado.",
      "Não corra atrás de quem some. Quem te ama de verdade não deixa você ficar no vácuo se perguntando o que fez de errado.",
      "Palavras de amor sem atitude são só palavras. Observe o que a pessoa faz, não só o que diz.",
      "Você merece alguém que escolha ficar, que responda, que esteja presente. Não aceite migalhas de atenção como se fosse amor.",
      "Um vácuo repentino dói, mas não é reflexo do seu valor. É uma escolha da outra pessoa, não um julgamento sobre você.",
        "No amor, actions falam mais alto que promessas. Observe o que a pessoa faz, não só o que diz.",
        "Relações saudáveis não exigem que você se anule para agradar o outro."
    ],
    familia: [
      "Família nem sempre concorda em tudo, mas respeito e escuta podem evitar feridas desnecessárias.",
      "Se algo te incomoda, tente falar com calma e no momento certo, focando no que você sente.",
      "Valorize os momentos simples juntos. Pequenas memórias constroem laços fortes.",
      "Colocar limites também é uma forma de cuidado, inclusive com quem amamos.",
      "Perdoar pode aliviar, mas não significa aceitar desrespeito. Proteja sua paz.",
      "Quando possível, demonstre carinho com atitudes: uma ligação, uma mensagem, um abraço.",
        "Conversar sobre o que incomoda evita ressentimentos acumulados.",
        "Você pode amar a família e ainda ter limites saudáveis com eles."
    ],
    saude: [
      "Cuide do básico todos os dias: água, sono e alimentação equilibrada fazem muita diferença.",
      "Movimente o corpo um pouco por dia. Caminhar já é um ótimo começo.",
      "Ouça os sinais do seu corpo. Descanso também é parte da saúde.",
      "Pequenos hábitos consistentes valem mais do que mudanças radicais que não duram.",
      "Sua saúde mental importa tanto quanto a física. Permita-se pedir ajuda quando precisar.",
      "Se algo persistir ou preocupar, procure um profissional de saúde. Cuidar cedo é melhor.",
        "Desligue as telas pelo menos 30 minutos antes de dormir. Ajuda na qualidade do sono.",
        "Beba água ao acordar. Seu corpo precisa de hidratação depois de horas de sono."
    ],
    financas: [
      "Anote seus gastos. Saber para onde o dinheiro vai é o primeiro passo para ter controle.",
      "Antes de comprar por impulso, espere um pouco e pergunte: eu realmente preciso disso agora?",
      "Se puder, guarde um pouco todo mês, mesmo que seja pouco. Constância faz diferença.",
      "Evite dívidas que não cabem no seu orçamento. Paz financeira vale mais que status.",
      "Defina uma meta simples: economizar para algo específico ajuda a manter o foco.",
      "Separe o que é necessidade do que é desejo. Isso ajuda a fazer escolhas melhores.",
        "Não espere sobrar dinheiro para economizar. Separe a poupança no início do mês.",
        "Antes de comprar por impulso, espere 48 horas. Muitas vezes o desejo passa."
    ]
  },
  en: {
    motivacao: [
      "Start small, but start. Today's progress, however small, builds tomorrow's confidence.",
      "You don't need to do everything at once. Choose one important thing and take the first step now.",
      "Discipline is taking care of your future even on days when motivation is lacking.",
      "When doubt hits, remember how many times you've already overcome difficult moments.",
      "Don't wait until you feel ready to act. Action is what creates readiness.",
      "Making mistakes is part of the path. The important thing is to learn quickly and keep moving forward.",
      "Compare yourself with who you were yesterday, not with others' highlights.",
      "A bad day doesn't cancel your effort. Rest, adjust course, and keep going.",
        "Set a micro-task of 5 minutes to start now: drink water, open the document, put on your workout clothes.",
        "If you're stuck, change location for 10 minutes. A new physical position can unlock your mind.",
        "Don't wait for inspiration to arrive. Sitting down and starting is what calls inspiration.",
        "Mark a fixed time on your calendar for your most important task. A commitment to yourself counts."
    ],
    ansiedade: [
      "Breathe slowly: inhale for 4 seconds, hold for 4 and exhale for 6. Repeat a few times to calm your body.",
      "When your mind races to the future, bring your focus to what you can do in the next 10 minutes.",
      "Not every thought is a fact. Ask yourself: what is the real evidence of this?",
      "Reduce the size of the problem: what is urgent now and what can wait?",
      "Talking about what you feel with someone you trust can relieve more than keeping it all in.",
      "If you're overwhelmed, take a short break. Water, stretching and a breath already help.",
      "You don't need to control everything. Concentrate your energy on what is within your reach.",
      "Be kind to yourself. Anxiety is not weakness; it's a sign that you need care."
    ],
    relacionamentos: [
      "Clear communication avoids many misunderstandings. Say what you feel with calm and respect.",
      "Truly listening is as important as speaking. Try to understand before responding.",
      "Healthy boundaries don't push away those who love you; they make the relationship lighter.",
      "You don't need to win every argument. Sometimes preserving peace is worth more.",
      "Apologize when you're wrong. A sincere apology strengthens trust.",
      "Value those who show care with actions, not just words.",
      "Not every relationship needs to be maintained. If it constantly hurts, it's ok to step away.",
      "Praise and thank more. Small gestures of affection keep good connections alive."
    ],
    estudos: [
      "Study in short, focused blocks (25 to 40 minutes) and take breaks. Your brain learns better this way.",
      "Instead of just rereading, try explaining the content in your own words.",
      "Start with the subject that matters most or the one you struggle with most, when your energy is high.",
      "Organize a simple plan: what to study, for how long and what goal to accomplish today.",
      "Do practical exercises. Making mistakes in practice is what prepares you to succeed on the test.",
      "An organized place with fewer distractions makes a real difference in performance.",
      "Sleeping well is part of studying. Rest helps fix what you learned.",
      "Consistency beats marathon. A little every day beats a lot once in a while."
    ],
    trabalho: [
      "Define the most important task of the day and do it first. This gives direction and relief.",
      "If something takes less than 2 minutes, do it now to avoid buildup.",
      "Asking for help is not a sign of incapacity; it's a sign of maturity and collaboration.",
      "Learn to say 'no' or negotiate deadlines when you're at your limit. Sustainability is also productivity.",
      "Document what you do. This avoids rework and shows your progress.",
      "Mistakes happen. Focus on understanding the cause and improving the process, not on blaming yourself.",
      "Take short breaks throughout the day. A rested mind works better.",
      "Invest in learning a little bit always. Small skill improvements open big doors."
    ],
    vida: [
      "Not everything needs to be resolved today. Some answers come with time and calm.",
      "Take care of the basics: sleep, water, food and movement. The simple sustains the complex.",
      "Be grateful for one good thing from your day, however small. This changes your perspective.",
      "You can start over as many times as you need. Starting over is also courage.",
      "Protect your time. Saying yes to everything can mean saying no to yourself.",
      "Life is not a race. Respect your rhythm and your process.",
      "Small, consistent choices shape your future more than rare big decisions.",
      "Allow yourself to feel. Emotions pass more easily when they are welcomed, not ignored."
    ],
    autoestima: [
      "Talk to yourself with the same respect you would use with someone you love.",
      "Your worth doesn't depend on productivity. You deserve care even on unproductive days.",
      "Celebrate your achievements, including the small ones. They count.",
      "Don't compare yourself to others' stage; you only see your own backstage.",
      "You have real qualities. Try listing three things you do well.",
      "Making a mistake doesn't make you a mistake. It's just part of learning.",
      "Taking care of your appearance, your space and your health is also a form of self-care.",
      "You don't need to be perfect to be worthy of respect and love."
    ],
    organizacao: [
      "Write down everything on your mind. Getting it out of your head and onto paper already brings clarity.",
      "Plan your day with at most 3 priorities. Less list, more execution.",
      "Prepare the night before what you'll need the next day.",
      "Divide big tasks into small and concrete steps. It's easier to start.",
      "Use a fixed time to review your tasks and adjust the plan.",
      "Organization isn't rigidity. A good system is one you can maintain.",
      "Put each thing in a defined place. This saves time and energy.",
      "If you're lost, start with the basics: what's most important and what's most urgent?"
    ],
    amor: [
      "Healthy love starts with respect. Observe how the person treats you day to day, not just in words.",
      "Don't be afraid to show affection, but don't forget to take care of yourself either.",
      "If there's constant doubt, talk with sincerity. Clear dialogue avoids unnecessary suffering.",
      "You don't need to accept less than you deserve just to not be alone. Good company adds, it doesn't subtract.",
      "Self-love is the foundation: when you value yourself, you choose better relationships.",
      "Excessive jealousy wears out. Trust and clear agreements strengthen the relationship.",
      "A breakup hurts, but it can also be a new beginning. Give your heart time to heal.",
      "Small gestures of care keep love alive: listening, supporting, thanking make a difference.",
      "If someone said they loved you and gave you a vacuum — disappeared, stopped replying, walked away without explanation — believe the silence, not the old words. Love shows with presence, not with promises from the past.",
      "Don't chase after those who disappear. Those who truly love you don't leave you in a vacuum wondering what you did wrong.",
      "Words of love without attitude are just words. Watch what the person does, not just what they say.",
      "You deserve someone who chooses to stay, who responds, who is present. Don't accept crumbs of attention as if it were love.",
      "A sudden vacuum hurts, but it's not a reflection of your worth. It's the other person's choice, not a judgment about you."
    ],
    familia: [
      "Family doesn't always agree on everything, but respect and listening can avoid unnecessary wounds.",
      "If something bothers you, try to speak calmly and at the right moment, focusing on what you feel.",
      "Value simple moments together. Small memories build strong bonds.",
      "Setting boundaries is also a form of care, including for those we love.",
      "Forgiving can relieve, but it doesn't mean accepting disrespect. Protect your peace.",
      "When possible, show affection with actions: a call, a message, a hug."
    ],
    saude: [
      "Take care of the basics every day: water, sleep and balanced food make a huge difference.",
      "Move your body a little every day. Walking is already a great start.",
      "Listen to your body's signals. Rest is also part of health.",
      "Small consistent habits are worth more than radical changes that don't last.",
      "Your mental health matters as much as your physical health. Allow yourself to seek help when you need it.",
      "If something persists or worries you, seek a health professional. Taking care early is better."
    ],
    financas: [
      "Write down your expenses. Knowing where your money goes is the first step to having control.",
      "Before buying on impulse, wait a bit and ask: do I really need this now?",
      "If you can, save a little every month, even if it's little. Consistency makes a difference.",
      "Avoid debts that don't fit your budget. Financial peace is worth more than status.",
      "Set a simple goal: saving for something specific helps you stay focused.",
      "Separate what's a need from what's a wish. This helps you make better choices."
    ]
  },
  es: {
    motivacao: [
      "Empieza pequeño, pero empieza. El progreso de hoy, por pequeño que sea, construye la confianza de mañana.",
      "No necesitas hacer todo de una vez. Elige una cosa importante y da el primer paso ahora.",
      "La disciplina es cuidar de tu futuro incluso en los días que te falta motivación.",
      "Cuando llegue la duda, recuerda cuántas veces ya has superado momentos difíciles antes.",
      "No esperes sentirte listo para actuar. La acción es lo que crea la disposición.",
      "Equivocarse es parte del camino. Lo importante es aprender rápido y seguir adelante.",
      "Compárate con quien eras ayer, no con los logros de los demás.",
      "Un mal día no cancela tu esfuerzo. Descansa, ajusta la ruta y sigue."
    ],
    ansiedade: [
      "Respira lento: inspira por 4 segundos, aguantá 4 y exhalá por 6. Repetí algunas veces para calmar el cuerpo.",
      "Cuando la mente corre al futuro, llevá el foco a lo que podés hacer en los próximos 10 minutos.",
      "No todo pensamiento es un hecho. Preguntate: ¿cuál es la evidencia real de esto?",
      "Reducí el tamaño del problema: ¿qué es urgente ahora y qué puede esperar?",
      "Hablar sobre lo que sentís con alguien de confianza puede aliviar más que guardarlo todo.",
      "Si estás sobrecargado, hacé una pausa corta. Agua, estiramiento y una respiración ya ayudan.",
      "No necesitás controlar todo. Concentrá tu energía en lo que está a tu alcance.",
      "Sé gentil con vos. La ansiedad no es debilidad; es una señal de que necesitás cuidado."
    ],
    relacionamentos: [
      "Comunicación clara evita muchos malentendidos. Decí lo que sentís con calma y respeto.",
      "Escuchar de verdad es tan importante como hablar. Tratá de entender antes de responder.",
      "Los límites saludables no alejan a quien te quiere; hacen la relación más liviana.",
      "No necesitás ganar todas las discusiones. A veces, preservar la paz vale más.",
      "Pedí disculpas cuando te equivocás. Una disculpa sincera fortalece la confianza.",
      "Valorá a quien demuestra cuidado con acciones, no solo con palabras.",
      "No toda relación necesita ser mantenida. Si hace mal constantemente, está bien alejarse.",
      "Elogié y agradecé más. Pequeños gestos de cariño mantienen vivas las buenas conexiones."
    ],
    estudos: [
      "Estudá en bloques cortos y enfocados (25 a 40 minutos) y hacé pausas. Tu cerebro aprende mejor así.",
      "En vez de solo releer, tratá de explicar el contenido con tus propias palabras.",
      "Empezá por lo que más cae o por lo que más te cuesta, cuando tu energía esté alta.",
      "Organizá un plan simple: qué estudiar, por cuánto tiempo y qué meta cumplir hoy.",
      "Hacé ejercicios prácticos. Equivocarse en la práctica es lo que te prepara para acertar en el examen.",
      "Un lugar organizado y con menos distracciones hace una diferencia real en el rendimiento.",
      "Dormir bien es parte del estudio. El descanso ayuda a fijar lo que aprendiste.",
      "La constancia vale más que la maratón. Un poco todos los días supera mucho de vez en cuando."
    ],
    trabalho: [
      "Definí la tarea más importante del día y hacéla primero. Eso da dirección y alivio.",
      "Si algo lleva menos de 2 minutos, hacelo ahora para evitar acumulación.",
      "Pedir ayuda no es señal de incapacidad; es señal de madurez y colaboración.",
      "Aprendé a decir 'no' o negociar plazos cuando estés al límite. La sostenibilidad también es productividad.",
      "Documentá lo que hacés. Eso evita retrabajo y muestra tu progreso.",
      "Los errores pasan. Enfocate en entender la causa y mejorar el proceso, no en culparte.",
      "Hacé pausas cortas durante el día. Una mente descansada trabaja mejor.",
      "Invertí en aprender un poco siempre. Pequeñas mejoras de habilidad abren grandes puertas."
    ],
    vida: [
      "No todo necesita resolverse hoy. Algunas respuestas llegan con el tiempo y la calma.",
      "Cuidá lo básico: sueño, agua, comida y movimiento. Lo simple sostiene lo complejo.",
      "Agradecé por una cosa buena de tu día, por pequeña que sea. Eso cambia la mirada.",
      "Podés empezar de nuevo cuántas veces necesites. Empezar de nuevo también es coraje.",
      "Protegé tu tiempo. Decir que sí a todo puede significar decir que no a vos.",
      "La vida no es una carrera. Respetá tu ritmo y tu proceso.",
      "Elecciones pequeñas y consistentes moldean tu futuro más que grandes decisiones raras.",
      "Permitite sentir. Las emociones pasan con más facilidad cuando se las acoge, no se las ignora."
    ],
    autoestima: [
      "Hablate a vos mismo con el mismo respeto que usarías con alguien que amás.",
      "Tu valor no depende de la productividad. Te merecé cuidado incluso en los días improductivos.",
      "Celebrá tus logros, incluidos los pequeños. Cuentan.",
      "No te compares con el escenario de los demás; solo ves los bastidores de tu vida.",
      "Tenés cualidades reales. Tratá de listar tres cosas que hacés bien.",
      "Equivocarse no te convierte en un error. Es solo una parte del aprendizaje.",
      "Cuidar la apariencia, el espacio y la salud también es una forma de cariño propio.",
      "No necesitás ser perfecto para ser merecedor de respeto y amor."
    ],
    organizacao: [
      "Anotá todo lo que tenés en la cabeza. Sacarlo de la mente y ponerlo en el papel ya trae claridad.",
      "Planificá el día con máximo 3 prioridades. Menos lista, más ejecución.",
      "Dejá listo la noche anterior lo que vas a necesitar al día siguiente.",
      "Dividí las tareas grandes en pasos pequeños y concretos. Es más fácil empezar.",
      "Usá un horario fijo para revisar tus tareas y ajustar el plan.",
      "Organización no es rigidez. Un buen sistema es aquel que podés mantener.",
      "Guardá cada cosa en un lugar definido. Eso ahorra tiempo y energía.",
      "Si estás perdido, empezá por lo básico: qué es más importante y qué es más urgente."
    ],
    amor: [
      "Amor saludable comienza con respeto. Observá cómo la persona te trata día a día, no solo en palabras.",
      "No tengas miedo de demostrar cariño, pero no te olvides de cuidarte a vos también.",
      "Si hay dudas constantes, hablá con sinceridad. El diálogo claro evita sufrimientos innecesarios.",
      "No necesitás aceptar menos de lo que merecés solo para no quedar sola/o. La buena compañía suma, no resta.",
      "El amor propio es la base: cuando te valorás, elegís mejores relaciones.",
      "Los celos en exceso desgastan. La confianza y los acuerdos claros fortalecen la relación.",
      "Una ruptura duele, pero también puede ser un nuevo comienzo. Dale tiempo a tu corazón para sanar.",
      "Gestos pequeños de cuidado mantienen el amor vivo: escuchar, apoyar y agradecer marcan diferencia.",
      "Si alguien decía amarte y dio un vacío — desapareció, dejó de responder, se alejó sin explicación — creé en el silencio, no en las palabras antiguas. El amor se muestra con presencia, no con promesas del pasado.",
      "No corras atrás de quien desaparece. Quien te ama de verdad no te deja en un vacío preguntándote qué hiciste mal.",
      "Palabras de amor sin actitud son solo palabras. Mirá lo que hace la persona, no solo lo que dice.",
      "Merecés a alguien que elija quedarse, que responda, que esté presente. No aceptes migajas de atención como si fuera amor.",
      "Un vacío repentino duele, pero no es reflejo de tu valor. Es una elección de la otra persona, no un juicio sobre vos."
    ],
    familia: [
      "La familia no siempre concuerda en todo, pero el respeto y la escucha pueden evitar heridas innecesarias.",
      "Si algo te molesta, tratá de hablar con calma y en el momento justo, enfocándote en lo que sentís.",
      "Valorá los momentos simples juntos. Pequeños recuerdos construyen lazos fuertes.",
      "Poner límites también es una forma de cuidado, incluso con quienes amamos.",
      "Perdoar puede aliviar, pero no significa aceptar falta de respeto. Protegé tu paz.",
      "Cuando sea posible, demostrá cariño con acciones: un llamado, un mensaje, un abrazo."
    ],
    saude: [
      "Cuidá lo básico todos los días: agua, sueño y alimentación equilibrada hacen mucha diferencia.",
      "Moviluzá el cuerpo un poco por día. Caminar ya es un gran comienzo.",
      "Escuchá las señales de tu cuerpo. El descanso también es parte de la salud.",
      "Pequeños hábitos consistentes valen más que cambios radicales que no duran.",
      "Tu salud mental importa tanto como la física. Permitite pedir ayuda cuando la necesites.",
      "Si algo persiste o te preocupa, busque un profesional de la salud. Cuidarse temprano es mejor."
    ],
    financas: [
      "Anotá tus gastos. Saber adónde va tu dinero es el primer paso para tener control.",
      "Antes de comprar por impulso, esperá un poco y preguntate: ¿realmente necesitás esto ahora?",
      "Si podés, guardá un poco cada mes, aunque sea poco. La constancia hace la diferencia.",
      "Evité deudas que no se ajusten a tu presupuesto. La paz financiera vale más que el estatus.",
      "Definí una meta simple: ahorrar para algo específico ayuda a mantener el foco.",
      "Separá lo que es una necesidad de lo que es un deseo. Eso te ayuda a tomar mejores decisiones."
    ]
  }
};
