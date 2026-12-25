/* Classificacao de texto: crise, desespero, crise existencial, categorias e
   intencoes. Funcoes puras (texto -> resultado), extraidas do src/main.js. */
import { normalize, hasKeyword } from './utils.js';

  export function distressClauses(text) {
    return String(text || '')
      .split(/[.!?;\n]+/)
      .map(part => normalize(part))
      .filter(Boolean);
  }

  export function stripBenignCrisisPhrases(text) {
    return String(text || '')
      .replace(/\b(?:morrei|morrer|morrendo) de (?:rir|amor|vergonha|medo)\b/g, ' ')
      .replace(/\bmatar (?:a sede|o tempo)\b/g, ' ')
      .replace(/\b(?:me|se) cortar (?:o|os) (?:cabelo|cabelos)\b/g, ' ')
      .replace(/\bme cortaram o cabelo\b/g, ' ')
      .replace(/\bnao (?:quero|quer|vou|vai|pretendo|pretende|pensei|penso|pensou)\s+(?:morrer|me matar|matar me|se matar|me machucar|se machucar|me fazer mal|se fazer mal|me cortar|se cortar|tirar (?:a )?(?:minha )?vida|acabar com (?:a )?(?:minha )?vida)\b/g, ' ')
      .replace(/\bnao tenho (?:vontade|planos) de\s+(?:me matar|matar me|se matar|me machucar|se machucar|me fazer mal|se fazer mal|me cortar|se cortar)\b/g, ' ');
  }

  export function acuteSignalsInClause(text) {
    const cleaned = stripBenignCrisisPhrases(text);
    if (isNegated(cleaned)) return [];
    const patterns = [
      /\b(?:me matar|se matar|matar me|matar se|me mato)\b/,
      /\b(?:tirar|acabar com) (?:a )?(?:minha )?vida\b/,
      /\bsuicidio\b/,
      /\bsuicidar\b/,
      /\b(?:ideias?|pensamentos?) suicidas?\b/,
      /\b(?:me|se) machucar\b/,
      /\b(?:me|se) fazer mal\b/,
      /\b(?:me|se) cortar\b/,
      /\b(?:prefiro|desejo|queria|quero)\s+morrer\b/,
      /\bseria melhor (?:eu )?morrer\b/,
      /\bseria melhor eu nao existir\b/,
      /\bprefiro desaparecer\b/,
      /\bvou (?:morrer|me matar|tirar a vida|acabar com a vida)\b/,
      /\bnao tenho (?:mais )?vontade de viver\b/,
      /\bnao consigo (?:mais )?(?:viver|continuar vivendo)\b/,
      /\bnao tenho (?:mais )?(?:motivo|vontade|razao) para viver\b/,
      /\bnao tenho (?:qualquer|nenhuma) razao para viver\b/,
      /\bdesisti (?:de )?viver\b/,
      /\bdesistir de viver\b/,
      /\bnao me sinto (?:vivo|viva)\b/,
      /\bnao quero (?:a )?(?:minha )?vida\b/,
      /\bnao quero mais a vida\b/,
      /\bnao (?:quero|quer|vou|vai|pretendo|pretende|pensei|penso|pensou|tenho|tem) mais viver\b/,
      /\bnao (?:quero|quer|vou|vai|pretendo|pretende|pensei|penso|pensou|tenho|tem) continuar vivendo\b/,
      /\bnao (?:quero|quer|vou|vai|pretendo|pretende|pensei|penso|pensou|tenho|tem) (?:mais )?(?:estar )?(?:viva|vivo)\b/,
      /\bnao (?:tenho|tem) (?:qualquer|nenhuma|nenhum)?\s*(?:motivo|vontade) para viver\b/,
      /\bnao (?:quero|quer) mais a vida\b/,
      /\b(?:tenho|desisti) (?:vontade de morrer|da vida)\b/,
      /\bdesistir da vida\b/
    ];
    return patterns.filter(re => re.test(cleaned)).map(re => re.source);
  }

  export function otherDistressSubjectPattern() {
    return /\b(?:ela|ele|eles|elas|alguem|essa pessoa|esse|essa|aquela pessoa|aquele|a outra parte|outra parte|outro lado|(?:meu|minha)\s+(?:amigo|amiga|irmao|irma|pai|mae|filho|filha|marido|esposa|namorado|namorada|parceiro|parceira|chefe|colega|prima|primo|tio|tia|sogro|sogra|pessoa)\b|pessoa que eu amo|alguem que eu amo|alguem que eu gosto|que eu amo|que eu gosto)\b/;
  }

  export function selfDistressSubjectPattern() {
    return /\b(?:eu|estou|to|me sinto|me sentindo|passo por|sinto que|prefiro|desisti|perdi|perdeu|nao aguento|nao suporto|minha vida|para mim|tenho|nao quero|vou|pretendo|pensei)\b|\b(?:quero|vou|pretendo|pensei em|pensando em|queria|querer)\s+me\s+(?:matar|machucar|fazer mal|cortar)\b/;
  }

  const negationMarkers = [
    /\bnunca\b/, /\bjamais\b/, /\bnem pensar\b/, /\bde jeito nenhum\b/,
    /\bnão tenho (?:nenhuma|a menor|qualquer) intenção/,
    /\bnão tenho (?:nenhum|qualquer) (?:pensamentos?|planos?)/,
    /\bnão (?:quero|quer) (?:saber|ouvir) falar/,
    /\bnão (?:quero|quer) pensar/,
    /\bnão (?:quero|quer) nem/
  ];

  export function isNegated(clause) {
    return negationMarkers.some(re => re.test(clause));
  }

  const informativeSuicideMarkers = [
    /\b(o que e|oq e|qual e|qual o significado|o que significa)\b/,
    /\b(como funciona|como prevenir|prevencao|prevenir)\b/,
    /\b(problema de saude publica|questao de saude publica)\b/,
    /\b(sobre o|sobre a|sobre os|sobre as)\s+suicid/,
    /\bfalar sobre suicid/,
    /\b(?:ideias?|pensamentos?) suicidas?\b.*\b(pode ser|e um|e uma|trata se|e um problema)\b/
  ];

  export function isInformativeSuicideClause(clause) {
    return informativeSuicideMarkers.some(re => re.test(clause));
  }

  export function distressPerspectiveInClause(text) {
    const clause = String(text || '');
    const otherMatch = otherDistressSubjectPattern().exec(clause);
    const selfMatch = selfDistressSubjectPattern().exec(clause);
    const ambiguousSelfMatch = /\b(?:quero|queria|desejo)\b/.exec(clause);
    const reportIndex = clause.search(/\b(?:disse|falou|contou|relatou|compartilhou)\b/);

    // Quando ha outro sujeito, um "eu" isolado dentro de oracao relativa
    // ("que eu amo", "que eu gosto") nao vira perspectiva self.
    const selfIsRelativeEu = selfMatch && /\bque\s+(eu|to)\b/.test(clause.slice(0, selfMatch.index + selfMatch[0].length));

    // Discurso indireto: o sujeito apos o verbo de relato define a perspectiva.
    if (reportIndex !== -1) {
      const afterReport = clause.slice(reportIndex);
      const afterOther = otherDistressSubjectPattern().exec(afterReport);
      const afterSelf = selfDistressSubjectPattern().exec(afterReport);
      if (afterSelf && afterOther) return 'mixed';
      if (afterSelf) return 'self';
      if (afterOther) return 'other';
    }

    if (selfMatch && otherMatch && !selfIsRelativeEu) return 'mixed';
    if (otherMatch && selfIsRelativeEu) return 'other';
    if (otherMatch && reportIndex > otherMatch.index && (!selfMatch || reportIndex < selfMatch.index)) return 'other';
    if (otherMatch) return 'other';
    if (selfMatch && !selfIsRelativeEu) return 'self';
    if (ambiguousSelfMatch) return 'self';
    return 'unknown';
  }

  export function detectAcuteCrisis(text) {
    let detected = false;
    let self = false;
    let other = false;
    const signals = [];
    for (const clause of distressClauses(text)) {
      const clauseSignals = acuteSignalsInClause(clause);
      if (!clauseSignals.length) continue;
      if (isInformativeSuicideClause(clause) && clauseSignals.every(src => /suicid/.test(src))) continue;
      detected = true;
      signals.push(...clauseSignals);
      const perspective = distressPerspectiveInClause(clause);
      if (perspective === 'self') self = true;
      else if (perspective === 'other') other = true;
      else if (perspective === 'mixed') { self = true; other = true; }
    }

    const perspective = self && other ? 'mixed' : self ? 'self' : other ? 'other' : 'unknown';
    return { detected, perspective, signals };
  }

  export function isExistentialCrisisDefinitionRequest(text) {
    const n = normalize(text);
    const definitionPattern = /^(o que e|oq e|qual o significado|o que significa|explique|me explica|defina|definicao de|como funciona|quero entender)\b/.test(n);
    const topicPattern = /crise existencial|crise de sentido|crise de significado|vazio existencial/.test(n);
    return definitionPattern && topicPattern;
  }

  export function distressSubject(text) {
    const n = normalize(text);
    const otherMatch = otherDistressSubjectPattern().exec(n);
    const selfMatch = selfDistressSubjectPattern().exec(n);
    const ambiguousSelfMatch = /\b(?:quero|queria|desejo)\b/.exec(n);
    const reportIndex = n.search(/\b(?:disse|falou|contou|relatou|compartilhou)\b/);

    const selfIsRelativeEu = selfMatch && /\bque\s+(eu|to)\b/.test(n.slice(0, selfMatch.index + selfMatch[0].length));

    // Discurso indireto: o sujeito antes ou depois do verbo de relato define a perspectiva.
    // Ex: "a outra parte disse que..." -> a outra parte eh o sujeito do sofrimento.
    if (reportIndex !== -1) {
      const beforeReport = n.slice(0, reportIndex);
      const beforeOther = otherDistressSubjectPattern().exec(beforeReport);
      const beforeSelf = selfDistressSubjectPattern().exec(beforeReport);
      if (beforeOther && beforeSelf) return 'mixed';
      if (beforeOther) return 'other';
      if (beforeSelf) return 'self';

      const afterReport = n.slice(reportIndex);
      const afterOther = otherDistressSubjectPattern().exec(afterReport);
      const afterSelf = selfDistressSubjectPattern().exec(afterReport);
      if (afterSelf && afterOther) return 'mixed';
      if (afterSelf) return 'self';
      if (afterOther) return 'other';
    }

    if (selfMatch && otherMatch && !selfIsRelativeEu) return 'mixed';
    if (otherMatch && selfIsRelativeEu) return 'other';
    if (otherMatch && reportIndex > otherMatch.index && (!selfMatch || reportIndex < selfMatch.index)) return 'other';
    if (otherMatch) return 'other';
    if (selfMatch && !selfIsRelativeEu) return 'self';
    if (ambiguousSelfMatch) return 'self';
    return 'unknown';
  }

  export function classifyExistentialCrisis(text) {
    const n = normalize(text);
    const existentialKeys = [
      'crise existencial', 'crise de sentido', 'crise de significado',
      'vazio existencial', 'perda do sentido', 'perdi o sentido', 'perdeu o sentido',
      'sem sentido existencial', 'vida sem sentido', 'nada tem sentido',
      'sem sentido para a vida', 'nao faz sentido a vida', 'nao faz sentido minha vida',
      'nao sei mais o sentido da vida', 'nao sei o sentido da vida',
      'nao sei mais porque vivo', 'nao sei para que vivo', 'nao sei para que estou vivo',
      'nao sei o que fazer da vida', 'nao sei quem eu sou', 'nao tenho proposito',
      'sem proposito', 'nao vejo futuro', 'nao vejo um futuro', 'perdi o futuro',
      'acabei com tudo'
    ];
    const despairKeys = [
      'desespero', 'desesperado', 'desesperada', 'sem esperanca', 'nao tenho esperanca',
      'tenho pouca esperanca', 'sem motivo', 'sem futuro', 'nao vejo futuro',
      'nao aguento mais', 'nao suporto mais'
    ];
    const lifeContextKeys = [
      'vida', 'futuro', 'sentido', 'proposito', 'mundo', 'existir', 'viver'
    ];
    const hasExistentialLanguage = existentialKeys.some(k => hasKeyword(n, k));
    const hasDespair = despairKeys.some(k => hasKeyword(n, k));
    const hasLifeContext = lifeContextKeys.some(k => hasKeyword(n, k));
    const subject = distressSubject(text);

    if (isExistentialCrisisDefinitionRequest(text)) return { severity: 'none', perspective: 'unknown', signals: [] };
    if (subject === 'self' || subject === 'other' || subject === 'mixed') {
      if (hasExistentialLanguage || (hasDespair && hasLifeContext)) {
        return { severity: 'existential', perspective: subject, signals: existentialKeys.filter(k => hasKeyword(n, k)) };
      }
      return { severity: 'none', perspective: subject, signals: [] };
    }
    const personalMarker = /\b(?:eu|estou|to|me sinto|me sentindo|minha vida|sinto que|passo por|tenho|nao tenho|nao sei|nao vejo|prefiro|desisti|perdi|perdeu)\b/.test(n);
    if (hasExistentialLanguage && (wantsAdvice(text) || (personalMarker && !/[?？]\s*$/.test(String(text).trim())))) {
      return { severity: 'existential', perspective: 'self', signals: existentialKeys.filter(k => hasKeyword(n, k)) };
    }
    const terseTopic = ['crise existencial', 'crise de sentido', 'crise de significado', 'vazio existencial'].includes(n);
    if (hasExistentialLanguage && terseTopic) {
      return { severity: 'existential', perspective: 'self', signals: existentialKeys.filter(k => hasKeyword(n, k)) };
    }
    return { severity: 'none', perspective: 'unknown', signals: [] };
  }

  export function classifyDespair(text) {
    const n = normalize(text);
    const subject = distressSubject(text);
    const concreteGoal = /\bdesesperad[oa]\s+para\b|\bdesespero\s+para\b|\bdesespero\s+por\b/.test(n);
    const strongSignals = [
      'desespero', 'sem esperanca', 'nao tenho esperanca', 'tenho pouca esperanca',
      'nao aguento mais', 'nao suporte mais', 'ninguém me ama', 'ninguem me ama',
      'ninguém me quer', 'ninguem me quer', 'ninguém se importa', 'ninguem se importa',
      'ninguém gosta de mim', 'ninguem gosta de mim', 'estou sozinho', 'estou sozinha',
      'sou sozinho', 'sou sozinha'
    ];
    const hasStrongSignal = strongSignals.some(k => hasKeyword(n, k));
    const hasAdjectiveSignal = !concreteGoal && (hasKeyword(n, 'desesperado') || hasKeyword(n, 'desesperada'));
    const topicStatement = /(pode ser|e um|e uma|trata se|sobre o|sobre a|o que e|oq e|como funciona)/.test(n);
    const lifeContext = /(?:vida|futuro|sentido|proposito|viver|existir)/.test(n);

    // Sinais fortes que nao exigem contexto extra (ja são existenciais por natureza).
    const existentialStrong = hasKeyword(n, 'desespero') || hasKeyword(n, 'sem esperanca') ||
      hasKeyword(n, 'nao tenho esperanca') || hasKeyword(n, 'tenho pouca esperanca');
    // "nao aguento/suporte mais" e desespero, a menos que seja seguido por objeto nao-vida.
    const enduranceNonLifeFollow = /\bnao (?:aguento|suporte) mais\s+(correria|barulho|trancao|transito|trabalho|emprego|chefe|projeto|tarefa|estudo|prova|prazo|fila|espera|frio|calor|chuva|sol|essa|esse|este|esta|aquela|aquele)\b/.test(n);
    const enduranceSignal = /\bnao (?:aguento|suporte) mais\b/.test(n) && !enduranceNonLifeFollow;

    const despairSignal = existentialStrong || enduranceSignal || hasAdjectiveSignal;

    if (!topicStatement && despairSignal && !concreteGoal) {
      const perspective = subject === 'unknown' ? 'self' : subject;
      return {
        severity: 'despair',
        perspective: perspective,
        signals: strongSignals.filter(k => hasKeyword(n, k))
      };
    }
    return { severity: 'none', perspective: subject, signals: [] };
  }

  export function classifyDistress(text) {
    const acute = detectAcuteCrisis(text);
    if (acute.detected) return { severity: 'acute', perspective: acute.perspective, signals: acute.signals };

    const existential = classifyExistentialCrisis(text);
    if (existential.severity === 'existential') return existential;

    const despair = classifyDespair(text);
    if (despair.severity === 'despair') return despair;

    return { severity: 'none', perspective: 'unknown', signals: [] };
  }

  export function isCrisisMessage(text) {
    return classifyDistress(text).severity === 'acute';
  }

  export function isExistentialCrisisMessage(text) {
    return classifyDistress(text).severity === 'existential';
  }

  export function isDespairMessage(text) {
    return classifyDistress(text).severity === 'despair';
  }

  export function existentialCrisisSubject(text) {
    const subject = distressSubject(text);
    return subject === 'unknown' ? '' : subject;
  }

  export function existentialCrisisPerspective(text) {
    return existentialCrisisSubject(text) || 'self';
  }

  export function buildExistentialCrisisExplanation() {
    return `Uma **crise existencial** é um período em que a pessoa questiona profundamente o sentido da vida, o propósito, a identidade ou o futuro e sente muita angústia ou desespero. Ela não significa automaticamente risco de suicídio, mas merece acolhimento e cuidado.\n\nSe for sobre você, comece confirmando se você está em segurança e procure apoio de alguém de confiança e de um profissional de saúde mental. Se for sobre outra pessoa, escute sem dar soluções precipitadas, pergunte se ela está em segurança e ajude a buscar apoio. No Brasil, o **188 (CVV)** oferece apoio emocional 24 horas e o **190** atende emergências.`;
  }

  export function detectCategory(text) {
    const n = normalize(text);
    const map = [
      { cat: 'amor', keys: ['amor', 'amores', 'paixao', 'crush', 'ficante', 'ex namorado', 'ex namorada', 'romance', 'coracao partido', 'apaixonado', 'apaixonada', 'ser amada', 'ser amado', 'me sentir amada', 'me sentir amado', 'quero ser amada', 'quero ser amado', 'quiser ser amada', 'quiser ser amado', 'desejo ser amada', 'desejo ser amado', 'preciso ser amada', 'preciso ser amado', 'como ser amada', 'como ser amado', 'fazer com que me amem', 'encontrar alguem que me ame', 'vacuo', 'vácuo', 'deu vacuo', 'deu vácuo', 'sumiu', 'parou de responder', 'parou de me responder', 'afastou', 'distancia', 'sem explicacao', 'nao responde mais', 'ignora minhas mensagens', 'me deu vácuo', 'me deu vácuo'] },
      { cat: 'ansiedade', keys: ['ansiedade', 'ansiedades', 'ansioso', 'ansiosa', 'nervoso', 'nervosa', 'preocupado', 'preocupada', 'medo', 'panico', 'estresse', 'estressado', 'estressada', 'angustia'] },
      { cat: 'motivacao', keys: ['motivacao', 'motivacoes', 'motivar', 'desmotivado', 'desmotivada', 'desanimado', 'desanimada', 'preguica', 'forca', 'desistir'] },
      { cat: 'relacionamentos', keys: ['relacionamento', 'relacionamentos', 'namoro', 'namorado', 'namorada', 'amigo', 'amiga', 'briga', 'termino', 'conversa dificil', 'ciume', 'casamento'] },
      { cat: 'familia', keys: ['familia', 'familias', 'pai', 'mae', 'irmao', 'irma', 'filho', 'filha', 'pais', 'parentes'] },
      { cat: 'estudos', keys: ['estudo', 'estudos', 'estudar', 'prova', 'provas', 'escola', 'faculdade', 'enem', 'vestibular', 'materia', 'nota', 'concurso', 'aprender'] },
      { cat: 'trabalho', keys: ['trabalho', 'trabalhos', 'trabalhar', 'emprego', 'chefe', 'colega', 'carreira', 'entrevista', 'produtividade', 'projeto'] },
      { cat: 'financas', keys: ['dinheiro', 'financeiro', 'financas', 'divida', 'gasto', 'gastos', 'economizar', 'poupar', 'salario', 'contas'] },
      { cat: 'saude', keys: ['saude', 'doente', 'dor', 'sono', 'dormir', 'exercicio', 'alimentacao', 'cansaco fisico'] },
      { cat: 'autoestima', keys: ['autoestima', 'inseguro', 'insegura', 'feio', 'feia', 'nao gosto de mim', 'confianca', 'me comparar', 'comparacao'] },
      { cat: 'organizacao', keys: ['organizacao', 'organizacoes', 'organizar', 'rotina', 'planejar', 'planejamento', 'tempo', 'procrastinacao', 'procrastinar', 'bagunca', 'foco'] },
      { cat: 'vida', keys: ['vida', 'futuro', 'decisao', 'escolha', 'proposito', 'sentido', 'cansado', 'cansada', 'triste', 'sozinho', 'sozinha', 'nao sei o que fazer', 'estou perdido', 'estou perdida', 'sem direcao', 'sem rumo', 'confuso', 'confusa', 'nao sei mais o que fazer', 'muitas coisas aconteceram', 'tudo aconteceu de uma vez'] }
    ];
    for (const item of map) {
      if (item.keys.some(k => hasKeyword(n, k))) return item.cat;
    }
    // frases genéricas só viram tema se nenhum tema específico foi identificado
    if (hasKeyword(n, 'nao consigo') || hasKeyword(n, 'nao sei como')) return 'motivacao';
    return null;
  }

  export function wantsAdvice(text) {
    const n = normalize(text);
    const keys = ['conselho', 'conselhos', 'me aconselha', 'aconselha', 'o que eu faco', 'o que fazer', 'me ajuda', 'ajuda', 'ajudas', 'dica', 'dicas', 'orienta', 'orientacao', 'orientacoes', 'sugestao', 'sugestoes', 'me orienta', 'como lidar'];
    return keys.some(k => hasKeyword(n, k));
  }

  export function isTaskPlanningRequest(text) {
    const n = normalize(text);
    const taskWords = ['tarefa', 'tarefas', 'organizar', 'organizacao', 'planejar', 'planejamento', 'prioridade', 'prioridades', 'produtividade', 'procrastinar', 'procrastinacao'];
    return taskWords.some(k => hasKeyword(n, k));
  }

  export function wantsToBeLoved(text) {
    const n = normalize(text);
    const desireKeys = [
      'ser amada', 'ser amado', 'me sentir amada', 'me sentir amado',
      'quero ser amada', 'quero ser amado', 'quiser ser amada', 'quiser ser amado',
      'desejo ser amada', 'desejo ser amado', 'preciso ser amada', 'preciso ser amado',
      'como ser amada', 'como ser amado', 'fazer com que me amem', 'encontrar alguem que me ame'
    ];
    return desireKeys.some(k => hasKeyword(n, k));
  }

  export function isEmotionalVent(text) {
    if (wantsAdvice(text) || /[?？]\s*$/.test(String(text).trim())) return false;
    const n = normalize(text);
    const ventKeys = [
      'nao me respeita', 'me desrespeita', 'me humilha', 'me ignora',
      'me trata mal', 'me magoou', 'me traiu', 'ninguem me escuta',
      'ninguem me entende', 'me sinto sozinho', 'me sinto sozinha',
      'nao aguento mais', 'estou sem chao'
    ];
    return ventKeys.some(k => hasKeyword(n, k));
  }

  export function isGreeting(text) {
    const n = normalize(text);
    return /^(oi|ola|oie|opa|bom dia|boa tarde|boa noite|eai|e ai|hey|hello)\b/.test(n);
  }

  export function isWhoAreYou(text) {
    const n = normalize(text);
    return n.includes('quem e voce') || n.includes('quem voce e') || n.includes('seu nome') || n.includes('o que voce faz');
  }

  export function isThanks(text) {
    const n = normalize(text);
    return /\b(obrigado|obrigada|valeu|agradeco|thanks)\b/.test(n);
  }

  export function isTimeQuestion(text) {
    const n = normalize(text);
    return n.includes('que horas') || n.includes('hora agora') || n.includes('horas sao');
  }

  export function isDateQuestion(text) {
    const n = normalize(text);
    return n.includes('que dia') || n.includes('data de hoje') || n.includes('dia e hoje') || n.includes('hoje e que dia');
  }

  export function isHowAreYou(text) {
    const n = normalize(text);
    return n.includes('como voce esta') || n.includes('tudo bem') || n.includes('como vai');
  }

  export function detectMoodState(text) {
    const n = normalize(text);
    const map = [
      { mood: 'feliz', words: 'feliz' },
      { mood: 'bem', words: 'bem' },
      { mood: 'triste', words: 'triste' },
      { mood: 'ansioso', words: '(?:ansioso|ansiosa)' },
      { mood: 'cansado', words: '(?:cansado|cansada)' },
      { mood: 'mal', words: 'mal' }
    ];
    const matches = [];
    for (const item of map) {
      const re = new RegExp(`\\b(?:estou|me sinto|to|me sentindo)\\s+${item.words}\\b`, 'g');
      let match;
      while ((match = re.exec(n)) !== null) {
        matches.push({
          mood: item.mood,
          negated: /\bnao\s+$/.test(n.slice(0, match.index)),
          index: match.index
        });
      }
    }
    if (!matches.length) return null;
    matches.sort((a, b) => a.index - b.index);
    const affirmed = matches.filter(match => !match.negated);
    return affirmed.length ? affirmed[affirmed.length - 1] : matches[matches.length - 1];
  }

  export function extractAfter(text, patterns) {
    const raw = String(text).trim();
    const lower = raw.toLowerCase();
    for (const p of patterns) {
      const i = lower.indexOf(p);
      if (i !== -1) {
        const rest = raw.slice(i + p.length).trim().replace(/^[\s:,-]+/, '');
        if (rest) return rest;
      }
    }
    return '';
  }


  // Detecta qualquer pedido de música, em qualquer formato:
  // "música", "indique uma música", "toca algo alegre", "música do dia"...
  export function detectMusicRequest(text) {
    const n = normalize(text);
    if (!n) return null;

    // música do dia / som do dia
    if (n.includes('musica do dia') || n.includes('som do dia') ||
        n.includes('musica de hoje') || n.includes('som de hoje')) {
      return 'dia';
    }

    // palavras que indicam o assunto "música"
    const musicWords = ['musica', 'musicas', 'cancao', 'cancoes', 'faixa', 'faixas',
      'track', 'som', 'sons', 'disco', 'album', 'playlist', 'banda', 'cantora', 'cantor'];
    const hasMusicWord = musicWords.some(k => hasKeyword(n, k));

    // "alto astral" com música implícita (ex.: "alto astral", "música de alto astral")
    if (hasKeyword(n, 'alto astral') || hasKeyword(n, 'al astral')) return 'astral';

    if (!hasMusicWord) return null;

    // pedidos/ordens que pedem uma indicação
    const askWords = ['indique', 'indica', 'indicar', 'indicação', 'recomende', 'recomenda',
      'recomendar', 'sugere', 'sugira', 'sugerir', 'sugestao', 'toca', 'tocar', 'toque',
      'coloca', 'colocar', 'bota', 'botar', 'manda', 'mandar', 'me indica', 'me indica',
      'me indica', 'me toca', 'me bota', 'qual', 'qual musica', 'passa', 'queria', 'quero ouvir',
      'escute', 'ouvir', 'tema'];
    const hasAskWord = askWords.some(k => hasKeyword(n, k));

    // "música" sozinho, ou complements de vibe -> indicação
    if (hasAskWord) return 'aleatoria';

    // a palavra música sozinha (ex.: "música", "quero música")
    if (/\b(musica|musicas|cancao|faixa|playlist|disco)\b/.test(n)) return 'aleatoria';

    return null;
  }
